/* MYRIDERKU — lokasi pengguna dinamik (seluruh Malaysia).
   Sumber: GPS (dengan kebenaran) → nama bandar/daerah/negeri melalui OpenStreetMap Nominatim (percuma),
   atau pilihan manual pengguna. Disimpan dalam telefon (localStorage) sahaja. TIADA lokasi lalai Kota Bharu.
   API: MRKLoc.get() → {city, district, state, lat, lng, src:'gps'|'manual', at} | null
        MRKLoc.onChange(fn) · MRKLoc.detect() · MRKLoc.pick() · MRKLoc.label(loc) · MRKLoc.bias() */
(function (g) {
  if (g.MRKLoc) return;
  var KEY = 'mrk-loc', subs = [], cur = null, busy = false, lastNomi = 0;
  var STATES = ['Johor', 'Kedah', 'Kelantan', 'Melaka', 'Negeri Sembilan', 'Pahang', 'Perak', 'Perlis', 'Pulau Pinang', 'Sabah', 'Sarawak', 'Selangor', 'Terengganu', 'W.P. Kuala Lumpur', 'W.P. Labuan', 'W.P. Putrajaya'];
  try { cur = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { cur = null; }
  if (cur && !(isFinite(cur.lat) && isFinite(cur.lng))) cur = null;
  /* 🌏 Pengguna di luar negara (cth. Mesir) memesan untuk keluarga di Malaysia: GPS mereka TIDAK dijadikan kawasan pesanan. */
  var dalamMY = function (l) { return l.lat >= 0.8 && l.lat <= 7.6 && l.lng >= 99.4 && l.lng <= 119.5; };
  if (cur && !dalamMY(cur)) cur = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var km = function (a, b) { var R = 6371, r = Math.PI / 180, dl = (b.lat - a.lat) * r, dg = (b.lng - a.lng) * r, x = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dg / 2) * Math.sin(dg / 2); return 2 * R * Math.asin(Math.sqrt(x)); };
  function save(v) { cur = v; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (_) {} subs.forEach(function (f) { try { f(v); } catch (_) {} }); }
  function nomi(url) {                      // dasar penggunaan Nominatim: ≤ 1 permintaan/saat
    var wait = Math.max(0, 1100 - (Date.now() - lastNomi)); lastNomi = Date.now() + wait;
    return new Promise(function (r) { setTimeout(r, wait); }).then(function () { return fetch(url, { headers: { 'Accept-Language': 'ms,en' } }); })
      .then(function (r) { if (!r.ok) throw new Error('nominatim ' + r.status); return r.json(); });
  }
  function fromAddr(a, lat, lng, src) {
    a = a || {};
    var city = a.city || a.town || a.municipality || a.village || a.suburb || a.county || '';
    var district = a.county || a.state_district || a.district || '';
    var state = a.state || a.region || '';
    if (/kuala lumpur/i.test(state + city)) { state = 'W.P. Kuala Lumpur'; city = city || 'Kuala Lumpur'; }
    if (district && district === city) district = '';
    return { city: city, district: district, state: state, country: a.country_code ? String(a.country_code).toUpperCase() : '', lat: lat, lng: lng, src: src, at: Date.now() };
  }
  function reverse(lat, lng, src) {
    return nomi('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=12&lat=' + lat + '&lon=' + lng)
      .then(function (j) { return fromAddr(j && j.address, lat, lng, src); });
  }
  /** GPS → kemas kini jika belum ada, jika sumber bukan manual, atau jika berpindah > 1 km. Disemak semula setiap 60 s selagi app terbuka. */
  function detect(force) {
    if (busy || !navigator.geolocation) return Promise.resolve(cur);
    busy = true;
    return new Promise(function (ok) {
      navigator.geolocation.getCurrentPosition(function (p) {
        var ll = { lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5) };
        if (!dalamMY(ll)) { busy = false; ok(cur); if (force) { if (document.getElementById('mrkLocPick')) document.getElementById('mrkLocPick').remove(); pick('Jauh di perantauan? 🤍 Kasih sayang tetap sampai. Pilih negeri dan bandar keluarga anda di Malaysia, dan kami cari kedai berhampiran mereka.'); } return; }
        if (!force && cur && cur.src === 'manual' && Date.now() - (cur.at || 0) < 6 * 36e5) { busy = false; ok(cur); return; }   // pilihan manual dihormati 6 jam, kemudian GPS automatik semula
        if (!force && cur && cur.src === 'gps' && cur.city && km(cur, ll) < 1) { busy = false; ok(cur); return; }
        reverse(ll.lat, ll.lng, 'gps').then(function (v) { busy = false; save(v); ok(v); })
          .catch(function () { busy = false; if (!cur || cur.src !== 'manual') save({ city: '', district: '', state: '', lat: ll.lat, lng: ll.lng, src: 'gps', at: Date.now() }); ok(cur); });
      }, function (e) { busy = false; ok(cur); if (force && !document.getElementById('mrkLocPick')) pick(e && e.code === 1 ? 'GPS tidak dibenarkan. Pilih lokasi anda secara manual.' : 'Lokasi tidak dapat dikesan. Pilih lokasi anda secara manual.'); },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 45000 });
    });
  }
  function label(v) {
    v = v || cur; if (!v) return { main: 'Pilih lokasi', sub: 'Tekan untuk tetapkan' };
    var main = v.city || v.district || v.state || 'Lokasi semasa', sub = [v.district && v.district !== main ? v.district : '', v.state && v.state !== main ? v.state : ''].filter(Boolean).join(', ');
    return { main: main, sub: sub || (v.src === 'gps' ? 'Lokasi GPS' : 'Dipilih manual') };
  }
  /** Bias carian alamat: kawasan pengguna (bukan Kota Bharu tetap). */
  function bias() {
    if (!cur) return { suffix: ', Malaysia', viewbox: '' };
    var d = 0.35, vb = '&viewbox=' + (cur.lng - d) + ',' + (cur.lat + d) + ',' + (cur.lng + d) + ',' + (cur.lat - d);
    return { suffix: ', ' + [cur.city, cur.state].filter(Boolean).join(', '), viewbox: vb, place: [cur.city, cur.state].filter(Boolean).join(', ') };
  }
  /** Pilih lokasi secara manual: negeri + bandar/daerah, dicari di OpenStreetMap. */
  function pick(note) {
    var old = document.getElementById('mrkLocPick'); if (old) old.remove();
    var w = document.createElement('div'); w.id = 'mrkLocPick';
    w.innerHTML = '<style>#mrkLocPick{position:fixed;inset:0;z-index:9000;background:rgba(5,12,30,.55);display:flex;align-items:flex-end;justify-content:center}#mrkLocPick .bx{background:#fff;color:#0d1b2e;width:100%;max-width:520px;border-radius:22px 22px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));font-family:system-ui,sans-serif;box-shadow:0 -10px 40px rgba(0,0,0,.3)}#mrkLocPick h3{margin:0 0 4px;font-size:19px}#mrkLocPick p{margin:0 0 12px;color:#4a5568;font-size:14px;line-height:1.45}#mrkLocPick label{display:block;font-weight:700;font-size:13px;margin:10px 0 4px}#mrkLocPick select,#mrkLocPick input{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:11px 12px;border:1.5px solid #cfd6e4;border-radius:12px;background:#fff;color:#111}#mrkLocPick .r{display:flex;gap:8px;margin-top:14px}#mrkLocPick button{flex:1;font:inherit;font-weight:800;font-size:15px;padding:12px;border-radius:12px;border:1.5px solid #cbd3dc;background:#fff;color:#0d1b2e;cursor:pointer}#mrkLocPick button.p{background:#c8102e;border-color:#c8102e;color:#fff}#mrkLocPick .m{min-height:1.2em;margin-top:8px;font-size:13.5px;color:#a40e24}</style>'
      + '<div class="bx" role="dialog" aria-modal="true" aria-label="Pilih lokasi"><h3>📍 Lokasi anda</h3><p>' + esc(note || 'Pilih negeri dan bandar/daerah anda. Ini digunakan untuk paparan dan carian alamat berdekatan.') + '</p>'
      + '<label for="mlState">Negeri</label><select id="mlState"><option value="">— Pilih negeri —</option>' + STATES.map(function (s) { return '<option' + (cur && cur.state === s ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select>'
      + '<label for="mlCity">Bandar / daerah</label><input id="mlCity" maxlength="60" placeholder="Contoh: Shah Alam, Kuantan, Kota Kinabalu" value="' + esc(cur && cur.src === 'manual' ? cur.city : '') + '">'
      + '<div class="m" aria-live="polite"></div>'
      + '<div class="r">' + (navigator.geolocation ? '<button type="button" data-gps>📡 Guna GPS</button>' : '') + '<button type="button" class="p" data-ok>Simpan lokasi</button></div>'
      + '<div class="r" style="margin-top:8px"><button type="button" data-x>Tutup</button></div></div>';
    document.body.appendChild(w);
    var m = w.querySelector('.m'), close = function () { w.remove(); };
    w.addEventListener('click', function (e) {
      if (e.target === w || e.target.closest('[data-x]')) return close();
      if (e.target.closest('[data-gps]')) { m.style.color = '#4a5568'; m.textContent = 'Mengesan lokasi…'; var at0 = cur && cur.at; detect(true).then(function (v) { if (v && v.src === 'gps' && v.at !== at0) close(); else { m.style.color = '#a40e24'; m.textContent = 'GPS tidak dapat digunakan. Pilih secara manual.'; } }); return; }
      if (e.target.closest('[data-ok]')) {
        var st = w.querySelector('#mlState').value, ct = w.querySelector('#mlCity').value.trim();
        if (!st) { m.textContent = 'Pilih negeri dahulu.'; return; }
        m.style.color = '#4a5568'; m.textContent = 'Mencari lokasi…';
        nomi('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&addressdetails=1&countrycodes=my&q=' + encodeURIComponent([ct, st.replace(/^W\.P\.\s*/, ''), 'Malaysia'].filter(Boolean).join(', ')))
          .then(function (j) {
            if (!j || !j[0]) { m.style.color = '#a40e24'; m.textContent = 'Lokasi tidak dijumpai. Semak ejaan bandar/daerah.'; return; }
            var v = fromAddr(j[0].address, +(+j[0].lat).toFixed(5), +(+j[0].lon).toFixed(5), 'manual');
            v.state = st; if (ct) v.city = ct.replace(/\b\w/g, function (c) { return c.toUpperCase(); });
            save(v); close();
          }).catch(function () { m.style.color = '#a40e24'; m.textContent = 'Tiada sambungan internet. Cuba lagi.'; });
      }
    });
    setTimeout(function () { var s = w.querySelector(cur ? '#mlCity' : '#mlState'); if (s) s.focus(); }, 50);
  }
  /* 📍 AUTO: kesan lokasi sendiri setiap kali app dibuka — senyap jika kebenaran GPS sudah diberi; minta sekali jika belum ada lokasi langsung. */
  function auto() {
    if (!navigator.geolocation) return;
    var go = function () { detect(false); };
    try {
      if (navigator.permissions && navigator.permissions.query) navigator.permissions.query({ name: 'geolocation' }).then(function (r) { if (r.state === 'granted' || (r.state === 'prompt' && !cur)) go(); }, function () { if (!cur) go(); });
      else if (!cur) go();
    } catch (_) { if (!cur) go(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(auto, 600); }); else setTimeout(auto, 600);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && (!cur || Date.now() - (cur.at || 0) > 15 * 60e3)) auto(); });
  /* Lokasi semasa: selagi app di skrin, semak setiap 60 s (nama hanya diminta semula bila berpindah > 1 km). */
  setInterval(function () { if (document.visibilityState === 'visible') auto(); }, 60000);
  g.MRKLoc = { get: function () { return cur; }, onChange: function (f) { subs.push(f); }, detect: detect, pick: pick, label: label, bias: bias, STATES: STATES };
})(window);
