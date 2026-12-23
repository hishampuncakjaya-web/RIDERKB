/* MYRIDERKU — ⏱️ Rider Aktif (klien). Suis Admin riderAktif.
   Semasa ONLINE dengan GPS segar (≤ 2 minit), hantar ping ~5 minit sekali → pelayan kira masa ONLINE, streak & "kawasan sibuk".
   Paparan: cip di bawah butang ONLINE (Classic) + window.MRK_AKTIF untuk Command Centre (rider-os.js). Tiada data rekaan. */
(function () {
  'use strict';
  var B = function () { return window.RKB_RIDER; }, V = function () { return window.MYRIDERKU_V81; };
  var A = window.MRK_AKTIF = { on: false, d: null, lastPing: 0 };
  var fmt = function (m) { m = Math.max(0, Math.round(+m || 0)); return (m >= 60 ? Math.floor(m / 60) + 'j ' : '') + (m % 60) + 'm'; };
  A.fmt = fmt;
  function chip() {
    var btn = document.getElementById('onBtn'); if (!btn || !A.on || !A.d) return;
    var c = document.getElementById('akChip');
    if (!c) { c = document.createElement('div'); c.id = 'akChip'; c.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;font-size:12.5px;font-weight:700'; var st = btn.closest('.r26-status'); (st || btn).insertAdjacentElement('afterend', c); }
    var d = A.d, on = B() && B().online;
    c.innerHTML = '<span style="padding:5px 10px;border-radius:999px;background:#EAF7EE;color:#067647">⏱ ONLINE hari ini ' + fmt(d.hari) + (d.cukup ? ' ✅' : ' / ' + d.sasaran + 'm') + '</span>' +
      '<span style="padding:5px 10px;border-radius:999px;background:#FFF4E5;color:#B54708">🔥 Streak ' + d.streak + ' hari</span>' +
      (d.sibuk > 0 ? '<span style="padding:5px 10px;border-radius:999px;background:#FEE4E2;color:#B42318">📍 ' + d.sibuk + ' pesanan menunggu dalam 5 km' + (on ? '' : ' — ONLINE sekarang') + '</span>' : '');
  }
  A.refresh = chip;
  function emit() { chip(); try { document.dispatchEvent(new CustomEvent('mrk-aktif')); } catch (_) {} }
  function tick() {
    var b = B(), v = V(); if (!b || !v || !v.riderAktif || !A.on) return;
    var now = Date.now();
    if (b.online && b.selfPos && b.lastFix && now - b.lastFix < 120000) {
      if (now - A.lastPing < 290000) return;
      A.lastPing = now;
      v.riderAktif('ping', { lat: b.selfPos[0], lng: b.selfPos[1] }).then(function (r) { A.d = r.data; emit(); }).catch(function () { A.lastPing = now - 240000; });
    } else if (!b.online && now - (A.lastSaya || 0) > 300000) {
      A.lastSaya = now;
      v.riderAktif('saya', {}).then(function (r) { A.d = r.data; emit(); }).catch(function () {});
    }
  }
  (function start(n) {
    var v = V(), b = B();
    if (!v || !v.riderAktif || !v.featureFlags || !b || !b.user) { if (n < 120) setTimeout(function () { start(n + 1); }, 1000); return; }
    v.featureFlags().then(function (r) { var f = (r && r.data && r.data.flags) || {}; if (!f.riderAktif) return; A.on = true; tick(); setInterval(tick, 30000); }).catch(function () {});
  })(0);
})();
