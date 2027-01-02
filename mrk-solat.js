/* MYRIDERKU — 🕌 Waktu Solat (suis waktuSolat) + 🕌🤲 Sumbang Juadah ke Masjid (suis sumbangMasjid + sumbangHidangan).
   Waktu: data rasmi e-Solat JAKIM melalui pelayan (solat.js). Tiada kiraan sendiri. Zon dipilih sekali (localStorage mrk_zon).
   Tajaan: SATU kedai daripada Iklan Kedai berbayar sedia ada (kedaiPro 'tajaan'), dilabel "Ditaja".
   Masjid: senarai penerima Sumbang Hidangan berjenis "Surau / masjid" yang disahkan Admin → aliran pesanan kedai biasa.
   Ayat kongsi: Hook → Problem → Agitate → Relatable → Solution → CTA (MRKCopy 'solat' / 'masjid').
   Paparan: cip kecil di kanan atas header (nama + kiraan masa); tekan → kad penuh dalam laci bawah. Slot "Ditaja" kekal di halaman utama.
   Semua app: Pelanggan, Kedai, Rider, Vendor dan Admin memaparkan cip yang sama (dipasang sendiri di bawah fail ini). Di luar app Pelanggan: tiada slot
   Ditaja / butang pesan; izin lokasi diminta paling banyak sekali sehari. "Kecilkan jadi ikon" untuk sesiapa yang tidak memerlukannya.
   API: MRKSolat.card(el) · MRKSolat.masjid() */
(function (g) {
  'use strict';
  if (g.MRKSolat) return;
  var d = document;
  var PLG = !!d.getElementById('slCard') || /\/customer(\.html)?\/?$/.test(location.pathname), LP = (/\/(rider|vendor|admin-pro|admin|customer-shop)(\.html)?\/?$/.exec(location.pathname) || [])[1] || '';
  var kecil = function () { try { return localStorage.getItem('mrk_solat_kecil') === '1'; } catch (e) { return false; } };
  var JAGA = { rider: ['Singgah sebentar jika perlu 🤍 Matikan enjin, minum air dan rehatkan badan dahulu.', 'Jalan tidak lari ke mana. Rehat yang cukup membawa anda pulang dengan selamat 🤍', 'Pelanggan faham jika anda beritahu awal 🤍 Tidak perlu tergesa-gesa di jalan.'],
    vendor: ['Rancang sedikit awal supaya pesanan tidak bertimbun ketika anda berhenti rehat 🤍', 'Kedai boleh menunggu sebentar. Kesihatan dan ketenangan anda juga penting 🤍', 'Bergilir dengan rakan sekerja, supaya semua dapat berhenti seketika 🤍'],
    admin: ['Rider dan peniaga mungkin lambat membalas pada waktu ini. Beri mereka sedikit masa 🤍', 'Berhenti sekejap, tarik nafas, kemudian sambung semula 🤍'] }, JG = null;
  var Z = [['Johor', [['JHR01', 'Pulau Aur, Pulau Pemanggil'], ['JHR02', 'Johor Bahru, Kota Tinggi, Mersing, Kulai'], ['JHR03', 'Kluang, Pontian'], ['JHR04', 'Batu Pahat, Muar, Segamat, Tangkak']]],
    ['Kedah', [['KDH01', 'Kota Setar, Kubang Pasu, Pokok Sena'], ['KDH02', 'Kuala Muda, Yan, Pendang'], ['KDH03', 'Padang Terap, Sik'], ['KDH04', 'Baling'], ['KDH05', 'Bandar Baharu, Kulim'], ['KDH06', 'Langkawi'], ['KDH07', 'Puncak Gunung Jerai']]],
    ['Kelantan', [['KTN01', 'Kota Bharu, Bachok, Pasir Mas, Pasir Puteh, Tumpat, Tanah Merah, Machang, Kuala Krai'], ['KTN02', 'Gua Musang, Jeli, Lojing']]],
    ['Melaka', [['MLK01', 'Seluruh Negeri Melaka']]],
    ['Negeri Sembilan', [['NGS01', 'Tampin, Jempol'], ['NGS02', 'Jelebu, Kuala Pilah, Rembau'], ['NGS03', 'Port Dickson, Seremban']]],
    ['Pahang', [['PHG01', 'Pulau Tioman'], ['PHG02', 'Kuantan, Pekan, Muadzam Shah'], ['PHG03', 'Jerantut, Temerloh, Maran, Bera, Chenor, Jengka'], ['PHG04', 'Bentong, Lipis, Raub'], ['PHG05', 'Genting Sempah, Janda Baik, Bukit Tinggi'], ['PHG06', 'Cameron Highlands, Genting Highlands, Bukit Fraser']]],
    ['Perlis', [['PLS01', 'Kangar, Padang Besar, Arau']]],
    ['Pulau Pinang', [['PNG01', 'Seluruh Negeri Pulau Pinang']]],
    ['Perak', [['PRK01', 'Tapah, Slim River, Tanjung Malim'], ['PRK02', 'Ipoh, Kuala Kangsar, Sg. Siput, Batu Gajah, Kampar'], ['PRK03', 'Lenggong, Pengkalan Hulu, Grik'], ['PRK04', 'Temengor, Belum'], ['PRK05', 'Teluk Intan, Bagan Datuk, Seri Iskandar, Lumut, Sitiawan, Pangkor'], ['PRK06', 'Taiping, Selama, Bagan Serai, Parit Buntar'], ['PRK07', 'Bukit Larut']]],
    ['Sabah', [['SBH01', 'Sandakan (Timur)'], ['SBH02', 'Beluran, Telupid, Sandakan (Barat)'], ['SBH03', 'Lahad Datu, Kunak, Semporna'], ['SBH04', 'Tawau, Kalabakan'], ['SBH05', 'Kudat, Kota Marudu, Pitas, Pulau Banggi'], ['SBH06', 'Gunung Kinabalu'], ['SBH07', 'Kota Kinabalu, Ranau, Kota Belud, Tuaran, Penampang, Papar, Putatan'], ['SBH08', 'Keningau, Tambunan, Nabawan, Pensiangan'], ['SBH09', 'Beaufort, Kuala Penyu, Sipitang, Tenom, Membakut']]],
    ['Sarawak', [['SWK01', 'Limbang, Lawas, Sundar, Trusan'], ['SWK02', 'Miri, Niah, Bekenu, Marudi'], ['SWK03', 'Bintulu, Tatau, Belaga, Sebauh'], ['SWK04', 'Sibu, Mukah, Dalat, Kanowit, Kapit'], ['SWK05', 'Sarikei, Matu, Julau, Daro, Bintangor'], ['SWK06', 'Sri Aman, Betong, Saratok, Lubok Antu'], ['SWK07', 'Serian, Simunjan, Samarahan, Sebuyau'], ['SWK08', 'Kuching, Bau, Lundu, Sematan'], ['SWK09', 'Zon Khas (Kampung Patarikan)']]],
    ['Selangor', [['SGR01', 'Gombak, Petaling, Sepang, Hulu Langat, Hulu Selangor, Shah Alam'], ['SGR02', 'Kuala Selangor, Sabak Bernam'], ['SGR03', 'Klang, Kuala Langat']]],
    ['Terengganu', [['TRG01', 'Kuala Terengganu, Marang, Kuala Nerus'], ['TRG02', 'Besut, Setiu'], ['TRG03', 'Hulu Terengganu'], ['TRG04', 'Dungun, Kemaman']]],
    ['Wilayah Persekutuan', [['WLY01', 'Kuala Lumpur, Putrajaya'], ['WLY02', 'Labuan']]]];
  var NM = [['imsak', 'Imsak'], ['subuh', 'Subuh'], ['syuruk', 'Syuruk'], ['zohor', 'Zohor'], ['asar', 'Asar'], ['maghrib', 'Maghrib'], ['isyak', 'Isyak']];
  /* 📍 Kesan zon automatik: bandar utama setiap zon JAKIM → zon paling hampir. Zon khas puncak gunung (KDH07, PRK07, SBH06, SWK09) tidak dipilih automatik. */
  var PT = 'JHR01:2.45,104.52|JHR02:1.493,103.741;1.738,103.9;2.431,103.84;1.663,103.601|JHR03:2.025,103.333;1.487,103.39|JHR04:1.855,102.933;2.044,102.569;2.515,102.816;2.267,102.545|KDH01:6.125,100.368;6.268,100.422;6.17,100.52|KDH02:5.647,100.488;5.8,100.38;5.99,100.47|KDH03:6.25,100.61;5.81,100.73|KDH04:5.677,100.917|KDH05:5.365,100.562;5.21,100.49|KDH06:6.326,99.843|KTN01:6.125,102.238;6.05,102.14;5.76,102.22;5.53,102.2;5.8,102.15;5.83,102.4;6.05,102.4;6.2,102.17;6.03,102.29|KTN02:4.88,101.97;5.7,101.84;4.6,101.47|MLK01:2.19,102.25;2.38,102.21;2.31,102.43|NGS01:2.47,102.23;2.81,102.4|NGS02:2.94,102.07;2.74,102.25;2.59,102.09|NGS03:2.726,101.942;2.52,101.8;2.82,101.8|PHG01:2.79,104.16|PHG02:3.808,103.326;3.49,103.39;3.05,103.08|PHG03:3.45,102.42;3.94,102.36;3.59,102.77;3.25,102.45;3.73,102.55|PHG04:3.52,101.91;3.79,101.86;4.18,102.05|PHG05:3.33,101.86;3.35,101.83|PHG06:4.47,101.38;3.42,101.79;3.71,101.74|PLS01:6.441,100.199;6.43,100.27;6.66,100.32|PNG01:5.414,100.329;5.4,100.37;5.36,100.46;5.17,100.48|PRK01:4.2,101.26;3.83,101.4;3.68,101.52|PRK02:4.598,101.09;4.77,100.94;4.47,101.04;4.31,101.15;4.82,101.07|PRK03:5.43,101.13;5.1,100.97;5.7,100.99|PRK04:5.55,101.35|PRK05:4.03,101.02;4.23,100.63;4.22,100.7;4.36,100.98;3.99,100.78;4.47,100.91|PRK06:4.85,100.74;5.13,100.49;5.01,100.54;5.22,100.69|SBH01:5.839,118.117|SBH02:5.89,117.56;5.63,117.13|SBH03:5.03,118.33;4.48,118.61;4.69,118.25|SBH04:4.24,117.89;4.42,117.48|SBH05:6.88,116.84;6.49,116.75;6.71,117.03|SBH07:5.98,116.074;5.95,116.66;6.35,116.43;6.18,116.23;5.73,115.93|SBH08:5.34,116.16;5.67,116.36;5.04,116.44|SBH09:5.35,115.75;5.08,115.55;5.12,115.95;5.57,115.6|SWK01:4.75,115.01;4.85,115.41|SWK02:4.4,113.991;4.18,114.32;3.81,113.77|SWK03:3.17,113.04;2.88,112.85;2.7,113.78|SWK04:2.288,111.83;2.9,112.09;2.01,112.93;2.1,112.15|SWK05:2.13,111.52;2.16,111.63;2.02,111.92;2.53,111.43|SWK06:1.24,111.46;1.41,111.53;1.74,111.34;1.04,111.83|SWK07:1.17,110.57;1.46,110.49;1.38,110.75|SWK08:1.554,110.359;1.42,110.15;1.67,109.85|SGR01:3.073,101.518;3.107,101.607;3.25,101.65;2.99,101.79;2.69,101.74;3.56,101.66;3.32,101.58|SGR02:3.34,101.25;3.68,100.99;3.42,101.17|SGR03:3.045,101.446;2.81,101.5;3.0,101.39|TRG01:5.33,103.137;5.21,103.21|TRG02:5.74,102.49;5.52,102.74|TRG03:5.07,103.01|TRG04:4.76,103.42;4.23,103.42|WLY01:3.139,101.687;2.926,101.696|WLY02:5.28,115.24';
  function zonDari(lat, lng) { var best = null, bd = 1e9; PT.split('|').forEach(function (z) { var p = z.split(':'); p[1].split(';').forEach(function (c) { var q = c.split(','), dy = lat - q[0], dx = (lng - q[1]) * Math.cos(lat * Math.PI / 180), dd = dx * dx + dy * dy; if (dd < bd) { bd = dd; best = p[0]; } }); }); return Math.sqrt(bd) * 111 < 150 ? best : null; }
  function kesan(cb, senyap) {
    if (!navigator.geolocation) return cb(null);
    if (senyap) { if (!navigator.permissions) return cb(null); navigator.permissions.query({ name: 'geolocation' }).then(function (q) { if (q.state === 'granted') kesan(cb); else cb(null); }, function () { cb(null); }); return; }
    navigator.geolocation.getCurrentPosition(function (p) { cb(zonDari(p.coords.latitude, p.coords.longitude)); }, function () { cb(null); }, { timeout: 8000, maximumAge: 18e5, enableHighAccuracy: false });
  }
  /* Di luar app Pelanggan: izin lokasi diminta automatik paling banyak sekali sehari (jika pengguna menutup soalan itu, tidak didesak). */
  function sudahMinta() { try { var k = 'mrk_solat_izin', t = +localStorage.getItem(k) || 0; if (Date.now() - t < 864e5) return true; localStorage.setItem(k, Date.now()); } catch (e) {} return false; }
  /* Cip ditekan tanpa zon: kesan automatik dahulu; senarai zon hanya jika lokasi tidak dapat dibaca. */
  function autoPilih(cb) { var c = d.querySelector('#slChip small'); if (c) c.textContent = 'Mengesan…'; kesan(function (z) { if (z) { simpan(z, false); cb(z); } else { if (c) c.textContent = 'Pilih kawasan'; pilihZon(cb); } }); }
  var manual = function () { try { return localStorage.getItem('mrk_zon_m') === '1'; } catch (e) { return false; } };
  var simpan = function (z, m) { try { localStorage.setItem('mrk_zon', z); if (m) localStorage.setItem('mrk_zon_m', '1'); else localStorage.removeItem('mrk_zon_m'); } catch (e) {} };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var V = function () { return g.MYRIDERKU_V81; };
  var zon = function () { try { return localStorage.getItem('mrk_zon') || ''; } catch (e) { return ''; } };
  var zLabel = function (z) { for (var i = 0; i < Z.length; i++) for (var j = 0; j < Z[i][1].length; j++) if (Z[i][1][j][0] === z) return Z[i][1][j][1]; return z; };
  var myt = function () { var n = new Date(Date.now() + 8 * 36e5); return n.getUTCHours() * 60 + n.getUTCMinutes() + n.getUTCSeconds() / 60; };
  var mins = function (hm) { var p = String(hm || '').split(':'); return +p[0] * 60 + +p[1]; };
  var h12 = function (hm) { var p = String(hm).split(':'), h = +p[0]; return ((h % 12) || 12) + ':' + p[1] + (h < 12 ? ' pg' : h < 19 ? ' ptg' : ' mlm'); };
  var CSS = '.sl-c{margin:12px 16px 0;border-radius:18px;background:linear-gradient(135deg,#0F3D3E,#1F6F6A);color:#fff;padding:14px 14px 12px;font-family:system-ui,Inter,sans-serif;box-shadow:0 8px 22px rgba(15,61,62,.25)}'
    + '.sl-h{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}.sl-h small{display:block;opacity:.8;font-size:12px;font-weight:600}.sl-n{font:900 20px/1.15 system-ui}.sl-n em{font-style:normal;color:#FDE68A}'
    + '.sl-z{border:1px solid rgba(255,255,255,.5);background:rgba(255,255,255,.12);color:#fff;border-radius:99px;padding:5px 10px;font:700 12px system-ui;cursor:pointer;white-space:nowrap}'
    + '.sl-r{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin:10px 0 6px;text-align:center}.sl-r div{background:rgba(255,255,255,.1);border-radius:10px;padding:6px 0;font:700 11px system-ui}.sl-r b{display:block;font:800 13px system-ui;margin-top:2px}.sl-r .on{background:#FDE68A;color:#0F3D3E}'
    + '.sl-a{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.sl-a button,.sl-a a{flex:1 1 auto;border:0;border-radius:12px;padding:9px 10px;font:800 13px system-ui;cursor:pointer;text-decoration:none;text-align:center;background:#fff;color:#0F3D3E}.sl-a .gh{background:rgba(255,255,255,.14);color:#fff}'
    + '.sl-t{margin-top:8px;font:600 12.5px system-ui;background:rgba(0,0,0,.18);border-radius:10px;padding:7px 9px;display:flex;justify-content:space-between;gap:8px;align-items:center;color:#fff;text-decoration:none}.sl-t i{font-style:normal;font-size:10.5px;border:1px solid rgba(255,255,255,.6);border-radius:6px;padding:1px 5px;margin-right:6px}'
    + '.sl-s{font:600 10.5px system-ui;opacity:.7;margin-top:6px}'
    + '.sl-bg{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9998;display:flex;align-items:flex-end}.sl-sh{background:#fff;color:#14213d;width:100%;max-height:86vh;overflow:auto;border-radius:20px 20px 0 0;padding:16px 16px 28px;font-family:system-ui,Inter,sans-serif}'
    + '.sl-sh h3{margin:0 0 8px;font:900 18px system-ui}.sl-sh .st{font:800 13px system-ui;color:#667085;margin:12px 0 4px}.sl-sh .zo{display:block;width:100%;text-align:left;border:1px solid #E7EAF0;background:#fff;border-radius:12px;padding:9px 11px;margin:5px 0;font:600 13.5px system-ui;color:#14213d;cursor:pointer}.sl-sh .zo b{color:#1F6F6A;margin-right:6px}'
    + '.sl-m{border:1px solid #E7EAF0;border-radius:14px;padding:11px 12px;margin:8px 0}.sl-m b{font-size:15px}.sl-m .mt{font:600 12.5px system-ui;color:#667085;margin:3px 0 8px}.sl-m .bt{display:flex;gap:8px}.sl-m .bt a,.sl-m .bt button{flex:1;border:0;border-radius:11px;padding:9px;font:800 13px system-ui;text-align:center;text-decoration:none;cursor:pointer}.sl-m .p{background:#1F6F6A;color:#fff}.sl-m .k{background:#EEF4F3;color:#0F3D3E}'
    + '.sl-chip{position:absolute;right:10px;bottom:16px;z-index:2;max-width:42%;text-align:left;border:1px solid rgba(255,255,255,.32);background:rgba(15,61,62,.92);color:#fff;border-radius:14px;padding:7px 9px;min-height:44px;font:800 13px/1.25 system-ui,Inter,sans-serif;cursor:pointer;white-space:nowrap}.sl-chip small{display:block;font-size:11.5px;font-weight:600;color:#D5EBE8;margin-top:1px}.sl-chip.dkt{background:#FDE68A;border-color:#FDE68A;color:#0F3D3E}.sl-chip.dkt small{color:#0F3D3E}.sl-chip:active{transform:scale(.97)}'
    + '.sl-chip.sl-rv,.sl-chip.sl-kd,.sl-chip.sl-ap{max-width:none;display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:6px 11px;border-radius:12px;font-size:12.5px}.sl-rv small,.sl-kd small,.sl-ap small{margin:0!important;font-size:12px!important}.sl-chip.sl-rv{top:12px;bottom:auto;right:12px}'
    + 'html body header.hd>.sl-chip.sl-kd{position:static;order:1;flex:0 0 auto}#slBar{display:flex;justify-content:flex-end;padding:10px 14px 0}.sl-chip.sl-ap{position:static}.sl-chip.kc{min-width:44px;justify-content:center;padding:7px}'
    + '.sl-j{margin:12px 2px 0;font:600 14.5px/1.55 system-ui,Inter,sans-serif;color:#344054}.sl-kk{display:block;width:100%;border:0;background:none;color:#667085;font:600 13px system-ui;padding:12px 6px 2px;min-height:44px;cursor:pointer}'
    + '.sl-kd small{display:none}@media(max-width:345px){.sl-rv small{display:none!important}.wrap>header h1 img{height:26px!important}}'
    + '.sl-sh .sl-c .sl-h small{color:#D5EBE8!important;opacity:1}.sl-sh .sl-c{margin:0;box-shadow:none}.sl-tj .sl-t{margin:12px 16px 0;background:#0F3D3E;padding:11px 13px;border-radius:14px}'
    + '.sl-hp{background:#F3FAF9;border-radius:14px;padding:12px;font:600 14px/1.55 system-ui;color:#14213d}.sl-hp p{margin:0 0 6px}';
  function css() { if (d.getElementById('slCss')) return; var s = d.createElement('style'); s.id = 'slCss'; s.textContent = CSS; d.head.appendChild(s); }
  function sheet(html) {
    css(); var bg = d.createElement('div'); bg.className = 'sl-bg'; bg.innerHTML = '<div class="sl-sh" role="dialog" aria-modal="true">' + html + '</div>'; d.body.appendChild(bg);
    var closed = false, close = function () { if (closed) return; closed = true; removeEventListener('popstate', pop); bg.remove(); }, pop = function () { close(); };
    try { history.pushState({ sl: 1 }, ''); addEventListener('popstate', pop); } catch (e) {}
    bg.addEventListener('click', function (e) { if (e.target === bg || e.target.closest('[data-x]')) { if (history.state && history.state.sl) history.back(); else close(); } });
    return { el: bg.firstChild, close: function () { if (history.state && history.state.sl) history.back(); else close(); } };
  }
  function share(kind, ctx, url) {
    var go = function () {
      if (g.MRPro && MRPro.share) return MRPro.share({ title: kind === 'masjid' ? '🤲 Kongsi Sumbang Juadah' : kind === 'sumbang' ? '🤲 Kongsi Sumbang Hidangan' : '🕌 Kongsi Waktu Solat', kind: kind, ctx: ctx, url: url });
      var t = g.MRKCopy ? MRKCopy.make(kind, ctx).text : 'MYRIDERKU';
      if (navigator.share) navigator.share({ title: 'MYRIDERKU', text: t, url: url }).catch(function () {}); else location.href = 'https://wa.me/?text='+encodeURIComponent(window.MRKRef?MRKRef.t(t + ' ' + url):(t + ' ' + url));
    };
    if (g.MRPro && g.MRKCopy) return go();
    var need = [!g.MRKCopy && 'mrk-copy.js?v=10', !g.MRPro && 'myriderku-pro.js?v=46'].filter(Boolean), n = need.length;
    need.forEach(function (src) { var sc = d.createElement('script'); sc.src = src; sc.onload = sc.onerror = function () { if (--n <= 0) go(); }; d.head.appendChild(sc); });
  }
  var FF = null;
  function flags() {
    if (FF) return FF;
    try { var c = JSON.parse(sessionStorage.getItem('mrk_ff') || 'null'); if (c && c.flags && Date.now() - (c.t || 0) < 3e5) return (FF = Promise.resolve(c.flags)); } catch (e) {}
    return (FF = (V() && V().featureFlags ? V().featureFlags().then(function (r) { return (r && r.data && r.data.flags) || {}; }) : Promise.resolve({})).catch(function () { FF = null; return {}; }));
  }

  /* ---------- Pilih zon ---------- */
  function pilihZon(cb) {
    var h = '<h3>🕌 Zon waktu solat</h3><button type="button" class="zo" data-auto style="text-align:center;background:#1F6F6A;color:#fff;border:0;font-weight:800">📍 Kesan automatik ikut lokasi saya</button><div class="mut" style="font:600 13px system-ui;color:#667085;margin-top:6px">Atau pilih sendiri zon rasmi JAKIM:</div>';
    Z.forEach(function (n) { h += '<div class="st">' + esc(n[0]) + '</div>' + n[1].map(function (z) { return '<button type="button" class="zo" data-z="' + z[0] + '"><b>' + z[0] + '</b>' + esc(z[1]) + '</button>'; }).join(''); });
    var s = sheet(h + '<button type="button" data-x class="zo" style="text-align:center;margin-top:12px">Tutup</button>');
    s.el.addEventListener('click', function (e) {
      if (e.target.closest('[data-auto]')) { var a = e.target.closest('[data-auto]'); a.textContent = 'Mengesan lokasi…'; kesan(function (z) { if (!z) { a.textContent = '⚠️ Lokasi tidak dapat dikesan — benarkan akses lokasi atau pilih di bawah'; return; } simpan(z, false); s.close(); setTimeout(function () { cb && cb(z); }, 350); }); return; }
      var b = e.target.closest('[data-z]'); if (!b) return; simpan(b.dataset.z, true); s.close(); setTimeout(function () { cb && cb(b.dataset.z); }, 350); });
  }

  /* ---------- Cip di header ---------- */
  function tapak() {
    if (LP !== 'admin-pro') return d.querySelector('.wrap > header') || d.querySelector('header.hd');
    var b = d.getElementById('slBar'), v = d.getElementById('view'); if (!b && v) { b = d.createElement('div'); b.id = 'slBar'; v.parentNode.insertBefore(b, v); } return b;
  }
  function cip(a, b, dkt, buka) {
    var h = tapak(), c = d.getElementById('slChip'), kc = kecil(); if (!h) return false;
    if (!c) { c = d.createElement('button'); c.type = 'button'; c.id = 'slChip'; c.setAttribute('aria-haspopup', 'dialog'); if (getComputedStyle(h).position === 'static') h.style.position = 'relative'; h.appendChild(c); }
    if (c.parentNode !== h) h.appendChild(c);
    var t = kc ? '<span>🕌</span>' : '<span>🕌 ' + esc(a) + '</span><small>' + esc(PLG ? b : b.replace(' minit lagi', 'm lagi')) + '</small>'; if (c.__t !== t) { c.__t = t; c.innerHTML = t; }
    c.className = 'sl-chip' + (PLG ? '' : ' sl-' + (LP === 'customer-shop' ? 'kd' : LP === 'admin-pro' ? 'ap' : 'rv')) + (kc ? ' kc' : '') + (dkt && !kc ? ' dkt' : ''); c.setAttribute('aria-label', 'Waktu solat: ' + a + ', ' + b + '. Tekan untuk semua waktu.'); c.onclick = buka; return true;
  }
  var BK = null;   // kad penuh yang sedang terbuka
  /* ---------- Kad Waktu Solat ---------- */
  function card(el) {
    if (!el || !V() || !V().solat) return;
    css();
    var z = zon();
    if (!z || (!manual() && !el.__sk)) {
      return flags().then(function (f) { if (!f.waktuSolat) return; el.__sk = 1;
        kesan(function (az) { if (az) { if (az !== z) simpan(az, false); card(el); } else if (z) card(el); else tanya(el); }, !PLG && sudahMinta()); });
    }
    if (!z) { tanya(el); return; }
    return papar(el, z);
  }
  function tanya(el) {
    {
      flags().then(function (f) { if (!f.waktuSolat) return;
        if (cip('Waktu Solat', 'Pilih kawasan', false, function () { autoPilih(function (z) { papar(el, z); }); })) { el.innerHTML = ''; return; }
        el.innerHTML = '<div class="sl-c"><div class="sl-h"><div><small>🕌 Waktu Solat · e-Solat JAKIM</small><div class="sl-n">Lokasi tidak dapat dikesan</div><small>Benarkan akses lokasi untuk waktu solat automatik, atau pilih zon.</small></div></div><div class="sl-a"><button type="button" data-zz>📍 Pilih zon</button></div></div>';
        el.querySelector('[data-zz]').onclick = function () { pilihZon(function () { card(el); }); };
      }).catch(function () {});
    }
  }
  function papar(el, z) {
    V().solat('hari', { zone: z }).then(function (r) {
      var x = r.data || {}; if (!x.enabled) { el.innerHTML = ''; var c0 = d.getElementById('slChip'); if (c0) c0.remove(); return; }
      if (!x.ok && cip('Waktu Solat', 'Cuba semula', false, function () { card(el); })) { el.innerHTML = ''; return; }
      if (!x.ok) { el.innerHTML = '<div class="sl-c"><div class="sl-h"><div><small>🕌 Waktu Solat · ' + esc(z) + '</small><div class="sl-n" style="font-size:15px">' + esc(x.msg || 'Tidak dapat dimuatkan.') + '</div></div><button type="button" class="sl-z" data-zz>Tukar zon</button></div></div>'; el.querySelector('[data-zz]').onclick = function () { pilihZon(function () { card(el); }); }; return; }
      var w = x.hari, tick, draw = function () {
        var now = myt(), nx = null, list = NM.filter(function (p) { return p[0] !== 'imsak'; });
        for (var i = 0; i < list.length; i++) if (list[i][0] !== 'syuruk' && mins(w[list[i][0]]) > now) { nx = list[i]; break; }
        var nxT = nx ? w[nx[0]] : (x.esok && x.esok.subuh), nxN = nx ? nx[1] : 'Subuh (esok)', left = nx ? mins(nxT) - now : (24 * 60 - now) + mins(nxT || '00:00');
        var hh = Math.floor(left / 60), mm = Math.floor(left % 60);
        var fri = new Date(Date.now() + 8 * 36e5).getUTCDay() === 5;
        var ada = cip(nxN.replace(' (esok)', '') + ' ' + h12(nxT || '').replace(/ .*/, ''), hh ? hh + 'j ' + mm + 'm lagi' : mm + ' minit lagi', left <= 15, function () {
          var jg = JAGA[LP.split('-')[0]]; JG = jg ? (g.MRKLembut && g.MRKLembut.pick ? g.MRKLembut.pick('solat', jg) : jg[Math.floor(Math.random() * jg.length)]) : '';
          var s = sheet('<div data-kad></div>' + (JG ? '<p class="sl-j">' + esc(JG) + '</p>' : '') + '<button type="button" data-x class="zo" style="text-align:center;margin-top:12px">Tutup</button><button type="button" class="sl-kk">' + (kecil() ? 'Paparkan semula masa di atas skrin' : 'Kecilkan jadi ikon sahaja') + '</button>');
          s.el.querySelector('.sl-kk').onclick = function () { try { if (kecil()) localStorage.removeItem('mrk_solat_kecil'); else localStorage.setItem('mrk_solat_kecil', '1'); } catch (e) {} s.close(); draw(); };
          BK = s.el.querySelector('[data-kad]'); BK.__tutup = s.close; draw();
        });
        var bx = ada ? (BK && d.body.contains(BK) ? BK : null) : el;
        if (ada && el.querySelector('.sl-c')) el.innerHTML = '';
        if (TJ) tj(el, ada);
        if (!bx) return;
        bx.innerHTML = '<div class="sl-c"><div class="sl-h"><div><small>🕌 ' + esc(zLabel(z).split(', ').slice(0, 2).join(', ')) + (w.hijri ? ' · ' + esc(w.hijri) + ' H' : '') + (manual() ? '' : ' · 📍 auto') + '</small><div class="sl-n">' + esc(nxN) + ' <em>' + esc(h12(nxT || '')) + '</em></div><small>dalam ' + (hh ? hh + ' jam ' : '') + mm + ' minit</small></div><button type="button" class="sl-z" data-zz>' + esc(z) + ' ▾</button></div>'
          + '<div class="sl-r">' + list.map(function (p) { return '<div class="' + (nx && nx[0] === p[0] ? 'on' : '') + '">' + p[1] + '<b>' + esc(w[p[0]]) + '</b></div>'; }).join('') + '</div>'
          + '<div class="sl-s">Imsak ' + esc(w.imsak || '-') + ' · Sumber: ' + esc(x.sumber) + '</div>'
          + '<div class="sl-a">' + (PLG ? '<a href="customer-shop.html">' + (nx && (nx[0] === 'maghrib' || nx[0] === 'asar') ? '🍽️ Pesan sebelum Maghrib' : '🍽️ Pesan dari kedai') + '</a>' : '')
          + '<button type="button" class="gh" data-mj hidden>' + (fri ? '🤲 Moreh Jumaat' : '🤲 Sumbang ke Masjid') + '</button><button type="button" class="gh" data-sh>📣 Kongsi</button></div><div data-tj></div></div>';
        bx.querySelector('[data-zz]').onclick = function () {
          var pilih = function () { pilihZon(function () { clearInterval(tick); card(el); }); };
          if (bx.__tutup) { bx.__tutup(); setTimeout(pilih, 350); } else pilih();
        };
        bx.querySelector('[data-sh]').onclick = function () { share('solat', { masa: h12(w.maghrib) }, location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + '/customer.html'); };
        flags().then(function (f) { var b = bx.querySelector('[data-mj]'); if (b && f.sumbangMasjid && f.sumbangHidangan) { b.hidden = false; b.onclick = function () { if (!bx.__tutup) return masjid(); bx.__tutup(); setTimeout(masjid, 350); }; } });
        if (TJ && !ada) tj(el);
      };
      draw(); tick = setInterval(function () { if (!d.body.contains(el)) return clearInterval(tick); draw(); }, 30000);
      /* satu slot tajaan daripada Iklan Kedai berbayar */
      if (PLG && V().kedaiPro && TJ === null) V().kedaiPro('tajaan', {}).then(function (q) { var L = ((q && q.data) || {}).list || []; TJ = L[0] || false; if (TJ) tj(el, !!d.getElementById('slChip')); }).catch(function () { TJ = false; });
    }).catch(function () {});
  }
  var TJ = null;
  function tj(el, cipAda) {
    if (cipAda && TJ && !el.querySelector('.sl-tj')) el.innerHTML = '<div class="sl-tj" data-tj></div>';
    var b = el.querySelector('[data-tj]'); if (!b || !TJ) return; b.innerHTML = '<a class="sl-t" href="customer-shop.html?kedai=' + encodeURIComponent(TJ.k) + '"><span><i>Ditaja</i>' + esc(TJ.n) + (TJ.cat ? ' · ' + esc(TJ.cat) : '') + '</span><span>›</span></a>'; }

  /* ---------- 🤲 Sumbang Hidangan (terbuka kepada SEMUA penaja) + 🕌 Masjid ---------- */
  var JN = [['semua', 'Semua', /./], ['masjid', '🕌 Masjid & surau', /surau|masjid/i], ['yatim', '👧 Anak yatim', /yatim/i], ['tahfiz', '📖 Tahfiz', /tahfiz/i], ['asnaf', '🤝 Asnaf', /asnaf/i], ['tua', '👵 Orang tua', /orang tua/i]];
  function sumbang(opt) {
    opt = opt || {}; var J = opt.masjid ? 'masjid' : 'semua', L = [];
    var hp = opt.masjid
      ? '<p><b>Nak bersedekah juadah untuk jemaah?</b></p><p>Ramai berniat menyumbang moreh atau juadah berbuka, tetapi tak tahu masjid mana yang perlukan dan tak sempat masak sendiri.</p><p>Akhirnya niat baik tertangguh minggu demi minggu. Kita semua pernah begitu. 🤲</p><p>Di MYRIDERKU, pilih surau/masjid yang <b>disahkan Pasukan MYRIDERKU</b>, pilih juadah dari kedai tempatan dan bayar online. Rider menghantar dan <b>gambar bukti</b> diberikan kepada anda.</p><p><b>👇 Pilih penerima di bawah.</b></p>'
      : '<p><b>Sehidang makanan boleh jadi senyuman seseorang hari ini. 🤲</b></p><p>Ramai mahu bersedekah makanan, tetapi tak pasti siapa yang benar-benar memerlukan — dan risau sumbangan tidak sampai.</p><p>Akhirnya niat ditangguh, sedangkan ada anak yatim, pelajar tahfiz dan keluarga asnaf yang menunggu. Kita semua pernah rasa begini.</p><p>Di MYRIDERKU, <b>sesiapa sahaja boleh menaja</b>: pilih penerima yang <b>disahkan Pasukan MYRIDERKU</b>, pilih hidangan dari kedai tempatan, bayar online. Rider menghantar dan <b>gambar bukti</b> diberikan kepada anda. Kedai dapat rezeki, rider dapat upah.</p><p><b>👇 Pilih penerima & taja sekarang.</b></p>';
    var s = sheet('<h3>' + (opt.masjid ? '🕌🤲 Sumbang Juadah ke Masjid' : '🤲 Sumbang Hidangan') + '</h3><div class="sl-hp">' + hp + '</div>'
      + '<div data-f style="display:flex;gap:6px;overflow-x:auto;margin:10px 0 2px;padding-bottom:4px"></div>'
      + '<div data-l><div style="padding:14px 0;color:#667085;font:600 13px system-ui">Memuatkan senarai…</div></div>'
      + '<button type="button" class="zo" data-sa style="text-align:center;background:#EEF4F3;border:0;font-weight:800;margin-top:10px">📣 Ajak kawan menaja</button><button type="button" data-x class="zo" style="text-align:center;margin-top:8px">Tutup</button>');
    var draw = function () {
      var f = s.el.querySelector('[data-f]'), box = s.el.querySelector('[data-l]'); if (!box) return;
      var ada = JN.filter(function (j) { return j[0] === 'semua' || L.some(function (p) { return j[2].test(p.jenis || ''); }); });
      f.innerHTML = ada.length > 2 ? ada.map(function (j) { return '<button type="button" data-j="' + j[0] + '" style="flex:0 0 auto;border:1px solid ' + (J === j[0] ? '#1F6F6A' : '#E7EAF0') + ';background:' + (J === j[0] ? '#1F6F6A' : '#fff') + ';color:' + (J === j[0] ? '#fff' : '#14213d') + ';border-radius:99px;padding:6px 11px;font:700 12.5px system-ui;cursor:pointer">' + j[1] + '</button>'; }).join('') : '';
      var re = (JN.filter(function (j) { return j[0] === J; })[0] || JN[0])[2], V2 = L.filter(function (p) { return re.test(p.jenis || ''); });
      box.innerHTML = V2.length ? V2.map(function (p) {
        return '<div class="sl-m"><b>' + (/surau|masjid/i.test(p.jenis) ? '🕌 ' : '🤲 ') + esc(p.nama) + '</b><div class="mt">' + esc(p.jenis || '') + ' · ' + esc(p.alamat || '') + (p.km != null ? ' · ' + p.km + ' km' : '') + '<br>Boleh terima lagi hari ini: <b>' + (+p.baki || 0) + '</b> hidangan</div>'
          + '<div class="bt">' + (p.baki > 0 ? '<a class="p" href="customer-shop.html?sumbang=1&sbp=' + encodeURIComponent(p.id) + '">🤲 Taja hidangan</a>' : '<button type="button" class="p" disabled style="opacity:.5">Penuh hari ini</button>') + '<button type="button" class="k" data-k="' + esc(p.id) + '" data-n="' + esc(p.nama) + '" data-m="' + (/surau|masjid/i.test(p.jenis) ? 1 : 0) + '">📣 Kongsi</button></div></div>';
      }).join('') : '<div class="sl-hp" style="background:#FFF8E6">Belum ada penerima berdaftar berdekatan' + (J === 'masjid' ? ' (surau/masjid)' : '') + '. Wakil rumah anak yatim, tahfiz, surau/masjid atau persatuan boleh hubungi Pasukan MYRIDERKU melalui WhatsApp rasmi <b>011-3990 0099</b> untuk didaftarkan & disahkan.</div>';
    };
    var load = function (c) {
      V().sumbang('senarai', c || {}).then(function (r) { L = ((r && r.data) || {}).list || []; draw(); })
        .catch(function (e) { var box = s.el.querySelector('[data-l]'); if (box) box.textContent = (e && e.message) || 'Tidak dapat dimuatkan.'; });
    };
    s.el.addEventListener('click', function (e) {
      var j = e.target.closest('[data-j]'); if (j) { J = j.dataset.j; draw(); return; }
      var k = e.target.closest('[data-k]'); if (k) return share(k.dataset.m === '1' ? 'masjid' : 'sumbang', { nama: k.dataset.n }, location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + '/customer-shop.html?sumbang=1&sbp=' + encodeURIComponent(k.dataset.k));
      if (e.target.closest('[data-sa]')) share(opt.masjid ? 'masjid' : 'sumbang', { nama: opt.masjid ? 'masjid berdekatan' : '' }, location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + '/customer.html?' + (opt.masjid ? 'masjid=1' : 'sumbang=1'));
    });
    if (navigator.geolocation) navigator.geolocation.getCurrentPosition(function (p) { load({ lat: p.coords.latitude, lng: p.coords.longitude }); }, function () { load({}); }, { timeout: 6000, maximumAge: 6e5 }); else load({});
  }
  function masjid() { sumbang({ masjid: true }); }

  /* App lain: pasang sendiri. Kerja utama dimuatkan dahulu. */
  if (!PLG && LP) addEventListener('load', function () {
    var el = d.createElement('div'); el.hidden = true; d.body.appendChild(el);
    (function go(n) { if (!V() || !V().solat || !g.firebase || !(g.firebase.apps || []).length) { if (n < 40) setTimeout(function () { go(n + 1); }, 500); return; } card(el); })(0);
  });
  g.MRKSolat = { card: card, masjid: masjid, sumbang: sumbang, pilihZon: pilihZon, ZON: Z };
})(window);
