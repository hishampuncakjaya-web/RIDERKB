/* Ujian PERINGATAN PENTING (ingat.js) — Firebase Emulator (projek demo-*, TIADA produksi; push distub).
   Jalankan: FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 node functions/tests/ingat.test.js */
'use strict';
const PROJECT = 'demo-myriderku', DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
const admin = require('firebase-admin'); admin.initializeApp({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
const db = admin.database();
const results = []; const expect = (c, m) => { if (!c) throw new Error(m || 'gagal'); };
const T = async (n, f) => { try { await f(); results.push(['PASS', n]); } catch (e) { results.push(['FAIL', n, e.message]); } };
const fails = async (p, code) => { try { await p; } catch (e) { if (!code || String(e.code || e.message).includes(code)) return; throw e; } throw new Error('sepatutnya gagal'); };
let FLAG = false; const PUSH = [];
let T0 = Date.parse('2027-03-10T02:00:00Z');   // 10:00 MYT
const M = require('../ingat.js')(db, (req) => req.auth.uid, { feat: { isOn: async (k) => k === 'peringatanPenting' && FLAG }, push: { toUser: async (u, r, m) => { PUSH.push([u, m.title, m.body, m.url]); } }, now: () => T0 });
const call = (uid, data) => M.api({ auth: { uid }, data });
const ymd = (n) => new Date(T0 + 8 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
(async () => {
  await db.ref().set(null);
  await db.ref().update({ 'riders/R1': { name: 'Rider Satu' }, 'kyc/R1': { licenseExpiry: ymd(7) }, 'vendors/V1': { approved: true, shop: 'Kedai' }, 'customers/C1': { name: 'C' }, 'kyc/R2': { licenseExpiry: ymd(200) } });
  await T('Suis OFF → callable ditolak & cron tidak menghantar apa-apa', async () => {
    await fails(call('C1', { op: 'senarai' }), 'failed-precondition'); const r = await M.daily(); expect(r.off && PUSH.length === 0);
  });
  FLAG = true;
  await T('Rider: lesen diambil terus daripada pengesahan identiti (kyc)', async () => {
    const r = await call('R1', { op: 'senarai' }); expect(r.items[0].k === 'lesen' && r.items[0].left === 7 && r.items[0].kyc, JSON.stringify(r));
  });
  await T('Set road tax / insurans / servis / hari jadi; input tidak sah ditolak', async () => {
    await call('C1', { op: 'set', k: 'roadtax', v: ymd(30) }); await call('C1', { op: 'set', k: 'insurans', v: ymd(1) });
    await call('C1', { op: 'set', k: 'servis', at: ymd(-90), b: 3 }); const r = await call('C1', { op: 'set', k: 'lahir', v: ymd(0).slice(5) });
    expect(r.items.length === 3 && r.lahir === ymd(0).slice(5) && r.role === 'customer', JSON.stringify(r));
    await fails(call('C1', { op: 'set', k: 'roadtax', v: '10/10/2027' }), 'invalid-argument'); await fails(call('C1', { op: 'set', k: 'gaji', v: ymd(3) }), 'invalid-argument');
    await fails(call('C1', { op: 'set', k: 'servis', at: ymd(0), b: 40 }), 'invalid-argument');
  });
  await T('Vendor: lesen PBT / halal / tifoid diterima', async () => {
    const r = await call('V1', { op: 'set', k: 'halal', v: ymd(14) }); expect(r.items[0].k === 'halal' && r.role === 'vendor', JSON.stringify(r));
  });
  await T('Cron: hantar pada 30/14/7/1 hari + hari jadi, dengan doa; rider KYC termasuk tanpa buka skrin; lesen jauh (200 hari) tidak', async () => {
    PUSH.length = 0; await db.ref('ingat/idx/R1').remove(); await db.ref('ingat/u/R1').remove();
    const r = await M.daily(); const t = PUSH.map((x) => x[0] + ':' + x[1]).join(' | ');
    expect(PUSH.some((x) => x[0] === 'R1' && /Lesen memandu tamat dalam 7 hari/.test(x[1]) && /Semoga/.test(x[2]) && /rider\.html#buka=/.test(x[3])), t);
    expect(PUSH.some((x) => x[0] === 'C1' && /Road tax/.test(x[1])) && PUSH.some((x) => x[0] === 'C1' && /tamat esok/.test(x[1])) && PUSH.some((x) => x[0] === 'C1' && /servis/i.test(x[1])), t);
    expect(PUSH.some((x) => x[0] === 'C1' && /Hari Jadi/.test(x[1]) && /Semoga/.test(x[2])) && PUSH.some((x) => x[0] === 'V1' && /halal/i.test(x[1])), t);
    expect(!PUSH.some((x) => x[0] === 'R2'), 'R2 sepatutnya tiada'); expect(r.sent === PUSH.length, JSON.stringify(r));
  });
  await T('Tiada ulangan: cron kali kedua hari sama tidak menghantar semula', async () => { PUSH.length = 0; await M.daily(); expect(PUSH.length === 0, JSON.stringify(PUSH)); });
  await T('Doa dimatikan → mesej tanpa doa', async () => {
    await call('V1', { op: 'doa', v: false }); T0 += 7 * 864e5; PUSH.length = 0; await M.daily();
    const v = PUSH.find((x) => x[0] === 'V1'); expect(v && !/Semoga/.test(v[2]), JSON.stringify(PUSH));
  });
  await T('Pembaharuan: tarikh baharu → peringkat bermula semula; padam berfungsi', async () => {
    const r = await call('C1', { op: 'set', k: 'insurans', v: ymd(365) }); expect(r.items.find((x) => x.k === 'insurans').left === 365);
    const p = await call('C1', { op: 'padam', k: 'insurans' }); expect(!p.items.some((x) => x.k === 'insurans'));
  });
  await T('Privasi: pengguna hanya melihat data sendiri', async () => { const r = await call('V1', { op: 'senarai' }); expect(!JSON.stringify(r).includes('roadtax')); });
  results.forEach((x) => console.log(x.join(' | ')));
  console.log('JUMLAH PERINGATAN PENTING: ' + results.filter((x) => x[0] === 'PASS').length + '/' + results.length + (results.every((x) => x[0] === 'PASS') ? ' PASS' : ' FAIL'));
  process.exit(results.every((x) => x[0] === 'PASS') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
