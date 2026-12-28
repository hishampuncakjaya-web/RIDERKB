/* Kad "Pasang app": setiap app dapat kisahnya sendiri ('MYRIDERKU' mengandungi 'RIDER'), dan pengguna tidak terkunci di luar. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..');
(async () => {
  const src = fs.readFileSync(R + '/common.js', 'utf8'), i = src.indexOf('/* ===== V36: skrin wajib pasang'), kod = src.slice(i, src.indexOf('  R.customerTabs=function', i)) + '})();';
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 390, height: 844 }, userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/140.0.0.0 Mobile Safari/537.36' })).newPage(); let bad = 0;
  const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) bad++; };
  await p.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }));
  for (const [nama, teks, terus] of [['MYRIDERKU Admin', 'Pasang app MYRIDERKU Admin', true], ['MYRIDERKU Vendor', 'Dengan app MYRIDERKU Vendor', false], ['MYRIDERKU Rider', 'Dengan app MYRIDERKU Rider', false], ['MYRIDERKU', 'Dengan app MYRIDERKU:', false]]) {
    await p.goto('https://ujian.test/'); await p.evaluate(() => { window.RKB = { cfg: { customerInstall: 'hard' } }; }); await p.addScriptTag({ content: kod });
    await p.evaluate((n) => RKB.gateInstall(n), nama);
    ok(nama + ': kisah yang betul', (await p.textContent('#rkGate')).includes(teks));
    const nampak = () => p.isVisible('#rkgSkip'); ok(nama + ': jalan terus ' + (terus ? 'ada' : 'belum dipaparkan'), (await nampak()) === terus);
    await p.click('#rkgGo'); ok(nama + ': tidak terkunci bila telefon tidak menawarkan pemasangan', await nampak());
    await p.click('#rkgSkip'); ok(nama + ': boleh masuk', !(await p.$('#rkGate')));
    await p.evaluate(() => sessionStorage.clear());
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
