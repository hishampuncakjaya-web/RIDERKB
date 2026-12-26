/* Ikon terapung MYRIDERKU Wrapped di app Customer/Rider/Vendor — dipapar hanya bila suis Admin `wrapped` AKTIF.
   Dalam bulan Disember & Januari sahaja (musim Wrapped). Klik → wrapped.html?r=<peranan>. */
(function () {
  'use strict';
  var role = document.currentScript && document.currentScript.getAttribute('data-role') || 'customer';
  function go() {
    var m = new Date().getMonth(); if (m !== 11 && m !== 0) return;
    var V = window.MYRIDERKU_V81; if (!V || !V.featureFlags) return;
    V.featureFlags().then(function (r) {
      var f = r && r.data && r.data.flags; if (!f || !f.wrapped || document.getElementById('mrkWr')) return;
      var K = 'mrkWrSeen' + (new Date().getFullYear() - (m === 0 ? 1 : 0));   // dipapar sekali sahaja setiap musim; selepas itu kekal dalam menu Alat
      try { if (sessionStorage.getItem('mrkWrX') || localStorage.getItem(K)) return; localStorage.setItem(K, '1'); } catch (_) {}
      var y = new Date().getFullYear() - (m === 0 ? 1 : 0);
      /* 🎁 Ikon kecil terapung (tidak menolak kandungan) — cincin berputar + hadiah bergoyang; ✕ sembunyi untuk sesi ini */
      if (!document.getElementById('mrkWrCss')) { var c = document.createElement('style'); c.id = 'mrkWrCss';
        c.textContent = '#mrkWr{position:fixed;left:14px;bottom:calc(150px + env(safe-area-inset-bottom));z-index:9000;width:62px;height:62px;border-radius:50%;display:flex;align-items:center;justify-content:center;text-decoration:none;background:linear-gradient(135deg,#E8333F,#7A0A16);box-shadow:0 10px 24px rgba(211,18,42,.45);animation:wrFl 3.2s ease-in-out infinite}'
          + '#mrkWr:before{content:"";position:absolute;inset:-4px;border-radius:50%;background:conic-gradient(#FFD166,#E8333F,#FFD166,#fff,#FFD166);z-index:-1;animation:wrSp 3s linear infinite}'
          + '#mrkWr:after{content:"";position:absolute;inset:0;border-radius:50%;box-shadow:0 0 0 0 rgba(255,209,102,.7);animation:wrPu 2.2s ease-out infinite}'
          + '#mrkWr>span:first-child{font-size:30px;display:inline-block;animation:wrWg 2.6s ease-in-out infinite}'
          + '#mrkWr .y{position:absolute;bottom:-9px;left:50%;transform:translateX(-50%);background:#FFD166;color:#7A0A16;font:900 10.5px system-ui;padding:2px 7px;border-radius:99px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.2)}'
          + '#mrkWr .x{position:absolute;top:-6px;right:-6px;width:20px;height:20px;border-radius:50%;background:#0F1B3D;color:#fff;font:700 11px/20px system-ui;text-align:center;border:2px solid #fff}'
          + '@keyframes wrFl{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}@keyframes wrSp{to{transform:rotate(360deg)}}@keyframes wrPu{0%{box-shadow:0 0 0 0 rgba(255,209,102,.7)}100%{box-shadow:0 0 0 16px rgba(255,209,102,0)}}'
          + '@keyframes wrWg{0%,70%,100%{transform:rotate(0)}75%{transform:rotate(-14deg) scale(1.1)}85%{transform:rotate(12deg) scale(1.1)}}'
          + '@media (prefers-reduced-motion:reduce){#mrkWr,#mrkWr:before,#mrkWr:after,#mrkWr>span:first-child{animation:none}}';
        document.head.appendChild(c); }
      var a = document.createElement('a'); a.id = 'mrkWr'; a.href = 'wrapped.html?r=' + encodeURIComponent(role); a.setAttribute('aria-label', 'MYRIDERKU Wrapped ' + y + ' — imbas kembali tahun anda');
      a.innerHTML = '<span>🎁</span><span class="y">Wrapped ' + y + '</span><span class="x" role="button" aria-label="Sembunyikan">✕</span>';
      a.addEventListener('click', function (e) { if (e.target.closest('.x')) { e.preventDefault(); try { sessionStorage.setItem('mrkWrX', '1'); } catch (_) {} a.remove(); } });
      document.body.appendChild(a);
    }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(go, 1200); }); else setTimeout(go, 1200);
})();
