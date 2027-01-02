/* ✨ MYRIDERKU — Gambar Cantik: cantikkan gambar SEBENAR dalam telefon (canvas). Kos sifar: tiada AI, tiada pelayan; gambar tidak dihantar ke mana-mana.
   Hanya cahaya, warna, potongan dan bingkai diubah; barang tidak direka atau ditambah, supaya pembeli nampak apa yang sebenar.
   API: MRKGambar.pasang(el, {guna}) · MRKGambar.open({guna: function(File)}) · [auto] butang "✨ Cantikkan" di bawah input gambar produk, Pasar, Borong dan Komuniti. */
(function (g, d) {
  'use strict';
  if (g.MRKGambar) return;
  var GAYA = { auto: ['✨ Auto', 1.08, 0], cerah: ['☀️ Cerah', 1.04, 0], hangat: ['🍛 Hangat', 1.12, 9], segar: ['🥬 Segar', 1.26, -3], asal: ['📷 Asal', 1, 0] };
  var SAIZ = { satu: ['⬛ Menu / iklan', 1080, 1080], pos: ['▮ Siaran', 1080, 1350], status: ['📱 Status', 1080, 1920] };
  var BING = { tiada: ['Tiada', ''], putih: ['⚪ Putih', '#FFFFFF'], krim: ['🟡 Krim', '#FFF1DC'], merah: ['🔴 Merah', '#D3122A'] };
  var had = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  function css() {
    if (d.getElementById('gcCss')) return; var s = d.createElement('style'); s.id = 'gcCss';
    s.textContent = '.gc{--r:#C4101F;color:#1D1517;font:15px/1.5 Inter,system-ui,sans-serif}.gc *{box-sizing:border-box}.gc .gc-pick{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:190px;border:2px dashed #E3B8AE;border-radius:20px;background:#FFF7F2;cursor:pointer;text-align:center;padding:18px;position:relative;margin:0}.gc .gc-pick b{font-size:18px}.gc .gc-pick span{color:#6B5558;font-size:13.5px}.gc .gc-pick i{font-style:normal;font-size:40px;line-height:1.2}'
      + '.gc input[type=file]{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}.gc canvas{display:block;width:auto;max-width:100%;max-height:56vh;margin:0 auto;border-radius:16px;background:#F3ECE9;touch-action:pan-y;cursor:grab}'
      + '.gc .gc-l{display:block;font-weight:800;font-size:13.5px;margin:14px 0 6px;color:#1D1517}.gc .gc-c{display:flex;gap:7px;overflow-x:auto;padding-bottom:3px;scrollbar-width:none}.gc .gc-c::-webkit-scrollbar{display:none}'
      + 'html body .gc .gc-c button{flex:none;width:auto;min-height:44px;padding:0 14px;margin:0;border:1.5px solid #E3D3CF;border-radius:999px;background:#fff;color:#1D1517;font:700 14px Inter,system-ui,sans-serif;box-shadow:none}html body .gc .gc-c button[aria-pressed=true]{background:var(--r);border-color:var(--r);color:#fff}'
      + '.gc .gc-2{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}.gc input[type=range]{width:100%;height:32px;accent-color:var(--r);padding:0;margin:0}html body .gc input[type=text]{width:100%;min-height:48px;border:1.5px solid #E3D3CF;border-radius:13px;padding:0 13px;font:16px Inter,system-ui,sans-serif;background:#fff;color:#1D1517;margin:0}'
      + '.gc .gc-k{display:flex;align-items:center;gap:10px;min-height:44px;font-size:14px;margin:6px 0 0;color:#1D1517}.gc .gc-k input{width:22px;height:22px;accent-color:var(--r);margin:0;flex:none}'
      + 'html body .gc .gc-b{display:block;width:100%;min-height:52px;margin:10px 0 0;border:0;border-radius:15px;background:var(--r);color:#fff;font:800 16px Inter,system-ui,sans-serif;cursor:pointer}html body .gc .gc-b.p{background:#F3ECE9;color:#1D1517}.gc .gc-b:disabled{opacity:.6}'
      + '.gc .gc-m{min-height:20px;margin:8px 0 0;font-size:13.5px;color:#067647;font-weight:700;text-align:center}.gc .gc-m.e{color:#B42318}.gc .gc-t{font-size:12.5px;color:#6B5558;text-align:center;margin:7px 0 0}'
      + '.gc-ov{position:fixed;inset:0;z-index:2147483100;background:#fff;overflow:auto;padding:0 16px 28px}.gc-ov>div{max-width:560px;margin:0 auto}.gc-h{position:sticky;top:0;z-index:2;background:#fff;display:flex;align-items:center;justify-content:space-between;min-height:60px;color:#1D1517;font:800 18px Inter,system-ui,sans-serif}html body .gc-h button{width:44px;height:44px;min-height:0;margin:0;padding:0;border:0;border-radius:50%;background:#F3ECE9;color:#1D1517;font-size:18px}'
      + 'html body .gc-bt{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;min-height:46px;margin:8px 0;border:1.5px solid #E9A79B;border-radius:13px;background:#FFF4EF;color:#9C0E1E;font:800 14px Inter,system-ui,sans-serif;cursor:pointer}';
    d.head.appendChild(s);
  }
  function muat(f) {
    return new Promise(function (ok, no) {
      if (!f || (f.type && !/^image\//.test(f.type))) return no(new Error('Fail ini bukan gambar. Cuba pilih gambar lain ya 🤍'));
      var u = URL.createObjectURL(f), im = new Image();
      im.onerror = function () { URL.revokeObjectURL(u); no(new Error('Gambar ini belum dapat dibuka. Cuba gambar JPG atau PNG ya 🤍')); };
      im.onload = function () { var s = Math.min(1, 1800 / Math.max(im.naturalWidth, im.naturalHeight)), c = d.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * s)); c.height = Math.max(1, Math.round(im.naturalHeight * s)); var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c); };
      im.src = u;
    });
  }
  /* Ukur cahaya sebenar gambar → pembetulan sederhana sahaja (dihadkan supaya warna barang tidak lari) */
  function ukur(c) {
    var n = 160, t = d.createElement('canvas'); t.width = t.height = n; var x = t.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, n, n);
    var p = x.getImageData(0, 0, n, n).data, H = new Array(256).fill(0), R = 0, G = 0, B = 0, i, N = n * n;
    for (i = 0; i < p.length; i += 4) { H[Math.round(.299 * p[i] + .587 * p[i + 1] + .114 * p[i + 2])]++; R += p[i]; G += p[i + 1]; B += p[i + 2]; }
    var q = function (f) { var a = 0, k = 0; for (; k < 256; k++) { a += H[k]; if (a >= N * f) return k; } return 255; };
    var lo = Math.min(q(.01), 45), hi = Math.max(q(.99), 175), md = had((q(.5) - lo) / Math.max(1, hi - lo), .05, .95), a = (R + G + B) / 3 || 1;
    var wb = function (v) { return had(Math.pow(a / Math.max(1, v), .35), .94, 1.06); };
    return { lo: lo, hi: hi, gm: had(Math.log(.5) / Math.log(md), .68, 1.15), wb: [wb(R), wb(G), wb(B)] };
  }
  function warna(x, W, H, U, st) {
    if (st.gaya === 'asal' && !st.cahaya) return;
    var G = GAYA[st.gaya], im = x.getImageData(0, 0, W, H), p = im.data, L = [[], [], []], asal = st.gaya === 'asal', gm = asal ? 1 : st.gaya === 'cerah' ? U.gm * .88 : U.gm, tam = [G[2], G[2] * .25, -G[2]], k, c, v, i, y, s = G[1];
    for (c = 0; c < 3; c++) for (k = 0; k < 256; k++) { v = asal ? k / 255 : had((k * U.wb[c] - U.lo) / (U.hi - U.lo), 0, 1); v = Math.pow(v, gm * Math.pow(2, -st.cahaya / 50)); if (!asal) v = v * .82 + (v * v * (3 - 2 * v)) * .18; L[c][k] = v * 255 + tam[c] * v; }
    for (i = 0; i < p.length; i += 4) { var r = L[0][p[i]], gg = L[1][p[i + 1]], b = L[2][p[i + 2]]; y = .299 * r + .587 * gg + .114 * b; p[i] = y + (r - y) * s; p[i + 1] = y + (gg - y) * s; p[i + 2] = y + (b - y) * s; }
    x.putImageData(im, 0, 0);
  }
  function bulat(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function teksMuat(x, t, max, px, berat) { do { x.font = berat + ' ' + px + 'px Inter,system-ui,sans-serif'; px -= 2; } while (x.measureText(t).width > max && px > 20); while (x.measureText(t).width > max && t.length > 4) t = t.slice(0, -2) + '…'; return t; }
  function lukis(c, src, U, st, skala) {
    var S = SAIZ[st.saiz], W = Math.round(S[1] * skala), H = Math.round(S[2] * skala), x = c.getContext('2d', { willReadFrequently: true }); c.width = W; c.height = H;
    var z = Math.max(W / src.width, H / src.height) * (st.muat ? Math.min(W / src.width, H / src.height) / Math.max(W / src.width, H / src.height) : 1) * st.zum, w = src.width * z, h = src.height * z;
    if (w < W - 1 || h < H - 1) {   /* gambar penuh: latar diisi dengan gambar yang sama, dikaburkan (kecilkan → besarkan, serasi semua telefon) */
      var k = d.createElement('canvas'); k.width = 24; k.height = Math.max(2, Math.round(24 * H / W)); var q = Math.max(k.width / src.width, k.height / src.height), kx = k.getContext('2d'); kx.drawImage(src, (k.width - src.width * q) / 2, (k.height - src.height * q) / 2, src.width * q, src.height * q);
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(k, -W * .05, -H * .05, W * 1.1, H * 1.1); x.fillStyle = 'rgba(255,255,255,.28)'; x.fillRect(0, 0, W, H);
    }
    var mx = Math.max(0, (w - W) / 2), my = Math.max(0, (h - H) / 2); st.ox = had(st.ox, -1, 1); st.oy = had(st.oy, -1, 1); st._m = [mx, my, W, H];
    x.imageSmoothingQuality = 'high'; x.drawImage(src, (W - w) / 2 + st.ox * mx, (H - h) / 2 + st.oy * my, w, h);
    if (!st.lihatAsal) warna(x, W, H, U, st); else return;
    var B = BING[st.bingkai][1], e = B ? W * .032 : 0;
    if (B) { x.save(); x.beginPath(); x.rect(0, 0, W, H); x.fillStyle = B; var r = W * .045; x.moveTo(e + r, e); x.arcTo(W - e, e, W - e, H - e, r); x.arcTo(W - e, H - e, e, H - e, r); x.arcTo(e, H - e, e, e, r); x.arcTo(e, e, W - e, e, r); x.closePath(); x.fill('evenodd'); x.restore(); }
    var nm = st.nama.trim(), sb = st.sub.trim(), pad = e + W * .05;
    if (nm || sb) {
      var g0 = x.createLinearGradient(0, H * .62, 0, H - e); g0.addColorStop(0, 'rgba(20,4,6,0)'); g0.addColorStop(1, 'rgba(20,4,6,.82)'); x.save(); bulat(x, e, e, W - 2 * e, H - 2 * e, B ? W * .045 : 1); x.clip(); x.fillStyle = g0; x.fillRect(0, H * .62, W, H * .38); x.restore();
      x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; x.textAlign = 'left'; var by = H - pad, lebar = W - 2 * pad;
      if (sb) { var t2 = teksMuat(x, sb, st.logo ? lebar * .62 : lebar, W * .036, 600); x.fillText(t2, pad, by); by -= W * .056; }
      if (nm) { var t1 = teksMuat(x, nm, !sb && st.logo ? lebar * .62 : lebar, W * .068, 900); x.fillText(t1, pad, by); }
    }
    if (st.logo) { var t = 'MYRIDERKU', f = W * .026; x.font = '900 ' + f + 'px Inter,system-ui,sans-serif'; var tw = x.measureText(t).width, bx = W - pad - tw - f * 1.3, yy = H - pad - f * 1.15; bulat(x, bx, yy, tw + f * 1.3, f * 1.9, f * .95); x.fillStyle = 'rgba(255,255,255,.94)'; x.fill(); x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = '#1D1517'; x.fillText('MY', bx + f * .65, yy + f); var a = x.measureText('MY').width; x.fillStyle = '#C4101F'; x.fillText('RIDER', bx + f * .65 + a, yy + f); a += x.measureText('RIDER').width; x.fillStyle = '#1D1517'; x.fillText('KU', bx + f * .65 + a, yy + f); }
  }
  function cip(nama, obj, cur) { return '<div class="gc-c" role="group" data-g="' + nama + '">' + Object.keys(obj).map(function (k) { return '<button type="button" data-v="' + k + '" aria-pressed="' + (k === cur) + '">' + obj[k][0] + '</button>'; }).join('') + '</div>'; }
  function pasang(el, o) {
    css(); o = o || {}; var st = { gaya: 'auto', saiz: 'satu', bingkai: 'tiada', cahaya: 0, zum: 1, ox: 0, oy: 0, muat: false, nama: '', sub: '', logo: !o.guna }, src = null, U = null, raf = 0;
    el.innerHTML = '<div class="gc"><label class="gc-pick"><i aria-hidden="true">📸</i><b>Pilih gambar</b><span>Dari galeri atau kamera. Gambar kekal dalam telefon anda.</span><input type="file" accept="image/*" aria-label="Pilih gambar"></label><div data-e hidden>'
      + '<canvas aria-label="Pratonton gambar"></canvas><p class="gc-t">Seret gambar untuk ubah kedudukan</p>'
      + '<span class="gc-l">Gaya</span>' + cip('gaya', GAYA, st.gaya) + (o.guna ? '' : '<span class="gc-l">Untuk kegunaan</span>' + cip('saiz', SAIZ, st.saiz))
      + '<div class="gc-2"><label class="gc-l">Cahaya<input type="range" data-n="cahaya" min="-35" max="35" value="0"></label><label class="gc-l">Besarkan<input type="range" data-n="zum" min="1" max="2.5" step="0.02" value="1"></label></div>'
      + '<label class="gc-k"><input type="checkbox" data-n="muat">Nampak seluruh gambar</label>'
      + (o.guna ? '' : '<span class="gc-l">Bingkai</span>' + cip('bingkai', BING, st.bingkai) + '<label class="gc-l">Nama barang atau kedai (pilihan)<input type="text" data-n="nama" maxlength="32" placeholder="Contoh: NASI KERABU"></label><label class="gc-l">Satu ayat ringkas (pilihan)<input type="text" data-n="sub" maxlength="46" placeholder="Contoh: Dimasak setiap pagi"></label><label class="gc-k"><input type="checkbox" data-n="logo" checked>Letak tanda kecil MYRIDERKU</label>')
      + (o.guna ? '<button type="button" class="gc-b" data-a="guna">Guna gambar ini</button>' : '<button type="button" class="gc-b" data-a="kongsi">Kongsi gambar</button><button type="button" class="gc-b p" data-a="simpan">Simpan dalam telefon</button>')
      + '<button type="button" class="gc-b p" data-a="asal">Tekan & tahan: lihat gambar asal</button><button type="button" class="gc-b p" data-a="lain">Pilih gambar lain</button></div><p class="gc-m" role="status"></p></div>';
    var q = function (s) { return el.querySelector(s); }, c = q('canvas'), m = q('.gc-m'), inp = q('input[type=file]'), kata = function (t, e) { m.textContent = t || ''; m.className = 'gc-m' + (e ? ' e' : ''); };
    var cat = function () { if (raf || !src) return; raf = requestAnimationFrame(function () { raf = 0; lukis(c, src, U, st, .5); }); };
    var ambil = function (f) { kata('Sekejap ya…'); return muat(f).then(function (s) { src = s; U = ukur(s); st.ox = st.oy = 0; st.zum = 1; q('[data-n=zum]').value = 1; q('.gc-pick').hidden = true; q('.gc-pick').style.display = 'none'; q('[data-e]').hidden = false; kata(''); cat(); }).catch(function (e) { kata(e.message, true); }); };
    inp.onchange = function () { var f = inp.files && inp.files[0]; if (f) ambil(f); inp.value = ''; };
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.v) { var k = b.parentNode.dataset.g; st[k] = b.dataset.v; [].forEach.call(b.parentNode.children, function (y) { y.setAttribute('aria-pressed', y === b); }); return cat(); }
      if (b.dataset.a === 'lain') return inp.click();
      if (/guna|kongsi|simpan/.test(b.dataset.a || '')) siap(b.dataset.a, b);
    });
    el.addEventListener('input', function (e) { var n = e.target.dataset && e.target.dataset.n; if (!n) return; st[n] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'range' ? +e.target.value : e.target.value; if (n === 'nama') st.nama = st.nama.toLocaleUpperCase('ms'); cat(); });
    var ba = q('[data-a=asal]'), tk = function (v) { return function () { if (st.lihatAsal !== v) { st.lihatAsal = v; cat(); } }; };
    ba.addEventListener('pointerdown', tk(true)); ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { ba.addEventListener(n, tk(false)); }); ba.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    var P = null; c.addEventListener('pointerdown', function (e) { P = [e.clientX, e.clientY, st.ox, st.oy]; try { c.setPointerCapture(e.pointerId); } catch (_) {} });
    c.addEventListener('pointermove', function (e) { if (!P || !st._m) return; var r = c.getBoundingClientRect(), f = st._m[2] / r.width; if (st._m[0]) st.ox = P[2] + (e.clientX - P[0]) * f / st._m[0]; if (st._m[1]) st.oy = P[3] + (e.clientY - P[1]) * f / st._m[1]; cat(); });
    ['pointerup', 'pointercancel'].forEach(function (n) { c.addEventListener(n, function () { P = null; }); });
    function siap(a, b) {
      if (!src) return; b.disabled = true; st.lihatAsal = false;
      var k = d.createElement('canvas'); lukis(k, src, U, st, 1);
      k.toBlob(function (bl) {
        b.disabled = false; if (!bl) return kata('Gambar belum dapat disimpan. Cuba sekali lagi ya 🤍', true);
        var nm = 'myriderku-' + Date.now() + '.jpg', f = null; try { f = new File([bl], nm, { type: 'image/jpeg' }); } catch (_) {}
        if (a === 'guna') return f ? o.guna(f) : kata('Telefon ini belum menyokong cara ini. Guna Alat Percuma dan simpan gambar dahulu ya.', true);
        var simpan = function () { var u = URL.createObjectURL(bl), l = d.createElement('a'); l.href = u; l.download = nm; d.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 20000); kata('Disimpan. Cantik! Sekarang kongsikan kepada pelanggan anda 🤍'); };
        if (a === 'kongsi' && f && navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f] }).then(function () { kata('Terima kasih kerana berkongsi 🤍'); }).catch(function (e) { if (!e || e.name !== 'AbortError') simpan(); });
        simpan();
      }, 'image/jpeg', .9);
    }
    return { ambil: ambil, st: st };
  }
  function open(o) {
    css(); o = o || {}; var v = d.createElement('div'), lama = d.documentElement.style.overflow; v.className = 'gc-ov'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', 'Cantikkan gambar');
    v.innerHTML = '<div><div class="gc-h"><span>✨ Cantikkan gambar</span><button type="button" aria-label="Tutup">✕</button></div><div data-b></div></div>'; d.body.appendChild(v); d.documentElement.style.overflow = 'hidden';
    var tutup = function () { if (!v.parentNode) return; v.remove(); d.documentElement.style.overflow = lama; d.removeEventListener('keydown', esc); }, esc = function (e) { if (e.key === 'Escape') tutup(); }; d.addEventListener('keydown', esc);
    v.querySelector('.gc-h button').onclick = tutup; var A = pasang(v.querySelector('[data-b]'), { guna: o.guna ? function (f) { tutup(); o.guna(f); } : null }); A.tutup = tutup; return A;
  }
  /* Butang di tempat muat naik sedia ada: hasil dimasukkan ke input yang sama, jadi semakan, mampatan dan muat naik asal terus digunakan */
  function butang(i) {
    if (!i || i.dataset.gc || typeof DataTransfer !== 'function') return; i.dataset.gc = 1; css();
    var b = d.createElement('button'); b.type = 'button'; b.className = 'gc-bt'; b.textContent = '✨ Gambar gelap? Cantikkan dahulu';
    b.onclick = function () { open({ guna: function (f) { try { var t = new DataTransfer(); t.items.add(f); if (i.multiple) [].slice.call(i.files || [], 0, 2).forEach(function (y) { t.items.add(y); }); i.files = t.files; i.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) { } } }); };
    var baris = i.closest('.cmp-row'); (baris || i).insertAdjacentElement('afterend', b);
  }
  function cari() { [].forEach.call(d.querySelectorAll('#mi[type=file],#fImg[type=file],#iI[type=file],#cImg[type=file]'), butang); }
  g.MRKGambar = { pasang: pasang, open: open, butang: butang, _ukur: ukur };
  var mula = function () { cari(); if (g.MutationObserver && !d.body.dataset.tanpaCari) { var t = 0; new MutationObserver(function () { if (t) return; t = setTimeout(function () { t = 0; cari(); }, 250); }).observe(d.body, { childList: true, subtree: true }); } };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', mula); else mula();
})(window, document);
