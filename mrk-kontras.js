/* MYRIDERKU — Penjaga kontras (paparan sahaja, tiada perubahan fungsi/data).
   Lapisan CSS lama kadang-kadang memberi teks cerah di atas kad putih (tema gelap) atau sebaliknya.
   Skrip ini mengukur warna teks & latar sebenar; jika nisbah kontras terlalu rendah (< 2.2 → gelap/cerah penuh; < 3.2 → kelabu jelas),
   ia tukar warna teks itu sahaja kepada gelap (#101828) atau cerah (#F2F4F7) ikut latar. */
(function () {
  'use strict';
  var d = document, busy = false, t = null;
  function lum(c) {
    var m = c && c.match(/[\d.]+/g); if (!m) return null;
    var a = m.length > 3 ? +m[3] : 1;
    function f(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    return { l: 0.2126 * f(+m[0]) + 0.7152 * f(+m[1]) + 0.0722 * f(+m[2]), a: a };
  }
  function bgOf(e) {
    for (var n = e; n && n.nodeType === 1; n = n.parentElement) {
      var s = getComputedStyle(n);
      if (s.backgroundImage && s.backgroundImage !== 'none') {   // gradien: guna warna pertama; gambar sebenar: biar
        if (/url\(/.test(s.backgroundImage) || !/gradient/.test(s.backgroundImage)) return null;
        var lyr = s.backgroundImage, li = lyr.lastIndexOf('linear-gradient('); if (li > 0) lyr = lyr.slice(li);   // hiasan radial (cth. bulan kuning) di atas gradien utama tidak dikira sebagai latar
        var st = lyr.match(/rgba?\([^)]*\)/g) || [], sum = 0, k = 0;   // purata semua hentian legap (bukan hentian pertama sahaja)
        for (var j = 0; j < st.length; j++) { var g = lum(st[j]); if (g && g.a > 0.5) { sum += g.l; k++; } }
        if (k) return sum / k;
      }
      var c = lum(s.backgroundColor); if (c && c.a > 0.5) return c.l;   // gradien lutsinar di atas warna latar elemen yang sama
    }
    var h = lum(getComputedStyle(d.documentElement).backgroundColor);
    return h && h.a > 0.5 ? h.l : 1;
  }
  function own(e) {
    for (var i = 0, s = ''; i < e.childNodes.length; i++) if (e.childNodes[i].nodeType === 3) s += e.childNodes[i].textContent;
    return s.trim().length > 0;   // termasuk angka satu digit (cth "0" pada kad statistik)
  }
  function run() {
    busy = true;
    try {
      var all = d.body ? d.body.getElementsByTagName('*') : [];
      for (var i = 0; i < all.length; i++) {
        var e = all[i];
        if (e.tagName === 'SCRIPT' || e.tagName === 'STYLE' || e.tagName === 'svg' || !e.offsetParent && getComputedStyle(e).position !== 'fixed') continue;
        if (e.closest('[data-nk]')) continue;   // teks di atas gambar/gradien adik-beradik: warna sudah ditetapkan
        if (!own(e) && !(e.tagName === 'INPUT' || e.tagName === 'TEXTAREA' || e.tagName === 'SELECT')) continue;
        var cs = getComputedStyle(e), fg = lum(cs.color); if (!fg || fg.a < 0.5) continue;
        var bg = bgOf(e); if (bg == null) continue;
        var cr = (Math.max(fg.l, bg) + 0.05) / (Math.min(fg.l, bg) + 0.05);
        if (cr < 2.2) e.style.setProperty('color', bg > 0.18 ? '#101828' : '#F2F4F7', 'important');
        else if (cr < 3.2 && fg.l < 0.8) e.style.setProperty('color', bg > 0.18 ? '#475467' : '#D0D5DD', 'important');   // kelabu pudar → kelabu jelas (hierarki dikekalkan)
      }
      // 🎨 Ikon SVG: ikon pucat di atas latar pucat (atau gelap atas gelap) → warna ikon jelas
      var sv = d.body ? d.body.getElementsByTagName('svg') : [];
      for (var q = 0; q < sv.length; q++) {
        var v = sv[q], R = v.getBoundingClientRect(); if (v.closest('[data-nk]') || R.width < 10 || R.height < 10 || R.width > 80) continue;
        var sh = v.querySelector('path,circle,rect,line,polyline,polygon') || v, ss = getComputedStyle(sh);
        var col = ss.stroke && ss.stroke !== 'none' ? ss.stroke : (ss.fill && ss.fill !== 'none' ? ss.fill : null), ic = lum(col); if (!ic || ic.a < 0.5) continue;
        var b2 = bgOf(v.parentElement); if (b2 == null) continue;
        var c2 = (Math.max(ic.l, b2) + 0.05) / (Math.min(ic.l, b2) + 0.05); if (c2 >= 2) continue;
        var nc = b2 > 0.18 ? '#101828' : '#FFFFFF';   // pilih warna paling kontras (titik seimbang luminans ≈ 0.18)
        v.style.setProperty('color', nc, 'important');
        var shapes = v.querySelectorAll('path,circle,rect,line,polyline,polygon,g');
        for (var z = 0; z < shapes.length; z++) { var zs = getComputedStyle(shapes[z]);
          if (zs.stroke && zs.stroke !== 'none') shapes[z].style.setProperty('stroke', nc, 'important');
          if (zs.fill && zs.fill !== 'none' && lum(zs.fill) && lum(zs.fill).a >= 0.5) shapes[z].style.setProperty('fill', nc, 'important'); }
      }
    } catch (x) {}
    setTimeout(function () { busy = false; }, 0);
  }
  function soon() { if (busy) return; clearTimeout(t); t = setTimeout(function () { (window.requestIdleCallback || setTimeout)(run); }, 350); }
  function start() {
    run();
    try { new MutationObserver(soon).observe(d.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden'] }); } catch (x) {}
    try { new MutationObserver(soon).observe(d.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); } catch (x) {}
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();
})();
