/* MYRIDERKU — pautan 💡 Kotak Cadangan di app Pelanggan / Rider / Vendor (hanya bila suis kotakCadangan AKTIF). */
(function () {
  var R = /rider\.html/.test(location.pathname) ? 'rider' : /vendor\.html/.test(location.pathname) ? 'vendor' : 'customer';
  (function start(n) {
    var V = window.MYRIDERKU_V81, g = document.getElementById('proGrid');
    if (!V || !V.featureFlags || !g) { if (n < 40) setTimeout(function () { start(n + 1); }, 500); return; }
    V.featureFlags().then(function (r) {
      var f = (r && r.data && r.data.flags) || {}; if (!f.kotakCadangan || document.getElementById('cdLink')) return;
      var a = document.createElement('a'); a.id = 'cdLink'; a.href = 'cadangan.html?r=' + R;
      a.style.cssText = 'display:flex;align-items:center;gap:10px;margin:10px 0;padding:12px 14px;border-radius:16px;background:#fff;border:1px dashed #F6B26B;color:#162033;text-decoration:none';
      a.innerHTML = '<span style="font-size:24px">💡</span><span style="flex:1"><b>Kotak Cadangan</b><br><small style="color:#8A7A78">Apa yang kurang? Beritahu Admin — kami baca setiap satu</small></span><span>›</span>';
      var p = g.parentNode; p.appendChild(a);
    }).catch(function () {});
  })(0);
})();
