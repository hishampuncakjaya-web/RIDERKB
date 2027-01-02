/* Ujian calon pembayaran SANDBOX — Firebase Emulator SAHAJA (projek demo-myriderku).
   Jalankan: firebase emulators:exec --only database --project demo-myriderku "node payments-candidates/tests/payments.test.js" */
const PROJECT = 'demo-myriderku';
process.env.GCLOUD_PROJECT = PROJECT;
const { initializeApp } = require('firebase-admin/app');
const { getDatabase } = require('firebase-admin/database');
initializeApp({ projectId: PROJECT, databaseURL: `http://${process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000'}?ns=${PROJECT}` });
const db = getDatabase();
const pay = require('../payments.CANDIDATE');

const ENV = { GCLOUD_PROJECT: PROJECT, PAYMENTS_SANDBOX: '1', PAYMENTS_SANDBOX_SECRET: 'rahsia-ujian-sahaja' };
const results = [];
const T = async (n, f) => { try { await f(); results.push(['PASS', n]); } catch (e) { results.push(['FAIL', n, String(e && e.message || e).split('\n')[0]]); } };
const ok = (c, m) => { if (!c) throw new Error(m || 'jangkaan gagal'); };
const rejects = async (p, code) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ${e.code} (dijangka ${code}): ${e.message}`); return e; } throw new Error('sepatutnya ditolak'); };
const get = async p => (await db.ref(p).once('value')).val();
const hook = (body, env = ENV) => { const raw = JSON.stringify(body); return [raw, pay.providerFor('sandbox', env).sign(raw)]; };

(async () => {
  await db.ref().set({
    orders: {
      ordPAY01: { status: 'baru', pay: 'online', price: 12.4, customerUid: 'custAA1' },
      ordPAY02: { status: 'baru', pay: 'online', price: 9, customerUid: 'custAA1' },
      ordCASH1: { status: 'baru', pay: 'cash', price: 7, customerUid: 'custAA1' },
      ordDIT01: { status: 'diterima', pay: 'online', price: 7, customerUid: 'custAA1' }
    },
    customers: { custAA1: { status: 'active' }, custBLK: { status: 'blocked' } }
  });

  await T('Penyedia sebenar (fpx/qrpaybiz/ewallet) DITUTUP', async () => { for (const m of ['fpx', 'qrpaybiz', 'ewallet']) await rejects(pay.createPaymentIntent(db, 'custAA1', { orderId: 'ordPAY01', method: m }, ENV), 'failed-precondition'); });
  await T('Sandbox ditolak di luar projek demo-*', () => rejects(pay.createPaymentIntent(db, 'custAA1', { orderId: 'ordPAY01', method: 'sandbox' }, Object.assign({}, ENV, { GCLOUD_PROJECT: 'riderkb-fe7e1' })), 'failed-precondition'));
  await T('Sandbox ditolak tanpa PAYMENTS_SANDBOX=1', () => rejects(pay.createPaymentIntent(db, 'custAA1', { orderId: 'ordPAY01', method: 'sandbox' }, { GCLOUD_PROJECT: PROJECT }), 'failed-precondition'));
  await T('Kaedah tidak dikenali ditolak', () => rejects(pay.createPaymentIntent(db, 'custAA1', { orderId: 'ordPAY01', method: 'kad' }, ENV), 'invalid-argument'));
  await T('Bukan pemilik ditolak', () => rejects(pay.createPaymentIntent(db, 'custBB1', { orderId: 'ordPAY01', method: 'sandbox' }, ENV), 'permission-denied'));
  await T('Customer disekat ditolak', () => rejects(pay.createPaymentIntent(db, 'custBLK', { orderId: 'ordPAY01', method: 'sandbox' }, ENV), 'permission-denied'));
  await T('Pesanan COD ditolak', () => rejects(pay.createPaymentIntent(db, 'custAA1', { orderId: 'ordCASH1', method: 'sandbox' }, ENV), 'failed-precondition'));
  await T('Pesanan sudah diterima Rider ditolak', () => rejects(pay.createPaymentIntent(db, 'custAA1', { orderId: 'ordDIT01', method: 'sandbox' }, ENV), 'failed-precondition'));
  let pid;
  await T('Intent dicipta; amaun daripada pelayan (amount klien diabaikan)', async () => {
    const r = await pay.createPaymentIntent(db, 'custAA1', { orderId: 'ordPAY01', method: 'sandbox', amount: 0.01 }, ENV); pid = r.paymentId;
    ok(r.amountSen === 1240 && r.status === 'pending', JSON.stringify(r)); const p = await get('payments/' + pid); ok(p.amountSen === 1240 && p.currency === 'MYR');
    ok((await get('orders/ordPAY01/paymentStatus')) === 'pending');
  });
  await T('Idempotent: intent kedua memulangkan paymentId sama', async () => { const r = await pay.createPaymentIntent(db, 'custAA1', { orderId: 'ordPAY01', method: 'sandbox' }, ENV); ok(r.paymentId === pid && r.status === 'pending'); });
  await T('Webhook tandatangan palsu ditolak', async () => { const [raw] = hook({ paymentId: pid, orderId: 'ordPAY01', status: 'paid', amountSen: 1240, currency: 'MYR' }); await rejects(pay.handlePaymentWebhook(db, 'sandbox', raw, 'deadbeef', ENV), 'permission-denied'); ok((await get('orders/ordPAY01/paymentStatus')) === 'pending'); });
  await T('Webhook orderId tidak sepadan ditolak', async () => { const [raw, sig] = hook({ paymentId: pid, orderId: 'ordPAY02', status: 'paid', amountSen: 1240, currency: 'MYR' }); await rejects(pay.handlePaymentWebhook(db, 'sandbox', raw, sig, ENV), 'failed-precondition'); });
  await T('Webhook sah → paid', async () => { const [raw, sig] = hook({ paymentId: pid, orderId: 'ordPAY01', status: 'paid', amountSen: 1240, currency: 'MYR', providerRef: 'SBX-1' }); const r = await pay.handlePaymentWebhook(db, 'sandbox', raw, sig, ENV); ok(r.status === 'paid'); ok((await get('orders/ordPAY01/paymentStatus')) === 'paid' && (await get('payments/' + pid + '/status')) === 'paid'); });
  await T('Webhook berulang idempotent (tiada perubahan)', async () => { const before = await get('payments/' + pid); const [raw, sig] = hook({ paymentId: pid, orderId: 'ordPAY01', status: 'failed' }); const r = await pay.handlePaymentWebhook(db, 'sandbox', raw, sig, ENV); ok(r.duplicate === true); ok(JSON.stringify(await get('payments/' + pid)) === JSON.stringify(before)); });
  await T('Webhook amaun tidak sepadan → semakan, BUKAN paid', async () => {
    const r0 = await pay.createPaymentIntent(db, 'custAA1', { orderId: 'ordPAY02', method: 'sandbox' }, ENV);
    const [raw, sig] = hook({ paymentId: r0.paymentId, orderId: 'ordPAY02', status: 'paid', amountSen: 1, currency: 'MYR' }); const r = await pay.handlePaymentWebhook(db, 'sandbox', raw, sig, ENV);
    ok(r.status === 'semakan' && (await get('orders/ordPAY02/paymentStatus')) === 'semakan');
  });
  await T('Tiada medan kewangan lain diubah (price/riderPay/status pesanan)', async () => { const o = await get('orders/ordPAY01'); ok(o.price === 12.4 && o.status === 'baru' && o.riderPay === undefined); });
  await T('getPaymentStatus: pemilik sahaja', async () => { const s = await pay.getPaymentStatus(db, 'custAA1', { paymentId: pid }); ok(s.status === 'paid'); await rejects(pay.getPaymentStatus(db, 'custBB1', { paymentId: pid }), 'not-found'); });

  const pass = results.filter(r => r[0] === 'PASS').length;
  results.forEach(r => console.log(r.join(' | ')));
  console.log(`\nJUMLAH: ${pass}/${results.length} PASS (calon pembayaran sandbox)`);
  process.exit(pass === results.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
