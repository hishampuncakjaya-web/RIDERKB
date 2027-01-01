/* MYRIDERKU — Kawalan anti-akaun palsu untuk pesanan Pelanggan (diluluskan Pengasas: langkah 1 & 2).
   1) Pesanan hanya daripada akaun sebenar (E-mel / Google). Sesi tanpa nama (tetamu) ditolak di pelayan,
      kecuali Admin mematikan syarat (settings/customerAccount === false).
   2) Akaun yang belum pernah menyelesaikan pesanan: hanya SATU pesanan bayar tunai yang masih berjalan pada satu masa.
      Bayaran online (bayar dahulu, disahkan Admin) tidak dihadkan.
   Rekod ringkas custOrders/{uid}/{orderId} ditulis oleh pelayan sahaja (Admin SDK); tiada perubahan Database Rules,
   tiada perubahan formula komisen, wallet atau settlement. */
'use strict';
let HttpsError;
try { ({ HttpsError } = require('firebase-functions/v2/https')); }
catch (_) { HttpsError = class extends Error { constructor(code, msg, details) { super(msg); this.code = code; this.details = details; } }; }

const OPEN_DONE = { o: ['selesai', 'batal'], m: ['selesai', 'ditolak', 'batal'] };
const CHECK_LAST = 20;

function providerOf(req) {
  const t = (req && req.auth && req.auth.token) || {};
  return String((t.firebase && t.firebase.sign_in_provider) || '');
}

async function requireAccount(db, req) {
  if (providerOf(req) !== 'anonymous') return;
  const off = (await db.ref('settings/customerAccount').once('value')).val() === false;
  if (off) return;
  throw new HttpsError('failed-precondition', 'Daftar atau log masuk (E-mel / Google) untuk membuat pesanan.', { reason: 'ACCOUNT_REQUIRED' });
}

/** Status semasa setiap pesanan yang direkod untuk Pelanggan ini (paling baharu dahulu, maksimum CHECK_LAST). */
async function history(db, uid) {
  const all = (await db.ref('custOrders/' + uid).once('value')).val() || {};   // rekod kecil per Pelanggan; tiada indeks baharu diperlukan
  const rows = Object.keys(all).map((id) => { const v = all[id] || {}; return { id, at: Number(v.at) || 0, k: v.k === 'm' ? 'm' : 'o', v: v.v || null, pay: v.pay || '' }; })
    .sort((a, b) => b.at - a.at).slice(0, CHECK_LAST);
  await Promise.all(rows.map(async (r) => {
    const p = r.k === 'm' ? ('vorders/' + r.v + '/' + r.id + '/status') : ('orders/' + r.id + '/status');
    r.status = r.k === 'm' && !r.v ? null : (await db.ref(p).once('value')).val();
  }));
  return rows;
}

async function cashLimit(db, uid, pay) {
  if (pay !== 'cash') return;
  const rows = await history(db, uid);
  if (rows.some((r) => r.status === 'selesai')) return;            // sudah ada rekod pesanan selesai: tiada had tambahan
  const open = rows.find((r) => r.pay === 'cash' && r.status && !OPEN_DONE[r.k].includes(r.status));
  if (open) throw new HttpsError('failed-precondition', 'Akaun baharu boleh ada satu pesanan bayar tunai yang sedang berjalan. Tunggu pesanan itu selesai, atau pilih bayaran online.', { reason: 'NEW_ACCOUNT_CASH_LIMIT', orderId: open.id });
}

/** Semua semakan sebelum pesanan dibuat. */
async function beforeOrder(db, req, uid, pay) {
  await requireAccount(db, req);
  await cashLimit(db, uid, pay);
  if (pay === 'cash' && typeof module.exports.trust === 'function' && await module.exports.trust(uid))   // 🛡️ Skor Kepercayaan (percaya.js)
    throw new HttpsError('failed-precondition', 'Bayaran Tunai tidak tersedia buat sementara untuk akaun anda. Sila pilih bayaran online. Hubungi Pasukan Sokongan MYRIDERKU jika ini satu kesilapan.', { reason: 'TRUST_CASH_OFF' });
  if (pay === 'cash' && typeof module.exports.perluSah === 'function' && await module.exports.perluSah(uid, () => hasDone(db, uid)))   // ✅ Sahkan nombor melalui WhatsApp (sahno.js)
    throw new HttpsError('failed-precondition', 'Satu langkah lagi 🤍 Sahkan nombor telefon anda melalui WhatsApp (percuma, sekali sahaja) untuk bayar tunai, atau pilih bayaran online.', { reason: 'PHONE_VERIFY' });
}

/** Rekod selepas pesanan berjaya disimpan (kegagalan rekod tidak membatalkan pesanan). */
async function record(db, uid, orderId, kind, pay, vendorUid) {
  try { await db.ref('custOrders/' + uid + '/' + orderId).set({ k: kind, v: vendorUid || null, pay: pay || '', at: Date.now() }); }
  catch (e) { console.error('custOrders record', uid, orderId, e); }
}

/** Ada sekurang-kurangnya satu pesanan selesai (dalam rekod terkini) — guna untuk pra-pesanan Tunai. */
async function hasDone(db, uid) { return (await history(db, uid)).some((r) => r.status === 'selesai'); }

module.exports = { beforeOrder, record, requireAccount, cashLimit, providerOf, hasDone };
