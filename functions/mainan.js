/* 🎮 Check-in Harian, Game Ringan, Liga Mingguan & Cabar Kawan (suis checkinGame). Ganjaran LENCANA/GELARAN sahaja — tiada wang/baucar.
   Anti-tipu: sesi permainan dimulakan di pelayan (token sekali guna), masa main disemak (≥ 29 s), skor dihadkan ikut maksimum
   yang mungkin, had 15 permainan sehari, akaun tetamu tidak boleh menyertai. Nama dipapar ringkas (cth. "Aminah R.").
   Laluan: mainanCI/{uid}, mainanSesi/{uid}/{id}, mainanW/{minggu}/{uid}, mainanBest/{uid}, mainanHari/{ymd}/{uid},
           mainanGeng/{kod}, mainanAhli/{uid}, mainanCabar/{kod}. (Akar rules .read false — pelayan sahaja.) */
const { HttpsError } = require('firebase-functions/v2/https');
const crypto = require('crypto');
const MYT = 8 * 3600e3, DAY = 864e5;
const GAMES = { laju: { cap: 900, n: '🛵 Rider Laju' }, teka: { cap: 2000, n: '🧠 Teka Menu' }, tap: { cap: 420, n: '⚡ Tap Pantas' } };
const HAD_TAMU = 5, HAD_SEHARI = 15, MIN_MS = 29e3, MAX_MS = 300e3, LENCANA_CI = [3, 7, 14, 30, 60, 100];
const ymd = (t) => new Date(t + MYT).toISOString().slice(0, 10);
const minggu = (t) => { const x = new Date(t + MYT); const dow = (x.getUTCDay() + 6) % 7; return ymd(t - dow * DAY); };   // Isnin (MYT)
const KOD = /^[A-Z0-9]{6}$/;
const kod = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; const b = crypto.randomBytes(6); for (let i = 0; i < 6; i++) s += A[b[i] % A.length]; return s; };
const bersih = (s, n) => String(s == null ? '' : s).replace(/[<>\u0000-\u001F]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const ringkas = (nm) => { const p = bersih(nm, 40).split(' ').filter(Boolean); if (!p.length) return 'Pemain'; return p[0].slice(0, 14) + (p.length > 1 ? ' ' + p[p.length - 1][0].toUpperCase() + '.' : ''); };

module.exports = (db, requireAuth, deps) => {
  const val = async (p) => (await db.ref(p).once('value')).val();
  const daftar = (req) => {
    const uid = requireAuth(req), prov = req.auth && req.auth.token && req.auth.token.firebase && req.auth.token.firebase.sign_in_provider;
    if (prov === 'anonymous') throw new HttpsError('failed-precondition', 'Daftar akaun (E-mel atau Google) untuk bermain & masuk liga.');
    return uid;
  };
  const siapa = async (uid) => {
    const [c, r, v, sh, pr] = await Promise.all(['customers/', 'riders/', 'vendors/', 'vshops/', 'social/profiles/'].map((p) => val(p + uid)));
    const peranan = v && v.approved === true ? 'vendor' : r && r.approved === true ? 'rider' : 'pelanggan';
    const nama = peranan === 'vendor' ? bersih((sh && sh.name) || 'Kedai', 22) : ringkas((r && peranan === 'rider' && r.name) || (c && c.name) || (pr && pr.name) || '');
    const sm = peranan !== 'vendor' && deps && deps.samaran ? await deps.samaran.nama(uid) : null;   // 🎭
    return { nama: sm || nama, peranan, kawasan: bersih(pr && pr.area, 30) || null };
  };
  const ops = {};

  /* ---------- Status ---------- */
  ops.status = async (uid) => {
    const now = Date.now(), w = minggu(now), today = ymd(now);
    const [ci, best, wk, hari, geng] = await Promise.all([val('mainanCI/' + uid), val('mainanBest/' + uid), val('mainanW/' + w + '/' + uid), val('mainanHari/' + today + '/' + uid), val('mainanAhli/' + uid)]);
    const g = geng ? await val('mainanGeng/' + geng) : null;
    const c = ci || {}, streak = c.last === today || c.last === ymd(now - DAY) ? (+c.streak || 0) : 0;
    const gc = +((await val('mainanGC/' + uid)) || 0);
    return { enabled: true, gc, checkin: { hariIni: c.last === today, streak, terbaik: +c.best || 0, jumlah: +c.total || 0, lencana: LENCANA_CI.filter((x) => (+c.best || 0) >= x), seterusnya: LENCANA_CI.find((x) => streak < x) || null, hari: Object.keys(c.d || {}).filter((k) => k >= ymd(now - 34 * DAY)) },
      games: Object.keys(GAMES).map((k) => ({ k, n: GAMES[k].n, best: +((best || {})[k]) || 0, minggu: +(((wk || {}).g || {})[k]) || 0 })),
      mingguIni: +((wk || {}).t) || 0, bakiMain: Math.max(0, HAD_SEHARI - (+hari || 0)), had: HAD_SEHARI,
      geng: g ? { kod: geng, nama: g.nama, ahli: +g.n || 0, ketua: g.owner === uid } : null };
  };

  /* ---------- 📅 Check-in Harian ---------- */
  ops.checkin = async (uid) => {
    const now = Date.now(), today = ymd(now), yest = ymd(now - DAY);
    let baru = false, out = null;
    await db.ref('mainanCI/' + uid).transaction((c) => {
      baru = false; c = c || {}; if (c.last === today) { out = c; return; }
      baru = true; c.streak = c.last === yest ? (+c.streak || 0) + 1 : 1; c.best = Math.max(+c.best || 0, c.streak); c.total = (+c.total || 0) + 1; c.last = today;
      c.d = c.d || {}; c.d[today] = 1; Object.keys(c.d).forEach((k) => { if (k < ymd(now - 40 * DAY)) delete c.d[k]; });
      out = c; return c;
    });
    if (!out) out = (await val('mainanCI/' + uid)) || {};
    return { ok: true, baru, streak: +out.streak || 0, lencanaBaru: baru && LENCANA_CI.includes(+out.streak) ? +out.streak : null };
  };

  /* ---------- 🎮 Game: mula → hantar ---------- */
  ops.mula = async (uid, d, tamu) => {
    const g = String(d.game || ''); if (!GAMES[g]) throw new HttpsError('invalid-argument', 'Permainan tidak sah.');
    const today = ymd(Date.now()), cab = KOD.test(String(d.cabar || '')) ? String(d.cabar) : null, HAD = tamu ? HAD_TAMU : HAD_SEHARI;
    if (tamu) {   // ⚔️ tetamu hanya boleh main melalui pautan cabaran yang sah (maks HAD_TAMU sehari, maks 500 tetamu setiap cabaran)
      const c = cab ? await val('mainanCabar/' + cab) : null;
      if (!c || c.g !== g || Date.now() - c.at > 7 * DAY) throw new HttpsError('failed-precondition', 'Daftar akaun (E-mel atau Google) untuk bermain & masuk liga.');
      const t = await db.ref('mainanCabar/' + cab + '/tamu').transaction((n) => ((+n || 0) >= 500 ? undefined : (+n || 0) + 1));
      if (!t.committed) throw new HttpsError('resource-exhausted', 'Cabaran ini sangat popular! Daftar untuk terus bermain.');
    }
    const r = await db.ref('mainanHari/' + today + '/' + uid).transaction((n) => ((+n || 0) >= HAD ? undefined : (+n || 0) + 1));
    if (!r.committed) throw new HttpsError('resource-exhausted', tamu ? 'Daftar percuma untuk terus bermain hari ini 🎮' : 'Had ' + HAD_SEHARI + ' permainan hari ini dicapai. Jumpa esok! 👋');
    const id = crypto.randomBytes(9).toString('hex'), seed = crypto.randomBytes(4).readUInt32BE(0);
    await db.ref('mainanSesi/' + uid).set({ [id]: { g, at: Date.now(), seed, cabar: cab } });   // satu sesi aktif sahaja
    return { ok: true, id, seed, saat: 30, baki: HAD - r.snapshot.val(), tetamu: !!tamu };
  };
  ops.hantar = async (uid, d, tamu) => {
    const id = String(d.id || ''); if (!/^[a-f0-9]{18}$/.test(id)) throw new HttpsError('invalid-argument', 'Sesi tidak sah.');
    let s = null;
    await db.ref('mainanSesi/' + uid + '/' + id).transaction((x) => { s = x; return null; });   // sekali guna
    if (!s) throw new HttpsError('failed-precondition', 'Sesi tamat atau sudah dihantar.');
    const now = Date.now(), el = now - (+s.at || 0), G = GAMES[s.g];
    if (el < MIN_MS) throw new HttpsError('failed-precondition', 'Permainan belum tamat.');
    if (el > MAX_MS) throw new HttpsError('deadline-exceeded', 'Sesi tamat. Main semula.');
    const skor = Math.floor(+d.skor);
    if (!Number.isFinite(skor) || skor < 0 || skor > G.cap) throw new HttpsError('invalid-argument', 'Skor tidak sah.');
    let cabar = null;
    if (s.cabar) {
      const c = await val('mainanCabar/' + s.cabar);
      if (c && c.g === s.g && c.uid !== uid && now - c.at < 7 * DAY) {
        const menang = skor > c.skor; cabar = { menang, sasaran: c.skor, oleh: c.nama };
        await db.ref('mainanCabar/' + s.cabar).transaction((x) => { if (!x) return x; x.main = (+x.main || 0) + 1; if (menang) x.kalah = (+x.kalah || 0) + 1; return x; });
      }
    }
    if (tamu) {   // skor tetamu TIDAK masuk liga; token 24 j untuk disimpan selepas daftar
      const tok = crypto.randomBytes(16).toString('hex');
      await db.ref('mainanTT/' + tok).set({ g: s.g, skor, cabar: s.cabar || null, at: now, anon: uid });
      return { ok: true, skor, rekod: false, mingguBaru: false, cabar, tetamu: true, simpan: tok };
    }
    return Object.assign({ ok: true, skor, cabar }, await rekodSkor(uid, s.g, skor, now));
  };
  const rekodSkor = async (uid, g, skor, now) => {
    const s = { g }, w = minggu(now), me = await siapa(uid);
    let rekod = false, mingguBaru = false;
    await db.ref('mainanBest/' + uid + '/' + s.g).transaction((b) => { rekod = false; if (skor > (+b || 0)) { rekod = true; return skor; } return; });
    await db.ref('mainanW/' + w + '/' + uid).transaction((x) => {
      mingguBaru = false; x = x || { g: {} }; x.g = x.g || {}; if (skor > (+x.g[s.g] || 0)) { x.g[s.g] = skor; mingguBaru = true; }
      x.t = Object.keys(GAMES).reduce((a, k) => a + (+x.g[k] || 0), 0) + (+x.m || 0); x.nama = me.nama; x.p = me.peranan; x.a = me.kawasan; return x;
    });
    const geng = await val('mainanAhli/' + uid); if (geng) await db.ref('mainanW/' + w + '/' + uid + '/geng').set(geng);
    return { rekod, mingguBaru };
  };
  /** Simpan skor tetamu selepas daftar + 🤝 lencana Geng Cabar (pemain BAHARU sahaja, sekali, kedua-dua pihak). */
  ops.simpanTetamu = async (uid, d) => {
    const tok = String(d.tok || ''); if (!/^[a-f0-9]{32}$/.test(tok)) throw new HttpsError('invalid-argument', 'Token tidak sah.');
    let t = null; await db.ref('mainanTT/' + tok).transaction((x) => { t = x; return null; });
    if (!t || Date.now() - +t.at > DAY || !GAMES[t.g]) throw new HttpsError('not-found', 'Skor tetamu tamat atau sudah disimpan.');
    const baru = !(await val('mainanBest/' + uid)) && !(await val('mainanCI/' + uid));
    const r = await rekodSkor(uid, t.g, Math.min(+t.skor || 0, GAMES[t.g].cap), Date.now());
    let gengCabar = false;
    const c = t.cabar ? await val('mainanCabar/' + t.cabar) : null;
    if (baru && c && c.uid !== uid) {
      const j = await db.ref('mainanJemput/' + uid).transaction((x) => (x ? undefined : { oleh: c.uid, at: Date.now() }));
      if (j.committed) { gengCabar = true; await Promise.all([db.ref('mainanGC/' + c.uid).transaction((n) => (+n || 0) + 1), db.ref('mainanGC/' + uid).transaction((n) => (+n || 0) + 1)]); }
    }
    return Object.assign({ ok: true, skor: +t.skor || 0, game: GAMES[t.g].n, gengCabar, oleh: c ? c.nama : null }, r);
  };

  /* ---------- 🏆 Liga Mingguan ---------- */
  ops.liga = async (uid, d) => {
    const jenis = ['individu', 'geng', 'kawasan', 'peranan'].includes(d.jenis) ? d.jenis : 'individu';
    const w = minggu(Date.now()), all = (await val('mainanW/' + w)) || {};
    let rows;
    if (jenis === 'individu') rows = Object.entries(all).map(([u, x]) => ({ id: u, n: x.nama || 'Pemain', t: +x.t || 0, saya: u === uid }));
    else {
      const key = jenis === 'geng' ? 'geng' : jenis === 'kawasan' ? 'a' : 'p', grp = {};
      Object.entries(all).forEach(([u, x]) => { const k = x[key]; if (!k) return; grp[k] = grp[k] || { id: k, t: 0, ahli: 0, saya: false }; grp[k].t += +x.t || 0; grp[k].ahli++; if (u === uid) grp[k].saya = true; });
      rows = Object.values(grp);
      if (jenis === 'geng') { const G = await Promise.all(rows.map((r) => val('mainanGeng/' + r.id + '/nama'))); rows.forEach((r, i) => { r.n = G[i] || 'Geng'; }); }
      else if (jenis === 'peranan') rows.forEach((r) => { r.n = { pelanggan: '🛍️ Pelanggan', rider: '🛵 Rider', vendor: '🏪 Vendor' }[r.id] || r.id; });
      else rows.forEach((r) => { r.n = '📍 ' + r.id; });
    }
    rows = rows.filter((r) => r.t > 0).sort((a, b) => b.t - a.t);
    rows.forEach((r, i) => { r.rank = i + 1; });
    const mine = rows.find((r) => r.saya) || null;
    if (jenis === 'individu' && deps && deps.samaran) { const L = rows.slice(0, 20).concat(mine || []).filter((r) => (all[r.id] || {}).p !== 'vendor'), sm = await deps.samaran.peta(L.map((r) => r.id)); L.forEach((r) => { if (sm[r.id]) r.n = sm[r.id]; }); }
    const tamat = Date.parse(w + 'T00:00:00Z') - MYT + 7 * DAY;
    return { ok: true, jenis, minggu: w, tamat, top: rows.slice(0, 20).map((r) => ({ n: r.n, t: r.t, rank: r.rank, saya: r.saya, ahli: r.ahli })), saya: mine && { rank: mine.rank, t: mine.t, n: mine.n }, peserta: rows.length };
  };

  /* ---------- 👥 Geng (kumpulan) ---------- */
  ops.gengBuat = async (uid, d) => {
    const nama = bersih(d.nama, 24); if (nama.length < 3) throw new HttpsError('invalid-argument', 'Nama geng sekurang-kurangnya 3 aksara.');
    if (await val('mainanAhli/' + uid)) throw new HttpsError('failed-precondition', 'Anda sudah dalam geng. Keluar dahulu.');
    let k = null; for (let i = 0; i < 5 && !k; i++) { const c = kod(); const r = await db.ref('mainanGeng/' + c).transaction((x) => (x ? undefined : { nama, owner: uid, n: 1, at: Date.now() })); if (r.committed) k = c; }
    if (!k) throw new HttpsError('unavailable', 'Cuba lagi.');
    await db.ref('mainanAhli/' + uid).set(k);
    return { ok: true, kod: k, nama };
  };
  ops.gengMasuk = async (uid, d) => {
    const k = String(d.kod || '').toUpperCase(); if (!KOD.test(k)) throw new HttpsError('invalid-argument', 'Kod geng tidak sah.');
    if (await val('mainanAhli/' + uid)) throw new HttpsError('failed-precondition', 'Anda sudah dalam geng. Keluar dahulu.');
    const r = await db.ref('mainanGeng/' + k).transaction((x) => { if (!x) return x; if ((+x.n || 0) >= 20) return; x.n = (+x.n || 0) + 1; return x; });
    if (!r.snapshot.exists()) throw new HttpsError('not-found', 'Geng tidak ditemui.');
    if (!r.committed) throw new HttpsError('resource-exhausted', 'Geng sudah penuh (20 ahli).');
    await db.ref('mainanAhli/' + uid).set(k);
    return { ok: true, kod: k, nama: r.snapshot.val().nama };
  };
  ops.gengKeluar = async (uid) => {
    const k = await val('mainanAhli/' + uid); if (!k) return { ok: true };
    await db.ref('mainanAhli/' + uid).remove();
    await db.ref('mainanGeng/' + k).transaction((x) => { if (!x) return x; x.n = Math.max(0, (+x.n || 1) - 1); return x.n ? x : null; });
    await db.ref('mainanW/' + minggu(Date.now()) + '/' + uid + '/geng').remove();
    return { ok: true };
  };

  /* ---------- 🎯 Misi Harian (suis misiHarian) — disahkan daripada data sebenar; +100 mata liga setiap misi; tiada wang ---------- */
  const MISI = {
    ci: { n: '📅 Check-in hari ini', ok: async (uid, t) => ((await val('mainanCI/' + uid + '/last')) === t) },
    main: { n: '🎮 Main 1 game', ok: async (uid, t) => (+(await val('mainanHari/' + t + '/' + uid)) || 0) >= 1 },
    pesan: { n: '🛍️ Selesaikan 1 pesanan', ok: async (uid, t) => (await custOrders(uid)).some((o) => o.status === 'selesai' && ymd(doneAt(o)) === t) },
    baru: { n: '🏪 Cuba 1 kedai baharu', ok: async (uid, t) => {
      const L = (await custOrders(uid)).filter((o) => o.status === 'selesai'); const seen = {}, today = [];
      for (const o of L.sort((a, b) => doneAt(a) - doneAt(b))) { const ix = await val('mkIndex/' + o.id); const v = ix && ix.vendorUid; if (!v) continue; if (ymd(doneAt(o)) === t && !seen[v]) today.push(v); seen[v] = 1; }
      return today.length > 0; } },
    ulas: { n: '📝 Tulis 1 ulasan pesanan', ok: async (uid, t) => { for (const o of (await custOrders(uid)).slice(-15)) { const r = await val('social/reviewed/' + o.id); if (r && r.by === uid && ymd(+r.at || 0) === t) return true; } return false; } },
    hantar3: { n: '🛵 Hantar 3 pesanan', ok: async (uid, t) => Object.values((await db.ref('orders').orderByChild('riderUid').equalTo(uid).limitToLast(80).once('value')).val() || {}).filter((o) => o && o.status === 'selesai' && ymd(doneAt(o)) === t).length >= 3 },
    siap3: { n: '🏪 Selesaikan 3 pesanan kedai', ok: async (uid, t) => Object.values((await db.ref('vorders/' + uid).orderByKey().limitToLast(120).once('value')).val() || {}).filter((o) => o && o.status === 'selesai' && ymd(+((o.t || {}).selesai) || 0) === t).length >= 3 },
    poster: { n: '📣 Kongsi poster menu hari ini', ok: async (uid, t) => !!(await val('mainanPoster/' + t + '/' + uid)) }
  };
  const doneAt = (o) => Number((o.t || {}).selesai || o.completedAt || o.updatedAt || o.createdAt || 0);
  const custOrders = async (uid) => { const v = (await db.ref('orders').orderByChild('customerUid').equalTo(uid).limitToLast(60).once('value')).val() || {}; return Object.entries(v).map(([id, o]) => Object.assign({ id }, o)).filter((o) => o.customerUid === uid); };
  const misiHari = (peranan, t) => { const day = Math.floor(Date.parse(t) / DAY); const third = peranan === 'rider' ? 'hantar3' : peranan === 'vendor' ? (day % 2 ? 'siap3' : 'poster') : ['pesan', 'baru', 'ulas'][day % 3]; return ['ci', 'main', third]; };
  ops.misi = async (uid) => {
    if (!(await deps.feat.isOn('misiHarian'))) return { misiOn: false };
    const t = ymd(Date.now()), me = await siapa(uid), ks = misiHari(me.peranan, t), done = (await val('mainanMisi/' + t + '/' + uid)) || {};
    const st = await Promise.all(ks.map((k) => (done[k] ? true : MISI[k].ok(uid, t).catch(() => false))));
    return { misiOn: true, misi: ks.map((k, i) => ({ k, n: MISI[k].n, siap: !!st[i], dituntut: !!done[k] })), jumlah: +(await val('mainanMisiN/' + uid)) || 0, mata: 100 };
  };
  ops.tuntut = async (uid, d) => {
    if (!(await deps.feat.isOn('misiHarian'))) throw new HttpsError('failed-precondition', 'Misi Harian belum diaktifkan.');
    const t = ymd(Date.now()), k = String(d.k || ''), me = await siapa(uid);
    if (!misiHari(me.peranan, t).includes(k)) throw new HttpsError('invalid-argument', 'Misi tiada hari ini.');
    if (!(await MISI[k].ok(uid, t))) throw new HttpsError('failed-precondition', 'Misi belum selesai.');
    const r = await db.ref('mainanMisi/' + t + '/' + uid + '/' + k).transaction((x) => (x ? undefined : Date.now()));
    if (!r.committed) throw new HttpsError('already-exists', 'Ganjaran misi ini sudah dituntut.');
    await db.ref('mainanW/' + minggu(Date.now()) + '/' + uid).transaction((x) => { x = x || { g: {} }; x.g = x.g || {}; x.m = (+x.m || 0) + 100; x.t = Object.keys(GAMES).reduce((a, g) => a + (+x.g[g] || 0), 0) + x.m; x.nama = me.nama; x.p = me.peranan; x.a = me.kawasan; return x; });
    const n = await db.ref('mainanMisiN/' + uid).transaction((c) => (+c || 0) + 1);
    return { ok: true, mata: 100, jumlah: n.snapshot.val() };
  };
  ops.poster = async (uid) => { await db.ref('mainanPoster/' + ymd(Date.now()) + '/' + uid).set(Date.now()); return { ok: true }; };   // Vendor tanda poster dikongsi (misi sahaja)

  /* ---------- ⚔️ Cabar Kawan ---------- */
  ops.cabar = async (uid, d) => {
    const g = String(d.game || ''); if (!GAMES[g]) throw new HttpsError('invalid-argument', 'Permainan tidak sah.');
    const skor = +((await val('mainanBest/' + uid + '/' + g)) || 0); if (!skor) throw new HttpsError('failed-precondition', 'Main dahulu untuk dapat skor.');
    const me = await siapa(uid);
    let k = null; for (let i = 0; i < 5 && !k; i++) { const c = kod(); const r = await db.ref('mainanCabar/' + c).transaction((x) => (x ? undefined : { uid, nama: me.nama, g, skor, at: Date.now() })); if (r.committed) k = c; }
    if (!k) throw new HttpsError('unavailable', 'Cuba lagi.');
    return { ok: true, kod: k, skor, game: GAMES[g].n };
  };

  const api = {};
  api.mainan = async (req) => {
    const d = req.data || {}, op = String(d.op || '');
    if (!(await deps.feat.isOn('checkinGame'))) return { enabled: false };
    if (op === 'lihatCabar') {   // boleh dilihat oleh sesiapa yang log masuk (termasuk tetamu) — untuk ajak daftar
      requireAuth(req);
      const k = String(d.kod || '').toUpperCase(); const c = KOD.test(k) ? await val('mainanCabar/' + k) : null;
      if (!c || Date.now() - c.at > 7 * DAY) throw new HttpsError('not-found', 'Cabaran tidak ditemui atau tamat.');
      return { enabled: true, kod: k, oleh: c.nama, game: c.g, gameN: GAMES[c.g].n, skor: c.skor, main: +c.main || 0, kalah: +c.kalah || 0 };
    }
    if (op === 'liga') { requireAuth(req); return Object.assign({ enabled: true }, await ops.liga(req.auth.uid, d)); }
    { const prov = req.auth && req.auth.token && req.auth.token.firebase && req.auth.token.firebase.sign_in_provider;
      if (prov === 'anonymous' && (op === 'mula' || op === 'hantar')) return Object.assign({ enabled: true }, await ops[op](requireAuth(req), d, true)); }
    const uid = daftar(req);
    if (!ops[op] || op === 'liga') throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    return Object.assign({ enabled: true }, await ops[op](uid, d));
  };
  /* 🔗 Pratonton pautan cabaran: /api/req/cabarPage?k=KOD. Bot (WhatsApp/FB/Telegram) baca og:* "X mencabar anda";
     manusia terus ke main.html?c=KOD (boleh main sebagai tetamu). Tiada data peribadi selain nama ringkas. */
  api.cabarPage = async (req, res) => {
    const land = String(deps.landing || 'https://riderkb-fe7e1.web.app/').replace(/\/?$/, '/');
    const k = String((req.query && req.query.k) || '').toUpperCase(), go = land + 'main.html' + (KOD.test(k) ? '?c=' + k : '');
    const ua = String((req.headers && req.headers['user-agent']) || '');
    if (!/facebookexternalhit|Facebot|meta-externalagent|WhatsApp|TelegramBot|Twitterbot|Slackbot|Discordbot|LinkedInBot|Pinterest|SkypeUriPreview|Googlebot|bingbot|Applebot|redditbot|Embedly|Iframely|preview/i.test(ua)) return res.redirect(302, go);
    let c = KOD.test(k) ? await val('mainanCabar/' + k) : null; if (c && deps.samaran) c = await deps.samaran.bersih(c);
    const E = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]));
    const ok = c && GAMES[c.g] && Date.now() - c.at < 7 * DAY;
    const title = ok ? '⚔️ ' + c.nama + ' mencabar anda: ' + c.skor + ' mata dalam ' + GAMES[c.g].n : '🎮 Main & Menang di MYRIDERKU';
    const desc = 'Rasa boleh kalahkan? Main 30 saat terus — tak perlu daftar dulu. Menang, simpan skor & masuk Liga Mingguan. Percuma.';
    res.set('Content-Type', 'text/html; charset=utf-8'); res.set('Cache-Control', 'public, max-age=300');
    return res.status(200).send('<!doctype html><html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>' + E(title) + '</title>'
      + '<meta property="og:type" content="website"><meta property="og:site_name" content="MYRIDERKU"><meta property="og:title" content="' + E(title) + '"><meta property="og:description" content="' + E(desc) + '"><meta property="og:url" content="' + E(go) + '"><meta property="og:image" content="' + E(land + 'home-c.jpg') + '"><meta name="twitter:card" content="summary_large_image">'
      + '<meta http-equiv="refresh" content="0;url=' + E(go) + '"></head><body><a href="' + E(go) + '">' + E(title) + '</a></body></html>');
  };
  return api;
};
