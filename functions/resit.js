/* 🧾 Resit Pesanan Rasmi (suis resitRasmi). Pelanggan pemilik sahaja, pesanan kedai SELESAI sahaja.
   Hanya jumlah yang pelanggan bayar dipaparkan (harga item seperti di troli, upah, diskaun, jumlah) — tiada pecahan dalaman syarikat. */
const { HttpsError } = require('firebase-functions/v2/https');
const r2 = (n) => Math.round((+n || 0) * 100) / 100;
const PAY = { cash: 'Tunai', online: 'Bayaran dalam talian', ebaucar: 'E-baucar', baki: 'Baki akaun' };

module.exports = (db, requireAuth, deps) => {
  const api = {};
  api.resit = async (req) => {
    const uid = requireAuth(req), d = req.data || {};
    if (!(await deps.feat.isOn('resitRasmi'))) return { enabled: false };
    if (String(d.op || '') !== 'get') throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    const id = String(d.orderId || ''); if (!/^[A-Za-z0-9_-]{4,64}$/.test(id)) throw new HttpsError('invalid-argument', 'ID pesanan tidak sah.');
    const ix = (await db.ref('mkIndex/' + id).once('value')).val();
    if (!ix || ix.customerUid !== uid) throw new HttpsError('permission-denied', 'Resit hanya untuk pemilik pesanan.');
    const [oS, sS] = await Promise.all([db.ref('vorders/' + ix.vendorUid + '/' + id).once('value'), db.ref('vshops/' + ix.vendorUid).once('value')]);
    const o = oS.val(), s = sS.val() || {};
    if (!o || o.customerUid !== uid) throw new HttpsError('not-found', 'Pesanan tidak dijumpai.');
    if (!(o.status === 'selesai' || (o.riderStatus === 'selesai' && o.status !== 'batal' && o.status !== 'ditolak'))) throw new HttpsError('failed-precondition', 'Resit tersedia selepas pesanan selesai.');
    const items = Object.values(o.items || {}).map((x) => ({ n: String(x.n || '').slice(0, 60), q: +x.q || 0, harga: r2(x.cp), jumlah: r2((+x.cp || 0) * (+x.q || 0)), ...(x.pl ? { pl: String(x.pl).slice(0, 300) } : {}) }));
    const kasar = r2(items.reduce((a, x) => a + x.jumlah, 0)), upah = o.delivery ? r2(o.fee) : 0;
    const jumlah = r2((o.payment && +o.payment.amountDue > 0) ? +o.payment.amountDue + (+o.kredit || 0) : (+o.total || 0) + upah);   // 🪙 kredit ialah bayaran, bukan diskaun
    const diskaun = Math.max(0, r2(kasar + upah - jumlah));
    return {
      enabled: true,
      resit: {
        no: 'MRK-' + String(o.ref || id).replace(/[^A-Za-z0-9-]/g, '') + '-' + id.slice(-4).toUpperCase(),
        tarikh: +o.doneAt || +o.createdAt || 0, dibuat: +o.createdAt || 0,
        kedai: String(s.name || 'Kedai').slice(0, 80), alamatKedai: String(s.addr || s.address || '').slice(0, 200),
        pelanggan: String(o.name || '').slice(0, 60), alamat: o.delivery ? String(o.addr || '').slice(0, 200) : '',
        jenis: o.delivery ? 'Penghantaran' : 'Ambil sendiri', bayar: PAY[o.pay] || String(o.pay || ''),
        items, kasar, upah, diskaun, jumlah
      }
    };
  };
  return api;
};
