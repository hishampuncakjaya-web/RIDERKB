/* MYRIDERKU — 🎁 Cabutan Bertuah (halaman peserta, pemenang, penganjur & bukti pemenang).
   Semua data dari callable cabutan (pelayan). Penyertaan dikira daripada pesanan SELESAI sebenar; tiada angka rekaan.
   ?id=…  → butiran / keputusan / tuntutan · ?urus=1 → penganjur (Vendor: tambah &as=vendor) · tiada → senarai cabutan aktif. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rm = function (n) { return 'RM' + (+n || 0).toFixed(2); };
  var Q = new URLSearchParams(location.search), ID = Q.get('id'), URUS = Q.get('urus') === '1', VEND = window.MYRIDERKU_ROLE === 'vendor';
  var V = function () { return window.MYRIDERKU_V81; };
  var C = function (op, d) { return V().cabutan(op, d || {}).then(function (r) { return r.data; }); };
  var AUTH = function () { try { return VEND ? firebase.app('vendor').auth() : firebase.auth(); } catch (e) { return null; } };
  var tgl = function (t) { var d = new Date(t); return d.toLocaleDateString('ms-MY', { day: 'numeric', month: 'short', year: 'numeric' }) + ' ' + d.toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' }); };
  var dur = function (ms) { var m = Math.max(0, Math.round(ms / 6e4)), h = Math.floor(m / 60), d = Math.floor(h / 24); return d ? d + ' hari ' + (h % 24) + ' jam' : h ? h + ' jam ' + (m % 60) + ' minit' : (m % 60) + ' minit'; };
  var toast = function (m) { var t = $('#psToast'); if (!t) { t = document.createElement('div'); t.id = 'psToast'; document.body.appendChild(t); } t.textContent = m; t.style.display = 'block'; clearTimeout(t._h); t._h = setTimeout(function () { t.style.display = 'none'; }, 3200); };
  var err = function (e) { return (e && (e.message || e.code)) || 'Ralat. Cuba lagi.'; };
  var S = { info: null, c: null, user: null };
  // 🔗 Pautan Cabutan Affiliate: ?cab=KOD disimpan 14 hari supaya pesanan kedai seterusnya dikira (customer-shop menghantar 'cab').
  (function () { var k = String(Q.get('cab') || '').toUpperCase(); if (/^[A-Z0-9]{4,20}$/.test(k)) try { localStorage.setItem('mrk-cab', JSON.stringify({ c: k, t: Date.now() })); } catch (_) { } })();
  var TAHAP = { akan: ['⏳ Akan bermula', 'cb-wait'], aktif: ['🟢 Sedang berjalan', 'cb-ok'], tunggu: ['🎲 Menunggu cabutan', 'cb-wait'], selesai: ['🏆 Keputusan keluar', 'cb-ok'] };
  var WST = { dibayar: ['✅ Dibayar', 'cb-ok'], menunggu_bayar: ['⏳ Bayaran diproses', 'cb-wait'], tuntut: ['🔔 Menunggu tuntutan', 'cb-wait'], luput: ['Tidak dituntut', 'cb-wait'] };

  function shareUrl(c) { return location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + '/cabutan.html?id=' + encodeURIComponent(c.id) + (c.code ? '&cab=' + encodeURIComponent(c.code) : ''); }
  function shopUrl(c) { return c.v ? 'customer-shop.html?kedai=' + encodeURIComponent(c.v) : 'customer-shop.html' + (c.code ? '?cab=' + encodeURIComponent(c.code) : ''); }
  /* Lembaran kongsi: ayat Hook → Masalah → Penyelesaian → CTA (mrk-copy.js) + semua platform + 🔄 Ayat lain. */
  function shareSheet(kind, c, file) {
    var url = shareUrl(c), ctx = { nama: c.orgNama, item: c.tajuk, harga: rm(c.jumlah) };
    var gen = function () { return window.MRKCopy ? MRKCopy.make(kind, ctx).text : (kind === 'menang' ? '🏆 Keputusan Cabutan Bertuah ' + c.orgNama + ':' : '🎁 Cabutan Bertuah ' + c.orgNama + ' — sertai di MYRIDERKU:'); };
    var tx = gen(), ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(20,10,12,.55);z-index:9998;display:flex;align-items:flex-end;justify-content:center';
    var draw = function () {
      var f = encodeURIComponent(tx + ' ' + url), u = encodeURIComponent(url), t = encodeURIComponent(tx);
      ov.innerHTML = '<div class="ps-card" style="width:100%;max-width:720px;border-radius:20px 20px 0 0;margin:0;max-height:88vh;overflow:auto"><b>' + (kind === 'menang' ? '🏆 Kongsi bukti pemenang' : '📤 Kongsi cabutan') + '</b>' +
        '<div class="ps-mut" id="cbTx" style="white-space:pre-line;margin:8px 0;color:#162033!important">' + esc(tx + ' ' + url) + '</div>' +
        '<button class="ps-btn g" data-a="re" type="button">🔄 Ayat lain</button>' +
        '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px">' +
        '<a class="ps-btn" style="text-align:center;text-decoration:none;background:#25D366!important" target="_blank" rel="noopener" href="https://wa.me/?text=' + f + '">WhatsApp</a>' +
        '<a class="ps-btn" style="text-align:center;text-decoration:none;background:#1877F2!important" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=' + u + '">Facebook</a>' +
        '<a class="ps-btn" style="text-align:center;text-decoration:none;background:#229ED9!important" target="_blank" rel="noopener" href="https://t.me/share/url?url=' + u + '&text=' + t + '">Telegram</a>' +
        '<a class="ps-btn" style="text-align:center;text-decoration:none;background:#111!important" target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?url=' + u + '&text=' + t + '">X</a>' +
        '<button class="ps-btn" style="background:#000!important" data-a="cp" type="button">TikTok / IG</button><button class="ps-btn g" data-a="cp" type="button">📋 Salin</button></div>' +
        (navigator.share ? '<button class="ps-btn" data-a="ns" type="button">📲 ' + (file ? 'Kongsi poster + ayat' : 'Kongsi melalui app lain') + '</button>' : '') +
        (file ? '<a class="ps-btn g" style="display:block;text-align:center;text-decoration:none" download="' + esc(file.name) + '" href="' + URL.createObjectURL(file) + '">⬇️ Muat turun poster</a>' : '') +
        '<p class="ps-mut" style="font-size:12px">TikTok & Instagram: ayat disalin dahulu — tampal dalam kapsyen. Perkongsian dibuat secara manual dari akaun anda sendiri.</p>' +
        '<button class="ps-btn g" data-a="x" type="button">Tutup</button></div>';
    };
    draw(); document.body.appendChild(ov);
    ov.onclick = function (e) {
      if (e.target === ov) return ov.remove();
      var a = e.target.closest('[data-a]'); if (!a) return; var k = a.dataset.a;
      if (k === 'x') return ov.remove();
      if (k === 're') { tx = gen(); draw(); return; }
      if (k === 'cp') { try { navigator.clipboard.writeText(tx + ' ' + url).then(function () { toast('Ayat & pautan disalin ✓'); }); } catch (_) { toast(url); } return; }
      if (k === 'ns') { var o = { title: c.tajuk, text: tx, url: url }; if (file && navigator.canShare && navigator.canShare({ files: [file] })) o = { files: [file], text: tx + ' ' + url }; navigator.share(o).catch(function () { }); }
    };
  }
  /* Poster bukti pemenang (1080×1350) — nama bertopeng, hadiah, status bayaran sebenar, kod pengesahan. */
  function poster(c) {
    return new Promise(function (res) {
      var cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350; var x = cv.getContext('2d'), F = 'Inter,system-ui,sans-serif';
      var g = x.createLinearGradient(0, 0, 1080, 1350); g.addColorStop(0, '#5B0A16'); g.addColorStop(.55, '#C8102E'); g.addColorStop(1, '#F0532B'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1350);
      x.fillStyle = '#FFE27A'; x.font = '900 64px ' + F; x.fillText('🏆 PEMENANG', 70, 150); x.fillStyle = '#fff'; x.font = '800 44px ' + F; x.fillText('CABUTAN BERTUAH', 70, 210);
      x.font = '700 34px ' + F; x.fillStyle = '#FFE8E3'; x.fillText(String(c.tajuk).slice(0, 44), 70, 275); x.fillText('oleh ' + String(c.orgNama).slice(0, 40), 70, 322);
      var PL = (c.pemenang || []).slice(0, 10), rh = Math.min(82, Math.floor(480 / Math.max(1, PL.length))), kt = Math.round(rh * .84), y = 340 + kt * .68; PL.forEach(function (w) {
        x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(60, y - kt * .68, 960, kt);
        x.fillStyle = '#fff'; x.font = '800 ' + Math.min(36, Math.round(rh * .56)) + 'px ' + F; x.fillText('#' + (w.i + 1) + '  ' + w.nama, 85, y);
        x.fillStyle = '#FFE27A'; x.textAlign = 'right'; x.fillText(rm(w.rm) + (w.status === 'dibayar' ? '  ✅' : ''), 1000, y); x.textAlign = 'left'; y += rh;
      });
      var paid = (c.pemenang || []).filter(function (w) { return w.status === 'dibayar'; }).length;
      x.fillStyle = '#fff'; x.font = '700 30px ' + F; x.fillText(paid + ' daripada ' + (c.pemenang || []).length + ' hadiah telah dibayar ke akaun bank pemenang', 70, 846);
      x.font = '500 24px ' + F; x.fillStyle = '#FFE8E3'; x.fillText('Kod pengesahan: ' + String(c.hash || '').slice(0, 24) + '…', 70, 878);
      var siap = function () { cv.toBlob(function (b) { res(b ? new File([b], 'pemenang-' + c.id + '.png', { type: 'image/png' }) : null); }, 'image/png'); };
      if (!window.MRKKadSedia) return siap();
      MRKKadSedia().then(function (K) { return K.sediaQR().then(function () { K.panel(x, K.kisah('cabutan'), shareUrl(c)); }); }).then(siap, siap);
    });
  }
  function hashHex(s) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (b) { return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join(''); }); }
  function img2data(file) {
    return new Promise(function (res, rej) {
      if (!file) return res(null);
      var r = new FileReader(); r.onerror = rej; r.onload = function () { var im = new Image(); im.onload = function () { var k = Math.min(1, 1280 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); res(cv.toDataURL('image/jpeg', .8)); }; im.onerror = rej; im.src = r.result; }; r.readAsDataURL(file);
    });
  }
  function needLogin() {
    if (VEND) { location.href = 'vendor.html'; return Promise.reject(new Error('Log masuk di app Vendor dahulu.')); }
    return window.MRAuth ? MRAuth.require({ reason: 'Log masuk untuk menyertai Cabutan Bertuah.' }) : Promise.reject(new Error('Log masuk dahulu.'));
  }
  var soalanHtml = function (c, nm) { return '<div class="ps-f"><label>' + esc(c.soalan.q) + '</label>' + c.soalan.p.map(function (p, i) { return '<label class="cb-opt"><input type="radio" name="' + nm + '" value="' + i + '">' + esc(p) + '</label>'; }).join('') + '</div>'; };
  var pick = function (nm) { var r = document.querySelector('input[name="' + nm + '"]:checked'); return r ? +r.value : -1; };

  /* ---------- Senarai ---------- */
  function senarai() {
    C('senarai').then(function (r) {
      $('#cb').innerHTML = '<div class="cb-hero"><b>🎁 Belanja macam biasa, berpeluang menang hadiah.</b><span>Setiap bulan kita berbelanja, tapi tiada apa yang kembali selain resit. Sayang, kan? Kita semua pernah terfikir begitu. Di MYRIDERKU, setiap pesanan selesai di kedai tempatan = 1 penyertaan. <b>Harga tidak dinaikkan</b>, dan setiap akaun boleh menuntut <b>1 penyertaan percuma</b> tanpa membeli. 👇 Pilih cabutan di bawah.</span></div>' +
        (r.list.length ? r.list.map(function (c) { var t = TAHAP[c.tahap] || ['', '']; return '<a class="ps-card" style="display:block;text-decoration:none;color:inherit" href="cabutan.html?id=' + esc(c.id) + (c.code ? '&cab=' + esc(c.code) : '') + '"><span class="' + t[1] + '">' + t[0] + '</span><b style="display:block;margin-top:6px;font-size:16px">' + esc(c.tajuk) + '</b><span class="ps-mut">' + (c.jenis === 'kedai' ? '🏪 ' : '🤝 ') + esc(c.orgNama) + ' · ' + c.hadiah.length + ' pemenang · tamat ' + tgl(c.tamat) + '</span><div class="cb-big" style="color:#C8102E!important;font-size:22px">' + rm(c.jumlah) + '</div></a>'; }).join('')
          : '<div class="ps-card ps-mut">Tiada cabutan aktif sekarang — nantikan yang seterusnya! 🎁 Anda peniaga atau MYRIDERKU Affiliate? Anjurkan cabutan sendiri untuk menarik lebih ramai pelanggan.</div>') +
        '<a class="ps-btn g" style="display:block;text-align:center;text-decoration:none" href="cabutan.html?urus=1">🎯 Anjurkan cabutan sendiri (Affiliate)</a><a class="ps-btn g" style="display:block;text-align:center;text-decoration:none" href="cabutan.html?urus=1&as=vendor">🏪 Anjurkan Cabutan Kedai (Vendor)</a>';
    }).catch(function (e) { $('#cb').innerHTML = '<div class="ps-card">' + esc(err(e)) + '</div>'; });
  }

  /* ---------- Butiran / keputusan ---------- */
  function lihat() {
    return C('lihat', { id: ID }).then(function (r) { S.c = r.c; drawC(); }).catch(function (e) { $('#cb').innerHTML = '<div class="ps-card">' + esc(err(e)) + '</div>'; });
  }
  function drawC() {
    var c = S.c, t = TAHAP[c.tahap] || ['', ''], now = Date.now();
    var cd = c.tahap === 'akan' ? 'Bermula dalam ' + dur(c.mula - now) : c.tahap === 'aktif' ? 'Tamat dalam ' + dur(c.tamat - now) : c.tahap === 'tunggu' ? (c.acara ? '🎉 Malam Cabutan ' : 'Dicabut automatik ≈ ') + tgl(c.cabutPada) : 'Dicabut ' + tgl(c.keputusan.at);
    var h = '<div class="cb-hero"><span class="' + t[1] + '">' + t[0] + '</span><b style="margin-top:8px">' + esc(c.tajuk) + '</b><span>' + (c.jenis === 'kedai' ? '🏪 Cabutan Kedai · ' : '🤝 Cabutan Affiliate · ') + esc(c.orgNama) + '</span>' +
      '<div class="cb-big">' + rm(c.jumlah) + ' <small style="font-size:14px;color:#FFE8E3">hadiah tunai</small></div><div class="cb-pr">' + c.hadiah.map(function (x, i) { return '<span>#' + (i + 1) + ' ' + rm(x) + '</span>'; }).join('') + '</div><div class="cb-cd" id="cbCd">' + cd + '</div></div>';
    if (c.acara && c.tahap !== 'selesai') h += '<div class="ps-card cb-mc"><b>🎉 Malam Cabutan · ' + tgl(c.cabutPada) + '</b><p class="ps-mut">Semua peserta tonton serentak. Nombor tiket berputar dan berhenti tepat pada tiket pemenang sebenar.</p>' +
      '<button class="ps-btn' + (c.ingat ? ' g' : '') + '" id="cbIngat" type="button">' + (c.ingat ? '🔔 Peringatan dihidupkan ✓ (tekan untuk matikan)' : '🔔 Ingatkan saya 1 jam & 5 minit sebelum') + '</button></div>';
    if (c.tahap === 'selesai' && c.keputusan && Date.now() - c.keputusan.at < 30 * 6e4) h += '<div class="ps-card" style="text-align:center"><b class="cb-live">🔴 LANGSUNG · Keputusan baru sahaja dicabut</b></div>';
    if (c.tahap === 'selesai' && c.saya && c.saya.no) h += '<div class="ps-card"><b>🎟️ Tiket anda</b><div class="cb-big" style="color:#C8102E!important">' + tk(c.saya.no[0], c) + (c.saya.no[1] > c.saya.no[0] ? ' – ' + tk(c.saya.no[1], c) : '') + '</div><span class="ps-mut">' + c.saya.tiket + ' tiket daripada ' + c.keputusan.tiket + ' tiket semua peserta.</span></div>';
    if (c.menang) h += menangBox(c);
    if (c.tahap !== 'selesai') {
      h += '<div class="ps-card"><b>Cara menyertai</b>' +
        '<div class="cb-step"><i>1</i><div>Pesan ' + (c.jenis === 'kedai' ? 'dari <b>' + esc(c.orgNama) + '</b>' : 'dari mana-mana kedai MYRIDERKU <b>melalui pautan ini</b>') + ' sekurang-kurangnya <b>' + rm(c.min) + '</b> setiap pesanan. Setiap pesanan yang <b>selesai</b> = 1 penyertaan (maksimum ' + c.maxE + ').</div></div>' +
        '<div class="cb-step"><i>2</i><div>Atau tuntut <b>1 penyertaan percuma</b> — jawab satu soalan di bawah. Tiada pembelian diperlukan.</div></div>' +
        '<div class="cb-step"><i>3</i><div>Cabutan dibuat automatik 24 jam selepas tamat. Pemenang dimaklumkan dalam app dan hadiah dipindahkan ke akaun bank yang disahkan.</div></div>' +
        (c.tahap === 'aktif' ? '<a class="ps-btn" style="display:block;text-align:center;text-decoration:none" href="' + shopUrl(c) + '">🛒 Pesan sekarang</a>' : '') + '</div>';
      if (c.saya) h += '<div class="ps-card"><b>Penyertaan anda</b><div class="cb-big" style="color:#C8102E!important">' + c.saya.tiket + ' 🎟️</div><span class="ps-mut">Dikira daripada pesanan selesai' + (c.saya.percuma ? ' + penyertaan percuma ✓' : '') + '. Pesanan yang belum selesai akan dikira bila selesai.</span></div>';
      if (c.tahap === 'aktif' && !(c.saya && c.saya.percuma)) h += '<div class="ps-card"><b>🎟️ Penyertaan percuma</b>' + soalanHtml(c, 'pq') + '<button class="ps-btn" id="cbFree" type="button">Tuntut penyertaan percuma</button></div>';
    } else h += keputusanBox(c);
    h += '<div class="ps-card"><b>🔐 Ketelusan cabutan</b><p class="ps-mut">Kod rahsia cabutan dikunci sebelum cabutan bermula. Ini cap jarinya (SHA-256):</p><div class="cb-hash">' + esc(c.hash || '-') + '</div>' +
      (c.keputusan ? '<p class="ps-mut">Kod rahsia yang didedahkan selepas cabutan:</p><div class="cb-hash">' + esc(c.keputusan.seed) + '</div><button class="ps-btn g" id="cbVer" type="button">Semak sendiri: kod rahsia padan cap jari?</button><div id="cbVerR" class="ps-mut"></div><p class="ps-mut">' + c.keputusan.orang + ' peserta · ' + c.keputusan.tiket + ' penyertaan. Pemenang = SHA-256(kod rahsia : nombor hadiah) dibahagi jumlah penyertaan; seorang hanya boleh menang sekali.</p>' : '') + '</div>';
    h += '<div class="ps-card"><b>Terma</b><p class="ps-mut" style="white-space:pre-line">' + esc(c.terma || '-') + '</p><p class="ps-mut">• Harga tidak dinaikkan dan tiada bayaran untuk menyertai. • Penganjur tidak boleh menyertai cabutan sendiri. • Hadiah dibayar ke akaun bank pemenang yang disahkan MYRIDERKU; tuntut dalam 30 hari. • Pesanan yang dibatalkan atau dipulangkan tidak dikira.</p></div>';
    h += '<button class="ps-btn" id="cbSh" type="button">' + (c.tahap === 'selesai' ? '🏆 Kongsi bukti pemenang' : '📤 Kongsi & ajak kawan') + '</button>';
    if (c.penganjur) h += '<a class="ps-btn g" style="display:block;text-align:center;text-decoration:none" href="cabutan.html?urus=1' + (c.jenis === 'kedai' ? '&as=vendor' : '') + '">⚙️ Urus cabutan saya</a>';
    $('#cb').innerHTML = h;
    detik(c);
    if (c.tahap === 'selesai' && c.keputusan && c.pemenang && c.pemenang.length) {
      var rb = document.createElement('button'); rb.type = 'button'; rb.className = 'ps-btn g'; rb.textContent = '🎬 Tonton semula detik cabutan'; rb.onclick = function () { dedah(c, true); };
      var kb = $('#cbSh'); if (kb) kb.parentNode.insertBefore(rb, kb);
      var key = 'cbRev_' + c.id; var seen = false; try { seen = !!localStorage.getItem(key); } catch (_) {}
      if (!seen && Date.now() - (c.keputusan.at || 0) < 14 * 864e5) { try { localStorage.setItem(key, '1'); } catch (_) {} setTimeout(function () { dedah(c, false); }, 400); }
    }
  }

  function tk(n, c) { var L = Math.max(4, String((c.keputusan && c.keputusan.tiket) || 0).length); return '#' + String(n).padStart(L, '0'); }
  /* ---------- ⏳ Kiraan detik hidup (paparan sahaja) ---------- */
  var cdTm = 0;
  function detik(c) {
    clearInterval(cdTm);
    var el = $('#cbCd'); if (!el) return;
    var tgt = c.tahap === 'akan' ? c.mula : c.tahap === 'aktif' ? c.tamat : c.tahap === 'tunggu' ? c.cabutPada : 0;
    if (!tgt) return;
    var lbl = c.tahap === 'akan' ? 'Bermula dalam' : c.tahap === 'aktif' ? 'Penyertaan ditutup dalam' : (c.acara ? '🎉 Malam Cabutan bermula dalam' : '🎲 Cabutan dalam');
    var p2 = function (n) { return (n < 10 ? '0' : '') + n; };
    var tick = function () {
      var ms = tgt - Date.now();
      if (ms <= 0) { clearInterval(cdTm); el.innerHTML = '<b class="cb-now">' + (c.tahap === 'tunggu' ? '🎲 Sedang mencabut… sila tunggu' : '⏳ Mengemas kini…') + '</b>'; S.rl = (S.rl || 0) + 1; if (S.rl <= 6) setTimeout(function () { lihat(); }, (c.tahap === 'tunggu' ? 4000 : 2500) * S.rl); else el.innerHTML = '<b class="cb-now">🎲 Keputusan akan keluar sebentar lagi. Tarik ke bawah untuk muat semula.</b>'; return; }
      var x = Math.floor(ms / 1000), d = Math.floor(x / 86400), h = Math.floor(x % 86400 / 3600), m = Math.floor(x % 3600 / 60), sc = x % 60;
      el.innerHTML = '<span class="cb-cl">' + lbl + '</span><div class="cb-clk">' + [[d, 'hari'], [h, 'jam'], [m, 'minit'], [sc, 'saat']].map(function (u) { return '<div><b>' + p2(u[0]) + '</b><small>' + u[1] + '</small></div>'; }).join('') + '</div>' + (ms < 3600e3 ? '<span class="cb-hot">🔥 Kurang sejam lagi!</span>' : '');
    };
    tick(); cdTm = setInterval(tick, 1000);
  }

  /* ---------- 🎬 Detik cabutan: dedah pemenang satu persatu (data sebenar pemenang) ---------- */
  function dedah(c, ulang) {
    if (document.getElementById('cbRv')) return;
    var W = c.pemenang.slice().sort(function (a, b) { return b.i - a.i; });   // hadiah kecil dahulu, hadiah utama terakhir
    var ov = document.createElement('div'); ov.id = 'cbRv'; ov.setAttribute('role', 'dialog');
    ov.innerHTML = '<div class="rv-in"><div class="rv-t">🎁 ' + esc(c.tajuk) + '</div><div class="rv-my" id="rvMy"></div><div class="rv-s" id="rvS">🎲 Sedang mencabut…</div><div class="rv-roll" id="rvR">000000</div><div class="rv-l" id="rvL"></div><div class="rv-f" id="rvF"></div><button type="button" class="rv-x" id="rvX">Langkau ›</button></div>';
    document.body.appendChild(ov); document.body.style.overflow = 'hidden';
    var tms = [], iv = 0, done = false;
    try { history.pushState({ cbRv: 1 }, ''); } catch (_) {}
    var shut = function () { tms.forEach(clearTimeout); clearInterval(iv); ov.remove(); document.body.style.overflow = ''; window.removeEventListener('popstate', onPop); };
    var onPop = function () { shut(); };
    window.addEventListener('popstate', onPop);
    var close = function () { if (history.state && history.state.cbRv) history.back(); else shut(); };
    ov.querySelector('#rvX').onclick = function () { if (!done) { finish(true); } else close(); };
    var TOT = (c.keputusan && c.keputusan.tiket) || 0, NUM = TOT > 0 && W.every(function (w) { return w.no; }), LEN = NUM ? Math.max(4, String(TOT).length) : 6;
    var rnd = function () { return String(NUM ? 1 + Math.floor(Math.random() * TOT) : Math.floor(Math.random() * 1e6)).padStart(LEN, '0'); };
    var lockS = '';   // digit yang sudah "berhenti" (kiri ke kanan)
    var roll = function (on) { clearInterval(iv); if (on) iv = setInterval(function () { var r = rnd(); $('#rvR').textContent = (NUM ? '#' : '') + lockS + r.slice(lockS.length); }, 55); };
    var mine = function (w) { return c.saya && c.saya.no && w.no >= c.saya.no[0] && w.no <= c.saya.no[1]; };
    if (NUM && c.saya && c.saya.no) $('#rvMy').innerHTML = '🎟️ Tiket anda: <b>' + tk(c.saya.no[0], c) + (c.saya.no[1] > c.saya.no[0] ? ' – ' + tk(c.saya.no[1], c) : '') + '</b>';
    var addW = function (w) {
      var me = c.menang && c.menang.i === w.i;
      var d = document.createElement('div'); d.className = 'rv-w' + (w.i === 0 ? ' top' : '') + (me ? ' me' : '');
      d.innerHTML = '<span>' + (w.i === 0 ? '🏆' : '🎖️') + ' Hadiah #' + (w.i + 1) + '</span><b>' + esc(w.nama || 'Pemenang') + (me ? ' (ANDA!)' : '') + (NUM ? ' <small style="opacity:.8">🎟️ ' + tk(w.no, c) + '</small>' : '') + '</b><i>' + rm(w.rm) + '</i>';
      $('#rvL').appendChild(d);
    };
    var finish = function (skip) {
      tms.forEach(clearTimeout); roll(false); done = true;
      if (skip) { $('#rvL').innerHTML = ''; W.forEach(addW); }
      $('#rvR').style.display = 'none';
      $('#rvS').textContent = '🏆 Keputusan rasmi';
      $('#rvF').innerHTML = c.menang ? '<div class="rv-win">🎉 TAHNIAH! Anda menang ' + rm(c.menang.rm) + '</div><small>Tutup untuk tuntut hadiah anda.</small>' : '<div class="rv-lose">Terima kasih kerana menyertai 🙏</div><small>Setiap pesanan yang selesai = peluang dalam cabutan seterusnya.</small>';
      $('#rvX').textContent = 'Lihat keputusan ›';
      if (c.menang) confetti(ov);
    };
    var t = ulang ? 600 : 2600;
    roll(true);
    W.forEach(function (w, k) {
      tms.push(setTimeout(function () { lockS = ''; $('#rvR').className = 'rv-roll'; $('#rvS').textContent = (w.i === 0 ? '🥁 Hadiah UTAMA…' : 'Hadiah #' + (w.i + 1) + '…'); roll(true); }, t));
      t += w.i === 0 ? 2400 : 1200;
      if (NUM) {   // 🎰 digit berhenti satu demi satu pada nombor tiket pemenang SEBENAR
        var tgt = String(w.no).padStart(LEN, '0'), step = ulang ? 250 : (w.i === 0 ? 800 : 400);
        for (var q = 1; q <= LEN; q++) (function (q) { tms.push(setTimeout(function () { lockS = tgt.slice(0, q); if (navigator.vibrate) try { navigator.vibrate(20); } catch (_) {} }, t)); t += step; })(q);
      }
      tms.push(setTimeout(function () { roll(false); $('#rvR').textContent = NUM ? '#' + String(w.no).padStart(LEN, '0') : '🎉'; if (mine(w)) $('#rvR').className = 'rv-roll me'; addW(w); if (navigator.vibrate) try { navigator.vibrate(w.i === 0 ? [80, 60, 160] : 60); } catch (_) {} }, t));
      t += NUM ? 1500 : 900;
    });
    tms.push(setTimeout(function () { finish(false); }, t + 300));
  }
  function confetti(host) {
    var cv = document.createElement('canvas'); cv.className = 'rv-cf'; host.appendChild(cv);
    var W = cv.width = innerWidth, H = cv.height = innerHeight, x = cv.getContext('2d'), P = [], col = ['#F5C451', '#D3122A', '#16a34a', '#2563eb', '#fff', '#F0532B'];
    for (var i = 0; i < 160; i++) P.push({ x: W / 2, y: H * .35, vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4, r: Math.random() * 6 + 3, c: col[i % col.length], a: Math.random() * 6 });
    var n = 0; (function f() { x.clearRect(0, 0, W, H); P.forEach(function (p) { p.vy += .35; p.x += p.vx; p.y += p.vy; p.a += .2; x.fillStyle = p.c; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * .6); x.restore(); }); if (++n < 200 && host.isConnected) requestAnimationFrame(f); else cv.remove(); })();
  }
  function menangBox(c) {
    var m = c.menang;
    if (m.status === 'tuntut') return '<div class="ps-card" style="border:2px solid #D3122A"><b>🎉 Tahniah! Anda memenangi hadiah #' + (m.i + 1) + ': ' + rm(m.rm) + '</b><p class="ps-mut">Tuntut sebelum ' + tgl(m.tamatTuntut) + '. Jawab soalan kemahiran dan pastikan Maklumat Bank anda telah disahkan.</p>' + soalanHtml(c, 'tq') +
      '<div class="ps-f"><label>DuitNow QR anda (pilihan — memudahkan pemindahan)</label><input type="file" accept="image/*" id="cbQr"></div>' +
      '<label class="cb-opt"><input type="checkbox" id="cbNm">Benarkan nama saya (2 perkataan pertama) dipaparkan dalam senarai pemenang. Jika tidak, nama kekal bertopeng.</label>' +
      '<div id="cbBank" class="ps-safe">Menyemak Maklumat Bank…</div><button class="ps-btn" id="cbClaim" type="button">Tuntut hadiah</button></div>';
    var st = WST[m.status] || ['', ''];
    return '<div class="ps-card" style="border:2px solid #146C2E"><b>🎉 Anda pemenang hadiah #' + (m.i + 1) + ': ' + rm(m.rm) + '</b><div style="margin-top:6px"><span class="' + st[1] + '">' + st[0] + '</span></div>' + (m.status === 'menunggu_bayar' ? '<p class="ps-mut">Tuntutan diterima dan direkod oleh sistem MYRIDERKU. Pasukan Pengesahan memindahkan hadiah ke akaun bank anda yang disahkan — anda akan menerima notifikasi sebaik selesai.</p>' : '') + '</div>';
  }
  function keputusanBox(c) {
    var paid = c.pemenang.filter(function (w) { return w.status === 'dibayar'; }).length;
    return '<div class="ps-card"><b>🏆 Senarai pemenang</b><p class="ps-mut">' + paid + ' daripada ' + c.pemenang.length + ' hadiah telah dibayar.</p>' + (c.pemenang.length ? c.pemenang.map(function (w) { var st = WST[w.status] || ['', '']; return '<div class="cb-w"><div><b>#' + (w.i + 1) + ' ' + esc(w.nama) + '</b><div class="ps-mut">' + rm(w.rm) + (w.status === 'dibayar' ? ' · dipindahkan ' + tgl(w.dibayarAt) + (w.ruj ? ' · ruj. ****' + esc(w.ruj) : '') : '') + '</div></div><span class="' + st[1] + '">' + st[0] + '</span></div>'; }).join('') : '<p class="ps-mut">Tiada peserta yang layak — hadiah dipulangkan kepada penganjur.</p>') + '</div>';
  }
  function bankCheck() {
    var el = $('#cbBank'); if (!el || !V().bankGet) return;
    V().bankGet({}).then(function (r) { var b = r.data || {};
      el.innerHTML = b.status === 'verified' ? '✅ Akaun bank disahkan: ' + esc(b.bankName) + ' ' + esc(b.account) + ' (' + esc(b.accountName) + ')' : b.status === 'pending' ? '⏳ Maklumat Bank sedang disahkan oleh Pasukan Pengesahan MYRIDERKU. Anda boleh tuntut selepas disahkan.' : '⚠️ Sila <a href="bank.html">isi Maklumat Bank</a> dahulu (disahkan oleh Pasukan Pengesahan MYRIDERKU sebelum hadiah dipindahkan — melindungi anda daripada penipuan).';
    }).catch(function () { el.innerHTML = '⚠️ <a href="bank.html">Semak Maklumat Bank</a> anda.'; });
  }

  /* ---------- Penganjur ---------- */
  function urus() {
    var a = AUTH(); if (!a || !a.currentUser || a.currentUser.isAnonymous) {
      $('#cb').innerHTML = '<div class="ps-card"><b>Log masuk diperlukan</b><p class="ps-mut">' + (VEND ? 'Log masuk di app Vendor, kemudian buka semula halaman ini.' : 'Log masuk dengan akaun MYRIDERKU Affiliate anda.') + '</p><button class="ps-btn" id="cbLogin" type="button">Log masuk</button></div>'; return;
    }
    Promise.all([C('saya'), C('info')]).then(function (r) { S.saya = r[0]; S.info = r[1]; drawUrus(); }).catch(function (e) { $('#cb').innerHTML = '<div class="ps-card">' + esc(err(e)) + '</div>'; });
  }
  var ST = { draf: ['📝 Draf — bayar deposit', 'cb-wait'], semak: ['⏳ Deposit sedang disahkan', 'cb-wait'], lulus: ['✅ Diluluskan', 'cb-ok'], selesai: ['🏆 Selesai', 'cb-ok'], batal: ['Dibatalkan', 'cb-wait'], ditolak: ['Ditolak', 'cb-wait'] };
  function drawUrus() {
    var s = S.saya, jenis = VEND ? 'kedai' : 'affiliate', boleh = s.boleh[jenis], b = S.info.bayar;
    var h = '<div class="cb-hero"><b>🎯 Anjurkan Cabutan Bertuah</b><span>' + (VEND ? 'Kedai sunyi walaupun produk sedap? Promosi biasa makin kurang dilihat, pelanggan lalu tanpa singgah. Ramai peniaga rasa begini. Anjurkan cabutan: setiap pesanan selesai = 1 penyertaan — pelanggan ada sebab untuk kembali.' : 'Kongsi pautan tapi kurang yang membeli? Ramai affiliate rasa begini. Anjurkan cabutan: setiap pesanan selesai melalui pautan cabutan anda = 1 penyertaan — kawan ada sebab untuk mencuba.') + '</span></div>' +
      '<div class="ps-card"><b>📘 Panduan: jana lebih pendapatan dengan cabutan</b>' +
      '<div class="cb-step"><i>1</i><div><b>Tetapkan hadiah yang menarik tetapi berpatutan.</b> Contoh: 3 pemenang (RM500, RM300, RM100). Deposit = jumlah hadiah + caj pengurusan ' + S.info.cajPct + '% daripada deposit.</div></div>' +
      '<div class="cb-step"><i>2</i><div><b>Pilih belanja minimum</b> sedikit lebih tinggi daripada purata pesanan (contoh RM20–RM30) supaya pelanggan menambah item.</div></div>' +
      '<div class="cb-step"><i>3</i><div><b>Bayar deposit</b> ke akaun rasmi MYRIDERKU & muat naik resit. Sistem membuka cabutan secara automatik sebaik deposit disahkan oleh Pasukan Pengesahan MYRIDERKU.</div></div>' +
      '<div class="cb-step"><i>4</i><div><b>Kongsi setiap hari</b> — butang Kongsi menjana ayat baharu (Hook → Masalah → Penyelesaian → CTA) untuk WhatsApp, Facebook, TikTok & Instagram.</div></div>' +
      '<div class="cb-step"><i>5</i><div><b>Selepas cabutan, kongsi poster bukti pemenang.</b> Bukti hadiah dibayar membina kepercayaan — cabutan seterusnya lebih ramai peserta.</div></div></div>';
    if (!boleh) h += '<div class="ps-safe">' + (VEND ? 'Akaun Vendor anda belum diluluskan.' : 'Hanya MYRIDERKU Affiliate yang aktif boleh menganjurkan cabutan. Aktifkan di halaman Affiliate dahulu.') + '</div>';
    else h += '<div class="ps-card ps-f" id="cbNew"><b>➕ Cabutan baharu</b>' +
      '<label>Tajuk</label><input id="nT" maxlength="80" placeholder="' + (VEND ? 'Cabutan Bertuah Hujung Bulan' : 'Cabutan Duta — beli melalui pautan saya') + '">' +
      '<label>Hadiah tunai setiap pemenang (RM)</label><div id="nH"><div class="cb-tier"><input inputmode="decimal" value="500"></div><div class="cb-tier"><input inputmode="decimal" value="300"></div><div class="cb-tier"><input inputmode="decimal" value="100"></div></div>' +
      '<div style="display:flex;gap:6px"><button class="ps-btn g" id="nAdd" type="button">+ Pemenang</button><button class="ps-btn g" id="nDel" type="button">− Pemenang</button></div>' +
      '<div class="ps-safe" id="nCalc"></div>' +
      '<label>Belanja minimum setiap penyertaan (RM)</label><input id="nMin" inputmode="decimal" value="20"><label>Had penyertaan setiap pelanggan</label><input id="nMax" type="number" min="1" max="20" value="10">' +
      '<label>Mula</label><input id="nMula" type="datetime-local"><label>Tempoh (hari)</label><input id="nHari" type="number" min="1" max="31" value="14">' +
      '<label>Soalan kemahiran (untuk penyertaan percuma & tuntutan)</label><input id="nQ" maxlength="160" placeholder="Contoh: Apakah nama platform penghantaran ini?">' +
      [0, 1, 2].map(function (i) { return '<div style="display:flex;gap:6px;align-items:center;margin-top:6px"><input type="radio" name="nB" value="' + i + '" style="width:auto"' + (i === 0 ? ' checked' : '') + '><input id="nP' + i + '" maxlength="60" placeholder="Pilihan ' + (i + 1) + (i === 0 ? ' (tanda bulat = jawapan betul)' : '') + '"></div>'; }).join('') +
      '<label>Terma tambahan (pilihan)</label><textarea id="nTr" maxlength="600" rows="3"></textarea>' +
      '<button class="ps-btn" id="nGo" type="button">Cipta cabutan</button><div class="ps-mut" id="nE"></div></div>';
    h += (s.list.length ? s.list.map(function (c) {
      var st = ST[c.status] || [c.status, ''], d = c.dana;
      var x = '<div class="ps-card" data-id="' + esc(c.id) + '"><span class="' + st[1] + '">' + st[0] + '</span><b style="display:block;margin-top:6px">' + esc(c.tajuk) + '</b><span class="ps-mut">' + tgl(c.mula) + ' → ' + tgl(c.tamat) + ' · ' + c.hadiah.length + ' pemenang</span>' +
        '<div class="ps-mut" style="margin-top:6px">Hadiah ' + rm(c.jumlah) + ' + caj pengurusan ' + rm(c.caj) + ' = <b>deposit ' + rm(c.deposit) + '</b></div>' + (c.nota ? '<div class="ps-safe">Nota Pasukan Pengesahan: ' + esc(c.nota) + '</div>' : '');
      if (c.status === 'draf') x += '<div class="ps-safe">Pindahkan tepat <b>' + rm(c.deposit) + '</b> ke akaun rasmi MYRIDERKU:<br>' + esc(b.bank || '-') + ' · ' + esc(b.acc || 'Belum ditetapkan') + ' · ' + esc(b.name || '') + (b.qr ? '<br><img src="' + esc(b.qr) + '" alt="QR DuitNow" style="max-width:180px;margin-top:6px;border-radius:10px">' : '') + '</div>' +
        '<div class="ps-f"><label>No. rujukan transaksi bank</label><input data-f="ruj" maxlength="60"><label>Resit (gambar)</label><input type="file" accept="image/*" data-f="img"></div><button class="ps-btn" data-a="resit" type="button">Hantar resit deposit</button><button class="ps-btn g" data-a="padam" type="button">Padam draf</button>';
      if (c.status === 'lulus' || c.status === 'selesai') x += '<a class="ps-btn g" style="display:block;text-align:center;text-decoration:none" href="cabutan.html?id=' + esc(c.id) + '">👀 Lihat halaman cabutan</a><button class="ps-btn" data-a="kongsi" type="button">' + (c.status === 'selesai' ? '🏆 Kongsi bukti pemenang' : '📤 Kongsi cabutan') + '</button>';
      if (d) x += '<div class="ps-mut" style="margin-top:6px">Dana: dibayar kepada pemenang ' + rm(d.dibayar) + ' · dipulangkan kepada anda ' + rm(d.dipulang) + '</div>';
      return x + '</div>';
    }).join('') : '');
    $('#cb').innerHTML = h;
    var mula = $('#nMula'); if (mula) { var t = new Date(Date.now() + 2 * 3600e3 + 8 * 3600e3); mula.value = t.toISOString().slice(0, 16); calc(); }
  }
  function tiers() { return Array.from(document.querySelectorAll('#nH input')).map(function (i) { return +i.value || 0; }); }
  function calc() { var el = $('#nCalc'); if (!el) return; var j = tiers().reduce(function (a, x) { return a + x; }, 0), dep = Math.ceil(j / (1 - S.info.cajPct / 100) * 100) / 100; el.innerHTML = 'Jumlah hadiah <b>' + rm(j) + '</b> · caj pengurusan ' + S.info.cajPct + '% <b>' + rm(dep - j) + '</b> · <b>deposit ' + rm(dep) + '</b>'; }

  document.addEventListener('input', function (e) { if (e.target.closest('#nH')) calc(); });
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.id === 'cbLogin') { needLogin().then(function () { urus(); }).catch(function (er) { toast(err(er)); }); return; }
    if (t.id === 'cbFree') { var j = pick('pq'); if (j < 0) return toast('Pilih jawapan dahulu.'); t.disabled = true;
      needLogin().then(function () { return C('percuma', { id: ID, jawapan: j }); }).then(function () { toast('🎟️ Penyertaan percuma diterima!'); lihat(); }).catch(function (er) { t.disabled = false; toast(err(er)); }); return; }
    if (t.id === 'cbClaim') { var k = pick('tq'); if (k < 0) return toast('Jawab soalan kemahiran dahulu.'); t.disabled = true;
      img2data(($('#cbQr').files || [])[0]).then(function (qr) { return C('tuntut', { id: ID, jawapan: k, qr: qr, namaPenuh: $('#cbNm').checked }); })
        .then(function () { toast('✅ Tuntutan diterima. Hadiah akan dipindahkan ke akaun bank anda.'); lihat(); }).catch(function (er) { t.disabled = false; toast(err(er)); }); return; }
    if (t.id === 'cbIngat') { needLogin().then(function () { t.disabled = true; return C('ingat', { id: ID, on: !S.c.ingat }); }).then(function (r) { toast(r.on ? '🔔 Kami akan ingatkan anda sebelum Malam Cabutan' : 'Peringatan dimatikan'); lihat(); }).catch(function (er) { t.disabled = false; toast(err(er)); }); return; }
    if (t.id === 'cbVer') { hashHex(S.c.keputusan.seed).then(function (h) { $('#cbVerR').innerHTML = h === S.c.hash ? '✅ Padan — keputusan tidak diubah selepas cabutan dikunci.' : '❌ Tidak padan.'; }); return; }
    if (t.id === 'cbSh') { if (S.c.tahap === 'selesai') poster(S.c).then(function (f) { shareSheet('menang', S.c, f); }); else shareSheet('cabutan', S.c); return; }
    if (t.id === 'nAdd') { var hh = $('#nH'); if (hh.children.length < 20) { var d = document.createElement('div'); d.className = 'cb-tier'; d.innerHTML = '<input inputmode="decimal" value="50">'; hh.appendChild(d); calc(); } return; }
    if (t.id === 'nDel') { var h2 = $('#nH'); if (h2.children.length > 1) { h2.lastChild.remove(); calc(); } return; }
    if (t.id === 'nGo') { t.disabled = true; $('#nE').textContent = '';
      var m = new Date($('#nMula').value + ':00+08:00').getTime();
      C('cipta', { jenis: VEND ? 'kedai' : 'affiliate', tajuk: $('#nT').value, hadiah: tiers(), min: +$('#nMin').value, maxE: +$('#nMax').value, mula: m, tamat: m + (+$('#nHari').value || 0) * 864e5,
        soalan: $('#nQ').value, pilihan: [0, 1, 2].map(function (i) { return $('#nP' + i).value; }), betul: pick('nB'), terma: $('#nTr').value })
        .then(function (r) { toast('Cabutan dicipta. Deposit: ' + rm(r.deposit)); urus(); }).catch(function (er) { t.disabled = false; $('#nE').textContent = err(er); }); return; }
    var a = t.closest('[data-a]'), card = t.closest('[data-id]'); if (!a || !card) return;
    var id = card.dataset.id, c = (S.saya && S.saya.list || []).find(function (x) { return x.id === id; });
    if (a.dataset.a === 'resit') { var ruj = card.querySelector('[data-f="ruj"]').value; a.disabled = true;
      img2data((card.querySelector('[data-f="img"]').files || [])[0]).then(function (img) { return C('resit', { id: id, ruj: ruj, img: img }); })
        .then(function () { toast('Resit diterima sistem. Pasukan Pengesahan akan menyemak penyata bank.'); urus(); }).catch(function (er) { a.disabled = false; toast(err(er)); }); }
    if (a.dataset.a === 'padam' && confirm('Padam draf cabutan ini?')) C('padam', { id: id }).then(urus).catch(function (er) { toast(err(er)); });
    if (a.dataset.a === 'kongsi' && c) { if (c.status === 'selesai') poster(c).then(function (f) { shareSheet('menang', c, f); }); else shareSheet('cabutan', c); }
  });

  function start() {
    if (!V() || !V().cabutan) { $('#cb').innerHTML = '<div class="ps-card">Sambungan pelayan belum tersedia.</div>'; return; }
    var a = AUTH(), go = function () { if (ID) lihat().then(function () { if (S.c && S.c.menang && S.c.menang.status === 'tuntut') bankCheck(); }); else if (URUS) urus(); else senarai(); };
    if (!a) return go();
    var off = a.onAuthStateChanged(function () { off(); go(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
