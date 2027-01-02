/* MYRIDERKU — CALON integrasi pembayaran (SANDBOX SAHAJA). BELUM digabung, BELUM di-deploy.
   Mengikut prinsip V83_CHECKOUT_PAYMENT_SPEC_MS.md:
   1. Pelayar TIDAK boleh menetapkan status "paid".
   2. Amaun dibaca daripada rekod pesanan di pelayan (orders/{id}/price), bukan daripada pelayar.
   3. Setiap cubaan bayaran mempunyai paymentId unik; satu pesanan hanya satu bayaran aktif (idempotent).
   4. Webhook mesti lulus semakan tandatangan HMAC, currency MYR, orderId, paymentId dan amaun (sen tepat).
   5. Webhook berulang tidak mengubah apa-apa (idempotent). Amaun tidak sepadan → "semakan", bukan "paid".
   6. Modul ini TIDAK mengira komisen, bahagian Rider/Platform/Pembimbing, tip atau caj hujan.
      Pembahagian kewangan kekal di backend sedia ada dan tertakluk ketetapan Pengasas (D4–D7).

   Penyedia:
   - "sandbox": penyedia ujian dalaman. HANYA aktif jika projek bermula "demo-" DAN PAYMENTS_SANDBOX=1.
   - "fpx", "qrpaybiz", "ewallet": DITUTUP (fail-closed) sehingga keputusan D9 + kontrak merchant +
     kredensial dalam Secret Manager + format webhook rasmi penyedia. Tiada kod rangkaian sebenar di sini.

   Model data: payments/{paymentId} = { orderId, customerUid, method, provider, amountSen, currency,
   status: pending|paid|failed|cancelled|semakan, createdAt, updatedAt, paidAt?, providerRef? }
   orders/{id}: paymentId, paymentStatus (ditulis oleh backend sahaja). */
'use strict';
const crypto = require('crypto');
let HttpsError;
try { ({ HttpsError } = require('firebase-functions/v2/https')); }
catch (_) { HttpsError = class extends Error { constructor(code, msg) { super(msg); this.code = code; } }; }

const ID_RE = /^[A-Za-z0-9_-]{6,100}$/;
const METHODS = { fpx: 'fpx', qrpaybiz: 'qrpaybiz', ewallet: 'ewallet', sandbox: 'sandbox' };

function sandboxEnabled(env) {
  env = env || process.env;
  const project = String(env.GCLOUD_PROJECT || env.GCP_PROJECT || '');
  return env.PAYMENTS_SANDBOX === '1' && project.startsWith('demo-') && !!env.PAYMENTS_SANDBOX_SECRET;
}

/* Penyedia. Penyedia sebenar sengaja fail-closed. */
function providerFor(method, env) {
  env = env || process.env;
  if (method === 'sandbox') {
    if (!sandboxEnabled(env)) throw new HttpsError('failed-precondition', 'Penyedia sandbox tidak aktif dalam persekitaran ini.');
    const secret = env.PAYMENTS_SANDBOX_SECRET;
    return {
      name: 'sandbox',
      checkoutUrl: (p) => `https://sandbox.invalid/pay/${encodeURIComponent(p.paymentId)}`,
      sign: (raw) => crypto.createHmac('sha256', secret).update(raw).digest('hex'),
      verify(raw, sig) {
        const exp = Buffer.from(this.sign(raw)), got = Buffer.from(String(sig || ''));
        return exp.length === got.length && crypto.timingSafeEqual(exp, got);
      }
    };
  }
  if (METHODS[method]) throw new HttpsError('failed-precondition', 'Kaedah pembayaran ini belum diaktifkan (menunggu integrasi rasmi penyedia).');
  throw new HttpsError('invalid-argument', 'Kaedah pembayaran tidak sah.');
}

const toSen = (rm) => { const n = Number(rm); if (!Number.isFinite(n) || n <= 0 || n > 100000) return null; return Math.round(n * 100); };

async function createPaymentIntent(db, uid, data, env) {
  data = data || {};
  const orderId = String(data.orderId || ''), method = String(data.method || '');
  if (!ID_RE.test(orderId)) throw new HttpsError('invalid-argument', 'ID pesanan tidak sah.');
  const provider = providerFor(method, env);
  const cust = (await db.ref('customers/' + uid).once('value')).val() || {};
  if (cust.status === 'blocked') throw new HttpsError('permission-denied', 'Akaun Customer disekat.');

  const paymentId = 'pay_' + orderId + '_' + crypto.randomBytes(6).toString('hex');
  let outcome = 'not-found', existing = null, amountSen = 0;
  const now = Date.now();
  const tx = await db.ref('orders/' + orderId).transaction((o) => {
    outcome = 'not-found'; existing = null;
    if (o === null) return o; // panggilan pertama boleh null — jangan batal transaksi
    if (o.customerUid !== uid) { outcome = 'forbidden'; return; }
    if (o.paymentStatus === 'paid') { outcome = 'paid'; existing = o.paymentId; return; }
    if (o.paymentStatus === 'pending' && o.paymentId) { outcome = 'pending'; existing = o.paymentId; return; }
    if (o.status !== 'baru') { outcome = 'bad-status'; return; }
    if (o.pay !== 'online') { outcome = 'not-online'; return; }
    const sen = toSen(o.price); if (!sen) { outcome = 'bad-amount'; return; }
    amountSen = sen; o.paymentId = paymentId; o.paymentStatus = 'pending'; outcome = 'created';
    return o;
  });
  if (outcome === 'paid' || outcome === 'pending') {
    const p = (await db.ref('payments/' + existing).once('value')).val() || {};
    return { ok: true, paymentId: existing, status: outcome, checkoutUrl: outcome === 'pending' ? provider.checkoutUrl({ paymentId: existing }) : null, amountSen: p.amountSen || null };
  }
  if (!tx.committed || outcome !== 'created') {
    const msg = { 'not-found': ['not-found', 'Pesanan tidak ditemui.'], forbidden: ['permission-denied', 'Anda bukan pemilik pesanan ini.'],
      'bad-status': ['failed-precondition', 'Status pesanan tidak membenarkan pembayaran.'], 'not-online': ['failed-precondition', 'Pesanan ini bukan pembayaran dalam talian.'],
      'bad-amount': ['failed-precondition', 'Jumlah pesanan tidak sah.'] }[outcome] || ['internal', 'Pembayaran tidak dapat dimulakan.'];
    throw new HttpsError(msg[0], msg[1]);
  }
  await db.ref('payments/' + paymentId).set({ orderId, customerUid: uid, method, provider: provider.name, amountSen, currency: 'MYR', status: 'pending', createdAt: now, updatedAt: now });
  return { ok: true, paymentId, status: 'pending', amountSen, checkoutUrl: provider.checkoutUrl({ paymentId }) };
}

/* Webhook penyedia. rawBody = rentetan JSON tepat seperti diterima; signature = header penyedia. */
async function handlePaymentWebhook(db, method, rawBody, signature, env) {
  const provider = providerFor(method, env);
  if (!provider.verify(String(rawBody || ''), signature)) throw new HttpsError('permission-denied', 'Tandatangan webhook tidak sah.');
  let ev; try { ev = JSON.parse(rawBody); } catch (_) { throw new HttpsError('invalid-argument', 'Badan webhook tidak sah.'); }
  const paymentId = String(ev.paymentId || ''), orderId = String(ev.orderId || ''), st = String(ev.status || '');
  if (!/^pay_[A-Za-z0-9_-]{6,140}$/.test(paymentId) || !ID_RE.test(orderId)) throw new HttpsError('invalid-argument', 'Rujukan pembayaran tidak sah.');
  if (!['paid', 'failed', 'cancelled'].includes(st)) throw new HttpsError('invalid-argument', 'Status penyedia tidak dikenali.');

  let result = 'unknown';
  const now = Date.now();
  const tx = await db.ref('/').transaction((root) => {
    result = 'unknown';
    if (root === null) return root;
    const p = root.payments && root.payments[paymentId], o = root.orders && root.orders[orderId];
    if (!p || !o) { result = 'not-found'; return; }
    if (p.orderId !== orderId || o.paymentId !== paymentId) { result = 'mismatch'; return; }
    if (p.status === 'paid' || p.status === 'semakan') { result = 'duplicate'; return; } // idempotent: tiada perubahan
    if (st === 'paid') {
      const okAmt = Number(ev.amountSen) === Number(p.amountSen) && String(ev.currency) === 'MYR';
      p.status = okAmt ? 'paid' : 'semakan'; p.updatedAt = now; p.providerRef = String(ev.providerRef || '').slice(0, 80);
      if (okAmt) { p.paidAt = now; o.paymentStatus = 'paid'; o.paidAt = now; } else { o.paymentStatus = 'semakan'; p.reviewReason = 'Amaun/mata wang tidak sepadan'; }
      result = okAmt ? 'paid' : 'semakan';
    } else {
      p.status = st; p.updatedAt = now; o.paymentStatus = st; result = st;
    }
    root.payments[paymentId] = p; root.orders[orderId] = o;
    return root;
  });
  if (result === 'duplicate') return { ok: true, duplicate: true };
  if (!tx.committed || ['unknown', 'not-found', 'mismatch'].includes(result)) throw new HttpsError('failed-precondition', 'Webhook tidak sepadan dengan rekod pembayaran.');
  return { ok: true, status: result };
}

async function getPaymentStatus(db, uid, data) {
  const paymentId = String((data || {}).paymentId || '');
  if (!/^pay_[A-Za-z0-9_-]{6,140}$/.test(paymentId)) throw new HttpsError('invalid-argument', 'ID pembayaran tidak sah.');
  const p = (await db.ref('payments/' + paymentId).once('value')).val();
  if (!p || p.customerUid !== uid) throw new HttpsError('not-found', 'Pembayaran tidak ditemui.');
  return { paymentId, orderId: p.orderId, status: p.status, amountSen: p.amountSen, currency: p.currency, method: p.method };
}

module.exports = { createPaymentIntent, handlePaymentWebhook, getPaymentStatus, providerFor, sandboxEnabled };
