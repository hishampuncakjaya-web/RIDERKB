/* 📲 Pek Kongsi Group + 🖨️ Bahan Cetak QR (Dis 2026) — memudahkan pengguna menyebarkan MYRIDERKU. Kos sifar, dijana dalam telefon.
   - Pek Kongsi: pilih jenis group (Masjid / Kampung / Jual Beli / Keluarga / Rakan Kerja) → mesej sopan + poster ikut MUSIM semasa
     (Ramadan, Syawal, Zulhijjah ikut kalendar Hijrah peranti; Jumaat; hujung bulan; cuti sekolah; awal tahun persekolahan). Ayat bertukar.
   - Bahan Cetak: kad meja A6, pelekat bulat, poster A4 — dengan QR pautan pengguna sendiri. Tiada harga dipaparkan.
   Suis: sebarGembira. API: MRKPek.open(role, {url, nama}) */
(function (g, d) {
  'use strict';
  if (g.MRKPek) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pick = function (a, k) { var i = Math.floor(Math.random() * a.length); try { var l = +localStorage.getItem('mrk_pk_' + k); if (a.length > 1 && i === l) i = (i + 1) % a.length; localStorage.setItem('mrk_pk_' + k, i); } catch (e) {} return a[i]; };

  /* ---------- Musim (kalendar Hijrah peranti + Masihi) ---------- */
  function musim(now) {
    now = now || new Date(); var hm = 0;
    try { hm = +new Intl.DateTimeFormat('en-u-ca-islamic', { month: 'numeric' }).formatToParts(now).filter(function (p) { return p.type === 'month'; })[0].value; } catch (e) {}
    var m = now.getMonth() + 1, dt = now.getDate(), wd = now.getDay();
    if (hm === 9) return { k: 'ramadan', t: '🌙 Ramadan', h: 'Iftar sampai depan pintu', s: 'Lebih masa untuk ibadah — biar juadah berbuka kami hantar.', c: ['#1E1B4B', '#4C1D95'] };
    if (hm === 10) return { k: 'raya', t: '✨ Syawal', h: 'Selamat Hari Raya', s: 'Kuih, juadah & barang raya dari kedai tempatan, terus ke rumah.', c: ['#065F46', '#047857'] };
    if (hm === 12) return { k: 'korban', t: '🐄 Zulhijjah', h: 'Salam Aidiladha', s: 'Sokong peniaga tempatan musim korban & kenduri.', c: ['#78350F', '#B45309'] };
    if (wd === 5) return { k: 'jumaat', t: '🕌 Jumaat', h: 'Jumaat Berkat', s: 'Kongsi rezeki, sokong peniaga tempatan hari ini.', c: ['#064E3B', '#0F766E'] };
    if (m === 1 && dt <= 20) return { k: 'sekolah', t: '🎒 Musim Sekolah', h: 'Pagi sibuk? Kami bantu', s: 'Sarapan, alat tulis & barang dapur dihantar dari kedai berdekatan.', c: ['#1E3A8A', '#2563EB'] };
    if (m === 12 || (m === 6 && dt >= 1) || m === 3 && dt >= 15 && dt <= 31) return { k: 'cuti', t: '🏖️ Cuti Sekolah', h: 'Musim kenduri & cuti', s: 'Tempah juadah majlis dari kedai tempatan, rider kawasan sendiri hantar.', c: ['#9A3412', '#EA580C'] };
    if (dt >= 25 || dt <= 2) return { k: 'gaji', t: '💰 Hujung Bulan', h: 'Gaji masuk? Belanja keluarga', s: 'Makanan kegemaran dari kedai tempatan, terus ke rumah.', c: ['#7F1D1D', '#D3122A'] };
    return { k: 'biasa', t: '🛵 Hari Biasa', h: 'Kedai kampung, hantar ke rumah', s: 'Sokong peniaga & rider tempatan kita.', c: ['#0F1B3D', '#D3122A'] };
  }

  /* ---------- Mesej mengikut jenis group ---------- */
  var GRP = {
    masjid: { t: '🕌 Masjid / Jemaah', m: [
      'Assalamualaikum warga jemaah 🤲 Sekadar perkongsian: peniaga dan rider tempatan kita kini boleh dihubungi melalui MYRIDERKU — boleh tempah juadah untuk majlis ilmu, iftar atau gotong-royong, rider kawasan kita sendiri hantar ke masjid. Semoga bermanfaat.',
      'Assalamualaikum semua. Bagi yang ada ibu bapa warga emas tak larat keluar, MYRIDERKU boleh bantu belikan barang dapur & hantar ke rumah — rider orang kampung kita sendiri. Semoga dipermudahkan urusan 🤲',
      'Assalamualaikum. Mari sama-sama sokong rezeki peniaga kecil kariah kita. Kedai-kedai tempatan kini dalam MYRIDERKU — tempah dari rumah, rider tempatan hantar. Jazakallahu khairan.'] },
    kampung: { t: '🏡 Anak Kampung', m: [
      'Salam semua anak kampung 😊 Yang duduk jauh dan nak belanja mak ayah di kampung — boleh tempah makanan atau barang dapur melalui MYRIDERKU, rider anak tempatan kita hantar terus ke rumah.',
      'Salam semua! Kedai-kedai kampung kita dah ada dalam MYRIDERKU. Tempah dari rumah, rider kawasan sendiri hantar. Jom sokong ekonomi kampung kita 💪',
      'Salam. Anak muda kampung yang nak pendapatan sampingan, boleh daftar jadi rider MYRIDERKU. Kerja dalam kawasan sendiri, masa fleksibel. Kongsikan pada yang memerlukan 🙏'] },
    niaga: { t: '🛒 Jual Beli / Bisnes', m: [
      'Salam peniaga semua 👋 Yang penat ambil order satu-satu dalam WhatsApp — boleh buka kedai PERCUMA dalam MYRIDERKU. Pelanggan tempah sendiri, rider tempatan hantar. Daftar melalui pautan ini:',
      'Salam semua. Nak jualan sampai lebih jauh tanpa perlu hantar sendiri? MYRIDERKU sediakan rider kawasan & kedai online percuma untuk peniaga kecil. Jom cuba:',
      'Salam. Peniaga rumah, kedai runcit, gerai — semua boleh ada kedai online sendiri dalam MYRIDERKU, lengkap dengan poster QR & video promosi percuma 🎬'] },
    keluarga: { t: '👨‍👩‍👧 Keluarga', m: [
      'Assalamualaikum family ❤️ Kalau nak tempah makanan untuk majlis keluarga atau hantar sesuatu untuk mak ayah, boleh guna MYRIDERKU — kedai & rider tempatan.',
      'Salam semua. Saya guna MYRIDERKU untuk tempah dari kedai tempatan — senang, rider kawasan sendiri hantar. Cuba lah 😊',
      'Assalamualaikum. Hari jadi, kenduri, atau sekadar nak belanja — MYRIDERKU boleh hantar dari kedai berdekatan. Kongsi sikit untuk family 🤗'] },
    kerja: { t: '💼 Rakan Kerja', m: [
      'Salam geng 👋 Tak sempat keluar makan tengah hari? Boleh tempah melalui MYRIDERKU, kedai tempatan hantar terus ke pejabat.',
      'Salam semua. Untuk mesyuarat atau jamuan pejabat, boleh tempah dari kedai tempatan melalui MYRIDERKU. Senang dan sokong peniaga kecil 💪',
      'Salam. Pesan Bersama dalam MYRIDERKU — seorang buka, semua tambah pesanan masing-masing, satu rider hantar. Jom cuba waktu lunch nanti!'] },
  };
  var ADAB = '🙏 Adab berkongsi: minta izin admin group, kongsi paling kerap sekali seminggu dalam group yang sama, dan elakkan spam.';

  var img = function (src) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; }); };
  var qrLib = function () { return g.qrcode ? Promise.resolve() : new Promise(function (ok) { var s = d.createElement('script'); s.src = '/qrcode.js'; s.onload = s.onerror = function () { ok(); }; d.head.appendChild(s); }); };
  var qrDraw = function (x, url, qx, qy, qs, fg) { if (!url || !g.qrcode) return; try { var q = g.qrcode(0, 'M'); q.addData(String(url)); q.make(); var m = q.getModuleCount(), cs = qs / (m + 4); x.fillStyle = '#fff'; x.fillRect(qx, qy, qs, qs); x.fillStyle = fg || '#0F1B3D'; for (var a = 0; a < m; a++) for (var b = 0; b < m; b++) if (q.isDark(a, b)) x.fillRect(qx + (b + 2) * cs, qy + (a + 2) * cs, Math.ceil(cs), Math.ceil(cs)); } catch (e) {} };
  var F = ' system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
  var wrap = function (x, t, w) { var o = [], l = ''; String(t).split(' ').forEach(function (p) { var s = l ? l + ' ' + p : p; if (x.measureText(s).width > w && l) { o.push(l); l = p; } else l = s; }); if (l) o.push(l); return o; };
  var rr = function (x, a, b, w, h, r) { x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); };

  /* Poster group 1080×1350 */
  function poster(ms, url, logo, nama, logoC) {
    var W = 1080, H = 1350, c = d.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d');
    var gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, ms.c[0]); gr.addColorStop(1, ms.c[1]); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    x.globalAlpha = .07; x.fillStyle = '#fff'; for (var i = 0; i < 14; i++) { x.beginPath(); x.arc((i * 233) % W, (i * 311) % H, 50 + (i % 5) * 35, 0, 7); x.fill(); } x.globalAlpha = 1;
    var LG = logoC || logo; if (LG) { var lw = 440, lh = lw * LG.height / LG.width; if (logoC) { rr(x, (W - lw) / 2 - 36, 60, lw + 72, lh + 40, (lh + 40) / 2); x.fillStyle = '#fff'; x.fill(); } x.drawImage(LG, (W - lw) / 2, 80, lw, lh); }
    x.textAlign = 'center'; x.fillStyle = '#FFD166'; x.font = '800 40px' + F; x.fillText(ms.t, W / 2, 250);
    x.fillStyle = '#fff'; x.font = '900 86px' + F; var ls = wrap(x, ms.h, W - 140); ls.forEach(function (l, j) { x.fillText(l, W / 2, 360 + j * 96); });
    var y = 360 + ls.length * 96 + 10; x.font = '600 40px' + F; x.fillStyle = '#FFE8DD'; wrap(x, nama ? nama + ' — ' + ms.s : ms.s, W - 160).forEach(function (l, j) { x.fillText(l, W / 2, y + j * 52); });
    rr(x, W / 2 - 190, 840, 380, 380, 30); x.fillStyle = '#fff'; x.fill(); qrDraw(x, url, W / 2 - 170, 860, 340);
    x.fillStyle = '#fff'; x.font = '800 40px' + F; x.fillText('Imbas QR · Tempah dari rumah', W / 2, 1280);
    return c;
  }

  /* Bahan cetak: kad meja A6 (1240×1748), pelekat bulat (1200×1200), poster A4 (2480×3508 → 1654×2339 cukup untuk cetak 200dpi) */
  function cetak(jenis, role, url, logo, nama, logoC) {
    var S = { kad: [1240, 1748], pelekat: [1200, 1200], a4: [1654, 2339] }[jenis], W = S[0], H = S[1], c = d.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d'), k = W / 1240;
    var head = role === 'vendor' ? 'Tempah dari rumah!' : role === 'rider' ? 'Rider tempatan anda' : 'Kedai kampung, hantar ke rumah';
    var sub = role === 'vendor' ? 'Imbas QR untuk tempah dari ' + (nama || 'kedai kami') + ' melalui MYRIDERKU' : role === 'rider' ? 'Imbas QR — tempah makanan & barang, rider kawasan sendiri hantar' : 'Imbas QR — sokong peniaga & rider tempatan dengan MYRIDERKU';
    x.textAlign = 'center';
    if (jenis === 'pelekat') {
      x.fillStyle = '#D3122A'; x.beginPath(); x.arc(W / 2, H / 2, W / 2 - 4, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(W / 2, H / 2, W / 2 - 40, 0, 7); x.fill();
      if (logoC) { var l1 = 560; x.drawImage(logoC, (W - l1) / 2, 150, l1, l1 * logoC.height / logoC.width); }
      x.fillStyle = '#0F1B3D'; x.font = '900 64px' + F; x.fillText(head, W / 2, 340); qrDraw(x, url, W / 2 - 260, 380, 520);
      x.fillStyle = '#D3122A'; x.font = '800 46px' + F; x.fillText('Imbas & tempah', W / 2, 980); return c;
    }
    var gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#D3122A'); gr.addColorStop(.32, '#B00E22'); gr.addColorStop(.3201, '#fff'); gr.addColorStop(1, '#fff'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    var LG = logoC || logo; if (LG) { var lw = 560 * k, lh = lw * LG.height / LG.width; if (logoC) { rr(x, (W - lw) / 2 - 40 * k, 70 * k, lw + 80 * k, lh + 44 * k, (lh + 44 * k) / 2); x.fillStyle = '#fff'; x.fill(); } x.drawImage(LG, (W - lw) / 2, 92 * k, lw, lh); }
    x.fillStyle = '#fff'; x.font = '900 ' + (96 * k) + 'px' + F; wrap(x, head, W - 120 * k).forEach(function (l, j) { x.fillText(l, W / 2, 360 * k + j * 104 * k); });
    var qs = 760 * k, qy = H * .36; qrDraw(x, url, (W - qs) / 2, qy, qs); x.strokeStyle = '#0F1B3D'; x.lineWidth = 6 * k; rr(x, (W - qs) / 2 - 10 * k, qy - 10 * k, qs + 20 * k, qs + 20 * k, 24 * k); x.stroke();
    x.fillStyle = '#0F1B3D'; x.font = '800 ' + (50 * k) + 'px' + F; wrap(x, sub, W - 160 * k).forEach(function (l, j) { x.fillText(l, W / 2, qy + qs + 110 * k + j * 64 * k); });
    x.fillStyle = '#D3122A'; x.font = '700 ' + (40 * k) + 'px' + F; x.fillText(String(url || '').replace(/^https?:\/\//, '').slice(0, 48), W / 2, H - 70 * k);
    return c;
  }

  function sheet(html) {
    var ov = d.createElement('div'); ov.style.cssText = 'position:fixed;inset:0;z-index:2147483100;background:rgba(10,15,30,.6);display:flex;align-items:flex-end;justify-content:center';
    ov.innerHTML = '<div style="background:#fff;color:#0F1B3D;width:100%;max-width:520px;max-height:92vh;overflow:auto;border-radius:22px 22px 0 0;padding:18px 16px 28px;font:14.5px/1.45 system-ui,sans-serif">' + html + '</div>';
    d.body.appendChild(ov); ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('[data-x]')) ov.remove(); }); return ov;
  }
  var CH = 'border:1.5px solid #D5DAE3;background:#fff;border-radius:99px;padding:8px 12px;font-weight:700;font-size:13px;margin:0 6px 6px 0;color:#0F1B3D';
  var ON = 'border:1.5px solid #D3122A;background:#FFF1F2;border-radius:99px;padding:8px 12px;font-weight:800;font-size:13px;margin:0 6px 6px 0;color:#D3122A';

  function open(role, o) {
    o = o || {}; var V = g.MYRIDERKU_V81;
    var urlP = o.url ? Promise.resolve(o.url) : V && V.pembimbingDashboard ? V.pembimbingDashboard().then(function (r) { return r && r.data && r.data.url || null; }).catch(function () { return null; }) : Promise.resolve(null);
    var ms = musim(), st = { tab: 'grp', grp: role === 'vendor' ? 'niaga' : 'kampung', cj: 'kad' };
    var ov = sheet('<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:18px">📲 Pek Kongsi</b><button type="button" data-x style="border:0;background:#F1F3F7;width:36px;height:36px;border-radius:12px">✕</button></div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:10px 0"><button type="button" data-tab="grp">💬 Kongsi ke Group</button><button type="button" data-tab="cetak">🖨️ Bahan Cetak QR</button></div><div data-b>Memuatkan…</div>');
    var B = ov.querySelector('[data-b]'), url = null, logo = null, logoC = null, blobU = null;
    var tabs = function () { [].forEach.call(ov.querySelectorAll('[data-tab]'), function (b) { b.style.cssText = 'padding:10px;border-radius:12px;font-weight:800;' + (b.dataset.tab === st.tab ? 'border:0;background:#0F1B3D;color:#fff' : 'border:1.5px solid #D5DAE3;background:#fff;color:#0F1B3D'); }); };
    var show = function (cv, name, txt) {
      cv.toBlob(function (bl) { if (!bl) return; if (blobU) URL.revokeObjectURL(blobU); blobU = URL.createObjectURL(bl); var f = null; try { f = new File([bl], name, { type: 'image/png' }); } catch (e) {}
        var can = !!(f && navigator.canShare && navigator.canShare({ files: [f] })), P = B.querySelector('[data-p]'); if (!P) return;
        P.innerHTML = '<img src="' + blobU + '" alt="Pratonton" style="width:100%;border-radius:14px;border:1px solid #E3E7EF;margin-top:8px">'
          + '<div style="display:grid;grid-template-columns:' + (can ? '1fr 1fr' : '1fr') + ';gap:8px;margin-top:8px">' + (can ? '<button type="button" data-s style="padding:12px;border:0;border-radius:12px;background:#D3122A;color:#fff;font-weight:800">↗ Kongsi gambar</button>' : '') + '<a href="' + blobU + '" download="' + name + '" data-dl style="padding:12px;border-radius:12px;border:1.5px solid #0F1B3D;color:#0F1B3D;font-weight:800;text-align:center;text-decoration:none">⬇ Simpan / Cetak</a></div>';
        var cp = function () { if (txt) try { navigator.clipboard.writeText(txt).catch(function () {}); } catch (e) {} if (g.MRKKesan) g.MRKKesan.shared(); var m = B.querySelector('[data-m]'); if (m && txt) m.textContent = '✔ Mesej disalin — tampal dalam group bersama gambar.'; };
        P.querySelector('[data-dl]').addEventListener('click', cp); if (can) P.querySelector('[data-s]').onclick = function () { cp(); navigator.share(txt ? { files: [f], text: txt } : { files: [f] }).catch(function () {}); };
      }, 'image/png');
    };
    var draw = function () {
      tabs();
      if (st.tab === 'grp') {
        var G = GRP[st.grp], msg = pick(G.m, st.grp) + (url ? '\n👉 ' + url : '') + '\n\n#MYRIDERKU #SokongPeniagaTempatan';
        B.innerHTML = '<div style="font-size:12.5px;color:#55607A;margin-bottom:6px">Musim semasa: <b>' + esc(ms.t) + '</b> — poster disesuaikan automatik.</div>'
          + '<div>' + Object.keys(GRP).map(function (k) { return '<button type="button" data-g="' + k + '" style="' + (k === st.grp ? ON : CH) + '">' + GRP[k].t + '</button>'; }).join('') + '</div>'
          + '<textarea data-t rows="6" style="width:100%;box-sizing:border-box;margin-top:6px;padding:10px;border:1.5px solid #D5DAE3;border-radius:12px;font:inherit">' + esc(msg) + '</textarea>'
          + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:6px"><button type="button" data-r style="padding:10px;border:1.5px solid #D5DAE3;border-radius:12px;background:#fff;font-weight:700">🎲 Ayat lain</button><button type="button" data-c style="padding:10px;border:1.5px solid #D5DAE3;border-radius:12px;background:#fff;font-weight:700">📋 Salin</button><a data-w target="_blank" rel="noopener" style="padding:10px;border-radius:12px;background:#16A34A;color:#fff;font-weight:800;text-align:center;text-decoration:none">WhatsApp</a></div>'
          + '<p data-m style="font-size:12.5px;color:#16A34A;min-height:16px;margin:6px 0 0"></p><div data-p></div><p style="font-size:12px;color:#7A849A;margin-top:8px">' + ADAB + '</p>';
        var T = B.querySelector('[data-t]'), wa = function () { B.querySelector('[data-w]').href = 'https://wa.me/?text=' + encodeURIComponent(T.value); }; wa(); T.oninput = wa;
        B.querySelector('[data-w]').addEventListener('click', function () { if (g.MRKKesan) g.MRKKesan.shared(); });
        // gambar dikongsi bersama teks semasa dalam kotak
        var sync = function () { show(poster(ms, url, logo, role === 'vendor' ? o.nama : '', logoC), 'myriderku-' + st.grp + '-' + ms.k + '.png', T.value); }; sync(); T.addEventListener('change', sync);
        B.querySelector('[data-c]').onclick = function () { try { navigator.clipboard.writeText(T.value).catch(function () {}); } catch (e) {} if (g.MRKKesan) g.MRKKesan.shared(); B.querySelector('[data-m]').textContent = '✔ Mesej disalin.'; };
      } else {
        var J = { kad: '🪧 Kad meja (A6)', pelekat: '⭕ Pelekat bulat', a4: '📄 Poster A4' };
        B.innerHTML = '<div style="font-size:12.5px;color:#55607A;margin-bottom:6px">' + (role === 'vendor' ? 'Letak di kaunter/meja kedai — pelanggan walk-in boleh tempah dari rumah lain kali.' : role === 'rider' ? 'Tampal pada beg/jaket penghantaran atau papan kenyataan kampung.' : 'Tampal di papan kenyataan masjid, kedai atau surau (dengan izin).') + '</div>'
          + '<div>' + Object.keys(J).map(function (k) { return '<button type="button" data-cj="' + k + '" style="' + (k === st.cj ? ON : CH) + '">' + J[k] + '</button>'; }).join('') + '</div><div data-p></div><p style="font-size:12px;color:#7A849A;margin-top:8px">Simpan gambar → cetak di kedai fotostat atau pencetak rumah. QR membawa kepada pautan anda sendiri.</p>';
        show(cetak(st.cj, role, url, logo, o.nama, logoC), 'myriderku-cetak-' + st.cj + '.png', null);
      }
    };
    ov.addEventListener('click', function (e) { var t = e.target.closest('[data-tab],[data-g],[data-cj],[data-r]'); if (!t) return;
      if (t.dataset.tab) st.tab = t.dataset.tab; if (t.dataset.g) st.grp = t.dataset.g; if (t.dataset.cj) st.cj = t.dataset.cj; draw(); });
    Promise.all([urlP, img('/myriderku-logo-w.png'), qrLib(), img('/myriderku-logo.png')]).then(function (r) { url = r[0]; logo = r[1]; logoC = r[3]; draw(); });
  }
  g.MRKPek = { open: open, musim: musim, GRP: GRP };
})(window, document);
