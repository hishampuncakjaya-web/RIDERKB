/* Ujian pelayar CHAT SOKONGAN — emulator Auth+RTDB+Functions, projek demo-myriderku (TIADA produksi).
   Rider tekan "Hubungi Pasukan Sokongan MYRIDERKU" → hantar mesej → Admin nampak di Chat Sokongan → balas → Rider nampak lencana & balasan;
   Admin mulakan chat dengan Vendor dari kad Admin; Customer boleh chat dari laman Kedai.
   Jalankan: firebase emulators:exec --only auth,database,functions --project demo-myriderku "node functions/tests/support-ui.emulator.js" */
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
    await c.addInitScript(() => { try { Object.defineProperty(window, 'MRKSound', { configurable: true, get: () => undefined, set(v) { const o = v.play; v.play = function (i) { (window.__snd = window.__snd || []).push(i || {}); return o.apply(this, arguments); }; Object.defineProperty(window, 'MRKSound', { value: v, writable: true, configurable: true }); } }); } catch (e) {} });   // perhati bunyi (mrk-sound.js)
    await c.route('https://www.gstatic.com/firebasejs/**', (r) => { const f = FB + r.request().url().split('/').pop(); fs.existsSync(f) ? r.fulfill({ path: f, contentType: 'text/javascript' }) : r.fulfill({ status: 404, body: '' }); });
    await c.route('https://cdnjs.cloudflare.com/ajax/libs/leaflet/**', (r) => { const f = LF + '/' + r.request().url().split('/').pop().replace('.min.', '.'); LF && fs.existsSync(f) ? r.fulfill({ path: f, contentType: f.endsWith('.css') ? 'text/css' : 'text/javascript' }) : r.abort(); });
    await c.route('**/firebase-config.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(ROOT + '/firebase-config.js', 'utf8') + (pub ? pubPatch : cfgPatch) }));
    await c.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => /^https:\/\/(www\.gstatic\.com\/firebasejs|cdnjs\.cloudflare\.com\/ajax\/libs\/leaflet)\//.test(r.request().url()) ? r.fallback() : r.abort());
    return c;
  }
  const ADMIN_EMAIL = fs.readFileSync(ROOT + '/functions/index.js', 'utf8').match(/ADMIN_EMAIL = "([^"]+)"/)[1];
  const OLD = Date.now() - 30 * 864e5;
  const cUid = await mkUser('pelanggan.sup@example.test', 'Rahsia123!');
  const rUid = await mkUser('rider.sup@example.test', 'Rahsia123!');
  const vUid = await mkUser('vendor.sup@example.test', 'Rahsia123!');
  await mkUser(ADMIN_EMAIL, 'AdminRahsia1!');
  await dbPut('customers/' + cUid, { name: 'Pelanggan Sup', phone: '+60122222222', createdAt: OLD });
  await dbPut('riders/' + rUid, { approved: true, name: 'Rider Sup', phone: '+60133333333', plate: 'ABC123', createdAt: OLD, wallet: 50 });
  await dbPut('vendors/' + vUid, { approved: true, shop: 'Kedai Sup', name: 'Pemilik', createdAt: OLD, wallet: 5 });
  await dbPut('vshops/' + vUid, { name: 'Kedai Sup', cat: 'Makanan & Minuman', open: true, lat: 6.12, lng: 102.23 });
  const rider = async (c) => { const p = await c.newPage(); p.on('pageerror', (e) => errs.push('rider :: ' + e.message)); await p.addInitScript(() => { try { Object.defineProperty(navigator, 'standalone', { get: () => true }); } catch (e) {} });
    await p.goto('http://127.0.0.1:8088/rider.html'); await p.evaluate(() => firebase.app('rider').auth().signInWithEmailAndPassword('rider.sup@example.test', 'Rahsia123!'));
    await p.waitForFunction(() => document.querySelectorAll('#proGrid .mrp-t').length >= 1, null, { timeout: 40000 }); return p; };

  const ca = await ctx(false), pa = await ca.newPage(); pa.on('pageerror', (e) => { if (!/^Transition was /.test(e.message)) errs.push('admin :: ' + e.message); /* peralihan halaman dibatalkan oleh pelayar, bukan ralat app */ }); pa.on('dialog', (d) => d.accept());
  const cr = await ctx(false); let pr;
  await T('Rider: kad "Hubungi Pasukan Sokongan MYRIDERKU" muncul dalam app → buka chat → hantar mesej (butang pantas)', async () => {
    pr = await rider(cr); await pr.waitForSelector('#mrkSokongan', { timeout: 30000 });
    ok(/Hubungi Pasukan Sokongan MYRIDERKU/.test(await pr.textContent('#mrkSokongan')), 'kad');
    await pr.click('#mrkSokongan'); await pr.waitForSelector('#mrs.on', { timeout: 10000 });
    await pr.waitForFunction(() => /Salam/.test(document.querySelector('#mrs .ls').textContent), null, { timeout: 15000 });
    await pr.click('#mrs .qr button >> nth=1'); ok(/wallet/i.test(await pr.inputValue('#mrs textarea')), 'butang pantas');
    await pr.fill('#mrs textarea', 'Wallet saya belum dikemas kini selepas order semalam'); await pr.click('#mrs .sd');
    await pr.waitForFunction(() => /belum dikemas kini/.test(document.querySelector('#mrs .ls').textContent), null, { timeout: 15000 });
    if (SHOTS) await pr.screenshot({ path: SHOTS + '/sokongan-rider-chat.png' });
    await pr.click('#mrs .x');
  });
  await T('Admin: Chat Sokongan — peti masuk tunjuk Rider (huruf besar) dengan lencana belum dibaca; buka & balas', async () => {
    await pa.goto('http://127.0.0.1:8088/admin-sokongan.html'); await pa.evaluate((e) => firebase.app('admin').auth().signInWithEmailAndPassword(e, 'AdminRahsia1!'), ADMIN_EMAIL);
    await pa.waitForFunction(() => /RIDER SUP/i.test(document.getElementById('rows').textContent) && document.querySelector('#rows .un'), null, { timeout: 30000 });
    await pa.click('#rows .row'); await pa.waitForFunction(() => /belum dikemas kini/.test(document.getElementById('ls').textContent) && /RIDER SUP/.test(document.getElementById('tName').textContent), null, { timeout: 15000 });
    ok(/tel:/.test(await pa.getAttribute('#tCall', 'href')), 'butang panggil');
    await pa.click('#qk button >> nth=0'); await pa.click('#sd');
    await pa.waitForFunction(() => /sedang semak/.test(document.getElementById('ls').textContent) && /Dihantar/.test(document.getElementById('er').textContent), null, { timeout: 15000 });
    if (SHOTS) await pa.screenshot({ path: SHOTS + '/sokongan-admin.png', fullPage: true });
  });
  await T('Rider: lencana + BUNYI "Mesej Admin" bila ada balasan baharu (muat semula) → buka → balasan Admin dipapar, lencana hilang', async () => {
    await pr.reload(); await pr.waitForSelector('#mrkSokongan i b', { state: 'visible', timeout: 40000 });
    ok((await pr.textContent('#mrkSokongan i b')) === '1' && /balasan baharu/.test(await pr.textContent('#mrkSokongan small')), 'lencana');
    await pr.waitForFunction(() => (window.__snd || []).some((i) => i.kind === 'msg' && /MYRIDERKU|Pasukan/.test(i.title || '')), null, { timeout: 10000 }).catch(() => { throw new Error('bunyi Mesej Admin tidak dimainkan'); });
    if (SHOTS) { await pr.$eval('#mrkSokongan', (e) => e.scrollIntoView({ block: 'center' })); await pr.screenshot({ path: SHOTS + '/sokongan-rider-kad.png' }); }
    await pr.click('#mrkSokongan'); await pr.waitForFunction(() => /Pasukan Sokongan MYRIDERKU/.test(document.querySelector('#mrs .ls').textContent) && /sedang semak/.test(document.querySelector('#mrs .ls').textContent), null, { timeout: 15000 });
    await pr.waitForFunction(() => getComputedStyle(document.querySelector('#mrkSokongan i b')).display === 'none', null, { timeout: 10000 });
  });
  await T('Pautan notifikasi ?sokongan=1 membuka chat terus', async () => {
    const p = await cr.newPage(); p.on('pageerror', (e) => errs.push('rider2 :: ' + e.message)); await p.addInitScript(() => { try { Object.defineProperty(navigator, 'standalone', { get: () => true }); } catch (e) {} });
    await p.goto('http://127.0.0.1:8088/rider.html?sokongan=1'); await p.waitForSelector('#mrs.on', { timeout: 40000 }); await p.close();
  });
  await T('Admin: butang "💬 Chat app" pada kad Vendor → mulakan chat → Vendor nampak mesej dalam app', async () => {
    await pa.goto('http://127.0.0.1:8088/admin.html?tab=vendor'); await pa.waitForSelector('#vendors a.mk-ct.ch', { timeout: 40000 });
    const href = await pa.getAttribute('#vendors a.mk-ct.ch', 'href'); ok(href.includes('role=vendor') && href.includes(vUid), href);
    await pa.click('#vendors a.mk-ct.ch'); await pa.waitForSelector('#ls', { state: 'attached', timeout: 30000 }); await pa.waitForFunction(() => /Belum ada mesej/.test(document.getElementById('ls').textContent) && !document.getElementById('ta').disabled, null, { timeout: 30000 });
    await pa.fill('#ta', 'Salam, kedai anda kini aktif. Selamat berniaga!'); await pa.click('#sd');
    await pa.waitForFunction(() => /Selamat berniaga/.test(document.getElementById('ls').textContent), null, { timeout: 15000 });
    const cv = await ctx(false), pv = await cv.newPage(); pv.on('pageerror', (e) => errs.push('vendor :: ' + e.message)); await pv.addInitScript(() => { try { Object.defineProperty(navigator, 'standalone', { get: () => true }); } catch (e) {} });
    await pv.goto('http://127.0.0.1:8088/vendor.html'); await pv.evaluate(() => firebase.app('vendor').auth().signInWithEmailAndPassword('vendor.sup@example.test', 'Rahsia123!'));
    await pv.waitForSelector('#mrkSokongan i b', { state: 'visible', timeout: 40000 }); await pv.click('#mrkSokongan');
    await pv.waitForFunction(() => /Selamat berniaga/.test(document.querySelector('#mrs .ls').textContent), null, { timeout: 15000 });
    ok(!/belum dikemas kini/.test(await pv.textContent('#mrs .ls')), 'vendor nampak mesej Rider');
    await cv.close();
  });
  await T('Customer: chat Admin dari laman Kedai (selepas log masuk)', async () => {
    const cc = await ctx(false), pc = await cc.newPage(); pc.on('pageerror', (e) => errs.push('shop :: ' + e.message));
    await pc.goto('http://127.0.0.1:8088/customer-shop.html'); await pc.waitForFunction(() => window.RKB && RKB.auth, null, { timeout: 30000 });
    await pc.evaluate(() => RKB.auth.signInWithEmailAndPassword('pelanggan.sup@example.test', 'Rahsia123!')); await pc.reload();
    await pc.waitForSelector('#mrkSokongan', { timeout: 30000 }); await pc.click('#mrkSokongan');
    await pc.fill('#mrs textarea', 'Pesanan saya lambat sampai'); await pc.click('#mrs .sd');
    await pc.waitForFunction(() => /lambat sampai/.test(document.querySelector('#mrs .ls').textContent), null, { timeout: 15000 });
    if (SHOTS) await pc.screenshot({ path: SHOTS + '/sokongan-customer.png' });
    await cc.close();
    await pa.goto('http://127.0.0.1:8088/admin-sokongan.html'); await pa.waitForFunction(() => /PELANGGAN SUP/.test(document.getElementById('rows').textContent), null, { timeout: 30000 });
    await pa.click('#tabs [data-f="un"]'); const t = await pa.textContent('#rows'); ok(/PELANGGAN SUP/.test(t) && !/RIDER SUP/.test(t), 'tapis belum dibaca: ' + t);
  });
  await T('Wang tidak disentuh: wallet Rider & Vendor kekal', async () => ok((await dbGet('riders/' + rUid + '/wallet')) === 50 && (await dbGet('vendors/' + vUid + '/wallet')) === 5, 'wallet berubah'));
  await T('Tiada ralat JavaScript', async () => ok(errs.length === 0, errs.join(' | ')));
  await br.close();
  for (const r of R) console.log(r[0] + ' | ' + r[1] + (r[2] ? ' || ' + r[2] : ''));
  console.log('JUMLAH SOKONGAN UI: ' + R.filter((r) => r[0] === 'PASS').length + '/' + R.length + ' PASS');
  process.exit(R.some((r) => r[0] === 'FAIL') ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
