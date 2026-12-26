/* Ujian 🚦 Had Pesanan Kedai + 🏷️ Tag Makanan + 🧾 Resit Pesanan Rasmi — Emulator (demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const established = (uid) => db.ref().update({ ['orders/estDone' + uid + 'x/status']: 'selesai', ['orders/estDone' + uid + 'x/customerUid']: uid, ['custOrders/' + uid + '/estDone' + uid + 'x']: { k: 'o', pay: 'cash', at: 1 } });
let seq = 0;
const order = async (cust, vendor, items, extra) => {
  const orderId = 'ordHP' + String(++seq).padStart(5, '0') + 'x';
  await db.ref('ratelimit/mk_' + cust).remove(); await established(cust);
  await call('createMarketplaceOrder', cust, Object.assign({ vendorUid: vendor, orderId, delivery: false,
    order: { items, pay: 'cash', name: 'Pelanggan Ujian', phone: '0123456789' } }, extra || {}));
  return orderId;
};
const V = 'vendorHadPesanan01';

(async () => {
  await db.ref().set({
    vshops: { [V]: { name: 'Kedai Had', open: true, lat: 6.1, lng: 102.2, addr: 'Jalan Ujian 1' } },
    vendors: { [V]: { approved: true } },
    vmenu: { [V]: { nasi: { n: 'Nasi Ayam', p: 6, tg: { h: true, p: true } }, teh: { n: 'Teh Ais', p: 2 } } }
  });

  await T('🚦 Suis MATI / had 0 → pesanan berjalan seperti biasa', async () => {
    await db.ref('vshops/' + V + '/maxAktif').set(1);
    await order('cA', V, [{ id: 'nasi', q: 1 }]); await order('cB', V, [{ id: 'nasi', q: 1 }]);
    expect((await call('kedaiSibuk', null, { op: 'status', v: V })).enabled === false, 'suis mati');
  });

  await T('🚦 Vendor tetapkan had melalui pelayan (0–50 sahaja; Vendor diluluskan sahaja)', async () => {
    await flag('hadPesanan', true);
    await fails(call('kedaiSibuk', 'bukanVendor1', { op: 'set', max: 2 }), 'permission-denied');
    await fails(call('kedaiSibuk', V, { op: 'set', max: 99 }), 'invalid-argument');
    const r = await call('kedaiSibuk', V, { op: 'set', max: 3 });
    expect(r.max === 3 && r.aktif === 2 && (await val('vshops/' + V + '/maxAktif')) === 3, JSON.stringify(r));
  });

  await T('🚦 Had dicapai → pesanan baharu DITOLAK sebelum apa-apa ditempah; status awam "sibuk"', async () => {
    await order('cC', V, [{ id: 'teh', q: 1 }]);
    expect((await call('kedaiSibuk', null, { op: 'status', v: V })).sibuk === true, 'sibuk');
    const before = Object.keys((await val('vorders/' + V)) || {}).length;
    await db.ref('ratelimit/mk_cD').remove(); await established('cD');
    await fails(call('createMarketplaceOrder', 'cD', { vendorUid: V, orderId: 'ordHPtolak01x', delivery: false, order: { items: [{ id: 'teh', q: 1 }], pay: 'cash', name: 'Pelanggan Ujian', phone: '0123456789' } }), 'resource-exhausted', /sibuk/);
    expect(Object.keys((await val('vorders/' + V)) || {}).length === before && !(await val('mkIndex/ordHPtolak01x')) && !(await val('ratelimit/mk_cD')), 'tiada kesan sampingan');
  });

  await T('🚦 Pesanan yang Rider sudah ambil / selesai / batal / lama (>3 jam) tidak dikira → kedai dibuka semula', async () => {
    const L = (await val('vorders/' + V)) || {}, ids = Object.keys(L);
    await db.ref('vorders/' + V + '/' + ids[0] + '/riderStatus').set('diambil');
    expect((await call('kedaiSibuk', null, { op: 'status', v: V })).sibuk === false, 'masih sibuk selepas Rider ambil');
    await db.ref('vorders/' + V + '/' + ids[0] + '/riderStatus').remove();
    await db.ref('vorders/' + V + '/' + ids[1] + '/status').set('selesai');
    expect((await call('kedaiSibuk', null, { op: 'status', v: V })).sibuk === false, 'selesai dikira');
    await db.ref('vorders/' + V + '/' + ids[1] + '/status').set('baru');
    await db.ref('vorders/' + V + '/' + ids[1] + '/createdAt').set(Date.now() - 4 * 3600e3);
    expect((await call('kedaiSibuk', null, { op: 'status', v: V })).sibuk === false, 'pesanan lama dikira');
    await order('cD', V, [{ id: 'teh', q: 1 }]);
  });

  // ---------------- Resit ----------------
  let rid;
  await T('🧾 Suis MATI → tiada; belum selesai ditolak; bukan pemilik ditolak', async () => {
    rid = await order('cE', V, [{ id: 'nasi', q: 2 }, { id: 'teh', q: 1 }]).catch(async (e) => { await call('kedaiSibuk', V, { op: 'set', max: 0 }); return order('cE', V, [{ id: 'nasi', q: 2 }, { id: 'teh', q: 1 }]); });
    expect((await call('resit', 'cE', { op: 'get', orderId: rid })).enabled === false, 'suis mati');
    await flag('resitRasmi', true);
    await fails(call('resit', 'cE', { op: 'get', orderId: rid }), 'failed-precondition', /selesai/);
    await fails(call('resit', 'cX', { op: 'get', orderId: rid }), 'permission-denied');
  });

  await T('🧾 Resit pesanan selesai: harga = harga pelanggan pelayan (cp); jumlah = jumlah pesanan; TIADA markup/harga Vendor/komisen terdedah', async () => {
    await db.ref('vorders/' + V + '/' + rid + '/status').set('selesai');
    const o = await val('vorders/' + V + '/' + rid), r = (await call('resit', 'cE', { op: 'get', orderId: rid })).resit;
    const exp = Object.values(o.items).reduce((a, x) => a + x.cp * x.q, 0);
    expect(Math.abs(r.kasar - exp) < 0.011 && Math.abs(r.jumlah - o.total) < 0.011 && r.diskaun === 0 && r.upah === 0 && r.items.length === 2 && r.kedai === 'Kedai Had', JSON.stringify(r));
    const s = JSON.stringify(r);
    expect(!/markup|komisen|commission|"p":|vendor/i.test(s), 'medan dalaman terdedah: ' + s);
  });

  await T('🧾 Penghantaran yang Rider selesaikan juga layak; pesanan batal tidak', async () => {
    await db.ref('vorders/' + V + '/' + rid).update({ status: 'siap', riderStatus: 'selesai' });
    expect((await call('resit', 'cE', { op: 'get', orderId: rid })).resit, 'rider selesai');
    await db.ref('vorders/' + V + '/' + rid + '/status').set('batal');
    await fails(call('resit', 'cE', { op: 'get', orderId: rid }), 'failed-precondition');
  });

  await T('🏷️ Tag makanan disimpan pada menu Vendor & tidak menjejaskan harga pelayan', async () => {
    const MK = require('../marketplace');
    const a = MK.priceCart({ nasi: { n: 'Nasi', p: 6, tg: { h: true } } }, { x: { id: 'nasi', q: 1 } }, {}), b = MK.priceCart({ nasi: { n: 'Nasi', p: 6 } }, { x: { id: 'nasi', q: 1 } }, {});
    expect(a.total === b.total && (await val('vmenu/' + V + '/nasi/tg/h')) === true, 'tag');
  });

  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log('\nJUMLAH HAD PESANAN + TAG + RESIT: ' + pass + '/' + results.length + ' PASS (emulator sahaja — bukan bukti LIVE)');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
