/* 🪙 Beli Guna Baki (suis beliGunaBaki): pelanggan guna kredit sedia ada (Tolong Belikan) untuk pesanan kedai, bayar online.
   Amaun sebenar ditolak & disahkan oleh pelayan — kotak ini hanya menghantar niat gunaBaki. */
(function (g) {
  var rm = 0, el = null;
  var fmt = function (n) { return 'RM' + Number(n || 0).toFixed(2); };
  g.MRKBaki = {
    reset: function () { rm = 0; el = null; },
    data: function () { var c = el && el.querySelector('#bkiC'); return !!(c && c.checked); },
    checkout: function () {
      var pay = document.getElementById('pay'), V = g.MYRIDERKU_V81, u = g.RKB && RKB.auth && RKB.auth.currentUser;
      if (!pay || !V || !V.tolong || !u || u.isAnonymous) return;
      V.tolong('kredit').then(function (r) {
        rm = +(r && r.data && r.data.rm) || 0;
        if (!(rm > 0) || !pay.isConnected || document.getElementById('bkiBox')) return;
        el = document.createElement('div'); el.id = 'bkiBox';
        el.style.cssText = 'margin-top:10px;background:#FFF8E6;border:1px solid #F5DFA0;border-radius:14px;padding:11px';
        el.innerHTML = '<label style="display:flex;gap:10px;align-items:center;font-weight:800"><input type="checkbox" id="bkiC" style="width:22px;height:22px"><span>🪙 Guna kredit saya ' + fmt(rm) + '</span></label>' +
          '<details style="margin-top:6px"><summary style="font-weight:700">Ada baki yang belum digunakan?</summary><p class="mut" style="margin:6px 0 0">Baki belanja yang tidak habis kadang-kadang terlupa begitu sahaja, ramai yang rasa begitu 🤍 Tandakan kotak ini dan ia ditolak daripada bayaran online anda. Jika pesanan dibatalkan, kredit kekal milik anda.</p></details>';
        pay.parentNode.insertBefore(el, pay.nextSibling);
        var c = el.querySelector('#bkiC');
        c.addEventListener('change', function () { if (c.checked) { var o = pay.querySelector('[data-p="online"]'); if (o) o.click(); } });
        pay.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b && b.dataset.p === 'cash') c.checked = false; });
      }).catch(function () {});
    }
  };
})(window);
