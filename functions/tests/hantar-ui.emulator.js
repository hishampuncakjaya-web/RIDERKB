/* MYRIDERKU — Ujian UI (emulator): Hantar Barang & Dokumen. Tiada sambungan LIVE. */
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
  const cUid = await mkUser('penjual.hb@example.test', 'Rahsia123!'), rUid = await mkUser('rider.hb@example.test', 'Rahsia123!');
  for (const k of ['hantarBarang', 'cegahTuntutan']) await dbPut('settings/features/' + k, { on: true, by: 'ujian', at: now });
  await dbPut('settings/finance', { formulaStart: now - 3600000 });
  await dbPut('riders/' + rUid, { approved: true, name: 'Rider HB', phone: '60111111111', plate: 'ABC1234', wallet: 100, walletReserved: 0 });
  const O = 'ORDHANTAR1';
  await dbPut('orders/' + O, { ref: 'RKB-HB01', createdAt: now - 300000, status: 'diterima', customerUid: cUid, name: 'Penjual HB', service: 'Bungkusan / Pos', vehicle: 'Motor',
    pick: { lat: 6.1254, lng: 102.2381, addr: 'Lot 1, Jalan Ujian, Kota Bharu' }, drop: { lat: 6.13, lng: 102.243, addr: 'No 2, Lorong Ujian, Kota Bharu' },
    km: 0.3, fare: 5, tip: 0, price: 5, pay: 'online', paymentStatus: 'paid', itemEst: 0, need: 0, riderPay: 3.95, notes: 'Parcel Shopee', riderUid: rUid, riderName: 'Rider HB', riderPlate: 'ABC1234',
    formula: 'founder-2026-12-v1', t: { diterima: now - 200000 }, parcel: { jenis: 'kecil', jenisN: 'Bungkusan kecil', nilai: 80, sah: true } });
  await dbPut('orderContacts/' + O, { customerUid: cUid, phone: '60123456789', recv: 'Siti Aminah', recvPhone: '60134567890' });
  await T('PELANGGAN (borang): servis dinamakan "Hantar Barang & Dokumen"; panel penerima muncul; Besar → Kereta; pengesahan wajib', async () => {
    const c = await ctx(), p = await c.newPage(); p.on('pageerror', (e) => errs.push('customer ' + e.message));
    await p.goto('http://127.0.0.1:8088/customer.html');
    await p.waitForFunction(() => { const b = document.querySelector('.svc[data-s="Bungkusan / Pos"] b'); return b && /Hantar Barang/.test(b.textContent); }, null, { timeout: 30000 });
    await p.evaluate(() => document.querySelector('.svc[data-s="Bungkusan / Pos"]').click());
    await p.waitForSelector('#pcBox:not(.hide)', { timeout: 10000 });
    ok(await p.evaluate(() => getComputedStyle(document.getElementById('recv')).display === 'none'), 'medan penerima lama patut disembunyikan');
    ok(/Pilih jenis/.test(await p.evaluate(() => pcErr())), 'jenis wajib');
    await p.click('#pcJ [data-j="besar"]');
    ok(await p.evaluate(() => S.vehicle === 'Kereta'), 'Besar mesti pilih Kereta');
    await p.click('#pcJ [data-j="kecil"]'); await p.fill('#pcN', 'Siti Aminah'); await p.fill('#pcT', '012345');
    ok(/telefon penerima/.test(await p.evaluate(() => pcErr())), 'telefon');
    await p.fill('#pcT', '0134567890'); await p.fill('#pcV', '80');
    ok(/larangan/.test(await p.evaluate(() => pcErr())), 'pengesahan larangan');
    await p.check('#pcS'); ok((await p.evaluate(() => pcErr())) === '', 'patut lulus');
    ok(/Wang tunai/.test(await p.textContent('#pcL')), 'senarai larangan');
    await wait(500); if (SHOTS) await p.locator('#pcBox').screenshot({ path: SHOTS + '/hb-borang.png' });
    await p.evaluate(() => document.querySelector('.svc[data-s="Tapau Makanan"]').click());
    ok(await p.evaluate(() => document.getElementById('pcBox').classList.contains('hide')), 'panel patut tersembunyi untuk servis lain');
    await c.close();
  });
  await T('RIDER: kad pesanan papar jenis barang, nilai diisytihar & telefon penerima', async () => {
    const c = await ctx(true), rp = await c.newPage(); rp.on('pageerror', (e) => errs.push('rider ' + e.message));
    await rp.goto('http://127.0.0.1:8088/rider.html'); await rp.waitForFunction(() => window.firebase && firebase.apps.some((x) => x.name === 'rider'), null, { timeout: 30000 });
    await rp.evaluate(() => firebase.app('rider').auth().signInWithEmailAndPassword('rider.hb@example.test', 'Rahsia123!'));
    await rp.waitForSelector('#tabs [data-t="aktif"]', { timeout: 40000 }); await rp.click('#tabs [data-t="aktif"]');
    await rp.waitForSelector('details[data-k="' + O + '"]', { state: 'attached', timeout: 40000 });
    await rp.evaluate((k) => document.querySelector('details[data-k="' + k + '"] summary.order-summary').click(), O);
    await rp.waitForFunction(() => { const p = document.querySelector('#ocPop:not([hidden])'); return p && /Bungkusan kecil/.test(p.textContent) && /0134567890/.test(p.textContent); }, null, { timeout: 20000 });
    ok(/RM80\.00/.test(await rp.textContent('#ocPop')), 'nilai');
    await wait(500); if (SHOTS) await rp.screenshot({ path: SHOTS + '/hb-rider.png' });
    await c.close();
  });
  await T('PENGIRIM (jejak): kod dinyatakan untuk penerima; "Kongsi jejak" buka WhatsApp terus ke penerima bersama kod serahan', async () => {
    const c = await ctx(), cp = await c.newPage(); cp.on('pageerror', (e) => errs.push('track ' + e.message));
    await cp.goto('http://127.0.0.1:8088/customer-track.html?id=' + O); await cp.waitForFunction(() => window.RKB && RKB.auth && RKB.auth.currentUser, null, { timeout: 30000 });
    await cp.evaluate(() => RKB.auth.signInWithEmailAndPassword('penjual.hb@example.test', 'Rahsia123!'));
    await cp.reload(); await cp.waitForSelector('#kodBx:not(.hide)', { timeout: 40000 });
    const t = await cp.textContent('#kodBx'), kod = (/(\d{4})/.exec(t) || [])[1]; ok(kod && /penerima/.test(t), t);
    await cp.evaluate(() => document.getElementById('shr').click());
    const a = await cp.waitForSelector('a.mrtj-p', { timeout: 20000 }); const href = await a.getAttribute('href'), dec = decodeURIComponent(href);
    ok(href.startsWith('https://wa.me/60134567890?text=') && dec.includes(kod) && /Siti Aminah/.test(dec) && /jejak\.html\?t=/.test(dec), href.slice(0, 300));
    ok(/WhatsApp penerima/.test(await a.textContent()), 'label');
    await wait(500); if (SHOTS) await cp.screenshot({ path: SHOTS + '/hb-kongsi.png' });
    await c.close();
  });
  await T('Tiada ralat JavaScript', async () => ok(!errs.length, errs.join(' ; ')));
  for (const k of ['hantarBarang', 'cegahTuntutan']) await dbPut('settings/features/' + k, null);
  await br.close();
  for (const r of R) console.log(r.join(' | '));
  const f = R.filter((r) => r[0] === 'FAIL').length;
  console.log(`\nJUMLAH HANTAR BARANG UI: ${R.filter((r) => r[0] === 'PASS').length}/${R.filter((r) => r[0] !== 'NOTA').length} PASS`);
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
