/* Ujian 🛍️ PIN LOKASI SALAH — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const H = 3600e3, now = Date.now();
const flag = (k, on) => call('adminFeatureFlags', 'A1', { set: { [k]: on }, confirm: on ? 'AKTIF' : 'HENTI' }, ADMIN);
const IMG = 'data:image/jpeg;base64,' + Buffer.from('gambar-bukti-' + 'x'.repeat(300)).toString('base64');
const fin = require('../lib/finance');
const TB = (uid, d, tok) => call('tolong', uid, d, tok);
const VP = (uid, d, tok) => call('vip', uid, d, tok);
let seq = 0;
const near = { lat: 6.1254, lng: 102.2381 };
const tbForm = (o) => Object.assign({ kedai: 'Farmasi Sihat, Jalan Pasar', list: [{ n: 'Panadol Actifast', q: '1 kotak' }, { n: 'Plaster luka', q: '2' }], had: 60, ganti: 'tanya' }, o || {});
const ORDER = async (cust, o) => {
  o = o || {}; const id = 'ordTB' + String(++seq).padStart(5, '0') + 'x';
  await db.ref('ratelimit/60123456789').remove();
  const r = await call('createCustomerOrder', cust, { orderId: id, contact: { phone: '0123456789', recv: 'Aiman' }, order: Object.assign({ km: o.km || 3, vehicle: 'Motor', service: o.service || 'Beli Barang / Pasar', pay: o.pay || 'cash', itemEst: o.itemEst || 0, pick: { ...near, addr: 'Farmasi Sihat' }, drop: o.drop || { lat: 6.13, lng: 102.25, addr: 'Rumah Aiman' } }, o.tb === null ? {} : { tb: o.tb || tbForm() }) });
  return { id, r };
};

const L = require('../lib/ledger');
(async () => {
  await db.ref().set(null);
  await db.ref('settings/features/waktuOperasi').set({ on: false, by: 'ujian', at: Date.now() });   // 🕖 lalai kini HIDUP; ujian ini bukan tentang waktu operasi → bebas jam
  await db.ref().update({
    'publicConfig/walletMinCash': 10, 'settings/finance': { formulaStart: now - 864e5 },
    'customers/C1': { phone: '60123456789', phoneVerified: true, profileComplete: true, name: 'Aiman Ujian', address: 'Jalan Ujian 1', status: 'active', createdAt: now - 90 * 864e5 },
    'riders/R1': { approved: true, online: true, name: 'Rider Satu', phone: '011', plate: 'DAA1', wallet: 100, walletReserved: 0, lat: 6.126, lng: 102.239, t: now },
    'riders/C1': { approved: true, online: true, name: 'Aiman Rider', phone: '012', plate: 'DAA2', wallet: 100, walletReserved: 0, lat: 6.126, lng: 102.239, t: now },
    'custOrders/C1/ordOLD0001': { at: now - 864e5, k: 'o', pay: 'cash' }, 'orders/ordOLD0001': { status: 'selesai', customerUid: 'C1', price: 9.5 },
  });

  await flag('pesananSendiri', false);
  const P = (uid, op, id, d) => call('pinSalah', uid, Object.assign({ op, orderId: id, sebab: op === 'sampai' ? 'pin_tersilap' : 'tidak_jawab', hubungi: true, lat: JAUH.lat, lng: JAUH.lng }, d || {}));
  const JAUH = { lat: 6.16, lng: 102.26 };
  const SEDIA = async () => { const x = await ORDER('C1'); await call('acceptOrder', 'R1', { orderId: x.id }); await call('riderUpdateOrderStatus', 'R1', { orderId: x.id, action: 'pickup' }); return x.id; };
  const done = (id, d) => call('riderUpdateOrderStatus', 'R1', Object.assign({ orderId: id, action: 'complete', cashConfirmed: true, doneGps: true, doneDist: 3000 }, d || {}));
  const a = await SEDIA();
  await T('Suis MATI: ditolak, pesanan tidak berubah', async () => { await fails(P('R1', 'sampai', a), 'failed-precondition', /belum dibuka/); expect(!(await val('orders/' + a + '/pinSalah')), 'tertulis'); });
  await flag('pinSalah', true);
  await T('Rider lain, pelanggan dan tanpa log masuk ditolak', async () => {
    await fails(P('R2', 'sampai', a), 'permission-denied'); await fails(P('C1', 'sampai', a), 'permission-denied'); await fails(P(null, 'sampai', a), 'unauthenticated');
  });
  await T('Input salah ditolak: sebab, GPS, belum hubungi, ID', async () => {
    await fails(P('R1', 'sampai', a, { sebab: 'constructor' }), 'invalid-argument'); await fails(P('R1', 'sampai', a, { lat: null }), 'failed-precondition', /GPS/); await fails(P('R1', 'sampai', a, { lat: '6' }), 'failed-precondition', /GPS/);
    await fails(P('R1', 'sampai', a, { hubungi: false }), 'failed-precondition', /Hubungi/); await fails(P('R1', 'sampai', 'a/b/c/d/e'), 'invalid-argument'); await fails(P('R1', 'padam', a), 'invalid-argument');
  });
  await T('Masih dekat pin (≤300 m): guna aliran biasa', async () => { const d = await val('orders/' + a + '/drop'); await fails(P('R1', 'sampai', a, { lat: d.lat, lng: d.lng }), 'failed-precondition', /dekat dengan pin/); });
  await T('Bantuan: direkod, Admin nampak, status & wallet tidak berubah; tidak berulang dalam 5 minit', async () => {
    const w = JSON.stringify([await val('riders/R1/wallet'), await val('riders/R1/walletReserved'), await val('ledger')]);
    await P('R1', 'bantuan', a, { lat: null, lng: null }); expect((await P('R1', 'bantuan', a)).already, 'berulang');
    expect((await val('orders/' + a + '/status')) === 'diambil' && !(await val('orders/' + a + '/pinSalah')), 'status');
    expect(Object.values(await val('reports')).filter((r) => r.type === 'pin_bantuan').length === 1, 'laporan'); expect(w === JSON.stringify([await val('riders/R1/wallet'), await val('riders/R1/walletReserved'), await val('ledger')]), 'wang berubah');
  });
  await T('Sampai: jarak dikira pelayan, pin asal & harga kekal, direkod sekali sahaja, Rider menerima lokasi', async () => {
    const o0 = await val('orders/' + a), r = await P('R1', 'sampai', a, { nota: '<b>rumah hijau</b>' }), o1 = await val('orders/' + a);
    expect(r.dist > 300 && o1.pinSalah.dist === r.dist && !/[<>]/.test(o1.pinSalah.nota), JSON.stringify(o1.pinSalah));
    for (const k of ['drop', 'price', 'km', 'need', 'riderPay', 'status']) expect(JSON.stringify(o0[k]) === JSON.stringify(o1[k]), k + ' berubah');
    expect((await P('R1', 'sampai', a, { lat: 1 })).already && (await val('orders/' + a + '/pinSalah/lat')) === JAUH.lat, 'ditindih');
    expect(Object.values(await val('reports')).filter((x) => x.type === 'pin').length === 1, 'laporan');
  });
  await T('Bukti WAJIB walaupun cegahTuntutan MATI; tunai tetap perlu disahkan', async () => {
    await call('riderMarkArrival', 'R1', { orderId: a, kind: 'drop' });
    await fails(done(a), 'failed-precondition', /bukti hantar/); await db.ref('orders/' + a + '/dropPhoto').set(Date.now()); await fails(done(a, { cashConfirmed: false }), 'failed-precondition', /tunai/);
  });
  let beza;
  await T('Wang SAMA dengan pesanan biasa tanpa pin salah', async () => {
    const bal = async () => [+(await val('riders/R1/wallet')), +(await val('riders/R1/walletReserved'))];
    const w0 = await bal(); await done(a); const w1 = await bal(); expect((await val('orders/' + a + '/status')) === 'selesai', 'status');
    const b = await SEDIA(), v0 = await bal(); await done(b); const v1 = await bal(); beza = Math.round((w1[0] - w0[0]) * 100);
    expect(beza === Math.round((v1[0] - v0[0]) * 100) && beza < 0 && v1[1] === 0, JSON.stringify([w0, w1, v0, v1]));
    await fails(P('R1', 'sampai', a), 'failed-precondition', /belum selesai/);
  });
  await T('AMBIL: bantuan dibenarkan sebelum barang diambil, jarak dari pin ambil, status & wang kekal; "sampai" ditolak', async () => {
    const x = (await ORDER('C1')).id; await call('acceptOrder', 'R1', { orderId: x }); const o0 = await val('orders/' + x), w = JSON.stringify([await val('riders/R1/wallet'), await val('riders/R1/walletReserved')]);
    await fails(P('R1', 'sampai', x), 'failed-precondition'); await fails(P('R2', 'bantuan', x), 'permission-denied');
    await P('R1', 'bantuan', x, { lat: o0.pick.lat, lng: o0.pick.lng }); expect((await P('R1', 'bantuan', x)).already, 'berulang'); const o1 = await val('orders/' + x);
    expect(o1.pinBantuan.tahap === 'ambil' && o1.pinBantuan.dist < 5, JSON.stringify(o1.pinBantuan));
    for (const k of ['pick', 'drop', 'price', 'need', 'riderPay', 'status']) expect(JSON.stringify(o0[k]) === JSON.stringify(o1[k]), k + ' berubah');
    expect(w === JSON.stringify([await val('riders/R1/wallet'), await val('riders/R1/walletReserved')]), 'wang berubah');
    expect(Object.values(await val('reports')).some((r) => /lokasi AMBIL/.test(r.msg || '')), 'laporan');
    await call('riderUpdateOrderStatus', 'R1', { orderId: x, action: 'pickup' }); expect(!(await P('R1', 'bantuan', x)).already, 'bantuan hantar patut dibenarkan selepas ambil'); await done(x).catch(() => {});
  });
  await T('Kerap: kali ke-3 dalam 30 hari ditanda untuk Admin', async () => {
    await db.ref('pinSalahKira/R1').update({ lama00001: now - 40 * 864e5, baru00001: now - 864e5 }); const c = await SEDIA(); await P('R1', 'sampai', c);
    const m = Object.values(await val('reports')).filter((x) => x.orderId === c)[0].msg; expect(/3 kali/.test(m), m);
    await call('penjaga', 'A1', { op: 'status', orderId: c, ke: 'selesai' }, ADMIN); expect((await val('orders/' + c + '/status')) === 'selesai', 'Admin boleh selesaikan');
  });
  await flag('pinSalah', false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH PIN SALAH: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
