/* 🧹 Tutup pesanan tergantung — EMULATOR sahaja (demo-*), kod functions/index.js sebenar. */
'use strict';
const P = 'demo-myriderku', H = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = P; process.env.FUNCTIONS_EMULATOR = 'true'; process.env.FIREBASE_DATABASE_EMULATOR_HOST = H;
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: P, databaseURL: `http://${H}?ns=${P}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN' });
const fn = require('../index.js'), db = require('firebase-admin/database').getDatabase();
const ADMIN = { email: /auth\.token\.email == '([^']+)'/.exec(require('fs').readFileSync(__dirname + '/../../database.rules.json', 'utf8'))[1], email_verified: true };
const call = (d, tok) => fn.penjaga.run({ auth: { uid: 'A1', token: tok || {} }, data: d, rawRequest: { headers: {} } });
const val = async (p) => (await db.ref(p).once('value')).val(), err = async (p) => { try { await p; return ''; } catch (e) { return e.message; } };
let bad = 0; const ok = (n, x, m) => { console.log((x ? 'PASS ' : 'FAIL ') + n + (x ? '' : ' → ' + m)); if (!x) bad++; };
const now = Date.now(), L = now - 5 * 864e5, sebab = 'Pesanan ujian';
(async () => {
  const c = { status: 'diterima', pay: 'cash', price: 5, need: 5, riderUid: 'R1', createdAt: L, t: { diterima: L }, walletReservedBy: 'R1', walletReservedAmount: 5, walletReservationReleased: false, customerUid: 'C1' };
  await db.ref().set({ riders: { R1: { approved: true, wallet: 50, walletReserved: 12, name: 'uji' } }, vendors: { V1: { wallet: 0 } }, orders: {
    lama: { ...c, ref: 'A1' }, baharu: { ...c, createdAt: now, t: { diterima: now } }, bayar: { status: 'diterima', pay: 'online', paymentStatus: 'paid', createdAt: L, price: 5 },
    resit: { status: 'baru', pay: 'online', payHold: true, payment: { status: 'proof_submitted' }, createdAt: L }, kedaiB: { ...c, vendorPaidAt: L }, siap: { ...c, status: 'selesai' },
    pelik: { status: 'semakan_admin', createdAt: L }, esok: { status: 'jadual', createdAt: L, jadualAt: now + 864e5 }, kd: { ...c, walletReservedBy: null, marketplace: { vendorUid: 'V1', ref: 'K' } },
    kdPaid: { status: 'diterima', pay: 'cash', createdAt: L, marketplace: { vendorUid: 'V1', oid: 'kp' } } }, vorders: { V1: { kd: { status: 'siap', createdAt: L }, kp: { status: 'siap', paymentStatus: 'paid', createdAt: L } } } });
  ok('bukan Admin ditolak', /Admin/.test(await err(call({ op: 'gantung' }))) && /Admin/.test(await err(call({ op: 'tutup', id: 'lama', sebab }))));
  const g = (await call({ op: 'gantung' }, ADMIN)).list, k = g.map((x) => x.id).sort().join();
  ok('senarai: lama sahaja (tanpa baharu, selesai, jadual akan datang)', k === 'bayar,kd,kdPaid,kedaiB,lama,pelik,resit', k);
  ok('senarai tiada telefon / alamat / nama pelanggan', !/phone|addr|customer/i.test(JSON.stringify(g)));
  const w0 = JSON.stringify(await val('/'));
  for (const id of ['baharu', 'bayar', 'resit', 'kedaiB', 'siap', 'esok', 'kdPaid', 'tiada']) { const m = await err(call({ op: 'tutup', id, sebab }, ADMIN)); ok('ditolak: ' + id, !!m, 'tidak ditolak'); }
  ok('sebab wajib', /sebab/i.test(await err(call({ op: 'tutup', id: 'lama', sebab: '' }, ADMIN))));
  ok('penolakan tidak mengubah apa-apa', JSON.stringify(await val('/')) === w0);
  const rs = await Promise.all([1, 2, 3].map(() => call({ op: 'tutup', id: 'lama', sebab }, ADMIN).then(() => 1, () => 0)));
  const r = await val('riders/R1'), o = await val('orders/lama');
  ok('ditutup sekali walaupun ditekan 3x serentak', rs.reduce((a, b) => a + b) === 1, rs.join());
  ok('kunci Rider dilepaskan sekali (12→7), baki wallet kekal 50', r.walletReserved === 7 && r.wallet === 50, JSON.stringify(r));
  ok('rekod kekal: batal, sebab, status asal', o.status === 'batal' && /ujian/.test(o.reason) && o.tutup.dari === 'diterima' && o.walletReservationReleased === true, JSON.stringify(o));
  await call({ op: 'tutup', id: 'pelik', sebab }, ADMIN); ok('status luar biasa boleh ditutup', (await val('orders/pelik/status')) === 'batal');
  await call({ op: 'tutup', id: 'kd', sebab }, ADMIN); ok('pesanan kedai berkaitan turut ditutup', (await val('vorders/V1/kd/status')) === 'batal');
  ok('tiada ledger dicipta; audit direkod', !(await val('ledger')) && Object.keys(await val('adminAudit')).length === 3);
  await db.ref().set(null); console.log(bad ? 'GAGAL ' + bad : 'JUMLAH TUTUP: semua lulus (emulator)'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
