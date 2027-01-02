/* Ujian 🔔 Bila Buka + 🧾 Pesan di Kaunter + pulangan pengeluaran bila bank ditolak — Emulator (demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const fails = async (p, code, re) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ${e.code} ≠ ${code}: ${e.message}`); if (re && !re.test(e.message)) throw new Error('mesej: ' + e.message); return e; } throw new Error('sepatutnya gagal'); };
const val = async (p) => (await db.ref(p).once('value')).val();
const flag = (k, on) => call('adminFeatureFlags', 'A1', { set: { [k]: on }, confirm: on ? 'AKTIF' : 'HENTI' }, ADMIN);
const unlock = () => db.ref('ratelimit').remove();
const now = Date.now(), r2 = (n) => Math.round(n * 100) / 100;
const cust = { phone: '60123456789', profileComplete: true, name: 'Pelanggan Ujian', address: 'Jalan 1', status: 'active', createdAt: now };
const ord = (id, items, extra) => Object.assign({ vendorUid: 'V1', orderId: id, delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: 'cash', items: items || { i0: { id: 'm1', q: 1 } }, notes: '[AMBIL SENDIRI] ' } }, extra || {});
const mk = async (uid, o) => { await unlock(); return call('createMarketplaceOrder', uid, o); };

const B = (uid, d, tok) => call('bilaBuka', uid, d, tok);
(async () => {
  await db.ref().set(null);
  const up = { 'vendors/V1': { approved: true, wallet: 100, shop: 'Kedai Kek' }, 'vshops/V1': { name: 'Kedai Kek', open: false, lat: 6.12, lng: 102.23 },
    'vmenu/V1': { m1: { n: 'Kek Batik', p: 20, on: true } }, 'riders/R1': { approved: true, wallet: 94.75, walletReserved: 0 } };
  for (const c of ['C1', 'C2']) up['customers/' + c] = cust;
  await db.ref().update(up);
  await T('Suis MATI: daftar ditolak, status enabled=false', async () => {
    await fails(B('C1', { op: 'daftar', v: 'V1' }), 'failed-precondition', /belum diaktifkan/);
    expect((await B(null, { op: 'status', v: 'V1' })).enabled === false, 'enabled');
  });
  await flag('bilaBuka', true); await flag('pesanKaunter', true);
  await T('Bila Buka: tetamu ditolak; daftar 2 pelanggan; Vendor nampak 2 menunggu', async () => {
    await fails(B('G1', { op: 'daftar', v: 'V1' }, ANON), 'failed-precondition', /Log masuk/);
    await B('C1', { op: 'daftar', v: 'V1' }); await B('C2', { op: 'daftar', v: 'V1' }); await B('C2', { op: 'daftar', v: 'V1' });
    expect((await B('C1', { op: 'status', v: 'V1' })).daftar === true, 'status');
    expect((await B('V1', { op: 'vinfo' })).menunggu === 2, 'vinfo');
  });
  await T('Bila Buka: panggilan buka semasa kedai MASIH tutup tidak hantar & tidak padam senarai', async () => {
    const r = await B('V1', { op: 'buka' }); expect(r.sent === 0, JSON.stringify(r));
    expect(Object.keys(await val('bukaW/V1') || {}).length === 2, 'dipadam');
  });
  await T('Bila Buka: kedai dibuka → 2 dimaklumkan sekali, senarai dikosongkan (panggilan kedua 0)', async () => {
    await db.ref('vshops/V1/open').set(true);
    const r = await B('V1', { op: 'buka' }); expect(r.menunggu === 2, JSON.stringify(r));
    expect(!(await val('bukaW/V1')), 'tidak kosong');
    expect((await B('V1', { op: 'buka' })).sent === 0, 'berulang');
  });
  await T('Kaunter: Ambil Sendiri + kaunter → ditanda KAUNTER; dengan penghantaran tidak ditanda', async () => {
    await mk('C1', ord('kaOrd0001', null, { kaunter: true }));
    const o = await val('vorders/V1/kaOrd0001'); expect(o && o.kaunter === true && /KAUNTER/.test(o.notes), JSON.stringify(o && o.notes));
    await mk('C2', ord('kaOrd0002'));
    expect(!(await val('vorders/V1/kaOrd0002/kaunter')), 'tanpa param ditanda');
  });
  await T('Pengeluaran: bank DITOLAK → permohonan menunggu dibatalkan, RM dipulangkan ke wallet (sekali sahaja)', async () => {
    await db.ref('bankAccounts/R1').set({ bankCode: 'MBBEMYKL', accountNo: '5123456789', accountName: 'Rider Ujian', status: 'verified', updatedAt: now, verifiedAt: now });
    const w = await call('withdrawRequest', 'R1', { role: 'rider', amount: 50 });
    expect(Math.abs((await val('riders/R1/wallet')) - 44.75) < 0.001, 'tahan ' + (await val('riders/R1/wallet')));
    await db.ref('bankAccounts/R1').update({ status: 'pending', updatedAt: now + 1 });
    const r = await call('adminBankReview', 'A1', { uid: 'R1', action: 'reject', note: 'Nama tidak sepadan', updatedAt: String(now + 1) }, ADMIN);
    expect(r.dipulang === 1, JSON.stringify(r));
    expect(Math.abs((await val('riders/R1/wallet')) - 94.75) < 0.001, 'pulang ' + (await val('riders/R1/wallet')));
    expect((await val('withdrawals/' + w.id + '/status')) === 'rejected', 'status');
    await fails(call('adminReviewWithdrawal', 'A1', { id: w.id, action: 'reject' }, ADMIN), 'failed-precondition');
    expect(Math.abs((await val('riders/R1/wallet')) - 94.75) < 0.001, 'berganda');
  });
  await T('Pengeluaran: Admin tidak boleh LULUS permohonan jika bank tidak lagi disahkan', async () => {
    await db.ref('bankAccounts/R1').update({ status: 'verified' });
    const w = await call('withdrawRequest', 'R1', { role: 'rider', amount: 20 });
    await db.ref('bankAccounts/R1').update({ status: 'rejected' });
    await fails(call('adminReviewWithdrawal', 'A1', { id: w.id, action: 'approve' }, ADMIN), 'failed-precondition', /tidak lagi disahkan/);
  });
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log('\nJUMLAH BILA BUKA + KAUNTER + PENGELUARAN: ' + pass + '/' + results.length + ' PASS (emulator sahaja — bukan bukti LIVE)');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
