/* MYRIDERKU — 🎡 Nak Makan Apa Hari Ini? (suis rodaMakan, lalai MATI). Roda idea makan: kategori → menu SEBENAR kedai yang buka berdekatan.
   Data & harga daripada pelayan (bajet op 'roda'). Tiada hadiah, baucar, wang atau pertaruhan. Hanya kategori yang benar-benar ada menu dipaparkan. */
(function () {
  var EN = function () { try { return !!(window.MRKLangApp && MRKLangApp.on()); } catch (e) { return false; } }, L = function (b, e) { return EN() ? e : b; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pick = function (k, a) { return window.MRKLembut ? MRKLembut.pick(k, a) : a[Math.floor(Math.random() * a.length)]; };
  var KAT = { nasi: ['🍚', 'Nasi', 'Rice', '#C8102E'], mi: ['🍜', 'Mi', 'Noodles', '#14213D'], pedas: ['🌶️', 'Pedas', 'Spicy', '#E4572E'], kuah: ['🍲', 'Berkuah', 'Soupy', '#0F766E'], manis: ['🍰', 'Manis', 'Sweet', '#9D174D'], minum: ['🥤', 'Minuman', 'Drinks', '#1D4ED8'], kejut: ['🎁', 'Kejutan', 'Surprise', '#7A4A00'] };
  var HOOK = [['Lapar, tapi tak tahu nak makan apa?', 'Lama memilih, perut makin berbunyi. Kita semua pernah begitu 🤍'], ['“Ikut awaklah…” lagi?', 'Semua tunggu orang lain buat pilihan, akhirnya makan lewat. Biasa sangat tu 🤍'], ['Asyik makan benda yang sama?', 'Sayang, ada menu sedap berdekatan yang belum dicuba. Ramai pun begitu 🤍']];
  var HOOKE = [['Hungry, but can’t decide?', 'The longer you choose, the hungrier you get. We have all been there 🤍'], ['“Up to you…” again?', 'Everyone waits for someone else to pick, and dinner gets late. It happens 🤍']];
  var DAPAT = ['Macam sedap ni! 😋', 'Ini idea untuk anda 🤍', 'Perut kata setuju? 😄'], DAPATE = ['This looks good! 😋', 'Here’s an idea for you 🤍', 'Does your tummy agree? 😄'];
  function css() {
    if (document.getElementById('rdCss')) return; var s = document.createElement('style'); s.id = 'rdCss';
    s.textContent = '.rd-btn{display:flex;align-items:center;gap:12px;width:100%;min-height:60px;margin:8px 0 4px;padding:12px 14px;border:1px solid #F1C9CF;border-radius:16px;background:#FFF1F2;color:#14213d;font:800 15px system-ui;text-align:left;cursor:pointer}.rd-btn small{display:block;font:600 12.5px system-ui;color:#5b4650}.rd-btn i{font-style:normal;font-size:28px}'
      + '.rd-ov{position:fixed;inset:0;z-index:99990;background:rgba(10,15,30,.62);display:flex;align-items:flex-end;justify-content:center}.rd-sh{background:#fff;color:#14213d;width:100%;max-width:520px;max-height:94vh;overflow:auto;border-radius:22px 22px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom));font:500 15px/1.5 system-ui;text-align:center}'
      + '.rd-sh h3{margin:0;font:800 20px/1.3 system-ui;color:#14213d}.rd-sh p{margin:4px 0 12px;color:#4b5768;font-size:14px}.rd-w{position:relative;width:min(76vw,290px);aspect-ratio:1;margin:12px auto 14px}.rd-w svg{width:100%;height:100%;display:block;border-radius:50%;box-shadow:0 0 0 7px #fff,0 0 0 10px #14213d,0 12px 26px rgba(20,33,61,.28);will-change:transform}'
      + '.rd-p{position:absolute;left:50%;top:-16px;transform:translateX(-50%);width:0;height:0;border:13px solid transparent;border-top:24px solid #F5B301;z-index:2;filter:drop-shadow(0 2px 2px rgba(0,0,0,.35))}.rd-c{position:absolute;inset:0;margin:auto;width:58px;height:58px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;font-size:26px;box-shadow:0 2px 8px rgba(0,0,0,.25)}'
      + '.rd-b{display:flex;align-items:center;justify-content:center;width:100%;min-height:50px;box-sizing:border-box;border-radius:14px;border:1px solid #c9d0da;background:#fff;color:#14213d;font:800 15px system-ui;cursor:pointer;padding:10px}.rd-b.go{background:#C8102E;border-color:#C8102E;color:#fff}.rd-b[disabled]{opacity:.6}.rd-2{display:flex;gap:8px;margin-top:8px}'
      + '.rd-k{display:flex;gap:12px;align-items:center;text-align:left;border:1px solid #e3e7ef;border-radius:16px;padding:10px;margin:0 0 12px;background:#fff}.rd-k img,.rd-k .ph{width:92px;height:92px;flex:none;border-radius:12px;object-fit:cover;background:#FFF1F2;display:flex;align-items:center;justify-content:center;font-size:40px}.rd-k b{display:block;font:800 17px/1.3 system-ui;color:#14213d}.rd-k span{display:block;color:#4b5768;font-size:13.5px}.rd-k strong{font:800 17px system-ui;color:#11683a}';
    document.head.appendChild(s);
  }
  function roda(K) {   // juring SVG; juring pertama bermula di atas (jam 12)
    var n = K.length, a = 360 / n, P = function (d, r) { var t = (d - 90) * Math.PI / 180; return (100 + r * Math.cos(t)).toFixed(2) + ' ' + (100 + r * Math.sin(t)).toFixed(2); };
    return '<svg viewBox="0 0 200 200" aria-hidden="true">' + K.map(function (k, i) {
      var m = i * a + a / 2, c = P(m, 66).split(' ');
      return (n === 1 ? '<circle cx="100" cy="100" r="100" fill="' + KAT[k][3] + '"/>' : '<path d="M100 100 L' + P(i * a, 100) + ' A100 100 0 ' + (a > 180 ? 1 : 0) + ' 1 ' + P((i + 1) * a, 100) + 'Z" fill="' + KAT[k][3] + '" stroke="#fff" stroke-width="1.5"/>')
        + '<g transform="rotate(' + m + ' ' + c[0] + ' ' + c[1] + ')" text-anchor="middle"><text x="' + c[0] + '" y="' + (+c[1] - 2) + '" font-size="19">' + KAT[k][0] + '</text><text x="' + c[0] + '" y="' + (+c[1] + 13) + '" font-size="10.5" font-weight="800" fill="#fff" font-family="system-ui">' + esc(L(KAT[k][1], KAT[k][2])) + '</text></g>'; }).join('') + '</svg>';
  }
  function buka(c) {
    if (document.querySelector('.rd-ov')) return; css();
    var h = pick('roda', EN() ? HOOKE : HOOK), D = null, K = [], sudut = 0, lalu = [], hidup = true, sibuk = false;
    var ov = document.createElement('div'); ov.className = 'rd-ov';
    ov.innerHTML = '<div class="rd-sh" role="dialog" aria-modal="true" aria-label="' + esc(L('Nak Makan Apa Hari Ini?', 'What Shall We Eat Today?')) + '"><h3>' + esc(h[0]) + '</h3><p>' + esc(h[1]) + '</p><div id="rdIsi" aria-live="polite"></div><button type="button" class="rd-b" id="rdX" style="margin-top:8px">' + L('Tutup', 'Close') + '</button></div>';
    document.body.appendChild(ov); var isi = ov.querySelector('#rdIsi');
    var buang = function () { if (!hidup) return false; hidup = false; window.removeEventListener('popstate', buang); ov.remove(); return true; };
    var tutup = function () { if (buang()) history.back(); };
    history.pushState({ roda: 1 }, ''); window.addEventListener('popstate', buang);
    ov.onclick = function (e) { if (e.target === ov || e.target.id === 'rdX') tutup(); };
    var mesej = function (t, b, f) { isi.innerHTML = '<p style="padding:14px 0 4px">' + esc(t) + '</p>' + (b ? '<button type="button" class="rd-b go" id="rdM">' + esc(b) + '</button>' : ''); if (b) isi.querySelector('#rdM').onclick = f; };
    var papar = function () {
      isi.innerHTML = '<div class="rd-w"><div class="rd-p"></div>' + roda(K) + '<div class="rd-c">🛵</div></div><button type="button" class="rd-b go" id="rdGo">🎡 ' + L('Pusing roda', 'Spin the wheel') + '</button>';
      isi.querySelector('#rdGo').onclick = pusing;
    };
    /* utamakan kategori yang masih ada menu belum ditunjukkan, supaya cadangan tidak berulang */
    var pilihJuring = function () {
      var B = K.map(function (k, i) { return i; }).filter(function (i) { return D.items.some(function (x) { return (K[i] === 'kejut' || x.k.indexOf(K[i]) >= 0) && lalu.indexOf(x.v + '/' + x.id) < 0; }); });
      if (!B.length) { lalu = lalu.slice(-1); return D.items.length > 1 ? pilihJuring() : 0; }
      return B[Math.floor(Math.random() * B.length)];
    };
    var pusing = function () {
      if (sibuk) return; sibuk = true; if (!isi.querySelector('.rd-w')) papar();
      var b = isi.querySelector('#rdGo'), g = isi.querySelector('svg'), i = pilihJuring(), a = 360 / K.length, tenang = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      b.disabled = true; b.textContent = L('Sekejap ya…', 'One moment…');
      var henti = 360 - (i * a + a / 2) + (Math.random() - .5) * a * .6, mula = sudut % 360; sudut = 360 * 5 + henti;
      var siap = function () { if (!hidup) return; sibuk = false; hasil(K[i]); };
      if (tenang || !g.animate) return setTimeout(siap, 300);
      g.style.transform = 'rotate(' + sudut + 'deg)';
      g.animate([{ transform: 'rotate(' + mula + 'deg)' }, { transform: 'rotate(' + sudut + 'deg)' }], { duration: 2600, easing: 'cubic-bezier(.12,.75,.15,1)' });
      setTimeout(siap, 2750);
    };
    var hasil = function (k) {
      var S = D.items.filter(function (x) { return k === 'kejut' || x.k.indexOf(k) >= 0; }), id = function (x) { return x.v + '/' + x.id; };
      var B = S.filter(function (x) { return lalu.indexOf(id(x)) < 0; }); if (!B.length) { lalu = lalu.slice(-1); B = S.filter(function (x) { return lalu.indexOf(id(x)) < 0; }); if (!B.length) B = S; }
      var x = B[Math.floor(Math.random() * B.length)]; lalu.push(id(x));
      isi.setAttribute('data-k', k); isi.innerHTML = '<p style="font-weight:800;color:#14213d;margin:6px 0 10px;font-size:16px">' + KAT[k][0] + ' ' + esc(pick('rodad', EN() ? DAPATE : DAPAT)) + '</p><div class="rd-k">' + (x.img ? '<img src="' + esc(x.img) + '" alt="">' : '<div class="ph">' + KAT[k][0] + '</div>')
        + '<div style="min-width:0"><b>' + esc(x.n) + '</b><span>' + esc(String(x.shop).toUpperCase()) + '</span><span>' + x.km + ' km</span><strong>RM' + (+x.cp).toFixed(2) + '</strong></div></div>'
        + '<button type="button" class="rd-b go" id="rdP">' + L('Pesan ini', 'Order this') + '</button><div class="rd-2"><button type="button" class="rd-b" id="rdL">🎡 ' + L('Pusing lagi', 'Spin again') + '</button><button type="button" class="rd-b" id="rdS">' + L('Kongsi', 'Share') + '</button></div><p style="margin:8px 0 0;font-size:12.5px">' + L('Upah hantar dipaparkan sebelum anda sahkan.', 'Delivery fee is shown before you confirm.') + '</p>';
      isi.querySelector('#rdP').onclick = function () { buang(); c.pesan(x.v, x.id); };
      isi.querySelector('#rdL').onclick = function () { papar(); pusing(); };
      isi.querySelector('#rdS').onclick = function () {
        var u = location.origin + '/customer-shop.html?kedai=' + encodeURIComponent(x.v) + '&p=' + encodeURIComponent(x.id);
        var t = L('Tak tahu nak makan apa hari ini? 😄 Roda MYRIDERKU cadangkan *' + x.n + '* dari *' + String(x.shop).toUpperCase() + '*. Jom tengok menunya 👉 ', 'Can’t decide what to eat? 😄 The MYRIDERKU wheel suggests *' + x.n + '* from *' + String(x.shop).toUpperCase() + '*. Take a look 👉 ') + u;
        if (navigator.share) navigator.share({ text: t }).catch(function () {}); else window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener');
      };
    };
    var muat = function (l) {
      mesej(L('Mencari menu kedai yang sedang buka…', 'Finding menus from open shops…'));
      MYRIDERKU_V81.bajet('roda', { lat: +l.lat, lng: +l.lng }).then(function (r) {
        if (!hidup) return; D = r.data || {};
        if (!D.enabled) return mesej(L('Roda ini belum dibuka. Nanti kita cuba ya 🤍', 'The wheel is not open yet. Please try again later 🤍'));
        if (!(D.items || []).length) return mesej(L('Kedai makanan berdekatan sedang berehat. Jom tengok semua kedai dahulu 🤍', 'Food shops near you are resting now. Have a look at all shops first 🤍'), L('Lihat semua kedai', 'See all shops'), tutup);
        K = Object.keys(KAT).filter(function (k) { return k === 'kejut' || (D.kat || {})[k]; }); papar();
      }, function (e) { if (hidup) mesej((e && e.message) || L('Belum berjaya. Cuba lagi ya 🤍', 'That did not work. Please try again 🤍'), L('Cuba lagi', 'Try again'), function () { muat(l); }); });
    };
    var l = c.loc(); if (l && isFinite(l.lat) && isFinite(l.lng)) return muat(l);
    var minta = function () {
      if (!navigator.geolocation) return mesej(L('Telefon ini tidak menyokong lokasi.', 'This phone does not support location.'));
      mesej(L('Mengesan lokasi…', 'Finding your location…'));
      navigator.geolocation.getCurrentPosition(function (p) { var q = { lat: p.coords.latitude, lng: p.coords.longitude }; if (c.set) c.set(q); if (hidup) muat(q); }, function () { if (hidup) mesej(L('Lokasi belum dibenarkan. Hidupkan lokasi, kemudian cuba lagi ya 🤍', 'Location is off. Turn it on, then try again 🤍'), L('Cuba lagi', 'Try again'), minta); }, { timeout: 9000, maximumAge: 300000 });
    };
    mesej(L('Kami perlukan lokasi anda untuk mencari kedai yang sedang buka berdekatan.', 'We need your location to find open shops near you.'), L('📍 Guna lokasi saya', '📍 Use my location'), minta);
  }
  var sudah = false;
  function mount(box, c) {
    if (!box || !window.MYRIDERKU_V81 || !MYRIDERKU_V81.bajet) return; css();
    box.innerHTML = '<button type="button" class="rd-btn"><i>🎡</i><span>' + L('Nak makan apa hari ini?', 'What shall we eat today?') + '<small>' + L('Pusing roda, dapat idea dari kedai yang sedang buka', 'Spin for an idea from shops open now') + '</small></span></button>';
    box.firstChild.onclick = function () { buka(c); };
    if (!sudah && /[?&]roda=1\b/.test(location.search)) { sudah = true; buka(c); }
  }
  window.MRKRoda = { mount: mount, buka: buka };
})();
