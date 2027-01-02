/* Ujian pelayar KONGSI JEJAK — emulator Auth+RTDB+Functions, projek demo-myriderku (TIADA produksi).
   Pelanggan & Vendor kongsi pautan bertoken; penerima buka jejak.html TANPA log masuk; privasi; kemas kini automatik; tamat.
   Jalankan: firebase emulators:exec --only auth,database,functions --project demo-myriderku "node functions/tests/trackshare-ui.emulator.js" */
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
    await c.route('https://cdnjs.cloudflare.com/ajax/libs/leaflet/**', (r) => { const f = LF + '/' + r.request().url().split('/').pop().replace('.min.', '.'); LF && fs.existsSync(f) ? r.fulfill({ path: f, contentType: f.endsWith('.css') ? 'text/css' : 'text/javascript' }) : r.abort(); });
    await c.route('**/firebase-config.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(ROOT + '/firebase-config.js', 'utf8') + (pub ? pubPatch : cfgPatch) }));
    await c.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => /^https:\/\/(www\.gstatic\.com\/firebasejs|cdnjs\.cloudflare\.com\/ajax\/libs\/leaflet)\//.test(r.request().url()) ? r.fallback() : r.abort());
    return c;
  }
  const now = Date.now();
  const cUid = await mkUser('pelanggan.jejak@example.test', 'Rahsia123!'), vUid = await mkUser('kedai.jejak@example.test', 'Rahsia123!');
  const ORD = 'ORDJEJAK01', MK = 'ORDJEJAKMK';
  const base = { createdAt: now - 900000, service: 'Hantar barang', vehicle: 'Motor', pick: { lat: 6.1254, lng: 102.2381, addr: 'Alamat Pengirim Rahsia' }, drop: { lat: 6.1105, lng: 102.2605, addr: 'Alamat Penerima Rahsia' },
    km: 4.2, fare: 7, price: 7, pay: 'cash', riderUid: 'RIDERJ1', riderName: 'Ahmad Faizal', riderPhone: '+60111111111', riderPlate: 'DEF1238', t: { diterima: now - 600000 } };
  await dbPut('orders/' + ORD, Object.assign({}, base, { ref: 'RKB-JJ01', status: 'diterima', customerUid: cUid, riderLoc: { lat: 6.1212, lng: 102.2455, t: Date.now() } }));
  await dbPut('vendors/' + vUid, { approved: true, name: 'Vendor Jejak', shop: 'Kedai Jejak', email: 'kedai.jejak@example.test' });
  await dbPut('vshops/' + vUid, { name: 'Kedai Jejak', cat: 'Makanan & Minuman', open: true, lat: 6.1254, lng: 102.2381 });
  await dbPut('orders/' + MK, Object.assign({}, base, { ref: 'KDI-JJMK', status: 'diambil', customerUid: 'CUSTX', vendorUid: vUid, marketplace: { vendorUid: vUid }, riderLoc: { lat: 6.115, lng: 102.255, t: Date.now() } }));
  await dbPut('vorders/' + vUid + '/' + MK, { ref: 'KDI-JJMK', status: 'siap', delivery: true, riderStatus: 'diambil', riderUid: 'RIDERJ1', riderName: 'Ahmad Faizal', riderPlate: 'DEF1238', createdAt: now - 900000, customerUid: 'CUSTX', name: 'Pelanggan', phone: '0123', pay: 'cash', sub: 8, total: 15, items: { i0: { n: 'Nasi', q: 1, p: 8 } }, chk: { i0: true } });

  // ---------- Pelanggan: butang sedia ada → pautan bertoken ----------
  const cc = await ctx(false), pc = await cc.newPage(); pc.on('pageerror', (e) => errs.push('track :: ' + e.message)); pc.on('dialog', (d) => d.accept());
  await pc.goto('http://127.0.0.1:8088/customer-track.html?id=' + ORD); await pc.waitForFunction(() => window.RKB && RKB.auth, null, { timeout: 30000 });
  // tunggu sesi tetamu halaman siap dahulu — elak sesi tetamu menindih log masuk e-mel
  await pc.waitForFunction(() => RKB.auth.currentUser, null, { timeout: 30000 }); await pc.evaluate(() => RKB.auth.signInWithEmailAndPassword('pelanggan.jejak@example.test', 'Rahsia123!'));
  await pc.reload(); await pc.waitForFunction(() => !document.getElementById('main').classList.contains('hide'), null, { timeout: 30000 });
  let url = '';
  await T('Pelanggan: "Kongsi jejak kepada penerima" mencipta pautan bertoken jejak.html?t=… (bukan ID pesanan)', async () => {
    await pc.evaluate(() => document.getElementById('shr').click());   // animasi kecil halaman sedia ada menggerakkan butang ~2px
    await pc.waitForSelector('#mrtj .mrtj-ln input', { timeout: 20000 });
    url = await pc.inputValue('#mrtj .mrtj-ln input');
    ok(/\/jejak\.html\?t=[A-Za-z0-9_-]{24}$/.test(url) && !url.includes(ORD), url);
    const wa = await pc.getAttribute('#mrtj a.mrtj-p', 'href'); ok(decodeURIComponent(wa).includes(url), wa);
    if (SHOTS) await pc.screenshot({ path: SHOTS + '/jejak-kongsi.png' });
  });

  // ---------- Penerima: tanpa log masuk ----------
  const cr = await ctx(true), pr = await cr.newPage(); pr.on('pageerror', (e) => errs.push('jejak :: ' + e.message));
  await T('Penerima buka pautan TANPA log masuk: status, Rider (nama pendek, plat separa), anggaran minit, peta', async () => {
    await pr.goto(url); await pr.waitForFunction(() => !document.getElementById('main').classList.contains('hide'), null, { timeout: 30000 });
    await pr.waitForFunction(() => !document.getElementById('eta').classList.contains('hide'), null, { timeout: 20000 });
    ok((await pr.textContent('#st')) === 'Rider menuju lokasi ambil', await pr.textContent('#st'));
    ok((await pr.textContent('#rn')) === 'Ahmad' && (await pr.textContent('#rp')) === 'DE****8', 'rider');
    ok(/^≈ \d+ min$/.test(await pr.textContent('#etaN')), await pr.textContent('#etaN'));
    ok(await pr.$('#map .leaflet-marker-icon') || !LF, 'peta');
    ok((await pr.evaluate(() => !!(window.firebase))) === false, 'SDK Firebase dimuat');
    if (SHOTS) { await pr.waitForTimeout(800); await pr.screenshot({ path: SHOTS + '/jejak-penerima.png' }); }
  });
  await T('PRIVASI halaman awam: tiada telefon, alamat bertulis, harga atau nama penuh', async () => {
    const t = await pr.evaluate(() => document.body.innerText);
    for (const bad of ['0111111111', 'Rahsia', 'Faizal', 'RM ', 'Tunai']) ok(!t.includes(bad), 'bocor: ' + bad);
  });
  await T('Kemas kini automatik: barang diambil → status & kemajuan berubah tanpa muat semula', async () => {
    await dbPut('orders/' + ORD + '/status', 'diambil'); await dbPut('orders/' + ORD + '/t/diambil', Date.now());
    await pr.waitForFunction(() => document.getElementById('st').textContent === 'Dalam perjalanan ke destinasi', null, { timeout: 25000 });
    ok((await pr.$$('#bar i.on')).length === 3, 'bar');
  });
  await T('Selesai → status akhir sahaja; peta & Rider disembunyikan; pelanggan tidak boleh kongsi lagi', async () => {
    await dbPut('orders/' + ORD + '/status', 'selesai'); await dbPut('orders/' + ORD + '/t/selesai', Date.now());
    await pr.waitForFunction(() => document.getElementById('st').textContent === 'Penghantaran selesai', null, { timeout: 25000 });
    ok(await pr.$eval('#map', (e) => e.classList.contains('hide')) && await pr.$eval('#rider', (e) => e.classList.contains('hide')), 'peta/rider masih dipaparkan');
    if (SHOTS) await pr.screenshot({ path: SHOTS + '/jejak-selesai.png' });
    await pc.waitForFunction(() => document.getElementById('shr').classList.contains('hide'), null, { timeout: 15000 });
  });
  await T('Pautan tidak sah / tidak wujud → mesej jelas', async () => {
    const p2 = await cr.newPage(); await p2.goto('http://127.0.0.1:8088/jejak.html?t=salah');
    ok(/tidak sah/.test(await p2.textContent('#msg')), 'tidak sah');
    await p2.goto('http://127.0.0.1:8088/jejak.html?t=' + 'x'.repeat(24)); await p2.waitForFunction(() => /tidak ditemui/.test(document.getElementById('msg').textContent), null, { timeout: 15000 });
    await p2.close();
  });

  // ---------- Vendor ----------
  const cv = await ctx(false), pv = await cv.newPage(); pv.on('pageerror', (e) => errs.push('vendor :: ' + e.message));
  await pv.goto('http://127.0.0.1:8088/vendor.html'); await pv.waitForFunction(() => window.RKB && RKB.auth, null, { timeout: 30000 });
  await pv.evaluate(() => RKB.auth.signInWithEmailAndPassword('kedai.jejak@example.test', 'Rahsia123!'));
  await pv.waitForFunction(() => !document.getElementById('app').classList.contains('hide'), null, { timeout: 30000 });
  await T('Vendor: butang "Kongsi jejak" pada pesanan penghantaran dengan Rider → pautan bertoken', async () => {
    await pv.waitForSelector(`[data-a="trk"][data-id="${MK}"]`, { state: 'attached', timeout: 20000 });
    await pv.evaluate((id) => document.querySelector(`[data-a="trk"][data-id="${id}"]`).click(), MK);
    await pv.waitForSelector('#mrtj .mrtj-ln input', { timeout: 20000 }).catch(async (e) => { throw new Error('helaian: ' + (await pv.textContent('#mrtj').catch(() => 'tiada'))); });
    const u = await pv.inputValue('#mrtj .mrtj-ln input'); ok(/\/jejak\.html\?t=[A-Za-z0-9_-]{24}$/.test(u), u);
    const p3 = await cr.newPage(); await p3.goto(u); await p3.waitForFunction(() => document.getElementById('st').textContent === 'Dalam perjalanan ke destinasi', null, { timeout: 30000 }); await p3.close();
  });
  await T('Tiada ralat JavaScript', async () => ok(errs.length === 0, errs.join(' | ')));
  await br.close();
  for (const r of R) console.log(r[0] + ' | ' + r[1] + (r[2] ? ' || ' + r[2] : ''));
  console.log('JUMLAH KONGSI JEJAK UI: ' + R.filter((r) => r[0] === 'PASS').length + '/' + R.length + ' PASS');
  process.exit(R.some((r) => r[0] === 'FAIL') ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
