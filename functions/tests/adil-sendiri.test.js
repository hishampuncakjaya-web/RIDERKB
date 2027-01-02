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
const now = Date.now();
const perfM = require('../perf.js');

(async () => {
  await T('Suis MATI: pesanan kedai milik Rider sendiri masih dikira (tingkah laku asal)', async () => {
    const t = now - 3600e3, data = { orders: {
      a1: { status: 'selesai', riderUid: 'R1', customerUid: 'C1', marketplace: { vendorUid: 'R1' }, t: { selesai: t }, rating: { stars: 5 } },
      a2: { status: 'selesai', riderUid: 'R1', customerUid: 'C2', marketplace: { vendorUid: 'V9' }, t: { selesai: t + 1 } } } };
    const off = perfM.compute(data, { wSelesai: 10, wBintang: 2, perCustomerPerDay: 3, minRank: 1, tiers: [{ k: 'g', n: 'G', min: 0 }], adil: false }, now);
    const on = perfM.compute(data, { wSelesai: 10, wBintang: 2, perCustomerPerDay: 3, minRank: 1, tiers: [{ k: 'g', n: 'G', min: 0 }], adil: true }, now);
    const ro = off.rider.R1, rn = on.rider.R1;
    expect(ro.all.done === 2 && rn.all.done === 1 && rn.excluded >= 1, 'perf ' + JSON.stringify({ off: ro.all, on: rn.all, ex: rn.excluded }));
  });

  await T('Penilaian kedai: Vendor nilai kedai sendiri → MATI dibenarkan; HIDUP ditolak dengan mesej jelas; pelanggan lain tetap boleh', async () => {
    await db.ref('vorders/VENDORA1').set({ ordA001: { customerUid: 'VENDORA1', status: 'selesai', name: 'Pemilik' }, ordA002: { customerUid: 'VENDORA1', status: 'selesai', name: 'Pemilik' }, ordA003: { customerUid: 'CUSTX001', status: 'selesai', name: 'Ali Abu' } });
    await db.ref('vshops/VENDORA1/rating').remove();
    await call('rateOrder', 'VENDORA1', { vendorUid: 'VENDORA1', orderId: 'ordA001', stars: 5 });
    await flag('adilSendiri', true);
    await fails(call('rateOrder', 'VENDORA1', { vendorUid: 'VENDORA1', orderId: 'ordA002', stars: 5 }), 'failed-precondition', /kedai sendiri tidak dikira/);
    await call('rateOrder', 'CUSTX001', { vendorUid: 'VENDORA1', orderId: 'ordA003', stars: 3 });
    const r = await val('vshops/VENDORA1/rating'); expect(r.count === 2, 'kiraan ' + JSON.stringify(r));
    /* bina semula purata: penilaian lama oleh pemilik (o1) dibuang bila suis HIDUP */
    await call('adminRebuildShopRatings', 'A1', {}, ADMIN);
    const r2 = await val('vshops/VENDORA1/rating'); expect(r2.count === 1 && r2.avg === 3, 'bina semula ' + JSON.stringify(r2));
  });

  await T('Mata Prestasi melalui pelayan: suis HIDUP → cache dikira semula & pesanan kedai milik Rider tidak dikira', async () => {
    await db.ref('perf/cache').remove();
    await db.ref('riders/R7').set({ name: 'Rider Tujuh', approved: true });
    const t = now - 3600e3;
    await db.ref('orders').update({ p1: { status: 'selesai', riderUid: 'R7', customerUid: 'C1', marketplace: { vendorUid: 'R7' }, t: { selesai: t } }, p2: { status: 'selesai', riderUid: 'R7', customerUid: 'C2', t: { selesai: t + 1 } } });
    await flag('prestasi', true).catch(() => {});
    const me = await call('perfMe', 'R7', { role: 'rider' }).catch((e) => ({ err: e.message }));
    const c = await val('perf/cache'); expect(c && c.adil === true && c.rider.R7.all.done === 1, 'cache ' + JSON.stringify(c && c.rider && c.rider.R7 && c.rider.R7.all) + ' ' + JSON.stringify(me).slice(0, 120));
    await flag('adilSendiri', false);
    await call('perfMe', 'R7', { role: 'rider' }).catch(() => {});
    const c2 = await val('perf/cache'); expect(c2.adil === false && c2.rider.R7.all.done === 2, 'MATI semula ' + JSON.stringify(c2.rider.R7.all));
  });

  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH ADIL SENDIRI: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
