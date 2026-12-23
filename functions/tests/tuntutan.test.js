/* Ujian 🗺️ Pusat Tuntutan — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const unlock = () => db.ref('ratelimit').remove();
const TN = require('../tuntutan');
const IMG = 'data:image/jpeg;base64,' + Buffer.from('bukti-gambar-ujian-' + 'x'.repeat(300)).toString('base64');
const TC = (uid, data, tok) => call('tuntutan', uid, data, tok);
(async () => {
  await db.ref().set(null);
  await db.ref().update({
    'customers/C1': { name: 'Pelanggan Satu', phone: '60123456789', wallet: 0 }, 'customers/C2': { name: 'Pelanggan Dua', phone: '60123450000' },
    'riders/R1': { name: 'Rider Satu', approved: true, wallet: 42.5 }, 'vendors/VEND01': { name: 'Vendor Satu', shop: 'Kedai Satu', wallet: 77 },
    'orders/ordD0001': { customerUid: 'C1', riderUid: 'R1', status: 'selesai', ref: 'RKB-D01', pay: 'online', createdAt: now - 3 * H, marketplace: { vendorUid: 'VEND01' } },
    'vorders/VEND01/ordK0001': { customerUid: 'C1', status: 'selesai', ref: 'KDI-K01', pay: 'online', total: 25, createdAt: now - 2 * H },
    'orders/ordX0001': { customerUid: 'C2', status: 'selesai', ref: 'RKB-X01', createdAt: now },
  });
  await T('Fungsi tulen: SLA lewat (baru >24j, semak >72j; ditutup tidak pernah lewat)', async () => {
    expect(!TN.late({ status: 'baru', createdAt: now - 23 * H }, now) && TN.late({ status: 'baru', createdAt: now - 25 * H }, now), 'baru');
    expect(TN.late({ status: 'semak', createdAt: now - 99 * H, updatedAt: now - 73 * H }, now) && !TN.late({ status: 'selesai', createdAt: 0 }, now), 'semak/selesai');
  });
  await T('Suis pusatTuntutan MATI → ditolak dengan arahan guna Chat Sokongan', async () => { await fails(TC('C1', { op: 'cats' }), 'failed-precondition', /Chat Sokongan/); });
  await flag('pusatTuntutan', true);
  await T('Tetamu (anonymous) ditolak; peranan tanpa rekod ditolak', async () => {
    await fails(TC('C1', { op: 'hantar', role: 'customer', cat: 'lain', text: 'Masalah akaun saya sejak semalam' }, ANON), 'failed-precondition', /log masuk/);
    await fails(TC('C1', { op: 'hantar', role: 'rider', cat: 'lain', text: 'Masalah akaun saya sejak semalam' }), 'permission-denied');
  });
  let id1, no1;
  await T('Customer: pesanan orang lain ditolak; jenis "belum terima" wajib no. pesanan; pesanan sendiri → tiket TN- dengan bukti gambar (URL Cloudinary, tiada Base64)', async () => {
    await fails(TC('C1', { op: 'hantar', role: 'customer', cat: 'belum', orderId: 'ordX0001', text: 'Barang tidak sampai langsung ke rumah' }), 'permission-denied');
    await fails(TC('C1', { op: 'hantar', role: 'customer', cat: 'belum', text: 'Barang tidak sampai langsung ke rumah' }), 'invalid-argument', /nombor pesanan/);
    await fails(TC('C1', { op: 'hantar', role: 'customer', cat: 'belum', orderId: 'ordD0001', text: 'pendek' }), 'invalid-argument', /15 aksara/);
    await unlock();
    const r = await TC('C1', { op: 'hantar', role: 'customer', cat: 'belum', orderId: 'ordD0001', text: 'Barang tidak sampai walaupun status selesai', imgs: [IMG] });
    id1 = r.id; no1 = r.no;
    const c = await val('claims/' + id1);
    expect(/^TN-[A-Z0-9]{6}$/.test(no1) && c.status === 'baru' && c.ctx.ref === 'RKB-D01' && c.imgs.length === 1 && /^https:\/\//.test(c.imgs[0]) && !JSON.stringify(c).includes('base64'), JSON.stringify(c).slice(0, 300));
    expect((await val('claimsOpen/' + id1)) && (await val('claimsO/ordD0001_C1')) === id1, 'indeks');
  });
  await T('Satu tiket bagi setiap pesanan setiap pengguna; pesanan kedai (Ambil Sendiri) disemak melalui kedai', async () => {
    await unlock();
    await fails(TC('C1', { op: 'hantar', role: 'customer', cat: 'salah', orderId: 'ordD0001', text: 'Satu lagi tuntutan untuk pesanan sama' }), 'already-exists');
    const r = await TC('C1', { op: 'hantar', role: 'customer', cat: 'salah', orderId: 'ordK0001', v: 'VEND01', text: 'Item tidak lengkap, kurang satu bungkus' });
    expect((await val('claims/' + r.id + '/ctx/kind')) === 'kedai', 'kedai');
  });
  await T('Had kadar 30 saat & maksimum 3 tiket terbuka', async () => {
    await fails(TC('C1', { op: 'hantar', role: 'customer', cat: 'akaun', text: 'Tidak boleh tukar nombor telefon akaun' }), 'resource-exhausted', /tunggu/);
    await unlock(); await TC('C1', { op: 'hantar', role: 'customer', cat: 'akaun', text: 'Tidak boleh tukar nombor telefon akaun' });
    await unlock(); await fails(TC('C1', { op: 'hantar', role: 'customer', cat: 'lain', text: 'Tuntutan keempat yang sepatutnya ditolak' }), 'resource-exhausted', /3 tuntutan/);
  });
  await T('Rider: tuntutan upah atas pesanan sendiri', async () => {
    await unlock(); const r = await TC('R1', { op: 'hantar', role: 'rider', cat: 'upah', orderId: 'ordD0001', text: 'Upah pesanan ini belum masuk wallet' });
    expect((await val('claims/' + r.id + '/role')) === 'rider', 'rider');
  });
  await T('"Tuntutan saya": senarai sendiri sahaja; pengguna lain tidak boleh baca/balas tiket orang', async () => {
    const r = await TC('C1', { op: 'saya' });
    expect(r.list.length === 3 && r.list.every((x) => x.no && x.statusN && x.dueAt), JSON.stringify(r.list[0]));
    await fails(TC('C2', { op: 'balas', id: id1, text: 'cuba ganggu' }), 'not-found');
  });
  await T('Admin: senarai terbuka; tiket >24 jam ditanda LEWAT dan Admin Pro → Perlu Tindakan merah', async () => {
    await fails(TC('C1', { op: 'a_senarai' }), 'permission-denied');
    await db.ref('claims/' + id1 + '/createdAt').set(now - 25 * H);
    const r = await TC('A1', { op: 'a_senarai' }, ADMIN);
    expect(r.list.length === 4 && r.list[0].id === id1 && r.list[0].late === true && r.late === 1, JSON.stringify(r.list.map((x) => [x.no, x.late])));
    const ov = await call('adminOverview', 'A1', {}, ADMIN);
    const a = (ov.actions || []).find((x) => x.k === 'claim');
    expect(a && a.n === 4 && a.sev === 'crit' && /1 lewat/.test(a.label), JSON.stringify(a));
  });
  await T('Admin minta maklumat → pengguna balas → status kembali "Sedang disemak"', async () => {
    await TC('A1', { op: 'a_jawab', id: id1, status: 'perlu_info', text: 'Sila hantar gambar pintu rumah anda.' }, ADMIN);
    expect((await val('claims/' + id1 + '/status')) === 'perlu_info' && (await val('claims/' + id1 + '/firstReplyAt')), 'perlu_info');
    await TC('C1', { op: 'balas', id: id1, text: 'Ini gambarnya, tiada bungkusan di depan pintu.' });
    expect((await val('claims/' + id1 + '/status')) === 'semak', 'semak');
  });
  await T('Tutup tiket wajib keputusan bertulis; keputusan & tindakan direkod; TIADA wang/wallet/ledger berubah', async () => {
    await fails(TC('A1', { op: 'a_jawab', id: id1, status: 'selesai', text: 'ok' }, ADMIN), 'invalid-argument', /Keputusan bertulis/);
    const before = JSON.stringify([await val('customers/C1/wallet'), await val('riders/R1/wallet'), await val('vendors/VEND01/wallet'), await val('ledger'), await val('refundQueue')]);
    await TC('A1', { op: 'a_jawab', id: id1, status: 'selesai', text: 'Tuntutan diterima. Bayaran RM25 akan dipulangkan dalam 3 hari bekerja.', remedy: 'refund_manual', liable: 'kedai' }, ADMIN);
    const after = JSON.stringify([await val('customers/C1/wallet'), await val('riders/R1/wallet'), await val('vendors/VEND01/wallet'), await val('ledger'), await val('refundQueue')]);
    const c = await val('claims/' + id1);
    expect(c.status === 'selesai' && c.remedy === 'refund_manual' && /dipulangkan/.test(c.decision) && !(await val('claimsOpen/' + id1)) && before === after, before + ' / ' + after);
    const mine = (await TC('C1', { op: 'saya' })).list.find((x) => x.id === id1);
    expect(mine.decision && mine.remedyN === 'Bayaran dipulangkan (oleh Pasukan MYRIDERKU)' && !mine.late, JSON.stringify(mine));
    expect(Object.values(await val('adminAudit')).some((x) => x.action === 'tuntutan_selesai' && x.ref === no1), 'audit');
  });
  await T('Tiket ditutup tidak boleh dibalas/dibatalkan; tiket terbuka boleh dibatalkan pengguna', async () => {
    await fails(TC('C1', { op: 'balas', id: id1, text: 'tambahan' }), 'failed-precondition');
    const k = (await TC('C1', { op: 'saya' })).list.find((x) => x.status === 'baru');
    await TC('C1', { op: 'batal', id: k.id });
    expect((await val('claims/' + k.id + '/status')) === 'batal' && !(await val('claimsOpen/' + k.id)), 'batal');
  });
  await flag('pusatTuntutan', false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH PUSAT TUNTUTAN: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
