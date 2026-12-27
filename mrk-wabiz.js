/* 💼 Halaman Admin sahaja: tekan WhatsApp → WhatsApp Business (Android) terbuka dengan mesej siap ditulis; Admin semak dan tekan hantar.
   - Mesej ikut keadaan sebenar pengguna (data-wst) dan bergilir supaya tidak nampak seperti salinan. Tiada apa dihantar secara automatik.
   - Business tiada dalam telefon → pautan wa.me biasa dibuka. iPhone & komputer: laman tidak boleh memilih app, tetapi mesej tetap siap.
   Mesej baharu ditambah di MESEJ sahaja. Jangan minta IC, kata laluan atau OTP melalui WhatsApp. */
(function (g) {
  'use strict';
  var APP = 'https://myriderku.com/rider.html', KEDAI = 'https://myriderku.com/vendor.html', AKAUN = 'https://myriderku.com/akaun.html', BELI = 'https://myriderku.com/customer-shop.html';
  var MULA = ['Salam sejahtera{n} 🤍 Saya dari pasukan MYRIDERKU.', 'Hai{n} 👋 Kami dari keluarga MYRIDERKU.', 'Salam{n}, semoga hari ini baik-baik saja 🤍 Ini pasukan MYRIDERKU.'];
  var MESEJ = {
    id0: ['Nak mula jadi Rider, tapi belum sempat isi pengesahan identiti? Selagi langkah ini belum siap, akaun belum boleh diaktifkan. Ramai yang tangguh sebab sibuk, kami faham.\n\nBuka app dan ikut langkahnya satu persatu:\n' + APP + '\n\nGambar dokumen dimuat naik dalam app sahaja, tidak perlu dihantar di sini. Tersekat di mana-mana? Balas mesej ini, kami bantu.',
      'Pendaftaran Rider anda sudah kami terima, terima kasih. Tinggal pengesahan identiti yang belum dimulakan, dan sayang kalau terhenti di situ sahaja.\n\nSambung di sini bila ada masa:\n' + APP + '\n\nTidak pasti nak mula dari mana? Itu biasa. Balas mesej ini dan kami tunjukkan. Dokumen dimuat naik dalam app sahaja ya.'],
    id1: ['Sikit saja lagi! Pengesahan identiti anda sudah separuh siap, tetapi butang Hantar belum ditekan, jadi kami belum boleh menyemaknya. Ramai yang terhenti di sini, bukan salah anda.\n\nSambung semula di sini:\n' + APP + '\n\nAda bahagian yang susah atau gambar tidak lepas? Balas mesej ini, kami bantu.',
      'Anda sudah mula mengisi pengesahan identiti, terima kasih meluangkan masa. Sayang kalau usaha itu terhenti, kerana semakan hanya bermula selepas anda tekan Hantar.\n\nBuka app dan lengkapkan yang tinggal:\n' + APP + '\n\nKalau tersekat, beritahu kami bahagian mana. Kami temankan sampai siap.'],
    idx: ['Pengesahan identiti anda perlu dibetulkan sedikit sebelum kami boleh luluskan. Jangan risau, ini biasa berlaku dan anda boleh hantar semula.\n\nSebabnya ada dalam app:\n' + APP + '\n\nKalau kurang jelas, balas mesej ini dan kami terangkan.',
      'Kami sudah semak identiti anda, dan ada perkara yang perlu dibaiki. Selagi belum dihantar semula, pendaftaran tidak dapat diteruskan.\n\nLihat dan betulkan di sini:\n' + APP + '\n\nAnda tidak bersendirian, kami sedia membantu.'],
    id2: ['Terima kasih, pengesahan identiti anda sudah kami terima dan sedang menunggu semakan. Tidak perlu hantar semula. Kalau ada soalan sementara menunggu, balas saja di sini ya.',
      'Identiti anda sudah sampai kepada kami 🤍 Sekarang giliran kami menyemak. Kami tahu menunggu itu tidak seronok, jadi tanya saja di sini kalau ada yang merisaukan.'],
    ak0: ['Berita baik, identiti anda sudah lulus! 🎉 Tinggal Akademi Rider sebelum akaun boleh diaktifkan. Ramai yang berdebar dengar perkataan ujian, tapi taklimatnya ada untuk anda baca dahulu.\n\nMula di sini:\n' + APP + '\n\nAda yang tidak faham? Balas mesej ini.',
      'Identiti sudah lulus, tahniah! Satu langkah lagi: Akademi Rider. Sayang kalau berhenti bila sudah sedekat ini.\n\nBaca taklimat dan jawab di sini:\n' + APP + '\n\nAmbil masa anda. Kami ada kalau perlukan bantuan.'],
    akx: ['Jawapan Akademi Rider anda belum lulus kali ini, dan itu tidak mengapa. Ramai yang perlu mencuba lebih daripada sekali. Baca semula taklimatnya, kemudian cuba lagi:\n' + APP + '\n\nNak kami terangkan bahagian yang keliru? Balas mesej ini.',
      'Jangan putus asa ya 🤍 Akademi Rider boleh dicuba semula. Anda sudah melepasi langkah identiti, jadi tinggal sikit saja lagi.\n\nCuba di sini:\n' + APP + '\n\nKami sedia bantu kalau ada soalan.'],
    ak2: ['Jawapan Akademi anda sudah kami terima, terima kasih atas usaha itu. Sekarang giliran kami menyemak, jadi tidak perlu hantar semula. Ada soalan? Balas saja di sini.',
      'Terima kasih kerana menyiapkan Akademi Rider 🤍 Jawapan anda sedang menunggu semakan kami. Kalau ada yang ingin ditanya, kami ada di sini.'],
    siap: ['Tahniah! 🎉 Identiti dan Akademi anda kedua-duanya sudah lulus. Tinggal pengaktifan akaun daripada pihak kami. Kalau ada soalan sebelum mula, balas mesej ini ya.',
      'Semua langkah anda sudah lulus, syabas! Sekarang giliran kami mengaktifkan akaun. Terima kasih kerana sabar 🤍 Ada apa-apa nak tanya? Balas saja di sini.'],
    /* Vendor */
    vTunggu: ['Terima kasih kerana mendaftarkan kedai anda. Kami tahu menunggu itu mendebarkan, apatah lagi bila sudah tidak sabar nak mula berniaga. Pasukan kami sedang menyemaknya, jadi tidak perlu daftar semula.\n\nAda maklumat kedai yang mahu ditambah atau dibetulkan? Balas saja mesej ini.',
      'Pendaftaran kedai anda sudah kami terima 🤍 Sekarang giliran kami menyemak. Senyap terlalu lama boleh buat sesiapa pun risau, sebab itu kami maklumkan di sini.\n\nSementara menunggu, tanya saja apa yang anda ingin tahu tentang berniaga di MYRIDERKU.'],
    vProfil: ['Kedai anda sudah lulus, tahniah! 🎉 Cuma profil kedai belum dilengkapkan. Sayang kalau pelanggan mencari, tapi belum dapat melihat apa yang anda jual. Ramai peniaga sibuk di dapur sampai terlupa bahagian ini.\n\nLengkapkan di sini:\n' + KEDAI + '\n\nTak sempat atau tak biasa? Balas mesej ini, kami bantu satu persatu.',
      'Pelanggan mengenali kedai melalui nama, alamat dan menunya. Kedai anda sudah lulus, tetapi profilnya belum lengkap, jadi belum dapat menarik mereka. Kami faham, masa peniaga memang terhad.\n\nSambung di sini:\n' + KEDAI + '\n\nPerlukan bantuan? Kami ada, balas saja.'],
    vTutup: ['Apa khabar perniagaan anda? Dalam app, kedai anda sekarang bertanda Tutup. Selagi bertanda begitu, pelanggan mungkin menyangka anda tidak berniaga. Perkara ini mudah terlupa bila sibuk.\n\nBila sudah sedia menerima pesanan, tukar kepada Buka di sini:\n' + KEDAI + '\n\nKalau memang sedang berehat, selamat berehat ya 🤍 Ada yang menyukarkan? Beritahu kami.',
      'Kami teringatkan kedai anda 🤍 Statusnya dalam app ialah Tutup. Kalau memang waktu rehat, tidak mengapa. Tapi kalau terlupa membukanya, sayang pesanan yang mungkin terlepas.\n\nSemak di sini:\n' + KEDAI + '\n\nAda masalah dengan app atau pesanan? Balas mesej ini, kami dengar.'],
    vBuka: ['Terima kasih kerana terus berniaga bersama kami. Bila sibuk melayan pelanggan, masalah kecil dalam app selalu dibiarkan sampai menjadi beban. Ramai peniaga begitu.\n\nAda apa-apa yang menyukarkan sekarang, seperti menu, gambar atau pesanan? Balas mesej ini, kami bantu.',
      'Apa khabar kedai hari ini? Menu yang stoknya sudah habis atau gambarnya kurang jelas boleh membuat pelanggan teragak-agak. Bukan salah anda, masa memang terhad.\n\nSemak menu di sini bila senang:\n' + KEDAI + '\n\nNak kami bantu kemaskan? Balas saja mesej ini.'],
    vGantung: ['Akaun kedai anda sedang digantung buat masa ini. Kami tahu perkara ini menyusahkan dan boleh merisaukan, jadi kami mahu mendengar daripada pihak anda dahulu.\n\nBoleh balas mesej ini supaya kita selesaikan bersama?',
      'Kami menghubungi anda tentang akaun kedai yang sedang digantung. Kami tidak mahu anda tertanya-tanya seorang diri.\n\nBalas mesej ini bila ada masa, dan kita bincang jalan penyelesaiannya baik-baik.'],
    /* Pelanggan */
    cBaru: ['Selamat datang ke MYRIDERKU! 🎉 Kali pertama guna app baharu memang kadang-kadang buat kita teragak-agak, takut tersalah tekan. Semua orang bermula begitu.\n\nLihat kedai yang ada di sini:\n' + BELI + '\n\nTak pasti cara memesan? Balas mesej ini, kami tunjukkan satu persatu.',
      'Terima kasih kerana menyertai MYRIDERKU 🤍 Kalau ada yang mengelirukan, jangan pendam sampai putus asa. Ramai yang bertanya soalan sama pada mulanya.\n\nMula di sini:\n' + BELI + '\n\nAda soalan? Balas saja, kami ada.'],
    cProfil: ['Profil akaun anda ada bahagian yang belum lengkap. Bila nama atau alamat tiada, Rider mungkin susah mencari anda dan pesanan boleh lambat sampai. Perkara kecil begini memang mudah terlepas pandang.\n\nLengkapkan di sini:\n' + AKAUN + '\n\nTidak biasa mengisinya? Balas mesej ini, kami bantu.',
      'Pernah Rider telefon berkali-kali sebab tak jumpa rumah? Kami tidak mahu itu berlaku kepada anda. Profil anda belum ada nama atau alamat yang lengkap.\n\nKemas kini di sini, sekejap saja:\n' + AKAUN + '\n\nTersekat di mana-mana? Beritahu kami.'],
    cAktif: ['Terima kasih kerana menjadi sebahagian daripada MYRIDERKU. Kadang-kadang ada perkara yang kurang menyenangkan, tetapi kita diamkan sahaja, dan kami pun tidak tahu apa yang perlu dibaiki.\n\nAda pengalaman atau masalah yang anda mahu kongsikan? Balas mesej ini, kami dengar.',
      'Apa khabar? Kami ingin memastikan semuanya baik semasa anda menggunakan MYRIDERKU. Kalau ada pesanan atau bahagian app yang menyusahkan, jangan simpan seorang diri ya.\n\nBalas mesej ini, kami bantu sedaya upaya.'],
    cSekat: ['Akaun anda sedang disekat buat masa ini. Kami faham ini boleh mengejutkan, dan mungkin ada penjelasan yang kami belum dengar.\n\nBoleh balas mesej ini supaya kami semak semula bersama anda?',
      'Kami menghubungi anda tentang akaun yang sedang disekat. Kami mahu berlaku adil, jadi kami ingin mendengar daripada anda dahulu.\n\nBalas mesej ini bila ada masa, dan kita semak bersama.'],
    umum: ['Kami ingin menghubungi anda tentang akaun MYRIDERKU anda. Boleh balas mesej ini bila anda senang?',
      'Ada sesuatu tentang akaun MYRIDERKU anda yang ingin kami bincangkan. Balas bila ada masa ya, tidak perlu tergesa-gesa.',
      'Kami menghubungi anda berkenaan akaun MYRIDERKU anda. Ada masa sekejap untuk berbual di sini?']
  };
  function giliran(k, n) { var i = Math.floor(Math.random() * n), p = -1; try { p = +(localStorage.getItem('mrk_wb_' + k) || -1); if (n > 1 && i === p) i = (i + 1) % n; localStorage.setItem('mrk_wb_' + k, i); } catch (e) {} return i; }
  function tulis(st, nama) {
    var k = MESEJ.hasOwnProperty(st) ? st : 'umum', n = String(nama || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    return MULA[giliran('mula', MULA.length)].replace('{n}', function () { return n ? ' ' + n : ''; }) + '\n\n' + MESEJ[k][giliran(k, MESEJ[k].length)];
  }
  function nombor(href) { try { var u = new URL(href); return u.hostname === 'wa.me' ? u.pathname.replace(/\D/g, '') : ''; } catch (e) { return ''; } }   // kosong = kongsi biasa
  function niat(href) {
    var n = nombor(href); if (!n) return null; var u = new URL(href), t = u.searchParams.get('text');
    return 'intent://send/?phone=' + n + (t ? '&text=' + encodeURIComponent(t) : '') + '#Intent;scheme=whatsapp;package=com.whatsapp.w4b;S.browser_fallback_url=' + encodeURIComponent(u.href) + ';end';
  }
  g.MRKWaBiz = { niat: niat, tulis: tulis, MESEJ: MESEJ, buka: function (x) { location.href = x; } };
  var android = /Android/i.test(navigator.userAgent);
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="wa.me/"]'); if (!a || e.defaultPrevented) return;
    var n = nombor(a.href); if (!n) return;
    if (a.hasAttribute('data-wst') || !new URL(a.href).searchParams.get('text')) {   // pautan yang sudah ada mesej sendiri (cth pautan tempahan bot) tidak diubah
      if (!a.hasAttribute('data-wst')) a.setAttribute('data-wst', 'umum');
      a.href = 'https://wa.me/' + n + '?text=' + encodeURIComponent(tulis(a.getAttribute('data-wst'), a.getAttribute('data-wnm')));
    }
    if (!android) return;
    e.preventDefault(); g.MRKWaBiz.buka(niat(a.href));
  });
})(window);
