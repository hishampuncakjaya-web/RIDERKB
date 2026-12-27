/* 💬 App Pelanggan, Vendor & Rider: tekan WhatsApp → mesej siap ditulis ikut keadaan pesanan; pengguna semak dan tekan hantar sendiri.
   - Setiap mesej: Hook → Problem → Agitate → Relatable → Solution → CTA, pendek, dan bergilir setiap kali ditekan.
   - Membuka WhatsApp biasa atau Business, ikut pilihan telefon pengguna. Tiada apa dihantar secara automatik.
   - Jangan tulis harga, alamat, isi pesanan atau nama pengirim di sini (penerima mungkin menerima hadiah kejutan). */
(function (g) {
  'use strict'; if (g.MRKWaApp) return;
  var RASA = ['Perkara begini biasa berlaku 🤍', 'Kita semua pernah melaluinya.', 'Ramai yang mengalami perkara yang sama.', 'Sesiapa pun boleh mengalaminya 🤍'];
  /* h: hook, p: problem, a: agitate, r: relatable khas (jika perlu), s: solution, c: CTA */
  var KISAH = {
    /* Vendor → Pelanggan */
    vBaru: { h: ['Pesanan anda sudah sampai kepada kami 🤍', 'Terima kasih kerana memilih kedai kami!'], p: 'Kadang-kadang ada pilihan atau nota yang tertinggal semasa memesan.', a: 'Kalau tidak disemak awal, makanan atau barang boleh tidak menepati kehendak anda.', s: 'Kami sedang menyemak pesanan ini sebelum menerimanya.', c: ['Ada yang mahu diubah? Balas mesej ini sekarang ya.', 'Kalau ada pesanan khas, beritahu kami di sini.'] },
    vJadual: { h: ['Pesanan awal anda ada dalam jadual kami 🗓️', 'Kami ingat tempahan awal anda 🤍'], p: 'Rancangan boleh berubah sebelum harinya tiba.', a: 'Kalau lambat dimaklumkan, persediaan kami mungkin sudah bermula.', s: 'Kami akan menyediakannya mengikut masa yang anda pilih dalam app.', c: ['Kalau ada perubahan, balas mesej ini awal-awal ya.', 'Semuanya masih sama? Balas di sini kalau ada perubahan.'] },
    vCariRider: { h: ['Menunggu pesanan anda bergerak?', 'Kami belum lupakan pesanan anda 🤍'], p: 'Pesanan sudah kami terima, tetapi masih menunggu Rider.', a: 'Kalau disediakan terlalu awal, hidangan boleh sejuk atau kualitinya berkurang.', r: 'Kami faham, menunggu memang menguji kesabaran.', s: 'Kami akan mula menyediakannya sebaik sahaja ada Rider yang menerima tugasan.', c: ['Ada apa-apa perubahan? Balas mesej ini.', 'Kalau anda mengejar masa, beritahu kami di sini.'] },
    vMasak: { h: ['Pesanan anda sedang kami sediakan!', 'Sudah tidak sabar menunggu pesanan anda? 😊'], p: 'Kadang-kadang ada nota atau pilihan yang kami perlu pastikan dahulu.', a: 'Tersilap sedikit pun boleh mengubah apa yang anda harapkan.', s: 'Kami menyemak setiap item satu persatu sebelum menandakannya siap.', c: ['Ada yang mahu diingatkan? Balas mesej ini sekarang.', 'Balas di sini kalau ada pesanan khas ya.'] },
    vSiapAmbil: { h: ['Pesanan anda sudah siap! 🎉', 'Berita baik, pesanan anda sedia untuk diambil!'], p: 'Pesanan ini masih menunggu anda di kedai.', a: 'Kalau terlalu lama, kesegarannya boleh berkurang.', r: 'Kami faham, kadang-kadang tersekat di jalan atau ada urusan lain.', s: 'Kami simpan dengan baik. Tunjukkan nombor pesanan ini semasa tiba.', c: ['Agak-agak pukul berapa sampai? Balas di sini ya.', 'Susah mencari kedai kami? Balas mesej ini.'] },
    vSiapHantar: { h: ['Pesanan anda sudah siap di kedai! 🎉', 'Tinggal menunggu Rider mengambil pesanan anda.'], p: 'Pesanan masih di kedai sementara menunggu diambil.', a: 'Kalau telefon sukar dihubungi nanti, penghantaran boleh menjadi lambat.', s: 'Pastikan telefon anda berdekatan. Perkembangannya boleh dilihat dalam app.', c: ['Ada petunjuk alamat? Balas mesej ini.', 'Ada soalan? Balas saja di sini.'] },
    vJalan: { h: ['Pesanan anda sudah diambil Rider! 🛵', 'Pesanan anda dalam perjalanan kepada anda!'], p: 'Kadang-kadang alamat atau pin sukar dicari.', a: 'Rider boleh berpusing-pusing, dan pesanan lambat sampai.', s: 'Pastikan telefon anda boleh dihubungi, dan lihat perjalanannya dalam app.', c: ['Kalau ada yang tidak kena selepas menerimanya, balas mesej ini.', 'Balas di sini kalau perlukan bantuan kami.'] },
    vPos: { h: ['Menunggu barang yang dipos? 📦', 'Kami ingin memaklumkan tentang bungkusan anda.'], p: 'Penghantaran melalui pos mengambil masa.', a: 'Menunggu tanpa khabar boleh membuat kita risau barang tersesat.', s: 'Nombor jejak dipaparkan dalam app sebaik sahaja kami mengeposnya.', c: ['Ada maklumat alamat yang perlu dibetulkan? Balas mesej ini.', 'Ada soalan? Balas saja di sini.'] },
    vServis: { h: ['Kami ingin pastikan tempahan servis anda berjalan lancar 🤍', 'Sudah bersedia untuk tempahan servis anda?'], p: 'Masa, akses masuk atau keadaan tempat kadang-kadang berubah.', a: 'Kalau tidak dimaklumkan, kerja boleh tertangguh.', s: 'Kami boleh membuat persiapan awal jika tahu keadaan sebenar.', c: ['Masa dan tempat masih sama? Balas di sini ya.', 'Hantar gambar tempat itu di sini jika boleh.'] },
    /* Vendor → Rider */
    rMasak: { h: ['Terima kasih kerana menerima tugasan ini 🤍', 'Rider, pesanan ini sedang kami sediakan.'], p: 'Pesanan belum siap sepenuhnya.', a: 'Kami tidak mahu anda menunggu lama di kedai.', r: 'Kami faham, masa Rider sangat berharga.', s: 'Status dalam app akan bertukar kepada Siap sebaik sahaja semua item disemak.', c: ['Beritahu kami anggaran masa anda tiba ya.', 'Ada masalah? Balas mesej ini, tetapi hanya bila sudah berhenti.'] },
    rSiap: { h: ['Pesanan sudah siap untuk diambil! ✅', 'Rider, semuanya sudah sedia di kedai.'], p: 'Pesanan sedang menunggu di kaunter.', a: 'Kalau terlalu lama, kesegarannya boleh berkurang dan pelanggan pun menunggu.', r: 'Kami faham, jalan kadang-kadang sesak.', s: 'Sebut nombor pesanan ini semasa tiba, dan kami serahkan terus.', c: ['Susah mencari kedai? Balas bila sudah berhenti ya.', 'Pandu dengan selamat, dan balas di sini kalau ada masalah.'] },
    rJalan: { h: ['Semuanya lancar di jalan?', 'Terima kasih kerana membawa pesanan kami 🤍'], p: 'Kadang-kadang alamat sukar dicari atau pelanggan tidak menjawab.', a: 'Kalau tersekat lama, penat anda bertambah dan pelanggan pun risau.', s: 'Kami boleh membantu menghubungi pelanggan atau menyemak pesanan.', c: ['Berhenti dahulu di tempat selamat, kemudian balas mesej ini.', 'Balas di sini kalau perlukan kami, tetapi bukan semasa memandu ya.'] },
    /* Rider → Pelanggan */
    dTunggu: { h: ['Saya sudah menerima pesanan anda 🛵', 'Pesanan anda dalam tangan saya sekarang 🤍'], p: 'Kedai masih menyediakannya.', a: 'Saya tahu menunggu tanpa khabar boleh membuat anda risau.', s: 'Saya akan mengambilnya sebaik sahaja kedai menandakannya siap.', c: ['Ada petunjuk alamat? Balas di sini ya.', 'Kalau alamat perlu dibetulkan, balas mesej ini sekarang.'] },
    dAmbil: { h: ['Saya Rider untuk pesanan anda 🛵', 'Pesanan anda sudah saya terima 🤍'], p: 'Saya perlu pergi ke lokasi ambil dahulu.', a: 'Kalau lokasi kurang jelas atau tiada orang di sana, masa anda pula terbuang.', s: 'Pastikan semuanya sedia, dan telefon anda boleh dihubungi.', c: ['Ada petunjuk lokasi? Balas di sini ya.', 'Siapa yang perlu saya cari di sana? Balas mesej ini.'] },
    dHantar: { h: ['Pesanan anda sudah bersama saya! 🛵', 'Saya sedang membawa pesanan anda 🤍'], p: 'Pin lokasi kadang-kadang tersasar sedikit.', a: 'Saya mungkin tersalah lorong, dan anda pula terpaksa menunggu lebih lama.', s: 'Warna pagar, nombor unit atau tanda berdekatan sangat membantu saya.', c: ['Balas petunjuk rumah di sini ya. Saya baca bila sudah berhenti.', 'Boleh hantar lokasi atau gambar depan rumah di sini?'] },
    /* Rider → Penerima */
    pAmbil: { h: ['Ada penghantaran untuk anda 📦', 'Anda disenaraikan sebagai penerima satu penghantaran 🤍'], p: 'Saya belum mengambilnya lagi, dan mahu memastikan ada orang yang menerimanya nanti.', a: 'Kalau tiada orang, penghantaran boleh tertangguh.', r: 'Wajar jika anda tertanya-tanya bila menerima mesej begini.', s: 'Saya akan datang selepas mengambilnya.', c: ['Anda ada di lokasi hari ini? Balas di sini ya.', 'Kalau orang lain yang akan menerimanya, beritahu saya di sini.'] },
    pHantar: { h: ['Penghantaran untuk anda sudah bersama saya! 🛵', 'Saya sedang membawa penghantaran untuk anda 📦'], p: 'Pin lokasi kadang-kadang tersasar sedikit.', a: 'Kalau saya tersalah tempat, anda terpaksa menunggu lebih lama.', s: 'Nombor unit, warna pagar atau tanda berdekatan sangat membantu saya.', c: ['Balas petunjuk di sini ya. Saya baca bila sudah berhenti.', 'Siapa yang akan menerimanya? Balas mesej ini.'] },
    /* Pelanggan → Rider */
    cAmbil: { h: ['Terima kasih kerana mengambil pesanan saya 🤍', 'Gembira ada Rider untuk pesanan saya!'], p: 'Lokasi atau alamat dalam app kadang-kadang kurang jelas.', a: 'Saya tidak mahu anda berpusing-pusing dan penat mencari.', s: 'Saya boleh terangkan jalan atau beri tanda berdekatan bila-bila masa anda perlukan.', c: ['Ada yang kurang jelas? Balas mesej ini bila sudah berhenti ya.', 'Pandu dengan selamat, dan balas di sini kalau perlukan apa-apa.'] },
    cHantar: { h: ['Terima kasih kerana membawa pesanan saya 🛵', 'Saya sedang menunggu pesanan saya 🤍'], p: 'Pin rumah saya mungkin tersasar sedikit.', a: 'Kalau tersalah lorong, masa anda pula yang terbuang.', s: 'Telefon saya ada bersama saya, dan saya boleh keluar menunggu di depan.', c: ['Balas mesej ini kalau susah mencari, tetapi bila sudah berhenti ya.', 'Pandu dengan selamat. Balas di sini bila sudah dekat.'] },
    /* Pelanggan → Kedai */
    kTunggu: { h: ['Boleh bantu semak pesanan saya?', 'Pesanan saya sudah sampai kepada kedai?'], p: 'Pesanan itu masih belum dijawab dalam app.', a: 'Saya kurang pasti sama ada perlu terus menunggu atau membuat pilihan lain.', r: 'Saya faham, kedai mungkin sedang sibuk melayan pelanggan lain 🤍', s: 'Kalau ada item yang sudah habis, saya boleh pertimbangkan pilihan lain.', c: ['Mohon semak app atau balas di sini ya. Terima kasih 🙏', 'Boleh beritahu saya sama ada pesanan ini diterima? Terima kasih 🙏'] },
    /* Pengguna → MYRIDERKU. "Admin" dalam sapaan membuat bot menyerahkan mesej kepada Admin (HANDOFF dalam wabot.js): jangan buang. */
    hCari: { h: ['Boleh bantu semak pesanan saya?', 'Saya masih menunggu Rider untuk pesanan ini.'], p: 'Belum ada Rider yang menerimanya dalam app.', a: 'Saya risau kalau ia lambat sampai atau terlepas masa.', r: 'Saya faham, mungkin semua Rider sedang bertugas 🤍', s: 'Kalau ada maklumat yang perlu saya betulkan, saya sedia membetulkannya.', c: ['Mohon maklumkan perkembangannya di sini. Terima kasih 🙏', 'Boleh beritahu saya langkah seterusnya? Terima kasih 🙏'] },
    hJadual: { h: ['Saya ingin bertanya tentang tempahan berjadual saya 🗓️', 'Boleh bantu semak tempahan berjadual saya?'], p: 'Saya mahu memastikan butirannya betul sebelum tiba masanya.', a: 'Kalau ada kesilapan yang lambat disedari, rancangan saya boleh terganggu.', r: 'Rasanya lebih tenang bila sudah disemak awal 🤍', s: 'Saya sedia memberikan maklumat tambahan jika perlu.', c: ['Mohon semak dan balas di sini. Terima kasih 🙏', 'Perkara yang saya mahu tanya: '] },
    hPesanan: { h: ['Boleh bantu saya dengan pesanan ini?', 'Saya perlukan sedikit bantuan tentang pesanan saya.'], p: 'Ada perkara yang saya kurang pasti dan tidak dapat selesaikan sendiri dalam app.', a: 'Kalau dibiarkan, saya risau pesanan ini terganggu.', r: 'Saya faham ramai yang perlu dibantu 🤍', s: 'Nombor pesanan ada di atas supaya mudah disemak.', c: ['Perkara yang berlaku: ', 'Masalah saya: '] },
    hBantu: { h: ['Boleh bantu saya sekejap?', 'Saya perlukan sedikit bantuan dengan MYRIDERKU.'], p: 'Ada perkara dalam app yang saya kurang pasti.', a: 'Saya tidak mahu tersilap langkah kalau meneka sendiri.', r: 'Saya faham ramai yang perlu dibantu 🤍', s: 'Saya terangkan di bawah supaya mudah disemak.', c: ['Soalan saya: ', 'Perkara yang berlaku: '] },
    hSahkan: { h: ['Betulkah mesej atau pautan ini daripada MYRIDERKU?', 'Boleh sahkan sama ada ini mesej rasmi MYRIDERKU?'], p: 'Saya menerima sesuatu yang menggunakan nama MYRIDERKU, dan saya kurang yakin.', a: 'Kalau ia palsu, saya atau orang lain boleh tertipu.', r: 'Lebih baik bertanya dahulu daripada menyesal kemudian 🤍', s: 'Saya belum menekan atau membalasnya sehingga disahkan.', c: ['Ini mesej atau pautannya: ', 'Saya lampirkan mesej atau pautannya di sini: '] },
    /* Vendor → Pasukan Pengesahan */
    aTunggu: { h: ['Boleh bantu semak pendaftaran kedai saya?', 'Saya ingin bertanya tentang pendaftaran kedai saya.'], p: 'Kedai saya masih menunggu semakan.', a: 'Saya belum boleh menerima pesanan, dan sudah tidak sabar mahu mula berniaga.', r: 'Saya faham ramai lagi peniaga yang sedang menunggu 🤍', s: 'Saya sedia menghantar maklumat tambahan jika masih ada yang kurang.', c: ['Mohon maklumkan apa yang perlu saya lengkapkan. Terima kasih 🙏', 'Mohon bantuan ya, terima kasih 🙏'] }
  };
  function giliran(k, n) {
    var L = 'mrk_wa_' + k, a = -1; try { a = parseInt(localStorage.getItem(L), 10); } catch (e) {}
    var i = isNaN(a) || a < 0 ? Math.floor(Math.random() * n) : (a + 1) % n; try { localStorage.setItem(L, i); } catch (e) {} return i;
  }
  function kemas(x, n) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, n || 40); }
  function siapa(j, x) {   // kenalkan diri: siapa yang menghantar & pesanan mana
    var ref = kemas(x.ref, 20), saya = kemas(x.saya), plat = kemas(x.plat, 15), pes = ref ? ' untuk pesanan #' + ref : '';
    if (j === 'aTunggu') return 'Salam Pasukan MYRIDERKU 👋' + (saya ? ' Saya dari kedai ' + saya + '.' : '');
    if (j.charAt(0) === 'h') return 'Salam Admin MYRIDERKU 👋' + (saya ? ' Saya ' + saya + '.' : '') + (ref ? ' Nombor pesanan saya #' + ref + '.' : '');
    var hai = 'Salam' + (x.nama ? ' ' + kemas(x.nama) : '') + ' 👋 ';
    if (/^[vr]/.test(j)) return hai + 'Kami dari ' + (saya || 'kedai') + ' di MYRIDERKU' + (ref ? ', tentang pesanan #' + ref : '') + '.';
    if (/^[ck]/.test(j)) return hai + 'Saya ' + (saya ? saya + ', ' : '') + 'pelanggan MYRIDERKU' + pes + '.';
    return hai + 'Saya ' + (saya ? saya + ', ' : '') + 'Rider MYRIDERKU' + (plat ? ' (' + plat + ')' : '') + pes + '.';
  }
  function tulis(j, x) {
    var k = KISAH[j]; if (!k) return '';
    return siapa(j, x || {}) + '\n\n' + k.h[giliran(j + 'h', k.h.length)] + '\n\n' + k.p + ' ' + k.a + ' ' + (k.r || RASA[giliran('rasa', RASA.length)]) + '\n\n' + k.s + '\n\n' + k.c[giliran(j + 'c', k.c.length)];
  }
  /* Keadaan daripada data pesanan sebenar */
  var KEADAAN = {
    pelanggan: function (o) {   // Vendor → Pelanggan
      var s = o.status, del = o.delivery === true || (o.delivery == null && /^\s*\[HANTAR\]/.test(String(o.notes || '')));
      if (o.servis) return 'vServis';
      if (s === 'baru') return o.sched ? 'vJadual' : 'vBaru';
      if (o.pos) return 'vPos';
      if (o.riderStatus === 'diambil') return 'vJalan';
      if (s === 'siap') return del ? 'vSiapHantar' : 'vSiapAmbil';
      return o.sched && +o.sched.at - Date.now() > 36e5 ? 'vJadual' : del && !o.riderUid ? 'vCariRider' : 'vMasak';
    },
    jejak: function (o) { return o.riderPhone ? (o.status === 'diambil' ? 'cHantar' : 'cAmbil') : o.status === 'jadual' ? 'hJadual' : o.status === 'baru' ? 'hCari' : 'hPesanan'; },   // Pelanggan → Rider, atau MYRIDERKU jika belum ada Rider
    kedai: function () { return 'kTunggu'; },   // Pelanggan → Kedai
    bantu: function () { return 'hBantu'; },
    rider: function (o) { return o.riderStatus === 'diambil' ? 'rJalan' : o.status === 'siap' ? 'rSiap' : 'rMasak'; },   // Vendor → Rider
    hantar: function (o) { return o.status === 'diambil' ? 'dHantar' : o.marketplace && ['siap', 'selesai'].indexOf(o.vendorStatus) < 0 ? 'dTunggu' : 'dAmbil'; },   // Rider → Pelanggan
    penerima: function (o) { return o.status === 'diambil' ? 'pHantar' : 'pAmbil'; }   // Rider → Penerima
  };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  /* atribut untuk <a href="https://wa.me/60…">: MRKWaApp.atr('pelanggan', pesanan, {nama, saya, plat}) */
  function atr(jenis, o, x) { return ' data-waa="' + KEADAAN[jenis](o) + '" data-waj="' + esc(JSON.stringify({ ref: o.ref || '', nama: kemas(x.nama), saya: kemas(x.saya), plat: kemas(x.plat, 15) })) + '"'; }
  g.MRKWaApp = { tulis: tulis, atr: atr, KEADAAN: KEADAAN, KISAH: KISAH, RASA: RASA };
  document.addEventListener('click', function (e) {
    var m = e.target.closest && e.target.closest('a[href^="mailto:ohmyriderku@gmail.com"]');
    if (m) { m.href = 'mailto:ohmyriderku@gmail.com?subject=' + encodeURIComponent('Boleh bantu saya? | MYRIDERKU') + '&body=' + encodeURIComponent(tulis('hBantu', {}).replace(/\n/g, '\r\n')); return; }   // ✉️ e-mel bantuan siap
    var a = e.target.closest && e.target.closest('a[data-waa][href*="wa.me/"]'); if (!a) return;
    try { var u = new URL(a.href), t = tulis(a.dataset.waa, JSON.parse(a.dataset.waj || '{}')); if (t && u.pathname.length > 1) a.href = u.origin + u.pathname + '?text=' + encodeURIComponent(t); } catch (x) {}   // gagal → pautan asal tetap terbuka
  }, true);
})(window);
