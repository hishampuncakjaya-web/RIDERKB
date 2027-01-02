/* Ujian 🗓️ Pesanan Dijadualkan & 🌙 Mod Ramadan — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR.
   Jalankan: firebase emulators:exec --only auth,database --project demo-myriderku "node functions/tests/jadual.test.js" */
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
const DAY = 864e5, D0 = Math.floor((now + MYT) / DAY) * DAY - MYT;   // 00:00 MYT hari ini
const ymd = (ms) => new Date(ms + MYT).toISOString().slice(0, 10);
const T12 = D0 + DAY + 12 * 3600e3, T19 = D0 + DAY + 19 * 3600e3, T04 = D0 + DAY + 4 * 3600e3, T02 = D0 + DAY + 2 * 3600e3;   // esok
const J = require('../jadual');
const ord = (id, at, pay, del) => ({ vendorUid: 'V1', orderId: id, delivery: !!del, sched: at ? { at } : undefined,
  order: Object.assign({ name: 'Pelanggan', phone: '0123456789', pay: pay || 'online', items: { i0: { id: 'm1', q: 1 } }, notes: del ? '[HANTAR] [#U=5.00;K=3;S=0.00] ' : '[AMBIL SENDIRI] ' }, del ? { lat: 6.13, lng: 102.24, addr: 'Jalan Ujian' } : {}) });
const mk = async (uid, o) => { await unlock(); return call('createMarketplaceOrder', uid, o); };
(async () => {
  await db.ref().set(null);
  await db.ref('settings/features/waktuOperasi').set({ on: false, by: 'ujian', at: Date.now() });   // 🕖 ujian ini bukan tentang waktu operasi → bebas jam
  await db.ref().update({ 'customers/C1': cust, 'customers/C2': cust, 'vendors/V1': { approved: true, wallet: 100 },
    'vshops/V1': { name: 'Kedai Ujian', open: true, lat: 6.12, lng: 102.23 }, 'vmenu/V1': { m1: { n: 'Kuih Muih', p: 8, on: true }, m2: { n: 'Air Sirap', p: 2, on: true, rb: true } },
    'settings/ramadan': { start: ymd(D0), end: ymd(D0 + 29 * DAY), iftar: ['19:20', '19:22'], imsak: ['05:50', '05:45'] } });
  await T('Suis MATI: pra-pesanan ditolak; pesanan biasa tidak terjejas', async () => {
    await fails(mk('C1', ord('jdOff00001', T12)), 'failed-precondition', /belum diaktifkan/);
    const r = await mk('C1', ord('jdNorm0001')); expect(r.ok && !(await val('vorders/V1/jdNorm0001/sched')), 'biasa');
  });
  await T('Kedai belum pilih pra-pesanan → ditolak', async () => {
    await flag('jadualPesanan', true);
    await fails(mk('C1', ord('jdNoPre001', T12)), 'failed-precondition', /belum menerima pra-pesanan/);
  });
  await T('Slot tidak sah ditolak (bukan 15 minit, terlalu awal, >3 hari, lewat malam)', async () => {
    await db.ref('vshops/V1/pre').set(true);
    await fails(mk('C1', ord('jdBad00001', T12 + 60e3)), 'invalid-argument');
    await fails(mk('C1', ord('jdBad00002', Math.ceil((now + 20 * 60e3) / 9e5) * 9e5)), 'failed-precondition', /45 minit/);
    await fails(mk('C1', ord('jdBad00003', D0 + 4 * DAY + 12 * 3600e3)), 'failed-precondition', /3 hari/);
    await fails(mk('C1', ord('jdBad00004', T02)), 'failed-precondition', /7:00 pagi/);
  });
  await T('Pra-pesanan Tunai ditolak untuk akaun tanpa pesanan selesai', async () => {
    await fails(mk('C1', ord('jdCash0001', T12, 'cash')), 'failed-precondition', /Tunai|tunai/);
  });
  await T('Pra-pesanan dicipta: sched disimpan, nota jelas, harga sama, diindeks; kedai tutup pun boleh', async () => {
    await db.ref('vshops/V1/open').set(false);
    await fails(mk('C1', ord('jdClosed01')), 'failed-precondition', /tidak menerima/);
    const r = await mk('C1', ord('jdPre00001', T12));
    const o = await val('vorders/V1/jdPre00001');
    expect(r.ok && o.sched.at === T12 && o.sched.kind === 'biasa' && /PRA-PESANAN/.test(o.notes) && o.total === r.total, JSON.stringify([o.sched, o.notes, o.total]));
    expect((await val('jadualIdx/jdPre00001')).at === T12, 'idx');
    await db.ref('vshops/V1/open').set(true);
  });
  await T('Vendor Terima dikunci sehingga 60 minit sebelum slot; Sahkan pra-pesanan dibenarkan (bukan semasa belum bayar)', async () => {
    await fails(call('jadual', 'V1', { op: 'preOk', orderId: 'jdPre00001' }), 'failed-precondition', /belum membayar/);
    await db.ref('vorders/V1/jdPre00001').update({ payHold: null, paymentStatus: 'paid' });
    await fails(call('updateVendorOrderStatus', 'V1', { orderId: 'jdPre00001', action: 'accept', prepMinutes: 15 }), 'failed-precondition', /60 minit/);
    const p = await call('jadual', 'V1', { op: 'preOk', orderId: 'jdPre00001' }); const o = await val('vorders/V1/jdPre00001');
    expect(p.ok && o.preOk > 0 && o.status === 'baru', JSON.stringify(o.status));
    await fails(call('jadual', 'V2', { op: 'preOk', orderId: 'jdPre00001' }), 'failed-precondition', /tidak ditemui/);
  });
  await T('Selepas disahkan: pelanggan tidak boleh batal kurang 2 jam sebelum slot', async () => {
    await db.ref('vorders/V1/jdPre00001/sched/at').set(Math.ceil((Date.now() + 30 * 60e3) / 9e5) * 9e5);
    await fails(call('cancelMarketplaceOrder', 'C1', { vendorUid: 'V1', orderId: 'jdPre00001' }), 'failed-precondition', /2 jam/);
  });
  await T('Dalam 60 minit sebelum slot: vendor boleh Terima seperti biasa', async () => {
    const r = await call('updateVendorOrderStatus', 'V1', { orderId: 'jdPre00001', action: 'accept', prepMinutes: 15 });
    expect(r.ok && (await val('vorders/V1/jdPre00001/status')) === 'diterima', 'accept');
  });
  await T('Pra-pesanan Tunai dibenarkan selepas ada pesanan selesai; penghantaran: Rider TIDAK dipanggil sebelum masanya', async () => {
    await db.ref().update({ 'vorders/V1/jdDone0001': { status: 'selesai', customerUid: 'C1', createdAt: now - DAY, total: 9 }, 'custOrders/C1/jdDone0001': { k: 'm', v: 'V1', at: now - DAY, pay: 'cash' } });
    const r = await mk('C1', ord('jdCash0002', T12, 'cash', true)); expect(r.ok, 'cash');
    await fails(call('updateVendorOrderStatus', 'V1', { orderId: 'jdCash0002', action: 'accept', prepMinutes: 15 }), 'failed-precondition', /60 minit/);
    expect(!(await val('orders/jdCash0002')), 'Rider dipanggil terlalu awal');
  });
  await T('Mod Ramadan: info hari ke-N, slot berbuka & sahur (kedai sahur sahaja), Bazar Ramadan', async () => {
    await flag('modRamadan', true);
    const i = await call('jadual', null, { op: 'info' });
    expect(i.ram && i.today && i.today.day === 1 && /7:20 malam/.test(i.today.iftar) && i.days.length === 4 && i.pre === true, JSON.stringify(i.today));
    const r = await mk('C2', ord('jdBuka0001', T19)); expect((await val('vorders/V1/jdBuka0001/sched/kind')) === 'berbuka' && /berbuka/.test(await val('vorders/V1/jdBuka0001/notes')), 'berbuka');
    await fails(mk('C2', ord('jdSahr0001', T04)), 'failed-precondition', /sahur/);
    await db.ref('vshops/V1/sahur').set(true);
    await mk('C2', ord('jdSahr0002', T04)); expect((await val('vorders/V1/jdSahr0002/sched/kind')) === 'sahur', 'sahur');
    const b = await call('jadual', null, { op: 'bazar' }); expect(b.items.length === 1 && b.items[0].n === 'Air Sirap' && b.items[0].cp === 3, JSON.stringify(b.items));
    // 🏮 Gerai Bazar: vendor daftar tapak → item bazar membawa tapak/lot; bukan vendor ditolak; nama tapak pendek ditolak
    await fails(call('jadual', 'C2', { op: 'gerai', tapak: 'Bazar Stadium' }), 'permission-denied');
    await fails(call('jadual', 'V1', { op: 'gerai', tapak: 'ab' }), 'invalid-argument', /tapak/);
    await call('jadual', 'V1', { op: 'gerai', tapak: 'Bazar Ramadan Stadium <b>KB</b>', lot: 'A-12' });
    const b2 = await call('jadual', null, { op: 'bazar', penuh: true });
    expect(b2.items[0].tapak === 'Bazar Ramadan Stadium bKB/b' && b2.items[0].lot === 'A-12' && b2.items[0].lat != null, JSON.stringify(b2.items[0]));
    await call('jadual', 'V1', { op: 'gerai', on: false });
    expect(!(await call('jadual', null, { op: 'bazar' })).items[0].tapak && (await val('vshops/V1/bz')) === null, 'gerai dibuang');
  });
  await T('Ramadan sahaja (jadualPesanan MATI): slot berbuka dibenarkan, slot biasa ditolak', async () => {
    await flag('jadualPesanan', false);
    await mk('C2', ord('jdBuka0002', T19));
    await fails(mk('C2', ord('jdBiasa001', T12)), 'failed-precondition', /belum diaktifkan/);
  });
  await T('Admin: tetapan Ramadan disahkan (bukan Admin ditolak; waktu tidak munasabah ditolak)', async () => {
    await fails(call('jadual', 'C1', { op: 'ramadanSet', start: '2027-02-08', end: '2027-03-09', iftar0: '19:20', iftar1: '19:24', imsak0: '05:55', imsak1: '05:47' }), 'permission-denied');
    await fails(call('jadual', 'A1', { op: 'ramadanSet', start: '2027-02-08', end: '2027-03-09', iftar0: '12:20', iftar1: '19:24', imsak0: '05:55', imsak1: '05:47' }, ADMIN), 'invalid-argument');
    const r = await call('jadual', 'A1', { op: 'ramadanSet', start: '2027-02-08', end: '2027-03-09', iftar0: '19:20', iftar1: '19:24', imsak0: '05:55', imsak1: '05:47' }, ADMIN);
    expect(r.ok && r.len === 30, JSON.stringify(r));
    const d = J.ramadanDay(r.cfg, Date.UTC(2027, 1, 22, 12) - MYT); expect(d.day === 15 && /7:22 malam/.test(d.iftar), JSON.stringify(d));
  });
  await T('Peringatan vendor: indeks lama dibersihkan, tiada ralat', async () => {
    await db.ref('jadualIdx/old0000001').set({ v: 'V1', at: now - 3 * DAY });
    await db.ref('jadualIdx/jdBuka0001/at').set(Date.now() + 2 * 3600e3);
    const sent = [], JM = J(db, () => 'x', () => false, { feat: { isOn: async () => true }, push: { toUser: async (...a) => sent.push(a) }, custguard: require('../lib/custguard') });
    const r = await JM.remind();
    expect(r.vendors === 1 && sent[0][0] === 'V1' && /pra-pesanan/.test(sent[0][2].title) && !(await val('jadualIdx/old0000001')), JSON.stringify([r, sent.map((x) => x[2])]));
  });
  for (const k of ['jadualPesanan', 'modRamadan']) await flag(k, false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH PRA-PESANAN & RAMADAN: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
