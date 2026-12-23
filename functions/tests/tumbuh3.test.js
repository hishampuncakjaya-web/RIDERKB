/* Ujian 🎟️ Baucar Kedai, 🛒 Troli Tertinggal /* Ujian ⚡ Flash Sale & 🛍️ Pasar MYRIDERKU 👥 Pesan Bersama — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR.
   Cloudinary = stub (tests/cld-stub.js). Muat naik SEBENAR ke Cloudinary & push sebenar ke telefon BELUM diuji di sini.
   Jalankan: firebase emulators:exec --only auth,database --project demo-myriderku "node functions/tests/tumbuh3.test.js" */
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
    'customers/C1': cust, 'customers/C2': cust, 'customers/C3': Object.assign({}, cust, { name: 'Aminah Binti Ali' }), 'customers/C4': cust,
    'vendors/V1': { approved: true, name: 'Kedai Ujian', createdAt: now, wallet: 0 },
    'vshops/V1': { name: 'Kedai Ujian', addr: 'Jalan Kedai', lat: 6.127, lng: 102.240, open: true },
    'vmenu/V1': { m1: { n: 'Nasi Kerabu', p: 10, on: true, st: 50 }, m2: { n: 'Teh Ais', p: 3, on: true } },
  });
  const V = (uid, op, d, tok) => call('voucher', uid, Object.assign({ op }, d || {}), tok);
  const ord = (id, items, extra) => Object.assign({ vendorUid: 'V1', orderId: id, delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: 'online', items } }, extra || {});

  /* ================= 🎟️ Baucar Kedai ================= */
  await T('Baucar: suis MATI → Vendor tidak boleh cipta; kod pada pesanan ditolak', async () => {
    await fails(V('V1', 'set', { code: 'JIMAT10', pct: 10, min: 20, qty: 2, days: 7 }), 'failed-precondition', /belum diaktifkan/);
    await unlock(); await fails(call('createMarketplaceOrder', 'C1', ord('vcOff00001', { i0: { id: 'm1', q: 3 } }, { voucher: 'JIMAT10' })), 'failed-precondition', /belum diaktifkan/);
  });
  await T('Baucar: AKTIF → nilai salah ditolak; bukan Vendor ditolak; cipta JIMAT10', async () => {
    await flag('baucarKedai', true);
    await fails(V('V1', 'set', { code: 'X', pct: 10, min: 0, qty: 2, days: 7 }), 'invalid-argument');
    await fails(V('V1', 'set', { code: 'JIMAT10', pct: 70, min: 0, qty: 2, days: 7 }), 'invalid-argument', /5% hingga 50%/);
    await fails(V('C1', 'set', { code: 'JIMAT10', pct: 10, min: 20, qty: 2, days: 7 }), 'permission-denied');
    const r = await V('V1', 'set', { code: 'jimat10', pct: 10, min: 20, qty: 2, days: 7 });
    expect(r.code === 'JIMAT10', JSON.stringify(r));
    const l = await V(null, 'list', { v: 'V1' });
    expect(l.items.length === 1 && l.items[0].left === 2, JSON.stringify(l));
  });
  await T('Baucar: belanja minimum tidak cukup → ditolak dengan mesej jelas', async () => {
    await unlock(); await fails(call('createMarketplaceOrder', 'C1', ord('vcMin00001', { i0: { id: 'm2', q: 1 } }, { voucher: 'JIMAT10' })), 'failed-precondition', /minimum/);
  });
  await T('Baucar: diskaun pada harga Vendor; MARKUP MYRIDERKU KEKAL atas harga asal; jumlah klien disemak', async () => {
    await unlock();
    // 3 × Nasi Kerabu RM10: asal pelanggan 3×11 = 33. Vendor 10% → p 9; markup kekal RM1 seunit → cp 10; jumlah 30.
    const r = await call('createMarketplaceOrder', 'C1', ord('vcOk000001', { i0: { id: 'm1', q: 3 } }, { voucher: 'JIMAT10' }));
    const o = await val('vorders/V1/vcOk000001');
    expect(r.ok && o.items.i0.p === 9 && o.items.i0.cp === 10 && o.items.i0.vp === 10, JSON.stringify(o.items));
    expect(o.sub === 27 && o.markup === 3 && o.total === 30 && o.vc.code === 'JIMAT10' && o.vc.save === 3, JSON.stringify([o.sub, o.markup, o.total, o.vc]));
    await unlock(); await fails(call('createMarketplaceOrder', 'C2', Object.assign(ord('vcBad00001', { i0: { id: 'm1', q: 3 } }, { voucher: 'JIMAT10' }), { order: { name: 'Pelanggan', phone: '0123456789', pay: 'online', total: 33, items: { i0: { id: 'm1', q: 3 } } } })), 'failed-precondition', /Harga telah berubah/);
  });
  await T('Baucar: satu kegunaan seorang; kuota habis ditolak', async () => {
    await unlock(); await fails(call('createMarketplaceOrder', 'C1', ord('vcTwice001', { i0: { id: 'm1', q: 3 } }, { voucher: 'JIMAT10' })), 'failed-precondition', /sudah menggunakan/);
    await unlock(); await call('createMarketplaceOrder', 'C2', ord('vcOk000002', { i0: { id: 'm1', q: 2 } }, { voucher: 'JIMAT10' }));
    await unlock(); await fails(call('createMarketplaceOrder', 'C3', ord('vcFull0001', { i0: { id: 'm1', q: 2 } }, { voucher: 'JIMAT10' })), 'failed-precondition', /habis|tidak sah/);
    expect((await V(null, 'list', { v: 'V1' })).items.length === 0, 'baucar habis masih disenaraikan');
  });
  await T('Baucar: pembatalan pelanggan memulangkan kuota & kegunaan', async () => {
    await call('cancelMarketplaceOrder', 'C2', { vendorUid: 'V1', orderId: 'vcOk000002' });
    expect((await val('vcUse/V1/JIMAT10/n')) === 1, 'kuota tidak dipulangkan');
    await unlock(); const r = await call('createMarketplaceOrder', 'C3', ord('vcOk000003', { i0: { id: 'm1', q: 2 } }, { voucher: 'JIMAT10' }));
    expect(r.ok, 'pelanggan lain tidak boleh guna selepas pemulangan');
  });
  await T('Baucar: pesanan ditolak Vendor → kegunaan dipulangkan bila kuota nampak penuh', async () => {
    await V('V1', 'set', { code: 'SATU', pct: 20, min: 0, qty: 1, days: 1 });
    await unlock(); await call('createMarketplaceOrder', 'C1', ord('vcRej00001', { i0: { id: 'm2', q: 2 } }, { voucher: 'SATU' }));
    await call('updateVendorOrderStatus', 'V1', { orderId: 'vcRej00001', action: 'reject', reason: 'Habis' });
    await unlock(); const r = await call('createMarketplaceOrder', 'C4', ord('vcRej00002', { i0: { id: 'm2', q: 2 } }, { voucher: 'SATU' }));
    const o = await val('vorders/V1/vcRej00002');
    expect(r.ok && o.items.i0.p === 2.4 && o.items.i0.cp === 3.4, JSON.stringify(o.items));   // markup kekal RM1
  });
  await T('Baucar: item Flash tidak didiskaun berganda', async () => {
    await flag('flashSale', true);
    await call('flash', 'V1', { op: 'set', item: 'm1', price: 8, hours: 1, qty: 10 });
    await V('V1', 'set', { code: 'SEPARUH', pct: 50, min: 0, qty: 5, days: 1 });
    await unlock(); await call('createMarketplaceOrder', 'C4', ord('vcFs000001', { i0: { id: 'm1', q: 1 }, i1: { id: 'm2', q: 1 } }, { voucher: 'SEPARUH' }));
    const o = await val('vorders/V1/vcFs000001');
    expect(o.items.i0.p === 8 && !o.items.i0.vp && o.items.i1.p === 1.5 && o.vc.save === 1.5, JSON.stringify(o.items));
    await call('flash', 'V1', { op: 'stop', item: 'm1' }); await flag('flashSale', false);
  });
  await T('Baucar: Vendor hentikan → tidak boleh digunakan', async () => {
    await V('V1', 'stop', { code: 'SEPARUH' });
    await unlock(); await fails(call('createMarketplaceOrder', 'C3', ord('vcStop0001', { i0: { id: 'm2', q: 1 } }, { voucher: 'SEPARUH' })), 'failed-precondition', /tidak sah/);
    const m = await V('V1', 'mine');
    expect(m.items.find((x) => x.code === 'SEPARUH').active === false, 'masih aktif');
  });

  /* ================= 🛒 Troli Tertinggal ================= */
  const sent = [];
  const pushStub = { toUser: async (u, r, m) => { sent.push([u, m]); return 1; } };
  const featStub = { isOn: async (k) => !!((await val('settings/features/' + k)) || {}).on };
  const TR = require('../troli')(db, () => {}, () => false, { feat: featStub, push: pushStub });
  await T('Troli: suis MATI → tidak disimpan; tetamu tidak disimpan', async () => {
    const r = await call('troli', 'C1', { op: 'save', v: 'V1', items: { m1: 2 } });
    expect(r.saved === false && !(await val('carts/C1')), JSON.stringify(r));
    await flag('troliTertinggal', true);
    const a = await call('troli', 'C1', { op: 'save', v: 'V1', items: { m1: 2 } }, ANON);
    expect(a.saved === false, 'tetamu disimpan');
  });
  await T('Troli: disimpan (ID & kuantiti sahaja, tiada harga)', async () => {
    await call('troli', 'C1', { op: 'save', v: 'V1', items: { m1: 2, 'bad id!': 3, m2: 0 } });
    const c = await val('carts/C1');
    expect(c.v === 'V1' && c.items.m1 === 2 && Object.keys(c.items).length === 1 && c.n === 'Kedai Ujian' && !JSON.stringify(c).includes('"p"'), JSON.stringify(c));
  });
  await T('Troli: peringatan hanya selepas 30 minit, sekali sahaja, maks sekali sehari', async () => {
    let r = await TR.remind(Date.now());
    expect(r.sent === 0, 'dihantar terlalu awal');
    r = await TR.remind(Date.now() + 40 * 60e3);
    expect(r.sent === 1 && sent[0][0] === 'C1' && /Troli anda masih menunggu/.test(sent[0][1].title) && /troli=1/.test(sent[0][1].url), JSON.stringify(sent));
    r = await TR.remind(Date.now() + 60 * 60e3);
    expect(r.sent === 0, 'dihantar dua kali');
    await call('troli', 'C1', { op: 'save', v: 'V1', items: { m2: 1 } });   // troli sama kedai: kekal 'pushed'
    r = await TR.remind(Date.now() + 90 * 60e3); expect(r.sent === 0, 'dihantar semula untuk troli sama');
  });
  await T('Troli: pesanan dibuat → troli dipadam (tiada peringatan)', async () => {
    await call('troli', 'C4', { op: 'save', v: 'V1', items: { m2: 1 } });
    expect(!!(await val('carts/C4')), 'tidak disimpan');
    await unlock(); await call('createMarketplaceOrder', 'C4', ord('trOrder001', { i0: { id: 'm2', q: 1 } }));
    await new Promise((r) => setTimeout(r, 300));
    expect(!(await val('carts/C4')), 'troli tidak dipadam selepas pesanan');
  });
  await T('Troli: kedai tutup → tiada peringatan', async () => {
    await db.ref('cartPush').remove(); sent.length = 0;
    await db.ref('carts/C2').set({ v: 'V1', n: 'Kedai Ujian', items: { m1: 1 }, at: Date.now() - 2 * 3600e3, pushed: false });
    await db.ref('vshops/V1/open').set(false);
    const r = await TR.remind(); expect(r.sent === 0 && !sent.length, 'dihantar walaupun kedai tutup');
    await db.ref('vshops/V1/open').set(true);
  });

  /* ================= 👥 Pesan Bersama ================= */
  const G = (uid, op, d, tok) => call('grup', uid, Object.assign({ op }, d || {}), tok);
  let gid;
  await T('Grup: suis MATI → ditolak', async () => {
    await fails(G('C1', 'create', { v: 'V1' }), 'failed-precondition', /belum diaktifkan/);
  });
  await T('Grup: ketua buka kumpulan; tetamu tidak boleh', async () => {
    await flag('pesanBersama', true);
    await fails(G('C1', 'create', { v: 'V1' }, ANON), 'permission-denied');
    const r = await G('C1', 'create', { v: 'V1' });
    gid = r.gid; expect(/^g[a-z0-9]+$/.test(gid) && r.host === true && r.members.length === 1, JSON.stringify(r));
    const again = await G('C1', 'create', { v: 'V1' }); expect(again.gid === gid && again.reused, 'kumpulan berganda');
  });
  await T('Grup: rakan pilih item (item tidak sah ditapis); ketua nampak semua', async () => {
    await G('C3', 'set', { gid, items: { m1: 2, nope: 3 } });
    await G('C2', 'set', { gid, items: { m2: 1 } });
    const v = await G('C1', 'get', { gid });
    const a = v.members.find((m) => /Aminah/.test(m.n));
    expect(v.members.length === 3 && a.items.length === 1 && a.items[0].q === 2 && a.total === 22 && a.uid === null, JSON.stringify(v.members));
    expect(v.total === 26, 'jumlah ' + v.total);
  });
  await T('Grup: hanya ketua boleh tutup; tutup → item digabung', async () => {
    await fails(G('C3', 'close', { gid }), 'permission-denied');
    await G('C1', 'set', { gid, items: { m1: 1 } });
    const r = await G('C1', 'close', { gid });
    expect(r.items.m1 === 3 && r.items.m2 === 1 && r.people === 3, JSON.stringify(r));
    await fails(G('C2', 'set', { gid, items: { m2: 2 } }), 'failed-precondition', /ditutup/);
  });
  await T('Grup: ketua checkout BIASA (satu pesanan, harga pelayan seperti biasa)', async () => {
    await unlock(); const r = await call('createMarketplaceOrder', 'C1', ord('grOrder001', { i0: { id: 'm1', q: 3 }, i1: { id: 'm2', q: 1 } }));
    const o = await val('vorders/V1/grOrder001');
    expect(r.ok && o.total === 37, 'jumlah ' + o.total);   // 3×11 + 1×4
  });
  await T('Rules: carts/vvouch/vcUse/grup tidak dibuka kepada klien', async () => {
    const rules = JSON.parse(require('fs').readFileSync(__dirname + '/../../rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8')).rules;
    for (const k of ['carts', 'cartPush', 'vvouch', 'vcUse', 'grup', 'grupHost']) expect(!rules[k], 'rules membuka ' + k);
  });

  for (const k of ['baucarKedai', 'troliTertinggal', 'pesanBersama']) await flag(k, false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH BAUCAR/TROLI/GRUP: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
