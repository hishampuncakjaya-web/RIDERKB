/* Butang Kongsi di Pasar: node functions/tests/pasar-kongsi.static.js */
const { chromium } = require('playwright'), path = require('path');
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 360, height: 780 } }); let bad = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) bad++; };
  await p.route((u) => /^http/.test(u.href), (r) => r.abort());
  await p.addInitScript(() => { window.K = []; navigator.share = (o) => { K.push(o.text || ''); return Promise.resolve(); }; localStorage.setItem('mrk_kodku', JSON.stringify({ u: 'x', c: 'UJIAN123' })); });
  await p.goto('file://' + path.join(__dirname, '../../pasar.html')); await p.waitForTimeout(1200);
  for (let i = 0; i < 2; i++) await p.click('#kongsiPasar', { timeout: 4000 });
  const k = await p.evaluate(() => K); ok('Pautan berkod Affiliate, sekali sahaja', k.length === 2 && k.every((t) => (t.match(/pasar\.html\?ref=UJIAN123/g) || []).length === 1 && (t.match(/ref=/g) || []).length === 1)); ok('Ayat bertukar', k[0] !== k[1]);
  ok('Tiada limpahan 360px', await p.evaluate(() => document.documentElement.scrollWidth <= 360));
  if (process.argv[2]) await p.screenshot({ path: process.argv[2], clip: { x: 0, y: 0, width: 360, height: 420 } });
  await b.close(); process.exit(bad ? 1 : 0); })();
