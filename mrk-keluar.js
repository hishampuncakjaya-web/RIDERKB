/* MYRIDERKU — Back seperti app (paparan sahaja): di skrin utama, Back pertama tunjuk "Tekan Back sekali lagi untuk keluar"
   supaya app tidak tertutup secara tidak sengaja. Popup/langkah lain yang guna history.pushState terus berfungsi seperti biasa. */
(function (W, d) {
  'use strict';
  if (W.MRKKeluar) return;
  var t = null;
  function toast(m) {
    var e = d.getElementById('mkToast');
    if (!e) { e = d.createElement('div'); e.id = 'mkToast'; e.setAttribute('role', 'status');
      e.style.cssText = 'position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9900;background:#101828;color:#fff;font:600 14px/1.3 Inter,system-ui,sans-serif;padding:11px 16px;border-radius:999px;box-shadow:0 8px 24px rgba(16,24,40,.3);max-width:86vw;text-align:center;transition:opacity .2s';
      d.body.appendChild(e); }
    e.textContent = m; e.style.opacity = '1'; clearTimeout(t); t = setTimeout(function () { e.style.opacity = '0'; }, 2200);
  }
  // Keluar bermaksud keluar: tandakan niat keluar supaya halaman MYRIDERKU lain dalam sejarah (cth. app Rider yang dibuka lebih awal) terus melepasinya — lihat mrk-lancar.js
  function mark(on) { try { if (on) sessionStorage.setItem('mrkKeluar', String(Date.now())); else sessionStorage.removeItem('mrkKeluar'); } catch (e) {} }
  function arm() { try { if (history.state == null || history.state.mrkRoot) { history.replaceState({ mrkRoot: 1 }, ''); history.pushState({ mrkTop: 1 }, ''); } } catch (e) {} }
  W.addEventListener('popstate', function (e) {
    if (!(e.state && e.state.mrkRoot)) return;
    if (W.MRKKeluar.home && W.MRKKeluar.home()) { try { history.pushState({ mrkTop: 1 }, ''); } catch (x) {} return; }   // halaman boleh kembali ke skrin utama dahulu
    toast('Tekan Back sekali lagi untuk keluar'); mark(1);
    setTimeout(function () { try { if (history.state && history.state.mrkRoot) { mark(0); history.pushState({ mrkTop: 1 }, ''); } } catch (x) {} }, 2500);
  });
  W.MRKKeluar = { home: null, toast: toast, mark: mark };
  if (d.readyState === 'complete') arm(); else W.addEventListener('load', arm);
})(window, document);
