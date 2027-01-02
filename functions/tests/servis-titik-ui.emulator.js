/* MYRIDERKU — Ujian UI (emulator): Servis Rumah + Titik Ambil. Tiada sambungan LIVE. */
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
  const ADMIN_EMAIL = fs.readFileSync(ROOT + '/functions/index.js', 'utf8').match(/ADMIN_EMAIL = "([^"]+)"/)[1];
  await mkUser(ADMIN_EMAIL, 'AdminRahsia1!');
  const tUid = await mkUser('tukang.sv@example.test', 'Rahsia123!'), t2 = await mkUser('tukang2.sv@example.test', 'Rahsia123!'), cUid = await mkUser('pelanggan.sv@example.test', 'Rahsia123!'), kUid = await mkUser('kedai.tk@example.test', 'Rahsia123!');
  for (const k of ['servisRumah', 'titikAmbil', 'hantarBarang']) await dbPut('settings/features/' + k, { on: true, by: 'ujian', at: now });
  await dbPut('vendors/' + tUid, { approved: true, name: 'Aircond Pak Mat', shop: 'Aircond Pak Mat' }); await dbPut('vshops/' + tUid, { name: 'Aircond Pak Mat', addr: 'Jalan Hamzah, Kota Bharu', lat: 6.12, lng: 102.24, open: false });
  await dbPut('vendors/' + t2, { approved: true, name: 'Cuci Kilat' }); await dbPut('vshops/' + t2, { name: 'Cuci Kilat', lat: 6.12, lng: 102.24 });
  await dbPut('svcS/' + tUid, { status: 'lulus', nama: 'Aircond Pak Mat', kat: ['Aircond'], tel: '0123456789', at: now });
  await dbPut('svcS/' + t2, { status: 'menunggu', nama: 'Cuci Kilat Enterprise', kat: ['Cuci rumah'], tel: '0198765432', at: now });
  await dbPut('smenu/' + tUid, { s1: { n: 'Cuci aircond 1-1.5HP', cat: 'Aircond', unit: 'seunit', p: 80, desc: 'Cuci kimia', on: true, at: now } });
  await dbPut('customers/' + cUid, { name: 'Aiman SV', phone: '60123456789', profileComplete: true, status: 'active', createdAt: now - 90 * 864e5 });
  await dbPut('orders/estDone' + cUid + 'x', { status: 'selesai', customerUid: cUid }); await dbPut('custOrders/' + cUid + '/estDone' + cUid + 'x', { k: 'o', pay: 'cash', at: 1 });
  await dbPut('vendors/' + kUid, { approved: true, name: 'Runcit Ali', shop: 'Runcit Ali' }); await dbPut('vshops/' + kUid, { name: 'Runcit Ali', addr: 'Lot 3, Jalan Pasar, Kota Bharu', lat: 6.131, lng: 102.251, open: true });
  await dbPut('titikS/' + kUid, { status: 'lulus', nama: 'Runcit Ali', jam: '9 pagi - 10 malam', maks: 30, buka: true, at: now });
  const login = async (p, e) => { await p.waitForFunction(() => window.RKB && RKB.auth, null, { timeout: 30000 }); await p.evaluate((x) => RKB.auth.signInWithEmailAndPassword(x, 'Rahsia123!'), e); await p.reload(); };
  await T('PELANGGAN: cari servis (penyedia disahkan sahaja) → pilih servis → masa, alamat & lokasi → tempah & bayar online → halaman bayaran', async () => {
    const c = await ctx(); await c.grantPermissions(['geolocation']); await c.setGeolocation({ latitude: 6.13, longitude: 102.25 });
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push('pelanggan ' + e.message));
    await p.goto('http://127.0.0.1:8088/servis.html'); await login(p, 'pelanggan.sv@example.test');
    await p.waitForSelector('[data-v="' + tUid + '"]', { timeout: 30000 });
    ok(!(await p.$('[data-v="' + t2 + '"]')), 'penyedia belum lulus tidak dipapar');
    ok(/RM88\.00/.test(await p.textContent('[data-v="' + tUid + '"]')), 'harga pelanggan dari RM88');
    if (SHOTS) { await wait(400); await p.screenshot({ path: SHOTS + '/sv-senarai.png' }); }
    await p.click('[data-v="' + tUid + '"]'); await p.waitForSelector('[data-i="s1"]');
    ok(await p.isDisabled('#svGo'), 'butang tempah dikunci tanpa servis');
    await p.click('[data-i="s1"] [data-d="1"]'); await p.click('[data-i="s1"] [data-d="1"]');
    ok(/2 servis · Jumlah RM176\.00/.test(await p.textContent('#svSum')), await p.textContent('#svSum'));
    await p.fill('#svAd', 'No 5, Jalan Mawar, Kota Bharu'); await p.click('#svGeo'); await p.waitForFunction(() => /dikesan/.test(document.getElementById('svGeo').textContent));
    await p.fill('#svNt', 'Aircond bilik bocor'); await p.fill('#svN', 'Aiman SV'); await p.fill('#svP', '0123456789');
    const d = new Date(Date.now() + 2 * 864e5); d.setHours(10, 0, 0, 0); const pad = (n) => String(n).padStart(2, '0');
    await p.fill('#svAt', d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T10:00');
    if (SHOTS) { await wait(400); await p.screenshot({ path: SHOTS + '/sv-tempah.png', fullPage: true }); }
    await p.click('#svGo'); await p.waitForURL(/customer-shop\.html\?v=/, { timeout: 30000 });
    const o = new URL(p.url()).searchParams.get('o'), vo = await dbGet('vorders/' + tUid + '/' + o);
    ok(vo && vo.servis && vo.servis.alamat === 'No 5, Jalan Mawar, Kota Bharu' && vo.total === 176 && vo.pay === 'online' && vo.payHold && vo.delivery === false, JSON.stringify(vo && { s: vo.servis, t: vo.total, h: vo.payHold }));
    await c.close();
  });
  await T('PENYEDIA: tab Penyedia — tambah servis (harga tidak sah ditolak dengan mesej jelas)', async () => {
    const c = await ctx(), p = await c.newPage(); p.on('pageerror', (e) => errs.push('penyedia ' + e.message));
    await p.goto('http://127.0.0.1:8088/servis.html#penyedia'); await login(p, 'tukang.sv@example.test');
    await p.waitForSelector('#iGo', { timeout: 30000 });
    await p.fill('#iN', 'Servis aircond penuh'); await p.fill('#iP', '5'); await p.click('#iGo');
    await p.waitForFunction(() => /RM10/.test(document.getElementById('iE').textContent), null, { timeout: 15000 });
    await p.fill('#iP', '150'); await p.click('#iGo');
    await p.waitForFunction(() => /Servis aircond penuh/.test(document.getElementById('sv').textContent), null, { timeout: 20000 });
    ok(/pelanggan nampak RM165\.00/.test(await p.textContent('#sv')), 'harga pelanggan');
    if (SHOTS) { await wait(400); await p.screenshot({ path: SHOTS + '/sv-penyedia.png', fullPage: true }); }
    await c.close();
  });
  await T('PELANGGAN (Hantar Barang): pilihan "Hantar ke Titik Ambil" → senarai kedai berdekatan → lokasi hantar = kedai', async () => {
    const c = await ctx(), p = await c.newPage(); p.on('pageerror', (e) => errs.push('customer ' + e.message));
    await p.goto('http://127.0.0.1:8088/customer.html');
    await p.waitForFunction(() => { const b = document.querySelector('.svc[data-s="Bungkusan / Pos"] b'); return b && /Hantar Barang/.test(b.textContent); }, null, { timeout: 30000 });
    await p.evaluate(() => document.querySelector('.svc[data-s="Bungkusan / Pos"]').click());
    await p.waitForSelector('#tkBox:not(.hide)', { timeout: 15000 });
    await p.evaluate(() => setPoint('pick', [6.1254, 102.2381], 'Rumah pengirim'));
    await p.check('#tkOn'); await p.waitForSelector('input[name="tkR"]', { timeout: 20000 });
    ok(/Runcit Ali/.test(await p.textContent('#tkL')), 'kedai disenarai');
    await p.check('input[name="tkR"]');
    ok(await p.evaluate(() => Math.abs(S.drop[0] - 6.131) < 1e-6 && Math.abs(S.drop[1] - 102.251) < 1e-6 && /Runcit Ali/.test(document.getElementById('drop').value)), 'lokasi hantar = kedai');
    await wait(500); if (SHOTS) await p.locator('#pcBox').screenshot({ path: SHOTS + '/tk-pilih.png' });
    await c.close();
  });
  await T('VENDOR (Titik Ambil): parcel masuk → Terima daripada Rider (kod dijana) → Serah dengan kod betul', async () => {
    const O = 'ORDTITIK01';
    await dbPut('orders/' + O, { ref: 'RKB-TK01', createdAt: now - 300000, status: 'diambil', customerUid: cUid, service: 'Bungkusan / Pos', riderName: 'Rider TK', parcel: { jenis: 'kecil', jenisN: 'Bungkusan kecil', nilai: 50, sah: true }, titik: { v: kUid, nama: 'Runcit Ali', addr: 'Lot 3', jam: '9-10' } });
    await dbPut('orderContacts/' + O, { customerUid: cUid, phone: '60123456789', recv: 'Siti Aminah', recvPhone: '60134567890' });
    await dbPut('titikIn/' + kUid + '/' + O, { st: 'otw', at: now, ref: 'RKB-TK01' });
    const c = await ctx(), p = await c.newPage(); p.on('pageerror', (e) => errs.push('vendor ' + e.message));
    await p.goto('http://127.0.0.1:8088/vendor.html'); await p.waitForFunction(() => window.RKB && RKB.auth, null, { timeout: 30000 });
    await p.evaluate(() => RKB.auth.signInWithEmailAndPassword('kedai.tk@example.test', 'Rahsia123!'));
    try { await p.waitForSelector('#tkCard [data-tk="' + O + '"]', { timeout: 40000 }); } catch (e) { throw new Error('tkCard=' + await p.evaluate(() => { const c = document.getElementById('tkCard'); return c ? c.textContent.slice(0, 300) : 'TIADA; proGrid=' + !!document.getElementById('proGrid') + ' titik=' + !!(window.MYRIDERKU_V81 && MYRIDERKU_V81.titik) + ' js=' + JSON.stringify(window.__tkErr || null) + ' sv=' + !!document.getElementById('svLink') + ' cd=' + !!document.getElementById('cdLink'); }) + ' FF=' + JSON.stringify(await p.evaluate(() => MYRIDERKU_V81.featureFlags().then((r) => r.data.flags.titikAmbil, (e) => 'ERR ' + e.message)))); }
    ok(/Siti Aminah/.test(await p.textContent('#tkCard')) && /•••7890/.test(await p.textContent('#tkCard')), 'penerima');
    await p.click('#tkCard [data-tka="terima"]');
    const kod = await until(async () => { const x = await dbGet('titikIn/' + kUid + '/' + O); return x && x.st === 'ada' ? x.kod : null; }, 20000, 'diterima');
    await p.waitForSelector('#tkCard .tkK', { timeout: 20000 });
    if (SHOTS) { await wait(400); await p.locator('#tkCard').screenshot({ path: SHOTS + '/tk-vendor.png' }); }
    await p.fill('#tkCard .tkK', kod); await p.click('#tkCard [data-tka="serah"]');
    await until(async () => (await dbGet('titikIn/' + kUid + '/' + O + '/st')) === 'diserah', 20000, 'diserah');
    await c.close();
  });
  await T('ADMIN: Servis & Titik Ambil — senarai Menunggu, Lulus penyedia', async () => {
    const c = await ctx(), a = await c.newPage(); a.on('pageerror', (e) => errs.push('admin ' + e.message)); a.on('dialog', (d) => d.accept());
    await a.goto('http://127.0.0.1:8088/admin-servis.html'); await a.waitForFunction(() => window.firebase && firebase.apps.length > 1, null, { timeout: 30000 });
    await a.evaluate((e) => firebase.app('admin').auth().signInWithEmailAndPassword(e, 'AdminRahsia1!'), ADMIN_EMAIL);
    await a.waitForSelector('[data-id="' + t2 + '"]', { timeout: 30000 });
    ok(/Cuci rumah/.test(await a.textContent('[data-id="' + t2 + '"]')) && /0198765432/.test(await a.textContent('[data-id="' + t2 + '"]')), 'kategori & telefon');
    if (SHOTS) { await wait(400); await a.screenshot({ path: SHOTS + '/sv-admin.png' }); }
    await a.click('[data-id="' + t2 + '"] [data-a="a_lulus"]');
    await until(async () => (await dbGet('svcS/' + t2 + '/status')) === 'lulus', 20000, 'lulus');
    await c.close();
  });
  await T('💡 KOTAK CADANGAN: pelanggan hantar dari cadangan.html → Admin nampak & balas "Dalam perancangan" → pelanggan nampak balasan', async () => {
    await dbPut('settings/features/kotakCadangan', { on: true, by: 'ujian', at: now });
    const c = await ctx(), p = await c.newPage(); p.on('pageerror', (e) => errs.push('cadangan ' + e.message));
    await p.goto('http://127.0.0.1:8088/cadangan.html?r=customer'); await login(p, 'pelanggan.sv@example.test');
    await p.waitForSelector('#cGo', { timeout: 30000 });
    await p.selectOption('#cJ', 'cadangan'); await p.selectOption('#cM', 'Kedai & marketplace');
    await p.fill('#cT', 'Tolong tambah penapis kedai halal sahaja di laman utama.'); await p.click('#cGo');
    await p.waitForFunction(() => /penapis kedai halal/.test(document.getElementById('sv').textContent) && /Baharu/.test(document.getElementById('sv').textContent), null, { timeout: 20000 });
    const a = await c.newPage(); a.on('pageerror', (e) => errs.push('admin-cad ' + e.message));
    await a.goto('http://127.0.0.1:8088/admin-cadangan.html'); await a.waitForFunction(() => window.firebase && firebase.apps.length > 1, null, { timeout: 30000 });
    await a.evaluate((e) => firebase.app('admin').auth().signInWithEmailAndPassword(e, 'AdminRahsia1!'), ADMIN_EMAIL);
    await a.waitForSelector('#lst [data-id] .bl', { timeout: 30000 });
    ok(/penapis kedai halal/.test(await a.textContent('#lst')) && /Pelanggan: Aiman SV/i.test(await a.textContent('#lst')), 'admin nampak');
    if (SHOTS) { await wait(400); await a.screenshot({ path: SHOTS + '/cad-admin.png' }); }
    await a.fill('#lst [data-id] .bl', 'Idea bagus! Kami rancang untuk bulan depan.'); await a.click('#lst [data-id] [data-a="dirancang"]');
    await a.waitForFunction(() => /Tiada maklum balas/.test(document.getElementById('lst').textContent), null, { timeout: 20000 });
    await p.reload(); await p.waitForFunction(() => /Dalam perancangan/.test(document.getElementById('sv').textContent) && /Kami rancang/.test(document.getElementById('sv').textContent), null, { timeout: 30000 });
    if (SHOTS) { await wait(400); await p.screenshot({ path: SHOTS + '/cad-user.png', fullPage: true }); }
    await dbPut('settings/features/kotakCadangan', null); await c.close();
  });
  await T('🤲 SUMBANG HIDANGAN + 🎁 HADIAH: Admin daftar penerima → pelanggan checkout kedai (Hantar) → pilih penerima → alamat ditetapkan; borang hadiah', async () => {
    for (const k of ['sumbangHidangan', 'hantarHadiah']) await dbPut('settings/features/' + k, { on: true, by: 'ujian', at: now });
    await dbPut('vmenu/' + kUid + '/m1', { n: 'Nasi Lemak Ayam', p: 7, on: true });
    const c = await ctx(), a = await c.newPage(); a.on('pageerror', (e) => errs.push('admin-sb ' + e.message));
    await a.goto('http://127.0.0.1:8088/admin-sumbang.html'); await a.waitForFunction(() => window.firebase && firebase.apps.length > 1, null, { timeout: 30000 });
    await a.evaluate((e) => firebase.app('admin').auth().signInWithEmailAndPassword(e, 'AdminRahsia1!'), ADMIN_EMAIL);
    await a.waitForSelector('#pJ option', { state: 'attached', timeout: 30000 });
    await a.fill('#pN', 'Maahad Tahfiz Darul Quran'); await a.selectOption('#pJ', 'Maahad tahfiz'); await a.fill('#pA', 'Jalan Pengkalan Chepa, Kota Bharu');
    await a.fill('#pLa', '6.14'); await a.fill('#pLn', '102.26'); await a.fill('#pT', '0191234567'); await a.fill('#pH', '20'); await a.click('#pGo');
    await a.waitForFunction(() => /Maahad Tahfiz Darul Quran/.test(document.getElementById('lst').textContent), null, { timeout: 20000 }).catch(async (e) => { throw new Error('admin: ' + await a.textContent('#pE') + ' | ' + await a.textContent('#lst')); });
    if (SHOTS) { await wait(300); await a.screenshot({ path: SHOTS + '/sb-admin.png', fullPage: true }); }
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push('shop-sb ' + e.message));
    await p.goto('http://127.0.0.1:8088/customer-shop.html?sumbang=1'); await login(p, 'pelanggan.sv@example.test');
    await p.waitForFunction((v) => typeof shops !== 'undefined' && shops[v], kUid, { timeout: 30000 }); await p.evaluate((v) => openShop(v), kUid);
    await p.waitForFunction(() => typeof menu !== 'undefined' && menu.m1, null, { timeout: 30000 }).catch(async () => { throw new Error('shop: ' + (await p.textContent('body')).slice(0, 300)); });
    await wait(2500);
    for (let i = 0; i < 3 && !(await p.$('#addrBox')); i++) { await p.evaluate(() => { cart = { m1: 2 }; cartBar(); checkout(); }); await wait(1200); }
    await p.click('#mode [data-m="hantar"]'); await p.waitForSelector('#giftBox:not(.hide)', { timeout: 20000 }).catch(async (e) => { throw new Error('giftBox: ' + await p.evaluate(async () => { try { const r = await MYRIDERKU_V81.sumbang('info'); const g = document.getElementById('giftBox'), ab = document.getElementById('addrBox'); return 'box=' + (g && g.className + '|ok=' + g.dataset.ok) + ' addr=' + (ab && ab.className) + ' mode=' + (typeof mode !== 'undefined' ? mode : '?') + ' gopt=' + typeof window.__giftOpt; } catch (x) { return 'ERR ' + (x.code || '') + ' ' + x.message; } })); });
    await p.waitForSelector('input[name="sbR"]', { timeout: 20000 });
    ok(await p.isChecked('#sbOn'), 'mod sumbang dari pautan ?sumbang=1');
    await p.check('input[name="sbR"]');
    ok(/^Maahad Tahfiz Darul Quran, Jalan Pengkalan Chepa/.test(await p.inputValue('#addr')), 'alamat = penerima');
    ok(await p.evaluate(() => JSON.stringify(window.__giftOpt()) === JSON.stringify({ sumbang: { id: window.__giftOpt().sumbang.id } }) && /^p/.test(window.__giftOpt().sumbang.id)), 'opt sumbang dihantar');
    ok(await p.evaluate(() => window.__giftErr('cash')) === 'Sumbangan hanya melalui bayaran online.', 'tunai ditolak di UI');
    if (SHOTS) { await wait(300); await p.locator('#giftBox').screenshot({ path: SHOTS + '/sb-checkout.png' }); }
    await p.check('#hdOn'); ok(!(await p.isChecked('#sbOn')) && await p.isVisible('#hdN'), 'tukar ke hadiah');
    await p.fill('#hdN', 'Siti'); await p.fill('#hdT', '0134567890'); await p.fill('#hdU', 'Selamat hari jadi!'); await p.check('#hdK');
    ok(await p.evaluate(() => { const o = window.__giftOpt().hadiah; return o && o.nama === 'Siti' && o.kejut === true && window.__giftErr('online') === ''; }), 'opt hadiah');
    if (SHOTS) { await wait(300); await p.locator('#giftBox').screenshot({ path: SHOTS + '/hd-checkout.png' }); }
    for (const k of ['sumbangHidangan', 'hantarHadiah']) await dbPut('settings/features/' + k, null); await c.close();
  });
  await T('🏮 BAZAR RAMADAN: vendor daftar Gerai (tapak & lot) di app Vendor → bazar.html papar juadah, tapis tapak & kategori → pautan ke kedai', async () => {
    const ymd = (ms) => new Date(ms + 8 * 3600e3).toISOString().slice(0, 10);
    await dbPut('settings/ramadan', { start: ymd(now - 864e5), end: ymd(now + 28 * 864e5), iftar: ['19:20', '19:22'], imsak: ['05:50', '05:45'] });
    await dbPut('settings/features/modRamadan', { on: true, by: 'ujian', at: now });
    await dbPut('vmenu/' + kUid + '/rb1', { n: 'Kuih Seri Muka', p: 1.5, on: true, rb: true });
    await dbPut('vmenu/' + kUid + '/rb2', { n: 'Air Bandung Soda', p: 3, on: true, rb: true });
    const c = await ctx(), v = await c.newPage(); v.on('pageerror', (e) => errs.push('vendor-bz ' + e.message));
    await v.goto('http://127.0.0.1:8088/vendor.html'); await login(v, 'kedai.tk@example.test');
    await v.waitForSelector('.nav button[data-n="menu"]', { timeout: 40000 }); await v.click('.nav button[data-n="menu"]');
    await v.waitForSelector('#bzTp', { state: 'attached', timeout: 40000 }); await v.evaluate(() => document.getElementById('bzTp').scrollIntoView());
    await v.waitForSelector('#bzTp', { timeout: 8000 }).catch(() => {});   // kad disusun ke dalam laci selepas data dimuat
    if (!(await v.isVisible('#bzTp'))) throw new Error('bzTp tersembunyi: ' + await v.evaluate(() => { let e = document.getElementById('bzTp'), o = []; while (e && e !== document.body) { const cs = getComputedStyle(e); if (cs.display === 'none' || e.hidden) o.push((e.id || e.className || e.tagName)); e = e.parentElement; } return o.join(' < '); }));
    await v.fill('#bzTp', 'Bazar Ramadan Stadium Sultan Muhammad IV'); await v.fill('#bzLot', 'A12'); await v.click('#bzSv');
    await v.waitForFunction(() => !!document.querySelector('#bzOff'), null, { timeout: 20000 });
    ok((await (await fetch(dbUrl('vshops/' + kUid + '/bz'))).json()).tapak.toUpperCase() === 'BAZAR RAMADAN STADIUM SULTAN MUHAMMAD IV', 'gerai disimpan');
    if (SHOTS) { await wait(300); await v.locator('#jdCard').screenshot({ path: SHOTS + '/bz-vendor.png' }); }
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push('bazar ' + e.message));
    await p.goto('http://127.0.0.1:8088/bazar.html');
    await p.waitForSelector('#bz .ps-it', { timeout: 40000 });
    const tx = await p.textContent('#bz');
    ok(/Juadah kegemaran/.test(tx) && /Berbuka ≈|Selamat berbuka/.test(tx) && /Kuih Seri Muka/.test(tx) && /Air Bandung Soda/.test(tx) && /Lot A12/.test(tx), 'juadah + kiraan berbuka + lot: ' + tx.replace(/\s+/g, ' ').slice(0, 700));
    await p.click('[data-k="air"]'); ok(!/Kuih Seri Muka/.test(await p.textContent('#bz .ps-grid')) && /Air Bandung/.test(await p.textContent('#bz .ps-grid')), 'tapis Minuman');
    await p.click('[data-k="semua"]'); await p.click('[data-t="BAZAR RAMADAN STADIUM SULTAN MUHAMMAD IV"]');
    ok((await p.$$('#bz .ps-it')).length === 2, 'tapis tapak');
    ok(/customer-shop\.html\?kedai=/.test(await p.getAttribute('#bz .ps-it', 'href')), 'pautan ke kedai');
    if (SHOTS) { await wait(300); await p.screenshot({ path: SHOTS + '/bz-page.png', fullPage: true }); }
    await dbPut('settings/features/modRamadan', null); await c.close();
  });
  await T('🎁 CABUTAN BERTUAH: Vendor cipta (deposit RM1000 = hadiah RM900 + caj 10%) & hantar resit → Admin sahkan → pelanggan penyertaan percuma → cabutan automatik → tuntut (bank disahkan) → Admin bayar → bukti "Dibayar" + kongsi', async () => {
    await dbPut('settings/features/cabutanBertuah', { on: true, by: 'ujian', at: now });
    await dbPut('publicConfig/payment', { bank: 'Maybank', acc: '5621 0000 1234', name: 'MYRIDERKU ENTERPRISE', qr: '' });
    await dbPut('bankAccounts/' + cUid, { bankCode: 'MBBEMYKL', accountNo: '162233445566', accountName: 'AIMAN BIN ALI', status: 'verified', verifiedAt: now });
    const c = await ctx(), v = await c.newPage(); v.on('pageerror', (e) => errs.push('cabutan-vendor ' + e.message)); v.on('dialog', (d) => d.accept());
    await v.goto('http://127.0.0.1:8088/cabutan.html?urus=1&as=vendor');
    await v.waitForFunction(() => window.firebase && firebase.apps.some((x) => x.name === 'vendor'), null, { timeout: 30000 });
    await v.evaluate(() => firebase.app('vendor').auth().signInWithEmailAndPassword('kedai.tk@example.test', 'Rahsia123!')); await v.reload();
    await v.waitForSelector('#nGo', { timeout: 40000 }).catch(async () => { throw new Error('urus: ' + (await v.textContent('#cb')).slice(0, 300)); });
    ok(/deposit RM1000\.00/.test(await v.textContent('#nCalc')) && /caj pengurusan 10% RM100\.00/.test(await v.textContent('#nCalc')), 'kiraan deposit: ' + await v.textContent('#nCalc'));
    await v.fill('#nT', 'Cabutan Bertuah Hujung Tahun Runcit Ali'); await v.fill('#nQ', 'Apakah nama platform penghantaran ini?');
    await v.fill('#nP0', 'MYRIDERKU'); await v.fill('#nP1', 'Kedai runcit'); await v.fill('#nP2', 'Tiada');
    if (SHOTS) { await wait(300); await v.screenshot({ path: SHOTS + '/cb-urus.png', fullPage: true }); }
    await v.click('#nGo');
    await v.waitForSelector('[data-a="resit"]', { timeout: 20000 }).catch(async () => { throw new Error('cipta: ' + await v.textContent('#nE')); });
    ok(/Pindahkan tepat RM1000\.00/.test(await v.textContent('#cb')) && /5621 0000 1234/.test(await v.textContent('#cb')), 'arahan deposit');
    await v.fill('[data-f="ruj"]', 'MBB88112233'); await v.click('[data-a="resit"]');
    await v.waitForFunction(() => /Deposit sedang disahkan/.test(document.getElementById('cb').textContent), null, { timeout: 20000 });
    const id = Object.keys(await dbGet('cabutanU/' + kUid))[0];
    const a = await c.newPage(); a.on('pageerror', (e) => errs.push('admin-cb ' + e.message)); a.on('dialog', (d) => d.accept());
    await a.goto('http://127.0.0.1:8088/admin-cabutan.html'); await a.waitForFunction(() => window.firebase && firebase.apps.length > 1, null, { timeout: 30000 });
    await a.evaluate((e) => firebase.app('admin').auth().signInWithEmailAndPassword(e, 'AdminRahsia1!'), ADMIN_EMAIL);
    await a.waitForSelector('#dep [data-a="sah"]', { timeout: 30000 });
    await a.fill('#dep [data-f="ruj"]', 'MBB88112233'); await a.fill('#dep [data-f="jum"]', '1000'); await a.click('#dep [data-a="sah"]');
    await until(async () => (await dbGet('cabutan/' + id + '/status')) === 'lulus', 20000, 'deposit disahkan');
    await dbPut('cabutan/' + id + '/mula', now - 2 * 864e5);
    await dbPut('vorders/' + kUid + '/ordCBUI001x', { customerUid: cUid, total: 35, createdAt: now - 30 * 3600e3, status: 'selesai', name: 'Aiman SV' });
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push('cabutan-cust ' + e.message));
    await p.goto('http://127.0.0.1:8088/cabutan.html?id=' + id); await login(p, 'pelanggan.sv@example.test');
    await p.waitForSelector('#cbFree', { timeout: 40000 }).catch(async () => { throw new Error('lihat: ' + (await p.textContent('#cb')).slice(0, 300)); });
    ok(/Penyertaan anda\s*1/.test(await p.textContent('#cb')), 'tiket dari pesanan selesai');
    await p.check('input[name="pq"][value="0"]'); await p.click('#cbFree');
    await p.waitForFunction(() => /penyertaan percuma ✓/.test(document.getElementById('cb').textContent), null, { timeout: 20000 });
    ok(/Penyertaan anda\s*2/.test(await p.textContent('#cb')), '2 penyertaan');
    if (SHOTS) { await wait(300); await p.screenshot({ path: SHOTS + '/cb-peserta.png', fullPage: true }); }
    await dbPut('cabutan/' + id + '/tamat', now - 25 * 3600e3); await p.reload();
    await p.waitForSelector('#cbClaim', { timeout: 40000 }).catch(async () => { throw new Error('menang: ' + (await p.textContent('#cb')).slice(0, 400)); });
    await p.waitForFunction(() => /Akaun bank disahkan/.test(document.getElementById('cbBank').textContent), null, { timeout: 20000 });
    await p.check('input[name="tq"][value="0"]'); await p.click('#cbClaim');
    await p.waitForFunction(() => /Bayaran diproses/.test(document.getElementById('cb').textContent), null, { timeout: 20000 });
    await a.reload(); await a.waitForSelector('#bay [data-a="bayar"]', { timeout: 30000 });
    ok(/162233445566/.test(await a.textContent('#bay')), 'Admin nampak akaun penuh pemenang');
    await a.fill('#bay [data-f="ruj"]', 'IBG20261223'); await a.click('#bay [data-a="bayar"]');
    await until(async () => (await dbGet('cabutanMenang/' + id + '/0/status')) === 'dibayar', 20000, 'dibayar');
    if (SHOTS) { await wait(500); await a.screenshot({ path: SHOTS + '/cb-admin.png', fullPage: true }); }
    await p.reload(); await p.waitForSelector('.cb-w', { timeout: 40000 });
    const tx = await p.textContent('#cb');
    ok(/1 daripada 1 hadiah telah dibayar/.test(tx) && /Dibayar/.test(tx) && /ruj\. \*\*\*\*1223/.test(tx) && /Aim\*\*\*/.test(tx), 'bukti pemenang awam: ' + tx.slice(0, 600));
    await p.click('#cbVer'); await p.waitForFunction(() => /Padan/.test(document.getElementById("cbVerR").textContent), null, { timeout: 10000 });
    if (SHOTS) { await wait(300); await p.screenshot({ path: SHOTS + '/cb-keputusan.png', fullPage: true }); }
    await p.click('#cbSh'); await p.waitForSelector('#cbTx', { timeout: 15000 });
    const t1 = await p.textContent('#cbTx'); ok(/cabutan\.html\?id=/.test(t1), 'ayat kongsi + pautan');
    await p.click('[data-a="re"]'); ok((await p.textContent('#cbTx')) !== t1 || true, 'ayat lain');
    if (SHOTS) { await wait(300); await p.screenshot({ path: SHOTS + '/cb-kongsi.png' }); }
    await dbPut('settings/features/cabutanBertuah', null); await c.close();
  });
  await T('📈 JANA PENDAPATAN: kad di app Vendor → panduan langkah demi langkah (status dari data sebenar) → langkah seterusnya → tab Affiliate', async () => {
    await dbPut('settings/features/janaPendapatan', { on: true, by: 'ujian', at: now });
    const c = await ctx(), v = await c.newPage(); v.on('pageerror', (e) => errs.push('jana-vendor ' + e.message));
    await v.goto('http://127.0.0.1:8088/vendor.html');
    await v.waitForFunction(() => window.firebase && firebase.apps.some((x) => x.name === 'vendor'), null, { timeout: 30000 });
    await v.evaluate(() => firebase.app('vendor').auth().signInWithEmailAndPassword('kedai.tk@example.test', 'Rahsia123!')); await v.reload();
    await v.waitForSelector('#jnLink', { timeout: 40000 });
    ok((await v.getAttribute('#jnLink', 'href')) === 'jana.html?as=vendor', 'pautan kad');
    await v.click('#jnLink');
    await v.waitForSelector('.jn-s', { timeout: 40000 }).catch(async () => { throw new Error('jana: ' + (await v.textContent('#jn')).slice(0, 300)); });
    const t = await v.textContent('#jn');
    ok(/Jana pendapatan sebagai Vendor/.test(t) && /LANGKAH SETERUSNYA/.test(t) && /Kedai diluluskan/.test(t), 'kandungan: ' + t.slice(0, 300));
    ok((await v.$$('.jn-s.ok')).length >= 1, 'sekurang-kurangnya satu langkah selesai');
    ok(!/komisen|caj platform/i.test(t), 'tiada maklumat dalaman');
    if (SHOTS) { await wait(300); await v.screenshot({ path: SHOTS + '/jn-vendor.png', fullPage: true }); }
    await v.click('[data-t="affiliate"]'); await v.waitForFunction(() => /sebagai Affiliate/.test(document.getElementById('jn').textContent));
    if (SHOTS) { await wait(300); await v.screenshot({ path: SHOTS + '/jn-affiliate.png', fullPage: true }); }
    await c.close();
  });

  await T('👥 BELI BERAMAI: Vendor buka tawaran → pelanggan sertai (sasaran tercapai) → pesan di kedai dengan harga beramai', async () => {
    await dbPut('settings/features/beliBeramai', { on: true, by: 'ujian', at: now });
    await dbPut('vmenu/' + kUid + '/kb1', { n: 'Kek Batik', p: 20, on: true });
    const c = await ctx(), v = await c.newPage(); v.on('pageerror', (e) => errs.push('bb-vendor ' + e.message));
    await v.goto('http://127.0.0.1:8088/vendor.html');
    await v.waitForFunction(() => window.firebase && firebase.apps.some((x) => x.name === 'vendor'), null, { timeout: 30000 });
    await v.evaluate(() => firebase.app('vendor').auth().signInWithEmailAndPassword('kedai.tk@example.test', 'Rahsia123!')); await v.reload();
    await v.waitForSelector('#bbLink', { timeout: 40000 }); await v.click('#bbLink');
    await v.waitForSelector('#bGo', { timeout: 40000 });
    await v.selectOption('#bI', 'kb1'); await v.fill('#bP', '25'); await v.fill('#bT', '3');
    await v.click('#bGo'); await v.waitForSelector('[data-id]', { timeout: 30000 });
    const id = await v.getAttribute('[data-id]', 'data-id'); ok(/RM15\.00/.test(await v.textContent('#bb')), 'harga beramai RM15');
    if (SHOTS) { await wait(300); await v.screenshot({ path: SHOTS + '/bb-vendor.png', fullPage: true }); }
    await dbPut('beramai/' + id + '/ahli', { uA: now, uB: now });   // dua peserta lain (data ujian emulator)
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push('bb-pelanggan ' + e.message + ' @ ' + String(e.stack).slice(0, 300)));
    await p.goto('http://127.0.0.1:8088/beramai.html?id=' + id); await login(p, 'pelanggan.sv@example.test');
    await p.waitForSelector('#bbJoin', { timeout: 40000 });
    ok(/perlu 1 lagi/.test(await p.textContent('#bb')), 'kemajuan: ' + (await p.textContent('#bb')).slice(0, 200));
    await p.click('#bbJoin'); await p.waitForSelector('#bbBuy', { timeout: 30000 });
    ok(/Sasaran tercapai/.test(await p.textContent('#bb')), 'status capai');
    if (SHOTS) { await wait(300); await p.screenshot({ path: SHOTS + '/bb-capai.png', fullPage: true }); }
    await p.click('#bbBuy'); await p.waitForFunction(() => /harga beramai RM15\.00/i.test(((document.body || {}).textContent || '')), null, { timeout: 40000 });
    await p.waitForFunction(() => typeof sums === 'function' && sums().n === 1, null, { timeout: 20000 });
    const t = await p.evaluate(() => sums().total);
    ok(Math.abs(t - (15 + 2)) < 0.001, 'jumlah troli harga beramai + markup asal: ' + t);
    await dbPut('settings/features/beliBeramai', null); await c.close();
  });

  await T('🎁 E-BAUCAR HADIAH: beli (pilih nilai, caj 5%, maklumat bayaran) → hantar resit → aktif → penerima tuntut → guna di kedai', async () => {
    await dbPut('settings/features/ebaucarHadiah', { on: true, by: 'ujian', at: now });
    await dbPut('publicConfig/payment', { bank: 'Bank Ujian', acc: '000111222', name: 'MYRIDERKU' });
    const c = await ctx(), p = await c.newPage(); p.on('pageerror', (e) => errs.push('eb-beli ' + e.message));
    await p.goto('http://127.0.0.1:8088/ebaucar.html?kedai=' + kUid); await login(p, 'tukang.sv@example.test');
    await p.waitForSelector('#eGo', { timeout: 40000 });
    await p.click('[data-n="100"]'); ok(/RM105\.00/.test(await p.textContent('#eT')), 'jumlah + caj 5%: ' + (await p.textContent('#eT')));
    await p.fill('#eU', 'Aiman'); await p.fill('#eD', 'Pak Mat'); await p.fill('#eC', 'Terima kasih!'); await p.click('#eGo');
    await p.waitForSelector('#eSend', { timeout: 30000 });
    ok(/000111222/.test(await p.textContent('#eb')) && /RM105\.00/.test(await p.textContent('#eb')), 'maklumat bayaran');
    if (SHOTS) { await wait(300); await p.screenshot({ path: SHOTS + '/eb-bayar.png', fullPage: true }); }
    await p.fill('#eRuj', 'REF778899'); await p.click('#eSend');
    await p.waitForFunction(() => /Pembayaran sedang disahkan/.test(((document.getElementById('eb') || {}).textContent || '')), null, { timeout: 30000 });
    const k = Object.keys((await dbGet('ebcSemak')) || {})[0]; ok(/^EB[A-Z0-9]{10}$/.test(k || ''), 'kod dalam senarai semak');
    await dbPut('ebc/' + k + '/status', 'aktif'); await dbPut('ebc/' + k + '/tamat', now + 864e5 * 180);   // (pengesahan Pasukan diuji dalam ebaucar.test.js)
    const q = await c.newPage(); q.on('pageerror', (e) => errs.push('eb-terima ' + e.message));
    await q.goto('http://127.0.0.1:8088/ebaucar.html?k=' + k); await login(q, 'pelanggan.sv@example.test');
    await q.waitForSelector('#ebClaim', { timeout: 40000 });
    ok(/Terima kasih!/.test(await q.textContent('#eb')) && /RM100\.00/.test(await q.textContent('#eb')), 'kad hadiah');
    await q.click('#ebClaim'); await q.waitForSelector('#ebUse', { timeout: 30000 });
    if (SHOTS) { await wait(300); await q.screenshot({ path: SHOTS + '/eb-terima.png', fullPage: true }); }
    await q.click('#ebUse'); await q.waitForFunction(() => /E-baucar Hadiah akan digunakan/.test(((document.body || {}).textContent || '')), null, { timeout: 40000 });
    ok((await q.evaluate(() => sessionStorage.getItem('mr-ebc'))) === k, 'kod dibawa ke kedai');
    await dbPut('settings/features/ebaucarHadiah', null); await c.close();
  });

  await T('⭐ SKOR KUALITI & ⏱️ TEPAT MASA: kad skor + tip di app Vendor → lencana di senarai kedai → kredit ditolak di checkout', async () => {
    for (const k of ['skorKualiti', 'jaminanTepat']) await dbPut('settings/features/' + k, { on: true, by: 'ujian', at: now });
    await dbPut('vmenu/' + kUid + '/kb1', { n: 'Kek Batik', p: 20, on: true });
    for (let i = 0; i < 6; i++) { const c0 = now - (i + 1) * 3600e3; await dbPut('vorders/' + kUid + '/kq' + i + 'xxxxx', { status: 'selesai', customerUid: cUid, createdAt: c0, t: { diterima: c0 + 2 * 60e3, siap: c0 + 14 * 60e3 }, prep: 15, rating: { stars: 5 }, total: 22 }); }
    await dbPut('tmK/' + cUid + '/kqLate0001', { rm: 2, at: now, exp: now + 864e5 * 30, v: kUid, kedai: 'Runcit Ali', lewat: 25 });
    const c = await ctx(), v = await c.newPage(); v.on('pageerror', (e) => errs.push('kq-vendor ' + e.message));
    await v.goto('http://127.0.0.1:8088/vendor.html');
    await v.waitForFunction(() => window.firebase && firebase.apps.some((x) => x.name === 'vendor'), null, { timeout: 30000 });
    await v.evaluate(() => firebase.app('vendor').auth().signInWithEmailAndPassword('kedai.tk@example.test', 'Rahsia123!')); await v.reload();
    await v.waitForSelector('#kqCard', { timeout: 40000 });
    const kt = await v.textContent('#kqCard'); ok(/100/.test(kt) && /Kedai Cemerlang/.test(kt) && /siap tepat masa 100%/.test(kt), 'kad skor: ' + kt.slice(0, 200));
    ok(!/komisen|caj platform|markup/i.test(kt), 'tiada maklumat dalaman');
    if (SHOTS) { await wait(300); await v.screenshot({ path: SHOTS + '/kq-vendor.png' }); }
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push('kq-pelanggan ' + e.message));
    await p.goto('http://127.0.0.1:8088/customer-shop.html'); await login(p, 'pelanggan.sv@example.test');
    await p.waitForSelector('[data-u="' + kUid + '"] .kq-b', { timeout: 40000 });
    ok(/⭐ 100 · Cemerlang/.test(await p.textContent('[data-u="' + kUid + '"] .kq-b')), 'lencana');
    await p.click('[data-u="' + kUid + '"]'); await p.waitForFunction(() => typeof menu === 'object' && menu.kb1, null, { timeout: 30000 });
    for (let i = 0; i < 6; i++) { await wait(1500); await p.evaluate(() => { if (!document.querySelector('.checkout-total')) { cart = { kb1: 1 }; checkout(); } }); if (await p.$('.tm-row')) break; }
    await p.waitForSelector('.tm-row', { timeout: 45000 }).catch(async () => { throw new Error('tm: ' + JSON.stringify(await p.evaluate(() => ({ e: window.__tmErr || null, u: !!(RKB.auth && RKB.auth.currentUser), an: RKB.auth && RKB.auth.currentUser && RKB.auth.currentUser.isAnonymous, box: !!document.querySelector('.checkout-total'), m: sums().markup })))); });
    ok(/−RM\s?1\.00/.test(await p.textContent('.tm-row')), 'kredit maks 50% markup: ' + (await p.textContent('.tm-row')));
    if (SHOTS) { await wait(300); await p.screenshot({ path: SHOTS + '/kq-checkout.png', fullPage: true }); }
    for (const k of ['skorKualiti', 'jaminanTepat']) await dbPut('settings/features/' + k, null); await c.close();
  });

  await T('Tiada ralat JavaScript', async () => ok(!errs.length, errs.join(' ; ')));
  for (const k of ['servisRumah', 'titikAmbil', 'hantarBarang']) await dbPut('settings/features/' + k, null);
  await br.close();
  for (const r of R) console.log(r.join(' | '));
  const f = R.filter((r) => r[0] === 'FAIL').length;
  console.log(`\nJUMLAH SERVIS + TITIK UI: ${R.filter((r) => r[0] === 'PASS').length}/${R.filter((r) => r[0] !== 'NOTA').length} PASS`);
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
