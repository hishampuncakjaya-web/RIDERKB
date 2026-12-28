/* Ajakan isi Maklumat Bank (Rider) + paparan bank di Pengesahan Admin. Data & Firebase tiruan. GAMBAR=folder untuk tangkap layar. */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..');
let bad = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) bad++; };
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => fs.readFile(path.join(ROOT, q.url.split('?')[0]), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(b); }));
server.listen(0, async () => {
  const b = await chromium.launch(), G = process.env.GAMBAR, U = 'http://localhost:' + server.address().port + '/', err = [];
  const js = (body) => (x) => x.fulfill({ contentType: 'text/javascript', body });
  const KIND = { ic: 'Gambar MyKad' };
  const buka = async (hal, D) => {
    const c = await b.newContext({ viewport: { width: 360, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' }), p = await c.newPage();
    p.on('pageerror', (e) => err.push(hal + ': ' + e.message));
    await p.route((u) => u.hostname !== 'localhost', (x) => x.abort());
    await p.route(/firebase-config/, js("window.RKB_CFG={firebase:{},admins:['a@b.c']}"));
    await p.route(/v81-callables/, js('(function(){var r=function(x){return Promise.resolve({data:x})},D=window.__D;window.MYRIDERKU_V81=new Proxy({kyc:function(){return r(D.kyc)},bankGet:function(){window.__n=(window.__n||0)+1;return r(D.bank)},bankSave:function(p){window.__s=p;D.bank={has:true,status:"pending",bankName:"Maybank",account:"••••5678",accountName:p.accountName,banks:D.bank.banks};return r({ok:true})},kycAdmin:function(o){return r(D[o]||D.kyc)}},{get:function(t,k){return t[k]||function(){return r(D[k]||{})}}})})()'));
    await p.addInitScript((d) => { window.__D = d; const u = { uid: 'u1', email: 'a@b.c', emailVerified: true }, au = { currentUser: u, onAuthStateChanged: (f) => setTimeout(() => f(u)) }, a = { auth: () => au, database: () => ({ ref: () => ({ once: () => Promise.resolve({ val: () => '' }), on() {}, off() {} }) }) }; window.firebase = { initializeApp: () => a, app: () => a }; }, D);
    await p.goto(U + hal); return p;
  };
  const me = (status) => ({ status, todo: [], kinds: KIND, docs: {}, licClasses: ['B2'], licenseClass: ['B2'] });
  let p = await buka('pengesahan.html', { kyc: me('submitted'), bank: { has: false } });
  await p.waitForSelector('#bankAjak details');
  ok('Sudah dihantar + bank kosong: ajakan muncul, tertutup', !(await p.$eval('#bankAjak details', (e) => e.open)));
  await p.click('#bankAjak summary');
  ok('Butang membuka borang bank Rider', (await p.getAttribute('#bankAjak a', 'href')) === 'bank.html?as=rider' && await p.isVisible('#bankAjak a'));
  ok('Muat dalam skrin', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (G) { await p.$eval('#bankAjak', (e) => scrollTo(0, e.offsetTop - 120)); await p.screenshot({ path: G + '/b1.png' }); }
  p = await buka('pengesahan.html', { kyc: me('draft'), bank: { has: false } }); await p.waitForSelector('#app:not(.hide)'); await p.waitForTimeout(200);
  ok('Masih mengisi borang: tiada kad ajakan berganda', !(await p.$('#bankAjak details')));
  /* Langkah 6: akaun bank wajib sebelum hantar */
  p = await buka('pengesahan.html', { kyc: Object.assign(me('draft'), { fullName: 'ALI BIN ABU', todo: ['Akaun bank'], bankWajib: true }), bank: { has: false, status: 'none', banks: { MBBEMYKL: 'Maybank', BIMBMYKL: 'Bank Islam' } } });
  await p.waitForFunction(() => document.querySelectorAll('#bk option').length === 3);
  ok('Senarai yang tinggal menyebut Akaun bank sekali', (await p.$$eval('#baki button', (x) => x.map((e) => e.textContent))).join() === '○ Akaun bank');
  ok('Nama diisi awal daripada MyKad', (await p.inputValue('#bn')) === 'ALI BIN ABU');
  await p.evaluate(() => { MYRIDERKU_V81.kyc = (o) => { (window.__k = window.__k || []).push(o); return Promise.resolve({ data: window.__D.kyc }); }; });
  await p.check('#cs'); await p.click('#go'); await p.waitForTimeout(600);
  ok('Tanpa bank: hantar disekat dengan ayat jelas', /akaun bank/.test(await p.textContent('#m5')) && !(await p.evaluate(() => (window.__k || []).includes('submit'))));
  await p.selectOption('#bk', 'MBBEMYKL'); await p.fill('#ba', '5123 4567'); await p.click('#bs'); ok('Pemilikan wajib ditanda', /milik anda/.test(await p.textContent('#m6')));
  if (G) { await p.$eval('#sb', (e) => scrollTo(0, e.offsetTop - 20)); await p.waitForTimeout(500); await p.screenshot({ path: G + '/b3.png' }); }
  await p.check('#bo'); await p.click('#bs'); await p.waitForFunction(() => /Disimpan/.test(document.getElementById('m6').textContent));
  ok('Disimpan melalui bankSave', JSON.stringify(await p.evaluate(() => window.__s)) === JSON.stringify({ bankCode: 'MBBEMYKL', accountNo: '51234567', accountName: 'ALI BIN ABU', confirm: true }));
  ok('Borang bank bertukar kepada ringkasan bertanda siap', !(await p.isVisible('#bF')) && /Maybank/.test(await p.textContent('#bSt')) && (await p.textContent('#sb .n')) === '✓' && /Semua sudah lengkap/.test(await p.textContent('#baki')));
  await p.click('#go'); await p.waitForTimeout(150); ok('Selepas bank siap: boleh dihantar', await p.evaluate(() => (window.__k || []).includes('submit')));
  ok('Muat dalam skrin (borang)', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  p = await buka('pengesahan.html', { kyc: me('approved'), bank: { has: true, status: 'pending' } }); await p.waitForFunction(() => window.__n); await p.waitForTimeout(150);
  ok('Bank sudah diisi: ajakan tiada', !(await p.$('#bankAjak details')));
  p = await buka('pengesahan.html', { kyc: me('approved'), bank: { has: true, status: 'rejected', note: '<b>salah' } }); await p.waitForSelector('#bankAjak details');
  ok('Bank ditolak: sebab dipaparkan dengan selamat', (await p.textContent('#bankAjak')).includes('<b>salah') && (await p.textContent('#bankAjak a')) === 'Betulkan akaun bank');
  /* Admin: fungsi sebenar daripada admin-pengesahan.html */
  const src = fs.readFileSync(path.join(ROOT, 'admin-pengesahan.html'), 'utf8'), f = src.slice(src.indexOf('  function kvBank'), src.indexOf('\n', src.indexOf('  function kv(l,v)')));
  p = await buka('admin-pengesahan.html', { kyc: { list: [] } }); await p.waitForFunction(() => window.MRKWaBiz);
  const kv = (d) => p.evaluate(([f, d]) => { const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'); const h = new Function('esc', 'MRKWaBiz', f + ';return kvBank')(esc, MRKWaBiz)(d, '60100000000'); document.body.insertAdjacentHTML('beforeend', '<div class="grid" style="padding:20px">' + h + '</div>'); const k = [].slice.call(document.querySelectorAll('.kv')).pop(); k.scrollIntoView(); return { t: k.textContent, w: k.querySelector('a') && k.querySelector('a').dataset.wst }; }, [f, d]);
  let k = await kv({ fullName: 'Ali Bin Abu' });
  ok('Admin: bank kosong diterangkan + butang WhatsApp', /Belum diisi oleh Rider/.test(k.t) && k.w === 'idBank');
  if (G) await p.screenshot({ path: G + '/b2.png' });
  ok('Mesej WhatsApp lengkap dengan pautan', /Maklumat Bank anda belum diisi[\s\S]*bank\.html\?as=rider/.test(await p.evaluate(() => MRKWaBiz.tulis('idBank', 'Ali'))));
  k = await kv({ fullName: 'Ali Bin Abu', bankName: 'ali bin  abu', bankStatus: 'verified' }); ok('Admin: disahkan, nama sama', /ALI BIN/.test(k.t) && /Bank disahkan/.test(k.t) && !/Tidak sama/.test(k.t));
  k = await kv({ fullName: 'Ali Bin Abu', bankName: 'Siti', bankStatus: 'pending' }); ok('Admin: nama bank berbeza ditanda', /Tidak sama dengan nama MyKad/.test(k.t) && /Giliran Admin/.test(k.t) && /Semak & sahkan bank/.test(k.t));
  if (G) await p.screenshot({ path: G + '/b4.png' });
  ok('App Rider: ruang + panggilan ada', /id="bankAjak"/.test(fs.readFileSync(path.join(ROOT, 'rider.html'), 'utf8')) && /MRKBankAjak\(\$\('#bankAjak'\)\)/.test(fs.readFileSync(path.join(ROOT, 'rider.html'), 'utf8')));
  ok('Tiada ralat JavaScript', !err.length); if (err.length) console.log(err);
  await b.close(); server.close(); process.exit(bad ? 1 : 0);
});
