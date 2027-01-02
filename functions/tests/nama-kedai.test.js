/* 🔗 Pautan Nama Kedai (namakedai.js). DB tiruan dengan transaksi; tiada rangkaian, tiada produksi. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'); let p = 0, n = 0; const ok = (c, m) => { n++; if (c) p++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const K1 = 'YXiZip3MLdMTQqWI95EDsc8Wabu2', K2 = 'AbCdef3MLdMTQqWI95EDsc8Wabu9', K = 'https://kedai.myriderku.com';
const buat = () => { const D = { vshops: { [K1]: { name: 'KAKLAH KITCHEN', cat: 'Makanan', addr: 'Wakaf Bharu', open: true } }, vmenu: {} }; let tulis = 0;
  const ambil = (r) => r.split('/').reduce((o, x) => (o == null ? null : o[x] === undefined ? null : o[x]), D), set = (r, v) => { tulis++; const a = r.split('/'), z = a.pop(); let o = D; a.forEach((x) => { o = o[x] = o[x] || {}; }); o[z] = v; };
  const snap = (v) => ({ val: () => (v == null ? null : JSON.parse(JSON.stringify(v))), exists: () => v != null });
  return { D, kira: () => tulis, ref: (r) => ({ once: async () => snap(ambil(r)), set: async (v) => set(r, v), transaction: async (f) => { const v = f(ambil(r)); if (v === undefined) return { committed: false, snapshot: snap(ambil(r)) }; set(r, v); return { committed: true, snapshot: snap(v) }; } }) }; };
const minta = async (f, q, ua) => { const r = { h: {}, set(a, b) { r.h[a] = b; return r; }, status(c) { r.c = c; return r; }, send(b) { r.b = b; return r; }, redirect(c, u) { r.c = c; r.u = u; return r; } }; await f({ headers: { host: 'kedai.myriderku.com', 'user-agent': ua || 'Chrome' }, query: q }, r); return r; };
(async () => {
  const db = buat(), o = { landing: 'https://myriderku.com/', env: {} }, kw = require('../kawasan')(db, o), seo = require('../seo')(db, Object.assign({ kawasan: kw }, o)), NK = require('../namakedai')(db);
  const sm = await minta(seo.sitemap, {}); ok(sm.b.includes(K + '/kaklah-kitchen<') && !sm.b.includes('/s/'), 'Peta laman guna nama kedai');
  ok(db.D.kedaiNama['kaklah-kitchen'] === K1 && db.D.vshops[K1].slug === 'kaklah-kitchen', 'Nama ditempah untuk kedai itu');
  const t0 = db.kira(); await minta(seo.sitemap, {}); await minta(seo.shopPage, { k: K1 }); ok(db.kira() === t0, 'Lawatan seterusnya tidak menulis apa-apa');
  const a = await minta(seo.shopPage, { k: 'kaklah-kitchen' }); ok(a.c === 200 && a.b.includes('canonical" href="' + K + '/kaklah-kitchen"') && a.b.includes('?kedai=' + K1), 'Nama kedai membuka halaman yang betul');
  const r = await minta(seo.shopPage, { k: 'kaklah-kitchen', ref: 'MRY3TXUU' }); ok(r.c === 302 && r.u === K + '/r/MRY3TXUU?k=' + K1, 'Pelanggan terus ke kedai, kod rujukan dikira');
  const w = await minta(seo.shopPage, { k: 'kaklah-kitchen', ref: 'MRY3TXUU' }, 'WhatsApp/2.23'); ok(w.c === 200 && /og:title" content="KAKLAH KITCHEN/.test(w.b) && /no-store/.test(w.h['Cache-Control']), 'WhatsApp dapat pratonton; salinannya tidak disimpan untuk manusia');
  const l = await minta(seo.shopPage, { k: K1, go: '1' }); ok(l.c === 302 && l.u.includes('kedai=' + K1), 'Pautan lama (kod panjang) masih berfungsi');
  const ks = await minta(kw.areaPage, { a: 'wakaf-bharu' }); ok(ks.b.includes(K + '/kaklah-kitchen"'), 'Halaman kawasan guna nama kedai');
  db.D.vshops[K2] = { name: 'Kaklah Kitchen', slug: null }; await NK.semua(Object.entries(db.D.vshops)); ok(db.D.vshops[K2].slug === 'kaklah-kitchen-2' && db.D.kedaiNama['kaklah-kitchen'] === K1, 'Nama sama: kedai kedua dapat -2, kedai asal tidak terjejas');
  db.D.vshops[K1].name = 'Dapur Kaklah'; await minta(seo.shopPage, { k: K1 }); const lama = await minta(seo.shopPage, { k: 'kaklah-kitchen' }); ok(db.D.vshops[K1].slug === 'dapur-kaklah' && lama.c === 200 && lama.b.includes('Dapur Kaklah'), 'Tukar nama: pautan baharu dibuat, pautan lama kekal');
  ok(["Selera D'Kelate", 'Café & Roti', 'API', 'MYRIDERKU Rasmi', '麺', 'AB'].map(NK.asas).join('|') === 'selera-dkelate|cafe-dan-roti||||', 'Nama khas, rasmi & tidak sah ditapis');
  ok((await minta(seo.shopPage, { k: 'tiada-kedai' })).c === 404 && (await minta(seo.shopPage, { k: '../x' })).c === 404, 'Nama tidak wujud: 404');
  db.D.vshops[K1].suspended = true; ok((await minta(seo.shopPage, { k: 'dapur-kaklah' })).c === 404, 'Kedai digantung: 404'); delete db.D.vshops[K1].suspended;
  const rosak = { ref: (x) => { const q = db.ref(x); return Object.assign({}, q, { transaction: async () => { throw new Error('x'); } }); } }; db.D.vshops[K1].name = 'Nama Lain'; const e = await minta(require('../seo')(rosak, o).shopPage, { k: K1 }); ok(e.c === 200 && e.b.includes('canonical" href="' + K + '/s/' + K1), 'DB gagal: pautan lama digunakan, halaman tetap terbuka');
  const AKAR = path.join(__dirname, '../..'), fail = path.join(AKAR, 'promo-kedai.js');
  if (fs.existsSync(fail)) {
    const g = { RKB_CFG: { kedaiUrl: K, apiUrl: 'https://x.vercel.app' } }, el = () => ({ style: {}, appendChild() {} }), c = vm.createContext(Object.assign(g, { document: { createElement: el, addEventListener() {}, head: { appendChild() {} }, getElementById: () => null }, location: { origin: 'https://myriderku.com', pathname: '/c/a.html' } })); c.window = c; vm.runInContext(fs.readFileSync(fail, 'utf8'), c);
    c.MRPromo.namaSemua({ [K1]: { slug: 'kaklah-kitchen' }, [K2]: { slug: '../jahat' } });
    ok(c.MRPromo.link(K1, 'MRY3TXUU') === K + '/kaklah-kitchen?ref=MRY3TXUU', 'App kongsi: ' + c.MRPromo.link(K1, 'MRY3TXUU')); ok(c.MRPromo.link(K1) === K + '/kaklah-kitchen?go=1' && c.MRPromo.link(K2, 'ABCD') === K + '/s/' + K2 + '?go=1&ref=ABCD', 'Tiada nama sah: kod panjang digunakan');
    const m = /var RE = (\/.+\/)gi;/.exec(fs.readFileSync(path.join(AKAR, 'mrk-ref.js'), 'utf8')), re = new RegExp(m[1].slice(1, -1), 'i');
    ok(re.test(K + '/kaklah-kitchen?go=1') && re.test(K + '/k-pop-cafe') && re.test(K + '/s/' + K1) && !re.test(K + '/k/bachok') && !re.test(K + '/r/ABCD') && !re.test(K + '/api/req/cabarPage?k=A') && !re.test('https://kedai.myriderku.com.penipu.my/x'), 'Kod rujukan automatik hanya pada pautan kedai');
  }
  console.log('JUMLAH NAMA KEDAI: ' + p + '/' + n); process.exit(p === n ? 0 : 1);
})();
