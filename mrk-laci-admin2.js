/* MYRIDERKU — Laci untuk halaman Admin khusus (admin-*.html) melalui MRKLaciHP. Paparan sahaja: tiada data, wang atau logik berubah.
   Prinsip: kerja utama halaman (senarai/baris gilir) kekal di atas & terbuka.
   • Panduan panjang (kotak .warn / kad "Cara guna…") → satu laci "Cara guna halaman ini" di atas (tertutup).
   • Kad tetapan, laporan & alat sampingan → laci berkategori di bawah, baris tertutup = Hook.
   • Pautan #kad dari menu Admin Pro membuka laci yang berkenaan secara automatik. */
(function () {
  'use strict';
  if (!window.MRKLaciHP) return;
  var pg = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
  var P = function () { return document.getElementById('app') || document.querySelector('main'); };
  var $ = function (s) { return function () { return document.querySelector(s); }; };
  var byT = function (re) {
    return function () {
      var p = P(); if (!p) return null;
      var cs = p.querySelectorAll(':scope > .card, :scope > details.card');
      for (var i = 0; i < cs.length; i++) { var h = cs[i].querySelector('h1,h2,h3,summary'); if (re.test(((h || cs[i]).textContent || '').trim())) return cs[i]; }
      return null;
    };
  };
  var info = function () {
    var p = P(); if (!p) return null;
    var w = p.querySelector(':scope > .warn'); if (w) return w;
    var cs = p.querySelectorAll(':scope > .card');
    for (var i = 0; i < cs.length; i++) if (/^\s*(Cara guna|Cara baca|Cara kerja|Penting|Adil kepada|Moderasi)/i.test(cs[i].textContent || '')) return cs[i];
    return null;
  };
  var bil = function (e) { var m = /\((\d+)\)/.exec((e.querySelector('h2,h3') || e).textContent || ''); return m && +m[1] ? { t: m[1] + ' rekod' } : {}; };

  /* Laci panduan di atas: sama untuk semua halaman yang ada panduan panjang */
  MRKLaciHP.pasang({
    id: 'ad-info-' + pg, pane: P, letak: function (w, p) { p.prepend(w); },
    kump: [{ k: 'i', ik: 'ℹ️', t: 'Panduan' }],
    baris: [{ q: info, k: 'i', ik: '📖', t: 'Cara guna halaman ini', hook: 'Panduan ringkas · buka bila perlu', kekalH: true }]
  });

  var R = function (q, k, ik, t, hook, par, st) { return { q: q, k: k, ik: ik, t: t, hook: hook, par: par, st: st }; };
  var CFG = {
    'admin-ai': { kump: [{ k: 't', ik: '⚙️', t: 'Tetapan & Laporan AI' }], baris: [
      R(byT(/^Konfigurasi penyedia/), 't', '🔧', 'Penyedia & Kawalan Kos', 'Kos AI terkawal bulan ini?', 'Tanpa had, penggunaan AI boleh melebihi bajet tanpa disedari. Tetapkan penyedia dan had kos di sini.'),
      R(byT(/^Penggunaan bulan ini/), 't', '📊', 'Penggunaan Bulan Ini', 'Berapa banyak AI digunakan bulan ini?', 'Pantau penggunaan sebelum ia menjadi kos yang mengejutkan.'),
      R(byT(/^Mata Prestasi/), 't', '🏆', 'Mata Prestasi & Ranking', 'Siapa Rider dan Vendor terbaik minggu ini?', 'Ranking dikira daripada data sebenar, bukan input manual.')] },
    'admin-borong': { kump: [{ k: 't', ik: '🧰', t: 'Aduan & Peluang' }], baris: [
      R($('#tbAduCard'), 't', '🛡️', 'Aduan Tolong Belikan', 'Ada pelanggan minta kredit dipulangkan?', 'Aduan yang lambat dijawab menghakis kepercayaan pelanggan. Semak dan selesaikan di sini.'),
      R(byT(/Kedai paling kerap dibeli/), 't', '🛍️', 'Kedai Paling Kerap Dibeli', 'Kedai mana patut dijemput menyertai MYRIDERKU?', 'Kedai yang selalu dibeli melalui Tolong Belikan ialah calon terbaik untuk dijemput.')] },
    'admin-ciri': { kump: [{ k: 'o', ik: '🚦', t: 'Operasi Harian' }, { k: 't', ik: '🧰', t: 'Alat & Konfigurasi' }], baris: [
      R($('#ptrCard'), 'o', '🚨', 'Pesanan Tanpa Rider', 'Ada pesanan yang belum diambil Rider?', 'Pesanan yang lama menunggu buat pelanggan kecewa. Pantau dan tindak di sini.'),
      R($('#tjCard'), 'o', '📅', 'Tempahan Berjadual', 'Tempahan akan datang sudah bersedia?', 'Tempahan berjadual mudah terlupa. Semua tempahan akan datang disenaraikan di sini.'),
      R($('#opCard'), 'o', '🕖', 'Waktu Operasi MYRIDERKU', 'Bila MYRIDERKU menerima pesanan?', 'Pesanan di luar waktu operasi sukar dipenuhi. Tetapkan waktu operasi di sini.'),
      R($('#pkCard'), 't', '📦', 'Pakej Jemput Kedai', 'Nak hidupkan semua ciri kedai sekali tekan?', 'Menghidupkan ciri satu persatu memakan masa. Pakej ini menyediakannya sekaligus.'),
      R(byT(/^MYRIDERKU AI/), 't', '🤖', 'MYRIDERKU AI', 'Status pembantu AI', 'Tetapan penuh AI berada di halaman MYRIDERKU AI.'),
      R($('#rosCard'), 't', '🛵', 'Rider OS — Kumpulan Perintis', 'Siapa mencuba Rider OS?', 'Ciri baharu diuji dengan kumpulan kecil dahulu sebelum dibuka kepada semua.'),
      R($('#imgCard'), 't', '📷', 'Gambar Produk (Cloudinary)', 'Gambar produk disimpan dengan selamat?', 'Gambar besar dalam pangkalan data memperlahankan app. Gambar disimpan di Cloudinary percuma.')] },
    'admin-grow': { kump: [{ k: 'l', ik: '📊', t: 'Laporan & Tetapan' }], baris: [
      R($('#ciCard'), 'l', '📊', 'Command Intelligence', 'Kawasan mana paling banyak permintaan?', 'Tanpa data, sukar tahu di mana patut fokus. Ringkasan ini daripada pesanan sebenar.'),
      R(byT(/^Metrik pertumbuhan/), 'l', '📈', 'Metrik Pertumbuhan', 'Pertumbuhan naik atau perlahan?', 'Angka corong menunjukkan di mana pengguna berhenti.'),
      R(byT(/^Imbas pesanan lepas/), 'l', '🔍', 'Imbas Pesanan Lepas', 'Ada kedai dicari yang belum dikesan?', 'Imbas semula pesanan lama untuk mencari calon kedai baharu.'),
      R(byT(/^Ambang/), 'l', '🎚️', 'Ambang', 'Bila calon kedai dikira layak?', 'Ambang yang terlalu rendah membanjiri senarai; terlalu tinggi melepaskan peluang.')] },
    'admin-hebahan': { kump: [{ k: 's', ik: '🗂️', t: 'Rekod' }], baris: [
      R(byT(/^Sejarah hebahan/), 's', '📜', 'Sejarah Hebahan', 'Hebahan apa yang sudah dihantar?', 'Semak hebahan lepas supaya mesej tidak berulang.')] },
    'admin-kewangan': { kump: [{ k: 'l', ik: '📊', t: 'Laporan & Tetapan Kewangan' }], baris: [
      R($('#finCard'), 'l', '🧮', 'Status Formula Kewangan', 'Formula kewangan berjalan betul?', 'Formula yang salah menjejaskan semua pihak. Semak statusnya di sini.'),
      R(byT(/^Ringkasan ledger/), 'l', '📒', 'Ringkasan Ledger (30 hari)', 'Duit masuk dan keluar seimbang?', 'Ringkasan 30 hari daripada ledger sebenar.'),
      R($('#afCard'), 'l', '🤝', 'Senarai MYRIDERKU Affiliate', 'Siapa Affiliate aktif?', 'Senarai Affiliate (Pembimbing) yang berdaftar.', bil),
      R(byT(/^Akaun bayaran rasmi/), 'l', '🏦', 'Akaun Bayaran Rasmi', 'Butiran akaun yang pelanggan nampak betul?', 'Butiran yang salah bermakna wang pelanggan tersalah hantar. Semak dua kali.')] },
    'admin-komuniti': { kump: [{ k: 't', ik: '⚙️', t: 'Tetapan Komuniti' }, { k: 'r', ik: '🗂️', t: 'Rekod & Senarai' }], baris: [
      R($('#pushCard'), 't', '📲', 'Notifikasi Telefon (Push)', 'Notifikasi sampai ke telefon pengguna?', 'Tanpa push, pengguna terlepas balasan dan aktiviti.'),
      R($('#retCard'), 't', '⏳', 'Tempoh Simpan Gambar', 'Storan gambar kekal percuma?', 'Gambar lama dibuang ikut tempoh supaya storan kekal percuma.'),
      R($('#cldCard'), 't', '🖼', 'Gambar Komuniti → Cloudinary', 'Gambar disimpan dengan cekap?', 'Gambar disimpan di Cloudinary, bukan dalam pangkalan data.'),
      R(byT(/^Pengumuman komuniti/), 'r', '📢', 'Pengumuman Komuniti', 'Ada berita untuk komuniti?', 'Pengumuman rasmi dipaparkan kepada semua ahli komuniti.'),
      R($('#bdgCard'), 'r', '🏅', 'Rekod Lencana', 'Siapa menerima lencana?', 'Setiap lencana direkod supaya adil dan boleh disemak.'),
      R(byT(/^Peserta Komuniti/), 'r', '👥', 'Peserta Komuniti', 'Siapa yang aktif dalam komuniti?', 'Senarai peserta komuniti.'),
      R(byT(/^Siaran terkini/), 'r', '📰', 'Siaran Terkini', 'Apa yang dikongsi hari ini?', 'Siaran terbaru daripada ahli komuniti.'),
      R(byT(/^Kegiatan sosial/), 'r', '🤲', 'Kegiatan Sosial', 'Ada kegiatan komuniti akan datang?', 'Kegiatan yang dianjurkan oleh ahli komuniti.'),
      R(byT(/^Senarai kawasan/), 'r', '📍', 'Senarai Kawasan', 'Kawasan mana yang aktif?', 'Kawasan komuniti yang berdaftar.')] },
    'admin-percaya': { kump: [{ k: 't', ik: '🧰', t: 'Alat' }], baris: [
      R(byT(/^Semak \/ pulihkan pelanggan/), 't', '🔎', 'Semak / Pulihkan Pelanggan', 'Ada pelanggan disekat tanpa sebab?', 'Sekatan yang salah merugikan pelanggan jujur. Semak dan pulihkan di sini.')] },
    'admin-wa': { kump: [{ k: 't', ik: '🧰', t: 'Alat WhatsApp' }], baris: [
      R(byT(/Pautan Hantar Siap/), 't', '🔗', 'Pautan Hantar Siap', 'Nak hantar pautan siap kepada pelanggan?', 'Menaip alamat dan butiran berulang kali memakan masa. Pautan siap mengisi semuanya.'),
      R(byT(/Balasan Pantas/), 't', '⚡', 'Balasan Pantas', 'Jawab soalan biasa dalam satu tekan', 'Soalan yang sama ditanya setiap hari. Salin jawapan siap ke WhatsApp Business.'),
      R(byT(/Arahan untuk AI agent/), 't', '🤖', 'Arahan AI Agent WhatsApp', 'Sediakan AI agent untuk WhatsApp', 'Arahan siap untuk AI agent WhatsApp supaya jawapannya ikut polisi MYRIDERKU.')] }
  };
  var c = CFG[pg]; if (!c) return;
  MRKLaciHP.pasang({ id: 'ad-' + pg, pane: P, letak: function (w, p) { p.append(w); }, kump: c.kump, baris: c.baris });
})();
