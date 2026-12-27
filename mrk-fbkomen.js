/* MYRIDERKU — 💬 Balasan Komen Facebook (Admin → Pesanan WhatsApp → laci alat). Teks sahaja: pilih jenis komen → Salin → tampal di Facebook.
   Setiap balasan: Hook → Problem → Agitate → Relatable → Solution → CTA. Bertukar setiap kali supaya komen tidak berulang (Facebook boleh menganggap komen serupa sebagai spam).
   Peraturan: tiada harga, tiada janji masa/rider, tiada nombor pesanan atau butiran peribadi dalam komen awam. */
(function (g) {
  'use strict';
  var B = 'https://myriderku.com/', WA = 'https://wa.me/601139900099';
  var J = {
    harga: { t: '💰 Tanya harga', h: ['Risau caj penghantaran mahal? 😊', 'Nak tahu caj dulu sebelum pesan? 👍'], p: ['Memang tak seronok bila caj hanya diketahui selepas pesan, terasa tertipu pula.', 'Caj yang tak jelas buat kita teragak-agak, akhirnya urusan tertangguh.'], s: 'Dalam app, caj dipaparkan ikut lokasi SEBELUM disahkan. Tak setuju, tak perlu teruskan.', c: 'Jom semak caj di sini 👉 ' + B + 'customer.html' },
    cara: { t: '🛵 Macam mana nak order', h: ['Pertama kali nak cuba? 🤗', 'Nak pesan tapi tak pasti mula dari mana? 😊'], p: ['App baharu kadang-kadang nampak rumit, terus tak jadi pesan.', 'Tersalah tekan buat kita risau, akhirnya keluar beli sendiri juga.'], s: 'Pilih kedai, pilih menu, semak caj, kemudian sahkan. Lepas itu boleh jejak rider.', c: 'Jom cuba 👉 ' + B + 'customer-shop.html' },
    kawasan: { t: '📍 Ada di kawasan saya?', h: ['Tertanya-tanya kawasan anda ada atau tidak? 😊', 'Nak guna di tempat anda juga? 🤍'], p: ['Kecewa bila dah berminat, tapi tak pasti boleh guna.', 'Kalau tak disemak, mungkin terlepas kedai yang sebenarnya dekat sahaja.'], s: 'MYRIDERKU platform tempatan untuk seluruh Malaysia. Kedai dan rider yang ada bergantung pada kawasan, dan app akan tunjukkan yang berdekatan.', c: 'Semak kawasan anda 👉 ' + B + 'customer-shop.html' },
    tiada: { t: '🏪 Kedai saya cari tiada', h: ['Kedai kegemaran belum ada? 😔', 'Teringin, tapi kedainya belum masuk? 🤍'], p: ['Terpaksa keluar sendiri setiap kali teringin, penat juga.', 'Mungkin tuan kedai pun belum tahu ada pelanggan yang mencari.'], s: 'Anda boleh jemput kedai itu dengan mesej yang sudah siap.', c: 'Jom jemput 👉 ' + B + 'kedai-dicari.html' },
    vendor: { t: '👩‍🍳 Nak daftar kedai', h: ['Nak lebih ramai jiran kenal kedai anda? 🏪', 'Masakan sedap patut dikenali 🍲'], p: ['Bila hanya harap orang lalu, ada hari kedai terasa sunyi.', 'Modal dan tenaga dah keluar, sayang kalau orang sekitar tak tahu.'], s: 'Daftar kedai percuma, urus menu dan stok sendiri, rider tempatan hantar pesanan.', c: 'Jom daftar 👉 ' + B + 'vendor.html' },
    rider: { t: '🏍️ Nak jadi rider', h: ['Ada motor dan masa lapang? 🛵', 'Nak kerja ikut masa sendiri? 🤍'], p: ['Kerja yang fleksibel bukan senang nak jumpa.', 'Masa terus berlalu, keperluan rumah tetap ada.'], s: 'Daftar, lengkapkan pengesahan identiti dan Akademi Rider. Selepas lulus, anda pilih bila mahu ONLINE.', c: 'Jom mohon 👉 ' + B + 'rider.html' },
    waktu: { t: '🕖 Waktu operasi', h: ['Nak pesan tapi tak pasti kami buka? ⏰', 'Tak nak tersalah masa? 😊'], p: ['Kecewa bila dah lapar, rupanya dah tutup.', 'Tersilap masa, rancangan makan pun terganggu.'], s: 'MYRIDERKU beroperasi 7 pagi hingga 7 malam setiap hari. Waktu setiap kedai mungkin berbeza dan ada dalam app.', c: 'Lihat kedai yang buka 👉 ' + B + 'customer-shop.html' },
    bayar: { t: '💳 Cara bayar', h: ['Risau pasal bayaran online? 🤍', 'Nak bayar dengan tenang? 😊'], p: ['Sekarang macam-macam kes, memang patut berhati-hati.', 'Tersalah hantar duit memang memeningkan kepala.'], s: 'Pilihan bayaran dan jumlah penuh dipaparkan dalam app sebelum anda sahkan. Kami tidak akan minta kata laluan atau OTP.', c: 'Baca panduan bayaran selamat 👉 ' + B + 'selamat.html' },
    ragu: { t: '🛡️ Betul ke ni? Scam?', h: ['Bagus, memang patut semak dulu 👍', 'Terima kasih kerana berhati-hati 🤍'], p: ['Terlalu ramai yang menyamar sekarang, dan sekali terkena susah nak percaya lagi.', 'Satu pautan palsu sahaja boleh buat orang rugi.'], s: 'Pautan rasmi kami bermula dengan myriderku.com. Siapa kami, saluran rasmi dan cara mengenal penipuan semuanya diterangkan di satu halaman.', c: 'Semak sendiri 👉 ' + B + 'selamat.html' },
    aduan: { t: '🙏 Aduan / tak puas hati', r: ['Sesiapa pun akan rasa kecewa di tempat anda.', 'Kita semua pernah rasa begini, dan perasaan anda memang wajar.'], h: ['Maaf sangat atas apa yang berlaku 🙏', 'Kami minta maaf, ini bukan pengalaman yang patut anda terima 🙏'], p: ['Dah tunggu dan berharap, tapi jadi begini pula.', 'Masa anda terganggu, dan kami tak mahu ia dibiarkan.'], s: 'Kami mahu semak dengan teliti dan adil. Demi privasi, jangan tulis nombor telefon atau pesanan di komen ini.', c: 'Mesej kami terus di sini 👉 ' + WA },
    lewat: { t: '⏳ Pesanan lambat', r: ['Sesiapa pun akan resah kalau begini.', 'Kita semua pernah menunggu begini.'], h: ['Maaf buat anda tertunggu 🙏', 'Kami faham anda sedang menunggu 🙏'], p: ['Menunggu tanpa tahu status memang meresahkan, lebih-lebih lagi bila lapar.', 'Setiap minit terasa lama bila tiada berita.'], s: 'Buka Jejak Pesanan dalam app untuk status terkini. Kalau tiada perubahan, kami bantu semak.', c: 'Mesej kami terus di sini 👉 ' + WA },
    puji: { t: '🥰 Pujian / terima kasih', r: ['Ramai rider dan peniaga tersenyum baca komen begini.', 'Kita semua perlukan kata-kata baik begini.'], h: ['Gembiranya kami baca! 🥰', 'Terima kasih, komen ini buat hari kami ceria! 🤍'], p: ['Penat rider dan peniaga selalunya tak nampak di mata.', 'Usaha kecil di sebalik setiap pesanan jarang diceritakan.'], s: 'Kalau sudi, tinggalkan ulasan dalam app supaya mereka sendiri dapat membacanya.', c: 'Buka pesanan anda 👉 ' + B + 'customer-track.html' }
  };
  var R = ['Ramai yang rasa begini, bukan salah anda 🤍', 'Kita semua pernah lalui 🤍', 'Anda tak keseorangan, ramai yang tanya perkara sama 🤍'];
  var pick = function (k, a) { return g.MRKLembut && g.MRKLembut.pick ? g.MRKLembut.pick('fb' + k, a) : a[Math.floor(Math.random() * a.length)]; };
  function buat(k, nama) {
    var x = J[k]; nama = String(nama || '').replace(/[\r\n@]/g, ' ').trim().slice(0, 40);
    return (nama ? 'Hai ' + nama + '! ' : '') + pick(k + 'h', x.h) + '\n' + pick(k + 'p', x.p) + ' ' + pick(k + 'r', x.r || R) + '\n' + x.s + '\n' + x.c;
  }
  g.MRKFbKomen = { JENIS: J, buat: buat };
  var d = g.document, host = d && d.getElementById('fbKomen'); if (!host) return;
  host.innerHTML = '<label for="fbN">Nama pengomen (pilihan)</label><input id="fbN" maxlength="40" placeholder="Biarkan kosong jika tidak pasti">'
    + '<label for="fbJ">Jenis komen</label><select id="fbJ" style="width:100%;padding:12px;border:1px solid #d9d2ce;border-radius:10px;font:inherit;background:#fff;color:inherit">' + Object.keys(J).map(function (k) { return '<option value="' + k + '">' + J[k].t + '</option>'; }).join('') + '</select>'
    + '<label for="fbT">Balasan (boleh diubah)</label><textarea id="fbT" rows="8"></textarea>'
    + '<div class="row"><button class="btn r" id="fbS" type="button">📋 Salin balasan</button><button class="btn o" id="fbU" type="button">🔄 Tukar ayat</button></div><p id="fbM" class="ok" role="status"></p>';
  var $ = function (i) { return d.getElementById(i); }, isi = function () { $('fbT').value = buat($('fbJ').value, $('fbN').value); $('fbM').textContent = ''; };
  $('fbJ').onchange = $('fbU').onclick = $('fbN').onchange = isi;
  $('fbS').onclick = function () {
    var t = $('fbT'), ok = function () { $('fbM').textContent = '✔ Disalin. Tampal pada komen di Facebook.'; }, lama = function () { t.focus(); t.select(); var y = false; try { y = d.execCommand('copy'); } catch (e) {} y ? ok() : ($('fbM').textContent = 'Tekan lama pada teks, kemudian pilih Salin.'); };
    g.navigator.clipboard ? g.navigator.clipboard.writeText(t.value).then(ok, lama) : lama();
  };
  isi();
})(window);
