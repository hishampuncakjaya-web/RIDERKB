/* MYRIDERKU — 🔔 Beritahu Bila Kedai Buka & 🧾 Pesan di Kaunter. Suis: bilaBuka, pesanKaunter (lalai MATI). Kos sifar.
   Bila Buka: pelanggan (akaun sebenar) tekan "Beritahu saya" di kedai yang tutup → bukaW/{v}/{uid} (pelayan sahaja, 3 hari).
   Bila Vendor membuka kedai (app Vendor memanggil op 'buka' selepas suis dibuka), pelayan SAHKAN vshops/{v}.open === true,
   hantar SATU notifikasi kepada setiap penunggu, kemudian kosongkan senarai. Maksimum 500 penunggu setiap kedai.
   Tiada sentuhan wang, komisen, wallet atau settlement. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');

const UID = /^[A-Za-z0-9_-]{1,128}$/, TTL = 3 * 864e5, MAX = 500;

module.exports = (db, requireAuth, isAdmin, deps) => {
  deps = deps || {};
  const { feat, push } = deps;
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = async (k) => !!(feat && await feat.isOn(k || 'bilaBuka'));
  const real = (req) => { const p = req.auth && req.auth.token && req.auth.token.firebase && req.auth.token.firebase.sign_in_provider; return p && p !== 'anonymous'; };

  const ops = {};
  ops.status = async (uid, d) => {
    const v = String(d.v || ''); if (!UID.test(v)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
    if (!(await on())) return { ok: true, enabled: false };
    const t = uid ? await val('bukaW/' + v + '/' + uid) : null;
    return { ok: true, enabled: true, daftar: !!(t && +t > Date.now() - TTL) };
  };
  ops.daftar = async (uid, d, req) => {
    if (!(await on())) throw new HttpsError('failed-precondition', 'Ciri ini belum diaktifkan.');
    if (!real(req)) throw new HttpsError('failed-precondition', 'Log masuk dengan akaun anda dahulu.');
    const v = String(d.v || ''); if (!UID.test(v) || v === uid) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
    const sh = await val('vshops/' + v);
    if (!sh || sh.suspended === true) throw new HttpsError('not-found', 'Kedai tidak ditemui.');
    if (sh.open === true) return { ok: true, buka: true };
    const all = (await val('bukaW/' + v)) || {};
    if (!all[uid] && Object.keys(all).length >= MAX) throw new HttpsError('resource-exhausted', 'Senarai menunggu kedai ini penuh.');
    await db.ref('bukaW/' + v + '/' + uid).set(Date.now());
    return { ok: true, daftar: true };
  };
  ops.batal = async (uid, d) => {
    const v = String(d.v || ''); if (!UID.test(v)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
    await db.ref('bukaW/' + v + '/' + uid).remove();
    return { ok: true, daftar: false };
  };
  /** Vendor: kedai baru dibuka → maklumkan penunggu (sekali). Selamat dipanggil berulang. */
  ops.buka = async (uid) => {
    const sh = await val('vshops/' + uid);
    if (!sh || sh.open !== true) return { ok: true, sent: 0 };
    const ref = db.ref('bukaW/' + uid), all = (await ref.once('value')).val() || {};
    const ids = Object.keys(all).filter((c) => UID.test(c) && +all[c] > Date.now() - TTL);
    await ref.remove();
    if (!ids.length || !(await on())) return { ok: true, sent: 0 };
    const nm = String(sh.name || 'Kedai').replace(/[<>]/g, '').slice(0, 30);
    let sent = 0;
    for (let i = 0; i < ids.length; i += 100) {
      const msg = { title: '🟢 ' + nm + ' sudah dibuka!', body: 'Kedai yang anda tunggu kini menerima pesanan. Pesan sekarang sebelum sibuk.', url: 'customer-shop.html?kedai=' + uid, tag: 'buka_' + uid };
      const r = await Promise.all(ids.slice(i, i + 100).map((c) => (push ? push.toUser(c, ['customer'], msg).catch(() => ({ sent: 0 })) : Promise.resolve({ sent: 0 }))));
      sent += r.filter((x) => x && x.sent > 0).length;
    }
    return { ok: true, menunggu: ids.length, sent };
  };
  /** Vendor: bilangan pelanggan menunggu (dipaparkan semasa kedai tutup) & suis Pesan di Kaunter. */
  ops.vinfo = async (uid) => {
    const all = (await val('bukaW/' + uid)) || {};
    return { ok: true, bilaBuka: await on(), kaunter: await on('pesanKaunter'), menunggu: Object.values(all).filter((t) => +t > Date.now() - TTL).length };
  };

  const api = {};
  api.bilaBuka = async (req) => {
    const d = req.data || {}, op = String(d.op || '');
    if (op === 'status') return ops.status(req.auth && req.auth.uid, d);
    const uid = requireAuth(req);
    if (!ops[op]) throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    return ops[op](uid, d, req);
  };
  return { api };
};
