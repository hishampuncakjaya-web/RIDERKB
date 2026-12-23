/* Banner MYRIDERKU Wrapped di app Customer/Rider/Vendor — dipapar hanya bila suis Admin `wrapped` AKTIF.
   Dalam bulan Disember & Januari sahaja (musim Wrapped). Klik → wrapped.html?r=<peranan>. */
(function () {
  'use strict';
  var role = document.currentScript && document.currentScript.getAttribute('data-role') || 'customer';
  function go() {
    var m = new Date().getMonth(); if (m !== 11 && m !== 0) return;
    var V = window.MYRIDERKU_V81; if (!V || !V.featureFlags) return;
    V.featureFlags().then(function (r) {
      var f = r && r.data && r.data.flags; if (!f || !f.wrapped || document.getElementById('mrkWr')) return;
      var g = document.getElementById('proGrid'); if (!g || !g.parentNode) return;
      var y = new Date().getFullYear() - (m === 0 ? 1 : 0);
      var a = document.createElement('a'); a.id = 'mrkWr'; a.href = 'wrapped.html?r=' + encodeURIComponent(role);
      a.style.cssText = 'display:flex;align-items:center;gap:12px;margin:12px 0;padding:14px 16px;border-radius:20px;text-decoration:none;color:#fff;background:linear-gradient(135deg,#D3122A,#7A0A16 60%,#2A0A12);box-shadow:0 10px 24px rgba(211,18,42,.25)';
      a.innerHTML = '<span style="font-size:30px">🎁</span><span style="flex:1"><b style="display:block;font-size:16px;color:#fff">MYRIDERKU Wrapped ' + y + '</b><span style="font-size:13px;color:#FFE1D8">Imbas kembali tahun anda &amp; kongsi kad anda</span></span><span style="font-weight:900;color:#FFD166">Lihat ›</span>';
      g.parentNode.insertBefore(a, g);
    }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(go, 1200); }); else setTimeout(go, 1200);
})();
