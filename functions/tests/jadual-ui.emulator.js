/* Ujian pelayar 🗓️ PRA-PESANAN & 🌙 MOD RAMADAN — emulator Auth+RTDB+Functions (TIADA produksi). */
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
  const vUid = await mkUser('vendor.jadual@example.test', 'Rahsia123!');
  const cUid = await mkUser('pelanggan.jadual@example.test', 'Rahsia123!');
  const AEM = require('fs').readFileSync(__dirname + '/../index.js', 'utf8').match(/ADMIN_EMAIL\s*=\s*["']([^"']+)["']/)[1];
  await mkUser(AEM, 'AdminRahsia1!');
  await dbPut('vendors/' + vUid, { approved: true, name: 'Vendor Jadual', shop: 'Gerai Juadah' });
  await dbPut('vshops/' + vUid, { name: 'Gerai Juadah', cat: 'Makanan & Minuman', open: false, approved: true, lat: 6.125, lng: 102.238 });
  await dbPut('vmenu/' + vUid, { m1: { n: 'Murtabak Daging', p: 10, on: true }, m2: { n: 'Air Tebu', p: 3, on: true, rb: true } });
  await dbPut('customers/' + cUid, { name: 'Pelanggan Jadual', phone: '60123456789', profileComplete: true, status: 'active', createdAt: now });
  await dbPut('vorders/' + vUid + '/oldDone001', { status: 'selesai', customerUid: cUid, createdAt: now - 2 * DAY, total: 9 });
  await dbPut('custOrders/' + cUid + '/oldDone001', { k: 'm', v: vUid, at: now - 2 * DAY, pay: 'cash' });
  for (const k of ['jadualPesanan', 'modRamadan']) await flag(k, true);
  const page = async (w) => { const c = await ctx({ viewport: { width: w || 390, height: 844 } }); const pg = await c.newPage(); pg.on('pageerror', (e) => errs.push(e.message)); return pg; };

  await T('Admin: Tetapan Ramadan disimpan dari Admin → Ciri', async () => {
    const q = await page(1200);
    await q.goto('http://127.0.0.1:8088/admin-ciri.html'); await q.waitForFunction(() => window.firebase && firebase.apps.length > 1, null, { timeout: 30000 });
    await q.evaluate((e) => firebase.app('admin').auth().signInWithEmailAndPassword(e, 'AdminRahsia1!'), AEM);
    await q.waitForSelector('[data-ramset]', { timeout: 60000 }); await q.click('[data-ramset]'); await q.waitForSelector('#rmS');
    await q.fill('#rmS', ymd(D0)); await q.fill('#rmE', ymd(D0 + 29 * DAY));
    for (const [id, v] of [['#rmI0', '19:20'], ['#rmI1', '19:24'], ['#rmM0', '05:55'], ['#rmM1', '05:47']]) await q.fill(id, v);
    await q.click('[data-ramsave]'); await q.waitForFunction(() => /Disimpan/.test((document.querySelector('.ram-out') || {}).textContent || ''), null, { timeout: 30000 });
    const c = await dbGet('settings/ramadan'); ok(c && c.start === ymd(D0) && c.iftar[0] === '19:20', JSON.stringify(c));
    if (SHOTS) await q.screenshot({ path: SHOTS + '/j-admin.png' });
  });
  await T('Vendor: hidupkan Terima pra-pesanan & tanda produk Juadah Berbuka', async () => {
    const q = await page(); await goto(q, 'vendor.html'); await login(q, 'vendor.jadual@example.test');
    await q.waitForFunction(() => !document.getElementById('app').classList.contains('hide'), null, { timeout: 60000 });
    await q.evaluate(() => { const b = document.querySelector('nav.nav [data-n="menu"]'); b && b.click(); });
    await q.waitForSelector('#jdCard:not(.hide) #jdPre', { timeout: 60000 });
    await q.evaluate(() => document.getElementById('jdPre').click());
    await q.waitForFunction(() => /Dihidupkan/.test(document.getElementById('toast').textContent), null, { timeout: 15000 });
    ok((await dbGet('vshops/' + vUid + '/pre')) === true, 'pre');
    if (SHOTS) await q.evaluate(() => document.getElementById('jdCard').scrollIntoView()), await q.screenshot({ path: SHOTS + '/j-vcard.png' });
    await q.evaluate(() => itemModal('m1')); await q.waitForSelector('#mrb', { timeout: 10000 });
    await q.evaluate(() => document.getElementById('mrb').click()); await q.evaluate(() => document.getElementById('msv').click());
    await q.waitForFunction(() => 1, null); await new Promise((r) => setTimeout(r, 2500));
    ok((await dbGet('vmenu/' + vUid + '/m1/rb')) === true && (await dbGet('vmenu/' + vUid + '/m1/n')) === 'Murtabak Daging', 'rb');
  });
  const p = await page();
  await T('Pelanggan: kotak Ramadan + Bazar Ramadan; kedai tutup ditanda Pra-pesan', async () => {
    await goto(p, 'customer-shop.html'); await login(p, 'pelanggan.jadual@example.test'); await p.reload();
    await p.waitForSelector('#ramBox #bzRow .ao-it', { timeout: 60000 });
    const t = await p.textContent('#ramBox'); ok(/Ramadan hari ke-1/.test(t) && /Berbuka ≈ 7:20 malam/.test(t) && /Air Tebu/.test(t) && /Murtabak/.test(t) && /anggaran/.test(t), t);
    ok(/Pra-pesan/.test(await p.textContent('.mk-card.off')), 'lencana');
    if (SHOTS) await p.screenshot({ path: SHOTS + '/j-home.png' });
  });
  await T('Pelanggan: kedai tutup → checkout wajib jadualkan; pilih slot sebelum berbuka esok', async () => {
    await p.click('.mk-card.off'); await p.waitForSelector('.it [data-d="1"]', { timeout: 30000 });
    await p.evaluate(() => document.querySelector('.it [data-d="1"]').click());
    await p.click('#cartGo'); await p.waitForSelector('#jdBox .jd-slots button', { timeout: 30000 });
    ok(!(await p.$('#jdWhen [data-w="now"]')) && /Hantar pra-pesanan/.test(await p.textContent('#go')), 'wajib jadual: '+(await p.textContent('#go'))+' | '+(await p.innerHTML('#jdWhen')));
    const esok = await p.$('#jdBox [data-di="1"]'); if (esok) await p.evaluate(() => document.querySelector('#jdBox [data-di="1"]').click());
    await p.evaluate(() => document.querySelector('#jdBox .jd-slots button.berbuka').click());
    ok(/sebelum berbuka/.test(await p.textContent('.jd-note')), await p.textContent('.jd-note'));
    if (SHOTS) await p.evaluate(() => document.getElementById('jdBox').scrollIntoView()), await p.screenshot({ path: SHOTS + '/j-checkout.png' });
    await p.fill('#nm', 'Pelanggan Jadual'); await p.fill('#ph', '0123456789');
    await p.evaluate(() => document.getElementById('go').click());
    await p.waitForSelector('.jd-trk', { timeout: 30000 });
    ok(/Pra-pesanan untuk/.test(await p.textContent('.jd-trk')) && /Menunggu kedai/.test(await p.textContent('.jd-trk')), await p.textContent('.jd-trk'));
    const o = Object.values((await dbGet('vorders/' + vUid)) || {}).find((x) => x.sched); ok(o && o.sched.kind === 'berbuka' && o.pay === 'cash', JSON.stringify(o && o.sched));
  });
  await T('Vendor: pra-pesanan ditanda, Terima dikunci, Sahkan → pelanggan nampak Disahkan; tiada bunyi berulang', async () => {
    const q = await page(); await goto(q, 'vendor.html'); await login(q, 'vendor.jadual@example.test');
    await q.waitForFunction(() => !document.getElementById('app').classList.contains('hide'), null, { timeout: 60000 });
    try { await q.waitForSelector('#olist .jd-tag', { state: 'attached', timeout: 30000 }); } catch (e) { if (SHOTS) await q.screenshot({ path: SHOTS + '/j-dbg.png' }); throw new Error('tiada jd-tag: ' + (await q.textContent('#olist')).slice(0, 300) + ' | ' + JSON.stringify(await q.evaluate(() => (window.ORDERS || []).map((o) => [o.status, !!o.sched])))); }
    await q.evaluate(() => { const d = document.querySelector('#olist details.oc'); if (d) d.open = true; document.querySelectorAll('.mrk-alert,.mrka,[class*="alert-ov"]').forEach((x) => x.remove()); });
    const t = await q.textContent('#olist details.oc'); ok(/Pra-pesanan:/.test(t) && /sebelum berbuka/.test(t) && /Terima \(mulai/.test(t), t.slice(0, 300));
    ok(await q.evaluate(() => ORDERS.filter(DUE).length === 0 && !document.querySelector('#olist [data-a="acc"]')), 'bunyi/terima');
    if (SHOTS) await q.screenshot({ path: SHOTS + '/j-vorder.png' });
    await q.evaluate(() => document.querySelector('#olist [data-a="pok"]').click());
    await q.waitForFunction(() => /Disahkan — pelanggan/.test(document.getElementById('olist').textContent), null, { timeout: 20000 });
    await p.waitForFunction(() => /Disahkan oleh kedai/.test((document.querySelector('.jd-trk') || {}).textContent || ''), null, { timeout: 20000 });
  });
  await T('Suis MATI → tiada kotak Ramadan, kedai tutup tidak boleh dibuka', async () => {
    for (const k of ['jadualPesanan', 'modRamadan']) await flag(k, false);
    const q = await page(); await goto(q, 'customer-shop.html'); await login(q, 'pelanggan.jadual@example.test'); await q.reload();
    await q.waitForSelector('.mk-card', { timeout: 60000 }); await q.waitForTimeout(3000);
    ok(!(await q.$('#ramBox')) && !/Pra-pesan/.test(await q.textContent('#v')), 'masih dipaparkan');
  });
  if (!BEFORE) await T('Tiada ralat JavaScript', async () => ok(!errs.length, errs.join(' ; ')));
  await br.close();
  for (const r of R) console.log(r.join(' | '));
  const f = R.filter((r) => r[0] === 'FAIL').length;
  console.log(`\nJUMLAH PRA-PESANAN & RAMADAN UI: ${R.length - f}/${R.length} PASS`);
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
