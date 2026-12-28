/* MYRIDERKU — 💳 Ajakan isi Maklumat Bank untuk Rider (paparan sahaja; status dibaca daripada bankGet sedia ada).
   Muncul hanya jika bank belum diisi atau ditolak. Borang dan peraturan bank kekal di bank.html. */
(function (g, d) {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var pick = function (k, L) { return g.MRKLembut ? g.MRKLembut.pick(k, L) : L[Math.floor(Math.random() * L.length)]; };
  var KOSONG = [
    ['Ke mana pendapatan anda patut dihantar?', 'Akaun bank anda belum diisi. Bila tiba masa mahu keluarkan wang, permohonan terpaksa menunggu semakan bank dahulu. Ramai yang baru teringat ketika sedang memerlukannya 🤍'],
    ['Akaun bank anda sudah sedia?', 'Ruang ini masih kosong. Tanpanya, pendapatan dalam wallet belum boleh dikeluarkan ke bank. Memang mudah terlepas pandang bila banyak perkara perlu disiapkan 🤍'],
    ['Satu perkara kecil sebelum pengeluaran pertama 🌤️', 'Maklumat Bank belum diisi. Sayang kalau hasil penat anda terpaksa menunggu kerana ini. Kita semua pernah tertinggal satu ruang kecil 🤍']];
  var TOLAK = [
    ['Akaun bank anda perlu dibetulkan sedikit', 'Semakan bank belum lulus. Selagi belum dibetulkan, wang dalam wallet belum boleh dikeluarkan. Tersilap satu digit perkara biasa 🤍'],
    ['Boleh semak semula akaun bank anda?', 'Ada maklumat yang belum sepadan. Kami tidak mahu wang anda tersalah masuk ke akaun orang lain. Sesiapa pun boleh tersilap 🤍']];
  g.MRKBankAjak = function (box) {
    if (!box || box.dataset.ba || !g.MYRIDERKU_V81) return; box.dataset.ba = '1';
    g.MYRIDERKU_V81.bankGet().then(function (r) {
      var b = (r && r.data) || {}, no = b.status === 'rejected'; if (!r || !r.data || (b.has && !no)) return;
      var v = pick(no ? 'banktolak' : 'bankkosong', no ? TOLAK : KOSONG);
      box.innerHTML = '<details style="margin:10px 0 12px;border:1px solid #B2DDFF;background:#EFF8FF;border-radius:14px;color:#12325c;text-align:left"><summary style="cursor:pointer;padding:13px 14px;font-weight:800;font-size:14.5px;line-height:1.35">💳 ' + esc(v[0]) + '</summary>' +
        '<div style="padding:0 14px 14px;font-size:14px;line-height:1.55">' + esc(v[1]) + (no && b.note ? '<div style="margin-top:8px"><b>Sebab:</b> ' + esc(b.note) + '</div>' : '') +
        '<div style="margin:8px 0 12px">Isi sekali sahaja, guna akaun atas nama anda sendiri seperti dalam MyKad. Pasukan kami menyemaknya sebelum sebarang pengeluaran.</div>' +
        '<a href="bank.html?as=rider" style="display:block;text-align:center;background:#175CD3;color:#fff;border-radius:12px;padding:13px;font-weight:800;text-decoration:none">' + (no ? 'Betulkan akaun bank' : 'Isi akaun bank') + '</a></div></details>';
    }).catch(function () { delete box.dataset.ba; });
  };
})(window, document);
