/* MYRIDERKU — 🏆 Enjin Kad Kebanggaan (satu enjin untuk SEMUA kad & poster; dijana dalam telefon, kos sifar).
   Atas = kebanggaan orang yang berkongsi (nama, foto, pencapaian SEBENAR). Bawah = Hook → Problem → Agitate → Relatable → Solution → CTA + QR berkod Affiliate.
   Peraturan: tiada janji pendapatan, tiada angka rekaan, tiada kadar komisen, tiada "paling hebat" yang tidak dapat dibuktikan.
   Rasa rugi datang daripada masa & peluang yang berlalu (benar), bukan ugutan. Dimuat bila perlu: MRKKadSedia().then(K => ...)
   API: MRKKad.lukis(o) → Promise<canvas> · .panel(x, kisah, url, cta) · .kisah(jenis) · .ayat(kisah, url, bangga) · .tunjuk(o) */
(function (window, document) {
  'use strict';
  if (window.MRKKad) return;
  var TEMA = { merah: ['#E0202F', '#7A0A18', '#0D0204'], hijau: ['#12A150', '#065F3A', '#02120B'], ungu: ['#8B3DF0', '#3F1580', '#0A0318'], biru: ['#2F6BFF', '#12307F', '#030817'], jingga: ['#FF7A1A', '#8F2C06', '#140502'] };
  /* h = Hook · a = Problem + Agitate + Relatable (ringkas, atas kad) · s = Solution · b = CTA kad · t = [Problem+Agitate+Relatable, Solution] untuk WhatsApp · c = CTA */
  var KISAH = {
    rider: [
      { h: 'Setahun lagi, anda masih menunggu?', a: 'Masa yang berlalu tidak boleh dibeli semula. Ramai yang bertangguh, dan peluang pergi tanpa bunyi.', s: 'Langkah pertama hanya satu pendaftaran.', t: ['Kita semua pernah bertangguh. Yang paling rugi bukan cuba lalu gagal, tetapi menoleh ke belakang dan sedar kita tak pernah mula. Masa itu tidak boleh dibeli semula.', 'Di MYRIDERKU, masa bertugas pilih sendiri, dan Akademi Rider ajar dari langkah pertama.'], c: 'Jangan biar hari ini berlalu lagi. Daftar percuma:' },
      { h: 'Berapa banyak peluang sudah terlepas?', a: 'Motosikal ada, masa lapang pun ada, tetapi hari berlalu begitu sahaja. Ramai yang rasa begini.', s: 'Di sini, masa bertugas anda pilih sendiri.', t: ['Motosikal ada, masa lapang ada. Hari ini terlepas, esok terlepas, sedar-sedar setahun dah berlalu. Ramai yang rasa begini, anda tak keseorangan.', 'Bertugas ikut masa sendiri, bersama platform tempatan kita MYRIDERKU.'], c: 'Mula sebelum satu hari lagi hilang. Daftar percuma:' },
      { h: 'Saya sudah mula. Anda bila lagi?', a: 'Setiap hari menunggu ialah satu hari yang tidak akan kembali. Rasa takut mencuba itu biasa.', s: 'Akademi Rider ajar dari langkah pertama.', t: ['Rasa takut mencuba itu biasa, kita semua pernah lalui. Tapi setiap hari menunggu ialah satu hari yang tidak akan kembali.', 'Tak perlu pengalaman. Akademi Rider MYRIDERKU ajar dari awal, dan masa bertugas pilih sendiri.'], c: 'Kad seterusnya boleh jadi nama anda. Daftar percuma:' },
      { h: 'Penat tunggu masa yang sesuai?', a: 'Masa itu jarang datang sendiri. Hari bertukar bulan, kita masih di tempat sama. Ramai lalui perkara ini.', s: 'Mula kecil dahulu, ikut masa anda.', t: ['Kita selalu tunggu masa yang sesuai, tapi ia jarang datang sendiri. Hari bertukar bulan, dan kita masih di tempat yang sama. Ramai yang lalui perkara ini.', 'Di MYRIDERKU, mula kecil dahulu: bertugas bila sedia, rehat bila perlu.'], c: 'Hari ini pun boleh jadi permulaan. Daftar percuma:' },
      { h: 'Keluarga menunggu, anda di mana?', a: 'Kerja jauh, masa bersama anak habis di jalan. Mereka membesar sekali sahaja. Kita semua rasa sayunya.', s: 'Bertugas di kawasan sendiri, dekat rumah.', t: ['Kerja jauh, balik lewat, anak pun dah tidur. Mereka membesar sekali sahaja, dan masa itu tak boleh diulang. Ramai ibu bapa rasa sayunya.', 'Sebagai Rider MYRIDERKU, bertugas di kawasan sendiri dan pilih masa yang sesuai dengan keluarga.'], c: 'Jangan terlepas lagi masa bersama mereka. Daftar percuma:' }
    ],
    kedai: [
      { h: 'Berapa pelanggan terlepas hari ini?', a: 'Mereka mahu beli, tetapi tidak sempat datang. Lalu mereka beli di tempat lain. Ramai peniaga rasa begini.', s: 'Biar kedai anda yang sampai ke rumah mereka.', t: ['Ada yang teringin, tapi hujan, sibuk atau tiada kenderaan. Akhirnya mereka beli di tempat lain, dan kita tak pernah tahu pun. Bukan salah sesiapa, ramai peniaga kecil lalui perkara yang sama.', 'Di MYRIDERKU, pelanggan pesan dari rumah dan rider tempatan hantar.'], c: 'Jangan biar esok terlepas lagi. Daftar kedai percuma:' },
      { h: 'Orang mencari di telefon. Kedai anda ada?', a: 'Kalau kedai kita tiada di situ, kita seperti tidak wujud, walaupun masakan sedap. Ramai peniaga rasa begini.', s: 'Buka kedai online percuma di MYRIDERKU.', t: ['Kita masak sedap, layan elok, tapi orang kini mencari di telefon. Bila kedai kita tiada di situ, seolah-olah kita tak wujud. Penat berusaha, tapi tak ramai yang tahu. Ramai peniaga kecil rasa begini, dan ia bukan salah anda.', 'MYRIDERKU beri kedai anda tempat di telefon jiran-jiran sendiri, dan rider tempatan bantu hantar.'], c: 'Biar mereka jumpa anda. Daftar kedai percuma:' },
      { h: 'Sampai bila nak tunggu orang singgah?', a: 'Hari hujan, jalan sunyi, barang sudah siap. Yang tidak terjual hari ini tidak kembali. Kita semua pernah lalui.', s: 'Pelanggan pesan, rider tempatan hantar.', t: ['Hari hujan, jalan sunyi, sedangkan barang dah siap dari pagi. Jualan yang terlepas hari ini tidak kembali esok. Semua peniaga pernah lalui hari begini.', 'Dengan MYRIDERKU, kedai anda boleh sampai ke rumah pelanggan walaupun mereka tak keluar.'], c: 'Mula hari ini. Daftar kedai percuma:' },
      { h: 'Pelanggan rindu, tapi tak sempat datang?', a: 'Lama-lama mereka terbiasa beli di tempat lain. Bukan mereka lupa, cuma sibuk. Ramai kedai lalui begini.', s: 'Biar pesanan mereka sampai ke rumah.', t: ['Pelanggan lama masih rindu masakan kita, tapi mereka sibuk. Lama-lama mereka terbiasa beli di tempat lain. Bukan sengaja, dan ramai kedai lalui perkara ini.', 'Dengan MYRIDERKU, mereka boleh pesan dari rumah dan rider tempatan hantar.'], c: 'Sambut mereka kembali. Daftar kedai percuma:' },
      { h: 'Usaha bertahun, siapa yang tahu?', a: 'Resipi terbaik pun tidak berguna kalau tiada siapa jumpa. Sayang usaha itu. Anda tidak keseorangan.', s: 'Tunjukkan kedai anda kepada kawasan sendiri.', t: ['Bertahun kita berusaha, tapi ramai jiran pun tak tahu kedai kita wujud. Sayangnya usaha itu. Anda tak keseorangan, ramai peniaga kecil begitu.', 'MYRIDERKU bantu kedai anda dijumpai di telefon pelanggan sekitar.'], c: 'Usaha anda layak dikenali. Daftar kedai percuma:' }
    ],
    pelanggan: [
      { h: 'Kalau kedai kita tutup, siapa rugi?', a: 'Kedai kecil hilang satu demi satu kerana kita terlupa singgah. Kita semua sibuk, bukan sengaja.', s: 'Satu pesanan anda bantu mereka terus bertahan.', b: 'LIHAT KEDAI KITA', t: ['Kedai yang kita membesar dengannya boleh hilang satu demi satu, hanya kerana kita terlalu sibuk untuk singgah. Bila dah tutup, barulah terasa rindu. Bukan sengaja, kita semua begitu.', 'Di MYRIDERKU, pesan dari kedai tempatan dan rider tempatan hantar ke rumah.'], c: 'Sokong sebelum terlambat. Lihat kedai berdekatan:' },
      { h: 'Berapa jam hilang untuk beratur?', a: 'Parking, beratur, sesak. Masa itu sepatutnya untuk keluarga, dan ia tidak akan kembali. Kita semua pernah lalui.', s: 'Pesan dari rumah, rider tempatan hantar.', b: 'LIHAT KEDAI KITA', t: ['Cari parking, beratur, tersangkut dalam jalan sesak. Masa yang hilang itu sepatutnya untuk anak-anak dan mak ayah, dan ia tidak akan kembali. Kita semua pernah lalui.', 'Dengan MYRIDERKU, pesan dari kedai berdekatan dan jejak rider sampai ke pintu.'], c: 'Ambil semula masa anda. Cuba di sini:' },
      { h: 'Yang sedap dekat rumah, tapi tak tahu?', a: 'Bertahun duduk di sini, rupanya banyak yang kita terlepas. Ramai jiran pun rasa begitu.', s: 'Cari kedai sekitar anda dalam satu app.', b: 'LIHAT KEDAI KITA', t: ['Bertahun kita duduk di kawasan ini, rupanya ada masakan sedap beberapa jalan sahaja dari rumah, dan kita tak pernah tahu. Ramai antara kita rasa begitu.', 'MYRIDERKU kumpulkan kedai sekitar anda dalam satu app, dan rider tempatan hantar.'], c: 'Jangan terlepas lagi. Tengok kedai dekat anda:' },
      { h: 'Bila kali terakhir belanja mak ayah?', a: 'Kita selalu kata nanti. Tapi masa dengan mereka tidak menunggu. Ramai anak rasa begini.', s: 'Pesan dari kedai tempatan, terus ke rumah mereka.', b: 'LIHAT KEDAI KITA', t: ['Kita selalu kata "nanti", tapi masa dengan mak ayah tidak menunggu. Yang jauh di perantauan lebih terasa. Ramai anak rasa begini.', 'Dengan MYRIDERKU, boleh pesan dari kedai tempatan dan rider hantar ke rumah mereka.'], c: 'Buat mereka senyum hari ini:' },
      { h: 'Hujan, penat, dapur belum berasap?', a: 'Paksa diri keluar, balik basah dan lewat. Badan kita cuma satu. Kita semua pernah lalui hari begitu.', s: 'Biar rider tempatan yang datang.', b: 'LIHAT KEDAI KITA', t: ['Hujan, badan penat, dapur belum berasap. Paksa juga keluar, balik basah dan lewat. Kita semua pernah lalui hari begitu.', 'Di MYRIDERKU, pilih kedai, pesan, dan rider tempatan hantar ke pintu.'], c: 'Rehatlah, biar kami bantu. Lihat kedai berdekatan:' }
    ],
    affiliate: [
      { h: 'Selalu cadangkan kedai sedap kepada kawan?', a: 'Kita kongsi dalam chat, kemudian tenggelam begitu sahaja. Ramai yang suka berkongsi rasa begini.', s: 'Kongsi dengan pautan anda sendiri di MYRIDERKU Affiliate.', t: ['Ada kedai yang kita sayang, tapi tak ramai yang tahu. Kita cerita dalam chat, esok lusa tenggelam. Ramai antara kita begitu.', 'MYRIDERKU Affiliate sediakan pautan, poster dan ayat siap. Ganjaran ikut pesanan yang layak dan syarat.'], c: 'Ambil pautan anda di sini:' },
      { h: 'Nak bantu kedai jiran, tapi segan?', a: 'Bila ditangguh, kedai yang bagus terus sunyi. Kita semua pernah segan untuk mula.', s: 'Poster dan ayat sudah siap. Anda kongsi sahaja.', t: ['Niat nak bantu memang ada, tapi segan dan tak tahu nak tulis apa. Lama-lama tertangguh. Kita semua pernah begitu.', 'Di MYRIDERKU Affiliate, poster dan ayat sudah disediakan. Ganjaran ikut pesanan yang layak dan syarat.'], c: 'Jom berkongsi bersama kami:' },
      { h: 'Kawan selalu tanya anda, nak beli di mana?', a: 'Kedai yang anda cadangkan pun tidak tahu datangnya daripada anda. Ramai yang begini.', s: 'Satu pautan MYRIDERKU atas nama anda.', t: ['Kawan percaya cadangan kita. Tapi kedai pun tak pernah tahu siapa yang membantu. Ramai yang mengalaminya.', 'Dengan MYRIDERKU Affiliate, perkongsian anda ada pautan sendiri. Ganjaran ikut pesanan yang layak dan syarat.'], c: 'Sertai MYRIDERKU Affiliate:' }
    ],
    kedaiini: [
      { h: 'Teringin, tapi tak sempat singgah?', a: 'Kerja lewat, hujan, anak menunggu. Akhirnya teringin tinggal teringin. Kita semua pernah lalui.', s: 'Pesan di sini, rider tempatan hantar.', b: 'PESAN SEKARANG', t: ['Kerja lewat, hujan, anak menunggu di rumah. Akhirnya teringin tinggal teringin, dan kedai pun dah tutup. Kita semua pernah lalui.', 'Sekarang boleh pesan melalui MYRIDERKU, dan rider tempatan hantar ke rumah.'], c: 'Jangan pendam lagi. Lihat menu:' },
      { h: 'Kedai dekat, bila kali terakhir singgah?', a: 'Asyik kata esok, esok, akhirnya terlepas juga. Bukan salah anda, semua orang sibuk.', s: 'Pesan dari rumah, siap dihantar.', b: 'PESAN SEKARANG', t: ['Kedai bukan jauh pun, tapi asyik "esok lah". Sedar-sedar dah berbulan tak sempat singgah. Bukan salah anda, semua orang sibuk.', 'Pesan dari rumah melalui MYRIDERKU. Kedai siapkan, rider tempatan hantar.'], c: 'Hari ini giliran anda. Lihat menu:' },
      { h: 'Siapa nak belanja keluarga hari ini?', a: 'Masing-masing sibuk, makan pun asing-asing. Masa bersama makin kurang. Semua keluarga begitu.', s: 'Satu pesanan, semua duduk semeja.', b: 'PESAN SEKARANG', t: ['Masing-masing sibuk, makan pun asing-asing. Masa duduk semeja makin kurang, dan ia tak boleh diulang. Semua keluarga begitu.', 'Pesan dari kedai kami di MYRIDERKU, dan rider tempatan hantar ke rumah.'], c: 'Kumpulkan semua hari ini. Lihat menu:' }
    ],
    dicari: [
      { h: 'Nak pesan, tapi kedai ini belum ada?', a: 'Kalau tiada siapa bersuara, kedai tidak tahu kita menunggu. Ramai jiran pun mahukan perkara yang sama.', s: 'Satu sokongan anda beritahu mereka.', b: 'SOKONG PERCUMA', t: ['Kita teringin, jiran pun teringin, tapi semua diam. Kalau tiada siapa bersuara, kedai itu tak akan tahu ada orang menunggu, dan kita terus terlepas.', 'Satu tekan sokongan di MYRIDERKU memberitahu mereka bahawa kita mahu.'], c: 'Sokong sekarang, percuma:' },
      { h: 'Kedai kegemaran, tapi jauh nak pergi?', a: 'Setiap kali teringin, akhirnya batal. Lama-lama kita pun lupa. Ramai yang rasa begini.', s: 'Jom sama-sama jemput kedai ini masuk.', b: 'SOKONG PERCUMA', t: ['Setiap kali teringin, akhirnya batal sebab jauh atau tak sempat. Kedai pun terlepas pelanggan. Ramai antara kita rasa begini.', 'Jom sama-sama jemput kedai ini masuk MYRIDERKU, supaya rider tempatan boleh hantar.'], c: 'Setiap sokongan bermakna. Sokong percuma:' },
      { h: 'Kalau kita diam, siapa akan minta?', a: 'Semua tunggu orang lain mula, akhirnya tiada apa berubah. Biasa lah, kita semua begitu.', s: 'Jadi yang pertama bersuara.', b: 'SOKONG PERCUMA', t: ['Semua tunggu orang lain mula, akhirnya tiada apa yang berubah dan kita terus terlepas. Biasa lah, kita semua begitu.', 'Satu sokongan di MYRIDERKU sudah cukup untuk memulakan.'], c: 'Jadi suara kawasan kita. Sokong percuma:' }
    ],
    main: [
      { h: 'Berani cuba, atau tengok sahaja?', a: 'Kumpulan sunyi, hari terasa panjang. Kawan makin jarang bersembang. Kita semua pernah rasa begitu.', s: '30 saat bermain, terus ada cerita bersama.', b: 'SAHUT CABARAN', t: ['Group makin sunyi, kawan makin jarang bersembang. Hari-hari berlalu tanpa gelak sama-sama. Kita semua pernah rasa begitu.', 'Main 30 saat di MYRIDERKU, tak perlu daftar dahulu.'], c: 'Sahut cabaran ini sekarang:' },
      { h: 'Kalau tak cuba, sampai bila pun tak tahu', a: 'Ramai kata "nanti", lalu terlupa. Yang seronok pun terlepas. Biasa lah, kita semua begitu.', s: 'Satu tekan, terus main bersama kawan.', b: 'SAHUT CABARAN', t: ['Ramai kata "nanti lah", lalu terlupa dan yang seronok pun terlepas. Biasa lah, kita semua begitu.', 'Satu tekan sahaja, terus main 30 saat di MYRIDERKU.'], c: 'Giliran anda:' },
      { h: 'Bila kali terakhir gelak dengan kawan?', a: 'Semua makin sibuk, sembang pun tinggal "ok" sahaja. Rindu, kan. Kita semua begitu.', s: 'Satu cabaran kecil, terus riuh semula.', b: 'SAHUT CABARAN', t: ['Semua makin sibuk, sembang pun tinggal "ok" sahaja. Lama-lama kawan pun terasa jauh. Kita semua begitu.', 'Main 30 saat di MYRIDERKU, dan group pun riuh semula.'], c: 'Jom gelak sama-sama:' }
    ],
    cabutan: [
      { h: 'Ragu-ragu, atau terlepas peluang?', a: 'Ramai tidak percaya cabutan kerana jarang nampak bukti. Rasa ragu itu wajar, kita semua begitu.', s: 'Di sini, keputusan boleh disemak sesiapa.', b: 'SEMAK & SERTAI', t: ['Ramai tak percaya cabutan sebab jarang nampak bukti pemenang. Rasa ragu itu wajar, kita semua begitu.', 'Di MYRIDERKU, keputusan dan status bayaran boleh disemak sesiapa.'], c: 'Semak sendiri di sini:' },
      { h: 'Asyik tengok orang lain menang?', a: 'Ramai tidak sertai kerana sangka tiada harapan, atau takut ditipu. Perasaan itu biasa.', s: 'Semak bukti dahulu, kemudian sertai.', b: 'SEMAK & SERTAI', t: ['Ramai tak sertai sebab sangka tiada harapan, atau takut ditipu. Perasaan itu biasa, dan memang patut berhati-hati.', 'Di MYRIDERKU, semak dahulu keputusan dan status bayaran, kemudian buat pilihan sendiri.'], c: 'Lihat buktinya di sini:' }
    ]
  };
  KISAH.komuniti = KISAH.pelanggan;
  /* Warna & corak bertukar setiap kali; pilihan pertama ikut peranan supaya kekal dikenali */
  var PALET = { merah: ['merah', 'jingga', 'ungu', 'biru'], hijau: ['hijau', 'biru', 'jingga', 'merah'], ungu: ['ungu', 'biru', 'merah', 'hijau'], biru: ['biru', 'ungu', 'jingga', 'merah'], jingga: ['jingga', 'merah', 'hijau', 'ungu'] };
  var UCAP = ['Anda patut berbangga hari ini. 🏆', 'Lihat sejauh mana anda sudah pergi. 🌟', 'Ini bukan kebetulan, ini usaha anda. 🏆', 'Orang yang sayang anda patut tahu tentang ini. 🤍'];
  /* Dek kad: sesuatu pilihan tidak berulang selagi semua yang lain belum keluar (diingat dalam telefon) */
  function pilih(kunci, L) {
    var k = 'mrk_dk_' + kunci, D = [], akhir = -1; try { var o = JSON.parse(localStorage.getItem(k) || '{}'); D = (o.d || []).filter(function (n) { return n >= 0 && n < L.length; }); akhir = o.a; } catch (e) {}
    if (!D.length) { for (var i = 0; i < L.length; i++) D.push(i); for (i = D.length - 1; i > 0; i--) { var r = Math.floor(Math.random() * (i + 1)), t = D[i]; D[i] = D[r]; D[r] = t; } if (D.length > 1 && D[D.length - 1] === akhir) D.unshift(D.pop()); }
    var n = D.pop(); try { localStorage.setItem(k, JSON.stringify({ d: D, a: n })); } catch (e) {}
    return L[n];
  }
  function kisah(jenis) { return pilih('kad-' + (KISAH[jenis] ? jenis : 'pelanggan'), KISAH[jenis] || KISAH.pelanggan); }
  function ayat(k, url, bangga) { return (bangga ? bangga + '\n\n' : '') + '*' + k.h + '* 🤍\n\n' + k.t.join('\n\n') + '\n\n👉 *' + k.c + '*' + (url ? '\n' + (window.MRKRef ? MRKRef.t(url) : url) : ''); }

  var F = 'Inter,system-ui,sans-serif';
  function muatPx(x, s, w, px, maks) { do { x.font = w + ' ' + px + 'px ' + F; } while (x.measureText(s).width > maks && (px -= 2) > 18); return px; }
  function kotak(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function baris(x, s, a, b, maks, lh) { var L = ['']; String(s).split(' ').forEach(function (q) { var t = (L[L.length - 1] + ' ' + q).trim(); if (x.measureText(t).width > maks) L.push(q); else L[L.length - 1] = t; }); L.forEach(function (l, n) { x.fillText(l, a, b + n * lh); }); return b + L.length * lh; }
  /* 🎭 Nama samaran: kad kongsi TIDAK memaparkan nama akaun atau gambar muka melainkan pengguna memilihnya.
     Disimpan dalam telefon sahaja; nama sebenar dalam akaun, pesanan dan pengesahan tidak berubah. */
  var SAMAR = {
    rider: ['Helang Jalanan', 'Wira Dua Roda', 'Helmet Merah', 'Penunggang Senja', 'Pejuang Subuh', 'Rakan Jalan', 'Bintang Kampung', 'Angin Petang', 'Harimau Tenang', 'Sahabat Hujan'],
    kedai: ['Tangan Emas', 'Dapur Kampung', 'Peniaga Gigih', 'Wira Warung', 'Bintang Pasar', 'Periuk Ajaib'],
    pelanggan: ['Penyokong Tempatan', 'Kaki Makan', 'Jiran Baik Hati', 'Pemburu Kuih', 'Geng Lapar', 'Sahabat Warung', 'Hati Kampung', 'Peminat Sambal', 'Bintang Kejiranan', 'Kawan Semua']
  };
  function baca(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function cadangNama(jenis) { return pilih('samar-' + (SAMAR[jenis] ? jenis : 'pelanggan'), SAMAR[jenis] || SAMAR.pelanggan); }
  var sementara = '';
  function namaKad(jenis) { var n = baca('mrk_nama_kad') || sementara; if (!n) { n = sementara = cadangNama(jenis); try { localStorage.setItem('mrk_nama_kad', n); } catch (e) {} } return n; }
  /* Pulangkan ayat ralat, atau '' jika nama boleh digunakan */
  function semakNama(n, sebenar) {
    n = String(n || '').trim(); var kecil = n.toLowerCase(), rapat = kecil.replace(/[^a-z0-9]/g, '');
    if (n.length < 2 || n.length > 20) return 'Pilih nama antara 2 hingga 20 huruf ya 🤍';
    if (!/^[\p{L}\p{M}\p{N} .'’&-]+$/u.test(n) || !/\p{L}/u.test(n)) return 'Guna huruf, nombor dan ruang sahaja ya 🤍';
    if ((n.match(/\p{N}/gu) || []).length > 4) return 'Jangan letak nombor telefon atau IC, demi keselamatan anda 🤍';
    if (/myriderku|admin|official|polis|police|kerajaan/.test(rapat) || /\.(com|my|net|app|org)\b/.test(kecil)) return 'Nama itu boleh mengelirukan orang. Cuba nama lain ya 🤍';
    if (/\b(babi|anjing|bodoh|bangang|sial|celaka|haram|puki\w*|pukimak|lancau|kote|pantat|fuck\w*|shit|bitch)\b/.test(kecil)) return 'Jom pilih nama yang membuat semua orang tersenyum 🤍';
    var B = /^(bin|binti|bt|bte|a\/l|a\/p|al|ap|muhammad|mohammad|mohamad|mohd|muhamad|md|nur|nor|siti|abdul|abd)$/, P = function (t) { return String(t || '').toLowerCase().split(/[^\p{L}\p{M}\/]+/u).filter(function (q) { return q.length > 1; }); };
    if ([].concat(SAMAR.rider, SAMAR.kedai, SAMAR.pelanggan).some(function (q) { return q.toLowerCase() === kecil; })) return '';
    var ada = P(sebenar), sama = P(n).filter(function (q) { return ada.indexOf(q) >= 0; });
    if (sama.length > 1) return 'Ini nampak seperti nama sebenar anda. Demi privasi, pilih nama samaran ya 🤍';
    return '';
  }
  function gambar(src) { return new Promise(function (ok) { if (!src) return ok(null); var i = new Image(), t = setTimeout(function () { ok(null); }, 6000); if (/^https?:/.test(src)) i.crossOrigin = 'anonymous'; i.onload = function () { clearTimeout(t); ok(i); }; i.onerror = function () { clearTimeout(t); ok(null); }; i.src = src; }); }
  function muatQR() { return window.qrcode ? Promise.resolve() : new Promise(function (ok) { var s = document.createElement('script'); s.src = '/qrcode.js'; s.onload = s.onerror = function () { ok(); }; document.head.appendChild(s); }); }

  function panel(x, k, url, cta) {
      x.fillStyle = '#FFF8EA'; kotak(x, 62, 892, 956, 406, 30); x.fill();
      var R = window.MRKRef ? MRKRef.t(url) : url, qr = null; try { qr = window.qrcode && qrcode(0, 'M'); if (qr) { qr.addData(R); qr.make(); } } catch (e) { qr = null; }
      var lebar = qr ? 610 : 890; x.textAlign = 'left'; x.fillStyle = '#B30D20'; muatPx(x, k.h, '900', 46, lebar * 1.72); var y = baris(x, k.h, 94, 948, lebar, 52);
      x.fillStyle = '#3B2A22'; x.font = '600 29px ' + F; y = baris(x, k.a, 94, y - 2, lebar, 36);
      x.fillStyle = '#0B7A3B'; muatPx(x, k.s, '800', 29, lebar); x.fillText(k.s, 94, y + 10);
      if (qr) { var m = qr.getModuleCount(), px = Math.floor(276 / (m + 8)), sz = px * m, kt = px * (m + 8), ox = 994 - kt + 4 * px, oy = 918 + 4 * px; x.fillStyle = '#fff'; kotak(x, 994 - kt, 918, kt, kt, 18); x.fill(); x.strokeStyle = '#D9A33A'; x.lineWidth = 3; x.stroke(); x.fillStyle = '#1A0306'; for (var r = 0; r < m; r++) for (var c = 0; c < m; c++) if (qr.isDark(r, c)) x.fillRect(ox + c * px, oy + r * px, px, px); }
      var cg = x.createLinearGradient(86, 0, 994, 0); cg.addColorStop(0, '#C8102E'); cg.addColorStop(1, '#F0532B'); x.fillStyle = cg; kotak(x, 86, 1212, 908, 64, 32); x.fill(); x.textAlign = 'center'; x.fillStyle = '#fff'; var ct = (qr ? 'IMBAS QR ATAU TEKAN PAUTAN  ·  ' : 'TEKAN PAUTAN DI BAWAH  ·  ') + (cta || k.b || 'DAFTAR PERCUMA'); muatPx(x, ct, '900', 31, 850); x.fillText(ct, 540, 1255);
  }

  function lukis(o) {
    var k = o.kisah, url = o.url, TM = TEMA[o.tema] || TEMA.merah;
    var fon = document.fonts && document.fonts.load ? Promise.race([Promise.all(['900', '800', '700', '600'].map(function (w) { return document.fonts.load(w + ' 40px Inter'); })), new Promise(function (r) { setTimeout(r, 2500); })]).catch(function () {}) : null;
    return Promise.all([gambar('/myriderku-logo-w.png'), gambar(o.helm ? '/rider-os-helm.png' : ''), gambar(/^https:\/\//.test(o.foto || '') && baca('mrk_foto_kad') === '1' ? o.foto : ''), muatQR(), fon]).then(function (G) {
      var logo = G[0], helm = G[1], foto = G[2], cv = document.createElement('canvas'), W = cv.width = 1080, H = cv.height = 1350, x = cv.getContext('2d'), i;
      var emas = function (x0, y0, x1, y1) { var g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#FFF3C4'); g.addColorStop(.35, '#F5C451'); g.addColorStop(.62, '#B97A1B'); g.addColorStop(1, '#FFE08A'); return g; };
      var muat = function (s, w, px, maks) { return muatPx(x, String(s), w, px, maks); };
      var bulat = function (a, b, w, h, r) { kotak(x, a, b, w, h, r); };
      // pentas: gelap, cahaya merah, sinaran emas
      x.fillStyle = TM[2]; x.fillRect(0, 0, W, H);
      var cx = 540, cy = 395, g = x.createRadialGradient(cx, cy, 40, cx, cy, 760); g.addColorStop(0, TM[0]); g.addColorStop(.38, TM[1]); g.addColorStop(1, TM[2]); x.fillStyle = g; x.fillRect(0, 0, W, H);
      var CR = o.corak || ['sinar', 'jalur', 'gelang', 'bintang'][Math.floor(Math.random() * 4)];
      if (CR === 'sinar') { x.save(); x.translate(cx, cy); for (i = 0; i < 28; i++) { x.rotate(Math.PI / 14); var sg = x.createLinearGradient(0, 0, 0, -760); sg.addColorStop(0, 'rgba(255,214,120,.30)'); sg.addColorStop(1, 'rgba(255,214,120,0)'); x.fillStyle = sg; x.beginPath(); x.moveTo(0, 0); x.lineTo(-34, -760); x.lineTo(34, -760); x.fill(); } x.restore(); }
      else if (CR === 'jalur') { x.save(); x.rotate(-.42); for (i = -8; i < 22; i++) { x.fillStyle = 'rgba(255,214,120,' + (i % 2 ? .10 : .045) + ')'; x.fillRect(-900, i * 92, 2600, i % 2 ? 34 : 12); } x.restore(); }
      else if (CR === 'gelang') { for (i = 0; i < 11; i++) { x.strokeStyle = 'rgba(255,214,120,' + (.26 - i * .021) + ')'; x.lineWidth = i % 2 ? 3 : 10; x.beginPath(); x.arc(cx, cy, 270 + i * 62, 0, 7); x.stroke(); } }
      else { for (i = 0; i < 46; i++) { var bx = (i * 257) % W, by = (i * 173) % 900, br = 8 + (i % 5) * 6; x.fillStyle = 'rgba(255,214,120,' + (.12 + (i % 4) * .07) + ')'; x.beginPath(); for (var z = 0; z < 8; z++) { var ra = z % 2 ? br * .28 : br, ta = z * Math.PI / 4; x.lineTo(bx + Math.cos(ta) * ra, by + Math.sin(ta) * ra); } x.closePath(); x.fill(); } }
      for (i = 0; i < 90; i++) { x.fillStyle = 'rgba(255,' + (190 + i % 50) + ',110,' + (.15 + Math.random() * .6) + ')'; x.beginPath(); x.arc(Math.random() * W, Math.random() * 900, 1 + Math.random() * 3.5, 0, 7); x.fill(); }
      x.strokeStyle = emas(0, 0, W, H); x.lineWidth = 8; bulat(22, 22, W - 44, H - 44, 40); x.stroke(); x.lineWidth = 2; bulat(38, 38, W - 76, H - 76, 30); x.stroke();
      x.textAlign = 'center';
      if (logo) { var lg = document.createElement('canvas'); lg.width = logo.width; lg.height = logo.height; var lx = lg.getContext('2d'); lx.drawImage(logo, 0, 0); lx.globalCompositeOperation = 'source-in'; lx.fillStyle = '#fff'; lx.fillRect(0, 0, lg.width, lg.height); x.drawImage(lg, 340, 72, 400, 400 * logo.height / logo.width); } else { x.fillStyle = '#fff'; x.font = '900 56px ' + F; x.fillText('MYRIDERKU', cx, 126); }
      x.fillStyle = '#FFE9B8'; var tg = String(o.tag || '').toUpperCase(); muat(tg, '700', 29, 880); x.fillText(tg, cx, 184);
      // daun kemenangan
      [-1, 1].forEach(function (d) { for (i = 0; i < 11; i++) { var an = Math.PI / 2 + d * (.42 + i * .205), r = 222; x.save(); x.translate(cx + Math.cos(an) * r, cy + Math.sin(an) * r); x.rotate(an + d * (Math.PI / 2 - .5) ); x.fillStyle = emas(-30, -10, 30, 10); x.beginPath(); x.moveTo(-34, 0); x.quadraticCurveTo(0, -23, 36, 0); x.quadraticCurveTo(0, 23, -34, 0); x.fill(); x.restore(); } });
      // wajah / helmet
      x.save(); x.shadowColor = 'rgba(255,190,70,.9)'; x.shadowBlur = 60; x.fillStyle = emas(cx - 180, cy - 180, cx + 180, cy + 180); x.beginPath(); x.arc(cx, cy, 182, 0, 7); x.fill(); x.restore();
      x.save(); x.beginPath(); x.arc(cx, cy, 168, 0, 7); x.fillStyle = TM[2]; x.fill(); x.clip();
      var im = foto || helm; if (im) { var sk = Math.max(336 / im.width, 336 / im.height), w = im.width * sk, h = im.height * sk; x.drawImage(im, cx - w / 2, foto ? cy - 168 : cy - h / 2, w, h); }
      else if (o.angka != null) { var ag = String(o.angka); x.fillStyle = emas(cx - 120, cy - 90, cx + 120, cy + 90); muat(ag, '900', 170, 290); x.textBaseline = 'middle'; x.fillText(ag, cx, cy - (o.unit ? 24 : -6)); x.textBaseline = 'alphabetic'; if (o.unit) { x.fillStyle = '#fff'; muat(o.unit, '800', 34, 270); x.fillText(o.unit, cx, cy + 84); } }
      else { x.fillStyle = '#fff'; x.font = '190px ' + F; x.textBaseline = 'middle'; x.fillText(o.ikon || '🏆', cx, cy + 6); x.textBaseline = 'alphabetic'; } x.restore();
      // reben
      x.fillStyle = '#8A5A10'; [[250, 1], [830, -1]].forEach(function (q) { x.beginPath(); x.moveTo(q[0] + 60 * q[1], 580); x.lineTo(q[0] - 70 * q[1], 580); x.lineTo(q[0] - 34 * q[1], 625); x.lineTo(q[0] - 70 * q[1], 670); x.lineTo(q[0] + 60 * q[1], 670); x.fill(); });
      x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 24; x.shadowOffsetY = 8; x.fillStyle = emas(250, 560, 830, 660); bulat(250, 558, 580, 98, 14); x.fill(); x.restore();
      x.fillStyle = '#3A0509'; var rb = String(o.reben || '').toUpperCase(); var rp = muat(rb, '900', 66, 530); x.fillText(rb, cx, 607 + rp * .36);
      // nama
      var n = (o.orang ? namaKad(o.peranan) : String(o.nama || '').trim()).toUpperCase();   // orang: nama samaran sahaja, bukan nama akaun if (n.length > 44) n = n.slice(0, 43).trim() + '…';
      muat(n, '900', 84, 940); x.save(); x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 18; x.fillStyle = '#fff'; x.fillText(n, cx, 762); x.restore();
      // tiga tapisan
      var TD = (o.tanda || []).filter(Boolean).slice(0, 3), mula = cx - (TD.length * 318 - 14) / 2; TD.forEach(function (s, q) { s = String(s); var a = mula + q * 318; x.fillStyle = 'rgba(0,0,0,.45)'; bulat(a, 800, 304, 66, 33); x.fill(); x.strokeStyle = 'rgba(245,196,81,.75)'; x.lineWidth = 2; x.stroke(); muat(s, '700', 26, 226); a += (304 - 62 - x.measureText(s).width) / 2 - 6; x.fillStyle = '#22C55E'; x.beginPath(); x.arc(a + 35, 833, 17, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.moveTo(a + 27, 833); x.lineTo(a + 33, 840); x.lineTo(a + 44, 826); x.stroke(); x.textAlign = 'left'; x.fillStyle = '#fff'; x.fillText(s, a + 62, 842); });
      panel(x, k, url, o.cta);
      return cv;
    });
  }

  function confetti(host) {
    var cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;pointer-events:none'; host.appendChild(cv);
    var W = cv.width = innerWidth, H = cv.height = innerHeight, x = cv.getContext('2d'), P = [], col = ['#F5C451', '#D3122A', '#16a34a', '#2563eb', '#fff'];
    for (var i = 0; i < 170; i++) P.push({ x: W / 2, y: H * .3, vx: (Math.random() - .5) * 15, vy: -Math.random() * 15 - 4, r: Math.random() * 6 + 3, c: col[i % 5], a: Math.random() * 6 });
    var k = 0; (function f() { x.clearRect(0, 0, W, H); P.forEach(function (p) { p.vy += .35; p.x += p.vx; p.y += p.vy; p.a += .2; x.fillStyle = p.c; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * .6); x.restore(); }); if (++k < 220 && host.isConnected) requestAnimationFrame(f); else cv.remove(); })();
  }


  /* Paparan kad: nampak dahulu, tukar kisah, kemudian kongsi. o = { jenis, url, kad, bangga[], tajuk, sub, keluar, fail, lepasKongsi } */
  /* 🎭 Nama samaran bersama (pelayan, suis namaSamaran): satu nama untuk kad, Komuniti dan ranking. Suis mati = kad sahaja seperti biasa. */
  function pelayan(op, d) { var V = window.MYRIDERKU_V81; if (!V || !V.samaran) return Promise.reject(new Error('Sambungan belum sedia. Cuba sekali lagi ya 🤍')); return V.samaran(Object.assign({ op: op }, d || {})).then(function (r) { return r.data || {}; }); }
  function ingatNama(n) { sementara = n; try { localStorage.setItem('mrk_nama_kad', n); localStorage.setItem('mrk_nama_pilih', '1'); } catch (e) {} }
  /* Kad kecil dalam profil Komuniti */
  function panelSamaran(el, jenis) {
    pelayan('saya').then(function (r) {
      if (!r.on || !r.boleh) { el.remove(); return; }
      el.innerHTML = '<b>🎭 Nama samaran</b><div class="mut" style="margin:4px 0 8px"></div><div style="display:flex;gap:8px"><input maxlength="20" autocomplete="off" aria-label="Nama samaran" style="flex:1;min-width:0"><button type="button" class="chip" data-s="dadu" aria-label="Cadangkan nama lain">🎲</button></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button type="button" class="btn" data-s="simpan">Guna nama ini</button><button type="button" class="btn o" data-s="buang">Kembali ke nama biasa</button></div><div class="mut" role="status" data-s="nota" style="margin-top:6px"></div>';
      var q = function (s) { return el.querySelector(s); }, inp = q('input'), nota = function (t) { q('[data-s=nota]').textContent = t; };
      q('.mut').textContent = pilih('samar-kisah', ['Segan nak bersuara sebab nama sendiri terpapar? Lama-lama kita diam, sedangkan cerita anda mungkin membantu orang lain. Ramai yang rasa begini. Pilih satu nama untuk Komuniti dan ranking. 🤍', 'Mahu menyertai, tapi mahu jaga privasi? Sayang kalau terlepas keseronokan bersama. Perasaan itu biasa. Pilih nama yang anda suka, dan nama sebenar kekal untuk pesanan sahaja. 🤍']);
      var isi = function (n) { inp.value = n || namaKad(jenis); q('[data-s=buang]').hidden = !n; }; isi(r.n);
      if (r.n) ingatNama(r.n);
      el.onclick = function (e) {
        var b = e.target.closest('button[data-s]'); if (!b) return; var k = b.getAttribute('data-s');
        if (k === 'dadu') { inp.value = cadangNama(jenis); return; }
        b.disabled = true; nota('Sekejap ya…');
        pelayan(k, k === 'simpan' ? { nama: inp.value } : {}).then(function (x) { b.disabled = false; if (!x.on) { el.remove(); return; } if (x.n) ingatNama(x.n); isi(x.n); nota(x.n ? '✅ Mulai sekarang, anda dikenali sebagai ' + x.n + '. Siaran lama kekal dengan nama asal.' : '✅ Nama biasa anda digunakan semula.'); },
          function (er) { b.disabled = false; nota(er && er.message || 'Belum berjaya. Cuba sekali lagi ya 🤍'); });
      };
    }).catch(function () { el.remove(); });
  }

  function tunjuk(o) {
    var lama = document.getElementById('rwOv'); if (lama) lama.remove();
    var url = o.url, K, txt, fail = null, giliran = 0, ov = document.createElement('div'); ov.id = 'rwOv'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    var T = TEMA[o.kad.tema] || TEMA.merah;
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147483200;background:radial-gradient(circle at 50% 25%,' + T[1] + ',' + T[2] + ' 78%);color:#fff;overflow:auto;padding:16px 16px 24px;text-align:center;font-family:Inter,system-ui,sans-serif';
    var B = 'padding:12px;border-radius:12px;font:800 14px Inter,system-ui,sans-serif;text-decoration:none;', G = 'border:1.5px solid rgba(255,255,255,.5);background:transparent;color:#fff';
    ov.innerHTML = '<div style="max-width:440px;margin:0 auto"><div data-j style="font-size:23px;font-weight:900;line-height:1.25;color:#FFE08A"></div><div data-s style="font-size:14px;line-height:1.5;color:#FFE8E3;margin:6px 0 12px"></div>' +
      '<img id="rwKad" alt="Pratonton kad anda" style="display:block;width:100%;aspect-ratio:4/5;border-radius:18px;background:' + T[2] + ';box-shadow:0 16px 50px rgba(245,170,50,.35)">' +
      (o.kad.orang ? '<div style="margin-top:12px;padding:12px;border-radius:14px;background:rgba(0,0,0,.28);text-align:left"><label for="rwNama" style="display:block;font-weight:800;font-size:14px">🎭 Nama samaran pada kad</label><div style="font-size:12.5px;line-height:1.45;color:#FFE8E3;margin:3px 0 8px">Nama sebenar anda kami simpan, tidak dipaparkan di sini. Pilih nama yang anda suka. 🤍</div>' +
        '<div style="display:flex;gap:8px"><input id="rwNama" maxlength="20" autocomplete="off" enterkeyhint="done" style="flex:1;min-width:0;padding:11px 12px;border:0;border-radius:10px;font:800 16px Inter,system-ui,sans-serif;color:#2A0509;background:#fff"><button type="button" data-rw="dadu" aria-label="Cadangkan nama lain" style="' + B + G + '">🎲</button><button type="button" data-rw="nama" style="' + B + 'border:0;background:#F5C451;color:#2A0509">Guna</button></div><div id="rwNm" role="status" style="font-size:12.5px;margin-top:6px;color:#FFE08A"></div><button type="button" data-rw="semua" hidden style="width:100%;margin-top:8px;' + B + G + '">🤝 Guna nama ini di Komuniti & ranking juga</button>' +
        (/^https:\/\//.test(o.kad.foto || '') ? '<label style="display:flex;gap:9px;align-items:center;margin-top:8px;font-size:13.5px"><input type="checkbox" id="rwFoto" style="width:20px;height:20px"> Paparkan gambar muka saya</label>' : '') + '</div>' : '') +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px"><button type="button" data-rw="share" style="grid-column:1/-1;padding:15px;border:0;border-radius:14px;background:linear-gradient(135deg,#FFF3C4,#F5C451 45%,#D99A2B);color:#2A0509;font:900 17px Inter,system-ui,sans-serif">📤 Tunjukkan kepada semua</button>' +
      '<a data-rw="wa" target="_blank" rel="noopener" style="' + B + 'background:#15803d;color:#fff">WhatsApp</a><a data-rw="fb" target="_blank" rel="noopener" style="' + B + 'background:#1877F2;color:#fff">Facebook</a>' +
      '<button type="button" data-rw="lain" style="' + B + G + '">🔄 Rupa & kisah lain</button><button type="button" data-rw="dl" style="' + B + G + '">💾 Simpan kad</button>' +
      '<button type="button" data-rw="x" style="grid-column:1/-1;' + B + 'border:0;background:transparent;color:#FFE8E3"></button></div><div id="rwMsg" role="status" style="font-size:13px;margin-top:6px;color:#FFE8E3"></div></div>';
    ov.querySelector('[data-j]').textContent = pilih('ucap', (o.tajuk ? [o.tajuk] : []).concat(o.raikan === false ? [] : UCAP));
    ov.querySelector('[data-s]').textContent = o.sub || 'Ini hasil usaha anda sendiri. Kongsikan, supaya orang lain pun berani bermula. 🤍';
    ov.querySelector('[data-rw=x]').textContent = o.keluar || 'Tutup';
    document.body.appendChild(ov); if (o.raikan !== false) confetti(ov);
    try { history.pushState({ rwOv: 1 }, ''); } catch (_) {}
    var kadUrl = '', shut = function () { ov.remove(); window.removeEventListener('popstate', shut); if (kadUrl) URL.revokeObjectURL(kadUrl); };
    window.addEventListener('popstate', shut);
    var msg = function (t) { var m = ov.querySelector('#rwMsg'); if (m) m.textContent = t; };
    var kongsi = function () { try { if (o.lepasKongsi) o.lepasKongsi(); } catch (_) {} };
    // kad disediakan siap-siap: apa yang dilihat ialah apa yang dikongsi
    var tema, corak, sedia = function (kekal) {   // kekal: tukar nama/gambar sahaja, kisah & rupa tidak berubah
      if (!kekal || !K) { K = kisah(o.jenis); tema = pilih('warna-' + (o.kad.tema || 'merah'), PALET[o.kad.tema] || PALET.merah); corak = pilih('corak', ['sinar', 'jalur', 'gelang', 'bintang']); kekal = false; }
      var g = ++giliran; fail = null; msg('Menyediakan kad anda…');
      if (!kekal) txt = ayat(K, url, o.bangga && o.bangga.length ? pilih('bangga-' + o.jenis + '-' + o.kad.reben, o.bangga) : '');
      ov.querySelector('[data-rw=wa]').href = 'https://wa.me/?text=' + encodeURIComponent(txt);
      ov.querySelector('[data-rw=fb]').href = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(window.MRKRef ? MRKRef.t(url) : url);
      return lukis(Object.assign({}, o.kad, { kisah: K, url: url, tema: tema, corak: corak, peranan: o.jenis })).then(function (cv) { return new Promise(function (r) { cv.toBlob(r, 'image/png'); }); })
        .then(function (b) { if (g !== giliran || !b) return; fail = new File([b], (o.fail || 'kad-myriderku') + '.png', { type: 'image/png' }); if (kadUrl) URL.revokeObjectURL(kadUrl); ov.querySelector('#rwKad').src = kadUrl = URL.createObjectURL(b); msg(''); })
        .catch(function () { if (g === giliran) msg('Kad belum dapat disediakan. Tekan 🔄 Rupa & kisah lain untuk cuba semula.'); });
    };
    var nm = ov.querySelector('#rwNama'), ft = ov.querySelector('#rwFoto'), nota = function (t) { ov.querySelector('#rwNm').textContent = t; };
    var SV = null, semuaSync = function () { var b = ov.querySelector('[data-rw=semua]'); if (b) b.hidden = !SV || SV.n === namaKad(o.jenis); };
    if (nm) pelayan('saya').then(function (r) {   // suis mati / belum log masuk: butang kekal tersembunyi
      if (!r.on || !r.boleh || !ov.isConnected) return; SV = r;
      if (r.n && baca('mrk_nama_pilih') !== '1' && document.activeElement !== nm) { ingatNama(r.n); nm.value = r.n; sedia(true); }
      semuaSync();
    }).catch(function () {});
    var gunaNama = function () {
      var v = nm.value.trim().replace(/\s+/g, ' '), r = semakNama(v, o.kad.nama); if (r) { nota(r); return false; }
      nm.value = v; if (v === namaKad(o.jenis)) return true;
      ingatNama(v); semuaSync(); nota('✅ Cantik! Kad anda kini atas nama ' + v + '.'); sedia(true); return true;
    };
    if (nm) { nm.value = namaKad(o.jenis); nm.addEventListener('change', gunaNama); nm.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); nm.blur(); } }); }
    if (ft) { ft.checked = baca('mrk_foto_kad') === '1'; ft.addEventListener('change', function () { try { localStorage.setItem('mrk_foto_kad', ft.checked ? '1' : '0'); } catch (_) {} sedia(true); }); }
    sedia();
    ov.addEventListener('click', function (e) {
      var b = e.target.closest('[data-rw]'); if (!b) return; var k = b.getAttribute('data-rw');
      if (k === 'x') { if (history.state && history.state.rwOv) history.back(); else shut(); return; }
      if (k === 'lain') { sedia(); return; }
      if (k === 'dadu') { nm.value = cadangNama(o.jenis); if (nm.value === namaKad(o.jenis)) nm.value = cadangNama(o.jenis); gunaNama(); return; }
      if (k === 'nama') { gunaNama(); return; }
      if (k === 'semua') { if (!gunaNama()) return; b.disabled = true; nota('Sekejap ya…'); pelayan('simpan', { nama: nm.value }).then(function (r) { b.disabled = false; SV = r.on ? r : null; semuaSync(); if (r.n) nota('✅ Komuniti dan ranking kini mengenali anda sebagai ' + r.n + '.'); }, function (er) { b.disabled = false; nota(er && er.message || 'Belum berjaya. Cuba sekali lagi ya 🤍'); }); return; }
      if (nm && semakNama(nm.value, o.kad.nama)) { gunaNama(); nm.focus(); if (k === 'wa' || k === 'fb') e.preventDefault(); return; }   // nama belum sah: jangan kongsi dahulu
      if (k === 'wa' || k === 'fb') { kongsi(); return; }
      if (!fail) { msg('Sekejap ya, kad anda sedang disiapkan… 🤍'); return; }
      if (k === 'share' && navigator.canShare && navigator.canShare({ files: [fail] })) { navigator.share({ files: [fail], text: txt }).then(function () { kongsi(); sedia(); }, function () {}); return; }
      var a = document.createElement('a'); a.href = kadUrl; a.download = fail.name; document.body.appendChild(a); a.click(); a.remove(); kongsi();
      msg('✅ Kad disimpan. Muat naik ke Status WhatsApp, Facebook atau TikTok anda.');
    });
  }

  window.MRKKad = { lukis: lukis, panel: panel, kisah: kisah, ayat: ayat, tunjuk: tunjuk, sediaQR: muatQR, namaKad: namaKad, semakNama: semakNama, cadangNama: cadangNama,
    simpanNama: ingatNama, panelSamaran: panelSamaran, KISAH: KISAH };
})(window, document);
