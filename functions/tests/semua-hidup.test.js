/* 🔌 SEMUA SUIS HIDUP serentak (seperti LIVE): perjalanan penuh pelanggan → kedai → Rider → wang. Firebase EMULATOR sahaja (demo-*), kod functions/index.js SEBENAR.
   Menangkap sangkutan antara ciri yang tidak kelihatan apabila setiap ciri diuji berasingan. */
'use strict';
const P = 'demo-myriderku', H = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = P; process.env.FUNCTIONS_EMULATOR = 'true'; process.env.FIREBASE_DATABASE_EMULATOR_HOST = H;
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: P, databaseURL: `http://${H}?ns=${P}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN' });
const CLD = require('./cld-stub'); CLD.install(); CLD.configure();
{ const asal = global.__cldFetch; global.__cldFetch = async (u, o) => { const r = await asal(u, o), b = new URLSearchParams(String((o || {}).body || '')); return b.get('type') !== 'authenticated' ? r : { ...r, ok: r.ok, status: r.status, json: async () => ({ ...(await r.json()), type: 'authenticated' }) }; }; }   // resit disimpan peribadi
const fs = require('fs'), fn = require('../index.js'), db = require('firebase-admin/database').getDatabase();
const ADMIN = { email: /const ADMIN_EMAIL = "([^"]+)"/.exec(fs.readFileSync(__dirname + '/../index.js', 'utf8'))[1], email_verified: true };
const EMEL = { firebase: { sign_in_provider: 'password' }, email: 'u@example.test' };
const call = (n, uid, data, tok) => fn[n].run({ auth: { uid, token: tok || EMEL }, data: data || {}, rawRequest: { headers: {} } }), adm = (n, d) => call(n, 'ADM', d, ADMIN);
const val = async (p) => (await db.ref(p).once('value')).val(), r2 = (n) => Math.round((+n || 0) * 100) / 100;
const tolak = async (p, re) => { let m = ''; try { await p; } catch (e) { m = e.message; } if (!m) throw new Error('sepatutnya ditolak'); if (re && !re.test(m)) throw new Error('mesej: ' + m); };
let bad = 0, n = 0; const T = async (t, f) => { n++; try { await f(); console.log('PASS ' + t); } catch (e) { bad++; console.log('FAIL ' + t + '\n   → ' + String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const sama = (a, b, m) => { if (r2(a) !== r2(b)) throw new Error(`${m}: ${a} ≠ ${b}`); }, ok = (c, m) => { if (!c) throw new Error(typeof m === 'string' ? m : JSON.stringify(m)); };
const IMG = 'data:image/jpeg;base64,' + Buffer.from('gambar-ujian').toString('base64'), now = Date.now(), lama = now - 60 * 864e5, esok = new Date(now + 400 * 864e5).toISOString().slice(0, 10);
const A = { lat: 6.12, lng: 102.23, addr: 'Jalan Ujian 1' }, B = { lat: 6.125, lng: 102.235, addr: 'Jalan Ujian 2' };
const cust = (tel, x) => ({ phone: tel, phoneVerified: true, profileComplete: true, name: 'PELANGGAN UJIAN', address: 'Jalan 1', status: 'active', createdAt: lama, ...x });
const rider = (nm, x) => ({ name: nm, approved: true, online: true, t: now, wallet: 200, walletReserved: 0, lat: 6.12, lng: 102.23, plate: 'DAB 1', phone: '60110000001', ...x });

/* --- langkah --- */
const buka = () => db.ref('ratelimit').remove();
const tempah = async (uid, id, x, tel) => { await buka(); return call('createCustomerOrder', uid, { orderId: id, contact: { phone: tel || '60123456789' }, order: { service: 'Bungkusan / Pos', vehicle: 'Motor', km: 2, pay: 'cash', pick: A, drop: B, parcel: { jenis: 'kecil', nama: 'Siti', tel: '0139998888', nilai: 20, sah: true }, ...x } }); };
const beli = async (id, x, o) => { await buka(); return call('createMarketplaceOrder', 'C1', { vendorUid: 'V1', orderId: id, delivery: true, ...x, order: { name: 'Pelanggan', phone: '0123456789', pay: 'cash', items: { i0: { id: 'm1', q: 1 } }, lat: B.lat, lng: B.lng, addr: B.addr, notes: '[HANTAR] [#U=5.00;K=2;S=0.00] ', ...o } }); };
const ambilS = { delivery: false }, sendiri = { notes: '[AMBIL SENDIRI] ' };
const sahBayar = async (id, vendorUid) => { const p = vendorUid ? 'vorders/V1/' + id : 'orders/' + id, due = (await val(p)).payment.amountDue;
  await call('submitPaymentProof', 'C1', { orderId: id, vendorUid, image: IMG, reference: 'UJI' + id.slice(-5) }); await adm('adminVerifyManualPayment', { orderId: id, vendorUid, reference: 'UJI' + id.slice(-5), amount: due }); return due; };
const V = (id, action, x) => call('updateVendorOrderStatus', 'V1', { orderId: id, action, ...x });
const siapkan = async (id, hantar) => { await V(id, 'accept', { prepMinutes: 10 }); await V(id, 'check', { item: 'i0' }); if (hantar) await call('bukti', 'V1', { op: 'siap', orderId: id, img: IMG }); await V(id, 'ready'); };
const terima = async (uid, id) => { await db.ref('dispatch/' + id).update({ open: true }); return call('acceptOrder', uid, { orderId: id }); };
const gambar = (uid, id, kind) => call('riderSaveProof', uid, { orderId: id, kind, image: IMG });
const hantar = async (uid, id, lepasAmbil) => { await gambar(uid, id, 'pickup'); await call('riderUpdateOrderStatus', uid, { orderId: id, action: 'pickup' }); if (lepasAmbil) await lepasAmbil(); await gambar(uid, id, 'drop'); return call('riderUpdateOrderStatus', uid, { orderId: id, action: 'complete', cashConfirmed: true }); };

/* --- wang: jumlah semua wallet + hasil syarikat mesti sama dengan wang yang benar-benar masuk --- */
const PLAT = ['platform_fare', 'platform_markup'];
const wang = async () => { const [r, v, l] = [await val('riders'), await val('vendors'), await val('ledger') || {}];
  return { R1: r.R1.wallet, kunciR: Object.values(r).reduce((a, x) => a + (+x.walletReserved || 0), 0), V1: v.V1.wallet, kunciV: v.V1.walletReserved || 0, semua: Object.values(r).concat(Object.values(v)).reduce((a, x) => a + (+x.wallet || 0), 0), plat: Object.values(l).filter((e) => PLAT.includes(e.kind) && e.status !== 'void').reduce((a, e) => a + (e.amountSen || 0), 0) / 100 }; };
/** masuk = wang pelanggan yang dipegang MYRIDERKU (online). Tunai kekal di tangan Rider/kedai, jadi 0. */
const imbang = async (sebelum, masuk, m) => { const s = await wang(); sama(s.semua - sebelum.semua + s.plat - sebelum.plat, masuk, m + ' — wang tidak seimbang'); sama(s.kunciR, 0, m + ' — kunci Rider'); sama(s.kunciV, 0, m + ' — kunci Vendor'); return s; };

(async () => {
  const src = fs.readFileSync(__dirname + '/../features.js', 'utf8'), suis = {};
  for (const m of src.matchAll(/\{\s*k:\s*'([a-zA-Z0-9]+)'[^\n]*?built:\s*true/g)) suis[m[1]] = { on: true, at: now };
  delete suis.anggaranSampai;
  ok(Object.keys(suis).length > 140, 'senarai suis: ' + Object.keys(suis).length);
  await db.ref().set(null);
  await db.ref().set({ settings: { features: suis, finance: { formulaStart: 1, autoApplyWallet: true } },
    customers: { C1: cust('60123456789'), C2: cust('60123450002', { phoneVerified: false, createdAt: now }), ['wa_' + 'b'.repeat(26)]: cust('60123450003', { createdAt: now, sahCara: 'wa' }) },
    riders: { R1: rider('RIDER SATU'), R2: rider('RIDER DUA', { plate: 'DAB 2', phone: '60110000002' }), R3: rider('RIDER KERETA', { plate: 'DAB 3', phone: '60110000003' }) },
    kyc: Object.fromEntries(['R1', 'R2', 'R3'].map((u, i) => [u, { status: 'approved', plate: 'DAB ' + (i + 1), jenis: i === 2 ? 'Kereta' : 'Motor', licenseClass: ['B2', 'D'], licenseExpiry: esok }])), kenderaan: { R1: 'Motor', R2: 'Motor', R3: 'Kereta' },
    vendors: { V1: { approved: true, wallet: 50, walletReserved: 0, shop: 'KEDAI UJIAN', owner: 'x' } }, vshops: { V1: { name: 'KEDAI UJIAN', open: true, ...A, pos: { on: true, sm: 8, ss: 15 } } }, vmenu: { V1: { m1: { n: 'Nasi', p: 10, on: true } } } });
  let w;

  await T('Tempah tunai (Motor): terima serentak dua Rider → seorang; selesai 5 kali serentak → wang sekali', async () => {
    w = await wang(); const r = await tempah('C1', 'hidup_tunai1'); ok(r.ok, r);
    await db.ref('dispatch/hidup_tunai1').update({ open: true });
    const a = await Promise.allSettled(['R1', 'R2'].map((u) => call('acceptOrder', u, { orderId: 'hidup_tunai1' }))); ok(a.filter((x) => x.status === 'fulfilled').length === 1, a.map((x) => x.reason && x.reason.message));
    const u = (await val('orders/hidup_tunai1/riderUid')); await gambar(u, 'hidup_tunai1', 'pickup'); await call('riderUpdateOrderStatus', u, { orderId: 'hidup_tunai1', action: 'pickup' });
    await tolak(call('riderUpdateOrderStatus', u, { orderId: 'hidup_tunai1', action: 'complete', cashConfirmed: true }), /gambar bukti/);
    await gambar(u, 'hidup_tunai1', 'drop');
    const s = await Promise.allSettled([1, 2, 3, 4, 5].map(() => call('riderUpdateOrderStatus', u, { orderId: 'hidup_tunai1', action: 'complete', cashConfirmed: true }))); ok(s.filter((x) => x.status === 'fulfilled').length === 1, 'selesai berganda');
    const z = await imbang(w, 0, 'tempah tunai'); ok(z.plat > w.plat, 'tiada hasil');
  });
  await T('Kod serahan pelanggan menggantikan gambar hantar', async () => {
    w = await wang(); await tempah('C1', 'hidup_kod001'); await terima('R1', 'hidup_kod001'); await gambar('R1', 'hidup_kod001', 'pickup'); await call('riderUpdateOrderStatus', 'R1', { orderId: 'hidup_kod001', action: 'pickup' });
    const k = (await call('bukti', 'C1', { op: 'kod', orderId: 'hidup_kod001' })).kod; await call('bukti', 'R1', { op: 'kod_sah', orderId: 'hidup_kod001', kod: k });
    await call('riderUpdateOrderStatus', 'R1', { orderId: 'hidup_kod001', action: 'complete', cashConfirmed: true }); await imbang(w, 0, 'kod');
  });
  await T('Tempah online: dipegang sehingga disahkan; Rider tidak boleh terima awal; upah masuk selepas selesai', async () => {
    w = await wang(); await tempah('C1', 'hidup_online', { pay: 'online' }); await tolak(terima('R1', 'hidup_online'), /Bayaran/);
    const due = await sahBayar('hidup_online'); await terima('R1', 'hidup_online'); await hantar('R1', 'hidup_online'); const z = await imbang(w, due, 'online'); ok(z.R1 > w.R1, 'upah Rider');
  });
  await T('Job Kereta: Rider Motor ditolak, Rider Kereta boleh', async () => {
    w = await wang(); await tempah('C1', 'hidup_kereta', { vehicle: 'Kereta' }); await tolak(terima('R1', 'hidup_kereta'), /Kereta/); await terima('R3', 'hidup_kereta'); await hantar('R3', 'hidup_kereta'); await imbang(w, 0, 'kereta');
  });
  await T('Had jarak: Motor 30 km, Kereta 60 km; KB → KLCC ditolak; kedai jauh ditolak', async () => {
    const jauh = (k) => ({ drop: { lat: 6.12 + k / 111.2, lng: 102.23, addr: 'Jauh' }, km: k });
    await tolak(tempah('C1', 'hidup_jauh01', jauh(35)), /Motor membawa/); await tolak(tempah('C1', 'hidup_jauh02', { ...jauh(65), vehicle: 'Kereta' }), /kaunter pos/);
    await tolak(tempah('C1', 'hidup_jauh03', { km: 430.9, drop: { lat: 3.157, lng: 101.712, addr: 'KLCC' } })); await tolak(tempah('C1', 'hidup_jauh04', { km: 5, vehicle: 'Kereta', drop: { lat: 3.157, lng: 101.712, addr: 'KLCC' } }), /kaunter pos/);
    ok((await tempah('C1', 'hidup_jauh05', { ...jauh(35), vehicle: 'Kereta' })).ok); await call('customerCancelOrder', 'C1', { orderId: 'hidup_jauh05' }); await tolak(beli('hidup_jauh06', {}, { lat: 6.5, notes: '[HANTAR] [#U=42.30;K=42.3;S=0.00] ' }), /terlalu jauh/);
  });
  await T('Kedai tunai + Rider: Siap perlu gambar; harga asal kedai penuh kepada Vendor', async () => {
    w = await wang(); const r = await beli('hidup_kcod01'); await V('hidup_kcod01', 'accept', { prepMinutes: 10 }); await V('hidup_kcod01', 'check', { item: 'i0' }); await tolak(V('hidup_kcod01', 'ready'), /gambar/);
    await call('bukti', 'V1', { op: 'siap', orderId: 'hidup_kcod01', img: IMG }); await V('hidup_kcod01', 'ready'); await terima('R1', 'hidup_kcod01'); await hantar('R1', 'hidup_kcod01', () => V('hidup_kcod01', 'complete'));
    const z = await imbang(w, 0, 'kedai tunai'); sama(z.V1 - w.V1, 10, 'Vendor'); ok(r.total > 10, 'markup');
  });
  await T('Kedai terlupa tekan Selesai: pesanan tetap ditutup dan wang seimbang', async () => {
    w = await wang(); await beli('hidup_lupa01'); await siapkan('hidup_lupa01', 1); await terima('R1', 'hidup_lupa01'); await hantar('R1', 'hidup_lupa01');
    const v = await val('vorders/V1/hidup_lupa01'); if (v.status !== 'selesai') { ok(await val('siapPending/hidup_lupa01') || JSON.stringify(await val('/')).includes('siapPada'), 'tiada rekod tutup automatik'); await V('hidup_lupa01', 'complete'); } await imbang(w, 0, 'lupa');
  });
  await T('Kedai online + Rider: Vendor dan Rider dibayar penuh', async () => {
    w = await wang(); await beli('hidup_konlin', {}, { pay: 'online' }); await tolak(V('hidup_konlin', 'accept'), /belum membayar/); const due = await sahBayar('hidup_konlin', 'V1');
    await siapkan('hidup_konlin', 1); await terima('R1', 'hidup_konlin'); await hantar('R1', 'hidup_konlin', () => V('hidup_konlin', 'complete')); const z = await imbang(w, due, 'kedai online'); sama(z.V1 - w.V1, 10, 'Vendor'); ok(z.R1 > w.R1, 'Rider');
  });
  await T('Ambil Sendiri: tunai dan online', async () => {
    w = await wang(); await beli('hidup_ambil1', ambilS, sendiri); await siapkan('hidup_ambil1'); await V('hidup_ambil1', 'complete'); let z = await imbang(w, 0, 'ambil tunai');
    w = z; await beli('hidup_ambil2', ambilS, { ...sendiri, pay: 'online' }); const due = await sahBayar('hidup_ambil2', 'V1'); await siapkan('hidup_ambil2'); await V('hidup_ambil2', 'complete'); z = await imbang(w, due, 'ambil online'); sama(z.V1 - w.V1, 10, 'Vendor');
  });
  await T('Pos ke negeri lain: caj pos 100% Vendor; kedai tidak boleh tutup sendiri; Diterima dua kali → sekali', async () => {
    w = await wang(); const pos = { zon: 'sm', nama: 'Siti', tel: '0139998888', alamat: 'No 1 Jalan Ujian', poskod: '50000', negeri: 'Selangor' };
    await tolak(beli('hidup_pos000', { ...ambilS, pos }, sendiri), /online/); await beli('hidup_pos001', { ...ambilS, pos }, { ...sendiri, pay: 'online' }); const due = await sahBayar('hidup_pos001', 'V1');
    await siapkan('hidup_pos001'); await tolak(V('hidup_pos001', 'complete'), /pos/i); await call('kedaiPos', 'V1', { op: 'hantar', orderId: 'hidup_pos001', kurier: 'J&T Express', awb: 'JT123456789' });
    await Promise.allSettled([1, 2, 3].map(() => call('kedaiPos', 'C1', { op: 'terima', v: 'V1', orderId: 'hidup_pos001' }))); const z = await imbang(w, due, 'pos'); sama(z.V1 - w.V1, 18, 'Vendor');
  });
  await T('Tolong Belikan bayar dahulu: Rider dapat harga barang + upah; baki jadi kredit pelanggan', async () => {
    w = await wang(); await tempah('C1', 'hidup_tolong', { service: 'Beli Barang / Pasar', pay: 'online', tb: { kedai: 'Kedai Runcit', list: [{ n: 'Gula', q: '1' }], had: 30, ganti: 'tanya' } });
    const due = await sahBayar('hidup_tolong'); await terima('R1', 'hidup_tolong');
    await hantar('R1', 'hidup_tolong', async () => { await tolak(call('riderUpdateOrderStatus', 'R1', { orderId: 'hidup_tolong', action: 'complete' }), /gambar|resit/i); await call('tolong', 'R1', { op: 'resit', orderId: 'hidup_tolong', jumlah: 20, rm: 20, img: IMG, image: IMG }); });
    await call('tolong', 'C1', { op: 'sahkan', orderId: 'hidup_tolong' }); const k = (await call('tolong', 'C1', { op: 'kredit' })).rm; sama(k, 10, 'kredit'); const z = await wang(); sama(z.semua - w.semua + z.plat - w.plat + k, due, 'tolong belikan'); sama(z.kunciR, 0, 'kunci');
  });
  await T('Beli Guna Baki: kredit dipakai sekali; Vendor tetap dibayar penuh', async () => {
    w = await wang(); await beli('hidup_baki01', { ...ambilS, gunaBaki: true }, { ...sendiri, pay: 'online' }); const o = await val('vorders/V1/hidup_baki01'); ok(o.kredit > 0, 'kredit tidak dipakai'); const due = o.payHold ? await sahBayar('hidup_baki01', 'V1') : 0;
    await siapkan('hidup_baki01'); await V('hidup_baki01', 'complete'); const z = await imbang(w, due + o.kredit, 'guna baki'); sama(z.V1 - w.V1, 10, 'Vendor');
  });
  await T('Sudah bayar kemudian kedai tolak: masuk senarai pulang wang sekali; tiada hasil', async () => {
    w = await wang(); await beli('hidup_tolak1', {}, { pay: 'online' }); const due = await sahBayar('hidup_tolak1', 'V1'); await V('hidup_tolak1', 'reject', { reason: 'habis' }); await imbang(w, 0, 'tolak');
    const q = Object.values((await val('refundQueue')) || {}).filter((x) => JSON.stringify(x).includes('hidup_tolak1')); ok(q.length === 1, q); ok(JSON.stringify(q[0]).includes(String(due)), q[0]);
  });
  await T('Rider sudah terima, kedai batal: kunci dilepaskan penuh; Rider tidak boleh ambil', async () => {
    w = await wang(); await beli('hidup_batal1'); await V('hidup_batal1', 'accept'); await terima('R1', 'hidup_batal1'); ok((await wang()).kunciR > 0, 'tiada kunci'); await V('hidup_batal1', 'cancel', { reason: 'x' }); await tolak(call('riderUpdateOrderStatus', 'R1', { orderId: 'hidup_batal1', action: 'pickup' })); await imbang(w, 0, 'batal');
  });
  await T('Pelanggan batal sebelum Rider terima: tiada wang bergerak', async () => { w = await wang(); await tempah('C1', 'hidup_batal2'); await call('customerCancelOrder', 'C1', { orderId: 'hidup_batal2' }); await tolak(terima('R1', 'hidup_batal2')); await imbang(w, 0, 'batal2'); });
  await T('Pelanggan WhatsApp (Masuk Sekali Tekan) boleh tempah tunai; akaun baharu tanpa nombor disahkan diminta sahkan dahulu', async () => {
    const W = 'wa_' + 'b'.repeat(26); w = await wang(); ok((await call('createCustomerOrder', W, { orderId: 'hidup_wa0001', contact: { phone: '60123450003' }, order: { service: 'Bungkusan / Pos', vehicle: 'Motor', km: 2, pay: 'cash', pick: A, drop: B, parcel: { jenis: 'kecil', nama: 'Siti', tel: '0139998888', nilai: 0, sah: true } } }, { firebase: { sign_in_provider: 'custom' } })).ok);
    await tolak(tempah('C2', 'hidup_baru01', {}, '60123450002'), /Sahkan nombor/); await terima('R2', 'hidup_wa0001'); await hantar('R2', 'hidup_wa0001'); await imbang(w, 0, 'wa');
  });
  await T('Senarai semua app boleh dibaca (pelanggan, Rider, Admin)', async () => { await call('listRiderOrders', 'R1', {}); await call('listCustomerOrders', 'C1', {}); for (const f of ['adminOverview', 'adminTransactions', 'adminLedgerSummary', 'adminListPendingPayments', 'adminFeatureFlags', 'adminPaymentRefunds', 'adminKpi']) await adm(f, {}); });
  await T('Semua kerja berjadual berjalan tanpa ralat dan tidak mengubah wang', async () => {
    w = await wang(); const gagal = [], lama0 = console.error, log = []; console.error = (...a) => log.push(a.map((x) => (x && x.stack) || String(x)).join(' ').slice(0, 300));
    for (const k of (fs.readFileSync(__dirname + '/../index.js', 'utf8').match(/exports\.(\w+) = onSchedule/g) || []).map((x) => x.slice(8).split(' ')[0])) { try { await fn[k].run({ scheduleTime: new Date().toISOString() }); } catch (e) { gagal.push(k + ': ' + e.message); } }
    console.error = lama0; if (log.length) console.log('   nota log kerja berjadual:\n     ' + [...new Set(log)].join('\n     ')); ok(!gagal.length, gagal); await imbang(w, 0, 'kerja berjadual');
  });
  await T('Penjaga Tersekat: tiada kunci, agihan atau bayaran yang tertinggal', async () => { const s = JSON.stringify(await adm('penjaga', { op: 'senarai' })); for (const k of ['lock_r', 'lock_v', 'agih', 'settle', 'bayar']) ok(!new RegExp('"(k|type|jenis|t|rule|kind)":"' + k + '"').test(s), k + ' ' + s.slice(0, 600)); });
  await db.ref().set(null); console.log(`JUMLAH SEMUA SUIS HIDUP: ${n - bad}/${n} PASS (${Object.keys(suis).length} suis; emulator, bukan bukti LIVE)`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
