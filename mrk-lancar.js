/* ⚡ Mod Lancar — pengesan automatik telefon/internet perlahan. Frontend sahaja, kos sifar, tiada data dihantar ke mana-mana.
   Bila perlahan: html.mrk-lite → animasi berulang & kesan berat (blur, parallax) dimatikan, peralihan dipendekkan (≤120 ms).
   Isyarat (diukur, bukan diteka): (1) kadar bingkai sebenar < 30 fps dua kali, (2) ≥ 6 tugas panjang dalam 5 s selepas halaman siap,
   (3) internet 2G/3G atau Penjimat Data. Bateri rendah / RAM TIDAK lagi dikira (animasi kekal). Keputusan diingati (sesi; 3 hari jika < 18 fps).
   Mod Lancar TIDAK mematikan semua gerakan: animasi masuk & peralihan kekal; hanya gelung berterusan dihentikan & blur dibuang.
   Dimuat awal dalam <head> supaya halaman seterusnya terus lancar tanpa tersekat. ?lancar=off matikan pengesan; ?lancar=on paksa hidup. */
(function (g) {
  'use strict';
  var d = document, H = d.documentElement, KEY = 'mrk_lite2', K3 = 'mrk_lite4', lite = false, why = '';
  try { sessionStorage.removeItem('mrk_lite'); localStorage.removeItem('mrk_lite3'); } catch (e) {}   // buang keputusan versi lama (terlalu sensitif)
  var ls = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } };
  var ss = function (k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } };
  try { var q = new URLSearchParams(location.search).get('lancar'); if (q === 'off' || q === 'on') ls('mrk_lancar', q); else if (q === 'auto') ls('mrk_lancar', null); } catch (e) {}
  var mode = ls('mrk_lancar');   // 'off' = jangan sesekali; 'on' = sentiasa; tiada = automatik

  var css = d.createElement('style'); css.id = 'mrk-lite-css';
  css.textContent = 'html.mrk-lite *,html.mrk-lite *::before,html.mrk-lite *::after{animation-iteration-count:2!important}'   /* gelung berterusan berhenti selepas 2 kitaran; animasi masuk & peralihan kekal */
    + 'html.mrk-lite *{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;background-attachment:scroll!important}'
    + 'html.mrk-lite .hd-cf{display:none!important}'
    /* Pengadang skrin tergelincir ke tepi (app pengguna sahaja; Admin dikecualikan kerana jadual lebar): kandungan lebih lebar dipotong,
       bukan melebarkan skrin. 'clip' tidak mencipta bekas skrol, jadi menu melekat (sticky) & skrol biasa kekal. */
    + (/admin/i.test(location.pathname) ? '' : 'html:root{overflow-x:hidden!important;max-width:100%}html:root body{overflow-x:clip!important;overflow-y:visible!important;max-width:100%;position:relative}');
  (d.head || H).appendChild(css);

  var on = function (r, simpan) {
    if (lite || mode === 'off') return; lite = true; why = r; H.classList.add('mrk-lite'); ss(KEY, r);
    if (simpan) ls(K3, String(Date.now()));
    try { g.dispatchEvent(new CustomEvent('mrk:lite', { detail: { why: r } })); } catch (e) {}
    if (d.body) note(); else d.addEventListener('DOMContentLoaded', note);
  };
  var note = function () {   // makluman kecil sekali sahaja (tidak menghalang)
    if (ls('mrk_lite_h')) return; ls('mrk_lite_h', '1');
    var b = d.createElement('div'); b.setAttribute('role', 'status');
    b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:90px;z-index:2147482000;background:#0F1B3D;color:#fff;border-radius:99px;padding:9px 16px;font:600 13px/1.3 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25);max-width:92vw;text-align:center;pointer-events:none';
    b.textContent = '⚡ Mod Lancar: animasi diringkaskan supaya app lebih pantas';
    d.body.appendChild(b); setTimeout(function () { b.remove(); }, 4000);
  };

  if (mode === 'on') on('pilihan pengguna');
  else if (mode !== 'off' && !/\/main(\.html)?$/.test(location.pathname)) {   // halaman permainan dikecualikan: permainan memang perlukan gerakan penuh
    if (ss(KEY)) on(ss(KEY));
    else if (+ls(K3) > Date.now() - 3 * 864e5) on('telefon perlahan (diingati)');
    else {
      var c = navigator.connection || {};
      if (c.saveData) on('Penjimat Data');
      else if (/^(slow-2g|2g|3g)$/.test(c.effectiveType || '')) on('internet perlahan');
      try { if (c.addEventListener) c.addEventListener('change', function () { if (c.saveData || /^(slow-2g|2g)$/.test(c.effectiveType || '')) on('internet perlahan'); }); } catch (e) {}
      /* Kadar bingkai sebenar: sampel 2 s selepas muat, kemudian setiap 15 s semasa halaman kelihatan. */
      var sample = function () {
        if (lite || d.hidden) return; var n = 0, t0 = 0, worst = 0, last = 0;
        var step = function (t) { if (!t0) { t0 = last = t; } else { worst = Math.max(worst, t - last); last = t; } n++; if (t - t0 < 2000) requestAnimationFrame(step); else { var fps = (n - 1) * 1000 / (t - t0); if (fps < 30 || worst > 400) { bad++; if (bad >= 2 || fps < 18) on('telefon perlahan (' + Math.round(fps) + ' fps)', fps < 18); } else bad = Math.max(0, bad - 1); } };
        requestAnimationFrame(step);
      }, bad = 0;
      g.addEventListener('load', function () { setTimeout(sample, 600); setInterval(sample, 15000); });
      g.addEventListener('load', function () { setTimeout(function () {   // abaikan beban awal memuat halaman (SDK, gambar)
        try { var lt = []; new PerformanceObserver(function (l) { var now = performance.now(); l.getEntries().forEach(function (e) { if (e.duration > 120) lt.push(now); }); lt = lt.filter(function (t) { return now - t < 5000; }); if (lt.length >= 6) on('telefon sibuk'); }).observe({ entryTypes: ['longtask'] }); } catch (e) {}
      }, 3000); });
    }
  }
  g.MRKLancar = { lite: function () { return lite; }, sebab: function () { return why; }, set: function (v) { ls('mrk_lancar', v || null); if (v !== 'on') { ls(K3, null); try { sessionStorage.removeItem(KEY); } catch (e) {} } location.reload(); } };
})(window);
