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
  var pickType = function (aud) {
    if (!g.MediaRecorder || !MediaRecorder.isTypeSupported) return null;
    var L = aud ? ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'] : ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    for (var i = 0; i < L.length; i++) if (MediaRecorder.isTypeSupported(L[i])) return L[i];
    return null;
  };
  var loadImg = function (f) { return new Promise(function (ok) { var u = URL.createObjectURL(f), im = new Image(); im.onload = function () { ok({ im: im, u: u }); }; im.onerror = function () { URL.revokeObjectURL(u); ok(null); }; im.src = u; }); };
  var CJ = /[\u3000-\u9fff\uff00-\uffef]/, wrap = function (x, t, maxW) { var w = String(t).match(/[\u3000-\u9fff\uff00-\uffef]|[^\s\u3000-\u9fff\uff00-\uffef]+/g) || [], out = [], l = ''; w.forEach(function (k) { var q = l ? l + (CJ.test(k) || CJ.test(l.slice(-1)) ? '' : ' ') + k : k; if (l && x.measureText(q).width > maxW) { out.push(l); l = k; } else l = q; }); if (l) out.push(l); return out.slice(0, 4); };

  /* 🎵 Muzik latar dijana dalam telefon (Web Audio) — tiada lagu berlesen, tiada kos. mood: ceria | santai | bertenaga */
  function music(ac, dest, mood, T) {
    var M = { ceria: [116, [[60, 64, 67], [67, 71, 74], [69, 72, 76], [65, 69, 72]], 1], santai: [84, [[57, 60, 64], [65, 69, 72], [60, 64, 67], [67, 71, 74]], 0], bertenaga: [128, [[62, 65, 69], [70, 74, 77], [72, 76, 79], [69, 72, 76]], 2] }[mood] || null;
    if (!M) return;
    var bpm = M[0], beat = 60 / bpm, t0 = ac.currentTime + .05, mg = ac.createGain(); mg.gain.value = .0001; mg.connect(dest);
    mg.gain.setValueAtTime(.0001, t0); mg.gain.exponentialRampToValueAtTime(.28, t0 + .4); mg.gain.setValueAtTime(.28, t0 + Math.max(.5, T - .9)); mg.gain.exponentialRampToValueAtTime(.0001, t0 + T);
    var hz = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
    var tone = function (type, f, at, len, vol) { var o = ac.createOscillator(), gg = ac.createGain(); o.type = type; o.frequency.value = f; gg.gain.setValueAtTime(.0001, at); gg.gain.exponentialRampToValueAtTime(vol, at + .03); gg.gain.exponentialRampToValueAtTime(.0001, at + len); o.connect(gg); gg.connect(mg); o.start(at); o.stop(at + len + .05); };
    var nb = ac.createBuffer(1, ac.sampleRate * .08, ac.sampleRate), nd = nb.getChannelData(0); for (var i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * (1 - i / nd.length);
    var hat = function (at) { var s = ac.createBufferSource(), f = ac.createBiquadFilter(), gg = ac.createGain(); s.buffer = nb; f.type = 'highpass'; f.frequency.value = 7000; gg.gain.value = .18; s.connect(f); f.connect(gg); gg.connect(mg); s.start(at); };
    var kick = function (at) { var o = ac.createOscillator(), gg = ac.createGain(); o.frequency.setValueAtTime(140, at); o.frequency.exponentialRampToValueAtTime(45, at + .18); gg.gain.setValueAtTime(.9, at); gg.gain.exponentialRampToValueAtTime(.0001, at + .22); o.connect(gg); gg.connect(mg); o.start(at); o.stop(at + .25); };
    for (var b = 0, at = t0; at < t0 + T; b++, at = t0 + b * beat) {
      var ch = M[1][Math.floor(b / 4) % 4];
      if (b % 4 === 0) { ch.forEach(function (m) { tone('triangle', hz(m), at, beat * 4, .05); }); tone('sine', hz(ch[0] - 24), at, beat * 2, .22); }
      if (b % 4 === 2) tone('sine', hz(ch[0] - 24), at, beat * 2, .18);
      if (M[2] >= 1) { kick(at); hat(at + beat / 2); }
      if (M[2] >= 2 && b % 2) hat(at + beat / 4);
      if (M[2] === 0 && b % 2 === 0) tone('sine', hz(ch[(b / 2) % 3] + 12), at, beat * 1.5, .04);
      else if (M[2] >= 1) tone('square', hz(ch[b % 3] + 12), at + beat / 2, beat * .35, .015);
    }
  }

  /* Lukis & rakam video. o: {imgs:[Image], ar:'916'|'169', dur:s, title, sub, url, em} → Promise<Blob> */
  function render(o, onProg) {
    return new Promise(function (ok, bad) {
      var withA = !!(o.ac && o.mood && o.ac.createMediaStreamDestination), type = pickType(withA); if (!type) return bad(new Error('Telefon ini tidak menyokong rakaman video. Cuba kemas kini Chrome.'));
      var V = o.ar === '169', W = V ? 1280 : 720, H = V ? 720 : 1280, c = d.createElement('canvas'); c.width = W; c.height = H;
      var x = c.getContext('2d'), F = ' system-ui,-apple-system,"Segoe UI",Roboto,sans-serif', imgs = o.imgs || [], T = o.dur, n = Math.max(1, imgs.length);
      var qr = null; try { if (g.qrcode && o.url) { qr = g.qrcode(0, 'M'); qr.addData(String(o.url)); qr.make(); } } catch (e) { qr = null; }
      var ease = function (p) { p = Math.max(0, Math.min(1, p)); return 1 - Math.pow(1 - p, 3); };
      var cover = function (im, z, dx, dy) { var s = Math.max(W / im.width, H / im.height) * z, w = im.width * s, h = im.height * s; x.drawImage(im, (W - w) / 2 + dx, (H - h) / 2 + dy, w, h); };
      /* ✨ Lebih hidup (kos sifar): gambar yang nisbahnya jauh berbeza → latar kabur + produk penuh (tidak terpotong); latar kabur dikira SEKALI sahaja */
      var prep = imgs.map(function (im) { var ra = (im.width / im.height) / (W / H); if (ra > .82 && ra < 1.22) return null;
        try { var b = d.createElement('canvas'); b.width = W / 4; b.height = H / 4; var bx = b.getContext('2d'), s0 = Math.max(b.width / im.width, b.height / im.height) * 1.15; bx.filter = 'blur(6px) brightness(.7) saturate(1.2)'; bx.drawImage(im, (b.width - im.width * s0) / 2, (b.height - im.height * s0) / 2, im.width * s0, im.height * s0); return b; } catch (e) { return null; } });
      var MOVE = [[1.02, 1.14, 0, 0, 0, -12], [1.16, 1.03, 0, 0, 0, 10], [1.08, 1.12, -40, 40, 0, 0], [1.08, 1.12, 40, -40, 0, 0], [1.1, 1.1, 0, 0, 30, -30], [1.04, 1.16, 20, -10, 10, -20]];
      var smooth = function (p) { p = Math.max(0, Math.min(1, p)); return p * p * (3 - 2 * p); };
      var shot = function (k, l) { var im = imgs[k], m = MOVE[k % MOVE.length], p = smooth(l / seg), z = m[0] + (m[1] - m[0]) * p, dx = m[2] + (m[3] - m[2]) * p, dy = m[4] + (m[5] - m[4]) * p, pb = 1 + .012 * Math.max(0, Math.cos(l * Math.PI * 4));   // denyut lembut ikut rentak
        if (prep[k]) { x.drawImage(prep[k], -W * .05, -H * .05, W * 1.1, H * 1.1); var s = Math.min(W * .9 / im.width, H * (V ? .5 : .46) / im.height) * (.96 + .08 * p) * pb, w = im.width * s, h = im.height * s, cx = (W - w) / 2 + dx * .3, cy = H * (V ? .3 : .33) - h / 2 + dy * .3;
          x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 40; x.shadowOffsetY = 18; x.fillStyle = '#000'; x.beginPath(); x.roundRect ? x.roundRect(cx, cy, w, h, 28) : x.rect(cx, cy, w, h); x.fill(); x.restore(); x.save(); x.beginPath(); x.roundRect ? x.roundRect(cx, cy, w, h, 28) : x.rect(cx, cy, w, h); x.clip(); x.drawImage(im, cx, cy, w, h); x.restore(); }
        else cover(im, z * pb, dx, dy); };
      var TRN = ['fade', 'push', 'zoom', 'flash'];
      var SC = o.scenes && (o.scenes.length >= 3 && o.scenes.length <= 5) ? o.scenes : null, NS = SC ? SC.length : 3, TAG = NS === 5 ? ['', 'MASALAH', 'BAYANGKAN', 'KITA SAMA', 'PENYELESAIAN'] : NS === 4 ? ['', '', '', ''] : ['', 'MASALAH', 'PENYELESAIAN'];   // 4 = drama (satu ayat bagi setiap gambar)
      var ctaT = SC ? Math.max(2, T * .25) : Math.max(1.6, Math.min(3, T * .3)), bodyT = T - ctaT, seg = bodyT / n;
      var frame = function (t) {
        // latar: gambar (Ken Burns + resap silang) atau gradien jenama
        if (imgs.length) {
          var i = Math.max(0, Math.min(n - 1, Math.floor(Math.min(Math.max(0, t), bodyT - .001) / seg))), lt = t - i * seg;
          var TD = .5, tp = i + 1 < n && lt > seg - TD ? ease((lt - (seg - TD)) / TD) : 0, tr = TRN[i % TRN.length];
          if (!tp) shot(i, Math.min(lt, seg));
          else if (tr === 'push') { x.save(); x.translate(-W * tp, 0); shot(i, Math.min(lt, seg)); x.restore(); x.save(); x.translate(W * (1 - tp), 0); shot(i + 1, 0); x.restore(); }
          else if (tr === 'zoom') { x.save(); x.translate(W / 2, H / 2); x.scale(1 + tp * .25, 1 + tp * .25); x.translate(-W / 2, -H / 2); shot(i, Math.min(lt, seg)); x.restore(); x.save(); x.globalAlpha = tp; shot(i + 1, 0); x.restore(); }
          else { shot(i, Math.min(lt, seg)); x.save(); x.globalAlpha = tp; shot(i + 1, 0); x.restore(); if (tr === 'flash') { x.save(); x.globalAlpha = Math.max(0, .55 - Math.abs(tp - .5) * 1.1); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.restore(); } }
          // kilauan cahaya menyapu + vignet + warna hangat
          var sw = ((lt / seg) * 1.6 - .3) * (W + H); x.save(); x.globalCompositeOperation = 'lighter'; var sg = x.createLinearGradient(sw - 220, 0, sw + 220, H * .5); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,240,210,.10)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = sg; x.fillRect(0, 0, W, H); x.restore();
          x.save(); x.globalCompositeOperation = 'soft-light'; x.fillStyle = 'rgba(255,170,90,.18)'; x.fillRect(0, 0, W, H); x.restore();
          var vg = x.createRadialGradient(W / 2, H * .45, Math.min(W, H) * .35, W / 2, H * .5, Math.max(W, H) * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
          var gr = x.createLinearGradient(0, H * .45, 0, H); gr.addColorStop(0, 'rgba(15,27,61,0)'); gr.addColorStop(1, 'rgba(15,27,61,.88)'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
        } else {
          var gb = x.createLinearGradient(0, 0, W * .4, H); gb.addColorStop(0, '#E8333F'); gb.addColorStop(.6, '#8E0F24'); gb.addColorStop(1, '#0F1B3D'); x.fillStyle = gb; x.fillRect(0, 0, W, H);
          x.save(); x.globalAlpha = .12; x.fillStyle = '#fff'; for (var k = 0; k < 14; k++) { var yy = ((k * 173 + t * (40 + k * 9)) % (H + 200)) - 100; x.beginPath(); x.arc((k * 97) % W, H - yy, 14 + (k % 5) * 12, 0, 7); x.fill(); } x.restore();
          x.font = (V ? 170 : 220) + 'px' + F; x.textAlign = 'center'; x.textBaseline = 'middle'; var bz = 1 + .06 * Math.sin(t * 3); x.save(); x.translate(W / 2, H * (V ? .36 : .34)); x.scale(bz, bz); x.fillText(o.em || '🛵', 0, 0); x.restore();
        }
        // jenama di atas
        x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.fillStyle = 'rgba(15,27,61,.6)'; var bw = V ? 290 : 300; x.beginPath(); x.roundRect ? x.roundRect(28, 28, bw, 64, 32) : x.rect(28, 28, bw, 64); x.fill();
        if (o.logo && o.logo.width) { var lh2 = 40, lw2 = Math.min(bw - 36, lh2 * o.logo.width / o.logo.height); x.drawImage(o.logo, 28 + (bw - lw2) / 2, 28 + (64 - lw2 * o.logo.height / o.logo.width) / 2, lw2, lw2 * o.logo.height / o.logo.width); }
        else { x.fillStyle = '#fff'; x.font = '900 34px' + F; x.fillText('MYRIDERKU', 56, 72); }
        // tajuk & sub (masuk perlahan) — mod 4 babak: Hook → Masalah → Penyelesaian, setiap satu masuk & keluar
        var fs = V ? 58 : 62, ttl = o.title, sub = o.sub, a, tag = '';
        if (SC) { var sl = bodyT / NS, si = Math.min(NS - 1, Math.floor(Math.min(t, bodyT - .001) / sl)), st2 = t - si * sl; ttl = SC[si]; sub = ''; tag = TAG[si]; a = Math.min(ease(st2 / .45), t < bodyT ? Math.min(1, (sl - st2) / .25 + (si === NS - 1 ? 1 : 0)) : 1); fs = V ? 54 : 58; }
        else a = ease(t / .7);
        x.save(); x.globalAlpha = t < bodyT ? Math.max(0, a) : Math.max(0, 1 - (t - bodyT) / .4); x.translate(0, (1 - Math.min(1, a)) * 40);
        x.textAlign = 'center'; x.font = '900 ' + fs + 'px' + F;
        var ls = wrap(x, ttl, W - 100); while (ls.length > 3 && fs > 40) { fs -= 6; x.font = '900 ' + fs + 'px' + F; ls = wrap(x, ttl, W - 100); }
        var y0 = H * (V ? .64 : .68) - (ls.length - 1) * fs * .6;
        if (tag) { x.font = '900 26px' + F; var tw = x.measureText(tag).width + 40; x.fillStyle = tag === 'MASALAH' || tag === 'BAYANGKAN' ? '#F59E0B' : tag === 'KITA SAMA' ? '#60A5FA' : '#22C55E'; x.beginPath(); x.roundRect ? x.roundRect(W / 2 - tw / 2, y0 - fs - 46, tw, 44, 22) : x.rect(W / 2 - tw / 2, y0 - fs - 46, tw, 44); x.fill(); x.fillStyle = '#0F1B3D'; x.fillText(tag, W / 2, y0 - fs - 15); x.font = '900 ' + fs + 'px' + F; }
        x.fillStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 16;
        var st3 = SC ? (t - Math.min(NS - 1, Math.floor(Math.min(t, bodyT - .001) / (bodyT / NS))) * (bodyT / NS)) : t, wi = 0;   // perkataan muncul satu demi satu (pop lembut)
        ls.forEach(function (l, j) { var ws = l.split(' '), CJK = ws.length < 2, lw = x.measureText(l).width, cx = W / 2 - lw / 2;
          if (CJK || t >= bodyT) { x.fillText(l, W / 2, y0 + j * fs * 1.18); return; }
          x.textAlign = 'left'; ws.forEach(function (w, q) { var pw = ease((st3 - .08 * wi - .05) / .25), ww = x.measureText(w + (q < ws.length - 1 ? ' ' : '')).width; wi++;
            if (pw > 0) { x.save(); x.globalAlpha = x.globalAlpha * Math.min(1, pw); x.translate(cx + ww / 2, y0 + j * fs * 1.18); var sc2 = .7 + .3 * Math.min(1, pw) + .08 * Math.sin(Math.min(1, pw) * Math.PI); x.scale(sc2, sc2); x.fillText(w, -ww / 2, 0); x.restore(); }
            cx += ww; }); x.textAlign = 'center'; });
        if (sub) { x.font = '700 ' + (V ? 30 : 32) + 'px' + F; x.fillStyle = '#FFD7A8'; wrap(x, sub, W - 120).forEach(function (l, j) { x.fillText(l, W / 2, y0 + ls.length * fs * 1.18 + 18 + j * 40); }); }
        x.restore();
        // CTA: QR / pautan
        if (t >= bodyT) {
          var p = ease((t - bodyT) / .5); x.save(); x.globalAlpha = p; x.fillStyle = 'rgba(15,27,61,.9)'; x.fillRect(0, 0, W, H); x.textAlign = 'center'; x.fillStyle = '#fff';
          var qs = V ? 300 : 360, qy = V ? 120 : H * .26;
          if (qr) { var m = qr.getModuleCount(), cs = qs / (m + 4), qx = W / 2 - qs / 2; x.fillStyle = '#fff'; x.fillRect(qx, qy, qs, qs); x.fillStyle = '#0F1B3D'; for (var r = 0; r < m; r++) for (var cc = 0; cc < m; cc++) if (qr.isDark(r, cc)) x.fillRect(qx + (cc + 2) * cs, qy + (r + 2) * cs, Math.ceil(cs), Math.ceil(cs)); }
          var ty = qr ? qy + qs + 80 : H * .45; x.fillStyle = '#fff'; x.font = '900 ' + (V ? 54 : 60) + 'px' + F; var ct = o.cta || (qr ? 'Imbas & pesan sekarang' : 'Cari MYRIDERKU'); if (o.cta) { x.font = '900 ' + (V ? 44 : 48) + 'px' + F; var cl = wrap(x, ct, W - 90); cl.forEach(function (l, j) { x.fillText(l, W / 2, ty + j * 58); }); ty += (cl.length - 1) * 58; } else x.fillText(ct, W / 2, ty);
          x.font = '700 30px' + F; x.fillStyle = '#FFD7A8'; x.fillText(o.url ? String(o.url).replace(/^https?:\/\//, '').slice(0, 42) : 'myriderku.com', W / 2, ty + 56);
          x.restore();
        }
      };
      var st = c.captureStream ? c.captureStream(30) : null; if (!st) return bad(new Error('Rakaman video tidak disokong pada pelayar ini.'));
      var tracks = st.getVideoTracks(); if (withA) { try { var ds = o.ac.createMediaStreamDestination(); music(o.ac, ds, o.mood, T); tracks = tracks.concat(ds.stream.getAudioTracks()); } catch (e) {} }
      var ms = new MediaStream(tracks);
      var rec, chunks = []; try { rec = new MediaRecorder(ms, { mimeType: type, videoBitsPerSecond: V ? 3500000 : 3000000 }); } catch (e) { return bad(e); }
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = function () { ms.getTracks().forEach(function (k) { k.stop(); }); try { o.ac && o.ac.close(); } catch (e) {} var bl = new Blob(chunks, { type: type.split(';')[0] }); (g.MRKVidFix ? g.MRKVidFix.fix(bl, T) : Promise.resolve(bl)).then(ok); };
      frame(0); rec.start(250);
      var t0 = performance.now(), last = -1;
      (function loop() { var t = Math.max(0, (performance.now() - t0) / 1000); if (t >= T) { frame(T); setTimeout(function () { rec.stop(); }, 120); return; } try { frame(t); } catch (e) { try { rec.stop(); } catch (_) {} return bad(e); }   // masa tidak boleh negatif (cap masa rAF telefon boleh lebih awal daripada t0 → indeks gambar -1)
        var pc = Math.floor(t / T * 100); if (pc !== last) { last = pc; onProg && onProg(pc); } requestAnimationFrame(loop); })();
    });
  }

  function potong4(im) { var w = im.naturalWidth / 2, h = im.naturalHeight / 2, t = .025, z = Math.min(1, 1280 / Math.max(w, h)); return [0, 1, 2, 3].map(function (n) { var k = d.createElement('canvas'); k.width = Math.round(w * (1 - 2 * t) * z); k.height = Math.round(h * (1 - 2 * t) * z); k.getContext('2d').drawImage(im, (n % 2 + t) * w, ((n > 1 ? 1 : 0) + t) * h, w * (1 - 2 * t), h * (1 - 2 * t), 0, 0, k.width, k.height); return { im: k, u: k.toDataURL('image/jpeg', .7) }; }); }
  function open(o0) {
    o0 = o0 || {}; var role = DEF[o0.role] ? o0.role : 'customer', df = DEF[role];
    if (!d.getElementById('vkCss')) { var s = d.createElement('style'); s.id = 'vkCss'; s.textContent = CSS; d.head.appendChild(s); }
    var st = { imgs: [], ar: '916', dur: 10, url: o0.url || null, mode: o0.mode || (o0.skrip || g.MRKSkrip ? 'babak' : 'ringkas'), mood: 'ceria' }, blobUrl = null, drama = o0.cerita || null; if (drama) { st.mode = 'drama'; st.dur = 20; st.imgs = (o0.imgs || []).slice(0, 4); }
    var ov = d.createElement('div'); ov.className = 'vk-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = '<div class="vk-s"><div class="vk-h"><b>🎞️ Video Kilat</b><button type="button" class="vk-x" aria-label="Tutup">✕</button></div>'
      + '<p class="vk-p">Siap dalam beberapa saat — terus kongsi ke WhatsApp Status, TikTok atau Reels. Percuma, dijana dalam telefon anda.</p>'
      + '<label class="vk-l">1. Gambar (pilihan, sehingga 5)</label><div class="vk-ph" id="vkPh"></div><button type="button" class="vk-x" id="vkPt" hidden style="width:100%;height:auto;min-height:48px;padding:8px 14px;margin-top:8px;font-weight:800;font-size:14px">▦ Gambar ada 4 panel? Pisahkan jadi 4 babak</button><input type="file" id="vkF" accept="image/*" multiple hidden>'
      + '<label class="vk-l">2. Format</label><div class="vk-ch" id="vkAr"><button type="button" data-v="916" class="on">📱 9:16 Status/Reels</button><button type="button" data-v="169">🖥️ 16:9 Facebook</button></div>'
      + (drama ? '<div id="vkDr"><label class="vk-l">💬 Ayat setiap babak (boleh diubah)</label>' + [0, 1, 2, 3].map(function (i) { return '<input class="vk-in" id="vkD' + i + '" maxlength="90" style="margin-bottom:6px" aria-label="Ayat babak ' + (i + 1) + '" placeholder="Babak ' + (i + 1) + ' (boleh kosong)" value="' + esc(drama[i] || '') + '">'; }).join('') + '</div>' : '')
      + '<label class="vk-l">3. Durasi</label><div class="vk-ch" id="vkDu"><button type="button" data-v="5">5s</button><button type="button" data-v="8">8s</button><button type="button" data-v="10" class="on">10s</button><button type="button" data-v="15">15s</button><button type="button" data-v="20">20s</button></div>'
      + '<label class="vk-l">4. Muzik latar (percuma)</label><div class="vk-ch" id="vkMu"><button type="button" data-v="">🔇 Tiada</button><button type="button" data-v="ceria" class="on">😄 Ceria</button><button type="button" data-v="santai">🌙 Santai</button><button type="button" data-v="bertenaga">⚡ Bertenaga</button></div>'
      + '<label class="vk-l"' + (drama ? ' hidden' : '') + '>5. Jenis video</label><div class="vk-ch" id="vkMo"><button type="button" data-v="babak"' + (st.mode === 'babak' ? ' class="on"' : '') + '>🎬 4 Babak</button><button type="button" data-v="cerita"' + (st.mode === 'cerita' ? ' class="on"' : '') + '>💬 6 Babak (cerita)</button><button type="button" data-v="ringkas"' + (st.mode === 'ringkas' ? ' class="on"' : '') + '>✨ Ringkas</button></div>'
      + '<div id="vkBb"><label class="vk-l" for="vkH">🎣 Hook</label><input class="vk-in" id="vkH" maxlength="80"><label class="vk-l" for="vkMs">😩 Masalah</label><input class="vk-in" id="vkMs" maxlength="90"><div id="vkCr"><label class="vk-l" for="vkAg">😣 Bayangkan (Agitate)</label><input class="vk-in" id="vkAg" maxlength="90"><label class="vk-l" for="vkRl">🤝 Kita sama (Relatable)</label><input class="vk-in" id="vkRl" maxlength="90"></div><label class="vk-l" for="vkPy">✅ Penyelesaian</label><input class="vk-in" id="vkPy" maxlength="110"><label class="vk-l" for="vkC">👉 CTA</label><input class="vk-in" id="vkC" maxlength="70">'
      + (g.MRKSkrip ? '<button type="button" class="vk-x" id="vkRn" style="width:auto;padding:0 14px;margin-top:8px;font-weight:800;font-size:13.5px">🎲 Skrip lain (auto)</button>' : '') + '</div>'
      + '<div id="vkRk"><label class="vk-l" for="vkT">Tajuk</label><input class="vk-in" id="vkT" maxlength="60">'
      + '<label class="vk-l" for="vkS">Ayat kecil</label><input class="vk-in" id="vkS" maxlength="80"></div>'
      + '<button type="button" class="vk-go" id="vkGo">🎬 Jana Video</button><div class="vk-m" id="vkM" aria-live="polite"></div><div id="vkOut"></div>'
      + '<p class="vk-n">Gunakan gambar milik anda sendiri. Semak video sebelum dikongsi; perkongsian dibuat melalui akaun anda sendiri.</p></div>';
    d.body.appendChild(ov); d.documentElement.style.overflow = 'hidden';
    var $ = function (id) { return ov.querySelector('#' + id); }, msg = function (t) { $('vkM').textContent = t || ''; };
    $('vkT').value = o0.title || df.t; $('vkS').value = o0.sub || df.s;
    var KAT = { rider: 'rider', vendor: 'makanan', customer: 'app' };
    var fill = function (sk) { if (!sk) return; $('vkH').value = sk.hook || ''; $('vkMs').value = sk.masalah || ''; $('vkPy').value = sk.sol || ''; $('vkC').value = sk.cta || ''; $('vkAg').value = sk.agit || ''; $('vkRl').value = sk.rel || ''; };
    var auto = function () { if (g.MRKSkrip) fill(g.MRKSkrip.build({ kat: o0.kat || KAT[role], nama: o0.nama || '', lang: o0.lang }).s); };
    if (o0.skrip) fill(o0.skrip); else auto(); if (drama) { $('vkC').value = o0.cta || 'Cari kami di MYRIDERKU ya!'; $('vkMo').style.display = 'none'; [].forEach.call($('vkDu').children, function (c) { c.classList.toggle('on', c.getAttribute('data-v') === '20'); }); }
    if ($('vkRn')) $('vkRn').onclick = auto;
    var modeUi = function () { var bb = st.mode !== 'ringkas'; $('vkBb').style.display = bb ? '' : 'none'; $('vkRk').style.display = bb ? 'none' : ''; $('vkCr').style.display = st.mode === 'cerita' ? '' : 'none'; };
    modeUi(); if (drama) $('vkBb').style.display = $('vkRk').style.display = 'none';
    var drawPh = function () { var h = ''; for (var i = 0; i < 5; i++) { var im = st.imgs[i]; h += im ? '<div class="on" data-i="' + i + '" style="background-image:url(' + im.u + ')"><i>✕</i></div>' : '<div data-add="1">' + (i === st.imgs.length ? '＋' : '') + '</div>'; } $('vkPh').innerHTML = h; $('vkPt').style.display = !drama && st.imgs.length === 1 ? '' : 'none'; };
    $('vkPt').hidden = false; drawPh();
    /* ▦ Papan cerita 2x2 (cth. daripada Gemini): dipotong kepada 4, kemudian dibuka semula sebagai drama dengan satu ayat bagi setiap babak */
    $('vkPt').onclick = function () { var P; try { P = potong4(st.imgs[0].im); } catch (e) { return msg('Gambar ini belum dapat dipisahkan. Cuba pilih dari galeri ya 🤍'); } var o = {}; for (var k in o0) o[k] = o0[k]; o.cerita = ['', '', '', '']; o.imgs = P; o.imgUrl = null; o.autoGo = false; close(); open(o); };
    if (o0.imgUrl) { var im0 = new Image(); im0.crossOrigin = 'anonymous'; im0.onload = function () { st.imgs.unshift({ im: im0, u: o0.imgUrl }); drawPh(); }; im0.src = o0.imgUrl; }   // gambar produk dipilih (Cloudinary, CORS)
    $('vkPh').onclick = function (e) { var t = e.target.closest('[data-i]'); if (t) { var k = +t.getAttribute('data-i'); if (/^blob:/.test(st.imgs[k].u)) URL.revokeObjectURL(st.imgs[k].u); st.imgs.splice(k, 1); drawPh(); return; } if (st.imgs.length < 5) $('vkF').click(); };
    $('vkF').onchange = function () { var fs = [].slice.call(this.files || [], 0, 5 - st.imgs.length); this.value = ''; Promise.all(fs.map(loadImg)).then(function (a) { a.forEach(function (r) { if (r) st.imgs.push(r); }); drawPh(); }); };
    var chips = function (id, key, num) { $(id).onclick = function (e) { var b = e.target.closest('[data-v]'); if (!b) return; [].forEach.call(this.children, function (c) { c.classList.toggle('on', c === b); }); st[key] = num ? +b.getAttribute('data-v') : b.getAttribute('data-v'); }; };
    chips('vkAr', 'ar'); chips('vkDu', 'dur', true); chips('vkMu', 'mood'); chips('vkMo', 'mode'); $('vkMo').addEventListener('click', modeUi);
    var close = function () { st.imgs.forEach(function (r) { if (/^blob:/.test(r.u)) URL.revokeObjectURL(r.u); }); if (blobUrl) URL.revokeObjectURL(blobUrl); ov.remove(); d.documentElement.style.overflow = ''; };
    ov.querySelector('.vk-x').onclick = close; ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    var urlP = st.url ? Promise.resolve(st.url) : (g.MYRIDERKU_V81 && MYRIDERKU_V81.pembimbingDashboard ? MYRIDERKU_V81.pembimbingDashboard().then(function (r) { return r && r.data && r.data.url || null; }).catch(function () { return null; }) : Promise.resolve(null));
    var qrP = function () { if (g.qrcode) return Promise.resolve(); return new Promise(function (ok) { var s = d.createElement('script'); s.src = '/qrcode.js'; s.onload = s.onerror = function () { ok(); }; d.head.appendChild(s); }); };
    $('vkGo').onclick = function () {
      var b = this; b.disabled = true; $('vkOut').innerHTML = ''; msg('Menyediakan…');
      var AC = g.AudioContext || g.webkitAudioContext, ac = null; if (st.mood && AC) { try { ac = new AC(); if (ac.resume) ac.resume(); } catch (e) { ac = null; } }   // dicipta semasa ketikan (syarat pelayar untuk bunyi)
      var bb = st.mode !== 'ringkas', cr = st.mode === 'cerita', sc = !bb ? null : drama ? [0, 1, 2, 3].map(function (i) { return $('vkD' + i).value.trim(); }) : cr ? [$('vkH').value.trim(), $('vkMs').value.trim(), $('vkAg').value.trim(), $('vkRl').value.trim(), $('vkPy').value.trim()] : [$('vkH').value.trim(), $('vkMs').value.trim(), $('vkPy').value.trim()];
      if (bb && !drama && sc.some(function (v) { return !v; })) { b.disabled = false; try { ac && ac.close(); } catch (e) {} return msg('Lengkapkan semua babak (atau tekan 🎲 Skrip lain).'); }
      var dur = cr && st.dur < 15 ? 20 : bb && st.dur < 8 ? 8 : st.dur;   // 6 babak perlu ≥15s supaya sempat dibaca
      var r0url = null;
      var logoP = new Promise(function (ok) { var li = new Image(); li.onload = function () { ok(li); }; li.onerror = function () { ok(null); }; li.src = '/myriderku-logo-w.png'; });
      Promise.all([urlP, qrP(), logoP]).then(function (r) { r0url = r[0];
        return render({ imgs: st.imgs.map(function (k) { return k.im; }), ar: st.ar, dur: dur, title: $('vkT').value.trim() || df.t, sub: $('vkS').value.trim(), url: r[0], em: df.em, scenes: sc, cta: bb ? $('vkC').value.trim() : '', ac: ac, mood: st.mood, logo: r[2] }, function (pc) { msg('🎬 Merakam video… ' + pc + '% (jangan tutup skrin)'); });
      }).then(function (blob) {
        if (blobUrl) URL.revokeObjectURL(blobUrl); blobUrl = URL.createObjectURL(blob);
        var ext = /mp4/.test(blob.type) ? 'mp4' : 'webm', name = 'myriderku-video-' + Date.now() + '.' + ext, file = null;
        try { file = new File([blob], name, { type: blob.type }); } catch (e) {}
        var canShare = !!(file && navigator.canShare && navigator.canShare({ files: [file] }));
        /* 📝 Kapsyen + hashtag: TikTok/Instagram/Facebook TIDAK menerima teks bersama fail video → kapsyen disalin automatik semasa Kongsi, pengguna tampal di ruangan kapsyen */
        var kap = o0.kap || (g.MRKSkrip ? g.MRKSkrip.build({ kat: o0.kat || KAT[role], nama: o0.nama || '', role: role, url: r0url, lang: o0.lang }).kap : '') || '';
        var cpy = function (t) { if (!t) return; try { if (navigator.clipboard) { navigator.clipboard.writeText(t).catch(function () {}); return; } } catch (e) {} var ta = d.createElement('textarea'); ta.value = t; d.body.appendChild(ta); ta.select(); try { d.execCommand('copy'); } catch (e) {} ta.remove(); };
        $('vkOut').innerHTML = '<video class="vk-v" src="' + blobUrl + '" controls playsinline loop autoplay muted></video>'
          + (kap ? '<label class="vk-l" for="vkKp">#️⃣ Kapsyen + hashtag (disalin automatik bila Kongsi)</label><textarea class="vk-in" id="vkKp" rows="5" style="resize:vertical">' + esc(kap) + '</textarea>' : '') + '<div class="vk-a">'
          + (canShare ? '<button type="button" class="pri" id="vkSh">↗ Kongsi</button>' : '') + '<a id="vkDl" href="' + blobUrl + '" download="' + esc(name) + '"' + (canShare ? '' : ' class="pri" style="grid-column:1/-1"') + '>⬇ Simpan video</a>' + (kap ? '<button type="button" id="vkCp" style="grid-column:1/-1">📋 Salin kapsyen</button>' : '') + '</div>';
        var kapNow = function () { return $('vkKp') ? $('vkKp').value : ''; };
        if ($('vkCp')) $('vkCp').onclick = function () { cpy(kapNow()); msg('✔ Kapsyen disalin — di TikTok/Instagram, tekan ruangan kapsyen (Add description) → tekan lama → Tampal.'); };
        if ($('vkDl')) $('vkDl').addEventListener('click', function () { if (g.MRKKesan) g.MRKKesan.shared(); if (!kap) return; cpy(kapNow()); msg('✔ Video disimpan & kapsyen disalin — tampal di ruangan kapsyen semasa muat naik.'); });
        if (canShare) $('vkSh').onclick = function () { var k = kapNow(); cpy(k); if (g.MRKKesan) g.MRKKesan.shared(); if (k) msg('✔ Kapsyen & hashtag disalin — di TikTok/Instagram, tekan ruangan kapsyen (Add description) → tekan lama → Tampal.'); navigator.share({ files: [file], text: k || ($('vkT').value.trim() || df.t) }).catch(function () {}); };
        if (role !== 'vendor') $('vkOut').insertAdjacentHTML('beforeend', '<a href="pembimbing.html#liga" style="display:block;margin-top:10px;padding:10px 12px;border-radius:12px;background:#EEF4FF;color:#1D4ED8;font-weight:800;font-size:13px;text-decoration:none">🏆 Setiap klik, pendaftaran & pesanan SEBENAR melalui pautan anda dikira dalam Liga Duta ›</a>');
        msg('✅ Siap (' + ext.toUpperCase() + ', ' + Math.max(1, Math.round(blob.size / 1024)) + ' KB).');
        try { $('vkOut').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
      }).catch(function (e) { msg('⚠️ ' + (e && e.message || 'Video tidak dapat dijana.')); }).then(function () { b.disabled = false; });
    };
    if (o0.autoGo) $('vkGo').click();   // 📣 Sebar Sekarang: satu tekan → terus jana (masih dalam ketikan pengguna, bunyi dibenarkan)
  }
  g.MRKVidKilat = { open: open, render: render, supported: function () { return !!pickType(); } };
})(window, document);
