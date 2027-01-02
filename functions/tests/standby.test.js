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
const unlock = () => db.ref('ratelimit').remove();
const now = Date.now(), r2 = (n) => Math.round(n * 100) / 100;
const cust = { phone: '60123456789', profileComplete: true, name: 'Pelanggan Ujian', address: 'Jalan 1', status: 'active', createdAt: now };
const ord = (id, items, extra) => Object.assign({ vendorUid: 'V1', orderId: id, delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: 'cash', items: items || { i0: { id: 'm1', q: 1 } }, notes: '[AMBIL SENDIRI] ' } }, extra || {});
const mk = async (uid, o) => { await unlock(); return call('createMarketplaceOrder', uid, o); };

const SB = (uid, d) => call('riderStandby', uid, d);
const RJ = (uid, d, tok) => call('rajaJemput', uid, d || { op: 'boardRider' }, tok);
const DAY = 864e5, NOW = Date.now();
const KB = { lat: 6.1254, lng: 102.2386 };
(async () => {
  await db.ref().set(null);
  const up = { 'riders/RiderA1': { approved: true, name: 'Ali Bakar' }, 'riders/RiderB1': { approved: true, name: 'Bob' }, 'riders/RiderX1': { approved: false, name: 'Belum KYC' },
    'riders/RiderS1': { approved: true, suspended: true, name: 'Gantung' }, 'riders/RiderC1': { approved: true, name: 'Chong' },
    'customers/Inviter1/name': 'Hakim Rahman', 'customers/Inviter2/name': 'Siti Aminah',
    'referrals/Inviter1/RiderA1': { at: NOW, role: 'rider' }, 'referrals/Inviter1/RiderX1': { at: NOW, role: 'rider' }, 'referrals/Inviter1/RiderS1': { at: NOW, role: 'rider' },
    'referrals/Inviter2/RiderB1': { at: NOW, role: 'rider' }, 'referrals/Inviter2/RiderC1': { at: NOW, role: 'rider', flags: ['sameDevice'] } };
  const done = (r, cu, i) => ({ status: 'selesai', riderUid: r, customerUid: cu, createdAt: NOW - DAY + i * 1000, t: { selesai: NOW - DAY + i * 1000 } });
  for (let i = 0; i < 5; i++) up['orders/oa' + i] = done('RiderA1', 'Cust' + i, i);            // A: 5 penghantaran sebenar → layak
  for (let i = 0; i < 4; i++) up['orders/ob' + i] = done('RiderB1', 'Cust' + i, i);            // B: 4 sebenar + 3 untuk penjemput sendiri → TIDAK layak
  for (let i = 0; i < 3; i++) up['orders/obx' + i] = done('RiderB1', 'Inviter2', i);
  for (let i = 0; i < 6; i++) up['orders/oc' + i] = done('RiderC1', 'Cust' + i, i);            // C: bendera fraud → tidak dikira
  for (let i = 0; i < 6; i++) up['orders/ox' + i] = done('RiderX1', 'Cust' + i, i);            // X: belum KYC
  up['orders/wait1'] = { status: 'baru', createdAt: NOW - 600e3, pick: { lat: 6.126, lng: 102.239 } };
  up['orders/wait2'] = { status: 'baru', createdAt: NOW - 600e3, pick: { lat: 3.139, lng: 101.687 } };   // jauh
  await db.ref().update(up);

  await T('Suis MATI: standby & papan rider tidak aktif', async () => {
    expect((await SB(null, { op: 'kira', lat: KB.lat, lng: KB.lng })).enabled === false, 'sb');
    expect((await RJ('Inviter1')).enabled === false, 'rj');
  });
  await flag('riderStandby', true); await flag('rajaJemputRider', true);
  await T('Standby: hanya Rider diluluskan; tempoh 1–4 jam; perlu lokasi', async () => {
    await fails(SB('RiderX1', { op: 'sedia', lat: KB.lat, lng: KB.lng, jam: 2 }), 'permission-denied');
    await fails(SB('RiderS1', { op: 'sedia', lat: KB.lat, lng: KB.lng, jam: 2 }), 'permission-denied');
    await fails(SB('Cust1', { op: 'sedia', lat: KB.lat, lng: KB.lng, jam: 2 }), 'permission-denied');
    await fails(SB('RiderA1', { op: 'sedia', lat: KB.lat, lng: KB.lng, jam: 9 }), 'invalid-argument');
    await fails(SB('RiderA1', { op: 'sedia', jam: 2 }), 'invalid-argument');
  });
  await T('Standby: kiraan awam dalam 8 km sahaja, tiada uid/lokasi didedahkan; tamat tempoh tidak dikira', async () => {
    await SB('RiderA1', { op: 'sedia', lat: KB.lat, lng: KB.lng, jam: 2 });
    await SB('RiderB1', { op: 'sedia', lat: 6.13, lng: 102.24, jam: 1 });
    await db.ref('standby/r/RiderC1').set({ at: NOW - 5 * 3600e3, until: NOW - 3600e3, lat: KB.lat, lng: KB.lng });   // tamat
    const r = await SB(null, { op: 'kira', lat: 6.12, lng: 102.23 }); expect(r.n === 2 && !/Rider|lat/.test(JSON.stringify(r).replace('"lat"', '')), JSON.stringify(r));
    const far = await SB(null, { op: 'kira', lat: 3.139, lng: 101.687 }); expect(far.n === 0, JSON.stringify(far));
  });
  await T('Standby: rider nampak pesanan menunggu berhampiran (bukan yang jauh) & berhenti', async () => {
    const r = await SB('RiderA1', { op: 'saya' }); expect(r.sedia && r.tunggu === 1 && r.rakan === 1, JSON.stringify(r));
    await SB('RiderA1', { op: 'henti' }); expect(!(await val('standby/r/RiderA1')) && (await SB(null, { op: 'kira', lat: KB.lat, lng: KB.lng })).n === 1, 'henti');
  });
  await T('Raja Jemput Rider: hanya rider KYC lulus + 5 penghantaran sebenar (bukan untuk penjemput), tanpa bendera fraud', async () => {
    const r = await RJ('Inviter1'); expect(r.enabled && r.week.length === 1 && r.week[0].n === 'Hakim R.' && r.week[0].week === 1 && r.me.rank === 1, JSON.stringify(r));
    const r2 = await RJ('Inviter2'); expect(r2.me.rank === null && r2.me.week === 0, JSON.stringify(r2.me));
    expect(!/RiderA1|Inviter1/.test(JSON.stringify(r)), 'uid bocor');
  });
  await T('Raja Jemput Rider: rider ke-5 penghantaran sebenar → masuk papan; papan kedai tidak terjejas', async () => {
    await db.ref('orders/ob9').set(done('RiderB1', 'Cust9', 9)); await db.ref('raja/rcache').remove(); await db.ref('raja/rlock').remove();
    const r = await RJ('Inviter2'); expect(r.week.length === 2 && r.me.week === 1, JSON.stringify(r));
    await flag('rajaJemput', true); const k = await RJ('Inviter1', { op: 'board' }); expect(k.enabled && k.week.length === 0, JSON.stringify(k));
  });
  await T('Rules: klien tidak boleh membaca standby/* (lokasi rider)', async () => {
    const rules = JSON.parse(require('fs').readFileSync(__dirname + '/../../rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8')).rules;
    expect(!rules.standby, 'rules membuka standby');
  });
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log('\nJUMLAH STANDBY + RAJA RIDER: ' + pass + '/' + results.length + ' PASS (emulator sahaja — bukan bukti LIVE)');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
