/* Ujian 👥 Beli Beramai-ramai — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const fails = async (p, code, re) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ${e.code} ≠ ${code}: ${e.message}`); if (re && !re.test(e.message)) throw new Error('mesej: ' + e.message); return; } throw new Error('sepatutnya gagal'); };
const val = async (p) => (await db.ref(p).once('value')).val();
const flag = (k, on) => call('adminFeatureFlags', 'A1', { set: { [k]: on }, confirm: on ? 'AKTIF' : 'HENTI' }, ADMIN);
const unlock = () => db.ref('ratelimit').remove();
const now = Date.now();
const r2 = (n) => Math.round(n * 100) / 100;
const cust = { phone: '60123456789', profileComplete: true, name: 'Pelanggan Ujian', address: 'Jalan 1', status: 'active', createdAt: now - 30 * 864e5 };
const P = (uid, d) => call('kedaiPos', uid, d);
const POS = { zon: 'sm', nama: 'Ali Abu', tel: '0123456789', alamat: 'No 5 Jalan Mawar, Taman Indah', poskod: '43000', negeri: 'Selangor' };
const ord = (id, extra) => Object.assign({ vendorUid: 'V1', orderId: id, delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: 'online', items: { i0: { id: 'm1', q: 2 } }, notes: '[AMBIL SENDIRI] ' } }, extra || {});
const mk = async (uid, o) => { await unlock(); return call('createMarketplaceOrder', uid, o); };
const vs = (id, action, extra) => call('updateVendorOrderStatus', 'V1', Object.assign({ orderId: id, action }, extra || {}));
(async () => {
  await db.ref().set(null);
  await db.ref().update({ 'vendors/V1': { approved: true, wallet: 0, shop: 'Kedai Kek' }, 'vshops/V1': { name: 'Kedai Kek', open: true, lat: 6.12, lng: 102.23 },
    'vmenu/V1': { m1: { n: 'Kek Batik', p: 20, on: true } }, 'customers/C1': cust, 'customers/C2': cust, 'settings/finance': { formulaStart: now - 864e5, autoApplyWallet: true } });
  await T('Suis MATI: kedaiPos & pesanan pos ditolak', async () => {
    const s = await P(null, { op: 'status', v: 'V1' }); expect(s.enabled === false, 'status');
    await fails(mk('C1', ord('posOff0001', { pos: POS })), 'failed-precondition', /belum dibuka/);
  });
  await flag('posVendor', true);
  await T('Vendor tetapkan kadar: had RM0–100; sekurang-kurangnya satu zon; bukan Vendor ditolak', async () => {
    await fails(P('V1', { op: 'set', on: true, sm: 150 }), 'invalid-argument', /RM100/);
    await fails(P('V1', { op: 'set', on: true }), 'invalid-argument', /satu kawasan/);
    await fails(P('C1', { op: 'set', on: true, sm: 8 }), 'permission-denied');
    const r = await P('V1', { op: 'set', on: true, sm: 8.5, ss: null }); expect(r.pos.sm === 8.5 && r.pos.ss === null, JSON.stringify(r));
    const s = await P(null, { op: 'status', v: 'V1' }); expect(s.pos.sm === 8.5 && s.pos.ss === undefined, JSON.stringify(s));
  });
  await T('Pengawal pesanan: Tunai ditolak; zon tidak dihantar; poskod; harga pos lama', async () => {
    await fails(mk('C1', ord('posCash001', { pos: POS, order: Object.assign(ord('x').order, { pay: 'cash' }) })), 'failed-precondition', /online/);
    await fails(mk('C1', ord('posSs00001', { pos: Object.assign({}, POS, { zon: 'ss' }) })), 'failed-precondition', /belum menghantar/);
    await fails(mk('C1', ord('posPk00001', { pos: Object.assign({}, POS, { poskod: '430' }) })), 'invalid-argument', /5 digit/);
    await fails(mk('C1', ord('posRm00001', { pos: Object.assign({}, POS, { rm: 5 }) })), 'failed-precondition', /berubah/);
    await fails(mk('C1', ord('posDl00001', { delivery: true, pos: POS })));   // ditolak (pos + rider, atau di luar waktu operasi)
  });
  let base;
  await T('Pesanan pos: caj pos dari kadar kedai (pelayan) ditambah pada jumlah & amaun bayaran; markup tidak berubah', async () => {
    await mk('C2', ord('posBase001')); base = await val('vorders/V1/posBase001');
    const r = await mk('C1', ord('posOrd0001', { pos: Object.assign({}, POS, { rm: 8.5 }) }));
    const o = await val('vorders/V1/posOrd0001');
    expect(o.pos && o.pos.rm === 8.5 && o.pos.poskod === '43000', JSON.stringify(o.pos));
    expect(r2(o.total) === r2(base.total + 8.5) && r2(o.markup) === r2(base.markup) && r2(o.sub) === r2(base.sub), 'total ' + o.total + ' base ' + base.total);
    expect(r2(o.payment.amountDue) === r2(base.payment.amountDue + 8.5), 'amountDue ' + o.payment.amountDue);
    expect(/^\[POS\]/.test(o.notes), o.notes);
  });
  await T('Vendor tidak boleh tanda Selesai; No. Jejak hanya selepas Siap; format disemak', async () => {
    await db.ref('vorders/V1/posOrd0001').update({ payHold: null, paymentStatus: 'paid', 'payment/status': 'paid' });
    await fails(P('V1', { op: 'hantar', orderId: 'posOrd0001', kurier: 'J&T Express', awb: 'JT1234567' }), 'failed-precondition', /Siap/);
    await vs('posOrd0001', 'accept', { prepMinutes: 10 });
    await vs('posOrd0001', 'check', { item: 'i0', on: true });
    await vs('posOrd0001', 'ready');
    await fails(vs('posOrd0001', 'complete'), 'failed-precondition', /Diterima/);
    await fails(P('V1', { op: 'hantar', orderId: 'posOrd0001', kurier: 'Kurier Palsu', awb: 'JT1234567' }), 'invalid-argument', /kurier/);
    await fails(P('V1', { op: 'hantar', orderId: 'posOrd0001', kurier: 'J&T Express', awb: 'ab' }), 'invalid-argument', /Jejak/);
    const h = await P('V1', { op: 'hantar', orderId: 'posOrd0001', kurier: 'J&T Express', awb: 'jt 1234 5678' }); expect(h.awb === 'JT12345678', h.awb);
    expect((await val('posPending/posOrd0001')).v === 'V1', 'posPending');
  });
  await T('Pelanggan lain tidak boleh Diterima; pemilik Diterima → selesai, wallet Vendor = jualan + 100% pos', async () => {
    await fails(P('C2', { op: 'terima', v: 'V1', orderId: 'posOrd0001' }), 'permission-denied');
    const r = await P('C1', { op: 'terima', v: 'V1', orderId: 'posOrd0001' }); expect(r.ok, 'terima');
    const o = await val('vorders/V1/posOrd0001');
    expect(o.status === 'selesai' && o.settlement && o.settlement.pos === 8.5, JSON.stringify(o.settlement));
    const sale = await val('ledger/posOrd0001__vendor_sale'), pos = await val('ledger/posOrd0001__vendor_postage'), plat = await val('ledger/posOrd0001__platform_markup');
    expect(pos.amountSen === 850 && pos.status === 'applied', JSON.stringify(pos));
    expect(sale.amountSen + plat.amountSen + pos.amountSen <= Math.round(o.total * 100), 'jumlah ledger melebihi bayaran');
    expect(r2((await val('vendors/V1/wallet'))) === r2((sale.amountSen + pos.amountSen) / 100), 'wallet ' + await val('vendors/V1/wallet'));
    expect(await val('posPending/posOrd0001') === null, 'pending dibuang');
    const again = await P('C1', { op: 'terima', v: 'V1', orderId: 'posOrd0001' }); expect(again.already, 'idempoten');
  });
  await T('Auto-selesai 7 hari (sapuan) & tiada gandaan entri pos', async () => {
    await mk('C1', ord('posOrd0002', { pos: POS }));
    await db.ref('vorders/V1/posOrd0002').update({ payHold: null, paymentStatus: 'paid', 'payment/status': 'paid' });
    await vs('posOrd0002', 'accept', { prepMinutes: 10 }); await vs('posOrd0002', 'check', { item: 'i0', on: true }); await vs('posOrd0002', 'ready');
    await P('V1', { op: 'hantar', orderId: 'posOrd0002', kurier: 'Pos Laju', awb: 'EP123456789MY' });
    const w0 = await val('vendors/V1/wallet');
    await db.ref('posPending/posOrd0002/at').set(now - 8 * 864e5);
    const posApi = require('../pos')(db, () => 'x', { feat: { isOn: async () => true }, settle: () => require('../settle')(db, () => false, require('../pembimbing')(db, () => 'x', () => false, {})), cop: () => ({ onDone: async () => {} }) });
    const s = await posApi.sapu(); expect(s.n === 1, JSON.stringify(s));
    expect((await val('vorders/V1/posOrd0002')).status === 'selesai', 'selesai');
    const s2 = await posApi.sapu(); expect(s2.n === 0, 'sapu kedua');
    const w1 = await val('vendors/V1/wallet'); expect(r2(w1 - w0) === r2(((await val('ledger/posOrd0002__vendor_sale')).amountSen + 850) / 100), 'wallet ' + w0 + '→' + w1);
  });
  await flag('posVendor', false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH POS VENDOR: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
