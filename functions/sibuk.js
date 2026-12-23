/* 🚦 Had Pesanan Kedai (suis hadPesanan). Vendor tetapkan maksimum pesanan sedang disediakan (1–50; 0 = tiada had).
   Pesanan baharu ditolak SEMENTARA bila had dicapai — sebelum sebarang bayaran/stok/baucar ditempah.
   Dikira: vorders status baru|diterima|siap yang Rider belum ambil, dibuat ≤ 3 jam lalu, bukan tempahan berjadual. Tiada wang disentuh. */
const { HttpsError } = require('firebase-functions/v2/https');
const AKTIF = { baru: 1, diterima: 1, siap: 1 }, WIN = 3 * 3600e3;
const maxOf = (shop) => { const n = Math.floor(+(shop && shop.maxAktif) || 0); return n >= 1 && n <= 50 ? n : 0; };

module.exports = (db, requireAuth, deps) => {
  const on = () => deps.feat.isOn('hadPesanan');
  const kira = async (v) => {
    const now = Date.now(), L = (await db.ref('vorders/' + v).orderByChild('createdAt').startAt(now - WIN).once('value')).val() || {};
    return Object.values(L).filter((o) => o && AKTIF[o.status] && !(o.riderStatus === 'diambil' || o.riderStatus === 'selesai') && !(o.sched && +o.sched.at > now + 30 * 60e3)).length;
  };
  const api = {};
  /** Dipanggil dalam createMarketplaceOrder (tempahan berjadual dikecualikan oleh pemanggil). */
  api.semak = async (v, shop) => {
    const max = maxOf(shop); if (!max || !(await on())) return;
    if ((await kira(v)) >= max) throw new HttpsError('resource-exhausted', '🚦 Kedai sedang sibuk menyediakan pesanan. Sila cuba lagi dalam beberapa minit.');
  };
  api.kedaiSibuk = async (req) => {
    const d = req.data || {}, op = String(d.op || '');
    if (!(await on())) return { enabled: false };
    if (op === 'status') {
      const v = String(d.v || ''); if (!/^[A-Za-z0-9_-]{6,128}$/.test(v)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
      const max = maxOf((await db.ref('vshops/' + v).once('value')).val());
      return { enabled: true, sibuk: !!max && (await kira(v)) >= max };
    }
    const uid = requireAuth(req);
    const vend = (await db.ref('vendors/' + uid).once('value')).val();
    if (!vend || vend.approved !== true) throw new HttpsError('permission-denied', 'Untuk Vendor yang diluluskan sahaja.');
    if (op === 'saya') { const max = maxOf((await db.ref('vshops/' + uid).once('value')).val()); return { enabled: true, max, aktif: await kira(uid) }; }
    if (op === 'set') {
      const n = Math.floor(+d.max); if (!(n >= 0 && n <= 50)) throw new HttpsError('invalid-argument', 'Had mesti 0 hingga 50 (0 = tiada had).');
      await db.ref('vshops/' + uid + '/maxAktif').set(n || null);
      return { enabled: true, max: n, aktif: await kira(uid) };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  return api;
};
module.exports.maxOf = maxOf;
