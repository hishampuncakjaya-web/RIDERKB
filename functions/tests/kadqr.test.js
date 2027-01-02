/* Ujian 🛵 Kad QR Saya — Emulator (demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const hit = async (q, ip) => { let st = 0, loc = ''; await fn.refClick({ query: q, headers: { 'x-forwarded-for': ip || '9.9.9.9' }, path: '/' }, { set() { return this; }, redirect(s, l) { st = s; loc = l; } }); return [st, loc]; };
const K = (d) => call('kadQr', null, d);
const KB = { lat: 6.1254, lng: 102.2386 };
(async () => {
  await db.ref().set(null);
  await db.ref().update({ 'vshops/V1': { name: 'Burger A', open: true, lat: KB.lat, lng: KB.lng }, 'vshops/V2': { name: 'Kedai B', open: false, lat: KB.lat, lng: KB.lng },
    'vshops/V3': { name: 'Jauh', open: true, lat: 3.139, lng: 101.68 }, 'vshops/V4': { name: 'Gantung', open: true, suspended: true, lat: KB.lat, lng: KB.lng },
    'standby/r/R1': { until: Date.now() + 3600e3, lat: KB.lat, lng: KB.lng }, 'standby/r/R2': { until: Date.now() - 1, lat: KB.lat, lng: KB.lng } });
  const me = await call('pembimbingDashboard', 'U1'); const code = me.code;
  await T('Suis MATI → enabled:false; kod QR tetap membawa rujukan', async () => {
    expect((await K({})).enabled === false, 'off');
    const [s, l] = await hit({ c: code, q: 'v' }, '1.1.1.1'); expect(s === 302 && /qr\.html\?t=v&ref=/.test(l), l);
  });
  await flag('kadQr', true);
  await T('Kiraan awam sebenar: kedai aktif, buka, dekat 10 km; tiada nama/uid', async () => {
    const r = await K({}); expect(r.kedai === 3 && r.buka === 2 && r.dekat === null && r.rider === null, JSON.stringify(r));
    const n = await K(Object.assign({ ref: code }, KB)); expect(n.dekat === 1 && n.sah === true, JSON.stringify(n));
    expect(!/Burger|V1|R1/.test(JSON.stringify(n)), 'bocor');
    expect((await K({ ref: 'ZZZZ9999' })).sah === false, 'kod palsu');
  });
  await T('Rider sedia dikira hanya bila riderStandby AKTIF (tamat tempoh tidak dikira)', async () => {
    await flag('riderStandby', true); const r = await K(KB); expect(r.rider === 1, JSON.stringify(r));
  });
  await T('Imbasan QR dikira ikut jenis (satu IP sehari) + papar dalam dashboard; jenis tidak sah → laman biasa', async () => {
    await hit({ c: code, q: 'c' }, '2.2.2.2'); await hit({ c: code, q: 'c' }, '2.2.2.2'); await hit({ c: code, q: 'r' }, '3.3.3.3');
    const [, l] = await hit({ c: code, q: 'x' }, '4.4.4.4'); expect(!/qr\.html/.test(l), l);
    const d = await call('pembimbingDashboard', 'U1'); expect(d.qr.v === 1 && d.qr.c === 1 && d.qr.r === 1, JSON.stringify(d.qr));
  });
  await T('Rules: klien tidak boleh menulis qrScan/* (lalai tolak)', async () => {
    const rules = JSON.parse(require('fs').readFileSync(__dirname + '/../../rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8')).rules; expect(!rules.qrScan, 'rules');
  });
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log('\nJUMLAH KAD QR: ' + pass + '/' + results.length + ' PASS (emulator sahaja — bukan bukti LIVE)');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
