/* MYRIDERKU — ❤️ Rider Kegemaran (kos sifar). Selepas pesanan SELESAI, pelanggan boleh tanda Rider itu sebagai kegemaran
   (maks 5). Pesanan baharu pelanggan itu ditawarkan DAHULU kepada Rider kegemaran yang online, layak & ≤ 5 km dari lokasi
   ambil (tempoh eksklusif biasa 60 saat; kemudian dibuka kepada semua seperti biasa). Tiada perubahan tambang, upah,
   komisen, wallet atau settlement. Rider hanya nampak tanda "❤️ Pelanggan setia anda" pada tawaran.
   Data (pelayan sahaja): favRider/{custUid}/{riderUid} = at ; favRiderN/{riderUid} = bilangan pelanggan.
   Suis Admin: riderKegemaran (lalai MATI). */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const UID = /^[A-Za-z0-9_-]{1,128}$/, ID = /^[A-Za-z0-9_-]{6,128}$/, MAX = 5, NEAR_KM = 5;

module.exports = (db, requireAuth, deps) => {
  deps = deps || {};
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = async () => !!(deps.feat && await deps.feat.isOn('riderKegemaran'));
  const api = {};

  async function senarai(uid) {
    const f = (await val('favRider/' + uid)) || {};
    const list = await Promise.all(Object.keys(f).filter((u) => UID.test(u)).map(async (u) => { const r = (await val('riders/' + u)) || {}; return { rider: u, name: String(r.name || 'Rider').slice(0, 60), at: f[u] }; }));
    return { ok: true, max: MAX, list: list.sort((a, b) => b.at - a.at) };
  }
  async function tanda(uid, d) {
    const id = String(d.orderId || ''); if (!ID.test(id)) throw new HttpsError('invalid-argument', 'ID pesanan tidak sah.');
    const o = await val('orders/' + id);
    if (!o || o.customerUid !== uid) throw new HttpsError('permission-denied', 'Pesanan ini bukan milik anda.');
    if (o.status !== 'selesai' || !o.riderUid || !UID.test(o.riderUid)) throw new HttpsError('failed-precondition', 'Rider kegemaran boleh ditanda selepas pesanan selesai.');
    if (o.riderUid === uid) throw new HttpsError('failed-precondition', 'Tidak boleh menanda akaun sendiri.');
    const f = (await val('favRider/' + uid)) || {};
    if (f[o.riderUid]) return Object.assign(await senarai(uid), { already: true });
    if (Object.keys(f).length >= MAX) throw new HttpsError('resource-exhausted', 'Maksimum ' + MAX + ' Rider kegemaran. Buang satu dahulu.');
    await db.ref('favRider/' + uid + '/' + o.riderUid).set(Date.now());
    await db.ref('favRiderN/' + o.riderUid).transaction((n) => (+n || 0) + 1);
    return senarai(uid);
  }
  async function buang(uid, d) {
    const r = String(d.rider || ''); if (!UID.test(r)) throw new HttpsError('invalid-argument', 'Rider tidak sah.');
    if (await val('favRider/' + uid + '/' + r)) { await db.ref('favRider/' + uid + '/' + r).remove(); await db.ref('favRiderN/' + r).transaction((n) => Math.max(0, (+n || 0) - 1)); }
    return senarai(uid);
  }
  async function saya(uid) {   // Rider: bilangan pelanggan yang menanda anda (tiada identiti pelanggan)
    return { ok: true, n: +(await val('favRiderN/' + uid)) || 0 };
  }

  /** Untuk dispatch: Rider kegemaran pelanggan yang ada dalam senarai layak & dekat. */
  api.pilih = async (order, eligKm) => {
    if (!order || !order.customerUid || !UID.test(order.customerUid) || !(await on())) return [];
    const f = (await val('favRider/' + order.customerUid)) || {};
    return Object.keys(f).filter((u) => eligKm[u] != null && eligKm[u] <= NEAR_KM).sort((a, b) => eligKm[a] - eligKm[b]).slice(0, 3);
  };

  const OPS = { senarai, tanda, buang, saya };
  api.riderKegemaran = async (req) => {
    const uid = requireAuth(req), d = req.data || {}, op = String(d.op || '');
    if (!OPS[op]) throw new HttpsError('invalid-argument', 'Operasi tidak dikenali.');
    if (!(await on())) throw new HttpsError('failed-precondition', 'Rider Kegemaran belum diaktifkan oleh Pasukan MYRIDERKU.');
    return OPS[op](uid, d);
  };
  return api;
};
