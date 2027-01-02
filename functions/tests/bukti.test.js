/* Ujian 🗺️ Bukti Serahan (Cegah Tuntutan) — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const B = (uid, data) => call('bukti', uid, data);
const rider = (id, action, extra) => call('riderUpdateOrderStatus', 'RIDE01', Object.assign({ orderId: id, action }, extra || {}));
(async () => {
  await db.ref().set(null);
  const mkOrder = (id, st, vst) => ({
    ['orders/' + id]: { status: st, riderUid: 'RIDE01', customerUid: 'CUST01', pay: 'online', ref: 'RKB-' + id.slice(-3), createdAt: now - H, marketplace: { vendorUid: 'VEND01' } },
    ['vorders/VEND01/' + id]: { status: vst, delivery: true, customerUid: 'CUST01', ref: 'KDI-' + id.slice(-3), createdAt: now - H, items: { i0: { id: 'm1', n: 'Nasi', q: 1, cp: 8.8 } }, chk: { i0: now }, total: 8.8, pay: 'online', paymentStatus: 'paid' },
    ['mkIndex/' + id]: { vendorUid: 'VEND01' },
  });
  await db.ref().update(Object.assign({
    'riders/RIDE01': { name: 'Rider B', approved: true, wallet: 30 }, 'vendors/VEND01': { name: 'Vendor B', shop: 'Kedai B', approved: true, wallet: 10 },
    'customers/CUST01': { name: 'Pelanggan B', phone: '60120000000' }, 'customers/CUST02': { name: 'Lain', phone: '60120000001' },
  }, mkOrder('ordBK0001', 'diterima', 'diterima'), mkOrder('ordBK0002', 'diambil', 'siap')));
  await T('Suis MATI: Siap & ambil berjalan seperti biasa tanpa gambar (tiada perubahan aliran)', async () => {
    await db.ref().update(mkOrder('ordBK0009', 'diterima', 'diterima'));
    await call('updateVendorOrderStatus', 'VEND01', { orderId: 'ordBK0009', action: 'ready' });
    await rider('ordBK0009', 'pickup');
    expect((await val('orders/ordBK0009/status')) === 'diambil', 'pickup');
    await call('riderSaveProof', 'RIDE01', { orderId: 'ordBK0009', kind: 'drop', image: IMG });
    expect(String(await val('proofs/ordBK0009')).startsWith('data:image/'), 'cara lama (suis MATI)');
  });
  await flag('cegahTuntutan', true);
  await T('Kedai: Siap ditolak tanpa gambar bungkusan → gambar ke Cloudinary → Siap berjaya', async () => {
    await fails(call('updateVendorOrderStatus', 'VEND01', { orderId: 'ordBK0001', action: 'ready' }), 'failed-precondition', /gambar bungkusan/);
    await fails(B('VEND02', { op: 'siap', orderId: 'ordBK0001', img: IMG }), 'permission-denied');
    await B('VEND01', { op: 'siap', orderId: 'ordBK0001', img: IMG });
    const bi = await val('buktiImg/ordBK0001/siap');
    expect(bi && /^https:\/\//.test(bi.url) && (await val('vorders/VEND01/ordBK0001/packPhoto')), JSON.stringify(bi));
    await call('updateVendorOrderStatus', 'VEND01', { orderId: 'ordBK0001', action: 'ready' });
    expect((await val('vorders/VEND01/ordBK0001/status')) === 'siap', 'siap');
  });
  await T('Rider: ambil ditolak tanpa gambar; gambar ambil disimpan sebagai URL Cloudinary (bukan Base64)', async () => {
    await fails(rider('ordBK0001', 'pickup'), 'failed-precondition', /gambar barang/);
    await call('riderSaveProof', 'RIDE01', { orderId: 'ordBK0001', kind: 'pickup', image: IMG });
    const p = await val('proofsP/ordBK0001');
    expect(/^https:\/\//.test(p) && !String(p).includes('base64'), String(p).slice(0, 60));
    await rider('ordBK0001', 'pickup');
    expect((await val('orders/ordBK0001/status')) === 'diambil', 'diambil');
  });
  await T('Rider: selesai ditolak tanpa bukti hantar atau kod', async () => { await fails(rider('ordBK0001', 'complete'), 'failed-precondition', /kod serahan/); });
  let kod;
  await T('Kod serahan: pelanggan sahaja boleh lihat (4 digit, kekal sama); Rider tidak boleh baca terus', async () => {
    await fails(B('CUST02', { op: 'kod', orderId: 'ordBK0001' }), 'permission-denied');
    await fails(B('RIDE01', { op: 'kod', orderId: 'ordBK0001' }), 'permission-denied');
    kod = (await B('CUST01', { op: 'kod', orderId: 'ordBK0001' })).kod;
    expect(/^\d{4}$/.test(kod) && (await B('CUST01', { op: 'kod', orderId: 'ordBK0001' })).kod === kod, kod);
  });
  await T('Rider: kod salah ditolak; kod betul → selesai dibenarkan', async () => {
    await fails(B('RIDE01', { op: 'kod_sah', orderId: 'ordBK0001', kod: kod === '0000' ? '1111' : '0000' }), 'invalid-argument', /Kod salah/);
    await B('RIDE01', { op: 'kod_sah', orderId: 'ordBK0001', kod });
    expect(await val('orders/ordBK0001/dropCode'), 'dropCode');
    await rider('ordBK0001', 'complete');
    expect((await val('orders/ordBK0001/status')) === 'selesai', 'selesai');
  });
  await T('Kod dikunci selepas 5 cubaan salah; kod belum dibuka pelanggan → arahan guna gambar', async () => {
    await fails(B('RIDE01', { op: 'kod_sah', orderId: 'ordBK0002', kod: '1234' }), 'failed-precondition', /belum membuka/);
    const k2 = (await B('CUST01', { op: 'kod', orderId: 'ordBK0002' })).kod, w = k2 === '9999' ? '8888' : '9999';
    for (let i = 0; i < 5; i++) await fails(B('RIDE01', { op: 'kod_sah', orderId: 'ordBK0002', kod: w }), 'invalid-argument');
    await fails(B('RIDE01', { op: 'kod_sah', orderId: 'ordBK0002', kod: k2 }), 'resource-exhausted', /gambar/);
  });
  await flag('pusatTuntutan', true);
  await T('Had masa aduan: "barang salah" > 2 jam selepas selesai ditolak; "belum terima" dalam 24 jam diterima', async () => {
    await db.ref('orders/ordBK0001/t/selesai').set(now - 3 * H);
    await fails(call('tuntutan', 'CUST01', { op: 'hantar', role: 'customer', cat: 'salah', orderId: 'ordBK0001', text: 'Barang yang sampai bukan yang dipesan' }), 'failed-precondition', /2 jam/);
    await db.ref('ratelimit').remove();
    const r = await call('tuntutan', 'CUST01', { op: 'hantar', role: 'customer', cat: 'belum', orderId: 'ordBK0001', text: 'Saya tidak menerima barang walaupun selesai' });
    globalThis.CID = r.id;
  });
  await T('Admin: bukti dipapar (bungkusan, ambil, kod); terima tuntutan WAJIB pilih pihak bertanggungjawab', async () => {
    const v = await call('tuntutan', 'A1', { op: 'a_lihat', id: CID }, ADMIN);
    expect(/^https:/.test(v.bukti.siap) && /^https:/.test(v.bukti.ambil) && v.bukti.kodAt > 0 && v.liable.rider, JSON.stringify(v.bukti));
    await fails(call('tuntutan', 'A1', { op: 'a_jawab', id: CID, status: 'selesai', text: 'Tuntutan diterima selepas semakan bukti.' }, ADMIN), 'invalid-argument', /pihak yang bertanggungjawab/);
  });
  await T('Keputusan: pihak bertanggungjawab direkod; rekod kecuaian Rider +1; statistik pelanggan; TIADA wallet berubah', async () => {
    const w0 = JSON.stringify([await val('riders/RIDE01/wallet'), await val('vendors/VEND01/wallet'), await val('ledger')]);
    await call('tuntutan', 'A1', { op: 'a_jawab', id: CID, status: 'selesai', text: 'Tuntutan diterima. Kod serahan digunakan tetapi barang tidak lengkap.', liable: 'rider', remedy: 'refund_manual' }, ADMIN);
    expect((await val('claims/' + CID + '/liable')) === 'rider' && (await val('faultStats/RIDE01/n')) === 1 && (await val('claimStats/CUST01/ok')) === 1, 'rekod');
    expect(w0 === JSON.stringify([await val('riders/RIDE01/wallet'), await val('vendors/VEND01/wallet'), await val('ledger')]), 'wallet berubah!');
    const mine = (await call('tuntutan', 'CUST01', { op: 'saya' })).list.find((x) => x.id === CID);
    expect(mine.liableN === 'Rider', JSON.stringify(mine));
  });
  await flag('cegahTuntutan', false); await flag('pusatTuntutan', false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH BUKTI SERAHAN: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
