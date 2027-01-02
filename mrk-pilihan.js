/* 🎨 Saiz & Warna Produk (suis pilihanProduk). Semua pilihan berharga sama. Dikongsi app Pelanggan (pilih) dan Vendor (borang). */
(function (g) {
  'use strict';
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var bersih = function (v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); };
  function kumpulan(m) {
    var a = m && m.pl ? (Array.isArray(m.pl) ? m.pl : Object.values(m.pl)) : [];
    return a.slice(0, 2).map(function (x) { return { n: bersih(x && x.n, 20) || 'Pilihan', o: Object.values((x && x.o) || {}).slice(0, 12).map(function (v) { return bersih(v, 20); }).filter(Boolean) }; }).filter(function (x) { return x.o.length; });
  }
  function sah(m, s) { var G = kumpulan(m); return G.length > 0 && Array.isArray(s) && s.length === G.length && G.every(function (x, i) { return x.o.indexOf(s[i]) >= 0; }); }
  function ringkas(L) { var k = {}, o = []; (L || []).forEach(function (s) { var t = s.join(' / '); if (!k[t]) { k[t] = 0; o.push(t); } k[t]++; }); return o.map(function (t) { return k[t] + '× ' + t; }).join(', '); }
  function css() {
    if (document.getElementById('plCss')) return; var s = document.createElement('style'); s.id = 'plCss';
    s.textContent = '.pl-bg{position:fixed;inset:0;z-index:9700;background:rgba(5,12,24,.55);display:flex;align-items:flex-end;justify-content:center}.pl-k{width:100%;max-width:520px;max-height:86vh;overflow:auto;background:#fff;color:#14213d;border-radius:20px 20px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));box-sizing:border-box}.pl-k h3{margin:0;font-size:18px;overflow-wrap:anywhere}.pl-k p{margin:4px 0 10px;color:#475467;font-size:14px}.pl-g{font-weight:800;margin:12px 0 6px}.pl-o{display:flex;flex-wrap:wrap;gap:8px}.pl-o button{min-height:44px;min-width:52px;max-width:100%;padding:8px 14px;border-radius:12px;border:2px solid #E4E7EC;background:#fff;color:#14213d;font:700 15px system-ui;cursor:pointer;overflow-wrap:anywhere}.pl-o button[aria-pressed=true]{border-color:#067647;background:#ECFDF3;color:#05603A}.pl-a{display:grid;gap:8px;margin-top:18px}.pl-a button{min-height:48px;border-radius:14px;border:0;font:800 15px system-ui;cursor:pointer;background:#067647;color:#fff}.pl-a button:disabled{opacity:.45}.pl-a .k{background:#F2F4F7;color:#344054}.pl-f label{display:block;margin-top:10px}';
    document.head.appendChild(s);
  }
  /* m: produk · baki: bilangan unit yang belum dipilih · ok(pilihan, semua) · batal() */
  function buka(m, baki, ok, batal) {
    css(); var G = kumpulan(m), S = G.map(function () { return null; }), w = document.createElement('div'); w.className = 'pl-bg';
    var ayat = ['Pilih yang paling sesuai untuk anda 🤍', 'Supaya yang sampai nanti memang yang anda mahu 🤍', 'Sekejap sahaja, kedai akan sediakan ikut pilihan ini 🤍'];
    w.innerHTML = '<div class="pl-k" role="dialog" aria-modal="true" aria-label="Pilih saiz atau warna"><h3>' + esc(m.n) + '</h3><p>' + (g.MRKLembut && g.MRKLembut.pick ? g.MRKLembut.pick('pilihan', ayat) : ayat[0]) + '</p>'
      + G.map(function (x, i) { return '<div class="pl-g">' + esc(x.n) + '</div><div class="pl-o">' + x.o.map(function (v, j) { return '<button type="button" data-g="' + i + '" data-j="' + j + '" aria-pressed="false">' + esc(v) + '</button>'; }).join('') + '</div>'; }).join('')
      + '<div class="pl-a">' + (baki > 1 ? '<button type="button" data-ok="semua" disabled>Guna untuk semua ' + baki + '</button><button type="button" class="k" data-ok="satu" disabled>Untuk satu sahaja, pilih lain selepas ini</button>' : '<button type="button" data-ok="satu" disabled>Tambah ke troli</button>') + '<button type="button" class="k" data-x>Batal</button></div></div>';
    document.body.appendChild(w);
    var tutup = function () { w.remove(); };
    w.onclick = function (e) {
      if (e.target === w || e.target.closest('[data-x]')) { tutup(); if (batal) batal(); return; }
      var b = e.target.closest('[data-g]');
      if (b) { var i = +b.dataset.g; S[i] = G[i].o[+b.dataset.j]; w.querySelectorAll('[data-g="' + i + '"]').forEach(function (y) { y.setAttribute('aria-pressed', String(y === b)); }); w.querySelectorAll('[data-ok]').forEach(function (y) { y.disabled = S.some(function (v) { return v == null; }); }); return; }
      var o = e.target.closest('[data-ok]'); if (o && !o.disabled) { tutup(); ok(S.slice(), o.dataset.ok === 'semua'); }
    };
  }
  /* ---------- Borang Vendor ---------- */
  function borang(m) {
    css(); var G = kumpulan(m), a = G[0] || { n: '', o: [] }, b = G[1] || { n: '', o: [] };
    return '<details class="pl-f" id="plF" style="margin:12px 0;padding:10px 12px;border:1px solid #E4E7EC;border-radius:14px"' + (G.length ? ' open' : '') + '><summary style="cursor:pointer;font-weight:800;min-height:28px">🎨 ' + (G.length ? 'Saiz / warna: ' + G.map(function (x) { return x.o.length + ' ' + esc(x.n); }).join(', ') : 'Ada saiz atau warna berbeza?') + '</summary>'
      + '<div class="mut" style="margin-top:6px">Bila pelanggan perlu bertanya saiz dahulu, ada yang penat menunggu dan terus pergi. Ramai peniaga lalui perkara sama 🤍 Tulis pilihan di sini, pelanggan pilih sendiri semasa memesan.</div>'
      + '<label for="plN1">Jenis pilihan pertama</label><input id="plN1" maxlength="20" placeholder="Saiz" value="' + esc(a.n) + '"><label for="plO1">Senarai pilihan (asingkan dengan koma)</label><input id="plO1" maxlength="260" placeholder="S, M, L, XL" value="' + esc(a.o.join(', ')) + '">'
      + '<label for="plN2">Jenis pilihan kedua (jika ada)</label><input id="plN2" maxlength="20" placeholder="Warna" value="' + esc(b.n) + '"><label for="plO2">Senarai pilihan (asingkan dengan koma)</label><input id="plO2" maxlength="260" placeholder="Hitam, Putih, Biru" value="' + esc(b.o.join(', ')) + '">'
      + '<div class="mut">Semua pilihan berharga sama dan berkongsi stok. Harga berbeza? Jadikan produk berasingan. Ada yang habis? Buang daripada senarai.</div></details>';
  }
  /* pulangkan { pl } atau { ralat } */
  function baca(d) {
    var out = [];
    for (var i = 1; i <= 2; i++) {
      var n = bersih(d.querySelector('#plN' + i).value, 20), t = {}, o = [];
      d.querySelector('#plO' + i).value.split(/[,;\n،]/).forEach(function (v) { v = bersih(v, 20); var k = v.toLowerCase(); if (v && !t[k]) { t[k] = 1; o.push(v); } });
      if (!o.length) { if (n) return { ralat: 'Isi senarai pilihan untuk "' + n + '", atau kosongkan jenisnya.' }; continue; }
      if (o.length < 2) return { ralat: 'Senarai pilihan perlu sekurang-kurangnya 2. Contoh: S, M, L.' };
      if (o.length > 12) return { ralat: 'Maksimum 12 pilihan bagi setiap jenis.' };
      out.push({ n: n || (i === 1 ? 'Saiz' : 'Warna'), o: o });
    }
    return { pl: out.length ? out : null };
  }
  g.MRKPilihan = { kumpulan: kumpulan, sah: sah, ringkas: ringkas, buka: buka, borang: borang, baca: baca };
})(typeof window !== 'undefined' ? window : globalThis);
