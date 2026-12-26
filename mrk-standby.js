/* MYRIDERKU — 🛵 Rider Standby Kawasan (kad app Rider). Pelayan: functions/standby.js. Tiada wang/dispatch disentuh. */
(function (W, d) {
  'use strict';
  var T = null;
  var jam = function (t) { return new Date(t).toLocaleTimeString('ms-MY', { hour: 'numeric', minute: '2-digit' }); };
  function geo() { return new Promise(function (ok, no) { if (!navigator.geolocation) return no(new Error('GPS tiada')); navigator.geolocation.getCurrentPosition(function (p) { ok({ lat: p.coords.latitude, lng: p.coords.longitude }); }, function () { no(new Error('Hidupkan GPS / benarkan lokasi.')); }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 120000 }); }); }
  function card(box) {
    var V = W.MYRIDERKU_V81; if (!box || !V || !V.riderStandby) return;
    V.riderStandby('saya', {}).then(function (r) {
      var x = r && r.data; if (!x || !x.enabled) { box.innerHTML = ''; return; }
      box.innerHTML = '<div class="card" style="border:2px solid ' + (x.sedia ? '#12B76A' : '#FEC84B') + '">'
        + '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><div><b style="font-size:15px">🛵 ' + (x.sedia ? 'Anda SEDIA hingga ' + jam(x.until) : 'Rider Standby Kawasan') + '</b>'
        + '<div class="mut" style="font-size:12.5px;margin-top:2px">' + (x.tunggu ? '📦 <b>' + x.tunggu + ' pesanan</b> menunggu rider dalam ' + x.km + ' km' : 'Tiada pesanan menunggu dalam ' + x.km + ' km buat masa ini') + (x.rakan ? ' · ' + x.rakan + ' rider lain sedia' : '') + '</div></div></div>'
        + '<div class="mut" style="font-size:12px;margin:6px 0">Tekan "Sedia" bila anda bersedia menerima tugasan. Pelanggan &amp; kedai berhampiran nampak bilangan rider sedia (tanpa nama/lokasi anda) — lebih ramai pesanan masuk.</div>'
        + (x.sedia ? '<button class="btn sm" type="button" data-sb="henti">Berhenti standby</button>'
          : [1, 2, 3, 4].map(function (h) { return '<button class="btn sm" type="button" data-sb="' + h + '" style="margin:2px">Sedia ' + h + ' jam</button>'; }).join(''))
        + '<div class="mut" data-sbm style="font-size:12px"></div>'
        + '<a href="pembimbing.html" style="display:block;margin-top:8px;font-weight:800;font-size:13px">🏆 Jemput kawan jadi Rider — masuk perlumbaan Raja Jemput Rider ›</a></div>';
      box.onclick = function (e) {
        var b = e.target.closest('[data-sb]'); if (!b) return; b.disabled = true;
        var m = box.querySelector('[data-sbm]'), fail = function (er) { b.disabled = false; m.textContent = er.message; };
        if (b.dataset.sb === 'henti') return V.riderStandby('henti', {}).then(function () { card(box); }, fail);
        m.textContent = 'Mendapatkan lokasi…';
        geo().then(function (p) { return V.riderStandby('sedia', { lat: p.lat, lng: p.lng, jam: +b.dataset.sb }); }).then(function () { if (W.toast) W.toast('🛵 Anda kini SEDIA'); card(box); }, fail);
      };
    }, function () {});
    clearTimeout(T); T = setTimeout(function () { if (d.body.contains(box)) card(box); }, 120000);
  }
  /* 🛵 Rider Standby Kawasan — kiraan rider sedia berhampiran (standby.js). Tiada nama/lokasi rider. */
  function badge(el, p, o) {
    o = o || {}; var V = W.MYRIDERKU_V81; if (!el || !V || !V.riderStandby || !p || !isFinite(+p.lat)) return;
    V.riderStandby('kira', { lat: +p.lat, lng: +p.lng }).then(function (r) {
      var x = r && r.data; if (!x || !x.enabled || x.n == null) { el.innerHTML = ''; return; }
      el.innerHTML = x.n > 0
        ? '<div style="margin:8px 0;padding:9px 12px;border-radius:12px;background:#ECFDF3;border:1px solid #ABEFC6;color:#067647;font-weight:800;font-size:13px">🛵 ' + x.n + ' rider sedia berhampiran' + (o.vendor ? ' kedai anda' : '') + ' sekarang</div>'
        : '<div style="margin:8px 0;padding:9px 12px;border-radius:12px;background:#F5F8FF;border:1px solid #D1E0FF;color:#1D2939;font-weight:600;font-size:13px">' + (window.MRKLembut ? MRKLembut.pick('sb' + (o.vendor ? 'v' : 'c'), o.vendor ? ['🛵 Rider sekitar kedai anda sedang berehat. Kami panggil mereka sebaik pesanan masuk 🤍', '🌙 Kawasan anda agak tenang sekarang. Pesanan tetap diterima, cuma rider mungkin ambil sedikit masa.', '🤍 Belum ada rider bersedia berdekatan. Jangan risau, kami terus mencari bila ada pesanan.'] : ['🛵 Rider sekitar sedang berehat. Pesanan mungkin ambil sedikit masa, atau pilih <b>Ambil Sendiri</b> 🤍', '🤍 Kawasan anda agak tenang sekarang. Kami tetap carikan rider, atau anda boleh pilih <b>Ambil Sendiri</b>.']) : (o.vendor ? '🛵 Rider sekitar kedai anda sedang berehat. Kami panggil mereka sebaik pesanan masuk 🤍' : '🛵 Rider sekitar sedang berehat. Pesanan mungkin ambil sedikit masa, atau pilih <b>Ambil Sendiri</b> 🤍')) + '</div>';
    }, function () {});
  }

  W.MRKStandby = { card: card, badge: badge };
})(window, document);
