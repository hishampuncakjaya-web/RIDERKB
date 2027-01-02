/* Ujian 💰 PADANKAN BAYARAN (padanbayar.js) — Firebase Emulator (demo-*).
   Jalankan: FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 node functions/tests/padanbayar.test.js */
'use strict';
const PROJECT = 'demo-myriderku', DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
const admin = require('firebase-admin'); admin.initializeApp({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
const db = admin.database();
const results = []; const expect = (c, m) => { if (!c) throw new Error(m || 'gagal'); };
const T = async (n, f) => { try { await f(); results.push(['PASS', n]); } catch (e) { results.push(['FAIL', n, e.message]); } };
const fails = async (p, code) => { try { await p; } catch (e) { if (!code || String(e.code || e.message).includes(code)) return; throw e; } throw new Error('sepatutnya gagal'); };
const F = { padanBayar: true }, PUSH = [];
let NOW = Date.UTC(2026, 11, 26, 3);
const isAdmin = (req) => !!(req.auth && req.auth.uid === 'ADM');
const P = require('../padanbayar.js')(db, { feat: { isOn: async (k) => !!F[k] }, isAdmin, now: () => NOW, push: async (m) => PUSH.push(m) });
const A = (data) => ({ auth: { uid: 'ADM' }, data });
const ord = async (id, amt, extra) => {
  await db.ref('orders/' + id).set(Object.assign({ status: 'baru', customerUid: 'C1', createdAt: NOW, ref: 'RKB-' + id, pay: 'online', payHold: true, paymentStatus: 'unpaid',
    payment: { method: 'manual', status: 'manual_pending', amountDue: amt, payBy: NOW + 900e3 } }, extra || {}));
  await db.ref('payQueue/' + id).set({ kind: 'tempah', at: NOW, payBy: NOW + 900e3 });
};
const snap = async (p) => (await db.ref(p).once('value')).val();

(async () => {
  await db.ref().set(null);
  let KEY = '';
  await T('Admin sahaja; jana kunci (hash disimpan, kunci sebenar tidak); info', async () => {
    await fails(P.api({ auth: { uid: 'C1' }, data: { op: 'info' } }), 'permission-denied');
    expect((await P.api(A({ op: 'info' }))).adaKunci === false);
    KEY = (await P.api(A({ op: 'kunci' }))).kunci; expect(KEY.length >= 30, 'kunci');
    const st = await snap('settings/padanBayar'); expect(st.keyHash && st.keyHash !== KEY && !JSON.stringify(st).includes(KEY), 'hash sahaja');
    expect((await P.api(A({ op: 'info' }))).adaKunci === true);
  });
  await T('duitMasuk: suis MATI / kunci salah ditolak', async () => {
    F.padanBayar = false; await fails(P.masuk({ data: { k: KEY, t: 'RM7.00' } }), 'failed-precondition'); F.padanBayar = true;
    await fails(P.masuk({ data: { k: 'salah-salah-salah-salah-salah', t: 'RM7.00' } }), 'permission-denied');
    await fails(P.masuk({ data: { t: 'RM7.00' } }), 'permission-denied');
  });
  await T('Tepat 1 padanan → payQueue ditanda duit + push; status bayaran TIDAK berubah', async () => {
    await ord('ORDA01', 7); await ord('ORDB01', 12.5);
    const r = await P.masuk({ data: { k: KEY, t: 'You have received RM7.00 from PELANGGAN' } });
    expect(r.amount === 7 && r.matched === 1, JSON.stringify(r));
    const q = await snap('payQueue/ORDA01/duit'); expect(q && q.amt === 7, 'tanda');
    const o = await snap('orders/ORDA01'); expect(o.payHold === true && o.paymentStatus === 'unpaid' && o.payment.status === 'manual_pending', 'status kekal');
    expect(!(await snap('payQueue/ORDB01/duit')), 'B tidak ditanda');
    expect(PUSH.length === 1 && /RKB-ORDA01/.test(PUSH[0].body), JSON.stringify(PUSH));
  });
  await T('Notifikasi sama dihantar semula → diabaikan', async () => {
    const r = await P.masuk({ data: { k: KEY, t: 'You have received RM7.00 from PELANGGAN' } }); expect(r.dup === true); expect(PUSH.length === 1);
  });
  await T('2 pesanan sama jumlah → tiada tanda, Admin diminta pilih', async () => {
    await ord('ORDC01', 9); await ord('ORDD01', 9);
    const r = await P.masuk({ data: { k: KEY, t: 'Terima MYR 9.00' } }); expect(r.matched === 2);
    expect(!(await snap('payQueue/ORDC01/duit')) && !(await snap('payQueue/ORDD01/duit')));
    expect(/2 pesanan/.test(PUSH[PUSH.length - 1].body));
  });
  await T('Tiada padanan / pesanan dibayar / dibatalkan / tiada jumlah', async () => {
    await ord('ORDE01', 20, { paymentStatus: 'paid' }); await ord('ORDF01', 20, { status: 'batal' });
    const r = await P.masuk({ data: { k: KEY, t: 'RM20.00 diterima' } }); expect(r.matched === 0);
    expect(/Tiada pesanan/.test(PUSH[PUSH.length - 1].body));
    const z = await P.masuk({ data: { k: KEY, t: 'Selamat pagi' } }); expect(z.amount === null);
  });
  await T('Admin: cari jumlah, log, senarai diperkaya (duit di atas), paparan pelanggan', async () => {
    const c = await P.api(A({ op: 'cari', amt: 9 })); expect(c.list.length === 2, JSON.stringify(c));
    const lg = await P.api(A({ op: 'log' })); expect(lg.list.length === 3 && lg.list[0].amt === 20, JSON.stringify(lg));
    const L = [{ orderId: 'ORDB01' }, { orderId: 'ORDA01' }]; await P.perkaya(L); expect(L[0].orderId === 'ORDA01' && L[0].duit.amt === 7);
    expect((await P.untukPelanggan('ORDA01')) > 0 && (await P.untukPelanggan('ORDB01')) === null);
  });
  await T('Had kadar 30 seminit', async () => {
    await db.ref('settings/padanBayar/rl').set({ m: Math.floor(NOW / 60e3), n: 30 });
    await fails(P.masuk({ data: { k: KEY, t: 'RM1.00 x' } }), 'resource-exhausted');
  });
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log('\nJUMLAH PADANKAN BAYARAN: ' + results.filter((r) => r[0] === 'PASS').length + '/' + results.length + ' PASS');
  process.exit(results.every((r) => r[0] === 'PASS') ? 0 : 1);
})();
