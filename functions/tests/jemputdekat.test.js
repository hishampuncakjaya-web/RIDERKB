/* Ujian 🏪 JEMPUT KEDAI BERHAMPIRAN (jemputdekat.js) — Firebase Emulator (demo-*, Overpass distub, tiada rangkaian). */
'use strict';
const PROJECT = 'demo-myriderku', DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
const admin = require('firebase-admin'); admin.initializeApp({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
const db = admin.database();
const results = []; const expect = (c, m) => { if (!c) throw new Error(m || 'gagal'); };
const T = async (n, f) => { try { await f(); results.push(['PASS', n]); } catch (e) { results.push(['FAIL', n, e.message]); } };
const fails = async (p, code) => { try { await p; } catch (e) { if (!code || String(e.code || e.message).includes(code)) return; throw e; } throw new Error('sepatutnya gagal'); };
let ON = true, PEN = false, NOT = false, KATON = false, PL = false, SENT = null;
const OSM = { elements: [
  { type: 'node', id: 1, lat: 6.1201, lon: 102.2401, tags: { name: 'Nasi Kerabu Kak Yah', amenity: 'restaurant', phone: '+60 13-912 3456', email: 'kakyah@contoh.my' } },
  { type: 'way', id: 2, center: { lat: 6.125, lon: 102.245 }, tags: { name: 'Farmasi Sihat', amenity: 'pharmacy', phone: '09-748 1234', website: 'https://farmasi.contoh.my' } },
  { type: 'node', id: 3, lat: 6.121, lon: 102.241, tags: { name: 'Kedai Runcit Pak Mat', shop: 'convenience' } },
  { type: 'node', id: 4, lat: 6.1202, lon: 102.2402, tags: { name: 'Kopitiam Sedia Ada', amenity: 'cafe', phone: '0129998888' } },
  { type: 'node', id: 6, lat: 6.1204, lon: 102.2404, tags: { name: '7-Eleven', shop: 'convenience', phone: '0139999999' } },
  { type: 'node', id: 7, lat: 6.1205, lon: 102.2405, tags: { name: 'Kedai Jenama Besar', shop: 'clothes', brand: 'Jenama' } },
  { type: 'node', id: 5, lat: 6.1203, lon: 102.2403, tags: { name: 'Nasi Kerabu Kak Yah', amenity: 'restaurant' } } ] };
let GP = 0;
const fetchStub = async (url, o) => { if (/places\.googleapis/.test(url)) { GP++; return { ok: true, json: async () => ({ places: [{ internationalPhoneNumber: '+60 13-555 6677', googleMapsUri: 'https://maps.google.com/?cid=1' }] }) }; } if (/goo\.gl/.test(url)) return { headers: { get: () => 'https://www.google.com/maps/place/Kedai+Kek+Ana,+Kota+Bharu/@6.12,102.24,17z/data=!3d6.1205!4d102.2406' } }; SENT = { url, body: decodeURIComponent(String(o.body).slice(5)) }; return { ok: true, status: 200, json: async () => OSM }; };
const ENV = {};
const M = require('../jemputdekat.js')(db, { env: ENV, placesHad: 2, feat: { isOn: async (k) => (k === 'jemputDekat' && ON) || (k === 'jemputPeniaga' && PEN) || (k === 'notisJemput' && NOT) || (k === 'jemputKategori' && KATON) || (k === 'jemputPlaces' && PL) }, isAdmin: (r) => !!(r && r.auth && r.auth.uid === 'ADM'), fetch: fetchStub });
const call = (uid, data) => M.api({ auth: uid ? { uid } : null, data });
(async () => {
  await db.ref().set(null);
  await db.ref('vshops/V1').set({ name: 'Kopitiam Sedia Ada', lat: 6.12, lng: 102.24 });
  await T('Suis MATI → on:false; tanpa log masuk ditolak', async () => {
    ON = false; expect((await call('U1', { op: 'on' })).on === false); ON = true;
    await fails(call(null, { op: 'on' }), 'unauthenticated');
    expect((await call('U1', { op: 'on' })).gp === false);   // tiada kunci Google → butang ⚡ disembunyi
    PL = true; expect((await call('U1', { op: 'on' })).gp === false); ENV.GOOGLE_PLACES_KEY = 'x'; expect((await call('U1', { op: 'on' })).gp === true); PL = false; delete ENV.GOOGLE_PLACES_KEY;
  });
  await T('Cari: WhatsApp utk 01x, Call talian tetap, email/web, Vendor sedia ada & pendua disembunyi, lokasi dibundarkan', async () => {
    const r = await call('U1', { op: 'cari', lat: 6.120123, lng: 102.240456 });
    expect(r.ok && r.rows.length === 3, JSON.stringify(r));
    const k = r.rows.find((x) => x.id === 'n1'), f = r.rows.find((x) => x.id === 'w2'), p = r.rows.find((x) => x.id === 'n3');
    expect(k.wa === '60139123456' && k.email === 'kakyah@contoh.my', 'WA + email');
    expect(!f.wa && f.tel === '+6097481234' && f.web, 'talian tetap → Call sahaja');
    expect(!p.wa && !p.tel && !p.email, 'tiada maklumat → kongsi');
    expect(!r.rows.some((x) => /Kopitiam/.test(x.name)), 'Vendor sedia ada disembunyikan');
    expect(!r.rows.some((x) => /7-Eleven|Jenama/.test(x.name)), 'kedai rangkaian besar diasingkan');
    expect(r.rangkaian.length === 2 && r.rangkaian.some((x) => x.b === '7eleven') && r.rangkaian.some((x) => x.b === 'jenama'), 'senarai rangkaian: ' + JSON.stringify(r.rangkaian));
    let mh = await call('U1', { op: 'mahu', b: '7eleven', brand: '7-Eleven' }); expect(mh.n === 1);
    mh = await call('U1', { op: 'mahu', b: '7eleven', brand: '7-Eleven' }); expect(mh.n === 1 && mh.again, 'undi sekali');
    await call('U2', { op: 'mahu', b: '7eleven', brand: '7-Eleven' });
    await fails(call('U1', { op: 'rangkaianAdmin' }), 'permission-denied');
    const ra = await call('ADM', { op: 'rangkaianAdmin' }); expect(ra.rows[0].b === '7eleven' && ra.rows[0].n === 2 && ra.rows[0].nama === '7-Eleven', JSON.stringify(ra));
    expect(p.la === 6.121 && p.lo === 102.241, 'koordinat kedai untuk Google Maps');
    expect(/around:2000,6\.12,102\.24\b/.test(SENT.body) && !/6\.120123/.test(SENT.body), 'lokasi dibundarkan sebelum dihantar: ' + SENT.body);
    expect(!JSON.stringify((await db.ref('jd').once('value')).val() || {}).includes('9123456'), 'nombor kedai tidak disimpan dalam RTDB');
  });
  await T('Luar Malaysia ditolak', async () => { await fails(call('U1', { op: 'cari', lat: 40, lng: -70 }), 'invalid-argument'); });
  await T('Jemput: kiraan naik sekali setiap pengguna; pengguna lain menambah', async () => {
    let r = await call('U1', { op: 'jemput', id: 'n1' }); expect(r.n === 1 && !r.again);
    r = await call('U1', { op: 'jemput', id: 'n1' }); expect(r.n === 1 && r.again, 'ulang tidak dikira');
    r = await call('U2', { op: 'jemput', id: 'n1' }); expect(r.n === 2);
    const c = await call('U3', { op: 'cari', lat: 6.12, lng: 102.24 }); expect(c.rows.find((x) => x.id === 'n1').n === 2, 'kiraan dipapar');
    await fails(call('U1', { op: 'jemput', id: 'x<1' }), 'invalid-argument');
  });
  await T('Had sehari: carian & jemputan', async () => {
    for (let i = 0; i < 15; i++) await call('U9', { op: 'cari', lat: 6.12, lng: 102.24 });
    await fails(call('U9', { op: 'cari', lat: 6.12, lng: 102.24 }), 'resource-exhausted');
    for (let i = 0; i < 20; i++) await call('U8', { op: 'jemput', id: 'n' + (100 + i) });
    await fails(call('U8', { op: 'jemput', id: 'n999' }), 'resource-exhausted');
  });
  await T('Carian gagal tidak dikira; Admin tanpa had; e-mel lain / tidak disahkan tetap berhad', async () => {
    const F = require('../jemputdekat.js')(db, { env: ENV, feat: { isOn: async () => true }, fetch: async () => ({ ok: false, status: 504 }) });
    const q = { op: 'cari', lat: 6.12, lng: 102.24 };
    for (let i = 0; i < 20; i++) expect((await F.api({ auth: { uid: 'UG' }, data: q })).ok === false);
    const g = await call('UG', q); expect(g.ok && g.baki === 14, 'had masih penuh selepas 20 kegagalan: ' + g.baki);
    const A = require('../jemputdekat.js')(db, { env: ENV, feat: { isOn: async () => true }, isAdmin: (r) => r.auth.uid === 'ADM2', fetch: async () => ({ ok: true, json: async () => OSM }) });
    for (let i = 0; i < 18; i++) { const a = await A.api({ auth: { uid: 'ADM2' }, data: q }); expect(a.ok && !('baki' in a), 'Admin tanpa baki'); }
    const x = { uid: 'UX', token: { email: 'lain@contoh.my', email_verified: true } };
    for (let i = 0; i < 15; i++) await M.api({ auth: x, data: q });
    await fails(M.api({ auth: x, data: q }), 'resource-exhausted');
  });
  await T('Pautan Google Maps: pautan pendek → nama & lokasi; hos bukan Google ditolak; jalan walau suis jemputDekat MATI jika Jemput Peniaga HIDUP', async () => {
    let r = await call('U5', { op: 'gmap', url: 'https://maps.app.goo.gl/AbC123' });
    expect(r.found && r.name === 'Kedai Kek Ana' && r.lat === 6.1205 && r.lng === 102.2406, JSON.stringify(r));
    r = await call('U5', { op: 'gmap', url: 'https://contoh.com/maps/place/X/@6.1,102.2' }); expect(r.found === false);
    ON = false; PEN = true; r = await call('U5', { op: 'gmap', url: 'https://www.google.com/maps?q=6.1,102.2' }); expect(r.on && r.found && r.lat === 6.1); PEN = false; ON = true;
  });
  await T('Notis: hidup hanya bila notisJemput + (jemputDekat atau jemputPeniaga) hidup', async () => {
    expect((await call('U6', { op: 'notis' })).on === false, 'notisJemput mati');
    NOT = true; expect((await call('U6', { op: 'notis' })).on === true); ON = false; expect((await call('U6', { op: 'notis' })).on === false, 'perlu ciri jemput'); ON = true; NOT = false;
  });
  await T('Kategori: suis MATI → on:false; tapis cari ikut kategori; jurang pelanggan; misi Rider; peta jurang Admin', async () => {
    expect((await call('U7', { op: 'kat' })).on === false, 'suis mati');
    KATON = true;
    const k = await call('U7', { op: 'kat' }); expect(k.on && k.kat.length === 7 && k.kat[0].k === 'makan');
    const f = await call('U7', { op: 'cari', lat: 6.12, lng: 102.24, jenis: 'farmasi' }); expect(f.rows.length === 1 && f.rows[0].id === 'w2' && f.rows[0].jenis === 'farmasi', JSON.stringify(f.rows));
    await db.ref('vshops/V2').set({ name: 'Farmasi A', cat: 'Kesihatan & Farmasi', lat: 6.121, lng: 102.241 });
    const j = await call('U7', { op: 'jurang', jenis: 'farmasi', lat: 6.12, lng: 102.24 }); expect(j.n === 1 && j.kurang === true && j.nama === 'Farmasi', JSON.stringify(j));
    expect((await call('U7', { op: 'jurang', jenis: 'makan', lat: 6.12, lng: 102.24 })).n === 0, 'Vendor tanpa kategori makanan tidak dikira');
    const m = await call('R7', { op: 'misi', lat: 6.12, lng: 102.24 }); expect(m.on && m.sasaran === 3 && m.buat === 0 && !m.siap && m.k !== 'farmasi', JSON.stringify(m));
    await db.ref('jd/misi/R7/' + m.minggu + '/' + m.k).set({ a: true, b: true, c: true });
    const m2 = await call('R7', { op: 'misi', lat: 6.12, lng: 102.24 }); expect(m2.siap && /Peninjau/.test(m2.lencana), JSON.stringify(m2));
    await call('U7', { op: 'jemput', id: 'w2', jenis: 'farmasi' });
    await fails(call('U7', { op: 'jurangAdmin' }), 'permission-denied');
    const a = await call('ADM', { op: 'jurangAdmin' }); const fr = a.rows.find((x) => x.k === 'farmasi'); expect(fr.vendor === 1 && fr.jemput >= 1 && fr.jurang === 'SEDERHANA', JSON.stringify(fr));
    KATON = false;
  });
  await T('Nombor auto: kongsi pengguna (sah selepas 2 orang) & Google Places (suis + kunci + had keras sebulan, tidak disimpan)', async () => {
    expect((await call('U1', { op: 'telefon', id: 'n3', name: 'Kedai Runcit Pak Mat', la: 6.121, lo: 102.241 })).why === 'manual', 'suis mati → manual');
    await call('U1', { op: 'nombor', id: 'n3', tel: '013-777 8888' }); let c = await call('U3', { op: 'cari', lat: 6.12, lng: 102.24 });
    expect(!c.rows.find((x) => x.id === 'n3').wa, 'seorang sahaja → belum sah');
    expect((await call('U2', { op: 'nombor', id: 'n3', tel: '0137778888' })).sah === true);
    c = await call('U3', { op: 'cari', lat: 6.12, lng: 102.24 }); const k = c.rows.find((x) => x.id === 'n3'); expect(k.wa === '60137778888' && k.dari === 'pengguna', JSON.stringify(k));
    PL = true; ENV.GOOGLE_PLACES_KEY = 'dummy';
    let g = await call('U1', { op: 'telefon', id: 'n77', name: 'Kedai Baru', la: 6.121, lo: 102.241 }); expect(g.found && g.wa === '60135556677' && g.dari === 'google', JSON.stringify(g));
    expect(!JSON.stringify((await db.ref('jd').once('value')).val()).includes('5556677'), 'nombor Google tidak disimpan');
    await call('U1', { op: 'telefon', id: 'n78', name: 'Kedai B', la: 6.121, lo: 102.241 });
    expect((await call('U1', { op: 'telefon', id: 'n79', name: 'Kedai C', la: 6.121, lo: 102.241 })).why === 'kuota' && GP === 2, 'had keras sebulan');
    PL = false; delete ENV.GOOGLE_PLACES_KEY;
  });
  for (const r of results) console.log((r[0] === 'PASS' ? '  PASS  ' : '  FAIL  ') + r[1] + (r[2] ? '\n      ' + r[2] : ''));
  const p = results.filter((r) => r[0] === 'PASS').length; console.log(`\nJUMLAH JEMPUT KEDAI BERHAMPIRAN: ${p}/${results.length} PASS`);
  process.exit(p === results.length ? 0 : 1);
})();
