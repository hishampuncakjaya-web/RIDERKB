/* MYRIDERKU — 🏮 Bazar Ramadan Online (halaman penuh). Data sebenar dari jadual('bazar') (juadah ditanda vendor "Juadah Berbuka"),
   waktu berbuka anggaran dari jadual('info') (tetapan Admin — rujuk jadual solat rasmi). Harga, bayaran & pra-pesanan = aliran kedai sedia ada.
   Tapis kategori = padanan kata kunci pada nama juadah (anggaran). Jarak = dari lokasi anda (jika dibenarkan) ke kedai/gerai. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rm = function (n) { return 'RM' + (+n || 0).toFixed(2); };
  var KAT = [['semua', 'Semua'], ['kuih', '🍡 Kuih-muih', /kuih|karipap|popia|cucur|onde|seri muka|lepat|apam|tepung|bingka|kole|akok|putu|donut|kek|puding|tart|samosa|roti john|murtabak|tauhu|keropok/i],
      ['lauk', '🍛 Lauk & nasi', /nasi|lauk|ayam|daging|ikan|kambing|gulai|kari|rendang|sup|mee|mi |bihun|kuey|laksa|satay|sate|bubur|lemang|ketupat|percik|solok|kerabu|dagang/i],
      ['air', '🥤 Minuman', /air|teh|kopi|jus|sirap|bandung|soya|tebu|cendol|leng chee|kelapa|milo|laici|mangga|tembikai|katira|susu/i], ['lain', '✨ Lain-lain']];
  var S = { items: [], kat: 'semua', tapak: '', q: '', me: null, info: null, ff: {} };
  var V = function () { return window.MYRIDERKU_V81; };
  var katOf = function (n) { for (var i = 1; i < 4; i++) if (KAT[i][2].test(n)) return KAT[i][0]; return 'lain'; };
  var km = function (x) { if (!S.me || x.lat == null) return null; var r = Math.PI / 180, a = Math.sin((x.lat - S.me[0]) * r / 2), b = Math.sin((x.lng - S.me[1]) * r / 2), h = a * a + Math.cos(S.me[0] * r) * Math.cos(x.lat * r) * b * b; return 12742 * Math.asin(Math.sqrt(h)); };
  var dur = function (ms) { var m = Math.max(0, Math.round(ms / 6e4)); return (m >= 60 ? Math.floor(m / 60) + 'j ' : '') + (m % 60) + 'm'; };

  function hero() {
    var i = S.info, t = i && i.today;
    var cd = t ? (t.iftarAt > Date.now() ? '🌙 Berbuka ≈ ' + esc(t.iftar) + ' · lagi ' + dur(t.iftarAt - Date.now()) : '🌙 Selamat berbuka!') :
      i && i.startsAt ? '🌙 Ramadan bermula dalam ' + Math.max(1, Math.ceil((i.startsAt - Date.now()) / 864e5)) + ' hari' : '';
    return '<div class="bz-hero"><b>🏮 Juadah kegemaran, tanpa bersesak di bazar.</b><span>Bazar sesak, parking jauh, dan juadah kegemaran selalu habis sebelum sempat sampai — penat berpuasa jadi berganda. Kita semua pernah begitu. Di sini, pra-pesan dari gerai & kedai berhampiran ikut slot berbuka — ambil sendiri atau Rider hantar. 👇 Pilih juadah anda.</span>' +
      (cd ? '<div class="bz-cd" id="bzCd">' + cd + (t ? ' · hari ke-' + t.day : '') + '</div>' : '') + '</div>';
  }
  function draw() {
    var root = $('#bz'); if (!root) return;
    var tps = {}; S.items.forEach(function (x) { if (x.tapak) tps[x.tapak] = (tps[x.tapak] || 0) + 1; });
    var q = S.q.toLowerCase();
    var list = S.items.filter(function (x) { return (S.kat === 'semua' || x.kat === S.kat) && (!S.tapak || x.tapak === S.tapak) && (!q || (x.n + ' ' + x.shop).toLowerCase().indexOf(q) >= 0); });
    if (S.me) list.sort(function (a, b) { return (a.km == null ? 1e9 : a.km) - (b.km == null ? 1e9 : b.km); });
    root.innerHTML = hero() +
      '<div class="bz-act"><a href="#" id="bzSh"><b>📤 Kongsi Bazar</b>ajak keluarga & kawan pra-pesan</a>' + (S.ff.hantarHadiah ? '<a href="customer-shop.html"><b>🎁 Hantar juadah</b>kepada ibu bapa, jiran & kawan</a>' : '') +
      (S.ff.sumbangHidangan ? '<a href="customer-shop.html?sumbang=1"><b>🤲 Sumbang juadah</b>untuk anak yatim, tahfiz & asnaf</a>' : '') + '</div>' +
      '<div class="ps-search"><input id="bzQ" placeholder="Cari juadah atau kedai…" value="' + esc(S.q) + '"></div>' +
      '<div class="ps-cats">' + KAT.map(function (k) { return '<button type="button" class="ps-chip' + (S.kat === k[0] ? ' on' : '') + '" data-k="' + k[0] + '">' + k[1] + '</button>'; }).join('') + '</div>' +
      (Object.keys(tps).length ? '<div class="ps-cats"><button type="button" class="ps-chip' + (!S.tapak ? ' on' : '') + '" data-t="">📍 Semua tapak</button>' + Object.keys(tps).sort().map(function (t) { return '<button type="button" class="ps-chip' + (S.tapak === t ? ' on' : '') + '" data-t="' + esc(t) + '">🏮 ' + esc(t) + ' (' + tps[t] + ')</button>'; }).join('') + '</div>' : '') +
      (!S.me ? '<button type="button" class="ps-chip" id="bzGps" style="margin-top:6px">📍 Susun ikut jarak dari saya</button>' : '') +
      (list.length ? '<div class="ps-grid">' + list.map(function (x) {
        return '<a class="ps-it" style="text-decoration:none" href="customer-shop.html?kedai=' + encodeURIComponent(x.v) + '&p=' + encodeURIComponent(x.k) + '">' + (x.img ? '<img src="' + esc(x.img) + '" alt="" loading="lazy">' : '<div class="ph" style="display:grid;place-items:center;font-size:40px">🍢</div>') +
          '<div><b>' + rm(x.cp) + '</b><span>' + esc(x.n) + '</span><small>' + esc(x.shop) + (x.km != null ? ' · ' + x.km.toFixed(1) + ' km' : '') + (x.open ? '' : ' · 🗓️ pra-pesan') + '</small>' +
          (x.tapak ? '<div class="bz-tp" style="padding:2px 0 0">🏮 ' + esc(x.tapak) + (x.lot ? ' · Lot ' + esc(x.lot) : '') + '</div>' : '') + '</div></a>';
      }).join('') + '</div>' : '<div class="ps-card ps-mut">' + (S.items.length ? 'Tiada juadah sepadan dengan tapisan.' : 'Juadah belum dimasukkan lagi — nantikan! 🌙 Anda peniaga? Pelanggan sedang mencari juadah berbuka di kawasan anda: tanda menu sebagai "🌙 Juadah Berbuka" di app Vendor dan jadi yang pertama dilihat.') + '</div>') +
      '<div class="ps-mut" style="margin-top:12px;font-size:11.5px">' + esc((S.info && S.info.note) || '') + ' Kategori ialah anggaran berdasarkan nama juadah.</div>';
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('#bzSh')) { e.preventDefault(); var u = location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + '/bazar.html', tx = window.MRKCopy ? MRKCopy.make('bazar', {}).text : 'Bazar Ramadan Online MYRIDERKU:';
      if (navigator.share) navigator.share({ title: 'Bazar Ramadan Online', text: tx, url: u }).catch(function () {}); else window.open('https://wa.me/?text=' + encodeURIComponent(tx + ' ' + u), '_blank', 'noopener'); return; }
    var b = e.target.closest('[data-k]'); if (b) { S.kat = b.dataset.k; draw(); return; }
    b = e.target.closest('[data-t]'); if (b) { S.tapak = b.dataset.t; draw(); return; }
    if (e.target.id === 'bzGps' && navigator.geolocation) { e.target.textContent = 'Mencari lokasi…'; navigator.geolocation.getCurrentPosition(function (p) { S.me = [p.coords.latitude, p.coords.longitude]; S.items.forEach(function (x) { x.km = km(x); }); draw(); }, function () { e.target.textContent = 'Lokasi tidak dibenarkan'; }, { enableHighAccuracy: false, timeout: 10000 }); }
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'bzQ') { S.q = e.target.value; var pos = e.target.selectionStart; draw(); var n = $('#bzQ'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (_) {} } } });
  (function start(n) {
    if (!V() || !V().jadual) { if (n < 50) return setTimeout(function () { start(n + 1); }, 200); return; }
    Promise.all([V().jadual('info', {}), V().jadual('bazar', { penuh: true }), V().featureFlags ? V().featureFlags().catch(function () { return null; }) : null]).then(function (r) {
      S.info = r[0].data; window.MRK_RAM = !!S.info.today; S.items = (r[1].data.items || []).map(function (x) { x.kat = katOf(x.n); x.km = null; return x; });
      S.ff = (r[2] && r[2].data && r[2].data.flags) || {};
      if (!S.info.ram) { $('#bz').innerHTML = hero() + '<div class="ps-card ps-mut">🌙 Bazar Ramadan Online akan dibuka bila tiba Ramadan. Tahun ini, tak perlu lagi beratur panjang atau pulang dengan tangan kosong — pra-pesan juadah dari gerai berhampiran terus dari telefon. Nantikan!</div>'; return; }
      draw();
      setInterval(function () { var t = S.info.today, el = $('#bzCd'); if (el && t) el.innerHTML = (t.iftarAt > Date.now() ? '🌙 Berbuka ≈ ' + esc(t.iftar) + ' · lagi ' + dur(t.iftarAt - Date.now()) : '🌙 Selamat berbuka!') + ' · hari ke-' + t.day; }, 30000);
    }).catch(function (e) { $('#bz').innerHTML = '<div class="ps-card ps-mut">' + esc(e.message || 'Ralat memuatkan Bazar.') + '</div>'; });
  })(0);
})();
