/* 💬 BOT WHATSAPP TEMPAHAN — Fasa 1 (Dis 2026). Suis: waBot (lalai MATI).
   Customer WhatsApp nombor MYRIDERKU → kongsi lokasi AMBIL & HANTAR + barang → masuk "Peti Masuk WhatsApp" di Admin (masuk sistem).
   Admin tekan "Hantar pautan tempahan" → customer terima pautan borang Ambil & Hantar yang sudah terisi (caj dikira formula rasmi dalam app).
   Mod (settings/waBot/mode): 'dengar' (lalai — sistem hanya mendengar; AI agent/admin yang membalas) atau 'balas' (bot membalas langkah demi langkah).
   Keselamatan: tandatangan X-Hub-Signature-256 (WA_APP_SECRET) WAJIB untuk POST; idempoten mengikut id mesej; nombor boleh disekat Admin.
   TIADA wang disentuh, tiada pesanan dicipta automatik. Nod pelayan sahaja: wa/s/{sid}, wa/q/{id}, wa/seen/{msgId}, wa/blok/{sid}. */
'use strict';
const crypto = require('crypto');
const { HttpsError } = require('firebase-functions/v2/https');
const sidOf = (waId) => crypto.createHash('sha256').update('mrk-wa:' + String(waId)).digest('hex').slice(0, 24);
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n || 200);
const HANDOFF = /\b(admin|aduan|komplen|refund|pulang(kan)? duit|tipu|scam|kecemasan|tolong cepat)\b/i;

module.exports = (db, deps) => {
  deps = deps || {};
  const env = deps.env || process.env, feat = deps.feat, isAdmin = deps.isAdmin || (() => false), nowF = deps.now || (() => Date.now());
  const fetchF = deps.fetch || (typeof fetch === 'function' ? fetch : null), base = deps.base || 'https://riderkb-fe7e1.web.app/';
  const on = async () => !!(feat && await feat.isOn('waBot'));
  const val = async (p) => (await db.ref(p).once('value')).val();

  const sigOk = (raw, sig) => {
    const sec = env.WA_APP_SECRET; if (!sec || !raw || !/^sha256=[0-9a-f]{64}$/.test(String(sig || ''))) return false;
    const exp = 'sha256=' + crypto.createHmac('sha256', sec).update(raw).digest('hex');
    return exp.length === String(sig).length && crypto.timingSafeEqual(Buffer.from(exp), Buffer.from(String(sig)));
  };
  async function send(to, text) {   // balasan teks dalam tetingkap 24 jam (dimulakan customer)
    if (!fetchF || !env.WA_ACCESS_TOKEN || !env.WA_PHONE_NUMBER_ID || /BELUM|^x$/.test(env.WA_ACCESS_TOKEN)) return { ok: false, why: 'tiada-konfigurasi' };
    try {
      const r = await fetchF('https://graph.facebook.com/v21.0/' + encodeURIComponent(env.WA_PHONE_NUMBER_ID) + '/messages', { method: 'POST', headers: { Authorization: 'Bearer ' + env.WA_ACCESS_TOKEN, 'Content-Type': 'application/json' },
        body: JSON.stringify({ messaging_product: 'whatsapp', to: String(to), type: 'text', text: { preview_url: true, body: String(text).slice(0, 4000) } }) });
      return { ok: r.ok, status: r.status };
    } catch (e) { return { ok: false, why: 'rangkaian' }; }
  }
  const linkOf = (q) => {
    const p = new URLSearchParams();
    if (q.pk) { p.set('pk', q.pk.lat + ',' + q.pk.lng); p.set('pa', clean(q.pk.a || 'Lokasi ambil', 200)); }
    if (q.dk) { p.set('dk', q.dk.lat + ',' + q.dk.lng); p.set('da', clean(q.dk.a || 'Lokasi hantar', 200)); }
    if (q.n) p.set('n', clean(q.n, 600)); p.set('src', 'wa');
    return base + 'customer.html?' + p.toString();
  };

  /** Proses satu mesej masuk. Pulangkan tindakan (untuk ujian). */
  async function handle(m, contact) {
    const t = nowF(), waId = String(m.from || ''); if (!/^\d{8,15}$/.test(waId)) return 'abai';
    const seen = await db.ref('wa/seen/' + String(m.id || '').replace(/[.#$/[\]]/g, '_').slice(0, 120)).transaction((v) => (v ? undefined : t));
    if (!seen.committed) return 'ulang';
    const sid = sidOf(waId); if (await val('wa/blok/' + sid)) return 'disekat';
    const mode = (await val('settings/waBot/mode')) === 'balas' ? 'balas' : 'dengar', reply = async (s) => (mode === 'balas' ? send(waId, s) : null);
    const ref = db.ref('wa/s/' + sid); let s = (await val('wa/s/' + sid)) || {};
    if (s.at && t - s.at > 3 * 3600e3) s = {};   // sesi tamat selepas 3 jam
    const name = clean(contact && contact.profile && contact.profile.name, 60);
    if (m.type === 'location' && m.location && isFinite(m.location.latitude) && isFinite(m.location.longitude)) {
      const L = { lat: +(+m.location.latitude).toFixed(6), lng: +(+m.location.longitude).toFixed(6), a: clean(m.location.name || m.location.address || '', 200) };
      if (Math.abs(L.lat) > 90 || Math.abs(L.lng) > 180) return 'abai';
      if (!s.pk || s.q) { s = { pk: L, at: t }; await ref.set(s); await reply('✔ Lokasi AMBIL diterima.\nSekarang kongsi lokasi HANTAR (📎 → Lokasi).'); return 'pk'; }
      s.dk = L; s.at = t; const q = db.ref('wa/q').push();
      await q.set({ sid, phone: waId, name, pk: s.pk, dk: L, n: '', at: t, st: 'baru' }); s.q = q.key; await ref.set(s);
      await reply('✔ Lokasi HANTAR diterima.\nTulis barang yang perlu dihantar & cara bayar (Tunai / Online). Admin akan hantar pautan tempahan untuk anda sahkan — caj dipaparkan sebelum anda sahkan.');
      return 'dk';
    }
    if (m.type === 'text' && m.text && m.text.body) {
      const body = clean(m.text.body, 600);
      if (s.q) {
        const qr = db.ref('wa/q/' + s.q); await qr.transaction((q) => { if (!q) return q; q.n = clean((q.n ? q.n + ' | ' : '') + body, 600); if (/online|fpx|transfer|bank/i.test(body)) q.pay = 'online'; else if (/tunai|cash/i.test(body)) q.pay = 'tunai'; if (HANDOFF.test(body)) q.ho = true; q.at2 = t; return q; });
        if (HANDOFF.test(body)) await reply('Baik, admin kami akan membalas anda sebentar lagi 🙏'); return 'nota';
      }
      if (HANDOFF.test(body)) { const q = db.ref('wa/q').push(); await q.set({ sid, phone: waId, name, n: body, at: t, st: 'baru', ho: true }); await reply('Baik, admin kami akan membalas anda sebentar lagi 🙏'); return 'admin'; }
      if (!s.pk) { await ref.set({ at: t }); await reply('Assalamualaikum & terima kasih menghubungi MYRIDERKU 🛵\nUntuk tempahan ambil & hantar, sila kongsi lokasi AMBIL dahulu (📎 → Lokasi).\nAtau tempah terus dalam app: ' + base + 'customer.html'); return 'sapa'; }
      return 'teks';
    }
    return 'abai';
  }

  // Vercel menghurai JSON lebih awal (tiada rawBody) → bina semula gaya Meta (\uXXXX untuk bukan-ASCII, \/ untuk slash).
  const metaJson = (o) => JSON.stringify(o).replace(/[\u007f-\uffff]/g, (c) => '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4)).replace(/\//g, '\\/');
  async function readRaw(req) {
    if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return Buffer.from(metaJson(req.body));
    if (typeof req.body === 'string') return Buffer.from(req.body);
    return null;
  }
  /** HTTP: GET pengesahan Meta; POST mesej (tandatangan wajib). Sentiasa balas 200 dengan cepat untuk POST yang sah. */
  async function hook(req, res) {
    if (req.method === 'GET') {
      const q = req.query || {};
      const want = String(env.WA_VERIFY_TOKEN || '').trim(), got = String(q['hub.verify_token'] || '').trim();
      if (q['hub.mode'] === 'subscribe' && want && !/BELUM|^x$/.test(want) && got === want) return res.status(200).send(String(q['hub.challenge'] || ''));
      // sebab ringkas (tiada nilai rahsia didedahkan) untuk memudahkan semakan tetapan
      return res.status(403).send('forbidden: ' + (!want ? 'WA_VERIFY_TOKEN tiada di pelayan' : q['hub.mode'] !== 'subscribe' ? 'hub.mode bukan subscribe' : got.toLowerCase() === want.toLowerCase() ? 'huruf besar/kecil berbeza' : 'token tidak sepadan'));
    }
    if (req.method !== 'POST') return res.status(405).send('method');
    const raw = req.rawBody || await readRaw(req); if (!sigOk(raw, req.headers && req.headers['x-hub-signature-256'])) return res.status(401).send('signature');
    let body = null; try { body = JSON.parse(Buffer.isBuffer(raw) ? raw.toString('utf8') : String(raw)); } catch (e) { return res.status(400).send('json'); }
    if (!(await on())) return res.status(200).send('off');
    try {
      for (const e of (body && body.entry) || []) for (const c of e.changes || []) {
        const v = c.value || {}, contacts = v.contacts || [];
        for (const m of (v.messages || []).slice(0, 20)) await handle(m, contacts.find((x) => x.wa_id === m.from) || contacts[0]);
      }
    } catch (e) { console.error('waHook', e); }
    return res.status(200).send('ok');
  }

  /** Callable Admin: senarai / hantar pautan / tolak / sekat / mod. */
  async function api(req) {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = (req && req.data) || {}, op = String(d.op || 'senarai'), id = String(d.id || '').replace(/[.#$/[\]]/g, '').slice(0, 40);
    if (op === 'senarai') {
      const all = (await val('wa/q')) || {}, mode = (await val('settings/waBot/mode')) || 'dengar';
      const rows = Object.entries(all).map(([k, q]) => Object.assign({ id: k, link: (q.pk || q.dk) ? linkOf(q) : null }, q)).sort((a, b) => b.at - a.at).slice(0, 60);
      return { ok: true, rows, mode, on: await on(), ready: !!(env.WA_ACCESS_TOKEN && env.WA_PHONE_NUMBER_ID && env.WA_APP_SECRET && env.WA_VERIFY_TOKEN && !/BELUM|^x$/.test(env.WA_ACCESS_TOKEN)) };
    }
    if (op === 'mod') { await db.ref('settings/waBot/mode').set(d.v === 'balas' ? 'balas' : 'dengar'); return { ok: true }; }
    const q = id && await val('wa/q/' + id); if (!q) throw new HttpsError('not-found', 'Tiada.');
    if (op === 'pautan') {
      const link = linkOf(q), txt = 'Terima kasih kerana menghubungi MYRIDERKU 😊\nTempahan anda sudah kami sediakan. Tekan pautan ini, semak & tekan Sahkan (caj dipaparkan sebelum anda sahkan' + (q.pay === 'online' ? '; pilih Bayar Online di skrin bayaran' : '') + '):\n👉 ' + link + '\n\nSelepas disahkan, anda boleh jejak rider secara langsung 🛵';
      const r = await send(q.phone, txt); await db.ref('wa/q/' + id).update({ st: r.ok ? 'dihantar' : q.st, sentAt: r.ok ? nowF() : null, err: r.ok ? null : (r.why || ('http ' + r.status)) });
      return { ok: r.ok, link, why: r.ok ? null : (r.why || 'Meta menolak (semak token / tetingkap 24 jam)') };
    }
    if (op === 'tolak') { await db.ref('wa/q/' + id).update({ st: 'tolak', at3: nowF() }); return { ok: true }; }
    if (op === 'selesai') { await db.ref('wa/q/' + id).update({ st: 'selesai', at3: nowF() }); return { ok: true }; }
    if (op === 'sekat') { await db.ref().update({ ['wa/blok/' + q.sid]: nowF(), ['wa/q/' + id + '/st']: 'disekat' }); return { ok: true }; }
    throw new HttpsError('invalid-argument', 'Op tidak sah.');
  }

  return { hook, api, handle, sigOk, linkOf, sidOf };
};
