/* MYRIDERKU — Ujian UI (emulator): Bukti Serahan — kod serahan (Customer → Rider) & gambar bungkusan Vendor. Tiada sambungan LIVE. */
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
  const cUid = await mkUser('pelanggan.bk@example.test', 'Rahsia123!'), rUid = await mkUser('rider.bk@example.test', 'Rahsia123!'), vUid = await mkUser('vendor.bk@example.test', 'Rahsia123!');
  await dbPut('settings/features/cegahTuntutan', { on: true, by: 'ujian', at: now });
  await dbPut('settings/finance', { formulaStart: now - 3600000 });
  await dbPut('riders/' + rUid, { approved: true, name: 'Rider BK', phone: '60111111111', plate: 'ABC1234', wallet: 100, walletReserved: 0 });
  await dbPut('vendors/' + vUid, { approved: true, name: 'Vendor BK', shop: 'Kedai BK', wallet: 10 });
  await dbPut('vshops/' + vUid, { name: 'Kedai BK', cat: 'Makanan & Minuman', open: true, approved: true, lat: 6.12, lng: 102.23 });
  const O = 'ORDBUKTI01', V = 'VORBUKTI01';
  await dbPut('orders/' + O, { ref: 'RKB-BK01', createdAt: now - 300000, status: 'diambil', customerUid: cUid, name: 'Pelanggan BK', service: 'Ambil & Hantar', vehicle: 'Motor',
    pick: { lat: 6.1254, lng: 102.2381, addr: 'Lot 1, Jalan Ujian, 17000 Pasir Mas, Kelantan' }, drop: { lat: 6.13, lng: 102.243, addr: 'No 2, Lorong Ujian, 17000 Pasir Mas, Kelantan' },
    km: 0.3, fare: 5, tip: 0, price: 5, pay: 'online', paymentStatus: 'paid', itemEst: 0, need: 0, riderPay: 3.95, notes: '-', riderUid: rUid, riderName: 'Rider BK', riderPlate: 'ABC1234',
    formula: 'founder-2026-12-v1', t: { diterima: now - 200000, diambil: now - 60000 }, arrivedDropAt: now - 30000, pickPhoto: now - 70000 });
  await dbPut('orderContacts/' + O, { customerUid: cUid, phone: '60123456789', recv: '' });
  await dbPut('vorders/' + vUid + '/' + V, { ref: 'KDI-BK01', createdAt: now - 600000, customerUid: cUid, vendorUid: vUid, name: 'Pelanggan BK', phone: '0123456789', items: { i0: { id: 'm1', n: 'Nasi Ayam', q: 1, cp: 8.8 } },
    chk: { i0: now }, sub: 8, total: 8.8, status: 'diterima', pay: 'online', paymentStatus: 'paid', delivery: true, riderUid: rUid, riderStatus: 'diterima', t: { diterima: now - 300000 } });

  const c1 = await ctx(), cp = await c1.newPage(); cp.on('pageerror', (e) => errs.push('track ' + e.message));
  let kod = null;
  await T('PELANGGAN: halaman jejak papar Kod serahan 4 digit + amaran beri selepas terima barang', async () => {
    await cp.goto('http://127.0.0.1:8088/customer-track.html?id=' + O); await cp.waitForFunction(() => window.RKB && RKB.auth && RKB.auth.currentUser, null, { timeout: 30000 });
    await cp.evaluate(() => RKB.auth.signInWithEmailAndPassword('pelanggan.bk@example.test', 'Rahsia123!'));
    await cp.reload(); await cp.waitForSelector('#kodBx:not(.hide)', { timeout: 40000 });
    const t = await cp.textContent('#kodBx'); kod = (/(\d{4})/.exec(t) || [])[1];
    ok(kod && /hanya selepas/.test(t), t);
    if (SHOTS) await cp.screenshot({ path: SHOTS + '/bk-kod.png' });
  });
  const c2 = await ctx(true), rp = await c2.newPage(); rp.on('pageerror', (e) => errs.push('rider ' + e.message));
  let ans = '0000'; rp.on('dialog', (d) => d.type() === 'prompt' ? d.accept(ans) : d.accept());
  const popBtn = (a) => rp.evaluate((a) => { const b = document.querySelector('#ocPop:not([hidden]) button[data-a="' + a + '"]'); if (!b) return false; b.click(); return true; }, a);
  await T('RIDER: tanpa gambar hantar → butang "Masukkan kod serahan"; kod salah ditolak; kod betul → butang "Hantar selesai" muncul', async () => {
    await rp.goto('http://127.0.0.1:8088/rider.html'); await rp.waitForFunction(() => window.firebase && firebase.apps.some((x) => x.name === 'rider'), null, { timeout: 30000 });
    await rp.evaluate(() => firebase.app('rider').auth().signInWithEmailAndPassword('rider.bk@example.test', 'Rahsia123!'));
    await rp.waitForSelector('#tabs [data-t="aktif"]', { timeout: 40000 }); await rp.click('#tabs [data-t="aktif"]');
    await rp.waitForSelector('details[data-k="' + O + '"]', { state: 'attached', timeout: 40000 });
    await rp.evaluate((k) => document.querySelector('details[data-k="' + k + '"] summary.order-summary').click(), O);
    await rp.waitForSelector('#ocPop:not([hidden]) button[data-a="kodD"]', { timeout: 15000 });
    ok(!(await rp.$('#ocPop:not([hidden]) button[data-a="selesai"]')), 'selesai muncul tanpa bukti');
    if (SHOTS) await rp.screenshot({ path: SHOTS + '/bk-rider.png' });
    ans = kod === '0000' ? '1111' : '0000'; await popBtn('kodD');
    await until(async () => (await dbGet('buktiKod/' + O)) === null || true, 3000, 'x');
    await wait(2500); ok(!(await dbGet('orders/' + O + '/dropCode')), 'kod salah diterima!');
    ans = kod; await popBtn('kodD');
    await until(async () => dbGet('orders/' + O + '/dropCode'), 20000, 'dropCode');
    await rp.waitForSelector('#ocPop:not([hidden]) button[data-a="selesai"]', { timeout: 20000 });
  });
  await T('RIDER: Hantar selesai berjaya selepas kod sah', async () => {
    await popBtn('selesai');
    await until(async () => (await dbGet('orders/' + O + '/status')) === 'selesai', 30000, 'selesai');
  });
  const c3 = await ctx(), vp = await c3.newPage(); vp.on('pageerror', (e) => errs.push('vendor ' + e.message)); vp.on('dialog', (d) => d.accept());
  await T('VENDOR: tekan Siap → kamera dibuka untuk gambar bungkusan → dimuat naik (Cloudinary) → pesanan Siap', async () => {
    await vp.goto('http://127.0.0.1:8088/vendor.html'); await vp.waitForFunction(() => window.RKB && RKB.auth, null, { timeout: 30000 });
    await vp.evaluate(() => RKB.auth.signInWithEmailAndPassword('vendor.bk@example.test', 'Rahsia123!'));
    await vp.waitForSelector('[data-a="rdy"][data-id="' + V + '"]', { state: 'attached', timeout: 40000 });
    await vp.waitForFunction(() => window.__BK && window.__BK.on, null, { timeout: 20000 });
    const pack = await vp.evaluate(() => window.__BK.pack);
    if (pack) {
      const [fc] = await Promise.all([vp.waitForEvent('filechooser', { timeout: 15000 }), vp.evaluate((id) => document.querySelector('[data-a="rdy"][data-id="' + id + '"]').click(), V)]);
      await fc.setFiles({ name: 'b.png', mimeType: 'image/png', buffer: fs.readFileSync(ROOT + '/icon-192.png') });
      await wait(6000);   // Cloudinary sebenar tidak boleh dicapai dari emulator → muat naik gagal → Siap TIDAK berlaku
      ok((await dbGet('vorders/' + vUid + '/' + V + '/status')) === 'diterima', 'Siap berlaku tanpa gambar bungkusan!');
      await dbPut('vorders/' + vUid + '/' + V + '/packPhoto', Date.now());   // simulasi muat naik berjaya (laluan Cloudinary diuji dalam bukti.test.js)
      await wait(1500); await vp.evaluate((id) => document.querySelector('[data-a="rdy"][data-id="' + id + '"]').click(), V);
      await until(async () => (await dbGet('vorders/' + vUid + '/' + V + '/status')) === 'siap', 30000, 'siap');
      R.push(['NOTA', 'Kamera dibuka & Siap disekat tanpa gambar; muat naik sebenar ke Cloudinary tidak dapat diuji di emulator (rangkaian) — diuji dengan stub dalam bukti.test.js.']);
    } else {   // Cloudinary tidak dikonfigurasi dalam emulator UI → gambar bungkusan tidak diwajibkan (tiada sekatan)
      await vp.evaluate((id) => document.querySelector('[data-a="rdy"][data-id="' + id + '"]').click(), V);
      await until(async () => (await dbGet('vorders/' + vUid + '/' + V + '/status')) === 'siap', 30000, 'siap (tanpa Cloudinary) toast=' + await vp.evaluate(() => (document.querySelector('.toast,#toast') || {}).textContent));
      R.push(['NOTA', 'Cloudinary tiada dalam emulator UI: laluan "tanpa Cloudinary" diuji (Siap tidak disekat). Laluan gambar diuji dalam bukti.test.js.']);
    }
  });
  await T('Tiada ralat JavaScript', async () => ok(!errs.length, errs.join(' ; ')));
  await dbPut('settings/features/cegahTuntutan', null);
  await br.close();
  for (const r of R) console.log(r.join(' | '));
  const f = R.filter((r) => r[0] === 'FAIL').length;
  console.log(`\nJUMLAH BUKTI SERAHAN UI: ${R.filter((r) => r[0] === 'PASS').length}/${R.filter((r) => r[0] !== 'NOTA').length} PASS`);
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
