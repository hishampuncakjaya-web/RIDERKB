/* 🛵 MYRIDERKU — Minta Rider dari mana-mana app. Pautan sahaja ke borang tempahan sedia ada (customer.html):
   tambang, bayaran dan semakan akaun TIDAK berubah. data-app: vendor | rider | pasar | komuniti | kedai. */
(function () {
  'use strict';
  if (window.MRKMintaRider) return;
  var d = document, AYAT = {
    vendor: ['Ada barang kedai perlu dihantar sekarang?', 'Tinggalkan kedai sekejap pun boleh terlepas pelanggan. Ramai peniaga rasa serba salah begitu 🤍 Minta Rider, dan anda terus jaga kedai.'],
    vendor2: ['Pelanggan pesan di luar app?', 'Pesanan WhatsApp pun perlu sampai. Hantar sendiri penat, lambat pula pelanggan risau. Kita faham 🤍 Rider boleh ambil terus di kedai anda.'],
    rider: ['Rider pun ada masa perlukan bantuan 🤍', 'Motor masuk bengkel, tetapi barang keluarga masih perlu dihantar. Kita semua pernah tersepit begitu. Minta rakan Rider tolong hantarkan.'],
    umum: ['Ada barang nak dihantar?', 'Nak keluar tak sempat, barang pula ditunggu orang. Ramai yang rasa begini 🤍 Pilih tempat ambil dan hantar, lihat tambang, kemudian sahkan.'],
    umum2: ['Barang tertinggal di rumah?', 'Patah balik makan masa dan minyak. Kita semua pernah lalui 🤍 Minta Rider ambil dan hantarkan kepada anda.'],
    pasar: ['Dah setuju beli atau jual?', 'Jauh sedikit sahaja, urusan boleh tertangguh. Ramai pernah rasa sayang begitu 🤍 Rider boleh ambil barang dan hantarkan.']
  };
  var KEY = { vendor: ['vendor', 'vendor2'], rider: ['rider'], pasar: ['pasar', 'umum2'] };
  var pilih = function (app) { var k = (KEY[app] || ['umum', 'umum2']).map(function (x) { return AYAT[x]; }); if (window.MRKLembut && MRKLembut.pick) { try { var r = MRKLembut.pick('minta-' + app, k); if (r) return r; } catch (_) {} } return k[Math.floor(Math.random() * k.length)]; };
  function url(o) {
    o = o || {}; var q = []; if (isFinite(parseFloat(o.lat)) && isFinite(parseFloat(o.lng))) { q.push('pk=' + (+o.lat).toFixed(6) + ',' + (+o.lng).toFixed(6)); q.push('pa=' + encodeURIComponent(String(o.addr || o.nama || 'Lokasi ambil').slice(0, 200))); } else q.push('minta=1');
    return 'customer.html?' + q.join('&');
  }
  function kad(el, app, titik) {
    if (!el) return; var a = el.querySelector('#mrMinta'), h = url(titik); if (a) { a.href = h; return; }
    if (!d.getElementById('mr-css')) { var s = d.createElement('style'); s.id = 'mr-css'; s.textContent = 'html body a.mr-k{display:flex;flex-wrap:wrap;gap:10px 12px;align-items:center;margin:10px 0;padding:13px 14px;border:1.5px solid #F3C3B5;border-radius:16px;background:#FFF4EC;color:#3B0D14;text-decoration:none}html body a.mr-k>span:first-child{font-size:28px;line-height:1}html body a.mr-k .t{flex:1;min-width:0}html body a.mr-k b{display:block;font-size:15.5px;line-height:1.3;color:#3B0D14}html body a.mr-k small{display:block;margin-top:3px;font-size:13px;line-height:1.45;color:#5f4a4a}html body a.mr-k .c{box-sizing:border-box;flex:1 0 100%;text-align:center;padding:12px;border-radius:12px;background:#C8102E;color:#fff;font-weight:800;font-size:13.5px}'; d.head.appendChild(s); }
    var t = pilih(app); a = d.createElement('a'); a.id = 'mrMinta'; a.className = 'mr-k'; a.href = h;
    a.innerHTML = '<span aria-hidden="true">🛵</span><span class="t"><b>' + t[0] + '</b><small>' + t[1] + '</small></span><span class="c">Minta Rider</span>'; el.appendChild(a);
  }
  window.MRKMintaRider = { kad: kad, url: url };
  var auto = function () { Array.prototype.forEach.call(d.querySelectorAll('[data-minta]'), function (e) { kad(e, e.dataset.minta); }); };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', auto); else auto();
})();
