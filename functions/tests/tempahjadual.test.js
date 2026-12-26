/* Ujian 📅 TEMPAHAN BERJADUAL (tempahjadual.js + BATAL/batal pelanggan + mesej WhatsApp) — Firebase Emulator (demo-*, cuaca & Meta distub).
   Jalankan: FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 node functions/tests/tempahjadual.test.js */
'use strict';
const PROJECT = 'demo-myriderku', DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
const admin = require('firebase-admin'); admin.initializeApp({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
const db = admin.database();
const results = []; const expect = (c, m) => { if (!c) throw new Error(m || 'gagal'); };
const T = async (n, f) => { try { await f(); results.push(['PASS', n]); } catch (e) { results.push(['FAIL', n, e.message]); } };
const fails = async (p, code) => { try { await p; } catch (e) { if (!code || String(e.code || e.message).includes(code)) return; throw e; } throw new Error('sepatutnya gagal'); };
const F = { tempahJadual: true, waktuOperasi: true, batalTanpaRider: true, waBot: true, waPlus: true };
const feat = { isOn: async (k) => !!F[k] };
const myt = (d, h, m) => Date.UTC(2026, 11, d, h - 8, m || 0);
let NOW = myt(26, 8), WET = false, AKTIF = [], INGAT = [], TUKAR = [];
const isAdmin = (req) => !!(req.auth && req.auth.uid === 'ADM');
const OP = require('../operasi.js')(db, { feat, isAdmin, now: () => NOW });
const J = require('../tempahjadual.js')(db, { feat, isAdmin, now: () => NOW, jam: () => OP.jam(), hujan: async () => WET,
  kiraHujan: async (o) => ({ rain: true, rainFee: 2, price: o.fare + 2, riderPay: Math.round((o.fare + 2) * 80) / 100, need: Math.max(o.fare + 2 + (o.itemEst || 0), o.need || 0) }),
  onAktif: (id, h) => AKTIF.push([id, h]), ingat: (id, o, bila) => INGAT.push([id, bila]), onTukar: (id, bila) => TUKAR.push([id, bila]) });
const C = (data) => ({ auth: { uid: 'C1' }, data });
const ord = (id, at, o) => db.ref('orders/' + id).set(Object.assign({ status: 'jadual', customerUid: 'C1', createdAt: NOW, jadualAt: at, ref: 'RKB-' + id, pay: 'cash', fare: 5, price: 5, rain: false, rainFee: 0, need: 5, riderPay: 4 }, o));
const get = async (id) => (await db.ref('orders/' + id).once('value')).val();

(async () => {
  await db.ref().set(null);
  await T('Semak slot: ≥1 jam, ≤7 hari, :00/:30, dalam waktu operasi; Tunai sahaja; suis MATI ditolak', async () => {
    NOW = myt(26, 8);
    expect(await J.semak(myt(26, 8, 30)) !== '', 'kurang 1 jam');
    expect(await J.semak(myt(26, 9, 15)) !== '', 'bukan slot 30 minit');
    expect(await J.semak(myt(26, 19)) !== '', '7 malam = tutup');
    expect(await J.semak(myt(27, 6, 30)) !== '', 'sebelum buka');
    expect(await J.semak(myt(26, 8) + 8 * 864e5) !== '', 'lebih 7 hari');
    expect(await J.semak(myt(26, 10)) === '', 'Sabtu 10 pagi sah');
    expect(await J.semak(myt(27, 18, 30)) === '', 'esok 6:30 petang sah');
    expect(await J.untukOrder({ pay: 'cash' }) === null);
    const r = await J.untukOrder({ pay: 'cash', jadualAt: myt(26, 10) }); expect(r.jadualAt === myt(26, 10) && /Sabtu 26\/12, 10 pagi/.test(r.bila), r.bila);
    await fails(J.untukOrder({ pay: 'online', jadualAt: myt(26, 10) }), 'failed-precondition');
    await fails(J.untukOrder({ pay: 'cash', jadualAt: myt(26, 9, 15) }), 'invalid-argument');
    F.tempahJadual = false; await fails(J.untukOrder({ pay: 'cash', jadualAt: myt(26, 10) }), 'failed-precondition'); F.tempahJadual = true;
  });
  await T('Boleh jadualkan malam ini untuk esok (waktu tutup) — sah; tempahan biasa tetap ditolak semasa tutup', async () => {
    NOW = myt(26, 22); expect(await J.semak(myt(27, 7)) === '');
    await fails(OP.wajibBuka(), 'failed-precondition'); NOW = myt(26, 8);
  });
  await T('Tukar masa (pelanggan): sah → dikemas kini & Admin dimaklumkan; bukan pemilik/slot salah/kurang 30 minit ditolak; maks 5 kali', async () => {
    await ord('A1', myt(26, 11));
    const r = await J.api(C({ op: 'tukar', id: 'A1', at: myt(26, 10) })); expect(r.ok && (await get('A1')).jadualAt === myt(26, 10) && TUKAR.length === 1);
    await fails(J.api({ auth: { uid: 'X' }, data: { op: 'tukar', id: 'A1', at: myt(26, 12) } }), 'permission-denied');
    await fails(J.api(C({ op: 'tukar', id: 'A1', at: myt(26, 12, 10) })), 'invalid-argument');
    NOW = myt(26, 9, 40); await fails(J.api(C({ op: 'tukar', id: 'A1', at: myt(26, 12) })), 'failed-precondition'); NOW = myt(26, 8);
    await db.ref('orders/A1/jadualUbah').set(5); await fails(J.api(C({ op: 'tukar', id: 'A1', at: myt(26, 12) })), 'failed-precondition');
  });
  await T('Sapuan: 60 minit sebelum → peringatan sekali; 30 minit sebelum → aktif (status baru, createdAt=masa aktif), sekali sahaja', async () => {
    await ord('B1', myt(26, 12)); AKTIF = []; INGAT = [];
    NOW = myt(26, 10, 50); await J.aktifkan(true); expect(!INGAT.some((x) => x[0] === 'B1') && !AKTIF.some((x) => x[0] === 'B1'), 'terlalu awal');
    NOW = myt(26, 11, 1); await J.aktifkan(true); await J.aktifkan(true);
    expect(INGAT.filter((x) => x[0] === 'B1').length === 1 && (await get('B1')).status === 'jadual', 'peringatan sekali');
    NOW = myt(26, 11, 31); await J.aktifkan(true); await J.aktifkan(true);
    const o = await get('B1'); expect(o.status === 'baru' && o.createdAt === NOW && o.dibuatAt && o.price === 5 && !o.rain, JSON.stringify(o));
    expect(AKTIF.filter((x) => x[0] === 'B1').length === 1, 'aktif sekali');
  });
  await T('Hujan semasa pengaktifan: Tunai → caj RM2 (price, rainFee, riderPay, need) + jadualHujan; tiada hujan → harga asal', async () => {
    NOW = myt(26, 13); await ord('H1', myt(26, 13, 30), { itemEst: 20, need: 25 }); WET = true; AKTIF = [];
    await J.aktifkan(true); const o = await get('H1');
    expect(o.status === 'baru' && o.rain === true && o.rainFee === 2 && o.price === 7 && o.riderPay === 5.6 && o.need === 27 && o.jadualHujan === true, JSON.stringify(o));
    expect(AKTIF[0][1] === true); WET = false;
  });
  await T('Throttle sapuan malas: sekali seminit; suis MATI → tiada pengaktifan', async () => {
    NOW = myt(26, 14); await ord('T1', myt(26, 14, 30));
    F.tempahJadual = false; expect((await J.aktifkan()).off === true && (await get('T1')).status === 'jadual'); F.tempahJadual = true;
    await J.aktifkan(); expect((await get('T1')).status === 'baru');
    await ord('T2', myt(26, 14, 30)); expect((await J.aktifkan()).skip === true);
  });
  await T('Batal: pelanggan (customerCancelOrder) & BATAL WhatsApp/Admin (operasi.batal) dibenarkan untuk status jadual', async () => {
    NOW = myt(26, 8); await ord('BATAL1', myt(26, 15)); await ord('BATAL2', myt(26, 15));
    const r = await require('../customer.js').customerCancelOrder(db, 'C1', { orderId: 'BATAL1' });
    expect(r.ok && (await get('BATAL1')).status === 'batal');
    expect((await OP.batal('BATAL2', 'admin')) === 'ok' && (await get('BATAL2')).status === 'batal');
  });
  await T('Admin senarai: hanya status jadual, terdekat dahulu; bukan Admin ditolak', async () => {
    await ord('L2', myt(27, 9)); await ord('L1', myt(26, 16));
    await fails(J.api(C({ op: 'senarai' })), 'permission-denied');
    const r = await J.api({ auth: { uid: 'ADM' }, data: { op: 'senarai' } });
    const ids = r.senarai.map((x) => x.id); expect(ids.indexOf('L1') < ids.indexOf('L2') && !ids.includes('BATAL1') && !ids.includes('B1'), ids.join());
  });
  await T('Mesej WhatsApp/push: jadual & aktif (dengan caj hujan) — lembut, tiada formula/komisen', async () => {
    const fs = require('fs'), w = fs.readFileSync(__dirname + '/../wabot.js', 'utf8'), p = fs.readFileSync(__dirname + '/../push.js', 'utf8');
    expect(/dijadualkan/.test(w) && /kini \*aktif\*/.test(w) && /caj hujan \*RM2\*/.test(w) && /Tempahan dijadualkan/.test(p));
    expect(require('../tempahjadual.js').label(myt(26, 14, 30)) === 'Sabtu 26/12, 2:30 petang');
  });
  await T('Bot WhatsApp: "Tukar pukul 10 pagi ye" bagi tempahan berjadual → pautan tukar masa; tempahan biasa tidak terjejas', async () => {
    const SENT = [], fetchStub = async (u, o) => { SENT.push(JSON.parse(o.body)); return { ok: true, status: 200, json: async () => ({ messages: [{ id: 'x' }] }), text: async () => '' }; };
    const WA = require('../wabot.js')(db, { env: { WA_APP_SECRET: 's', WA_VERIFY_TOKEN: 'v', WA_ACCESS_TOKEN: 'tok', WA_PHONE_NUMBER_ID: '123' }, feat, isAdmin, fetch: fetchStub, now: () => NOW, operasi: OP });
    const P = '60124240000'; NOW = myt(26, 8); await ord('WAJ1', myt(26, 11)); await db.ref('wa/os/' + WA.sidOf(P)).set('WAJ1');
    const r = await WA.handle({ from: P, id: 'wamid.t1', type: 'text', text: { body: 'Tukar pukul 10 pagi ye' } }, { profile: { name: 'Ujian' } });
    const txt = (SENT[SENT.length - 1] || {}).text ? SENT[SENT.length - 1].text.body : '';
    expect(r === 'tukar-jadual' && /customer-track\.html\?id=WAJ1/.test(txt) && /Sabtu 26\/12, 11 pagi/.test(txt), r + ' ' + txt);
  });
  await T('Jarak carian Rider (Admin 5/10/15 km): 5 km → hanya Rider dekat; tiada Rider dalam 5 km → dibesarkan ke 15 km; bukan Admin/nilai salah ditolak', async () => {
    const D = require('../dispatch.js')(db, () => 'x', async () => false, null), now = Date.now();
    const rd = (lat) => ({ approved: true, online: true, lat, lng: 102.24, t: now, wallet: 100 });
    await db.ref('riders').set({ R3: rd(6.12 + 3 / 111), R9: rd(6.12 + 9 / 111) });
    await fails(OP.api(C({ op: 'radius', radius: 5 })), 'permission-denied');
    await fails(OP.api({ auth: { uid: 'ADM' }, data: { op: 'radius', radius: 4 } }), 'invalid-argument');
    await OP.api({ auth: { uid: 'ADM' }, data: { op: 'radius', radius: 5 } });
    expect((await OP.api({ auth: { uid: 'ADM' }, data: { op: 'senarai' } })).radius === 5);
    const o = { pick: { lat: 6.12, lng: 102.24 }, pay: 'cash', need: 5, vehicle: 'Motor' };
    await D.offer('RAD1', o); let c = (await db.ref('dispatch/RAD1/candidates').once('value')).val() || {};
    expect(c.R3 != null && c.R9 == null, JSON.stringify(c));
    await db.ref('riders/R3').remove(); await D.offer('RAD2', o); c = (await db.ref('dispatch/RAD2/candidates').once('value')).val() || {};
    expect(c.R9 != null, 'dibesarkan ke 15 km ' + JSON.stringify(c));
    for (const v of [3, 7]) expect((await OP.api({ auth: { uid: 'ADM' }, data: { op: 'radius', radius: v } })).radius === v);
    await db.ref('riders').set({ R2: rd(6.12 + 2 / 111), R6: rd(6.12 + 6 / 111) });
    await OP.api({ auth: { uid: 'ADM' }, data: { op: 'radius', radius: 3 } }); await D.offer('RAD3', o);
    c = (await db.ref('dispatch/RAD3/candidates').once('value')).val() || {}; expect(c.R2 != null && c.R6 == null, '3 km ' + JSON.stringify(c));
    await OP.api({ auth: { uid: 'ADM' }, data: { op: 'radius', radius: 15 } });
  });
  const pass = results.filter((r) => r[0] === 'PASS').length;
  for (const r of results) console.log(r[0], r[1], r[2] || '');
  console.log(`\n${pass}/${results.length} PASS`);
  process.exit(pass === results.length ? 0 : 1);
})();
