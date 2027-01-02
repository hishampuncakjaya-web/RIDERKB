/* MYRIDERKU — Halaman Profil Pelanggan (akaun.html).
   Setiap baris menu memanggil fungsi SEDIA ADA sahaja (tiada butang hiasan, tiada data palsu):
   profil = customers/{uid} melalui getCustomerSession / saveCustomerProfile (backend sedia ada). */
(function () {
  'use strict';
  var d = document, $ = function (id) { return d.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var toast = function (t) { if (window.MRPro && MRPro.toast) MRPro.toast(t); else alert(t); };
  var V = function () { return window.MYRIDERKU_V81 || null; };
  var P = { name: '', phone: '', address: '', verified: false, complete: false, loaded: false };
  var ADDRK = 'rkb-addr';
  /* Suis ciri (cache sesi; disegarkan sekali dari pelayan, kemudian menu dilukis semula) */
  var FF = (function () { try { var c = JSON.parse(sessionStorage.getItem('mrk_ff') || 'null'); return (c && c.f) || {}; } catch (e) { return {}; } })();
  var ffOn = function (k) { return !!FF[k]; };
  setTimeout(function () { try { V().featureFlags().then(function (r) { var f = (r && r.data && r.data.flags) || {}; var sah0 = !!FF.sahTelefon, ch = !!f.aktivitiSaya !== !!FF.aktivitiSaya; FF = f; try { sessionStorage.setItem('mrk_ff', JSON.stringify({ at: Date.now(), f: f })); } catch (e) {} ch = ch || !!f.sahTelefon !== sah0; if (ch && $('akMenu').innerHTML) draw(); }).catch(function () {}); } catch (e) {} }, 300);

  function ls(k, def) { try { var v = localStorage.getItem(k); return v == null ? def : v; } catch (e) { return def; } }
  function addrGet() { try { return JSON.parse(ls(ADDRK, '{}')) || {}; } catch (e) { return {}; } }
  function local() { try { return JSON.parse(ls('rkb', 'null')) || {}; } catch (e) { return {}; } }
  function phoneShow(p) { p = String(p || '').replace(/\D/g, ''); if (!p) return ''; if (p.indexOf('60') === 0) p = '0' + p.slice(2); return p.length > 6 ? p.slice(0, 3) + '-' + p.slice(3, p.length - 4).replace(/./g, '•') + p.slice(-4) : p; }
  function initials(n) { n = String(n || '').trim(); if (!n) return '🙂'; var w = n.split(/\s+/); return ((w[0] || '')[0] + ((w[1] || '')[0] || '')).toUpperCase(); }
  function standalone() { try { return ['standalone', 'fullscreen', 'minimal-ui'].some(function (m) { return matchMedia('(display-mode: ' + m + ')').matches; }) || navigator.standalone === true; } catch (e) { return false; } }

  /* ---------- Kad profil ---------- */
  function drawCard() {
    var l = local(), name = P.name || l.n || '', ph = P.phone || l.p || '';
    $('akAv').textContent = initials(name);
    $('akName').textContent = name || 'Pelanggan MYRIDERKU';
    $('akPhone').textContent = ph ? '📱 ' + phoneShow(ph) : 'Nombor telefon belum ditetapkan';
    var st = $('akStat');
    if (P.loaded) { st.hidden = false; st.textContent = P.verified ? '✓ Telefon disahkan' : (P.complete ? 'Profil lengkap' : 'Profil belum lengkap'); }
    $('akWarn').hidden = !(P.loaded && !P.complete);
  }

  /* ---------- Edit maklumat peribadi ---------- */
  function edit() {
    if (!window.MRPro || !MRPro.sheet) { location.href = 'customer.html#profil'; return; }
    var l = local(), lock = P.verified && P.phone;
    var s = MRPro.sheet('Maklumat peribadi', '<div class="ak-f">'
      + '<label for="akfN">Nama penuh</label><input id="akfN" maxlength="100" autocomplete="name" value="' + esc(P.name || l.n || '') + '">'
      + '<label for="akfP">No. telefon</label><input id="akfP" type="tel" inputmode="tel" maxlength="20" autocomplete="tel" placeholder="Contoh: 0123456789" value="' + esc(phoneShowRaw(P.phone || l.p || '')) + '"' + (lock ? ' disabled' : '') + '>'
      + (lock ? '<div class="ak-note">Nombor ini telah disahkan. Untuk menukarnya, tekan “Nombor anda sudah disahkan” di halaman Akaun.</div>' : '')
      + '<label for="akfA">Alamat penuh</label><textarea id="akfA" rows="3" maxlength="300" autocomplete="street-address" placeholder="No. rumah, jalan, taman/kampung, poskod dan bandar">' + esc(P.address || '') + '</textarea>'
      + '<button type="button" class="ak-btn" id="akfS">Simpan</button><div class="ak-msg" id="akfM" aria-live="polite"></div></div>');
    var b = s.bd.querySelector('#akfS'), m = s.bd.querySelector('#akfM');
    b.onclick = function () {
      var n = s.bd.querySelector('#akfN').value.trim(), ph = s.bd.querySelector('#akfP').value.trim(), ad = s.bd.querySelector('#akfA').value.trim();
      m.className = 'ak-msg';
      if (n.length < 3) { m.textContent = 'Masukkan nama penuh (sekurang-kurangnya 3 huruf).'; return; }
      if (!lock && ph.replace(/\D/g, '').length < 9) { m.textContent = 'Masukkan nombor telefon yang sah, contoh 0123456789.'; return; }
      if (ad.length < 8) { m.textContent = 'Masukkan alamat penuh.'; return; }
      if (!V() || !V().saveCustomerProfile) { m.textContent = 'Sambungan belum sedia. Cuba lagi sebentar.'; return; }
      b.disabled = true; m.textContent = 'Menyimpan…';
      Promise.resolve(window.RKB && RKB.ensureGuestAuth ? RKB.ensureGuestAuth() : null)
        .then(function () { return V().saveCustomerProfile(n, ad, lock ? '' : ph); })
        .then(function (r) {
          var x = (r && r.data) || {};
          P.name = n; P.address = ad; P.complete = true; if (x.phone) P.phone = x.phone; else if (!lock) P.phone = ph;
          try { localStorage.setItem('rkb', JSON.stringify({ n: n, p: lock ? phoneShowRaw(P.phone) : ph })); } catch (e) { }
          drawCard(); s.close(); toast('Maklumat peribadi disimpan ✓');
        }, function (e) { b.disabled = false; m.textContent = (e && e.message) || 'Tidak dapat disimpan. Semak internet dan cuba lagi.'; });
    };
  }
  function phoneShowRaw(p) { p = String(p || '').replace(/\D/g, ''); return p.indexOf('60') === 0 ? '0' + p.slice(2) : p; }

  /* ---------- Alamat tersimpan (telefon ini sahaja) ---------- */
  function addrSheet() {
    var a = addrGet(), keys = [['home', '🏠 Rumah'], ['work', '🏢 Pejabat']], has = keys.some(function (k) { return a[k[0]]; });
    var s = MRPro.sheet('Alamat tersimpan', has
      ? keys.filter(function (k) { return a[k[0]]; }).map(function (k) { return '<div class="ak-ad"><div><b>' + k[1] + '</b><span>' + esc(a[k[0]].addr || (a[k[0]].lat + ', ' + a[k[0]].lng)) + '</span></div><button type="button" data-del="' + k[0] + '">Padam</button></div>'; }).join('')
        + '<p style="font-size:12.5px;color:#6a7488">Alamat ini disimpan di telefon ini sahaja. Untuk menambah, letak pin di halaman Tempah dan tekan 💾 Simpan lokasi semasa.</p>'
      : '<p style="font-size:14px;color:#3b4556">Belum ada alamat disimpan.</p><p style="font-size:12.5px;color:#6a7488">Di halaman Tempah, letak pin pada peta kemudian tekan 💾 Simpan lokasi semasa (Rumah / Pejabat).</p><a href="customer.html" class="ak-f" style="display:block;text-decoration:none"><span class="ak-btn" style="display:block;text-align:center">Pergi ke Tempah</span></a>');
    s.bd.addEventListener('click', function (e) {
      var b = e.target.closest('[data-del]'); if (!b) return;
      if (!confirm('Padam alamat ini dari telefon ini?')) return;
      var x = addrGet(); delete x[b.getAttribute('data-del')];
      try { localStorage.setItem(ADDRK, JSON.stringify(x)); } catch (_) { }
      s.close(); draw(); toast('Alamat dipadam');
    });
  }

  /* ---------- Menu ---------- */
  function row(it) {
    var tag = it.href ? 'a' : 'button';
    return '<' + tag + ' class="ak-row" data-k="' + it.k + '"' + (it.href ? ' href="' + esc(it.href) + '"' + (it.ext ? ' target="_blank" rel="noopener"' : '') + (it.k === 'wa' ? ' data-waa="hBantu"' : '') : ' type="button"') + '>'
      + '<span class="ak-ic" aria-hidden="true">' + it.ic + '</span><span class="ak-tx"><b>' + esc(it.t) + '</b>' + (it.s ? '<small>' + esc(it.s) + '</small>' : '') + '</span>'
      + (it.v ? '<span class="ak-val">' + esc(it.v) + '</span>' : '<span class="ak-go" aria-hidden="true">›</span>') + '</' + tag + '>';
  }
  var ACT = {}, CU = null;
  /* Akaun log masuk (MRAuth): E-mel / Google. Tetamu boleh daftar; sesi tetamu dihubungkan (UID & profil kekal). */
  function acctRow() {
    if (!window.MRAuth) return null;
    if (!MRAuth.isMember(CU)) return { k: 'acct', ic: '🔐', t: 'Daftar / Log masuk', s: 'Simpan pesanan, resit & ganjaran dalam akaun (E-mel atau Google)' };
    var pw = MRAuth.providers(CU).indexOf('password') >= 0;
    return { k: 'acct', ic: '🔐', t: 'Akaun MYRIDERKU', s: (CU.email || 'Akaun') + ' · ' + MRAuth.providerLabel(CU) + (pw && !CU.emailVerified ? ' · e-mel belum disahkan' : '') };
  }
  function acctSheet() {
    if (!MRAuth.isMember(CU)) { MRAuth.open({ name: P.name || local().n || '' }).then(function () { location.reload(); }, function () { }); return; }
    var pw = MRAuth.providers(CU).indexOf('password') >= 0, unv = pw && !CU.emailVerified;
    var s = MRPro.sheet('Akaun MYRIDERKU', '<div class="ak-f">'
      + '<div class="ak-note" style="margin:0 0 10px"><b style="display:block;font-size:15px;color:inherit">' + esc(CU.email || '') + '</b>Log masuk dengan ' + esc(MRAuth.providerLabel(CU)) + (unv ? ' · e-mel belum disahkan' : (pw ? ' · e-mel disahkan' : '')) + '</div>'
      + (unv ? '<button type="button" class="ak-btn" id="akaV" style="margin-top:8px">Hantar semula e-mel pengesahan</button>' : '')
      + (pw ? '<button type="button" class="ak-btn" id="akaP" style="margin-top:8px">Tukar kata laluan</button>' : '')
      + '<button type="button" class="ak-btn" id="akaO" style="margin-top:8px">Log keluar</button>'
      + '<div class="ak-msg" id="akaM" aria-live="polite"></div></div>');
    var m = s.bd.querySelector('#akaM'), v = s.bd.querySelector('#akaV'), pb = s.bd.querySelector('#akaP');
    if (v) v.onclick = function () { v.disabled = true; MRAuth.resendVerify().then(function () { m.textContent = 'E-mel pengesahan dihantar. Semak peti masuk dan folder spam.'; }, function (e) { v.disabled = false; m.textContent = MRAuth.msg(e); }); };
    if (pb) pb.onclick = function () { pb.disabled = true; MRAuth.resetPw(CU.email).then(function () { m.textContent = 'Pautan tukar kata laluan dihantar ke ' + CU.email + '.'; }, function (e) { pb.disabled = false; m.textContent = MRAuth.msg(e); }); };
    s.bd.querySelector('#akaO').onclick = function () {
      if (!confirm('Log keluar dari akaun ini di telefon ini?')) return;
      MRAuth.signOut().then(function () { try { localStorage.removeItem('rkb'); } catch (e) { } location.reload(); });
    };
  }
  function draw() {
    var last = ls('rkb-last', ''), a = addrGet(), nA = ['home', 'work'].filter(function (k) { return a[k]; }).length;
    var loc = window.MRKLoc ? MRKLoc.label() : null, kb = window.RKB && RKB.kb ? RKB.kb() : false;
    var th = window.RKB_THEME ? RKB_THEME.mode() : 'light', sty = window.RKB_STYLE ? RKB_STYLE.mode() : 'ceria';
    var wa = window.RKB && RKB.cfg && RKB.cfg.waNumber ? RKB.tel(RKB.cfg.waNumber) : '';
    var G = [
      ['Kewangan', [
        { k: 'wallet', ic: '👛', t: 'Wallet', s: 'Baki & status wallet pelanggan' },
        { k: 'bank', ic: '🏦', t: 'Maklumat bank', s: 'Untuk bayaran balik & pengeluaran', href: 'bank.html?as=customer' },
        { k: 'rewards', ic: '🎁', t: 'Ganjaran & VIP', s: 'Akan datang', href: '' }
      ]],
      ['Pesanan & komuniti', [
        { k: 'track', ic: '📦', t: 'Jejak pesanan terakhir', s: last ? 'ID ' + last : 'Belum ada pesanan di telefon ini', href: last ? 'customer-track.html?id=' + encodeURIComponent(last) : '' },
        ffOn('aktivitiSaya') ? { k: 'akt', ic: '🧾', t: 'Aktiviti & sejarah pesanan', s: 'Semua pesanan: berjalan, selesai & dibatalkan', href: 'aktiviti.html' } : null,
        { k: 'ref', ic: '🤝', t: 'Jemput & Promosi', s: 'Jemput rakan, promosi kedai & lihat ganjaran', href: 'pembimbing.html' },
        { k: 'kom', ic: '💬', t: 'Komuniti', s: 'Suapan, profil & kedai yang diikuti', href: 'komuniti.html' }
      ]],
      ['Akaun', [
        acctRow(),
        { k: 'edit', ic: '👤', t: 'Maklumat peribadi', s: 'Nama, telefon & alamat' },
        ffOn('sahTelefon') && window.MRKSah && window.MRAuth && MRAuth.isMember(CU) ? { k: 'sah', ic: '✅', t: P.verified ? 'Nombor anda sudah disahkan' : 'Betulkah ini nombor anda?', s: P.verified ? phoneShow(P.phone) + ' · Tekan untuk tukar nombor' : 'Sahkan percuma melalui WhatsApp, sekali sahaja' } : null,
        { k: 'loc', ic: '📍', t: 'Lokasi saya', s: loc ? [loc.main, loc.sub].filter(Boolean).join(' · ') : 'Pilih lokasi' },
        { k: 'addr', ic: '🏠', t: 'Alamat tersimpan', s: nA ? nA + ' alamat (Rumah / Pejabat)' : 'Belum ada' }
      ]],
      ['Keutamaan', [
        { k: 'loghat', ic: '🗣️', t: 'Loghat tempatan', s: kb ? 'Loghat Kelantan' : 'Pilihan · lalai Bahasa Melayu biasa', v: kb ? 'Hidup' : 'Mati' },
        { k: 'theme', ic: th === 'dark' ? '🌙' : '☀️', t: 'Tema', v: th === 'dark' ? 'Gelap' : 'Cerah' },
        { k: 'style', ic: '🎨', t: 'Gaya paparan', v: sty === 'klasik' ? 'Klasik' : 'Ceria' }
      ]],
      ['Bantuan', [
        { k: 'ai', ic: '🤖', t: 'Tanya MYRIDERKU AI', s: 'Jawapan pantas tentang tempahan' },
        wa ? { k: 'wa', ic: '📞', t: 'Hubungi pusat bantuan', s: 'WhatsApp MYRIDERKU', href: 'https://wa.me/' + wa + '?text=' + encodeURIComponent('Salam MYRIDERKU, saya perlukan bantuan.'), ext: 1 } : null,
        { k: 'repair', ic: '🛠️', t: 'Semak & baiki app', s: 'Jika paparan lama atau tersekat', href: 'repair.html' }
      ]],
      ['Lain-lain', [
        { k: 'share', ic: '📤', t: 'Kongsi MYRIDERKU', s: 'Hantar pautan kepada rakan' },
        standalone() ? null : { k: 'install', ic: '📲', t: 'Pasang app', s: 'Tambah ke skrin utama' },
        { k: 'about', ic: 'ℹ️', t: 'Tentang MYRIDERKU', href: 'index.html' }
      ]]
    ];
    $('akMenu').innerHTML = G.map(function (g) { return '<h2>' + esc(g[0]) + '</h2><div class="ak-list">' + g[1].filter(Boolean).map(row).join('') + '</div>'; }).join('');
  }
  ACT.wallet = function () { if (window.MRPro && MRPro.wallet) MRPro.wallet({ role: 'customer' }); };
  ACT.track = function () { toast('Belum ada pesanan untuk dijejak di telefon ini.'); };
  ACT.rewards = function () { toast('Ganjaran & VIP akan datang. Coins dan VIP akan dikira daripada pesanan sebenar apabila dilancarkan.'); };
  ACT.edit = edit;
  ACT.sah = function () { MRKSah.buka({ phone: P.phone, siap: function (p) { P.phone = p; P.verified = true; drawCard(); draw(); } }); };
  ACT.acct = function () { if (window.MRAuth) acctSheet(); };
  ACT.loc = function () { if (window.MRKLoc) MRKLoc.pick(); };
  ACT.addr = addrSheet;
  ACT.loghat = function () { var on = RKB.toggleLoghat(); draw(); toast(on ? 'Loghat tempatan (Kelantan) dihidupkan' : 'Bahasa Melayu biasa digunakan'); };
  ACT.theme = function () { RKB_THEME.cycle(); draw(); };
  ACT.style = function () { RKB_STYLE.cycle(); draw(); };
  ACT.ai = function () { if (window.MRPro && MRPro.ai) MRPro.ai('customer'); };
  ACT.share = function () {
    var url = location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + location.pathname.replace(/(?:(?:c|r|v|a)\/)?akaun\.html$/, 'customer.html'), data = { title: 'MYRIDERKU', text: window.MRKCopy ? MRKCopy.make('app', {}).text : 'Hantar barang & beli di kedai berdekatan dengan MYRIDERKU.', url: url };
    if (navigator.share) { navigator.share(data).catch(function () { }); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { toast('Pautan disalin ✓'); }, function () { toast(url); }); else toast(url);
  };
  ACT.install = function () {
    var p = window.__dip;
    if (p && p.prompt) { p.prompt(); if (p.userChoice) p.userChoice.then(function () { window.__dip = null; draw(); }); return; }
    toast(/iphone|ipad|ipod/i.test(navigator.userAgent) ? 'Tekan ikon Kongsi di Safari, kemudian "Tambah ke Skrin Utama".' : 'Buka menu pelayar (⋮) dan pilih "Pasang app" / "Tambah ke skrin utama".');
  };

  d.addEventListener('click', function (e) {
    var r = e.target.closest && e.target.closest('#akMenu .ak-row'); if (!r) return;
    var f = ACT[r.getAttribute('data-k')]; if (!f || r.getAttribute('href')) return;
    e.preventDefault(); f();
  });
  $('akEdit').onclick = edit; $('akWarnGo').onclick = edit;
  if (window.MRKLoc && MRKLoc.onChange) MRKLoc.onChange(function () { draw(); });

  /* Versi app sebenar dari cache service worker (bukan nombor rekaan) */
  function ver() {
    if (!window.caches || !caches.keys) return;
    caches.keys().then(function (ks) { var k = ks.filter(function (x) { return /^myriderku-/.test(x); }).sort().pop(); if (k) $('akVer').textContent = 'MYRIDERKU · ' + k.replace(/^myriderku-/, 'versi '); }).catch(function () { });
  }

  /* Muat profil dari backend (customers/{uid}) */
  function load() {
    drawCard();
    if (!window.RKB || !RKB.ensureGuestAuth || !V() || !V().getCustomerSession) return;
    RKB.ensureGuestAuth().then(function () { return V().getCustomerSession(); }).then(function (r) {
      var p = (r && r.data) || {};
      P.name = p.name || ''; P.phone = p.phone || ''; P.address = p.address || ''; P.verified = p.verified === true; P.complete = p.profileComplete === true; P.loaded = true;
      drawCard();
    }).catch(function (e) { $('akPhone').textContent = (e && e.message) || 'Profil tidak dapat dimuat. Semak internet.'; });
  }
  if (window.firebase && firebase.auth) firebase.auth().onAuthStateChanged(function (u) { CU = u; draw(); });
  draw(); load(); ver();
})();
