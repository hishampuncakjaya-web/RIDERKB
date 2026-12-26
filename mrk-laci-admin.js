/* MYRIDERKU — Laci halaman operasi Admin (admin.html: tab Tetapan & Kedai) melalui MRKLaciHP. Paparan sahaja:
   nilai, butang Simpan dan logik asal tidak berubah. Baris tertutup = Hook, atau status semasa bila tetapan sedang berkuat kuasa. */
(function () {
  'use strict';
  if (!window.MRKLaciHP) return;
  var $ = function (s) { return document.querySelector(s); };
  var v = function (id) { var e = $(id); return e ? String(e.value || '').trim() : ''; };
  var kad = function (sel) { return function () { var e = $(sel); return e && e.closest('.card'); }; };
  var tab = function (n) { return function () { return $('[data-tab="' + n + '"]'); }; };
  MRKLaciHP.pasang({
    id: 'a-tetapan', pane: tab('tetapan'), letak: function (w, P) { P.prepend(w); },
    kump: [{ k: 'wang', ik: '💰', t: 'Harga & Bayaran' }, { k: 'akaun', ik: '💬', t: 'Hubungan & Akaun' }],
    baris: [
      { q: kad('#sBase'), k: 'wang', ik: '🛵', t: 'Harga Penghantaran', par: 'Harga yang pelanggan nampak sebelum menempah. Perubahan berkuat kuasa serta-merta, jadi ubah pada waktu sunyi.',
        st: function () { return v('#sBase') ? { t: 'Asas RM' + v('#sBase') + ' · ' + v('#sFree') + ' km · RM' + v('#sPer') + '/km lebihan' } : { t: 'Upah asas, jarak & caj tambahan' }; } },
      { q: kad('#sBank'), k: 'wang', ik: '📲', t: 'Bayaran Transfer / QR', par: 'Butiran akaun yang pelanggan lihat bila memilih Transfer/QR. Butiran yang salah bermakna wang pelanggan tersalah hantar, jadi semak dua kali.',
        st: function () { return v('#sBank') ? { t: v('#sBank') } : { t: 'Belum ditetapkan' }; } },
      { q: kad('#sFeeRm'), k: 'wang', ik: '🏦', t: 'Caj FPX / Kad (Billplz)', par: 'Caj pemprosesan ditanggung pembayar dan dipaparkan sebagai baris berasingan sebelum bayar.',
        st: function () { return { t: 'RM' + (v('#sFeeRm') || '0') + ' + ' + (v('#sFeePct') || '0') + '%' }; } },
      { q: kad('#sDana'), k: 'wang', ik: '💼', t: 'Dana Operasi & Markup', par: 'Bahagian MYRIDERKU. Hanya Admin yang melihat bahagian ini; Rider, Vendor dan Pelanggan tidak.',
        st: function () { return v('#sDana') ? { t: 'Dana Operasi ' + v('#sDana') + '%' } : { t: 'Bahagian MYRIDERKU' }; } },
      { q: kad('#sWa'), k: 'akaun', ik: '💬', t: 'WhatsApp Pusat', par: 'Nombor yang pengguna hubungi bila perlukan bantuan.',
        st: function () { return { t: v('#sWa') || 'Belum ditetapkan' }; } },
      { q: kad('#sAcct'), k: 'akaun', ik: '🔐', t: 'Akaun Pelanggan & VIP', kekalH: true, par: 'Pelanggan boleh melihat kedai tanpa akaun, tetapi perlu log masuk semasa menempah supaya pesanan selamat dan boleh dijejak.',
        st: function () { var c = $('#sAcct'); return c && c.checked ? { t: 'Wajib akaun untuk transaksi', on: true } : { t: 'Akaun tidak diwajibkan' }; } }
    ]
  });
  MRKLaciHP.pasang({
    id: 'a-kedai', pane: tab('kedai'), letak: function (w, P) { P.prepend(w); },
    kump: [{ k: 'peta', ik: '🗺️', t: 'Peta & Cadangan' }],
    baris: [
      { q: kad('#addHaz'), k: 'peta', ik: '📷', t: 'Kamera Laju / AES', hook: 'Rider diberi amaran bila hampir lokasi ini',
        st: function () { var n = document.querySelectorAll('#hazl > *').length; return n ? { t: n + ' lokasi' } : {}; } },
      { q: kad('#shN'), k: 'peta', ik: '⭐', t: 'Kedai Pilihan', hook: 'Kedai yang dicadangkan kepada pelanggan',
        st: function () { var n = document.querySelectorAll('#shl > *').length; return n ? { t: n + ' kedai' } : {}; } }
    ]
  });
})();
