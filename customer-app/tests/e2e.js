/* Ujian E2E UI Customer App (Playwright + Firebase tiruan). Jalankan: node customer-app/tests/e2e.js
   - Semua permintaan ke Firebase/gstatic, OSM tiles, OSRM, Nominatim, Open-Meteo dipintas & dijawab tiruan.
   - TIDAK menyentuh projek Firebase produksi. Bukan ganti ujian Emulator/staging. */
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..'), OUT = process.env.SHOTS || path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
const results = []; let page;
const check = async (name, fn) => { try { await fn(); results.push(['PASS', name]); } catch (e) { try { await shot('FAIL-' + name.replace(/[^A-Za-z0-9]+/g, '_').slice(0, 40)); } catch (_) {} results.push(['FAIL', name, String(e && e.message || e).split('\n')[0]]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const shot = n => page.screenshot({ path: path.join(OUT, n + '.png') });
const calls = () => page.evaluate(() => window.__mock.calls);
const mockSet = (p, v) => page.evaluate(([p, v]) => window.__mock.set(p, v), [p, v]);

(async () => {
  await new Promise(r => srv.listen(0, r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, geolocation: { latitude: 6.1254, longitude: 102.2381 }, permissions: ['geolocation'] });
  const MOCK = fs.readFileSync(path.join(__dirname, 'mock-firebase.js'), 'utf8') + `;window.__mock.set('vshops',{v1:{name:'Kedai Runcit KB',cat:'Runcit & Mini Mart',open:true,lat:6.12,lng:102.24,promo:'Diskaun 10%'},v2:{name:'Dapur Kak',cat:'Makanan & Minuman',open:true,lat:6.13,lng:102.23},v3:{name:'Kedai Tutup',cat:'Makanan & Minuman',open:false}});`;
  const external = [];
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (u.startsWith(base)) return route.continue();
    external.push(u);
    if (u.includes('firebase-app-compat.js')) return route.fulfill({ contentType: 'text/javascript', body: MOCK });
    if (u.includes('gstatic.com/firebasejs')) return route.fulfill({ contentType: 'text/javascript', body: '' });
    if (u.includes('unpkg.com/leaflet@1.9.4/dist/')) {   // Leaflet sebenar: salinan setempat jika LEAFLET_DIR diberi, jika tidak dari CDN
      const ld = process.env.LEAFLET_DIR; if (!ld) return route.continue();
      const f = u.endsWith('.css') ? 'leaflet.css' : 'leaflet.js';
      return route.fulfill({ contentType: f.endsWith('.css') ? 'text/css' : 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(ld, f)) });
    }
    if (u.includes('tile.openstreetmap.org')) return route.fulfill({ contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64') });
    if (u.includes('/route/v1/')) return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ routes: [{ distance: 7400, duration: 840, geometry: { type: 'LineString', coordinates: [[102.2381, 6.1254], [102.25, 6.14]] } }] }) });
    if (u.includes('nominatim') && u.includes('/reverse')) return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ address: { road: 'Jalan Sultanah Zainab', suburb: 'Kota Bharu', state: 'Kelantan' } }) });
    if (u.includes('nominatim') && u.includes('/search')) return route.fulfill({ contentType: 'application/json', body: JSON.stringify([{ lat: '6.14', lon: '102.25', display_name: 'Taman SPP, Kota Bharu, Kelantan' }]) });
    if (u.includes('open-meteo')) return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ current: { precipitation: 0, rain: 0, showers: 0, weather_code: 1 } }) });
    return route.fulfill({ status: 204, body: '' });
  });
  page = await ctx.newPage(); page.setDefaultTimeout(8000);
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 6).join(' <- ') + ' #' + page.url())); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto(base + '/customer-app/index.html');
  await check('A Splash dipaparkan', async () => { await page.waitForSelector('.splash', { timeout: 3000 }); await shot('01-splash'); });
  await check('B Login dipaparkan selepas splash', async () => { await page.waitForSelector('#f #em', { timeout: 5000 }); await shot('02-login'); });
  await check('B Login: ralat kata laluan salah', async () => { await page.fill('#em', 'sedia@contoh.my'); await page.fill('#pw', 'salah123'); await page.click('#go'); await page.waitForFunction(() => /tidak betul/.test(document.querySelector('#err').textContent)); });
  await check('B Login: Google belum aktif dipaparkan jujur', async () => { await page.click('#gg'); await page.waitForFunction(() => /belum diaktifkan/.test(document.querySelector('#err').textContent)); });
  await check('D Lupa kata laluan menghantar e-mel reset', async () => { await page.click('[data-go="forgot"]'); await page.waitForFunction(() => location.hash === '#/forgot' && document.querySelector('#ok')); await page.fill('#em', 'sedia@contoh.my'); await page.click('#go'); await page.waitForSelector('#ok:not(.hide)'); expect((await calls()).some(c => c.fn === 'sendPasswordResetEmail'), 'tiada panggilan reset'); await shot('03-forgot'); await page.click('[data-go="login"]'); await page.waitForFunction(() => location.hash === '#/login' && document.querySelector('#rem')); });
  await check('C Daftar: pengesahan medan', async () => { await page.click('[data-go="register"]'); await page.waitForSelector('#nm'); await shot('04-register'); await page.fill('#nm', 'Aiman Haziq'); await page.fill('#em', 'aiman@contoh.my'); await page.fill('#ph', '123'); await page.fill('#pw', 'Rahsia123'); await page.fill('#pw2', 'Rahsia123'); await page.click('#go'); await page.waitForFunction(() => /telefon/i.test(document.querySelector('#err').textContent)); await page.fill('#ph', '0123456789'); await page.click('#go'); await page.waitForFunction(() => /Terma/.test(document.querySelector('#err').textContent)); });
  await check('C Daftar berjaya → Dashboard', async () => { await page.fill('#rc', 'MRK123456'); await page.check('#ag'); await page.click('#go'); await page.waitForSelector('.tiles', { timeout: 5000 }); expect(/Aiman Haziq/.test(await page.textContent('.greet')), 'nama tiada'); await shot('05-dashboard'); });
  await check('E Dashboard: semua butang pantas menavigasi', async () => {
    for (const [sel, hash] of [['[data-go="promos"]', '#/promos'], ['[data-go="favs"]', '#/favs'], ['.quick [data-go="orders"]', '#/orders'], ['[data-go="help"]', '#/help'], ['.banner', '#/mentor'], ['[data-go="notifs"]', '#/notifs']]) {
      await page.click(sel); await page.waitForFunction(h => location.hash.startsWith(h), hash); await page.goto(base + '/customer-app/index.html#/home'); await page.waitForSelector('.tiles');
    }
  });
  await check('F Hantar Barang: pilih lokasi & kira tambang', async () => {
    await page.click('[data-go="send/parcel"]'); await page.waitForSelector('[data-loc="pick"]');
    await page.click('[data-loc="pick"]'); await page.waitForSelector('.picker #pm .leaflet-tile-pane', { timeout: 5000, state: 'attached' }); await page.click('#pgps'); await page.waitForTimeout(900); await page.waitForFunction(() => document.querySelector('#pa').value.length > 3); await shot('06-picker'); await page.click('#pok');
    await page.click('[data-loc="drop"]'); await page.waitForSelector('.picker'); await page.fill('#ps', 'Taman SPP'); await page.waitForSelector('#pg [data-r]'); await page.click('#pg [data-r]'); await page.waitForTimeout(300); await page.click('#pok');
    await page.waitForFunction(() => /RM7\.40/.test(document.querySelector('#fare').textContent) && !/⏳/.test(document.querySelector('#fare').textContent), null, { timeout: 5000 }); await shot('07-send');
  });
  await check('M Semak Pesanan: pecahan tambang', async () => { await page.click('#go'); await page.waitForFunction(() => /Semak Pesanan/.test(document.querySelector('.hdr h1').textContent)); const tx = await page.textContent('main'); expect(/RM5\.00/.test(tx) && /RM2\.40/.test(tx) && /RM7\.40/.test(tx), 'pecahan salah: ' + tx.slice(0, 200)); await shot('08-review'); });
  await check('N Pembayaran: kaedah tanpa integrasi dilumpuhkan', async () => { await page.click('main [data-go="pay"].btn'); await page.waitForSelector('#pms'); expect(await page.isDisabled('[data-p="fpx"]') && await page.isDisabled('[data-p="qrpay"]') && await page.isDisabled('[data-p="ewallet"]'), 'kaedah tidak aktif boleh dipilih'); await shot('09-payment'); });
  // Profil telefon disimpan semasa daftar; ralat di atas hanya jika tiada. Isi melalui Maklumat Akaun.
  await check('X Maklumat Akaun: simpan nama, telefon, alamat', async () => { await page.goto(base + '/customer-app/index.html#/account'); await page.waitForSelector('#ph'); await page.fill('#ph', '0123456789'); await page.fill('#ad', 'No 12, Jalan Sultanah Zainab, Kota Bharu'); await page.click('#go'); await page.waitForTimeout(400); expect((await calls()).some(c => c.fn === 'saveCustomerProfile'), 'saveCustomerProfile tidak dipanggil'); });
  let oid;
  await check('3.9 Hantar pesanan → createCustomerOrder (payload betul)', async () => {
    await page.goto(base + '/customer-app/index.html#/pay'); await page.waitForSelector('#pms'); await page.click('#go'); await page.waitForSelector('.radar', { timeout: 5000 });
    const c = (await calls()).find(x => x.fn === 'createCustomerOrder'); expect(c, 'tiada panggilan'); oid = c.data.orderId;
    const o = c.data.order; expect(o.km === 7.4 && o.pay === 'cash' && o.vehicle === 'Motor' && o.pick.addr && o.drop.addr && c.data.contact.phone === '0123456789', 'payload: ' + JSON.stringify(c.data));
    expect(!('price' in o) && !('riderPay' in o) && !('status' in o), 'klien menghantar medan kewangan/status');
    await page.waitForTimeout(500); await shot('10-radar');
  });
  await check('O Rider terima → maklumat Rider & tracking', async () => {
    await mockSet('orders/' + oid + '/riderName', 'Ahmad'); await mockSet('orders/' + oid + '/riderPhone', '0139998888'); await mockSet('orders/' + oid + '/riderPlate', 'DCX 1024');
    await mockSet('orders/' + oid + '/status', 'diterima'); await page.waitForSelector('#tl', { timeout: 5000 });
    expect(/Ahmad/.test(await page.textContent('#rn')), 'nama rider tiada'); expect(/belum tersedia/.test(await page.textContent('#gps')), 'patut nyatakan GPS belum ada');
    expect(await page.$('.mk-rider') === null, 'penanda rider palsu dipaparkan tanpa riderLoc');
  });
  await check('O Lokasi LIVE rider daripada riderLoc + ETA', async () => {
    await mockSet('orders/' + oid + '/riderLoc', { lat: 6.128, lng: 102.236, t: Date.now(), spd: 32 }); await page.waitForSelector('.mk-rider', { timeout: 4000 });
    await page.waitForFunction(() => /min/.test(document.querySelector('#gps').textContent), null, { timeout: 4000 }); await page.waitForTimeout(600); await shot('11-tracking');
  });
  await check('O Rider tiba pickup, ambil, selesai → status dikemas kini', async () => {
    await mockSet('orders/' + oid + '/arrivedAt', Date.now()); await page.waitForTimeout(300);
    await mockSet('orders/' + oid + '/status', 'diambil'); await page.waitForTimeout(300);
    expect(/Barang diambil/.test(await page.textContent('#tl')), 'timeline');
    await mockSet('orders/' + oid + '/riderLoc', null); await mockSet('orders/' + oid + '/status', 'selesai'); await page.waitForSelector('.bigok', { timeout: 4000 }); await shot('12-completed');
  });
  await check('Q Penilaian Rider dihantar', async () => { await page.click('#st [data-s="5"]'); await page.fill('#rcm', 'Cepat & mesra'); await page.click('#rs'); await page.waitForFunction(() => /Terima kasih atas penilaian/.test(document.body.textContent), null, { timeout: 4000 }); const r = await page.evaluate(id => window.__mock.get('orders/' + id + '/rating'), oid); expect(r && r.stars === 5, 'rating'); });
  await check('Sahkan barang diterima → customerConfirmReceipt', async () => { await page.click('#cr'); await page.waitForTimeout(300); expect((await calls()).some(c => c.fn === 'customerConfirmReceipt' && c.data.orderId === oid), 'tiada'); });
  await check('AE Notifikasi dalam-app direkod untuk setiap peristiwa', async () => { const n = await page.evaluate(() => Object.keys(localStorage).filter(k => k.endsWith('.notifs')).map(k => JSON.parse(localStorage[k]))[0]); const tx = n.map(x => x.msg).join('|'); for (const w of ['Pesanan disahkan', 'Rider Ditemui', 'Rider tiba di Pickup', 'Barang diambil', 'Pesanan Selesai']) expect(tx.includes(w), 'tiada: ' + w); });
  await check('P Pesanan Saya: tab & senarai', async () => { await page.goto(base + '/customer-app/index.html#/orders/done'); await page.waitForSelector('.ord'); await shot('13-orders'); await page.click('[data-go="orders/ongoing"]'); await page.waitForSelector('.empty'); });
  await check('Batal pesanan semasa mencari Rider', async () => {
    await page.goto(base + '/customer-app/index.html#/send/food'); await page.waitForSelector('#fare'); await page.evaluate(() => { const k = Object.keys(localStorage).find(k => k.endsWith('.lastSend')); if (k) localStorage.setItem(k, '0'); });
    for (const k of ['pick', 'drop']) { await page.click(`[data-loc="${k}"]`); await page.waitForSelector('.picker'); await page.click('#pgps'); await page.waitForTimeout(900); await page.waitForFunction(() => document.querySelector('#pa').value.length > 3); await page.click('#pok'); await page.waitForSelector('[data-loc="drop"]'); }
    await page.waitForFunction(() => /RM\d/.test(document.querySelector('#fare').textContent)); await page.click('#go'); await page.click('main [data-go="pay"].btn'); await page.click('#go'); await page.waitForSelector('#cx', { timeout: 5000 });
    await page.click('#cx'); await page.click('[data-yes]'); await page.waitForFunction(() => /dibatalkan/i.test(document.querySelector('#ob').textContent), null, { timeout: 4000 });
  });
  await check('G/H/I Marketplace: senarai, kategori, carian, butiran kedai', async () => { await page.goto(base + '/customer-app/index.html#/market'); await page.waitForSelector('.shop'); expect((await page.$$('.shop')).length === 3, 'bil kedai'); await shot('14-market'); await page.fill('#q', 'dapur'); expect((await page.$$('.shop')).length === 1, 'carian'); await page.fill('#q', ''); await page.click('[data-cat="Runcit & Mini Mart"]'); expect((await page.$$('.shop')).length === 1, 'kategori'); await page.click('.shop'); await page.waitForSelector('.sheet #fv'); await page.click('#fv'); await page.click('.sheet [data-close]'); });
  await check('I Makanan & Minuman ditapis', async () => { await page.goto(base + '/customer-app/index.html#/market/cat/Makanan%20%26%20Minuman'); await page.waitForSelector('.shop'); expect((await page.$$('.shop')).length === 2, 'tapisan makanan'); });
  await check('AA Favorit menyimpan kedai', async () => { await page.goto(base + '/customer-app/index.html#/favs'); await page.waitForSelector('.li'); expect(/Kedai Runcit KB/.test(await page.textContent('main')), 'favorit'); });
  await check('AB Promosi daripada Vendor dipaparkan', async () => { await page.goto(base + '/customer-app/index.html#/promos'); await page.waitForFunction(() => /Diskaun 10%/.test(document.body.textContent)); });
  await check('R–W Program Pembimbing: semua skrin & tiada data rekaan', async () => { for (const s of ['', '/code', '/share', '/members', '/rewards', '/log', '/guide']) { await page.goto(base + '/customer-app/index.html#/mentor' + s); await page.waitForSelector('.hdr'); if (s === '') await shot('15-mentor'); if (s && s !== '/guide') expect(/belum diaktifkan/.test(await page.textContent('main')), 'notis pending tiada di ' + s); } });
  await check('X/Y/Z/AC Profil, alamat, kaedah bayaran, bantuan', async () => { await page.goto(base + '/customer-app/index.html#/profile'); await page.waitForSelector('#lo'); await shot('16-profile'); for (const r of ['addresses', 'paymethods', 'help']) { await page.click(`[data-go="${r}"]`); await page.waitForSelector('.hdr'); if (r === 'help') { await shot('17-help'); await page.click('[data-h="faq"]'); await page.waitForSelector('.sheet details'); await page.click('.sheet [data-close]'); } await page.goto(base + '/customer-app/index.html#/profile'); await page.waitForSelector('#lo'); } });
  await check('Y Tambah alamat tersimpan', async () => { await page.goto(base + '/customer-app/index.html#/addresses'); await page.click('#add'); await page.waitForSelector('.picker'); await page.click('#pgps'); await page.waitForTimeout(900); await page.click('#pok'); await page.waitForSelector('.sheet #lb'); await page.click('.sheet #ok'); await page.waitForSelector('[data-del]'); });
  await check('AD Tukar bahasa EN / 中文 / தமிழ் / BM', async () => { for (const [l, w] of [['en', 'My Profile'], ['zh', '我的资料'], ['ta', 'என் சுயவிவரம்'], ['ms', 'Profil Saya']]) { await page.goto(base + '/customer-app/index.html#/language'); await page.click(`[data-l="${l}"]`); await page.goto(base + '/customer-app/index.html#/profile'); await page.waitForSelector('#lo'); expect((await page.textContent('.hdr')).includes(w), l); if (l === 'zh') await shot('18-profile-zh'); } });
  await check('Bunyi: togol senyap', async () => { await page.goto(base + '/customer-app/index.html#/notifs'); await page.click('#mu'); expect(await page.evaluate(() => localStorage.getItem('myr.muted')) === 'true', 'mute'); await page.click('#mu'); });
  await check('AF Log keluar → Login', async () => { await page.goto(base + '/customer-app/index.html#/profile'); await page.click('#lo'); await page.click('[data-yes]'); await page.waitForSelector('#f #em', { timeout: 4000 }); });
  if (process.env.AXE) await check('AKSESIBILITI (axe-core) skrin Login / Daftar / Lupa kata laluan', async () => {
    const src = fs.readFileSync(process.env.AXE, 'utf8'), found = [];
    for (const h of ['register', 'forgot', 'login']) {
      await page.goto(base + '/customer-app/index.html#/' + h); await page.waitForTimeout(500);
      const v = await page.evaluate(async s => { if (!window.axe) (0, eval)(s); const r = await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }); return r.violations.filter(x => x.impact === 'serious' || x.impact === 'critical').map(x => `${x.id}(${x.impact}) x${x.nodes.length}: ${x.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | ')}`); }, src);
      v.forEach(x => found.push('#/' + h + ' ' + x));
    }
    expect(!found.length, found.length + ' pelanggaran: ' + found.slice(0, 4).join(' ;; '));
    await page.waitForSelector('#f #em');
  });
  await check('B Login akaun sedia ada', async () => { await page.fill('#em', 'sedia@contoh.my'); await page.fill('#pw', 'Rahsia123'); await page.click('#go'); await page.waitForSelector('.tiles'); });
  await check('Pengasingan data per pengguna (pesanan Aiman tidak kelihatan)', async () => { await page.goto(base + '/customer-app/index.html#/orders'); await page.waitForSelector('.empty'); });
  await check('P Sejarah merentas peranti melalui listCustomerOrders', async () => { await mockSet('orders/srvOrd001', { customerUid: 'uidSEDIA0001', status: 'selesai', ref: 'RKB-SRV1', service: 'Bungkusan / Pos', price: 9, createdAt: Date.now() }); await page.goto(base + '/customer-app/index.html#/home'); await page.goto(base + '/customer-app/index.html#/orders'); await page.waitForFunction(() => /RKB-SRV1/.test(document.querySelector('#ol').textContent)); });
  await check('KESELAMATAN XSS: data pelayan & URL berbahaya tidak dilaksanakan', async () => {
    const X = n => `<img src=x onerror="window.__pwned='${n}'"><svg onload="window.__pwned='${n}s'"></svg>"'><script>window.__pwned='${n}x'</script>`;
    await mockSet('orders/xssOrd001', { customerUid: 'uidSEDIA0001', status: 'diterima', ref: X('ref'), service: X('svc'), price: 9, createdAt: Date.now() + 5, riderName: X('rider'), riderPhone: X('ph'), riderPlate: X('plate'), pick: { lat: 6.12, lng: 102.23, addr: X('pick') }, drop: { lat: 6.13, lng: 102.25, addr: X('drop') }, notes: X('notes'), riderLoc: { lat: 6.125, lng: 102.235, t: Date.now() } });
    await page.goto(base + '/customer-app/index.html#/home'); await page.goto(base + '/customer-app/index.html#/orders');
    await page.waitForSelector('[data-go="order/xssOrd001"]'); expect(/img src=x/.test(await page.textContent('#ol')), 'muatan mesti dipapar sebagai teks');
    await page.goto(base + '/customer-app/index.html#/order/xssOrd001'); await page.waitForTimeout(900);
    await mockSet('orders/xssOrd001/status', 'diambil'); await page.waitForTimeout(500);
    for (const h of ['#/market/q/' + encodeURIComponent(X('q')), '#/order/' + encodeURIComponent('"><img src=x onerror=window.__pwned=1>'), '#/' + encodeURIComponent('<img src=x onerror=window.__pwned=2>'), '#/notifs']) { await page.goto(base + '/customer-app/index.html' + h); await page.waitForTimeout(500); }
    const r = await page.evaluate(() => ({ pwned: window.__pwned, imgs: document.querySelectorAll('img[src="x"], svg[onload], script:not([src])').length }));
    expect(!r.pwned && !r.imgs, 'XSS dilaksanakan: ' + JSON.stringify(r));
    await mockSet('orders/xssOrd001', null);
  });
  await check('KESELAMATAN CSP: Content-Security-Policy & SRI Leaflet dipasang', async () => {
    const meta = await page.$eval('meta[http-equiv="Content-Security-Policy"]', m => m.content);
    expect(/object-src 'none'/.test(meta) && /script-src [^;]*'self'/.test(meta) && !/script-src[^;]*'unsafe-inline'/.test(meta), 'CSP: ' + meta);
    const sri = await page.$$eval('script[src*="leaflet"],link[href*="leaflet"]', a => a.map(x => x.integrity));
    expect(sri.length === 2 && sri.every(x => /^sha256-/.test(x)), 'SRI ' + sri);
  });
  if (process.env.AXE) await check('AKSESIBILITI (axe-core WCAG 2.1 A/AA): tiada pelanggaran serius/kritikal', async () => {
    const src = fs.readFileSync(process.env.AXE, 'utf8'), found = [];
    for (const h of ['home', 'send', 'orders', 'market', 'mentor', 'profile', 'help', 'notifs', 'language', 'addresses', 'paymethods']) {
      await page.goto(base + '/customer-app/index.html#/' + h); await page.waitForTimeout(700);
      const v = await page.evaluate(async s => { if (!window.axe) (0, eval)(s); const r = await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }); return r.violations.filter(x => x.impact === 'serious' || x.impact === 'critical').map(x => `${x.id}(${x.impact}) x${x.nodes.length}: ${x.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | ')}`); }, src);
      v.forEach(x => found.push('#/' + h + ' ' + x));
    }
    if (process.env.AXE_LOG) fs.writeFileSync(process.env.AXE_LOG, found.join('\n'));
    expect(!found.length, found.length + ' pelanggaran: ' + found.slice(0, 4).join(' ;; '));
  });
  await check('Responsif desktop 1280px', async () => { await page.setViewportSize({ width: 1280, height: 860 }); await page.goto(base + '/customer-app/index.html#/home'); await page.waitForSelector('.tiles'); await shot('19-desktop'); await page.setViewportSize({ width: 390, height: 844 }); });
  await check('Tiada ralat JavaScript', async () => { const e = errors.filter(x => !/favicon|404/.test(x)); expect(!e.length, e.join(' | ')); });
  await check('Tiada permintaan ke Firebase produksi', async () => { const bad = external.filter(u => /firebaseio|firebasedatabase|googleapis|cloudfunctions/.test(u)); expect(!bad.length, bad.join(',')); });

  await browser.close(); srv.close();
  const pass = results.filter(r => r[0] === 'PASS').length;
  results.forEach(r => console.log(r.join(' | ')));
  console.log(`\nJUMLAH: ${pass}/${results.length} PASS`);
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ at: new Date().toISOString(), pass, total: results.length, results }, null, 1));
  process.exit(pass === results.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
