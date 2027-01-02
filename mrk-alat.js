/* 🎨 MYRIDERKU — pintu masuk ke Alat Percuma (alat.html). Pautan sahaja; tiada data, tiada pelayan.
   <div data-alat="vendor|rider|pasar|komuniti|affiliate|umum"></div> */
(function (g, d) {
  'use strict';
  if (g.MRKAlat) return;
  var A = {
    vendor: ['Masakan sedap, tetapi gambar nampak gelap?', 'Pelanggan makan dengan mata dahulu, jadi menu mudah dilangkau. Ramai peniaga pernah 🤍 Cantikkan gambar dan dapat ayat jualan di sini.'],
    vendor2: ['Tak tahu nak tulis apa untuk promosi?', 'Hari yang sibuk berlalu, kedai pun senyap. Kita faham 🤍 Ambil gambar, pilih ayat, terus kongsi.'],
    rider: ['Nak beritahu orang anda boleh bantu hantar?', 'Kalau tak diberitahu, jiran pun tak tahu. Ramai Rider segan mula 🤍 Poster dan ayat sudah disediakan.'],
    pasar: ['Barang elok, tetapi belum ada yang bertanya?', 'Gambar gelap buat orang terus menatal. Perkara biasa 🤍 Cerahkan gambar dan ambil ayat iklan yang jujur.'],
    komuniti: ['Ada cerita baik, tetapi gambar kurang jelas?', 'Sayang kalau tak dikongsi. Kita semua pernah 🤍 Cantikkan sekejap, kemudian kongsi.'],
    affiliate: ['Nak kongsi, tetapi buntu nak tulis apa?', 'Lama berfikir, akhirnya tak jadi. Ramai begitu 🤍 Gambar, ayat dan skrip video menunggu anda.'],
    umum: ['Nak gambar dan ayat yang lebih menarik?', 'App lain susah, ada pula yang berbayar. Kita semua pernah buntu 🤍 Guna alat MYRIDERKU, percuma dalam telefon.']
  };
  var E = [['Want better photos and captions?', 'Some apps are hard to use, and others cost money. We have all been stuck 🤍 Use MYRIDERKU’s own tools, free on your phone.']];
  var en = function () { try { return /[?&]lang=en\b/.test(location.search) || (!/[?&]lang=ms\b/.test(location.search) && d.documentElement.lang === 'en'); } catch (_) { return false; } };
  function kad(e) {
    if (e.dataset.ok) return; e.dataset.ok = 1; var r = e.dataset.alat, L = r === 'umum' && en(), k = L ? E : r === 'vendor' ? [A.vendor, A.vendor2] : [A[r] || A.umum], t = g.MRKLembut && MRKLembut.pick ? MRKLembut.pick('alat-' + r, k) : k[Math.floor(Math.random() * k.length)];
    if (!d.getElementById('al-css')) { var s = d.createElement('style'); s.id = 'al-css'; s.textContent = 'html body a.al-k{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;align-items:center;box-sizing:border-box;margin:10px 0;padding:14px;border:1px solid #EADBD6;border-radius:18px;background:#fff;color:#1D1517;text-decoration:none;font-family:Inter,system-ui,sans-serif}.al-k>i{font-style:normal;font-size:28px}.al-k b{display:block;font-size:15.5px;line-height:1.3;color:#1D1517}.al-k small{display:block;font-size:13px;line-height:1.45;color:#5F4B4E;margin-top:3px}html body .al-k .c{grid-column:1/-1;display:flex;align-items:center;justify-content:center;min-height:44px;margin-top:8px;border-radius:12px;background:#FFE7DE;color:#9C0E1E;font-weight:800;font-size:14.5px}'; d.head.appendChild(s); }
    var a = d.createElement('a'); a.className = 'al-k'; a.href = 'alat.html?r=' + encodeURIComponent(r) + (L ? '&lang=en' : ''); a.innerHTML = '<i aria-hidden="true">🎨</i><span><b>' + t[0] + '</b><small>' + t[1] + '</small></span><span class="c">' + (L ? 'Open free tools' : 'Buka Alat Percuma') + '</span>'; e.appendChild(a);
  }
  g.MRKAlat = { kad: kad };
  var mula = function () { [].forEach.call(d.querySelectorAll('[data-alat]'), kad); };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', mula); else mula();
})(window, document);
