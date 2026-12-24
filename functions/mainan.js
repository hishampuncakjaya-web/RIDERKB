/* 🎮 Check-in Harian, Game Ringan, Liga Mingguan & Cabar Kawan (suis checkinGame). Ganjaran LENCANA/GELARAN sahaja — tiada wang/baucar.
   Anti-tipu: sesi permainan dimulakan di pelayan (token sekali guna), masa main disemak (≥ 29 s), skor dihadkan ikut maksimum
   yang mungkin, had 15 permainan sehari, akaun tetamu tidak boleh menyertai. Nama dipapar ringkas (cth. "Aminah R.").
   Laluan: mainanCI/{uid}, mainanSesi/{uid}/{id}, mainanW/{minggu}/{uid}, mainanBest/{uid}, mainanHari/{ymd}/{uid},
           mainanGeng/{kod}, mainanAhli/{uid}, mainanCabar/{kod}. (Akar rules .read false — pelayan sahaja.) */
const { HttpsError } = require('firebase-functions/v2/https');
const crypto = require('crypto');
const MYT = 8 * 3600e3, DAY = 864e5;
const GAMES = { laju: { cap: 900, n: '🛵 Rider Laju' }, teka: { cap: 2000, n: '🧠 Teka Menu' }, tap: { cap: 420, n: '⚡ Tap Pantas' } };
const HAD_SEHARI = 15, MIN_MS = 29e3, MAX_MS = 300e3, LENCANA_CI = [3, 7, 14, 30, 60, 100];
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
    return { nama, peranan, kawasan: bersih(pr && pr.area, 30) || null };
  };
  const ops = {};

  /* ---------- Status ---------- */
  ops.status = async (uid) => {
    const now = Date.now(), w = minggu(now), today = ymd(now);
    const [ci, best, wk, hari, geng] = await Promise.all([val('mainanCI/' + uid), val('mainanBest/' + uid), val('mainanW/' + w + '/' + uid), val('mainanHari/' + today + '/' + uid), val('mainanAhli/' + uid)]);
    const g = geng ? await val('mainanGeng/' + geng) : null;
    const c = ci || {}, streak = c.last === today || c.last === ymd(now - DAY) ? (+c.streak || 0) : 0;
    return { enabled: true, checkin: { hariIni: c.last === today, streak, terbaik: +c.best || 0, jumlah: +c.total || 0, lencana: LENCANA_CI.filter((x) => (+c.best || 0) >= x), seterusnya: LENCANA_CI.find((x) => streak < x) || null, hari: Object.keys(c.d || {}).filter((k) => k >= ymd(now - 34 * DAY)) },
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
  ops.mula = async (uid, d) => {
    const g = String(d.game || ''); if (!GAMES[g]) throw new HttpsError('invalid-argument', 'Permainan tidak sah.');
    const today = ymd(Date.now());
    const r = await db.ref('mainanHari/' + today + '/' + uid).transaction((n) => ((+n || 0) >= HAD_SEHARI ? undefined : (+n || 0) + 1));
    if (!r.committed) throw new HttpsError('resource-exhausted', 'Had ' + HAD_SEHARI + ' permainan hari ini dicapai. Jumpa esok! 👋');
    const cab = KOD.test(String(d.cabar || '')) ? String(d.cabar) : null;
    const id = crypto.randomBytes(9).toString('hex'), seed = crypto.randomBytes(4).readUInt32BE(0);
    await db.ref('mainanSesi/' + uid).set({ [id]: { g, at: Date.now(), seed, cabar: cab } });   // satu sesi aktif sahaja
    return { ok: true, id, seed, saat: 30, baki: HAD_SEHARI - r.snapshot.val() };
  };
  ops.hantar = async (uid, d) => {
    const id = String(d.id || ''); if (!/^[a-f0-9]{18}$/.test(id)) throw new HttpsError('invalid-argument', 'Sesi tidak sah.');
    let s = null;
    await db.ref('mainanSesi/' + uid + '/' + id).transaction((x) => { s = x; return null; });   // sekali guna
    if (!s) throw new HttpsError('failed-precondition', 'Sesi tamat atau sudah dihantar.');
    const now = Date.now(), el = now - (+s.at || 0), G = GAMES[s.g];
    if (el < MIN_MS) throw new HttpsError('failed-precondition', 'Permainan belum tamat.');
    if (el > MAX_MS) throw new HttpsError('deadline-exceeded', 'Sesi tamat. Main semula.');
    const skor = Math.floor(+d.skor);
    if (!Number.isFinite(skor) || skor < 0 || skor > G.cap) throw new HttpsError('invalid-argument', 'Skor tidak sah.');
    const w = minggu(now), me = await siapa(uid);
    let rekod = false, mingguBaru = false;
    await db.ref('mainanBest/' + uid + '/' + s.g).transaction((b) => { rekod = false; if (skor > (+b || 0)) { rekod = true; return skor; } return; });
    await db.ref('mainanW/' + w + '/' + uid).transaction((x) => {
      mingguBaru = false; x = x || { g: {} }; x.g = x.g || {}; if (skor > (+x.g[s.g] || 0)) { x.g[s.g] = skor; mingguBaru = true; }
      x.t = Object.keys(GAMES).reduce((a, k) => a + (+x.g[k] || 0), 0); x.nama = me.nama; x.p = me.peranan; x.a = me.kawasan; return x;
    });
    const geng = await val('mainanAhli/' + uid); if (geng) await db.ref('mainanW/' + w + '/' + uid + '/geng').set(geng);
    let cabar = null;
    if (s.cabar) {
      const c = await val('mainanCabar/' + s.cabar);
      if (c && c.g === s.g && c.uid !== uid && now - c.at < 7 * DAY) {
        const menang = skor > c.skor; cabar = { menang, sasaran: c.skor, oleh: c.nama };
        await db.ref('mainanCabar/' + s.cabar).transaction((x) => { if (!x) return x; x.main = (+x.main || 0) + 1; if (menang) x.kalah = (+x.kalah || 0) + 1; return x; });
      }
    }
    return { ok: true, skor, rekod, mingguBaru, cabar };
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
    const uid = daftar(req);
    if (!ops[op] || op === 'liga') throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    return Object.assign({ enabled: true }, await ops[op](uid, d));
  };
  return api;
};
