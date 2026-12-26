/* MYRIDERKU — Ujian UI (emulator): kutipan tunai Rider + wallet automatik + sejarah transaksi.
   Jalankan: firebase emulators:exec --only auth,database,functions "node functions/tests/cash-ui.emulator.js"
   Pemboleh ubah: ROOT (repo), FIREBASE_SDK_DIR (fail firebase-*-compat.js), LEAFLET_DIR, SHOTS (pilihan). Tiada sambungan LIVE. */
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
  const cUid = await mkUser('pelanggan.tunai@example.test', 'Rahsia123!'), rUid = await mkUser('rider.tunai@example.test', 'Rahsia123!');
  await dbPut('settings/finance', { formulaStart: now - 3600000 });            // formula Pengasas aktif; riderAutoApply tidak ditetapkan = HIDUP
  await dbPut('publicConfig/walletMinCash', 0);
  await dbPut('riders/' + rUid, { approved: true, name: 'Rider Tunai', phone: '60111111111', plate: 'ABC1234', wallet: 100, walletReserved: 0 });
  const O = 'ORDTUNAI01';
  await dbPut('orders/' + O, { ref: 'RKB-TN01', createdAt: now - 300000, status: 'diambil', customerUid: cUid, name: 'Pelanggan Ujian', service: 'Ambil & Hantar', vehicle: 'Motor',
    pick: { lat: 6.1254, lng: 102.2381, addr: 'Lot 1, Jalan Ujian, 17000 Pasir Mas, Kelantan' }, drop: { lat: 6.13, lng: 102.243, addr: 'No 2, Lorong Ujian, 17000 Pasir Mas, Kelantan' },
    km: 0.3, fare: 5, rain: true, rainFee: 2, tip: 0, price: 7, pay: 'cash', itemEst: 0, need: 0, riderPay: 5.95, notes: '-', riderUid: rUid, riderName: 'Rider Tunai', riderPlate: 'ABC1234',
    formula: 'founder-2026-12-v1', t: { diterima: now - 200000, diambil: now - 60000 }, arrivedDropAt: now - 30000, dropPhoto: 'data:image/png;base64,iVBORw0KGgo=' });
  await dbPut('orderContacts/' + O, { customerUid: cUid, phone: '60123456789', recv: '' });

  const c1 = await ctx(), cp = await c1.newPage(); cp.on('pageerror', (e) => errs.push('track ' + e.message));
  const c2 = await ctx(true), rp = await c2.newPage(); rp.on('pageerror', (e) => errs.push('rider ' + e.message));
  let promptAns = 'Tiada orang di rumah'; rp.on('dialog', (d) => d.type() === 'prompt' ? d.accept(promptAns) : d.accept());
  const openSheet = async () => {
    await rp.waitForSelector('#tabs [data-t="aktif"]', { timeout: 30000 }); await rp.click('#tabs [data-t="aktif"]');
    await rp.waitForSelector('details[data-k="' + O + '"]', { state: 'attached', timeout: 40000 });
    await rp.evaluate((k) => document.querySelector('details[data-k="' + k + '"] summary.order-summary').click(), O);
    await rp.waitForSelector('#ocPop:not([hidden]) .mrk-cash', { timeout: 15000 });
  };
  const popBtn = (a) => rp.evaluate((a) => { const b = document.querySelector('#ocPop:not([hidden]) button[data-a="' + a + '"]'); if (!b) return false; b.click(); return true; }, a);

  await T('PELANGGAN: halaman jejak papar "sediakan RM 7.00" untuk order tunai', async () => {
    await cp.goto('http://127.0.0.1:8088/customer-track.html?id=' + O); await cp.waitForFunction(() => window.RKB && RKB.auth && RKB.auth.currentUser, null, { timeout: 30000 });   // tunggu sesi tetamu halaman dahulu (elak perlumbaan log masuk)
    await cp.evaluate(() => RKB.auth.signInWithEmailAndPassword('pelanggan.tunai@example.test', 'Rahsia123!'));
    await cp.reload(); await cp.waitForFunction(() => /sediakan RM 7\.00/.test((document.getElementById('sum') || {}).textContent || ''), null, { timeout: 30000 })
      .catch(async (e) => { throw new Error(e.message + ' SUM=' + await cp.evaluate(() => (document.getElementById('sum') || {}).textContent + ' | MAIN=' + (document.getElementById('main') || {}).className + ' | ' + document.body.innerText.slice(0, 300))); });
  });
  await T('RIDER: kotak KUTIP TUNAI RM 7.00 (termasuk caj hujan) + butang "Terima tunai RM 7.00 & selesai" + "Pelanggan tidak bayar"', async () => {
    await rp.goto('http://127.0.0.1:8088/rider.html'); await rp.waitForFunction(() => window.RKB && RKB.auth, null, { timeout: 30000 });
    await rp.evaluate(() => RKB.auth.signInWithEmailAndPassword('rider.tunai@example.test', 'Rahsia123!'));
    await openSheet();
    const box = await rp.textContent('#ocPop .mrk-cash'), sel = await rp.textContent('#ocPop button[data-a="selesai"]');
    ok(/KUTIP TUNAI/.test(box) && /RM 7\.00/.test(box) && /caj hujan RM 2\.00/.test(box), 'kotak: ' + box);
    ok(/Terima tunai RM 7\.00 & selesai/.test(sel), 'butang: ' + sel);
    ok(await rp.$('#ocPop button[data-a="nopay"]'), 'tiada butang tidak bayar');
    if (SHOTS) await wait(700), await rp.screenshot({ path: SHOTS + '/tunai-rider-kotak.png' });
  });
  await T('RIDER: tekan Selesai → dialog sahkan RM 7.00; "Kembali" tidak mengubah apa-apa', async () => {
    ok(await popBtn('selesai'), 'butang selesai');
    await rp.waitForSelector('.mrk-ask', { timeout: 5000 });
    ok(/RM 7\.00/.test(await rp.textContent('.mrk-ask .mrk-amt')), 'jumlah dialog');
    if (SHOTS) await wait(700), await rp.screenshot({ path: SHOTS + '/tunai-rider-sahkan.png' });
    await rp.evaluate(() => document.querySelector('.mrk-ask [data-c="x"]').click());
    await wait(1500);
    ok((await dbGet('orders/' + O + '/status')) === 'diambil' && !(await rp.$('.mrk-ask')), 'status berubah');
  });
  await T('RIDER: "Pelanggan tidak bayar" → pesanan ditanda, laporan Admin, kotak bertukar merah; wallet tidak berubah', async () => {
    ok(await popBtn('nopay'), 'butang tidak bayar');
    const ci = await until(() => dbGet('orders/' + O + '/cashIssue'), 20000, 'cashIssue');
    const reps = Object.values((await dbGet('reports')) || {}).filter((x) => x.type === 'nopay' && x.orderId === O);
    ok(ci.due === 7 && ci.note === promptAns && !ci.resolvedAt && reps.length === 1, JSON.stringify({ ci, reps }));
    await rp.waitForFunction(() => /Dilaporkan: pelanggan belum bayar/.test((document.querySelector('#ocPop .mrk-cash') || {}).textContent || ''), null, { timeout: 15000 });
    ok((await dbGet('riders/' + rUid + '/wallet')) === 100, 'wallet berubah');
  });
  await T('RIDER: sahkan "Ya, saya sudah terima RM 7.00" → selesai; tunai direkod; caj platform RM1.05 terus ditolak (wallet 98.95)', async () => {
    ok(await popBtn('selesai'), 'butang selesai');
    await rp.waitForSelector('.mrk-ask', { timeout: 5000 });
    await rp.evaluate(() => document.querySelector('.mrk-ask [data-c="ok"]').click());
    const o = await until(async () => { const v = await dbGet('orders/' + O); return v && v.status === 'selesai' && v.settlement ? v : null; }, 30000, 'selesai');
    ok(o.cashCollected === 7 && o.cashCollectedAt > 0 && o.cashIssue.resolution === 'collected', 'rekod ' + JSON.stringify({ c: o.cashCollected, i: o.cashIssue }));
    const w = await until(async () => { const v = await dbGet('riders/' + rUid + '/wallet'); return v !== 100 ? v : null; }, 20000, 'wallet');
    ok(w === 98.95, 'wallet ' + w);
  });
  await T('PELANGGAN: selepas selesai papar "Tunai RM 7.00 diterima Rider ✓"', async () => {
    await cp.waitForFunction(() => /Tunai RM 7\.00 diterima Rider/.test((document.getElementById('sum') || {}).textContent || ''), null, { timeout: 30000 });
  });
  await T('SEJARAH TRANSAKSI: baris "Pelarasan order tunai #RKB-TN01" −RM1.05, baki selepas RM98.95 (nilai pelayan)', async () => {
    await rp.reload(); await rp.waitForSelector('#walHist', { timeout: 30000 });
    await rp.waitForFunction(() => /98\.95/.test(document.getElementById('wal').textContent), null, { timeout: 20000 });
    await rp.evaluate(() => document.getElementById('walHist').click());
    await rp.waitForFunction(() => /Pelarasan order tunai #RKB-TN01/.test((document.getElementById('whBody') || {}).textContent || ''), null, { timeout: 15000 });
    const t = await rp.textContent('#whBody');
    ok(/−RM1\.05/.test(t) && /Baki selepas: RM98\.95/.test(t), t.slice(0, 400));
    if (SHOTS) await wait(700), await rp.screenshot({ path: SHOTS + '/tunai-sejarah.png' });
    await rp.evaluate(() => document.querySelector('#whSheet .wh-back').click());
  });
  await T('SEKATAN: baki negatif → amaran "job Tunai disekat", order Tunai baharu berkunci; baki benar (negatif) dipaparkan', async () => {
    await dbPut('riders/' + rUid + '/wallet', -2.5);
    await dbPut('orders/ORDTUNAI02', { ref: 'RKB-TN02', createdAt: Date.now(), status: 'baru', customerUid: cUid, service: 'Ambil & Hantar', vehicle: 'Motor',
      pick: { lat: 6.1254, lng: 102.2381, addr: 'Lot 3, Jalan Ujian' }, drop: { lat: 6.13, lng: 102.243, addr: 'No 4, Lorong Ujian' }, km: 0.3, fare: 5, rain: false, rainFee: 0, tip: 0, price: 5, pay: 'cash', itemEst: 0, need: 0, riderPay: 3.95 });
    await dbPut('dispatch/ORDTUNAI02/open', true);
    await rp.waitForFunction(() => /job Tunai disekat/.test(document.getElementById('wal').textContent) && /-2\.50/.test(document.getElementById('wal').textContent), null, { timeout: 30000 });
    await rp.click('#tabs [data-t="baru"]');
    await rp.waitForSelector('[data-k="ORDTUNAI02"][data-a="lock"]', { state: 'attached', timeout: 30000 });
    if (SHOTS) await wait(700), await rp.screenshot({ path: SHOTS + '/tunai-sekatan.png' });
  });
  await T('ESCROW kedai: Rider nampak "Kedai dibayar automatik RM 20.00"; tekan ambil → wallet Rider −RM20, wallet Vendor +RM20; Vendor nampak dijamin → dikreditkan', async () => {
    const vUid = await mkUser('kedai.tunai@example.test', 'Rahsia123!'), M = 'ORDTUNAI03';
    await dbPut('vendors/' + vUid, { approved: true, name: 'Kedai Tunai', shop: 'Kedai Tunai', email: 'kedai.tunai@example.test', wallet: 0 });
    await dbPut('vshops/' + vUid, { name: 'Kedai Tunai', cat: 'Makanan & Minuman', open: true, approved: true, lat: 6.1254, lng: 102.2381 });
    await dbPut('riders/' + rUid + '/wallet', 100); await dbPut('riders/' + rUid + '/walletReserved', 27);
    await dbPut('vorders/' + vUid + '/' + M, { ref: 'KDI-TN03', createdAt: Date.now() - 600000, customerUid: cUid, vendorUid: vUid, name: 'Pelanggan Ujian', phone: '0123456789', items: { i0: { n: 'Nasi Kerabu', q: 2, p: 11, base: 10 } }, sub: 20, markup: 2, total: 22,
      status: 'siap', pay: 'cash', delivery: true, escrow: 1, chk: { i0: 1 }, riderUid: rUid, riderName: 'Rider Tunai', riderStatus: 'diterima', t: { diterima: Date.now() - 500000, siap: Date.now() - 60000 } });
    await dbPut('orders/' + M, { ref: 'RKB-TN03', createdAt: Date.now() - 600000, status: 'diterima', customerUid: cUid, name: 'Pelanggan Ujian', service: 'Tapau Makanan', vehicle: 'Motor', marketplace: { vendorUid: vUid, ref: 'KDI-TN03' },
      pick: { lat: 6.1254, lng: 102.2381, addr: 'Kedai Tunai' }, drop: { lat: 6.13, lng: 102.243, addr: 'No 2, Lorong Ujian' }, km: 0.3, fare: 5, rain: false, rainFee: 0, tip: 0, price: 5, pay: 'cash',
      itemEst: 22, need: 27, escrow: 1, vendorSub: 20, mkShare: 2, riderPay: 3.95, riderUid: rUid, walletReservedBy: rUid, walletReservedAmount: 27, walletReservationReleased: false,
      vendorStatus: 'siap', vendorCheck: { done: 1, total: 1 }, t: { diterima: Date.now() - 500000 }, arrivedAt: Date.now() - 60000, pickPhoto: 'data:image/png;base64,iVBORw0KGgo=' });
    const cv = await ctx(), pv = await cv.newPage(); pv.on('pageerror', (e) => errs.push('vendor ' + e.message));
    await pv.goto('http://127.0.0.1:8088/vendor.html'); await pv.waitForFunction(() => window.RKB && RKB.auth, null, { timeout: 30000 });
    await pv.evaluate(() => RKB.auth.signInWithEmailAndPassword('kedai.tunai@example.test', 'Rahsia123!'));
    await pv.waitForFunction(() => /Pembayaran dijamin MYRIDERKU: RM 20\.00/.test(document.body.textContent), null, { timeout: 40000 });
    if (SHOTS) { await pv.evaluate(() => { const e = [...document.querySelectorAll('.v-esc')][0]; e && e.scrollIntoView({ block: 'center' }); }); await wait(700); await pv.screenshot({ path: SHOTS + '/escrow-vendor-dijamin.png' }); }
    await rp.reload(); await rp.waitForSelector('#tabs [data-t="aktif"]', { timeout: 30000 }); await rp.click('#tabs [data-t="aktif"]');
    await rp.waitForSelector('details[data-k="' + M + '"]', { state: 'attached', timeout: 40000 });
    await rp.evaluate((k) => document.querySelector('details[data-k="' + k + '"] summary.order-summary').click(), M);
    await rp.waitForFunction(() => /Kedai dibayar automatik RM 20\.00 dari wallet anda/.test((document.querySelector('#ocPop:not([hidden]) .mrk-cash') || {}).textContent || ''), null, { timeout: 15000 });
    const box = await rp.textContent('#ocPop .mrk-cash');
    ok(/RM 27\.00/.test(box) && /Produk RM 22\.00 \+ upah RM 5\.00/.test(box), 'kotak escrow: ' + box);
    if (SHOTS) await wait(700), await rp.screenshot({ path: SHOTS + '/escrow-rider-ambil.png' });
    ok(await popBtn('diambil'), 'butang ambil barang');
    const w = await until(async () => { const r = await dbGet('riders/' + rUid), v = await dbGet('vendors/' + vUid + '/wallet'); return r && r.wallet === 80 && v === 20 ? { r, v } : null; }, 30000, 'bayaran kedai');
    ok(w.r.walletReserved === 7, 'kunci berbaki 7: ' + w.r.walletReserved);
    await pv.waitForFunction(() => /RM 20\.00 dikreditkan ke wallet kedai/.test(document.body.textContent), null, { timeout: 30000 });
    if (SHOTS) { await pv.evaluate(() => { const e = [...document.querySelectorAll('.v-esc')][0]; e && e.scrollIntoView({ block: 'center' }); }); await wait(700); await pv.screenshot({ path: SHOTS + '/escrow-vendor-dikredit.png' }); }
    await cv.close();
  });
  await T('TIADA ralat JavaScript halaman', async () => { ok(!errs.length, errs.join(' | ')); });

  R.forEach((r) => console.log(r[0], r[1], r[2] ? '\n   → ' + r[2] : ''));
  const pass = R.filter((r) => r[0] === 'PASS').length;
  console.log(`\nJUMLAH TUNAI & WALLET (UI): ${pass}/${R.length} PASS`);
  await br.close(); process.exit(pass === R.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
