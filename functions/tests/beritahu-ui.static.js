// 💬 Beritahu Kawan: helaian kongsi di semua app pengguna (pelayar sebenar, tanpa rangkaian).
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..');
(async () => {
  const b = await chromium.launch(); let ok = 0, n = 0; const t = (x, v, i) => { n++; if (v) ok++; console.log((v ? 'PASS ' : 'FAIL ') + x + (v ? '' : ' → ' + JSON.stringify(i))); };
  const js = fs.readFileSync(R + '/mrk-beritahu.js', 'utf8'), ref = fs.readFileSync(R + '/mrk-ref.js', 'utf8'), lembut = fs.readFileSync(R + '/mrk-lembut.js', 'utf8');
  const buka = async (p, isi, o) => { o = o || {}; const c = await b.newContext({ viewport: { width: o.w || 360, height: 740 }, hasTouch: true }), g = await c.newPage(); g.ralat = []; g.on('pageerror', (e) => g.ralat.push(e.message));
    await c.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="ms"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="margin:0;font-family:sans-serif">' + isi + '</body></html>' }));
    await g.addInitScript((a) => { try { if (a.en) localStorage.setItem('mrk_lang', 'en'); if (a.kod) localStorage.setItem('mrk_kodku', JSON.stringify({ u: 'U', c: a.kod })); } catch (e) {} window.BUKA = []; window.open = (u) => { BUKA.push(u); return null; }; Object.defineProperty(navigator, 'share', { configurable: true, value: a.share === false ? undefined : (x) => { window.KG = x; return Promise.resolve(); } }); }, o);
    await g.goto('https://myriderku.com/mula.html'); await g.goto('https://myriderku.com/' + p); if (o.pra) await g.evaluate(o.pra); for (const s of [ref, lembut, js]) await g.addScriptTag({ content: s }); await g.waitForTimeout(150); return g; };
  const ks = (g) => g.evaluate(() => document.querySelector('#bkS textarea').value), SHOP = "window.MRKBeritahuKedai=()=>({nama:'KEDAI MAK',url:'https://myriderku.com/customer-shop.html?kedai=V1'})";

  let g = await buka('rider.html', '<div class="pad"><div id="list">Order saya</div></div>', { kod: 'ABCD12' });
  t('Rider: kad di bawah senarai order', await g.evaluate(() => document.querySelector('#list').nextSibling.id === 'bkKad'));
  await g.click('#bkKad .g'); t('Rider: 4 pilihan orang, satu dipilih', await g.evaluate(() => document.querySelectorAll('#bkS .o button').length === 4 && document.querySelectorAll('#bkS .o [aria-pressed=true]').length === 1));
  const a1 = await ks(g); t('Pautan myriderku.com + kod Affiliate sendiri', /https:\/\/myriderku\.com\/\?ref=ABCD12$/.test(a1), a1);
  await g.click('#bkS label button'); t('Ayat lain benar-benar berbeza', (await ks(g)) !== a1);
  await g.click('[data-o=kerja]'); t('Kawan cari kerja → halaman kerja Rider', /kerja-rider\.html\?ref=ABCD12$/.test(await ks(g)), await ks(g));
  await g.fill('#bkS textarea', 'Ayat saya sendiri https://myriderku.com/'); await g.click('[data-w]'); t('WhatsApp menghantar ayat yang diubah', await g.evaluate(() => BUKA.length === 1 && decodeURIComponent(BUKA[0]).includes('Ayat saya sendiri')));
  t('Selepas kongsi: terima kasih, kad hilang', await g.evaluate(() => !!document.querySelector('#bkS .z') && !document.querySelector('#bkKad')));
  await g.click('#bkS .g'); await g.waitForTimeout(250); t('Seorang lagi → helaian baharu kekal terbuka', await g.evaluate(() => !!document.querySelector('#bkS textarea')));
  await g.goBack(); await g.waitForTimeout(250); t('Back telefon menutup helaian sahaja', await g.evaluate(() => !document.querySelector('#bkS') && location.pathname === '/rider.html')); t('Rider: tiada ralat / limpahan', !g.ralat.length && await g.evaluate(() => document.documentElement.scrollWidth <= 360), g.ralat);

  g = await buka('vendor.html', '<div class="pad"><div id="olist"></div><div id="ohist"></div></div>', { pra: SHOP }); await g.click('#bkKad .g'); const v = await ks(g);
  t('Vendor: nama & pautan kedai sendiri', v.includes('KEDAI MAK') && /kedai=V1$/.test(v), v); await g.click('#bkS .d button:first-child'); await g.waitForTimeout(100); t('App lain: menu kongsi telefon menerima ayat penuh', await g.evaluate((x) => KG && KG.text === x, v));
  g = await buka('vendor.html', '<div class="pad"><div class="card mut"><b>Tiada pesanan aktif</b></div><div id="ohist"></div></div>', { pra: SHOP }); await g.waitForTimeout(500);
  const ada = await g.evaluate(() => [document.querySelectorAll('a[data-cta=kongsi]').length, document.querySelectorAll('#bkKad').length]); t('Skrin kosong: satu butang sahaja (tiada kad berganda)', ada[0] + ada[1] === 1, ada);
  if (ada[0]) { await g.click('a[data-cta=kongsi]'); t('Butang skrin kosong membuka helaian yang sama dengan pautan kedai', /kedai=V1$/.test(await ks(g))); }
  g = await buka('customer.html', '<div class="foot">kaki</div>', { en: true }); await g.click('#bkKad .g'); t('Pelanggan English: paparan & mesej English', /Have you eaten/.test(await ks(g)) && await g.evaluate(() => /Who comes to mind/.test(bkS.innerText)));
  await g.keyboard.press('Escape'); await g.waitForTimeout(150); await g.click('#bkKad .tt'); await g.reload(); await g.addScriptTag({ content: js }); await g.waitForTimeout(150); t('Ditutup → tidak mengganggu lagi selepas muat semula', await g.evaluate(() => !document.querySelector('#bkKad')));
  g = await buka('customer-track.html', '<div class="pad"><div id="again2" class="hide"></div></div>'); const s0 = await g.evaluate(() => !!document.querySelector('#bkKad')); await g.evaluate(() => again2.classList.remove('hide')); await g.waitForTimeout(1700); t('Jejak: kad muncul hanya selepas pesanan selesai', !s0 && await g.evaluate(() => !!document.querySelector('#bkKad')));
  g = await buka('bank.html', '<main>Bank</main>'); t('Halaman wang/peribadi: tiada kad', await g.evaluate(() => !document.querySelector('#bkKad')));
  const M = await g.evaluate(() => { const B = MRKBeritahu, o = []; for (const s of [B.ORANG, B.ORANG_EN]) for (const k in s) o.push(...(s === B.ORANG ? s[k][2] : s[k][1])); return o; });
  t('Tiada janji wang, kadar komisen, angka rekaan atau desakan', !M.some((x) => /RM ?\d|%|komisen|untung besar|jamin|cepat sebelum|terhad|\d+ orang/i.test(x)), M.filter((x) => /RM ?\d|%|komisen|\d+ orang/i.test(x)));
  const H = Object.keys(await g.evaluate(() => MRKBeritahu.TEMPAT)); t('Skrip dipasang di setiap app pengguna', H.every((h) => fs.readFileSync(R + '/' + h + '.html', 'utf8').includes('mrk-beritahu.js')) && !fs.readdirSync(R).some((f) => /^admin.*\.html$/.test(f) && fs.readFileSync(R + '/' + f, 'utf8').includes('mrk-beritahu.js')));
  console.log('JUMLAH BERITAHU KAWAN: ' + ok + '/' + n + (ok === n ? ' PASS' : ' GAGAL')); await b.close(); process.exit(ok === n ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
