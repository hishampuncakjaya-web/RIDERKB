/* Ujian domain pautan kongsi kedai (kedai.myriderku.com). Tiada rangkaian, tiada produksi. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'); let p = 0, n = 0; const ok = (c, m) => { n++; if (c) p++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const AKAR = path.join(__dirname, '../..'), baca = (f) => fs.readFileSync(path.join(AKAR, f), 'utf8'), K = 'https://kedai.myriderku.com';
const D = { 'vshops/KedaiUji1': { name: 'KEDAI UJI', cat: 'Makanan' }, vshops: { KedaiUji1: { name: 'KEDAI UJI', cat: 'Makanan' } }, 'vmenu/KedaiUji1': { a: { n: 'Nasi', p: 5 } } };
const db = { ref: (r) => ({ once: async () => ({ val: () => (r in D ? D[r] : null), exists: () => r in D }) }) };
const res = () => { const r = { h: {}, set(k, v) { r.h[k] = v; return r; }, status(c) { r.c = c; return r; }, send(b) { r.b = b; return r; }, redirect(c, u) { r.c = c; r.u = u; return r; } }; return r; };
const minta = async (f, host, q, ua) => { const r = res(); await f({ headers: { host, 'user-agent': ua || 'Chrome' }, query: q || {} }, r); return r; };
(async () => {
  const seo = require('../seo')(db, { landing: 'https://myriderku.com/', env: {} });
  const a = await minta(seo.shopPage, 'myriderku-backend.vercel.app', { k: 'KedaiUji1' }), b = await minta(seo.shopPage, 'kedai.myriderku.com', { k: 'KedaiUji1' });
  ok(a.b.includes('rel="canonical" href="' + K + '/s/KedaiUji1"'), 'Alamat lama memberitahu Google alamat rasmi baharu');
  ok(b.b.includes('rel="canonical" href="' + K + '/s/KedaiUji1"'), 'Alamat baharu menjadi alamat rasmi');
  ok(!/vercel\.app/.test(a.b + b.b), 'Tiada alamat vercel.app dalam laman kedai');
  const w = await minta(seo.shopPage, 'kedai.myriderku.com', { k: 'KedaiUji1', go: '1', ref: 'MRV123' }, 'WhatsApp/2.23'); ok(w.c === 200 && /og:title[^>]+KEDAI UJI/.test(w.b), 'WhatsApp dapat pratonton kedai');
  const o = await minta(seo.shopPage, 'kedai.myriderku.com', { k: 'KedaiUji1', go: '1', ref: 'MRV123' }); ok(o.c === 302 && o.u === K + '/r/MRV123?k=KedaiUji1', 'Pelanggan dibawa melalui kod rujukan: ' + o.u);
  ok((await minta(seo.sitemap, 'myriderku-backend.vercel.app')).b.includes(K + '/s/KedaiUji1'), 'Peta laman guna alamat baharu');
  ok((await minta(seo.robotsTxt, 'localhost:3000')).b.includes('http://localhost:3000/sitemap.xml'), 'Alamat ujian tempatan tidak berubah');
  const link = (kedaiUrl) => { const g = { RKB_CFG: { apiUrl: 'https://myriderku-backend.vercel.app', kedaiUrl } }, doc = { createElement: () => ({ style: {} }), addEventListener() {}, head: { appendChild() {} } }; const c = vm.createContext(Object.assign(g, { document: doc, location: { origin: 'https://myriderku.com', pathname: '/vendor.html' }, encodeURIComponent, String, console })); c.window = c; vm.runInContext(baca('promo-kedai.js'), c); const M = Object.values(c).find((x) => x && typeof x === 'object' && typeof x.link === 'function'); return M.link('KedaiUji1', 'MRV123'); };
  ok(link('') === 'https://myriderku-backend.vercel.app/s/KedaiUji1?go=1&ref=MRV123', 'Suis kosong: pautan lama kekal berfungsi');
  ok(link(K) === K + '/s/KedaiUji1?go=1&ref=MRV123', 'Suis diisi: pautan guna nama kita');
  const m = /var RE = (\/.+\/)gi;/.exec(baca('mrk-ref.js')), re = new RegExp(m[1].slice(1, -1), 'i');
  ok(re.test(K + '/s/KedaiUji1?go=1') && !re.test('https://jahat.myriderku.com.penipu.my/s/x') && !re.test('https://kedai.myriderku.com.penipu.my/s/x'), 'Kod rujukan hanya pada alamat rasmi');
  const ada = ['myriderku-pro.js', 'menu-harian.html', 'mrk-main.js', 'mrk-qrjemput.js', 'pembimbing.html'].filter((f) => !/kedaiUrl/.test(baca(f))); ok(!ada.length, 'Semua tempat kongsi ikut satu tetapan ' + ada);
  console.log('JUMLAH DOMAIN KEDAI: ' + p + '/' + n); process.exit(p === n ? 0 : 1);
})();
