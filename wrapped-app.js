/* MYRIDERKU Wrapped — paparan cerita + kad PNG untuk dikongsi. Semua angka dari callable `wrapped` (pesanan selesai sebenar).
   Tiada wang, kadar komisen atau caj platform. Tiada angka rekaan: data kurang → mesej jujur. */
(function () {
  'use strict';
  var Q = new URLSearchParams(location.search), ROLE = ['customer', 'rider', 'vendor'].indexOf(Q.get('r')) >= 0 ? Q.get('r') : 'customer';
  var BACK = { customer: 'customer.html', rider: 'rider.html', vendor: 'vendor.html' }[ROLE];
  var $ = function (s) { return document.querySelector(s); }, root = $('#wr'), D = null, S = [], cur = 0;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(t) { var e = $('#wrToast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { e.hidden = true; }, 2600); }
  function n(x) { return Number(x || 0).toLocaleString('ms-MY'); }
  function months(d) { var mx = Math.max.apply(null, d.months.concat([1])), bi = d.months.indexOf(mx); return '<div class="wr-m">' + d.months.map(function (v, i) { return '<i class="' + (i === bi && v ? 'on' : '') + '" style="height:' + Math.max(3, Math.round(v / mx * 90)) + 'px" title="' + v + '"></i>'; }).join('') + '</div><div class="wr-p" style="display:flex;justify-content:space-between;font-size:11px;margin-top:4px"><span>Jan</span><span>Jun</span><span>Dis</span></div>'; }
  function slides(d) {
    var nm = d.name ? esc(d.name) : '', out = [];
    out.push(['g1', '<div class="wr-k">MYRIDERKU Wrapped ' + d.year + '</div><div class="wr-h">' + (nm ? 'Hai ' + nm + ',' : 'Hai,') + '<br>tahun ' + d.year + ' anda bersama kami 💛</div><div class="wr-p">Jom imbas kembali — semua angka dari pesanan anda yang benar-benar selesai.</div>']);
    if (d.role === 'customer') {
      out.push(['g2', '<div class="wr-k">Pesanan selesai</div><div class="wr-big">' + n(d.total) + '</div><div class="wr-p">' + (d.shopOrders ? n(d.shopOrders) + ' pesanan kedai' : '') + (d.shopOrders && d.sendOrders ? ' · ' : '') + (d.sendOrders ? n(d.sendOrders) + ' penghantaran barang' : '') + '</div>' + (d.vendors ? '<div class="wr-h" style="font-size:20px;margin-top:16px">Anda menyokong ' + n(d.vendors) + ' peniaga tempatan 🤝</div>' : '')]);
      if (d.topShops && d.topShops.length) out.push(['g3', '<div class="wr-k">Kedai kegemaran anda</div><ul class="wr-l">' + d.topShops.map(function (s, i) { return '<li><b>' + (i + 1) + '</b><span>' + esc(s.n) + '</span><em>' + n(s.c) + '×</em></li>'; }).join('') + '</ul>' + (d.topItem ? '<div class="wr-p" style="margin-top:14px">Menu paling kerap: <b>' + esc(d.topItem.n) + '</b> (' + n(d.topItem.q) + ' kali)</div>' : '')]);
      if (d.topRider) out.push(['g5', '<div class="wr-k">Rider paling kerap hantar</div><div class="wr-h">🛵 ' + esc(d.topRider.n) + '</div><div class="wr-p">' + n(d.topRider.c) + ' kali hantar kepada anda. Terima kasih rider tempatan kita!</div>']);
    } else if (d.role === 'rider') {
      out.push(['g2', '<div class="wr-k">Penghantaran selesai</div><div class="wr-big">' + n(d.total) + '</div>' + (d.km ? '<div class="wr-p">Lebih kurang <b>' + n(d.km) + ' km</b> perjalanan penghantaran</div>' : '') + '<div class="wr-h" style="font-size:20px;margin-top:16px">' + n(d.customers) + ' pelanggan berbeza dibantu 🙌</div>']);
      if (d.rating) out.push(['g3', '<div class="wr-k">Penilaian pelanggan</div><div class="wr-big">★ ' + d.rating.avg + '</div><div class="wr-p">daripada ' + n(d.rating.count) + ' penilaian</div>']);
    } else {
      out.push(['g2', '<div class="wr-k">Pesanan selesai</div><div class="wr-big">' + n(d.total) + '</div><div class="wr-h" style="font-size:20px;margin-top:12px">' + n(d.customers) + ' pelanggan · ' + n(d.repeat) + ' pelanggan setia (berulang) 💛</div>']);
      if (d.topItems && d.topItems.length) out.push(['g3', '<div class="wr-k">Menu terlaris</div><ul class="wr-l">' + d.topItems.map(function (s, i) { return '<li><b>' + (i + 1) + '</b><span>' + esc(s.n) + '</span><em>' + n(s.q) + '</em></li>'; }).join('') + '</ul>' + (d.rating ? '<div class="wr-p" style="margin-top:14px">Penilaian purata: <b>★ ' + d.rating.avg + '</b> (' + n(d.rating.count) + ')</div>' : '')]);
    }
    if (d.bestMonth) out.push(['g4', '<div class="wr-k">Bulan paling aktif</div><div class="wr-h">' + esc(d.bestMonth.m) + '</div><div class="wr-p">' + n(d.bestMonth.n) + ' pesanan selesai</div>' + months(d) + (d.persona ? '<div class="wr-h" style="font-size:20px;margin-top:16px">Anda ' + esc(d.persona.n) + '</div>' : '')]);
    out.push(['g1', '<div class="wr-k">Kad anda sudah siap</div><div class="wr-h">Kongsi Wrapped ' + d.year + ' anda ✨</div><div class="wr-p">Kad di bawah tidak memaparkan sebarang jumlah wang.</div><div class="wr-card"><img id="wrImg" alt="Kad Wrapped"></div><div class="wr-nav"><button class="p" id="wrShare" type="button">📤 Kongsi kad</button><button id="wrDl" type="button">⬇️ Simpan</button></div>']);
    return out;
  }
  function draw() {
    var s = S[cur];
    root.innerHTML = '<div class="wr-top"><span>MYRIDERKU</span><a href="' + BACK + '">✕ Tutup</a></div><div class="wr-bar">' + S.map(function (_, i) { return '<i class="' + (i <= cur ? 'on' : '') + '"></i>'; }).join('') + '</div>'
      + '<section class="wr-s ' + s[0] + '">' + s[1] + '</section><div class="wr-nav"><button id="wrPrev" type="button"' + (cur ? '' : ' disabled') + '>‹ Kembali</button><button class="p" id="wrNext" type="button">' + (cur < S.length - 1 ? 'Seterusnya ›' : 'Ulang dari awal') + '</button></div>';
    $('#wrPrev').onclick = function () { if (cur) { cur--; draw(); } };
    $('#wrNext').onclick = function () { cur = cur < S.length - 1 ? cur + 1 : 0; draw(); };
    var sec = root.querySelector('.wr-s'); sec.onclick = function (e) { if (e.target.closest('button,a,img')) return; var r = sec.getBoundingClientRect(); if (e.clientX - r.left < r.width / 3) { if (cur) cur--; } else if (cur < S.length - 1) cur++; draw(); };
    if ($('#wrImg')) card();
  }
  /* Kad PNG 1080×1350 (tanpa wang) */
  function card() {
    var d = D, c = document.createElement('canvas'); c.width = 1080; c.height = 1350; var x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, 1080, 1350); g.addColorStop(0, '#D3122A'); g.addColorStop(.55, '#7A0A16'); g.addColorStop(1, '#14060B'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1350);
    x.fillStyle = 'rgba(255,255,255,.08)'; x.beginPath(); x.arc(960, 120, 300, 0, 7); x.fill(); x.beginPath(); x.arc(80, 1300, 240, 0, 7); x.fill();
    var F = 'Inter,system-ui,sans-serif'; x.fillStyle = '#fff'; x.font = '900 46px ' + F; x.fillText('MYRIDERKU', 80, 120);
    x.fillStyle = '#FFD166'; x.font = '900 40px ' + F; x.fillText('WRAPPED ' + d.year, 80, 180);
    x.fillStyle = '#fff'; x.font = '800 52px ' + F; x.fillText(d.name ? d.name : (d.role === 'vendor' ? 'Kedai saya' : 'Saya'), 80, 290);
    var big = d.total, lab = d.role === 'rider' ? 'penghantaran selesai' : 'pesanan selesai';
    x.font = '900 230px ' + F; x.fillText(String(big), 80, 540); x.font = '700 46px ' + F; x.fillStyle = '#FFE1D8'; x.fillText(lab, 80, 610);
    var lines = [];
    if (d.role === 'customer') { if (d.vendors) lines.push('🤝 ' + d.vendors + ' peniaga tempatan disokong'); if (d.topShops && d.topShops[0]) lines.push('🏪 Kegemaran: ' + d.topShops[0].n); if (d.topItem) lines.push('🍽️ ' + d.topItem.n); }
    else if (d.role === 'rider') { lines.push('🙌 ' + d.customers + ' pelanggan dibantu'); if (d.km) lines.push('🛵 ~' + d.km + ' km dihantar'); if (d.rating) lines.push('★ ' + d.rating.avg + ' penilaian purata'); }
    else { lines.push('💛 ' + d.customers + ' pelanggan · ' + d.repeat + ' setia'); if (d.topItems && d.topItems[0]) lines.push('🔥 Terlaris: ' + d.topItems[0].n); if (d.rating) lines.push('★ ' + d.rating.avg + ' penilaian purata'); }
    if (d.bestMonth) lines.push('📅 Paling aktif: ' + d.bestMonth.m);
    if (d.persona) lines.push(d.persona.n);
    x.fillStyle = '#fff'; x.font = '700 44px ' + F;
    lines.slice(0, 5).forEach(function (t, i) { var s = t.length > 34 ? t.slice(0, 33) + '…' : t; x.fillText(s, 80, 740 + i * 82); });
    x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(80, 1170, 920, 2);
    x.fillStyle = '#FFE1D8'; x.font = '600 34px ' + F; x.fillText('Penghantaran & kedai tempatan Kelantan', 80, 1235); x.fillStyle = '#FFD166'; x.font = '800 36px ' + F; x.fillText('myriderku.com', 80, 1290);
    c.toBlob(function (b) {
      if (!b) return; var url = URL.createObjectURL(b), img = $('#wrImg'); if (img) img.src = url;
      var f = new File([b], 'myriderku-wrapped-' + d.year + '.png', { type: 'image/png' }), txt = 'Setahun bersama kedai & rider tempatan — ini MYRIDERKU Wrapped ' + d.year + ' saya 💛\nRamai tak sedar berapa banyak sokongan kita beri kepada peniaga sekitar. Bila tengok, rasa bangga!\nDi MYRIDERKU, setiap pesanan menyokong kedai & rider kawasan sendiri.\n👉 Jom cuba & tengok Wrapped anda tahun depan: ' + location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + '/';
      $('#wrShare').onclick = function () {
        if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], text: txt }).catch(function () {});
        else { open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank'); toast('Simpan kad dahulu, kemudian lampirkan di WhatsApp.'); }
      };
      $('#wrDl').onclick = function () { var a = document.createElement('a'); a.href = url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); };
    }, 'image/png');
  }
  function msg(h) { root.innerHTML = '<div class="wr-top"><span>MYRIDERKU</span><a href="' + BACK + '">✕ Tutup</a></div><section class="wr-s g1" style="margin-top:14px">' + h + '</section>'; }
  function start() {
    var V = window.MYRIDERKU_V81;
    var go = function () {
      V.wrapped({ role: ROLE }).then(function (r) {
        var d = r && r.data || {};
        if (!d.enabled) return msg('<div class="wr-k">MYRIDERKU Wrapped</div><div class="wr-h">Hampir siap… ✨</div><div class="wr-p">Kisah setahun anda bersama kedai & rider tempatan sedang dirangkum. Teruskan berbelanja di kedai kawasan anda — setiap pesanan menjadi sebahagian cerita Wrapped anda nanti.</div>');
        if (!d.enough) return msg('<div class="wr-k">MYRIDERKU Wrapped ' + d.year + '</div><div class="wr-h">Cerita anda baru nak bermula 🙂</div><div class="wr-p">Wrapped dikira daripada pesanan yang selesai tahun ini — dan kisah anda belum cukup panjang untuk diceritakan. Rugi kalau tahun ini berlalu tanpa kenangan! Setiap pesanan dari kedai tempatan menambah satu bab. 👇 Mula bab pertama sekarang.</div><div class="wr-nav"><a class="wr-btn p" style="text-align:center;text-decoration:none" href="' + (ROLE === 'customer' ? 'customer-shop.html' : BACK) + '">Mula sekarang</a></div>');
        D = d; S = slides(d); cur = 0; draw();
      }).catch(function (e) { msg('<div class="wr-h">Tidak dapat memuatkan</div><div class="wr-p">' + esc(e && e.message || e) + '</div>'); });
    };
    if (window.MRAuth && ROLE === 'customer') MRAuth.require({ reason: 'Log masuk untuk melihat Wrapped anda.' }).then(go).catch(function () { msg('<div class="wr-h">Kisah setahun anda sedang menunggu ✨</div><div class="wr-p">Kedai kegemaran, rider yang paling kerap menghantar, jumlah pesanan selesai — semuanya dirangkum dalam Wrapped peribadi anda. Hanya anda yang boleh melihatnya: log masuk untuk membuka.</div>'); });
    else if (firebase.auth().currentUser) go(); else msg('<div class="wr-h">Log masuk diperlukan</div><div class="wr-p">Buka Wrapped dari app anda selepas log masuk.</div><div class="wr-nav"><a class="wr-btn p" style="text-align:center;text-decoration:none" href="' + BACK + '">Buka app</a></div>');
  }
  var once = firebase.auth().onAuthStateChanged(function () { once(); start(); });
})();
