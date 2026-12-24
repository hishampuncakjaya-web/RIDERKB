/* ✨ App Hidup (suis appHidup) — lapisan animasi bersama untuk SEMUA app (melengkapi mrk-hidup.js "Suasana Hidup" Pelanggan: grid/carian/promo). Frontend sahaja; tiada data palsu; tiada sentuhan wang.
   - Kad/senarai muncul berperingkat (sekali sahaja bagi setiap item; lukis semula tidak mengulang animasi)
   - Butang membenam + getaran ringan (Android) bila ditekan
   - Rangka "shimmer" untuk teks Memuat…
   - Nombor statistik naik beranimasi (nilai akhir = data sebenar)
   - Denyut lembut: 🟢 Dibuka / BARU; pesanan baharu Vendor & job baharu Rider bercahaya (≤ 1 kelipan sesaat — selamat epilepsi)
   - App Pelanggan: baris kedai bergerak sendiri (berhenti bila disentuh) + giliran adil susunan kedai setiap lawatan
   - Konfeti bila pesanan selesai / lencana dikongsi
   Senarai pesanan, job, wallet & butang tindakan TIDAK bertukar kedudukan. Mati automatik: mod kurang gerakan / Penjimat Data. */
(function (g) {
  'use strict';
  var d = document, H = d.documentElement, on = false, seen = Object.create(null), visit = 0;
  /* Pilihan pengguna (localStorage mrk_anim): 'on' = sentiasa hidup walaupun telefon dalam Jimat Bateri / Alih keluar animasi;
     'off' = sentiasa mati; tiada = ikut tetapan telefon. */
  var pref = function () { try { return localStorage.getItem('mrk_anim'); } catch (e) { return null; } };
  var sysCalm = function () {
    try { if (g.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return true; } catch (e) {}
    var c = navigator.connection; return !!(c && c.saveData);
  };
  /* Keputusan Pengasas (Dis 2026): animasi app HIDUP secara lalai walaupun telefon dalam Jimat Bateri / Alih keluar animasi.
     Pengguna yang mahu kurang gerakan: ?animasi=off (disimpan). Animasi app lembut (≤ 1 kelipan sesaat). */
  var calm = function () { if (g.MRKLancar && MRKLancar.lite()) return true; return pref() === 'off'; };
  /** Buang peraturan CSS "@media (prefers-reduced-motion: reduce)" yang mematikan SEMUA animasi app (hanya bila pengguna pilih 'on'). */
  var unlock = function () {
    Array.prototype.forEach.call(d.styleSheets, function (sh) {
      var R; try { R = sh.cssRules; } catch (e) { return; }   // helaian luar (CDN) tidak boleh dibaca — abaikan
      for (var i = R.length - 1; i >= 0; i--) { var r = R[i]; if (r.media && /prefers-reduced-motion\s*:\s*reduce/.test(r.media.mediaText || r.conditionText || '')) try { sh.deleteRule(i); } catch (e) {} }
    });
  };
  try { var qa = new URLSearchParams(location.search).get('animasi'); if (qa === 'on' || qa === 'off') localStorage.setItem('mrk_anim', qa); else if (qa === 'auto') localStorage.removeItem('mrk_anim'); } catch (e) {}
  if (pref() !== 'off') { if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', unlock); else unlock(); g.addEventListener('load', unlock); }
  /** Pemberitahuan sekali: telefon mematikan animasi → tawar "Hidupkan animasi". */
  var hint = function () {
    return;   // tidak diperlukan lagi: animasi hidup secara lalai
    if (pref() || !sysCalm()) return; try { if (localStorage.getItem('mrk_anim_h')) return; localStorage.setItem('mrk_anim_h', '1'); } catch (e) { return; }
    var b = d.createElement('div'); b.setAttribute('role', 'status');
    b.style.cssText = 'position:fixed;left:12px;right:12px;bottom:84px;z-index:2147482000;background:#0F1B3D;color:#fff;border-radius:16px;padding:12px 14px;box-shadow:0 10px 30px rgba(0,0,0,.25);font:14px/1.4 system-ui,sans-serif';
    b.innerHTML = '<b>✨ Animasi app dimatikan oleh telefon</b><div style="opacity:.85;margin:2px 0 10px">Biasanya kerana Mod Jimat Bateri atau "Alih keluar animasi". Mahu app sentiasa hidup?</div><div style="display:flex;gap:8px"><button type="button" data-an="on" style="flex:1;border:0;border-radius:12px;padding:10px;background:#E8333F;color:#fff;font-weight:800">Hidupkan animasi</button><button type="button" data-an="x" style="flex:1;border:0;border-radius:12px;padding:10px;background:#334155;color:#fff">Biarkan</button></div>';
    b.onclick = function (e) { var t = e.target.closest('[data-an]'); if (!t) return; b.remove(); if (t.dataset.an === 'on') setPref('on'); };
    d.body.appendChild(b);
  };
  var setPref = function (v) { try { if (v) localStorage.setItem('mrk_anim', v); else localStorage.removeItem('mrk_anim'); } catch (e) {} location.reload(); };
  var ffCache = function () { try { var c = JSON.parse(sessionStorage.getItem('mrk_ff') || 'null'); if (c && Date.now() - c.at < 600000) return c.f || {}; } catch (e) {} return null; };
  var loadFF = function () {
    var c = ffCache(); if (c) return Promise.resolve(c);
    var V = g.MYRIDERKU_V81; if (!V || !V.featureFlags) return Promise.resolve({});
    return V.featureFlags().then(function (r) { var f = (r && r.data && r.data.flags) || {}; try { sessionStorage.setItem('mrk_ff', JSON.stringify({ at: Date.now(), f: f })); } catch (e) {} return f; }, function () { return {}; });
  };

  var CSS = '@keyframes hdUp{from{opacity:0;transform:translateY(14px) scale(.985)}to{opacity:1;transform:none}}'
    + '@keyframes hdBreath{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.6;transform:scale(1.06)}}'
    + '@keyframes hdGlow{0%,100%{box-shadow:0 0 0 0 rgba(232,51,63,.0),0 4px 14px rgba(15,27,61,.08)}50%{box-shadow:0 0 0 5px rgba(232,51,63,.28),0 6px 20px rgba(232,51,63,.22)}}'
    + '@keyframes hdShim{0%{background-position:-180px 0}100%{background-position:180px 0}}'
    + 'html.hd .hd-in{animation:hdUp .5s cubic-bezier(.2,.8,.2,1) both;animation-delay:var(--hd-d,0ms)}'
    + 'html.hd .hd-pulse{display:inline-block;animation:hdBreath 1.8s ease-in-out infinite}'
    + 'html.hd .hd-glow{animation:hdGlow 1.4s ease-in-out infinite}'
    + 'html.hd .hd-shim{color:transparent!important;background:linear-gradient(90deg,#eceff4 0,#f8f9fb 40px,#eceff4 80px);background-size:360px 100%;border-radius:8px;animation:hdShim 1.2s linear infinite}'
    + 'html.hd :is(button,.btn,.hbtn,a.ch-card,.mrp-row,.mpc-go,.mpc-chip,[role=button]):not(:disabled){transition:transform .12s ease,filter .12s ease}'
    + 'html.hd :is(button,.btn,.hbtn,a.ch-card,.mrp-row,.mpc-go,.mpc-chip,[role=button]):not(:disabled):active{transform:scale(.95);filter:brightness(.96)}'
    + 'html.hd .ch-row{scroll-behavior:smooth}'
    + '.hd-cf{position:fixed;inset:0;pointer-events:none;z-index:2147483000}';

  var SEL = '.card,.ch-card,article,.mrp-row,.mpc-card,.ps-it,.stat,.mh-shop,.order-compact';
  var keyOf = function (el) { return (el.dataset && (el.dataset.id || el.dataset.k)) || el.getAttribute('href') || (el.className + '|' + (el.textContent || '').replace(/\s+/g, ' ').slice(0, 70)); };
  var NUM = /^(RM\s?)?\d{1,3}(,?\d{3})*(\.\d{1,2})?$/;

  function countUp(el) {
    var t = (el.textContent || '').trim(); if (!NUM.test(t) || t.length > 14) return;
    var k = 'n|' + keyOf(el.parentNode || el) ; if (seen[k] === t) return; var first = seen[k] === undefined; seen[k] = t;
    if (!first) return;   // hanya kali pertama; kemas kini seterusnya terus papar nilai sebenar
    var rm = /^RM/.test(t), dec = (t.split('.')[1] || '').length, end = parseFloat(t.replace(/[^\d.]/g, '')); if (!isFinite(end) || end === 0) return;
    var t0 = performance.now(), dur = 700;
    var fmt = function (v) { var s = v.toFixed(dec); if (/,/.test(t)) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); return (rm ? t.match(/^RM\s?/)[0] : '') + s; };
    (function step(now) { var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3); if (el.textContent.trim() !== fmt(end * (p < 1 ? (e - 0.0000001) : 1)) && p < 1) el.textContent = fmt(end * e); if (p < 1) requestAnimationFrame(step); else el.textContent = t; })(t0);
  }

  function scan(root) {
    if (!on || !root || root.nodeType !== 1) return;
    var list = []; if (root.matches && root.matches(SEL)) list.push(root);
    root.querySelectorAll && list.push.apply(list, root.querySelectorAll(SEL));
    var i = 0;
    list.forEach(function (el) {
      if (el.closest('.mpc-s,.mrp-sheet,[role=dialog]') && !el.matches('.mpc-card')) return;
      var k = keyOf(el); if (seen['c|' + k]) return; seen['c|' + k] = 1;
      el.style.setProperty('--hd-d', Math.min(i++, 8) * 55 + 'ms'); el.classList.add('hd-in');
      el.addEventListener('animationend', function f(ev) { if (ev.animationName === 'hdUp') { el.classList.remove('hd-in'); el.removeEventListener('animationend', f); } });
    });
    root.querySelectorAll && root.querySelectorAll('.stat b,.kpi b,[data-count],.mpc-card b+div').forEach(countUp);
    // Denyut lembut untuk tanda status ringkas
    root.querySelectorAll && root.querySelectorAll('span,small,em,b,i,div').forEach(function (el) {
      if (el.children.length > 1) return; var t = (el.textContent || '').trim(); if (t.length > 44 || !t) return;
      if (/^🟢|^BARU$|^🔥/.test(t) && !el.classList.contains('hd-pulse')) { if (el.children.length === 0) el.classList.add('hd-pulse'); }
      if (/^(Memuat|Menyediakan|Loading)/.test(t) && el.children.length === 0) el.classList.add('hd-shim'); else el.classList.remove('hd-shim');
    });
    // Pesanan baharu (Vendor) & job baharu (Rider) bercahaya — kedudukan tidak berubah
    root.querySelectorAll && root.querySelectorAll('[data-a="acc"],[data-a="pok"]').forEach(function (b) { var c = b.closest('.card'); if (c) c.classList.add('hd-glow'); });
    var j = d.getElementById('jAcc'); if (j) j.classList.add('hd-glow');
    root.querySelectorAll && root.querySelectorAll('.ch-row').forEach(autoRow);
  }

  /* Baris kedai bergerak sendiri (App Pelanggan); berhenti 10 s selepas disentuh; hanya bila kelihatan */
  function autoRow(row) {
    if (row.dataset.hdA) return; row.dataset.hdA = '1';
    var touched = 0, vis = false;
    ['pointerdown', 'touchstart', 'wheel'].forEach(function (ev) { row.addEventListener(ev, function () { touched = Date.now(); }, { passive: true }); });
    if (g.IntersectionObserver) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; }, { threshold: .6 }).observe(row);
    var tick = setInterval(function () {
      if (!d.body.contains(row)) return clearInterval(tick);
      if (!on || !vis || d.hidden || Date.now() - touched < 10000 || row.scrollWidth <= row.clientWidth + 8) return;
      var c = row.firstElementChild, w = c ? c.getBoundingClientRect().width + 12 : 200;
      if (row.scrollLeft + row.clientWidth >= row.scrollWidth - 8) row.scrollTo({ left: 0, behavior: 'smooth' }); else row.scrollBy({ left: w, behavior: 'smooth' });
    }, 3800);
  }

  /* Giliran adil: kedai selepas `keep` teratas diputar ikut lawatan (setiap kedai dapat giliran di depan) */
  function rotate(arr, keep) {
    var f = ffCache(); if (!arr || arr.length < 3 || calm() || !(f && f.appHidup)) return arr;
    keep = Math.max(0, Math.min(keep || 0, arr.length)); var head = arr.slice(0, keep), rest = arr.slice(keep); if (rest.length < 2) return arr;
    var n = visit % rest.length; return head.concat(rest.slice(n), rest.slice(0, n));
  }

  function confetti() {
    if (!on) return;
    var c = d.createElement('canvas'), x = c.getContext('2d'); if (!x) return; c.className = 'hd-cf'; c.width = innerWidth; c.height = innerHeight; d.body.appendChild(c);
    var C = ['#E8333F', '#FFB020', '#22C55E', '#3B82F6', '#A855F7', '#F472B6'], P = [];
    for (var i = 0; i < 110; i++) P.push({ x: c.width / 2 + (Math.random() - .5) * 80, y: c.height * .35, vx: (Math.random() - .5) * 12, vy: -Math.random() * 11 - 4, r: Math.random() * 6 + 4, a: Math.random() * 6, c: C[i % C.length] });
    var t0 = performance.now();
    (function step(now) {
      var el = now - t0; x.clearRect(0, 0, c.width, c.height);
      P.forEach(function (p) { p.vy += .32; p.x += p.vx; p.y += p.vy; p.a += .2; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.globalAlpha = Math.max(0, 1 - el / 2200); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); });
      if (el < 2200) requestAnimationFrame(step); else c.remove();
    })(t0);
    try { navigator.vibrate && navigator.vibrate([20, 40, 20]); } catch (e) {}
  }

  var mo = null, q = [], raf = 0;
  function start() {
    if (on) return; on = true; H.classList.add('hd');
    try { visit = (+localStorage.getItem('mrk_hd_v') || 0) + 1; localStorage.setItem('mrk_hd_v', String(visit % 100000)); } catch (e) {}
    if (!d.getElementById('hdCss')) { var st = d.createElement('style'); st.id = 'hdCss'; st.textContent = CSS; d.head.appendChild(st); }
    d.addEventListener('pointerdown', function (e) { if (!on) return; var b = e.target.closest && e.target.closest('button,.btn,[role=button]'); if (b && !b.disabled) try { navigator.vibrate && navigator.vibrate(8); } catch (_) {} }, { passive: true });
    scan(d.body);
    mo = new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) q.push(n); }); }); if (!raf) raf = requestAnimationFrame(function () { raf = 0; var L = q.splice(0); L.forEach(function (n) { if (d.body.contains(n)) scan(n); }); }); });
    mo.observe(d.body, { childList: true, subtree: true });
  }
  function stop() { on = false; H.classList.remove('hd'); if (mo) mo.disconnect(); }
  g.addEventListener('mrk:lite', function () { if (on) stop(); });   // ⚡ Mod Lancar dikesan semasa digunakan
  function init() {
    if (calm()) { var f0 = ffCache(); if (f0 && f0.appHidup) hint(); else loadFF().then(function (f1) { if (f1.appHidup) hint(); }); return; }
    var f = ffCache(); if (f && f.appHidup) start();
    loadFF().then(function (f2) { if (f2.appHidup && !calm()) start(); else if (on) stop(); });
  }
  g.MRKAppHidup = { init: init, confetti: confetti, rotate: rotate, isOn: function () { return on; }, pref: pref, setPref: setPref };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', function () { setTimeout(init, 300); }); else setTimeout(init, 300);
})(window);
