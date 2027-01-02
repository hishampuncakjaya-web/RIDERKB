/* MYRIDERKU — 🔑 Masuk Sekali Tekan dari WhatsApp. Pelayan: functions/masukwa.js, suis masukWa (lalai MATI).
   Dimuat hanya apabila pautan membawa tiket (#m=…); tiket sudah dibuang daripada alamat sebelum fail ini dimuat (window.MRK_TIKET).
   Nombor bertopeng dipaparkan dahulu supaya orang yang menerima pautan majuan tidak masuk ke akaun orang lain tanpa sedar. */
(function (g) {
  'use strict';
  var d = document, t = g.MRK_TIKET, el = null; if (!t) return; g.MRK_TIKET = null;
  var pick = function (k, a) { return g.MRKLembut && MRKLembut.pick ? MRKLembut.pick(k, a) : a[Math.floor(Math.random() * a.length)]; };
  var ahli = function () { var u = g.firebase && firebase.auth && firebase.auth().currentUser; return !!(u && !u.isAnonymous); };
  var P = function (op) { return g.MYRIDERKU_V81.masukWa(op, t).then(function (r) { return (r && r.data) || {}; }); };
  var wa = function () { var n = String((g.RKB_CFG || {}).waNumber || '601139900099').replace(/\D/g, ''); return 'https://wa.me/' + (/^60\d{8,11}$/.test(n) ? n : '601139900099') + '?text=PAUTAN'; };
  function tutup() { if (el) { el.remove(); el = null; } }
  function kad(o) {   // o: {t tajuk, k kisah, b butang, f tindakan, href, n butang kedua}
    tutup(); el = d.createElement('div'); el.id = 'mrkMasukWa'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'mwT');
    el.style.cssText = 'position:fixed;inset:0;z-index:9700;background:rgba(5,24,16,.6);display:flex;align-items:flex-end;justify-content:center';
    var k = d.createElement('div'); k.style.cssText = 'background:#fff;color:#101828;width:100%;max-width:480px;max-height:92vh;overflow:auto;border-radius:22px 22px 0 0;padding:24px 20px calc(20px + env(safe-area-inset-bottom));font:16px/1.5 Inter,system-ui,sans-serif;box-sizing:border-box;text-align:center';
    var add = function (tag, txt, css) { var e = d.createElement(tag); e.textContent = txt; e.style.cssText = css; k.appendChild(e); return e; };
    add('div', o.ic || '🤍', 'font-size:38px;line-height:1'); add('h2', o.t, 'margin:10px 0 6px;font-size:23px;line-height:1.25;color:#101828').id = 'mwT';
    add('p', o.k, 'margin:0 0 14px;color:#475467');
    if (o.no) add('p', 'WhatsApp ' + o.no, 'margin:0 0 14px;padding:12px;border-radius:14px;background:#ECFDF3;color:#064E3B;font-weight:800;font-size:20px');
    var B = 'display:block;width:100%;box-sizing:border-box;min-height:56px;padding:15px;border-radius:14px;font:inherit;font-weight:800;text-align:center;text-decoration:none;cursor:pointer;';
    var b = add(o.href ? 'a' : 'button', o.b, B + 'border:0;background:#0E7A3A;color:#fff;font-size:18px'), m = add('p', '', 'margin:10px 0 0;color:#475467;font-size:14px;min-height:20px'); m.setAttribute('role', 'status');
    if (o.href) b.href = o.href; else { b.type = 'button'; b.onclick = function () { o.f(b, m); }; }
    if (o.n) { var n = add('button', o.n, B + 'min-height:48px;padding:11px;margin-top:4px;border:0;background:transparent;color:#475467;font-size:15px'); n.type = 'button'; n.onclick = tutup; }
    el.appendChild(k); d.body.appendChild(el); b.focus({ preventScroll: true });
  }
  function gagal(s) {
    if (s === 'tutup') return tutup();   // suis dimatikan: log masuk biasa semasa Sahkan
    if (s === 'akaun') return kad({ ic: '👋', t: 'Nombor anda sudah ada akaun', k: pick('mwA', ['Demi menjaga akaun anda, log masuk seperti biasa ya. Tempahan anda masih ada di sini.', 'Kami jaga akaun anda baik-baik. Log masuk sekali, kemudian terus Sahkan tempahan.']), b: 'Log masuk', n: 'Nanti dahulu',
      f: function () { tutup(); if (g.MRAuth) MRAuth.require({ reason: 'Log masuk untuk meneruskan tempahan anda.' }).catch(function () {}); } });
    if (s === 'sekat') return kad({ ic: '🙏', t: 'Akaun ini perlu disemak', k: 'Pasukan kami sedia membantu. Tulis ADMIN di WhatsApp MYRIDERKU.', b: 'Buka WhatsApp', href: wa().replace('PAUTAN', 'ADMIN'), n: 'Tutup' });
    kad({ ic: '⏳', t: 'Pautan ini sudah tamat', k: pick('mwX', ['Bukan salah anda 🤍 Pautan tamat selepas 15 minit atau sekali guna, supaya orang lain tidak boleh menggunakannya. Jom minta yang baharu.', 'Sibuk sekejap tadi? Kita semua begitu 🤍 Pautan dijaga 15 minit sahaja demi keselamatan anda. Satu tekan untuk pautan baharu.']), b: 'Minta pautan baharu', href: wa(), n: 'Teruskan tanpa pautan' });
  }
  function isi(r) {
    var s = function (id, v) { var e = d.getElementById(id); if (e && v && !e.value.trim()) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } };
    s('phone', String(r.phone || '').replace(/^60/, '0')); s('name', r.name); s('customerAddress', r.address);
  }
  function masuk(b, m) {
    b.disabled = true; b.style.opacity = '.7'; m.textContent = 'Sekejap ya…';
    P('masuk').then(function (r) {
      if (!r.ok) return gagal(r.sebab);
      return firebase.auth().signInWithCustomToken(r.customToken).then(function () { isi(r); tutup(); var x = '✅ Selamat datang' + (r.name ? ', ' + r.name : '') + ' 🤍 Jom teruskan.'; if (g.MRPro && MRPro.toast) MRPro.toast(x); else if (g.RKB && RKB.toast) RKB.toast(x); });
    }).catch(function () { b.disabled = false; b.style.opacity = ''; m.textContent = 'Talian tersangkut sekejap. Cuba tekan sekali lagi, atau taip PAUTAN di WhatsApp.'; });
  }
  function mula() {
    if (ahli()) return;   // sudah log masuk: akaun semasa dikekalkan, tiket tidak digunakan
    P('semak').then(function (r) {
      if (ahli()) return; if (!r.ok) return gagal(r.sebab);
      kad({ ic: '🤍', t: pick('mwT', ['Betulkah ini nombor anda?', 'Selamat datang! Ini nombor anda?', 'Jom teruskan tempahan anda']), no: r.no,
        k: pick('mwK', ['Kata laluan selalu terlupa, tempahan pun tergendala. Ramai yang begitu. Dengan WhatsApp anda, tekan sekali sahaja.', 'Tak biasa guna app? Tidak mengapa, mak ayah kita pun begitu. Tiada kata laluan perlu diingat, tekan sahaja butang di bawah.']),
        b: 'Ya, teruskan', f: masuk, n: 'Bukan nombor saya' });
    }).catch(function () {});   // talian lemah: borang kekal boleh digunakan, log masuk biasa semasa Sahkan
  }
  var n = 0, j = setInterval(function () {   // tunggu Firebase & sesi sedia ada dipulihkan
    if (++n > 100) return clearInterval(j);
    if (!(g.firebase && firebase.apps && firebase.apps.length && firebase.auth && g.MYRIDERKU_V81 && MYRIDERKU_V81.masukWa && d.body)) return;
    clearInterval(j); var h = firebase.auth().onAuthStateChanged(function () { setTimeout(function () { if (h) { h(); h = null; mula(); } }, 0); });
  }, 100);
})(window);
