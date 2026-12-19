/* Ujian RIDER OS FASA 1 (backend) — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/index.js SEBENAR.
   1) acceptOrder transaksi SEMPIT: tiada transaksi pada akar (/); perlumbaan dua Rider; tempahan COD Rider kalah dilepaskan.
   2) Suis riderOS + kumpulan perintis + pilihan paparan Rider (lalai Classic).
   Jalankan: FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 node functions/tests/riderui.test.js */
'use strict';
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true',
  AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN' });
const fn = require('../index.js');
const { getDatabase } = require('firebase-admin/database');
const db = getDatabase();
const ADMIN = { email: 'mnhzuan@gmail.com', email_verified: true };
const results = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && (e.stack || e.message) || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const call = (name, uid, data, token) => fn[name].run({ auth: uid ? { uid, token: token || {} } : null, data: data || {}, rawRequest: { headers: {} } });
const fails = async (p, code, re) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ${e.code} ≠ ${code}: ${e.message}`); if (re && !re.test(e.message)) throw new Error('mesej: ' + e.message); return e; } throw new Error('sepatutnya gagal'); };
const val = async (p) => (await db.ref(p).once('value')).val();
// Pengintip: rekod laluan setiap transaksi RTDB
const RefProto = Object.getPrototypeOf(db.ref('x'));
const txPaths = []; const origTx = RefProto.transaction;
RefProto.transaction = function (...a) { txPaths.push(this.toString().replace(/^https?:\/\/[^/]+/, '').split('?')[0] || '/'); return origTx.apply(this, a); };
const rider = (o) => Object.assign({ approved: true, online: true, name: 'Rider', phone: '0111', plate: 'DAB 1', wallet: 20, walletReserved: 0, lat: 6.12, lng: 102.24, t: Date.now() }, o);
const order = (o) => Object.assign({ status: 'baru', customerUid: 'C1', pay: 'cash', need: 15, ref: 'MRK-T', pick: { lat: 6.12, lng: 102.24, addr: 'A' }, drop: { lat: 6.13, lng: 102.25, addr: 'B' }, createdAt: Date.now() }, o);

(async () => {
  await db.ref().set(null);
  await db.ref().update({ 'riders/RA0001': rider({ name: 'Ali' }), 'riders/RB0001': rider({ name: 'Bakar' }), 'riders/RC0001': rider({ name: 'Chong', wallet: 10 }),
    'riders/RD0001': rider({ name: 'Dol', online: false }), 'riders/RE0001': rider({ name: 'Ema', approved: false }), 'orders/ordRace0001': order(), 'orders/ordOnl00001': order({ pay: 'online', need: 0 }),
    'orders/ordExcl0001': order({ pay: 'online', need: 0 }), 'dispatch/ordExcl0001': { candidates: { RB0001: 0.5 }, at: Date.now(), open: false } });

  await T('acceptOrder: TIADA transaksi pada akar (/) — hanya riders/{uid} dan orders/{id}', async () => {
    txPaths.length = 0;
    await call('acceptOrder', 'RA0001', { orderId: 'ordOnl00001' });
    expect(txPaths.length && !txPaths.includes('/'), 'laluan transaksi: ' + JSON.stringify(txPaths));
    expect(txPaths.every((p) => /^\/(orders\/ordOnl00001|riders\/RA0001(\/walletReserved)?)$/.test(p)), JSON.stringify(txPaths));
    const o = await val('orders/ordOnl00001'); expect(o.status === 'diterima' && o.riderUid === 'RA0001' && o.riderName === 'Ali' && o.t.diterima, JSON.stringify(o));
    expect((await val('riders/RA0001/walletReserved')) === 0, 'bayaran online: tiada tempahan');
  });
  await T('Perlumbaan: dua Rider terima pesanan COD serentak → seorang sahaja; tempahan Rider kalah dilepaskan (walletReserved kembali 0)', async () => {
    const r = await Promise.allSettled([call('acceptOrder', 'RA0001', { orderId: 'ordRace0001' }), call('acceptOrder', 'RB0001', { orderId: 'ordRace0001' })]);
    const win = r.filter((x) => x.status === 'fulfilled').length, lose = r.find((x) => x.status === 'rejected');
    expect(win === 1 && lose && /telah diambil/.test(lose.reason.message), JSON.stringify(r.map((x) => x.status + ':' + (x.reason ? x.reason.message : ''))));
    const o = await val('orders/ordRace0001'), w = o.riderUid, l = w === 'RA0001' ? 'RB0001' : 'RA0001';
    expect(o.walletReservedBy === w && o.walletReservedAmount === 15 && o.walletReservationReleased === false, JSON.stringify(o));
    expect((await val('riders/' + w + '/walletReserved')) === 15 && (await val('riders/' + l + '/walletReserved')) === 0, 'tempahan: pemenang 15, kalah 0');
    expect((await val('riders/' + w + '/wallet')) === 20 && (await val('riders/' + l + '/wallet')) === 20, 'baki wallet tidak diubah');
  });
  await T('Syarat sama seperti sebelum ini: baki COD tidak cukup / offline / belum lulus / eksklusif / sudah diambil', async () => {
    await db.ref('orders/ordCod00002').set(order());
    await fails(call('acceptOrder', 'RC0001', { orderId: 'ordCod00002' }), 'failed-precondition', /Wallet tersedia tidak mencukupi/);
    expect((await val('riders/RC0001/walletReserved')) === 0 && (await val('orders/ordCod00002/status')) === 'baru', 'tiada perubahan');
    await fails(call('acceptOrder', 'RD0001', { orderId: 'ordCod00002' }), 'failed-precondition', /tidak online/);
    await fails(call('acceptOrder', 'RE0001', { orderId: 'ordCod00002' }), 'failed-precondition', /belum diluluskan/);
    await fails(call('acceptOrder', 'RA0001', { orderId: 'ordExcl0001' }), 'failed-precondition', /ditawarkan kepada Rider terdekat/);
    await call('acceptOrder', 'RB0001', { orderId: 'ordExcl0001' });
    await fails(call('acceptOrder', 'RA0001', { orderId: 'ordRace0001' }), 'failed-precondition', /telah diambil/);
    await db.ref('orders/ordHold0001').set(order({ payHold: true, pay: 'online', need: 0 }));
    await fails(call('acceptOrder', 'RA0001', { orderId: 'ordHold0001' }), 'failed-precondition', /belum disahkan/);
    await fails(call('acceptOrder', 'RA0001', { orderId: 'ordTiada001' }), 'failed-precondition', /tidak ditemui/);
  });

  await T('Rider OS lalai MATI: status Classic; Rider tidak boleh pilih OS; bukan Rider ditolak', async () => {
    const s = await call('riderOsStatus', 'RA0001'); expect(s.available === false && s.ui === 'classic', JSON.stringify(s));
    await fails(call('riderSetUi', 'RA0001', { ui: 'os' }), 'failed-precondition', /belum dibuka/);
    await fails(call('riderOsStatus', 'C1'), 'permission-denied');
    await fails(call('adminRiderOs', 'RA0001', {}), 'permission-denied');
  });
  await T('Kumpulan perintis: hanya Rider ditanda boleh guna Rider OS; tukar OS ↔ Classic tanpa kesan pada pesanan/wallet', async () => {
    const snap = JSON.stringify([await val('orders'), await val('riders')]);
    await call('adminFeatureFlags', 'A1', { set: { riderOS: true }, confirm: 'AKTIF' }, ADMIN);
    let a = await call('adminRiderOs', 'A1', { op: 'pilot', uid: 'RB0001', on: true }, ADMIN);
    expect(a.on === true && a.pilotCount === 1 && a.riders.find((x) => x.uid === 'RB0001').pilot && !a.riders.some((x) => x.uid === 'RE0001'), JSON.stringify(a));
    await fails(call('adminRiderOs', 'A1', { op: 'pilot', uid: 'RE0001', on: true }, ADMIN), 'failed-precondition');
    expect((await call('riderOsStatus', 'RA0001')).available === false, 'bukan perintis');
    await fails(call('riderSetUi', 'RA0001', { ui: 'os' }), 'failed-precondition');
    expect((await call('riderOsStatus', 'RB0001')).ui === 'classic', 'lalai Classic walaupun perintis');
    await call('riderSetUi', 'RB0001', { ui: 'os' }); expect((await call('riderOsStatus', 'RB0001')).ui === 'os', 'pilih OS');
    await call('riderSetUi', 'RB0001', { ui: 'classic' }); expect((await call('riderOsStatus', 'RB0001')).ui === 'classic', 'kembali Classic');
    await call('riderSetUi', 'RB0001', { ui: 'os' });
    await fails(call('riderSetUi', 'RB0001', { ui: 'x' }), 'invalid-argument');
    expect(JSON.stringify([await val('orders'), await val('riders')]) === snap, 'pesanan & rider tidak disentuh');
    const logs = Object.values(await val('adminLogs')); expect(logs.some((l) => l.type === 'rider_os_pilot' && l.uid === 'RB0001'), 'dilog');
  });
  await T('Tiada perintis → semua Rider boleh memilih; suis dimatikan → semua kembali Classic (pilihan disimpan)', async () => {
    await call('adminRiderOs', 'A1', { op: 'pilot', uid: 'RB0001', on: false }, ADMIN);
    expect((await call('riderOsStatus', 'RA0001')).available === true, 'semua boleh');
    await call('adminFeatureFlags', 'A1', { set: { riderOS: false }, confirm: 'HENTI' }, ADMIN);
    const s = await call('riderOsStatus', 'RB0001'); expect(s.available === false && s.ui === 'classic' && (await val('riderPrefs/RB0001/ui')) === 'os', JSON.stringify(s));
  });

  for (const r of results) console.log(r[0] + ' | ' + r[1] + (r[2] ? ' :: ' + r[2] : ''));
  const pass = results.filter((r) => r[0] === 'PASS').length;
  console.log(`JUMLAH RIDER OS (BACKEND): ${pass}/${results.length} PASS`);
  process.exit(pass === results.length ? 0 : 1);
})();
