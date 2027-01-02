/* Ujian kemas kini versi Service Worker, pembersihan cache lama & pemulihan sambungan (Playwright + Firebase tiruan).
   Jalankan: node customer-app/tests/sw-update.js   — TIDAK menyentuh produksi. */
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..'), APP = path.join(ROOT, 'customer-app');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const override = {}; // laluan → kandungan (meniru deploy versi baharu)
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (override[u] != null) { r.writeHead(200, { 'content-type': MIME[path.extname(u)], 'cache-control': 'no-cache' }); return r.end(override[u]); }
  const p = path.join(ROOT, u); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-cache' }); fs.createReadStream(p).pipe(r);
});
const results = []; const check = async (n, f) => { try { await f(); results.push(['PASS', n]); } catch (e) { results.push(['FAIL', n, String(e.message).split('\n')[0]]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const swSrc = fs.readFileSync(path.join(APP, 'sw.js'), 'utf8'), html = fs.readFileSync(path.join(APP, 'index.html'), 'utf8');
  const cur = (swSrc.match(/const CACHE = '(myr-customer-v(\d+))'/) || []);

  await check('Senarai SHELL service worker sepadan dengan semua aset tempatan index.html', async () => {
    const shell = eval(swSrc.match(/const SHELL = (\[[\s\S]*?\]);/)[1]);
    const refs = [...html.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+)"/g)].map(m => m[1]).filter(u => !/^https?:/.test(u) && !/^\.\.\/apple|^\.\.\/icon|manifest/.test(u)).map(u => u.startsWith('../') ? u : './' + u);
    const missing = refs.filter(r => !shell.includes(r)); expect(!missing.length, 'tiada dalam SHELL: ' + missing.join(', '));
    expect(cur[1], 'nama CACHE');
  });

  const browser = await chromium.launch();
  const ctx = await browser.newContext({ serviceWorkers: 'allow' });
  const MOCK = fs.readFileSync(path.join(__dirname, 'mock-firebase.js'), 'utf8');
  await ctx.route('**/*', route => {
    const u = route.request().url();
    if (u.includes('/customer-app/vendor/firebase/')) return route.fulfill({ contentType: 'text/javascript', body: u.includes('firebase-app-compat.js') ? MOCK : '' });
    if (u.startsWith(base)) return route.continue();
    return route.fulfill({ status: 204, body: '' });
  });
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(base + '/customer-app/index.html#/login');
  await page.evaluate(() => navigator.serviceWorker.ready); await page.reload(); await page.waitForTimeout(600);
  // cache lama app sendiri + cache LIVE (root sw.js) yang TIDAK boleh disentuh
  await page.evaluate(async () => { await (await caches.open('myr-customer-v0')).put('/lama', new Response('lama')); await (await caches.open('myriderku-v89-online-fix')).put('/live', new Response('live')); });

  await check(`Versi semasa (${cur[1]}) aktif & mengawal halaman`, async () => {
    const r = await page.evaluate(async () => ({ ctl: !!navigator.serviceWorker.controller, keys: await caches.keys() }));
    expect(r.ctl && r.keys.includes(cur[1]), JSON.stringify(r));
  });

  const next = 'myr-customer-v' + (+cur[2] + 1);
  override['/customer-app/sw.js'] = swSrc.replace(`const CACHE = '${cur[1]}'`, `const CACHE = '${next}'`);
  override['/customer-app/app.js'] = fs.readFileSync(path.join(APP, 'app.js'), 'utf8') + '\nwindow.__appBuild = "baharu";\n';
  await check('Deploy versi baharu: SW dikemas kini & notis "Versi baharu" dipaparkan (tiada muat semula paksa)', async () => {
    const url0 = page.url();
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
    await page.waitForSelector('#updbar', { timeout: 8000 });
    expect(page.url() === url0, 'halaman dimuat semula secara paksa');
    expect(/baharu|new/i.test(await page.textContent('#updbar')), 'teks notis');
  });
  await check('Cache lama app dipadam (≤5 s) & tidak hidup semula; cache baharu dicipta; cache LIVE root tidak disentuh', async () => {
    // controllerchange berlaku semasa pengaktifan; pembersihan dalam 'activate' selesai sejurus selepas itu (had 5 s)
    await page.waitForFunction(([a, b]) => caches.keys().then(k => !k.includes(a) && !k.includes(b)), [cur[1], 'myr-customer-v0'], { timeout: 5000, polling: 200 });
    await page.waitForTimeout(1500); // pastikan cache lama tidak "hidup semula" oleh fetch yang masih berjalan
    const keys = await page.evaluate(() => caches.keys());
    expect(keys.includes(next), 'cache baharu tiada: ' + keys); expect(!keys.includes(cur[1]) && !keys.includes('myr-customer-v0'), 'cache lama kekal: ' + keys);
    expect(keys.includes('myriderku-v89-online-fix'), 'cache LIVE dipadam: ' + keys);
  });
  await check('Butang "Muat semula" memuatkan kod terkini (bukan versi lama dari cache)', async () => {
    await Promise.all([page.waitForNavigation(), page.click('#updgo')]);
    await page.waitForFunction(() => window.__appBuild === 'baharu', null, { timeout: 5000 });
  });
  await check('Luar talian selepas kemas kini: app dibuka daripada cache baharu', async () => {
    await page.waitForTimeout(500); await ctx.setOffline(true); await page.reload();
    await page.waitForSelector('#netbar', { timeout: 6000 });
    expect(await page.evaluate(() => window.__appBuild === 'baharu' && !!document.querySelector('#app *')), 'shell/versi');
  });
  await check('Sambungan pulih: banner hilang & notis "dipulihkan" dipaparkan', async () => {
    await ctx.setOffline(false);
    await page.waitForSelector('#netbar', { state: 'detached', timeout: 5000 });
    await page.waitForFunction(() => /dipulihkan|restored/i.test((document.querySelector('.toast') || {}).textContent || ''), null, { timeout: 3000 });
  });
  await check('Tiada respons API/Firebase/peta dalam cache', async () => {
    const urls = await page.evaluate(async () => { const out = []; for (const k of await caches.keys()) if (k.startsWith('myr-customer-')) for (const r of await (await caches.open(k)).keys()) out.push(r.url); return out; });
    const ext = urls.filter(u => !u.startsWith(base)); expect(!ext.length, 'URL luaran dalam cache: ' + ext);
  });
  await check('Tiada ralat JavaScript', async () => expect(!errors.length, errors.join(' | ')));
  await browser.close(); srv.close();
  const pass = results.filter(r => r[0] === 'PASS').length; results.forEach(r => console.log(r.join(' | ')));
  console.log(`\nJUMLAH: ${pass}/${results.length} PASS (kemas kini SW)`); process.exit(pass === results.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
