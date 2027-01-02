/* Ujian pelayar 🍱 TEMPAHAN PUKAL & KATERING — emulator Auth+RTDB+Functions (TIADA produksi). */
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

const R = []; const T = async (n, f) => { try { await f(); R.push(['PASS', n]); } catch (e) { R.push([BEFORE ? 'GAGAL(sebelum)' : 'FAIL', n, String(e && e.message || e).split('\n')[0] + ' @' + ((String(e && e.stack).match(/katering-ui\.emulator\.js:(\d+)/) || [])[1] || '')]); } };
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
  const vUid = await mkUser('vendor.pukal@example.test', 'Rahsia123!');
  const cUid = await mkUser('pelanggan.pukal@example.test', 'Rahsia123!');
  await dbPut('vendors/' + vUid, { approved: true, name: 'Vendor Pukal', shop: 'Dapur Kenduri' });
  await dbPut('vshops/' + vUid, { name: 'Dapur Kenduri', cat: 'Makanan & Minuman', open: true, approved: true, lat: 6.125, lng: 102.238 });
  await dbPut('vmenu/' + vUid, { m1: { n: 'Nasi Minyak Ayam', p: 9, on: true, st: 10 }, m2: { n: 'Air Sirap Bandung', p: 1.5, on: true } });
  await dbPut('customers/' + cUid, { name: 'Pelanggan Pukal', phone: '60123456789', profileComplete: true, status: 'active', createdAt: now });
  await flag('tempahanPukal', true);
  const page = async (w) => { const c = await ctx({ viewport: { width: w || 390, height: 844 } }); const pg = await c.newPage(); pg.on('pageerror', (e) => errs.push(e.message)); return pg; };
  const v = await page();
  await T('Vendor: hidupkan Tempahan Pukal (min 30 pax, notis 48 jam)', async () => {
    await goto(v, 'vendor.html'); await login(v, 'vendor.pukal@example.test');
    await v.waitForFunction(() => !document.getElementById('app').classList.contains('hide'), null, { timeout: 60000 });
    await v.evaluate(() => { const b = document.querySelector('nav.nav [data-n="menu"]'); b && b.click(); });
    await v.waitForSelector('#pkCard:not(.hide) #pkOn', { timeout: 60000 });
    await v.fill('#pkMin', '30'); await v.selectOption('#pkNt', '48'); await v.evaluate(() => { document.getElementById('pkOn').checked = true; document.getElementById('pkSave').click(); });
    await v.waitForFunction(() => /disimpan/.test(document.getElementById('toast').textContent), null, { timeout: 15000 });
    const c = await dbGet('vshops/' + vUid + '/pukal'); ok(c && c.on === true && c.min === 30 && c.notice === 48, JSON.stringify(c));
  });
  const p = await (async () => { const c = await ctx({ viewport: { width: 390, height: 844 }, geolocation: { latitude: 6.135, longitude: 102.245 }, permissions: ['geolocation'] }); const pg = await c.newPage(); pg.on('pageerror', (e) => errs.push(e.message)); return pg; })();
  await T('Pelanggan: kad Tempahan Pukal di kedai → hantar permintaan 40 pax (kuantiti melebihi stok harian)', async () => {
    await goto(p, 'customer-shop.html'); await login(p, 'pelanggan.pukal@example.test'); await p.reload();
    await p.waitForSelector('.mk-card[data-u]', { timeout: 60000 }); await p.click('.mk-card[data-u]');
    await p.waitForSelector('#pkBtn', { timeout: 30000 }); ok(/min 30 pax · notis 48 jam/.test(await p.textContent('#pkBtn')), await p.textContent('#pkBtn'));
    await p.click('#pkBtn'); await p.waitForSelector('#pkSheet .pk-it', { timeout: 30000 });
    await p.fill('#pkPax', '40'); await p.fill('#pkD', ymd(D0 + 4 * DAY)); await p.selectOption('#pkT', String(12 * 60));
    await p.fill('[data-q="m1"]', '40'); await p.fill('[data-q="m2"]', '40');
    await p.evaluate(() => document.querySelector('#pkEv [data-ev="tahlil"]').click());
    ok(/RM\s?500\.00/.test(await p.textContent('#pkEst')), await p.textContent('#pkEst'));   // (9+1)*40 + (1.5+1)*40 = 400 + 100 → harga pelanggan biasa
    if (SHOTS) await p.screenshot({ path: SHOTS + '/k-sheet.png' });
    const hit = await p.evaluate(() => { const b = document.getElementById('pkGo'); b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e === b ? 'ok' : (e ? e.tagName + '#' + e.id + '.' + e.className : 'null') + ' r=' + JSON.stringify(r); });
    ok(hit === 'ok', 'butang dilindungi: ' + hit);
    await p.fill('#pkNm', 'Pelanggan Pukal'); await p.fill('#pkPh', '0123456789');
    await p.evaluate(() => document.getElementById('pkGo').click());
    try { await p.waitForFunction(() => !document.getElementById('pkSheet'), null, { timeout: 30000 }); } catch (e) { throw new Error('borang: ' + (await p.textContent('#pkErr'))); }
    const L = await dbGet('pukalC/' + cUid); ok(L && Object.keys(L).length === 1, 'indeks');
  });
  let rid;
  await T('Vendor: permintaan dipaparkan → Terima dengan nota', async () => {
    await v.evaluate(() => loadPK()); await v.waitForSelector('#pkCard [data-pkok]', { timeout: 30000 });
    const t = await v.textContent('#pkCard'); ok(/40 pax · Tahlil/.test(t) && /40× Nasi Minyak Ayam/.test(t) && /1 baharu/.test(t), t.slice(0, 300));
    const ans = ['2', 'Insya-Allah siap']; const dh = (d) => d.accept(ans.shift() || ''); v.on('dialog', dh);   // bilangan rider, kemudian nota
    await v.evaluate(() => document.querySelector('#pkCard [data-pkok]').click()); await v.waitForFunction(() => /menunggu bayaran/i.test(document.getElementById('pkCard').textContent), null, { timeout: 30000 });
    v.off('dialog', dh); rid = Object.keys(await dbGet('pukalC/' + cUid))[0]; ok((await dbGet('pukal/' + rid + '/status')) === 'terima' && (await dbGet('pukal/' + rid + '/riders')) === 2, 'status/riders');
    if (SHOTS) await v.evaluate(() => document.getElementById('pkCard').scrollIntoView()), await v.screenshot({ path: SHOTS + '/k-vendor.png' });
  });
  await T('Pelanggan: "Tempahan pukal saya" → Teruskan & bayar: Tunai dibuang, item & masa dikunci', async () => {
    await p.goto('http://127.0.0.1:8088/customer-shop.html'); await p.waitForSelector('#pkHomeBox [data-pkgo]', { timeout: 60000 });
    ok(/2 rider/.test(await p.textContent('#pkHomeBox')) && /Diterima kedai/.test(await p.textContent('#pkHomeBox')) && /Insya-Allah siap/.test(await p.textContent('#pkHomeBox')), await p.textContent('#pkHomeBox'));
    if (SHOTS) await p.screenshot({ path: SHOTS + '/k-home.png' });
    await p.evaluate(() => document.querySelector('#pkHomeBox [data-pkgo]').click()); await p.waitForSelector('#jdBox .pk-on', { timeout: 30000 });
    ok(!(await p.$('#pay [data-p="cash"]')) && /Bayar tempahan pukal/.test(await p.textContent('#go')) && /40 pax/.test(await p.textContent('#jdBox')) && /40× Nasi Minyak Ayam/.test(await p.textContent('.checkout-lines')), 'checkout');
    if (SHOTS) await p.screenshot({ path: SHOTS + '/k-checkout.png', fullPage: true });
    ok(!(await p.$('#addrBox.hide')), 'mod hantar dipilih automatik');
    await p.fill('#addr', 'Dewan Orang Ramai Taman Ujian'); await p.focus('#nm'); await new Promise((r) => setTimeout(r, 1500)); await p.evaluate(() => document.getElementById('gps').click());
    await p.waitForFunction(() => /2 rider ×/.test(document.getElementById('feeRow').textContent), null, { timeout: 30000 });
    const fr = await p.textContent('#feeRow'); ok(/2 rider × RM\s?5\.00 = RM\s?10\.00/.test(fr) && /RM\s?510\.00/.test(await p.textContent('#go')), fr + ' | ' + await p.textContent('#go'));
    if (SHOTS) await p.evaluate(() => document.getElementById('feeRow').scrollIntoView({ block: 'center' })), await p.screenshot({ path: SHOTS + '/k-fee.png' });
    await p.fill('#nm', 'Pelanggan Pukal'); await p.fill('#ph', '0123456789');
    const dbg = await p.evaluate(() => JSON.stringify({ q: typeof quote !== 'undefined' && quote, g: typeof geo !== 'undefined' && geo, m: typeof QM !== 'undefined' && QM }));
    await p.evaluate(() => document.getElementById('go').click());
    let st = null; for (let i = 0; i < 30; i++) { st = await dbGet('pukal/' + rid); if (st && st.status === 'dipesan') break; await new Promise((r) => setTimeout(r, 1000)); }
    ok(st.status === 'dipesan' && st.orderId, 'ralat checkout: ' + dbg + ' ' + (await p.textContent('#err').catch(() => '?')) + ' | ' + st.status);
    const o = await dbGet('vorders/' + vUid + '/' + st.orderId); ok(o && o.pay === 'online' && o.pukal.pax === 40 && o.sched.kind === 'pukal' && o.total === 500 && o.riders === 2 && o.fee === 10 && o.preOk === true, JSON.stringify(o).slice(0, 300));
  });
  await T('Vendor: pesanan ditanda Tempahan pukal · 40 pax', async () => {
    const oid = (await dbGet('pukal/' + rid)).orderId;   // simulasi: Admin sahkan bayaran Transfer/QR (vendor hanya nampak selepas itu)
    await dbPut('vorders/' + vUid + '/' + oid + '/payHold', null); await dbPut('vorders/' + vUid + '/' + oid + '/paymentStatus', 'paid');
    await v.reload(); await v.waitForFunction(() => !document.getElementById('app').classList.contains('hide'), null, { timeout: 60000 });
    await v.waitForSelector('.jd-tag', { state: 'attached', timeout: 60000 });
    ok(/Tempahan pukal · 40 pax/.test(await v.evaluate(() => [...document.querySelectorAll('.jd-tag')].map((e) => e.textContent).join(' '))), 'tag');
  });
  await T('Suis MATI: kad Tempahan Pukal tidak dipaparkan', async () => {
    await flag('tempahanPukal', false);
    const q = await page(); await goto(q, 'customer-shop.html'); await q.waitForSelector('.mk-card[data-u]', { timeout: 60000 }); await q.click('.mk-card[data-u]');
    await q.waitForSelector('.it', { timeout: 30000 }); ok(!(await q.$('#pkBtn')), 'kad muncul');
  });
  if (!BEFORE) await T('Tiada ralat JavaScript', async () => ok(!errs.length, errs.join(' ; ')));
  await br.close();
  for (const r of R) console.log(r.join(' | '));
  const f = R.filter((r) => r[0] === 'FAIL').length;
  console.log(`\nJUMLAH TEMPAHAN PUKAL UI: ${R.length - f}/${R.length} PASS`);
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
