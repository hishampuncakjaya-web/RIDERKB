/* 🔗 Kod Affiliate automatik pada SEMUA pautan yang dikongsi (kelulusan Pengasas 27 Dis 2026).
   Satu tempat sahaja: navigator.share, Salin, pautan WhatsApp/Telegram/Facebook/X/SMS/e-mel dan QR.
   - Kod milik akaun yang sedang log masuk (pembimbingMe). Tiada akaun = pautan biasa.
   - Pautan yang sudah ada ?ref= tidak diubah. Jejak, resit, bayaran & halaman Admin tidak disentuh.
   - Kadar, wallet dan syarat ganjaran TIDAK diubah: pelayan masih mengesahkan setiap rujukan.
   MRKRef.t(teks) → teks dengan pautan berkod · MRKRef.set(uid, kod) · MRKRef.keluar() */
(function (g, d) {
  'use strict';
  if (g.MRKRef) return;
  var K = 'mrk_kodku', admin = /\/(a\/|admin)/.test(location.pathname);
  var baca = function () { try { return JSON.parse(localStorage.getItem(K) || 'null') || {}; } catch (e) { return {}; } };
  var kod = function () { var c = admin ? '' : String(baca().c || ''); return /^[A-Z0-9]{4,16}$/.test(c) ? c : ''; };
  // Halaman yang membawa urusan peribadi / wang: jangan sentuh
  var SKIP = /\/(admin[\w-]*|track|jejak|customer-track|resit|cek|bayaran|bank|pengeluaran|pengesahan|repair|syif)(\.html)?$/i;
  var RE = /https?:\/\/(?:(?:(?:www\.)?myriderku\.com|riderkb-fe7e1\.(?:web\.app|firebaseapp\.com))(?!\.?[\w@:-])|myriderku-backend\.vercel\.app\/s\/)[^\s"'<>]*/gi;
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
  g.MRKKadSedia = function () { return kadP || (kadP = new Promise(function (ok, tak) { if (g.MRKKad) return ok(g.MRKKad); var s = d.createElement('script'); s.src = '/mrk-kad.js?v=3'; s.onload = function () { g.MRKKad ? ok(g.MRKKad) : tak(new Error('kad')); }; s.onerror = function () { kadP = null; s.remove(); tak(new Error('kad')); }; d.head.appendChild(s); })); };

  // Tangkap kod orang yang menjemput di mana-mana halaman (dituntut selepas log masuk)
  try { var m = /[?&]ref=([A-Za-z0-9]{4,16})/.exec(location.search); if (m && !admin) localStorage.setItem('mrk_ref', m[1].toUpperCase()); } catch (e) {}

  var n = g.navigator || {};
  try { if (n.share) { var asalS = n.share.bind(n); n.share = function (o) { try { if (o) { var c = {}; ['files', 'title', 'text', 'url'].forEach(function (k) { if (o[k] !== undefined) c[k] = o[k]; }); c.text = t(c.text); c.url = t(c.url); if (c.text === undefined) delete c.text; if (c.url === undefined) delete c.url; o = c; } } catch (e) {} return asalS(o); }; } } catch (e) {}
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
