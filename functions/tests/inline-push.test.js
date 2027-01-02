/* Ujian NOTIFIKASI SEBARIS (backend Vercel tiada pencetus RTDB) — Firebase Emulator (projek demo-*, TIADA produksi).
   Kod functions/index.js SEBENAR dengan MYRIDERKU_INLINE_PUSH=1 (sama seperti VERCEL=1). Callable dipanggil melalui .run()
   seperti /api/call di Vercel. FCM distub (tiada emulator FCM).
   firebase emulators:exec --only auth,database --project demo-myriderku "node functions/tests/inline-push.test.js" */
'use strict';
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FUNCTIONS_EMULATOR = 'true';
process.env.MYRIDERKU_INLINE_PUSH = '1';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true',
  AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN' });

const fs = require('fs');
const fn = require('../index.js');
const pushLib = require('../push');
const { getDatabase } = require('firebase-admin/database');
const db = getDatabase();
const ADMIN = { email: fs.readFileSync(__dirname + '/../index.js', 'utf8').match(/ADMIN_EMAIL = "([^"]+)"/)[1], email_verified: true };
const results = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && (e.stack || e.message) || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const call = (name, uid, data, token) => fn[name].run({ auth: uid ? { uid, token: token || {} } : null, data: data || {}, rawRequest: { headers: {} } });
const fails = async (p, code) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ${e.code} ≠ ${code}: ${e.message}`); return e; } throw new Error('sepatutnya gagal'); };
const val = async (p) => (await db.ref(p).once('value')).val();
const TOK = (n) => 'fcmToken_' + n + '_' + 'x'.repeat(140);
let SENT = [], FAIL_FCM = false;
pushLib._setSender(async (m) => { if (FAIL_FCM) throw new Error('FCM down'); SENT.push(m); return { responses: m.tokens.map(() => ({ success: true })) }; });
const to = (t) => SENT.filter((m) => m.tokens.includes(t));
const near = { lat: 6.1254, lng: 102.2381 };

(async () => {
  const now = Date.now();
  await db.ref().set(null);
  await db.ref('settings/features/waktuOperasi').set({ on: false, by: 'ujian', at: Date.now() });   // 🕖 lalai kini HIDUP; ujian ini bukan tentang waktu operasi → bebas jam
  await db.ref().update({
    'publicConfig/walletMinCash': 10,
    'customers/C1': { phone: '60123456789', phoneVerified: true, profileComplete: true, name: 'Aiman Ujian', address: 'Jalan Ujian 1', status: 'active', createdAt: now - 30 * 86400000 },
    'riders/R1': { approved: true, online: true, name: 'Rider Satu', phone: '011', plate: 'DAA1', wallet: 100, walletReserved: 0, lat: 6.126, lng: 102.239, t: now },
    'riders/R4': { approved: true, online: true, name: 'Rider Jauh', wallet: 100, walletReserved: 0, lat: 5.40, lng: 103.10, t: now },
    'vendors/V1': { approved: true, name: 'Kedai Ujian', createdAt: now, wallet: 0 },
    'vshops/V1': { name: 'Kedai Ujian', addr: 'Jalan Kedai', lat: 6.127, lng: 102.240, open: true },
    'vmenu/V1': { m1: { n: 'Nasi Kerabu', p: 8, on: true }, m2: { n: 'Set Keluarga', p: 25, pp: 22, on: true, st: 5 } },
    'custOrders/C1/ordOLD0001': { at: now - 86400000, k: 'o', pay: 'cash' }, 'orders/ordOLD0001': { status: 'selesai', customerUid: 'C1' },   // pelanggan lama (bukan had tunai akaun baharu)
    'settings/push/vapidKey': 'B' + 'A'.repeat(86), 'settings/features/pushTelefon': { on: true, by: 'ujian', at: now },
  });
  await call('pushRegister', 'C1', { token: TOK('c1'), role: 'customer' });
  await call('pushRegister', 'R1', { token: TOK('r1'), role: 'rider' });
  await call('pushRegister', 'R4', { token: TOK('r4'), role: 'rider' });
  await call('pushRegister', 'V1', { token: TOK('v1'), role: 'vendor' });
  await call('pushRegister', 'A1', { token: TOK('adm'), role: 'admin' }, ADMIN);

  const O1 = 'ordINLINE001';
  await T('Customer buat pesanan → Rider TERDEKAT dapat "Tawaran pesanan baharu" (Rider jauh tidak) + Admin dapat "Pesanan baharu"', async () => {
    SENT = [];
    const r = await call('createCustomerOrder', 'C1', { orderId: O1, contact: { phone: '0123456789', recv: 'Penerima' }, order: { km: 7.4, vehicle: 'Motor', service: 'Bungkusan / Pos', pay: 'cash', itemEst: 0, pick: { ...near, addr: 'Pickup A' }, drop: { lat: 6.13, lng: 102.25, addr: 'Drop B' } } });
    expect(r.ok && r.orderId === O1, JSON.stringify(r));
    expect((await val('dispatch/' + O1 + '/candidates/R1')) > 0, 'dispatch ditulis sebelum jawapan (ditunggu)');
    const rm = to(TOK('r1')); expect(rm.length === 1 && /Tawaran pesanan baharu/.test(rm[0].data.title) && /rider\.html$/.test(rm[0].data.url), JSON.stringify(SENT.map((m) => m.data.title)));
    expect(to(TOK('r4')).length === 0, 'Rider jauh tidak dimaklumkan');
    const ra = JSON.parse(rm[0].data.acts || '[]'); expect(ra.length === 1 && /Lihat tawaran/.test(ra[0].t) && /rider\.html$/.test(ra[0].u), '🖼️ butang notis Rider: ' + rm[0].data.acts);
    const am = to(TOK('adm')); expect(am.length === 1 && /Pesanan baharu/.test(am[0].data.title) && /admin\.html$/.test(am[0].data.url), 'admin');
    expect(to(TOK('c1')).length === 0, 'pelanggan tidak dapat push semasa tempah');
  });
  await T('Rider terima pesanan → Customer dapat "Rider dalam perjalanan" (pautan jejak)', async () => {
    SENT = [];
    await call('acceptOrder', 'R1', { orderId: O1 });
    const cm = to(TOK('c1')); expect(cm.length === 1 && /Rider dalam perjalanan/.test(cm[0].data.title) && /customer-track\.html\?id=ordINLINE001$/.test(cm[0].data.url), JSON.stringify(SENT.map((m) => m.data.title)));
    expect(/Jejak pesanan/.test(cm[0].data.acts || '') && !cm[0].data.img && !cm[0].data.who, '🖼️ butang Jejak; tiada gambar bila tiada sumber: ' + JSON.stringify(cm[0].data));
  });
  await T('Rider ambil barang → Customer dapat "Barang telah diambil"', async () => {
    SENT = [];
    await call('riderUpdateOrderStatus', 'R1', { orderId: O1, action: 'pickup' });
    expect(to(TOK('c1')).some((m) => /diambil/.test(m.data.title)), JSON.stringify(SENT.map((m) => m.data.title)));
  });
  await T('Panggilan yang GAGAL tanpa perubahan → tiada push; perubahan bukan status (cth. lokasi) → tiada push', async () => {
    SENT = [];
    await fails(call('acceptOrder', 'R4', { orderId: O1 }));
    await call('riderPublishLocation', 'R1', { orderId: O1, lat: 6.127, lng: 102.24 }).catch(() => {});
    expect(SENT.length === 0, JSON.stringify(SENT.map((m) => m.data.title)));
  });

  const MK = 'mkINLINE0001';
  await T('Customer beli di kedai → Vendor dapat "Pesanan baharu" + Admin "Pesanan kedai baharu"', async () => {
    SENT = [];
    await call('createMarketplaceOrder', 'C1', { vendorUid: 'V1', orderId: MK, delivery: true, order: { name: 'Aiman Ujian', phone: '0123456789', pay: 'cash', total: 33.2, addr: 'Rumah Aiman', lat: 6.13, lng: 102.25, notes: '[HANTAR] [#U=5.00;K=3;S=0.00] tiada pedas', items: { i0: { id: 'm1', q: 1 }, i1: { id: 'm2', q: 1 } } } });
    const vm = to(TOK('v1')); expect(vm.length === 1 && /Pesanan baharu/.test(vm[0].data.title) && /vendor\.html$/.test(vm[0].data.url), JSON.stringify(SENT.map((m) => m.data.title)));
    expect(to(TOK('adm')).some((m) => /Pesanan kedai baharu/.test(m.data.title)), 'admin kedai');
  });
  await T('Vendor terima pesanan → Customer dapat "Kedai sedang menyediakan"', async () => {
    SENT = [];
    await db.ref('vshops/V1/img').set('https://res.cloudinary.com/demo/image/upload/kedai.jpg');
    await call('updateVendorOrderStatus', 'V1', { orderId: MK, action: 'accept', prepMinutes: 15 });
    { const sp = +(await db.ref('orders/' + MK + '/siapPada').once('value')).val(); expect(Math.abs(sp - Date.now() - 15 * 60000) < 60000, 'siapPada = masa terima + 15 minit'); }
    const km = to(TOK('c1')).find((m) => /Kedai sedang menyediakan/.test(m.data.title) && /customer-shop\.html\?v=V1&o=mkINLINE0001$/.test(m.data.url));
    expect(km, JSON.stringify(SENT.map((m) => m.data.title)));
    expect(km.data.who === 'https://res.cloudinary.com/demo/image/upload/kedai.jpg' && /Lihat pesanan/.test(km.data.acts) && Object.values(km.data).every((v) => typeof v === 'string'), '🖼️ logo kedai + butang; semua medan data FCM rentetan: ' + JSON.stringify(km.data));
    await db.ref('vshops/V1/img').set('javascript:alert(1)');
  });
  await T('Customer hantar mesej Chat Sokongan → Admin dapat notifikasi dengan pautan ke perbualan', async () => {
    SENT = [];
    await call('support', 'C1', { op: 'send', as: 'customer', text: 'Pesanan saya lambat, tolong semak.' });
    const am = to(TOK('adm')); expect(am.length === 1 && /admin-sokongan\.html\?uid=C1&role=customer$/.test(am[0].data.url) && /lambat/.test(am[0].data.body), JSON.stringify(am.map((m) => m.data)));
  });
  await T('FCM rosak → operasi asal tetap berjaya (push tidak pernah menggagalkan fungsi)', async () => {
    FAIL_FCM = true;
    const r = await call('updateVendorOrderStatus', 'V1', { orderId: MK, action: 'check', item: 'i0' });
    FAIL_FCM = false;
    expect(r && r.ok !== false, JSON.stringify(r));
  });
  await T('Suis pushTelefon MATI → tiada push langsung (fail-closed), fungsi tetap berjaya', async () => {
    await db.ref('settings/features/pushTelefon').set({ on: false, by: 'ujian', at: Date.now() });
    SENT = [];
    await call('updateVendorOrderStatus', 'V1', { orderId: MK, action: 'check', item: 'i1' });
    await call('support', 'C1', { op: 'send', as: 'customer', text: 'Satu lagi soalan.' }).catch(() => {});
    expect(SENT.length === 0, 'tiada push');
  });

  for (const r of results) console.log(r[0], '|', r[1], r[2] ? '\n      → ' + r[2] : '');
  const pass = results.filter((r) => r[0] === 'PASS').length;
  console.log(`JUMLAH PUSH SEBARIS: ${pass}/${results.length} PASS`);
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
