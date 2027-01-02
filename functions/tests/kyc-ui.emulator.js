/* E2E pelayar: Pengesahan Identiti Rider (pengesahan.html, rider.html, admin-pengesahan.html) pada emulator Auth+RTDB+Functions.
   Projek demo-myriderku — tiada sambungan produksi. Cloudinary ditiru oleh stub tempatan (port 8091) yang MENGESAHKAN tandatangan.
   Jalankan (dari folder emulator yang firebase.json-nya menunjuk ke functions/, dengan CLOUDINARY_API_BASE=http://127.0.0.1:8091):
   FIREBASE_SDK_DIR=<node_modules/firebase/> firebase emulators:exec --only auth,database,functions --project demo-myriderku "node functions/tests/kyc-ui.emulator.js" */
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
require('./_buka-laci');
const { chromium } = require('playwright');
const ROOT = process.env.ROOT || path.join(__dirname, '..', '..'), FB = process.env.FIREBASE_SDK_DIR || path.dirname(require.resolve('firebase/package.json')) + '/';
const SHOTS = process.env.SHOTS || null;
const NS = 'demo-myriderku', PROJ = 'demo-myriderku';
const ADMIN_EMAIL = (fs.readFileSync(path.join(ROOT, 'functions', 'index.js'), 'utf8').match(/ADMIN_EMAIL = "([^"]+)"/) || [])[1];

/* Stub Cloudinary: muat naik pelayan (authenticated) + muat turun bertandatangan + padam. */
const CLD_SECRET = 'rahsiaUjianCloudinary_JANGAN_BOCOR', CLD_KEY = '123456789012345', CLD_NAME = 'myriderku-ujian';
const CLD = { store: {}, destroyed: [], uploads: [] };
const cldSig = (p) => crypto.createHash('sha1').update(Object.keys(p).sort().map((k) => k + '=' + p[k]).join('&') + CLD_SECRET).digest('hex');
http.createServer((q, s) => { const ch = []; q.on('data', (c) => ch.push(c)); q.on('end', () => {
  const body = Buffer.concat(ch), u = new URL(q.url, 'http://x'), J = (st, o) => { s.writeHead(st, { 'content-type': 'application/json', 'access-control-allow-origin': '*' }); s.end(JSON.stringify(o)); };
  const pre = '/v1_1/' + CLD_NAME + '/'; if (!u.pathname.startsWith(pre)) return J(404, {});
  const rest = u.pathname.slice(pre.length);
  if (rest === 'image/upload' && q.method === 'POST') {
    const f = Object.fromEntries(new URLSearchParams(body.toString())), { file, api_key, signature, ...sg } = f;
    if (api_key !== CLD_KEY || cldSig(sg) !== signature) return J(401, { error: { message: 'Invalid Signature' } });
    const m = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(file || ''); if (!m) return J(400, { error: { message: 'file' } });
    const pid = sg.folder + '/' + sg.public_id, type = sg.type || 'upload';
    CLD.store[pid] = { public_id: pid, format: 'jpg', type, data: Buffer.from(m[2], 'base64'), mime: 'image/' + m[1] }; CLD.uploads.push({ pid, type });
    return J(200, { public_id: pid, format: 'jpg', type, bytes: m[2].length });
  }
  if (rest === 'image/download' && q.method === 'GET') {
    const { api_key, signature, ...sg } = Object.fromEntries(u.searchParams), r = CLD.store[sg.public_id];
    if (api_key !== CLD_KEY || cldSig(sg) !== signature || +sg.expires_at < Date.now() / 1000) return J(401, {});
    if (!r || r.type !== 'authenticated') return J(404, {});
    s.writeHead(200, { 'content-type': r.mime, 'access-control-allow-origin': '*' }); return s.end(r.data);
  }
  if (rest === 'image/destroy') { const f = Object.fromEntries(new URLSearchParams(body.toString())), { api_key, signature, ...sg } = f; if (cldSig(sg) !== signature) return J(401, {}); CLD.destroyed.push(sg.public_id); delete CLD.store[sg.public_id]; return J(200, { result: 'ok' }); }
  J(404, {});
}); }).listen(8091);

function makePng(w, h, rgb) { const z = require('zlib'), crc = (b) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } c = 0xFFFFFFFF; for (const x of b) c = t[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const chunk = (ty, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(ty), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2; const row = Buffer.alloc(1 + w * 3); for (let x = 0; x < w; x++) { row[1 + x * 3] = rgb[0]; row[2 + x * 3] = (rgb[1] + x) & 255; row[3 + x * 3] = rgb[2]; }
  const raw = Buffer.concat(Array.from({ length: h }, () => row)); return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', z.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]); }

const R = []; let DBG = async () => ''; const T = async (n, f) => { try { await f(); R.push(['PASS', n]); } catch (e) { R.push(['FAIL', n, String(e && e.message || e).split('\n')[0] + ' || ' + (await DBG().catch((x) => 'dbg:' + x))]); } };
const ok = (c, m) => { if (!c) throw new Error(m || 'assert'); };
http.createServer((q, s) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, u === '/' ? 'index.html' : u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
  const t = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' }[path.extname(f)] || 'application/octet-stream'; s.writeHead(200, { 'content-type': t }); fs.createReadStream(f).pipe(s); }).listen(8088);
const cfgPatch = `;(function(){window.RKB_CFG.apiUrl='';var C=window.RKB_CFG.firebase;C.projectId='${PROJ}';C.databaseURL='https://${NS}.firebaseio.com';C.authDomain='localhost';window.MYRIDERKU_FN_BASE='http://127.0.0.1:5001/${PROJ}/asia-southeast1/';
var o=firebase.initializeApp.bind(firebase);firebase.initializeApp=function(c,n){var a=o(c,n);try{a.auth().useEmulator('http://127.0.0.1:9099',{disableWarnings:true})}catch(e){}try{a.database().useEmulator('127.0.0.1',9000)}catch(e){}try{a.functions('asia-southeast1').useEmulator('127.0.0.1',5001)}catch(e){};return a}})();`;
const dbUrl = (p) => `http://127.0.0.1:9000/${p}.json?ns=${NS}&access_token=owner`;
const dbGet = async (p) => (await fetch(dbUrl(p))).json();
const dbPut = async (p, v) => fetch(dbUrl(p), { method: 'PUT', body: JSON.stringify(v) });
const authApi = (ep, b) => fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/${ep}?key=fake`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify(b) }).then((r) => r.json());
async function mkUser(email, pw, verified) { const r = await authApi('accounts:signUp', { email, password: pw }); if (verified) await fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/${PROJ}/accounts:update`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ localId: r.localId, emailVerified: true }) }); return r.localId; }

(async () => {
  { const r = await fetch(`http://127.0.0.1:9000/.settings/rules.json?ns=${NS}`, { method: 'PUT', headers: { authorization: 'Bearer owner' }, body: fs.readFileSync(ROOT + '/rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8') }); if (!r.ok) throw new Error('rules ' + r.status); }
  const br = await chromium.launch();
  const WA = [];
  async function ctx() { const c = await br.newContext({ serviceWorkers: 'block', viewport: { width: 412, height: 900 } });
    await c.route('https://www.gstatic.com/firebasejs/**', (r) => { const n = r.request().url().split('/').pop(); const f = FB + n; fs.existsSync(f) ? r.fulfill({ path: f, contentType: 'text/javascript' }) : r.fulfill({ status: 404, body: '' }); });
    await c.addInitScript(() => { try { sessionStorage.setItem('rkb_skip_install', '1'); } catch (e) {} try { Object.defineProperty(navigator, 'standalone', { get: () => true }); } catch (e) {} });
    await c.route('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js', (r) => r.fulfill({ path: ROOT + '/customer-app/vendor/leaflet/1.9.4/leaflet.js', contentType: 'text/javascript' }));
    await c.route('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css', (r) => r.fulfill({ path: ROOT + '/customer-app/vendor/leaflet/1.9.4/leaflet.css', contentType: 'text/css' }));
    await c.route('**/firebase-config.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(ROOT + '/firebase-config.js', 'utf8') + cfgPatch }));
    await c.route('https://wa.me/**', (r) => { WA.push(r.request().url()); r.fulfill({ contentType: 'text/html', body: '<html><body>WhatsApp</body></html>' }); });
    await c.route(/^https?:\/\/(?!127\.0\.0\.1|localhost|wa\.me)/, (r) => (r.request().url().startsWith('https://www.gstatic.com/firebasejs/') || /leaflet\.min\.(js|css)$/.test(r.request().url())) ? r.fallback() : r.abort());
    return c; }
  const errs = [], alerts = [];
  const watch = (p) => { p.on('pageerror', (e) => errs.push(p.url() + ' :: ' + e.message)); p.on('dialog', (d) => { if (d.type() === 'alert') alerts.push(d.message()); d.accept(); }); };

  const rUid = await mkUser('kyc.rider@example.test', 'Rahsia123!', true);
  await dbPut('riders/' + rUid, { name: 'Ahmad Rider', phone: '0123456789', email: 'kyc.rider@example.test', reg: Date.now() });
  await mkUser(ADMIN_EMAIL, 'AdminRahsia1!', true);
  const cr = await ctx(), pr = await cr.newPage(); watch(pr);
  const signRider = (p) => p.evaluate(() => firebase.app('rider').auth().signInWithEmailAndPassword('kyc.rider@example.test', 'Rahsia123!'));

  await T('Rider baharu: app Rider minta lengkapkan Pengesahan Identiti (tiada pesanan sebelum lulus)', async () => {
    await pr.goto('http://127.0.0.1:8088/rider.html'); await signRider(pr);
    await pr.waitForFunction(() => /Lengkapkan Pengesahan Identiti/.test(document.getElementById('pendT').textContent) && !document.getElementById('pend').classList.contains('hide'), null, { timeout: 30000 });
    ok(await pr.getAttribute('#pendB', 'href') === 'pengesahan.html', 'pautan pengesahan');
    await pr.waitForFunction(() => /Langkah anda: 0\/\d+ siap/.test(document.getElementById('pendL').textContent), null, { timeout: 15000 }); ok(/⬜ Maklumat MyKad/.test(await pr.textContent('#pendL')), 'senarai langkah dipaparkan');
    if (SHOTS) await pr.screenshot({ path: SHOTS + '/kyc-rider-langkah.png' });
    ok(await pr.isHidden('#app'), 'app pesanan tersembunyi');
  });

  const SH = { ic: makePng(320, 200, [200, 30, 30]), selfie: makePng(240, 320, [30, 160, 60]), license: makePng(320, 200, [30, 60, 200]), vehicle: makePng(320, 240, [120, 120, 20]) };
  await T('Borang: simpan maklumat (MyKad salah ditolak), muat naik 4 dokumen ke Cloudinary peribadi, WhatsApp kod, media sosial pilihan, hantar', async () => {
    DBG = async () => JSON.stringify(await pr.evaluate(() => ({ m1: document.getElementById('m1').textContent, m2: document.getElementById('m2').textContent, m5: document.getElementById('m5').textContent, ban: document.getElementById('ban').textContent })));
    await pr.goto('http://127.0.0.1:8088/pengesahan.html'); await pr.waitForSelector('#app:not(.hide)', { timeout: 30000 });
    ok(/Lengkapkan semua langkah/.test(await pr.textContent('#ban')), 'banner mula');
    await pr.fill('#fn', 'Ahmad bin Ali'); await pr.fill('#ic', '12345');
    await pr.click('#save1'); await pr.waitForFunction(() => /MyKad tidak sah/.test(document.getElementById('m1').textContent), null, { timeout: 20000 });
    await pr.fill('#ic', '900101-03-5678'); await pr.check('#cls input[value="B2"]'); await pr.fill('#lx', new Date(Date.now() + 400 * 864e5).toISOString().slice(0, 10));
    await pr.fill('#pl', 'dab 1234'); await pr.fill('#vh', 'Honda Wave hitam'); await pr.selectOption('#jk', 'Motor'); await pr.fill('#en', 'Siti Aminah'); await pr.fill('#er', 'Isteri'); await pr.fill('#ep', '0139998888');
    await pr.click('#save1'); await pr.waitForFunction(() => /Disimpan/.test(document.getElementById('m1').textContent), null, { timeout: 20000 });
    ok(/••••5678/.test(await pr.getAttribute('#ic', 'placeholder')) && (await pr.inputValue('#ic')) === '', 'MyKad dikosongkan selepas simpan; 4 digit sahaja dipapar');
    for (const k of ['ic', 'selfie', 'license', 'vehicle']) {
      await pr.setInputFiles('#docs input[data-k="' + k + '"]', { name: k + '.png', mimeType: 'image/png', buffer: SH[k] });
      await pr.waitForSelector('#docs .doc.ok[data-k="' + k + '"]', { timeout: 30000 });
    }
    ok(CLD.uploads.length === 4 && CLD.uploads.every((x) => x.type === 'authenticated' && x.pid.startsWith('myriderku/kyc/' + rUid + '/')), 'muat naik peribadi: ' + JSON.stringify(CLD.uploads));
    await pr.click('#wa'); await pr.waitForURL(/wa\.me/, { timeout: 20000 });
    const wa = decodeURIComponent(WA[WA.length - 1] || ''); ok(/Kod saya: \d{6}/.test(wa) && /AHMAD BIN ALI/.test(wa), 'mesej WhatsApp: ' + wa);
    await pr.goto('http://127.0.0.1:8088/pengesahan.html'); await pr.waitForSelector('#app:not(.hide)', { timeout: 30000 });
    ok(/^\d{6}$/.test(await pr.textContent('#code')), 'kod dipapar');
    await pr.fill('#tt', '@ahmadrider'); await pr.click('#save2'); await pr.waitForFunction(() => /Disimpan/.test(document.getElementById('m4').textContent), null, { timeout: 20000 });
    await pr.selectOption('#bk', 'MBBEMYKL'); await pr.fill('#ba', '512345678901'); await pr.check('#bo'); await pr.click('#bs');
    await pr.waitForFunction(() => /Disimpan/.test(document.getElementById('m6').textContent), null, { timeout: 20000 });
    ok((await pr.$$('.n.ok')).length === 6, 'semua 6 langkah wajib ditanda siap');
    if (SHOTS) await pr.screenshot({ path: SHOTS + '/kyc-rider-borang.png', fullPage: true });
    await pr.click('#go'); await pr.waitForFunction(() => /Sila tandakan persetujuan/.test(document.getElementById('m5').textContent), null, { timeout: 5000 });
    await pr.check('#cs'); await pr.click('#go');
    await pr.waitForFunction(() => /sedang disemak oleh Pasukan Pengesahan/.test(document.getElementById('ban').textContent), null, { timeout: 20000 });
    ok(await pr.isDisabled('#fn') && await pr.isHidden('#s7'), 'borang dikunci semasa disemak');
    const raw = await dbGet('kyc/' + rUid); ok(raw.status === 'submitted' && !JSON.stringify(raw).includes('900101035678') && !JSON.stringify(raw).includes('base64'), 'RTDB: tiada MyKad penuh / Base64');
    if (SHOTS) await pr.screenshot({ path: SHOTS + '/kyc-rider-dihantar.png' });
  });

  await T('App Rider: status "Menunggu semakan Pasukan Pengesahan"', async () => {
    await pr.goto('http://127.0.0.1:8088/rider.html');
    await pr.waitForFunction(() => /Menunggu semakan Pasukan Pengesahan/.test(document.getElementById('pendT').textContent), null, { timeout: 30000 });
  });

  await T('Akademi Rider: taklimat SOP → 4 situasi KBAT (pilih + alasan + susulan) → hantar', async () => {
    await pr.goto('http://127.0.0.1:8088/rider.html'); ok(await pr.getAttribute('#pendA', 'href') === 'akademi.html', 'pautan Akademi');
    await pr.goto('http://127.0.0.1:8088/akademi.html'); await pr.waitForSelector('#sopQ input', { timeout: 30000 });
    /* soalan & jawapan diacak setiap kali: pilih ikut teks jawapan dalam akademi.js */
    const src = fs.readFileSync(path.join(ROOT, 'functions', 'akademi.js'), 'utf8');
    const BETUL = [...src.matchAll(/, o: (\[[^\]]*\]), a: (\d)/g)].map((m) => eval(m[1])[+m[2]]).concat(require('../akademi-soalan').SOP2.map((x) => x.o[x.a]));
    const jawab = async (betul) => { for (let i = 0; i < 5; i++) { const L = await pr.$$eval('input[name=sq' + i + ']', (x) => x.map((y) => y.closest('label').textContent.trim())); const k = L.findIndex((t) => BETUL.includes(t) === betul); ok(k >= 0, 'pilihan ' + i); await pr.check('input[name=sq' + i + '][value="' + k + '"]'); } };
    await jawab(false); const lama = await pr.textContent('#sopQ');
    await pr.click('#sopGo'); await pr.waitForFunction(() => /4\/5/.test(document.getElementById('m1').textContent) || /Betul/.test(document.getElementById('m1').textContent), null, { timeout: 15000 });
    await pr.waitForFunction((t) => document.getElementById('sopQ').textContent !== t, lama, { timeout: 15000 }).catch(() => {});
    await jawab(true);
    await pr.click('#sopGo'); await pr.waitForSelector('#qs .card', { timeout: 20000 });
    ok((await pr.$$('#qs .card')).length === 4, '4 situasi');
    const why = 'saya utamakan keselamatan dan maklumkan pelanggan dengan jujur';
    for (let i = 0; i < 4; i++) {
      if (await pr.$('input[name=p' + i + ']')) await pr.check('input[name=p' + i + '][value="0"]');
      await pr.fill('#w' + i, why); await pr.click('[data-sv="' + i + '"]');
      await pr.waitForSelector('input[name=f' + i + ']', { timeout: 15000 });
      await pr.check('input[name=f' + i + '][value="0"]'); await pr.fill('#fw' + i, why); await pr.click('[data-sf="' + i + '"]');
      await pr.waitForFunction((k) => /Disimpan/.test(document.querySelector('[data-sf="' + k + '"]').textContent), i, { timeout: 15000 });
    }
    if (SHOTS) await pr.screenshot({ path: SHOTS + '/akademi-rider.png', fullPage: true });
    await pr.click('#sub');
    await pr.waitForFunction(() => /sedang disemak oleh Pasukan Pengesahan/.test(document.getElementById('ban').textContent), null, { timeout: 20000 });
    ok((await dbGet('akademi/' + rUid + '/status')) === 'submitted', 'status submitted');
  });

  const ca = await ctx(), pa = await ca.newPage(); watch(pa);
  await T('Admin: senarai → butiran (gambar peribadi dipapar melalui pautan bertandatangan) → lulus perlu semua semakan → Rider aktif', async () => {
    DBG = async () => JSON.stringify(await pa.evaluate(() => ({ list: (document.getElementById('list') || {}).textContent, det: (document.getElementById('det') || {}).textContent.slice(0, 300) })));
    // Peranti Rider direkod automatik oleh app; simulasikan akaun lain pernah guna telefon yang sama.
    let devs = null; for (let i = 0; i < 40 && !devs; i++) { devs = await dbGet('pembimbing/' + rUid + '/devices'); if (!devs) await new Promise((r) => setTimeout(r, 500)); }
    ok(devs, 'peranti Rider tidak direkod'); const dv = Object.keys(devs)[0];
    ok(await dbGet('devInfo/' + dv + '/ua'), 'model telefon tidak direkod');
    await dbPut('customers/OTHERX1', { name: 'Akaun Kedua Ujian', phone: '60111111111', createdAt: Date.now() }); await dbPut('devUsers/' + dv + '/OTHERX1', Date.now());
    await pa.goto('http://127.0.0.1:8088/admin-pengesahan.html'); await pa.evaluate((e) => firebase.app('admin').auth().signInWithEmailAndPassword(e, 'AdminRahsia1!'), ADMIN_EMAIL);
    await pa.waitForFunction(() => /AHMAD BIN ALI/.test(document.getElementById('list').textContent), null, { timeout: 30000 });
    ok(/\(1\)/.test(await pa.textContent('#nq')), 'kiraan menunggu');
    await pa.click('#list [data-u]');
    await pa.waitForFunction(() => { const im = [...document.querySelectorAll('#det img')]; return im.length === 4 && im.every((i) => i.complete && i.naturalWidth > 0); }, null, { timeout: 30000 });
    const t = await pa.textContent('#det');
    ok(/••••••••5678/.test(t) && /Siti Aminah/i.test(t) && /@ahmadrider/.test(t) && /DAB 1234/.test(t) && /Honda Wave hitam/.test(t), 'butiran dipapar');
    ok(!/900101/.test(t), 'MyKad penuh tidak dipapar');
    ok(/Telefon Rider ini pernah digunakan oleh 1 akaun lain/.test(t) && /Akaun Kedua Ujian/i.test(t), 'amaran banyak akaun');
    const srcs = await pa.$$eval('#det img', (a) => a.map((i) => i.src)); ok(srcs.every((s) => /\/image\/download\?/.test(s) && /type=authenticated/.test(s) && /signature=/.test(s)), 'pautan bertandatangan');
    if (SHOTS) await pa.screenshot({ path: SHOTS + '/kyc-admin-semak.png', fullPage: true });
    await pa.click('#ok'); ok(alerts.some((a) => /Tandakan semua semakan/.test(a)), 'lulus tanpa semakan ditolak');
    ok((await dbGet('riders/' + rUid + '/approved')) !== true, 'belum lulus');
    for (const c of await pa.$$('#det [data-c]')) await c.check();
    await pa.click('#ok');
    await pa.waitForFunction(() => /Tiada permohonan/.test(document.getElementById('list').textContent), null, { timeout: 20000 });
    ok((await dbGet('kyc/' + rUid + '/status')) === 'approved' && (await dbGet('riders/' + rUid + '/approved')) !== true, 'identiti disahkan; akaun menunggu Akademi');
  });

  await T('Admin Akademi: senarai → butiran (skor 6 dimensi, jawapan & alasan) → lulus', async () => {
    await pa.goto('http://127.0.0.1:8088/admin-akademi.html'); await pa.waitForSelector('#list [data-u]', { timeout: 30000 });
    await pa.click('#list [data-u]'); await pa.waitForSelector('#det .qa', { timeout: 20000 });
    const t = await pa.textContent('#det'); ok(/Kesedaran keselamatan/.test(t) && /utamakan keselamatan/.test(t) && /Bagaimana jika/.test(t), 'butiran Akademi');
    if (SHOTS) await pa.screenshot({ path: SHOTS + '/akademi-admin.png', fullPage: true });
    await pa.click('#ok'); await pa.waitForFunction(() => /Tiada calon/.test(document.getElementById('list').textContent), null, { timeout: 20000 });
    ok((await dbGet('akademi/' + rUid + '/status')) === 'passed', 'lulus');
    ok((await dbGet('riders/' + rUid + '/approved')) === true, 'akaun aktif selepas Akademi lulus');
  });

  await T('Rider: selepas lulus, app Rider terbuka (menerima pesanan); halaman pengesahan papar "telah disahkan"', async () => {
    await pr.goto('http://127.0.0.1:8088/rider.html');
    await pr.waitForSelector('#app:not(.hide)', { timeout: 30000 });
    await pr.goto('http://127.0.0.1:8088/pengesahan.html');
    await pr.waitForFunction(() => /telah disahkan/.test(document.getElementById('ban').textContent), null, { timeout: 30000 });
  });

  await T('Tiada ralat JavaScript pada halaman', async () => { ok(!errs.length, errs.join(' | ')); });
  await br.close();
  const pass = R.filter((r) => r[0] === 'PASS').length;
  R.forEach((r) => console.log(r[0] + ' | ' + r[1] + (r[2] ? ' | ' + r[2] : '')));
  console.log('JUMLAH PENGESAHAN IDENTITI UI: ' + pass + '/' + R.length + ' PASS');
  process.exit(pass === R.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
