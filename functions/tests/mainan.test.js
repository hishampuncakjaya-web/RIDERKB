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
(async () => {
  const A = 'usrA01', B = 'usrB01', C = 'usrC01';
  await db.ref().update({ ['customers/' + A]: { name: 'Aminah Binti Rahman' }, ['customers/' + B]: { name: 'Badrul' }, ['riders/' + C]: { name: 'Chong Wei', approved: true } });
  const play = async (u, g, skor, cabar) => { const s = await call('mainan', u, { op: 'mula', game: g, cabar }); await db.ref('mainanSesi/' + u + '/' + s.id + '/at').set(Date.now() - 31e3); return call('mainan', u, { op: 'hantar', id: s.id, skor }); };
  await T('suis mati → enabled false', async () => { expect((await call('mainan', A, { op: 'status' })).enabled === false, 'x'); });
  await flag('checkinGame', true);
  await T('tetamu ditolak', async () => { await fails(call('mainan', 'anon01', { op: 'checkin' }, ANON), 'failed-precondition'); });
  await T('check-in sekali sehari + streak', async () => { const r = await call('mainan', A, { op: 'checkin' }); expect(r.baru && r.streak === 1, JSON.stringify(r)); const r2 = await call('mainan', A, { op: 'checkin' }); expect(!r2.baru && r2.streak === 1, 'ulang'); });
  await T('streak bersambung dari semalam', async () => { const y = new Date(Date.now() + 8 * 3600e3 - 864e5).toISOString().slice(0, 10); await db.ref('mainanCI/' + B).set({ last: y, streak: 6, best: 6, total: 6 }); const r = await call('mainan', B, { op: 'checkin' }); expect(r.streak === 7 && r.lencanaBaru === 7, JSON.stringify(r)); });
  await T('hantar terlalu awal ditolak', async () => { const s = await call('mainan', A, { op: 'mula', game: 'tap' }); await fails(call('mainan', A, { op: 'hantar', id: s.id, skor: 10 }), 'failed-precondition'); });
  await T('skor melebihi had ditolak', async () => { await fails(play(A, 'tap', 5000), 'invalid-argument'); });
  await T('token sekali guna', async () => { const s = await call('mainan', A, { op: 'mula', game: 'tap' }); await db.ref('mainanSesi/' + A + '/' + s.id + '/at').set(Date.now() - 31e3); await call('mainan', A, { op: 'hantar', id: s.id, skor: 100 }); await fails(call('mainan', A, { op: 'hantar', id: s.id, skor: 200 }), 'failed-precondition'); });
  await T('skor sah + rekod + jumlah minggu', async () => { await play(A, 'laju', 300); const r = await play(A, 'laju', 200); expect(!r.rekod, 'bukan rekod'); const st = await call('mainan', A, { op: 'status' }); expect(st.mingguIni === 400 && st.games.find((g) => g.k === 'laju').best === 300, JSON.stringify(st.games) + st.mingguIni); });
  await T('geng: buat, masuk, liga geng', async () => { const g = await call('mainan', A, { op: 'gengBuat', nama: 'Geng Taman' }); await call('mainan', B, { op: 'gengMasuk', kod: g.kod }); await play(B, 'teka', 500); await play(A, 'teka', 100);
    const l = await call('mainan', C, { op: 'liga', jenis: 'geng' }); expect(l.top[0].n === 'Geng Taman' && l.top[0].ahli === 2 && l.top[0].t === 1000, JSON.stringify(l.top)); });
  await T('liga individu: nama ringkas, kedudukan', async () => { await play(C, 'tap', 50); const l = await call('mainan', C, { op: 'liga' }); expect(l.top[0].n === 'Badrul' || l.top[0].n === 'Aminah R.', JSON.stringify(l.top)); expect(l.top.some((r) => r.n === 'Aminah R.') && l.saya && l.saya.rank === 3, JSON.stringify(l)); });
  await T('liga peranan', async () => { const l = await call('mainan', A, { op: 'liga', jenis: 'peranan' }); expect(l.top.length === 2 && l.top.some((r) => r.n === '🛵 Rider'), JSON.stringify(l.top)); });
  await T('cabar kawan: buat, lihat (tetamu), kalahkan', async () => { const c = await call('mainan', B, { op: 'cabar', game: 'teka' }); expect(c.skor === 500, 'skor'); const v = await call('mainan', 'anon01', { op: 'lihatCabar', kod: c.kod }, ANON); expect(v.oleh === 'Badrul' && v.skor === 500, JSON.stringify(v));
    const r = await play(C, 'teka', 600, c.kod); expect(r.cabar && r.cabar.menang === true, JSON.stringify(r)); const v2 = await call('mainan', A, { op: 'lihatCabar', kod: c.kod }); expect(v2.main === 1 && v2.kalah === 1, 'kira'); });
  await T('had 15 permainan sehari', async () => { const t = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10); await db.ref('mainanHari/' + t + '/' + C).set(15); await fails(call('mainan', C, { op: 'mula', game: 'tap' }), 'resource-exhausted'); });
  await T('keluar geng', async () => { await call('mainan', B, { op: 'gengKeluar' }); expect(!(await val('mainanAhli/' + B)), 'x'); const st = await call('mainan', B, { op: 'status' }); expect(st.geng === null, 'geng'); });
  results.forEach((r) => console.log(r.join(' :: '))); const f = results.filter((r) => r[0] !== 'PASS').length; console.log(f ? f + ' FAIL' : 'SEMUA ' + results.length + ' PASS'); process.exit(f ? 1 : 0);
})();
