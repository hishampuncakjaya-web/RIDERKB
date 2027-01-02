/* MYRIDERKU — Laci halaman operasi Admin (admin.html: tab Tetapan & Kedai) melalui MRKLaciHP. Paparan sahaja:
   nilai, butang Simpan dan logik asal tidak berubah. Baris tertutup = Hook, atau status semasa bila tetapan sedang berkuat kuasa. */
(function () {
  'use strict';
  if (!window.MRKLaciHP) return;
  var $ = function (s) { return document.querySelector(s); };
  var v = function (id) { var e = $(id); return e ? String(e.value || '').trim() : ''; };
  var kad = function (sel) { return function () { var e = $(sel); return e && e.closest('.card'); }; };
  var tab = function (n) { return function () { return $('[data-tab="' + n + '"]'); }; };
  var IS = {"Harga Penghantaran": [["Harga hantar masih berpatutan?", "Sudah semak upah hantar?"], "Jarak, hujan dan kereta mengubah kos sebenar. Jika harga tidak dikemas, ada pihak boleh terasa tidak adil.", "Semak setiap angka, simpan pada waktu sunyi. Ia berkuat kuasa serta-merta."], "Bayaran Transfer / QR": [["Duit pelanggan masuk akaun yang betul?", "Butiran QR masih tepat?"], "Butiran lama atau tersalah taip mudah terlepas pandang. Wang pelanggan boleh tersalah hantar dan kepercayaan terjejas.", "Semak dua kali di bawah, kemudian simpan."], "Caj FPX / Kad (Billplz)": [["Caj bayaran dalam app masih sama dengan penyedia?", "Caj FPX sudah disemak?"], "Caj yang tidak sepadan mengelirukan pembayar dan menyukarkan semakan akaun.", "Padankan angka dengan caj penyedia, kemudian simpan. Ia dipaparkan sebagai baris berasingan sebelum bayar."], "Dana Operasi & Markup": [["Bahagian syarikat masih seperti diputuskan?", "Tetapan wang dalaman sudah disemak?"], "Perubahan tersilap di sini memberi kesan kepada setiap pesanan baharu.", "Ubah hanya selepas keputusan dibuat. Hanya Admin yang melihat bahagian ini."], "WhatsApp Pusat": [["Pengguna tahu mana nak minta tolong?", "Nombor bantuan masih aktif?"], "Nombor yang salah membuat pengguna rasa ditinggalkan ketika paling perlukan bantuan.", "Pastikan nombor betul, kemudian simpan."], "Akaun Pelanggan & VIP": [["Pesanan pelanggan selamat dan boleh dijejak?", "Siapa boleh menempah tanpa akaun?"], "Pesanan tanpa akaun sukar dijejak jika berlaku masalah, dan penjual serta rider boleh rugi.", "Pelanggan tetap boleh melihat kedai tanpa akaun. Tetapkan wajib akaun semasa menempah di bawah."], "Kamera Laju / AES": [["Rider tahu di mana perlu berhati-hati?", "Ada lokasi kamera baharu?"], "Lokasi yang belum direkod tidak memberi sebarang peringatan, dan Rider boleh terkejut di jalan.", "Tambah lokasi di bawah supaya Rider diberi peringatan bila hampir."], "Kedai Pilihan": [["Kedai mana patut diketengahkan?", "Ada kedai baik yang belum menonjol?"], "Kedai yang berusaha boleh tenggelam dalam senarai dan pelanggan terlepas mengenalinya.", "Pilih kedai di bawah dengan adil."]};
  var REL = ['Ramai yang mengurus platform rasa begini 🤍', 'Kita semua pernah terlepas perkara begini 🤍', 'Biasa berlaku bila kerja bertimbun, ramai pernah lalui 🤍'];
  var acak = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  var isi = function (c) { c.baris.forEach(function (b) { var x = IS[b.t]; if (x) b.par = acak(x[0]) + ' ' + x[1] + ' ' + acak(REL) + ' ' + x[2]; }); return c; };
  MRKLaciHP.pasang(isi({
    id: 'a-tetapan', pane: tab('tetapan'), letak: function (w, P) { P.prepend(w); },
    kump: [{ k: 'wang', ik: '💰', t: 'Harga & Bayaran' }, { k: 'akaun', ik: '💬', t: 'Hubungan & Akaun' }],
    baris: [
      { q: kad('#sBase'), k: 'wang', ik: '🛵', t: 'Harga Penghantaran', par: 'Harga yang pelanggan nampak sebelum menempah. Perubahan berkuat kuasa serta-merta, jadi ubah pada waktu sunyi.',
        st: function () { return v('#sBase') ? { t: 'Asas RM' + v('#sBase') + ' · ' + v('#sFree') + ' km · RM' + v('#sPer') + '/km lebihan' } : { t: 'Upah asas, jarak & caj tambahan' }; } },
      { q: kad('#sBank'), k: 'wang', ik: '📲', t: 'Bayaran Transfer / QR', par: 'Butiran akaun yang pelanggan lihat bila memilih Transfer/QR. Butiran yang salah bermakna wang pelanggan tersalah hantar, jadi semak dua kali.',
        st: function () { return v('#sBank') ? { t: v('#sBank') } : { t: 'Belum ditetapkan' }; } },
      { q: kad('#sFeeRm'), k: 'wang', ik: '🏦', t: 'Kos gerbang bayaran', par: 'Semua caj ditanggung MYRIDERKU, pengguna tidak dikenakan apa-apa. Isi kos sebenar supaya untung bersih dalam penyata tepat.',
        st: function () { return { t: 'RM' + (v('#sFeeRm') || '0') + ' + ' + (v('#sFeePct') || '0') + '%' }; } },
      { q: kad('#sDana'), k: 'wang', ik: '💼', t: 'Dana Operasi & Markup', par: 'Bahagian MYRIDERKU. Hanya Admin yang melihat bahagian ini; Rider, Vendor dan Pelanggan tidak.',
        st: function () { return v('#sDana') ? { t: 'Dana Operasi ' + v('#sDana') + '%' } : { t: 'Bahagian MYRIDERKU' }; } },
      { q: kad('#sWa'), k: 'akaun', ik: '💬', t: 'WhatsApp Pusat', par: 'Nombor yang pengguna hubungi bila perlukan bantuan.',
        st: function () { return { t: v('#sWa') || 'Belum ditetapkan' }; } },
      { q: kad('#sAcct'), k: 'akaun', ik: '🔐', t: 'Akaun Pelanggan & VIP', kekalH: true, par: 'Pelanggan boleh melihat kedai tanpa akaun, tetapi perlu log masuk semasa menempah supaya pesanan selamat dan boleh dijejak.',
        st: function () { var c = $('#sAcct'); return c && c.checked ? { t: 'Wajib akaun untuk transaksi', on: true } : { t: 'Akaun tidak diwajibkan' }; } }
    ]
  }));
  MRKLaciHP.pasang(isi({
    id: 'a-kedai', pane: tab('kedai'), letak: function (w, P) { P.prepend(w); },
    kump: [{ k: 'peta', ik: '🗺️', t: 'Peta & Cadangan' }],
    baris: [
      { q: kad('#addHaz'), k: 'peta', ik: '📷', t: 'Kamera Laju / AES', hook: 'Rider diberi amaran bila hampir lokasi ini',
        st: function () { var n = document.querySelectorAll('#hazl > *').length; return n ? { t: n + ' lokasi' } : {}; } },
      { q: kad('#shN'), k: 'peta', ik: '⭐', t: 'Kedai Pilihan', hook: 'Kedai yang dicadangkan kepada pelanggan',
        st: function () { var n = document.querySelectorAll('#shl > *').length; return n ? { t: n + ' kedai' } : {}; } }
    ]
  }));
})();
