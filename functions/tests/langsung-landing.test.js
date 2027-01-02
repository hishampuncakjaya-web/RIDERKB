/* Penjaga 🎨 Laman utama HIDUP (mrk-langsung.js) — pelayar sebenar, RTDB tiruan (tiada rangkaian/produksi).
   Jalankan: node functions/tests/langsung-landing.test.js */
const path = require('path'); let pw; try { pw = require('playwright'); } catch (e) { pw = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); }
const ROOT = path.join(__dirname, '..', '..'), R = [];
const T = async (n, f) => { try { await f(); R.push(['PASS', n]); } catch (e) { R.push(['FAIL', n, String(e.message || e).split('\n')[0]]); } };
const ok = (c, m) => { if (!c) throw new Error(m); };
const CLD = 'https://res.cloudinary.com/x/image/upload/';
const SHOPS = {
  sA: { name: 'Kedai Ana', cat: 'Makanan & Minuman', open: true, coverV: 'c1', promo: 'Beli 2 percuma 1' },
  sB: { name: 'Gerai Budi', cat: 'Runcit & Mini Mart', open: true, thumb: CLD + 'b.jpg' },
  sC: { name: 'Kedai Tutup', cat: 'Lain-lain', open: false, thumb: CLD + 'c.jpg' },
  sD: { name: 'Kedai Digantung', open: true, suspended: true, thumb: CLD + 'd.jpg' },
  sE: { name: 'Kedai Luar Waktu', open: true, jam: { auto: true, d: ['00:00-00:01', '00:00-00:01', '00:00-00:01', '00:00-00:01', '00:00-00:01', '00:00-00:01', '00:00-00:01'] } }
};
const MENU = { sA: { m1: { n: 'Nasi Lemak', on: true, imageUrls: [CLD + 'm1.jpg'] }, m2: { n: 'Teh Tarik', on: true, img: [CLD + 'm2.jpg'] }, m3: { n: 'Lama Base64', on: true, img: ['data:image/jpeg;base64,AAAA'] } },
  sB: { m4: { n: 'Roti Canai', on: true, imageUrls: [CLD + 'm4.jpg'] }, m5: { n: 'Habis', on: false, imageUrls: [CLD + 'm5.jpg'] } }, sC: { m6: { n: 'Kuih', on: true, imageUrls: [CLD + 'm6.jpg'] } } };
function rtdb(fixShops, fixMenu) {
  return async (route) => {
    const u = new URL(route.request().url()), p = decodeURIComponent(u.pathname).replace(/^\/|\.json$/g, '').split('/');
    let v; if (p[0] === 'vshops') v = fixShops; else if (p[0] === 'publicConfig') v = null;
    else if (p[0] === 'vmenu') { v = fixMenu; for (const k of p.slice(1)) v = v == null ? null : v[k]; if (u.searchParams.get('shallow') && v && typeof v === 'object') v = Object.fromEntries(Object.keys(v).map((k) => [k, true])); }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(v === undefined ? null : v) });
  };
}
(async () => {
  const b = await pw.chromium.launch();
  async function page(q, opt, fx) {
    const p = await b.newPage(Object.assign({ viewport: { width: 390, height: 820 } }, opt || {})); p._errs = []; p.on('pageerror', (e) => p._errs.push(e.message));
    await p.route(/firebasedatabase\.app|firebaseio\.com/, rtdb(fx ? fx[0] : SHOPS, fx ? fx[1] : MENU));
    const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    await p.route(/res\.cloudinary\.com|\/api\/req\/shopCover/, (r) => r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
    await p.route(/^https?:\/\/(?!.*firebasedatabase)(?!res\.cloudinary)(?!.*\/api\/req\/shopCover)(?!127)/, (r) => r.abort());
    await p.goto('file://' + ROOT + '/index.html?lang=' + (q || 'ms')); await p.waitForTimeout(700); return p;
  }
  let p = await page();
  await T('Hero ikut waktu MYT + babak animasi (rider, jalan, langit)', async () => {
    const r = await p.evaluate(() => ({ cls: document.getElementById('utama').className, slot: MRKLangsung.slot(), sc: !!document.querySelector('#utama .lv-scene .lv-rider'), sky: document.querySelector('.lv-sky').textContent || (document.querySelector('.lv-sky svg') ? 'ikon' : '') }));   // emoji langit boleh ditukar kepada ikon SVG oleh lapisan ikon
    ok(r.cls.includes('t-' + r.slot) && r.sc && r.sky, JSON.stringify(r));
  });
  await T('Buka Sekarang: hanya kedai benar-benar buka (bukan tutup / digantung / luar waktu)', async () => {
    const r = await p.evaluate(() => ({ hid: document.getElementById('bukaNow').hidden, names: [...new Set([...document.querySelectorAll('#bukaNow .lv-shop:not([aria-hidden]) b')].map((x) => x.textContent))].sort(), n: document.querySelector('#bukaNow .lv-n').textContent, chip: document.getElementById('lvNowChip').textContent }));
    ok(!r.hid && JSON.stringify(r.names) === '["Gerai Budi","Kedai Ana"]', JSON.stringify(r));
    await p.waitForTimeout(1000); const n = await p.evaluate(() => document.querySelector('#bukaNow .lv-n').textContent); ok(n === '2', 'kiraan ' + n);
    ok(/^2 kedai buka sekarang/.test(r.chip), r.chip);
  });
  await T('Kad kedai: pautan terus ke kedai, gambar kedai & promo sebenar', async () => {
    const r = await p.evaluate(() => [...document.querySelectorAll('#bukaNow .lv-shop:not([aria-hidden])')].map((a) => ({ h: a.getAttribute('href'), img: (a.querySelector('img') || {}).src || '', pr: (a.querySelector('.lv-pr') || {}).textContent || '' })));
    const A = r.find((x) => x.h.endsWith('kedai=sA')); ok(A && /\/api\/req\/shopCover\?u=sA&v=c1$/.test(A.img) && A.pr.includes('Beli 2 percuma 1'), JSON.stringify(r));
    ok(r.find((x) => x.h.endsWith('kedai=sB')).img === 'https://res.cloudinary.com/x/image/upload/b.jpg', 'thumb');
  });
  await T('Galeri Menu: gambar Cloudinary sebenar sahaja (bukan Base64, bukan item habis/kedai tutup), tiada harga', async () => {
    await p.evaluate(() => document.getElementById('kategori').scrollIntoView()); await p.waitForTimeout(900);
    const r = await p.evaluate(() => ({ hid: document.getElementById('galeriMenu').hidden, n: [...new Set([...document.querySelectorAll('#galeriMenu .lv-it:not([aria-hidden]) b')].map((x) => x.textContent))].sort(), html: document.getElementById('galeriMenu').innerHTML }));
    ok(!r.hid && JSON.stringify(r.n) === '["Nasi Lemak","Roti Canai","Teh Tarik"]', JSON.stringify(r.n));
    ok(!/base64|RM\s?\d/.test(r.html), 'Base64/harga bocor');
  });
  await T('Tiada ralat JavaScript; tiada limpahan mendatar di 360px', async () => {
    ok(!p._errs.length, p._errs.join(' | '));
    await p.setViewportSize({ width: 360, height: 800 }); await p.waitForTimeout(200);
    const w = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); ok(w[0] <= w[1], JSON.stringify(w));
  });
  await p.close();
  p = await page('en');
  await T('English: tajuk & kiraan dalam English', async () => {
    const r = await p.evaluate(() => [document.querySelector('#bukaNow h3').textContent, document.getElementById('lvNowChip').textContent]);
    ok(r[0] === 'Open now' && /shops open now/.test(r[1]), JSON.stringify(r));
  });
  await p.close();
  p = await page('ms', { reducedMotion: 'reduce' });
  await T('Kurang animasi: tiada marquee bergerak / rider / makanan terapung', async () => {
    const r = await p.evaluate(() => ({ run: document.querySelectorAll('.lv-mq.run').length, rider: getComputedStyle(document.querySelector('.lv-rider')).display, rv: document.documentElement.classList.contains('lv-rv') }));
    ok(r.run === 0 && r.rider === 'none' && !r.rv, JSON.stringify(r));
  });
  await p.close();
  p = await page('ms', null, [{ x: { name: 'Tutup', open: false } }, {}]);
  await T('Tiada kedai buka / tiada gambar → bahagian disembunyikan (tiada data rekaan)', async () => {
    await p.evaluate(() => document.getElementById('kategori').scrollIntoView()); await p.waitForTimeout(700);
    const r = await p.evaluate(() => [document.getElementById('bukaNow').hidden, document.getElementById('galeriMenu').hidden, document.getElementById('lvNowChip').hidden]);
    ok(r.every(Boolean), JSON.stringify(r));
  });
  await p.close(); await b.close();
  R.forEach((r) => console.log(r[0].padEnd(5), r[1], r[2] ? '\n      ' + r[2] : ''));
  console.log(`JUMLAH PENJAGA LAMAN HIDUP: ${R.filter((r) => r[0] === 'PASS').length}/${R.length} PASS`);
  process.exit(R.every((r) => r[0] === 'PASS') ? 0 : 1);
})();
