/* MYRIDERKU — 🗺️ Peta Kedai Buka Sekarang (suis petaKedai). Pin = kedai SEBENAR yang buka (suis kedai + waktu berniaga + cuti,
   kedai digantung dikecualikan oleh pemanggil). Tekan pin → kad ringkas → buka kedai. Tiada data rekaan; kedai tanpa lokasi tidak dipin. */
(function (g, d) {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ok = function (s) { var a = +s.lat, b = +s.lng; return s && s.open === true && s.suspended !== true && Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180 && (a || b); };
  function css() {
    if (d.getElementById('pkCss')) return; var s = d.createElement('style'); s.id = 'pkCss';
    s.textContent = '.pk-ov{position:fixed;inset:0;z-index:9998;background:#fff;display:flex;flex-direction:column}.pk-hd{display:flex;align-items:center;gap:10px;padding:12px 14px;background:#D3122A;color:#fff;font:800 16px system-ui}'
      + '.pk-hd button{margin-left:auto;border:0;border-radius:12px;padding:10px 14px;background:rgba(0,0,0,.25);color:#fff;font:800 14px system-ui;cursor:pointer}.pk-map{flex:1;min-height:0}'
      + '.pk-card{position:absolute;left:12px;right:12px;bottom:16px;z-index:1000;background:#fff;border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.25);padding:12px 14px;display:flex;align-items:center;gap:12px;font:14px system-ui;color:#14213d}'
      + '.pk-card b{display:block;font-size:16px}.pk-card small{color:#5f6b7f}.pk-card button{margin-left:auto;flex:0 0 auto;border:0;border-radius:12px;padding:12px 16px;background:#D3122A;color:#fff;font:800 14px system-ui;cursor:pointer}'
      + '.pk-pin{width:34px;height:34px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#16a34a;border:3px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center}'
      + '.pk-pin span{transform:rotate(45deg);font-size:15px}.pk-me{width:16px;height:16px;border-radius:50%;background:#1d4ed8;border:3px solid #fff;box-shadow:0 0 0 6px rgba(29,78,216,.25)}.pk-empty{padding:20px;font:15px system-ui;color:#14213d}';
    d.head.appendChild(s);
  }
  var ICON = { 'Makanan & Minuman': '🍛', 'Runcit & Mini Mart': '🛒', 'Kesihatan & Farmasi': '💊', 'Kecantikan & Penjagaan Diri': '💄', 'Fesyen & Pakaian': '👕', 'Elektronik & Telefon': '📱', 'Hardware & Perkakasan': '🔧', 'Automotif & Alat Ganti': '🚗', 'Servis & Pembaikan': '🛠️', 'Dobi & Cucian': '🧺', 'Hadiah & Bunga': '🎁', 'Pertanian & Hasil Kampung': '🌾' };
  /** Senarai kedai layak dipin (untuk ujian & kiraan butang). */
  function list(shops) { return Object.keys(shops || {}).filter(function (u) { return ok(shops[u]); }).map(function (u) { return [u, shops[u]]; }); }
  /**
   * Buka peta skrin penuh. loadLeaflet() → Promise (fungsi sedia ada app). me = [lat,lng] atau null. pick(u) buka kedai.
   */
  function open(shops, opt) {
    opt = opt || {}; css();
    var L0 = list(shops), ov = d.createElement('div'); ov.className = 'pk-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Peta kedai buka sekarang');
    ov.innerHTML = '<div class="pk-hd">🗺️ <span>Peta kedai buka sekarang · ' + L0.length + '</span><button type="button" class="pk-x">Tutup</button></div><div class="pk-map" id="pkMap"></div>';
    d.body.appendChild(ov); var close = function () { ov.remove(); d.removeEventListener('keydown', esc_); };
    var esc_ = function (e) { if (e.key === 'Escape') close(); }; d.addEventListener('keydown', esc_);
    ov.querySelector('.pk-x').onclick = close; ov.querySelector('.pk-x').focus();
    if (!L0.length) { ov.querySelector('.pk-map').innerHTML = '<div class="pk-empty">Tiada kedai berlokasi yang buka sekarang. Cuba lagi kemudian.</div>'; return ov; }
    (opt.loadLeaflet ? opt.loadLeaflet() : Promise.resolve()).then(function () {
      var L = g.L; if (!L || !L.map) throw new Error('peta');
      var m = L.map(ov.querySelector('.pk-map'), { zoomControl: true }); L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m);
      var pts = [], card = null;
      L0.forEach(function (x) {
        var u = x[0], s = x[1], ll = [+s.lat, +s.lng]; pts.push(ll);
        var mk = L.marker(ll, { title: s.name, alt: s.name, keyboard: true, icon: L.divIcon({ className: '', iconSize: [34, 34], iconAnchor: [17, 34], html: '<div class="pk-pin"><span>' + (ICON[s.cat] || '🏪') + '</span></div>' }) }).addTo(m);
        mk.on('click', function () {
          if (card) card.remove(); card = d.createElement('div'); card.className = 'pk-card';
          var km = opt.me ? (opt.dist ? opt.dist(opt.me, ll) : null) : null;
          card.innerHTML = '<div><b>' + esc(s.name) + '</b><small>' + esc(s.cat || '') + (km != null ? ' · ' + km.toFixed(1) + ' km' : '') + (s.promo ? ' · 🏷️ ' + esc(String(s.promo).slice(0, 30)) : '') + '</small></div><button type="button">Buka kedai ›</button>';
          card.querySelector('button').onclick = function () { close(); if (opt.pick) opt.pick(u); };
          ov.appendChild(card); card.querySelector('button').focus();
        });
      });
      if (opt.me) { L.marker(opt.me, { icon: L.divIcon({ className: '', iconSize: [16, 16], iconAnchor: [8, 8], html: '<div class="pk-me"></div>' }), title: 'Lokasi anda' }).addTo(m); pts.push(opt.me); }
      if (pts.length === 1) m.setView(pts[0], 15); else m.fitBounds(pts, { padding: [40, 40], maxZoom: 16 });
      setTimeout(function () { m.invalidateSize(); }, 80);
      ov._map = m;
    }).catch(function () { ov.querySelector('.pk-map').innerHTML = '<div class="pk-empty">Peta tidak dapat dimuatkan. Semak internet dan cuba lagi.</div>'; });
    return ov;
  }
  g.MRKPeta = { open: open, list: list };
})(window, document);
