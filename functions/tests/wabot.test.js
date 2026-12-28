/* Ujian BOT WHATSAPP TEMPAHAN (wabot.js) — Firebase Emulator (projek demo-*, TIADA produksi; Meta API distub).
   Jalankan: FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 node functions/tests/wabot.test.js */
'use strict';
const PROJECT = 'demo-myriderku', DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
const crypto = require('crypto');
const admin = require('firebase-admin'); admin.initializeApp({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
const db = admin.database();
const results = []; const expect = (c, m) => { if (!c) throw new Error(m || 'gagal'); };
const T = async (n, f) => { try { await f(); results.push(['PASS', n]); } catch (e) { results.push(['FAIL', n, e.message]); } };
const fails = async (p, code) => { try { await p; } catch (e) { if (!code || String(e.code || e.message).includes(code)) return; throw e; } throw new Error('sepatutnya gagal'); };
let FLAG = false, PLUS = false, JN = false; const SENT = [];
const env = { WA_APP_SECRET: 'rahsia-ujian', WA_VERIFY_TOKEN: 'sahkan-ujian', WA_ACCESS_TOKEN: 'tok', WA_PHONE_NUMBER_ID: '123' };
let FAIL = null;
const fetchStub = async (url, o) => { const b = JSON.parse(o.body); if (b.interactive) { b.btn = b.interactive.type; b.text = { body: b.interactive.body.text }; } SENT.push(b); if (FAIL) { const f = FAIL; FAIL = null; return { ok: false, status: 400, json: async () => f }; } return { ok: true, status: 200 }; };
const ADMIN = (req) => !!(req.auth && req.auth.uid === 'ADM');
const M = require('../wabot.js')(db, { env, feat: { isOn: async (k) => (k === 'waBot' && FLAG) || (k === 'waPlus' && PLUS) || (JN && (k === 'notisJemput' || k === 'jemputDekat')) }, isAdmin: ADMIN, fetch: fetchStub });
const res = () => { const r = { code: 0, body: '' }; r.status = (c) => { r.code = c; return r; }; r.send = (b) => { r.body = b; return r; }; return r; };
let N = 0;
const msg = (from, m) => ({ object: 'whatsapp_business_account', entry: [{ changes: [{ value: { contacts: [{ wa_id: from, profile: { name: 'Pelanggan Ujian' } }], messages: [Object.assign({ from, id: 'wamid.' + (++N), timestamp: '1' }, m)] } }] }] });
const post = async (body, opt) => { opt = opt || {}; const raw = Buffer.from(JSON.stringify(body)); const sig = 'sha256=' + crypto.createHmac('sha256', opt.secret || env.WA_APP_SECRET).update(raw).digest('hex'); const r = res(); await M.hook({ method: 'POST', rawBody: raw, headers: { 'x-hub-signature-256': opt.nosig ? undefined : sig } }, r); return r; };
const call = (uid, data) => M.api({ auth: { uid }, data });
const P = '60123456789';
(async () => {
  await db.ref().set(null);
  await T('GET pengesahan Meta: token betul → challenge; salah → 403', async () => {
    let r = res(); await M.hook({ method: 'GET', query: { 'hub.mode': 'subscribe', 'hub.verify_token': 'sahkan-ujian', 'hub.challenge': '777' } }, r); expect(r.code === 200 && r.body === '777');
    r = res(); await M.hook({ method: 'GET', query: { 'hub.mode': 'subscribe', 'hub.verify_token': 'salah', 'hub.challenge': '777' } }, r); expect(r.code === 403);
  });
  await T('Tandatangan tiada / palsu → 401, tiada data ditulis', async () => {
    FLAG = true; expect((await post(msg(P, { type: 'text', text: { body: 'hai' } }), { nosig: true })).code === 401);
    expect((await post(msg(P, { type: 'text', text: { body: 'hai' } }), { secret: 'palsu' })).code === 401);
    expect(!(await db.ref('wa').once('value')).exists());
  });
  await T('Suis OFF → 200 tetapi tiada apa-apa disimpan', async () => {
    FLAG = false; const r = await post(msg(P, { type: 'location', location: { latitude: 6.1, longitude: 102.2 } })); expect(r.code === 200 && r.body === 'off');
    expect(!(await db.ref('wa').once('value')).exists()); FLAG = true;
  });
  await T('Lokasi AMBIL → HANTAR → nota masuk Peti Masuk (mod dengar: bot tidak membalas)', async () => {
    await call('ADM', { op: 'mod', v: 'dengar' });
    await post(msg(P, { type: 'location', location: { latitude: 6.125401, longitude: 102.238102, name: 'Pasar Siti Khadijah' } }));
    await post(msg(P, { type: 'location', location: { latitude: 6.13, longitude: 102.25, address: 'Jalan Hospital' } }));
    await post(msg(P, { type: 'text', text: { body: '2 bungkus nasi kerabu, bayar online' } }));
    const r = await call('ADM', { op: 'senarai' }); const q = r.rows[0];
    expect(r.rows.length === 1 && q.phone === P && q.pk.lat === 6.125401 && q.dk.lng === 102.25 && /nasi kerabu/.test(q.n) && q.pay === 'online' && q.st === 'baru', JSON.stringify(r.rows));
    expect(/customer\.html\?pk=6\.125401%2C102\.238102/.test(q.link) && /src=wa/.test(q.link), q.link);
    expect(SENT.length === 0, 'mod dengar tidak sepatutnya membalas'); expect(r.ready === true && r.mode === 'dengar');
  });
  await T('Mesej sama dihantar semula oleh Meta → diabaikan (idempoten)', async () => {
    const b = msg(P, { type: 'text', text: { body: 'ulang' } }); await post(b); await post(b);
    const q = (await call('ADM', { op: 'senarai' })).rows[0]; expect((q.n.match(/ulang/g) || []).length === 1, q.n);
  });
  await T('Mod balas: bot menyapa & membimbing langkah demi langkah', async () => {
    await call('ADM', { op: 'mod', v: 'balas' }); const P2 = '60199999999';
    await post(msg(P2, { type: 'text', text: { body: 'nak hantar barang' } })); expect(SENT.length === 1 && /DIAMBIL/.test(SENT[0].text.body) && SENT[0].btn === 'location_request_message' && SENT[0].to === P2, 'sapaan + butang Hantar lokasi');
    await post(msg(P2, { type: 'location', location: { latitude: 3.1, longitude: 101.6 } })); expect(/DIHANTAR/.test(SENT[1].text.body) && SENT[1].btn === 'location_request_message', 'minta HANTAR + butang');
    await post(msg(P2, { type: 'location', location: { latitude: 3.2, longitude: 101.7 } })); expect(/customer\.html\?pk=3\.1/.test(SENT[2].text.body), 'auto pautan'); expect((await call('ADM', { op: 'senarai' })).rows.find((x) => x.phone === P2).st === 'dihantar');
    expect(!/RM\s?\d/.test(SENT.map((x) => x.text.body).join(' ')), 'bot tidak boleh menyebut harga');
  });
  await T('Bot memujuk: sapaan selepas pautan → pautan diulang; soalan harga/bayar dijawab tanpa angka; tiada spam', async () => {
    const P2 = '60199999999', n0 = SENT.length;
    await post(msg(P2, { type: 'text', text: { body: 'Salam' } })); expect(SENT.length === n0 + 1 && /customer\.html\?pk=3\.1/.test(SENT[n0].text.body), 'sapaan → pautan');
    await post(msg(P2, { type: 'text', text: { body: 'salam' } })); expect(SENT.length === n0 + 1, 'sapaan berulang tidak dispam');
    await post(msg(P2, { type: 'text', text: { body: 'berapa harga nya?' } })); expect(SENT.length === n0 + 2 && /dipaparkan dalam app SEBELUM/.test(SENT[n0 + 1].text.body), 'jawapan caj');
    await post(msg(P2, { type: 'text', text: { body: 'boleh bayar online?' } })); expect(SENT.length === n0 + 3 && /Bayar Online/.test(SENT[n0 + 2].text.body), 'jawapan bayar');
    const P3 = '60191111111'; await post(msg(P3, { type: 'text', text: { body: 'berapa caj hantar barang' } })); expect(/Salam sejahtera/.test(SENT[n0 + 3].text.body) && /SEBELUM/.test(SENT[n0 + 3].text.body), 'teks pertama: sapa + jawab');
    await post(msg(P3, { type: 'location', location: { latitude: 5.1, longitude: 100.1 } })); await post(msg(P3, { type: 'text', text: { body: 'ok' } })); expect(/DIHANTAR/.test(SENT[SENT.length - 1].text.body), 'selepas AMBIL: ingatkan HANTAR');
    expect(!/RM\s?\d/.test(SENT.slice(n0).map((x) => x.text.body).join(' ')), 'tiada harga rekaan');
    const P4 = '60192222222'; await post(msg(P4, { type: 'text', text: { body: 'hai' } })); await post(msg(P4, { type: 'text', text: { body: 'boleh terangkan?' } }));
    expect(/Caranya mudah/.test(SENT[SENT.length - 1].text.body), 'terangkan → cara guna');
    FAIL = { error: { code: 190, message: 'Invalid OAuth access token' } }; await post(msg(P4, { type: 'text', text: { body: 'macam mana bayar' } }));
    const e4 = (await call('ADM', { op: 'senarai' })).rows.find((x) => x.phone === P4).err || ''; expect(/#190/.test(e4), 'gagal balas direkod: ' + e4);
  });
  await T('Butang Hantar lokasi: jika tidak disokong → hantar semula teks biasa; masalah token tidak diulang', async () => {
    const P6 = '60194444444', n0 = SENT.length;
    FAIL = { error: { code: 131009, message: 'Parameter value is not valid' } }; await post(msg(P6, { type: 'text', text: { body: 'hai' } }));
    expect(SENT.length === n0 + 2 && SENT[n0].btn && !SENT[n0 + 1].btn && /DIAMBIL/.test(SENT[n0 + 1].text.body), 'sandaran teks');
  });
  await T('Admin Balas dari nombor rasmi: dihantar, direkod; ditolak selepas 24 jam / teks kosong', async () => {
    FAIL = null; const P7 = '60195555555'; await post(msg(P7, { type: 'text', text: { body: 'saya nak buat aduan' } }));
    const row = (await call('ADM', { op: 'senarai' })).rows.find((x) => x.phone === P7); expect(row && row.lastIn, 'lastIn');
    const n0 = SENT.length, r = await call('ADM', { op: 'balas', id: row.id, teks: 'Baik, saya bantu sekarang.' });
    expect(r.ok && SENT.length === n0 + 1 && SENT[n0].to === P7 && SENT[n0].text.body === 'Baik, saya bantu sekarang.', 'hantar');
    const q = (await db.ref('wa/q/' + row.id).once('value')).val(); expect(Object.values(q.bl || {})[0].teks === 'Baik, saya bantu sekarang.' && !q.ho, 'direkod');
    let e0 = ''; try { await call('ADM', { op: 'balas', id: row.id, teks: '  ' }); } catch (e) { e0 = e.message; } expect(/Tulis/.test(e0), 'kosong ditolak');
    await db.ref('wa/last/' + row.sid).set(Date.now() - 25 * 3600e3);
    const r2 = await call('ADM', { op: 'balas', id: row.id, teks: 'hai' }); expect(r2.ok === false && /24 jam/.test(r2.why) && SENT.length === n0 + 1, '24 jam');
  });
  await T('Entri Selesai / pautan lama → sapaan baharu dengan butang, bukan pautan lama', async () => {
    FAIL = null; const P8 = '60196666666';
    await post(msg(P8, { type: 'location', location: { latitude: 6.1, longitude: 102.2 } })); await post(msg(P8, { type: 'location', location: { latitude: 6.11, longitude: 102.21 } }));
    const row = (await call('ADM', { op: 'senarai' })).rows.find((x) => x.phone === P8); await call('ADM', { op: 'selesai', id: row.id });
    const n0 = SENT.length; await post(msg(P8, { type: 'text', text: { body: 'hai' } }));
    expect(SENT.length === n0 + 1 && /Selamat datang/.test(SENT[n0].text.body) && SENT[n0].btn && !/pk=/.test(SENT[n0].text.body), 'sapaan baharu');
    const rows = (await call('ADM', { op: 'senarai' })).rows.filter((x) => x.phone === P8); expect(rows.length === 2, 'entri baharu dicipta');
  });
  await T('Kes perlu keputusan: bot minta telefon pemilik (nombor dari tetapan); nombor tidak sah ditolak', async () => {
    FAIL = null; let e0 = ''; try { await call('ADM', { op: 'tel', v: '12ab' }); } catch (e) { e0 = e.message; } expect(/tidak sah/.test(e0), 'tolak');
    await call('ADM', { op: 'tel', v: '011-3990 0099' }); expect((await call('ADM', { op: 'senarai' })).tel === '01139900099', 'simpan');
    const n0 = SENT.length; await post(msg('60197777777', { type: 'text', text: { body: 'saya nak refund' } }));
    expect(SENT.length === n0 + 1 && /panggilan telefon biasa/.test(SENT[n0].text.body) && /011-3990 0099/.test(SENT[n0].text.body), 'minta telefon');
    await call('ADM', { op: 'tel', v: '' });
  });
  await T('Calon rider → pautan pendaftaran Rider rasmi (bukan temuduga dalam chat)', async () => {
    FAIL = null; const n0 = SENT.length; await post(msg('60198888888', { type: 'text', text: { body: 'saya nak jadi rider' } }));
    expect(SENT.length === n0 + 1 && /rider\.html/.test(SENT[n0].text.body) && /Daftar rider baru/.test(SENT[n0].text.body), 'pautan daftar');
    const n1 = SENT.length; await post(msg('60198888889', { type: 'text', text: { body: 'bila rider sampai?' } })); expect(!/rider\.html/.test(SENT[n1].text.body), 'soalan masa bukan calon');
  });
  await T('Calon vendor → pendaftaran Vendor rasmi; kerjasama/affiliate → minta telefon pemilik', async () => {
    FAIL = null; await call('ADM', { op: 'tel', v: '0123456789' });
    const n0 = SENT.length; await post(msg('60191212121', { type: 'text', text: { body: 'saya nak buka kedai dalam app' } }));
    expect(SENT.length === n0 + 1 && /vendor\.html/.test(SENT[n0].text.body) && !/Hantar lokasi/.test(SENT[n0].text.body), 'pautan vendor');
    const n1 = SENT.length; await post(msg('60191313131', { type: 'text', text: { body: 'nak bincang kerjasama iklan' } }));
    expect(/panggilan telefon biasa/.test(SENT[n1].text.body), 'kerjasama → telefon');
    await call('ADM', { op: 'tel', v: '' });
  });
  await T('WhatsApp Plus: ULANG, MENU kedai, gambar, status pesanan, amaran pemilik (tiada harga)', async () => {
    FAIL = null; await call('ADM', { op: 'mod', v: 'lokasi' }); PLUS = true; const P5 = '60166600002';
    await post(msg(P5, { type: 'location', location: { latitude: 3.3, longitude: 101.3, name: 'Rumah' } }));
    await post(msg(P5, { type: 'location', location: { latitude: 3.4, longitude: 101.4, name: 'Pejabat' } }));
    const L1 = SENT[SENT.length - 1].text.body; expect(/&w=-/.test(L1) || /[?&]w=/.test(L1), 'pautan ada rujukan w: ' + L1);
    let n0 = SENT.length; await post(msg(P5, { type: 'text', text: { body: 'Ulang' } }));
    expect(SENT.length === n0 + 1 && /Laluan sama/.test(SENT[n0].text.body) && /Rumah/.test(SENT[n0].text.body) && /pk=3\.3/.test(SENT[n0].text.body), 'ULANG (mod LOKASI pun dijawab)');
    const w = /[?&]w=([^&\s]+)/.exec(SENT[n0].text.body)[1];
    await db.ref('vshops/V1').set({ name: 'Nasi Kerabu Mek' }); await db.ref('vshops/V2').set({ name: 'Nasi Lemak Gantung', suspended: true });
    n0 = SENT.length; await post(msg(P5, { type: 'text', text: { body: 'menu nasi' } }));
    expect(/kedai=V1/.test(SENT[n0].text.body) && !/V2/.test(SENT[n0].text.body), 'MENU: kedai aktif sahaja');
    n0 = SENT.length; await post(msg(P5, { type: 'text', text: { body: 'jemput Kedai Runcit Pak Mat' } }));
    expect(SENT.length === n0 + 2 && /majukan/.test(SENT[n0].text.body) && /Kedai Runcit Pak Mat/.test(SENT[n0 + 1].text.body) && /vendor\.html\?src=jemput/.test(SENT[n0 + 1].text.body) && !/RM\s?\d/.test(SENT[n0 + 1].text.body), 'JEMPUT: mesej siap utk dimajukan, tiada harga');
    n0 = SENT.length; await post(msg(P5, { type: 'text', text: { body: 'JEMPUT nasi kerabu mek' } }));
    expect(SENT.length === n0 + 1 && /sudah ada/.test(SENT[n0].text.body) && /kedai=V1/.test(SENT[n0].text.body), 'JEMPUT: kedai sedia ada → pautan kedai');
    n0 = SENT.length; await post(msg(P5, { type: 'image', image: { id: '998877', mime_type: 'image/jpeg', caption: 'resit' } }));
    const qs = (await call('ADM', { op: 'senarai' })).rows.find((r) => r.med); expect(qs && Object.values(qs.med)[0].mid === '998877' && qs.ho, 'gambar direkod');
    await fails(call('ADM', { op: 'media', id: qs.id, mid: '111' }), 'not-found');
    await db.ref('orders/O1').set({ customerUid: 'C1', status: 'baru' });
    expect((await M.sambung({ auth: { uid: 'C2' }, data: { orderId: 'O1', w } })).ok === false, 'bukan pemilik pesanan');
    expect((await M.sambung({ auth: { uid: 'C1' }, data: { orderId: 'O1', w } })).ok === true && (await db.ref('wa/ord/O1/q').once('value')).val() === w, 'sambung');
    n0 = SENT.length; await M.onOrder('O1', { status: 'baru' }, { status: 'diterima' }); await M.onOrder('O1', { status: 'baru' }, { status: 'diterima' });
    expect(SENT.length === n0 + 1 && SENT[n0].to === P5 && /lokasi AMBIL/.test(SENT[n0].text.body), 'status diterima sekali sahaja');
    await M.onOrder('O1', { status: 'diambil' }, { status: 'selesai' }); const fin = SENT[SENT.length - 1].text.body;
    expect(/penilaian/.test(fin) && /ULANG/.test(fin) && !/RM\s?\d/.test(fin), 'selesai: terima kasih + penilaian, tiada harga');
    expect(!/JEMPUT nama kedai/.test(fin), 'notis jemput MATI → tiada baris');
    JN = true; await db.ref('wa/ord/O1/s/selesai').remove(); await M.onOrder('O1', { status: 'diambil' }, { status: 'selesai' });
    expect(/JEMPUT nama kedai/.test(SENT[SENT.length - 1].text.body), 'notis jemput HIDUP → baris JEMPUT');
    await db.ref('wa/ord/O1/s/selesai').remove(); await M.onOrder('O1', { status: 'diambil' }, { status: 'selesai' });
    expect(!/JEMPUT nama kedai/.test(SENT[SENT.length - 1].text.body), 'baris JEMPUT sekali seminggu sahaja'); JN = false;
    await call('ADM', { op: 'adm', v: '0177777777' }); const nq = Object.keys((await db.ref('wa/q').once('value')).val()).length;
    n0 = SENT.length; await post(msg('60177777777', { type: 'text', text: { body: 'salam' } }));
    expect(/Amaran Admin aktif/.test(SENT[n0].text.body) && Object.keys((await db.ref('wa/q').once('value')).val()).length === nq, 'pemilik: tiada entri customer');
    n0 = SENT.length; await post(msg('60177777777', { type: 'text', text: { body: 'Salam' } }));
    expect(!SENT.slice(n0).some((x) => /Amaran Admin aktif/.test(x.text.body)), 'pengesahan amaran tidak diulang');
    n0 = SENT.length; await M.onOrder('O9', null, { status: 'baru', ref: 'MRK-9' });
    expect(SENT.length === n0 + 1 && SENT[n0].to === '60177777777' && /Pesanan baharu MRK-9/.test(SENT[n0].text.body), 'amaran pesanan baharu');
    PLUS = false; n0 = SENT.length; await M.onOrder('O8', null, { status: 'baru' }); expect(SENT.length === n0, 'suis waPlus MATI: tiada amaran');
    PLUS = true;
    const A7 = '60177777777', kini = () => SENT[SENT.length - 1].text.body, sid = Object.entries((await db.ref('wa/last').once('value')).val()).sort((a, b) => b[1] - a[1])[0][0];
    n0 = SENT.length; await M.amaran('*Resit*', { url: 'admin-kewangan.html' }); expect(SENT.length === n0 + 1 && SENT[n0].to === A7 && /admin-kewangan\.html/.test(kini()) && !/Balas \*OK/.test(kini()), 'amaran + pautan');
    await db.ref('wa/last/' + sid).set(Date.now() - 22 * 3600e3); await M.amaran('hampir'); expect(/Balas \*OK/.test(kini()), 'hampir tamat: minta OK');
    const PS = []; const pushS = { toAdmins: async (m) => { PS.push(m); } };
    n0 = SENT.length; expect(await M.jagaTetingkap(pushS) === 'minta' && SENT.length === n0 + 1 && !PS.length, 'jaga: minta OK');
    await db.ref('wa/last/' + sid).set(Date.now() - 30 * 3600e3); n0 = SENT.length;
    await M.amaran('Kes A'); await M.amaran('Kes B', { utama: true }); expect(SENT.length === n0 && (await call('ADM', { op: 'senarai' })).admSimpan === 2, 'tetingkap tutup: disimpan');
    expect((await call('ADM', { op: 'admUji' })).tutup === true, 'uji: tutup dilaporkan jujur');
    expect(await M.jagaTetingkap(pushS) === 'tutup' && PS.length === 1 && PS[0].wa === false && /wa\.me/.test(PS[0].url), 'jaga: notis telefon');
    await post(msg(A7, { type: 'text', text: { body: 'ok' } })); expect(/Kes A/.test(kini()) && /Kes B/.test(kini()) && !(await db.ref('wa/admQ').once('value')).exists(), 'OK → simpanan diberi & dikosongkan');
    await post(msg(A7, { type: 'text', text: { body: 'OK' } })); expect(/aktif untuk 24 jam/.test(kini()) && !/Kes A/.test(kini()), 'OK kedua dilayan, tidak berulang');
    expect(await M.jagaTetingkap(pushS) === 'cukup' && (await call('ADM', { op: 'admUji' })).ok === true, 'cukup + uji');
    FAIL = { status: 500, body: {} }; await M.amaran('Gagal Meta').catch(() => {}); FAIL = null; expect((await call('ADM', { op: 'senarai' })).admSimpan === 1, 'Meta gagal → disimpan');
    await db.ref('wa/admCap').set({ h: Math.floor(Date.now() / 3600e3), n: 40 }); n0 = SENT.length; await M.amaran('lebih had'); await M.amaran('SOS', { utama: true });
    expect(SENT.length === n0 + 1 && /SOS/.test(kini()), 'had sejam: biasa disimpan, SOS tetap sampai');
    await db.ref('wa/admQ').remove(); await call('ADM', { op: 'adm', v: '' }); PLUS = false; n0 = SENT.length; await M.amaran('x'); expect(SENT.length === n0, 'tiada nombor/suis → senyap');
  });
  await T('Pengesahan Rider melalui WhatsApp: kod dipadankan dengan KYC, tiada sapaan tempahan / entri Peti Masuk', async () => {
    FAIL = null; await call('ADM', { op: 'mod', v: 'lokasi' }); await db.ref('kyc/R1').set({ status: 'draft', phone: { code: '959275', at: 1, num: '0177001122' } });
    const nq = Object.keys((await db.ref('wa/q').once('value')).val() || {}).length, n0 = SENT.length;
    await post(msg('60177001122', { type: 'text', text: { body: 'Pengesahan Rider MYRIDERKU. Kod saya: 959275. Nama: ALI BIN ABU.' } }));
    expect(/web\.app\/pengesahan\.html/.test(SENT[n0].text.body), 'alamat tidak diketahui → lalai');
    await db.ref('kyc/R2').set({ status: 'draft', phone: { code: '959276', at: 1, num: '0177001133', o: 'https://myriderku.com' } });
    await post(msg('60177001133', { type: 'text', text: { body: 'Pengesahan Rider MYRIDERKU. Kod saya: 959276. Nama: X.' } }));
    expect(/https:\/\/myriderku\.com\/pengesahan\.html/.test(SENT[SENT.length - 1].text.body), 'kembali ke alamat yang digunakan calon');
    await db.ref('kyc/R3').set({ status: 'draft', phone: { code: '959277', at: 1, num: '0177001144', o: 'https://jahat.my' } });
    await post(msg('60177001144', { type: 'text', text: { body: 'Pengesahan Rider MYRIDERKU. Kod saya: 959277. Nama: X.' } }));
    expect(/web\.app\/pengesahan\.html/.test(SENT[SENT.length - 1].text.body) && !/jahat/.test(SENT[SENT.length - 1].text.body), 'alamat asing ditolak');
    const s2 = Object.values((await db.ref('wa/asal').once('value')).val() || {}); expect(s2.length === 1 && s2[0] === 'https://myriderku.com', JSON.stringify(s2));
    await db.ref('kyc/R2').remove(); await db.ref('kyc/R3').remove(); SENT.length = n0 + 1;
    const w = (await db.ref('kyc/R1/phone/wa').once('value')).val();
    expect(w && w.sama === true && w.from === '60177001122', JSON.stringify(w));
    expect(SENT.length === n0 + 1 && /Kod pengesahan Rider diterima/.test(SENT[n0].text.body) && !/DIAMBIL/.test(SENT[n0].text.body), 'balasan khas rider');
    expect(Object.keys((await db.ref('wa/q').once('value')).val() || {}).length === nq, 'tiada entri customer');
    await post(msg('60177001199', { type: 'text', text: { body: 'Pengesahan Rider MYRIDERKU. Kod saya: 111111. Nama: X.' } }));
    expect(/tidak dijumpai/.test(SENT[SENT.length - 1].text.body), 'kod salah');
  });
  await T('Ingatkan calon Rider: hanya nombor sepadan, dalam 24 jam, bot hidup & bukan mod dengar; senarai baki sebenar', async () => {
    FAIL = null; const was = FLAG; FLAG = true; await call('ADM', { op: 'mod', v: 'balas' });
    const k = (o) => ({ phone: { wa: Object.assign({ at: Date.now() - 12 * 3600e3, from: '60177001122', sama: true }, o) } }); let n0 = SENT.length;
    expect(await M.ingatKyc(k(), ['Lesen memandu', 'Kontak kecemasan']) === true && SENT.length === n0 + 1, 'dihantar');
    const b = SENT[n0].text.body; expect(SENT[n0].to === '60177001122' && /belum dihantar/.test(b) && /○ Lesen memandu/.test(b) && /pengesahan\.html/.test(b) && !/RM\d/.test(b), b);
    n0 = SENT.length;
    expect(!(await M.ingatKyc(k({ sama: false }), [])) && !(await M.ingatKyc(k({ at: Date.now() - 25 * 3600e3 }), [])) && !(await M.ingatKyc({}, [])), 'tidak layak');
    await call('ADM', { op: 'mod', v: 'dengar' }); expect(!(await M.ingatKyc(k(), [])), 'mod dengar');
    await call('ADM', { op: 'mod', v: 'balas' }); FLAG = false; expect(!(await M.ingatKyc(k(), [])), 'bot mati'); FLAG = was;
    expect(SENT.length === n0, 'tiada mesej');
  });
  await T('Sapaan mesra: jawab salam + nama; peringatan kedua ringkas (tiada ulang langkah penuh)', async () => {
    FAIL = null; await call('ADM', { op: 'mod', v: 'balas' }); const P7 = '60177300003'; let n0 = SENT.length;
    await post(msg(P7, { type: 'text', text: { body: 'salam' } }));
    expect(/^Waalaikumussalam BOSS Pelanggan 😊/.test(SENT[n0].text.body) && /DIAMBIL/.test(SENT[n0].text.body), SENT[n0].text.body);
    await db.ref('wa/s/' + M.sidOf(P7) + '/nAt').set(1); n0 = SENT.length;
    await post(msg(P7, { type: 'text', text: { body: 'ok jap' } }));
    expect(SENT.length === n0 + 1 && /Bila BOSS dah sedia/.test(SENT[n0].text.body) && !/1️⃣/.test(SENT[n0].text.body), SENT[n0] && SENT[n0].text.body);
  });
  await T('Mod LOKASI SAHAJA: teks senyap (Meta AI jawab), lokasi & pautan tetap dihantar', async () => {
    FAIL = null; await call('ADM', { op: 'mod', v: 'lokasi' }); const P5 = '60193333333', n0 = SENT.length;
    await post(msg(P5, { type: 'text', text: { body: 'salam, berapa harga' } }));
    expect(SENT.length === n0, 'teks tidak dibalas bot');
    await post(msg(P5, { type: 'location', location: { latitude: 6.12, longitude: 102.24 } }));
    expect(/Lokasi AMBIL diterima/.test(SENT[SENT.length - 1].text.body), 'ack AMBIL');
    await post(msg(P5, { type: 'text', text: { body: 'ok' } })); expect(SENT.length === n0 + 1, 'teks selepas AMBIL senyap');
    await post(msg(P5, { type: 'location', location: { latitude: 6.13, longitude: 102.25 } }));
    expect(/pk=/.test(SENT[SENT.length - 1].text.body), 'pautan tempahan dihantar');
    const r = (await call('ADM', { op: 'senarai' })); expect(r.mode === 'lokasi' && r.rows.find((x) => x.phone === P5).st === 'dihantar', 'mode/st');
    await call('ADM', { op: 'mod', v: 'balas' });
  });
  await T('Aduan / "admin" → ditanda serah kepada admin', async () => {
    await post(msg('60177777777', { type: 'text', text: { body: 'saya nak buat aduan, nak refund' } }));
    const q = (await call('ADM', { op: 'senarai' })).rows.find((x) => x.phone === '60177777777'); expect(q && q.ho === true, JSON.stringify(q));
  });
  await T('Teks pertama direkod di Peti Masuk; lokasi kemudian melengkapkan entri SAMA (tiada pendua)', async () => {
    const P3 = '60133333333';
    await post(msg(P3, { type: 'text', text: { body: 'boleh hantar kuih ke rumah mak?' } }));
    let rows = (await call('ADM', { op: 'senarai' })).rows.filter((x) => x.phone === P3); expect(rows.length === 1 && rows[0].teks === true && !rows[0].link && /kuih/.test(rows[0].n), JSON.stringify(rows));
    await post(msg(P3, { type: 'text', text: { body: 'esok pagi' } }));
    await post(msg(P3, { type: 'location', location: { latitude: 6.1, longitude: 102.2 } }));
    await post(msg(P3, { type: 'location', location: { latitude: 6.12, longitude: 102.21 } }));
    rows = (await call('ADM', { op: 'senarai' })).rows.filter((x) => x.phone === P3);
    expect(rows.length === 1 && rows[0].pk.lat === 6.1 && rows[0].dk.lat === 6.12 && !rows[0].teks && /esok pagi/.test(rows[0].n) && rows[0].link, JSON.stringify(rows));
  });
  await T('Pautan Google Maps dalam teks dibaca sebagai lokasi (satu atau dua pautan)', async () => {
    const P4 = '60144444444';
    await post(msg(P4, { type: 'text', text: { body: 'Ambil sini https://maps.google.com/?q=6.101424,102.206040 hantar https://www.google.com/maps/@6.105,102.21,17z tolong bawa 2 kotak' } }));
    const rows = (await call('ADM', { op: 'senarai' })).rows.filter((x) => x.phone === P4);
    expect(rows.length === 1 && rows[0].pk.lat === 6.101424 && rows[0].dk.lng === 102.21 && /2 kotak/.test(rows[0].n) && !/https/.test(rows[0].n), JSON.stringify(rows));
  });
  await T('Ringkasan pesanan dari app (pautan Jejak) → ditanda "sudah dalam app", tiada tempahan pendua', async () => {
    const P5 = '60155500001';
    await post(msg(P5, { type: 'text', text: { body: 'LOKASI AMBIL https://maps.google.com/?q=6.101424,102.206040 HANTAR https://maps.google.com/?q=6.101956,102.207841 Jejak order (live): https://riderkb-fe7e1.web.app/customer-track.html?id=ug8g240pym' } }));
    const rows = (await call('ADM', { op: 'senarai' })).rows.filter((x) => x.phone === P5);
    expect(rows.length === 1 && rows[0].st === 'app' && rows[0].ord === 'ug8g240pym' && !rows[0].pk && !rows[0].link, JSON.stringify(rows));
  });
  await T('Lalai (tiada tetapan) = MOD AUTO', async () => {
    const old = (await db.ref('settings/waBot/mode').once('value')).val(); await db.ref('settings/waBot/mode').remove();
    expect((await call('ADM', { op: 'senarai' })).mode === 'balas'); await db.ref('settings/waBot/mode').set(old);
  });
  await T('Admin "Hantar pautan" → WhatsApp dihantar dengan pautan tempahan, status dihantar', async () => {
    const q = (await call('ADM', { op: 'senarai' })).rows.find((x) => x.phone === P); SENT.length = 0;
    const r = await call('ADM', { op: 'pautan', id: q.id }); expect(r.ok && SENT.length === 1 && SENT[0].to === P && SENT[0].text.body.includes(r.link) && /Bayar Online/.test(SENT[0].text.body));
    expect(!/RM\s?\d/.test(SENT[0].text.body)); expect((await db.ref('wa/q/' + q.id + '/st').once('value')).val() === 'dihantar');
  });
  await T('Sekat nombor → mesej seterusnya diabaikan', async () => {
    const q = (await call('ADM', { op: 'senarai' })).rows.find((x) => x.phone === '60177777777'); await call('ADM', { op: 'sekat', id: q.id });
    const before = (await call('ADM', { op: 'senarai' })).rows.length; await post(msg('60177777777', { type: 'location', location: { latitude: 1, longitude: 1 } }));
    expect((await call('ADM', { op: 'senarai' })).rows.length === before);
  });
  await T('Bukan admin → ditolak; koordinat tidak sah diabaikan', async () => {
    await fails(call('C1', { op: 'senarai' }), 'permission-denied'); await fails(M.api({ data: { op: 'senarai' } }), 'permission-denied');
    const n0 = (await call('ADM', { op: 'senarai' })).rows.length; await post(msg('60155555555', { type: 'location', location: { latitude: 999, longitude: 5 } })); await post(msg('60155555555', { type: 'location', location: { latitude: 1, longitude: 1 } }));
    const s = (await db.ref('wa/s').once('value')).val(); expect(Object.values(s).some((x) => x.pk && x.pk.lat === 1) && (await call('ADM', { op: 'senarai' })).rows.length === n0);
  });
  await T('Privasi: nod wa/ tidak boleh dibaca klien (rules)', async () => {
    const rules = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../../database.rules.json'), 'utf8')).rules;
    expect(!rules.wa || (rules.wa['.read'] !== true && rules.wa['.write'] !== true), 'wa/ terbuka');
  });
  await T('Vercel tanpa rawBody: JSON dihurai semula gaya Meta → tandatangan masih sah', async () => {
    const body = msg('60188888888', { type: 'text', text: { body: 'Kedai/é 😀' } });
    const metaRaw = Buffer.from(JSON.stringify(body).replace(/[\u007f-\uffff]/g, (c) => '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4)).replace(/\//g, '\\/'));
    const sig = 'sha256=' + crypto.createHmac('sha256', env.WA_APP_SECRET).update(metaRaw).digest('hex');
    const r = res(); await M.hook({ method: 'POST', body: JSON.parse(metaRaw.toString()), headers: { 'x-hub-signature-256': sig } }, r); expect(r.code === 200, r.code + ' ' + r.body);
  });
  await T('Token Meta (EAA…) yang tersalah hantar ke bot disembunyikan, tidak disimpan', async () => {
    const tok = 'EAAXo' + 'Z'.repeat(60);
    await post(msg('60166666666', { type: 'text', text: { body: 'hai ' + tok } }));
    const all = JSON.stringify((await db.ref('wa').once('value')).val());
    expect(!all.includes(tok) && all.includes('[token disembunyikan]'), 'token masih tersimpan');
  });
  await T('Meta tolak balasan → sebab sebenar (kod + mesej) disimpan, bukan sekadar http 400', async () => {
    const q = (await call('ADM', { op: 'senarai' })).rows.find((x) => x.phone === '60166666666');
    FAIL = { error: { code: 100, error_subcode: 33, message: 'Unsupported post request', error_data: { details: 'Object does not exist or missing permissions' } } };
    await call('ADM', { op: 'pautan', id: q.id }).catch(() => {});
    const e = (await db.ref('wa/q/' + q.id + '/err').once('value')).val() || '';
    expect(/http 400/.test(e) && /#100\/33/.test(e) && /missing permissions/.test(e), e);
  });
  for (const r of results) console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : ''));
  console.log('\nJUMLAH BOT WHATSAPP: ' + results.filter((r) => r[0] === 'PASS').length + '/' + results.length + ' PASS');
  process.exit(results.every((r) => r[0] === 'PASS') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
