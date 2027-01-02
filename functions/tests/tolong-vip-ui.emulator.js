/* MYRIDERKU — Ujian UI (emulator): Tolong Belikan + Ganjaran & VIP & Dokumen. Tiada sambungan LIVE. */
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
  const cUid = await mkUser('pembeli.tb@example.test', 'Rahsia123!'), rUid = await mkUser('rider.tb@example.test', 'Rahsia123!');
  for (const k of ['tolongBelikan', 'ganjaranVip']) await dbPut('settings/features/' + k, { on: true, by: 'ujian', at: now });
  await dbPut('settings/finance', { formulaStart: now - 3600000 });
  await dbPut('customers/' + cUid, { name: 'Aiman TB', phone: '60123456789', profileComplete: true, status: 'active', createdAt: now - 90 * 864e5 });
  await dbPut('riders/' + rUid, { approved: true, name: 'Rider TB', phone: '60111111111', plate: 'ABC1234', wallet: 100, walletReserved: 0 });
  const O = 'ORDTOLONG1';
  await dbPut('orders/' + O, { ref: 'RKB-TB01', createdAt: now - 300000, status: 'diterima', customerUid: cUid, name: 'Aiman TB', service: 'Beli Barang / Pasar', vehicle: 'Motor',
    pick: { lat: 6.1254, lng: 102.2381, addr: 'Farmasi Sihat, Kota Bharu' }, drop: { lat: 6.13, lng: 102.243, addr: 'No 2, Lorong Ujian, Kota Bharu' },
    km: 0.3, fare: 5, tip: 0, price: 5, pay: 'cash', itemEst: 60, need: 65, riderPay: 3.95, notes: 'Tolong belikan ubat', riderUid: rUid, riderName: 'Rider TB', riderPlate: 'ABC1234', escrow: 1,
    formula: 'founder-2026-12-v1', t: { diterima: now - 200000 }, tb: { kedai: 'Farmasi Sihat, Jalan Pasar', list: [{ n: 'Panadol Actifast', q: '1 kotak' }, { n: 'Plaster luka', q: '2' }], had: 60, ganti: 'tanya', gantiN: 'Telefon saya dahulu' } });
  await dbPut('orderContacts/' + O, { customerUid: cUid, phone: '60123456789' });
  await dbPut('custOrders/' + cUid, { [O]: { k: 'o', at: now - 300000 }, oldA: { k: 'o', at: now - 5 * 864e5 }, oldB: { k: 'o', at: now - 9 * 864e5 } });
  await dbPut('orders/oldA', { customerUid: cUid, status: 'selesai', price: 150 }); await dbPut('orders/oldB', { customerUid: cUid, status: 'selesai', price: 95.5 });
  await T('PELANGGAN (borang): servis dinamakan "Tolong Belikan"; panel senarai, had & pilihan ganti; pengesahan; Tunai wajib', async () => {
    const c = await ctx(), p = await c.newPage(); p.on('pageerror', (e) => errs.push('customer ' + e.message));
    await p.goto('http://127.0.0.1:8088/customer.html');
    await p.waitForFunction(() => { const b = document.querySelector('.svc[data-s="Beli Barang / Pasar"] b'); return b && /Tolong Belikan/.test(b.textContent); }, null, { timeout: 30000 });
    await p.evaluate(() => document.querySelector('.svc[data-s="Beli Barang / Pasar"]').click());
    await p.waitForSelector('#tbBox:not(.hide)', { timeout: 10000 });
    ok(await p.evaluate(() => getComputedStyle(document.getElementById('itemBox')).display === 'none'), 'anggaran harga lama patut disembunyikan');
    ok((await p.$$eval('#tbG option', (o) => o.length)) === 3, 'pilihan ganti');
    ok(/nama kedai/.test(await p.evaluate(() => tbErr())), 'kedai wajib');
    await p.fill('#tbK', 'Farmasi Sihat'); ok(/sekurang-kurangnya satu/.test(await p.evaluate(() => tbErr())), 'senarai wajib');
    await p.fill('#tbL', 'Panadol Actifast - 1 kotak\nSusu Dutch Lady 1L x 2\nRoti Gardenia');
    await p.fill('#tbH', '500'); ok(/RM10 hingga RM300/.test(await p.evaluate(() => tbErr())), 'had');
    await p.fill('#tbH', '60'); ok((await p.evaluate(() => tbErr())) === '', 'patut lulus');
    const L = await p.evaluate(() => tbList()); ok(L.length === 3 && L[0].n === 'Panadol Actifast' && L[0].q === '1 kotak' && L[1].q === '2' && L[2].q === '', JSON.stringify(L));
    await wait(500); if (SHOTS) await p.locator('#tbBox').screenshot({ path: SHOTS + '/tb-borang.png' });
    await p.evaluate(() => document.querySelector('.svc[data-s="Tapau Makanan"]').click());
    ok(await p.evaluate(() => document.getElementById('tbBox').classList.contains('hide') && getComputedStyle(document.getElementById('itemBox')).display !== 'none'), 'servis lain kekal asal');
    await c.close();
  });
  await T('RIDER: kad papar senarai belian, had & pilihan ganti; "Hantar resit" → gambar + jumlah → disimpan (Cloudinary/https, tiada Base64)', async () => {
    const c = await ctx(true), rp = await c.newPage(); rp.on('pageerror', (e) => errs.push('rider ' + e.message));
    await rp.goto('http://127.0.0.1:8088/rider.html'); await rp.waitForFunction(() => window.firebase && firebase.apps.some((x) => x.name === 'rider'), null, { timeout: 30000 });
    await rp.evaluate(() => firebase.app('rider').auth().signInWithEmailAndPassword('rider.tb@example.test', 'Rahsia123!'));
    await rp.waitForSelector('#tabs [data-t="aktif"]', { timeout: 40000 }); await rp.click('#tabs [data-t="aktif"]');
    await rp.waitForSelector('details[data-k="' + O + '"]', { state: 'attached', timeout: 40000 });
    await rp.evaluate((k) => document.querySelector('details[data-k="' + k + '"] summary.order-summary').click(), O);
    await rp.waitForFunction(() => { const p = document.querySelector('#ocPop:not([hidden])'); return p && /Panadol Actifast/.test(p.textContent) && /Had belanja RM60\.00/.test(p.textContent); }, null, { timeout: 20000 });
    ok(/Telefon saya dahulu/.test(await rp.textContent('#ocPop')), 'ganti');
    await wait(400); if (SHOTS) await rp.screenshot({ path: SHOTS + '/tb-rider.png' });
    rp.once('dialog', (d) => d.accept('42.30'));
    const fc = rp.waitForEvent('filechooser', { timeout: 10000 });
    await rp.click('#ocPop [data-a="tbResit"]');
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    await (await fc).setFiles({ name: 'resit.png', mimeType: 'image/png', buffer: png });
    // Cloudinary sebenar tidak boleh dicapai dari emulator UI → pelayan menolak dengan mesej; TIADA Base64 disimpan. Laluan berjaya diuji dengan stub dalam tolong-vip.test.js.
    const msg = await until(async () => { const t = await rp.evaluate(() => [...document.querySelectorAll('.toast,#toast,[class*="toast"]')].map((x) => x.textContent).join(' ')); return /Gagal|Resit dihantar/.test(t) ? t : null; }, 30000, 'toast resit');
    ok(!(await dbGet('orders/' + O + '/tb/resit')) || /^https:/.test((await dbGet('orders/' + O + '/tb/resit')).img), 'tiada Base64: ' + msg);
    R.push(['NOTA', 'Butang resit → kamera → panggilan pelayan diuji; muat naik Cloudinary sebenar tidak boleh dicapai dari emulator UI (diuji dengan stub dalam tolong-vip.test.js). Mesej: ' + msg.trim().slice(0, 80)]);
    await dbPut('orders/' + O + '/tb/resit', { rm: 42.3, img: 'https://res.cloudinary.com/demo/image/upload/resit.jpg', at: Date.now(), n: '' });   // simulasi muat naik berjaya untuk paparan jejak
    await c.close();
  });
  await T('PELANGGAN (jejak): senarai, resit bergambar & "Bayar Rider: barang + upah"', async () => {
    const c = await ctx(), cp = await c.newPage(); cp.on('pageerror', (e) => errs.push('track ' + e.message));
    await cp.goto('http://127.0.0.1:8088/customer-track.html?id=' + O); await cp.waitForFunction(() => window.RKB && RKB.auth, null, { timeout: 30000 });
    await cp.evaluate(() => RKB.auth.signInWithEmailAndPassword('pembeli.tb@example.test', 'Rahsia123!'));
    await cp.reload(); await cp.waitForSelector('#tbBx', { timeout: 40000 });
    await cp.waitForFunction(() => /Resit: RM42\.30/.test(document.getElementById('tbBx').textContent), null, { timeout: 30000 });
    const t = await cp.textContent('#tbBx'); ok(/Bayar Rider: RM47\.30/.test(t) && /upah RM5\.00/.test(t) && /Panadol/.test(t), t);
    ok(await cp.$('#tbBx img[src^="https://"]'), 'gambar resit');
    await wait(500); if (SHOTS) await cp.screenshot({ path: SHOTS + '/tb-jejak.png', fullPage: true });
    await c.close();
  });
  await T('BAYAR DAHULU (jejak): "Sudah dibayar"; Sahkan barang → Rider dibayar balik, kredit baki dipaparkan', async () => {
    await dbPut('settings/features/tolongBayarDahulu', { on: true, by: 'ujian', at: Date.now() });
    const o = await dbGet('orders/' + O), O2 = 'ORDTOLONG2';
    await dbPut('orderContacts/' + O2, { customerUid: cUid, phone: '60123456789' });
    await dbPut('orders/' + O2, Object.assign(o, { ref: 'RKB-TB02', status: 'selesai', pay: 'online', paymentStatus: 'paid', escrow: null, need: 0, riderUid: rUid,
      tb: Object.assign(o.tb, { prepaid: true, tuntut: { state: 'tunggu', rm: 42.3, at: Date.now(), autoAt: Date.now() + 1800e3 } }) }));
    await dbPut('tbTuntut/' + O2, { rid: rUid, cust: cUid, autoAt: Date.now() + 1800e3, state: 'tunggu' });
    const c = await ctx(), cp = await c.newPage(); cp.on('pageerror', (e) => errs.push('track2 ' + e.message));
    await cp.goto('http://127.0.0.1:8088/customer-track.html?id=' + O2); await cp.waitForFunction(() => window.RKB && RKB.auth, null, { timeout: 30000 });
    await cp.evaluate(() => RKB.auth.signInWithEmailAndPassword('pembeli.tb@example.test', 'Rahsia123!')); await cp.reload();
    await cp.waitForSelector('#tbBx [data-tb="sahkan"]', { timeout: 40000 }).catch(async () => { throw new Error('tiada butang: ' + (await cp.evaluate(() => ((document.getElementById('tbBx') || {}).textContent || 'tiada #tbBx') + ' || ' + document.body.innerText.slice(0, 300)))); });
    const t = await cp.textContent('#tbBx'); ok(/Sudah dibayar melalui MYRIDERKU/.test(t) && /baki RM17\.70/.test(t) && !/Bayar Rider:/.test(t), t);
    if (SHOTS) await cp.locator('#tbBx').screenshot({ path: SHOTS + '/tb-sahkan.png' });
    const w0 = await dbGet('riders/' + rUid + '/wallet');
    cp.once('dialog', (d) => d.accept()); await cp.evaluate(() => document.querySelector('#tbBx [data-tb="sahkan"]').click());   // halaman selesai beranimasi (bukan "stabil" untuk Playwright); ketikan sebenar tidak terjejas
    await cp.waitForFunction(() => /Kredit RM17\.70/.test(document.getElementById('tbBx').textContent), null, { timeout: 30000 });
    await until(async () => Math.abs((await dbGet('riders/' + rUid + '/wallet')) - w0 - 42.3) < 0.001 || null, 15000, 'wallet').catch(() => {});
    ok(Math.abs((await dbGet('riders/' + rUid + '/wallet')) - w0 - 42.3) < 0.001, 'wallet Rider +42.30: ' + w0 + ' → ' + (await dbGet('riders/' + rUid + '/wallet')) + ' ' + JSON.stringify(await dbGet('ledger/' + O2 + '__tb_item_rider')));
    await c.close();
  });
  await T('VIP: halaman papar tahap & mata daripada pesanan selesai sebenar (245 mata → Perak), baki ke Emas', async () => {
    const c = await ctx(), p = await c.newPage(); p.on('pageerror', (e) => errs.push('vip ' + e.message));
    await p.goto('http://127.0.0.1:8088/vip.html'); await p.waitForFunction(() => window.RKB && RKB.auth, null, { timeout: 30000 });
    await p.evaluate(() => RKB.auth.signInWithEmailAndPassword('pembeli.tb@example.test', 'Rahsia123!')); await p.reload();
    await p.waitForSelector('.vp-hero', { timeout: 40000 });
    const t = await p.textContent('#vp'); ok(/Perak/.test(t) && /245/.test(t) && /Lagi 355 mata/.test(t), t.slice(0, 300));
    await wait(500); if (SHOTS) await p.screenshot({ path: SHOTS + '/vip.png', fullPage: true });
    await dbPut('settings/features/ganjaranVip', null); await p.reload();
    await p.waitForFunction(() => /akan datang/.test(document.getElementById('vp').textContent), null, { timeout: 30000 });
    await c.close();
  });
  await T('Tiada ralat JavaScript', async () => ok(!errs.length, errs.join(' ; ')));
  for (const k of ['tolongBelikan', 'ganjaranVip']) await dbPut('settings/features/' + k, null);
  await br.close();
  for (const r of R) console.log(r.join(' | '));
  const f = R.filter((r) => r[0] === 'FAIL').length;
  console.log(`\nJUMLAH TOLONG BELIKAN + VIP UI: ${R.filter((r) => r[0] === 'PASS').length}/${R.filter((r) => r[0] !== 'NOTA').length} PASS`);
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
