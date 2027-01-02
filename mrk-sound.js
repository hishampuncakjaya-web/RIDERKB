/* MYRIDERKU — Bunyi Notifikasi (tanpa suara)
   Keputusan Pengasas: suara (rakaman / suara robot) dibuang. Pengguna pilih bunyi sendiri.
   - Semasa app DIBUKA: bunyi pilihan pengguna (disimpan dalam telefon ini sahaja, localStorage + IndexedDB).
       telefon : papar notifikasi sistem → telefon mainkan bunyi notifikasi yang dipilih dalam Tetapan telefon (termasuk nada Zedge)
       loceng / ding / siren : bunyi terbina (Web Audio, tiada fail, tiada kos)
       fail    : fail bunyi pilihan pengguna dari telefon (cth. dimuat turun dari Zedge). Disimpan dalam IndexedDB telefon ini SAHAJA —
                 tidak dimuat naik ke Firebase / pelayan.
       senyap  : getar sahaja
   - Semasa app DITUTUP: notifikasi push → bunyi ditentukan oleh Tetapan telefon (panduan dalam MRKSound.open()).
   - Bunyi BERBEZA ikut jenis notifikasi (pilihan "Bunyi berbeza ikut jenis"): setiap jenis (cth. Pesanan baharu, Pesanan
     dibatalkan, Mesej Admin) boleh guna bunyi/fail sendiri. Jenis yang disenaraikan hanya yang benar-benar dicetuskan oleh app itu.
   API: MRKSound.play({title, body, tag, kind}), MRKSound.test(kind), MRKSound.open(), MRKSound.get(kind) */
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
  /* Jenis notifikasi bagi setiap app — setiap satu disambung kepada peristiwa sebenar (lihat docs/BUNYI_NOTIFIKASI_LAPORAN.md). */
  var CATS = {
    rider: [['order', '🆕', 'Tawaran pesanan baharu'], ['cancel', '❌', 'Pesanan dibatalkan'], ['done', '✅', 'Pesanan selesai'], ['msg', '💬', 'Mesej & hebahan MYRIDERKU']],
    vendor: [['order', '🛎️', 'Pesanan baharu'], ['rider', '🛵', 'Rider datang & ambil barang'], ['cancel', '❌', 'Pesanan dibatalkan'], ['msg', '💬', 'Mesej & hebahan MYRIDERKU']],
    customer: [['accept', '👍', 'Pesanan diterima'], ['pickup', '📦', 'Barang diambil Rider'], ['arrive', '📍', 'Rider tiba'], ['ready', '🍽️', 'Pesanan kedai siap'], ['done', '✅', 'Pesanan selesai'], ['cancel', '❌', 'Pesanan dibatalkan / ditolak'], ['msg', '💬', 'Mesej & hebahan MYRIDERKU']],
    admin: [['order', '🆕', 'Pesanan baharu'], ['late', '⏰', 'Pesanan belum ada Rider'], ['sos', '🆘', 'SOS & laporan Rider'], ['reg', '📝', 'Pendaftaran baharu']]
  };
  function role() { var p = (location.pathname.split('/').pop() || '').toLowerCase(); return /^vendor/.test(p) ? 'vendor' : /^rider/.test(p) ? 'rider' : /^admin/.test(p) ? 'admin' : 'customer'; }
  function cats() { return CATS[role()] || []; }
  var valid = function (k) { return OPTS.some(function (o) { return o[0] === k; }); };
  function state() { var v = {}; try { v = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {} if (!valid(v.k)) { v.k = 'loceng'; delete v.name; } if (!v.per || typeof v.per !== 'object') v.per = {}; v.split = v.split === true; return v; }
  function save(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
  /** Pilihan berkesan bagi satu jenis: {k, name, fk} — fk = kunci fail dalam IndexedDB. */
  function get(kind) { var v = state(), p = kind && v.split && v.per[kind]; if (p && valid(p.k)) return { k: p.k, name: p.name, fk: 'f:' + kind }; return { k: v.k, name: v.name, fk: 'cur' }; }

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
  function fileOp(mode, val, fk) {
    fk = fk || 'cur';
    return idb().then(function (db) { return new Promise(function (res, rej) {
      var tx = db.transaction('f', mode), st = tx.objectStore('f'), rq = mode === 'readonly' ? st.get(fk) : (val ? st.put(val, fk) : st.delete(fk));
      tx.oncomplete = function () { res(rq.result); }; tx.onerror = function () { rej(tx.error); };
    }); });
  }
  var au = null, urls = {}, stopT = null;
  function stopFile() { clearTimeout(stopT); try { if (au) au.pause(); } catch (e) {} }
  function forget(fk) { if (urls[fk]) { try { URL.revokeObjectURL(urls[fk]); } catch (e) {} delete urls[fk]; } au = null; }
  function playFile(fk) {
    return (urls[fk] ? Promise.resolve(urls[fk]) : fileOp('readonly', null, fk).then(function (b) { if (!b) throw new Error('tiada fail'); urls[fk] = URL.createObjectURL(b); return urls[fk]; }))
      .then(function (u) { stopFile(); if (!au || au.src !== u) au = new Audio(u); au.currentTime = 0; stopT = setTimeout(stopFile, MAX_PLAY); return au.play(); });
  }

  /* ---------- Notifikasi sistem (bunyi telefon) ---------- */
  /* Kisah pendek (Problem, Agitate, Relatable) sebelum fakta dan CTA selepasnya, bergilir. Order baharu Rider: alamat di baris pertama, demi keselamatan menunggang. */
  var KISAH = [
    [/^v-baru/, ['Bila sibuk, pesanan mudah terlepas dan pelanggan pula tertunggu. Semua peniaga pernah lalui.', 'Kalau lambat dijawab, pelanggan mungkin mencari kedai lain. Biasa berlaku bila dapur sibuk.'], 'Tekan untuk semak 👉'],
    [/^[vr]-batal/, ['Dah bersedia, tiba-tiba tak jadi. Masa pun terbuang, dan sesiapa pun akan terkilan.', 'Rancangan yang berubah memang mengecewakan. Bukan salah anda.'], 'Tekan untuk lihat 👉'],
    [/^t-.*-selesai$/, ['Rider jarang tahu usahanya dihargai, dan penat pun terasa sia-sia. Kita semua suka dihargai.', 'Bila sibuk, ucapan terima kasih mudah terlupa. Ramai yang begitu.'], 'Tekan untuk beri penilaian 👉'],
    [/^r-(job|baru|order)/, ['Tawaran yang terlepas tak berulang, dan semua Rider pernah alami. Berhenti di tempat selamat dahulu ya.'], 'Tekan untuk lihat 👉', true],
    [/^sokongan$/, ['Masalah yang lama tertangguh memang meletihkan, dan kita semua mahu jawapan.'], 'Tekan untuk baca 👉'],
    [/^hebahan$/, ['Berita penting mudah terlepas bila sibuk, dan akhirnya kita yang terkejut. Semua orang pernah.'], 'Tekan untuk baca 👉']
  ], lalu = {};
  function kisah(info) {
    var b = String(info.body || ''), k = KISAH.filter(function (x) { return x[0].test(String(info.tag || '')); })[0]; if (!k) return b;
    var i = k[0].source; lalu[i] = lalu[i] == null ? Math.floor(Math.random() * k[1].length) : (lalu[i] + 1) % k[1].length;
    return (k[3] ? [b, k[1][lalu[i]], k[2]] : [k[1][lalu[i]], b, k[2]]).filter(Boolean).join('\n');
  }
  function sysNote(info) {
    if (!('Notification' in window) || Notification.permission !== 'granted' || !navigator.serviceWorker) return Promise.reject(new Error('tiada kebenaran'));
    var icon = info.icon || 'icon-192.png';
    return navigator.serviceWorker.ready.then(function (reg) {
      return reg.showNotification(info.title || 'MYRIDERKU', { body: kisah(info), tag: 'mrk-' + (info.tag || 'notis'), renotify: true, silent: false, vibrate: [300, 120, 300], icon: icon, badge: icon, data: { url: location.pathname.split('/').pop() + location.search } });
    });
  }

  var last = {};   // had ulangan 1.2 s bagi SETIAP jenis (bunyi jenis lain tidak ditelan)
  function vib(p) { try { navigator.vibrate && navigator.vibrate(p || [300, 120, 300, 120, 300]); } catch (e) {} }
  function play(info, force) {
    info = info || {}; var now = Date.now(), lk = info.kind || '_'; if (!force && now - (last[lk] || 0) < 1200) return; last[lk] = now;
    var c = get(info.kind), k = c.k; vib();
    if (k === 'senyap') return;
    var fb = function () { tone('loceng'); };
    if (k === 'telefon') { if (info.title || force) sysNote(info.title ? info : { title: 'MYRIDERKU', body: 'Ujian bunyi notifikasi', tag: 'ujian' }).catch(fb); else fb(); return; }
    if (k === 'fail') { playFile(c.fk).catch(fb); return; }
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
    '#mrkSnd .nt{background:#f9fafb;border:1px solid #e5e7eb;border-radius:14px;padding:11px 13px;font-size:13.5px;line-height:1.55}#mrkSnd .nt ol{margin:6px 0 0;padding-left:20px}#mrkSnd .fn{font-size:12.5px;color:#065f46;margin:2px 0 0 38px;word-break:break-all}' +
    '#mrkSnd .sg{display:flex;gap:4px;background:#f3f4f6;border-radius:14px;padding:4px;margin-bottom:6px}#mrkSnd .sg button{flex:1;min-height:42px;border:0;border-radius:11px;background:transparent;font:inherit;font-weight:800;font-size:13.5px;color:#4b5563;cursor:pointer}#mrkSnd .sg button.on{background:#fff;color:#D3122A;box-shadow:0 1px 4px rgba(0,0,0,.12)}' +
    '#mrkSnd .ct{display:flex;gap:8px;align-items:stretch;margin:6px 0}#mrkSnd .cr{flex:1;display:flex;gap:10px;align-items:center;text-align:left;border:2px solid #e5e7eb;background:#fff;border-radius:14px;padding:10px 12px;font:inherit;color:inherit;cursor:pointer;min-width:0}' +
    '#mrkSnd .cr i{font-style:normal;font-size:22px;width:28px;text-align:center}#mrkSnd .cr b{display:block;font-size:15px}#mrkSnd .cr small{display:block;color:#D3122A;font-size:12.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#mrkSnd .cr>span:nth-child(2){min-width:0;flex:1}#mrkSnd .ch{font-size:22px;color:#9ca3af}' +
    '#mrkSnd .pl{width:52px;border:0;border-radius:14px;background:#FDECEE;color:#D3122A;font-size:18px;cursor:pointer}#mrkSnd .bk{border:0;background:none;color:#D3122A;font:inherit;font-weight:800;font-size:15px;padding:4px 0 8px;cursor:pointer}';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function perm() { return !('Notification' in window) ? 'tiada' : Notification.permission; }
  var TEST = { title: 'MYRIDERKU', body: 'Ujian bunyi notifikasi', tag: 'ujian' };
  var optOf = function (k) { return OPTS.filter(function (o) { return o[0] === k; })[0] || OPTS[0]; };
  function open() {
    if (!document.getElementById('mrkSndCss')) { var st = document.createElement('style'); st.id = 'mrkSndCss'; st.textContent = CSS; document.head.appendChild(st); }
    var el = document.getElementById('mrkSnd'); if (!el) { el = document.createElement('div'); el.id = 'mrkSnd'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Bunyi notifikasi'); document.body.appendChild(el); }
    var fi = document.createElement('input'); fi.type = 'file'; fi.accept = 'audio/*'; fi.style.display = 'none';
    var view = null, fileFor = null;   // view: null = utama, atau id jenis yang sedang dipilih bunyinya
    var C = cats();
    var labelOf = function (kind) { var c = C.filter(function (x) { return x[0] === kind; })[0]; return c ? c[1] + ' ' + c[2] : ''; };
    /* Simpan pilihan bagi "semua" (kind=null) atau satu jenis. */
    function choose(kind, k, name) {
      var v = state();
      if (kind) { v.per[kind] = { k: k }; if (name) v.per[kind].name = name; } else { v.k = k; if (name) v.name = name; else if (k !== 'fail') delete v.name; }
      save(v);
    }
    function optList(kind) {
      var c = get(kind);
      return OPTS.map(function (o) {
        return '<button type="button" class="mo' + (c.k === o[0] ? ' on' : '') + '" data-k="' + o[0] + '"><i>' + o[1] + '</i><span><b>' + esc(o[2]) + '</b><small>' + esc(o[3]) + '</small></span><span class="rd"></span></button>'
          + (o[0] === 'fail' && c.k === 'fail' && c.name ? '<div class="fn">✓ ' + esc(c.name) + ' · <a href="#" data-x="pick">Tukar fail</a></div>' : '');
      }).join('');
    }
    function guide(p) {
      return '<h3>Semasa app ditutup</h3><div class="nt">Bunyi notifikasi ketika app ditutup ditetapkan oleh <b>telefon anda</b> (satu bunyi untuk semua notifikasi app — had Android). Anda boleh pilih mana-mana nada, termasuk nada yang dimuat turun dari <b>Zedge</b>.'
        + '<ol><li>Muat turun nada (cth. dari app Zedge) dan tetapkan sebagai bunyi notifikasi.</li><li>Buka <b>Tetapan</b> telefon › <b>Apl</b> › <b>MYRIDERKU</b> (jika app belum dipasang: <b>Chrome</b>) › <b>Notifikasi</b>.</li><li>Tekan kategori notifikasi › <b>Bunyi</b> › pilih nada anda.</li></ol>'
        + '<div style="margin-top:6px;color:#6b7280;font-size:12.5px">iPhone: bunyi notifikasi app web mengikut bunyi lalai iPhone.</div></div>'
        + (p === 'default' ? '<button type="button" class="bt g" data-x="perm">Benarkan notifikasi telefon</button>' : p === 'denied' ? '<div class="nt" style="margin-top:8px">Notifikasi telefon disekat. Benarkan di Tetapan telefon › Apl › MYRIDERKU / Chrome › Notifikasi.</div>' : '');
    }
    function draw(msg) {
      var v = state(), p = perm(), warn = msg ? '<div class="nt" style="margin-top:8px;border-color:#f5b400;background:#fff8e1">' + msg + '</div>' : '';
      if (view) {
        el.innerHTML = '<div class="ms"><button type="button" class="bk" data-x="back">‹ Kembali</button><h2>' + esc(labelOf(view)) + '</h2><div style="color:#6b7280;font-size:13.5px">Pilih bunyi untuk notifikasi jenis ini.</div>'
          + optList(view) + warn + '<button type="button" class="bt p" data-x="test">▶ Uji bunyi</button><button type="button" class="bt g" data-x="back">Selesai</button></div>';
        return;
      }
      var h = '<div class="ms"><h2>🔔 Bunyi Notifikasi</h2><div style="color:#6b7280;font-size:13.5px">Pilih bunyi yang anda suka. Tetapan ini disimpan dalam telefon ini sahaja.</div>'
        + '<h3>Semasa app dibuka</h3>'
        + (C.length ? '<div class="sg"><button type="button" data-x="one" class="' + (v.split ? '' : 'on') + '">Satu bunyi untuk semua</button><button type="button" data-x="split" class="' + (v.split ? 'on' : '') + '">Bunyi ikut jenis</button></div>' : '');
      if (v.split) {
        h += C.map(function (c) { var g = get(c[0]), o = optOf(g.k);
          return '<div class="ct"><button type="button" class="cr" data-c="' + c[0] + '"><i>' + c[1] + '</i><span><b>' + esc(c[2]) + '</b><small>' + o[1] + ' ' + esc(g.k === 'fail' && g.name ? g.name : o[2]) + '</small></span><span class="ch">›</span></button><button type="button" class="pl" data-t="' + c[0] + '" aria-label="Uji bunyi ' + esc(c[2]) + '">▶</button></div>';
        }).join('') + warn;
      } else {
        h += optList(null) + warn + '<button type="button" class="bt p" data-x="test">▶ Uji bunyi</button>';
      }
      el.innerHTML = h + guide(p) + '<button type="button" class="bt g" data-x="close">Tutup</button></div>';
    }
    function pick(kind) { fileFor = kind || null; fi.value = ''; fi.click(); }
    fi.onchange = function () {
      var f = fi.files && fi.files[0], kind = fileFor; if (!f) return;
      if (!/^audio\//.test(f.type || '') && !/\.(mp3|m4a|aac|ogg|oga|wav|opus|flac)$/i.test(f.name)) return draw('Fail ini bukan fail bunyi.');
      if (f.size > MAX_FILE) return draw('Fail terlalu besar (maks 5 MB). Pilih nada yang lebih pendek.');
      var fk = kind ? 'f:' + kind : 'cur';
      fileOp('readwrite', f, fk).then(function () { forget(fk); choose(kind, 'fail', f.name); draw(); play({ kind: kind }, true); })
        .catch(function () { draw('Fail tidak dapat disimpan dalam telefon ini.'); });
    };
    function pickOpt(kind, k) {
      var fk = kind ? 'f:' + kind : 'cur';
      if (k === 'fail') {
        var cur = get(kind); if (cur.k === 'fail' && cur.name) { play({ kind: kind }, true); return; }
        return fileOp('readonly', null, fk).then(function (f) { if (f) { choose(kind, 'fail', f.name || 'Fail bunyi'); draw(); play({ kind: kind }, true); } else pick(kind); }).catch(function () { pick(kind); });
      }
      if (k === 'telefon' && perm() === 'default') { try { Notification.requestPermission().then(function () { draw(); }); } catch (e) {} }
      choose(kind, k); draw(k === 'telefon' && perm() === 'denied' ? 'Notifikasi telefon disekat — app akan guna Loceng MYRIDERKU sehingga anda benarkan notifikasi.' : '');
      play({ title: TEST.title, body: TEST.body, tag: TEST.tag, kind: kind }, true);
    }
    el.onclick = function (e) {
      if (e.target === el) return close();
      var b = e.target.closest('[data-k],[data-x],[data-c],[data-t]'); if (!b) return; e.preventDefault();
      var k = b.getAttribute('data-k'), x = b.getAttribute('data-x'), c = b.getAttribute('data-c'), t = b.getAttribute('data-t');
      if (k) return pickOpt(view, k);
      if (c) { view = c; return draw(); }
      if (t) return play({ title: TEST.title, body: TEST.body, tag: TEST.tag, kind: t }, true);
      if (x === 'one' || x === 'split') { var v = state(); v.split = x === 'split';
        if (v.split) C.forEach(function (cc) { if (!v.per[cc[0]] || !valid(v.per[cc[0]].k)) v.per[cc[0]] = v.k === 'fail' ? { k: 'loceng' } : { k: v.k }; });   // mula dengan pilihan semasa
        save(v); return draw(); }
      if (x === 'back') { view = null; return draw(); }
      if (x === 'pick') return pick(view);
      if (x === 'test') return play({ title: TEST.title, body: TEST.body, tag: TEST.tag, kind: view }, true);
      if (x === 'perm') { try { Notification.requestPermission().then(function () { draw(); }); } catch (e3) {} return; }
      if (x === 'close') close();
    };
    function close() { stopFile(); el.remove(); }
    draw();
  }
  window.MRKSound = { play: play, stop: stopFile, test: function (kind) { play({ title: TEST.title, body: TEST.body, tag: TEST.tag, kind: kind }, true); }, open: open,
    get: function (kind) { return get(kind).k; }, cats: cats, OPTS: OPTS };
})();
