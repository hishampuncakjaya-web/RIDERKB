/* MYRIDERKU — ✨ Ciri Terkini di laman utama (Hook → Masalah → Penyelesaian → CTA).
   Hanya ciri yang suisnya AKTIF (featureFlags awam) dipaparkan: tiada promosi ciri yang belum hidup, tiada angka rekaan,
   tiada kadar komisen / markup / maklumat dalaman. Susunan berputar setiap hari supaya laman sentiasa segar.
   PERATURAN PEMBANGUNAN: setiap suis baharu dalam functions/features.js MESTI ada entri di CIRI atau disenaraikan di DALAMAN
   (diperiksa oleh functions/tests/ciri-landing.test.js) — jadi laman utama sentiasa dikemas kini bersama setiap ciri. */
(function (g) {
  'use strict';
  /* [kunci suis, peranan p=pelanggan v=peniaga r=rider k=komuniti, ikon, tajuk, [hook...], masalah, penyelesaian, teks CTA, url pilihan] */
  var CIRI = [
    ['flashSale', 'p', '⚡', 'Flash Sale', ['Harga jatuh, masa terhad!', 'Rebut sebelum habis!'], 'Nak makan sedap tapi bajet ketat.', 'Kedai tempatan buat Flash Sale — diskaun sebenar dengan stok & masa terhad.', 'Lihat Flash Sale'],
    ['bajetSaya', 'p', '💰', 'Bajet Saya', ['RM10 je dalam poket?', 'Bajet ketat hujung bulan?'], 'Pening kira menu mana yang muat dengan duit yang ada.', 'Taip bajet anda — kami tunjuk menu kedai berdekatan yang muat, termasuk upah hantar.', 'Cuba Bajet Saya'],
    ['setCombo', 'p', '🍱', 'Set Combo Jimat', ['Beli set, terus jimat.'], 'Beli satu-satu jadi lebih mahal.', 'Kedai gabungkan menu dalam satu set — harga set lebih murah daripada beli berasingan.', 'Cari Set Combo'],
    ['riderKegemaran', 'p', '❤️', 'Rider Kegemaran', ['Suka rider yang sama?'], 'Setiap kali dapat rider berbeza, kena terangkan alamat dari awal.', 'Tanda rider kegemaran anda — pesanan seterusnya ditawarkan kepadanya dahulu jika dia berdekatan.', 'Pesan sekarang'],
    ['tagMakanan', 'p', '🏷️', 'Tag Makanan & Penapis', ['Tak makan pedas? Ada alahan kacang?'], 'Susah nak tahu makanan mana sesuai untuk keluarga.', 'Kedai tanda Halal, Pedas, Vegetarian, Tanpa Kacang & Sesuai Kanak-kanak — tapis sekali tekan.', 'Tapis menu'],
    ['resitRasmi', 'p', '🧾', 'Resit Rasmi', ['Nak claim dengan majikan?'], 'Resit hilang, tuntutan pejabat tergendala.', 'Muat turun, cetak atau kongsi resit rasmi setiap pesanan kedai yang selesai.', 'Mula pesan'],
    ['hadPesanan', 'v', '🚦', 'Had Pesanan Serentak', ['Dapur tak menang tangan?'], 'Pesanan masuk serentak, makanan lambat, pelanggan marah.', 'Tetapkan had pesanan serentak — bila penuh, pelanggan baharu diminta cuba sebentar lagi.', 'Buka kedai'],
    ['baucarKedai', 'p', '🎟️', 'Baucar Kedai', ['Ada kod diskaun kedai?'], 'Promosi kedai kegemaran selalu terlepas.', 'Guna baucar kedai terus di checkout — diskaun dipaparkan jelas sebelum bayar.', 'Lihat kedai'],
    ['kadCop', 'p', '🎫', 'Kad Cop Setia', ['Setia dengan kedai? Dapat ganjaran.'], 'Beli selalu di kedai sama tapi tiada penghargaan.', 'Kumpul cop setiap pesanan selesai — cukup cop, dapat baucar diskaun kedai itu.', 'Mula kumpul cop'],
    ['beliBeramai', 'p', '👥', 'Beli Beramai-ramai', ['Ajak kawan, harga turun!'], 'Harga satu orang beli tak berbaloi.', 'Bila cukup peserta, harga turun untuk semua yang sertai.', 'Sertai beramai'],
    ['pesanBersama', 'p', '👥', 'Pesan Bersama', ['Makan ramai-ramai di pejabat?'], 'Kumpul pesanan kawan sekerja memang memeningkan.', 'Satu troli berkumpulan, setiap orang pilih sendiri — satu penghantaran sahaja.', 'Pesan bersama'],
    ['troliTertinggal', 'p', '🛒', 'Peringatan Troli', ['Terlupa nak checkout?'], 'Dah pilih menu, tiba-tiba sibuk, terus terlupa.', 'Kami ingatkan sekali dengan lembut — troli anda masih tersimpan.', 'Buka troli'],
    ['pesananBerulang', 'p', '🔁', 'Pesanan Berulang', ['Sarapan sama setiap pagi?'], 'Ulang pesan benda yang sama setiap hari.', 'Tetapkan hari & masa — kami ingatkan, anda sahkan sekali tekan. Tiada caj automatik.', 'Tetapkan sekarang'],
    ['langgananKedai', 'p', '🔁', 'Langganan Kedai', ['Nak makanan sampai ikut jadual?'], 'Setiap hari kena ingat untuk pesan.', 'Langgan kedai pilihan — pra-pesanan dibuat ikut hari & masa yang anda pilih.', 'Langgan kedai'],
    ['jadualPesanan', 'p', '🗓️', 'Pesanan Dijadualkan', ['Nak pesan untuk esok?'], 'Kedai belum buka bila anda ada masa untuk pesan.', 'Pra-pesan sehingga 3 hari lebih awal di kedai yang menerima tempahan.', 'Jadualkan'],
    ['tambahSekali', 'p', '➕', 'Tambah Sekali', ['Lupa nak tambah air?'], 'Baru perasan nak tambah item lepas bayar.', 'Cadangan item kecil dari kedai sama terus di checkout.', 'Pesan sekarang'],
    ['profilRumah', 'p', '🏠', 'Profil Rumah', ['Penat tulis nota yang sama?'], 'Setiap kali kena tulis "kurang pedas, tiada kacang".', 'Simpan pilihan rumah anda sekali — nota diisi automatik di checkout.', 'Isi profil'],
    ['cadanganKonteks', 'p', '💡', 'Cadangan Ikut Masa', ['Tak tahu nak makan apa?'], 'Buka app, scroll lama, tak jumpa idea.', 'Cadangan ikut waktu — sarapan, minum petang, minggu gaji atau hujung bulan.', 'Lihat cadangan'],
    ['untukAnda', 'p', '✨', 'Untuk Anda', ['Menu yang anda suka, di depan mata.'], 'Menu kegemaran tenggelam antara ratusan pilihan.', 'Suapan peribadi ikut pesanan anda, kedai yang anda ikuti & menu laris berdekatan.', 'Terokai'],
    ['kamiRindu', 'p', '💛', 'Kami Rindu Anda', ['Lama tak singgah?'], 'Terlepas menu baharu kedai kegemaran.', 'Satu peringatan mesra bila kedai kegemaran ada sesuatu yang baharu.', 'Lihat kedai'],
    ['bilaBuka', 'p', '🔔', 'Beritahu Bila Buka', ['Kedai kegemaran tutup?'], 'Asyik buka app semata-mata nak tengok kedai dah buka ke belum.', 'Tekan "Beritahu saya" — kami hantar satu notifikasi bila kedai dibuka.', 'Lihat kedai'],
    ['anggaranSampai', 'p', '⏱️', 'Anggaran Sampai', ['Bila makanan sampai?'], 'Tak pasti nak tunggu berapa lama.', 'Julat minit daripada masa sedia sebenar kedai dan perjalanan rider.', 'Pesan sekarang'],
    ['jaminanTepat', 'p', '⏱️', 'Jaminan Tepat Masa', ['Kedai lambat? Anda tetap untung.'], 'Penat menunggu pesanan yang lambat disiapkan.', 'Jika kedai lewat siap melebihi had, anda dapat kredit untuk pesanan seterusnya.', 'Pesan sekarang'],
    ['skorKualiti', 'p', '⭐', 'Skor Kualiti Kedai', ['Kedai mana yang boleh dipercayai?'], 'Susah nak pilih kedai yang konsisten.', 'Skor & lencana dikira daripada prestasi sebenar kedai — bukan ulasan palsu.', 'Lihat kedai'],
    ['lencanaPantas', 'p', '⚡', 'Lencana Kedai Pantas', ['Lapar sangat? Pilih yang pantas.'], 'Tak tahu kedai mana yang cepat siap.', 'Lencana Kedai Pantas diberi automatik kepada kedai yang terbukti cepat & jarang batal.', 'Cari kedai pantas'],
    ['superGerai', 'p', '🏅', 'Super Gerai', ['Gerai paling dipercayai di kawasan anda.'], 'Gerai baru atau lama — mana satu bagus?', 'Lencana Super Gerai dikira harian daripada data pesanan sebenar.', 'Lihat gerai'],
    ['modRamadan', 'p', '🌙', 'Bazar Ramadan', ['Bazar Ramadan dalam poket!'], 'Sesak, panas, tak sempat cari juadah sebelum berbuka.', 'Pesan juadah bazar dengan slot sebelum berbuka & sahur, lengkap kiraan waktu berbuka.', 'Ke Bazar'],
    ['tempahanPukal', 'p', '🍱', 'Tempahan Pukal & Katering', ['Ada kenduri atau mesyuarat?'], 'Cari katering dan bincang harga memakan masa.', 'Tempah pukal terus daripada kedai tempatan — kenduri, tahlil, mesyuarat.', 'Tempah pukal'],
    ['pesanKaunter', 'p', '🧾', 'Pesan di Kaunter', ['Tak suka beratur?'], 'Barisan panjang di kaunter waktu puncak.', 'Imbas QR di kedai, pesan & bayar dalam app, ambil bila siap.', 'Cari kedai'],
    ['hantarHadiah', 'p', '🎁', 'Hantar Hadiah', ['Nak kejutkan orang tersayang?'], 'Jauh, tak dapat beri hadiah sendiri.', 'Pesan dari kedai untuk orang lain — siap kad ucapan & mod kejutan.', 'Hantar hadiah'],
    ['sumbangHidangan', 'p', '🤲', 'Sumbang Hidangan', ['Nak bersedekah makanan?'], 'Tak tahu siapa yang benar-benar memerlukan.', 'Belanja hidangan untuk penerima yang disahkan Pasukan Pengesahan MYRIDERKU.', 'Sumbang hidangan'],
    ['ebaucarHadiah', 'p', '🎁', 'E-baucar Hadiah', ['Hadiah yang pasti digunakan.'], 'Tak tahu nak beri hadiah apa.', 'Beri E-baucar — penerima pilih sendiri makanan atau barang di kedai tempatan.', 'Beli E-baucar'],
    ['ganjaranVip', 'p', '🎁', 'Ganjaran & VIP', ['Setiap pesanan ada nilainya.'], 'Belanja selalu, tiada apa-apa ganjaran.', 'Kumpul mata daripada pesanan selesai, naik tahap & buka baucar VIP kedai.', 'Lihat ganjaran'],
    ['wrapped', 'p', '🎁', 'MYRIDERKU Wrapped', ['Apa kisah makan anda tahun ini?'], '', 'Ringkasan tahunan peribadi yang seronok untuk dikongsi.', 'Lihat Wrapped'],
    ['hantarBarang', 'p', '📦', 'Hantar Barang & Dokumen', ['Barang tertinggal di rumah?'], 'Nak hantar dokumen atau barang dalam bandar, tiada masa.', 'Tempah rider tempatan untuk hantar barang & dokumen, dengan bukti serahan.', 'Hantar barang'],
    ['titikAmbil', 'p', '📍', 'Titik Ambil', ['Tiada orang di rumah?'], 'Bungkusan terlepas bila anda keluar.', 'Kedai rakan simpan bungkusan — ambil sendiri dengan kod 6 digit.', 'Ketahui lanjut'],
    ['tolongBelikan', 'p', '🛍️', 'Tolong Belikan', ['Tak sempat ke kedai?'], 'Barang keperluan habis, tiada masa keluar.', 'Beri senarai belian & had belanja — rider belikan dan tunjuk resit bergambar.', 'Tolong belikan'],
    ['tolongBayarDahulu', 'p', '💳', 'Tolong Belikan (Bayar Dahulu)', ['Lebih selamat, lebih mudah.'], 'Risau rider perlu guna duit sendiri dahulu.', 'Bayar dahulu dalam app; rider belikan untuk anda dengan resit sebagai bukti.', 'Cuba sekarang'],
    ['servisRumah', 'p', '🛠️', 'Servis Rumah', ['Paip bocor? Aircond tak sejuk?'], 'Susah cari tukang yang dipercayai.', 'Tempah penyedia servis yang disahkan — tukang, elektrik, aircond, cuci rumah.', 'Tempah servis'],
    ['pasar', 'k', '🛍️', 'Pasar MYRIDERKU', ['Barang tak guna jadi duit.'], 'Nak jual barang terpakai, tiada pembeli & penghantaran.', 'Jual-beli dengan jiran setempat, chat terus & tempah rider untuk hantar.', 'Ke Pasar', 'pasar.html'],
    ['pasarBorong', 'v', '🏭', 'Pasar Borong Tempatan', ['Stok lebih murah, terus dari pembekal.'], 'Cari pembekal yang sah & harga borong memakan masa.', 'Pembekal disahkan, harga ikut kuantiti & butang Minta Sebut Harga.', 'Lihat borong'],
    ['waktuNiaga', 'v', '⏰', 'Waktu Berniaga & Cuti', ['Lupa tutup kedai dalam app?'], 'Pesanan masuk masa kedai sudah tutup atau bercuti.', 'Tetapkan jam buka setiap hari & tarikh cuti — kedai buka dan tutup sendiri.', 'Buka kedai'],
    ['laporanMingguan', 'v', '📈', 'Laporan Mingguan', ['Kedai anda makin maju?'], 'Tak tahu jualan naik atau turun.', 'Setiap Isnin: jualan, banding minggu lepas, menu terlaris & waktu paling sibuk.', 'Buka kedai'],
    ['vendorPro', 'v', '📊', 'Vendor Pro', ['Kenali pelanggan anda.'], 'Tak tahu menu mana tak laku & bila waktu puncak.', 'Laporan lanjutan: waktu puncak, menu tak laku, pelanggan berulang.', 'Ketahui lanjut'],
    ['siaranKedai', 'v', '📣', 'Siaran Kedai', ['Ada menu baharu? Beritahu pengikut!'], 'Promosi di media sosial tenggelam.', 'Hantar siaran terus kepada pengikut kedai anda dalam app.', 'Buka kedai'],
    ['ikutiKedai', 'p', '➕', 'Ikuti Kedai', ['Jangan terlepas menu baharu.'], 'Menu baharu kedai kegemaran tak sampai kepada anda.', 'Ikuti kedai — dapat berita menu baharu & promosi mereka.', 'Cari kedai'],
    ['menuHarian', 'v', '📋', 'Kad Menu Harian', ['Menu hari ini, terus ke WhatsApp taman.'], 'Taip menu setiap hari untuk kumpulan WhatsApp.', 'Kad menu harian siap dijana — kongsi sekali tekan ikut kawasan.', 'Buka kedai'],
    ['iklanKedai', 'v', '📣', 'Iklan Kedai', ['Mahu kedai anda di depan?'], 'Kedai baharu sukar dilihat pelanggan.', 'Pakej Kedai Ditaja di laman utama pelanggan.', 'Ketahui lanjut'],
    ['cabutanBertuah', 'v', '🎁', 'Cabutan Bertuah', ['Hadiah menarik, pelanggan datang lagi.'], 'Sukar menarik pelanggan berulang.', 'Anjurkan cabutan kedai — pelanggan sertai melalui pesanan sebenar.', 'Buka kedai'],
    ['kedaiDicari', 'v', '🔍', 'Kedai Dicari', ['Pelanggan sedang cari kedai seperti anda!'], 'Peniaga tak tahu apa yang orang kawasan mahu.', 'Senarai permintaan sebenar daripada carian pelanggan yang belum ada kedai.', 'Buka kedai'],
    ['sokongKedai', 'p', '🙌', 'Sokong & Cadang Kedai', ['Kedai kegemaran belum ada?'], 'Kedai yang anda suka belum dalam app.', 'Cadang & sokong kedai — kami jemput mereka sertai.', 'Cadang kedai'],
    ['jemputPeniaga', 'k', '🤝', 'Jemput Peniaga', ['Kenal peniaga hebat?'], 'Peniaga kecil sukar ke dalam talian.', 'Kongsi pautan jemputan anda — bantu peniaga setempat buka kedai digital.', 'Jemput peniaga'],
    ['rajaJemput', 'k', '🏆', 'Raja Jemput', ['Siapa pembuka kawasan anda?'], '', 'Papan pengiktirafan mingguan siapa paling banyak membawa kedai aktif.', 'Lihat papan'],
    ['kadQr', 'k', '📱', 'Kad QR Saya', ['Sebar MYRIDERKU dengan satu imbasan.'], 'Susah nak terangkan app kepada orang lain.', 'Stiker, poster & wallpaper QR jemputan peribadi — siap untuk dicetak.', 'Buat Kad QR'],
    ['kadViral', 'k', '📸', 'Kad Kongsi Episod', ['Kawasan anda sedang mencari…'], '', 'Kad gambar automatik dengan angka sebenar — sedia untuk dikongsi.', 'Lihat'],
    ['beritaKawasan', 'k', '📰', 'Berita Kawasan', ['Apa baharu di kawasan anda?'], 'Terlepas kedai baharu & promosi berdekatan.', 'Kedai baharu, menu baharu, promosi & hebahan rasmi kawasan anda.', 'Baca berita'],
    ['komuniti', 'k', '💬', 'Komuniti MYRIDERKU', ['Kongsi, puji, sokong.'], '', 'Suapan komuniti setempat — pelanggan, peniaga & rider.', 'Masuk Komuniti', 'komuniti.html'],
    ['komunitiKawasan', 'k', '🏘️', 'Komuniti Kawasan', ['Jiran tetangga dalam satu tempat.'], '', 'Ruang komuniti ikut kawasan dengan pengumuman rasmi.', 'Masuk Komuniti', 'komuniti.html'],
    ['stori', 'k', '⏳', 'Stori 24 Jam', ['Kongsi momen hari ini.'], '', 'Gambar & teks yang hilang selepas sehari.', 'Lihat Stori', 'komuniti.html'],
    ['ulasanPesanan', 'k', '📷', 'Ulasan Bergambar', ['Makanan sedap? Tunjuk!'], 'Ulasan tanpa gambar sukar dipercayai.', 'Ulasan bergambar daripada pesanan sebenar yang selesai.', 'Lihat ulasan', 'komuniti.html'],
    ['gambarKomuniti', 'k', '🖼️', 'Gambar Komuniti', ['Satu gambar seribu cerita.'], '', 'Kongsi gambar dalam siaran, stori & ulasan.', 'Masuk Komuniti', 'komuniti.html'],
    ['cabaran', 'k', '🏅', 'Cabaran Mingguan', ['Sanggup sahut cabaran?'], '', 'Cabaran mingguan dengan juara & lencana pengiktirafan.', 'Lihat cabaran', 'komuniti.html'],
    ['cabaranKawasan', 'k', '🗺️', 'Misi & Battle Kawasan', ['Kawasan mana paling aktif?'], '', 'Misi poskod & battle kawasan mingguan — pengiktirafan untuk komuniti.', 'Lihat misi', 'komuniti.html'],
    ['undian', 'k', '🗳️', 'Undian Komuniti', ['Suara anda penting.'], '', 'Undian dalam suapan komuniti.', 'Undi sekarang', 'komuniti.html'],
    ['kegiatanSosial', 'k', '🤝', 'Kegiatan Sosial', ['Jom gotong-royong!'], '', 'Aktiviti kebajikan & gotong-royong komuniti setempat.', 'Sertai', 'komuniti.html'],
    ['lencana', 'k', '🎖️', 'Lencana Pencapaian', ['Setiap usaha dihargai.'], '', 'Lencana pencapaian daripada aktiviti sebenar anda.', 'Lihat lencana', 'komuniti.html'],
    ['pasukan', 'k', '👥', 'Pasukan Affiliate', ['Lebih kuat bersama.'], '', 'Bina pasukan, raikan kejayaan & berbual bersama ahli.', 'Ketahui lanjut'],
    ['kotakCadangan', 'k', '💡', 'Kotak Cadangan', ['Ada idea untuk MYRIDERKU?'], '', 'Hantar cadangan, masalah atau pujian terus kepada Pasukan MYRIDERKU.', 'Hantar cadangan'],
    ['janaPendapatan', 'k', '📈', 'Jana Pendapatan', ['Nak mula menjana pendapatan?'], 'Tak tahu langkah pertama.', 'Panduan langkah demi langkah untuk Rider, Peniaga & Affiliate.', 'Mula sekarang'],
    ['prestasi', 'r', '🏆', 'Prestasi & Ranking', ['Siapa rider terbaik minggu ini?'], '', 'Mata prestasi, peringkat & ranking daripada kerja sebenar.', 'Jadi rider'],
    ['riderOS', 'r', '🖥️', 'Rider OS', ['Paparan kerja yang lebih pantas.'], '', 'Paparan Command Centre pilihan untuk rider yang mahu semua maklumat di satu skrin.', 'Jadi rider'],
    ['riderStandby', 'r', '🛵', 'Rider Standby Kawasan', ['Sedia untuk job?'], 'Rider menunggu tanpa tahu permintaan ada atau tidak.', 'Tekan "Saya sedia" — kedai & pelanggan nampak rider bersedia di kawasan.', 'Jadi rider'],
    ['zonSibuk', 'r', '🔥', 'Zon Sibuk Rider', ['Di mana job paling banyak?'], 'Meronda tanpa arah membazir minyak.', 'Kawasan ambil paling sibuk ikut jam, daripada data pesanan sebenar.', 'Jadi rider'],
    ['petaPermintaan', 'r', '🗺️', 'Peta Permintaan', ['Kawasan mana perlukan rider?'], '', 'Peta kawasan yang memerlukan rider & waktu biasa sibuk.', 'Jadi rider'],
    ['hantarBerkumpulan', 'r', '🧺', 'Hantar Berkumpulan', ['Satu kedai, dua job.'], 'Balik ke kedai yang sama berulang kali.', 'Job baharu dari kedai yang sama ditawarkan dahulu kepada rider yang masih di situ.', 'Jadi rider'],
    ['riderAktif', 'r', '⏱️', 'Rider Aktif', ['Konsisten setiap hari?'], '', 'Masa online hari ini, streak harian & amaran kawasan sibuk.', 'Jadi rider'],
    ['rajaJemputRider', 'r', '🛵', 'Raja Jemput Rider', ['Ajak kawan jadi rider.'], '', 'Papan mingguan siapa paling banyak membawa rider aktif.', 'Jadi rider'],
    ['iklanPasar', 'k', '⭐', 'Iklan Tonjol Pasar', ['Iklan anda di atas sekali.'], '', 'Tonjolkan iklan jual-beli, kerja atau rumah sewa di Pasar.', 'Ke Pasar', 'pasar.html']
  ].filter(function (x) { return x[2]; });
  /* Suis dalaman / operasi / kewangan / belum dilancar — tidak dipromosikan di laman utama. */
  var DALAMAN = ['bayaranOnline', 'pengeluaran', 'pushTelefon', 'topup', 'iklanJejak', 'pusatTuntutan', 'penjagaTersekat', 'cegahTuntutan', 'skorPercaya', 'kenderaanKereta',
    'pindahWang', 'modalPusingan', 'beliGunaBaki', 'ridePenumpang', 'iklanBerbayar'];
  var URLS = { p: 'customer-shop.html', v: 'vendor.html', r: 'rider.html', k: 'komuniti.html' };
  var ROLE = [['p', '🛒 Pelanggan'], ['v', '🏪 Peniaga'], ['r', '🛵 Rider'], ['k', '🌏 Komuniti']];

  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var day = Math.floor((Date.now() + 8 * 3600e3) / 86400e3);   // hari MYT — susunan & hook berputar setiap hari
  var rnd = function (s) { var x = Math.sin(s) * 1e4; return x - Math.floor(x); };
  var ref = function () { try { return localStorage.getItem('mrk_ref') || ''; } catch (e) { return ''; } };
  var link = function (c) { var u = c[8] || URLS[c[1]]; var r = ref(); return u + (r ? (u.indexOf('?') < 0 ? '?' : '&') + 'ref=' + encodeURIComponent(r) : ''); };
  var hook = function (c, i) { var h = c[4]; return h[(day + i) % h.length]; };

  function flags() {
    try { var c = JSON.parse(sessionStorage.getItem('mrk_ff') || 'null'); if (c && Date.now() - c.at < 600000) return Promise.resolve(c.f); } catch (e) {}
    var base = String((g.RKB_CFG && g.RKB_CFG.apiUrl) || '').replace(/\/$/, '');
    if (!base) return Promise.resolve(null);
    return fetch(base + '/api/call?fn=featureFlags', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"data":null}' })
      .then(function (r) { return r.json(); }).then(function (j) { var f = j && j.result && j.result.flags; if (f) try { sessionStorage.setItem('mrk_ff', JSON.stringify({ at: Date.now(), f: f })); } catch (e) {} return f || null; })
      .catch(function () { return null; });
  }

  function mount(box) {
    if (!box) return;
    flags().then(function (f) {
      if (!f) return;
      var on = CIRI.filter(function (c) { return f[c[0]] === true; });
      if (!on.length) return;   // tiada ciri aktif → bahagian kekal tersembunyi (tiada paparan palsu)
      on.sort(function (a, b) { return rnd(day * 31 + a[0].length * 7 + a[0].charCodeAt(0)) - rnd(day * 31 + b[0].length * 7 + b[0].charCodeAt(0)); });
      var roles = ROLE.filter(function (r) { return on.some(function (c) { return c[1] === r[0]; }); }), cur = roles[0][0], all = false;
      var draw = function () {
        var L = on.filter(function (c) { return c[1] === cur; }), show = all ? L : L.slice(0, 6);
        box.innerHTML = '<div class="ct-h"><h3>✨ Ciri Terkini di MYRIDERKU</h3><p>Masalah harian, penyelesaian tempatan. Semua yang di bawah sudah boleh digunakan hari ini.</p></div>'
          + '<div class="ct-tabs" role="tablist">' + roles.map(function (r) { return '<button type="button" role="tab" aria-selected="' + (r[0] === cur) + '" class="' + (r[0] === cur ? 'on' : '') + '" data-ctr="' + r[0] + '">' + r[1] + '</button>'; }).join('') + '</div>'
          + '<div class="ct-grid">' + show.map(function (c, i) {
            return '<article class="ct-card"><div class="ct-t"><span class="ct-i">' + c[2] + '</span>' + esc(c[3]) + '</div><div class="ct-hook">' + esc(hook(c, i)) + '</div>'
              + (c[5] ? '<div class="ct-m">😩 ' + esc(c[5]) + '</div>' : '') + '<div class="ct-s">✅ ' + esc(c[6]) + '</div>'
              + '<div class="ct-a"><a class="ct-cta" href="' + esc(link(c)) + '">' + esc(c[7]) + ' →</a><button type="button" class="ct-sh" data-cts="' + esc(c[0]) + '" aria-label="Kongsi ' + esc(c[3]) + '">📤</button></div></article>';
          }).join('') + '</div>'
          + (L.length > 6 && !all ? '<button type="button" class="ct-more" data-ctm="1">Lihat semua ' + L.length + ' ciri →</button>' : '');
      };
      box.onclick = function (e) {
        var t = e.target.closest('[data-ctr]'); if (t) { cur = t.dataset.ctr; all = false; draw(); return; }
        if (e.target.closest('[data-ctm]')) { all = true; draw(); return; }
        var s = e.target.closest('[data-cts]'); if (!s) return;
        var c = on.filter(function (x) { return x[0] === s.dataset.cts; })[0]; if (!c) return;
        var u = new URL(link(c), location.href).href, txt = hook(c, 0) + (c[5] ? ' ' + c[5] : '') + '\n✅ ' + c[6] + '\n👉 ' + c[7] + ' di MYRIDERKU: ' + u;
        if (navigator.share) navigator.share({ title: 'MYRIDERKU — ' + c[3], text: txt }).catch(function () {});
        else if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { s.textContent = '✓'; }, function () {});
      };
      var sec = box.closest ? box.closest('section') : null; if (sec) sec.hidden = false; box.hidden = false; draw();
    });
  }
  g.MRKCiri = { CIRI: CIRI, DALAMAN: DALAMAN, mount: mount };
})(typeof window !== 'undefined' ? window : globalThis);
