/* Paparan Status Google (admin-google.html) dengan data & Firebase tiruan. GAMBAR=folder untuk tangkap layar. */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..');
let bad = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) bad++; };
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }, now = Date.now();
const D = {
  ok: true, at: now, total: { n: 11, c: 2, p: 1 }, kata: [{ k: '<b>runner', n: 5, c: 1, p: 3 }], negara: [{ k: 'mys', n: 11, c: 2, p: 1 }], peta: { at: now, n: 18, err: 0, auto: false },
  pages: ['', 'runner.html', 'kerja-rider.html', '?lang=en'].map((u, i) => ({ u: 'https://myriderku.com/' + u, s: ['ada', 'ada', 'tunggu', 'dilawat'][i], at: i === 2 ? 0 : now })),
};
const server = http.createServer((q, r) => fs.readFile(path.join(ROOT, q.url.split('?')[0]), (e, b) => {
  if (e) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': T[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(b);
}));
server.listen(0, async () => {
  const b = await chromium.launch(), G = process.env.GAMBAR, err = [];
  const c = await b.newContext({ viewport: { width: 360, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' }), p = await c.newPage();
  p.on('pageerror', (e) => err.push(e.message));
  const js = (body) => (x) => x.fulfill({ contentType: 'text/javascript', body });
  await p.route((u) => u.hostname !== 'localhost', (x) => x.abort());
  await p.route(/firebase-config/, js("window.RKB_CFG={firebase:{},admins:['a@b.c']}"));
  await p.route(/v81-callables/, js('window.__c=[];window.MYRIDERKU_V81={adminGoogle:function(o,d){__c.push([o,d]);return Promise.resolve({data:o==="peta"?{ok:true}:window.__D})}}'));
  await p.addInitScript((d) => {
    window.__D = d; const a = { auth: () => ({ onAuthStateChanged: (f) => setTimeout(() => f({ email: 'a@b.c', emailVerified: true })) }) };
    window.firebase = { initializeApp: () => a, app: () => a };
  }, D);
  await p.goto('http://localhost:' + server.address().port + '/admin-google.html'); await p.waitForSelector('.pg');
  ok('Halaman menunggu di atas, yang siap di bawah', (await p.$$eval('.pg b', (x) => x.map((e) => e.textContent))).join() === 'Kerja rider,Laman utama (English),Laman utama,Runner & hantar barang');
  ok('Jumlah dipaparkan', (await p.textContent('.kpi3')).includes('2 / 4'));
  ok('Teks carian selamat (tiada HTML)', (await p.textContent('#isi')).includes('<b>runner'));
  ok('Nama negara dipaparkan', (await p.textContent('#isi')).includes('Malaysia'));
  if (G) await p.screenshot({ path: G + '/g1.png', fullPage: true });
  await p.click('.pg .mta'); await p.waitForSelector('.tnj a');
  const pautan = await p.$$eval('#isi a', (x) => x.map((e) => e.href));
  ok('Minta sendiri: panduan muncul, pautan Google yang sah sahaja', pautan.length === 1 && pautan[0] === 'https://search.google.com/search-console?resource_id=sc-domain%3Amyriderku.com' && /Inspect any URL/.test(await p.textContent('.tnj')));
  if (G) await p.screenshot({ path: G + '/g3.png' });
  await p.click('#peta'); await p.waitForTimeout(100);
  ok('Butang hantar peta laman berfungsi', (await p.textContent('#peta')).includes('Sudah dihantar') && await p.evaluate(() => window.__c.some((x) => x[0] === 'peta')));
  await p.evaluate(() => { window.__D = { ok: true, need: 'api', email: 'sistem@demo.test', project: 'demo' }; });
  await p.click('#segar'); await p.waitForSelector('#mel');
  ok('Panduan sekali sahaja dipaparkan', (await p.$$('.stp li')).length === 2 && (await p.textContent('#mel')) === 'sistem@demo.test');
  ok('Muat dalam skrin telefon', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (G) await p.screenshot({ path: G + '/g2.png', fullPage: true });
  await p.evaluate(() => { window.__D.need = 'kunci'; }); await p.click('#cuba'); await p.waitForTimeout(100);
  ok('Kunci tiada: mesej jelas', (await p.textContent('#isi')).includes('belum sedia'));
  ok('Tiada ralat JavaScript ' + err, !err.length);
  await b.close(); process.exit(bad ? 1 : 0);
});
