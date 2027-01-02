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
  const C = 'cusM01', R = 'ridM01', V = 'venM01', V2 = 'venM02', now = Date.now();
  const t = new Date(now + 8 * 3600e3).toISOString().slice(0, 10), day = Math.floor(Date.parse(t) / 864e5);
  await db.ref().update({ ['customers/' + C]: { name: 'Cik Siti' }, ['riders/' + R]: { name: 'Rider A', approved: true }, ['vendors/' + V]: { approved: true }, ['vendors/' + V2]: { approved: true }, ['vshops/' + V]: { name: 'Kedai M' } });
  await flag('checkinGame', true);
  await T('misi mati bila suis misiHarian off', async () => { const r = await call('mainan', C, { op: 'misi' }); expect(r.misiOn === false, JSON.stringify(r)); });
  await flag('misiHarian', true);
  await T('pelanggan: 3 misi, ci & main belum siap', async () => { const r = await call('mainan', C, { op: 'misi' }); expect(r.misi.length === 3 && r.misi[0].k === 'ci' && !r.misi[0].siap, JSON.stringify(r)); });
  await T('tuntut sebelum siap ditolak', async () => { await fails(call('mainan', C, { op: 'tuntut', k: 'ci' }), 'failed-precondition'); });
  await T('check-in → tuntut +100 mata liga, sekali sahaja', async () => { await call('mainan', C, { op: 'checkin' }); const r = await call('mainan', C, { op: 'tuntut', k: 'ci' }); expect(r.mata === 100 && r.jumlah === 1, JSON.stringify(r));
    await fails(call('mainan', C, { op: 'tuntut', k: 'ci' }), 'already-exists'); const st = await call('mainan', C, { op: 'status' }); expect(st.mingguIni === 100, 'liga ' + st.mingguIni); });
  await T('misi bukan hari ini ditolak', async () => { await fails(call('mainan', C, { op: 'tuntut', k: 'hantar3' }), 'invalid-argument'); });
  await T('misi pesanan disahkan dari pesanan selesai sebenar', async () => {
    const third = ['pesan', 'baru', 'ulas'][day % 3];
    await db.ref('orders/ordM001').set({ customerUid: C, status: 'selesai', t: { selesai: now }, riderUid: R }); await db.ref('mkIndex/ordM001').set({ vendorUid: V });
    if (third === 'ulas') await db.ref('social/reviewed/ordM001').set({ by: C, at: now });
    const r = await call('mainan', C, { op: 'misi' }); expect(r.misi[2].k === third && r.misi[2].siap, JSON.stringify(r.misi)); await call('mainan', C, { op: 'tuntut', k: third }); });
  await T('rider: misi hantar3 perlu 3 penghantaran hari ini', async () => { await call('mainan', R, { op: 'checkin' }); let r = await call('mainan', R, { op: 'misi' }); expect(r.misi[2].k === 'hantar3' && !r.misi[2].siap, JSON.stringify(r.misi));
    await db.ref().update({ 'orders/ordM002': { riderUid: R, status: 'selesai', t: { selesai: now } }, 'orders/ordM003': { riderUid: R, status: 'selesai', t: { selesai: now } } });
    r = await call('mainan', R, { op: 'misi' }); expect(r.misi[2].siap, 'siap'); });
  await T('vendor: misi siap3/poster', async () => { const r = await call('mainan', V, { op: 'misi' }); const k = r.misi[2].k; expect(k === (day % 2 ? 'siap3' : 'poster'), k); if (k === 'poster') { await call('mainan', V, { op: 'poster' }); expect((await call('mainan', V, { op: 'misi' })).misi[2].siap, 'p'); } });
  // Masa Sedia
  const mk = (v, n, mins) => { const up = {}; for (let i = 0; i < n; i++) up['vorders/' + v + '/o' + i + 'xx'] = { status: 'selesai', t: { diterima: now - 3600e3 + i * 1000, siap: now - 3600e3 + i * 1000 + mins * 60e3 } }; return db.ref().update(up); };
  await T('masaSedia mati bila suis off', async () => { expect((await call('masaSedia', V)).enabled === false, 'x'); });
  await flag('masaSedia', true);
  await T('kurang 5 sampel → belum cukup', async () => { await mk(V, 3, 20); const r = await call('masaSedia', V); expect(r.cukup === false && r.sampel === 3, JSON.stringify(r)); });
  await T('median + banding platform + prepMin awam', async () => { await mk(V, 8, 20); await mk(V2, 8, 10); await mk('venM03', 6, 12); await db.ref('prepGlobal').remove();
    const r = await call('masaSedia', V); expect(r.minit === 20 && r.platform === 12 && r.tips.length === 3, JSON.stringify(r)); expect((await val('vshops/' + V + '/prepMin')) === 20, 'prepMin'); });
  await T('bukan vendor ditolak', async () => { await fails(call('masaSedia', C), 'permission-denied'); });
  results.forEach((r) => console.log(r.join(' :: '))); const f = results.filter((r) => r[0] !== 'PASS').length; console.log(f ? f + ' FAIL' : 'SEMUA ' + results.length + ' PASS'); process.exit(f ? 1 : 0);
})();
