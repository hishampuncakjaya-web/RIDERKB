/* MYRIDERKU ADMIN PRO — RADAR LANGSUNG (Live Operations).
   Data masa nyata terus daripada Firebase Realtime Database (riders, orders) dengan sesi Admin — dibaca sahaja, TIADA penulisan.
   Peta OpenStreetMap + Leaflet + Leaflet.markercluster (sumber terbuka, percuma). Jejak laluan disimpan dalam pelayar sahaja (tidak dihantar ke mana-mana).
   Tugasan Rider kekal di Senarai Order sedia ada (admin.html?tab=order) — aliran sedia ada tidak diduakan.
   Ciri daripada Peta asal yang dikekalkan: laluan jalan sebenar (OSRM awam, sama seperti Peta asal), Kamera/AES (hazards), cuaca kawasan peta (Open-Meteo),
   Lokasi saya, skrin penuh, senarai Rider, umur isyarat. Semua percuma tanpa kunci API. */
(function (g) {
  'use strict';
  var ONLINE_MS = 120000, RECENT_MS = 900000, TRAIL_MS = 600000, GLIDE_MS = 1400;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var km = function (a, b) { var R = 6371, t = Math.PI / 180, dLa = (b[0] - a[0]) * t, dLo = (b[1] - a[1]) * t, x = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a[0] * t) * Math.cos(b[0] * t) * Math.sin(dLo / 2) * Math.sin(dLo / 2); return 2 * R * Math.asin(Math.sqrt(x)); };
  var ago = function (t) { if (!t) return 'tidak diketahui'; var s = Math.max(0, Math.round((Date.now() - t) / 1000)); return s < 60 ? s + ' saat lalu' : s < 3600 ? Math.round(s / 60) + ' min lalu' : Math.round(s / 3600) + ' jam lalu'; };
  var waMY = function (p) { var d = String(p || '').replace(/\D/g, ''); if (!d) return ''; if (d.charAt(0) === '0') d = '6' + d; return d; };
  var ST = { online: ['Online', '#10B981'], tugas: ['Menuju lokasi ambil', '#F59E0B'], hantar: ['Menghantar', '#EF4444'], lama: ['Isyarat lama', '#94A3B8'] };
  var OST = { baru: 'Menunggu Rider', diterima: 'Rider menuju lokasi ambil', diambil: 'Dalam penghantaran' };
  var ICON = {
    search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35', x: 'M18 6L6 18M6 6l12 12', phone: 'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z',
    msg: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z', target: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', expand: 'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7', fs: 'M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3', loc: 'M12 2v3M12 19v3M2 12h3M19 12h3M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z', users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75', list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01'
  };
  var I = function (n) { return '<svg class="i" viewBox="0 0 24 24"><path d="' + ICON[n] + '"/></svg>'; };

  var R = { on: false };
  function css() {
    if (document.getElementById('rk-css')) return;
    var s = document.createElement('style'); s.id = 'rk-css';
    s.textContent = [
      '.rk{position:relative;height:calc(100vh - 64px);height:calc(100dvh - 64px);min-height:420px;background:var(--panel2);overflow:hidden}',
      '.rk #rkmap{position:absolute;inset:0;z-index:1;background:#dfe6ee}[data-theme=dark] .rk #rkmap{background:#0b1424}',
      '[data-theme=dark] .rk .leaflet-tile-pane{filter:invert(1) hue-rotate(180deg) brightness(.92) contrast(.88) saturate(.6)}',
      '.rk .glass{background:color-mix(in srgb,var(--panel) 90%,transparent);backdrop-filter:blur(10px) saturate(1.5);-webkit-backdrop-filter:blur(10px) saturate(1.5);border:1px solid var(--line);box-shadow:var(--sh2);border-radius:14px}',
      '.rk-top{position:absolute;z-index:500;top:12px;left:12px;right:12px;display:flex;gap:10px;align-items:flex-start;pointer-events:none}.rk-top>*{pointer-events:auto}',
      '.rk-tool{display:flex;flex-direction:column;gap:8px;padding:10px;width:410px;max-width:100%}',
      '.rk-s{position:relative}.rk-s input{width:100%;height:38px;border-radius:10px;border:1px solid var(--line);background:var(--panel);color:var(--ink);padding:0 10px 0 34px;font:inherit;font-size:13px;outline:none}.rk-s svg{position:absolute;left:10px;top:10px;color:var(--mut)}',
      '.rk-sr{position:absolute;top:42px;left:0;right:0;background:var(--panel);border:1px solid var(--line);border-radius:12px;box-shadow:var(--sh2);padding:5px;max-height:260px;overflow:auto;z-index:2}.rk-sr button{display:flex;gap:9px;align-items:center;width:100%;padding:8px 9px;border:0;background:none;border-radius:8px;cursor:pointer;text-align:left;color:var(--ink);font:inherit;font-size:13px}.rk-sr button:hover{background:var(--chip)}',
      '.rk-ch{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}.rk-ch::-webkit-scrollbar{display:none}',
      '.rk-ch button{flex:none;border:1px solid var(--line);background:var(--panel);color:var(--mut);border-radius:99px;padding:5px 11px;font:700 12px Inter,system-ui;cursor:pointer;display:flex;align-items:center;gap:6px;white-space:nowrap}',
      '.rk-ch button.on{background:var(--navy);border-color:var(--navy);color:#fff}[data-theme=dark] .rk-ch button.on{background:var(--yellow);border-color:var(--yellow);color:#4A0B13}.rk-ch i{width:8px;height:8px;border-radius:50%;display:inline-block}',
      '.rk-stats{display:flex;margin-left:auto;padding:6px}.rk-stats div{padding:4px 12px;border-right:1px solid var(--line);text-align:center;min-width:70px}.rk-stats div:last-child{border:0}',
      '.rk-stats b{display:block;font-size:20px;font-weight:800;font-variant-numeric:tabular-nums;line-height:1.2}.rk-stats span{font-size:10.5px;font-weight:800;letter-spacing:.4px;color:var(--mut);text-transform:uppercase;white-space:nowrap}',
      '.rk-live{display:inline-flex;align-items:center;gap:6px;font-size:10.5px;font-weight:800;letter-spacing:.6px;color:var(--ok)}.rk-live i{width:8px;height:8px;border-radius:50%;background:var(--ok);animation:rkp 1.6s infinite}@keyframes rkp{0%{box-shadow:0 0 0 0 rgba(16,185,129,.55)}100%{box-shadow:0 0 0 9px rgba(16,185,129,0)}}',
      '.rk-lg{position:absolute;z-index:500;left:12px;bottom:26px;display:flex;gap:12px;flex-wrap:wrap;padding:8px 12px;font-size:11.5px;font-weight:700;color:var(--mut)}.rk-lg i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px}',
      '.rk-btns{position:absolute;z-index:500;right:10px;bottom:112px;transition:right .22s ease;display:flex;flex-direction:column;gap:8px}.rk-btns button{width:42px;height:42px;display:grid;place-items:center;border-radius:12px;cursor:pointer;color:var(--ink)}',
      '@media (min-width:861px){.rk-ch[data-t]{flex-wrap:wrap;overflow:visible}}',
      '@media (min-width:861px) and (max-width:1599px){.rk.pn .rk-stats{display:none}}',
      '@media (min-width:861px){.rk.pn .rk-stats{margin-right:384px}.rk.pn .rk-btns{right:392px}.rk.pn .leaflet-bottom.leaflet-right{margin-right:382px}.rk .leaflet-bottom.leaflet-right,.rk-stats{transition:margin .22s ease}}',
      '.rk-pn{position:absolute;z-index:600;top:12px;right:12px;bottom:12px;width:370px;display:flex;flex-direction:column;overflow:hidden;transform:translateX(calc(100% + 20px));transition:transform .22s ease}.rk-pn.open{transform:none}',
      '.rk-ph{display:flex;align-items:flex-start;gap:12px;padding:16px 16px 12px;border-bottom:1px solid var(--line)}.rk-ph h3{margin:0;font-size:17px;font-weight:800;letter-spacing:-.2px}.rk-ph small{color:var(--mut);font-weight:600;font-size:12px}',
      '.rk-av{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;color:#fff;font-weight:800;font-size:17px;flex:none}',
      '.rk-pb{padding:14px 16px;overflow:auto;flex:1}.rk-kv{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px}.rk-kv div{background:var(--panel2);border:1px solid var(--line);border-radius:11px;padding:8px 10px}.rk-kv span{display:block;font-size:10.5px;font-weight:800;letter-spacing:.4px;color:var(--mut);text-transform:uppercase}.rk-kv b{font-size:14px;font-variant-numeric:tabular-nums}',
      '.rk-h4{font-size:11px;font-weight:800;letter-spacing:.6px;color:var(--mut);text-transform:uppercase;margin:14px 0 8px}',
      '.rk-o{border:1px solid var(--line);border-radius:11px;padding:10px 12px;margin-bottom:8px;font-size:13px;cursor:pointer;background:var(--panel)}.rk-o:hover{border-color:#b9c6da}.rk-o b{font-size:13.5px}.rk-o small{display:block;color:var(--mut);margin-top:2px}',
      '.rk-acts{display:flex;gap:8px;flex-wrap:wrap;padding:12px 16px 16px;border-top:1px solid var(--line)}.rk-acts .btn{flex:1;justify-content:center;min-width:120px}',
      '.rk-x{margin-left:auto;width:34px;height:34px;border-radius:10px;border:1px solid var(--line);background:var(--panel);display:grid;place-items:center;cursor:pointer;color:var(--ink);flex:none}',
      '.rk-mk{position:relative;width:34px;height:34px}.rk-mk .rk-b{position:absolute;inset:3px;border-radius:50%;border:2.5px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35);display:grid;place-items:center}',
      '.rk-mk .rk-ar{position:absolute;inset:0;transition:transform .6s ease}.rk-mk .rk-ar::before{content:"";position:absolute;left:50%;top:-6px;margin-left:-6px;border-left:6px solid transparent;border-right:6px solid transparent;border-bottom:9px solid var(--c)}',
      '.rk-mk .rk-b::after{content:"";width:8px;height:8px;border-radius:50%;background:#fff}.rk-mk.sel .rk-b{box-shadow:0 0 0 5px color-mix(in srgb,var(--c) 35%,transparent),0 2px 8px rgba(0,0,0,.35)}',
      '.rk-mk .rk-l{position:absolute;top:36px;left:50%;transform:translateX(-50%);white-space:nowrap;background:rgba(74,11,19,.88);color:#fff;font:700 10.5px Inter,system-ui;padding:2px 7px;border-radius:6px;pointer-events:none}',
      '.rk-mk.lama .rk-b{opacity:.6}.rk-mk.lama .rk-ar{display:none}',
      '.rk-pin{position:relative;width:30px;height:38px}.rk-pin .p{position:absolute;left:3px;top:0;width:24px;height:24px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:var(--c);border:2.5px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35)}',
      '.rk-pin .p::after{content:"";position:absolute;left:6px;top:6px;width:7px;height:7px;border-radius:50%;background:#fff}',
      '.rk-pin .rk-l{position:absolute;top:30px;left:50%;transform:translateX(-50%);white-space:nowrap;background:var(--c);color:#fff;font:800 10.5px Inter,system-ui;padding:2px 7px;border-radius:6px;pointer-events:none}',
      '.rk-cl{width:44px;height:44px;border-radius:50%;background:rgba(74,11,19,.9);color:#D3122A;border:3px solid rgba(211,18,42,.55);display:grid;place-items:center;font:800 14px Inter,system-ui;box-shadow:0 3px 12px rgba(0,0,0,.35)}',
      '.rk:fullscreen{height:100vh}.rk.fsx{position:fixed;inset:0;z-index:2000;height:100vh;height:100dvh}',
      '.rk-wx{display:flex;align-items:center;gap:7px;font-size:12px;font-weight:600;color:var(--mut);padding:2px 2px 0;min-height:18px}.rk-wx b{color:var(--ink)}',
      '.rk-hz{width:28px;height:28px;border-radius:50%;background:#fff;border:2px solid #4A0B13;display:grid;place-items:center;font-size:14px;box-shadow:0 2px 8px rgba(0,0,0,.3)}',
      '.rk-li{display:flex;align-items:center;gap:10px;padding:9px 10px;border:1px solid var(--line);border-radius:11px;margin-bottom:6px;cursor:pointer;background:var(--panel);font-size:13px}.rk-li:hover{border-color:#b9c6da}.rk-li i{width:10px;height:10px;border-radius:50%;flex:none}.rk-li span{flex:1;min-width:0}.rk-li small{display:block;color:var(--mut);font-size:11.5px}.rk-li em{font-style:normal;font-size:11.5px;color:var(--mut);white-space:nowrap}',
      '.rk-toast{position:absolute;z-index:700;left:50%;bottom:90px;transform:translateX(-50%);background:#4A0B13;color:#fff;font-weight:700;font-size:13px;padding:9px 14px;border-radius:11px;box-shadow:var(--sh2);max-width:90%;text-align:center}',
      '.rk-emp{position:absolute;z-index:500;left:50%;top:50%;transform:translate(-50%,-50%);padding:14px 18px;font-weight:700;font-size:13px;color:var(--mut);text-align:center}',
      '@media (max-width:860px){.rk-top{flex-direction:column;gap:8px}.rk-tool{width:100%;padding:8px}.rk-stats{margin:0;width:100%;padding:4px}.rk-stats div{flex:1;min-width:0;padding:3px 4px}.rk-stats b{font-size:16px}.rk-stats span{font-size:8.5px;letter-spacing:.2px}',
      '  .rk-pn{top:auto;left:0;right:0;bottom:0;width:auto;max-height:62%;border-radius:18px 18px 0 0;transform:translateY(105%)}.rk-pn.open{transform:none}.rk-pn::before{content:"";display:block;width:40px;height:4px;border-radius:9px;background:var(--line);margin:8px auto 0}',
      '  .rk-lg{bottom:22px;font-size:10.5px;gap:8px;padding:6px 9px;max-width:calc(100% - 80px)}.rk-btns{bottom:108px}}'
    ].join('\n');
    document.head.appendChild(s);
  }

  function status(u, r) {
    var a = R.act[u];
    if (a) return a.status === 'diambil' ? 'hantar' : 'tugas';
    return (r.online === true && r.t && Date.now() - r.t < ONLINE_MS) ? 'online' : 'lama';
  }
  function visible(u, r) {
    if (!r || r.approved !== true || r.suspended === true || r.lat == null || r.lng == null) return false;
    var recent = r.online === true && r.t && Date.now() - r.t < RECENT_MS;
    return !!(recent || R.act[u]);
  }
  function mkIcon(u, r, st) {
    var c = ST[st][1], hd = (r.heading != null && isFinite(+r.heading) && st !== 'lama') ? Math.round(+r.heading) : null;
    return L.divIcon({ className: '', iconSize: [34, 34], iconAnchor: [17, 17],
      html: '<div class="rk-mk ' + st + (R.sel && R.sel.k === 'r' && R.sel.id === u ? ' sel' : '') + '" style="--c:' + c + '" data-rider="' + esc(u) + '">' + (hd != null ? '<div class="rk-ar" style="transform:rotate(' + hd + 'deg)"></div>' : '') +
        '<div class="rk-b" style="background:' + c + '"></div>' + (R.labels ? '<div class="rk-l">' + esc(String(r.name || 'Rider').split(' ')[0]) + (st !== 'lama' && r.spd != null ? ' · ' + Math.round(+r.spd) + ' km/j' : '') + (st === 'lama' && r.t ? ' · isyarat ' + ago(+r.t) : '') + '</div>' : '') + '</div>' });
  }
  function waitColor(m) { return m >= 10 ? '#DC2626' : m >= 5 ? '#D97706' : '#2563EB'; }
  function pinIcon(o) {
    var m = Math.max(0, Math.round((Date.now() - (+o.createdAt || Date.now())) / 60000)), c = waitColor(m);
    return L.divIcon({ className: '', iconSize: [30, 38], iconAnchor: [15, 28],
      html: '<div class="rk-pin" style="--c:' + c + '" data-order="' + esc(o.k) + '"><div class="p"></div><div class="rk-l">' + esc(o.ref || '') + ' · ' + m + ' min</div></div>' });
  }
  function glide(m, to) {
    var from = m.getLatLng(); if (from.lat === to[0] && from.lng === to[1]) return;
    if (km([from.lat, from.lng], to) > 3) { m.setLatLng(to); return; }
    var t0 = performance.now(); m._rkTo = to;
    (function step(t) { if (m._rkTo !== to) return; var p = Math.min(1, (t - t0) / GLIDE_MS), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      m.setLatLng([from.lat + (to[0] - from.lat) * e, from.lng + (to[1] - from.lng) * e]); if (p < 1) requestAnimationFrame(step); })(t0);
  }

  function computeAct() {
    R.act = {}; R.byRider = {};
    Object.keys(R.orders).forEach(function (k) { var o = R.orders[k]; if (!o || !o.riderUid) return;
      if (o.status === 'diterima' || o.status === 'diambil') { (R.byRider[o.riderUid] = R.byRider[o.riderUid] || []).push(Object.assign({ k: k }, o));
        if (!R.act[o.riderUid] || o.status === 'diambil') R.act[o.riderUid] = o; } });
  }
  function waiting() {
    return Object.keys(R.orders).map(function (k) { return Object.assign({ k: k }, R.orders[k]); })
      .filter(function (o) { return o && o.status === 'baru' && !o.riderUid && !o.payHold && o.pick && isFinite(+o.pick.lat) && isFinite(+o.pick.lng); });
  }
  function pass(st) { return R.f === 'semua' || R.f === st || (R.f === 'aktif' && (st === 'tugas' || st === 'hantar')); }

  function drawRiders() {
    var seen = {}, now = Date.now(), n = { online: 0, tugas: 0, hantar: 0, lama: 0 };
    Object.keys(R.riders).forEach(function (u) {
      var r = R.riders[u]; if (!visible(u, r)) return; var st = status(u, r); n[st]++;
      if (!pass(st)) return; seen[u] = 1;
      var ll = [+r.lat, +r.lng], m = R.mk[u];
      if (!m) { m = R.mk[u] = L.marker(ll, { icon: mkIcon(u, r, st), zIndexOffset: 900, keyboard: false }); m.on('click', function () { select('r', u); }); m._rkSt = st; R.cluster.addLayer(m); }
      else { glide(m, ll); var key = st + '|' + Math.round(+r.heading || 0) + '|' + Math.round(+r.spd || 0) + '|' + (R.sel && R.sel.id === u) + '|' + R.labels + '|' + (st === 'lama' ? ago(+r.t) : ''); if (m._rkKey !== key) { m.setIcon(mkIcon(u, r, st)); } m._rkKey = key; }
      m._rkKey = st + '|' + Math.round(+r.heading || 0) + '|' + Math.round(+r.spd || 0) + '|' + (R.sel && R.sel.id === u) + '|' + R.labels + '|' + (st === 'lama' ? ago(+r.t) : '');
      /* jejak laluan (dalam pelayar sahaja) */
      var tr = R.tr[u] = (R.tr[u] || []).filter(function (p) { return now - p[2] < TRAIL_MS; }), last = tr[tr.length - 1];
      if (!last || km([last[0], last[1]], ll) > 0.008) tr.push([ll[0], ll[1], now]);
    });
    Object.keys(R.mk).forEach(function (u) { if (!seen[u]) { R.cluster.removeLayer(R.mk[u]); delete R.mk[u]; } });
    R.trails.clearLayers();
    if (R.showTrail) Object.keys(R.tr).forEach(function (u) { var tr = R.tr[u]; if (!seen[u] || tr.length < 2) return;
      var st = status(u, R.riders[u]); L.polyline(tr.map(function (p) { return [p[0], p[1]]; }), { color: ST[st][1], weight: 3.5, opacity: .7, lineCap: 'round', className: 'rk-trail', interactive: false }).addTo(R.trails); });
    return n;
  }
  function drawPins() {
    var seen = {}, W = waiting();
    W.forEach(function (o) { if (!R.seenW[o.k]) { R.seenW[o.k] = 1; if (R.primed) { R.newWait++; if (R.sound) beep(); } } }); R.primed = R.primed || R.loaded;
    if (R.showWait) W.forEach(function (o) { seen[o.k] = 1; var ll = [+o.pick.lat, +o.pick.lng], p = R.pins[o.k];
      if (!p) { p = R.pins[o.k] = L.marker(ll, { icon: pinIcon(o), zIndexOffset: 1000, keyboard: false }).addTo(R.pinLayer); p.on('click', function () { select('o', o.k); }); }
      else { p.setLatLng(ll); p.setIcon(pinIcon(o)); } });
    Object.keys(R.pins).forEach(function (k) { if (!seen[k]) { R.pinLayer.removeLayer(R.pins[k]); delete R.pins[k]; } });
    return W.length;
  }
  function render() {
    if (!R.on) return;
    computeAct(); var n = drawRiders(), w = drawPins();
    var set = function (id, v) { var e = R.el.querySelector('[data-n="' + id + '"]'); if (e) e.textContent = v; };
    set('online', n.online + n.tugas + n.hantar); set('bebas', n.online); set('tugas', n.tugas + n.hantar); set('wait', w); set('lama', n.lama);
    var emp = R.el.querySelector('.rk-emp'), any = Object.keys(R.mk).length + Object.keys(R.pins).length;
    emp.classList.toggle('hide', !!any || !R.loaded); emp.textContent = R.f === 'semua' ? 'Tiada Rider online dengan lokasi GPS sekarang.' : 'Tiada Rider dalam tapisan ini.';
    if (!R.fitted && R.loaded && any) { R.fitted = true; fitAll(); }
    if (R.sel) panel(); routes(); R.lastN = n;
    var tt = R.el.querySelector('[data-upd]'); if (tt) tt.textContent = 'LIVE · ' + new Date().toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
  function fitAll() {
    var pts = []; Object.keys(R.mk).forEach(function (u) { var l = R.mk[u].getLatLng(); pts.push([l.lat, l.lng]); });
    Object.keys(R.pins).forEach(function (k) { var l = R.pins[k].getLatLng(); pts.push([l.lat, l.lng]); });
    if (pts.length === 1) R.map.setView(pts[0], 14); else if (pts.length) R.map.fitBounds(pts, { padding: [70, 70], maxZoom: 15 });
  }
  function getRoute(a, b) {   /* sama seperti Peta asal (common.js): OSRM awam, fallback kedua; null jika gagal → garis lurus */
    var q = a[1] + ',' + a[0] + ';' + b[1] + ',' + b[0] + '?overview=full&geometries=geojson';
    var hosts = ['https://router.project-osrm.org/route/v1/driving/', 'https://routing.openstreetmap.de/routed-car/route/v1/driving/'];
    var tryH = function (i) { if (i >= hosts.length) return Promise.resolve(null);
      var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, 8000);
      return fetch(hosts[i] + q, ctl ? { signal: ctl.signal } : {}).then(function (x) { return x.json(); }).then(function (j) { clearTimeout(t); return j.routes && j.routes[0] ? j.routes[0].geometry : tryH(i + 1); }, function () { clearTimeout(t); return tryH(i + 1); }); };
    return tryH(0);
  }
  function line(key, a, b, c, op, w, dash, used) {
    used[key] = 1; var rc = R.rc[key], now = Date.now();
    var need = !rc || km(rc.b, b) > 0.01 || (km(rc.a, a) > 0.08 && now - rc.t > 15000) || (!rc.geo && now - rc.t > 30000);
    if (need && !(rc && rc.busy)) { var e = R.rc[key] = { a: a, b: b, t: now, geo: rc && km(rc.b, b) <= 0.01 ? rc.geo : null, busy: true };
      getRoute(a, b).then(function (g) { e.busy = false; e.t = Date.now(); if (g) e.geo = g; if (R.on && R.rc[key] === e) routes(); }); rc = e; }
    var st = { color: c, weight: w, opacity: op, dashArray: dash, lineCap: 'round', lineJoin: 'round', className: 'rk-road', interactive: false };
    (rc && rc.geo ? L.geoJSON(rc.geo, { style: st, interactive: false }) : L.polyline([a, b], { color: c, weight: w, opacity: op * .8, dashArray: dash || '10 9', className: 'rk-straight', interactive: false })).addTo(R.rt);
  }
  function dot(ll, c, t, op) { L.circleMarker(ll, { radius: 6.5, color: '#fff', weight: 2.5, fillColor: c, fillOpacity: op, opacity: op, className: 'rk-pd' }).bindTooltip(esc(t), { direction: 'top', offset: [0, -6] }).addTo(R.rt); }
  function routes() {
    R.rt.clearLayers(); var used = {}, now = Date.now(), sel = R.sel || {}, selR = sel.k === 'r' ? sel.id : null, selO = sel.k === 'o' ? sel.id : null, any = selR || selO;
    Object.keys(R.orders).forEach(function (k) {
      var o = R.orders[k]; if (!o || !o.pick || !o.drop || !isFinite(+o.pick.lat) || !isFinite(+o.drop.lat)) return;
      var act = (o.status === 'diterima' || o.status === 'diambil') && o.riderUid, isSel = selO === k || (selR && act && o.riderUid === selR);
      if (!(act || (isSel && o.status === 'baru'))) return;
      if (!R.showRoute && !isSel) return;
      var P = [+o.pick.lat, +o.pick.lng], D = [+o.drop.lat, +o.drop.lng], rr = R.riders[o.riderUid] || {}, from = null;
      if (act) { if (o.riderLoc && now - (+o.riderLoc.t || 0) < 300000 && isFinite(+o.riderLoc.lat)) from = [+o.riderLoc.lat, +o.riderLoc.lng]; else if (rr.lat != null) from = [+rr.lat, +rr.lng]; }
      var op = any ? (isSel ? 1 : .22) : .75, w = isSel ? 6 : 4;
      if (o.status === 'baru') line(k + ':pd', P, D, '#2563EB', op, w, '2 9', used);
      else {
        if (from) line(k + ':go', from, o.status === 'diterima' ? P : D, o.status === 'diterima' ? '#F59E0B' : '#EF4444', op, w, null, used);
        if (o.status === 'diterima' && isSel) line(k + ':pd', P, D, '#2563EB', .5, 4, '2 9', used);
      }
      if (o.status !== 'diambil') dot(P, '#2563EB', 'Ambil · #' + (o.ref || k), op);
      dot(D, '#0E9F6E', 'Hantar · #' + (o.ref || k), op);
    });
    Object.keys(R.rc).forEach(function (k) { if (!used[k] && !R.rc[k].busy) delete R.rc[k]; });
  }
  function drawHaz() {
    R.hz.clearLayers(); if (!R.showHaz) return;
    Object.keys(R.haz).forEach(function (k) { var h = R.haz[k]; if (!h || !isFinite(+h.lat) || !isFinite(+h.lng)) return;
      L.marker([+h.lat, +h.lng], { keyboard: false, icon: L.divIcon({ className: '', iconSize: [28, 28], iconAnchor: [14, 14], html: '<div class="rk-hz" data-haz="' + esc(k) + '">' + (h.type === 'speedtrap' ? '🚔' : '📷') + '</div>' }) })
        .bindPopup('<b>' + esc(h.label || (h.type === 'speedtrap' ? 'Sekatan polis' : 'Kamera AES')) + '</b>' + (h.limit ? '<br>Had laju ' + esc(h.limit) + ' km/j' : '')).addTo(R.hz); });
  }
  var WX = { 0: 'Cerah', 1: 'Cerah berawan', 2: 'Separa mendung', 3: 'Mendung', 45: 'Kabut', 48: 'Kabut tebal', 51: 'Renyai', 53: 'Renyai sederhana', 55: 'Renyai lebat', 61: 'Hujan', 63: 'Hujan sederhana', 65: 'Hujan lebat', 80: 'Hujan setempat', 81: 'Hujan setempat sederhana', 82: 'Hujan setempat lebat', 95: 'Ribut petir', 96: 'Ribut petir + hujan batu', 99: 'Ribut petir kuat' };
  function weather() {   /* sama seperti Peta asal: Open-Meteo percuma tanpa kunci, ikut tengah peta */
    if (!R.on) return; var out = R.el.querySelector('[data-wx]'), c = R.map.getCenter(), seq = ++R.wxSeq; out.innerHTML = '☁️ Memuatkan cuaca kawasan peta…';
    fetch('https://api.open-meteo.com/v1/forecast?latitude=' + c.lat.toFixed(4) + '&longitude=' + c.lng.toFixed(4) + '&current=temperature_2m,precipitation,weather_code,wind_speed_10m&timezone=Asia%2FKuala_Lumpur', { cache: 'no-store' })
      .then(function (x) { if (!x.ok) throw new Error('HTTP ' + x.status); return x.json(); })
      .then(function (j) { if (seq !== R.wxSeq || !R.on) return; var w = j.current; if (!w) throw new Error('tiada');
        var rain = +w.precipitation > 0 || (w.weather_code >= 51 && w.weather_code <= 99);
        out.innerHTML = (rain ? '🌧️' : w.weather_code <= 1 ? '☀️' : '⛅') + ' <b>' + esc(WX[w.weather_code] || 'Berubah-ubah') + ' · ' + Math.round(w.temperature_2m) + '°C</b> · Hujan ' + esc(w.precipitation) + ' mm · Angin ' + esc(w.wind_speed_10m) + ' km/j'; })
      .catch(function () { if (seq === R.wxSeq && R.on) out.textContent = '☁️ Cuaca tidak tersedia buat masa ini.'; });
  }
  function beep() { try { var A = g.AudioContext || g.webkitAudioContext; if (!A) return; var c = R.ac || (R.ac = new A()); if (c.state === 'suspended') c.resume();
    [0, .2].forEach(function (d, i) { var o = c.createOscillator(), gg = c.createGain(), t = c.currentTime + d; o.type = 'sine'; o.frequency.value = i ? 1180 : 880; o.connect(gg); gg.connect(c.destination); gg.gain.setValueAtTime(.0001, t); gg.gain.exponentialRampToValueAtTime(.25, t + .02); gg.gain.exponentialRampToValueAtTime(.0001, t + .18); o.start(t); o.stop(t + .2); }); } catch (_) {} }
  function toast(m) { var t = R.el.querySelector('.rk-toast'); t.textContent = m; t.classList.remove('hide'); clearTimeout(R.tt); R.tt = setTimeout(function () { t.classList.add('hide'); }, 2600); }
  function locate() {
    if (!navigator.geolocation) return toast('GPS tidak disokong peranti ini');
    navigator.geolocation.getCurrentPosition(function (p) { if (!R.on) return; var ll = [p.coords.latitude, p.coords.longitude];
      if (R.me) R.map.removeLayer(R.me); R.me = L.circleMarker(ll, { radius: 8, color: '#fff', weight: 3, fillColor: '#2563EB', fillOpacity: 1, className: 'rk-me' }).bindTooltip('Lokasi anda').addTo(R.map);
      R.follow = null; R.map.setView(ll, 15, { animate: true }); toast('Peta dipusatkan pada lokasi anda'); },
      function (e) { toast(e && e.code === 1 ? 'Kebenaran lokasi belum diberikan' : 'Lokasi GPS belum tersedia'); }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 10000 });
  }
  function fullscreen() {
    var el = R.el.querySelector('.rk'), done = function () { [80, 300].forEach(function (t) { setTimeout(function () { if (R.on) R.map.invalidateSize(); }, t); }); };
    if (document.fullscreenElement) { document.exitFullscreen().then(done, done); return; }
    if (el.classList.contains('fsx')) { el.classList.remove('fsx'); done(); return; }
    var fb = function () { el.classList.add('fsx'); done(); };
    if (el.requestFullscreen) el.requestFullscreen().then(done, fb); else fb();
  }
  function initials(n) { return String(n || 'R').trim().split(/\s+/).slice(0, 2).map(function (x) { return x.charAt(0); }).join('').toUpperCase(); }
  function panel() {
    var pn = R.el.querySelector('.rk-pn'), s = R.sel, h = '';
    if (s.k === 'list') {
      var ord = { hantar: 0, tugas: 1, online: 2, lama: 3 }, L1 = [];
      Object.keys(R.riders).forEach(function (u) { var r = R.riders[u]; if (visible(u, r)) L1.push({ u: u, r: r, st: status(u, r) }); });
      L1.sort(function (a, b) { return ord[a.st] - ord[b.st] || String(a.r.name || '').localeCompare(String(b.r.name || '')); });
      var W = waiting().sort(function (a, b) { return (+a.createdAt || 0) - (+b.createdAt || 0); });
      h = '<div class="rk-ph"><div class="rk-av" style="background:#4A0B13;color:#D3122A">' + I('users') + '</div><div><h3>Senarai langsung</h3><small>' + L1.length + ' Rider · ' + W.length + ' pesanan menunggu</small></div><button class="rk-x" type="button" data-close aria-label="Tutup">' + I('x') + '</button></div><div class="rk-pb">' +
        '<div class="rk-h4" style="margin-top:0">Rider (' + L1.length + ')</div>' + (L1.length ? L1.map(function (x) { return '<div class="rk-li" data-r="' + esc(x.u) + '"><i style="background:' + ST[x.st][1] + '"></i><span><b>' + esc(String(x.r.name || 'Rider').toUpperCase()) + '</b><small>' + ST[x.st][0] + (x.r.plate ? ' · ' + esc(String(x.r.plate).toUpperCase()) : '') + (x.st !== 'lama' && x.r.spd != null ? ' · ' + Math.round(+x.r.spd) + ' km/j' : '') + '</small></span><em>' + ago(+x.r.t) + '</em></div>'; }).join('') : '<div class="note" style="padding:0">Tiada Rider online sekarang.</div>') +
        '<div class="rk-h4">Pesanan menunggu Rider (' + W.length + ')</div>' + (W.length ? W.map(function (o) { var m = Math.max(0, Math.round((Date.now() - (+o.createdAt || Date.now())) / 60000)); return '<div class="rk-li" data-o="' + esc(o.k) + '"><i style="background:' + waitColor(m) + '"></i><span><b>#' + esc(o.ref || o.k) + '</b><small>' + esc((o.pick && o.pick.addr) || o.service || '') + '</small></span><em>' + m + ' min</em></div>'; }).join('') : '<div class="note" style="padding:0">Tiada — semua pesanan sudah ada Rider.</div>') + '</div>';
    } else if (s.k === 'r') {
      var r = R.riders[s.id]; if (!r || !visible(s.id, r)) { close(); return; }
      var st = status(s.id, r), my = R.byRider[s.id] || [], tel = String(r.phone || '').replace(/[^\d+]/g, ''), wa = waMY(r.phone);
      h = '<div class="rk-ph"><div class="rk-av" style="background:' + ST[st][1] + '">' + esc(initials(r.name)) + '</div><div><h3>' + esc(String(r.name || 'Rider').toUpperCase()) + '</h3><small><span class="badge" style="background:' + ST[st][1] + '22;color:' + ST[st][1] + '">' + ST[st][0] + '</span> · ' + esc(r.plate ? String(r.plate).toUpperCase() : 'Plat tidak direkod') + '</small></div><button class="rk-x" type="button" data-close aria-label="Tutup">' + I('x') + '</button></div>' +
        '<div class="rk-pb"><div class="rk-kv"><div><span>Kelajuan</span><b>' + (st !== 'lama' && r.spd != null ? Math.round(+r.spd) + ' km/j' : '—') + '</b></div><div><span>Arah</span><b>' + (st !== 'lama' && r.heading != null ? Math.round(+r.heading) + '°' : '—') + '</b></div>' +
        '<div><span>Isyarat GPS</span><b data-age>' + ago(+r.t) + '</b></div><div><span>Kenderaan</span><b>' + esc(r.vehicle || 'Motor') + '</b></div></div>' +
        '<div class="rk-h4">Pesanan aktif (' + my.length + ')</div>' + (my.length ? my.map(function (o) { return '<div class="rk-o" data-o="' + esc(o.k) + '"><b>#' + esc(o.ref || o.k) + '</b> · ' + esc(OST[o.status] || o.status) + '<small>' + esc((o.pick && o.pick.addr) || '') + (o.drop && o.drop.addr ? ' → ' + esc(o.drop.addr) : '') + '</small></div>'; }).join('') : '<div class="note" style="padding:0">Tiada — Rider ini bebas menerima tugasan.</div>') +
        '<div class="rk-h4">Jejak laluan</div><div class="note" style="padding:0">' + ((R.tr[s.id] || []).length > 1 ? (R.tr[s.id].length) + ' titik dalam 10 minit terakhir (dilihat sejak halaman dibuka).' : 'Jejak akan terbina apabila Rider bergerak.') + '</div></div>' +
        '<div class="rk-acts">' + (tel ? '<a class="btn" href="tel:' + esc(tel) + '">' + I('phone') + 'Telefon</a>' : '') + (wa ? '<a class="btn" target="_blank" rel="noopener" href="https://wa.me/' + wa + '"' + (window.MRKWaBiz ? MRKWaBiz.atr('radar', { st: st }, r.name) : '') + '>' + I('msg') + 'WhatsApp</a>' : '') +
        '<button class="btn' + (R.follow === s.id ? ' pri' : '') + '" type="button" data-follow>' + I('target') + (R.follow === s.id ? 'Sedang diikut' : 'Ikut Rider') + '</button></div>';
    } else {
      var o = R.orders[s.id]; if (!o) { close(); return; }
      var m = Math.max(0, Math.round((Date.now() - (+o.createdAt || Date.now())) / 60000)), P = o.pick ? [+o.pick.lat, +o.pick.lng] : null, near = [];
      if (P && o.status === 'baru') Object.keys(R.riders).forEach(function (u) { var r = R.riders[u]; if (!visible(u, r) || status(u, r) !== 'online') return; near.push({ u: u, r: r, d: km([+r.lat, +r.lng], P) }); });
      near.sort(function (a, b) { return a.d - b.d; }); near = near.slice(0, 5);
      h = '<div class="rk-ph"><div class="rk-av" style="background:' + (o.status === 'baru' ? waitColor(m) : '#2563EB') + '">#</div><div><h3>#' + esc(o.ref || s.id) + '</h3><small>' + esc(OST[o.status] || o.status) + ' · ' + esc(o.service || '') + '</small></div><button class="rk-x" type="button" data-close aria-label="Tutup">' + I('x') + '</button></div>' +
        '<div class="rk-pb"><div class="rk-kv"><div><span>Menunggu</span><b>' + (o.status === 'baru' ? m + ' min' : '—') + '</b></div><div><span>Jarak</span><b>' + (o.km != null ? (+o.km).toFixed(1) + ' km' : '—') + '</b></div></div>' +
        '<div class="rk-h4">Lokasi</div><div class="rk-o" style="cursor:default"><b>Ambil</b><small>' + esc((o.pick && o.pick.addr) || '—') + '</small></div><div class="rk-o" style="cursor:default"><b>Hantar</b><small>' + esc((o.drop && o.drop.addr) || '—') + '</small></div>' +
        (o.status === 'baru' ? '<div class="rk-h4">Rider online terdekat (bebas)</div>' + (near.length ? near.map(function (x) { return '<div class="rk-o" data-r="' + esc(x.u) + '"><b>' + esc(String(x.r.name || 'Rider').toUpperCase()) + '</b> · ' + x.d.toFixed(1) + ' km<small>' + esc(String(x.r.plate || '').toUpperCase()) + ' · GPS ' + ago(+x.r.t) + '</small></div>'; }).join('') : '<div class="note" style="padding:0">Tiada Rider online yang bebas berhampiran.</div>') : '') + '</div>' +
        '<div class="rk-acts"><a class="btn pri" href="admin.html?tab=order">' + I('list') + 'Tugaskan di Senarai Order</a></div>';
    }
    if (pn._rkH !== h) { pn.innerHTML = h; pn._rkH = h; }
    pn.classList.add('open'); R.el.querySelector('.rk').classList.add('pn');
  }
  function select(k, id) {
    R.sel = { k: k, id: id }; if (R.follow && (k !== 'r' || R.follow !== id)) R.follow = null;
    Object.keys(R.mk).forEach(function (u) { R.mk[u]._rkKey = ''; }); render();
    var t = k === 'r' ? R.mk[id] : k === 'o' ? R.pins[id] : null; if (t) { var l = t.getLatLng(); R.map.setView([l.lat, l.lng], Math.max(R.map.getZoom(), 15), { animate: true }); }
  }
  function close() { R.sel = null; R.follow = null; var pn = R.el.querySelector('.rk-pn'); pn.classList.remove('open'); R.el.querySelector('.rk').classList.remove('pn'); pn._rkH = ''; Object.keys(R.mk).forEach(function (u) { R.mk[u]._rkKey = ''; }); R.rt.clearLayers(); render(); }

  function searchUI() {
    var inp = R.el.querySelector('[data-q]'), box = R.el.querySelector('.rk-sr');
    inp.oninput = function () { var q = inp.value.trim().toLowerCase(); if (!q) { box.classList.add('hide'); return; }
      var res = [];
      Object.keys(R.riders).forEach(function (u) { var r = R.riders[u]; if (visible(u, r) && ((r.name || '') + ' ' + (r.plate || '')).toLowerCase().indexOf(q) >= 0) res.push(['r', u, r.name || 'Rider', (r.plate || '') + ' · ' + ST[status(u, r)][0]]); });
      Object.keys(R.orders).forEach(function (k) { var o = R.orders[k]; if (o && (o.status === 'baru' || o.status === 'diterima' || o.status === 'diambil') && ((o.ref || '') + ' ' + k).toLowerCase().indexOf(q) >= 0) res.push(['o', k, '#' + (o.ref || k), OST[o.status] || o.status]); });
      box.innerHTML = res.slice(0, 8).map(function (x) { return '<button type="button" data-k="' + x[0] + '" data-id="' + esc(x[1]) + '"><b>' + esc(x[2]) + '</b><small style="color:var(--mut)">' + esc(x[3]) + '</small></button>'; }).join('') || '<div class="note" style="padding:8px">Tiada padanan dalam peta langsung.</div>';
      box.classList.remove('hide'); };
    inp.onkeydown = function (e) { if (e.key === 'Enter') { var b = box.querySelector('button'); if (b) b.click(); } if (e.key === 'Escape') box.classList.add('hide'); };
    box.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; box.classList.add('hide'); inp.value = ''; inp.blur();
      if (b.dataset.k === 'o' && R.orders[b.dataset.id] && R.orders[b.dataset.id].pick && !R.pins[b.dataset.id]) { var p = R.orders[b.dataset.id].pick; R.map.setView([+p.lat, +p.lng], 15); }
      select(b.dataset.k, b.dataset.id); };
  }

  function mount(el, opt) {
    if (R.on) unmount();
    css();
    R = { on: true, el: el, db: opt.db, riders: {}, orders: {}, act: {}, byRider: {}, mk: {}, pins: {}, tr: {}, f: 'semua', showTrail: true, showWait: true, labels: true, sel: null, follow: null, fitted: false, loaded: false, refs: [], haz: {}, rc: {}, showRoute: true, showHaz: true, sound: false, seenW: {}, primed: false, newWait: 0, wxSeq: 0 };
    el.innerHTML = '<div class="rk"><div id="rkmap"></div>' +
      '<div class="rk-top"><div class="rk-tool glass"><div class="rk-s">' + I('search') + '<input data-q type="search" placeholder="Cari Rider, plat atau no. pesanan…" autocomplete="off"><div class="rk-sr hide"></div></div><div class="rk-wx" data-wx>☁️ Cuaca kawasan peta…</div>' +
      '<div class="rk-ch" data-f><button type="button" class="on" data-v="semua">Semua</button><button type="button" data-v="online"><i style="background:#10B981"></i>Bebas</button><button type="button" data-v="aktif"><i style="background:#F59E0B"></i>Bertugas</button><button type="button" data-v="lama"><i style="background:#94A3B8"></i>Isyarat lama</button></div>' +
      '<div class="rk-ch" data-t><button type="button" class="on" data-v="wait">Pesanan menunggu</button><button type="button" class="on" data-v="route">Laluan</button><button type="button" class="on" data-v="trail">Jejak 10 min</button><button type="button" class="on" data-v="haz">Kamera/AES</button><button type="button" class="on" data-v="labels">Label</button><button type="button" data-v="sound">🔔 Bunyi</button></div></div>' +
      '<div class="rk-stats glass"><div><b data-n="online">0</b><span>Online</span></div><div><b data-n="bebas">0</b><span>Bebas</span></div><div><b data-n="tugas">0</b><span>Bertugas</span></div><div><b data-n="wait">0</b><span>Menunggu</span></div><div><b data-n="lama">0</b><span>Isyarat lama</span></div></div></div>' +
      '<div class="rk-lg glass"><span class="rk-live"><i></i><span data-upd>LIVE</span></span><span><i style="background:#10B981"></i>Bebas</span><span><i style="background:#F59E0B"></i>Ke lokasi ambil</span><span><i style="background:#EF4444"></i>Menghantar</span><span><i style="background:#94A3B8"></i>Isyarat lama</span></div>' +
      '<div class="rk-btns"><button class="glass" type="button" data-list title="Senarai Rider & pesanan" aria-label="Senarai">' + I('users') + '</button><button class="glass" type="button" data-loc title="Lokasi saya" aria-label="Lokasi saya">' + I('loc') + '</button><button class="glass" type="button" data-fs title="Skrin penuh" aria-label="Skrin penuh">' + I('fs') + '</button><button class="glass" type="button" data-fit title="Paparkan semua" aria-label="Paparkan semua">' + I('expand') + '</button></div>' +
      '<div class="rk-emp glass hide"></div><div class="rk-toast hide"></div><div class="rk-pn glass"></div></div>';
    var map = R.map = L.map(el.querySelector('#rkmap'), { zoomControl: false, attributionControl: true, preferCanvas: false }).setView([4.2, 102.0], 6);
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
    map.attributionControl.setPrefix('Leaflet');
    R.hz = L.layerGroup().addTo(map); R.trails = L.layerGroup().addTo(map); R.rt = L.layerGroup().addTo(map); R.pinLayer = L.layerGroup().addTo(map);
    R.cluster = (L.markerClusterGroup ? L.markerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 46, disableClusteringAtZoom: 15, spiderfyOnMaxZoom: true,
      iconCreateFunction: function (c) { return L.divIcon({ className: '', iconSize: [44, 44], html: '<div class="rk-cl">' + c.getChildCount() + '</div>' }); } }) : L.layerGroup()).addTo(map);
    map.on('dragstart', function () { if (R.follow) { R.follow = null; if (R.sel) panel(); } });
    el.querySelector('[data-f]').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; R.f = b.dataset.v; this.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); render(); };
    el.querySelector('[data-t]').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; b.classList.toggle('on'); var on = b.classList.contains('on');
      if (b.dataset.v === 'wait') R.showWait = on; if (b.dataset.v === 'trail') R.showTrail = on; if (b.dataset.v === 'route') R.showRoute = on; if (b.dataset.v === 'haz') { R.showHaz = on; drawHaz(); }
      if (b.dataset.v === 'sound') { R.sound = on; try { localStorage.setItem('mrk-radar-bunyi', on ? '1' : ''); } catch (_) {} if (on) { beep(); toast('Bunyi dihidupkan: berbunyi bila pesanan baharu menunggu Rider'); } } if (b.dataset.v === 'labels') { R.labels = on; Object.keys(R.mk).forEach(function (u) { R.mk[u]._rkKey = ''; }); } render(); };
    el.querySelector('[data-fit]').onclick = function () { R.follow = null; fitAll(); };
    el.querySelector('[data-loc]').onclick = locate; el.querySelector('[data-fs]').onclick = fullscreen;
    el.querySelector('[data-list]').onclick = function () { if (R.sel && R.sel.k === 'list') close(); else select('list'); };
    try { if (localStorage.getItem('mrk-radar-bunyi')) { R.sound = true; el.querySelector('[data-t] [data-v="sound"]').classList.add('on'); } } catch (_) {}
    R.fsl = function () { setTimeout(function () { if (R.on) map.invalidateSize(); }, 200); }; document.addEventListener('fullscreenchange', R.fsl);
    map.on('moveend', function () { clearTimeout(R.wxT); R.wxT = setTimeout(weather, 1500); });
    el.querySelector('.rk-pn').onclick = function (e) {
      if (e.target.closest('[data-close]')) return close();
      if (e.target.closest('[data-follow]')) { R.follow = R.follow === R.sel.id ? null : R.sel.id; panel(); if (R.follow && R.mk[R.follow]) map.setView(R.mk[R.follow].getLatLng(), Math.max(map.getZoom(), 16)); return; }
      var r = e.target.closest('[data-r]'); if (r) return select('r', r.dataset.r);
      var o = e.target.closest('[data-o]'); if (o) return select('o', o.dataset.o);
    };
    searchUI();
    var rr = R.db.ref('riders'), oo = R.db.ref('orders').orderByChild('createdAt').limitToLast(300), gotR = false, gotO = false;
    var onR = function (s) { R.riders = s.val() || {}; gotR = true; R.loaded = gotR && gotO; render(); if (R.follow && R.mk[R.follow]) map.panTo(R.mk[R.follow]._rkTo || R.mk[R.follow].getLatLng(), { animate: true }); };
    var onO = function (s) { R.orders = s.val() || {}; gotO = true; R.loaded = gotR && gotO; render(); };
    var onErr = function (e) { var emp = el.querySelector('.rk-emp'); emp.classList.remove('hide'); emp.textContent = 'Data peta tidak dapat dibaca: ' + ((e && e.code) || 'ralat') + '. Pastikan log masuk sebagai Admin.'; };
    var hh = R.db.ref('hazards'), onH = function (s) { R.haz = s.val() || {}; drawHaz(); };
    rr.on('value', onR, onErr); oo.on('value', onO, onErr); hh.on('value', onH, function () {}); R.refs = [[rr, onR], [oo, onO], [hh, onH]];
    R.wxI = setInterval(weather, 600000); setTimeout(weather, 900);
    R.tick = setInterval(function () { if (!document.hidden) render(); }, 5000);
    setTimeout(function () { if (R.on) map.invalidateSize(); }, 250);
    return R;
  }
  function unmount() {
    if (!R.on) return; R.on = false; clearInterval(R.tick); clearInterval(R.wxI); clearTimeout(R.wxT); document.removeEventListener('fullscreenchange', R.fsl);
    if (document.fullscreenElement) { try { document.exitFullscreen(); } catch (_) {} }
    (R.refs || []).forEach(function (x) { x[0].off('value', x[1]); });
    try { R.map.remove(); } catch (_) {}
  }
  g.MRKRadar = { mount: mount, unmount: unmount, state: function () { return R; } };
})(window);
