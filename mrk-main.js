/* 🎮 Main & Menang — Check-in Harian, 3 game ringan 30 s (tema MYRIDERKU sendiri), Liga Mingguan, Geng & Cabar Kawan.
   Skor disahkan pelayan (callable `mainan`). Ganjaran lencana/gelaran sahaja. */
(function () {
  'use strict';
  var d = document, app = d.getElementById('app'), Q = new URLSearchParams(location.search);
  var V = function () { return window.MYRIDERKU_V81; };
  var AU = function () { return (window.RKB && RKB.auth) || firebase.auth(); };   // ikut log masuk app yang membuka halaman (?as=rider|vendor)
  var call = function (op, data) { return V().mainan(op, data || {}).then(function (r) { return r.data || {}; }); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var msg = function (e) { return (e && (e.message || (e.details && e.details.message))) || 'Ralat. Cuba lagi.'; };
  var toast = function (t) { if (window.MRPro && MRPro.toast) return MRPro.toast(t); alert(t); };
  var fmt = function (n) { return (+n || 0).toLocaleString('ms-MY'); };
  var buzz = function (p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
  var conf = function () { if (window.MRKAppHidup) MRKAppHidup.confetti(); };
  var S = { st: null, liga: 'individu', cabar: null, member: false };
  var ymd = function (t) { return new Date(t + 8 * 3600e3).toISOString().slice(0, 10); };
  var base = function () { return location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + location.pathname.replace(/[^/]*$/, ''); };

  /* ---------- Paparan utama ---------- */
  function draw() {
    var st = S.st, h = '';
    if (S.cabar) h += '<div class="ban">⚔️ <b>' + esc(S.cabar.oleh) + ' mencabar anda!</b><div style="margin:6px 0 10px;opacity:.9">Skor ' + fmt(S.cabar.skor) + ' dalam ' + esc(S.cabar.gameN) + '. ' + (S.cabar.main ? S.cabar.main + ' orang sudah cuba, ' + S.cabar.kalah + ' menang.' : 'Jadi yang pertama!') + '</div>'
      + '<button class="btn" data-play="' + esc(S.cabar.game) + '" data-cab="' + esc(S.cabar.kod) + '">Terima cabaran 💪</button></div>';
    if (!S.member) {
      if (S.cabar) h += '<p class="mut" style="text-align:center;margin:-4px 0 12px">Tak perlu daftar untuk cuba 👆 Main 30 saat terus.</p>';
      h += '<div class="c"><h2>🔐 Daftar untuk bermain</h2><p class="mut">Check-in, skor & liga disimpan dalam akaun anda. Daftar percuma dengan E-mel atau Google.</p><button class="btn" data-login="1">Daftar / Log masuk</button></div>';
      h += '<div class="c" id="ligaC"></div>'; app.innerHTML = h; liga(); return;
    }
    var c = st.checkin, now = Date.now(), set = {}; c.hari.forEach(function (k) { set[k] = 1; });
    var cal = ''; for (var i = 27; i >= 0; i--) { var k = ymd(now - i * 864e5); cal += '<i class="' + (set[k] ? 'on' : '') + (i === 0 ? ' td' : '') + '">' + (set[k] ? '🔥' : +k.slice(8)) + '</i>'; }
    h += '<div class="c"><h2>📅 Check-in Harian</h2><div class="streak"><span class="fire">' + (c.streak ? '🔥' : '🌱') + '</span><div><b>' + c.streak + '</b> hari berturut-turut<div class="mut">Terbaik ' + c.terbaik + ' · Jumlah ' + c.jumlah + ' hari</div></div></div>'
      + '<div class="cal">' + cal + '</div>'
      + '<button class="btn" data-ci="1"' + (c.hariIni ? ' disabled>✅ Sudah check-in hari ini — datang esok!' : '>Check-in sekarang 🔥') + '</button>'
      + (c.seterusnya ? '<p class="mut" style="margin:8px 0 0">Lencana seterusnya: 🔥' + c.seterusnya + ' (lagi ' + (c.seterusnya - c.streak) + ' hari)</p>' : '')
      + '<div class="bd">' + [3, 7, 14, 30, 60, 100].map(function (x) { return '<span class="' + (c.lencana.indexOf(x) >= 0 ? '' : 'off') + '">🔥' + x + '</span>'; }).join('') + '</div></div>';
    h += '<div class="c" id="misiC" hidden></div>';
    h += '<div class="c"><h2>🎮 Game 30 saat</h2><p class="mut" style="margin-top:-4px">Baki hari ini: <b>' + st.bakiMain + '/' + st.had + '</b> · Minggu ini: <b>' + fmt(st.mingguIni) + '</b> mata</p><div class="gm">'
      + st.games.map(function (g) { var em = g.n.split(' ')[0]; return '<button data-play="' + g.k + '"' + (st.bakiMain ? '' : ' disabled') + '><em>' + em + '</em>' + esc(g.n.slice(em.length + 1)) + '<small>Terbaik ' + fmt(g.best) + '</small></button>'; }).join('') + '</div>'
      + '<div class="row" style="margin-top:10px">' + st.games.filter(function (g) { return g.best; }).slice(0, 3).map(function (g) { return '<button class="btn g sm" data-cb="' + g.k + '">⚔️ Cabar: ' + esc(g.n.split(' ')[0]) + ' ' + fmt(g.best) + '</button>'; }).join('') + '</div>' + (st.gc ? '<p class="mut" style="margin:8px 0 0">🤝 Lencana Geng Cabar: <b>' + st.gc + '</b> kawan baharu bermain melalui cabaran anda</p>' : '<p class="mut" style="margin:8px 0 0">🤝 Kawan yang daftar melalui cabaran anda = lencana Geng Cabar untuk kalian berdua.</p>') + '</div>';
    h += '<div class="c" id="gengC">' + gengHtml() + '</div><div class="c" id="ligaC"></div>'
      + '<p class="mut" style="text-align:center;margin-top:14px">Ganjaran lencana & kedudukan sahaja — tiada wang atau pertaruhan. Skor disemak oleh sistem; had ' + st.had + ' permainan sehari.</p>';
    app.innerHTML = h; liga(); misi();
  }
  function misi() {
    var box = d.getElementById('misiC'); if (!box) return;
    call('misi').then(function (r) {
      if (!r.misiOn) return; box.hidden = false;
      var n = r.misi.filter(function (m) { return m.dituntut; }).length;
      box.innerHTML = '<h2>🎯 Misi Harian <small class="mut">' + n + '/3</small></h2><p class="mut" style="margin-top:-4px">Setiap misi +' + r.mata + ' mata Liga Mingguan · ' + r.jumlah + ' misi selesai setakat ini</p>'
        + r.misi.map(function (m) { return '<div style="display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line)"><span style="flex:1">' + esc(m.n) + '</span>' + (m.dituntut ? '<b style="color:#16834a">✅ +' + r.mata + '</b>' : m.siap ? '<button class="btn sm" data-tt="' + m.k + '">Tuntut +' + r.mata + '</button>' : '<span class="mut">Belum</span>') + '</div>'; }).join('');
    }).catch(function () {});
  }
  function gengHtml() {
    var g = S.st.geng;
    if (g) return '<h2>👥 Geng: ' + esc(g.nama) + '</h2><p class="mut">' + g.ahli + '/20 ahli · Kod: <b style="letter-spacing:2px">' + esc(g.kod) + '</b></p><div class="row"><button class="btn sm" data-gs="1">📣 Ajak kawan masuk</button><button class="btn g sm" data-gk="1">Keluar geng</button></div>';
    return '<h2>👥 Geng (kumpulan)</h2><p class="mut">Main bersama kawan, keluarga atau rakan sekerja. Mata semua ahli dikira untuk Liga Geng.</p>'
      + '<input class="inp" id="gNm" maxlength="24" placeholder="Nama geng baharu (cth. Geng Taman Melati)"><button class="btn sm" data-gb="1">Buat geng</button>'
      + '<div class="row" style="margin-top:10px"><input class="inp" id="gKd" maxlength="6" placeholder="Kod geng" style="text-transform:uppercase"><button class="btn g sm" data-gm="1" style="flex:0 0 auto">Masuk</button></div>';
  }
  function liga() {
    var box = d.getElementById('ligaC'); if (!box) return;
    var T = [['individu', '🙋 Individu'], ['geng', '👥 Geng'], ['kawasan', '📍 Kawasan'], ['peranan', '🎭 Peranan']];
    box.innerHTML = '<h2>🏆 Liga Mingguan</h2><div class="tabs">' + T.map(function (t) { return '<button data-lg="' + t[0] + '" class="' + (S.liga === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><div class="mut">Memuat…</div>';
    call('liga', { jenis: S.liga }).then(function (r) {
      if (!r.enabled) return;
      var left = Math.max(0, r.tamat - Date.now()), dd = Math.floor(left / 864e5), hh = Math.floor(left % 864e5 / 36e5);
      var md = ['🥇', '🥈', '🥉'];
      var list = r.top.length ? '<ul class="lb">' + r.top.map(function (x) { return '<li class="' + (x.saya ? 'my' : '') + '"><span class="rk">' + (md[x.rank - 1] || x.rank) + '</span><span class="nm">' + esc(x.n) + (x.ahli ? ' <small class="mut">· ' + x.ahli + ' ahli</small>' : '') + '</span><span class="pt">' + fmt(x.t) + '</span></li>'; }).join('') + '</ul>' : '<p class="mut">Belum ada peserta minggu ini. Jadilah yang pertama! 🚀</p>';
      box.querySelector('div.mut').outerHTML = '<p class="mut" style="margin:0 0 8px">⏳ Liga ditutup dalam ' + dd + ' hari ' + hh + ' jam · ' + r.peserta + ' peserta' + (r.saya ? ' · Anda #' + r.saya.rank : '') + '</p>' + list
        + (S.liga === 'kawasan' ? '<p class="mut" style="margin-top:8px">Kawasan diambil daripada profil Komuniti anda.</p>' : '');
    }).catch(function (e) { var m = box.querySelector('div.mut'); if (m) m.textContent = msg(e); });
  }

  /* ---------- Permainan ---------- */
  var rng = function (seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; };
  var MENU = [['🍚🥥🥚🌶️', 'Nasi Lemak'], ['🍜🦐🌶️', 'Mee Udang'], ['🥘🐔🥥', 'Kari Ayam'], ['🍢🥜', 'Satay'], ['🫓🍛', 'Roti Canai'], ['🍚🐔🫚', 'Nasi Ayam'], ['🍳🍚🧄', 'Nasi Goreng'],
    ['🍜🐟🌿', 'Laksa'], ['🥟🌶️', 'Karipap'], ['🍌🔥', 'Pisang Goreng'], ['🧊🍧🌽', 'Ais Kacang'], ['☕🥛', 'Teh Tarik'], ['🥥🍚🍃', 'Ketupat'], ['🐔🔥🍚', 'Ayam Percik'], ['🍜🥚🦐', 'Char Kuey Teow'],
    ['🥩🌶️🥥', 'Rendang'], ['🍞🥥🥚', 'Roti Kaya'], ['🍚🐟🌿', 'Nasi Kerabu'], ['🥬🍜🥚', 'Mee Goreng'], ['🍠🥥', 'Kuih Keria'], ['🟢🥥🍬', 'Onde-onde'], ['🍲🐄🦴', 'Sup Tulang'], ['🍗🌶️🔥', 'Ayam Goreng'],
    ['🥭🍚🥥', 'Pulut Mangga'], ['🧃🍹', 'Air Bandung'], ['🥒🍍🥜', 'Rojak'], ['🍜🐄', 'Mee Rebus'], ['🍙🐟', 'Nasi Dagang'], ['🦀🌶️', 'Ketam Masak Cili'], ['🍵🧋', 'Teh O Ais']];

  function stage(title, onClose) {
    var s = d.createElement('div'); s.className = 'st';
    s.innerHTML = '<div class="bar"><span id="gT">' + esc(title) + '</span><span id="gS">0</span><span id="gC">30</span><button class="x" aria-label="Tutup">✕</button></div><div class="ar" id="gA"></div>';
    d.body.appendChild(s); s.querySelector('.x').onclick = function () { s.remove(); if (onClose) onClose(true); };
    return s;
  }
  function play(game, cab) {
    if (!S.member && !(cab && S.cabar && S.cabar.kod === cab)) return login();
    var btns = app.querySelectorAll('[data-play]'); btns.forEach(function (b) { b.disabled = true; });
    call('mula', { game: game, cabar: cab || null }).then(function (r) {
      var G = { laju: laju, teka: teka, tap: tap }[game], nm = (((S.st && S.st.games) || [{ k: game, n: (S.cabar && S.cabar.gameN) || '🎮' }]).filter(function (g) { return g.k === game; })[0] || { n: '🎮' }).n;
      var s = stage(nm), A = s.querySelector('#gA'), stopped = false, score = 0, setScore = function (v) { score = Math.max(0, v); s.querySelector('#gS').textContent = '⭐ ' + fmt(score); };
      s.querySelector('.x').onclick = function () { stopped = true; s.remove(); toast('Permainan dibatalkan.'); refresh(); };
      var n = 3; A.innerHTML = '<div class="big">3</div>';
      var cd = setInterval(function () { n--; if (n > 0) { A.querySelector('.big').textContent = n; buzz(10); return; } clearInterval(cd); A.innerHTML = '';
        var end = Date.now() + 30000, api = G(A, rng(r.seed), function () { return score; }, setScore);
        var tk = setInterval(function () {
          if (stopped) { clearInterval(tk); api.stop(); return; }
          var left = Math.ceil((end - Date.now()) / 1000); s.querySelector('#gC').textContent = '⏱ ' + Math.max(0, left);
          if (left <= 0) { clearInterval(tk); api.stop(); finish(s, r.id, score, game); }
        }, 200);
      }, 800);
    }).catch(function (e) { toast(msg(e)); btns.forEach(function (b) { b.disabled = false; }); });
  }
  function finish(s, id, score, game) {
    var A = s.querySelector('#gA'); A.innerHTML = '<div class="big" style="font-size:28px">Menghantar skor…</div>';
    var go = function (tries) {
      call('hantar', { id: id, skor: score }).then(function (r) {
        if (r.rekod || (r.cabar && r.cabar.menang)) conf();
        if (r.tetamu) {   // ⚔️ tetamu: skor belum masuk liga — ajak daftar 1 tekan, skor disimpan automatik selepas itu
          try { localStorage.setItem('mrk_tt', JSON.stringify({ t: r.simpan, at: Date.now() })); } catch (_) {}
          A.innerHTML = '<div class="q"><div class="em">' + (r.cabar && r.cabar.menang ? '🏆' : '🎉') + '</div><div style="font:900 40px system-ui">' + fmt(r.skor) + '</div>'
            + (r.cabar ? '<p style="font-weight:800">' + (r.cabar.menang ? '⚔️ Anda kalahkan ' + esc(r.cabar.oleh) + '!' : '😅 Hampir! Sasaran ' + fmt(r.cabar.sasaran) + '.') + '</p>' : '')
            + '<p>Simpan skor ini, masuk <b>Liga Mingguan</b> & cabar balik. Percuma.</p><button data-x="dt">💾 Simpan skor — Daftar 1 tekan</button><button data-x="ok">Nanti</button></div>';
          A.onclick = function (e) { var b = e.target.closest('[data-x]'); if (!b) return; s.remove(); if (b.dataset.x === 'dt') login(); else refresh(); };
          return;
        }
        A.innerHTML = '<div class="q"><div class="em">' + (r.rekod ? '🏆' : '🎉') + '</div><div style="font:900 40px system-ui">' + fmt(r.skor) + '</div><p>' + (r.rekod ? 'Rekod peribadi baharu!' : 'Syabas!') + (r.mingguBaru ? ' Mata liga minggu ini dikemas kini.' : '') + '</p>'
          + (r.cabar ? '<p style="font-weight:800">' + (r.cabar.menang ? '⚔️ Anda kalahkan ' + esc(r.cabar.oleh) + ' (' + fmt(r.cabar.sasaran) + ')!' : '😅 Belum lagi — sasaran ' + fmt(r.cabar.sasaran) + '. Cuba lagi!') + '</p>' : '')
          + '<button data-x="cb">⚔️ Cabar kawan</button><button data-x="ok">Selesai</button></div>';
        A.onclick = function (e) { var b = e.target.closest('[data-x]'); if (!b) return; if (b.dataset.x === 'cb') cabar(game); s.remove(); S.cabar = null; refresh(); };
      }).catch(function (e) { if (/belum tamat/i.test(msg(e)) && tries < 3) return setTimeout(function () { go(tries + 1); }, 1200); A.innerHTML = '<div class="q"><p>' + esc(msg(e)) + '</p><button data-x="ok">Tutup</button></div>'; A.onclick = function () { s.remove(); refresh(); }; });
    };
    go(0);
  }
  /* ⚡ Tap Pantas */
  function tap(A, R, get, set) {
    A.innerHTML = '<button class="tapb">TAP!</button>'; var b = A.querySelector('.tapb'), on = true;
    var f = function (e) { e.preventDefault(); if (!on) return; set(get() + 1); buzz(5); };
    b.addEventListener('pointerdown', f);
    return { stop: function () { on = false; } };
  }
  /* 🛵 Rider Laju: 3 lorong, tangkap 📦 (+10), elak 🕳️ (−20) */
  function laju(A, R, get, set) {
    A.innerHTML = '<div class="lanes"><div></div><div></div><div></div></div><div class="me">🛵</div>';
    var me = A.querySelector('.me'), lane = 1, items = [], on = true, H = A.clientHeight, last = 0, t0 = performance.now();
    var px = function (l) { return (l * 2 + 1) / 6 * 100 + '%'; }; me.style.left = px(1);
    A.addEventListener('pointerdown', function (e) { var r = A.getBoundingClientRect(); lane = Math.max(0, Math.min(2, lane + (e.clientX - r.left < r.width / 2 ? -1 : 1))); me.style.left = px(lane); });
    var pop = function (t, l) { var p = d.createElement('div'); p.className = 'pop'; p.textContent = t; p.style.left = px(l); p.style.bottom = '80px'; A.appendChild(p); setTimeout(function () { p.remove(); }, 700); };
    (function loop(now) {
      if (!on) return; var el = (now - t0) / 1000, sp = 160 + el * 9;
      if (now - last > Math.max(420, 900 - el * 18)) { last = now; var bad = R() < 0.3, l = Math.floor(R() * 3), e = d.createElement('div'); e.className = 'fall'; e.textContent = bad ? '🕳️' : (R() < .15 ? '🍱' : '📦'); e.style.left = px(l); e.style.top = '-50px'; A.appendChild(e); items.push({ e: e, l: l, y: -50, bad: bad }); }
      items = items.filter(function (it) {
        it.y += sp / 60; it.e.style.top = it.y + 'px';
        if (it.y > H - 110 && it.y < H - 40 && it.l === lane) { it.e.remove(); if (it.bad) { set(get() - 20); A.classList.add('shake'); setTimeout(function () { A.classList.remove('shake'); }, 300); buzz(60); pop('−20', it.l); } else { set(get() + 10); buzz(8); pop('+10', it.l); } return false; }
        if (it.y > H) { it.e.remove(); return false; } return true;
      });
      requestAnimationFrame(loop);
    })(t0);
    return { stop: function () { on = false; } };
  }
  /* 🧠 Teka Menu: emoji → nama makanan (100 + bonus laju sehingga 50) */
  function teka(A, R, get, set) {
    var on = true, order = MENU.map(function (x, i) { return [R(), i]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; }), qi = 0;
    var next = function () {
      if (!on) return; var m = MENU[order[qi++ % order.length]], opts = [m[1]];
      while (opts.length < 4) { var o = MENU[Math.floor(R() * MENU.length)][1]; if (opts.indexOf(o) < 0) opts.push(o); }
      opts.sort(function () { return R() - .5; }); var t0 = Date.now();
      A.innerHTML = '<div class="q"><div class="em">' + m[0] + '</div>' + opts.map(function (o) { return '<button data-o="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '</div>';
      A.onclick = function (e) {
        var b = e.target.closest('[data-o]'); if (!b || !on) return; A.onclick = null;
        var ok = b.dataset.o === m[1]; b.classList.add(ok ? 'ok' : 'no');
        if (ok) { set(get() + 100 + Math.max(0, 50 - Math.floor((Date.now() - t0) / 100))); buzz(10); } else { buzz(50); A.querySelectorAll('[data-o]').forEach(function (x) { if (x.dataset.o === m[1]) x.classList.add('ok'); }); }
        setTimeout(next, ok ? 350 : 800);
      };
    };
    next();
    return { stop: function () { on = false; A.onclick = null; } };
  }

  /* ---------- Cabar & Geng ---------- */
  /* Hook–Masalah–Penyelesaian–CTA, bertukar setiap kali dikongsi (tiada ayat sama berturut-turut). */
  var AYAT = [
    ['⚔️ {s} mata dalam {g}. Ada berani?', 'Bosan tunggu makanan sampai?', 'Main 30 saat di MYRIDERKU sambil pesan dari kedai tempatan.', '👉 Terima cabaran, tak perlu daftar dulu:'],
    ['😎 Saya baru cetak {s} mata!', 'Ramai kata game ni senang… sampai cuba sendiri.', 'Game 30 saat, Liga Mingguan & lencana di MYRIDERKU — percuma.', '👉 Buktikan anda lebih laju:'],
    ['🔥 Rekod saya: {s} mata ({g}).', 'Rehat 5 minit tapi tak tahu nak buat apa?', 'Cabar saya 30 saat je. Menang? Masuk liga & naik ranking.', '👉 Tekan & main terus:'],
    ['🏆 Siapa boleh kalahkan {s} mata?', 'Group sembang sunyi? Jom hidupkan!', 'Cabar kawan di MYRIDERKU — main sekali, terus nampak siapa juara.', '👉 Sahut cabaran ni:'],
    ['⏱️ 30 saat. {s} mata. Giliran anda.', 'Game lain minta daftar macam-macam dulu.', 'Yang ni terus main — daftar hanya kalau nak simpan skor.', '👉 Cuba sekarang:']
  ];
  function ayat(s, g) { if (window.MRKCopy) return MRKCopy.make('cabar', { s: s, g: g }).text; var i = 0; try { i = (+localStorage.getItem('mrk_ay') + 1) % AYAT.length; localStorage.setItem('mrk_ay', i); } catch (_) { i = Math.floor(Math.random() * AYAT.length); } return AYAT[i].map(function (x) { return x.replace('{s}', s).replace('{g}', g); }).join('\n'); }
  /** Selepas daftar: simpan skor tetamu (sekali) + 🤝 lencana Geng Cabar. */
  function simpanTetamu() {
    var x = null; try { x = JSON.parse(localStorage.getItem('mrk_tt') || 'null'); } catch (_) {}
    if (!x || !x.t || Date.now() - x.at > 864e5) return; try { localStorage.removeItem('mrk_tt'); } catch (_) {}
    call('simpanTetamu', { tok: x.t }).then(function (r) { conf(); toast(r.gengCabar ? '🤝 Lencana Geng Cabar untuk anda & ' + r.oleh + '! Skor ' + fmt(r.skor) + ' disimpan.' : '💾 Skor ' + fmt(r.skor) + ' disimpan ke Liga Mingguan!'); refresh(); }).catch(function () {});
  }
  function cabar(game) {
    call('cabar', { game: game }).then(function (r) {
      var ab = String((window.RKB_CFG && (RKB_CFG.kedaiUrl || RKB_CFG.apiUrl)) || '').replace(/\/$/, ''), url = ab ? ab + '/api/req/cabarPage?k=' + r.kod : base() + 'main.html?c=' + r.kod;
      var text = ayat(fmt(r.skor), r.game);
      if (window.MRKKadSedia) MRKKadSedia().then(function (K) { K.tunjuk({ jenis: 'main', url: url, fail: 'cabar-kawan', tajuk: 'Skor ini milik anda. Siapa berani? 🏆', sub: 'Kongsikan kepada kawan yang dah lama tak bersembang. Satu cabaran kecil boleh rapatkan semula. 🤍',
        kad: { tema: 'biru', reben: 'Cabar Kawan', nama: r.game, tag: 'Boleh kalahkan skor ini?', angka: fmt(r.skor), unit: 'mata', tanda: ['30 saat', 'Terus main', 'Tanpa daftar dulu'] }, bangga: ['⚔️ *' + fmt(r.skor) + ' mata dalam ' + r.game + '!* Saya cabar anda.', '🔥 *Rekod saya: ' + fmt(r.skor) + ' mata (' + r.game + ').* Boleh kalahkan?'] }); }, function () { MRPro.share({ title: 'Cabar Kawan', sheetTitle: 'Cabar Kawan', text: text, url: url }); });
      else if (window.MRPro && MRPro.share) MRPro.share({ title: 'Cabar Kawan', sheetTitle: 'Cabar Kawan', text: text, url: url });
      else if (navigator.share) navigator.share({ text: text, url: url }).catch(function () {});
    }).catch(function (e) { toast(msg(e)); });
  }
  function login() { if (window.MRK_APP_ROLE) { location.href = window.MRK_APP_ROLE + '.html'; return; } if (window.MRAuth && MRAuth.open) MRAuth.open({ reason: 'Daftar untuk bermain & masuk liga' }); else location.href = 'akaun.html?next=' + encodeURIComponent(location.pathname + location.search); }

  app.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.login) return login();
    if (b.dataset.ci) { b.disabled = true; return call('checkin').then(function (r) { buzz([15, 30, 15]); if (r.baru) conf(); toast(r.lencanaBaru ? '🏅 Lencana 🔥' + r.lencanaBaru + ' dicapai!' : '🔥 Check-in berjaya! ' + r.streak + ' hari berturut-turut.'); refresh(); }).catch(function (e2) { b.disabled = false; toast(msg(e2)); }); }
    if (b.dataset.play) return play(b.dataset.play, b.dataset.cab);
    if (b.dataset.cb) return cabar(b.dataset.cb);
    if (b.dataset.tt) { b.disabled = true; return call('tuntut', { k: b.dataset.tt }).then(function (r) { conf(); toast('🎯 +' + r.mata + ' mata liga!'); refresh(); }).catch(function (e2) { b.disabled = false; toast(msg(e2)); }); }
    if (b.dataset.lg) { S.liga = b.dataset.lg; return liga(); }
    if (b.dataset.gb) return call('gengBuat', { nama: d.getElementById('gNm').value }).then(function (r) { conf(); toast('👥 Geng ' + r.nama + ' dibuat! Kod: ' + r.kod); refresh(); }).catch(function (e2) { toast(msg(e2)); });
    if (b.dataset.gm) return call('gengMasuk', { kod: d.getElementById('gKd').value }).then(function (r) { toast('👥 Selamat datang ke ' + r.nama + '!'); refresh(); }).catch(function (e2) { toast(msg(e2)); });
    if (b.dataset.gk) { if (!confirm('Keluar dari geng ini?')) return; return call('gengKeluar').then(refresh).catch(function (e2) { toast(msg(e2)); }); }
    if (b.dataset.gs) { var g = S.st.geng, u = base() + 'main.html?g=' + g.kod; return MRPro && MRPro.share ? MRPro.share({ title: 'Geng', sheetTitle: 'Ajak ke Geng', kind: 'geng', ctx: { nama: g.nama, kod2: g.kod }, text: 'Rindu bersembang dan gelak sama-sama? 🤍\nMasing-masing makin sibuk, group pun makin sunyi. Kita semua rasa begitu.\n👥 Jom masuk geng "' + g.nama + '" di MYRIDERKU, kita naik Liga Mingguan bersama 🏆\n👉 Kod: ' + g.kod, url: u }) : null; }
  });

  function refresh() {
    var u = AU().currentUser; S.member = !!(u && !u.isAnonymous);
    var p = S.member ? call('status') : call('liga', { jenis: 'individu' });
    return p.then(function (r) {
      if (!r.enabled) { app.innerHTML = '<div class="c"><h2>🎮 Main & Menang</h2><p class="mut">Ciri ini akan dibuka tidak lama lagi.</p></div>'; return; }
      if (S.member) { S.st = r; if (!refresh._tt) { refresh._tt = 1; simpanTetamu(); } } draw();
      var gk = Q.get('g'); if (gk && S.member && !S.st.geng && d.getElementById('gKd')) { d.getElementById('gKd').value = gk.toUpperCase(); Q.delete('g'); }
    }).catch(function (e) { app.innerHTML = '<div class="c mut">' + esc(msg(e)) + '</div>'; });
  }
  function start() {
    if (!V() || !V().mainan) { app.innerHTML = '<div class="c mut">Sambungan belum sedia. Muat semula halaman.</div>'; return; }
    var k = Q.get('c');
    var p = (AU().currentUser ? Promise.resolve() : (window.RKB && RKB.ensureGuestAuth ? Promise.resolve(RKB.ensureGuestAuth()).catch(function () {}) : Promise.resolve()));
    p.then(function () { return k ? call('lihatCabar', { kod: k }).then(function (c) { if (c.enabled) S.cabar = c; }).catch(function (e) { toast(msg(e)); }) : null; }).then(refresh);
  }
  var first = true, lastU = null;
  AU().onAuthStateChanged(function (u) { var id = u ? u.uid + (u.isAnonymous ? 'a' : '') : ''; if (first) { first = false; lastU = id; return start(); } if (id !== lastU) { lastU = id; refresh(); } });
})();
