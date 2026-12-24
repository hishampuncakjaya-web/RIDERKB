/* 🎞️ Video Kilat (Dis 2026) — video promosi 1 ketik, dijana DALAM telefon pengguna (kos sifar: tiada AI berbayar, tiada pelayan, tiada storan).
   Pilih 0–5 gambar sebenar → format 9:16 / 16:9 → durasi 5/8/10/15 s → 🎬 Jana → Kongsi / Simpan.
   Tiada harga dipaparkan. Suis Admin: videoKilat (lalai MATI). API: MRKVidKilat.open({role, title, sub, url}) */
(function (g, d) {
  'use strict';
  if (g.MRKVidKilat) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var DEF = {
    rider: { t: 'Jom jadi Rider MYRIDERKU', s: 'Kerja ikut masa sendiri · Bayaran terus ke wallet', em: '🛵' },
    vendor: { t: 'Kedai kami kini di MYRIDERKU', s: 'Tempah dalam app · Dihantar terus ke rumah', em: '🏪' },
    customer: { t: 'Pesan apa saja di MYRIDERKU', s: 'Makanan, barang & penghantaran tempatan', em: '🛍️' }
  };
  var CSS = '.vk-ov{position:fixed;inset:0;z-index:2147480100;background:rgba(15,27,61,.55);display:flex;align-items:flex-end;justify-content:center}'
    + '.vk-s{background:#fff;color:#0F1B3D;width:100%;max-width:520px;max-height:92vh;overflow-y:auto;border-radius:22px 22px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom));font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}'
    + '.vk-h{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}.vk-h b{font-size:19px}.vk-x{border:0;background:#F1F3F7;width:38px;height:38px;border-radius:12px;font-size:18px;color:#0F1B3D}'
    + '.vk-p{margin:0 0 12px;color:#55607A;font-size:13.5px}.vk-l{display:block;font-weight:800;font-size:13px;margin:14px 0 6px;color:#0F1B3D}'
    + '.vk-ph{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}.vk-ph div{aspect-ratio:1;border-radius:12px;background:#F1F3F7 center/cover;border:1.5px dashed #C9D0DD;display:flex;align-items:center;justify-content:center;font-size:20px;color:#8A93A8;position:relative}'
    + '.vk-ph div.on{border-style:solid;border-color:#E8333F}.vk-ph i{position:absolute;top:-6px;right:-6px;width:20px;height:20px;border-radius:50%;background:#0F1B3D;color:#fff;font:700 12px/20px system-ui;text-align:center;font-style:normal}'
    + '.vk-ch{display:flex;gap:6px;flex-wrap:wrap}.vk-ch button{border:1.5px solid #D9DEE8;background:#fff;color:#0F1B3D;border-radius:999px;padding:8px 14px;font-weight:700;font-size:14px}.vk-ch button.on{background:#0F1B3D;border-color:#0F1B3D;color:#fff}'
    + '.vk-in{width:100%;box-sizing:border-box;border:1.5px solid #D9DEE8;border-radius:12px;padding:10px 12px;font:inherit;color:#0F1B3D;background:#fff}'
    + '.vk-go{width:100%;margin-top:16px;border:0;border-radius:14px;padding:15px;font:800 16px system-ui;color:#fff;background:linear-gradient(135deg,#E8333F,#B3122A)}.vk-go:disabled{opacity:.6}'
    + '.vk-m{margin-top:8px;font-size:13px;color:#55607A;min-height:18px}.vk-v{width:100%;margin-top:12px;border-radius:14px;background:#000;max-height:52vh}'
    + '.vk-a{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.vk-a button,.vk-a a{border:1.5px solid #0F1B3D;background:#fff;color:#0F1B3D;border-radius:12px;padding:12px;font-weight:800;font-size:14px;text-align:center;text-decoration:none}'
    + '.vk-a .pri{background:#0F1B3D;color:#fff}.vk-n{font-size:12px;color:#7A849A;margin-top:10px}';
  var pickType = function () {
    if (!g.MediaRecorder || !MediaRecorder.isTypeSupported) return null;
    var L = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    for (var i = 0; i < L.length; i++) if (MediaRecorder.isTypeSupported(L[i])) return L[i];
    return null;
  };
  var loadImg = function (f) { return new Promise(function (ok) { var u = URL.createObjectURL(f), im = new Image(); im.onload = function () { ok({ im: im, u: u }); }; im.onerror = function () { URL.revokeObjectURL(u); ok(null); }; im.src = u; }); };
  var wrap = function (x, t, maxW) { var w = String(t).split(/\s+/), out = [], l = ''; w.forEach(function (k) { var q = l ? l + ' ' + k : k; if (l && x.measureText(q).width > maxW) { out.push(l); l = k; } else l = q; }); if (l) out.push(l); return out.slice(0, 3); };

  /* Lukis & rakam video. o: {imgs:[Image], ar:'916'|'169', dur:s, title, sub, url, em} → Promise<Blob> */
  function render(o, onProg) {
    return new Promise(function (ok, bad) {
      var type = pickType(); if (!type) return bad(new Error('Telefon ini tidak menyokong rakaman video. Cuba kemas kini Chrome.'));
      var V = o.ar === '169', W = V ? 1280 : 720, H = V ? 720 : 1280, c = d.createElement('canvas'); c.width = W; c.height = H;
      var x = c.getContext('2d'), F = ' system-ui,-apple-system,"Segoe UI",Roboto,sans-serif', imgs = o.imgs || [], T = o.dur, n = Math.max(1, imgs.length);
      var qr = null; try { if (g.qrcode && o.url) { qr = g.qrcode(0, 'M'); qr.addData(String(o.url)); qr.make(); } } catch (e) { qr = null; }
      var ease = function (p) { p = Math.max(0, Math.min(1, p)); return 1 - Math.pow(1 - p, 3); };
      var cover = function (im, z, dx, dy) { var s = Math.max(W / im.width, H / im.height) * z, w = im.width * s, h = im.height * s; x.drawImage(im, (W - w) / 2 + dx, (H - h) / 2 + dy, w, h); };
      var ctaT = Math.max(1.6, Math.min(3, T * .3)), bodyT = T - ctaT, seg = bodyT / n;
      var frame = function (t) {
        // latar: gambar (Ken Burns + resap silang) atau gradien jenama
        if (imgs.length) {
          var i = Math.min(n - 1, Math.floor(Math.min(t, bodyT - .001) / seg)), lt = t - i * seg;
          var draw = function (k, l) { var im = imgs[k], z = 1.04 + .1 * (l / seg), dir = k % 2 ? -1 : 1; cover(im, z, dir * 18 * (l / seg), -10 * (l / seg)); };
          draw(i, Math.min(lt, seg));
          if (i + 1 < n && lt > seg - .45) { x.save(); x.globalAlpha = ease((lt - (seg - .45)) / .45); draw(i + 1, 0); x.restore(); }
          var gr = x.createLinearGradient(0, H * .45, 0, H); gr.addColorStop(0, 'rgba(15,27,61,0)'); gr.addColorStop(1, 'rgba(15,27,61,.88)'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
        } else {
          var gb = x.createLinearGradient(0, 0, W * .4, H); gb.addColorStop(0, '#E8333F'); gb.addColorStop(.6, '#8E0F24'); gb.addColorStop(1, '#0F1B3D'); x.fillStyle = gb; x.fillRect(0, 0, W, H);
          x.save(); x.globalAlpha = .12; x.fillStyle = '#fff'; for (var k = 0; k < 14; k++) { var yy = ((k * 173 + t * (40 + k * 9)) % (H + 200)) - 100; x.beginPath(); x.arc((k * 97) % W, H - yy, 14 + (k % 5) * 12, 0, 7); x.fill(); } x.restore();
          x.font = (V ? 170 : 220) + 'px' + F; x.textAlign = 'center'; x.textBaseline = 'middle'; var bz = 1 + .06 * Math.sin(t * 3); x.save(); x.translate(W / 2, H * (V ? .36 : .34)); x.scale(bz, bz); x.fillText(o.em || '🛵', 0, 0); x.restore();
        }
        // jenama di atas
        x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.fillStyle = 'rgba(15,27,61,.55)'; var bw = V ? 290 : 300; x.beginPath(); x.roundRect ? x.roundRect(28, 28, bw, 64, 32) : x.rect(28, 28, bw, 64); x.fill();
        x.fillStyle = '#fff'; x.font = '900 34px' + F; x.fillText('MYRIDERKU', 56, 72);
        // tajuk & sub (masuk perlahan)
        var a = ease(t / .7), fs = V ? 58 : 62; x.save(); x.globalAlpha = t < bodyT ? a : Math.max(0, 1 - (t - bodyT) / .4); x.translate(0, (1 - a) * 40);
        x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '900 ' + fs + 'px' + F; x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 16;
        var ls = wrap(x, o.title, W - 100), y0 = H * (V ? .66 : .7) - (ls.length - 1) * fs * .6;
        ls.forEach(function (l, j) { x.fillText(l, W / 2, y0 + j * fs * 1.18); });
        x.font = '700 ' + (V ? 30 : 32) + 'px' + F; x.fillStyle = '#FFD7A8'; wrap(x, o.sub, W - 120).forEach(function (l, j) { x.fillText(l, W / 2, y0 + ls.length * fs * 1.18 + 18 + j * 40); });
        x.restore();
        // CTA: QR / pautan
        if (t >= bodyT) {
          var p = ease((t - bodyT) / .5); x.save(); x.globalAlpha = p; x.fillStyle = 'rgba(15,27,61,.9)'; x.fillRect(0, 0, W, H); x.textAlign = 'center'; x.fillStyle = '#fff';
          var qs = V ? 300 : 360, qy = V ? 120 : H * .26;
          if (qr) { var m = qr.getModuleCount(), cs = qs / (m + 4), qx = W / 2 - qs / 2; x.fillStyle = '#fff'; x.fillRect(qx, qy, qs, qs); x.fillStyle = '#0F1B3D'; for (var r = 0; r < m; r++) for (var cc = 0; cc < m; cc++) if (qr.isDark(r, cc)) x.fillRect(qx + (cc + 2) * cs, qy + (r + 2) * cs, Math.ceil(cs), Math.ceil(cs)); }
          var ty = qr ? qy + qs + 80 : H * .45; x.fillStyle = '#fff'; x.font = '900 ' + (V ? 54 : 60) + 'px' + F; x.fillText(qr ? 'Imbas & pesan sekarang' : 'Cari MYRIDERKU', W / 2, ty);
          x.font = '700 30px' + F; x.fillStyle = '#FFD7A8'; x.fillText(o.url ? String(o.url).replace(/^https?:\/\//, '').slice(0, 42) : 'riderkb-fe7e1.web.app', W / 2, ty + 56);
          x.restore();
        }
      };
      var st = c.captureStream ? c.captureStream(30) : null; if (!st) return bad(new Error('Rakaman video tidak disokong pada pelayar ini.'));
      var rec, chunks = []; try { rec = new MediaRecorder(st, { mimeType: type, videoBitsPerSecond: V ? 3500000 : 3000000 }); } catch (e) { return bad(e); }
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = function () { st.getTracks().forEach(function (k) { k.stop(); }); ok(new Blob(chunks, { type: type.split(';')[0] })); };
      frame(0); rec.start(250);
      var t0 = performance.now(), last = -1;
      (function loop(now) { var t = (now - t0) / 1000; if (t >= T) { frame(T); setTimeout(function () { rec.stop(); }, 120); return; } frame(t); var pc = Math.floor(t / T * 100); if (pc !== last) { last = pc; onProg && onProg(pc); } requestAnimationFrame(loop); })(t0);
    });
  }

  function open(o0) {
    o0 = o0 || {}; var role = DEF[o0.role] ? o0.role : 'customer', df = DEF[role];
    if (!d.getElementById('vkCss')) { var s = d.createElement('style'); s.id = 'vkCss'; s.textContent = CSS; d.head.appendChild(s); }
    var st = { imgs: [], ar: '916', dur: 8, url: o0.url || null }, blobUrl = null;
    var ov = d.createElement('div'); ov.className = 'vk-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = '<div class="vk-s"><div class="vk-h"><b>🎞️ Video Kilat</b><button type="button" class="vk-x" aria-label="Tutup">✕</button></div>'
      + '<p class="vk-p">Siap dalam beberapa saat — terus kongsi ke WhatsApp Status, TikTok atau Reels. Percuma, dijana dalam telefon anda.</p>'
      + '<label class="vk-l">1. Gambar (pilihan, sehingga 5)</label><div class="vk-ph" id="vkPh"></div><input type="file" id="vkF" accept="image/*" multiple hidden>'
      + '<label class="vk-l">2. Format</label><div class="vk-ch" id="vkAr"><button type="button" data-v="916" class="on">📱 9:16 Status/Reels</button><button type="button" data-v="169">🖥️ 16:9 Facebook</button></div>'
      + '<label class="vk-l">3. Durasi</label><div class="vk-ch" id="vkDu"><button type="button" data-v="5">5s</button><button type="button" data-v="8" class="on">8s</button><button type="button" data-v="10">10s</button><button type="button" data-v="15">15s</button></div>'
      + '<label class="vk-l" for="vkT">Tajuk</label><input class="vk-in" id="vkT" maxlength="60">'
      + '<label class="vk-l" for="vkS">Ayat kecil</label><input class="vk-in" id="vkS" maxlength="80">'
      + '<button type="button" class="vk-go" id="vkGo">🎬 Jana Video</button><div class="vk-m" id="vkM" aria-live="polite"></div><div id="vkOut"></div>'
      + '<p class="vk-n">Gunakan gambar milik anda sendiri. Semak video sebelum dikongsi; perkongsian dibuat melalui akaun anda sendiri.</p></div>';
    d.body.appendChild(ov); d.documentElement.style.overflow = 'hidden';
    var $ = function (id) { return ov.querySelector('#' + id); }, msg = function (t) { $('vkM').textContent = t || ''; };
    $('vkT').value = o0.title || df.t; $('vkS').value = o0.sub || df.s;
    var drawPh = function () { var h = ''; for (var i = 0; i < 5; i++) { var im = st.imgs[i]; h += im ? '<div class="on" data-i="' + i + '" style="background-image:url(' + im.u + ')"><i>✕</i></div>' : '<div data-add="1">' + (i === st.imgs.length ? '＋' : '') + '</div>'; } $('vkPh').innerHTML = h; };
    drawPh();
    $('vkPh').onclick = function (e) { var t = e.target.closest('[data-i]'); if (t) { var k = +t.getAttribute('data-i'); URL.revokeObjectURL(st.imgs[k].u); st.imgs.splice(k, 1); drawPh(); return; } if (st.imgs.length < 5) $('vkF').click(); };
    $('vkF').onchange = function () { var fs = [].slice.call(this.files || [], 0, 5 - st.imgs.length); this.value = ''; Promise.all(fs.map(loadImg)).then(function (a) { a.forEach(function (r) { if (r) st.imgs.push(r); }); drawPh(); }); };
    var chips = function (id, key, num) { $(id).onclick = function (e) { var b = e.target.closest('[data-v]'); if (!b) return; [].forEach.call(this.children, function (c) { c.classList.toggle('on', c === b); }); st[key] = num ? +b.getAttribute('data-v') : b.getAttribute('data-v'); }; };
    chips('vkAr', 'ar'); chips('vkDu', 'dur', true);
    var close = function () { st.imgs.forEach(function (r) { URL.revokeObjectURL(r.u); }); if (blobUrl) URL.revokeObjectURL(blobUrl); ov.remove(); d.documentElement.style.overflow = ''; };
    ov.querySelector('.vk-x').onclick = close; ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    var urlP = st.url ? Promise.resolve(st.url) : (g.MYRIDERKU_V81 && MYRIDERKU_V81.pembimbingDashboard ? MYRIDERKU_V81.pembimbingDashboard().then(function (r) { return r && r.data && r.data.url || null; }).catch(function () { return null; }) : Promise.resolve(null));
    var qrP = function () { if (g.qrcode) return Promise.resolve(); return new Promise(function (ok) { var s = d.createElement('script'); s.src = '/qrcode.js'; s.onload = s.onerror = function () { ok(); }; d.head.appendChild(s); }); };
    $('vkGo').onclick = function () {
      var b = this; b.disabled = true; $('vkOut').innerHTML = ''; msg('Menyediakan…');
      Promise.all([urlP, qrP()]).then(function (r) {
        return render({ imgs: st.imgs.map(function (k) { return k.im; }), ar: st.ar, dur: st.dur, title: $('vkT').value.trim() || df.t, sub: $('vkS').value.trim(), url: r[0], em: df.em }, function (pc) { msg('🎬 Merakam video… ' + pc + '% (jangan tutup skrin)'); });
      }).then(function (blob) {
        if (blobUrl) URL.revokeObjectURL(blobUrl); blobUrl = URL.createObjectURL(blob);
        var ext = /mp4/.test(blob.type) ? 'mp4' : 'webm', name = 'myriderku-video-' + Date.now() + '.' + ext, file = null;
        try { file = new File([blob], name, { type: blob.type }); } catch (e) {}
        var canShare = !!(file && navigator.canShare && navigator.canShare({ files: [file] }));
        $('vkOut').innerHTML = '<video class="vk-v" src="' + blobUrl + '" controls playsinline loop autoplay muted></video><div class="vk-a">'
          + (canShare ? '<button type="button" class="pri" id="vkSh">↗ Kongsi</button>' : '') + '<a id="vkDl" href="' + blobUrl + '" download="' + esc(name) + '"' + (canShare ? '' : ' class="pri" style="grid-column:1/-1"') + '>⬇ Simpan video</a></div>';
        if (canShare) $('vkSh').onclick = function () { navigator.share({ files: [file], text: ($('vkT').value.trim() || df.t) }).catch(function () {}); };
        msg('✅ Siap (' + ext.toUpperCase() + ', ' + Math.max(1, Math.round(blob.size / 1024)) + ' KB).');
        try { $('vkOut').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
      }).catch(function (e) { msg('⚠️ ' + (e && e.message || 'Video tidak dapat dijana.')); }).then(function () { b.disabled = false; });
    };
  }
  g.MRKVidKilat = { open: open, render: render, supported: function () { return !!pickType(); } };
})(window, document);
