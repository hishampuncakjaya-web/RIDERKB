/* MYRIDERKU — Akaun Pelanggan (MRAuth): daftar / log masuk dengan E-mel atau Google.
   Dasar: pelanggan boleh melihat tanpa akaun; akaun WAJIB semasa transaksi (tempah, checkout kedai).
   - Sesi tetamu (anonymous) DIHUBUNGKAN kepada akaun baharu (linkWithCredential / linkWithPopup), jadi UID kekal:
     profil, order dan ganjaran sedia ada tidak hilang. Tiada data dipindah atau dipadam.
   - Jika e-mel/Google sudah ada akaun, pelanggan log masuk ke akaun itu.
   - Firebase Authentication (E-mel/Kata laluan & Google) — percuma; tiada SMS/OTP berbayar.
   - Admin boleh mematikan syarat ini: publicConfig/customerAccount = false (lalai: wajib). */
(function () {
  'use strict';
  if (window.MRAuth) return;
  var d = document;
  var A = function () { return window.firebase && firebase.auth ? firebase.auth() : null; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var PEND = 'mra_pending';

  function isMember(u) { return !!(u && !u.isAnonymous); }
  function providers(u) { return u && u.providerData ? u.providerData.map(function (p) { return p && p.providerId; }).filter(Boolean) : []; }
  function providerLabel(u) { var p = providers(u); return p.indexOf('google.com') >= 0 ? (p.indexOf('password') >= 0 ? 'Google & e-mel' : 'Google') : (p.indexOf('password') >= 0 ? 'E-mel' : u && /^wa_/.test(u.uid || '') ? 'WhatsApp' : 'Tetamu'); }

  var MSG = {
    'auth/invalid-email': 'Format e-mel tidak sah.',
    'auth/missing-password': 'Masukkan kata laluan.',
    'auth/weak-password': 'Kata laluan terlalu lemah. Guna sekurang-kurangnya 8 aksara.',
    'auth/email-already-in-use': 'E-mel ini sudah didaftarkan. Sila log masuk.',
    'auth/credential-already-in-use': 'Akaun ini sudah wujud. Sila log masuk.',
    'auth/wrong-password': 'E-mel atau kata laluan salah.',
    'auth/invalid-credential': 'E-mel atau kata laluan salah.',
    'auth/invalid-login-credentials': 'E-mel atau kata laluan salah.',
    'auth/user-not-found': 'Tiada akaun dengan e-mel ini. Sila daftar.',
    'auth/user-disabled': 'Akaun ini telah digantung. Hubungi pusat bantuan MYRIDERKU.',
    'auth/too-many-requests': 'Terlalu banyak cubaan. Tunggu sebentar dan cuba lagi.',
    'auth/network-request-failed': 'Tiada sambungan internet. Semak talian dan cuba lagi.',
    'auth/popup-closed-by-user': 'Log masuk Google dibatalkan.',
    'auth/cancelled-popup-request': 'Log masuk Google dibatalkan.',
    'auth/operation-not-allowed': 'Kaedah log masuk ini belum diaktifkan oleh MYRIDERKU. Guna kaedah lain atau hubungi pusat bantuan.',
    'auth/unauthorized-domain': 'Log masuk Google belum dibenarkan untuk alamat ini. Guna e-mel atau hubungi pusat bantuan.',
    'auth/requires-recent-login': 'Sila log masuk semula dan cuba lagi.',
    'auth/provider-already-linked': 'Kaedah ini sudah dihubungkan dengan akaun anda.',
    'auth/account-exists-with-different-credential': 'E-mel ini sudah didaftarkan dengan kaedah lain. Log masuk dengan e-mel dan kata laluan.'
  };
  function msg(e) { return (e && MSG[e.code]) || (e && e.message) || 'Tidak berjaya. Cuba lagi.'; }

  /* Syarat akaun (lalai WAJIB). Admin boleh mematikan melalui publicConfig/customerAccount=false. */
  var reqCache = null;
  function required() {
    if (reqCache) return reqCache;
    reqCache = (window.RKB && RKB.readPublicConfig ? Promise.resolve(RKB.readPublicConfig()).then(function (v) { return !(v && v.customerAccount === false); }, function () { return true; }) : Promise.resolve(true));
    return reqCache;
  }

  /* Selepas log masuk/daftar */
  function after(u, name) {
    var t = [];
    if (u && name && !u.displayName) t.push(u.updateProfile({ displayName: String(name).slice(0, 60) }).catch(function () { }));
    return Promise.all(t).then(function () { return u; });
  }
  function google() { var p = new firebase.auth.GoogleAuthProvider(); try { p.setCustomParameters({ prompt: 'select_account' }); } catch (e) { } return p; }
  /* Kelayakan Google daripada ralat "akaun sudah wujud" (compat kadang-kadang tidak melampirkan e.credential) */
  function credOf(e) {
    if (!e || e.code !== 'auth/credential-already-in-use') return null;
    if (e.credential) return e.credential;
    try { var G = firebase.auth.GoogleAuthProvider; return (G.credentialFromError && G.credentialFromError(e)) || null; } catch (x) { return null; }
  }
  var POPUP_FAIL = ['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/web-storage-unsupported'];

  function viaGoogle() {
    var a = A(), cur = a.currentUser, pv = google();
    var go = cur && cur.isAnonymous ? cur.linkWithPopup(pv) : a.signInWithPopup(pv);
    return go.then(function (r) { return r.user; }, function (e) {
      var c = credOf(e); if (c) return a.signInWithCredential(c).then(function (r) { return r.user; });
      if (e && e.code === 'auth/credential-already-in-use') return a.signInWithPopup(pv).then(function (r) { return r.user; });
      if (e && POPUP_FAIL.indexOf(e.code) >= 0) {   // app dipasang/pelayar menyekat popup → aliran halaman penuh
        try { sessionStorage.setItem(PEND, '1'); } catch (x) { }
        return (cur && cur.isAnonymous ? cur.linkWithRedirect(pv) : a.signInWithRedirect(pv)).then(function () { return new Promise(function () { }); });
      }
      throw e;
    });
  }
  function register(email, pw, name) {
    var a = A(), cur = a.currentUser;
    var p = cur && cur.isAnonymous
      ? cur.linkWithCredential(firebase.auth.EmailAuthProvider.credential(email, pw)).then(function (r) { return r.user; })
      : a.createUserWithEmailAndPassword(email, pw).then(function (r) { return r.user; });
    return p.then(function (u) { return after(u, name).then(function () { u.sendEmailVerification().catch(function () { }); return u; }); });
  }
  function login(email, pw) { return A().signInWithEmailAndPassword(email, pw).then(function (r) { return r.user; }); }

  /* 🤝 Sesi app Vendor / Rider pada telefon yang SAMA: pemilik boleh guna akaun itu dengan satu tekan (tanpa taip semula kata laluan).
     Hanya sesi sah Firebase Authentication yang masih aktif pada telefon ini; tiada kata laluan atau token disimpan oleh kod ini. */
  function samar(u) { var e = String((u && u.email) || ''), i = e.indexOf('@'); return i > 0 ? e.slice(0, Math.min(2, i)) + '•••' + e.slice(i) : String((u && u.displayName) || ''); }
  function sesiLain() {
    return Promise.all([['vendor', 'akaun Kedai'], ['rider', 'akaun Rider']].map(function (x) {
      return new Promise(function (r) {
        var t = setTimeout(function () { r(null); }, 2500), ap;
        try { try { ap = firebase.app(x[0]); } catch (e) { ap = firebase.initializeApp(firebase.app().options, x[0]); }
          var off = ap.auth().onAuthStateChanged(function (u) { clearTimeout(t); setTimeout(function () { off(); }, 0); r(isMember(u) ? { u: u, l: x[1] } : null); }, function () { clearTimeout(t); r(null); });
        } catch (e) { clearTimeout(t); r(null); }
      });
    })).then(function (L) { var ada = {}; return L.filter(function (x) { if (!x || ada[x.u.uid]) return false; ada[x.u.uid] = 1; return true; }); });
  }
  function guna(x) { var a = A(); return x.u.getIdToken(true).then(function () { return a.updateCurrentUser(x.u); }).then(function () { return a.currentUser; }); }

  /* Kembali daripada aliran halaman penuh Google */
  function resumeRedirect() {
    var a = A(); if (!a || !a.getRedirectResult) return;
    var pending = false; try { pending = sessionStorage.getItem(PEND) === '1'; sessionStorage.removeItem(PEND); } catch (e) { }
    a.getRedirectResult().then(function (r) {
      if (pending && r && r.user) toast('Log masuk berjaya. Teruskan transaksi anda.');
    }, function (e) {
      var c = credOf(e); if (c) return a.signInWithCredential(c).then(function () { if (pending) toast('Log masuk berjaya. Teruskan transaksi anda.'); });
      if (pending) toast(msg(e));
    });
  }

  /* ---------- Paparan ---------- */
  function css() {
    if (d.getElementById('mraS')) return;
    var s = d.createElement('style'); s.id = 'mraS';
    s.textContent = '#mra{position:fixed;inset:0;z-index:9800;background:rgba(5,12,24,.58);display:flex;align-items:flex-end;justify-content:center;font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased}'
      + '#mra .sh{background:#fff;color:#101828;width:100%;max-width:480px;max-height:94vh;overflow:auto;border-radius:20px 20px 0 0;padding:20px 20px calc(20px + env(safe-area-inset-bottom));box-shadow:0 -12px 40px rgba(16,24,40,.25)}'
      + '@media(min-width:600px){#mra{align-items:center}#mra .sh{border-radius:20px}}'
      + '#mra .mra-hd{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:4px}'
      + '#mra .mra-tt{margin:0;padding:0;background:none;box-shadow:none;text-shadow:none;font-size:20px;font-weight:700;letter-spacing:-.2px;color:#101828}'
      + '#mra .mra-x{flex:none;width:36px;height:36px;border:0;border-radius:10px;background:#F2F4F7;color:#344054;font-size:16px;cursor:pointer}'
      + '#mra .why{margin:0 0 14px;color:#667085;font-size:14px}'
      + '#mra .seg{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;background:#F2F4F7;border-radius:12px;margin-bottom:14px}'
      + '#mra .seg button{min-height:38px;border:0;border-radius:9px;background:transparent;color:#475467;font:inherit;font-weight:600;font-size:14px;cursor:pointer}'
      + '#mra .seg button.on{background:#fff;color:#101828;box-shadow:0 1px 3px rgba(16,24,40,.12)}'
      + '#mra .g{width:100%;min-height:48px;display:flex;align-items:center;justify-content:center;gap:10px;border:1px solid #D0D5DD;border-radius:12px;background:#fff;color:#101828;font:inherit;font-weight:600;cursor:pointer}'
      + '#mra .g svg{width:20px;height:20px}'
      + '#mra .or{display:flex;align-items:center;gap:10px;margin:14px 0;color:#98A2B3;font-size:12.5px}#mra .or::before,#mra .or::after{content:"";flex:1;border-top:1px solid #EAECF0}'
      + '#mra label{display:block;font-size:13px;font-weight:600;color:#344054;margin:10px 0 6px}'
      + '#mra input{width:100%;box-sizing:border-box;min-height:46px;padding:0 14px;border:1px solid #D0D5DD;border-radius:10px;background:#fff;color:#101828;font:inherit;font-size:16px}'
      + '#mra input:focus{outline:3px solid rgba(46,144,250,.18);border-color:#1E3A8A}'
      + '#mra .pw{position:relative}#mra .pw input{padding-right:64px}#mra .pw button{position:absolute;right:6px;top:6px;height:34px;padding:0 10px;border:0;border-radius:8px;background:#F2F4F7;color:#344054;font:inherit;font-size:12.5px;font-weight:600;cursor:pointer}'
      + '#mra .hint{font-size:12.5px;color:#667085;margin-top:6px}'
      + '#mra .go{width:100%;min-height:48px;margin-top:16px;border:0;border-radius:12px;background:#4A0B13;color:#fff;font:inherit;font-weight:600;font-size:15.5px;cursor:pointer}'
      + '#mra .go:disabled,#mra .g:disabled{opacity:.55}'
      + '#mra .lnk{background:none;border:0;padding:0;margin-top:10px;color:#175CD3;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer}'
      + '#mra .err{min-height:20px;margin-top:10px;font-size:13.5px;color:#B42318}#mra .err.ok{color:#027A48}'
      + '#mra .fine{margin-top:12px;font-size:12px;color:#98A2B3;text-align:center}';
    d.head.appendChild(s);
  }
  var GLOGO = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#AF4C59" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  function toast(t) { if (window.MRPro && MRPro.toast) MRPro.toast(t); else if (window.RKB && RKB.toast) RKB.toast(t); }

  /* open({mode:'daftar'|'masuk', reason, name, email}) → Promise<user> (tolak {code:'cancelled'} jika ditutup) */
  var openNow = false;
  function open(o) {
    o = o || {};
    if (openNow || d.getElementById('mra')) return Promise.reject({ code: 'busy' });   // ketik dua kali: satu tetingkap sahaja, tiada pesanan berganda
    css();
    var old = d.getElementById('mra'); if (old) old.remove();
    openNow = true;
    return new Promise(function (res, rej) {
      var mode = o.mode === 'masuk' ? 'masuk' : 'daftar', busy = false;
      var w = d.createElement('div'); w.id = 'mra';
      w.innerHTML = '<div class="sh" role="dialog" aria-modal="true" aria-labelledby="mraT">'
        + '<div class="mra-hd"><div class="mra-tt" id="mraT" role="heading" aria-level="2"></div><button class="mra-x" type="button" aria-label="Tutup">✕</button></div>'
        + '<p class="why">' + (o.reason ? esc(o.reason) : '<b>Tukar telefon, semua pesanan hilang?</b> Resit, alamat & ganjaran yang dikumpul lesap begitu sahaja — ramai pernah alaminya. Dengan akaun MYRIDERKU, semuanya tersimpan selamat & ikut anda ke mana-mana telefon. <b>Percuma &amp; pantas.</b>') + '</p>'
        + '<div class="seg" role="tablist"><button type="button" data-m="daftar" role="tab">Daftar baharu</button><button type="button" data-m="masuk" role="tab">Log masuk</button></div>'
        + '<div id="mraS2"></div>'
        + '<button class="g" type="button" id="mraG">' + GLOGO + '<span>Teruskan dengan Google</span></button>'
        + '<div class="or">atau dengan e-mel</div>'
        + '<form id="mraF" novalidate>'
        + '<div id="mraNW"><label for="mraN">Nama penuh</label><input id="mraN" autocomplete="name" maxlength="60" value="' + esc(o.name || '') + '"></div>'
        + '<label for="mraE">E-mel</label><input id="mraE" type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="120" value="' + esc(o.email || '') + '">'
        + '<label for="mraP">Kata laluan</label><div class="pw"><input id="mraP" type="password" maxlength="128"><button type="button" id="mraV" aria-label="Tunjuk kata laluan">Tunjuk</button></div>'
        + '<div class="hint" id="mraH">Sekurang-kurangnya 8 aksara.</div>'
        + '<button class="go" type="submit" id="mraGo"></button>'
        + '</form>'
        + '<button class="lnk" type="button" id="mraR" hidden>Lupa kata laluan?</button>'
        + '<div class="err" id="mraM" role="alert" aria-live="polite"></div>'
        + '<div class="fine">Maklumat anda digunakan untuk urusan pesanan sahaja.</div></div>';
      d.body.appendChild(w);
      var Q = function (s) { return w.querySelector(s); }, M = Q('#mraM');
      function say(t, ok) { M.textContent = t || ''; M.className = 'err' + (ok ? ' ok' : ''); }
      function setMode(m) {
        mode = m;
        Q('#mraT').textContent = m === 'daftar' ? 'Daftar akaun MYRIDERKU' : 'Log masuk ke MYRIDERKU';
        w.querySelectorAll('.seg button').forEach(function (b) { var on = b.getAttribute('data-m') === m; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
        Q('#mraNW').hidden = m !== 'daftar'; Q('#mraH').hidden = m !== 'daftar'; Q('#mraR').hidden = m !== 'masuk';
        Q('#mraP').setAttribute('autocomplete', m === 'daftar' ? 'new-password' : 'current-password');
        Q('#mraGo').textContent = m === 'daftar' ? 'Daftar & teruskan' : 'Log masuk & teruskan';
        say('');
      }
      function close(v, err) { openNow = false; w.remove(); d.removeEventListener('keydown', key); if (err) rej(err); else res(v); }
      function key(e) { if (e.key === 'Escape' && !busy) close(null, { code: 'cancelled' }); }
      d.addEventListener('keydown', key);
      function lock(b) { busy = b; w.querySelectorAll('[data-s2]').forEach(function (x) { x.disabled = b; }); Q('#mraGo').disabled = b; Q('#mraG').disabled = b; }
      function done(u) { return after(u, Q('#mraN').value.trim() || o.name).then(function (u2) { close(u2); toast(mode === 'daftar' ? 'Akaun berjaya didaftarkan ✓' : 'Log masuk berjaya ✓'); }); }
      function fail(e) {
        lock(false); say(msg(e));
        if (e && (e.code === 'auth/email-already-in-use' || e.code === 'auth/credential-already-in-use') && mode === 'daftar') { var em = Q('#mraE').value; setMode('masuk'); Q('#mraE').value = em; say(msg(e)); Q('#mraP').focus(); }
        else if (e && e.code === 'auth/user-not-found' && mode === 'masuk') { setMode('daftar'); say(msg(e)); }
      }
      w.addEventListener('click', function (e) {
        if (e.target === w && !busy) return close(null, { code: 'cancelled' });
        var sb = e.target.closest('.seg button'); if (sb && !busy) setMode(sb.getAttribute('data-m'));
      });
      Q('.mra-x').onclick = function () { if (!busy) close(null, { code: 'cancelled' }); };
      Q('#mraV').onclick = function () { var p = Q('#mraP'), sh = p.type === 'password'; p.type = sh ? 'text' : 'password'; this.textContent = sh ? 'Sembunyi' : 'Tunjuk'; this.setAttribute('aria-label', sh ? 'Sembunyikan kata laluan' : 'Tunjuk kata laluan'); };
      sesiLain().then(function (L) {
        if (!w.isConnected || !L.length) return;
        Q('#mraS2').innerHTML = L.map(function (x, i) { return '<button class="go" style="margin:0 0 10px" type="button" data-s2="' + i + '">Guna ' + x.l + ' saya<small style="display:block;font-weight:500;font-size:12.5px;color:#fff">' + esc(samar(x.u)) + '</small></button>'; }).join('');
        Q('#mraS2').onclick = function (e) { var b = e.target.closest('[data-s2]'); if (!b || busy) return; lock(true); mode = 'masuk'; say('Log masuk…', true); guna(L[+b.dataset.s2]).then(done).catch(fail); };
      });
      Q('#mraG').onclick = function () { if (busy) return; lock(true); say('Membuka Google…', true); viaGoogle().then(done).catch(fail); };
      Q('#mraF').onsubmit = function (e) {
        e.preventDefault(); if (busy) return;
        var em = Q('#mraE').value.trim().toLowerCase(), pw = Q('#mraP').value, nm = Q('#mraN').value.trim();
        if (mode === 'daftar' && nm.length < 3) { say('Masukkan nama penuh (sekurang-kurangnya 3 huruf).'); Q('#mraN').focus(); return; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { say('Masukkan e-mel yang sah.'); Q('#mraE').focus(); return; }
        if (mode === 'daftar' && pw.length < 8) { say('Kata laluan mesti sekurang-kurangnya 8 aksara.'); Q('#mraP').focus(); return; }
        if (!pw) { say('Masukkan kata laluan.'); Q('#mraP').focus(); return; }
        lock(true); say(mode === 'daftar' ? 'Mendaftar…' : 'Log masuk…', true);
        (mode === 'daftar' ? register(em, pw, nm) : login(em, pw)).then(done).catch(fail);
      };
      Q('#mraR').onclick = function () {
        var em = Q('#mraE').value.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { say('Masukkan e-mel anda dahulu, kemudian tekan "Lupa kata laluan?".'); Q('#mraE').focus(); return; }
        A().sendPasswordResetEmail(em).then(function () { say('Jika e-mel ini berdaftar, pautan tetapan semula kata laluan telah dihantar. Semak peti masuk dan folder spam.', true); }, function (e) { if (e && e.code === 'auth/user-not-found') say('Jika e-mel ini berdaftar, pautan tetapan semula kata laluan telah dihantar. Semak peti masuk dan folder spam.', true); else say(msg(e)); });
      };
      setMode(mode);
      setTimeout(function () { try { if (w.contains(d.activeElement)) return; (mode === 'daftar' && !o.name ? Q('#mraN') : Q('#mraE')).focus({ preventScroll: true }); } catch (e) { } }, 60);
    });
  }

  /* require(o) → Promise<user>: terus lulus jika sudah ada akaun (atau syarat dimatikan Admin). */
  function require(o) {
    var a = A(); if (!a) return Promise.reject(new Error('Firebase Authentication tidak tersedia.'));
    return required().then(function (need) {
      if (!need) return a.currentUser || (window.RKB && RKB.ensureGuestAuth ? RKB.ensureGuestAuth() : null);
      var ready = a.currentUser ? Promise.resolve(a.currentUser) : new Promise(function (r) { var off = a.onAuthStateChanged(function (u) { off(); r(u); }); });
      return ready.then(function (u) { return isMember(u) ? u : open(o); });
    });
  }

  function signOut() { var a = A(); return a ? a.signOut() : Promise.resolve(); }
  function resendVerify() { var a = A(), u = a && a.currentUser; return u && !u.isAnonymous ? u.sendEmailVerification() : Promise.reject(new Error('Tiada akaun.')); }
  function resetPw(email) { return A().sendPasswordResetEmail(email); }

  window.MRAuth = { isMember: isMember, providerLabel: providerLabel, providers: providers, required: required, require: require, open: open, signOut: signOut, resendVerify: resendVerify, resetPw: resetPw, msg: msg };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', resumeRedirect); else resumeRedirect();
})();
