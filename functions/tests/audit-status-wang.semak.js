/* AUDIT status pesanan & wang — Firebase EMULATOR sahaja (projek demo-*), kod functions/index.js SEBENAR. Tiada LIVE.
   Melaporkan keadaan semasa: [BETUL] = selamat, [MASALAH] = isu disahkan. Lihat docs/AUDIT-STATUS-PESANAN-WANG.md */
'use strict';
const P = 'demo-myriderku', H = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = P; process.env.FUNCTIONS_EMULATOR = 'true'; process.env.FIREBASE_DATABASE_EMULATOR_HOST = H;
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: P, databaseURL: `http://${H}?ns=${P}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true', AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN' });
const fn = require('../index.js'), fin = require('../lib/finance'), db = require('firebase-admin/database').getDatabase();
const ADMIN = { email: /auth\.token\.email == '([^']+)'/.exec(require('fs').readFileSync(__dirname + '/../../database.rules.json', 'utf8'))[1], email_verified: true };
const call = (n, uid, data, token) => fn[n].run({ auth: { uid, token: token || {} }, data: data || {}, rawRequest: { headers: {} } });
const val = async (p) => (await db.ref(p).once('value')).val();
const led = async (id) => Object.values((await val('ledger')) || {}).filter((e) => e.orderId === id);
const say = (ok, n, x) => console.log((ok ? '[BETUL]   ' : '[MASALAH] ') + n + (x ? ' → ' + x : ''));
const err = async (p) => { try { await p; return null; } catch (e) { return e.message; } };
const now = Date.now();
const del = (x) => ({ ref: 'UJI', createdAt: now, status: 'baru', customerUid: 'C1', service: 'Hantar Barang', vehicle: 'Motor', pick: { lat: 6.1, lng: 102.2, addr: 'A' }, drop: { lat: 6.11, lng: 102.21, addr: 'B' }, km: 3, fare: 5, rainFee: 0, tip: 0, price: 5, riderPay: 3.95, formula: fin.FORMULA_VERSION, ...x });
const cash = { pay: 'cash', need: 5, escrow: 1 }, hold = { pay: 'online', need: 0, payHold: true, paymentStatus: 'unpaid', payment: { method: 'manual', status: 'proof_submitted', amountDue: 5, payBy: now + 9e5 } };
const terima = { status: 'diterima', riderUid: 'R1', walletReservedBy: 'R1', walletReservedAmount: 5, walletReservationReleased: false, t: { diterima: now } };
const siap = async (id) => { await call('riderUpdateOrderStatus', 'R1', { orderId: id, action: 'pickup' }); await call('riderUpdateOrderStatus', 'R1', { orderId: id, action: 'complete', cashConfirmed: true }); };
const reset = async (o, v) => { await db.ref().set({ settings: { finance: { formulaStart: 1, autoApplyWallet: true } }, customers: { C1: { name: 'Uji' } }, riders: { R1: { approved: true, online: true, t: now, wallet: 100, walletReserved: 0, name: 'Uji' } }, vendors: { VENDOR1: { approved: true, shop: 'Uji', wallet: 0 } }, vshops: { VENDOR1: { name: 'Uji', lat: 6.1, lng: 102.2, open: true } }, orders: o || null, vorders: v ? { VENDOR1: v } : null }); };
const vo = (x) => ({ ref: 'KDI', createdAt: now, customerUid: 'C1', vendorUid: 'VENDOR1', name: 'Uji', status: 'baru', items: { i0: { n: 'Nasi', q: 1, p: 10, cp: 11 } }, sub: 10, markup: 1, total: 11, delivery: false, escrow: 1, formula: fin.FORMULA_VERSION, ...x });
/* sama seperti vUnpaid dalam admin.html */
const belumBayar = async () => require('../../mrk-baki-kedai.js').kira(Object.values((await val('vorders/VENDOR1')) || {}), 0).net;   // kiraan sebenar admin.html & vendor.html

(async () => {
  /* 1-3 */
  const a = fin.splitDelivery({ fare: 5, eligibleMentor: true }).sen, b = fin.splitDelivery({ fare: 5 }).sen;
  say(a.rider === 395 && a.platform === 95 && a.mentor === 10, 'RM5 ada Pembimbing', JSON.stringify([a.rider, a.platform, a.mentor]) + ' sen');
  say(b.rider === 395 && b.platform === 105, 'RM5 tanpa Pembimbing', JSON.stringify([b.rider, b.platform]) + ' sen');
  let n = 0, x = 0; for (let s = 1; s <= 30000; s++) for (const m of [true, false]) { const r = fin.splitDelivery({ fare: s / 100, eligibleMentor: m }).sen; n++; if (r.rider + r.platform + r.mentor !== s) x++; const k = fin.splitMarketplace({ sub: s / 100, markup: s / 1000, vendorMentor: m, customerMentor: m }).sen; if (k.vendor + k.platform + k.vendorMentor + k.customerMentor !== k.customerTotal) x++; }
  say(!x, 'Pembundaran RM0.01–RM300', n * 2 + ' pecahan, ' + x + ' tidak seimbang');
  /* 4-5, 9 */
  await reset({ o_selesai: del({ ...cash, ...terima }) }); await db.ref('riders/R1/walletReserved').set(5); await siap('o_selesai');
  await Promise.all([1, 2, 3, 4, 5].map(() => call('adminSettleOrder', 'A', { orderId: 'o_selesai' }, ADMIN)));
  let l = await led('o_selesai'), w = await val('riders/R1');
  say(l.length === 3 && w.wallet === 98.95 && !w.walletReserved, 'Tunai selesai + settle diulang 5x serentak', l.map((e) => e.kind + ' ' + e.amountSen).join(', ') + '; wallet 100→' + w.wallet);
  await reset({ o_batal: del(cash) }, { o_tolak: vo({ pay: 'cash' }) });
  await call('customerCancelOrder', 'C1', { orderId: 'o_batal' }); await call('updateVendorOrderStatus', 'VENDOR1', { orderId: 'o_tolak', action: 'reject' });
  await call('adminSettleOrder', 'A', { orderId: 'o_batal' }, ADMIN); await call('adminSettleOrder', 'A', { orderId: 'o_tolak', vendorUid: 'VENDOR1' }, ADMIN);
  say(!(await val('ledger')) && !(await belumBayar()), 'Tunai dibatal/ditolak: tiada rekod wang, tiada jualan', 'status ' + (await val('orders/o_batal/status')) + '/' + (await val('vorders/VENDOR1/o_tolak/status')));
  /* 7 */
  await reset({ order_on: del(hold) }); const e1 = await err(call('acceptOrder', 'R1', { orderId: 'order_on' }));
  say(/dibayar|bayar/i.test(e1 || '') && !(await val('ledger')), 'Online belum bayar: Rider tidak boleh terima, tiada rekod', e1);
  await db.ref('orders/order_on').update({ riderUid: 'R1', riderName: 'Uji', status: 'diterima', 't/diterima': now });   // sama seperti admin.html "Tugaskan rider"
  await siap('order_on').catch((e) => console.log('   ', e.message)); l = await led('order_on');
  say(!l.length, 'Admin "Tugaskan rider" pada pesanan online BELUM bayar, kemudian selesai', l.map((e) => e.kind + ' ' + e.amountSen).join(', ') + '; paymentStatus=' + (await val('orders/order_on/paymentStatus')));
  /* batal/tolak selepas bayar */
  await reset({ order_bayar: del(hold) }, { vorder_bayar: vo({ ...hold, payment: { ...hold.payment, amountDue: 11 } }) });
  await call('adminVerifyManualPayment', 'A', { orderId: 'order_bayar', reference: 'UJI1234', amount: 5 }, ADMIN); await call('customerCancelOrder', 'C1', { orderId: 'order_bayar' });
  await call('adminVerifyManualPayment', 'A', { orderId: 'vorder_bayar', vendorUid: 'VENDOR1', reference: 'UJI5678', amount: 11 }, ADMIN); await call('updateVendorOrderStatus', 'VENDOR1', { orderId: 'vorder_bayar', action: 'reject' });
  const O = await call('adminOverview', 'A', {}, ADMIN), rf = O.actions.find((z) => z.k === 'refund');
  for (const [id, p] of [['order_bayar', 'orders/order_bayar'], ['vorder_bayar', 'vorders/VENDOR1/vorder_bayar']]) { const o = await val(p); l = await led(id); say(!!(await val('refundQueue')), (id === 'order_bayar' ? 'Pelanggan batal' : 'Kedai tolak') + ' SELEPAS bayaran disahkan: masuk senarai pulang wang?', 'status=' + o.status + ', paymentStatus=' + o.paymentStatus + ', ledger: ' + l.map((e) => e.kind + ' ' + e.amountSen).join(',') + '; Perlu Dipulangkan=' + (rf ? rf.n : 0)); }
  /* Admin tukar status terus */
  for (const st of ['selesai', 'batal']) { await reset({ order_adm: del({ ...cash, ...terima }) }); await db.ref('riders/R1/walletReserved').set(5); await db.ref('orders/order_adm').update({ walletReservedBy: 'R1', walletReservedAmount: 5, need: 5 }); await call('penjaga', 'A', { op: 'status', orderId: 'order_adm', ke: st, sebab: 'uji audit' }, ADMIN);
    w = await val('riders/R1'); l = await led('order_adm'); say(st === 'selesai' ? l.length > 0 && !w.walletReserved : !w.walletReserved, 'Admin tukar status → ' + st + ' dari admin.html (melalui server)', 'ledger ' + l.length + ' entri; baki dikunci RM' + (w.walletReserved || 0)); }
  /* bayaran Vendor berganda */
  await reset(null, { vorder_on: vo({ pay: 'online', paymentStatus: 'paid', status: 'siap', chk: { i0: 1 } }) }); await call('updateVendorOrderStatus', 'VENDOR1', { orderId: 'vorder_on', action: 'complete' });
  w = await val('vendors/VENDOR1/wallet'); say(!(w > 0 && (await belumBayar()) > 0), 'Jualan online: wallet Vendor dikredit DAN Admin "Kira bayaran" masih kata belum dibayar', 'wallet RM' + w + ' + belum dibayar RM' + (await belumBayar()));
  await reset({ kedai_1: del({ ...cash, ...terima, need: 16, walletReservedAmount: 16, itemEst: 11, vendorSub: 10, mkShare: 1, marketplace: { vendorUid: 'VENDOR1', ref: 'KDI' }, vendorStatus: 'siap' }) }, { kedai_1: vo({ pay: 'cash', delivery: true, status: 'siap', fee: 5 }) }); await db.ref('riders/R1/walletReserved').set(16);
  await siap('kedai_1'); l = await led('kedai_1'); const rider = await val('riders/R1/wallet'), sebelum = l.some((e) => e.kind === 'platform_markup');
  say(rider === 87.95 && (await val('vendors/VENDOR1/wallet')) === 10, 'COD kedai RM16 (barang 10 + markup 1 + hantar 5)', 'Rider pegang tunai 16, wallet 100→' + rider + ' (bersih +3.95); Vendor +10; MYRIDERKU 2.05');
  say(sebelum, 'Markup MYRIDERKU direkod sebagai pendapatan walaupun kedai belum tekan Selesai', 'rider_markup_due ' + l.filter((e) => e.kind === 'rider_markup_due').map((e) => e.amountSen) + ', platform_markup ' + (sebelum ? 'ada' : 'TIADA') + ', vorders=' + (await val('vorders/VENDOR1/kedai_1/status')));
  await call('updateVendorOrderStatus', 'VENDOR1', { orderId: 'kedai_1', action: 'complete' }); const sm = (await call('adminLedgerSummary', 'A', { from: 0 }, ADMIN)).totalsSen;
  say(!(sm.vendor_sale && sm.vendor_cod_sale), 'Ringkasan ledger: satu jualan COD dikira sekali', 'vendor_sale ' + sm.vendor_sale + ' DAN vendor_cod_sale ' + sm.vendor_cod_sale + ' (wallet tetap RM' + (await val('vendors/VENDOR1/wallet')) + ')');
  say((await belumBayar()) === 0, 'COD kedai: "Kira bayaran" selepas wallet dikredit', 'belum dibayar RM' + (await belumBayar()));
  /* topup: status 'paid' ditanda, proses terputus sebelum wallet dikredit */
  await reset(); await db.ref().update({ 'payments/pay_uji': { uid: 'R1', purpose: 'topup', role: 'rider', amountSen: 2000, baseSen: 2000, status: 'paid', billId: 'b1' }, 'billIndex/b1': 'pay_uji' });
  const O2 = await call('adminOverview', 'A', {}, ADMIN); say(O2.actions.some((z) => z.n > 0), 'Topup "paid" tetapi wallet belum dikredit (server terputus): dikesan sistem?', 'amaran Admin ' + O2.actions.filter((z) => z.n > 0).length);
  await db.ref().set(null); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
