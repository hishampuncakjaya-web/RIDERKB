/* Ujian pelayar HEBAHAN ADMIN — emulator Auth+RTDB+Functions, projek demo-myriderku (TIADA produksi).
   Admin hantar dari konsol → Rider & Customer nampak kad di app → tekan Faham → hilang; Vendor tidak nampak hebahan Rider.
   Jalankan: firebase emulators:exec --only auth,database,functions --project demo-myriderku "node functions/tests/hebahan-ui.emulator.js" */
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
    await c.addInitScript(() => { try { Object.defineProperty(window, 'MRKSound', { configurable: true, get: () => undefined, set(v) { const o = v.play; v.play = function (i) { (window.__snd = window.__snd || []).push(i || {}); return o.apply(this, arguments); }; Object.defineProperty(window, 'MRKSound', { value: v, writable: true, configurable: true }); } }); } catch (e) {} });   // perhati bunyi (mrk-sound.js)
    await c.route('https://www.gstatic.com/firebasejs/**', (r) => { const f = FB + r.request().url().split('/').pop(); fs.existsSync(f) ? r.fulfill({ path: f, contentType: 'text/javascript' }) : r.fulfill({ status: 404, body: '' }); });
    await c.route('https://cdnjs.cloudflare.com/ajax/libs/leaflet/**', (r) => { const f = LF + '/' + r.request().url().split('/').pop().replace('.min.', '.'); LF && fs.existsSync(f) ? r.fulfill({ path: f, contentType: f.endsWith('.css') ? 'text/css' : 'text/javascript' }) : r.abort(); });
    await c.route('**/firebase-config.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(ROOT + '/firebase-config.js', 'utf8') + (pub ? pubPatch : cfgPatch) }));
    await c.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => /^https:\/\/(www\.gstatic\.com\/firebasejs|cdnjs\.cloudflare\.com\/ajax\/libs\/leaflet)\//.test(r.request().url()) ? r.fallback() : r.abort());
    return c;
  }
  const ADMIN_EMAIL = fs.readFileSync(ROOT + '/functions/index.js', 'utf8').match(/ADMIN_EMAIL = "([^"]+)"/)[1];
  const OLD = Date.now() - 30 * 864e5;
  const cUid = await mkUser('pelanggan.heb@example.test', 'Rahsia123!');
  const rUid = await mkUser('rider.heb@example.test', 'Rahsia123!');
  const vUid = await mkUser('vendor.heb@example.test', 'Rahsia123!');
  await mkUser(ADMIN_EMAIL, 'AdminRahsia1!');
  await dbPut('customers/' + cUid, { name: 'Pelanggan Heb', phone: '+60122222222', createdAt: OLD });
  await dbPut('riders/' + rUid, { approved: true, name: 'Rider Heb', phone: '+60133333333', plate: 'ABC123', createdAt: OLD, wallet: 50 });
  await dbPut('vendors/' + vUid, { approved: true, shop: 'Kedai Heb', name: 'Pemilik', createdAt: OLD, wallet: 5 });
  await dbPut('vshops/' + vUid, { name: 'Kedai Heb', cat: 'Makanan & Minuman', open: true, lat: 6.12, lng: 102.23 });
  const rider = async (c) => { const p = await c.newPage(); p.on('pageerror', (e) => errs.push('rider :: ' + e.message)); await p.addInitScript(() => { try { Object.defineProperty(navigator, 'standalone', { get: () => true }); } catch (e) {} });
    await p.goto('http://127.0.0.1:8088/rider.html'); await p.evaluate(() => firebase.app('rider').auth().signInWithEmailAndPassword('rider.heb@example.test', 'Rahsia123!'));
    await p.waitForFunction(() => document.querySelectorAll('#proGrid .mrp-t').length >= 1, null, { timeout: 40000 }); return p; };

  const ca = await ctx(false), pa = await ca.newPage(); pa.on('pageerror', (e) => errs.push('admin :: ' + e.message)); pa.on('dialog', (d) => d.accept());
  await T('Admin: konsol Hebahan — kiraan penerima sebenar, pratonton, hantar kepada Rider + Customer (Semua)', async () => {
    await pa.goto('http://127.0.0.1:8088/admin-hebahan.html'); await pa.evaluate((e) => firebase.app('admin').auth().signInWithEmailAndPassword(e, 'AdminRahsia1!'), ADMIN_EMAIL);
    await pa.waitForFunction(() => /Rider \(1\)/.test(document.getElementById('aud').textContent) && /Semua \(3\)/.test(document.getElementById('aud').textContent), null, { timeout: 30000 });
    await pa.fill('#hT', 'Cuti Umum Isnin'); await pa.fill('#hB', 'Operasi berjalan seperti biasa.\nTerima kasih semua.');
    ok((await pa.textContent('#pvT')) === 'Cuti Umum Isnin', 'pratonton');
    await pa.click('#aud [data-a="rider"]'); await pa.selectOption('#hU', 'rider.html'); await pa.click('#send');
    await pa.waitForFunction(() => /Dihantar kepada 1 akaun/.test(document.getElementById('msg').textContent), null, { timeout: 20000 });
    await pa.fill('#hT', 'Notis untuk pelanggan'); await pa.fill('#hB', 'Promosi hujung minggu di laman Kedai.'); await pa.click('#aud [data-a="customer"]'); await pa.selectOption('#hU', 'customer-shop.html'); await pa.click('#send');
    await pa.waitForFunction(() => /Dihantar kepada 1 akaun/.test(document.getElementById('msg').textContent) && /Notis untuk pelanggan/.test(document.getElementById('hist').textContent), null, { timeout: 20000 });
    if (SHOTS) await pa.screenshot({ path: SHOTS + '/hebahan-admin.png', fullPage: true });
  });

  const cr = await ctx(false); let pr;
  await T('Rider: kad Hebahan muncul di atas menu (dengan bunyi "Mesej & hebahan MYRIDERKU") dengan butang Buka & Faham', async () => {
    pr = await rider(cr); await pr.waitForSelector('#mrkHebahan .mhb-c', { timeout: 30000 });
    const t = await pr.textContent('#mrkHebahan'); ok(/Cuti Umum Isnin/.test(t) && /seperti biasa/.test(t) && !/pelanggan/.test(t), t);
    await pr.waitForFunction(() => (window.__snd || []).some((i) => i.kind === 'msg' && /Hebahan/.test(i.title || '')), null, { timeout: 10000 }).catch(() => { throw new Error('bunyi Hebahan tidak dimainkan'); });
    ok((await pr.getAttribute('#mrkHebahan a.go', 'href')) === 'rider.html', 'pautan');
    if (SHOTS) { await pr.$eval('#mrkHebahan', (e) => e.scrollIntoView({ block: 'center' })); await pr.screenshot({ path: SHOTS + '/hebahan-rider.png' }); }
  });
  await T('Rider: tekan Faham → hilang, dan tidak muncul lagi selepas muat semula', async () => {
    await pr.click('#mrkHebahan [data-hok]'); await pr.waitForFunction(() => !document.querySelector('#mrkHebahan .mhb-c'), null, { timeout: 10000 });
    let n = null; for (let i = 0; i < 20 && !n; i++) { await pr.waitForTimeout(400); n = await dbGet('hebahan/seen/' + rUid); } ok(n, 'tidak direkod');
    await pr.reload(); await pr.waitForFunction(() => document.querySelectorAll('#proGrid .mrp-t').length >= 1, null, { timeout: 40000 }); await pr.waitForTimeout(3000);
    ok(!(await pr.$('#mrkHebahan .mhb-c')), 'muncul semula');
  });
  await T('Customer: kad Hebahan pelanggan di laman Kedai', async () => {
    const cc = await ctx(false), pc = await cc.newPage(); pc.on('pageerror', (e) => errs.push('shop :: ' + e.message));
    await pc.goto('http://127.0.0.1:8088/customer-shop.html'); await pc.waitForFunction(() => window.RKB && RKB.auth, null, { timeout: 30000 });
    await pc.evaluate(() => RKB.auth.signInWithEmailAndPassword('pelanggan.heb@example.test', 'Rahsia123!')); await pc.reload();
    await pc.waitForSelector('#mrkHebahan .mhb-c', { timeout: 30000 }); const t = await pc.textContent('#mrkHebahan');
    ok(/Notis untuk pelanggan/.test(t) && !/Cuti Umum/.test(t), t);
    if (SHOTS) await pc.screenshot({ path: SHOTS + '/hebahan-customer.png' });
    await cc.close();
  });
  await T('Vendor: tidak nampak hebahan Rider/Customer', async () => {
    const cv = await ctx(false), pv = await cv.newPage(); pv.on('pageerror', (e) => errs.push('vendor :: ' + e.message)); await pv.addInitScript(() => { try { Object.defineProperty(navigator, 'standalone', { get: () => true }); } catch (e) {} });
    await pv.goto('http://127.0.0.1:8088/vendor.html'); await pv.evaluate(() => firebase.app('vendor').auth().signInWithEmailAndPassword('vendor.heb@example.test', 'Rahsia123!'));
    await pv.waitForSelector('#proGrid', { timeout: 40000 }); await pv.waitForTimeout(4000); ok(!(await pv.$('#mrkHebahan .mhb-c')), 'vendor nampak hebahan bukan untuknya');
    await cv.close();
  });
  await T('Admin: sejarah tunjuk Dilihat & Ditutup sebenar; Tarik balik berfungsi', async () => {
    await pa.reload(); await pa.waitForFunction(() => /Cuti Umum Isnin/.test(document.getElementById('hist').textContent), null, { timeout: 30000 });
    const t = await pa.textContent('#hist'); ok(/Sasaran 1 · Dilihat 1 · Ditutup 1/.test(t), t);
    await pa.evaluate(() => { for (let e = document.querySelector('#hist'); e; e = e.parentElement) if (e.tagName === 'DETAILS') e.open = true; }); // senarai kini dalam laci
    await pa.locator('#hist [data-w]').first().click(); await pa.waitForFunction(() => /ditarik balik/.test(document.getElementById('hist').textContent), null, { timeout: 15000 });
  });
  await T('Wang tidak disentuh: wallet Rider & Vendor kekal', async () => ok((await dbGet('riders/' + rUid + '/wallet')) === 50 && (await dbGet('vendors/' + vUid + '/wallet')) === 5, 'wallet berubah'));
  await T('Tiada ralat JavaScript', async () => ok(errs.length === 0, errs.join(' | ')));
  await br.close();
  for (const r of R) console.log(r[0] + ' | ' + r[1] + (r[2] ? ' || ' + r[2] : ''));
  console.log('JUMLAH HEBAHAN UI: ' + R.filter((r) => r[0] === 'PASS').length + '/' + R.length + ' PASS');
  process.exit(R.some((r) => r[0] === 'FAIL') ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
