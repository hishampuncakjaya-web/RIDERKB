/* Ujian pelayar BUNYI NOTIFIKASI (mrk-sound.js) — emulator Auth+RTDB+Functions, projek demo-myriderku (TIADA produksi).
   Keputusan Pengasas: suara dibuang; pengguna pilih bunyi sendiri (bunyi telefon / Zedge / fail sendiri / terbina / getar).
   Jalankan: firebase emulators:exec --only auth,database,functions --project demo-myriderku "node functions/tests/sound-ui.emulator.js" */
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
    await c.addInitScript(() => {
      window.__speak = 0; window.__media = []; window.__osc = 0; window.__notes = [];
      try { speechSynthesis.speak = function () { window.__speak++; }; } catch (e) {}
      HTMLMediaElement.prototype.play = function () { window.__media.push(this.currentSrc || this.src || ''); return Promise.resolve(); };
      const A = window.AudioContext || window.webkitAudioContext; if (A) { const co = A.prototype.createOscillator; A.prototype.createOscillator = function () { window.__osc++; return co.apply(this, arguments); }; }
      const reg = { showNotification: (t, o) => { window.__notes.push([t, o]); return Promise.resolve(); } };
      try { if (navigator.serviceWorker) Object.defineProperty(navigator.serviceWorker, 'ready', { configurable: true, get: () => Promise.resolve(reg) }); else Object.defineProperty(navigator, 'serviceWorker', { configurable: true, get: () => ({ ready: Promise.resolve(reg), register: () => Promise.reject(new Error('ujian')), addEventListener() {}, getRegistration: () => Promise.resolve(undefined) }) }); } catch (e) {}
    });
    return c;
  }
  const spy = (p) => p.evaluate(() => { if (window.__spied) return; window.__spied = 1; window.__snd = []; const o = MRKSound.play; MRKSound.play = function (i) { window.__snd.push(i || {}); return o.apply(this, arguments); }; });
  const OLD = Date.now() - 30 * 864e5;
  const cUid = await mkUser('pelanggan.bunyi@example.test', 'Rahsia123!');
  const vUid = await mkUser('vendor.bunyi@example.test', 'Rahsia123!');
  const rUid = await mkUser('rider.bunyi@example.test', 'Rahsia123!');
  await dbPut('customers/' + cUid, { name: 'Pelanggan Bunyi', phone: '+60122222223', createdAt: OLD });
  await dbPut('vendors/' + vUid, { approved: true, shop: 'Kedai Bunyi', name: 'Pemilik', createdAt: OLD, wallet: 5 });
  await dbPut('vshops/' + vUid, { name: 'Kedai Bunyi', cat: 'Makanan & Minuman', open: true, approved: true, lat: 6.12, lng: 102.23 });
  await dbPut('riders/' + rUid, { approved: true, name: 'Rider Bunyi', wallet: 100, walletReserved: 0, createdAt: OLD });
  const vo = (ref) => ({ ref, createdAt: Date.now(), status: 'baru', customerUid: cUid, name: 'pelanggan bunyi', pay: 'cash', delivery: false, total: 5, sub: 5, items: { i0: { n: 'Kopi', q: 1, p: 5 } }, notes: '[AMBIL SENDIRI]' });

  await T('Tiada suara: tiada fail .wav dirujuk & tiada speechSynthesis dalam app yang dihidangkan', async () => {
    const bad = [];
    for (const f of fs.readdirSync(ROOT)) { if (!/\.(html|js)$/.test(f)) continue; const s = fs.readFileSync(path.join(ROOT, f), 'utf8'); if (/aisyah\.wav|\.wav['"]/.test(s)) bad.push(f + ' (wav)'); if (/speechSynthesis\.speak|SpeechSynthesisUtterance/.test(s)) bad.push(f + ' (suara)'); }
    ok(!bad.length, bad.join(', '));
  });

  const cv = await ctx(false);
  /* Chromium headless sentiasa melaporkan kebenaran notifikasi "denied"; simulasi telefon yang sudah membenarkan notifikasi. */
  await cv.addInitScript(() => { try { Object.defineProperty(Notification, 'permission', { get: () => 'granted' }); } catch (e) {} });
  const pv = await cv.newPage(); pv.on('pageerror', (e) => errs.push('vendor :: ' + e.message)); pv.on('dialog', (d) => d.dismiss());
  await T('VENDOR: pesanan baharu → bunyi pilihan (lalai Loceng MYRIDERKU, Web Audio), TIADA suara / fail wav', async () => {
    await pv.goto('http://127.0.0.1:8088/vendor.html'); await pv.evaluate(() => firebase.app('vendor').auth().signInWithEmailAndPassword('vendor.bunyi@example.test', 'Rahsia123!'));
    await pv.waitForFunction(() => !document.getElementById('app').classList.contains('hide') && window.MRKSound, null, { timeout: 40000 }).catch(async (e) => { throw new Error('tidak dimuat: ' + await pv.evaluate(() => document.body.innerText.slice(0, 200).replace(/\n/g, ' / ') + ' | app=' + (document.getElementById('app') || {}).className + ' | snd=' + !!window.MRKSound)); }); await pv.waitForTimeout(2500); await spy(pv);
    await pv.click('body'); await dbPut('vorders/' + vUid + '/mkSND01', vo('KDI-S01'));
    await pv.waitForFunction(() => window.__snd.some((i) => /Pesanan baharu/.test(i.title || '')), null, { timeout: 20000 });
    await pv.waitForTimeout(500);
    const st = await pv.evaluate(() => ({ k: MRKSound.get(), osc: window.__osc, media: window.__media, speak: window.__speak }));
    ok(st.k === 'loceng' && st.osc > 0 && !st.media.length && st.speak === 0, JSON.stringify(st));
  });
  await T('VENDOR: Tetapan › "Bunyi notifikasi" → 6 pilihan + panduan tukar bunyi telefon / Zedge; pilihan disimpan', async () => {
    await pv.evaluate(() => { const a = document.getElementById('mrkAlert'); if (a && !a.classList.contains('hide')) a.querySelector('[data-k="c"]').click(); });
    await pv.evaluate(() => document.getElementById('sndB').click());
    await pv.waitForSelector('#mrkSnd .mo', { timeout: 5000 });
    const t = await pv.textContent('#mrkSnd');
    ok((await pv.$$eval('#mrkSnd .mo', (e) => e.length)) === 6 && /Zedge/.test(t) && /Tetapan/.test(t) && /Bunyi notifikasi telefon/.test(t) && /Fail bunyi saya/.test(t) && /Getar sahaja/.test(t), t);
    ok(await pv.$eval('#mrkSnd .mo.on', (e) => e.dataset.k) === 'loceng', 'lalai loceng');
    await pv.click('#mrkSnd .mo[data-k="ding"]');
    ok(await pv.evaluate(() => JSON.parse(localStorage.getItem('mrkSound')).k === 'ding' && MRKSound.get() === 'ding'), 'disimpan ding');
    if (SHOTS) await pv.screenshot({ path: SHOTS + '/bunyi-tetapan.png' });
  });
  await T('VENDOR: "Fail bunyi saya" → pilih fail dari telefon (cth. nada Zedge), disimpan dalam telefon & dimainkan', async () => {
    const wav = Buffer.alloc(44 + 800); wav.write('RIFF', 0); wav.writeUInt32LE(36 + 800, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(8000, 24); wav.writeUInt32LE(8000, 28); wav.writeUInt16LE(1, 32); wav.writeUInt16LE(8, 34); wav.write('data', 36); wav.writeUInt32LE(800, 40);
    const [fc] = await Promise.all([pv.waitForEvent('filechooser', { timeout: 5000 }), pv.click('#mrkSnd .mo[data-k="fail"]')]);
    await fc.setFiles({ name: 'nada-zedge.wav', mimeType: 'audio/wav', buffer: wav });
    await pv.waitForFunction(() => /nada-zedge\.wav/.test(document.getElementById('mrkSnd').textContent), null, { timeout: 5000 });
    ok(await pv.evaluate(() => MRKSound.get() === 'fail'), 'mod fail');
    await pv.evaluate(() => { window.__media = []; MRKSound.test(); }); await pv.waitForTimeout(600);
    const m = await pv.evaluate(() => window.__media); ok(m.length && /^blob:/.test(m[0]), JSON.stringify(m));
    ok(!(await dbGet('vendors/' + vUid + '/sound')) && !JSON.stringify(await dbGet('vendors/' + vUid)).includes('nada-zedge'), 'tiada dimuat naik ke Firebase');
  });
  await T('VENDOR: "Bunyi notifikasi telefon" → pesanan baharu dipapar sebagai notifikasi sistem (telefon mainkan nada pilihan sendiri)', async () => {
    await pv.click('#mrkSnd .mo[data-k="telefon"]'); await pv.click('#mrkSnd [data-x="close"]');
    await pv.evaluate(() => { window.__notes = []; window.__osc = 0; }); await pv.waitForTimeout(1300);
    await dbPut('vorders/' + vUid + '/mkSND02', vo('KDI-S02'));
    await pv.waitForFunction(() => window.__notes.some((n) => /Pesanan baharu/.test(n[0])), null, { timeout: 20000 }).catch(async () => { throw new Error('diag ' + await pv.evaluate(() => JSON.stringify({ p: Notification.permission, k: MRKSound.get(), notes: window.__notes, snd: window.__snd.slice(-3), sw: !!navigator.serviceWorker }))); });
    const n = await pv.evaluate(() => window.__notes.find((x) => /Pesanan baharu/.test(x[0]))[1]); ok(n.silent === false && n.renotify === true, JSON.stringify(n));
  });

  const O = 'ORDSND0001';
  await dbPut('orders/' + O, { ref: 'RKB-SND1', createdAt: Date.now() - 60000, status: 'baru', customerUid: cUid, service: 'Ambil & Hantar', vehicle: 'Motor',
    pick: { lat: 6.1254, lng: 102.2381, addr: 'Lot 1' }, drop: { lat: 6.13, lng: 102.243, addr: 'No 2' }, km: 1.2, fare: 5, price: 5, pay: 'cash', notes: '-' });
  await dbPut('orderContacts/' + O, { customerUid: cUid, phone: '60122222223', recv: '' });
  const cc = await ctx(false), pc = await cc.newPage(); pc.on('pageerror', (e) => errs.push('customer :: ' + e.message));
  await T('CUSTOMER: Rider terima pesanan → pop up + bunyi pilihan pelanggan (bukan suara)', async () => {
    await pc.goto('http://127.0.0.1:8088/customer-track.html?id=' + O); await pc.waitForFunction(() => window.RKB && RKB.auth && RKB.auth.currentUser, null, { timeout: 30000 });
    await pc.evaluate(() => RKB.auth.signInWithEmailAndPassword('pelanggan.bunyi@example.test', 'Rahsia123!'));
    await pc.reload(); await pc.waitForFunction(() => /RKB-SND1/.test((document.getElementById('ref') || {}).textContent || '') && window.MRKSound, null, { timeout: 45000 }); await spy(pc);
    await fetch(dbUrl('orders/' + O), { method: 'PATCH', body: JSON.stringify({ status: 'diterima', riderUid: 'Rx', riderName: 'ahmad rider', riderPlate: 'DAA1' }) });
    await pc.waitForFunction(() => window.__snd.some((i) => /AHMAD RIDER/.test((i.title || '') + (i.body || ''))), null, { timeout: 20000 });
    ok(await pc.evaluate(() => window.__speak === 0 && window.__osc > 0), 'loceng dimainkan');
  });
  await T('CUSTOMER: menu utama ada "Bunyi Notifikasi" yang membuka tetapan', async () => {
    await pc.goto('http://127.0.0.1:8088/customer.html'); await pc.waitForFunction(() => document.querySelectorAll('#proGrid .mrp-t').length === 9, null, { timeout: 30000 });
    await pc.locator('#proGrid .mrp-t', { hasText: 'Bunyi Notifikasi' }).click(); await pc.waitForSelector('#mrkSnd .mo', { timeout: 5000 });
  });

  const cr = await ctx(false); await cr.addInitScript(() => { try { Object.defineProperty(navigator, 'standalone', { get: () => true }); } catch (e) {} });
  const pr = await cr.newPage(); pr.on('pageerror', (e) => errs.push('rider :: ' + e.message));
  await T('RIDER: "Bunyi notifikasi" (menu & butang) membuka tetapan; Rider OS tiada lagi pilihan "Suara Robot"', async () => {
    await pr.goto('http://127.0.0.1:8088/rider.html'); await pr.evaluate(() => firebase.app('rider').auth().signInWithEmailAndPassword('rider.bunyi@example.test', 'Rahsia123!'));
    await pr.waitForFunction(() => document.querySelectorAll('#proGrid .mrp-t').length === 9 && !document.getElementById('app').classList.contains('hide'), null, { timeout: 40000 }).catch(async (e) => { throw new Error('tidak dimuat: ' + await pr.evaluate(() => document.body.innerText.slice(0, 200).replace(/\n/g, ' / ') + ' | app=' + (document.getElementById('app') || {}).className + ' | grid=' + document.querySelectorAll('#proGrid .mrp-t').length + ' | snd=' + !!window.MRKSound)); });
    await pr.locator('#proGrid .mrp-t', { hasText: 'Bunyi Notifikasi' }).click(); await pr.waitForSelector('#mrkSnd .mo', { timeout: 5000 });
    await pr.click('#mrkSnd [data-x="close"]'); await pr.evaluate(() => document.getElementById('tstSnd').click()); await pr.waitForSelector('#mrkSnd .mo', { timeout: 5000 });
    const os = fs.readFileSync(ROOT + '/rider-os.js', 'utf8'); ok(!/Suara Robot|speechSynthesis/.test(os) && /MRKSound\.open\(\)/.test(os), 'rider-os');
  });
  await T('Tiada ralat JavaScript di semua halaman', async () => { ok(!errs.length, errs.join(' | ')); });

  await br.close();
  for (const r of R) console.log(r[0], r[1], r[2] ? '\n   → ' + r[2] : '');
  const pass = R.filter((r) => r[0] === 'PASS').length;
  console.log(`JUMLAH BUNYI UI: ${pass}/${R.length} PASS`);
  process.exit(pass === R.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
