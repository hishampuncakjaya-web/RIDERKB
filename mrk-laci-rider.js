/* MYRIDERKU — Laci app Rider Classic melalui MRKLaciHP. Paparan sahaja.
   Kerja utama dahulu: kad status/pendapatan → tab order (Baru/Aktif/Selesai) & senarai → ikon pantas.
   Pautan tambahan (Jana Pendapatan, Peta, Komuniti, Cadangan, Sokongan, Tuntutan) disusun dalam laci berkategori di bawah, ikut Hook. */
(function () {
  'use strict';
  if (!window.MRKLaciHP) return;
  var $ = function (s) { return document.querySelector(s); };
  var app = function () { return $('#app'); };
  /* Tab order & senarai naik ke bawah kad status */
  function susunOrder() {
    var rc = $('.ridercard'), tabs = $('#tabs'), list = $('#list'); if (!rc || !tabs || !list) return;
    var padRc = rc.closest('.pad'), padList = list.closest('.pad');
    if (padRc && padRc.nextElementSibling !== tabs) { padRc.after(tabs); if (padList) tabs.after(padList); }
  }
  susunOrder(); var n = 0, t = setInterval(function () { susunOrder(); if (++n > 20) clearInterval(t); }, 1500);
  MRKLaciHP.pasang({
    id: 'r-utama', pane: app,
    letak: function (w) { var g = $('#proGrid'), l = $('#list'); var at = (g && g.closest('.pad')) || (l && l.closest('.pad')); at ? at.after(w) : app().append(w); w.style.padding = '0 16px'; },
    kump: [{ k: 'dapat', ik: '💰', t: 'Tambah Pendapatan' }, { k: 'kom', ik: '🤝', t: 'Komuniti' }, { k: 'bantu', ik: '🛟', t: 'Bantuan' }],
    baris: [
      { q: function () { return $('#jnLink'); }, k: 'dapat', ik: '📈', t: 'Jana Pendapatan', hook: 'Nak lebih banyak job setiap hari?', pautan: true },
      { q: function () { return $('#gjLink'); }, k: 'dapat', ik: '🚘', t: 'Garaj Saya', hook: 'Nak tukar motosikal kepada kereta hari ini?', pautan: true },
      { q: function () { return $('#ptLink'); }, k: 'dapat', ik: '🗺️', t: 'Peta Permintaan', hook: 'Tak tahu nak tunggu job di mana?', pautan: true },
      { q: function () { return $('#proKom'); }, k: 'kom', ik: '💬', t: 'Komuniti MYRIDERKU', hook: 'Apa cerita rakan Rider hari ini?',
        par: 'Bekerja seorang diri di jalan kadang-kadang terasa sunyi. Ramai Rider rasa begitu. Komuniti menghubungkan anda dengan rakan Rider dan kedai sekitar.' },
      { q: function () { return $('#cdLink'); }, k: 'kom', ik: '💡', t: 'Kotak Cadangan', hook: 'Ada idea untuk MYRIDERKU? Kami baca setiap satu', pautan: true },
      { q: function () { return $('#jmC'); }, k: 'dapat', ik: '🔧', t: 'Jaga Motor', hook: 'Bila kali terakhir motor diservis?',
        par: 'Motor yang rosak di tengah jalan bermakna job terhenti. Ramai Rider terlupa tarikh servis kerana sibuk bekerja. Rekod sekali, kami ingatkan bila tiba masanya.' },
      { q: function () { return $('#mpcRv'); }, k: 'kom', ik: '⭐', t: 'Nilai Kedai', hook: 'Kedai mana paling mesra dengan Rider?' },
      { q: function () { return $('#syC'); }, k: 'bantu', ik: '👨‍👩‍👧', t: 'Kongsi Syif dengan Keluarga', hook: 'Keluarga selalu tertanya anda di mana?',
        par: 'Keluarga di rumah risau, tetapi susah menjawab telefon semasa menunggang. Kita semua ada orang yang menunggu kita pulang 🤍' },
      { q: function () { return $('#spC'); }, k: 'bantu', ik: '🛟', t: 'Selamat Pulang', hook: 'Pulang lewat malam ini?',
        par: 'Jalan sunyi, telefon pula hampir habis bateri. Ramai Rider pernah rasa begitu. Tetapkan masa pulang, dan kami semak keadaan anda.' },
      { q: function () { return $('#mrkSokongan'); }, k: 'bantu', ik: '🎧', t: 'Pasukan Sokongan', hook: 'Ada soalan atau masalah? Kami sedia membantu', pautan: true },
      { q: function () { return $('#mrkTuntutan'); }, k: 'bantu', ik: '📋', t: 'Pusat Tuntutan', hook: 'Ada tuntutan yang perlu diselesaikan?', pautan: true }
    ]
  });
})();
