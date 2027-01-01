/* MYRIDERKU V93 — Chat dalam app (Customer ↔ Rider ↔ Vendor) bagi setiap pesanan.
   Peserta ditentukan oleh PELAYAN daripada pesanan itu sendiri:
     orders/{id}            → customerUid, riderUid, marketplace.vendorUid
     mkIndex/{id} → vorders → customerUid, vendorUid, riderUid
   Admin sentiasa dibenarkan (sokongan). Mesej disimpan di chats/{id}/m (Rules: tiada akses klien terus).
   Chat ditutup 24 jam selepas pesanan selesai/batal. Had kadar: 1 mesej / 0.8 s, 500 aksara. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const { tx } = require('./lib/tx');
const ID = /^[A-Za-z0-9_-]{6,128}$/;
const FINAL = ['selesai', 'batal', 'ditolak'];
const CLOSE_MS = 24 * 3600 * 1000;

module.exports = (db, requireAuth, isAdmin, selepas) => {
  async function participants(orderId) {
    const [o, mk] = await Promise.all([db.ref('orders/' + orderId).once('value'), db.ref('mkIndex/' + orderId).once('value')]);
    const ord = o.val(), idx = mk.val();
    let vo = null;
    const vendorUid = (ord && ord.marketplace && ord.marketplace.vendorUid) || (idx && idx.vendorUid) || null;
    if (vendorUid) vo = (await db.ref('vorders/' + vendorUid + '/' + orderId).once('value')).val();
    if (!ord && !vo) throw new HttpsError('not-found', 'Pesanan tidak ditemui.');
    const p = {};
    const add = (uid, role) => { if (uid && !p[uid]) p[uid] = role; };
    add((ord && ord.customerUid) || (vo && vo.customerUid), 'customer');
    add((ord && ord.riderUid) || (vo && vo.riderUid), 'rider');
    if (vo) add(vendorUid, 'vendor');
    const status = (ord && ord.status) || (vo && vo.status) || '';
    const doneAt = (ord && (ord.completedAt || ord.cancelledAt || (ord.t && (ord.t.selesai || ord.t.batal)))) || (vo && (vo.doneAt || vo.updatedAt)) || 0;
    const closed = FINAL.includes(status) && doneAt && Date.now() - Number(doneAt) > CLOSE_MS;
    return { p, closed, ord: !!ord, vendorUid: vo ? vendorUid : null, ref: (ord && ord.ref) || (vo && vo.ref) || '' };
  }
  async function who(req, orderId) {
    const uid = requireAuth(req);
    if (!ID.test(orderId)) throw new HttpsError('invalid-argument', 'ID pesanan tidak sah.');
    const info = await participants(orderId);
    const role = info.p[uid] || (isAdmin(req) ? 'admin' : null);
    if (!role) throw new HttpsError('permission-denied', 'Anda bukan peserta pesanan ini.');
    return { uid, role, info };
  }
  async function simpan(orderId, uid, role, text, info) {
    const at = Date.now();
    const ref = db.ref('chats/' + orderId + '/m').push();
    await ref.set({ from: uid, role, text, at });
    await db.ref('chats/' + orderId + '/last').set({ from: uid, role, text: text.slice(0, 80), at, ref: info.ref });
    if (selepas) await selepas(orderId, uid, role, text, info);
    return { ok: true, id: ref.key, at };
  }
  const api = { peserta: participants, simpan };
  api.chatSend = async (req) => {
    const d = req.data || {}, orderId = String(d.orderId || '');
    const { uid, role, info } = await who(req, orderId);
    if (info.closed) throw new HttpsError('failed-precondition', 'Chat untuk pesanan ini telah ditutup.');
    const text = String(d.text || '').replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim().slice(0, 500);
    if (!text) throw new HttpsError('invalid-argument', 'Mesej kosong.');
    const rl = db.ref('chats/' + orderId + '/rl/' + uid);
    let ok = false;
    await tx(rl, (last) => { const now = Date.now(); if (last && now - Number(last) < 800) { ok = false; return; } ok = true; return now; });
    if (!ok) throw new HttpsError('resource-exhausted', 'Terlalu pantas. Cuba sebentar lagi.');
    return simpan(orderId, uid, role, text, info);
  };
  api.chatFetch = async (req) => {
    const d = req.data || {}, orderId = String(d.orderId || ''), since = Number(d.since) || 0;
    const { uid, role, info } = await who(req, orderId);
    const snap = await db.ref('chats/' + orderId + '/m').orderByChild('at').startAt(since + 1).limitToLast(100).once('value');
    const msgs = [];
    snap.forEach((c) => { const m = c.val(); msgs.push({ id: c.key, mine: m.from === uid, role: m.role, text: m.text, at: m.at }); });
    await db.ref('chats/' + orderId + '/seen/' + uid).set(Date.now());
    const roles = Object.values(info.p);
    return { me: role, closed: !!info.closed, roles, ref: info.ref, messages: msgs };
  };
  return api;
};
