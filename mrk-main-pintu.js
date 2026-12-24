/* 🎮 Pintu masuk "Main & Menang" — jubin grid & jubin Daily Check-in Ganjaran muncul/berfungsi HANYA bila suis checkinGame hidup. */
(function () {
  'use strict';
  var d = document;
  var ff = function () {
    try { var c = JSON.parse(sessionStorage.getItem('mrk_ff') || 'null'); if (c && Date.now() - c.at < 600000) return Promise.resolve(c.f || {}); } catch (e) {}
    var V = window.MYRIDERKU_V81; if (!V || !V.featureFlags) return Promise.resolve({});
    return V.featureFlags().then(function (r) { var f = (r && r.data && r.data.flags) || {}; try { sessionStorage.setItem('mrk_ff', JSON.stringify({ at: Date.now(), f: f })); } catch (e) {} return f; }, function () { return {}; });
  };
  var go = function (tries) {
    ff().then(function (f) {
      if (!f.checkinGame) return;
      var g = d.getElementById('proGrid');
      if (g && !d.getElementById('mmTile')) {
        if (!g.children.length && tries < 10) return setTimeout(function () { go(tries + 1); }, 600);
        var a = d.createElement('a'); a.id = 'mmTile'; a.href = 'main.html'; a.className = 'mrp-t gold';
        a.innerHTML = '<span class="mrp-i" style="font-size:22px">🎮</span>Main & Menang<span class="mrp-n">🔥</span>';
        g.insertBefore(a, g.children[1] || null);
      }
      d.querySelectorAll('.tile').forEach(function (t) {   // customer-rewards / rewards: jubin Daily Check-in jadi berfungsi
        if (!/Daily Check-in/.test(t.textContent) || t.dataset.mm) return; t.dataset.mm = 1;
        t.style.cursor = 'pointer'; t.setAttribute('role', 'link'); t.onclick = function () { location.href = 'main.html'; };
        var s = t.querySelector('span'); if (s) s.textContent = 'Check-in, game & Liga Mingguan ›';
      });
    });
  };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', function () { setTimeout(function () { go(0); }, 400); }); else setTimeout(function () { go(0); }, 400);
})();
