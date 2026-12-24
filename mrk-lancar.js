/* ⚡ Mod Lancar — DIGANTUNG (Dis 2026) atas laporan skrin tidak boleh diskrol selepas ciri ini dimuat di semua halaman.
   Fail kekal (dirujuk oleh 65 halaman) tetapi tidak lagi mengubah CSS, tidak mengesan apa-apa dan tidak memaparkan makluman.
   API dikekalkan supaya kod lain yang memanggil MRKLancar tidak ralat. */
(function (g) {
  'use strict';
  try { ['mrk_lite', 'mrk_lite2'].forEach(function (k) { sessionStorage.removeItem(k); }); ['mrk_lite3', 'mrk_lite4', 'mrk_lancar'].forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {}
  try { document.documentElement.classList.remove('mrk-lite'); } catch (e) {}
  g.MRKLancar = { lite: function () { return false; }, sebab: function () { return ''; }, set: function () {} };
})(window);
