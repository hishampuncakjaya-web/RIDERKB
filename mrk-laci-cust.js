/* MYRIDERKU — Laman Tempah Customer gaya app antarabangsa melalui MRKLaciHP. Paparan sahaja.
   Gambar dahulu: carian & kategori → Kedai berdekatan (bergambar) → ikon pantas.
   Pautan tambahan disusun dalam laci berkategori, ikut Hook → Problem → Agitate → Relatable → Solution → CTA. */
(function () {
  'use strict';
  if (!window.MRKLaciHP) return;
  var $ = function (s) { return document.querySelector(s); };
  function susun() { var h = $('#cHome'), n = $('#cNear'); if (h && n && h.nextElementSibling !== n) h.after(n); }
  susun(); var c = 0, t = setInterval(function () { susun(); if (++c > 20) clearInterval(t); }, 1500);
  MRKLaciHP.pasang({
    id: 'c-tempah', pane: function () { var h = $('#cHome'); return h && h.parentNode; },
    letak: function (w, P) { var g = $('#proGrid') || $('#cNear'); g ? g.after(w) : P.append(w); w.style.padding = '0 16px'; },
    kump: [{ k: 'jimat', ik: '🎁', t: 'Ganjaran & Jimat' }, { k: 'kongsi', ik: '💝', t: 'Hantar untuk Orang Tersayang' }, { k: 'servis', ik: '🏠', t: 'Servis & Keperluan Rumah' }, { k: 'kom', ik: '🤝', t: 'Bersama MYRIDERKU' }],
    baris: [
      { q: function () { return $('#cbLink'); }, k: 'jimat', ik: '🎉', t: 'Cabutan Bertuah', hook: 'Belanja macam biasa, ada peluang menang', pautan: true },
      { q: function () { return $('#ebLink'); }, k: 'jimat', ik: '🎟️', t: 'E-baucar Hadiah', hook: 'Susah nak pilih hadiah? Biar penerima pilih sendiri', pautan: true },
      { q: function () { return $('#lgLink'); }, k: 'jimat', ik: '🔄', t: 'Langganan Saya', hook: 'Penat pesan benda sama setiap hari?', pautan: true },
      { q: function () { return $('#hdLink'); }, k: 'kongsi', ik: '🎁', t: 'Hantar Hadiah & Sumbang Hidangan', hook: 'Nak gembirakan seseorang dari jauh?',
        par: 'Kadang-kadang kita tak sempat datang sendiri, dan hari istimewa orang tersayang berlalu begitu sahaja. Ramai yang pernah rasa begitu. Hantar kek, bunga atau hidangan terus ke pintu mereka.' },
      { q: function () { return $('#boLink'); }, k: 'servis', ik: '🏭', t: 'Pasar Borong', hook: 'Stok kedai mahal bila beli runcit?', pautan: true },
      { q: function () { return $('#svLink'); }, k: 'servis', ik: '🔧', t: 'Servis Rumah', hook: 'Paip bocor atau aircond rosak?', pautan: true },
      { q: function () { return $('#swLink'); }, k: 'servis', ik: '🎪', t: 'Sewa Barang Kenduri', hook: 'Ada majlis tak lama lagi?', pautan: true },
      { q: function () { return $('#klLink'); }, k: 'servis', ik: '📌', t: 'Jawatan, Rumah Sewa & Kelas', hook: 'Cari kerja, rumah atau kelas berdekatan?',
        par: 'Iklan tempatan selalunya tenggelam dalam kumpulan WhatsApp dan sukar dicari semula. Kita semua pernah terlepas peluang begitu. Semuanya dikumpul di sini ikut kawasan anda.' },
      { q: function () { return $('#mgInv'); }, k: 'kom', ik: '🏪', t: 'Jemput Peniaga', hook: 'Kedai kegemaran anda belum ada di sini?', pautan: true },
      { q: function () { return $('#cdLink'); }, k: 'kom', ik: '💡', t: 'Kotak Cadangan', hook: 'Ada idea untuk MYRIDERKU? Kami baca setiap satu', pautan: true }
    ]
  });
})();
