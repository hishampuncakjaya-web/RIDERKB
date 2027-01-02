/* Ujian 🏆 Raja Jemput — Emulator (demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const flag = (k, on) => call('adminFeatureFlags', 'A1', { set: { [k]: on }, confirm: on ? 'AKTIF' : 'HENTI' }, ADMIN);
const unlock = () => db.ref('ratelimit').remove();
(async () => {
  await T('Produk Affiliate: hanya produk berkomisen, disusun komisen tertinggi, ada lokasi kedai dibundar & tiada data dalaman', async () => {
    await db.ref('vshops').update({ VNDAFF01: { name: 'Kedai Satu', open: true, lat: 6.125412, lng: 102.238611 }, VNDAFF02: { name: 'Kedai Dua', open: false } });
    await db.ref('vendors').update({ VNDAFF01: { name: 'A', approved: true }, VNDAFF02: { name: 'B', approved: true } });
    await db.ref('vmenu').update({ VNDAFF01: { m1: { n: 'Nasi Ayam', p: 5, aff: 10, on: true }, m2: { n: 'Teh', p: 2, on: true } }, VNDAFF02: { m3: { n: 'Mee', p: 10, aff: 20, on: true } } });
    const res = await call('affiliateProducts', 'AFFUSER1', {}); const r = (res.data || res).products;
    const mine = r.filter((x) => /^VNDAFF/.test(x.v));
    expect(mine.length === 2, 'bil ' + JSON.stringify(mine));
    expect(mine[0].n === 'Mee' && mine[0].earn === 2 && mine[1].earn === 0.5, 'susunan ' + JSON.stringify(mine));
    const a = mine.find((x) => x.n === 'Nasi Ayam');
    expect(a.lat === 6.125 && a.lng === 102.239 && a.open === true, 'lokasi ' + JSON.stringify(a));
    expect(!('lat' in mine[0]) && mine[0].open === false, 'tiada lokasi bila kedai tiada koordinat');
    expect(!JSON.stringify(mine).match(/markup|platform|komisenSyarikat/i), 'tiada data dalaman');
  });
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH PRODUK AFFILIATE: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
