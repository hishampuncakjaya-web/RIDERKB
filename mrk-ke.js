/* MRKKe — pautan terus ke bahagian dalam app (dari panduan Jana Pendapatan dsb.).
   #ke=<id>     → tukar ke tab yang mengandungi elemen itu, skrol & sorot
   #tab=<nama>  → tukar tab (Vendor: order|menu|sales|more)
   #buka=<menu> → buka item menu app (cth. "Kongsi Kedai")
   App mendedahkan window.__mrkTab(t) dan window.__mrkBuka(label) (pulang true bila berjaya). Tiada data diubah. */
(function (g, d) {
  'use strict';
  var m = /^#(ke|tab|buka)=(.+)$/.exec(g.location.hash || ''); if (!m) return;
  var k = m[1], v = decodeURIComponent(m[2]), n = 0;
  var clear = function () { try { history.replaceState(null, '', g.location.pathname + g.location.search); } catch (e) {} };
  var flash = function (el) {
    try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { el.scrollIntoView(); }
    var o = el.style.outline, s = el.style.boxShadow; el.style.outline = '3px solid #F59E0B'; el.style.boxShadow = '0 0 0 8px rgba(245,158,11,.25)';
    setTimeout(function () { el.style.outline = o; el.style.boxShadow = s; }, 2600);
  };
  var tick = function () {
    if (++n > 40) return clear();                                       // ±16 saat, kemudian berhenti senyap
    var app = d.getElementById('app'); if (app && app.classList.contains('hide')) return setTimeout(tick, 400);
    if (k === 'tab') { if (g.__mrkTab && g.__mrkTab(v) !== false) return clear(); return setTimeout(tick, 400); }
    if (k === 'buka') { if (g.__mrkBuka && g.__mrkBuka(v)) return clear(); return setTimeout(tick, 400); }
    var el = d.getElementById(v); if (!el) return setTimeout(tick, 400);
    var p = el.closest('[data-p]'); if (p && p.classList.contains('hide') && g.__mrkTab) g.__mrkTab(p.getAttribute('data-p'));
    if (!el.offsetParent && n < 40) return setTimeout(tick, 400);
    flash(el); clear();
  };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', function () { setTimeout(tick, 600); }); else setTimeout(tick, 600);
})(window, document);
