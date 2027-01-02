/* Ujian 🪙 Beli Guna Baki — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const ord = (id, extra, pay) => Object.assign({ vendorUid: 'V1', orderId: id, delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: pay || 'online', items: { i0: { id: 'm1', q: 2 } }, notes: '[AMBIL SENDIRI] ' } }, extra || {});
const mk = async (uid, o) => { await unlock(); return call('createMarketplaceOrder', uid, o); };
const vs = (id, action, extra) => call('updateVendorOrderStatus', 'V1', Object.assign({ orderId: id, action }, extra || {}));
const bal = async (uid) => (await call('tolong', uid, { op: 'kredit' })).rm;
const setBal = (uid, rm) => db.ref('tbKredit/' + uid).set(rm > 0 ? { in: { seed: { rm, at: now } } } : null);
const G = { gunaBaki: true };
(async () => {
  await db.ref().set(null);
  await db.ref().update({ 'vendors/V1': { approved: true, wallet: 0, shop: 'Kedai Kek' }, 'vshops/V1': { name: 'Kedai Kek', open: true, lat: 6.12, lng: 102.23 },
    'vmenu/V1': { m1: { n: 'Kek Batik', p: 20, on: true } }, 'customers/C1': cust, 'customers/C2': cust, 'settings/finance': { formulaStart: now - 864e5, autoApplyWallet: true } });
  let due;
  await T('Suis MATI: kredit tidak disentuh, amaun penuh', async () => {
    await setBal('C1', 10);
    await mk('C1', ord('bgOff00001', G)); const o = await val('vorders/V1/bgOff00001'); due = o.payment.amountDue;
    expect(!o.kredit && due === r2(o.total) && await bal('C1') === 10, JSON.stringify([o.kredit, due]));
  });
  await flag('beliGunaBaki', true);
  await T('Separa: amaun bayaran berkurang; harga, markup & sub tidak berubah; baki ditolak', async () => {
    const r = await mk('C1', ord('bgPart0001', G)); const o = await val('vorders/V1/bgPart0001'), b = await val('vorders/V1/bgOff00001');
    expect(o.kredit === 10 && o.payment.amountDue === r2(due - 10) && r.payment.amountDue === r2(due - 10), JSON.stringify([o.kredit, o.payment.amountDue]));
    expect(o.total === b.total && o.markup === b.markup && o.sub === b.sub && await bal('C1') === 0, 'harga/baki');
  });
  await T('Kredit habis: pesanan kedua tidak boleh guna kredit yang sama', async () => {
    await mk('C1', ord('bgTwice001', G)); const o = await val('vorders/V1/bgTwice001'); expect(!o.kredit && o.payment.amountDue === due, JSON.stringify(o.kredit));
  });
  await T('Batal pesanan → kredit pulang; pesanan orang lain tidak boleh guna kredit saya', async () => {
    await call('cancelMarketplaceOrder', 'C1', { vendorUid: 'V1', orderId: 'bgPart0001' });
    expect(await bal('C1') === 10, 'baki ' + await bal('C1'));
    await mk('C2', ord('bgOther001', G)); expect(!(await val('vorders/V1/bgOther001/kredit')) && await bal('C1') === 10, 'C2');
  });
  await T('Tunai: kredit tidak digunakan', async () => {
    await mk('C1', ord('bgCash0001', G, 'cash')); expect(!(await val('vorders/V1/bgCash0001/kredit')) && await bal('C1') === 10, 'cash');
  });
  await T('Baki bayaran tidak tinggal antara RM0–RM1', async () => {
    await setBal('C1', r2(due - 0.5));
    await mk('C1', ord('bgSmall001', G)); const o = await val('vorders/V1/bgSmall001');
    expect(o.payment.amountDue === 1 && o.kredit === r2(due - 1) && await bal('C1') === 0.5, JSON.stringify([o.kredit, o.payment.amountDue, await bal('C1')]));
  });
  await T('Kredit penuh: terus dibayar (verified_kredit); Vendor dibayar penuh bila selesai; sekali sahaja', async () => {
    await setBal('C1', 100);
    const r = await mk('C1', ord('bgFull0001', G)); let o = await val('vorders/V1/bgFull0001');
    expect(r.payment.status === 'verified_kredit' && o.paymentStatus === 'paid' && !o.payHold && o.payment.amountDue === 0 && o.kredit === due, JSON.stringify([r.payment, o.paymentStatus]));
    expect(await bal('C1') === r2(100 - due), 'baki ' + await bal('C1'));
    const w0 = +(await val('vendors/V1/wallet')) || 0;
    await vs('bgFull0001', 'accept', { prepMinutes: 10 }); await vs('bgFull0001', 'check', { item: 'i0', on: true }); await vs('bgFull0001', 'ready'); await vs('bgFull0001', 'complete');
    const w1 = +(await val('vendors/V1/wallet')) || 0; expect(r2(w1 - w0) === r2(o.sub), 'wallet ' + r2(w1 - w0) + ' sub ' + o.sub);
    expect(await bal('C1') === r2(100 - due), 'baki selepas selesai');
  });
  results.forEach((r) => console.log(r[0].padEnd(5), r[1], r[2] ? '\n      ' + r[2] : ''));
  console.log(`JUMLAH BELI GUNA BAKI: ${results.filter((r) => r[0] === 'PASS').length}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(results.every((r) => r[0] === 'PASS') ? 0 : 1);
})();
