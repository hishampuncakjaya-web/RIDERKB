/* ✅ Pesanan kedai selesai sendiri (siapauto.js) — EMULATOR sahaja (demo-*), kod functions/index.js sebenar. */
'use strict';
const P = 'demo-myriderku', H = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = P; process.env.FUNCTIONS_EMULATOR = 'true'; process.env.FIREBASE_DATABASE_EMULATOR_HOST = H;
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: P, databaseURL: `http://${H}?ns=${P}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN' });
const fn = require('../index.js'), db = require('firebase-admin/database').getDatabase();
const ADMIN = { email: /auth\.token\.email == '([^']+)'/.exec(require('fs').readFileSync(__dirname + '/../../database.rules.json', 'utf8'))[1], email_verified: true };
const call = (f, uid, data, tok) => fn[f].run({ auth: { uid, token: tok || {} }, data, rawRequest: { headers: {} } }), adm = (f, d) => call(f, 'ADM', d, ADMIN);
const val = async (p) => (await db.ref(p).once('value')).val(), err = async (p) => { try { await p; return ''; } catch (e) { return e.message; } };
let bad = 0; const ok = (n, x, m) => { console.log((x ? 'PASS ' : 'FAIL ') + n + (x ? '' : ' → ' + (typeof m === 'string' ? m : JSON.stringify(m)))); if (!x) bad++; };
const T = Date.now(), L = T - 3600e3, loc = { lat: 5, lng: 102, addr: 'Uji' };
const jual = (x) => ({ ref: 'KD', customerUid: 'CUST1', name: 'uji', phone: '0100000000', createdAt: L, items: { i0: { n: 'Nasi', q: 1, p: 11 } }, sub: 10, markup: 1, total: 11, escrow: 1, ...x });
const PAID = { pay: 'online', paymentStatus: 'paid', payment: { status: 'verified_manual', amountDue: 5, verifiedAt: L } };
const hantar = (x) => ({ ref: 'RK', customerUid: 'CUST1', name: 'uji', status: 'baru', createdAt: L, fare: 5, price: 5, km: 2, vehicle: 'Motor', service: 'Barang', pick: loc, drop: loc, riderPay: 3.95, need: 0, ...x });
const tunai = (x) => hantar({ pay: 'cash', need: 5, escrow: 1, ...x });
const siapRider = { status: 'diambil', riderUid: 'RIDER1', riderName: 'r' };
async function asas(more) {
  await db.ref().set({ settings: { finance: { formulaStart: 1, autoApplyWallet: true } }, customers: { CUST1: { name: 'uji', status: 'active' } }, vshops: { VENDOR1: { name: 'Kedai', ...loc } },
    riders: { RIDER1: { approved: true, online: true, wallet: 100, walletReserved: 0, name: 'r', phone: '0100000001' }, RIDER2: { approved: true, online: true, wallet: 100, name: 'r2' }, RIDER3: { approved: true, online: true, wallet: 1 }, RIDER4: { wallet: 100 } }, vendors: { VENDOR1: { approved: true, wallet: 0, shop: 'Kedai' } }, ...more });
}

const SA = (now) => require('../siapauto')(db, { now: () => now, isOn: async (k) => (await val('settings/features/' + k)) === true || H2.on, settle: () => require('../settle')(db, () => true, { eligibleMentorOf: async () => null, recordProductAff: async () => {}, recordReward: async () => {} }), push: { toUser: async (u) => { H2.push.push(u); } } });
const H2 = { on: true, push: [] }, J = 3600e3;
const V = (id, x) => val('vorders/VENDOR1/' + id + (x ? '/' + x : '')), wv = () => val('vendors/VENDOR1/wallet');
const sedia = (x) => jual({ status: 'siap', riderStatus: 'selesai', delivery: true, ...PAID, ...x });
(async () => {
  /* aliran sebenar: suis MATI → tiada apa berubah; suis HIDUP → direkod dan diselesaikan */
  const jalan = async (suis) => { await asas({ vorders: { VENDOR1: { konline1: jual({ status: 'baru', delivery: true, fee: 5, km: 2, addr: 'Uji', lat: 5, lng: 102, ...PAID, payment: { ...PAID.payment, amountDue: 16 } }) } }, mkIndex: { konline1: { vendorUid: 'VENDOR1' } } });
    if (suis) await adm('adminFeatureFlags', { set: { selesaiKedaiAuto: true }, confirm: 'AKTIF' });
    await call('updateVendorOrderStatus', 'VENDOR1', { orderId: 'konline1', action: 'accept' }); await call('updateVendorOrderStatus', 'VENDOR1', { orderId: 'konline1', action: 'check', item: 'i0' }); await call('updateVendorOrderStatus', 'VENDOR1', { orderId: 'konline1', action: 'ready' });
    await db.ref('orders/konline1').update({ ...siapRider, status: 'diterima' }); await call('riderUpdateOrderStatus', 'RIDER1', { orderId: 'konline1', action: 'pickup' }); await call('riderUpdateOrderStatus', 'RIDER1', { orderId: 'konline1', action: 'complete' }); };
  await jalan(false); ok('suis MATI: tiada rekod, kedai menekan sendiri seperti biasa', !(await val('siapAuto')) && (await V('konline1', 'status')) === 'siap');
  await jalan(true); const q = Object.values((await val('siapAuto')) || {}); ok('suis HIDUP: direkod sekali selepas Rider selesai', q.length === 1 && q[0].id === 'konline1' && q[0].v === 'VENDOR1', q);
  ok('pesanan ini memang belum dikira sebelum kedai menekan Selesai', (await wv()) === 0);
  await SA(Date.now() + J).sapu(true); ok('sebelum 2 jam: belum disentuh', (await V('konline1', 'status')) === 'siap' && (await wv()) === 0);
  await SA(Date.now() + 2.1 * J).sapu(true); ok('selepas 2 jam: selesai, Vendor +RM10 (sama seperti menekan sendiri)', (await V('konline1', 'status')) === 'selesai' && (await wv()) === 10 && (await V('konline1', 'settlement/version')) != null, [await V('konline1', 'status'), await wv()]);
  ok('status pesanan Rider dicerminkan, kedai dimaklumkan, giliran dikosongkan', (await val('orders/konline1/vendorStatus')) === 'selesai' && H2.push.join() === 'VENDOR1' && !(await val('siapAuto')));
  await SA(Date.now()).rekod('VENDOR1', 'konline1'); await SA(Date.now() + 3 * J).sapu(true); await SA(Date.now() + 3 * J).satu('VENDOR1', 'konline1'); ok('dijalankan semula: tiada bayaran berganda', (await wv()) === 10 && Object.values(await val('ledger')).filter((e) => e.kind === 'vendor_sale').length === 1);
  ok('wallet Rider tidak berubah oleh sapuan', (await val('riders/RIDER1/wallet')) === 103.95);

  /* kes khas */
  await asas({ vorders: { VENDOR1: { tuntut: sedia(), belum: sedia({ paymentStatus: 'unpaid' }), pulang: sedia({ paymentStatus: 'refunded' }), batal: sedia({ status: 'batal' }), jalan: sedia({ riderStatus: 'diambil' }), putus: sedia({ status: 'selesai' }), tunai: sedia({ pay: 'cash', paymentStatus: null, payment: null }), tekan001: sedia() } },
    claimsO: { tuntut_CUST1: 'c1' }, claimsOpen: { c1: 1 } });
  for (const id of ['tuntut', 'belum', 'pulang', 'batal', 'jalan', 'putus', 'tunai', 'tekan001']) await SA(Date.now()).rekod('VENDOR1', id);
  await Promise.all([call('updateVendorOrderStatus', 'VENDOR1', { orderId: 'tekan001', action: 'complete' }).catch(() => {}), SA(Date.now() + 3 * J).sapu(true)]);
  ok('tuntutan terbuka: ditahan', (await V('tuntut', 'status')) === 'siap'); ok('online belum dibayar / Rider belum siap: ditahan', (await V('belum', 'status')) === 'siap' && (await V('jalan', 'status')) === 'siap');
  ok('dipulangkan / batal: tidak disentuh', (await V('pulang', 'status')) === 'siap' && !(await V('pulang', 'settlement')) && (await V('batal', 'status')) === 'batal');
  ok('percubaan terputus: jualan dikira semula', (await V('putus', 'settlement/version')) != null); ok('COD: selesai, wallet kedai tidak dikredit kali kedua', (await V('tunai', 'status')) === 'selesai' && !(await val('ledger/tunai__vendor_sale/applyTo')));
  ok('kedai menekan serentak: satu rekod sahaja; jumlah wallet tepat (putus + tekan = RM20)', (await wv()) === 20, await wv());
  ok('yang ditahan kekal dalam giliran', Object.values(await val('siapAuto')).map((x) => x.id).sort().join() === 'belum,jalan,tuntut', await val('siapAuto'));
  await db.ref('claimsOpen/c1').remove(); await SA(Date.now() + 6 * J).sapu(true); ok('tuntutan ditutup: diselesaikan kemudian', (await V('tuntut', 'status')) === 'selesai' && (await wv()) === 30);
  H2.on = false; await db.ref('settings/features').remove(); await SA(Date.now()).rekod('VENDOR1', 'belum'); ok('suis dimatikan: berhenti serta-merta', (await SA(Date.now() + 9 * J).sapu(true)).off === true);
  await db.ref().set(null); console.log(bad ? 'GAGAL ' + bad : 'JUMLAH: semua lulus (emulator)'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
