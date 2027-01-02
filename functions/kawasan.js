/* MYRIDERKU — Halaman Kawasan & Kategori untuk carian Google (kos sifar).
   GET /k                    : senarai kawasan yang ada kedai aktif
   GET /k/<kawasan>          : semua kedai aktif dalam kawasan itu (cth. /k/wakaf-bharu)
   GET /k/<kawasan>/<kat>    : kedai kawasan itu bagi satu kategori (cth. /k/kubang-kerian/makanan-minuman)
   Penentuan kawasan sesuatu kedai (data sebenar sahaja):
     1) nama kawasan disebut dalam alamat kedai (vshops/{k}/addr), jika tiada
     2) koordinat kedai berada dalam jejari kawasan (km) dari titik tengah anggaran.
   Senarai kawasan lalai di bawah; Admin boleh ganti/menambah di settings/kawasan/{slug} = {n, lat, lng, r, alias:[...]}.
   Halaman tanpa kedai → 404 noindex (tiada halaman kosong/palsu). Data awam sahaja (vshops, vmenu);
   harga = harga pelanggan sebenar (vPrice), sama seperti app. Tiada kadar komisen atau caj platform. */
'use strict';
const { vPrice } = require('./marketplace');
const UID = /^[A-Za-z0-9_-]{6,128}$/, SLUG = /^[a-z0-9-]{2,40}$/;

/* Titik tengah ANGGARAN (boleh dibetulkan Admin di settings/kawasan). r = jejari km. */
const DEFAULT_AREAS = {
  'kota-bharu': { n: 'Kota Bharu', lat: 6.1254, lng: 102.2386, r: 3, alias: ['kota bharu', 'kota baru', 'bandar kb'] },
  'wakaf-bharu': { n: 'Wakaf Bharu', lat: 6.1175, lng: 102.1950, r: 3, alias: ['wakaf bharu', 'wakaf baru'] },
  'kubang-kerian': { n: 'Kubang Kerian', lat: 6.0990, lng: 102.2800, r: 3, alias: ['kubang kerian', 'husm'] },
  'kemumin': { n: 'Kemumin', lat: 6.1480, lng: 102.2700, r: 2, alias: ['kemumin'] },
  'pengkalan-chepa': { n: 'Pengkalan Chepa', lat: 6.1640, lng: 102.2930, r: 3, alias: ['pengkalan chepa', 'pengkalan cepa'] },
  'tunjong': { n: 'Tunjong', lat: 6.0560, lng: 102.2420, r: 3, alias: ['tunjong'] },
  'ketereh': { n: 'Ketereh', lat: 5.9560, lng: 102.2410, r: 4, alias: ['ketereh'] },
  'tumpat': { n: 'Tumpat', lat: 6.1980, lng: 102.1710, r: 4, alias: ['tumpat'] },
  'pasir-mas': { n: 'Pasir Mas', lat: 6.0490, lng: 102.1400, r: 4, alias: ['pasir mas'] },
  'bachok': { n: 'Bachok', lat: 6.0670, lng: 102.3960, r: 4, alias: ['bachok'] },
};

const slugify = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, ' ').replace(/[\s_]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const km = (a, b, c, d) => { const R = 6371, t = Math.PI / 180, x = Math.sin((c - a) * t / 2) ** 2 + Math.cos(a * t) * Math.cos(c * t) * Math.sin((d - b) * t / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };

/* Kawasan bagi satu kedai (null jika tiada padanan). Alamat dahulu; kemudian kawasan terdekat dalam jejarinya. */
function areaOf(s, areas) {
  const addr = ' ' + String(s.addr || '').toLowerCase().replace(/\s+/g, ' ') + ' ';
  // nama paling panjang dahulu supaya "kota bharu" tidak mengatasi padanan lebih khusus
  const byName = Object.entries(areas).flatMap(([k, a]) => [a.n].concat(a.alias || []).map((x) => [k, String(x).toLowerCase()])).sort((p, q) => q[1].length - p[1].length);
  for (const [k, x] of byName) if (x && addr.includes(x)) return k;
  const la = +s.lat, ln = +s.lng; if (!isFinite(la) || !isFinite(ln) || (!la && !ln)) return null;
  let best = null, bd = Infinity;
  for (const [k, a] of Object.entries(areas)) { const d = km(la, ln, +a.lat, +a.lng); if (d <= (+a.r || 3) && d < bd) { bd = d; best = k; } }
  return best;
}

module.exports = (db, opts) => {
  opts = opts || {};
  const landing = opts.landing || 'https://riderkb-fe7e1.web.app/';
  const api = {}, NK = require('./namakedai')(db);
  /* 🌙 Suis 'buka' ialah milik kedai; penghantaran Rider ikut Waktu Operasi. Di luar waktu → beritahu pelanggan dengan jujur. */
  const rehat = async () => { try { const o = opts.operasi && await opts.operasi(); return o && o.on && !o.buka ? String(o.label || '') : ''; } catch (_) { return ''; } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  const rm = (n) => 'RM' + (Math.round(Number(n) * 100) / 100).toFixed(2);
  const base = (m) => ((m.pp != null && +m.pp < +m.p) ? +m.pp : +m.p);
  const httpsImg = (u) => (/^https:\/\/[^\s"'<>]{8,400}$/.test(String(u || '')) ? String(u) : '');
  const KEDAI = String(process.env.KEDAI_URL || 'https://kedai.myriderku.com').replace(/\/$/, '');
  const origin = (req) => {
    const h = String((req.headers && (req.headers['x-forwarded-host'] || req.headers.host)) || '').split(',')[0].trim();
    if (/\.vercel\.app$/i.test(h)) return KEDAI;   // satu alamat rasmi di Google & pautan kongsi
    return /^[A-Za-z0-9.-]+(:\d+)?$/.test(h) ? ((/^(localhost|127\.)/.test(h) ? 'http://' : 'https://') + h) : landing.replace(/\/$/, '');
  };

  async function areas() {
    const o = (await db.ref('settings/kawasan').once('value')).val() || {};
    const out = Object.assign({}, DEFAULT_AREAS);
    for (const [k, a] of Object.entries(o)) {
      if (!SLUG.test(k)) continue;
      if (a === null || a === false || (a && a.off)) { delete out[k]; continue; }
      if (a && a.n && isFinite(+a.lat) && isFinite(+a.lng)) out[k] = { n: clean(a.n, 40), lat: +a.lat, lng: +a.lng, r: Math.min(15, Math.max(0.5, +a.r || 3)), alias: Array.isArray(a.alias) ? a.alias.slice(0, 8).map((x) => clean(x, 40)) : [] };
    }
    return out;
  }
  /* Semua kedai aktif dikumpul ikut kawasan. */
  async function index() {
    const [all, arch, A] = await Promise.all([db.ref('vshops').once('value').then((x) => x.val() || {}), db.ref('settings/vendorArchive').once('value').then((x) => x.val() || {}), areas()]);
    const by = {};
    for (const [k, s] of Object.entries(all)) {
      if (!UID.test(k) || !s || !s.name || s.suspended === true || arch[k]) continue;
      const a = areaOf(s, A); if (!a) continue;
      (by[a] = by[a] || []).push([k, s]);
    }
    for (const a of Object.keys(by)) by[a].sort((p, q) => (q[1].open ? 1 : 0) - (p[1].open ? 1 : 0) || (+((q[1].rating || {}).count) || 0) - (+((p[1].rating || {}).count) || 0) || String(p[1].name).localeCompare(String(q[1].name)));
    return { A, by };
  }
  api.index = index; api.areaOf = areaOf; api.areas = areas;

  const page = (o) => '<!doctype html><html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<title>' + esc(o.title) + '</title><meta name="description" content="' + esc(o.desc) + '"><link rel="canonical" href="' + esc(o.canon) + '">'
    + '<meta property="og:type" content="website"><meta property="og:site_name" content="MYRIDERKU"><meta property="og:title" content="' + esc(o.title) + '"><meta property="og:description" content="' + esc(o.desc) + '"><meta property="og:url" content="' + esc(o.canon) + '"><meta property="og:image" content="' + esc(landing + 'home-c.jpg') + '"><meta property="og:locale" content="ms_MY"><meta name="theme-color" content="#0D5A3B">'
    + o.ld.map((x) => '<script type="application/ld+json">' + JSON.stringify(x).replace(/</g, '\\u003c') + '</script>').join('')
    + '<style>body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#F5FAF7;color:#0A3B2A}.hd{background:linear-gradient(135deg,#0D5A3B,#0A3B2A 60%,#0A3B2A);color:#fff;padding:18px 0 22px}.hd a{color:#fff;text-decoration:none}.br{font-size:12.5px;opacity:.85}.br a{text-decoration:underline}'
    + 'h1{font-size:24px;margin:12px 0 4px}.mt{opacity:.92;font-size:14px;line-height:1.5}.w{max-width:680px;margin:0 auto;padding:0 14px}.ch{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}.ch a{background:#fff;border:1px solid #CFE3D9;border-radius:999px;padding:7px 12px;font-size:13px;font-weight:700;color:#0A3B2A;text-decoration:none}.ch a.on{background:#0D5A3B;color:#fff;border-color:#0D5A3B}'
    + '.c{display:flex;gap:12px;background:#fff;border-radius:18px;padding:12px;margin:10px 0;box-shadow:0 4px 14px rgba(10,59,42,.06);text-decoration:none;color:inherit}.c img,.ph{width:76px;height:76px;border-radius:14px;object-fit:cover;flex:none;background:#E6F2EB;display:grid;place-items:center;font-size:30px}.c div{flex:1;min-width:0}.c b{font-size:16px;display:block}.c small{display:block;color:#5b6479;font-size:12.5px;margin-top:2px;line-height:1.45}.c i{font-style:normal;font-weight:800;color:#0D5A3B}'
    + '.ft{color:#5b6479;font-size:12.5px;text-align:center;line-height:1.6;padding:16px 0 40px}.ft a{color:#0D5A3B}.cta{display:block;text-align:center;background:linear-gradient(135deg,#14784F,#0D5A3B);color:#fff;font-weight:900;font-size:16px;padding:14px;border-radius:16px;text-decoration:none;margin:16px 0}</style></head><body>'
    + '<div class="hd"><div class="w"><a href="' + esc(landing) + '" style="font-weight:900;letter-spacing:.5px">MYRIDERKU</a><div class="br">' + o.crumbs + '</div><h1>' + esc(o.h1) + '</h1><div class="mt">' + o.sub + '</div></div></div>'
    + '<div class="w">' + o.body + '<p class="ft">Harga seperti dalam app MYRIDERKU. Caj penghantaran dikira ikut jarak semasa membuat pesanan.<br><a href="' + esc(landing + 'customer-shop.html') + '">Semua kedai</a> · <a href="' + esc(landing) + '">Tentang MYRIDERKU</a></p></div></body></html>';
  const nf = (res, landingUrl) => { res.set('Cache-Control', 'public, max-age=300'); return res.status(404).send('<!doctype html><html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Tiada kedai lagi · MYRIDERKU</title></head><body style="font-family:system-ui,sans-serif;text-align:center;padding:40px 16px"><h1>Belum ada kedai di sini</h1><p>Kedai di kawasan ini belum menyertai MYRIDERKU.</p><p><a href="' + esc(landingUrl + 'kedai-dicari.html') + '">Cadangkan kedai kegemaran anda</a></p></body></html>'); };

  api.areaPage = async (req, res) => {
    res.set('Content-Type', 'text/html; charset=utf-8');
    const O = origin(req);
    const a = String((req.query && req.query.a) || '').toLowerCase(), c = String((req.query && req.query.c) || '').toLowerCase();
    const { A, by } = await index(), rl = await rehat(), malam = rl ? ' · 🌙 Rider sedang berehat, penghantaran disambung ' + rl : '';
    if (!a) {   // senarai kawasan
      const L = Object.keys(by).filter((k) => A[k]).sort((p, q) => by[q].length - by[p].length);
      if (!L.length) return nf(res, landing);
      const body = L.map((k) => '<a class="c" href="' + esc(O + '/k/' + k) + '"><span class="ph">📍</span><div><b>' + esc(A[k].n) + '</b><small>' + by[k].length + ' kedai · ' + by[k].filter(([, s]) => s.open).length + ' dibuka sekarang</small></div></a>').join('');
      res.set('Cache-Control', 'public, max-age=300, s-maxage=900');
      return res.status(200).send(page({ title: 'Kedai & penghantaran ikut kawasan · MYRIDERKU', desc: 'Senarai kedai tempatan yang boleh ditempah dan dihantar oleh rider MYRIDERKU di ' + L.map((k) => A[k].n).join(', ') + '.', canon: O + '/k', h1: 'Kedai ikut kawasan', sub: 'Pilih kawasan anda — semua kedai di bawah boleh ditempah terus dari telefon.' + malam, crumbs: '', body,
        ld: [{ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: L.map((k, i) => ({ '@type': 'ListItem', position: i + 1, name: A[k].n, url: O + '/k/' + k })) }] }));
    }
    if (!SLUG.test(a) || !A[a] || !(by[a] || []).length) return nf(res, landing);
    let list = by[a];
    const cats = {}; list.forEach(([, s]) => { const n = clean(s.cat, 40); if (n) { const k = slugify(n); if (k) { cats[k] = cats[k] || { n, count: 0 }; cats[k].count++; } } });
    if (c) { if (!SLUG.test(c) || !cats[c]) return nf(res, landing); list = list.filter(([, s]) => slugify(clean(s.cat, 40)) === c); }
    list = list.slice(0, 60); await NK.semua(list);
    const menus = await Promise.all(list.map(([k]) => db.ref('vmenu/' + k).once('value').then((x) => x.val() || {})));
    const area = A[a].n, catN = c ? cats[c].n : '';
    const rows = list.map(([k, s], i) => {
      const I = Object.values(menus[i]).filter((m) => m && m.on !== false && m.n && +m.p > 0 && m.st !== 0).sort((p, q) => base(p) - base(q));
      const r = s.rating && +s.rating.count > 0 ? '★ ' + (+s.rating.avg).toFixed(1) + ' (' + (+s.rating.count) + ')' : '';
      const im = s.coverV ? O + '/api/req/shopCover?u=' + encodeURIComponent(k) + '&v=' + encodeURIComponent(String(s.coverV)) : httpsImg(s.thumb);
      return { k, s, I, html: '<a class="c" href="' + esc(O + NK.laluan(k, s)) + '">' + (im ? '<img src="' + esc(im) + '" alt="' + esc(clean(s.name, 60)) + '" loading="lazy" width="76" height="76">' : '<span class="ph">🏪</span>')
        + '<div><b>' + esc(clean(s.name, 80)) + '</b><small>' + [clean(s.cat, 40), r, s.open ? '🟢 Dibuka' : '⏸️ Tutup'].filter(Boolean).map(esc).join(' · ') + '</small>'
        + (I.length ? '<small>' + I.slice(0, 3).map((m) => esc(clean(m.n, 30)) + ' <i>' + esc(rm(vPrice(base(m)))) + '</i>').join(' · ') + '</small>' : '') + '</div></a>' };
    });
    const nOpen = list.filter(([, s]) => s.open).length;
    const h1 = (catN ? catN + ' di ' : 'Kedai & penghantaran di ') + area;
    const desc = clean(list.length + ' kedai ' + (catN ? catN.toLowerCase() + ' ' : '') + 'di ' + area + ' yang boleh ditempah dan dihantar oleh rider tempatan MYRIDERKU: ' + list.slice(0, 6).map(([, s]) => clean(s.name, 30)).join(', ') + '.', 300);
    const chips = Object.keys(cats).length > 1 ? '<div class="ch"><a href="' + esc(O + '/k/' + a) + '"' + (c ? '' : ' class="on"') + '>Semua</a>' + Object.entries(cats).sort((p, q) => q[1].count - p[1].count).map(([k, x]) => '<a href="' + esc(O + '/k/' + a + '/' + k) + '"' + (k === c ? ' class="on"' : '') + '>' + esc(x.n) + ' (' + x.count + ')</a>').join('') + '</div>' : '';
    const canon = O + '/k/' + a + (c ? '/' + c : '');
    const crumbs = [['/k', 'Kawasan'], ['/k/' + a, area]].concat(c ? [['/k/' + a + '/' + c, catN]] : []);
    res.set('Cache-Control', 'public, max-age=300, s-maxage=900');
    return res.status(200).send(page({ title: h1 + ' · MYRIDERKU', desc, canon, h1, sub: list.length + ' kedai · ' + nOpen + ' dibuka sekarang' + malam, body: chips + rows.map((x) => x.html).join('') + '<a class="cta" href="' + esc(landing + 'customer-shop.html') + '" rel="nofollow">🛵 Buka app & tempah</a>',
      crumbs: crumbs.map(([u, n], i) => i === crumbs.length - 1 ? esc(n) : '<a href="' + esc(O + u) + '">' + esc(n) + '</a>').join(' › '),
      ld: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: h1, itemListElement: rows.map((x, i) => ({ '@type': 'ListItem', position: i + 1, url: O + NK.laluan(x.k, x.s), name: clean(x.s.name, 80) })) },
        { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([u, n], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: O + u })) }] }));
  };

  /* URL kawasan & kawasan/kategori untuk sitemap (hanya yang ada kedai). */
  api.sitemapUrls = async (O) => {
    const { A, by } = await index(); const out = [];
    if (Object.keys(by).length) out.push(O + '/k');
    for (const [a, list] of Object.entries(by)) {
      if (!A[a]) continue; out.push(O + '/k/' + a);
      const cs = new Set(list.map(([, s]) => slugify(clean(s.cat, 40))).filter(Boolean));
      if (cs.size > 1) cs.forEach((c) => out.push(O + '/k/' + a + '/' + c));
    }
    return out;
  };
  return api;
};
module.exports.areaOf = areaOf;
module.exports.DEFAULT_AREAS = DEFAULT_AREAS;
module.exports.slugify = slugify;
