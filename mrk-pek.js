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
    if (wd === 5) return { k: 'jumaat', t: '🕌 Jumaat', h: 'Jumaat Ceria', s: 'Kongsi rezeki, sokong peniaga tempatan hari ini.', c: ['#064E3B', '#0F766E'] };
    if (m === 1 && dt <= 20) return { k: 'sekolah', t: '🎒 Musim Sekolah', h: 'Pagi sibuk? Kami bantu', s: 'Sarapan, alat tulis & barang dapur dihantar dari kedai berdekatan.', c: ['#1E3A8A', '#2563EB'] };
    if (m === 12 || (m === 6 && dt >= 1) || m === 3 && dt >= 15 && dt <= 31) return { k: 'cuti', t: '🏖️ Cuti Sekolah', h: 'Musim kenduri & cuti', s: 'Tempah juadah majlis dari kedai tempatan, rider kawasan sendiri hantar.', c: ['#9A3412', '#EA580C'] };
    if (dt >= 25 || dt <= 2) return { k: 'gaji', t: '💰 Hujung Bulan', h: 'Gaji masuk? Belanja keluarga', s: 'Makanan kegemaran dari kedai tempatan, terus ke rumah.', c: ['#7F1D1D', '#D3122A'] };
    return { k: 'biasa', t: '🛵 Hari Biasa', h: 'Kedai kampung, hantar ke rumah', s: 'Sokong peniaga & rider tempatan kita.', c: ['#0F1B3D', '#D3122A'] };
  }

  /* ---------- Mesej mengikut jenis group ---------- */
  /* Setiap mesej: Hook → Problem → Agitate → Relatable → Solution → CTA. */
  var GRP = {
    masjid: { t: '🕌 Masjid / Jemaah', m: [
      'Assalamualaikum warga jemaah 🤲 Majlis ilmu dah dekat, juadah belum ada?\nSemua sibuk, akhirnya ada yang terkejar-kejar, dan ada malam jemaah pulang tanpa juadah. Kita semua pernah lalui.\nMelalui MYRIDERKU, boleh tempah daripada peniaga tempatan dan rider kawasan kita hantar ke masjid.\nSemoga bermanfaat. Boleh lihat di sini:',
      'Assalamualaikum semua. Ada warga emas di kariah kita yang tak larat keluar?\nBarang dapur habis, anak-anak pula jauh. Mereka jarang mengadu, dan kita pun selalu terlepas pandang. Bukan salah sesiapa.\nBoleh bantu tempahkan melalui MYRIDERKU, dan rider tempatan hantar ke rumah mereka.\nSemoga dipermudahkan urusan 🤲 Lihat di sini:',
      'Assalamualaikum. Bila kali terakhir kita singgah kedai kecil di kariah sendiri?\nPeniaga kecil bertahan seorang diri, dan bila kedai tutup barulah kita terasa. Kita semua sibuk, bukan sengaja.\nKini kedai tempatan boleh ditempah dari rumah melalui MYRIDERKU.\nMari sama-sama sokong. Jazakumullahu khairan:'] },
    kampung: { t: '🏡 Anak Kampung', m: [
      'Salam sejahtera anak kampung semua 😊 Mak ayah di kampung dah makan?\nKita jauh, sibuk, kadang-kadang hanya sempat telefon. Masa dengan mereka tak akan berulang. Ramai antara kita rasa begini.\nBoleh tempah makanan atau barang dapur untuk mereka melalui MYRIDERKU, dan rider tempatan hantar ke rumah.\nBelanja mak ayah hari ini:',
      'Salam sejahtera semua. Kedai kampung kita, masih ramai yang singgah?\nSatu demi satu boleh tutup kalau kita asyik terlupa. Bila dah tiada, barulah rindu. Kita semua begitu.\nSekarang boleh tempah dari rumah melalui MYRIDERKU, dan rider kawasan sendiri hantar.\nJom sokong orang kita 💪',
      'Salam sejahtera. Ada anak muda kampung kita yang masih mencari kerja?\nHari berlalu, semangat pun makin hilang, sedangkan mereka bukan tak mahu berusaha. Ramai keluarga lalui perkara ini.\nBoleh daftar jadi rider MYRIDERKU, bertugas di kawasan sendiri dan ikut masa sendiri.\nKongsikan kepada yang memerlukan 🙏'] },
    niaga: { t: '🛒 Jual Beli / Bisnes', m: [
      'Salam sejahtera peniaga semua 👋 Berapa pesanan terlepas sebab tak sempat balas WhatsApp?\nTengah masak, telefon berbunyi, pelanggan dah beli di tempat lain. Penat, dan sedih juga. Ramai peniaga kecil rasa begini.\nDi MYRIDERKU, pelanggan tempah sendiri dalam app dan rider tempatan hantar. Buka kedai percuma.\nDaftar di sini:',
      'Salam sejahtera semua. Masakan dah sedap, tapi kenapa tak ramai tahu?\nOrang mencari di telefon. Kalau kita tiada di situ, kita seperti tak wujud, walaupun dah berusaha sungguh. Anda tak keseorangan.\nMYRIDERKU beri kedai online percuma dan rider kawasan untuk peniaga kecil.\nJangan tunggu lagi, cuba di sini:',
      'Salam sejahtera. Peniaga rumah, kedai runcit, gerai: masih tunggu orang singgah?\nJualan yang terlepas hari ini tak kembali esok. Kita semua pernah lalui hari yang sunyi.\nDi MYRIDERKU, semua boleh ada kedai online sendiri, siap dengan poster QR percuma.\nMula hari ini:'] },
    keluarga: { t: '👨‍👩‍👧 Keluarga', m: [
      'Salam sayang keluarga ❤️ Bila kali terakhir kita makan sama-sama?\nMasing-masing sibuk, yang jauh pula hanya mampu rindu. Masa bersama tak boleh diulang. Semua keluarga rasa begini.\nGuna MYRIDERKU, kita boleh belanja atau hantar juadah ke rumah mak ayah dari kedai tempatan.\nJom buat mereka senyum hari ini:',
      'Salam semua. Siapa yang masih penat beratur beli lauk lepas kerja? 😅\nSampai rumah dah malam, anak-anak pun dah lapar. Masa untuk keluarga habis di jalan. Kita semua pernah lalui.\nSekarang boleh tempah dari kedai tempatan melalui MYRIDERKU, dan rider hantar.\nCuba di sini 😊',
      'Salam sejahtera. Hari jadi atau kenduri dah dekat, siapa nak uruskan makanan?\nSelalunya seorang yang penat, dan dia pun tak sempat bergambar. Kasihan kan, tapi setiap keluarga pun begitu.\nMYRIDERKU boleh hantar dari kedai berdekatan, supaya semua dapat duduk bersama.\nLihat di sini 🤗'] },
    kerja: { t: '💼 Rakan Kerja', m: [
      'Salam sejahtera geng 👋 Hari ini pun skip makan tengah hari lagi?\nKerja tak habis, perut kosong, petang dah tak larat. Badan kita cuma satu. Semua orang kerja pernah begini.\nBoleh tempah melalui MYRIDERKU, dan kedai tempatan hantar ke pejabat.\nJaga diri, pilih makan di sini:',
      'Salam sejahtera semua. Mesyuarat dah nak mula, jamuan belum ada?\nSeorang kena keluar, sesak, balik pun dah sejuk. Selalunya orang yang sama juga. Kita semua faham.\nTempah dari kedai tempatan melalui MYRIDERKU, dan rider hantar.\nSenang, dan peniaga kecil pun terbantu 💪',
      'Salam sejahtera. Rehat cuma sejam, separuh habis beratur?\nBalik ke meja, belum sempat berbual pun. Hari-hari begitu, penat kan. Semua pun rasa.\nPesan Bersama dalam MYRIDERKU: seorang buka, semua tambah pesanan, satu rider hantar.\nJom cuba tengah hari nanti:'] }
  };
  var ADAB = '🙏 Adab berkongsi: minta izin admin group, kongsi paling kerap sekali seminggu dalam group yang sama, dan elakkan spam.';

  var img = function (src) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; }); };
  var qrLib = function () { return g.qrcode ? Promise.resolve() : new Promise(function (ok) { var s = d.createElement('script'); s.src = '/qrcode.js'; s.onload = s.onerror = function () { ok(); }; d.head.appendChild(s); }); };
  var qrDraw = function (x, url, qx, qy, qs, fg) { if (!url || !g.qrcode) return; try { var q = g.qrcode(0, 'M'); q.addData(String(url)); q.make(); var m = q.getModuleCount(), cs = qs / (m + 4); x.fillStyle = '#fff'; x.fillRect(qx, qy, qs, qs); x.fillStyle = fg || '#0F1B3D'; for (var a = 0; a < m; a++) for (var b = 0; b < m; b++) if (q.isDark(a, b)) x.fillRect(qx + (b + 2) * cs, qy + (a + 2) * cs, Math.ceil(cs), Math.ceil(cs)); } catch (e) {} };
  var F = ' system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
  var wrap = function (x, t, w) { var o = [], l = ''; String(t).split(' ').forEach(function (p) { var s = l ? l + ' ' + p : p; if (x.measureText(s).width > w && l) { o.push(l); l = p; } else l = s; }); if (l) o.push(l); return o; };
  var rr = function (x, a, b, w, h, r) { x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); };

  /* Poster group 1080×1350: enjin kad bersama (mrk-kad.js) → Promise<canvas> */
  function poster(ms, url, nama, gk) {
    if (!g.MRKKadSedia) return Promise.reject(new Error('kad'));
    var ps = String(ms.t).split(' '), ik = ps.shift();
    return g.MRKKadSedia().then(function (K) {
      return K.lukis({ tema: { ramadan: 'ungu', raya: 'hijau', jumaat: 'hijau', sekolah: 'biru', biasa: 'merah', gaji: 'merah' }[ms.k] || 'jingga', reben: ps.join(' '), nama: ms.h, tag: nama ? nama : 'Sokong peniaga & rider tempatan', ikon: ik, tanda: ['Kedai tempatan', 'Rider tempatan', 'Jejak langsung'],
        kisah: K.kisah(nama ? 'kedaiini' : gk === 'niaga' ? 'kedai' : 'pelanggan'), url: url || location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/, 'myriderku.com') + '/' });
    });
  }

  /* Bahan cetak: kad meja A6 (1240×1748), pelekat bulat (1200×1200), poster A4 (2480×3508 → 1654×2339 cukup untuk cetak 200dpi) */
  function cetak(jenis, role, url, logo, nama, logoC) {
    var S = { kad: [1240, 1748], pelekat: [1200, 1200], a4: [1654, 2339] }[jenis], W = S[0], H = S[1], c = d.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d'), k = W / 1240;
    var head = role === 'vendor' ? 'Teringin lagi nanti?' : role === 'rider' ? 'Tak sempat keluar?' : 'Bila kali terakhir singgah?';
    var sub = role === 'vendor' ? 'Hujan, sibuk, tak sempat datang. Kita semua pernah lalui. Imbas QR, tempah dari ' + (nama || 'kedai kami') + ', rider tempatan hantar.' : role === 'rider' ? 'Penat, sesak, anak menunggu. Kita semua pernah lalui. Imbas QR, pesan dari kedai tempatan, rider kawasan sendiri hantar.' : 'Kedai kecil boleh hilang bila kita terlupa. Kita semua sibuk. Imbas QR, pesan dari rumah, rider tempatan hantar.';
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
    x.fillStyle = '#0F1B3D'; x.font = '800 ' + (42 * k) + 'px' + F; wrap(x, sub, W - 120 * k).forEach(function (l, j) { x.fillText(l, W / 2, qy + qs + 84 * k + j * 56 * k); });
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
        B.innerHTML = '<div style="font-size:12.5px;color:#55607A;margin-bottom:6px">Musim semasa: <b>' + esc(ms.t) + '</b> — poster & kisah disesuaikan automatik. Tekan 🎲 untuk kisah lain.</div>'
          + '<div>' + Object.keys(GRP).map(function (k) { return '<button type="button" data-g="' + k + '" style="' + (k === st.grp ? ON : CH) + '">' + GRP[k].t + '</button>'; }).join('') + '</div>'
          + '<textarea data-t rows="6" style="width:100%;box-sizing:border-box;margin-top:6px;padding:10px;border:1.5px solid #D5DAE3;border-radius:12px;font:inherit">' + esc(msg) + '</textarea>'
          + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:6px"><button type="button" data-r style="padding:10px;border:1.5px solid #D5DAE3;border-radius:12px;background:#fff;font-weight:700">🎲 Ayat lain</button><button type="button" data-c style="padding:10px;border:1.5px solid #D5DAE3;border-radius:12px;background:#fff;font-weight:700">📋 Salin</button><a data-w target="_blank" rel="noopener" style="padding:10px;border-radius:12px;background:#16A34A;color:#fff;font-weight:800;text-align:center;text-decoration:none">WhatsApp</a></div>'
          + '<p data-m style="font-size:12.5px;color:#16A34A;min-height:16px;margin:6px 0 0"></p><div data-p></div><p style="font-size:12px;color:#7A849A;margin-top:8px">' + ADAB + '</p>';
        var T = B.querySelector('[data-t]'), wa = function () { B.querySelector('[data-w]').href = 'https://wa.me/?text=' + encodeURIComponent(T.value); }; wa(); T.oninput = wa;
        B.querySelector('[data-w]').addEventListener('click', function () { if (g.MRKKesan) g.MRKKesan.shared(); });
        // gambar dikongsi bersama teks semasa dalam kotak
        var sync = function () { var giliran = st.gl = (st.gl || 0) + 1, gk = st.grp; poster(ms, url, role === 'vendor' ? o.nama : '', gk).then(function (cv) { if (giliran === st.gl && st.tab === 'grp') show(cv, 'myriderku-' + gk + '-' + ms.k + '.png', T.value); }, function () {}); }; sync(); T.addEventListener('change', sync);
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
