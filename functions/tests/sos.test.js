/* 🆘 SOS Rider: rekod + notis telefon + WhatsApp. Kod sos.js & push.js sebenar, emulator demo sahaja. */
'use strict';
const HOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000', PROJECT = 'demo-myriderku';
const admin = require('firebase-admin'); admin.initializeApp({ projectId: PROJECT, databaseURL: `http://${HOST}?ns=${PROJECT}-sos` }); const db = admin.database();
let t = Date.now(), WA = [], gagalWa = false;
const push = require('../push')(db, () => false, { isOn: async () => false });
push.setWa(async (m) => { if (gagalWa) throw new Error('meta'); WA.push(m); return { ok: true }; });
const sos = require('../sos')(db, (r) => { if (!r.auth) throw Object.assign(new Error('x'), { code: 'unauthenticated' }); return r.auth.uid; }, { push, now: () => t });
const call = (uid, data) => sos({ auth: uid ? { uid } : null, data }), reps = async () => Object.values((await db.ref('reports').once('value')).val() || {});
let bad = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) bad++; };
const kod = async (p) => { try { await p; return null; } catch (e) { return e.code; } };
(async () => {
  await db.ref().set({ riders: { R1: { name: 'ALI', phone: '0120000000' } }, orders: { O1: { riderUid: 'R1', ref: 'MRK-1' }, O2: { riderUid: 'LAIN', ref: 'MRK-2' } } });
  let r = await call('R1', { orderId: 'O1', lat: 6.1, lng: 102.2 }), L = await reps();
  ok('SOS disimpan dengan uid, lokasi & rujukan', L.length === 1 && L[0].uid === 'R1' && L[0].loc.lat === 6.1 && L[0].ref === 'MRK-1' && L[0].type === 'sos');
  ok('WhatsApp Admin diterima walaupun push telefon tidak aktif', r.dimaklum && WA.length === 1 && WA[0].utama === true && /ALI/.test(WA[0].body) && /q=6\.1,102\.2/.test(WA[0].tambah));
  r = await call('R1', { orderId: 'O1', lat: 6.1, lng: 102.2 }); ok('Tekan berulang serta-merta → tidak berganda', r.sudah && (await reps()).length === 1);
  t += 21e3; await call('R1', { orderId: 'O2' }); L = await reps(); ok('Selepas 20 saat boleh lagi; pesanan orang lain tidak dikaitkan; tanpa lokasi pun diterima', L.length === 2 && L[1].ref === '' && !L[1].loc);
  t += 5e3; await call('R1', { lat: 6.2, lng: 102.3 }); ok('Lokasi baru diperoleh → terus dihantar', (await reps()).length === 3);
  t += 30e3; gagalWa = true; r = await call('R1', {}); ok('WhatsApp gagal → SOS tetap disimpan', r.ok && r.dimaklum === false && (await reps()).length === 4);
  ok('Bukan Rider / tanpa log masuk ditolak', (await kod(call('X', {}))) === 'permission-denied' && (await kod(call(null, {}))) === 'unauthenticated');
  WA = []; gagalWa = false; await push.toAdmins({ title: 'x', wa: false }, 'x'); ok('wa:false → tiada WhatsApp berganda', WA.length === 0);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
