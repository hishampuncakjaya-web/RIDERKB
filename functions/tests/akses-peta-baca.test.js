/* Penjaga 🔊 Pesanan Dibacakan + ♿ Mod Mudah Akses + 🗺️ Peta Kedai — pelayar sebenar, jambatan callable tiruan (tiada rangkaian/produksi).
   Jalankan: LEAFLET_DIR=<folder leaflet/dist> node functions/tests/akses-peta-baca.test.js */
const http = require('http'), fs = require('fs'), path = require('path'); let pw; try { pw = require('playwright'); } catch (e) { pw = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); }
const ROOT = path.join(__dirname, '..', '..'), LF = process.env.LEAFLET_DIR, R = [];
const T = async (n, f) => { try { await f(); R.push(['PASS', n]); } catch (e) { R.push(['FAIL', n, String(e.message || e).split('\n')[0]]); } };
const ok = (c, m) => { if (!c) throw new Error(m); };
const page = (flags) => `<!DOCTYPE html><html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>t</title>
<style>.hd{display:flex;justify-content:space-between;align-items:center;padding:12px;background:#D3122A;color:#fff}</style>
<script>window.__said=[];Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{speak:u=>__said.push([u.text,u.lang]),cancel(){},getVoices:()=>[]}});window.SpeechSynthesisUtterance=function(t){this.text=t};
window.MYRIDERKU_V81={featureFlags:()=>Promise.resolve({data:{flags:${JSON.stringify(flags)}}})};</script>
<script src="/mrk-akses.js"></script><script src="/mrk-peta.js"></script></head><body><header class="hd"><div><h1>Kedai</h1></div><a class="hbtn" href="#">‹ Utama</a></header>
<button id="ic" title="Kongsi kedai"><svg width="10" height="10"></svg></button><div class="card">Teks</div><div id="olist"></div>
<script>MRKAkses.mount(document.querySelector('header.hd')); MRKBaca.vendorBar(document.getElementById('olist'));</script></body></html>`;
let FLAGS = {};
http.createServer((q, s) => { const u = q.url.split('?')[0]; let f;
  if (u === '/t.html') { s.writeHead(200, { 'content-type': 'text/html' }); return s.end(page(FLAGS)); }
  if (u.startsWith('/lf/')) f = path.join(LF, u.slice(4)); else f = path.join(ROOT, u);
  if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'application/octet-stream' }); s.end(fs.readFileSync(f));
}).listen(8124, async () => {
  const b = await pw.chromium.launch();
  const open = async (flags) => { FLAGS = flags; sessionStorage_ = null; const p = await b.newPage({ viewport: { width: 390, height: 800 } }); p._e = []; p.on('pageerror', (e) => p._e.push(e.message));
    await p.route(/tile\.openstreetmap/, (r) => r.fulfill({ status: 200, contentType: 'image/png', body: Buffer.alloc(0) })); await p.goto('http://127.0.0.1:8124/t.html'); await p.waitForTimeout(300); return p; };
  let sessionStorage_;
  let p = await open({});
  await T('Suis MATI: tiada butang Aa, tiada bar bacaan, mod akses tidak aktif', async () => {
    const r = await p.evaluate(() => [!!document.querySelector('.mma-b'), !!document.getElementById('bacaBar'), document.documentElement.classList.contains('mma')]);
    ok(r.every((x) => !x), JSON.stringify(r));
  });
  await p.close();
  p = await open({ modMudahAkses: true, pesananDibaca: true, petaKedai: true });
  await T('♿ Butang Aa → teks lebih besar, butang ≥48px, kekal selepas muat semula; label TalkBack untuk butang ikon', async () => {
    const before = await p.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
    await p.click('.mma-b'); await p.waitForTimeout(100);
    const r = await p.evaluate(() => ({ mma: document.documentElement.classList.contains('mma'), fs: parseFloat(getComputedStyle(document.body).fontSize), h: document.querySelector('#ic').getBoundingClientRect().height, lbl: document.getElementById('ic').getAttribute('aria-label'), pr: document.querySelector('.mma-b').getAttribute('aria-pressed') }));
    ok(r.mma && r.fs > before && r.h >= 48 && r.lbl === 'Kongsi kedai' && r.pr === 'true', JSON.stringify(r) + ' before ' + before);
    await p.reload(); await p.waitForTimeout(300); ok(await p.evaluate(() => document.documentElement.classList.contains('mma')), 'tidak kekal');
  });
  await T('🔊 Bar Vendor: MATI → tiada bacaan; HIDUP → sebut item (tanpa nama/telefon/harga); sekali sahaja setiap pesanan', async () => {
    const o = { id: 'o1', status: 'baru', delivery: true, name: 'Ali Bin Abu', phone: '0123', items: { a: { n: 'Nasi Lemak', q: 2, p: 5 }, b: { n: 'Teh Ais', q: 1, p: 2 } } };
    ok(!(await p.evaluate((o) => MRKBaca.order(o), o)), 'baca semasa MATI');
    await p.click('#bacaBar button'); await p.waitForTimeout(50);
    const o2 = Object.assign({}, o, { id: 'o2' }), r = await p.evaluate((o) => { __said.length = 0; MRKBaca.order(o); MRKBaca.order(o); return __said.slice(); }, o2);
    ok(r.length === 1 && r[0][0] === 'Pesanan baharu. 2 Nasi Lemak, 1 Teh Ais. Rider akan ambil.' && r[0][1] === 'ms-MY', JSON.stringify(r));
    ok(!/Ali|0123|RM|5/.test(r[0][0].replace('2 Nasi', '').replace('1 Teh', '')), 'maklumat sulit');
    const pre = await p.evaluate(() => MRKBaca.text({ sched: { at: 1 }, notes: '', items: { a: { n: 'Kek', q: 1 } } })); ok(pre === 'Pra-pesanan baharu. 1 Kek. Pelanggan ambil sendiri.', pre);
  });
  await T('🗺️ Peta: hanya kedai buka + berlokasi (bukan tutup/digantung/tanpa lokasi); tekan pin → Buka kedai', async () => {
    const shops = { a: { name: 'Kedai A', cat: 'Makanan & Minuman', open: true, lat: 3.1, lng: 101.6 }, b: { name: 'Kedai B', open: true, lat: 3.11, lng: 101.62, promo: 'Diskaun 10%' },
      c: { name: 'Tutup', open: false, lat: 3.1, lng: 101.6 }, d: { name: 'Gantung', open: true, suspended: true, lat: 3.1, lng: 101.6 }, e: { name: 'Tanpa lokasi', open: true } };
    const n = await p.evaluate((s) => MRKPeta.list(s).map((x) => x[0]).join(','), shops); ok(n === 'a,b', n);
    await p.evaluate((s) => { window.__pick = null; MRKPeta.open(s, { loadLeaflet: () => new Promise((ok) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/lf/leaflet.css'; document.head.appendChild(l); const j = document.createElement('script'); j.src = '/lf/leaflet.js'; j.onload = ok; document.head.appendChild(j); }), me: [3.105, 101.61], dist: () => 1.23, pick: (u) => { window.__pick = u; } }); }, shops);
    await p.waitForTimeout(700);
    const pins = await p.evaluate(() => [...document.querySelectorAll('.leaflet-marker-icon')].map((x) => x.getAttribute('title') || 'me'));
    ok(pins.filter((x) => x === 'Kedai A' || x === 'Kedai B').length === 2 && !pins.includes('Tutup') && !pins.includes('Gantung'), JSON.stringify(pins));
    await p.click('.leaflet-marker-icon[title="Kedai B"]'); await p.waitForTimeout(150);
    const card = await p.evaluate(() => document.querySelector('.pk-card').innerText); ok(/Kedai B/.test(card) && /1\.2 km/.test(card) && /Diskaun 10%/.test(card), card);
    await p.click('.pk-card button'); ok((await p.evaluate(() => [window.__pick, !!document.querySelector('.pk-ov')])).join() === 'b,false', 'pick');
  });
  await T('🗺️ Tiada kedai berlokasi buka → mesej jelas, tiada peta kosong', async () => {
    await p.evaluate(() => MRKPeta.open({ x: { name: 'T', open: false, lat: 3, lng: 101 } }, {})); const t = await p.evaluate(() => document.querySelector('.pk-empty').textContent);
    ok(/Tiada kedai berlokasi yang buka/.test(t), t); await p.click('.pk-x');
  });
  await T('Tiada ralat JavaScript', async () => { ok(!p._e.length, p._e.join(' | ')); });
  await p.close(); await b.close();
  R.forEach((r) => console.log(r[0].padEnd(5), r[1], r[2] ? '\n      ' + r[2] : ''));
  console.log(`JUMLAH PENJAGA AKSES/PETA/BACA: ${R.filter((r) => r[0] === 'PASS').length}/${R.length} PASS`);
  process.exit(R.every((r) => r[0] === 'PASS') ? 0 : 1);
});
