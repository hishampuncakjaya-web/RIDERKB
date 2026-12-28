/* Penjana halaman carian (SEO) MYRIDERKU. Jalankan: node .github/seo/halaman.mjs
   Peraturan: fakta yang benar-benar berfungsi sahaja; tiada harga, kadar komisen, janji pendapatan atau dakwaan "nombor satu".
   Setiap halaman menjawab SATU niat carian yang berbeza (bukan salinan bertukar nama bandar: Google menganggapnya spam).
   Urutan: Hook → Problem → Agitate → Relatable → Solution → CTA. */
import fs from 'node:fs';
const D = 'https://myriderku.com/', e = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const UMUM = [['Adakah MYRIDERKU beroperasi di kawasan saya?', 'MYRIDERKU dibina untuk seluruh Malaysia, dan pejabat kami di Kota Bharu, Kelantan. Rider dan kedai bergantung pada siapa yang telah menyertai di kawasan anda. Buka app untuk melihat yang berdekatan.'],
  ['Pukul berapa MYRIDERKU beroperasi?', 'Setiap hari, 7 pagi hingga 7 malam.']];
const P = [
  { f: 'runner.html', l: 'ms', img: 'home-r.jpg', alt: 'Rider MYRIDERKU bersedia menghantar barang', nama: 'Runner & hantar barang', servis: 'Khidmat runner dan penghantaran barang',
    t: 'Runner & Hantar Barang: Kota Bharu, Seluruh Malaysia | MYRIDERKU',
    d: 'Perlukan runner untuk hantar barang atau dokumen? Tempah rider tempatan dalam app, lihat harga sebelum sahkan dan jejak perjalanannya. Kota Bharu dan seluruh Malaysia.',
    h: 'Barang perlu sampai hari ini, tetapi anda tak sempat keluar?',
    k: 'Dokumen tertinggal, barang perlu dihantar kepada ibu, atau pelanggan sedang menunggu parcel. Bila dicari runner dalam group, mesej lambat dibalas dan harga pun belum jelas. Masa berlalu, hati makin risau. Ramai antara kita pernah laluinya 🤍',
    sh: 'Tempah runner dalam tiga langkah', s: [['Pilih dua tempat', 'Tandakan tempat ambil dan tempat hantar pada peta. Pin boleh digerakkan sehingga tepat.'], ['Lihat harga dahulu', 'Jarak dan jumlah bayaran dipaparkan sebelum anda sahkan. Tiada kejutan selepas itu.'], ['Jejak sampai ke pintu', 'Rider yang telah disahkan identitinya mengambil barang anda, dan anda boleh mengikuti perjalanannya.']],
    bh: 'Apa yang boleh dihantar?', b: ['Dokumen, surat dan borang', 'Hadiah, kuih dan bekalan untuk keluarga', 'Barang jualan kepada pelanggan', 'Barang yang tertinggal di rumah atau pejabat'],
    cta: 'Tempah runner sekarang', u: 'customer.html',
    q: [['Bagaimana harga runner dikira?', 'Harga dikira mengikut jarak antara tempat ambil dan tempat hantar. Jumlahnya dipaparkan dalam app sebelum anda mengesahkan tempahan.'], ['Boleh bayar tunai?', 'Boleh. Anda boleh membayar tunai atau dalam talian, mengikut pilihan yang dipaparkan semasa membuat tempahan.'], ['Adakah barang saya selamat?', 'Setiap Rider melalui pengesahan identiti sebelum boleh menerima tugasan. Anda juga boleh menjejak perjalanan dan menghubungi Rider melalui app.']] },
  { f: 'hantar-makanan.html', l: 'ms', img: 'home-c.jpg', alt: 'Pelanggan memesan makanan dari kedai tempatan', nama: 'Penghantaran makanan', servis: 'Penghantaran makanan dari kedai tempatan',
    t: 'Penghantaran Makanan dari Kedai Tempatan | MYRIDERKU',
    d: 'Lapar tetapi tak sempat keluar? Pesan makanan dari kedai tempatan berdekatan, dihantar oleh rider tempatan. Pilih menu, bayar tunai atau online, dan jejak pesanan.',
    h: 'Teringin masakan kedai berdekatan, tetapi tak sempat keluar?',
    k: 'Kerja belum siap, anak pula sudah lapar. Akhirnya makan lewat, atau makan apa saja yang ada. Kedai kecil yang sedap di sebelah rumah pula tidak ditemui dalam app lain. Kita semua pernah begitu 🤍',
    sh: 'Pesan dari kedai jiran sendiri', s: [['Lihat kedai berdekatan', 'App menunjukkan kedai yang telah menyertai di kawasan anda, lengkap dengan menu dan waktu buka.'], ['Pilih dan bayar', 'Jumlah penuh dipaparkan sebelum anda menekan Pesan. Bayar tunai atau dalam talian.'], ['Ikuti pesanan anda', 'Tahu bila kedai menerima, bila makanan siap, dan di mana Rider berada.']],
    bh: 'Mengapa pesan dari kedai tempatan?', b: ['Masakan yang anda sudah kenal rasanya', 'Wang anda kembali kepada jiran sendiri', 'Rider menerima 100% tip anda', 'Bantuan dalam Bahasa Melayu melalui WhatsApp'],
    cta: 'Lihat kedai berdekatan', u: 'customer-shop.html',
    q: [['Perlu muat turun dari Play Store?', 'Tidak perlu. MYRIDERKU dibuka terus dalam Chrome dan boleh dipasang ke skrin utama telefon anda.'], ['Bagaimana jika kedai kegemaran saya belum ada?', 'Anda boleh menjemput kedai itu melalui app. Pendaftaran peniaga adalah percuma.'], ['Boleh bayar tunai?', 'Boleh. Tunai dibayar kepada Rider selepas pesanan sampai, mengikut jumlah dalam app.']] },
  { f: 'kerja-rider.html', l: 'ms', img: 'home-r.jpg', alt: 'Rider tempatan MYRIDERKU', nama: 'Kerja rider', servis: 'Peluang menjadi Rider tempatan',
    t: 'Kerja Rider: Daftar Percuma, Masa Sendiri | MYRIDERKU',
    d: 'Cari kerja rider dengan masa sendiri? Daftar sebagai Rider MYRIDERKU secara percuma. Lihat syarat, dokumen yang diperlukan dan langkah sehingga akaun diaktifkan.',
    h: 'Cari kerja rider yang ikut masa anda sendiri?',
    k: 'Kerja tetap mengikat masa, sedangkan anak perlu dijemput dan dapur perlu berasap. Ada pula iklan yang meminta yuran pendaftaran, dan kita jadi takut untuk mencuba. Ramai Rider bermula dengan rasa ragu yang sama 🤍',
    sh: 'Empat langkah menjadi Rider', s: [['Daftar percuma', 'Buka app Rider dan isi nama, telefon serta kenderaan. Tiada yuran pendaftaran dan tiada deposit.'], ['Sahkan identiti', 'Muat naik MyKad, lesen memandu dan gambar kenderaan di dalam app sahaja.'], ['Lalui Akademi Rider', 'Baca taklimat keselamatan dan layanan, kemudian jawab soalan mudah tentang situasi sebenar.'], ['Tekan Online', 'Selepas diluluskan, anda memilih sendiri bila mahu bekerja dan melihat tawaran berdekatan.']],
    bh: 'Apa yang anda dapat', b: ['Bebas memilih masa Online antara 7 pagi hingga 7 malam', '100% tip pelanggan menjadi milik anda', 'Upah setiap tugasan dipaparkan sebelum anda terima', 'Butang SOS untuk kecemasan'],
    cta: 'Daftar jadi Rider', u: 'rider.html',
    q: [['Apakah syarat menjadi Rider MYRIDERKU?', 'Berumur 18 tahun ke atas, mempunyai MyKad, lesen memandu yang sah dan kenderaan sendiri. Semua dokumen disemak oleh Pasukan Pengesahan.'], ['Ada yuran pendaftaran?', 'Tiada. Jika sesiapa meminta deposit atau yuran atas nama MYRIDERKU, itu bukan daripada kami.'], ['Berapa pendapatan Rider?', 'Pendapatan bergantung pada jumlah tugasan di kawasan anda dan masa anda Online, jadi kami tidak menjanjikan angka tertentu. Upah dipaparkan bagi setiap tawaran.']] },
  { f: 'jual-online.html', l: 'ms', img: 'home-v.jpg', alt: 'Peniaga tempatan di kedainya', nama: 'Daftar kedai', servis: 'Kedai online untuk peniaga tempatan',
    t: 'Daftar Kedai Online Percuma untuk Peniaga | MYRIDERKU',
    d: 'Jual makanan atau barang secara online tanpa bina laman sendiri. Daftar kedai percuma, terima pesanan dalam telefon dan rider tempatan menghantar kepada pelanggan.',
    h: 'Masakan anda sedap, tetapi hanya orang yang lalu di depan kedai tahu?',
    k: 'Pesanan WhatsApp bercampur dengan mesej keluarga, dan tiada siapa boleh menghantar. Pelanggan yang jauh pula tidak tahu kedai anda wujud. Setiap hari hujan, meja kosong. Ramai peniaga kecil melalui perkara yang sama 🤍',
    sh: 'Kedai anda dalam telefon pelanggan', s: [['Daftar percuma', 'Isi nama kedai, lokasi dan waktu buka. Pasukan kami menyemak sebelum kedai dipaparkan.'], ['Letak menu', 'Muat naik gambar, tetapkan harga anda sendiri dan tandakan apa yang masih ada.'], ['Terima pesanan', 'Telefon berbunyi, anda sahkan, kemudian Rider mengambil dan menghantar.']],
    bh: 'Siapa yang boleh menyertai?', b: ['Warung, gerai dan dapur rumah', 'Kedai runcit dan hasil tani', 'Kuih, kek dan tempahan majlis', 'Fesyen, hadiah dan servis setempat'],
    cta: 'Buka kedai percuma', u: 'vendor.html',
    q: [['Perlukah saya ada rider sendiri?', 'Tidak perlu. Rider tempatan yang telah disahkan mengambil pesanan di kedai anda.'], ['Siapa yang menetapkan harga?', 'Anda sendiri. Kedai menerima harga yang ditetapkannya.'], ['Adakah hanya untuk makanan?', 'Tidak. Runcit, fesyen, hadiah, pertanian, servis dan banyak lagi boleh menyertai.']] },
  { f: 'delivery-malaysia.html', l: 'en', img: 'home-c.jpg', alt: 'Customer ordering from a local shop on MYRIDERKU', nama: 'Local delivery in Malaysia', servis: 'Local delivery and runner service',
    t: 'Local Delivery & Runner App in Malaysia | MYRIDERKU',
    d: 'Need something delivered in Malaysia? Order from neighbourhood shops or book a local runner in your browser. See the price before you confirm and track your rider.',
    h: 'New in town, and everything you need is across it?',
    k: 'You want to eat like a local, but the best small shops are not on the big apps. Asking around takes time, and prices are unclear until the end. The day slips by, and you settle for less. Many of us have been there 🤍',
    sh: 'How MYRIDERKU helps', s: [['Open it in your browser', 'No app store needed. Allow location, or choose your place on the map.'], ['Pick a shop or book a runner', 'Order food and goods from nearby shops, or send documents and parcels across town.'], ['See the total, then track', 'The full amount appears before you confirm. Follow your verified local rider to the door.']],
    bh: 'Good to know', b: ['Available in Malay and English', 'Pay by cash or online', 'Riders keep 100% of your tip', 'Open daily, 7 am to 7 pm Malaysia time'],
    cta: 'Find shops near me', u: 'customer-shop.html?lang=en',
    q: [['Where does MYRIDERKU operate?', 'MYRIDERKU is built for all of Malaysia, and our office is in Kota Bharu, Kelantan. Shops and riders depend on who has joined in each area, so open the app to see what is near you.'], ['Do I need to download an app?', 'No. It runs in Chrome, and you can add it to your home screen.'], ['Can I order for family in Malaysia while I am overseas?', 'You can browse shops from anywhere. Delivery is within Malaysia, and the shop must be in the recipient’s area.']] }
];
const CSS = `*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:#fff;color:#1D1517;font:16.5px/1.65 Inter,system-ui,-apple-system,"Segoe UI",sans-serif;padding-bottom:84px}a{color:#B40F22}
.w{max-width:1040px;margin:0 auto;padding:0 20px}.top{display:flex;align-items:center;justify-content:space-between;min-height:62px}.top b a{font-size:20px;font-weight:900;color:#1D1517;text-decoration:none}.top b i{font-style:normal;color:#D3122A}.top>a{display:inline-flex;align-items:center;min-height:44px;font-weight:700;text-decoration:none}
.hero{background:#FFF4EF}.hero .w{display:grid;gap:20px;padding-top:20px;padding-bottom:28px}.hero img{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;object-position:50% 20%;border-radius:22px}
.cr{font-size:13.5px;color:#6B5558;margin:0 0 8px}.cr a{color:inherit}h1{font-size:clamp(28px,7.6vw,46px);line-height:1.14;letter-spacing:-.02em;margin:0 0 14px;font-weight:900;text-wrap:balance}.kis{margin:0 0 20px;color:#4B3A3D;max-width:60ch}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:52px;padding:0 24px;border-radius:14px;background:#D3122A;color:#fff;font-weight:800;text-decoration:none}.btn:focus-visible,a:focus-visible,summary:focus-visible{outline:3px solid #1D1517;outline-offset:3px}
section{padding:34px 0}section.w{padding:34px 20px}.hero .btn{display:none}h2{font-size:clamp(22px,5.6vw,30px);line-height:1.22;letter-spacing:-.01em;margin:0 0 18px;font-weight:850;text-wrap:balance}
ol{list-style:none;margin:0;padding:0;counter-reset:n;display:grid;gap:20px}ol li{counter-increment:n;display:grid;grid-template-columns:42px 1fr;gap:14px}ol li:before{content:counter(n);width:42px;height:42px;border-radius:50%;background:#FFE7DE;color:#9C0E1E;font-weight:900;display:grid;place-items:center}ol b{display:block;font-size:17.5px}ol span{color:#4B3A3D}
.tone{background:#FBF7F4}.tone ul{margin:0;padding:0;list-style:none;display:grid;gap:12px}.tone li{padding-left:32px;position:relative}.tone li:before{content:"✓";position:absolute;left:4px;color:#067647;font-weight:900}
details{border-bottom:1px solid #EADFDC}summary{list-style:none;cursor:pointer;min-height:58px;padding:12px 0;line-height:1.4;display:flex;align-items:center;justify-content:space-between;gap:12px;font-weight:750}summary::-webkit-details-marker{display:none}summary:after{content:"+";font-size:24px;color:#B40F22}details[open] summary:after{content:"–"}details p{margin:0 0 18px;color:#4B3A3D}
.lagi{display:flex;flex-wrap:wrap;gap:10px}.lagi a{display:inline-flex;align-items:center;min-height:46px;padding:0 16px;border:1.5px solid #E3D3CF;border-radius:999px;text-decoration:none;color:#1D1517;font-weight:700}
footer{border-top:1px solid #EADFDC;padding:22px 0;font-size:14px;color:#6B5558}footer p{margin:0 0 6px}.bar{position:fixed;left:0;right:0;bottom:0;background:#fff;border-top:1px solid #EADFDC;padding:10px 16px calc(10px + env(safe-area-inset-bottom))}.bar .btn{width:100%}
@media(min-width:780px){body{padding-bottom:0}.bar{display:none}.hero .w{grid-template-columns:1.1fr .9fr;align-items:center;padding-top:40px;padding-bottom:48px}.hero img{order:2}ol{grid-template-columns:repeat(2,1fr);gap:26px 34px}.tone ul{grid-template-columns:1fr 1fr}section{padding:52px 0}section.w{padding:52px 20px}.hero .btn{display:inline-flex}.t3{grid-template-columns:repeat(3,1fr)}}`;
for (const p of P) {
  const en = p.l === 'en', q = en ? p.q : [...p.q, ...UMUM], url = D + p.f, lain = P.filter((x) => x !== p);
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', '@id': url, url, name: p.t, description: p.d, inLanguage: p.l, isPartOf: { '@type': 'WebSite', name: 'MYRIDERKU', url: D } },
    { '@type': 'Service', name: p.servis, serviceType: p.servis, url, areaServed: { '@type': 'Country', name: 'Malaysia' }, provider: { '@type': 'LocalBusiness', name: 'MYRIDERKU', url: D, telephone: '+601139900099', image: D + 'icon-512.png', address: { '@type': 'PostalAddress', streetAddress: 'Medan Usahawan Stadium Mohammd', addressLocality: 'Kota Bharu', postalCode: '15200', addressRegion: 'Kelantan', addressCountry: 'MY' } } },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'MYRIDERKU', item: D }, { '@type': 'ListItem', position: 2, name: p.nama, item: url }] },
    { '@type': 'FAQPage', mainEntity: q.map(([n, a]) => ({ '@type': 'Question', name: n, acceptedAnswer: { '@type': 'Answer', text: a } })) }] };
  fs.writeFileSync(p.f, `<!doctype html><html lang="${p.l}"><head><meta charset="utf-8"><script src="mrk-ref.js?v=6"></script><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${e(p.t)}</title><meta name="description" content="${e(p.d)}"><link rel="canonical" href="${url}">${url.endsWith('/delivery-malaysia.html') ? `<link rel="alternate" hreflang="ms" href="https://myriderku.com/"><link rel="alternate" hreflang="en" href="${url}"><link rel="alternate" hreflang="x-default" href="https://myriderku.com/">` : ''}
<meta property="og:type" content="website"><meta property="og:site_name" content="MYRIDERKU"><meta property="og:title" content="${e(p.t)}"><meta property="og:description" content="${e(p.d)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${D}og-kongsi.jpg"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#FFF4EF"><link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png"><link rel="preload" as="image" href="${p.img}">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
<link rel="stylesheet" href="mrk-fon.css?v=1"><style>${CSS}</style><script src="mrk-kongsi.js?v=1" defer></script></head><body>
<header class="w top"><b><a href="./">MY<i>RIDER</i>KU</a></b><a href="${p.u}">${en ? 'Open app' : 'Buka app'}</a></header>
<main><div class="hero"><div class="w"><img src="${p.img}" alt="${e(p.alt)}" width="${{ 'home-r.jpg': 660, 'home-c.jpg': 580, 'home-v.jpg': 600 }[p.img]}" height="492" fetchpriority="high"><div><p class="cr"><a href="./">MYRIDERKU</a> › ${e(p.nama)}</p><h1>${e(p.h)}</h1><p class="kis">${e(p.k)}</p><a class="btn" href="${p.u}">${e(p.cta)}</a></div></div></div>
<section class="w"><h2>${e(p.sh)}</h2><ol${p.s.length === 3 ? ' class="t3"' : ''}>${p.s.map(([a, b]) => `<li><div><b>${e(a)}</b><span>${e(b)}</span></div></li>`).join('')}</ol></section>
<section class="tone"><div class="w"><h2>${e(p.bh)}</h2><ul>${p.b.map((x) => `<li>${e(x)}</li>`).join('')}</ul></div></section>
<section class="w"><h2>${en ? 'Questions people ask' : 'Soalan yang sering ditanya'}</h2>${q.map(([n, a]) => `<details><summary>${e(n)}</summary><p>${e(a)}</p></details>`).join('')}</section>
<section class="w" style="padding-top:0"><h2>${en ? 'More from MYRIDERKU' : 'Lagi yang boleh membantu'}</h2><div class="lagi">${lain.map((x) => `<a href="${x.f}"${x.l !== p.l ? ` hreflang="${x.l}"` : ''}>${e(x.nama)}</a>`).join('')}<a href="selamat.html">${en ? 'About & safety' : 'Tentang & keselamatan'}</a></div></section></main>
<footer><div class="w"><p>${en ? 'Questions?' : 'Ada soalan?'} <a href="https://wa.me/601139900099">WhatsApp 011-3990 0099</a> · <a href="mailto:ohmyriderku@gmail.com">ohmyriderku@gmail.com</a></p><p>© MYRIDERKU · Medan Usahawan Stadium Mohammd, 15200 Kota Bharu, Kelantan · <a href="privasi.html">${en ? 'Privacy' : 'Privasi'}</a></p></div></footer>
<div class="bar"><a class="btn" href="${p.u}">${e(p.cta)}</a></div></body></html>
`);
  console.log(p.f, p.t.length, p.d.length);
}
