/* MYRIDERKU — 📱 Kad QR Saya: stiker, poster A5 & wallpaper telefon dengan QR rujukan peribadi.
   Dijana dalam telefon (canvas + qrcode.js) — tiada servis luar, tiada kos. QR → /r/KOD?q=v|c|r (imbasan dikira; kod rujukan dibawa)
   → qr.html (halaman Hook → Masalah → Penyelesaian → CTA). Tiada angka atau janji pendapatan rekaan dalam reka bentuk. */
(function (W, d) {
  'use strict';
  var T = {
    v: { tag: 'UNTUK PENIAGA', ic: '🏪', h: ['Kedai anda boleh', 'terima pesanan dari', 'rumah pelanggan.'], s: 'Daftar percuma · Rider tempatan menghantar', cta: 'IMBAS · DAFTAR KEDAI', bg: ['#4A0B13', '#9B0D1B'] },
    c: { tag: 'UNTUK PELANGGAN', ic: '🍔', h: ['Lapar?', 'Malas keluar?'], s: 'Kedai tempatan hantar terus ke pintu anda', cta: 'IMBAS · PESAN SEKARANG', bg: ['#D3122A', '#F97316'] },
    r: { tag: 'UNTUK RIDER', ic: '🛵', h: ['Ada motor?', 'Jana pendapatan', 'ikut masa anda.'], s: 'Hantar pesanan kedai di kawasan anda', cta: 'IMBAS · DAFTAR RIDER', bg: ['#101828', '#344054'] }
  };
  /* 🎲 Ayat bertukar (Hook → manfaat) supaya tidak membosankan — semua benar, tiada angka/janji rekaan. */
  var V = {
    v: [[['Kedai anda boleh', 'terima pesanan dari', 'rumah pelanggan.'], 'Daftar percuma · Rider tempatan menghantar'], [['Pelanggan malas keluar?', 'Biar kedai anda', 'yang datang.'], 'Rider tempatan hantar pesanan kedai anda'],
      [['Jualan tak perlu', 'tunggu pelanggan', 'singgah.'], 'Buka kedai dalam app · Daftar percuma'], [['Kedai sedap macam ni', 'patut ada dalam', 'MYRIDERKU.'], 'Daftar percuma · Rider tempatan hantar']],
    c: [[['Lapar?', 'Malas keluar?'], 'Kedai tempatan hantar terus ke pintu anda'], [['Hujan? Panas?', 'Sesak?'], 'Pesan dari kedai berdekatan · Rider tempatan hantar'],
      [['Makan sedap', 'tanpa cari parking.'], 'Pilih kedai, pesan, jejak rider sampai'], [['Sokong kedai', 'kawasan sendiri.'], 'Setiap pesanan bantu peniaga & rider tempatan']],
    r: [[['Ada motor?', 'Jana pendapatan', 'ikut masa anda.'], 'Hantar pesanan kedai di kawasan anda'], [['Masa lapang?', 'Jadikan', 'pendapatan.'], 'Tekan Sedia bila lapang · Rehat bila mahu'],
      [['Kenal jalan', 'kawasan sendiri?'], 'Jadi rider tempatan MYRIDERKU'], [['Bos diri', 'sendiri.'], 'Pilih masa sendiri · Upah direkod dalam app']]
  }, vi = { v: Math.floor(Math.random() * 20), c: Math.floor(Math.random() * 20), r: Math.floor(Math.random() * 20) };
  /* Problem → Agitate → Relatable (poster & wallpaper; stiker terlalu kecil, ayat penuh dihantar bersama gambar) */
  var AG = { v: ['Ada yang mahu beli, tapi tak sempat datang. Akhirnya terlepas. Ramai peniaga rasa begini.', 'Hujan, jalan sunyi, barang sudah siap. Yang terlepas hari ini tidak kembali. Kita semua pernah lalui.'],
    c: ['Tahan lapar, sedar-sedar kedai sudah tutup. Kita semua pernah lalui.', 'Basah, penat, balik pun lewat. Masa untuk keluarga hilang begitu sahaja. Kita semua pernah lalui.', 'Beratur dan mencari parking, masa rehat pun habis. Ramai yang rasa begini.', 'Kedai kecil boleh hilang bila kita terlupa singgah. Kita semua sibuk, bukan sengaja.'],
    r: ['Esok, esok, sedar-sedar setahun berlalu. Masa tidak boleh dibeli semula. Ramai yang rasa begini.', 'Motor ada, masa ada, tapi peluang berlalu. Rasa takut mencuba itu biasa, anda tak keseorangan.'] };
  function balut(x, s, maks) { var L = ['']; String(s).split(' ').forEach(function (q) { var t = (L[L.length - 1] + ' ' + q).trim(); if (x.measureText(t).width > maks) L.push(q); else L[L.length - 1] = t; }); return L; }
  var F = { stiker: [1080, 1080, 'Stiker'], poster: [1240, 1748, 'Poster A5'], wall: [1080, 2340, 'Wallpaper'] };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function link(o, t) { var a = String(o.apiB || '').replace(/\/$/, ''); return a ? a + '/r/' + encodeURIComponent(o.code) + '?q=' + t : String(o.landing || location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + '/') + 'qr.html?t=' + t + '&ref=' + encodeURIComponent(o.code); }
  function rr(x, X, y, w, h, r) { x.beginPath(); x.moveTo(X + r, y); x.arcTo(X + w, y, X + w, y + h, r); x.arcTo(X + w, y + h, X, y + h, r); x.arcTo(X, y + h, X, y, r); x.arcTo(X, y, X + w, y, r); x.closePath(); }
  function draw(t, f, o) {
    var D = Object.assign({}, T[t], { h: V[t][vi[t] % V[t].length][0], s: V[t][vi[t] % V[t].length][1] }), S = F[f], w = S[0], h = S[1], c = d.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d'), u = w / 1080;
    var BG = [D.bg, ['#3F1580', '#0A0318'], ['#065F3A', '#02120B'], ['#12307F', '#030817'], ['#8F2C06', '#2A0C02']][vi[t] % 5];   // warna turut bertukar (🎲)
    var g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, BG[0]); g.addColorStop(1, BG[1]); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.globalAlpha = .08; x.fillStyle = '#fff'; for (var i = 0; i < 6; i++) { x.beginPath(); x.arc(w * (i % 2 ? .9 : .1), h * (i / 6), 160 * u, 0, 7); x.fill(); } x.globalAlpha = 1;
    var F0 = 'Inter,system-ui,-apple-system,Segoe UI,sans-serif', cx = w / 2, top = f === 'wall' ? h * .2 : f === 'poster' ? 110 * u : 70 * u;
    x.textAlign = 'center'; x.fillStyle = '#E9B949'; x.font = '900 ' + 40 * u + 'px ' + F0; x.fillText('MYRIDERKU', cx, top);
    x.fillStyle = 'rgba(255,255,255,.85)'; x.font = '800 ' + 26 * u + 'px ' + F0; x.fillText(D.tag, cx, top + 44 * u);
    var hs = f === 'stiker' ? 58 : f === 'wall' ? 84 : 72, y = top + (f === 'stiker' ? 120 : 190) * u;
    if (f !== 'stiker') { x.font = 120 * u + 'px ' + F0; x.fillText(D.ic, cx, y); y += 130 * u; }
    x.fillStyle = '#fff'; x.font = '900 ' + hs * u + 'px ' + F0; D.h.forEach(function (l) { x.fillText(l, cx, y); y += hs * 1.15 * u; });
    if (f !== 'stiker') { x.fillStyle = '#FFE3C2'; x.font = '600 ' + 31 * u + 'px ' + F0; balut(x, AG[t][vi[t] % AG[t].length], w - 200 * u).forEach(function (l) { x.fillText(l, cx, y); y += 42 * u; }); y += 12 * u; }
    x.fillStyle = '#fff'; x.font = '800 ' + 30 * u + 'px ' + F0; x.fillText(D.s, cx, y + 6 * u);
    var q = W.qrcode(0, 'M'); q.addData(link(o, t)); q.make(); var n = q.getModuleCount();
    var qs = f === 'stiker' ? 390 * u : Math.min((f === 'poster' ? 620 : 680) * u, h - y - (f === 'poster' ? 350 : 420) * u);
    if (f !== 'stiker') qs *= .86; qs = Math.floor(qs / n) * n;   // petak tepat pada piksel supaya semua kamera boleh membaca
    var qy = f === 'stiker' ? h - qs - 240 * u : y + 70 * u, qx = cx - qs / 2, pad = 28 * u; qx = Math.round(qx); qy = Math.round(qy); pad = Math.max(pad, 4 * qs / n); if (f !== 'stiker') qy = Math.round(y + 34 * u + pad);
    x.fillStyle = '#fff'; rr(x, qx - pad, qy - pad, qs + 2 * pad, qs + 2 * pad, 36 * u); x.fill();
    var cell = qs / n; x.fillStyle = '#101828'; for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect(qx + k * cell, qy + r * cell, Math.ceil(cell), Math.ceil(cell));
    var by = qy + qs + pad + 34 * u, bw = Math.min(w - 120 * u, 720 * u), bh = 96 * u;
    x.fillStyle = '#E9B949'; rr(x, cx - bw / 2, by, bw, bh, bh / 2); x.fill(); x.fillStyle = '#4A0B13'; x.font = '900 ' + 38 * u + 'px ' + F0; x.fillText(D.cta, cx, by + bh * .64);
    x.fillStyle = 'rgba(255,255,255,.8)'; x.font = '700 ' + 26 * u + 'px ' + F0; x.fillText('Kod jemputan: ' + o.code, cx, by + bh + 50 * u);
    return c;
  }
  function open(o) {
    if (!W.qrcode || !o || !o.code) return;
    var st = o.stats || {}, t = 'c', f = 'stiker';
    var m = d.createElement('div'); m.id = 'kqM';
    m.innerHTML = '<style>#kqM{position:fixed;inset:0;z-index:9999;background:rgba(16,24,40,.6);display:flex;align-items:flex-end;justify-content:center}#kqM .bx{background:#fff;width:100%;max-width:560px;max-height:94vh;overflow:auto;border-radius:22px 22px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom))}'
      + '#kqM h3{margin:0 0 4px;font-size:19px}#kqM .sg{display:flex;gap:6px;margin:10px 0}#kqM .sg button{flex:1;border:1px solid #EAECF0;background:#fff;border-radius:12px;padding:9px 4px;font:inherit;font-weight:800;font-size:13px}#kqM .sg button.on{background:#4A0B13;color:#fff;border-color:#4A0B13}'
      + '#kqM .pv{display:flex;justify-content:center;background:#F2F4F7;border-radius:16px;padding:10px}#kqM .pv img{max-width:100%;max-height:46vh;border-radius:10px;box-shadow:0 6px 18px rgba(0,0,0,.15)}#kqM .ac{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:10px}'
      + '#kqM .ac a,#kqM .ac button{display:flex;align-items:center;justify-content:center;min-height:46px;border-radius:12px;border:0;font:inherit;font-weight:800;font-size:13.5px;text-decoration:none;background:#F2F4F7;color:#101828}#kqM .ac .p{background:linear-gradient(135deg,#D3122A,#F97316);color:#fff}'
      + '#kqM .st{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:12px;text-align:center}#kqM .st div{background:#FBF3EC;border-radius:12px;padding:8px;font-size:11.5px;color:#5b6678}#kqM .st b{display:block;font-size:20px;color:#9B0D1B}#kqM .nt{font-size:12px;color:#5b6678;margin-top:10px;line-height:1.45}</style>'
      + '<div class="bx" role="dialog" aria-modal="true" aria-label="Kad QR Saya"><h3>📱 Kad QR Saya</h3><div style="font-size:13px;color:#5b6678">Tunjuk, tampal atau jadikan wallpaper. Setiap imbasan & pendaftaran dikira untuk anda.</div>'
      + '<div class="sg" id="kqT"><button data-t="v">🏪 Peniaga</button><button data-t="c">🍔 Pelanggan</button><button data-t="r">🛵 Rider</button></div>'
      + '<div class="sg" id="kqF"><button data-f="stiker">🏷️ Stiker</button><button data-f="poster">📄 Poster A5</button><button data-f="wall">📱 Wallpaper</button></div>'
      + '<div class="pv"><img id="kqI" alt="Kad QR"></div><button type="button" id="kqV" style="width:100%;margin-top:10px;min-height:42px;border-radius:12px;border:1px dashed #F97316;background:#FFF7ED;color:#9A3412;font:inherit;font-weight:800">🎲 Ayat lain</button><div class="ac"><a id="kqD" class="p" download>⬇️ Simpan</a><button type="button" id="kqS">📤 Kongsi</button><button type="button" id="kqP">🖨️ Cetak</button></div>'
      + '<div class="st"><div><b>' + (+st.v || 0) + '</b>imbasan peniaga</div><div><b>' + (+st.c || 0) + '</b>imbasan pelanggan</div><div><b>' + (+st.r || 0) + '</b>imbasan rider</div></div>'
      + '<div class="nt">⚠️ <b>Minta izin pemilik kedai</b> sebelum menampal stiker atau poster di premis mereka. Jangan tampal di harta awam. Wallpaper: simpan gambar → Tetapan → Hiasan latar → skrin kunci, supaya QR sentiasa sedia ditunjuk.</div>'
      + '<button type="button" data-x="1" style="margin-top:12px;width:100%;min-height:46px;border-radius:12px;border:1px solid #EAECF0;background:#fff;font:inherit;font-weight:800">Tutup</button></div>';
    d.body.appendChild(m);
    var $ = function (i) { return m.querySelector('#' + i); }, cur = null;
    function paint() {
      [].forEach.call($('kqT').children, function (b) { b.classList.toggle('on', b.dataset.t === t); });
      [].forEach.call($('kqF').children, function (b) { b.classList.toggle('on', b.dataset.f === f); });
      cur = draw(t, f, o); var u = cur.toDataURL('image/png'); $('kqI').src = u; $('kqD').href = u; $('kqD').download = 'myriderku-' + f + '-' + t + '-' + o.code + '.png';
    }
    $('kqT').onclick = function (e) { var b = e.target.closest('[data-t]'); if (b) { t = b.dataset.t; paint(); } };
    $('kqV').onclick = function () { vi[t]++; paint(); };
    $('kqF').onclick = function (e) { var b = e.target.closest('[data-f]'); if (b) { f = b.dataset.f; paint(); } };
    var K = null; if (W.MRKKadSedia) W.MRKKadSedia().then(function (k) { K = k; }, function () {});
    var ayat = function () { return K ? K.ayat(K.kisah({ v: 'kedai', c: 'pelanggan', r: 'rider' }[t]), link(o, t)) : T[t].h.join(' ') + ' ' + T[t].s + '\n👉 ' + link(o, t); };
    $('kqS').onclick = function () {
      cur.toBlob(function (bl) {
        var file = new File([bl], 'myriderku-' + t + '.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], text: ayat() }).catch(function () {});
        else if (navigator.share) navigator.share({ title: 'MYRIDERKU', text: ayat() }).catch(function () {});
        else $('kqD').click();
      }, 'image/png');
    };
    $('kqP').onclick = function () {
      var w = W.open('', '_blank'); if (!w) return $('kqD').click();
      var mm = f === 'stiker' ? 'width:90mm' : f === 'poster' ? 'width:148mm' : 'height:180mm';
      w.document.write('<!doctype html><title>Cetak MYRIDERKU</title><style>@page{margin:8mm}body{margin:0;display:flex;justify-content:center}img{' + mm + '}</style><img src="' + $('kqI').src + '" onload="setTimeout(function(){print()},300)">'); w.document.close();
    };
    m.onclick = function (e) { if (e.target === m || e.target.dataset.x) m.remove(); };
    paint();
  }
  W.MRKKadQR = { open: open, draw: draw, link: link };
})(window, document);
