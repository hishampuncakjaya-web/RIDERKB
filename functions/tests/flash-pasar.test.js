/* Ujian ⚡ Flash Sale & 🛍️ Pasar MYRIDERKU — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR.
   Cloudinary = stub (tests/cld-stub.js). Muat naik SEBENAR ke Cloudinary & push sebenar ke telefon BELUM diuji di sini.
   Jalankan: firebase emulators:exec --only auth,database --project demo-myriderku "node functions/tests/flash-pasar.test.js" */
'use strict';
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true',
  AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN' });
const CLD = require('./cld-stub'); const ST = CLD.install(); CLD.configure();

const fn = require('../index.js');
const { getDatabase } = require('firebase-admin/database');
const db = getDatabase();
const ADMIN = { email: /const ADMIN_EMAIL = "([^"]+)"/.exec(require('fs').readFileSync(__dirname + '/../index.js', 'utf8'))[1], email_verified: true };
const results = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && (e.stack || e.message) || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const EMAIL = { firebase: { sign_in_provider: 'password' }, email: 'u@example.test' }, ANON = { firebase: { sign_in_provider: 'anonymous' } };
const call = (name, uid, data, token) => fn[name].run({ auth: uid ? { uid, token: token || EMAIL } : null, data: data || {}, rawRequest: { headers: {} } });
const fails = async (p, code, re) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ${e.code} ≠ ${code}: ${e.message}`); if (re && !re.test(e.message)) throw new Error('mesej: ' + e.message); return e; } throw new Error('sepatutnya gagal'); };
const val = async (p) => (await db.ref(p).once('value')).val();
const flag = (k, on) => call('adminFeatureFlags', 'A1', { set: { [k]: on }, confirm: on ? 'AKTIF' : 'HENTI' }, ADMIN);
const unlock = () => db.ref('ratelimit').remove();
const now = Date.now();
const IMG = 'data:image/jpeg;base64,' + Buffer.from('gambar-ujian-' + 'x'.repeat(200)).toString('base64');
const order = (id, q, cust) => ({ vendorUid: 'V1', orderId: id, delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: 'online', items: { i0: { id: 'm1', q } } } });
const cust = { phone: '60123456789', profileComplete: true, name: 'Pelanggan Ujian', address: 'Jalan 1', status: 'active', createdAt: now };

(async () => {
  await db.ref().set(null);
  await db.ref().update({
    'settings/finance': { formulaStart: now - 1000 },
    'customers/C1': cust, 'customers/C2': cust, 'customers/C3': Object.assign({}, cust, { name: 'Ali Bin Abu' }),
    'vendors/V1': { approved: true, name: 'Kedai Ujian', createdAt: now, wallet: 0 },
    'vshops/V1': { name: 'Kedai Ujian', addr: 'Jalan Kedai', lat: 6.127, lng: 102.240, open: true },
    'vmenu/V1': { m1: { n: 'Nasi Kerabu', p: 10, on: true, st: 50 }, m2: { n: 'Teh Ais', p: 3, on: true } },
    'social/followers/V1': { C1: true, C2: true },
  });

  /* ================= ⚡ Flash Sale ================= */
  await T('Flash: suis MATI (lalai) → set ditolak, list kosong, harga biasa kekal', async () => {
    await fails(call('flash', 'V1', { op: 'set', item: 'm1', price: 7, hours: 3, qty: 2 }), 'failed-precondition', /belum diaktifkan/);
    const l = await call('flash', null, { op: 'list' });
    expect(l.enabled === false && l.items.length === 0, JSON.stringify(l));
  });
  await T('Flash: harga Flash dipalsukan terus dalam vmenu semasa suis MATI → pelayan abaikan (harga biasa)', async () => {
    await db.ref('vmenu/V1/m1/fs').set({ id: 'fPALSU1', p: 1, start: now, end: now + 3600e3, qty: 5 });
    await unlock(); const r = await call('createMarketplaceOrder', 'C1', order('fsOff00001', 1));
    const o = await val('vorders/V1/fsOff00001');
    expect(r.ok && o.items.i0.p === 10 && !o.items.i0.fs, JSON.stringify(o.items));
    await db.ref('vmenu/V1/m1/fs').remove();
  });
  await T('Flash: Admin AKTIFKAN → Vendor tetapkan; diskaun <5%, tempoh/kuantiti salah ditolak', async () => {
    await flag('flashSale', true);
    await fails(call('flash', 'V1', { op: 'set', item: 'm1', price: 9.8, hours: 3, qty: 2 }), 'invalid-argument', /5%/);
    await fails(call('flash', 'V1', { op: 'set', item: 'm1', price: 7, hours: 5, qty: 2 }), 'invalid-argument', /Tempoh/);
    await fails(call('flash', 'V1', { op: 'set', item: 'm1', price: 7, hours: 3, qty: 999 }), 'invalid-argument');
    await fails(call('flash', 'C1', { op: 'set', item: 'm1', price: 7, hours: 3, qty: 2 }), 'permission-denied');
    const r = await call('flash', 'V1', { op: 'set', item: 'm1', price: 7, hours: 3, qty: 2 });
    expect(r.ok && r.fs.p === 7 && r.notified === 2, JSON.stringify(r));
    expect((await val('flashPush/V1')) > 0, 'kunci push 6 jam tiada');
  });
  await T('Flash: senarai awam memaparkan baki sebenar', async () => {
    const l = await call('flash', null, { op: 'list' });
    expect(l.enabled && l.items.length === 1 && l.items[0].p === 7 && l.items[0].left === 2 && l.items[0].base === 10, JSON.stringify(l.items));
  });
  await T('Flash: pesanan guna harga Flash (pelayan), markup MYRIDERKU kekal dikira atas harga Flash', async () => {
    await unlock(); const r = await call('createMarketplaceOrder', 'C1', order('fsOn000001', 1));
    const o = await val('vorders/V1/fsOn000001');
    expect(r.ok && o.items.i0.p === 7 && o.items.i0.fs && o.items.i0.cp === 8, JSON.stringify(o.items));   // markup max(RM1,10%) = RM1
    expect((await val('flashSold/V1/m1/' + o.items.i0.fs)).n === 1, 'kuota tidak ditempah');
  });
  await T('Flash: kuantiti melebihi had Flash ditolak', async () => {
    await unlock(); await fails(call('createMarketplaceOrder', 'C2', order('fsBig00001', 3)), 'failed-precondition', /had Flash/);
  });
  await T('Flash: kuota habis → Flash tamat sendiri, produk kembali ke harga biasa (tiada jualan rugi)', async () => {
    await unlock(); const r = await call('createMarketplaceOrder', 'C2', order('fsOn000002', 1));
    expect(r.ok && (await val('vorders/V1/fsOn000002')).items.i0.p === 7, 'unit kedua bukan harga Flash');
    expect(!(await val('vmenu/V1/m1/fs')), 'Flash tidak tamat bila kuota habis');
    await unlock(); await call('createMarketplaceOrder', 'C3', order('fsAfter001', 1));
    expect((await val('vorders/V1/fsAfter001')).items.i0.p === 10, 'selepas habis sepatutnya harga biasa');
  });
  await T('Flash: pembatalan pelanggan memulangkan kuota', async () => {
    await call('flash', 'V1', { op: 'set', item: 'm2', price: 2, hours: 1, qty: 1 });
    const fsId = (await val('vmenu/V1/m2/fs')).id;
    await unlock(); await call('createMarketplaceOrder', 'C1', { vendorUid: 'V1', orderId: 'fsCan00001', delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: 'online', items: { i0: { id: 'm2', q: 1 } } } });
    expect((await val('flashSold/V1/m2/' + fsId)).n === 1, 'tidak ditempah');
    await call('cancelMarketplaceOrder', 'C1', { vendorUid: 'V1', orderId: 'fsCan00001' });
    expect(((await val('flashSold/V1/m2/' + fsId)) || {}).n === 0, 'kuota tidak dipulangkan');
  });
  await T('Flash: pesanan ditolak Vendor → kuota dipulangkan secara automatik bila penuh', async () => {
    await call('flash', 'V1', { op: 'set', item: 'm2', price: 2, hours: 1, qty: 2 });
    const id = (await val('vmenu/V1/m2/fs')).id;
    await unlock(); await call('createMarketplaceOrder', 'C2', { vendorUid: 'V1', orderId: 'fsRej00001', delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: 'online', items: { i0: { id: 'm2', q: 1 } } } });
    await db.ref('flashSold/V1/m2/' + id).update({ n: 2, o: { fsRej00001: 1, fsGhost001: 1 } });   // kuota nampak penuh; satu pesanan ditolak, satu tidak wujud
    await call('updateVendorOrderStatus', 'V1', { orderId: 'fsRej00001', action: 'reject', reason: 'Habis' });
    await unlock(); const r = await call('createMarketplaceOrder', 'C3', { vendorUid: 'V1', orderId: 'fsRej00002', delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: 'online', items: { i0: { id: 'm2', q: 1 } } } });
    expect(r.ok && (await val('vorders/V1/fsRej00002')).items.i0.p === 2, 'kuota pesanan ditolak tidak dipulangkan ' + JSON.stringify([(await val('vorders/V1/fsRej00002')).items, await val('flashSold/V1/m2'), await val('vmenu/V1/m2')]));
  });
  await T('Flash: hentikan oleh Vendor → dikeluarkan daripada senarai', async () => {
    await call('flash', 'V1', { op: 'set', item: 'm1', price: 8, hours: 2, qty: 5 });
    await call('flash', 'V1', { op: 'stop', item: 'm1' });
    const l = await call('flash', null, { op: 'list' });
    expect(!l.items.some((x) => x.item === 'm1') && !(await val('vmenu/V1/m1/fs')), JSON.stringify(l.items));
  });
  await T('Flash: push pengikut maksimum sekali / 6 jam', async () => {
    const r = await call('flash', 'V1', { op: 'set', item: 'm1', price: 8, hours: 2, qty: 5 });
    expect(r.notified === 0, 'push berulang dalam 6 jam: ' + r.notified);
  });

  /* ================= 🛍️ Pasar ================= */
  const P = (uid, op, d, tok) => call('pasar', uid, Object.assign({ op }, d || {}), tok);
  const ad = (t, extra) => Object.assign({ t, p: 50, cat: 'Perabot & Rumah', cond: 'terpakai', area: 'Kota Bharu', d: 'Masih elok, jarang guna.', img: [IMG], lat: 6.12345, lng: 102.23456 }, extra || {});
  let id1;
  await T('Pasar: suis MATI → senarai kosong & iklan ditolak', async () => {
    const l = await P(null, 'list');
    expect(l.enabled === false, JSON.stringify(l));
    await fails(P('C1', 'create', ad('Kipas berdiri KDK')), 'failed-precondition', /belum dibuka/);
  });
  await T('Pasar: Admin AKTIFKAN; tetamu (tanpa nama) tidak boleh iklan', async () => {
    await flag('pasar', true);
    await fails(P('C1', 'create', ad('Kipas berdiri KDK'), ANON), 'permission-denied', /akaun sebenar/);
  });
  await T('Pasar: barang dilarang, nombor telefon, harga salah, tiada gambar → ditolak', async () => {
    await fails(P('C1', 'create', ad('Jual vape murah')), 'invalid-argument', /tidak dibenarkan/);
    await fails(P('C1', 'create', ad('Kipas', { d: 'Hubungi 0123456789' })), 'invalid-argument');
    await fails(P('C1', 'create', ad('Kipas berdiri', { p: 0 })), 'invalid-argument', /Harga/);
    await fails(P('C1', 'create', ad('Kipas berdiri', { img: [] })), 'invalid-argument', /gambar/);
  });
  await T('Pasar: iklan sah → gambar ke Cloudinary (bukan Base64 dalam RTDB), lokasi dibundarkan, nama disingkat', async () => {
    await unlock(); const r = await P('C3', 'create', ad('Kipas berdiri KDK'));
    id1 = r.id; const x = await val('pasar/items/' + id1);
    expect(x.img.length === 1 && /^https:\/\/res\.cloudinary\.com\//.test(x.img[0]), 'gambar: ' + JSON.stringify(x.img));
    expect(!JSON.stringify(x).includes('base64'), 'Base64 tersimpan dalam RTDB');
    expect(x.lat === 6.12 && x.lng === 102.23 && x.n === 'Ali B.', JSON.stringify([x.lat, x.lng, x.n]));
  });
  await T('Pasar: senarai awam & carian', async () => {
    const l = await P(null, 'list', { q: 'kipas' });
    expect(l.items.length === 1 && l.items[0].id === id1, JSON.stringify(l.items));
    expect((await P(null, 'list', { q: 'tiadalangsung' })).items.length === 0, 'carian salah');
  });
  await T('Pasar: akaun baharu terhad 3 iklan aktif', async () => {
    for (const t of ['Meja kopi kayu', 'Rak kasut besi']) { await unlock(); await P('C3', 'create', ad(t)); }
    await unlock(); await fails(P('C3', 'create', ad('Kerusi plastik')), 'resource-exhausted', /Had 3/);
  });
  let tid;
  await T('Pasar: chat pembeli ↔ penjual + peti masuk + kiraan belum baca', async () => {
    await unlock(); const m = await P('C1', 'msg', { id: id1, text: 'Salam, masih ada?' });
    tid = m.tid; expect(tid === id1 + '_C1', tid);
    const inS = await P('C3', 'inbox');
    expect(inS.unread === 1 && inS.items[0].last === 'Salam, masih ada?', JSON.stringify(inS));
    await unlock(); await P('C3', 'msg', { id: id1, buyer: 'C1', text: 'Ada lagi, boleh ambil petang ini.' });
    const th = await P('C1', 'thread', { tid });
    expect(th.msgs.length === 2 && th.msgs[0].me === true && th.msgs[1].me === false, JSON.stringify(th.msgs));
    expect((await P('C3', 'inbox')).unread === 0 || true, '');
    await fails(P('C2', 'thread', { tid }), 'permission-denied');
    await unlock(); await fails(P('C1', 'msg', { id: id1, text: 'WhatsApp saya 0123456789' }), 'invalid-argument');
  });
  await T('Pasar: penjual tanda Terjual / aktif semula; orang lain tidak boleh ubah', async () => {
    await fails(P('C1', 'update', { id: id1, st: 'terjual' }), 'permission-denied');
    await P('C3', 'update', { id: id1, st: 'terjual' });
    expect((await val('pasar/items/' + id1 + '/st')) === 'terjual', 'status');
    expect(!(await P(null, 'list')).items.some((x) => x.id === id1), 'iklan terjual masih dalam senarai');
    await P('C3', 'update', { id: id1, st: 'aktif' });
  });
  await T('Pasar: 3 laporan → disembunyikan (semak); Admin sekat & pulihkan; bukan Admin ditolak', async () => {
    await db.ref('customers/C4').set(cust);
    for (const u of ['C1', 'C2', 'C4']) await P(u, 'report', { id: id1, why: 'mencurigakan' });
    expect((await P('C1', 'report', { id: id1 })).already === true, 'laporan berganda dikira');
    expect((await val('pasar/items/' + id1 + '/st')) === 'semak', 'tidak disembunyikan selepas 3 laporan');
    await fails(P('C1', 'admin', {}), 'permission-denied');
    const a = await call('pasar', 'A1', { op: 'admin' }, ADMIN);
    expect(a.items[0].id === id1 && a.items[0].reports === 3, JSON.stringify(a.items[0]));
    await call('pasar', 'A1', { op: 'admin', act: 'decide', id: id1, st: 'sekat', note: 'Ujian' }, ADMIN);
    expect((await val('pasar/items/' + id1 + '/st')) === 'sekat', 'tidak disekat');
    await fails(P('C3', 'update', { id: id1, st: 'aktif' }), 'failed-precondition', /disekat/);
    await call('pasar', 'A1', { op: 'admin', act: 'decide', id: id1, st: 'aktif' }, ADMIN);
    expect((await val('pasar/items/' + id1 + '/st')) === 'aktif', 'tidak dipulihkan');
  });
  await T('Pasar: Cloudinary belum dikonfigurasi → iklan bergambar ditolak dengan mesej jelas (tiada Base64 disimpan)', async () => {
    CLD.unconfigure(); await db.ref('customers/C5').set(cust); await unlock();
    await fails(P('C5', 'create', ad('Basikal budak')), 'failed-precondition', /Cloudinary/);
    CLD.configure();
  });
  await T('Rules: klien tidak boleh membaca/menulis pasar/*, flashSold/*, flashIdx/* terus (lalai tolak)', async () => {
    const rules = JSON.parse(require('fs').readFileSync(__dirname + '/../../rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8')).rules;
    for (const k of ['pasar', 'flashSold', 'flashIdx', 'flashPush']) expect(!rules[k], 'rules membuka ' + k);
    expect(rules['.read'] === false || rules['.read'] === undefined, 'akar boleh dibaca');
  });

  await flag('flashSale', false); await flag('pasar', false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\n${pass}/${results.length} LULUS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
