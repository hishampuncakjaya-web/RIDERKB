/* MYRIDERKU — Laman utama Customer gaya app penghantaran (carian, kategori, kedai berdekatan).
   Data sebenar sahaja: kedai dari /vshops (baca awam), jarak dari lokasi pengguna (mrk-loc / GPS).
   Tiada kiraan rider palsu, tiada kedai contoh. Jika tiada kedai, bahagian itu jujur menyatakannya. */
(function () {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var SV = function (p, n) { return '<svg viewBox="0 0 24 24" width="' + (n || 22) + '" height="' + (n || 22) + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var IC = {
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    pin: '<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    tag: '<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    arrow: '<path d="M9 6l6 6-6 6"/>',
    store: '<path d="M3 9l1.5-5h15L21 9M3 9v11h18V9M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M9 20v-6h6v6"/>'
  };
  /* Kategori sama seperti customer-shop.html (nama penuh dihantar sebagai ?cat=) */
  var CATS = [
    ['Makanan & Minuman', 'Makanan', '#fff1e6', '#d9480f', '<path d="M7 2v8a2 2 0 0 0 2 2v10M5 2v6M9 2v6M17 2c-2 1.5-3 4-3 7v4h3v9"/>'],
    ['Runcit & Mini Mart', 'Runcit', '#F7F0E9', '#7A0B1A', '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.6 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 7H6"/>'],
    ['Kesihatan & Farmasi', 'Farmasi', '#e8f3ff', '#1c64c8', '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/>'],
    ['Pertanian & Hasil Kampung', 'Kampung', '#F7EFE5', '#7D1422', '<path d="M5 21c0-9 6-15 16-16-1 10-7 16-16 16z"/><path d="M5 21l8-8"/>'],
    ['Fesyen & Pakaian', 'Fesyen', '#fdeef5', '#b8326b', '<path d="M8 3l-5 3 2 5 3-1v11h8V10l3 1 2-5-5-3a4 4 0 0 1-8 0z"/>'],
    ['Kecantikan & Penjagaan Diri', 'Kecantikan', '#f6efff', '#7a3fc4', '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>'],
    ['Elektronik & Telefon', 'Elektronik', '#eef1f6', '#334155', '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>'],
    ['Hadiah & Bunga', 'Hadiah', '#fff6dd', '#b7791f', '<rect x="3" y="8" width="18" height="5" rx="1"/><path d="M5 13v8h14v-8M12 8v13M12 8S10 3 7.5 4.5 9 8 12 8zM12 8s2-5 4.5-3.5S15 8 12 8z"/>'],
    ['Servis & Pembaikan', 'Servis', '#eaf6f6', '#0f766e', '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>'],
    ['Semua', 'Semua', '#f1f5f9', '#0d1b2e', '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>']
  ];
  var hav = function (a, b) { var R = 6371, r = Math.PI / 180, dl = (b[0] - a[0]) * r, dg = (b[1] - a[1]) * r, x = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dg / 2) * Math.sin(dg / 2); return 2 * R * Math.asin(Math.sqrt(x)); };
  var initials = function (n) { return String(n || '?').replace(/[^\p{L}\p{N} ]/gu, '').trim().split(/\s+/).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase() || 'K'; };
  var coverUrl = function (u, s) {
    try { if (s && s.coverV && window.MYRIDERKU_V81 && MYRIDERKU_V81.fnUrl) return MYRIDERKU_V81.fnUrl('shopCover') + '?u=' + encodeURIComponent(u) + '&v=' + encodeURIComponent(s.coverV); } catch (_) {}
    return s && /^https:\/\//.test(s.thumb || '') ? s.thumb : '';
  };
  function myPos() {
    var L = window.MRKLoc && MRKLoc.get(); if (L && L.lat != null) return [+L.lat, +L.lng];
    try { var g = JSON.parse(localStorage.getItem('rkb-geo') || 'null'); if (g && g.length === 2) return [+g[0], +g[1]]; } catch (_) {}
    return null;
  }
  var NEAR_KM = 40;   // kedai dalam radius ini dikira "berdekatan"

  function css() {
    if (document.getElementById('chCss')) return;
    var st = document.createElement('style'); st.id = 'chCss';
    st.textContent = [
      '#cHome,#cNear{margin:12px 16px 0;font-family:inherit}',
      '#cHome .ch-search{display:flex;align-items:center;gap:10px;background:#fff;border:1.5px solid #e2e8f0;border-radius:16px;padding:4px 6px 4px 14px;box-shadow:0 6px 18px rgba(13,27,46,.07)}',
      '#cHome .ch-search svg{color:#64748b;flex:0 0 auto}',
      '#cHome .ch-search input{flex:1;border:0!important;outline:0;background:transparent!important;font:inherit;font-size:16px;padding:11px 0!important;margin:0!important;color:#0d1b2e;box-shadow:none!important;min-width:0}',
      '#cHome .ch-search button{border:0;background:#D3122A;color:#fff;font:inherit;font-weight:800;font-size:14px;border-radius:12px;padding:10px 14px;cursor:pointer}',
      '#cHome .ch-cats{display:grid;grid-template-columns:repeat(5,1fr);gap:10px 6px;margin-top:14px}',
      '#cHome .ch-cat{display:flex;flex-direction:column;align-items:center;gap:6px;text-decoration:none;color:#0d1b2e;font-size:12px;font-weight:700;text-align:center;line-height:1.2}',
      '#cHome .ch-cat i{width:52px;height:52px;border-radius:18px;display:grid;place-items:center;box-shadow:inset 0 0 0 1px rgba(13,27,46,.05);transition:transform .15s}',
      '#cHome .ch-cat:active i{transform:scale(.94)}',
      '#cNear .ch-h{display:flex;justify-content:space-between;align-items:flex-end;margin:16px 0 8px}',
      '#cNear .ch-h b{font-size:18px;font-weight:900;color:#0d1b2e}',
      '#cNear .ch-h small{display:block;font-size:12.5px;color:#64748b;font-weight:600;margin-top:2px}',
      '#cNear .ch-h a{color:#7A0B1A;font-weight:800;font-size:13.5px;text-decoration:none;white-space:nowrap}',
      '#cNear .ch-row{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding:2px 2px 10px;margin:0 -2px;-webkit-overflow-scrolling:touch;scrollbar-width:none}',
      '#cNear .ch-row::-webkit-scrollbar{display:none}',
      '#cNear .ch-card{flex:0 0 72%;max-width:260px;scroll-snap-align:start;background:#fff;border-radius:18px;overflow:hidden;text-decoration:none;color:#0d1b2e;box-shadow:0 6px 20px rgba(13,27,46,.09);border:1px solid #edf1f5;display:block}',
      '#cNear .ch-cov{position:relative;height:118px;background:linear-gradient(135deg,#6B0F1B,#22050A);display:grid;place-items:center}',
      '#cNear .ch-cov img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}',
      '#cNear .ch-cov img+.ch-mono{display:none}',
      '#cNear .ch-mono{color:#fff;font-size:34px;font-weight:900;letter-spacing:1px;opacity:.9}',
      '#cNear .ch-pr{position:absolute;left:8px;bottom:8px;z-index:1;background:#f97316;color:#fff;font-size:11.5px;font-weight:800;border-radius:8px;padding:4px 8px;max-width:85%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '#cNear .ch-bd{padding:10px 12px 12px}',
      '#cNear .ch-nm{font-weight:900;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '#cNear .ch-mt{display:flex;gap:10px;align-items:center;color:#64748b;font-size:12.5px;font-weight:600;margin-top:4px;white-space:nowrap;overflow:hidden}',
      '#cNear .ch-mt span{display:inline-flex;align-items:center;gap:3px}',
      '#cNear .ch-mt .st{color:#d97706}',
      '#cNear .ch-empty{background:#fff;border:1px dashed #cbd5e1;border-radius:18px;padding:16px;text-align:center;color:#475569;font-size:14px;line-height:1.5}',
      '#cNear .ch-empty a{display:inline-block;margin-top:8px;color:#7A0B1A;font-weight:800;text-decoration:none}',
      '#cNear .ch-sk{flex:0 0 72%;max-width:260px;height:180px;border-radius:18px;background:linear-gradient(90deg,#eef2f6 25%,#f8fafc 50%,#eef2f6 75%);background-size:200% 100%;animation:chSk 1.2s infinite}',
      '@keyframes chSk{to{background-position:-200% 0}}',
      '.ch-sec{margin:18px 16px 0;font-size:18px;font-weight:900;color:#0d1b2e}',
      '.ch-sec small{display:block;font-size:12.5px;color:#64748b;font-weight:600;margin-top:2px}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function drawTop(root) {
    root.innerHTML = '<form class="ch-search" role="search" action="customer-shop.html">' + SV(IC.search, 20) +
      '<input name="q" placeholder="Cari kedai, makanan atau barang…" aria-label="Cari kedai, makanan atau barang" autocomplete="off" enterkeyhint="search"><button type="submit">Cari</button></form>' +
      '<div class="ch-cats">' + CATS.map(function (c) {
        return '<a class="ch-cat" href="customer-shop.html' + (c[0] === 'Semua' ? '' : '?cat=' + encodeURIComponent(c[0])) + '"><i style="background:' + c[2] + ';color:' + c[3] + '">' + SV(c[4], 26) + '</i>' + esc(c[1]) + '</a>';
      }).join('') + '</div>';
    root.querySelector('form').addEventListener('submit', function (e) {
      var v = root.querySelector('input').value.trim(); e.preventDefault();
      location.href = 'customer-shop.html' + (v ? '?q=' + encodeURIComponent(v) : '');
    });
  }

  var SHOPS = null;
  function card(u, s, km) {
    var url = coverUrl(u, s), eta = km == null ? null : Math.round((+s.prepMin >= 3 && +s.prepMin <= 90 ? +s.prepMin : 15) + km * 3);   // ⏱️ Masa Sedia sebenar kedai bila ada
    var rate = s.rating && s.rating.count ? '<span class="st">★ ' + (+s.rating.avg).toFixed(1) + '</span>' : '<span>Baharu</span>';
    return '<a class="ch-card" href="customer-shop.html?kedai=' + encodeURIComponent(u) + '"><div class="ch-cov">' +
      (url ? '<img src="' + esc(url) + '" alt="" loading="lazy" decoding="async" onerror="this.remove()">' : '') +
      '<span class="ch-mono">' + esc(initials(s.name)) + '</span>' + (s.promo ? '<span class="ch-pr">' + esc(String(s.promo).slice(0, 34)) + '</span>' : '') + '</div>' +
      '<div class="ch-bd"><div class="ch-nm">' + esc(s.name || 'Kedai') + '</div><div class="ch-mt">' + rate +
      (km != null ? '<span>' + SV(IC.pin, 13) + ' ' + km.toFixed(1) + ' km</span>' : '') +
      (eta != null ? '<span>' + SV(IC.clock, 13) + ' ' + eta + ' min</span>' : '<span>' + esc(String(s.cat || 'Kedai').split(' & ')[0]) + '</span>') +
      '</div></div></a>';
  }
  function drawNear(root) {
    var me = myPos(), L = window.MRKLoc && MRKLoc.get(), place = L && (L.city || L.district || L.state);
    if (SHOPS == null) { root.innerHTML = '<div class="ch-h"><div><b>Kedai berdekatan</b></div></div><div class="ch-row"><div class="ch-sk"></div><div class="ch-sk"></div></div>'; return; }
    var all = Object.keys(SHOPS).map(function (u) { var s = SHOPS[u] || {}; var km = me && s.lat != null && s.lng != null ? hav(me, [+s.lat, +s.lng]) : null; return [u, s, km]; })
      .filter(function (x) { return x[1].name && x[1].open; });
    var near = me ? all.filter(function (x) { return x[2] != null && x[2] <= NEAR_KM; }).sort(function (a, b) { return a[2] - b[2]; })
      : all.sort(function (a, b) { return ((b[1].rating && b[1].rating.avg) || 0) - ((a[1].rating && a[1].rating.avg) || 0); });
    if (window.MRKAppHidup) near = MRKAppHidup.rotate(near, me ? 3 : 0);   // ✨ giliran adil (3 terdekat kekal di depan)
    var title = me ? 'Kedai berdekatan' + (place ? ' ' + esc(place) : '') : 'Kedai dibuka sekarang';
    var sub = me ? 'Dibuka sekarang · disusun ikut jarak' : 'Tetapkan lokasi untuk lihat jarak';
    var h = '<div class="ch-h"><div><b>' + title + '</b><small>' + sub + '</small></div><a href="customer-shop.html">Lihat semua ›</a></div>';
    if (near.length) h += '<div class="ch-row">' + near.slice(0, 12).map(function (x) { return card(x[0], x[1], x[2]); }).join('') + '</div>';
    else h += '<div class="ch-empty">' + (me ? 'Belum ada kedai yang dibuka dalam ' + NEAR_KM + ' km dari ' + (place ? esc(place) : 'lokasi anda') + '.' : 'Tiada kedai dibuka buat masa ini.') +
      '<br>Anda masih boleh guna <b>Hantar Barang</b> di bawah.<br><a href="vendor.html">Kenal peniaga tempatan? Jemput mereka sertai ›</a></div>';
    var shown = {}; near.slice(0, 4).forEach(function (x) { shown[x[0]] = 1; });   // elak ulang kedai yang sudah kelihatan
    var promos = all.filter(function (x) { return x[1].promo && !shown[x[0]] && (!me || (x[2] != null && x[2] <= NEAR_KM)); }).slice(0, 8);
    if (window.MRKAppHidup) promos = MRKAppHidup.rotate(promos, 0);
    if (promos.length) h += '<div class="ch-h"><div><b>' + SV(IC.tag, 16) + ' Promosi kedai</b><small>Tawaran sebenar daripada peniaga</small></div></div><div class="ch-row">' +
      promos.map(function (x) { return card(x[0], x[1], x[2]); }).join('') + '</div>';
    root.innerHTML = h;
  }

  function load(root) {
    var go = function () {
      if (!window.RKB || !RKB.db) { SHOPS = {}; drawNear(root); return; }
      var p = RKB.ensureGuestAuth ? Promise.resolve(RKB.ensureGuestAuth()).catch(function () {}) : Promise.resolve();
      p.then(function () { return RKB.db.ref('vshops').once('value'); })
        .then(function (s) { var all = s.val() || {}; SHOPS = {}; Object.keys(all).forEach(function (k) { if (all[k] && all[k].suspended !== true) SHOPS[k] = all[k]; }); drawNear(root); })
        .catch(function () { SHOPS = {}; root.innerHTML = '<div class="ch-empty">Tak dapat memuatkan senarai kedai. <a href="customer-shop.html">Buka Kedai ›</a></div>'; });
    };
    go();
  }

  function init() {
    var top = document.getElementById('cHome'), near = document.getElementById('cNear');
    if (!top && !near) return;
    css();
    if (top) drawTop(top);
    if (near) { drawNear(near); load(near); if (window.MRKLoc) MRKLoc.onChange(function () { drawNear(near); }); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  /* show(shops): lukis semula dengan senarai kedai yang diberi (digunakan oleh ujian UI) */
  window.MRKHome = { init: init, show: function (sh) { SHOPS = sh || {}; var n = document.getElementById('cNear'); if (n) drawNear(n); } };
})();
