/* 🔐 Kunci per pesanan (lib/kunci.js) + Rules rating/nama — EMULATOR sahaja, kod functions/index.js sebenar. Bukan bukti LIVE. */
'use strict';
const P = 'demo-myriderku', H = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000', fs = require('fs'), path = require('path');
process.env.GCLOUD_PROJECT = P; process.env.FUNCTIONS_EMULATOR = 'true'; process.env.FIREBASE_DATABASE_EMULATOR_HOST = H;
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: P, databaseURL: `http://${H}?ns=${P}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN' });
const fn = require('../index.js'), db = require('firebase-admin/database').getDatabase(), K = require('../lib/kunci');
const RULES = fs.readFileSync(__dirname + '/../../database.rules.json', 'utf8');
const ADMIN = { email: /auth\.token\.email == '([^']+)'/.exec(RULES)[1], email_verified: true };
const call = (f, uid, data, tok) => fn[f].run({ auth: { uid, token: tok || {} }, data, rawRequest: { headers: {} } }), adm = (f, d) => call(f, 'ADM', d, ADMIN);
const val = async (p) => (await db.ref(p).once('value')).val(), cuba = (p) => p.then(() => 'ok', (e) => e.message);
let bad = 0; const ok = (n, x, m) => { console.log((x ? 'PASS ' : 'FAIL ') + n + (x ? '' : ' → ' + JSON.stringify(m))); if (!x) bad++; };
const L = Date.now() - 3600e3, loc = { lat: 5, lng: 102, addr: 'Uji' };
const runner = (x) => ({ ref: 'RK', customerUid: 'C1', name: 'uji', status: 'diterima', riderUid: 'R1', createdAt: L, fare: 5, price: 5, km: 2, vehicle: 'Motor', service: 'Barang', pick: loc, drop: loc, pay: 'cash', need: 5, escrow: 1, walletReservedBy: 'R1', walletReservedAmount: 5, walletReservationReleased: false, ...x });
const kedai = (x) => runner({ need: 16, walletReservedAmount: 16, itemEst: 11, vendorSub: 10, mkShare: 1, marketplace: { vendorUid: 'V1', oid: 'ordr01' }, ...x });
const vo = (x) => ({ ref: 'KD', customerUid: 'C1', status: 'siap', createdAt: L, delivery: true, pay: 'cash', sub: 10, markup: 1, total: 11, escrow: 1, items: { i0: { n: 'Nasi', q: 1, p: 11 } }, ...x });
const asas = (more) => db.ref().set({ settings: { finance: { formulaStart: 1, autoApplyWallet: true } }, customers: { C1: { name: 'uji', status: 'active' } },
  riders: { R1: { approved: true, online: true, wallet: 100, walletReserved: 0, name: 'R SATU' }, R2: { approved: true, online: true, wallet: 100, name: 'R DUA' } }, vendors: { V1: { approved: true, wallet: 0 } }, ...more });
const R1 = (w, h, more) => ({ R1: { approved: true, online: true, wallet: w, walletReserved: h, name: 'R SATU', ...more }, R2: { approved: true, online: true, wallet: 100, walletReserved: 0, name: 'R DUA' } });
(async () => {
  const src = ['index.js', 'adminpesanan.js', 'tutup.js', 'penjaga.js'].map((f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n');
  ok('tiada lagi transaksi pada akar database', !/\.ref\((["'])\/\1\)\.transaction|\.ref\(\)\.transaction/.test(src));

  await asas({ riders: R1(100, 21), orders: { ordr01: runner(), lain: runner({ need: 16, walletReservedAmount: 16 }) } });
  ok('baki tidak boleh dilepaskan semasa job berjalan', /masih berjalan/.test(await cuba(call('releaseCodReservation', 'R1', { orderId: 'ordr01' }))) && (await val('riders/R1/walletReserved')) === 21);
  await call('riderUpdateOrderStatus', 'R1', { orderId: 'ordr01', action: 'pickup' });
  const x = await Promise.all(Array.from({ length: 8 }, () => cuba(call('riderUpdateOrderStatus', 'R1', { orderId: 'ordr01', action: 'complete', cashConfirmed: true }))));
  const r = await val('riders/R1');
  ok('8 tekanan Selesai serentak: satu berjaya', x.filter((y) => y === 'ok').length === 1, x);
  ok('runner tunai RM5: wallet −RM1.05, hanya kunci pesanan ini dilepaskan', r.wallet === 98.95 && r.walletReserved === 16, r);
  ok('catatan sementara dibersihkan', !(await val('orders/ordr01/kunciOp')));

  await asas({ riders: R1(100, 16), orders: { ordr01: kedai() }, vorders: { V1: { ordr01: vo() } } });
  await call('riderUpdateOrderStatus', 'R1', { orderId: 'ordr01', action: 'pickup' });
  let a = await val('riders/R1'); ok('kedai tunai, Ambil: −RM10 kepada kedai, kunci RM16 → RM6', a.wallet === 90 && a.walletReserved === 6 && (await val('vendors/V1/wallet')) === 10, a);
  await call('riderUpdateOrderStatus', 'R1', { orderId: 'ordr01', action: 'complete', cashConfirmed: true });
  a = await val('riders/R1'); ok('kedai tunai, Selesai: markup & komisen ditolak sekali, kunci RM0', a.wallet === 87.95 && a.walletReserved === 0, a);

  /* Sambungan terputus */
  await asas({ riders: R1(100, 21), orders: { ordr01: runner({ status: 'batal', walletReservationReleased: true, kunciOp: { '9_1': { u: 'R1', a: 500 } } }) } });
  await Promise.all(Array.from({ length: 10 }, () => K.flush(db, 'ordr01')));
  ok('terputus SEBELUM wallet: 10 sambungan serentak melepaskan RM5 sekali', (await val('riders/R1/walletReserved')) === 16 && !(await val('orders/ordr01/kunciOp')), await val('riders/R1'));
  await db.ref('orders/ordr01/kunciOp/9_1').set({ u: 'R1', a: 500 }); await K.flush(db, 'ordr01');
  ok('terputus SELEPAS wallet: tidak dilepaskan dua kali', (await val('riders/R1/walletReserved')) === 16 && !(await val('orders/ordr01/kunciOp')));
  await asas({ settings: { features: { penjagaTersekat: true } }, riders: R1(100, 5), orders: { ordr01: runner({ status: 'batal', walletReservationReleased: true, kunciOp: { '9_1': { u: 'R1', a: 500 } } }) } });
  const pj = await adm('penjaga', { op: 'senarai' });
  ok('Penjaga menyambung sendiri; tiada amaran palsu', (await val('riders/R1/walletReserved')) === 0 && !pj.items.some((i) => i.cat === 'lock_r'), pj.items);
  await asas({ riders: R1(100, 5, { kunciTanda: JSON.stringify({ 'lama:1_1': 1, 'hidup:2_1': 1 }) }), orders: { ordr01: runner({ kunciOp: { '9_1': { u: 'R1', a: 500 } } }), hidup: runner({ kunciOp: { '2_1': { u: 'R1', a: 1 } } }) } });
  await K.flush(db, 'ordr01'); const td = Object.keys(JSON.parse(await val('riders/R1/kunciTanda')));
  ok('tanda lama dibuang hanya jika catatannya sudah tiada', td.length === 2 && td.includes('hidup:2_1') && td.includes('ordr01:9_1'), td);

  /* Perlumbaan kedai batal lawan Rider ambil */
  let pelik = [], menang = { ambil: 0, batal: 0 };
  for (let i = 0; i < 24; i++) {
    await asas({ riders: R1(100, 16), orders: { ordr01: kedai() }, vorders: { V1: { ordr01: vo() } } });
    const f = [() => call('riderUpdateOrderStatus', 'R1', { orderId: 'ordr01', action: 'pickup' }), async () => { await new Promise((k) => setTimeout(k, i % 12)); return call('updateVendorOrderStatus', 'V1', { orderId: 'ordr01', action: 'cancel', reason: 'habis' }); }];
    const [p, c] = await Promise.all(f.map((g) => cuba(g()))), o = await val('orders/ordr01'), rr = await val('riders/R1'), v = await val('vorders/V1/ordr01'), w = (await val('vendors/V1/wallet')) || 0;
    const A = p === 'ok' && c !== 'ok' && o.status === 'diambil' && v.status === 'siap' && rr.wallet === 90 && rr.walletReserved === 6 && w === 10;
    const B = c === 'ok' && p !== 'ok' && o.status === 'batal' && v.status === 'batal' && rr.wallet === 100 && rr.walletReserved === 0 && w === 0;
    if (A) menang.ambil++; else if (B) menang.batal++; else pelik.push({ p, c, o: o.status, v: v.status, rr, w });
  }
  ok('24 perlumbaan Ambil ↔ Batal: sentiasa tepat satu pemenang, wang sepadan ' + JSON.stringify(menang), !pelik.length, pelik[0]);

  /* Dua Admin menugaskan serentak */
  pelik = [];
  for (let i = 0; i < 10; i++) {
    await asas({ orders: { ordr01: runner({ status: 'baru', riderUid: null, walletReservedBy: null, walletReservedAmount: null, walletReservationReleased: null }) } });
    await Promise.all(['R1', 'R2'].map((u) => cuba(adm('penjaga', { op: 'tugas', orderId: 'ordr01', riderUid: u }))));
    const o = await val('orders/ordr01'), h = {}; for (const u of ['R1', 'R2']) h[u] = (await val('riders/' + u + '/walletReserved')) || 0;
    if (!(o.status === 'diterima' && h[o.riderUid] === 5 && h[o.riderUid === 'R1' ? 'R2' : 'R1'] === 0)) pelik.push({ o: o.riderUid, h });
  }
  ok('10× dua Admin tugas serentak: hanya Rider terpilih dikunci RM5', !pelik.length, pelik);
  await adm('penjaga', { op: 'status', orderId: 'ordr01', ke: 'batal', sebab: 'ujian batal' });
  ok('Admin batal: kunci dilepaskan', (await val('riders/R1/walletReserved') || 0) === 0 && (await val('riders/R2/walletReserved') || 0) === 0);

  await asas({ riders: R1(100, 50) });
  await Promise.all(Array.from({ length: 6 }, () => adm('adminAdjustRiderWallet', { riderUid: 'R1', amount: 2.5, note: 'uji' })));
  const log = Object.values(await val('riders/R1/walletApplied')).map((l) => l.b / 100).sort((p, q) => p - q);
  ok('6 pelarasan serentak: jumlah & sejarah tepat', (await val('riders/R1/wallet')) === 115 && log.join() === '102.5,105,107.5,110,112.5,115', log);
  ok('pelarasan di bawah kunci ditolak', /Pelarasan gagal/.test(await cuba(adm('adminAdjustRiderWallet', { riderUid: 'R1', amount: -70 }))) && (await val('riders/R1/wallet')) === 115);

  /* Rules sebenar dalam emulator */
  const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), NS = P + '-rules';
  const tok = (u, e) => b({ alg: 'none', typ: 'JWT' }) + '.' + b({ iss: 'https://securetoken.google.com/' + P, aud: P, sub: u, user_id: u, iat: 1, exp: 9999999999, auth_time: 1, ...(e || {}), firebase: { identities: {}, sign_in_provider: 'password' } }) + '.';
  const http = (m, p, v, q, own) => fetch(`http://${H}${p}.json?ns=${NS}${q || ''}`, { method: m, headers: own ? { Authorization: 'Bearer owner' } : {}, body: v === undefined ? undefined : (typeof v === 'string' && p === '/.settings/rules' ? v : JSON.stringify(v)) });
  const pr = await http('PUT', '/.settings/rules', RULES, '', true); if (pr.status !== 200) ok('Rules dimuat', false, await pr.text());
  const as = async (u, m, p, v, e) => (await http(m, p, v, '&auth=' + tok(u, e))).status;
  const isi = async () => { await http('PUT', '/vshops/V1', { name: 'A', approved: true, open: true, rating: { sum: 9, count: 2, avg: 4.5 }, reviews: [{ n: 'A', s: 5, c: 'sedap', at: 1 }, { n: 'B', s: 4, c: 'ok', at: 2 }] }, '', true); await http('PUT', '/riders/R1', { name: 'ALI', phone: '010', plate: 'A', approved: true, wallet: 5, kunciTanda: '{}' }, '', true); await http('PUT', '/riders/R3', { name: 'ABU' }, '', true); };
  await isi();
  for (const [n, p, m, v] of [['padam rating', '/vshops/V1/rating', 'DELETE'], ['padam kiraan rating', '/vshops/V1/rating/count', 'DELETE'], ['padam semua ulasan', '/vshops/V1/reviews', 'DELETE'], ['padam satu ulasan', '/vshops/V1/reviews/1', 'DELETE'], ['padam teks ulasan', '/vshops/V1/reviews/1/c', 'DELETE'], ['tukar rating', '/vshops/V1/rating', 'PUT', { sum: 50, count: 10, avg: 5 }], ['padam kedai untuk set semula', '/vshops/V1', 'DELETE']]) ok('Rules: kedai TIDAK boleh ' + n, (await as('V1', m, p, v)) === 401);
  ok('Rules: kedai masih boleh buka/tutup & simpan profil', (await as('V1', 'PUT', '/vshops/V1/open', false)) === 200 && (await as('V1', 'PATCH', '/vshops/V1', { name: 'KEDAI A', lat: 5, lng: 102 })) === 200);
  ok('Rules: kedai baharu boleh mendaftar', (await as('V9', 'PATCH', '/vshops/V9', { name: 'BAHARU', open: false })) === 200);
  ok('Rules: Rider lulus TIDAK boleh tukar / padam nama', (await as('R1', 'PUT', '/riders/R1/name', 'LAIN')) === 401 && (await as('R1', 'DELETE', '/riders/R1/name')) === 401);
  ok('Rules: Rider TIDAK boleh sentuh tanda kunci', (await as('R1', 'DELETE', '/riders/R1/kunciTanda')) === 401 && (await as('R1', 'PUT', '/riders/R1/kunciTanda', '{"x":1}')) === 401);
  ok('Rules: Rider lulus masih boleh Online, telefon, plat, nama sama', (await as('R1', 'PUT', '/riders/R1/online', true)) === 200 && (await as('R1', 'PATCH', '/riders/R1', { name: 'ALI', phone: '011', plate: 'B' })) === 200);
  ok('Rules: calon Rider & pendaftaran baharu boleh isi nama', (await as('R3', 'PUT', '/riders/R3/name', 'ABU BAKAR')) === 200 && (await as('R4', 'PATCH', '/riders/R4', { name: 'X', phone: '1' })) === 200);
  ok('Rules: Admin boleh betulkan nama Rider', (await as('ADM', 'PUT', '/riders/R1/name', 'ALI BIN ABU', ADMIN)) === 200);

  await db.ref().set(null); console.log(bad ? 'GAGAL ' + bad : 'KUNCI: semua lulus (emulator, bukan bukti LIVE)'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
