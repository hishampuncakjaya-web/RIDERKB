/* 🤍 Bahasa Lembut MYRIDERKU: nada kasih sayang yang sentiasa berubah, di semua app.
   1) Mesej ralat teknikal (toast & alert) → ayat mesra + jalan keluar (cuba lagi / WhatsApp).
   2) Skrin kosong ("Tiada pesanan aktif" dsb.) → ayat menenangkan.
   3) Sapaan log masuk & daftar (#sambut) → Hook → Problem → Agitate → Relatable → Solution → CTA, berganti setiap lawatan.
   Setiap mesej ada beberapa versi; versi yang sama tidak diulang berturut-turut. Hanya paparan: tiada data, wang atau logik diubah. */
(function (g, d) {
  if (g.MRKLembut) return;
  var WA = '011-3990 0099';
  var last = {};
  function pick(key, arr) {
    if (!arr || !arr.length) return '';
    var k = 'mrk-lb-' + key, prev = last[key];
    try { if (prev == null) prev = +sessionStorage.getItem(k); } catch (_) {}
    var i = Math.floor(Math.random() * arr.length);
    if (arr.length > 1 && i === prev) i = (i + 1) % arr.length;
    last[key] = i; try { sessionStorage.setItem(k, i); } catch (_) {}
    return arr[i];
  }
  var jam = new Date().getHours();
  var waktu = jam < 11 ? 'pagi' : jam < 15 ? 'tengah hari' : jam < 19 ? 'petang' : 'malam';

  /* ---------- 1) Ralat teknikal ---------- */
  var RALAT = [
    [/failed to fetch|network|internet|unavailable|deadline|timeout|tamat masa|sambungan/i, 'net', [
      'Alamak, sambungan terputus sekejap 🤍 Semak data atau Wi-Fi, kemudian cuba lagi. Kami tunggu.',
      'Internet sedang perlahan 📶 Tak apa, cuba lagi sebentar lagi ya.',
      'Sambungan tersangkut sedikit. Tarik nafas, kemudian cuba sekali lagi 🤍']],
    [/unauthenticated|sila log masuk|log masuk semula|not signed/i, 'sesi', [
      'Sesi anda sudah tamat 🤍 Log masuk semula ya, data anda kekal selamat.',
      'Rindu anda! Sila log masuk semula untuk teruskan 😊']],
    [/resource-exhausted|terlalu kerap|too many/i, 'laju', [
      'Perlahan sedikit ya 😊 Cuba lagi dalam seminit.',
      'Banyak sangat tekan tu 😄 Rehat sekejap, kemudian cuba semula.']],
    [/^\s*(ralat|error|internal|ralat dalaman|ralat tidak diketahui|something went wrong)[.!]?\s*$|\binternal\b/i, 'maaf', [
      'Maaf, ada gangguan kecil di pihak kami 🙏 Cuba lagi sebentar. Jika berulang, WhatsApp kami di ' + WA + '.',
      'Alamak, ada yang tak kena di pihak kami. Bukan salah anda 🤍 Cuba sekali lagi ya.',
      'Maaf atas kesulitan ini 🙏 Pasukan kami sentiasa memantau. Cuba lagi, atau WhatsApp ' + WA + '.']]
  ];
  var EKOR = [' Cuba sekali lagi ya 🤍', ' Tak apa, cuba lagi sebentar 🤍', ' Kami di sini jika perlu bantuan 🤍'];
  function lembut(t) {
    var s = String(t == null ? '' : t);
    if (!s.trim() || /🤍|🙏/.test(s)) return s;
    for (var i = 0; i < RALAT.length; i++) if (RALAT[i][0].test(s)) return pick(RALAT[i][1], RALAT[i][2]);
    if (/^\s*(gagal|tidak berjaya)\b/i.test(s)) return s.replace(/[.!\s]*$/, '.') + pick('ekor', EKOR);
    return s;
  }

  /* ---------- 2) Skrin kosong ---------- */
  var KOSONG = {
    'Tiada pesanan aktif': ['Belum ada pesanan baharu 🤍 Rehat sekejap, kami bunyikan bila pesanan masuk.',
      'Dapur tenang buat masa ini ☕ Pastikan kedai BUKA supaya jiran boleh pesan.',
      'Belum ada pesanan lagi. Hari masih panjang, rezeki ada di mana-mana 🌤️'],
    'Tiada order baru': ['Belum ada order baharu 🤍 Kekal Online, kami beritahu sebaik ada job.',
      'Sunyi sekejap 🛵 Minum air dulu, job seterusnya mungkin sedang dalam perjalanan.',
      'Tiada order buat masa ini. Rehatkan badan, kami jaga notifikasi untuk anda 🤍'],
    'Tiada tugas aktif': ['Tiada tugas buat masa ini 🤍 Kami beritahu sebaik ada yang baharu.',
      'Semua sudah selesai 🎉 Terima kasih atas kerja keras anda hari ini.'],
    'Tiada produk ditemui.': ['Alamak, belum jumpa yang dicari 🔍 Cuba perkataan lain ya.',
      'Belum ada padanan 🤍 Cuba ejaan atau kategori lain.'],
    'Tiada penilaian lagi.': ['Belum ada penilaian lagi 🌱 Setiap pesanan yang dijaga dengan baik membawa bintang pertama.',
      'Penilaian pertama sedang menunggu 🤍 Teruskan layanan terbaik anda.'],
    'Tiada tuntutan lagi.': ['Tiada tuntutan 🤍 Semoga semuanya berjalan lancar untuk anda.',
      'Bersih! Tiada masalah setakat ini 🌤️ Kami tetap di sini jika perlu.'],
    'Tiada slot tersedia.': ['Slot sudah penuh 🤍 Cuba pilih hari lain ya.',
      'Alamak, slot ini sudah diambil. Hari lain mungkin lebih sesuai 😊'],
    'Tiada gambar lagi': ['Belum ada gambar lagi 📷 Gambar pertama selalunya yang paling bermakna.',
      'Ruang ini menunggu kenangan pertama anda 📷']
  };

  /* ---------- 3) Sapaan log masuk & daftar ---------- */
  var peranan = /vendor/.test(location.pathname) ? 'v' : /rider/.test(location.pathname) ? 'r' : '';
  var SAMBUT = {
    v: {
      login: [['Selamat ' + waktu + ', kawan peniaga 🤍', 'Pelanggan di sekitar anda mungkin sedang mencari kedai seperti anda. Log masuk, dan kita teruskan rezeki hari ini bersama.'],
        ['Rindu kedai anda! 🏪', 'Jiran-jiran mungkin sedang lapar sekarang. Log masuk, dan buka pintu kedai anda kepada mereka.'],
        ['Selamat kembali 🤍', 'Setiap pesanan ialah rezeki dan sokongan jiran. Log masuk untuk teruskan.']],
      reg: [['Kedai anda layak dikenali lebih ramai orang 🏪', 'Ramai peniaga kecil bergantung pada pelanggan yang lalu-lalang sahaja. Bila hari hujan atau sunyi, jualan terus jatuh, dan penat lelah terasa sia-sia. Kami faham, kerana ramai yang pernah lalui.', 'Di MYRIDERKU, jiran sekitar boleh pesan dari kedai anda dan Rider tempatan menghantarnya. Isi maklumat di bawah, dan kita mula bersama 🤍'],
        ['Hasil air tangan anda patut sampai ke lebih banyak rumah 🍲', 'Masakan sedap, tapi pelanggan tidak tahu kedai anda wujud. Hari demi hari, stok berbaki dan modal tersekat. Ramai peniaga rasa begini, dan anda tidak keseorangan.', 'MYRIDERKU menghubungkan kedai anda dengan jiran sekitar, dan Rider tempatan menghantar ke pintu mereka. Isi maklumat di bawah untuk bermula 🤍']]
    },
    r: {
      login: [['Selamat ' + waktu + ', wira jalan raya 🛵', 'Pesanan di kawasan anda mungkin sedang menunggu. Log masuk, dan mula bila anda bersedia. Jaga keselamatan ya 🤍'],
        ['Rindu anda! 🤍', 'Jiran-jiran sedang menunggu pesanan mereka. Log masuk bila anda bersedia, dan pandu dengan berhati-hati.'],
        ['Selamat kembali 🛵', 'Setiap penghantaran anda membawa senyuman ke rumah orang. Log masuk untuk teruskan.']],
      reg: [['Nak pendapatan tambahan ikut masa sendiri? 🛵', 'Kos hidup makin naik, tapi pendapatan tak selalu cukup untuk semua keperluan keluarga. Bila hujung bulan tiba, rasa tertekan. Ramai yang rasa begini, dan anda tidak keseorangan.', 'Jadi Rider MYRIDERKU: hantar pesanan di kawasan sendiri, dan buka atau tutup kerja bila-bila masa. Isi maklumat di bawah, dan kami bimbing anda langkah demi langkah 🤍'],
        ['Masa lapang anda boleh jadi rezeki keluarga 🤍', 'Ada masa terluang, tapi tiada kerja yang fleksibel. Peluang berlalu begitu sahaja, sedangkan keperluan rumah tidak menunggu. Ramai antara kita pernah berada di situ.', 'Sebagai Rider MYRIDERKU, anda pilih bila mahu bekerja, di kawasan sendiri. Isi maklumat di bawah untuk bermula 🛵']]
    }
  };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function sambut() {
    var S = SAMBUT[peranan], box = d.getElementById('sambut'); if (!S || !box || box.__lb) return; box.__lb = 1;
    var L = box.querySelector('[data-m="login"]'), R = box.querySelector('[data-m="reg"]'), a, b;
    if (L) { a = pick(peranan + 'L', S.login); L.innerHTML = '<b>' + esc(a[0]) + '</b><p>' + esc(a[1]) + '</p>'; }
    if (R) { b = pick(peranan + 'R', S.reg); R.innerHTML = '<b>' + esc(b[0]) + '</b><p>' + esc(b[1]) + '</p><p>' + esc(b[2]) + '</p>'; }
  }

  /* ---------- Pemasangan ---------- */
  var oa = g.alert; g.alert = function (m) { return oa.call(g, lembut(m)); };
  var TOAST = '#toast,.toast,.mrp-toast,.ntoast,.bo-toast,[id$="Toast"]';
  function toast(el) {
    if (!el || el.nodeType !== 1 || !el.matches || !el.matches(TOAST)) return;
    var t = el.textContent; if (!t || t === el.__lb) return;
    var n = lembut(t); el.__lb = n; if (n !== t) el.textContent = n;
  }
  function kosong(root) {
    var w = d.createTreeWalker(root || d.body, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) {
      var v = n.nodeValue; if (!v || v.length > 40 || v.indexOf('Tiada') < 0) continue;
      var k = v.trim(); if (KOSONG[k]) n.nodeValue = v.replace(k, KCH[k] || (KCH[k] = pick('k' + k, KOSONG[k])));
    }
  }
  var KCH = {};   /* satu versi bagi setiap lawatan: tidak berkelip bila senarai dilukis semula */
  var tm = 0;
  function mula() {
    sambut(); kosong();
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        var el = m.type === 'characterData' ? m.target.parentElement : m.target;
        toast(el); if (el && el.closest) toast(el.closest(TOAST));
        [].forEach.call(m.addedNodes || [], function (x) { if (x.nodeType === 1) { toast(x); [].forEach.call(x.querySelectorAll ? x.querySelectorAll(TOAST) : [], toast); } });
      });
      clearTimeout(tm); tm = setTimeout(function () { sambut(); kosong(); }, 300);
    }).observe(d.body, { childList: true, subtree: true, characterData: true });
  }
  if (d.body) mula(); else d.addEventListener('DOMContentLoaded', mula);
  g.MRKLembut = { lembut: lembut, pick: pick };
})(window, document);
