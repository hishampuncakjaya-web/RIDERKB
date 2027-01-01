/* MYRIDERKU — 🗑️ Tong Sampah 30 hari (Vendor & Admin). Pelayan: functions/tong.js, suis tongSampah (lalai MATI).
   Suis MATI → padam seperti biasa (kekal). Suis HIDUP → data dipindah ke tong dan boleh dipulihkan. */
(function (g) {
  'use strict';
  var d = document, V = function () { return g.MYRIDERKU_V81; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var say = function (t) { if (typeof g.toast === 'function') g.toast(t); else if (g.MRPro && MRPro.toast) MRPro.toast(t); else if (g.RKB && RKB.toast) RKB.toast(t); else alert(t); };
  var kotak = null, L = { menu: '🍽️', rider: '🛵', kedai: '🏪' };
  function senarai() { return V().tongSampah('senarai').then(function (r) { return (r && r.data) || { rows: [] }; }); }
  function padam(jenis, id, nama, kekal) {
    nama = String(nama || '').toUpperCase();
    return senarai().then(function (s) { return !!s.on; }, function (e) { if (/not-found/.test(String(e && e.code))) return false; throw e; }).then(function (on) {
      if (!confirm(on ? 'Pindahkan "' + nama + '" ke Tong Sampah?\n\nTersilap padam? Anda boleh pulihkan dalam masa 30 hari 🤍' : 'Padam "' + nama + '"?\n\nData ini akan dipadam terus dan tidak boleh dipulihkan.')) return;
      if (!on) return kekal();
      return V().tongSampah('padam', { jenis: jenis, id: id }).then(function () { say('🗑️ Dipindahkan ke Tong Sampah. Boleh dipulihkan dalam 30 hari.'); lukis(); });
    });
  }
  function lukis() {
    if (!kotak || !V() || !V().tongSampah) return;
    senarai().then(function (s) {
      var R = s.rows || []; if (!s.on && !R.length) { kotak.innerHTML = ''; return; }
      var buka = !!(kotak.querySelector('details') || {}).open;
      kotak.innerHTML = '<details style="margin-top:12px;border:1px solid var(--line,#E5E7EB);border-radius:14px;padding:4px 14px"' + (buka ? ' open' : '') + '><summary style="min-height:44px;display:flex;align-items:center;font-weight:700;cursor:pointer">🗑️ Tersilap padam? ' + (R.length ? R.length + ' item boleh dipulihkan' : 'Tong Sampah kosong') + '</summary>'
        + '<p style="font-size:13px;margin:0 0 8px;opacity:.75">Hari yang sibuk, jari tertekan, dan hasil kerja pun hilang. Kita semua pernah lalui 🤍 Item yang dipadam disimpan di sini selama 30 hari.</p>'
        + R.map(function (x) { return '<div style="display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid var(--line,#E5E7EB)"><div style="flex:1;min-width:0"><b style="display:block;overflow-wrap:anywhere">' + (L[x.jenis] || '') + ' ' + esc(String(x.nama || 'TANPA NAMA').toUpperCase()) + '</b><small style="opacity:.7">Tinggal ' + esc(x.hari) + ' hari</small></div><button type="button" class="btn gry sm" style="width:auto;min-height:44px;margin:0" data-tong="' + esc(x.id) + '">↩️ Pulihkan</button></div>'; }).join('') + '</details>';
    }).catch(function () {});
  }
  d.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-tong]'); if (!b) return; b.disabled = true;
    V().tongSampah('pulih', { id: b.dataset.tong }).then(function (r) { say('↩️ ' + String((r.data && r.data.nama) || 'Item').toUpperCase() + ' sudah kembali 🤍'); lukis(); }, function (x) { b.disabled = false; say((x && x.message) || 'Belum berjaya. Cuba lagi.'); });
  });
  function mula() {
    kotak = d.getElementById('tongV') || d.getElementById('tongA'); if (!kotak) return;
    var a = (g.RKB && RKB.auth) || (g.firebase && firebase.auth && firebase.auth()); if (a) a.onAuthStateChanged(function (u) { if (u && !u.isAnonymous) setTimeout(lukis, 2500); else kotak.innerHTML = ''; });
  }
  g.MRKTong = { padam: padam, lukis: lukis };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', mula); else mula();
})(window);
