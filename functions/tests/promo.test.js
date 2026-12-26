/* Ujian PROMOSI KEDAI (backend) — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/pembimbing.js SEBENAR.
   Pautan /r/KOD?k=<Vendor> → terus ke kedai dengan ?ref=; klik dikira untuk kedai & pemilik kod; kedai digantung/diarkib → laman utama.
   Jalankan: FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 node functions/tests/promo.test.js */
'use strict';
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true',
  AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN',
  CLOUDINARY_API_SECRET: 'BELUM_DITETAPKAN', CLOUDINARY_CLOUD_NAME: 'BELUM_DITETAPKAN', CLOUDINARY_API_KEY: 'BELUM_DITETAPKAN' });

const fn = require('../index.js');
const { getDatabase } = require('firebase-admin/database');
const db = getDatabase();
const results = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && (e.stack || e.message) || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const call = (name, uid, data) => fn[name].run({ auth: { uid, token: { firebase: { sign_in_provider: 'password' } } }, data: data || {}, rawRequest: { headers: {} } });
const val = async (p) => (await db.ref(p).once('value')).val();
const hit = async (q, ip) => { let st = 0, loc = ''; await fn.refClick({ query: q, headers: { 'x-forwarded-for': ip || '9.9.9.9' }, path: '/' }, { set() { return this; }, redirect(s, l) { st = s; loc = l; } }); return [st, loc]; };
const day = (t) => new Date(t + 8 * 3600 * 1000).toISOString().slice(0, 10).replace(/-/g, '');
const now = Date.now();

(async () => {
  await db.ref().set(null);
  await db.ref().update({
    'vendors/VEND01': { approved: true, shop: 'Kedai Promo', createdAt: now }, 'vshops/VEND01': { name: 'Kedai Promo', open: true },
    'vendors/VEND02': { approved: false, suspended: true, archived: true, shop: 'Kedai Arkib' }, 'vshops/VEND02': { name: 'Kedai Arkib', open: false, suspended: true },
    'customers/PBM001': { name: 'Pembimbing', createdAt: now },
  });
  const vCode = (await call('pembimbingMe', 'VEND01')).code, pCode = (await call('pembimbingMe', 'PBM001')).code;

  await T('Pautan promosi Vendor (/r/KOD?k=Vendor) → terus ke kedai dengan ?ref=KOD (302)', async () => {
    const [st, loc] = await hit({ c: vCode, k: 'VEND01' }, '1.1.1.1');
    expect(st === 302 && /customer-shop\.html\?kedai=VEND01&s=1&ref=/.test(loc) && loc.endsWith(vCode), loc);
  });
  await T('Pembimbing promosi kedai orang lain → kedai itu, kod Pembimbing dibawa', async () => {
    const [st, loc] = await hit({ c: pCode, k: 'VEND01' }, '2.2.2.2');
    expect(st === 302 && /kedai=VEND01&s=1&ref=/.test(loc) && loc.endsWith(pCode), loc);
  });
  await T('Klik dikira: kedai (vpromo) & pemilik kod; klik berulang IP sama hari sama tidak dikira dua kali', async () => {
    await hit({ c: pCode, k: 'VEND01' }, '2.2.2.2');
    const v = await val('vpromo/VEND01/' + day(Date.now())), pc = await val('pembimbing/PBM001/stats/clicks'), vc = await val('pembimbing/VEND01/stats/clicks');
    expect(v === 2 && pc === 1 && vc === 1, JSON.stringify({ v, pc, vc }));
  });
  await T('Kedai digantung/diarkib atau UID tidak sah → laman utama dengan ?ref= (tiada kedai)', async () => {
    const [, a] = await hit({ c: pCode, k: 'VEND02' }, '3.3.3.3'), [, b] = await hit({ c: pCode, k: '../x' }, '4.4.4.4'), [, c] = await hit({ c: pCode, k: 'TIADA99' }, '5.5.5.5');
    expect([a, b, c].every((l) => !/customer-shop/.test(l) && /\?ref=/.test(l)), [a, b, c].join(' '));
    expect(!(await val('vpromo/VEND02')), 'klik kedai arkib dikira');
  });
  await T('Tanpa kod sah → tetap ke kedai tanpa ref (tiada klik dikira)', async () => {
    const [st, loc] = await hit({ c: 'zz', k: 'VEND01' }, '6.6.6.6');
    expect(st === 302 && /kedai=VEND01&s=1$/.test(loc), loc);
  });
  await T('Papan Vendor: shopPromo.clicks30 = klik pautan kedai 30 hari (data sebenar); bukan Vendor → null', async () => {
    await db.ref('vpromo/VEND01/' + day(Date.now() - 40 * 86400000)).set(50);   // di luar 30 hari
    const v = await call('pembimbingDashboard', 'VEND01'), p = await call('pembimbingDashboard', 'PBM001');
    expect(v.shopPromo && v.shopPromo.clicks30 === 2 && p.shopPromo === null, JSON.stringify([v.shopPromo, p.shopPromo]));
  });
  await T('Atribusi satu peringkat kekal: pelanggan tuntut kod Pembimbing dari pautan kedai → mentor = Pembimbing', async () => {
    await db.ref('customers/CUST01').set({ name: 'Baru', createdAt: Date.now() });
    const r = await call('pembimbingClaim', 'CUST01', { code: pCode });
    expect(r.ok && (await val('pembimbing/CUST01/mentorUid')) === 'PBM001' && (await val('referrals/PBM001/CUST01/status')) === 'registered', JSON.stringify(r));
  });

  for (const r of results) console.log(r[0] + ' | ' + r[1] + (r[2] ? ' || ' + r[2] : ''));
  console.log('JUMLAH PROMOSI KEDAI: ' + results.filter((r) => r[0] === 'PASS').length + '/' + results.length + ' PASS');
  process.exit(results.some((r) => r[0] === 'FAIL') ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
