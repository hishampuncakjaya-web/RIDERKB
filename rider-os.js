/* MYRIDERKU RIDER OS — FASA 1 (Command Centre). Diluluskan Pengasas.
   SENI BINA: lapisan paparan di atas rider.html. TIADA backend kedua. Semua tindakan memanggil fungsi Rider Classic sedia ada:
     ONLINE/OFFLINE → #onBtn (startGps/stopGps) · Terima → acceptOrder() · Tolak → #jSkip · Senarai/status/bukti → paparan PESANAN (Classic)
   Data: orders/selfPos/me daripada rider.html (pesanan & GPS SEBENAR). Prestasi: perfMe. Tiada data palsu, tiada pesaing rekaan.
   Pilihan Rider: Rider OS ↔ Rider Classic (riderSetUi). Lalai Classic. Ralat → kembali ke Classic.
   AUDIO (Web Audio + Web Speech, percuma): siren WEE-OO elektronik maks 3 kitaran, kemudian suara robot. Kelantangan app sahaja
   (kelantangan sistem telefon TIDAK diubah). Berhenti serta-merta bila pesanan tiada lagi. Bilangan ulangan maks 3.
   Amaran latar belakang / skrin terkunci: masih melalui notifikasi sedia ada (service worker) — BELUM disahkan pada peranti sebenar. */
(function () {
  'use strict';
  var V = window.MYRIDERKU_V81, Q = function (s, r) { return (r || document).querySelector(s); };
  if (!V || !V.riderOsStatus || !document.getElementById('app')) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var B = function () { return window.RKB_RIDER || {}; };   // jambatan baca-sahaja daripada rider.html
  var G = function (name) { try { return B()[name]; } catch (e) { return undefined; } };
  var S = { on: false, available: false, view: 'cmd', perf: null, seen: {}, alertK: null, alertT: null, sirenN: 0, expired: false, offerAt: null, busy: false };
  var A = (function () { try { return Object.assign({ siren: true, mech: false, vol: 0.9, rep: 3 }, JSON.parse(localStorage.getItem('rosAudio') || '{}')); } catch (e) { return { siren: true, mech: false, vol: 0.9, rep: 3 }; } })();
  var saveA = function () { try { localStorage.setItem('rosAudio', JSON.stringify(A)); } catch (e) {} };
  var toast = function (t) { try { window.toast(t); } catch (e) {} };

  /* ================= AUDIO ================= */
  var ctx = null;
  function ac() { try { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch (e) { ctx = null; } return ctx; }
  document.addEventListener('pointerdown', function () { if (S.on) ac(); }, { passive: true });
  function mech() { if (!A.mech) return; var c = ac(); if (!c) return; var o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = 180; g.gain.setValueAtTime(0.25 * A.vol, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.08); o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + 0.09); }
  /* Bunyi amaran: bunyi pilihan Rider (mrk-sound.js). Suara robot & siren terbina dibuang (keputusan Pengasas). */
  function snd() { if (!A.siren) return; try { if (window.MRKSound) MRKSound.play({ kind: 'order', title: '🆕 Pesanan baharu', body: 'Sila semak dan terima pesanan', tag: 'r-job' }, true); else RKB.beep(); } catch (e) {} }
  function hush() { try { if (window.MRKSound && MRKSound.stop) MRKSound.stop(); } catch (e) {} }
  /** Amaran: bunyi pilihan Rider; diulang A.rep kali (maks 3) selang 8 s selagi pesanan masih tersedia. */
  function alarm(k) {
    S.sirenN++; if (S.sirenN > Math.min(3, A.rep)) return;
    snd(); S.alertT = setTimeout(function () { if (S.alertK === k && avail(k)) alarm(k); }, 8000);
  }

  /* ================= DATA RIDER CLASSIC ================= */
  var orders = function () { return G('orders') || {}; };
  var avail = function (k) { var o = orders()[k]; return !!(o && o.status === 'baru' && !o.riderUid); };
  var me = function () { return G('me') || {}; };
  var online = function () { return !!G('online'); };
  var pos = function () { return G('selfPos') || null; };
  var rm = function (v) { try { return G('rm')(v); } catch (e) { return 'RM ' + (+v || 0).toFixed(2); } };
  function hav(a, b) { var R = 6371, t = function (x) { return x * Math.PI / 180; }, dLa = t(b[0] - a[0]), dLo = t(b[1] - a[1]); var h = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(t(a[0])) * Math.cos(t(b[0])) * Math.sin(dLo / 2) * Math.sin(dLo / 2); return 2 * R * Math.asin(Math.sqrt(h)); }
  function brg(a, b) { var t = function (x) { return x * Math.PI / 180; }, y = Math.sin(t(b[1] - a[1])) * Math.cos(t(b[0])), x = Math.cos(t(a[0])) * Math.sin(t(b[0])) - Math.sin(t(a[0])) * Math.cos(t(b[0])) * Math.cos(t(b[1] - a[1])); return Math.atan2(y, x); }
  function today() {
    var u = G('user'), L0 = Object.values(orders()), t0 = new Date().setHours(0, 0, 0, 0), ex = G('riderExtras');
    var d = L0.filter(function (o) { return u && o.riderUid === u.uid && o.status === 'selesai' && ((o.t && o.t.selesai) || 0) >= t0; });
    return { n: d.length, sum: d.reduce(function (s, o) { try { return s + ex(o).total; } catch (e) { return s; } }, 0) };
  }
  function activeJob() { var u = G('user'); return Object.values(orders()).find(function (o) { return u && o.riderUid === u.uid && (o.status === 'diterima' || o.status === 'diambil'); }); }

  /* ================= SHELL ================= */
  var ICON = { cmd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/></svg>',
    psn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h8M8 17h5"/></svg>',
    kom: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 010 7M18 14.6c1.9.7 3.1 2.6 3.5 5.4"/></svg>',
    arn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 4h10v5a5 5 0 01-10 0z"/><path d="M7 6H4v2a3 3 0 003 3M17 6h3v2a3 3 0 01-3 3M12 14v4M8 21h8"/></svg>',
    prf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.2-7 8-7s7 2.5 8 7"/></svg>' };
  function shell() {
    if (Q('#ros')) return;
    var w = document.createElement('div'); w.id = 'ros';
    w.innerHTML = '<div id="rosMain"></div><nav id="rosTabs" aria-label="Rider OS">'
      + [['cmd', 'Utama'], ['psn', 'Pesanan'], ['kom', 'Komuniti'], ['arn', 'Arena'], ['prf', 'Profil']].map(function (t) { return '<button type="button" data-v="' + t[0] + '">' + ICON[t[0]] + t[1] + '</button>'; }).join('') + '</nav>'
      + '<div id="rosAlert" class="hide" role="alertdialog" aria-modal="true" aria-labelledby="rosAlT"></div>';
    document.body.appendChild(w);
    Q('#rosTabs').onclick = function (e) { var b = e.target.closest('button[data-v]'); if (b) { mech(); go(b.dataset.v); } };
  }
  function go(v) {
    if (v === 'kom') { location.href = 'komuniti.html?as=rider'; return; }
    S.view = v === 'psn' ? 'psn' : v;
    document.body.classList.toggle('ros-cmd', S.view !== 'psn');
    Array.prototype.forEach.call(document.querySelectorAll('#rosTabs button'), function (b) { b.classList.toggle('on', b.dataset.v === S.view); });
    if (S.view === 'psn') { gate(); window.scrollTo({ top: 0 }); return; }
    Q('#rosMain').scrollTop = 0; draw(true);
  }
  /* ⏱️ Rider Aktif (mrk-aktif.js → window.MRK_AKTIF): masa ONLINE hari ini, streak, kawasan sibuk — data pelayan sebenar */
  function akt() {
    var K = window.MRK_AKTIF, d = K && K.on && K.d; if (!d) return '<div class="ros-akt" hidden></div>';
    var pct = Math.min(100, Math.round(d.hari / d.sasaran * 100));
    return '<div class="ros-plate ros-akt"><div class="r1"><span>⏱ ONLINE hari ini <b>' + K.fmt(d.hari) + '</b></span><span>🔥 Streak <b>' + d.streak + '</b> hari</span></div>'
      + '<div class="pb"><i style="width:' + pct + '%"></i></div><small>' + (d.cukup ? '✅ Hari ini dikira untuk streak' : 'Lagi ' + K.fmt(d.sasaran - d.hari) + ' ONLINE untuk kekalkan streak') + ' · minggu ini ' + K.fmt(d.minggu) + '</small>'
      + (d.sibuk > 0 ? '<div class="sb">📍 ' + d.sibuk + ' pesanan sebenar sedang menunggu dalam 5 km' + (online() ? '' : ' — buka pintu untuk menerima') + '</div>' : '') + '</div>';
  }
  /* ☰ dalam Command Centre: buka menu laci Rider (Wallet, Pengeluaran, Bank, Prestasi, Affiliate, AI, Bunyi …) */
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.ros-mn'); if (b && window.MRKLaci) { e.preventDefault(); MRKLaci.open(); } });
  document.addEventListener('mrk-aktif', function () { try { if (S.on && S.view === 'cmd') draw(); } catch (_) {} });
  function head(t) {
    var m = me(), tier = S.perf && S.perf.me && S.perf.me.tier;
    return '<div class="ros-hd">' + (window.MRKLaci ? '<button type="button" class="ros-mn" aria-label="Buka menu">☰</button>' : '') + '<div class="id"><b>' + t + '</b><small>' + esc(m.name || 'Rider') + (m.plate ? ' · ' + esc(m.plate) : '') + '</small></div>'
      + (tier && t !== 'COMMAND CENTRE' ? '<span class="ros-tier">' + esc(tier.n || tier.k || '') + '</span>' : '')
      + (t === 'COMMAND CENTRE' ? (function () { var on = online(), st = opening || G('gpsStarting');   // suis ONLINE/OFFLINE sentiasa nampak (fungsi sama: #onBtn → startGps/stopGps)
        return '<button type="button" id="rosSwT" class="ros-pw' + (on ? ' on' : '') + (st ? ' st' : '') + '" role="switch" aria-checked="' + on + '" aria-label="Tukar ONLINE / OFFLINE"' + (st ? ' disabled' : '') + '>'
          + '<span class="tx">' + (st ? 'GPS…' : on ? 'ONLINE' : 'OFFLINE') + '</span><span class="kn">⏻</span></button>'; })() : '') + '</div>';
  }

  /* 🚘 Garaj Saya (mrk-garaj.js): kenderaan yang sedang digunakan + peringkat, satu baris di bawah kepala */
  function jalur() { var t = S.perf && S.perf.me && S.perf.me.tier, h = t ? '<span class="ros-tier">' + esc(t.n || t.k || '') + '</span>' : ''; return window.MRKGaraj && MRKGaraj.on ? MRKGaraj.bar(h) : h ? '<div style="margin:-2px 0 10px">' + h + '</div>' : ''; }
  document.addEventListener('mrk-garaj', function () { try { if (S.on && S.view === 'cmd') draw(true); } catch (_) {} });

  /* ---------- COMMAND ---------- */
  var opening = false;
  function cmd() {
    var on = online(), a = activeJob(), h = head('COMMAND CENTRE') + jalur();
    if (!on) {
      var m = me(), gpsErr = G('gpsErr') || '', net = navigator.onLine, starting = opening || G('gpsStarting');
      h += '<div class="ros-plate ros-st"><span class="ros-led"></span><b>OFFLINE</b> — Pintu terkunci. Pesanan tidak diterima.</div>' + akt()
        + '<div class="ros-vault' + (opening ? ' spin' : '') + '" id="rosVault">' + [[50, -2], [50, 102], [-2, 50], [102, 50], [16, 16], [84, 16], [16, 84], [84, 84]].map(function (p) { return '<i class="bo" style="left:calc(' + p[0] + '% - 3.5%);top:calc(' + p[1] + '% - 3.5%)"></i>'; }).join('')
        + '<div class="ros-wheel"></div><div class="ros-hub">M</div></div>'
        + '<button class="ros-go" id="rosOpen" type="button"' + (starting ? ' disabled' : '') + '>' + (starting ? 'MEMBUKA PINTU…' : 'BUKA PINTU · ONLINE') + '</button>'
        + '<div class="ros-chk"><b>Semakan sistem sebelum ONLINE</b><br>'
        + (m.approved === true ? '<span class="ros-ok">✔</span> Akaun Rider diluluskan' : '<span class="ros-bad">✖</span> Akaun belum diluluskan') + '<br>'
        + (net ? '<span class="ros-ok">✔</span> Sambungan internet' : '<span class="ros-bad">✖</span> Tiada internet') + '<br>'
        + (gpsErr ? '<span class="ros-bad">✖</span> GPS: ' + esc(gpsErr) : starting ? '<span class="ros-wait">◌</span> Mencari isyarat GPS…' : '<span class="ros-wait">◌</span> GPS dihidupkan bila pintu dibuka') + '<br>'
        + (ctx && ctx.state === 'running' ? '<span class="ros-ok">✔</span> Bunyi amaran sedia' : '<span class="ros-wait">◌</span> Bunyi amaran aktif selepas anda tekan butang') + '</div>';
    } else {
      var t = today(), p = S.perf && S.perf.me, lf = G('lastFix') || 0, age = lf ? Math.round((Date.now() - lf) / 1000) : null;
      h += '<div class="ros-stats"><div class="ros-plate"><b>' + t.n + '</b><small>Pesanan hari ini</small></div><div class="ros-plate"><b>' + esc(rm(t.sum)) + '</b><small>Pendapatan hari ini</small></div>'
        + '<div class="ros-plate"><b>' + (p ? (p.all.points || 0).toLocaleString('ms-MY') : '—') + '</b><small>Mata Prestasi</small></div></div>'
        + akt()
        + (window.L && window.L.map
          ? '<div class="ros-radar ros-map" id="rosRadar"><div class="mp" id="rosMapEl"></div><div class="sw2" id="rosSw"></div><div class="ros-rl" id="rosRl">Memuatkan peta…</div><button type="button" class="ros-me" data-act="me" aria-label="Pusatkan pada lokasi saya">◎</button></div>'
          : '<div class="ros-radar" id="rosRadar"><div class="sw"></div><div class="x"></div><div class="me"></div></div>')
        + '<div class="ros-plate ros-bar"><span><span class="ros-led on"></span><b>ONLINE · MENGIMBAS</b></span><span style="color:#aab4cc">' + (age == null ? 'GPS…' : 'GPS ' + age + ' s lalu') + '</span></div>'
        + (a ? '<div class="ros-plate ros-job"><b>TUGAS AKTIF #' + esc(a.ref || '') + '</b><div style="font-size:12.5px;margin-top:4px">' + (a.status === 'diterima' ? 'Menuju lokasi pengambilan' : 'Menuju lokasi penghantaran') + '</div><button class="ros-sbtn" type="button" data-act="aktif">BUKA TUGAS</button></div>' : '')
        + '<div class="ros-aud"><button type="button" data-a="siren" class="' + (A.siren ? '' : 'x') + '">🔔 Bunyi ' + (A.siren ? 'ON' : 'OFF') + '</button><button type="button" data-act="snd">🎵 Pilih bunyi</button><button type="button" data-a="mech" class="' + (A.mech ? '' : 'x') + '">⚙ Mekanikal ' + (A.mech ? 'ON' : 'OFF') + '</button></div>'
        + '<button class="ros-go off" id="rosClose" type="button">TUTUP PINTU · OFFLINE</button>'
        + '<div class="ros-note">Peta memaparkan lokasi GPS anda dan lokasi pengambilan pesanan SEBENAR yang tersedia untuk anda sahaja. Tiada Rider pesaing palsu dan tiada lokasi rekaan. Peta © OpenStreetMap.</div>';
    }
    return h;
  }
  /* Peta sebenar (OpenStreetMap + Leaflet, percuma): GPS Rider, gelang jarak, sapuan radar, penanda di lokasi pengambilan sebenar. */
  function orderList(me0) {
    return Object.keys(orders()).filter(avail).map(function (k) { var o = orders()[k]; return { k: k, o: o, d: me0 && o.pick ? hav(me0, [o.pick.lat, o.pick.lng]) : null }; }).filter(function (x) { return x.d != null && x.d <= 15; });
  }
  /* Sapuan radar: bulatan berpusing tepat pada jejari luar (cth. 3 km) di sekeliling lokasi GPS Rider. */
  function sweepPos() {
    var sw = Q('#rosSw'), me0 = pos(); if (!sw || !S.map || !me0) return;
    try {
      var p = S.map.latLngToContainerPoint(me0), q = S.map.latLngToContainerPoint([me0[0] + (S.range || 3) * 1000 / 111320, me0[1]]), r = Math.max(20, Math.round(p.y - q.y));
      sw.style.left = p.x + 'px'; sw.style.top = p.y + 'px'; sw.style.width = sw.style.height = (2 * r) + 'px'; sw.style.display = 'block';
    } catch (e) {}
  }
  function radar() {
    var R = Q('#rosRadar'); if (!R) return;
    var el = Q('#rosMapEl', R); var LF = window.L; if (!el || !LF || !LF.map) return radarDots(R);
    var me0 = pos(), list = orderList(me0);
    var far = list.reduce(function (m, x) { return Math.max(m, x.d); }, 0), range = far <= 3 ? 3 : far <= 5 ? 5 : far <= 10 ? 10 : 15;
    S.range = range;
    if (!S.map || S.map.getContainer() !== el) {
      if (S.map) { try { S.map.stop(); S.map.remove(); } catch (e) {} }
      S.mk = {}; S.meM = null; S.rings = null; S.keys = null; S.follow = true;
      S.map = LF.map(el, { zoomControl: false, attributionControl: true }).setView(me0 || [6.1254, 102.2381], 15);
      LF.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(S.map);
      LF.control.zoom({ position: 'bottomright' }).addTo(S.map);
      S.map.on('dragstart', function () { S.follow = false; });
      S.map.on('move zoom resize viewreset', sweepPos);
      // Saiz panel boleh berubah selepas peta dicipta (animasi, papan kekunci, putaran skrin) → ukur semula & muat semula paparan
      if (window.ResizeObserver) { var lastH = 0; new ResizeObserver(function () { var h = el.offsetHeight; if (!S.map || S.map.getContainer() !== el || !h || h === lastH) return; lastH = h; S.map.invalidateSize(); if (S.follow) S.keys = null; radar(); }).observe(el); }
      [60, 300].forEach(function (t) { setTimeout(function () { try { S.map.invalidateSize(); sweepPos(); } catch (e) {} }, t); });
    }
    var st = Q('#rosRl', R);
    if (!me0) { if (st) st.textContent = 'Menunggu GPS…'; var sw0 = Q('#rosSw', R); if (sw0) sw0.style.display = 'none'; return; }
    if (!S.meM) S.meM = LF.marker(me0, { icon: LF.divIcon({ className: 'ros-mei', html: '<span></span>', iconSize: [22, 22] }), interactive: false, zIndexOffset: 1000, keyboard: false }).addTo(S.map);
    else S.meM.setLatLng(me0);
    if (!S.rings) S.rings = LF.layerGroup().addTo(S.map);
    S.rings.clearLayers();
    [1, 2, 3].forEach(function (i) {
      var r = range * i / 3 * 1000, lab = (range * i / 3).toFixed(range < 6 ? 0 : 1).replace(/\.0$/, '') + ' km';
      LF.circle(me0, { radius: r, color: '#D3122A', weight: 1.5, opacity: 0.85, fill: false, dashArray: '5 7', interactive: false }).addTo(S.rings);
      LF.marker([me0[0] + r / 111320, me0[1]], { icon: LF.divIcon({ className: 'ros-rgl', html: lab, iconSize: [46, 16] }), interactive: false, keyboard: false }).addTo(S.rings);
    });
    var elig = G('eligible'), keep = {};
    list.forEach(function (x) {
      keep[x.k] = 1;
      var ok = !elig || elig(x.o), html = '<span class="ros-blip ros-mblip' + (ok ? '' : ' lock') + '" data-k="' + esc(x.k) + '"></span><b class="ros-mlab' + (ok ? '' : ' lock') + '">' + (ok ? 'PESANAN · ' : '🔒 ') + x.d.toFixed(1) + ' km</b>';
      var m = S.mk[x.k];
      if (!m) { m = S.mk[x.k] = LF.marker([x.o.pick.lat, x.o.pick.lng], { icon: LF.divIcon({ className: 'ros-mko', html: html, iconSize: [16, 16] }), title: 'Pesanan ' + x.d.toFixed(1) + ' km', zIndexOffset: 500 }).addTo(S.map); m.on('click', function () { mech(); pickOrder(x.k); }); m._h = html; }
      else { m.setLatLng([x.o.pick.lat, x.o.pick.lng]); if (m._h !== html) { m.setIcon(LF.divIcon({ className: 'ros-mko', html: html, iconSize: [16, 16] })); m._h = html; } }
      if (!S.seen[x.k]) { S.seen[x.k] = 1; }
    });
    Object.keys(S.mk).forEach(function (k) { if (!keep[k]) { S.map.removeLayer(S.mk[k]); delete S.mk[k]; } });
    if (st) st.textContent = list.length ? '📡 ' + list.length + ' pesanan dalam ' + range + ' km' : '📡 Mengimbas ' + range + ' km · tiada pesanan';
    // Paparan sentiasa memuatkan seluruh bulatan jejari (cth. 3 km) berpusat pada Rider; pesanan dalam jejari sentiasa kelihatan.
    var keys = Object.keys(keep).sort().join(',') + '|' + range;
    if (S.follow) {
      if (keys !== S.keys) {
        var dLa = range * 1000 / 111320, dLo = dLa / Math.cos(me0[0] * Math.PI / 180);
        S.map.invalidateSize(false);
        S.map.fitBounds(LF.latLngBounds([me0[0] - dLa, me0[1] - dLo], [me0[0] + dLa, me0[1] + dLo]), { padding: [4, 4] });
      } else S.map.panTo(me0, { animate: true });
    }
    S.keys = keys; sweepPos();
  }
  function pickOrder(k) { var o = orders()[k], el = G('eligible'); if (o && (!el || el(o))) { try { G('queueJob')(k); } catch (x) {} } else toast('Baki Wallet tersedia tidak mencukupi untuk pesanan COD ini.'); }
  function radarDots(R) {
    Array.prototype.forEach.call(R.querySelectorAll('.ros-blip,.ros-blab,.rg,.ros-empty'), function (x) { x.remove(); });
    var me0 = pos(), list = Object.keys(orders()).filter(avail).map(function (k) { var o = orders()[k]; return { k: k, o: o, d: me0 && o.pick ? hav(me0, [o.pick.lat, o.pick.lng]) : null }; }).filter(function (x) { return x.d != null && x.d <= 15; });
    var far = list.reduce(function (m, x) { return Math.max(m, x.d); }, 0), range = far <= 3 ? 3 : far <= 5 ? 5 : far <= 10 ? 10 : 15;
    [1, 2, 3].forEach(function (i) { var s = document.createElement('span'); s.className = 'rg'; s.style.top = (50 - i * 16.4 - 1) + '%'; s.textContent = (range * i / 3).toFixed(range < 6 ? 0 : 1).replace(/\.0$/, '') + ' km'; R.appendChild(s); });
    if (!me0) { var e0 = document.createElement('div'); e0.className = 'ros-empty'; e0.textContent = 'Menunggu GPS…'; R.appendChild(e0); return; }
    if (!list.length) { var e = document.createElement('div'); e.className = 'ros-empty'; e.textContent = 'Tiada pesanan baharu berhampiran · terus mengimbas'; R.appendChild(e); }
    var elig = G('eligible');
    list.forEach(function (x) {
      var a = brg(me0, [x.o.pick.lat, x.o.pick.lng]), r = Math.min(1, x.d / range) * 49, L0 = 50 + r * Math.sin(a), T0 = 50 - r * Math.cos(a), ok = !elig || elig(x.o);
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ros-blip' + (ok ? '' : ' lock'); b.style.left = L0 + '%'; b.style.top = T0 + '%'; b.dataset.k = x.k; b.setAttribute('aria-label', 'Pesanan ' + x.d.toFixed(1) + ' km');
      var l = document.createElement('span'); l.className = 'ros-blab'; l.style.left = L0 + '%'; l.style.top = T0 + '%'; l.textContent = (ok ? 'PESANAN · ' : '🔒 ') + x.d.toFixed(1) + ' km';
      R.appendChild(b); R.appendChild(l);
      if (!S.seen[x.k]) { S.seen[x.k] = 1; }
    });
  }

  /* ---------- ARENA (data sebenar perfMe; Liga Pembimbing = FASA 2) ---------- */
  function arena() {
    var p = S.perf, h = head('ARENA');
    if (!p) return h + '<div class="ros-plate">Memuatkan prestasi sebenar…</div>';
    var m = p.me || {}, wk = p.rank && p.rank.week, mo = p.rank && p.rank.month;
    h += '<div class="ros-plate" style="text-align:center"><div class="ros-h3">PERINGKAT ANDA</div><div class="ros-big">' + esc((m.tier && (m.tier.n || m.tier.k)) || '—') + '</div><div style="font-size:12.5px;color:#c9cfdc">' + (m.all ? (m.all.points || 0).toLocaleString('ms-MY') : 0) + ' Mata Prestasi keseluruhan</div></div>'
      + '<div class="ros-stats ros-sec"><div class="ros-plate"><b>' + ((m.week && m.week.done) || 0) + '</b><small>Selesai minggu ini</small></div><div class="ros-plate"><b>' + (wk ? '#' + wk.rank : '—') + '</b><small>Ranking minggu</small></div><div class="ros-plate"><b>' + (mo ? '#' + mo.rank : '—') + '</b><small>Ranking bulan</small></div></div>'
      + '<div class="ros-plate ros-sec"><button class="ros-link" type="button" data-act="board">Papan ranking penuh <span>›</span></button><a class="ros-link" href="pembimbing.html?as=rider">Jemput &amp; Promosi <span>›</span></a></div>'
      + '<div class="ros-note">Peringkat: Gangsa · Perak · Emas · Platinum (formula Mata Prestasi sedia ada). Ranking tidak mempengaruhi agihan pesanan. Liga & cabaran Arena dibina dalam FASA 2.</div>';
    return h;
  }
  /* ---------- PROFIL & TETAPAN ---------- */
  function profil() {
    var sw = function (k) { return '<button type="button" class="ros-sw' + (A[k] ? ' on' : '') + '" data-a="' + k + '" aria-pressed="' + !!A[k] + '"></button>'; };
    return head('PROFIL · TETAPAN')
      + '<div class="ros-plate"><div class="ros-h3">PAPARAN</div><div class="ros-seg"><button type="button" class="on">RIDER OS</button><button type="button" data-act="classic">RIDER CLASSIC</button></div><div class="ros-note" style="margin-top:6px">Tukar bila-bila masa. Pesanan, status dan wallet tidak terjejas.</div></div>'
      + '<div class="ros-plate ros-sec"><div class="ros-h3">BUNYI AMARAN</div>'
      + '<div class="ros-tg"><span>Bunyi Amaran<small>Bunyi pilihan anda bila ada pesanan baharu</small></span>' + sw('siren') + '</div>'
      + '<button class="ros-link" type="button" data-act="snd">🎵 Pilih bunyi notifikasi (telefon, Zedge, fail sendiri) <span>›</span></button>'
      + '<div class="ros-tg"><span>Bunyi Mekanikal<small>Butang & tab</small></span>' + sw('mech') + '</div>'
      + '<div class="ros-tg"><span>Ulang Amaran<small>Selagi pesanan masih tersedia</small></span><span class="ros-seg" style="width:140px">' + [1, 2, 3].map(function (n) { return '<button type="button" data-rep="' + n + '" class="' + (A.rep === n ? 'on' : '') + '">' + n + '×</button>'; }).join('') + '</span></div>'
      + '<div class="ros-note">Jika telefon dalam mod senyap/getar, naikkan kelantangan media.</div>'
      + '<button class="ros-sbtn" type="button" data-act="test">▶ UJI BUNYI</button></div>'
      + '<div class="ros-plate ros-sec"><div class="ros-h3">AKAUN</div><button class="ros-link" type="button" data-act="plate">Profil & no. plat <span>›</span></button><a class="ros-link" href="pengeluaran.html?as=rider">Wallet & pengeluaran <span>›</span></a><a class="ros-link" href="pembimbing.html?as=rider">Jemput &amp; Promosi <span>›</span></a><button class="ros-link" type="button" data-act="keluar">Log keluar akaun Rider <span>›</span></button></div>';
  }
  /* ---------- PINTU BESI (skrin pembuka Rider OS: bukaan pusaran dari tengah) ----------
     Dipaparkan bila Rider OS aktif, tab COMMAND, dan Rider OFFLINE. Butang ON = fungsi ONLINE sedia ada (#onBtn → startGps).
     Pintu hanya terbuka selepas GPS memberi bacaan sebenar (online = true). Ralat GPS dipaparkan; tiada status palsu.
     "Kekal OFFLINE" menutup skrin ini sahaja. Bila Rider tekan TUTUP PINTU · OFFLINE, pintu tertutup semula. */
  function noise(c, dur, f0, f1, vol) {
    var n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
    s.buffer = b; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol * A.vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(c.destination); s.start(); return s;
  }
  function doorSfx(kind) {   // kelantangan app sahaja; Siren & Mekanikal OFF → senyap
    if (!A.siren && !A.mech) return; var c = ac(); if (!c) return;
    try {
      if (kind === 'clank') { noise(c, 0.18, 2400, 900, 0.9); var o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.25); g.gain.setValueAtTime(0.7 * A.vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.28); o.connect(g).connect(c.destination); o.start(); o.stop(t + 0.3); }
      else noise(c, 1.1, 600, 3200, 0.45);
    } catch (e) {}
  }
  var GT = { el: null, armed: false, iv: null, skip: false };
  function gateStatus(t, bad) { var m = GT.el && Q('.ros-gmsg', GT.el); if (m) { m.textContent = t; m.classList.toggle('bad', !!bad); } }
  function gateRemove() { clearInterval(GT.iv); GT.iv = null; GT.armed = false; if (GT.el) { GT.el.remove(); GT.el = null; } document.body.classList.remove('ros-gate-on'); }
  function gateOpen() {
    if (!GT.el || GT.el.classList.contains('open')) return; clearInterval(GT.iv); GT.iv = null;
    GT.el.classList.remove('arm'); GT.el.classList.add('open'); doorSfx('hiss'); draw(true);
    setTimeout(function () { gateRemove(); if (S.view === 'cmd' && online()) { S.keys = null; radar(); } }, 2050);
  }
  function gate(closing) {
    var want = S.on && S.view === 'cmd' && !online() && !GT.skip;
    if (!want) { if (GT.el && online()) gateOpen(); else if (GT.el && !GT.el.classList.contains('open')) gateRemove(); return; }
    if (GT.el) return;
    var g = document.createElement('div'); g.id = 'rosGate'; g.className = 'ros-gate' + (closing ? ' shut' : '');
    g.setAttribute('role', 'dialog'); g.setAttribute('aria-label', 'Rider OS — tekan ON untuk ONLINE');
    g.innerHTML = '<div class="ros-gst"><div class="ros-iris"></div><i class="ros-helm"></i><i class="ros-core"></i>'
      + '<button type="button" class="ros-gon" id="rosGateOn" aria-label="ON — mula ONLINE"></button></div>'
      + '<div class="ros-gbar"><span class="ros-gmsg" aria-live="polite">' + (navigator.onLine ? 'Tekan ON untuk ONLINE' : 'Tiada internet — semak sambungan anda') + '</span>'
      + '<button type="button" class="ros-gskip" id="rosGateSkip">Kekal OFFLINE ›</button></div>';
    document.body.appendChild(g); GT.el = g; document.body.classList.add('ros-gate-on');
    if (closing) { doorSfx('hiss'); setTimeout(function () { doorSfx('clank'); g.classList.remove('shut'); }, 1600); }
  }
  function gateArm() {
    if (!GT.el || GT.armed) return; GT.armed = true; ac(); doorSfx('clank');
    GT.el.classList.add('arm'); Q('#rosGateOn', GT.el).disabled = true; gateStatus('Membuka kunci… mencari isyarat GPS');
    try { B().toggleOnline(); } catch (x) {}
    clearInterval(GT.iv);
    GT.iv = setInterval(function () {
      if (!GT.el) { clearInterval(GT.iv); return; }
      if (online()) { gateOpen(); return; }
      var err = G('gpsErr') || '', st = G('gpsStarting');
      if (!st) { clearInterval(GT.iv); GT.armed = false; GT.el.classList.remove('arm'); Q('#rosGateOn', GT.el).disabled = false; gateStatus(err ? 'GPS: ' + err : 'Belum ONLINE — tekan ON sekali lagi', true); return; }
      if (err) gateStatus(err);
    }, 300);
  }
  document.addEventListener('click', function (e) {
    if (!GT.el) return;
    if (e.target.closest('#rosGateOn')) gateArm();
    else if (e.target.closest('#rosGateSkip')) { GT.skip = true; mech(); gateRemove(); draw(true); }
  });
  function draw(full) {
    var M = Q('#rosMain'); if (!M || !S.on || S.view === 'psn') return;
    var html = S.view === 'arn' ? arena() : S.view === 'prf' ? profil() : cmd();
    if (full || M.dataset.sig !== S.view + online() + !!activeJob()) { M.innerHTML = html; M.dataset.sig = S.view + online() + !!activeJob(); }
    else if (S.view === 'cmd') {   // kemas kini ringan tanpa menyentuh radar yang sedang beranimasi
      var tmp = document.createElement('div'); tmp.innerHTML = html;
      ['.ros-stats', '.ros-akt', '.ros-bar', '.ros-aud', '.ros-chk', '#rosOpen'].forEach(function (s) { var a = Q(s, M), b = Q(s, tmp); if (a && b && a.outerHTML !== b.outerHTML) a.outerHTML = b.outerHTML; });
    }
    if (S.view === 'cmd' && online()) radar();
    gate();
  }
  document.addEventListener('click', function (e) {
    if (!S.on) return;
    var t = e.target.closest('#rosMain [data-a],#rosMain [data-act],#rosMain [data-rep],#rosOpen,#rosClose,#rosSwT,#rosMain .ros-blip:not(.ros-mblip)'); if (!t) return;
    mech();
    if (t.id === 'rosSwT') {
      if (!online()) t = { id: 'rosOpen' };
      else { var aj = activeJob(); if (aj && !confirm('Anda ada tugas aktif #' + (aj.ref || '') + '. Tetap OFFLINE? Tugas aktif masih perlu diselesaikan.')) return; t = { id: 'rosClose' }; }
    }
    if (t.id === 'rosOpen') { ac(); opening = true; draw(true); setTimeout(function () { try { B().toggleOnline(); } catch (x) {} }, 700); var w = 0, iv = setInterval(function () { if (online() || G('gpsErr') || ++w > 40) { clearInterval(iv); opening = false; draw(true); } }, 500); return; }
    if (t.id === 'rosClose') { try { B().toggleOnline(); } catch (x) {} setTimeout(function () { if (!online()) { GT.skip = false; gate(true); } draw(true); }, 400); return; }
    if (t.classList.contains('ros-blip')) { pickOrder(t.dataset.k); return; }
    if (t.dataset.rep) { A.rep = +t.dataset.rep; saveA(); draw(true); return; }
    if (t.dataset.a) { A[t.dataset.a] = !A[t.dataset.a]; saveA(); draw(true); return; }
    var a = t.dataset.act;
    if (a === 'keluar') { var ob = document.getElementById('out'); if (ob && confirm('Log keluar dari akaun Rider di telefon ini? 🤍')) ob.click(); return; }   // guna pengendali sedia ada (halang keluar jika ada tugas aktif)
    if (a === 'aktif') { try { B().showTab('aktif'); } catch (x) {} go('psn'); }
    else if (a === 'prf') go('prf');
    else if (a === 'board') { try { MRPro.perf('rider'); } catch (x) {} }
    else if (a === 'plate') { try { Q('#prof').click(); } catch (x) {} }
    else if (a === 'test') { try { MRKSound.test(); } catch (x) { RKB.beep(); } }
    else if (a === 'snd') { try { MRKSound.open(); } catch (x) {} }
    else if (a === 'classic') setUi('classic');
    else if (a === 'me') { S.follow = true; S.keys = null; radar(); }
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'rosVol') { A.vol = +e.target.value / 100; saveA(); var t = Q('#rosVolT'); if (t) t.textContent = e.target.value + '%'; } });

  /* ---------- SASARAN DIKESAN (menggantikan modal #job bila Rider OS aktif) ---------- */
  function txt(id) { var e = document.getElementById(id); return e ? e.textContent : ''; }
  function openAlert(k) {
    var o = orders()[k]; if (!o) return;
    if (S.alertK !== k) { hush(); clearTimeout(S.alertT); S.alertK = k; S.sirenN = 0; S.expired = false; S.offerAt = null;
      var u = G('user'), db = G('db'); if (u && db) db.ref('riderOffers/' + u.uid + '/' + k + '/at').once('value').then(function (s) { if (S.alertK === k) { S.offerAt = s.val(); tick(); } }).catch(function () {});
      alarm(k); }
    var me0 = pos(), d = me0 && o.pick ? hav(me0, [o.pick.lat, o.pick.lng]) : null;
    Q('#rosAlert').innerHTML = '<div class="ros-al"><div class="sir"><div class="ros-lamp"></div><div><b id="rosAlT">SASARAN DIKESAN</b><small>PESANAN BAHARU' + (d != null ? ' · ' + d.toFixed(1) + ' KM DARI ANDA' : '') + '</small></div></div>'
      + '<div class="ros-plate" style="margin-top:14px"><div class="ros-pt"><i style="background:#D3122A"></i><div><b>AMBIL</b><small>' + esc(txt('jP')) + '</small></div></div><div class="ros-pt"><i style="background:#D3122A"></i><div><b>HANTAR</b><small>' + esc(txt('jD')) + '</small></div></div>'
      + (o.notes ? '<div class="ros-pt"><i style="background:#8792ad"></i><div><b>NOTA</b><small>' + esc(o.notes) + '</small></div></div>' : '') + '</div>'
      + '<div class="ros-facts"><div><b>' + esc(txt('jPrice')) + '</b><small>UPAH ANDA</small></div><div><b>' + (+o.km || 0).toFixed(1) + ' km</b><small>JARAK HANTARAN</small></div><div><b>' + (o.pay === 'cash' ? 'COD' : 'ONLINE') + '</b><small>BAYARAN</small></div></div>'
      + '<div class="ros-tm" id="rosTm"></div>'
      + '<div class="ros-slide" id="rosSl"><div class="fl"></div><div class="ros-knob" id="rosKn">›</div><em>LERET UNTUK TERIMA</em></div>'
      + '<button class="ros-dec" type="button" id="rosDec">Bukan sekarang</button></div>';
    Q('#rosAlert').classList.remove('hide'); slider(k); tick();
    Q('#rosDec').onclick = function () { closeAlert(); try { B().skip(); } catch (x) {} };
  }
  function tick() {
    var el = Q('#rosTm'); if (!el || !S.alertK) return;
    var left = S.offerAt ? Math.max(0, Math.ceil((S.offerAt + 60000 - Date.now()) / 1000)) : null;
    if (left === null) { el.innerHTML = '<div class="ros-ring" style="background:#2a3150"><span>∞</span></div><div><b style="color:#D3122A">TERBUKA</b><br>Pesanan ini dibuka kepada Rider yang layak. Siapa terima dahulu.</div>'; return; }
    if (left === 0 && !S.expired) { S.expired = true; hush(); }
    var pct = Math.round((left / 60) * 100);
    el.innerHTML = '<div class="ros-ring" style="background:conic-gradient(#D3122A 0 ' + pct + '%,#2a3150 ' + pct + '% 100%)"><span>' + left + '</span></div><div><b style="color:#D3122A">' + (left ? 'KEUTAMAAN ANDA' : 'KEUTAMAAN TAMAT') + '</b><br>' + (left ? 'Anda antara Rider terdekat. Selepas 60 saat pesanan dibuka kepada Rider lain.' : 'Pesanan kini dibuka kepada Rider lain. Anda masih boleh menerima jika belum diambil.') + '</div>';
  }
  function closeAlert() { hush(); clearTimeout(S.alertT); S.alertK = null; var a = Q('#rosAlert'); if (a) { a.classList.add('hide'); a.innerHTML = ''; } }
  function slider(k) {
    var sl = Q('#rosSl'), kn = Q('#rosKn'), fl = Q('.fl', sl), x0 = null, max = 0, cur = 0;
    var set = function (x) { cur = Math.max(0, Math.min(max, x)); kn.style.left = (4 + cur) + 'px'; fl.style.width = (62 + cur) + 'px'; };
    kn.addEventListener('pointerdown', function (e) { if (S.busy) return; x0 = e.clientX - cur; max = sl.clientWidth - 58; try { kn.setPointerCapture(e.pointerId); } catch (x) {} ac(); });
    kn.addEventListener('pointermove', function (e) { if (x0 != null) set(e.clientX - x0); });
    var up = function () { if (x0 == null) return; x0 = null; if (cur >= max * 0.9) { set(max); accept(k); } else set(0); };
    kn.addEventListener('pointerup', up); kn.addEventListener('pointercancel', function () { x0 = null; set(0); });
    kn.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); accept(k); } });
    kn.tabIndex = 0; kn.setAttribute('role', 'button'); kn.setAttribute('aria-label', 'Terima pesanan');
  }
  async function accept(k) {
    if (S.busy) return; S.busy = true; hush(); clearTimeout(S.alertT);
    var sl = Q('#rosSl'); if (sl) { sl.classList.add('busy'); Q('em', sl).textContent = 'MENERIMA…'; }
    var ok = false; try { ok = await G('acceptOrder')(k); } catch (e) { ok = false; }
    S.busy = false; closeAlert();
    try { G('nextJob')(); } catch (e) {}
    if (ok) { try { B().showTab('aktif'); } catch (e) {} go('psn'); }
  }
  /* Sambung ke aliran tawaran Rider Classic: nextJob() mengisi modal #job lalu memanggil RKB_RIDER.onJob(k).
     Bila Rider OS aktif, modal Classic disorok dan Sasaran Dikesan dipaparkan; bunyi Classic disenyapkan (siren OS digunakan). */
  function hook() {
    var b = B(); if (!b || b.onJob === sync) return;
    b.onJob = sync; b.silent = function () { return S.on; };
  }
  function sync(k) {
    if (!S.on) return;
    if (k) { var job = Q('#job'); if (job) job.classList.add('hide'); openAlert(k); }
    else if (S.alertK) closeAlert();
  }
  setInterval(function () {   // pesanan sudah diambil Rider lain → hentikan amaran serta-merta
    if (!S.on || !S.alertK || S.busy) return;
    if (!avail(S.alertK)) { var k = S.alertK; closeAlert(); try { if (G('jobCur') === k) G('nextJob')(); } catch (e) {} }
    else tick();
  }, 1000);

  /* ================= HIDUP / MATI ================= */
  async function setUi(ui) {
    try { await V.riderSetUi(ui); } catch (e) { toast(e.message || 'Tidak dapat menukar paparan.'); return; }
    if (ui === 'os') enable(); else disable();
    toast(ui === 'os' ? 'Rider OS diaktifkan' : 'Kembali ke Rider Classic');
  }
  function enable() {
    try { shell(); hook(); S.on = true; document.body.classList.add('ros-on'); go('cmd'); loadPerf(); try { Q('#rosTry') && Q('#rosTry').remove(); } catch (e) {} if (G('jobCur') && Q('#job') && !Q('#job').classList.contains('hide')) sync(G('jobCur')); }
    catch (e) { console.error('Rider OS', e); disable(); }
  }
  function disable() {
    S.on = false; closeAlert(); gateRemove(); document.body.classList.remove('ros-on', 'ros-cmd'); var k = G('jobCur'); if (k && Q('#job')) Q('#job').classList.remove('hide'); tryBtn();
  }
  function tryBtn() {
    if (!S.available || S.on || Q('#rosTry')) return; var acts = Q('.ridercard .acts'); if (!acts) return;
    var b = document.createElement('button'); b.id = 'rosTry'; b.type = 'button'; b.className = 'btn gry sm ros-try'; b.textContent = '🤖 Cuba Rider OS'; b.onclick = function () { ac(); setUi('os'); }; acts.appendChild(b);
  }
  async function loadPerf() { try { var r = await V.perfMe('rider'); S.perf = (r && r.data) || r; draw(true); } catch (e) {} }
  var booting = false;
  async function boot() {
    if (booting) return false;
    var u = G('user'), m = me();
    if (!u || m.approved !== true || Q('#app').classList.contains('hide')) return false;
    booting = true;
    try { var r = await V.riderOsStatus(); r = (r && r.data) || r; S.available = !!r.available; if (r.ui === 'os') enable(); else tryBtn(); } catch (e) { /* gagal → kekal Classic */ }
    return true;
  }
  var bt = setInterval(function () { boot().then(function (ok) { if (ok) clearInterval(bt); }); }, 1500);
  setInterval(function () { if (S.on) draw(false); }, 2000);
  window.RiderOS = { enable: enable, disable: disable, state: S, audio: A, gate: GT };
})();
