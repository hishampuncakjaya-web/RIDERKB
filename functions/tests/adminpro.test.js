/* Ujian ADMIN PRO (Command Centre) — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/index.js SEBENAR.
   Jalankan: firebase emulators:exec --only database --project demo-myriderku "node functions/tests/adminpro.test.js" */
'use strict';
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true',
  AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN' });

const fn = require('../index.js');
const { getDatabase } = require('firebase-admin/database');
const db = getDatabase();
const ADMIN = { email: 'mnhzuan@gmail.com', email_verified: true };
const results = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && (e.stack || e.message) || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const call = (name, uid, data, token) => fn[name].run({ auth: uid ? { uid, token: token || {} } : null, data: data || {}, rawRequest: { headers: {} } });
const fails = async (p, code) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ${e.code} ≠ ${code}: ${e.message}`); return e; } throw new Error('sepatutnya gagal'); };
const A = (r, k) => r.actions.find((x) => x.k === k);

(async () => {
  const now = Date.now(), MIN = 60000, DAY = 864e5;
  await db.ref().set(null);
  const snapshot = {
    customers: { C1: { name: 'Aiman', createdAt: now - 1000 }, C2: { name: 'Siti', createdAt: now - 3 * DAY }, C3: { name: 'Lama', createdAt: now - 90 * DAY } },
    riders: {
      R1: { approved: true, name: 'Hakim', online: true, t: now - 5000, lat: 3.14, lng: 101.69, phone: '0123456789', createdAt: now - 10 * DAY },
      R2: { approved: true, name: 'Offline', online: true, t: now - 10 * MIN, lat: 3.1, lng: 101.6, createdAt: now - 10 * DAY },
      R3: { name: 'Baharu', plate: 'ABC123', createdAt: now - 2 * MIN },
      T1: { name: 'Siap', reg: now - DAY }, T2: { name: 'Jawab', reg: now - DAY }, T3: { name: 'Kelas', reg: now - DAY }, T4: { name: 'Senyap', reg: now - 60 * DAY },
      R4: { name: 'Digantung', suspended: true, createdAt: now - 20 * DAY },
      R5: { name: 'Gantung Butang', approved: false, createdAt: now - 20 * DAY },
    },
    vendors: { V1: { approved: true, shop: 'Kedai Aktif', createdAt: now - 30 * DAY }, V2: { shop: 'Kedai Baharu', category: 'Makanan', createdAt: now - MIN }, V3: { approved: true, archived: true, shop: 'Arkib' } },
    orders: {
      o1: { ref: 'RKB-A1', status: 'baru', createdAt: now - 15 * MIN, service: 'Hantar Barang', name: 'Aiman' },               // menunggu lama
      o2: { ref: 'RKB-A2', status: 'baru', createdAt: now - 2 * MIN, service: 'Hantar Barang' },                               // menunggu, belum lama
      o3: { ref: 'RKB-A3', status: 'diambil', riderUid: 'R1', createdAt: now - 20 * MIN, t: { diterima: now - 19 * MIN, diambil: now - 10 * MIN } },
      o4: { ref: 'RKB-A4', status: 'selesai', price: 12.5, tip: 2, createdAt: now - 40 * MIN, t: { selesai: now - 5 * MIN } },
      o5: { ref: 'RKB-A5', status: 'baru', payHold: true, createdAt: now - 3 * MIN, payment: { status: 'proof_submitted', amountDue: 15, proof: { at: now - MIN } } },
      o6: { ref: 'RKB-A6', status: 'diterima', riderUid: 'R1', createdAt: now - 30 * MIN, cashIssue: { at: now - MIN, due: 20 } },
      o7: { ref: 'RKB-A7', status: 'batal', createdAt: now - 50 * MIN, t: { batal: now - 45 * MIN } },
      o8: { ref: 'RKB-OLD', status: 'selesai', price: 9, createdAt: now - 40 * DAY, t: { selesai: now - 40 * DAY } },
    },
    vorders: { V1: { s1: { ref: 'RKB-K1', status: 'selesai', total: 30, small: 1, createdAt: now - 60 * MIN, t: { selesai: now - 2 * MIN }, customerName: 'Aiman' } } },
    ledger: {
      L1: { kind: 'platform_fare', account: 'platform', amountSen: 237, at: now - 5 * MIN, orderId: 'o4', status: 'recorded' },
      L2: { kind: 'platform_markup', account: 'platform', amountSen: 300, at: now - 2 * MIN, orderId: 's1', status: 'recorded' },
      L3: { kind: 'rider_earning', account: 'rider:R1', amountSen: 988, at: now - 5 * MIN, orderId: 'o4', status: 'applied', appliedAt: now },
      L4: { kind: 'mentor_order', account: 'mentor:C2', amountSen: 25, at: now - 5 * MIN, orderId: 'o4', status: 'pending' },
      L5: { kind: 'platform_fare', account: 'platform', amountSen: 999, at: now - 40 * DAY, orderId: 'o8', status: 'recorded' },
    },
    kyc: { T1: { status: 'approved' }, T2: { status: 'approved' }, T3: { status: 'approved' }, T4: { status: 'draft' } }, akademi: { T1: { status: 'passed' }, T2: { status: 'submitted' } },
    kycRemind: { T3: { n: 4, at: now - DAY }, T4: { n: 5, at: now - 20 * DAY } },
    reports: { p1: { type: 'sos', ref: 'RKB-A3', msg: 'Tolong', t: now - MIN, phone: '0129999999' } },
    withdrawals: { w1: { status: 'requested', role: 'rider', uid: 'R1', amountSen: 5000, createdAt: now - MIN, bank: { acct: '1234567890' } } },
    refundQueue: { pay1: { state: 'needed', orderId: 'o7', amountSen: 1500, at: now - MIN } },
    bankAccounts: { 'rider:R1': { status: 'pending', acct: '9876543210' } },
    fraudFlags: { f1: { status: 'baru' }, f2: { status: 'selesai' } },
    fotoProfil: { R9: { role: 'rider', status: 'menunggu', at: now - MIN, url: 'x' }, R8: { role: 'rider', status: 'lulus', at: now } },
    kycQueue: { R9: now - MIN },
    payments: {
      pay1: { purpose: 'order', orderId: 'o7', uid: 'C1', amountSen: 1500, feeSen: 100, status: 'paid', billId: 'bill1', createdAt: now - 50 * MIN, refund: { state: 'needed' } },
      pay2: { purpose: 'topup', role: 'rider', uid: 'R1', amountSen: 2000, feeSen: 100, status: 'pending', billId: 'bill2', createdAt: now - 2 * MIN },
      pay0: { purpose: 'order', orderId: 'o8', uid: 'C1', amountSen: 900, status: 'paid', createdAt: now - 40 * DAY },
    },
    adminLogs: { a1: { type: 'feature', feature: 'topup', from: false, to: true, at: now - MIN, by: 'adminuid123' } },
    paymentAudit: { b1: { action: 'verify', orderId: 'o5', amount: 15, at: now - 30000, by: 'adminuid123' } },
  };
  await db.ref().update(snapshot);
  const before = JSON.stringify((await db.ref().once('value')).val());

  await T('Bukan Admin / tanpa log masuk DITOLAK (semua 3 fungsi)', async () => {
    for (const f of ['adminOverview', 'adminTransactions', 'adminAuditLog']) {
      await fails(call(f, 'C1', {}), 'permission-denied');
      await fails(call(f, null, {}), 'permission-denied');
      await fails(call(f, 'X', {}, { email: 'orang@lain.com', email_verified: true }), 'permission-denied');
    }
  });

  let O;
  await T('KPI Hari Ini tepat daripada data sebenar', async () => {
    O = await call('adminOverview', 'A1', {}, ADMIN);
    const k = O.kpi;
    expect(k.customers === 3, 'customers ' + k.customers);
    expect(k.riders === 2 && k.ridersOnline === 1, 'riders ' + k.riders + '/' + k.ridersOnline);
    expect(k.vendors === 1, 'vendors aktif sahaja ' + k.vendors);
    expect(k.ordersToday === 7 && k.shopToday === 1, 'today ' + k.ordersToday + '/' + k.shopToday);
    expect(k.doneToday === 1, 'done ' + k.doneToday);
    expect(k.valueTodaySen === 1450 + 3100, 'value ' + k.valueTodaySen);
    expect(k.revenueTodaySen === 537, 'revenue ' + k.revenueTodaySen);
    expect(k.waiting === 2 && k.active === 2, 'waiting/active ' + k.waiting + '/' + k.active);
    expect(k.cancelledToday === 1, 'batal ' + k.cancelledToday);
  });
  await T('Status luar biasa tidak senyap; pesanan berjadual & dibatalkan (lama) tidak dikira sedang berjalan', async () => {
    const t0 = now - 60 * DAY; await db.ref('orders').update({ z1: { ref: 'Z1', status: 'semakan_admin', createdAt: t0 }, z2: { ref: 'Z2', status: 'jadual', createdAt: t0 }, z3: { ref: 'Z3', status: 'dibatalkan', createdAt: t0 }, z4: { ref: 'Z4', createdAt: t0 } });
    const X = await call('adminOverview', 'A1', {}, ADMIN); await db.ref('orders').update({ z1: null, z2: null, z3: null, z4: null });
    expect(X.kpi.active === 2 && X.kpi.jadual === 1, JSON.stringify(X.kpi)); expect(A(X, 'pelik').n === 2 && A(X, 'pelik').items.map((i) => i.ref).sort().join() === 'Z1,Z4', JSON.stringify(A(X, 'pelik'))); expect(!A(O, 'pelik') || A(O, 'pelik').n === 0); });
  await T('Perlu Tindakan: kiraan setiap jenis betul', async () => {
    const want = { sos: 1, proof: 1, refund: 1, wait: 1, cash: 1, wd: 1, bank: 1, vendor: 1, rider: 1, reward: 1, fraud: 1 };
    for (const [k, n] of Object.entries(want)) expect(A(O, k) && A(O, k).n === n, k + '=' + (A(O, k) || {}).n);
    expect(A(O, 'sos').sev === 'crit' && A(O, 'wait').items[0].ref === 'RKB-A1', 'sev/items');
    expect(A(O, 'refund').href === 'admin-kewangan.html#rfCard' && A(O, 'rider').href === 'admin.html?tab=rider&f=wait', 'pautan');
    expect(A(O, 'foto') && A(O, 'foto').n === 1 && A(O, 'foto').href === 'admin.html?tab=rider&foto=1', 'foto menunggu dalam Perlu Tindakan');
    expect(A(O, 'kyc').n === 1 && A(O, 'kyc').href === 'admin-pengesahan.html', 'pengesahan identiti dalam Perlu Tindakan');
    expect(A(O, 'vendor').items[0].ref === 'Kedai Baharu' && A(O, 'rider').n === 1 && A(O, 'rider').items[0].ref === 'Siap' && A(O, 'akd').n === 1, 'vendor/rider baharu (gantung tidak dikira)');
    const cl = Object.fromEntries(O.calon.map((x) => [x.ref, x])); expect(O.calon.length === 3 && cl.Baharu.st === 'id0' && cl.Baharu.n === 0 && cl.Kelas.st === 'ak0' && cl.Kelas.n === 0 && cl.Senyap.senyap === true, 'giliran Rider: ' + JSON.stringify(O.calon));
  });
  await T('Siri 30 hari + peta Rider online + aktiviti', async () => {
    expect(O.days.length === 30 && O.series.orders.length === 30, 'panjang siri');
    const last = (a) => a[a.length - 1];
    expect(last(O.series.orders) === 7 && last(O.series.shop) === 1 && last(O.series.revenueSen) === 537, 'hari ini dalam siri');
    expect(O.series.orders.reduce((a, b) => a + b, 0) === 7, 'pesanan 40 hari lalu di luar siri');
    expect(O.online.length === 1 && O.online[0].lat === 3.14 && !('phone' in O.online[0]), 'online tanpa telefon');
    expect(O.recent.length > 0 && O.recent[0].at >= O.recent[O.recent.length - 1].at, 'aktiviti tersusun');
  });
  await T('Tiada data peribadi sensitif dipulangkan (telefon, akaun bank)', async () => {
    const j = JSON.stringify(O) + JSON.stringify(await call('adminTransactions', 'A1', {}, ADMIN)) + JSON.stringify(await call('adminTransactions', 'A1', { src: 'billplz' }, ADMIN));
    for (const x of ['0123456789', '0129999999', '1234567890', '9876543210']) expect(!j.includes(x), 'bocor ' + x);
  });
  await T('Transaksi ledger: julat tarikh, nama, akaun bertopeng', async () => {
    const r = await call('adminTransactions', 'A1', { from: now - DAY, to: now }, ADMIN);
    expect(r.rows.length === 4, 'rows ' + r.rows.length);
    const e = r.rows.find((x) => x.id === 'L3');
    expect(e.name === 'Hakim' && e.role === 'rider' && e.account === 'rider:R1…' && e.amountSen === 988, JSON.stringify(e));
    expect(r.rows.find((x) => x.id === 'L1').name === 'MYRIDERKU', 'platform');
    expect(r.rows[0].at >= r.rows[3].at, 'terbaharu dahulu');
    const all = await call('adminTransactions', 'A1', { from: now - 60 * DAY, to: now }, ADMIN);
    expect(all.rows.length === 5, 'julat 60 hari ' + all.rows.length);
    await fails(call('adminTransactions', 'A1', { from: now, to: now - DAY }, ADMIN), 'invalid-argument');
    await fails(call('adminTransactions', 'A1', { from: now - 400 * DAY, to: now }, ADMIN), 'invalid-argument');
  });
  await T('Billplz: status, caj, refund, nama pembayar', async () => {
    const r = await call('adminTransactions', 'A1', { src: 'billplz', from: now - DAY, to: now }, ADMIN);
    expect(r.rows.length === 2, 'rows ' + r.rows.length);
    const p1 = r.rows.find((x) => x.id === 'pay1'), p2 = r.rows.find((x) => x.id === 'pay2');
    expect(p1.refund === 'needed' && p1.name === 'Aiman' && p1.feeSen === 100 && !('uid' in p1), JSON.stringify(p1));
    expect(p2.name === 'Hakim' && p2.status === 'pending', JSON.stringify(p2));
  });
  await T('Audit log: gabungan adminLogs + paymentAudit, terbaharu dahulu', async () => {
    const r = await call('adminAuditLog', 'A1', {}, ADMIN);
    expect(r.rows.length === 2 && r.rows[0].src === 'Bayaran' && r.rows[1].detail === 'topup: false → true', JSON.stringify(r.rows));
    expect(r.rows[0].by.length <= 8, 'uid dipendekkan');
  });
  await T('BACA SAHAJA: pangkalan data tidak berubah langsung', async () => {
    const after = JSON.stringify((await db.ref().once('value')).val());
    expect(after === before, 'data berubah!');
  });

  await T('Kad WhatsApp hari ini di Dashboard: kiraan daripada Peti Masuk sebenar', async () => {
    const nw = Date.now();
    await db.ref('wa/q').set({ a: { st: 'baru', at: nw, phone: '601', ho: true }, b: { st: 'dihantar', at: nw, phone: '602' }, c: { st: 'app', at: nw, phone: '603' }, d: { st: 'baru', at: nw - 3 * 86400e3, phone: '604' } });
    const w = (await call('adminOverview', 'A1', {}, ADMIN)).kpi.wa;
    expect(w && w.today === 3 && w.baru === 1 && w.dihantar === 1 && w.app === 1 && w.ho === 1, JSON.stringify(w));
    await db.ref('wa').remove();
  });
  for (const r of results) console.log(r[0], '|', r[1], r[2] ? '\n      → ' + r[2] : '');
  const pass = results.filter((r) => r[0] === 'PASS').length;
  console.log(`JUMLAH ADMIN PRO: ${pass}/${results.length} PASS`);
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
