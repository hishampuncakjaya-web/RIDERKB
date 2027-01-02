/* Ujian NOTIFIKASI PUSH — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/index.js SEBENAR.
   FCM tiada emulator: penghantar FCM digantikan dengan perakam ujian (push._setSender, hanya dibenarkan bila FUNCTIONS_EMULATOR=true).
   Semua logik lain (pendaftaran, pengesahan peranan, suis, kunci, pencetus pesanan, had, pembuangan token rosak) diuji sebenar.
   Jalankan: firebase emulators:exec --only database --project demo-myriderku "node functions/tests/push.test.js" */
'use strict';
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true',
  AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN' });

const fn = require('../index.js');
const pushLib = require('../push');
const { getDatabase } = require('firebase-admin/database');
const db = getDatabase();
const ADMIN = { email: 'mnhzuan@gmail.com', email_verified: true };
const SENT = []; let BAD = new Set();
pushLib._setSender(async (m) => { SENT.push(m); return { responses: m.tokens.map((t) => BAD.has(t) ? { success: false, error: { code: 'messaging/registration-token-not-registered' } } : { success: true }) }; });
const results = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && (e.stack || e.message) || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const call = (name, uid, data, token) => fn[name].run({ auth: uid ? { uid, token: token || {} } : null, data: data || {}, rawRequest: { headers: {} } });
const fails = async (p, code, re) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ${e.code} ≠ ${code}: ${e.message}`); if (re && !re.test(e.message)) throw new Error('mesej: ' + e.message); return e; } throw new Error('sepatutnya gagal'); };
const val = async (p) => (await db.ref(p).once('value')).val();
const trig = (name, params, before, after) => fn[name].run({ params, data: { before: { val: () => before }, after: { val: () => after } } });
const TOK = (n) => 'fcmToken_' + n + '_' + 'x'.repeat(140);
const VKEY = 'B' + 'A'.repeat(86);
const flag = (k, on) => call('adminFeatureFlags', 'A1', { set: { [k]: on }, confirm: on ? 'AKTIF' : 'HENTI' }, ADMIN);

(async () => {
  await db.ref().set(null);
  await db.ref().update({ 'riders/R1': { approved: true, name: 'Ahmad Hakim' }, 'vendors/V1': { approved: true, shop: 'Kedai Kak Yah' }, 'customers/C1': { name: 'Aiman Zakwan' },
    'orders/ordPush001': { status: 'baru', customerUid: 'C1', createdAt: Date.now() } });

  await T('Lalai FAIL-CLOSED: suis MATI & tiada kunci → pushConfig tidak aktif; pendaftaran ditolak; pencetus tidak menghantar', async () => {
    const c = await call('pushConfig', null, {}); expect(c.active === false && c.vapidKey === null, JSON.stringify(c));
    await fails(call('pushRegister', 'C1', { token: TOK('c1'), role: 'customer' }), 'failed-precondition', /belum diaktifkan/);
    await trig('pushOnOrder', { id: 'ordPush001' }, { status: 'baru', customerUid: 'C1' }, { status: 'diterima', customerUid: 'C1' });
    expect(SENT.length === 0, 'tiada push');
  });
  await T('Admin: kunci Web Push disahkan; suis tidak boleh aktif tanpa kunci; bukan Admin ditolak', async () => {
    await fails(call('adminPush', 'C1', {}), 'permission-denied');
    await fails(call('adminFeatureFlags', 'A1', { set: { pushTelefon: true }, confirm: 'AKTIF' }, ADMIN), 'failed-precondition', /belum sedia/);
    await fails(call('adminPush', 'A1', { op: 'setKey', vapidKey: 'bukan-kunci' }, ADMIN), 'invalid-argument');
    const s = await call('adminPush', 'A1', { op: 'setKey', vapidKey: VKEY }, ADMIN); expect(s.keySet === true && s.active === false, JSON.stringify(s));
    await flag('pushTelefon', true);
    const c = await call('pushConfig', null, {}); expect(c.active === true && c.vapidKey === VKEY, 'aktif');
  });
  await T('Pendaftaran: peranan disahkan pelayan (bukan rider/vendor/admin ditolak); token rosak ditolak; maks 10 peranti', async () => {
    await call('pushRegister', 'C1', { token: TOK('c1'), role: 'customer' });
    await call('pushRegister', 'R1', { token: TOK('r1'), role: 'rider' });
    await call('pushRegister', 'V1', { token: TOK('v1'), role: 'vendor' });
    await fails(call('pushRegister', 'C1', { token: TOK('x'), role: 'rider' }), 'permission-denied');
    await fails(call('pushRegister', 'C1', { token: TOK('x'), role: 'admin' }), 'permission-denied');
    await fails(call('pushRegister', 'C1', { token: 'pendek' }), 'invalid-argument');
    await fails(call('pushRegister', null, { token: TOK('x'), role: 'customer' }), 'unauthenticated');
    for (let i = 0; i < 12; i++) await call('pushRegister', 'C2', { token: TOK('c2_' + i), role: 'customer' });
    expect(Object.keys(await val('push/u/customer/C2')).length === 10, 'maks 10');
    expect(!JSON.stringify(await val('push/u/customer/C1')).includes('C1'), 'kunci ialah hash');
  });
  await T('Pesanan: Rider terima / tiba / ambil / selesai → push kepada pelanggan (akaun + peranti jejak pesanan)', async () => {
    await call('pushRegister', null, { token: TOK('trk'), orderId: 'ordPush001' });
    SENT.length = 0;
    await trig('pushOnOrder', { id: 'ordPush001' }, { status: 'baru', customerUid: 'C1' }, { status: 'diterima', customerUid: 'C1', riderUid: 'R1' });
    expect(SENT.length === 1 && SENT[0].tokens.length === 2 && SENT[0].tokens.includes(TOK('trk')) && /Rider dalam perjalanan/.test(SENT[0].data.title), JSON.stringify(SENT[0] && SENT[0].data));
    expect(/customer-track\.html\?id=ordPush001$/.test(SENT[0].data.url) && SENT[0].webpush.headers.Urgency === 'high', 'pautan & keutamaan');
    await trig('pushOnOrder', { id: 'ordPush001' }, { status: 'diterima', customerUid: 'C1' }, { status: 'diterima', customerUid: 'C1', arrivedAt: 1 });
    expect(/tiba/.test(SENT[1].data.title), 'tiba');
    await trig('pushOnOrder', { id: 'ordPush001' }, { status: 'diterima', customerUid: 'C1', arrivedAt: 1 }, { status: 'diterima', customerUid: 'C1', arrivedAt: 1, riderLoc: 5 });
    expect(SENT.length === 2, 'perubahan lain (cth. lokasi) tiada push');
    await trig('pushOnOrder', { id: 'ordPush001' }, { status: 'diambil', customerUid: 'C1' }, { status: 'selesai', customerUid: 'C1', riderUid: 'R1' });
    expect(/selesai/.test(SENT[2].data.title) && (await val('push/o/ordPush001')) === null, 'token jejak dibuang selepas tamat');
  });
  await T('Pembatalan selepas diterima → Rider juga dimaklumkan', async () => {
    SENT.length = 0;
    await trig('pushOnOrder', { id: 'ordPush002' }, { status: 'diterima', customerUid: 'C1', riderUid: 'R1' }, { status: 'batal', customerUid: 'C1', riderUid: 'R1' });
    const toR = SENT.find((m) => m.tokens.includes(TOK('r1'))); expect(toR && /dibatalkan/.test(toR.data.title) && /rider\.html$/.test(toR.data.url), 'rider');
  });
  await T('Tawaran dispatch → push hanya kepada Rider calon BAHARU (bukan berulang)', async () => {
    SENT.length = 0;
    await trig('pushOnDispatch', { id: 'ordPush003' }, null, { candidates: { R1: 1.4 }, at: 1 });
    expect(SENT.length === 1 && SENT[0].tokens[0] === TOK('r1') && /1\.4 km/.test(SENT[0].data.body), JSON.stringify(SENT[0] && SENT[0].data));
    await trig('pushOnDispatch', { id: 'ordPush003' }, { candidates: { R1: 1.4 } }, { candidates: { R1: 1.4 }, declined: { R9: true } });
    expect(SENT.length === 1, 'tiada ulangan');
  });
  await T('Marketplace: pesanan baharu → Vendor; terima/siap/ditolak → Pelanggan', async () => {
    SENT.length = 0;
    await trig('pushOnVorder', { v: 'V1', id: 'mk001' }, null, { status: 'baru', customerUid: 'C1' });
    expect(SENT[0].tokens[0] === TOK('v1') && /Pesanan baharu/.test(SENT[0].data.title), 'vendor');
    await trig('pushOnVorder', { v: 'V1', id: 'mk001' }, { status: 'baru', customerUid: 'C1' }, { status: 'siap', customerUid: 'C1' });
    expect(SENT[1].tokens[0] === TOK('c1') && /siap/.test(SENT[1].data.title) && /customer-shop\.html\?v=V1&o=mk001$/.test(SENT[1].data.url), JSON.stringify(SENT[1].data));
  });
  await T('Komuniti: komen → push kepada pemilik siaran dengan pautan ke notifikasi Komuniti', async () => {
    const p = await call('social', 'R1', { op: 'post', text: 'Jalan ke Pasir Mas sesak hari ini.' });
    SENT.length = 0;
    await call('social', 'C1', { op: 'comment', id: p.id, text: 'Terima kasih maklumat!' });
    const m = SENT.find((x) => x.tokens.includes(TOK('r1'))); expect(m && /mengulas/.test(m.data.title) && /komuniti\.html\?as=rider&v=notif$/.test(m.data.url), JSON.stringify(m && m.data));
  });
  await T('Token rosak dibuang automatik; had 80 push/hari dikuatkuasa', async () => {
    BAD = new Set([TOK('c2_5')]);
    await call('pushRegister', 'C2', { token: TOK('c2_5'), role: 'customer' });
    await trig('pushOnVorder', { v: 'V1', id: 'mk002' }, { status: 'baru', customerUid: 'C2' }, { status: 'diterima', customerUid: 'C2' });
    const left = Object.values(await val('push/u/customer/C2')).map((x) => x.t); expect(!left.includes(TOK('c2_5')) && left.length === 9, 'dibuang');
    BAD = new Set(); await db.ref('push/rl').remove();
    const ymd = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10).replace(/-/g, '');
    await db.ref('push/rl/' + ymd + '/C1').set(80); SENT.length = 0;
    await trig('pushOnVorder', { v: 'V1', id: 'mk003' }, { status: 'baru', customerUid: 'C1' }, { status: 'diterima', customerUid: 'C1' });
    expect(SENT.length === 0, 'had dicapai');
  });
  await T('Ralat FCM tidak menjejaskan operasi (pencetus tidak membaling)', async () => {
    pushLib._setSender(async () => { throw new Error('FCM down'); }); await db.ref('push/rl').remove();
    const r = await trig('pushOnVorder', { v: 'V1', id: 'mk004' }, { status: 'baru', customerUid: 'C1' }, { status: 'diterima', customerUid: 'C1' });
    expect(Array.isArray(r), 'selesai tanpa ralat');
    pushLib._setSender(async (m) => { SENT.push(m); return { responses: m.tokens.map(() => ({ success: true })) }; });
  });
  await T('Admin: status (bilangan peranti), ujian ke peranti sendiri; HENTI suis → tiada push', async () => {
    await call('pushRegister', 'A1', { token: TOK('adm'), role: 'admin' }, ADMIN);
    const s = await call('adminPush', 'A1', {}, ADMIN); expect(s.accounts.rider === 1 && s.mine === 1 && s.today.sent > 0, JSON.stringify(s));
    SENT.length = 0; const t = await call('adminPush', 'A1', { op: 'test' }, ADMIN); expect(t.sent === 1 && SENT[0].tokens[0] === TOK('adm'), 'ujian');
    await flag('pushTelefon', false); SENT.length = 0;
    await trig('pushOnVorder', { v: 'V1', id: 'mk005' }, null, { status: 'baru', customerUid: 'C1' });
    expect(SENT.length === 0, 'suis mati');
    expect((await val('ledger')) === null && (await val('orders/ordPush001/status')) === 'baru', 'pencetus tidak menulis pesanan/ledger');
  });

  await T('Notis Kedai Baharu: suis MATI senyap; sekali sahaja setiap kedai; kedai lulus/gantung/tiada rekod tidak dihantar; gagal → dicuba semula', async () => {
    const go = (u) => call('vendorBaharu', u, {});
    await db.ref('push/u/admin').set(null); BAD = new Set(); SENT.length = 0;
    await db.ref('vendors').update({ VB1: { shop: 'Warung\n Baharu', name: 'X', phone: '0123' }, VB2: { shop: 'Lulus', approved: true }, VB3: { shop: 'Gantung', approved: false } });
    await fails(go(null), 'unauthenticated');
    expect((await go('VB1')).sent === false && SENT.length === 0, 'suis mati');
    await flag('notisKedaiBaru', true); await flag('pushTelefon', true);
    expect((await go('VB1')).sent === false && (await val('push/adm/vendor/VB1')) === null, 'tiada telefon Admin → tanda tidak kekal');
    await call('pushRegister', 'A1', { token: TOK('adm9'), role: 'admin' }, ADMIN);
    const r = await Promise.all([go('VB1'), go('VB1'), go('VB1')]);
    expect(r.filter((x) => x.sent).length === 1 && SENT.length === 1, 'serentak: ' + JSON.stringify(r) + SENT.length);
    const d = SENT[0].data; expect(/^Warung Baharu baru mendaftar/.test(d.body) && !/0123/.test(JSON.stringify(d)) && /admin\.html\?tab=vendor&f=wait$/.test(d.url), JSON.stringify(d));
    expect((await go('VB1')).sent === false && (await go('VB2')).sent === false && (await go('VB3')).sent === false && (await go('TIADA')).sent === false && SENT.length === 1, 'tiada ulangan');
  });

  for (const r of results) console.log(r[0], '|', r[1], r[2] ? '\n      → ' + r[2] : '');
  const pass = results.filter((r) => r[0] === 'PASS').length;
  console.log(`JUMLAH PUSH: ${pass}/${results.length} PASS`);
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
