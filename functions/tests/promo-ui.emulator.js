/* Ujian pelayar PROMOSI KEDAI — emulator Auth+RTDB+Functions, projek demo-myriderku (TIADA produksi).
   Vendor "Kongsi Kedai" (pautan + kod sendiri, poster QR, statistik sebenar) dan Pembimbing "Promosikan Kedai".
   Jalankan: firebase emulators:exec --only auth,database,functions --project demo-myriderku "node functions/tests/promo-ui.emulator.js" */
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


(async () => {
  { const r = await fetch(`http://127.0.0.1:9000/.settings/rules.json?ns=${NS}`, { method: 'PUT', headers: { authorization: 'Bearer owner' }, body: fs.readFileSync(ROOT + '/rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8') }); if (!r.ok) throw new Error('rules ' + r.status); }
  const br = await chromium.launch(); const errs = [];
  async function ctx() {
    const c = await br.newContext({ serviceWorkers: 'block', isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, acceptDownloads: true });
    await c.addInitScript(() => { try { sessionStorage.setItem('rkb_skip_install', '1'); } catch (e) {} });
    await c.route('https://www.gstatic.com/firebasejs/**', (r) => { const f = FB + r.request().url().split('/').pop(); fs.existsSync(f) ? r.fulfill({ path: f, contentType: 'text/javascript' }) : r.fulfill({ status: 404, body: '' }); });
    await c.route('**/firebase-config.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(ROOT + '/firebase-config.js', 'utf8') + cfgPatch }));
    await c.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => r.request().url().startsWith('https://www.gstatic.com/firebasejs/') ? r.fallback() : r.abort());
    return c;
  }
  const vUid = await mkUser('kedai.promo@example.test', 'Rahsia123!');
  await dbPut('vendors/' + vUid, { approved: true, name: 'Vendor Promo', shop: 'Kedai Promo Kita', email: 'kedai.promo@example.test' });
  await dbPut('vshops/' + vUid, { name: 'Kedai Promo Kita', cat: 'Makanan & Minuman', open: true, promo: 'Diskaun 10% minggu ini', lat: 6.125, lng: 102.238 });
  await dbPut('vmenu/' + vUid, { m1: { n: 'Nasi Kerabu', p: 8, st: -1, on: true } });
  await dbPut('vshops/ARKIB01', { name: 'Kedai Diarkib', cat: 'Runcit', open: false, suspended: true });
  await dbPut('vshops/TUTUP01', { name: 'Kedai Tutup', cat: 'Runcit', open: false });

  // ---------- Vendor: Kongsi Kedai ----------
  const cv = await ctx(), pv = await cv.newPage(); pv.on('pageerror', (e) => errs.push('vendor :: ' + e.message));
  await pv.goto('http://127.0.0.1:8088/vendor.html'); await pv.waitForFunction(() => window.RKB && RKB.auth, null, { timeout: 30000 });
  await pv.evaluate(() => RKB.auth.signInWithEmailAndPassword('kedai.promo@example.test', 'Rahsia123!'));
  await pv.waitForFunction(() => !document.getElementById('app').classList.contains('hide'), null, { timeout: 30000 });
  let vCode = '';
  await T('Vendor: "Kongsi Kedai" membuka helaian promosi dengan kod rujukan Vendor sendiri', async () => {
    await pv.locator('#proGrid .mrp-t', { hasText: 'Kongsi Kedai' }).click();
    await pv.waitForSelector('#mrpk #mrpkU', { timeout: 20000 });
    const u = await pv.inputValue('#mrpkU'); const m = /customer-shop\.html\?kedai=([^&]+)&s=1&ref=(MR[A-Z0-9]+)$/.exec(u);
    ok(m && decodeURIComponent(m[1]) === vUid, 'pautan: ' + u); vCode = m[2];
    ok((await pv.textContent('#mrpk .mrpk-sub')).includes(vCode), 'kod tidak dipaparkan');
  });
  await T('Vendor: poster QR 1080×1350 dijana dalam telefon; statistik dari data sebenar (0 klik)', async () => {
    await pv.waitForSelector('#mrpkPv img', { timeout: 20000 });
    const d = await pv.$eval('#mrpkPv img', (i) => new Promise((ok2) => i.complete ? ok2([i.naturalWidth, i.naturalHeight]) : (i.onload = () => ok2([i.naturalWidth, i.naturalHeight]))));
    ok(d[0] === 1080 && d[1] === 1350, 'saiz ' + d);
    const st = await pv.textContent('#mrpk .mrpk-st'); ok(/0Klik pautan kedai \(30 hari\)/.test(st) && /Pelanggan baharu/.test(st), st);
    if (SHOTS) await pv.screenshot({ path: SHOTS + '/promo-vendor.png' });
  });
  await T('Vendor: WhatsApp/Facebook/Telegram membawa pautan yang sama; Muat turun menghasilkan PNG', async () => {
    const u = await pv.inputValue('#mrpkU');
    const hrefs = await pv.$$eval('#mrpk a.b', (a) => a.map((x) => x.href));
    ok(hrefs.length === 3 && hrefs.every((h) => decodeURIComponent(h).includes(u)), hrefs.join(' '));
    const [dl] = await Promise.all([pv.waitForEvent('download', { timeout: 15000 }), pv.click('#mrpkD')]);
    ok(dl.suggestedFilename() === 'poster-kedai-promo-kita.png', dl.suggestedFilename());
    if (SHOTS) await dl.saveAs(SHOTS + '/poster-kedai-promo-kita.png');
  });
  await T('Pautan API (bila apiUrl ditetapkan) = /s/Vendor?go=1&ref=KOD — klik dikira & terus ke kedai', async () => {
    const l = await pv.evaluate(([v, c]) => { window.RKB_CFG.apiUrl = 'https://api.contoh.test/'; const x = MRPromo.link(v, c); window.RKB_CFG.apiUrl = ''; return x; }, [vUid, vCode]);
    ok(l === 'https://api.contoh.test/s/' + vUid + '?go=1&ref=' + vCode, l);
    await pv.click('#mrpk .mrpk-x'); ok(!(await pv.$('#mrpk')), 'helaian tidak ditutup');
  });

  // ---------- Pembimbing: Promosikan Kedai ----------
  const cp = await ctx(), pp = await cp.newPage(); pp.on('pageerror', (e) => errs.push('pembimbing :: ' + e.message));
  await pp.goto('http://127.0.0.1:8088/pembimbing.html'); await pp.waitForFunction(() => /^MR/.test(document.getElementById('code').textContent), null, { timeout: 30000 });
  const pCode = (await pp.textContent('#code')).trim();
  await T('Pembimbing: senarai kedai — kedai diarkib/digantung disembunyikan, kedai buka didahulukan, carian berfungsi', async () => {
    await pp.click('#tabs [data-t="kedai"]');
    await pp.waitForSelector('#pkList [data-pk]', { timeout: 20000 });
    const names = await pp.$$eval('#pkList [data-pk]', (b) => b.map((x) => x.closest('.shop').querySelector('b').textContent));
    ok(names.join('|') === 'Kedai Promo Kita|Kedai Tutup', names.join('|'));
    await pp.fill('#pkQ', 'tutup'); ok((await pp.$$('#pkList [data-pk]')).length === 1, 'carian'); await pp.fill('#pkQ', '');
  });
  await T('Pembimbing: Kongsi → pautan kedai itu dengan kod PEMBIMBING (bukan kod Vendor) + poster; tiada statistik Vendor', async () => {
    await pp.click(`#pkList [data-pk="${vUid}"]`); await pp.waitForSelector('#mrpk #mrpkPv img', { timeout: 20000 });
    const u = await pp.inputValue('#mrpkU');
    ok(u.endsWith('customer-shop.html?kedai=' + vUid + '&s=1&ref=' + pCode) && pCode !== vCode, u + ' / ' + vCode);
    ok(!(await pp.$('#mrpk .mrpk-st')), 'statistik Vendor bocor ke Pembimbing');
    if (SHOTS) await pp.screenshot({ path: SHOTS + '/promo-pembimbing-sheet.png' });
  });
  await T('Pelanggan buka pautan → kedai dipaparkan & kod rujukan ditangkap', async () => {
    const u = await pp.inputValue('#mrpkU');
    const cc = await ctx(), pc = await cc.newPage(); pc.on('pageerror', (e) => errs.push('customer :: ' + e.message));
    await pc.goto(u); await pc.waitForFunction(() => /Kedai Promo Kita/.test(document.body.innerText), null, { timeout: 30000 });
    await pc.waitForTimeout(1500);
    const ref = await pc.evaluate(() => localStorage.getItem('mrk_ref'));
    const claimed = JSON.stringify((await dbGet('referrals')) || {});
    ok(ref === pCode || claimed.length > 2, 'ref tidak ditangkap: ' + ref + ' ' + claimed);
    await cc.close();
  });
  if (SHOTS) { await pp.click('#mrpk .mrpk-x'); await pp.locator('#pkBox').screenshot({ path: SHOTS + '/promo-pembimbing-list.png' }).catch(() => {}); }
  else await pp.click('#mrpk .mrpk-x').catch(() => {});

  // ---------- Product Affiliate ----------
  await T('Vendor: tetapkan komisen Affiliate 10% pada produk → disimpan dalam menu + label dipaparkan', async () => {
    await pv.click('.nav button[data-n="menu"]');
    await pv.waitForFunction(() => document.querySelector('#mlist [data-m="edit"][data-id="m1"]'), null, { timeout: 20000 }).catch(async () => { throw new Error('mlist: ' + (await pv.evaluate(() => (document.getElementById('mlist') || {}).innerHTML || 'tiada').catch(() => '?')).slice(0, 300)); });
    await pv.evaluate(() => document.querySelector('#mlist [data-m="edit"][data-id="m1"]').click());
    await pv.waitForSelector('#maf', { timeout: 15000 });
    ok(/hanya<\/b> bila jualan melalui pautan Affiliate/.test(await pv.innerHTML('#afHelp')), 'penerangan');
    await pv.selectOption('#maf', '10'); await pv.click('#msv');
    let a = null; for (let i = 0; i < 30 && a !== 10; i++) { a = await dbGet('vmenu/' + vUid + '/m1/aff'); if (a !== 10) await pv.waitForTimeout(300); }
    ok(a === 10, 'aff=' + a);
    await pv.evaluate(() => { const b = document.getElementById('mcn'); if (b) b.click(); });
    await pv.waitForFunction(() => /Affiliate 10%/.test(document.getElementById('mlist').textContent), null, { timeout: 15000 });
  });
  let prodUrl = '';
  await T('Affiliate: tab Produk menyenaraikan produk berkomisen (RM seunit, bukan peratus) → Kongsi membawa pautan produk + kod Affiliate', async () => {
    await pp.click('#tabs [data-t="produk"]');
    await pp.waitForSelector('#ppList [data-ps]', { timeout: 20000 });
    const t = await pp.textContent('#ppList'); ok(/Nasi Kerabu/i.test(t) && /Komisen anda RM0\.80 seunit/.test(t) && !/10%/.test(t), t);
    await pp.click('#ppList [data-ps]');
    const h = await pp.waitForSelector('a[href*="facebook.com/sharer"]', { timeout: 15000 }).then((e) => e.getAttribute('href'));
    prodUrl = decodeURIComponent(/[?&]u=([^&]+)/.exec(h)[1]);
    ok(prodUrl.includes('customer-shop.html?kedai=' + vUid + '&p=m1&aff=' + pCode + '&ref=' + pCode), prodUrl);
    if (SHOTS) await pp.screenshot({ path: SHOTS + '/affiliate-produk.png' });
  });
  await T('Pelanggan buka pautan produk → produk ditonjolkan; kod Affiliate diingati untuk kedai itu sahaja', async () => {
    const cc = await ctx(), pc = await cc.newPage(); pc.on('pageerror', (e) => errs.push('customer-aff :: ' + e.message));
    await pc.goto(prodUrl.replace(/^https?:\/\/[^/]+/, 'http://127.0.0.1:8088')); await pc.waitForSelector('.it[data-pid="m1"]', { timeout: 30000 });
    await pc.waitForFunction(() => /solid/.test(document.querySelector('.it[data-pid="m1"]').style.outline), null, { timeout: 10000 });
    const [a, b] = await pc.evaluate((v) => [affFor(v), affFor('LAINKEDAI01')], vUid);
    ok(a === pCode && b === null, a + ' / ' + b);
    await cc.close();
  });
  await T('Video Affiliate: tab Video → pilih produk + tampal pautan TikTok → "Menunggu semakan"; pautan palsu ditolak', async () => {
    await pp.goto('http://127.0.0.1:8088/pembimbing.html'); await pp.waitForFunction(() => /^MR/.test(document.getElementById('code').textContent), null, { timeout: 30000 });
    await pp.click('#tabs [data-t="video"]');
    await pp.waitForFunction(() => document.querySelectorAll('#vdSel option').length > 2, null, { timeout: 20000 });
    await pp.selectOption('#vdSel', 'p:0');
    await pp.fill('#vdUrl', 'https://contoh-palsu.test/video'); await pp.click('#vdGo');
    await pp.waitForFunction(() => /tidak sah/.test(document.getElementById('vdMsg').textContent), null, { timeout: 15000 });
    await pp.fill('#vdUrl', 'https://www.tiktok.com/@affiliate.ujian/video/7301234567890123499'); await pp.fill('#vdCap', 'Wajib cuba!'); await pp.click('#vdGo');
    await pp.waitForFunction(() => /Menunggu semakan/.test(document.getElementById('vdList').textContent), null, { timeout: 15000 });
    if (SHOTS) await pp.screenshot({ path: SHOTS + '/affiliate-video.png' });
  });
  await T('Video diluluskan → dipaparkan di halaman kedai sebagai pautan (tanpa kod/identiti Affiliate)', async () => {
    const all = (await dbGet('affVideos')) || {}; const id = Object.keys(all)[0];
    ok(id && all[id].status === 'pending' && all[id].v === vUid, JSON.stringify(all));
    await dbPut('affVideos/' + id + '/status', 'approved'); await dbPut('affVideoShop/' + vUid + '/' + id, Date.now());
    const cc = await ctx(), pc = await cc.newPage(); pc.on('pageerror', (e) => errs.push('customer-vid :: ' + e.message));
    await pc.goto('http://127.0.0.1:8088/customer-shop.html?kedai=' + vUid);
    await pc.waitForSelector('#vidBox a[href*="tiktok.com"]', { timeout: 30000 }).catch(async (e) => {
      const dbg = await pc.evaluate(async (v) => { try { const r = await MYRIDERKU_V81.affVideo('shop', { v }); return 'r=' + JSON.stringify(r.data) + ' box=' + !!document.getElementById('vidBox'); } catch (er) { return 'err=' + er.code + ' ' + er.message + ' box=' + !!document.getElementById('vidBox'); } }, vUid);
      throw new Error(dbg);
    });
    const t = await pc.textContent('#vidBox'); ok(/Video tentang kedai ini/.test(t) && /Nasi Kerabu/.test(t) && !t.includes(pCode), t);
    await cc.close();
  });
  await T('Tiada ralat JavaScript', async () => ok(errs.length === 0, errs.join(' | ')));
  await br.close();
  for (const r of R) console.log(r[0] + ' | ' + r[1] + (r[2] ? ' || ' + r[2] : ''));
  console.log('JUMLAH PROMOSI UI: ' + R.filter((r) => r[0] === 'PASS').length + '/' + R.length + ' PASS');
  process.exit(R.some((r) => r[0] === 'FAIL') ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
