/* Ujian KUNCI CIRI — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/index.js SEBENAR.
   Jalankan: firebase emulators:exec --only database --project demo-myriderku "node functions/tests/features.test.js" */
'use strict';
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true',
  AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN' });

const fn = require('../index.js');
const { getDatabase } = require('firebase-admin/database');
const db = getDatabase();
const ADMIN = { email: 'mnhzuan@gmail.com', email_verified: true };
const results = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && (e.stack || e.message) || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const call = (name, uid, data, token) => fn[name].run({ auth: uid ? { uid, token: token || {} } : null, data: data || {}, rawRequest: { headers: {} } });
const fails = async (p, code, re) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ${e.code} ≠ ${code}: ${e.message}`); if (re && !re.test(e.message)) throw new Error('mesej: ' + e.message); return e; } throw new Error('sepatutnya gagal'); };
const val = async (p) => (await db.ref(p).once('value')).val();
const F = (r, k) => r.features.find((x) => x.k === k);

(async () => {
  await db.ref().set(null);
  await db.ref().update({ 'riders/R1': { approved: true, name: 'Ahmad Hakim', wallet: { balance: 50 } }, 'customers/C1': { name: 'Aiman' } });

  await T('Lalai: Bayaran Online MATI; Pengeluaran & Prestasi AKTIF; ciri belum dibina AKAN DATANG', async () => {
    const r = await call('adminFeatureFlags', 'A1', {}, ADMIN);
    expect(F(r, 'bayaranOnline').on === false && F(r, 'bayaranOnline').ready === false, 'bayaranOnline');
    expect(F(r, 'pengeluaran').on === true && F(r, 'prestasi').on === true, 'kill switch lalai hidup');
    for (const k of ['pindahWang', 'modalPusingan', 'beliGunaBaki', 'ridePenumpang', 'iklanBerbayar']) expect(F(r, k).built === false && F(r, k).on === false, k);
    expect(F(r, 'topup').built === true && F(r, 'topup').on === false && F(r, 'topup').ready === false, 'topup dibina, lalai MATI, belum sedia tanpa kunci Billplz');
    const p = await call('featureFlags', null, {});
    expect(p.flags.bayaranOnline === false && p.flags.pengeluaran === true && p.flags.topup === false, JSON.stringify(p));
    expect(Object.keys(p).join() === 'ok,flags', 'awam: tiada maklumat konfigurasi');
  });
  await T('Bukan Admin tidak boleh membaca/mengubah suis', async () => {
    await fails(call('adminFeatureFlags', 'C1', {}), 'permission-denied');
    await fails(call('adminFeatureFlags', 'C1', { set: { prestasi: false }, confirm: 'HENTI' }), 'permission-denied');
  });
  await T('Ciri belum dibina TIDAK BOLEH diaktifkan walaupun Admin taip AKTIF', async () => {
    for (const k of ['pindahWang', 'modalPusingan', 'beliGunaBaki', 'ridePenumpang', 'iklanBerbayar'])
      await fails(call('adminFeatureFlags', 'A1', { set: { [k]: true }, confirm: 'AKTIF' }, ADMIN), 'failed-precondition', /belum dibina/);
    await fails(call('adminFeatureFlags', 'A1', { set: { topup: true }, confirm: 'AKTIF' }, ADMIN), 'failed-precondition', /belum sedia/);
    expect((await val('settings/features')) === null, 'tiada apa disimpan');
  });
  await T('Bayaran Online: tanpa kunci Billplz sebenar → tidak boleh diaktifkan; paymentCreate disekat (COD)', async () => {
    await fails(call('adminFeatureFlags', 'A1', { set: { bayaranOnline: true }, confirm: 'AKTIF' }, ADMIN), 'failed-precondition', /belum sedia/);
    await fails(call('paymentCreate', 'C1', { purpose: 'order', orderId: 'ordX123' }), 'failed-precondition', /belum diaktifkan oleh Pasukan MYRIDERKU/);
  });
  await T('Bayaran Online: kunci ada tetapi suis MATI → paymentCreate tetap disekat; tiada rekod bayaran dicipta', async () => {
    Object.assign(process.env, { BILLPLZ_API_KEY: 'sandbox-key', BILLPLZ_XSIGN_KEY: 'sandbox-x', BILLPLZ_COLLECTION_ID: 'colSandbox' });
    const r = await call('adminFeatureFlags', 'A1', {}, ADMIN);
    expect(F(r, 'bayaranOnline').ready === true && F(r, 'bayaranOnline').on === false, 'sedia tetapi mati');
    await fails(call('paymentCreate', 'C1', { purpose: 'order', orderId: 'ordX123' }), 'failed-precondition', /belum diaktifkan oleh Pasukan MYRIDERKU/);
    expect((await val('payments')) === null, 'tiada rekod bayaran');
  });
  await T('Aktifkan memerlukan taip AKTIF; berjaya dilog; satu ciri sahaja setiap kali', async () => {
    await fails(call('adminFeatureFlags', 'A1', { set: { bayaranOnline: true } }, ADMIN), 'failed-precondition', /AKTIF/);
    await fails(call('adminFeatureFlags', 'A1', { set: { bayaranOnline: true }, confirm: 'aktif' }, ADMIN), 'failed-precondition', /AKTIF/);
    await fails(call('adminFeatureFlags', 'A1', { set: { bayaranOnline: true, prestasi: false }, confirm: 'AKTIF' }, ADMIN), 'invalid-argument');
    const r = await call('adminFeatureFlags', 'A1', { set: { bayaranOnline: true }, confirm: 'AKTIF' }, ADMIN);
    expect(F(r, 'bayaranOnline').on === true, 'aktif');
    const logs = Object.values((await val('adminLogs')) || {}).filter((x) => x.type === 'feature_flag');
    expect(logs.length === 1 && logs[0].feature === 'bayaranOnline' && logs[0].from === false && logs[0].to === true && logs[0].by === 'A1', JSON.stringify(logs));
    expect((await call('featureFlags', null, {})).flags.bayaranOnline === true, 'awam nampak aktif');
  });
  await T('Top Up kekal dikunci walaupun Bayaran Online AKTIF', async () => {
    await fails(call('paymentCreate', 'R1', { purpose: 'topup', role: 'rider', amount: 50 }), 'failed-precondition', /AKAN DATANG/);
    expect((await val('payments')) === null && (await val('riders/R1/wallet/balance')) === 50, 'tiada bil / wallet sama');
  });
  await T('Hentikan memerlukan taip HENTI', async () => {
    await fails(call('adminFeatureFlags', 'A1', { set: { bayaranOnline: false }, confirm: 'AKTIF' }, ADMIN), 'failed-precondition', /HENTI/);
    const r = await call('adminFeatureFlags', 'A1', { set: { bayaranOnline: false }, confirm: 'HENTI' }, ADMIN);
    expect(F(r, 'bayaranOnline').on === false, 'mati');
  });
  await T('Brek kecemasan Pengeluaran: HENTI → withdrawRequest disekat, baki wallet TIDAK berubah; AKTIF semula → dibenarkan semula', async () => {
    await call('adminFeatureFlags', 'A1', { set: { pengeluaran: false }, confirm: 'HENTI' }, ADMIN);
    await fails(call('withdrawRequest', 'R1', { role: 'rider', amount: 20, bankCode: 'MBB', accountNo: '1234567890', accountName: 'Ahmad Hakim' }), 'failed-precondition', /dihentikan sementara/);
    expect((await val('riders/R1/wallet/balance')) === 50, 'baki selamat');
    await call('adminFeatureFlags', 'A1', { set: { pengeluaran: true }, confirm: 'AKTIF' }, ADMIN);
    const e = await call('withdrawRequest', 'R1', { role: 'rider', amount: 20, bankCode: 'MBB', accountNo: '1234567890', accountName: 'Ahmad Hakim' }).then(() => null, (x) => x);
    expect(!e || !/dihentikan sementara/.test(e.message), 'tidak lagi disekat oleh suis: ' + (e && e.message));
  });
  await T('Brek Prestasi: HENTI → perfMe/perfBoard disekat; AKTIF semula → berfungsi', async () => {
    await call('adminFeatureFlags', 'A1', { set: { prestasi: false }, confirm: 'HENTI' }, ADMIN);
    await fails(call('perfBoard', 'R1', { role: 'rider' }), 'failed-precondition', /dihentikan sementara/);
    await fails(call('perfMe', 'R1', { role: 'rider' }), 'failed-precondition', /dihentikan sementara/);
    await call('adminFeatureFlags', 'A1', { set: { prestasi: true }, confirm: 'AKTIF' }, ADMIN);
    const b = await call('perfBoard', 'R1', { role: 'rider' });
    expect(b.ok === true, 'perfBoard ok');
  });
  await T('Suis tidak menyentuh ledger/wallet; nilai rahsia tidak didedahkan', async () => {
    expect((await val('ledger')) === null, 'ledger tidak disentuh');
    const r = await call('adminFeatureFlags', 'A1', {}, ADMIN);
    expect(!/sandbox-key|sandbox-x|colSandbox/.test(JSON.stringify(r)), 'tiada rahsia');
  });

  for (const r of results) console.log(r[0], '|', r[1], r[2] ? '\n      → ' + r[2] : '');
  const pass = results.filter((r) => r[0] === 'PASS').length;
  console.log(`JUMLAH KUNCI CIRI: ${pass}/${results.length} PASS`);
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
