/* ‹ ⌂ Butang Kembali & Utama yang sama di semua halaman. Rupa: mrk-fon.css (.mrk-nv). Tanpa skrip ini pun kedua-duanya pautan biasa.
   Kembali = halaman MYRIDERKU sebelum ini (kekal kedudukan skrol); jika masuk terus daripada pautan luar, guna href.
   Utama   = app yang betul: ?as=rider|vendor, atau folder /r/ /v/ bagi app yang dipasang. */
(function (g, d) {
  'use strict';
  var as = (/[?&]as=(rider|vendor)\b/.exec(location.search) || [])[1] || { r: 'rider', v: 'vendor' }[(/\/([rv])\/[^\/]*$/.exec(location.pathname) || [])[1]] || '';
  var umum = /^(customer|index)\.html$/;
  function sedia() {
    var en = false; try { en = localStorage.getItem('mrk_lang') === 'en'; } catch (e) {}
    [].forEach.call(d.querySelectorAll('.mrk-nv .nv'), function (a) {
      if (as && umum.test(a.getAttribute('href'))) a.setAttribute('href', as + '.html');
      if (en) a.setAttribute('aria-label', a.classList.contains('nv-b') ? 'Back' : 'Home');
    });
  }
  function dalam() {   // datang daripada halaman MYRIDERKU yang lain?
    try { var r = d.referrer && new URL(d.referrer); return !!r && r.origin === location.origin && r.pathname !== location.pathname && history.length > 1; } catch (e) { return false; }
  }
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.mrk-nv .nv-b');
    if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || !dalam()) return;
    if (history.state && history.state.mrkTop) return;   // skrin utama app (mrk-keluar.js): terus ke href, bukan mesej "Tekan Back sekali lagi"
    e.preventDefault();
    var t = setTimeout(function () { location.href = a.href; }, 1500), siap = function () { clearTimeout(t); };   // jaring keselamatan: sejarah tidak bergerak
    g.addEventListener('pagehide', siap, { once: true }); g.addEventListener('popstate', siap, { once: true });
    history.back();
  });
  sedia(); g.addEventListener('load', sedia);   // sesetengah halaman menetapkan href sendiri semasa memuat
})(window, document);
