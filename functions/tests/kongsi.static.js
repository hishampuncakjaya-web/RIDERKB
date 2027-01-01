/* Butang Kongsi di semua halaman: node functions/tests/kongsi.static.js [folder-gambar] */
const { chromium } = require('playwright'), path = require('path');
const F = ['pasar', 'beramai', 'bazar', 'borong', 'servis', 'ebaucar', 'runner', 'hantar-makanan', 'kerja-rider', 'jual-online', 'delivery-malaysia'];
(async () => { const b = await chromium.launch(); let bad = 0;
  await Promise.all(F.map(async (f) => { const p = await b.newPage({ viewport: { width: 360, height: 780 } }), e = []; p.on('pageerror', (x) => { if (/mrk-kongsi/.test(x.stack || '')) e.push(x.message); });
    await p.route((u) => /^http/.test(u.href), (r) => r.abort());
    await p.addInitScript(() => { window.K = []; navigator.share = (o) => { K.push(o.text || ''); return Promise.resolve(); }; localStorage.setItem('mrk_kodku', JSON.stringify({ u: 'x', c: 'UJIAN123' })); });
    let ok = false, m = ''; try { await p.goto('file://' + path.join(__dirname, '../../' + f + '.html?rahsia=1')); await p.waitForTimeout(1500); for (let i = 0; i < 2; i++) await p.click('#mrkKongsi', { timeout: 6000 });
      const r = await p.evaluate(() => ({ K, w: document.documentElement.scrollWidth })); ok = r.K.length === 2 && r.K[0] !== r.K[1] && r.w <= 360 && !e.length && r.K.every((t) => t.endsWith('https://myriderku.com/' + f + (f === 'pasar' ? '.html?jual=1&ref=UJIAN123' : '.html?ref=UJIAN123'))); m = ok ? '' : JSON.stringify(r) + e;
      if (process.argv[2]) await p.screenshot({ path: path.join(process.argv[2], 'k-' + f + '.png'), clip: { x: 0, y: 0, width: 360, height: 130 } }); } catch (x) { m = x.message.slice(0, 200); }
    console.log((ok ? 'PASS ' : 'FAIL ') + f + ' ' + m); if (!ok) bad++; }));
  await b.close(); process.exit(bad ? 1 : 0); })();
