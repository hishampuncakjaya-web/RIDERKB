/* MYRIDERKU — Bunyi Notifikasi (tanpa suara)
   Keputusan Pengasas: suara (rakaman / suara robot) dibuang. Pengguna pilih bunyi sendiri.
   - Semasa app DIBUKA: bunyi pilihan pengguna (disimpan dalam telefon ini sahaja, localStorage + IndexedDB).
       telefon : papar notifikasi sistem → telefon mainkan bunyi notifikasi yang dipilih dalam Tetapan telefon (termasuk nada Zedge)
       loceng / ding / siren : bunyi terbina (Web Audio, tiada fail, tiada kos)
       fail    : fail bunyi pilihan pengguna dari telefon (cth. dimuat turun dari Zedge). Disimpan dalam IndexedDB telefon ini SAHAJA —
                 tidak dimuat naik ke Firebase / pelayan.
       senyap  : getar sahaja
   - Semasa app DITUTUP: notifikasi push → bunyi ditentukan oleh Tetapan telefon (panduan dalam MRKSound.open()).
   API: MRKSound.play({title, body, tag}), MRKSound.test(), MRKSound.open(), MRKSound.get() */
(function () {
  if (window.MRKSound) return;
  var KEY = 'mrkSound', MAX_FILE = 5 * 1024 * 1024, MAX_PLAY = 10000;
  var OPTS = [
    ['loceng', '🔔', 'Loceng MYRIDERKU', 'Ding-dong yang jelas (lalai)'],
    ['telefon', '📱', 'Bunyi notifikasi telefon', 'Ikut nada yang anda pilih dalam Tetapan telefon — termasuk nada dari Zedge'],
    ['fail', '🎵', 'Fail bunyi saya', 'Pilih fail bunyi dari telefon (cth. muat turun dari Zedge)'],
    ['ding', '✨', 'Ding ringkas', 'Satu bunyi pendek'],
    ['siren', '🚨', 'Siren', 'Kuat — sesuai di jalan raya'],
    ['senyap', '📳', 'Getar sahaja', 'Tiada bunyi']
  ];
  function get() { try { var v = JSON.parse(localStorage.getItem(KEY) || '{}'); if (OPTS.some(function (o) { return o[0] === v.k; })) return v; } catch (e) {} return { k: 'loceng' }; }
  function set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }

  /* ---------- Web Audio (bunyi terbina) ---------- */
  var ac = null;
  function ctx() { try { var A = window.AudioContext || window.webkitAudioContext; if (!A) return null; if (!ac) ac = new A(); if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; } }
  ['touchstart', 'pointerdown', 'keydown'].forEach(function (ev) { addEventListener(ev, function () { ctx(); }, { passive: true, capture: true }); });
  function note(c, f, t, dur, vol) {
    [[1, 1], [2, 0.35], [3, 0.12]].forEach(function (h) {
      var o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f * h[0];
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * h[1], t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
    });
  }
  function tone(k) {
    var c = ctx(); if (!c) return false;
    try {
      var t = c.currentTime + 0.02;
      if (k === 'ding') note(c, 1568, t, 0.9, 0.5);
      else if (k === 'siren') {
        var o = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter(); o.type = 'sawtooth'; fl.type = 'lowpass'; fl.frequency.value = 2600;
        for (var i = 0; i < 2; i++) { var s = t + i * 1.2; o.frequency.setValueAtTime(620, s); o.frequency.linearRampToValueAtTime(1350, s + 0.6); o.frequency.linearRampToValueAtTime(620, s + 1.2); }
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.45, t + 0.05); g.gain.setValueAtTime(0.45, t + 2.3); g.gain.linearRampToValueAtTime(0, t + 2.4);
        o.connect(fl); fl.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 2.45);
      } else { [0, 0.9].forEach(function (d) { note(c, 1318.5, t + d, 0.75, 0.5); note(c, 1046.5, t + d + 0.3, 0.9, 0.5); }); }
      return true;
    } catch (e) { return false; }
  }

  /* ---------- Fail bunyi pengguna (IndexedDB telefon ini sahaja) ---------- */
  function idb() { return new Promise(function (res, rej) { if (!window.indexedDB) return rej(new Error('IndexedDB tiada')); var r = indexedDB.open('mrk-sound', 1); r.onupgradeneeded = function () { r.result.createObjectStore('f'); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; }); }
  function fileOp(mode, val) {
    return idb().then(function (db) { return new Promise(function (res, rej) {
      var tx = db.transaction('f', mode), st = tx.objectStore('f'), rq = mode === 'readonly' ? st.get('cur') : (val ? st.put(val, 'cur') : st.delete('cur'));
      tx.oncomplete = function () { res(rq.result); }; tx.onerror = function () { rej(tx.error); };
    }); });
  }
  var au = null, auUrl = null, stopT = null;
  function stopFile() { clearTimeout(stopT); try { if (au) au.pause(); } catch (e) {} }
  function playFile() {
    return (auUrl ? Promise.resolve(auUrl) : fileOp('readonly').then(function (b) { if (!b) throw new Error('tiada fail'); auUrl = URL.createObjectURL(b); return auUrl; }))
      .then(function (u) { if (!au || au.src !== u) au = new Audio(u); stopFile(); au.currentTime = 0; stopT = setTimeout(stopFile, MAX_PLAY); return au.play(); });
  }

  /* ---------- Notifikasi sistem (bunyi telefon) ---------- */
  function sysNote(info) {
    if (!('Notification' in window) || Notification.permission !== 'granted' || !navigator.serviceWorker) return Promise.reject(new Error('tiada kebenaran'));
    var icon = info.icon || 'icon-192.png';
    return navigator.serviceWorker.ready.then(function (reg) {
      return reg.showNotification(info.title || 'MYRIDERKU', { body: info.body || '', tag: 'mrk-' + (info.tag || 'notis'), renotify: true, silent: false, vibrate: [300, 120, 300], icon: icon, badge: icon, data: { url: location.pathname.split('/').pop() + location.search } });
    });
  }

  var last = 0;
  function vib(p) { try { navigator.vibrate && navigator.vibrate(p || [300, 120, 300, 120, 300]); } catch (e) {} }
  function play(info, force) {
    info = info || {}; var now = Date.now(); if (!force && now - last < 1200) return; last = now;
    var k = get().k; vib();
    if (k === 'senyap') return;
    var fb = function () { tone('loceng'); };
    if (k === 'telefon') { if (info.title || force) sysNote(info.title ? info : { title: 'MYRIDERKU', body: 'Ujian bunyi notifikasi', tag: 'ujian' }).catch(fb); else fb(); return; }
    if (k === 'fail') { playFile().catch(fb); return; }
    tone(k);
  }

  /* ---------- Tetapan (lembaran) ---------- */
  var CSS = '#mrkSnd{position:fixed;inset:0;z-index:2147483200;background:rgba(17,24,39,.55);display:flex;align-items:flex-end;justify-content:center;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}' +
    '#mrkSnd .ms{background:#fff;color:#1f2937;width:100%;max-width:520px;max-height:92vh;overflow:auto;border-radius:22px 22px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom));box-shadow:0 -10px 40px rgba(0,0,0,.3)}' +
    '#mrkSnd h2{margin:0 0 2px;font-size:20px;font-weight:900}#mrkSnd h3{margin:16px 0 6px;font-size:13px;letter-spacing:.05em;text-transform:uppercase;color:#6b7280}' +
    '#mrkSnd .mo{display:flex;gap:10px;align-items:center;width:100%;text-align:left;border:2px solid #e5e7eb;background:#fff;border-radius:14px;padding:11px 12px;margin:6px 0;font:inherit;color:inherit;cursor:pointer}' +
    '#mrkSnd .mo.on{border-color:#D3122A;background:#FDECEE}#mrkSnd .mo i{font-style:normal;font-size:22px;width:28px;text-align:center}#mrkSnd .mo b{display:block;font-size:15px}#mrkSnd .mo small{display:block;color:#6b7280;font-size:12.5px;line-height:1.35}' +
    '#mrkSnd .mo .rd{margin-left:auto;width:20px;height:20px;border-radius:50%;border:2px solid #9ca3af;flex:none}#mrkSnd .mo.on .rd{border:6px solid #D3122A}' +
    '#mrkSnd .bt{display:block;width:100%;min-height:48px;border:0;border-radius:14px;font:inherit;font-weight:800;font-size:15.5px;margin-top:8px;cursor:pointer}' +
    '#mrkSnd .bt.p{background:linear-gradient(135deg,#E8333F,#9B0D1B);color:#fff}#mrkSnd .bt.g{background:#f3f4f6;color:#1f2937}' +
    '#mrkSnd .nt{background:#f9fafb;border:1px solid #e5e7eb;border-radius:14px;padding:11px 13px;font-size:13.5px;line-height:1.55}#mrkSnd .nt ol{margin:6px 0 0;padding-left:20px}#mrkSnd .fn{font-size:12.5px;color:#065f46;margin:2px 0 0 38px;word-break:break-all}';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function perm() { return !('Notification' in window) ? 'tiada' : Notification.permission; }
  function open() {
    if (!document.getElementById('mrkSndCss')) { var st = document.createElement('style'); st.id = 'mrkSndCss'; st.textContent = CSS; document.head.appendChild(st); }
    var el = document.getElementById('mrkSnd'); if (!el) { el = document.createElement('div'); el.id = 'mrkSnd'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Bunyi notifikasi'); document.body.appendChild(el); }
    var fi = document.createElement('input'); fi.type = 'file'; fi.accept = 'audio/*'; fi.style.display = 'none';
    function draw(msg) {
      var v = get(), p = perm();
      el.innerHTML = '<div class="ms"><h2>🔔 Bunyi Notifikasi</h2><div style="color:#6b7280;font-size:13.5px">Pilih bunyi yang anda suka. Tetapan ini disimpan dalam telefon ini sahaja.</div>' +
        '<h3>Semasa app dibuka</h3>' +
        OPTS.map(function (o) { return '<button type="button" class="mo' + (v.k === o[0] ? ' on' : '') + '" data-k="' + o[0] + '"><i>' + o[1] + '</i><span><b>' + esc(o[2]) + '</b><small>' + esc(o[3]) + '</small></span><span class="rd"></span></button>' + (o[0] === 'fail' && v.k === 'fail' && v.name ? '<div class="fn">✓ ' + esc(v.name) + ' · <a href="#" data-x="pick">Tukar fail</a></div>' : ''); }).join('') +
        (msg ? '<div class="nt" style="margin-top:8px;border-color:#f5b400;background:#fff8e1">' + msg + '</div>' : '') +
        '<button type="button" class="bt p" data-x="test">▶ Uji bunyi</button>' +
        '<h3>Semasa app ditutup</h3><div class="nt">Bunyi notifikasi ketika app ditutup ditetapkan oleh <b>telefon anda</b>. Anda boleh pilih mana-mana nada, termasuk nada yang dimuat turun dari <b>Zedge</b>.' +
        '<ol><li>Muat turun nada (cth. dari app Zedge) dan tetapkan sebagai bunyi notifikasi.</li><li>Buka <b>Tetapan</b> telefon › <b>Apl</b> › <b>MYRIDERKU</b> (jika app belum dipasang: <b>Chrome</b>) › <b>Notifikasi</b>.</li><li>Tekan kategori notifikasi › <b>Bunyi</b> › pilih nada anda.</li></ol>' +
        '<div style="margin-top:6px;color:#6b7280;font-size:12.5px">iPhone: bunyi notifikasi app web mengikut bunyi lalai iPhone.</div></div>' +
        (p === 'default' ? '<button type="button" class="bt g" data-x="perm">Benarkan notifikasi telefon</button>' : p === 'denied' ? '<div class="nt" style="margin-top:8px">Notifikasi telefon disekat. Benarkan di Tetapan telefon › Apl › MYRIDERKU / Chrome › Notifikasi.</div>' : '') +
        '<button type="button" class="bt g" data-x="close">Tutup</button></div>';
    }
    function pick() { fi.value = ''; fi.click(); }
    fi.onchange = function () {
      var f = fi.files && fi.files[0]; if (!f) return;
      if (!/^audio\//.test(f.type || '') && !/\.(mp3|m4a|aac|ogg|oga|wav|opus|flac)$/i.test(f.name)) return draw('Fail ini bukan fail bunyi.');
      if (f.size > MAX_FILE) return draw('Fail terlalu besar (maks 5 MB). Pilih nada yang lebih pendek.');
      fileOp('readwrite', f).then(function () { if (auUrl) { try { URL.revokeObjectURL(auUrl); } catch (e) {} } auUrl = null; au = null; set({ k: 'fail', name: f.name }); draw(); play({}, true); })
        .catch(function () { draw('Fail tidak dapat disimpan dalam telefon ini.'); });
    };
    el.onclick = function (e) {
      if (e.target === el) return close();
      var b = e.target.closest('[data-k],[data-x]'); if (!b) return; e.preventDefault();
      var k = b.getAttribute('data-k'), x = b.getAttribute('data-x');
      if (k) {
        if (k === 'fail') { var cur = get(); if (cur.k !== 'fail' || !cur.name) return fileOp('readonly').then(function (f) { if (f) { set({ k: 'fail', name: f.name || 'Fail bunyi' }); draw(); play({}, true); } else pick(); }).catch(pick); }
        if (k === 'telefon' && perm() === 'default') { try { Notification.requestPermission().then(function () { draw(); }); } catch (e2) {} }
        var prev = get(); set(k === 'fail' ? prev : { k: k, name: prev.name }); draw(k === 'telefon' && perm() === 'denied' ? 'Notifikasi telefon disekat — app akan guna Loceng MYRIDERKU sehingga anda benarkan notifikasi.' : ''); play({ title: 'MYRIDERKU', body: 'Ujian bunyi notifikasi', tag: 'ujian' }, true); return;
      }
      if (x === 'pick') return pick();
      if (x === 'test') return play({ title: 'MYRIDERKU', body: 'Ujian bunyi notifikasi', tag: 'ujian' }, true);
      if (x === 'perm') { try { Notification.requestPermission().then(function () { draw(); }); } catch (e3) {} return; }
      if (x === 'close') close();
    };
    function close() { stopFile(); el.remove(); }
    draw();
  }
  window.MRKSound = { play: play, stop: stopFile, test: function () { play({ title: 'MYRIDERKU', body: 'Ujian bunyi notifikasi', tag: 'ujian' }, true); }, open: open, get: function () { return get().k; }, OPTS: OPTS };
})();
