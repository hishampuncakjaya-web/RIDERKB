/* Ujian 🧾 senarai barang pada job Rider — Firebase Emulator (projek demo-*, TIADA produksi). */
'use strict';
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true',
  AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN' });
const CLD = require('./cld-stub'); const ST = CLD.install(); CLD.configure();

const fn = require('../index.js');
const { getDatabase } = require('firebase-admin/database');
const db = getDatabase();
const ADMIN = { email: /const ADMIN_EMAIL = "([^"]+)"/.exec(require('fs').readFileSync(__dirname + '/../index.js', 'utf8'))[1], email_verified: true };
const results = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && (e.stack || e.message) || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const EMAIL = { firebase: { sign_in_provider: 'password' }, email: 'u@example.test' }, ANON = { firebase: { sign_in_provider: 'anonymous' } };
const call = (name, uid, data, token) => fn[name].run({ auth: uid ? { uid, token: token || EMAIL } : null, data: data || {}, rawRequest: { headers: {} } });
const fails = async (p, code, re) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ${e.code} ≠ ${code}: ${e.message}`); if (re && !re.test(e.message)) throw new Error('mesej: ' + e.message); return; } throw new Error('sepatutnya gagal'); };
const val = async (p) => (await db.ref(p).once('value')).val();
const flag = (k, on) => call('adminFeatureFlags', 'A1', { set: { [k]: on }, confirm: on ? 'AKTIF' : 'HENTI' }, ADMIN);
const unlock = () => db.ref('ratelimit').remove();
const now = Date.now();
const r2 = (n) => Math.round(n * 100) / 100;
const cust = { phone: '60123456789', profileComplete: true, name: 'Pelanggan Ujian', address: 'Jalan 1', status: 'active', createdAt: now - 30 * 864e5 };
(async () => {
  const H = 3600e3;
  await db.ref().set(null);
  await db.ref().update({ 'vendors/V1': { approved: true, wallet: 0, shop: 'Kedai Kek' }, 'vshops/V1': { name: 'Kedai Kek', open: true, lat: 6.12, lng: 102.23 }, 'customers/C1': cust,
    'vorders/V1/senarai001': { status: 'baru', delivery: true, customerUid: 'C1', vendorUid: 'V1', ref: 'KDI-SEN', createdAt: now - 1000, pay: 'online', paymentStatus: 'paid', name: 'Pelanggan', phone: '0123456789',
      addr: 'Jalan 2', lat: 6.13, lng: 102.24, km: 2, fee: 5, sub: 20, markup: 2, total: 22, items: { i0: { id: 'm1', n: 'Kek Batik', q: 2, p: 10, cp: 11 }, i1: { id: 'm2', n: 'Teh Ais', q: 1, p: 2, cp: 3 } } } });
  await T('Kedai terima → job Rider ada senarai nama & bilangan, TANPA harga', async () => {
    await call('updateVendorOrderStatus', 'V1', { orderId: 'senarai001', action: 'accept', prepMinutes: 10 });
    const o = await val('orders/senarai001'); expect(o, 'job tiada');
    const a = Object.values(o.mkItems || {});
    expect(a.length === 2 && a[0].n === 'Kek Batik' && a[0].q === 2 && a[1].q === 1, JSON.stringify(a));
    expect(a.every((x) => Object.keys(x).sort().join() === 'n,q'), 'harga bocor: ' + JSON.stringify(a));
  });
  results.forEach((r) => console.log(r[0].padEnd(5), r[1], r[2] ? '\n      ' + r[2] : ''));
  console.log(`JUMLAH SENARAI BARANG RIDER: ${results.filter((r) => r[0] === 'PASS').length}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(results.every((r) => r[0] === 'PASS') ? 0 : 1);
})();
