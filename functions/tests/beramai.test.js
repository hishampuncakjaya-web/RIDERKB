/* Ujian 👥 Beli Beramai-ramai — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const cust = { phone: '60123456789', profileComplete: true, name: 'Pelanggan Ujian', address: 'Jalan 1', status: 'active', createdAt: now };
const B = (uid, d, tok) => call('beramai', uid, d, tok);
const ord = (id, items, extra) => Object.assign({ vendorUid: 'V1', orderId: id, delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: 'online', items: items || { i0: { id: 'm1', q: 1 } }, notes: '[AMBIL SENDIRI] ' } }, extra || {});
const mk = async (uid, o) => { await unlock(); return call('createMarketplaceOrder', uid, o); };
(async () => {
  await db.ref().set(null);
  const up = { 'vendors/V1': { approved: true, wallet: 100, shop: 'Kedai Kek' }, 'vshops/V1': { name: 'Kedai Kek', open: true, lat: 6.12, lng: 102.23 },
    'vmenu/V1': { m1: { n: 'Kek Batik', p: 20, on: true }, m2: { n: 'Air', p: 2, on: true } }, 'vendors/V2': { approved: false } };
  for (const c of ['C1', 'C2', 'C3', 'C4']) up['customers/' + c] = cust;
  await db.ref().update(up);
  await T('Suis MATI: ditolak', async () => { await fails(B('V1', { op: 'buka', item: 'm1', pct: 20, target: 3, jam: 24 }), 'failed-precondition', /belum dibuka/); });
  await flag('beliBeramai', true);
  let id;
  await T('Vendor buka: had disemak; bukan Vendor lulus ditolak; satu tawaran aktif setiap item', async () => {
    await fails(B('V1', { op: 'buka', item: 'm1', pct: 70, target: 3, jam: 24 }), 'invalid-argument', /5%/);
    await fails(B('V1', { op: 'buka', item: 'm1', pct: 20, target: 2, jam: 24 }), 'invalid-argument', /3–100/);
    await fails(B('V2', { op: 'buka', item: 'm1', pct: 20, target: 3, jam: 24 }), 'failed-precondition');
    const r = await B('V1', { op: 'buka', item: 'm1', pct: 20, target: 3, jam: 24, maxQ: 2 }); id = r.id;
    expect(r.hargaB === 16 && r.harga === 20 && r.status === 'buka' && r.baki === 3, JSON.stringify(r));
    await fails(B('V1', { op: 'buka', item: 'm1', pct: 10, target: 3, jam: 24 }), 'failed-precondition', /aktif/);
  });
  await T('Sebelum capai: harga beramai ditolak; Vendor & tetamu tidak boleh sertai', async () => {
    await B('C1', { op: 'sertai', id });
    await fails(mk('C1', ord('bbOrd0001', null, { bbr: id })), 'failed-precondition', /belum tercapai/);
    await fails(B('V1', { op: 'sertai', id }), 'failed-precondition', /sendiri/);
    await fails(B('C4', { op: 'sertai', id }, { firebase: { sign_in_provider: 'anonymous' } }), 'failed-precondition', /log masuk/);
    const x = await B(null, { op: 'lihat', id }); expect(x.peserta === 1 && x.saya === null, 'lihat awam');
  });
  await T('Capai sasaran → status capai; peserta dapat harga beramai; markup MYRIDERKU kekal atas harga asal', async () => {
    await B('C2', { op: 'sertai', id }); await B('C2', { op: 'sertai', id });   // sertai dua kali tidak dikira dua
    const r = await B('C3', { op: 'sertai', id }); expect(r.status === 'capai' && r.peserta === 3, JSON.stringify(r));
    const n = await mk('C1', ord('bbNorm0001')); const base = await val('vorders/V1/bbNorm0001');
    const o = await mk('C1', ord('bbOrd0002', null, { bbr: id })); const v = await val('vorders/V1/bbOrd0002');
    const it = Object.values(v.items)[0];
    expect(it.p === 16 && it.bb === id && it.vp === 20, JSON.stringify(it));
    expect(r2(v.markup) === r2(base.markup) && r2(v.total) === r2(base.total - 4), 'markup ' + v.markup + ' vs ' + base.markup + ' total ' + v.total);
  });
  await T('Satu penggunaan seorang; bukan peserta ditolak; had kuantiti; item tiada dalam troli ditolak', async () => {
    await fails(mk('C1', ord('bbOrd0003', null, { bbr: id })), 'failed-precondition', /sudah menggunakan/);
    await fails(mk('C4', ord('bbOrd0004', null, { bbr: id })), 'failed-precondition', /belum menyertai/);
    await fails(mk('C2', ord('bbOrd0005', { i0: { id: 'm1', q: 3 } }, { bbr: id })), 'failed-precondition', /had Beli Beramai/);
    await fails(mk('C2', ord('bbOrd0006', { i0: { id: 'm2', q: 1 } }, { bbr: id })), 'failed-precondition', /tiada dalam troli/);
  });
  await T('Pesanan dibatalkan → boleh guna semula; Vendor tidak boleh batal selepas capai', async () => {
    await unlock(); await call('cancelMarketplaceOrder', 'C1', { vendorUid: 'V1', orderId: 'bbOrd0002' });
    const r = await mk('C1', ord('bbOrd0007', null, { bbr: id })); expect(r.ok, 'guna semula');
    await fails(B('V1', { op: 'batal', id }), 'failed-precondition', /dihormati/);
    const s = await B('V1', { op: 'saya' }); expect(s.list[0].peserta === 3, 'saya');
  });
  await T('Tamat tempoh: sertai ditolak; selepas tempoh tebus harga ditolak', async () => {
    await db.ref('beramai/' + id + '/end').set(now - 25 * 3600e3);
    await fails(B('C4', { op: 'sertai', id }), 'failed-precondition', /tamat/);
    await fails(mk('C2', ord('bbOrd0008', null, { bbr: id })), 'failed-precondition', /tamat/);
  });
  await flag('beliBeramai', false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH BELI BERAMAI: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
const r2 = (n) => Math.round(n * 100) / 100;
