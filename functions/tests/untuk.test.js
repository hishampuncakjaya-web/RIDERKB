/* Ujian ✨ Untuk Anda + 💛 Kami Rindu Anda — Emulator (demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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

const U = (uid, d, tok) => call('untukAnda', uid, d || { op: 'list' }, tok);
const fresh = () => db.ref('ua/lock').remove();
const T0 = Date.now(), D = 864e5;
const done = (cu, t, items) => ({ status: 'selesai', customerUid: cu, createdAt: t, t: { selesai: t }, items });
(async () => {
  await db.ref().set(null);
  const up = {
    'vendors/VA': { approved: true }, 'vendors/VB': { approved: true }, 'vendors/VC': { approved: true }, 'vendors/VX': { approved: true, suspended: true },
    'vshops/VA': { name: 'Nasi Kerabu Mek', open: true, lat: 6.12, lng: 102.23 }, 'vshops/VB': { name: 'Kek Batik Hana', open: true, lat: 6.13, lng: 102.24 },
    'vshops/VC': { name: 'Kedai Tutup', open: false }, 'vshops/VX': { name: 'Kedai Gantung', open: true },
    'vmenu/VA': { a1: { n: 'Nasi Kerabu', p: 10, on: true, img: ['https://res.cloudinary.com/x/a1.jpg'] }, a2: { n: 'Air Kelapa', p: 3, on: true }, a3: { n: 'Habis', p: 4, st: 0 } },
    'vmenu/VB': { b1: { n: 'Kek Batik', p: 20, on: true, fs: { id: 'fsUji1', p: 15, qty: 5, start: T0 - 1000, end: T0 + 3600e3 } }, b2: { n: 'Brownies', p: 12, pp: 10, on: true } },
    'vmenu/VC': { c1: { n: 'Tutup', p: 5 } }, 'vmenu/VX': { x1: { n: 'Gantung', p: 5 } },
    // C1: pelanggan biasa VA (nasi kerabu) 20 hari lalu → senyap ; C2: aktif semalam ; C3: senyap 200 hari (luar julat)
    'vorders/VA/o1': done('C1', T0 - 20 * D, { i0: { id: 'a1', n: 'Nasi Kerabu', q: 2 } }),
    'vorders/VA/o2': done('C2', T0 - 1 * D, { i0: { id: 'a1', n: 'Nasi Kerabu', q: 3 } }),
    'vorders/VB/o3': done('C3', T0 - 100 * D, { i0: { id: 'b2', n: 'Brownies', q: 1 } }),
    'vorders/VA/o4': { status: 'batal', customerUid: 'C2', createdAt: T0, items: { i0: { id: 'a2', q: 9 } } } };
  await db.ref().update(up);
  await T('Suis MATI: tiada suapan', async () => { expect((await U('C1')).enabled === false, 'enabled'); });
  await flag('untukAnda', true);
  await T('Untuk Anda: item pernah dipesan di atas + sebab; harga pelanggan; kedai tutup/gantung/stok habis dikecualikan', async () => {
    const r = await U('C1', { op: 'list', lat: 6.12, lng: 102.23 }); const it = r.items;
    expect(it[0].id === 'a1' && /pernah pesan/.test(it[0].why.join()) && it[0].price === 11 && it[0].img, JSON.stringify(it[0]));
    const ids = it.map((x) => x.id).join(); expect(!/a3|c1|x1/.test(ids), ids);
    const kb = it.find((x) => x.id === 'b1'); expect(kb.price === 16.5 && kb.was === 22 && /Flash/.test(kb.why[0]), JSON.stringify(kb));
    expect(kb.end > Date.now() && kb.left === 5 && kb.pct === 25, 'flash hidup ' + JSON.stringify(kb));
    const br = it.find((x) => x.id === 'b2'); expect(br.price === 11 && br.was === 13.2, JSON.stringify(br));
    expect(r.personal === true, 'personal');
  });
  await T('Tetamu/pelanggan baharu tetap dapat suapan (laris + promosi), tiada maklumat orang lain', async () => {
    const r = await U(null); expect(r.items.length >= 3 && r.personal === false, JSON.stringify(r)); expect(!JSON.stringify(r).match(/C1|C2|C3/), 'bocor');
  });
  await T('Aktiviti terkini: pesanan 3 jam terakhir tanpa nama/uid; pesanan batal & milik sendiri dikecualikan', async () => {
    await db.ref('vorders/VA/o9').set({ status: 'baru', customerUid: 'C7', createdAt: Date.now() - 60e3, items: { i0: { id: 'a2', n: 'Air Kelapa', q: 1 } } });
    await db.ref('vorders/VA/o8').set({ status: 'batal', customerUid: 'C8', createdAt: Date.now() - 30e3, items: { i0: { id: 'a1', n: 'Nasi Kerabu', q: 1 } } });
    const r = await U(null); expect(r.recent.length === 1 && r.recent[0].n === 'Air Kelapa' && r.recent[0].shop === 'Nasi Kerabu Mek' && !/C7|customerUid/.test(JSON.stringify(r.recent)), JSON.stringify(r.recent));
    const mine = await U('C7'); expect(mine.recent.length === 0, 'sendiri');
  });
  await T('Rules: klien tidak boleh membaca ua/* (profil), rindu/*, raja/*, berita/* (lalai tolak)', async () => {
    const rules = JSON.parse(require('fs').readFileSync(__dirname + '/../../rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8')).rules;
    for (const k of ['ua', 'rindu', 'raja', 'berita']) expect(!rules[k], 'rules membuka ' + k);
    expect(rules['.read'] === false || rules['.read'] === undefined, 'akar boleh dibaca');
  });
  await T('Kami Rindu: MATI → tiada notifikasi', async () => {
    await fresh(); const r = await call('untukAnda', 'A1', { op: 'rinduRun' }, ADMIN); expect(r.off === true && !(await val('social/notif/C1')), JSON.stringify(r));
  });
  await flag('kamiRindu', true);
  await T('Kami Rindu: hanya pelanggan senyap 14–90 hari (C1), kandungan kedai kegemaran sebenar; aktif/terlalu lama tidak', async () => {
    await fresh(); const r = await call('untukAnda', 'A1', { op: 'rinduRun' }, ADMIN); expect(r.sent === 1, JSON.stringify(r));
    const n = Object.values((await val('social/notif/C1')) || {}); expect(n.length === 1 && /Kami rindu anda/.test(n[0].text) && /Nasi Kerabu Mek/.test(n[0].text), JSON.stringify(n));
    expect(!(await val('social/notif/C2')) && !(await val('social/notif/C3')), 'C2/C3 tidak patut');
  });
  await T('Kami Rindu: tidak berulang dalam 30 hari; Flash aktif di kedai kegemaran diutamakan', async () => {
    await fresh(); expect((await call('untukAnda', 'A1', { op: 'rinduRun' }, ADMIN)).sent === 0, 'berulang');
    await db.ref('vorders/VB/o5').set(done('C4', T0 - 30 * D, { i0: { id: 'b1', n: 'Kek Batik', q: 1 } })); await fresh();
    await call('untukAnda', 'A1', { op: 'rinduRun' }, ADMIN);
    const n = Object.values((await val('social/notif/C4')) || {}); expect(n.length === 1 && /Flash Sale di Kek Batik Hana: Kek Batik kini RM16\.50/.test(n[0].text), JSON.stringify(n));
  });
  await T('Operasi Admin ditolak untuk bukan Admin', async () => { await fails(U('C1', { op: 'rinduRun' }), 'permission-denied'); });
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log('\nJUMLAH UNTUK ANDA + KAMI RINDU: ' + pass + '/' + results.length + ' PASS (emulator sahaja — bukan bukti LIVE)');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
