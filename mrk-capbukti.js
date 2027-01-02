/* MYRIDERKU — 📸 Cap Bukti: jalur di BAWAH gambar bukti Rider (tidak menutup barang): rujukan, masa Malaysia, GPS dan jarak dari pin.
   Dibuat dalam telefon, tanpa kos dan tanpa perkhidmatan luar. GPS tiada → ditulis terus terang, gambar tetap disimpan.
   Cap ini memudahkan semakan; rekod masa rasmi kekal rekod pelayan. Sebarang kegagalan → gambar asal digunakan, Rider tidak tersekat. */
(function () {
  var HAD = 390000;   // had pelayan 400,000 aksara
  var lari = function (p, ms) { return Promise.race([p, new Promise(function (r) { setTimeout(function () { r(null); }, ms); })]); };
  function gps(pos, at) {   // titik terkini app (≤20 s), jika tidak minta sekali lagi
    if (pos && Date.now() - at < 20000) return Promise.resolve({ lat: +pos[0], lng: +pos[1] });
    if (!navigator.geolocation) return Promise.resolve(null);
    return lari(new Promise(function (r) { navigator.geolocation.getCurrentPosition(function (p) { r({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }); }, function () { r(null); }, { enableHighAccuracy: true, timeout: 4000, maximumAge: 15000 }); }), 4500);
  }
  function jarak(a, b) { var r = Math.PI / 180, x = Math.pow(Math.sin((b.lat - a.lat) * r / 2), 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.pow(Math.sin((b.lng - a.lng) * r / 2), 2); return Math.round(12742000 * Math.asin(Math.sqrt(x))); }
  function teks(o, L, masa) {
    var p = o.pin, ada = L && p && p.lat != null && p.lng != null && isFinite(+p.lat) && isFinite(+p.lng), m = ada ? jarak(L, { lat: +p.lat, lng: +p.lng }) : null;
    return ['MYRIDERKU · ' + (o.ambil ? 'BUKTI AMBIL' : 'BUKTI HANTAR') + (o.ref ? ' · #' + o.ref : ''),
      new Intl.DateTimeFormat('ms-MY', { timeZone: 'Asia/Kuala_Lumpur', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }).format(masa),
      L ? 'GPS ' + L.lat.toFixed(5) + ', ' + L.lng.toFixed(5) + (m != null ? ' · ' + (m >= 1000 ? (m / 1000).toFixed(1) + ' km' : m + ' m') + ' dari pin' : '') : 'GPS tidak dikesan semasa gambar diambil'];
  }
  function lukis(src, T) {
    return new Promise(function (ok, rej) { var im = new Image(); im.onerror = rej; im.onload = function () {
      var w = im.width, f = Math.max(11, Math.round(w / 27)), h = Math.round(f * 5.1), c = document.createElement('canvas'); c.width = w; c.height = im.height + h;
      var x = c.getContext('2d'); x.drawImage(im, 0, 0); x.fillStyle = '#4A0A14'; x.fillRect(0, im.height, w, h); x.fillStyle = '#E11D2A'; x.fillRect(0, im.height, w, Math.max(3, Math.round(f / 5)));
      x.textBaseline = 'middle'; T.forEach(function (t, i) { var z = f; x.fillStyle = i ? '#FDEFEF' : '#fff'; do { x.font = (i ? '600 ' : '800 ') + z + 'px Inter,system-ui,sans-serif'; } while (x.measureText(t).width > w - f * 1.4 && --z > 8); x.fillText(t, f * .7, im.height + f * (1.15 + i * 1.45)); });
      for (var q = .68, u = c.toDataURL('image/jpeg', q); u.length > HAD && q > .35; ) u = c.toDataURL('image/jpeg', q -= .1);
      ok(u.length > HAD ? src : u); }; im.src = src; });
  }
  /* o: {ref, ambil, pin, pos, at, masa} → data URL bercap (atau gambar asal jika gagal) */
  function cap(src, o) { var masa = new Date(o.masa || Date.now()); return gps(o.pos, o.at || 0).then(function (L) { return lukis(src, teks(o, L, masa)); }).catch(function () { return src; }); }
  window.MRKCapBukti = { cap: cap };
})();
