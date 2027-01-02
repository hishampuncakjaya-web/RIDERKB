/* 🏆 Lencana Pencapaian Kedai + ⭐ Vendor Nilai Rider (frontend). Data sebenar dari pelayan; tiada nombor rekaan. */
(function (g) {
  'use strict';
  var d = document, V = function () { return g.MYRIDERKU_V81; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var toast = function (t) { if (g.MRPro && MRPro.toast) return MRPro.toast(t); var e = d.createElement('div'); e.textContent = t; e.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#0F1B3D;color:#fff;padding:10px 16px;border-radius:12px;z-index:99999;font:600 14px system-ui;max-width:90vw'; d.body.appendChild(e); setTimeout(function () { e.remove(); }, 3200); };
  var err = function (e) { return (e && (e.message || (e.details && e.details.message))) || 'Ralat. Cuba lagi.'; };
  var sheet = function (title, html) {
    var w = d.createElement('div'); w.className = 'mpc-w';
    w.innerHTML = '<div class="mpc-s" role="dialog" aria-label="' + esc(title) + '"><div class="mpc-h"><b>' + esc(title) + '</b><button type="button" class="mpc-x" aria-label="Tutup">✕</button></div><div class="mpc-b">' + html + '</div></div>';
    w.addEventListener('click', function (e) { if (e.target === w || e.target.closest('.mpc-x')) w.remove(); });
    d.body.appendChild(w); return w;
  };
  if (!d.getElementById('mpcCss')) { var st = d.createElement('style'); st.id = 'mpcCss';
    st.textContent = '.mpc-w{position:fixed;inset:0;background:rgba(10,15,35,.55);z-index:9999;display:flex;align-items:flex-end;justify-content:center}.mpc-s{background:#fff;color:#0F1B3D;width:100%;max-width:520px;border-radius:20px 20px 0 0;max-height:88vh;overflow:auto;padding:16px 16px calc(16px + env(safe-area-inset-bottom));font-family:system-ui,sans-serif}.mpc-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:17px}.mpc-x{border:0;background:#F2F4F8;border-radius:50%;width:34px;height:34px;font-size:16px}'
      + '.mpc-chip{display:inline-block;margin:4px;padding:10px 12px;border-radius:14px;border:1.5px solid #E3E7EF;background:#fff;font:600 14px system-ui;color:#0F1B3D}.mpc-chip.on{border-color:#C8102E;background:#FFF1EE}.mpc-v{display:flex;gap:10px;margin:6px 0 12px}.mpc-v button{flex:1;font-size:28px;padding:12px;border-radius:16px;border:2px solid #E3E7EF;background:#fff}.mpc-v button.on{border-color:#C8102E;background:#FFF1EE}'
      + '.mpc-go{display:block;width:100%;margin-top:12px;padding:14px;border:0;border-radius:14px;background:linear-gradient(135deg,#E8333F,#9E0B1C);color:#fff;font:800 15px system-ui}.mpc-go:disabled{opacity:.5}.mpc-ta{width:100%;box-sizing:border-box;margin-top:8px;border:1.5px solid #E3E7EF;border-radius:12px;padding:10px;font:14px system-ui;min-height:60px}'
      + '.mpc-card{margin:12px 0;padding:14px;border-radius:18px;background:linear-gradient(135deg,#FFF4E5,#FFE8EC);border:1px solid #FFD8C2;color:#0F1B3D;font-family:system-ui,sans-serif}.mpc-bar{height:10px;border-radius:9px;background:#fff;overflow:hidden;margin:8px 0 4px}.mpc-bar i{display:block;height:100%;background:linear-gradient(90deg,#FFB020,#E8333F)}.mpc-bd{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.mpc-bd span{background:#fff;border-radius:999px;padding:4px 10px;font:700 12.5px system-ui}';
    d.head.appendChild(st); }

  /* ---------- 🏆 Lencana Pencapaian Kedai (Vendor) ---------- */
  var MRKLencana = {
    vendor: function (box, shopName) {
      if (!box || !V() || !V().pencapaian) return;
      V().pencapaian().then(function (r) {
        var x = r && r.data; if (!x || !x.enabled) return;
        var lo = x.terkini || 0, pct = x.next ? Math.round((x.n - lo) / (x.next - lo) * 100) : 100;
        var c = d.getElementById('mpcLen') || d.createElement('div'); c.id = 'mpcLen'; c.className = 'mpc-card';
        c.innerHTML = '<b style="font-size:16px">🏆 Pencapaian Kedai</b><div style="margin-top:4px">' + x.n + ' pesanan selesai</div>'
          + (x.next ? '<div class="mpc-bar"><i style="width:' + Math.max(3, pct) + '%"></i></div><small>Lagi ' + x.baki + ' pesanan untuk lencana ' + x.next + ' 🎯</small>' : '<small>Semua lencana dicapai 👑</small>')
          + (x.capai.length ? '<div class="mpc-bd">' + x.capai.map(function (t) { return '<span>🏅 ' + t + '</span>'; }).join('') + '</div><button type="button" class="mpc-go" data-len="1">🎉 Kongsi pencapaian ' + x.terkini + ' pesanan</button>' : '<div style="margin-top:6px;font-size:13px;opacity:.8">Lencana pertama pada 10 pesanan selesai.</div>');
        if (!c.parentNode) box.insertAdjacentElement('afterbegin', c);
        c.onclick = function (e) { if (!e.target.closest('[data-len]')) return; MRKLencana.kongsi(x.terkini, shopName); };
      }).catch(function () {});
    },
    /* 🏪 Kad Kedai Rasmi: untuk Vendor yang telah diluluskan */
    rasmi: function (s, uid) {
      if (!s || s.approved !== true || !g.MRKKadSedia) return;
      g.MRKKadSedia().then(function (K) {
        K.tunjuk({ jenis: 'kedaiini', url: g.MRPromo && uid ? MRPromo.link(uid) : location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/, 'myriderku.com') + '/', fail: 'kedai-rasmi-myriderku', keluar: 'Kembali ke kedai ›',
          tajuk: 'Ini kedai anda. Anda yang bina. 🏆', sub: 'Bukan mudah memulakan perniagaan sendiri, tetapi anda berani. Kami bangga kedai anda sebahagian daripada keluarga MYRIDERKU. 🤍',
          kad: { tema: 'hijau', reben: 'Kedai Rasmi', nama: s.name || 'Kedai kami', foto: s.logo, ikon: '🏪', tag: 'Dibina dengan titik peluh sendiri', tanda: ['Diluluskan', 'Kedai tempatan', 'Rider hantar'] },
          bangga: ['🏆 *' + (s.name || 'Kedai kami') + ' kini KEDAI RASMI MYRIDERKU!* Terima kasih kepada semua yang percaya kepada kami.', '🏪 *Dari usaha kecil, kini ' + (s.name || 'kedai kami') + ' rasmi di MYRIDERKU!* Kami bina dengan titik peluh sendiri.'] });
      }).catch(function () {});
    },
    teks: function (t, nama) { return '🎉 ' + (nama || 'Kedai kami') + ' telah mencapai ' + t + ' pesanan di MYRIDERKU! Terima kasih semua pelanggan. Jom pesan lagi 🛵'; },
    kongsi: function (t, nama) {
      if (g.MRKAppHidup) MRKAppHidup.confetti();
      var uid = null; ['vendor', '[DEFAULT]'].some(function (n) { try { var u = firebase.app(n).auth().currentUser; uid = u && u.uid; } catch (e) {} return !!uid; });
      var url = g.MRPromo && uid ? MRPromo.link(uid) : location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + '/';
      var title = MRKLencana.teks(t, nama), biasa = { title: 'Pencapaian', text: title, url: url, kind: 'pencapaian', ctx: { nama: nama || 'Kedai kami', n: Number(t).toLocaleString('ms-MY') } };
      if (g.MRKKadSedia) return g.MRKKadSedia().then(function (K) {
        K.tunjuk({ jenis: 'kedaiini', url: url, fail: 'pencapaian-kedai', tajuk: 'Lihat apa yang anda bina. 🏆', sub: 'Setiap pesanan ini ialah hasil penat anda, dan setiap satu datang daripada pelanggan yang percaya. Kami bangga dengan anda. 🤍',
          kad: { tema: 'hijau', reben: 'Pencapaian', nama: nama || 'Kedai kami', tag: 'Dibina dengan usaha, satu demi satu', angka: Number(t).toLocaleString('ms-MY'), unit: 'pesanan selesai', tanda: ['Rekod sebenar', 'Pelanggan percaya', 'Kedai tempatan']}, bangga: [title] });
      }).catch(function () { if (g.MRPro && MRPro.share) MRPro.share(biasa); });
      if (g.MRPro && MRPro.share) return MRPro.share(biasa);
    }
  };

  /* ---------- ⭐ Vendor Nilai Rider ---------- */
  var sebabP = null;
  var MRKNilai = {
    open: function (orderId, done) {
      if (!V() || !V().nilaiRider) return;
      if (!sebabP) sebabP = V().nilaiRider('sebab', {}).then(function (r) { return r.data; }).catch(function (e) { sebabP = null; throw e; });
      sebabP.then(function (S) {
        if (!S || !S.enabled) return toast('Ciri ini belum diaktifkan.');
        var w = sheet('⭐ Nilai Rider', '<div style="font-size:14px;opacity:.85">Bagaimana Rider untuk pesanan ini? Penilaian hanya dilihat oleh Admin; Rider nampak ringkasan sahaja.</div>'
          + '<div class="mpc-v"><button type="button" data-v="1" aria-label="Bagus">👍</button><button type="button" data-v="-1" aria-label="Kurang baik">👎</button></div><div id="mpcSb"></div>'
          + '<textarea class="mpc-ta" id="mpcNt" maxlength="160" placeholder="Nota (pilihan)" hidden></textarea><button type="button" class="mpc-go" id="mpcGo" disabled>Hantar penilaian</button>');
        var v = 0, sb = '';
        var draw = function () {
          var L = v === 1 ? S.naik : v === -1 ? S.turun : [];
          w.querySelector('#mpcSb').innerHTML = L.map(function (x) { return '<button type="button" class="mpc-chip' + (sb === x[0] ? ' on' : '') + '" data-s="' + esc(x[0]) + '">' + esc(x[1]) + '</button>'; }).join('');
          w.querySelector('#mpcNt').hidden = !v; w.querySelector('#mpcGo').disabled = !(v && sb);
          w.querySelectorAll('[data-v]').forEach(function (b) { b.classList.toggle('on', +b.dataset.v === v); });
        };
        w.addEventListener('click', function (e) {
          var b = e.target.closest('[data-v]'); if (b) { v = +b.dataset.v; sb = ''; draw(); return; }
          var s = e.target.closest('[data-s]'); if (s) { sb = s.dataset.s; draw(); return; }
          if (e.target.closest('#mpcGo')) {
            var go = w.querySelector('#mpcGo'); go.disabled = true;
            V().nilaiRider('nilai', { orderId: orderId, v: v, sebab: sb, nota: w.querySelector('#mpcNt').value }).then(function () { w.remove(); toast('Terima kasih ✓ Penilaian dihantar.'); if (done) done(); })
              .catch(function (e2) { go.disabled = false; toast(err(e2)); });
          }
        });
      }).catch(function (e) { toast(err(e)); });
    },
    rider: function (box) {   // Rider: ringkasan pujian
      if (!box || !V() || !V().nilaiRider) return;
      V().nilaiRider('saya', {}).then(function (r) {
        var x = r && r.data; if (!x || !x.enabled || !(x.naik + x.turun)) return;
        var c = d.getElementById('mpcRv') || d.createElement('div'); c.id = 'mpcRv'; c.className = 'mpc-card';
        c.innerHTML = '<b>⭐ Penilaian dari Vendor</b><div style="margin-top:4px">👍 ' + x.naik + ' &nbsp; 👎 ' + x.turun + '</div>' + (x.puji.length ? '<div class="mpc-bd">' + x.puji.map(function (p) { return '<span>' + esc(p[0]) + ' × ' + p[1] + '</span>'; }).join('') + '</div>' : '');
        if (!c.parentNode) box.appendChild(c);
      }).catch(function () {});
    },
    admin: function (riderUid, box) {
      if (!box || !V() || !V().nilaiRider) return;
      box.innerHTML = '<small>Memuat penilaian Vendor…</small>';
      V().nilaiRider('admin', { riderUid: riderUid }).then(function (r) {
        var x = r && r.data; if (!x || !x.enabled) { box.innerHTML = '<small>Suis "Vendor Nilai Rider" belum dihidupkan.</small>'; return; }
        box.innerHTML = '<b>⭐ Penilaian Vendor</b> 👍 ' + (+x.sum.naik || 0) + ' · 👎 ' + (+x.sum.turun || 0)
          + (x.list.length ? '<div style="margin-top:6px">' + x.list.map(function (e) { return '<div style="padding:6px 0;border-top:1px solid #eee;font-size:13px">' + (e.v > 0 ? '👍' : '👎') + ' ' + esc(e.sebab) + (e.nota ? ' — <i>' + esc(e.nota) + '</i>' : '') + '<br><small style="opacity:.7">Pesanan ' + esc(e.orderId) + ' · ' + new Date(e.at).toLocaleString('ms-MY') + '</small></div>'; }).join('') + '</div>' : '<div><small>Tiada penilaian lagi.</small></div>');
      }).catch(function (e) { box.innerHTML = '<small>' + esc(err(e)) + '</small>'; });
    }
  };
  /* ---------- ⏱️ Masa Sedia Kedai (Vendor) ---------- */
  var MRKSedia = {
    vendor: function (box) {
      if (!box || !V() || !V().masaSedia) return;
      V().masaSedia().then(function (r) {
        var x = r && r.data; if (!x || !x.enabled) return;
        var c = d.getElementById('mpcSd') || d.createElement('div'); c.id = 'mpcSd'; c.className = 'mpc-card'; c.style.background = 'linear-gradient(135deg,#EAF6FF,#EEF0FF)'; c.style.borderColor = '#CFE0FF';
        if (!x.cukup) c.innerHTML = '<b style="font-size:16px">⏱️ Masa Sedia Kedai</b><div style="margin-top:4px;font-size:14px">Perlu sekurang-kurangnya 5 pesanan yang ditanda "Siap" untuk mengira purata (sekarang ' + x.sampel + ').</div>';
        else {
          var lam = x.platform != null && x.minit > x.platform + 3, max = Math.max(x.minit, x.platform || 0, 1);
          c.innerHTML = '<b style="font-size:16px">⏱️ Masa Sedia Kedai</b><div style="margin:6px 0 2px">Purata anda: <b>' + x.minit + ' min</b>' + (lam ? ' 🐢' : ' ⚡') + '</div><div class="mpc-bar"><i style="width:' + Math.round(x.minit / max * 100) + '%;background:' + (lam ? 'linear-gradient(90deg,#FFB020,#E8333F)' : 'linear-gradient(90deg,#22C55E,#16A34A)') + '"></i></div>'
            + (x.platform != null ? '<small>Purata kedai lain: ' + x.platform + ' min</small><div class="mpc-bar"><i style="width:' + Math.round(x.platform / max * 100) + '%;background:#94A3B8"></i></div>' : '')
            + '<ul style="margin:8px 0 0;padding-left:18px;font-size:13.5px">' + x.tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul><small style="opacity:.7">Dikira dari ' + x.sampel + ' pesanan terkini (Diterima → Siap). Pelanggan nampak anggaran masa yang lebih tepat.</small>';
        }
        if (!c.parentNode) box.appendChild(c);
      }).catch(function () {});
    }
  };

  /* ---------- 📣 Poster Status Harian (Vendor) — 1080×1920, gambar sebenar + QR, TANPA harga ---------- */
  var loadQR = function () { if (g.qrcode) return Promise.resolve(true); return new Promise(function (r) { var s = d.createElement('script'); s.src = '/qrcode.js'; s.onload = function () { r(!!g.qrcode); }; s.onerror = function () { r(false); }; d.head.appendChild(s); }); };
  var loadImg = function (u) { return new Promise(function (r) { if (!/^https:\/\//.test(u || '')) return r(null); var i = new Image(); i.crossOrigin = 'anonymous'; i.onload = function () { r(i); }; i.onerror = function () { r(null); }; i.src = u; setTimeout(function () { r(null); }, 6000); }); };
  var HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'], BULAN = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
  var TEMA = [['#7A0A16', '#C8102E', '#FFB020'], ['#0F1B3D', '#1E3A8A', '#38BDF8'], ['#064E3B', '#047857', '#FDE047'], ['#4A1D6E', '#7E22CE', '#F9A8D4'], ['#7C2D12', '#EA580C', '#FDE68A'], ['#0C4A6E', '#0369A1', '#FCD34D'], ['#3F0D12', '#9F1239', '#FDBA74']];
  var MRKPoster = {
    items: function (menu) {   // item aktif & ada stok; gambar Cloudinary dahulu
      return Object.keys(menu || {}).map(function (k) { return menu[k]; }).filter(function (m) { return m && m.n && m.on !== false && m.st !== 0; })
        .map(function (m) { var im = (Array.isArray(m.imageUrls) && m.imageUrls[0]) || (Array.isArray(m.img) ? m.img[0] : ''); return { n: String(m.n).slice(0, 26), img: /^https:/.test(im || '') ? im : '' }; })
        .sort(function (a, b) { return (b.img ? 1 : 0) - (a.img ? 1 : 0); }).slice(0, 6);
    },
    make: function (o) {
      var W = 1080, H = 1920, c = d.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d'), now = new Date(), T = TEMA[now.getDay()];
      var gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, T[1]); gr.addColorStop(1, T[0]); x.fillStyle = gr; x.fillRect(0, 0, W, H);
      x.globalAlpha = .08; x.fillStyle = '#fff'; for (var i = 0; i < 14; i++) { x.beginPath(); x.arc((i * 233) % W, (i * 377) % H, 60 + (i * 37) % 120, 0, 7); x.fill(); } x.globalAlpha = 1;
      x.textAlign = 'center'; x.fillStyle = T[2]; x.font = '900 46px system-ui,sans-serif'; x.fillText('MENU HARI INI', W / 2, 150);
      x.fillStyle = '#fff'; x.font = '600 36px system-ui,sans-serif'; x.fillText(HARI[now.getDay()] + ', ' + now.getDate() + ' ' + BULAN[now.getMonth()] + ' ' + now.getFullYear(), W / 2, 205);
      var nm = String(o.shop || 'Kedai Kami'); x.font = '900 ' + (nm.length > 18 ? 66 : 84) + 'px system-ui,sans-serif'; x.fillText(nm.slice(0, 26), W / 2, 320);
      /* Kisah pendek Hook → Problem → Agitate → Relatable → Solution (CTA di atas QR). Bergilir. */
      var KISAH = [
        ['Lapar, tapi tak tahu nak makan apa? 🤍', 'Fikir lama-lama, perut berbunyi, akhirnya makan apa yang ada. Semua pernah begitu. Hari ini pilih terus dari menu kami.'],
        ['Rindu masakan yang rasa macam di rumah? 🤍', 'Sibuk seharian, tak sempat masak, keluarga pun menunggu. Biasalah tu. Biar kami masak, rider tempatan hantar.'],
        ['Nak keluar beli, tapi penat sangat? 🤍', 'Jalan sesak, panas pula, akhirnya tangguh makan. Ramai rasa begitu. Tempah dari rumah saja, rider tempatan hantar.']
      ], ks = KISAH[window.MRKLembut ? KISAH.indexOf(MRKLembut.pick('poster-kisah', KISAH)) : now.getDate() % KISAH.length] || KISAH[0];
      var baris = function (t, w) { var o2 = [], l = ''; t.split(' ').forEach(function (p) { var s2 = l ? l + ' ' + p : p; if (x.measureText(s2).width > w && l) { o2.push(l); l = p; } else l = s2; }); if (l) o2.push(l); return o2; };
      var y = 420; x.fillStyle = T[2]; x.font = '900 46px system-ui,sans-serif'; baris(ks[0], W - 120).forEach(function (l) { x.fillText(l, W / 2, y); y += 56; });
      x.fillStyle = '#fff'; x.font = '500 34px system-ui,sans-serif'; y += 4; baris(ks[1], W - 140).forEach(function (l) { x.fillText(l, W / 2, y); y += 46; });
      /* Kad menu membesar ikut bilangan: tiada ruang kosong */
      var L = o.items, jm = L.length, gap = 30, top = y + 4, bot = H - 500, cols = jm === 1 ? 1 : jm > 4 ? 3 : 2, rows = Math.ceil(jm / cols), cw = (940 - (cols - 1) * gap) / cols, ch = (bot - top - (rows - 1) * gap) / rows;
      var kotak = function (a, b2, w, h, r) { x.beginPath(); if (x.roundRect) x.roundRect(a, b2, w, h, r); else x.rect(a, b2, w, h); };
      return Promise.all(L.map(function (it) { return loadImg(it.img); })).then(function (imgs) {
        L.forEach(function (it, i) {
          var baru = Math.min(cols, jm - Math.floor(i / cols) * cols), w0 = (940 - (baru - 1) * gap) / baru, cx = 70 + (i % cols) * (w0 + gap), cy = top + Math.floor(i / cols) * (ch + gap);
          x.fillStyle = 'rgba(255,255,255,.96)'; kotak(cx, cy, w0, ch, 36); x.fill();
          var ix = cx + 18, iy = cy + 18, iw = w0 - 36, ih = ch - 110, im = imgs[i];
          x.save(); kotak(ix, iy, iw, ih, 26); x.clip(); x.fillStyle = '#FFF1EE'; x.fillRect(ix, iy, iw, ih);
          if (im) {   // latar penuh yang pudar + gambar UTUH (tulisan pada gambar tidak terpotong)
            var s1 = Math.max(iw / im.width, ih / im.height), s2 = Math.min(iw / im.width, ih / im.height);
            x.globalAlpha = .35; x.drawImage(im, ix + (iw - im.width * s1) / 2, iy + (ih - im.height * s1) / 2, im.width * s1, im.height * s1); x.globalAlpha = 1;
            x.drawImage(im, ix + (iw - im.width * s2) / 2, iy + (ih - im.height * s2) / 2, im.width * s2, im.height * s2);
          } else { x.font = Math.min(160, ih * .6) + 'px system-ui'; x.fillStyle = '#000'; x.textBaseline = 'middle'; x.fillText('🍽️', cx + w0 / 2, iy + ih / 2); x.textBaseline = 'alphabetic'; }
          x.restore(); x.fillStyle = '#0F1B3D'; x.font = '800 ' + (cols > 2 ? 28 : it.n.length > 16 && cols > 1 ? 32 : 40) + 'px system-ui,sans-serif'; x.fillText(it.n, cx + w0 / 2, cy + ch - 36, w0 - 40);
        });
        var qy = H - 400; x.fillStyle = '#fff'; x.beginPath(); if (x.roundRect) x.roundRect(W / 2 - 170, qy, 340, 340, 30); else x.rect(W / 2 - 170, qy, 340, 340); x.fill();
        if (g.qrcode && o.url) { try { var q = g.qrcode(0, 'M'); q.addData(String(o.url)); q.make(); var n = q.getModuleCount(), cs = 290 / n; x.fillStyle = '#0F1B3D'; for (var r = 0; r < n; r++) for (var cc = 0; cc < n; cc++) if (q.isDark(r, cc)) x.fillRect(W / 2 - 145 + cc * cs, qy + 25 + r * cs, Math.ceil(cs), Math.ceil(cs)); } catch (e) {} }
        x.fillStyle = '#fff'; x.font = '900 48px system-ui,sans-serif'; x.fillText('👇 Imbas & tempah sekarang di MYRIDERKU', W / 2, qy - 40);
        return { blob: null, dataUrl: c.toDataURL('image/png'), canvas: c };
      });
    },
    open: function (shop, menu, uid) {
      var items = MRKPoster.items(menu);
      if (items.length < 1) return toast('Tambah sekurang-kurangnya 1 menu aktif dahulu.');
      var url = g.MRPromo && uid ? MRPromo.link(uid) : location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + '/';
      var w = sheet('📣 Poster Status Hari Ini', '<div class="mpc-card" style="text-align:center">Menyediakan poster…</div>');
      loadQR().then(function () { return MRKPoster.make({ shop: shop, items: items, url: url }); }).then(function (k) {
        var tx = g.MRKCopy ? g.MRKCopy.make('menu', { nama: shop || 'kedai kami', url: url }).text : '🍽️ Menu hari ini di ' + (shop || 'kedai kami') + '! Tempah terus, dihantar rider tempatan 🛵 ' + url;
        w.querySelector('.mpc-b').innerHTML = '<img src="' + k.dataUrl + '" alt="Poster menu hari ini" style="width:100%;border-radius:14px;display:block">'
          + '<button type="button" class="mpc-go" data-ps="share">📲 Kongsi ke Status WhatsApp / Story</button><a class="mpc-go" style="display:block;text-align:center;text-decoration:none;background:#0F1B3D" download="menu-hari-ini.png" href="' + k.dataUrl + '">⬇️ Muat turun gambar</a>'
          + '<p style="font-size:12.5px;opacity:.75;margin:10px 0 0">Poster dijana dalam telefon anda dengan menu sebenar. Harga dipapar dalam app semasa pelanggan menempah. Warna berubah setiap hari.</p>';
        var mark = function () { if (V() && V().mainan) V().mainan('poster', {}).catch(function () {}); };
        w.querySelector('[data-ps]').onclick = function () {
          k.canvas.toBlob(function (b) {
            var f = b && typeof File === 'function' ? new File([b], 'menu-hari-ini.png', { type: 'image/png' }) : null;
            if (f && navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], text: tx }).then(mark).catch(function () {});
            else if (g.MRPro && MRPro.share) { MRPro.share({ title: 'Menu hari ini', text: tx.replace(' ' + url, ''), url: url }); mark(); }
          }, 'image/png');
        };
        w.querySelector('a[download]').addEventListener('click', mark);
      }).catch(function () { w.querySelector('.mpc-b').innerHTML = '<div class="mpc-card">Poster tidak dapat dijana pada peranti ini.</div>'; });
    }
  };
  g.MRKLencana = MRKLencana; g.MRKNilai = MRKNilai; g.MRKSedia = MRKSedia; g.MRKPoster = MRKPoster;
})(window);
