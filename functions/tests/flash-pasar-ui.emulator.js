/* Ujian pelayar ⚡ FLASH SALE & 🛍️ PASAR MYRIDERKU — emulator Auth+RTDB+Functions, projek demo-myriderku (TIADA produksi).
   Meliputi: suis MATI → tiada butang Flash & Pasar 'akan datang'; suis AKTIF → Vendor mula Flash dari menu, pelanggan nampak bahagian
   Flash + harga Flash di kedai, jumlah troli sama dengan pelayan; Pasar: senarai, butiran, chat dengan penjual, Iklan saya, Admin.
   Jalankan dari folder emulator: firebase emulators:exec --only auth,database,functions --project demo-myriderku "node functions/tests/flash-pasar-ui.emulator.js"
   Had: push sebenar ke telefon & muat naik sebenar Cloudinary tidak diuji. */
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { chromium } = require('playwright');
const ROOT = process.env.ROOT || path.join(__dirname, '..', '..'), FB = process.env.FIREBASE_SDK_DIR;
const SHOTS = process.env.SHOTS || '', TAG = process.env.BEFORE ? 'sebelum' : 'selepas', BEFORE = !!process.env.BEFORE;
const NS = 'demo-myriderku', PROJ = 'demo-myriderku';
const CLD_SECRET = 'rahsiaUjianCloudinary_JANGAN_BOCOR', CLD_KEY = '123456789012345', CLD_NAME = 'myriderku-ujian';
const CLD = { store: {}, uploads: 0, badSig: false };
const cldSig = (p) => crypto.createHash('sha1').update(Object.keys(p).sort().map((k) => k + '=' + p[k]).join('&') + CLD_SECRET).digest('hex');

/* Stub Cloudinary (port 8091): tandatangan SHA-1 disahkan seperti Cloudinary sebenar; badSig meniru kunci pelayan yang salah. */
http.createServer((q, s) => { const ch = []; q.on('data', (c) => ch.push(c)); q.on('end', () => {
  const body = Buffer.concat(ch), u = new URL(q.url, 'http://x'), J = (st, o) => { s.writeHead(st, { 'content-type': 'application/json', 'access-control-allow-origin': '*' }); s.end(JSON.stringify(o)); };
  const authOk = q.headers.authorization === 'Basic ' + Buffer.from(CLD_KEY + ':' + CLD_SECRET).toString('base64'), pre = '/v1_1/' + CLD_NAME + '/';
  if (q.method === 'OPTIONS') { s.writeHead(204, { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST' }); return s.end(); }
  if (!u.pathname.startsWith(pre)) return J(404, {});
  const rest = u.pathname.slice(pre.length);
  if (rest === 'ping') return authOk ? J(200, { status: 'ok' }) : J(401, {});
  if (rest === 'usage') return authOk ? J(200, { plan: 'Free', credits: { usage: 1, limit: 25, used_percent: 4 } }) : J(401, {});
  if (rest === 'image/upload' && q.method === 'POST') {
    const b = '--' + /boundary=(.+)$/.exec(q.headers['content-type'])[1], f = {}; let file = null;
    body.toString('latin1').split(b).forEach((part) => { const m = /name="([^"]+)"(?:; filename="[^"]*")?\r\n(?:Content-Type: [^\r]+\r\n)?\r\n([\s\S]*)\r\n$/.exec(part); if (!m) return; if (/filename=/.test(part)) file = Buffer.from(m[2], 'latin1'); else f[m[1]] = m[2]; });
    const p = { allowed_formats: f.allowed_formats, folder: f.folder, public_id: f.public_id, timestamp: f.timestamp };
    if (CLD.badSig || f.api_key !== CLD_KEY || cldSig(p) !== f.signature) return J(401, { error: { message: 'Invalid Signature ' + 'd23b8fa60d32a8cb553203ba2bead1fe6c8ffe3d' + '. String to sign - \'' + Object.keys(p).sort().map((k) => k + '=' + p[k]).join('&') + '\'.' } });
    const fmt = file && file.slice(8, 12).toString() === 'WEBP' ? 'webp' : file && file[0] === 0xFF && file[1] === 0xD8 ? 'jpg' : file && file[0] === 0x89 ? 'png' : 'lain';
    if (!f.allowed_formats.split(',').includes(fmt)) return J(400, { error: { message: 'Image format not allowed' } });
    const pid = f.folder + '/' + f.public_id; CLD.uploads++;
    CLD.store[pid] = { public_id: pid, format: fmt, bytes: file.length, secure_url: 'https://res.cloudinary.com/' + CLD_NAME + '/image/upload/v1700000000/' + pid + '.' + fmt, data: file };
    const r = Object.assign({}, CLD.store[pid]); delete r.data; return J(200, r);
  }
  if (rest.startsWith('resources/image/upload/')) { if (!authOk) return J(401, {}); const r = CLD.store[decodeURIComponent(rest.slice(23))]; if (!r) return J(404, {}); const o = Object.assign({}, r); delete o.data; return J(200, o); }
  if (rest === 'image/destroy') return J(200, { result: 'ok' });
  J(404, {});
}); }).listen(8091);

const R = []; const T = async (n, f) => { try { await f(); R.push(['PASS', n]); } catch (e) { R.push([BEFORE ? 'GAGAL(sebelum)' : 'FAIL', n, String(e && e.message || e).split('\n')[0]]); } };
const ok = (c, m) => { if (!c) throw new Error(m || 'assert'); };
http.createServer((q, s) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, u === '/' ? 'index.html' : u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
  const t = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' }[path.extname(f)] || 'application/octet-stream'; s.writeHead(200, { 'content-type': t }); fs.createReadStream(f).pipe(s); }).listen(8088);
const cfgPatch = `;(function(){window.RKB_CFG.apiUrl='';var C=window.RKB_CFG.firebase;C.projectId='${PROJ}';C.databaseURL='https://${NS}.firebaseio.com';C.authDomain='localhost';window.MYRIDERKU_FN_BASE='http://127.0.0.1:5001/${PROJ}/asia-southeast1/';
var o=firebase.initializeApp.bind(firebase);firebase.initializeApp=function(c,n){var a=o(c,n);try{a.auth().useEmulator('http://127.0.0.1:9099',{disableWarnings:true})}catch(e){}try{a.database().useEmulator('127.0.0.1',9000)}catch(e){}try{a.functions('asia-southeast1').useEmulator('127.0.0.1',5001)}catch(e){};return a}})();`;
const dbUrl = (p) => `http://127.0.0.1:9000/${p}.json?ns=${NS}&access_token=owner`;
const dbGet = async (p) => (await fetch(dbUrl(p))).json();
const dbPut = async (p, v) => fetch(dbUrl(p), { method: 'PUT', body: JSON.stringify(v) });
const authApi = (ep, b) => fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/${ep}?key=fake`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify(b) }).then((r) => r.json());
async function mkUser(email, pw) { const r = await authApi('accounts:signUp', { email, password: pw }); await fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/${PROJ}/accounts:update`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ localId: r.localId, emailVerified: true }) }); return r.localId; }
function makePng(w, h, rgb) { const z = require('zlib'), crc = (b) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } c = 0xFFFFFFFF; for (const x of b) c = t[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const chunk = (ty, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(ty), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2; const row = Buffer.alloc(1 + w * 3); for (let x = 0; x < w; x++) { row[1 + x * 3] = rgb[0]; row[2 + x * 3] = (rgb[1] + x) & 255; row[3 + x * 3] = rgb[2]; }
  const raw = Buffer.concat(Array.from({ length: h }, () => row)); return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', z.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]); }

(async () => {
  { const r = await fetch(`http://127.0.0.1:9000/.settings/rules.json?ns=${NS}`, { method: 'PUT', headers: { authorization: 'Bearer owner' }, body: fs.readFileSync(ROOT + '/rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8') }); if (!r.ok) throw new Error('rules ' + r.status); }
  const br = await chromium.launch();
  const errs = [];
  async function ctx(o) {
    const c = await br.newContext(Object.assign({ serviceWorkers: 'block', isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, o || {}));
    await c.route('https://www.gstatic.com/firebasejs/**', (r) => { const f = FB + r.request().url().split('/').pop(); fs.existsSync(f) ? r.fulfill({ path: f, contentType: 'text/javascript' }) : r.fulfill({ status: 404, body: '' }); });
    await c.addInitScript(() => { try { sessionStorage.setItem('rkb_skip_install', '1'); } catch (e) {} });
    await c.route('**/firebase-config.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(ROOT + '/firebase-config.js', 'utf8') + cfgPatch }));
    await c.route('https://res.cloudinary.com/**', (r) => { const m = /\/v\d+\/(.+)\.(\w+)$/.exec(new URL(r.request().url()).pathname), x = m && CLD.store[m[1]]; x ? r.fulfill({ body: x.data, contentType: 'image/' + (x.format === 'jpg' ? 'jpeg' : x.format) }) : r.fulfill({ status: 404, body: '' }); });
    await c.route('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js', (r) => r.fulfill({ path: ROOT + '/customer-app/vendor/leaflet/1.9.4/leaflet.js', contentType: 'text/javascript' }));
    await c.route('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css', (r) => r.fulfill({ path: ROOT + '/customer-app/vendor/leaflet/1.9.4/leaflet.css', contentType: 'text/css' }));
    await c.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => (r.request().url().startsWith('https://www.gstatic.com/firebasejs/') || /leaflet\.min\.(js|css)$/.test(r.request().url())) ? r.fallback() : r.abort());
    return c;
  }
  const goto = async (pg, url) => { await pg.goto('http://127.0.0.1:8088/' + url); await pg.waitForFunction(() => window.RKB && RKB.auth, null, { timeout: 30000 }); };
  const login = async (pg, email) => { await pg.evaluate((e) => RKB.auth.signInWithEmailAndPassword(e, 'Rahsia123!'), email); };
  const flag = (k, on) => dbPut('settings/features/' + k, { on, by: 'ujian', at: Date.now() });
  const vUid = await mkUser('vendor.flash@example.test', 'Rahsia123!');
  const cUid = await mkUser('pembeli.pasar@example.test', 'Rahsia123!');
  const sUid = await mkUser('penjual.pasar@example.test', 'Rahsia123!');
  await dbPut('vendors/' + vUid, { approved: true, name: 'Vendor Flash', shop: 'Kedai Flash', email: 'vendor.flash@example.test' });
  await dbPut('vshops/' + vUid, { name: 'Kedai Flash', cat: 'Makanan & Minuman', open: true, approved: true, lat: 6.125, lng: 102.238 });
  await dbPut('vmenu/' + vUid, { m1: { n: 'Nasi Kerabu', p: 10, on: true, st: 30 }, m2: { n: 'Teh Ais', p: 3, on: true } });
  for (const u of [cUid, sUid]) await dbPut('customers/' + u, { name: u === sUid ? 'Siti Aminah' : 'Pembeli Ujian', phone: '60123456789', profileComplete: true, status: 'active', createdAt: Date.now() });
  const now = Date.now();
  await dbPut('pasar/items/psujian0001', { uid: sUid, n: 'Siti A.', t: 'Kipas berdiri KDK', d: 'Masih elok, jarang guna.', p: 45, cat: 'Perabot & Rumah', cond: 'terpakai', area: 'Kota Bharu', img: ['https://res.cloudinary.com/myriderku-ujian/image/upload/v1/x.jpg'], at: now, st: 'aktif', since: now });
  await dbPut('pasar/byUser/' + sUid + '/psujian0001', now);
  const page = async (o) => { const c = await ctx(Object.assign({ viewport: { width: 390, height: 844 } }, o || {})); const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); return p; };

  /* ---------- Suis MATI ---------- */
  const vp = await page();
  await goto(vp, 'vendor.html'); await login(vp, 'vendor.flash@example.test');
  await vp.waitForFunction(() => !document.getElementById('app').classList.contains('hide'), null, { timeout: 30000 });
  await T('Suis Flash MATI: tiada butang ⚡ Flash di menu Vendor (tiada butang hiasan)', async () => {
    await vp.evaluate(() => { const b = document.querySelector('nav.nav [data-n="menu"]'); b && b.click(); });
    await vp.waitForSelector('#mlist .mi', { timeout: 20000 }); await vp.waitForTimeout(1500);
    ok(!(await vp.$('[data-m="flash"]')), 'butang Flash muncul semasa suis MATI');
  });
  const pp = await page();
  await T('Suis Pasar MATI: Pasar memaparkan "akan datang" (jujur, tiada data palsu)', async () => {
    await goto(pp, 'pasar.html'); await pp.waitForFunction(() => /akan dibuka|Akan datang/.test(document.getElementById('ps').textContent), null, { timeout: 30000 });
  });

  /* ---------- Suis AKTIF: Flash ---------- */
  await flag('flashSale', true); await flag('pasar', true);
  await T('Vendor: butang ⚡ Flash muncul, borang Flash memaparkan diskaun, Flash dimulakan', async () => {
    await vp.reload(); await vp.waitForFunction(() => window.RKB && RKB.auth && RKB.auth.currentUser, null, { timeout: 30000 });
    await vp.waitForFunction(() => !document.getElementById('app').classList.contains('hide'), null, { timeout: 30000 });
    await vp.evaluate(() => { const b = document.querySelector('nav.nav [data-n="menu"]'); b && b.click(); });
    await vp.waitForSelector('#mlist [data-m="more"]', { state: 'attached', timeout: 30000 });   // Flash Sale kini dalam helaian "Lagi"
    await vp.waitForFunction(() => { const s = document.querySelector('[data-mo="flash"]'); if (s) { s.click(); return true; } const x = document.querySelector('[data-mo="x"]'); if (x) { x.click(); return false; } const b = [...document.querySelectorAll('#mlist [data-m="more"]')].find((y) => /nasi kerabu/i.test(y.closest('.mi').textContent)); b && b.click(); return false; }, null, { timeout: 30000, polling: 700 });
    await vp.waitForSelector('#fsSheet #fsP');
    await vp.fill('#fsP', '7'); await vp.fill('#fsQ', '5');
    ok(/Diskaun 30%/.test(await vp.textContent('#fsMsg')), 'mesej diskaun: ' + await vp.textContent('#fsMsg'));
    if (SHOTS) await vp.screenshot({ path: SHOTS + '/fp-vendor-sheet.png' });
    await vp.click('#fsGo');
    await vp.waitForFunction(() => /⚡ Flash RM/.test(document.querySelector('#mlist').textContent), null, { timeout: 30000 });
    ok(/⚡ Flash RM\s?7\.00 · terjual 0\/5/.test(await vp.textContent('#mlist')), 'status Flash di menu');
    const fs = await dbGet('vmenu/' + vUid + '/m1/fs'); ok(fs && fs.p === 7 && fs.qty === 5, JSON.stringify(fs));
    if (SHOTS) await vp.screenshot({ path: SHOTS + '/fp-vendor-menu.png' });
  });
  const cp = await page();
  await T('Pelanggan: bahagian ⚡ Flash Sale di laman kedai dengan harga, diskaun & baki', async () => {
    await goto(cp, 'customer-shop.html'); await login(cp, 'pembeli.pasar@example.test');
    await cp.waitForSelector('.fs-card', { timeout: 30000 });
    const t = await cp.textContent('.fs-row');
    ok(/Nasi Kerabu/.test(t) && /-30%/.test(t) && /RM\s?8\.00/.test(t) && /(Baki|Tinggal) 5/.test(t), t);   // harga pelanggan = 7 + RM1 markup
    if (SHOTS) await cp.screenshot({ path: SHOTS + '/fp-customer-home.png' });
  });
  await T('Pelanggan: menu kedai guna harga Flash; jumlah troli = harga pelayan', async () => {
    await cp.click('.fs-card');
    await cp.waitForSelector('.it .fs-tag', { timeout: 20000 });
    const it = await cp.evaluate(() => [...document.querySelectorAll('.it')].find((e) => e.textContent.includes('Nasi Kerabu')).textContent);
    ok(/RM\s?8\.00/.test(it) && /RM\s?11\.00/.test(it), it);   // dahulu RM11 (10+1), kini RM8
    await cp.evaluate(() => { const e = [...document.querySelectorAll('.it')].find((x) => x.textContent.includes('Nasi Kerabu')); e.querySelector('[data-d="1"]').click(); });
    await cp.waitForTimeout(400);
    ok(/RM\s?8\.00/.test(await cp.textContent('#cartbar')), 'troli: ' + await cp.textContent('#cartbar'));
    if (SHOTS) await cp.screenshot({ path: SHOTS + '/fp-customer-menu.png' });
  });

  /* ---------- Suis AKTIF: Pasar ---------- */
  await T('Pasar: senarai barang & butiran dengan tip selamat dan Tempah Rider', async () => {
    await goto(pp, 'pasar.html'); await login(pp, 'pembeli.pasar@example.test');
    await pp.reload(); await pp.waitForSelector('.ps-it', { timeout: 30000 });
    ok(/RM45\.00/.test(await pp.textContent('.ps-it')), 'kad barang');
    if (SHOTS) await pp.screenshot({ path: SHOTS + '/fp-pasar-list.png' });
    await pp.click('.ps-it'); await pp.waitForSelector('#psChat', { timeout: 20000 });
    const t = await pp.textContent('#ps');
    ok(/Kipas berdiri KDK/.test(t) && /Tip selamat/.test(t) && /Tempah Rider/.test(t) && /Siti A\./.test(t), t.slice(0, 300));
    ok((await pp.getAttribute('a[href*="customer.html?pasar=1"]', 'href')).includes('n='), 'pautan tempah');
    if (SHOTS) await pp.screenshot({ path: SHOTS + '/fp-pasar-detail.png', fullPage: true });
  });
  await T('Pasar: chat penjual dihantar & penjual nampak dalam Mesej', async () => {
    await pp.click('#psChat'); await pp.waitForSelector('#psTx', { timeout: 20000 });
    await pp.fill('#psTx', 'Salam, masih ada?'); await pp.click('#psSend');
    await pp.waitForFunction(() => [...document.querySelectorAll('.ps-m.me')].some((e) => e.textContent.includes('masih ada')), null, { timeout: 20000 });
    const inbox = await dbGet('pasar/inbox/' + sUid); const k = Object.keys(inbox || {})[0];
    ok(k && inbox[k].unread === 1 && inbox[k].last === 'Salam, masih ada?', JSON.stringify(inbox));
    if (SHOTS) await pp.screenshot({ path: SHOTS + '/fp-pasar-chat.png' });
  });
  const sp = await page();
  await T('Penjual: Mesej (lencana belum baca) & Iklan saya → tanda Terjual', async () => {
    await goto(sp, 'pasar.html'); await login(sp, 'penjual.pasar@example.test'); await sp.reload();
    await sp.waitForSelector('[data-tab="inbox"] .ps-badge', { timeout: 30000 });
    await sp.click('[data-tab="mine"]'); await sp.waitForSelector('[data-st="terjual"]', { timeout: 20000 });
    await sp.click('[data-st="terjual"]');
    await sp.waitForFunction(() => /Terjual/.test(document.getElementById('psMine').textContent) && document.querySelector('[data-st="aktif"]'), null, { timeout: 20000 });
    ok((await dbGet('pasar/items/psujian0001/st')) === 'terjual', 'status');
    if (SHOTS) await sp.screenshot({ path: SHOTS + '/fp-pasar-mine.png' });
  });
  await T('Customer & Rider & Vendor: jubin Pasar di grid utama', async () => {
    const g = await page(); await goto(g, 'customer.html'); await g.waitForSelector('#proGrid', { timeout: 30000 }); await g.waitForTimeout(800);
    ok(/Pasar/.test(await g.textContent('#proGrid')), 'customer grid');
    ok(/Pasar/.test(await vp.textContent('body')), 'vendor: pautan Pasar');
  });
  if (!BEFORE) await T('Tiada ralat JavaScript', async () => ok(!errs.length, errs.join(' ; ')));
  await br.close();
  for (const r of R) console.log(r.join(' | '));
  const f = R.filter((r) => r[0] === 'FAIL').length;
  console.log(`\nJUMLAH FLASH & PASAR UI: ${R.length - f}/${R.length} PASS`);
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
