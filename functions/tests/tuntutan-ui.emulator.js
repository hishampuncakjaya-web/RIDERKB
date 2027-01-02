/* Ujian pelayar 🍱 PUSAT TUNTUTAN — emulator Auth+RTDB+Functions (TIADA produksi). */
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
require('./_buka-laci');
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

const R = []; const T = async (n, f) => { try { await f(); R.push(['PASS', n]); } catch (e) { R.push([BEFORE ? 'GAGAL(sebelum)' : 'FAIL', n, String(e && e.message || e).split('\n')[0] + ' @' + ((String(e && e.stack).match(/tuntutan-ui\.emulator\.js:(\d+)/) || [])[1] || '')]); } };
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
  const ADMIN_EMAIL = fs.readFileSync(ROOT + '/functions/index.js', 'utf8').match(/ADMIN_EMAIL = "([^"]+)"/)[1];
  const vUid = await mkUser('vendor.tn@example.test', 'Rahsia123!');
  const cUid = await mkUser('pelanggan.tn@example.test', 'Rahsia123!');
  const rUid = await mkUser('rider.tn@example.test', 'Rahsia123!');
  await mkUser(ADMIN_EMAIL, 'AdminRahsia1!');
  await dbPut('vendors/' + vUid, { approved: true, name: 'Vendor TN', shop: 'Kedai Tuntutan' });
  await dbPut('vshops/' + vUid, { name: 'Kedai Tuntutan', cat: 'Makanan & Minuman', open: true, approved: true, lat: 6.125, lng: 102.238 });
  await dbPut('vmenu/' + vUid, { m1: { n: 'Nasi Ayam', p: 8, on: true } });
  await dbPut('customers/' + cUid, { name: 'Pelanggan TN', phone: '60123456789', profileComplete: true, status: 'active', createdAt: now - 30 * DAY, wallet: 0 });
  await dbPut('riders/' + rUid, { approved: true, name: 'Rider TN', phone: '60133333333', plate: 'ABC123', createdAt: now - 30 * DAY, wallet: 50 });
  const OID = 'ordTN00001';
  await dbPut('vorders/' + vUid + '/' + OID, { ref: 'KDI-TN01', createdAt: now - 2 * H, customerUid: cUid, vendorUid: vUid, name: 'Pelanggan TN', phone: '0123456789', items: { i0: { id: 'm1', n: 'Nasi Ayam', q: 2, cp: 8.8 } }, sub: 16, total: 17.6, status: 'selesai', pay: 'online', delivery: false, notes: '[AMBIL SENDIRI] ' });
  await flag('pusatTuntutan', true);
  const page = async (w) => { const c = await ctx({ viewport: { width: w || 390, height: 844 } }); const pg = await c.newPage(); pg.on('pageerror', (e) => errs.push(e.message)); return pg; };
  const p = await page();
  let no = null;
  await T('Pelanggan: pesanan selesai → "Buat tuntutan" → borang (no. pesanan terisi) → tiket TN- dihantar', async () => {
    await goto(p, 'customer-shop.html'); await login(p, 'pelanggan.tn@example.test'); await new Promise((r) => setTimeout(r, 1500));
    await goto(p, 'customer-shop.html?v=' + vUid + '&o=' + OID);
    await p.waitForSelector('#tnB:not(.hide)', { timeout: 60000 });
    await p.evaluate(() => document.getElementById('tnB').click());
    await p.waitForSelector('#tn #tnC', { timeout: 30000 });
    ok((await p.inputValue('#tnO')) === OID, 'no pesanan');
    await p.selectOption('#tnC', 'salah'); await p.fill('#tnT', 'Saya pesan 2 bungkus tetapi hanya terima 1 bungkus sahaja.');
    if (SHOTS) await p.screenshot({ path: SHOTS + '/tn-borang.png' });
    await p.evaluate(() => document.getElementById('tnGo').click());
    await p.waitForFunction(() => /Tuntutan TN-[A-Z0-9]{6} dihantar/.test(document.getElementById('tnBd').textContent), null, { timeout: 30000 });
    no = /TN-[A-Z0-9]{6}/.exec(await p.textContent('#tnBd'))[0];
    const ids = Object.keys(await dbGet('claimsU/' + cUid)); const c = await dbGet('claims/' + ids[0]);
    ok(c.no === no && c.cat === 'salah' && c.ctx.kind === 'kedai' && c.status === 'baru', JSON.stringify(c).slice(0, 200));
  });
  await T('Pelanggan: "Tuntutan saya" papar status Diterima + tarikh jangkaan jawapan', async () => {
    await p.evaluate(() => document.getElementById('tnSee').click());
    await p.waitForFunction((n) => document.getElementById('tnBd').textContent.includes(n), no, { timeout: 30000 });
    const t = await p.textContent('#tnBd'); ok(/Diterima/.test(t) && /dijangka/.test(t) && /#KDI-TN01/.test(t), t.slice(0, 200));
  });
  const a = await page(1280);
  await T('Admin: Pusat Tuntutan senaraikan tiket → buka → tutup dengan keputusan bertulis', async () => {
    await a.goto('http://127.0.0.1:8088/admin-tuntutan.html'); await a.waitForFunction(() => window.firebase && firebase.apps.length > 1, null, { timeout: 30000 });
    await a.evaluate((e) => firebase.app('admin').auth().signInWithEmailAndPassword(e, 'AdminRahsia1!'), ADMIN_EMAIL);
    await a.waitForSelector('#lst .row', { timeout: 40000 });
    ok((await a.textContent('#lst')).includes(no), 'senarai');
    await a.evaluate(() => document.querySelector('#lst .row').click());
    await a.waitForSelector('#aS', { timeout: 20000 });
    ok(/Pelanggan TN/i.test(await a.textContent('#det')) && /KDI-TN01/.test(await a.textContent('#det')), 'butiran');
    await a.selectOption('#aS', 'selesai'); await a.fill('#aT', 'ok');
    await a.evaluate(() => document.getElementById('aGo').click());
    await a.waitForFunction(() => /Keputusan bertulis wajib/.test(document.getElementById('aE').textContent), null, { timeout: 15000 });
    await a.selectOption('#aL', 'kedai'); await a.selectOption('#aR', 'refund_manual'); await a.fill('#aT', 'Tuntutan diterima. RM8.80 akan dipulangkan ke akaun anda dalam 3 hari bekerja.');
    await a.evaluate(() => document.getElementById('aGo').click());
    await a.waitForFunction(() => /Keputusan:/.test(document.getElementById('det').textContent), null, { timeout: 20000 });
    if (SHOTS) await a.screenshot({ path: SHOTS + '/tn-admin.png' });
    ok((await dbGet('customers/' + cUid + '/wallet')) === 0, 'wallet tidak berubah');
  });
  await T('Pelanggan nampak keputusan & tindakan', async () => {
    await p.evaluate(() => document.querySelector('#tn .tb [data-t="saya"]').click());
    await p.waitForFunction(() => /Keputusan:/.test(document.getElementById('tnBd').textContent), null, { timeout: 30000 });
    const t = await p.textContent('#tnBd'); ok(/Selesai/.test(t) && /dipulangkan/.test(t) && /Bayaran dipulangkan \(oleh Pasukan MYRIDERKU\)/.test(t), t.slice(0, 300));
    if (SHOTS) await p.screenshot({ path: SHOTS + '/tn-keputusan.png' });
  });
  await T('Rider: kad "Pusat Tuntutan" di bawah Hubungi Pasukan Sokongan MYRIDERKU → buka borang dengan kategori Rider', async () => {
    const r = await page(); await r.addInitScript(() => { try { Object.defineProperty(navigator, 'standalone', { get: () => true }); } catch (e) {} });
    await r.goto('http://127.0.0.1:8088/rider.html'); await r.waitForFunction(() => window.firebase && firebase.apps.some((x) => x.name === 'rider'), null, { timeout: 30000 });
    await r.evaluate(() => firebase.app('rider').auth().signInWithEmailAndPassword('rider.tn@example.test', 'Rahsia123!'));
    await r.waitForSelector('#mrkTuntutan', { state: 'attached', timeout: 60000 });
    await r.evaluate(() => document.getElementById('mrkTuntutan').click());
    await r.waitForSelector('#tn .tb', { timeout: 20000 });
    await r.evaluate(() => document.querySelector('#tn .tb [data-t="baru"]').click());
    await r.waitForSelector('#tnC', { timeout: 20000 });
    ok(/Upah tidak masuk/.test(await r.textContent('#tnC')), await r.textContent('#tnC'));
  });
  await T('Suis MATI → tiada butang/kad tuntutan', async () => {
    await flag('pusatTuntutan', false);
    const q = await page(); await goto(q, 'customer-shop.html'); await login(q, 'pelanggan.tn@example.test'); await new Promise((r) => setTimeout(r, 1500));
    await goto(q, 'customer-shop.html?v=' + vUid + '&o=' + OID); await q.waitForSelector('#tnB', { state: 'attached', timeout: 60000 }); await new Promise((r) => setTimeout(r, 2500));
    ok(await q.$('#tnB.hide'), 'butang masih dipapar');
  });
  if (!BEFORE) await T('Tiada ralat JavaScript', async () => ok(!errs.length, errs.join(' ; ')));
  await br.close();
  for (const r of R) console.log(r.join(' | '));
  const f = R.filter((r) => r[0] === 'FAIL').length;
  console.log(`\nJUMLAH PUSAT TUNTUTAN UI: ${R.length - f}/${R.length} PASS`);
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
