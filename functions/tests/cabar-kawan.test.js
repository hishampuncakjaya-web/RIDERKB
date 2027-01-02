/* Ujian ⚔️ Cabar Kawan (tetamu, simpan skor, Geng Cabar, pratonton) — Emulator (demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const lewat = async (uid) => { const s = await val('mainanSesi/' + uid); const id = Object.keys(s)[0]; await db.ref('mainanSesi/' + uid + '/' + id + '/at').set(Date.now() - 31e3); return id; };
(async () => {
  const A = 'usrA01', B = 'usrB01', G = 'tamu01', E = 'usrE01';
  await db.ref().update({ ['customers/' + A]: { name: 'Aminah Rahman' }, ['customers/' + B]: { name: 'Badrul' }, ['customers/' + E]: { name: 'Lama' } });
  await flag('checkinGame', true);
  let kod;
  await T('A main & buat cabaran', async () => { const m = await call('mainan', A, { op: 'mula', game: 'tap' }); await lewat(A); await call('mainan', A, { op: 'hantar', id: m.id, skor: 100 }); kod = (await call('mainan', A, { op: 'cabar', game: 'tap' })).kod; expect(/^[A-Z0-9]{6}$/.test(kod), kod); });
  await T('tetamu tanpa cabaran → ditolak', async () => { await fails(call('mainan', G, { op: 'mula', game: 'tap' }, ANON), 'failed-precondition'); });
  await T('tetamu dengan cabaran game lain → ditolak', async () => { await fails(call('mainan', G, { op: 'mula', game: 'laju', cabar: kod }, ANON), 'failed-precondition'); });
  let tok;
  await T('tetamu main melalui cabaran → menang, skor TIDAK masuk liga, dapat token simpan', async () => {
    const m = await call('mainan', G, { op: 'mula', game: 'tap', cabar: kod }, ANON); expect(m.tetamu === true && m.baki === 4, JSON.stringify(m)); await lewat(G);
    const r = await call('mainan', G, { op: 'hantar', id: m.id, skor: 150 }, ANON); tok = r.simpan;
    expect(r.tetamu && r.cabar.menang && /^[a-f0-9]{32}$/.test(tok), JSON.stringify(r)); expect((await val('mainanBest/' + G)) === null, 'best tetamu'); });
  await T('tetamu: operasi lain (checkin, cabar, tuntut) masih ditolak', async () => { await fails(call('mainan', G, { op: 'checkin' }, ANON), 'failed-precondition'); await fails(call('mainan', G, { op: 'simpanTetamu', tok }, ANON), 'failed-precondition'); });
  await T('tetamu: had 5 main sehari', async () => { for (let i = 0; i < 4; i++) await call('mainan', G, { op: 'mula', game: 'tap', cabar: kod }, ANON); await fails(call('mainan', G, { op: 'mula', game: 'tap', cabar: kod }, ANON), 'resource-exhausted'); });
  await T('B daftar → simpan skor tetamu ke liga + Geng Cabar kedua-dua pihak', async () => {
    const r = await call('mainan', B, { op: 'simpanTetamu', tok }); expect(r.skor === 150 && r.gengCabar && r.oleh === 'Aminah R.', JSON.stringify(r));
    expect((await val('mainanBest/' + B + '/tap')) === 150, 'best'); expect((await call('mainan', A, { op: 'status' })).gc === 1 && (await call('mainan', B, { op: 'status' })).gc === 1, 'gc'); });
  await T('token sekali guna', async () => { await fails(call('mainan', B, { op: 'simpanTetamu', tok }), 'not-found'); });
  await T('pemain lama TIDAK dapat Geng Cabar (elak tipu)', async () => {
    await call('mainan', E, { op: 'checkin' }); const m = await call('mainan', 'tamu02', { op: 'mula', game: 'tap', cabar: kod }, ANON); await lewat('tamu02');
    const t2 = (await call('mainan', 'tamu02', { op: 'hantar', id: m.id, skor: 20 }, ANON)).simpan; const r = await call('mainan', E, { op: 'simpanTetamu', tok: t2 }); expect(r.ok && !r.gengCabar, JSON.stringify(r)); expect((await call('mainan', A, { op: 'status' })).gc === 1, 'gc kekal'); });
  await T('pencabar sendiri tidak boleh dapat Geng Cabar', async () => {
    const m = await call('mainan', 'tamu03', { op: 'mula', game: 'tap', cabar: kod }, ANON); await lewat('tamu03'); const t3 = (await call('mainan', 'tamu03', { op: 'hantar', id: m.id, skor: 10 }, ANON)).simpan;
    const r = await call('mainan', A, { op: 'simpanTetamu', tok: t3 }); expect(!r.gengCabar, 'self'); });
  await T('lihatCabar kira tetamu yang cuba', async () => { const c = await call('mainan', B, { op: 'lihatCabar', kod }); expect(c.main >= 3 && c.kalah >= 1, JSON.stringify(c)); });
  const page = async (ua, k) => { const out = {}; await fn.cabarPage({ query: { k }, headers: { 'user-agent': ua } }, { set() { return this; }, status(c) { out.code = c; return this; }, send(b) { out.body = b; return this; }, redirect(c, u) { out.code = c; out.loc = u; return this; } }); return out; };
  await T('pratonton: bot nampak "Aminah R. mencabar anda"', async () => { const r = await page('WhatsApp/2.23', kod); expect(r.code === 200 && r.body.includes('Aminah R. mencabar anda: 100 mata') && r.body.includes('main.html?c=' + kod), r.body.slice(0, 300)); });
  await T('pratonton: manusia terus ke game', async () => { const r = await page('Mozilla/5.0 (Linux; Android 14)', kod); expect(r.code === 302 && /main\.html\?c=/.test(r.loc), JSON.stringify(r)); });
  await T('pratonton: kod palsu → kad umum, tiada ralat', async () => { const r = await page('facebookexternalhit/1.1', '<script>'); expect(r.code === 200 && !r.body.includes('<script>') && r.body.includes('Main &amp; Menang') && !/<script/i.test(r.body), 'x'); });
  results.forEach((r) => console.log(r.join(' :: '))); const f = results.filter((r) => r[0] !== 'PASS').length; console.log(f ? f + ' FAIL' : 'SEMUA ' + results.length + ' PASS'); process.exit(f ? 1 : 0);
})();
