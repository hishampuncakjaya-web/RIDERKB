/* MYRIDERKU — Promosi Kedai (Vendor & Pembimbing).
   window.MRPromo.link(vendorUid, code)  → pautan kedai yang membawa kod rujukan (satu peringkat; tiada perubahan kadar)
   window.MRPromo.open({vuid, shop, code, stats, onShare}) → helaian kongsi: WhatsApp / Facebook / Telegram / salin / poster QR
   Poster dijana dalam telefon (canvas + qrcode.js, MIT) — tiada servis berbayar, tiada data dihantar ke pihak ketiga. */
(function () {
  'use strict';
  var d = document;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function apiBase() { return String((window.RKB_CFG && (window.RKB_CFG.kedaiUrl || window.RKB_CFG.apiUrl)) || '').replace(/\/$/, ''); }
  function appBase() { return location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + location.pathname.replace(/[^/]*$/, '').replace(/\/(?:c|r|v|a)\/$/, '/'); }

  /* Pautan pendek melalui API (klik dikira, terus ke kedai); jika API tiada → pautan terus ke kedai + ?ref= */
  /* 🔗 Nama kedai dalam pautan (kedai.myriderku.com/kaklah-kitchen). Halaman beri data kedai melalui MRPromo.nama(); tiada nama → kod panjang. */
  var NAMA = {};
  function nama(uid, s) { var x = s && typeof s === 'object' ? s.slug : s; if (uid && /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(String(x || ''))) NAMA[uid] = x; }
  function namaSemua(m) { for (var k in (m || {})) nama(k, m[k]); }
  function link(vuid, code) {
    var v = encodeURIComponent(vuid || ''), c = code ? encodeURIComponent(code) : '';
    if (window.RKB_CFG && window.RKB_CFG.kedaiUrl && NAMA[vuid]) return apiBase() + '/' + NAMA[vuid] + (c ? '?ref=' + c : '?go=1');
    if (apiBase()) return apiBase() + '/s/' + v + '?go=1' + (c ? '&ref=' + c : '');   // 🔗 pratonton kedai sendiri di FB/WhatsApp; manusia terus ke kedai (ref dikira melalui /r/)
    return appBase() + 'customer-shop.html?kedai=' + v + '&s=1' + (c ? '&ref=' + c : '');   // s=1: lawatan dari pautan dikongsi (HOT 24)
  }

  function loadImg(src) {
    return new Promise(function (ok) {
      if (!src) return ok(null);
      var im = new Image(); im.crossOrigin = 'anonymous';
      var t = setTimeout(function () { ok(null); }, 6000);
      im.onload = function () { clearTimeout(t); ok(im); }; im.onerror = function () { clearTimeout(t); ok(null); };
      im.src = src;
    });
  }
  function wrap(ctx, text, maxW) {
    var words = String(text || '').split(/\s+/), lines = [], cur = '';
    words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur); return lines;
  }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  /* Poster 1080×1350 (nisbah 4:5, sesuai WhatsApp Status / Instagram / cetak A5) */
  function poster(o, withPhoto) {
    var W = 1080, H = 1350, cv = d.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d'), F = '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';
    return loadImg(withPhoto === false ? null : o.coverUrl).then(function (img) {
      ctx.fillStyle = '#F4F6FA'; ctx.fillRect(0, 0, W, H);
      // kepala
      var hh = img ? 470 : 330;
      if (img) {
        var s = Math.max(W / img.width, hh / img.height), iw = img.width * s, ih = img.height * s;
        ctx.drawImage(img, (W - iw) / 2, (hh - ih) / 2, iw, ih);
        var g = ctx.createLinearGradient(0, 0, 0, hh); g.addColorStop(0, 'rgba(74,11,19,.15)'); g.addColorStop(1, 'rgba(74,11,19,.88)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, hh);
      } else {
        var g2 = ctx.createLinearGradient(0, 0, W, hh); g2.addColorStop(0, '#4A0B13'); g2.addColorStop(1, '#1E3A8A');
        ctx.fillStyle = g2; ctx.fillRect(0, 0, W, hh);
      }
      ctx.fillStyle = '#fff'; ctx.textBaseline = 'alphabetic';
      ctx.font = '600 30px ' + F; ctx.globalAlpha = .85; ctx.fillText('MYRIDERKU MARKETPLACE', 64, 84); ctx.globalAlpha = 1;
      ctx.font = '800 76px ' + F;
      var nl = wrap(ctx, o.name || 'Kedai', W - 128).slice(0, 2), ny = hh - 64 - (nl.length - 1) * 84 - (o.cat ? 52 : 0);
      nl.forEach(function (l, i) { ctx.fillText(l, 64, ny + i * 84); });
      if (o.cat) { ctx.font = '500 34px ' + F; ctx.globalAlpha = .9; ctx.fillText(o.cat, 64, hh - 52); ctx.globalAlpha = 1; }
      // promosi
      var y = hh + 56;
      if (o.promo) {
        ctx.font = '700 38px ' + F; var pl = wrap(ctx, o.promo, W - 200).slice(0, 2), ph = 40 + pl.length * 48;
        rr(ctx, 64, y, W - 128, ph, 24); ctx.fillStyle = '#FEF3C7'; ctx.fill();
        ctx.fillStyle = '#92400E'; pl.forEach(function (l, i) { ctx.fillText(l, 100, y + 62 + i * 48); });
        y += ph + 40;
      }
      // kad QR
      var qs = 420, cw = W - 128, ch = qs + 190;
      rr(ctx, 64, y, cw, ch, 32); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#E4E7EC'; ctx.lineWidth = 2; ctx.stroke();
      var qr = window.qrcode(0, 'M'); qr.addData(o.link); qr.make();
      var n = qr.getModuleCount(), cell = Math.floor(qs / (n + 2)), qx = (W - cell * n) / 2, qy = y + 40 + (qs - cell * n) / 2;
      ctx.fillStyle = '#4A0B13';
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (qr.isDark(r, c)) ctx.fillRect(qx + c * cell, qy + r * cell, cell, cell);
      ctx.textAlign = 'center'; ctx.fillStyle = '#101828'; ctx.font = '800 44px ' + F; ctx.fillText(o.qrT || 'Imbas untuk pesan', W / 2, y + qs + 92);
      ctx.fillStyle = '#667085'; ctx.font = '500 28px ' + F; ctx.fillText('Buka kamera telefon & halakan ke kod ini', W / 2, y + qs + 140);
      // ruang lebih (tiada gambar muka / tiada promosi): kisah Hook → … → CTA
      var sisa = H - 150 - (y + ch);
      if (sisa > 150) {
        var KS = [['Teringin makan sedap, tapi malas nak keluar? 🤍', 'Semua pernah begitu. Imbas kod di atas, rider tempatan hantar ke rumah.'], ['Tak sempat masak hari ni? 🤍', 'Penat memang biasa. Imbas kod di atas dan tempah dari kedai jiran.'], ['Lapar tapi buntu nak makan apa? 🤍', 'Ramai pun sama. Imbas, tengok menu, pilih yang berkenan.']];
        var k = (window.MRKLembut && MRKLembut.pick('promo-kisah', KS)) || KS[new Date().getDate() % KS.length], yy = y + ch + (sisa - 110) / 2 + 40;
        ctx.textAlign = 'center'; ctx.fillStyle = '#4A0B13'; ctx.font = '800 36px ' + F; ctx.fillText(k[0], W / 2, yy, W - 100);
        ctx.fillStyle = '#475467'; ctx.font = '500 29px ' + F; wrap(ctx, k[1], W - 160).slice(0, 2).forEach(function (l, i) { ctx.fillText(l, W / 2, yy + 50 + i * 40); });
      }
      // kaki
      ctx.fillStyle = '#475467'; ctx.font = '600 30px ' + F;
      ctx.fillText(o.foot || 'Pesan terus · Penghantaran oleh Rider tempatan', W / 2, H - 92);
      ctx.fillStyle = '#4A0B13'; ctx.font = '800 34px ' + F; ctx.fillText('MYRIDERKU', W / 2, H - 44);
      ctx.textAlign = 'left';
      return new Promise(function (ok, no) { try { cv.toBlob(function (b) { b ? ok(b) : no(new Error('blob')); }, 'image/png'); } catch (e) { no(e); } });
    }).catch(function (e) { if (withPhoto !== false && o.coverUrl) return poster(o, false); throw e; });   // gambar luar menghalang eksport → poster tanpa gambar
  }

  function css() {
    if (d.getElementById('mrpkS')) return;
    var s = d.createElement('style'); s.id = 'mrpkS';
    s.textContent = '#mrpk{position:fixed;inset:0;z-index:9700;background:rgba(5,12,24,.58);display:flex;align-items:flex-end;justify-content:center;font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}'
      + '#mrpk .sh{background:#fff;color:#101828;width:100%;max-width:520px;max-height:94vh;overflow:auto;border-radius:20px 20px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom))}'
      + '@media(min-width:600px){#mrpk{align-items:center}#mrpk .sh{border-radius:20px}}'
      + '#mrpk .mrpk-hd{display:flex;justify-content:space-between;align-items:center;gap:10px}#mrpk .mrpk-tt{font-size:18px;font-weight:700}'
      + '#mrpk .mrpk-x{width:36px;height:36px;border:0;border-radius:10px;background:#F2F4F7;color:#344054;font-size:16px;cursor:pointer}'
      + '#mrpk .mrpk-sub{color:#667085;font-size:13.5px;margin:2px 0 12px}'
      + '#mrpk .mrpk-pv{background:#F2F4F7;border-radius:14px;min-height:120px;display:flex;align-items:center;justify-content:center;color:#667085;font-size:13px;overflow:hidden}'
      + '#mrpk .mrpk-pv img{width:100%;display:block}'
      + '#mrpk .mrpk-ln{display:flex;gap:8px;margin:12px 0 4px}#mrpk .mrpk-ln input{flex:1;min-width:0;min-height:42px;border:1px solid #D0D5DD;border-radius:10px;padding:0 10px;font:inherit;font-size:13px;color:#344054;background:#F9FAFB}'
      + '#mrpk button.b,#mrpk a.b{display:flex;align-items:center;justify-content:center;min-height:44px;border-radius:11px;border:1px solid #D0D5DD;background:#fff;color:#101828;font:inherit;font-weight:600;font-size:14px;text-decoration:none;cursor:pointer;padding:0 12px}'
      + '#mrpk .b.p{background:#4A0B13;border-color:#4A0B13;color:#fff}'
      + '#mrpk .mrpk-gr{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}'
      + '#mrpk .mrpk-st{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}#mrpk .mrpk-st div{background:#F9FAFB;border:1px solid #EAECF0;border-radius:12px;padding:10px}#mrpk .mrpk-st b{display:block;font-size:20px}#mrpk .mrpk-st span{font-size:12.5px;color:#667085}'
      + '#mrpk .mrpk-nt{font-size:12.5px;color:#667085;margin-top:12px}';
    d.head.appendChild(s);
  }

  function open(o) {
    css();
    var old = d.getElementById('mrpk'); if (old) old.remove();
    var url = o.kaunter ? appBase() + 'customer-shop.html?kedai=' + encodeURIComponent(o.vuid || '') + '&kaunter=1' : link(o.vuid, o.code), sh = o.shop || {}; nama(o.vuid, o.shop);   // 🧾 Pesan di Kaunter: pelanggan di kedai
    var text = (window.MRKCopy ? MRKCopy.make('kedai', { nama: sh.name, tambah: sh.promo ? '🎁 ' + sh.promo : '' }).text : 'Jom pesan dari ' + (sh.name || 'kedai ini') + ' di MYRIDERKU!' + (sh.promo ? '\n🎁 ' + sh.promo : '')) + ' ';
    var w = d.createElement('div'); w.id = 'mrpk';
    w.innerHTML = '<div class="sh" role="dialog" aria-modal="true" aria-label="Promosi kedai">'
      + '<div class="mrpk-hd"><div class="mrpk-tt">' + (o.kaunter ? '🧾 Poster Kaunter ' : 'Promosi ') + esc(sh.name || 'kedai') + '</div><button class="mrpk-x" type="button" aria-label="Tutup">✕</button></div>'
      + '<div class="mrpk-sub">' + (o.kaunter ? 'Muat turun & cetak (A4/A5), tampal di kaunter atau meja. Pelanggan imbas → pesan & bayar di telefon → anda terima pesanan bertanda 🧾 KAUNTER.' : o.code ? 'Pautan & poster ini membawa kod rujukan anda (' + esc(o.code) + '). Pelanggan baharu yang mendaftar melaluinya direkod untuk anda.' : 'Kongsi pautan atau poster kedai.') + '</div>'
      + '<div class="mrpk-pv" id="mrpkPv">Menjana poster…</div>'
      + '<div class="mrpk-ln"><input id="mrpkU" readonly value="' + esc(url) + '" aria-label="Pautan kedai"><button class="b" type="button" id="mrpkC">Salin</button></div>'
      + '<div class="mrpk-gr">'
      + '<a class="b p" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(text + url) + '">WhatsApp</a>'
      + '<button class="b p" type="button" id="mrpkS2">Kongsi poster</button>'
      + '<a class="b" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url) + '">Facebook</a>'
      + '<a class="b" target="_blank" rel="noopener" href="https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text) + '">Telegram</a>'
      + (window.MRPro && window.MRPro.studio ? '<button class="b p" type="button" id="mrpkV" style="grid-column:1/-1">🎬 Video & kapsyen AI untuk kedai ini</button>' : '')
      + '<button class="b" type="button" id="mrpkD" style="grid-column:1/-1">Muat turun poster (PNG)</button></div>'
      + (o.stats ? '<div class="mrpk-st">' + o.stats.map(function (s2) { return '<div><b>' + esc(s2[1]) + '</b><span>' + esc(s2[0]) + '</span></div>'; }).join('') + '</div>' : '')
      + '<div class="mrpk-nt">Tip: cetak poster dan tampal di kaunter kedai, atau kongsi di WhatsApp Status, Facebook dan TikTok.</div></div>';
    d.body.appendChild(w);
    var Q = function (s) { return w.querySelector(s); }, blob = null, done = function () { w.remove(); };
    w.addEventListener('click', function (e) { if (e.target === w) done(); });
    // Share Engine: maklumkan saluran yang ditekan (dikira sekali sehari bagi setiap pengguna × kedai di pelayan)
    if (typeof o.onShare === 'function') w.addEventListener('click', function (e) {
      var a = e.target.closest('a.b,button.b'); if (!a) return;
      var h = a.getAttribute('href') || '', ch = /wa\.me/.test(h) ? 'wa' : /facebook/.test(h) ? 'fb' : /t\.me/.test(h) ? 'tg' : a.id === 'mrpkC' ? 'copy' : a.id === 'mrpkS2' ? 'poster' : a.id === 'mrpkD' ? 'poster' : null;
      if (ch) try { o.onShare(ch); } catch (_) { }
    }, true);
    Q('.mrpk-x').onclick = done;
    Q('#mrpkC').onclick = function () {
      var t = Q('#mrpkU').value, b = this;
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { b.textContent = 'Disalin ✓'; }, function () { Q('#mrpkU').select(); try { d.execCommand('copy'); b.textContent = 'Disalin ✓'; } catch (e) { } });
    };
    var fname = 'poster-' + String(sh.name || 'kedai').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.png';
    var gen = poster(o.kaunter ? { name: sh.name, cat: sh.cat, promo: '🧾 PESAN DI KAUNTER · Tak perlu beratur — pesan & bayar di telefon, ambil bila siap', link: url, coverUrl: o.coverUrl, qrT: 'Imbas untuk pesan di sini', foot: 'Pesanan terus ke dapur · Kumpul Kad Cop setiap pesanan' } : { name: sh.name, cat: sh.cat, promo: sh.promo, link: url, coverUrl: o.coverUrl }).then(function (b) {
      blob = b; var u = URL.createObjectURL(b); Q('#mrpkPv').innerHTML = '<img alt="Poster kedai dengan kod QR" src="' + u + '">'; return b;
    }, function () { Q('#mrpkPv').textContent = 'Poster tidak dapat dijana pada peranti ini. Pautan masih boleh dikongsi.'; return null; });
    if (Q('#mrpkV')) Q('#mrpkV').onclick = function () {   // kandungan siap: nama kedai, gambar & pautan berkod terus ke Studio
      done(); var im = o.img || (sh.thumb && /^https:\/\//.test(sh.thumb) ? sh.thumb : null) || o.coverUrl || null;
      window.MRPro.studio({ role: o.role || window.MYRIDERKU_ROLE || 'customer', url: url, img: im, subject: (sh.name || 'Kedai ini') + (sh.cat ? ' (' + sh.cat + ')' : '') + ' — pesan & dihantar terus melalui MYRIDERKU' + (sh.promo ? '. ' + sh.promo : '') });
    };
        Q('#mrpkD').onclick = function () {
      gen.then(function (b) { if (!b) return; var a = d.createElement('a'); a.href = URL.createObjectURL(b); a.download = fname; d.body.appendChild(a); a.click(); a.remove(); });
    };
    Q('#mrpkS2').onclick = function () {
      gen.then(function (b) {
        var f = b && window.File ? new File([b], fname, { type: 'image/png' }) : null;
        if (f && navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], text: text + url }).catch(function () { });
        if (navigator.share) return navigator.share({ title: sh.name || 'MYRIDERKU', text: text, url: url }).catch(function () { });
        Q('#mrpkD').click();   // tiada Web Share: muat turun poster
      });
    };
    return { close: done, url: url, poster: gen };
  }

  window.MRPromo = { nama: nama, namaSemua: namaSemua, link: link, poster: poster, open: open };
})();
