/* Ujian luar talian Customer App (Playwright + Firebase tiruan; TIDAK menyentuh produksi).
   Jalankan: LEAFLET_DIR=<node_modules/leaflet/dist> node customer-app/tests/offline.js
   Menguji: Service Worker berdaftar dengan skop /customer-app/ sahaja, shell dibuka semula ketika luar talian,
   banner luar talian dipaparkan, dan tiada data API/Firebase disimpan dalam cache. */
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
const CACHE = (fs.readFileSync(path.join(ROOT, 'customer-app/sw.js'), 'utf8').match(/const CACHE = '([^']+)'/) || [])[1];
const results = []; const check = async (n, f) => { try { await f(); results.push(['PASS', n]); } catch (e) { results.push(['FAIL', n, String(e.message).split('\n')[0]]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ serviceWorkers: 'allow' });
  const MOCK = fs.readFileSync(path.join(__dirname, 'mock-firebase.js'), 'utf8');
  await ctx.route('**/*', route => {
    const u = route.request().url();
    if (u.includes('/customer-app/vendor/firebase/')) return route.fulfill({ contentType: 'text/javascript', body: u.includes('firebase-app-compat.js') ? MOCK : '' });
    if (u.startsWith(base)) return route.continue();
    if (u.includes('firebase-app-compat.js')) return route.fulfill({ contentType: 'text/javascript', body: MOCK });
    if (u.includes('gstatic.com/firebasejs')) return route.fulfill({ contentType: 'text/javascript', body: '' });
    if (u.includes('unpkg.com/leaflet@1.9.4/dist/') && process.env.LEAFLET_DIR) { const f = u.endsWith('.css') ? 'leaflet.css' : 'leaflet.js'; return route.fulfill({ contentType: f.endsWith('.css') ? 'text/css' : 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(process.env.LEAFLET_DIR, f)) }); }
    return route.fulfill({ status: 204, body: '' });
  });
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(base + '/customer-app/index.html#/login');
  await check('Service Worker berdaftar dengan skop /customer-app/ sahaja', async () => {
    const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
    expect(/\/customer-app\/$/.test(scope), 'skop ' + scope);
  });
  await page.waitForTimeout(800);
  await check(`Shell & aset app (termasuk vendor) disimpan dalam cache ${CACHE}`, async () => {
    const keys = await page.evaluate(async (name) => { const c = await caches.open(name); return (await c.keys()).map(r => r.url); }, CACHE);
    expect(keys.some(k => /customer-app\/app\.js/.test(k)) && keys.some(k => /firebase-config\.js/.test(k)) && keys.some(k => /vendor\/leaflet/.test(k)), keys.join(','));
    expect(!keys.some(k => /firebaseio|googleapis|cloudfunctions|open-meteo|nominatim|osrm|tile\./.test(k)), 'data API dicache');
  });
  await check('Luar talian: muat semula masih membuka app & banner luar talian dipaparkan', async () => {
    await page.reload(); await page.waitForTimeout(400); // pastikan dikawal SW
    await ctx.setOffline(true);
    await page.reload(); await page.waitForSelector('#app *', { timeout: 6000 });
    await page.waitForSelector('#netbar', { timeout: 4000 });
    expect(/internet/i.test(await page.textContent('#netbar')), 'teks banner');
  });
  await check('Kembali dalam talian: banner hilang', async () => { await ctx.setOffline(false); await page.waitForSelector('#netbar', { state: 'detached', timeout: 4000 }); });
  await check('Tiada ralat JavaScript', async () => expect(!errors.length, errors.join(' | ')));
  await browser.close(); srv.close();
  const pass = results.filter(r => r[0] === 'PASS').length; results.forEach(r => console.log(r.join(' | ')));
  console.log(`\nJUMLAH: ${pass}/${results.length} PASS (luar talian)`); process.exit(pass === results.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
