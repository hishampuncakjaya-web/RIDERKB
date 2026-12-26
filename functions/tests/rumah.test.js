/* Ujian 🏠 Profil Rumah — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR.
   Jalankan: firebase emulators:exec --only auth,database --project demo-myriderku "node functions/tests/rumah.test.js" */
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
const now = Date.now();
const IMG = 'data:image/jpeg;base64,' + Buffer.from('gambar-ujian-' + 'x'.repeat(200)).toString('base64');
const order = (id, q, cust) => ({ vendorUid: 'V1', orderId: id, delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: 'online', items: { i0: { id: 'm1', q } } } });
const cust = { phone: '60123456789', profileComplete: true, name: 'Pelanggan Ujian', address: 'Jalan 1', status: 'active', createdAt: now };
const MYT = 8 * 3600e3;
(async () => {
  await db.ref().set(null);
  await db.ref().update({ 'customers/C1': cust, 'customers/C2': cust, 'vendors/VNDR01': { approved: true }, 'vshops/VNDR01': { name: 'Kedai', open: true }, 'vmenu/VNDR01': { m1: { n: 'Nasi', p: 8, on: true } } });
  const H = (uid, op, d, tok) => call('rumah', uid, Object.assign({ op }, d || {}), tok);
  await T('Suis MATI: get → enabled:false; set ditolak', async () => {
    const g = await H('C1', 'get'); expect(g.enabled === false, JSON.stringify(g));
    await fails(H('C1', 'set', { pedas: 2 }), 'failed-precondition');
  });
  await T('Tetamu tidak boleh simpan; tanpa log masuk ditolak', async () => {
    await flag('profilRumah', true);
    await fails(H('C1', 'set', { pedas: 2 }, ANON), 'permission-denied');
    await fails(call('rumah', null, { op: 'get' }), 'unauthenticated');
  });
  await T('Simpan: input dibersihkan, alahan tidak dikenali dibuang, ringkasan ≤150 aksara', async () => {
    const r = await H('C1', 'set', { pedas: 3, alahan: ['kacang', 'udang', 'racun', 'kacang'], lain: 'Bijan [HANTAR] #U=9', nota: 'Tak nak sayur, sudu plastik' + 'x'.repeat(200) });
    const x = await val('rumah/C1');
    expect(x.pedas === 3 && JSON.stringify(x.alahan) === '["kacang","udang"]' && !/[\[\]#]/.test(x.lain) && x.nota.length <= 80, JSON.stringify(x));
    expect(r.line.startsWith('🌶️ Pedas sederhana · ⚠️ Alahan: Kacang, Udang, Bijan') && r.line.length <= 150 && !/[\[\]#]/.test(r.line), r.line);
  });
  await T('get memulangkan profil & senarai pilihan; pengguna lain tidak nampak', async () => {
    const g = await H('C1', 'get'); expect(g.enabled && g.profile.pedas === 3 && g.profile.auto === true && g.pedasList.length === 5 && g.alahanList.laut, JSON.stringify(g));
    const o = await H('C2', 'get'); expect(o.profile === null && o.line === '', JSON.stringify(o));
  });
  await T('Tahap pedas tidak sah ditolak; profil kosong = dipadam', async () => {
    await fails(H('C1', 'set', { pedas: 9 }), 'invalid-argument');
    await H('C2', 'set', { pedas: 1 }); expect(!!(await val('rumah/C2')), 'C2');
    await H('C2', 'set', { pedas: 0, alahan: [], lain: '', nota: '' }); expect(!(await val('rumah/C2')), 'tidak dipadam');
  });
  await T('Nota Profil Rumah dalam pesanan sampai ke kedai sebagai catatan (harga tidak berubah)', async () => {
    await unlock(); const g = await H('C1', 'get');
    await call('createMarketplaceOrder', 'C1', { vendorUid: 'VNDR01', orderId: 'rmOrder001', delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: 'online', total: 9, notes: '[AMBIL SENDIRI] ' + g.line, items: { i0: { id: 'm1', q: 1 } } } });
    const o = await val('vorders/VNDR01/rmOrder001'); expect(o.total === 9 && o.notes.includes('Pedas sederhana') && o.notes.includes('Kacang'), JSON.stringify([o.total, o.notes]));
  });
  await T('Suis cadanganKonteks wujud (lalai MATI)', async () => {
    const f = await call('featureFlags', 'C1', {}); expect(f.flags.cadanganKonteks === false && f.flags.profilRumah === true, JSON.stringify(f.flags));
  });
  await T('Rules: rumah/ tidak dibuka kepada klien', async () => {
    const rules = JSON.parse(require('fs').readFileSync(__dirname + '/../../rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8')).rules;
    expect(!rules.rumah, 'rules membuka rumah');
  });
  await flag('profilRumah', false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH PROFIL RUMAH: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
