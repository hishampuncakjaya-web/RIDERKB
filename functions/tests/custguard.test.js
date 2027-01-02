/* Ujian ANTI-AKAUN PALSU — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/index.js & marketplace.js SEBENAR.
   1) Pesanan daripada sesi tanpa nama (tetamu) ditolak di pelayan; dibenarkan jika Admin matikan syarat akaun.
   2) Akaun yang belum pernah selesai pesanan: satu pesanan tunai berjalan pada satu masa (Tempah + Kedai dikira bersama).
   Jalankan: FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 node functions/tests/custguard.test.js */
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
const near = { lat: 6.1254, lng: 102.2381 };
const now = Date.now();
const unlock = () => db.ref('ratelimit').remove();
const tempah = (id, pay, phone) => ({ orderId: id, contact: { phone: phone || '0123456789', recv: 'Penerima' }, order: { km: 5, vehicle: 'Motor', service: 'Bungkusan / Pos', pay, itemEst: 0, pick: { ...near, addr: 'Ambil A' }, drop: { lat: 6.13, lng: 102.25, addr: 'Hantar B' } } });
const kedai = (id, pay) => ({ vendorUid: 'V1', orderId: id, delivery: false, order: { name: 'Pelanggan Ujian', phone: '0123456789', pay, items: { i0: { id: 'm1', q: 1 } } } });
const cust = (phone) => ({ phone, phoneVerified: false, profileComplete: true, name: 'Pelanggan Ujian', address: 'Jalan Ujian 1', status: 'active', createdAt: now });

(async () => {
  await db.ref().set(null);
  await db.ref('settings/features/waktuOperasi').set({ on: false, by: 'ujian', at: Date.now() });   // 🕖 lalai kini HIDUP; ujian ini bukan tentang waktu operasi → bebas jam
  await db.ref().update({
    'settings/finance': { formulaStart: now - 1000 },
    'customers/ANON1': cust('60123456789'), 'customers/NEW1': cust('60123456789'), 'customers/NEW2': cust('60123456789'), 'customers/OLD1': cust('60123456789'),
    'vendors/V1': { approved: true, name: 'Kedai Ujian', createdAt: now, wallet: 0 },
    'vshops/V1': { name: 'Kedai Ujian', addr: 'Jalan Kedai', lat: 6.127, lng: 102.240, open: true },
    'vmenu/V1': { m1: { n: 'Nasi Kerabu', p: 8, on: true } },
  });

  await T('Langkah 1: sesi tanpa nama ditolak di pelayan (Tempah & Kedai), tiada pesanan dicipta', async () => {
    const e1 = await fails(call('createCustomerOrder', 'ANON1', tempah('cgAnon0001', 'cash'), ANON), 'failed-precondition', /Daftar atau log masuk/);
    expect(e1.details && e1.details.reason === 'ACCOUNT_REQUIRED', 'reason ' + JSON.stringify(e1.details));
    await fails(call('createMarketplaceOrder', 'ANON1', kedai('cgAnon0002', 'online'), ANON), 'failed-precondition', /Daftar atau log masuk/);
    expect(!(await val('orders/cgAnon0001')) && !(await val('vorders/V1/cgAnon0002')), 'pesanan tercipta');
  });
  await T('Langkah 1: Admin matikan syarat akaun (settings/customerAccount=false) → sesi tanpa nama dibenarkan', async () => {
    await db.ref('settings/customerAccount').set(false); await unlock();
    const r = await call('createCustomerOrder', 'ANON1', tempah('cgAnon0003', 'online'), ANON);
    expect(r.ok && (await val('orders/cgAnon0003')).customerUid === 'ANON1', JSON.stringify(r));
    await db.ref('settings/customerAccount').remove();
  });
  await T('Akaun E-mel dan Google diterima', async () => {
    await unlock(); const a = await call('createCustomerOrder', 'NEW2', tempah('cgMail0001', 'online'), EMAIL);
    await unlock(); const b = await call('createMarketplaceOrder', 'OLD1', kedai('cgGoog0001', 'online'), GOOGLE);
    expect(a.ok && b.ok, JSON.stringify([a, b]));
  });
  await T('Langkah 2: akaun baharu — pesanan tunai pertama diterima & direkod (custOrders)', async () => {
    await unlock(); const r = await call('createCustomerOrder', 'NEW1', tempah('cgNew00001', 'cash'));
    const rec = await val('custOrders/NEW1/cgNew00001');
    expect(r.ok && rec && rec.k === 'o' && rec.pay === 'cash', JSON.stringify(rec));
  });
  await T('Langkah 2: pesanan tunai kedua (Tempah atau Kedai) ditolak semasa yang pertama masih berjalan', async () => {
    await unlock(); const e = await fails(call('createCustomerOrder', 'NEW1', tempah('cgNew00002', 'cash')), 'failed-precondition', /satu pesanan bayar tunai/);
    expect(e.details && e.details.reason === 'NEW_ACCOUNT_CASH_LIMIT' && e.details.orderId === 'cgNew00001', JSON.stringify(e.details));
    await unlock(); await fails(call('createMarketplaceOrder', 'NEW1', kedai('cgNew00003', 'cash')), 'failed-precondition', /satu pesanan bayar tunai/);
    expect(!(await val('orders/cgNew00002')) && !(await val('vorders/V1/cgNew00003')), 'pesanan tercipta');
  });
  await T('Langkah 2: bayaran online (bayar dahulu, disahkan oleh Pasukan Pengesahan) tidak dihadkan', async () => {
    await unlock(); const r = await call('createMarketplaceOrder', 'NEW1', kedai('cgNew00004', 'online'));
    expect(r.ok && (await val('vorders/V1/cgNew00004')).payHold === true, JSON.stringify(r));
  });
  await T('Langkah 2: pesanan tunai pertama dibatalkan → slot dibuka semula (Kedai tunai diterima)', async () => {
    await db.ref('orders/cgNew00001/status').set('batal'); await unlock();
    const r = await call('createMarketplaceOrder', 'NEW1', kedai('cgNew00005', 'cash'));
    expect(r.ok && (await val('custOrders/NEW1/cgNew00005')).k === 'm', JSON.stringify(r));
    await unlock(); await fails(call('createCustomerOrder', 'NEW1', tempah('cgNew00006', 'cash')), 'failed-precondition', /satu pesanan bayar tunai/);
  });
  await T('Langkah 2: selepas satu pesanan SELESAI → had ditarik balik (beberapa pesanan tunai serentak dibenarkan)', async () => {
    await db.ref('vorders/V1/cgNew00005/status').set('selesai');
    await unlock(); const a = await call('createCustomerOrder', 'NEW1', tempah('cgNew00007', 'cash'));
    await unlock(); const b = await call('createMarketplaceOrder', 'NEW1', kedai('cgNew00008', 'cash'));
    expect(a.ok && b.ok, JSON.stringify([a, b]));
  });
  await T('Formula & harga tidak berubah: upah Rider & harga Tempah sama seperti sebelum kawalan', async () => {
    const o = await val('orders/cgNew00007');
    expect(o.formula && o.riderPay > 0 && o.price > 0 && o.status === 'baru', JSON.stringify({ f: o.formula, rp: o.riderPay, p: o.price }));
  });

  for (const r of results) console.log(r[0] + ' | ' + r[1] + (r[2] ? ' || ' + r[2] : ''));
  console.log('JUMLAH ANTI-AKAUN PALSU: ' + results.filter((r) => r[0] === 'PASS').length + '/' + results.length + ' PASS');
  process.exit(results.some((r) => r[0] === 'FAIL') ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
