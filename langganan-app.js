/* MYRIDERKU — 🔁 Langganan Saya: senarai langganan, langkau tarikh, jeda/sambung, henti. Data dari pelayan (callable langganan). */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var V = function () { return window.MYRIDERKU_V81; }, MYT = 8 * 3600e3, DAY = 864e5, H = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
  var ymd = function (t) { return new Date(t + MYT).toISOString().slice(0, 10).replace(/-/g, ''); };
  function next(s, n) {   // n tarikh akan datang yang dijadualkan (bermula esok — pesanan dibuat sehari sebelum)
    var out = [], t = Math.floor((Date.now() + MYT) / DAY) * DAY - MYT + DAY;
    for (var i = 0; i < 21 && out.length < n; i++, t += DAY) if (s.hari.indexOf(new Date(t + MYT).getUTCDay()) >= 0) out.push(t);
    return out;
  }
  function draw(list) {
    var h = '<div class="cb-hero"><b>🔁 Pesanan kegemaran, sampai tanpa perlu ingat.</b><span>Setiap hari pesan benda sama, kadang-kadang terlupa sampai kedai habis. Ramai rasa begini. Dengan Langganan, pesanan dibuat automatik pada hari & masa pilihan anda. Bayaran Tunai semasa terima. Langkau atau henti bila-bila masa.</span></div>';
    if (!list.length) h += '<div class="ps-card"><p class="ps-mut">Tiada langganan lagi. Di kedai yang menerima pra-pesanan, pilih <b>🗓️ Jadualkan</b> semasa checkout, kemudian tandakan <b>🔁 Jadikan langganan</b>.</p><a class="ps-btn" style="display:block;text-align:center;text-decoration:none" href="customer-shop.html">Cari kedai</a></div>';
    list.forEach(function (s) {
      var lk = s.langkau || [];
      h += '<div class="ps-card" data-sid="' + esc(s.sid) + '"><b style="font-size:17px">' + esc(s.kedai) + '</b> <span class="ps-mut">' + (s.aktif ? '✅ Aktif' : '⏸️ Dijeda') + '</span>' +
        '<p class="ps-mut" style="margin:6px 0">' + esc(s.item) + '<br>🗓️ ' + esc(s.label) + '</p>' +
        (s.nota ? '<div class="ps-safe" style="margin:6px 0">⚠️ ' + esc(s.nota) + '</div>' : '') +
        (s.akhir && s.akhir.ok ? '<p class="ps-mut">Pesanan terakhir dibuat untuk ' + esc(s.akhir.ymd.slice(6) + '/' + s.akhir.ymd.slice(4, 6)) + '. <a href="customer-shop.html">Jejak pesanan</a></p>' : '') +
        (s.aktif ? '<div class="ps-mut" style="margin-top:6px">Tarikh akan datang (tekan untuk langkau / batal langkau):</div><div class="ul-days" style="margin-top:6px">' + next(s, 6).map(function (t) {
          var y = ymd(t), off = lk.indexOf(y) >= 0;
          return '<button type="button" data-y="' + y + '" class="' + (off ? '' : 'on') + '" style="' + (off ? 'text-decoration:line-through;opacity:.6' : '') + '">' + H[new Date(t + MYT).getUTCDay()].slice(0, 3) + ' ' + new Date(t + MYT).getUTCDate() + '</button>';
        }).join('') + '</div>' : '') +
        '<div style="display:flex;gap:8px;margin-top:10px"><button type="button" class="ps-btn" data-a="' + (s.aktif ? 'jeda' : 'sambung') + '">' + (s.aktif ? '⏸️ Jeda' : '▶️ Sambung') + '</button><button type="button" class="ps-btn" style="background:#fff;color:#C8102E;border:1.5px solid #C8102E" data-a="henti">Henti langganan</button></div></div>';
    });
    $('#lg').innerHTML = h;
  }
  function load() { V().langganan('senarai', {}).then(function (r) { draw(r.data.list || []); }).catch(function (e) { $('#lg').innerHTML = '<div class="ps-card">' + esc(e.message || 'Ralat. Cuba lagi.') + '</div>'; }); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'), c = b && b.closest('[data-sid]'); if (!c) return;
    var sid = c.dataset.sid, p;
    if (b.dataset.y) { var off = /line-through/.test(b.getAttribute('style') || ''); p = V().langganan('langkau', { sid: sid, ymd: b.dataset.y, batal: off }); }
    else if (b.dataset.a === 'henti') { if (!confirm('Henti langganan ini? Pesanan yang sudah dibuat tidak terjejas.')) return; p = V().langganan('henti', { sid: sid }); }
    else if (b.dataset.a) p = V().langganan(b.dataset.a, { sid: sid });
    if (!p) return; b.disabled = true;
    p.then(load).catch(function (er) { b.disabled = false; alert(er.message || 'Ralat'); });
  });
  function start() {
    if (!V() || !V().langganan) { $('#lg').innerHTML = '<div class="ps-card">Sambungan pelayan belum tersedia.</div>'; return; }
    var a = firebase.auth(), off = a.onAuthStateChanged(function (u) {
      off();
      if (!u || u.isAnonymous) { $('#lg').innerHTML = '<div class="ps-card"><p class="ps-mut">Log masuk untuk melihat langganan anda.</p><button class="ps-btn" id="lgLogin" type="button">Log masuk</button></div>'; $('#lgLogin').onclick = function () { if (window.MRAuth) MRAuth.require({ reason: 'Log masuk untuk melihat langganan anda.' }).then(load).catch(function () {}); }; return; }
      load();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
