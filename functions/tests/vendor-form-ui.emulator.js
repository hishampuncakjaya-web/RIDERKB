/* Ujian pelayar BORANG PRODUK VENDOR (mudah alih) — emulator Auth+RTDB+Functions, projek demo-myriderku (TIADA produksi).
   Meliputi: harga (Vendor nampak harga sendiri & jumlah diterima sahaja), susun atur modal pada 3 saiz Android,
   papan kekunci (diemulasi dengan mengecilkan viewport seperti interactive-widget=resizes-content),
   "Invalid Signature" Cloudinary → produk kekal, mesej jelas, cuba semula tanpa pendua, JPG/PNG/WebP & maksimum 3,
   dan halaman pesanan Customer (harga jualan akhir sahaja).
   BEFORE=1 → hanya tangkap skrin (untuk versi lama), keputusan tidak dikira gagal.
   Jalankan dari folder emulator: firebase emulators:exec --only auth,database,functions --project demo-myriderku "node functions/tests/vendor-form-ui.emulator.js"
   Had: papan kekunci Android SEBENAR tidak boleh dijalankan dalam Chromium headless; ini emulasi saiz skrin. */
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
    await c.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => r.request().url().startsWith('https://www.gstatic.com/firebasejs/') ? r.fallback() : r.abort());
    return c;
  }
  const vUid = await mkUser('vendor.borang@example.test', 'Rahsia123!');
  await dbPut('vendors/' + vUid, { approved: true, name: 'Vendor Borang', shop: 'Kedai Borang', email: 'vendor.borang@example.test' });
  await dbPut('vshops/' + vUid, { name: 'Kedai Borang', cat: 'Makanan & Minuman', open: true, approved: true, lat: 6.125, lng: 102.238 });
  const inView = (pg, sel) => pg.$eval(sel, (e) => { const r = e.getBoundingClientRect(), H = window.visualViewport ? window.visualViewport.height : innerHeight; return r.height > 0 && r.top >= -1 && r.bottom <= H + 1; });
  const open = async (pg) => {
    await pg.goto('http://127.0.0.1:8088/vendor.html'); await pg.waitForFunction(() => window.RKB && RKB.auth, null, { timeout: 30000 });
    await pg.evaluate(() => RKB.auth.signInWithEmailAndPassword('vendor.borang@example.test', 'Rahsia123!'));
    await pg.waitForFunction(() => !document.getElementById('app').classList.contains('hide'), null, { timeout: 30000 });
    await pg.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' });
    await pg.click('.nav button[data-n="menu"]'); await pg.click('#addI'); await pg.waitForSelector('.modal #mn');
  };
  const SIZES = [['android-kecil', 360, 640], ['pixel-5', 393, 851], ['galaxy-s20-ultra', 412, 915]];

  for (const [nm, W, H] of SIZES) {
    await T(`Saiz ${nm} ${W}×${H}: tajuk & Simpan kelihatan; harga RM6 → Vendor terima RM6.00, tiada markup; papan kekunci tidak menutup medan aktif/Simpan; pulih selepas ditutup`, async () => {
      const c = await ctx({ viewport: { width: W, height: H } }), pg = await c.newPage(); pg.on('pageerror', (e) => errs.push(nm + ': ' + e.message));
      try {
        await open(pg);
        await pg.fill('#mn', 'BURGER UJIAN'); await pg.fill('#mp', '6'); await pg.dispatchEvent('#mp', 'input');
        const pv = await pg.textContent('#pricePreview');
        if (SHOTS) await pg.screenshot({ path: `${SHOTS}/borang-${TAG}-${nm}.png` });
        // Papan kekunci dibuka pada medan harga (≈42% skrin)
        const KB = Math.round(H * 0.42);
        await pg.focus('#mp'); await pg.setViewportSize({ width: W, height: H - KB }); await pg.waitForTimeout(700);
        const kbPrice = await inView(pg, '#mp'), kbSave = await inView(pg, '#msv'), kbTitle = await inView(pg, '#mTitle').catch(() => false);
        if (SHOTS) await pg.screenshot({ path: `${SHOTS}/borang-${TAG}-${nm}-papan-kekunci.png` });
        await pg.focus('#md'); await pg.waitForTimeout(700);
        const kbLast = await inView(pg, '#md'), kbSave2 = await inView(pg, '#msv');
        await pg.evaluate(() => document.activeElement && document.activeElement.blur()); await pg.setViewportSize({ width: W, height: H }); await pg.waitForTimeout(600);
        const restored = await pg.$eval('.mbox', (e) => e.getBoundingClientRect().bottom >= innerHeight - 40), saveAfter = await inView(pg, '#msv');
        ok(/6\.00/.test(pv) && !/Markup|Harga pelanggan|6\.60/.test(pv) && /terima/i.test(pv), 'pratonton harga: ' + pv);
        ok(kbPrice && kbSave, `papan kekunci (harga): medan ${kbPrice}, Simpan ${kbSave}`);
        ok(kbTitle, 'tajuk borang hilang semasa papan kekunci dibuka');
        ok(kbLast && kbSave2, `papan kekunci (medan terakhir): medan ${kbLast}, Simpan ${kbSave2}`);
        ok(restored && saveAfter, 'susun atur tidak pulih selepas papan kekunci ditutup');
      } finally { await c.close(); }
    });
  }

  let pid1 = null;
  await T('Cloudinary "Invalid Signature": produk tetap disimpan SEKALI, mesej difahami (tiada tandatangan mentah), mesej kelihatan; cuba semula berjaya tanpa pendua', async () => {
    const c = await ctx({ viewport: { width: 393, height: 851 } }), pg = await c.newPage(); pg.on('pageerror', (e) => errs.push('sig: ' + e.message));
    try {
      await open(pg);
      await pg.fill('#mn', 'BURGER KING UJIAN'); await pg.fill('#mp', '6');
      await pg.setInputFiles('#mi', [{ name: 'burger.png', mimeType: 'image/png', buffer: makePng(640, 480, [200, 60, 30]) }]);
      CLD.badSig = true; await pg.click('#msv');
      await pg.waitForFunction(() => /gagal/i.test(document.getElementById('merr').textContent) && !document.getElementById('msv').disabled, null, { timeout: 60000 });
      const msg = await pg.textContent('#merr'), btn = await pg.textContent('#msv'), stat = await pg.textContent('#imgStat'), vis = await inView(pg, '#merr'), title = await pg.textContent('#mTitle');
      if (SHOTS) await pg.screenshot({ path: `${SHOTS}/borang-${TAG}-invalid-signature.png` });
      const items = Object.entries((await dbGet('vmenu/' + vUid)) || {}).filter(([, v]) => v.n === 'BURGER KING UJIAN');
      ok(items.length === 1 && !items[0][1].img, 'produk mesti disimpan sekali tanpa gambar: ' + items.length);
      ok(!/String to sign|[0-9a-f]{40}|allowed_formats/.test(msg), 'mesej mentah Cloudinary dipaparkan: ' + msg);
      ok(/Cloudinary|pelayan/.test(msg) && /disimpan/.test(stat + msg), 'mesej: ' + msg + ' | ' + stat);
      ok(vis, 'mesej ralat terpotong / tidak kelihatan');
      ok(/Cuba muat naik semula/.test(btn) && /Edit produk/.test(title), 'butang/tajuk: ' + btn + ' / ' + title);
      CLD.badSig = false; await pg.click('#msv'); await pg.waitForSelector('.modal', { state: 'detached', timeout: 60000 });
      const all = Object.entries((await dbGet('vmenu/' + vUid)) || {}).filter(([, v]) => v.n === 'BURGER KING UJIAN');
      ok(all.length === 1 && all[0][1].imageCount === 1 && all[0][1].imageUrls[0].startsWith('https://res.cloudinary.com/'), 'selepas cuba semula: ' + JSON.stringify(all.map((x) => x[1].imageCount)));
      pid1 = all[0][0];
    } finally { await c.close(); }
  });

  await T('JPG, PNG dan WebP diterima (dimampatkan di pelayar); maksimum 3 gambar; tanpa gambar juga boleh', async () => {
    const c = await ctx({ viewport: { width: 393, height: 851 } }), pg = await c.newPage();
    try {
      await open(pg);
      const files = await pg.evaluate(async () => { const cv = document.createElement('canvas'); cv.width = 320; cv.height = 240; const g = cv.getContext('2d'); g.fillStyle = '#c33'; g.fillRect(0, 0, 320, 240);
        const b64 = (t, q) => new Promise((r) => cv.toBlob((b) => { const fr = new FileReader(); fr.onload = () => r(fr.result.split(',')[1]); fr.readAsDataURL(b); }, t, q));
        return { jpg: await b64('image/jpeg', 0.9), webp: await b64('image/webp', 0.9) }; });
      await pg.fill('#mn', 'TIGA FORMAT'); await pg.fill('#mp', '10');
      await pg.setInputFiles('#mi', [{ name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(files.jpg, 'base64') }, { name: 'b.png', mimeType: 'image/png', buffer: makePng(300, 300, [20, 90, 200]) }, { name: 'c.webp', mimeType: 'image/webp', buffer: Buffer.from(files.webp, 'base64') }]);
      await pg.setInputFiles('#mi', [{ name: 'd.png', mimeType: 'image/png', buffer: makePng(200, 200, [1, 2, 3]) }]);
      ok(/Maksimum 3/.test(await pg.textContent('#merr')), 'had 3');
      await pg.click('#msv'); await pg.waitForSelector('.modal', { state: 'detached', timeout: 60000 }).catch(async (e) => { throw new Error('tidak selesai: ' + (await pg.textContent('#imgStat')) + ' | ' + (await pg.textContent('#merr'))); });
      const it = Object.values((await dbGet('vmenu/' + vUid)) || {}).find((v) => v.n === 'TIGA FORMAT');
      ok(it && it.imageCount === 3, 'imageCount: ' + (it && it.imageCount));
      await pg.click('#addI'); await pg.waitForSelector('.modal #mn'); await pg.fill('#mn', 'TANPA GAMBAR'); await pg.fill('#mp', '5'); await pg.click('#msv'); await pg.waitForSelector('.modal', { state: 'detached', timeout: 30000 });
      const t2 = Object.values((await dbGet('vmenu/' + vUid)) || {}).find((v) => v.n === 'TANPA GAMBAR');
      ok(t2 && t2.p === 5 && !t2.img, 'tanpa gambar');
      await pg.click('#addI'); await pg.waitForSelector('.modal #mn'); await pg.fill('#mn', 'SIFAR'); await pg.fill('#mp', '0'); await pg.click('#msv');
      ok(/RM0\.10/.test(await pg.textContent('#merr')), 'harga RM0 mesti ditolak');
    } finally { await c.close(); }
  });

  await T('Halaman pesanan Customer: setiap baris = harga jualan akhir (RM7 bagi produk RM6), jumlah sepadan; tiada harga Vendor/markup', async () => {
    const cUid = await mkUser('pelanggan.borang@example.test', 'Rahsia123!');
    await dbPut('customers/' + cUid, { name: 'Pelanggan Borang', phone: '0123456789' });
    const oid = 'ordBORANG01';
    await dbPut('vorders/' + vUid + '/' + oid, { ref: 'KDI-BORA', createdAt: Date.now(), customerUid: cUid, vendorUid: vUid, name: 'Pelanggan Borang', phone: '0123456789', status: 'baru', pay: 'cash', delivery: false,
      items: { i0: { n: 'BURGER KING UJIAN', q: 2, p: 6, cp: 7, id: pid1 || 'x' } }, sub: 12, markup: 2, total: 14, serverPriced: true, notes: '[AMBIL SENDIRI]' });
    const c = await ctx({ viewport: { width: 393, height: 851 } }), pg = await c.newPage();
    try {
      await pg.goto('http://127.0.0.1:8088/customer-shop.html'); await pg.waitForFunction(() => window.RKB && RKB.auth, null, { timeout: 30000 });
      await pg.evaluate(() => RKB.auth.signInWithEmailAndPassword('pelanggan.borang@example.test', 'Rahsia123!'));
      await pg.waitForFunction(() => RKB.auth.currentUser, null, { timeout: 30000 });
      await pg.goto(`http://127.0.0.1:8088/customer-shop.html?v=${vUid}&o=${oid}`);
      await pg.waitForFunction(() => /BURGER KING UJIAN/.test(document.body.innerText), null, { timeout: 30000 });
      const row = await pg.evaluate(() => [...document.querySelectorAll('.row')].map((r) => r.innerText.replace(/\s+/g, ' ')).find((t) => /BURGER KING UJIAN/.test(t)));
      if (SHOTS) await pg.screenshot({ path: `${SHOTS}/pesanan-customer-${TAG}.png` });
      ok(/RM 14\.00/.test(row) && !/RM 12\.00/.test(row), 'baris item: ' + row);
      ok(!/markup|Markup/.test(await pg.evaluate(() => document.body.innerText)), 'markup dipaparkan kepada Customer');
    } finally { await c.close(); }
  });

  if (!BEFORE) await T('Tiada ralat JavaScript', async () => ok(!errs.length, errs.join(' ; ')));
  await br.close();
  for (const r of R) console.log(r.join(' | '));
  const f = R.filter((r) => r[0] === 'FAIL').length;
  console.log(`\nJUMLAH BORANG VENDOR (${TAG}): ${R.length - R.filter((r) => r[0] !== 'PASS').length}/${R.length} PASS`);
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
