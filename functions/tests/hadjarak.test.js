/* Ujian 📏 Had Jarak Rider 15 km — Emulator (demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const isOn = async (k) => (await val('settings/features/' + k + '/on')) === true;
const D = require('../dispatch')(db, (r) => r.auth.uid, isOn);
const MIN = 60e3;
const P = { lat: 6.1, lng: 102.2 };
const ord = (o) => Object.assign({ status: 'baru', vehicle: 'Motor', pay: 'online', customerUid: 'CX', createdAt: Date.now(), pick: P, drop: { lat: 6.12, lng: 102.2 } }, o);
const custGuard = require('../lib/custguard');
const REQ = { auth: { uid: 'x', token: EMAIL } };

(async () => {
  const now = Date.now();
  await db.ref().set({
    riders: {
      RD: { approved: true, online: true, lat: 6.11, lng: 102.2, t: now, wallet: 50, name: 'Rider Dekat' },       // ~1 km
      RJ: { approved: true, online: true, lat: 3.139, lng: 101.687, t: now, wallet: 50, name: 'Rider KL' },        // ~350 km
      RX: { approved: true, online: true, t: now, wallet: 50, name: 'Rider Tanpa Lokasi' }
    },
    orders: { OH0001: ord({ ref: 'RKB-H1' }), OH0002: ord({ ref: 'RKB-H2' }), OH0003: ord({ ref: 'RKB-H3', pick: { addr: 'tiada koordinat' } }) },
    dispatch: { OH0001: { open: true, at: now }, OH0002: { open: true, at: now }, OH0003: { open: true, at: now } }
  });
  const ids = async (u) => { const r = await call('listRiderOrders', u); return { k: Object.keys(r.orders).sort(), r }; };

  await T('Suis MATI: tingkah laku asal — Rider KL masih nampak pesanan Kota Bharu', async () => {
    const { k, r } = await ids('RJ'); expect(k.includes('OH0001') && r.hadKm == null, JSON.stringify(r));
  });
  await T('Suis HIDUP: Rider dalam 15 km nampak; Rider KL tidak nampak (jauh dikira); pesanan tanpa koordinat tidak dihadkan', async () => {
    await flag('hadJarakRider', true);
    const a = await ids('RD'); expect(a.k.join() === 'OH0001,OH0002,OH0003' && a.r.hadKm === 15, JSON.stringify(a));
    const b = await ids('RJ'); expect(b.k.join() === 'OH0003' && b.r.jauh === 2 && b.r.perluLokasi === false, JSON.stringify(b));
    const c = await ids('RX'); expect(c.k.join() === 'OH0003' && c.r.perluLokasi === true, JSON.stringify(c));
  });
  await T('Suis HIDUP: Rider KL tidak boleh terima terus (pelayan tolak "jauh"); Rider dekat berjaya', async () => {
    await fails(call('acceptOrder', 'RJ', { orderId: 'OH0002' }), 'failed-precondition', /15 km/);
    expect((await val('orders/OH0002/riderUid')) == null, 'tidak diambil');
    await call('acceptOrder', 'RD', { orderId: 'OH0002' });
    expect((await val('orders/OH0002/riderUid')) === 'RD', 'diambil Rider dekat');
  });
  await T('Pesanan yang sudah diterima tetap dipaparkan kepada Rider itu walaupun jauh (tidak hilang)', async () => {
    await db.ref('riders/RD').update({ lat: 3.139, lng: 101.687 });
    const a = await ids('RD'); expect(a.k.includes('OH0002'), JSON.stringify(a.k));
  });
  await flag('hadJarakRider', false);
  for (const r of results) console.log(r[0], r[1], r[2] || '');
  const f = results.filter((r) => r[0] === 'FAIL').length;
  console.log(`\nJUMLAH HAD JARAK RIDER: ${results.length - f}/${results.length} PASS`);
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
