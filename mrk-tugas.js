/* MYRIDERKU — 🗺️ Mod Bertugas (suis modBertugas): peta penuh semasa Rider membawa pesanan.
   • Laluan & arahan belok daripada OSRM/OpenStreetMap (percuma, profil kereta): panduan sahaja. Google Maps/Waze kekal satu tekan.
   • Berbilang pesanan → hentian bernombor 1, 2, 3 (ambil sentiasa sebelum hantar).
   • TIADA logik pesanan di sini: butang tindakan diambil daripada kad pesanan dan dihantar ke pengendali yang SAMA (RKB_RIDER.klik). */
(function (g, d) {
  'use strict';
  var B = function () { return g.RKB_RIDER; }, X = null, map = null, lyr = null, meM = null, S = { ada: null, ikut: true, pref: '', lv: 0, rute: null, luar: 0, sebut: {} }, ON = false, jam = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var hav = function (a, b) { return g.RKB.hav(a, b) * 1000; }, hm = function (t) { return new Date(t).toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit', hour12: false }); };
  var jarak = function (m) { return m < 995 ? Math.max(10, Math.round(m / 10) * 10) + ' m' : (m / 1000).toFixed(1) + ' km'; };
  var suara = false; try { suara = localStorage.getItem('mrk_mt_suara') === '1'; } catch (e) {}
  var toast = function (t) { var e = d.getElementById('toast'); if (!e) return; e.textContent = t; e.classList.remove('hide'); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.add('hide'); }, 3500); };
  var aktif = function () { var b = B(), u = b && b.user, o = (b && b.orders) || {}; return u ? Object.keys(o).filter(function (k) { var x = o[k]; return x && x.riderUid === u.uid && (x.status === 'diterima' || x.status === 'diambil') && x.pick && x.drop; }).map(function (k) { return Object.assign({ k: k }, o[k]); }) : []; };

  /* Leaflet: peta yang ditutup semasa zum masih bergerak tidak lagi menimbulkan ralat (termasuk peta radar Rider OS). */
  if (g.L && g.L.Map) { var zt = g.L.Map.prototype._onZoomTransitionEnd; if (zt) g.L.Map.prototype._onZoomTransitionEnd = function () { if (this._mapPane) return zt.apply(this, arguments); }; }

  /* ---------- Hentian: ambil dahulu, kemudian hantar; paling dekat didahulukan ---------- */
  function hentian(L, dari) {
    var baki = []; L.forEach(function (o) { if (o.status === 'diterima') baki.push({ id: o.k + 'a', k: o.k, j: 'a', ll: [+o.pick.lat, +o.pick.lng], o: o }); baki.push({ id: o.k + 'h', k: o.k, j: 'h', ll: [+o.drop.lat, +o.drop.lng], o: o, tunggu: o.status === 'diterima' }); });
    baki = baki.filter(function (s) { return isFinite(s.ll[0]) && isFinite(s.ll[1]); });
    var out = [], p = dari;
    while (baki.length) {
      var c = baki.filter(function (s) { return !s.tunggu; }); if (!c.length) c = baki;
      var s = (!out.length && c.filter(function (x) { return x.id === S.pref; })[0]) || (p ? c.slice().sort(function (a, b) { return hav(p, a.ll) - hav(p, b.ll); })[0] : c[0]);
      out.push(s); baki.splice(baki.indexOf(s), 1); p = s.ll; if (s.j === 'a') baki.forEach(function (x) { if (x.k === s.k) x.tunggu = false; });
    }
    return out;
  }

  /* ---------- Laluan ---------- */
  function minta(titik) {
    var q = titik.map(function (p) { return p[1].toFixed(6) + ',' + p[0].toFixed(6); }).join(';') + '?overview=false&steps=true&geometries=geojson';
    var H = ['https://router.project-osrm.org/route/v1/driving/', 'https://routing.openstreetmap.de/routed-car/route/v1/driving/'];
    var cuba = function (i) { if (i >= H.length) return Promise.resolve(null); var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 8000);
      return fetch(H[i] + q, { signal: c.signal }).then(function (r) { return r.json(); }).then(function (j) { clearTimeout(t); return j.routes && j.routes[0] ? j.routes[0] : cuba(i + 1); }, function () { clearTimeout(t); return cuba(i + 1); }); };
    return cuba(0);
  }
  function siapkan(leg) {
    var c = [], cum = [0], st = [];
    leg.steps.forEach(function (s) { var a = s.geometry.coordinates.map(function (p) { return [p[1], p[0]]; }); st.push({ i: Math.max(0, c.length - 1), m: s.maneuver, n: s.name || '' }); a.forEach(function (p, i) { if (i === 0 && c.length && c[c.length - 1][0] === p[0] && c[c.length - 1][1] === p[1]) return; c.push(p); }); });
    for (var i = 1; i < c.length; i++) cum[i] = cum[i - 1] + hav(c[i - 1], c[i]);
    st.forEach(function (s) { s.at = cum[s.i] || 0; });
    return { c: c, cum: cum, st: st, len: cum[cum.length - 1] || 0, dur: +leg.duration || 0 };
  }
  /** Kedudukan Rider di atas laluan: jarak dilalui dan jarak dari garisan (meter). */
  function padan(R, p) {
    var kx = 111320 * Math.cos(p[0] * Math.PI / 180), ky = 110540, best = { off: 1e9, at: 0 };
    for (var i = 1; i < R.c.length; i++) {
      var ax = (R.c[i - 1][1] - p[1]) * kx, ay = (R.c[i - 1][0] - p[0]) * ky, bx = (R.c[i][1] - p[1]) * kx, by = (R.c[i][0] - p[0]) * ky, dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l)) : 0, o = Math.hypot(ax + t * dx, ay + t * dy);
      if (o < best.off - 0.5) best = { off: o, at: R.cum[i - 1] + t * (R.cum[i] - R.cum[i - 1]) };
    }
    return best;
  }
  function kira(H, dari) {
    var key = H.map(function (s) { return s.id; }).join(), now = Date.now(); if (S.sibuk) return;
    if (S.key === key && now - S.rT < (S.rute ? 12000 : 8000)) return;
    S.sibuk = true; S.key = key; S.rT = now; S.luar = 0;
    minta([dari].concat(H.slice(0, 8).map(function (s) { return s.ll; }))).then(function (r) { S.sibuk = false; if (!X || S.key !== key) return; S.sebut = {}; S.rute = r ? { legs: r.legs, a: siapkan(r.legs[0]) } : null; if (S.rute && S.rute.a.c.length < 2) S.rute = null; lukis(H, dari); detik(); }, function () { S.sibuk = false; });
  }

  /* ---------- Arahan belok ---------- */
  function belok(m) {
    var x = m.modifier || '', T = m.type, dir = /uturn/.test(x) ? 'u' : /left/.test(x) ? 'l' : /right/.test(x) ? 'r' : 's', t;
    if (T === 'arrive') return { d: 'z', t: 'Sampai' };
    if (/roundabout|rotary/.test(T)) return { d: 'o', t: 'Bulatan' + (m.exit ? ', keluar ' + m.exit : '') };
    t = { u: 'Pusingan U', l: /slight/.test(x) ? 'Serong kiri' : 'Belok kiri', r: /slight/.test(x) ? 'Serong kanan' : 'Belok kanan', s: 'Terus' }[dir];
    return { d: dir, s: /slight/.test(x), t: t };
  }
  function anak(b) {
    var p = { s: 'M12 21V4M6 10l6-6 6 6', l: b.s ? 'M15 21v-8L7 5M7 12V5h7' : 'M17 21v-9a3 3 0 0 0-3-3H5M10 4L5 9l5 5', r: b.s ? 'M9 21v-8l8-8M10 5h7v7' : 'M7 21v-9a3 3 0 0 1 3-3h9M14 4l5 5-5 5', u: 'M17 21V9a5 5 0 0 0-10 0v8M3 13l4 4 4-4', o: 'M12 21v-5M12 16a5 5 0 1 1 5-5M14 9l3 2 2-3', z: 'M12 21s6-5.7 6-10.5A6 6 0 0 0 6 10.500C6 15.300 12 21 12 21zM12 8v5' }[b.d];
    return '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + p + '"/></svg>';
  }
  function sebut(t) { if (!suara || !g.speechSynthesis) return; try { var u = new SpeechSynthesisUtterance(t); u.lang = 'ms-MY'; u.rate = 1; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} }

  /* ---------- Rupa ---------- */
  function css() {
    if (d.getElementById('mtCss')) return; var s = d.createElement('style'); s.id = 'mtCss';
    s.textContent = '#mtX{position:fixed;inset:0;z-index:2900;background:#E9E5DC;font:400 14px/1.45 Inter,system-ui,sans-serif;color:#101828}#mtMap{position:absolute;inset:0;z-index:0;background:#E9E5DC}'
      + '#mtX .tp{position:absolute;left:10px;right:10px;top:calc(10px + env(safe-area-inset-top));display:flex;gap:8px;align-items:flex-start;pointer-events:none;z-index:2}#mtX .tp>*{pointer-events:auto}'
      + '#mtX .bl{flex:1;min-width:0;display:flex;align-items:center;gap:10px;background:#4A0B13;color:#fff;border-radius:18px;padding:10px 14px;box-shadow:0 6px 18px rgba(0,0,0,.28);min-height:60px}#mtX .bl svg{flex:none;width:36px;height:36px}#mtX .bl b{display:block;font-size:23px;line-height:1.1;font-weight:900;color:#fff}#mtX .bl span{display:block;font-size:13px;color:#FFE4E8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#mtX .bl div{min-width:0}'
      + '#mtX .rb{flex:none;width:56px;height:56px;border:0;border-radius:50%!important;background:#fff;color:#101828;box-shadow:0 4px 14px rgba(0,0,0,.28);font:900 15px Inter,system-ui,sans-serif;cursor:pointer;display:grid;place-items:center;padding:0}#mtX .rb svg{width:26px;height:26px}#mtX .sos{background:#D92D20;color:#fff;border:3px solid #fff}'
      + '#mtX .kn{position:absolute;right:10px;display:flex;flex-direction:column;gap:10px;z-index:2}#mtX .kr{position:absolute;left:10px;z-index:2;background:#fff;border-radius:16px;box-shadow:0 4px 14px rgba(0,0,0,.25);padding:6px 10px;text-align:center;min-width:58px}#mtX .kr b{display:block;font-size:22px;line-height:1.1;font-weight:900}#mtX .kr small{font-size:11px;color:#475467}'
      + '#mtX .hz{position:absolute;left:10px;right:10px;top:calc(80px + env(safe-area-inset-top));z-index:2;background:#7C2D12;color:#fff;border-radius:14px;padding:9px 12px;font-weight:600;font-size:13px}#mtX .hz *{color:#fff}'
      + '#mtX .sh{position:absolute;left:0;right:0;bottom:0;z-index:3;background:#fff;border-radius:24px 24px 0 0;box-shadow:0 -8px 28px rgba(0,0,0,.22);padding:4px 14px calc(12px + env(safe-area-inset-bottom));height:calc(100vh - 86px);height:calc(100dvh - 86px - env(safe-area-inset-top));box-sizing:border-box;overflow:hidden;transition:transform .3s cubic-bezier(.2,.8,.2,1);will-change:transform}#mtX .sh.l3{overflow:auto}#mtX .sh.tarik{transition:none}#mtX .p0{position:sticky;top:0;background:#fff;touch-action:none;z-index:1;padding-bottom:4px;cursor:grab}#mtX .p1{padding-top:6px}#mtX .mth,#mtX .p1,#mtX .p2{transition:opacity .2s,visibility .2s}#mtX .sh.l0 .mth,#mtX .sh.l0 .p1,#mtX .sh.l0 .p2,#mtX .sh.l1 .p1,#mtX .sh.l1 .p2,#mtX .sh.l2 .p2{opacity:0;visibility:hidden}#mtX .kn,#mtX .kr{transition:bottom .3s cubic-bezier(.2,.8,.2,1)}#mtX .gr{display:block;width:100%;height:22px;border:0;background:none;cursor:pointer;padding:0}#mtX .gr:after{content:"";display:block;width:44px;height:5px;border-radius:9px;background:#D0D5DD;margin:6px auto}'
      + '#mtX .mth{display:flex;align-items:center;gap:12px}#mtX .mth .i{flex:1;min-width:0;cursor:pointer}#mtX .mth .e{font-size:22px;font-weight:900;color:#101828;line-height:1.2;white-space:nowrap}#mtX .mth .e small{font-size:13px;font-weight:700;color:#475467}#mtX .mth .n{font-size:14px;font-weight:700;color:#344054;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '#mtX .nv{flex:none;min-height:54px;padding:0 16px;border-radius:16px;background:#1D4ED8;color:#fff;font-weight:800;font-size:15px;text-decoration:none;display:flex;align-items:center;gap:7px}#mtX .nv svg{width:20px;height:20px}'
      + '#mtX .sp{margin-top:8px;border-radius:12px;padding:9px 12px;font-size:13.5px;font-weight:600;background:#FFFAEB;color:#7A2E0E}#mtX .sp.ok{background:#ECFDF3;color:#054F31}'
      + '#mtX .ac button{display:block;width:100%;min-height:54px;margin-top:10px;border:0;border-radius:16px;background:#C8102E;color:#fff;font:800 16px Inter,system-ui,sans-serif;cursor:pointer;padding:8px 12px}#mtX .ac button+button,#mtX .ac button.kd{background:#F2F4F7;color:#101828;min-height:46px;font-size:14px}'
      + '#mtX .dt{border-top:1px solid #EAECF0;margin-top:12px;padding-top:12px}#mtX .dt h4{margin:0;font-size:17px;color:#101828}#mtX .dt p{margin:3px 0 0;color:#344054}#mtX .by{display:inline-block;margin-top:8px;border-radius:99px;padding:5px 12px;font-weight:800;font-size:13px;background:#ECFDF3;color:#054F31}#mtX .by.t{background:#FFF4E5;color:#7A2E0E}'
      + '#mtX .bt{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:12px}#mtX .bt>*{min-height:58px;border:1px solid #EAECF0;border-radius:14px;background:#fff;color:#101828;font:700 12.5px Inter,system-ui,sans-serif;text-decoration:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;cursor:pointer;padding:4px}#mtX .bt i{font-style:normal;font-size:19px}'
      + '#mtX .hl{margin-top:12px}#mtX .hl button{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;border:0;border-top:1px solid #EAECF0;background:#fff;color:#101828;font:600 14px Inter,system-ui,sans-serif;text-align:left;cursor:pointer;padding:6px 0}#mtX .hl button span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#mtX .hl button:disabled{opacity:1!important}#mtX .leaflet-top{display:none}#mtX.nk .kn,#mtX.nk .kr{display:none}#mtX .hl em{font-style:normal;font-size:12px;color:#475467}'
      + '.mt-pn{display:grid;place-items:center;width:32px;height:32px;border-radius:50% 50% 50% 4px;transform:rotate(-45deg);color:#fff;font:900 15px Inter,system-ui,sans-serif;border:2.5px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,.4);box-sizing:border-box}.mt-pn b{transform:rotate(45deg);color:#fff}.mt-a{background:#067647}.mt-h{background:#C8102E}.mt-pn.k{flex:none;transform:none;border-radius:50%;width:28px;height:28px;font-size:13px;box-shadow:none}.mt-pn.k b{transform:none}'
      + '.mt-me{width:46px;height:46px;border-radius:50%;background:#fff;box-shadow:0 0 0 6px rgba(29,78,216,.2),0 3px 10px rgba(0,0,0,.35);display:grid;place-items:center}.mt-me svg{width:28px;height:28px;transition:transform .5s}'
      + '#mtP{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(84px + env(safe-area-inset-bottom));z-index:1700;border:2px solid #fff;border-radius:99px;background:#1D4ED8;color:#fff;font:800 14.5px Inter,system-ui,sans-serif;min-height:48px;padding:0 20px;box-shadow:0 8px 22px rgba(0,0,0,.35);cursor:pointer;white-space:nowrap}body.mt-on{overflow:hidden}body.mt-on #mrkWr,body.mt-on #qjBtn,#mtX .mrkI{display:none!important}'
      + '#mtX .leaflet-bottom{margin-bottom:var(--mt-h,150px)}#mtX .leaflet-control-attribution{font-size:9.5px}@media (prefers-reduced-motion:reduce){#mtX .sh,#mtX .kn,#mtX .kr{transition:none}.mt-me svg{transition:none}}';
    d.head.appendChild(s);
  }
  var IK = { ikut: '<svg viewBox="0 0 24 24" fill="none" stroke="#1D4ED8" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>', tutup: '<svg viewBox="0 0 24 24" fill="none" stroke="#101828" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    sr: function () { return '<svg viewBox="0 0 24 24" fill="none" stroke="' + (suara ? '#067647' : '#667085') + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/>' + (suara ? '<path d="M16.500 8.500a5 5 0 0 1 0 7M19 6a8.500 8.500 0 0 1 0 12"/>' : '<path d="M17 9.500l5 5M22 9.500l-5 5"/>') + '</svg>'; }, nav: '<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M21 3L3 10.500l7.500 3L13.500 21z"/></svg>' };

  function lukis(H, dari) {
    if (!map) return; lyr.clearLayers(); var R = S.rute, L = g.L;
    if (R) {
      R.legs.slice(1).forEach(function (l) { l.steps.forEach(function (s) { L.geoJSON(s.geometry, { interactive: false, style: { color: '#6E9BEA', weight: 6, opacity: .65, lineCap: 'round' } }).addTo(lyr); }); });
      L.polyline(R.a.c, { color: '#fff', weight: 13, opacity: .95, interactive: false }).addTo(lyr); L.polyline(R.a.c, { color: '#1D4ED8', weight: 8, opacity: 1, interactive: false }).addTo(lyr);
      var h = R.a.c[R.a.c.length - 1]; if (hav(h, H[0].ll) > 20) L.polyline([h, H[0].ll], { color: '#1D4ED8', weight: 4, dashArray: '1 9', lineCap: 'round', interactive: false }).addTo(lyr);   // dari jalan ke pintu: jalan kaki
    } else if (dari) L.polyline([dari, H[0].ll], { color: '#1D4ED8', weight: 5, dashArray: '4 11', interactive: false }).addTo(lyr);
    var rapat = []; H.forEach(function (s, i) { var n = rapat.filter(function (p) { return hav(p, s.ll) < 30; }).length; rapat.push(s.ll);
      L.marker(s.ll, { icon: L.divIcon({ className: '', html: '<div class="mt-pn mt-' + s.j + '"><b>' + (i + 1) + '</b></div>', iconSize: [32, 32], iconAnchor: [16 - n * 30, 38] }), zIndexOffset: 500 - i, keyboard: false }).addTo(lyr); });
  }
  function kamera(p) {
    if (!map || !S.ikut || !p || S.lv === 3) return; var v = (B().spd || 0), z = v > 60 ? 15 : v > 30 ? 16 : 17; if (S.z && Math.abs(S.z - z) < 1) z = S.z; S.z = z;
    var h = S.tinggi || 150, pt = map.project(p, z), c = map.unproject([pt.x, pt.y - (map.getSize().y / 2 - h - 80)], z); var ki = c.lat.toFixed(6) + c.lng.toFixed(6) + z; if (ki === S.kam) return; S.kam = ki; map.setView(c, z, { animate: map.getZoom() === z, duration: .8, easeLinearity: .6 });
  }
  function tindakan(k) {   // butang seterusnya daripada kad pesanan sedia ada
    var t = d.createElement('div'), M = /^(arrive|proofP|diambil|arriveD|proofD|kodD|selesai|tbResit|pinsalah)$/; try { t.innerHTML = B().kad(k); } catch (e) { return ''; }
    return Array.prototype.filter.call(t.querySelectorAll('button.full[data-a]'), function (b) { return M.test(b.dataset.a) && !b.disabled; }).sort(function (x, y) { return (x.dataset.a === 'pinsalah') - (y.dataset.a === 'pinsalah'); }).map(function (b) { return '<button type="button"' + (b.dataset.a === 'pinsalah' ? ' class="kd"' : '') + ' data-a="' + esc(b.dataset.a) + '" data-k="' + esc(k) + '"' + '>' + esc(b.textContent) + '</button>'; }).join('');
  }
  function helaian(H, eta) {
    var s = H[0], o = s.o, a = s.j === 'a', C = (B().contacts || {})[o.k] || {}, ph = g.RKB.phoneOf(o, C), tel = ph ? g.RKB.tel(ph) : '', pt = a ? o.pick : o.drop, ll = s.ll;
    var nama = a ? (o.marketplace ? 'Kedai' : 'Tempat ambil') : (o.name ? g.RKB.up(o.name) : 'Pelanggan'), sampai = eta ? Date.now() + eta.min * 6e4 : 0, siap = '', vc = o.vendorCheck || {}, sm = +vc.total ? ' (' + (+vc.done || 0) + '/' + (+vc.total) + ' barang disemak)' : '';
    if (a && o.marketplace) {
      if (/siap|selesai/.test(o.vendorStatus || '')) siap = '<div class="sp ok">✅ Barang sudah siap untuk diambil</div>';
      else if (+o.siapPada) { var awal = sampai ? Math.round((+o.siapPada - sampai) / 6e4) : 0; siap = '<div class="sp">🍳 Kedai jangka siap ± ' + hm(+o.siapPada) + sm + (awal >= 5 ? '. Anda sampai ± ' + awal + ' min awal, tak perlu tergesa-gesa 🤍' : '') + '</div>'; }
      else siap = '<div class="sp">🍳 Kedai sedang menyediakan pesanan' + sm + '</div>';
    }
    var h = '<div class="p0"><button class="gr" type="button" data-nk aria-label="Tolak naik untuk butiran, tolak turun untuk sorok"></button><div class="mth"><div class="i" data-nk><div class="e">' + (eta ? hm(sampai) + ' <small>± ' + eta.min + ' min · ' + jarak(eta.m) + '</small>' : (B().selfPos ? 'Mengira laluan…' : 'Menunggu GPS…')) + '</div><div class="n">' + (a ? 'Ambil' : 'Hantar') + ' · ' + esc((pt && pt.addr) || '-') + '</div></div><a class="nv" target="_blank" rel="noopener" href="' + esc(g.RKB.gmNav(ll)) + '">' + IK.nav + 'Navigasi</a></div></div><div class="p1">' + siap + '<div class="ac">' + tindakan(o.k) + '</div></div><div class="p2">';
    var rm = g.RKB.rm, due = B().tunai(o);
      h += (B().pos ? B().pos(o) : '') + '<div class="dt"><h4>' + esc(nama) + ' <small style="font-weight:600;color:#475467">#' + esc(o.ref) + '</small></h4><p>' + esc((pt && pt.addr) || '-') + '</p>' + (o.notes ? '<p>📝 ' + esc(o.notes) + '</p>' : '') + '<span class="by' + (o.pay === 'cash' ? ' t' : '') + '">' + (o.pay === 'cash' ? '💵 Kutip tunai ' + rm(due) : '✅ Sudah dibayar, tiada kutipan') + '</span></div>'
        + '<div class="bt"><button type="button" data-ch><i>💬</i>Chat</button>' + (tel ? '<a href="tel:+' + esc(tel) + '"><i>📞</i>Telefon</a>' : '<button type="button" disabled style="opacity:.45"><i>📞</i>Telefon</button>') + '<a target="_blank" rel="noopener" href="https://waze.com/ul?ll=' + esc(g.RKB.f6(ll)) + '&navigate=yes"><i>🚗</i>Waze</a><button type="button" data-lg><i>📋</i>Butiran</button></div>'
        + (H.length > 1 ? '<div class="hl">' + H.map(function (x, i) { var bl = i > 0 && !(x.j === 'h' && x.o.status === 'diterima'); return '<button type="button"' + (bl ? ' data-pf="' + esc(x.id) + '"' : ' disabled') + '><i class="mt-pn k mt-' + x.j + '"><b>' + (i + 1) + '</b></i><span>' + (x.j === 'a' ? 'Ambil' : 'Hantar') + ' · ' + esc(((x.j === 'a' ? x.o.pick : x.o.drop) || {}).addr || '-') + '</span>' + (bl ? '<em>Dahulukan ›</em>' : i ? '' : '<em>Sekarang</em>') + '</button>'; }).join('') + '</div>' : '');
    h += '</div>';
    var sh = X.querySelector('.sh'); if (!S.jari && sh._h !== h) { var y = sh.scrollTop; sh.innerHTML = h; sh._h = h; sh.scrollTop = y; }
    /* hampir sampai → bar naik sendiri sekali supaya butang tindakan terus kelihatan */
    var dk = !B().selfPos || (eta && eta.m < 150); if (dk && S.angkat !== s.id + o.status) { S.angkat = s.id + o.status; if (S.lv < 2) S.lv = 2; }
    letak();
  }
  /* ---------- Bar bawah: tolak naik / tolak turun (0 = habis, tinggal pemegang; 1 = bar ringkas; 2 = tindakan; 3 = sampai atas) ---------- */
  function aras() { var sh = X.querySelector('.sh'), H = sh.offsetHeight, pb = parseFloat(getComputedStyle(sh).paddingBottom) || 12, a = sh.querySelector('.p0'), b = sh.querySelector('.p1'); return [sh.querySelector('.gr').offsetHeight + pb, Math.min(H, a.offsetHeight + 4 + pb), Math.min(H, a.offsetHeight + b.offsetHeight + 4 + pb), H]; }
  function letak() {
    if (!X || S.jari) return; var sh = X.querySelector('.sh'); if (!sh.querySelector('.p0')) return; var A = aras(), v = A[S.lv]; if (S.lv < 3) sh.scrollTop = 0;
    sh.classList.remove('l0', 'l1', 'l2', 'l3'); sh.classList.add('l' + S.lv); sh.style.transform = 'translateY(' + (A[3] - v) + 'px)'; X.classList.toggle('nk', S.lv === 3);
    if (v !== S.tinggi) { S.tinggi = v; X.style.setProperty('--mt-h', v + 'px'); X.querySelector('.kn').style.bottom = X.querySelector('.kr').style.bottom = (v + 14) + 'px'; if (S.lv < 3) kamera(S.p); }
  }
  function tolak(sh) {
    var y0, t0, A, v0, v;
    sh.addEventListener('pointerdown', function (e) { S.gerak = 0; if (!e.target.closest('.p0') || e.target.closest('.nv')) return; y0 = e.clientY; t0 = Date.now(); A = aras(); v = v0 = A[S.lv]; S.jari = 1; });
    g.addEventListener('pointermove', tolak.m = function (e) { if (!S.jari) return; var d = y0 - e.clientY; if (!S.gerak && Math.abs(d) < 6) return; S.gerak = 1; sh.classList.add('tarik'); sh.classList.remove('l0', 'l1', 'l2'); v = Math.max(A[0], Math.min(A[3], v0 + d)); sh.style.transform = 'translateY(' + (A[3] - v) + 'px)'; });
    g.addEventListener('pointerup', tolak.u = function () { if (!S.jari) return; S.jari = 0; sh.classList.remove('tarik'); if (!S.gerak) return; var d = v - v0, cepat = Math.abs(d) / Math.max(1, Date.now() - t0) > 0.45, dk = A.map(function (x) { return Math.abs(x - v); }); var i = dk.indexOf(Math.min.apply(null, dk)); S.lv = cepat ? (d > 0 ? Math.min(3, Math.max(i, S.lv + 1)) : Math.max(0, Math.min(i, S.lv - 1))) : i; letak(); });
    g.addEventListener('pointercancel', tolak.u);
  }

  /* ---------- Detik (1 saat) ---------- */
  function detik() {
    if (!X) return; var A = aktif(); if (!A.length) return tutup();
    var p = B().selfPos; p = p ? [+p[0], +p[1]] : null;
    var sig = A.map(function (o) { return o.k + o.status; }).sort().join() + S.pref + (p ? 1 : 0); if (sig !== S.sig) { S.sig = sig; S.H = hentian(A, p); S.rute = null; S.key = ''; lukis(S.H, p); if (!p) map.setView(S.H[0].ll, 15); }
    else S.H.forEach(function (s) { var n = A.filter(function (o) { return o.k === s.k; })[0]; if (n) s.o = n; });
    var H = S.H; if (!H.length) return tutup(); var bl = X.querySelector('.bl'), eta = null, bh;
    if (p) {
      if (S.p && hav(S.p, p) > 6) { var y = (p[1] - S.p[1]) * Math.cos(p[0] * Math.PI / 180), x = p[0] - S.p[0]; S.hala = Math.atan2(y, x) * 180 / Math.PI; S.p = p; } else if (!S.p) S.p = p;
      if (!meM) meM = g.L.marker(p, { icon: g.L.divIcon({ className: '', html: '<div class="mt-me"><svg viewBox="0 0 24 24" fill="#1D4ED8"><path d="M12 2l7.500 19L12 16.800 4.500 21z"/></svg></div>', iconSize: [46, 46], iconAnchor: [23, 23] }), zIndexOffset: 900, interactive: false, keyboard: false }).addTo(map); else if (hav([meM.getLatLng().lat, meM.getLatLng().lng], p) > 1) g.RKB.glide(meM, p, 900);
      var sv = meM.getElement() && meM.getElement().querySelector('svg'); if (sv) sv.style.transform = 'rotate(' + (S.hala || 0) + 'deg)';
      if (!S.rute) kira(H, p);
      else {
        var q = padan(S.rute.a, p), R = S.rute.a; if (q.off > 60) { if (++S.luar >= 3) kira(H, p); } else S.luar = 0;
        var baki = Math.max(0, R.len - q.at); eta = { m: baki, min: Math.max(1, Math.ceil(R.dur * (R.len ? baki / R.len : 0) / 60)) };
        var n = R.st.filter(function (s, i) { return i > 0 && s.at > q.at + 8 && !/^(new name|continue|notification)$/.test(s.m.type + (s.m.modifier && s.m.modifier !== 'straight' && s.m.type === 'continue' ? '!' : '')); })[0] || R.st[R.st.length - 1];
        var dk = Math.max(0, n.at - q.at), b = belok(n.m), ak = n.m.type === 'arrive'; if (ak && dk < 40) bh = anak(b) + '<div><b>Hampir sampai</b><span>' + (H[0].j === 'a' ? 'Cari tempat berhenti yang selamat' : 'Pelanggan sedang menunggu 🤍') + '</span></div>';
        else bh = anak(b) + '<div><b>' + jarak(dk) + '</b><span>' + esc(ak ? (H[0].j === 'a' ? 'ke tempat ambil' : 'ke pelanggan') : b.t + (n.n ? ' · ' + n.n : '')) + '</span></div>';
        var ki = n.i + (dk < 60 ? 'b' : dk < 250 ? 'a' : ''); if (dk < 250 && !S.sebut[ki]) { S.sebut[ki] = 1; sebut((dk < 60 ? '' : jarak(dk).replace(' m', ' meter lagi, ')) + (ak ? 'anda akan sampai' : b.t)); }
      }
      kamera(p);
    }
    bh = bh || anak({ d: 's' }) + '<div><b>' + (p ? jarak(hav(p, H[0].ll)) : 'GPS…') + '</b><span>' + (p ? 'Jarak terus. Tekan Navigasi untuk arahan jalan' : 'Hidupkan lokasi telefon, ya 🤍') + '</span></div>';
    if (bl._h !== bh) { bl.innerHTML = bh; bl._h = bh; }
    X.querySelector('.kr b').textContent = B().spd || 0; X.querySelector('[data-ik]').style.display = S.ikut ? 'none' : 'grid';
    var hz = d.getElementById('hazbar'), hx = X.querySelector('.hz'), hi = hz && !hz.classList.contains('hide') ? hz.innerHTML : ''; hx.hidden = !hi; if (hx._h !== hi) { hx.innerHTML = hi; hx._h = hi; }
    helaian(H, eta);
  }
  function buka() {
    if (X || !ON || !g.L || !B() || !aktif().length) return; css(); pil(false);
    X = d.createElement('div'); X.id = 'mtX'; X.setAttribute('role', 'dialog'); X.setAttribute('aria-label', 'Mod Bertugas');
    X.innerHTML = '<div id="mtMap"></div><div class="tp"><div class="bl" aria-live="polite"></div><button class="rb sos" type="button" data-so aria-label="SOS kepada Admin">SOS</button></div><div class="hz" hidden></div><div class="kr"><b>0</b><small>km/j</small></div><div class="kn"><button class="rb" type="button" data-ik aria-label="Ikut lokasi saya">' + IK.ikut + '</button><button class="rb" type="button" data-sr aria-label="Arahan suara">' + IK.sr() + '</button><button class="rb" type="button" data-x aria-label="Tutup peta">' + IK.tutup + '</button></div><div class="sh"></div>';
    d.body.appendChild(X); d.body.classList.add('mt-on'); Object.assign(S, { ikut: true, lv: 1, jari: 0, angkat: '', kam: '', sig: '', rute: null, key: '', p: null, z: 0, tinggi: 0 });
    var p = B().selfPos, a = aktif()[0]; map = g.L.map('mtMap', { zoomControl: false }).setView(p || [a.pick.lat, a.pick.lng], 16); g.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap · OSRM' }).addTo(map); map.attributionControl.setPosition('bottomleft'); lyr = g.L.layerGroup().addTo(map); map.on('dragstart', function () { S.ikut = false; });
    X.addEventListener('click', klik); tolak(X.querySelector('.sh')); try { history.pushState({ mrkMt: 1 }, ''); } catch (e) {} detik(); setTimeout(function () { if (map) map.invalidateSize(); }, 80);
  }
  function tutup(balik) { if (!X) return; try { map.stop(); map.remove(); } catch (e) {} map = meM = lyr = null; ['pointermove', 'pointerup', 'pointercancel'].forEach(function (n) { g.removeEventListener(n, n === 'pointermove' ? tolak.m : tolak.u); }); X.remove(); X = null; d.body.classList.remove('mt-on'); if (!balik) { try { if (history.state && history.state.mrkMt) history.back(); } catch (e) {} } pil(aktif().length > 0); }
  g.addEventListener('popstate', function () { if (X && !(history.state && history.state.mrkMt)) tutup(true); });
  function klik(e) {
    var t = e.target.closest('button,[data-nk]'); if (!t) return; var s = t.dataset, b = B(), o = S.H && S.H[0] && S.H[0].o;
    if (s.a) { b.klik(e); setTimeout(detik, 400); return; }
    if ('nk' in s) { if (S.gerak) { S.gerak = 0; return; } S.lv = S.lv === 3 ? 1 : S.lv ? 3 : 1; letak(); } else if ('x' in s) tutup(); else if ('ik' in s) { S.ikut = true; S.kam = ''; detik(); } else if ('so' in s) b.sos(o ? o.k : '');
    else if ('sr' in s) { suara = !suara; try { localStorage.setItem('mrk_mt_suara', suara ? '1' : '0'); } catch (x) {} t.innerHTML = IK.sr(); if (suara) sebut('Arahan suara dihidupkan'); toast(suara ? '🔊 Arahan suara hidup' : '🔇 Arahan suara mati'); }
    else if ('ch' in s) { if ((b.spd || 0) > 10) return toast('Berhenti di tempat selamat dahulu, kemudian buka chat 🤍'); if (g.MRChat) MRChat.open(o.k, { title: o.name || 'Pelanggan' }); }
    else if ('lg' in s) b.buka(o.k); else if (s.pf) { S.pref = s.pf; S.lv = 1; detik(); }
  }
  function pil(on) { var p = d.getElementById('mtP'); if (!on) { if (p) p.remove(); return; } if (p || X) return; css(); p = d.createElement('button'); p.id = 'mtP'; p.type = 'button'; p.textContent = '🗺️ Buka peta tugas'; p.onclick = buka; d.body.appendChild(p); }
  /* Pesanan baru diterima → peta terus dibuka. App dibuka semula semasa bertugas → butang "Buka peta tugas". */
  function pantau() { var b = B(); if (!ON || !b || !b.user) return; var K = aktif().map(function (o) { return o.k; }); if (S.ada === null) { if (!b.sedia) return; S.ada = K; pil(K.length > 0); return; } var baru = K.filter(function (k) { return S.ada.indexOf(k) < 0; }); S.ada = K; if (baru.length && !X) buka(); else if (!X) pil(K.length > 0); }
  g.MRKTugas = { buka: buka, tutup: tutup, _: { hentian: hentian, siapkan: siapkan, padan: padan, belok: belok, S: S } };
  function mula() { var V = g.MYRIDERKU_V81; if (!V || !g.RKB || !RKB.auth) return; RKB.auth.onAuthStateChanged(function (u) { if (!u) { ON = false; S.ada = null; tutup(); pil(false); return; } if (jam) return; V.featureFlags().then(function (r) { var f = (r && r.data && r.data.flags) || {}; ON = !!f.modBertugas; if (ON && !jam) jam = setInterval(function () { if (d.hidden) return; pantau(); detik(); }, 1000); }, function () {}); }); }
  mula();
})(window, document);
