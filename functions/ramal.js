/* 📈 Ramalan Sibuk Vendor (suis ramalanSibuk) · 🗓️ Pelan Makan Mingguan (suis pelanMakan).
   Data SEBENAR sahaja. Tiada wang, komisen, wallet, harga atau tambang disentuh. Tiada pesanan/bayaran automatik.
   - Ramalan: sejarah vorders kedai sendiri 8 minggu; purata hari yang sama (esok/hari dipilih) ikut jam; % berbanding purata harian; item terlaris hari itu.
     Perlu ≥ 20 pesanan & ≥ 2 minggu data hari itu — jika tidak, "belum cukup data" (tiada anggaran rekaan).
   - Pelan Makan: pelan/{uid}/{hari 1–7}/{slot pagi|tghari|malam} = {v,item}. Peringatan notifikasi sahaja (cron), pengguna tekan untuk pesan sendiri. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const MYT = 8 * 3600e3, DAY = 864e5;
const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
const SLOT = { pagi: { n: 'Sarapan', j: 7.5 }, tghari: { n: 'Makan tengah hari', j: 11.25 }, malam: { n: 'Makan malam', j: 17.75 } };
const ID = /^[A-Za-z0-9_-]{4,128}$/;

module.exports = (db, requireAuth, deps) => {
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = (k) => deps.feat.isOn(k);
  const api = {};

  /* ---------- 📈 Ramalan Sibuk ---------- */
  api.ramalanSibuk = async (req) => {
    const uid = requireAuth(req), d = req.data || {};
    if (!(await on('ramalanSibuk'))) return { enabled: false };
    const v = await val('vendors/' + uid); if (!v || v.approved !== true) throw new HttpsError('permission-denied', 'Untuk Vendor yang diluluskan sahaja.');
    const now = Date.now(), dari = now - 56 * DAY;
    const L = Object.values((await db.ref('vorders/' + uid).limitToLast(1500).once('value')).val() || {})
      .map((o) => ({ o, t: +((o && (o.createdAt || o.at)) || (o && o.t && o.t.diterima) || 0) }))
      .filter((x) => x.t >= dari && x.t <= now && x.o.status !== 'batal' && x.o.status !== 'ditolak');
    const esok = new Date(now + MYT + DAY).getUTCDay(), hari = Number.isInteger(+d.hari) && +d.hari >= 0 && +d.hari <= 6 ? +d.hari : esok;
    const tgl = (t) => new Date(t + MYT).toISOString().slice(0, 10), dow = (t) => new Date(t + MYT).getUTCDay(), jam = (t) => new Date(t + MYT).getUTCHours();
    const hariAktif = new Set(L.map((x) => tgl(x.t))), sama = L.filter((x) => dow(x.t) === hari), mingguSama = new Set(sama.map((x) => tgl(x.t)));
    if (L.length < 20 || mingguSama.size < 2) return { enabled: true, cukup: false, jumlah: L.length, perlu: 20, hari: HARI[hari] };
    const purataHarian = L.length / hariAktif.size, purataHari = sama.length / mingguSama.size;
    const pj = {}; sama.forEach((x) => { const h = jam(x.t); pj[h] = (pj[h] || 0) + 1; });
    const jamL = Object.keys(pj).map((h) => ({ jam: +h, purata: +(pj[h] / mingguSama.size).toFixed(1) })).sort((a, b) => a.jam - b.jam);
    const puncak = jamL.slice().sort((a, b) => b.purata - a.purata).slice(0, 2).sort((a, b) => a.jam - b.jam);
    const it = {}; sama.forEach((x) => { const I = Array.isArray(x.o.items) ? x.o.items : Object.values(x.o.items || {}); I.forEach((i) => { if (i && i.n) it[String(i.n).slice(0, 40)] = (it[String(i.n).slice(0, 40)] || 0) + (+i.q || 1); }); });
    const item = Object.entries(it).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n, q]) => ({ n, purata: +(q / mingguSama.size).toFixed(1) }));
    const pct = Math.round((purataHari / purataHarian - 1) * 100);
    return { enabled: true, cukup: true, hari: HARI[hari], esok: hari === esok, purata: +purataHari.toFixed(1), purataHarian: +purataHarian.toFixed(1), pct, jam: jamL, puncak, item, minggu: mingguSama.size, jumlah: L.length };
  };

  /* ---------- 🗓️ Pelan Makan Mingguan ---------- */
  api.pelanMakan = async (req) => {
    const uid = requireAuth(req), d = req.data || {}, op = String(d.op || 'lihat');
    if (!(await on('pelanMakan'))) return { enabled: false };
    const prov = req.auth.token && req.auth.token.firebase && req.auth.token.firebase.sign_in_provider;
    if (prov === 'anonymous') throw new HttpsError('failed-precondition', 'Daftar akaun untuk simpan pelan makan.');
    const h = +d.hari, s = String(d.slot || '');
    if (op === 'set' || op === 'buang') {
      if (!(Number.isInteger(h) && h >= 0 && h <= 6) || !SLOT[s]) throw new HttpsError('invalid-argument', 'Hari atau waktu tidak sah.');
      if (op === 'buang') { await db.ref('pelan/' + uid + '/' + h + '/' + s).remove(); return { enabled: true, ok: true }; }
      const v = String(d.v || ''), i = String(d.item || ''); if (!ID.test(v) || !ID.test(i)) throw new HttpsError('invalid-argument', 'Menu tidak sah.');
      const m = await val('vmenu/' + v + '/' + i); if (!m || !m.n) throw new HttpsError('not-found', 'Menu tidak ditemui.');
      await db.ref('pelan/' + uid + '/' + h + '/' + s).set({ v, item: i, at: Date.now() });
      return { enabled: true, ok: true };
    }
    if (op === 'ingat') { await db.ref('pelanIngat/' + uid).set(d.on === false ? null : true); return { enabled: true, ingat: d.on !== false }; }
    const P = (await val('pelan/' + uid)) || {}, out = {};
    for (const hk of Object.keys(P)) for (const sk of Object.keys(P[hk] || {})) {
      const x = P[hk][sk], [m, sh] = await Promise.all([val('vmenu/' + x.v + '/' + x.item), val('vshops/' + x.v)]);
      const im = m && ((Array.isArray(m.imageUrls) && m.imageUrls[0]) || (Array.isArray(m.img) ? m.img[0] : ''));
      (out[hk] = out[hk] || {})[sk] = m ? { v: x.v, item: x.item, n: String(m.n).slice(0, 50), kedai: String((sh && sh.name) || 'Kedai').slice(0, 40), img: /^https:/.test(im || '') ? im : '', ada: m.on !== false && m.st !== 0 } : { v: x.v, item: x.item, hilang: true };
    }
    return { enabled: true, pelan: out, ingat: !!(await val('pelanIngat/' + uid)), slot: Object.keys(SLOT).map((k) => ({ k, n: SLOT[k].n })), hari: HARI };
  };
  /** Cron: hantar peringatan bagi slot yang paling hampir (dipanggil 3x sehari). Notifikasi sahaja — tiada pesanan automatik. */
  api.pelanRemind = async (now) => {
    if (!(await on('pelanMakan')) || !deps.push || !deps.push.toUser) return 0;
    const t = new Date(now + MYT), h = t.getUTCDay(), j = t.getUTCHours() + t.getUTCMinutes() / 60;
    const s = Object.keys(SLOT).sort((a, b) => Math.abs(SLOT[a].j - j) - Math.abs(SLOT[b].j - j))[0];
    if (Math.abs(SLOT[s].j - j) > 1.5) return 0;
    const U = Object.keys((await val('pelanIngat')) || {}).slice(0, 3000); let n = 0;
    for (const u of U) {
      const x = await val('pelan/' + u + '/' + h + '/' + s); if (!x) continue;
      const m = await val('vmenu/' + x.v + '/' + x.item); if (!m || m.on === false || m.st === 0) continue;
      await deps.push.toUser(u, ['customer'], { title: '🗓️ ' + SLOT[s].n + ': ' + String(m.n).slice(0, 40), body: 'Ikut pelan makan anda hari ini. Tekan untuk pesan.', url: '/customer-shop.html?kedai=' + encodeURIComponent(x.v) + '&p=' + encodeURIComponent(x.item) }).catch(() => null);
      n++;
    }
    return n;
  };
  return api;
};
