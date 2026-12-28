/* Ketikan "Pasang" berulang tidak memasang app berganda; app lain & cubaan selepas 3 minit tetap dibenarkan. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const src = fs.readFileSync(path.join(__dirname, '../../mrk-ref.js'), 'utf8'), b = await chromium.launch(), p = await (await b.newContext()).newPage(); let bad = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) bad++; };
  await p.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }));
  const buka = async (u) => { await p.goto('https://ujian.test' + u); await p.evaluate(() => { window.N = 0; window.H = 'accepted'; window.BeforeInstallPromptEvent = class { prompt() { window.N++; this.userChoice = Promise.resolve({ outcome: window.H }); return this.userChoice; } }; }); await p.addScriptTag({ content: src }); };
  const tekan = () => p.evaluate(async () => { new BeforeInstallPromptEvent().prompt(); await new Promise((r) => setTimeout(r, 20)); return window.N; });
  await buka('/a/admin.html'); await p.evaluate(() => { window.H = 'dismissed'; }); await tekan(); ok('batal dahulu: boleh cuba lagi', await tekan() === 2);
  await p.evaluate(() => { window.H = 'accepted'; }); await tekan(); await tekan(); ok('terima, kemudian tekan 2 kali lagi: satu pemasangan sahaja', await tekan() === 3); ok('notis tunggu dipaparkan', /sedang dipasang/.test(await p.textContent('#mrkPasang')));
  await buka('/a/admin.html'); ok('muat semula halaman: masih tidak berganda', await tekan() === 0);
  await buka('/r/rider.html'); ok('app lain (Rider) tetap boleh dipasang', await tekan() === 1);
  await buka('/a/admin.html'); await p.evaluate(() => localStorage.setItem('mrk_psg_a', Date.now() - 181000)); ok('selepas 3 minit: boleh pasang semula', await tekan() === 1);
  await b.close(); process.exit(bad ? 1 : 0);
})();
