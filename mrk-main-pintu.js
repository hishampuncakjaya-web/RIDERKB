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
        var a = d.createElement('a'); a.id = 'mmTile'; a.href = 'main.html' + ((/\/(rider|vendor)(\.html)?\/?$/.exec(location.pathname) || [])[1] ? '?as=' + /\/(rider|vendor)/.exec(location.pathname)[1] : ''); a.className = 'mm-row';
        a.style.cssText = 'display:flex;align-items:center;gap:12px;margin:12px 0;padding:12px 14px;border-radius:18px;background:#fff;border:1px solid #EAECF0;color:#101828;text-decoration:none;box-shadow:0 1px 2px rgba(16,24,40,.04)';
        a.innerHTML = '<span style="flex:none;width:38px;height:38px;border-radius:12px;background:#FFF1EC;display:flex;align-items:center;justify-content:center;font-size:19px">🎮</span><span style="flex:1;min-width:0"><b style="display:block;font-size:15px;line-height:1.25;color:#101828">Main & Menang</b><small style="display:block;margin-top:2px;font-size:12.5px;line-height:1.35;color:#667085">Bosan menunggu? Main 30 saat</small></span><span style="color:#98A2B3;font-size:20px">›</span>';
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
