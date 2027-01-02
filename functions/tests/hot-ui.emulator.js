/* Ujian pelayar 🍱 HOT 24 & SHARE ENGINE — emulator Auth+RTDB+Functions (TIADA produksi). */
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

const R = []; const T = async (n, f) => { try { await f(); R.push(['PASS', n]); } catch (e) { R.push([BEFORE ? 'GAGAL(sebelum)' : 'FAIL', n, String(e && e.message || e).split('\n')[0] + ' @' + ((String(e && e.stack).match(/hot-ui\.emulator\.js:(\d+)/) || [])[1] || '')]); } };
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
  const DAY = 864e5, MYT = 8 * 3600e3, now = Date.now(), D0 = Math.floor((now + MYT) / DAY) * DAY - MYT;
  const H = 3600e3;
  const vUid = await mkUser('vendor.hot@example.test', 'Rahsia123!');
  const v2 = 'VHOT00002';
  await dbPut('vendors/' + vUid, { approved: true, name: 'Vendor Hot', shop: 'Nasi Kerabu Hangat' });
  await dbPut('vshops/' + vUid, { name: 'Nasi Kerabu Hangat', cat: 'Makanan & Minuman', open: true, approved: true, lat: 6.1254, lng: 102.2386, addr: 'Jalan Kota Bharu' });
  await dbPut('vshops/' + v2, { name: 'Roti Bakar Senja', cat: 'Makanan & Minuman', open: false, approved: true, lat: 6.126, lng: 102.239, addr: 'Kota Bharu' });
  await dbPut('vmenu/' + vUid, { m1: { n: 'Nasi Kerabu Ayam', p: 8, on: true }, m2: { n: 'Teh Tarik', p: 2, on: true } });
  await dbPut('vmenu/' + v2, { r1: { n: 'Roti Bakar Kaya', p: 3, on: true } });
  const vo = {}; for (let i = 0; i < 5; i++) vo['o' + i] = { createdAt: now - (i + 1) * H, status: 'selesai', total: 20, customerUid: 'CX', items: { i0: { id: 'm1', n: 'Nasi Kerabu Ayam', q: 2 } } };
  await dbPut('vorders/' + vUid, vo);
  await dbPut('vorders/' + v2, { a: { createdAt: now - 2 * H, status: 'selesai', total: 3, items: { i0: { id: 'r1', n: 'Roti Bakar Kaya', q: 1 } } } });
  await dbPut('social/posts/-Nhotpost01', { uid: 'U1', n: 'Ahmad H.', r: 'customer', kind: 'umum', text: 'Nasi kerabu paling sedap di Kota Bharu!', at: now - H, likes: 4, comments: 1 });
  const cUid = await mkUser('pelanggan.hot@example.test', 'Rahsia123!');
  await dbPut('customers/' + cUid, { name: 'Pelanggan Hot', phone: '60123456780', profileComplete: true, status: 'active', createdAt: now });
  await flag('hot24', true);
  await flag('komuniti', true);
  const page = async (w, extra) => { const c = await ctx(Object.assign({ viewport: { width: w || 390, height: 844 } }, extra || {})); const pg = await c.newPage(); pg.on('pageerror', (e) => errs.push(e.message)); return pg; };
  const p = await page(390, { geolocation: { latitude: 6.1255, longitude: 102.2387 }, permissions: ['geolocation'] });
  await p.addInitScript(() => { try { localStorage.setItem('rkb-geo', JSON.stringify([6.1255, 102.2387])); } catch (e) {} });
  await T('Laman kedai: HOT 24 · Kota Bharu dipaparkan (kedai #1, menu paling dipesan, komuniti), tiada angka jualan', async () => {
    await goto(p, 'customer-shop.html');
    await p.waitForSelector('#hotBox .hot-c', { timeout: 60000 });
    const t = await p.textContent('#hotBox');
    ok(/HOT 24 · Kota Bharu/.test(t) && /#1\s*Nasi Kerabu Hangat/.test(t.replace(/\s+/g, ' ')) && /Paling laris/.test(t), t.slice(0, 300));
    ok(/Nasi Kerabu Ayam/.test(t) && /Paling banyak dipesan/.test(t) && /Nasi kerabu paling sedap/.test(t), 'menu/komuniti');
    ok(!/RM\s?\d|\b5 pesanan|\b10 unit/.test(t), 'tiada angka jualan: ' + t.slice(0, 200));
    if (SHOTS) { await p.evaluate(() => document.getElementById('hotBox').scrollIntoView()); await p.screenshot({ path: SHOTS + '/hot-home.png' }); }
  });
  await T('Tekan kedai dalam HOT → kedai dibuka', async () => {
    await p.evaluate(() => document.querySelector('#hotBox .hot-c[data-hk]').click());
    await p.waitForSelector('#shB', { timeout: 30000 });
    ok(/Nasi Kerabu Hangat/.test(await p.evaluate(() => document.body.innerText)), 'kedai');
  });
  await T('Share Engine: butang Kongsi → WhatsApp dikira (sekali sehari), pautan membawa s=1', async () => {
    await p.evaluate(() => { window.open = () => null; document.getElementById('shB').click(); });
    await p.waitForSelector('#mrpk a[href*="wa.me"]', { timeout: 30000 });
    const href = await p.getAttribute('#mrpk a[href*="wa.me"]', 'href');
    ok(/s%3D1|s=1/.test(href), href);
    await p.evaluate(() => { const a = document.querySelector('#mrpk a[href*="wa.me"]'); a.addEventListener('click', (e) => e.preventDefault()); a.click(); a.click(); });
    let n = null; for (let i = 0; i < 40 && !n; i++) { await new Promise((r) => setTimeout(r, 250)); const s = await dbGet('hot/s'); n = s && Object.values(s)[0] && Object.values(s)[0][vUid]; }
    ok(n === 1, 'kiraan kongsi ' + n);
  });
  const g = await page();
  await T('Pelawat buka pautan dikongsi (?kedai=…&s=1) → satu lawatan unik dikira', async () => {
    await goto(g, 'customer-shop.html?kedai=' + v2 + '&s=1');
    let n = null; for (let i = 0; i < 60 && !n; i++) { await new Promise((r) => setTimeout(r, 250)); const s = await dbGet('hot/vi'); n = s && Object.values(s)[0] && Object.values(s)[0][v2]; }
    ok(n === 1, 'lawatan ' + n);
    await g.reload(); await g.waitForFunction(() => window.RKB && RKB.auth, null, { timeout: 30000 }); await new Promise((r) => setTimeout(r, 3000));
    const s = await dbGet('hot/vi'); ok(Object.values(s)[0][v2] === 1, 'muat semula tidak dikira dua kali');
  });
  await T('Menu dalam HOT → kedai dibuka dengan item ditonjolkan (?p=)', async () => {
    await goto(p, 'customer-shop.html'); await p.waitForSelector('#hotBox .hot-m', { timeout: 60000 });
    await Promise.all([p.waitForURL(/p=m1/, { timeout: 30000 }), p.evaluate(() => document.querySelector('#hotBox .hot-m').click())]);
    await p.waitForSelector('.it[data-pid="m1"]', { timeout: 30000 });
  });
  await T('Siaran komuniti dalam HOT → komuniti.html?p= membuka siaran itu', async () => {
    await login(p, 'pelanggan.hot@example.test'); await new Promise((r) => setTimeout(r, 1500)); await p.goto('http://127.0.0.1:8088/komuniti.html?p=-Nhotpost01');
    await p.waitForFunction(() => /Nasi kerabu paling sedap/.test(document.body.innerText), null, { timeout: 60000 });
  });
  await T('Suis hot24 MATI → tiada HOT 24', async () => {
    await flag('hot24', false); await dbPut('hot/snap', null);
    await goto(p, 'customer-shop.html'); await p.waitForSelector('.mk-h', { timeout: 60000 }); await new Promise((r) => setTimeout(r, 2500));
    ok(!(await p.$('#hotBox')), 'hotBox masih ada');
  });
  if (!BEFORE) await T('Tiada ralat JavaScript', async () => ok(!errs.length, errs.join(' ; ')));
  await br.close();
  for (const r of R) console.log(r.join(' | '));
  const f = R.filter((r) => r[0] === 'FAIL').length;
  console.log(`\nJUMLAH HOT 24 UI: ${R.length - f}/${R.length} PASS`);
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
