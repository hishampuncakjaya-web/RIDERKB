/* Ujian GAMBAR PRODUK (Cloudinary Free, signed upload) — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/index.js SEBENAR.
   Cloudinary tiada emulator dan tidak boleh dihubungi dari persekitaran ujian: API Cloudinary digantikan dengan STUB
   (global.__cldFetch, hanya dibenarkan bila FUNCTIONS_EMULATOR=true) yang mengesahkan tandatangan SHA-1 dengan formula
   rasmi Cloudinary. Semua logik MYRIDERKU (identiti Vendor, pemilikan, had, format/saiz, cuba semula, edit, padam,
   kuota) diuji sebenar. Muat naik SEBENAR ke Cloudinary BELUM diuji — perlu akaun Cloudinary Pengasas.
   Jalankan: firebase emulators:exec --only database --project demo-myriderku "node functions/tests/images.test.js" */
'use strict';
const crypto = require('crypto');
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true',
  AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN',
  CLOUDINARY_API_SECRET: 'BELUM_DITETAPKAN', CLOUDINARY_CLOUD_NAME: 'BELUM_DITETAPKAN', CLOUDINARY_API_KEY: 'BELUM_DITETAPKAN' });

const fn = require('../index.js');
const { getDatabase } = require('firebase-admin/database');
const db = getDatabase();
const ADMIN = { email: 'mnhzuan@gmail.com', email_verified: true };
const CLOUD = 'myriderku-ujian', KEY = '123456789012345', SECRET = 'rahsiaUjianCloudinary_JANGAN_BOCOR';
const configure = () => Object.assign(process.env, { CLOUDINARY_CLOUD_NAME: CLOUD, CLOUDINARY_API_KEY: KEY, CLOUDINARY_API_SECRET: SECRET });

/* ---- Stub Cloudinary: simpanan, tandatangan, usage, resources, destroy ---- */
const CLD = { store: {}, destroyed: [], usagePct: 10, offline: false, calls: 0 };
const sha1 = (params) => crypto.createHash('sha1').update(Object.keys(params).sort().map((k) => k + '=' + params[k]).join('&') + SECRET).digest('hex');
const okAuth = (h) => (h && h.Authorization) === 'Basic ' + Buffer.from(KEY + ':' + SECRET).toString('base64');
const resp = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });
global.__cldFetch = async (url, opt = {}) => {
  CLD.calls++;
  if (CLD.offline) throw new Error('rangkaian terputus');
  const u = new URL(url);
  if (!u.pathname.startsWith('/v1_1/' + CLOUD + '/')) return resp(404, { error: { message: 'cloud salah' } });
  const rest = u.pathname.slice(('/v1_1/' + CLOUD + '/').length);
  if (rest === 'ping') { CLD.pings = (CLD.pings || 0) + 1; return okAuth(opt.headers) ? resp(200, { status: 'ok' }) : resp(401, { error: { message: 'Invalid api_key or api_secret' } }); }
  if (rest === 'usage') return okAuth(opt.headers) ? resp(200, { plan: 'Free', credits: { usage: CLD.usagePct / 4, limit: 25, used_percent: CLD.usagePct }, storage: { usage: 1000 }, bandwidth: { usage: 2000 } }) : resp(401, { error: { message: 'auth' } });
  if (rest.startsWith('resources/image/upload/')) {
    if (!okAuth(opt.headers)) return resp(401, { error: { message: 'auth' } });
    const pid = decodeURIComponent(rest.slice('resources/image/upload/'.length));
    const r = CLD.store[pid]; return r ? resp(200, r) : resp(404, { error: { message: 'Resource not found' } });
  }
  if (rest === 'image/destroy') {
    const b = new URLSearchParams(opt.body), pid = b.get('public_id');
    if (b.get('signature') !== sha1({ public_id: pid, timestamp: b.get('timestamp') }) || b.get('api_key') !== KEY) return resp(401, { error: { message: 'Invalid Signature' } });
    CLD.destroyed.push(pid); const had = !!CLD.store[pid]; delete CLD.store[pid]; return resp(200, { result: had ? 'ok' : 'not found' });
  }
  return resp(404, {});
};
/** Simulasi pelayar memuat naik ke Cloudinary dengan tandatangan daripada backend (Cloudinary mengesahkan tandatangan). */
function browserUpload(sig, { bytes = 120000, format = 'webp' } = {}) {
  const p = { allowed_formats: sig.allowedFormats, folder: sig.folder, public_id: sig.publicId, timestamp: sig.timestamp };
  if (sha1(p) !== sig.signature) throw new Error('Cloudinary: Invalid Signature');
  if (!sig.allowedFormats.split(',').includes(format === 'jpeg' ? 'jpg' : format) && format !== 'gif-bypass') throw new Error('Cloudinary: format tidak dibenarkan');
  const pid = sig.folder + '/' + sig.publicId;
  CLD.store[pid] = { public_id: pid, format: format === 'gif-bypass' ? 'gif' : format, bytes, secure_url: `https://res.cloudinary.com/${CLOUD}/image/upload/v1700000000/${pid}.${format === 'gif-bypass' ? 'gif' : format}` };
  return pid;
}

const results = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && (e.stack || e.message) || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const call = (name, uid, data, token) => fn[name].run({ auth: uid ? { uid, token: token || {} } : null, data: data || {}, rawRequest: { headers: {} } });
const fails = async (p, code, re) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ${e.code} ≠ ${code}: ${e.message}`); if (re && !re.test(e.message)) throw new Error('mesej: ' + e.message); return e; } throw new Error('sepatutnya gagal'); };
const val = async (p) => (await db.ref(p).once('value')).val();
const trig = (name, params, before, after) => fn[name].run({ params, data: { before: { val: () => before }, after: { val: () => after } } });
const upload = async (uid, itemId, o) => browserUpload(await call('productImageSign', uid, { itemId }), o);

(async () => {
  await db.ref().set(null);
  await db.ref().update({ 'vendors/V1': { approved: true, shop: 'Kedai Kak Yah' }, 'vendors/V2': { approved: true, shop: 'Kedai Lain' }, 'vendors/VX': { approved: false },
    'vmenu/V1/itemAAA001': { n: 'Nasi Kerabu', p: 8, st: -1, on: true }, 'vmenu/V1/itemBBB002': { n: 'Teh Ais', p: 2, st: -1, on: true },
    'vmenu/V1/itemLEG003': { n: 'Chicken chop', p: 6, st: -1, on: true, img: ['https://contoh-lama.test/chicken.jpg'] },
    'vmenu/V2/itemZZZ009': { n: 'Roti', p: 3, st: -1, on: true } });

  await T('Belum dikonfigurasi: tandatangan ditolak dengan arahan jelas; Admin nampak langkah setup; produk tanpa gambar masih boleh', async () => {
    await fails(call('productImageSign', 'V1', { itemId: 'itemAAA001' }), 'failed-precondition', /Cloud Name, API Key dan API Secret/);
    const s = await call('adminImageStatus', 'A1', {}, ADMIN);
    expect(s.configured === false && s.setup.length >= 4 && !s.apiSecretSet, JSON.stringify(s));
    const r = await call('productImagesSet', 'V1', { itemId: 'itemAAA001', keep: [], add: [] });   // tiada gambar: dibenarkan
    expect(r.imageCount === 0, 'tanpa gambar');
    expect(CLD.calls === 0, 'tiada panggilan Cloudinary semasa belum dikonfigurasi');
  });
  configure();
  await T('Identiti: tanpa log masuk / bukan Vendor / Vendor belum lulus ditolak; Admin sahaja boleh baca status', async () => {
    await fails(call('productImageSign', null, { itemId: 'itemAAA001' }), 'unauthenticated');
    await fails(call('productImageSign', 'C1', { itemId: 'itemAAA001' }), 'permission-denied');
    await fails(call('productImageSign', 'VX', { itemId: 'itemAAA001' }), 'permission-denied');
    await fails(call('productImageSign', 'V1', { itemId: '../x' }), 'invalid-argument');
    await fails(call('adminImageStatus', 'V1', {}), 'permission-denied');
  });
  await T('Tandatangan: sah (formula Cloudinary), folder kedai sendiri, public_id unik, hanya JPEG/PNG/WebP; API Secret TIDAK dipulangkan', async () => {
    const a = await call('productImageSign', 'V1', { itemId: 'itemAAA001' }), b = await call('productImageSign', 'V1', { itemId: 'itemAAA001' });
    expect(a.folder === 'myriderku/products/V1' && a.publicId !== b.publicId && /^p_itemAAA001_[0-9a-f]{12}$/.test(a.publicId), JSON.stringify(a));
    expect(a.allowedFormats === 'jpg,png,webp' && a.cloudName === CLOUD && a.apiKey === KEY && a.uploadUrl === `https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`, 'medan');
    expect(sha1({ allowed_formats: a.allowedFormats, folder: a.folder, public_id: a.publicId, timestamp: a.timestamp }) === a.signature, 'tandatangan tidak sah');
    expect(!JSON.stringify([a, b, await call('adminImageStatus', 'A1', {}, ADMIN)]).includes(SECRET), 'API Secret bocor!');
    expect(JSON.stringify(await val('/')).indexOf(SECRET) < 0, 'API Secret tersimpan dalam RTDB!');
  });
  await T('Ujian 1: muat naik SATU gambar → produk menyimpan productId, imageUrls (HTTPS), cloudinaryPublicIds, imageCount, updatedAt', async () => {
    const pid = await upload('V1', 'itemAAA001');
    const r = await call('productImagesSet', 'V1', { itemId: 'itemAAA001', keep: [], add: [pid] });
    const m = await val('vmenu/V1/itemAAA001');
    expect(r.imageCount === 1 && m.productId === 'itemAAA001' && m.imageCount === 1 && m.updatedAt > 0 && m.cloudinaryPublicIds[0] === pid, JSON.stringify(m));
    expect(/^https:\/\/res\.cloudinary\.com\//.test(m.imageUrls[0]) && m.img[0] === m.imageUrls[0] && m.n === 'Nasi Kerabu' && m.p === 8, 'URL/medan produk');
    expect(!JSON.stringify(m).includes('base64'), 'tiada Base64');
    expect((await val('vshops/V1/thumb')) === m.img[0], 'gambar kecil kedai');
    expect(!(await val('imgPending/V1/' + pid.split('/').pop())), 'rekod tertunda dibersihkan');
  });
  await T('Ujian 2: TIGA gambar diterima; gambar ke-4 ditolak (maksimum 3)', async () => {
    const cur = (await val('vmenu/V1/itemAAA001')).img;
    const p2 = await upload('V1', 'itemAAA001'), p3 = await upload('V1', 'itemAAA001'), p4 = await upload('V1', 'itemAAA001');
    await fails(call('productImagesSet', 'V1', { itemId: 'itemAAA001', keep: cur, add: [p2, p3, p4] }), 'invalid-argument', /Maksimum 3/);
    const r = await call('productImagesSet', 'V1', { itemId: 'itemAAA001', keep: cur, add: [p2, p3] });
    const m = await val('vmenu/V1/itemAAA001');
    expect(r.imageCount === 3 && m.imageUrls.length === 3 && m.cloudinaryPublicIds.length === 3, JSON.stringify(m));
  });
  await T('Ujian 3: gambar melebihi 5MB ditolak di pelayan (dan dipadam dari Cloudinary)', async () => {
    const pid = await upload('V1', 'itemBBB002', { bytes: 6 * 1024 * 1024 });
    await fails(call('productImagesSet', 'V1', { itemId: 'itemBBB002', keep: [], add: [pid] }), 'invalid-argument', /5MB/);
    expect(CLD.destroyed.includes(pid) && !(await val('vmenu/V1/itemBBB002/img')), 'imej besar dipadam & tidak disimpan');
  });
  await T('Ujian 4: format tidak disokong ditolak (Cloudinary menolak; jika terlepas, pelayan menolak GIF)', async () => {
    const sig = await call('productImageSign', 'V1', { itemId: 'itemBBB002' });
    let threw = false; try { browserUpload(sig, { format: 'gif' }); } catch (_) { threw = true; } expect(threw, 'Cloudinary sepatutnya menolak GIF (allowed_formats ditandatangani)');
    const pid = browserUpload(await call('productImageSign', 'V1', { itemId: 'itemBBB002' }), { format: 'gif-bypass' });
    await fails(call('productImagesSet', 'V1', { itemId: 'itemBBB002', keep: [], add: [pid] }), 'invalid-argument', /JPEG, PNG atau WebP/);
  });
  await T('Ujian 5 & 6: Internet terputus semasa pengesahan → gagal jelas, tiada perubahan; cuba semula berjaya TANPA gambar/produk berganda', async () => {
    const pid = await upload('V1', 'itemBBB002', { format: 'png' });
    CLD.offline = true;
    await fails(call('productImagesSet', 'V1', { itemId: 'itemBBB002', keep: [], add: [pid] }));
    CLD.offline = false;
    expect(!(await val('vmenu/V1/itemBBB002/img')), 'tiada perubahan separa');
    await call('productImagesSet', 'V1', { itemId: 'itemBBB002', keep: [], add: [pid] });
    const m1 = await val('vmenu/V1/itemBBB002');
    await call('productImagesSet', 'V1', { itemId: 'itemBBB002', keep: m1.img, add: [pid] });   // klien hantar semula yang sama
    const m2 = await val('vmenu/V1/itemBBB002'), menu = await val('vmenu/V1');
    expect(m2.imageCount === 1 && m2.cloudinaryPublicIds.length === 1 && Object.keys(menu).length === 3, 'berganda: ' + JSON.stringify(m2));
  });
  await T('Ujian 7 & 8: edit produk — gambar lama kekal jika tidak diganti; tukar gambar → lama dipadam dari Cloudinary', async () => {
    const m = await val('vmenu/V1/itemAAA001'), [k0, k1, k2] = m.img, [p0, p1, p2] = m.cloudinaryPublicIds;
    const np = await upload('V1', 'itemAAA001');
    const r = await call('productImagesSet', 'V1', { itemId: 'itemAAA001', keep: [k0, k1], add: [np] });   // ganti gambar ke-3
    const m2 = await val('vmenu/V1/itemAAA001');
    expect(m2.img[0] === k0 && m2.img[1] === k1 && m2.cloudinaryPublicIds.includes(p0) && m2.cloudinaryPublicIds.includes(np) && !m2.cloudinaryPublicIds.includes(p2), JSON.stringify(m2));
    expect(r.deleted === 1 && CLD.destroyed.includes(p2) && !CLD.destroyed.includes(p0) && !CLD.destroyed.includes(p1), 'hanya gambar diganti dipadam');
    expect(!m2.img.includes(k2), 'gambar lama tiada dalam rekod');
  });
  await T('Ujian 9: padam gambar — rekod dikemas kini; imej yang MASIH dirujuk produk lain TIDAK dipadam', async () => {
    const m = await val('vmenu/V1/itemAAA001'), shared = m.cloudinaryPublicIds[0], sharedUrl = m.img[0];
    await db.ref('vmenu/V1/itemBBB002').update({ img: [sharedUrl], imageUrls: [sharedUrl], cloudinaryPublicIds: [shared], imageCount: 1 });   // produk lain merujuk imej sama
    const before = CLD.destroyed.length;
    await call('productImagesSet', 'V1', { itemId: 'itemAAA001', keep: [m.img[1]], add: [] });
    const m2 = await val('vmenu/V1/itemAAA001');
    expect(m2.imageCount === 1 && m2.img.length === 1 && !m2.cloudinaryPublicIds.includes(shared), JSON.stringify(m2));
    expect(!CLD.destroyed.slice(before).includes(shared), 'imej yang masih dirujuk telah dipadam!');
    await call('productImagesSet', 'V1', { itemId: 'itemAAA001', keep: [], add: [] });
    const m3 = await val('vmenu/V1/itemAAA001');
    expect(m3.imageCount === 0 && !m3.img && m3.n === 'Nasi Kerabu', 'semua gambar dibuang, produk kekal');
  });
  await T('Gambar lama (bukan Cloudinary, cth. Chicken chop) kekal dan tidak dipadam; URL rawak klien ditolak', async () => {
    const pid = await upload('V1', 'itemLEG003');
    await call('productImagesSet', 'V1', { itemId: 'itemLEG003', keep: ['https://contoh-lama.test/chicken.jpg'], add: [pid] });
    const m = await val('vmenu/V1/itemLEG003');
    expect(m.img[0] === 'https://contoh-lama.test/chicken.jpg' && m.img.length === 2 && m.imageCount === 2, JSON.stringify(m));
    await fails(call('productImagesSet', 'V1', { itemId: 'itemLEG003', keep: ['https://laman-jahat.test/a.jpg'], add: [] }), 'permission-denied');
    await fails(call('productImagesSet', 'V1', { itemId: 'itemLEG003', keep: ['data:image/png;base64,AAAA'], add: [] }), 'permission-denied');
  });
  await T('Ujian 13: Vendor lain tidak boleh guna/ubah gambar kedai ini; public_id tanpa tandatangan MYRIDERKU ditolak', async () => {
    const pidA = await upload('V1', 'itemAAA001');
    await fails(call('productImagesSet', 'V2', { itemId: 'itemAAA001', keep: [], add: [pidA] }), 'not-found');            // produk bukan miliknya
    await fails(call('productImagesSet', 'V2', { itemId: 'itemZZZ009', keep: [], add: [pidA] }), 'permission-denied');    // imej kedai lain
    await fails(call('productImagesSet', 'V2', { itemId: 'itemZZZ009', keep: [(await val('vmenu/V1/itemLEG003')).img[1]], add: [] }), 'permission-denied');
    CLD.store['myriderku/products/V1/p_itemAAA001_tiruan0000'] = { format: 'webp', bytes: 10, secure_url: 'https://res.cloudinary.com/x/y.webp' };
    await fails(call('productImagesSet', 'V1', { itemId: 'itemAAA001', keep: [], add: ['myriderku/products/V1/p_itemAAA001_tiruan0000'] }), 'permission-denied', /tidak dimuat naik melalui MYRIDERKU/);
    await fails(call('productImagesSet', 'V1', { itemId: 'itemTIADA99', keep: [], add: [] }), 'not-found', /Simpan produk dahulu/);
  });
  await T('Produk dipadam → imej Cloudinary dibersihkan, KECUALI yang masih dirujuk produk lain', async () => {
    const m = await val('vmenu/V1/itemLEG003'), own = m.cloudinaryPublicIds[0];
    const shared = (await val('vmenu/V1/itemBBB002')).cloudinaryPublicIds[0];
    const before = CLD.destroyed.length;
    await trig('productImagesOnMenu', { v: 'V1', id: 'itemLEG003' }, m, null);
    const d = CLD.destroyed.slice(before);
    expect(d.includes(own), 'imej produk dipadam tidak dibersihkan');
    const b = await val('vmenu/V1/itemBBB002');
    await trig('productImagesOnMenu', { v: 'V1', id: 'itemZZZcopy' }, { cloudinaryPublicIds: [shared] }, null);
    expect(!CLD.destroyed.slice(before).includes(shared) && b.cloudinaryPublicIds[0] === shared, 'imej dikongsi telah dipadam!');
    const n0 = CLD.destroyed.length; await trig('productImagesOnMenu', { v: 'V1', id: 'itemBBB002' }, b, Object.assign({}, b, { n: 'Teh O' }));
    expect(CLD.destroyed.length === n0, 'kemas kini biasa tidak memadam apa-apa');
  });
  await T('Kuota: 85% → amaran Admin direkod; 100% → muat naik dihentikan dengan mesej, gambar sedia ada kekal; pulih bila kuota tersedia', async () => {
    CLD.usagePct = 85;
    const s = await call('adminImageStatus', 'A1', { refresh: true }, ADMIN);
    expect(s.configured && s.usage.pct === 85 && s.usage.level === 'amaran', JSON.stringify(s.usage));
    expect((await val('imgUsage/alerts/' + new Date().toISOString().slice(0, 7))).amaran > 0, 'amaran direkod');
    CLD.usagePct = 100; await call('adminImageStatus', 'A1', { refresh: true }, ADMIN);
    const imgsBefore = await val('vmenu/V1/itemBBB002/img');
    await fails(call('productImageSign', 'V1', { itemId: 'itemBBB002' }), 'resource-exhausted', /Kuota percuma/);
    expect(JSON.stringify(await val('vmenu/V1/itemBBB002/img')) === JSON.stringify(imgsBefore), 'gambar sedia ada tidak diusik');
    CLD.usagePct = 20; await call('adminImageStatus', 'A1', { refresh: true }, ADMIN);
    await call('productImageSign', 'V1', { itemId: 'itemBBB002' });
  });
  await T('Algoritma tandatangan = contoh rasmi dokumentasi Cloudinary (bebas daripada stub ujian)', async () => {
    const imgs = require('../images.js')({ ref: () => ({}) }, () => {}, () => {}, { cloudName: () => '', apiKey: () => '', apiSecret: () => '' });
    expect(imgs._sign({ timestamp: 1315060510, public_id: 'sample_image', eager: 'w_400,h_300,c_pad|w_260,h_200,c_crop' }, 'abcd') === 'bfd09f95f331f558cbd1320e67aa8d488770583e', 'tandatangan berbeza daripada dokumentasi Cloudinary');
  });
  await T('Invalid Signature: API Secret tidak sepadan → tandatangan TIDAK dikeluarkan (mesej jelas), Admin nampak TIDAK SAH; pulih selepas dibetulkan', async () => {
    Object.assign(process.env, { CLOUDINARY_API_SECRET: 'rahsiaSalahYangTidakSepadan_123' });
    await fails(call('productImageSign', 'V1', { itemId: 'itemAAA001' }), 'failed-precondition', /tidak sah \(API Key dan API Secret tidak sepadan\)/);
    const s = await call('adminImageStatus', 'A1', { refresh: true }, ADMIN);
    expect(s.credentials && s.credentials.state === 'salah' && !JSON.stringify(s).includes('rahsiaSalah'), JSON.stringify(s.credentials));
    expect((await val('imgUsage/credBad')) && !JSON.stringify(await val('/')).includes('rahsiaSalah'), 'credBad / rahsia dalam RTDB');
    configure();
    const a = await call('productImageSign', 'V1', { itemId: 'itemAAA001' });
    expect(sha1({ allowed_formats: a.allowedFormats, folder: a.folder, public_id: a.publicId, timestamp: a.timestamp }) === a.signature, 'pulih');
    expect((await call('adminImageStatus', 'A1', { refresh: true }, ADMIN)).credentials.state === 'ok' && !(await val('imgUsage/credBad')), 'status SAH');
  });
  await T('Nilai kunci ditampal dengan tanda petik / awalan NAMA= / ruang / CLOUDINARY_URL → dibersihkan, tandatangan sah', async () => {
    const chk = async () => { const a = await call('productImageSign', 'V1', { itemId: 'itemBBB002' }); expect(a.apiKey === KEY && sha1({ allowed_formats: a.allowedFormats, folder: a.folder, public_id: a.publicId, timestamp: a.timestamp }) === a.signature, 'tidak sah'); };
    Object.assign(process.env, { CLOUDINARY_API_SECRET: '"' + SECRET + '"', CLOUDINARY_API_KEY: " '" + KEY + "'\n" }); await chk();
    Object.assign(process.env, { CLOUDINARY_API_SECRET: 'CLOUDINARY_API_SECRET=' + SECRET + '\u200B' }); await chk();
    Object.assign(process.env, { CLOUDINARY_API_SECRET: 'cloudinary://' + KEY + ':' + SECRET + '@' + CLOUD, CLOUDINARY_API_KEY: 'BELUM_DITETAPKAN' }); await chk();
    Object.assign(process.env, { CLOUDINARY_API_SECRET: 'BELUM_DITETAPKAN', CLOUDINARY_API_KEY: 'BELUM_DITETAPKAN', CLOUDINARY_CLOUD_NAME: 'BELUM_DITETAPKAN', CLOUDINARY_URL: 'cloudinary://' + KEY + ':' + SECRET + '@' + CLOUD }); await chk();
    delete process.env.CLOUDINARY_URL; configure();
    const w = require('../lib/cldcred').shapeWarnings({ apiKey: KEY, apiSecret: KEY });
    expect(w.some((x) => /tertukar/.test(x)), 'amaran medan tertukar');
  });
  await T('Had penyalahgunaan: maksimum 30 tandatangan sehari setiap Vendor', async () => {
    const day = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
    await db.ref('imgRL/V2/' + day).set(29);
    await call('productImageSign', 'V2', { itemId: 'itemZZZ009' });
    await fails(call('productImageSign', 'V2', { itemId: 'itemZZZ009' }), 'resource-exhausted', /Had muat naik/);
  });

  for (const r of results) console.log(r.join(' | '));
  const f = results.filter((r) => r[0] === 'FAIL').length;
  console.log(`\nJUMLAH GAMBAR PRODUK: ${results.length - f}/${results.length} PASS`);
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
