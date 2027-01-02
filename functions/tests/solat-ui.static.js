/* Cip Waktu Solat dalam app selain Pelanggan (API distub). */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..');
let bad = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) bad++; };
const src = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
ok('Cip dimuatkan dalam 6 halaman app', ['customer', 'customer-shop', 'rider', 'vendor', 'admin', 'admin-pro'].every((f) => (src(f + '.html').match(/mrk-solat\.js\?v=/g) || []).length === 1));
const hal = (on, zon) => '<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body><div class="wrap"><header class="hd" style="height:120px;background:#611"><h1>App</h1></header></div><script>' + (zon ? 'localStorage.mrk_zon="KTN01";localStorage.mrk_zon_m="1";' : '')
  + 'window.__g=0;navigator.geolocation.getCurrentPosition=function(a,b){window.__g++;setTimeout(function(){/lok=1/.test(location.search)?a({coords:{latitude:6.125,longitude:102.238}}):b({})},50)};window.__k=[];var W={imsak:"06:02",subuh:"06:12",syuruk:"07:19",zohor:"13:18",asar:"16:40",maghrib:"19:14",isyak:"20:28"};window.firebase={apps:[1]};window.MYRIDERKU_V81={featureFlags:function(){return Promise.resolve({data:{flags:{waktuSolat:' + on + '}}})},solat:function(){return Promise.resolve({data:' + (on ? '{enabled:true,ok:true,hari:W,esok:W,sumber:"JAKIM"}' : '{enabled:false}') + '})},kedaiPro:function(o){__k.push(o);return Promise.resolve({data:{list:[{k:"x",n:"X"}]}})}}</script><script src="/mrk-solat.js"></script>';
const server = http.createServer((q, r) => { const u = new URL(q.url, 'http://x'); if (/\.html$/.test(u.pathname)) { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(hal(u.searchParams.get('on') !== '0', u.searchParams.get('z') !== '0')); } r.writeHead(200, { 'content-type': 'text/javascript' }); r.end(src('mrk-solat.js')); });
server.listen(0, async () => {
  const b = await chromium.launch(), base = 'http://localhost:' + server.address().port;
  const buka = async (u) => { const c = await b.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }), p = await c.newPage(); p.err = []; p.on('pageerror', (e) => p.err.push(e.message)); await p.goto(base + u); await p.waitForTimeout(1200); return p; };
  await Promise.all([
    (async () => { const p = await buka('/rider.html'); ok('Rider: cip kecil keluar, tinggi sentuhan ≥ 40px', (await p.locator('#slChip').boundingBox()).height >= 40);
      await p.tap('#slChip'); ok('Tekan: kad penuh 6 waktu + pesan mesra, tiada butang pesan makanan atau slot Ditaja', await p.locator('.sl-sh .sl-r div').count() === 6 && await p.isVisible('.sl-j') && !(await p.locator('.sl-sh a[href*="customer-shop"]').count()) && await p.evaluate(() => !__k.length));
      await p.tap('.sl-kk'); await p.waitForTimeout(400); ok('Kecilkan: tinggal ikon, kad tertutup', (await p.innerText('#slChip')).trim() === '🕌' && !(await p.$('.sl-bg')));
      await p.tap('#slChip'); await p.tap('.sl-kk'); await p.waitForTimeout(400); ok('Paparkan semula: masa kembali', /\d:\d\d/.test(await p.innerText('#slChip')));
      await p.tap('#slChip'); await p.goBack(); await p.waitForTimeout(300); ok('Butang kembali telefon menutup kad, app tidak keluar', !(await p.$('.sl-bg')) && !!(await p.$('#slChip')) && !p.err.length); })(),
    (async () => { const p = await buka('/vendor.html?z=0'); ok('Lokasi ditolak: diminta sekali, cip "Pilih kawasan"', await p.evaluate(() => __g === 1) && /Pilih kawasan/.test(await p.innerText('#slChip'))); await p.reload(); await p.waitForTimeout(1200); ok('Buka semula hari sama: tidak didesak lagi', await p.evaluate(() => __g === 0));
      await p.tap('#slChip'); await p.waitForTimeout(400); ok('Ditekan: cuba kesan dahulu, kemudian senarai zon', await p.evaluate(() => __g === 1) && await p.locator('[data-z]').count() > 50); })(),
    (async () => { const p = await buka('/admin.html?z=0&lok=1'); ok('Lokasi dibenarkan: automatik tanpa memilih', /\d:\d\d/.test(await p.innerText('#slChip')) && await p.evaluate(() => localStorage.mrk_zon === 'KTN01')); })(),
    (async () => { const p = await buka('/rider.html?on=0'); ok('Suis MATI: tiada cip', !(await p.$('#slChip'))); })()]);
  await b.close(); server.close(); process.exit(bad ? 1 : 0);
});
