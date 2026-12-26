/* Ujian 🏅 Super Gerai & 📋 Menu Harian Taman — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. Push = stub.
   Jalankan: firebase emulators:exec --only auth,database --project demo-myriderku "node functions/tests/gerai.test.js" */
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
  const orders = (n, st, star) => { const o = {}; for (let i = 0; i < n; i++) o['o' + st + i] = { status: st, createdAt: now - (i + 1) * 3600e3, rating: star ? { stars: star } : null }; return o; };
  const old = { oOld: { status: 'ditolak', createdAt: now - 40 * 86400e3 } };   // luar 30 hari: diabaikan
  await db.ref().update({
    'customers/C1': cust,
    'vendors/VNDR01': { approved: true }, 'vendors/VNDR02': { approved: true }, 'vendors/VNDR03': { approved: true }, 'vendors/VNDR04': { approved: true },
    'vshops/VNDR01': { name: 'Gerai Cemerlang', cat: 'Makanan', addr: 'Jalan Kota Bharu', open: true, rating: { avg: 4.9, count: 16 } },
    'vshops/VNDR02': { name: 'Gerai Selalu Tolak', cat: 'Makanan', addr: 'Jalan Kota Bharu', open: true },
    'vshops/VNDR03': { name: 'Gerai Digantung', cat: 'Makanan', addr: 'Jalan Kota Bharu', open: true, suspended: true },
    'vshops/VNDR04': { name: 'Gerai Tutup', cat: 'Makanan', addr: 'Jalan Kota Bharu', open: false },
    'vmenu/VNDR01': { a: { n: 'Nasi Kerabu', p: 8, on: true }, b: { n: 'Teh Ais', p: 2, on: true }, c: { n: 'Kuih', p: 1, on: true, st: 0 }, d: { n: 'Lama', p: 1, on: false }, e: { n: 'Laksa', p: 6, on: true, fs: { id: 'FS0001', p: 4, qty: 10, start: now - 1000, end: now + 3600e3 } }, f: { n: 'Set Besar', p: 30, on: true } },
    'vmenu/VNDR02': { a: { n: 'Roti', p: 3, on: true } },
    'vmenu/VNDR04': { a: { n: 'Mee', p: 5, on: true } },
    'vorders/VNDR01': Object.assign(orders(16, 'selesai', 5), old),
    'vorders/VNDR02': Object.assign(orders(16, 'selesai', 5), orders(3, 'ditolak')),
    'vorders/VNDR03': orders(20, 'selesai', 5),
    'superGerai/VNDR02': { since: now - 50 * 86400e3, at: now - 86400e3 },
  });
  const G = (uid, op, d) => call('gerai', uid, Object.assign({ op }, d || {}));
  const sent = [];
  const featStub = { isOn: async (k) => !!((await val('settings/features/' + k)) || {}).on };
  const kaw = require('../kawasan')(db, {});
  const GM = require('../gerai')(db, () => {}, () => false, { feat: featStub, kawasan: kaw, push: { toUser: async (u, r, m) => { sent.push([u, m]); return 1; } } });
  await T('Suis MATI: tiada lencana, kiraan tidak berjalan, Menu Harian ditolak', async () => {
    const r = await G(null, 'superList'); expect(!r.on && !Object.keys(r.list).length, JSON.stringify(r));
    expect((await GM.recompute(now)).off, 'kiraan berjalan walaupun MATI');
    await fails(G(null, 'menuHarian'), 'failed-precondition');
    expect((await G('VNDR01', 'mine')).on === false, 'mine');
  });
  await T('Super Gerai: syarat sebenar 30 hari (lulus / kadar tolak tinggi / digantung) + push sekali', async () => {
    await flag('superGerai', true);
    const r = await GM.recompute(now);
    const sg = await val('superGerai') || {};
    expect(sg.VNDR01 && !sg.VNDR02 && !sg.VNDR03 && r.gained === 1 && r.lost === 1, JSON.stringify([r, Object.keys(sg)]));
    expect(sent.length === 1 && sent[0][0] === 'VNDR01' && /SUPER GERAI/.test(sent[0][1].title), JSON.stringify(sent));
    await GM.recompute(now + 86400e3 - 7200e3); expect(sent.length === 1, 'push berulang');
    expect((await val('superGerai/VNDR01')).since === now, 'since berubah');
  });
  await T('Vendor nampak kemajuan syarat (tiada data wang); pelanggan tidak boleh guna "mine"', async () => {
    const m = await G('VNDR02', 'mine');
    const rej = m.checks.find((x) => x.k === 'rej');
    expect(m.on && !m.super && !m.meets && !rej.ok && rej.v === '15.8%' && !JSON.stringify(m).match(/komisen|markup|RM/), JSON.stringify(m));
    const m1 = await G('VNDR01', 'mine'); expect(m1.super && m1.meets, JSON.stringify(m1));
    await fails(G('C1', 'mine'), 'permission-denied');
  });
  await T('superList awam: hanya kedai layak', async () => {
    const r = await G(null, 'superList'); expect(r.on && JSON.stringify(r.list) === '{"VNDR01":1}', JSON.stringify(r));
  });
  await T('Admin sahaja boleh kira semula', async () => {
    await fails(G('C1', 'recompute'), 'permission-denied');
    const r = await call('gerai', 'A1', { op: 'recompute' }, ADMIN); expect(r.on === 1, JSON.stringify(r));
  });
  await T('Menu Harian: senarai kawasan (kedai buka sahaja)', async () => {
    await flag('menuHarian', true);
    const r = await G(null, 'menuHarian'); const kb = r.areas.find((a) => a.k === 'kota-bharu');
    expect(kb && kb.open === 2 && r.areas.length === 1, JSON.stringify(r));
  });
  await T('Menu Harian: kedai buka, Super dahulu, 3 item tersedia (Flash dahulu), harga pelanggan sebenar', async () => {
    const r = await G(null, 'menuHarian', { a: 'kota-bharu' });
    expect(r.area.n === 'Kota Bharu' && r.shops.length === 2 && r.shops[0].v === 'VNDR01' && r.shops[0].super && !r.shops[1].super, JSON.stringify(r.shops.map((s) => s.v)));
    const it = r.shops[0].items;
    expect(it.length === 3 && it[0].n === 'Laksa' && it[0].fs && it[0].cp === 5 && it[0].was === 7 && it[1].n === 'Teh Ais' && it[1].cp === 3 && it[2].n === 'Nasi Kerabu' && it[2].cp === 9, JSON.stringify(it));
    expect(!JSON.stringify(r).match(/Kuih|Lama|Gerai Tutup|Digantung|markup|komisen/), 'item/kedai tidak layak bocor');
  });
  await T('Menu Harian: kawasan tidak sah ditolak', async () => {
    await fails(G(null, 'menuHarian', { a: 'tiada-kawasan' }), 'not-found');
    await fails(G(null, 'menuHarian', { a: '../x' }), 'not-found');
  });
  await T('Rules: superGerai/ tidak dibuka kepada klien', async () => {
    const rules = JSON.parse(require('fs').readFileSync(__dirname + '/../../rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8')).rules;
    expect(!rules.superGerai, 'rules membuka superGerai');
  });
  for (const k of ['superGerai', 'menuHarian']) await flag(k, false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH SUPER GERAI & MENU HARIAN: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
