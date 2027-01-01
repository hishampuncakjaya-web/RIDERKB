/* Ujian 🕖 WAKTU OPERASI & 🚫 BATAL TANPA RIDER (operasi.js + arahan BATAL bot WhatsApp) — Firebase Emulator (demo-*, Meta API distub).
   Jalankan: FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 node functions/tests/operasi.test.js */
'use strict';
const PROJECT = 'demo-myriderku', DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
const admin = require('firebase-admin'); admin.initializeApp({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
const db = admin.database();
const results = []; const expect = (c, m) => { if (!c) throw new Error(m || 'gagal'); };
const T = async (n, f) => { try { await f(); results.push(['PASS', n]); } catch (e) { results.push(['FAIL', n, e.message]); } };
const fails = async (p, code) => { try { await p; } catch (e) { if (!code || String(e.code || e.message).includes(code)) return; throw e; } throw new Error('sepatutnya gagal'); };
const F = { waBot: true, waPlus: true, waktuOperasi: true, batalTanpaRider: true, riderBertugas: true };
const feat = { isOn: async (k) => !!F[k] };
const myt = (h, m) => Date.UTC(2026, 11, 26, h - 8, m || 0);   // jam MYT → epoch
let NOW = myt(10), BATAL = [], AM = [], TW = [];
const SENT = [];
const fetchStub = async (url, o) => { const b = JSON.parse(o.body); SENT.push(b); return { ok: true, status: 200, json: async () => ({ messages: [{ id: 'x' }] }), text: async () => '' }; };
const env = { WA_APP_SECRET: 's', WA_VERIFY_TOKEN: 'v', WA_ACCESS_TOKEN: 'tok', WA_PHONE_NUMBER_ID: '123' };
const isAdmin = (req) => !!(req.auth && req.auth.uid === 'ADM');
const OP = require('../operasi.js')(db, { feat, isAdmin, now: () => NOW, onBatal: (id) => BATAL.push(id), amaranAdmin: (id, o, m, b) => AM.push([id, m, !!b]), tawarSemula: (id) => TW.push(id) });
const WA = require('../wabot.js')(db, { env, feat, isAdmin, fetch: fetchStub, now: () => NOW, operasi: OP, onBatal: (id) => BATAL.push(id) });
let N = 0;
const wa = (from, body) => WA.handle({ from, id: 'wamid.' + (++N), type: 'text', text: { body } }, { profile: { name: 'Pelanggan Ujian' } });
const waLoc = (from) => WA.handle({ from, id: 'wamid.' + (++N), type: 'location', location: { latitude: 6.12, longitude: 102.24 } }, { profile: { name: 'Pelanggan Ujian' } });
const ord = (id, o) => db.ref('orders/' + id).set(Object.assign({ status: 'baru', customerUid: 'C1', createdAt: NOW - 40 * 60e3, ref: 'RKB-' + id }, o));
const st = async (id) => (await db.ref('orders/' + id + '/status').once('value')).val();
const last = () => (SENT[SENT.length - 1] || {}).text ? SENT[SENT.length - 1].text.body : '';
const P = '60123456789';

(async () => {
  await db.ref().set(null);
  await T('Waktu operasi: 10 pagi buka, 6:59 petang buka, 7 malam & 1 pagi tutup; suis MATI sentiasa buka', async () => {
    NOW = myt(10); expect((await OP.status()).buka === true);
    NOW = myt(18, 59); expect((await OP.status()).buka === true);
    NOW = myt(19); const s = await OP.status(); expect(s.buka === false && /7 pagi – 7 malam/.test(s.label), s.label);
    NOW = myt(1); expect((await OP.status()).buka === false);
    await fails(OP.wajibBuka(), 'failed-precondition');
    F.waktuOperasi = false; expect((await OP.status()).buka === true); await OP.wajibBuka(); F.waktuOperasi = true;
  });
  await T('Admin ubah jam (8–22) disahkan; bukan Admin ditolak; jam tidak sah ditolak', async () => {
    await fails(OP.api({ auth: { uid: 'U1' }, data: { op: 'set', buka: 8, tutup: 22 } }), 'permission-denied');
    await fails(OP.api({ auth: { uid: 'ADM' }, data: { op: 'set', buka: 20, tutup: 8 } }), 'invalid-argument');
    const r = await OP.api({ auth: { uid: 'ADM' }, data: { op: 'set', buka: 8, tutup: 22 } }); expect(r.b === 8 && r.t === 22);
    NOW = myt(21); expect((await OP.status()).buka === true);
    await OP.api({ auth: { uid: 'ADM' }, data: { op: 'set', buka: 7, tutup: 19 } });
  });
  await T('Batal: hanya pesanan Tempah baru tanpa Rider & belum dibayar online', async () => {
    NOW = myt(10);
    await ord('A1'); await ord('A2', { riderUid: 'R1', status: 'diterima' }); await ord('A3', { paymentStatus: 'paid' }); await ord('A4', { marketplace: true });
    expect(await OP.batal('A1', 'customer_wa') === 'ok' && await st('A1') === 'batal');
    expect(await OP.batal('A1', 'customer_wa') === 'already');
    expect(await OP.batal('A2', 'customer_wa') === 'claimed' && await st('A2') === 'diterima');
    expect(await OP.batal('A3', 'customer_wa') === 'paid' && await st('A3') === 'baru');
    expect(await OP.batal('A4', 'customer_wa') === 'kedai' && await st('A4') === 'baru');
    expect(await OP.batal('TIADA', 'customer_wa') === 'not-found');
  });
  await T('Sapuan: minit 15 amaran Admin + tawar semula (sekali); lalai had 60 — 40 minit belum batal, 70 minit batal; dibayar/Rider/kedai tidak disentuh; suis MATI tiada tindakan', async () => {
    await db.ref('orders').set(null); BATAL = []; AM = []; TW = []; NOW = myt(11);
    await ord('B1', { createdAt: NOW - 70 * 60e3 }); await ord('B2', { createdAt: NOW - 40 * 60e3 }); await ord('B3', { paymentStatus: 'paid', createdAt: NOW - 90 * 60e3 }); await ord('B4', { riderUid: 'R1' }); await ord('B5', { vendorUid: 'V1' }); await ord('B6', { createdAt: NOW - 3 * 60e3 }); await ord('B8', { createdAt: NOW - 6 * 60e3 });
    F.batalTanpaRider = false; expect((await OP.sapu(true)).off === true && await st('B1') === 'baru'); F.batalTanpaRider = true;
    const r = await OP.sapu(true);
    expect(r.batal.length === 1 && r.batal[0] === 'B1' && await st('B1') === 'batal', JSON.stringify(r));
    expect((await db.ref('orders/B1/cancelledBy').once('value')).val() === 'sistem_tiada_rider');
    for (const k of ['B2', 'B3', 'B4', 'B5', 'B6', 'B8']) expect(await st(k) === 'baru', k);
    expect(AM.some((a) => a[0] === 'B2' && !a[2]) && AM.some((a) => a[0] === 'B3') && AM.some((a) => a[0] === 'B1' && a[2]) && !AM.some((a) => a[0] === 'B6'), JSON.stringify(AM));
    expect(TW.includes('B2') && TW.includes('B8') && !TW.includes('B6') && !TW.includes('B4') && !AM.some((a) => a[0] === 'B8'), 'panggil Rider minit 5, amaran Admin minit 15');
    const tw = TW.length; await OP.sapu(true); expect(TW.length === tw, 'panggil Rider sekali sahaja');
    const n = AM.length; await OP.sapu(true); expect(AM.length === n, 'amaran sekali sahaja');
    expect(BATAL.includes('B1'));
    await db.ref('settings/operasi/sapuAt').set(NOW); expect((await OP.sapu(false)).skip === true);   // berdikit 5 minit
  });
  await T('Admin: had 30/60/90 sahaja; senarai menunggu & sejarah; Lanjutkan 30 minit; Batal sekarang; bukan Admin ditolak', async () => {
    const A = (data) => OP.api({ auth: { uid: 'ADM' }, data });
    await fails(OP.api({ auth: { uid: 'U1' }, data: { op: 'senarai' } }), 'permission-denied');
    await fails(A({ op: 'had', had: 45 }), 'invalid-argument'); await fails(A({ op: 'awal', awal: 7 }), 'invalid-argument');
    expect((await A({ op: 'awal', awal: 10 })).awal === 10); await A({ op: 'awal', awal: 5 });
    expect((await A({ op: 'had', had: 30 })).had === 30);
    let L = await A({ op: 'senarai' }); const b2 = L.tunggu.find((x) => x.id === 'B2');
    expect(b2 && b2.minit === 40 && b2.batalDalam === 0 && b2.amaran && L.log.some((x) => x.id === 'B1'), JSON.stringify(L));
    expect(L.tunggu.find((x) => x.id === 'B3').batalDalam === null && !L.tunggu.find((x) => x.id === 'B5'), 'B3/B5');
    await A({ op: 'lanjut', id: 'B2' }); await OP.sapu(true); expect(await st('B2') === 'baru', 'dilanjutkan');
    NOW += 31 * 60e3; await OP.sapu(true); expect(await st('B2') === 'batal', 'tamat lanjutan');
    await ord('B7', { createdAt: NOW - 2 * 60e3 }); await A({ op: 'batal', id: 'B7' }); expect(await st('B7') === 'batal' && (await db.ref('orders/B7/cancelledBy').once('value')).val() === 'admin', 'B7');
    await fails(A({ op: 'batal', id: 'B4' }), 'failed-precondition');
    await A({ op: 'had', had: 60 });
  });
  await T('Rider ON/OFF di WhatsApp: Rider berdaftar sahaja; amaran job percuma kepada Rider bertugas (had 6/jam); OFF berhenti; digantung ditolak; suis MATI tiada kesan', async () => {
    NOW = myt(9); SENT.length = 0; const RP = '60123456000';
    await db.ref('riders').set({ R9: { approved: true, phone: '012-345 6000' }, R8: { approved: true, phone: '0129999999' }, R7: { approved: true, suspended: true, phone: '0127777777' } });
    expect(await wa('60111111111', 'on') !== 'rider-on', 'bukan Rider');
    F.riderBertugas = false; expect(await wa(RP, 'ON') !== 'rider-on'); F.riderBertugas = true;
    expect(await wa(RP, 'ON') === 'rider-on' && /BERTUGAS/.test(last()), last());
    expect(await wa('60127777777', 'on') === 'rider-gantung');
    expect(await WA.bertugas() === 1);
    SENT.length = 0; expect(await WA.amaranRider(['R9', 'R8', 'R7'], '🛵 Ada pesanan menunggu Rider!') === 1 && SENT.length === 1 && SENT[0].to === RP && /rider\.html/.test(last()), JSON.stringify(SENT));
    for (let i = 0; i < 8; i++) await WA.amaranRider(['R9'], 'x');
    expect(SENT.length === 6, 'had 6 sejam: ' + SENT.length);
    expect(await wa(RP, 'off') === 'rider-off' && !(await db.ref('wa/rider/R9').once('value')).val());
    NOW += 3600e3; SENT.length = 0; expect(await WA.amaranRider(['R9'], 'x') === 0, 'OFF tidak menerima');
    await db.ref('riders').set(null);
  });
  await T('Bot: BATAL / CANCLE membatalkan pesanan WhatsApp terakhir; tiada pesanan → dimaklumkan', async () => {
    await db.ref('orders').set(null); NOW = myt(12); SENT.length = 0;
    expect(await wa(P, 'batal') === 'batal-tiada' && /Tiada pesanan aktif/.test(last()));
    const sid = WA.sidOf(P); await ord('W1', { createdAt: NOW - 2 * 60e3 }); await db.ref('wa/os/' + sid).set('W1');
    expect(await wa(P, 'Cancle') === 'batal-ok' && await st('W1') === 'batal' && /dibatalkan/.test(last()), last());
    expect(BATAL.includes('W1'));
    await ord('W2', { riderUid: 'R1', status: 'diterima' }); await db.ref('wa/os/' + sid).set('W2');
    expect(await wa(P, 'CANCEL') === 'batal-claimed' && await st('W2') === 'diterima');
    await ord('W3', { paymentStatus: 'paid' }); await db.ref('wa/os/' + sid).set('W3');
    expect(await wa(P, 'batalkan pesanan') === 'batal-paid' && await st('W3') === 'baru' && /bayaran balik/.test(last()));
  });
  await T('Bot di luar waktu: lokasi & teks dijawab waktu operasi sekali (3 jam); BATAL tetap berfungsi', async () => {
    await db.ref('wa/s').set(null); NOW = myt(1); SENT.length = 0; const Q = '60198765432';
    expect(await waLoc(Q) === 'tutup' && /7 pagi – 7 malam/.test(last()), last());
    const n = SENT.length; expect(await wa(Q, 'hai') === 'tutup' && SENT.length === n);   // tidak diulang dalam 15 minit
    expect(!(await db.ref('wa/q').orderByChild('phone').equalTo(Q).once('value')).exists());
    expect(String(await wa(Q, 'batal')).startsWith('batal-'));
  });
  await T('Malam: soalan lazim & pendaftaran dijawab, aduan dapat bantuan & masuk Peti Masuk, tiada spam, tiada tempahan', async () => {
    await db.ref('wa/s').set(null); NOW = myt(22); SENT.length = 0; const M = '60177000111', N2 = '60177000222';
    expect(await wa(M, 'nak jadi rider') === 'tutup' && SENT.length === 1 && /rider/i.test(last()) && !/sedang berehat, tempahan/.test(last()), last());
    await wa(M, 'nak jadi rider'); expect(SENT.length === 1, 'soalan sama berulang');
    await wa(M, 'berapa caj?'); expect(SENT.length === 2 && /7 pagi – 7 malam/.test(last()) && /Caj/.test(last()), last());
    await wa(M, 'hai'); expect(SENT.length === 3 && /7 pagi – 7 malam/.test(last()), last()); await wa(M, 'hello'); expect(SENT.length === 3, 'spam');
    NOW += 16 * 60e3; await wa(M, 'hai'); expect(SENT.length === 4, 'selepas 15 minit dijawab semula');
    expect(SENT.every((x) => !x.text || x.text.body.length < 1500) && !(await db.ref('wa/q').orderByChild('phone').equalTo(M).once('value')).exists(), 'tiada entri');
    const n = SENT.length; await wa(N2, 'saya nak buat aduan'); expect(SENT.length > n, 'aduan dijawab');
    expect(Object.values((await db.ref('wa/q').orderByChild('phone').equalTo(N2).once('value')).val() || {}).filter((q) => q.ho).length === 1, 'Peti Masuk');
  });
  await T('Mesej batal auto kepada WhatsApp pelanggan jelas (tiada Rider 30 minit, tiada bayaran)', async () => {
    NOW = myt(13); SENT.length = 0; const sid = WA.sidOf('60111222333');
    await db.ref('wa/q/QX').set({ sid, phone: '60111222333', at: NOW }); await db.ref('wa/ord/X1').set({ q: 'QX', sid, at: NOW }); await db.ref('wa/last/' + sid).set(NOW);
    await WA.onOrder('X1', { status: 'baru' }, { status: 'batal', cancelledBy: 'sistem_tiada_rider', batalSebab: 'luar_waktu', batalJam: '7 pagi – 7 malam', ref: 'RKB-X1' });
    expect(SENT.some((b) => b.to === '60111222333' && /^Salam sejahtera BOSS 🙏\nMohon maaf sangat-sangat, tempahan BOSS dibuat di luar waktu Rider kami bertugas/.test(b.text.body) && /tiada sebarang bayaran dikenakan/.test(b.text.body) && /7 pagi – 7 malam\* setiap hari/.test(b.text.body)), JSON.stringify(SENT));
    SENT.length = 0; await db.ref('wa/ord/X2').set({ q: 'QX', sid, at: NOW });
    await WA.onOrder('X2', { status: 'baru' }, { status: 'batal', cancelledBy: 'sistem_tiada_rider', batalSebab: 'rider_sibuk', ref: 'RKB-X2' });
    expect(SENT.some((b) => /Rider kami semuanya sedang sibuk/.test(b.text.body) && /tempah semula/.test(b.text.body)), JSON.stringify(SENT));
    SENT.length = 0; await db.ref('wa/ord/X3').set({ q: 'QX', sid, at: NOW });
    await WA.onOrder('X3', { status: 'baru' }, { status: 'batal', cancelledBy: 'admin', ref: 'RKB-X3' });
    expect(SENT.some((b) => /mohon maaf sangat-sangat/.test(b.text.body) && /menghargai kepercayaan BOSS/.test(b.text.body) && /tiada sebarang bayaran/.test(b.text.body) && !/terpaksa kami batalkan —/.test(b.text.body)), JSON.stringify(SENT));
  });
  await T('Batal auto simpan sebab: tempahan luar waktu (1 pagi) → luar_waktu; dalam waktu (11 pagi) → rider_sibuk', async () => {
    NOW = myt(14); await ord('S1', { createdAt: myt(1) }); await ord('S2', { createdAt: myt(11) });
    await OP.batal('S1', 'sistem_tiada_rider'); await OP.batal('S2', 'sistem_tiada_rider');
    const a = (await db.ref('orders/S1').once('value')).val(), b = (await db.ref('orders/S2').once('value')).val();
    expect(a.batalSebab === 'luar_waktu' && /7 pagi – 7 malam/.test(a.batalJam) && b.batalSebab === 'rider_sibuk', JSON.stringify([a.batalSebab, b.batalSebab]));
  });
  for (const r of results) console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : ''));
  console.log('\nJUMLAH WAKTU OPERASI & BATAL: ' + results.filter((r) => r[0] === 'PASS').length + '/' + results.length + ' PASS');
  process.exit(results.every((r) => r[0] === 'PASS') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
