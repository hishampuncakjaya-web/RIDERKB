/* Ujian 📍 Petunjuk Lokasi Rumah — Emulator (demo-*, TIADA produksi). Kod functions/ SEBENAR; Cloudinary = stub tempatan. */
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
const IMG = 'data:image/jpeg;base64,/9j/' + 'A'.repeat(400);
(async () => {
  await T('Suis MATI → enabled:false, tiada data ditulis', async () => {
    const r = await call('petunjuk', 'CustP', { op: 'simpan', nota: 'rumah pagar hijau', lat: 3.1, lng: 101.6 });
    expect(r.enabled === false && (await val('custHint/CustP')) === null, JSON.stringify(r));
  });
  await flag('petunjukLokasi', true);
  await T('Pengesahan: nota pendek & tiada lokasi ditolak; anonim ditolak', async () => {
    await fails(call('petunjuk', 'CustP', { op: 'simpan', nota: 'abc', lat: 3.1, lng: 101.6 }), 'invalid-argument');
    await fails(call('petunjuk', 'CustP', { op: 'simpan', nota: 'rumah pagar hijau' }), 'invalid-argument');
    await fails(call('petunjuk', null, { op: 'saya' }));
  });
  await T('Simpan nota + gambar → URL Cloudinary (bukan Base64) di custHint', async () => {
    const r = await call('petunjuk', 'CustP', { op: 'simpan', nota: '  Rumah pagar  hijau sebelah surau ', lat: 3.1, lng: 101.6, img: IMG });
    const h = await val('custHint/CustP');
    expect(h && h.nota === 'Rumah pagar hijau sebelah surau' && /^https:\/\//.test(h.img) && !/base64/.test(JSON.stringify(h)), JSON.stringify(h));
    expect(r.hint.nota === h.nota, 'pulangan');
    const s = await call('petunjuk', 'CustP', { op: 'saya' }); expect(s.hint && s.hint.img === h.img, 'saya');
  });
  await T('Simpan semula tanpa gambar kekalkan gambar; buangGambar padam', async () => {
    await call('petunjuk', 'CustP', { op: 'simpan', nota: 'Rumah pagar hijau no 12', lat: 3.1, lng: 101.6 });
    expect(/^https/.test((await val('custHint/CustP')).img), 'kekal');
    await call('petunjuk', 'CustP', { op: 'simpan', nota: 'Rumah pagar hijau no 12', lat: 3.1, lng: 101.6, buangGambar: true });
    expect(!(await val('custHint/CustP')).img, 'buang');
    await call('petunjuk', 'CustP', { op: 'simpan', nota: 'Rumah pagar hijau no 12', lat: 3.1, lng: 101.6, img: IMG });
  });
  const ord = (id, o) => db.ref('orders/' + id).set(Object.assign({ customerUid: 'CustP', riderUid: 'RidP', status: 'diterima', drop: { lat: 3.1005, lng: 101.6005, addr: 'x' } }, o));
  await T('Rider job aktif + titik hantar dekat (≤300 m) → nampak nota & gambar', async () => {
    await ord('ordP1', {});
    const r = await call('petunjuk', 'RidP', { op: 'rider', orderId: 'ordP1' });
    expect(r.ada === true && r.nota === 'Rumah pagar hijau no 12' && /^https/.test(r.img), JSON.stringify(r));
    await ord('ordP1', { status: 'diambil' }); expect((await call('petunjuk', 'RidP', { op: 'rider', orderId: 'ordP1' })).ada === true, 'diambil');
  });
  await T('Privasi: rider lain ditolak; pelanggan sendiri ditolak (bukan rider)', async () => {
    await fails(call('petunjuk', 'RidLain', { op: 'rider', orderId: 'ordP1' }), 'permission-denied');
    await fails(call('petunjuk', 'CustP', { op: 'rider', orderId: 'ordP1' }), 'permission-denied');
  });
  await T('Privasi: job belum diterima / selesai / batal → tiada petunjuk', async () => {
    for (const st of ['baru', 'selesai', 'batal']) { await ord('ordP2', { status: st }); const r = await call('petunjuk', 'RidP', { op: 'rider', orderId: 'ordP2' }); expect(r.ada === false && !r.nota && !r.img, st + JSON.stringify(r)); }
  });
  await T('Privasi: hantar ke alamat lain (>300 m, cth hadiah) → tiada petunjuk rumah', async () => {
    await ord('ordP3', { drop: { lat: 3.13, lng: 101.6, addr: 'pejabat' } });
    const r = await call('petunjuk', 'RidP', { op: 'rider', orderId: 'ordP3' }); expect(r.ada === false && !r.nota, JSON.stringify(r));
  });
  await T('Padam → rider tidak lagi nampak; rules: klien tidak boleh baca custHint', async () => {
    await call('petunjuk', 'CustP', { op: 'padam' }); expect((await val('custHint/CustP')) === null, 'padam');
    const r = await call('petunjuk', 'RidP', { op: 'rider', orderId: 'ordP1' }); expect(r.ada === false, 'rider');
    const rules = JSON.parse(require('fs').readFileSync(__dirname + '/../../rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8'));
    expect(rules.rules['.read'] === false && !rules.rules.custHint, 'rules root tertutup & tiada laluan custHint klien');
  });
  results.forEach((r) => console.log(r[0].padEnd(5), r[1], r[2] ? '\n      ' + r[2] : ''));
  console.log(`JUMLAH PETUNJUK LOKASI: ${results.filter((r) => r[0] === 'PASS').length}/${results.length} PASS`);
  process.exit(results.every((r) => r[0] === 'PASS') ? 0 : 1);
})();
