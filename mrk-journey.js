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

  function lulus(uid, me, semula) {   // semula: dibuka daripada menu Rider
    if (!uid || !me || me.approved !== true) return;
    var key = 'mrk_rw_' + uid; try { if (!semula && localStorage.getItem(key)) return; } catch (_) { return; }
    var baru = me.kycAt && Date.now() - me.kycAt < 30 * 864e5;   // hanya Rider baharu (lulus pengesahan dalam 30 hari)
    if (semula ? !me.kycAt : !baru) return;
    flag().then(function (ok) {
      if (!ok || document.getElementById('rwOv') || !window.MRKKadSedia) return;
      MRKKadSedia().then(function (K) {
        try { localStorage.setItem(key, '1'); } catch (_) {}
        K.tunjuk({ jenis: 'rider', url: location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/, 'myriderku.com') + '/rider.html', fail: 'rider-rasmi-myriderku', keluar: 'Mula bertugas ›',
          tajuk: 'Tahniah. Anda lakukannya sendiri. 🏆', sub: 'Setiap tapisan anda lalui dengan usaha sendiri, dan kejayaan ini milik anda selamanya. Kami bangga anda sebahagian daripada keluarga MYRIDERKU. 🤍',
          kad: { reben: 'Rider Rasmi', nama: me.name || 'Rider', orang: true, foto: me.foto, helm: true, tag: 'Setiap tapisan, dilalui sendiri', tanda: ['Identiti disahkan', 'Akademi lulus', 'Diluluskan'] },
          bangga: ['🏆 *Saya kini RIDER RASMI MYRIDERKU!* Lulus pengesahan identiti, lulus Akademi Rider, dan diluluskan Pasukan MYRIDERKU.', '🏆 *Bukan mudah, tapi saya berjaya: RIDER RASMI MYRIDERKU!* Setiap tapisan saya lalui sendiri.', '🏆 *Nama saya kini di kad ini: RIDER RASMI MYRIDERKU!* Identiti disahkan, Akademi Rider lulus.'] });
      }).catch(function () {});
    });
  }
  window.MRKJourney = { pend: pend, lulus: lulus };
})();
