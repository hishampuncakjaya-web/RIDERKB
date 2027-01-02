/* 🏦 Admin nampak pemilik apabila profil tiada; rekod bank tidak berubah. Emulator RTDB sahaja. */
'use strict';
if (!process.env.FIREBASE_DATABASE_EMULATOR_HOST) { console.error('Perlu emulator'); process.exit(2); }
const admin = require('firebase-admin'), A = require('assert');
admin.initializeApp({ databaseURL: 'http://127.0.0.1:9000?ns=demo-myriderku-default-rtdb', projectId: 'demo-myriderku' });
const db = admin.database();
const bank = require('../bank')(db, (r) => r.auth.uid, (r) => !!(r.auth && r.auth.admin), { authUser: async (u) => { if (u === 'u3') throw new Error('tiada'); return { email: 'c@contoh.test', phone: null, created: 1000 }; } });
(async () => {
  await db.ref().update({ bankAccounts: null, customers: null, riders: null, vendors: null, kyc: null });
  const b = (n) => ({ bankCode: 'MBBEMYKL', accountNo: '000000', accountName: n, status: 'pending', updatedAt: 1 });
  await db.ref().update({ 'bankAccounts/u1': b('CONTOH SATU'), 'bankAccounts/u2': b('CONTOH DUA'), 'bankAccounts/u3': b('CONTOH TIGA'), 'riders/u1/name': 'CONTOH SATU', 'kyc/u2': { fullName: 'CONTOH DUA', status: 'draft' } });
  const asal = JSON.stringify((await db.ref('bankAccounts').once('value')).val());
  const r = (await bank.adminBankList({ auth: { uid: 'a', admin: true }, data: {} })).rows, x = (u) => r.find((y) => y.uid === u);
  A.strictEqual(x('u1').owner, null); A.strictEqual(x('u1').registered.rider, 'CONTOH SATU');
  A.deepStrictEqual(x('u2').registered, {}); A.strictEqual(x('u2').owner.kyc, 'CONTOH DUA'); A.strictEqual(x('u2').owner.email, 'c@contoh.test');
  A.strictEqual(x('u3').owner.email, '', 'ralat Auth tidak menjatuhkan senarai');
  A.strictEqual(JSON.stringify((await db.ref('bankAccounts').once('value')).val()), asal);
  await A.rejects(bank.adminBankList({ auth: { uid: 'u1' }, data: {} }), /Admin/);
  const g = await bank.bankGet({ auth: { uid: 'u2' } }); A.ok(!('owner' in g));
  console.log('LULUS bank-pemilik 9/9'); process.exit(0);
})().catch((e) => { console.error('GAGAL', e.message); process.exit(1); });
