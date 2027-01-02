/* MYRIDERKU — 📈 Jana Pendapatan: panduan langkah demi langkah ikut peranan. Status setiap langkah dari pelayan (data sebenar).
   ?as=rider / ?as=vendor → guna sesi app Rider / Vendor; tanpa → sesi Pelanggan/Affiliate. ?p=rider|vendor|affiliate → tab awal. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var Q = new URLSearchParams(location.search), ROLE = window.MYRIDERKU_ROLE || null;
  var V = function () { return window.MYRIDERKU_V81; };
  var AUTH = function () { try { return ROLE ? firebase.app(ROLE).auth() : firebase.auth(); } catch (e) { return null; } };
  var NM = { rider: ['🛵', 'Rider'], vendor: ['🏪', 'Vendor'], affiliate: ['🤝', 'Affiliate'], mula: ['🚀', 'Mula di sini'] };
  var S = { d: null, tab: Q.get('p') };
  // Pautan langkah: buka dalam app peranan yang betul (sesi berasingan).
  var link = function (u) { var h = String(u || '').split('#'), b = h[0]; b = b === 'rider.html' || b === 'vendor.html' || b === 'pembimbing.html' || b === 'bank.html' || b === 'pengesahan.html' || b === 'akademi.html' ? b : 'index.html'; return h[1] && /^[a-z]+(=[A-Za-z0-9 %]+)?$/.test(h[1]) ? b + '#' + h[1] : b; };
  /* 👉 Butang tindakan bagi setiap tip — terus ke tempat yang betul dalam app (tiada butang hiasan: hanya tip yang ada destinasi). */
  var TIPGO = [[/^⏰/, 'Pergi ONLINE', 'rider.html#ke=onBtn'], [/^🤝/, 'Jemput rakan', 'pembimbing.html#jemput'],
    [/^📸/, 'Kemas kini gambar produk', 'vendor.html#tab=menu'], [/^🕐/, 'Buka kedai & urus item', 'vendor.html#ke=openB'], [/^🎟/, 'Cipta baucar', 'vendor.html#ke=vcCard'],
    [/^🎁/, 'Urus Cabutan Kedai', 'vendor.html#ke=cbSlot'], [/^📤/, 'Kongsi kedai sekarang', 'vendor.html#buka=Kongsi%20Kedai'],
    [/^🎯/, 'Kongsi pautan saya', 'pembimbing.html#jemput'], [/^✍/, 'Kongsi produk', 'pembimbing.html#produk'], [/^🧑/, 'Lihat rakan saya', 'pembimbing.html#jemput'], [/^🏆/, 'Buka Liga Duta', 'pembimbing.html#liga']];
  var tipBtn = function (t) { for (var i = 0; i < TIPGO.length; i++) if (TIPGO[i][0].test(t)) return '<a class="jn-go" href="' + esc(link(TIPGO[i][2])) + '" style="display:inline-block;margin-top:8px;padding:8px 14px;border-radius:999px;background:#FFF1F2;color:#B4142A;font-weight:800;font-size:14px;text-decoration:none">' + esc(TIPGO[i][1]) + ' ›</a>'; return ''; };

  function draw() {
    var d = S.d, tabs = Object.keys(d.peranan).sort(function (a, b) { return ['rider', 'vendor', 'affiliate'].indexOf(a) - ['rider', 'vendor', 'affiliate'].indexOf(b); });
    if (d.mula.rider || d.mula.vendor) tabs.push('mula');
    if (!S.tab || tabs.indexOf(S.tab) < 0) S.tab = ROLE && d.peranan[ROLE] ? ROLE : tabs[0];
    var h = '<div class="ps-tabs">' + tabs.map(function (t) { return '<button type="button" data-t="' + t + '" class="' + (t === S.tab ? 'on' : '') + '">' + NM[t][0] + ' ' + NM[t][1] + (d.peranan[t] ? ' · ' + d.peranan[t].siap + '/' + d.peranan[t].jumlah : '') + '</button>'; }).join('') + '</div>';
    if (S.tab === 'mula') {
      h += '<div class="cb-hero"><b>🚀 Masa & kemahiran anda boleh jadi pendapatan.</b><span>Kos hidup naik, gaji tak cukup, tapi tak tahu nak mula dari mana. Ramai rasa begini. Di MYRIDERKU ada tiga laluan — pilih yang sesuai dengan anda. Semua pendaftaran percuma. 👇</span></div>' +
        (d.mula.rider ? '<div class="ps-card"><b>🛵 Jadi Rider</b><p class="ps-mut">Ada motor & masa lapang? Daripada masa terbuang, hantar pesanan peniaga kawasan anda — ONLINE bila anda mahu, tiada bos, tiada waktu tetap. Tip pelanggan sepenuhnya milik anda.</p><a class="ps-btn" style="display:block;text-align:center;text-decoration:none" href="rider.html">Daftar Rider</a></div>' : '') +
        (d.mula.vendor ? '<div class="ps-card"><b>🏪 Buka kedai (Vendor)</b><p class="ps-mut">Masakan sedap tapi pelanggan terhad di sekitar rumah? Jual makanan, kuih atau barang dari kedai atau rumah — pesanan tersusun dalam app, rider tempatan hantar.</p><a class="ps-btn" style="display:block;text-align:center;text-decoration:none" href="vendor.html">Daftar Vendor</a></div>' : '') +
        '<div class="ps-card"><b>🤝 MYRIDERKU Affiliate</b><p class="ps-mut">Tiada modal: kongsi pautan anda, dapat ganjaran bila rakan yang anda jemput menggunakan MYRIDERKU. Lihat tab Affiliate untuk langkahnya.</p></div>';
    } else {
      var r = d.peranan[S.tab], pct = Math.round(r.siap / r.jumlah * 100), nx = r.seterusnya;
      h += '<div class="cb-hero"><b>' + NM[S.tab][0] + ' Jana pendapatan sebagai ' + NM[S.tab][1] + '</b><span>' + (r.siap === r.jumlah ? 'Tahniah! Semua langkah asas selesai — teruskan dengan tip di bawah untuk tambah pendapatan.' : r.siap + ' daripada ' + r.jumlah + ' langkah selesai. Ikut langkah seterusnya di bawah.') + '</span><div class="jn-bar"><i style="width:' + pct + '%"></i></div></div>';
      if (nx) h += '<div class="ps-card" style="border:2px solid #D3122A"><span class="ps-mut">👉 LANGKAH SETERUSNYA</span><b style="display:block;font-size:17px;margin-top:4px">' + esc(nx.t) + '</b><p class="ps-mut">' + esc(nx.d) + '</p><a class="ps-btn" style="display:block;text-align:center;text-decoration:none" href="' + link(nx.link) + '">' + esc(nx.cta) + ' ›</a></div>';
      h += '<div class="ps-card"><b>Senarai langkah</b>' + r.langkah.map(function (x, i) {
        return '<div class="jn-s' + (x.done ? ' ok' : '') + (nx && nx.k === x.k ? ' nx' : '') + '"><span class="ck">' + (x.done ? '✓' : i + 1) + '</span><div><b>' + esc(x.t) + '</b><span class="ps-mut">' + esc(x.d) + '</span>' + (x.done ? '' : '<br><a href="' + link(x.link) + '">' + esc(x.cta) + ' ›</a>') + '</div></div>';
      }).join('') + '</div>';
      h += '<div class="ps-card"><b>💡 Cara tambah pendapatan</b>' + r.tips.map(function (t) { return '<div class="jn-tip">' + esc(t) + (tipBtn(t) ? '<br>' + tipBtn(t) : '') + '</div>'; }).join('') + '</div>';
    }
    h += '<p class="ps-mut" style="text-align:center;margin-top:12px">Status dikemas kini secara automatik daripada aktiviti sebenar anda di MYRIDERKU.</p>';
    $('#jn').innerHTML = h;
  }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (b && S.d) { S.tab = b.dataset.t; draw(); scrollTo(0, 0); } });

  function load() {
    var a = AUTH();
    if (!a || !a.currentUser || a.currentUser.isAnonymous) {
      $('#jn').innerHTML = '<div class="cb-hero"><b>📈 Pendapatan tambahan, langkah demi langkah.</b><span>Ramai nak mula tapi keliru dengan langkahnya. Di sini ada panduan jelas untuk Rider, Vendor dan MYRIDERKU Affiliate — semuanya percuma.</span></div><div class="ps-card"><p class="ps-mut">Log masuk untuk melihat langkah anda — kami tunjukkan apa yang perlu dibuat seterusnya, satu demi satu.</p><button class="ps-btn" id="jnLogin" type="button">Log masuk</button></div>';
      var b = $('#jnLogin'); if (b) b.onclick = function () { if (ROLE) location.href = ROLE + '.html'; else if (window.MRAuth) MRAuth.require({ reason: 'Log masuk untuk melihat panduan Jana Pendapatan anda.' }).then(load).catch(function () {}); };
      return;
    }
    V().jana('saya').then(function (r) { S.d = r.data; draw(); }).catch(function (e) { $('#jn').innerHTML = '<div class="ps-card">' + esc(e.message || 'Ralat. Cuba lagi.') + '</div>'; });
  }
  function start() {
    if (!V() || !V().jana) { $('#jn').innerHTML = '<div class="ps-card">Sambungan pelayan belum tersedia.</div>'; return; }
    var a = AUTH(); if (!a) return load();
    var off = a.onAuthStateChanged(function () { off(); load(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
