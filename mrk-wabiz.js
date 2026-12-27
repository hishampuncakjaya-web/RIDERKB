/* 💼 Halaman Admin sahaja: pautan wa.me dibuka terus dalam WhatsApp Business (Android), supaya pengguna menerima mesej
   daripada nombor syarikat, bukan nombor peribadi. Business tiada dalam telefon → pautan wa.me biasa dibuka seperti asal.
   iPhone & komputer tidak membenarkan laman memilih app, jadi pautan asal dikekalkan. */
(function (g) {
  'use strict';
  function niat(href) {
    var u; try { u = new URL(href); } catch (e) { return null; }
    var n = u.hostname === 'wa.me' ? u.pathname.replace(/\D/g, '') : ''; if (!n) return null;   // tanpa nombor = kongsi biasa
    var t = u.searchParams.get('text');
    return 'intent://send/?phone=' + n + (t ? '&text=' + encodeURIComponent(t) : '') + '#Intent;scheme=whatsapp;package=com.whatsapp.w4b;S.browser_fallback_url=' + encodeURIComponent(u.href) + ';end';
  }
  g.MRKWaBiz = { niat: niat, buka: function (x) { location.href = x; } };
  if (!/Android/i.test(navigator.userAgent)) return;
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="wa.me/"]'); if (!a || e.defaultPrevented) return;
    var x = niat(a.href); if (!x) return;
    e.preventDefault(); g.MRKWaBiz.buka(x);
  });
})(window);
