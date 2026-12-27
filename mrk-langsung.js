/* MYRIDERKU — Laman utama HIDUP (frontend sahaja, data SEBENAR sahaja):
   1) 🎨 Hero ikut waktu MYT (pagi / tengah hari / petang / malam) + animasi rider di jalan, matahari/bulan, makanan terapung.
   2) 🟢 Buka Sekarang: kedai yang benar-benar buka (suis kedai + waktu berniaga + cuti), gambar kedai, promo sebenar → terus ke kedai.
   3) 🍽️ Galeri Menu Sebenar: gambar produk Cloudinary yang dimuat naik Vendor (TIADA harga dipapar; Base64 lama tidak dimuat turun).
   Data kosong → bahagian disembunyikan (tiada data rekaan). Hormat 'kurang animasi' (prefers-reduced-motion). */
(function (g, d) {
  'use strict';
  var CFG = g.RKB_CFG || {}, DB = (CFG.firebase && CFG.firebase.databaseURL || '').replace(/\/$/, '');
  var EN = function () { return !!(g.MRKLang && g.MRKLang.lang() === 'en'); };
  var RM = function () { try { return g.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var HTTPS = /^https:\/\/[^\s"'<>]+$/;
  var get = function (p, q) { return fetch(DB + '/' + p + '.json' + (q || ''), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); };
  var shuffle = function (a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  var initials = function (n) { return String(n || '?').trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join('').toUpperCase(); };
  var CAT_EN = { 'Makanan & Minuman': 'Food & Drinks', 'Runcit & Mini Mart': 'Groceries', 'Kesihatan & Farmasi': 'Health & Pharmacy', 'Kecantikan & Penjagaan Diri': 'Beauty & Care', 'Fesyen & Pakaian': 'Fashion', 'Elektronik & Telefon': 'Electronics', 'Hardware & Perkakasan': 'Hardware', 'Automotif & Alat Ganti': 'Automotive', 'Servis & Pembaikan': 'Services & Repairs', 'Dobi & Cucian': 'Laundry', 'Hadiah & Bunga': 'Gifts & Flowers', 'Pertanian & Hasil Kampung': 'Farm Produce', 'Lain-lain': 'Others' };

  /* ---------- 1) Hero ikut waktu ---------- */
  function slot(now) { var h = new Date((now || Date.now()) + 8 * 3600e3).getUTCHours(); return h >= 5 && h < 11 ? 'pagi' : h < 15 ? 'tghari' : h < 19 ? 'petang' : 'malam'; }
  var SKY = { pagi: '🌅', tghari: '☀️', petang: '🌇', malam: '🌙' };
  var FOOD = { pagi: ['☕', '🥐', '🍳', '🍙'], tghari: ['🍛', '🥤', '🍜', '🍱'], petang: ['🧋', '🍩', '🍌', '🍢'], malam: ['🍔', '🍕', '🌯', '🍲'] };
  function hero(el) {
    if (!el) return; var s = slot();
    el.classList.add('lv-hero', 't-' + s);
    if (el.querySelector('.lv-scene')) return;
    var sc = d.createElement('div'); sc.className = 'lv-scene'; sc.setAttribute('aria-hidden', 'true');
    sc.innerHTML = '<span class="lv-sky">' + SKY[s] + '</span>' + FOOD[s].map(function (f, i) { return '<span class="lv-fd" style="left:' + (8 + i * 23) + '%;animation-delay:' + (i * 1.7) + 's">' + f + '</span>'; }).join('')
      + '<div class="lv-road"><i></i></div><span class="lv-rider"><span>🛵</span><b>📦</b></span>';
    el.insertBefore(sc, el.firstChild);
  }

  /* ---------- Data kedai (cache sesi 3 minit) ---------- */
  var shopsP = null;
  function shops() {
    if (shopsP) return shopsP;
    try { var c = JSON.parse(sessionStorage.getItem('mrk_vs') || 'null'); if (c && Date.now() - c.at < 180000) return (shopsP = Promise.resolve(c.v)); } catch (e) {}
    var W = g.MRKWaktu, fakeDb = { ref: function (p) { return { once: function () { return get(p).then(function (v) { return { val: function () { return v; } }; }); } }; } };
    shopsP = Promise.all([get('vshops'), W ? W.load(fakeDb).catch(function () {}) : null]).then(function (r) {
      var all = r[0] || {}, out = {};
      Object.keys(all).forEach(function (u) { var s = all[u]; if (!s || typeof s !== 'object' || s.suspended === true || !s.name) return;
        out[u] = { name: String(s.name).slice(0, 60), cat: s.cat || '', promo: s.promo ? String(s.promo).slice(0, 40) : '', open: s.open === true, jam: s.jam, cuti: s.cuti, coverV: s.coverV || '', thumb: HTTPS.test(s.thumb || '') ? s.thumb : '' }; });
      if (W) W.apply(out);
      try { sessionStorage.setItem('mrk_vs', JSON.stringify({ at: Date.now(), v: out })); } catch (e) {}
      return out;
    });
    return shopsP;
  }
  function cover(u, s) {
    if (s.coverV) { var a = (CFG.apiUrl || '').replace(/\/$/, ''); if (a) return a + '/api/req/shopCover?u=' + encodeURIComponent(u) + '&v=' + encodeURIComponent(s.coverV); }
    return s.thumb || '';
  }
  var link = function (u) { return 'customer-shop.html?kedai=' + encodeURIComponent(u); };

  /* Marquee: trek digandakan untuk gelung lancar; berhenti bila disentuh / hover; kurang animasi → skrol biasa. */
  function marquee(items, secs) {
    var one = items.join(''), anim = !RM() && items.length >= 3;
    return '<div class="lv-mq' + (anim ? ' run' : '') + '"><div class="lv-tr" style="animation-duration:' + secs + 's">' + one + (anim ? one.replace(/<a /g, '<a tabindex="-1" aria-hidden="true" ') : '') + '</div></div>';
  }
  function countUp(el, n) {
    if (RM()) { el.textContent = n; return; } var t0 = 0, dur = 900;
    var step = function (t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  /* ---------- 2) Buka Sekarang ---------- */
  function buka(sec, chipBox) {
    if (!sec || !DB) return Promise.resolve(0);
    return shops().then(function (S) {
      var open = Object.keys(S).filter(function (u) { return S[u].open; });
      if (!open.length) return 0;
      open = shuffle(open).sort(function (a, b) { return (cover(b, S[b]) ? 1 : 0) - (cover(a, S[a]) ? 1 : 0); }).slice(0, 14);
      var en = EN(), n = Object.keys(S).filter(function (u) { return S[u].open; }).length;
      var cards = open.map(function (u) {
        var s = S[u], c = cover(u, s), cat = en ? (CAT_EN[s.cat] || s.cat) : s.cat;
        return '<a class="lv-shop" href="' + link(u) + '" data-noi18n><span class="lv-cv">' + (c ? '<img src="' + esc(c) + '" alt="" loading="lazy" decoding="async" onerror="this.remove()">' : '') + '<em>' + esc(initials(s.name)) + '</em><span class="lv-on">● ' + (en ? 'Open' : 'Buka') + '</span></span>'
          + '<b>' + esc(s.name) + '</b><small>' + esc(cat || '') + '</small>' + (s.promo ? '<span class="lv-pr">🏷️ ' + esc(s.promo) + '</span>' : '') + '</a>';
      });
      sec.querySelector('.wrap').innerHTML = '<div class="lv-hd"><div><h3><span class="lv-dot"></span>' + (en ? 'Open now' : 'Buka sekarang') + '</h3><p class="sub" data-noi18n><b class="lv-n">' + n + '</b> ' + (en ? (n === 1 ? 'shop is open right now near you' : 'shops are open right now') : 'kedai sedang buka sekarang') + '</p></div><a class="lnk" href="customer-shop.html">' + (en ? 'See all ›' : 'Lihat semua ›') + '</a></div>'
        + marquee(cards, Math.max(18, cards.length * 4));
      sec.hidden = false; countUp(sec.querySelector('.lv-n'), n);
      if (chipBox) { chipBox.innerHTML = '<a class="lv-chip" href="#bukaNow" data-noi18n><span class="lv-dot"></span>' + n + ' ' + (en ? (n === 1 ? 'shop open now' : 'shops open now') : 'kedai buka sekarang') + '</a>'; chipBox.hidden = false; }
      return n;
    }).catch(function () { return 0; });
  }

  /* ---------- 3) Galeri Menu Sebenar (dimuat bila hampir kelihatan) ---------- */
  function galeri(sec) {
    if (!sec || !DB) return;
    var run = function () {
      shops().then(function (S) {
        var U = shuffle(Object.keys(S).filter(function (u) { return S[u].open && (S[u].thumb || S[u].coverV); })).slice(0, 5);
        return Promise.all(U.map(function (u) {
          return get('vmenu/' + u, '?shallow=true').then(function (keys) {
            var ids = shuffle(Object.keys(keys || {}).filter(function (k) { return /^[A-Za-z0-9_-]{1,64}$/.test(k); })).slice(0, 3);
            return Promise.all(ids.map(function (id) {
              var b = 'vmenu/' + u + '/' + id + '/';
              return Promise.all([get(b + 'n'), get(b + 'on'), get(b + 'imageUrls/0').then(function (x) { return x || get(b + 'img/0'); })]).then(function (r) {
                return r[1] !== false && typeof r[0] === 'string' && HTTPS.test(String(r[2] || '')) ? { u: u, n: r[0].slice(0, 40), img: r[2] } : null;
              }).catch(function () { return null; });
            }));
          }).catch(function () { return []; });
        })).then(function (L) {
          var items = shuffle([].concat.apply([], L).filter(Boolean)); if (items.length < 3) return;
          var en = EN(), cards = items.map(function (x) { return '<a class="lv-it" href="' + link(x.u) + '" data-noi18n><img src="' + esc(x.img) + '" alt="' + esc(x.n) + '" loading="lazy" decoding="async" onerror="this.parentNode.remove()"><b>' + esc(x.n) + '</b><small>' + esc(S[x.u].name) + '</small></a>'; });
          sec.querySelector('.wrap').innerHTML = '<div class="lv-hd"><div><h3>🍽️ ' + (en ? 'What locals are selling today' : 'Apa dijual orang tempatan hari ini') + '</h3><p class="sub">' + (en ? 'Real photos uploaded by our shops. Tap to order.' : 'Gambar sebenar dimuat naik oleh kedai kami. Tekan untuk pesan.') + '</p></div></div>' + marquee(cards, Math.max(22, cards.length * 3.5));
          sec.hidden = false;
        });
      }).catch(function () {});
    };
    if (!('IntersectionObserver' in g)) return run();
    var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); run(); } }, { rootMargin: '600px 0px' });
    io.observe(sec.nextElementSibling || sec.parentNode);   /* elemen hidden tidak pernah 'intersect' → perhati jiran yang kelihatan */
  }

  /* ---------- Muncul semasa skrol ---------- */
  function reveal() {
    if (RM() || !('IntersectionObserver' in g)) return;
    var els = d.querySelectorAll('.sec .wrap > *'); if (!els.length) return;
    d.documentElement.classList.add('lv-rv');
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('lv-in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (e) { e.classList.add('lv-w'); if (e.getBoundingClientRect().top < innerHeight) e.classList.add('lv-in'); io.observe(e); });
  }

  function mount() {
    hero(d.getElementById('utama'));
    buka(d.getElementById('bukaNow'), d.getElementById('lvNowChip'));
    galeri(d.getElementById('galeriMenu'));
    reveal();
  }
  g.MRKLangsung = { mount: mount, slot: slot, shops: shops };
})(window, document);
