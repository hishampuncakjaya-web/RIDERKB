/* 🎬 Skrip Video AI (Dis 2026) — PERCUMA & AUTO. Struktur Hook → Masalah → Penyelesaian → CTA.
   Disusun dengan templat DALAM telefon (tiada panggilan AI, kos sifar kepada MYRIDERKU).
   Hasil: (1) prompt video lengkap untuk Google Flow / Gemini / Meta AI (akaun pengguna sendiri),
          (2) skrip dialog Bahasa Melayu, (3) kapsyen + hashtag, (4) terus jadi Video Kilat.
   Tiada harga, tiada dakwaan palsu. Suis Admin: videoKilat. API: MRKSkrip.open({role, nama, kat}) */
(function (g, d) {
  'use strict';
  if (g.MRKSkrip) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  /* Bank ayat ikut kategori. {N} = nama produk/kedai. Setiap jana memilih gabungan berbeza (tidak berulang berturut). */
  var K = {
    makanan: { l: '🍛 Makanan', v: 'delicious local Malaysian food, steam rising, close-up',
      a: ['Dah lapar, anak merengek, nak keluar pula hujan lebat…', 'Sampai kedai, makanan dah habis. Penat je pergi.'], r: ['Kita semua pernah lalui malam macam ni, kan?', 'Ramai je yang sama — kerja penat, nak makan sedap.'], h: ['Lapar tengah malam, tapi malas nak keluar?', 'Ni rahsia makan sedap tanpa beratur!', 'Korang pernah rasa {N}? Serius, jangan skip!', 'Hujan lebat, perut berbunyi… apa nak buat?'],
      m: ['Kedai jauh, parking susah, beratur pula lama.', 'Nak masak dah penat, order luar mahal caj macam-macam.', 'Teringin makan sedap, tapi tak sempat keluar rumah.'],
      p: ['Sekarang boleh pesan {N} terus dalam MYRIDERKU — rider tempatan hantar sampai depan pintu.', 'Buka MYRIDERKU, pilih {N}, tekan pesan. Siap! Rider kawasan sendiri yang hantar.', '{N} dah ada dalam MYRIDERKU. Panas-panas sampai rumah.'] },
    runcit: { l: '🛒 Runcit', v: 'neat local grocery items, fresh produce, everyday household goods',
      a: ['Masakan dah separuh jalan, bahan pula tak cukup.', 'Kena berhenti masak, bersiap, redah jalan sesak.'], r: ['Mesti korang pernah kena juga, kan?', 'Semua mak-mak faham situasi ni.'], h: ['Barang dapur habis waktu nak masak?', 'Stop! Jangan keluar rumah semata-mata nak beli gula.', 'Ni cara paling senang beli barang dapur.'],
      m: ['Nak ke kedai kena bersiap, panas, jalan sesak.', 'Lupa beli satu barang, kena patah balik lagi.', 'Anak kecil di rumah, susah nak keluar.'],
      p: ['{N} kini dalam MYRIDERKU — senaraikan barang, rider tempatan belikan & hantar.', 'Pesan {N} melalui MYRIDERKU, terus sampai ke rumah.'] },
    fesyen: { l: '👕 Fesyen', v: 'stylish modest Malaysian fashion, outfit try-on, mirror shot',
      a: ['Majlis dah dekat, baju masih belum ada.', 'Dah beli, sampai lambat pula — tak sempat pakai.'], r: ['Ramai yang alami benda sama setiap musim raya.', 'Korang pun pernah, kan?'], h: ['Outfit raya / kenduri belum ada lagi?', 'Ni pilihan baju yang ramai tanya!', 'Nak nampak kemas tapi bajet terhad?'],
      m: ['Pusing mall penat, saiz pula tak ada.', 'Beli online jauh, lama sampai.'],
      p: ['{N} ada dalam MYRIDERKU — kedai tempatan, sampai lebih cepat.', 'Dapatkan {N} melalui MYRIDERKU, rider tempatan hantar terus.'] },
    kecantikan: { l: '💄 Kecantikan', v: 'clean skincare and beauty products on a vanity, soft light',
      a: ['Dah habis stok, rutin pula tergendala.', 'Nak keluar beli, masa pula tak ada.'], r: ['Ramai yang sibuk macam kita.', 'Kita semua nak yang mudah, kan?'], h: ['Rutin penjagaan diri korang macam mana?', 'Barang penjagaan diri habis, nak keluar malas?'],
      m: ['Kedai jauh, kena cari parking, beratur.', 'Nak cepat tapi tak sempat singgah.'],
      p: ['{N} kini dalam MYRIDERKU — pesan dan rider tempatan hantar terus.', 'Dapatkan {N} melalui MYRIDERKU, senang dan cepat.'] },
    servis: { l: '📦 Hantar Barang', v: 'friendly local service worker, tools, helpful neighbourhood vibe',
      a: ['Barang penting, tapi tak tahu siapa boleh dipercayai.', 'Lewat sikit, urusan terus tergendala.'], r: ['Ramai pernah lalui saat cemas macam ni.', 'Kita semua pernah, kan?'], h: ['Ada barang nak dihantar segera?', 'Dokumen tertinggal, hari ni juga kena sampai?'],
      m: ['Nak hantar sendiri, kerja tak boleh tinggal.', 'Cari orang boleh dipercayai, susah.'],
      p: ['Guna MYRIDERKU — rider tempatan ambil & hantar, boleh jejak sepanjang jalan.', '{N} melalui MYRIDERKU: tempah, jejak, siap.'] },
    rider: { l: '🛵 Jadi Rider', v: 'Malaysian delivery rider on motorcycle, helmet, sunny local town street',
      a: ['Bil masuk tiap bulan, simpanan makin nipis.', 'Nak cari kerja kedua, masa pula tak mengizinkan.'], r: ['Ramai dalam situasi sama, jangan rasa seorang.', 'Korang pun rasa benda yang sama, kan?'], h: ['Nak duit tambahan ikut masa sendiri?', 'Ada motor? Ni peluang jana pendapatan!', 'Kerja part-time yang ramai tak tahu.'],
      m: ['Kos hidup naik, gaji tak cukup.', 'Nak kerja tapi masa tak tetap.'],
      p: ['Jadi Rider MYRIDERKU — online bila senang, terima pesanan kawasan sendiri, pendapatan terus ke wallet.', 'Daftar Rider MYRIDERKU, hantar pesanan jiran tetangga, kerja ikut masa sendiri.'] },
    affiliate: { l: '📣 Jadi Affiliate', v: 'friendly Malaysian adult sharing a local shop find with friends on a smartphone',
      h: ['Selalu kongsi kedai sedap dengan kawan?', 'Suka cadangkan barang bagus dekat orang?', 'Jumpa kedai best, simpan seorang je?', 'Kawan selalu tanya kau, nak beli kat mana?'],
      m: ['Kita kongsi merata, tapi kedai tu tak tahu pun datangnya daripada kita.', 'Nak bantu kedai jiran, tapi tak tahu nak mula dari mana.', 'Nak buat ayat dan poster sendiri, tak reti pula.'],
      a: ['Kedai yang bagus terus sunyi, sebab tak ramai yang tahu.', 'Akhirnya niat baik tu tinggal niat je.', 'Perkongsian kita hilang macam tu saja dalam chat.'],
      r: ['Ramai antara kita memang suka berkongsi.', 'Kita semua ada kedai kegemaran yang kita sayang.', 'Mula-mula segan, itu perkara biasa.'],
      p: ['Dengan MYRIDERKU Affiliate, anda dapat pautan sendiri untuk kongsi kedai, Rider dan app. Ganjaran ikut pesanan yang layak dan syarat.', 'MYRIDERKU Affiliate sediakan pautan, poster dan ayat siap. Anda kongsi yang anda suka. Ganjaran ikut syarat.', 'Jadi MYRIDERKU Affiliate: satu pautan atas nama anda, dan anda boleh lihat perkembangannya dalam app.'] },
    app: { l: '📱 Kenali MYRIDERKU', v: 'confident adult Malaysian presenter showing a smartphone, then a real local shop and delivery handover',
      a: ['Bayangkan setiap urusan kecil memaksa anda keluar, buang masa dan tinggalkan kerja yang sedang dibuat.', 'Bila kedai susah ditemui dan penghantaran tak tersedia, urusan mudah pun jadi panjang.'],
      r: ['Kita semua pernah ada masa barang diperlukan, tetapi masa untuk keluar memang tak ada.', 'Kalau anda pernah hadapi situasi ini, anda bukan seorang.'],
      h: ['Berhenti sekejap — kenapa urusan beli barang dan penghantaran masih perlu jadi susah?', 'Bayangkan boleh cari kedai, pesan barang dan atur penghantaran melalui satu platform.', 'Ada urusan nak diselesaikan tetapi tak sempat keluar? Dengar sini.'],
      m: ['Nak beli barang, kena cari kedai satu-satu. Bila perlu penghantaran, kena cari orang lain pula.', 'Kedai ada, barang ada — tetapi pelanggan dan peniaga belum tentu mudah bertemu.'],
      p: ['Dengan MYRIDERKU, pelanggan boleh meneroka kedai dan membuat pesanan, manakala peniaga boleh menawarkan produk melalui satu platform.', 'MYRIDERKU menghubungkan pelanggan, peniaga dan rider untuk urusan membeli serta penghantaran.', 'Cari kedai, pilih barang dan buat pesanan melalui MYRIDERKU — sokong peniaga tempatan sambil memudahkan urusan anda.'] },
    vendor: { l: '🏪 Buka Kedai', v: 'a home-based Malaysian seller preparing and neatly packing orders in a tidy home kitchen',
      a: ['Stok tinggal, tenaga habis, jualan pula tak bergerak.', 'Pelanggan nak beli, tapi tiada siapa nak hantar.'], r: ['Ramai peniaga rumah lalui benda yang sama.', 'Korang pun pernah rasa macam ni, kan?'],
      h: ['Masak sedap, tapi pelanggan sikit?', 'Ada produk sendiri? Jom jual lebih jauh!', 'Peniaga rumah, ni untuk korang!'],
      m: ['Nak buka kedai fizikal, sewa mahal.', 'Jual dalam grup je, pelanggan tak bertambah.'],
      p: ['Buka kedai di MYRIDERKU — senaraikan produk, rider tempatan hantar ke pelanggan sekitar.', 'Daftar kedai di MYRIDERKU, terima pesanan dan rider kawasan sendiri yang hantar.'] },
    pasar: { l: '🏮 Pasar', v: 'colourful local Malaysian market goods and small-shop products, lively neighbourhood feel',
      a: ['Pusing satu kedai ke satu kedai, penat dan buang masa.', 'Barang yang dicari tak jumpa, balik tangan kosong.'], r: ['Ramai yang suka barang kedai tempatan macam kita.', 'Kita semua nak cari dengan mudah, kan?'],
      h: ['Nak cari barang kedai sekitar dalam satu tempat?', 'Ni cara paling senang jelajah kedai tempatan!'],
      m: ['Kedai bersepah, tak tahu mana nak pergi.', 'Nak sokong kedai tempatan, tapi tak tahu di mana.'],
      p: ['Buka Pasar MYRIDERKU — kedai sekitar dalam satu tempat, rider tempatan hantar.', '{N} di Pasar MYRIDERKU — pilih, pesan, sampai ke rumah.'] }
  };
  var VCTA = ['Daftar kedai di MYRIDERKU — pautan di bio!', 'Tekan pautan, buka kedai anda hari ni!'];
  var ACTA = ['Tekan pautan dan jadi MYRIDERKU Affiliate!', 'Ambil pautan MYRIDERKU anda sendiri hari ini!', 'Jom kongsi bersama MYRIDERKU. Pautan di bawah!'];
  var PAUT = { rider: 'rider.html', vendor: 'vendor.html', affiliate: 'pembimbing.html', pasar: 'pasar.html', servis: 'customer.html?minta=1', app: '' };
  /* 🔗 Pautan ikut topik (ajak Rider → daftar Rider, dan seterusnya) + kod Affiliate pengguna. Produk / kedai yang dipilih kekal pautannya sendiri. */
  var pautan = function (kat, khas, u0) {
    if (khas && !/^(rider|vendor|affiliate|app|servis|pasar)$/.test(kat)) return khas;
    var c = (g.MRKRef && g.MRKRef.kod && g.MRKRef.kod()) || (/[?&]ref=([A-Za-z0-9]{4,16})/.exec((u0 || '') + ' ' + (khas || '')) || [])[1] || '', x = 'https://myriderku.com/' + (PAUT[kat] === undefined ? 'customer-shop.html' : PAUT[kat]);
    return c ? x + (x.indexOf('?') < 0 ? '?' : '&') + 'ref=' + c : x; };
  var CTA = ['Muat turun MYRIDERKU sekarang — pautan di bio!', 'Imbas kod QR / tekan pautan, terus pesan!', 'Cuba hari ni, sokong peniaga tempatan!', 'Jangan tunggu, pesan sekarang di MYRIDERKU!'];
  var RCTA = ['Daftar jadi Rider MYRIDERKU — pautan di bio!', 'Tekan pautan, daftar Rider hari ni!'];
  /* ➕ Stok ayat tambahan (Dis 2026) — lebih banyak gabungan supaya pengguna tidak bosan. Peraturan: tiada harga, tiada janji pendapatan, tiada kutuk pesaing. */
  var X = {
    makanan: { h: ['Malam-malam teringin sesuatu yang panas?', 'Siapa sini kaki makan? Angkat tangan!', 'Tengah kerja, perut dah berbunyi?', 'Baru balik kerja, dapur pun malas nak buka?', 'Hujung minggu, nak makan sedap tanpa bersiap?', 'Ni untuk korang yang selalu lapar waktu pelik!', 'Tak sempat masak hari ni? Tenang.', 'Bau dia je dah buat lapar…', 'Anak-anak minta makan sedap malam ni?', 'Rindu masakan kampung?'],
      m: ['Nak keluar, kena bersiap, cari parking lagi.', 'Kedai kegemaran jauh dari rumah.', 'Hujan, jalan sesak, perut pula lapar.', 'Penat kerja seharian, tak larat nak memasak.', 'Nak makan, tapi anak kecil tak boleh ditinggal.', 'Beratur panjang waktu puncak, buang masa.', 'Tak tahu kedai mana sedap di kawasan sendiri.', 'Waktu rehat singkat, kerja pula tak boleh tinggal.'],
      a: ['Perut makin lapar, mood pun makin hilang.', 'Akhirnya makan mi segera lagi untuk kali ketiga minggu ni.', 'Bila dah sampai, kedai pula dah tutup.', 'Masa rehat habis, makan pun tak sempat.', 'Anak-anak dah mula meragam sebab lapar.', 'Penat beratur, makanan pula dah sejuk.'],
      r: ['Siapa pernah? Komen "saya"!', 'Kita semua pernah jadi macam ni.', 'Normal la, semua orang sibuk sekarang.', 'Tak payah malu, ramai je macam ni.', 'Ni kisah hampir semua orang yang bekerja.', 'Mak ayah mesti faham sangat situasi ni.'],
      p: ['Tekan je dalam MYRIDERKU, {N} sampai depan pintu.', '{N} boleh dipesan dalam MYRIDERKU — rider kawasan sendiri yang hantar.', 'Duduk rumah, buka MYRIDERKU, pilih {N}. Senang.', 'Dengan MYRIDERKU, {N} datang kepada anda.', 'Pesan {N} di MYRIDERKU sambil berehat di rumah.', 'MYRIDERKU hubungkan anda dengan {N} dan rider tempatan.', 'Tak perlu keluar — {N} ada dalam MYRIDERKU.', 'Sokong peniaga tempatan, pesan {N} di MYRIDERKU.'] },
    runcit: { h: ['Garam habis tengah masak?', 'Siapa selalu lupa beli telur?', 'Nak masak, tapi peti sejuk kosong?', 'Barang dapur boleh sampai rumah?', 'Mak-mak sibuk, ni untuk korang!', 'Stok rumah dah tinggal sikit?', 'Nak tambah barang dapur minggu ni?', 'Tak sempat ke kedai hari ni?'],
      m: ['Kedai runcit dekat, tapi tak sempat pergi.', 'Bawa anak ke kedai, satu hal pula.', 'Barang berat, susah nak angkat seorang.', 'Tiada kenderaan nak ke kedai.', 'Hujan lebat, tak boleh keluar.', 'Kerja sampai malam, kedai dah nak tutup.'],
      a: ['Akhirnya masak tak jadi, makan luar lagi.', 'Pergi kedai untuk satu barang, masa sejam hilang.', 'Penat angkat barang, masa pula habis.', 'Anak dah lapar, bahan masih belum cukup.', 'Esok pagi nak masak sarapan, tapi bahan tak ada.'],
      r: ['Rumah mana yang tak pernah?', 'Kita semua pernah lupa satu barang penting.', 'Ramai suri rumah lalui benda yang sama setiap minggu.', 'Ni rutin biasa keluarga sibuk.', 'Mesti ada yang tengah senyum baca ni.'],
      p: ['Pesan barang dapur di MYRIDERKU, rider tempatan hantar terus.', 'Dalam MYRIDERKU, {N} sampai tanpa perlu keluar rumah.', 'Buka MYRIDERKU, pilih barang, siap — rider jiran sendiri yang hantar.', 'MYRIDERKU bawa kedai runcit ke depan pintu.', 'Sokong kedai runcit tempatan melalui MYRIDERKU.', 'Senaraikan, pesan, terima — semua dalam MYRIDERKU.'] },
    fesyen: { h: ['Nak gaya baru minggu ni?', 'Ni antara pilihan yang ramai cari!', 'Majlis hujung minggu, dah ada baju?', 'Siapa suka gaya simple tapi kemas?', 'Tudung baru untuk mood baru?', 'Outfit kerja dah bosan?', 'Nak hadiah untuk orang tersayang?', 'Gaya sopan pun boleh nampak bergaya!'],
      m: ['Nak beli, tapi takut saiz tak kena.', 'Kedai fesyen jauh, masa terhad.', 'Tunggu barang lama sampai.', 'Cari dari kedai ke kedai, penat.', 'Tak sempat keluar sebab kerja.'],
      a: ['Hari majlis dah esok, masih tiada pilihan.', 'Akhirnya pakai baju sama lagi.', 'Penat pusing, balik tangan kosong.', 'Barang sampai lepas majlis dah habis.', 'Masa habis, mood pun hilang.'],
      r: ['Ramai yang pernah panik sebelum majlis.', 'Kita semua nak nampak kemas, kan?', 'Mesti korang pun pernah kena.', 'Normal la, setiap musim perayaan memang macam ni.', 'Siapa pernah? Jujur!'],
      p: ['{N} dari kedai tempatan, kini dalam MYRIDERKU.', 'Pesan {N} di MYRIDERKU, rider tempatan hantar.', 'Gaya baru tanpa keluar rumah — {N} di MYRIDERKU.', 'MYRIDERKU hubungkan anda dengan kedai fesyen sekitar.', 'Sokong butik tempatan, dapatkan {N} di MYRIDERKU.'] },
    kecantikan: { h: ['Rutin malam dah lengkap?', 'Ni antara barang wajib dalam beg!', 'Siapa suka penjagaan diri yang simple?', 'Self-care tak semestinya susah!', 'Barang penjagaan diri dah tinggal sikit?', 'Nak hadiah untuk diri sendiri?', 'Rutin pagi tergendala?'],
      m: ['Nak beli, tapi kedai jauh.', 'Sibuk kerja, tak sempat singgah.', 'Lupa beli sampai stok habis.', 'Kedai dah tutup waktu balik kerja.', 'Nak keluar sekejap pun susah.'],
      a: ['Rutin tergendala berhari-hari.', 'Akhirnya terlupa terus.', 'Tunggu hujung minggu, masih tak sempat.', 'Masa untuk diri sendiri makin kurang.'],
      r: ['Ramai wanita bekerja faham situasi ni.', 'Kita semua perlukan masa untuk diri sendiri.', 'Mesti ada yang rasa sama.', 'Jangan risau, bukan korang seorang.'],
      p: ['Pesan {N} di MYRIDERKU, sampai tanpa perlu keluar.', '{N} ada di MYRIDERKU — rider tempatan hantar.', 'Rutin tak tergendala dengan MYRIDERKU.', 'Dapatkan {N} dari kedai tempatan melalui MYRIDERKU.', 'MYRIDERKU, cara mudah sokong kedai kecantikan tempatan.'] },
    servis: { h: ['Nak hantar barang hari ni juga?', 'Kunci tertinggal di rumah kawan?', 'Ada hadiah nak dihantar segera?', 'Barang tertinggal, orang tunggu di sana?', 'Nak hantar makanan untuk mak ayah?', 'Dokumen perlu sampai cepat?', 'Ada urusan, tapi tak boleh keluar?'],
      m: ['Nak hantar sendiri, jauh dan makan masa.', 'Kawan pula sibuk, tak boleh tolong.', 'Tiada kenderaan sendiri.', 'Jadual penuh dengan kerja.', 'Nak pastikan barang selamat sampai, risau.'],
      a: ['Urusan tergendala sebab satu barang.', 'Orang di sana dah lama menunggu.', 'Terpaksa ambil cuti semata-mata nak hantar barang.', 'Masa habis di jalan, kerja pula bertimbun.'],
      r: ['Semua orang pernah lalui saat macam ni.', 'Ramai yang sibuk macam kita.', 'Mesti korang pun pernah, kan?', 'Ni masalah biasa orang bekerja.'],
      p: ['Tempah hantar barang di MYRIDERKU — rider tempatan ambil dan hantar.', 'Dengan MYRIDERKU, barang dihantar dan boleh dijejak.', 'MYRIDERKU: tempah, jejak, siap.', 'Rider kawasan sendiri, urusan selesai dengan MYRIDERKU.', 'Kongsi pautan jejak kepada penerima melalui MYRIDERKU.'] },
    rider: { h: ['Ada masa terluang? Jom guna sebaik-baiknya!', 'Suka menunggang? Ni peluang untuk korang!', 'Nak kerja ikut masa sendiri?', 'Ni kerja sambilan yang dekat dengan rumah!', 'Ada motor dan masa lapang?', 'Nak bantu komuniti sambil jana pendapatan?', 'Pelajar, suri rumah, pekerja — semua boleh cuba!'],
      m: ['Kerja tetap tak fleksibel.', 'Nak tambah pendapatan, tapi tak tahu mula di mana.', 'Masa lapang banyak, tapi tak dimanfaatkan.', 'Kerja jauh dari rumah, kos minyak tinggi.', 'Nak kerja, tapi perlu jaga keluarga juga.'],
      a: ['Bulan demi bulan, simpanan tak bertambah.', 'Masa berlalu, peluang terlepas.', 'Rasa tertekan setiap kali bil sampai.', 'Nak bantu keluarga, tapi pilihan terhad.'],
      r: ['Ramai anak muda rasa benda yang sama.', 'Kita semua nak lebih ruang dalam hidup.', 'Bukan korang seorang, ramai sedang cari peluang.', 'Ramai ketua keluarga lalui fasa ni.'],
      p: ['Daftar Rider MYRIDERKU — pilih masa sendiri, hantar di kawasan sendiri.', 'Dengan MYRIDERKU, korang yang tentukan bila nak online.', 'Rider MYRIDERKU hantar pesanan jiran tetangga, dekat dengan rumah.', 'Jadi sebahagian Rider tempatan MYRIDERKU.', 'Online bila lapang, rehat bila perlu — itulah Rider MYRIDERKU.'] },
    app: { h: ['Satu app untuk macam-macam urusan?', 'Ni app tempatan yang ramai baru tahu!', 'Nak hidup lebih senang minggu ni?', 'Dah kenal MYRIDERKU?', 'Penat ke sana ke mari?', 'Makanan, barang, hantar — semua dalam satu?', 'Sokong peniaga tempatan dengan satu tekan!'],
      m: ['Keluar rumah untuk setiap urusan kecil.', 'Masa hujung minggu habis dengan urusan.', 'Kedai sekitar sukar dicari dalam talian.', 'Nak sokong kedai tempatan, tapi tak tahu caranya.', 'Setiap urusan perlu pergi tempat berbeza.'],
      a: ['Masa bersama keluarga makin kurang.', 'Minyak, masa dan tenaga habis di jalan.', 'Hujung minggu berlalu tanpa rehat.', 'Urusan kecil jadi besar.'],
      r: ['Semua keluarga moden lalui benda yang sama.', 'Kita semua nak lebih masa untuk keluarga.', 'Mesti korang pun penat, kan?', 'Ramai yang tengah cari cara lebih mudah.'],
      p: ['MYRIDERKU — kedai tempatan, rider tempatan, dalam satu app.', 'Dengan MYRIDERKU, urusan selesai dari rumah.', 'Muat turun MYRIDERKU, sokong ekonomi kawasan sendiri.', 'Makan, belanja, hantar barang — semua di MYRIDERKU.', 'MYRIDERKU: rider jiran sendiri, kedai jiran sendiri.'] },
    vendor: { h: ['Air tangan sedap, tapi siapa tahu?', 'Nak kedai sendiri tanpa sewa premis?', 'Jual dari rumah? Ni untuk korang!', 'Produk bagus perlu lebih ramai pembeli!', 'Pandai masak? Jom berniaga!', 'Nak perniagaan kecil berkembang?', 'Ada resipi keluarga yang istimewa?'],
      m: ['Promosi sendiri, tapi capaian terhad.', 'Pelanggan jauh, tiada cara nak hantar.', 'Urus pesanan melalui chat, berselerak.', 'Hantar sendiri, masa memasak pula terganggu.', 'Kedai tak muncul bila orang cari.'],
      a: ['Bahan dah dibeli, jualan pula perlahan.', 'Penat promosi, pesanan masih sikit.', 'Pesanan tercicir dalam chat.', 'Semangat mula pudar bila jualan tak bergerak.'],
      r: ['Semua usahawan kecil pernah lalui fasa ni.', 'Jangan putus asa, ramai bermula macam ni.', 'Kita semua mula dari kecil.', 'Ramai peniaga dapur rumah faham perasaan ni.'],
      p: ['Di MYRIDERKU, kedai anda ada senarai produk sendiri dan pesanan tersusun.', 'Rider tempatan MYRIDERKU uruskan penghantaran, anda fokus berniaga.', 'Buka kedai di MYRIDERKU, capai pelanggan sekitar.', 'MYRIDERKU bantu peniaga tempatan dikenali di kawasan sendiri.', 'Pesanan masuk dalam app, rider tempatan hantar — itulah MYRIDERKU.'] },
    pasar: { h: ['Suka jelajah kedai tempatan?', 'Barang unik kawasan sendiri, ada di sini!', 'Nak cari hadiah dari kedai tempatan?', 'Satu tempat untuk banyak kedai sekitar?', 'Jom jalan-jalan pasar tanpa keluar rumah!'],
      m: ['Nak cari barang, kena pergi banyak kedai.', 'Tak tahu kedai tempatan jual apa.', 'Waktu kedai buka tak sama dengan masa lapang.', 'Kedai kecil sukar dijumpai dalam talian.'],
      a: ['Hujung minggu habis pusing kedai.', 'Akhirnya beli dari jauh, tunggu lama.', 'Kedai tempatan terlepas peluang, kita pun terlepas barang bagus.'],
      r: ['Ramai yang sayang kedai tempatan.', 'Kita semua nak sokong jiran berniaga.', 'Mesti korang pun pernah cari tak jumpa.'],
      p: ['Pasar MYRIDERKU kumpulkan kedai sekitar dalam satu tempat.', 'Jelajah, pilih dan pesan di Pasar MYRIDERKU.', 'Sokong kedai jiran melalui Pasar MYRIDERKU.', 'Pasar MYRIDERKU — kedai tempatan, rider tempatan.'] }
  };
  Object.keys(X).forEach(function (k) { ['h', 'm', 'a', 'r', 'p'].forEach(function (s2) { K[k][s2] = K[k][s2].concat(X[k][s2]); }); });
  CTA = CTA.concat(['Tekan pautan di bawah, cuba sekarang!', 'Imbas QR dan pesan hari ni!', 'Kongsi dengan kawan yang perlukan ni!', 'Simpan video ni, cuba nanti!', 'Komen "nak" kalau nak cuba!', 'Sokong tempatan — pesan di MYRIDERKU!', 'Pautan ada di bio, jom cuba!']);
  RCTA = RCTA.concat(['Daftar Rider MYRIDERKU sekarang!', 'Jom sertai Rider MYRIDERKU di kawasan anda!', 'Imbas QR, daftar Rider hari ni!', 'Pautan pendaftaran Rider ada di bawah!']);
  VCTA = VCTA.concat(['Imbas QR, daftar kedai di MYRIDERKU!', 'Jom jadi peniaga MYRIDERKU!', 'Pautan daftar kedai ada di bawah!']);
  /* 🌏 Kapsyen & teks video pelbagai bahasa (BM lalai). Varian: makanan / rider / vendor, lain-lain guna 'gen'. */
  var LB = {
    en: { nm: 'our shop', sp: 'English with a friendly Malaysian accent', ln: 'now on MYRIDERKU. Local riders deliver to your door.', tg: '#SupportLocal #LocalDelivery #Malaysia',
      gen: { h: ['Need something delivered today?', 'This makes life so much easier!', 'Still going out for every little thing?'], m: ['Traffic, parking, long queues — every single time.', 'No time to go out after a long day.', 'The shop is far and the weather is bad.'],
        a: ['Your whole evening disappears on the road.', 'By the time you get there, it\'s sold out.', 'Tired, hungry and still stuck in traffic.'], r: ['We\'ve all been there, right?', 'Busy families everywhere feel the same.', 'Comment "me" if this is you!'],
        p: ['Order {N} on MYRIDERKU — a local rider brings it to your door.', 'Open MYRIDERKU, pick {N}, done. Delivered by riders from your own area.', '{N} is now on MYRIDERKU. Support local shops from home.'], c: ['Tap the link and try MYRIDERKU today!', 'Scan the QR and order now!', 'Support local — download MYRIDERKU!'] },
      affiliate: { h: ['Always recommending good shops to friends?', 'Love sharing great local finds?'], m: ['You share them everywhere, but the shop never knows it came from you.', 'You want to help local shops but don\'t know how to start.'], a: ['Good shops stay quiet because few people know them.'], r: ['Many of us simply love to share.'], p: ['Become a MYRIDERKU Affiliate: get your own link to share shops, riders and the app. Rewards follow qualifying orders and terms.'], c: ['Tap the link and become a MYRIDERKU Affiliate!'] },
      makanan: { h: ['Hungry but too tired to go out?', 'Craving something tasty tonight?', 'Rainy night, empty stomach?'], m: ['Long queues, no parking, food gets cold.', 'Too tired to cook after work.', 'Your favourite stall is too far away.'],
        a: ['The kids are hungry and it\'s pouring outside.', 'Instant noodles again, for the third time this week.'], r: ['Every working parent knows this feeling.', 'Who else? Be honest!'], p: ['Order {N} on MYRIDERKU — delivered hot to your door by a local rider.', 'Get {N} on MYRIDERKU without leaving home.'] },
      rider: { h: ['Got a motorbike and some free time?', 'Want to work on your own schedule?'], m: ['Fixed hours don\'t fit your life.', 'You want extra income but don\'t know where to start.'], a: ['The bills keep coming every month.', 'Time passes and chances slip away.'],
        r: ['Many young Malaysians feel the same.', 'You\'re not alone in this.'], p: ['Become a MYRIDERKU Rider — go online when you\'re free and deliver in your own area.', 'Join MYRIDERKU as a Rider and help your neighbours get their orders.'], c: ['Tap the link to register as a Rider!', 'Scan the QR and sign up today!'] },
      vendor: { h: ['Great cooking, but few customers?', 'Selling from home? This is for you!'], m: ['Renting a shop is expensive.', 'Customers want to buy, but no one can deliver.'], a: ['Stock is waiting and sales are slow.', 'Orders get lost in chat messages.'],
        r: ['Every small business starts here.', 'Home sellers everywhere know this feeling.'], p: ['Open your shop on MYRIDERKU — list your products and local riders deliver.', 'Get orders in one app and let MYRIDERKU riders handle delivery.'], c: ['Tap the link and open your shop today!', 'Scan the QR to register your shop!'] } },
    zh: { nm: '我们的店', sp: 'Malaysian Mandarin Chinese', ln: '现已上架 MYRIDERKU，本地骑士送到家。', tg: '#支持本地 #本地外送 #马来西亚',
      gen: { h: ['今天有东西要送吗？', '这个让生活方便多了！', '还在为小事到处跑吗？'], m: ['塞车、找停车位、排长龙，每次都这样。', '下班后累到不想出门。', '店太远，天气又不好。'],
        a: ['整个晚上都浪费在路上。', '到了才发现已经卖完了。', '又累又饿，还卡在车阵里。'], r: ['大家都经历过，对吧？', '忙碌的家庭都有同感。', '是你的话，留言“我”！'],
        p: ['在 MYRIDERKU 订 {N}，本地骑士送到家门口。', '打开 MYRIDERKU，选 {N}，搞定！由你附近的骑士配送。', '{N} 已经在 MYRIDERKU 上了，在家也能支持本地商家。'], c: ['点击链接，今天就试试 MYRIDERKU！', '扫描二维码，马上下单！', '支持本地，下载 MYRIDERKU！'] },
      affiliate: { h: ['常常向朋友推荐好店吗？', '喜欢分享本地好物？'], m: ['你到处分享，店家却不知道是你介绍的。', '想帮助本地小店，却不知道怎么开始。'], a: ['好店因为少人知道，生意一直很安静。'], r: ['很多人都喜欢分享。'], p: ['成为 MYRIDERKU 联盟伙伴，获得自己的链接，分享店家、骑士和应用。奖励以符合条件的订单及条款为准。'], c: ['点击链接，成为 MYRIDERKU 联盟伙伴！'] },
      makanan: { h: ['肚子饿但懒得出门？', '今晚想吃点好吃的？', '下雨天，肚子饿？'], m: ['排长龙、没停车位、食物都冷了。', '下班太累不想煮饭。', '喜欢的摊位太远了。'],
        a: ['孩子饿了，外面又下大雨。', '这个星期第三次吃泡面了。'], r: ['每个上班族父母都懂这种感觉。', '还有谁？老实说！'], p: ['在 MYRIDERKU 订 {N}，本地骑士热腾腾送到家。', '不用出门，在 MYRIDERKU 就能吃到 {N}。'] },
      rider: { h: ['有摩托车又有空闲时间？', '想按自己的时间工作吗？'], m: ['固定工作时间不适合你。', '想增加收入却不知道从哪里开始。'], a: ['每个月账单不停来。', '时间过去，机会也溜走了。'],
        r: ['很多年轻人都有同样的感受。', '你并不孤单。'], p: ['成为 MYRIDERKU 骑士——有空就上线，在自己的地区送货。', '加入 MYRIDERKU 骑士，帮邻居送订单。'], c: ['点击链接注册成为骑士！', '扫描二维码，今天就报名！'] },
      vendor: { h: ['手艺很好，但顾客不多？', '在家做生意？这个适合你！'], m: ['租店面太贵了。', '顾客想买，却没人帮忙送。'], a: ['货在等，生意却很慢。', '订单在聊天记录里弄丢了。'],
        r: ['每个小生意都是这样开始的。', '在家做生意的人都懂。'], p: ['在 MYRIDERKU 开店——上架产品，本地骑士帮你送。', '订单集中在一个应用里，送货交给 MYRIDERKU 骑士。'], c: ['点击链接，今天就开店！', '扫描二维码注册你的店！'] } },
    ta: { nm: 'எங்கள் கடை', sp: 'Malaysian Tamil', ln: 'இப்போது MYRIDERKU-வில். உள்ளூர் ரைடர்கள் வீட்டுக்கே டெலிவரி செய்வார்கள்.', tg: '#உள்ளூரைஆதரிப்போம் #மலேசியா',
      gen: { h: ['இன்று ஏதாவது அனுப்ப வேண்டுமா?', 'இது வாழ்க்கையை மிகவும் எளிதாக்குகிறது!', 'சின்ன வேலைக்கும் வெளியே போகிறீர்களா?'], m: ['போக்குவரத்து நெரிசல், பார்க்கிங், நீண்ட வரிசை.', 'வேலை முடிந்து வெளியே போக நேரமில்லை.', 'கடை தூரம், வானிலையும் சரியில்லை.'],
        a: ['மாலை முழுவதும் சாலையிலேயே போய்விடுகிறது.', 'அங்கே போனால் எல்லாம் தீர்ந்துவிட்டது.', 'களைப்பு, பசி, இன்னும் நெரிசலில்.'], r: ['நம் எல்லோருக்கும் இது நடந்திருக்கிறது, இல்லையா?', 'பிஸியான குடும்பங்கள் எல்லோரும் இதை உணர்கிறார்கள்.', 'உங்களுக்கும் இப்படியா? "நான்" என்று கமெண்ட் செய்யுங்கள்!'],
        p: ['MYRIDERKU-வில் {N} ஆர்டர் செய்யுங்கள் — உள்ளூர் ரைடர் உங்கள் வீட்டு வாசலுக்கே கொண்டு வருவார்.', 'MYRIDERKU-ஐ திறந்து, {N} தேர்ந்தெடுங்கள், முடிந்தது!', '{N} இப்போது MYRIDERKU-வில். வீட்டிலிருந்தே உள்ளூர் கடைகளை ஆதரியுங்கள்.'], c: ['இணைப்பைத் தட்டி இன்றே MYRIDERKU-ஐ முயற்சிக்கவும்!', 'QR-ஐ ஸ்கேன் செய்து இப்போதே ஆர்டர் செய்யுங்கள்!', 'உள்ளூரை ஆதரியுங்கள் — MYRIDERKU-ஐ பதிவிறக்குங்கள்!'] },
      affiliate: { h: ['நல்ல கடைகளை நண்பர்களுக்கு பரிந்துரைக்கிறீர்களா?'], m: ['உள்ளூர் கடைகளுக்கு உதவ ஆசை, ஆனால் எப்படி தொடங்குவது என்று தெரியவில்லை.'], a: ['பலருக்கு தெரியாததால் நல்ல கடைகள் அமைதியாகவே இருக்கின்றன.'], r: ['நம்மில் பலருக்கு பகிர்வது பிடிக்கும்.'], p: ['MYRIDERKU Affiliate ஆகுங்கள். கடைகளையும் செயலியையும் பகிர உங்கள் சொந்த இணைப்பைப் பெறுங்கள். வெகுமதி தகுதியான ஆர்டர்கள் மற்றும் விதிமுறைகளுக்கு உட்பட்டது.'], c: ['இணைப்பைத் தட்டி MYRIDERKU Affiliate ஆகுங்கள்!'] },
      makanan: { h: ['பசிக்கிறது, ஆனால் வெளியே போக சோம்பலா?', 'இன்று இரவு சுவையாக ஏதாவது சாப்பிட ஆசையா?'], m: ['நீண்ட வரிசை, பார்க்கிங் இல்லை, உணவு ஆறிவிடுகிறது.', 'வேலை முடிந்து சமைக்க களைப்பாக இருக்கிறது.'],
        a: ['குழந்தைகளுக்கு பசி, வெளியே கனமழை.'], r: ['வேலை செய்யும் எல்லா பெற்றோருக்கும் இது தெரியும்.'], p: ['MYRIDERKU-வில் {N} ஆர்டர் செய்யுங்கள் — சூடாக உங்கள் வீட்டுக்கே.', 'வீட்டை விட்டு வெளியே போகாமல் MYRIDERKU-வில் {N} பெறுங்கள்.'] },
      rider: { h: ['மோட்டார் சைக்கிளும் ஓய்வு நேரமும் இருக்கிறதா?', 'உங்கள் நேரத்தில் வேலை செய்ய விருப்பமா?'], m: ['நிலையான வேலை நேரம் உங்களுக்கு பொருந்தவில்லை.', 'கூடுதல் வருமானம் வேண்டும், எங்கே தொடங்குவது தெரியவில்லை.'], a: ['ஒவ்வொரு மாதமும் பில்கள் வந்துகொண்டே இருக்கின்றன.'],
        r: ['பல இளைஞர்களும் இப்படித்தான் உணர்கிறார்கள்.'], p: ['MYRIDERKU ரைடராகுங்கள் — நேரம் இருக்கும்போது ஆன்லைனில் வந்து உங்கள் பகுதியில் டெலிவரி செய்யுங்கள்.'], c: ['ரைடராக பதிவு செய்ய இணைப்பைத் தட்டுங்கள்!', 'QR-ஐ ஸ்கேன் செய்து இன்றே பதிவு செய்யுங்கள்!'] },
      vendor: { h: ['சமையல் அருமை, ஆனால் வாடிக்கையாளர்கள் குறைவா?', 'வீட்டிலிருந்து விற்கிறீர்களா? இது உங்களுக்காக!'], m: ['கடை வாடகை மிக அதிகம்.', 'வாடிக்கையாளர்கள் வாங்க விரும்புகிறார்கள், ஆனால் டெலிவரி செய்ய யாருமில்லை.'], a: ['பொருட்கள் காத்திருக்கின்றன, விற்பனை மெதுவாக உள்ளது.'],
        r: ['ஒவ்வொரு சிறு வணிகமும் இப்படித்தான் தொடங்குகிறது.'], p: ['MYRIDERKU-வில் உங்கள் கடையைத் திறங்கள் — பொருட்களைப் பட்டியலிடுங்கள், உள்ளூர் ரைடர்கள் டெலிவரி செய்வார்கள்.'], c: ['இணைப்பைத் தட்டி இன்றே கடையைத் திறங்கள்!', 'QR-ஐ ஸ்கேன் செய்து கடையைப் பதிவு செய்யுங்கள்!'] } }
  };
  /* 💬 Dialog hidup (BM): satu CERITA bersambung 4 klip × 8 saat, gaya orang berbual. 1 = bercerita seorang, 2 = dua orang berbual (A | B).
     12–23 patah perkataan setiap klip supaya muat 8 saat tanpa tergesa-gesa. Tiada harga, janji pendapatan atau dakwaan. {N} = produk/kedai. */
  var DLG = {
    makanan: { t: ['a cosy modern Malaysian living room in the late afternoon', 'a bright apartment kitchen with an empty dining table'], m: 'looks out of the window and puts the car keys back down, sighing with a half smile', ps: 'opens a takeaway food box, steam rising, and reacts with real delight',
      1: [['Eh, korang pernah tak, tengah duduk-duduk, tiba-tiba teringin sangat nak makan {N}?', 'Aku dah capai kunci kereta dah… tengok-tengok hujan lebat pulak. Aduh, memang tak jadi keluarlah.', 'Lepas tu aku teringat MYRIDERKU. Pilih, tekan pesan, rider hantar sampai rumah. Laa, senang rupanya!', 'Hah, kalau korang pun tengah lapar, cubalah tengok dulu. Link aku letak kat bawah ni, ya.'],
        ['Jujur cakap… siapa je yang larat nak masak lepas balik kerja? Aku memang surrender.', 'Nak keluar balik pun malas. Dengan jem, dengan nak cari parking lagi. Haih, penat tau.', 'So aku buka MYRIDERKU, pesan {N}. Aku sempat mandi, rider pun sampai. Puas hati!', 'Korang cubalah sekali. Nanti cerita kat aku sedap ke tak, okey? Link ada kat bawah.']],
      2: [['Kau dah makan belum? Aku lapar gila ni. | Belum! Aku pun tengah fikir nak makan apa.', 'Nak keluar, panas terik. | Haah, semalam aku pusing tiga kali baru dapat parking, tau!', 'Eh, kita pesan {N} dalam MYRIDERKU jelah. | Boleh ke? Hah, pesan, pesan! Aku nak satu.', 'Tengok, tak payah keluar pun! | Lain kali kau pesan untuk aku jugak, ya. Link kat bawah!'],
        ['Kenapa muka kau monyok je ni? | Lapar… tapi aku malas sangat nak keluar.', 'Aku pun sama. Sampai kedai nanti beratur pulak. | Itulah! Dengar pun dah penat.', 'Cuba kau tengok ni, {N} ada dalam MYRIDERKU. | Eh, serius? Rider hantar sampai sini?', 'Ya lah, pesan je dari telefon. | Okey, aku tekan sekarang! Korang pun cubalah.']] },
    runcit: { t: ['a warm modern Malaysian kitchen in the middle of cooking', 'a tidy family home dining area'], m: 'opens an empty container while cooking, freezes, then laughs at the situation', ps: 'unpacks a bag of fresh groceries on the kitchen counter, pleased',
      1: [['Okey, siapa pernah jadi macam ni… tengah sedap-sedap masak, tengok-tengok garam habis!', 'Api dah buka, anak pulak tengah tidur. Takkan nak tinggal semua, lari pergi kedai kan?', 'Aku pesan je dalam MYRIDERKU. Rider tolong hantarkan. Aku sambung masak, tak payah keluar.', 'Simpan video ni, tau. Nanti bila barang dapur habis, korang tahu nak buat apa.'],
        ['Setiap kali pergi kedai, mesti ada satu barang yang aku lupa. Setiap kali, tau!', 'Dah sampai rumah, dah salin baju… baru teringat telur tak beli. Geram betul!', 'Sekarang aku cari kedai dalam MYRIDERKU, pilih barang, rider hantar. Habis cerita.', 'Tag la kawan korang yang selalu lupa tu. Aku tahu mesti ada seorang!']],
      2: [['Sayur dah ada, ayam dah ada… eh, bawang mana? | Alamak. Aku ingat kau yang beli!', 'Aku ingat kau! | Haih, kita ni kan… takkan nak patah balik pergi kedai?', 'Tak payah. Pesan dalam MYRIDERKU je, rider hantar. | Fuh, selamat makan malam kita!', 'Lain kali kau buat senarai, ya. | Kau pun sama! Korang pun, cubalah. Link kat bawah.']] },
    fesyen: { t: ['a bright bedroom with a full-length mirror and neat wardrobe', 'a stylish minimalist boutique corner'], m: 'holds up several outfits in front of a mirror and shakes head, amused', ps: 'steps in front of the mirror wearing a fresh modest outfit, adjusting the sleeve and smiling',
      1: [['Almari penuh… tapi bila nak keluar, mesti cakap “takde baju”. Aku je ke macam ni?', 'Majlis pulak hujung minggu ni. Nak pusing satu-satu kedai, memang tak sempatlah.', 'Lepas tu aku jumpa {N} dalam MYRIDERKU. Kedai tempatan je, rider yang hantar. Cantik!', 'Kalau korang tengah cari jugak, tengoklah dulu. Link aku letak kat bawah, ya.']],
      2: [['Yang ni okey tak? | Hmm… cantik, tapi kau dah pakai masa raya hari tu.', 'Haa, betul jugak. Majlis esok lusa dah. | Nak pergi kedai pun, kau bukan ada masa.', 'Cuba tengok {N} ni, dalam MYRIDERKU. | Eh, cantiknya! Kedai dekat sini je pun.', 'Aku pesan satu, ya. | Pesan dua! Aku pun nak. Korang, link ada kat bawah.']] },
    kecantikan: { t: ['a clean vanity corner with soft daylight', 'a calm modern bathroom mirror area'], m: 'squeezes an almost empty bottle and laughs in disbelief', ps: 'places the new item neatly on the vanity with a satisfied smile',
      1: [['Korang… bila barang jagaan diri nak habis, mesti dia habis serentak kan? Kenapa eh?', 'Aku picit-picit botol ni sampai dah leper. Nak keluar beli, asyik tertangguh je.', 'Terjumpa {N} dalam MYRIDERKU. Kedai tempatan, rider hantar. Terus aku pesan.', 'Me time malam ni jadi la! Korang nak tengok, link aku letak kat bawah ya.']],
      2: [['Kau buat apa dengan botol tu? | Cuba keluarkan titisan yang terakhir…', 'Laa, belilah yang baru! | Nak beli la ni, tapi asyik tak sempat keluar.', 'Nah, {N} ada dalam MYRIDERKU. Rider boleh hantar. | Kenapa kau tak cakap awal-awal?', 'Kau tak tanya! | Okey, aku pesan sekarang. Korang pun tengok la, link kat bawah.']] },
    servis: { t: ['a busy modern Malaysian office desk', 'the front porch of a Malaysian terrace house'], m: 'pats pockets and bag, realises something important was left behind, checks the time', ps: 'hands a small parcel to a polite delivery rider wearing a plain red jacket',
      1: [['Aku dah sampai pejabat, baru perasan… dokumen penting tertinggal atas meja rumah. Hah, sudah!', 'Nak patah balik, jem. Nak minta orang tolong, semua kerja. Masa tu memang kalut, tau.', 'Nasib baik ada MYRIDERKU. Letak lokasi ambil, lokasi hantar, rider tolong bawakan. Lega sangat!', 'Simpan video ni. Mana tahu, esok lusa giliran korang pulak yang tertinggal barang.']],
      2: [['Aku ada hal sikit… kunci kau ada kat aku. | Hah? Patutlah aku cari dari tadi!', 'Sorry! Aku dah jauh ni, nak patah balik jem. | Habis tu, macam mana aku nak masuk rumah?', 'Kejap, aku hantar guna MYRIDERKU. Rider datang ambil. | Eh, boleh macam tu? Bagus la!', 'Dah, lepas ni jangan marah lagi. | Kau belanja makan dulu! Korang, simpan app ni tau.']] },
    rider: { t: ['a sunny Malaysian neighbourhood street beside a parked motorcycle', 'a clean roadside rest stop in a Malaysian town'], m: 'sits on the parked motorcycle checking a busy weekly schedule, thinking', ps: 'puts on a plain red helmet, smiles and rides off safely with a delivery bag',
      1: [['Motor ada, masa pun kadang-kadang ada. Tapi asyik duduk scroll telefon je. Kenal tak orang macam ni?', 'Aku la tu! Nak cari kerja sambilan, tapi waktu dia selalu tak kena dengan hidup aku.', 'Sekarang aku jadi Rider MYRIDERKU. Bila lapang, aku online. Hantar barang kat kawasan sendiri je.', 'Kalau korang minat, daftar la dulu, tanya apa yang tak faham. Link ada kat bawah.']],
      2: [['Bro, kau sekarang buat apa petang-petang? | Aku jadi Rider MYRIDERKU, kawasan sini je.', 'Eh, tak kacau kerja kau ke? | Tak, aku online bila lapang. Penat, aku rehat.', 'Macam mana nak mula? | Daftar dalam app, lengkapkan maklumat, tunggu Admin semak. Aku boleh tunjuk.', 'Jom la, tunjuk kat aku. | Jom! Korang yang minat pun, link pendaftaran ada kat bawah.']] },
    app: { t: ['a bright modern Malaysian home', 'a relaxed outdoor cafe table with tropical greenery'], m: 'looks at a long handwritten errand list and laughs, a little overwhelmed', ps: 'shows a smartphone naturally, then receives an order from a polite rider at the door',
      1: [['Kejap, aku nak tanya. Hujung minggu korang ni rehat ke… atau jadi driver satu keluarga?', 'Aku dulu, pagi beli barang, tengah hari beli makan, petang hantar barang. Sedar-sedar dah malam!', 'Sekarang aku guna MYRIDERKU. Nak pesan makan, nak hantar barang, rider tempatan yang tolong.', 'Cuba la buka sekali, tengok apa yang ada kat kawasan korang. Link kat bawah, ya.'],
        ['Korang perasan tak, kedai sedap dekat rumah kita ni banyak je. Cuma kita yang tak tahu!', 'Aku dah lama duduk sini, rupanya ada kakak jual lauk belakang rumah. Malu aku!', 'Aku jumpa dia dalam MYRIDERKU. Aku pesan, rider tempatan hantar. Semua orang kita jugak.', 'Jom la tengok kedai kat kawasan korang pulak. Mana tahu jumpa yang sedap! Link kat bawah.']],
      2: [['Kau nak pergi mana kalut sangat ni? | Beli barang, ambil makanan, lepas tu hantar barang mak aku.', 'Semua tu hari ni? | Yalah! Cuti sehari, habis atas jalan je. Penat, tau.', 'Cuba guna MYRIDERKU. Makanan ke, barang ke, rider boleh tolong hantar. | Eh, satu app je?', 'Satu je. Dah, duduk minum dulu. | Haa, macam ni la baru cuti! Korang cubalah.']] },
    vendor: { t: ['a tidy home kitchen with neatly packed food orders', 'a small home-based shop corner with shelves and packaging'], m: 'looks at neatly packed products waiting on the table and at a quiet phone', ps: 'seals an order with care and hands it to a polite delivery rider, smiling proudly',
      1: [['Semua orang cakap masakan aku sedap. Tapi yang beli… jiran sebelah dengan mak aku je!', 'Ada yang nak beli, tapi rumah jauh. Aku nak hantar sendiri, siapa pulak nak jaga dapur?', 'Lepas tu aku buka kedai dalam MYRIDERKU. Aku fokus masak, rider tolong hantarkan. Lega sikit.', 'Kalau korang pun berniaga dari rumah, jom la daftar sekali. Link aku letak kat bawah.']],
      2: [['Sedapnya! Kenapa kau tak jual je? | Jual dah, tapi orang jauh susah nak beli.', 'Kau tak buat penghantaran? | Aku seorang je kat dapur ni, mana sempat nak hantar.', 'Buka la kedai dalam MYRIDERKU. Rider yang hantar. | Eh, jual dari rumah pun boleh?', 'Boleh, daftar dulu, Admin semak. | Okey, tolong aku ambil gambar makanan ni! Cepat, cepat!']] },
    affiliate: { t: ['a relaxed neighbourhood cafe table', 'a bright modern Malaysian living room'], m: 'scrolls through many chat messages on a smartphone and scratches head, amused', ps: 'shows a smartphone to a friend and both nod happily',
      1: [['Kawan-kawan aku, kalau nak cari makan sedap, mesti tanya aku dulu. Korang pun macam tu tak?', 'Aku kongsi merata dalam chat. Lama-lama hilang, kedai tu pun tak tahu siapa yang tolong cerita.', 'Sekarang aku kongsi guna MYRIDERKU Affiliate. Ada pautan sendiri, poster dengan ayat pun dah siap.', 'Kalau korang suka berkongsi, cubalah. Ganjaran ikut syarat, baca dulu, ya. Link kat bawah.'],
        ['Ada satu kedai ni, sedap sangat. Tapi sunyi je. Aku yang makan pun rasa sayang, tau.', 'Aku nak tolong promosi, tapi nak buat poster tak reti, nak tulis ayat pun buntu.', 'Rupanya dalam MYRIDERKU Affiliate semua tu dah ada. Aku pilih, tekan kongsi, siap.', 'Jom tolong kedai kegemaran korang jugak. Ambil pautan MYRIDERKU korang kat bawah ni.']],
      2: [['Kau ni, asal jumpa kedai sedap, mesti cerita kat semua orang. | Mestilah! Benda baik, kongsi.', 'Tapi kau kongsi macam mana? | Taip dalam chat je. Esok lusa, tenggelam.', 'Guna la MYRIDERKU Affiliate. Dapat pautan sendiri. | Eh, poster pun ada sekali?', 'Ada, ayat pun ada. Ganjaran ikut syarat, ya. | Okey, aku nak cuba! Link kat bawah, kan?'],
        ['Kedai kakak tu sedap, tapi kenapa sunyi je? | Orang tak tahu dia ada kat situ.', 'Jom kita tolong promosi. | Nak, tapi aku segan la. Tak reti buat ayat.', 'MYRIDERKU Affiliate dah sediakan poster dengan ayat. | Oh, aku kongsi je lah?', 'Ya, guna pautan kau sendiri. | Jom! Korang pun boleh sertai MYRIDERKU, tau.']] },
    pasar: { t: ['a colourful lively Malaysian neighbourhood market', 'a charming small local shop with handmade goods'], m: 'browses and looks around curiously, unsure where to find a local item', ps: 'holds up a local find with genuine excitement',
      1: [['Korang suka tak jalan-jalan cari barang kat kedai kecil? Aku kalau dah masuk, lupa balik!', 'Masalahnya, kedai macam ni kadang tersorok. Kita lalu hari-hari pun tak perasan dia ada.', 'Dalam MYRIDERKU, aku boleh tengok kedai tempatan satu-satu. Jumpa yang berkenan, terus pesan.', 'Cuba korang tengok kawasan korang, ada kedai apa. Komen kat bawah, aku nak tahu jugak!']],
      2: [['Mana kau dapat benda comel ni? | Kedai tempatan la. Dekat je dengan rumah kau!', 'Hah, kat mana? Aku tak pernah nampak pun. | Memang tersorok sikit kedai dia tu.', 'Habis tu kau jumpa macam mana? | Tengok dalam MYRIDERKU. Kedai tempatan banyak kat situ.', 'Bagi aku tengok! | Nah. Jangan borong semua, tinggalkan untuk orang lain jugak, ya!']] }
  };
  var CARA = { rawak: ['🎲 Rawak'], 2: ['👥 Dua orang berbual'], 1: ['🙋 Bercerita seorang'] };
  var BHS = { ms: ['🇲🇾 BM'], en: ['🇬🇧 English'], zh: ['🇨🇳 中文'], ta: ['🇮🇳 தமிழ்'] };
  var GAYA = { ugc: ['UGC', 'authentic UGC smartphone selfie style, handheld, natural lighting, real home/street setting'], iklan: ['Iklan', 'polished commercial ad style, cinematic lighting, smooth camera moves, shallow depth of field'], pov: ['POV', 'first-person POV smartphone shots, hands visible, immersive'] };
  var WATAK = { rawak: ['🎲 Rawak', 'R'], perempuan: ['Muslimah', 'P'], lelaki: ['Muslimin', 'L'], tiada: ['Tiada', null] };
  /* 👗 Model menawan & sopan: wajah cantik/kacak seperti bintang iklan, aurat ditutup, pakaian longgar. Semua dewasa. Bertukar setiap jana. [wajah & rambut/tudung, pakaian] */
  var MUSLIMAH = [['a strikingly beautiful 25-year-old Malay woman, soft oval face, large bright almond-shaped eyes, long natural lashes, softly defined cheekbones, radiant fair-tan skin, sweet dimpled smile, neatly draped dusty-pink satin hijab', 'a loose cream modern baju kurung with pearl buttons'],
    ['a stunning elegant 28-year-old Malay woman, heart-shaped face, expressive hazel-brown eyes, graceful nose, full natural lips, glowing honey skin, warm confident smile, flowing champagne chiffon hijab', 'a loose emerald long-sleeved dress'],
    ['a gorgeous youthful 24-year-old Malay woman, delicate V-shaped face, sparkling dark eyes, soft arched brows, luminous skin with a natural blush, playful smile, soft lilac hijab', 'an oversized white knit top and loose wide trousers'],
    ['a beautiful sophisticated 30-year-old Malay woman, refined high cheekbones, captivating deep-brown eyes, smooth glowing skin, gentle charming smile, navy silk hijab', 'a loose ivory blazer over a long-sleeved blouse and wide trousers'],
    ['a lovely fresh-faced 26-year-old Malay woman, round doe eyes, soft cheeks, clear dewy skin, bright contagious smile, sage-green hijab', 'a loose long-sleeved floral tunic and long skirt'],
    ['a radiant 29-year-old Malay woman, classic balanced features, bright almond eyes, elegant brows, warm tan skin, graceful smile, maroon chiffon hijab', 'a loose modern kebaya-style long dress']];
  var MUSLIMIN = [['a strikingly handsome 27-year-old Malay man, defined jawline, warm deep-set eyes, thick neat brows, straight nose, clear tan skin, charming smile, modern side-swept haircut, light trimmed stubble', 'a crisp light-blue long-sleeved linen shirt and smart trousers'],
    ['a handsome athletic 29-year-old Malay man, sharp cheekbones, expressive dark eyes, healthy glowing skin, confident friendly smile, textured short haircut, clean-shaven', 'a well-fitted navy polo and beige chinos'],
    ['a charismatic 31-year-old Malay man, strong jawline, kind brown eyes, neatly groomed short beard, warm smile, classic taper haircut', 'a loose modern cream kurta with rolled cuffs'],
    ['a boyishly handsome 25-year-old Malay man, bright friendly eyes, soft defined features, clear skin, dimpled grin, tidy layered hair', 'a white tee under an open olive overshirt and dark trousers'],
    ['a distinguished handsome 32-year-old Malay man, elegant features, calm confident eyes, neat light beard, polished haircut', 'a tailored charcoal long-sleeved shirt and smart trousers']];
  var CINA = { P: [['a strikingly beautiful 26-year-old Malaysian Chinese woman, refined oval face, bright expressive eyes, luminous fair skin, sweet natural smile, glossy shoulder-length black hair', 'a modest loose white blouse and long trousers']], L: [['a handsome 28-year-old Malaysian Chinese man, clean jawline, bright friendly eyes, clear skin, charming smile, modern short haircut', 'a neat light-blue long-sleeved shirt and smart trousers']] };
  var INDIA = { P: [['a strikingly beautiful 26-year-old Malaysian Indian woman, large expressive dark eyes, graceful features, glowing brown skin, radiant smile, long wavy black hair', 'a modest loose teal long-sleeved tunic and trousers']], L: [['a handsome 28-year-old Malaysian Indian man, strong jawline, warm dark eyes, glowing brown skin, charming smile, neat short beard and modern haircut', 'a neat white long-sleeved shirt and smart trousers']] };
  /* n orang yang berlainan, jantina sama (sopan). Pulangkan [[wajah, pakaian], …] atau null jika tiada watak. */
  var model = function (w, n, lang) {
    if (!w) return null; var j = w === 'R' ? (Math.random() < .55 ? 'P' : 'L') : w, B = (lang === 'zh' ? CINA : lang === 'ta' ? INDIA : { P: MUSLIMAH, L: MUSLIMIN })[j], a = pick(B, 'w' + j + (lang || '')), L = B.filter(function (x) { return x !== a; });
    return { j: j, L: n > 1 && L.length ? [a, pick(L, 'x' + j)] : [a] };
  };
  var LOG = { std: ['Standard', 'standard Malaysian Malay'], utara: ['Utara', 'Northern Malaysian (Kedah/Penang) Malay dialect'], kel: ['Kelantan', 'Kelantanese Malay dialect'], ns: ['N. Sembilan', 'Negeri Sembilan Malay dialect'] };
  var CSS = '.sk-ov{position:fixed;inset:0;z-index:2147480100;background:rgba(15,27,61,.55);display:flex;align-items:flex-end;justify-content:center}'
    + '.sk-s{background:#fff;color:#0F1B3D;width:100%;max-width:520px;max-height:92vh;overflow-y:auto;border-radius:22px 22px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom));font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}'
    + '.sk-h{display:flex;align-items:center;justify-content:space-between}.sk-h b{font-size:19px}.sk-x{border:0;background:#F1F3F7;width:38px;height:38px;border-radius:12px;font-size:18px;color:#0F1B3D}'
    + '.sk-p{margin:4px 0 10px;color:#55607A;font-size:13.5px}.sk-l{display:block;font-weight:800;font-size:13px;margin:12px 0 6px}'
    + '.sk-ch{display:flex;gap:6px;flex-wrap:wrap}.sk-ch button{border:1.5px solid #D9DEE8;background:#fff;color:#0F1B3D;border-radius:999px;padding:7px 12px;font-weight:700;font-size:13.5px}.sk-ch button.on{background:#0F1B3D;border-color:#0F1B3D;color:#fff}'
    + '.sk-in{width:100%;box-sizing:border-box;border:1.5px solid #D9DEE8;border-radius:12px;padding:10px 12px;font:inherit;color:#0F1B3D;background:#fff}'
    + '.sk-go{width:100%;margin-top:14px;border:0;border-radius:14px;padding:15px;font:800 16px system-ui;color:#fff;background:linear-gradient(135deg,#E8333F,#B3122A)}'
    + '.sk-c{margin-top:12px;border:1.5px solid #E3E7EF;border-radius:14px;padding:12px}.sk-c h4{margin:0 0 6px;font-size:14px}.sk-t{white-space:pre-wrap;font-size:13.5px;line-height:1.5;color:#1d2945;max-height:240px;overflow:auto}'
    + '.sk-a{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.sk-a button,.sk-a a{border:1.5px solid #0F1B3D;background:#fff;color:#0F1B3D;border-radius:12px;padding:11px;font-weight:800;font-size:13.5px;text-align:center;text-decoration:none}.sk-a .pri{background:#0F1B3D;color:#fff}'
    + '.sk-pc{display:grid;grid-template-columns:1fr 1fr;gap:8px}.sk-pc>div{border:1px solid #E3E7EF;border-radius:12px;padding:10px;background:#FFF9F5;color:#1D1517;min-width:0;overflow-wrap:anywhere}.sk-pc b{font-size:12.5px;color:#8E0D1C}.sk-pc p{margin:6px 0;font-size:13.5px;line-height:1.4}.sk-pc small{display:block;font-size:12px;line-height:1.35;color:#5F4B4E;margin-top:4px}'
    + '.sk-n{font-size:12px;color:#7A849A;margin-top:10px}.sk-m{font-size:13px;color:#178a4c;min-height:18px;margin-top:6px}';
  /* pilih tanpa ulang item yang sama berturut-turut (ingatan ringan dalam localStorage) */
  /* Anti-pengulangan: elak pilihan yang digunakan dalam 5 jana terakhir bagi setiap bank. */
  var pick = function (arr, key) {
    if (!arr || !arr.length) return '';
    var hist = [];
    try { hist = JSON.parse(localStorage.getItem('mrk_sk_hist_' + key) || '[]'); if (!Array.isArray(hist)) hist = []; } catch (e) {}
    var pool = arr.map(function (_, i) { return i; }).filter(function (i) { return hist.indexOf(i) < 0; });
    if (!pool.length) { hist = []; pool = arr.map(function (_, i) { return i; }); }
    var i = pool[Math.floor(Math.random() * pool.length)];
    hist.push(i); hist = hist.slice(-Math.min(5, Math.max(1, arr.length - 1)));
    try { localStorage.setItem('mrk_sk_hist_' + key, JSON.stringify(hist)); } catch (e) {}
    return arr[i];
  };
  /* teka kategori dari nama produk (untuk produk Affiliate / Vendor yang dipilih) */
  var guessKat = function (n) { n = String(n || '').toLowerCase();
    if (/serum|krim|cream|skin|lip|bedak|losyen|minyak wangi|perfume|sabun muka|toner|mekap/.test(n)) return 'kecantikan';
    if (/baju|tudung|kasut|seluar|kurung|kemeja|t-?shirt|jubah|beg|selendang|shawl/.test(n)) return 'fesyen';
    if (/beras|gula|telur|tepung|minyak masak|susu tin|sabun|syampu|pampers|lampin|roti gardenia|barang/.test(n)) return 'runcit';
    return 'makanan'; };
  var camel = function (t) { var w = String(t || '').replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/).filter(Boolean).slice(0, 4); var h = w.map(function (x) { return x.charAt(0).toUpperCase() + x.slice(1).toLowerCase(); }).join(''); return h.length >= 3 && h.length <= 30 ? '#' + h : ''; };
  var ROLETAG = { customer: '#MYRIDERKUAffiliate', rider: '#RiderMYRIDERKU', vendor: '#KedaiDiMYRIDERKU' };

  /* 🎬 Papan Cerita: gambaran babak 2 & 3 dalam BM bagi setiap topik (padanan DLG.m / DLG.ps) */
  var PC = {
    makanan: ['Pandang ke luar tingkap, letak semula kunci kereta', 'Buka bekas makanan dan tersenyum gembira'],
    runcit: ['Buka bekas yang kosong ketika memasak, kemudian ketawa', 'Keluarkan barang dapur dari beg di atas meja'],
    fesyen: ['Cuba beberapa pakaian di depan cermin, geleng kepala', 'Berdiri di depan cermin dengan pakaian baharu yang sopan'],
    kecantikan: ['Picit botol yang hampir habis, ketawa tak percaya', 'Susun barang baharu dengan kemas di meja solek'],
    servis: ['Raba poket dan beg, baru sedar ada barang tertinggal', 'Serahkan bungkusan kecil kepada rider berjaket merah'],
    rider: ['Duduk atas motor yang berhenti, semak jadual minggu ini', 'Pakai helmet merah, senyum, kemudian bergerak dengan selamat'],
    app: ['Pandang senarai urusan yang panjang, ketawa kecil', 'Pegang telefon, kemudian terima pesanan daripada rider di pintu'],
    affiliate: ['Skrol mesej yang banyak di telefon, garu kepala sambil ketawa', 'Tunjuk telefon kepada kawan, kedua-duanya mengangguk gembira'],
    vendor: ['Pandang barang yang siap dibungkus dan telefon yang senyap', 'Tutup bungkusan dengan kemas, serahkan kepada rider'],
    pasar: ['Melihat-lihat sekeliling, tak pasti di mana nak cari', 'Tunjuk barang tempatan yang baru dijumpai dengan gembira']
  };
  var KAM = ['Separuh badan, kamera mendekat perlahan', 'Separuh badan, telefon dipegang stabil', 'Dekat pada tangan dan barang', 'Dekat pada wajah, cahaya lembut'];
  /* Alat ini untuk promosi MYRIDERKU sahaja: babak akhir sentiasa menyebut MYRIDERKU, dan nama platform lain tidak diterima. */
  var TUTUP = { ms: ' Cari MYRIDERKU, ya.', en: ' Just look for MYRIDERKU.', zh: ' 搜索 MYRIDERKU 就可以了。', ta: ' MYRIDERKU-வில் பாருங்கள்.' };
  var LAIN = /\b(grab(?! ?(&|n\b|and\b|a\b|it\b)) ?(food|mart|express|car)?|food ?panda|lala ?move|shopee( ?food)?|lazada|in ?drive|bungkus ?it|borzo|air ?asia( ?(ride|food))?|go ?jek|uber( ?eats)?|tik ?tok ?shop|carousell|mudah\.my|misi ?food|dahmakan|hungry ?panda)\b/i;
  var bukanKita = function (n) { return LAIN.test(String(n || '')); };
  function papan(kat, dlg, M, tempat, siapa) {
    var c = PC[kat] || PC.app, D = DLG[kat] || DLG.app, aksi = [(M ? 'Sedang santai, terpandang kamera dan mula bercerita' : 'Tunjuk suasana harian, suara latar mula bercerita'), c[0], c[1], (M ? 'Mendekat, senyum dan mengajak dengan mesra' : 'Tunjuk skrin MYRIDERKU di telefon')];
    var b = aksi.map(function (a, i) { return { t: ['🎣 Babak 1: Hook', '😩 Babak 2: Masalah', '✅ Babak 3: Penyelesaian', '👉 Babak 4: Ajakan'][i], a: a, k: KAM[i], d: dlg[i] }; });
    return { b: b, teks: '🎬 PAPAN CERITA MYRIDERKU\n4 babak, 8 saat setiap satu, video menegak 9:16\n\n' + b.map(function (x) { return x.t + '\n🎭 Aksi: ' + x.a + '\n🎥 Kamera: ' + x.k + '\n💬 ' + x.d.replace(' | ', '\n💬 '); }).join('\n\n'),
      imej: 'Create ONE image: a clean 2x2 storyboard grid with four equal vertical 9:16 panels and thin white gaps, read left to right, top to bottom. Photorealistic Malaysian advertisement for MYRIDERKU, a local community delivery app. Setting: ' + tempat + ', Malaysia.\n' + (M ? 'Same ' + (M.L.length > 1 ? 'two people' : 'person') + ' in every panel, identical face, hair or hijab and outfit: ' + siapa + '.\n' : 'No visible faces; hands and surroundings tell the story.\n')
        + 'Panel 1: relaxing mid-activity, notices the camera, medium close-up.\nPanel 2: ' + D.m + ', medium shot.\nPanel 3: ' + D.ps + ', close shot on the hands and item.\nPanel 4: ' + (M ? 'warm inviting smile to the camera, close-up in soft light' : 'a hand holding a smartphone with a plain blank screen') + '.\nFresh natural colours, soft light, modest loose clothing, family-friendly. Fictional adults only, not resembling any celebrity. If I attached a product photo, keep that product exactly the same. No text, no captions, no logos, no prices, no other brands.' };
  }

  function build(o) {
    var k = K[o.kat] || K.app, nm = (o.nama || '').trim() || (o.kat === 'rider' ? 'Rider MYRIDERKU' : /^(app|vendor|pasar|affiliate)$/.test(o.kat) ? 'MYRIDERKU' : 'kedai kami'), f = function (t) { t = t.replace(/\{N\}/g, nm); return t.charAt(0).toUpperCase() + t.slice(1); };
    var s = { hook: f(pick(k.h, o.kat + 'h')), masalah: f(pick(k.m, o.kat + 'm')), sol: f(pick(k.p, o.kat + 'p')), cta: o.kat === 'rider' ? pick(RCTA, 'rc') : o.kat === 'vendor' ? pick(VCTA, 'vc') : o.kat === 'affiliate' ? pick(ACTA, 'ac') : pick(CTA, 'c'), agit: f(pick(k.a, o.kat + 'a')), rel: f(pick(k.r, o.kat + 'r')) };
    var LL = o.lang && LB[o.lang]; if (LL) { var vv = LL[o.kat] || {}, pl = function (k2) { return (vv[k2] || LL.gen[k2]).concat(vv[k2] ? [] : []); };
      if (!o.nama || !String(o.nama).trim()) nm = /^(app|vendor|pasar|rider|affiliate)$/.test(o.kat) ? 'MYRIDERKU' : LL.nm;
      var fL = function (t) { return t.replace(/\{N\}/g, nm); }; s = { hook: fL(pick(pl('h'), o.lang + o.kat + 'h')), masalah: fL(pick(pl('m'), o.lang + o.kat + 'm')), sol: fL(pick(pl('p'), o.lang + o.kat + 'p')), cta: pick(vv.c || LL.gen.c, o.lang + o.kat + 'c'), agit: fL(pick(pl('a'), o.lang + o.kat + 'a')), rel: fL(pick(pl('r'), o.lang + o.kat + 'r')) }; }
    var w = WATAK[o.watak] || WATAK.tiada, gy = GAYA[o.gaya] || GAYA.ugc, lg = LL ? [0, LL.sp] : (LOG[o.log] || LOG.std), D = DLG[o.kat] || DLG.app, tempat = pick(D.t, o.kat + 'tp');
    /* Dialog: BM = cerita bersambung; bahasa lain = ayat bank digabung supaya tidak terlalu pendek */
    var dua = !LL && w[1] && (o.cara === '2' || (o.cara !== '1' && Math.random() < .5)), M = model(w[1], dua ? 2 : 1, o.lang);
    var dlg = LL ? [s.hook + ' ' + s.rel, s.masalah + ' ' + s.agit, s.sol, s.cta] : pick(D[dua ? 2 : 1], o.kat + 'd' + (dua ? 2 : 1)).map(f);
    if (!/myriderku/i.test(dlg[3])) { dlg = dlg.slice(); dlg[3] = dlg[3].replace(/\s+$/, '') + (TUTUP[LL ? o.lang : 'ms'] || TUTUP.ms); }   // babak penutup sentiasa MYRIDERKU
    var siapa = M ? M.L.map(function (x, i) { return (M.L.length > 1 ? 'Person ' + 'AB'[i] + ': ' : '') + x[0] + ', wearing ' + x[1]; }).join('. ') : '';
    var ia = M && M.j === 'L' ? 'He' : 'She';
    var kata = function (t) {
      var sebut = '. MYRIDERKU is pronounced "my rider koo".' + (!LL && o.log && o.log !== 'std' ? ' Adapt the wording naturally to this dialect.' : '');
      if (dua) return 'Spoken language: ' + lg[1] + sebut + '\n' + t.split(' | ').map(function (x, i) { return 'Person ' + 'AB'[i] + (i ? ' replies right away' : ' says') + ': "' + x + '"'; }).join('\n') + '\nThey talk like two close friends: they look at each other, listen, react with small laughs and nods, and answer quickly without a long gap.';
      if (!M) return 'Warm voice-over, no speaking person on screen, in ' + lg[1] + sebut + '\nNarrator says: "' + t + '"';
      return 'Spoken language: ' + lg[1] + sebut + '\n' + ia + ' says: "' + t + '"\n' + ia + ' talks like telling a close friend a story: relaxed everyday rhythm, the voice goes up and down, tiny pauses, a small laugh, natural blinks, raised brows and hand movement.'; };
    /* 📸 Gambar model (buat sekali): wajah yang sama dipakai dalam keempat-empat klip */
    var foto = M ? 'Photorealistic vertical 9:16 portrait photo of ' + (M.L.length > 1 ? 'two friends standing side by side with a respectful gap. ' : '') + siapa + '.\nWaist-up, facing the camera, relaxed genuine smile, plain light-grey background. Soft beauty lighting with a gentle catchlight in the eyes, 85mm lens, sharp focus on the eyes, real skin texture, fresh natural makeup and neat grooming. Premium Malaysian advertising campaign, drama-star charm. Original fictional adult' + (M.L.length > 1 ? 's' : '') + ', not resembling any celebrity. Modest loose clothing. No text, no logo.' : null;
    var hantar = 'a polite delivery rider in a plain red jacket hands over the order at the front door, then ';
    var aksi = ['is relaxing mid-activity, notices the camera and starts chatting, medium close-up with a slow gentle push-in', D.m + ', natural handheld medium shot', (/^(rider|servis|vendor|app|affiliate)$/.test(o.kat) ? '' : hantar) + D.ps + ', lively medium shot', 'leans in a little closer, smiles with the eyes and ends with a warm friendly gesture, close-up in soft flattering light'];
    var P4 = aksi.map(function (a, i) {
      return 'Vertical 9:16 video, 8 seconds, ' + gy[1] + '. Setting: ' + tempat + ', Malaysia.\n'
        + (M ? (M.L.length > 1 ? 'Characters: ' : 'Character: ') + siapa + '.\nIf I attached a model photo, use exactly that face, hair or hijab and outfit.\n' : '')
        + 'Action: ' + (M ? (dua ? 'the two friends are together; Person A ' : ia.toLowerCase() + ' ') : 'a pair of hands and the surroundings tell the story; someone ') + a + '.\n'
        + kata(dlg[i]) + '\n'
        + 'Look: fresh, beautiful and flattering, soft light on the face, bright eyes, real skin texture, warm natural colours, 50mm lens, shallow depth of field. Audio: clear close voice with soft room ambience, no music.\n'
        + 'Subject: ' + nm + '. Modest loose clothing, family-friendly. No on-screen text, subtitles, logos or prices.'
        + (o.gambar && i >= 2 ? '\nUse my product photo as the exact reference for the product.' : ''); });
    var skrip = '🎣 HOOK: ' + s.hook + '\n😩 MASALAH: ' + s.masalah + '\n😣 BAYANGKAN: ' + s.agit + '\n🤝 KITA SAMA: ' + s.rel + '\n✅ PENYELESAIAN: ' + s.sol + '\n👉 CTA: ' + s.cta + '';
    var tag = { makanan: '#MakanSedap #FoodMalaysia', runcit: '#BarangDapur #KedaiRuncit', fesyen: '#FesyenMuslimah #OOTDMalaysia', kecantikan: '#Skincare #CantikSelalu', servis: '#HantarBarang #Servis', rider: '#KerjaPartTime #RiderMalaysia', app: '#AppMalaysia #SokongLokal', vendor: '#NiagaDariRumah #UsahawanTempatan', affiliate: '#KongsiKedaiTempatan #SokongLokal', pasar: '#PasarTempatan #KedaiSekitar' }[o.kat] || '';
    /* Kapsyen berkisar MYRIDERKU sahaja: produk/kedai + pautan MYRIDERKU pengguna. Tiada harga, tiada platform lain. */
    var prod = (o.nama || '').trim(), line = prod && !/^(rider|app|vendor|affiliate)$/.test(o.kat) ? '\n\n📍 ' + prod + (o.shop && o.shop !== prod ? ' — ' + o.shop : '') + (LL ? ', ' + LL.ln : ', kini di MYRIDERKU. Rider tempatan hantar terus ke rumah.') : '';
    var tags = ['#MYRIDERKU', ROLETAG[o.role] || '', camel(prod), o.shop ? camel(o.shop) : '', LL ? '' : tag, LL ? LL.tg : '#PenghantaranTempatan #SokongPeniagaTempatan'].filter(Boolean).join(' ').split(' ').filter(function (v, i, a) { return v && a.indexOf(v) === i; }).join(' ');
    var kap = s.hook + '\n\n' + [s.masalah, s.agit, s.rel].filter(Boolean).join(' ') + line + '\n\n' + s.sol + '\n\n' + s.cta + (o.url ? '\n👉 ' + o.url : '') + '\n\n' + tags;
    return { papan: papan(o.kat, dlg, M, tempat, siapa), s: s, dlg: dlg, dua: !!dua, foto: foto, p4: P4, skrip: dlg.map(function (x, i) { return ['🎣', '😩', '✅', '👉'][i] + ' ' + x.replace(' | ', '\n     ↳ '); }).join('\n\n') + '\n\n— Untuk video percuma 6 babak —\n' + skrip, kap: kap };
  }

  function open(o0) {
    o0 = o0 || {}; var role = o0.role || 'customer';
    if (!d.getElementById('skCss')) { var st0 = d.createElement('style'); st0.id = 'skCss'; st0.textContent = CSS; d.head.appendChild(st0); }
    var st = { kat: o0.kat || (role === 'rider' ? 'rider' : role === 'vendor' ? 'makanan' : 'app'), gaya: 'ugc', watak: 'rawak', cara: 'rawak', log: 'std', lang: o0.lang || (function () { try { return localStorage.getItem('mrk_sk_lang') || 'ms'; } catch (e) { return 'ms'; } })(), dur: 12, gambar: role === 'vendor', url: o0.url || null }, res = null;
    var chips = function (id, obj, cur) { return '<div class="sk-ch" id="' + id + '">' + Object.keys(obj).map(function (k) { return '<button type="button" data-v="' + k + '"' + (k === cur ? ' class="on"' : '') + '>' + esc(obj[k].l || obj[k][0]) + '</button>'; }).join('') + '</div>'; };
    var ov = d.createElement('div'); ov.className = 'sk-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = '<div class="sk-s"><div class="sk-h"><b>🎬 Papan Cerita & Skrip Video</b><button type="button" class="sk-x" aria-label="Tutup">✕</button></div>'
      + '<p class="sk-p">Khas untuk promosi MYRIDERKU, percuma. Tekan satu butang, dapat papan cerita 4 babak, arahan AI dan kapsyen.</p>'
      + '<button type="button" class="sk-x" id="skPp" style="width:100%;height:auto;padding:12px;font-weight:800;font-size:14px;margin-top:4px">🛍️ Pilih produk ' + (role === 'vendor' ? 'kedai saya' : 'Affiliate saya') + '</button><div id="skPl"></div>'
      + '<label class="sk-l" for="skN">Nama produk / kedai (pilihan)</label><input class="sk-in" id="skN" maxlength="50" placeholder="Contoh: Nasi Lemak Mak Long">'
      + '<label class="sk-l">🎯 Apa yang anda mahu promosikan?</label>' + chips('skK', K, st.kat)
      + (g.MRKSebar ? '<div id="skId" style="margin:10px 0 0;padding:10px 12px;border-radius:14px;background:#FFF7E6;border:1.5px solid #FCD34D;font-size:13.5px"><b>💡 Idea hari ini:</b> ' + esc(g.MRKSebar.idea(role).t) + ' <button type="button" id="skIg" style="margin-left:6px;border:0;background:#0F1B3D;color:#fff;border-radius:99px;padding:5px 12px;font-weight:800;font-size:12.5px">Guna</button></div>' : '')
      + '<label class="sk-l">🌏 Bahasa kapsyen & video</label>' + chips('skB', BHS, st.lang)
      + '<label class="sk-l">Gaya video</label>' + chips('skG', GAYA, st.gaya)
      + '<label class="sk-l">Watak</label>' + chips('skW', WATAK, st.watak)
      + '<label class="sk-l">💬 Cara bercakap (Bahasa Melayu)</label>' + chips('skD', CARA, st.cara)
      + '<label class="sk-l">Loghat</label>' + chips('skL', LOG, st.log)
      + '<button type="button" class="sk-go" id="skGo">✨ Jana Papan Cerita</button><div class="sk-m" id="skM" aria-live="polite"></div><div id="skOut"></div>'
      + '<p class="sk-n">Prompt boleh ditampal ke Google Flow, Gemini atau Meta AI menggunakan akaun anda sendiri (ikut kuota & polisi platform itu). Video AI boleh tersilap — semak sebelum dikongsi.</p></div>';
    d.body.appendChild(ov); d.documentElement.style.overflow = 'hidden';
    var $ = function (id) { return ov.querySelector('#' + id); };
    $('skN').value = o0.nama || '';
    /* Pilih produk sebenar (affiliateProducts sedia ada). Vendor: produk kedai sendiri sahaja. Harga TIDAK dipaparkan. */
    var PR = null, setChip = function (id, v) { [].forEach.call($(id).children, function (c) { c.classList.toggle('on', c.getAttribute('data-v') === v); }); };
    var codeP = g.MYRIDERKU_V81 && MYRIDERKU_V81.pembimbingDashboard ? MYRIDERKU_V81.pembimbingDashboard().then(function (r) { return r && r.data && r.data.code || null; }).catch(function () { return null; }) : Promise.resolve(null);
    var drawPr = function (q) { var L = PR.filter(function (x) { return !q || (x.n + ' ' + x.shop).toLowerCase().indexOf(q) >= 0; }).slice(0, 40);
      $('skPl').innerHTML = (PR.length > 6 ? '<input class="sk-in" id="skPq" placeholder="Cari produk…" style="margin-top:8px">' : '') + '<div id="skPr" style="max-height:220px;overflow:auto;margin-top:6px">' + (L.length ? L.map(function (x) { return '<button type="button" data-pi="' + PR.indexOf(x) + '" style="display:flex;gap:10px;align-items:center;width:100%;text-align:left;border:0;border-bottom:1px solid #EEF1F6;background:#fff;padding:8px 2px;color:#0F1B3D">' + (x.img ? '<img src="' + esc(x.img) + '" alt="" loading="lazy" style="width:42px;height:42px;object-fit:cover;border-radius:10px">' : '<span style="width:42px;height:42px;border-radius:10px;background:#F1F3F7;display:inline-block"></span>') + '<span><b style="display:block;font-size:14px">' + esc(x.n) + '</b><small style="color:#7A849A">' + esc(x.shop) + '</small></span></button>'; }).join('') : '<div class="sk-n">Tiada produk ditemui.</div>') + '</div>';
      if ($('skPq')) { $('skPq').value = q || ''; $('skPq').oninput = function () { var v = this.value; drawPr(v.toLowerCase()); var e = $('skPq'); e.focus(); e.setSelectionRange(v.length, v.length); }; } };
    if (!g.MYRIDERKU_V81) $('skPp').hidden = true, $('skPp').style.display = 'none';   // halaman tanpa log masuk: tiada butang yang buntu
    $('skPp').onclick = function () { var V = g.MYRIDERKU_V81; if (!V || typeof V.affiliateProducts !== 'function') { $('skPl').innerHTML = '<div class="sk-n">Log masuk untuk memilih produk.</div>'; return; }
      $('skPl').innerHTML = '<div class="sk-n">Memuatkan produk…</div>';
      V.affiliateProducts().then(function (r) { PR = ((r && r.data && r.data.products) || []).filter(function (x) { return role !== 'vendor' || !o0.uid || x.v === o0.uid; }); drawPr(''); }, function () { $('skPl').innerHTML = '<div class="sk-n">Tidak dapat memuatkan produk. Cuba lagi.</div>'; }); };
    var pick = function (x, url) {
      $('skN').value = x.n; st.shop = x.shop; st.img = x.img || null; st.gambar = !!x.img; st.kat = guessKat(x.n); setChip('skK', st.kat);
      $('skPl').innerHTML = '<div class="sk-m">✔ Dipilih: ' + esc(x.n) + ' (' + esc(x.shop) + ')</div>';
      return (url ? Promise.resolve(url) : codeP.then(function (code) { return location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + '/customer-shop.html?kedai=' + encodeURIComponent(x.v) + '&p=' + encodeURIComponent(x.pid) + (code ? '&aff=' + encodeURIComponent(code) + '&ref=' + encodeURIComponent(code) : ''); })).then(function (u) { st.url = u; });
    };
    $('skPl').addEventListener('click', function (e) { var b = e.target.closest('[data-pi]'); if (!b) return; pick(PR[+b.getAttribute('data-pi')]); });
    [['skK', 'kat'], ['skG', 'gaya'], ['skW', 'watak'], ['skD', 'cara'], ['skL', 'log'], ['skB', 'lang']].forEach(function (p) { $(p[0]).onclick = function (e) { var b = e.target.closest('[data-v]'); if (!b) return; [].forEach.call(this.children, function (c) { c.classList.toggle('on', c === b); }); st[p[1]] = b.getAttribute('data-v'); if (p[1] === 'lang') try { localStorage.setItem('mrk_sk_lang', st.lang); } catch (e2) {} }; });
    var close = function () { ov.remove(); d.documentElement.style.overflow = ''; };
    ov.querySelector('.sk-x').onclick = close; ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    var copy = function (t, m) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { $('skM').textContent = '✔ ' + m + ' disalin'; }).catch(function () { var ta = d.createElement('textarea'); ta.value = t; d.body.appendChild(ta); ta.select(); try { d.execCommand('copy'); $('skM').textContent = '✔ ' + m + ' disalin'; } catch (e) {} ta.remove(); }); };
    var urlP = st.url ? Promise.resolve(st.url) : (g.MYRIDERKU_V81 && MYRIDERKU_V81.pembimbingDashboard ? MYRIDERKU_V81.pembimbingDashboard().then(function (r) { return r && r.data && r.data.url || null; }).catch(function () { return null; }) : Promise.resolve(null));
    var gen = function () {
      if (bukanKita($('skN').value)) { $('skM').textContent = 'Alat ini khas untuk promosi di MYRIDERKU 🤍 Tulis nama produk atau kedai anda sendiri ya.'; $('skN').focus(); return; }
      $('skM').textContent = '';
      urlP.then(function (u0) { var u = pautan(st.kat, st.url, u0);
        var opsB = { lang: st.lang, kat: st.kat, gaya: st.gaya, watak: st.watak, cara: st.cara, log: st.log, dur: st.dur, nama: $('skN').value, shop: st.shop, role: role, gambar: st.gambar, url: u }, dulu = res && res.dlg.join(), cubaB = 0;
        do res = build(opsB); while (dulu === res.dlg.join() && cubaB++ < 25);   // 🎲 mesti beri cerita berbeza

        /* 📤 Kongsi ke media sosial pengguna — pautan MYRIDERKU mereka sendiri disertakan. TikTok/Instagram/Threads tiada pautan kongsi web untuk video: kapsyen disalin dahulu, kemudian app dibuka. */
        var su = encodeURIComponent(u || location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com')), stx = encodeURIComponent(res.kap);
        var SOC = [['WhatsApp', '#25D366', 'https://wa.me/?text=' + stx], ['Facebook', '#1877F2', 'https://www.facebook.com/sharer/sharer.php?u=' + su], ['Telegram', '#229ED9', 'https://t.me/share/url?url=' + su + '&text=' + encodeURIComponent(res.kap.replace(u || '', ''))], ['X', '#0F1419', 'https://x.com/intent/post?text=' + stx], ['Threads', '#000', 'https://www.threads.net/intent/post?text=' + stx], ['TikTok', '#010101', 'https://www.tiktok.com/upload', 1], ['Instagram', '#E1306C', 'https://www.instagram.com/', 1], ['YouTube', '#FF0000', 'https://studio.youtube.com/', 1]];
        var chooser = 'https://accounts.google.com/AccountChooser?continue=' + encodeURIComponent('https://labs.google/fx/tools/flow');
        $('skOut').innerHTML = '<div class="sk-c" id="skPapan"><h4>🎬 Papan Cerita' + (res.dua ? ' (dua orang berbual)' : '') + '</h4><div class="sk-pc">' + res.papan.b.map(function (x) { return '<div><b>' + x.t + '</b><p>“' + esc(x.d).replace(' | ', '”<br>“') + '”</p><small>🎭 ' + esc(x.a) + '</small><small>🎥 ' + esc(x.k) + '</small></div>'; }).join('') + '</div>'
          + '<div class="sk-n" style="margin:8px 0 0">Rakam sendiri dengan telefon ikut papan ini, atau salin arahan gambar ke alat AI pilihan anda. Jika guna AI, hidupkan label kandungan AI semasa menyiarkan.</div>'
          + '<div class="sk-a"><button type="button" class="pri" id="skPs">📋 Salin papan cerita</button><button type="button" id="skPi">🖼️ Salin arahan gambar</button><button type="button" id="skR" style="grid-column:1/-1">🎲 Cerita lain</button></div>'
          + '<details style="margin-top:8px"><summary style="min-height:44px;display:flex;align-items:center;font-weight:800;font-size:13.5px;cursor:pointer">📝 Lihat skrip penuh 6 babak</summary><div class="sk-t">' + esc(res.skrip) + '</div></details></div>'
          + (g.MRKVidKilat ? '<div class="sk-c" style="border-color:#22C55E"><h4>🆓 Versi 1 — Percuma (dijana dalam telefon)</h4><div class="sk-n" style="margin:0 0 6px">Pilih 4 babak atau 💬 6 babak (Hook → Masalah → Bayangkan → Kita sama → Penyelesaian → CTA) + muzik. Video ini menggerakkan gambar yang anda muat naik — bukan menjana wajah AI baharu. Tiada had, tiada akaun diperlukan.</div><div class="sk-a"><button type="button" class="pri" id="skV" style="grid-column:1/-1">🎞️ Jana Video Percuma</button></div></div>' : '')
          + '<div class="sk-c" style="border-color:#3B82F6"><h4>🌐 Versi 2 — Video realistik di Google Flow (akaun Google anda)</h4>'
          + '<div class="sk-n" style="margin:0 0 6px">Setiap babak ialah satu klip 8 saat.' + (res.foto ? ' Cipta gambar model dahulu supaya wajahnya cantik dan sama dalam semua klip.' : '') + '</div>'
          + (res.foto ? '<div style="border:1.5px solid #F5C542;background:#FFFBEB;border-radius:12px;padding:12px;margin:0 0 8px;color:#3a2a12"><b>📸 Langkah 1: Cipta model (sekali sahaja)</b><div style="font-size:13.5px;margin:4px 0 8px">Di Flow, pilih <b>Image</b>, tampal, kemudian jana. Tak berkenan? Jana lagi sehingga jumpa wajah yang anda suka.</div><a href="https://labs.google/fx/tools/flow" target="_blank" rel="noopener" data-ft="1" style="display:block;text-align:center;padding:12px;border-radius:12px;background:#0F1B3D;color:#fff;font-weight:800;text-decoration:none;font-size:14px">📸 Salin &amp; buka Flow</a></div>'
            + '<div style="color:#3a2a12;font-size:13.5px;margin:0 0 6px"><b style="font-size:15px">🎬 Langkah 2: Jana 4 babak</b><br>Di Flow, pilih <b>Video → Ingredients</b>, masukkan gambar model tadi, tampal prompt babak, kemudian jana. Guna gambar yang sama untuk semua babak.</div>' : '')
          + res.p4.map(function (p4, i) { return '<div class="sk-t" style="max-height:none;padding:10px"><span style="display:block;margin-bottom:8px"><b>' + ['🎣 Babak 1 — Hook', '😩 Babak 2 — Masalah', '✅ Babak 3 — Penyelesaian', '👉 Babak 4 — CTA'][i] + '</b><br><small>“' + esc(res.dlg[i]).replace(' | ', '”<br>“') + '”</small></span>'
            + '<a href="https://labs.google/fx/tools/flow" target="_blank" rel="noopener" data-fp="' + i + '" style="display:block;text-align:center;padding:12px;border-radius:12px;background:#1D4ED8;color:#fff;font-weight:800;text-decoration:none;font-size:13px">📋 Salin &amp; buka Flow</a></div>'; }).join('')
          + '<div class="sk-a">' + (g.MRKGabung ? '<button type="button" id="skJn" class="pri" style="grid-column:1/-1">🎞️ Gabung 4 klip + QR</button>' : '')
          + '<a href="' + esc(chooser) + '" target="_blank" rel="noopener">🔄 Tukar / tambah akaun Google</a>' + (/^(https:\/\/|data:image\/)/.test(st.img || '') ? '<button type="button" id="skIm">💾 Simpan gambar produk</button>' : '<span></span>') + '</div>'
          + '<div class="sk-n">Log masuk & log keluar dibuat terus di laman Google — MYRIDERKU tidak menyimpan atau melihat akaun Google anda. Kuota & polisi ditentukan oleh Google.</div></div>'
          + '<div class="sk-c"><h4>#️⃣ Kapsyen + hashtag (berkisar MYRIDERKU)</h4><div class="sk-t">' + esc(res.kap) + '</div><div class="sk-a"><button type="button" id="skC">📋 Salin kapsyen</button>' + (navigator.share ? '<button type="button" id="skS">↗ Kongsi (app lain)</button>' : '<span></span>') + '</div>'
          + '<h4 style="margin:12px 0 6px">📤 Siarkan ke media sosial anda</h4><div id="skSo" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">' + SOC.map(function (x, i) { return '<a href="' + esc(x[2]) + '" target="_blank" rel="noopener" data-so="' + i + '" style="background:' + x[1] + ';color:#fff;border-radius:12px;padding:10px 4px;text-align:center;font:800 12px system-ui;text-decoration:none">' + esc(x[0]) + '</a>'; }).join('') + '</div>'
          + '<div class="sk-n">TikTok, Instagram & YouTube: kapsyen disalin automatik, tampal semasa memuat naik. Pautan dalam kapsyen di situ biasanya tidak boleh ditekan, jadi letakkan pautan anda di bio juga. Siaran dibuat melalui akaun anda sendiri, ikut polisi setiap platform.</div>'
          + '<div class="sk-t" style="margin-top:8px;word-break:break-all" id="skU">🔗 ' + esc(u) + '</div><div class="sk-a"><button type="button" class="pri" id="skUc" style="grid-column:1/-1">🔗 Salin pautan' + (/[?&]ref=/.test(u) ? ' Affiliate saya' : '') + '</button></div>'
          + (/[?&]ref=/.test(u) ? '' : '<div class="sk-n" style="color:#8E0D1C">Pautan ini belum ada kod anda. <a href="pembimbing.html" style="color:#8E0D1C;font-weight:800">Log masuk sekali di MYRIDERKU Affiliate</a>, kemudian kembali ke sini 🤍</div>') + '</div>';
        $('skR').onclick = gen; $('skPs').onclick = function () { copy(res.papan.teks + (u ? '\n\n👉 ' + u : ''), 'Papan cerita'); this.textContent = '✓ Disalin'; }; $('skPi').onclick = function () { copy(res.papan.imej, 'Arahan gambar'); this.textContent = '✓ Disalin'; };
        /* 💾 Simpan gambar produk ke telefon (untuk dimuat naik ke Flow) — tidak membuka halaman baharu */
        if ($('skIm')) $('skIm').onclick = function () { var b = this; b.disabled = true; $('skM').textContent = 'Menyediakan gambar…';
          fetch(st.img).then(function (r) { if (!r.ok) throw new Error('x'); return r.blob(); }).then(function (bl) {
            var ext = /png/.test(bl.type) ? 'png' : /webp/.test(bl.type) ? 'webp' : 'jpg', nm = 'myriderku-produk.' + ext, f = typeof File === 'function' ? new File([bl], nm, { type: bl.type || 'image/jpeg' }) : null;
            if (f && navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f] }).then(function () { $('skM').textContent = '✔ Pilih "Simpan" / galeri, kemudian muat naik ke Flow.'; }, function () {});
            var u = URL.createObjectURL(bl), a2 = d.createElement('a'); a2.href = u; a2.download = nm; d.body.appendChild(a2); a2.click(); a2.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); $('skM').textContent = '✔ Gambar dimuat turun — muat naik ke Flow.';
          }).catch(function () { $('skM').textContent = 'Gambar tidak dapat disimpan. Tekan lama pada gambar produk di kedai untuk simpan.'; }).then(function () { b.disabled = false; }); };
        $('skSo').onclick = function (e) { var a2 = e.target.closest('[data-so]'); if (!a2) return; var x = SOC[+a2.getAttribute('data-so')]; if (x[3]) copy(res.kap, 'Kapsyen'); };
        [].forEach.call($('skOut').querySelectorAll('[data-fp]'), function (a2) { a2.addEventListener('click', function () { var i = +a2.getAttribute('data-fp'); copy(res.p4[i], 'Prompt Babak ' + (i + 1)); a2.textContent = '✓ Disalin — tampal di Flow'; a2.style.background = '#15803D'; }); });
        var ft = $('skOut').querySelector('[data-ft]'); if (ft) ft.addEventListener('click', function () { copy(res.foto, 'Prompt model'); ft.textContent = '✓ Disalin. Pilih Image, kemudian tampal'; ft.style.background = '#15803D'; });
        if ($('skJn')) $('skJn').onclick = function () { g.MRKGabung.open({ url: u, cta: res.s.cta, kap: res.kap }); };
        $('skUc').onclick = function () { copy(u, 'Pautan'); this.textContent = '✓ Pautan disalin'; };
        $('skC').onclick = function () { copy(res.kap, 'Kapsyen'); };
        if ($('skS')) $('skS').onclick = function () { navigator.share({ text: res.kap }).catch(function () {}); };
        if ($('skV')) $('skV').onclick = function () { var r = res; close(); g.MRKVidKilat.open({ role: role, title: r.s.hook, sub: r.s.sol.replace(/\s*—.*$/, '').slice(0, 80), url: u, skrip: r.s, kap: r.kap, lang: st.lang, mode: /^(rider|vendor|app|affiliate)$/.test(st.kat) ? 'cerita' : 'babak', kat: st.kat, nama: $('skN').value, imgUrl: st.img }); };
        $('skM').textContent = dulu === res.dlg.join() ? 'Pilihan ini ada satu cerita sahaja. Cuba 🎲 Rawak atau topik lain ya 🤍' : '✅ Siap. Tekan 🎲 untuk versi lain.';
        try { $('skOut').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
      });
    };
    $('skGo').onclick = gen;
    if ($('skIg')) $('skIg').onclick = function () { var id = g.MRKSebar.idea(role); st.kat = id.kat; [].forEach.call($('skK').children, function (c) { c.classList.toggle('on', c.getAttribute('data-v') === id.kat); }); gen(); };
    /* ⚡ Auto: produk dihantar terus (cth. dari senarai Affiliate) → dipilih & skrip dijana serta-merta, pengguna hanya tekan Video / Flow / Kongsi */
    if (o0.prod) pick(o0.prod, o0.url || null).then(function () { if (o0.auto !== false) gen(); });
    else if (o0.auto) gen();
    else if (role !== 'rider' && g.MYRIDERKU_V81 && MYRIDERKU_V81.affiliateProducts) $('skPp').click();   // senarai produk dimuat sendiri — pengguna hanya pilih
  }
  g.MRKSkrip = { open: open, build: build, pautan: pautan, bukanKita: bukanKita };
})(window, document);
