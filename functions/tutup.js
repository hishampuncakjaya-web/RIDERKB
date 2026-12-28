/* MYRIDERKU — 🧹 Tutup Pesanan Tergantung (Admin sahaja). Dipanggil melalui callable `penjaga` {op:'gantung'|'tutup'}.
   Menutup SATU pesanan lama yang tiada kemas kini ≥3 jam sebagai 'batal' secara atomik, dan melepaskan baki Rider yang dikunci
   untuk pesanan itu (logik sama seperti pembatalan kedai). Pesanan TIDAK dipadam: rekod kekal dengan sebab & nama Admin.
   DITOLAK jika wang sudah bergerak: bayaran online diterima / resit menunggu, kedai sudah dibayar, resit belian Rider.
   Tiada ledger, komisen, settlement atau baki wallet diubah. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const FINAL = ['selesai', 'batal', 'dibatalkan', 'tolak', 'ditolak'], MIN = 3 * 3600e3;
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const s = (v, n) => String(v == null ? '' : v).slice(0, n);

const akhir = (o) => Math.max(+o.createdAt || 0, +o.jadualAt || 0, ...Object.values(o.t && typeof o.t === 'object' ? o.t : {}).map(Number).filter(Boolean));
const kunci = (o) => (o.walletReservedBy && !o.walletReservationReleased ? r2(o.walletReservedAmount != null ? o.walletReservedAmount : o.need) : 0);
/** null = selamat ditutup; selain itu sebab ia mesti disemak secara manual. */
function halang(o, vo, now) {
  if (FINAL.includes(o.status)) return 'Pesanan ini sudah ditutup.';
  if (now - akhir(o) < MIN) return 'Pesanan ini masih baharu. Ia boleh ditutup selepas 3 jam tanpa kemas kini.';
  for (const x of [o, vo]) {
    if (!x) continue;
    if (x.paymentStatus === 'paid') return 'Pelanggan sudah membayar online. Wang perlu dipulangkan dahulu.';
    if (x.payment && x.payment.status === 'proof_submitted') return 'Pelanggan sudah menghantar resit. Semak bayaran dahulu.';
  }
  if (o.vendorPaidAt) return 'Kedai sudah dibayar dari wallet Rider. Perlu semakan wang dahulu.';
  if (o.tb && o.tb.resit) return 'Rider sudah membeli barang (ada resit). Perlu semakan wang dahulu.';
  if (o.marketplace && +o.marketplace.parts > 1) return 'Pesanan pukal berbilang Rider perlu disemak satu demi satu.';
  return null;
}
const voRef = (id, o) => (o.marketplace && o.marketplace.vendorUid ? [o.marketplace.vendorUid, o.marketplace.oid || id] : null);

module.exports = (db, deps) => {
  const push = (deps || {}).push, api = {};
  const val = async (p) => (await db.ref(p).once('value')).val();

  api.senarai = async (now) => {
    const out = [];
    for (const [id, o] of Object.entries((await val('orders')) || {})) {
      if (!o || typeof o !== 'object' || FINAL.includes(o.status) || now - akhir(o) < MIN) continue;
      const v = voRef(id, o), vo = v ? await val('vorders/' + v[0] + '/' + v[1]) : null;
      out.push({ id, ref: s(o.ref || id, 30), status: s(o.status || 'tiada', 24), at: akhir(o), rm: r2(o.price), pay: o.pay === 'online' ? 'online' : 'cash', rider: s(o.riderName, 40), kunci: kunci(o), halang: halang(o, vo, now) });
    }
    return { ok: true, list: out.sort((a, b) => a.at - b.at).slice(0, 50) };
  };

  api.tutup = async (id, sebab, by, now) => {
    id = String(id || ''); sebab = s(sebab, 200).trim();
    if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) throw new HttpsError('invalid-argument', 'ID pesanan tidak sah.');
    if (sebab.length < 5) throw new HttpsError('invalid-argument', 'Tulis sebab ringkas (sekurang-kurangnya 5 huruf).');
    let out = 'Pesanan tidak ditemui.', done = null;
    const t = await db.ref('/').transaction((root) => {
      out = 'Pesanan tidak ditemui.'; done = null;
      if (root === null) return root;                          // cache kosong: tunggu nilai sebenar
      const o = root.orders && root.orders[id]; if (!o) return;
      const v = voRef(id, o), vo = v && root.vorders && root.vorders[v[0]] ? root.vorders[v[0]][v[1]] : null;
      out = halang(o, vo, now); if (out) return;
      const lama = o.status || null, k = kunci(o), rider = k > 0 && root.riders && root.riders[o.walletReservedBy];
      if (rider) rider.walletReserved = Math.max(0, r2((Number(rider.walletReserved) || 0) - k));
      if (o.walletReservedBy && !o.walletReservationReleased) { o.walletReservationReleased = true; o.walletReservationReleasedAt = now; }
      const beku = now - akhir(o);
      o.status = 'batal'; o.cancelledBy = 'admin'; o.reason = 'Ditutup Admin: ' + sebab; o.t = Object.assign({}, o.t || {}, { batal: now }); o.tutup = { at: now, by, dari: lama };
      if (vo && !FINAL.includes(vo.status)) { vo.status = 'batal'; vo.reason = o.reason; vo.stk = false; vo.t = Object.assign({}, vo.t || {}, { batal: now }); o.vendorStatus = 'batal'; }
      done = { ref: s(o.ref || id, 30), dari: lama, lepas: rider ? k : 0, uid: o.customerUid || null, beku };
      return root;
    });
    if (!t.committed || !done) throw new HttpsError('failed-precondition', out || 'Pesanan tidak dapat ditutup. Cuba lagi.');
    await db.ref('adminAudit').push({ action: 'tutup_pesanan', ref: id, note: sebab, dari: done.dari, lepas: done.lepas, by, at: now });
    await db.ref('penjaga/snap').remove();
    /* Pelanggan dimaklumkan hanya jika pesanan itu masih baharu (<24 jam); pesanan lama ditutup senyap supaya tidak mengelirukan. */
    if (push && done.uid && done.beku < 864e5) await Promise.resolve(push.toOrder(id, done.uid, { title: '🤍 Pesanan ditutup', body: 'Pesanan #' + done.ref + ' ditutup kerana tidak dapat diteruskan. Tiada bayaran diambil. Kami sedia bantu bila-bila masa.', url: 'customer.html', tag: 'o-' + id })).catch(() => {});
    return { ok: true, ref: done.ref, lepas: done.lepas };
  };
  return api;
};
