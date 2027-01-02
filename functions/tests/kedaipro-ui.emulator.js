/* MYRIDERKU — Ujian UI (emulator): Iklan Kedai (Ditaja) & Vendor Pro. Tiada sambungan LIVE. */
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
const LF = process.env.LEAFLET_DIR || '';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms, what) { const end = Date.now() + ms; let v; while (Date.now() < end) { v = await fn(); if (v) return v; await wait(400); } throw new Error('masa tamat: ' + what + ' ' + JSON.stringify(v)); }

(async () => {
  { const r = await fetch(`http://127.0.0.1:9000/.settings/rules.json?ns=${NS}`, { method: 'PUT', headers: { authorization: 'Bearer owner' }, body: fs.readFileSync(ROOT + '/rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8') }); if (!r.ok) throw new Error('rules ' + r.status); }
  const br = await chromium.launch(); const errs = [];
  async function ctx(rider) {
    const c = await br.newContext({ serviceWorkers: 'block', isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: SHOTS ? 2 : 1 });
    await c.addInitScript(() => { try { sessionStorage.setItem('rkb_skip_install', '1'); } catch (e) {} });
    if (rider) await c.addInitScript(() => { try { Object.defineProperty(navigator, 'standalone', { get: () => true }); } catch (e) {} });   // app Rider dipasang (PWA)
    await c.route('https://www.gstatic.com/firebasejs/**', (r) => { const f = FB + r.request().url().split('/').pop(); fs.existsSync(f) ? r.fulfill({ path: f, contentType: 'text/javascript' }) : r.fulfill({ status: 404, body: '' }); });
    await c.route('https://cdnjs.cloudflare.com/ajax/libs/leaflet/**', (r) => { const f = LF + '/' + r.request().url().split('/').pop().replace('.min.', '.'); fs.existsSync(f) ? r.fulfill({ path: f, contentType: f.endsWith('.css') ? 'text/css' : 'text/javascript' }) : r.abort(); });
    await c.route('**/firebase-config.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(ROOT + '/firebase-config.js', 'utf8') + cfgPatch }));
    await c.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => /^https:\/\/(www\.gstatic\.com\/firebasejs|cdnjs\.cloudflare\.com\/ajax\/libs\/leaflet)\//.test(r.request().url()) ? r.fallback() : r.abort());
    return c;
  }
  const now = Date.now();
  const ADMIN_EMAIL = fs.readFileSync(ROOT + '/functions/index.js', 'utf8').match(/ADMIN_EMAIL = "([^"]+)"/)[1];
  await mkUser(ADMIN_EMAIL, 'AdminRahsia1!');
  const vUid = await mkUser('vendor.kp@example.test', 'Rahsia123!'), v2 = await mkUser('vendor2.kp@example.test', 'Rahsia123!');
  for (const k of ['iklanKedai', 'vendorPro']) await dbPut('settings/features/' + k, { on: true, by: 'ujian', at: now });
  await dbPut('publicConfig/payment', { bank: 'Bank Ujian', acc: '1234567890', name: 'MYRIDERKU UJIAN' });
  await dbPut('vendors/' + vUid, { approved: true, name: 'Vendor KP', shop: 'Kedai Pro KP', wallet: 10 });
  await dbPut('vshops/' + vUid, { name: 'Kedai Pro KP', cat: 'Makanan & Minuman', open: true, approved: true, addr: 'Jalan Ujian, Kota Bharu', lat: 6.125, lng: 102.238 });
  await dbPut('vendors/' + v2, { approved: true, name: 'Vendor Dua', shop: 'Kedai Dua', wallet: 10 });
  await dbPut('vshops/' + v2, { name: 'Kedai Dua', cat: 'Makanan & Minuman', open: true, approved: true, addr: 'Jalan Lain, Kota Bharu', lat: 6.126, lng: 102.239 });
  await dbPut('vmenu/' + vUid, { m1: { n: 'Nasi Kerabu', p: 8, on: true }, m2: { n: 'Kuih Akok', p: 3, on: true } });
  for (let i = 0; i < 3; i++) await dbPut('vorders/' + vUid + '/kpo' + i, { status: 'selesai', customerUid: 'CUSTX' + (i % 2), sub: 10, total: 11, createdAt: now - (i + 1) * 3600e3, items: { i0: { id: 'm1', n: 'Nasi Kerabu', q: 1 } }, delivery: true });
  const kreq = 'k' + now.toString(36) + 'abcd';
  await dbPut('kpReq/' + kreq, { type: 'iklan', uid: v2, pkg: 'd7', area: '', areaN: 'Semua kawasan', sen: 2500, resit: 'http://127.0.0.1:8088/icon-192.png', ref: 'TRX-UJI', status: 'menunggu', at: now, shop: 'Kedai Dua' });
  await dbPut('kpReqU/' + v2 + '/' + kreq, now);
  await T('ADMIN: permohonan dengan resit dipapar; Lulus → iklan aktif & hasil bulan ini dikemas kini', async () => {
    const c = await ctx(), a = await c.newPage(); a.on('pageerror', (e) => errs.push('admin ' + e.message)); a.on('dialog', (d) => d.accept());
    await a.goto('http://127.0.0.1:8088/admin-kedaipro.html'); await a.waitForFunction(() => window.firebase && firebase.apps.length > 1, null, { timeout: 30000 });
    await a.evaluate((e) => firebase.app('admin').auth().signInWithEmailAndPassword(e, 'AdminRahsia1!'), ADMIN_EMAIL);
    await a.waitForSelector('[data-id="' + kreq + '"] [data-a="a_lulus"]', { timeout: 30000 });
    ok(/Kedai Dua/i.test(await a.textContent('#lst')) && /RM25\.00/.test(await a.textContent('#lst')), 'butiran');
    if (SHOTS) await a.screenshot({ path: SHOTS + '/kp-admin.png' });
    await a.click('[data-id="' + kreq + '"] [data-a="a_lulus"]');
    await until(async () => (await dbGet('kpReq/' + kreq + '/status')) === 'lulus', 20000, 'lulus');
    ok(await dbGet('iklan/' + kreq), 'iklan tidak dicipta');
    await until(async () => /RM25\.00/.test(await a.textContent('#hasil')), 15000, 'hasil');
    await a.click('[data-s="aktif"]'); await a.waitForFunction(() => /Kedai Dua/i.test(document.getElementById('lst').textContent), null, { timeout: 15000 });
    await c.close();
  });
  await T('PELANGGAN: bahagian "Kedai pilihan · Ditaja" muncul dengan label jelas; klik dikira & kedai dibuka', async () => {
    const c = await ctx(), p = await c.newPage(); p.on('pageerror', (e) => errs.push('customer ' + e.message));
    await p.goto('http://127.0.0.1:8088/customer-shop.html');
    await p.waitForSelector('#adBox [data-ad]', { timeout: 40000 });
    const t = await p.textContent('#adBox'); ok(/Ditaja/.test(t) && /KEDAI DUA/i.test(t) && !/Kedai Pro KP/i.test(t), t);
    if (SHOTS) await p.screenshot({ path: SHOTS + '/kp-customer.png' });
    await p.click('#adBox [data-ad]');
    await until(async () => ((await dbGet('iklanStat/' + kreq)) || {}).c === 1, 15000, 'klik');
    await c.close();
  });
  await T('VENDOR: tab Jualan → Laporan Kedai (asas), pakej Iklan & Pro dengan maklumat bayaran; pilih pakej → butang resit aktif', async () => {
    const c = await ctx(), v = await c.newPage(); v.on('pageerror', (e) => errs.push('vendor ' + e.message));
    await v.goto('http://127.0.0.1:8088/vendor.html'); await v.waitForFunction(() => window.RKB && RKB.auth, null, { timeout: 30000 });
    await v.evaluate(() => RKB.auth.signInWithEmailAndPassword('vendor.kp@example.test', 'Rahsia123!'));
    await v.waitForSelector('.nav [data-n="sales"]', { timeout: 30000 }); await wait(2500);
    await v.evaluate(() => document.querySelector('.nav [data-n="sales"]').click());
    await v.waitForFunction(() => /Laporan Kedai/.test((document.querySelector('[data-p="sales"]') || {}).textContent || ''), null, { timeout: 30000 });
    const t = await v.textContent('[data-p="sales"]');
    ok(/RM30\.00/.test(t) && /Nasi Kerabu/.test(t) && /Vendor Pro/.test(t) && /1234567890/.test(t) && /Iklankan kedai anda/.test(t), t.slice(0, 400));
    ok(!/Kuih Akok/i.test(t), 'menu tak laku sepatutnya Pro sahaja');
    await v.click('[data-p="sales"] [data-pk="d7"]');
    ok(/Muat naik resit/.test(await v.textContent('#kpGo')) && !(await v.$eval('#kpGo', (b) => b.disabled)), 'butang resit');
    await wait(900); if (SHOTS) await v.screenshot({ path: SHOTS + '/kp-vendor.png', fullPage: true });
    R.push(['NOTA', 'Muat naik resit sebenar ke Cloudinary tidak dapat diuji di emulator UI (rangkaian) — laluan mohon diuji dengan stub dalam kedaipro.test.js.']);
    /* Vendor Pro: laporan lanjutan */
    await dbPut('vendorPro/' + vUid, { until: now + 30 * 864e5, since: now });
    await v.evaluate(() => MRKKedaiPro.paint());
    await v.waitForFunction(() => /PRO/.test(document.querySelector('[data-p="sales"]').textContent) && /Kuih Akok/i.test(document.querySelector('[data-p="sales"]').textContent), null, { timeout: 20000 });
    await wait(1500); ok((await v.$$('[data-p="sales"] .kp-h')).length === 1, 'laporan berganda selepas dimuat semula');
    const t2 = await v.textContent('[data-p="sales"]'); ok(/paling sibuk/.test(t2) && /Pelanggan berulang/.test(t2) && /Vendor Pro aktif sehingga/.test(t2), t2.slice(0, 500));
    await wait(900); if (SHOTS) await v.screenshot({ path: SHOTS + '/kp-vendor-pro.png', fullPage: true });
    await c.close();
  });
  await T('Tiada ralat JavaScript', async () => ok(!errs.length, errs.join(' ; ')));
  for (const k of ['iklanKedai', 'vendorPro']) await dbPut('settings/features/' + k, null);
  await br.close();
  for (const r of R) console.log(r.join(' | '));
  const f = R.filter((r) => r[0] === 'FAIL').length;
  console.log(`\nJUMLAH IKLAN & VENDOR PRO UI: ${R.filter((r) => r[0] === 'PASS').length}/${R.filter((r) => r[0] !== 'NOTA').length} PASS`);
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
