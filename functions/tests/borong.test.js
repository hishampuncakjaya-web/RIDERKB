/* Ujian 🏭 Pasar Borong Tempatan — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const BO = (uid, data, tok) => call('borong', uid, data, tok);
let seq = 0;
const established = (uid) => db.ref().update({ ['orders/estDone' + uid + 'x/status']: 'selesai', ['orders/estDone' + uid + 'x/customerUid']: uid, ['custOrders/' + uid + '/estDone' + uid + 'x']: { k: 'o', pay: 'cash', at: 1 } });
const ORD = async (cust, v, items, o) => {
  o = o || {}; const orderId = 'ordBO' + String(++seq).padStart(5, '0') + 'x', km = 4, veh = o.veh || 'Motor', fee = fin.deliveryFare(km, veh);
  await db.ref('ratelimit/mk_' + cust).remove(); await established(cust);
  const r = await call('createMarketplaceOrder', cust, { vendorUid: v, orderId, delivery: true, borong: o.borong !== false, voucher: o.voucher,
    order: { items, pay: o.pay || 'online', name: 'Kedai Runcit Pak Ali', phone: '0123456789', addr: 'Kedai Pak Ali, Kota Bharu', lat: 6.13, lng: 102.25, notes: '[HANTAR] [#U=' + fee.toFixed(2) + ';K=' + km + ';S=0.00] stok kedai' } });
  return { orderId, r, fee };
};
(async () => {
  await db.ref().set(null);
  await db.ref('settings/features/waktuOperasi').set({ on: false, by: 'ujian', at: Date.now() });   // 🕖 ujian ini bukan tentang waktu operasi → bebas jam
  await db.ref().update({
    'vendors/SUPP01': { name: 'Borong A', shop: 'Pemborong A', approved: true, wallet: 0 }, 'vshops/SUPP01': { name: 'Pemborong A', addr: 'Jalan Industri, Kota Bharu', lat: 6.12, lng: 102.24, open: false },
    'vendors/SUPP02': { name: 'Borong B', shop: 'Pemborong B', approved: true }, 'vshops/SUPP02': { name: 'Pemborong B', addr: 'Kota Bharu', lat: 6.115, lng: 102.245, open: true },
    'vendors/KEDAI1': { name: 'Kedai Biasa', shop: 'Kedai Biasa', approved: false },
    'customers/BUY001': { name: 'Pak Ali', phone: '60123456789', profileComplete: true, status: 'active', createdAt: now - 90 * 24 * H },
    'customers/BUY002': { name: 'Mak Som', phone: '60123450000', profileComplete: true, status: 'active', createdAt: now - 90 * 24 * H },
  });
  const W0 = JSON.stringify(await val('vendors/SUPP01/wallet'));
  await T('Suis MATI: Pasar Borong ditutup; pesanan borong ditolak', async () => {
    await fails(BO('BUY001', { op: 'senarai' }), 'failed-precondition', /belum dibuka/);
    expect((await BO('BUY001', { op: 'info' })).on === false, 'info');
  });
  await flag('pasarBorong', true);
  await T('Daftar pembekal: Vendor diluluskan sahaja, SSM sah; Admin Lulus / Tolak dengan sebab', async () => {
    await fails(BO('KEDAI1', { op: 'daftar', ssm: '202301234567', nama: 'Kedai X', jenis: 'Pemborong' }), 'failed-precondition', /diluluskan/);
    await fails(BO('SUPP01', { op: 'daftar', ssm: '12', nama: 'Borong A Sdn Bhd', jenis: 'Pemborong' }), 'invalid-argument', /SSM/);
    await BO('SUPP01', { op: 'daftar', ssm: '202301234567', nama: 'Borong A Sdn Bhd', jenis: 'Pemborong' });
    await BO('SUPP02', { op: 'daftar', ssm: 'JM0123456-X', nama: 'Pengilang B', jenis: 'Pengilang' });
    await fails(BO('SUPP01', { op: 'daftar', ssm: '202301234567', nama: 'Borong A', jenis: 'Pemborong' }), 'failed-precondition', /disemak/);
    await fails(BO('SUPP01', { op: 'item', n: 'Gula', unit: 'Guni 50kg', cat: 'Makanan kering & runcit', tiers: [{ q: 1, p: 150 }] }), 'permission-denied');
    await fails(BO('SUPP01', { op: 'a_lulus', uid: 'SUPP01' }), 'permission-denied');
    const L = await BO('A1', { op: 'a_senarai' }, ADMIN); expect(L.list.length === 2, 'senarai ' + L.list.length);
    await BO('A1', { op: 'a_lulus', uid: 'SUPP01' }, ADMIN); await BO('A1', { op: 'a_lulus', uid: 'SUPP02' }, ADMIN);
    expect((await BO('SUPP01', { op: 'saya' })).status === 'lulus', 'status');
  });
  let I1, I2;
  await T('Produk borong: unit pek wajib, tier harga disahkan (kuantiti naik → harga sama/turun), MOQ = tier pertama', async () => {
    await fails(BO('SUPP01', { op: 'item', n: 'Air Mineral 500ml', unit: 'Karton 24 botol', cat: 'Minuman', tiers: [{ q: 5, p: 12 }, { q: 10, p: 13 }] }), 'invalid-argument', /harga sama atau lebih rendah/);
    await fails(BO('SUPP01', { op: 'item', n: 'Air', unit: 'x', cat: 'Minuman', tiers: [{ q: 5, p: 12 }] }), 'invalid-argument');
    I1 = (await BO('SUPP01', { op: 'item', n: 'Air Mineral 500ml', unit: 'Karton 24 botol', cat: 'Minuman', tiers: [{ q: 5, p: 12 }, { q: 10, p: 11 }, { q: 50, p: 10 }] })).id;
    I2 = (await BO('SUPP01', { op: 'item', n: 'Beras Wangi', unit: 'Guni 10kg', cat: 'Makanan kering & runcit', tiers: [{ q: 2, p: 38 }], kereta: true })).id;
    const k = await BO('BUY001', { op: 'kedai', v: 'SUPP01' });
    const a = k.items.find((x) => x.id === I1); expect(a.moq === 5 && a.tiers.length === 3 && k.items.length === 2, JSON.stringify(k.items));
    const L = (await BO('BUY001', { op: 'senarai' })).list; expect(L.length === 1 && L[0].v === 'SUPP01' && L[0].produk === 2 && L[0].dari === 10, JSON.stringify(L));   // SUPP02 tiada produk → tidak disenaraikan
  });
  await T('Pesanan borong: bayar online sahaja, MOQ dikuatkuasa, harga tier ikut kuantiti; markup formula sedia ada; kedai "tutup" runcit tetap terima borong', async () => {
    let x = await ORD('BUY001', 'SUPP01', [{ id: I1, q: 12 }], { pay: 'cash' }).catch((e) => e); expect(/Bayar Online/.test(x.message), x.message);
    x = await ORD('BUY001', 'SUPP01', [{ id: I1, q: 3 }]).catch((e) => e); expect(/minimum/.test(x.message) && /5 Karton/.test(x.message), x.message);
    x = await ORD('BUY001', 'SUPP01', [{ id: I1, q: 12 }], { voucher: 'ABC' }).catch((e) => e); expect(/Baucar/.test(x.message), x.message);
    const { orderId, fee } = await ORD('BUY001', 'SUPP01', [{ id: I1, q: 12 }]);
    const o = await val('vorders/SUPP01/' + orderId), it = Object.values(o.items)[0];
    expect(it.p === 11 && it.q === 12 && /Karton 24 botol/.test(it.n), JSON.stringify(it));
    expect(o.sub === 132 && o.markup === r2x(Math.max(1, 1.1) * 12) && o.total === r2x(132 + o.markup), 'sub/markup ' + o.sub + '/' + o.markup + '/' + o.total);
    expect(o.borong && o.vehicle === 'Motor' && o.fee === fee && o.payHold && /BORONG/.test(o.notes) && /^\[HANTAR\] \[#U=/.test(o.notes), JSON.stringify({ b: o.borong, v: o.vehicle, f: o.fee, n: o.notes }));
    const big = await ORD('BUY001', 'SUPP01', [{ id: I1, q: 60 }]);
    expect(Object.values((await val('vorders/SUPP01/' + big.orderId)).items)[0].p === 10, 'tier 50+');
  });
  await T('Produk bertanda besar → tambang Kereta sedia ada; job Rider dicipta sebagai Kereta, tambang Kereta biasa', async () => {
    let x = await ORD('BUY001', 'SUPP01', [{ id: I2, q: 2 }]).catch((e) => e); expect(/berubah/.test(x.message), 'tambang Motor patut ditolak: ' + x.message);
    const { orderId, fee } = await ORD('BUY001', 'SUPP01', [{ id: I2, q: 2 }], { veh: 'Kereta' });
    const o = await val('vorders/SUPP01/' + orderId); expect(o.vehicle === 'Kereta' && fee === fin.deliveryFare(4, 'Kereta') && o.fee === fee, JSON.stringify([o.vehicle, o.fee, fee]));
    const mk = require('../marketplace')(db, () => 'x', () => false, {});
    const r = await mk.createDeliveryForMarketplace('SUPP01', orderId);
    const jobs = Object.values((await val('orders')) || {}).filter((j) => j.marketplace && j.marketplace.ref === o.ref);
    expect(r.created !== false && jobs.length === 1 && jobs[0].vehicle === 'Kereta' && jobs[0].fare === fin.deliveryFare(4, 'Kereta') && jobs[0].service === 'Bungkusan / Pos' && jobs[0].need === 0, JSON.stringify(jobs[0] && { v: jobs[0].vehicle, f: jobs[0].fare, s: jobs[0].service, n: jobs[0].need }));
  });
  let RQ;
  await T('Minta Sebut Harga: pembeli siar; pembekal lain nampak & sebut harga; pembeli nampak sebut harga termurah dahulu', async () => {
    await fails(BO('BUY001', { op: 'rfq', n: 'Telur', unit: 'Papan 30 biji', qty: 0 }), 'invalid-argument');
    RQ = (await BO('BUY001', { op: 'rfq', n: 'Telur Gred A', unit: 'Papan 30 biji', qty: 40, area: 'kota-bharu', cat: 'Sayur, buah & basah', note: 'Hantar setiap Isnin' })).id;
    const L = (await BO('SUPP02', { op: 'rfqBuka' })).list; expect(L.length === 1 && L[0].id === RQ && L[0].areaN === 'Kota Bharu', JSON.stringify(L));
    await fails(BO('BUY002', { op: 'quote', id: RQ, p: 10 }), 'permission-denied');
    await fails(BO('SUPP02', { op: 'quote', id: RQ, p: 11, moq: 99 }), 'invalid-argument', /minimum/);
    await BO('SUPP02', { op: 'quote', id: RQ, p: 11.5, moq: 20, days: 1, note: 'Dari ladang' });
    await BO('SUPP01', { op: 'quote', id: RQ, p: 12, moq: 40, days: 2 });
    const M = (await BO('BUY001', { op: 'rfqSaya' })).list[0];
    expect(M.quotes.length === 2 && M.quotes[0].v === 'SUPP02' && M.quotes[0].p === 11.5 && M.quotes[0].nama === 'Pengilang B', JSON.stringify(M.quotes));
  });
  await T('Terima sebut harga → item PERIBADI pada harga dipersetujui: hanya pembeli itu nampak & boleh pesan', async () => {
    await fails(BO('BUY002', { op: 'terima', id: RQ, v: 'SUPP02' }), 'not-found');
    const r = await BO('BUY001', { op: 'terima', id: RQ, v: 'SUPP02' });
    await fails(BO('BUY001', { op: 'terima', id: RQ, v: 'SUPP01' }), 'failed-precondition', /ditutup/);
    expect((await BO('BUY002', { op: 'kedai', v: 'SUPP02' })).items.length === 0, 'pembeli lain nampak item peribadi');
    const mine = (await BO('BUY001', { op: 'kedai', v: 'SUPP02' })).items; expect(mine.length === 1 && mine[0].priv && mine[0].tiers[0].p === 11.5 && mine[0].moq === 20, JSON.stringify(mine));
    const x = await ORD('BUY002', 'SUPP02', [{ id: r.itemId, q: 20 }]).catch((e) => e); expect(/tidak lagi tersedia/.test(x.message), x.message);
    const { orderId } = await ORD('BUY001', 'SUPP02', [{ id: r.itemId, q: 25 }]);
    const it = Object.values((await val('vorders/SUPP02/' + orderId)).items)[0]; expect(it.p === 11.5 && it.q === 25, JSON.stringify(it));
  });
  await T('Admin gantung pembekal → disembunyikan & pesanan ditolak; wallet pembekal tidak disentuh semasa pesanan', async () => {
    await fails(BO('A1', { op: 'a_gantung', uid: 'SUPP01', sebab: 'x' }, ADMIN), 'invalid-argument');
    await BO('A1', { op: 'a_gantung', uid: 'SUPP01', sebab: 'Aduan kualiti berulang' }, ADMIN);
    expect((await BO('BUY001', { op: 'senarai' })).list.every((s) => s.v !== 'SUPP01'), 'masih disenarai');
    const x = await ORD('BUY001', 'SUPP01', [{ id: I1, q: 12 }]).catch((e) => e); expect(/tidak aktif/.test(x.message), x.message);
    expect(JSON.stringify(await val('vendors/SUPP01/wallet')) === W0, 'wallet berubah');
    const n = await ORD('BUY001', 'SUPP02', [{ id: 'x', q: 1 }], { borong: false }).catch((e) => e); expect(n && n.message, 'pesanan kedai biasa masih ikut aliran lama');
  });
  await flag('pasarBorong', false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH PASAR BORONG: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
function r2x(n) { return Math.round(n * 100) / 100; }
