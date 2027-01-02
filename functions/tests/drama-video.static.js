/* Ujian: gambar papan cerita 2x2 → 4 babak, melalui kedua-dua butang (statik; tiada produksi) */
const { spawn } = require('child_process'), path = require('path'); const SRV = spawn('python3', ['-m', 'http.server', '8247'], { cwd: path.join(__dirname, '../..'), stdio: 'ignore' }); process.on('exit', () => SRV.kill());
const { chromium } = require('playwright'); const res = [], ok = (c, m) => res.push((c ? 'PASS ' : 'FAIL ') + m);
(async () => {
  await new Promise((r) => setTimeout(r, 900)); const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), p = await c.newPage();
  await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort()); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://127.0.0.1:8247/alat.html', { waitUntil: 'load' });
  const grid = Buffer.from(await p.evaluate(() => { const k = document.createElement('canvas'); k.width = 800; k.height = 1400; const x = k.getContext('2d'); [['#f00', 0, 0], ['#0f0', 400, 0], ['#00f', 0, 700], ['#ff0', 400, 700]].forEach(([w, a, d]) => { x.fillStyle = w; x.fillRect(a, d, 400, 700); }); x.fillStyle = '#123'; x.fillRect(397, 0, 6, 1400); x.fillRect(0, 697, 800, 6); return k.toDataURL('image/png').split(',')[1]; }), 'base64');
  const fail = { name: 'g.png', mimeType: 'image/png', buffer: grid };
  const warna = () => p.evaluate(async () => { const out = []; for (const e of document.querySelectorAll('#vkPh .on')) { const u = /url\("?([^")]+)/.exec(e.style.backgroundImage)[1], i = new Image(); i.src = u; await i.decode(); const k = document.createElement('canvas'); k.width = i.naturalWidth; k.height = i.naturalHeight; const x = k.getContext('2d'); x.drawImage(i, 0, 0); const q = (a, d) => [...x.getImageData(a, d, 1, 1).data].slice(0, 3).map((n) => (n > 127 ? 1 : 0)).join(''); const s = new Set([q(3, 3), q(k.width - 4, 3), q(3, k.height - 4), q(k.width - 4, k.height - 4), q(k.width >> 1, k.height >> 1)]); out.push([...s].join('/')); } return out.join(' '); });
  const URUT = '100 010 001 110';
  // Laluan A: Video Kilat biasa, satu gambar
  await p.evaluate(() => MRKAlatVideo({})); await p.waitForSelector('#vkPh');
  ok(!(await p.isVisible('#vkPt')), 'Tiada gambar: butang pisah tidak dipaparkan');
  await p.setInputFiles('#vkF', fail); await p.waitForSelector('#vkPh .on'); ok(await p.isVisible('#vkPt'), 'Satu gambar: butang "Pisahkan jadi 4 babak" muncul');
  const k = await p.locator('#vkPt').boundingBox(); ok(k.height >= 44 && k.x >= 0 && k.x + k.width <= 390, 'Butang mudah disentuh & muat skrin');
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '1.png' });
  await p.click('#vkPt'); await p.waitForSelector('#vkD3'); ok((await warna()) === URUT, 'Empat babak ikut urutan, tanpa garisan pemisah: ' + (await warna()));
  ok((await p.locator('.vk-ov').count()) === 1 && !(await p.isVisible('#vkPt')) && !(await p.isVisible('#vkH')), 'Hanya ayat 4 babak dipaparkan');
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '2.png' });
  for (let i = 0; i < 4; i++) await p.fill('#vkD' + i, 'Ayat ' + (i + 1)); await p.click('#vkDu [data-v="8"]'); await p.click('#vkGo');
  ok(await p.waitForSelector('#vkOut video', { timeout: 45000 }).then(() => true, () => false), 'Video 4 babak dijana');
  await p.click('.vk-ov .vk-x');
  // Laluan B: Drama Pendek dengan idea sendiri, butang dalam laci
  await p.evaluate(() => [...document.querySelectorAll('b')].find((x) => x.textContent === 'Drama Pendek').closest('button,a').click()); await p.waitForSelector('button:has-text("Jana drama")');
  const idea = p.locator('#st_idea'); await p.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; })); if (!(await idea.isVisible().catch(() => false))) await p.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
  await idea.fill('Rider MYRIDERKU belikan barang di pasar raya'); await p.locator('button:has-text("Jana drama")').click(); await p.waitForSelector('[data-l2] [data-p]');
  const arah = await p.evaluate(() => [...document.querySelectorAll('[data-h] pre')].map((x) => x.textContent).join('\n')); ok(/Jangan guna nama, logo atau papan tanda syarikat lain/.test(arah), 'Arahan melarang nama & logo syarikat lain');
  await p.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
  const pilih = p.waitForEvent('filechooser', { timeout: 5000 }).catch(() => null); await p.locator('[data-vid]').first().click(); const fc = await pilih; ok(!!fc, 'Butang "Jadikan video" dalam drama terus ke langkah ②');
  if (fc) { await fc.setFiles(fail); await p.waitForSelector('#vkD3'); ok((await warna()) === URUT, 'Langkah ② memotong gambar kepada 4 babak'); }
  ok(!errs.length, 'Tiada ralat JavaScript ' + errs.join(' | '));
  console.log(res.join('\n')); console.log('JUMLAH DRAMA → VIDEO: ' + res.filter((x) => /^PASS/.test(x)).length + '/' + res.length); await b.close(); process.exit(res.every((x) => /^PASS/.test(x)) ? 0 : 1);
})().catch((e) => { console.log(res.join('\n')); console.log('FAIL', e.message); process.exit(1); });
