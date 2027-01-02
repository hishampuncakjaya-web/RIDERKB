/* Ujian 🎓 Akademi Vendor · 📊 Penanda Aras · 🛟 Selamat Pulang — Emulator (demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
  const V = 'venM01', R = 'ridM01', C = 'cusM01', now = Date.now();
  const up = { ['vendors/' + V]: { approved: true }, ['riders/' + R]: { approved: true, name: 'Rider Malam' }, ['customers/' + C]: { name: 'P' }, ['vshops/' + V]: { name: 'Kedai Saya', lat: 3.10, lng: 101.60 } };
  for (let i = 1; i <= 6; i++) { up['vshops/vx' + i + 'aa'] = { name: 'Rahsia' + i, lat: 3.10 + i * 0.01, lng: 101.60 }; up['skorKedai/vx' + i + 'aa'] = { n: 20, s: 80, p: { terima: 90, tepat: 80, nilai: 4.5, pantasMin: 4 } }; }
  up['vshops/vfaraa'] = { lat: 5.5, lng: 100.3 }; up['skorKedai/vfaraa'] = { n: 9, p: { terima: 10, tepat: 10, nilai: 1, pantasMin: 60 } };
  await db.ref().update(up);
  const M = require('../vmaju')._ || null;
  // 🎓 Akademi
  await T('akademi: suis mati', async () => { expect((await call('akademiVendor', V, { op: 'status' })).enabled === false, 'x'); });
  await flag('akademiVendor', true);
  await T('akademi: bukan vendor ditolak; kunci jawapan tidak dihantar', async () => { await fails(call('akademiVendor', C, { op: 'status' }), 'permission-denied'); const r = await call('akademiVendor', V, { op: 'status' }); expect(r.modul.length === 5 && !JSON.stringify(r).includes('"a":'), 'kunci bocor'); });
  const KEY = { foto: [1, 0], bungkus: [1, 1], masa: [1, 1], ulasan: [1, 0], bersih: [1, 1] };
  await T('akademi: jawapan salah → tanda salah, tiada kemajuan', async () => { const r = await call('akademiVendor', V, { op: 'jawab', id: 'foto', j: [0, 0] }); expect(r.betul === false && r.salah.join() === '0' && !r.modul[0].siap, JSON.stringify(r.salah)); });
  await T('akademi: semua modul lulus → Kedai Terlatih (awam melalui op kedai)', async () => {
    expect((await call('akademiVendor', 'anonA1', { op: 'kedai', v: V }, ANON)).terlatih === false, 'awal');
    for (const id of Object.keys(KEY)) { const r = await call('akademiVendor', V, { op: 'jawab', id, j: KEY[id] }); expect(r.betul, id); }
    const s = await call('akademiVendor', V, { op: 'status' }); expect(s.lulus && s.modul.every((m) => m.siap), 'lulus');
    expect((await call('akademiVendor', 'anonA1', { op: 'kedai', v: V }, ANON)).terlatih === true, 'awam'); });
  // 📊 Penanda Aras
  await flag('penandaAras', true);
  await T('aras: belum ada skor → belum cukup (tiada angka rekaan)', async () => { const r = await call('penandaAras', V); expect(r.cukup === false, JSON.stringify(r)); });
  await T('aras: banding purata 6 kedai 15 km, kedai jauh dikecualikan, tiada nama kedai lain', async () => {
    await db.ref('skorKedai/' + V).set({ n: 12, s: 70, p: { terima: 95, tepat: 70, nilai: 4.8, pantasMin: 6 } });
    const r = await call('penandaAras', V); const m = Object.fromEntries(r.metrik.map((x) => [x.k, x]));
    expect(r.cukup && r.skop === 'kawasan' && r.n === 6 && m.terima.purata === 90 && m.terima.lebihBaik === true && m.tepat.lebihBaik === false && m.pantasMin.lebihBaik === false && m.nilai.purata === 4.5, JSON.stringify(r));
    expect(!/Rahsia|vx1|vfar/.test(JSON.stringify(r)), 'bocor'); });
  await T('aras: bukan vendor ditolak', async () => { await fails(call('penandaAras', C), 'permission-denied'); });
  // 🛟 Selamat Pulang
  await flag('selamatPulang', true);
  await T('selamat: bukan rider ditolak; minit/kenalan tidak sah ditolak', async () => { await fails(call('selamatPulang', C, { op: 'status' }), 'permission-denied'); await fails(call('selamatPulang', R, { op: 'mula', min: 7 }), 'invalid-argument'); await fails(call('selamatPulang', R, { op: 'mula', min: 30, kenalan: '12' }), 'invalid-argument'); });
  await T('selamat: mula → lewat muncul dalam Admin Pro Perlu Tindakan; sampai → hilang', async () => {
    const r = await call('selamatPulang', R, { op: 'mula', min: 15, kenalan: '0123456789' }); expect(r.aktif && r.hingga > now, 'mula');
    const vm = require('../vmaju')(db, () => 'x', { feat: { isOn: async () => true } });
    expect((await vm.lewat(Date.now())).length === 0, 'belum lewat');
    const L = await vm.lewat(Date.now() + 31 * 60e3); expect(L.length === 1 && L[0].id === R && /kenalan kecemasan 0123456789/.test(L[0].text), JSON.stringify(L));
    expect((await call('selamatPulang', R, { op: 'status' })).aktif === true, 'status');
    await call('selamatPulang', R, { op: 'sampai' }); expect((await vm.lewat(Date.now() + 31 * 60e3)).length === 0, 'sampai'); expect((await val('selamat/' + R)) === null, 'padam'); });
  results.forEach((r) => console.log(r.join(' :: '))); const f = results.filter((r) => r[0] !== 'PASS').length; console.log(f ? f + ' FAIL' : 'SEMUA ' + results.length + ' PASS'); process.exit(f ? 1 : 0);
})();
