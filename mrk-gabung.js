/* MRKGabung — gabung klip video (cth. 2 klip 8 saat dari Google Flow) + kad akhir QR MYRIDERKU, dalam telefon.
   Tiada pelayan, tiada kos. Bunyi asal klip dikekalkan. Hasil MP4/WebM dibaiki tempohnya (MRKVidFix) supaya penuh di WhatsApp. */
(function (g, d) {
  'use strict';
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pickType = function (aud) { if (!g.MediaRecorder || !MediaRecorder.isTypeSupported) return null; var L = (aud ? ['video/mp4;codecs=avc1,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus'] : []).concat(['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp8', 'video/webm']); for (var i = 0; i < L.length; i++) if (MediaRecorder.isTypeSupported(L[i])) return L[i]; return null; };
  var LOGO = null, loadLogo = function () { return LOGO ? Promise.resolve() : new Promise(function (ok) { var im = new Image(); im.onload = function () { LOGO = im; ok(); }; im.onerror = function () { ok(); }; im.src = '/myriderku-logo-w.png'; }); };
  var loadQR = function () { return g.qrcode ? Promise.resolve() : new Promise(function (ok) { var s = d.createElement('script'); s.src = '/qrcode.js'; s.onload = s.onerror = function () { ok(); }; d.head.appendChild(s); }); };
  var wrap = function (x, t, mw) { var w = String(t || '').split(/\s+/), out = [], l = ''; w.forEach(function (k) { var q = l ? l + ' ' + k : k; if (l && x.measureText(q).width > mw) { out.push(l); l = k; } else l = q; }); if (l) out.push(l); return out.slice(0, 3); };

  /* files: senarai File video; o: {url, cta, endSec}; onProg(teks) */
  function join(files, o, ac, onProg) {
    return Promise.all([loadQR(), loadLogo()]).then(function () { return new Promise(function (ok, bad) {
      var withA = !!(ac && ac.createMediaStreamDestination), type = pickType(withA); if (!type) return bad(new Error('Telefon ini tidak menyokong rakaman video.'));
      var W = 720, H = 1280, c = d.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d'), F = ' system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
      var dest = withA ? ac.createMediaStreamDestination() : null, endT = o.endSec || 3, qr = null;
      try { if (g.qrcode && o.url) { qr = g.qrcode(0, 'M'); qr.addData(String(o.url)); qr.make(); } } catch (e) { qr = null; }
      var vids = files.map(function (f) { var v = d.createElement('video'); v.src = URL.createObjectURL(f); v.playsInline = true; v.preload = 'auto'; v.setAttribute('playsinline', ''); if (withA) { try { ac.createMediaElementSource(v).connect(dest); } catch (e) {} } else v.muted = true; return v; });
      var cover = function (v) { var vw = v.videoWidth || W, vh = v.videoHeight || H, r = Math.max(W / vw, H / vh); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.drawImage(v, (W - vw * r) / 2, (H - vh * r) / 2, vw * r, vh * r); };
      /* 🔒 Logo rasmi MYRIDERKU dikunci di atas setiap klip (AI tidak melukis logo — kita letak logo sebenar) */
      var mark = function () { var lw = 250, lh = LOGO ? lw * LOGO.height / LOGO.width : 40; x.save(); x.fillStyle = 'rgba(19,33,60,.72)'; x.beginPath(); if (x.roundRect) x.roundRect(28, 34, lw + 36, lh + 26, 18); else x.rect(28, 34, lw + 36, lh + 26); x.fill();
        if (LOGO) x.drawImage(LOGO, 46, 47, lw, lh); else { x.fillStyle = '#fff'; x.font = '900 34px' + F; x.textAlign = 'left'; x.fillText('MYRIDERKU', 46, 80); } x.restore(); };
      var endCard = function (p) {
        var gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#13213C'); gr.addColorStop(1, '#7A0A16'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
        x.globalAlpha = Math.min(1, p * 3); x.textAlign = 'center'; x.fillStyle = '#fff'; if (LOGO) { var ew = 460, eh = ew * LOGO.height / LOGO.width; x.drawImage(LOGO, (W - ew) / 2, 120, ew, eh); } else { x.font = '900 46px' + F; x.fillText('MYRIDERKU', W / 2, 170); }
        x.font = '900 44px' + F; wrap(x, o.cta || 'Imbas & pesan sekarang', W - 100).forEach(function (l, i) { x.fillText(l, W / 2, 290 + i * 56); });
        var qs = 400, qx = (W - qs) / 2, qy = 470; x.fillStyle = '#fff'; x.fillRect(qx - 24, qy - 24, qs + 48, qs + 48);
        if (qr) { var n = qr.getModuleCount(), cl = qs / n; x.fillStyle = '#111'; for (var r = 0; r < n; r++) for (var cc = 0; cc < n; cc++) if (qr.isDark(r, cc)) x.fillRect(qx + cc * cl, qy + r * cl, Math.ceil(cl), Math.ceil(cl)); }
        x.fillStyle = '#FFD7A8'; var ut = String(o.url || '').replace(/^https?:\/\//, '').slice(0, 70), fz = 28; x.font = '800 ' + fz + 'px' + F; while (x.measureText(ut).width > W - 60 && fz > 16) { fz -= 2; x.font = '800 ' + fz + 'px' + F; } x.fillText(ut, W / 2, qy + qs + 90);
        x.fillStyle = '#fff'; x.font = '700 26px' + F; x.fillText('Penghantaran & kedai tempatan', W / 2, H - 90); x.globalAlpha = 1;
      };
      var tracks = c.captureStream(30).getVideoTracks(); if (dest) tracks = tracks.concat(dest.stream.getAudioTracks());
      var ms = new MediaStream(tracks), rec, chunks = [], t0 = 0, raf = null, iv = null;
      try { rec = new MediaRecorder(ms, { mimeType: type, videoBitsPerSecond: 3500000 }); } catch (e) { return bad(e); }
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = function () { clearInterval(iv); ms.getTracks().forEach(function (k) { k.stop(); }); vids.forEach(function (v) { URL.revokeObjectURL(v.src); }); try { ac && ac.close(); } catch (e) {}
        var bl = new Blob(chunks, { type: type.split(';')[0] }); if (!bl.size) return bad(new Error('Video kosong.'));
        (g.MRKVidFix ? g.MRKVidFix.fix(bl, (performance.now() - t0) / 1000) : Promise.resolve(bl)).then(ok); };
      var i = 0, cur = null;
      var next = function () {
        if (i >= vids.length) { cur = null; var e0 = performance.now(); onProg && onProg('Kad akhir QR…'); iv = setInterval(function () { var p = (performance.now() - e0) / 1000; endCard(p / endT); if (p >= endT + .15) { clearInterval(iv); rec.state === 'recording' && rec.stop(); } }, 33); return; }
        cur = vids[i]; onProg && onProg('Menggabung klip ' + (i + 1) + ' / ' + vids.length + '… (jangan tutup skrin)');
        cur.onended = function () { i++; next(); }; cur.onerror = function () { i++; next(); };
        cur.currentTime = 0; var pr = cur.play(); if (pr && pr.catch) pr.catch(function () { i++; next(); });
      };
      var draw = function () { if (cur && cur.readyState >= 2) { cover(cur); mark(); } raf = rec.state === 'recording' ? setTimeout(draw, 33) : null; };
      Promise.all(vids.map(function (v) { return new Promise(function (r) { if (v.readyState >= 1) return r(); v.onloadedmetadata = function () { r(); }; v.onerror = function () { r(); }; setTimeout(r, 6000); }); })).then(function () {
        (ac && ac.resume ? ac.resume() : Promise.resolve()).catch(function () {}).then(function () { rec.start(500); t0 = performance.now(); draw(); next(); });
      });
    }); });
  }

  function open(o0) {
    o0 = o0 || {}; var files = [], blobUrl = null;
    var ov = d.createElement('div'); ov.className = 'gb-ov'; ov.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(13,20,40,.55);display:flex;align-items:flex-end;justify-content:center';
    ov.innerHTML = '<div style="background:#fff;width:100%;max-width:520px;max-height:92vh;overflow:auto;border-radius:22px 22px 0 0;padding:18px 16px 26px;color:#0F1B3D;font:15px system-ui,sans-serif">'
      + '<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:18px">🎞️ Gabung klip + QR</b><button type="button" data-x style="width:36px;height:36px;border-radius:50%;border:0;background:#F1F3F7;font-size:18px">✕</button></div>'
      + '<p style="color:#5B6478;font-size:13.5px">Pilih semua klip yang dimuat turun dari Google Flow (boleh pilih sekali gus). App menyusun ikut masa muat turun — Babak 1 dahulu; tekan ✕ untuk buang jika salah. App akan menyambungnya dan menambah kad akhir dengan QR pautan anda.</p>'
      + '<input type="file" accept="video/*" multiple hidden data-f><button type="button" data-p style="width:100%;padding:14px;border-radius:14px;border:2px dashed #1D4ED8;background:#EFF6FF;color:#1D4ED8;font-weight:800">➕ Pilih klip video</button>'
      + '<div data-l style="margin:10px 0"></div><button type="button" data-g disabled style="width:100%;padding:14px;border-radius:14px;border:0;background:#13213C;color:#fff;font-weight:900;font-size:16px">🎬 Gabung sekarang</button>'
      + '<div data-m style="margin-top:8px;font-weight:700;color:#1D4ED8" aria-live="polite"></div><div data-o></div></div>';
    d.body.appendChild(ov); var H0 = d.documentElement.style.overflow; d.documentElement.style.overflow = 'hidden';
    var q = function (k) { return ov.querySelector('[data-' + k + ']'); }, msg = function (t) { q('m').textContent = t || ''; };
    var close = function () { if (blobUrl) URL.revokeObjectURL(blobUrl); ov.remove(); d.documentElement.style.overflow = H0; };
    q('x').onclick = close; ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    var draw = function () { q('l').innerHTML = files.map(function (f, i) { return '<div style="display:flex;justify-content:space-between;padding:8px 10px;background:#F6F7FB;border-radius:10px;margin-top:6px"><span>' + (i + 1) + '. ' + esc(f.name.slice(0, 34)) + '</span><button type="button" data-r="' + i + '" style="border:0;background:none;color:#C73448;font-weight:900">✕</button></div>'; }).join(''); q('g').disabled = !files.length; };
    q('p').onclick = function () { q('f').click(); };
    q('f').onchange = function () { [].slice.call(this.files || []).forEach(function (f) { if (/^video\//.test(f.type) && files.length < 4) files.push(f); }); files.sort(function (a, b) { return (a.lastModified || 0) - (b.lastModified || 0); }); this.value = ''; draw(); };   // susun ikut masa muat turun (Babak 1 dahulu)
    q('l').onclick = function (e) { var b = e.target.closest('[data-r]'); if (b) { files.splice(+b.getAttribute('data-r'), 1); draw(); } };
    q('g').onclick = function () {
      var b = this; b.disabled = true; q('o').innerHTML = '';
      var AC = g.AudioContext || g.webkitAudioContext, ac = null; try { ac = AC ? new AC() : null; } catch (e) { ac = null; }   // dicipta semasa ketikan (syarat bunyi)
      join(files, { url: o0.url, cta: o0.cta }, ac, msg).then(function (bl) {
        blobUrl = URL.createObjectURL(bl); var ext = /mp4/.test(bl.type) ? 'mp4' : 'webm', f = typeof File === 'function' ? new File([bl], 'myriderku-video.' + ext, { type: bl.type }) : null, can = !!(f && navigator.canShare && navigator.canShare({ files: [f] }));
        q('o').innerHTML = '<video src="' + blobUrl + '" controls playsinline style="width:100%;max-height:60vh;border-radius:14px;background:#000;margin-top:10px"></video>'
          + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">' + (can ? '<button type="button" data-s style="padding:12px;border-radius:12px;border:0;background:#D3122A;color:#fff;font-weight:800">↗ Kongsi</button>' : '') + '<a download="myriderku-video.' + ext + '" href="' + blobUrl + '" style="padding:12px;border-radius:12px;border:2px solid #13213C;color:#13213C;font-weight:800;text-align:center;text-decoration:none">💾 Simpan</a></div>';
        if (q('s')) q('s').onclick = function () { if (g.MRKKesan) g.MRKKesan.shared(); var k = o0.kap || ''; if (k) { try { navigator.clipboard.writeText(k).catch(function () {}); } catch (e) {} if (q('m')) q('m').textContent = '✔ Kapsyen & hashtag disalin — tampal di ruangan kapsyen (Add description).'; } navigator.share(k ? { files: [f], text: k } : { files: [f] }).catch(function () {}); };
        msg('✅ Siap (' + ext.toUpperCase() + ', ' + Math.round(bl.size / 1024) + ' KB).');
      }).catch(function (e) { msg('Tidak dapat digabung: ' + (e && e.message || 'cuba lagi')); }).then(function () { b.disabled = false; });
    };
  }
  g.MRKGabung = { open: open, join: join };
})(window, document);
