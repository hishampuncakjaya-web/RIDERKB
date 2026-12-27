/* MYRIDERKU — 🏁 Perjalanan Rider (paparan sahaja, di belakang suis Admin "perjalananRider").
   pend(status)  : peta langkah Daftar → Identiti → Semakan → Akademi → Lulus + kata semangat.
   lulus(uid,me) : sambutan sekali sahaja bila Rider baharu diluluskan + kad "Rider Rasmi" untuk dikongsi.
   Tiada data baharu ditulis; status dibaca daripada callable sedia ada (kyc / akademi). */
(function () {
  'use strict';
  var V = function () { return window.MYRIDERKU_V81; };
  var on = null;
  function flag() {
    if (on !== null) return Promise.resolve(on);
    try { return V().featureFlags().then(function (r) { on = !!(r && r.data && r.data.flags && r.data.flags.perjalananRider); return on; }).catch(function () { return false; }); }
    catch (_) { return Promise.resolve(false); }
  }
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  function pend(kyc) {
    flag().then(function (ok) {
      var box = document.getElementById('pendJ'); if (!ok || !box) return;
      var aP = kyc === 'approved' ? V().akademi('me').then(function (r) { return (r && r.data) || {}; }).catch(function () { return {}; }) : Promise.resolve({ status: 'none' });
      aP.then(function (a) {
        var ak = a.status || 'none';
        /* langkah semasa (0-based): 0 Daftar ✓ selalu */
        var n = kyc === 'submitted' ? 2 : kyc === 'approved' ? (ak === 'passed' ? 4 : ak === 'submitted' ? 4 : 3) : 1;
        var L = [['📝', 'Daftar'], ['🪪', 'Identiti'], ['🔍', 'Semakan'], ['🎓', 'Akademi'], ['🏆', 'Lulus']];
        var lvl = ['Calon Rider', 'Calon Rider', 'Calon Rider Disemak', 'Hampir Rasmi', 'Detik Terakhir'][n];
        var msg = {
          none: 'Langkah pertama paling penting! Sediakan MyKad, lesen & kenderaan — 10 minit sahaja. 💪',
          draft: 'Anda sudah separuh jalan! Lengkapkan yang belum ✅ dan tekan Hantar.',
          rejected: 'Jangan putus asa — ramai Rider berjaya pada cubaan kedua. Betulkan perkara yang diminta dan hantar semula. 💪',
          submitted: 'Hebat! Dokumen anda sedang disemak. Sementara menunggu, anda boleh mula Akademi Rider.',
          approved: ak === 'passed' ? 'Luar biasa! Semua langkah lulus. Pasukan MYRIDERKU akan aktifkan akaun anda sebentar lagi. 🎉'
            : ak === 'submitted' ? 'Jawapan Akademi anda sedang disemak. Hampir sampai! 🏁'
            : ak === 'rejected' ? 'Akademi perlu dicuba sekali lagi. Baca semula taklimat — anda pasti boleh! 💪' + (a.retryAt && a.retryAt > Date.now() ? ' Boleh cuba semula selepas ' + new Date(a.retryAt).toLocaleString('ms-MY', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + '.' : '')
            : 'Identiti lulus ✅ Satu langkah lagi: Akademi Rider (kira-kira 10 minit).'
        }[kyc] || '';
        var bad = kyc === 'rejected' || ak === 'rejected';
        box.innerHTML = '<div style="background:linear-gradient(135deg,#4A0B13,#8E0F1F);color:#fff;border-radius:16px;padding:14px">' +
          '<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:15px;color:#fff">🏁 Perjalanan anda</b><span style="background:#F5C451;color:#2A0509;border-radius:999px;padding:2px 10px;font-weight:800;font-size:12px">Tahap ' + (n + 1) + '/5 · ' + lvl + '</span></div>' +
          '<div style="display:flex;gap:4px;margin:12px 0 10px">' + L.map(function (x, i) {
            var st = i < n ? 'background:#16a34a;color:#fff' : i === n ? (bad ? 'background:#F59E0B;color:#2A0509' : 'background:#fff;color:#4A0B13;box-shadow:0 0 0 3px rgba(245,196,81,.7)') : 'background:rgba(255,255,255,.14);color:#f3d9dc';
            return '<div style="flex:1;text-align:center;border-radius:10px;padding:7px 0;' + st + '"><div style="font-size:18px">' + (i < n ? '✅' : x[0]) + '</div><div style="font-size:10.5px;font-weight:800;margin-top:2px">' + x[1] + '</div></div>';
          }).join('') + '</div>' +
          '<div style="font-size:13.5px;line-height:1.5;color:#fff">' + esc(msg) + '</div>' +
          '<div style="font-size:12px;margin-top:8px;color:#F5C451;font-weight:700">🏆 Bila lulus: lencana Rider Rasmi MYRIDERKU untuk dikongsi!</div></div>';
      });
    });
  }

  /* 🏆 Kad Rider Rasmi: atas = kebanggaan Rider; bawah = Hook → Problem → Agitate → Relatable → Solution → CTA untuk yang melihat.
     Tiga kisah bergilir; ayat WhatsApp sepadan dengan kad. Fakta sahaja: tiada janji pendapatan. */
  var KISAH = [
    { h: 'Setahun lagi, anda masih menunggu?', a: 'Masa yang berlalu tidak boleh dibeli semula. Ramai yang bertangguh, dan peluang pergi tanpa bunyi.', s: 'Langkah pertama hanya satu pendaftaran.',
      t: ['🏆 *Saya kini RIDER RASMI MYRIDERKU!* Lulus pengesahan identiti, lulus Akademi Rider, dan diluluskan Pasukan MYRIDERKU.', '*Setahun dari sekarang, anda masih menunggu "masa yang sesuai"?* 🤍', 'Kita semua pernah bertangguh. Yang paling rugi bukan cuba lalu gagal, tetapi menoleh ke belakang dan sedar kita tak pernah mula. Masa itu tidak boleh dibeli semula.', 'Saya dah mula. Bertugas ikut masa sendiri, dan Akademi Rider ajar dari langkah pertama.'], c: '👉 *Jangan biar hari ini berlalu lagi. Daftar percuma:*' },
    { h: 'Berapa banyak peluang sudah terlepas?', a: 'Motosikal ada, masa lapang pun ada, tetapi hari berlalu begitu sahaja. Ramai yang rasa begini.', s: 'Di sini, masa bertugas anda pilih sendiri.',
      t: ['🏆 *Bukan mudah, tapi saya berjaya: RIDER RASMI MYRIDERKU!* Setiap tapisan saya lalui sendiri.', '*Motosikal ada, masa lapang ada. Berapa banyak peluang dah terlepas?* 🤍', 'Hari ini terlepas, esok terlepas, sedar-sedar setahun dah berlalu. Ramai yang rasa begini, anda tak keseorangan.', 'Sekarang saya bertugas ikut masa sendiri, bersama platform tempatan kita.'], c: '👉 *Mula sebelum satu hari lagi hilang. Daftar percuma:*' },
    { h: 'Saya sudah mula. Anda bila lagi?', a: 'Setiap hari menunggu ialah satu hari yang tidak akan kembali. Rasa takut mencuba itu biasa.', s: 'Akademi Rider ajar dari langkah pertama.',
      t: ['🏆 *Nama saya kini di kad ini: RIDER RASMI MYRIDERKU!* Identiti disahkan, Akademi Rider lulus.', '*Saya dah mula. Anda bila lagi?* 🤍', 'Rasa takut mencuba itu biasa, kita semua pernah lalui. Tapi setiap hari menunggu ialah satu hari yang tidak akan kembali.', 'Tak perlu pengalaman. Akademi Rider ajar dari awal, dan masa bertugas pilih sendiri.'], c: '👉 *Kad seterusnya boleh jadi nama anda. Daftar percuma:*' }
  ];
  function kisah() { return window.MRKLembut ? MRKLembut.pick('rider-rasmi', KISAH) : KISAH[Math.floor(Math.random() * KISAH.length)]; }
  function ayat(k, url) { return k.t.join('\n\n') + '\n\n' + k.c + '\n' + (window.MRKRef ? MRKRef.t(url) : url); }
  function gambar(src) { return new Promise(function (ok) { if (!src) return ok(null); var i = new Image(), t = setTimeout(function () { ok(null); }, 6000); if (/^https?:/.test(src)) i.crossOrigin = 'anonymous'; i.onload = function () { clearTimeout(t); ok(i); }; i.onerror = function () { clearTimeout(t); ok(null); }; i.src = src; }); }
  function muatQR() { return window.qrcode ? Promise.resolve() : new Promise(function (ok) { var s = document.createElement('script'); s.src = 'qrcode.js'; s.onload = s.onerror = function () { ok(); }; document.head.appendChild(s); }); }

  function card(me, k, url) {
    var F = 'Inter,system-ui,sans-serif', fon = document.fonts && document.fonts.load ? Promise.race([Promise.all(['900', '800', '700', '600'].map(function (w) { return document.fonts.load(w + ' 40px Inter'); })), new Promise(function (r) { setTimeout(r, 2500); })]).catch(function () {}) : null;
    return Promise.all([gambar('myriderku-logo-w.png'), gambar('rider-os-helm.png'), gambar(/^https:\/\//.test(me.foto || '') ? me.foto : ''), muatQR(), fon]).then(function (G) {
      var logo = G[0], helm = G[1], foto = G[2], cv = document.createElement('canvas'), W = cv.width = 1080, H = cv.height = 1350, x = cv.getContext('2d'), i;
      var emas = function (x0, y0, x1, y1) { var g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#FFF3C4'); g.addColorStop(.35, '#F5C451'); g.addColorStop(.62, '#B97A1B'); g.addColorStop(1, '#FFE08A'); return g; };
      var muat = function (s, w, px, maks) { do { x.font = w + ' ' + px + 'px ' + F; } while (x.measureText(s).width > maks && (px -= 2) > 20); return px; };
      var bulat = function (a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };
      var baris = function (s, a, b, maks, lh) { var L = [''], w = s.split(' '); w.forEach(function (q) { var t = (L[L.length - 1] + ' ' + q).trim(); if (x.measureText(t).width > maks) L.push(q); else L[L.length - 1] = t; }); L.forEach(function (l, n) { x.fillText(l, a, b + n * lh); }); return b + L.length * lh; };
      // pentas: gelap, cahaya merah, sinaran emas
      x.fillStyle = '#0D0204'; x.fillRect(0, 0, W, H);
      var cx = 540, cy = 395, g = x.createRadialGradient(cx, cy, 40, cx, cy, 760); g.addColorStop(0, '#E0202F'); g.addColorStop(.38, '#7A0A18'); g.addColorStop(1, 'rgba(13,2,4,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.save(); x.translate(cx, cy); for (i = 0; i < 28; i++) { x.rotate(Math.PI / 14); var sg = x.createLinearGradient(0, 0, 0, -760); sg.addColorStop(0, 'rgba(255,214,120,.30)'); sg.addColorStop(1, 'rgba(255,214,120,0)'); x.fillStyle = sg; x.beginPath(); x.moveTo(0, 0); x.lineTo(-34, -760); x.lineTo(34, -760); x.fill(); } x.restore();
      for (i = 0; i < 90; i++) { x.fillStyle = 'rgba(255,' + (190 + i % 50) + ',110,' + (.15 + Math.random() * .6) + ')'; x.beginPath(); x.arc(Math.random() * W, Math.random() * 900, 1 + Math.random() * 3.5, 0, 7); x.fill(); }
      x.strokeStyle = emas(0, 0, W, H); x.lineWidth = 8; bulat(22, 22, W - 44, H - 44, 40); x.stroke(); x.lineWidth = 2; bulat(38, 38, W - 76, H - 76, 30); x.stroke();
      x.textAlign = 'center';
      if (logo) { var lg = document.createElement('canvas'); lg.width = logo.width; lg.height = logo.height; var lx = lg.getContext('2d'); lx.drawImage(logo, 0, 0); lx.globalCompositeOperation = 'source-in'; lx.fillStyle = '#fff'; lx.fillRect(0, 0, lg.width, lg.height); x.drawImage(lg, 340, 72, 400, 400 * logo.height / logo.width); } else { x.fillStyle = '#fff'; x.font = '900 56px ' + F; x.fillText('MYRIDERKU', cx, 126); }
      x.fillStyle = '#FFE9B8'; x.font = '700 29px ' + F; x.fillText('SETIAP TAPISAN, DILALUI SENDIRI', cx, 184);
      // daun kemenangan
      [-1, 1].forEach(function (d) { for (i = 0; i < 11; i++) { var an = Math.PI / 2 + d * (.42 + i * .205), r = 222; x.save(); x.translate(cx + Math.cos(an) * r, cy + Math.sin(an) * r); x.rotate(an + d * (Math.PI / 2 - .5) ); x.fillStyle = emas(-30, -10, 30, 10); x.beginPath(); x.moveTo(-34, 0); x.quadraticCurveTo(0, -23, 36, 0); x.quadraticCurveTo(0, 23, -34, 0); x.fill(); x.restore(); } });
      // wajah / helmet
      x.save(); x.shadowColor = 'rgba(255,190,70,.9)'; x.shadowBlur = 60; x.fillStyle = emas(cx - 180, cy - 180, cx + 180, cy + 180); x.beginPath(); x.arc(cx, cy, 182, 0, 7); x.fill(); x.restore();
      x.save(); x.beginPath(); x.arc(cx, cy, 168, 0, 7); x.fillStyle = '#1A0306'; x.fill(); x.clip();
      var im = foto || helm; if (im) { var sk = Math.max(336 / im.width, 336 / im.height), w = im.width * sk, h = im.height * sk; x.drawImage(im, cx - w / 2, foto ? cy - 168 : cy - h / 2, w, h); } x.restore();
      // reben
      x.fillStyle = '#8A5A10'; [[250, 1], [830, -1]].forEach(function (q) { x.beginPath(); x.moveTo(q[0] + 60 * q[1], 580); x.lineTo(q[0] - 70 * q[1], 580); x.lineTo(q[0] - 34 * q[1], 625); x.lineTo(q[0] - 70 * q[1], 670); x.lineTo(q[0] + 60 * q[1], 670); x.fill(); });
      x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 24; x.shadowOffsetY = 8; x.fillStyle = emas(250, 560, 830, 660); bulat(250, 558, 580, 98, 14); x.fill(); x.restore();
      x.fillStyle = '#3A0509'; x.font = '900 66px ' + F; x.fillText('RIDER RASMI', cx, 631);
      // nama
      var n = String(me.name || 'Rider').trim().split(/\s+/).slice(0, 3).join(' ').replace(/\s+(bin|binti|bt|bte|b|a\/l|a\/p)\.?$/i, '').toUpperCase();
      muat(n, '900', 84, 940); x.save(); x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 18; x.fillStyle = '#fff'; x.fillText(n, cx, 762); x.restore();
      // tiga tapisan
      ['Identiti disahkan', 'Akademi lulus', 'Diluluskan'].forEach(function (s, q) { var a = 70 + q * 318; x.fillStyle = 'rgba(0,0,0,.45)'; bulat(a, 800, 304, 66, 33); x.fill(); x.strokeStyle = 'rgba(245,196,81,.75)'; x.lineWidth = 2; x.stroke(); x.font = '700 26px ' + F; a += (304 - 62 - x.measureText(s).width) / 2 - 6; x.fillStyle = '#22C55E'; x.beginPath(); x.arc(a + 35, 833, 17, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.moveTo(a + 27, 833); x.lineTo(a + 33, 840); x.lineTo(a + 44, 826); x.stroke(); x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = '700 26px ' + F; x.fillText(s, a + 62, 842); });
      // kisah untuk yang melihat
      x.fillStyle = '#FFF8EA'; bulat(62, 892, 956, 406, 30); x.fill();
      var R = window.MRKRef ? MRKRef.t(url) : url, qr = null; try { qr = window.qrcode && qrcode(0, 'M'); if (qr) { qr.addData(R); qr.make(); } } catch (e) { qr = null; }
      var lebar = qr ? 610 : 890; x.textAlign = 'left'; x.fillStyle = '#B30D20'; x.font = '900 46px ' + F; var y = baris(k.h, 94, 948, lebar, 52);
      x.fillStyle = '#3B2A22'; x.font = '600 29px ' + F; y = baris(k.a, 94, y - 2, lebar, 36);
      x.fillStyle = '#0B7A3B'; x.font = '800 29px ' + F; baris(k.s, 94, y + 10, lebar, 36);
      if (qr) { var m = qr.getModuleCount(), px = Math.floor(276 / (m + 8)), sz = px * m, kt = px * (m + 8), ox = 994 - kt + 4 * px, oy = 918 + 4 * px; x.fillStyle = '#fff'; bulat(994 - kt, 918, kt, kt, 18); x.fill(); x.strokeStyle = '#D9A33A'; x.lineWidth = 3; x.stroke(); x.fillStyle = '#1A0306'; for (var r = 0; r < m; r++) for (var c = 0; c < m; c++) if (qr.isDark(r, c)) x.fillRect(ox + c * px, oy + r * px, px, px); }
      var cg = x.createLinearGradient(86, 0, 994, 0); cg.addColorStop(0, '#C8102E'); cg.addColorStop(1, '#F0532B'); x.fillStyle = cg; bulat(86, 1212, 908, 64, 32); x.fill(); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '900 31px ' + F; x.fillText(qr ? 'IMBAS QR ATAU TEKAN PAUTAN  ·  DAFTAR PERCUMA' : 'TEKAN PAUTAN DI BAWAH  ·  DAFTAR PERCUMA', cx, 1255);
      return new Promise(function (res) { cv.toBlob(res, 'image/png'); });
    });
  }
  function confetti(host) {
    var cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;pointer-events:none'; host.appendChild(cv);
    var W = cv.width = innerWidth, H = cv.height = innerHeight, x = cv.getContext('2d'), P = [], col = ['#F5C451', '#D3122A', '#16a34a', '#2563eb', '#fff'];
    for (var i = 0; i < 170; i++) P.push({ x: W / 2, y: H * .3, vx: (Math.random() - .5) * 15, vy: -Math.random() * 15 - 4, r: Math.random() * 6 + 3, c: col[i % 5], a: Math.random() * 6 });
    var k = 0; (function f() { x.clearRect(0, 0, W, H); P.forEach(function (p) { p.vy += .35; p.x += p.vx; p.y += p.vy; p.a += .2; x.fillStyle = p.c; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * .6); x.restore(); }); if (++k < 220 && host.isConnected) requestAnimationFrame(f); else cv.remove(); })();
  }

  function lulus(uid, me, semula) {   // semula: dibuka daripada menu Rider
    if (!uid || !me || me.approved !== true) return;
    var key = 'mrk_rw_' + uid; try { if (!semula && localStorage.getItem(key)) return; } catch (_) { return; }
    var baru = me.kycAt && Date.now() - me.kycAt < 30 * 864e5;   // hanya Rider baharu (lulus pengesahan dalam 30 hari)
    if (semula ? !me.kycAt : !baru) return;
    flag().then(function (ok) {
      if (!ok || document.getElementById('rwOv')) return;
      try { localStorage.setItem(key, '1'); } catch (_) {}
      var url = location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + '/rider.html', K, txt, fail = null, giliran = 0;
      var ov = document.createElement('div'); ov.id = 'rwOv'; ov.setAttribute('role', 'dialog');
      ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:radial-gradient(circle at 50% 25%,#8E0F1F,#140306 78%);color:#fff;overflow:auto;padding:16px 16px 24px;text-align:center';
      var B = 'padding:12px;border-radius:12px;font-weight:800;font-size:14px;text-decoration:none;';
      ov.innerHTML = '<div style="max-width:440px;margin:0 auto"><div style="font-size:23px;font-weight:900;line-height:1.25;color:#FFE08A">Tahniah. Anda lakukannya sendiri. 🏆</div>' +
        '<div style="font-size:14px;line-height:1.5;color:#FFE8E3;margin:6px 0 12px">Setiap tapisan anda lalui dengan usaha sendiri, dan kejayaan ini milik anda selamanya. Kami bangga anda sebahagian daripada keluarga MYRIDERKU. 🤍</div>' +
        '<img id="rwKad" alt="Kad Rider Rasmi anda" style="display:block;width:100%;aspect-ratio:4/5;border-radius:18px;background:#2A0509;box-shadow:0 16px 50px rgba(245,170,50,.35)">' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px"><button type="button" data-rw="share" style="grid-column:1/-1;padding:15px;border:0;border-radius:14px;background:linear-gradient(135deg,#FFF3C4,#F5C451 45%,#D99A2B);color:#2A0509;font-weight:900;font-size:17px">📤 Tunjukkan kepada semua</button>' +
        '<a data-rw="wa" target="_blank" style="' + B + 'background:#15803d;color:#fff">WhatsApp</a>' +
        '<a data-rw="fb" target="_blank" style="' + B + 'background:#1877F2;color:#fff">Facebook</a>' +
        '<button type="button" data-rw="lain" style="' + B + 'border:1.5px solid rgba(255,255,255,.5);background:transparent;color:#fff">🔄 Kisah lain</button>' +
        '<button type="button" data-rw="dl" style="' + B + 'border:1.5px solid rgba(255,255,255,.5);background:transparent;color:#fff">💾 Simpan kad</button>' +
        '<button type="button" data-rw="x" style="grid-column:1/-1;' + B + 'border:0;background:transparent;color:#FFE8E3">Mula bertugas ›</button></div>' +
        '<div id="rwMsg" role="status" style="font-size:13px;margin-top:6px;color:#FFE8E3"></div></div>';
      document.body.appendChild(ov); confetti(ov);
      try { history.pushState({ rwOv: 1 }, ''); } catch (_) {}
      var kadUrl = '', shut = function () { ov.remove(); window.removeEventListener('popstate', shut); if (kadUrl) URL.revokeObjectURL(kadUrl); };
      window.addEventListener('popstate', shut);
      var msg = function (t) { var m = ov.querySelector('#rwMsg'); if (m) m.textContent = t; };
      // kad disediakan siap-siap: apa yang dilihat ialah apa yang dikongsi
      var sedia = function () {
        var g = ++giliran; K = kisah(); txt = ayat(K, url); fail = null; msg('Menyediakan kad anda…');
        ov.querySelector('[data-rw=wa]').href = 'https://wa.me/?text=' + encodeURIComponent(txt);
        ov.querySelector('[data-rw=fb]').href = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(window.MRKRef ? MRKRef.t(url) : url);
        return card(me, K, url).then(function (b) { if (g !== giliran || !b) return; fail = new File([b], 'rider-rasmi-myriderku.png', { type: 'image/png' }); if (kadUrl) URL.revokeObjectURL(kadUrl); ov.querySelector('#rwKad').src = kadUrl = URL.createObjectURL(b); msg(''); })
          .catch(function () { if (g === giliran) msg('Kad belum dapat disediakan. Tekan 🔄 Kisah lain untuk cuba semula.'); });
      };
      sedia();
      ov.addEventListener('click', function (e) {
        var b = e.target.closest('[data-rw]'); if (!b) return; var k = b.getAttribute('data-rw');
        if (k === 'x') { if (history.state && history.state.rwOv) history.back(); else shut(); return; }
        if (k === 'lain') { sedia(); return; }
        if (k !== 'share' && k !== 'dl') return;
        if (!fail) { msg('Sekejap ya, kad anda sedang disiapkan… 🤍'); return; }
        if (k === 'share' && navigator.canShare && navigator.canShare({ files: [fail] })) { navigator.share({ files: [fail], text: window.MRKRef ? MRKRef.t(txt) : txt }).then(sedia, function () {}); return; }
        var a = document.createElement('a'); a.href = kadUrl; a.download = fail.name; document.body.appendChild(a); a.click(); a.remove();
        msg('✅ Kad disimpan. Muat naik ke Status WhatsApp, Facebook atau TikTok anda.');
      });
    });
  }
  window.MRKJourney = { pend: pend, lulus: lulus };
})();
