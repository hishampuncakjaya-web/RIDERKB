/* Ujian prestasi Customer App — emulasi telefon Android spesifikasi rendah + rangkaian perlahan (Playwright/CDP).
   Jalankan: node customer-app/tests/perf.js           (OUT=fail.json untuk simpan keputusan)
   - CPU didikit (Emulation.setCPUThrottlingRate), rangkaian didikit (Network.emulateNetworkConditions).
   - Pelayan ujian menghidang fail dengan gzip (seperti pengehos sebenar).
   - Firebase SDK: bait SEBENAR fail vendor dimuat turun & dihurai (dibalut `if(0){…}` supaya tidak dilaksanakan),
     manakala tingkah laku Firebase disediakan oleh tiruan dalam memori. Kos PELAKSANAAN SDK sebenar tidak diukur —
     maka angka ini ialah ANGGARAN BAWAH; sahkan pada peranti sebenar (lihat docs/customer-app/08_…).
   - TIDAK menyentuh produksi: semua permintaan luar dipintas. */
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const MOCK = fs.readFileSync(path.join(__dirname, 'mock-firebase.js'), 'utf8');
const body = u => {
  const m = u.match(/\/customer-app\/vendor\/firebase\/[^/]+\/(firebase-[a-z-]+\.js)$/);
  const real = fs.readFileSync(path.join(ROOT, u));
  if (!m) return real;
  return Buffer.from((m[1] === 'firebase-app-compat.js' ? MOCK : '') + '\n;if(0){\n' + real.toString('utf8') + '\n}\n');
};
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]), p = path.join(ROOT, u);
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  let b = body(u); const h = { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-cache' };
  if (/gzip/.test(q.headers['accept-encoding'] || '') && /\.(js|css|html|json|webmanifest)$/.test(p)) { b = zlib.gzipSync(b, { level: 9 }); h['content-encoding'] = 'gzip'; }
  r.writeHead(200, h); r.end(b);
});
const PROFILES = [
  // Belanjawan (cadangan kejuruteraan, boleh disemak semula Pengasas): coldLogin = sehingga borang log masuk boleh digunakan.
  { id: 'A', nama: 'Android rendah (CPU 4x) + 4G lemah (1.6 Mbps, RTT 150 ms)', cpu: 4, down: 1.6e6 / 8, up: 750e3 / 8, rtt: 150, budget: { coldLogin: 5000, warmLogin: 2500, nav: 1500, loginToHome: 2000 } },
  { id: 'B', nama: 'Android sangat rendah (CPU 6x) + 3G perlahan (400 Kbps, RTT 400 ms)', cpu: 6, down: 400e3 / 8, up: 400e3 / 8, rtt: 400, budget: { coldLogin: 12000, warmLogin: 3500, nav: 2500, loginToHome: 3000 } }
];
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const browser = await chromium.launch({ args: ['--enable-precise-memory-info'] }); const all = [];
  for (const P of PROFILES) {
    const ctx = await browser.newContext({ serviceWorkers: 'allow', viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, geolocation: { latitude: 6.1254, longitude: 102.2381 }, permissions: ['geolocation'] });
    await ctx.route('**/*', route => { const u = route.request().url(); if (u.startsWith(base)) return route.continue();
      if (u.includes('tile.openstreetmap.org')) return route.fulfill({ contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64') });
      if (u.includes('open-meteo')) return route.fulfill({ contentType: 'application/json', body: '{"current":{"precipitation":0,"rain":0,"showers":0,"weather_code":1}}' });
      if (u.includes('nominatim')) return route.fulfill({ contentType: 'application/json', body: '{"address":{"road":"Jalan Sultanah Zainab","city":"Kota Bharu"}}' });
      return route.fulfill({ status: 204, body: '' }); });
    await ctx.addInitScript(() => { window.__lt = { n: 0, ms: 0 }; window.__lcp = 0;
      try { new PerformanceObserver(l => l.getEntries().forEach(e => { window.__lt.n++; window.__lt.ms += e.duration; })).observe({ type: 'longtask', buffered: true }); } catch (_) {}
      try { new PerformanceObserver(l => { const e = l.getEntries().pop(); if (e) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch (_) {} });
    const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: false });
    let bytes = 0; cdp.on('Network.loadingFinished', e => { bytes += e.encodedDataLength || 0; });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: P.cpu });
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: P.rtt, downloadThroughput: P.down, uploadThroughput: P.up });
    const measure = async label => {
      await page.goto('about:blank'); await page.waitForTimeout(200); bytes = 0; const t0 = Date.now();
      await page.goto(base + '/customer-app/index.html#/login', { waitUntil: 'commit' });
      await page.waitForSelector('#f #em', { timeout: 60000 }); const ready = Date.now() - t0;
      await page.waitForTimeout(300);
      const m = await page.evaluate(() => { const fcp = (performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime || 0; const nav = performance.getEntriesByType('navigation')[0] || {};
        return { fcp: Math.round(fcp), lcp: Math.round(window.__lcp), dcl: Math.round(nav.domContentLoadedEventEnd || 0), load: Math.round(nav.loadEventEnd || 0), longTasks: window.__lt.n, longTaskMs: Math.round(window.__lt.ms), heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null }; });
      return Object.assign({ label, loginReadyMs: ready, transferKB: Math.round(bytes / 1024) }, m);
    };
    const cold = await measure('cold'); // lawatan pertama (tiada cache/SW)
    await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(1500);
    const warm = await measure('warm'); // lawatan ulangan (SW + cache)
    // log masuk → utama
    await page.fill('#em', 'sedia@contoh.my'); await page.fill('#pw', 'Rahsia123'); let t = Date.now(); await page.click('#go'); await page.waitForSelector('.tiles', { timeout: 30000 }); const loginToHome = Date.now() - t;
    // navigasi antara skrin (purata) + skrin Hantar dengan peta
    const navs = {}; for (const r of ['orders', 'market', 'profile', 'home', 'send/parcel']) { t = Date.now(); await page.goto(base + '/customer-app/index.html#/' + r); await page.waitForFunction(rr => { const h = document.querySelector('.hdr h1, .tiles, #fare'); return h && location.hash === '#/' + rr; }, r, { timeout: 30000 }); navs[r] = Date.now() - t; }
    t = Date.now(); await page.click('[data-loc="pick"]'); await page.waitForSelector('.picker .leaflet-tile-loaded', { timeout: 30000 }); const mapOpen = Date.now() - t; await page.click('[data-x]');
    // kebocoran memori: 20 kitaran navigasi termasuk peta
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await cdp.send('HeapProfiler.collectGarbage');
    const h0 = await page.evaluate(() => performance.memory.usedJSHeapSize);
    for (let i = 0; i < 20; i++) { await page.goto(base + '/customer-app/index.html#/send/parcel'); await page.waitForSelector('#fare'); await page.goto(base + '/customer-app/index.html#/orders'); await page.waitForSelector('.hdr h1'); }
    await cdp.send('HeapProfiler.collectGarbage'); const h1 = await page.evaluate(() => performance.memory.usedJSHeapSize);
    const leaflets = await page.evaluate(() => document.querySelectorAll('.leaflet-container').length);
    const navMax = Math.max(...Object.values(navs));
    const res = { profile: P.id, nama: P.nama, cold, warm, loginToHome, navs, navMax, mapOpenMs: mapOpen, heapGrowthMB: +((h1 - h0) / 1048576).toFixed(2), leafletLeft: leaflets, budget: P.budget };
    res.checks = [
      ['Lawatan pertama: borang log masuk sedia', cold.loginReadyMs, P.budget.coldLogin],
      ['Lawatan ulangan (SW): borang log masuk sedia', warm.loginReadyMs, P.budget.warmLogin],
      ['Log masuk → skrin utama', loginToHome, P.budget.loginToHome],
      ['Navigasi skrin (maksimum)', navMax, P.budget.nav],
      ['Pertumbuhan heap selepas 20 kitaran (MB)', res.heapGrowthMB, 5],
      ['Peta Leaflet tertinggal selepas navigasi', leaflets, 0]
    ].map(([n, v, b]) => [v <= b ? 'PASS' : 'FAIL', n, v, b]);
    all.push(res); await ctx.close();
  }
  await browser.close(); srv.close();
  let fails = 0;
  for (const r of all) {
    console.log(`\n== Profil ${r.profile}: ${r.nama}`);
    console.log(`   Lawatan pertama: sedia ${r.cold.loginReadyMs} ms · FCP ${r.cold.fcp} · LCP ${r.cold.lcp} · DCL ${r.cold.dcl} · muat turun ${r.cold.transferKB} KB · long task ${r.cold.longTasks} (${r.cold.longTaskMs} ms) · heap ${r.cold.heapMB} MB`);
    console.log(`   Lawatan ulangan: sedia ${r.warm.loginReadyMs} ms · FCP ${r.warm.fcp} · muat turun ${r.warm.transferKB} KB`);
    console.log(`   Log masuk→utama ${r.loginToHome} ms · navigasi ${JSON.stringify(r.navs)} · buka peta ${r.mapOpenMs} ms · heap +${r.heapGrowthMB} MB · peta tertinggal ${r.leafletLeft}`);
    r.checks.forEach(c => { if (c[0] === 'FAIL') fails++; console.log(`   ${c[0]} | ${c[1]}: ${c[2]} (had ${c[3]})`); });
  }
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(all, null, 2));
  const total = all.reduce((a, r) => a + r.checks.length, 0);
  console.log(`\nJUMLAH: ${total - fails}/${total} PASS (prestasi — anggaran emulasi, bukan peranti sebenar)`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
