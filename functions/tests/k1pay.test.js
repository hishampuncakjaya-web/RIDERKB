/* Ujian emulator: Bayar Dahulu (Transfer / DuitNow QR) + pengesahan Pasukan Pengesahan — k1pay.js.
   Kod functions/index.js SEBENAR dimuatkan; callable melalui .run(). Projek demo-* sahaja (tiada produksi).
   Cloudinary TIDAK dihubungi: global.__cldFetch (hanya aktif bila FUNCTIONS_EMULATOR=true) meniru API upload dan
   MENGESAHKAN tandatangan SHA-1 + type=authenticated, supaya ralat tandatangan dikesan.
   Jalankan: firebase emulators:exec --only database --project demo-myriderku "node functions/tests/k1pay.test.js" */
'use strict';
const crypto = require('crypto');
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true' });
const CLOUD = 'demo-cloud', KEY = '111222333', SECRET = 'rahsia-ujian-sahaja';
const configure = (on) => {
  if (on) Object.assign(process.env, { CLOUDINARY_CLOUD_NAME: CLOUD, CLOUDINARY_API_KEY: KEY, CLOUDINARY_API_SECRET: SECRET });
  else for (const k of ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']) delete process.env[k];
};
const UPLOADS = [];
global.__cldFetch = async (url, opt = {}) => {
  const m = String(url).match(/^https:\/\/api\.cloudinary\.com\/v1_1\/([^/]+)\/image\/upload$/);
  if (!m || m[1] !== CLOUD || opt.method !== 'POST') return { ok: false, status: 404, json: async () => ({ error: { message: 'url ' + url } }) };
  const f = Object.fromEntries(new URLSearchParams(opt.body));
  const { file, api_key, signature, ...signed } = f;
  const s = Object.keys(signed).sort().map((k) => k + '=' + signed[k]).join('&');
  const want = crypto.createHash('sha1').update(s + SECRET).digest('hex');
  if (api_key !== KEY || signature !== want) return { ok: false, status: 401, json: async () => ({ error: { message: 'Invalid Signature' } }) };
  if (!/^data:image\//.test(file)) return { ok: false, status: 400, json: async () => ({ error: { message: 'file' } }) };
  const pid = signed.folder + '/' + signed.public_id;
  UPLOADS.push({ pid, type: signed.type || 'upload' });
  return { ok: true, status: 200, json: async () => ({ public_id: pid, format: 'jpg', bytes: 1234, type: signed.type || 'upload', secure_url: 'https://res.cloudinary.com/' + CLOUD + '/image/' + (signed.type || 'upload') + '/v1/' + pid + '.jpg' }) };
};

const fn = require('../index.js');
const { getDatabase } = require('firebase-admin/database');
const db = getDatabase();
const ADMIN = { email: 'mnhzuan@gmail.com', email_verified: true };
const results = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && (e.stack || e.message) || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const call = (name, uid, data, token) => fn[name].run({ auth: uid ? { uid, token: token || {} } : null, data: data || {}, rawRequest: { headers: {} } });
// Pelanggan sedia ada (sudah ada pesanan selesai): had tunai akaun baharu (lib/custguard) tidak terpakai.
const established = (uid) => db.ref().update({ ['orders/estDone' + uid + 'x/status']: 'selesai', ['orders/estDone' + uid + 'x/customerUid']: uid, ['custOrders/' + uid + '/estDone' + uid + 'x']: { k: 'o', pay: 'cash', at: 1 } });
const fails = async (p, code, re) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ${e.code} ≠ ${code}: ${e.message}`); if (re && !re.test(e.message)) throw new Error('mesej: ' + e.message); return e; } throw new Error('sepatutnya gagal (' + code + ')'); };
const val = async (p) => (await db.ref(p).once('value')).val();
const near = { lat: 6.1254, lng: 102.2381 };
const IMG = 'data:image/jpeg;base64,' + Buffer.from('resit-ujian').toString('base64');
const now = Date.now();
const orderData = (id, pay) => ({ orderId: id, contact: { phone: '0123456789', recv: 'Penerima' }, order: { km: 7.4, vehicle: 'Motor', service: 'Bungkusan / Pos', pay, itemEst: 0, pick: { ...near, addr: 'Pickup A' }, drop: { lat: 6.13, lng: 102.25, addr: 'Drop B' } } });
const mkOrder = (id, pay) => ({ vendorUid: 'V1', orderId: id, delivery: false, order: { name: 'Aiman Ujian', phone: '0123456789', pay, items: { i0: { id: 'm1', q: 1 } } } });

(async () => {
  await db.ref().set(null);
  await db.ref('settings/features/waktuOperasi').set({ on: false, by: 'ujian', at: Date.now() });   // 🕖 lalai kini HIDUP; ujian ini bukan tentang waktu operasi → bebas jam
  await db.ref().update({
    'settings/finance': { formulaStart: now - 1000 },
    'customers/C1': { phone: '60123456789', phoneVerified: true, profileComplete: true, name: 'Aiman Ujian', address: 'Jalan Ujian 1', status: 'active', createdAt: now },
    'customers/C2': { phone: '60123450000', phoneVerified: true, profileComplete: true, name: 'Lain', address: 'Jalan 2', status: 'active', createdAt: now },
    'riders/R1': { approved: true, online: true, name: 'Rider Satu', phone: '011', plate: 'DAA1', wallet: 100, walletReserved: 0, lat: 6.126, lng: 102.239, t: now },
    'vendors/V1': { approved: true, name: 'Kedai Ujian', createdAt: now, wallet: 0 },
    'vshops/V1': { name: 'Kedai Ujian', addr: 'Jalan Kedai', lat: 6.127, lng: 102.240, open: true },
    'vmenu/V1': { m1: { n: 'Nasi Kerabu', p: 8, on: true } },
  });
  const A1 = 'k1tempah01', A2 = 'k1tempah02', A3 = 'k1tempah03', K1 = 'k1kedai001';

  await T('TETAPAN: bukan Admin ditolak; Admin simpan bank tanpa QR; QR tanpa Cloudinary ditolak (fail-closed)', async () => {
    await fails(call('adminSavePaymentSettings', 'C1', { bank: 'Maybank', acc: '5123456789', name: 'MYRIDERKU' }), 'permission-denied');
    configure(false);
    await fails(call('adminSavePaymentSettings', 'ADM', { bank: 'Maybank', acc: '5123456789', name: 'MYRIDERKU', qr: IMG }, ADMIN), 'failed-precondition', /Cloudinary/);
    const r = await call('adminSavePaymentSettings', 'ADM', { bank: 'Maybank', acc: '5123 4567 89', name: 'MYRIDERKU ENTERPRISE' }, ADMIN);
    expect(r.ok && (await val('publicConfig/payment')).acc === '5123 4567 89', JSON.stringify(r));
  });
  await T('TETAPAN: QR dimuat naik pelayan ke Cloudinary; RTDB simpan URL https sahaja (bukan Base64)', async () => {
    configure(true);
    await call('adminSavePaymentSettings', 'ADM', { bank: 'Maybank', acc: '5123456789', name: 'MYRIDERKU ENTERPRISE', qr: IMG }, ADMIN);
    const p = await val('publicConfig/payment'), s = await val('settings/pay');
    expect(/^https:\/\/res\.cloudinary\.com\/demo-cloud\/image\/upload\//.test(p.qr) && s.qr === p.qr && !/base64/.test(JSON.stringify(s)), JSON.stringify(p));
  });

  await T('TEMPAH Transfer/QR: pesanan dipegang (payHold), TIADA tawaran Rider, jumlah dikira pelayan, payBy 15 minit', async () => {
    const r = await call('createCustomerOrder', 'C1', orderData(A1, 'online'));
    const o = await val('orders/' + A1);
    expect(o.payHold === true && o.paymentStatus === 'unpaid' && o.payment.status === 'manual_pending' && o.payment.amountDue === 7.4, JSON.stringify(o.payment));
    expect(Math.abs(o.payment.payBy - Date.now() - 15 * 60000) < 5000 && r.payment.amountDue === 7.4, 'payBy');
    expect((await val('dispatch/' + A1)) === null && (await val('riderOffers/R1/' + A1)) === null, 'tidak sepatutnya ditawarkan');
    expect((await val('payQueue/' + A1)).kind === 'tempah', 'queue');
  });
  await T('TEMPAH: Rider tidak nampak & tidak boleh terima pesanan belum dibayar', async () => {
    const l = await call('listRiderOrders', 'R1');
    expect(!l.orders[A1], 'Rider nampak pesanan belum bayar');
    await fails(call('acceptOrder', 'R1', { orderId: A1 }), 'failed-precondition', /belum disahkan/);
  });
  await T('TEMPAH COD tidak terjejas: terus ditawarkan kepada Rider', async () => {
    await db.ref('ratelimit').remove();
    await call('createCustomerOrder', 'C1', orderData('k1codorder1', 'cash'));
    const o = await val('orders/k1codorder1');
    expect(!o.payHold && !o.payment && (await val('dispatch/k1codorder1')) !== null, JSON.stringify(o.payment || null));
  });
  await T('RESIT: Customer lain ditolak; tanpa Cloudinary ditolak dengan mesej jelas; gambar bukan imej ditolak', async () => {
    await fails(call('submitPaymentProof', 'C2', { orderId: A1, image: IMG, reference: 'MBB123456' }), 'permission-denied');
    configure(false);
    await fails(call('submitPaymentProof', 'C1', { orderId: A1, image: IMG, reference: 'MBB123456' }), 'failed-precondition', /Cloudinary/);
    configure(true);
    await fails(call('submitPaymentProof', 'C1', { orderId: A1, image: 'data:text/html;base64,PGI+', reference: 'x' }), 'invalid-argument');
  });
  await T('RESIT: dimuat naik sebagai aset PERIBADI (authenticated); RTDB simpan public_id sahaja; status proof_submitted', async () => {
    const r = await call('submitPaymentProof', 'C1', { orderId: A1, image: IMG, reference: 'MBB123456' });
    const o = await val('orders/' + A1), pr = await val('paymentProofs/' + A1);
    expect(r.status === 'proof_submitted' && o.payment.status === 'proof_submitted' && o.payHold === true, JSON.stringify(o.payment));
    expect(pr.pid.startsWith('myriderku/resit/' + A1) && UPLOADS[UPLOADS.length - 1].type === 'authenticated', JSON.stringify(pr));
    expect(!/base64/.test(JSON.stringify(await val('orders/' + A1))) && !/base64/.test(JSON.stringify(pr)), 'Base64 dalam RTDB');
    await fails(call('submitPaymentProof', 'C1', { orderId: A1, image: IMG, reference: 'MBB123456' }), 'already-exists');
  });
  await T('CUSTOMER: status bayaran (tanpa pecahan kewangan) + akaun rasmi untuk dibayar', async () => {
    const s = await call('customerGetPayment', 'C1', { orderId: A1 });
    expect(s.payment.status === 'proof_submitted' && s.payment.amountDue === 7.4 && s.payTo.bank === 'Maybank' && /^https:/.test(s.payTo.qr), JSON.stringify(s));
    expect(!('riderPay' in s) && !JSON.stringify(s).includes('platform'), 'pecahan terdedah');
    await fails(call('customerGetPayment', 'C2', { orderId: A1 }), 'permission-denied');
  });
  await T('ADMIN: senarai bayaran menunggu + pautan resit bertandatangan (tamat 10 minit); bukan Admin ditolak', async () => {
    await fails(call('adminListPendingPayments', 'C1'), 'permission-denied');
    const l = await call('adminListPendingPayments', 'ADM', {}, ADMIN);
    const x = l.list.find((i) => i.orderId === A1);
    expect(x && x.status === 'proof_submitted' && x.amount === 7.4 && x.kind === 'tempah' && x.proof.reference === 'MBB123456', JSON.stringify(l.list));
    const g = await call('adminGetPaymentProof', 'ADM', { orderId: A1 }, ADMIN);
    const u = new URL(g.img), q = Object.fromEntries(u.searchParams);
    const { api_key, signature, ...signed } = q;
    const want = crypto.createHash('sha1').update(Object.keys(signed).sort().map((k) => k + '=' + signed[k]).join('&') + SECRET).digest('hex');
    expect(u.host === 'api.cloudinary.com' && q.type === 'authenticated' && signature === want && +q.expires_at - +q.timestamp === 600, g.img);
    expect(!g.img.includes(SECRET), 'secret dalam URL');
    await fails(call('adminGetPaymentProof', 'C1', { orderId: A1 }), 'permission-denied');
  });
  await T('ADMIN tolak resit: sebab wajib; Customer diberi 10 minit dan boleh hantar semula', async () => {
    await fails(call('adminRejectPaymentProof', 'ADM', { orderId: A1, reason: '' }, ADMIN), 'invalid-argument');
    const r = await call('adminRejectPaymentProof', 'ADM', { orderId: A1, reason: 'Jumlah dalam resit tidak sama' }, ADMIN);
    const o = await val('orders/' + A1);
    expect(o.payment.status === 'proof_rejected' && o.payment.rejectReason && Math.abs(r.payBy - Date.now() - 600000) < 5000, JSON.stringify(o.payment));
    await call('submitPaymentProof', 'C1', { orderId: A1, image: IMG, reference: 'MBB999888' });
    expect((await val('orders/' + A1)).payment.status === 'proof_submitted', 'hantar semula');
  });
  await T('ADMIN sahkan: rujukan & jumlah mesti tepat; selepas sah → paid, ledger payment_in, Rider ditawarkan & boleh terima', async () => {
    await fails(call('adminVerifyManualPayment', 'ADM', { orderId: A1, reference: 'ab', amount: 7.4 }, ADMIN), 'invalid-argument');
    await fails(call('adminVerifyManualPayment', 'ADM', { orderId: A1, reference: 'MBB999888', amount: 7 }, ADMIN), 'failed-precondition', /tidak sama/);
    await fails(call('adminVerifyManualPayment', 'C1', { orderId: A1, reference: 'MBB999888', amount: 7.4 }), 'permission-denied');
    const r = await call('adminVerifyManualPayment', 'ADM', { orderId: A1, reference: 'MBB999888', amount: 7.4 }, ADMIN);
    const o = await val('orders/' + A1), e = await val('ledger/' + A1 + '__payment_in');
    expect(r.ok && !o.payHold && o.paymentStatus === 'paid' && o.payment.status === 'verified_manual' && o.payment.verifiedRef === 'MBB999888', JSON.stringify(o.payment));
    expect(e && e.amountSen === 740 && e.kind === 'payment_in' && e.status === 'recorded', JSON.stringify(e));
    expect((await val('riderOffers/R1/' + A1)) !== null && (await val('payQueue/' + A1)) === null, 'tawaran/queue');
    await fails(call('adminVerifyManualPayment', 'ADM', { orderId: A1, reference: 'MBB999888', amount: 7.4 }, ADMIN), 'failed-precondition', /sudah disahkan/);
    const a = await call('acceptOrder', 'R1', { orderId: A1 });
    expect(a.status === 'diterima', JSON.stringify(a));
  });
  await T('TAMAT: tiada resit dalam 15 minit → batal (expired_unpaid); pesanan yang ada resit TIDAK tamat', async () => {
    await db.ref('ratelimit').remove();
    await call('createCustomerOrder', 'C1', orderData(A2, 'online'));
    await db.ref('ratelimit').remove();
    await call('createCustomerOrder', 'C1', orderData(A3, 'online'));
    await call('submitPaymentProof', 'C1', { orderId: A3, image: IMG, reference: 'CIMB5555' });
    for (const id of [A2, A3]) { await db.ref('orders/' + id + '/payment/payBy').set(Date.now() - 1000); await db.ref('payQueue/' + id + '/payBy').set(Date.now() - 1000); }
    await fn.k1ExpireUnpaid.run({});
    const o2 = await val('orders/' + A2), o3 = await val('orders/' + A3);
    expect(o2.status === 'batal' && o2.payment.status === 'expired_unpaid' && (await val('payQueue/' + A2)) === null, JSON.stringify(o2.payment));
    expect(o3.status === 'baru' && o3.payment.status === 'proof_submitted', JSON.stringify(o3.payment));
    await fails(call('submitPaymentProof', 'C1', { orderId: A2, image: IMG, reference: 'X1234' }), 'failed-precondition', /tamat/);
    await fails(call('adminVerifyManualPayment', 'ADM', { orderId: A2, reference: 'MBB12345', amount: 7.4 }, ADMIN), 'failed-precondition');
  });
  await T('RUJUKAN BERGANDA: rujukan bank sama pada pesanan lain ditanda untuk Admin', async () => {
    await db.ref('ratelimit').remove();
    await call('createCustomerOrder', 'C1', orderData('k1tempah04', 'online'));
    await call('submitPaymentProof', 'C1', { orderId: 'k1tempah04', image: IMG, reference: 'cimb-5555' });
    const l = await call('adminListPendingPayments', 'ADM', {}, ADMIN);
    const x = l.list.find((i) => i.orderId === 'k1tempah04');
    expect(x && x.proof.dupOf && x.proof.dupOf.includes(A3), JSON.stringify(x && x.proof));
  });
  await T('KEDAI Transfer/QR: Vendor TIDAK boleh terima sebelum bayaran disahkan; selepas sah Vendor boleh terima', async () => {
    const r = await call('createMarketplaceOrder', 'C1', mkOrder(K1, 'online'));
    const o = await val('vorders/V1/' + K1);
    const due = o.total; expect(r.payment && o.payHold === true && o.payment.amountDue === due && due > 8, JSON.stringify(o.payment));
    await fails(call('updateVendorOrderStatus', 'V1', { orderId: K1, action: 'accept' }), 'failed-precondition', /belum membayar/);
    await call('submitPaymentProof', 'C1', { orderId: K1, image: IMG, reference: 'BIMB777777' });
    await call('adminVerifyManualPayment', 'ADM', { orderId: K1, reference: 'BIMB777777', amount: due, vendorUid: 'V1' }, ADMIN);
    const o2 = await val('vorders/V1/' + K1);
    expect(o2.paymentStatus === 'paid' && !o2.payHold && (await val('ledger/' + K1 + '__payment_in')).amountSen === Math.round(due * 100), JSON.stringify(o2.payment));
    const a = await call('updateVendorOrderStatus', 'V1', { orderId: K1, action: 'accept' });
    expect(a.ok && (await val('vorders/V1/' + K1)).status === 'diterima', 'terima');
  });
  await T('KEDAI tunai tidak terjejas: Vendor terus boleh terima', async () => {
    await db.ref('ratelimit').remove();
    await established('C1'); await call('createMarketplaceOrder', 'C1', mkOrder('k1kedai002', 'cash'));
    await db.ref('vendors/V1/wallet').set(20);   // escrow Ambil Sendiri + Tunai: kedai perlu baki untuk kunci bahagian MYRIDERKU
    const a = await call('updateVendorOrderStatus', 'V1', { orderId: 'k1kedai002', action: 'accept' });
    expect(a.ok && !(await val('vorders/V1/k1kedai002')).payHold, 'tunai');
  });
  await T('AUDIT: setiap tindakan bayaran direkod (tetapan, resit, tolak, sah, tamat)', async () => {
    const acts = Object.values((await val('paymentAudit')) || {}).map((a) => a.action);
    for (const k of ['settings', 'proof_submitted', 'rejected', 'verified', 'expired_unpaid']) expect(acts.includes(k), 'tiada ' + k + ': ' + acts.join(','));
  });

  const fail = results.filter((r) => r[0] === 'FAIL');
  for (const r of results) console.log(r[0], r[1], r[2] ? '\n   ' + r[2] : '');
  console.log(`\nJUMLAH K1: ${results.length - fail.length}/${results.length} lulus`);
  process.exit(fail.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
