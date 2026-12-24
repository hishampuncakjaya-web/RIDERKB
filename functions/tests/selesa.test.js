/* Ujian ⏸️ Rehat · ❤️ Kegemaran · 🛡️ Kongsi Syif — Emulator (demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
  const V = 'venR01', C = 'cusR01', R = 'ridR01', now = Date.now();
  await db.ref().update({ ['vendors/' + V]: { approved: true }, ['vshops/' + V]: { name: 'Kedai R', open: true }, ['vmenu/' + V + '/itm001']: { n: 'Nasi Ayam', p: 8 }, ['customers/' + C]: { name: 'Cik A' }, ['riders/' + R]: { name: 'Ahmad Bin Ali', approved: true, online: true, t: now, lat: 1.55551234, lng: 103.71239876 } });
  // ⏸️ Rehat
  await T('rehat: suis mati → enabled false', async () => { expect((await call('rehatKedai', V, { op: 'status' })).enabled === false, 'x'); });
  await flag('rehatKedai', true);
  await T('rehat: bukan vendor ditolak', async () => { await fails(call('rehatKedai', C, { op: 'mula', min: 15 }), 'permission-denied'); });
  await T('rehat: minit tidak sah ditolak', async () => { await fails(call('rehatKedai', V, { op: 'mula', min: 45 }), 'invalid-argument'); });
  await T('rehat 15 min → openNow tutup (why rehat), buka semula automatik selepas tamat', async () => {
    const r = await call('rehatKedai', V, { op: 'mula', min: 15 }); expect(r.hingga > now + 14 * 60e3, 'hingga');
    const W = require('../waktu'), sh = await val('vshops/' + V);
    const w = W.openNow(sh, Date.now()); expect(!w.ok && w.why === 'rehat', JSON.stringify(w)); expect(W.openNow(sh, r.hingga + 1000).ok, 'buka semula'); });
  await T('rehat: nilai luar had (>61 min, dipalsukan) diabaikan', async () => { const W = require('../waktu'); expect(W.openNow({ open: true, rehat: Date.now() + 5 * 3600e3 }, Date.now()).ok, 'abaikan'); });
  await T('rehat: tamat awal + had 4 kali sehari', async () => { await call('rehatKedai', V, { op: 'tamat' }); expect((await val('vshops/' + V + '/rehat')) === null, 'kosong');
    for (let i = 0; i < 3; i++) await call('rehatKedai', V, { op: 'mula', min: 15 }); await fails(call('rehatKedai', V, { op: 'mula', min: 15 }), 'resource-exhausted'); expect((await call('rehatKedai', V, { op: 'status' })).baki === 0, 'baki'); });
  // ❤️ Kegemaran
  await flag('menuKegemaran', true);
  await T('kegemaran: tetamu ditolak', async () => { await fails(call('kegemaran', 'anon01', { op: 'tukar', v: V, item: 'itm001' }, ANON), 'failed-precondition'); });
  await T('kegemaran: item tiada ditolak', async () => { await fails(call('kegemaran', C, { op: 'tukar', v: V, item: 'tiada01' }), 'not-found'); });
  await T('kegemaran: tukar on → senarai → indeks peminat', async () => { expect((await call('kegemaran', C, { op: 'tukar', v: V, item: 'itm001' })).suka === true, 'on');
    const r = await call('kegemaran', C, { op: 'senarai' }); expect(r.list.length === 1 && r.list[0].n === 'Nasi Ayam' && r.list[0].kedai === 'Kedai R' && r.list[0].buka === false, JSON.stringify(r.list)); expect((await val('favIdx/' + V + '_itm001/' + C)) === 1, 'idx'); });
  await T('kegemaran: notifikasi Flash Sale kepada peminat (langkau pengikut)', async () => {
    const sent = []; const sel = require('../selesa')(db, () => 'x', { feat: { isOn: async () => true }, push: { toUser: async (u, r, m) => { sent.push([u, m.title]); } } });
    await db.ref('favIdx/' + V + '_itm001/cusR02').set(1);
    const n = await sel.flashFav(V, 'itm001', { title: 'F', body: 'b' }, { cusR02: 1 }); expect(n === 1 && sent.length === 1 && sent[0][0] === C, JSON.stringify(sent)); });
  await T('kegemaran: tukar off → indeks dibuang', async () => { expect((await call('kegemaran', C, { op: 'tukar', v: V, item: 'itm001' })).suka === false, 'off'); expect((await val('favIdx/' + V + '_itm001/' + C)) === null, 'idx'); });
  // 🛡️ Kongsi Syif
  await flag('kongsiSyif', true);
  await T('syif: bukan rider ditolak', async () => { await fails(call('kongsiSyif', C, { op: 'buka' }), 'permission-denied'); });
  let tok;
  await T('syif: buka → pautan, sama bila dibuka semula', async () => { const r = await call('kongsiSyif', R, { op: 'buka' }); tok = r.t; expect(/^[a-f0-9]{32}$/.test(tok), tok); expect((await call('kongsiSyif', R, { op: 'buka' })).t === tok, 'sama'); });
  await T('syif: keluarga lihat tanpa log masuk — nama pertama, lokasi dibundarkan, tiada butiran pesanan', async () => {
    await db.ref('orders/ordR001').set({ riderUid: R, status: 'diambil', customerUid: C, address: 'Rumah Pelanggan' });
    const r = await call('kongsiSyif', null, { op: 'lihat', t: tok }); expect(r.nama === 'Ahmad' && r.st === 'hantar' && r.lok[0] === 1.5555, JSON.stringify(r)); expect(!JSON.stringify(r).includes('Rumah') && !JSON.stringify(r).includes(C), 'bocor'); });
  await T('syif: offline → tiada lokasi', async () => { await db.ref('riders/' + R + '/online').set(false); const r = await call('kongsiSyif', null, { op: 'lihat', t: tok }); expect(r.st === 'offline' && r.lok === null, JSON.stringify(r)); });
  await T('syif: token salah ditolak', async () => { await fails(call('kongsiSyif', null, { op: 'lihat', t: 'a'.repeat(32) }), 'not-found'); });
  await T('syif: offline > 30 min → pautan tamat sendiri', async () => { await db.ref().update({ ['riders/' + R + '/t']: Date.now() - 40 * 60e3, ['syif/' + tok + '/at']: Date.now() - 2 * 3600e3 });
    await fails(call('kongsiSyif', null, { op: 'lihat', t: tok }), 'not-found'); expect((await val('syif/' + tok)) === null, 'padam'); });
  await T('syif: tutup oleh rider', async () => { await db.ref('riders/' + R).update({ online: true, t: Date.now() }); const t2 = (await call('kongsiSyif', R, { op: 'buka' })).t; await call('kongsiSyif', R, { op: 'tutup' }); await fails(call('kongsiSyif', null, { op: 'lihat', t: t2 }), 'not-found'); });
  results.forEach((r) => console.log(r.join(' :: '))); const f = results.filter((r) => r[0] !== 'PASS').length; console.log(f ? f + ' FAIL' : 'SEMUA ' + results.length + ' PASS'); process.exit(f ? 1 : 0);
})();
