/* Ujian pelayar ADMIN PRO (Command Centre) — emulator Auth+RTDB+Functions, projek demo-myriderku (TIADA produksi).
   Log masuk, KPI daripada data sebenar, Perlu Tindakan, navigasi 7 kategori, AKAN DATANG dikunci, carta, peta, jadual transaksi/Billplz/audit,
   carian, mod gelap, laci mudah alih, bukan Admin ditolak.
   Jalankan: firebase emulators:exec --only auth,database,functions --project demo-myriderku "node functions/tests/adminpro-ui.emulator.js" */
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = process.env.ROOT || path.join(__dirname, '..', '..'), FB = process.env.FIREBASE_SDK_DIR, SHOTS = process.env.SHOTS || '', LF = process.env.LEAFLET_DIR || '', MC = process.env.MC_DIR || '';
const NS = 'demo-myriderku', PROJ = 'demo-myriderku', ADMIN_EMAIL = 'mnhzuan@gmail.com';
const R = []; const T = async (n, f) => { try { await f(); R.push(['PASS', n]); } catch (e) { R.push(['FAIL', n, String(e && e.message || e).split('\n').slice(0, 6).join(' ~ ').slice(0, 700)]); } };
const ok = (c, m) => { if (!c) throw new Error(m || 'assert'); };
http.createServer((q, s) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, u === '/' ? 'index.html' : u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
  const t = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' }[path.extname(f)] || 'application/octet-stream'; s.writeHead(200, { 'content-type': t }); fs.createReadStream(f).pipe(s); }).listen(8088);
const cfgPatch = `;(function(){window.RKB_CFG.apiUrl='';var C=window.RKB_CFG.firebase;C.projectId='${PROJ}';C.databaseURL='https://${NS}.firebaseio.com';C.authDomain='localhost';window.MYRIDERKU_FN_BASE='http://127.0.0.1:5001/${PROJ}/asia-southeast1/';
var o=firebase.initializeApp.bind(firebase);firebase.initializeApp=function(c,n){var a=o(c,n);try{a.auth().useEmulator('http://127.0.0.1:9099',{disableWarnings:true})}catch(e){}try{a.database&&a.database().useEmulator('127.0.0.1',9000)}catch(e){}try{a.functions('asia-southeast1').useEmulator('127.0.0.1',5001)}catch(e){};return a}})();`;
const dbUrl = (p) => `http://127.0.0.1:9000/${p}.json?ns=${NS}&access_token=owner`;
const dbPatch = async (v) => fetch(dbUrl(''), { method: 'PATCH', body: JSON.stringify(v) });
const authApi = (ep, b) => fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/${ep}?key=fake`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify(b) }).then((r) => r.json());
async function mkUser(email, pw) { const r = await authApi('accounts:signUp', { email, password: pw }); await fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/${PROJ}/accounts:update`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ localId: r.localId, emailVerified: true }) }); return r.localId; }

(async () => {
  { const r = await fetch(`http://127.0.0.1:9000/.settings/rules.json?ns=${NS}`, { method: 'PUT', headers: { authorization: 'Bearer owner' }, body: fs.readFileSync(ROOT + '/rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8') }); if (!r.ok) throw new Error('rules ' + r.status); }
  await mkUser(ADMIN_EMAIL, 'AdminRahsia1!'); await mkUser('pelanggan.pro@example.test', 'Rahsia123!');
  const now = Date.now(), MIN = 60000, DAY = 864e5;
  const orders = {};
  for (let i = 0; i < 14; i++) orders['oh' + i] = { ref: 'RKB-H' + i, status: 'selesai', price: 10 + i, createdAt: now - i * DAY - 3600e3, t: { selesai: now - i * DAY - 1800e3 } };
  Object.assign(orders, {
    ow: { ref: 'RKB-WAIT', status: 'baru', createdAt: now - 14 * MIN, service: 'Hantar Barang', name: 'Aiman', km: 3.2, pick: { lat: 3.1455, lng: 101.6955, addr: 'Jalan Ambil 1' }, drop: { lat: 3.16, lng: 101.71, addr: 'Jalan Hantar 2' } },
    oa: { ref: 'RKB-JALAN', status: 'diambil', riderUid: 'R1', pick: { lat: 3.13, lng: 101.68, addr: 'Kedai A' }, drop: { lat: 3.12, lng: 101.66, addr: 'Rumah B' }, createdAt: now - 20 * MIN, t: { diterima: now - 19 * MIN, diambil: now - 9 * MIN }, name: 'Siti' },
  });
  const ledger = {};
  for (let i = 0; i < 14; i++) ledger['L' + i] = { kind: 'platform_fare', account: 'platform', amountSen: 200 + i * 10, at: now - i * DAY - 1800e3, orderId: 'oh' + i, status: 'recorded' };
  Object.assign(ledger, { LR: { kind: 'rider_earning', account: 'rider:R1', amountSen: 790, at: now - 1800e3, orderId: 'oh0', status: 'applied', appliedAt: now }, LZ: { kind: 'payment_in', account: 'platform', amountSen: 1500, at: now - 3 * DAY, orderId: 'PROCARI99', status: 'recorded', note: 'FPX' } });
  await dbPatch({
    customers: { C1: { name: 'Aiman', createdAt: now - MIN }, C2: { name: 'Siti', createdAt: now - 2 * DAY } },
    riders: { R1: { approved: true, name: 'Hakim', online: true, t: now, lat: 3.139, lng: 101.687, heading: 45, spd: 28, createdAt: now - 30 * DAY }, R4: { approved: true, name: 'Lama Sekali', online: true, t: now - 5 * MIN, lat: 3.10, lng: 101.62, createdAt: now - 30 * DAY }, R3: { approved: true, name: 'Faris Bebas', phone: '0123456789', plate: 'WXY1234', online: true, t: now, lat: 3.150, lng: 101.700, heading: 90, spd: 0, createdAt: now - 30 * DAY }, R2: { name: 'Rider Baharu', plate: 'VBX1', createdAt: now - 5 * MIN } },
    vendors: { V1: { approved: true, shop: 'Kedai Aktif', createdAt: now - 30 * DAY } },
    orders, ledger,
    reports: { p1: { type: 'sos', ref: 'RKB-JALAN', msg: 'Kemalangan kecil', t: now - 2 * MIN } },
    refundQueue: { pay1: { state: 'needed', orderId: 'ob', amountSen: 1500, at: now - MIN } },
    payments: { pay1: { purpose: 'order', orderId: 'ob', uid: 'C1', amountSen: 1500, feeSen: 100, status: 'paid', billId: 'billSAH1', createdAt: now - 50 * MIN, refund: { state: 'needed' } } },
    hazards: { h1: { lat: 3.142, lng: 101.69, type: 'aes', label: 'Kamera AES Jalan Ujian', limit: 90 } },
    adminLogs: { a1: { type: 'feature', feature: 'topup', from: false, to: true, at: now - MIN, by: 'adminuid' } },
  });

  const br = await chromium.launch(); const errs = [];
  async function ctx(mobile, dark) {
    const c = await br.newContext(Object.assign({ serviceWorkers: 'block', colorScheme: dark ? 'dark' : 'light', deviceScaleFactor: SHOTS ? 2 : 1 }, mobile ? { isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } } : { viewport: { width: 1440, height: 900 }, geolocation: { latitude: 3.1, longitude: 101.6 }, permissions: ['geolocation'] }));
    await c.addInitScript(() => { try { localStorage.setItem('mrk-admin-ng', JSON.stringify(['COMMAND CENTRE', 'PENGURUSAN PENGGUNA', 'PENGURUSAN OPERASI', 'KEWANGAN', 'MARKETPLACE', 'ANALYTICS & REPORTS', 'SYSTEM CONTROL'])); } catch (_) {} });   // menu berlaci: buka semua kumpulan
    await c.route('https://www.gstatic.com/firebasejs/**', (r) => { const f = FB + r.request().url().split('/').pop(); fs.existsSync(f) ? r.fulfill({ path: f, contentType: 'text/javascript' }) : r.fulfill({ status: 404, body: '' }); });
    await c.route('https://cdnjs.cloudflare.com/ajax/libs/leaflet/**', (r) => { const f = LF + '/' + r.request().url().split('/').pop().replace('.min.', '.'); LF && fs.existsSync(f) ? r.fulfill({ path: f, contentType: f.endsWith('.css') ? 'text/css' : 'text/javascript' }) : r.abort(); });
    await c.route('**/firebase-config.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(ROOT + '/firebase-config.js', 'utf8') + cfgPatch }));
    await c.route('https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/**', (r) => { const f = MC + '/' + r.request().url().split('/').pop(); MC && fs.existsSync(f) ? r.fulfill({ path: f, contentType: f.endsWith('.css') ? 'text/css' : 'text/javascript' }) : r.abort(); });
    await c.route('https://router.project-osrm.org/**', (r) => { const m = r.request().url().match(/driving\/([\d.-]+),([\d.-]+);([\d.-]+),([\d.-]+)/); const a = [+m[1], +m[2]], b = [+m[3], +m[4]];
      r.fulfill({ json: { routes: [{ geometry: { type: 'LineString', coordinates: [a, [a[0], (a[1] + b[1]) / 2], [b[0], (a[1] + b[1]) / 2], b] } }] } }); });
    await c.route('https://api.open-meteo.com/**', (r) => r.fulfill({ json: { current: { time: '2026-12-19T12:00', temperature_2m: 31.4, precipitation: 0, weather_code: 1, wind_speed_10m: 9 } } }));
    await c.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => /^https:\/\/(www\.gstatic\.com\/firebasejs|cdnjs\.cloudflare\.com\/ajax\/libs\/leaflet(\.markercluster)?|router\.project-osrm\.org|api\.open-meteo\.com)\//.test(r.request().url()) ? r.fallback() : r.abort());
    return c;
  }
  const shot = async (p, n) => { if (SHOTS) { await p.waitForTimeout(600); await p.screenshot({ path: SHOTS + '/' + n + '.png' }); } };

  /* ---------- Desktop ---------- */
  const cd = await ctx(false, false), pd = await cd.newPage(); pd.on('pageerror', (e) => errs.push('desktop :: ' + e.message));
  await T('Tanpa log masuk → borang log masuk Admin Pro (data tidak dimuat)', async () => {
    await pd.goto('http://127.0.0.1:8088/admin-pro.html'); await pd.waitForSelector('#gate:not(.hide)', { timeout: 30000 });
    ok(await pd.isHidden('#shell'), 'shell tersembunyi');
  });
  await T('Kata laluan salah → mesej jelas', async () => {
    await pd.fill('#em', ADMIN_EMAIL); await pd.fill('#pw', 'salah123'); await pd.click('#go');
    await pd.waitForFunction(() => document.getElementById('lerr').textContent.length > 0, null, { timeout: 15000 });
    ok(/salah/i.test(await pd.textContent('#lerr')), await pd.textContent('#lerr'));
  });
  await T('Log masuk Admin → Dashboard: KPI daripada data sebenar', async () => {
    await pd.fill('#pw', 'AdminRahsia1!'); await pd.click('#go');
    await pd.waitForSelector('.kpi .v:not(.skel)', { timeout: 30000 }); await pd.waitForSelector('.act', { timeout: 30000 });
    const txt = await pd.evaluate(() => [...document.querySelectorAll('.kpi')].map((k) => k.innerText.replace(/\s+/g, ' ')).join(' || '));
    ok(/Tempahan hari ini 3 /.test(txt), 'tempahan hari ini: ' + txt);        // oh0 + ow + oa
    ok(/Rider online 2 /.test(txt) && /Pelanggan berdaftar 2 /.test(txt) && /Vendor aktif 1 /.test(txt), txt);
    ok(/Pendapatan MYRIDERKU hari ini RM\s?2\.00/.test(txt), 'hasil: ' + txt);
    ok(/Selesai hari ini 1 /.test(txt) && /Sedang berjalan 1 /.test(txt), txt);
  });
  await T('Perlu Tindakan: SOS, refund, menunggu Rider, Rider baharu → pautan modul betul; loceng menunjukkan jumlah', async () => {
    const acts = await pd.$$eval('.act', (a) => a.map((x) => [x.dataset.act, x.querySelector('.n').textContent, x.getAttribute('href')]));
    const m = Object.fromEntries(acts.map((a) => [a[0], a]));
    ok(m.sos && m.sos[1] === '1' && m.refund[2] === 'admin-kewangan.html#rfCard' && m.wait && (!m.rider || m.rider[2] === 'admin.html?tab=rider&f=wait'), JSON.stringify(acts));
    ok(!m.vendor && !m.fraud, 'perkara kosong tidak dipaparkan di dashboard');
    if (m.rider) ok(await pd.$eval('#nav a[data-k="rider"]', (e) => e.getAttribute('href')) === 'admin.html?tab=rider&f=wait', 'menu Rider bernombor → terus ke tapisan Menunggu');
    ok((await pd.textContent('#bell .dot')) === String(acts.reduce((s, a) => s + +a[1], 0)), 'loceng');
  });
  await T('Carta 7/30 hari & peta Rider online dipaparkan', async () => {
    ok(await pd.$('#c1 svg rect.b') && await pd.$('#c2 svg path'), 'carta');
    ok(await pd.$('#map .leaflet-interactive') || !LF, 'penanda Rider');
    await shot(pd, 'pro-dashboard');
    await pd.click('#rg [data-r="30"]'); ok(await pd.$eval('#rg [data-r="30"]', (b) => b.classList.contains('on')), '30 hari');
    ok((await pd.$$('#c1 svg text')).length > 5, 'paksi');
  });
  await T('Navigasi 7 kategori; modul sedia ada dipautkan; fungsi belum dibina DIKUNCI (AKAN DATANG, tiada pautan)', async () => {
    const g = await pd.$$eval('.grp', (x) => x.map((e) => e.textContent));
    ok(g.length === 7 && g[0] === 'COMMAND CENTRE' && g[6] === 'SYSTEM CONTROL', g.join());
    const soon = await pd.$$eval('.it.soon', (x) => x.map((e) => [e.tagName, e.textContent]));
    ok(soon.length === 3 && soon.every((s) => s[0] === 'DIV' && /AKAN DATANG/.test(s[1])), JSON.stringify(soon));
    const links = await pd.$$eval('a.it', (x) => x.map((e) => e.getAttribute('href')));
    for (const h of links) if (!h.startsWith('#') && !/^https:/.test(h)) { const f = h.split(/[?#]/)[0]; ok(fs.existsSync(path.join(ROOT, f)), 'fail tiada: ' + f); }
    ok(links.includes('admin-kewangan.html#k1card') && links.includes('#radar'), 'pautan utama');
  });
  await T('Admin klasik: ?tab=rider membuka tab Rider terus', async () => {
    const p2 = await cd.newPage(); await p2.goto('http://127.0.0.1:8088/admin.html?tab=rider');
    const on = await p2.waitForSelector('#mtabs .tab.on[data-t="rider"]', { timeout: 30000 }).then(() => true, () => false);
    await p2.close(); ok(on, 'tab Rider tidak aktif');
  });
  await T('Transaksi: jadual ledger, label Bahasa Melayu, tapis jenis, cari, susun, CSV', async () => {
    await pd.click('a.it[href="#transaksi"]'); await pd.waitForSelector('#tbx tbody tr td[data-l]', { timeout: 30000 });
    ok((await pd.textContent('#ttl')).startsWith('Transaksi'), 'tajuk');
    ok(/Rekod 1–16 daripada 16/.test(await pd.textContent('[data-pi]')), await pd.textContent('[data-pi]'));
    ok(/Komisen MYRIDERKU/.test(await pd.textContent('#tbx tbody')), 'label');
    await pd.selectOption('[data-f="kind"]', 'rider_earning'); ok((await pd.$$('#tbx tbody tr')).length === 1 && /Hakim/i.test(await pd.textContent('#tbx tbody')), 'tapis');
    await pd.selectOption('[data-f="kind"]', '');
    await pd.click('th[data-k="amountSen"]'); const first = await pd.textContent('#tbx tbody tr td.num'); ok(/RM\s?15\.00/.test(first), 'susun ' + first);
    const [dl] = await Promise.all([pd.waitForEvent('download'), pd.click('[data-csv]')]);
    const csv = fs.readFileSync(await dl.path(), 'utf8'); ok(csv.split('\r\n').length === 17 && /Jenis/.test(csv), 'csv baris ' + csv.split('\r\n').length);
    await shot(pd, 'pro-transaksi');
  });
  await T('Carian atas: menu & no. pesanan', async () => {
    await pd.fill('#q', 'pengeluaran'); await pd.waitForSelector('#sres:not(.hide) button[data-h]');
    ok(/Pengeluaran/.test(await pd.textContent('#sres')), 'menu');
    await pd.fill('#q', 'PROCARI99'); await pd.waitForSelector('#sres button[data-tx]'); await pd.press('#q', 'Enter');
    await pd.waitForFunction(() => document.querySelectorAll('#tbx tbody tr').length === 1 && /PROCARI99/.test(document.querySelector('#tbx tbody').textContent), null, { timeout: 30000 });
  });
  await T('FPX/Billplz: bil dengan status & "Perlu dipulangkan"', async () => {
    await pd.click('a.it[href="#billplz"]'); await pd.waitForSelector('#tbx [data-sum] div', { state: 'detached', timeout: 5000 }).catch(() => {}); await pd.waitForFunction(() => /billSAH1/.test((document.querySelector('#tbx tbody') || {}).textContent || ''), null, { timeout: 30000 }); await pd.waitForSelector('#tbx tbody td[data-l]', { timeout: 30000 });
    const t = await pd.textContent('#tbx tbody'); ok(/billSAH1/.test(t) && /Perlu dipulangkan/.test(t) && /Aiman/i.test(t), t.slice(0, 200));
  });
  await T('Audit Log & Laporan Trend dipaparkan', async () => {
    await pd.click('a.it[href="#audit"]'); await pd.waitForFunction(() => /topup/.test((document.querySelector('#tbx tbody') || {}).textContent || ''), null, { timeout: 30000 }).catch(() => {}); await pd.waitForSelector('#tbx tbody td[data-l]', { timeout: 30000 });
    ok(/topup: false → true/.test(await pd.textContent('#tbx tbody')), 'audit');
    await pd.click('a.it[href="#analitik"]'); await pd.waitForSelector('#a4 svg', { timeout: 15000 });
    ok(/Tempahan 7 hari/.test(await pd.textContent('#view')), 'analitik'); await shot(pd, 'pro-analitik');
  });
  /* ---------- Radar Langsung ---------- */
  const RS = () => pd.evaluate(() => { const R = MRKRadar.state(); return { on: R.on, mk: Object.keys(R.mk).sort(), pins: Object.keys(R.pins), n: [...document.querySelectorAll('[data-n]')].map((e) => e.dataset.n + '=' + e.textContent).join(',') }; });
  await T('Radar: Rider aktif & bebas + pin pesanan menunggu + angka langsung daripada RTDB sebenar', async () => {
    await pd.click('a.it[href="#radar"]'); await pd.waitForFunction(() => window.MRKRadar && MRKRadar.state().mk && MRKRadar.state().loaded && Object.keys(MRKRadar.state().mk).length === 3, null, { timeout: 30000 });
    const s = await RS(); ok(s.mk.join() === 'R1,R3,R4' && s.pins.join() === 'ow', JSON.stringify(s));
    ok(s.n === 'online=2,bebas=1,tugas=1,wait=1,lama=1', s.n);
    ok((await pd.textContent('#ttl')).startsWith('Radar Langsung'), 'tajuk');
    ok(/RKB-WAIT · 1[45] min/.test(await pd.textContent('.rk-pin')), 'label pin');
  });
  await T('Radar: ikon berpusing ikut arah, warna ikut status, label nama · kelajuan', async () => {
    const r1 = await pd.$eval('[data-rider="R1"]', (e) => [e.className, e.querySelector('.rk-ar').style.transform, e.querySelector('.rk-l').textContent]);
    ok(/hantar/.test(r1[0]) && r1[1] === 'rotate(45deg)' && /^Hakim · 28 km\/j$/i.test(r1[2]), JSON.stringify(r1));
    const r3 = await pd.$eval('[data-rider="R3"]', (e) => [e.className, e.querySelector('.rk-ar').style.transform]);
    ok(/online/.test(r3[0]) && r3[1] === 'rotate(90deg)', JSON.stringify(r3));
  });
  await T('Radar: kemas kini masa nyata — Rider bergerak tanpa muat semula, jejak laluan terbina', async () => {
    await dbPatch({ 'riders/R1/lat': 3.1405, 'riders/R1/lng': 101.6895, 'riders/R1/heading': 120, 'riders/R1/t': Date.now() });
    await pd.waitForFunction(() => { const l = MRKRadar.state().mk.R1.getLatLng(); return Math.abs(l.lat - 3.1405) < 1e-6 && Math.abs(l.lng - 101.6895) < 1e-6; }, null, { timeout: 20000 });
    ok((await pd.$eval('[data-rider="R1"] .rk-ar', (e) => e.style.transform)) === 'rotate(120deg)', 'arah baharu');
    ok(await pd.waitForSelector('path.rk-trail', { timeout: 10000 }), 'jejak');
  });
  await T('Radar: tekan Rider → panel butiran (status, GPS, pesanan aktif, laluan) + Telefon/WhatsApp/Ikut', async () => {
    await pd.evaluate(() => MRKRadar.state().mk.R3.fire('click')); await pd.waitForSelector('.rk-pn.open', { timeout: 10000 });
    const t = await pd.textContent('.rk-pn'); ok(/Faris Bebas/i.test(t) && /WXY1234/i.test(t) && /bebas menerima tugasan/.test(t), t.slice(0, 200));
    ok((await pd.getAttribute('.rk-pn a[href^="tel:"]', 'href')) === 'tel:0123456789' && (await pd.getAttribute('.rk-pn a[href*="wa.me"]', 'href')) === 'https://wa.me/60123456789', 'telefon/wa');
    await pd.click('.rk-pn [data-follow]'); ok(/Sedang diikut/.test(await pd.textContent('.rk-pn [data-follow]')), 'ikut');
    await pd.evaluate(() => MRKRadar.state().mk.R1.fire('click')); await pd.waitForFunction(() => /RKB-JALAN/.test(document.querySelector('.rk-pn').textContent), null, { timeout: 10000 });
    ok((await pd.$$('.leaflet-overlay-pane path')).length >= 2, 'garis laluan pesanan aktif');
    await shot(pd, 'pro-radar-rider');
  });
  await T('Radar: tekan pin pesanan → masa menunggu, alamat, Rider bebas terdekat + pautan Tugaskan (aliran sedia ada)', async () => {
    await pd.evaluate(() => MRKRadar.state().pins.ow.fire('click')); await pd.waitForFunction(() => /RKB-WAIT/.test(document.querySelector('.rk-pn').textContent), null, { timeout: 10000 });
    const t = await pd.textContent('.rk-pn'); ok(/Jalan Ambil 1/.test(t) && /Faris Bebas · 0\.\d km/i.test(t) && !/Hakim/i.test(t), t.slice(0, 300));
    ok((await pd.getAttribute('.rk-pn .rk-acts a', 'href')) === 'admin.html?tab=order', 'tugaskan');
    await pd.click('.rk-pn [data-close]'); await pd.waitForSelector('.rk-pn:not(.open)', { state: 'attached' });
  });
  await T('Radar: tapisan status, togol pesanan menunggu, carian Rider/pesanan', async () => {
    await pd.click('[data-f] [data-v="lama"]'); await pd.waitForFunction(() => Object.keys(MRKRadar.state().mk).join() === 'R4');
    await pd.click('[data-f] [data-v="online"]'); await pd.waitForFunction(() => Object.keys(MRKRadar.state().mk).join() === 'R3');
    await pd.click('[data-f] [data-v="semua"]'); await pd.click('[data-t] [data-v="wait"]'); await pd.waitForFunction(() => Object.keys(MRKRadar.state().pins).length === 0);
    await pd.click('[data-t] [data-v="wait"]');
    await pd.fill('[data-q]', 'wxy'); await pd.waitForSelector('.rk-sr:not(.hide) button'); await pd.press('[data-q]', 'Enter');
    await pd.waitForFunction(() => /Faris Bebas/i.test(document.querySelector('.rk-pn.open') ? document.querySelector('.rk-pn').textContent : ''), null, { timeout: 10000 });
    await pd.fill('[data-q]', 'RKB-WAIT'); await pd.waitForSelector('.rk-sr:not(.hide) button[data-k="o"]'); await pd.press('[data-q]', 'Enter');
    await pd.waitForFunction(() => /Menunggu Rider/.test(document.querySelector('.rk-pn').textContent), null, { timeout: 10000 });
    await pd.click('.rk-pn [data-close]');
  });
  await T('Radar (ciri Peta asal): laluan jalan sebenar semua tugasan aktif + titik ambil/hantar, Kamera/AES, cuaca kawasan, umur isyarat', async () => {
    await pd.waitForSelector('path.rk-road', { state: 'attached', timeout: 15000 });
    ok((await pd.$$('path.rk-pd')).length >= 1, 'titik ambil/hantar');
    await pd.waitForSelector('[data-haz="h1"]', { timeout: 10000 });
    await pd.click('[data-t] [data-v="haz"]'); ok(!(await pd.$('[data-haz="h1"]')), 'togol kamera');
    await pd.click('[data-t] [data-v="haz"]'); await pd.waitForSelector('[data-haz="h1"]');
    await pd.waitForFunction(() => /Cerah berawan · 31°C/.test(document.querySelector('[data-wx]').textContent), null, { timeout: 15000 });
    await pd.click('[data-fit]'); await pd.waitForSelector('[data-rider="R4"] .rk-l', { timeout: 10000 });
    ok(/Lama · isyarat \d+ min lalu/.test(await pd.textContent('[data-rider="R4"] .rk-l')), await pd.textContent('[data-rider="R4"] .rk-l'));
    await pd.click('[data-t] [data-v="route"]'); await pd.waitForFunction(() => !document.querySelector('path.rk-road'));
    await pd.click('[data-t] [data-v="route"]'); await pd.waitForSelector('path.rk-road', { state: 'attached' });
    await shot(pd, 'pro-radar-asal');
  });
  await T('Radar: Senarai Rider & pesanan, Lokasi saya, Skrin penuh, Bunyi bila pesanan baharu menunggu', async () => {
    await pd.click('[data-list]'); await pd.waitForFunction(() => /Senarai langsung/.test(document.querySelector('.rk-pn.open') ? document.querySelector('.rk-pn').textContent : ''), null, { timeout: 10000 });
    const t = await pd.textContent('.rk-pn'); ok(/Hakim/i.test(t) && /Faris Bebas/i.test(t) && /Lama Sekali/i.test(t) && /#RKB-WAIT/.test(t), t.slice(0, 300));
    await shot(pd, 'pro-radar-senarai');
    await pd.click('.rk-pn [data-r="R3"]'); await pd.waitForFunction(() => /WXY1234/i.test(document.querySelector('.rk-pn').textContent));
    await pd.click('.rk-pn [data-close]');
    await pd.click('[data-loc]'); await pd.waitForSelector('path.rk-me', { state: 'attached', timeout: 10000 });
    await pd.click('[data-fs]'); await pd.waitForFunction(() => !!document.fullscreenElement || document.querySelector('.rk').classList.contains('fsx'), null, { timeout: 5000 });
    await pd.click('[data-fs]'); await pd.waitForFunction(() => !document.fullscreenElement && !document.querySelector('.rk').classList.contains('fsx'), null, { timeout: 5000 });
    await pd.click('[data-t] [data-v="sound"]');
    await dbPatch({ 'orders/ow2': { ref: 'RKB-BARU2', status: 'baru', createdAt: Date.now(), service: 'Hantar Barang', pick: { lat: 3.135, lng: 101.70, addr: 'Jalan Baru' }, drop: { lat: 3.15, lng: 101.72, addr: 'Jalan Tuju' } } });
    await pd.waitForFunction(() => MRKRadar.state().newWait === 1 && !!MRKRadar.state().pins.ow2, null, { timeout: 15000 });
    await pd.click('[data-t] [data-v="sound"]'); await dbPatch({ 'orders/ow2': null });
    await pd.waitForFunction(() => !MRKRadar.state().pins.ow2, null, { timeout: 15000 });
  });
  await T('Radar: mod gelap peta & keluar dari Radar menutup pendengar data', async () => {
    await pd.click('#thm'); ok(/invert/.test(await pd.$eval('.rk .leaflet-tile-pane', (e) => getComputedStyle(e).filter)), 'penapis gelap');
    await shot(pd, 'pro-radar-gelap'); await pd.click('#thm');
    await pd.click('a.it[href="#dashboard"]'); await pd.waitForSelector('a.act');
    ok((await pd.evaluate(() => MRKRadar.state().on)) === false, 'unmount');
  });

  await T('Mod gelap: suis & diingati selepas muat semula; sidebar mini', async () => {
    await pd.click('a.it[href="#dashboard"]'); await pd.click('#thm');
    ok((await pd.getAttribute('html', 'data-theme')) === 'dark', 'gelap');
    await pd.click('#mb'); ok(await pd.evaluate(() => document.body.classList.contains('mini')), 'mini');
    await pd.reload(); await pd.waitForSelector('.act', { timeout: 30000 });
    ok((await pd.getAttribute('html', 'data-theme')) === 'dark' && await pd.evaluate(() => document.body.classList.contains('mini')), 'diingati');
    await shot(pd, 'pro-gelap');
    await pd.click('#mb'); await pd.click('#thm');
  });
  await T('Log keluar → kembali ke borang', async () => {
    await pd.click('#prof'); await pd.click('#lo'); await pd.waitForSelector('#gate:not(.hide)', { timeout: 30000 });
  });

  /* ---------- Bukan Admin ---------- */
  await T('Bukan Admin (pelanggan) log masuk → "bukan Admin", tiada data', async () => {
    await pd.fill('#em', 'pelanggan.pro@example.test'); await pd.fill('#pw', 'Rahsia123!'); await pd.click('#go');
    await pd.waitForFunction(() => /bukan Admin/.test(document.getElementById('view').textContent), null, { timeout: 30000 });
    ok(!(await pd.$('.kpi .v')), 'KPI tidak dipaparkan');
  });

  /* ---------- Mudah alih ---------- */
  const cm = await ctx(true, false), pm = await cm.newPage(); pm.on('pageerror', (e) => errs.push('mobile :: ' + e.message));
  await T('Telefon: laci navigasi, KPI 2 lajur, jadual jadi kad, Radar dengan helaian bawah', async () => {
    await pm.goto('http://127.0.0.1:8088/admin-pro.html'); await pm.waitForSelector('#gate:not(.hide)', { timeout: 30000 });
    await shot(pm, 'pro-login-telefon');
    await pm.fill('#em', ADMIN_EMAIL); await pm.fill('#pw', 'AdminRahsia1!'); await pm.click('#go'); await pm.waitForSelector('.act', { timeout: 30000 });
    const sbX = await pm.$eval('#sb', (e) => e.getBoundingClientRect().right); ok(sbX <= 1, 'sidebar tersembunyi ' + sbX);
    const sw = await pm.evaluate(() => document.documentElement.scrollWidth); ok(sw <= 391, 'tiada skrol mendatar ' + sw + ' :: ' + await pm.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > 392).slice(0, 8).map((e) => e.tagName + '#' + e.id + '.' + String(e.className && e.className.baseVal != null ? e.className.baseVal : e.className).slice(0, 30) + '=' + Math.round(e.getBoundingClientRect().right)).join(', ')));
    await shot(pm, 'pro-telefon');
    await pm.click('#mb'); await pm.waitForTimeout(400); ok((await pm.$eval('#sb', (e) => e.getBoundingClientRect().left)) >= 0, 'laci dibuka');
    await shot(pm, 'pro-telefon-laci');
    await pm.click('a.it[href="#transaksi"]'); await pm.waitForSelector('#tbx tbody td[data-l]', { timeout: 30000 });
    ok(!(await pm.evaluate(() => document.body.classList.contains('drawer'))), 'laci ditutup selepas pilih');
    ok((await pm.$eval('.tb thead', (e) => getComputedStyle(e).display)) === 'none', 'kad mudah alih');
    await shot(pm, 'pro-telefon-transaksi');
    await pm.click('#mb'); await pm.click('a.it[href="#radar"]'); await pm.waitForFunction(() => window.MRKRadar && MRKRadar.state().mk && Object.keys(MRKRadar.state().mk).length === 3, null, { timeout: 30000 });
    ok((await pm.evaluate(() => document.documentElement.scrollWidth)) <= 391, 'radar tiada skrol mendatar');
    await shot(pm, 'pro-telefon-radar');
    await pm.evaluate(() => MRKRadar.state().pins.ow.fire('click')); await pm.waitForSelector('.rk-pn.open'); await pm.waitForTimeout(400);
    const b = await pm.$eval('.rk-pn', (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.bottom)]; }); ok(b[0] === 0 && b[1] === 390 && b[2] >= 843, 'helaian bawah ' + b);
    await shot(pm, 'pro-telefon-radar-panel');
  });

  await T('Tiada ralat JavaScript', async () => ok(errs.length === 0, errs.join(' | ')));
  await br.close();
  for (const r of R) console.log(r[0] + ' | ' + r[1] + (r[2] ? ' || ' + r[2] : ''));
  console.log('JUMLAH ADMIN PRO UI: ' + R.filter((r) => r[0] === 'PASS').length + '/' + R.length + ' PASS');
  process.exit(R.some((r) => r[0] === 'FAIL') ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
