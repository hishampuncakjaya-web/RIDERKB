/* MYRIDERKU — Laci app Vendor (tab Menu, Jualan, Lagi) melalui MRKLaciHP (mrk-laci-hp.js). Paparan sahaja.
   Setiap baris: Hook → (dibuka) Problem → Agitate → Relatable → Solution (kad asal) → CTA (butang kad asal). */
(function () {
  'use strict';
  if (!window.MRKLaciHP) return;
  var $ = function (s) { return document.querySelector(s); };
  var txt = function (el) { return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : ''; };
  var cek = function (el, sel) { var c = el && el.querySelector(sel); return !!(c && c.checked); };
  var aktif = function (on, lain) { return on ? { t: 'AKTIF', on: true } : { t: lain || 'Belum aktif' }; };
  var kad = function (sel) { return function () { var e = $(sel); return e && (e.closest('.card') || e); }; };
  var pane = function (n) { return function () { return $('[data-p="' + n + '"]'); }; };

  /* ── Tab Menu ── */
  MRKLaciHP.pasang({
    id: 'v-menu', pane: pane('menu'),
    letak: function (w, P) { var m = P.querySelector('.v26-menu'), a = P.querySelector('#addI'); if (m && a && a.nextElementSibling !== m) a.after(m); (m || a) ? (m || a).after(w) : P.prepend(w); },
    kump: [{ k: 'tarik', ik: '💰', t: 'Tarik Pelanggan' }, { k: 'cara', ik: '📦', t: 'Cara Terima Pesanan' }, { k: 'prestasi', ik: '🏅', t: 'Prestasi Kedai' }],
    baris: [
      { q: function () { return $('#vcCard'); }, k: 'tarik', ik: '🏷️', t: 'Baucar Kedai', hook: 'Pelanggan tengok-tengok, tapi tak jadi beli?',
        par: 'Harga anda sama dengan kedai lain, jadi pelanggan tiada sebab untuk memilih anda. Ramai peniaga rasa begini. Baucar kecil sudah cukup untuk buat mereka tekan Pesan.',
        st: function (e) { var n = e.querySelectorAll('#vcList > *').length; return /Belum ada baucar/i.test(txt(e)) || !n ? { t: 'Belum ada baucar' } : { t: n + ' baucar', on: true }; } },
      { q: function () { return $('#cpCard'); }, k: 'tarik', ik: '🎫', t: 'Kad Cop Setia', hook: 'Pelanggan datang sekali, lepas tu hilang?',
        par: 'Mencari pelanggan baharu jauh lebih susah daripada mengekalkan yang lama. Kita semua pernah rasa. Kad Cop beri mereka sebab untuk kembali ke kedai anda.',
        st: function (e) { return aktif(cek(e, '#cpOn')); } },
      { q: function () { return $('#cbBox'); }, k: 'tarik', ik: '🍱', t: 'Set Combo', hook: 'Pelanggan beli satu item sahaja?',
        par: 'Ramai yang singgah, tetapi jualan setiap pesanan kekal kecil. Ramai peniaga lalui perkara sama. Set jimat buat pelanggan tambah item dengan rela hati.',
        st: function (e) { return /Belum ada set/i.test(txt(e)) ? { t: 'Belum ada set' } : { t: 'Ada set aktif', on: true }; } },
      { q: function () { return $('#sgCard2'); }, k: 'tarik', ik: '📣', t: 'Siaran ke Pengikut', hook: 'Ada promosi, tapi pengikut tak tahu?',
        par: 'Status WhatsApp tenggelam dalam beratus status lain dan promosi anda terlepas pandang. Siaran terus masuk ke telefon pengikut kedai anda.' },
      { q: function () { return $('#cbLink'); }, k: 'tarik', ik: '🎁', t: 'Anjurkan Cabutan Kedai', hook: 'Kedai sunyi walaupun produk sedap?', pautan: true },
      { q: function () { return $('#vvCard'); }, k: 'tarik', ik: '🎬', t: 'Video Affiliate', hook: 'Pelanggan nak tengok dulu sebelum beli?',
        par: 'Gambar sahaja kadang-kadang tidak cukup meyakinkan. Kita sendiri pun suka tengok video dulu. Video Affiliate menunjukkan kedai anda yang sebenar.' },
      { q: function () { return $('#jdCard'); }, k: 'cara', ik: '📅', t: 'Pra-pesanan', hook: 'Pelanggan nak pesan, tapi kedai dah tutup?',
        par: 'Jualan esok terlepas hanya kerana pelanggan teringat pada waktu malam. Ramai yang begitu. Pra-pesanan terima pesanan untuk masa kemudian.',
        st: function (e) { return aktif(cek(e, 'input[type=checkbox]'), 'Tidak terima'); } },
      { q: function () { return $('#pkCard'); }, k: 'cara', ik: '🍽️', t: 'Tempahan Pukal & Katering', hook: 'Ada orang nak tempah untuk kenduri?',
        par: 'Tempahan besar selalunya pergi ke kedai yang paling mudah dihubungi. Jangan biar ia terlepas. Terima permintaan majlis terus dalam app.',
        st: function (e) { return aktif(cek(e, 'input[type=checkbox]'), 'Tidak terima'); } },
      { q: function () { return $('#bbCard'); }, k: 'cara', ik: '🧾', t: 'Pesan di Kaunter', hook: 'Pelanggan beratur panjang di kaunter?',
        par: 'Ada pelanggan yang terus pusing balik bila nampak barisan panjang. Kita pun pernah buat begitu. Poster QR biar mereka pesan dan bayar di telefon.' },
      { q: function () { return $('#sgCard'); }, k: 'prestasi', ik: '🏅', t: 'Jadi Super Gerai', hook: 'Bagaimana pelanggan tahu kedai anda boleh dipercayai?',
        par: 'Kedai yang baik pun sukar menonjol di antara banyak kedai. Lencana Super Gerai menunjukkan kedai anda konsisten. Percuma dan tidak boleh dibeli.' }
    ]
  });

  /* ── Tab Jualan: ringkasan angka & graf 7 hari kekal di atas ── */
  MRKLaciHP.pasang({
    id: 'v-jualan', pane: pane('sales'),
    letak: function (w, P) { var b = P.querySelector('#bars'), c = b && b.closest('.card'); c ? c.after(w) : P.append(w); },
    kump: [{ k: 'prestasi', ik: '📊', t: 'Prestasi Jualan' }, { k: 'kembang', ik: '🚀', t: 'Kembangkan Kedai' }, { k: 'kawal', ik: '⚙️', t: 'Kawalan Pesanan' }],
    baris: [
      { q: kad('#pay'), k: 'prestasi', ik: '💵', t: 'Bayaran (Payout)', hook: 'Bila duit jualan sampai?',
        par: 'Tak tahu status bayaran buat hati tak tenang. Ramai peniaga rasa begitu. Di sini anda nampak jumlah yang belum dibayar dan rekod bayaran anda.' },
      { q: kad('#top'), k: 'prestasi', ik: '🔥', t: 'Produk Terlaris', hook: 'Tahu tak menu mana paling laku?',
        par: 'Ramai peniaga masak banyak menu yang jarang dipesan, dan bahan terbazir. Kita semua pernah lalui. Senarai ini tunjuk apa yang pelanggan paling suka.' },
      { q: function () { var b = $('#kpBox'); return b && b.querySelector('.kp-h') && b.querySelector('.kp-h').closest('.card'); }, k: 'prestasi', ik: '📈', t: 'Laporan Kedai', hook: 'Jualan naik atau turun minggu ini?',
        par: 'Tanpa angka, sukar tahu sama ada promosi berkesan. Ramai peniaga meneka sahaja. Laporan ini ringkaskan jualan 7 hari anda.' },
      { q: function () { return $('#mpBox'); }, k: 'prestasi', ik: '⚡', t: 'Lencana Kedai Pantas', hook: 'Pelanggan suka kedai yang cepat sedia',
        par: 'Pesanan yang lambat sedia buat pelanggan tak sabar dan Rider menunggu. Kita semua pernah menunggu begitu. Lencana ini menunjukkan kedai anda pantas, dikira automatik.' },
      { q: function () { var k = $('#kpA'); return k && k.closest('.card'); }, k: 'kembang', ik: '📣', t: 'Iklan & Vendor Pro', hook: 'Kedai anda tenggelam di antara kedai lain?',
        par: 'Kedai yang bagus pun sukar dijumpai jika berada di bawah senarai. Ramai peniaga lalui perkara sama. Iklan meletakkan kedai anda di bahagian Kedai Pilihan.' },
      { q: function () { return $('#lmBox'); }, k: 'kembang', ik: '✨', t: 'Lebih Banyak Jualan', hook: 'Cara mudah tambah jualan kedai anda' },
      { q: function () { return $('#hpBox'); }, k: 'kawal', ik: '🚦', t: 'Had Pesanan Serentak', hook: 'Dapur kelam-kabut bila pesanan masuk serentak?',
        par: 'Terlalu banyak pesanan sekaligus boleh buat makanan lambat dan pelanggan kecewa. Kita semua pernah rasa tertekan begitu. Tetapkan had supaya dapur anda kekal terkawal.',
        st: function (e) { var i = e.querySelector('input'), n = i ? +i.value || 0 : 0; return n > 0 ? { t: 'Had: ' + n + ' pesanan serentak', on: true } : { t: 'Tiada had' }; } }
    ]
  });

  /* ── Tab Lagi: Tetapan kekal terbuka di bawah ── */
  MRKLaciHP.pasang({
    id: 'v-lagi', pane: pane('more'),
    letak: function (w, P) { P.prepend(w); },
    kump: [{ k: 'operasi', ik: '🏪', t: 'Operasi Kedai' }],
    baris: [
      { q: function () { return $('#wtBox'); }, k: 'operasi', ik: '🕖', t: 'Waktu Berniaga & Cuti', hook: 'Pesanan masuk bila kedai dah tutup?',
        par: 'Pesanan yang masuk selepas anda balik buat pelanggan kecewa. Ramai peniaga pernah alami. Tetapkan waktu berniaga dan cuti, dan kedai tutup sendiri ikut jadual.',
        st: function (e) { var s = e.querySelector('.st'); return { t: txt(s) || 'Tetapkan jadual kedai' }; } },
      { q: kad('#rev'), k: 'operasi', ik: '⭐', t: 'Ulasan Pelanggan', hook: 'Apa kata pelanggan tentang kedai anda?',
        par: 'Tanpa maklum balas, sukar tahu apa yang pelanggan suka atau tidak suka. Ramai peniaga meneka sahaja. Ulasan jujur menunjukkan apa yang perlu dikekalkan dan dibaiki.' }
    ]
  });
})();
