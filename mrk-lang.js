/* MYRIDERKU — 🌐 Laman utama dwibahasa (Bahasa Melayu / English).
   BM ialah bahasa asal dalam HTML; English digunakan bila: ?lang=en, pilihan tersimpan, atau pelawat luar Malaysia
   (zon waktu bukan Malaysia DAN bahasa pelayar bukan Melayu). Tukar bahasa = muat semula dengan ?lang=.
   PERATURAN: teks baharu di index.html MESTI ditambah ke EN di bawah (diperiksa oleh functions/tests/lang-landing.test.js). */
(function (g) {
  'use strict';
  var EN = {
    'Utama': 'Home', 'Tentang Kami': 'About Us', 'Perkhidmatan': 'Services', 'Perniagaan': 'Business', 'Rider': 'Rider', 'Bantuan': 'Help',
    'Masuk / Daftar': 'Sign in / Join', 'Platform tempatan untuk seluruh Malaysia': 'The local platform for all of Malaysia',
    'Lihat Kedai Berdekatan': 'See Nearby Shops', '📲 Pasang app MYRIDERKU (percuma, tanpa Play Store)': '📲 Install the MYRIDERKU app (free, no Play Store)', 'Kongsi': 'Share',
    'Tempah terus melalui WhatsApp': 'Book directly via WhatsApp', 'Kongsi lokasi ambil & hantar, kami uruskan selebihnya.': 'Share your pickup & drop-off locations, we handle the rest.',
    'Lihat kedai tanpa perlu daftar. Akaun hanya diperlukan semasa membuat pesanan.': 'Browse shops without signing up. An account is only needed when you order.',
    'Pilihan': 'Options', 'Pilih pintu anda': 'Choose your door', 'Saya nak pesan': 'I want to order', 'Beli dari kedai berdekatan & jejak rider': 'Buy from nearby shops & track your rider',
    'Saya ada kedai': 'I have a shop', 'Kedai online anda sendiri': 'Your own online shop', 'Saya nak jadi rider': 'I want to be a rider', 'Pendapatan ikut masa anda': 'Earn on your own schedule',
    'Kenapa orang pilih MYRIDERKU?': 'Why people choose MYRIDERKU',
    'Penat keluar beli sendiri. Kedai sedap tapi tiada siapa tahu. Rider menunggu job yang tak menentu. Kita semua pernah lalui. MYRIDERKU menyatukan pelanggan, peniaga dan rider tempatan dalam satu platform — semua pihak untung.': 'Tired of going out to buy things yourself. Great shops nobody knows about. Riders waiting for jobs that never come. We have all been there. MYRIDERKU brings customers, local businesses and local riders together on one platform — everyone wins.',
    'Untuk Pelanggan': 'For Customers', 'Kedai tempatan berdekatan dalam satu app': 'Nearby local shops in one app', 'Jejak rider anda secara langsung di peta': 'Track your rider live on the map',
    'Bayar online atau tunai': 'Pay online or cash', 'Lihat kedai →': 'See shops →', 'Untuk Peniaga': 'For Businesses', 'Kedai online anda sendiri, siap dengan menu': 'Your own online shop, complete with a menu',
    'Pautan & kod QR promosi untuk dikongsi': 'Promo links & QR codes to share', 'Rider tempatan menghantar pesanan anda': 'Local riders deliver your orders', 'Buka kedai →': 'Open a shop →',
    'Untuk Rider': 'For Riders', 'Penat keluar beli sendiri?': 'Tired of going out to buy it yourself?', 'Kedai sedap tapi tiada siapa tahu?': 'Great shop, but nobody knows about it?', 'Job tak menentu setiap hari?': 'Jobs unpredictable every day?', 'Pilih masa kerja anda sendiri': 'Choose your own working hours', 'Semua tip pelanggan milik anda': 'All customer tips are yours',
    'Pendapatan terus ke Wallet dalam app': 'Earnings go straight to your in-app Wallet', 'Jadi rider →': 'Become a rider →',
    'Pelbagai Kategori Perniagaan': 'Many Business Categories', 'Bukan sekadar makanan. Pelbagai jenis perniagaan boleh menyertai MYRIDERKU.': 'Not just food. All kinds of businesses can join MYRIDERKU.',
    'Lihat Semua Kedai →': 'See All Shops →', 'Makanan & Minuman': 'Food & Drinks', 'Runcit & Mini Mart': 'Grocery & Mini Mart', 'Kecantikan & Penjagaan Diri': 'Beauty & Personal Care',
    'Fesyen & Pakaian': 'Fashion & Clothing', 'Elektronik & Telefon': 'Electronics & Phones', 'Pertanian & Hasil Kampung': 'Farm & Village Produce', 'Servis & Pembaikan': 'Services & Repairs',
    'Kesihatan & Farmasi': 'Health & Pharmacy', 'Automotif & Alat Ganti': 'Automotive & Parts', 'Hadiah & Bunga': 'Gifts & Flowers', 'Hardware & Perkakasan': 'Hardware & Tools',
    'Dobi & Cucian': 'Laundry & Cleaning', 'Lain-lain': 'Others',
    'Bagaimana MYRIDERKU Berfungsi?': 'How MYRIDERKU Works', 'Tiga langkah mudah.': 'Three simple steps.', 'Pilih': 'Choose',
    'Cari produk atau perkhidmatan yang anda perlukan, atau tempah rider untuk hantar barang.': 'Find the products or services you need, or book a rider to deliver items.',
    'Pesan': 'Order', 'Buat pesanan dengan mudah dalam aplikasi.': 'Place your order easily in the app.', 'Dapatkan': 'Receive',
    'Pesanan dihantar oleh rider berdekatan ke lokasi anda. Jejak rider secara langsung.': 'A nearby rider delivers to your location. Track the rider live.',
    'Kelebihan Menggunakan MYRIDERKU': 'Why Use MYRIDERKU', 'Menyokong pelbagai jenis perniagaan tempatan.': 'Supports all kinds of local businesses.',
    'Mudah digunakan oleh semua.': 'Easy for everyone to use.', 'Peluang pendapatan untuk rider.': 'Earning opportunities for riders.',
    'Urusan pesanan, pembayaran dan penghantaran dalam satu platform.': 'Orders, payments and delivery in one platform.',
    'Masuk atau Daftar': 'Sign in or Join', '👉 Jangan tunggu esok — pilih peranan anda dan mula hari ini. Pendaftaran percuma; akaun Vendor dan Rider disahkan Pasukan MYRIDERKU demi keselamatan semua.': '👉 Don\'t wait for tomorrow — choose your role and start today. Registration is free; Vendor and Rider accounts are verified by the MYRIDERKU Team for everyone\'s safety.',
    'Pelanggan': 'Customer', 'Buat tempahan & beli produk': 'Order & buy products', 'Vendor': 'Vendor', 'Jual produk & urus pesanan': 'Sell products & manage orders', 'Terima tugasan & hantar': 'Accept jobs & deliver',
    'Kenal seseorang yang perlukan MYRIDERKU?': 'Know someone who needs MYRIDERKU?',
    'Kongsikan dengan keluarga, rakan, kumpulan WhatsApp dan komuniti anda. Setiap kongsian membantu peniaga dan rider tempatan berkembang.': 'Share it with your family, friends, WhatsApp groups and community. Every share helps local businesses and riders grow.',
    'Salin pautan': 'Copy link', 'Tentang & Keselamatan': 'About & Safety', 'Terma': 'Terms', 'Privasi': 'Privacy', 'Tips keselamatan akaun': 'Account safety tips', 'Sertai': 'Join', 'Pasar': 'Market', 'Jadi Rider': 'Become a Rider', 'Daftar Kedai': 'List your shop', 'Buatan Malaysia': 'Made in Malaysia', 'E-mel': 'Email', 'Pautan kaki laman': 'Footer links', 'Bazar Ramadan': 'Ramadan Bazaar', 'Pasar Borong': 'Wholesale Market', 'Servis Rumah': 'Home Services', 'Kedai tempatan, rider tempatan.': 'Local shops, local riders.', '🔒 Semua bayaran dibuat dengan selamat di dalam app MYRIDERKU.': '🔒 All payments are made securely inside the MYRIDERKU app.', 'Tips keselamatan': 'Safety tips', 'Tips keselamatan akaun anda': 'Safety tips for your account', 'Saluran rasmi: WhatsApp 011-3990 0099 · ohmyriderku@gmail.com · 🔒 Semua bayaran dibuat dengan selamat di dalam app MYRIDERKU.': 'Official channels: WhatsApp 011-3990 0099 · ohmyriderku@gmail.com · 🔒 All payments are made securely inside the MYRIDERKU app.', 'Sudah ada akaun? Kongsi dengan': 'Already have an account? Share with', 'kod jemputan anda sendiri': 'your own invite code', 'untuk menerima ganjaran.': 'to earn rewards.',
    'Soalan Lazim (FAQ)': 'Frequently Asked Questions', 'Beberapa soalan yang sering ditanya.': 'Some common questions.',
    'Siapa yang boleh menyertai MYRIDERKU?': 'Who can join MYRIDERKU?',
    'Pelanggan, peniaga (Vendor) dan rider di kawasan liputan kami. Pelanggan boleh terus menggunakan aplikasi. Vendor dan Rider perlu mendaftar dan menunggu kelulusan Pasukan MYRIDERKU.': 'Customers, businesses (Vendors) and riders in our coverage areas. Customers can use the app right away. Vendors and Riders register and wait for approval from the MYRIDERKU Team.',
    'Adakah hanya perniagaan makanan boleh daftar?': 'Can only food businesses join?',
    'Tidak. Runcit, fesyen, kecantikan, kesihatan, elektronik, pertanian, servis, automotif, hadiah, dobi dan banyak lagi boleh menyertai.': 'No. Grocery, fashion, beauty, health, electronics, farming, services, automotive, gifts, laundry and many more can join.',
    'Bagaimana cara untuk menjadi rider?': 'How do I become a rider?', 'Buka': 'Open the', 'app Rider': 'Rider app',
    ', daftar dan lengkapkan maklumat anda. Selepas Pasukan Pengesahan meluluskan akaun, anda boleh ONLINE dan menerima tugasan berdekatan.': ', register and complete your details. Once the Verification Team approves your account, you can go ONLINE and accept nearby jobs.',
    'Di mana kawasan liputan MYRIDERKU?': 'Where does MYRIDERKU operate?',
    'MYRIDERKU dibina untuk seluruh Malaysia. Aplikasi mengesan lokasi anda (atau anda pilih sendiri) dan memaparkan rider serta kedai berdekatan yang telah menyertai di kawasan anda. Liputan bertambah apabila lebih ramai rider dan peniaga tempatan mendaftar.': 'MYRIDERKU is built for all of Malaysia. The app detects your location (or you choose it) and shows nearby riders and shops that have joined in your area. Coverage grows as more local riders and businesses sign up.',
    'Bagaimana memasang aplikasi MYRIDERKU?': 'How do I install the MYRIDERKU app?', 'MYRIDERKU dipasang terus dari Chrome, tanpa Play Store:': 'MYRIDERKU installs straight from Chrome, no Play Store needed:',
    'Pilih peranan anda di bahagian': 'Choose your role in the section', 'Dalam app itu, tekan ⋮ di Chrome →': 'In that app, tap ⋮ in Chrome →', 'Pasang app': 'Install app',
    '(atau butang Pasang dalam app).': '(or the Install button in the app).', 'Ikon MYRIDERKU akan muncul di skrin utama telefon.': 'The MYRIDERKU icon will appear on your home screen.',
    'Sertai MYRIDERKU Hari Ini': 'Join MYRIDERKU Today', 'Sama ada anda pelanggan, peniaga atau rider, MYRIDERKU memudahkan urusan anda.': 'Whether you are a customer, business or rider, MYRIDERKU makes it easy.',
    'Daftar Sekarang': 'Join Now', 'Lihat Kedai': 'See Shops', '© MYRIDERKU · Platform komuniti & penghantaran tempatan Malaysia.': '© MYRIDERKU · Malaysia’s local community & delivery platform.',
    'Komuniti': 'Community', 'Jejak pesanan': 'Track order', 'Kedai ikut kawasan': 'Shops by area', 'Panduan': 'Guides', 'English guide': 'Delivery in Malaysia', 'Runner & hantar barang': 'Runner & parcels', 'Penghantaran makanan': 'Food delivery', 'Kerja rider': 'Rider work', 'Jual online': 'Sell online', 'Admin': 'Admin',
    'Pesan dari kedai tempatan.': 'Order from local shops.', 'Dihantar rider tempatan.': 'Delivered by local riders.',
    'Keluar beli sendiri makan masa, minyak dan parking — kadang-kadang kedai dah tutup bila sampai. Kita semua pernah begitu. Di MYRIDERKU, pesan dari peniaga di kawasan anda dan rider tempatan hantar ke pintu.': 'Going out to buy things costs time, fuel and parking — sometimes the shop is closed when you arrive. We have all been there. On MYRIDERKU, order from businesses in your area and a local rider delivers to your door.',
    'Nak cuba, tapi masih ragu? 🤍': 'Want to try, but still unsure? 🤍',
    'Risau pesanan lambat atau tak sampai? Bila ragu, kita tangguh dan akhirnya keluar juga dalam panas dan hujan. Wajar rasa begitu, ramai pun sama. Ini kata mereka yang sudah mencuba.': 'Worried your order will be late or never arrive? So we put it off, and end up going out in the heat and rain anyway. That is a fair worry, and many feel the same. Here is what people who tried it said.',
    '“penghantaran cepat dan sangat berpuas hati”': '“fast delivery and very satisfied” (translated)', '“Quick service, Puas hati”': '“Quick service, satisfied” (partly translated)', 'Ulasan pelanggan di Google': 'Customer review on Google', '5 daripada 5 bintang': '5 out of 5 stars', 'Cuba pesan sekarang': 'Try an order now', 'Baca semua ulasan di Google →': 'Read all reviews on Google →',
    'Peniaga, tiada masa nak isi borang panjang? 🏪': 'Shop owner with no time for long forms? 🏪', 'Beri nama kedai sahaja, kami bantu.': 'Just tell us your shop name and we will help.',
    'Siang sibuk memasak, malam sudah penat. Bila pendaftaran ditangguh, jiran yang lapar tidak tahu kedai anda ada. Ramai peniaga pernah rasa begini, dan itu bukan salah anda 🤍': 'Busy cooking all day, worn out by night. When signing up waits, hungry neighbours never learn your shop is there. Many shop owners have felt this, and it is not your fault 🤍',
    'Nama kedai': 'Shop name', 'Kawasan atau bandar': 'Area or town', 'Hantar melalui WhatsApp': 'Send via WhatsApp',
    'WhatsApp akan dibuka dengan mesej siap. Anda sendiri yang tekan hantar. Laman ini tidak menyimpan maklumat anda.': 'WhatsApp opens with a ready message. You press send yourself. This page does not store your details.',
    /* atribut */
    'MYRIDERKU — Utama': 'MYRIDERKU — Home', 'Menu utama': 'Main menu', 'Pelanggan menggunakan telefon': 'Customer using a phone', 'Peniaga di hadapan kedai': 'Business owner in front of a shop',
    'Rider MYRIDERKU': 'MYRIDERKU rider', 'Kongsi MYRIDERKU': 'Share MYRIDERKU'
  };
  var META = {
    title: 'MYRIDERKU — Order from local shops, delivered by local riders',
    desc: 'MYRIDERKU connects customers, businesses and local riders. Food, groceries, services and more from shops near you. Browse without signing up.',
    share: 'No time to stop by your favourite shop? 🤍\n\nBusy days slip by, and family time gets lost on the road. We have all been there.\n\nOn MYRIDERKU, you order from local shops and a local rider delivers.\n\n👉 See shops near you:'
  };
  /* Hero English: Hook → Masalah → Penyelesaian → CTA, ikut situasi MYT (tag daripada MRKCopy.sit). */
  var HERO = [
    ['Lunchtime hunger?', 'Local shops deliver to your door.', 'tghari'], ['Afternoon tea, without leaving home.', 'Snacks & coffee from nearby shops.', 'petang'],
    ['What shall we eat tomorrow?', 'Browse menus tonight, order from 7 am.', 'malam'], ['What shall we eat tomorrow?', 'Browse menus now, order from 7 am.', 'lewat'], ['No time for breakfast?', 'Order from a morning shop nearby.', 'pagi'],
    ['Blessed Friday.', 'Treat your family from local shops.', 'jumaat'], ['Weekend? Just relax.', 'Let a local rider do the delivery.', 'hujung'],
    ['Iftar treats, without the crowds.', 'Pre-order from the bazaar & nearby shops.', 'berbuka'], ['Order from local shops.', 'Delivered by local riders.']];
  var LEAD = ['Going out to buy things costs time, fuel and parking — sometimes the shop is closed when you arrive. We have all been there. On MYRIDERKU, pick a nearby shop, pay, and track your rider live.',
    'Great local shops often go unnoticed, and the money ends up leaving our community. Many of us want to help but don\'t know how. Every order on MYRIDERKU goes to shops and riders in your own area.',
    'Searching everywhere for food, groceries and services wastes your evening. It happens to all of us. MYRIDERKU puts nearby shops in one app, with a local rider at your door.',
    'Unclear prices and no idea where your order is? That worry is real. On MYRIDERKU you see the price before you pay and track your rider live.'];

  function q() { var m = /[?&]lang=(en|ms)\b/.exec(location.search); return m && m[1]; }
  function lang() {
    var p = q(); if (p) { try { localStorage.setItem('mrk_lang', p); } catch (e) {} return p; }
    try { var s = localStorage.getItem('mrk_lang'); if (s === 'en' || s === 'ms') return s; } catch (e) {}
    if (/bot\b|crawl|spider|slurp|google-inspection/i.test(navigator.userAgent)) return 'ms';   /* enjin carian: '/' = BM (bahasa asal), '/?lang=en' = English */
    var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    var langs = (navigator.languages || [navigator.language || '']).join(',').toLowerCase();
    var my = /^Asia\/(Kuala_Lumpur|Kuching)$/.test(tz) || /(^|,)ms|-my\b/.test(langs);
    return my ? 'ms' : 'en';
  }
  var L = lang();
  var t = function (s) { return L === 'en' && EN[s] != null ? EN[s] : s; };

  function apply(root) {
    if (L !== 'en') return;
    document.documentElement.lang = 'en';
    var w = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { return n.parentElement.closest('script,style,#ciri,[data-noi18n]') ? 2 : 1; } }), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (n) { var raw = n.nodeValue, k = raw.replace(/\s+/g, ' ').trim(); if (k && EN[k] != null) n.nodeValue = raw.replace(/\S[\s\S]*\S|\S/, EN[k]); });
    (root || document).querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(function (e) {
      ['placeholder', 'aria-label', 'title', 'alt'].forEach(function (a) { var v = e.getAttribute(a); if (v && EN[v] != null) e.setAttribute(a, EN[v]); });
    });
    document.title = META.title;
    var cn = document.querySelector('link[rel="canonical"]'); if (cn && /[?&]lang=en\b/.test(location.search) && /\/$/.test(cn.href)) cn.href += '?lang=en';   /* versi English ada alamat sendiri */
    var d = document.querySelector('meta[name="description"]'); if (d) d.setAttribute('content', META.desc);
  }
  function hero(tags) {
    var tg = tags || [], ok = HERO.filter(function (x) { return !x[2] || tg.indexOf(x[2]) >= 0; }), sp = ok.filter(function (x) { return x[2]; }), src = sp.length ? sp : ok;
    var x = src[Math.floor(Math.random() * src.length)];
    return { hl: x[0], em: x[1], lead: LEAD[Math.floor(Math.random() * LEAD.length)] };
  }
  /* Butang tukar bahasa (dimasukkan ke dalam bekas yang diberi). */
  function toggle(box) {
    if (!box) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'lang-sw'; b.setAttribute('data-noi18n', '');
    b.textContent = L === 'en' ? '🌐 Bahasa Melayu' : '🌐 English'; b.setAttribute('aria-label', L === 'en' ? 'Tukar ke Bahasa Melayu' : 'Switch to English');
    b.onclick = function () { var nl = L === 'en' ? 'ms' : 'en'; try { localStorage.setItem('mrk_lang', nl); } catch (e) {} var u = new URL(location.href); u.searchParams.set('lang', nl); location.href = u.href; };
    box.insertBefore(b, box.firstChild);
  }
  g.MRKLang = { lang: function () { return L; }, t: t, apply: apply, hero: hero, toggle: toggle, META: META, EN: EN };
})(window);
