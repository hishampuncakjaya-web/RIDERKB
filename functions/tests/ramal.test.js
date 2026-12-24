/* Ujian 📈 Ramalan Sibuk · 🗓️ Pelan Makan — Emulator (demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
  const R = 'ridP01', V = 'venP01', V2 = 'venP02', C = 'cusP01', now = Date.now(), MYT = 8 * 3600e3, DAY = 864e5;
  await db.ref().update({ ['riders/' + R]: { name: 'Rider', approved: true, online: true, t: now, lat: 6.4400, lng: 100.2000 }, ['riders/ridP02']: { approved: true, online: true, t: now, lat: 6.4401, lng: 100.2001 },
    ['vendors/' + V]: { approved: true }, ['vendors/' + V2]: { approved: true }, ['vshops/' + V]: { name: 'Kedai Panas', lat: 6.4402, lng: 100.2003, open: true }, ['vshops/' + V2]: { name: 'Kedai Sunyi', lat: 6.5000, lng: 100.3000 },
    ['customers/' + C]: { name: 'Pelanggan' }, ['vmenu/' + V + '/itm001']: { n: 'Nasi Ayam', p: 8 } });
  // 📈 Ramalan
  await T('ramalan: suis mati', async () => { expect((await call('ramalanSibuk', V)).enabled === false, 'x'); });
  await flag('ramalanSibuk', true);
  await T('ramalan: bukan vendor ditolak', async () => { await fails(call('ramalanSibuk', C), 'permission-denied'); });
  await T('ramalan: data kurang → belum cukup (tiada anggaran rekaan)', async () => { await db.ref('vorders/' + V + '/vo0001').set({ createdAt: now - DAY, status: 'selesai', items: [{ n: 'Nasi Ayam', q: 1 }] }); const r = await call('ramalanSibuk', V); expect(r.cukup === false && r.jumlah === 1, JSON.stringify(r)); });
  await T('ramalan: purata hari sama, jam puncak, item terlaris, % berbanding purata', async () => {
    const esok = new Date(now + MYT + DAY).getUTCDay(), up = {}; let n = 0;
    for (let w = 1; w <= 4; w++) for (let dd = 0; dd < 7; dd++) {
      const base = now - (w * 7 - dd) * DAY; const dow = new Date(base + MYT).getUTCDay();
      const day0 = Math.floor((base + MYT) / DAY) * DAY - MYT; const cnt = dow === esok ? 6 : 2;
      for (let k = 0; k < cnt; k++) up['vorders/' + V + '/x' + (n++) + 'aa'] = { createdAt: day0 + (12 + (k % 2)) * 3600e3 + k * 60e3, status: 'selesai', items: [{ n: dow === esok ? 'Nasi Ayam' : 'Teh', q: 1 }] };
    }
    await db.ref('vorders/' + V).remove(); await db.ref().update(up);
    const r = await call('ramalanSibuk', V); expect(r.cukup && r.esok && r.purata === 6 && r.pct > 50 && r.item[0].n === 'Nasi Ayam' && r.puncak.every((p) => p.jam === 12 || p.jam === 13), JSON.stringify(r)); });
  // 🗓️ Pelan
  await flag('pelanMakan', true);
  await T('pelan: tetamu ditolak', async () => { await fails(call('pelanMakan', 'anonP1', { op: 'lihat' }, ANON), 'failed-precondition'); });
  await T('pelan: hari/slot/menu tidak sah ditolak', async () => { await fails(call('pelanMakan', C, { op: 'set', hari: 9, slot: 'pagi', v: V, item: 'itm001' }), 'invalid-argument'); await fails(call('pelanMakan', C, { op: 'set', hari: 1, slot: 'pagi', v: V, item: 'tiada99' }), 'not-found'); });
  const hariIni = new Date(now + MYT).getUTCDay();
  await T('pelan: set + lihat + ingat', async () => { await call('pelanMakan', C, { op: 'set', hari: hariIni, slot: 'tghari', v: V, item: 'itm001' }); await call('pelanMakan', C, { op: 'ingat', on: true });
    const r = await call('pelanMakan', C, { op: 'lihat' }); expect(r.pelan[hariIni].tghari.n === 'Nasi Ayam' && r.pelan[hariIni].tghari.kedai === 'Kedai Panas' && r.ingat, JSON.stringify(r)); });
  await T('pelan: peringatan hanya notifikasi, ikut slot terdekat; tiada pesanan dibuat', async () => {
    const sent = []; const rm = require('../ramal')(db, () => 'x', { feat: { isOn: async () => true }, push: { toUser: async (u, r, m) => { sent.push([u, m.title, m.url]); } } });
    const d0 = Math.floor((now + MYT) / DAY) * DAY - MYT; const nOrd = Object.keys((await val('orders')) || {}).length;
    expect((await rm.pelanRemind(d0 + 11.5 * 3600e3)) === 1 && sent[0][0] === C && /Nasi Ayam/.test(sent[0][1]) && /kedai=venP01/.test(sent[0][2]), JSON.stringify(sent));
    expect((await rm.pelanRemind(d0 + 7.5 * 3600e3)) === 0, 'slot pagi kosong'); expect((await rm.pelanRemind(d0 + 3 * 3600e3)) === 0, 'luar slot');
    expect(Object.keys((await val('orders')) || {}).length === nOrd, 'pesanan auto'); });
  await T('pelan: buang', async () => { await call('pelanMakan', C, { op: 'buang', hari: hariIni, slot: 'tghari' }); expect(!(await call('pelanMakan', C, { op: 'lihat' })).pelan[hariIni], 'x'); });
  results.forEach((r) => console.log(r.join(' :: '))); const f = results.filter((r) => r[0] !== 'PASS').length; console.log(f ? f + ' FAIL' : 'SEMUA ' + results.length + ' PASS'); process.exit(f ? 1 : 0);
})();
