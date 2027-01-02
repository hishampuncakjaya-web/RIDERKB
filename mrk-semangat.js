/* 🤍 SAMBUTAN & SEMANGAT — kad sambutan sekali untuk pengguna baharu + raikan pesanan pertama (suis sambutanSemangat).
   Kandungan & kelayakan ditentukan pelayan (functions/semangat.js). Kad menunggu sehingga skrin lapang: tidak menindih popup, borang atau amaran pesanan lain. */
(function (g, d) {
  'use strict';
  if (g.MRKSemangat) return; g.MRKSemangat = { semak: semak };
  var lp = /\/(rider|vendor)(\.html)?\/?$/.exec(location.pathname), role = lp ? lp[1] : 'customer', sini = lp ? lp[1] + '.html' : location.pathname.split('/').pop(), sudah = '', WA = 'https://wa.me/601139900099?text=';
  var panggil = function (op, x) { x = x || {}; x.role = role; return g.MYRIDERKU_V81.semangat(op, x); };
  /* Skrin lapang = tiada lapisan tetap di tengah skrin dan pengguna tidak sedang menaip */
  function lapang() {
    if (d.hidden || /^(INPUT|TEXTAREA|SELECT)$/.test((d.activeElement || {}).tagName || '') || d.querySelector('dialog[open]')) return false;
    var e = d.elementFromPoint(innerWidth / 2, innerHeight / 2);
    for (; e && e !== d.body && e.nodeType === 1; e = e.parentElement) if (getComputedStyle(e).position === 'fixed') return false;
    return true;
  }
  function tunggu(f, n) { if (lapang()) return f(); if (n > 0) setTimeout(function () { tunggu(f, n - 1); }, 4000); }   // tidak lapang selama 2 minit → cuba pada bukaan akan datang
  function kad(k) {
    if (d.getElementById('smgOv')) return;
    var ov = d.createElement('div'); ov.id = 'smgOv'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'smgT');
    ov.innerHTML = '<style>#smgOv{position:fixed;inset:0;z-index:2147483000;background:rgba(20,8,10,.55);display:flex;align-items:flex-end;justify-content:center;font-family:Inter,system-ui,sans-serif}'
      + '#smgOv .k{background:#fff;color:#1d2433;width:100%;max-width:480px;max-height:92vh;overflow:auto;border-radius:26px 26px 0 0;animation:smgN .3s ease-out}@keyframes smgN{from{transform:translateY(40px);opacity:0}}@media(prefers-reduced-motion:reduce){#smgOv .k{animation:none}}'
      + '#smgOv .a{background:linear-gradient(135deg,#5B0A16,#C8102E 60%,#F0532B);padding:26px 22px 22px;text-align:center}#smgOv .k:focus{outline:0!important;box-shadow:none!important}#smgOv .a,#smgOv .a i,#smgOv .a svg{color:#fff!important}#smgOv .a i{display:block;font-style:normal;font-size:46px;line-height:1.1}#smgOv h2{margin:10px 0 0;font-size:22px;line-height:1.3;font-weight:800;color:#fff}'
      + '#smgOv .b{padding:18px 22px calc(18px + env(safe-area-inset-bottom))}#smgOv p{margin:0 0 16px;font-size:16px;line-height:1.6;color:#344054}#smgOv .b button,#smgOv .b a{display:block;width:100%;box-sizing:border-box;text-align:center;text-decoration:none;border:0;border-radius:14px;padding:15px;font:800 16px Inter,system-ui,sans-serif;cursor:pointer;margin:0 0 10px}'
      + '#smgOv .u{background:#C8102E;color:#fff}#smgOv .w{background:#E7F8EE;color:#0B5B32}#smgOv .n{background:transparent;color:#475467;padding:10px;margin:0}#smgOv .h{background:transparent;color:#667085;font-size:13px;font-weight:600;padding:8px;margin:0}</style>'
      + '<div class="k"><div class="a"><i aria-hidden="true"></i><h2 id="smgT"></h2></div><div class="b"><p></p><button type="button" class="u"></button></div></div>';
    var q = function (s) { return ov.querySelector(s); }, B = q('.b');
    q('.a i').textContent = k.k === 'c' ? '🎉' : role === 'rider' ? '🛵' : role === 'vendor' ? '🏪' : '🤍'; q('h2').textContent = k.t; q('p').textContent = k.b; q('.u').textContent = k.cta;
    var tutup = function () { ov.remove(); d.removeEventListener('keydown', esc); }, esc = function (e) { if (e.key === 'Escape') tutup(); };
    d.addEventListener('keydown', esc);
    q('.u').onclick = function () { tutup(); if (k.url && sini !== k.url.split('#')[0]) location.href = k.url; else if (/#menu/.test(k.url || '')) { var m = d.querySelector('.nav [data-n="menu"]'); if (m) m.click(); } };
    if (k.wa) { var w = d.createElement('a'); w.className = 'w'; w.target = '_blank'; w.rel = 'noopener'; w.href = WA + encodeURIComponent(k.wa); w.textContent = '💬 Terima semangat di WhatsApp'; w.onclick = function () { setTimeout(tutup, 400); }; B.appendChild(w); }
    if (k.url) { var n = d.createElement('button'); n.type = 'button'; n.className = 'n'; n.textContent = 'Nanti dahulu'; n.onclick = tutup; B.appendChild(n); }
    var h = d.createElement('button'); h.type = 'button'; h.className = 'h'; h.textContent = 'Jangan hantar mesej seperti ini lagi'; h.onclick = function () { h.disabled = true; h.textContent = 'Menyimpan…'; panggil('henti').then(tutup, function () { h.disabled = false; h.textContent = 'Belum disimpan. Tekan sekali lagi'; }); }; B.appendChild(h);
    ov.addEventListener('click', function (e) { if (e.target === ov) tutup(); });
    d.body.appendChild(ov); var kk = q('.k'); kk.tabIndex = -1; kk.style.outline = 'none'; kk.focus({ preventScroll: true });
    panggil('lihat', { k: k.k }).catch(function () {});
  }
  function semak() {
    return panggil('mula').then(function (r) { var k = r && r.data && r.data.kad; if (k) tunggu(function () { kad(k); }, 30); }).catch(function () {});
  }
  function mula() {
    var V = g.MYRIDERKU_V81, app; if (!V || !V.semangat || !g.firebase) return;
    try { app = role === 'customer' ? g.firebase.app() : g.firebase.app(role); } catch (_) { return; }
    app.auth().onAuthStateChanged(function (u) { if (!u || u.isAnonymous || sudah === u.uid) return; sudah = u.uid; setTimeout(semak, 6000); });   // kerja utama dimuatkan dahulu
  }
  d.readyState === 'complete' ? mula() : g.addEventListener('load', mula);
})(window, document);
