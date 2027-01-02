/* 🛟 Pengawal Skrol + Diagnosa (Dis 2026). Dimuat awal di semua 65 halaman (nama fail lama dikekalkan).
   (1) Pembuka kunci automatik: jika <html>/<body> dikunci (overflow:hidden / position:fixed / kelas myr-map-lock) TANPA pop-up,
       laci atau peta skrin penuh yang benar-benar terbuka, kunci dibuang supaya skrin boleh diskrol semula.
   (2) Diagnosa: buka mana-mana halaman sekali dengan ?diag=1 (disimpan; ?diag=0 untuk tutup). Panel kecil memaparkan apa yang
       menghalang skrol di telefon sebenar — untuk tangkapan skrin. Tiada data dihantar ke mana-mana.
   Mod Lancar lama telah digantung; API MRKLancar dikekalkan supaya kod lain tidak ralat. */
(function (g, d) {
  'use strict';
  try { ['mrk_lite', 'mrk_lite2'].forEach(function (k) { sessionStorage.removeItem(k); }); ['mrk_lite3', 'mrk_lite4', 'mrk_lancar'].forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {}
  try { d.documentElement.classList.remove('mrk-lite'); } catch (e) {}
  // 🚪 Keluar bermaksud keluar: jika pengguna baru memilih keluar (Back dua kali) dan Back membawanya ke halaman MYRIDERKU lain dalam sejarah, teruskan keluar.
  (function () {
    var fresh = function () { try { var k = +sessionStorage.getItem('mrkKeluar'); return k && Date.now() - k < 8000; } catch (e) { return false; } };
    var go = function () { try { sessionStorage.setItem('mrkKeluar', String(Date.now())); } catch (e) {} d.documentElement.style.visibility = 'hidden'; history.back();
      setTimeout(function () { d.documentElement.style.visibility = ''; try { sessionStorage.removeItem('mrkKeluar'); } catch (e) {} try { g.close(); } catch (e) {} }, 700); };
    var nt = ''; try { nt = (performance.getEntriesByType('navigation')[0] || {}).type || ''; } catch (e) {}
    if (fresh()) { if (nt === 'back_forward') go(); else try { sessionStorage.removeItem('mrkKeluar'); } catch (e) {} }
    g.addEventListener('pageshow', function (e) { if (e.persisted && fresh()) go(); });
  })();
  g.MRKLancar = { lite: function () { return false; }, sebab: function () { return ''; }, set: function () {} };
  var H = d.documentElement, log = [], unlocks = 0;
  var vis = function (el) { if (!el) return false; var s = getComputedStyle(el); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  var modalOpen = function () {
    var a = d.querySelectorAll('#mrkAlert:not(.hide),.mrp-ov,.lc-p.on,.myr-map-full,.myr-map-fs,#mapWrap.fs,.modal.on,.modal.show,[role=dialog]:not([hidden]),[aria-modal=true]');
    for (var i = 0; i < a.length; i++) if (vis(a[i])) return a[i];
    return null;
  };
  var guard = function () {
    var b = d.body; if (!b || modalOpen()) return;
    var fixed = false;
    if (H.style.overflow === 'hidden' || H.style.overflowY === 'hidden') { H.style.overflow = ''; H.style.overflowY = ''; fixed = true; }
    if (b.style.overflow === 'hidden' || b.style.overflowY === 'hidden') { b.style.overflow = ''; b.style.overflowY = ''; fixed = true; }
    if (b.style.position === 'fixed') { var y = -parseInt(b.style.top || '0', 10) || 0; b.style.position = ''; b.style.top = ''; b.style.width = ''; if (y) scrollTo(0, y); fixed = true; }
    if (b.classList.contains('myr-map-lock')) { b.classList.remove('myr-map-lock'); fixed = true; }
    /* Dikesan pada telefon sebenar (Dis 2026): <html> dikira overflow-y:hidden oleh CSS walaupun tiada pop-up → skrin tidak boleh diskrol.
       Paksa skrol menegak semula dengan gaya inline !important (pop-up yang menetapkan style.overflow='hidden' masih menggantikannya). */
    if (!H.style.overflow && !H.style.overflowY && getComputedStyle(H).overflowY === 'hidden') { H.style.setProperty('overflow-y', 'auto', 'important'); fixed = true; }
    if (fixed) { unlocks++; log.push(new Date().toLocaleTimeString() + ' kunci skrol dibuka'); }
  };
  setInterval(guard, 1200);
  d.addEventListener('visibilitychange', function () { if (!d.hidden) guard(); });
  d.addEventListener('touchstart', function () { setTimeout(guard, 50); }, { capture: true, passive: true });

  /* ---------- Diagnosa (hanya bila ?diag=1) ---------- */
  try { var q = new URLSearchParams(location.search).get('diag'); if (q === '1') localStorage.setItem('mrk_diag', '1'); else if (q === '0') localStorage.removeItem('mrk_diag'); } catch (e) {}
  var on = false; try { on = localStorage.getItem('mrk_diag') === '1'; } catch (e) {}
  if (!on) return;
  var errs = [], last = {}, tm = 0, tmPrev = 0, y0 = 0;
  g.addEventListener('error', function (e) { errs.push(String(e.message || e).slice(0, 90)); });
  g.addEventListener('unhandledrejection', function (e) { errs.push('janji: ' + String(e.reason && e.reason.message || e.reason).slice(0, 80)); });
  var desc = function (el) { if (!el || !el.tagName) return '-'; return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''); };
  var chain = function (el) {
    var out = []; for (var n = el; n && n.nodeType === 1 && out.length < 6; n = n.parentElement) {
      var s = getComputedStyle(n), f = [];
      if (s.touchAction !== 'auto') f.push('ta:' + s.touchAction);
      if (/hidden|auto|scroll|clip/.test(s.overflowY) && n !== H) f.push('oy:' + s.overflowY + (n.scrollHeight > n.clientHeight + 2 ? '↕' : ''));
      if (s.position === 'fixed') f.push('fixed');
      if (f.length) out.push(desc(n) + '[' + f.join(',') + ']');
    } return out.join(' › ') || '(tiada penghalang CSS)';
  };
  d.addEventListener('touchstart', function (e) { var t = e.touches[0]; var el = d.elementFromPoint(t.clientX, t.clientY); last = { at: desc(el), ch: chain(el) }; tm = 0; tmPrev = 0; y0 = scrollY; }, { capture: true, passive: true });
  d.addEventListener('touchmove', function (e) { tm++; setTimeout(function () { if (e.defaultPrevented) tmPrev++; }, 0); }, { capture: true, passive: true });
  d.addEventListener('touchend', function () { last.gerak = tm; last.dihalang = tmPrev; setTimeout(function () { last.dy = Math.round(scrollY - y0); draw(); }, 400); }, { capture: true, passive: true });
  var srcRules = function () {   // cari peraturan CSS yang mengenakan overflow pada <html>
    var out = [], walk = function (rules, src) { for (var i = 0; i < rules.length && out.length < 4; i++) { var x = rules[i];
      if (x.cssRules && !x.selectorText) { walk(x.cssRules, src); continue; }
      if (!x.selectorText || !/overflow/.test(x.style.cssText)) continue;
      var m = false; try { m = H.matches(x.selectorText); } catch (e) {}
      if (m) out.push(src + ' ' + x.selectorText.slice(0, 50) + '{' + x.style.cssText.replace(/\s+/g, '').slice(0, 50) + '}'); } };
    for (var j = 0; j < d.styleSheets.length; j++) { var sh = d.styleSheets[j]; try { walk(sh.cssRules, (sh.href || ('style#' + j + (sh.ownerNode && sh.ownerNode.id ? '.' + sh.ownerNode.id : ''))).split('/').pop().split('?')[0]); } catch (e) {} }
    return (out.join(' | ') || 'tiada') + ' · kelas html:"' + H.className + '"';
  };
  var box, draw = function () {
    if (!d.body) return;
    if (!box) {
      box = d.createElement('div'); box.id = 'mrkDiag';
      box.style.cssText = 'position:fixed;left:6px;right:6px;top:calc(6px + env(safe-area-inset-top));z-index:2147483647;background:rgba(15,27,61,.92);color:#fff;font:11px/1.35 ui-monospace,monospace;border-radius:10px;padding:8px 10px;max-height:46vh;overflow:auto;pointer-events:none;white-space:pre-wrap;word-break:break-all';
      d.body.appendChild(box);
    }
    var b = d.body, hs = getComputedStyle(H), bs = getComputedStyle(b), se = d.scrollingElement || H, m = modalOpen();
    var big = []; d.querySelectorAll('body *').forEach(function (el) { if (el === box || big.length > 3) return; var s = getComputedStyle(el); if (s.position !== 'fixed' || s.pointerEvents === 'none' || !vis(el)) return; var r = el.getBoundingClientRect(); if (r.width * r.height > innerWidth * innerHeight * 0.6) big.push(desc(el) + ' z' + s.zIndex); });
    var sw = 'tiada'; try { sw = navigator.serviceWorker && navigator.serviceWorker.controller ? 'aktif' : 'tiada'; } catch (e) {}
    box.textContent = '🩺 DIAGNOSA ' + (location.pathname.split('/').pop() || '/') + ' · SW ' + sw + ' · ' + new Date().toLocaleTimeString()
      + '\nhtml oy:' + hs.overflowY + ' ox:' + hs.overflowX + ' h:' + hs.height + ' inline:"' + (H.getAttribute('style') || '') + '"'
      + '\nbody oy:' + bs.overflowY + ' pos:' + bs.position + ' h:' + bs.height + ' ta:' + bs.touchAction + ' inline:"' + (b.getAttribute('style') || '').slice(0, 60) + '"'
      + '\nkelas body: ' + String(b.className).slice(0, 90)
      + '\nskrol: y=' + Math.round(scrollY) + ' / maks ' + (se.scrollHeight - innerHeight) + ' (tinggi ' + se.scrollHeight + ', skrin ' + innerHeight + ')'
      + '\npop-up terbuka: ' + (m ? desc(m) : 'tiada') + ' · lapisan penuh: ' + (big.join(', ') || 'tiada')
      + '\nsentuhan terakhir: ' + (last.at || '-') + ' gerak=' + (last.gerak || 0) + ' dihalang=' + (last.dihalang || 0) + ' dy=' + (last.dy == null ? '-' : last.dy)
      + '\nlaluan: ' + (last.ch || '-')
      + '\nkunci dibuka auto: ' + unlocks + (log.length ? ' (' + log.slice(-2).join('; ') + ')' : '')
      + '\nsumber kunci html: ' + srcRules()
      + '\nralat: ' + (errs.slice(-3).join(' | ') || 'tiada')
      + '\n(?diag=0 untuk tutup panel)';
  };
  setInterval(draw, 1500);
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', draw); else draw();
})(window, document);
