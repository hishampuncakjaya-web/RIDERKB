/* Ujian SAMBUTAN & SEMANGAT (semangat.js) — Firebase Emulator (projek demo-*, TIADA produksi; push & WhatsApp distub). */
'use strict';
const PROJECT = 'demo-myriderku', DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000'; process.env.FIREBASE_DATABASE_EMULATOR_HOST = DBHOST;
const admin = require('firebase-admin'); admin.initializeApp({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` }); const db = admin.database();
const results = []; const expect = (c, m) => { if (!c) throw new Error(m || 'gagal'); };
const T = async (n, f) => { try { await f(); results.push(['PASS', n]); } catch (e) { results.push(['FAIL', n, e.message]); } };
const fails = async (p, code) => { try { await p; } catch (e) { if (String(e.code || e.message).includes(code)) return; throw e; } throw new Error('sepatutnya gagal'); };
const H = 864e5, T0 = Date.parse('2027-03-10T03:17:00Z'); let now = T0, FLAG = false; const PUSH = [], WA = [], LAHIR = {};
const M = require('../semangat.js')(db, (q) => q.auth.uid, { feat: { isOn: async (k) => k === 'waBot' || (k === 'sambutanSemangat' && FLAG) }, isAdmin: (q) => q.auth.uid === 'ADM', now: () => now, accountCreated: async (u) => LAHIR[u] || T0, push: { toUser: async (u, r, m) => PUSH.push([u, r[0], m.title, m.url]) } });
M.setWa({ jikaBuka: async (no, t) => WA.push([no, t]) });
const call = (uid, op, d, prov) => M.api({ auth: { uid, token: { firebase: { sign_in_provider: prov || 'password' } } }, data: Object.assign({ op }, d) });
const val = async (p) => (await db.ref(p).once('value')).val();
(async () => {
  await db.ref().set(null);
  await db.ref().update({ 'customers/C1': { name: 'C' }, 'customers/C2': { name: 'Lama' }, 'customers/C3': { name: 'X' }, 'riders/R1': { reg: T0 }, 'vendors/V1': { reg: T0, shop: 'K' }, 'vendors/VL': { reg: T0 - 200 * H, approved: true }, 'riders/RS': { reg: T0, approved: false } });
  LAHIR.C2 = T0 - 30 * H; LAHIR.R1 = T0 - 400 * H;
  await T('Suis MATI: tiada kad, tiada data, tiada notis', async () => { expect((await call('C1', 'mula')).enabled === false && (await M.daily()).off && !(await val('semangat')) && (await M.balasWa('60111', 'ABCDEFGH')) === null); });
  FLAG = true;
  await T('Pelanggan baharu: kad sekali sahaja, kod WhatsApp, kemudian senyap', async () => {
    const k = (await call('C1', 'mula', { role: 'customer' })).kad; expect(k.k === 'd0' && /^SEMANGAT [A-Z2-9]{8}$/.test(k.wa) && k.url === 'customer-shop.html', JSON.stringify(k));
    await call('C1', 'lihat', { role: 'customer', k: 'd0' }); expect(!(await call('C1', 'mula')).kad); });
  await T('Pengguna lama, tetamu, dan akaun digantung tidak dihantar apa-apa', async () => {
    expect(!(await call('C2', 'mula')).kad && !(await call('TT', 'mula', {}, 'anonymous')).kad && !(await call('RS', 'mula', { role: 'rider' })).kad && !(await call('C1', 'mula', { role: 'vendor' })).kad);
    expect(!(await val('semangat/u/C2')) && !(await val('semangat/u/TT')) && !(await val('semangat/u/RS')) && !(await val('semangat/u/C1/vendor'))); });
  await T('Akaun lama yang baru mendaftar Rider dianggap Rider baharu; CTA ke pengesahan', async () => { const k = (await call('R1', 'mula', { role: 'rider' })).kad; expect(k.url === 'pengesahan.html', JSON.stringify(k)); await call('R1', 'lihat', { role: 'rider' }); });
  await T('Pautan WhatsApp kembali ke alamat app yang pengguna guna; alamat asing ditolak', async () => {
    const org = (o) => M.api({ auth: { uid: 'C1', token: { firebase: { sign_in_provider: 'password' } } }, data: { op: 'mula' }, rawRequest: { headers: { origin: o } } }), kod = await val('semangat/u/C1/customer/kod');
    await org('https://jahat.my'); expect(/web\.app/.test(await M.balasWa('60123456789', kod, 's1'))); await org('https://myriderku.com'); expect(/👉 https:\/\/myriderku\.com\/customer-shop/.test(await M.balasWa('60123456789', kod, 's1')) && (await val('wa/asal/s1')) === 'https://myriderku.com'); await db.ref('wa').remove(); });
  await T('WhatsApp: kod menyambung nombor sendiri; kod palsu tidak menyambung apa-apa', async () => {
    const kod = await val('semangat/u/C1/customer/kod'), j = await M.balasWa('60123456789', kod); expect(/👉 https/.test(j) && (await val('semangat/u/C1/customer/wa')) === '60123456789');
    const s = JSON.stringify(await val('semangat')); expect(/👉/.test(await M.balasWa('60199999999', 'ZZZZZZZZ')) && JSON.stringify(await val('semangat')) === s); });
  await T('Lulus: Admin sahaja, sekali sahaja, kedai lama tidak dimaklumkan', async () => {
    await call('V1', 'mula', { role: 'vendor' }); await fails(call('V1', 'lulus', { uid: 'V1' }), 'permission-denied'); expect((await call('ADM', 'lulus', { uid: 'V1' })).sent === false);
    await db.ref('vendors/V1/approved').set(true); PUSH.length = 0; expect((await call('ADM', 'lulus', { uid: 'V1' })).sent && !(await call('ADM', 'lulus', { uid: 'V1' })).sent && !(await call('ADM', 'lulus', { uid: 'VL' })).sent);
    expect(PUSH.length === 1 && PUSH[0][1] === 'vendor' && PUSH[0][3] === 'vendor.html#menu', JSON.stringify(PUSH)); });
  await T('Hari 1: senyap. Hari 2: bantuan jika belum bermula; Rider belum lulus tidak diganggu; WhatsApp mengikut', async () => {
    PUSH.length = 0; WA.length = 0; now = T0 + H; await M.daily(); expect(!PUSH.length, 'hari 1'); now = T0 + 2 * H - 60e3; await M.daily();
    expect(PUSH.map((x) => x[0]).sort().join() === 'C1,V1' && WA.length === 1 && WA[0][0] === '60123456789', JSON.stringify([PUSH, WA])); PUSH.length = 0; await M.daily(); expect(!PUSH.length, 'ulang'); });
  await T('Pesanan pertama selesai: diraikan sekali (push + kad), kemudian tip hari 7, kemudian berhenti', async () => {
    await db.ref('orders/o1').set({ customerUid: 'C1', status: 'baru' }); now = T0 + 3 * H; await M.daily(); expect(!PUSH.length, 'belum selesai');
    await db.ref('orders/o1/status').set('selesai'); await M.daily(); expect(PUSH.length === 1 && /pertama/i.test(PUSH[0][2]), JSON.stringify(PUSH));
    expect((await call('C1', 'mula')).kad.k === 'c'); await call('C1', 'lihat', { k: 'c' }); expect(!(await call('C1', 'mula')).kad);
    PUSH.length = 0; now = T0 + 7 * H; await M.daily(); expect(PUSH.filter((x) => x[0] === 'C1').length === 1); PUSH.length = 0; for (let i = 8; i < 30; i++) { now = T0 + i * H; await M.daily(); } expect(!PUSH.filter((x) => x[0] === 'C1').length, 'mesti berhenti'); });
  await T('Rider: kiraan bermula selepas lulus; satu notis sehari walaupun dua peranan', async () => {
    await db.ref('riders/R1/approved').set(true); now = T0 + 30 * H; PUSH.length = 0; await M.daily(); expect(!PUSH.length, 'lulus sudah dimaklumkan Akademi'); now += 2 * H; await M.daily(); expect(PUSH.length === 1 && PUSH[0][1] === 'rider', JSON.stringify(PUSH));
    await db.ref('semangat/u/R1/customer').set({ at: now - 2 * H, d0: 1 }); await db.ref('semangat/u/R1/rider').update({ d2: null }); PUSH.length = 0; await M.daily(); expect(PUSH.length === 1, JSON.stringify(PUSH)); });
  await T('Henti: tiada lagi kad atau notis. Selepas 60 hari rekod & kod dibuang', async () => {
    await call('R1', 'henti', { role: 'rider' }); PUSH.length = 0; now += 8 * H; await M.daily(); expect(!PUSH.filter((x) => x[0] === 'R1').length && !(await call('R1', 'mula', { role: 'rider' })).kad);
    now = T0 + 120 * H; await M.daily(); expect(!(await val('semangat/u')) && !(await val('semangat/kod')), JSON.stringify(await val('semangat'))); });
  await T('Ayat: tiada angka wang, kadar atau janji pendapatan; muat had notis', async () => {
    for (const [r, o] of Object.entries(M.AYAT)) for (const [k, L] of Object.entries(o)) for (const m of L) expect(m[0].length <= 80 && m[1].length <= 420 && !/\bRM\b|%|komisen|untung|pasti|dijamin/i.test(m.join(' ')), r + '/' + k + ': ' + m[0]); });
  results.forEach((r) => console.log(r.join(' | '))); const f = results.filter((r) => r[0] === 'FAIL').length;
  console.log('JUMLAH SEMANGAT: ' + (results.length - f) + '/' + results.length + (f ? ' FAIL' : ' PASS')); process.exit(f ? 1 : 0);
})();
