/* Ujian 🛵 Rider Standby Kawasan + 🛵 Raja Jemput Rider — Emulator (demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
(async () => {
  const V = 'venA01', R = 'ridA01', R2 = 'ridB01';
  await db.ref().update({ ['vendors/' + V]: { approved: true, name: 'K' }, ['vendors/venB01']: { approved: true },
    ['vorders/' + V + '/ord001']: { status: 'selesai', riderUid: R, riderStatus: 'selesai', delivery: true },
    ['vorders/' + V + '/ord002']: { status: 'diterima', riderUid: R, riderStatus: 'diterima', delivery: true },
    ['vorders/' + V + '/ord003']: { status: 'selesai', riderUid: R, riderStatus: 'diambil', delivery: true } });
  for (let i = 0; i < 9; i++) await db.ref('vorders/' + V + '/s' + i).set({ status: 'selesai' });
  await db.ref('vorders/' + V + '/b1').set({ status: 'batal' });
  await T('suis mati → enabled false', async () => { expect((await call('pencapaian', V)).enabled === false, 'p'); expect((await call('nilaiRider', V, { op: 'sebab' })).enabled === false, 'n'); });
  await flag('lencanaKedai', true); await flag('nilaiRiderVendor', true);
  await T('pencapaian kira pesanan selesai sebenar sahaja (11), lencana 10', async () => { const r = await call('pencapaian', V); expect(r.n === 11 && r.terkini === 10 && r.next === 50 && r.baki === 39, JSON.stringify(r)); });
  await T('bukan vendor ditolak', async () => { await fails(call('pencapaian', 'xyz123'), 'permission-denied'); });
  await T('nilai sebelum rider ambil ditolak', async () => { await fails(call('nilaiRider', V, { op: 'nilai', orderId: 'ord002', v: 1, sebab: 'cepat' }), 'failed-precondition'); });
  await T('vendor lain tidak boleh nilai pesanan bukan miliknya', async () => { await fails(call('nilaiRider', 'venB01', { op: 'nilai', orderId: 'ord001', v: 1, sebab: 'cepat' }), 'not-found'); });
  await T('sebab tidak padan arah ditolak', async () => { await fails(call('nilaiRider', V, { op: 'nilai', orderId: 'ord001', v: 1, sebab: 'lambat' }), 'invalid-argument'); });
  await T('nilai 👍 berjaya + sekali sahaja', async () => { await call('nilaiRider', V, { op: 'nilai', orderId: 'ord001', v: 1, sebab: 'cepat', nota: 'bagus' });
    await fails(call('nilaiRider', V, { op: 'nilai', orderId: 'ord001', v: -1, sebab: 'lambat' }), 'already-exists'); expect((await val('vorders/' + V + '/ord001/vrNilai')) === 1, 'tanda'); });
  await T('nilai 👎 pesanan diambil', async () => { await call('nilaiRider', V, { op: 'nilai', orderId: 'ord003', v: -1, sebab: 'lambat' }); });
  await T('rider nampak ringkasan sahaja (tiada nota/vendor)', async () => { const r = await call('nilaiRider', R, { op: 'saya' }); expect(r.naik === 1 && r.turun === 1 && r.puji.length === 1 && !JSON.stringify(r).includes('bagus') && !JSON.stringify(r).includes(V), JSON.stringify(r)); });
  await T('admin sahaja lihat senarai', async () => { await fails(call('nilaiRider', R, { op: 'admin', riderUid: R }), 'permission-denied'); const r = await call('nilaiRider', 'A1', { op: 'admin', riderUid: R }, ADMIN); expect(r.list.length === 2 && r.list.some((e) => e.nota === 'bagus'), JSON.stringify(r)); });
  await T('rider lain tiada data', async () => { const r = await call('nilaiRider', R2, { op: 'saya' }); expect(r.naik === 0, 'x'); });
  results.forEach((r) => console.log(r.join(' :: '))); const f = results.filter((r) => r[0] !== 'PASS').length; console.log(f ? f + ' FAIL' : 'SEMUA ' + results.length + ' PASS'); process.exit(f ? 1 : 0);
})();
