/* Ujian calon callable Customer pada Firebase Database Emulator (projek demo-*; tiada produksi).
   Jalankan: firebase emulators:exec --only database --project demo-myriderku "node functions-candidates/tests/customer-callables.test.js" */
const path = require('path');
const { initializeApp } = require('firebase-admin/app');
const { getDatabase } = require('firebase-admin/database');
const cc = require(path.join(__dirname, '..', 'customer-callables.CANDIDATE.js'));
process.env.FIREBASE_DATABASE_EMULATOR_HOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
const app = initializeApp({ projectId: 'demo-myriderku', databaseURL: 'http://' + process.env.FIREBASE_DATABASE_EMULATOR_HOST + '?ns=demo-myriderku' });
const db = getDatabase(app);
const results = [];
const T = async (n, f) => { try { await f(); results.push(['PASS', n]); } catch (e) { results.push(['FAIL', n, String(e.message || e)]); } };
const ok = (c, m) => { if (!c) throw new Error(m); };
const rejects = async (p, code) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error('kod ' + e.code + ' bukan ' + code); return; } throw new Error('sepatutnya ditolak'); };

(async () => {
  const seed = () => db.ref().set({
    orders: {
      orda1x: { customerUid: 'custA', status: 'baru', createdAt: 1, price: 5, ref: 'RKB-A1', riderPay: 4 },
      orda2x: { customerUid: 'custA', status: 'diterima', riderUid: 'r1', createdAt: 2, price: 6 },
      orda3x: { customerUid: 'custA', status: 'selesai', createdAt: 3, price: 7, rating: { stars: 5 } },
      orda4x: { customerUid: 'custA', status: 'baru', createdAt: 4, notes: 'Ambil pesanan kedai X' },
      ordb1x: { customerUid: 'custB', status: 'baru', createdAt: 5, price: 5 }
    },
    customers: { custA: { status: 'active' }, custX: { status: 'blocked' } }
  });
  await seed();
  await T('listCustomerOrders: hanya pesanan sendiri, terbaru dahulu', async () => { const r = await cc.listCustomerOrders(db, 'custA', {}); ok(r.orders.length === 4, 'bil ' + r.orders.length); ok(r.orders[0].id === 'orda4x', 'susunan'); ok(!r.orders.some(o => o.id === 'ordb1x'), 'bocor ordb1x'); });
  await T('listCustomerOrders: tiada medan sensitif (riderPay/need/telefon)', async () => { const r = await cc.listCustomerOrders(db, 'custA', {}); ok(r.orders.every(o => !('riderPay' in o) && !('need' in o) && !('phone' in o)), 'medan sensitif'); ok(r.orders.find(o => o.id === 'orda3x').rated === true, 'rated'); });
  await T('listCustomerOrders: had dihormati', async () => { const r = await cc.listCustomerOrders(db, 'custA', { limit: 2 }); ok(r.orders.length === 2, 'had'); });
  await T('listCustomerOrders: akaun disekat ditolak', () => rejects(cc.listCustomerOrders(db, 'custX', {}), 'permission-denied'));
  await T('customerCancelOrder: pemilik batal semasa "baru"', async () => { const r = await cc.customerCancelOrder(db, 'custA', { orderId: 'orda1x' }); ok(r.status === 'batal', 'status'); const o = (await db.ref('orders/orda1x').once('value')).val(); ok(o.status === 'batal' && o.cancelledBy === 'customer' && o.price === 5 && o.riderPay === 4, 'rekod'); });
  await T('customerCancelOrder: idempoten jika sudah batal', async () => { const r = await cc.customerCancelOrder(db, 'custA', { orderId: 'orda1x' }); ok(r.status === 'batal', 'idem'); });
  await T('customerCancelOrder: ditolak selepas Rider terima', () => rejects(cc.customerCancelOrder(db, 'custA', { orderId: 'orda2x' }), 'failed-precondition'));
  await T('customerCancelOrder: ditolak bagi pesanan selesai', () => rejects(cc.customerCancelOrder(db, 'custA', { orderId: 'orda3x' }), 'failed-precondition'));
  await T('customerCancelOrder: bukan pemilik ditolak', () => rejects(cc.customerCancelOrder(db, 'custA', { orderId: 'ordb1x' }), 'permission-denied'));
  await T('customerCancelOrder: pesanan kedai dirujuk ke halaman kedai', () => rejects(cc.customerCancelOrder(db, 'custA', { orderId: 'orda4x' }), 'failed-precondition'));
  await T('customerCancelOrder: ID tidak sah / tiada', async () => { await rejects(cc.customerCancelOrder(db, 'custA', { orderId: '../x' }), 'invalid-argument'); await rejects(cc.customerCancelOrder(db, 'custA', { orderId: 'tiadaada' }), 'not-found'); });
  await T('customerCancelOrder: perlumbaan dengan Rider accept — hanya satu menang', async () => {
    await db.ref('orders/race1').set({ customerUid: 'custA', status: 'baru', createdAt: 9 });
    const accept = db.ref('orders/race1').transaction(o => { if (!o) return o; if (o.status !== 'baru' || o.riderUid) return; o.status = 'diterima'; o.riderUid = 'r9'; return o; });
    const [c, a] = await Promise.allSettled([cc.customerCancelOrder(db, 'custA', { orderId: 'race1' }), accept]);
    const o = (await db.ref('orders/race1').once('value')).val();
    ok((o.status === 'batal' && !o.riderUid) || (o.status === 'diterima' && o.riderUid === 'r9'), 'keadaan tidak konsisten: ' + JSON.stringify(o));
    ok((c.status === 'fulfilled') === (o.status === 'batal'), 'keputusan callable tidak sepadan dengan data');
  });
  results.forEach(r => console.log(r.join(' | ')));
  const pass = results.filter(r => r[0] === 'PASS').length; console.log(`\nJUMLAH: ${pass}/${results.length} PASS`);
  await app.delete(); process.exit(pass === results.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
