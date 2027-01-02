/* Ujian 🛠️ Servis Rumah + 📍 Titik Ambil — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const near = { lat: 6.1254, lng: 102.2381 };
const unlock = () => db.ref('ratelimit').remove();
const P = (o) => Object.assign({ jenis: 'kecil', nama: 'Siti Aminah', tel: '013-456 7890', nilai: 80, sah: true }, o || {});
const tempah = (id, extra, veh, svc) => ({ orderId: id, contact: { phone: '0123456789', recv: 'Lama' }, order: Object.assign({ km: 5, vehicle: veh || 'Motor', service: svc || 'Bungkusan / Pos', pay: 'online', itemEst: 0, notes: 'Parcel Shopee', pick: { ...near, addr: 'Kedai Online A' }, drop: { lat: 6.13, lng: 102.25, addr: 'Rumah B' } }, extra || {}) });
const CO = async (id, extra, veh, svc, uid) => { await unlock(); return call('createCustomerOrder', uid || 'CUST01', tempah(id, extra, veh, svc)); };
const SV = (uid, d, tok) => call('servis', uid, d, tok);
const TK = (uid, d, tok) => call('titik', uid, d, tok);
const fin = require('../lib/finance');
const slot = (hoursAhead) => { const d = new Date(Date.now() + hoursAhead * H); const myt = new Date(d.getTime() + 8 * H); myt.setUTCHours(10, 0, 0, 0); return myt.getTime() - 8 * H + (myt.getTime() - 8 * H < Date.now() + 2 * H ? 864e5 : 0); };
let seq = 0;
const BOOK = async (cust, v, items, o) => {
  o = o || {}; const orderId = 'ordSV' + String(++seq).padStart(5, '0') + 'x';
  await db.ref('ratelimit/mk_' + cust).remove();
  const r = await call('createMarketplaceOrder', cust, { vendorUid: v, orderId, delivery: o.delivery === true, voucher: o.voucher,
    servis: Object.assign({ at: slot(30), alamat: 'No 5, Jalan Mawar, Kota Bharu', lat: 6.13, lng: 102.25, nota: 'Aircond bocor' }, o.sv || {}),
    order: { items, pay: o.pay || 'online', name: 'Aiman', phone: '0123456789', notes: '[AMBIL SENDIRI] [#U=0.00;K=0;S=0.00] servis' } });
  return { orderId, r };
};
(async () => {
  await db.ref().set(null);
  await db.ref('settings/features/waktuOperasi').set({ on: false, by: 'ujian', at: Date.now() });   // 🕖 lalai kini HIDUP; ujian ini bukan tentang waktu operasi → bebas jam
  await db.ref().update({
    'customers/CUST01': { phone: '60123456789', phoneVerified: false, profileComplete: true, name: 'Aiman', address: 'Jalan Ujian 1', status: 'active', createdAt: now - 90 * 24 * H },
    'custOrders/CUST01/estX': { k: 'o', at: now - 9 * 864e5, pay: 'cash' }, 'orders/estX': { customerUid: 'CUST01', status: 'selesai' },
    'vendors/TUKANG1': { name: 'Aircond Pak Mat', shop: 'Aircond Pak Mat', approved: true, wallet: 0 }, 'vshops/TUKANG1': { name: 'Aircond Pak Mat', addr: 'Jalan Hamzah, Kota Bharu', lat: 6.12, lng: 102.24, open: false },
    'vendors/TUKANG2': { name: 'Belum Lulus', approved: true }, 'vshops/TUKANG2': { name: 'B', lat: 6.12, lng: 102.24 },
    'vendors/KEDAI01': { name: 'Runcit Ali', shop: 'Runcit Ali', approved: true }, 'vshops/KEDAI01': { name: 'Runcit Ali', addr: 'Lot 3, Jalan Pasar, Kota Bharu', lat: 6.131, lng: 102.251 },
    'riders/RIDE01': { name: 'Rider H', approved: true, wallet: 50 },
  });
  /* ========== SERVIS RUMAH ========== */
  await T('Servis Rumah suis MATI: ditolak dengan mesej jelas', async () => { await fails(SV('CUST01', { op: 'senarai' }), 'failed-precondition', /belum dibuka/); });
  await flag('servisRumah', true);
  await T('Daftar penyedia: Vendor diluluskan sahaja; kategori, telefon & persetujuan wajib; Admin lulus', async () => {
    await fails(SV('CUSTX', { op: 'daftar', nama: 'X', kat: ['Aircond'], tel: '0123456789', setuju: true }), 'failed-precondition', /Vendor/);
    await fails(SV('TUKANG1', { op: 'daftar', nama: 'Aircond Pak Mat', kat: [], tel: '0123456789', setuju: true }), 'invalid-argument', /kategori/);
    await fails(SV('TUKANG1', { op: 'daftar', nama: 'Aircond Pak Mat', kat: ['Aircond'], tel: '0123456789' }), 'failed-precondition', /bersetuju/);
    await SV('TUKANG1', { op: 'daftar', nama: 'Aircond Pak Mat', kat: ['Aircond', 'Elektrik & wayar'], tel: '0123456789', setuju: true, doc: IMG });
    expect((await val('svcS/TUKANG1')).status === 'menunggu' && /^https:/.test((await val('svcS/TUKANG1')).doc), 'menunggu + sijil Cloudinary');
    await fails(SV('TUKANG1', { op: 'item', n: 'Cuci aircond', cat: 'Aircond', unit: 'seunit', p: 80 }), 'failed-precondition', /disahkan/);
    await fails(SV('CUST01', { op: 'a_lulus', uid: 'TUKANG1' }), 'permission-denied');
    const L = await SV('A1', { op: 'a_senarai' }, ADMIN); expect(L.list.length === 1 && L.list[0].kat.length === 2, JSON.stringify(L));
    await SV('A1', { op: 'a_lulus', uid: 'TUKANG1' }, ADMIN);
    expect((await val('svcS/TUKANG1')).status === 'lulus', 'lulus');
  });
  let IT;
  await T('Penyedia tambah servis (harga RM10–3000, kategori & unit sah); pelanggan nampak harga = harga penyedia + max(RM1,10%)', async () => {
    await fails(SV('TUKANG1', { op: 'item', n: 'Cuci aircond', cat: 'Aircond', unit: 'seunit', p: 5 }), 'invalid-argument', /RM10/);
    IT = (await SV('TUKANG1', { op: 'item', n: 'Cuci aircond 1-1.5HP', cat: 'Aircond', unit: 'seunit', p: 80, desc: 'Cuci kimia' })).id;
    await SV('TUKANG1', { op: 'item', n: 'Pasang soket', cat: 'Elektrik & wayar', unit: 'sekali', p: 40 });
    const L = await SV('CUST01', { op: 'senarai', cat: 'Aircond', lat: 6.13, lng: 102.25 });
    expect(L.list.length === 1 && L.list[0].v === 'TUKANG1' && L.list[0].dari === 88 && L.list[0].n === 1, JSON.stringify(L.list));
    const K = await SV('CUST01', { op: 'kedai', v: 'TUKANG1' }); expect(K.items.length === 2 && K.items.find((x) => x.id === IT).p === 88, JSON.stringify(K.items));
    await fails(SV('CUST01', { op: 'kedai', v: 'TUKANG2' }), 'not-found');
  });
  let BO;
  await T('Tempah: slot 08:00–22:00 & ≥2 jam; alamat & lokasi wajib (≤40 km); ONLINE sahaja; tiada baucar; tiada penghantaran', async () => {
    await fails(BOOK('CUST01', 'TUKANG1', [{ id: IT, q: 1 }], { sv: { at: Date.now() + H } }), 'invalid-argument', /2 jam/);
    const late = slot(30) + 13 * H; await fails(BOOK('CUST01', 'TUKANG1', [{ id: IT, q: 1 }], { sv: { at: late } }), 'invalid-argument', /8:00 pagi/);
    await fails(BOOK('CUST01', 'TUKANG1', [{ id: IT, q: 1 }], { sv: { alamat: 'x' } }), 'invalid-argument', /alamat/);
    await fails(BOOK('CUST01', 'TUKANG1', [{ id: IT, q: 1 }], { sv: { lat: 3.1, lng: 101.6 } }), 'failed-precondition', /luar kawasan/);
    await fails(BOOK('CUST01', 'TUKANG1', [{ id: IT, q: 1 }], { pay: 'cash' }), 'failed-precondition', /Bayar Online/);
    await fails(BOOK('CUST01', 'TUKANG1', [{ id: IT, q: 1 }], { voucher: 'JIMAT10' }), 'failed-precondition', /Baucar/);
    await fails(BOOK('CUST01', 'TUKANG1', [{ id: IT, q: 1 }], { delivery: true }), 'invalid-argument', /penghantaran/);
  });
  await T('Tempahan sah: pesanan kedai sedia ada (kedai "tutup" tidak menghalang), markup formula sama, bayar dahulu (K1), slot & alamat untuk penyedia', async () => {
    const x = await BOOK('CUST01', 'TUKANG1', [{ id: IT, q: 2 }]); BO = x.orderId;
    const o = await val('vorders/TUKANG1/' + BO); const it = Object.values(o.items)[0];
    expect(o && o.servis && o.servis.alamat === 'No 5, Jalan Mawar, Kota Bharu' && /10:00$/.test(o.servis.label) && o.delivery === false && o.pay === 'online' && o.payHold, JSON.stringify(o && { sv: o.servis, d: o.delivery, h: o.payHold }));
    expect(o.sub === 160 && o.markup === 16 && o.total === 176 && it.p === 80 && /SERVIS RUMAH/.test(o.notes), JSON.stringify({ sub: o.sub, mk: o.markup, t: o.total, n: o.notes }));
    expect(!o.fee && !o.addr, 'tiada caj penghantaran');
  });
  await flag('servisRumah', false);
  /* ========== TITIK AMBIL ========== */
  const TKP = { lat: 6.131, lng: 102.251, addr: 'Lot 3, Jalan Pasar, Kota Bharu' };
  await T('Titik Ambil suis MATI: parcel dengan titik ditolak', async () => {
    await flag('hantarBarang', true);
    await fails(CO('ordTK00001', { parcel: P({ titik: 'KEDAI01' }), drop: TKP }), 'failed-precondition', /belum dibuka/);
  });
  await flag('titikAmbil', true);
  await T('Daftar Titik Ambil: Vendor diluluskan dengan lokasi; waktu buka, had parcel & persetujuan wajib; Admin lulus; senarai berdekatan', async () => {
    await fails(TK('CUST01', { op: 'daftar', jam: '9 pagi - 10 malam', maks: 30, setuju: true }), 'failed-precondition', /Vendor/);
    await fails(TK('KEDAI01', { op: 'daftar', jam: '9', maks: 30, setuju: true }), 'invalid-argument', /waktu buka/);
    await TK('KEDAI01', { op: 'daftar', jam: '9 pagi - 10 malam setiap hari', maks: 30, setuju: true });
    expect((await TK('CUST01', { op: 'senarai', lat: 6.13, lng: 102.25 })).list.length === 0, 'belum lulus tidak disenarai');
    await TK('A1', { op: 'a_lulus', uid: 'KEDAI01' }, ADMIN);
    const L = await TK('CUST01', { op: 'senarai', lat: 6.13, lng: 102.25 }); expect(L.list.length === 1 && L.list[0].v === 'KEDAI01' && L.list[0].km < 1, JSON.stringify(L));
  });
  let TO;
  await T('Hantar ke Titik Ambil: lokasi hantar MESTI kedai (≤150 m); tambang = formula biasa; pesanan direkod untuk kedai', async () => {
    await fails(CO('ordTK00002', { parcel: P({ titik: 'KEDAI01' }) }), 'invalid-argument', /lokasi Titik Ambil/);
    await CO('ordTK00003', { parcel: P({ titik: 'KEDAI01' }), drop: TKP }); TO = 'ordTK00003';
    const o = await val('orders/' + TO); expect(o.titik && o.titik.v === 'KEDAI01' && o.titik.nama === 'Runcit Ali' && o.fare === fin.deliveryFare(5, 'Motor') && o.parcel, JSON.stringify(o && { t: o.titik, f: o.fare }));
    expect((await val('titikIn/KEDAI01/' + TO)).st === 'otw', 'titikIn');
    const k = await TK('CUST01', { op: 'kod', orderId: TO }); expect(k.st === 'otw' && k.kod === null, JSON.stringify(k));
  });
  await T('Kedai terima parcel selepas Rider membawa → kod 6 digit kepada pengirim; serah hanya dengan kod betul; 5 cubaan salah dikunci', async () => {
    await fails(TK('KEDAI01', { op: 'terima', orderId: TO }), 'failed-precondition', /Rider belum/);
    await db.ref('orders/' + TO).update({ status: 'diambil', riderUid: 'RIDE01', riderName: 'Rider H' });
    const S = await TK('KEDAI01', { op: 'saya' }); const j = S.list.find((x) => x.id === TO);
    expect(j && j.penerima === 'Siti Aminah' && j.tel4 === '•••7890' && j.os === 'diambil', JSON.stringify(j));
    const r = await TK('KEDAI01', { op: 'terima', orderId: TO }); expect(/^\d{6}$/.test(r.kod), 'kod');
    const k = await TK('CUST01', { op: 'kod', orderId: TO }); expect(k.st === 'ada' && k.kod === r.kod, JSON.stringify(k));
    await fails(TK('CUST02', { op: 'kod', orderId: TO }), 'permission-denied');
    await fails(TK('TUKANG1', { op: 'serah', orderId: TO, kod: r.kod }), 'not-found');
    const bad = r.kod === '000000' ? '111111' : '000000';
    await fails(TK('KEDAI01', { op: 'serah', orderId: TO, kod: bad }), 'invalid-argument', /Kod salah/);
    await TK('KEDAI01', { op: 'serah', orderId: TO, kod: r.kod });
    expect((await val('titikIn/KEDAI01/' + TO)).st === 'diserah' && !(await val('titikIn/KEDAI01/' + TO)).kod, 'diserah, kod dipadam');
    await fails(TK('KEDAI01', { op: 'serah', orderId: TO, kod: r.kod }), 'failed-precondition', /sudah diserahkan/);
  });
  await T('Titik penuh / ditutup → pelanggan diminta pilih titik lain', async () => {
    await TK('KEDAI01', { op: 'buka', buka: false });
    await fails(CO('ordTK00004', { parcel: P({ titik: 'KEDAI01' }), drop: TKP }), 'failed-precondition', /tidak aktif/);
    await TK('KEDAI01', { op: 'buka', buka: true });
  });
  await T('Rider nampak nama Titik Ambil dalam senarai pesanan', async () => {
    await CO('ordTK00005', { parcel: P({ titik: 'KEDAI01' }), drop: TKP });
    const L = await call('listRiderOrders', 'RIDE01', {}); const j = Array.isArray(L.orders) ? L.orders.find((x) => x.id === 'ordTK00005') : L.orders.ordTK00005;
    expect(!j || (j.titik && j.titik.nama === 'Runcit Ali'), JSON.stringify(j && j.titik));
  });
  await T('🎪 Sewa Kenduri: item semajlis (kategori Sewa) → senarai jenis=sewa sahaja; kuantiti hingga 300; tempahan bertanda sewa', async () => {
    await flag('servisRumah', true);
    await SV('TUKANG1', { op: 'item', n: 'Kerusi plastik', cat: 'Sewa: Kerusi & meja', unit: 'semajlis', p: 10 });
    const sm = await val('smenu/TUKANG1'), k = Object.keys(sm).find((x) => sm[x].n === 'Kerusi plastik');
    const L1 = (await SV('CUST01', { op: 'senarai', jenis: 'sewa', lat: 6.13, lng: 102.25 })), L2 = (await SV('CUST01', { op: 'senarai', lat: 6.13, lng: 102.25 }));
    expect(L1.cats.every((c) => /^Sewa: /.test(c)) && L1.list.some((x) => x.v === 'TUKANG1' && x.dari === 11), JSON.stringify(L1.list));
    expect(!L2.cats.some((c) => /^Sewa: /.test(c)), 'kategori servis tidak bercampur sewa');
    await fails(BOOK('CUST01', 'TUKANG1', [{ id: k, q: 301 }]).then((x) => x.r), 'invalid-argument', /1 hingga 300/);
    const { orderId } = await BOOK('CUST01', 'TUKANG1', [{ id: k, q: 100 }]);
    const vo = await val('vorders/TUKANG1/' + orderId);
    expect(vo.sub === 1000 && vo.total === 1100 && vo.servis.sewa === true && /SEWA KENDURI/.test(vo.notes), JSON.stringify({ sub: vo.sub, t: vo.total, sv: vo.servis }));
  });
  await T('💼 Pasar: Jawatan Kosong (tanpa gambar, gaji /bulan), penipuan kerja ditolak; 🏠 Rumah Sewa perlu gambar; barang biasa tidak berubah', async () => {
    await flag('pasar', true);
    const PS = (uid, d) => call('pasar', uid, d);
    await fails(PS('KERJA1', { op: 'create', t: 'Kerja online mudah', d: 'Bayar yuran RM50 dahulu', p: 3000, cat: 'Jawatan Kosong', pt: 'bulan', area: 'Kota Bharu' }), 'invalid-argument', /bayaran/);
    await fails(PS('KERJA1', { op: 'create', t: 'Pembantu kedai', d: 'Sepenuh masa', p: 1700, cat: 'Jawatan Kosong', area: 'Kota Bharu' }), 'invalid-argument', /jenis harga/);
    const r = (await PS('KERJA1', { op: 'create', t: 'Pembantu kedai runcit', d: 'Sepenuh masa, bawa dokumen asal semasa temuduga', p: 1700, cat: 'Jawatan Kosong', pt: 'bulan', area: 'Kota Bharu' }));
    const it = await val('pasar/items/' + r.id);
    expect(it.pt === 'bulan' && it.cond === '' && !(it.img || []).length, JSON.stringify(it));
    await db.ref('ratelimit').remove();
    await fails(PS('RUMAH1', { op: 'create', t: 'Bilik sewa Kubang Kerian', d: 'Dekat HUSM', p: 350, cat: 'Rumah & Bilik Sewa', pt: 'bulan', area: 'Kubang Kerian' }), 'invalid-argument', /gambar sebenar rumah/);
    await fails(PS('RUMAH1', { op: 'create', t: 'Kipas KDK', d: 'elok', p: 50, cat: 'Perabot & Rumah', area: 'Kota Bharu', img: [IMG] }), 'invalid-argument', /Kategori atau keadaan/);
    const L = (await PS('CUST01', { op: 'list', cat: 'Jawatan Kosong' }));
    expect(L.items.length === 1 && L.items[0].pt === 'bulan', JSON.stringify(L.items));
    await flag('pasar', false);
  });
  await T('💡 Laporan Pintar Vendor Pro: cadangan tindakan dari data sebenar (bukan Pro: tiada cadangan)', async () => {
    await flag('vendorPro', true);
    const t0 = Date.now() - 864e5, up = {};
    for (let i = 0; i < 6; i++) up['vorders/KEDAI01/kp' + i] = { status: i < 2 ? 'batal' : 'selesai', createdAt: t0 + i * 60000, sub: 20, customerUid: 'C' + i, items: { a: { id: 'm1', n: 'Nasi Kerabu', q: 2 } } };
    up['vmenu/KEDAI01'] = { m1: { n: 'Nasi Kerabu', p: 8, on: true }, m2: { n: 'Laksam', p: 7, on: true } };
    await db.ref().update(up);
    const r0 = (await call('kedaiPro', 'KEDAI01', { op: 'laporan' })).r;
    expect(!r0.cadangan, 'bukan Pro tiada cadangan');
    await db.ref('vendorPro/KEDAI01').set({ until: Date.now() + 864e5 * 10 });
    const r = (await call('kedaiPro', 'KEDAI01', { op: 'laporan' })).r;
    const c = (r.cadangan || []).join(' | ');
    expect(/Nasi Kerabu/.test(c) && /Laksam/.test(c) && /tiada gambar/.test(c) && /batal 33%/.test(c), c);
    await flag('vendorPro', false); await flag('servisRumah', false);
  });
  await T('⭐ Iklan Tonjol Pasar: suis MATI ditolak → mohon (resit) → Admin lulus → iklan di atas senarai + hasil direkod; bukan pemilik ditolak', async () => {
    await flag('pasar', true);
    await fails(call('kedaiPro', 'KERJA1', { op: 'tonjolInfo' }), 'failed-precondition', /belum diaktifkan/);
    await flag('iklanPasar', true);
    await db.ref('publicConfig/payment').set({ bank: 'Bank Ujian', acc: '1234', name: 'MYRIDERKU' });
    const ids = Object.keys(await val('pasar/byUser/KERJA1')), id = ids[0];
    await db.ref('ratelimit').remove();
    await call('pasar', 'LAIN01', { op: 'create', t: 'Kipas berdiri KDK', d: 'elok', p: 60, cat: 'Perabot & Rumah', cond: 'terpakai', area: 'Kota Bharu', img: [IMG] });
    const info = await call('kedaiPro', 'KERJA1', { op: 'tonjolInfo' });
    expect(info.harga.t3 === 5 && info.harga.t7 === 10 && info.pay.bank === 'Bank Ujian', JSON.stringify(info));
    await fails(call('kedaiPro', 'LAIN01', { op: 'tonjol', item: id, pkg: 't3', resit: IMG }), 'not-found');
    await fails(call('kedaiPro', 'KERJA1', { op: 'tonjol', item: id, pkg: 't3' }), 'invalid-argument', /resit/);
    const r = await call('kedaiPro', 'KERJA1', { op: 'tonjol', item: id, pkg: 't7', resit: IMG, ref: 'REF1' });
    expect(r.rm === 10, 'RM10');
    await fails(call('kedaiPro', 'KERJA1', { op: 'tonjol', item: id, pkg: 't3', resit: IMG }), 'resource-exhausted');
    const L0 = await call('kedaiPro', 'A1', { op: 'a_senarai' }, ADMIN), q = L0.list.find((x) => x.id === r.id);
    expect(q && q.type === 'tonjol' && q.pkgN === '7 hari', JSON.stringify(q));
    await call('kedaiPro', 'A1', { op: 'a_lulus', id: r.id }, ADMIN);
    const it = await val('pasar/items/' + id);
    expect(+it.boost > Date.now() + 6.9 * 864e5, 'boost 7 hari');
    const L = await call('pasar', 'CUST01', { op: 'list' });
    expect(L.items[0].id === id && L.items[0].boost === true && !L.items.slice(1).some((x) => x.boost), JSON.stringify(L.items.map((x) => [x.id, x.boost])));
    const hs = Object.values((await val('kpHasil')) || {}).flatMap((m) => Object.values(m));
    expect(hs.some((h) => h.type === 'tonjol' && h.sen === 1000), 'hasil direkod');
    await flag('iklanPasar', false); await flag('pasar', false);
  });
  await T('💡 Kotak Cadangan: suis MATI ditolak → hantar (peranan disahkan) → Admin senarai & balas → pengguna nampak status; had 5 sehari; tanpa nama ditolak', async () => {
    const C = (uid, d, tok) => call('cadangan', uid, d, tok);
    await fails(C('CUST01', { op: 'saya' }), 'failed-precondition');
    await flag('kotakCadangan', true);
    await fails(C('ANON1', { op: 'hantar', jenis: 'cadangan', teks: 'Tambah pilihan jadual pesanan' }, ANON), 'unauthenticated');
    await fails(C('CUST01', { op: 'hantar', jenis: 'cadangan', teks: 'pendek' }), 'invalid-argument', /10 aksara/);
    const r = await C('CUST01', { op: 'hantar', role: 'rider', jenis: 'masalah', modul: 'Notifikasi', teks: 'Notifikasi pesanan kadang-kadang lambat sampai.', img: IMG });
    const c = await val('cadangan/' + r.id);
    expect(c.role === 'customer' && c.status === 'baru' && /^https:/.test(c.img), 'peranan palsu ditukar ke customer + gambar Cloudinary: ' + JSON.stringify(c));
    await C('TUKANG1', { op: 'hantar', role: 'vendor', jenis: 'cadangan', modul: 'Vendor', teks: 'Boleh tambah laporan jualan mingguan melalui e-mel?' });
    for (let i = 0; i < 4; i++) await C('CUST01', { op: 'hantar', jenis: 'pujian', teks: 'App semakin bagus, terima kasih ' + i });
    await fails(C('CUST01', { op: 'hantar', jenis: 'pujian', teks: 'Satu lagi pujian untuk app' }), 'resource-exhausted');
    await fails(C('CUST01', { op: 'a_senarai' }), 'permission-denied');
    const L = await C('A1', { op: 'a_senarai', status: 'baru' }, ADMIN);
    expect(L.list.length === 6 && L.list.some((x) => x.role === 'vendor') && L.modul.Notifikasi === 1, JSON.stringify(L.modul));
    await C('A1', { op: 'a_status', id: r.id, status: 'dirancang', balas: 'Terima kasih, kami sedang menambah baik notifikasi.' }, ADMIN);
    const M = await C('CUST01', { op: 'saya' }), x = M.list.find((y) => y.id === r.id);
    expect(x.status === 'dirancang' && /menambah baik/.test(x.balas) && !x.uid, JSON.stringify(x));
    await flag('kotakCadangan', false);
  });
  await T('🎁 Hantar Hadiah + 🤲 Sumbang Hidangan: suis MATI ditolak; hadiah → Rider nampak penerima; sumbang → lokasi mesti penerima, online sahaja, had sehari, log penderma', async () => {
    await db.ref().update({ 'vshops/KEDAI01/open': true, 'vmenu/KEDAI01/m1': { n: 'Nasi Kerabu', p: 8, on: true } });
    const km = 2, fee = fin.deliveryFare(km, 'Motor'); let seqH = 0;
    const MK = async (extra, o) => { o = o || {}; const orderId = 'ordHD' + String(++seqH).padStart(5, '0') + 'x'; await db.ref('ratelimit/mk_CUST01').remove();
      const r = await call('createMarketplaceOrder', 'CUST01', Object.assign({ vendorUid: 'KEDAI01', orderId, delivery: true,
        order: { items: [{ id: 'm1', q: 2 }], pay: o.pay || 'online', name: 'Aiman', phone: '0123456789', addr: o.addr || 'No 5, Jalan Mawar', lat: o.lat || 6.14, lng: o.lng || 102.26, notes: '[HANTAR] [#U=' + fee.toFixed(2) + ';K=' + km + ';S=0.00] ' } }, extra));
      return { orderId, r }; };
    await fails(MK({ hadiah: { nama: 'Siti', tel: '0134567890' } }), 'failed-precondition', /Hadiah belum/);
    await flag('hantarHadiah', true);
    await fails(MK({ hadiah: { nama: 'Siti', tel: '123' } }), 'invalid-argument', /telefon penerima/);
    const h = await MK({ hadiah: { nama: 'Siti Aminah', tel: '013-456 7890', dari: 'Aiman', ucapan: 'Selamat hari jadi!', kejut: true } });
    const vo = await val('vorders/KEDAI01/' + h.orderId);
    expect(vo.hadiah.tel === '60134567890' && vo.hadiah.kejut === true && /HADIAH untuk Siti Aminah \(KEJUTAN/.test(vo.notes) && vo.total === 18, JSON.stringify({ h: vo.hadiah, t: vo.total, n: vo.notes }));
    const mk2 = require('../marketplace')(db, (req) => req.auth.uid, () => false, {});
    await mk2.createDeliveryForMarketplace('KEDAI01', h.orderId);
    const od = await val('orders/' + h.orderId), oc = await val('orderContacts/' + h.orderId);
    expect(od.hadiah.ucapan === 'Selamat hari jadi!' && !od.hadiah.tel && oc.recv === 'Siti Aminah' && oc.recvPhone === '60134567890', JSON.stringify({ od: od.hadiah, oc }));
    await fails(MK({ sumbang: { id: 'pxxxxxxx1' } }), 'failed-precondition', /Sumbang Hidangan belum/);
    await flag('sumbangHidangan', true);
    const P = await call('sumbang', 'A1', { op: 'a_simpan', nama: 'Rumah Anak Yatim Al-Ikhlas', jenis: 'Rumah anak yatim', alamat: 'Lot 9, Jalan Kuala Krai, Kota Bharu', lat: 6.15, lng: 102.27, tel: '0199876543', had: 1 }, ADMIN);
    await fails(call('sumbang', 'CUST01', { op: 'a_simpan', nama: 'X' }), 'permission-denied');
    const L = await call('sumbang', 'CUST01', { op: 'senarai', lat: 6.131, lng: 102.251 });
    expect(L.list.length === 1 && L.list[0].baki === 1 && !L.list[0].tel, JSON.stringify(L.list));
    await fails(MK({ sumbang: { id: P.id } }, { lat: 6.14, lng: 102.26 }), 'failed-precondition', /lokasi penerima/);
    await fails(MK({ sumbang: { id: P.id } }, { lat: 6.15, lng: 102.27, pay: 'cash' }), 'failed-precondition', /online/);
    await fails(MK({ sumbang: { id: P.id }, hadiah: { nama: 'A', tel: '0134567890' } }, { lat: 6.15, lng: 102.27 }), 'invalid-argument', /bukan kedua/);
    const sb = await MK({ sumbang: { id: P.id } }, { lat: 6.15, lng: 102.27 });
    const vs = await val('vorders/KEDAI01/' + sb.orderId);
    expect(vs.sumbang.nama === 'Rumah Anak Yatim Al-Ikhlas' && /^Rumah Anak Yatim Al-Ikhlas, Lot 9/.test(vs.addr) && /SUMBANGAN/.test(vs.notes), JSON.stringify(vs.sumbang));
    await fails(MK({ sumbang: { id: P.id } }, { lat: 6.15, lng: 102.27 }), 'resource-exhausted', /cukup sumbangan/);
    await mk2.createDeliveryForMarketplace('KEDAI01', sb.orderId);
    expect((await val('orderContacts/' + sb.orderId)).recvPhone === '60199876543', 'Rider dapat telefon wakil penerima');
    const me = await call('sumbang', 'CUST01', { op: 'saya' }), A = await call('sumbang', 'A1', { op: 'a_senarai' }, ADMIN);
    expect(me.bil === 1 && A.list[0].bil30 === 1 && A.list[0].penderma30 === 1, JSON.stringify({ me, a: A.list[0] }));
    await flag('hantarHadiah', false); await flag('sumbangHidangan', false);
  });
  await T('🏡 Ejen Hartanah: Hartanah Dijual (harga hingga RM20 juta) + mohon lencana (No. REN disemak) → Admin lulus → iklan baharu berlencana', async () => {
    await flag('pasar', true); await db.ref('ratelimit').remove();
    const PS = (uid, d, tok) => call('pasar', uid, d, tok);
    await fails(PS('EJEN01', { op: 'ejen', nama: 'Ahmad Ejen', ren: 'ABC', agensi: 'Hartanah Maju', setuju: true }), 'invalid-argument', /pendaftaran tidak sah/);
    await PS('EJEN01', { op: 'ejen', nama: 'Ahmad Ejen', ren: 'REN 12345', agensi: 'Hartanah Maju Sdn Bhd', setuju: true });
    expect((await PS('EJEN01', { op: 'ejenSaya' })).ejen.status === 'menunggu', 'menunggu');
    await fails(PS('EJEN01', { op: 'admin', act: 'ejen_set', uid: 'EJEN01', st: 'lulus' }), 'permission-denied');
    const L = await PS('A1', { op: 'admin', act: 'ejen_list' }, ADMIN); expect(L.list.some((e) => e.uid === 'EJEN01' && e.ren === 'REN12345'), 'senarai admin');
    await PS('A1', { op: 'admin', act: 'ejen_set', uid: 'EJEN01', st: 'lulus' }, ADMIN);
    const r = await PS('EJEN01', { op: 'create', t: 'Teres 2 tingkat Taman Desa', d: '4 bilik, 3 bilik air, pegangan bebas', p: 450000, cat: 'Hartanah Dijual', pt: 'sekali', area: 'Kota Bharu', img: [IMG] });
    const it = await val('pasar/items/' + r.id);
    expect(it.p === 450000 && it.ejen && it.ejen.ren === 'REN12345', JSON.stringify(it.ejen));
    await db.ref('ratelimit').remove();
    await fails(PS('LAIN01', { op: 'create', t: 'Kipas KDK baru', d: 'elok', p: 450000, cat: 'Perabot & Rumah', cond: 'baru', area: 'KB', img: [IMG] }), 'invalid-argument', /RM20,000/);
    await flag('pasar', false);
  });
  await T('⏱️ Rider Aktif: suis MATI ditolak; ping kira masa (≤6 minit, terlalu kerap diabaikan, jurang besar = sesi baharu); streak ≥30 minit; kawasan sibuk dari pesanan BARU sebenar', async () => {
    let T0 = Date.UTC(2027, 1, 10, 2, 0, 0); const clock = () => T0;
    const ak = require('../aktif')(db, (req) => { if (!req.auth) throw new Error('auth'); return req.auth.uid; }, () => false, { feat: { isOn: async (k) => !!(await val('settings/features/' + k + '/on')) }, now: clock });
    const P = (uid, d) => ak.api.riderAktif({ auth: { uid }, data: d });
    await db.ref().update({ 'riders/RDAK1': { approved: true, name: 'Rider Aktif' }, 'riders/RDAK2': { approved: false } });
    await fails(P('RDAK1', { op: 'ping', lat: 6.13, lng: 102.25 }), 'failed-precondition', /belum diaktifkan/);
    await flag('riderAktif', true);
    await fails(P('RDAK2', { op: 'ping', lat: 6.13, lng: 102.25 }), 'permission-denied');
    await fails(P('RDAK1', { op: 'ping', lat: 0, lng: 0 }), 'invalid-argument');
    const base = Object.values((await val('orders')) || {}).filter((o) => o && o.status === 'baru' && !o.riderUid && !o.payHold && o.pick && Math.abs(o.pick.lat - 6.13) < 0.04 && Math.abs(o.pick.lng - 102.25) < 0.04).length;
    await db.ref().update({ 'orders/akO1': { status: 'baru', pick: { lat: 6.14, lng: 102.26 } }, 'orders/akO2': { status: 'baru', payHold: true, pick: { lat: 6.14, lng: 102.26 } }, 'orders/akO3': { status: 'baru', pick: { lat: 5.4, lng: 100.3 } }, 'orders/akO4': { status: 'diterima', pick: { lat: 6.14, lng: 102.26 } } });
    let r = await P('RDAK1', { op: 'ping', lat: 6.13, lng: 102.25 });
    expect(r.hari === 0 && r.streak === 0 && r.sibuk === base + 1, 'mula sesi ' + JSON.stringify(r));
    T0 += 2 * 60e3; r = await P('RDAK1', { op: 'ping', lat: 6.13, lng: 102.25 }); expect(r.dikira === false && r.hari === 0, 'terlalu kerap diabaikan');
    for (let i = 0; i < 7; i++) { T0 += 5 * 60e3; r = await P('RDAK1', { op: 'ping', lat: 6.13, lng: 102.25 }); }
    expect(Math.abs(r.hari - 37) <= 1 && r.cukup && r.streak === 1, '37 minit, streak 1 ' + JSON.stringify(r));
    T0 += 60 * 60e3; r = await P('RDAK1', { op: 'ping', lat: 6.13, lng: 102.25 }); expect(Math.abs(r.hari - 37) <= 1, 'jurang 1 jam tidak dikira ' + r.hari);
    await db.ref('riderOn/RDAK1/d').update({ [ak.ymd(T0 - 864e5)]: 45, [ak.ymd(T0 - 2 * 864e5)]: 31, [ak.ymd(T0 - 3 * 864e5)]: 10 });
    r = await P('RDAK1', { op: 'saya' }); expect(r.streak === 3 && r.minggu >= 113 && r.sibuk === base + 1, 'streak 3 hari ' + JSON.stringify(r));
    await flag('riderAktif', false);
  });
  for (const k of ['titikAmbil', 'hantarBarang']) await flag(k, false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH SERVIS RUMAH + TITIK AMBIL: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
