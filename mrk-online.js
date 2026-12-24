/* 🟢 KEKAL ONLINE — panduan automatik untuk Rider (suis: panduanOnline, lalai MATI).
   Masalah: app web dibekukan oleh telefon bila skrin dikunci / app di latar belakang → GPS berhenti, status kekal "Online".
   Penyelesaian tanpa kos & tanpa sentuh wang/agihan:
   1) Status jujur: bila sambungan terputus, Firebase sendiri tanda online=false (onDisconnect); disambung semula bila GPS aktif.
   2) Bila rider kembali ke app selepas GPS terhenti / kebenaran lokasi ditolak → kad panduan ringkas langkah demi langkah (ikut jenis telefon).
   3) Selepas 3 kali berlaku dalam seminggu → cadangan "Pasang ke skrin utama" + tetapan bateri.
   Agihan order sedia ada sudah mengecualikan rider dengan GPS lapuk (dispatch FRESH_MS) — modul ini tidak mengubahnya. */
(function () {
  'use strict';
  var on = function () { try { var c = JSON.parse(sessionStorage.getItem('mrk_ff') || 'null'); return !!(c && c.f && c.f.panduanOnline); } catch (e) { return false; } };
  var LS = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  var ua = navigator.userAgent || '', ios = /iphone|ipad|ipod/i.test(ua), sam = /samsung|SM-/i.test(ua), xia = /xiaomi|redmi|poco|MI /i.test(ua), opp = /oppo|realme|CPH|RMX/i.test(ua), viv = /vivo|V\d{4}/i.test(ua), hw = /huawei|honor/i.test(ua);
  var standalone = function () { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; };
  var G = function (n) { try { return eval(n); } catch (e) { return undefined; } };   // baca pemboleh ubah global rider.html (let) tanpa mengubahnya
  var E = function (s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); };

  function bateri() {
    if (ios) return ['iPhone tidak membenarkan GPS berjalan bila Safari ditutup. Biarkan skrin MYRIDERKU terbuka semasa bertugas (pasang pengecas di motor), dan matikan <b>Mod Kuasa Rendah</b> (Tetapan → Bateri).'];
    var app = standalone() ? 'MYRIDERKU' : 'Chrome';
    var t = sam ? 'Tetapan → Aplikasi → ' + app + ' → Bateri → pilih <b>Tanpa had (Unrestricted)</b>'
      : xia ? 'Tetapan → Aplikasi → Urus aplikasi → ' + app + ' → Penjimat bateri → <b>Tiada sekatan</b>; hidupkan juga <b>Autostart</b>'
      : opp ? 'Tetapan → Bateri → ' + app + ' → hidupkan <b>Benarkan aktiviti latar belakang</b>'
      : viv ? 'Tetapan → Bateri → Penggunaan kuasa latar belakang tinggi → hidupkan <b>' + app + '</b>'
      : hw ? 'Tetapan → Bateri → Pelancaran aplikasi → ' + app + ' → <b>Urus secara manual</b> (hidupkan semua)'
      : 'Tetapan → Aplikasi → ' + app + ' → Bateri → <b>Tanpa had / Jangan optimumkan</b>';
    return [t];
  }
  function sheet(kind) {
    if (document.getElementById('mrkOnl')) return;
    var steps = kind === 'denied'
      ? ['Buka <b>Tetapan telefon → Lokasi</b> dan pastikan Lokasi <b>HIDUP</b>.', 'Tetapan → Aplikasi → ' + (standalone() ? 'MYRIDERKU' : 'Chrome') + ' → Kebenaran → Lokasi → <b>Benarkan</b> (pilih <b>Tepat / Precise</b>).', 'Kembali ke MYRIDERKU dan tekan <b>Online</b> semula.']
      : ['Semasa bertugas, <b>biarkan skrin MYRIDERKU terbuka</b> (jangan tekan butang kunci lama-lama).'].concat(bateri(), [standalone() ? 'Hidupkan <b>Lokasi → Ketepatan tinggi</b> di tetapan telefon.' : 'Pasang MYRIDERKU ke <b>skrin utama</b> (menu ⋮ Chrome → <b>Tambah ke skrin utama</b>) — lebih stabil daripada tab pelayar.']);
    var why = kind === 'denied' ? 'Telefon menyekat lokasi untuk MYRIDERKU, jadi anda tidak boleh menerima job.'
      : 'Lokasi anda berhenti dikemas kini semasa app tertutup. Sistem tidak menghantar job kepada rider tanpa lokasi terkini — supaya anda tidak terlepas job, ikut langkah ini sekali sahaja:';
    var w = document.createElement('div'); w.id = 'mrkOnl';
    w.innerHTML = '<style>#mrkOnl{position:fixed;inset:0;z-index:99990;background:rgba(10,14,30,.55);display:flex;align-items:flex-end;justify-content:center}#mrkOnl .bx{background:#fff;color:#14213d;width:100%;max-width:520px;border-radius:20px 20px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));font:14.5px/1.5 system-ui;max-height:86vh;overflow:auto}#mrkOnl h3{margin:0 0 6px;font-size:17px;color:#4A0B13}#mrkOnl ol{padding-left:20px;margin:10px 0}#mrkOnl li{margin:6px 0}#mrkOnl .r{display:flex;gap:8px;margin-top:12px}#mrkOnl button{flex:1;border:0;border-radius:12px;padding:12px;font:800 14px system-ui;cursor:pointer}#mrkOnl .p{background:#D3122A;color:#fff}#mrkOnl .s{background:#f1ece8;color:#4A0B13}#mrkOnl .m{color:#5f6b7f;font-size:12.5px}</style>' +
      '<div class="bx" role="dialog" aria-label="Panduan kekal online"><h3>' + (kind === 'denied' ? '📍 Benarkan lokasi' : '🟢 Supaya anda kekal Online & dapat job') + '</h3><div>' + why + '</div><ol>' + steps.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol>' +
      '<div class="m">Tip: aktifkan Online hanya semasa bertugas dan tekan Offline bila berehat — kadar terima job anda kekal baik.</div>' +
      '<div class="r"><button class="s" id="mrkOnlX">Faham</button><button class="p" id="mrkOnlG">' + (kind === 'denied' ? 'Cuba semula' : 'Sambung Online') + '</button></div></div>';
    document.body.appendChild(w);
    var close = function () { w.remove(); };
    w.onclick = function (e) { if (e.target === w) close(); };
    document.getElementById('mrkOnlX').onclick = close;
    document.getElementById('mrkOnlG').onclick = function () { close(); try { if (typeof restartGps === 'function') restartGps(); } catch (e) {} };
  }
  function count() {   // berapa kali GPS terhenti minggu ini
    var wk = Math.floor(Date.now() / 6048e5), c = (LS('mrk_onl_c') || '').split(':');
    var n = +c[0] === wk ? (+c[1] || 0) + 1 : 1; LS('mrk_onl_c', wk + ':' + n); return n;
  }
  var armed = false;
  function arm() {   // status jujur: onDisconnect → online=false
    var db = G('db'), u = G('user'); if (!db || !u || !on()) return;
    db.ref('.info/connected').on('value', function (s) {
      var uu = G('user'); if (s.val() !== true || !uu) return;
      var r = db.ref('riders/' + uu.uid + '/online'); r.onDisconnect().set(false).catch(function () {});
      if (G('online') === true) r.set(true).catch(function () {});   // disambung semula semasa GPS aktif
    });
    armed = true;
  }
  var lastShow = 0;
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible' || !on()) return;
    if (!armed) arm();
    var u = G('user'); if (!u) return;
    var wasOn = G('online') === true || G('manual') === true, fix = +G('lastFix') || 0, err = String(G('gpsErr') || '');
    if (Date.now() - lastShow < 10 * 60e3) return;
    if (/ditolak/i.test(err)) { lastShow = Date.now(); return sheet('denied'); }
    if (wasOn && fix && Date.now() - fix > 120e3) { lastShow = Date.now(); var n = count(); if (n === 1 || n === 3 || LS('mrk_onl_seen') !== '1') { LS('mrk_onl_seen', '1'); sheet('stale'); } }
  });
  var t0 = setInterval(function () { if (G('user') && on()) { arm(); clearInterval(t0); } var err = String(G('gpsErr') || ''); if (on() && /ditolak/i.test(err) && !lastShow) { lastShow = Date.now(); sheet('denied'); } }, 4000);
  window.MRKOnline = { panduan: sheet };
})();
