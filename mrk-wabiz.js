/* 💼 Halaman Admin sahaja: tekan WhatsApp → WhatsApp Business (Android) terbuka dengan mesej siap ditulis; Admin semak dan tekan hantar.
   - Mesej ikut keadaan sebenar pengguna (data-wst) dan bergilir supaya tidak nampak seperti salinan. Tiada apa dihantar secara automatik.
   - Business tiada dalam telefon → pautan wa.me biasa dibuka. iPhone & komputer: laman tidak boleh memilih app, tetapi mesej tetap siap.
   Mesej baharu ditambah di MESEJ sahaja. Jangan minta IC, kata laluan atau OTP melalui WhatsApp. */
(function (g) {
  'use strict';
  var APP = 'https://myriderku.com/rider.html';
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
