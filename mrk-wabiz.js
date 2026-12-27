/* 💼 Halaman Admin sahaja: tekan WhatsApp → WhatsApp Business (Android) terbuka dengan mesej siap ditulis; Admin semak dan tekan hantar.
   - Mesej ikut keadaan sebenar pengguna (data-wst) dan bergilir supaya tidak nampak seperti salinan. Tiada apa dihantar secara automatik.
   - Business tiada dalam telefon → pautan wa.me biasa dibuka. iPhone & komputer: laman tidak boleh memilih app, tetapi mesej tetap siap.
   Mesej baharu ditambah di MESEJ sahaja. Jangan minta IC, kata laluan atau OTP melalui WhatsApp. */
(function (g) {
  'use strict';
  var APP = 'https://myriderku.com/rider.html', KEDAI = 'https://myriderku.com/vendor.html', AKAUN = 'https://myriderku.com/akaun.html', BELI = 'https://myriderku.com/customer-shop.html', PASAR = 'https://myriderku.com/pasar.html', CABUT = 'https://myriderku.com/cabutan.html', SEMBANG = 'https://myriderku.com/komuniti.html', SERVIS = 'https://myriderku.com/servis.html#penyedia';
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
    /* Pasar */
    jSekat: ['Ada iklan anda di Pasar MYRIDERKU yang sedang disekat, jadi pembeli tidak dapat melihatnya. Kami faham ini mengecewakan, lebih-lebih lagi kalau anda tidak pasti sebabnya.\n\nBalas mesej ini, dan kami terangkan apa yang boleh dibaiki bersama.',
      'Kami menghubungi anda tentang iklan di Pasar yang sedang disekat. Kadang-kadang puncanya kecil sahaja, dan kami tidak mahu anda tertanya-tanya.\n\nBoleh balas mesej ini supaya kita semak bersama?'],
    jSemak: ['Ada iklan anda di Pasar MYRIDERKU yang sedang kami semak, jadi ia belum dipaparkan kepada pembeli buat masa ini. Menunggu begini memang tidak selesa, dan semakan ini tidak bermakna anda bersalah.\n\nKalau ada maklumat atau gambar yang boleh membantu, balas saja mesej ini.',
      'Iklan anda di Pasar sedang dalam semakan pasukan kami. Kami maklumkan supaya anda tidak risau mengapa ia tidak kelihatan.\n\nAda penjelasan yang mahu dikongsi? Balas mesej ini, kami baca.'],
    jAktif: ['Terima kasih kerana menjual di Pasar MYRIDERKU. Iklan yang gambarnya kabur atau maklumatnya tidak lengkap mudah dilepaskan pembeli. Ramai penjual tidak perasan perkara ini.\n\nSemak iklan anda di sini:\n' + PASAR + '\n\nNak kami bantu kemaskan? Balas saja mesej ini.',
      'Apa khabar jualan di Pasar? Kalau barang sudah terjual tetapi iklannya masih ada, anda mungkin terus menerima mesej. Perkara begini mudah terlupa.\n\nKemas kini di sini bila senang:\n' + PASAR + '\n\nAda yang menyusahkan? Beritahu kami.'],
    jTiada: ['Anda pernah mengiklankan barang di Pasar MYRIDERKU, dan sekarang tiada iklan yang aktif. Barang yang tidak digunakan di rumah kadang-kadang tersimpan bertahun-tahun, sedangkan ada orang yang memerlukannya. Kita semua ada barang begitu.\n\nBila mahu mengiklankan lagi, mula di sini:\n' + PASAR + '\n\nPerlukan bantuan? Balas saja.',
      'Sudah lama tidak nampak iklan anda di Pasar 🤍 Kalau ada yang menyukarkan sebelum ini, sayang kalau kami tidak tahu dan tidak dapat memperbaikinya.\n\nCeritakan kepada kami di sini. Pasar sentiasa boleh dibuka di:\n' + PASAR],
    bLapor: ['Terima kasih kerana membuat laporan di Pasar MYRIDERKU. Bukan mudah untuk bersuara, dan kalau didiamkan, orang lain mungkin mengalami perkara yang sama.\n\nAda butiran atau gambar yang mahu ditambah? Balas mesej ini, kami baca.',
      'Kami menghubungi anda berkenaan laporan yang anda buat di Pasar. Kami faham pengalaman begitu boleh merisaukan, dan kami mahu mendengar ceritanya daripada anda.\n\nBalas mesej ini bila ada masa ya.'],
    bAktif: ['Bagaimana pengalaman anda berurusan dengan penjual di Pasar MYRIDERKU? Kalau ada yang membuat anda kurang selesa, jangan pendam sendiri. Ramai yang teragak-agak untuk bertanya.\n\nBalas mesej ini, kami sedia membantu.',
      'Terima kasih kerana menggunakan Pasar MYRIDERKU. Membeli daripada orang yang belum dikenali memang boleh membuat kita ragu-ragu, dan itu perasaan yang wajar.\n\nAda soalan atau perkara yang meragukan? Tanya kami di sini dahulu.'],
    /* Cabutan */
    oDraf: ['Cabutan yang anda sediakan masih berstatus Draf, jadi ia belum boleh disemak atau dibuka kepada peserta. Sayang kalau niat baik itu terhenti di tengah jalan, dan borangnya memang ada beberapa bahagian.\n\nSambung di sini:\n' + CABUT + '\n\nTersekat di mana-mana? Balas mesej ini, kami bantu.',
      'Kami nampak cabutan anda belum selesai disediakan. Mungkin sibuk, atau ada bahagian yang mengelirukan. Itu biasa.\n\nLengkapkan bila ada masa:\n' + CABUT + '\n\nBeritahu kami kalau perlukan panduan.'],
    oSemak: ['Cabutan anda sudah kami terima dan sedang disemak. Kami tahu anda tidak sabar mahu membukanya, jadi kami maklumkan supaya anda tidak tertunggu-tunggu tanpa berita. Tidak perlu hantar semula.\n\nAda soalan? Balas saja di sini.',
      'Terima kasih kerana menganjurkan cabutan 🤍 Sekarang giliran kami menyemaknya. Kalau ada maklumat yang mahu dibetulkan sementara menunggu, balas mesej ini.'],
    oLulus: ['Cabutan anda sudah diluluskan, terima kasih kerana berkongsi rezeki. Menguruskan cabutan sambil berniaga atau bekerja memang memenatkan, dan ada perkara kecil yang mudah terlepas.\n\nSemak keadaannya di sini:\n' + CABUT + '\n\nPerlukan bantuan? Kami ada, balas saja.',
      'Apa khabar? Kami bertanya khabar tentang cabutan anda yang sudah diluluskan. Kalau peserta ada bertanya dan anda tidak pasti jawapannya, jangan risau seorang diri.\n\nBalas mesej ini, kami bantu jawab.'],
    oSelesai: ['Terima kasih kerana pernah menganjurkan cabutan bersama MYRIDERKU 🤍 Kami mahu tahu apa yang menyukarkan, supaya lain kali lebih mudah untuk anda dan orang lain.\n\nAda pengalaman yang mahu dikongsi? Balas mesej ini, kami dengar.',
      'Kami menghubungi anda berkenaan cabutan yang pernah anda anjurkan. Selalunya ada pertanyaan yang tinggal selepas semuanya berlalu, dan kita pun segan nak bertanya.\n\nTanya saja di sini, kami bantu.'],
    pTuntut: ['Tahniah! 🎉 Anda pemenang cabutan di MYRIDERKU, dan hadiahnya belum dituntut. Tempoh tuntutan ada hadnya, sayang kalau terlepas. Kalau anda ragu-ragu dengan mesej begini, itu wajar. Sahkan sendiri dalam app:\n' + CABUT + '\n\nTuntutan dibuat dalam app sahaja. Kami tidak meminta bayaran atau maklumat bank melalui WhatsApp. Ada soalan? Balas mesej ini.',
      'Ada berita gembira untuk anda 🎁 Anda menang dalam cabutan MYRIDERKU, tetapi belum menuntut hadiahnya. Tempohnya terhad, dan ramai yang terlepas pandang.\n\nLog masuk dan semak sendiri di sini:\n' + CABUT + '\n\nTiada bayaran diperlukan untuk menuntut, dan jangan hantar maklumat bank di sini ya. Tersekat? Kami bantu.'],
    pBayar: ['Tuntutan hadiah anda sudah kami terima, tahniah sekali lagi! Menunggu bayaran memang mendebarkan, jadi kami maklumkan ia sedang menunggu giliran untuk diproses. Tidak perlu hantar tuntutan semula.\n\nSemak statusnya di sini:\n' + CABUT + '\n\nAda soalan? Balas saja.',
      'Kami menghubungi anda tentang hadiah cabutan yang sudah dituntut. Bayarannya masih menunggu diproses, dan kami tidak mahu anda tertanya-tanya.\n\nStatus terkini ada di sini:\n' + CABUT + '\n\nKalau ada yang merisaukan, balas mesej ini.'],
    pIkut: ['Terima kasih kerana menyertai cabutan di MYRIDERKU. Kalau ada syarat yang kurang jelas, bertanyalah awal-awal supaya tidak terkilan kemudian. Ramai yang segan bertanya.\n\nSemak penyertaan anda di sini:\n' + CABUT + '\n\nKami sedia menjawab, balas saja mesej ini.',
      'Penyertaan cabutan anda ada dalam rekod kami, terima kasih 🤍 Kadang-kadang kita terlupa bila keputusan akan keluar. Tarikhnya boleh disemak di sini:\n' + CABUT + '\n\nAda yang tidak pasti? Tanya kami.'],
    /* Komuniti */
    kBan: ['Akaun anda sedang disekat daripada Komuniti MYRIDERKU buat masa ini. Kami faham ini boleh mengecilkan hati, dan mungkin ada penjelasan yang kami belum dengar.\n\nBoleh balas mesej ini supaya kita berbincang baik-baik?',
      'Kami menghubungi anda tentang sekatan di Komuniti. Kami mahu Komuniti selesa untuk semua, termasuk anda, jadi kami ingin mendengar daripada pihak anda.\n\nBalas mesej ini bila ada masa ya.'],
    kSembunyi: ['Ada siaran anda di Komuniti yang sedang disembunyikan, jadi ahli lain tidak dapat melihatnya. Kadang-kadang niat kita baik, tetapi ayat atau gambarnya disalah faham. Sesiapa pun boleh mengalaminya.\n\nBalas mesej ini, dan kami terangkan apa yang boleh diperbaiki.',
      'Kami menghubungi anda berkenaan siaran di Komuniti yang sedang disembunyikan. Kami tidak mahu anda tertanya-tanya ke mana ia hilang.\n\nAda penjelasan atau soalan? Balas saja mesej ini, kami dengar.'],
    kAktif: ['Terima kasih kerana berkongsi di Komuniti MYRIDERKU 🤍 Tanpa suara seperti anda, ramai yang hanya membaca dan segan untuk bermula.\n\nAda cadangan supaya Komuniti lebih selesa untuk semua? Balas mesej ini. Komuniti ada di sini:\n' + SEMBANG,
      'Kami menghargai siaran anda di Komuniti. Kalau pernah ada komen yang membuat anda kurang selesa, jangan pendam sendiri. Ramai yang memilih diam, dan kami pun tidak tahu.\n\nCeritakan kepada kami di sini, kami bantu.'],
    kAcara: ['Terima kasih kerana menyertai kegiatan Komuniti MYRIDERKU. Selepas acara, selalunya ada pendapat yang tersimpan sahaja, sedangkan ia boleh menjadikan kegiatan seterusnya lebih baik.\n\nBagaimana pengalaman anda? Balas mesej ini, kami mahu tahu.',
      'Meluangkan masa untuk kegiatan bersama bukan mudah, dan kami menghargainya 🤍 Ada perkara yang menyukarkan atau boleh ditambah baik?\n\nKongsikan di sini, atau di Komuniti:\n' + SEMBANG],
    kSepi: ['Sudah lama tidak dengar cerita anda di Komuniti MYRIDERKU 🤍 Segan mahu menulis? Ramai yang begitu, sedangkan soalan kecil kita mungkin membantu orang lain.\n\nSinggah bila senang:\n' + SEMBANG + '\n\nAda yang menyukarkan? Balas mesej ini.',
      'Kadang-kadang kita hanya mahu membaca dahulu, dan itu tidak mengapa. Cuma sayang kalau ada soalan yang tidak sempat ditanya.\n\nKomuniti sentiasa terbuka di sini:\n' + SEMBANG + '\n\nPerlukan bantuan? Kami ada.'],
    /* Servis Rumah & Sewa Kenduri: penyedia */
    sTunggu: ['Permohonan anda sebagai penyedia servis sudah kami terima dan sedang menunggu semakan. Kami tahu menunggu itu melambatkan rancangan anda, jadi kami maklumkan supaya tidak tertanya-tanya. Tidak perlu memohon semula.\n\nAda dokumen atau maklumat yang mahu ditambah? Balas mesej ini.',
      'Terima kasih kerana mahu menawarkan kemahiran anda di MYRIDERKU 🤍 Sekarang giliran kami menyemak permohonan itu.\n\nKalau ada soalan sementara menunggu, tanya saja di sini.'],
    sTolak: ['Permohonan anda sebagai penyedia servis belum dapat kami luluskan. Jangan berkecil hati, selalunya ada maklumat yang perlu dibetulkan sahaja, dan kemahiran anda tetap bernilai.\n\nBalas mesej ini, dan kami terangkan apa yang perlu dibaiki.',
      'Kami menghubungi anda tentang permohonan penyedia servis yang belum lulus. Sayang kalau berhenti di sini hanya kerana kurang jelas sebabnya.\n\nBoleh balas mesej ini supaya kami bantu satu persatu?'],
    sGantung: ['Status anda sebagai penyedia servis sedang digantung buat masa ini. Kami faham ia memberi kesan kepada kerja anda, jadi kami mahu mendengar daripada anda dahulu.\n\nBalas mesej ini supaya kita selesaikan bersama ya.',
      'Kami menghubungi anda berkenaan akaun penyedia servis yang sedang digantung. Kami mahu berlaku adil kepada anda dan pelanggan.\n\nCeritakan kepada kami di sini, dan kita cari jalan yang baik.'],
    sKosong: ['Tahniah, anda sudah menjadi Penyedia Servis yang disahkan! 🎉 Cuma belum ada servis yang dipaparkan, jadi pelanggan belum dapat menempah anda. Ramai yang sibuk bekerja sampai terlupa langkah ini.\n\nTambah servis di sini:\n' + SERVIS + '\n\nTidak biasa? Balas mesej ini, kami bantu.',
      'Ada orang mencari kemahiran seperti anda, tetapi senarai servis anda masih kosong. Sayang peluang itu berlalu begitu sahaja.\n\nTambah satu servis dahulu, sekejap saja:\n' + SERVIS + '\n\nTersekat di mana-mana? Kami temankan.'],
    sLulus: ['Terima kasih kerana berkhidmat melalui MYRIDERKU. Bila kerja banyak, maklumat servis mudah menjadi lapuk, dan pelanggan pun boleh tersalah faham.\n\nSemak servis anda di sini bila senang:\n' + SERVIS + '\n\nAda yang menyusahkan tentang tempahan atau app? Balas saja.',
      'Apa khabar kerja anda? Kami bertanya khabar, kerana ramai penyedia menyimpan masalah sendiri sehingga menjadi beban.\n\nAda tempahan atau bahagian app yang menyukarkan? Balas mesej ini, kami bantu.'],
    /* Servis Rumah & Sewa Kenduri: pelanggan yang menempah */
    tAktif: ['Kami menghubungi anda tentang tempahan di Servis MYRIDERKU yang masih berjalan. Menunggu orang datang ke rumah atau barang sewaan tiba memang boleh membuat kita risau.\n\nSemuanya baik setakat ini? Kalau ada yang tidak jelas, balas mesej ini dan kami bantu semak.',
      'Terima kasih kerana menempah melalui Servis MYRIDERKU 🤍 Kalau masa, alamat atau butiran tempahan perlu diperbetulkan, lebih mudah diberitahu awal.\n\nBalas mesej ini kalau ada apa-apa ya.'],
    tSelesai: ['Terima kasih kerana menggunakan Servis MYRIDERKU. Kadang-kadang kita hanya perasan sesuatu selepas kerja siap, kemudian segan mahu memberitahu.\n\nSemuanya memuaskan? Balas mesej ini, pujian atau teguran kami terima dengan hati terbuka.',
      'Bagaimana servis yang anda tempah baru-baru ini? Pendapat anda membantu kami menjaga keluarga lain yang akan menempah selepas ini.\n\nKalau ada yang belum selesai, beritahu kami di sini. Kami bantu.'],
    tBatal: ['Kami nampak tempahan anda di Servis MYRIDERKU sebelum ini tidak diteruskan. Mungkin rancangan berubah, atau ada perkara yang mengecewakan. Kalau begitu, kami mahu tahu.\n\nBalas mesej ini. Kalau servis itu masih diperlukan, kami bantu carikan jalannya.',
      'Tempahan servis yang tidak menjadi memang menyusahkan, apatah lagi kalau sudah merancang masa. Kami ingin faham apa yang berlaku.\n\nBoleh ceritakan di sini? Kami dengar, dan kami bantu mana yang boleh.'],
    umum: ['Kami ingin menghubungi anda tentang akaun MYRIDERKU anda. Boleh balas mesej ini bila anda senang?',
      'Ada sesuatu tentang akaun MYRIDERKU anda yang ingin kami bincangkan. Balas bila ada masa ya, tidak perlu tergesa-gesa.',
      'Kami menghubungi anda berkenaan akaun MYRIDERKU anda. Ada masa sekejap untuk berbual di sini?']
  };
  /* Keadaan daripada data sebenar yang sudah dipulangkan pelayan untuk profil itu */
  var TUNTUT = 30 * 864e5, ada = function (L, f) { return (L || []).some(f); };
  var KEADAAN = {
    penjual: function (x) { var s = x.stat || {}; return x.blocked ? 'cSekat' : s.sekat ? 'jSekat' : s.semak ? 'jSemak' : s.aktif ? 'jAktif' : 'jTiada'; },
    komuniti: function (x) { var s = x.stat || {}; return x.banned ? 'kBan' : ada(x.posts, function (p) { return p.hidden && !p.deleted; }) ? 'kSembunyi' : s.posts ? 'kAktif' : s.events ? 'kAcara' : 'kSepi'; },
    penyedia: function (x) { return x.status === 'menunggu' ? 'sTunggu' : x.status === 'tolak' ? 'sTolak' : x.status === 'gantung' ? 'sGantung' : x.status !== 'lulus' || !x.vendorOk ? 'umum' : ada(x.items, function (m) { return m.on; }) ? 'sLulus' : 'sKosong'; },
    penempah: function (x) { var n = +x.n || 0, s = +x.selesai || 0, b = +x.batal || 0; return x.disekat || (x.who || {}).disekat ? 'cSekat' : n - s - b > 0 ? 'tAktif' : s ? 'tSelesai' : b ? 'tBatal' : 'umum'; },
    pembeli: function (x) { var s = x.stat || {}; return (x.who || {}).blocked ? 'cSekat' : s.lapor ? 'bLapor' : s.sembang ? 'bAktif' : 'umum'; },
    penganjur: function (x) { var s = x.stat || {}; return x.disekat ? 'cSekat' : s.semak ? 'oSemak' : ada(x.list, function (c) { return c.status === 'draf'; }) ? 'oDraf' : s.lulus ? 'oLulus' : s.selesai ? 'oSelesai' : 'umum'; },
    peserta: function (x) { return (x.who || {}).disekat ? 'cSekat' : ada(x.menang, function (m) { return m.status === 'tuntut' && m.at && Date.now() - m.at < TUNTUT; }) ? 'pTuntut' : ada(x.menang, function (m) { return m.status === 'menunggu_bayar'; }) ? 'pBayar' : ada(x.ikut, function (c) { return c.status === 'lulus'; }) ? 'pIkut' : 'umum'; }
  };
  /* Atribut untuk pautan WhatsApp: MRKWaBiz.atr('penjual', data, nama) */
  function atr(jenis, x, nama) { return ' data-wst="' + KEADAAN[jenis](x || {}) + '" data-wnm="' + String(nama || '').trim().replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }) + '"'; }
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
  g.MRKWaBiz = { niat: niat, tulis: tulis, atr: atr, KEADAAN: KEADAAN, MESEJ: MESEJ, buka: function (x) { location.href = x; } };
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
