/* Ujian pelayar ENJIN PERTUMBUHAN P0 — emulator Auth+RTDB+Functions, projek demo-myriderku (TIADA produksi).
   Kedai Dicari (Customer), Jemput Peniaga (Rider), laman jemputan awam, semakan Pasukan Pengesahan, iklan Jejak, semua suis MATI.
   Jalankan: firebase emulators:exec --only auth,database,functions --project demo-myriderku "node functions/tests/grow-ui.emulator.js" */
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
  const ADMIN_EMAIL = fs.readFileSync(ROOT + '/functions/index.js', 'utf8').match(/ADMIN_EMAIL = "([^"]+)"/)[1];
  const OLD = Date.now() - 30 * 864e5, now = Date.now();
  const setFlag = (k, on) => dbPut('settings/features/' + k, { on, by: 'ujian', at: now });
  const cUid = await mkUser('pelanggan.grow@example.test', 'Rahsia123!');
  const rUid = await mkUser('rider.grow@example.test', 'Rahsia123!');
  const aUid = await mkUser(ADMIN_EMAIL, 'AdminRahsia1!');
  await dbPut('customers/' + cUid, { name: 'Pelanggan Grow', phone: '+60122222222', createdAt: OLD });
  await dbPut('riders/' + rUid, { approved: true, name: 'Hakim Rider Grow', phone: '+60133333333', plate: 'ABC123', createdAt: OLD, wallet: 50 });
  await dbPut('vshops/VSHOPG1', { name: 'Kedai Sedia Ada', cat: 'Makanan & Minuman', open: true, lat: 6.12, lng: 102.23 });
  await dbPut('vendors/VSHOPG1', { approved: true, shop: 'Kedai Sedia Ada', createdAt: OLD });
  await dbPut('grow/cand/-NGrowAAA01', { name: 'Nasi Kerabu Kak Yah', nameKey: 'nasikerabukakyah', cat: 'makan', area: 'Kelantan', status: 'dicari', src: { orders: 4, misses: 3, supporters: 0 }, createdAt: now, updatedAt: now,
    ord: { o1: now - 864e5, o2: now - 2 * 864e5, o3: now - 3 * 864e5, o4: now - 4 * 864e5 } });
  await dbPut('grow/candKey/kelantan/nasikerabukakyah', '-NGrowAAA01');
  await dbPut('grow/cand/-NGrowBBB02', { name: 'Kedai Rahsia Semakan', nameKey: 'rahsiasemakan', cat: 'lain', area: 'Kelantan', status: 'semakan', src: { orders: 1, misses: 0, supporters: 0 }, createdAt: now, updatedAt: now });
  await dbPut('grow/candKey/kelantan/rahsiasemakan', '-NGrowBBB02');
  const SHOP = 'http://127.0.0.1:8088/customer-shop.html';

  // ---------- Semua suis MATI ----------
  const cc = await ctx(false), pc = await cc.newPage(); pc.on('pageerror', (e) => errs.push('shop :: ' + e.message)); pc.on('dialog', (d) => d.accept());
  await pc.goto(SHOP); await pc.waitForFunction(() => window.RKB && RKB.auth, null, { timeout: 30000 });
  await pc.evaluate(() => RKB.auth.signInWithEmailAndPassword('pelanggan.grow@example.test', 'Rahsia123!'));
  const shopReady = async () => { await pc.waitForSelector('#bizSearch', { timeout: 30000 }); await pc.waitForTimeout(2500); };
  await T('Suis MATI: customer-shop tiada Kedai Dicari / kotak carian; rider tiada banner Jemput Peniaga; jejak tiada iklan', async () => {
    await pc.reload(); await shopReady();
    ok(!(await pc.$('.mg-box')), 'Kedai Dicari dipaparkan walaupun suis mati');
    await pc.fill('#bizSearch', 'kedai tiada langsung'); await pc.waitForTimeout(2500);
    ok(!(await pc.$('.mg-miss')), 'kotak carian dipaparkan walaupun suis mati');
    ok(!(await dbGet('grow/misses')), 'carian direkod walaupun suis mati');
    const pr = await cc.newPage(); pr.on('pageerror', (e) => errs.push('rider :: ' + e.message));
    await pr.addInitScript(() => { try { Object.defineProperty(navigator, 'standalone', { get: () => true }); } catch (e) {} });   // app Rider dipasang (PWA)
    await pr.goto('http://127.0.0.1:8088/rider.html'); await pr.evaluate(() => firebase.app('rider').auth().signInWithEmailAndPassword('rider.grow@example.test', 'Rahsia123!'));
    await pr.waitForFunction(() => document.querySelectorAll('#proGrid .mrp-t').length >= 1 && !document.getElementById('app').classList.contains('hide'), null, { timeout: 40000 })
      .catch(async (e) => { if (SHOTS) await pr.screenshot({ path: SHOTS + '/grow-rider-debug.png' }); throw new Error('rider: ' + (await pr.evaluate(() => document.body.innerText.slice(0, 300)))); });
    await pr.waitForTimeout(2500); ok(!(await pr.$('#mgInv')), 'banner Jemput Peniaga muncul walaupun suis mati'); await pr.close();
    const pj = await cc.newPage(); await pj.goto('http://127.0.0.1:8088/jejak.html?t=TIADATOKENSAH0000000000000'); await pj.waitForTimeout(2500);
    ok(await pj.$eval('#iklan', (e) => e.classList.contains('hide')), 'iklan jejak muncul walaupun suis mati'); await pj.close();
  });
  for (const k of ['kedaiDicari', 'sokongKedai', 'jemputPeniaga', 'iklanJejak']) await setFlag(k, true);

  await T('Customer: Kedai Dicari dipaparkan (yang diluluskan sahaja); calon semakan TIDAK kelihatan; angka penyokong disembunyi < 5', async () => {
    await pc.goto(SHOP); await shopReady(); await pc.waitForSelector('.mg-box .mg-i', { timeout: 20000 });
    const t = await pc.textContent('.mg-box'); ok(t.includes('Nasi Kerabu Kak Yah'), t); ok(!t.includes('Rahsia Semakan'), 'calon semakan kelihatan');
    ok(!/penyokong/.test(await pc.textContent('.mg-i')), 'angka penyokong dipaparkan bawah ambang');
    if (SHOTS) { await pc.$eval('.mg-box', (e) => e.scrollIntoView()); await pc.screenshot({ path: SHOTS + '/grow-kedai-dicari.png' }); }
  });
  await T('Customer: tekan Sokong → direkod di pelayan (akaun < 24 jam tidak dikira), butang jadi "Disokong"', async () => {
    await pc.evaluate(() => { window.open = () => null; try { navigator.share = undefined; } catch (_) {} });
    await pc.click('[data-gs="-NGrowAAA01"]');
    await pc.waitForFunction(() => /Disokong/.test((document.querySelector('[data-gs="-NGrowAAA01"]') || {}).textContent || ''), null, { timeout: 20000 });
    const s = await dbGet('grow/support/-NGrowAAA01'); ok(s && s[cUid], JSON.stringify(s));
    // akaun Auth emulator baru dicipta (< 24 jam) → sokongan direkod tetapi TIDAK dikira (anti-akaun palsu)
    ok(s[cUid].ok === false && (await dbGet('grow/cand/-NGrowAAA01/src/supporters')) === 0, 'akaun baharu dikira');
  });
  await T('Customer: carian tanpa hasil → kotak "belum ada" + carian direkod (dihash, tanpa uid)', async () => {
    await pc.fill('#bizSearch', 'roti canai pak mat'); await pc.waitForSelector('.mg-miss', { timeout: 15000 });
    ok(/roti canai pak mat/i.test(await pc.textContent('.mg-miss')), 'teks kotak');
    await pc.waitForTimeout(3500);
    const m = await dbGet('grow/misses'); ok(m && JSON.stringify(m).length > 10, 'tiada rekod carian');
    ok(!JSON.stringify(m).includes(cUid), 'uid tidak dihash');
    if (SHOTS) await pc.screenshot({ path: SHOTS + '/grow-carian-tiada.png' });
  });
  await T('Customer: Cadang kedai baharu dari kotak carian → calon "semakan" (tidak dipaparkan)', async () => {
    await pc.click('.mg-miss .mg-b');
    let c = null; for (let i = 0; i < 30 && !c; i++) { await pc.waitForTimeout(500); const all = (await dbGet('grow/cand')) || {}; c = Object.values(all).find((x) => /roti canai pak mat/i.test(x.name)); }
    ok(c && c.status === 'semakan', JSON.stringify(c));
    await pc.fill('#bizSearch', ''); await pc.waitForTimeout(1500);
    ok(!/roti canai/i.test(await pc.textContent('.mg-box')), 'cadangan dipaparkan sebelum lulus');
  });

  // ---------- Rider: Jemput Peniaga ----------
  let inviteUrl = '';
  const cr2 = await ctx(false), pr = await cr2.newPage(); await pr.addInitScript(() => { try { Object.defineProperty(navigator, 'standalone', { get: () => true }); } catch (e) {} }); pr.on('pageerror', (e) => errs.push('rider :: ' + e.message)); pr.on('dialog', (d) => d.accept());
  await T('Rider: banner Jemput Peniaga muncul bila suis AKTIF → kedai-dicari.html', async () => {
    await pr.goto('http://127.0.0.1:8088/rider.html'); await pr.evaluate(() => firebase.app('rider').auth().signInWithEmailAndPassword('rider.grow@example.test', 'Rahsia123!'));
    await pr.waitForSelector('#mgInv', { state: 'attached', timeout: 40000 }); ok((await pr.getAttribute('#mgInv', 'href')) === 'kedai-dicari.html?as=rider', 'href');
  });
  await T('Customer: kad Jemput Peniaga di app Pelanggan → kedai-dicari.html?as=customer guna sesi Pelanggan; akaun < 24 jam diberi mesej jelas', async () => {
    await pc.goto('http://127.0.0.1:8088/customer.html'); await pc.waitForSelector('#mgInv', { state: 'attached', timeout: 40000 });
    ok((await pc.getAttribute('#mgInv', 'href')) === 'kedai-dicari.html?as=customer', 'href');
    await pc.evaluate(() => document.querySelector('#mgInv').click()); await pc.waitForSelector('[data-i="-NGrowAAA01"]', { timeout: 30000 });
    ok(!(await pc.textContent('#list')).includes('Rahsia Semakan'), 'calon semakan kelihatan');
    await pc.click('[data-i="-NGrowAAA01"]'); await pc.check('#ck'); await pc.click('#go');
    await pc.waitForFunction(() => /24 jam/.test((document.querySelector('#out') || {}).textContent || ''), null, { timeout: 20000 });
    ok((await dbGet('grow/cand/-NGrowAAA01/status')) !== 'dijemput', 'jemputan pelanggan baharu diterima');
  });
  await T('Rider: "Saya kenal peniaga ini" → persetujuan wajib → pautan jemputan jemput.html?i=… + WhatsApp', async () => {
    await pr.goto('http://127.0.0.1:8088/kedai-dicari.html?as=rider'); await pr.waitForSelector('[data-i="-NGrowAAA01"]', { timeout: 30000 });
    ok(!(await pr.textContent('#list')).includes('Rahsia Semakan'), 'calon semakan kelihatan kepada Rider');
    await pr.click('[data-i="-NGrowAAA01"]'); ok(await pr.$eval('#go', (b) => b.disabled), 'butang aktif tanpa persetujuan');
    await pr.check('#ck'); await pr.click('#go'); await pr.waitForSelector('.lnk', { timeout: 20000 });
    inviteUrl = (await pr.textContent('.lnk')).trim(); ok(/\/jemput\.html\?i=[a-z0-9]{16,32}$/.test(inviteUrl), inviteUrl);
    const wa = decodeURIComponent(await pr.getAttribute('.sh a.btn', 'href')); ok(wa.includes(inviteUrl) && wa.includes('Nasi Kerabu Kak Yah'), wa);
    if (SHOTS) await pr.screenshot({ path: SHOTS + '/grow-jemput-rider.png' });
    ok((await dbGet('grow/cand/-NGrowAAA01/status')) === 'dijemput', 'status');
  });

  // ---------- Laman jemputan awam (tanpa log masuk) ----------
  await T('Peniaga buka pautan TANPA log masuk: data sebenar (pesanan 4 dalam 90 hari), nama ringkas pengajak, daftar dengan ?cand & ?ref; tiada data peribadi', async () => {
    const cp = await ctx(true), pp = await cp.newPage(); pp.on('pageerror', (e) => errs.push('jemput :: ' + e.message));
    await pp.goto(inviteUrl.replace(/^https?:\/\/[^/]+/, 'http://127.0.0.1:8088')); await pp.waitForFunction(() => !document.getElementById('main').classList.contains('hide'), null, { timeout: 30000 });
    const t = await pp.evaluate(() => document.body.innerText);
    ok(t.includes('Nasi Kerabu Kak Yah') && (await pp.textContent('#st b')) === '4', t.slice(0, 300));
    ok(t.includes('Hakim R.'), 'nama pengajak');
    for (const bad of ['+6013', '0133333333', 'ABC123', 'Rider Grow', cUid, rUid, 'Pelanggan Grow']) ok(!t.includes(bad), 'bocor: ' + bad);
    const href = await pp.getAttribute('#go', 'href'); ok(/^vendor\.html\?cand=-NGrowAAA01&ref=[A-Z0-9]{4,16}$/.test(href), href);
    ok((await pp.evaluate(() => !!window.firebase)) === false, 'SDK Firebase dimuat di laman awam');
    if (SHOTS) await pp.screenshot({ path: SHOTS + '/grow-jemput-awam.png', fullPage: true });
    await cp.close();
  });

  // ---------- Admin ----------
  await T('Admin: tab Semakan → Lulus → calon dipaparkan kepada pelanggan', async () => {
    const ca = await ctx(false), pa = await ca.newPage(); pa.on('pageerror', (e) => errs.push('admin :: ' + e.message)); pa.on('dialog', (d) => d.accept());
    await pa.goto('http://127.0.0.1:8088/admin-grow.html'); await pa.evaluate((e) => firebase.app('admin').auth().signInWithEmailAndPassword(e, 'AdminRahsia1!'), ADMIN_EMAIL);
    await pa.waitForSelector('[data-a="approve"][data-id="-NGrowBBB02"]', { timeout: 30000 });
    if (SHOTS) await pa.screenshot({ path: SHOTS + '/grow-admin.png', fullPage: true });
    await pa.click('[data-a="approve"][data-id="-NGrowBBB02"]');
    await pa.waitForFunction(() => !document.querySelector('[data-a="approve"][data-id="-NGrowBBB02"]'), null, { timeout: 20000 });
    ok((await dbGet('grow/cand/-NGrowBBB02/status')) === 'dicari', 'status');
    await pc.goto(SHOP); await shopReady(); await pc.waitForSelector('.mg-box .mg-i', { timeout: 20000 });
    ok((await pc.textContent('.mg-box')).includes('Kedai Rahsia Semakan'), 'tidak kelihatan selepas lulus');
    await ca.close();
  });
  await T('Pautan kongsi ?dicari= menyerlahkan kedai berkenaan', async () => {
    await pc.goto(SHOP + '?dicari=-NGrowAAA01&src=wa'); await pc.waitForSelector('.mg-i.fx[data-gid="-NGrowAAA01"]', { timeout: 30000 });
  });
  const YMD = new Date(Date.now() + 8 * 36e5).toISOString().slice(0, 10).replace(/-/g, '');
  await T('P1: klik pautan kongsi ?src=wa direkod sebagai metrik klik_wa (sekali sahaja setiap sesi)', async () => {
    let n = null; for (let i = 0; i < 20 && !n; i++) { await pc.waitForTimeout(500); n = await dbGet('grow/stats/' + YMD + '/klik_wa'); }
    ok(n === 1, 'klik_wa=' + n);
    await pc.reload(); await pc.waitForSelector('.mg-i.fx', { timeout: 30000 }); await pc.waitForTimeout(2500);
    ok((await dbGet('grow/stats/' + YMD + '/klik_wa')) === 1, 'dikira berganda dalam sesi sama');
  });

  // ---------- P1: Scout (Rider jumpa kedai baharu) ----------
  await T('P1 Rider: "+ Saya jumpa kedai baharu" → peta (GPS + tekan/seret pin ubah lokasi) + poskod wajib + persetujuan → calon semakan dengan nama penemu & lokasi pin', async () => {
    await pr.goto('http://127.0.0.1:8088/kedai-dicari.html?as=rider'); await pr.waitForSelector('#sc:not(.hide)', { timeout: 30000 });
    await pr.click('#scOpen');
    // Peta lokasi kedai: pin boleh diletak dengan GPS, kemudian diubah dengan menekan peta (seret pin juga disokong)
    await pr.waitForSelector('#sM.leaflet-container', { timeout: 15000 });   // jubin OSM disekat dalam ujian; bekas peta Leaflet mencukupi
    await pr.context().grantPermissions(['geolocation'], { origin: 'http://127.0.0.1:8088' }); await pr.context().setGeolocation({ latitude: 6.1254, longitude: 102.2381 });
    await pr.click('#sG'); await pr.waitForSelector('#sM .mpin', { timeout: 10000 });
    ok(/6\.1254, 102\.2381/.test(await pr.textContent('#sGi')) && await pr.isVisible('#sX'), 'pin GPS: ' + await pr.textContent('#sGi'));
    const bx = await pr.$eval('#sM', (e) => { const r = e.getBoundingClientRect(); return [r.width, r.height]; });
    await pr.click('#sM', { position: { x: bx[0] / 2 + 60, y: bx[1] / 2 - 40 } }); await pr.waitForTimeout(300);
    const moved = await pr.textContent('#sGi'); ok(/dipilih/.test(moved) && !/6\.1254, 102\.2381/.test(moved), 'pin diubah dengan tekan peta: ' + moved);
    const want = moved.match(/\((-?[\d.]+), (-?[\d.]+)\)/).slice(1).map(Number);
    await pr.fill('#sN', 'Laksa Kuala Pak Su'); await pr.selectOption('#sC', 'makan'); await pr.fill('#sP', '16xx0'); await pr.fill('#sT', 'Kota Bharu');
    ok(await pr.$eval('#sS', (b) => b.disabled), 'hantar tanpa persetujuan');
    await pr.check('#sK'); ok((await pr.inputValue('#sP')) === '160', 'poskod terima huruf'); await pr.click('#sS');
    await pr.waitForFunction(() => /Admin|poskod/i.test(document.getElementById('sO').textContent), null, { timeout: 15000 });
    ok(/5 angka/.test(await pr.textContent('#sO')), 'poskod tidak sah diterima');
    await pr.fill('#sP', '16100'); await pr.click('#sS');
    await pr.waitForFunction(() => /semakan Pasukan Pengesahan/.test(document.getElementById('sO').textContent), null, { timeout: 20000 });
    const all = (await dbGet('grow/cand')) || {}, c = Object.values(all).find((x) => /Laksa Kuala Pak Su/i.test(x.name));
    ok(c && c.status === 'semakan' && c.pc === '16100' && c.area === 'Kelantan' && c.scoutBy === rUid && c.scoutN === 'Hakim R.', JSON.stringify(c));
    ok(c.geo && Math.abs(c.geo.lat - want[0]) <= 0.003 && Math.abs(c.geo.lng - want[1]) <= 0.003 && Math.abs(c.geo.lat * 200 - Math.round(c.geo.lat * 200)) < 1e-6, 'lokasi pin disimpan (dibundarkan ~500m): ' + JSON.stringify(c.geo) + ' vs ' + want);
    ok(!(await pr.$('#sM .mpin')) && !(await pr.isVisible('#sX')), 'pin dikosongkan selepas hantar');
    ok(!(await pr.textContent('#list')).includes('Laksa Kuala'), 'dipaparkan sebelum lulus');
    if (SHOTS) { await pr.$eval('#sc', (e) => e.scrollIntoView()); await pr.screenshot({ path: SHOTS + '/grow-scout.png' }); }
  });

  // ---------- P1: Misi Kawasan, Battle, Kad episod ----------
  await dbPut('grow/cand/-NGrowCCC03', { name: 'Ayam Percik Mek Na', nameKey: 'ayampercikmekna', cat: 'makan', area: 'Kelantan', pc: '16100', town: 'Kota Bharu', status: 'dicari', src: { orders: 2 }, createdAt: now, updatedAt: now });
  await dbPut('grow/cand/-NGrowDDD04', { name: 'Kedai Sedia Ada', nameKey: 'kedaisediaada', cat: 'makan', area: 'Kelantan', pc: '16100', town: 'Kota Bharu', status: 'aktif', vendorUid: 'VSHOPG1', scoutBy: rUid, scoutN: 'Hakim R.', scoutRole: 'rider', src: { scout: 1 }, activatedAt: now, notifiedAt: now, createdAt: now, updatedAt: now });
  await dbPut('vorders/VSHOPG1/ordGrUi01', { status: 'selesai', createdAt: now, total: 12 });
  for (const k of ['cabaranKawasan', 'kadViral']) await setFlag(k, true);
  await T('P1 Customer: Misi Kawasan (poskod 16100: 1/2 aktif), Battle minggu ini & Penggerak terbaik — dari data sebenar', async () => {
    await pc.goto(SHOP); await shopReady(); await pc.waitForSelector('#mgBoard .mg-m', { timeout: 30000 });
    const t = await pc.textContent('#mgBoard');
    ok(/16100 Kota Bharu/.test(t) && /1\/2 aktif/.test(t), t); ok(/Battle Kawasan/.test(t) && /11/.test(t), 'mata battle: ' + t);
    ok(/Hakim R\./.test(t) && /1 kedai aktif/.test(t), 'penggerak: ' + t);
    for (const bad of ['+6013', 'ABC123', rUid]) ok(!t.includes(bad), 'bocor: ' + bad);
    if (SHOTS) await (await pc.$('#mgBoard')).screenshot({ path: SHOTS + '/grow-misi-battle.png' });
  });
  await T('P1 Customer: Kongsi dengan kadViral → kad episod (gambar) + WhatsApp dengan src=kad', async () => {
    await pc.evaluate(() => { try { navigator.canShare = undefined; navigator.share = undefined; } catch (_) {} });
    await pc.click('[data-gk="-NGrowAAA01"]'); await pc.waitForSelector('.mg-ov .mg-cd img', { timeout: 15000 });
    ok((await pc.getAttribute('.mg-ov img', 'src')).startsWith('data:image/png'), 'bukan gambar');
    const wa = decodeURIComponent(await pc.getAttribute('.mg-ov a[href^="https://wa.me"]', 'href')); ok(wa.includes('src=kad') && wa.includes('Nasi Kerabu Kak Yah') && /sedang dicari/.test(wa), wa);
    if (SHOTS) await pc.screenshot({ path: SHOTS + '/grow-kad-episod.png' });
    await pc.click('.mg-ov button'); ok(!(await pc.$('.mg-ov')), 'tidak tertutup');
  });
  await T('P1 Admin: kad Metrik — klik ikut sumber, kedai diaktifkan dengan pesanan selesai & penggerak', async () => {
    const ca = await ctx(false), pa = await ca.newPage(); pa.on('pageerror', (e) => errs.push('admin :: ' + e.message));
    await pa.goto('http://127.0.0.1:8088/admin-grow.html'); await pa.evaluate((e) => firebase.app('admin').auth().signInWithEmailAndPassword(e, 'AdminRahsia1!'), ADMIN_EMAIL);
    await pa.waitForSelector('#met table.mt', { timeout: 30000 });
    const t = await pa.textContent('#met'); ok(/WhatsApp\s*1/.test(t), 'klik sumber: ' + t); ok(/Kedai Sedia Ada/.test(t) && /Hakim R\./.test(t), t);
    ok((await pa.textContent('#met table.mt tbody tr td.n')).trim() === '1', 'pesanan selesai');
    const l = await pa.textContent('#list'); ok(/dijumpai Hakim R\. \(Rider\)/.test(l) && /poskod 16100/.test(l), l);
    if (SHOTS) { await pa.$eval('#met', (e) => e.scrollIntoView()); await pa.screenshot({ path: SHOTS + '/grow-admin-metrik.png' }); }
    await ca.close();
  });
  await T('Jejak: suis iklanJejak AKTIF → blok iklan kelihatan (halaman jejak tidak berubah selain itu)', async () => {
    const pj = await cc.newPage(); await pj.goto('http://127.0.0.1:8088/jejak.html?t=TIADATOKENSAH0000000000000');
    await pj.waitForFunction(() => !document.getElementById('iklan').classList.contains('hide'), null, { timeout: 20000 });
    ok((await pj.getAttribute('#iklan a', 'href')) === 'customer-shop.html?src=jejak', 'pautan'); await pj.close();
  });
  await T('Wang tidak disentuh: wallet Rider kekal', async () => ok((await dbGet('riders/' + rUid + '/wallet')) === 50, 'wallet berubah'));
  await T('Tiada ralat JavaScript', async () => ok(errs.length === 0, errs.join(' | ')));
  await br.close();
  for (const r of R) console.log(r[0] + ' | ' + r[1] + (r[2] ? ' || ' + r[2] : ''));
  console.log('JUMLAH GROW UI: ' + R.filter((r) => r[0] === 'PASS').length + '/' + R.length + ' PASS');
  process.exit(R.some((r) => r[0] === 'FAIL') ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
