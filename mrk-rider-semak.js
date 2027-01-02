/* 📸 Semakan Rider: tanda barang sebelum ambil; tengok gambar dahulu (guna / ambil semula) dengan amaran gambar kabur.
   Semua di telefon Rider — tiada data tambahan dihantar, tiada kos. Amaran sahaja: Rider sentiasa boleh teruskan. */
(function (g) {
  var tanda = {};                      // {orderId: {indeks: true}} — disimpan dalam telefon supaya kekal bila app dibuka semula
  try { tanda = JSON.parse(localStorage.getItem('mrk-semak') || '{}') || {}; } catch (_) { tanda = {}; }
  function simpan() { try { var k = Object.keys(tanda); while (k.length > 30) delete tanda[k.shift()]; localStorage.setItem('mrk-semak', JSON.stringify(tanda)); } catch (_) {} }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function barang(o) { return Object.values((o && o.mkItems) || {}).filter(function (x) { return x && x.n; }); }
  function baki(o) { var t = tanda[o.k] || {}; return barang(o).filter(function (_, i) { return !t[i]; }).length; }

  function senarai(o, boleh) {
    var a = barang(o); if (!a.length) return '';
    var t = tanda[o.k] || {};
    return a.map(function (x, i) {
      var isi = '<span style="min-width:34px">' + (+x.q || 0) + ' ×</span><span>' + esc(x.n) + (x.pl ? '<br><small>🎨 ' + esc(x.pl) + '</small>' : '') + '</span>';
      return boleh ? '<label style="display:flex;gap:10px;align-items:center;padding:7px 0;font-weight:700;cursor:pointer"><input type="checkbox" data-semak="' + esc(o.k) + '" data-i="' + i + '"' + (t[i] ? ' checked' : '') + ' style="width:24px;height:24px;flex:0 0 24px;margin:0">' + isi + '</label>'
        : '<div style="display:flex;gap:10px;padding:3px 0;font-weight:700">' + isi + '</div>';
    }).join('');
  }
  if (g.document) g.document.addEventListener('change', function (e) {
    var c = e.target; if (!c || !c.getAttribute || !c.getAttribute('data-semak')) return;
    var k = c.getAttribute('data-semak'); (tanda[k] = tanda[k] || {})[c.getAttribute('data-i')] = c.checked; simpan();
  });

  /* Ketajaman = varians Laplacian pada gambar kecil; ambil petak PALING tajam (plastik/jalan yang rata tidak dikira kabur
     selagi ada satu bahagian yang jelas, contohnya resit atau tulisan nombor order). */
  function ketajaman(img) {
    var w = 360, h = Math.max(1, Math.round(img.height * w / img.width)), cv = document.createElement('canvas');
    cv.width = w; cv.height = h; var cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, w, h);
    var d = cx.getImageData(0, 0, w, h).data, g0 = new Float32Array(w * h), i;
    for (i = 0; i < w * h; i++) g0[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
    var best = 0, N = 4;
    for (var ty = 0; ty < N; ty++) for (var tx = 0; tx < N; tx++) {
      var s = 0, s2 = 0, n = 0;
      for (var y = Math.max(1, Math.floor(ty * h / N)); y < Math.min(h - 1, Math.floor((ty + 1) * h / N)); y++)
        for (var x = Math.max(1, Math.floor(tx * w / N)); x < Math.min(w - 1, Math.floor((tx + 1) * w / N)); x++) {
          var p = y * w + x, l = 4 * g0[p] - g0[p - 1] - g0[p + 1] - g0[p - w] - g0[p + w]; s += l; s2 += l * l; n++;
        }
      if (n) best = Math.max(best, s2 / n - (s / n) * (s / n));
    }
    return best;
  }
  var HAD = 60;

  /** Tunjuk gambar dahulu. Pulang Promise: true = guna, 'semula' = ambil semula, false = batal. */
  function semakGambar(dataUrl, jenis) {
    return new Promise(function (ok) {
      var old = document.getElementById('mrkSemak'); if (old) old.remove();
      var w = document.createElement('div'); w.id = 'mrkSemak';
      w.style.cssText = 'position:fixed;inset:0;z-index:9500;background:rgba(8,6,12,.93);color:#fff;display:flex;flex-direction:column;padding:14px 14px calc(14px + env(safe-area-inset-bottom));gap:10px;font-family:system-ui,sans-serif';
      var btn = 'border:0;border-radius:14px;padding:15px;font:inherit;font-weight:900;font-size:16px;cursor:pointer;';
      w.innerHTML = '<b style="font-size:17px">' + (jenis === 'P' ? '📦 Nombor order dan bungkusan nampak jelas?' : '🏠 Barang dan tempat serahan nampak jelas?') + '</b>' +
        '<small style="opacity:.85">' + (jenis === 'P' ? 'Tiada resit? Tulis nombor order pada plastik 🤍' : 'Elakkan wajah orang dalam gambar 🤍') + '</small>' +
        '<img alt="Gambar yang baru diambil" style="flex:1;min-height:0;object-fit:contain;width:100%;border-radius:14px;background:#000">' +
        '<div data-kabur hidden style="background:#FFF3CD;color:#5C3B00;border-radius:12px;padding:10px 12px;font-weight:800">Gambar nampak kabur. Ambil sekali lagi ya, supaya ia boleh jadi bukti anda 🤍</div>' +
        '<div style="display:flex;gap:8px"><button type="button" data-v="semula" style="' + btn + 'flex:1;background:#fff;color:#111">📷 Ambil semula</button>' +
        '<button type="button" data-v="guna" style="' + btn + 'flex:1;background:#12A150;color:#fff">✅ Guna gambar ini</button></div>' +
        '<button type="button" data-v="batal" style="background:none;border:0;color:#fff;opacity:.8;font:inherit;padding:6px">Batal</button>';
      var im = w.querySelector('img');
      im.onload = function () { try { if (ketajaman(im) < HAD) { w.querySelector('[data-kabur]').hidden = false; w.querySelector('[data-v="guna"]').textContent = 'Guna juga'; } } catch (_) {} };
      im.src = dataUrl;
      w.addEventListener('click', function (e) {
        var b = e.target.closest('[data-v]'); if (!b) return; var v = b.getAttribute('data-v'); w.remove();
        ok(v === 'guna' ? true : v === 'semula' ? 'semula' : false);
      });
      document.body.appendChild(w);
    });
  }
  g.MRKSemak = { senarai: senarai, baki: baki, gambar: semakGambar, ketajaman: ketajaman, HAD: HAD };
})(window);
