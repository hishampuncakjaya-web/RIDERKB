/* Ujian pelayar AKAUN PELANGGAN (E-mel + Google) — emulator Auth+RTDB+Functions, projek demo-myriderku (TIADA produksi).
   Dasar: lihat tanpa akaun; akaun WAJIB semasa transaksi. Sesi tetamu dihubungkan (UID kekal).
   Jalankan dari folder emulator: firebase emulators:exec --only auth,database,functions --project demo-myriderku "node functions/tests/customer-auth-ui.emulator.js"
   Had: Google diuji melalui skrin log masuk Google palsu emulator Auth — bukan Google sebenar. */
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = process.env.ROOT || path.join(__dirname, '..', '..'), FB = process.env.FIREBASE_SDK_DIR, SHOTS = process.env.SHOTS || '';
const NS = 'demo-myriderku', PROJ = 'demo-myriderku';
const R = []; const T = async (n, f) => { try { await f(); R.push(['PASS', n]); } catch (e) { R.push(['FAIL', n, String(e && e.message || e).split('\n').slice(0, 6).join(' ~ ').slice(0, 700)]); } };
const ok = (c, m) => { if (!c) throw new Error(m || 'assert'); };
http.createServer((q, s) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, u === '/' ? 'index.html' : u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
  const t = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' }[path.extname(f)] || 'application/octet-stream'; s.writeHead(200, { 'content-type': t }); fs.createReadStream(f).pipe(s); }).listen(8088);
const cfgPatch = `;(function(){window.RKB_CFG.apiUrl='';var C=window.RKB_CFG.firebase;C.projectId='${PROJ}';C.databaseURL='https://${NS}.firebaseio.com';C.authDomain='localhost';window.MYRIDERKU_FN_BASE='http://127.0.0.1:5001/${PROJ}/asia-southeast1/';
var o=firebase.initializeApp.bind(firebase);firebase.initializeApp=function(c,n){var a=o(c,n);try{a.auth().useEmulator('http://127.0.0.1:9099',{disableWarnings:true})}catch(e){}try{a.database().useEmulator('127.0.0.1',9000)}catch(e){}try{a.functions('asia-southeast1').useEmulator('127.0.0.1',5001)}catch(e){};return a}})();`;
const dbUrl = (p) => `http://127.0.0.1:9000/${p}.json?ns=${NS}&access_token=owner`;
const dbGet = async (p) => (await fetch(dbUrl(p))).json();
const dbPut = async (p, v) => fetch(dbUrl(p), { method: 'PUT', body: JSON.stringify(v) });
const authApi = (ep, b) => fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/${ep}?key=fake`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify(b) }).then((r) => r.json());
async function mkUser(email, pw) { const r = await authApi('accounts:signUp', { email, password: pw }); await fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/${PROJ}/accounts:update`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ localId: r.localId, emailVerified: true }) }); return r.localId; }
const lookup = async (uid) => ((await authApi('accounts:lookup', { localId: [uid] })).users || [])[0] || null;

(async () => {
  { const r = await fetch(`http://127.0.0.1:9000/.settings/rules.json?ns=${NS}`, { method: 'PUT', headers: { authorization: 'Bearer owner' }, body: fs.readFileSync(ROOT + '/rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8') }); if (!r.ok) throw new Error('rules ' + r.status); }
  const br = await chromium.launch(); const errs = [];
  async function ctx() {
    const c = await br.newContext({ serviceWorkers: 'block', isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } });
    await c.route('https://www.gstatic.com/firebasejs/**', (r) => { const f = FB + r.request().url().split('/').pop(); fs.existsSync(f) ? r.fulfill({ path: f, contentType: 'text/javascript' }) : r.fulfill({ status: 404, body: '' }); });
    await c.route('**/firebase-config.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(ROOT + '/firebase-config.js', 'utf8') + cfgPatch }));
    await c.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => r.request().url().startsWith('https://www.gstatic.com/firebasejs/') ? r.fallback() : r.abort());
    return c;
  }
  const watch = (p) => { p.on('pageerror', (e) => errs.push(p.url() + ' :: ' + e.message)); p.on('dialog', (d) => d.accept()); };
  const vUid = await mkUser('kedai.akaun@example.test', 'Rahsia123!');
  await dbPut('vendors/' + vUid, { approved: true, name: 'Kedai Akaun', shop: 'Kedai Akaun', email: 'kedai.akaun@example.test' });
  await dbPut('vshops/' + vUid, { name: 'Kedai Akaun', cat: 'Makanan & Minuman', open: true, approved: true, lat: 6.125, lng: 102.238 });
  await dbPut('vmenu/' + vUid, { m1: { n: 'Nasi Kerabu', p: 8, st: -1, on: true, c: 'Nasi' } });
  const exist = await mkUser('lama@example.test', 'KataLaluan123');

  /* Buka kedai, tambah 1 item, isi borang checkout (Ambil sendiri, Tunai) */
  async function toCheckout(p, nm, ph) {
    await p.goto('http://127.0.0.1:8088/customer-shop.html?kedai=' + vUid);
    await p.waitForSelector('button[data-k="m1"][data-d="1"]', { timeout: 30000 });
    await p.click('button[data-k="m1"][data-d="1"]'); await p.click('#cartGo');
    await p.waitForSelector('#go'); await p.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' }); await p.fill('#nm', nm); await p.fill('#ph', ph);
  }
  const orders = async () => Object.values((await dbGet('vorders/' + vUid)) || {});
  const uidOf = (p) => p.evaluate(() => { const u = firebase.auth().currentUser; return u ? { uid: u.uid, anon: u.isAnonymous, email: u.email, prov: (u.providerData || []).map((x) => x.providerId) } : null; });

  const c1 = await ctx(), p1 = await c1.newPage(); watch(p1);
  await T('Melihat kedai & menu tanpa akaun: tiada tetingkap daftar dipaparkan', async () => {
    await p1.goto('http://127.0.0.1:8088/customer-shop.html?kedai=' + vUid);
    await p1.waitForSelector('button[data-k="m1"][data-d="1"]', { timeout: 30000 }); await p1.waitForTimeout(1200);
    ok(!(await p1.$('#mra')), 'tetingkap akaun tidak sepatutnya muncul semasa melihat');
  });
  let guestUid = null;
  await T('Checkout sebagai tetamu → tetingkap Daftar/Log masuk muncul; Tutup → tiada pesanan dibuat, mesej jelas', async () => {
    await toCheckout(p1, 'Aina Pelanggan', '0123456789');
    await p1.evaluate(() => RKB.ensureGuestAuth()); guestUid = (await uidOf(p1)).uid;
    await p1.click('#go'); await p1.waitForSelector('#mra .sh', { timeout: 10000 });
    ok(/Daftar akaun MYRIDERKU/.test(await p1.textContent('#mraT')), 'tajuk daftar');
    ok(await p1.isVisible('#mraG'), 'butang Google'); ok((await p1.inputValue('#mraN')).toUpperCase() === 'AINA PELANGGAN', 'nama dibawa dari borang');
    if (SHOTS) await p1.screenshot({ path: SHOTS + '/akaun-daftar.png' });
    await p1.click('#mra .mra-x'); await p1.waitForSelector('#mra', { state: 'detached' });
    ok(/Daftar atau log masuk untuk meneruskan/.test(await p1.textContent('#err')), 'mesej batal: ' + await p1.textContent('#err'));
    ok((await orders()).length === 0, 'tiada pesanan');
  });
  await T('Pengesahan borang: e-mel salah & kata laluan < 8 aksara ditolak dengan mesej Bahasa Melayu', async () => {
    await p1.click('#go'); await p1.waitForSelector('#mra .sh');
    await p1.fill('#mraE', 'bukan-emel'); await p1.fill('#mraP', 'Rahsia123'); await p1.click('#mraGo');
    ok(/e-mel yang sah/.test(await p1.textContent('#mraM')), 'e-mel: ' + await p1.textContent('#mraM'));
    await p1.fill('#mraE', 'aina@example.test'); await p1.fill('#mraP', 'pendek'); await p1.click('#mraGo');
    ok(/sekurang-kurangnya 8 aksara/.test(await p1.textContent('#mraM')), 'kata laluan: ' + await p1.textContent('#mraM'));
  });
  await T('Daftar dengan e-mel → sesi tetamu DIHUBUNGKAN (UID sama), akaun kekal, e-mel pengesahan dihantar, pesanan dibuat atas UID itu', async () => {
    await p1.fill('#mraP', 'Rahsia1234'); await p1.click('#mraGo');
    await p1.waitForSelector('#mra', { state: 'detached', timeout: 15000 });
    const u = await uidOf(p1); ok(u && !u.anon && u.email === 'aina@example.test', 'akaun: ' + JSON.stringify(u));
    ok(u.uid === guestUid, 'UID kekal selepas dihubungkan (' + guestUid + ' → ' + u.uid + ')');
    ok(u.prov.includes('password'), 'penyedia e-mel');
    for (let i = 0; i < 40 && !(await orders()).length; i++) await p1.waitForTimeout(300);
    const o = await orders(); ok(o.length === 1 && o[0].customerUid === guestUid, 'pesanan: ' + JSON.stringify(o.map((x) => x.customerUid)));
    const lk = await lookup(guestUid); ok(lk && lk.email === 'aina@example.test' && String(lk.displayName).toUpperCase() === 'AINA PELANGGAN', 'rekod Auth: ' + JSON.stringify(lk && { e: lk.email, n: lk.displayName }));
    const oob = await (await fetch(`http://127.0.0.1:9099/emulator/v1/projects/${PROJ}/oobCodes`)).json();
    ok((oob.oobCodes || []).some((x) => x.email === 'aina@example.test' && x.requestType === 'VERIFY_EMAIL'), 'e-mel pengesahan dihantar');
  });
  await T('Profil (akaun.html): papar akaun & kaedah; Log keluar → kembali "Daftar / Log masuk"', async () => {
    await p1.goto('http://127.0.0.1:8088/akaun.html'); await p1.waitForSelector('.ak-row[data-k="acct"]', { timeout: 30000 });
    await p1.waitForFunction(() => /aina@example\.test/.test(document.querySelector('.ak-row[data-k="acct"]').textContent), null, { timeout: 15000 });
    ok(/E-mel/.test(await p1.textContent('.ak-row[data-k="acct"]')), 'kaedah');
    await p1.click('.ak-row[data-k="acct"]'); await p1.waitForSelector('#akaO');
    if (SHOTS) { await p1.waitForTimeout(700); await p1.screenshot({ path: SHOTS + '/akaun-profil.png' }); }
    await p1.click('#akaO'); await p1.waitForLoadState('load'); await p1.waitForFunction(() => { const r = document.querySelector('.ak-row[data-k="acct"]'); return r && /Daftar \/ Log masuk/.test(r.textContent); }, null, { timeout: 20000 });
  });
  await T('Log masuk akaun sedia ada: kata laluan salah → mesej jelas; betul → pesanan atas UID akaun itu', async () => {
    const c2 = await ctx(), p2 = await c2.newPage(); watch(p2);
    await toCheckout(p2, 'Pelanggan Lama', '0139998888');
    await p2.click('#go'); await p2.waitForSelector('#mra .sh');
    await p2.click('#mra .seg [data-m="masuk"]'); ok(/Log masuk ke MYRIDERKU/.test(await p2.textContent('#mraT')), 'tab log masuk');
    await p2.fill('#mraE', 'lama@example.test'); await p2.fill('#mraP', 'SalahSekali1'); await p2.click('#mraGo');
    await p2.waitForFunction(() => /salah/.test(document.getElementById('mraM').textContent), null, { timeout: 10000 });
    await p2.fill('#mraP', 'KataLaluan123'); await p2.click('#mraGo'); await p2.waitForSelector('#mra', { state: 'detached', timeout: 15000 });
    ok((await uidOf(p2)).uid === exist, 'UID akaun sedia ada');
    for (let i = 0; i < 40 && !(await orders()).some((x) => x.customerUid === exist); i++) await p2.waitForTimeout(300);
    ok((await orders()).some((x) => x.customerUid === exist), 'pesanan atas akaun sedia ada');
    await c2.close();
  });
  await T('Daftar dengan e-mel yang sudah wujud → beralih ke Log masuk dengan mesej, tiada akaun pendua', async () => {
    const c3 = await ctx(), p3 = await c3.newPage(); watch(p3);
    await toCheckout(p3, 'Cuba Pendua', '0137776666');
    await p3.click('#go'); await p3.waitForSelector('#mra .sh');
    await p3.fill('#mraE', 'lama@example.test'); await p3.fill('#mraP', 'ApaApaSahaja1'); await p3.click('#mraGo');
    await p3.waitForFunction(() => /Log masuk ke MYRIDERKU/.test(document.getElementById('mraT').textContent), null, { timeout: 10000 });
    ok(/sudah didaftarkan/.test(await p3.textContent('#mraM')), 'mesej: ' + await p3.textContent('#mraM'));
    ok((await p3.inputValue('#mraE')) === 'lama@example.test', 'e-mel dikekalkan');
    await c3.close();
  });
  await T('Lupa kata laluan: pautan tetapan semula dihantar (emulator)', async () => {
    const c4 = await ctx(), p4 = await c4.newPage(); watch(p4);
    await toCheckout(p4, 'Lupa Kata', '0135554444');
    await p4.click('#go'); await p4.waitForSelector('#mra .sh'); await p4.click('#mra .seg [data-m="masuk"]');
    await p4.fill('#mraE', 'lama@example.test'); await p4.click('#mraR');
    await p4.waitForFunction(() => /pautan tetapan semula/.test(document.getElementById('mraM').textContent), null, { timeout: 10000 });
    const oob = await (await fetch(`http://127.0.0.1:9099/emulator/v1/projects/${PROJ}/oobCodes`)).json();
    ok((oob.oobCodes || []).some((x) => x.email === 'lama@example.test' && x.requestType === 'PASSWORD_RESET'), 'kod tetapan semula');
    await c4.close();
  });
  /* Tetingkap popup Google memerlukan apis.google.com (tiada internet dalam ujian). Popup digantikan dengan kelayakan Google
     PALSU yang diterima emulator Auth; kod MRAuth (pautan sesi tetamu, akaun sedia ada) tetap diuji sebenar. */
  const stubGoogle = (pg, sub, email) => pg.evaluate(([sub, email]) => {
    const mk = () => firebase.auth.GoogleAuthProvider.credential(JSON.stringify({ sub, email, email_verified: true, name: 'Google Pelanggan' }));
    const U = Object.getPrototypeOf(firebase.auth().currentUser);
    U.linkWithPopup = function () { return this.linkWithCredential(mk()); };
    firebase.auth().signInWithPopup = function () { return firebase.auth().signInWithCredential(mk()); };
  }, [sub, email]);
  let gUid = null;
  await T('Google: tetamu → "Teruskan dengan Google" → sesi dihubungkan (UID sama), penyedia google.com, pesanan dibuat', async () => {
    const c5 = await ctx(), p5 = await c5.newPage(); watch(p5);
    await toCheckout(p5, 'Google Pelanggan', '0172223333');
    await p5.evaluate(() => RKB.ensureGuestAuth()); const g0 = (await uidOf(p5)).uid; await stubGoogle(p5, 'g-1001', 'google.pelanggan@example.test');
    await p5.click('#go'); await p5.waitForSelector('#mra .sh'); await p5.click('#mraG');
    await p5.waitForSelector('#mra', { state: 'detached', timeout: 20000 });
    const u = await uidOf(p5); ok(u && !u.anon && u.prov.includes('google.com') && u.uid === g0, 'Google dihubungkan: ' + JSON.stringify(u) + ' asal ' + g0);
    for (let i = 0; i < 40 && !(await orders()).some((x) => x.customerUid === g0); i++) await p5.waitForTimeout(300);
    ok((await orders()).some((x) => x.customerUid === g0), 'pesanan atas akaun Google'); gUid = g0;
    await c5.close();
  });
  await T('Google pada telefon lain: akaun Google sudah wujud → log masuk ke akaun yang sama (tiada akaun pendua)', async () => {
    const c7 = await ctx(), p7 = await c7.newPage(); watch(p7);
    await toCheckout(p7, 'Google Pelanggan', '0172223333');
    await p7.evaluate(() => RKB.ensureGuestAuth()); await stubGoogle(p7, 'g-1001', 'google.pelanggan@example.test');
    await p7.click('#go'); await p7.waitForSelector('#mra .sh'); await p7.click('#mraG');
    try { await p7.waitForSelector('#mra', { state: 'detached', timeout: 20000 }); }
    catch (e) { throw new Error('tetingkap kekal; mesej: ' + (await p7.textContent('#mraM').catch(() => '?'))); }
    const u = await uidOf(p7); ok(u && u.uid === gUid && !u.anon, 'akaun Google sama: ' + JSON.stringify(u) + ' jangka ' + gUid);
    await c7.close();
  });
  await T('Admin matikan syarat (publicConfig/customerAccount=false) → checkout tetamu terus tanpa tetingkap', async () => {
    await dbPut('publicConfig/customerAccount', false); await dbPut('settings/customerAccount', false);
    const c6 = await ctx(), p6 = await c6.newPage(); watch(p6);
    await toCheckout(p6, 'Tetamu Dibenarkan', '0131112222'); const n0 = (await orders()).length;
    await p6.click('#go');
    for (let i = 0; i < 40 && (await orders()).length === n0; i++) await p6.waitForTimeout(300);
    ok(!(await p6.$('#mra')), 'tiada tetingkap'); ok((await orders()).length === n0 + 1, 'pesanan tetamu dibuat');
    ok((await uidOf(p6)).anon === true, 'kekal tetamu');
    await dbPut('publicConfig/customerAccount', null); await dbPut('settings/customerAccount', null); await c6.close();
  });
  await T('Tiada ralat JavaScript', async () => { ok(!errs.length, errs.join(' | ')); });
  R.forEach((r) => console.log(r[0] + ' | ' + r[1] + (r[2] ? ' || ' + r[2] : '')));
  console.log('JUMLAH AKAUN PELANGGAN: ' + R.filter((r) => r[0] === 'PASS').length + '/' + R.length + ' PASS');
  await br.close(); process.exit(R.every((r) => r[0] === 'PASS') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
