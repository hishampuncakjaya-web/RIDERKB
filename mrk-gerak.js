/* MRKGerak — ikon "hidup" untuk menarik perhatian tanpa mengganggu.
   1) Bila grid ikon kelihatan: ikon muncul satu demi satu (gelombang, sekali).
   2) Setiap ~6 saat: SATU ikon rawak melompat kecil (bukan semua serentak — tidak memeningkan).
   3) Lencana "Baru" & nombor berdenyut perlahan; banner Hadiah/Wrapped bergoyang sekali-sekala.
   Berhenti bila app di latar belakang; dimatikan jika telefon tetapkan "kurangkan gerakan". Tiada data, tiada kos. */
(function (g, d) {
  'use strict';
  if (g.matchMedia && g.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var css = '@keyframes mgIn{0%{transform:scale(.4) translateY(10px);opacity:0}60%{transform:scale(1.12);opacity:1}100%{transform:none;opacity:1}}'
    + '@keyframes mgHop{0%,100%{transform:none}25%{transform:translateY(-7px) scale(1.08)}45%{transform:translateY(0) scale(.96,1.04)}65%{transform:translateY(-3px)}}'
    + '@keyframes mgPulse{0%,100%{transform:scale(1);box-shadow:0 0 0 0 rgba(211,18,42,.45)}50%{transform:scale(1.08);box-shadow:0 0 0 6px rgba(211,18,42,0)}}'
    + '@keyframes mgWig{0%,100%{transform:none}20%{transform:rotate(-12deg) scale(1.1)}40%{transform:rotate(10deg) scale(1.1)}60%{transform:rotate(-6deg)}80%{transform:rotate(4deg)}}'
    + '.mg-in{animation:mgIn .55s cubic-bezier(.2,.9,.3,1.3) both}.mg-hop{animation:mgHop .9s ease-in-out}'
    + '.mrp-n,.mg-pulse{animation:mgPulse 1.8s ease-in-out infinite}.mg-wig{animation:mgWig 1s ease-in-out}'
    + '.mg-off .mrp-n,.mg-off .mg-pulse{animation:none}';
  var st = d.createElement('style'); st.textContent = css; (d.head || d.documentElement).appendChild(st);
  var SEL = '#cHome .ch-cat i, .mrp-grid .mrp-i';                        // ikon kategori + ikon menu grid
  var seen = typeof WeakSet === 'function' ? new WeakSet() : null;
  var io = g.IntersectionObserver ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (!e.isIntersecting) return; io.unobserve(e.target);
      [].forEach.call(e.target.querySelectorAll(SEL), function (el, i) { el.style.animationDelay = (i * 0.06) + 's'; el.classList.add('mg-in'); el.addEventListener('animationend', function f() { el.classList.remove('mg-in'); el.style.animationDelay = ''; el.removeEventListener('animationend', f); }); });
    });
  }, { threshold: .3 }) : null;
  var scan = function () {
    if (!io) return;
    [].forEach.call(d.querySelectorAll('#cHome .ch-cats, .mrp-grid'), function (gr) { if (seen && seen.has(gr)) return; if (seen) seen.add(gr); io.observe(gr); });
  };
  var vis = function (el) { var r = el.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < (g.innerHeight || 800); };
  var hop = function () {
    if (d.hidden) return;
    var L = [].filter.call(d.querySelectorAll(SEL), vis); if (L.length) { var el = L[Math.floor(Math.random() * L.length)]; el.classList.remove('mg-hop'); void el.offsetWidth; el.classList.add('mg-hop'); setTimeout(function () { el.classList.remove('mg-hop'); }, 1000); }
    var w = d.querySelector('#mrkWr > span:first-child, #mrkWr svg'); if (w && vis(w) && Math.random() < .5) { w.style.display = w.style.display || 'inline-block'; w.classList.remove('mg-wig'); void w.offsetWidth; w.classList.add('mg-wig'); }
  };
  var start = function () { scan(); setInterval(scan, 1500); setInterval(hop, 6000); setTimeout(hop, 2500); };
  d.addEventListener('visibilitychange', function () { d.documentElement.classList.toggle('mg-off', d.hidden); });
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();
})(window, document);
