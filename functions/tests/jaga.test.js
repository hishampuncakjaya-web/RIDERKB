/* Ujian 🔧 Jaga Motor · 💬 Jawapan Pantas · 🌱 Tanpa Plastik — Emulator (demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
  const R = 'ridJ01', V = 'venJ01', C = 'cusJ01', now = Date.now();
  const up = { ['riders/' + R]: { approved: true }, ['vendors/' + V]: { approved: true }, ['customers/' + C]: { name: 'P' } };
  up['orders/oJ0001'] = { riderUid: R, status: 'selesai', km: 2.5, customerUid: C, tp: true, createdAt: now };
  up['orders/oJ0002'] = { riderUid: R, status: 'selesai', notes: '[HANTAR] [#U=6.00;K=4;S=0.00] x', customerUid: C, createdAt: now };
  up['orders/oJ0003'] = { riderUid: R, status: 'batal', km: 50, createdAt: now };
  up['orders/oJ0004'] = { riderUid: 'lain', status: 'selesai', km: 9, customerUid: C, tp: true, createdAt: now };
  up['orders/oJ0005'] = { status: 'baru', customerUid: C, tp: true, createdAt: now };
  await db.ref().update(up);
  // 🔧
  await T('motor: suis mati', async () => { expect((await call('jagaMotor', R, { op: 'status' })).enabled === false, 'x'); });
  await flag('jagaMotor', true);
  await T('motor: bukan rider ditolak', async () => { await fails(call('jagaMotor', C, { op: 'status' }), 'permission-denied'); });
  await T('motor: km = pesanan selesai Rider sendiri sahaja (km + K= nota), batal tidak dikira', async () => { const r = await call('jagaMotor', R, { op: 'status' }); expect(r.km === 6.5 && r.pesanan === 2 && !r.adaRekod, JSON.stringify(r)); });
  await T('motor: rekod servis → sejak 0; selang ditukar; jenis/selang tidak sah ditolak', async () => {
    await fails(call('jagaMotor', R, { op: 'servis', jenis: 'roket' }), 'invalid-argument'); await fails(call('jagaMotor', R, { op: 'selang', selang: 7 }), 'invalid-argument');
    let r = await call('jagaMotor', R, { op: 'servis', jenis: 'minyak' }); expect(r.adaRekod && r.sejak === 0 && r.log.length === 1, JSON.stringify(r));
    await db.ref('orders/oJ0006').set({ riderUid: R, status: 'selesai', km: 10, createdAt: now });
    r = await call('jagaMotor', R, { op: 'selang', selang: 1000 }); expect(r.selang === 1000 && r.sejak === 10 && r.baki === 990 && !r.perlu, JSON.stringify(r));
    r = await call('jagaMotor', R, { op: 'servis', jenis: 'tayar' }); expect(r.sejak === 10 && r.log.length === 2, 'tayar tidak reset'); });
  // 💬
  await flag('jawapanKedai', true);
  await T('jawapan: bukan vendor tidak boleh simpan; pautan/telefon ditolak', async () => { await fails(call('jawapanKedai', C, { op: 'simpan', senarai: [] }), 'permission-denied'); await fails(call('jawapanKedai', V, { op: 'simpan', senarai: [{ q: 'Halal?', a: 'WhatsApp 0123456789' }] }), 'invalid-argument'); });
  await T('jawapan: simpan (maks 8, kosong dibuang) + awam boleh lihat', async () => {
    const L = [{ q: 'Halal?', a: 'Ya, halal JAKIM' }, { q: '', a: 'x' }].concat(Array.from({ length: 10 }, (_, i) => ({ q: 'Soalan ' + i, a: 'Jawapan' })));
    const r = await call('jawapanKedai', V, { op: 'simpan', senarai: L }); expect(r.senarai.length === 7 && r.senarai[0].q === 'Halal?', r.senarai.length);
    const p = await call('jawapanKedai', 'anonJ1', { op: 'lihat', v: V }, ANON); expect(p.senarai.length === 7 && p.senarai[0].a === 'Ya, halal JAKIM', 'awam'); });
  // 🌱
  await flag('tanpaPlastik', true);
  await T('plastik: hanya pesanan SELESAI bertanda tp dikira; lencana Hijau pada 5', async () => {
    let r = await call('tanpaPlastik', C); expect(r.n === 2 && !r.hijau && r.perlu === 3, JSON.stringify(r));
    for (let i = 0; i < 3; i++) await db.ref('orders/oJp' + i + 'xx').set({ customerUid: C, status: 'selesai', tp: true, createdAt: now });
    r = await call('tanpaPlastik', C); expect(r.n === 5 && r.hijau, JSON.stringify(r)); });
  await T('plastik: marketplace hanya simpan tp bila suis hidup (tiada perubahan harga)', async () => {
    const s = require('fs').readFileSync(__dirname + '/../marketplace.js', 'utf8'); expect(/if \(d\.tp === true && deps\.feat && await deps\.feat\.isOn\('tanpaPlastik'\)\) od\.tp = true;/.test(s), 'kod'); });
  results.forEach((r) => console.log(r.join(' :: '))); const f = results.filter((r) => r[0] !== 'PASS').length; console.log(f ? f + ' FAIL' : 'SEMUA ' + results.length + ' PASS'); process.exit(f ? 1 : 0);
})();
