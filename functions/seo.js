/* MYRIDERKU — Enjin Pertumbuhan Auto (kos sifar).
   1) shopPage  : GET /s/<uidKedai>[?ref=KOD] — halaman kedai yang dirender di pelayan (boleh dicari Google & pratonton
                  pautan cantik di WhatsApp/Facebook/Telegram: og:title, og:image, JSON-LD). Butang Tempah → app sebenar.
   2) sitemap   : GET /sitemap.xml — senarai auto semua kedai aktif (kedai baharu = halaman baharu tanpa kerja manual).
   3) robotsTxt : GET /robots.txt
   4) tgAutoPost: kerja berjadual (harian) — siar kedai & menu BAHARU ke saluran Telegram rasmi MYRIDERKU melalui Bot API
                  rasmi. Fail-closed: tiada TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID → tiada apa-apa dihantar.
   Data awam sahaja (vshops, vmenu). Tiada kadar komisen, caj platform atau data peribadi dipaparkan.
   Harga yang dipaparkan = harga pelanggan sebenar dalam app (vPrice), sama seperti customer-shop.html. */
'use strict';
const { vPrice } = require('./marketplace');
const UID = /^[A-Za-z0-9_-]{6,128}$/, CODE_RE = /^[A-Z0-9]{4,20}$/;

module.exports = (db, opts) => {
  opts = opts || {};
  const landing = opts.landing || 'https://riderkb-fe7e1.web.app/';
  const fetchFn = opts.fetch || ((...a) => fetch(...a));
  const env = opts.env || process.env;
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
  const items = (menu) => Object.entries(menu || {}).filter(([, m]) => m && m.on !== false && m.n && +m.p > 0)
    .sort((a, b) => String(a[1].c || '~').localeCompare(String(b[1].c || '~')) || String(a[1].n).localeCompare(String(b[1].n)));
  const archived = async () => (await db.ref('settings/vendorArchive').once('value')).val() || {};
  const visible = (s, k, arch) => s && s.name && s.suspended !== true && !arch[k];
  const BOT_UA = /facebookexternalhit|facebookcatalog|Facebot|meta-externalagent|WhatsApp|TelegramBot|Twitterbot|Slackbot|Discordbot|LinkedInBot|Pinterest|SkypeUriPreview|Googlebot|bingbot|Applebot|redditbot|vkShare|Embedly|Iframely|preview/i;
  const shopLink = (k) => landing + 'customer-shop.html?kedai=' + encodeURIComponent(k);

  api.shopPage = async (req, res) => {
    const k0 = String((req.query && req.query.k) || ''), dn = await NK.cari(k0), k = dn || k0;   // nama kedai atau kod panjang
    const ref = String((req.query && req.query.ref) || '').toUpperCase();
    const O = origin(req);
    res.set('Content-Type', 'text/html; charset=utf-8');
    let s = null, menu = {};
    if (UID.test(k)) {
      const [sv, av, mv] = await Promise.all([db.ref('vshops/' + k).once('value'), db.ref('settings/vendorArchive/' + k).once('value'), db.ref('vmenu/' + k).once('value')]);
      s = visible(sv.val(), k, av.exists() ? { [k]: 1 } : {}) ? sv.val() : null; menu = mv.val() || {};
    }
    if (!s) {
      res.set('Cache-Control', 'public, max-age=300');
      return res.status(404).send('<!doctype html><html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Kedai tidak ditemui · MYRIDERKU</title></head><body style="font-family:system-ui,sans-serif;text-align:center;padding:40px 16px"><h1>Kedai tidak ditemui</h1><p>Kedai ini mungkin sudah ditutup.</p><p><a href="' + esc(landing + 'customer-shop.html') + '">Lihat kedai lain di MYRIDERKU</a></p></body></html>');
    }
    await NK.untuk(k, s);
    const malam = await rehat();
    const name = clean(s.name, 80), cat = clean(s.cat, 40), addr = clean(s.addr, 140), desc0 = clean(s.desc, 220);
    const I = items(menu), top = I.slice(0, 40);
    const rating = s.rating && +s.rating.count > 0 ? { avg: +s.rating.avg, count: +s.rating.count } : null;
    const desc = clean(desc0 || (name + (cat ? ' — ' + cat : '') + (addr ? ' di ' + addr : '') + '. Tempah terus dari telefon, dihantar oleh rider tempatan MYRIDERKU.' + (I.length ? ' Menu: ' + I.slice(0, 5).map(([, m]) => clean(m.n, 30)).join(', ') + '.' : '')), 300);
    const img = s.coverV ? O + '/api/req/shopCover?u=' + encodeURIComponent(k) + '&v=' + encodeURIComponent(String(s.coverV)) : (httpsImg(s.thumb) || landing + 'home-c.jpg');
    const canon = O + NK.laluan(k, s);
    const cta = CODE_RE.test(ref) ? O + '/r/' + ref + '?k=' + encodeURIComponent(k) : shopLink(k);
    /* 🔗 Pratonton Pautan Kedai: pautan kongsi = /s/<kedai>?go=1. Bot pratonton (Facebook, WhatsApp, Telegram, X…) baca og:* kedai ini;
       manusia terus ke kedai (klik ref masih dikira melalui /r/). Tanpa go=1 → laman SEO biasa. */
    const ua = String((req.headers && req.headers['user-agent']) || '');
    const terus = String((req.query && req.query.go) || '') === '1' || (!!dn && CODE_RE.test(ref));   // /nama-kedai?ref=KOD juga terus ke kedai
    if (terus && !BOT_UA.test(ua)) {
      res.set('Cache-Control', 'private, no-store');
      return res.redirect(302, CODE_RE.test(ref) ? cta : shopLink(k) + '&s=1');
    }
    const ld = { '@context': 'https://schema.org', '@type': /makan|minum/i.test(cat) ? 'Restaurant' : 'Store', name, url: canon, image: img, description: desc,
      ...(addr ? { address: { '@type': 'PostalAddress', streetAddress: addr, addressCountry: 'MY' } } : {}),
      ...(s.lat && s.lng && isFinite(+s.lat) && isFinite(+s.lng) ? { geo: { '@type': 'GeoCoordinates', latitude: +s.lat, longitude: +s.lng } } : {}),
      ...(rating ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: rating.avg, reviewCount: rating.count } } : {}),
      ...(top.length ? { hasMenu: { '@type': 'Menu', hasMenuItem: top.slice(0, 20).map(([, m]) => ({ '@type': 'MenuItem', name: clean(m.n, 80), offers: { '@type': 'Offer', price: vPrice(base(m)).toFixed(2), priceCurrency: 'MYR' } })) } } : {}) };
    const row = ([, m]) => { const im = httpsImg(Array.isArray(m.img) ? m.img[0] : (m.img && typeof m.img === 'object' ? Object.values(m.img)[0] : m.img)); const out = m.st === 0;
      return '<li' + (out ? ' class="out"' : '') + '>' + (im ? '<img src="' + esc(im) + '" alt="' + esc(clean(m.n, 60)) + '" loading="lazy" width="64" height="64">' : '<span class="ph">🛍️</span>')
        + '<div><b>' + esc(clean(m.n, 80)) + '</b>' + (m.d ? '<small>' + esc(clean(m.d, 120)) + '</small>' : '') + '</div><em>' + (out ? 'Habis' : esc(rm(vPrice(base(m))))) + '</em></li>'; };
    const html = '<!doctype html><html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
      + '<title>' + esc(name) + ' — tempah & hantar · MYRIDERKU</title><meta name="description" content="' + esc(desc) + '"><link rel="canonical" href="' + esc(canon) + '">'
      + '<meta property="og:type" content="website"><meta property="og:site_name" content="MYRIDERKU"><meta property="og:title" content="' + esc(name + ' · Tempah di MYRIDERKU') + '">'
      + '<meta property="og:description" content="' + esc(desc) + '"><meta property="og:url" content="' + esc(canon) + '"><meta property="og:image" content="' + esc(img) + '"><meta property="og:locale" content="ms_MY">'
      + '<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#0D5A3B">'
      + '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>'
      + '<style>body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#F5FAF7;color:#0A3B2A}.hd{background:linear-gradient(135deg,#0D5A3B,#0A3B2A 60%,#0A3B2A);color:#fff;padding:18px 16px 22px}.hd a{color:#fff;text-decoration:none;font-weight:900;letter-spacing:.5px}'
      + '.cv{display:block;width:100%;max-height:260px;object-fit:cover;border-radius:18px;margin-top:14px}h1{font-size:24px;margin:14px 0 4px}.mt{opacity:.9;font-size:14px;line-height:1.5}.w{max-width:640px;margin:0 auto;padding:0 14px 110px}'
      + 'ul{list-style:none;margin:14px 0;padding:0;background:#fff;border-radius:18px;box-shadow:0 4px 14px rgba(10,59,42,.06)}li{display:flex;gap:12px;align-items:center;padding:12px 14px;border-bottom:1px solid #E1EDE6}li:last-child{border:0}li.out{opacity:.5}'
      + 'li img,.ph{width:64px;height:64px;border-radius:12px;object-fit:cover;flex:none;background:#E6F2EB;display:grid;place-items:center;font-size:26px}li div{flex:1;min-width:0}li b{display:block;font-size:15px}li small{display:block;color:#5b6479;font-size:12.5px;margin-top:2px}li em{font-style:normal;font-weight:900;color:#0D5A3B;white-space:nowrap}'
      + '.cta{position:fixed;left:0;right:0;bottom:0;padding:12px 14px calc(12px + env(safe-area-inset-bottom));background:rgba(245,250,247,.96);box-shadow:0 -6px 18px rgba(10,59,42,.08)}.cta a{display:block;max-width:612px;margin:0 auto;text-align:center;background:linear-gradient(135deg,#14784F,#0D5A3B);color:#fff;font-weight:900;font-size:17px;padding:15px;border-radius:16px;text-decoration:none}'
      + '.ft{color:#5b6479;font-size:12.5px;text-align:center;line-height:1.6}.ft a{color:#0D5A3B}</style></head><body>'
      + '<div class="hd"><div class="w" style="padding-bottom:0"><a href="' + esc(landing) + '">MYRIDERKU</a>'
      + (s.coverV || httpsImg(s.thumb) ? '<img class="cv" src="' + esc(img) + '" alt="' + esc(name) + '">' : '')
      + '<h1>' + esc(name) + '</h1><div class="mt">' + [cat, addr].filter(Boolean).map(esc).join(' · ') + (rating ? '<br>★ ' + esc(rating.avg) + ' (' + esc(rating.count) + ' penilaian)' : '') + (s.open ? '<br>🟢 Dibuka sekarang' : '<br>⏸️ Tutup buat masa ini') + (malam ? '<br>🌙 Rider sedang berehat. Penghantaran disambung ' + esc(malam) + ' 🤍' : '') + '</div>'
      + (desc0 ? '<p class="mt">' + esc(desc0) + '</p>' : '') + '</div></div>'
      + '<div class="w">' + (top.length ? '<ul>' + top.map(row).join('') + '</ul>' + (I.length > top.length ? '<p class="ft">+' + (I.length - top.length) + ' lagi dalam app</p>' : '') : '<p class="ft" style="margin-top:20px">Menu akan dikemas kini tidak lama lagi.</p>')
      + '<p class="ft">Harga seperti dalam app MYRIDERKU. Caj penghantaran dikira ikut jarak semasa membuat pesanan.<br><a href="' + esc(landing + 'customer-shop.html') + '">Lihat kedai lain</a> · <a href="' + esc(landing) + '">Tentang MYRIDERKU</a></p></div>'
      + '<div class="cta"><a href="' + esc(cta) + '" rel="nofollow">🛵 Tempah sekarang di MYRIDERKU</a></div></body></html>';
    res.set('Cache-Control', terus ? 'private, no-store' : 'public, max-age=300, s-maxage=900');   // pautan kongsi: jangan simpan salinan bot untuk manusia
    return res.status(200).send(html);
  };

  api.sitemap = async (req, res) => {
    const O = origin(req);
    const [all, arch] = await Promise.all([db.ref('vshops').once('value').then((x) => x.val() || {}), archived()]);
    const urls = ['<url><loc>' + esc(landing) + '</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>'];
    const hidup = Object.keys(all).filter((k) => UID.test(k) && visible(all[k], k, arch)).sort().slice(0, 45000); await NK.semua(hidup.map((k) => [k, all[k]]));
    hidup.forEach((k) => urls.push('<url><loc>' + esc(O + NK.laluan(k, all[k])) + '</loc><changefreq>daily</changefreq><priority>0.8</priority></url>'));
    if (opts.kawasan) { try { (await opts.kawasan.sitemapUrls(O)).forEach((u) => urls.push('<url><loc>' + esc(u) + '</loc><changefreq>daily</changefreq><priority>0.9</priority></url>')); } catch (e) { console.error('sitemap kawasan', e); } }
    res.set('Content-Type', 'application/xml; charset=utf-8'); res.set('Cache-Control', 'public, max-age=3600, s-maxage=21600');
    return res.status(200).send('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.join('') + '</urlset>');
  };

  api.robotsTxt = async (req, res) => {
    res.set('Content-Type', 'text/plain; charset=utf-8'); res.set('Cache-Control', 'public, max-age=86400');
    return res.status(200).send('User-agent: *\nAllow: /s/\nAllow: /k\nDisallow: /api/\nDisallow: /r/\nSitemap: ' + origin(req) + '/sitemap.xml\n');
  };

  /** Siaran auto ke saluran Telegram rasmi: kedai & menu baharu sejak siaran lepas (maks 10 mesej/larian). */
  api.tgAutoPost = async () => {
    const token = String(env.TELEGRAM_BOT_TOKEN || ''), chat = String(env.TELEGRAM_CHAT_ID || '');
    const pub = String(env.PUBLIC_API_URL || (env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + env.VERCEL_PROJECT_PRODUCTION_URL : '')).replace(/\/$/, '');   // Vercel menetapkan VERCEL_PROJECT_PRODUCTION_URL secara automatik
    if (!/^\d{5,}:[A-Za-z0-9_-]{20,}$/.test(token) || !/^(@[A-Za-z0-9_]{5,}|-?\d{5,})$/.test(chat)) return { ok: true, skipped: 'tidak dikonfigurasi' };
    const curRef = db.ref('growth/telegram');
    const cur = (await curRef.once('value')).val() || {};
    const [all, arch, menus] = await Promise.all([db.ref('vshops').once('value').then((x) => x.val() || {}), archived(), db.ref('vmenu').once('value').then((x) => x.val() || {})]);
    const seenShops = cur.shops || {}, seenItems = cur.items || {};
    const msgs = [];
    for (const k of Object.keys(all).sort()) {
      const s = all[k]; if (!UID.test(k) || !visible(s, k, arch)) continue;
      const link = pub ? pub + NK.laluan(k, s) : shopLink(k);
      const I = items(menus[k]).filter(([, m]) => m.st !== 0);
      const fresh = I.filter(([id]) => !seenItems[k + '_' + id]);
      if (!seenShops[k]) {
        if (I.length) msgs.push({ k, ids: I.map(([id]) => id), text: '🆕 <b>Kedai baharu di MYRIDERKU</b>\n\n🏪 <b>' + esc(clean(s.name, 80)) + '</b>' + (s.addr ? '\n📍 ' + esc(clean(s.addr, 100)) : '') + '\n\n' + I.slice(0, 5).map(([, m]) => '• ' + esc(clean(m.n, 60)) + ' — ' + rm(vPrice(base(m)))).join('\n') + '\n\n🛵 Tempah: ' + esc(link) + '\n#MYRIDERKU #KedaiTempatan' });
      } else if (fresh.length) {
        msgs.push({ k, ids: fresh.map(([id]) => id), text: '🍽️ <b>Menu baharu: ' + esc(clean(s.name, 80)) + '</b>\n\n' + fresh.slice(0, 5).map(([, m]) => '• ' + esc(clean(m.n, 60)) + ' — ' + rm(vPrice(base(m)))).join('\n') + '\n\n🛵 Tempah: ' + esc(link) + '\n#MYRIDERKU' });
      }
    }
    // Maks 10 siaran setiap larian (selebihnya larian seterusnya) — kedai sedia ada juga disiar secara beransur-ansur.
    let sent = 0, failed = 0; const up = { at: Date.now() };
    for (const m of msgs) {
      if (sent + failed >= 10) break;
      try {
        const r = await fetchFn('https://api.telegram.org/bot' + token + '/sendMessage', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text: m.text, parse_mode: 'HTML', disable_web_page_preview: false }) });
        if (!r.ok) { failed++; continue; }
        sent++;
      } catch (e) { failed++; continue; }
      // tanda sudah disiar — tiada siaran berulang
      up['shops/' + m.k] = 1; m.ids.forEach((id) => { up['items/' + m.k + '_' + id] = 1; });
    }
    await curRef.update(up);
    await db.ref('growth/telegramLog').push({ at: Date.now(), sent, failed, pending: Math.max(0, msgs.length - sent - failed) });
    return { ok: true, sent, failed, pending: Math.max(0, msgs.length - sent - failed) };
  };
  return api;
};
