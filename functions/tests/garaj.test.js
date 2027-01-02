/* Ujian emulator 🚘 Garaj Saya (garaj.js + acceptOrder + dispatch). Projek demo-* sahaja; Cloudinary ditiru.
   Jalankan: firebase emulators:exec --only database --project demo-myriderku "node functions/tests/garaj.test.js" */
'use strict';
const fs = require('fs'), path = require('path'), PROJECT = process.env.GP || 'demo-garaj', H = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT; process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${H}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true', CLOUDINARY_CLOUD_NAME: 'demo-cloud', CLOUDINARY_API_KEY: '1', CLOUDINARY_API_SECRET: 'rahsia-ujian' });
const HAPUS = [];
global.__cldFetch = async (u, o) => { const f = Object.fromEntries(new URLSearchParams(o.body)); if (/destroy/.test(u)) { HAPUS.push(f.public_id); return { ok: true, status: 200, json: async () => ({ result: 'ok' }) }; } return { ok: true, status: 200, json: async () => ({ public_id: f.folder + '/' + f.public_id, format: 'jpg', bytes: 9, type: f.type }) }; };
const fn = require('../index.js'), db = require('firebase-admin/database').getDatabase();
const EM = (fs.readFileSync(path.join(__dirname, '..', 'index.js'), 'utf8').match(/ADMIN_EMAIL = "([^"]+)"/) || [])[1], ADM = { uid: 'ADM', token: { email: EM, email_verified: true } };
let bad = 0; const T = async (n, f) => { try { await f(); console.log('PASS ' + n); } catch (e) { bad++; console.log('FAIL ' + n + ' → ' + String(e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(m + ': ' + JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); };
const G = (uid, d) => fn.garaj.run({ auth: uid === 'ADM' ? ADM : uid ? { uid, token: {} } : null, data: d, rawRequest: { headers: {} } });
const tolak = async (p, re) => { let e; try { await p; } catch (x) { e = x; } if (!e) throw new Error('sepatutnya ditolak ' + re); if (!re.test(e.message)) throw new Error('mesej: ' + e.message); };
const val = async (p) => (await db.ref(p).once('value')).val();
const FL = (k, on) => fn.adminFeatureFlags.run({ auth: ADM, data: { set: { [k]: on }, confirm: on ? 'AKTIF' : 'HENTI' }, rawRequest: { headers: {} } });
const IMG = 'data:image/jpeg;base64,' + Buffer.from('x').toString('base64'), dep = new Date(Date.now() + 300 * 864e5).toISOString().slice(0, 10), lepas = '2020-01-01';
const order = (v) => ({ status: 'baru', ref: 'X', customerUid: 'C', pay: 'online', vehicle: v, price: 5, riderPay: 3.95, fare: 5, pick: { lat: 6.1, lng: 102.2, addr: 'a' }, drop: { lat: 6.11, lng: 102.21, addr: 'b' }, createdAt: Date.now() });
const A = (uid, id) => fn.acceptOrder.run({ auth: { uid, token: {} }, data: { orderId: id }, rawRequest: { headers: {} } });
(async () => {
  await db.ref().set(null);
  const r = (n, p) => ({ name: n, phone: '0100000000', approved: true, online: true, lat: 6.1, lng: 102.2, t: Date.now(), wallet: 50, plate: p });
  await db.ref().update({ 'riders/R1': r('Satu', 'DAB 1'), 'riders/R2': r('Dua', 'DAB 2'), 'riders/R3': { name: 'Baru', plate: 'X 1' },
    'kyc/R1': { status: 'approved', plate: 'DAB 1', vehicle: 'Honda Wave', jenis: 'Motor', licenseClass: ['B2'], licenseExpiry: dep }, 'kyc/R2': { status: 'approved', plate: 'WXY 9', vehicle: 'Myvi', jenis: 'Kereta', licenseClass: ['B2', 'D'], licenseExpiry: dep }, 'kenderaan/R2': 'Kereta', 'kenderaan/R1': 'Motor' });
  let car;
  await T('Suis MATI: tiada perubahan; plat ikut rekod Rider', async () => { eq(await G('R1', { op: 'saya' }), { enabled: false }, 'mati'); eq(await val('garaj'), null, 'tiada tulisan'); await db.ref('orders/UJIAN-O0').set(order('Motor')); await db.ref('dispatch/UJIAN-O0').set({ open: true, at: 1 }); await A('R1', 'UJIAN-O0'); const o = await val('orders/UJIAN-O0'); eq([o.riderPlate, o.riderKend === undefined], ['DAB 1', true], 'asal'); await db.ref('orders/UJIAN-O0').remove(); });
  await FL('garajSaya', true);
  await T('Kenderaan sedia ada masuk automatik; Rider belum disahkan ditolak', async () => {
    const a = await G('R1', { op: 'saya' }), b = await G('R2', { op: 'saya' }); eq([a.senarai.length, a.senarai[0].j, a.senarai[0].plate, a.senarai[0].id === a.guna], [1, 'Motor', 'DAB 1', true], 'R1'); eq([b.senarai[0].j, b.senarai[0].plate], ['Kereta', 'WXY 9'], 'R2');
    await G('R1', { op: 'saya' }); eq(Object.keys(await val('garaj/R1')).length, 1, 'tiada pendua'); await tolak(G('R3', { op: 'saya' }), /Pengesahan Identiti/); eq(a.jenis.map((x) => x.j), ['Motor', 'Kereta'], 'pikap disembunyi');
  });
  await T('Tambah kereta: kelas lesen, gambar, plat disahkan; gambar disimpan peribadi', async () => {
    const d = { op: 'tambah', jenis: 'Kereta', plate: 'wxy 1234', model: 'Myvi putih', imgKend: IMG };
    await tolak(G('R1', d), /kelas lesen/); await tolak(G('R1', { ...d, kelas: 'D' }), /gambar lesen/); await tolak(G('R1', { ...d, kelas: 'D', imgLesen: IMG, plate: '!!' }), /plat/); await tolak(G('R1', { ...d, kelas: 'D', imgLesen: IMG, imgKend: '' }), /gambar kenderaan/i);
    await tolak(G('R1', { ...d, jenis: 'Van' }), /senarai/); await tolak(G('R1', { ...d, jenis: 'constructor' }), /senarai/);
    const x = await G('R1', { ...d, kelas: 'D', imgLesen: IMG }); car = x.senarai.find((v) => v.j === 'Kereta').id; eq(x.senarai.find((v) => v.id === car).st, 'semak', 'semak'); if (/pid|public|docs/.test(JSON.stringify(x))) throw new Error('butiran gambar terdedah');
    await tolak(G('R1', { ...d, kelas: 'D', imgLesen: IMG }), /sudah ada/); await tolak(G('R1', { op: 'pilih', id: car }), /disemak/); await tolak(G('R1', { op: 'pilih', id: '__proto__' }), /tidak ditemui/);
  });
  await T('Admin sahaja boleh semak; lulus menambah kelas lesen', async () => {
    await tolak(G('R1', { op: 'adminSenarai' }), /Admin/); await tolak(G('R1', { op: 'adminPutus', uid: 'R1', id: car, ok: true }), /Admin/);
    const L = (await G('ADM', { op: 'adminSenarai' })).list; eq([L.length, L[0].plate, L[0].kelas, /^https/.test(L[0].imgs.kend), /^https/.test(L[0].imgs.lesen)], [1, 'WXY 1234', 'D', true, true], 'senarai');
    await tolak(G('ADM', { op: 'adminPutus', uid: 'R1', id: car, ok: false }), /sebab/); await G('ADM', { op: 'adminPutus', uid: 'R1', id: car, ok: true }); eq(await val('kyc/R1/licenseClass'), ['B2', 'D'], 'kelas'); eq(await val('garajQueue'), null, 'baris kosong'); eq(await val('kenderaan/R1'), 'Motor', 'tidak bertukar sendiri');
  });
  await T('Motor tidak boleh ambil job Kereta; tukar satu tekan → boleh, plat & jenis betul walaupun Rider ubah plat sendiri', async () => {
    await db.ref('orders/UJIAN-K1').set(order('Kereta')); await db.ref('dispatch/UJIAN-K1').set({ open: true, at: 1 }); await tolak(A('R1', 'UJIAN-K1'), /Kereta/);
    const x = await G('R1', { op: 'pilih', id: car }); eq([x.guna, await val('kenderaan/R1'), await val('riders/R1/plate')], [car, 'Kereta', 'WXY 1234'], 'tukar'); await db.ref('riders/R1/plate').set('PALSU');
    await A('R1', 'UJIAN-K1'); const o = await val('orders/UJIAN-K1'); eq([o.riderPlate, o.riderKend, o.price, o.riderPay], ['WXY 1234', 'Kereta', 5, 3.95], 'pesanan');
  });
  await T('Dikunci semasa bertugas; tukar balik terus tanpa kelulusan semula', async () => {
    await tolak(G('R1', { op: 'pilih', id: 'asalMotor' }), /Siapkan pesanan/); await tolak(G('R1', { op: 'buang', id: car }), /sedang digunakan/); await db.ref('orders/UJIAN-K1/status').set('selesai');
    await G('R1', { op: 'pilih', id: 'asalMotor' }); eq([await val('kenderaan/R1'), await val('riders/R1/plate')], ['Motor', 'DAB 1'], 'motor'); await G('R1', { op: 'pilih', id: car }); eq(await val('kenderaan/R1'), 'Kereta', 'kereta semula');
  });
  await T('Kereta boleh ambil job Motor dengan upah Motor', async () => { await db.ref('orders/UJIAN-M1').set(order('Motor')); await db.ref('dispatch/UJIAN-M1').set({ open: true, at: 1 }); await A('R1', 'UJIAN-M1'); const o = await val('orders/UJIAN-M1'); eq([o.price, o.riderPay, o.riderKend], [5, 3.95, 'Kereta'], 'upah kekal'); await db.ref('orders/UJIAN-M1/status').set('selesai'); });
  await T('Dispatch: job Kereta hanya kepada yang sedang guna Kereta', async () => {
    await db.ref('garajGuna/R2').remove(); await db.ref('kenderaan/R2').set('Motor');
    const D = require('../dispatch'), dd = D(db, () => null, async (k) => k === 'garajSaya'); await dd.offer('UJIAN-DK', { vehicle: 'Kereta', pay: 'online', pick: { lat: 6.1, lng: 102.2 } }); eq(Object.keys((await val('dispatch/UJIAN-DK/candidates')) || {}), ['R1'], 'calon'); });
  await T('Lesen tamat: tidak boleh tukar atau terima', async () => { await db.ref('kyc/R1/licenseExpiry').set(lepas); await tolak(G('R1', { op: 'pilih', id: 'asalMotor' }), /tamat/); await db.ref('orders/UJIAN-M2').set(order('Motor')); await db.ref('dispatch/UJIAN-M2').set({ open: true, at: 1 }); await tolak(A('R1', 'UJIAN-M2'), /tamat/); await db.ref('kyc/R1/licenseExpiry').set(dep); });
  await T('Van/lori: wajib permit; disahkan tetapi belum boleh digunakan', async () => {
    await FL('garajBarang', true); const x = await G('R1', { op: 'saya' }); eq(x.jenis.length, 8, '8 jenis'); const d = { op: 'tambah', jenis: 'Van', plate: 'VAN 1', model: 'Hiace putih', imgKend: IMG };
    await tolak(G('R1', d), /Pembawa A/); await tolak(G('R1', { ...d, permit: 'A12345', permitExp: lepas, imgPermit: IMG }), /tamat/); await tolak(G('R1', { ...d, permit: 'A12345', permitExp: dep }), /gambar permit/);
    const y = await G('R1', { ...d, permit: 'A12345', permitExp: dep, imgPermit: IMG }), v = y.senarai.find((q) => q.j === 'Van').id; await G('ADM', { op: 'adminPutus', uid: 'R1', id: v, ok: true }); await tolak(G('R1', { op: 'pilih', id: v }), /belum dibuka/);
    await tolak(G('R1', { ...d, jenis: 'LoriBesar', plate: 'LRI 1', permit: 'A1234', permitExp: dep, imgPermit: IMG }), /kelas lesen/);
    await G('R1', { op: 'buang', id: v }); eq([await val('garaj/R1/' + v), HAPUS.length], [null, 2], 'buang + gambar dipadam');
  });
  await T('Aliran lama kyc jenisMinta diarah ke Garaj; rules tidak membuka data garaj', async () => {
    await tolak(fn.kyc.run({ auth: { uid: 'R1', token: {} }, data: { op: 'jenisMinta', jenis: 'Motor' }, rawRequest: { headers: {} } }), /Garaj Saya/);
    const rl = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'database.rules.json'), 'utf8')).rules; eq(['garaj', 'garajGuna', 'garajQueue', 'garajPlat'].filter((k) => rl[k]), [], 'rules');
  });
  await T('Suis dimatikan semula & jenis berubah → garaj menyelaraskan diri', async () => { await db.ref('kenderaan/R1').set('Motor'); const x = await G('R1', { op: 'saya' }); eq(x.guna, 'asalMotor', 'selaras'); });
  console.log(bad ? 'GAGAL ' + bad : 'SEMUA LULUS'); process.exit(bad ? 1 : 0);
})();
