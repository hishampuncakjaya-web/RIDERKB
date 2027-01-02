/* Ujian bahasa & fallback Customer App (Playwright + Firebase tiruan). Jalankan: node customer-app/tests/i18n-fallback.js
   Semak: (1) setiap kunci t('…') wujud dalam BM; (2) liputan kunci en/zh/ta; (3) html lang & teks UI ikut bahasa;
   (4) kunci yang dipadam semasa runtime jatuh balik ke BM; (5) bahasa tidak sah → BM; (6) mesej ralat pelayan diterjemah;
   (7) imbasan statik teks BM berkod keras yang kelihatan kepada pengguna. TIDAK menyentuh Firebase produksi. */
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..'), APP = path.join(ROOT, 'customer-app'), OUT = process.env.SHOTS || path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
const results = []; const check = async (n, fn) => { try { await fn(); results.push(['PASS', n]); } catch (e) { results.push(['FAIL', n, String(e.message || e).slice(0, 400)]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };

const SRC = fs.readFileSync(path.join(APP, 'app.js'), 'utf8');
global.window = {}; new Function('window', fs.readFileSync(path.join(APP, 'i18n.js'), 'utf8'))(global.window);
const I = global.window.MYR_I18N, LANGS = ['ms', 'en', 'zh', 'ta'];

(async () => {
  // --- statik ---
  const used = [...new Set([...SRC.matchAll(/\bt\('([A-Za-z0-9_]+)'\)/g)].map(m => m[1]))];
  await check(`STATIK: ${used.length} kunci t('…') literal wujud dalam BM`, async () => { const miss = used.filter(k => !(k in I.ms)); expect(!miss.length, 'tiada dalam ms: ' + miss.join(',')); });
  const msKeys = Object.keys(I.ms);
  for (const l of ['en', 'zh', 'ta']) await check(`STATIK: liputan ${l} (${msKeys.length} kunci BM)`, async () => {
    const miss = msKeys.filter(k => !(k in I[l])), extra = Object.keys(I[l]).filter(k => !(k in I.ms)), empty = Object.keys(I[l]).filter(k => !String(I[l][k]).trim());
    expect(!miss.length && !extra.length && !empty.length, `tiada: ${miss.join(',')} | lebih: ${extra.join(',')} | kosong: ${empty.join(',')}`);
  });
  await check('STATIK: placeholder {n}/{s}/{d} sama dalam semua bahasa', async () => {
    const bad = []; for (const k of msKeys) { const ph = s => (String(s).match(/\{[a-z]\}/g) || []).sort().join(); for (const l of LANGS) if (I[l][k] != null && ph(I[l][k]) !== ph(I.ms[k])) bad.push(l + ':' + k); }
    expect(!bad.length, bad.join(','));
  });
  // Teks BM berkod keras yang kelihatan (di luar t()). Pengecualian disenaraikan dengan sebab.
  const ALLOW = [
    /wa\.me|whatsapp|waL\(/i,                 // mesej WhatsApp operasi kepada Rider/sokongan — BM disengajakan
    /\[Berat /,                         // nota berat untuk pelayan/operasi
    /Pembimbing langsung|polisi ganjaran|Komisen Pembimbing|ganjaran Pembimbing|pengiraan ganjaran|polisi muktamad/i, // teks polisi ganjaran — terjemahan perlu kelulusan Pengasas (D14)
    /^\s*\/\//, /^\s*\*/,               // komen
  ];
  const BM = /\b(Sila|tidak|belum|Pelayan|Disimpan|Disekat|Alamat|Pesanan|Ralat|Tunjuk|Navigasi|Notifikasi|Dokumen|Bagaimana|Bolehkah|akaun)\b/;
  await check('STATIK: tiada teks BM berkod keras yang kelihatan di luar t() (kecuali senarai dibenarkan)', async () => {
    const hits = [];
    SRC.split('\n').forEach((ln, i) => {
      if (ALLOW.some(r => r.test(ln))) return;
      const strip = ln.replace(/\/\/.*$/, '').replace(/t\('[^']*'\)/g, '');
      const lits = [...strip.matchAll(/'([^'\\]*(?:\\.[^'\\]*)*)'|`([^`]*)`|>([^<>${}]+)</g)].map(m => (m[1] || m[2] || m[3] || ''));
      const vis = lits.filter(s => BM.test(s.replace(/<[^>]*>/g, ' ')) && !/^[a-z0-9_.\/-]+$/i.test(s));
      if (vis.length) hits.push((i + 1) + ': ' + vis.join(' | ').slice(0, 120));
    });
    expect(!hits.length, hits.length + ' baris:\n    ' + hits.join('\n    '));
  });

  // --- runtime ---
  await new Promise(r => srv.listen(0, r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const browser = await chromium.launch();
  const MOCK = fs.readFileSync(path.join(__dirname, 'mock-firebase.js'), 'utf8');
  const mk = async (lang, i18nPatch) => {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    await ctx.route('**/*', async route => {
      const u = route.request().url();
      if (u.includes('/customer-app/vendor/firebase/')) return route.fulfill({ contentType: 'text/javascript', body: u.includes('firebase-app-compat.js') ? MOCK : '' });
      if (i18nPatch && u.startsWith(base + '/customer-app/i18n.js')) return route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(APP, 'i18n.js'), 'utf8') + ';' + i18nPatch });
      if (u.startsWith(base)) return route.continue();
      return route.fulfill({ status: 204, body: '' });
    });
    if (lang !== undefined) await ctx.addInitScript(l => { if (!sessionStorage.getItem('__set')) { localStorage.setItem('myr.lang', JSON.stringify(l)); sessionStorage.setItem('__set', 1); } }, lang);
    const page = await ctx.newPage(); page.setDefaultTimeout(8000);
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(base + '/customer-app/index.html'); await page.waitForSelector('#f #em', { timeout: 6000 });
    return { ctx, page, errors };
  };
  const HTML_LANG = { ms: 'ms', en: 'en', zh: 'zh', ta: 'ta' };
  for (const l of LANGS) await check(`RUNTIME ${l}: html lang, teks login, ralat log masuk & FAQ ikut bahasa`, async () => {
    const { ctx, page, errors } = await mk(l);
    expect(await page.evaluate(() => document.documentElement.lang) === HTML_LANG[l], 'html lang salah: ' + await page.evaluate(() => document.documentElement.lang));
    const go = (await page.textContent('#go')).trim(); expect(go.includes(I[l].login) || go === I[l].login, `butang login "${go}" ≠ "${I[l].login}"`);
    expect(await page.getAttribute('[aria-label]', 'aria-label') !== null, 'aria-label hilang');
    const sp = await page.$('#f [aria-label]'); if (sp) { const al = await sp.getAttribute('aria-label'); expect(al === I[l].showPw, `aria-label kata laluan "${al}" ≠ "${I[l].showPw}"`); }
    await page.screenshot({ path: path.join(OUT, `30-lang-${l}-login.png`) });
    await page.fill('#em', 'sedia@contoh.my'); await page.fill('#pw', 'salah123'); await page.click('#go');
    await page.waitForFunction(() => document.querySelector('#err').textContent.trim().length > 0);
    const err = (await page.textContent('#err')).trim(); expect(err === I[l].e_cred, `ralat "${err}" ≠ "${I[l].e_cred}"`);
    await page.fill('#pw', 'Rahsia123'); await page.click('#go'); await page.waitForSelector('.tiles', { timeout: 6000 });
    expect((await page.getAttribute('nav', 'aria-label')) === I[l].navMain, 'nav aria-label tidak diterjemah');
    await page.goto(base + '/customer-app/index.html#/help'); await page.click('[data-h="faq"]'); await page.waitForFunction(q => document.body.textContent.includes(q), I[l].faq1q);
    await page.screenshot({ path: path.join(OUT, `31-lang-${l}-help.png`) });
    await page.goto(base + '/customer-app/index.html#/home'); await page.waitForSelector('.tiles'); await page.screenshot({ path: path.join(OUT, `32-lang-${l}-home.png`) });
    expect(!errors.length, 'ralat JS: ' + errors.join(' ; '));
    await ctx.close();
  });
  for (const l of ['en', 'zh', 'ta']) await check(`FALLBACK ${l}: kunci dipadam semasa runtime → teks BM (bukan nama kunci)`, async () => {
    const { ctx, page, errors } = await mk(l, `delete window.MYR_I18N.${l}.login; delete window.MYR_I18N.${l}.e_cred; delete window.MYR_I18N.${l}.navMain;`);
    const go = (await page.textContent('#go')).trim(); expect(go.includes(I.ms.login), `"${go}" sepatutnya BM "${I.ms.login}"`);
    expect(await page.evaluate(() => document.documentElement.lang) === l, 'html lang mesti kekal ' + l);
    await page.fill('#em', 'sedia@contoh.my'); await page.fill('#pw', 'salah123'); await page.click('#go');
    await page.waitForFunction(() => document.querySelector('#err').textContent.trim().length > 0);
    const err = (await page.textContent('#err')).trim(); expect(err === I.ms.e_cred, `ralat "${err}" sepatutnya BM`);
    await page.fill('#pw', 'Rahsia123'); await page.click('#go'); await page.waitForSelector('.tiles', { timeout: 6000 });
    expect((await page.getAttribute('nav', 'aria-label')) === I.ms.navMain, 'nav aria-label sepatutnya BM');
    expect(!errors.length, 'ralat JS: ' + errors.join(' ; ')); await ctx.close();
  });
  await check('FALLBACK: kunci tiada dalam semua bahasa → nama kunci (tiada ranap)', async () => {
    const { ctx, page, errors } = await mk('en', `delete window.MYR_I18N.en.login; delete window.MYR_I18N.ms.login;`);
    expect((await page.textContent('#go')).includes('login'), 'jangkaan nama kunci'); expect(!errors.length, errors.join(';')); await ctx.close();
  });
  for (const bad of ['xx', '__proto__', 'constructor', 123, null]) await check(`FALLBACK: myr.lang=${JSON.stringify(bad)} → BM`, async () => {
    const { ctx, page, errors } = await mk(bad);
    expect(await page.evaluate(() => document.documentElement.lang) === 'ms', 'html lang ' + await page.evaluate(() => document.documentElement.lang));
    expect((await page.textContent('#go')).includes(I.ms.login), 'teks bukan BM'); expect(!errors.length, errors.join(';')); await ctx.close();
  });
  await check('RUNTIME: tukar bahasa melalui butang login berkuat kuasa serta-merta & disimpan', async () => {
    const { ctx, page } = await mk('ms');
    await page.click('[data-lang="ta"]'); await page.waitForFunction(() => document.documentElement.lang === 'ta');
    expect((await page.textContent('#go')).includes(I.ta.login), 'teks tidak bertukar');
    expect(await page.evaluate(() => localStorage.getItem('myr.lang')) === '"ta"', 'tidak disimpan');
    await page.reload(); await page.waitForSelector('#f #em'); expect(await page.evaluate(() => document.documentElement.lang) === 'ta', 'tidak kekal selepas muat semula');
    await ctx.close();
  });

  await browser.close(); srv.close();
  for (const r of results) console.log((r[0] === 'PASS' ? '✅ ' : '❌ ') + r[1] + (r[2] ? '\n   → ' + r[2] : ''));
  const f = results.filter(r => r[0] === 'FAIL').length; console.log(`\n${results.length - f}/${results.length} PASS`); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
