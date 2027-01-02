/* Ujian pelayar ARKIB VENDOR (Admin) — emulator Auth+RTDB+Functions, projek demo-myriderku (TIADA produksi).
   Arkib: sembunyi & tutup kedai tanpa memadam data; disekat jika pesanan berjalan / jualan belum dibayar; boleh dipulihkan.
   Jalankan dari folder emulator: firebase emulators:exec --only auth,database,functions --project demo-myriderku "node functions/tests/vendor-archive-ui.emulator.js"
*/
const http = require('http'), fs = require('fs'), path = require('path');
require('./_buka-laci');
const { chromium } = require('playwright');
const ROOT = process.env.ROOT || path.join(__dirname, '..', '..'), FB = process.env.FIREBASE_SDK_DIR, SHOTS = process.env.SHOTS || '';
const NS = 'demo-myriderku', PROJ = 'demo-myriderku';
const R = []; const T = async (n, f) => { try { await f(); R.push(['PASS', n]); } catch (e) { R.push(['FAIL', n, String(e && e.message || e).split('\n').slice(0, 6).join(' ~ ').slice(0, 700)]); } };
const ok = (c, m) => { if (!c) throw new Error(m || 'assert'); };
http.createServer((q, s) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, u === '/' ? 'index.html' : u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
  const t = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' }[path.extname(f)] || 'application/octet-stream'; s.writeHead(200, { 'content-type': t }); fs.createReadStream(f).pipe(s); }).listen(8088);
const cfgPatch = `;(function(){window.RKB_CFG.apiUrl='';var C=window.RKB_CFG.firebase;C.projectId='${PROJ}';C.databaseURL='https://${NS}.firebaseio.com';C.authDomain='localhost';window.MYRIDERKU_FN_BASE='http://127.0.0.1:5001/${PROJ}/asia-southeast1/';
var o=firebase.initializeApp.bind(firebase);firebase.initializeApp=function(c,n){var a=o(c,n);try{a.auth().useEmulator('http://127.0.0.1:9099',{disableWarnings:true})}catch(e){}try{a.database().useEmulator('127.0.0.1',9000)}catch(e){}try{a.functions('asia-southeast1').useEmulator('127.0.0.1',5001)}catch(e){};return a}})();`;
const dbUrl = (p) => `http://127.0.0.1:9000/${p}.json?ns=${NS}&access_token=owner`;
const dbGet = async (p) => (await fetch(dbUrl(p))).json();
const dbPut = async (p, v) => fetch(dbUrl(p), { method: 'PUT', body: JSON.stringify(v) });
const authApi = (ep, b) => fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/${ep}?key=fake`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify(b) }).then((r) => r.json());
async function mkUser(email, pw) { const r = await authApi('accounts:signUp', { email, password: pw }); await fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/${PROJ}/accounts:update`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ localId: r.localId, emailVerified: true }) }); return r.localId; }
const lookup = async (uid) => ((await authApi('accounts:lookup', { localId: [uid] })).users || [])[0] || null;

(async () => {
  { const r = await fetch(`http://127.0.0.1:9000/.settings/rules.json?ns=${NS}`, { method: 'PUT', headers: { authorization: 'Bearer owner' }, body: fs.readFileSync(ROOT + '/rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8') }); if (!r.ok) throw new Error('rules ' + r.status); }
  const br = await chromium.launch(); const errs = [];
  async function ctx(desk) {
    const c = await br.newContext(desk ? { serviceWorkers: 'block', viewport: { width: 1280, height: 900 } } : { serviceWorkers: 'block', isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } });
    await c.addInitScript(() => { try { sessionStorage.setItem('rkb_skip_install', '1'); } catch (e) {} });
    await c.route('https://www.gstatic.com/firebasejs/**', (r) => { const f = FB + r.request().url().split('/').pop(); fs.existsSync(f) ? r.fulfill({ path: f, contentType: 'text/javascript' }) : r.fulfill({ status: 404, body: '' }); });
    await c.route('**/firebase-config.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(ROOT + '/firebase-config.js', 'utf8') + cfgPatch }));
    await c.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => r.request().url().startsWith('https://www.gstatic.com/firebasejs/') ? r.fallback() : r.abort());
    return c;
  }
  const watch = (p) => { p.on('pageerror', (e) => errs.push(p.url() + ' :: ' + e.message)); p.on('dialog', (d) => d.accept()); };
  const ADMIN_EMAIL = 'mnhzuan' + '@gmail.com';
  await mkUser(ADMIN_EMAIL, 'AdminRahsia1!');
  const vA = await mkUser('kedai.a@example.test', 'Rahsia123!'), vB = await mkUser('kedai.b@example.test', 'Rahsia123!');
  const T0 = Date.now() - 86400000;
  await dbPut('vendors/' + vA, { approved: true, name: 'Ali', shop: 'Kedai Arkib A', email: 'kedai.a@example.test' });
  await dbPut('vshops/' + vA, { name: 'Kedai Arkib A', cat: 'Makanan & Minuman', open: true, lat: 6.125, lng: 102.238 });
  await dbPut('vmenu/' + vA, { m1: { n: 'Nasi Kerabu', p: 8, st: -1, on: true } });
  await dbPut('vendors/' + vB, { name: 'Baru', shop: 'Kedai Palsu B', email: 'kedai.b@example.test' });   // belum diluluskan
  await dbPut('vorders/' + vA, { o1: { status: 'diterima', sub: 8, total: 9, createdAt: T0, customerUid: 'c1', items: { i0: { n: 'Nasi', q: 1, p: 8 } } },
    o2: { status: 'selesai', sub: 8, total: 9, createdAt: T0, t: { selesai: T0 + 1000 }, customerUid: 'c1', items: { i0: { n: 'Nasi', q: 1, p: 8 } } } });
  const dialogs = [];
  const c = await ctx(true), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  p.on('dialog', (d) => { dialogs.push(d.message()); d.type() === 'prompt' ? d.accept('Pendaftaran palsu') : d.accept(); });
  await p.goto('http://127.0.0.1:8088/admin.html');
  await p.waitForSelector('#em', { timeout: 30000 }); await p.fill('#em', ADMIN_EMAIL); await p.fill('#pw', 'AdminRahsia1!'); await p.click('#go');
  await p.waitForFunction(() => !document.getElementById('app').classList.contains('hide'), null, { timeout: 30000 });
  await p.evaluate(() => goTab('vendor'));
  const btn = (u, v) => `#vendors [data-v="${v}"][data-u="${u}"]`;
  await p.waitForSelector(btn(vA, 'ark'), { timeout: 20000 });

  if (SHOTS) await p.locator('[data-tab="vendor"]').screenshot({ path: SHOTS + '/admin-vendor.png' });
  await T('Carian & tapis Vendor: cari nama, tapis Menunggu kelulusan, kosongkan → semua kembali', async () => {
    await p.fill('#vQ', 'palsu b'); await p.waitForFunction(() => /1 daripada 2 vendor/.test(document.getElementById('vN').textContent), null, { timeout: 8000 });
    ok(/KEDAI PALSU B/.test(await p.textContent('#vendors')) && !/KEDAI ARKIB A/.test(await p.textContent('#vendors')), 'carian');
    await p.fill('#vQ', 'tiada kedai begini'); await p.waitForFunction(() => /Tiada vendor sepadan/.test(document.getElementById('vendors').textContent), null, { timeout: 8000 });
    await p.fill('#vQ', ''); await p.selectOption('#vF', 'wait'); await p.waitForFunction(() => /1 daripada 2 vendor/.test(document.getElementById('vN').textContent), null, { timeout: 8000 });
    ok(/KEDAI PALSU B/.test(await p.textContent('#vendors')), 'tapis menunggu');
    await p.selectOption('#vF', ''); await p.waitForFunction(() => /^2 vendor$/.test(document.getElementById('vN').textContent), null, { timeout: 8000 });
  });
  await T('Arkib disekat jika ada pesanan sedang berjalan — tiada perubahan data', async () => {
    dialogs.length = 0; await p.click(btn(vA, 'ark')); await p.waitForTimeout(1200);
    ok(dialogs.some((m) => /pesanan sedang berjalan/.test(m)), 'mesej: ' + dialogs.join(' / '));
    ok((await dbGet('vendors/' + vA + '/approved')) === true && !(await dbGet('settings/vendorArchive/' + vA)), 'data berubah');
  });
  await T('Arkib disekat jika ada jualan belum dibayar kepada Vendor (jumlah dipaparkan)', async () => {
    await dbPut('vorders/' + vA + '/o1/status', 'batal');
    dialogs.length = 0; await p.click(btn(vA, 'ark')); await p.waitForTimeout(1200);
    ok(dialogs.some((m) => /jualan belum dibayar.*RM8\.00/.test(m)), 'mesej: ' + dialogs.join(' / '));
    ok(!(await dbGet('settings/vendorArchive/' + vA)), 'diarkib walaupun belum dibayar');
  });
  await T('Selepas bayaran direkod → Arkib berjaya: kedai ditutup, digantung, rekod arkib; DATA TIDAK DIPADAM', async () => {
    await dbPut('vpayouts/' + vA + '/p1', { amt: 8, t: Date.now(), upto: T0 + 1000 });
    dialogs.length = 0; await p.click(btn(vA, 'ark'));
    for (let i = 0; i < 30 && !(await dbGet('settings/vendorArchive/' + vA)); i++) await p.waitForTimeout(300);
    const v = await dbGet('vendors/' + vA), s = await dbGet('vshops/' + vA), a = await dbGet('settings/vendorArchive/' + vA);
    ok(v.approved === false && v.suspended === true && v.archived === true && s.open === false && s.suspended === true && a && a.reason === 'Pendaftaran palsu', JSON.stringify({ v, s, a }));
    ok((await dbGet('vorders/' + vA + '/o2/sub')) === 8 && (await dbGet('vmenu/' + vA + '/m1/n')) === 'Nasi Kerabu' && (await dbGet('vpayouts/' + vA + '/p1/amt')) === 8 && v.email === 'kedai.a@example.test', 'data hilang');
  });
  await T('Senarai Admin: vendor diarkib disembunyikan; "Tunjuk arkib" memaparkannya dengan butang Pulihkan', async () => {
    await p.waitForFunction((u) => !document.querySelector('#vendors [data-u="' + u + '"]'), vA, { timeout: 10000 });
    await p.check('#vArk'); await p.waitForSelector(btn(vA, 'unark'), { timeout: 10000 });
    if (SHOTS) await p.locator('[data-tab="vendor"]').screenshot({ path: SHOTS + '/admin-arkib.png' });
    ok(/Diarkib/.test(await p.textContent('#vendors')) && (await p.textContent('#vArkN')) === '1', await p.textContent('#vendors'));
    await p.uncheck('#vArk');
  });
  await T('Pendaftaran belum diluluskan: "Tolak & arkib" satu tekan', async () => {
    await p.waitForSelector(btn(vB, 'ark')); ok(/Tolak & arkib/.test(await p.textContent(btn(vB, 'ark'))), 'label');
    await p.click(btn(vB, 'ark'));
    for (let i = 0; i < 30 && !(await dbGet('settings/vendorArchive/' + vB)); i++) await p.waitForTimeout(300);
    ok((await dbGet('vendors/' + vB + '/suspended')) === true && (await dbGet('vendors/' + vB + '/email')) === 'kedai.b@example.test', 'B');
  });
  await T('Pelanggan: kedai diarkib tidak dipaparkan dalam senarai Kedai', async () => {
    await dbPut('vendors/' + vB + '/x', null);
    const cv = await br.newContext({ serviceWorkers: 'block' }); await cv.route('https://www.gstatic.com/firebasejs/**', (r) => r.fulfill({ path: FB + r.request().url().split('/').pop(), contentType: 'text/javascript' }));
    await cv.route('**/firebase-config.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(ROOT + '/firebase-config.js', 'utf8') + cfgPatch }));
    await cv.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => r.request().url().startsWith('https://www.gstatic.com/firebasejs/') ? r.fallback() : r.abort());
    const vB2 = await mkUser('kedai.c@example.test', 'Rahsia123!');
    await dbPut('vendors/' + vB2, { approved: true, shop: 'Kedai Aktif C' }); await dbPut('vshops/' + vB2, { name: 'Kedai Aktif C', cat: 'Makanan & Minuman', open: true, lat: 6.12, lng: 102.23 });
    const pc = await cv.newPage(); await pc.goto('http://127.0.0.1:8088/customer-shop.html');
    await pc.waitForSelector('.mk-card', { timeout: 30000 }); const t = await pc.textContent('body');
    ok(/Kedai Aktif C/i.test(t) && !/Kedai Arkib A/i.test(t), 'senarai: ' + t.slice(0, 300)); await cv.close();
  });
  await T('Vendor diarkib log masuk portal → paparan digantung (tiada akses data)', async () => {
    const cv = await ctx(), pv = await cv.newPage(); await pv.goto('http://127.0.0.1:8088/vendor.html');
    await pv.waitForFunction(() => window.RKB && RKB.auth, null, { timeout: 30000 });
    await pv.evaluate(() => RKB.auth.signInWithEmailAndPassword('kedai.a@example.test', 'Rahsia123!'));
    await pv.waitForSelector('#susp:not(.hide)', { timeout: 20000 }); await cv.close();
  });
  await T('Pulihkan → vendor kembali (Digantung), rekod arkib dibuang; Aktifkan membuka semula akses', async () => {
    await p.check('#vArk'); await p.click(btn(vA, 'unark'));
    for (let i = 0; i < 30 && (await dbGet('settings/vendorArchive/' + vA)); i++) await p.waitForTimeout(300);
    const v = await dbGet('vendors/' + vA), s = await dbGet('vshops/' + vA);
    ok(!(await dbGet('settings/vendorArchive/' + vA)) && v.approved === false && v.suspended == null && v.archived == null && s.suspended == null, JSON.stringify({ v, s }));
    await p.uncheck('#vArk'); await p.waitForSelector(btn(vA, 'ok')); await p.click(btn(vA, 'ok')); await p.waitForTimeout(800);
    ok((await dbGet('vendors/' + vA + '/approved')) === true, 'aktif');
  });
  await T('Tiada ralat JavaScript', async () => { ok(!errs.length, errs.join(' / ')); });
  await br.close();
  R.forEach((r) => console.log(r[0] + ' | ' + r[1] + (r[2] ? ' || ' + r[2] : '')));
  console.log('JUMLAH ARKIB VENDOR: ' + R.filter((r) => r[0] === 'PASS').length + '/' + R.length + ' PASS');
  process.exit(R.some((r) => r[0] === 'FAIL') ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
