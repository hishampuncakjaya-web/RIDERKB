/* Ujian pelayar 🎟️ BAUCAR KEDAI, 🛒 TROLI TERTINGGAL & 👥 PESAN BERSAMA — emulator Auth+RTDB+Functions (TIADA produksi).
   Jalankan dari folder emulator: firebase emulators:exec --only auth,database,functions --project demo-myriderku "node functions/tests/tumbuh3-ui.emulator.js"
   Had: push sebenar ke telefon tidak diuji. */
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
  const vUid = await mkUser('vendor.baucar@example.test', 'Rahsia123!');
  const aUid = await mkUser('ketua.grup@example.test', 'Rahsia123!');
  const bUid = await mkUser('rakan.grup@example.test', 'Rahsia123!');
  await dbPut('vendors/' + vUid, { approved: true, name: 'Vendor Baucar', shop: 'Kedai Baucar', email: 'vendor.baucar@example.test' });
  await dbPut('vshops/' + vUid, { name: 'Kedai Baucar', cat: 'Makanan & Minuman', open: true, approved: true, lat: 6.125, lng: 102.238 });
  await dbPut('vmenu/' + vUid, { m1: { n: 'Nasi Kerabu', p: 10, on: true, st: 30 }, m2: { n: 'Teh Ais', p: 3, on: true } });
  await dbPut('customers/' + aUid, { name: 'Ketua Kumpulan', phone: '60123456789', profileComplete: true, status: 'active', createdAt: Date.now() });
  await dbPut('customers/' + bUid, { name: 'Rakan Baik', phone: '60123456780', profileComplete: true, status: 'active', createdAt: Date.now() });
  const page = async (o) => { const c = await ctx(Object.assign({ viewport: { width: 390, height: 844 } }, o || {})); const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); return p; };
  for (const k of ['baucarKedai', 'troliTertinggal', 'pesanBersama']) await flag(k, true);

  const vp = await page();
  await T('Vendor: kad Baucar Kedai → cipta JIMAT10 (10%, min RM20)', async () => {
    await goto(vp, 'vendor.html'); await login(vp, 'vendor.baucar@example.test');
    await vp.waitForFunction(() => !document.getElementById('app').classList.contains('hide'), null, { timeout: 30000 });
    await vp.evaluate(() => { const b = document.querySelector('nav.nav [data-n="menu"]'); b && b.click(); });
    await vp.waitForSelector('#vcCard:not(.hide)', { timeout: 30000 });
    await vp.click('#vcAdd'); await vp.waitForSelector('#vcSheet #vcGo');
    if (SHOTS) await vp.screenshot({ path: SHOTS + '/t3-vendor-baucar-borang.png' });
    await vp.click('#vcGo');
    await vp.waitForFunction(() => /JIMAT10/.test(document.getElementById('vcList').textContent), null, { timeout: 20000 });
    const x = await dbGet('vvouch/' + vUid + '/JIMAT10'); ok(x && x.pct === 10 && x.min === 20, JSON.stringify(x));
    if (SHOTS) await vp.screenshot({ path: SHOTS + '/t3-vendor-baucar.png' });
  });
  const ap = await page();
  await T('Pelanggan: cip baucar di kedai → troli & checkout tunjuk jimat; jumlah = pelayan', async () => {
    await goto(ap, 'customer-shop.html?kedai=' + vUid); await login(ap, 'ketua.grup@example.test');
    await ap.reload(); await ap.waitForSelector('.vc-chip', { timeout: 30000 });
    await ap.evaluate(() => { const e = [...document.querySelectorAll('.it')].find((x) => x.textContent.includes('Nasi Kerabu')); const b = e.querySelector('[data-d="1"]'); b.click(); });
    for (let i = 0; i < 2; i++) await ap.evaluate(() => { const e = [...document.querySelectorAll('.it')].find((x) => x.textContent.includes('Nasi Kerabu')); e.querySelector('[data-d="1"]').click(); });
    await ap.click('.vc-chip'); await ap.waitForTimeout(300);
    const bar = await ap.textContent('#cartbar');
    ok(/RM\s?30\.00/.test(bar), 'troli: ' + bar);   // 3×11=33 → 30 (markup kekal)
    if (SHOTS) await ap.screenshot({ path: SHOTS + '/t3-customer-baucar.png' });
    await ap.click('#cartGo'); await ap.waitForSelector('.vc-line', { timeout: 10000 });
    ok(/−RM\s?3\.00/.test(await ap.textContent('.vc-line')), await ap.textContent('.vc-line'));
    if (SHOTS) await ap.screenshot({ path: SHOTS + '/t3-checkout-baucar.png' });
    await ap.fill('#nm', 'Ketua Kumpulan'); await ap.fill('#ph', '0123456789'); await ap.evaluate(() => document.getElementById('go').click());
    await ap.waitForFunction(() => !document.getElementById('go'), null, { timeout: 30000 });
    const vo = await dbGet('vorders/' + vUid); const o = Object.values(vo || {})[0];
    ok(o && o.total === 30 && o.vc && o.vc.code === 'JIMAT10' && o.markup === 3, JSON.stringify(o && [o.total, o.vc, o.markup]));
  });
  await T('Troli tertinggal: troli disimpan di pelayan (ID & kuantiti) & dipulihkan dari pautan push', async () => {
    await goto(ap, 'customer-shop.html?kedai=' + vUid); await ap.waitForSelector('.it', { timeout: 30000 });
    await ap.evaluate(() => { const e = [...document.querySelectorAll('.it')].find((x) => x.textContent.includes('Teh Ais')); e.querySelector('[data-d="1"]').click(); });
    await new Promise((r) => setTimeout(r, 3500));
    const c = await dbGet('carts/' + aUid); ok(c && c.v === vUid && c.items.m2 === 1, JSON.stringify(c));
    await goto(ap, 'customer-shop.html?kedai=' + vUid + '&troli=1');
    await ap.waitForFunction(() => /1 item/.test((document.getElementById('cartGo') || {}).textContent || ''), null, { timeout: 30000 });
  });
  let gid;
  await T('Pesan Bersama: ketua buka kumpulan → kotak kumpulan & butang kongsi', async () => {
    await ap.waitForSelector('#grBtn', { timeout: 20000 }); await ap.click('#grBtn');
    await ap.waitForSelector('.gr-box #grShare', { timeout: 30000 });
    gid = (await dbGet('grupHost/' + aUid)); ok(/^g/.test(gid || ''), 'gid ' + gid);
    if (SHOTS) await ap.screenshot({ path: SHOTS + '/t3-grup-ketua.png' });
  });
  const bp = await page();
  await T('Pesan Bersama: rakan buka pautan, pilih item & simpan', async () => {
    await goto(bp, 'customer-shop.html'); await login(bp, 'rakan.grup@example.test');
    await goto(bp, 'customer-shop.html?grup=' + gid);
    await bp.waitForSelector('.gr-box #grSave', { timeout: 30000 });
    await bp.evaluate(() => { const e = [...document.querySelectorAll('.it')].find((x) => x.textContent.includes('Nasi Kerabu')); e.querySelector('[data-d="1"]').click(); });
    await bp.click('#grSave');
    await bp.waitForFunction(() => /Rakan B\.[^]*Nasi Kerabu/.test(document.querySelector('.gr-box').textContent), null, { timeout: 20000 });
    if (SHOTS) await bp.screenshot({ path: SHOTS + '/t3-grup-rakan.png' });
  });
  await T('Pesan Bersama: ketua muat semula & tutup → item semua orang masuk troli ketua', async () => {
    await ap.click('#grRef'); await ap.waitForFunction(() => /Rakan B\./.test(document.querySelector('.gr-box').textContent), null, { timeout: 20000 });
    ap.on('dialog', (d) => d.accept());
    await ap.click('#grClose');
    await ap.waitForFunction(() => /DITUTUP/.test(document.querySelector('.gr-box').textContent), null, { timeout: 20000 });
    const t = await ap.textContent('#cartGo'); ok(/2 item/.test(t), t);   // Teh Ais (ketua) + Nasi Kerabu (rakan)
    if (SHOTS) await ap.screenshot({ path: SHOTS + '/t3-grup-tutup.png' });
  });
  if (!BEFORE) await T('Tiada ralat JavaScript', async () => ok(!errs.length, errs.join(' ; ')));
  await br.close();
  for (const r of R) console.log(r.join(' | '));
  const f = R.filter((r) => r[0] === 'FAIL').length;
  console.log(`\nJUMLAH BAUCAR/TROLI/GRUP UI: ${R.length - f}/${R.length} PASS`);
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
