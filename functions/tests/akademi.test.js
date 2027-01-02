/* Ujian AKADEMI RIDER (akademi.js) — Firebase Emulator (projek demo-*, TIADA produksi; push & AI distub).
   Jalankan: FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 node functions/tests/akademi.test.js */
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
const fails = async (p, code) => { try { await p; } catch (e) { if (!code || String(e.code || e.message).includes(code)) return; throw e; } throw new Error('sepatutnya gagal'); };
const PUSH = []; const fakePush = { toUser: async (u, r, m) => { PUSH.push([u, m.title]); }, toAdmins: async (m) => { PUSH.push(['ADMIN', m.title]); } };
let AIOK = true; const fakeAi = async () => (AIOK ? { ok: true, text: '{"ringkasan":"Calon mengutamakan keselamatan.","kekuatan":["Komunikasi"],"perhatian":[],"bukti":["saya maklumkan pelanggan"],"bercanggah":false}' } : { ok: false, err: 'off' });
let T0 = Date.now();
const A = require('../akademi.js')(db, (req) => { if (!req.auth) throw new Error('unauth'); return req.auth.uid; }, (req) => !!(req.auth && req.auth.admin), { push: fakePush, aiEval: fakeAi, now: () => T0 });
const K = (uid, op, d, admin) => A.akademi({ auth: { uid, admin: !!admin }, data: Object.assign({ op }, d || {}) });
/* Taklimat: jawab n soalan dengan betul mengikut set di pelayan */
const sopJawab = async (uid, betul) => { const m = await K(uid, 'me'), ses = await val('akademi/' + uid + '/sopSes'); if (!ses) return { passed: true }; return K(uid, 'sop', { sid: m.sopSid, answers: ses.q.map((x, i) => { const b = x.ord.indexOf(A._.SOP_Q[x.i].a); return i < betul ? b : (b + 1) % 4; }) }); };
const WHY = 'saya akan utamakan keselamatan dan maklumkan pelanggan dengan jujur';
/* Jawab semua dengan pilihan "terbaik" (ikut kunci pelayan) atau "terburuk". */
async function answerAll(uid, best) {
  let m = await K(uid, 'me');
  const sess = (await val('akademi/' + uid + '/sess/items'));
  for (let i = 0; i < 4; i++) {
    const it = sess[i], b = A._.BANK.find((x) => x.id === it.id), sum = (o) => Object.values(o[1]).reduce((s, v) => s + v, 0);
    let pick;
    if (b.t === 'rank') { const want = best ? b.rank : b.rank.slice().reverse(); pick = want.map((k) => it.ord.indexOf(k)); }
    else { const sc = b.o.map(sum), k = sc.indexOf(best ? Math.max(...sc) : Math.min(...sc)); pick = it.ord.indexOf(k); }
    m = await K(uid, 'answer', { i, pick, why: WHY });
    const fs2 = b.fu.o.map(sum), fk = fs2.indexOf(best ? Math.max(...fs2) : Math.min(...fs2));
    m = await K(uid, 'answer', { i, fu: true, pick: it.ford.indexOf(fk), why: WHY });
  }
  return m;
}

(async () => {
  await db.ref().set(null);
  await db.ref().update({ 'riders/AK1': { name: 'Calon Satu', approved: false }, 'riders/AK2': { name: 'Calon Dua', approved: false } });

  await T('Bukan Rider ditolak; me memulangkan taklimat & soalan semak TANPA kunci jawapan', async () => {
    await fails(K('ORANG', 'me'), 'failed-precondition');
    const m = await K('AK1', 'me'); expect(m.status === 'none' && m.sop.length === 5 && m.sopQ.length === 5 && !JSON.stringify(m).includes('"a":1'), JSON.stringify(m).slice(0, 200));
  });
  await T('Taklimat SOP: <4/5 gagal; 4/5 lulus; tidak boleh mula KBAT sebelum lulus SOP', async () => {
    await fails(K('AK1', 'start'), 'failed-precondition');
    const m0 = await K('AK1', 'me'), g = await sopJawab('AK1', 3); expect(g.passed === false && g.sopQ.length === 5 && g.sopSid !== m0.sopSid, 'gagal → set soalan baharu');
    expect((await K('AK1', 'me')).sopSid === g.sopSid, 'set kekal sehingga dijawab'); await fails(K('AK1', 'sop', { sid: m0.sopSid, answers: [0, 0, 0, 0, 0] }), 'failed-precondition');
    const lama = (await val('akademi/AK1/sopSes')).q.map((x) => (x.ord.indexOf(A._.SOP_Q[x.i].a) + 1) % 4); expect((await K('AK1', 'sop', { answers: lama })).passed === false && (await val('akademi/AK1/sopSes')).sid === g.sopSid, 'halaman lama tanpa sid: set kekal');
    expect((await sopJawab('AK1', 4)).passed === true, 'lulus');
  });
  await T('Mula: 4 soalan (satu setiap aras KBAT), pilihan dikocok, susulan tersembunyi sehingga soalan utama dijawab; tiada kunci skor dihantar', async () => {
    const m = await K('AK1', 'start');
    expect(m.items.length === 4 && new Set(m.items.map((x) => x.lv)).size === 4 && m.items.every((x) => x.fu === null), JSON.stringify(m.items.map((x) => x.lv)));
    expect(!/"saf"|"int"|"rank":\[/.test(JSON.stringify(m.items)), 'kunci skor bocor');
  });
  await T('Alasan wajib ≥ 6 patah perkataan; susulan tidak boleh dijawab dahulu; susunan (rank) mesti lengkap', async () => {
    await fails(K('AK1', 'answer', { i: 0, pick: 0, why: 'sebab saya rasa' }), 'invalid-argument');
    await fails(K('AK1', 'answer', { i: 0, fu: true, pick: 0, why: WHY }), 'failed-precondition');
    const it = (await val('akademi/AK1/sess/items'));
    const ri = it.findIndex((x) => A._.BANK.find((b) => b.id === x.id).t === 'rank');
    await fails(K('AK1', 'answer', { i: ri, pick: [0, 0, 1, 2], why: WHY }), 'invalid-argument');
    await fails(K('AK1', 'submit'), 'failed-precondition');
  });
  await T('Calon jawapan berasaskan keselamatan/integriti → skor tinggi, "Disyorkan", rumusan AI disimpan, Admin dimaklumkan', async () => {
    await answerAll('AK1', true);
    const m = await K('AK1', 'submit'); expect(m.status === 'submitted' && m.items.length === 0, m.status);
    const sc = await val('akademi/AK1/score'); expect(sc.avg >= 4 && sc.rec === 'Disyorkan' && !(sc.flags || []).length && sc.dims.saf >= 4, JSON.stringify(sc));
    expect((await val('akademi/AK1/ai/ringkasan')) && PUSH.some((x) => x[0] === 'ADMIN'), 'ai/notif');
  });
  await T('Calon jawapan tidak selamat → skor rendah, bendera keselamatan/integriti/konsistensi; AI tidak aktif → tetap boleh dihantar (semakan manusia)', async () => {
    AIOK = false; await sopJawab('AK2', 5); await K('AK2', 'start'); await answerAll('AK2', false);
    await K('AK2', 'submit'); const sc = await val('akademi/AK2/score');
    expect(sc.rec === 'Tidak disyorkan' && sc.flags.some((f) => /keselamatan/.test(f)) && sc.flags.some((f) => /Pendirian berubah/.test(f)) && !(await val('akademi/AK2/ai')), JSON.stringify(sc));
  });
  await T('Admin: bukan Admin ditolak; senarai & butiran (pilihan, alasan, skor, bukti); tolak WAJIB sebab', async () => {
    await fails(K('AK1', 'adminList'), 'permission-denied');
    const l = await K('ADM', 'adminList', {}, true); expect(l.list.length === 2 && l.statusMap.AK1 === 'submitted', JSON.stringify(l));
    const g = await K('ADM', 'adminGet', { uid: 'AK1' }, true); expect(g.items.length === 4 && g.items.every((x) => x.pick && x.why && x.fuPick) && g.ai && g.score.dims, JSON.stringify(g).slice(0, 300));
    await fails(K('ADM', 'adminDecide', { uid: 'AK2', pass: false }, true), 'invalid-argument');
  });
  await T('Keputusan: lulus → notifikasi calon; tolak → cuba semula selepas 24 jam sahaja, soalan baharu (tidak ulang), maks 3 cubaan', async () => {
    PUSH.length = 0;
    expect((await K('ADM', 'adminDecide', { uid: 'AK1', pass: true }, true)).status === 'passed' && PUSH.some((x) => x[0] === 'AK1' && /lulus/.test(x[1])), 'lulus');
    await fails(K('AK1', 'start'), 'failed-precondition');
    const used1 = Object.keys(await val('akademi/AK2/used'));
    await K('ADM', 'adminDecide', { uid: 'AK2', pass: false, note: 'Utamakan keselamatan dalam jawapan anda.' }, true);
    await fails(K('AK2', 'start'), 'failed-precondition');
    T0 += 25 * 3600e3; const m = await K('AK2', 'start');
    expect(m.status === 'draft' && m.items.length === 4, 'cuba semula');
    const ids = (await val('akademi/AK2/sess/items')).map((x) => x.id); expect(ids.every((id) => used1.indexOf(id) < 0), 'soalan berulang: ' + ids);
    await db.ref('akademi/AK2').update({ status: 'rejected', tries: 3, decidedAt: 0 }); await fails(K('AK2', 'start'), 'failed-precondition');
  });
  await T('🤖 Saringan automatik: belum cukup → bimbingan + cuba semula tanpa Admin; lulus saringan → Admin (TIDAK diaktifkan sendiri); cubaan ke-3 → manusia; suis MATI/ralat → seperti biasa', async () => {
    let ON = true; const B = require('../akademi.js')(db, (r) => r.auth.uid, (r) => !!(r.auth && r.auth.admin), { push: fakePush, aiEval: fakeAi, now: () => T0, auto: async () => { if (ON === 'ralat') throw new Error('x'); return ON; } });
    const KB = (uid, op) => B.akademi({ auth: { uid }, data: { op } });
    await db.ref().update({ 'riders/AK5': { name: 'Lima', approved: false }, 'riders/AK6': { name: 'Enam', approved: false }, 'kyc/AK6/status': 'approved' });
    const naik = async (u, best) => { await sopJawab(u, 5); await K(u, 'start'); await answerAll(u, best); PUSH.length = 0; return KB(u, 'submit'); };
    let m = await naik('AK5', false);
    expect(m.status === 'rejected' && /cubaan seterusnya/.test(m.note) && m.note.length <= 300 && m.tries === 1 && m.retryAt > T0, JSON.stringify([m.status, m.note, m.tries]));
    expect(!PUSH.some((x) => x[0] === 'ADMIN') && !(await val('akademiQueue/AK5')), 'Admin tidak diganggu');
    expect((await K('ADM', 'adminList', { status: 'rejected' }, true)).list.find((x) => x.uid === 'AK5').auto === true, 'ditanda sistem');
    await fails(K('AK5', 'start'), 'failed-precondition');
    m = await naik('AK6', true); expect(m.status === 'submitted' && PUSH.some((x) => x[0] === 'ADMIN') && (await val('akademiQueue/AK6')) > 0 && (await val('riders/AK6/approved')) === false, 'lulus saringan → Admin, belum aktif');
    T0 += 25 * 3600e3; m = await naik('AK5', false); expect(m.status === 'rejected' && m.tries === 2, 'cubaan 2');
    T0 += 25 * 3600e3; m = await naik('AK5', false); expect(m.status === 'submitted' && m.tries === 3 && PUSH.some((x) => x[0] === 'ADMIN'), 'cubaan 3 → manusia');
    expect((await K('ADM', 'adminList', {}, true)).list.find((x) => x.uid === 'AK5').auto === false, 'giliran Admin');
    for (const s of [false, 'ralat']) { ON = s; const u = s ? 'AK8' : 'AK7'; await db.ref('riders/' + u).set({ name: u, approved: false }); expect((await naik(u, false)).status === 'submitted', 'suis ' + s); }
  });
  await T('Bank soalan: 40 situasi (10 setiap aras), id unik, format sah, satu jawapan jelas terbaik; 15 soalan taklimat; calon sempurna sentiasa lulus saringan', async () => {
    const B = A._.BANK, sum = (o) => Object.values(o[1]).reduce((x, v) => x + v, 0);
    expect(B.length === 40 && new Set(B.map((b) => b.id)).size === 40 && ['apl', 'ana', 'nil', 'cip'].every((l) => B.filter((b) => b.lv === l).length === 10), 'bilangan');
    for (const b of B) { expect(b.o.length === 4 && b.fu.o.length === 3 && (b.lv === 'nil') === (b.t === 'rank') && (!b.t || b.rank.slice().sort().join() === '0,1,2,3'), 'format ' + b.id);
      const f = b.fu.o.map(sum).sort((x, y) => y - x); expect(f[0] > f[1] && f[0] >= 3, 'susulan ' + b.id); }
    expect(A._.SOP_Q.length === 15 && A._.SOP_Q.every((q) => q.o.length === 4 && new Set(q.o).size === 4 && q.a >= 0), 'taklimat');
    const L = ['apl', 'ana', 'nil', 'cip'].map((l) => B.filter((b) => b.lv === l)), best = (o) => { const s = o.map(sum); return s.indexOf(Math.max(...s)); };
    let set = 0, sah = 0; for (const p of L[0]) for (const q of L[1]) for (const r of L[2]) for (const c of L[3]) { const sc = A._.score([p, q, r, c].map((b) => ({ id: b.id, ord: [0, 1, 2, 3], ford: [0, 1, 2], a: { pick: b.t ? b.rank : best(b.o) }, fa: { pick: best(b.fu.o) } }))); set++; if (A._.cukup([p, q, r, c])) sah++; if (sc.rec !== 'Disyorkan' || sc.avg !== 5) throw new Error('tidak adil: ' + [p.id, q.id, r.id, c.id] + ' ' + JSON.stringify(sc)); }
    expect(set === 10000 && sah > 7000, 'set yang menguji keselamatan & kejujuran: ' + sah); console.log('set sah: ' + sah + ' / ' + set);
  });
  await T('Callable akademi berdaftar di index (perlu log masuk)', async () => {
    await db.ref('riders/AK9').set({ name: 'X' }); const r = await call('akademi', 'AK9', { op: 'me' }); expect(r && r.status === 'none', JSON.stringify(r).slice(0, 120));
  });

  results.forEach((x) => console.log(x.join(' | ')));
  console.log('JUMLAH AKADEMI RIDER: ' + results.filter((x) => x[0] === 'PASS').length + '/' + results.length + (results.every((x) => x[0] === 'PASS') ? ' PASS' : ' FAIL'));
  process.exit(results.every((x) => x[0] === 'PASS') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
