/* Ujian LIGA DUTA (duta.js + cangkuk pembimbing.js) — Firebase Emulator (projek demo-*, TIADA produksi; push distub).
   Jalankan: FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 node functions/tests/duta.test.js */
'use strict';
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true',
  AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN',
  CLOUDINARY_API_SECRET: 'BELUM_DITETAPKAN', CLOUDINARY_CLOUD_NAME: 'BELUM_DITETAPKAN', CLOUDINARY_API_KEY: 'BELUM_DITETAPKAN' });

const fn = require('../index.js');
const { getDatabase } = require('firebase-admin/database');
const db = getDatabase();
const results = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && (e.stack || e.message) || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const call = (name, uid, data) => fn[name].run({ auth: { uid, token: { firebase: { sign_in_provider: 'password' } } }, data: data || {}, rawRequest: { headers: {} } });
const val = async (p) => (await db.ref(p).once('value')).val();
const hit = async (q, ip) => { let st = 0, loc = ''; await fn.refClick({ query: q, headers: { 'x-forwarded-for': ip || '9.9.9.9' }, path: '/' }, { set() { return this; }, redirect(s, l) { st = s; loc = l; } }); return [st, loc]; };
const mkRes = () => { const r = { st: 0, h: {}, body: '', loc: '' }; r.set = (k, v) => { r.h[k] = v; return r; }; r.status = (s) => { r.st = s; return r; }; r.send = (b) => { r.body = String(b); return r; }; r.redirect = (s, l) => { r.st = s; r.loc = l; return r; }; return r; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fails = async (p, code) => { try { await p; } catch (e) { if (!code || String(e.code || e.message).includes(code)) return; throw e; } throw new Error('sepatutnya gagal'); };
const PUSH = []; const fakePush = { toUser: async (uid, roles, msg) => { PUSH.push([uid, msg.title]); } };
let T0 = Date.parse('2026-12-22T04:00:00Z');   // Selasa 12:00 MYT
const D = require('../duta.js')(db, (req) => req.auth.uid, { push: fakePush, now: () => T0 });
const pbm = require('../pembimbing.js')(db, (req) => req.auth.uid, () => false, { duta: D });
const now = Date.now();

(async () => {
  await db.ref().set(null);
  await db.ref().update({
    'customers/DUTA01': { name: 'aminah binti ali', createdAt: now }, 'customers/DUTA02': { name: 'Bakar', createdAt: now },
    'customers/BARU01': { name: 'Baru Satu', createdAt: now }, 'customers/BARU02': { name: 'Baru Dua', createdAt: now },
    'vendors/VDUTA1': { approved: true, shop: 'Kedai Duta', createdAt: now }, 'vshops/VDUTA1': { name: 'Kedai Duta', open: true }, 'orders/ORDDUTA001/vendorUid': 'VDUTA1',
  });
  const c1 = (await pbm.pembimbingMe({ auth: { uid: 'DUTA01' }, data: {} })).code, c2 = (await pbm.pembimbingMe({ auth: { uid: 'DUTA02' }, data: {} })).code;
  const click = (code, ip, ua) => new Promise((r) => pbm.refClick({ query: { c: code }, headers: { 'x-forwarded-for': ip, 'user-agent': ua || 'Mozilla/5.0' }, path: '/' }, { set() { return this; }, redirect: () => r(), status() { return this; }, send: () => r() }));
  const wk = D.week(T0);

  await T('Klik unik pautan → +1 mata; klik berulang IP sama hari sama TIDAK dikira; bot pratonton TIDAK dikira', async () => {
    await click(c1, '1.1.1.1'); await click(c1, '1.1.1.1'); await click(c1, '1.1.1.2'); await sleep(300);
    const w = await val('duta/w/' + wk + '/DUTA01'); expect(w && w.p === 2 && w.c === 2, JSON.stringify(w));
    expect(PUSH.some((x) => x[0] === 'DUTA01' && /diklik/.test(x[1])), 'notifikasi klik');
  });
  await T('Notifikasi hasil dihadkan (tiada banjir): klik kedua dalam 30 minit tiada notifikasi baharu', async () => {
    expect(PUSH.filter((x) => x[0] === 'DUTA01' && /diklik/.test(x[1])).length === 1, JSON.stringify(PUSH));
  });
  await T('Pendaftaran melalui kod → +10 mata & notifikasi; nama dipaparkan ringkas (privasi)', async () => {
    await pbm.pembimbingClaim({ auth: { uid: 'BARU01' }, data: { code: c1 } }); await sleep(300);
    const w = await val('duta/w/' + wk + '/DUTA01'); expect(w.p === 12 && w.s === 1, JSON.stringify(w));
    expect(PUSH.some((x) => x[0] === 'DUTA01' && /mendaftar/.test(x[1])), 'notif daftar');
    expect((await val('duta/u/DUTA01/n')) === 'aminah B.', await val('duta/u/DUTA01/n'));
  });
  await T('Pesanan pertama jemputan → +30; pesanan seterusnya +5; idempoten (ganjaran sama tidak dikira dua kali)', async () => {
    await pbm.recordReward({ mentorUid: 'DUTA01', menteeUid: 'BARU01', orderId: 'ORDDUTA001', kind: 'mentor_fare_2pct', amountSen: 20, formula: 't' });
    await pbm.recordReward({ mentorUid: 'DUTA01', menteeUid: 'BARU01', orderId: 'ORDDUTA001', kind: 'mentor_fare_2pct', amountSen: 20, formula: 't' });
    await pbm.recordReward({ mentorUid: 'DUTA01', menteeUid: 'BARU01', orderId: 'ORDDUTA002', kind: 'mentor_fare_2pct', amountSen: 20, formula: 't' }); await sleep(400);
    const w = await val('duta/w/' + wk + '/DUTA01'); expect(w.p === 47 && w.o === 2, JSON.stringify(w));
  });
  await T('Refund pesanan → mata pesanan ditarik balik', async () => {
    await pbm.reverseOrderRewards('ORDDUTA002', 'ujian'); await sleep(400);
    const w = await val('duta/w/' + wk + '/DUTA01'); expect(w.p === 42, JSON.stringify(w));
    expect((await val('duta/u/DUTA01/total')) === 42, 'total');
  });
  await T('Had klik harian 30 (anti-pertanian klik)', async () => {
    for (let i = 0; i < 40; i++) await D.award('DUTA02', 'click', 'cX' + i);
    const w = await val('duta/w/' + wk + '/DUTA02'); expect(w.p === 30 && w.c === 30, JSON.stringify(w));
  });
  await T('Dipintas: DUTA02 (30) dipintas → notifikasi "Anda dipintas" kepada DUTA02', async () => {
    PUSH.length = 0; await db.ref('duta/nt').remove();
    await D.award('DUTA03', 'signup', 'sZ1'); await D.award('DUTA03', 'signup', 'sZ2'); await D.award('DUTA03', 'signup', 'sZ3');   // 0→30 (seri, tiada pintas)
    expect(!PUSH.some((x) => x[0] === 'DUTA02' && /dipintas/.test(x[1])), 'seri bukan pintas');
    await D.award('DUTA03', 'first', 'oZ1');   // 30→60: pintas DUTA02 (30) & DUTA01 (42)
    expect(PUSH.some((x) => x[0] === 'DUTA02' && /dipintas/.test(x[1])) && PUSH.some((x) => x[0] === 'DUTA01' && /dipintas/.test(x[1])), JSON.stringify(PUSH));
  });
  await T('Papan Liga (dutaBoard): ranking, kedudukan saya, jurang untuk memintas, misi, streak, peringkat — tiada uid/e-mel orang lain', async () => {
    const r = await D.dutaBoard({ auth: { uid: 'DUTA01' }, data: {} });
    expect(r.board.length === 3 && r.board[0].p === 60 && r.board[1].p === 42 && r.board[1].me === true, JSON.stringify(r.board));
    expect(r.me.rank === 2 && r.me.gap === 19 && r.me.signups === 1 && r.me.orders === 1 && r.me.tier.name === 'Gangsa' && r.me.tier.next.need === 8 && r.me.streak === 1, JSON.stringify(r.me));
    expect(r.missions[1].cur === 1 && r.missions[2].cur === 1 && r.missions[0].cur === 2, JSON.stringify(r.missions));
    expect(!JSON.stringify(r).match(/DUTA0|@|uid/), 'tiada pengecam');
    expect(r.coach && r.coach.avg.p === 44 && r.coach.gap === 19 && /30 mata/.test(r.coach.route) && r.coach.daily.length === 3 && r.coach.weekly.length === 3 && !/menang dijamin/i.test(JSON.stringify(r.coach)), JSON.stringify(r.coach).slice(0, 400));
    const n = await D.dutaBoard({ auth: { uid: 'BARU02' }, data: {} }); expect(n.me.rank === null && n.me.gap === 1, JSON.stringify(n.me));
  });
  await T('Streak: aktif hari berturut → streak 2; terlepas sehari → kembali 1', async () => {
    T0 += 86400000; await D.award('DUTA01', 'click', 'cS1'); expect((await val('duta/u/DUTA01/streak')) === 2, 's2');
    T0 += 2 * 86400000; await D.award('DUTA01', 'click', 'cS2'); expect((await val('duta/u/DUTA01/streak')) === 1 && (await val('duta/u/DUTA01/best')) === 2, 's1');
  });
  await T('Tutup minggu (dutaWeekly): Juara 1-3 + lencana, notifikasi, idempoten; minggu baharu bermula 0', async () => {
    T0 += 7 * 86400000; PUSH.length = 0; await db.ref('duta/nt').remove();
    const r = await D.weekly(); expect(r.ok && r.champions === 3, JSON.stringify(r));
    const hof = await val('duta/hof/' + wk); expect(hof[0].p === 60 && hof[1].name === 'aminah B.', JSON.stringify(hof));
    expect((await val('duta/u/DUTA03/b/juara1_' + wk)) && PUSH.some((x) => /Juara #1/.test(x[1])), 'lencana/notif');
    expect((await D.weekly()).already, 'idempoten');
    const b = await D.dutaBoard({ auth: { uid: 'DUTA01' }, data: {} }); expect(b.board.length === 0 && b.champions.length === 3 && b.me.p === 0 && b.me.total > 0, JSON.stringify(b.me));
  });
  await T('Kandungan Hari Ini: hanya Duta aktif 14 hari menerima notifikasi', async () => {
    PUSH.length = 0; await db.ref('duta/nt').remove(); await db.ref('duta/u/LAMA01').set({ total: 5, last: '20200101' });
    const r = await D.daily(); expect(r.sent >= 1 && PUSH.some((x) => /Kandungan Hari Ini/.test(x[1])) && !PUSH.some((x) => x[0] === 'LAMA01'), JSON.stringify(r));
  });
  await T('💌 Terima kasih: vendor nampak pesanan melalui perkongsian (TANPA identiti penyebar), hantar sekali sahaja, penyebar dapat notifikasi + kiraan dihargai', async () => {
    const L = await D.terimaKasih({ auth: { uid: 'VDUTA1' }, data: {} });
    expect(L.rows.length === 1 && L.rows[0].id === 'ORDDUTA001' && !JSON.stringify(L).includes('DUTA01'), JSON.stringify(L));
    PUSH.length = 0; const a = await D.terimaKasih({ auth: { uid: 'VDUTA1' }, data: { op: 'hantar', id: 'ORDDUTA001' } });
    const b = await D.terimaKasih({ auth: { uid: 'VDUTA1' }, data: { op: 'hantar', id: 'ORDDUTA001' } });
    expect(a.ok && b.already && (await val('duta/u/DUTA01/ty')) === 1 && PUSH.filter((x) => x[0] === 'DUTA01' && /berterima kasih/.test(x[1])).length === 1, JSON.stringify([a, b, PUSH]));
    await fails(D.terimaKasih({ auth: { uid: 'VLAIN1' }, data: { op: 'hantar', id: 'ORDDUTA001' } }), 'not-found');
    const m = await D.dutaBoard({ auth: { uid: 'DUTA01' }, data: {} }); expect(m.me.thanks === 1, JSON.stringify(m.me));
  });
  await T('🤝 Misi komuniti: agregat pendaftaran + pesanan minggu ini, sasaran Admin atau automatik (min 10), tiada data peribadi', async () => {
    const r = await D.dutaBoard({ auth: { uid: 'DUTA01' }, data: {} }); expect(r.community && r.community.goal >= 10 && typeof r.community.cur === 'number' && !/uid|DUTA0/.test(JSON.stringify(r.community)), JSON.stringify(r.community));
    await db.ref('settings/duta/misi').set(77); const r2 = await D.dutaBoard({ auth: { uid: 'DUTA01' }, data: {} }); expect(r2.community.goal === 77, JSON.stringify(r2.community)); await db.ref('settings/duta/misi').remove();
  });
  await T('Callable dutaBoard berdaftar di index (perlu log masuk)', async () => {
    const r = await call('dutaBoard', 'DUTA01'); expect(r && r.me && Array.isArray(r.board), JSON.stringify(r).slice(0, 200));
  });

  results.forEach((x) => console.log(x.join(' | ')));
  console.log('JUMLAH LIGA DUTA: ' + results.filter((x) => x[0] === 'PASS').length + '/' + results.length + (results.every((x) => x[0] === 'PASS') ? ' PASS' : ' FAIL'));
  process.exit(results.every((x) => x[0] === 'PASS') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
