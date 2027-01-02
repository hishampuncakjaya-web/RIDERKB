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
  function url(o, pos) {
    o = o || {}; var q = pos ? ['pos=1'] : []; if (isFinite(parseFloat(o.lat)) && isFinite(parseFloat(o.lng))) { q.push('pk=' + (+o.lat).toFixed(6) + ',' + (+o.lng).toFixed(6)); q.push('pa=' + encodeURIComponent(String(o.addr || o.nama || 'Lokasi ambil').slice(0, 200))); } else q.push('minta=1');
    return 'customer.html?' + q.join('&');
  }
  var CSS = 'html body .mr-k{display:block;margin:10px 0;padding:13px 14px;border:1.5px solid #F3C3B5;border-radius:16px;background:#FFF4EC;color:#3B0D14}.mr-k .h{display:flex;gap:12px;align-items:center}.mr-k .h>span:first-child{font-size:28px;line-height:1}.mr-k .t{flex:1;min-width:0}html body .mr-k b{display:block;font-size:15.5px;line-height:1.3;color:#3B0D14}html body .mr-k small{display:block;margin-top:3px;font-size:13px;line-height:1.45;color:#5f4a4a}.mr-d{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:11px}html body .mr-k.ringkas{padding:10px 12px}html body .mr-k.ringkas .mr-d{margin-top:8px}html body .mr-d a,html body .mr-d button,html body .mr-s a.go{box-sizing:border-box;display:flex;align-items:center;gap:6px;justify-content:center;width:100%;min-height:48px;margin:0;padding:10px 8px;border:1.5px solid #C8102E;border-radius:12px;background:#C8102E;color:#fff;font-weight:800!important;font-size:14px;line-height:1.25;font-family:inherit;text-align:center;text-decoration:none;cursor:pointer}html body .mr-d button{background:#fff;color:#8E0B20}'
    + '.mr-o{position:fixed;inset:0;z-index:9800;background:rgba(15,10,12,.55);display:flex;align-items:flex-end;justify-content:center}html body .mr-s{box-sizing:border-box;width:100%;max-width:520px;max-height:88dvh;overflow:auto;background:#fff;color:#2b2024;border-radius:22px 22px 0 0;padding:20px 18px calc(20px + env(safe-area-inset-bottom));font-size:15px;line-height:1.5}html body .mr-s h2{margin:0 0 8px;font-size:20px;line-height:1.25;color:#3B0D14}html body .mr-s p{margin:0 0 12px;color:#4b3c41}.mr-s ol{list-style:none;margin:0 0 12px;padding:0}.mr-s li{display:flex;gap:10px;align-items:flex-start;padding:8px 0;color:#2b2024}.mr-s li i{flex:0 0 28px;height:28px;border-radius:50%;background:#FFF4EC;color:#8E0B20;font-style:normal;font-weight:800;display:flex;align-items:center;justify-content:center}html body .mr-s .b{margin:0 0 10px;padding:11px 13px;border:1.5px solid #F3C3B5;border-radius:14px;background:#FFF4EC}html body .mr-s .b b{display:block;color:#8E0B20;font-size:15px}html body .mr-s .b span{display:block;margin-top:5px;font-size:14px;line-height:1.45;color:#3B0D14}html body .mr-s .x{display:block;width:100%;min-height:46px;margin-top:8px;border:0;background:none;color:#5f4a4a;font-weight:700;font-size:15px;font-family:inherit;cursor:pointer}';
  function gaya() { if (d.getElementById('mr-css')) return; var s = d.createElement('style'); s.id = 'mr-css'; s.textContent = CSS; d.head.appendChild(s); }
  /* 📦 Negeri lain: Rider membawa parcel yang SUDAH berlabel ke kaunter pos pilihan pengguna (tambang biasa, caj pos tidak termasuk) */
  var JAUH = [
    ['Nak hantar ke negeri lain?', 'Parcel dah siap, tetapi kaunter pos jauh dan masa pula tak cukup. Bila tertangguh, yang menunggu pun risau. Ramai yang rasa begini 🤍 Biar Rider bawakan parcel anda ke kaunter pos.'],
    ['Pelanggan atau keluarga di negeri lain?', 'Jarak jauh buat kita bertangguh, sedangkan di sana ada yang menanti. Kita semua pernah lalui 🤍 Siapkan parcel, dan Rider tolong hantarkan ke kaunter pos.']
  ];
  function jauh(titik) {
    gaya(); var t = JAUH[0]; if (window.MRKLembut && MRKLembut.pick) { try { t = MRKLembut.pick('minta-jauh', JAUH) || t; } catch (_) {} }
    var o = d.createElement('div'), buka = true; o.className = 'mr-o'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Hantar ke negeri lain');
    o.innerHTML = '<div class="mr-s"><h2>📦 ' + t[0] + '</h2><p>' + t[1] + '</p><ol><li><i>1</i><span>Bungkus barang dengan kemas.</span></li><li><i>2</i><span>Buat dan bayar label pos dengan kurier pilihan anda, kemudian lekatkan pada parcel.</span></li><li><i>3</i><span>Minta Rider, dan pilih kaunter pos sebagai tempat hantar.</span></li></ol><div class="b"><b>Dua bayaran berasingan</b><span>📦 Caj pos: bayar kepada kurier semasa buat label.</span><span>🛵 Tambang Rider: dikira sampai kaunter pos sahaja, dan dipaparkan sebelum anda sahkan.</span></div><p><small>Pastikan kaunter masih dibuka.</small></p><a class="go">🛵 Minta Rider ke kaunter pos</a><button type="button" class="x">Nanti dahulu</button></div>';
    o.querySelector('a.go').href = url(titik, true);
    var buang = function () { if (!buka) return false; buka = false; window.removeEventListener('popstate', buang); o.remove(); return true; }, tutup = function () { if (buang()) history.back(); };
    o.onclick = function (e) { if (e.target === o || e.target.closest('.x')) tutup(); };
    d.body.appendChild(o); history.pushState({ mrJauh: 1 }, ''); window.addEventListener('popstate', buang);
  }
  /* kad penuh, atau 'ringkas' (dua butang sahaja) untuk bahagian atas app Vendor */
  function kad(el, app, titik, ringkas) {
    if (!el) return; var k = el.querySelector('#mrMinta'); el.__titik = titik; if (k) { k.querySelector('a').href = url(titik); return; }
    gaya(); k = d.createElement('div'); k.id = 'mrMinta'; k.className = 'mr-k' + (ringkas ? ' ringkas' : ''); var t = pilih(app);
    k.innerHTML = '<div class="h"><span aria-hidden="true">🛵</span><span class="t"><b>' + t[0] + '</b>' + (ringkas ? '' : '<small>' + t[1] + '</small>') + '</span></div><div class="mr-d"><a>🛵 Minta Rider</a><button type="button">📦 Ke negeri lain</button></div>';
    k.querySelector('a').href = url(titik); k.querySelector('button').onclick = function () { jauh(el.__titik); }; el.appendChild(k);
  }
  window.MRKMintaRider = { kad: kad, url: url, jauh: jauh };
  var auto = function () { Array.prototype.forEach.call(d.querySelectorAll('[data-minta]'), function (e) { kad(e, e.dataset.minta); }); };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', auto); else auto();
})();
