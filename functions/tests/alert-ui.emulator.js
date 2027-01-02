/* Ujian pelayar POP UP SKRIN PENUH (mrk-alert.js) — emulator Auth+RTDB+Functions, projek demo-myriderku (TIADA produksi).
   Vendor: pesanan baharu (sudah menunggu semasa app dibuka DAN yang tiba kemudian) → pop up menutup seluruh skrin;
   "Terima pesanan" menjalankan butang kad sebenar; pop up hilang bila pesanan dijawab di tempat lain.
   Customer: status berubah (Rider terima / kedai siap) → pop up. Admin: pesanan baharu → pop up.
   Jalankan: firebase emulators:exec --only auth,database,functions --project demo-myriderku "node functions/tests/alert-ui.emulator.js" */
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
const lookup = async (uid) => ((await authApi('accounts:lookup', { localId: [uid] })).users || [])[0] || null;

const LF = process.env.LEAFLET_DIR || '';
const pubPatch = `;(function(){window.RKB_CFG.apiUrl='';window.MYRIDERKU_FN_BASE='http://127.0.0.1:5001/${PROJ}/asia-southeast1/';})();`;

(async () => {
  { const r = await fetch(`http://127.0.0.1:9000/.settings/rules.json?ns=${NS}`, { method: 'PUT', headers: { authorization: 'Bearer owner' }, body: fs.readFileSync(ROOT + '/rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8') }); if (!r.ok) throw new Error('rules ' + r.status); }
  const br = await chromium.launch(); const errs = [];
  async function ctx(pub) {
    const c = await br.newContext({ serviceWorkers: 'block', isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await c.addInitScript(() => { try { sessionStorage.setItem('rkb_skip_install', '1'); } catch (e) {} });
    await c.route('https://www.gstatic.com/firebasejs/**', (r) => { const f = FB + r.request().url().split('/').pop(); fs.existsSync(f) ? r.fulfill({ path: f, contentType: 'text/javascript' }) : r.fulfill({ status: 404, body: '' }); });
    await c.route('https://cdnjs.cloudflare.com/ajax/libs/leaflet/**', (r) => { const f = LF + '/' + r.request().url().split('/').pop().replace('.min.', '.'); LF && fs.existsSync(f) ? r.fulfill({ path: f, contentType: f.endsWith('.css') ? 'text/css' : 'text/javascript' }) : r.fulfill({ status: 404, body: '' }); });
    await c.route('**/firebase-config.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(ROOT + '/firebase-config.js', 'utf8') + (pub ? pubPatch : cfgPatch) }));
    await c.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => /^https:\/\/(www\.gstatic\.com\/firebasejs|cdnjs\.cloudflare\.com\/ajax\/libs\/leaflet)\//.test(r.request().url()) ? r.fallback() : r.abort());
    return c;
  }
  // pop up mesti: kelihatan, menutup SELURUH skrin, dan berada PALING ATAS (titik tengah & bucu skrin milik pop up)
  const fullTop = (p) => p.evaluate(() => { const e = document.getElementById('mrkAlert'); if (!e || e.classList.contains('hide')) return 'tiada';
    const r = e.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    if (r.left > 0 || r.top > 0 || r.width < W || r.height < H) return 'saiz ' + JSON.stringify([r.left, r.top, r.width, r.height, W, H]);
    for (const [x, y] of [[W / 2, H / 2], [5, 5], [W - 5, H - 5], [W / 2, H - 30]]) { const t = document.elementFromPoint(x, y); if (!t || !e.contains(t)) return 'dilindungi oleh ' + (t && (t.id || t.className)); }
    return 'ok'; });
  const ADMIN_EMAIL = fs.readFileSync(ROOT + '/functions/index.js', 'utf8').match(/ADMIN_EMAIL = "([^"]+)"/)[1];
  const OLD = Date.now() - 30 * 864e5, now = Date.now();
  const cUid = await mkUser('pelanggan.pop@example.test', 'Rahsia123!');
  const vUid = await mkUser('vendor.pop@example.test', 'Rahsia123!');
  await mkUser(ADMIN_EMAIL, 'AdminRahsia1!');
  await dbPut('customers/' + cUid, { name: 'Pelanggan Pop', phone: '+60122222222', createdAt: OLD });
  await dbPut('vendors/' + vUid, { approved: true, shop: 'Kedai Pop', name: 'Pemilik', createdAt: OLD, wallet: 5 });
  await dbPut('vshops/' + vUid, { name: 'Kedai Pop', cat: 'Makanan & Minuman', open: true, lat: 6.12, lng: 102.23 });
  await dbPut('vmenu/' + vUid, { m1: { n: 'Burger Ayam', p: 5.5, on: true, st: 10 } });
  const vo = (ref, at) => ({ ref, createdAt: at, status: 'baru', customerUid: cUid, name: 'pelanggan pop', pay: 'cash', delivery: false, total: 5.5, sub: 5.5, items: { i0: { id: 'm1', n: 'Burger Ayam', q: 1, p: 5.5 } }, notes: '[AMBIL SENDIRI]' });
  await dbPut('vorders/' + vUid + '/mkPOP0001', Object.assign(vo('KDI-P001', now - 60000), { escrow: 1, markup: 0.5 }));   // sudah menunggu sebelum app dibuka

  const cv = await ctx(false), pv = await cv.newPage(); const dialogs = [];
  pv.on('pageerror', (e) => errs.push('vendor :: ' + e.message)); pv.on('dialog', (d) => { dialogs.push(d.message()); d.dismiss(); });
  await T('VENDOR: pesanan yang SUDAH menunggu semasa app dibuka → pop up skrin penuh (paling atas) dengan #ref, item, AMBIL SENDIRI + tunai → Vendor kutip jumlah pelanggan bayar', async () => {
    await pv.goto('http://127.0.0.1:8088/vendor.html'); await pv.evaluate(() => firebase.app('vendor').auth().signInWithEmailAndPassword('vendor.pop@example.test', 'Rahsia123!'));
    await pv.waitForFunction(() => { const e = document.getElementById('mrkAlert'); return e && !e.classList.contains('hide'); }, null, { timeout: 40000 });
    const t = await pv.textContent('#mrkAlert');
    ok(/Pesanan baharu/i.test(t) && /#KDI-P001/.test(t) && /Burger Ayam/.test(t) && /Kutip daripada pelanggan\s*RM 6\.00/i.test(t) && /Kutip tunai di kedai/.test(t) && /Pelanggan ambil sendiri/.test(t) && !/Rider/.test(t) && /PELANGGAN POP/.test(t), t);
    const f = await fullTop(pv); ok(f === 'ok', f);
    await pv.waitForTimeout(1200);
    const st = await pv.evaluate(() => { const e = document.getElementById('mrkAlert'), c = getComputedStyle(e); return c.opacity + '|' + c.backgroundColor + '|' + getComputedStyle(e.querySelector('.mka-b')).backgroundColor; });
    ok(/^1\|rgb\(255, 255, 255\)/.test(st), 'legap: ' + st);
    if (SHOTS) await pv.screenshot({ path: SHOTS + '/popup-vendor.png' });
  });
  await T('VENDOR: "Terima pesanan" menjalankan butang kad sebenar (soalan masa sedia muncul), pop up ditutup', async () => {
    await pv.click('#mrkAlert [data-k="p"]');
    await pv.waitForFunction(() => document.getElementById('mrkAlert').classList.contains('hide'), null, { timeout: 5000 });
    await pv.waitForTimeout(800); ok(dialogs.some((m) => /Anggaran masa sedia/.test(m)), 'dialog: ' + JSON.stringify(dialogs));
  });
  await T('VENDOR: pesanan BAHARU (Rider hantar: kedai TIDAK kutip tunai) tiba semasa app dibuka → pop up muncul semula; dijawab di peranti lain → pop up hilang sendiri', async () => {
    await dbPut('vorders/' + vUid + '/mkPOP0002', Object.assign(vo('KDI-P002', Date.now()), { delivery: true, escrow: 1, markup: 0.5, notes: '[HANTAR]' }));
    await pv.waitForFunction(() => { const e = document.getElementById('mrkAlert'); return e && !e.classList.contains('hide') && /KDI-P002/.test(e.textContent); }, null, { timeout: 20000 });
    { const t = await pv.textContent('#mrkAlert'); ok(/Rider ambil & hantar/.test(t) && /Jangan terima tunai daripada Rider/.test(t) && /Masuk ke wallet kedai\s*RM 5\.50/i.test(t) && !/Kutip/.test(t), 'Rider hantar: ' + t); }
    ok((await fullTop(pv)) === 'ok', 'skrin penuh');
    await dbPut('vorders/' + vUid + '/mkPOP0002/status', 'ditolak');
    await pv.waitForFunction(() => document.getElementById('mrkAlert').classList.contains('hide'), null, { timeout: 15000 });
  });
  await T('VENDOR: "Tutup (jawab kemudian)" menutup pop up; pesanan masih dalam senarai', async () => {
    await dbPut('vorders/' + vUid + '/mkPOP0003', vo('KDI-P003', Date.now()));
    await pv.waitForFunction(() => /KDI-P003/.test((document.getElementById('mrkAlert') || {}).textContent || ''), null, { timeout: 20000 });
    await pv.click('#mrkAlert [data-k="c"]');
    await pv.waitForFunction(() => document.getElementById('mrkAlert').classList.contains('hide') && /KDI-P003/.test(document.getElementById('olist').textContent), null, { timeout: 5000 });
  });

  const O = 'ORDPOP0001';
  await dbPut('orders/' + O, { ref: 'RKB-POP1', createdAt: now - 60000, status: 'baru', customerUid: cUid, name: 'Pelanggan Pop', service: 'Ambil & Hantar', vehicle: 'Motor',
    pick: { lat: 6.1254, lng: 102.2381, addr: 'Lot 1, Jalan Ujian' }, drop: { lat: 6.13, lng: 102.243, addr: 'No 2, Lorong Ujian' }, km: 1.2, fare: 5, price: 5, pay: 'cash', itemEst: 0, need: 0, notes: '-' });
  await dbPut('orderContacts/' + O, { customerUid: cUid, phone: '60122222222', recv: '' });
  const cc = await ctx(false), pc = await cc.newPage(); pc.on('pageerror', (e) => errs.push('track :: ' + e.message)); const clog = []; pc.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') clog.push(m.text().slice(0, 160)); }); pc.on('requestfailed', (r) => clog.push('REQ ' + r.url().slice(0, 100) + ' ' + (r.failure() || {}).errorText));
  await T('CUSTOMER (jejak): Rider terima pesanan → pop up skrin penuh "terima pesanan anda" dengan nama Rider', async () => {
    await pc.goto('http://127.0.0.1:8088/customer-track.html?id=' + O); await pc.waitForFunction(() => window.RKB && RKB.auth, null, { timeout: 30000 });
    // tunggu sesi tetamu halaman siap dahulu — elak sesi tetamu menindih log masuk e-mel
    await pc.waitForFunction(() => RKB.auth.currentUser, null, { timeout: 30000 }); await pc.evaluate(() => RKB.auth.signInWithEmailAndPassword('pelanggan.pop@example.test', 'Rahsia123!'));
    await pc.reload(); await pc.waitForFunction(() => /RKB-POP1/.test((document.getElementById('ref') || {}).textContent || ''), null, { timeout: 45000 })
      .catch(async (e) => { throw new Error('jejak tidak dimuat: ' + await pc.evaluate(() => document.body.innerText.slice(0, 120).replace(/\n/g, ' / ') + ' | msg=' + (document.getElementById('msg') || {}).textContent + ' | uid=' + (RKB.auth.currentUser && RKB.auth.currentUser.uid)) + ' | LOG ' + clog.slice(-8).join(' ; ')); });
    ok(await pc.evaluate(() => { const e = document.getElementById('mrkAlert'); return !e || e.classList.contains('hide'); }), 'tiada pop up semasa buka (status asal)');
    await fetch(dbUrl('orders/' + O), { method: 'PATCH', body: JSON.stringify({ status: 'diterima', riderUid: 'Rx', riderName: 'ahmad rider', riderPlate: 'DAA1' }) });
    await pc.waitForFunction(() => { const e = document.getElementById('mrkAlert'); return e && !e.classList.contains('hide') && /AHMAD RIDER terima pesanan anda/.test(e.textContent); }, null, { timeout: 20000 })
      .catch(async (e) => { throw new Error('pop up: ' + await pc.evaluate(() => ((document.getElementById('mrkAlert') || {}).outerHTML || 'tiada').slice(0, 200) + ' | ' + document.body.innerText.slice(0, 200))); });
    const f = await fullTop(pc); ok(f === 'ok', f);
    if (SHOTS) { await pc.waitForTimeout(800); await pc.screenshot({ path: SHOTS + '/popup-customer-track.png' }); }
    await pc.click('#mrkAlert [data-k="c"]');
  });
  await T('CUSTOMER (kedai): kedai tanda Siap → pop up "sudah siap" + arahan ambil di kedai', async () => {
    await pc.goto('http://127.0.0.1:8088/customer-shop.html?v=' + vUid + '&o=mkPOP0003');
    await pc.waitForFunction(() => /KDI-P003/.test(document.body.innerText), null, { timeout: 45000 })
      .catch(async (e) => { throw new Error('kedai tidak dimuat: ' + await pc.evaluate(() => document.body.innerText.slice(0, 200)) + ' | LOG ' + clog.slice(-8).join(' ; ')); });
    await dbPut('vorders/' + vUid + '/mkPOP0003/status', 'siap');
    await pc.waitForFunction(() => { const e = document.getElementById('mrkAlert'); return e && !e.classList.contains('hide') && /sudah siap/.test(e.textContent) && /Kedai Pop/i.test(e.textContent); }, null, { timeout: 20000 });
    ok((await fullTop(pc)) === 'ok', 'skrin penuh');
    if (SHOTS) { await pc.waitForTimeout(800); await pc.screenshot({ path: SHOTS + '/popup-customer-shop.png' }); }
  });

  const ca = await ctx(false), pa = await ca.newPage(); pa.on('pageerror', (e) => errs.push('admin :: ' + e.message)); pa.on('dialog', (d) => d.accept());
  await T('ADMIN: pesanan baharu tiba semasa konsol dibuka → pop up skrin penuh dengan #ref, alamat ambil & hantar', async () => {
    await pa.goto('http://127.0.0.1:8088/admin.html');
    await pa.waitForSelector('#em', { timeout: 30000 }); await pa.fill('#em', ADMIN_EMAIL); await pa.fill('#pw', 'AdminRahsia1!'); await pa.click('#go');
    await pa.waitForFunction(() => !document.getElementById('app').classList.contains('hide'), null, { timeout: 30000 });
    await pa.waitForTimeout(2500);
    await dbPut('orders/ORDPOP0002', { ref: 'RKB-POP2', createdAt: Date.now(), status: 'baru', customerUid: cUid, service: 'Ambil & Hantar', vehicle: 'Motor',
      pick: { lat: 6.12, lng: 102.23, addr: 'Kedai Runcit Ujian' }, drop: { lat: 6.13, lng: 102.24, addr: 'Rumah Ujian' }, km: 2, price: 6, pay: 'cash', notes: '-' });
    await pa.waitForFunction(() => { const e = document.getElementById('mrkAlert'); return e && !e.classList.contains('hide') && /RKB-POP2/.test(e.textContent) && /Kedai Runcit Ujian/.test(e.textContent); }, null, { timeout: 20000 });
    ok((await fullTop(pa)) === 'ok', 'skrin penuh');
    if (SHOTS) { await pa.waitForTimeout(800); await pa.screenshot({ path: SHOTS + '/popup-admin.png' }); }
  });
  await T('Tiada ralat JavaScript di semua halaman', async () => { ok(!errs.length, errs.join(' | ')); });

  await br.close();
  for (const r of R) console.log(r[0], r[1], r[2] ? '\n   → ' + r[2] : '');
  const pass = R.filter((r) => r[0] === 'PASS').length;
  console.log(`JUMLAH POP UP UI: ${pass}/${R.length} PASS`);
  process.exit(pass === R.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
