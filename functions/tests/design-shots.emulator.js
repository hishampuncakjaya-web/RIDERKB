/* Tangkapan skrin reka bentuk (emulator demo-myriderku sahaja, bukan ujian lulus/gagal). Output: $SHOTS/<PFX>-<app>.png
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
    await p.waitForFunction(() => document.querySelectorAll('#proGrid .mrp-t').length >= 8, null, { timeout: 40000 }); return p; };

  const PFX = process.env.PFX || 'd';
  const shot = async (name, url, login, waitFn) => { const c = await ctx(false), p = await c.newPage(); p.on('pageerror', (e) => errs.push(name + ' :: ' + e.message)); p.on('dialog', (d) => d.accept());
    await p.addInitScript(() => { try { Object.defineProperty(navigator, 'standalone', { get: () => true }); } catch (e) {} });
    await p.goto('http://127.0.0.1:8088/' + url); await p.evaluate(login);
    await p.waitForFunction(waitFn, null, { timeout: 40000 }).catch(() => errs.push(name + ' :: tunggu tamat'));
    await p.waitForTimeout(2500);
    if (process.env.DBG) console.log('DBG ' + name + ' ' + JSON.stringify(await p.evaluate(() => { const o = []; document.querySelectorAll('body *').forEach((e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e);
      if (c.position === 'fixed' && r.width > 0 && r.width < 120 && e.tagName === 'BUTTON') o.push('FIX ' + e.tagName + '#' + e.id + '.' + e.className + ' "' + e.textContent.trim().slice(0, 12) + '"');
      if (r.height > 50 && !e.innerText.trim() && !e.querySelector('img,svg,canvas,iframe,input,textarea') && c.display !== 'none' && r.width > 200 && !/leaflet|map/i.test(e.className + e.id)) o.push('GAP ' + e.tagName + '#' + e.id + '.' + String(e.className).slice(0, 40) + ' h=' + Math.round(r.height) + ' top=' + Math.round(r.top)); }); const H = [...document.querySelectorAll('body *')].find((e) => /Hubungi Pasukan Sokongan MYRIDERKU/.test(e.textContent) && e.getBoundingClientRect().height > 40 && e.getBoundingClientRect().height < 150); if (H) { let e = H; for (let i = 0; i < 6 && e; i++) { const c = getComputedStyle(e), pr = e.previousElementSibling; if (i === 1 && e.previousElementSibling) [...e.previousElementSibling.children].forEach((k) => { const r = k.getBoundingClientRect(), c = getComputedStyle(k); o.push('KID ' + k.tagName + '#' + k.id + '.' + String(k.className).slice(0, 30) + ' h=' + Math.round(r.height) + ' mt=' + c.marginTop + ' mb=' + c.marginBottom + ' d=' + c.display + ' txt=' + k.innerText.trim().slice(0, 20)); }); o.push('UP ' + e.tagName + '#' + e.id + '.' + String(e.className).slice(0, 30) + ' mt=' + c.marginTop + ' pt=' + c.paddingTop + ' prev=' + (pr ? pr.tagName + '#' + pr.id + '.' + String(pr.className).slice(0, 30) + ' h=' + Math.round(pr.getBoundingClientRect().height) + ' mb=' + getComputedStyle(pr).marginBottom + ' disp=' + getComputedStyle(pr).display : '-')); e = e.parentElement; } } return o.slice(0, 25); })));
    await p.screenshot({ path: SHOTS + '/' + PFX + '-' + name + '.png', fullPage: true }); await c.close(); };
  if (process.env.SET === '4') {
    await dbPut('vshops/' + vUid + '/menu', { m1: { name: 'Nasi Kerabu Ayam', price: 8.5, on: true }, m2: { name: 'Teh Tarik', price: 2.5, on: true } });
    const c = await ctx(false), p = await c.newPage(); p.on('pageerror', (e) => errs.push('p4 :: ' + e.message)); p.on('dialog', (d) => d.accept()); await p.addInitScript(() => { try { Object.defineProperty(navigator, 'standalone', { get: () => true }); } catch (e) {} });
    for (const [n, u] of [['shop', 'customer-shop.html'], ['kedai', 'customer-shop.html?kedai=' + vUid], ['track', 'customer-track.html'], ['jejak', 'jejak.html?t=x']]) {
      await p.goto('http://127.0.0.1:8088/' + u); await p.waitForTimeout(5000); await p.screenshot({ path: SHOTS + '/' + PFX + '-' + n + '.png', fullPage: false }); }
    console.log('RALAT:', JSON.stringify(errs.slice(0, 8))); console.log('SIAP'); await br.close(); process.exit(0);
  }
  if (process.env.SET === '5') {
    const c = await ctx(false), p = await c.newPage(); p.on('pageerror', (e) => errs.push('p5 :: ' + e.message)); p.on('dialog', (d) => d.accept()); await p.addInitScript(() => { try { Object.defineProperty(navigator, 'standalone', { get: () => true }); } catch (e) {} });
    await p.goto('http://127.0.0.1:8088/rider.html'); await p.evaluate(() => firebase.app('rider').auth().signInWithEmailAndPassword('rider.heb@example.test', 'Rahsia123!'));
    await p.waitForFunction(() => document.querySelectorAll('#proGrid .mrp-t').length >= 8, null, { timeout: 40000 });
    for (const [n, u] of [['pengesahan', 'pengesahan.html'], ['rewards', 'rewards.html?as=rider'], ['jemput', 'jemput.html'], ['dicari', 'kedai-dicari.html'], ['akaun', 'akaun.html'], ['shop', 'shop.html']]) { await p.goto('http://127.0.0.1:8088/' + u); await p.waitForTimeout(4000); await p.screenshot({ path: SHOTS + '/' + PFX + '-' + n + '.png', fullPage: false }); }
    await c.close();
    const lg = new Function('return firebase.app("admin").auth().signInWithEmailAndPassword(' + JSON.stringify(ADMIN_EMAIL) + ',"AdminRahsia1!")');
    await shot('hebahan', 'admin-hebahan.html', lg, () => true);
    console.log('RALAT:', JSON.stringify(errs.slice(0, 8))); console.log('SIAP'); await br.close(); process.exit(0);
  }
  if (process.env.SET === '3') {
    const c = await ctx(false), p = await c.newPage(); p.on('pageerror', (e) => errs.push('p3 :: ' + e.message)); p.on('dialog', (d) => d.accept()); await p.addInitScript(() => { try { Object.defineProperty(navigator, 'standalone', { get: () => true }); } catch (e) {} });
    await p.goto('http://127.0.0.1:8088/rider.html'); await p.evaluate(() => firebase.app('rider').auth().signInWithEmailAndPassword('rider.heb@example.test', 'Rahsia123!'));
    await p.waitForFunction(() => document.querySelectorAll('#proGrid .mrp-t').length >= 8, null, { timeout: 40000 });
    for (const n of ['pengeluaran', 'bank']) { await p.goto('http://127.0.0.1:8088/' + n + '.html?as=rider'); await p.waitForTimeout(4000); await p.screenshot({ path: SHOTS + '/' + PFX + '-' + n + '.png', fullPage: true }); }
    await p.goto('http://127.0.0.1:8088/akademi.html'); await p.waitForSelector('#sopQ input', { timeout: 40000 }).catch(() => errs.push('akademi :: tunggu')); await p.waitForTimeout(1500);
    await p.screenshot({ path: SHOTS + '/' + PFX + '-akademi.png', fullPage: true }); await c.close();
    const lg = new Function('return firebase.app("admin").auth().signInWithEmailAndPassword(' + JSON.stringify(ADMIN_EMAIL) + ',"AdminRahsia1!")');
    await shot('kewangan', 'admin-kewangan.html', lg, () => !document.getElementById('app') || !document.getElementById('app').classList.contains('hide'));
    await shot('admakademi', 'admin-akademi.html', lg, () => /Tiada calon|cubaan/.test((document.getElementById('list') || {}).textContent || ''));
    console.log('RALAT:', JSON.stringify(errs.slice(0, 8))); console.log('SIAP'); await br.close(); process.exit(0);
  }
  if (process.env.SET === '2') {
    const c = await ctx(false), p = await c.newPage(); p.on('pageerror', (e) => errs.push('p2 :: ' + e.message)); p.on('dialog', (d) => d.accept()); await p.addInitScript(() => { try { Object.defineProperty(navigator, 'standalone', { get: () => true }); } catch (e) {} });
    await p.goto('http://127.0.0.1:8088/rider.html'); await p.evaluate(() => firebase.app('rider').auth().signInWithEmailAndPassword('rider.heb@example.test', 'Rahsia123!'));
    await p.waitForFunction(() => document.querySelectorAll('#proGrid .mrp-t').length >= 8, null, { timeout: 40000 });
    for (const [n, u, w] of [['pembimbing', 'pembimbing.html?as=rider', () => /^MR/.test((document.getElementById('code') || {}).textContent || '')], ['liga', 'pembimbing.html?as=rider&tab=liga', () => /Kedudukan anda/.test(document.body.innerText)], ['komuniti', 'komuniti.html?as=rider', () => !document.getElementById('v-feed').classList.contains('hide')]]) {
      await p.goto('http://127.0.0.1:8088/' + u); await p.waitForFunction(w, null, { timeout: 40000 }).catch(() => errs.push(n + ' :: tunggu tamat')); await p.waitForTimeout(2000);
      if (n === 'komuniti') { await p.evaluate(async () => { const V = window.MYRIDERKU_V81; for (const [t, k] of [['Tip hari ini: semak alamat dengan pelanggan sebelum bertolak, jimat masa & minyak 👍', 'tips'], ['Terima kasih semua pelanggan Kota Bharu hari ini! Hujan pun tetap sampai 🙏', 'pengalaman']]) { try { await V.social('post', { as: 'rider', text: t, kind: k }); } catch (e) { (window.__e = window.__e || []).push(String(e && e.message)); } } });
        await p.reload(); await p.waitForFunction(() => document.querySelectorAll('.post').length > 0, null, { timeout: 30000 }).catch(() => errs.push('komuniti :: tiada siaran')); await p.waitForTimeout(1500); }
      await p.screenshot({ path: SHOTS + '/' + PFX + '-' + n + '.png', fullPage: true }); }
    await c.close();
    await shot('adminpro', 'admin-pro.html', new Function('return firebase.app("admin").auth().signInWithEmailAndPassword(' + JSON.stringify(ADMIN_EMAIL) + ',"AdminRahsia1!")'), () => /Dashboard/.test(document.body.innerText) && document.querySelectorAll('.kpi,[class*=kpi]').length > 0);
    console.log('RALAT:', JSON.stringify(errs.slice(0, 8))); console.log('SIAP'); await br.close(); process.exit(0);
  }
  await shot('rider', 'rider.html', () => firebase.app('rider').auth().signInWithEmailAndPassword('rider.heb@example.test', 'Rahsia123!'), () => document.querySelectorAll('#proGrid .mrp-t').length >= 8);
  await shot('vendor', 'vendor.html', () => firebase.app('vendor').auth().signInWithEmailAndPassword('vendor.heb@example.test', 'Rahsia123!'), () => document.querySelectorAll('#proGrid .mrp-t').length >= 6);
  await shot('customer', 'customer.html', () => 0, () => document.querySelectorAll('#proGrid .mrp-t').length >= 8);
  await shot('admin', 'admin.html', new Function('return firebase.app("admin").auth().signInWithEmailAndPassword(' + JSON.stringify(ADMIN_EMAIL) + ',"AdminRahsia1!")'), () => /Order hari ini/.test(document.body.innerText));
  console.log('RALAT:', JSON.stringify(errs.slice(0, 8))); console.log('SIAP');
  await br.close(); process.exit(0);
})();
