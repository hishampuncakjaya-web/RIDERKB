/* MYRIDERKU — ⏰ Waktu Berniaga & 🏖️ Cuti Kedai. Kos sifar; TIADA wang/komisen/wallet disentuh.
   Vendor tetapkan waktu buka setiap hari (Ahad–Sabtu, boleh lepas tengah malam cth. 18:00-02:00, kosong = tutup hari itu)
   dan tarikh cuti (maks 60 hari). Disimpan di vshops/{v}/jam = {auto, d:[7 × "HH:MM-HH:MM" | ""]} dan vshops/{v}/cuti = {dari, hingga, nota}.
   Suis Buka/Tutup sedia ada kekal sebagai suis utama: kedai hanya menerima pesanan bila suis BUKA **dan** dalam waktu berniaga
   **dan** bukan hari cuti. Disahkan di pelayan (marketplace.createMarketplaceOrder) & dipaparkan kepada pelanggan.
   Pra-pesanan/borong/servis ikut peraturan sedia ada masing-masing. Suis Admin: waktuNiaga (lalai MATI) — mengawal tetapan sahaja.
   🇲🇾 Cuti Umum: Admin isi senarai RASMI di publicConfig/cutiUmum/{YYYY-MM-DD} = {n, ng:['*'] | [negeri…]} (tiada tarikh rekaan —
   cuti bergantung anak bulan diisi selepas pengumuman rasmi). Vendor pilih jam.cu=true + jam.negeri → kedai tutup automatik
   pada cuti umum nasional ('*') atau negerinya. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const MY = 8 * 3600e3, DAY = 864e5;
const RG = /^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)$/, YMD = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const mins = (h, m) => (+h) * 60 + (+m);
const ymd = (t) => new Date(t + MY).toISOString().slice(0, 10);
const NEGERI = ['Johor', 'Kedah', 'Kelantan', 'Melaka', 'Negeri Sembilan', 'Pahang', 'Perak', 'Perlis', 'Pulau Pinang', 'Sabah', 'Sarawak', 'Selangor', 'Terengganu', 'W.P. Kuala Lumpur', 'W.P. Labuan', 'W.P. Putrajaya'];
/** Cuti umum yang terpakai pada tarikh d bagi negeri ng (atau null). */
function holOf(hol, d, ng) { const h = hol && hol[d]; if (!h || !h.n) return null; const L = Array.isArray(h.ng) ? h.ng : Object.values(h.ng || {}); return L.includes('*') || (ng && L.includes(ng)) ? h : null; }
function rng(s) { const m = RG.exec(String(s || '')); return m ? [mins(m[1], m[2]), mins(m[3], m[4])] : null; }
/** Status sebenar kedai pada masa now: {ok, why:'cuti'|'luar'|null, hingga?} — tidak menyemak suis Buka. */
function openNow(sh, now, hol) {
  now = now || Date.now(); if (!sh) return { ok: false, why: null };
  if (+sh.rehat > now && +sh.rehat - now <= 61 * 60e3) return { ok: false, why: 'rehat', hingga: +sh.rehat };   // ⏸️ Rehat Sekejap
  const c = sh.cuti, today = ymd(now);
  if (c && YMD.test(c.dari) && YMD.test(c.hingga) && today >= c.dari && today <= c.hingga) return { ok: false, why: 'cuti', hingga: c.hingga };
  const j = sh.jam;
  if (j && j.cu === true) { const h = holOf(hol, today, j.negeri); if (h) return { ok: false, why: 'cuti', hingga: today, nota: String(h.n).slice(0, 60) }; } if (!j || j.auto !== true || !Array.isArray(j.d)) return { ok: true, why: null };
  const d = new Date(now + MY), dow = d.getUTCDay(), t = d.getUTCHours() * 60 + d.getUTCMinutes();
  const r = rng(j.d[dow]); if (r && (r[1] > r[0] ? t >= r[0] && t < r[1] : t >= r[0])) return { ok: true, why: null };
  const y = rng(j.d[(dow + 6) % 7]); if (y && y[1] <= y[0] && t < y[1]) return { ok: true, why: null };   // ekor malam semalam
  return { ok: false, why: 'luar' };
}

module.exports = (db, requireAuth, isAdmin, deps) => {
  const { feat } = deps || {};
  const api = {};
  api.waktuNiaga = async (req) => {
    const uid = requireAuth(req), d = req.data || {}, op = String(d.op || 'info');
    const on = !!(feat && await feat.isOn('waktuNiaga'));
    const [v, sh] = await Promise.all([db.ref('vendors/' + uid).once('value'), db.ref('vshops/' + uid).once('value')]).then((x) => x.map((s) => s.val()));
    const hol = (await db.ref('publicConfig/cutiUmum').once('value')).val() || {};
    if (op === 'info') {
      const t0 = ymd(Date.now()), ng = sh && sh.jam && sh.jam.negeri;
      const akan = Object.entries(hol).filter(([k]) => YMD.test(k) && k >= t0 && Date.parse(k) - Date.now() < 120 * DAY).sort().map(([k, h]) => ({ t: k, n: String(h.n || '').slice(0, 60), kena: !!holOf(hol, k, ng) }));
      return { ok: true, enabled: on, jam: (sh && sh.jam) || null, cuti: (sh && sh.cuti) || null, st: openNow(sh || {}, Date.now(), hol), negeriL: NEGERI, akan };
    }
    if (op === 'umumSet' || op === 'umumPadam') {
      if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
      const t = String(d.tarikh || ''); if (!YMD.test(t)) throw new HttpsError('invalid-argument', 'Tarikh tidak sah.');
      if (op === 'umumPadam') { await db.ref('publicConfig/cutiUmum/' + t).remove(); return { ok: true }; }
      const n = String(d.n || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60); if (n.length < 3) throw new HttpsError('invalid-argument', 'Nama cuti diperlukan.');
      const ng = Array.isArray(d.ng) && d.ng.includes('*') ? ['*'] : (Array.isArray(d.ng) ? d.ng.filter((x) => NEGERI.includes(x)) : []);
      if (!ng.length) throw new HttpsError('invalid-argument', 'Pilih Nasional atau sekurang-kurangnya satu negeri.');
      await db.ref('publicConfig/cutiUmum/' + t).set({ n, ng, at: Date.now() }); return { ok: true };
    }
    if (op === 'umumSenarai') { if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.'); return { ok: true, hol, negeriL: NEGERI }; }
    if (!on) throw new HttpsError('failed-precondition', 'Ciri Waktu Berniaga belum diaktifkan.');
    if (!v || v.approved !== true || v.suspended === true || !sh) throw new HttpsError('permission-denied', 'Kedai anda belum diluluskan.');
    if (op === 'jam') {
      const arr = Array.isArray(d.d) ? d.d : []; if (arr.length !== 7) throw new HttpsError('invalid-argument', 'Perlu 7 hari.');
      const out = arr.map((s) => { s = String(s || '').trim(); if (!s) return ''; const r = rng(s); if (!r || r[0] === r[1]) throw new HttpsError('invalid-argument', 'Waktu tidak sah: ' + s.slice(0, 20)); return s; });
      const negeri = NEGERI.includes(String(d.negeri || '')) ? String(d.negeri) : null;
      if (d.cu === true && !negeri) throw new HttpsError('invalid-argument', 'Pilih negeri kedai untuk cuti umum.');
      const jam = { auto: d.auto === true, d: out, cu: d.cu === true, negeri, at: Date.now() };
      if (jam.auto && out.every((x) => !x)) throw new HttpsError('invalid-argument', 'Tetapkan sekurang-kurangnya satu hari buka.');
      await db.ref('vshops/' + uid + '/jam').set(jam);
      return { ok: true, jam, st: openNow(Object.assign({}, sh, { jam }), Date.now(), hol) };
    }
    if (op === 'cuti') {
      const dari = String(d.dari || ''), hingga = String(d.hingga || ''), nota = String(d.nota || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
      if (!YMD.test(dari) || !YMD.test(hingga) || hingga < dari) throw new HttpsError('invalid-argument', 'Tarikh cuti tidak sah.');
      if (hingga < ymd(Date.now())) throw new HttpsError('invalid-argument', 'Tarikh cuti sudah berlalu.');
      if (Date.parse(hingga) - Date.parse(dari) > 60 * DAY) throw new HttpsError('invalid-argument', 'Cuti maksimum 60 hari.');
      const cuti = { dari, hingga, nota, at: Date.now() };
      await db.ref('vshops/' + uid + '/cuti').set(cuti);
      return { ok: true, cuti, st: openNow(Object.assign({}, sh, { cuti }), Date.now(), hol) };
    }
    if (op === 'cutiBatal') { await db.ref('vshops/' + uid + '/cuti').remove(); return { ok: true }; }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  return { api };
};
module.exports.openNow = openNow;
