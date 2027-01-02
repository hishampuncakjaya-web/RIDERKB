/* MYRIDERKU — 📍 Petunjuk Lokasi Rumah (paparan). Data disimpan & ditapis oleh pelayan (callable petunjuk):
   Rider hanya menerima petunjuk selepas terima job, semasa job aktif, jika titik hantar ≤ 300 m dari titik rumah. */
(function () {
  var V = function () { return window.MYRIDERKU_V81; };
  var T = function (s) { return s; };   /* teks BM; diterjemah oleh mrk-lang-app.js bila App Dwibahasa AKTIF */
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var css = function () {
    if (document.getElementById('phCss')) return; var s = document.createElement('style'); s.id = 'phCss';
    s.textContent = '.ph-card{margin-top:10px;padding:10px 12px;border:1px dashed #F3D3A1;border-radius:14px;background:#FFFBF3;font:600 13px system-ui;color:#5f4300}.ph-card b{color:#14213d}'
      + '.ph-btn{border:1px solid #d0d5dd;background:#fff;border-radius:10px;padding:7px 12px;font:800 12px system-ui;cursor:pointer;margin-top:6px}'
      + '.ph-ov{position:fixed;inset:0;background:rgba(10,15,30,.55);z-index:9999;display:flex;align-items:flex-end;justify-content:center}.ph-sh{background:#fff;width:100%;max-width:560px;max-height:90vh;overflow:auto;border-radius:20px 20px 0 0;padding:16px 16px 24px;font:14px system-ui;color:#14213d}'
      + '.ph-sh h3{margin:0 0 6px;font:800 17px system-ui}.ph-sh textarea{width:100%;box-sizing:border-box;padding:10px;border:1px solid #d0d5dd;border-radius:12px;font:15px system-ui;min-height:80px}'
      + '.ph-sh img{max-width:100%;border-radius:12px;margin-top:8px}.ph-go{border:0;border-radius:12px;padding:12px 16px;background:#D3122A;color:#fff;font:800 14px system-ui;cursor:pointer;width:100%;margin-top:10px}.ph-mut{color:#5f6b7f;font-size:12.5px}';
    document.head.appendChild(s);
  };
  function shrink(file) {
    return new Promise(function (ok, no) {
      var r = new FileReader(); r.onerror = no; r.onload = function () {
        var im = new Image(); im.onerror = no; im.onload = function () {
          var W = 1100, s = Math.min(1, W / Math.max(im.width, im.height)), cv = document.createElement('canvas');
          cv.width = Math.round(im.width * s); cv.height = Math.round(im.height * s); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
          var q = 0.75, u = cv.toDataURL('image/jpeg', q); while (u.length > 340000 && q > 0.3) { q -= 0.1; u = cv.toDataURL('image/jpeg', q); }
          u.length > 350000 ? no(new Error(T('Gambar terlalu besar.'))) : ok(u);
        }; im.src = r.result;
      }; r.readAsDataURL(file);
    });
  }
  /* Pelanggan: kad di checkout (penghantaran). getLoc() → [lat,lng] titik hantar semasa (atau null). */
  function checkout(box, getLoc) {
    if (!box || !V() || !V().petunjuk) return; css();
    var H = null;
    var draw = function () {
      box.innerHTML = '<div class="ph-card">📍 <b>' + esc(T('Petunjuk untuk rider')) + '</b><div>' + (H ? esc(H.nota) + (H.img ? ' · 📷' : '') : esc(T('Belum ada. Bantu rider jumpa rumah anda lebih cepat.'))) + '</div><button type="button" class="ph-btn">' + esc(H ? T('Ubah petunjuk') : T('Tambah petunjuk')) + '</button></div>';
      box.querySelector('.ph-btn').onclick = function () { sheet(H, getLoc, function (h) { H = h; draw(); }); };
    };
    V().petunjuk('saya', {}).then(function (r) { if (!r.data || !r.data.enabled) return; H = r.data.hint; draw(); }).catch(function () {});
  }
  function sheet(H, getLoc, done) {
    var ov = document.createElement('div'); ov.className = 'ph-ov'; var img = null, buang = false;
    ov.innerHTML = '<div class="ph-sh" role="dialog"><h3>📍 ' + esc(T('Petunjuk Lokasi Rumah')) + '</h3><div class="ph-mut">' + esc(T('Rider hanya nampak petunjuk ini selepas menerima pesanan anda, dan hanya bila penghantaran ke rumah ini.')) + '</div>'
      + '<textarea id="phN" maxlength="200" placeholder="' + esc(T('Cth: rumah pagar hijau sebelah surau, lorong kedua selepas kedai runcit')) + '">' + esc(H ? H.nota : '') + '</textarea>'
      + '<div style="margin-top:8px"><label class="ph-btn" style="display:inline-block">📷 ' + esc(T('Gambar pintu / pagar (pilihan)')) + '<input id="phI" type="file" accept="image/*" capture="environment" hidden></label>'
      + (H && H.img ? ' <button type="button" class="ph-btn" id="phX">' + esc(T('Buang gambar')) + '</button>' : '') + '</div><div id="phP">' + (H && H.img ? '<img src="' + esc(H.img) + '" alt="">' : '') + '</div>'
      + '<div class="ph-mut" id="phL" style="margin-top:8px"></div><button type="button" class="ph-btn" id="phG">📍 ' + esc(T('Guna lokasi saya sekarang sebagai rumah')) + '</button>'
      + '<button type="button" class="ph-go" id="phS">' + esc(T('Simpan petunjuk')) + '</button><button type="button" class="ph-btn" id="phC" style="width:100%">' + esc(T('Tutup')) + '</button><div class="ph-mut" id="phE" style="color:#b42318"></div></div>';
    document.body.appendChild(ov);
    var $ = function (i) { return ov.querySelector('#' + i); }, loc = getLoc && getLoc();
    if (!loc && H) loc = [H.lat, H.lng];
    var showL = function () { $('phL').textContent = loc ? T('Lokasi rumah ditetapkan ✓') : T('Lokasi rumah belum ditetapkan.'); }; showL();
    $('phG').onclick = function () { if (!navigator.geolocation) return; $('phL').textContent = T('Mengesan…'); navigator.geolocation.getCurrentPosition(function (p) { loc = [p.coords.latitude, p.coords.longitude]; showL(); }, function () { $('phL').textContent = T('Lokasi tidak dapat dikesan.'); }, { enableHighAccuracy: true, timeout: 15000 }); };
    $('phI').onchange = function () { var f = this.files && this.files[0]; if (!f) return; shrink(f).then(function (u) { img = u; buang = false; $('phP').innerHTML = '<img src="' + u + '" alt="">'; }, function (e) { $('phE').textContent = e.message; }); };
    if ($('phX')) $('phX').onclick = function () { buang = true; img = null; $('phP').innerHTML = ''; };
    $('phC').onclick = function () { ov.remove(); };
    $('phS').onclick = function () {
      var b = this; if (!loc) { $('phE').textContent = T('Tetapkan lokasi rumah dahulu.'); return; }
      b.disabled = true; b.textContent = T('Menyimpan…');
      V().petunjuk('simpan', { nota: $('phN').value, lat: loc[0], lng: loc[1], img: img || undefined, buangGambar: buang }).then(function (r) { ov.remove(); done(r.data.hint); },
        function (e) { b.disabled = false; b.textContent = T('Simpan petunjuk'); $('phE').textContent = (e && e.message) || T('Gagal menyimpan.'); });
    };
  }
  /* Rider: tunjuk petunjuk bagi job aktif. */
  function rider(orderId) {
    if (!V() || !V().petunjuk) return; css();
    V().petunjuk('rider', { orderId: orderId }).then(function (r) {
      var d = r.data || {}, ov = document.createElement('div'); ov.className = 'ph-ov';
      ov.innerHTML = '<div class="ph-sh"><h3>📍 Petunjuk lokasi pelanggan</h3>' + (d.ada ? '<div style="font:700 16px system-ui;margin:8px 0">' + esc(d.nota) + '</div>' + (d.img ? '<img src="' + esc(d.img) + '" alt="Gambar rumah pelanggan">' : '') : '<div class="ph-mut">' + esc(d.sebab || 'Pelanggan tiada petunjuk untuk lokasi ini.') + '</div>') + '<button type="button" class="ph-go">OK</button></div>';
      document.body.appendChild(ov); ov.querySelector('.ph-go').onclick = function () { ov.remove(); };
    }, function (e) { alert((e && e.message) || 'Gagal.'); });
  }
  window.MRKPetunjuk = { checkout: checkout, rider: rider };
})();
