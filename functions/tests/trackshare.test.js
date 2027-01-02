/* Ujian KONGSI JEJAK (backend) — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/trackshare.js SEBENAR.
   Token rawak, kebenaran, data awam ringkas (privasi), lokasi segar sahaja, tamat & luput.
   Jalankan: FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 node functions/tests/trackshare.test.js */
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
const { getDatabase } = require('firebase-admin/database');
const db = getDatabase();
const results = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && (e.stack || e.message) || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const ANON = { firebase: { sign_in_provider: 'anonymous' } }, EMAIL = { firebase: { sign_in_provider: 'password' }, email: 'p@example.test' }, GOOGLE = { firebase: { sign_in_provider: 'google.com' } };
const call = (name, uid, data, token) => fn[name].run({ auth: { uid, token: token || EMAIL }, data: data || {}, rawRequest: { headers: {} } });
const fails = async (p, code, re) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ${e.code} ≠ ${code}: ${e.message}`); if (re && !re.test(e.message)) throw new Error('mesej: ' + e.message); return e; } throw new Error('sepatutnya gagal (' + code + ')'); };
const val = async (p) => (await db.ref(p).once('value')).val();
const http = async (t) => { let st = 0, body = '', hd = {}; await fn.trackPublic({ query: { t }, headers: {}, method: 'GET', path: '/' }, { set(k, v) { hd[k] = v; return this; }, status(s) { st = s; return this; }, send(b) { body = b; return this; } }); return [st, body ? JSON.parse(body) : null, hd]; };
const now = Date.now();
const ORDER = (o) => Object.assign({ ref: 'RKB-TJ01', createdAt: now - 600000, status: 'baru', customerUid: 'CUST01', service: 'Hantar barang', vehicle: 'Motor',
  pick: { lat: 6.1254321, lng: 102.2381234, addr: 'No 12 Jalan Rahsia Pengirim' }, drop: { lat: 6.1101234, lng: 102.2601234, addr: 'Rumah Penerima Lot 9' },
  name: 'Pengirim Penuh', km: 4.2, fare: 7, price: 7, pay: 'cash', itemEst: 50, need: 60, riderPay: 5.53 }, o || {});

(async () => {
  await db.ref().set(null);
  await db.ref().update({
    'orders/ORD000001': ORDER(),
    'orders/ORDMK0001': ORDER({ ref: 'KDI-MK01', customerUid: 'CUST02', vendorUid: 'VEND01', marketplace: { vendorUid: 'VEND01' } }),
    'orders/ORDDONE01': ORDER({ ref: 'RKB-DONE', status: 'selesai', t: { selesai: now - 3600000 } }),
    'pembimbing/CUST01': { code: 'MRAB12CD', role: 'customer' }, 'refCodes/MRAB12CD': 'CUST01',
    'orderContacts/ORD000001': { phone: '+60123456789', recv: 'Mak 0199999999' },
  });
  let tok = '';
  await T('Pelanggan pesanan cipta pautan: token rawak (bukan ID pesanan) & diguna semula untuk orang yang sama', async () => {
    const a = await call('trackShareCreate', 'CUST01', { orderId: 'ORD000001' }), b = await call('trackShareCreate', 'CUST01', { orderId: 'ORD000001' });
    tok = a.token; expect(/^[A-Za-z0-9_-]{24}$/.test(tok) && tok === b.token && !tok.includes('ORD'), JSON.stringify([a, b]));
    expect((await val('trackShare/' + tok + '/o')) === 'ORD000001' && (await val('orders/ORD000001/shareTok/CUST01')) === tok, 'indeks');
  });
  await T('Orang lain ditolak; Vendor kedai pesanan marketplace dibenarkan; ID tidak sah ditolak', async () => {
    await fails(call('trackShareCreate', 'ORANG99', { orderId: 'ORD000001' }), 'permission-denied');
    await fails(call('trackShareCreate', 'VEND01', { orderId: 'ORD000001' }), 'permission-denied');
    const v = await call('trackShareCreate', 'VEND01', { orderId: 'ORDMK0001' }); expect(v.token && v.token !== tok, 'vendor');
    await fails(call('trackShareCreate', 'CUST01', { orderId: '../x' }), 'invalid-argument');
    await fails(call('trackShareCreate', 'CUST01', { orderId: 'TIADA0001' }), 'not-found');
  });
  await T('Pesanan telah tamat → tidak boleh dikongsi', async () => { await fails(call('trackShareCreate', 'CUST01', { orderId: 'ORDDONE01' }), 'failed-precondition'); });
  await T('Awam (baru): status & pin sahaja; ambil dibundarkan ~100 m; tiada Rider/lokasi; kod rujukan pengirim', async () => {
    const [st, d, hd] = await http(tok);
    expect(st === 200 && d.st === 'baru' && !d.rider && !d.loc && d.pick.lat === 6.125 && d.pick.lng === 102.238 && d.drop.lat === 6.110123 && d.rc === 'MRAB12CD', JSON.stringify(d));
    expect(hd['Cache-Control'] === 'no-store', 'cache');
  });
  await T('PRIVASI: tiada telefon, harga, cara bayar, alamat bertulis, nama penuh atau UID dalam data awam', async () => {
    await db.ref('orders/ORD000001').update({ status: 'diterima', riderUid: 'RIDER01', riderName: 'Ahmad Faizal bin Ali', riderPhone: '+60111111111', riderPlate: 'DEF 1238', t: { diterima: now - 300000 }, riderLoc: { lat: 6.12, lng: 102.25, t: Date.now() - 20000, spd: 31 } });
    const [, d] = await http(tok), s = JSON.stringify(d);
    for (const bad of ['0111111111', '0123456789', '0199999999', 'Rahsia', 'Penerima', 'Pengirim', 'Faizal', 'RIDER01', 'CUST01"', 'price', 'pay', 'fare', 'riderPay', 'itemEst', 'need', 'addr', 'Uid', 'spd'])
      expect(!s.includes(bad), 'bocor: ' + bad + ' dalam ' + s);
  });
  await T('Awam (diterima): nama pendek Rider, No. plat separa, lokasi semasa (segar)', async () => {
    const [, d] = await http(tok);
    expect(d.st === 'diterima' && d.rider.n === 'Ahmad' && d.rider.plate === 'DE****8' && d.loc && d.loc.lat === 6.12 && d.at.diterima, JSON.stringify(d));
  });
  await T('Lokasi lama (>5 min) tidak dipaparkan sebagai lokasi semasa', async () => {
    await db.ref('orders/ORD000001/riderLoc/t').set(Date.now() - 6 * 60000);
    const [, d] = await http(tok); expect(d.rider && !d.loc, JSON.stringify(d));
  });
  await T('Awam (diambil, tiba): kemajuan & masa direkod', async () => {
    await db.ref('orders/ORD000001').update({ status: 'diambil', arrivedAt: now - 200000, 't/diambil': now - 120000, arrivedDropAt: now - 10000, riderLoc: { lat: 6.111, lng: 102.259, t: Date.now() } });
    const [, d] = await http(tok); expect(d.st === 'diambil' && d.at.tibaAmbil && d.at.diambil && d.at.tibaHantar && d.loc, JSON.stringify(d));
  });
  await T('Selepas Selesai: status akhir sahaja (tiada lokasi, Rider, pin); kongsi baharu ditolak', async () => {
    await db.ref('orders/ORD000001').update({ status: 'selesai', 't/selesai': Date.now() });
    const [st, d] = await http(tok);
    expect(st === 200 && d.ended === true && d.st === 'selesai' && !d.loc && !d.rider && !d.drop && !d.pick, JSON.stringify(d));
    await fails(call('trackShareCreate', 'CUST01', { orderId: 'ORD000001' }), 'failed-precondition');
  });
  await T('Luput 24 jam selepas tamat (410); token tidak sah 400; token tidak wujud 404', async () => {
    await db.ref('orders/ORD000001/t/selesai').set(Date.now() - 25 * 3600000);
    expect((await http(tok))[0] === 410, 'luput');
    expect((await http('abc'))[0] === 400 && (await http('x'.repeat(24)))[0] === 404, 'token');
  });
  await T('Tiada perubahan pada data kewangan pesanan (harga/upah Rider kekal)', async () => {
    const o = await val('orders/ORD000001'); expect(o.price === 7 && o.riderPay === 5.53 && o.fare === 7 && o.pay === 'cash', JSON.stringify(o));
  });

  for (const r of results) console.log(r[0] + ' | ' + r[1] + (r[2] ? ' || ' + r[2] : ''));
  console.log('JUMLAH KONGSI JEJAK: ' + results.filter((r) => r[0] === 'PASS').length + '/' + results.length + ' PASS');
  process.exit(results.some((r) => r[0] === 'FAIL') ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
