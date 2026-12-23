/* Ujian 📊 Command Intelligence (adminKpi) — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR.
   Jalankan: firebase emulators:exec --only auth,database --project demo-myriderku "node functions/tests/kpi.test.js" */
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
const now = Date.now();
const IMG = 'data:image/jpeg;base64,' + Buffer.from('gambar-ujian-' + 'x'.repeat(200)).toString('base64');
const order = (id, q, cust) => ({ vendorUid: 'V1', orderId: id, delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: 'online', items: { i0: { id: 'm1', q } } } });
const cust = { phone: '60123456789', profileComplete: true, name: 'Pelanggan Ujian', address: 'Jalan 1', status: 'active', createdAt: now };
const MYT = 8 * 3600e3;
(async () => {
  await db.ref().set(null);
  const D = 86400e3, KB = { lat: 6.1254, lng: 102.2386, addr: 'Jalan Kota Bharu' }, TJ = { lat: 6.0560, lng: 102.2420, addr: 'Kampung Tunjong' };
  // Pelanggan: A (3 pesanan dalam 30 hari = ulangan), B (1 pesanan), C (pesanan pertama 40 hari lalu, kedua 35 hari lalu → D7 kembali),
  //            E (pesanan pertama 50 hari lalu sahaja → tidak kembali). Marketplace delivery TIDAK dikira dua kali.
  const vo = {
    a1: { status: 'selesai', customerUid: 'CUSTAA', createdAt: now - 2 * D, t: { selesai: now - 2 * D } },
    a2: { status: 'selesai', customerUid: 'CUSTAA', createdAt: now - 5 * D, t: { selesai: now - 5 * D } },
    b1: { status: 'selesai', customerUid: 'CUSTBB', createdAt: now - 3 * D, t: { selesai: now - 3 * D } },
    x1: { status: 'ditolak', customerUid: 'CUSTBB', createdAt: now - 3 * D },
    c1: { status: 'selesai', customerUid: 'CUSTCC', createdAt: now - 40 * D, t: { selesai: now - 40 * D } },
    c2: { status: 'selesai', customerUid: 'CUSTCC', createdAt: now - 35 * D, t: { selesai: now - 35 * D } },
    e1: { status: 'selesai', customerUid: 'CUSTEE', createdAt: now - 50 * D, t: { selesai: now - 50 * D } },
  };
  await db.ref().update({
    'vshops/VNDR01': { name: 'Kedai KB', addr: 'Jalan Kota Bharu', open: true }, 'vshops/VNDR02': { name: 'Kedai KB 2', addr: 'Jalan Kota Bharu', open: false },
    'vshops/VNDR03': { name: 'Kedai Tunjong', addr: 'Kampung Tunjong', open: true },
    'vorders/VNDR01': vo,
    'orders/o1': { status: 'selesai', customerUid: 'CUSTAA', riderUid: 'RIDER1', createdAt: now - 1 * D, pick: KB, drop: KB },
    'orders/o2': { status: 'selesai', customerUid: 'CUSTAA', riderUid: 'RIDER1', createdAt: now - 2 * D, pick: KB, drop: KB, marketplace: { vendorUid: 'VNDR01', ref: 'a1' } },
    'orders/o3': { status: 'batal', customerUid: 'CUSTZZ', createdAt: now - 1 * D, pick: KB },
    'orders/o4': { status: 'selesai', customerUid: 'CUSTTT', createdAt: now - 4 * D, pick: TJ, drop: TJ },   // tanpa rider (kes ganjil) → "Tiada rider"
    'riders/RIDER1': { approved: true, online: true }, 'riders/RIDER2': { approved: true, online: false }, 'riders/RIDER3': { approved: false, online: true },
  });
  const K = (uid, d, tok) => call('adminKpi', uid, d || {}, tok);
  let r;
  await T('Admin sahaja', async () => { await fails(K('CUSTAA', { days: 30 }), 'permission-denied'); });
  await T('KPI pelanggan 30 hari: aktif, baharu, ulangan, tiada kiraan berganda marketplace', async () => {
    r = await K('A1', { days: 30, refresh: true }, ADMIN); const k = r.kpi;
    expect(k.active === 3 && k.orders === 5 && k.repeat === 1 && k.repeatRate === 33.3 && k.fresh === 3 && k.returning === 0, JSON.stringify(k));
  });
  await T('Retention D7 & D30 dari kohort matang', async () => {
    const k = r.kpi;   // kohort D7: CC, EE (pertama ≥7 hari lalu) + AA(5j? tidak), BB(3j tidak) → CC kembali → 50%
    expect(k.r7.cohort === 2 && k.r7.rate === 50 && k.r30.cohort === 2 && k.r30.rate === 50, JSON.stringify([k.r7, k.r30]));
  });
  await T('Bekalan: rider diluluskan/online, kedai aktif/buka', async () => {
    const s = r.kpi.supply; expect(s.ridersApproved === 2 && s.ridersOnline === 1 && s.shops === 3 && s.shopsOpen === 2, JSON.stringify(s));
  });
  await T('Keseimbangan kawasan: Kota Bharu & Tunjong (Tiada rider)', async () => {
    const kb = r.areas.find((a) => a.k === 'kota-bharu'), tj = r.areas.find((a) => a.k === 'tunjong');
    expect(kb && kb.customers === 2 && kb.riders === 1 && kb.shops === 2 && kb.open === 1 && kb.orders === 4 && kb.deliveries === 2 && kb.status === 'Seimbang', JSON.stringify(kb));
    expect(tj && tj.status === 'Tiada rider' && tj.customers === 1 && tj.shops === 1, JSON.stringify(tj));
    expect(r.insights.some((x) => /Tunjong/.test(x.t)), JSON.stringify(r.insights));
  });
  await T('Tempoh 7 hari & banding tempoh sebelum', async () => {
    const x = await K('A1', { days: 7, refresh: true }, ADMIN);
    expect(x.days === 7 && x.kpi.active === 3 && x.kpi.prev.active === 0, JSON.stringify(x.kpi));
  });
  await T('Kohort mingguan: 8 minggu, minggu tanpa data = "—"', async () => {
    expect(r.cohorts.length === 8 && r.cohorts.every((c) => /^\d{4}-\d{2}-\d{2}$/.test(c.week)), JSON.stringify(r.cohorts));
  });
  await T('Tiada wang / data peribadi dalam keputusan', async () => {
    expect(!/CUST|RIDER1|total|markup|komisen|RM/.test(JSON.stringify(r)), 'bocor');
  });
  await T('Cache 10 minit: data baharu tidak dikira tanpa refresh', async () => {
    await db.ref('vorders/VNDR01/b2').set({ status: 'selesai', customerUid: 'CUSTBB', createdAt: now - D, t: { selesai: now - D } });
    const c = await K('A1', { days: 30 }, ADMIN); expect(c.cached && c.kpi.orders === 5, JSON.stringify([c.cached, c.kpi.orders]));
    const f = await K('A1', { days: 30, refresh: true }, ADMIN); expect(!f.cached && f.kpi.orders === 6 && f.kpi.repeat === 2, JSON.stringify(f.kpi));
  });
  await T('Rules: kpi/ tidak dibuka kepada klien', async () => {
    const rules = JSON.parse(require('fs').readFileSync(__dirname + '/../../rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8')).rules;
    expect(!rules.kpi, 'rules membuka kpi');
  });
  const pass = results.filter((x) => x[0] === 'PASS').length;
  results.forEach((x) => console.log(x[0] + '  ' + x[1] + (x[2] ? '\n      ' + x[2] : '')));
  console.log(`\nJUMLAH COMMAND INTELLIGENCE: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
