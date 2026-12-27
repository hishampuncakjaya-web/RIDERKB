/* MYRIDERKU — Huruf kemas automatik (paparan & input sahaja; tiada perubahan fungsi).
   Medan nama / nama kedai / alamat → HURUF BESAR PENUH (contoh: AFIQ FARM), semasa menaip dan bila disimpan.
   Nombor plat → HURUF BESAR penuh. Tidak menyentuh e-mel, telefon, kata laluan, carian, nota (textarea) atau kod. */
(function () {
  'use strict';
  if (window.__mrkHuruf) return; window.__mrkHuruf = 1;
  var KECIL = { bin: 1, binti: 1, bt: 1, bte: 1, a: 1, al: 1, dan: 1, di: 1, ke: 1, of: 1, the: 1 };
  function tajuk(s) {
    var semuaBesar = s === s.toUpperCase();   // ditaip HURUF BESAR SEMUA → kemaskan semua perkataan
    return s.replace(/\s+/g, ' ').trim().split(' ').map(function (w, i) {
      if (!w) return w;
      if (!semuaBesar && w.length <= 4 && /^[A-Z0-9.&@\-\/]{2,}$/.test(w) && /[A-Z]/.test(w)) return w;   // singkatan (KB, HUSM) kekal
      var l = w.toLowerCase();
      if (i > 0 && KECIL[l]) return l;
      return l.replace(/(^|[-'(\/])([a-zà-ÿ])/g, function (m, p, c) { return p + c.toUpperCase(); });
    }).join(' ');
  }
  function jenis(e) {
    if (!e || e.tagName !== 'INPUT') return '';
    var t = (e.type || 'text').toLowerCase(); if (t !== 'text' && t !== 'search' && t !== '') return '';
    if (t === 'search' || e.readOnly || e.disabled || e.hasAttribute('data-tiada-huruf')) return '';
    var k = ((e.id || '') + ' ' + (e.name || '') + ' ' + (e.placeholder || '') + ' ' + (e.getAttribute('aria-label') || '') + ' ' + ((e.labels && e.labels[0] && e.labels[0].textContent) || '')).toLowerCase();
    if (/e-?mel|email|telefon|phone|tel\b|kata laluan|password|kod|code|cari|search|url|pautan|link|ic\b|mykad|akaun bank|no\. akaun|jumlah|harga|rm\b/.test(k)) return '';
    if (/plat|plate/.test(k)) return 'plat';
    if (/nama|name|kedai|shop|alamat|address|bandar|taman|jalan/.test(k)) return 'tajuk';
    return '';
  }
  /* Peristiwa input/change hanya dihantar bila PENGGUNA sendiri menaip. Nilai yang diisi oleh app (cth. alamat daripada pin peta)
     dikemaskan senyap — jika tidak, halaman menyangka alamat ditaip semula, mencarinya lagi dan pin beralih sendiri. */
  document.addEventListener('input', function (ev) { if (ev.isTrusted && ev.target) ev.target.__mrkTaip = 1; }, true);
  function kemas(e) {
    var j = jenis(e); if (!j || !e.value) return;
    var v = j === 'plat' ? e.value.replace(/\s+/g, '').toUpperCase() : e.value.replace(/\s+/g, ' ').trim().toUpperCase();   // arahan Pengasas: HURUF BESAR penuh
    var taip = e.__mrkTaip; e.__mrkTaip = 0;
    if (v !== e.value) { e.value = v; if (!taip) return; try { e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); } catch (x) {} }
  }
  document.addEventListener('blur', function (ev) { kemas(ev.target); }, true);
  // Nampak huruf besar semasa menaip
  try { var st = document.createElement('style'); st.textContent = 'input.mrk-besar{text-transform:uppercase}input.mrk-besar::placeholder{text-transform:none}'; (document.head || document.documentElement).appendChild(st); } catch (x) {}
  document.addEventListener('focusin', function (ev) { if (jenis(ev.target)) ev.target.classList.add('mrk-besar'); }, true);
  // Borang yang dibuka dengan nilai sedia ada (cth. Admin ✏️ Ubah) terus dikemaskan
  var t = 0;
  function imbas() { t = 0; var a = document.querySelectorAll('input'); for (var i = 0; i < a.length; i++) { if (jenis(a[i])) a[i].classList.add('mrk-besar'); if (a[i] !== document.activeElement) kemas(a[i]); } }
  try { new MutationObserver(function () { if (!t) t = setTimeout(imbas, 250); }).observe(document.documentElement, { childList: true, subtree: true }); } catch (x) {}
  window.MRKHuruf = { tajuk: tajuk };
})();
