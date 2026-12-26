/* MYRIDERKU — 🕌 Waktu Solat (suis waktuSolat) + 🕌🤲 Sumbang Juadah ke Masjid (suis sumbangMasjid + sumbangHidangan).
   Waktu: data rasmi e-Solat JAKIM melalui pelayan (solat.js). Tiada kiraan sendiri. Zon dipilih sekali (localStorage mrk_zon).
   Tajaan: SATU kedai daripada Iklan Kedai berbayar sedia ada (kedaiPro 'tajaan'), dilabel "Ditaja".
   Masjid: senarai penerima Sumbang Hidangan berjenis "Surau / masjid" yang disahkan Admin → aliran pesanan kedai biasa.
   Ayat kongsi: Hook → Problem → Agitate → Relatable → Solution → CTA (MRKCopy 'solat' / 'masjid').
   API: MRKSolat.card(el) · MRKSolat.masjid() */
(function (g) {
  'use strict';
  if (g.MRKSolat) return;
  var d = document;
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
      if (g.MRPro && MRPro.share) return MRPro.share({ title: kind === 'masjid' ? '🤲 Kongsi Sumbang Juadah' : '🕌 Kongsi Waktu Solat', kind: kind, ctx: ctx, url: url });
      var t = g.MRKCopy ? MRKCopy.make(kind, ctx).text : 'MYRIDERKU';
      if (navigator.share) navigator.share({ title: 'MYRIDERKU', text: t, url: url }).catch(function () {}); else location.href = 'https://wa.me/?text=' + encodeURIComponent(t + ' ' + url);
    };
    if (g.MRPro && g.MRKCopy) return go();
    var need = [!g.MRKCopy && 'mrk-copy.js?v=3', !g.MRPro && 'myriderku-pro.js?v=29'].filter(Boolean), n = need.length;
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
    var h = '<h3>🕌 Pilih zon waktu solat</h3><div class="mut" style="font:600 13px system-ui;color:#667085">Zon rasmi JAKIM. Pilihan disimpan dalam telefon ini sahaja.</div>';
    Z.forEach(function (n) { h += '<div class="st">' + esc(n[0]) + '</div>' + n[1].map(function (z) { return '<button type="button" class="zo" data-z="' + z[0] + '"><b>' + z[0] + '</b>' + esc(z[1]) + '</button>'; }).join(''); });
    var s = sheet(h + '<button type="button" data-x class="zo" style="text-align:center;margin-top:12px">Tutup</button>');
    s.el.addEventListener('click', function (e) { var b = e.target.closest('[data-z]'); if (!b) return; try { localStorage.setItem('mrk_zon', b.dataset.z); } catch (_) {} s.close(); setTimeout(function () { cb && cb(b.dataset.z); }, 350); });
  }

  /* ---------- Kad Waktu Solat ---------- */
  function card(el) {
    if (!el || !V() || !V().solat) return;
    css();
    var z = zon();
    if (!z) {
      flags().then(function (f) { if (!f.waktuSolat) return;
        el.innerHTML = '<div class="sl-c"><div class="sl-h"><div><small>🕌 Waktu Solat · e-Solat JAKIM</small><div class="sl-n">Semak waktu solat kawasan anda</div></div></div><div class="sl-a"><button type="button" data-zz>📍 Pilih zon saya</button></div></div>';
        el.querySelector('[data-zz]').onclick = function () { pilihZon(function () { card(el); }); };
      }).catch(function () {});
      return;
    }
    V().solat('hari', { zone: z }).then(function (r) {
      var x = r.data || {}; if (!x.enabled) { el.innerHTML = ''; return; }
      if (!x.ok) { el.innerHTML = '<div class="sl-c"><div class="sl-h"><div><small>🕌 Waktu Solat · ' + esc(z) + '</small><div class="sl-n" style="font-size:15px">' + esc(x.msg || 'Tidak dapat dimuatkan.') + '</div></div><button type="button" class="sl-z" data-zz>Tukar zon</button></div></div>'; el.querySelector('[data-zz]').onclick = function () { pilihZon(function () { card(el); }); }; return; }
      var w = x.hari, tick, draw = function () {
        var now = myt(), nx = null, list = NM.filter(function (p) { return p[0] !== 'imsak'; });
        for (var i = 0; i < list.length; i++) if (list[i][0] !== 'syuruk' && mins(w[list[i][0]]) > now) { nx = list[i]; break; }
        var nxT = nx ? w[nx[0]] : (x.esok && x.esok.subuh), nxN = nx ? nx[1] : 'Subuh (esok)', left = nx ? mins(nxT) - now : (24 * 60 - now) + mins(nxT || '00:00');
        var hh = Math.floor(left / 60), mm = Math.floor(left % 60);
        var fri = new Date(Date.now() + 8 * 36e5).getUTCDay() === 5;
        el.innerHTML = '<div class="sl-c"><div class="sl-h"><div><small>🕌 ' + esc(zLabel(z).split(', ').slice(0, 2).join(', ')) + (w.hijri ? ' · ' + esc(w.hijri) + ' H' : '') + '</small><div class="sl-n">' + esc(nxN) + ' <em>' + esc(h12(nxT || '')) + '</em></div><small>dalam ' + (hh ? hh + ' jam ' : '') + mm + ' minit</small></div><button type="button" class="sl-z" data-zz>' + esc(z) + ' ▾</button></div>'
          + '<div class="sl-r">' + list.map(function (p) { return '<div class="' + (nx && nx[0] === p[0] ? 'on' : '') + '">' + p[1] + '<b>' + esc(w[p[0]]) + '</b></div>'; }).join('') + '</div>'
          + '<div class="sl-s">Imsak ' + esc(w.imsak || '-') + ' · Sumber: ' + esc(x.sumber) + '</div>'
          + '<div class="sl-a"><a href="customer-shop.html">' + (nx && (nx[0] === 'maghrib' || nx[0] === 'asar') ? '🍽️ Pesan sebelum Maghrib' : '🍽️ Pesan dari kedai') + '</a>'
          + '<button type="button" class="gh" data-mj hidden>' + (fri ? '🤲 Moreh Jumaat' : '🤲 Sumbang ke Masjid') + '</button><button type="button" class="gh" data-sh>📣 Kongsi</button></div><div data-tj></div></div>';
        el.querySelector('[data-zz]').onclick = function () { pilihZon(function () { clearInterval(tick); card(el); }); };
        el.querySelector('[data-sh]').onclick = function () { share('solat', { masa: h12(w.maghrib) }, location.origin + '/customer.html'); };
        flags().then(function (f) { var b = el.querySelector('[data-mj]'); if (b && f.sumbangMasjid && f.sumbangHidangan) { b.hidden = false; b.onclick = masjid; } });
        if (TJ) tj(el);
      };
      draw(); tick = setInterval(function () { if (!d.body.contains(el)) return clearInterval(tick); draw(); }, 30000);
      /* satu slot tajaan daripada Iklan Kedai berbayar */
      if (V().kedaiPro && TJ === null) V().kedaiPro('tajaan', {}).then(function (q) { var L = ((q && q.data) || {}).list || []; TJ = L[0] || false; if (TJ) tj(el); }).catch(function () { TJ = false; });
    }).catch(function () {});
  }
  var TJ = null;
  function tj(el) { var b = el.querySelector('[data-tj]'); if (!b || !TJ) return; b.innerHTML = '<a class="sl-t" href="customer-shop.html?kedai=' + encodeURIComponent(TJ.k) + '"><span><i>Ditaja</i>' + esc(TJ.n) + (TJ.cat ? ' · ' + esc(TJ.cat) : '') + '</span><span>›</span></a>'; }

  /* ---------- Sumbang Juadah ke Masjid ---------- */
  function masjid() {
    var s = sheet('<h3>🕌🤲 Sumbang Juadah ke Masjid</h3>'
      + '<div class="sl-hp"><p><b>Nak bersedekah juadah untuk jemaah?</b></p><p>Ramai berniat menyumbang moreh atau juadah berbuka, tetapi tak tahu masjid mana yang perlukan dan tak sempat masak sendiri.</p>'
      + '<p>Akhirnya niat baik tertangguh minggu demi minggu. Kita semua pernah begitu. 🤲</p><p>Di MYRIDERKU, pilih surau/masjid yang <b>disahkan Pasukan MYRIDERKU</b>, pilih juadah dari kedai tempatan dan bayar online. Rider menghantar dan <b>gambar bukti</b> diberikan kepada anda.</p><p><b>👇 Pilih masjid di bawah.</b></p></div>'
      + '<div data-l><div style="padding:14px 0;color:#667085;font:600 13px system-ui">Memuatkan senarai…</div></div><button type="button" data-x class="zo" style="text-align:center;margin-top:12px">Tutup</button>');
    var load = function (c) {
      V().sumbang('senarai', c || {}).then(function (r) {
        var L = (((r && r.data) || {}).list || []).filter(function (p) { return /surau|masjid/i.test(p.jenis || ''); }), box = s.el.querySelector('[data-l]');
        if (!box) return;
        box.innerHTML = L.length ? L.map(function (p) {
          return '<div class="sl-m"><b>🕌 ' + esc(p.nama) + '</b><div class="mt">' + esc(p.alamat || '') + (p.km != null ? ' · ' + p.km + ' km' : '') + '<br>Boleh terima lagi hari ini: <b>' + (+p.baki || 0) + '</b> hidangan</div>'
            + '<div class="bt">' + (p.baki > 0 ? '<a class="p" href="customer-shop.html?sumbang=1&sbp=' + encodeURIComponent(p.id) + '">🤲 Sumbang juadah</a>' : '<button type="button" class="p" disabled style="opacity:.5">Penuh hari ini</button>') + '<button type="button" class="k" data-k="' + esc(p.id) + '" data-n="' + esc(p.nama) + '">📣 Kongsi</button></div></div>';
        }).join('') : '<div class="sl-hp" style="background:#FFF8E6">Belum ada surau/masjid berdaftar berdekatan. AJK masjid boleh hubungi Pasukan MYRIDERKU melalui WhatsApp rasmi <b>011-3990 0099</b> untuk didaftarkan & disahkan.</div>';
      }).catch(function (e) { var box = s.el.querySelector('[data-l]'); if (box) box.textContent = (e && e.message) || 'Tidak dapat dimuatkan.'; });
    };
    s.el.addEventListener('click', function (e) { var k = e.target.closest('[data-k]'); if (k) share('masjid', { nama: k.dataset.n }, location.origin + '/customer-shop.html?sumbang=1&sbp=' + encodeURIComponent(k.dataset.k)); });
    if (navigator.geolocation) navigator.geolocation.getCurrentPosition(function (p) { load({ lat: p.coords.latitude, lng: p.coords.longitude }); }, function () { load({}); }, { timeout: 6000, maximumAge: 6e5 }); else load({});
  }

  g.MRKSolat = { card: card, masjid: masjid, pilihZon: pilihZon, ZON: Z };
})(window);
