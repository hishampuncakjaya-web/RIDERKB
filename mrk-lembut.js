/* 🤍 Bahasa Lembut MYRIDERKU: nada kasih sayang yang sentiasa berubah, di semua app.
   1) Mesej ralat (toast, alert, borang) → kad/ayat Hook → Problem → Agitate → Relatable → Solution → CTA; fakta asal dikekalkan. Kejayaan → kad bagi detik penting, ayat ringkas bagi yang kecil.
   2) Skrin kosong → Hook + jalan keluar + butang, kisah dalam laci; mesej asal kekal.
   2b) Borang → Hook + kisah dalam laci + arahan; CTA = butang borang sendiri.
   2c) Kad ajakan → blok yang sama; CTA = butang ajakan sendiri.
   3) Sapaan log masuk & daftar (#sambut) → Hook → Problem → Agitate → Relatable → Solution → CTA, berganti setiap lawatan.
   Setiap mesej ada beberapa versi; versi yang sama tidak diulang berturut-turut. Hanya paparan: tiada data, wang atau logik diubah. */
(function (g, d) {
  if (g.MRKLembut) return;
  var WA = '011-3990 0099';
  var last = {};
  function pick(key, arr) {
    if (!arr || !arr.length) return '';
    var k = 'mrk-lb-' + key, prev = last[key];
    try { if (prev == null) prev = +sessionStorage.getItem(k); } catch (_) {}
    var i = Math.floor(Math.random() * arr.length);
    if (arr.length > 1 && i === prev) i = (i + 1) % arr.length;
    last[key] = i; try { sessionStorage.setItem(k, i); } catch (_) {}
    return arr[i];
  }
  var jam = new Date().getHours();
  var waktu = jam < 11 ? 'pagi' : jam < 15 ? 'tengah hari' : jam < 19 ? 'petang' : 'malam';

  /* ---------- 1) Mesej ralat: Hook → Problem (fakta asal) → Agitate → Relatable → Solution → CTA ----------
     h = hook, p = masalah lalai (diganti fakta asal bila ralat itu ayat yang jelas), a = kesan, s = jalan keluar, b = butang [teks, tindakan].
     Tindakan: ok (tutup), masuk (log masuk), wa (WhatsApp MYRIDERKU). SOS tidak disentuh: keselamatan dahulu. */
  var EN = false; try { EN = /customer-(shop|track)|^\/c\//.test(location.pathname) && localStorage.getItem('mrk_lang') === 'en'; } catch (_) {}
  var ADM = /admin|^\/a\//.test(location.pathname);
  var RASA = ['Ramai pernah lalui perkara yang sama 🤍', 'Ini berlaku kepada sesiapa sahaja, bukan salah anda 🤍', 'Kita semua pernah tersekat begini 🤍', 'Tarik nafas dulu, anda tidak keseorangan 🤍'];
  var RALAT = {
    net: { h: ['Alamak, sambungan terputus sekejap 📶', 'Internet sedang perlahan?', 'Sambungan tersangkut sedikit 📶'], p: 'App belum dapat berhubung dengan MYRIDERKU.', a: ['Kalau dibiarkan, permintaan anda mungkin belum sampai kepada kami.', 'Selagi terputus, maklumat di skrin mungkin bukan yang terkini.'], s: 'Semak data atau Wi-Fi dahulu. Jika anda sedang memesan atau membayar, lihat senarai pesanan sebelum mencuba lagi.', b: ['Baik, saya cuba lagi', 'ok'] },
    sibuk: { h: ['Dapur sedang sibuk 🍳', 'Ramai yang sedang memesan sekarang'], p: 'Kedai sedang menyiapkan pesanan lain.', a: ['Kalau diterima sekali gus, pesanan anda mungkin lambat atau kurang dijaga.'], s: 'Beri mereka beberapa minit, kemudian cuba lagi, atau pilih kedai lain berdekatan.', b: ['Baik, saya tunggu', 'ok'] },
    had: { h: ['Perlahan sedikit ya 😊', 'Rehat sekejap, kita sambung nanti', 'Sudah sampai hadnya buat masa ini'], p: 'Terlalu banyak percubaan dalam masa yang singkat.', a: ['Tanpa had, sistem boleh menjadi perlahan untuk semua orang.', 'Had ini menjaga giliran supaya adil untuk semua.'], s: 'Tunggu sebentar, kemudian cuba semula. Tak perlu tekan berulang kali.', b: ['Baik, saya tunggu', 'ok'] },
    kata: { h: ['Kata laluan tak ingat? 🔑', 'Hampir berjaya masuk!'], p: 'E-mel atau kata laluan belum sepadan.', a: ['Kalau diteka berkali-kali, log masuk mungkin disekat sementara.', 'Selagi belum masuk, urusan anda tertangguh.'], s: 'Semak ejaan dan huruf besar atau kecil. Masih tersekat? Guna “Lupa kata laluan”.', b: ['Baik, saya semak', 'ok'] },
    emel: { h: ['Kita semak e-mel sekejap ya ✉️', 'E-mel ini perlukan perhatian anda'], p: 'E-mel itu belum dapat digunakan.', a: ['E-mel yang tersilap menyukarkan anda memulihkan akaun kemudian.'], s: 'Semak ejaan e-mel. Jika sudah berdaftar, pilih log masuk; jika belum, pilih daftar.', b: ['Baik, saya semak', 'ok'] },
    sesi: { h: ['Jom masuk dahulu 😊', 'Kami rindu anda! Masuk semula ya', 'Selangkah lagi untuk teruskan'], p: 'Anda belum log masuk, atau sesi sudah tamat.', a: ['Tanpa akaun, kami tidak tahu urusan ini milik siapa.', 'Selagi belum masuk, urusan ini belum dapat disimpan untuk anda.'], s: 'Log masuk atau daftar sekejap, kemudian sambung semula di sini.', b: ['Log masuk', 'masuk'] },
    sekat: { h: ['Ada sesuatu pada akaun ini yang perlu disemak', 'Jom kita selesaikan bersama'], p: 'Akaun ini belum boleh digunakan buat masa ini.', a: ['Kami tahu ini mengganggu urusan harian anda.'], r: 'Kalau ini satu kesilapan, kami mahu mendengarnya 🤍', s: 'Hubungi kami dan ceritakan apa yang berlaku supaya pasukan kami boleh menyemak.', b: ['💬 WhatsApp MYRIDERKU', 'wa'] },
    lulus: { h: ['Sedikit masa lagi 🌱', 'Permohonan anda belum selesai disemak'], p: 'Akaun ini belum diluluskan.', a: ['Menunggu memang mendebarkan, tetapi semakan ini menjaga semua orang.'], r: 'Setiap Rider dan peniaga di sini melalui langkah yang sama 🤍', s: 'Pastikan maklumat anda lengkap. Jika sudah lama menunggu, tanya kami.', b: ['💬 Tanya status', 'wa'] },
    baki: { h: ['Baki tinggal sedikit 💰', 'Wallet perlu diisi sedikit lagi'], p: 'Baki belum mencukupi untuk urusan ini.', a: ['Kalau dibiarkan, urusan ini terpaksa ditangguhkan.'], s: 'Tambah nilai wallet, atau pilih cara bayaran lain jika ada.', b: ['Baik, saya semak baki', 'ok'] },
    gambar: { h: ['Gambar belum dapat dimuatkan 📷', 'Gambar ini perlukan sedikit bantuan'], p: 'Gambar tidak dapat diproses.', a: ['Tanpa gambar yang jelas, orang lain sukar melihat atau menyemaknya.'], s: 'Cuba gambar JPG atau PNG yang lebih kecil, atau ambil gambar baharu.', b: ['Baik, saya cuba lagi', 'ok'] },
    lokasi: { h: ['Kami belum nampak lokasi anda 📍', 'Lokasi belum dapat dikesan 📍'], p: 'Telefon belum memberikan lokasi.', a: ['Tanpa lokasi yang tepat, rider sukar mencari dan jarak mungkin tersilap.'], s: 'Hidupkan GPS dan benarkan lokasi. Boleh juga tekan tempat sebenar pada peta jika ada.', b: ['Baik, saya semak', 'ok'] },
    bayar: { h: ['Bayaran ini perlu disemak dahulu 💳', 'Jangan risau, kita semak bayaran bersama'], p: 'Bayaran belum dapat diproses.', a: ['Kalau dibayar sekali lagi terlalu cepat, mungkin terbayar dua kali.'], r: 'Hal duit memang buat sesiapa pun berdebar 🤍', s: 'Lihat status pesanan dahulu. Jika duit sudah ditolak tetapi status belum berubah, jangan bayar lagi dan hubungi kami dengan nombor pesanan.', b: ['💬 Semak dengan kami', 'wa'] },
    stok: { h: ['Alamak, stok baru berubah 🛒', 'Ada item yang sudah hampir habis'], p: 'Item ini belum dapat dipesan sekarang.', a: ['Kalau diteruskan, anda mungkin menunggu barang yang tiada.'], s: 'Semak semula troli, kurangkan jumlah, atau pilih item lain.', b: ['Baik, saya semak', 'ok'] },
    sudah: { h: ['Perkara ini sudah berubah 🔄', 'Ada yang sampai dahulu'], p: 'Statusnya sudah dikemas kini.', a: ['Kalau diteruskan dengan paparan lama, mudah berlaku salah faham.'], s: 'Lihat status terkini sebelum mengambil langkah seterusnya.', b: ['Baik, saya semak', 'ok'] },
    tutup: { h: ['Belum dibuka lagi 🌱', 'Sabar sedikit ya, belum tersedia'], p: 'Ciri ini belum dibuka.', a: ['Kami tahu hampa rasanya bila sudah bersedia mencuba.'], s: 'Buat masa ini, guna pilihan lain yang ada. Ada soalan? Tanya kami.', b: ['💬 Tanya kami', 'wa'] },
    izin: { h: ['Ruang ini untuk akaun yang lain 🔐', 'Akaun ini belum ada kebenaran'], p: 'Akaun ini tidak dibenarkan membuka bahagian ini.', a: ['Kalau dibuka kepada semua, maklumat orang lain boleh terdedah.'], r: 'Mudah tersilap akaun, ramai pun pernah begitu 🤍', s: 'Semak anda menggunakan akaun yang betul. Masih tidak boleh? Tanya kami.', b: ['💬 Tanya kami', 'wa'] },
    tiada: { h: ['Kami belum jumpa yang dicari 🔍', 'Mungkin sudah tiada, atau tersilap sedikit'], p: 'Rekod itu tidak ditemui.', a: ['Kalau terus menunggu di sini, masa anda terbuang.'], s: 'Semak semula nombor atau pautan, kemudian buka semula senarainya.', b: ['Baik, saya semak', 'ok'] },
    isi: { h: ['Tinggal sedikit sahaja lagi 😊', 'Satu langkah kecil tertinggal', 'Hampir siap!'], p: 'Ada maklumat yang belum lengkap.', a: ['Tanpa ini, permintaan anda belum dapat diteruskan.', 'Kalau terlepas, urusan anda tertangguh.'], s: 'Lengkapkan bahagian itu, kemudian teruskan.', b: ['Baik, saya lengkapkan', 'ok'] },
    aturan: { h: ['Ada satu perkara kecil dahulu 😊', 'Sekejap ya, kita semak langkah ini', 'Hampir boleh diteruskan'], p: 'Langkah ini belum dapat diteruskan.', a: ['Kalau diteruskan juga, urusan anda mungkin tersangkut di tengah jalan.', 'Lebih baik tahu sekarang daripada kecewa kemudian.'], s: 'Ikut keterangan di atas, kemudian cuba semula. Kurang jelas? Tanya kami.', b: ['💬 Tanya kami', 'wa'] },
    maaf: { h: ['Maaf, ada yang belum menjadi 🙏', 'Alamak, tersekat sekejap', 'Belum berjaya kali ini'], p: 'Ada gangguan kecil di pihak kami.', a: ['Kami tahu ini mengganggu rentak anda.', 'Kami tidak mahu urusan anda tergantung begitu sahaja.'], s: 'Cuba sekali lagi sebentar nanti. Jika berulang, beritahu kami supaya dapat disemak.', b: ['💬 Beritahu kami', 'wa'] }
  };
  /* English: hanya halaman Pelanggan dwibahasa */
  var RALAT_EN = {
    net: ['Connection dropped for a moment 📶', 'The app can’t reach MYRIDERKU yet.', 'Your request may not have reached us.', 'Check your data or Wi-Fi. If you were ordering or paying, look at your order list before trying again.', 'OK, I’ll try again'],
    sibuk: ['The kitchen is busy 🍳', 'The shop is preparing other orders.', 'Rushing now could mean a late order.', 'Give them a few minutes, or choose another shop nearby.', 'OK, I’ll wait'],
    had: ['A little slower, please 😊', 'Too many attempts in a short time.', 'Limits keep things fair and quick for everyone.', 'Wait a moment, then try again.', 'OK, I’ll wait'],
    kata: ['Forgot your password? 🔑', 'The email or password doesn’t match.', 'Too many guesses may lock sign-in for a while.', 'Check the spelling, or use “Forgot password”.', 'OK, I’ll check'],
    emel: ['Let’s check that email ✉️', 'That email can’t be used yet.', 'A wrong email makes your account harder to recover.', 'Check the spelling. Already registered? Sign in. New here? Sign up.', 'OK, I’ll check'],
    sesi: ['Let’s sign you in first 😊', 'You’re not signed in, or your session has ended.', 'Until then we can’t save this for you.', 'Sign in or sign up, then carry on here.', 'Sign in'],
    sekat: ['This account needs a check', 'This account can’t be used right now.', 'We know this gets in the way of your day.', 'Tell us what happened so our team can look into it.', '💬 WhatsApp MYRIDERKU'],
    lulus: ['Just a little longer 🌱', 'This account isn’t approved yet.', 'Waiting is hard, but this check protects everyone.', 'Make sure your details are complete, or ask us.', '💬 Ask about status'],
    baki: ['Your balance is a little low 💰', 'There isn’t enough balance for this.', 'It will have to wait until you top up.', 'Top up, or choose another way to pay if available.', 'OK, I’ll check'],
    gambar: ['That photo didn’t load 📷', 'The photo couldn’t be processed.', 'Without a clear photo it’s hard to check.', 'Try a smaller JPG or PNG, or take a new one.', 'OK, I’ll try again'],
    lokasi: ['We can’t see your location yet 📍', 'Your phone hasn’t shared a location.', 'Without it, riders may struggle to find you.', 'Turn on GPS and allow location, or tap the right spot on the map if shown.', 'OK, I’ll check'],
    bayar: ['Let’s check this payment first 💳', 'The payment couldn’t be processed yet.', 'Paying again too soon could charge you twice.', 'Check your order status. If money was deducted but the status hasn’t changed, don’t pay again. Contact us with your order number.', '💬 Check with us'],
    stok: ['Stock just changed 🛒', 'This item can’t be ordered right now.', 'You might wait for something that’s gone.', 'Review your cart, lower the quantity or pick another item.', 'OK, I’ll check'],
    sudah: ['This has already changed 🔄', 'The status was updated.', 'An old screen can cause mix-ups.', 'Check the latest status before the next step.', 'OK, I’ll check'],
    tutup: ['Not open yet 🌱', 'This feature isn’t available yet.', 'We know that’s disappointing.', 'Please use another option for now, or ask us.', '💬 Ask us'],
    izin: ['This space is for another account 🔐', 'This account doesn’t have access.', 'Opening it to all could expose other people’s details.', 'Check you’re using the right account, or ask us.', '💬 Ask us'],
    tiada: ['We can’t find that one 🔍', 'That record wasn’t found.', 'Waiting here would only cost you time.', 'Check the number or link, then open the list again.', 'OK, I’ll check'],
    isi: ['Almost there 😊', 'Some details are missing.', 'We can’t continue without them.', 'Fill in that part, then carry on.', 'OK, I’ll complete it'],
    aturan: ['One small thing first 😊', 'This step can’t continue yet.', 'Better to know now than be let down later.', 'Follow the note above, then try again. Not clear? Ask us.', '💬 Ask us'],
    maaf: ['Sorry, that didn’t work 🙏', 'We had a small hiccup on our side.', 'We don’t want to leave you hanging.', 'Try again in a moment. If it repeats, let us know.', '💬 Tell us']
  };
  var POLA = [
    ['net', /failed to fetch|load failed|\bnetwork\b|\bunavailable\b|deadline|timeout|sambungan (ke pelayan|terputus)|tiada sambungan|ralat sambungan|semak (internet|talian)/i],
    ['sibuk', /kedai (ini )?sedang sibuk/i],
    ['had', /resource-exhausted|too[- ]many|terlalu (banyak|kerap|pantas)|^(maksimum|had )|\bhad\b.*(dicapai|habis)|kuota|(sila )?tunggu (sebentar|\d+ saat)|perlahan sedikit|sudah penuh|\bpenuh\b.*(pilih|\()/i],
    ['kata', /kata laluan (salah|terlalu|mesti)|masukkan kata laluan|wrong-password|invalid-credential|invalid-login/i],
    ['emel', /format e-mel|e-mel ini sudah|tiada akaun dengan e-mel|akaun ini sudah wujud|e-mel yang sah|email-already|user-not-found|invalid-email/i],
    ['sesi', /unauthenticated|not signed|log masuk (dahulu|semula|dengan akaun)|^(sila )?log masuk( \(|\.|$| untuk)|^daftar (akaun|atau log masuk)/i],
    ['sekat', /(akaun|nombor) .{0,30}(disekat|digantung|ditahan)|user-disabled/i],
    ['lulus', /belum (diluluskan|disahkan|lulus)|sedang digantung/i],
    ['baki', /baki .{0,40}(tidak|tak|belum) (men)?cukup|(tidak|tak) cukup baki|baki .{0,20}(rendah|kurang)/i],
    ['gambar', /(gambar|foto|imej|resit|qr) .{0,40}(tidak (sah|dapat)|gagal|terlalu besar|belum diterima)/i],
    ['lokasi', /(lokasi|gps) .{0,30}(tidak|belum|tak|gagal)|(tidak|tak) (menyokong|sokong|benarkan).{0,12}(lokasi|gps)|kebenaran lokasi/i],
    ['bayar', /(bayaran|pembayaran|\bbil\b|billplz) .{0,60}(tidak|gagal|belum|ditolak)|gagal.{0,30}(bayar|\bbil\b)/i],
    ['stok', /stok .{0,20}(berubah|cukup|habis|terhad)|item .{0,30}(tidak lagi|sudah tiada)|kedai .{0,20}(tidak menerima|sudah tutup|ditutup sekarang)/i],
    ['sudah', /\b(sudah|telah|dah) (diambil|ditutup|dibayar|diluluskan|dibatalkan|digunakan|tamat|berubah|berlalu)|already-exists|kedai mungkin baru terima/i],
    ['tutup', /belum (diaktifkan|dibuka|tersedia)|tidak tersedia|akan datang\b/i],
    ['izin', /permission[-_ ]denied|insufficient permission|tiada akses|akses ditolak|bukan (milik|pesanan|pemilik|ahli|peserta)|\bsahaja\.?$|^(hanya|untuk) .*(boleh|sahaja|disahkan|diluluskan|ditugaskan)/i],
    ['tiada', /not-found|(tidak|tak) (di)?(temui|jumpai)|(sudah|tidak lagi) (tiada|tersedia|sah)|\btiada( lagi)?\.$/i],
    ['isi', /^(sila )?(pilih|tulis|isi|taip|masukkan|nyatakan|tandakan|terangkan|sertakan|muat naik|tetapkan|susun|sahkan)\b|tambah sekurang|sekurang-kurangnya|diperlukan|tidak sah|terlalu (pendek|panjang|besar)|\bmesti\b|kosong\.?$/i],
    ['maaf', /^\W*(gagal|ralat|error|internal|tidak berjaya|tidak dapat|tak dapat|http \d+|something went wrong|firebase:)|\binternal\b|\bgagal\b/i]
  ];
  var SDK = /^(Cannot read propert.*|firebase is not defined|Firebase Authentication tidak tersedia\.?|Sistem belum tersedia\b.*)$/i;
  function jenis(t) {   // kunci RALAT, atau '' jika bukan ralat (mesej biasa, kejayaan, mesej yang sudah lembut)
    var s = String(t == null ? '' : t).trim();
    if (!s || s.length > 260 || /🤍|🙏|[✅✓✔🎉]|\bSOS\b|\b999\b/.test(s)) return '';
    if (/\bberjaya\b/i.test(s) && !/(tidak|belum) berjaya/i.test(s)) return '';
    if (/^terima kasih|^tiada perubahan/i.test(s)) return '';
    if (/^[\u2190-\u2BFF\uD83C-\uDBFF]/.test(s) && !/^(⚠|⛔|🚦)/.test(s)) return '';
    if (!g.firebase && SDK.test(s)) return 'net';   // enjin app belum sempat dimuat kerana internet lemah; ralat lain tidak disorok
    for (var i = 0; i < POLA.length; i++) if (POLA[i][1].test(s)) {
      var k = POLA[i][0];
      if (ADM && /^(sekat|lulus|baki|bayar|stok|sibuk)$/.test(k)) return /^\W*(gagal|ralat|tidak dapat)/i.test(s) ? 'maaf' : '';   // ayat untuk pelanggan tidak sesuai kepada Admin
      return k;
    }
    if (g.MRKRalatAPI && g.MRKRalatAPI.length > 3 && s.indexOf(g.MRKRalatAPI) >= 0) return 'aturan';   // ditandakan oleh v81-callables.js: pasti ralat pelayan
    return '';
  }
  function fakta(t) {   // buang awalan "Gagal:"; kod teknikal → '' (guna masalah lalai)
    var s = String(t).trim().replace(/^(⚠️?|⛔|🚦)\s*/, '').replace(/^(gagal|ralat|tidak berjaya|tidak dapat (memuatkan|dibuka)|tak dapat memuatkan)[^:.]{0,30}:\s*/i, '').trim();
    if (!s || /^(gagal|ralat|error|internal|tidak berjaya|ralat dalaman)\b.{0,16}$/i.test(s) || /\b(auth|functions|storage|database|messaging)\/[a-z]|PERMISSION|HTTP \d|undefined|\bnull\b|is not defined|^Firebase Auth|^Sistem belum tersedia|Error\b|^Firebase:|failed to|load failed|^\S*_\S*$/.test(s) || /^[a-z]+(-[a-z]+)*$/.test(s)) return '';
    return /[.!?)…]$/.test(s) ? s : s + '.';
  }
  function kisah(t, k) {
    k = k || jenis(t); if (!k) return null;
    var f = fakta(t), R = RALAT[k], E = EN && RALAT_EN[k];
    if (E) return { k: k, h: E[0], p: f || E[1], a: E[2], r: 'It happens to all of us 🤍', s: E[3], b: [E[4], ADM ? 'ok' : R.b[1]] };
    var b = ADM && R.b[1] === 'wa' ? ['Baik, saya semak', 'ok'] : R.b;
    return { k: k, h: pick('rh' + k, R.h), p: f || R.p, a: pick('ra' + k, R.a), r: R.r || pick('rasa', RASA), s: ADM && k === 'maaf' ? 'Cuba sekali lagi. Jika berulang, semak sambungan atau muat semula halaman.' : ADM && k === 'izin' ? 'Semak anda menggunakan akaun Admin yang betul.' : R.s, b: b };
  }
  function ayat(o) { return o.h + (/[.!?]$/.test(o.h) ? '' : /[a-z0-9]$/i.test(o.h) ? '.' : '') + ' ' + o.p + ' ' + o.a + ' ' + o.r + ' ' + o.s; }
  /* ---------- 1b) Mesej kejayaan: Hook → Problem → Agitate → Relatable → Solution (fakta asal) → CTA ----------
     Detik penting dapat kad (sekali bagi setiap jenis setiap sesi); kejayaan kecil (simpan, salin) kekal ringkas. Tiada dakwaan baharu ditambah pada fakta asal. */
  var JAYA = {
    pesanan: { h: ['Yeay, satu langkah maju! 🛵', 'Cantik, urusan ini bergerak! 🎉', 'Terima kasih, sudah jalan!'], p: 'Sebentar tadi, urusan ini masih menunggu satu tindakan.', a: ['Kalau tertangguh, ada orang yang terus menunggu.', 'Sedikit lewat sahaja boleh buat seseorang tertanya-tanya.'], r: 'Kita semua pernah menunggu dengan hati tertanya-tanya 🤍', s: 'Teruskan mengikut status di skrin.', b: ['Baik, teruskan', 'ok'] },
    akaun: { h: ['Selamat datang! 🎉', 'Jumpa pun akhirnya 🤍'], p: 'Tanpa akaun, urusan anda sukar disimpan dan diikuti.', a: ['Maklumat yang perlu diisi berulang-ulang memang memenatkan.'], r: 'Ramai pernah terpaksa mula semula dari kosong 🤍', s: 'Jom teroka kedai dan khidmat di sekitar anda.', b: ['Jom mula', 'ok'] },
    mohon: { h: ['Sudah sampai kepada kami ✨', 'Terima kasih, kami terima 🙌'], p: 'Selalunya yang merisaukan ialah: sampai atau tidak?', a: ['Kalau tidak pasti, mudah terhantar dua kali atau terus tertanya-tanya.'], r: 'Menunggu jawapan memang mendebarkan, ramai rasa begitu 🤍', s: 'Tak perlu hantar semula. Semak statusnya dari semasa ke semasa.', b: ['Baik, saya tunggu', 'ok'] },
    siar: { h: ['Sudah tersiar! 📣', 'Kini orang boleh nampak 🌟'], p: 'Kandungan yang tidak diketahui orang sukar membawa hasil.', a: ['Kalau tiada yang tahu, usaha anda tadi boleh tenggelam begitu sahaja.'], r: 'Ramai pernah rasa sunyi selepas menyiarkan sesuatu 🤍', s: 'Beritahu kawan dan jiran supaya mereka boleh tengok.', b: ['💬 Kongsi MYRIDERKU', 'kongsi'] },
    nilai: { h: ['Suara anda sampai 🤍', 'Terima kasih kerana peduli!'], p: 'Kedai dan rider kecil sukar dinilai kalau semua orang diam.', a: ['Tanpa maklum balas, usaha yang baik mudah tidak dihargai.'], r: 'Kita semua suka bila usaha kita dipandang 🤍', s: 'Ajak seorang kawan menyokong kedai tempatan juga.', b: ['💬 Kongsi MYRIDERKU', 'kongsi'] },
    emel: { h: ['Semak peti masuk anda ✉️', 'Satu e-mel sedang dalam perjalanan ✉️'], p: 'Urusan ini belum selesai sehingga pautan dalam e-mel dibuka.', a: ['E-mel yang tersorok dalam spam mudah terlepas.'], r: 'Ramai pernah mencari e-mel ini, rupanya dalam folder spam 🤍', s: 'Buka e-mel, semak folder Spam, kemudian tekan pautannya.', b: ['Baik, saya semak', 'ok'] }
  };
  var JAYA_EN = {
    pesanan: ['One step forward! 🛵', 'A moment ago this was still waiting for action.', 'Delays leave someone waiting.', 'We’ve all waited and wondered 🤍', 'Follow the status on screen.', 'OK, continue'],
    akaun: ['Welcome! 🎉', 'Without an account it’s hard to keep track of things.', 'Typing details again and again is tiring.', 'Many of us have had to start over 🤍', 'Explore the shops and services around you.', 'Let’s start'],
    mohon: ['We’ve got it ✨', 'The usual worry: did it arrive?', 'Not knowing can lead to sending twice.', 'Waiting is nerve-racking for many of us 🤍', 'No need to resend. Check the status now and then.', 'OK, I’ll wait'],
    siar: ['It’s live! 📣', 'Posts nobody hears about rarely help.', 'Your effort could go unnoticed.', 'Many of us have felt that quiet 🤍', 'Tell friends and neighbours.', '💬 Share MYRIDERKU'],
    nilai: ['Your voice counts 🤍', 'Small shops and riders are hard to judge if everyone stays quiet.', 'Good work can go unappreciated.', 'We all like being noticed 🤍', 'Invite a friend to support local shops too.', '💬 Share MYRIDERKU'],
    emel: ['Check your inbox ✉️', 'This isn’t done until you open the link.', 'Emails hiding in spam are easy to miss.', 'Many people find it in spam 🤍', 'Open the email, check Spam, then tap the link.', 'OK, I’ll check']
  };
  var KECIL = ['Siap! ', 'Cantik! ', 'Beres! ', 'Okey, dah! '];
  var POLA_JAYA = [
    ['emel', /pautan (reset|tetapan semula)|tetapan semula kata laluan telah dihantar|e-mel pengesahan dihantar/i],
    ['akaun', /log masuk berjaya|akaun berjaya didaftarkan|kerana menyertai myriderku/i],
    ['siar', /disiarkan|diterbitkan|flash sale dimulakan/i],
    ['nilai', /penilaian dihantar|ulasan anda|undian anda|ucapan dihantar|menyokong/i],
    ['pesanan', /order diterima|^diterima ✅ pelanggan|pra-pesanan disahkan|rider ditugaskan|order anda dah sampai|resit dihantar\. pelanggan|item disahkan|^.{0,4}gambar (barang|bungkusan) disimpan|kod sah/i],
    ['mohon', /permohonan dihantar|cadangan dihantar|laporan dihantar|tuntutan diterima|resit diterima|akan menyemak|iklan ditonjolkan|permintaan (dihantar|anda direkod)|sebut harga dihantar|penyertaan (percuma )?diterima/i],
    ['kecil', /disimpan|dikemas kini|ditambah|disalin|dihidupkan|diaktifkan|dijumpai|direkod|diluluskan|dihantar|berjaya|✅|✓|✔/i]
  ];
  function jaya(t) {   // kunci JAYA, 'kecil', atau '' jika bukan kejayaan
    var s = String(t == null ? '' : t).trim();
    if (!s || s.length > 220 || jenis(s) || /🤍|🆘|❌|⚠|⛔|\bSOS\b|^🔔 Baharu|^💬 (?!Jawapan)|tetapi|\btidak\b|\bgagal\b|\bbelum\b|ditolak|dibatalkan|digantung|disekat|dipadam|dibuang|dimatikan|dihentikan/i.test(s) && !/tetapan semula kata laluan/i.test(s)) return '';
    if (!POLA_JAYA[0][1].test(s) && (/\b(sudah|telah|hanya|boleh|perlu|mesti|lengkapkan|tamat|pernah|hubungi)\b/i.test(s) || (g.MRKRalatAPI && s.indexOf(g.MRKRalatAPI) >= 0))) return '';   // ayat peraturan/ralat, bukan kejayaan
    for (var i = 0; i < POLA_JAYA.length; i++) if (POLA_JAYA[i][1].test(s)) return ADM ? 'kecil' : POLA_JAYA[i][0];
    return '';
  }
  function kisahJaya(t, k) {
    k = k || jaya(t); if (!JAYA[k]) return null;
    var J = JAYA[k], E = EN && JAYA_EN[k], f = String(t).trim();
    if (E) return { k: 'j-' + k, h: E[0], p: E[1], a: E[2], r: E[3], f: f, s: E[4], b: [E[5], J.b[1]] };
    return { k: 'j-' + k, h: pick('jh' + k, J.h), p: J.p, a: pick('ja' + k, J.a), r: J.r, f: f, s: J.s, b: J.b };
  }
  function ayatJaya(o) { return o.h + '\n\n' + o.p + ' ' + o.a + ' ' + o.r + '\n\n' + o.f + '\n' + o.s; }
  function ringkas(t) { return pick('kecil', KECIL) + t; }
  function sekaliSesi(k) { try { if (sessionStorage.getItem('mrk-' + k)) return false; sessionStorage.setItem('mrk-' + k, '1'); } catch (_) {} return true; }
  function lembut(t) {
    var o = kisah(t); if (o) return o.h + '\n\n' + o.p + ' ' + o.a + ' ' + o.r + '\n\n' + o.s + (o.b[1] === 'wa' ? '\n\nWhatsApp MYRIDERKU: ' + WA : '');
    var s = String(t == null ? '' : t), j = jaya(s); return JAYA[j] ? ayatJaya(kisahJaya(s, j)) : j === 'kecil' ? ringkas(s) : s;
  }

  /* Kad ralat: ringkas, tidak menghalang skrin; tutup bila ditekan di luar atau selepas beberapa saat */
  var KONGSI = ['Penat fikir nak makan apa dan siapa nak ambil? Lapar tak tunggu kita lapang. Ramai rasa begitu 🤍 Di MYRIDERKU, pesan dari kedai sekitar dan rider tempatan hantar. Cuba di https://myriderku.com/', 'Tired of wondering what to eat and who can fetch it? Hunger doesn’t wait. Many of us know the feeling 🤍 On MYRIDERKU, order from nearby shops and a local rider delivers. Try https://myriderku.com/'];
  var kadEl = null, kadT = 0, sentuh = 0, akhir = {};
  ['pointerdown', 'keydown', 'submit'].forEach(function (n) { d.addEventListener(n, function (e) { sentuh = Date.now(); if (kadEl && n === 'pointerdown' && Date.now() - kadEl.__t > 400 && !kadEl.contains(e.target)) tutupKad(); }, true); });
  function tutupKad() { clearTimeout(kadT); if (kadEl) kadEl.remove(); kadEl = null; }
  function masuk() {
    if (g.MRAuth && g.MRAuth.open && !/vendor|rider/.test(location.pathname)) { g.MRAuth.open({ mode: 'masuk' }).catch(function () {}); return; }
    location.href = /vendor/.test(location.pathname) ? 'vendor.html' : /rider/.test(location.pathname) ? 'rider.html' : ADM ? 'admin.html' : 'customer.html';
  }
  function kad(o, asal) {
    tutupKad();
    var w = kadEl = d.createElement('div'), el = function (n, x, c) { var e = d.createElement(n); e.textContent = x; e.style.cssText = c || ''; return e; };
    w.id = 'mrkRalat'; w.setAttribute('role', 'status'); w.setAttribute('aria-live', 'assertive'); w.setAttribute('data-k', o.k); w.__t = Date.now();
    w.style.cssText = 'position:fixed;left:10px;right:10px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;max-width:460px;margin:0 auto;background:#fff;color:#2b1016;border:1.5px solid #f3c3b5;border-radius:18px;padding:14px 16px;box-shadow:0 12px 40px #0005;font:14.5px/1.45 system-ui,sans-serif;max-height:70vh;overflow:auto;text-align:left';
    var x = el('button', '✕', 'float:right;width:44px;height:44px;margin:-10px -12px 0 4px;border:0;background:none;color:#6b4a50;font-size:17px'); x.type = 'button'; x.setAttribute('aria-label', EN ? 'Close' : 'Tutup'); x.onclick = tutupKad;
    var p = el('div', '', 'margin-bottom:6px'); p.appendChild(el(o.f ? 'span' : 'b', o.p)); p.appendChild(d.createTextNode(' ' + o.a + ' ' + o.r));
    var aksi = o.b[1], c = el(aksi === 'wa' || aksi === 'kongsi' ? 'a' : 'button', o.b[0], 'display:block;box-sizing:border-box;width:100%;min-height:46px;margin-top:10px;padding:12px;border:0;border-radius:12px;background:#D3122A;color:#fff;font:800 15px/1.4 system-ui,sans-serif;text-align:center;text-decoration:none'); c.setAttribute('data-cta', aksi);
    if (aksi === 'kongsi') { c.href = 'https://wa.me/?text=' + encodeURIComponent(KONGSI[EN ? 1 : 0]); c.target = '_blank'; c.rel = 'noopener'; c.addEventListener('click', function () { setTimeout(tutupKad, 50); }); }
    else if (aksi === 'wa') { c.href = 'https://wa.me/601139900099?text=' + encodeURIComponent('Salam Admin MYRIDERKU 👋\n\nBoleh bantu saya sekejap? App memaparkan mesej ini: "' + String(asal).replace(/\S+@\S+/g, '…').replace(/\+?\d[\d\s-]{7,}\d/g, '…').slice(0, 160) + '"\n\nSaya tidak mahu tersilap langkah. Ramai pun pernah tersekat begini 🤍\n\nSaya terangkan di bawah supaya mudah disemak.\n\nPerkara yang berlaku: '); c.target = '_blank'; c.rel = 'noopener'; c.addEventListener('click', function () { setTimeout(tutupKad, 50); }); }
    else { c.type = 'button'; c.onclick = function () { tutupKad(); if (aksi === 'masuk') masuk(); }; }
    var fk = o.f ? el('b', o.f, 'display:block;margin-bottom:4px') : null;
    [x, el('b', o.h, 'display:block;font-size:17px;margin-bottom:6px;padding-top:2px'), p, fk, el('div', o.s), c].forEach(function (e) { if (e) w.appendChild(e); });
    d.body.appendChild(w); kadT = setTimeout(tutupKad, o.k === 'isi' ? 10000 : o.f ? 14000 : 20000);
  }

  /* ---------- 2) Skrin kosong: Hook → Problem → Agitate → Relatable (laci) → Solution → CTA ----------
     Mesej asal dikekalkan sebagai fakta. Butang: kongsi (WhatsApp), wa (tanya MYRIDERKU), halaman, atau tekan butang sedia ada (#…).
     Halaman Admin: mesej asal kekal sebagai status kerja; blokAdmin hanya menambah sapaan ringkas dan butang semak semula. */
  var KOSONG = {
    pesanan: { h: ['Perut mula berbunyi? 🍲', 'Nak makan apa hari ini? 😊'], p: 'Senarai pesanan anda masih kosong.', a: 'Kalau ditangguh sampai lapar sangat, memilih pun jadi serba tak kena.', r: 'Ramai pernah buka tutup peti sejuk berkali-kali 🤍', s: 'Lihat kedai yang buka berdekatan dan pesan bila anda sedia.', b: ['🏪 Lihat kedai', 'customer-shop.html'] },
    kedai: { h: ['Kedai kegemaran belum ada? 😋', 'Ada kedai sedap dekat rumah? 🏪'], p: 'Kami belum ada kedai untuk paparan ini.', a: 'Selagi tiada siapa mencadangkan, kedai itu mungkin tidak tahu jiran mahu memesan.', r: 'Ramai ada satu kedai yang selalu dirindui 🤍', s: 'Cadangkan kedai itu supaya boleh dijemput.', b: ['➕ Cadangkan kedai', 'kedai-dicari.html'] },
    order_r: { h: ['Sunyi sekejap? 🛵', 'Menunggu order seterusnya ☕'], p: 'Belum ada kerja untuk dipaparkan.', a: 'Masa menunggu boleh terasa panjang bila mengharapkan rezeki.', r: 'Ramai rider pernah duduk menunggu begini 🤍', s: 'Kekal Online. Sementara itu, beritahu jiran supaya lebih ramai tahu boleh memesan.', b: ['💬 Ajak jiran pesan', 'kongsi'] },
    order_v: { h: ['Dapur tenang hari ini? 🍳', 'Menunggu pelanggan pertama? 🌤️'], p: 'Belum ada pesanan atau permintaan di sini.', a: 'Stok yang menunggu terlalu lama boleh jadi rugi.', r: 'Ramai peniaga pernah menunggu dengan hati berdebar 🤍', s: 'Pastikan kedai BUKA, kemudian beritahu pelanggan tetap anda.', b: ['💬 Beritahu kawan', 'kongsi'] },
    produk: { h: ['Kedai masih menunggu menu pertama 🍽️', 'Apa jualan istimewa anda? ✨'], p: 'Belum ada produk dalam senarai.', a: 'Tanpa menu, pelanggan tidak tahu apa yang boleh dipesan.', r: 'Ramai peniaga bertangguh sebab sibuk di dapur 🤍', s: 'Tambah satu produk dahulu: nama, harga dan gambar.', b: ['➕ Tambah produk', '#addI'] },
    ulasan: { h: ['Bintang pertama belum tiba ⭐', 'Apa kata pelanggan nanti? 🤍'], p: 'Belum ada penilaian untuk dipaparkan.', a: 'Orang baharu selalunya teragak-agak bila belum ada maklum balas.', r: 'Setiap kedai dan rider bermula dari kosong 🤍', s: 'Teruskan layanan yang baik, dan ajak lebih ramai mencuba.', b: ['💬 Ajak kawan', 'kongsi'] },
    siaran: { h: ['Sunyi di sini… siapa mahu mula? 👋', 'Jadi yang pertama? 🌟'], p: 'Belum ada kongsian di ruang ini.', a: 'Kalau semua menunggu orang lain, ruang ini terus sepi.', r: 'Ramai pun malu pada mulanya 🤍', s: 'Ajak kawan dan jiran menyertai supaya ada teman berkongsi.', b: ['💬 Ajak kawan', 'kongsi'] },
    ganjaran: { h: ['Ganjaran pertama belum muncul 🌱', 'Belum mula berkongsi? 😊'], p: 'Belum ada rekod untuk dipaparkan.', a: 'Kalau pautan disimpan sahaja, tiada siapa tahu untuk mencubanya.', r: 'Ramai segan pada kali pertama berkongsi 🤍', s: 'Kongsi pautan anda kepada orang yang mungkin perlukannya.', b: ['💬 Kongsi sekarang', 'kongsi'] },
    slot: { h: ['Slot belum ada untuk pilihan ini 🗓️'], p: 'Tiada masa yang boleh dipilih di sini.', a: 'Kalau ditunggu sahaja, rancangan anda mungkin tergendala.', r: 'Ramai pernah terpaksa ubah jadual 🤍', s: 'Cuba hari lain, atau tanya kami.', b: ['💬 Tanya kami', 'wa'] },
    rekod: { h: ['Masih kosong, dan itu tidak mengapa 🤍', 'Belum ada apa-apa di sini 🌱'], p: 'Belum ada rekod untuk dipaparkan.', a: 'Kalau anda menjangka ada rekod, lebih baik disemak awal.', r: 'Ramai pun pernah tertanya, “eh, mana dia?” 🤍', s: 'Rekod muncul selepas ada aktiviti. Ragu-ragu? Tanya kami.', b: ['💬 Tanya kami', 'wa'] }
  };
  var KOSONG_EN = {
    pesanan: ['Getting hungry? 🍲', 'Your order list is empty.', 'Wait until you’re starving and choosing gets harder.', 'Many of us keep reopening the fridge 🤍', 'See the shops open nearby and order when ready.', '🏪 See shops'],
    kedai: ['Favourite shop missing? 😋', 'We have no shop to show here yet.', 'Until someone suggests it, the shop may not know you want to order.', 'Many of us have one shop we miss 🤍', 'Suggest it so it can be invited.', '➕ Suggest a shop'],
    slot: ['No slot for this choice 🗓️', 'There’s no time to pick here.', 'Your plan may stall if you only wait.', 'Many of us have had to reschedule 🤍', 'Try another day, or ask us.', '💬 Ask us'],
    rekod: ['Still empty, and that’s okay 🤍', 'No records to show yet.', 'If you expected one, it’s worth checking early.', 'We’ve all wondered where it went 🤍', 'Records appear after activity. Unsure? Ask us.', '💬 Ask us']
  };
  var POLA_KOSONG = [
    ['produk', /^belum ada produk( dalam kedai)?\b(?!.*berkomisen)|^tiada item menu/i],
    ['ganjaran', /ganjaran|rakan berdaftar|berkomisen|komisen produk/i],
    ['order_r', /^tiada order baru|^tiada tugas aktif|^belum ada order selesai|^tiada pesanan baharu berhampiran/i],
    ['order_v', /^tiada pesanan aktif|^belum ada permintaan\.|^belum ada parcel/i],
    ['pesanan', /pesanan (untuk dijejak|di telefon)|^belum ada pesanan —|^tiada pesanan dalam kategori/i],
    ['kedai', /^(belum ada|tiada) (kedai|perniagaan|titik ambil|barang untuk carian|produk ditemui|produk sepadan|juadah sepadan|pembekal)|kedai dibuka/i],
    ['ulasan', /^belum ada ulasan|^tiada penilaian lagi/i],
    ['siaran', /^belum ada (siaran|komen|kegiatan|pengikut|ahli|peserta|mata minggu|juara|video|lencana)/i],
    ['slot', /^tiada slot/i],
    ['rekod', /^(belum ada|tiada) (rekod|transaksi|notifikasi|mesej|alamat|maklumat bank|baucar|langganan|tuntutan|cabutan|set|hebahan|data)/i]
  ];
  function jenisKosong(t) {
    var s = String(t == null ? '' : t).trim().replace(/^[^A-Za-z0-9]+/, '');
    if (ADM || s.length > 120 || !/^(belum ada|tiada)\b/i.test(s)) return '';
    for (var i = 0; i < POLA_KOSONG.length; i++) if (POLA_KOSONG[i][1].test(s)) return POLA_KOSONG[i][0];
    return '';
  }
  var KCH = {};   /* satu versi bagi setiap lawatan: tidak berkelip bila senarai dilukis semula */
  function kisahKosong(k) {
    var K = KOSONG[k], E = EN && KOSONG_EN[k];
    var h = KCH[k] || (KCH[k] = pick('ks' + k, K.h));
    return E ? { h: E[0], p: E[1], a: E[2], r: E[3], s: E[4], b: [E[5], K.b[1]] } : { h: h, p: K.p, a: K.a, r: K.r, s: K.s, b: K.b };
  }
  function blok(el) {
    var t = el.textContent, k = jenisKosong(t); if (!k) return;
    var kotak = el;
    if (/^(B|STRONG|SPAN)$/.test(el.tagName)) { kotak = el.parentElement; if (!kotak || !/empty|card|mut|vp-/.test(kotak.className)) return; }
    else if (!/^(DIV|P)$/.test(el.tagName)) return;
    if (kotak.querySelector('[data-ks]') || el.closest(TOAST) || el.closest('#mrkRalat,button,a,label,td,select,summary')) return;
    var o = kisahKosong(k), aksi = o.b[1];
    if (aksi.charAt(0) === '#' && !d.querySelector(aksi)) return;
    var mk = function (n, x, c) { var e = d.createElement(n); e.textContent = x; e.style.cssText = c || ''; e.setAttribute('data-ks', k); return e; };
    var hk = mk('div', o.h, 'font-weight:800;font-size:16px;margin:0 0 4px;color:#2b1016');
    var laci = mk('details', '', 'margin:8px auto 0;font-size:13.5px;color:#55414a'), sm = mk('summary', EN ? 'Why it matters' : 'Kenapa ini penting?', 'cursor:pointer;min-height:44px;display:list-item;padding-top:12px;box-sizing:border-box;font-weight:700');
    laci.appendChild(sm); laci.appendChild(mk('div', o.p + ' ' + o.a + ' ' + o.r, 'padding:4px 0'));
    var sol = mk('div', o.s, 'font-size:14px;margin:6px 0;color:#2b1016');
    var link = aksi !== 'kongsi' && aksi !== 'wa' && aksi.charAt(0) !== '#';
    var c = mk(aksi.charAt(0) === '#' ? 'button' : 'a', o.b[0], 'display:inline-block;box-sizing:border-box;min-height:44px;padding:11px 18px;border-radius:12px;border:1.5px solid #D3122A;background:#fff;color:#D3122A;font:800 14px/1.4 system-ui,sans-serif;text-decoration:none;cursor:pointer');
    c.setAttribute('data-cta', aksi);
    if (aksi === 'kongsi') { c.href = 'https://wa.me/?text=' + encodeURIComponent(KONGSI[EN ? 1 : 0]); c.target = '_blank'; c.rel = 'noopener'; }
    else if (aksi === 'wa') { c.href = 'https://wa.me/601139900099?text=' + encodeURIComponent('Salam Admin MYRIDERKU 👋 Boleh bantu saya semak? Ruangan ini masih kosong: "' + t.trim().slice(0, 100) + '"'); c.target = '_blank'; c.rel = 'noopener'; }
    else if (link) c.href = aksi;
    else { c.type = 'button'; c.onclick = function (e) { e.preventDefault(); var x = d.querySelector(aksi); if (x) x.click(); }; }
    kotak.insertBefore(hk, kotak.firstChild); [laci, sol, c].forEach(function (e) { kotak.appendChild(e); });
  }

  /* ---------- 2b) Borang: Hook (baris tertutup) → Problem → Agitate → Relatable (laci) → Solution → CTA ----------
     CTA ialah butang hantar/simpan borang itu sendiri (tiada butang tambahan). Medan, nilai dan logik borang tidak diubah.
     [butang, halaman ('' = mana-mana), hook|hook, masalah, kesan, jalan keluar] */
  var BORANG = [
    ['#saveCustomerProfile', '', 'Rider susah cari rumah anda? 🏠|Sekali isi, lain kali lebih mudah 😊', 'Alamat dan nombor yang tidak lengkap menyukarkan penghantaran.', 'Makanan boleh sejuk sementara rider mencari.', 'Isi nama, telefon dan alamat dengan tanda yang mudah dikenali.'],
    ['#akfS', '', 'Nama dan nombor anda masih betul? 📱|Jom kemas kini sekejap ✨', 'Maklumat lama boleh menyebabkan orang sukar menghubungi anda.', 'Panggilan penting boleh terlepas.', 'Semak maklumat anda.'],
    ['#phS', '', 'Rider selalu tersasar? 📍|Pintu rumah susah dijumpai? 🚪', 'Pin peta sahaja kadang-kadang tidak cukup.', 'Anda terpaksa menunggu dan menjawab panggilan berulang.', 'Tulis petunjuk pendek, contohnya warna pagar atau bangunan berdekatan.'],
    ['#go', 'bank', 'Wang anda nak dihantar ke mana? 🏦|Akaun bank sudah disahkan? 🤍', 'Tanpa maklumat bank yang disahkan, pengeluaran belum boleh dibuat.', 'Ejaan atau nombor yang tersilap melambatkan urusan.', 'Salin nombor akaun terus daripada app bank dan semak nama pemilik.'],
    ['#go', 'pengeluaran', 'Nak keluarkan hasil titik peluh anda? 💰|Baki dah boleh dikeluarkan? 😊', 'Permohonan perlukan jumlah yang betul dan akaun bank yang disahkan.', 'Permohonan yang tersilap perlu dibuat semula.', 'Semak jumlah dan akaun bank anda.'],
    ['#save1', '', 'Pelanggan nak tahu siapa yang datang 🪪|Selangkah ke arah dipercayai 🤍', 'Identiti Rider perlu disahkan.', 'Selagi belum lengkap, semakan tidak boleh bermula.', 'Isi ikut dokumen asal anda. Baca notis privasi di halaman ini.', '#s1'],   // [6] = bahagian pertama borang berbilang kad
    ['#cGo', '', 'Ada idea untuk MYRIDERKU? 💡|Ada yang boleh kami baiki? 🤍', 'Kami tidak nampak semua yang anda alami.', 'Kalau didiamkan, masalah yang sama boleh berulang.', 'Tulis apa yang berlaku dan apa yang anda harapkan.'],
    ['#tnGo', '', 'Ada yang tak kena dengan pesanan? 🤍|Jom kita semak bersama 🔎', 'Tanpa butiran, sukar untuk kami menyemak apa yang berlaku.', 'Lama dibiarkan, bukti semakin susah dicari.', 'Sertakan nombor pesanan, cerita ringkas dan gambar jika ada.'],
    ['#sS', '', 'Kedai kegemaran belum ada? 😋|Nak jiran anda dikenali ramai? 🏪', 'Kami tidak tahu kedai mana yang anda rindukan.', 'Tanpa cadangan, kedai itu mungkin tidak pernah dijemput.', 'Isi nama kedai dan kawasannya.'],
    ['#pkGo', '', 'Majlis dah dekat? 🍱|Nak jamu ramai tanpa penat? 🤍', 'Kedai perlu tahu tarikh, bilangan dan menu lebih awal.', 'Lewat bertanya, tarikh anda mungkin sudah diambil.', 'Isi tarikh, masa, bilangan pax dan menu.'],
    ['#svGo', '', 'Rumah perlukan bantuan? 🛠️|Kerja rumah tertangguh? 😅', 'Penyedia perlu tahu kerja, tempat dan masa.', 'Kerosakan kecil boleh jadi lebih besar.', 'Terangkan kerja, alamat dan masa yang sesuai.'],
    ['#rvGo', '', 'Macam mana rasanya tadi? ⭐|Sepatah kata anda bermakna 🤍', 'Kedai tidak tahu apa yang baik jika semua diam.', 'Orang lain pula teragak-agak memilih.', 'Beri bintang dan cerita yang jujur.'],
    ['#rs', '', 'Perjalanan tadi okey? ⭐|Rider pun nak dengar 🤍', 'Tanpa penilaian, usaha yang baik mudah berlalu begitu sahaja.', 'Masalah yang sama boleh berulang kepada orang lain.', 'Beri penilaian yang jujur.'],
    ['#mpcGo', '', 'Bagaimana kedai tadi, Rider? 🏪|Kongsi pengalaman ambil barang 🤍', 'Kedai tidak tahu apa yang dirasai Rider di kaunter.', 'Menunggu yang sama boleh berulang.', 'Beri penilaian yang jujur.'],
    ['#cPost', '', 'Ada cerita nak kongsi? ✍️|Jiran mahu dengar 🤍', 'Perkara baik di sekitar anda belum diketahui orang.', 'Ruang yang sepi membuat ramai malas singgah.', 'Tulis dengan sopan. Jangan letak maklumat peribadi orang lain.'],
    ['#eBtn', '', 'Nak kumpulkan jiran? 🤝|Ada aktiviti di kawasan anda? 🌿', 'Orang tidak boleh hadir kalau tidak tahu.', 'Niat baik boleh tergendala kerana kurang peserta.', 'Isi nama, masa dan tempat dengan jelas.'],
    ['#rGo', '', 'Pesanan tadi memuaskan? 📸|Tunjuk apa yang anda dapat 🤍', 'Orang lain tidak nampak apa yang anda rasai.', 'Kedai yang bagus boleh terus tidak dikenali.', 'Kongsi ulasan jujur dan gambar sebenar.'],
    ['#fGo', '', 'Barang elok tersimpan lama? 📦|Jadikan barang lama rezeki baharu 💰', 'Pembeli tidak tahu anda mahu menjualnya.', 'Semakin lama disimpan, semakin susut nilainya.', 'Letak gambar sebenar, keadaan barang dan harga.'],
    ['#ejGo', '', 'Nak pembeli lebih yakin? 🏅|Mahu tambah kepercayaan? 🤍', 'Pembeli sukar menilai penjual yang tidak dikenali.', 'Pertanyaan boleh terhenti di situ.', 'Isi maklumat yang diminta untuk semakan.'],
    ['#dGo', '', 'Ada stok untuk peniaga? 🏭|Nak bekalkan kedai sekitar? 📦', 'Peniaga tidak tahu anda boleh membekal.', 'Peluang boleh pergi kepada pembekal yang lebih jauh.', 'Isi maklumat perniagaan untuk semakan.'],
    ['#qGo', '', 'Stok susah dicari? 🔎|Nak harga daripada pembekal? 🤝', 'Pembekal tidak tahu apa yang anda perlukan.', 'Stok habis boleh bermakna jualan terlepas.', 'Nyatakan barang, kuantiti dan masa diperlukan.'],
    ['#pGo', '', 'Ada kemahiran? Kongsikan 🛠️|Jiran mungkin perlukan anda 🤍', 'Orang tidak tahu anda menawarkan servis.', 'Kemahiran yang tersimpan tidak membawa hasil.', 'Isi maklumat servis dengan jujur untuk semakan.'],
    ['#iGo', '', 'Orang nak tahu apa yang anda tawarkan ✨|Lengkapkan sebelum pelanggan tertanya 😊', 'Maklumat yang kurang membuat orang ragu.', 'Soalan berulang memakan masa anda.', 'Isi nama, harga dan penerangan yang jelas.'],
    ['#msv', '', 'Menu yang jelas buat orang lapar 🍲|Tunjukkan air tangan anda ✨', 'Tanpa nama, harga dan gambar, pelanggan sukar memilih.', 'Mereka mungkin tutup app tanpa memesan.', 'Isi nama, harga dan gambar sebenar produk.'],
    ['#ssave', '', 'Kedai anda mudah dijumpai? 📍|Kemas kedai sekejap ✨', 'Tetapan yang lama boleh mengelirukan pelanggan dan rider.', 'Pesanan boleh tersasar atau tidak jadi.', 'Semak maklumat kedai anda.'],
    ['#sgGo', '', 'Ada menu baharu hari ini? 📣|Pelanggan setia mahu tahu 🤍', 'Mereka tidak tahu apa yang anda masak hari ini.', 'Makanan sedap boleh tinggal tidak terjual.', 'Tulis pendek dan jujur.'],
    ['#cpGo', '', 'Nak pelanggan datang lagi? 🎟️|Hargai pelanggan setia 🤍', 'Pelanggan lama mudah terlupa tanpa sebab untuk kembali.', 'Setiap kali perlu mencari pelanggan baharu.', 'Tetapkan ganjaran yang anda mampu tunaikan.'],
    ['#bzSv', '', 'Gerai anda di mana? 🏮|Biar orang jumpa gerai anda 📍', 'Orang tidak tahu tapak dan juadah anda.', 'Juadah boleh berbaki di hujung hari.', 'Isi tapak gerai dan juadah.'],
    ['#wtSave', '', 'Bila kedai anda buka? ⏰|Elak pelanggan kecewa 🤍', 'Waktu yang tidak tepat membuat orang memesan ketika anda tiada.', 'Pesanan ditolak mengecewakan kedua-dua pihak.', 'Tetapkan waktu buka dan hari cuti sebenar.'],
    ['#mpSv', '', 'Pelanggan jauh pun nak merasa 📦|Nak pos ke tempat lain? ✉️', 'Tanpa tetapan pos, mereka tidak boleh memesan secara pos.', 'Permintaan dari jauh boleh terlepas.', 'Isi tetapan pos dengan teliti.'],
    ['#tkGo', '', 'Kedai anda boleh bantu jiran 🤝|Ada ruang simpan parcel? 📦', 'Ramai tiada di rumah ketika barang sampai.', 'Penghantaran boleh tergendala.', 'Isi maklumat untuk memohon jadi Titik Ambil.'],
    ['#bGo', '', 'Nak jual banyak sekali gus? 👥|Ajak jiran beli bersama 🤍', 'Tawaran belum wujud untuk disertai.', 'Stok lebih boleh tinggal begitu sahaja.', 'Tetapkan barang, sasaran dan tempoh yang anda mampu penuhi.'],
    ['#vdGo', '', 'Video anda dah siap? 🎬|Tunjukkan hasil anda ✨', 'Video belum boleh disemak selagi belum dihantar.', 'Usaha merakam tinggal dalam telefon sahaja.', 'Tampal pautan video yang betul.'],
    ['#ulGo', '', 'Selalu terlupa sampai lapar? ⏰|Nak diingatkan? 🤍', 'Hari sibuk membuat masa makan terlepas.', 'Bila teringat, pilihan sudah tinggal sikit.', 'Pilih masa peringatan.'],
    ['#cbSave', '', 'Penat pilih semula setiap kali? 🍱|Simpan set kegemaran ✨', 'Pilihan sama perlu dicari berulang kali.', 'Masa rehat habis untuk memilih.', 'Namakan set anda.'],
    ['#go', 'ulasan', 'Nak pelanggan tinggalkan ulasan? ⭐|Mudahkan mereka memberi kata 🤍', 'Pelanggan malas mencari halaman ulasan.', 'Kedai bagus kekal dengan sedikit ulasan.', 'Isi maklumat kedai untuk jana pelekat QR.']
  ];
  /* Kad ajakan: [butang/pautan, halaman, hook|hook, masalah, kesan, jalan keluar]. CTA = butang ajakan itu sendiri. */
  var AJAK = [
    ['a[href^="kedai-dicari.html?as=customer"]', 'customer-shop', 'Kedai jenis ini kurang di kawasan anda? 🔎|Tahu kedai sedap yang belum masuk? 😋', 'Kedai itu belum boleh dipesan di sini.', 'Selagi tiada siapa menjemput, kedai itu mungkin tidak tahu ada peluang ini.', 'Jemput mereka dengan mesej siap dari telefon anda sendiri.'],
    ['#jnC a[href="kedai-dicari.html"]', 'customer-shop', 'Kedai yang anda cari tiada? 😔|Rindu satu kedai? 🤍', 'Kedai itu belum disenaraikan.', 'Anda terpaksa keluar sendiri atau melupakannya.', 'Jemput kedai itu dengan mesej siap.'],
    ['a[href="kedai-dicari.html"]', 'customer-track', 'Sambil menunggu, ingat satu kedai? 🏪|Ada kedai kegemaran lain? 😋', 'Ada kedai yang anda suka belum ada di sini.', 'Lain kali anda mungkin terpaksa keluar membelinya sendiri.', 'Jemput mereka dari telefon anda.'],
    ['#notif', '', 'Takut terlepas rider sampai? 🔔|Tak payah asyik buka skrin 🤍', 'Status pesanan hanya nampak bila halaman dibuka.', 'Rider mungkin menunggu di luar tanpa anda sedar.', 'Hidupkan notifikasi untuk dimaklumkan.'],
    ['#pushOn', 'komuniti', 'Selalu ketinggalan berita jiran? 📲|Nak tahu bila ada yang balas? 🤍', 'Aktiviti baharu tidak diketahui sehingga anda buka app.', 'Ajakan dan balasan boleh terlepas.', 'Hidupkan notifikasi pada telefon ini.'],
    ['#tInv', 'komuniti', 'Pasukan lebih seronok bersama 👥|Siapa lagi patut join? 🤝', 'Pasukan yang kecil kurang meriah.', 'Kawan anda mungkin tidak tahu tentang pasukan ini.', 'Jemput kawan dengan pautan pasukan.'],
    ['.ct a[href="pembimbing.html"]', '', 'Kenal orang yang patut ada di sini? 🤝|Nak bantu kawan cari rezeki? 🛵', 'Mereka belum tahu cara menyertai.', 'Peluang boleh berlalu sementara mereka mencari.', 'Buka halaman Affiliate dan kongsi pautan anda.'],
    ['a[href="rider.html"]', 'jana', 'Masa lapang terbuang? 🛵|Ada motor, ada masa? 🤍', 'Kerja yang ikut masa sendiri susah dicari.', 'Masa berlalu sedangkan keperluan rumah tetap ada.', 'Daftar sebagai Rider dan lengkapkan pengesahan.'],
    ['a[href="vendor.html"]', 'jana', 'Jualan hanya harap orang lalu? 🏪|Masakan anda patut dikenali 🍲', 'Ramai jiran tidak tahu kedai anda menerima pesanan.', 'Stok boleh berbaki di hujung hari.', 'Daftar kedai dan susun menu anda.'],
    ['#go', 'jemput', 'Jiran sedang mencari kedai anda 🤍|Pelanggan sekitar menunggu 🏪', 'Mereka belum dapat memesan kedai anda dalam app ini.', 'Permintaan itu boleh beralih ke tempat lain.', 'Daftar kedai dan susun menu anda.'],
    ['.go a[href="customer-shop.html"]', 'selamat', 'Lapar tapi malas keluar? 🍱|Nak sokong jiran? 🤍', 'Keluar beli sendiri memakan masa dan tenaga.', 'Kadang-kadang akhirnya makan lewat.', 'Lihat kedai berdekatan dan pesan.'],
    ['[data-sy="buka"]', '', 'Keluarga risau bila anda lewat? 🛡️|Nak keluarga tenang? 🤍', 'Mereka tidak tahu anda masih selamat di jalan.', 'Panggilan berulang boleh mengganggu anda semasa menunggang.', 'Mula kongsi syif. Butiran pelanggan tidak dikongsi.'],
    ['#editP', 'vendor', 'Kedai anda sudah kemas di mata pelanggan? 🏪|Bila kali terakhir semak profil kedai? 🤍', 'Maklumat lama boleh mengelirukan pelanggan.', 'Mereka mungkin ragu lalu tidak jadi memesan.', 'Semak profil, promosi, tema dan bunyi notifikasi di bawah.'],
    ['#pendB', 'rider', 'Selangkah lagi ke order pertama 🪪|Jom siapkan pengesahan 🤍', 'Pengesahan identiti belum selesai.', 'Selagi belum lulus, pesanan belum boleh diterima.', 'Lengkapkan maklumat asli dan gambar dokumen.']
  ];
  var HK = {};
  function ajakan() {
    AJAK.forEach(function (A, i) {
      if (A[1] && !new RegExp('/' + A[1] + '(\\.html)?$').test(location.pathname)) return;
      [].forEach.call(d.querySelectorAll(A[0]), function (b) {
        if (b.closest('.hide,[hidden]')) return;
        var c = b.closest('.card,.ps-card,.mpc-card,section') || b.parentElement; if (!c || c.querySelector('[data-bk]')) return;
        var m = b; while (m.parentElement && m.parentElement !== c) m = m.parentElement;
        pasang(c, m, 'a' + i, A[2], A[3], A[4], A[5]);
      });
    });
  }
  function pasang(c, m, id, hook, p, a, sol) {   // blok: Hook (tertutup) · laci P-A-R · Solution · (CTA = elemen m yang menyusul)
    var mk = function (n, x, st) { var e = d.createElement(n); e.textContent = x; e.style.cssText = st || ''; return e; };
    var w = mk('div', '', 'display:block;width:100%;flex-basis:100%;grid-column:1/-1;box-sizing:border-box;margin:4px 0 12px;padding:4px 12px 10px;background:#FFF6F3;border:1px solid #f3c3b5;border-radius:14px;color:#2b1016;font:14px/1.45 system-ui,sans-serif;text-align:left'); w.setAttribute('data-bk', id);
    var laci = mk('details', ''), sm = mk('summary', HK[id] || (HK[id] = pick('bh' + id, hook.split('|'))), 'cursor:pointer;min-height:44px;padding-top:11px;box-sizing:border-box;font-weight:800;font-size:15px');
    laci.appendChild(sm); laci.appendChild(mk('div', p + ' ' + a + ' ' + pick('rasa', RASA), 'padding:2px 0 6px;color:#55414a'));
    w.appendChild(laci); w.appendChild(mk('div', sol));
    c.insertBefore(w, m);
  }
  function borang(root) {
    if (ADM || EN) return;
    ajakan();
    BORANG.forEach(function (B, i) {
      if (B[1] && !new RegExp('/' + B[1] + '(\\.html)?$').test(location.pathname)) return;
      var b = (root || d).querySelector(B[0]); if (!b) return;
      var f = 'input:not([type=hidden]),textarea,select', c = B[6] && d.querySelector(B[6]);
      if (!c || !c.querySelector(f)) c = b.parentElement;
      while (c && c !== d.body && !c.querySelector(f)) c = c.parentElement;
      if (!c || c === d.body || c.querySelector(':scope [data-bk="' + i + '"]')) return;
      var m = (B[0] === '#saveCustomerProfile' && c.querySelector('#name')) || c.querySelector(f); while (m && m.parentElement !== c) m = m.parentElement; if (!m) return;
      while (m.previousElementSibling && m.previousElementSibling.tagName === 'LABEL') m = m.previousElementSibling;
      var label = String(b.textContent || '').replace(/\s+/g, ' ').trim();
      pasang(c, m, i, B[2], B[3], B[4], B[5] + (label && label.length <= 48 && B[0] !== '#saveCustomerProfile' ? ' Kemudian tekan “' + label + '”.' : ''));
    });
  }

  /* ---------- 3) Sapaan log masuk & daftar ---------- */
  var peranan = /vendor/.test(location.pathname) ? 'v' : /rider/.test(location.pathname) ? 'r' : '';
  var SAMBUT = {
    v: {
      login: [['Selamat ' + waktu + ', kawan peniaga 🤍', 'Pelanggan di sekitar anda mungkin sedang mencari kedai seperti anda. Log masuk, dan kita teruskan rezeki hari ini bersama.'],
        ['Rindu kedai anda! 🏪', 'Jiran-jiran mungkin sedang lapar sekarang. Log masuk, dan buka pintu kedai anda kepada mereka.'],
        ['Selamat kembali 🤍', 'Setiap pesanan ialah rezeki dan sokongan jiran. Log masuk untuk teruskan.']],
      reg: [['Kedai anda layak dikenali lebih ramai orang 🏪', 'Ramai peniaga kecil bergantung pada pelanggan yang lalu-lalang sahaja. Bila hari hujan atau sunyi, jualan terus jatuh, dan penat lelah terasa sia-sia. Kami faham, kerana ramai yang pernah lalui.', 'Di MYRIDERKU, jiran sekitar boleh pesan dari kedai anda dan Rider tempatan menghantarnya. Isi maklumat di bawah, dan kita mula bersama 🤍'],
        ['Hasil air tangan anda patut sampai ke lebih banyak rumah 🍲', 'Masakan sedap, tapi pelanggan tidak tahu kedai anda wujud. Hari demi hari, stok berbaki dan modal tersekat. Ramai peniaga rasa begini, dan anda tidak keseorangan.', 'MYRIDERKU menghubungkan kedai anda dengan jiran sekitar, dan Rider tempatan menghantar ke pintu mereka. Isi maklumat di bawah untuk bermula 🤍']]
    },
    r: {
      login: [['Selamat ' + waktu + ', wira jalan raya 🛵', 'Pesanan di kawasan anda mungkin sedang menunggu. Log masuk, dan mula bila anda bersedia. Jaga keselamatan ya 🤍'],
        ['Rindu anda! 🤍', 'Jiran-jiran sedang menunggu pesanan mereka. Log masuk bila anda bersedia, dan pandu dengan berhati-hati.'],
        ['Selamat kembali 🛵', 'Setiap penghantaran anda membawa senyuman ke rumah orang. Log masuk untuk teruskan.']],
      reg: [['Nak pendapatan tambahan ikut masa sendiri? 🛵', 'Kos hidup makin naik, tapi pendapatan tak selalu cukup untuk semua keperluan keluarga. Bila hujung bulan tiba, rasa tertekan. Ramai yang rasa begini, dan anda tidak keseorangan.', 'Jadi Rider MYRIDERKU: hantar pesanan di kawasan sendiri, dan buka atau tutup kerja bila-bila masa. Isi maklumat di bawah, dan kami bimbing anda langkah demi langkah 🤍'],
        ['Masa lapang anda boleh jadi rezeki keluarga 🤍', 'Ada masa terluang, tapi tiada kerja yang fleksibel. Peluang berlalu begitu sahaja, sedangkan keperluan rumah tidak menunggu. Ramai antara kita pernah berada di situ.', 'Sebagai Rider MYRIDERKU, anda pilih bila mahu bekerja, di kawasan sendiri. Isi maklumat di bawah untuk bermula 🛵']]
    }
  };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function sambut() {
    var S = SAMBUT[peranan], box = d.getElementById('sambut'); if (!S || !box || box.__lb) return; box.__lb = 1;
    var L = box.querySelector('[data-m="login"]'), R = box.querySelector('[data-m="reg"]'), a, b;
    if (L) { a = pick(peranan + 'L', S.login); L.innerHTML = '<b>' + esc(a[0]) + '</b><p>' + esc(a[1]) + '</p>'; }
    if (R) { b = pick(peranan + 'R', S.reg); R.innerHTML = '<b>' + esc(b[0]) + '</b><p>' + esc(b[1]) + '</p><p>' + esc(b[2]) + '</p>'; }
  }

  /* ---------- Pemasangan ---------- */
  var oa = g.alert; g.alert = function (m) { return oa.call(g, lembut(m)); };
  var TOAST = '#toast,.toast,.mrp-toast,.ntoast,.bo-toast,[id$="Toast"]';
  function toast(el) {
    if (!el || el.nodeType !== 1 || !el.matches || !el.matches(TOAST)) return;
    var t = el.textContent; if (!t || t === el.__lb) return;
    if (el.__sor) { el.style.visibility = ''; el.__sor = 0; }
    var o = kisah(t);
    if (!o) {
      var j = jaya(t), J = kisahJaya(t, j);
      if (kadEl) tutupKad();
      el.__lb = J ? J.h + ' ' + J.f : j ? ringkas(t) : t; if (el.__lb !== t) el.textContent = el.__lb;
      if (J && Date.now() - sentuh <= 15000 && sekaliSesi(J.k)) { el.__sor = 1; el.style.visibility = 'hidden'; kad(J, t); }
      return;
    }
    var kini = Date.now(), n = o.h + (/[a-z]$/i.test(o.h) ? '.' : '') + ' ' + o.p;
    el.__lb = n; el.textContent = n;
    if (kini - sentuh > 15000 || kini - (akhir[o.k + o.p] || 0) < 5000) return;   // ralat latar atau berulang: toast ringkas sahaja, kad tidak mengganggu
    akhir[o.k + o.p] = kini; el.__sor = 1; el.style.visibility = 'hidden'; kad(o, t);
  }
  /* Admin: senarai kosong → sapaan ringkas untuk setiap ruang; satu kisah + butang "Semak semula" sahaja bagi setiap halaman. */
  var KOSONG_ADM = {
    kerja: { h: ['Tiada yang menunggu dalam senarai ini ☕', 'Ruang ini tenang buat masa ini 🤍', 'Boleh tarik nafas sekejap 🌿'], p: 'Senarai ini kosong mengikut data yang baru dimuatkan.', a: 'Perkara baharu boleh masuk bila-bila masa, dan orang yang menunggu jawapan mudah rasa dilupakan.', r: 'Ramai yang menjaga orang lain terlupa berehat 🤍', s: 'Rehat sekejap, kemudian semak semula.' },
    mula: { h: ['Belum bermula lagi, dan itu tidak mengapa 🌱', 'Yang pertama akan muncul di sini 🌤️', 'Ruang ini menunggu cerita pertamanya 🤍'], p: 'Belum ada data untuk dipaparkan.', a: 'Kalau anda menjangka sudah ada, lebih baik disemak awal.', r: 'Setiap perkara besar bermula dari kosong 🤍', s: 'Data muncul selepas ada aktiviti. Semak semula nanti.' }
  };
  function jenisAdmin(t) {
    var s = String(t == null ? '' : t).trim().replace(/^[^A-Za-z0-9]+/, '');
    if (s.length > 90 || !/^(tiada|belum ada)\b/i.test(s)) return '';
    if (/^belum ada (penggunaan|produk|peserta|undian|hebahan|kedai|pembeli|siaran|kegiatan|lencana|pengguna|cuti)/i.test(s)) return 'mula';
    return /^tiada (perkara|laporan|permohonan|bendera|aduan|ganjaran|iklan|maklum balas|bayaran (menunggu|perlu)|video menunggu|kerja tertunggak|tindakan)\b(?!.*(tapisan|carian|sepadan))/i.test(s) ? 'kerja' : '';
  }
  function blokAdmin(el) {
    var k = jenisAdmin(el.textContent);
    if (!k || !/^(DIV|P)$/.test(el.tagName) || el.children.length || !/empty|mut|card/.test(el.className) || el.closest(TOAST) || el.closest('#mrkRalat,button,a,label,td,select,summary')) return;
    var K = KOSONG_ADM[k], mk = function (n, x, c) { var e = d.createElement(n); e.textContent = x; e.style.cssText = c || ''; e.setAttribute('data-ks', 'adm'); return e; };
    var hk = mk('div', KCH['a' + k] || (KCH['a' + k] = pick('ka' + k, K.h)), 'font-weight:700;margin-top:4px'); el.appendChild(hk);
    if (d.querySelector('[data-cta="semak"]')) return;
    var laci = mk('details', '', 'margin-top:4px'); laci.appendChild(mk('summary', 'Kenapa semak semula?', 'cursor:pointer;min-height:44px;padding-top:12px;box-sizing:border-box;font-weight:700')); laci.appendChild(mk('div', K.p + ' ' + K.a + ' ' + K.r + ' ' + K.s, 'padding:4px 0'));
    var c = mk('button', '🔄 Semak semula', 'min-height:44px;margin-top:6px;padding:10px 16px;border-radius:12px;border:1.5px solid #D3122A;background:#fff;color:#D3122A;font:800 14px/1.4 system-ui,sans-serif;cursor:pointer');
    c.type = 'button'; c.setAttribute('data-cta', 'semak');
    c.onclick = function () {
      var kotor = [].some.call(d.querySelectorAll('textarea,input:not([type=checkbox]):not([type=radio]):not([type=hidden])'), function (x) { return x.offsetParent && x.value && x.value !== x.defaultValue; });
      if (!kotor || confirm('Ada maklumat yang belum disimpan di halaman ini. Muat semula juga?')) location.reload();
    };
    el.appendChild(laci); el.appendChild(c);
  }
  /* Ralat dalam ruang borang/senarai (.er, .err) atau kod teknikal yang terdedah di mana-mana teks → kisah penuh di tempat yang sama */
  var RUANG = '.er,.err,[role="alert"]', TEK = /^(⚠️ |Tidak dapat memuatkan: |Gagal: |Ralat: )?(Sambungan ke pelayan MYRIDERKU gagal\. Semak internet dan cuba lagi\.|internal|HTTP \d+|Failed to fetch|Load failed|(Sila l|L)og masuk( dahulu)?\.|permission[-_]denied)$/i;
  function sebaris(el, tek) {
    if (!el || el.nodeType !== 1 || el.childNodes.length !== 1 || el.firstChild.nodeType !== 3 || /^(SCRIPT|STYLE|TEXTAREA|OPTION|BUTTON|A)$/.test(el.tagName)) return;
    if (el.closest(TOAST) || el.closest('#mrkRalat')) return;
    var t = el.textContent; if (t === el.__lb || !(tek ? (TEK.test(t.trim()) || (!g.firebase && SDK.test(t.trim()))) : el.matches(RUANG))) return;
    if (!g.firebase && SDK.test(t.trim()) && /^(SPAN|SMALL|B)$/.test(el.tagName)) { el.textContent = el.__lb = EN ? 'Slow connection. Please try again shortly 🤍' : 'Internet perlahan. Cuba sebentar lagi ya 🤍'; return; }   // ruang sempit: ayat pendek
    var o = kisah(t), J = !o && jaya(t) === 'emel' ? kisahJaya(t, 'emel') : null; if (!o && !J) return; el.__lb = o ? ayat(o) : J.h + ' ' + J.f + ' ' + J.r + ' ' + J.s; el.textContent = el.__lb;
  }
  function kosong(root) {
    var w = d.createTreeWalker(root || d.body, NodeFilter.SHOW_TEXT, null), n, L = [];
    while ((n = w.nextNode())) {
      var v = n.nodeValue; if (v && v.length < 270 && v.trim()) { sebaris(n.parentElement); if (v.length < 100) sebaris(n.parentElement, 1); }
      if (v && v.length <= 120 && /Tiada|Belum ada/.test(v) && n.parentElement && !n.parentElement.hasAttribute('data-ks')) L.push(n.parentElement);
    }
    L.forEach(ADM ? blokAdmin : blok);   // selepas pusingan selesai: DOM tidak diubah semasa TreeWalker berjalan
  }
  var tm = 0;
  function mula() {
    sambut(); kosong(); borang(); [2000, 5000].forEach(function (ms) { setTimeout(borang, ms); });
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        var el = m.type === 'characterData' ? m.target.parentElement : m.target;
        toast(el); if (el && el.closest) toast(el.closest(TOAST)); sebaris(el);
        [].forEach.call(m.addedNodes || [], function (x) { if (x.nodeType === 1) { toast(x); [].forEach.call(x.querySelectorAll ? x.querySelectorAll(TOAST) : [], toast); } });
      });
      clearTimeout(tm); tm = setTimeout(function () { sambut(); kosong(); borang(); }, 300);
    }).observe(d.body, { childList: true, subtree: true, characterData: true });
  }
  if (d.body) mula(); else d.addEventListener('DOMContentLoaded', mula);
  /* 📶 Internet lemah: enjin app gagal dimuat → jangan biarkan "Memuatkan…" selama-lamanya. Beri ayat mesra dan butang Cuba lagi. */
  function tersangkut() {
    if (g.firebase || !d.querySelector('script[src*="firebasejs"]') || d.getElementById('mrkSangkut')) return;
    var w = d.createTreeWalker(d.body, NodeFilter.SHOW_TEXT, null), n, L = [];
    while ((n = w.nextNode())) { var e = n.parentElement; if (/^\s*(Memuat|Loading)/.test(n.nodeValue) && e && !/^(SCRIPT|STYLE|OPTION|BUTTON)$/.test(e.tagName) && e.childNodes.length === 1 && e.offsetWidth > 180) L.push(e); }
    if (!L.length) return;
    var o = kisah('Failed to fetch', 'net'), b = d.createElement('button');
    L[0].textContent = o.h + (/[.!?]$/.test(o.h) ? ' ' : '. ') + (EN ? 'This page hasn’t finished loading. It happens to all of us 🤍 Check your data or Wi-Fi, then try again.' : 'Halaman ini belum sempat dimuat. Semua orang pernah mengalaminya 🤍 Semak data atau Wi-Fi, kemudian cuba lagi ya.');
    b.id = 'mrkSangkut'; b.type = 'button'; b.textContent = EN ? 'Try again' : 'Cuba lagi'; b.onclick = function () { b.disabled = true; location.reload(); };
    b.style.cssText = 'display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;margin:12px 0 0;border:0;border-radius:14px;background:#C8102E;color:#fff;font:800 15px Inter,system-ui,sans-serif;cursor:pointer';
    L[0].appendChild(b); L.slice(1).forEach(function (e) { e.textContent = EN ? 'Not loaded yet' : 'Belum dimuat'; });
  }
  if (d.readyState === 'complete') setTimeout(tersangkut, 400); else g.addEventListener('load', function () { setTimeout(tersangkut, 400); });
  g.MRKLembut = { lembut: lembut, pick: pick, jenis: jenis, kisah: kisah, ayat: ayat, RALAT: RALAT, RALAT_EN: RALAT_EN, jaya: jaya, kisahJaya: kisahJaya, JAYA: JAYA, JAYA_EN: JAYA_EN, jenisKosong: jenisKosong, KOSONG: KOSONG, KOSONG_EN: KOSONG_EN, KOSONG_ADM: KOSONG_ADM, jenisAdmin: jenisAdmin, BORANG: BORANG, AJAK: AJAK };
})(window, document);

/* 📍 Bantuan kebenaran: bila lokasi / notifikasi ditolak atau disekat (cth. bulatan app lain terapung di Android),
   papar satu kad panduan — sekali setiap sesi, hanya pada saat ia berlaku. Tiada data dihantar; fungsi asal tidak diubah. */
(function (g, d) {
  if (g.__mrkIzin) return; g.__mrkIzin = 1;
  if (!/android/i.test(navigator.userAgent || '')) return;
  function en() { try { return localStorage.getItem('mrk_lang') === 'en'; } catch (_) { return false; } }
  function pilih(k, a) { return g.MRKLembut ? g.MRKLembut.pick(k, a) : a[0]; }
  function kad(apa) {
    try { if (sessionStorage.getItem('mrk_izin')) return; sessionStorage.setItem('mrk_izin', '1'); } catch (_) {}
    if (!d.body) return;
    var E = en(), lok = apa === 'lokasi';
    var T = E ? {
      h: pilih('izin-en', [lok ? 'Location won’t turn on? 🤍' : 'Notifications won’t turn on? 🤍', 'Can’t tap “Allow”? 🤍']),
      p: 'Your phone may be blocking the permission because another app is floating on top of the screen. Without it we can’t find you or keep you posted. Many people run into this, it isn’t your fault.',
      s: ['Drag any floating bubble (chat head, rider app, screen filter) down to ✕.', 'Tap “Try again”, then choose <b>Allow</b>.', 'Still blocked? Tap the icon left of the address → <b>Permissions</b> → allow ' + (lok ? 'Location' : 'Notifications') + '.'],
      y: 'Try again', n: 'Later'
    } : {
      h: pilih('izin', [lok ? 'Lokasi tak mahu hidup? 🤍' : 'Notifikasi tak mahu hidup? 🤍', 'Butang “Benarkan” tak boleh ditekan? 🤍', 'Tersekat masa minta kebenaran? 🤍']),
      p: 'Selalunya sebab ada app lain terapung di atas skrin, jadi telefon menyekat kebenaran. Tanpa ' + (lok ? 'lokasi, rider susah cari anda' : 'notifikasi, berita pesanan boleh terlepas') + '. Ramai pernah kena, bukan salah anda.',
      s: ['Tarik bulatan terapung (chat head, app rider, penapis skrin) ke bawah, ke tanda ✕.', 'Tekan “Cuba lagi”, kemudian pilih <b>Benarkan</b>.', 'Masih tersekat? Tekan ikon di kiri alamat → <b>Kebenaran</b> → benarkan ' + (lok ? 'Lokasi' : 'Notifikasi') + '.'],
      y: 'Cuba lagi', n: 'Nanti dahulu'
    };
    var w = d.createElement('div'); w.id = 'mrkIzin'; w.setAttribute('role', 'dialog');
    w.style.cssText = 'position:fixed;left:10px;right:10px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:100000;max-width:460px;margin:0 auto;background:#fff;color:#2b1016;border:1.5px solid #f3c3b5;border-radius:18px;padding:16px;box-shadow:0 12px 40px #0006;font:14.5px/1.45 system-ui,sans-serif;max-height:80vh;overflow:auto';
    w.innerHTML = '<b style="font-size:17px;display:block;margin-bottom:6px">' + T.h + '</b><div>' + T.p + '</div><ol style="margin:10px 0;padding-left:20px">' + T.s.map(function (x) { return '<li style="margin-bottom:5px">' + x + '</li>'; }).join('') + '</ol>'
      + '<div style="display:flex;gap:8px"><button type="button" data-y style="flex:1;min-height:46px;border:0;border-radius:12px;background:#D3122A;color:#fff;font-weight:800;font-size:15px">' + T.y + '</button><button type="button" data-n style="min-height:46px;border:1px solid #ddd;border-radius:12px;background:#fff;color:#444;padding:0 14px">' + T.n + '</button></div>';
    w.querySelector('[data-n]').onclick = function () { w.remove(); };
    w.querySelector('[data-y]').onclick = function () { try { sessionStorage.removeItem('mrk_izin'); } catch (_) {} location.reload(); };
    d.body.appendChild(w);
  }
  var geo = navigator.geolocation;
  if (geo) ['getCurrentPosition', 'watchPosition'].forEach(function (n) {
    var asal = geo[n]; if (!asal) return;
    try { geo[n] = function (ok, gagal, opt) { return asal.call(geo, ok, function (err) { if (err && err.code === 1) kad('lokasi'); if (gagal) gagal(err); }, opt); }; } catch (_) {}
  });
  var N = g.Notification;
  if (N && N.requestPermission) { var mohon = N.requestPermission; try { N.requestPermission = function (cb) { return Promise.resolve(mohon.call(N)).then(function (r) { if (r !== 'granted') kad('notifikasi'); if (cb) cb(r); return r; }); }; } catch (_) {} }
})(window, document);
