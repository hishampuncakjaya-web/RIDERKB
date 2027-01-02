/* Ujian 🛵 Rider Standby Kawasan + 🛵 Raja Jemput Rider — Emulator (demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
(async () => {
  const K = 'venS01';
  await db.ref('vshops/' + K).set({ name: 'Kedai Uji', cat: 'Makanan', thumb: 'https://res.cloudinary.com/x/a.jpg', open: true });
  const go = (q, ua) => new Promise((ok) => { const H = {}; const res = { statusCode: 200, set(k, v) { H[k] = v; return res; }, setHeader(k, v) { H[k] = v; }, status(c) { res.statusCode = c; return res; }, send(b) { ok({ c: res.statusCode, H, b }); return res; }, end(b) { ok({ c: res.statusCode, H, b }); }, redirect(c, u) { res.statusCode = c; H.Location = u; ok({ c, H }); } };
    fn.shopPage({ query: q, headers: { host: 'api.test', 'user-agent': ua } }, res); });
  await T('bot Facebook dapat og kedai', async () => { const r = await go({ k: K, go: '1' }, 'facebookexternalhit/1.1'); expect(r.c === 200 && /og:title" content="Kedai Uji/.test(r.b) && /og:image" content="https:\/\/res.cloudinary/.test(r.b), r.c); });
  await T('bot WhatsApp dapat og kedai', async () => { const r = await go({ k: K, go: '1' }, 'WhatsApp/2.23'); expect(r.c === 200, r.c); });
  await T('manusia go=1 → terus ke kedai', async () => { const r = await go({ k: K, go: '1' }, 'Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile'); expect(r.c === 302 && /customer-shop\.html\?kedai=venS01&s=1/.test(r.H.Location), JSON.stringify(r.H)); });
  await T('manusia go=1 + ref → /r/ (klik dikira)', async () => { const r = await go({ k: K, go: '1', ref: 'abc123' }, 'Mozilla/5.0'); expect(r.c === 302 && /\/r\/ABC123\?k=venS01/.test(r.H.Location), r.H.Location); });
  await T('tanpa go=1 → laman SEO biasa', async () => { const r = await go({ k: K }, 'Mozilla/5.0'); expect(r.c === 200, r.c); });
  results.forEach((r) => console.log(r.join(' :: '))); const f = results.filter((r) => r[0] !== 'PASS').length; console.log(f ? f + ' FAIL' : 'SEMUA ' + results.length + ' PASS'); process.exit(f ? 1 : 0);
})();
