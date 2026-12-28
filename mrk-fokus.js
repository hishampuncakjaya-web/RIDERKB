/* 🎯 LANGKAH SETERUSNYA — satu tindakan paling penting di atas home (suis: homeFokus, lalai MATI).
   Data sedia ada sahaja (pemboleh ubah halaman / callable sedia ada). Tiada data palsu: jika tiada tindakan sebenar, kad tidak dipaparkan.
   Tidak menyentuh wang, agihan, pesanan. + Kemas UI ringan: gambar lazy-load & gambar rosak diganti ruang kosong yang kemas. */
(function () {
  'use strict';
  var ff = function (k) { try { var c = JSON.parse(sessionStorage.getItem('mrk_ff') || 'null'); return !!(c && c.f && c.f[k]); } catch (e) { return false; } };
  var G = function (n) { try { return eval(n); } catch (e) { return undefined; } };
  var E = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var path = location.pathname, role = /rider/.test(path) ? 'rider' : /vendor/.test(path) ? 'vendor' : /customer\.html|\/c\/?$/.test(path) ? 'customer' : '';
  if (!role) return;

  var css = '#mrkFk{display:flex;align-items:center;gap:12px;margin:10px 0;padding:12px 14px;border-radius:16px;background:linear-gradient(135deg,#FFF4EC,#FFE7E0);border:1.5px solid #F3C3B5;color:#3B0D13;font:14px/1.4 system-ui}' +
    '#mrkFk.ok{background:linear-gradient(135deg,#EEFBF3,#E2F6EA);border-color:#B9E6CA}#mrkFk.warn{background:#FFF8E6;border-color:#F1D48A}' +
    '#mrkFk .i{font-size:26px;flex:none}#mrkFk .t{flex:1;min-width:0}#mrkFk .k{font:800 11px system-ui;letter-spacing:.06em;color:#8A1F2D;text-transform:uppercase}#mrkFk b{display:block;font-size:15px}#mrkFk .s{color:#5f4a4d;font-size:12.5px}' +
    '#mrkFk button{flex:none;border:0;border-radius:12px;padding:11px 14px;min-height:44px;background:#D3122A;color:#fff;font:800 13.5px system-ui;cursor:pointer}' +
    '@media(max-width:480px){#mrkFk{flex-wrap:wrap}#mrkFk .t{flex:1 1 60%}#mrkFk button{flex:1 1 100%}}' +
    'img.mrk-broken{visibility:hidden}';
  function card(x) {
    var w = document.getElementById('mrkFk');
    if (!x) { if (w) w.remove(); return; }
    var sig = JSON.stringify([x.tone, x.t, x.s, x.b]);
    if (w && w.dataset.sig === sig) return;
    if (!w) { w = document.createElement('div'); w.id = 'mrkFk'; w.setAttribute('role', 'status'); var a = anchor(); if (!a) return; a.parentNode.insertBefore(w, a); }
    w.dataset.sig = sig; w.className = x.tone || '';
    w.innerHTML = '<div class="i">' + x.i + '</div><div class="t"><div class="k">Langkah seterusnya</div><b>' + E(x.t) + '</b>' + (x.s ? '<div class="s">' + E(x.s) + '</div>' : '') + '</div>' + (x.b ? '<button type="button">' + E(x.b) + '</button>' : '');
    var btn = w.querySelector('button'); if (btn) btn.onclick = x.go;
  }
  function anchor() {
    if (role === 'rider') return document.getElementById('earn');
    if (role === 'vendor') return document.getElementById('stats');
    return document.getElementById('tempahH');
  }
  var $ = function (s) { return document.querySelector(s); };

  /* ---------- RIDER ---------- */
  function rider() {
    var me = G('me') || {}, user = G('user'), orders = G('orders') || {};
    if (!user || me.approved !== true || me.suspended === true) return null;
    var act = Object.keys(orders).map(function (k) { return [k, orders[k]]; }).filter(function (x) { return x[1] && x[1].riderUid === user.uid && (x[1].status === 'diterima' || x[1].status === 'diambil'); })[0];
    if (act) return { i: act[1].status === 'diterima' ? '🛵' : '📦', tone: 'ok', t: 'Tugas aktif #' + (act[1].ref || act[0]), s: act[1].status === 'diterima' ? 'Menuju lokasi ambil' : 'Menuju lokasi hantar', b: 'Buka tugas', go: function () { var t = document.querySelector('#tabs .tab[data-t="aktif"]'); if (t) t.click(); (document.getElementById('tabs') || document.body).scrollIntoView({ behavior: 'smooth' }); } };
    if (G('online') !== true && G('gpsStarting') !== true) return { i: '🟢', t: 'Anda Offline — tiada job akan diterima', s: 'Tekan untuk mula kongsi lokasi & terima job berdekatan.', b: 'Mula Online', go: function () { var b = $('#onBtn'); if (b) b.click(); } };
    var avail = typeof G('walletAvailable') === 'function' ? G('walletAvailable')() : null;
    if (avail != null && avail <= 0) return { i: '💳', tone: 'warn', t: 'Baki wallet tersedia ' + (avail < 0 ? 'negatif' : 'kosong'), s: 'Job Tunai tidak boleh diterima sehingga baki mencukupi. Job Online/Transfer masih boleh.', b: null };
    return null;   // Online & sedia → tiada gangguan
  }
  /* ---------- VENDOR ---------- */
  function vendor() {
    var shop = G('shop'), orders = G('orders') || {}, menu = G('menu') || {}, user = G('user');
    if (!user || !shop) return null;
    var baru = Object.keys(orders).filter(function (k) { var o = orders[k]; return o && o.status === 'baru'; }).length;
    if (baru) return { i: '🧾', t: baru + ' pesanan menunggu pengesahan anda', s: 'Sahkan cepat supaya pelanggan tidak menunggu.', b: 'Lihat pesanan', go: function () { if (window.__mrkTab) window.__mrkTab('order'); var l = document.getElementById('olist'); if (l) l.scrollIntoView({ behavior: 'smooth' }); } };
    if (shop.open !== true) return { i: '🔓', t: 'Kedai sedang TUTUP', s: 'Pelanggan tidak boleh menempah sehingga kedai dibuka.', b: 'Buka kedai', go: function () { var b = $('#openB'); if (b) b.click(); } };
    var items = Object.keys(menu).map(function (k) { return menu[k]; }).filter(Boolean);
    if (!items.length) return { i: '🍔', t: 'Belum ada produk dalam kedai', s: 'Tambah produk pertama supaya kedai muncul kepada pelanggan.', b: 'Tambah produk', go: function () { if (window.__mrkTab) window.__mrkTab('menu'); } };
    var noImg = items.filter(function (m) { return !(Array.isArray(m.img) ? m.img.length : m.img); }).length;
    if (noImg) return { i: '📷', tone: 'warn', t: noImg + ' produk belum bergambar', s: 'Produk bergambar lebih mudah dipilih pelanggan.', b: 'Tambah gambar', go: function () { if (window.__mrkTab) window.__mrkTab('menu'); } };
    return null;
  }
  /* ---------- CUSTOMER ---------- */
  var cList = null, cAt = 0;
  function customer() {
    var V = window.MYRIDERKU_V81, u = null;
    try { u = firebase.auth().currentUser; } catch (e) {}
    if (!V || !V.listCustomerOrders || !u || u.isAnonymous) return null;
    if (Date.now() - cAt > 60000) { cAt = Date.now(); V.listCustomerOrders().then(function (r) { cList = (r && r.data && r.data.orders) || []; tick(); }, function () { cList = []; }); }
    if (!cList) return null;
    var ACT = { baru: 'Menunggu rider', diterima: 'Rider dalam perjalanan ke lokasi ambil', diambil: 'Barang dalam perjalanan kepada anda' };
    var a = cList.filter(function (o) { return ACT[o.status]; })[0];
    if (a) return { i: '📍', tone: 'ok', t: 'Pesanan #' + a.ref + ' sedang berjalan', s: ACT[a.status] + (a.riderName ? ' · ' + a.riderName : ''), b: 'Jejak', go: function () { location.href = 'customer-track.html?id=' + encodeURIComponent(a.id); } };
    var r = cList.filter(function (o) { return o.status === 'selesai' && !o.rated && Date.now() - o.createdAt < 3 * 864e5; })[0];
    if (r) return { i: '⭐', t: 'Bagaimana penghantaran #' + r.ref + '?', s: 'Penilaian anda membantu rider yang baik mendapat lebih banyak job.', b: 'Beri bintang', go: function () { location.href = 'customer-track.html?id=' + encodeURIComponent(r.id); } };
    return null;
  }

  function tick() {
    if (!ff('homeFokus')) return card(null);
    try { card(role === 'rider' ? rider() : role === 'vendor' ? vendor() : customer()); } catch (e) {}
  }
  function boot() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    tick(); setInterval(tick, 3000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { cAt = 0; tick(); } });
    /* Kemas UI: lazy-load gambar baharu & sembunyikan ikon gambar rosak (tidak mengubah sumber gambar) */
    var fix = function (img) { if (img.__mk) return; img.__mk = 1; if (!img.getAttribute('loading') && !img.closest('#mrkFk')) { img.loading = 'lazy'; img.decoding = 'async'; } if (img.complete && img.src && !img.naturalWidth) img.classList.add('mrk-broken'); else img.addEventListener('error', function () { img.classList.add('mrk-broken'); }, { once: true }); };
    if (ff('homeFokus')) {
      Array.prototype.forEach.call(document.images, fix);
      new MutationObserver(function (ms) { ms.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType !== 1) return; if (n.tagName === 'IMG') fix(n); else if (n.querySelectorAll) Array.prototype.forEach.call(n.querySelectorAll('img'), fix); }); }); }).observe(document.body, { childList: true, subtree: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
