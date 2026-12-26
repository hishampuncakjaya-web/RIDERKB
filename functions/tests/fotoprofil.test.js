/* Ujian 🏆 Waktu Solat — Emulator (demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const IMG = 'data:image/jpeg;base64,' + Buffer.from('fotoujian' + 'x'.repeat(200)).toString('base64');
(async () => {
  await db.ref().set(null);
  await db.ref().update({ 'riders/RIDER0001': { approved: true, name: 'Ali', wallet: 10 }, 'riders/RIDER0002': { approved: true, name: 'Abu' },
    'vendors/VEND00001': { approved: true, shop: 'Kedai A' }, 'vshops/VEND00001': { name: 'Kedai A', lat: 6, lng: 102 },
    'orders/O1': { customerUid: 'CUST0001', riderUid: 'RIDER0001', status: 'diterima' }, 'orders/O2': { customerUid: 'CUST0002', status: 'baru' } });
  await T('Suis MATI → hantar ditolak; lihat enabled:false', async () => {
    await fails(call('fotoProfil', 'RIDER0001', { op: 'hantar', image: IMG }), 'failed-precondition');
    const r = await call('fotoProfil', 'CUST0001', { op: 'lihat', orderId: 'O1' }); expect(r.enabled === false, JSON.stringify(r));
  });
  await flag('fotoProfil', true);
  await T('Rider hantar → menunggu; pelanggan BELUM nampak foto (belum lulus)', async () => {
    const r = await call('fotoProfil', 'RIDER0001', { op: 'hantar', image: IMG }); expect(r.status === 'menunggu' && CLD.isCld(r.url), JSON.stringify(r));
    const l = await call('fotoProfil', 'CUST0001', { op: 'lihat', orderId: 'O1' }); expect(l.enabled && l.foto === null, JSON.stringify(l));
    expect(!(await val('riders/RIDER0001/foto')), 'belum disalin');
  });
  await T('Bukan Admin tidak boleh luluskan; pelanggan lain tidak boleh lihat', async () => {
    await fails(call('fotoProfil', 'RIDER0001', { op: 'putus', uid: 'RIDER0001', lulus: true }), 'permission-denied');
    await fails(call('fotoProfil', 'CUST0002', { op: 'lihat', orderId: 'O1' }), 'permission-denied');
  });
  await T('Admin senarai + lulus → pelanggan pesanan nampak foto; riders/foto disalin; wallet kekal', async () => {
    const s = await call('fotoProfil', 'A1', { op: 'senarai' }, ADMIN); expect(s.jumlah === 1 && s.senarai[0].uid === 'RIDER0001', JSON.stringify(s));
    await call('fotoProfil', 'A1', { op: 'putus', uid: 'RIDER0001', lulus: true }, ADMIN);
    const l = await call('fotoProfil', 'CUST0001', { op: 'lihat', orderId: 'O1' }); expect(l.foto && CLD.isCld(l.foto.url), JSON.stringify(l));
    const r = await val('riders/RIDER0001'); expect(r.foto === l.foto.url && r.wallet === 10, JSON.stringify(r));
  });
  await T('Foto baharu menunggu → foto lulus lama kekal dipapar; tolak → padam dari Cloudinary + sebab', async () => {
    const old = (await val('fotoProfil/RIDER0001')).okUrl;
    await call('fotoProfil', 'RIDER0001', { op: 'hantar', image: IMG.replace('fotoujian', 'fotobaru') });
    let l = await call('fotoProfil', 'CUST0001', { op: 'lihat', orderId: 'O1' }); expect(l.foto.url === old, 'lama kekal');
    const pid = (await val('fotoProfil/RIDER0001')).publicId;
    await call('fotoProfil', 'A1', { op: 'putus', uid: 'RIDER0001', lulus: false, sebab: 'Wajah kabur' }, ADMIN);
    const f = await val('fotoProfil/RIDER0001'); expect(f.status === 'ditolak' && f.sebab === 'Wajah kabur' && f.okUrl === old && ST.destroyed.includes(pid), JSON.stringify(f));
    const st = await call('fotoProfil', 'RIDER0001', { op: 'status' }); expect(st.foto.status === 'ditolak' && st.foto.ok.url === old, JSON.stringify(st));
  });
  await T('Vendor logo → terus dipapar di vshops/logo; Admin buang → dipadam', async () => {
    const r = await call('fotoProfil', 'VEND00001', { op: 'hantar', role: 'vendor', image: IMG }); expect(r.status === 'lulus', JSON.stringify(r));
    expect((await val('vshops/VEND00001/logo')) === r.url, 'logo');
    await call('fotoProfil', 'A1', { op: 'buang', uid: 'VEND00001' }, ADMIN); expect(!(await val('vshops/VEND00001/logo')) && !(await val('fotoProfil/VEND00001')), 'dibuang');
  });
  await T('Bukan Rider tidak boleh hantar sebagai Rider; gambar tidak sah ditolak; tiada Base64 dalam RTDB', async () => {
    await fails(call('fotoProfil', 'CUST0001', { op: 'hantar', image: IMG }), 'permission-denied');
    await fails(call('fotoProfil', 'RIDER0002', { op: 'hantar', image: 'data:text/html;base64,AAAA' }), 'invalid-argument');
    expect(!JSON.stringify(await val('fotoProfil')).includes('base64'), 'tiada base64');
  });
  for (const r of results) console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : ''));
  const p = results.filter((r) => r[0] === 'PASS').length; console.log(`${p}/${results.length}`); process.exit(p === results.length ? 0 : 1);
})();
