/* MYRIDERKU — Laci tab Menu Vendor (paparan sahaja; tiada perubahan data/backend).
   Menu & Stok naik ke atas. Kad ciri lain (Baucar, Kad Cop, Set Combo, Siaran, Cabutan, Pra-pesanan, Pukal, Kaunter, Super Gerai…)
   dipindahkan (BUKAN disalin — skrip asal terus berfungsi) ke dalam laci satu baris, dikumpul 3 kategori.
   Laci tertutup secara lalai; status ringkas + lencana AKTIF; laci yang dibuka diingat. Kad yang disembunyikan oleh suisnya → lacinya turut tersembunyi. */
(function () {
  'use strict';
  var P = document.querySelector('[data-p="menu"]'); if (!P) return;
  var KEY = 'mrk-lv-buka';
  var txt = function (el) { return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : ''; };
  var cek = function (el, sel) { var c = el && el.querySelector(sel); return !!(c && c.checked); };
  var aktif = function (on, lain) { return on ? { t: 'AKTIF', on: true } : { t: lain || 'Belum aktif' }; };
  var bil = function (el, sel, kosong, unit) { var n = el ? el.querySelectorAll(sel).length : 0; return n ? { t: n + ' ' + unit, on: true } : { t: kosong }; };
  var G = [
    { k: 'tarik', ik: '💰', t: 'Tarik Pelanggan', d: 'Promosi & ganjaran supaya pelanggan datang dan kembali' },
    { k: 'cara', ik: '📦', t: 'Cara Terima Pesanan', d: 'Pra-pesanan, tempahan majlis & pesanan di kaunter' },
    { k: 'prestasi', ik: '🏅', t: 'Prestasi Kedai', d: 'Pencapaian kedai anda' }
  ];
  /* id → [kumpulan, ikon, tajuk, fungsi status] */
  var L = [
    ['vcCard', 'tarik', '🏷️', 'Baucar Kedai', function (e) { return /Belum ada baucar/i.test(txt(e)) ? { t: 'Belum ada baucar' } : bil(e.querySelector('#vcList'), ':scope > *', 'Belum ada baucar', 'baucar'); }],
    ['cpCard', 'tarik', '🎫', 'Kad Cop Setia', function (e) { return aktif(cek(e, '#cpOn')); }],
    ['cbBox', 'tarik', '🍱', 'Set Combo', function (e) { return /Belum ada set/i.test(txt(e)) ? { t: 'Belum ada set' } : { t: 'Ada set aktif', on: true }; }],
    ['sgCard2', 'tarik', '📣', 'Siaran ke Pengikut', function (e) { var b = txt(e.querySelector('#sgBaki')); return { t: b || 'Hantar promosi ke pengikut' }; }],
    ['cbLink', 'tarik', '🎁', 'Anjurkan Cabutan Kedai', function () { return { t: 'Panduan langkah demi langkah' }; }],
    ['vvCard', 'tarik', '🎬', 'Video Affiliate', function (e) { return bil(e, 'video,iframe,[data-vid]', 'Tiada video lagi', 'video'); }],
    ['jdCard', 'cara', '📅', 'Pra-pesanan', function (e) { return aktif(cek(e, 'input[type=checkbox]'), 'Tidak terima'); }],
    ['pkCard', 'cara', '🍽️', 'Tempahan Pukal & Katering', function (e) { return aktif(cek(e, 'input[type=checkbox]'), 'Tidak terima'); }],
    ['bbCard', 'cara', '🧾', 'Pesan di Kaunter', function () { return { t: 'Poster QR & Beritahu saya' }; }],
    ['sgCard', 'prestasi', '🏅', 'Jadi Super Gerai', function (e) {
      if (/lencana super gerai (anda )?aktif|anda super gerai/i.test(txt(e))) return { t: 'Super Gerai', on: true };
      var r = e.querySelector('div,li,tr'), m = /Pesanan selesai[^0-9]*\(≥\s*(\d+)\)\s*(\d+)/i.exec(txt(e)); return { t: m ? m[2] + '/' + m[1] + ' pesanan selesai' : 'Lencana percuma' }; }]
  ];
  var HK = {"vcCard": ["Pelanggan tengok-tengok, tapi tak jadi beli?", "Harga anda sama dengan kedai lain, jadi pelanggan tiada sebab untuk memilih anda. Ramai peniaga rasa begini. Baucar kecil sudah cukup untuk buat mereka tekan Pesan."], "cpCard": ["Pelanggan datang sekali, lepas tu hilang?", "Mencari pelanggan baharu jauh lebih susah daripada mengekalkan yang lama. Kita semua pernah rasa. Kad Cop beri mereka sebab untuk kembali ke kedai anda."], "cbBox": ["Pelanggan beli satu item sahaja?", "Ramai yang singgah, tetapi jualan setiap pesanan kekal kecil. Ramai peniaga lalui perkara sama. Set jimat buat pelanggan tambah item dengan rela hati."], "sgCard2": ["Ada promosi, tapi pengikut tak tahu?", "Status WhatsApp tenggelam dalam beratus status lain dan promosi anda terlepas pandang. Siaran terus masuk ke telefon pengikut kedai anda."], "cbLink": ["Kedai sunyi walaupun produk sedap?", ""], "vvCard": ["Pelanggan nak tengok dulu sebelum beli?", "Gambar sahaja kadang-kadang tidak cukup meyakinkan. Kita sendiri pun suka tengok video dulu. Video Affiliate menunjukkan kedai anda yang sebenar."], "jdCard": ["Pelanggan nak pesan, tapi kedai dah tutup?", "Jualan esok terlepas hanya kerana pelanggan teringat pada waktu malam. Ramai yang begitu. Pra-pesanan terima pesanan untuk masa kemudian."], "pkCard": ["Ada orang nak tempah untuk kenduri?", "Tempahan besar selalunya pergi ke kedai yang paling mudah dihubungi. Jangan biar ia terlepas. Terima permintaan majlis terus dalam app."], "bbCard": ["Pelanggan beratur panjang di kaunter?", "Ada pelanggan yang terus pusing balik bila nampak barisan panjang. Kita pun pernah buat begitu. Poster QR biar mereka pesan dan bayar di telefon."], "sgCard": ["Bagaimana pelanggan tahu kedai anda boleh dipercayai?", "Kedai yang baik pun sukar menonjol di antara banyak kedai. Lencana Super Gerai menunjukkan kedai anda konsisten. Percuma dan tidak boleh dibeli."]};   // Hook (baris laci) · Problem→Agitate→Relatable (atas laci) · kad asal = Solution · butangnya = CTA
  var css = document.createElement('style');
  css.textContent = '.lv-g{margin:14px 0 0}.lv-gh{display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:0 4px 6px}.lv-gh b{font-size:15px;font-weight:800;color:#101828}.lv-gh small{color:#667085;font-size:12px}'
    + '.lv-box{background:#fff;border:1px solid #EAECF0;border-radius:18px;overflow:hidden;box-shadow:0 1px 2px rgba(16,24,40,.04)}'
    + '.lv{border-top:1px solid #F2F4F7}.lv:first-child{border-top:0}.lv[hidden]{display:none}'
    + '.lv>summary{list-style:none;display:flex;align-items:center;gap:12px;padding:14px 16px;cursor:pointer;-webkit-tap-highlight-color:transparent}.lv>summary::-webkit-details-marker{display:none}'
    + '.lv-ik{flex:none;width:38px;height:38px;border-radius:12px;background:#FFF1EC;display:flex;align-items:center;justify-content:center;font-size:19px}'
    + '.lv-tx{flex:1;min-width:0}.lv-tx b{display:block;font-size:15px;font-weight:700;color:#101828;line-height:1.25}.lv-tx small{display:block;font-size:12.5px;color:#667085;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.lv-on{flex:none;font-size:11px;font-weight:800;letter-spacing:.04em;color:#067647;background:#ECFDF3;border:1px solid #ABEFC6;border-radius:999px;padding:3px 8px}'
    + '.lv-ch{flex:none;color:#98A2B3;font-size:20px;transition:transform .2s}.lv[open]>summary .lv-ch{transform:rotate(90deg)}'
    + '.lv-b{padding:0 16px 16px}'
    + 'html body .lv-b .card,html body.role-vendor .lv-b .card{margin:0!important;padding:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;background:transparent!important}'
    + 'html body .lv-b label:has(>input[type=checkbox]){display:flex!important;align-items:center!important;justify-content:flex-start!important;gap:10px!important;text-align:left!important}'
    + 'html body .lv-b input[type=checkbox]{width:22px!important;height:22px!important;min-width:22px!important;flex:none!important;margin:0!important;accent-color:#DC2626}'
    + 'html body .lv-b summary.bj-add{display:inline-block!important;padding:9px 14px!important;border-radius:10px!important}'
    + 'html body a.lv-a,html body a.lv-a *{text-decoration:none!important}'
    + '.lv-par{font-size:13px;line-height:1.55;color:#475467;background:#FFF7F2;border-left:3px solid #F97316;border-radius:10px;padding:9px 11px;margin:0 0 12px}.lv-b .lv-h{display:none!important}.lv-a>summary{text-decoration:none}';
  document.head.appendChild(css);

  var wrap = null, D = {}, buka = [];
  try { buka = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) {}
  function simpanBuka() { try { localStorage.setItem(KEY, JSON.stringify(buka.slice(-6))); } catch (e) {} }

  function bina() {
    if (wrap) return;
    var menu = P.querySelector('.v26-menu'), add = P.querySelector('#addI');
    if (menu && add && add.nextElementSibling !== menu) add.parentNode.insertBefore(menu, add.nextSibling);   // Menu & Stok ke atas
    wrap = document.createElement('div'); wrap.id = 'lvWrap';
    G.forEach(function (g) {
      var s = document.createElement('section'); s.className = 'lv-g'; s.dataset.g = g.k; s.hidden = true;
      s.innerHTML = '<div class="lv-gh"><b>' + g.ik + ' ' + g.t + '</b><small></small></div><div class="lv-box"></div>';
      g.el = s; wrap.appendChild(s);
    });
    var at = menu || add; if (at) at.parentNode.insertBefore(wrap, at.nextSibling); else P.insertBefore(wrap, P.firstChild);
  }
  function laci(row) {
    var id = row[0], el = document.getElementById(id); if (!el || (D[id] && D[id].el === el)) return;
    var g = G.filter(function (x) { return x.k === row[1]; })[0], d;
    if (id === 'cbLink') {   // pautan terus — baris biasa, tiada kandungan dalam laci
      d = document.createElement('a'); d.className = 'lv lv-a'; d.href = el.getAttribute('href');
      d.innerHTML = '<summary><span class="lv-ik">' + row[2] + '</span><span class="lv-tx"><b>' + row[3] + '</b><small></small></span><span class="lv-ch">›</span></summary>';
      el.style.display = 'none'; el.setAttribute('data-lv', '1');
    } else {
      d = document.createElement('details'); d.className = 'lv'; d.dataset.id = id;
      d.innerHTML = '<summary><span class="lv-ik">' + row[2] + '</span><span class="lv-tx"><b>' + row[3] + '</b><small></small></span><span class="lv-ch">›</span></summary><div class="lv-b">' + (HK[id] && HK[id][1] ? '<div class="lv-par"></div>' : '') + '</div>';
      if (HK[id] && HK[id][1]) d.querySelector('.lv-par').textContent = HK[id][1];
      d.querySelector('.lv-b').appendChild(el);
      if (buka.indexOf(id) >= 0) d.open = true;
      d.addEventListener('toggle', function () { buka = buka.filter(function (x) { return x !== id; }); if (d.open) buka.push(id); simpanBuka(); kemas(); });
    }
    if (D[id] && D[id].d && D[id].d.parentNode) D[id].d.parentNode.removeChild(D[id].d);
    D[id] = { el: el, d: d, row: row };
    var box = g.el.querySelector('.lv-box'), urut = L.map(function (r) { return r[0]; }), selepas = null;
    Array.prototype.some.call(box.children, function (c) { var cid = c.dataset.id || (c.classList.contains('lv-a') ? 'cbLink' : ''); if (urut.indexOf(cid) > urut.indexOf(id)) { selepas = c; return true; } });
    box.insertBefore(d, selepas);
  }
  function nampak(el) { if (!el || el.classList.contains('hide')) return false; if (el.id === 'cbLink') return true; return !!el.innerHTML.trim() && el.style.display !== 'none'; }
  function tajukAsal(el) {   // sembunyikan tajuk asal (sudah ada di baris laci)
    var c = el.classList.contains('card') ? el : el.querySelector('.card') || el, h = c.querySelector(':scope > h3, :scope > h2');
    if (h && !h.classList.contains('lv-h')) h.classList.add('lv-h');
  }
  var kTimer = 0;
  function kemas() {
    clearTimeout(kTimer);
    kTimer = setTimeout(function () {
      G.forEach(function (g) { g.n = 0; g.on = 0; });
      Object.keys(D).forEach(function (id) {
        var o = D[id], el = o.el, g = G.filter(function (x) { return x.k === o.row[1]; })[0], v = nampak(el);
        o.d.hidden = !v; if (!v) return;
        g.n++; if (id !== 'cbLink') tajukAsal(el);
        var s = {}; try { s = o.row[4](el) || {}; } catch (e) {}
        o.d.querySelector('.lv-tx small').textContent = s.on ? s.t : ((HK[id] && HK[id][0]) || s.t || '');   // belum aktif → Hook; aktif → status
        var b = o.d.querySelector('.lv-on');
        if (s.on && !b) { b = document.createElement('span'); b.className = 'lv-on'; b.textContent = 'AKTIF'; o.d.querySelector('.lv-ch').before(b); }
        if (!s.on && b) b.remove();
        if (s.on) g.on++;
      });
      G.forEach(function (g) { g.el.hidden = !g.n; g.el.querySelector('.lv-gh small').textContent = g.on ? g.on + ' aktif' : ''; });
    }, 120);
  }
  function imbas() { bina(); L.forEach(laci); kemas(); }
  imbas();
  new MutationObserver(function (m) {
    var perlu = m.some(function (x) { return x.type === 'childList' && x.target === P; });
    if (perlu) L.forEach(laci); kemas();
  }).observe(P, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'checked'], characterData: true });
  P.addEventListener('change', kemas, true);
  var n = 0, t = setInterval(function () { imbas(); if (++n > 20) clearInterval(t); }, 1500);   // kad yang dimuat lewat (suis ciri)
  window.MRKLaciVendor = { imbas: imbas };
})();
