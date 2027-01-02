/* MYRIDERKU — ✍️ Enjin Ayat Kongsi (kos sifar, tiada AI/API luar).
   Formula: HOOK → MASALAH (Problem) → AGITATE → RELATABLE → PENYELESAIAN (Solution) → CTA. Setiap bahagian dipilih berasingan daripada kolam ayat,
   mengutamakan ayat yang KENA DENGAN SITUASI (waktu MYT, Jumaat, hujung minggu, awal/hujung bulan, Ramadan/berbuka/sahur),
   dan TIDAK MENGULANG ayat yang baru digunakan pada peranti ini (sejarah 10 terakhir setiap bahagian, localStorage).
   Peraturan kandungan: tiada angka rekaan, tiada janji harga/percuma yang tidak benar, tiada kadar komisen atau maklumat dalaman.
   API: MRKCopy.make(kind, ctx) → { text, parts, sit } · MRKCopy.hero(role) → { hl, em, lead, cta } · MRKCopy.sit() */
(function (g) {
  'use strict';
  var MYT = 8 * 3600e3;
  function sit(now) {
    var d = new Date((now || Date.now()) + MYT), h = d.getUTCHours(), day = d.getUTCDay(), dt = d.getUTCDate();
    var t = h >= 5 && h < 11 ? 'pagi' : h < 15 ? 'tghari' : h < 19 ? 'petang' : h < 24 ? 'malam' : 'lewat';
    if (h < 5) t = 'lewat';
    var s = { masa: t, jam: h, jumaat: day === 5, hujung: day === 0 || day === 6, gaji: dt >= 25 || dt <= 3, sesak: dt >= 18 && dt <= 24, ram: !!g.MRK_RAM, tags: [] };
    s.tags.push(t); if (s.jumaat) s.tags.push('jumaat'); if (s.hujung) s.tags.push('hujung'); if (s.gaji) s.tags.push('gaji'); if (s.sesak) s.tags.push('sesak');
    if (s.ram) { s.tags.push('ram'); if (h >= 14 && h < 20) s.tags.push('berbuka'); if (h >= 1 && h < 6) s.tags.push('sahur'); }
    return s;
  }
  /* Kolam ayat: [teks, tag?]. Tag = situasi; tanpa tag = umum. {nama} {item} {harga} diganti daripada ctx. */
  var P = {
    app: {
      hook: [['Lapar tapi malas nak keluar? 🍜', 'tghari'], ['Petang-petang macam ni, teringat kuih panas? ☕', 'petang'], ['Malam-malam tiba-tiba lapar? 🌙', 'malam'], ['Pagi sibuk, sarapan belum sempat? 🍳', 'pagi'],
        ['Lepas Jumaat, nak makan apa hari ni? 🕌', 'jumaat'], ['Hujung minggu ni nak rehat di rumah? 🛋️', 'hujung'], ['Gaji dah masuk — masa belanja diri sikit 😄', 'gaji'], ['Hujung bulan, nak jimat tapi tetap nak makan sedap? 💡', 'sesak'],
        ['Dah nak berbuka, juadah belum ada? 🌙', 'berbuka'], ['Sahur nanti nak makan apa? 🌙', 'sahur'],
        ['Tahu tak kedai kegemaran anda boleh hantar ke rumah? 🛵'], ['Nak makan sedap tanpa keluar rumah? 😋'], ['Nak sokong peniaga kampung sendiri? 🤝']],
      masalah: [['Keluar beli sendiri makan masa, minyak & parking.'], ['Cari rider sendiri pun susah, harga pula tak tentu.'], ['Kedai sedap dekat rumah, tapi tak semua orang tahu.'], ['Panas terik, nak keluar pun malas.', 'tghari'],
        ['Jalan sesak waktu balik kerja.', 'petang'], ['Kedai dah nak tutup, tak sempat pergi.', 'malam'], ['Bazar sesak, parking jauh, juadah cepat habis.', 'berbuka'], ['Belanja kena berhati-hati hujung bulan ni.', 'sesak']],
      penyelesaian: [['MYRIDERKU — pesan dari kedai tempatan, dihantar rider tempatan.'], ['Pilih kedai berdekatan, bayar, dan jejak rider secara langsung di MYRIDERKU.'], ['Di MYRIDERKU, harga jelas sebelum pesan & rider dari kawasan anda sendiri.'],
        ['MYRIDERKU hantar makanan, barang runcit & bungkusan — semuanya dari peniaga sekitar anda.'], ['Pra-pesan juadah di MYRIDERKU ikut slot berbuka — ambil sendiri atau rider hantar.', 'ram']],
      cta: [['👉 Lihat kedai berdekatan:'], ['👉 Cuba sekarang:'], ['👉 Jom pesan di sini:'], ['👉 Tengok menu hari ini:'], ['👉 Klik & pilih kedai anda:']],
    },
    kedai: {
      hook: [['{nama} kini boleh pesan online! 🛵'], ['Rindu {nama}? Sekarang tak perlu keluar rumah 😋'], ['Makan tengah hari dari {nama}, terus ke depan pintu 🍱', 'tghari'], ['Minum petang? {nama} ada ☕', 'petang'],
        ['Malam ni makan {nama}? 🌙', 'malam'], ['Sarapan pagi dari {nama} 🍳', 'pagi'], ['Jumaat ceria — belanja keluarga makan {nama} 🍽️', 'jumaat'], ['Hujung minggu = masa {nama} 🎉', 'hujung'],
        ['Juadah berbuka dari {nama} 🌙', 'berbuka'], ['Gaji masuk, jom belanja {nama} 😄', 'gaji'], ['Kedai tempatan yang anda kenal — {nama} 🏪']],
      masalah: [['Tak sempat singgah kedai?'], ['Malas beratur & cari parking?'], ['Hujan atau panas, nak keluar pun susah.'], ['Kerja sampai lewat, perut dah berbunyi.', 'petang'], ['Anak-anak minta makan, dapur belum berasap.'],
        ['Bazar sesak, juadah kegemaran cepat habis.', 'berbuka']],
      penyelesaian: [['Pesan terus dari {nama} di MYRIDERKU — rider tempatan hantar, anda jejak secara langsung.'], ['Pilih menu {nama}, bayar dalam app, ambil sendiri atau minta rider hantar.'], ['Setiap pesanan anda menyokong {nama} dan rider kawasan kita.'],
        ['Pra-pesan juadah {nama} ikut slot berbuka di MYRIDERKU.', 'ram']],
      cta: [['👉 Lihat menu {nama}:'], ['👉 Pesan sekarang:'], ['👉 Klik untuk pesan:'], ['👉 Jom sokong {nama}:'], ['👉 Tengok menu hari ini:']],
    },
    produk: {
      hook: [['{item} dari {nama} — dah cuba? 😋'], ['Craving {item}? 🤤'], ['Dah tengok {item} di {nama}? 👀'], ['Teringin {item} hari ini? 😋'], ['{item} untuk makan tengah hari? 🍱', 'tghari'], ['{item} panas-panas petang ni ☕', 'petang'], ['Malam ni {item}? 🌙', 'malam'], ['{item} untuk juadah berbuka 🌙', 'berbuka']],
      masalah: [['Tak sempat ke kedai?'], ['Malas keluar beratur?'], ['Kedai jauh sikit dari rumah?'], ['Cuaca tak menentu, malas nak keluar?'], ['Sibuk kerja, perut dah lapar?']],
      penyelesaian: [['Pilih {item} di MYRIDERKU, bayar dalam app & jejak rider sampai ke pintu{harga}.'], ['Pesan {item} terus dari {nama} di MYRIDERKU{harga} — rider tempatan hantar.'], ['{nama} sediakan, rider MYRIDERKU hantar. Jejak pesanan anda secara langsung{harga}.']],
      cta: [['👉 Pesan di sini:'], ['👉 Tengok & pesan:'], ['👉 Klik untuk pesan:']],
    },
    menu: {
      hook: [['Menu hari ini dari {nama} dah keluar! 📋'], ['Apa ada di {nama} hari ini? 👀'], ['Makan tengah hari settle — menu {nama} hari ini 🍱', 'tghari'], ['Menu berbuka {nama} hari ini 🌙', 'berbuka'], ['Menu malam {nama} 🌙', 'malam']],
      masalah: [['Pening fikir nak makan apa?'], ['Tak nak lepaskan menu istimewa hari ini?'], ['Nak tahu apa yang ada hari ini, kena tanya satu-satu?'], ['Scroll banyak group WhatsApp untuk cari menu?']],
      penyelesaian: [['Lihat menu penuh & pesan terus di MYRIDERKU — ambil sendiri atau rider hantar.'], ['Pilih, bayar & jejak pesanan anda di MYRIDERKU.'], ['Tempah awal, ambil sendiri atau biar rider tempatan hantar.'], ['Semua menu kedai kawasan anda dalam satu senarai — pesan terus di MYRIDERKU.']],
      cta: [['👉 Lihat menu hari ini:'], ['👉 Pesan sebelum habis:'], ['👉 Klik di sini:']],
    },
    jejak: {
      hook: [['📦 Ada penghantaran untuk anda!'], ['🛵 Nak ikuti perjalanan pesanan anda?'], ['📍 Nak tahu barang anda dah sampai mana?'], ['🔔 Ada barang untuk anda!'], ['🛵 Pesanan MYRIDERKU ini untuk anda 🤍']],
      masalah: [['Menunggu tanpa tahu barang di mana memang merisaukan.'], ['Susah nak merancang bila tak tahu masa Rider sampai.'], ['Nak telefon Rider, takut mengganggu ketika dia menunggang.']],
      penyelesaian: [['Jejak rider secara langsung — lokasi & status dikemas kini sendiri.'], ['Lihat lokasi rider dan anggaran masa tiba di pautan ini.'], ['Pautan ini tunjuk status penghantaran secara langsung, terus dari telefon rider.']],
      cta: [['👉 Jejak di sini:'], ['👉 Buka pautan jejak:']],
    },
    bazar: {
      hook: [['🏮 Bazar Ramadan kini dalam telefon anda!'], ['Juadah kegemaran selalu habis awal? 🍢'], ['Dah nak berbuka, juadah belum beli? 🌙', 'berbuka'], ['Sahur nanti nak makan apa? 🌙', 'sahur'], ['Kuih, lauk & air bazar — tak perlu bersesak 🏮']],
      masalah: [['Bazar sesak, parking jauh, juadah kegemaran cepat habis.'], ['Balik kerja lewat, bazar dah nak tutup.'], ['Panas terik waktu puasa, nak keluar pun penat.']],
      penyelesaian: [['Pra-pesan juadah dari gerai & kedai berdekatan di MYRIDERKU ikut slot berbuka — ambil sendiri atau rider hantar.'], ['Pilih juadah ikut tapak bazar, bayar dalam app, terus siap untuk berbuka.'], ['Tempah awal di MYRIDERKU — juadah disimpan untuk anda, tak perlu berebut.'], ['Satu app untuk kuih, lauk & air dari bazar berdekatan — rider tempatan boleh hantar.']],
      cta: [['👉 Lihat juadah Bazar Ramadan:'], ['👉 Pra-pesan sekarang:'], ['👉 Jom ke Bazar Ramadan Online:']],
    },
    cabutan: {
      hook: [['🎁 Cabutan Bertuah {nama} sedang berjalan!'], ['Belanja macam biasa, peluang menang hadiah tunai 🎉'], ['Hadiah tunai menanti pemenang{harga}! 🏆'], ['Hujung bulan ni, cuba nasib dengan {nama} 🍀', 'gaji'], ['Jumaat yang ceria — jom sertai cabutan {nama} 🎁', 'jumaat']],
      masalah: [['Selalu beli, tapi tak pernah dapat apa-apa lebih?'], ['Banyak cabutan di luar sana, tapi tak tahu siapa sebenarnya menang.'], ['Penat isi borang panjang semata-mata nak masuk peraduan.']],
      penyelesaian: [['Setiap pesanan yang selesai = 1 penyertaan, harga tidak naik. Ada juga 1 penyertaan percuma untuk setiap akaun.'], ['Cabutan dibuat secara telus — keputusan boleh disemak semula, dan bukti pemenang dibayar dipaparkan.'], ['Sertai di MYRIDERKU: pesan dari {nama}, atau tuntut penyertaan percuma dengan menjawab satu soalan.']],
      cta: [['👉 Sertai sekarang:'], ['👉 Lihat hadiah & cara sertai:'], ['👉 Tuntut penyertaan percuma anda:']],
    },
    menang: {
      hook: [['🏆 Tahniah kepada pemenang Cabutan Bertuah {nama}!'], ['🎉 Keputusan Cabutan Bertuah {nama} sudah keluar!'], ['👀 Siapa pemenang cabutan {nama}? Semak sendiri.']],
      masalah: [['Ramai ragu-ragu — "cabutan ni betul ke?"'], ['Selalu dengar cabutan, jarang nampak bukti pemenang.']],
      penyelesaian: [['Di MYRIDERKU, keputusan cabutan boleh disemak sesiapa sahaja, dan status bayaran pemenang dipaparkan secara terbuka.'], ['Hadiah dipindahkan terus ke akaun bank pemenang yang disahkan — lihat sendiri senarai pemenang.']],
      cta: [['👉 Lihat keputusan & sertai cabutan seterusnya:'], ['👉 Semak bukti pemenang:'], ['👉 Giliran anda pula — jom sertai:']],
    },
    rider: {
      hook: [['Ada motor & masa lapang? 🛵'], ['Kenal kawasan sendiri macam belakang tangan? 🗺️'], ['Nak duit poket tanpa bos pantau setiap minit? ⏱️'], ['Tengah hari lapang lepas hantar anak sekolah? 🛵', 'tghari'], ['Petang terluang lepas kerja? 🌇', 'petang'], ['Nak pendapatan tambahan ikut masa sendiri? 💪'], ['Hujung minggu terluang? Jadikan pendapatan 🛵', 'hujung'], ['Hujung bulan sempit? 💡', 'sesak'], ['Waktu malam lapang? 🌙', 'malam']],
      masalah: [['Kerja tetap tak cukup, kerja sambilan pula ikat masa.'], ['Nak kerja tapi tak nak terikat jadual?'], ['Susah cari kerja dekat dengan rumah.'], ['Kos sara hidup naik, pendapatan tetap sama.'], ['Motor ada, tapi lebih banyak terparkir di rumah.']],
      penyelesaian: [['Jadi Rider MYRIDERKU — ONLINE bila anda mahu, terima pesanan dari kawasan sendiri, pendapatan masuk wallet.'], ['Daftar Rider MYRIDERKU: hantar pesanan peniaga tempatan, anda tentukan masa kerja.'], ['Dengan MYRIDERKU, anda pilih bila ONLINE — tip pelanggan sepenuhnya milik rider.'], ['Rider MYRIDERKU hantar untuk peniaga kawasan sendiri — dekat, kenal jalan, jimat masa.']],
      cta: [['👉 Daftar Rider di sini:'], ['👉 Jom mula:'], ['👉 Klik untuk daftar:']],
    },
    vendor: {
      hook: [['Ada kedai atau jual dari rumah? 🏪'], ['Masakan anda sedap, tapi ramai belum tahu? 🍲'], ['Pelanggan tetap minta "boleh hantar tak?" 📲'], ['Nak kedai online sendiri tanpa bayar buat website? 💻'], ['Jualan perlahan hujung bulan? 📉', 'sesak'], ['Ramadan nak tiba — gerai bazar anda dah online? 🏮', 'ram']],
      masalah: [['Pelanggan nak pesan tapi kedai tiada sistem penghantaran.'], ['Ambil order melalui WhatsApp satu-satu memang memenatkan.'], ['Pelanggan baru susah nak jumpa kedai anda.']],
      penyelesaian: [['Buka kedai di MYRIDERKU — menu online, pesanan tersusun, rider tempatan hantar.'], ['Kedai anda di MYRIDERKU boleh dicari pelanggan berdekatan, dan rider tempatan uruskan penghantaran.'], ['Di MYRIDERKU, pelanggan pesan & bayar dalam app; anda sahkan, rider ambil.']],
      cta: [['👉 Daftar kedai anda:'], ['👉 Buka kedai online sekarang:'], ['👉 Klik untuk mula:']],
    },
    dicari: {
      hook: [['📣 Teringin nak {nama} ada di MYRIDERKU!'], ['{nama}, ada pelanggan yang mencari anda! 👀'], ['Siapa kenal {nama}? 🙋'], ['Kedai kegemaran kita, {nama}, belum online! 🏪'], ['Jom bantu {nama} dapat lebih ramai pelanggan 🤝']],
      masalah: [['Pelanggan nak pesan {nama} dari rumah, tapi belum boleh.'], ['Kedai sedap, tapi belum ada pesanan online.'], ['Pelanggan dari jauh tak tahu {nama} wujud.'], ['Tak semua orang sempat singgah ke kedai.']],
      penyelesaian: [['Bantu jemput {nama} ke MYRIDERKU — kedai online sendiri, rider tempatan hantar.'], ['Kongsi pautan ini kepada {nama} supaya mereka boleh mula terima pesanan online.'], ['Setiap sokongan menunjukkan {nama} ada permintaan — mudah untuk mereka buat keputusan sertai MYRIDERKU.']],
      cta: [['👉 Sokong di sini:'], ['👉 Klik & sokong {nama}:'], ['👉 Kongsi kepada pemilik kedai:']],
    },
  };
  /* AGITATE (tekan rasa masalah) & RELATABLE (kita pun pernah) — kolam umum, dipakai oleh semua jenis kecuali jenis itu ada kolam sendiri. */
  var PU = {
    agitate: [['Akhirnya masa untuk berehat pun habis begitu saja.'], ['Lagi lama tunggu, lagi lapar — mood pun ke laut.'], ['Sudahlah penat, kena keluar lagi.'], ['Dah sampai kedai, rupanya dah habis.'],
      ['Tengah hari terik, berpeluh sebelum sempat makan.', 'tghari'], ['Jam 5 petang, jalan sesak, perut berbunyi.', 'petang'], ['Dah lewat malam, kedai satu-satu tutup.', 'malam'], ['Bazar sesak, juadah kegemaran habis dulu.', 'berbuka'],
      ['Hujung bulan, setiap ringgit kena kira.', 'sesak']],
    relatable: [['Kita semua pernah lalui. 😅'], ['Saya pun selalu macam tu.'], ['Kalau anda pun rasa begitu, anda tak keseorangan.'], ['Mak-mak, pelajar, orang kerja — semua pernah rasa.'],
      ['Lepas kerja, nak rehat je kan? 🙋', 'petang'], ['Hujung minggu sepatutnya untuk keluarga, bukan beratur. 👨‍👩‍👧', 'hujung'], ['Gaji baru masuk pun, tetap nak berjimat. 😄', 'gaji']]
  };
  /* ⚡ Flash Sale — hanya data SEBENAR daripada pemanggil: {item} {nama} {harga} (harga pelanggan) {diskaun} {masa} */
  P.flash = {
    hook: [['⚡ {item} kini{harga} di MYRIDERKU!'], ['Harga jatuh hari ini: {item} {diskaun} 🔥'], ['FLASH SALE {nama} — {item}{harga} ⚡'], ['Makan tengah hari lebih jimat: {item}{harga} 🍱', 'tghari'],
      ['Minum petang? {item} sedang Flash Sale ☕', 'petang'], ['Gaji masuk, harga pula turun — {item}{harga} 😄', 'gaji'], ['Jimat hujung bulan: {item} {diskaun} 💡', 'sesak']],
    masalah: [['Makan di luar makin mahal sekarang.'], ['Nak makan sedap, tapi bajet terhad.'], ['Promosi selalu habis sebelum sempat beli.']],
    agitate: [['Tunggu esok? Harga ini tamat dalam {masa}, stok pula terhad.'], ['Bila stok habis, harga kembali asal.'], ['Yang lambat, cuma tengok gambar je. 😅']],
    penyelesaian: [['Pesan di MYRIDERKU — harga Flash Sale terus di troli, rider tempatan hantar.'], ['Tekan, pilih, bayar dalam app. {nama} siapkan, rider tempatan hantar ke pintu.'], ['Sokong {nama} & jimat sekali — semuanya dalam app MYRIDERKU.']],
    cta: [['👉 Rebut sebelum tamat:'], ['👉 Tempah sekarang:'], ['👉 Lihat Flash Sale:'], ['👉 Kongsi dengan kawan yang suka {item}:']]
  };
  /* 🕌 Waktu Solat — {masa} = waktu Maghrib/solat seterusnya (data JAKIM sebenar daripada pemanggil) */
  P.solat = {
    hook: [['Maghrib hari ini {masa} 🕌 — dah ada idea makan malam?'], ['Azan Maghrib {masa}. Juadah dah siap? 🌙'], ['Jumaat ni, lepas solat nak makan apa? 🕌', 'jumaat'], ['Waktu solat rasmi JAKIM kini dalam app MYRIDERKU 🕌']],
    masalah: [['Balik kerja dekat waktu Maghrib, dapur belum berasap.'], ['Sibuk sampai tak sempat masak sebelum solat.'], ['Nak solat berjemaah, tapi perut keluarga pun kena isi.']],
    agitate: [['Lepas solat baru keluar beli — kedai dah penuh, jalan pun sesak.'], ['Terkejar-kejar, akhirnya solat lewat dan makan pun lewat.']],
    relatable: [['Ramai yang alami, terutama ibu bapa yang bekerja. 🙋'], ['Kita semua nak tenang semasa solat, bukan fikir lauk. 😌']],
    penyelesaian: [['MYRIDERKU paparkan waktu solat rasmi JAKIM — pesan dari kedai berdekatan sebelum waktu, rider tempatan hantar.'], ['Semak waktu solat, pesan makan, dan jejak rider — semuanya dalam satu app MYRIDERKU.']],
    cta: [['👉 Semak waktu solat & pesan di sini:'], ['👉 Cuba sekarang:'], ['👉 Buka MYRIDERKU:']]
  };
  /* 🕌🤲 Sumbang Juadah ke Masjid — {nama} = nama masjid/surau disahkan */
  P.masjid = {
    hook: [['Jom sumbang juadah ke {nama} 🤲'], ['Moreh Jumaat di {nama} — anda boleh jadi penyumbangnya 🕌', 'jumaat'], ['Juadah berbuka untuk jemaah {nama} 🌙', 'ram'], ['Sedekah makanan untuk jemaah {nama}, terus dari kedai tempatan 🤲']],
    masalah: [['Nak bersedekah makanan, tapi tak tahu masjid mana yang perlukan.'], ['Nak sumbang moreh, tapi tak sempat masak & hantar sendiri.'], ['AJK masjid selalu terpaksa cari penaja juadah saat akhir.']],
    agitate: [['Akhirnya niat baik tertangguh minggu demi minggu.'], ['Bila tak dirancang, ada malam jemaah pulang tanpa juadah.']],
    relatable: [['Kita semua pernah berniat, cuma tak tahu caranya. 🤲'], ['Ramai yang rasa begitu — sibuk, tapi tetap nak menyumbang.']],
    penyelesaian: [['Di MYRIDERKU, pilih {nama} (disahkan Pasukan MYRIDERKU), pilih juadah dari kedai tempatan, bayar online — rider hantar & gambar bukti diberi.'], ['Sumbangan anda sampai ke {nama}, kedai tempatan dapat rezeki, rider tempatan dapat upah. Semua orang untung.']],
    cta: [['👉 Sumbang juadah sekarang:'], ['👉 Jom sertai:'], ['👉 Kongsi & ajak kawan menyumbang:']]
  };
  /* 🤲 Sumbang Hidangan — {nama} = penerima disahkan (pilihan) */
  P.sumbang = {
    hook: [['Sehidang makanan boleh jadi senyuman seseorang hari ini 🤲'], ['Jom taja hidangan untuk {nama} 🤲'], ['Jumaat ceria — jom sedekah makanan 🤲', 'jumaat'], ['Gaji masuk? Jom kongsi rezeki sehidang 🤲', 'gaji'], ['Juadah berbuka untuk yang memerlukan 🌙', 'ram']],
    masalah: [['Ramai mahu bersedekah makanan, tapi tak pasti siapa yang benar-benar memerlukan.'], ['Risau sumbangan tak sampai kepada orang yang sepatutnya.'], ['Nak sedekah, tapi tak sempat masak & hantar sendiri.']],
    agitate: [['Akhirnya niat ditangguh — sedangkan ada yang menunggu hari ini.'], ['Setiap hari yang berlalu, ada anak yatim & keluarga asnaf yang makan seadanya.']],
    relatable: [['Kita semua pernah berniat, cuma tak tahu caranya. 🤲'], ['Saya pun pernah rasa begitu — nak bantu, tapi takut tersilap.']],
    penyelesaian: [['Di MYRIDERKU, sesiapa sahaja boleh menaja: pilih penerima yang disahkan, pilih hidangan dari kedai tempatan, bayar online — rider hantar & gambar bukti diberi.'], ['Satu sumbangan, tiga manfaat: penerima dapat makan, kedai tempatan dapat rezeki, rider tempatan dapat upah.']],
    cta: [['👉 Taja sehidang sekarang:'], ['👉 Jom sertai:'], ['👉 Kongsi & ajak kawan menaja:']]
  };
  /* Agitate & Relatable mengikut jenis: setiap ajakan ada kisah sendiri (ajakan Rider tidak lagi bercakap tentang lapar). */
  var MKN_A = PU.agitate, MKN_R = PU.relatable;
  ['app', 'kedai', 'produk', 'menu', 'bazar'].forEach(function (k) { P[k].agitate = MKN_A; P[k].relatable = MKN_R; });
  P.flash.relatable = MKN_R;
  PU = { agitate: [['Bila dibiarkan, masa dan tenaga kita juga yang habis.'], ['Lama-lama, peluang yang dekat pun terlepas.']], relatable: [['Kita semua pernah lalui. 🤍'], ['Ramai yang rasa begini, bukan salah sesiapa. 🤍']] };
  P.jejak.agitate = [['Nak keluar sekejap pun serba salah, takut terlepas Rider.'], ['Akhirnya asyik menjenguk ke luar rumah.'], ['Kerja lain pun tergendala kerana menunggu.']];
  P.jejak.relatable = [['Kita semua pernah menunggu begitu. 😅'], ['Memang wajar rasa tertanya-tanya. 🤍']];
  P.rider.agitate = [['Setiap hari yang berlalu, masa lapang itu tidak kembali.'], ['Akhir bulan tiba, kita masih mengira baki yang sama.'], ['Bila terus bertangguh, peluang dekat rumah pun terlepas.']];
  P.rider.relatable = [['Ramai yang sedang berusaha untuk keluarga. Anda tidak keseorangan. 🤍'], ['Kita semua pernah berada di tahap itu. 🤍']];
  P.vendor.agitate = [['Pelanggan yang tak dapat memesan mungkin beli di tempat lain.'], ['Penat menyediakan, tetapi jualan tidak ke mana-mana.'], ['Bila pesanan terlepas, sayangnya bukan sedikit.']];
  P.vendor.relatable = [['Ramai peniaga kecil lalui perkara yang sama. 🤍'], ['Setiap kedai bermula dengan langkah kecil. 🤍']];
  P.dicari.agitate = [['Lama-lama pelanggan terbiasa membeli di tempat lain.'], ['Kalau kedai begini hilang, kita juga yang rindu.']];
  P.dicari.relatable = [['Kita semua ada kedai yang kita sayang. 🤍'], ['Ramai yang rasa begitu, cuma tak pernah beritahu pemiliknya. 🤍']];
  P.cabutan.agitate = [['Akhirnya tarikh tamat berlalu, baru teringat nak sertai.'], ['Bila keputusan keluar, kita cuma mampu berkata "kalaulah".']];
  P.cabutan.relatable = [['Kita semua pernah terlepas perkara begini. 😅'], ['Ramai yang rasa sama. 🤍']];
  P.menang.agitate = [['Akhirnya peluang yang betul pun dibiarkan berlalu.'], ['Bila sudah hilang percaya, yang jujur pun terkena tempiasnya.']];
  P.menang.relatable = [['Wajar berhati-hati, kita semua begitu. 🤍'], ['Kami pun mahu melihat bukti dahulu. 🤍']];
  /* Jenis khusus. Data dalam {kurungan} datang daripada rekod sebenar pemanggil. */
  P.bersama = {
    hook: [['Lapar, tapi semua malas keluar? 😅'], ['Siapa nak pesan sekali dari {nama}? 🙋'], ['Jom makan sama-sama hari ini? 🍽️']],
    masalah: [['Masing-masing pesan sendiri, caj hantar pun berganda.'], ['Seorang nak itu, seorang nak ini, susah nak kumpul pesanan.']],
    agitate: [['Lambat putuskan, waktu makan pun habis.'], ['Akhirnya ada yang tertinggal dan tak sempat makan.']],
    relatable: [['Kita semua pernah lalui. 😄'], ['Dalam mana-mana group pun begitu. 😄']],
    penyelesaian: [['👥 Pesan Bersama dari {nama} di MYRIDERKU: satu penghantaran, kongsi caj Rider.'], ['👥 Di MYRIDERKU, semua pilih sendiri dalam satu pesanan dari {nama}, dan caj Rider dikongsi.']],
    cta: [['👉 Pilih item anda di sini:'], ['👉 Tekan dan tambah pesanan anda:']] };
  P.geng = {
    hook: [['Rindu bersembang dan gelak sama-sama? 🤍'], ['Geng "{nama}" ada satu tempat untuk awak! 👥'], ['Bila kali terakhir kita bermain bersama? 😄']],
    masalah: [['Masing-masing makin sibuk, group pun makin sunyi.'], ['Nak berjumpa selalu, masa pula tak kena.']],
    agitate: [['Lama-lama kawan rapat pun terasa jauh.'], ['Tahu-tahu, dah berbulan tak bertegur.']],
    relatable: [['Kita semua rasa begitu. 🤍'], ['Bukan salah sesiapa, hidup memang sibuk. 🤍']],
    penyelesaian: [['Jom masuk geng "{nama}" di MYRIDERKU, kita naik Liga Mingguan bersama. 🏆'], ['Dalam geng "{nama}" di MYRIDERKU, kita bermain dan kumpul mata bersama. 🏆']],
    cta: [['👉 Masuk guna kod {kod2}:'], ['👉 Kod geng kita {kod2}. Tekan di sini:']] };
  P.cabar = {
    hook: [['⚔️ {s} mata dalam {g}. Ada berani?'], ['🔥 Rekod saya: {s} mata ({g}).'], ['🏆 Siapa boleh kalahkan {s} mata?'], ['⏱️ 30 saat, {s} mata. Giliran anda!']],
    masalah: [['Bosan menunggu makanan sampai?'], ['Rehat lima minit, tapi tak tahu nak buat apa?'], ['Group sembang makin sunyi?']],
    agitate: [['Masa rehat habis begitu saja, kawan pun tak sempat ditegur.'], ['Tahu-tahu masa rehat dah tamat, senyum pun belum.']],
    relatable: [['Kita semua begitu bila sibuk. 😄'], ['Saya pun sama, sebab itu saya cari awak. 😄']],
    penyelesaian: [['Main 30 saat di MYRIDERKU. Daftar hanya jika mahu simpan skor.'], ['Satu cabaran kecil di MYRIDERKU, terus nampak siapa juara.']],
    cta: [['👉 Terima cabaran saya:'], ['👉 Tekan dan terus main:'], ['👉 Cuba kalahkan saya:']] };
  P.syif = {
    hook: [['Saya sudah mula bekerja hari ini 🛵'], ['Nak tahu saya di mana semasa bekerja? 🤍'], ['Saya keluar menghantar pesanan dulu ya 🛵']],
    masalah: [['Semasa menunggang, saya tak dapat membalas mesej.'], ['Kadang-kadang saya lambat menjawab panggilan di jalan.']],
    agitate: [['Saya tak mahu keluarga risau menunggu jawapan.'], ['Bila lama senyap, orang di rumah pula yang susah hati.']],
    relatable: [['Wajar risau bila orang tersayang di jalan raya. 🤍'], ['Setiap keluarga Rider faham rasa ini. 🤍']],
    penyelesaian: [['🛡️ Pautan ini menunjukkan status saya, dan lokasi saya semasa syif sahaja.'], ['🛡️ Di MYRIDERKU, status syif saya boleh dilihat tanpa perlu menelefon.']],
    cta: [['👉 Lihat status saya di sini:'], ['👉 Tekan bila teringat saya:']] };
  P.berita = {
    hook: [['{teks}']],
    masalah: [['Bila sibuk, berita kedai berdekatan mudah terlepas.'], ['Kedai dekat rumah ada berita baharu, tapi jarang kita dengar.'], ['Balik kerja dah penat, berita sekitar rumah pun tak sempat dibaca.']],
    agitate: [['Bila baru tahu, mungkin sudah terlambat.'], ['Esok lusa baru teringat, peluangnya mungkin sudah berlalu.']],
    relatable: [['Kita semua pernah begitu. 😅'], ['Ramai jiran kita pun sama. 🤍']],
    penyelesaian: [['Di MYRIDERKU, berita kedai tempatan dikumpulkan di satu tempat.'], ['MYRIDERKU kumpulkan berita kedai sekitar supaya kita tak terlepas.'], ['Buka MYRIDERKU, dan lihat apa yang baharu di kedai sekitar kita.']],
    cta: [['👉 Lihat di sini:'], ['👉 Baca dan singgah ke kedainya:']] };
  P.ebaucar = {
    hook: [['🎁 {untuk}, ada seseorang sedang ingat kepada awak 🤍'], ['🎁 {untuk}, ada hadiah menunggu awak!'], ['🎁 Hai {untuk}, hari ini ada sedikit kejutan 🤍']],
    masalah: [['Masing-masing sibuk, kadang-kadang sayang pun tak sempat diucap.'], ['Nak beri hadiah, takut tak kena dengan selera.']],
    agitate: [['Hari berganti hari, niat baik pun tertangguh.'], ['Akhirnya hanya tersimpan dalam hati.']],
    relatable: [['Kita semua begitu. 🤍'], ['Ramai yang rasa sama. 🤍']],
    penyelesaian: [['Hari ini {dari} hadiahkan E-baucar {nilai} {di}. Pilih ikut selera sendiri, rider tempatan hantar.'], ['{dari} hadiahkan awak E-baucar {nilai} {di}. Awak pilih, rider tempatan hantar.']],
    cta: [['👉 Tuntut hadiah awak di sini:'], ['👉 Buka hadiah awak:']] };
  P.beramai = {
    hook: [['👥 Jom beli sama-sama, jimat sama-sama!'], ['Teringin {item}? 😋'], ['👥 Ada {baki} tempat lagi untuk harga beramai!']],
    masalah: [['Beli seorang memang tak dapat harga beramai.'], ['Teringin, tapi rasa harganya tinggi sikit.']],
    agitate: [['Kalau orang tak cukup, tawaran ini terlepas untuk semua.'], ['Bila tarikh tamat, harga beramai pun tiada lagi.']],
    relatable: [['Kita semua suka barang sedap, tapi bajet kena jaga juga. 😅'], ['Ramai yang rasa begitu, terutama hujung bulan. 🤍']],
    penyelesaian: [['Di {nama}, {item} turun dari {asal} ke {harga2} bila cukup {sasaran} orang. Tinggal {baki} orang lagi!'], ['{item} di {nama}: {asal} jadi {harga2} bila {sasaran} orang sertai. Perlu {baki} orang lagi.']],
    cta: [['👉 Sertai percuma (tiada bayaran jika tak cukup orang):'], ['👉 Jom cukupkan. Sertai percuma, tiada bayaran jika tak cukup orang:']] };
  P.beramaiok = {
    hook: [['🎉 Harga beramai dah dibuka!'], ['🎉 Kita berjaya! {item} kini {harga2}.'], ['Dah cukup orang! Siapa lagi nak {item}? 😋']],
    masalah: [['Selalu nampak tawaran bila dah tamat?'], ['Sibuk sampai tak perasan tawaran dekat rumah?']],
    agitate: [['Bila tersedar, harga dah kembali asal.'], ['Kalau tunggu esok, mungkin dah terlepas.']],
    relatable: [['Kita semua pernah terlepas, dan rasa rugi juga. 😅'], ['Ramai yang pernah rasa begitu. 🤍']],
    penyelesaian: [['{item} di {nama} cuma {harga2} (asal {asal}). Rider tempatan boleh hantar.'], ['Yang ini masih dibuka: {item} di {nama}, {harga2} (asal {asal}).']],
    cta: [['👉 Sertai dan pesan sebelum tamat:'], ['👉 Pesan sekarang sementara masih dibuka:']] };
  P.pencapaian = {
    hook: [['🎉 {nama} telah mencapai {n} pesanan di MYRIDERKU!'], ['🏆 {n} pesanan. Terima kasih kerana percaya kepada {nama}!'], ['Anda yang membawa kami ke {n} pesanan. 🤍']],
    masalah: [['Bukan mudah kedai kecil mahu dikenali.'], ['Ada hari yang sunyi, ada hari yang memenatkan.']],
    agitate: [['Tanpa pelanggan, kedai tempatan boleh hilang begitu saja.'], ['Kalau kami berhenti dulu, kami takkan sampai ke hari ini.']],
    relatable: [['Setiap peniaga kecil pernah melaluinya. 🤍'], ['Ramai yang sedang berusaha seperti kami. 🤍']],
    penyelesaian: [['Anda pesan di MYRIDERKU, kami sediakan, dan rider tempatan hantar.'], ['Setiap pesanan anda di MYRIDERKU membantu kedai kami dan rider kawasan kita.']],
    cta: [['👉 Jom pesan lagi:'], ['👉 Lihat menu kami:']] };
  var H = { masalah: 'masalah', penyelesaian: 'penyelesaian' };
  function hist(k) { try { return JSON.parse(localStorage.getItem('mrk-copy-' + k) || '[]'); } catch (_) { return []; } }
  function save(k, a) { try { localStorage.setItem('mrk-copy-' + k, JSON.stringify(a.slice(-10))); } catch (_) {} }
  function fill(t, c) {
    return t.replace(/\{diskaun\}/g, c.diskaun ? '(-' + c.diskaun + '%)' : '').replace(/\{masa\}/g, c.masa || 'hari ini').replace(/\{nama\}/g, c.nama || 'kedai ini').replace(/\{item\}/g, c.item || 'menu kegemaran').replace(/\{harga\}/g, c.harga ? ' (' + c.harga + ')' : '')
      .replace(/\{(\w+)\}/g, function (_, k) { return c[k] == null ? '' : String(c[k]); }).replace(/ {2,}/g, ' ').replace(/ ([.,])/g, '$1');
  }
  function pick(kind, part, s, c) {
    var pool = (P[kind] && P[kind][part]) || PU[part] || [], key = (P[kind] && P[kind][part] ? kind : '_') + '-' + part, h = hist(key);
    var ok = pool.map(function (x, i) { return { t: x[0], tag: x[1], i: i }; }).filter(function (x) { return (!x.tag || s.tags.indexOf(x.tag) >= 0) && (!/\{nama\}/.test(x.t) || c.nama || (kind !== 'app' && kind !== 'sumbang')); });
    if (ok.length <= 2 && part !== 'hook') h = [];   // kolam kecil dipilih rawak, supaya semua bahagian tidak bertukar serentak dan hanya menghasilkan 2 versi
    var fresh = ok.filter(function (x) { return h.indexOf(x.i) < 0; });
    if (!fresh.length) { var last = h[h.length - 1]; h = [last]; fresh = ok.filter(function (x) { return x.i !== last; }); if (!fresh.length) fresh = ok; }   // kitaran baharu, tetapi jangan ulang ayat terakhir
    var sit1 = fresh.filter(function (x) { return x.tag; }), src = sit1.length && Math.random() < 0.75 ? sit1 : fresh;   // utamakan ayat situasi
    var x = src[Math.floor(Math.random() * src.length)]; if (!x) return '';
    h.push(x.i); save(key, h); return fill(x.t, c);
  }
  function make(kind, ctx) {
    var c = ctx || {}, s = sit(); if (!P[kind]) kind = 'app';
    var parts = { hook: pick(kind, 'hook', s, c), masalah: pick(kind, 'masalah', s, c), agitate: pick(kind, 'agitate', s, c), relatable: pick(kind, 'relatable', s, c), penyelesaian: pick(kind, 'penyelesaian', s, c), cta: pick(kind, 'cta', s, c) };
    /* Hook → Problem → Agitate → Relatable → Solution → CTA */
    var text = [parts.hook, [parts.masalah, parts.agitate, parts.relatable].filter(Boolean).join(' '), [parts.penyelesaian, c.tambah].filter(Boolean).join('\n'), parts.cta].filter(Boolean).join('\n\n') + (c.kod ? ' (kod jemputan: ' + c.kod + ')' : '') + (c.url ? ' ' + c.url : '');
    return { text: text, parts: parts, sit: s, oneLine: (parts.hook + ' ' + parts.penyelesaian + ' ' + parts.cta).trim() };
  }
  /* Hero laman utama mengikut situasi (tiada sejarah: sentiasa sepadan dengan masa semasa, berubah setiap lawatan). */
  var HERO = [
    ['Lapar tengah hari?', 'Kedai tempatan hantar ke pintu.', 'tghari'], ['Minum petang tanpa keluar rumah.', 'Kuih & kopi dari kedai berdekatan.', 'petang'], ['Esok nak makan apa?', 'Tengok menu malam ini, pesan mulai 7 pagi.', 'malam'], ['Esok nak makan apa?', 'Tengok menu sekarang, pesan mulai 7 pagi.', 'lewat'],
    ['Sarapan belum sempat?', 'Pesan dari kedai pagi berhampiran.', 'pagi'], ['Jumaat yang ceria.', 'Belanja keluarga dari kedai tempatan.', 'jumaat'], ['Hujung minggu, rehat saja.', 'Biar rider tempatan yang hantar.', 'hujung'],
    ['Juadah berbuka, tanpa bersesak.', 'Pra-pesan dari bazar & kedai berdekatan.', 'berbuka'], ['Pesan dari kedai tempatan.', 'Dihantar rider tempatan.']];
  function hero() {
    var s = sit(), ok = HERO.filter(function (x) { return !x[2] || s.tags.indexOf(x[2]) >= 0; }), sp = ok.filter(function (x) { return x[2]; });
    var x = (sp.length ? sp : ok)[Math.floor(Math.random() * (sp.length || ok.length))], m = make('app', {});
    return { hl: x[0], em: x[1], lead: [m.parts.masalah, m.parts.agitate, m.parts.relatable, m.parts.penyelesaian].filter(Boolean).join(' '), sit: s };
  }

  /* 🧭 Kad pengenalan halaman (Hook → Problem → Agitate → Relatable → Solution → CTA). Tiada angka rekaan, tiada janji yang tidak benar. */
  var PX = {
    komuniti: [['Ada kedai sedap yang orang lain belum tahu? 👀'], ['Rasa nak kongsi kedai kegemaran?']], komuniti_m: [['Kedai tempatan yang bagus selalu tenggelam.'], ['Cerita baik tentang kedai jiran jarang sampai ke orang lain.']],
    komuniti_a: [['Lama-lama kedai itu tutup, baru kita menyesal.'], ['Akhirnya semua orang beli di tempat sama sahaja.']], komuniti_r: [['Kita semua ada kedai "rahsia" sendiri. 😄'], ['Semua orang suka cadangan dari jiran.']],
    komuniti_s: [['Kongsi gambar, ulasan dan kegiatan di Komuniti MYRIDERKU — jiran anda boleh terus pesan.'], ['Ikuti kedai kegemaran dan dapat berita menu baharu terus di sini.']],
    pasar: [['Ada barang terpakai yang tak digunakan lagi? 📦'], ['Cari barang murah berhampiran rumah?']], pasar_m: [['Barang lama memenuhi stor.'], ['Beli baru, harga makin mahal.']],
    pasar_a: [['Lama-lama rosak, langsung tak bernilai.'], ['Duit habis untuk barang yang jiran pun ada.']], pasar_r: [['Setiap rumah ada barang yang "nanti-nanti" nak jual. 😅'], ['Ramai juga cari barang yang sama.']],
    pasar_s: [['Iklankan di Pasar MYRIDERKU dan berhubung terus dengan pembeli berhampiran. Rider boleh bantu hantar.'], ['Lihat iklan berhampiran dan sembang terus dengan penjual dalam app.']],
    beramai: [['Lagi ramai, lagi jimat? 👥'], ['Ajak kawan pesan sekali?']], beramai_m: [['Beli seorang, harga biasa.'], ['Pesan berasingan, masing-masing bayar penghantaran.']],
    beramai_a: [['Duit yang boleh dijimat, terlepas begitu sahaja.'], ['Akhirnya bajet makan cepat habis.']], beramai_r: [['Di pejabat dan taman, memang selalu pesan beramai. 🙋'], ['Semua orang suka harga kumpulan.']],
    beramai_s: [['Sertai tawaran Beli Beramai — bila cukup peserta, harga kumpulan terpakai.'], ['Kongsi tawaran kepada rakan supaya kuota cepat penuh.']],
    borong: [['Nak beli banyak untuk kedai atau majlis? 📦'], ['Cari bekalan terus dari peniaga borong?']], borong_m: [['Harga runcit tak sesuai untuk kuantiti besar.'], ['Pembekal susah dihubungi.']],
    borong_a: [['Kos naik, untung makin nipis.'], ['Masa habis berulang-alik mencari stok.']], borong_r: [['Peniaga kecil semua pernah lalui. 💼'], ['Ramai usahawan rasa begitu.']],
    borong_s: [['Lihat peniaga borong di MYRIDERKU dan tempah terus dalam app.'], ['Pilih pembekal berhampiran, Rider boleh bantu hantar.']],
    servis: [['Aircond tak sejuk? Paip bocor? 🛠️'], ['Perlukan tukang dipercayai?']], servis_m: [['Susah cari tukang yang datang tepat masa.'], ['Tak tahu siapa yang boleh dipercayai.']],
    servis_a: [['Masalah kecil jadi besar bila dibiarkan.'], ['Lagi lama tunggu, lagi mahal kosnya.']], servis_r: [['Setiap rumah pernah hadapi. 🏠'], ['Kita semua pernah ditinggalkan tukang.']],
    servis_s: [['Tempah Servis Rumah daripada penyedia yang disemak Pasukan Pengesahan MYRIDERKU.'], ['Pilih servis, pilih slot masa, dan jejak tempahan dalam app.']],
    ebaucar: [['Nak beri hadiah yang pasti digunakan? 🎁'], ['Ada orang tersayang yang suka makan?']], ebaucar_m: [['Hadiah barang selalu tak kena dengan citarasa.'], ['Hantar hadiah jauh, susah dan lambat.']],
    ebaucar_a: [['Akhirnya hadiah disimpan, tak pernah digunakan.'], ['Niat baik, tapi tak sampai.']], ebaucar_r: [['Kita semua pernah pening pilih hadiah. 😅'], ['Semua orang suka makanan kegemaran.']],
    ebaucar_s: [['Beri E-baucar MYRIDERKU — penerima pilih sendiri apa yang mereka mahu.'], ['Hantar E-baucar melalui WhatsApp, penerima tebus dalam app.']],
    jana: [['Nak pendapatan tambahan? 📈'], ['Tak tahu langkah seterusnya untuk bermula?']], jana_m: [['Ramai berhenti separuh jalan kerana tak tahu caranya.'], ['Maklumat bersepah, tak tahu mula di mana.']],
    jana_a: [['Peluang berlalu, orang lain yang dapat.'], ['Masa terbuang mencuba tanpa panduan.']], jana_r: [['Setiap orang bermula dari langkah pertama. 🙋'], ['Kita semua perlukan panduan.']],
    jana_s: [['Ikut senarai langkah di bawah — setiap langkah ditanda siap daripada data akaun anda.'], ['Lihat langkah seterusnya dan tekan butangnya untuk terus bermula.']],
    langganan: [['Setiap pagi pesan benda sama? 🔁'], ['Penat ulang pesanan setiap hari?']], langganan_m: [['Kena ingat pesan setiap hari.'], ['Kadang-kadang terlupa, akhirnya tak sempat makan.']],
    langganan_a: [['Pagi yang kelam-kabut jadi lebih kelam-kabut.'], ['Perut lapar, kerja pun terganggu.']], langganan_r: [['Ramai yang makan sarapan sama setiap hari. ☕'], ['Rutin harian memang begitu.']],
    langganan_s: [['Langgan pesanan tetap — sistem cipta pra-pesanan ikut hari dan masa anda. Boleh langkau atau henti bila-bila masa.'], ['Urus langganan anda di sini: jeda, sambung atau langkau tarikh.']],
    vip: [['Selalu pesan di MYRIDERKU? 👑'], ['Pelanggan setia patut dihargai.']], vip_m: [['Pesan banyak kali, tapi rasa sama sahaja.'], ['Tak tahu apa ganjaran yang ada.']],
    vip_a: [['Ganjaran terlepas tanpa disedari.'], ['Kesetiaan tak terasa dihargai.']], vip_r: [['Semua orang suka dihargai. 😊'], ['Kita semua suka ganjaran kecil.']],
    vip_s: [['Lihat tahap dan ganjaran anda — dikira daripada pesanan selesai sebenar.'], ['Teruskan pesan dari kedai tempatan untuk naik tahap.']],
    rewards: [['Ada ganjaran menunggu anda? 🎁'], ['Dah semak mata ganjaran hari ini?']], rewards_m: [['Mata terkumpul tapi tak pernah ditebus.'], ['Tak tahu cara tebus ganjaran.']],
    rewards_a: [['Ganjaran yang sepatutnya milik anda, tak digunakan.'], ['Peluang berjimat terlepas.']], rewards_r: [['Ramai terlupa semak ganjaran. 😅'], ['Kita semua suka jimat.']],
    rewards_s: [['Semak ganjaran anda di sini dan tebus terus dalam app.'], ['Lihat ganjaran yang boleh ditebus sekarang.']],
    akademi: [['Nak jadi Rider yang selalu dapat tip? ⭐'], ['Nak kurangkan aduan pelanggan?']], akademi_m: [['Kesilapan kecil semasa ambil dan hantar.'], ['Tak pasti SOP yang betul.']],
    akademi_a: [['Satu aduan boleh jejaskan reputasi.'], ['Pelanggan tak pesan lagi.']], akademi_r: [['Rider baharu semua pernah keliru. 🛵'], ['Kita semua belajar dari pengalaman.']],
    akademi_s: [['Lengkapkan Akademi Rider — taklimat SOP dan soalan ringkas, disemak Pasukan Pengesahan.'], ['Baca taklimat, jawab soalan, dan dapatkan status lulus.']],
    cadangan: [['Ada idea untuk MYRIDERKU? 💡'], ['Ada yang boleh diperbaiki?']], cadangan_m: [['Masalah kecil selalu tak sampai kepada pasukan.'], ['Idea baik selalu disimpan sendiri.']],
    cadangan_a: [['Masalah sama berulang untuk semua orang.'], ['Peluang memperbaiki terlepas.']], cadangan_r: [['Pengguna paling tahu apa yang perlu. 🙋'], ['Kita semua ada pendapat.']],
    cadangan_s: [['Hantar cadangan di sini — pasukan MYRIDERKU membaca setiap cadangan.'], ['Tulis cadangan anda, ringkas pun tak apa.']],
    aktiviti: [['Pesanan anda di mana sekarang? 📋'], ['Nak pesan semula menu semalam?']], aktiviti_m: [['Susah cari rekod pesanan lama.'], ['Terlupa nama menu yang sedap itu.']],
    aktiviti_a: [['Akhirnya pesan benda lain, tak sesedap dulu.'], ['Masa habis mencari semula.']], aktiviti_r: [['Kita semua ada menu kegemaran. 😋'], ['Ramai yang pesan benda sama berulang kali.']],
    aktiviti_s: [['Semua pesanan anda tersusun di sini — jejak, lihat resit, atau pesan semula.'], ['Lihat aktiviti terkini dan tekan untuk butiran.']]
  };
  function esc0(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function card(kind, o) {
    o = o || {}; var x;
    if (PX[kind]) { var i = Math.floor(Math.random() * 2), q = function (a) { return a && a.length ? a[i % a.length][0] : ''; };   // satu cerita yang sama untuk semua bahagian
      x = { hook: q(PX[kind]), masalah: q(PX[kind + '_m']), agitate: q(PX[kind + '_a']), relatable: q(PX[kind + '_r']), penyelesaian: q(PX[kind + '_s']) }; }
    else x = make(kind, o.ctx || {}).parts;
    var href = o.href || '', cta = o.cta || 'Mula sekarang';
    return '<div class="mrk-hp" data-k="' + esc0(kind) + '"><button type="button" class="mrk-hp-x" aria-label="Tutup">✕</button><details><summary class="mrk-hp-h">' + esc0(x.hook) + '</summary>'
      + '<p>' + esc0([x.masalah, x.agitate, x.relatable].filter(Boolean).join(' ')) + ' <b>' + esc0(x.penyelesaian) + '</b></p>'
      + (href ? '<a class="mrk-hp-c" href="' + esc0(href) + '">👉 ' + esc0(cta) + '</a>' : '') + '</details></div>';
  }
  function mount() {
    var els = document.querySelectorAll('[data-hparsc]'); if (!els.length) return;
    if (!document.getElementById('mrkHpCss')) { var st = document.createElement('style'); st.id = 'mrkHpCss';
      st.textContent = '.mrk-hp{position:relative;max-width:720px;margin:12px auto;padding:11px 44px 11px 14px;border-radius:16px;background:linear-gradient(135deg,#FFF7F2,#FFF1E8);border:1px solid #FED7AA;color:#7C2D12;font:14px/1.5 Inter,system-ui,sans-serif;box-sizing:border-box}'
        + '.mrk-hp-h{display:block;list-style:none;cursor:pointer;font-size:14.5px;line-height:1.35;font-weight:800;color:#9A3412}.mrk-hp-h::-webkit-details-marker{display:none}.mrk-hp-h:after{content:" ›";font-weight:900}.mrk-hp details[open]>.mrk-hp-h{margin-bottom:5px}.mrk-hp details[open]>.mrk-hp-h:after{content:""}.mrk-hp p{margin:0}.mrk-hp p b{color:#9A3412}.mrk-hp-c{display:inline-block;margin-top:10px;padding:9px 14px;border-radius:999px;background:linear-gradient(135deg,#DC2626,#F97316);color:#fff!important;font-weight:800;text-decoration:none!important}'
        + '.mrk-hp-x{position:absolute;top:6px;right:8px;width:30px;height:30px;border:0;border-radius:50%;background:rgba(154,52,18,.08);color:#9A3412;font-weight:900;cursor:pointer}'
        + 'body.dark .mrk-hp,html.dark .mrk-hp{background:#2a1d17;border-color:#5b3a2a;color:#fde7d9}body.dark .mrk-hp-h,body.dark .mrk-hp p b{color:#fdba74}@media(max-width:760px){.mrk-hp{margin:12px}}';
      document.head.appendChild(st); }
    els.forEach(function (el) {
      var k = el.getAttribute('data-hparsc'), key = 'mrk-hp-tutup-' + k, t = 0;
      try { t = +localStorage.getItem(key) || 0; } catch (_) {}
      if (t && Date.now() - t < 3 * 864e5) { el.style.display = 'none'; return; }   // ditutup: sembunyi 3 hari, supaya paparan tidak berserabut
      el.innerHTML = card(k, { href: el.getAttribute('data-href') || '', cta: el.getAttribute('data-cta') || '' });
      el.querySelector('.mrk-hp-x').onclick = function () { try { localStorage.setItem(key, String(Date.now())); } catch (_) {} el.style.display = 'none'; };
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else setTimeout(mount, 0);
  g.MRKCopy = { make: make, hero: hero, sit: sit, kinds: Object.keys(P), card: card, mount: mount };
})(window);
