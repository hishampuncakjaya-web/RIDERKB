/* Ujian: 💬 Arahan Terus kepada Rider (arahan.js + chat.js + wabot.js) — Firebase Emulator sahaja, Meta & FCM distub.
   Jalankan: FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 node tests/arahan.test.js */
'use strict';
const PROJECT = 'demo-myriderku', DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
const admin = require('firebase-admin'); admin.initializeApp({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
const db = admin.database(), crypto = require('crypto');
let SENT = [], BUKA = true, NOW = Date.parse('2027-01-05T04:00:00Z'), n = 0, ROSAK = false;
const env = { WA_APP_SECRET: 's', WA_VERIFY_TOKEN: 'v', WA_ACCESS_TOKEN: 't', WA_PHONE_NUMBER_ID: '1' }, ADM = '60111111111';
let HIDUP = true, PUSH = []; const arahan = require('../arahan.js')(db, { now: () => NOW, isOn: async (k) => k === 'arahanRider' && HIDUP, push: async (u, r, m) => { PUSH.push({ u, r: r[0], m }); }, keWa: (...x) => M.keCust(...x), peserta: (id) => chat.peserta(id), simpan: (...x) => chat.simpan(...x) });
const chat = require('../chat.js')(db, (q) => q.auth.uid, () => false, arahan.baru);
const M = require('../wabot.js')(db, { env, now: () => NOW, isAdmin: () => true, arahan: arahan.dariWa, feat: { isOn: async (k) => k === 'waBot' || k === 'waPlus' },
  operasi: { status: async () => { if (ROSAK) throw new Error('ujian'); return { buka: BUKA, label: '7:00 pagi – 7:00 malam' }; }, tutupMsg: (l) => 'Kami berehat (' + l + ').', sapuMalas: async () => {}, batal: async () => 'ok', riderOnline: async () => 1 },
  fetch: async (u, o) => { const b = JSON.parse(o.body); SENT.push({ to: b.to, t: b.interactive ? b.interactive.body.text : b.text.body }); return { ok: true, status: 200, json: async () => ({}) }; } });
const R = []; const ok = (c, m) => { if (!c) throw new Error(m || 'gagal'); };
const T = async (nm, f) => { await db.ref().set(null); await db.ref('settings/waBot').set({ mode: 'balas', adm: ADM }); await db.ref('wa/last/' + M.sidOf(ADM)).set(NOW); BUKA = true; ROSAK = false; SENT = []; PUSH = []; HIDUP = true; try { await f(); R.push(1); console.log('PASS ', nm); } catch (e) { R.push(0); console.log('FAIL ', nm, '—', String(e.message).slice(0, 300)); } };
const P = '60123456789', teks = (b) => ({ type: 'text', text: { body: b } });
const hantar = async (m, jarak) => { NOW += jarak || 5000; const k = SENT.length; await M.handle(Object.assign({ from: P, id: 'w' + (++n) }, m), { profile: { name: 'Ujian' } }); const b = SENT.slice(k); return { cust: b.filter((x) => x.to === P).map((x) => x.t).join('\n'), adm: b.filter((x) => x.to === ADM).map((x) => x.t).join('\n'), n: b.filter((x) => x.to === P).length }; };
const peti = async () => Object.values((await db.ref('wa/q').once('value')).val() || {});
const sedia = async (o) => { const sid = M.sidOf(P); await db.ref('wa').update({ ['os/' + sid]: 'ORDER1', 'ord/ORDER1': { q: 'Q', sid }, 'q/Q': { sid, phone: P, n: 'asal', st: 'app', at: NOW } }); await db.ref('wa/last/' + sid).set(NOW); await db.ref('orders/ORDER1').set(Object.assign({ status: 'diterima', ref: 'RKB-1', customerUid: 'C1', riderUid: 'R1', price: 5, drop: { lat: 6, lng: 102 } }, o)); };
const v = async (p) => (await db.ref(p).once('value')).val(), kirim = (uid, t) => chat.chatSend({ auth: { uid }, data: { orderId: 'ORDER1', text: t } });
(async () => {
  await T('WhatsApp → app Rider: kad, sembang & notis; Admin tidak diganggu; harga/alamat/status kekal', async () => {
    await sedia(); const r = await hantar(teks('tolong letak di pondok pengawal')); ok(/masuk ke app Rider/.test(r.cust), r.cust); ok(!r.adm, 'Admin diganggu');
    const o = await v('orders/ORDER1'); ok(o.arahan.t === 'tolong letak di pondok pengawal' && o.status === 'diterima' && o.price === 5 && o.drop.lat === 6 && o.drop.lng === 102, JSON.stringify(o));
    ok(PUSH.length === 1 && PUSH[0].u === 'R1' && PUSH[0].r === 'rider' && /pondok/.test(PUSH[0].m.body) && /chat=ORDER1/.test(PUSH[0].m.url), JSON.stringify(PUSH)); ok((await peti()).some((q) => /pondok/.test(q.n)), 'tiada rekod Admin');
    const f = await chat.chatFetch({ auth: { uid: 'R1' }, data: { orderId: 'ORDER1' } }); ok(f.messages.length === 1 && f.messages[0].role === 'customer' && !f.messages[0].mine);
  });
  await T('Balasan Rider sampai ke WhatsApp tanpa pautan; pelanggan juga dapat notis app', async () => { await sedia(); await kirim('R1', 'Baik, 5 minit lagi http://jahat.test/x'); const s = SENT.filter((x) => x.to === P); ok(s.length === 1 && /Rider BOSS/.test(s[0].t) && /5 minit/.test(s[0].t) && !/jahat/.test(s[0].t), JSON.stringify(s)); ok(PUSH[0].u === 'C1' && /customer-track.*chat=1/.test(PUSH[0].m.url)); });
  await T('Tetingkap 24 jam tamat: tiada WhatsApp, sembang app tetap disimpan', async () => { await sedia(); await db.ref('wa/last/' + M.sidOf(P)).set(NOW - 25 * 3600e3); await kirim('R1', 'hai'); ok(!SENT.length); ok(Object.keys(await v('chats/ORDER1/m')).length === 1); });
  await T('Arahan sebelum ada Rider disimpan, dipaparkan selepas Rider menerima (sekali)', async () => {
    await sedia({ status: 'baru', riderUid: null }); const r = await hantar(teks('rumah pagar biru')); ok(/disimpan/.test(r.cust), r.cust); ok(!(await v('orders/ORDER1/arahan')) && !PUSH.length, 'terdedah awal');
    const b = await v('orders/ORDER1'), a = Object.assign({}, b, { status: 'diterima', riderUid: 'R1' }); await db.ref('orders/ORDER1').set(a); await arahan.onOrder('ORDER1', b, a); await arahan.onOrder('ORDER1', a, await v('orders/ORDER1')); ok(PUSH.length === 1 && PUSH[0].u === 'R1', JSON.stringify(PUSH)); ok((await v('orders/ORDER1/arahan/t')) === 'rumah pagar biru'); });
  await T('"terima kasih" tidak menutup arahan; notis tidak bertubi-tubi; sembang terbuka = senyap', async () => { await sedia(); await kirim('C1', 'letak tepi pintu'); NOW += 1000; await new Promise((x) => setTimeout(x, 850)); await kirim('C1', 'terima kasih'); ok(/letak tepi pintu\nterima kasih/.test(await v('orders/ORDER1/arahan/t'))); ok(PUSH.length === 1, 'notis=' + PUSH.length); NOW += 60e3; await db.ref('chats/ORDER1/seen/R1').set(NOW); await new Promise((x) => setTimeout(x, 850)); await kirim('C1', 'lagi'); ok(PUSH.length === 1, 'sembang terbuka'); });
  await T('Aduan, STATUS & "ok" kekal seperti biasa (tidak masuk ke app Rider)', async () => { await sedia(); let r = await hantar(teks('saya nak buat aduan')); ok(r.adm); r = await hantar(teks('status')); ok(/o|id=ORDER1/.test(r.cust)); await hantar(teks('ok')); ok(!(await v('chats/ORDER1')) && !PUSH.length); });
  await T('Suis MATI: cara lama (Peti Masuk Admin), tiada notis, sembang app masih berfungsi', async () => { HIDUP = false; await sedia(); const r = await hantar(teks('tolong letak di pondok')); ok(r.adm && !/app Rider/.test(r.cust), JSON.stringify(r)); await kirim('C1', 'hai'); ok(!PUSH.length && !(await v('orders/ORDER1/arahan'))); });
  await T('Pesanan selesai / orang luar: ditolak', async () => { await sedia(); let t = 0; await kirim('LAIN', 'x').catch(() => { t = 1; }); ok(t, 'orang luar'); await db.ref('orders/ORDER1').update({ status: 'selesai', completedAt: 1 }); ok((await arahan.dariWa('ORDER1', 'x')) === null); });
  await T('Pesanan kedai tanpa Rider: pesan masuk ke kedai', async () => { await sedia(); await db.ref('orders').set(null); await db.ref('mkIndex/ORDER1').set({ vendorUid: 'K1' }); await db.ref('vorders/K1/ORDER1').set({ status: 'diterima', customerUid: 'C1', ref: 'KDI-1' }); await db.ref('wa/ord/ORDER1/v').set('K1'); const r = await hantar(teks('kurang pedas ya')); ok(/app kedai/.test(r.cust), r.cust); ok(PUSH.length === 1 && PUSH[0].u === 'K1' && PUSH[0].r === 'vendor'); });
  console.log('\nJUMLAH ARAHAN: ' + R.reduce((a, b) => a + b, 0) + '/' + R.length + ' PASS'); process.exit(R.every(Boolean) ? 0 : 1);
})();
