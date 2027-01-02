/* Ujian 🔁 Pesanan Berulang & ➕ Tambah Sekali (suis) — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR.
   Push sebenar ke telefon BELUM diuji (stub). Jalankan: firebase emulators:exec --only auth,database --project demo-myriderku "node functions/tests/ulang.test.js" */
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
const atMYT = (dow, h, m) => { const d = new Date(Date.now() + MYT); const base = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + 7 * 86400e3; const cur = new Date(base).getUTCDay(); return base + ((dow - cur + 7) % 7) * 86400e3 + (h * 60 + m) * 60e3 - MYT; };

(async () => {
  await db.ref().set(null);
  await db.ref().update({
    'customers/C1': cust, 'customers/C2': cust,
    'vendors/VNDR01': { approved: true, name: 'Kedai Ujian' },
    'vshops/VNDR01': { name: 'Kedai Ujian', open: true },
    'vmenu/VNDR01': { m1: { n: 'Nasi Kerabu', p: 8, on: true }, m2: { n: 'Teh Ais', p: 2, on: true }, off: { n: 'Lama', p: 3, on: false } },
  });
  const U = (uid, op, d, tok) => call('ulang', uid, Object.assign({ op }, d || {}), tok);
  let rid;
  await T('Berulang: suis MATI → simpan ditolak', async () => {
    await fails(U('C1', 'set', { v: 'VNDR01', items: { m1: 1 }, days: [1], slot: 'tengahari' }), 'failed-precondition', /belum diaktifkan/);
  });
  await T('Berulang: AKTIF → tetamu ditolak; input salah ditolak; simpan (item tidak aktif ditapis)', async () => {
    await flag('pesananBerulang', true);
    await fails(U('C1', 'set', { v: 'VNDR01', items: { m1: 1 }, days: [1], slot: 'tengahari' }, ANON), 'permission-denied');
    await fails(U('C1', 'set', { v: 'VNDR01', items: { m1: 1 }, days: [], slot: 'tengahari' }), 'invalid-argument', /hari/);
    await fails(U('C1', 'set', { v: 'VNDR01', items: { m1: 1 }, days: [1], slot: 'tengah-malam' }), 'invalid-argument', /Slot/);
    await fails(U('C1', 'set', { v: 'VNDR01', items: { off: 2 }, days: [1], slot: 'pagi' }), 'invalid-argument', /item/);
    const r = await U('C1', 'set', { v: 'VNDR01', items: { m1: 2, off: 1, 'x y': 3 }, days: [1, 3, 9], slot: 'tengahari' });
    rid = r.id; const x = await val('repeat/C1/' + rid);
    expect(/^r[a-z0-9]+$/.test(rid) && x.items.m1 === 2 && Object.keys(x.items).length === 1 && JSON.stringify(x.days) === '[1,3]' && !JSON.stringify(x).includes('"p"'), JSON.stringify(x));
    const l = await U('C1', 'list'); expect(l.items.length === 1 && l.items[0].label === 'Isnin, Rabu', JSON.stringify(l));
  });
  await T('Berulang: maksimum 5 seorang', async () => {
    for (let i = 0; i < 4; i++) await U('C1', 'set', { v: 'VNDR01', items: { m2: 1 }, days: [0], slot: 'petang' });
    await fails(U('C1', 'set', { v: 'VNDR01', items: { m2: 1 }, days: [0], slot: 'petang' }), 'resource-exhausted');
    const all = await val('repeat/C1'); for (const k of Object.keys(all)) if (k !== rid) await U('C1', 'remove', { id: k });
    expect(Object.keys(await val('repeat/C1')).length === 1, 'padam');
  });
  const sent = [];
  const featStub = { isOn: async (k) => !!((await val('settings/features/' + k)) || {}).on };
  const UL = require('../ulang')(db, () => {}, () => false, { feat: featStub, push: { toUser: async (u, r, m) => { sent.push([u, m]); return 1; } } });
  await T('Peringatan: hanya pada hari & slot dipilih, sekali sehari, pautan buka troli', async () => {
    let r = await UL.remind(atMYT(1, 7, 41)); expect(r.sent === 0 && r.slot === 'pagi', 'slot salah dihantar ' + JSON.stringify(r));
    r = await UL.remind(atMYT(2, 10, 41)); expect(r.sent === 0, 'hari salah dihantar');
    r = await UL.remind(atMYT(1, 10, 41)); expect(r.sent === 1 && sent[0][0] === 'C1' && /Masa pesan dari Kedai Ujian/.test(sent[0][1].title) && sent[0][1].url === 'customer-shop.html?kedai=VNDR01&ulang=' + rid, JSON.stringify(sent));
    r = await UL.remind(atMYT(1, 11, 30)); expect(r.sent === 0, 'dihantar dua kali sehari');
    r = await UL.remind(atMYT(1, 13, 30)); expect(r.slot === null, 'luar slot');
  });
  await T('Peringatan: kedai tutup → tiada push; dihentikan → tiada push', async () => {
    sent.length = 0; await db.ref('vshops/VNDR01/open').set(false);
    let r = await UL.remind(atMYT(3, 10, 41)); expect(r.sent === 0 && r.skipped === 1, JSON.stringify(r));
    await db.ref('vshops/VNDR01/open').set(true);
    await U('C1', 'toggle', { id: rid, on: false });
    r = await UL.remind(atMYT(3, 10, 41) + 7 * 86400e3); expect(r.sent === 0, 'dihentikan masih dihantar');
    await U('C1', 'toggle', { id: rid, on: true });
  });
  await T('Peringatan: suis MATI → tiada apa-apa dihantar', async () => {
    await flag('pesananBerulang', false); const r = await UL.remind(atMYT(1, 10, 41) + 14 * 86400e3); expect(r.off && r.sent === 0, JSON.stringify(r));
    await flag('pesananBerulang', true);
  });
  await T('Berulang: pengguna lain tidak boleh baca/ubah peringatan orang lain', async () => {
    await fails(U('C2', 'get', { id: rid }), 'not-found');
    await U('C2', 'remove', { id: rid }); expect(!!(await val('repeat/C1/' + rid)), 'dipadam oleh orang lain');
  });
  await T('Tambah Sekali: suis wujud (lalai MATI) & pesanan dengan item tambahan dikira pelayan seperti biasa', async () => {
    const f = await call('featureFlags', 'C1', {}); expect(f.flags && f.flags.tambahSekali === false, JSON.stringify(f.flags));
    await unlock();
    const r = await call('createMarketplaceOrder', 'C1', { vendorUid: 'VNDR01', orderId: 'aoOrder001', delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: 'online', total: 12, items: { i0: { id: 'm1', q: 1 }, i1: { id: 'm2', q: 1 } } } });
    const o = await val('vorders/VNDR01/aoOrder001'); expect(r.ok && o.total === 12 && o.markup === 2, JSON.stringify([o.total, o.markup]));
  });
  await T('Rules: repeat/ tidak dibuka kepada klien', async () => {
    const rules = JSON.parse(require('fs').readFileSync(__dirname + '/../../rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8')).rules;
    expect(!rules.repeat, 'rules membuka repeat');
  });

  await flag('pesananBerulang', false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH PESANAN BERULANG & TAMBAH SEKALI: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
