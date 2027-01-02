/* Ujian pelayar ✨ SUASANA HIDUP (pop-up Flash Sale, gelembung, carian, ikon) — emulator Auth+RTDB+Functions (TIADA produksi). */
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
  const DAY = 864e5, MYT = 8 * 3600e3, now = Date.now(), D0 = Math.floor((now + MYT) / DAY) * DAY - MYT;
  const ymd = (ms) => new Date(ms + MYT).toISOString().slice(0, 10);
  const vUid = await mkUser('vendor.cop@example.test', 'Rahsia123!');
  const cUid = await mkUser('pelanggan.cop@example.test', 'Rahsia123!');
  await dbPut('vendors/' + vUid, { approved: true, name: 'Vendor Cop', shop: 'Kedai Kek Cop' });
  await dbPut('vshops/' + vUid, { name: 'Kedai Kek Cop', cat: 'Makanan & Minuman', open: true, approved: true, lat: 6.125, lng: 102.238 });
  await dbPut('vmenu/' + vUid, { m1: { n: 'Kek Batik', p: 20, on: true } });
  await dbPut('customers/' + cUid, { name: 'Pelanggan Cop', phone: '60123456789', profileComplete: true, status: 'active', createdAt: now });
  await dbPut('social/followers/' + vUid, { [cUid]: now }); await dbPut('social/followerCount/' + vUid, 1);
  await dbPut('bankAccounts/' + cUid, { bankCode: 'MBBEMYKL', accountNo: '5123454287', accountName: 'PELANGGAN COP', status: 'pending', updatedAt: now, submittedBy: cUid });
  for (const k of ['kadCop', 'siaranKedai']) await flag(k, true);
  const page = async (w) => { const c = await ctx({ viewport: { width: w || 390, height: 844 } }); const pg = await c.newPage(); pg.on('pageerror', (e) => errs.push(e.message)); pg.on('dialog', (d) => d.accept()); return pg; };

  const fEnd = Date.now() + 2 * 3600e3;
  await flag('flashSale', true);
  await dbPut('vmenu/' + vUid + '/m1', { n: 'Kek Batik', p: 20, on: true, fs: { id: 'fsUji1', p: 14, qty: 10, start: Date.now() - 60e3, end: fEnd } });
  await dbPut('flashIdx/' + vUid + '_m1', { v: vUid, item: 'm1', id: 'fsUji1', p: 14, base: 20, n: 'Kek Batik', shop: 'Kedai Kek Cop', end: fEnd, qty: 10, at: Date.now() });
  await T('Kedai: pop-up Flash Sale SEBENAR (sekali sehari) + gelembung kiraan masa + carian bertukar', async () => {
    const q = await page(); await goto(q, 'customer-shop.html'); await login(q, 'pelanggan.cop@example.test');
    await q.goto('http://127.0.0.1:8088/customer-shop.html');
    await q.waitForSelector('#bizSearch', { timeout: 60000 }); await q.waitForTimeout(4000);
    const dbg = await q.evaluate(() => JSON.stringify({ h: !!window.MRKHidup, fl: typeof FL !== 'undefined' ? FL : null, pop: !!document.getElementById('mhPop'), ls: Object.keys(localStorage).filter((k) => /mh-/.test(k)) }));
    console.log('DBG', dbg); if (SHOTS) await q.screenshot({ path: SHOTS + '/hidup-dbg.png' });
    await q.waitForSelector('#mhPop .it', { timeout: 5000 });
    const t = await q.textContent('#mhPop'); ok(/Kek Batik/.test(t) && /-30%/.test(t), t.slice(0, 300));
    ok(await q.$('#mhBub'), 'tiada gelembung');
    if (SHOTS) await q.screenshot({ path: SHOTS + '/hidup-pop.png' });
    await q.click('#mhPop .go'); ok(!(await q.$('#mhPop')), 'pop-up tidak tutup');
    await q.waitForFunction(() => /Cuba:/.test(document.getElementById('bizSearch').placeholder), null, { timeout: 15000 });
    if (SHOTS) await q.screenshot({ path: SHOTS + '/hidup-kedai.png' });
    await q.reload(); await q.waitForSelector('.fs-h', { timeout: 60000 }); await q.waitForTimeout(2500);
    ok(!(await q.$('#mhPop')), 'pop-up muncul lagi hari yang sama');
  });
  await T('Laman utama: jalur Flash Sale berharga + tag ⚡ FLASH pada ikon + titik merah tab Kedai', async () => {
    const q = await page(); await goto(q, 'customer.html'); await login(q, 'pelanggan.cop@example.test');
    await q.goto('http://127.0.0.1:8088/customer.html');
    await q.waitForSelector('#mhStrip .pc', { timeout: 60000 });
    const t = await q.textContent('#mhStrip'); ok(/Kek Batik/.test(t) && /RM15\.40/.test(t) && /-30%/.test(t), t);
    ok(await q.$('.mrp-t .mh-tag'), 'tiada tag pada ikon'); ok(await q.$('#rkTabs .mh-dot'), 'tiada titik tab');
    await q.waitForTimeout(2200); if (await q.$('#mhPop')) await q.click('#mhPop .x');
    await q.evaluate(() => document.getElementById('mhStrip').scrollIntoView({ block: 'center' }));
    if (SHOTS) await q.screenshot({ path: SHOTS + '/hidup-utama.png' });
  });
  await T('Berita Kawasan: kad LANGSUNG dengan berita sebenar + suka', async () => {
    await flag('beritaKawasan', true);
    const q0 = await page(); await goto(q0, 'customer.html'); await q0.evaluate(() => window.MYRIDERKU_V81.berita('list', {}));   // imbasan pertama: ingat sahaja
    await dbPut('vmenu/' + vUid + '/m9', { n: 'Roti John Istimewa', p: 8, on: true }); await dbPut('berita/lock', null);
    const q = await page(); await goto(q, 'customer.html'); await login(q, 'pelanggan.cop@example.test');
    await q.goto('http://127.0.0.1:8088/customer.html');
    await q.waitForSelector('#mhBr .it', { timeout: 60000 });
    const t = await q.textContent('#mhBr'); ok(/Roti John Istimewa · RM9\.00/.test(t) && /LANGSUNG/.test(t), t);
    await q.evaluate(() => [...document.querySelectorAll('#mhBr .it')].find((e) => /Roti John/.test(e.textContent)).querySelector('[data-a=suka]').click());
    await q.waitForFunction(() => [...document.querySelectorAll('#mhBr [data-a=suka].on')].some((b) => /1/.test(b.textContent)), null, { timeout: 20000 });
    await q.evaluate(() => document.getElementById('mhBr').scrollIntoView({ block: 'center' }));
    if (SHOTS) await (await q.$('#mhBr')).screenshot({ path: SHOTS + '/berita.png' });
  });
  await T('Raja Jemput: papan sebenar dengan mahkota + kedudukan saya + CTA', async () => {
    await flag('rajaJemput', true);
    const t0 = Date.now();
    await dbPut('referrals/rjU1/rjV1', { role: 'vendor', at: t0 }); await dbPut('vendors/rjV1', { approved: true });
    await dbPut('vorders/rjV1/o1', { status: 'selesai', customerUid: 'rjC1', createdAt: t0, t: { selesai: t0 } }); await dbPut('customers/rjU1/name', 'Hakim Rahman');
    const q = await page(); await goto(q, 'customer.html'); await login(q, 'pelanggan.cop@example.test');
    await q.goto('http://127.0.0.1:8088/customer.html');
    await q.waitForSelector('#mhRj li', { timeout: 60000 });
    const t = await q.textContent('#mhRj'); ok(/Raja Jemput minggu ini/.test(t) && /Hakim R\./.test(t) && /1 kedai/.test(t) && /belum di papan/.test(t) && /Cadang kedai/.test(t), t);
    if (SHOTS) await (await q.$('#mhRj')).screenshot({ path: SHOTS + '/raja.png' });
  });
  await T('Untuk Anda: kad produk bergambar + "+ Tambah" terus masuk troli kedai', async () => {
    await flag('untukAnda', true); await dbPut('vshops/' + vUid + '/open', true); await dbPut('ua/lock', null);
    const q = await page(); await goto(q, 'customer.html'); await login(q, 'pelanggan.cop@example.test');
    await q.goto('http://127.0.0.1:8088/customer.html');
    await q.waitForSelector('#mhUa .c', { timeout: 60000 });
    const t = await q.textContent('#mhUa'); ok(/Untuk Anda/.test(t) && /Kek Batik|Roti John/.test(t) && /\+ Tambah/.test(t), t);
    if (SHOTS) await (await q.$('#mhUa')).screenshot({ path: SHOTS + '/untuk.png' });
    await Promise.all([q.waitForURL(/add=1/, { timeout: 30000 }), q.evaluate(() => document.querySelector('#mhUa [data-add]').click())]);
    await q.waitForFunction(() => { const c = document.getElementById('cartbar'); return c && !c.classList.contains('hide') && /1/.test(c.textContent); }, null, { timeout: 60000 });
  });
  await T('Tiada Flash Sale → TIADA pop-up rekaan', async () => {
    await dbPut('flashIdx', null);
    const q = await page(); await goto(q, 'customer-shop.html'); await login(q, 'pelanggan.cop@example.test');
    await q.goto('http://127.0.0.1:8088/customer-shop.html'); await q.waitForSelector('#bizSearch', { timeout: 60000 }); await q.waitForTimeout(2500);
    ok(!(await q.$('#mhPop')) && !(await q.$('#mhBub')), 'pop-up/gelembung tanpa data');
  });
  await T('Tiada ralat JavaScript', async () => ok(!errs.length, errs.join(' ; ')));
  await br.close();
  for (const r of R) console.log(r.join(' | '));
  const f = R.filter((r) => r[0] === 'FAIL').length;
  console.log(`\nJUMLAH SUASANA HIDUP UI: ${R.length - f}/${R.length} PASS`);
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
