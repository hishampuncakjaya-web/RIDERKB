/* Ujian ENJIN PERTUMBUHAN P0 (Kedai Dicari, Sokong Kedai, Jemput Peniaga) — Firebase Emulator (projek demo-*, TIADA produksi).
   Kod functions/index.js SEBENAR. Jalankan:
   firebase emulators:exec --only auth,database --project demo-myriderku "node functions/tests/grow.test.js"
   (rules = database.rules.json repo, untuk ujian akses klien grow/*) */
'use strict';
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true',
  AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN' });

const fs = require('fs');
const fn = require('../index.js');
const { getDatabase } = require('firebase-admin/database');
const db = getDatabase();
const ADMIN = { email: fs.readFileSync(__dirname + '/../index.js', 'utf8').match(/ADMIN_EMAIL = "([^"]+)"/)[1], email_verified: true };
const results = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && (e.stack || e.message) || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const call = (name, uid, data, token) => fn[name].run({ auth: uid ? { uid, token: token || {} } : null, data: data || {}, rawRequest: { headers: {} } });
const G = (uid, op, d) => call('grow', uid, Object.assign({ op }, d || {}));
const A = (op, d) => call('adminGrow', 'A1', Object.assign({ op }, d || {}), ADMIN);
const fails = async (p, code, re) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ${e.code} ≠ ${code}: ${e.message}`); if (re && !re.test(e.message)) throw new Error('mesej: ' + e.message); return e; } throw new Error('sepatutnya gagal'); };
const val = async (p) => (await db.ref(p).once('value')).val();
const flag = (k, on) => call('adminFeatureFlags', 'A1', { set: { [k]: on }, confirm: on ? 'AKTIF' : 'HENTI' }, ADMIN);
const candBy = async (name) => { const all = (await val('grow/cand')) || {}; const e = Object.entries(all).find(([, c]) => c.name === name); return e ? Object.assign({ id: e[0] }, e[1]) : null; };
const OLD = Date.now() - 30 * 864e5;

(async () => {
  await db.ref().set(null);
  const now = Date.now();
  const ord = (id, addr, extra) => Object.assign({ status: 'diambil', riderUid: 'R1', customerUid: 'C1', service: 'Tapau Makanan', pay: 'online', createdAt: now - 3600e3,
    pick: { lat: 6.1254, lng: 102.2386, addr }, drop: { lat: 6.13, lng: 102.24, addr: 'Rumah pelanggan, No 5 Jalan Rahsia' }, t: {} }, extra || {});
  await db.ref().update({
    'riders/R1': { approved: true, name: 'Ahmad Hakim Ali', online: true, wallet: 40, createdAt: OLD },
    'riders/R2': { approved: true, name: 'Zul Rider', createdAt: OLD },
    'vendors/V1': { approved: true, shop: 'Kedai Jiran', createdAt: OLD }, 'vshops/V1': { name: 'Kedai Jiran' },
    'customers/C1': { name: 'Aiman Zakwan', phone: '+60111', createdAt: OLD }, 'customers/C2': { name: 'Batrisya', createdAt: OLD },
    'customers/C3': { name: 'Cempaka', createdAt: OLD }, 'customers/C4': { name: 'Dahlia', createdAt: OLD }, 'customers/C5': { name: 'Embun', createdAt: OLD },
    'customers/C6': { name: 'Fatin', createdAt: OLD }, 'customers/CN': { name: 'Akaun Baharu', createdAt: now - 3600e3 },
    'customers/CB': { name: 'Disekat', status: 'blocked', createdAt: OLD },
    'orders/ordGr01': ord('ordGr01', 'Nasi Kerabu Kak Yah, Jalan Hamzah, 15050 Kota Bharu'),
    'orders/ordGr02': ord('ordGr02', 'Nasi Kerabu Kak Yah, Jalan Hamzah, 15050 Kota Bharu'),
    'orders/ordGr03': ord('ordGr03', '012-345 6789 depan rumah'),
    'orders/ordGr04': ord('ordGr04', 'Kedai Ada Vendor, 15050 Kota Bharu', { marketplace: { vendorUid: 'V1' } }),
    'orders/ordGr05': ord('ordGr05', 'Pos Laju Wakaf Che Yeh, 15100 Kota Bharu', { service: 'Bungkusan / Pos' }),
    'orders/ordGr06': ord('ordGr06', 'No 12 Jalan Sultan, 15000 Kota Bharu')
  });
  const done = (id) => call('riderUpdateOrderStatus', 'R1', { orderId: id, action: 'complete' });

  await T('10. Semua suis MATI: pesanan selesai seperti biasa, tiada data grow, list kosong, op lain ditolak', async () => {
    const r = await done('ordGr01'); expect(r.ok && r.status === 'selesai', 'pesanan tidak selesai');
    expect(!(await val('grow')), 'grow/* ditulis walaupun suis mati');
    const l = await G(null, 'list'); expect(l.on === false && l.items.length === 0, 'list sepatutnya kosong');
    await fails(G('C1', 'support', { c: '-Nabcdef12' }), 'failed-precondition');
    await fails(G('R1', 'invite', { c: '-Nabcdef12', consent: true }), 'failed-precondition');
    const m = await G('C1', 'logMiss', { q: 'Kedai Senyap', area: 'Kelantan' }); expect(m.skipped, 'logMiss sepatutnya diabaikan');
    await db.ref('orders/ordGr01').update({ status: 'diambil' }); await db.ref('grow').remove();
  });
  for (const k of ['kedaiDicari', 'sokongKedai', 'jemputPeniaga', 'iklanJejak']) await flag(k, true);

  let cidA;
  await T('1. Pesanan Tempah selesai tanpa vendor → calon semakan; tempat sama → satu calon kiraan 2; telefon/alamat rumah/marketplace/bukan BUY ditolak', async () => {
    for (const id of ['ordGr01', 'ordGr02', 'ordGr03', 'ordGr04', 'ordGr05', 'ordGr06']) { const r = await done(id); expect(r.status === 'selesai', id + ' tidak selesai'); }
    const c = await candBy('Nasi Kerabu Kak Yah'); expect(c, 'calon tiada'); cidA = c.id;
    expect(c.status === 'semakan', 'status ' + c.status); expect(c.src.orders === 2, 'kiraan ' + c.src.orders); expect(c.area === 'Kelantan', 'kawasan ' + c.area);
    expect(c.cat === 'makan', 'kategori'); expect(Math.abs(c.geo.lat - 6.125) < 0.006, 'geo dibundarkan');
    const all = Object.values((await val('grow/cand')) || {});
    expect(all.length === 1, 'calon lain tercipta: ' + all.map((x) => x.name).join(';'));
    expect(!JSON.stringify(await val('grow')).includes('Rahsia') && !JSON.stringify(await val('grow')).includes('345'), 'alamat/telefon pelanggan tersimpan');
    // idempoten: imbasan Admin semula tidak menggandakan
    const s = await A('scan', { days: 7 }); expect(s.added === 0, 'scan menambah ' + s.added);
    expect((await candBy('Nasi Kerabu Kak Yah')).src.orders === 2, 'kiraan berganda selepas scan');
  });

  await T('2. Carian tanpa hasil: <3 pengguna tiada calon; tepat 3 → semakan; pengguna sama dikira sekali', async () => {
    await G('C1', 'logMiss', { q: 'Roti Canai Pak Mat', area: 'Selangor' });
    await G('C1', 'logMiss', { q: 'roti canai pak mat', area: 'Selangor' });
    await G('C2', 'logMiss', { q: 'Roti Canai Pak Mat', area: 'Selangor' });
    expect(!(await candBy('Roti Canai Pak Mat')), 'calon tercipta < 3 pengguna');
    await G('C3', 'logMiss', { q: 'Roti Canai Pak Mat', area: 'Selangor' });
    const c = await candBy('Roti Canai Pak Mat'); expect(c && c.status === 'semakan' && c.src.misses === 3 && c.area === 'Selangor', 'calon: ' + JSON.stringify(c));
    expect(!JSON.stringify(await val('grow/misses')).includes('C1'), 'uid tidak dihash');
    const r = await G('C4', 'logMiss', { q: '0123456789', area: 'Selangor' }); expect(r.skipped, 'telefon diterima');
  });

  await T('3. Calon semakan tidak kelihatan kepada pelanggan/rider; selepas Pasukan Pengesahan lulus → kelihatan', async () => {
    for (const u of [null, 'C1', 'R1']) { const l = await G(u, 'list'); expect(!l.items.length, 'calon semakan kelihatan kepada ' + u); }
    const one = await G('C1', 'list', { c: cidA }); expect(!one.one, 'calon semakan boleh dibuka terus');
    await fails(G('C1', 'support', { c: cidA }), 'not-found');
    await A('approve', { id: cidA });
    const l = await G('R1', 'list', { area: 'Kelantan' }); expect(l.items.length === 1 && l.items[0].name === 'Nasi Kerabu Kak Yah', 'tidak kelihatan selepas lulus');
    const s = await G(null, 'list', { area: 'Selangor' }); expect(!s.items.length, 'penapis kawasan');
  });

  await T('4. Sokong: dua kali → 1; akaun < 24 jam & disekat tidak dikira; angka disembunyi bila < 5', async () => {
    let r = await G('C1', 'support', { c: cidA }); r = await G('C1', 'support', { c: cidA });
    expect((await val('grow/cand/' + cidA + '/src/supporters')) === 1, 'kiraan bukan 1');
    expect(r.supporters === null, 'angka dipaparkan bawah ambang');
    await G('CN', 'support', { c: cidA }); await G('CB', 'support', { c: cidA });
    expect((await val('grow/cand/' + cidA + '/src/supporters')) === 1, 'akaun baharu/disekat dikira');
    expect((await val('grow/support/' + cidA + '/CN')).ok === false, 'rekod CN');
    for (const u of ['C2', 'C3', 'C4']) await G(u, 'support', { c: cidA });
    let l = await G('C5', 'list', { c: cidA }); expect(l.one.supporters === null, 'angka 4 dipaparkan');
    r = await G('C5', 'support', { c: cidA }); expect(r.supporters === 5, 'angka 5 tidak dipaparkan: ' + r.supporters);
    l = await G('C5', 'list', { c: cidA }); expect(l.one.supporters === 5 && l.one.mine === true, 'kad');
    r = await G('C5', 'support', { c: cidA, on: false }); expect((await val('grow/cand/' + cidA + '/src/supporters')) === 4, 'tarik balik');
    await G('C5', 'support', { c: cidA });
  });

  await T('4b. Cadang kedai baharu: terus masuk semakan (tidak dipaparkan), nama alamat/telefon/kesat ditolak, tetamu tanpa nama ditolak, sokongan pencadang direkod', async () => {
    const r = await G('C6', 'suggest', { name: 'Laksa Kuala Terengganu Mok Nah', area: 'Terengganu', cat: 'makan' });
    expect(r.ok && r.review === true, 'bukan semakan');
    expect(!(await G(null, 'list')).items.some((x) => x.name.startsWith('Laksa')), 'cadangan dipaparkan sebelum lulus');
    expect((await val('grow/support/' + r.id + '/C6')).ok === true, 'sokongan pencadang');
    await fails(G('C6', 'suggest', { name: 'No 3 Jalan Mawar', area: 'Johor' }), 'invalid-argument');
    await fails(G('C6', 'suggest', { name: 'Kedai 0123456789', area: 'Johor' }), 'invalid-argument');
    await fails(G('C6', 'suggest', { name: 'Kedai bodoh', area: 'Johor' }), 'invalid-argument');
    await fails(G(null, 'suggest', { name: 'Kedai Ada', area: 'Johor' }), 'unauthenticated');
    const ANON = { firebase: { sign_in_provider: 'anonymous' } };
    await fails(call('grow', 'GUEST1', { op: 'suggest', name: 'Kedai Tetamu', area: 'Johor' }, ANON), 'unauthenticated');
    await fails(call('grow', 'GUEST1', { op: 'support', c: r.id }, ANON), 'unauthenticated');
    expect((await call('grow', 'GUEST1', { op: 'logMiss', q: 'Kedai Tetamu', area: 'Johor' }, ANON)).skipped, 'tetamu logMiss');
  });

  let tok; const money0 = JSON.stringify([await val('riders'), await val('vendors/V1'), await val('ledger'), await val('pembimbing/R1/rewards'), await val('pembimbing/R1/wallet'), await val('wallets')]);
  await T('5. Jemputan: tanpa persetujuan ditolak; pelanggan baharu/tanpa akaun ditolak, pelanggan berdaftar ≥ 24 jam dibenarkan (had 3 sehari); Vendor jemputan ke-6 sehari ditolak; Rider tanpa had; token luput dimaklumkan', async () => {
    await fails(G('R1', 'invite', { c: cidA }), 'failed-precondition', /Sahkan/);
    await fails(G('CX9', 'invite', { c: cidA, consent: true, as: 'customer' }), 'permission-denied');   // tiada akaun Pelanggan berdaftar
    await db.ref('customers/CNEW').set({ name: 'Baru Daftar', createdAt: Date.now() });
    await fails(G('CNEW', 'invite', { c: cidA, consent: true, as: 'customer' }), 'permission-denied', /24 jam/);   // akaun baharu < 24 jam
    const r = await G('R1', 'invite', { c: cidA, consent: true }); tok = r.tok;
    expect(/^[a-z0-9]{16,32}$/.test(tok) && r.url === 'jemput.html?i=' + tok, 'token');
    expect((await val('grow/cand/' + cidA)).status === 'dijemput', 'status dijemput');
    const again = await G('R1', 'invite', { c: cidA, consent: true }); expect(again.tok === tok && again.again, 'satu jemputan aktif setiap calon');
    // calon tambahan untuk had harian
    const ids = [];
    for (let i = 0; i < 7; i++) { const s = await G('C' + (1 + (i % 5)), 'suggest', { name: 'Gerai Uji ' + String.fromCharCode(65 + i) + ' Sedap', area: 'Johor', cat: 'makan' }); await A('approve', { id: s.id }); ids.push(s.id); }
    for (let i = 0; i < 5; i++) await G('V1', 'invite', { c: ids[i], consent: true, as: 'vendor' });
    await fails(G('V1', 'invite', { c: ids[5], consent: true, as: 'vendor' }), 'resource-exhausted');
    const ci = await G('C1', 'invite', { c: ids[5], consent: true, as: 'customer' });   // Pelanggan berdaftar ≥ 24 jam dibenarkan
    const civ = await val('grow/inv/' + ci.tok);
    expect(civ && civ.role === 'customer' && civ.n === 'Aiman Z.' && civ.by === 'C1', JSON.stringify(civ));
    await db.ref('grow/rl/' + new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10).replace(/-/g, '') + '/C1/invite').set(3);
    await fails(G('C1', 'invite', { c: ids[6], consent: true, as: 'customer' }), 'resource-exhausted');   // had 3 sehari
    for (let i = 0; i < 7; i++) await G('R2', 'invite', { c: ids[i], consent: true });   // Rider: tiada had (keputusan Pengasas)
    const p = await G(null, 'invitePublic', { i: tok }); expect(p.expired === false, 'belum luput');
    await db.ref('grow/inv/' + tok + '/exp').set(Date.now() - 1000);
    const p2 = await G(null, 'invitePublic', { i: tok }); expect(p2.expired === true, 'luput tidak dimaklumkan');
    await db.ref('grow/inv/' + tok + '/exp').set(Date.now() + 864e5);
    await fails(G(null, 'invitePublic', { i: 'zzzzzzzzzzzzzzzzzzzz' }), 'not-found');
  });

  await T('6. Halaman jemputan: tiada telefon, alamat, ID pelanggan atau uid; kiraan sebenar ikut ambang', async () => {
    const p = await G(null, 'invitePublic', { i: tok }); const s = JSON.stringify(p);
    for (const bad of ['+60111', 'Jalan Hamzah', 'Rahsia', 'C1', 'C2', 'R1', 'Aiman', 'Ahmad Hakim Ali', 'ordGr01']) expect(!s.includes(bad), 'bocor: ' + bad);
    expect(p.by === 'Ahmad H.' && p.role === 'rider', 'nama ringkas pengajak: ' + p.by);
    expect(p.orders === null, 'pesanan 2 < ambang 3 dipaparkan');
    expect(p.supporters === 5, 'penyokong ' + p.supporters);
    expect(/^[A-Z0-9]{4,16}$/.test(p.code || ''), 'kod Pembimbing pengajak');
  });

  await T('7. Vendor daftar guna kod pengajak → atribusi Pembimbing sedia ada (sekali sahaja); tuntut calon → mendaftar; tiada ganjaran/kredit', async () => {
    const p = await G(null, 'invitePublic', { i: tok });
    await db.ref('vendors/VN').set({ approved: false, shop: 'Nasi Kerabu Kak Yah', createdAt: Date.now() });
    await call('pembimbingClaim', 'VN', { code: p.code });
    const pbVN = await val('pembimbing/VN'); expect(pbVN.mentorUid === 'R1', 'mentor ' + pbVN.mentorUid);
    await fails(call('pembimbingClaim', 'VN', { code: 'ZZZZ9999' }));
    expect((await val('pembimbing/VN')).mentorUid === 'R1', 'mentor berubah');
    const r = await G('VN', 'claim', { c: cidA }); expect(r.ok, 'claim');
    const c = await val('grow/cand/' + cidA); expect(c.status === 'mendaftar' && c.vendorUid === 'VN', 'status ' + c.status);
    await fails(G('V1', 'claim', { c: cidA }), 'already-exists');
    expect(JSON.stringify([await val('riders'), await val('vendors/V1'), await val('ledger'), await val('pembimbing/R1/rewards'), await val('pembimbing/R1/wallet'), await val('wallets')]) === money0, 'wang/ledger berubah oleh jemputan');
  });

  await T('8. Vendor belum lulus → aktif ditolak; selepas lulus → aktif + semua penyokong menerima notifikasi (sekali)', async () => {
    await fails(A('activate', { id: cidA }), 'failed-precondition', /belum diluluskan/);
    await db.ref('vendors/VN/approved').set(true);
    const r = await A('activate', { id: cidA }); expect(r.notified === 7, 'notified ' + r.notified);   // C1-C5, CN, CB direkod
    const n = Object.values((await val('social/notif/C3')) || {}); expect(n.length === 1 && /Nasi Kerabu Kak Yah/.test(n[0].text), 'notif C3');
    const r2 = await A('activate', { id: cidA }); expect(r2.notified === 0, 'notifikasi berganda');
    expect((await val('grow/cand/' + cidA)).status === 'aktif', 'aktif');
    expect(!(await G(null, 'list')).items.some((x) => x.id === cidA), 'kedai aktif masih dalam Kedai Dicari');
  });

  await T('Admin: gabung, tolak, keluarkan, tetapan (nilai 0 ditolak), bukan admin ditolak', async () => {
    await fails(call('adminGrow', 'C1', { op: 'list' }), 'permission-denied');
    const a = await G('C1', 'suggest', { name: 'Mee Rebus Haji Ali', area: 'Johor' }), b = await G('C2', 'suggest', { name: 'Mee Rebus Hj Ali', area: 'Johor' });
    expect(a.id !== b.id, 'perlu dua calon');
    await A('merge', { from: b.id, into: a.id });
    expect((await val('grow/cand/' + a.id + '/src/supporters')) === 2 && (await val('grow/cand/' + b.id)).mergedInto === a.id, 'gabung');
    const c = await G('C3', 'suggest', { name: 'Mee Rebus Hj Ali', area: 'Johor' }); expect(c.id === a.id, 'kunci tidak dialih');
    await A('reject', { id: a.id }); expect((await val('grow/cand/' + a.id)).status === 'ditolak', 'tolak');
    const cid = (await candBy('Roti Canai Pak Mat')).id; await A('approve', { id: cid }); await A('remove', { id: cid, note: 'Permintaan pemilik' });
    expect(!(await G(null, 'list')).items.some((x) => x.id === cid), 'dikeluarkan masih kelihatan');
    await fails(A('settings', { set: { missMin: 0 } }), 'invalid-argument');
    const s = await A('settings', { set: { supportShow: 6 } }); expect(s.cfg.supportShow === 6 && s.cfg.missMin === 3, 'tetapan');
    await A('settings', { set: { supportShow: 5 } });
    const l = await A('list'); expect(l.rows.length > 3 && l.flags.kedaiDicari === true, 'list admin');
  });

  await T('P1 Scout: Rider "Saya jumpa kedai" — persetujuan & poskod wajib, pelanggan ditolak, masuk semakan, nama scout dipapar selepas lulus', async () => {
    await fails(G('R1', 'scout', { name: 'Satay Kajang Pak Long', pc: '43000' }), 'failed-precondition');
    await fails(G('C1', 'scout', { name: 'Satay Kajang Pak Long', pc: '43000', consent: true }), 'permission-denied');
    await fails(G('R1', 'scout', { name: 'Satay Kajang Pak Long', pc: '99999', consent: true }), 'invalid-argument');
    await fails(G('R1', 'scout', { name: 'No 4 Jalan Rumah', pc: '43000', consent: true }), 'invalid-argument');
    const r = await G('R1', 'scout', { name: 'Satay Kajang Pak Long', pc: '43000', town: 'Kajang', cat: 'makan', consent: true, lat: 2.99, lng: 101.79, tel: '013-912 3456', jenis: 'makan' });
    expect(r.review && r.mine, 'semakan');
    const c = await val('grow/cand/' + r.id); expect(c.area === 'Selangor' && c.pc === '43000' && c.town === 'Kajang' && c.scoutBy === 'R1' && c.scoutN === 'Ahmad H.' && c.src.scout === 1, JSON.stringify(c));
    expect(!(await G(null, 'list')).items.some((x) => x.id === r.id), 'scout semakan kelihatan');
    await A('approve', { id: r.id });
    const it = (await G(null, 'list', { area: 'Selangor' })).items.find((x) => x.id === r.id); expect(it && it.scoutN === 'Ahmad H.' && it.pc === '43000' && it.wa === '60139123456' && it.tel === '+60139123456', JSON.stringify(it));
    expect((await val('grow/cand/' + r.id + '/jenis')) === 'makan', 'kategori disimpan');
    const ms = (await val('jd/misi/R1')) || {}; expect(JSON.stringify(ms).includes(r.id), 'kemajuan misi kategori direkod');
    const again = await G('R2', 'scout', { name: 'Satay Kajang Pak Long', pc: '43000', consent: true }); expect(again.id === r.id && !again.mine, 'pendua tidak dicipta');
  });

  await T('P1 Misi & Battle Kawasan: suis mati → tiada; data sebenar (kedai aktif +10, pesanan selesai di kedai gerakan), juara & scout', async () => {
    expect((await G(null, 'board')).on === false, 'board hidup walaupun suis mati');
    await flag('cabaranKawasan', true);
    const s2 = await G('R1', 'scout', { name: 'Ayam Percik Wan', pc: '15050', town: 'Kota Bharu', consent: true }); await A('approve', { id: s2.id });
    const t = Date.now();
    await db.ref('vorders/VN').set({ o1: { status: 'selesai', createdAt: t - 3600e3 }, o2: { status: 'selesai', createdAt: t - 7200e3 }, o3: { status: 'batal', createdAt: t } });
    await db.ref('grow/boardCache').remove();
    const b = await G(null, 'board', { area: 'Kelantan' });
    const m = b.missions.find((x) => x.pc === '15050'); expect(m && m.total === 2 && m.aktif === 1 && m.town === 'Kota Bharu', JSON.stringify(b.missions));
    const bt = b.battle.find((x) => x.pc === '15050'); expect(bt && bt.n === 12, 'mata ' + JSON.stringify(b.battle));
    expect(b.scouts[0] && b.scouts[0].n === 'Ahmad H.' && b.scouts[0].all === 1, JSON.stringify(b.scouts));
    expect(!JSON.stringify(b).includes('R1') && !JSON.stringify(b).includes('VN'), 'uid bocor dalam papan');
    expect(!(await G(null, 'board', { area: 'Johor' })).missions.some((x) => x.pc === '15050'), 'penapis negeri');
  });

  await T('P1 Metrik corong: klik pautan kongsi (tanpa log masuk), jemputan, sokongan, kedai aktif & pesanan pertama', async () => {
    await G(null, 'hit', { c: cidA, src: 'wa' }); await G(null, 'hit', { src: 'tt' }); await G(null, 'hit', { src: 'bukan' });
    const st = await A('stats', { days: 7 });
    expect(st.tot.klik_wa === 1 && st.tot.klik_tt === 1 && !st.tot.klik_bukan, JSON.stringify(st.tot));
    expect(st.tot.invite >= 1 && st.tot.support >= 1 && st.tot.scout >= 2 && st.tot.activate === 1 && st.tot.claim === 1, JSON.stringify(st.tot));
    const sh = st.shops.find((x) => x.id === cidA); expect(sh && sh.orders === 2 && st.withOrders === 1, JSON.stringify(st.shops));
    expect(sh.scout === 'Ahmad H.', 'kredit jemputan');
  });

  await T('11. Rules LIVE (calon V93): klien tanpa auth / log masuk tidak boleh baca atau tulis grow/* terus', async () => {
    const base = `http://${DBHOST}`, ROOT = __dirname + '/../..';
    for (const rf of ['rules-candidates/database.rules.V93_CANDIDATE.json']) {   // rules yang dipasang oleh skrip go-live
      if (!fs.existsSync(ROOT + '/' + rf)) continue;
      const lr = await fetch(`${base}/.settings/rules.json?ns=${PROJECT}`, { method: 'PUT', headers: { authorization: 'Bearer owner' }, body: fs.readFileSync(ROOT + '/' + rf, 'utf8') });
      expect(lr.ok, 'muat rules ' + rf + ' ' + lr.status);
      const own = await fetch(`${base}/grow/cand.json?ns=${PROJECT}&access_token=owner`); expect(own.ok && Object.keys((await own.json()) || {}).length > 0, 'data grow tiada');
      for (const p of ['grow', 'grow/cand', 'grow/cand/' + cidA, 'grow/support/' + cidA, 'grow/inv', 'settings/grow']) {
        const r = await fetch(`${base}/${p}.json?ns=${PROJECT}`); expect(r.status === 401 || r.status === 403, rf + ': ' + p + ' dibaca: ' + r.status);
      }
      const w = await fetch(`${base}/grow/cand/x.json?ns=${PROJECT}`, { method: 'PUT', body: '{"status":"dicari"}' }); expect(w.status === 401 || w.status === 403, rf + ': tulis ' + w.status);
    }
  });

  const fail = results.filter((r) => r[0] !== 'PASS');
  for (const r of results) console.log(r[0], r[1], r[2] || '');
  console.log(`\nKEPUTUSAN grow: ${results.length - fail.length}/${results.length} LULUS`);
  process.exit(fail.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
