/* 😊 Sebar Gembira (Dis 2026) — rasa gembira & dihargai bila menyebarkan MYRIDERKU, tanpa paksaan. Kos sifar.
   DATA SEBENAR sahaja (Liga Duta: klik unik, pendaftaran, pesanan; 💌 terima kasih kedai; misi komuniti agregat).
   - Kad "Kesan anda minggu ini" (sekali sehari, boleh ditutup)        - 🎨 Kad pencapaian (gambar untuk dikongsi)
   - 🔥 Siri kongsi (dalam peranti; TIADA denda jika terlepas)          - 🤝 Misi komuniti mingguan (bersama, bukan bersaing)
   - 💌 Vendor: hantar "Terima kasih" kepada penyebar (identiti penyebar tidak didedahkan)
   Suis Admin: sebarGembira (OFF lalai). API: MRKKesan.start(role) · .shared() · .card() · .thanks() */
(function (g, d) {
  'use strict';
  if (g.MRKKesan) return;
  var ROLE = d.currentScript && d.currentScript.getAttribute('data-role');
  var V = function () { return g.MYRIDERKU_V81; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var today = function (o) { var t = new Date(Date.now() - (o || 0) * 86400000); return t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate(); };
  var flag = function () {
    try { var c = JSON.parse(sessionStorage.getItem('mrk_ff') || 'null'); if (c && Date.now() - c.at < 600000) return Promise.resolve(!!(c.f || {}).sebarGembira); } catch (e) {}
    var v = V(); if (!v || !v.featureFlags) return Promise.resolve(false);
    return v.featureFlags().then(function (r) { var f = (r && r.data && r.data.flags) || {}; try { sessionStorage.setItem('mrk_ff', JSON.stringify({ at: Date.now(), f: f })); } catch (e) {} return !!f.sebarGembira; }, function () { return false; });
  };
  /* 🔥 Siri kongsi — hari-hari pengguna menekan Kongsi/Simpan (dalam peranti sahaja) */
  var days = function () { try { return JSON.parse(localStorage.getItem('mrk_ks_days') || '[]'); } catch (e) { return []; } };
  var shared = function () { var a = days(), t = today(); if (a.indexOf(t) < 0) { a.push(t); try { localStorage.setItem('mrk_ks_days', JSON.stringify(a.slice(-60))); } catch (e) {} } };
  var streak = function () { var a = days(), n = 0, i = a.indexOf(today()) >= 0 ? 0 : 1; while (a.indexOf(today(i)) >= 0) { n++; i++; } return n; };
  var CSS = '.ks-c{position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:9600;max-width:480px;margin:0 auto;border-radius:22px;padding:16px;color:#fff;background:linear-gradient(140deg,#0F1B3D,#3B1D6E 55%,#D3122A);box-shadow:0 18px 40px rgba(0,0,0,.35);font:14px/1.4 system-ui,-apple-system,sans-serif;animation:ksIn .5s cubic-bezier(.2,.9,.3,1.2)}'
    + '.ks-c h3{margin:0 0 8px;font-size:17px;color:#fff}.ks-x{position:absolute;top:10px;right:12px;border:0;background:rgba(255,255,255,.15);color:#fff;width:30px;height:30px;border-radius:50%;font-size:14px}'
    + '.ks-g{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:6px 0}.ks-g div{background:rgba(255,255,255,.12);border-radius:12px;padding:8px 4px;text-align:center}.ks-g b{display:block;font-size:19px}.ks-g small{font-size:10.5px;opacity:.85}'
    + '.ks-m{margin-top:8px;font-size:12.5px}.ks-bar{height:9px;border-radius:9px;background:rgba(255,255,255,.18);overflow:hidden;margin-top:4px}.ks-bar i{display:block;height:100%;background:linear-gradient(90deg,#FFD166,#22C55E);border-radius:9px}'
    + '.ks-a{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.ks-a button,.ks-a a{border:0;border-radius:12px;padding:10px;font-weight:800;font-size:13.5px;text-align:center;text-decoration:none;background:#FFD166;color:#3B1D6E}.ks-a a{background:rgba(255,255,255,.15);color:#fff}'
    + '@keyframes ksIn{from{opacity:0;transform:translateY(30px) scale(.96)}to{opacity:1;transform:none}}'
    + '.ks-ov{position:fixed;inset:0;z-index:2147483100;background:rgba(10,15,30,.6);display:flex;align-items:flex-end;justify-content:center}.ks-s{background:#fff;color:#0F1B3D;width:100%;max-width:520px;max-height:90vh;overflow:auto;border-radius:22px 22px 0 0;padding:18px 16px 26px;font:14.5px/1.45 system-ui,sans-serif}';
  var css = function () { if (!d.getElementById('ksCss')) { var s = d.createElement('style'); s.id = 'ksCss'; s.textContent = CSS; d.head.appendChild(s); } };
  var board = null, role0 = 'customer';
  var load = function () { var v = V(); return v && v.dutaBoard ? v.dutaBoard().then(function (r) { board = (r && r.data) || null; return board; }) : Promise.resolve(null); };

  function show(b) {
    css(); if (d.getElementById('ksC')) return;
    var me = (b && b.me) || {}, cm = (b && b.community) || null, sk = streak();
    var w = d.createElement('div'); w.className = 'ks-c'; w.id = 'ksC'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', 'Kesan anda minggu ini');
    var pc = cm && cm.goal ? Math.min(100, Math.round(cm.cur / cm.goal * 100)) : 0;
    w.innerHTML = '<button type="button" class="ks-x" aria-label="Tutup">✕</button><h3>🎉 Kesan anda minggu ini</h3>'
      + '<div class="ks-g"><div><b>' + (me.clicks || 0) + '</b><small>👀 dibuka</small></div><div><b>' + (me.signups || 0) + '</b><small>🎉 daftar</small></div><div><b>' + (me.orders || 0) + '</b><small>📦 pesanan</small></div><div><b>' + (me.thanks || 0) + '</b><small>💌 dihargai</small></div></div>'
      + '<div class="ks-m">' + (sk ? '🔥 Siri kongsi: <b>' + sk + ' hari</b> — teruskan bila senang, tiada paksaan 😊' : '✨ Kongsi sekali hari ini untuk mulakan siri 🔥 (tiada denda jika terlepas)') + '</div>'
      + (cm && cm.goal ? '<div class="ks-m">🤝 <b>Misi komuniti:</b> ' + esc(cm.t) + '<div class="ks-bar"><i style="width:' + pc + '%"></i></div><small>' + cm.cur + ' / ' + cm.goal + ' · ' + (cm.people || 0) + ' penyebar bersama</small></div>' : '')
      + '<div class="ks-a"><button type="button" data-k>🎨 Kad pencapaian</button><a href="pembimbing.html#liga">🏆 Liga Duta ›</a></div>';
    d.body.appendChild(w);
    w.querySelector('.ks-x').onclick = function () { w.remove(); };
    w.querySelector('[data-k]').onclick = function () { w.remove(); card(); };
  }

  function start(role) {
    role0 = role || 'customer';
    flag().then(function (on) {
      if (!on) return; var k = 'mrk_ks_seen'; try { if (localStorage.getItem(k) === today()) return; } catch (e) {}
      setTimeout(function () { load().then(function (b) {
        if (!b) return; var me = b.me || {}, any = (me.clicks || 0) + (me.signups || 0) + (me.orders || 0) + (me.thanks || 0) + streak() + ((b.community || {}).cur || 0);
        if (!any) return; try { localStorage.setItem(k, today()); } catch (e) {} show(b);
      }).catch(function () {}); }, 3500);
    });
  }

  /* 🎨 Kad pencapaian 1080×1350 — dijana dalam telefon, dikongsi sebagai gambar */
  var img = function (src) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; }); };
  var qrLib = function () { return g.qrcode ? Promise.resolve() : new Promise(function (ok) { var s = d.createElement('script'); s.src = '/qrcode.js'; s.onload = s.onerror = function () { ok(); }; d.head.appendChild(s); }); };
  function card() {
    var v = V(), kad = g.MRKKadSedia ? g.MRKKadSedia() : Promise.reject();
    var urlP = v && v.pembimbingDashboard ? v.pembimbingDashboard().then(function (r) { return r && r.data && r.data.url || null; }).catch(function () { return null; }) : Promise.resolve(null);
    return Promise.all([kad, board ? Promise.resolve(board) : load().catch(function () { return null; }), urlP]).then(function (r) {
      var b = r[1] || {}, me = b.me || {}, n = function (x, t) { return x ? Number(x).toLocaleString('ms-MY') + ' ' + t : ''; }, sk = streak(), u = null;
      try { u = firebase.app(role0 === 'rider' || role0 === 'vendor' ? role0 : '[DEFAULT]').auth().currentUser; } catch (e) {}   // nama akaun peranan ini sahaja
      // angka sebenar sahaja; yang masih sifar tidak dipaparkan
      var td = [n(me.orders, 'pesanan dibantu'), n(me.signups, 'rakan mendaftar'), n(me.thanks, 'terima kasih kedai'), n(me.clicks, 'pautan dibuka'), sk > 1 ? 'Siri ' + sk + ' hari' : ''].filter(Boolean).slice(0, 3);
      if (!td.length) td = ['Kedai tempatan', 'Rider tempatan', 'Kawasan kita'];
      var tier = me.total && me.tier && me.tier.name, jenis = role0 === 'rider' ? 'rider' : role0 === 'vendor' ? 'kedai' : 'pelanggan';
      r[0].tunjuk({ jenis: jenis, url: r[2] || location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/, 'myriderku.com') + '/', fail: 'myriderku-pencapaian', lepasKongsi: shared,
        tajuk: 'Kawasan kita lebih baik kerana anda. 🏆', sub: 'Setiap perkongsian anda membantu peniaga dan rider kecil dikenali. Tidak ramai yang ambil masa untuk berbuat begini, dan kami menghargainya. 🤍',
        kad: { tema: 'ungu', reben: tier ? 'Duta ' + tier : 'Wira Tempatan', nama: (u && u.displayName) || 'Penyokong Tempatan', orang: true, tag: 'Saya pilih untuk bantu kawasan sendiri', angka: me.total ? Number(me.total).toLocaleString('ms-MY') : null, unit: 'mata minggu ini', ikon: '🤝', tanda: td },
        bangga: ['🏆 *Saya bangga berdiri bersama peniaga dan rider kawasan sendiri.*', '🤝 *Saya pilih untuk bantu orang kita, bukan sekadar menonton.*', '💪 *Kecil sahaja yang saya buat, tapi saya bangga: kedai dan rider tempatan makin dikenali.*'] });
    }).catch(function () {});
  }

  /* 💌 Vendor: terima kasih kepada penyebar (pesanan yang datang melalui perkongsian) */
  function thanks() {
    css(); var v = V(); if (!v || !v.dutaTerimaKasih) return;
    var ov = d.createElement('div'); ov.className = 'ks-ov'; ov.innerHTML = '<div class="ks-s"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:18px">💌 Terima kasih penyebar</b><button type="button" data-x style="border:0;background:#F1F3F7;width:36px;height:36px;border-radius:12px">✕</button></div><p style="color:#55607A;font-size:13px;margin:6px 0 10px">Pesanan di bawah datang melalui perkongsian seseorang. Tekan 💌 untuk menghantar ucapan terima kasih — mereka akan rasa dihargai. Identiti penyebar dirahsiakan.</p><div data-l>Memuatkan…</div></div>';
    d.body.appendChild(ov); var close = function () { ov.remove(); }; ov.querySelector('[data-x]').onclick = close; ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    var L = ov.querySelector('[data-l]');
    v.dutaTerimaKasih('senarai', {}).then(function (r) { var rows = (r && r.data && r.data.rows) || [];
      if (!rows.length) { L.innerHTML = '<p>Belum ada pesanan melalui perkongsian. Bila ada, ia akan muncul di sini. 😊</p>'; return; }
      L.innerHTML = rows.map(function (x) { return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border:1.5px solid #E3E7EF;border-radius:12px;margin-bottom:8px"><span><b>Pesanan #' + esc(String(x.id).slice(-6).toUpperCase()) + '</b><br><small style="color:#7A849A">' + (x.at ? new Date(x.at).toLocaleDateString('ms-MY') : '') + '</small></span>'
        + (x.ty ? '<span style="color:#16A34A;font-weight:800">✔ Dihantar</span>' : '<button type="button" data-t="' + esc(x.id) + '" style="border:0;border-radius:99px;padding:9px 14px;background:#D3122A;color:#fff;font-weight:800">💌 Terima kasih</button>') + '</div>'; }).join('');
    }).catch(function () { L.textContent = 'Tidak dapat dimuatkan. Cuba lagi.'; });
    L.addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (!b) return; b.disabled = true; b.textContent = 'Menghantar…';
      v.dutaTerimaKasih('hantar', { id: b.getAttribute('data-t') }).then(function () { b.outerHTML = '<span style="color:#16A34A;font-weight:800">✔ Dihantar 💌</span>'; }).catch(function () { b.disabled = false; b.textContent = '💌 Cuba lagi'; }); });
  }

  if (ROLE) { var go = function () { start(ROLE); }; if (d.readyState === 'complete') setTimeout(go, 500); else g.addEventListener('load', go); }
  g.MRKKesan = { start: start, shared: shared, streak: streak, card: card, thanks: thanks, flag: flag };
})(window, document);
