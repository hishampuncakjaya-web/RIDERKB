/* Ujian Pembantu Pemasangan Pintar (mrk-install.js) — pelayar sebenar (Chromium) dengan emulasi peranti.
   Tiada backend diperlukan. Jalankan: node functions/tests/install-assistant.static.js  (pelayan statik dimulakan sendiri) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const UA = {
  ios17: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  ios15: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Mobile/15E148 Safari/604.1',
  iosChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36',
  desktop: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36'
};
const PAGE = '<!doctype html><html><head><meta name="viewport" content="width=device-width"></head><body><h1>Ujian</h1><input id="i"><script src="mrk-install.js"></script></body></html>';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('PASS', m); } else { fail++; console.log('FAIL', m); } };

(async () => {
  const srv = http.createServer((q, r) => {
    const u = q.url.split('?')[0];
    if (/^\/(customer|rider|vendor)-t\.html$/.test(u)) { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return r.end(PAGE); }
    const f = path.join(ROOT, path.normalize(u).replace(/^(\.\.[\/\\])+/, ''));
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': /\.js$/.test(f) ? 'text/javascript; charset=utf-8' : /\.png$/.test(f) ? 'image/png' : 'text/html; charset=utf-8' }); r.end(b); });
  }).listen(0);
  const B = 'http://127.0.0.1:' + srv.address().port + '/';
  const br = await chromium.launch();
  async function pg(ua, init, mobile = true) {
    const c = await br.newContext({ userAgent: ua, viewport: mobile ? { width: 390, height: 800 } : { width: 1280, height: 800 }, isMobile: mobile, hasTouch: mobile });
    if (init) await c.addInitScript(init);
    return c.newPage();
  }
  try {
    // A. iPhone Safari belum pasang
    let p = await pg(UA.ios17);
    await p.goto(B + 'customer-t.html?mrkfab');
    await p.waitForSelector('#mrkIn', { timeout: 5000 }).catch(() => {});
    ok(await p.locator('#mrkIn .go').innerText() === 'Cara pasang', 'iPhone: butang "Cara pasang" (tiada prompt pasang asli)');
    await p.click('#mrkIn .go');
    const t = await p.locator('#mrkInH').innerText();
    ok(/Kongsi/.test(t) && /Tambah ke Skrin Utama/.test(t) && /Buka sebagai App Web/.test(t) && /Tambah/.test(t), 'iPhone: langkah Safari (Kongsi → Tambah ke Skrin Utama → App Web → Tambah)');
    ok(await p.locator('#mrkInH .st').count() === 4, 'iPhone: 4 langkah bergambar');
    ok(!/iOS 16\.4 atau lebih baharu<\/b>/.test(await p.locator('#mrkInH').innerHTML()), 'iPhone iOS 17: tiada amaran versi');
    await p.click('#mrkInH .dn');
    ok(/Bagus/.test(await p.locator('#mrkInH').innerText()) && await p.locator('#mrkIn').count() === 0, '"Saya Sudah Pasang": butang hilang + arahan buka dari skrin utama');
    await p.reload(); await p.waitForTimeout(3200);
    ok(await p.locator('#mrkIn').count() === 0, 'Selepas "Saya Sudah Pasang": panduan tidak diulang');
    await p.context().close();

    // iOS lama
    p = await pg(UA.ios15); await p.goto(B + 'customer-t.html?mrkfab'); await p.waitForSelector('#mrkIn'); await p.click('#mrkIn .go');
    ok(/16\.4 atau lebih baharu/.test(await p.locator('#mrkInH').innerText()), 'iOS 15: amaran notifikasi perlukan iOS 16.4+');
    await p.context().close();

    // Chrome di iPhone
    p = await pg(UA.iosChrome); await p.goto(B + 'rider-t.html?mrkfab'); await p.waitForSelector('#mrkIn'); await p.click('#mrkIn .go');
    ok(/sebelah alamat/.test(await p.locator('#mrkInH').innerText()), 'Chrome iPhone: lokasi ikon Kongsi betul');
    await p.context().close();

    // B. Android dengan beforeinstallprompt
    p = await pg(UA.android);
    await p.goto(B + 'rider-t.html?mrkfab');
    await p.evaluate(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => { window.__prompted = 1; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); dispatchEvent(e); });
    await p.waitForSelector('#mrkIn');
    ok(await p.locator('#mrkIn .go').innerText() === 'Pasang', 'Android: butang "Pasang"');
    await p.click('#mrkIn .go'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => window.__prompted === 1), 'Android: prompt pasang asli dipanggil');
    ok(await p.locator('#mrkIn').count() === 0 && await p.evaluate(() => localStorage.getItem('mrk_inst_r')) === '1', 'Android: status dipasang direkod, butang hilang');
    await p.context().close();

    // Android tanpa prompt (fallback manual) + sembunyi semasa menaip
    p = await pg(UA.android); await p.goto(B + 'vendor-t.html?mrkfab'); await p.waitForSelector('#mrkIn');
    await p.focus('#i'); ok(await p.locator('#mrkIn').isHidden(), 'Butang disembunyikan semasa menaip (tidak ganggu login/tempahan)');
    await p.locator('#i').blur(); ok(await p.locator('#mrkIn').isVisible(), 'Butang kembali selepas menaip');
    await p.click('#mrkIn .go');
    const at = await p.locator('#mrkInH').innerText().catch(e => 'X ' + e.message); if (!/⋮/.test(at)) console.log(at.slice(0, 300));
    ok(/Pasang app/.test(at) && /⋮/.test(await p.locator('#mrkInH').innerText()), 'Android tanpa prompt: panduan manual ⋮ → Pasang app');
    await p.context().close();

    // Desktop
    p = await pg(UA.desktop, null, false); await p.goto(B + 'customer-t.html?mrkfab'); await p.waitForSelector('#mrkIn'); await p.click('#mrkIn .go');
    ok(/bar alamat/.test(await p.locator('#mrkInH').innerText()), 'Desktop: panduan ikon Pasang di bar alamat');
    await p.context().close();

    // D. Dibuka dari skrin utama (iPhone): panduan notifikasi, kebenaran HANYA selepas tekan
    const NS = () => { Object.defineProperty(navigator, 'standalone', { get: () => true }); window.__rq = 0; window.Notification = { permission: localStorage.getItem('np') || 'default', requestPermission: () => { window.__rq++; return Promise.resolve('granted'); } }; };
    p = await pg(UA.ios17, NS); await p.goto(B + 'rider-t.html?mrkfab'); await p.waitForSelector('#mrkNf', { timeout: 5000 }).catch(() => {});
    ok(await p.locator('#mrkIn').count() === 0, 'Standalone: tiada butang pasang');
    ok(/Aktifkan notifikasi/.test(await p.locator('#mrkNf').innerText().catch(() => '')) && /tawaran kerja/.test(await p.locator('#mrkNf').innerText()), 'Standalone: panduan aktifkan notifikasi (Rider)');
    ok(await p.evaluate(() => window.__rq) === 0, 'Kebenaran tidak diminta tanpa tindakan pengguna');
    await p.click('#mrkNf .y'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => window.__rq) === 1, 'Tekan "Aktifkan": kebenaran diminta sekali');
    await p.context().close();

    p = await pg(UA.ios17, NS); await p.goto(B + 'customer-t.html?mrkfab'); await p.waitForSelector('#mrkNf'); await p.click('#mrkNf .n');
    await p.reload(); await p.waitForTimeout(2500);
    ok(await p.locator('#mrkNf').count() === 0, '"Nanti": tidak diulang dalam 24 jam');
    await p.evaluate(() => { localStorage.removeItem('mrk_nf_later'); localStorage.setItem('np', 'denied'); }); await p.reload(); await p.waitForSelector('#mrkNf');
    ok(/Tetapan/.test(await p.locator('#mrkNf').innerText()), 'Disekat: panduan buka Tetapan iPhone');
    await p.reload(); await p.waitForTimeout(2500); ok(await p.locator('#mrkNf').count() === 0, 'Disekat: panduan ditunjuk sekali sahaja');
    await p.context().close();

    p = await pg(UA.ios17, () => { Object.defineProperty(navigator, 'standalone', { get: () => true }); window.__nf = 1; localStorage.setItem('np', 'granted'); window.Notification = { permission: 'granted', requestPermission: () => Promise.resolve('granted') }; });
    await p.goto(B + 'rider-t.html?mrkfab'); await p.waitForTimeout(2500);
    ok(await p.locator('#mrkNf').count() === 0 && await p.locator('#mrkIn').count() === 0, 'Sudah pasang + notifikasi dibenarkan: tiada gangguan');
    await p.context().close();
  } catch (e) { fail++; console.log('FAIL ralat:', e.message); }
  await br.close(); srv.close();
  console.log('PEMBANTU PEMASANGAN: ' + pass + '/' + (pass + fail) + (fail ? ' GAGAL' : ' PASS'));
  process.exit(fail ? 1 : 0);
})();
