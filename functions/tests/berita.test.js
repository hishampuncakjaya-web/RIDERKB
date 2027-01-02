/* Ujian 📰 Berita Kawasan — Emulator (demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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

const B = (uid, d, tok) => call('berita', uid, d, tok);
const relock = () => db.ref('berita/lock').remove();
(async () => {
  await db.ref().set(null);
  await db.ref().update({ 'vendors/V1': { approved: true, shop: 'Kedai Kek' }, 'vshops/V1': { name: 'Kedai Kek', open: false, lat: 6.12, lng: 102.23 },
    'vmenu/V1': { m1: { n: 'Kek Batik', p: 20, on: true } }, 'vendors/VX': { approved: false }, 'vshops/VX': { name: 'Kedai Belum Lulus', open: true } });
  await T('Suis MATI: tiada berita', async () => { const r = await B(null, { op: 'list' }); expect(r.enabled === false && r.items.length === 0, JSON.stringify(r)); });
  await flag('beritaKawasan', true);
  await T('Imbasan pertama hanya mengingati (tiada banjir data lama)', async () => { const r = await B(null, { op: 'list' }); expect(r.items.length === 0, JSON.stringify(r.items)); });
  await T('Perubahan sebenar → berita: kedai dibuka, menu baharu (harga pelanggan), promosi, kedai baharu; kedai belum lulus diabaikan', async () => {
    await db.ref().update({ 'vshops/V1/open': true, 'vmenu/V1/m2': { n: 'Kek Lapis', p: 15, on: true }, 'vmenu/V1/m1/pp': 18,
      'vendors/V2': { approved: true }, 'vshops/V2': { name: 'Nasi Kerabu Mek', cat: 'Makanan', open: false, lat: 6.13, lng: 102.24 }, 'vmenu/VX/z': { n: 'Rahsia', p: 5 } });
    await relock(); const r = await B(null, { op: 'list' }); const t = r.items.map((x) => x.text).join(' | ');
    expect(/Kedai Kek sudah dibuka/.test(t), t); expect(/Kek Lapis · RM16\.50/.test(t), 'menu+harga ' + t);
    expect(/Kek Batik kini RM19\.80 \(dahulu RM22\.00\)/.test(t), 'promo ' + t); expect(/Nasi Kerabu Mek kini menyertai/.test(t), 'kedai ' + t);
    expect(!/Rahsia|Belum Lulus/.test(t), 'bocor ' + t);
  });
  await T('Tiada pendua: imbasan semula tanpa perubahan tidak menambah berita; kunci 5 minit dihormati', async () => {
    const a = (await B(null, { op: 'list' })).items.length; await relock(); const b = (await B(null, { op: 'list' })).items.length; expect(a === b && a === 4, a + '/' + b);
  });
  await T('Flash Sale aktif & hebahan rasmi Customer muncul; hebahan Rider tidak', async () => {
    const e = Date.now() + 3600e3;
    await db.ref().update({ 'flashIdx/V1_m2': { v: 'V1', item: 'm2', id: 'fsUji1', p: 10, base: 15, n: 'Kek Lapis', shop: 'Kedai Kek', end: e, qty: 5, at: Date.now() },
      'hebahan/msgs/h1': { title: 'Cuti Umum', body: 'Penghantaran dibuka seperti biasa', aud: 'customer', active: true, at: Date.now() },
      'hebahan/msgs/h2': { title: 'Taklimat Rider', body: 'Rahsia rider sahaja', aud: 'rider', active: true, at: Date.now() } });
    const t = (await B(null, { op: 'list' })).items.map((x) => x.text).join(' | ');
    expect(/Flash Sale: Kek Lapis kini RM11\.00 \(-33%\)/.test(t), t); expect(/Cuti Umum/.test(t) && !/Taklimat Rider/.test(t), t);
  });
  await T('Tapis lokasi: kedai >25 km tidak dipaparkan, hebahan kekal', async () => {
    const t = (await B(null, { op: 'list', lat: 3.14, lng: 101.69 })).items.map((x) => x.text).join(' | ');
    expect(!/Kedai Kek|Nasi Kerabu/.test(t) && /Cuti Umum/.test(t), t);
  });
  await T('Suka: akaun sebenar sahaja, sekali setiap pengguna, boleh batal', async () => {
    const id = (await B(null, { op: 'list' })).items.find((x) => x.t === 'menu').id;
    await fails(B('C1', { op: 'suka', id }, ANON), 'failed-precondition', /Log masuk/);
    expect((await B('C1', { op: 'suka', id })).likes === 1, 'suka1'); expect((await B('C1', { op: 'suka', id })).likes === 1, 'berganda');
    expect((await B('C2', { op: 'suka', id })).likes === 2, 'suka2');
    const it = (await B('C1', { op: 'list' })).items.find((x) => x.id === id); expect(it.liked && it.likes === 2, JSON.stringify(it));
    expect((await B('C1', { op: 'suka', id, on: false })).likes === 1, 'batal');
  });
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log('\nJUMLAH BERITA KAWASAN: ' + pass + '/' + results.length + ' PASS (emulator sahaja — bukan bukti LIVE)');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
