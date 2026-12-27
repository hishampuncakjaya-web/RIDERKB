/* Notis Admin → WhatsApp pemilik melalui index.js SEBENAR (emulator demo; Meta distub). Tiada nombor akaun atau perubahan wang dalam notis. */
'use strict';
const PROJECT = 'demo-myriderku', DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
Object.assign(process.env, { GCLOUD_PROJECT: PROJECT, FUNCTIONS_EMULATOR: 'true', FIREBASE_CONFIG: JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` }), WA_ACCESS_TOKEN: 'tok', WA_PHONE_NUMBER_ID: '123', WA_VERIFY_TOKEN: 'v', WA_APP_SECRET: 's', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true', AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN' });
const SENT = []; const asal = global.fetch;
global.fetch = async (u, o) => { if (!/graph\.facebook\.com/.test(String(u))) return asal(u, o); SENT.push(JSON.parse(o.body)); return { ok: true, status: 200, json: async () => ({ messages: [{ id: 'x' }] }), text: async () => '{}' }; };
const fn = require('../index.js'), db = require('firebase-admin/database').getDatabase();
const EM = { firebase: { sign_in_provider: 'password' }, email: 'u@example.test' };
const call = (n, uid, data) => fn[n].run({ auth: { uid, token: EM }, data, rawRequest: { headers: {} } });
let bad = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (x || ''))); if (!c) bad++; }, akhir = () => (SENT.length ? SENT[SENT.length - 1].text.body : '');
(async () => {
  const sid = require('../wabot')(db, { feat: { isOn: async () => true }, isAdmin: () => false }).sidOf('60177777777'), now = Date.now();
  await db.ref().set({ settings: { waBot: { adm: '0177777777' }, features: { waBot: { on: true }, waPlus: { on: true } } }, wa: { last: { [sid]: now } }, riders: { RIDER0001: { name: 'ALI', phone: '0120000000', approved: true, wallet: 10 } }, customers: { CUST0001: { name: 'SITI' } },
    orders: { ORDERUJI0001: { ref: 'MRK-1', riderUid: 'RIDER0001', customerUid: 'CUST0001', pay: 'cash', status: 'diambil', price: 9 }, ORDERUJI0002: { ref: 'MRK-2', riderUid: 'RIDER0001', customerUid: 'CUST0001', pay: 'cash', status: 'selesai', price: 9 } } });
  const e = async (f) => { try { await f(); return ''; } catch (x) { return x.message; } };
  let m = await e(() => call('sosRider', 'RIDER0001', { orderId: 'ORDERUJI0001', lat: 6, lng: 102 })); ok('SOS → WhatsApp', /SOS RIDER/.test(akhir()) && /maps\.google/.test(akhir()), m + akhir());
  let n = SENT.length; m = await e(() => call('riderCashIssue', 'RIDER0001', { orderId: 'ORDERUJI0001', note: 'tiada orang' })); ok('Belum bayar tunai → WhatsApp', SENT.length === n + 1 && /belum bayar tunai/.test(akhir()), m);
  n = SENT.length; m = await e(() => call('customerConfirmReceipt', 'CUST0001', { orderId: 'ORDERUJI0002', value: 'issue', message: 'barang tak sampai' })); ok('Belum terima → WhatsApp', SENT.length === n + 1 && /belum terima/i.test(akhir()), m);
  n = SENT.length; m = await e(() => call('bankSave', 'RIDER0001', { bankCode: Object.keys(require('../bank').BANKS)[0], accountNo: '112233445566', accountName: 'ALI BIN ABU', confirm: true })); ok('Bank → WhatsApp tanpa nombor akaun', SENT.length === n + 1 && /bank/i.test(akhir()) && !/112233445566/.test(akhir()), m);
  n = SENT.length; await call('bankSave', 'RIDER0001', { bankCode: Object.keys(require('../bank').BANKS)[0], accountNo: '112233445566', accountName: 'ALI BIN ABU', confirm: true }); ok('Bank tanpa perubahan → tiada notis', SENT.length === n);
  ok('Wallet tidak berubah', (await db.ref('riders/RIDER0001/wallet').once('value')).val() === 10);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
