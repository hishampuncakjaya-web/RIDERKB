/* Ujian HARGA & LEJAR MARKETPLACE — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/index.js SEBENAR.
   Polisi rasmi: MARKUP = MAX(RM1.00, harga Vendor × 10%) seunit; harga Customer = harga Vendor + markup.
   Vendor terima 100% harga asal (0% komisen). Formula penghantaran 79/19/2 TIDAK disentuh.
   Jalankan: FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 node functions/tests/marketplace-pricing.test.js */
'use strict';
const fs = require('fs'), path = require('path');
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true',
  AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN',
  CLOUDINARY_API_SECRET: 'BELUM_DITETAPKAN', CLOUDINARY_CLOUD_NAME: 'BELUM_DITETAPKAN', CLOUDINARY_API_KEY: 'BELUM_DITETAPKAN' });

const fn = require('../index.js');
const mk = require('../marketplace.js');
const fin = require('../lib/finance');
const { getDatabase } = require('firebase-admin/database');
const db = getDatabase();
const ROOT = path.join(__dirname, '..', '..');
const ADMIN = { email: 'mnhzuan@gmail.com', email_verified: true };

const results = [], table = [], ledgerRows = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && (e.stack || e.message) || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const call = (name, uid, data, token) => fn[name].run({ auth: uid ? { uid, token: token || {} } : null, data: data || {}, rawRequest: { headers: {} } });
const fails = async (p, code, re) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ${e.code} ≠ ${code}: ${e.message}`); if (re && !re.test(e.message)) throw new Error('mesej: ' + e.message); return e; } throw new Error('sepatutnya gagal'); };
const val = async (p) => (await db.ref(p).once('value')).val();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// Pelanggan sedia ada (sudah ada pesanan selesai): had tunai akaun baharu (lib/custguard) tidak terpakai.
const established = (uid) => db.ref().update({ ['orders/estDone' + uid + 'x/status']: 'selesai', ['orders/estDone' + uid + 'x/customerUid']: uid, ['custOrders/' + uid + '/estDone' + uid + 'x']: { k: 'o', pay: 'cash', at: 1 } });
let seq = 0;
const order = async (cust, vendor, items, extra) => {
  const orderId = 'ordMK' + String(++seq).padStart(5, '0') + 'x';
  await db.ref('ratelimit/mk_' + cust).remove(); await established(cust);
  const r = await call('createMarketplaceOrder', cust, Object.assign({ vendorUid: vendor, orderId, delivery: false,
    order: { items, pay: 'cash', name: 'Pelanggan Ujian', phone: '0123456789' } }, extra || {}));
  return { orderId, r };
};
// Fungsi paparan pelayar (common.js) — dibaca daripada fail sebenar, bukan disalin.
const commonSrc = fs.readFileSync(path.join(ROOT, 'common.js'), 'utf8');
const r2 = (n) => Math.round((+n || 0) * 100) / 100;
const cVMarkup = eval('(' + /const vMarkup=(b=>\{[^\n]*?\});/.exec(commonSrc)[1] + ')');

(async () => {
  await db.ref().set(null);
  const MENU = { p5: 5, p6: 6, p8: 8, p10: 10, p20: 20, p50: 50, p100: 100, p1005: 10.05, p050: 0.5 };
  const vm = {}; for (const [k, p] of Object.entries(MENU)) vm[k + 'item'] = { n: 'Produk RM' + p, p, st: -1, on: true };
  vm.promoitem = { n: 'Promosi', p: 12, pp: 9, st: -1, on: true };
  await db.ref().update({
    'vendors/VEN1': { approved: true, shop: 'Kedai Ujian' }, 'vshops/VEN1': { name: 'Kedai Ujian', open: true, lat: 6.12, lng: 102.24 }, 'vmenu/VEN1': vm,
    'customers/CUS1': { name: 'Ali' }, 'customers/CUS2': { name: 'Abu' },
    'settings/finance': { formulaStart: 1 },
    // Pembimbing: Vendor VEN1 dibimbing oleh MEN1 (aktif); CUS2 dibimbing oleh MEN2 (aktif); CUS1 tiada Pembimbing
    'pembimbing/VEN1': { mentorUid: 'MEN1' }, 'pembimbing/MEN1': { status: 'active' },
    'pembimbing/CUS2': { mentorUid: 'MEN2' }, 'pembimbing/MEN2': { status: 'active' },
  });

  await T('Jadual harga rasmi: RM5→6, RM6→7, RM8→9, RM10→11, RM20→22, RM50→55, RM100→110 (pelayan = paparan pelayar)', async () => {
    const want = { 5: 6, 6: 7, 8: 9, 10: 11, 20: 22, 50: 55, 100: 110, 10.05: 11.06, 0.5: 1.5 };
    for (const [b, c] of Object.entries(want)) {
      const base = +b, srv = mk.vPrice(base), m = mk.vMarkup(base), cli = r2(base + cVMarkup(base));
      table.push([base, m, srv, cli, c]);
      expect(srv === c && cli === c && r2(base + m) === c, `RM${base}: pelayan ${srv}, pelayar ${cli}, dijangka ${c}`);
      expect(m === Math.max(1, r2(base * 0.1)), 'markup bukan MAX(RM1, 10%) bagi RM' + base);
    }
  });

  await T('Borang Vendor tidak lagi mengira markup sendiri (punca RM6 → RM6.60) dan tidak memaparkan pecahan markup', async () => {
    const v = fs.readFileSync(path.join(ROOT, 'vendor.html'), 'utf8');
    const fnSrc = /const updatePricePreview=[\s\S]*?\n  d\.querySelector\('#mp'\)/.exec(v)[0];
    expect(!/\*\s*10\s*\)\s*\/\s*100|Markup MYRIDERKU|Harga pelanggan/.test(fnSrc), 'pratonton Vendor masih mengira/memaparkan markup');
    expect(/Anda terima setiap unit/.test(fnSrc) && /harga penuh yang anda tetapkan/.test(fnSrc) && !/komisen/i.test(fnSrc.match(/pricePreview[^]*?pv-note">([^<]*)/)[1]), 'pratonton Vendor tiada jumlah diterima');
  });

  let o1;
  await T('Checkout pelanggan: jumlah dikira SEMULA di pelayan; harga palsu daripada klien diabaikan; cp = harga seunit Customer', async () => {
    const { orderId, r } = await order('CUS1', 'VEN1', [{ id: 'p5item', q: 2, p: 0.01 }, { id: 'p20item', q: 1, p: 0.01 }, { id: 'promoitem', q: 1 }]);
    o1 = orderId;
    const o = await val('vorders/VEN1/' + orderId);
    // RM5×2 → 12 ; RM20 → 22 ; promosi RM9 → 10  ⇒ sub 39, markup 5, total 44
    expect(o.sub === 39 && o.markup === 5 && o.total === 44 && r.total === 44, JSON.stringify([o.sub, o.markup, o.total, r.total]));
    const it = Object.values(o.items);
    expect(it.every((i) => i.cp === mk.vPrice(i.p)) && it.find((i) => i.id === 'p5item').p === 5 && it.find((i) => i.id === 'promoitem').p === 9, JSON.stringify(it));
    expect(o.serverPriced === true && o.pricingPolicy === 'vendor_full_price_plus_platform_markup_v1', 'rekod polisi');
    expect(!('markup' in r) && !('sub' in r), 'respons API kepada Customer tidak mendedahkan markup/sub: ' + JSON.stringify(r));
  });

  await T('Jumlah troli lama (harga berubah) ditolak — Customer tidak dicaj harga berbeza secara senyap', async () => {
    await fails(order('CUS1', 'VEN1', [{ id: 'p6item', q: 1 }], { order: { items: [{ id: 'p6item', q: 1 }], total: 6.6, pay: 'cash', name: 'Pelanggan Ujian', phone: '0123456789' } }).then((x) => x.r), 'failed-precondition', /Harga telah berubah/);
    const { r } = await order('CUS1', 'VEN1', [{ id: 'p6item', q: 1 }], { order: { items: [{ id: 'p6item', q: 1 }], total: 7, pay: 'cash', name: 'Pelanggan Ujian', phone: '0123456789' } });
    expect(r.total === 7, 'RM6 → RM7');
  });

  await T('Produk tanpa gambar boleh dijual; produk harga RM0 ditolak di checkout', async () => {
    await db.ref('vmenu/VEN1/zeroitem').set({ n: 'Percuma', p: 0, st: -1, on: true });
    const { r } = await order('CUS1', 'VEN1', [{ id: 'p10item', q: 1 }]);
    expect(r.total === 11 && !(await val('vmenu/VEN1/p10item/img')), 'tanpa gambar RM10 → RM11');
    await fails(order('CUS1', 'VEN1', [{ id: 'zeroitem', q: 1 }]).then((x) => x.r), 'failed-precondition', /Harga item tidak sah/);
    await db.ref('vmenu/VEN1/zeroitem').remove();
  });

  await T('Edit produk: harga baharu untuk pesanan baharu sahaja; pesanan lama kekal harga asal', async () => {
    const before = await val('vorders/VEN1/' + o1);
    await db.ref('vmenu/VEN1/p20item/p').set(25);
    const { orderId } = await order('CUS1', 'VEN1', [{ id: 'p20item', q: 1 }]);
    const n = await val('vorders/VEN1/' + orderId);
    expect(n.total === 27.5 && n.markup === 2.5 && n.sub === 25, 'RM25 → RM27.50: ' + JSON.stringify([n.sub, n.markup, n.total]));
    const after = await val('vorders/VEN1/' + o1);
    expect(JSON.stringify(after.items) === JSON.stringify(before.items) && after.total === 44, 'pesanan lama berubah');
    await db.ref('vmenu/VEN1/p20item/p').set(20);
  });

  const settle = async (orderId) => { await db.ref('vorders/VEN1/' + orderId + '/status').set('selesai'); return call('adminSettleOrder', 'A1', { vendorUid: 'VEN1', orderId }, ADMIN); };
  const entries = async (orderId) => Object.fromEntries(Object.values((await val('ledger')) || {}).filter((e) => e.orderId === orderId).map((e) => [e.kind, e]));

  await T('Lejar: Vendor 100% harga asal; markup → MYRIDERKU; Pembimbing Vendor 10% markup (pending, perlu kelulusan Pasukan Pengesahan)', async () => {
    const s = await settle(o1);
    expect(s.settled === true, JSON.stringify(s));
    const e = await entries(o1);
    // markup RM5.00 = 500 sen → Pembimbing Vendor 10% = 50 sen; CUS1 tiada Pembimbing; MYRIDERKU 450 sen
    expect(e.vendor_sale.amountSen === 3900 && e.vendor_sale.account === 'vendor:VEN1', 'vendor_sale ' + JSON.stringify(e.vendor_sale));
    expect(e.mentor_mk_vendor_10pct.amountSen === 50 && e.mentor_mk_vendor_10pct.status === 'pending' && e.mentor_mk_vendor_10pct.account === 'mentor:MEN1', 'ganjaran ' + JSON.stringify(e.mentor_mk_vendor_10pct));
    expect(!e.mentor_mk_customer_5pct, 'tiada Pembimbing Customer → tiada ganjaran');
    expect(e.platform_markup.amountSen === 450, 'platform ' + e.platform_markup.amountSen);
    expect(e.vendor_sale.amountSen + e.platform_markup.amountSen + e.mentor_mk_vendor_10pct.amountSen === 4400, 'jumlah lejar ≠ bayaran Customer RM44');
    expect(!Object.values(e).some((x) => /rider|fare/.test(x.kind)), 'lejar marketplace bercampur dengan komisen penghantaran');
    ledgerRows.push(['RM5×2 + RM20 + promo RM9 (Pembimbing Vendor sahaja)', 44, 39, 5, 0.5, 0, 4.5]);
  });

  await T('Lejar idempotent: selesaikan dua kali tidak menggandakan entri', async () => {
    const n0 = Object.keys((await val('ledger')) || {}).length;
    const s = await call('adminSettleOrder', 'A1', { vendorUid: 'VEN1', orderId: o1 }, ADMIN);
    expect(s.settled === false && s.reason === 'already' && Object.keys((await val('ledger')) || {}).length === n0, 'berganda');
  });

  await T('Lejar dengan Pembimbing Vendor DAN Customer (polisi sedia ada 10% + 5% markup, maksimum 15%) — RM100 → RM110', async () => {
    const { orderId, r } = await order('CUS2', 'VEN1', [{ id: 'p100item', q: 1 }]);
    expect(r.total === 110, 'jumlah');
    await settle(orderId);
    const e = await entries(orderId);
    expect(e.vendor_sale.amountSen === 10000 && e.mentor_mk_vendor_10pct.amountSen === 100 && e.mentor_mk_customer_5pct.amountSen === 50 && e.platform_markup.amountSen === 850, JSON.stringify(Object.fromEntries(Object.entries(e).map(([k, x]) => [k, x.amountSen]))));
    ledgerRows.push(['RM100 (Pembimbing Vendor + Customer)', 110, 100, 10, 1.0, 0.5, 8.5]);
  });

  await T('Pecahan tulen (finance.splitMarketplace) seimbang untuk semua harga jadual', async () => {
    for (const b of [5, 6, 8, 10, 20, 50, 100]) {
      for (const [vm, cm] of [[false, false], [true, false], [true, true]]) {
        const s = fin.splitMarketplace({ sub: b, markup: mk.vMarkup(b), vendorMentor: vm, customerMentor: cm }).sen;
        expect(s.vendor === Math.round(b * 100) && s.vendor + s.platform + s.vendorMentor + s.customerMentor === s.customerTotal, 'tidak seimbang RM' + b);
        expect(s.vendorMentor === (vm ? Math.floor(s.markup * 0.1) : 0), 'ganjaran Vendor bukan 10% markup');
      }
    }
  });

  await T('Pembatalan: Customer batal semasa "baru" → tiada entri lejar; selepas Vendor terima → tidak boleh batal sendiri', async () => {
    const { orderId } = await order('CUS1', 'VEN1', [{ id: 'p8item', q: 1 }]);
    const c = await call('cancelMarketplaceOrder', 'CUS1', { vendorUid: 'VEN1', orderId });
    expect(c.status === 'batal', 'batal');
    const s = await call('adminSettleOrder', 'A1', { vendorUid: 'VEN1', orderId }, ADMIN);
    expect(s.settled === false && Object.keys(await entries(orderId)).length === 0, 'pesanan batal tidak boleh mencipta lejar');
    const b = await order('CUS1', 'VEN1', [{ id: 'p8item', q: 1 }]);
    await db.ref('vorders/VEN1/' + b.orderId + '/status').set('diterima');
    await fails(call('cancelMarketplaceOrder', 'CUS1', { vendorUid: 'VEN1', orderId: b.orderId }), 'failed-precondition', /Kedai sudah memproses/);
    await fails(call('cancelMarketplaceOrder', 'CUS2', { vendorUid: 'VEN1', orderId: b.orderId }), 'failed-precondition', /bukan milik anda/);
  });

  await T('Pendedahan data: lejar & tetapan kewangan Admin sahaja; Customer/Vendor tidak boleh panggil API kewangan Admin', async () => {
    const rules = JSON.parse(fs.readFileSync(path.join(ROOT, 'rules-candidates', 'database.rules.V93_CANDIDATE.json'), 'utf8')).rules;
    const adminOnly = (r) => /auth\.token\.email == 'mnhzuan@gmail\.com'/.test(r) && !/auth\.uid ==|customerUid|\.read": true/.test(r);
    expect(adminOnly(rules.ledger['.read']) && adminOnly(rules.settings['.read']) && rules.mkIndex['.read'] === false, 'peraturan lejar/settings');
    await fails(call('adminLedgerSummary', 'CUS1', {}), 'permission-denied');
    await fails(call('adminSettleOrder', 'VEN1', { vendorUid: 'VEN1', orderId: o1 }), 'permission-denied');
    await fails(call('adminApplyLedger', 'VEN1', { orderId: o1 }), 'permission-denied');
  });

  for (const r of results) console.log(r.join(' | '));
  console.log('\nJADUAL HARGA (RM): Vendor | Markup | Customer (pelayan) | Customer (paparan) | Dijangka');
  table.forEach((r) => console.log('  ' + r.map((x) => Number(x).toFixed(2)).join(' | ')));
  console.log('\nLEJAR (RM): Kes | Bayaran Customer | Vendor | Markup | Pembimbing Vendor | Pembimbing Customer | MYRIDERKU');
  ledgerRows.forEach((r) => console.log('  ' + r.map((x) => (typeof x === 'number' ? x.toFixed(2) : x)).join(' | ')));
  const f = results.filter((r) => r[0] === 'FAIL').length;
  console.log(`\nJUMLAH HARGA & LEJAR MARKETPLACE: ${results.length - f}/${results.length} PASS`);
  await wait(50);
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
