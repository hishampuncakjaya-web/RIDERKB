/* Ujian Semak Jarak Jalan — Firebase Emulator (demo-*), peta TIRUAN (tiada rangkaian, tiada produksi).
   Jalankan: firebase emulators:exec --only auth,database --project demo-myriderku "node tests/jarak.test.js" */
'use strict';
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true',
  AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN',
  CLOUDINARY_API_SECRET: 'BELUM_DITETAPKAN', CLOUDINARY_CLOUD_NAME: 'BELUM_DITETAPKAN', CLOUDINARY_API_KEY: 'BELUM_DITETAPKAN' });

const fn = require('../index.js');
const geo = require('../lib/geo');
const { getDatabase } = require('firebase-admin/database');
const db = getDatabase();
const results = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && (e.stack || e.message) || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const EMAIL = { firebase: { sign_in_provider: 'password' }, email: 'p@example.test' };
const call = (name, uid, data) => fn[name].run({ auth: { uid, token: EMAIL }, data, rawRequest: { headers: {} } });
const fails = async (p, re) => { try { await p; } catch (e) { if (e.code !== 'failed-precondition' || (re && !re.test(e.message))) throw new Error(e.code + ': ' + e.message); return e; } throw new Error('tidak ditolak'); };
const val = async (p) => (await db.ref(p).once('value')).val();
const A = { lat: 6.1254, lng: 102.2381 }, B = { lat: 6.1704, lng: 102.2381 };   // garis lurus ≈ 5.0 km
const now = Date.now();
let jalan = 8000, panggilan = 0;
geo.net.fetch = async () => { panggilan++; if (jalan === null) throw new Error('peta mati'); return { json: async () => ({ routes: [{ distance: jalan }] }) }; };
const suis = (on) => db.ref('settings/features/semakJarak').set({ on, by: 'ujian', at: Date.now() });
const tempah = (id, km) => ({ orderId: id, contact: { phone: '0123456789' }, order: { km, vehicle: 'Motor', service: 'Bungkusan / Pos', pay: 'online', itemEst: 0, pick: { ...A, addr: 'Ambil A' }, drop: { ...B, addr: 'Hantar B' } } });
const kedai = (id, km, upah) => ({ vendorUid: 'V1', orderId: id, delivery: true, order: { name: 'Pelanggan Ujian', phone: '0123456789', pay: 'online', addr: 'Rumah B', ...B, notes: `[HANTAR] [#U=${upah.toFixed(2)};K=${km};S=0.00] `, items: { i0: { id: 'm1', q: 1 } } } });
const unlock = () => db.ref('ratelimit').remove();

(async () => {
  await db.ref().set(null);
  await db.ref('settings/features/waktuOperasi').set({ on: false, by: 'ujian', at: now });
  await db.ref().update({
    'settings/finance': { formulaStart: now - 1000 },
    'customers/C1': { phone: '60123456789', profileComplete: true, name: 'Pelanggan Ujian', address: 'Jalan 1', status: 'active', createdAt: now },
    'vendors/V1': { approved: true, name: 'Kedai Ujian', createdAt: now, wallet: 0 },
    'vshops/V1': { name: 'Kedai Ujian', addr: 'Jalan Kedai', ...A, open: true },
    'vmenu/V1': { m1: { n: 'Nasi Kerabu', p: 8, on: true } },
  });
  await T('Suis MATI (lalai): peta tidak dipanggil, tingkah laku lama kekal', async () => {
    const r = await call('createCustomerOrder', 'C1', tempah('jrOff00001', 5.1));
    expect(r.ok && panggilan === 0, 'panggilan ' + panggilan);
  });
  await T('HIDUP: jarak dipendekkan (5.1 vs jalan 8 km) ditolak dengan angka baharu; tiada pesanan dicipta', async () => {
    await suis(true); await unlock();
    const e = await fails(call('createCustomerOrder', 'C1', tempah('jrTipu0001', 5.1)), /8\.0 km.*RM8\.00/);
    expect(e.details.kmBaru === 8 && e.details.upah === 8, JSON.stringify(e.details));
    expect(!(await val('orders/jrTipu0001')) && !(await val('ratelimit/60123456789')), 'ada kesan sampingan');
  });
  await T('Pelanggan sahkan angka baharu → diterima pada RM8', async () => {
    await unlock(); const r = await call('createCustomerOrder', 'C1', tempah('jrSah00001', 8));
    expect(r.ok && (await val('orders/jrSah00001')).price === 8, JSON.stringify(r));
  });
  await T('Beza kecil (≤ RM0.50) atau jalan lebih pendek → diterima tanpa gangguan', async () => {
    await unlock(); await call('createCustomerOrder', 'C1', tempah('jrKecil001', 7.6));
    await unlock(); await call('createCustomerOrder', 'C1', tempah('jrLebih001', 9));
    expect((await val('orders/jrKecil001')).price === 7.6 && (await val('orders/jrLebih001')).price === 9, 'harga berubah');
  });
  await T('Peta tidak menjawab → tempahan tidak tersangkut', async () => {
    jalan = null; await unlock(); const r = await call('createCustomerOrder', 'C1', tempah('jrMati0001', 5.1)); jalan = 8000;
    expect(r.ok, JSON.stringify(r));
  });
  await T('Pesanan kedai: jarak pendek ditolak, jarak sebenar diterima', async () => {
    await unlock(); const e = await fails(call('createMarketplaceOrder', 'C1', kedai('jrKedai001', 5.1, 5.1)), /8\.0 km/);
    expect(e.details.kmBaru === 8 && !(await val('vorders/V1/jrKedai001')), JSON.stringify(e.details));
    await unlock(); await db.ref('ratelimit').remove();
    const r = await call('createMarketplaceOrder', 'C1', kedai('jrKedai002', 8, 8));
    expect(r.ok && !!(await val('vorders/V1/jrKedai002')), JSON.stringify(r));
  });
  results.forEach((r) => console.log(r.join(' — ')));
  const bad = results.filter((r) => r[0] === 'FAIL').length;
  console.log(`\n${results.length - bad}/${results.length} lulus`);
  process.exit(bad ? 1 : 0);
})();
