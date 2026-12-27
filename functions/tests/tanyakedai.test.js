process.env.FIREBASE_DATABASE_EMULATOR_HOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'demo-myriderku', databaseURL: `http://${process.env.FIREBASE_DATABASE_EMULATOR_HOST}?ns=demo-myriderku` });
const db = admin.database();
let on = false, sent = 1, pushes = [];
const M = require('../tanyakedai')(db, (r) => { if (!r.auth) throw Object.assign(new Error('login'), { code: 'unauthenticated' }); return r.auth.uid; },
  { isOn: async () => on }, { toUser: async (u, r, m) => { pushes.push([u, r, m]); return { sent }; } });
const call = (uid, data) => M.api.tanyaKedai({ auth: uid ? { uid } : null, data });
const expect = (c, m) => { if (!c) throw new Error(m || 'jangkaan gagal'); };
const fails = async (p, code) => { try { await p; } catch (e) { expect(e.code === code, e.code + ' ' + e.message); return; } throw new Error('sepatutnya gagal'); };
(async () => {
  const set = (age, x) => db.ref('vorders/V1/o1').set(Object.assign({ customerUid: 'C1', status: 'baru', ref: 'A1', createdAt: Date.now() - age * 60000 }, x || {}));
  await db.ref().set(null); await db.ref('vshops/V1/name').set('Kedai'); await db.ref('vendors/V1/phone').set('012-345 6789'); await set(2);
  const q = { vendorUid: 'V1', orderId: 'o1' }, ingat = Object.assign({ op: 'ingat' }, q);
  expect((await call('C1', q)).on === false); on = true;
  await fails(call(null, q), 'unauthenticated'); await fails(call('C2', q), 'permission-denied'); await fails(call('C2', ingat), 'permission-denied');
  await fails(call('C1', ingat), 'failed-precondition');
  await set(6); sent = 0; expect((await call('C1', ingat)).sebab === 'tiada-notis'); sent = 1;
  let r = await call('C1', ingat); expect(r.dihantar && r.baki === 2); expect(pushes[pushes.length - 1][0] === 'V1');
  expect((await call('C1', ingat)).sebab === 'tunggu');
  for (const n of [1, 0]) { await db.ref('tanyaKedai/ingat/o1/at').set(0); r = await call('C1', ingat); expect(r.dihantar && r.baki === n); }
  await db.ref('tanyaKedai/ingat/o1/at').set(0); expect((await call('C1', ingat)).sebab === 'had');
  await set(11); expect((await call('C1', q)).tel === null, 'tanpa izin tiada nombor');
  expect((await call('V1', { op: 'izin', set: true })).izin === true); expect((await call('C1', { op: 'izin', set: true })).on === false);
  expect((await call('C1', q)).tel === '60123456789'); await set(7); expect((await call('C1', q)).tel === null, 'sebelum 10 minit');
  for (const x of [{ status: 'diterima' }, { payHold: true }, { sched: { at: 1 } }]) { await set(20, x); const s = await call('C1', q); expect(s.menunggu === false && !('tel' in s)); }
  console.log('JUMLAH TANYA KEDAI: PASS'); process.exit(0);
})().catch((e) => { console.log('FAIL ' + e.message); process.exit(1); });
