/* 🔒 Pembaikan audit wang (M1–M4 + pesanan kedai online) — EMULATOR sahaja (demo-*), kod functions/index.js sebenar. */
'use strict';
const P = 'demo-myriderku', H = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = P; process.env.FUNCTIONS_EMULATOR = 'true'; process.env.FIREBASE_DATABASE_EMULATOR_HOST = H;
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: P, databaseURL: `http://${H}?ns=${P}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN' });
const fn = require('../index.js'), db = require('firebase-admin/database').getDatabase();
const ADMIN = { email: /auth\.token\.email == '([^']+)'/.exec(require('fs').readFileSync(__dirname + '/../../database.rules.json', 'utf8'))[1], email_verified: true };
const call = (f, uid, data, tok) => fn[f].run({ auth: { uid, token: tok || {} }, data, rawRequest: { headers: {} } }), adm = (f, d) => call(f, 'ADM', d, ADMIN);
const val = async (p) => (await db.ref(p).once('value')).val(), err = async (p) => { try { await p; return ''; } catch (e) { return e.message; } };
let bad = 0; const ok = (n, x, m) => { console.log((x ? 'PASS ' : 'FAIL ') + n + (x ? '' : ' → ' + (typeof m === 'string' ? m : JSON.stringify(m)))); if (!x) bad++; };
const T = Date.now(), L = T - 3600e3, loc = { lat: 5, lng: 102, addr: 'Uji' };
const jual = (x) => ({ ref: 'KD', customerUid: 'CUST1', name: 'uji', phone: '0100000000', createdAt: L, items: { i0: { n: 'Nasi', q: 1, p: 11 } }, sub: 10, markup: 1, total: 11, escrow: 1, ...x });
const PAID = { pay: 'online', paymentStatus: 'paid', payment: { status: 'verified_manual', amountDue: 5, verifiedAt: L } };
const hantar = (x) => ({ ref: 'RK', customerUid: 'CUST1', name: 'uji', status: 'baru', createdAt: L, fare: 5, price: 5, km: 2, vehicle: 'Motor', service: 'Barang', pick: loc, drop: loc, riderPay: 3.95, need: 0, ...x });
const tunai = (x) => hantar({ pay: 'cash', need: 5, escrow: 1, ...x });
const siapRider = { status: 'diambil', riderUid: 'RIDER1', riderName: 'r' };
async function asas(more) {
  await db.ref().set({ settings: { finance: { formulaStart: 1, autoApplyWallet: true } }, customers: { CUST1: { name: 'uji', status: 'active' } }, vshops: { VENDOR1: { name: 'Kedai', ...loc } },
    riders: { RIDER1: { approved: true, online: true, wallet: 100, walletReserved: 0, name: 'r', phone: '0100000001' }, RIDER2: { approved: true, online: true, wallet: 100, name: 'r2' }, RIDER3: { approved: true, online: true, wallet: 1 }, RIDER4: { wallet: 100 } }, vendors: { VENDOR1: { approved: true, wallet: 0, shop: 'Kedai' } }, ...more });
}
module.exports = { call, adm, val, err, ok, asas, jual, hantar, tunai, siapRider, PAID, L, T, loc, db, tamat: async () => { await db.ref().set(null); console.log(bad ? 'GAGAL ' + bad : 'JUMLAH WANG SELAMAT: semua lulus (emulator, bukan bukti LIVE)'); process.exit(bad ? 1 : 0); } };
(async () => {
  /* --- Pesanan kedai dibayar online, dihantar Rider --- */
  await asas({ vorders: { VENDOR1: { konline: jual({ status: 'baru', delivery: true, fee: 5, km: 2, addr: 'Uji', lat: 5, lng: 102, ...PAID, payment: { ...PAID.payment, amountDue: 16 } }) } }, mkIndex: { konline: { vendorUid: 'VENDOR1' } } });
  await call('updateVendorOrderStatus', 'VENDOR1', { orderId: 'konline', action: 'accept' }); await call('updateVendorOrderStatus', 'VENDOR1', { orderId: 'konline', action: 'check', item: 'i0' }); await call('updateVendorOrderStatus', 'VENDOR1', { orderId: 'konline', action: 'ready' });
  await db.ref('orders/konline').update({ ...siapRider, status: 'diterima' });
  await call('riderUpdateOrderStatus', 'RIDER1', { orderId: 'konline', action: 'pickup' }); await call('riderUpdateOrderStatus', 'RIDER1', { orderId: 'konline', action: 'complete' });
  await call('updateVendorOrderStatus', 'VENDOR1', { orderId: 'konline', action: 'complete' });
  ok('kedai online: Rider DIBAYAR RM3.95 (bukan ditolak komisen)', (await val('riders/RIDER1/wallet')) === 103.95, await val('riders/RIDER1/wallet'));
  ok('kedai online: tiada rekod "tunai dikutip"; Vendor +RM10', !(await val('ledger/konline__rider_cash_collected')) && (await val('vendors/VENDOR1/wallet')) === 10);
  if (process.env.ASAL) return module.exports.tamat();
  await require('./wang-selamat.bahagian')(module.exports);
  await module.exports.tamat();
})().catch((e) => { console.error(e); process.exit(1); });
