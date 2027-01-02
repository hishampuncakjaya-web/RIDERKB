/* Ujian 🛍️ AUDIT ANTI-PENIPUAN ALIRAN WANG — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const TB = (uid, d, tok) => call('tolong', uid, d, tok);
const VP = (uid, d, tok) => call('vip', uid, d, tok);
let seq = 0;
const near = { lat: 6.1254, lng: 102.2381 };
const tbForm = (o) => Object.assign({ kedai: 'Farmasi Sihat, Jalan Pasar', list: [{ n: 'Panadol Actifast', q: '1 kotak' }, { n: 'Plaster luka', q: '2' }], had: 60, ganti: 'tanya' }, o || {});
const ORDER = async (cust, o) => {
  o = o || {}; const id = 'ordTB' + String(++seq).padStart(5, '0') + 'x';
  await db.ref('ratelimit/60123456789').remove();
  const r = await call('createCustomerOrder', cust, { orderId: id, contact: { phone: '0123456789', recv: 'Aiman' }, order: Object.assign({ km: o.km || 3, vehicle: 'Motor', service: o.service || 'Beli Barang / Pasar', pay: o.pay || 'cash', itemEst: o.itemEst || 0, pick: { ...near, addr: 'Farmasi Sihat' }, drop: o.drop || { lat: 6.13, lng: 102.25, addr: 'Rumah Aiman' } }, o.tb === null ? {} : { tb: o.tb || tbForm() }) });
  return { id, r };
};

const L = require('../lib/ledger');
(async () => {
  await db.ref().set(null);
  await db.ref('settings/features/waktuOperasi').set({ on: false, by: 'ujian', at: Date.now() });   // 🕖 lalai kini HIDUP; ujian ini bukan tentang waktu operasi → bebas jam
  await db.ref().update({
    'publicConfig/walletMinCash': 10, 'settings/finance': { formulaStart: now - 864e5 },
    'customers/C1': { phone: '60123456789', phoneVerified: true, profileComplete: true, name: 'Aiman Ujian', address: 'Jalan Ujian 1', status: 'active', createdAt: now - 90 * 864e5 },
    'riders/R1': { approved: true, online: true, name: 'Rider Satu', phone: '011', plate: 'DAA1', wallet: 100, walletReserved: 0, lat: 6.126, lng: 102.239, t: now },
    'riders/C1': { approved: true, online: true, name: 'Aiman Rider', phone: '012', plate: 'DAA2', wallet: 100, walletReserved: 0, lat: 6.126, lng: 102.239, t: now },
    'custOrders/C1/ordOLD0001': { at: now - 864e5, k: 'o', pay: 'cash' }, 'orders/ordOLD0001': { status: 'selesai', customerUid: 'C1', price: 9.5 },
  });
  await T('LEDGER: tanda walletApplied PALSU (dicipta Rider untuk elak tolakan komisen) DIABAIKAN — wallet tetap ditolak', async () => {
    const id = L.entryId('ordFAKE001', 'rider_commission_due');
    await db.ref('riders/R1/walletApplied/' + id).set({ a: -500, t: now, b: 9500 });   // cubaan pemalsuan
    await L.postEntry(db, id, { orderId: 'ordFAKE001', kind: 'rider_commission_due', account: 'rider:R1', amountSen: -500, status: 'recorded', applyTo: { path: 'riders/R1', field: 'wallet' } });
    const r = await L.applyEntry(db, id, 'ujian');
    expect(r.applied === true && (await val('riders/R1/wallet')) === 95, JSON.stringify(r) + ' wallet ' + (await val('riders/R1/wallet')));
    const r2 = await L.applyEntry(db, id, 'ujian'); expect(!r2.applied && (await val('riders/R1/wallet')) === 95, 'dikenakan dua kali');
  });
  await T('LEDGER: pemulihan sah (percubaan terganggu "applying" + tanda sepadan) tidak dikenakan dua kali', async () => {
    const id = L.entryId('ordRESUME01', 'rider_earning');
    await db.ref('ledger/' + id).set({ orderId: 'ordRESUME01', kind: 'rider_earning', account: 'rider:R1', amountSen: 300, status: 'applying', applyTo: { path: 'riders/R1', field: 'wallet' }, at: now });
    await db.ref('riders/R1').update({ wallet: 98, ['walletApplied/' + id]: { a: 300, t: now, b: 9800 } });   // wang sudah masuk sebelum gangguan
    const r = await L.applyEntry(db, id, 'ujian');
    expect(r.duplicate === true && (await val('riders/R1/wallet')) === 98 && (await val('ledger/' + id + '/status')) === 'applied', JSON.stringify(r));
  });
  await T('RULES LIVE (V93): Rider & Vendor tidak boleh menulis wallet / walletReserved / walletLog sendiri (walletApplied dilindungi oleh ledger)', async () => {
    const rules = JSON.parse(require('fs').readFileSync(__dirname + '/../../rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8')).rules;
    for (const k of ['riders', 'vendors']) { const w = rules[k]['$uid']['.write']; for (const f of ['wallet', 'walletReserved', 'walletLog']) expect(w.includes("newData.child('" + f + "').val() == data.child('" + f + "').val()"), k + ' ' + f); }
    for (const k of ['ledger', 'customers', 'bankAccounts', 'payments']) expect(!rules[k] || !rules[k]['.write'] || rules[k]['.write'] === false, k);
  });
  await T('JARAK: klien hantar km 0.5 untuk perjalanan ~5.9 km → tambang dikira ikut garis lurus (Rider tidak rugi) & ditanda', async () => {
    const x = await ORDER('C1', { km: 0.5, tb: null, drop: { lat: 6.17, lng: 102.28, addr: 'Jauh' } }); const o = await val('orders/' + x.id);
    const lurus = require('../lib/geo').lurusKm(near, { lat: 6.17, lng: 102.28 });
    expect(o.km >= lurus && o.kmLaras && o.kmLaras.klien === 0.5 && o.fare === fin.deliveryFare(o.km, 'Motor'), JSON.stringify({ km: o.km, lurus, l: o.kmLaras, f: o.fare }));
    const y = await ORDER('C1', { km: 9, tb: null }); const p = await val('orders/' + y.id);
    expect(p.km === 9 && !p.kmLaras, 'jarak jujur tidak diubah: ' + p.km);
    await call('customerCancelOrder', 'C1', { orderId: x.id }); await call('customerCancelOrder', 'C1', { orderId: y.id });
  });
  await T('PAKATAN: Rider tidak boleh menerima pesanan akaun sendiri', async () => {
    const x = await ORDER('C1', { tb: null });
    await fails(call('acceptOrder', 'C1', { orderId: x.id }), 'failed-precondition', /akaun anda sendiri/);
    await call('acceptOrder', 'R1', { orderId: x.id });
  });
  await T('PESANAN SENDIRI: suis HIDUP → boleh diterima, kunci wallet biasa; tiada laporan/tuntutan terhadap diri sendiri; suis MATI → disekat', async () => {
    const x = await ORDER('C1'); await flag('pesananSendiri', true);
    await call('acceptOrder', 'C1', { orderId: x.id });
    const o = await val('orders/' + x.id); expect(o.status === 'diterima' && o.riderUid === 'C1', o.status);
    expect((await val('riders/C1/walletReserved') || 0) === (o.pay === 'cash' ? o.need : 0), 'kunci ' + (await val('riders/C1/walletReserved')) + ' need ' + o.need);
    await db.ref('orders/' + x.id + '/status').set('selesai');
    await fails(call('customerConfirmReceipt', 'C1', { orderId: x.id, value: 'issue', message: 'belum terima barang ini' }), 'failed-precondition', /hantar sendiri/);
    await flag('pesananSendiri', false);
    const y = await ORDER('C1'); await fails(call('acceptOrder', 'C1', { orderId: y.id }), 'failed-precondition', /akaun anda sendiri/);
  });
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH AUDIT ANTI-PENIPUAN: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
