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
        var g = lum((s.backgroundImage.match(/rgba?\([^)]*\)/) || [])[0]); if (g && g.a > 0.5) return g.l; continue;
      }
      var c = lum(s.backgroundColor); if (c && c.a > 0.5) return c.l;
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
        if (!own(e) && !(e.tagName === 'INPUT' || e.tagName === 'TEXTAREA' || e.tagName === 'SELECT')) continue;
        var cs = getComputedStyle(e), fg = lum(cs.color); if (!fg || fg.a < 0.5) continue;
        var bg = bgOf(e); if (bg == null) continue;
        var cr = (Math.max(fg.l, bg) + 0.05) / (Math.min(fg.l, bg) + 0.05);
        if (cr < 2.2) e.style.setProperty('color', bg > 0.4 ? '#101828' : '#F2F4F7', 'important');
        else if (cr < 3.2) e.style.setProperty('color', bg > 0.4 ? '#475467' : '#D0D5DD', 'important');   // kelabu pudar → kelabu jelas (hierarki dikekalkan)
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
