/* Ujian 🛵 Kedai Pantas · Anggaran Sampai · Zon Sibuk — Emulator (demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const P = (uid, d, tok) => call('pantas', uid, d, tok);
const MIN = 60e3, DAY = 864e5, NOW = Date.now(), MY = 8 * 3600e3;
const KB = { lat: 6.1254, lng: 102.2386 };
(async () => {
  await db.ref().set(null);
  const up = { 'riders/RA': { approved: true }, 'riders/RX': { approved: false },
    'vshops/VF': { name: 'Kedai Laju', lat: KB.lat, lng: KB.lng }, 'vshops/VS': { name: 'Kedai Lambat', lat: KB.lat + 0.05, lng: KB.lng }, 'vshops/VN': { name: 'Kedai Baru', lat: KB.lat, lng: KB.lng + 0.02 } };
  // VF: 12 diterima, siap ~10 min, 0 batal → layak. VS: 12 diterima siap ~35 min + 3 ditolak + 2 batal vendor → tidak layak. VN: 3 sahaja.
  for (let i = 0; i < 12; i++) { const c = NOW - (i + 1) * DAY / 2; up['vorders/VF/f' + i] = { status: 'selesai', createdAt: c, t: { diterima: c + MIN, siap: c + (11 + (i % 3)) * MIN, selesai: c + 30 * MIN } }; }
  for (let i = 0; i < 12; i++) { const c = NOW - (i + 1) * DAY / 2; up['vorders/VS/s' + i] = { status: 'selesai', createdAt: c, t: { diterima: c + MIN, siap: c + 36 * MIN } }; }
  for (let i = 0; i < 3; i++) { const c = NOW - DAY; up['vorders/VS/r' + i] = { status: 'ditolak', createdAt: c, t: { ditolak: c + MIN } }; }
  for (let i = 0; i < 2; i++) { const c = NOW - DAY; up['vorders/VS/b' + i] = { status: 'batal', createdAt: c, t: { diterima: c + MIN, batal: c + 5 * MIN } }; }
  up['vorders/VS/cc'] = { status: 'batal', cancelledBy: 'customer', createdAt: NOW - DAY, t: { diterima: NOW - DAY + MIN, batal: NOW - DAY + 3 * MIN } };
  up['vorders/VS/old'] = { status: 'ditolak', createdAt: NOW - 40 * DAY, t: { ditolak: NOW - 40 * DAY } };
  for (let i = 0; i < 3; i++) { const c = NOW - DAY; up['vorders/VN/n' + i] = { status: 'selesai', createdAt: c, t: { diterima: c + MIN, siap: c + 5 * MIN } }; }
  // Penghantaran selesai: tunggu rider 4 min, 2 min/km. Ambil di kedai VF (jam MYT tetap), satu lagi di rumah (tanpa nama).
  const hr = new Date(NOW + MY).getUTCHours();
  for (let i = 0; i < 6; i++) { const c = NOW - (i + 1) * DAY + (i % 2) * 0; const d = { lat: KB.lat + 0.0449, lng: KB.lng };   // ~5 km
    up['orders/d' + i] = { status: 'selesai', createdAt: c, pick: { lat: KB.lat, lng: KB.lng, addr: 'Kedai Laju' }, drop: { lat: d.lat, lng: d.lng, addr: 'Rumah Rahsia Pelanggan' }, marketplace: { vendorUid: 'VF' }, t: { diterima: c + 4 * MIN, diambil: c + 20 * MIN, selesai: c + 30 * MIN } }; }
  up['orders/p0'] = { status: 'selesai', createdAt: NOW - DAY, pick: { lat: KB.lat + 0.031, lng: KB.lng + 0.031, addr: 'No 5 Jalan Rahsia Pengirim' }, drop: { lat: KB.lat, lng: KB.lng }, t: { diterima: NOW - DAY + 3 * MIN } };
  await db.ref().update(up);

  await T('Suis MATI → enabled:false (tiada data didedahkan)', async () => {
    expect((await P(null, { op: 'kedai' })).enabled === false, 'kedai'); expect((await P('RA', { op: 'zon' })).enabled === false, 'zon');
  });
  await flag('lencanaPantas', true); await flag('anggaranSampai', true); await flag('zonSibuk', true);
  let K;
  await T('Lencana: hanya kedai layak (≥10, terima ≥90%, batal ≤5%, sedia ≤20 min); batal pelanggan & data >30 hari tidak dikira', async () => {
    K = await P(null, { op: 'kedai', lat: KB.lat + 0.0449, lng: KB.lng });
    const f = K.kedai.VF, s = K.kedai.VS, n = K.kedai.VN;
    expect(f.pantas === true && f.prep === 11 && f.acc === 100, 'VF ' + JSON.stringify(f));
    expect(s.pantas === false && s.prep === null && s.acc === null, 'VS tiada angka didedahkan ' + JSON.stringify(s));
    expect(!n.pantas, 'VN ' + JSON.stringify(n));
    const c = await val('pantas/cache/kedai/VS'); expect(c.n === 17 && c.acc === 82 && c.can === 14 && c.prep === 35, 'VS cache ' + JSON.stringify(c));
  });
  await T('Anggaran Sampai: daripada data sebenar (tunggu 4 min, 2 min/km, sedia kedai) — julat 10 min, basis data', async () => {
    expect(K.basis === 'data', 'basis ' + K.basis);
    const e = K.kedai.VF.eta; // max(12, 4+5)=12 + 5km*2=10 + 2 = 24 → 25..35
    expect(e && e.lo === 25 && e.hi === 35 && Math.abs(e.km - 5) < 0.1, JSON.stringify(e));
    const es = K.kedai.VS.eta; expect(es && es.lo > e.lo, 'VS lebih jauh/lambat ' + JSON.stringify(es));
    const no = await P(null, { op: 'kedai' }); expect(!no.kedai.VF.eta, 'tanpa lokasi pelanggan → tiada ETA');
  });
  await T('Anggaran awal bila data belum cukup → basis awal, julat lebih lebar', async () => {
    await db.ref('pantas/cache').remove(); const keep = await val('orders'); await db.ref('orders').remove();
    const r = await P(null, { op: 'kedai', lat: KB.lat + 0.0449, lng: KB.lng });
    expect(r.basis === 'awal' && r.kedai.VF.eta.hi - r.kedai.VF.eta.lo === 15, JSON.stringify(r.kedai.VF));
    await db.ref('orders').set(keep); await db.ref('pantas/cache').remove();
  });
  await T('Vendor: prestasi sendiri + senarai apa perlu dibaiki', async () => {
    const s = await P('VS', { op: 'saya' }); expect(s.s.acc === 82 && s.perlu.some((x) => /90%/.test(x)) && s.perlu.some((x) => /batal/.test(x)), JSON.stringify(s));
    const f = await P('VF', { op: 'saya' }); expect(f.s.pantas === true && f.perlu.length === 0, JSON.stringify(f));
    const n = await P('VN', { op: 'saya' }); expect(n.perlu.some((x) => /7 pesanan lagi/.test(x)), JSON.stringify(n.perlu));
  });
  await T('Zon Sibuk: Rider diluluskan sahaja; nama kedai sahaja, alamat pengirim/pelanggan TIDAK bocor', async () => {
    await fails(P('RX', { op: 'zon' }), 'permission-denied'); await fails(P(null, { op: 'zon' }), 'unauthenticated');
    const z = await P('RA', { op: 'zon', lat: KB.lat, lng: KB.lng });
    expect(z.top.length >= 1 && z.top[0].nm === 'Kedai Laju' && z.top[0].n === 6 && z.top[0].km < 1, JSON.stringify(z.top));
    expect(z.jam.reduce((a, b) => a + b, 0) === 7 && z.jam[z.jamIni] >= 6, 'histogram ' + z.jam);
    expect(!/Rahsia|addr|customerUid/.test(JSON.stringify(z)), 'bocor');
    const far = await P('RA', { op: 'zon', lat: 3.139, lng: 101.68 }); expect(far.top.length === 0, 'jauh >15 km ditapis');
  });
  await T('Admin segar sahaja; rules tidak buka pantas/*', async () => {
    await fails(P('RA', { op: 'segar' }), 'permission-denied'); const r = await P('A1', { op: 'segar' }, ADMIN); expect(r.kedai === 3, JSON.stringify(r));
    const rules = JSON.parse(require('fs').readFileSync(__dirname + '/../../rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8')).rules; expect(!rules.pantas, 'rules');
  });
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log('\nJUMLAH KEDAI PANTAS + ANGGARAN + ZON: ' + pass + '/' + results.length + ' PASS (emulator sahaja — bukan bukti LIVE)');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
