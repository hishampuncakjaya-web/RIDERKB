/* Ujian 💵 Keluar Harian — Emulator (demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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


const W = (d, uid) => call('withdrawRequest', uid || 'R1', Object.assign({ role: 'rider' }, d)), wal = () => val('riders/R1/wallet'), near = (a, b, m) => expect(Math.abs(a - b) < 0.001, m + ' ' + a + ' ≠ ' + b);
const rev = (id, action) => call('adminReviewWithdrawal', 'A1', { id, action, note: 'ujian semakan', reference: 'FT12345' }, ADMIN);
(async () => {
  await db.ref().set(null);
  await db.ref().update({ 'riders/R1': { approved: true, wallet: 100, walletReserved: 0 }, 'settings/payments': { withdrawMin: 20 }, 'bankAccounts/R1': { bankCode: 'MBBEMYKL', accountNo: '5123456789', accountName: 'Rider Ujian', status: 'verified', updatedAt: now, verifiedAt: now } });
  await T('Suis MATI: minimum lama RM20, tiada had harian, tiada janji masa', async () => {
    await fails(W({ amount: 10 }), 'invalid-argument', /RM20/); const i = await W({ op: 'info' }); expect(i.harian === false && i.min === 20, JSON.stringify(i));
    const a = await W({ amount: 20 }), b = await W({ amount: 20 }); expect(!a.bayarSebelum, 'janji'); near(await wal(), 60, 'baki'); await rev(a.id, 'reject'); await rev(b.id, 'reject'); near(await wal(), 100, 'pulang');
    expect(!(await val('withdrawHari')), 'kunci ditulis');
  });
  await flag('keluarHarian', true); let id;
  await T('Suis HIDUP: RM10 diterima dengan masa bayaran; bawah RM10 ditolak; info betul', async () => {
    await fails(W({ amount: 9.99 }), 'invalid-argument', /RM10/); const i = await W({ op: 'info' }); expect(i.harian && i.min === 10 && !i.sudah && i.bayarSebelum > Date.now() && i.bayarSebelum < Date.now() + 2 * 864e5, JSON.stringify(i));
    const r = await W({ amount: 10 }); id = r.id; const w = await val('withdrawals/' + id); expect(w.bayarSebelum > Date.now() && w.netSen === 1000, JSON.stringify(w)); near(await wal(), 90, 'baki');
    expect((await W({ op: 'info' })).sudah === true, 'sudah');
  });
  await T('Kali kedua hari sama ditolak; baki tidak berubah', async () => { await fails(W({ amount: 10 }), 'failed-precondition', /sekali sehari/); near(await wal(), 90, 'baki'); });
  await T('Ditolak Admin → baki dipulangkan dan boleh mohon semula; tekan serentak 5 kali → satu sahaja', async () => {
    await rev(id, 'reject'); near(await wal(), 100, 'pulang');
    const s = await Promise.allSettled(Array.from({ length: 5 }, () => W({ amount: 10 }))); const ok = s.filter((x) => x.status === 'fulfilled'); expect(ok.length === 1, 'berjaya ' + ok.length); id = ok[0].value.id; near(await wal(), 90, 'baki');
    const n = Object.values(await val('withdrawals')).filter((x) => x.status === 'requested').length; expect(n === 1, 'rekod ' + n);
  });
  await T('Lulus + dibayar: masih dikira hari ini; hari baharu dibenarkan semula', async () => {
    await rev(id, 'approve'); await rev(id, 'mark-paid'); near(await wal(), 90, 'baki'); await fails(W({ amount: 10 }), 'failed-precondition', /sekali sehari/);
    await db.ref('withdrawHari/rider/R1/day').set('2020-01-01'); await W({ amount: 10 }); near(await wal(), 80, 'baki esok');
  });
  await T('Baki tidak cukup tidak menghabiskan peluang hari itu; tiada log masuk ditolak', async () => {
    await db.ref('withdrawHari').remove(); await fails(W({ amount: 500 }), 'failed-precondition', /Baki/); expect(!(await W({ op: 'info' })).sudah, 'terkunci'); await fails(fn.withdrawRequest.run({ auth: null, data: { op: 'info', role: 'rider' }, rawRequest: { headers: {} } }), 'unauthenticated');
    expect(!JSON.parse(require('fs').readFileSync(__dirname + '/../../database.rules.json', 'utf8')).rules.withdrawHari, 'rules');
  });
  results.forEach((r) => console.log(r.join('  '))); const g = results.filter((r) => r[0] === 'FAIL').length; console.log('JUMLAH KELUAR HARIAN: ' + (results.length - g) + '/' + results.length + ' PASS (emulator sahaja — bukan bukti LIVE)'); process.exit(g ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
