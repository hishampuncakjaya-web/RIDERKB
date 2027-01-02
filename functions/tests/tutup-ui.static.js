/* 🧹 Kad Pesanan Tergantung (Admin → Order) pada telefon 360px. Data & server tiruan. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..');
(async () => {
  let bad = 0; const ok = (n, x) => { console.log((x ? 'PASS ' : 'FAIL ') + n); if (!x) bad++; };
  const css = ['app.css', 'theme.css', 'myriderku-brand.css', 'myriderku-ui.css'].map((f) => fs.readFileSync(path.join(R, f), 'utf8')).join('\n'), adm = fs.readFileSync(path.join(R, 'admin.html'), 'utf8');
  ok('admin.html memuatkan kad di atas senarai', adm.indexOf('id="tgBox"') > 0 && adm.indexOf('id="tgBox"') < adm.indexOf('id="flt"') && /mrk-tutup\.js/.test(adm));
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 360, height: 760 }, isMobile: true, hasTouch: true }), er = []; p.on('pageerror', (e) => er.push(e.message));
  await p.route('**/*', (x) => x.abort());
  await p.setContent('<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>' + css + '</style></head><body><div id="app" style="padding:14px"><div id="tgBox"></div><div id="flt"></div></div></body></html>');
  await p.evaluate(() => { const t = Date.now() - 5 * 864e5; window.__n = []; window.__L = [{ id: 'a', ref: 'RKB-UJI1', status: 'diterima', at: t, rm: 5, pay: 'cash', rider: 'rider ujian', kunci: 5, halang: null }, { id: 'b', ref: 'RKB-<i>2', status: 'diterima', at: t, rm: 7, pay: 'online', rider: '', kunci: 0, halang: 'Pelanggan sudah membayar online. Wang perlu dipulangkan dahulu.' }];
    window.MYRIDERKU_V81 = { penjaga: (op, d) => { window.__n.push([op, d]); return op === 'gantung' ? Promise.resolve({ data: { list: window.__L } }) : window.__g ? Promise.reject(new Error('Pesanan ini sudah ditutup.')) : Promise.resolve({ data: { ref: 'RKB-UJI1', lepas: 5 } }); } }; });
  await p.addScriptTag({ content: fs.readFileSync(path.join(R, 'mrk-tutup.js'), 'utf8') }); await p.waitForSelector('[data-tg]');
  ok('butang hanya pada pesanan yang selamat ditutup; sebab dipaparkan pada yang lain', await p.evaluate(() => document.querySelectorAll('[data-tg]').length === 1 && /membayar online/.test(tgBox.textContent) && !tgBox.querySelector('i')));
  await p.screenshot({ path: (process.env.OUT || '/tmp') + '/tutup1.png' });
  await p.tap('[data-tg]'); ok('perlu pengesahan dahulu', await p.evaluate(() => window.__n.length === 1 && !!document.querySelector('[data-y]')));
  await p.screenshot({ path: (process.env.OUT || '/tmp') + '/tutup2.png' });
  await p.evaluate(() => { window.__g = 1; }); await p.tap('[data-y]'); await p.waitForTimeout(150);
  ok('ralat jelas, boleh cuba lagi', await p.evaluate(() => /sudah ditutup/.test(document.querySelector('[data-m]').textContent) && !document.querySelector('[data-y]').disabled));
  await p.evaluate(() => { window.__g = 0; window.__L = []; }); await p.tap('[data-y]'); await p.waitForTimeout(150);
  ok('berjaya: nombor & baki dilepaskan dipaparkan', await p.evaluate(() => /RKB-UJI1 sudah ditutup.*RM5\.00/.test(tgBox.textContent) && window.__n.some((x) => x[0] === 'tutup' && x[1].id === 'a' && x[1].sebab.length >= 5)));
  ok('muat dalam 360px', await p.evaluate(() => document.documentElement.scrollWidth <= 360)); await p.waitForTimeout(4200);
  ok('kad hilang bila tiada lagi pesanan tergantung', await p.evaluate(() => tgBox.innerHTML === '')); ok('tiada ralat JavaScript', !er.length);
  await b.close(); process.exit(bad ? 1 : 0);
})();
