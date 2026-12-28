/* Paparan Akademi Rider: set taklimat baharu selepas gagal + saringan automatik. Data tiruan. GAMBAR=folder untuk tangkap layar. */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..');
let bad = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) bad++; };
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const Q = (p) => [1, 2, 3, 4, 5].map((n) => ({ q: p + ' soalan ' + n, o: ['A' + n, 'B' + n, 'C' + n, 'D' + n] }));
const D = { status: 'none', tries: 0, maxTries: 3, note: '', sop: [['🦺 Keselamatan', 'Teks']], sopSid: 's1', sopQ: Q('Lama'), sopDone: false, items: [], minWords: 6, dims: {}, baharu: Q('Baharu') };
const server = http.createServer((q, r) => fs.readFile(path.join(ROOT, q.url.split('?')[0]), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(b); }));
server.listen(0, async () => {
  const b = await chromium.launch(), G = process.env.GAMBAR, err = [];
  const c = await b.newContext({ viewport: { width: 360, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' }), p = await c.newPage();
  p.on('pageerror', (e) => err.push(e.message)); p.on('dialog', (d) => d.accept());
  const js = (body) => (x) => x.fulfill({ contentType: 'text/javascript', body });
  await p.route((u) => u.hostname !== 'localhost', (x) => x.abort()); await p.route(/firebase-config/, js('window.RKB_CFG={firebase:{}}'));
  await p.route(/v81-callables/, js('window.__c=[];window.MYRIDERKU_V81={akademi:function(o,d){__c.push([o,d]);var D=window.__D,x=D;if(o==="sop")x=__c.filter(function(a){return a[0]==="sop"}).length<2?{passed:false,msg:"Betul 3/5. Hampir!",sopSid:"s2",sopQ:D.baharu}:{passed:true};if(o==="start")x=Object.assign({},D,{status:"rejected",tries:1,retryAt:Date.now()+864e5,note:"Jangan putus asa ya <b>x"});return Promise.resolve({data:x})}}'));
  await p.addInitScript((d) => { window.__D = d; const a = { auth: () => ({ onAuthStateChanged: (f) => setTimeout(() => f({ uid: 'u' })) }) }; window.firebase = { initializeApp: () => a, app: () => a }; }, D);
  await p.goto('http://localhost:' + server.address().port + '/akademi.html'); await p.waitForSelector('#sopQ .opt');
  const jawab = async () => { for (let i = 0; i < 5; i++) await p.check('input[name=sq' + i + '][value="1"]'); await p.click('#sopGo'); await p.waitForTimeout(150); };
  await jawab();
  ok('Gagal: soalan baharu dipaparkan, pilihan lama dikosongkan', /Baharu soalan 1/.test(await p.textContent('#sopQ')) && !/Lama/.test(await p.textContent('#sopQ')) && !(await p.$('#sopQ input:checked')) && /Betul 3\/5/.test(await p.textContent('#m1')));
  await jawab(); const s = (await p.evaluate(() => window.__c)).filter((x) => x[0] === 'sop').map((x) => x[1].sid).join();
  ok('Jawapan dihantar bersama set yang dipaparkan', s === 's1,s2');
  const t = await p.textContent('#ban'); ok('Belum cukup: nada mesra, teks selamat, masa cuba semula', /peluang masih ada/.test(t) && t.includes('<b>x') && /Anda boleh cuba semula selepas/.test(t));
  ok('Muat dalam skrin', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (G) { await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: G + '/k1.png' }); }
  ok('Tiada ralat JavaScript', !err.length); if (err.length) console.log(err);
  await b.close(); server.close(); process.exit(bad ? 1 : 0);
});
