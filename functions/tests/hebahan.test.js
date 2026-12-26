/* Ujian HEBAHAN ADMIN — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/index.js SEBENAR.
   firebase emulators:exec --only auth,database --project demo-myriderku "node functions/tests/hebahan.test.js" */
'use strict';
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true',
  AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN' });

const fs = require('fs');
const fn = require('../index.js');
const pushLib = require('../push');
const { getDatabase } = require('firebase-admin/database');
const db = getDatabase();
const ADMIN = { email: fs.readFileSync(__dirname + '/../index.js', 'utf8').match(/ADMIN_EMAIL = "([^"]+)"/)[1], email_verified: true };
const results = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && (e.stack || e.message) || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const call = (name, uid, data, token) => fn[name].run({ auth: uid ? { uid, token: token || {} } : null, data: data || {}, rawRequest: { headers: {} } });
const H = (uid, op, d) => call('hebahan', uid, Object.assign({ op }, d || {}));
const A = (op, d) => call('adminHebahan', 'A1', Object.assign({ op }, d || {}), ADMIN);
const fails = async (p, code, re) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ${e.code} ≠ ${code}: ${e.message}`); if (re && !re.test(e.message)) throw new Error('mesej: ' + e.message); return e; } throw new Error('sepatutnya gagal'); };
const val = async (p) => (await db.ref(p).once('value')).val();
const TOK = (n) => 'fcmToken_' + n + '_' + 'x'.repeat(140);
const SENT = [];
pushLib._setSender(async (m) => { SENT.push(m); return { responses: m.tokens.map(() => ({ success: true })) }; });

(async () => {
  await db.ref().set(null);
  await db.ref().update({
    'riders/R1': { approved: true, name: 'Rider Satu', wallet: 40 }, 'riders/R2': { approved: true, name: 'Rider Dua', suspended: true }, 'riders/R3': { name: 'Rider Menunggu' },
    'vendors/V1': { approved: true, shop: 'Kedai Satu', wallet: 10 }, 'vendors/V2': { shop: 'Kedai Belum Lulus' },
    'customers/C1': { name: 'Pelanggan Satu' }, 'customers/C2': { name: 'Pelanggan Dua' }, 'customers/CB': { name: 'Disekat', status: 'blocked' },
    'settings/push/vapidKey': 'B' + 'A'.repeat(86), 'settings/features/pushTelefon': { on: true, by: 'ujian', at: Date.now() },
    'push/u/rider/R1/h1': { t: TOK('r1'), at: Date.now() },
  });

  await T('Bukan Admin ditolak (Rider, Customer, tanpa log masuk)', async () => {
    await fails(call('adminHebahan', 'R1', { op: 'count' }), 'permission-denied');
    await fails(call('adminHebahan', 'C1', { op: 'send', aud: 'semua', title: 'Palsu', body: 'Hebahan palsu', confirm: true }), 'permission-denied');
    await fails(call('adminHebahan', null, { op: 'list' }), 'permission-denied');
  });
  await T('Kiraan sasaran sebenar: Rider lulus & tidak digantung, Vendor lulus, Customer tidak disekat', async () => {
    const r = await A('count'); expect(r.counts.rider === 1 && r.counts.vendor === 1 && r.counts.customer === 2 && r.counts.semua === 4, JSON.stringify(r.counts));
  });
  await T('Pengesahan input: tajuk/mesej pendek, penerima salah, pautan luar, tanpa pengesahan → ditolak', async () => {
    await fails(A('send', { aud: 'rider', title: 'ab', body: 'Mesej cukup panjang', confirm: true }), 'invalid-argument', /Tajuk/);
    await fails(A('send', { aud: 'rider', title: 'Tajuk', body: 'abc', confirm: true }), 'invalid-argument', /Mesej/);
    await fails(A('send', { aud: 'admin', title: 'Tajuk', body: 'Mesej panjang', confirm: true }), 'invalid-argument', /penerima/i);
    await fails(A('send', { aud: 'rider', title: 'Tajuk', body: 'Mesej panjang', url: 'https://penipu.example/bayar', confirm: true }), 'invalid-argument', /halaman dalam app/);
    await fails(A('send', { aud: 'rider', title: 'Tajuk', body: 'Mesej panjang' }), 'failed-precondition');
    expect(!(await val('hebahan/msgs')), 'mesej tercipta walaupun ditolak');
  });
  let idR = '', idS = '';
  await T('Hantar kepada Rider + push: sasaran 1, push dihantar ke token Rider sahaja; tiada wang berubah', async () => {
    const r = await A('send', { aud: 'rider', title: 'Cuti Umum', body: 'Operasi seperti biasa.\nTerima kasih.', url: 'rider.html', push: true, confirm: true });
    idR = r.id; expect(r.target === 1 && r.pushed === 1, JSON.stringify(r));
    expect(SENT.length === 1 && SENT[0].tokens[0] === TOK('r1') && /Cuti Umum/.test(SENT[0].data.title), JSON.stringify(SENT));
    expect((await val('riders/R1/wallet')) === 40 && (await val('vendors/V1/wallet')) === 10, 'wallet berubah');
    const logs = Object.values((await val('adminLogs')) || {}); expect(logs.some((l) => l.type === 'hebahan_send' && l.id === idR), 'tiada log audit');
  });
  await T('Peti Rider: nampak hebahan Rider; Rider digantung/menunggu & Vendor/Customer tidak nampak', async () => {
    const a = await H('R1', 'inbox', { as: 'rider' }); expect(a.items.length === 1 && a.items[0].title === 'Cuti Umum' && a.items[0].url === 'rider.html', JSON.stringify(a));
    for (const [u, as] of [['R2', 'rider'], ['R3', 'rider'], ['V1', 'vendor'], ['C1', 'customer'], ['R1', 'vendor']]) {
      const x = await H(u, 'inbox', { as }); expect(x.items.length === 0, u + '/' + as + ' nampak: ' + JSON.stringify(x));
    }
    const g = await H(null, 'inbox', { as: 'rider' }); expect(g.items.length === 0, 'tanpa log masuk nampak');
  });
  await T('Semua: Vendor & Customer nampak; Customer disekat tidak; kiraan Dilihat unik (buka 2 kali = 1)', async () => {
    idS = (await A('send', { aud: 'semua', title: 'Notis Semua', body: 'Untuk semua pengguna', confirm: true })).id;
    expect((await H('V1', 'inbox', { as: 'vendor' })).items.some((i) => i.id === idS), 'vendor');
    expect((await H('C1', 'inbox', { as: 'customer' })).items.some((i) => i.id === idS), 'customer');
    await H('C1', 'inbox', { as: 'customer' });
    expect((await H('CB', 'inbox', { as: 'customer' })).items.length === 0, 'customer disekat nampak');
    expect((await val('hebahan/msgs/' + idS + '/viewN')) === 2, 'viewN=' + (await val('hebahan/msgs/' + idS + '/viewN')));
  });
  await T('Faham (tutup): tidak muncul lagi untuk pengguna itu sahaja; kiraan Ditutup sekali', async () => {
    await H('C1', 'dismiss', { id: idS }); await H('C1', 'dismiss', { id: idS });
    expect(!(await H('C1', 'inbox', { as: 'customer' })).items.some((i) => i.id === idS), 'masih muncul');
    expect((await H('C2', 'inbox', { as: 'customer' })).items.some((i) => i.id === idS), 'hilang untuk pengguna lain');
    expect((await val('hebahan/msgs/' + idS + '/closeN')) === 1, 'closeN');
  });
  await T('Tarik balik: hilang dari semua app; senarai Admin tunjuk statistik sebenar', async () => {
    await A('withdraw', { id: idR });
    expect((await H('R1', 'inbox', { as: 'rider' })).items.every((i) => i.id !== idR), 'masih muncul');
    const l = await A('list'); const m = l.rows.find((x) => x.id === idR);
    expect(m && m.active === false && m.withdrawnAt && m.target === 1 && m.pushed === 1 && m.viewN === 1, JSON.stringify(m));
  });
  await T('Had harian 10 hebahan', async () => {
    for (let i = 0; i < 8; i++) await A('send', { aud: 'vendor', title: 'Hebahan ' + i, body: 'Mesej ujian had', confirm: true });
    await fails(A('send', { aud: 'vendor', title: 'Lebih had', body: 'Mesej ujian had', confirm: true }), 'resource-exhausted');
    expect((await A('count')).sentToday === 10, 'kiraan hari ini');
  });
  await T('Peti maksimum 3 hebahan terkini', async () => {
    const x = await H('V1', 'inbox', { as: 'vendor' }); expect(x.items.length === 3 && x.items[0].title === 'Hebahan 7', JSON.stringify(x.items.map((i) => i.title)));
  });
  await T('Rules LIVE (calon V93): klien tidak boleh baca/tulis hebahan/* terus', async () => {
    const rules = fs.readFileSync(__dirname + '/../../rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8');
    const base = `http://${DBHOST}`;
    const put = await fetch(`${base}/.settings/rules.json?ns=${PROJECT}`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: rules }); expect(put.ok, 'rules dimuat');
    const rd = await fetch(`${base}/hebahan/msgs.json?ns=${PROJECT}`); expect(rd.status === 401 || rd.status === 403, 'baca tanpa auth: ' + rd.status);
    const wr = await fetch(`${base}/hebahan/msgs/x.json?ns=${PROJECT}`, { method: 'PUT', body: JSON.stringify({ title: 'palsu', active: true, aud: 'semua', at: Date.now() }) }); expect(wr.status === 401 || wr.status === 403, 'tulis tanpa auth: ' + wr.status);
  });

  for (const r of results) console.log(r[0] + ' ' + r[1] + (r[2] ? '\n   → ' + r[2] : ''));
  const pass = results.filter((r) => r[0] === 'PASS').length;
  console.log(`\nKEPUTUSAN hebahan: ${pass}/${results.length} ${pass === results.length ? 'LULUS' : 'GAGAL'}`);
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
