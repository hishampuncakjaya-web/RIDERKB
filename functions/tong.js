/* MYRIDERKU — 🗑️ Tong Sampah 30 hari (suis tongSampah, lalai MATI).
   Padam → data dipindah (bukan hilang) ke tong/{pemilik}/{id} dalam SATU tulisan, dan boleh dipulihkan dalam 30 hari.
   Vendor: item menu sendiri. Admin: profil Rider dan kedai dalam senarai Admin.
   Pulih tidak pernah menimpa data yang sudah wujud semula. Tiada harga, pesanan, ledger atau bayaran diubah. Nod pelayan sahaja. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const ID = /^[A-Za-z0-9_-]{1,128}$/, HARI30 = 30 * 864e5, MAKS = 200;
const JENIS = {
  menu: { admin: false, path: (uid, id) => 'vmenu/' + uid + '/' + id, nama: (x) => x.n },
  rider: { admin: true, path: (uid, id) => 'riders/' + id, nama: (x) => x.name },
  kedai: { admin: true, path: (uid, id) => 'shops/' + id, nama: (x) => x.name },
};
const gagal = (m, c) => { throw new HttpsError(c || 'failed-precondition', m); };
const bersih = (s) => String(s == null ? '' : s).replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, 80);

module.exports = (db, { isOn, isAdmin, txn, now }) => {
  const val = async (p) => (await db.ref(p).once('value')).val(), masa = () => (now ? now() : Date.now());
  async function api(req) {
    const uid = req.auth && req.auth.uid; if (!uid) gagal('Log masuk diperlukan.', 'unauthenticated');
    const d = req.data || {}, op = String(d.op || ''), admin = isAdmin(req), rumah = admin ? 'admin' : uid;
    if (op === 'senarai') {
      const t = masa(), L = Object.entries((await val('tong/' + rumah)) || {}).filter(([, x]) => x && x.luput > t)
        .map(([id, x]) => ({ id, jenis: x.jenis, nama: x.nama || '', at: x.at, hari: Math.max(1, Math.ceil((x.luput - t) / 864e5)) })).sort((a, b) => b.at - a.at);
      return { on: await isOn('tongSampah'), rows: L };
    }
    const id = String(d.id || ''); if (!ID.test(id)) gagal('ID tidak sah.', 'invalid-argument');
    if (op === 'padam') {
      const J = Object.prototype.hasOwnProperty.call(JENIS, d.jenis) ? JENIS[d.jenis] : null; if (!J) gagal('Jenis tidak sah.', 'invalid-argument');
      if (J.admin && !admin) gagal('Akses Admin sahaja.', 'permission-denied');
      if (!(await isOn('tongSampah'))) gagal('Tong Sampah belum dibuka.');
      const path = J.path(uid, id), x = await val(path); if (!x || typeof x !== 'object') gagal('Data tidak dijumpai. Mungkin sudah dipadam.', 'not-found');
      const lama = Object.keys((await val('tong/' + rumah)) || {}).length; if (lama >= MAKS) gagal('Tong Sampah penuh. Pulihkan atau tunggu item lama tamat tempoh.', 'resource-exhausted');
      const k = db.ref('tong/' + rumah).push().key, t = masa();
      await db.ref().update({ ['tong/' + rumah + '/' + k]: { jenis: d.jenis, path, nama: bersih(J.nama(x)), at: t, luput: t + HARI30, oleh: uid, data: x }, [path]: null });
      return { ok: true, id: k };
    }
    if (op === 'pulih') {   // dibenarkan walaupun suis sudah ditutup, supaya data tidak terperangkap
      const x = await val('tong/' + rumah + '/' + id); if (!x || x.luput <= masa()) gagal('Item ini sudah tiada dalam Tong Sampah.', 'not-found');
      if (!admin && x.path.indexOf('vmenu/' + uid + '/') !== 0) gagal('Akses ditolak.', 'permission-denied');
      const data = Object.assign({}, x.data); if (x.jenis === 'menu') delete data.fs;   // Flash Sale lama tidak dihidupkan semula
      const r = await txn(db.ref(x.path), (v) => (v === null ? data : undefined));
      if (!r.committed) gagal('Data dengan ID yang sama sudah wujud, jadi ia tidak ditimpa.', 'already-exists');
      await db.ref('tong/' + rumah + '/' + id).remove();
      return { ok: true, nama: x.nama || '' };
    }
    gagal('Operasi tidak sah.', 'invalid-argument');
  }
  /** Harian: buang item yang sudah melepasi 30 hari. */
  async function sapu() {
    const t = masa(), up = {}; let n = 0;
    for (const [u, L] of Object.entries((await val('tong')) || {})) for (const [k, x] of Object.entries(L || {})) if (!x || !(x.luput > t)) { up['tong/' + u + '/' + k] = null; n++; }
    if (n) await db.ref().update(up);
    return n;
  }
  return { api, sapu };
};
