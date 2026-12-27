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

  /* Ayat kongsi Rider Rasmi: Hook → Problem → Agitate → Relatable → Solution → CTA, bergilir setiap kali. Tiada janji pendapatan. */
  var AYAT = [
    ['Ada motosikal, ada masa lapang, tapi tak tahu nak mula di mana? 🤍', 'Ramai nak cari pendapatan tambahan, tapi tersekat dengan masa kerja yang tetap. Hari berlalu, peluang pun lepas. Saya pun pernah rasa begitu.', 'Hari ini saya dah jadi *Rider Rasmi MYRIDERKU* 🎉 Lulus pengesahan identiti dan Akademi Rider, dan masa bertugas pilih sendiri.', '👉 *Jom sertai saya, daftar percuma:*'],
    ['Pernah rasa nak mula sesuatu, tapi asyik bertangguh? 🤍', 'Kita tunggu masa yang sesuai, tapi masa itu tak kunjung tiba. Saya faham, sebab saya pun begitu.', 'Akhirnya saya mula, dan kini *Rider Rasmi MYRIDERKU* 🎉 Ada Akademi Rider yang ajar dari awal, jadi tak perlu pengalaman.', '👉 *Mula langkah pertama di sini, percuma:*'],
    ['Siapa kawan yang tengah cari kerja ikut masa sendiri? 🤍', 'Anak nak dihantar, keluarga nak dijaga, kerja tetap pula susah nak ikut masa kita. Ramai yang rasa begini.', 'Saya pilih jadi *Rider Rasmi MYRIDERKU* 🎉 Dah lulus pengesahan identiti dan Akademi Rider. Bertugas bila kita sedia.', '👉 *Daftar percuma di sini:*']
  ];
  function ayat(url) { var a = window.MRKLembut ? MRKLembut.pick('rider-rasmi', AYAT) : AYAT[Math.floor(Math.random() * AYAT.length)]; return a.join('\n\n') + '\n' + (window.MRKRef ? MRKRef.t(url) : url); }

  function card(nm, tarikh) {
    return new Promise(function (res) {
      var cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350; var x = cv.getContext('2d'), F = 'Inter,system-ui,sans-serif';
      var g = x.createLinearGradient(0, 0, 1080, 1350); g.addColorStop(0, '#2A0509'); g.addColorStop(.55, '#8E0F1F'); g.addColorStop(1, '#F0532B'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1350);
      x.fillStyle = 'rgba(255,255,255,.06)'; for (var i = 0; i < 14; i++) { x.beginPath(); x.arc(Math.random() * 1080, Math.random() * 1350, 40 + Math.random() * 120, 0, 7); x.fill(); }
      x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '900 64px ' + F; x.fillText('MYRIDERKU', 540, 150);
      x.font = '600 34px ' + F; x.fillStyle = '#FFE8E3'; x.fillText('Pantas • Amanah • Jimat', 540, 205);
      x.font = '200px ' + F; x.fillText('🏆', 540, 470);
      x.fillStyle = '#F5C451'; x.font = '900 86px ' + F; x.fillText('RIDER RASMI', 540, 600);
      x.fillStyle = '#fff'; x.font = '800 60px ' + F; var n = String(nm || 'Rider').split(/\s+/).slice(0, 3).join(' ').replace(/\s+(bin|binti|bt|bte|b|a\/l|a\/p)\.?$/i, '').toUpperCase(); x.fillText(n.length > 26 ? n.slice(0, 26) + '…' : n, 540, 700);
      x.font = '600 40px ' + F; x.fillStyle = '#FFE8E3';
      ['✅ Lulus Pengesahan Identiti', '✅ Lulus Akademi Rider', '✅ Diluluskan Pasukan MYRIDERKU'].forEach(function (t, k) { x.fillText(t, 540, 820 + k * 66); });
      x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(140, 1060, 800, 120); x.fillStyle = '#fff'; x.font = '700 40px ' + F;
      x.fillText(new Date(+tarikh || Date.now()).toLocaleDateString('ms-MY', { day: 'numeric', month: 'long', year: 'numeric' }), 540, 1135);
      x.font = '700 38px ' + F; x.fillStyle = '#F5C451'; x.fillText('👇 Tekan pautan di bawah · daftar percuma', 540, 1260);
      cv.toBlob(function (b) { res(b); }, 'image/png');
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
      var url = location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + '/rider.html', txt = ayat(url);
      var ov = document.createElement('div'); ov.id = 'rwOv'; ov.setAttribute('role', 'dialog');
      ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:radial-gradient(circle at 50% 30%,#8E0F1F,#2A0509 75%);color:#fff;display:flex;align-items:center;justify-content:center;padding:20px;text-align:center';
      ov.innerHTML = '<div style="max-width:440px;width:100%"><div style="font-size:72px">🏆</div><div style="font-size:15px;font-weight:700;color:#F5C451;letter-spacing:1px">TAHNIAH!</div>' +
        '<div style="font-size:26px;font-weight:900;margin:6px 0">Anda kini Rider Rasmi MYRIDERKU</div>' +
        '<div style="font-size:14px;line-height:1.55;color:#FFE8E3">Anda telah lulus pengesahan identiti dan Akademi Rider. Bukan semua orang berjaya sampai ke sini — anda patut berbangga! 🎉</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:18px"><button type="button" data-rw="share" style="grid-column:1/-1;padding:14px;border:0;border-radius:14px;background:#F5C451;color:#2A0509;font-weight:900;font-size:16px">📤 Kongsi kad Rider Rasmi</button>' +
        '<a data-rw="wa" target="_blank" href="https://wa.me/?text=' + encodeURIComponent(txt) + '" style="padding:12px;border-radius:12px;background:#16a34a;color:#fff;font-weight:800;text-decoration:none">WhatsApp</a>' +
        '<a data-rw="fb" target="_blank" href="https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url) + '&quote=' + encodeURIComponent(txt) + '" style="padding:12px;border-radius:12px;background:#1877F2;color:#fff;font-weight:800;text-decoration:none">Facebook</a>' +
        '<button type="button" data-rw="dl" style="padding:12px;border-radius:12px;border:1.5px solid rgba(255,255,255,.5);background:transparent;color:#fff;font-weight:800">💾 Simpan kad</button>' +
        '<button type="button" data-rw="x" style="padding:12px;border-radius:12px;border:1.5px solid rgba(255,255,255,.5);background:transparent;color:#fff;font-weight:800">Mula bertugas ›</button></div>' +
        '<div id="rwMsg" style="font-size:12.5px;margin-top:10px;color:#FFE8E3"></div></div>';
      document.body.appendChild(ov); confetti(ov);
      try { history.pushState({ rwOv: 1 }, ''); } catch (_) {}
      var shut = function () { ov.remove(); window.removeEventListener('popstate', shut); };
      window.addEventListener('popstate', shut);
      var nm = me.name || '';
      ov.addEventListener('click', function (e) {
        var b = e.target.closest('[data-rw]'); if (!b) return; var k = b.getAttribute('data-rw'); txt = ayat(url);
        if (k === 'wa') { b.href = 'https://wa.me/?text=' + encodeURIComponent(txt); return; }
        if (k === 'x') { if (history.state && history.state.rwOv) history.back(); else shut(); return; }
        if (k === 'share' || k === 'dl') {
          card(nm, me.kycAt).then(function (blob) {
            if (!blob) return; var f = new File([blob], 'rider-rasmi-myriderku.png', { type: 'image/png' });
            if (k === 'share' && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], text: txt }).catch(function () {}); return; }
            var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
            document.getElementById('rwMsg').textContent = '✅ Kad disimpan. Muat naik ke Facebook / Instagram / TikTok / Status WhatsApp anda.';
          });
        }
      });
    });
  }
  window.MRKJourney = { pend: pend, lulus: lulus };
})();
