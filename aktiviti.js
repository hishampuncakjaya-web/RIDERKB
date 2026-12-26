/* MYRIDERKU — 🧾 Aktiviti Saya: sejarah pesanan penghantaran pelanggan (callable sedia ada listCustomerOrders, data milik pelanggan sahaja).
   Di belakang suis Admin "aktivitiSaya". Tiada data ditulis. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var V = function () { return window.MYRIDERKU_V81; };
  var ALL = [], F = '', N = 20;
  var ST = { baru: ['🔎 Mencari Rider', 's-on'], diterima: ['🛵 Rider dalam perjalanan', 's-on'], diambil: ['📦 Barang diambil', 's-on'], selesai: ['✅ Selesai', 's-ok'], batal: ['✕ Dibatalkan', 's-x'] };
  var grp = function (s) { return s === 'selesai' ? 'ok' : s === 'batal' ? 'x' : 'on'; };
  var ICON = function (sv) { sv = String(sv || ''); return /beli/i.test(sv) ? '🛒' : /makan|food/i.test(sv) ? '🍱' : /dokumen/i.test(sv) ? '📄' : /kereta/i.test(sv) ? '🚗' : '📦'; };
  var rm = function (n) { return 'RM' + (+n || 0).toFixed(2); };
  var bulan = function (t) { return new Date(t).toLocaleDateString('ms-MY', { month: 'long', year: 'numeric' }); };
  var masa = function (t) { var d = new Date(t); return d.toLocaleDateString('ms-MY', { day: 'numeric', month: 'short' }) + ' · ' + d.toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' }); };
  var cut = function (a) { return String(a || '-').split(',').slice(0, 2).join(','); };

  function sum() {
    var now = new Date(), m0 = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    var ok = ALL.filter(function (o) { return o.status === 'selesai'; });
    var bel = ok.filter(function (o) { return o.createdAt >= m0; }).reduce(function (a, o) { return a + (+o.price || 0); }, 0);
    $('#atSum').innerHTML = '<div><b>' + ALL.length + '</b><small>Pesanan</small></div><div><b>' + ok.length + '</b><small>Selesai</small></div><div><b>' + rm(bel).replace('.00', '') + '</b><small>Belanja bulan ini</small></div>';
  }
  function card(o) {
    var s = ST[o.status] || [o.status || '-', 's-on'], g = grp(o.status), q = encodeURIComponent(o.id), a = [];
    if (g === 'on') a.push('<a class="pri" href="customer-track.html?id=' + q + '">📡 Jejak</a>');
    else a.push('<a href="customer-track.html?id=' + q + '">🧾 Butiran</a>');
    if (o.status === 'selesai' && !o.rated) a.push('<a href="customer-track.html?id=' + q + '">⭐ Beri penilaian</a>');
    if (g !== 'on' && o.pickLL && o.dropLL) a.push('<a class="' + (g === 'ok' ? 'pri' : '') + '" href="customer.html?pk=' + o.pickLL.join(',') + '&dk=' + o.dropLL.join(',') + '&pa=' + encodeURIComponent(o.pickAddr) + '&da=' + encodeURIComponent(o.dropAddr) + '">🔁 Tempah semula</a>');
    return '<div class="at-c"><div class="at-top"><div class="at-ic">' + ICON(o.service) + '</div><div class="at-t"><b>' + esc(o.service || 'Penghantaran') + '</b><small>' + esc(o.ref) + ' · ' + masa(o.createdAt) + '</small></div>' +
      '<div class="at-rm">' + rm(o.price) + '<br><span class="at-st ' + s[1] + '">' + s[0] + '</span></div></div>' +
      '<div class="at-rt"><div class="p">' + esc(cut(o.pickAddr)) + '</div><div class="d">' + esc(cut(o.dropAddr)) + '</div></div>' +
      (o.riderName && o.status === 'selesai' ? '<div style="font-size:12.5px;color:#6a7488;margin-top:6px">🛵 Dihantar oleh ' + esc(o.riderName) + (o.km ? ' · ' + (+o.km).toFixed(1) + ' km' : '') + '</div>' : '') +
      '<div class="at-act">' + a.join('') + '</div></div>';
  }
  function draw() {
    var L = ALL.filter(function (o) { return !F || grp(o.status) === F; });
    if (!L.length) { $('#atList').innerHTML = '<div class="at-empty"><div style="font-size:46px">' + (ALL.length ? '🗂️' : '🛵') + '</div><b>' + (ALL.length ? 'Tiada pesanan dalam kategori ini' : 'Belum ada pesanan — kedai tempatan sedang menunggu pesanan pertama anda 🛍️') + '</b>' + (ALL.length ? '' : 'Pesanan pertama anda akan muncul di sini.<br><a href="customer.html">＋ Tempah sekarang</a>') + '</div>'; return; }
    var h = '', m = '';
    L.slice(0, N).forEach(function (o) { var b = bulan(o.createdAt); if (b !== m) { m = b; h += '<div class="at-m">' + esc(b) + '</div>'; } h += card(o); });
    if (L.length > N) h += '<button class="at-more" id="atMore" type="button">Tunjuk lagi (' + (L.length - N) + ') ⌄</button>';
    $('#atList').innerHTML = h;
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('#atTabs button'); if (t) { F = t.dataset.f; N = 20; document.querySelectorAll('#atTabs button').forEach(function (b) { b.classList.toggle('on', b === t); }); draw(); return; }
    if (e.target.id === 'atMore') { N += 20; draw(); }
  });
  function load() {
    V().featureFlags().then(function (r) {
      var f = (r && r.data && r.data.flags) || {};
      if (!f.aktivitiSaya) { $('#atList').innerHTML = '<div class="at-empty"><div style="font-size:46px">🧾</div><b>Aktiviti Saya belum dibuka</b>Buat masa ini, jejak pesanan terakhir anda melalui tab Jejak.<br><a href="customer.html">‹ Kembali ke Tempah</a></div>'; return null; }
      return V().listCustomerOrders({ limit: 100 }).then(function (x) { ALL = (x && x.data && x.data.orders) || []; sum(); draw(); });
    }).catch(function () { $('#atList').innerHTML = '<div class="at-empty"><b>Tidak dapat memuatkan</b>Semak sambungan internet dan cuba lagi.<br><a href="aktiviti.html">↻ Cuba lagi</a></div>'; });
  }
  var started = false;
  function go() { if (started) return; started = true; load(); }
  try { firebase.auth().onAuthStateChanged(function (u) { if (u) go(); else { try { firebase.auth().signInAnonymously().catch(function () {}); } catch (_) {} } }); } catch (_) { go(); }
})();
