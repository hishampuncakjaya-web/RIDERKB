/* MYRIDERKU AI — pembantu pintar untuk Customer, Rider, Vendor dan Admin.
   SENI BINA BEBAS PENYEDIA: penyesuai "OpenAI-compatible Chat Completions" (POST {baseUrl} → choices[0].message.content),
   digunakan oleh DeepSeek, OpenAI dan banyak penyedia lain. Penyedia/model/URL ditetapkan Admin di settings/ai.
   KUNCI API: hanya dalam pembolehubah persekitaran pelayan AI_API_KEY (Vercel → Environment Variables; atau Secret Manager di Firebase). Tidak pernah dihantar ke pelayar, tidak disimpan dalam RTDB.
   FAIL-CLOSED: jika AI dimatikan, kunci tiada/placeholder, model tiada, bajet/had dicapai → tiada panggilan keluar;
   pengguna melihat status "belum aktif". Tiada jawapan simulasi.
   KAWALAN KOS: had soalan per pengguna sehari, had global sehari, had token & bajet USD sebulan, maxTokens setiap jawapan.
   LOG: ai/usage/{yyyymm} (agregat), ai/day/{yyyymmdd}/{uid} (kiraan), ai/log/{push} (metadata sahaja — TIADA kandungan mesej).
   AI tidak boleh melaksanakan transaksi; ia hanya menjawab. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const { tx } = require('./lib/tx');

const PRESETS = {
  // Percuma (had harian penyedia): Google Gemini (aistudio.google.com) & Groq (console.groq.com) — kedua-duanya OpenAI-compatible.
  gemini: { baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', model: 'gemini-3.1-flash-lite', free: true },
  groq: { baseUrl: 'https://api.groq.com/openai/v1/chat/completions', model: 'llama-3.3-70b-versatile', free: true },
  deepseek: { baseUrl: 'https://api.deepseek.com/chat/completions', model: 'deepseek-chat' },
  openai: { baseUrl: 'https://api.openai.com/v1/chat/completions', model: '' },
  custom: { baseUrl: '', model: '' }
};
const DEFAULTS = { enabled: false, provider: 'deepseek', model: '', baseUrl: '', maxTokens: 450, temperature: 0.4,
  dailyPerUser: 20, dailyGlobal: 1000, monthlyTokenCap: 3000000, monthlyBudgetUsd: 30, priceInPer1M: 0, priceOutPer1M: 0,
  roles: { customer: true, rider: true, vendor: true, admin: true } };
const ROLES = ['customer', 'rider', 'vendor', 'admin'];
const MYT = 8 * 3600 * 1000;
const ymd = (t) => new Date(t + MYT).toISOString().slice(0, 10).replace(/-/g, '');
const ym = (t) => ymd(t).slice(0, 6);
const safeKey = (v) => { const s = String(v || '').trim(); return !s || s === 'BELUM_DITETAPKAN' ? '' : s; };

const PROMPT = {
  _: 'Anda ialah MYRIDERKU AI, pembantu rasmi aplikasi penghantaran dan marketplace MYRIDERKU di Malaysia. '
    + 'Jawab dalam Bahasa Melayu yang mesra, ringkas dan jelas (boleh ikut bahasa pengguna). '
    + 'PERATURAN: (1) Anda tidak boleh membuat, membatalkan atau mengubah pesanan, bayaran, wallet atau ganjaran — terangkan langkah dalam app sahaja. '
    + '(2) Jangan menjanjikan bayaran, bonus, komisen atau ganjaran yang tidak dinyatakan dalam konteks. Jika tidak pasti tentang polisi, minta pengguna hubungi Pasukan Sokongan MYRIDERKU. '
    + '(3) Jangan meminta atau menyimpan kata laluan, OTP atau maklumat kad. (4) Fungsi Top Up, Pindah Wang, Modal Pusingan dan Beli Guna Baki Wallet BELUM tersedia (Akan Datang). '
    + '(5) Kaedah bayaran ialah yang dipaparkan dalam app (tunai/COD, dan bayaran online jika ditawarkan). (6) Jangan reka fakta; gunakan konteks yang diberi.',
  // Studio Promosi: penulis iklan untuk menyebarkan MYRIDERKU (tiada konteks peribadi dihantar).
  video: 'MOD SKRIP VIDEO: anda penulis skrip video pendek (15 saat) untuk MYRIDERKU, gaya TikTok/Reels. Struktur WAJIB: Hook → Masalah → Penyelesaian → CTA. '
    + 'Gunakan situasi harian yang REALISTIK di Malaysia (contoh: hujan lebat tak boleh keluar, sibuk kerja, anak sakit, kedai sunyi pelanggan, nak duit tambahan). Setiap kali, pilih sudut/situasi yang BERBEZA dan kreatif. '
    + 'Hook mesti menarik perhatian dalam 2 saat (soalan atau kenyataan mengejutkan, maks 8 patah perkataan). Masalah & Penyelesaian maks 12 patah perkataan setiap satu. CTA maks 8 patah perkataan. '
    + 'Jangan reka harga, diskaun, hadiah, angka pendapatan atau janji yang tidak dinyatakan. Jangan sebut kadar komisen atau peratus. Jangan sebut jenama pesaing. '
    + 'Balas TEPAT 4 baris sahaja tanpa teks lain:\nHOOK: ...\nMASALAH: ...\nPENYELESAIAN: ...\nCTA: ...',
  promo: 'MOD STUDIO PROMOSI: anda penulis iklan media sosial untuk MYRIDERKU. Tulis SATU kapsyen sedia-kongsi mengikut platform, bahasa dan subjek yang diminta. '
    + 'Gaya: menarik, jujur, mesra tempatan, ayat pendek, 2-5 emoji, ajakan bertindak yang jelas, 3-6 hashtag relevan (termasuk #MYRIDERKU). '
    + 'WAJIB: sertakan pautan yang diberi TEPAT seperti asal (jangan ubah atau pendekkan). DILARANG: reka harga, diskaun, hadiah, masa penghantaran atau dakwaan yang tidak diberi; '
    + 'sebut kadar komisen/peratus ganjaran; kandungan mengelirukan, kebencian atau melanggar polisi platform. Balas dengan kapsyen sahaja tanpa penerangan tambahan.',
  customer: 'Pengguna ialah PELANGGAN. Bantu: cara tempah penghantaran/barang, beli di kedai marketplace, jejak pesanan, chat dengan Rider, penilaian, MYRIDERKU Affiliate (pautan jemputan).',
  rider: 'Pengguna ialah RIDER. Bantu: cara online, terima/tolak tawaran, ambil & hantar, bukti penghantaran, keselamatan jalan raya, strategi kerja yang sah, pengeluaran wallet (caj pengeluaran ditanggung pemohon), Mata Prestasi & ranking.',
  vendor: 'Pengguna ialah VENDOR (rakan kedai). Bantu: idea menu & nama produk, penerangan produk, idea promosi & kapsyen media sosial, waktu operasi, urus pesanan, gambar kedai sebenar, analisis jualan daripada konteks, Mata Prestasi & ranking.',
  admin: 'Pengguna ialah ADMIN MYRIDERKU. Bantu: ringkasan operasi daripada konteks, draf pengumuman, semakan polisi. Jangan membuat keputusan kewangan bagi pihak Pengasas.'
};

module.exports = (db, requireAuth, isAdmin, keyParam) => {
  async function conf() {
    const c = Object.assign({}, DEFAULTS, (await db.ref('settings/ai').once('value')).val() || {});
    c.roles = Object.assign({}, DEFAULTS.roles, c.roles || {});
    const p = PRESETS[c.provider] || PRESETS.custom;
    c.url = String(c.baseUrl || p.baseUrl || '');
    c.model = String(c.model || p.model || '');
    return c;
  }
  function urlOk(u) {
    if (/^https:\/\/[a-z0-9.-]+(:\d+)?\//i.test(u)) return true;
    return process.env.FUNCTIONS_EMULATOR === 'true' && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(u);   // ujian sandbox sahaja
  }
  function key() { try { return safeKey(keyParam && keyParam.value()); } catch (_) { return ''; } }

  async function stateFor(c, uid, now) {
    if (c.enabled !== true) return { active: false, reason: 'disabled', msg: 'MYRIDERKU AI belum diaktifkan oleh Pasukan MYRIDERKU.' };
    if (!key()) return { active: false, reason: 'no-key', msg: 'MYRIDERKU AI belum aktif (konfigurasi penyedia belum lengkap).' };
    if (!c.model || !urlOk(c.url)) return { active: false, reason: 'no-model', msg: 'MYRIDERKU AI belum aktif (model/penyedia belum ditetapkan).' };
    const [mon, day, mine] = await Promise.all([db.ref('ai/usage/' + ym(now)).once('value'), db.ref('ai/dayTotal/' + ymd(now)).once('value'), db.ref('ai/day/' + ymd(now) + '/' + uid).once('value')]);
    const m = mon.val() || {}, used = Number((mine.val() || {}).n || 0);
    if (Number(m.tokens || 0) >= c.monthlyTokenCap || (c.monthlyBudgetUsd > 0 && Number(m.cost || 0) >= c.monthlyBudgetUsd)) return { active: false, reason: 'budget', msg: 'Had penggunaan bulanan MYRIDERKU AI telah dicapai. Cuba lagi bulan hadapan.' };
    if (Number(day.val() || 0) >= c.dailyGlobal) return { active: false, reason: 'global-limit', msg: 'MYRIDERKU AI sangat sibuk hari ini. Cuba lagi esok.' };
    return { active: true, reason: 'ok', remaining: Math.max(0, c.dailyPerUser - used), dailyPerUser: c.dailyPerUser };
  }

  async function roleOf(req, want) {
    const uid = req.auth.uid;
    if (want === 'admin') { if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.'); return 'admin'; }
    if (want === 'rider') { if (!(await db.ref('riders/' + uid).once('value')).exists()) throw new HttpsError('permission-denied', 'Akaun Rider tidak ditemui.'); return 'rider'; }
    if (want === 'vendor') { if (!(await db.ref('vendors/' + uid).once('value')).exists()) throw new HttpsError('permission-denied', 'Akaun Vendor tidak ditemui.'); return 'vendor'; }
    return 'customer';
  }

  /** Konteks ringkas daripada data SEBENAR pengguna itu sahaja (tiada data orang lain). */
  async function context(role, uid) {
    const now = Date.now(), today = new Date(now + MYT).toISOString().slice(0, 10);
    try {
      if (role === 'vendor') {
        const [sh, menu, vo] = await Promise.all([db.ref('vshops/' + uid).once('value'), db.ref('vmenu/' + uid).once('value'), db.ref('vorders/' + uid).orderByChild('createdAt').startAt(now - 30 * 864e5).once('value')]);
        const s = sh.val() || {}, items = Object.values(menu.val() || {}), ord = Object.values(vo.val() || {});
        const done = ord.filter((o) => o && o.status === 'selesai');
        const sales = done.reduce((a, o) => a + Number(o.sub || o.total || 0), 0);
        const top = {}; for (const o of done) for (const it of Object.values(o.items || {})) { const n = String(it.n || it.name || '').slice(0, 40); if (n) top[n] = (top[n] || 0) + Number(it.q || it.qty || 1); }
        const topList = Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, q]) => n + ' (' + q + ')').join(', ');
        return `Tarikh: ${today}. Kedai: ${String(s.name || '-').slice(0, 60)}; kategori: ${String(s.cat || '-').slice(0, 30)}; status: ${s.open === false ? 'tutup' : 'buka'}; produk: ${items.length}; `
          + `penilaian: ${s.rating && s.rating.count ? s.rating.avg + '★ (' + s.rating.count + ')' : 'belum ada'}. 30 hari: ${ord.length} pesanan, ${done.length} selesai, jualan produk RM${sales.toFixed(2)}. Produk terlaris: ${topList || '-'}.`;
      }
      if (role === 'rider') {
        const r = (await db.ref('riders/' + uid).once('value')).val() || {};
        return `Tarikh: ${today}. Peranan: Rider; status: ${r.online ? 'online' : 'offline'}; kenderaan: ${String(r.vehicle || '-').slice(0, 20)}; diluluskan: ${r.approved === true ? 'ya' : 'belum'}.`;
      }
      if (role === 'customer') {
        const c = (await db.ref('customers/' + uid).once('value')).val() || {};
        return `Tarikh: ${today}. Peranan: Pelanggan. Perkhidmatan aktif: penghantaran barang/makanan & marketplace kedai, bayaran tunai (COD).`;
      }
      return `Tarikh: ${today}.`;
    } catch (e) { return `Tarikh: ${today}.`; }
  }

  async function callProvider(c, messages) {
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 25000);
    try {
      const res = await fetch(c.url, { method: 'POST', signal: ctl.signal,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key() },
        body: JSON.stringify({ model: c.model, messages, max_tokens: Math.min(1500, Math.max(64, Number(c.maxTokens) || 450)), temperature: Math.min(1.5, Math.max(0, Number(c.temperature) || 0.4)), stream: false }) });
      const txt = await res.text();
      let j = null; try { j = JSON.parse(txt); } catch (_) { /* bukan JSON */ }
      if (!res.ok || !j) {
        // Mesej ralat ringkas daripada penyedia (tiada kunci/data pengguna) untuk diagnosis Admin.
        const e0 = Array.isArray(j) ? j[0] : j; const m = e0 && e0.error && (e0.error.message || e0.error.status);
        return { ok: false, err: ('http_' + res.status + (m ? ' ' + String(m) : '')).replace(/AIza[0-9A-Za-z_-]+|sk-[0-9A-Za-z_-]+|gsk_[0-9A-Za-z_-]+/g, '[kunci]').slice(0, 160) };
      }
      const out = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
      if (typeof out !== 'string' || !out.trim()) return { ok: false, err: 'empty' };
      const u = j.usage || {};
      return { ok: true, text: out.trim().slice(0, 3000), inTok: Number(u.prompt_tokens || 0), outTok: Number(u.completion_tokens || 0) };
    } catch (e) { return { ok: false, err: e && e.name === 'AbortError' ? 'timeout' : 'network' }; }
    finally { clearTimeout(timer); }
  }

  const api = {};

  api.aiStatus = async (req) => {
    const uid = requireAuth(req);
    const want = ROLES.includes((req.data || {}).role) ? req.data.role : 'customer';
    const c = await conf();
    if (c.roles[want] === false) return { ok: true, active: false, reason: 'role-off', msg: 'MYRIDERKU AI belum dibuka untuk peranan ini.' };
    return Object.assign({ ok: true }, await stateFor(c, uid, Date.now()));
  };

  api.aiAsk = async (req) => {
    const uid = requireAuth(req), d = req.data || {};
    const role = await roleOf(req, ROLES.includes(d.role) ? d.role : 'customer');
    const text = String(d.message || '').replace(/\s+/g, ' ').trim();
    if (text.length < 2 || text.length > 600) throw new HttpsError('invalid-argument', 'Soalan mesti 2 hingga 600 aksara.');
    const c = await conf(), now = Date.now();
    if (c.roles[role] === false) throw new HttpsError('failed-precondition', 'MYRIDERKU AI belum dibuka untuk peranan ini.');
    const st = await stateFor(c, uid, now);
    if (!st.active) throw new HttpsError('failed-precondition', st.msg, { reason: st.reason });
    // Had per pengguna (atomik) + jarak minimum 3 s
    let allowed = false, why = '';
    await tx(db.ref('ai/day/' + ymd(now) + '/' + uid), (cur) => {
      cur = cur || { n: 0, last: 0 };
      if (now - Number(cur.last || 0) < 3000) { allowed = false; why = 'Terlalu laju. Tunggu sebentar.'; return; }
      if (Number(cur.n || 0) >= c.dailyPerUser) { allowed = false; why = 'Had ' + c.dailyPerUser + ' soalan sehari telah dicapai. Cuba lagi esok.'; return; }
      allowed = true; cur.n = Number(cur.n || 0) + 1; cur.last = now; return cur;
    });
    if (!allowed) throw new HttpsError('resource-exhausted', why);
    await tx(db.ref('ai/dayTotal/' + ymd(now)), (n) => Number(n || 0) + 1);

    const hist = (Array.isArray(d.history) ? d.history : []).slice(-6)
      .filter((m) => m && (m.r === 'u' || m.r === 'a') && typeof m.t === 'string')
      .map((m) => ({ role: m.r === 'u' ? 'user' : 'assistant', content: m.t.replace(/\s+/g, ' ').slice(0, 600) }));
    const mode = d.mode === 'promo' || d.mode === 'video' ? d.mode : null, promo = !!mode;   // mod Studio: tiada konteks peribadi/sejarah dihantar
    const messages = promo
      ? [{ role: 'system', content: PROMPT._ + '\n' + PROMPT[mode] }, { role: 'user', content: text }]
      : [{ role: 'system', content: PROMPT._ + '\n' + PROMPT[role] + '\nKonteks: ' + (await context(role, uid)) }, ...hist, { role: 'user', content: text }];
    const r = await callProvider(c, messages);
    const cost = r.ok ? Math.round(((r.inTok * (Number(c.priceInPer1M) || 0) + r.outTok * (Number(c.priceOutPer1M) || 0)) / 1e6) * 1e6) / 1e6 : 0;
    await tx(db.ref('ai/usage/' + ym(now)), (m) => { m = m || {}; m.req = (m.req || 0) + 1; m.ok = (m.ok || 0) + (r.ok ? 1 : 0); m.tokens = (m.tokens || 0) + (r.ok ? r.inTok + r.outTok : 0); m.cost = Math.round(((m.cost || 0) + cost) * 1e6) / 1e6; m[role] = (m[role] || 0) + 1; return m; });
    await db.ref('ai/log').push({ uid, role, at: now, ok: r.ok, err: r.err || null, mode: mode, inTok: r.inTok || 0, outTok: r.outTok || 0, cost, qLen: text.length, provider: c.provider, model: c.model.slice(0, 60) });
    if (!r.ok) {
      // kembalikan kuota pengguna jika penyedia gagal
      await tx(db.ref('ai/day/' + ymd(now) + '/' + uid + '/n'), (n) => Math.max(0, Number(n || 0) - 1));
      throw new HttpsError('unavailable', 'MYRIDERKU AI tidak dapat dihubungi sekarang. Cuba lagi sebentar.', { reason: r.err });
    }
    return { ok: true, answer: r.text, remaining: Math.max(0, st.remaining - 1) };
  };

  api.adminAiConfig = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = req.data || {}, up = {};
    if (d.set) {
      const s = d.set;
      if (s.enabled != null) {
        if (s.enabled === true && String(s.confirm || '') !== 'AKTIF') throw new HttpsError('failed-precondition', 'Taip AKTIF untuk mengaktifkan MYRIDERKU AI.');
        up.enabled = s.enabled === true;
      }
      if (s.provider != null) { if (!PRESETS[s.provider]) throw new HttpsError('invalid-argument', 'Penyedia tidak sah.'); up.provider = s.provider; }
      if (s.model != null) { const m = String(s.model).trim(); if (m && !/^[A-Za-z0-9._:\/-]{1,80}$/.test(m)) throw new HttpsError('invalid-argument', 'Nama model tidak sah.'); up.model = m; }
      if (s.baseUrl != null) { const u = String(s.baseUrl).trim(); if (u && !urlOk(u)) throw new HttpsError('invalid-argument', 'URL mesti https://…'); up.baseUrl = u; }
      const num = (k, lo, hi) => { if (s[k] == null) return; const n = Number(s[k]); if (!Number.isFinite(n) || n < lo || n > hi) throw new HttpsError('invalid-argument', k + ' tidak sah.'); up[k] = n; };
      num('maxTokens', 64, 1500); num('temperature', 0, 1.5); num('dailyPerUser', 0, 500); num('dailyGlobal', 0, 100000);
      num('monthlyTokenCap', 0, 1e9); num('monthlyBudgetUsd', 0, 100000); num('priceInPer1M', 0, 1000); num('priceOutPer1M', 0, 1000);
      if (s.roles && typeof s.roles === 'object') { up.roles = {}; for (const r of ROLES) if (s.roles[r] != null) up.roles[r] = s.roles[r] === true; }
      if (Object.keys(up).length) {
        if (up.roles) { const cur = (await db.ref('settings/ai/roles').once('value')).val() || {}; up.roles = Object.assign({}, cur, up.roles); }
        up.updatedAt = Date.now(); await db.ref('settings/ai').update(up);
        await db.ref('adminLogs').push({ type: 'ai_config', by: req.auth.uid, keys: Object.keys(up), at: Date.now() });
      }
    }
    const c = await conf(), now = Date.now();
    const st = await stateFor(c, req.auth.uid, now);
    const out = {}; for (const k of Object.keys(DEFAULTS)) out[k] = c[k];
    return { ok: true, config: out, effective: { url: c.url, model: c.model }, keyConfigured: !!key(), state: st, presets: PRESETS };
  };

  /** Penilaian dalaman pelayan (cth. Akademi Rider): hanya jika AI diaktifkan Admin & kunci ada; dikira dalam jumlah harian. */
  api.evalText = async (system, user) => {
    const c = await conf(); if (c.enabled !== true || !key()) return { ok: false, err: 'off' };
    const r = await callProvider(Object.assign({}, c, { maxTokens: 700, temperature: 0.2 }), [{ role: 'system', content: system }, { role: 'user', content: String(user).slice(0, 6000) }]);
    try { await db.ref('ai/dayTotal/' + ymd(Date.now())).transaction((n) => (n || 0) + 1); await db.ref('ai/log').push({ at: Date.now(), role: 'akademi', ok: r.ok, err: r.err || null, inTok: r.inTok || 0, outTok: r.outTok || 0, mode: 'akademi' }); } catch (_) {}
    return r;
  };

  api.adminAiUsage = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const now = Date.now();
    const [mon, day, logs] = await Promise.all([db.ref('ai/usage/' + ym(now)).once('value'), db.ref('ai/dayTotal/' + ymd(now)).once('value'), db.ref('ai/log').orderByChild('at').limitToLast(30).once('value')]);
    const list = []; logs.forEach((s) => { const v = s.val(); list.push({ at: v.at, role: v.role, ok: v.ok, err: v.err, tok: (v.inTok || 0) + (v.outTok || 0), cost: v.cost || 0 }); });
    return { ok: true, month: ym(now), usage: mon.val() || {}, today: Number(day.val() || 0), recent: list.reverse() };
  };
  return api;
};
module.exports.PRESETS = PRESETS;
module.exports.DEFAULTS = DEFAULTS;
