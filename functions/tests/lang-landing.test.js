/* Penjaga dwibahasa laman utama: setiap teks kelihatan di index.html mesti bertukar dalam ?lang=en
   (kecuali nama jenama), hero bertukar, dan tiada ralat JavaScript. Pelayar sebenar (Playwright), tiada rangkaian luar. */
const { chromium } = (() => { try { return require('playwright'); } catch (e) { return require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } })();
const path = require('path');
const FILE = 'file://' + path.join(__dirname, '..', '..', 'index.html');
const KEKAL = new Set(['MYRIDERKU', 'WhatsApp', 'Facebook', 'Telegram', 'TikTok', 'Instagram', 'Rider', 'Vendor', 'Admin', '⋮', '🌐 English', '🌐 Bahasa Melayu', 'English', 'Bahasa Melayu']);
const results = []; const T = async (n, f) => { try { await f(); results.push(['PASS', n]); } catch (e) { results.push(['FAIL', n, e.message]); } };
(async () => {
  const b = await chromium.launch();
  const grab = async (q) => {
    const p = await b.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.route(/^https?:/, (r) => r.abort());
    await p.goto(FILE + q); await p.waitForTimeout(400);
    const out = await p.evaluate(() => { const s = new Set(); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => n.parentElement.closest('script,style,#ciri,#ctTick') ? 2 : 1 }); let n; while ((n = w.nextNode())) { const v = n.nodeValue.replace(/\s+/g, ' ').trim(); if (v && /[A-Za-z]/.test(v)) s.add(v); }
      document.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach((e) => ['placeholder', 'aria-label', 'title', 'alt'].forEach((a) => { const v = e.getAttribute(a); if (v && /[A-Za-z]/.test(v)) s.add('@' + v); }));
      return { t: [...s], lang: document.documentElement.lang, title: document.title, h: document.getElementById('heroH').textContent }; });
    await p.close(); return Object.assign(out, { errs });
  };
  const ms = await grab('?lang=ms'), en = await grab('?lang=en');
  await T('Tiada ralat JavaScript (BM & EN)', () => { if (ms.errs.length || en.errs.length) throw new Error([...ms.errs, ...en.errs].join(' | ')); });
  await T('Setiap teks BM diterjemah dalam EN (kecuali jenama)', () => { const enS = new Set(en.t); const x = ms.t.filter((s) => enS.has(s) && !KEKAL.has(s.replace(/^@/, ''))); if (x.length) throw new Error('Belum diterjemah: ' + x.join(' ‖ ')); });
  await T('lang, tajuk & hero bertukar', () => { if (en.lang !== 'en' || ms.lang !== 'ms' || en.title === ms.title || /Pesan|Lapar|Sarapan|Juadah|Jumaat|Minum|Hujung/.test(en.h)) throw new Error(JSON.stringify({ en: [en.lang, en.title, en.h], ms: [ms.lang] })); });
  await b.close();
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log('\nJUMLAH PENJAGA DWIBAHASA: ' + results.filter((r) => r[0] === 'PASS').length + '/' + results.length + ' PASS');
  process.exit(results.every((r) => r[0] === 'PASS') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
