/* 🔗 Kod Affiliate automatik pada SEMUA pautan yang dikongsi (kelulusan Pengasas 27 Dis 2026).
   Satu tempat sahaja: navigator.share, Salin, pautan WhatsApp/Telegram/Facebook/X/SMS/e-mel dan QR.
   - Kod milik akaun yang sedang log masuk (pembimbingMe). Tiada akaun = pautan biasa.
   - Pautan yang sudah ada ?ref= tidak diubah. Jejak, resit, bayaran & halaman Admin tidak disentuh.
   - Kadar, wallet dan syarat ganjaran TIDAK diubah: pelayan masih mengesahkan setiap rujukan.
   MRKRef.t(teks) → teks dengan pautan berkod · MRKRef.set(uid, kod) · MRKRef.keluar() */
(function (g, d) {
  'use strict';
  if (g.MRKRef) return;
  /* 🏠 Satu alamat rasmi: pelawat BAHARU yang datang melalui pautan/QR lama (riderkb-fe7e1…) dibawa ke halaman yang sama di myriderku.com.
     Hanya jika tiada apa-apa tersimpan di alamat lama: pengguna yang sudah log masuk, app yang dipasang dan halaman Admin tidak diganggu. */
  try {
    if (/^riderkb-fe7e1\.(web\.app|firebaseapp\.com)$/.test(location.hostname) && g.top === g && !localStorage.length && !/\/(a\/|admin|repair|cek|bayaran)/.test(location.pathname)
      && navigator.standalone !== true && !(g.matchMedia && matchMedia('(display-mode: standalone),(display-mode: fullscreen),(display-mode: minimal-ui)').matches)) {
      location.replace('https://myriderku.com' + location.pathname + location.search + location.hash);
    }
  } catch (e) {}
  var K = 'mrk_kodku', admin = /\/(a\/|admin)/.test(location.pathname);
  var baca = function () { try { return JSON.parse(localStorage.getItem(K) || 'null') || {}; } catch (e) { return {}; } };
  var kod = function () { var c = admin ? '' : String(baca().c || ''); return /^[A-Z0-9]{4,16}$/.test(c) ? c : ''; };
  // Halaman yang membawa urusan peribadi / wang: jangan sentuh
  var SKIP = /\/(admin[\w-]*|track|jejak|customer-track|resit|cek|bayaran|bank|pengeluaran|pengesahan|repair|syif)(\.html)?$/i;
  var RE = /https?:\/\/(?:(?:(?:www\.)?myriderku\.com|riderkb-fe7e1\.(?:web\.app|firebaseapp\.com))(?!\.?[\w@:-])|myriderku-backend\.vercel\.app\/s\/|kedai\.myriderku\.com\/(?!(?:k|r|api)(?![\w-]))(?=\w))[^\s"'<>]*/gi;
  function satu(u, c) {
    var ekor = (/[).,!;:*_~\]]+$/.exec(u) || [''])[0], x = ekor ? u.slice(0, -ekor.length) : u;
    var h = x.indexOf('#'), hash = h < 0 ? '' : x.slice(h); if (h >= 0) x = x.slice(0, h);
    var q = x.indexOf('?'), laluan = (q < 0 ? x : x.slice(0, q)).replace(/^https?:\/\/[^\/]+/i, '');
    if (/[?&]ref=[A-Za-z0-9]/.test(x) || SKIP.test(laluan) || /\.(png|jpe?g|webp|svg|js|css|json|xml|txt|mp4|webm)$/i.test(laluan) || /^\/a\//.test(laluan)) return u;
    if (!laluan) x += '/';
    return x + (q < 0 ? '?' : /[?&]$/.test(x) ? '' : '&') + 'ref=' + c + hash + ekor;
  }
  function t(s) { var c = kod(); return c && typeof s === 'string' && s ? s.replace(RE, function (u) { return satu(u, c); }) : s; }
  // Pautan kongsi (wa.me dsb.): kod dimasukkan dalam nilai text= / u= / url= / body= / quote=
  var KONGSI = /^(https?:\/\/(wa\.me|api\.whatsapp\.com|(www\.)?t\.me|telegram\.me|(www\.|m\.)?facebook\.com\/(sharer|dialog)|(www\.)?twitter\.com|x\.com)|whatsapp:|mailto:|sms:)/i;
  function pautan(h) {
    if (!h || !KONGSI.test(h) || !kod()) return h;
    return h.replace(/([?&](?:text|u|url|body|quote)=)([^&#]*)/g, function (m, k, v) { var a; try { a = decodeURIComponent(v); } catch (e) { return m; } var b = t(a); return b === a ? m : k + encodeURIComponent(b); });
  }
  g.MRKRef = { t: t, pautan: pautan, kod: kod,
    set: function (uid, c, r) { c = String(c || '').toUpperCase(); if (uid && /^[A-Z0-9]{4,16}$/.test(c)) try { localStorage.setItem(K, JSON.stringify({ u: uid, c: c, r: r || 'customer' })); } catch (e) {} },
    untuk: function (uid) { var x = baca(); return x.u === uid ? x.c || '' : ''; },
    lupa: function (r) { if ((baca().r || 'customer') === (r || 'customer')) try { localStorage.removeItem(K); } catch (e) {} } };

  /* 🏆 Enjin kad dimuat bila perlu sahaja */
  var kadP = null;
  g.MRKKadSedia = function () { return kadP || (kadP = new Promise(function (ok, tak) { if (g.MRKKad) return ok(g.MRKKad); var s = d.createElement('script'); s.src = '/mrk-kad.js?v=4'; s.onload = function () { g.MRKKad ? ok(g.MRKKad) : tak(new Error('kad')); }; s.onerror = function () { kadP = null; s.remove(); tak(new Error('kad')); }; d.head.appendChild(s); })); };

  /* 📲 Satu app, satu ikon: selepas "Install" ditekan, telefon perlu masa menyiapkannya. Ketikan kedua dalam 3 minit tidak memasang salinan lagi. */
  try {
    var B = g.BeforeInstallPromptEvent && g.BeforeInstallPromptEvent.prototype, asalP = B && B.prompt, KP = 'mrk_psg_' + ((/\/([crva])\//.exec(location.pathname) || [])[1] || 'x');
    var tunggu = function () {
      var e = d.getElementById('mrkPasang') || d.createElement('div'), en = false; try { en = localStorage.getItem('mrk_lang') === 'en'; } catch (x) {} e.id = 'mrkPasang'; e.setAttribute('role', 'status');
      e.style.cssText = 'position:fixed;left:12px;right:12px;top:calc(12px + env(safe-area-inset-top));z-index:2147483600;background:#14213D;color:#fff;border-radius:16px;padding:13px 16px;font:700 14.5px/1.45 Inter,system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.35)';
      e.textContent = en ? '⏳ Your app is being installed. Please wait about a minute, then check your home screen 🤍' : '⏳ App anda sedang dipasang. Tunggu kira-kira seminit, kemudian lihat di skrin utama ya 🤍';
      d.body.appendChild(e); clearTimeout(tunggu.t); tunggu.t = setTimeout(function () { e.remove(); }, 9000);
    };
    if (asalP) B.prompt = function () {
      var ev = this, lalu = 0; try { lalu = Date.now() - (+localStorage.getItem(KP) || 0); } catch (x) { lalu = 9e9; }
      if (lalu >= 0 && lalu < 18e4) { tunggu(); return Promise.resolve({ outcome: 'dismissed' }); }
      var r = asalP.apply(ev, arguments);
      try { ev.userChoice.then(function (c) { if (c && c.outcome === 'accepted') { try { localStorage.setItem(KP, Date.now()); } catch (x) {} tunggu(); } }, function () {}); } catch (x) {}
      return r;
    };
  } catch (e) {}

  // Tangkap kod orang yang menjemput di mana-mana halaman (dituntut selepas log masuk)
  try { var m = /[?&]ref=([A-Za-z0-9]{4,16})/.exec(location.search); if (m && !admin) localStorage.setItem('mrk_ref', m[1].toUpperCase()); } catch (e) {}

  var n = g.navigator || {};
  /* Facebook, Instagram & TikTok membuang ayat bila GAMBAR dikongsi: salin ayat dahulu dan tunjuk cara tampal. */
  function nota() {
    try { var e = d.getElementById('mrkTampal') || d.createElement('div'), en = localStorage.getItem('mrk_lang') === 'en'; e.id = 'mrkTampal'; e.setAttribute('role', 'status');
      e.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:2147483000;background:#14213D;color:#fff;border-radius:16px;padding:13px 16px;font:700 14.5px/1.45 Inter,system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.35)';
      e.textContent = en ? '✅ Caption & link copied. If the text box is empty (Facebook, Instagram), long-press it and tap Paste 🤍' : '✅ Ayat & pautan sudah disalin. Jika kotak tulisan kosong (Facebook, Instagram), tekan lama di situ → Tampal 🤍';
      e.onclick = function () { e.remove(); }; d.body.appendChild(e); clearTimeout(nota.t); nota.t = setTimeout(function () { e.remove(); }, 15000); } catch (x) {}
  }
  function salinDulu(o) {
    if (!o || !o.files || !o.files.length || !o.text || !n.clipboard || !n.clipboard.writeText) return null;
    var tx = o.text + (o.url && o.text.indexOf(o.url) < 0 ? '\n' + o.url : ''), p;
    try { p = n.clipboard.writeText(tx).then(nota, function () {}); } catch (e) { return null; }
    if (/iPhone|iPad|iPod/i.test(n.userAgent || '')) return null;   // iOS: kongsi mesti serta-merta selepas ketikan
    return Promise.race([p, new Promise(function (r) { setTimeout(r, 400); })]).then(function () { return asalS(o); });
  }
  var asalS; try { if (n.share) { asalS = n.share.bind(n); n.share = function (o) { try { if (o) { var c = {}; ['files', 'title', 'text', 'url'].forEach(function (k) { if (o[k] !== undefined) c[k] = o[k]; }); c.text = t(c.text); c.url = t(c.url); if (c.text === undefined) delete c.text; if (c.url === undefined) delete c.url; o = c; } } catch (e) {} return salinDulu(o) || asalS(o); }; } } catch (e) {}
  try { if (n.clipboard && n.clipboard.writeText) { var asalC = n.clipboard.writeText.bind(n.clipboard); n.clipboard.writeText = function (s) { return asalC(t(s)); }; } } catch (e) {}
  try { var asalO = g.open; g.open = function (u) { var a = [].slice.call(arguments); if (typeof u === 'string') a[0] = pautan(u); return asalO.apply(g, a); }; } catch (e) {}
  var klik = function (e) { var a = e.target && e.target.closest && e.target.closest('a[href]'); if (!a) return; var h = a.getAttribute('href'), b = pautan(h); if (b !== h) a.setAttribute('href', b); };
  g.addEventListener('click', klik, true); g.addEventListener('click', klik);   // sebelum & selepas pengendali halaman (ada yang menukar href semasa ditekan)

  // QR: pautan MYRIDERKU dalam QR turut membawa kod (QR bayaran tidak sepadan, tidak disentuh)
  try {
    var Q = g.qrcode, bungkus = function (f) { return typeof f !== 'function' || typeof Proxy !== 'function' ? f : new Proxy(f, { apply: function (fn, th, ar) { var q = fn.apply(th, ar); if (q && q.addData && !q._r) { var ad = q.addData; q._r = 1; q.addData = function (s) { var x = [].slice.call(arguments); x[0] = t(s); return ad.apply(q, x); }; } return q; } }); };
    if (Q) Q = bungkus(Q);
    Object.defineProperty(g, 'qrcode', { configurable: true, enumerable: true, get: function () { return Q; }, set: function (v) { Q = bungkus(v); } });
  } catch (e) {}
})(window, document);
