/* ☰ Menu Laci MYRIDERKU — panel tersembunyi dari kiri. Boleh diguna semula oleh semua app.
   MRKLaci.mount({ host: elemen untuk butang ☰, title, sub, sections: [{ t: 'Akaun', items: [{ label, em, href | act, badge, soon, soonMsg, show() }] }] })
   Tutup: tekan luar panel, leret ke kiri, butang ✕, Escape, atau butang Back telefon. Tiada data rekaan; hanya pautan/fungsi sedia ada. */
(function (g, d) {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var css = '.lc-btn{display:inline-grid;place-items:center;width:42px;height:42px;border-radius:14px;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.12);color:#fff;font-size:22px;line-height:1;cursor:pointer;padding:0;margin:0 10px 0 0;vertical-align:middle;-webkit-tap-highlight-color:transparent}'
    + '.lc-btn:active{transform:scale(.94)}'
    + '.lc-ov{position:fixed;inset:0;z-index:2147480000;background:rgba(15,27,61,.45);opacity:0;pointer-events:none;transition:opacity .2s}'
    + '.lc-ov.on{opacity:1;pointer-events:auto}'
    + '.lc-p{position:fixed;top:0;bottom:0;left:0;z-index:2147480001;width:min(84vw,320px);background:#fff;color:#0F1B3D;box-shadow:8px 0 30px rgba(0,0,0,.25);transform:translateX(-105%);transition:transform .22s ease-out;display:flex;flex-direction:column;overscroll-behavior:contain;font-family:inherit}'
    + '.lc-p.on{transform:none}'
    + '.lc-h{background:linear-gradient(135deg,#9B0F24,#3A0710);color:#fff;padding:calc(18px + env(safe-area-inset-top)) 16px 16px;display:flex;align-items:center;gap:10px}'
    + '.lc-h b{display:block;font-size:17px}.lc-h small{opacity:.8;font-size:12.5px}.lc-h .lc-x{margin-left:auto;background:rgba(255,255,255,.15);border:0;color:#fff;width:36px;height:36px;border-radius:12px;font-size:18px;cursor:pointer}'
    + '.lc-b{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:6px 0 calc(16px + env(safe-area-inset-bottom))}'
    + '.lc-s{padding:12px 18px 4px;font-size:11.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#94A3B8}'
    + '.lc-i{display:flex;align-items:center;gap:14px;width:100%;padding:12px 18px;border:0;background:none;color:inherit;font:600 15px/1.2 inherit;text-align:left;text-decoration:none;cursor:pointer}'
    + 'a.lc-i,a.lc-i:visited,.lc-i span{color:#0F1B3D!important;font-weight:600!important}.lc-i .lc-g{color:#fff!important;font-weight:800!important}.lc-i:active{background:#F1F5F9}.lc-i .lc-e{width:36px;height:36px;border-radius:11px;background:#FEF2F2;display:grid;place-items:center;font-size:18px;flex:none}'
    + '.lc-i .lc-g{margin-left:auto;background:#DC2626;color:#fff;font-size:11px;font-weight:800;border-radius:99px;padding:2px 8px}'
    + '.lc-i.soon{opacity:.55}.lc-i.soon .lc-g{background:#64748B}'
    + '.lc-k{margin:8px 12px 2px;padding:2px 12px 12px;background:#FFF6F3;border:1px solid #F3C3B5;border-radius:14px;color:#2B1016;font-size:13.5px;line-height:1.45}.lc-k summary{cursor:pointer;font-weight:800;font-size:14.5px;min-height:44px;padding-top:12px;box-sizing:border-box}.lc-k p{margin:0 0 8px}'
    + '.lc-k .lc-cta{display:block;width:100%;box-sizing:border-box;text-align:center;border:0;border-radius:12px;padding:12px;background:#9B0F24;color:#fff!important;font:800 14px/1.2 inherit;text-decoration:none;cursor:pointer}'
    + '.lc-t{display:block;font-size:12.5px;font-weight:500;letter-spacing:0;text-transform:none;color:#64748B;margin-top:2px}'
    + 'body.lc-open .mrp-fab,body:has(#mrkSemak) .mrp-fab{display:none!important}';
  /* Mesej siap menu: Hook (tertutup) → Problem → Agitate → Relatable (dibuka) → Solution → CTA (item menu sedia ada). */
  var KISAH = {
    'Menu Pelanggan': { hook: ['Lapar tapi malas keluar? 🍱', 'Nak makan sedap tanpa beratur? 🤍', 'Hari ni sibuk sangat? 🏠'], par: 'Keluar sendiri makan masa dan tenaga, kadang-kadang sampai terlewat makan. Ramai yang rasa begini 🤍', sol: 'Pesan dari kedai tempatan, rider hantar ke pintu anda.', cta: ['Beli di Kedai', 'Hantar Barang'] },
    'Menu Rider': { hook: ['Dah sedia cari rezeki hari ni? 🛵', 'Masa lapang jangan terbiar 🤍', 'Jom mula dengan selamat 🛡️'], par: 'Menunggu tanpa tahu ada order atau tidak memang memenatkan, dan masa terus berlalu. Kita semua pernah rasa 🤍', sol: 'Buka senarai order dan pilih yang sesuai dengan anda.', cta: ['Terima Order', 'Tugas Aktif'] },
    'Menu Kedai': { hook: ['Ramai dah tahu kedai anda? 🏪', 'Masakan sedap patut dikenali 🍲', 'Nak jiran singgah lagi? 🤍'], par: 'Kedai yang jarang dikongsi mudah terlepas pandang, sedangkan modal dan tenaga sudah dicurahkan. Ramai peniaga rasa begini 🤍', sol: 'Kongsi pautan kedai anda kepada jiran dan pelanggan.', cta: ['Kongsi Kedai', 'Promosi'] }
  };
  var TAJUK = {
    'Pesanan': ['Nak apa hari ni? 🛍️', 'Semua urusan pesanan di sini'], 'Akaun': ['Butiran anda, anda yang jaga', 'Kemas sekali, senang kemudian'],
    'Ganjaran': ['Ada ganjaran menunggu? 🎁', 'Jangan biar peluang berlalu'], 'Alat': ['Perlu sedikit bantuan? ✨', 'Alat kecil, kerja jadi mudah'],
    'Tetapan': ['Selesakan ikut cara anda', 'Tak nak terlepas bunyi? 🔔'], 'Tetapan & Bantuan': ['Tersangkut? Kami ada 🤍', 'Selesakan ikut cara anda'],
    'Kerja': ['Rezeki hari ni di sini 🛵', 'Mula dari sini, hati-hati'], 'Wang': ['Semak dulu, hati tenang', 'Hasil usaha anda, jaga baik-baik'],
    'Prestasi & Ganjaran': ['Usaha anda patut dilihat 🏅', 'Sejauh mana dah maju?'], 'Kedai': ['Kedai anda, kebanggaan anda 🏪', 'Sikit usaha, jiran makin kenal'],
    'Akan datang': ['Belum dibuka lagi 🤍']
  };
  var pilih = function (k, a) { return g.MRKLembut && g.MRKLembut.pick ? g.MRKLembut.pick('lc' + k, a) : a[Math.floor(Math.random() * a.length)]; };
  var en = function () { try { return opts.sub === 'Menu Pelanggan' && g.localStorage.getItem('mrk_lang') === 'en'; } catch (e) { return false; } };
  function kisah() {
    var K = KISAH[opts.sub]; if (!K || en()) return '';
    var all = flat(), i = -1;
    K.cta.some(function (label) { return all.some(function (it, n) { if (it.label !== label || it.soon || (it.show && !it.show())) return false; i = n; return true; }); });
    if (i < 0) return '';
    var it = all[i], t = esc(it.label) + ' ›';
    return '<div class="lc-k"><details><summary>' + esc(pilih(opts.sub, K.hook)) + '</summary><p>' + esc(K.par) + '</p></details><p>' + esc(K.sol) + '</p>'
      + (it.href ? '<a class="lc-cta" data-li="' + i + '" href="' + esc(it.href) + '">' + t + '</a>' : '<button type="button" class="lc-cta" data-li="' + i + '">' + t + '</button>') + '</div>';
  }
  var st, ov, p, opts, isOpen = false;
  function build() {
    if (!st) { st = d.createElement('style'); st.textContent = css; d.head.appendChild(st); }
    if (p) return;
    ov = d.createElement('div'); ov.className = 'lc-ov';
    p = d.createElement('nav'); p.className = 'lc-p'; p.setAttribute('aria-label', 'Menu'); p.setAttribute('aria-hidden', 'true');
    d.body.appendChild(ov); d.body.appendChild(p);
    ov.addEventListener('click', close);
    ov.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });   // halaman belakang tidak bergerak semasa laci terbuka
    var sx = 0, sy = 0, dx = 0;
    p.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; dx = 0; }, { passive: true });
    p.addEventListener('touchmove', function (e) { var x = e.touches[0].clientX - sx, y = e.touches[0].clientY - sy; if (x < 0 && Math.abs(x) > Math.abs(y)) { dx = x; p.style.transition = 'none'; p.style.transform = 'translateX(' + x + 'px)'; } }, { passive: true });
    p.addEventListener('touchend', function () { p.style.transition = ''; p.style.transform = ''; if (dx < -70) close(); dx = 0; }, { passive: true });
    p.addEventListener('click', function (e) {
      var b = e.target.closest('[data-li]'); if (!b) return;
      if (b.dataset.li === 'x') return close();
      var it = flat()[+b.dataset.li]; if (!it) return;
      if (it.soon) { e.preventDefault(); toast(it.soonMsg || (it.label + ' akan datang.')); return; }
      if (it.act) { e.preventDefault(); close(true); setTimeout(function () { try { it.act(); } catch (x) { toast('Tidak dapat dibuka. Cuba lagi.'); } }, 230); return; }
      close(true);   // href: biar pautan berjalan
    });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen) close(); });
    g.addEventListener('popstate', function () { if (isOpen) close(true); });
  }
  function toast(t) { if (g.MRPro && MRPro.toast) MRPro.toast(t); else alert(t); }
  function flat() { var a = []; (opts.sections || []).forEach(function (s) { s.items.forEach(function (i) { a.push(i); }); }); return a; }
  function draw() {
    var n = 0, h = '<div class="lc-h"><div><b>' + esc(opts.title || 'MYRIDERKU') + '</b><small>' + esc(opts.sub || '') + '</small></div><button type="button" class="lc-x" data-li="x" aria-label="Tutup menu">✕</button></div><div class="lc-b">' + kisah();
    (opts.sections || []).forEach(function (s) {
      var rows = '';
      s.items.forEach(function (i) {
        var k = n++; if (i.show && !i.show()) return;
        var inner = '<span class="lc-e">' + esc(i.em || '•') + '</span><span>' + esc(i.label) + '</span>' + (i.soon ? '<span class="lc-g">Akan datang</span>' : i.badge ? '<span class="lc-g">' + esc(i.badge) + '</span>' : '');
        rows += i.href && !i.soon ? '<a class="lc-i" data-li="' + k + '" href="' + esc(i.href) + '">' + inner + '</a>' : '<button type="button" class="lc-i' + (i.soon ? ' soon' : '') + '" data-li="' + k + '">' + inner + '</button>';
      });
      var th = !en() && TAJUK[s.t];
      if (rows) h += '<div class="lc-s">' + esc(s.t) + (th ? '<span class="lc-t">' + esc(pilih(s.t, th)) + '</span>' : '') + '</div>' + rows;
    });
    p.innerHTML = h + '</div>';
  }
  function open() {
    if (!opts) return;
    build(); draw(); isOpen = true; d.body.classList.add('lc-open');
    ov.classList.add('on'); p.classList.add('on'); p.setAttribute('aria-hidden', 'false');
    try { history.pushState({ laci: 1 }, ''); } catch (e) {}
    var x = p.querySelector('.lc-x'); if (x) x.focus({ preventScroll: true });
  }
  function close(fromNav) {
    if (!isOpen) return; isOpen = false; d.body.classList.remove('lc-open');
    ov.classList.remove('on'); p.classList.remove('on'); p.setAttribute('aria-hidden', 'true');
    if (fromNav !== true) { try { if (history.state && history.state.laci) history.back(); } catch (e) {} }
  }
  g.MRKLaci = {
    ready: function () { return !!opts; },
    mount: function (o) {
      opts = o || {}; build(); d.body.classList.add('lc-on');
      if (o.host && !o.host.querySelector('.lc-btn')) {
        var b = d.createElement('button'); b.type = 'button'; b.className = 'lc-btn'; b.setAttribute('aria-label', 'Buka menu'); b.textContent = '☰';
        b.addEventListener('click', open); o.host.insertBefore(b, o.host.firstChild);
      }
    },
    open: open, close: close
  };
})(window, document);
