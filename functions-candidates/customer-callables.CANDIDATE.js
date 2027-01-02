/* MYRIDERKU — CALON callable Customer (Fasa 2). BELUM digabungkan, BELUM di-deploy.
   Sebelum gabung: bandingkan dengan sumber functions/ yang sedang deployed (keputusan D2) —
   `customerCancelOrder` mungkin sudah wujud dalam versi deployed V91.

   Cara gabung (selepas kelulusan):
     const cc = require('./customer-callables.CANDIDATE');
     exports.listCustomerOrders  = onCall({ region: REGION }, req => cc.listCustomerOrders(db, requireAuth(req), req.data));
     exports.customerCancelOrder = onCall({ region: REGION }, req => cc.customerCancelOrder(db, requireAuth(req), req.data));

   Pengendali ditulis sebagai fungsi tulen (db, uid, data) supaya boleh diuji pada Emulator. */
'use strict';
let HttpsError;
try { ({ HttpsError } = require('firebase-functions/v2/https')); }
catch (_) { HttpsError = class extends Error { constructor(code, msg) { super(msg); this.code = code; } }; }

const ID_RE = /^[A-Za-z0-9_-]{6,100}$/;
const FINAL = ['selesai', 'batal'];

async function blockedCheck(db, uid) {
  const p = (await db.ref('customers/' + uid).once('value')).val() || {};
  if (p.status === 'blocked') throw new HttpsError('permission-denied', 'Akaun Customer disekat oleh Admin.');
}

/** Senarai pesanan milik Customer sahaja (medan selamat; tiada telefon/riderPay/need). Perlu .indexOn customerUid. */
async function listCustomerOrders(db, uid, data) {
  await blockedCheck(db, uid);
  const limit = Math.min(50, Math.max(1, Number(data && data.limit) || 20));
  const snap = await db.ref('orders').orderByChild('customerUid').equalTo(uid).limitToLast(200).once('value');
  const rows = [];
  snap.forEach(c => {
    const o = c.val() || {};
    if (o.customerUid !== uid) return;
    rows.push({
      id: c.key, ref: String(o.ref || c.key).slice(0, 40), status: String(o.status || ''), createdAt: Number(o.createdAt || 0),
      service: String(o.service || '').slice(0, 40), vehicle: String(o.vehicle || '').slice(0, 20),
      pickAddr: String(o.pick && o.pick.addr || '').slice(0, 200), dropAddr: String(o.drop && o.drop.addr || '').slice(0, 200),
      km: Number(o.km || 0), price: Number(o.price || 0), pay: String(o.pay || ''), riderName: o.riderName ? String(o.riderName).slice(0, 60) : null,
      rated: !!(o.rating && o.rating.stars)
    });
  });
  rows.sort((a, b) => b.createdAt - a.createdAt);
  return { orders: rows.slice(0, limit), serverTime: Date.now() };
}

/** Batal pesanan Rider oleh pemilik, hanya sebelum Rider menerima. Transaksi pada pesanan itu sahaja (bukan root). */
async function customerCancelOrder(db, uid, data) {
  const orderId = String(data && data.orderId || '');
  if (!ID_RE.test(orderId)) throw new HttpsError('invalid-argument', 'ID pesanan tidak sah.');
  await blockedCheck(db, uid);
  let outcome = 'not-found';
  const tx = await db.ref('orders/' + orderId).transaction(o => {
    if (o === null) { outcome = 'not-found'; return o; }   // null pertama: biar pelayan beri nilai sebenar
    if (o.customerUid !== uid) { outcome = 'not-owner'; return; }
    if (o.vendorUid || o.vorderId || /^Ambil pesanan kedai/.test(String(o.notes || ''))) { outcome = 'marketplace'; return; }
    if (o.status === 'batal') { outcome = 'already'; return; }
    if (o.status !== 'baru' && o.status !== 'semakan_admin') { outcome = 'claimed'; return; }
    if (o.riderUid) { outcome = 'claimed'; return; }
    o.status = 'batal'; o.cancelledBy = 'customer'; o.cancelledAt = Date.now();
    o.t = Object.assign({}, o.t || {}, { batal: o.cancelledAt });
    outcome = 'ok'; return o;
  });
  if (outcome === 'already') return { ok: true, orderId, status: 'batal' };
  if (!tx.committed || outcome !== 'ok') {
    const msg = { 'not-found': 'Pesanan tidak ditemui.', 'not-owner': 'Pesanan ini bukan milik anda.', marketplace: 'Pesanan kedai dibatalkan melalui halaman kedai.', claimed: 'Rider sudah menerima pesanan ini. Sila hubungi Rider atau sokongan.' }[outcome] || 'Pesanan tidak dapat dibatalkan.';
    throw new HttpsError(outcome === 'not-found' ? 'not-found' : outcome === 'not-owner' ? 'permission-denied' : 'failed-precondition', msg);
  }
  return { ok: true, orderId, status: 'batal' };
}

module.exports = { listCustomerOrders, customerCancelOrder };
