/* Ujian 📍 Halaman Kawasan (Google) & 🎁 MYRIDERKU Wrapped — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR.
   Jalankan: firebase emulators:exec --only auth,database --project demo-myriderku "node functions/tests/kawasan-wrapped.test.js" */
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
const order = (id, q, cust) => ({ vendorUid: 'VNDR01', orderId: id, delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: 'online', items: { i0: { id: 'm1', q } } } });
const cust = { phone: '60123456789', profileComplete: true, name: 'Pelanggan Ujian', address: 'Jalan 1', status: 'active', createdAt: now };
const mkRes = () => { const r = { st: 0, h: {}, body: '', loc: '' }; r.set = (k, v) => { r.h[k] = v; return r; }; r.status = (s) => { r.st = s; return r; }; r.send = (b) => { r.body = String(b); return r; }; r.redirect = (s, l) => { r.st = s; r.loc = l; return r; }; return r; };
const get = async (name, q, ua) => { const r = mkRes(); await fn[name]({ query: q || {}, headers: { host: 'api.contoh.test', 'user-agent': ua || 'Mozilla/5.0', 'x-forwarded-for': '7.7.7.7' }, path: '/' }, r); return r; };
const Y = new Date(now + 8 * 3600e3).getUTCFullYear();
const at = (m, d, h) => Date.UTC(Y, m, d, h - 8, 0);   // waktu MYT

(async () => {
  await db.ref().set(null);
  await db.ref().update({
    'settings/finance': { formulaStart: now - 1000 },
    'customers/C1': Object.assign({}, cust, { name: 'aminah binti ali' }), 'customers/C2': cust,
    'riders/R1': { name: 'Faiz Hakimi', approved: true },
    'vendors/VNDR01': { approved: true, name: 'Kedai A' }, 'vendors/VNDR02': { approved: true, name: 'Kedai B' }, 'vendors/VNDR03': { approved: true, name: 'Kedai C' }, 'vendors/VNDR04': { approved: true, name: 'Kedai D' },
    'vshops/VNDR01': { name: 'Nasi Kerabu Kak Yah', cat: 'Makanan & Minuman', addr: 'Jalan Pasar, Wakaf Bharu', open: true, rating: { avg: 4.6, count: 12 } },
    'vshops/VNDR02': { name: 'Kopitiam Bandar', cat: 'Makanan & Minuman', addr: 'Jalan Hilir', lat: 6.1256, lng: 102.2390, open: false },
    'vshops/VNDR03': { name: 'Kedai Runcit Pak Mat', cat: 'Runcit', addr: 'Kg Baru, Wakaf Bharu', open: true },
    'vshops/VNDR04': { name: 'Kedai Jauh', cat: 'Runcit', addr: 'Gua Musang', lat: 4.88, lng: 101.96, open: true },
    'vmenu/VNDR01': { m1: { n: 'Nasi Kerabu', p: 8, on: true }, m2: { n: 'Air Sirap', p: 2, on: true }, m3: { n: 'Habis', p: 15, on: true, st: 0 } },
    'vmenu/VNDR03': { a: { n: 'Telur 10 biji', p: 5, on: true } },
    'settings/vendorArchive/V9': true,
  });

  /* ================= 📍 Halaman Kawasan ================= */
  await T('Kawasan: alamat → kawasan; koordinat → kawasan terdekat; luar jejari → tiada', async () => {
    const K = require('../kawasan');
    expect(K.areaOf({ addr: 'Jalan Pasar, Wakaf Bharu' }, K.DEFAULT_AREAS) === 'wakaf-bharu', 'alamat');
    expect(K.areaOf({ addr: 'Jalan Hilir', lat: 6.1256, lng: 102.2390 }, K.DEFAULT_AREAS) === 'kota-bharu', 'koordinat');
    expect(K.areaOf({ addr: 'Gua Musang', lat: 4.88, lng: 101.96 }, K.DEFAULT_AREAS) === null, 'luar kawasan');
  });
  await T('Kawasan /k/wakaf-bharu: kedai sebenar, harga pelanggan app (vPrice), JSON-LD, item habis tidak dipapar', async () => {
    const r = await get('areaPage', { a: 'wakaf-bharu' });
    expect(r.st === 200, 'status ' + r.st);
    expect(/Nasi Kerabu Kak Yah/.test(r.body) && /Kedai Runcit Pak Mat/.test(r.body) && !/Kopitiam Bandar/.test(r.body) && !/Kedai Jauh/.test(r.body), 'senarai kedai salah');
    expect(/RM9\.00/.test(r.body) && /RM3\.00/.test(r.body), 'harga bukan harga pelanggan app');   // 8+1, 2+1 (markup min RM1)
    expect(!/>Habis</.test(r.body) && !/RM16\.00/.test(r.body), 'item habis dipapar');
    expect(/"@type":"ItemList"/.test(r.body) && /"@type":"BreadcrumbList"/.test(r.body) && /rel="canonical" href="https:\/\/api\.contoh\.test\/k\/wakaf-bharu"/.test(r.body), 'SEO tag hilang');
    expect(/\/nasi-kerabu-kak-yah"/.test(r.body) && /★ 4\.6 \(12\)/.test(r.body), 'pautan/rating');
    expect(!/komisen|caj platform|markup/i.test(r.body), 'dedah dalaman');
  });
  await T('Kawasan + kategori /k/wakaf-bharu/runcit; kategori/kawasan tiada → 404 noindex', async () => {
    const r = await get('areaPage', { a: 'wakaf-bharu', c: 'runcit' });
    expect(r.st === 200 && /Kedai Runcit Pak Mat/.test(r.body) && !/Nasi Kerabu Kak Yah/.test(r.body) && /Runcit di Wakaf Bharu/.test(r.body), 'kategori');
    const x = await get('areaPage', { a: 'wakaf-bharu', c: 'elektronik' }); expect(x.st === 404 && /noindex/.test(x.body), 'kategori tiada');
    const y = await get('areaPage', { a: 'bachok' }); expect(y.st === 404 && /noindex/.test(y.body), 'kawasan kosong mesti 404');
    const z = await get('areaPage', { a: '../etc' }); expect(z.st === 404, 'slug tidak sah');
  });
  await T('Kawasan /k: senarai kawasan yang ada kedai sahaja', async () => {
    const r = await get('areaPage', {});
    expect(r.st === 200 && /Wakaf Bharu/.test(r.body) && /Kota Bharu/.test(r.body) && !/Bachok/.test(r.body), r.body.slice(0, 200));
  });
  await T('Kawasan: kedai digantung/diarkib tidak dipapar; Admin boleh tambah kawasan di settings/kawasan', async () => {
    await db.ref('vshops/VNDR03/suspended').set(true);
    const r = await get('areaPage', { a: 'wakaf-bharu' }); expect(!/Kedai Runcit Pak Mat/.test(r.body), 'kedai digantung dipapar');
    await db.ref('vshops/VNDR03/suspended').remove();
    await db.ref('settings/kawasan/gua-musang').set({ n: 'Gua Musang', lat: 4.88, lng: 101.96, r: 5 });
    const g = await get('areaPage', { a: 'gua-musang' }); expect(g.st === 200 && /Kedai Jauh/.test(g.body), 'kawasan Admin');
  });
  await T('Sitemap memuatkan /k, /k/<kawasan> & /k/<kawasan>/<kategori>; robots benarkan /k', async () => {
    const s = await get('sitemap', {});
    expect(/\/k<\/loc>/.test(s.body) && /\/k\/wakaf-bharu<\/loc>/.test(s.body) && /\/k\/wakaf-bharu\/runcit<\/loc>/.test(s.body) && /\/nasi-kerabu-kak-yah<\/loc>/.test(s.body), s.body.slice(0, 400));
    expect(!/\/k\/bachok/.test(s.body), 'kawasan kosong dalam sitemap');
    const rb = await get('robotsTxt', {}); expect(/Allow: \/k/.test(rb.body), 'robots');
  });

  /* ================= 🎁 Wrapped ================= */
  await db.ref().update({
    'vorders/VNDR01/o1': { customerUid: 'C1', status: 'selesai', createdAt: at(2, 5, 21), t: { selesai: at(2, 5, 22) }, items: { i0: { id: 'm1', n: 'Nasi Kerabu', q: 2 } }, rating: { stars: 5 } },
    'vorders/VNDR01/o2': { customerUid: 'C1', status: 'selesai', createdAt: at(2, 9, 22), t: { selesai: at(2, 9, 23) }, items: { i0: { id: 'm1', n: 'Nasi Kerabu', q: 1 } }, delivery: true, rating: { stars: 4 } },
    'vorders/VNDR01/o3': { customerUid: 'C2', status: 'selesai', createdAt: at(5, 1, 13), t: { selesai: at(5, 1, 13) }, items: { i0: { id: 'm2', n: 'Air Sirap', q: 3 } } },
    'vorders/VNDR01/o4': { customerUid: 'C1', status: 'batal', createdAt: at(4, 1, 13), items: { i0: { id: 'm1', n: 'Nasi Kerabu', q: 9 } } },
    'vorders/VNDR01/o5': { customerUid: 'C2', status: 'selesai', createdAt: at(6, 1, 13), t: { selesai: at(6, 1, 13) }, items: { i0: { id: 'm2', n: 'Air Sirap', q: 1 } } },
    'vorders/VNDR03/p1': { customerUid: 'C1', status: 'selesai', createdAt: at(2, 20, 23), t: { selesai: at(2, 20, 23) }, items: { i0: { id: 'a', n: 'Telur 10 biji', q: 1 } } },
    'vorders/VNDR03/old': { customerUid: 'C1', status: 'selesai', createdAt: Date.UTC(Y - 1, 5, 1), t: { selesai: Date.UTC(Y - 1, 5, 1) }, items: { i0: { id: 'a', n: 'Telur 10 biji', q: 50 } } },
    'orders/o2': { customerUid: 'C1', riderUid: 'R1', riderName: 'Faiz Hakimi', status: 'selesai', createdAt: at(2, 9, 22), t: { selesai: at(2, 9, 23) }, km: 4.2, marketplace: { vendorUid: 'VNDR01' }, rating: { stars: 5 } },
    'orders/d1': { customerUid: 'C1', riderUid: 'R1', riderName: 'Faiz Hakimi', status: 'selesai', createdAt: at(7, 2, 10), t: { selesai: at(7, 2, 11) }, km: 6.8 },
    'orders/d2': { customerUid: 'C2', riderUid: 'R1', riderName: 'Faiz Hakimi', status: 'selesai', createdAt: at(7, 3, 10), t: { selesai: at(7, 3, 11) }, km: 3, rating: { stars: 4 } },
    'orders/d3': { customerUid: 'C2', riderUid: 'R1', status: 'batal', createdAt: at(7, 4, 10), km: 50 },
  });
  await T('Wrapped: suis MATI → enabled:false (tiada data dikira)', async () => {
    const r = await call('wrapped', 'C1', { role: 'customer' });
    expect(r.enabled === false && !(await val('wrapped')), JSON.stringify(r));
  });
  await T('Wrapped Pelanggan: kiraan dari pesanan selesai tahun ini sahaja; penghantaran kedai tidak dikira dua kali', async () => {
    await flag('wrapped', true);
    const r = await call('wrapped', 'C1', { role: 'customer' });
    expect(r.enabled && r.enough && r.total === 4 && r.shopOrders === 3 && r.sendOrders === 1 && r.vendors === 2, JSON.stringify(r));
    expect(r.topShops[0].n === 'Nasi Kerabu Kak Yah' && r.topShops[0].c === 2 && r.topItem.n === 'Nasi Kerabu' && r.topItem.q === 3, JSON.stringify([r.topShops, r.topItem]));
    expect(r.topRider.n === 'Faiz H.' && r.topRider.c === 2 && r.bestMonth.m === 'Mac' && r.persona.k === 'malam' || r.persona.k === 'supper', JSON.stringify([r.topRider, r.bestMonth, r.persona]));
    expect(r.name === 'Aminah B.' && !/RM|total\b.*\d+\.\d\d/.test(JSON.stringify(r)), 'nama / wang: ' + JSON.stringify(r));
    expect(!!(await val('wrapped/' + Y + '/customer/C1/at')), 'cache');
  });
  await T('Wrapped Rider: penghantaran selesai, km, pelanggan, purata bintang; bukan Rider ditolak', async () => {
    const r = await call('wrapped', 'R1', { role: 'rider' });
    expect(r.enough && r.total === 3 && r.km === 14 && r.customers === 2 && r.rating.avg === 4.5 && r.rating.count === 2, JSON.stringify(r));
    await fails(call('wrapped', 'C1', { role: 'rider' }), 'permission-denied');
  });
  await T('Wrapped Vendor: pesanan selesai, pelanggan berulang, menu terlaris; bukan Vendor ditolak', async () => {
    const r = await call('wrapped', 'VNDR01', { role: 'vendor' });
    expect(r.enough && r.total === 4 && r.customers === 2 && r.repeat === 2 && r.topItems[0].n === 'Air Sirap' && r.topItems[0].q === 4 && r.rating.avg === 4.5, JSON.stringify(r));
    await fails(call('wrapped', 'C2', { role: 'vendor' }), 'permission-denied');
  });
  await T('Wrapped: tiada pesanan → enough:false (tiada angka rekaan); perlu log masuk', async () => {
    await db.ref('customers/C9').set(cust);
    const r = await call('wrapped', 'C9', { role: 'customer' }); expect(r.enabled && r.enough === false && r.total === undefined, JSON.stringify(r));
    await fails(call('wrapped', null, { role: 'customer' }), 'unauthenticated');
  });
  await T('Rules: wrapped/ tidak dibuka kepada klien', async () => {
    const rules = JSON.parse(require('fs').readFileSync(__dirname + '/../../rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8')).rules;
    expect(!rules.wrapped, 'rules membuka wrapped');
  });

  await flag('wrapped', false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH KAWASAN & WRAPPED: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
