/* Ujian: mesej pelanggan WhatsApp tidak menemui jalan buntu (wabot.js) — Firebase Emulator sahaja, Meta API distub.
   Jalankan: FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 node tests/wabot-buntu.test.js */
'use strict';
const PROJECT = 'demo-myriderku', DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
const admin = require('firebase-admin'); admin.initializeApp({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
const db = admin.database(), crypto = require('crypto');
let LAMA = [], SENT = [], BUKA = true, NOW = Date.parse('2027-01-05T04:00:00Z'), n = 0, ROSAK = false;
const env = { WA_APP_SECRET: 's', WA_VERIFY_TOKEN: 'v', WA_ACCESS_TOKEN: 't', WA_PHONE_NUMBER_ID: '1' }, ADM = '60111111111';
const M = require('../wabot.js')(db, { base: 'https://myriderku.com/', env, now: () => NOW, isAdmin: () => true, feat: { isOn: async (k) => k === 'waBot' || k === 'waPlus' },
  operasi: { status: async () => { if (ROSAK) throw new Error('ujian'); return { buka: BUKA, label: '7:00 pagi – 7:00 malam' }; }, tutupMsg: (l) => 'Kami berehat (' + l + ').', sapuMalas: async () => {}, batal: async () => 'ok', riderOnline: async () => 1 },
  fetch: async (u, o) => { const b = JSON.parse(o.body); if (/riderkb-fe7e1/.test(o.body)) LAMA.push(o.body); SENT.push({ to: b.to, t: b.interactive ? b.interactive.body.text : b.text.body }); return { ok: true, status: 200, json: async () => ({}) }; } });
const R = []; const ok = (c, m) => { if (!c) throw new Error(m || 'gagal'); };
const T = async (nm, f) => { await db.ref().set(null); await db.ref('settings/waBot').set({ mode: 'balas', adm: ADM }); await db.ref('wa/last/' + M.sidOf(ADM)).set(NOW); BUKA = true; ROSAK = false; SENT = []; try { await f(); R.push(1); console.log('PASS ', nm); } catch (e) { R.push(0); console.log('FAIL ', nm, '—', String(e.message).slice(0, 300)); } };
const P = '60123456789', teks = (b) => ({ type: 'text', text: { body: b } });
const hantar = async (m, jarak) => { NOW += jarak || 5000; const k = SENT.length; await M.handle(Object.assign({ from: P, id: 'w' + (++n) }, m), { profile: { name: 'Ujian' } }); const b = SENT.slice(k); return { cust: b.filter((x) => x.to === P).map((x) => x.t).join('\n'), adm: b.filter((x) => x.to === ADM).map((x) => x.t).join('\n'), n: b.filter((x) => x.to === P).length }; };
const peti = async () => Object.values((await db.ref('wa/q').once('value')).val() || {});
(async () => {
  await T('Mesej suara dijawab, direkod dan Admin dimaklumkan', async () => { const r = await hantar({ type: 'audio', audio: { id: 'a1', mime_type: 'audio/ogg' } }); ok(r.cust, 'tiada jawapan'); ok(r.adm, 'Admin tidak tahu'); ok((await peti()).some((q) => q.ho && q.med), 'tiada rekod'); });
  await T('Video & kenalan dijawab; reaksi emoji tidak mengganggu', async () => { ok((await hantar({ type: 'video', video: { id: 'v' } })).cust); ok(!(await hantar({ type: 'reaction', reaction: { emoji: '👍' } })).cust); });
  await T('Aduan pada mesej KEDUA memaklumkan Admin', async () => { await hantar(teks('hai')); const r = await hantar(teks('saya nak buat aduan')); ok(r.cust); ok(r.adm, 'Admin tidak tahu'); });
  await T('"Rider belum sampai" bukan dijawab dengan iklan tempahan', async () => { await hantar(teks('hai')); const r = await hantar(teks('kenapa rider belum sampai lagi')); ok(r.adm, 'Admin tidak tahu'); ok(!/Selepas BOSS tekan Sahkan/.test(r.cust), r.cust); });
  await T('Masalah dengan pesanan aktif → pautan jejak pesanan itu', async () => { await db.ref('orders/O1').set({ status: 'baru', ref: 'RKB-1' }); await db.ref('wa/os/' + M.sidOf(P)).set('O1'); const r = await hantar(teks('order saya lambat sangat')); ok(/customer-track\.html\?id=O1/.test(r.cust), r.cust); ok(r.adm); });
  await T('Nak makan → pautan kedai', async () => { const r = await hantar(teks('nak order nasi ayam')); ok(/customer-shop\.html/.test(r.cust), r.cust); });
  await T('Sapaan pertama memberi jalan tempah tanpa perlu kongsi lokasi', async () => { const r = await hantar(teks('hai')); ok(/customer\.html/.test(r.cust), r.cust); });
  await T('Pos ke negeri lain: pautan kaunter pos, dua bayaran jelas, tiada harga, Admin tidak diganggu', async () => {
    for (const x of ['boleh hantar barang ke negeri lain?', 'nak pos barang', 'boleh pos kuih ke johor', 'ada kurier tak', 'hantar barang ke sabah berapa', 'boleh hantar seluruh Malaysia ke']) for (const dulu of [false, true]) {
      await db.ref('wa').set(null); await db.ref('wa/last/' + M.sidOf(ADM)).set(NOW); if (dulu) await hantar(teks('hai'));
      const r = await hantar(teks(x)); ok(/customer\.html\?pos=1/.test(r.cust) && /dua bayaran berasingan/.test(r.cust) && !/RM\s?\d/.test(r.cust) && r.cust.length <= 1024 && !r.adm, x + ' → ' + r.cust); } });
  await T('Hantar tempatan & soalan lain tidak dijawab sebagai pos', async () => {
    for (const x of ['hantar barang ke pejabat', 'tolong ambil barang di pejabat pos', 'nak hantar parcel ke rumah kawan', 'nak order nasi ayam', 'berapa caj', 'nak jadi rider', 'kawasan mana ada']) {
      await db.ref('wa').set(null); await db.ref('wa/last/' + M.sidOf(ADM)).set(NOW); const r = await hantar(teks(x)); ok(r.cust && !/pos=1/.test(r.cust), x + ' → ' + r.cust); } });
  await T('Waktu operasi dijawab dengan waktu sebenar', async () => { const r = await hantar(teks('pukul berapa buka')); ok(/7:00 pagi/.test(r.cust), r.cust); });
  await T('Bot tak faham dua kali → serah kepada Admin, sekali sahaja', async () => { await hantar(teks('hai')); await hantar(teks('xyz satu')); const r = await hantar(teks('xyz dua')); ok(r.cust && r.adm, JSON.stringify(r)); const r2 = await hantar(teks('xyz tiga')); ok(!r2.adm, 'Admin diganggu berulang'); });
  await T('Admin tidak dibanjiri: aduan berulang dalam 10 minit = satu amaran', async () => { let a = 0; for (const x of ['barang rosak', 'salah barang', 'refund']) if ((await hantar(teks(x))).adm) a++; ok(a === 1, 'amaran=' + a); ok((await peti()).some((q) => /barang rosak/.test(q.n) && /refund/.test(q.n)), 'butiran hilang'); });
  await T('Waktu malam: suara & masalah tetap direkod, dijawab, Admin tahu', async () => { BUKA = false; const r = await hantar({ type: 'audio', audio: { id: 'a2' } }); ok(r.cust && r.adm, JSON.stringify(r)); NOW += 11 * 60e3; const k = await hantar(teks('duit saya belum pulang')); ok(k.cust && k.adm, JSON.stringify(k)); });
  await T('Mod LOKASI/DENGAR: bot diam tetapi Admin tetap tahu aduan', async () => { await db.ref('settings/waBot/mode').set('dengar'); const r = await hantar(teks('saya kena tipu')); ok(!r.cust); ok(r.adm); });
  await T('Ralat pelayan: pelanggan tetap dijawab & mesej direkod', async () => { ROSAK = true; const body = { entry: [{ changes: [{ value: { contacts: [], messages: [Object.assign({ from: P, id: 'rosak1' }, teks('hai'))] } }] }] }, raw = Buffer.from(JSON.stringify(body)); let code; const err = console.error; console.error = () => {}; await M.hook({ method: 'POST', headers: { 'x-hub-signature-256': 'sha256=' + crypto.createHmac('sha256', 's').update(raw).digest('hex') }, rawBody: raw }, { status(c) { code = c; return this; }, send() { return this; } }); console.error = err; ok(code === 200); ok(SENT.some((x) => x.to === P), 'pelanggan senyap'); ok((await peti()).some((q) => /hai/.test(q.n)), 'mesej hilang'); });
  await T('Soalan biasa tidak tersalah jadi aduan', async () => { for (const x of ['berapa lama sampai', 'macam mana nak tempah', 'nak jadi rider', 'terima kasih', 'boleh hantar barang ke pejabat?']) { await db.ref('wa').set(null); await db.ref('wa/last/' + M.sidOf(ADM)).set(NOW); const r = await hantar(teks(x)); ok(r.cust, x + ': senyap'); ok(!r.adm, x + ': ' + r.adm); } });
  await T('Semua pautan guna alamat rasmi myriderku.com, tiada alamat lama', async () => { const J = []; for (const x of ['nak buka kedai', 'nak jadi rider', 'nak pos barang', 'nak order nasi ayam', 'berapa caj', 'hai', 'menu', 'jemput Kedai Ujian']) { await db.ref('wa').set(null); J.push((await hantar(teks(x))).cust); } ok(J.join(' ').includes('https://myriderku.com/'), 'tiada pautan'); ok(!LAMA.length, LAMA[0]); const sx = require('fs').readFileSync(__dirname + '/../index.js', 'utf8'); ok(/require\("\.\/wabot"\)\(db, \{ base: /.test(sx), 'index.js tidak menghantar base'); });
  await T('Dokumen peribadi: diarah muat naik dalam app, bukan chat; tempahan biasa tidak terjejas', async () => {
    const rs = async () => { await db.ref('wa').set(null); await db.ref('wa/last/' + M.sidOf(ADM)).set(NOW); }, DOK = /myriderku\.com\/pengesahan\.html/;
    for (const x of ['macam mana nak hantar gambar IC', 'boleh bagi mykad kat sini', 'lesen saya hantar mana nak daftar rider', 'ini ic saya']) { await rs(); const r = await hantar(teks(x)); ok(DOK.test(r.cust) && /bukan dalam chat/.test(r.cust) && r.cust.length <= 1024, x + ' → ' + r.cust); }
    for (const x of ['ic saya tertinggal tolong ambilkan', 'hantar lesen ke rumah mak', 'nak hantar dokumen ke pejabat', 'nak pesan ice cream', 'basic menu ada']) { await rs(); const r = await hantar(teks(x)); ok(r.cust && !DOK.test(r.cust), x + ' → ' + r.cust); }
    await rs(); await hantar(teks('nak jadi rider')); let r = await hantar({ type: 'image', image: { id: 'i1', mime_type: 'image/jpeg' } }); ok(DOK.test(r.cust), 'gambar calon → ' + r.cust); ok(r.adm, 'Admin tidak tahu'); ok(!JSON.stringify(await peti()).includes('"i1"'), 'rujukan gambar kad disimpan');
    await rs(); r = await hantar({ type: 'image', image: { id: 'i2', caption: 'IC depan' } }); ok(DOK.test(r.cust), r.cust);
    await rs(); r = await hantar({ type: 'image', image: { id: 'i3' } }); ok(r.cust && !DOK.test(r.cust), 'gambar biasa → ' + r.cust); });
  await T('Calon mengulang ayat sama: dibantu langkah demi langkah, kemudian Admin dimaklumkan, tiada spam', async () => {
    await db.ref('wa').set(null); await db.ref('wa/last/' + M.sidOf(ADM)).set(NOW); const x = 'Assalamualaikum, saya berminat untuk menjalani temuduga sebagai Rider MYRIDERKU', R = [];
    for (let i = 0; i < 5; i++) { NOW += 5e3; R.push(await hantar(teks(x))); }
    ok(/rider\.html/.test(R[0].cust), R[0].cust); ok(/1️⃣/.test(R[1].cust) && /dalam app/.test(R[1].cust) && R[1].cust.length <= 1024, 'kedua: ' + R[1].cust); ok(R[2].cust && R[2].adm, 'ketiga: Admin'); ok(!R[3].cust && !R[3].adm && !R[4].cust, 'spam');
    ok(!/fe7e1/.test(R[0].cust + R[1].cust), 'alamat lama'); });
  await T('Soalan group: dijawab Komuniti, bukan langkah tempahan', async () => {
    for (const x of ['Ade group whatsapp', 'ada group rider tak', 'link group']) { await db.ref('wa').set(null); await db.ref('wa/last/' + M.sidOf(ADM)).set(NOW); const r = await hantar(teks(x)); ok(/komuniti\.html/.test(r.cust) && !/Hantar lokasi/.test(r.cust), x + ' → ' + r.cust); }
    await db.ref('wa').set(null); await db.ref('wa/last/' + M.sidOf(ADM)).set(NOW); const r = await hantar(teks('nak hantar barang untuk group surau')); ok(!/komuniti\.html/.test(r.cust), r.cust); });
  await T('PERJALANAN PENUH: hai → ambil → hantar → pautan → tempah → Rider → selesai → tempah lagi', async () => {
    const sid = M.sidOf(P), loc = (a, b) => ({ type: 'location', location: { latitude: a, longitude: b } });
    const ubah = async (a) => { const b = (await db.ref('orders/PJ').once('value')).val(), c = Object.assign({}, b, a); await db.ref('orders/PJ').set(c); NOW += 60e3; const k = SENT.length; await M.onOrder('PJ', b, c); return SENT.slice(k).filter((x) => x.to === P).map((x) => x.t).join('\n'); };
    let r = await hantar(teks('hai')); ok(/Hantar lokasi/.test(r.cust), '1 sapaan');
    r = await hantar(loc(6.12, 102.23)); ok(/DIHANTAR/.test(r.cust), '2 ambil');
    r = await hantar(loc(6.13, 102.25)); const u = /https:\S+customer\.html\?\S+/.exec(r.cust); ok(u, '3 pautan'); const w = new URL(u[0]).searchParams.get('w'); ok(w, '3 w');
    r = await hantar(teks('2 nasi ayam')); ok((await peti()).some((q) => /2 nasi ayam/.test(q.n)), '4 nota');
    await db.ref('orders/PJ').set({ status: 'baru', ref: 'RKB-9', customerUid: 'C1' }); NOW += 60e3;
    ok((await M.sambung({ auth: { uid: 'C1' }, data: { orderId: 'PJ', w } })).ok, '5 sambung'); ok(!(await M.sambung({ auth: { uid: 'LAIN' }, data: { orderId: 'PJ', w } })).ok, '5 orang lain');
    r = await hantar(teks('bila rider sampai')); ok(/mencarikan Rider/.test(r.cust) && /id=PJ/.test(r.cust) && !/Hantar lokasi/.test(r.cust), '6 ' + r.cust);
    ok(/Rider/.test(await ubah({ status: 'diterima' })), '7 diterima'); ok(/tiba/.test(await ubah({ arrivedAt: 1 })), '8 tiba'); ok(await ubah({ status: 'diambil' }), '9 diambil');
    r = await hantar(teks('status')); ok(/sedang dihantar/.test(r.cust), '10 ' + r.cust);
    r = await hantar(teks('tolong letak di pondok pengawal')); ok(r.cust && r.adm, '11 arahan semasa penghantaran'); ok(!(await hantar(teks('ok'))).cust, '12 ok');
    const akhir = await ubah({ status: 'selesai' }); ok(/penilaian/.test(akhir), '13 selesai'); ok(!/🤲|insya|alhamdulillah|rezeki/i.test(akhir), '13 agama');
    NOW += 3600e3; r = await hantar(teks('nak hantar barang')); ok(/Hantar lokasi/.test(r.cust), '14 tempah lagi: ' + r.cust);
  });
  await T('Tempah terus dalam app dari sapaan → status tetap sampai ke WhatsApp', async () => { const r = await hantar(teks('hai')), u = /https:\S+customer\.html\?\S+/.exec(r.cust); const w = new URL(u[0]).searchParams.get('w'); ok(w, u[0]); await db.ref('orders/A1').set({ status: 'baru', customerUid: 'C2' }); ok((await M.sambung({ auth: { uid: 'C2' }, data: { orderId: 'A1', w } })).ok); const k = SENT.length; await M.onOrder('A1', { status: 'baru' }, { status: 'diterima' }); ok(SENT.slice(k).some((x) => x.to === P)); });
  await T('PESANAN KEDAI: pautan → pesan → diterima → siap → Rider → selesai, semua ke WhatsApp', async () => {
    const sid = M.sidOf(P), w = (x) => new URL(/https:\S+customer-shop\.html\?\S+/.exec(x)[0]).searchParams.get('w');
    let r = await hantar(teks('nak order nasi ayam')); const w1 = w(r.cust); ok(w1, 'tiada w: ' + r.cust);
    await db.ref('vshops/K1').set({ name: 'Kedai Ujian' }); await db.ref('vorders/K1/V1').set({ status: 'baru', ref: 'KDI-V1', customerUid: 'C1', pay: 'online', notes: '[HANTAR] x' });
    ok(!(await M.sambung({ auth: { uid: 'LAIN' }, data: { orderId: 'V1', w: w1, v: 'K1' } })).ok, 'orang lain'); ok(!(await M.sambung({ auth: { uid: 'C1' }, data: { orderId: 'V1', w: w1, v: 'K2' } })).ok, 'kedai lain');
    SENT = []; ok((await M.sambung({ auth: { uid: 'C1' }, data: { orderId: 'V1', w: w1, v: 'K1' } })).ok, 'sambung'); ok(/v=K1&o=V1/.test(SENT[0].t) && !/RM/.test(SENT[0].t), SENT[0].t);
    const ubah = async (a, v) => { const ref = db.ref('vorders/' + (v || 'K1') + '/V1'), b = (await ref.once('value')).val(), c = Object.assign({}, b, a); await ref.set(c); const k = SENT.length; await M.onVorder(v || 'K1', 'V1', b, c); return SENT.slice(k).filter((x) => x.to === P).map((x) => x.t).join('|'); };
    ok((await peti()).some((q) => q.ord === 'V1' && q.st === 'app'), 'pesanan masuk Peti Masuk'); r = await hantar(teks('status')); ok(/pengesahan kedai/.test(r.cust) && /o=V1/.test(r.cust), r.cust);
    ok(/KEDAI UJIAN/.test(await ubah({ status: 'diterima' })), 'diterima'); ok(!(await ubah({ x: 1 })), 'tiada status baharu = senyap'); ok(/siap/i.test(await ubah({ status: 'siap' })), 'siap');
    const k = SENT.length; await M.onOrder('V1', null, { status: 'baru', marketplace: true }); await M.onOrder('V1', { status: 'baru' }, { status: 'diambil', marketplace: true }); ok(SENT.slice(k).filter((x) => x.to === P).length === 1, 'rider diambil');
    const k2 = SENT.length; await M.onOrder('V1', { status: 'diambil' }, { status: 'batal', cancelledBy: 'admin', marketplace: true }); ok(!SENT.slice(k2).some((x) => /tiada sebarang bayaran/.test(x.t)), 'dakwaan bayaran palsu');
    r = await hantar(teks('batal')); ok(/o=V1/.test(r.cust) && !/telah \*dibatalkan/.test(r.cust), 'batal: ' + r.cust);
    const k3 = SENT.length; await M.onOrder('V1', { status: 'diambil' }, { status: 'selesai', marketplace: true }); await ubah({ status: 'selesai' }); ok(SENT.slice(k3).filter((x) => x.to === P).length === 1, 'selesai sekali sahaja');
    r = await hantar(teks('nak order nasi ayam'), 3 * 3600e3); ok(w(r.cust) && w(r.cust) !== w1, 'pesanan kedua perlu rekod baharu');
  });
  await T('Melihat kedai pada waktu malam tidak menyemakkan Peti Masuk, tetapi pautan tetap bersambung', async () => { BUKA = false; const r = await hantar(teks('nak makan')); const u = /https:\S+customer-shop\.html\?\S+/.exec(r.cust); ok(u, r.cust); const w = new URL(u[0]).searchParams.get('w'); ok(w); ok(!(await peti()).length, 'rekod kosong'); await db.ref('vorders/K1/V9').set({ status: 'baru', customerUid: 'C1' }); ok((await M.sambung({ auth: { uid: 'C1' }, data: { orderId: 'V9', w, v: 'K1' } })).ok); ok((await peti()).length === 1); });
  await T('PESANAN KEDAI ditolak / batal: jujur tentang bayaran; ambil sendiri tiada Rider', async () => {
    for (const [o, st, rx, tak] of [[{ pay: 'online', notes: '[HANTAR] ' }, 'ditolak', /bantu semak bayaran/, /tiada sebarang bayaran/], [{ pay: 'cash', notes: '[HANTAR] ' }, 'batal', /dibatalkan/, /bayaran/], [{ pay: 'cash', notes: '[AMBIL SENDIRI] ' }, 'siap', /singgah ambil|datang mengambil/, /Rider/]]) {
      await db.ref('wa').set({ last: { [M.sidOf(P)]: NOW }, q: { Q: { sid: M.sidOf(P), phone: P } }, ord: { V2: { q: 'Q', sid: M.sidOf(P), v: 'K1' } } }); SENT = [];
      await M.onVorder('K1', 'V2', Object.assign({ status: 'baru' }, o), Object.assign({ status: st }, o)); ok(SENT.length === 1 && rx.test(SENT[0].t) && !tak.test(SENT[0].t), st + ': ' + JSON.stringify(SENT)); }
    SENT = []; await M.onVorder('LAIN', 'V2', { status: 'baru' }, { status: 'siap' }); ok(!SENT.length, 'kedai lain');
  });
  await T('Batal selepas tempah → disahkan kepada pelanggan', async () => { await db.ref('orders/B1').set({ status: 'baru', ref: 'B' }); await db.ref('wa/os/' + M.sidOf(P)).set('B1'); ok(/dibatalkan/.test((await hantar(teks('batal'))).cust)); });
  await db.ref().set(null); console.log('JUMLAH: ' + R.filter(Boolean).length + '/' + R.length + ' PASS'); process.exit(R.every(Boolean) ? 0 : 1);
})();
