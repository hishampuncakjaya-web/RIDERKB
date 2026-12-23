/* MYRIDERKU — Ujian UI (emulator): Pasar Borong Tempatan. Tiada sambungan LIVE. */
const http = require('http'), fs = require('fs'), path = require('path');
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
  const sUid = await mkUser('pemborong.bo@example.test', 'Rahsia123!'), s2 = await mkUser('pengilang.bo@example.test', 'Rahsia123!'), bUid = await mkUser('kedai.bo@example.test', 'Rahsia123!');
  await dbPut('settings/features/pasarBorong', { on: true, by: 'ujian', at: now });
  await dbPut('vendors/' + sUid, { approved: true, name: 'Borong Maju', shop: 'Borong Maju' }); await dbPut('vshops/' + sUid, { name: 'Borong Maju Enterprise', addr: 'Jalan Industri, Kota Bharu', lat: 6.12, lng: 102.24, open: true });
  await dbPut('vendors/' + s2, { approved: true, name: 'Kilang B', shop: 'Kilang B' }); await dbPut('vshops/' + s2, { name: 'Kilang B', lat: 6.05, lng: 102.24 });
  await dbPut('borongS/' + sUid, { status: 'lulus', ssm: '202301234567', nama: 'Borong Maju Enterprise', jenis: 'Pemborong', at: now });
  await dbPut('borongS/' + s2, { status: 'menunggu', ssm: 'JM0123456-X', nama: 'Kilang Kerepek B', jenis: 'Pengilang', at: now });
  await dbPut('bmenu/' + sUid, { b1: { n: 'Air Mineral 500ml', unit: 'Karton 24 botol', cat: 'Minuman', tiers: [{ q: 5, p: 12 }, { q: 10, p: 11 }, { q: 50, p: 10 }], at: now, on: true }, b2: { n: 'Gula Pasir', unit: 'Guni 10kg', cat: 'Makanan kering & runcit', tiers: [{ q: 2, p: 28 }], at: now, on: true } });
  await dbPut('customers/' + bUid, { name: 'Kedai Pak Ali', phone: '60123456789', profileComplete: true, status: 'active', createdAt: now - 90 * 864e5 });
  await dbPut('orders/estDone' + bUid + 'x', { status: 'selesai', customerUid: bUid }); await dbPut('custOrders/' + bUid + '/estDone' + bUid + 'x', { k: 'o', pay: 'cash', at: 1 });
  const login = async (p, e) => { await p.waitForFunction(() => window.RKB && RKB.auth, null, { timeout: 30000 }); await p.evaluate((x) => RKB.auth.signInWithEmailAndPassword(x, 'Rahsia123!'), e); await p.reload(); };
  await T('PEMBELI: senarai pembekal disahkan → kedai borong: harga tier, kuantiti minimum, harga turun ikut kuantiti; pesanan borong bayar online → jejak pesanan', async () => {
    const c = await ctx(); await c.grantPermissions(['geolocation']); await c.setGeolocation({ latitude: 6.13, longitude: 102.25 });
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push('pembeli ' + e.message));
    await p.goto('http://127.0.0.1:8088/borong.html'); await login(p, 'kedai.bo@example.test');
    await p.waitForSelector('[data-v="' + sUid + '"]', { timeout: 30000 });
    ok(!(await p.$('[data-v="' + s2 + '"]')), 'pembekal belum lulus tidak patut dipapar');
    if (SHOTS) { await wait(400); await p.screenshot({ path: SHOTS + '/bo-senarai.png' }); }
    await p.click('[data-v="' + sUid + '"]'); await p.waitForSelector('[data-i="b1"]');
    ok(/5\+ : RM13\.20/.test(await p.textContent('[data-i="b1"]')), 'harga tier pelanggan (12 + RM1.20)');
    await p.click('[data-i="b1"] [data-d="1"]');
    ok((await p.inputValue('[data-i="b1"] input')) === '5', 'tekan + pertama = kuantiti minimum');
    await p.fill('[data-i="b1"] input', '3'); await p.dispatchEvent('[data-i="b1"] input', 'change');
    ok(/Min\. 5/.test(await p.textContent('[data-i="b1"]')) && await p.isDisabled('#boGo'), 'bawah minimum disekat');
    await p.fill('[data-i="b1"] input', '12'); await p.dispatchEvent('[data-i="b1"] input', 'change');
    ok(/12 × RM12\.10 = RM145\.20/.test(await p.textContent('[data-i="b1"]')), 'tier 10+ : ' + await p.textContent('[data-i="b1"] .bo-q'));
    await p.fill('#boN', 'Kedai Pak Ali'); await p.fill('#boP', '0123456789'); await p.click('#boGeo');
    await p.waitForFunction(() => /Lokasi dikesan/.test(document.getElementById('boGeo').textContent));
    await p.fill('#boAd', 'Kedai Pak Ali, Jalan Sultan, Kota Bharu');
    ok(/Pesan &? ?bayar/.test(await p.textContent('#boGo')) || /bayar/.test(await p.textContent('#boGo')), 'butang');
    if (SHOTS) { await wait(400); await p.screenshot({ path: SHOTS + '/bo-kedai.png', fullPage: true }); }
    await p.click('#boGo');
    await p.waitForURL(/customer-shop\.html\?v=/, { timeout: 30000 });
    const o = new URL(p.url()).searchParams.get('o'), vo = await dbGet('vorders/' + sUid + '/' + o);
    ok(vo && vo.borong && vo.pay === 'online' && vo.sub === 132 && vo.payHold && /BORONG/.test(vo.notes), JSON.stringify(vo && { b: vo.borong, pay: vo.pay, sub: vo.sub, h: vo.payHold }));
    await p.waitForSelector('#k1slot', { state: 'attached', timeout: 30000 });
    if (SHOTS) { await wait(800); await p.screenshot({ path: SHOTS + '/bo-bayar.png' }); }
    await c.close();
  });
  let RQ;
  await T('MINTA SEBUT HARGA: pembeli siar permintaan; pembekal sebut harga di tab Pembekal; pembeli Terima → Pesan (harga khas)', async () => {
    const c = await ctx(), p = await c.newPage(); p.on('pageerror', (e) => errs.push('rfq ' + e.message)); p.on('dialog', (d) => d.accept());
    await p.goto('http://127.0.0.1:8088/borong.html#rfq'); await login(p, 'kedai.bo@example.test');
    await p.waitForSelector('#qGo', { timeout: 30000 });
    await p.fill('#qN', 'Telur Gred A'); await p.fill('#qQ', '40'); await p.fill('#qU', 'Papan 30 biji'); await p.fill('#qT', 'Hantar setiap Isnin'); await p.click('#qGo');
    await p.waitForSelector('[data-q]', { timeout: 20000 }); RQ = await p.getAttribute('[data-q]', 'data-q');
    const s = await ctx(), sp = await s.newPage(); sp.on('pageerror', (e) => errs.push('pembekal ' + e.message));
    await sp.goto('http://127.0.0.1:8088/borong.html#pembekal'); await login(sp, 'pemborong.bo@example.test');
    await sp.waitForSelector('[data-rq="' + RQ + '"]', { timeout: 30000 });
    await sp.fill('[data-rq="' + RQ + '"] .qp', '11.50'); await sp.fill('[data-rq="' + RQ + '"] .qm', '20'); await sp.fill('[data-rq="' + RQ + '"] .qd', '1');
    await sp.click('[data-rq="' + RQ + '"] [data-qt]');
    await sp.waitForFunction((k) => /Sebut harga anda: RM11\.50/.test((document.querySelector('[data-rq="' + k + '"]') || {}).textContent || ''), RQ, { timeout: 20000 });
    if (SHOTS) { await wait(400); await sp.screenshot({ path: SHOTS + '/bo-pembekal.png', fullPage: true }); }
    await s.close();
    await p.reload(); await p.waitForSelector('[data-acc]', { timeout: 30000 });
    ok(/Borong Maju Enterprise/.test(await p.textContent('[data-q]')) && /RM12\.65/.test(await p.textContent('[data-q]')), 'sebut harga dipapar dengan harga pelanggan');
    if (SHOTS) { await wait(400); await p.screenshot({ path: SHOTS + '/bo-rfq.png', fullPage: true }); }
    await p.click('[data-acc]'); await p.waitForSelector('[data-shop]', { timeout: 20000 }); await p.click('[data-shop]');
    await p.waitForSelector('[data-i="rfq_' + RQ + '"]', { timeout: 20000 });
    ok(/Harga sebut harga anda/.test(await p.textContent('[data-i="rfq_' + RQ + '"]')), 'item khas');
    await c.close();
  });
  await T('PEMBEKAL: tambah produk dengan tingkat harga; tingkat tidak sah ditolak dengan mesej jelas', async () => {
    const c = await ctx(), p = await c.newPage(); p.on('pageerror', (e) => errs.push('produk ' + e.message));
    await p.goto('http://127.0.0.1:8088/borong.html#pembekal'); await login(p, 'pemborong.bo@example.test');
    await p.waitForSelector('#iGo', { timeout: 30000 });
    await p.fill('#iN', 'Minyak Masak'); await p.fill('#iU', 'Karton 12 botol'); const tq = await p.$$('.tq'), tp = await p.$$('.tp');
    await tq[0].fill('2'); await tp[0].fill('60'); await tq[1].fill('10'); await tp[1].fill('65'); await p.click('#iGo');
    await p.waitForFunction(() => /harga sama atau lebih rendah/.test(document.getElementById('iE').textContent), null, { timeout: 15000 });
    await tp[1].fill('57'); await p.click('#iGo');
    await until(async () => Object.values((await dbGet('bmenu/' + sUid)) || {}).some((m) => m.n === 'Minyak Masak' && m.tiers.length === 2), 20000, 'produk disimpan');
    await c.close();
  });
  await T('ADMIN: senarai Menunggu papar SSM; Lulus → pembekal aktif', async () => {
    const c = await ctx(), a = await c.newPage(); a.on('pageerror', (e) => errs.push('admin ' + e.message)); a.on('dialog', (d) => d.accept());
    await a.goto('http://127.0.0.1:8088/admin-borong.html'); await a.waitForFunction(() => window.firebase && firebase.apps.length > 1, null, { timeout: 30000 });
    await a.evaluate((e) => firebase.app('admin').auth().signInWithEmailAndPassword(e, 'AdminRahsia1!'), ADMIN_EMAIL);
    await a.waitForSelector('[data-id="' + s2 + '"]', { timeout: 30000 });
    ok(/JM0123456-X/.test(await a.textContent('[data-id="' + s2 + '"]')), 'SSM');
    if (SHOTS) { await wait(400); await a.screenshot({ path: SHOTS + '/bo-admin.png' }); }
    await a.click('[data-id="' + s2 + '"] [data-a="a_lulus"]');
    await until(async () => (await dbGet('borongS/' + s2 + '/status')) === 'lulus', 20000, 'lulus');
    await c.close();
  });
  await T('Tiada ralat JavaScript', async () => ok(!errs.length, errs.join(' ; ')));
  await dbPut('settings/features/pasarBorong', null);
  await br.close();
  for (const r of R) console.log(r.join(' | '));
  const f = R.filter((r) => r[0] === 'FAIL').length;
  console.log(`\nJUMLAH PASAR BORONG UI: ${R.filter((r) => r[0] === 'PASS').length}/${R.filter((r) => r[0] !== 'NOTA').length} PASS`);
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
