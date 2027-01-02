/* MYRIDERKU — ✨ Suasana Hidup (Pelanggan). Kos sifar, DATA SEBENAR sahaja (tiada promosi rekaan).
   - Ikon grid menu "melambai" satu-satu, lencana berdenyut, maklum balas tekan (tekan → mengecil & riak)
   - Carian: placeholder bertukar-tukar daripada nama kedai/kategori/promosi sebenar
   - Pop-up promosi harian (sekali sehari setiap peranti) — HANYA jika ada Flash Sale / promosi kedai sebenar
   - Gelembung terapung Flash Sale dengan kiraan masa (boleh ditutup) — hanya jika Flash Sale aktif
   - Menghormati "kurangkan gerakan" pada telefon.
   API: MRKHidup.grid(el) · MRKHidup.search(input, words) · MRKHidup.promo({flash:[...], promos:[...], go}) */
(function () {
  'use strict';
  var d = document, W = window;
  var RM = W.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  try { var AP = localStorage.getItem('mrk_anim'); if (AP === 'on') RM = false; else if (AP === 'off') RM = true; } catch (e) {}   // pilihan pengguna (App Hidup)
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rm(n) { return 'RM' + (+n || 0).toFixed(2); }
  function css() {
    if (d.getElementById('mrkHidupS')) return;
    var s = d.createElement('style'); s.id = 'mrkHidupS';
    s.textContent = ''
      + '@keyframes mhWave{0%,100%{transform:translateY(0) rotate(0)}25%{transform:translateY(-6px) rotate(-6deg)}50%{transform:translateY(0) rotate(5deg)}75%{transform:translateY(-2px) rotate(-2deg)}}'
      + '@keyframes mhPulse{0%{box-shadow:0 0 0 0 rgba(220,38,38,.6)}70%{box-shadow:0 0 0 8px rgba(220,38,38,0)}100%{box-shadow:0 0 0 0 rgba(220,38,38,0)}}'
      + '@keyframes mhBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}'
      + '@keyframes mhShine{0%{transform:translateX(-120%) skewX(-20deg)}60%,100%{transform:translateX(260%) skewX(-20deg)}}'
      + '@keyframes mhIn{0%{opacity:0;transform:scale(.7) translateY(30px)}70%{transform:scale(1.04)}100%{opacity:1;transform:none}}'
      + '@keyframes mhSpark{0%{transform:translateY(0) rotate(0);opacity:1}100%{transform:translateY(120px) rotate(320deg);opacity:0}}'
      + '@keyframes mhRip{to{transform:scale(3.2);opacity:0}}'
      + '@keyframes mhGlow{0%,100%{filter:drop-shadow(0 0 0 rgba(245,158,11,0))}50%{filter:drop-shadow(0 0 8px rgba(245,158,11,.75))}}'
      + '.mh-wave{animation:mhWave .9s ease}'
      + '.mrp-n,.mh-badge{animation:mhPulse 1.8s infinite}'
      + '.mh-press{transition:transform .12s ease}.mh-press:active{transform:scale(.93)}'
      + '.mh-rip{position:absolute;border-radius:50%;background:rgba(255,255,255,.55);width:40px;height:40px;margin:-20px 0 0 -20px;pointer-events:none;animation:mhRip .55s ease-out forwards}'
      + '.mh-shine{position:relative;overflow:hidden}.mh-shine::after{content:"";position:absolute;top:0;bottom:0;left:0;width:38%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);animation:mhShine 3.2s infinite;pointer-events:none}'
      + '.fs-h{animation:mhGlow 2s infinite}'
      + '#mhPop{position:fixed;inset:0;z-index:9800;background:rgba(5,12,24,.62);display:flex;align-items:center;justify-content:center;padding:22px}'
      + '#mhPop .bx{position:relative;width:100%;max-width:360px;border-radius:26px;overflow:hidden;background:linear-gradient(160deg,#7A0F1C 0%,#C2410C 55%,#F59E0B 100%);color:#fff;box-shadow:0 24px 60px rgba(0,0,0,.4);animation:mhIn .55s cubic-bezier(.2,.9,.3,1.2)}'
      + '#mhPop .tp{padding:20px 20px 6px;text-align:center}#mhPop .tg{display:inline-block;background:#fff;color:#7A0F1C;font-weight:900;font-size:12px;letter-spacing:.12em;border-radius:99px;padding:5px 12px}'
      + '#mhPop h2{color:#fff!important;-webkit-text-fill-color:#fff;background:none!important;margin:12px 0 2px;font-size:30px;line-height:1.05;font-weight:900;letter-spacing:-.5px;text-shadow:0 3px 0 rgba(0,0,0,.18)}#mhPop h2 em{font-style:normal;color:#FDE047!important;-webkit-text-fill-color:#FDE047}'
      + '#mhPop .sb{font-size:13px;opacity:.92}#mhPop .ct{display:inline-flex;gap:6px;margin-top:10px}#mhPop .ct b{background:rgba(0,0,0,.28);border-radius:8px;padding:4px 8px;font-size:16px;font-variant-numeric:tabular-nums}'
      + '#mhPop .its{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:14px 16px 8px}#mhPop .it{background:#fff;color:#101828;border-radius:16px;padding:11px;text-align:left;position:relative}'
      + '#mhPop .it .off{position:absolute;top:-8px;right:-6px;background:#DC2626;color:#fff;font-weight:900;font-size:12px;border-radius:99px;padding:3px 8px;animation:mhPulse 1.6s infinite}'
      + '#mhPop .it{display:flex;flex-direction:column;align-items:flex-start}#mhPop .its.one{grid-template-columns:1fr;max-width:230px;margin:0 auto}#mhPop .it b{display:block;width:100%;font-size:13.5px;line-height:1.25;max-height:2.5em;overflow:hidden}#mhPop .it small{display:block;width:100%;color:#667085;font-size:11.5px;margin:2px 0 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '#mhPop .it s{color:#98A2B3;font-size:11.5px}#mhPop .it .p{color:#DC2626;font-weight:900;font-size:17px}'
      + '#mhPop .sun{position:absolute;left:50%;top:-140px;width:420px;height:420px;margin-left:-210px;background:repeating-conic-gradient(rgba(255,255,255,.13) 0 12deg,transparent 12deg 24deg);border-radius:50%;animation:mhSun 18s linear infinite;pointer-events:none}'
      + '#mhPop .gf{font-size:54px;line-height:1;margin-bottom:6px;display:inline-block;animation:mhGf 1.8s ease-in-out infinite;filter:drop-shadow(0 6px 10px rgba(0,0,0,.3))}'
      + '#mhPop .pl{padding:12px 16px 6px;display:grid;gap:8px;position:relative}#mhPop .pi{display:flex;align-items:center;gap:10px;background:#fff;color:#101828;border-radius:16px;padding:10px 12px;box-shadow:0 6px 14px rgba(0,0,0,.18);opacity:0;animation:mhSl .45s cubic-bezier(.2,.9,.3,1.2) forwards}'
      + '#mhPop .pe{width:40px;height:40px;flex:0 0 40px;border-radius:12px;background:#FFF4E5;display:flex;align-items:center;justify-content:center;font-size:22px}#mhPop .pt{flex:1;min-width:0}#mhPop .pt b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#mhPop .pt small{display:block;color:#C2410C;font-weight:800;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#mhPop .pa{color:#C2410C;font-weight:900;font-size:20px}'
      + '@keyframes mhSun{to{transform:rotate(360deg)}}@keyframes mhGf{0%,100%{transform:translateY(0) rotate(0)}30%{transform:translateY(-8px) rotate(-8deg)}60%{transform:translateY(0) rotate(6deg)}}@keyframes mhSl{from{opacity:0;transform:translateX(-24px)}to{opacity:1;transform:none}}'
      + '#mhPop .shr{display:block;margin:-8px 18px 18px;width:calc(100% - 36px);border:1.5px solid rgba(255,255,255,.75);border-radius:99px;background:rgba(255,255,255,.12);color:#fff;font-weight:800;font-size:15px;padding:11px;cursor:pointer}#mhPop .go{display:block;margin:8px 18px 20px;border:0;border-radius:99px;background:#FDE047;color:#7A0F1C;font-weight:900;font-size:17px;padding:13px;width:calc(100% - 36px);box-shadow:0 6px 0 #CA8A04;cursor:pointer}'
      + '#mhPop .go:active{transform:translateY(3px);box-shadow:0 3px 0 #CA8A04}'
      + '#mhPop .x{position:absolute;top:10px;right:10px;width:36px;height:36px;border-radius:50%;border:0;background:rgba(255,255,255,.95);color:#7A0F1C;font-size:18px;font-weight:900;z-index:2;cursor:pointer}'
      + '#mhPop .sp{position:absolute;top:-10px;width:9px;height:14px;border-radius:2px;animation:mhSpark 2.6s linear infinite}'
      + '#mhBub{position:fixed;right:12px;bottom:calc(86px + env(safe-area-inset-bottom));max-width:calc(100vw - 24px);transition:padding .25s,gap .25s;z-index:900;display:flex;align-items:center;gap:8px;background:linear-gradient(135deg,#DC2626,#F59E0B);color:#fff;border:0;border-radius:99px;padding:9px 14px 9px 11px;font-weight:800;font-size:13px;box-shadow:0 10px 24px rgba(220,38,38,.35);animation:mhBob 2.4s ease-in-out 3;cursor:pointer}#mhBub.min{padding:9px;gap:0}#mhBub.min b,#mhBub.min span,#mhBub.min .c{display:none}'
      + '#mhBub i{font-style:normal;font-size:18px}#mhBub span{font-variant-numeric:tabular-nums}#mhBub .c{margin-left:4px;width:20px;height:20px;border-radius:50%;background:rgba(0,0,0,.25);display:inline-flex;align-items:center;justify-content:center;font-size:11px}'
      + '@keyframes mhTag{0%,100%{transform:rotate(-4deg) scale(1)}50%{transform:rotate(4deg) scale(1.08)}}'
      + '.mh-tag{position:absolute;top:4px;right:4px;font-size:9px!important;padding:1px 6px!important;border-width:1.5px!important;z-index:2;background:linear-gradient(135deg,#DC2626,#F97316);color:#fff;font-size:10px;font-weight:900;letter-spacing:.03em;border-radius:99px;padding:2px 7px;border:2px solid #fff;animation:mhTag 1.3s ease-in-out infinite;white-space:nowrap}'
      + '.mh-dot{position:absolute;top:3px;right:calc(50% - 16px);width:9px;height:9px;border-radius:50%;background:#DC2626;border:2px solid #fff;animation:mhPulse 1.6s infinite}'
      + '.mh-strip{margin:14px 16px 4px;border-radius:18px;background:#fff;border:1px solid #F3D3D3;box-shadow:0 6px 18px rgba(122,15,28,.08);overflow:hidden}'
      + '.mh-strip .hd{display:flex;align-items:center;justify-content:space-between;padding:11px 13px;background:linear-gradient(90deg,#7A0F1C,#C2410C);color:#fff}'
      + '.mh-strip .hd b{font-size:15px;font-weight:900;letter-spacing:.02em}.mh-strip .hd .ct{display:flex;gap:4px;margin-left:8px}.mh-strip .hd .ct i{font-style:normal;background:rgba(0,0,0,.3);border-radius:6px;padding:2px 6px;font-size:12.5px;font-weight:800;font-variant-numeric:tabular-nums}'
      + '.mh-strip .hd a{color:#FDE047;font-weight:800;font-size:13px;text-decoration:none}'
      + '.mh-strip .row{display:flex;gap:10px;overflow-x:auto;padding:12px;scrollbar-width:none}.mh-strip .row::-webkit-scrollbar{display:none}'
      + '.mh-strip .pc{flex:none;width:118px;border:1px solid #F2F4F7;border-radius:14px;padding:9px;text-align:left;background:#FFFBF5;position:relative;cursor:pointer;color:#101828;font:inherit}'
      + '.mh-strip .pc .off{position:absolute;top:6px;right:6px;background:#DC2626;color:#fff;font-size:10.5px;font-weight:900;border-radius:6px;padding:1px 5px}'
      + '.mh-strip .pc b{display:block;font-size:12.5px;line-height:1.25;height:2.5em;overflow:hidden;margin-top:4px}.mh-strip .pc .off{z-index:2}.mh-strip .pc small{display:block;font-size:10.5px;color:#667085;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.mh-strip .pc .p{color:#DC2626;font-weight:900;font-size:16px;margin-top:4px}.mh-strip .pc s{font-size:10.5px;color:#98A2B3}'
      + '.mh-strip .bar{height:6px;border-radius:99px;background:#FDE2E2;margin-top:6px;overflow:hidden}.mh-strip .bar i{display:block;height:100%;background:linear-gradient(90deg,#F97316,#DC2626)}'
      + '.mh-strip .lf{font-size:10.5px;color:#B42318;font-weight:700;margin-top:3px}'
      + '@keyframes mhKb{0%{transform:scale(1)}50%{transform:scale(1.12) translate(-2%,-2%)}100%{transform:scale(1)}}@keyframes mhCta{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}'
      + '.fs-card .fs-img,.mh-strip .pc .im,#mhPop .it .im{display:block;width:100%;aspect-ratio:4/3;border-radius:12px;overflow:hidden;background:#FFF1E6;margin-bottom:6px}.fs-card .fs-img img,.mh-strip .pc .im img,#mhPop .it .im img{width:100%;height:100%;object-fit:cover;animation:mhKb 7s ease-in-out infinite}'
      + '.fs-card .fs-off{z-index:2}.fs-card .fs-cta{display:block;margin-top:6px;text-align:center;background:linear-gradient(135deg,#DC2626,#F97316);color:#fff;font-weight:900;font-size:12.5px;border-radius:99px;padding:7px 8px;animation:mhCta 1.6s ease-in-out infinite}'
      + '@media (prefers-reduced-motion:reduce){.fs-card .fs-img img,.mh-strip .pc .im img,#mhPop .it .im img,.fs-card .fs-cta{animation:none!important}}'
      + '@media (prefers-reduced-motion:reduce){.mh-tag,.mh-dot{animation:none!important}}'
      + '@media (prefers-reduced-motion:reduce){.mh-wave,.mrp-n,.mh-badge,.mh-shine::after,.fs-h,#mhPop .bx,#mhPop .sp,#mhBub,#mhPop .it .off{animation:none!important}}';
    d.head.appendChild(s);
  }

  /* Maklum balas tekan untuk semua butang/kad (riak + mengecil) */
  function press(root) {
    if (RM) return;
    (root || d).addEventListener('pointerdown', function (e) {
      var b = e.target.closest('.mrp-t,.mk-card,.mk-promo,.mk-cat,.btn,.mh-press'); if (!b) return;
      b.classList.add('mh-press');
      var r = b.getBoundingClientRect(), x = d.createElement('span'); x.className = 'mh-rip';
      if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
      if (getComputedStyle(b).overflow !== 'hidden') b.style.overflow = 'hidden';
      x.style.left = (e.clientX - r.left) + 'px'; x.style.top = (e.clientY - r.top) + 'px'; b.appendChild(x);
      setTimeout(function () { x.remove(); }, 600);
    }, { passive: true });
  }

  /* Ikon grid "melambai" satu demi satu — menarik mata ke menu */
  function grid(el) {
    css(); if (!el || RM) return;
    var i = 0;
    setInterval(function () {
      if (d.hidden) return;
      var ic = el.querySelectorAll('.mrp-i'); if (!ic.length) return;
      var e = ic[i++ % ic.length]; e.classList.remove('mh-wave'); void e.offsetWidth; e.classList.add('mh-wave');
    }, 1400);
  }

  /* Placeholder carian bertukar — perkataan daripada data sebenar */
  function search(inp, words) {
    if (!inp || !words || !words.length || inp.dataset.mh) return; inp.dataset.mh = '1';
    var base = inp.getAttribute('placeholder') || 'Cari', k = 0, ws = words.filter(Boolean).slice(0, 12);
    var t = setInterval(function () {
      if (!d.body.contains(inp)) return clearInterval(t);
      if (d.activeElement === inp || inp.value) return;
      inp.setAttribute('placeholder', '🔍 Cuba: ' + ws[k++ % ws.length]);
    }, 2600);
    inp.addEventListener('blur', function () { if (!inp.value) inp.setAttribute('placeholder', base); });
  }

  function cd(end) { var s = Math.max(0, Math.floor((end - Date.now()) / 1000)); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return [h, m, x].map(function (n) { return (n < 10 ? '0' : '') + n; }); }

  /* Pop-up promosi harian + gelembung Flash Sale. flash: [{n,shop,p,base,end,left}] (harga paparan sudah dikira oleh pemanggil) */
  function promo(o) {
    css(); o = o || {};
    var fl = (o.flash || []).filter(function (x) { return x && x.left > 0 && x.end > Date.now(); });
    var pr = (o.promos || []).filter(Boolean);
    if (!fl.length && !pr.length) return;
    var end = fl.length ? Math.min.apply(null, fl.map(function (x) { return x.end; })) : 0;
    // gelembung terapung (Flash Sale sahaja)
    var bubKey = 'mh-bub-' + new Date().toDateString();
    if (fl.length && !d.getElementById('mhBub') && !sessionStorage.getItem(bubKey)) {
      var bb = d.createElement('button'); bb.id = 'mhBub'; bb.type = 'button';
      bb.innerHTML = '<i>⚡</i><b>Flash Sale</b> <span>' + cd(end).join(':') + '</span><b class="c" aria-label="Tutup">✕</b>';
      d.body.appendChild(bb); setTimeout(function () { bb.classList.add('min'); bb.setAttribute('aria-label', 'Flash Sale'); }, 6000);
      var tk = setInterval(function () { if (!d.body.contains(bb)) return clearInterval(tk); if (end <= Date.now()) { bb.remove(); return clearInterval(tk); } bb.querySelector('span').textContent = cd(end).join(':'); }, 1000);
      bb.onclick = function (e) { if (e.target.closest('.c')) { sessionStorage.setItem(bubKey, '1'); bb.remove(); return; } if (o.go) o.go('flash'); };
    }
    // pop-up sekali sehari
    var key = 'mh-pop-' + new Date().toDateString();
    try { if (localStorage.getItem(key)) return; } catch (_) {}
    setTimeout(function () {
      if (d.getElementById('mhPop') || d.getElementById('mrpk') || d.querySelector('.bb-sh')) return;
      try { localStorage.setItem(key, '1'); } catch (_) {}
      var w = d.createElement('div'); w.id = 'mhPop';
      var sp = ''; if (!RM) for (var i = 0; i < 14; i++) sp += '<i class="sp" style="left:' + (5 + i * 7) + '%;background:' + ['#FDE047', '#fff', '#22C55E', '#60A5FA'][i % 4] + ';animation-delay:' + (i * 0.19).toFixed(2) + 's"></i>';
      var kisahPop = function (k) { var L = { flash: ['Selalu nampak tawaran bila sudah tamat? Kita semua pernah terlepas. Yang ini masih dibuka 🤍', 'Teringin, tapi asyik tangguh? Bila tamat, harga kembali asal. Kali ini, jangan terlepas 🤍', 'Hari sibuk, tawaran pun terlepas. Ramai yang rasa begitu. Pilih sekarang, rider tempatan hantar 🤍'],
        promo: ['Kedai dekat ada tawaran, tapi kita selalu tahu bila sudah terlambat. Hari ini, anda antara yang tahu 🤍', 'Selalu terlepas tawaran jiran sendiri? Kita semua begitu. Yang ini daripada kedai yang sedang dibuka 🤍'] }[k]; return W.MRKLembut ? MRKLembut.pick('pop-' + k, L) : L[Math.floor(Math.random() * L.length)]; };
      var body = fl.length
        ? '<div class="tp"><span class="tg">MYRIDERKU ⚡ FLASH SALE</span><h2>Harga <em>Jatuh</em><br>Hari Ini!</h2><div class="sb">Stok terhad — berakhir dalam</div><div class="ct">' + cd(end).map(function (x) { return '<b>' + x + '</b>'; }).join('') + '</div><div class="sb" style="margin-top:8px">' + kisahPop('flash') + '</div></div>'
          + '<div class="its' + (fl.length === 1 ? ' one' : '') + '">' + fl.slice(0, 2).map(function (x) { return '<div class="it"><span class="off">-' + Math.round((1 - x.p / x.base) * 100) + '%</span>' + (x.img ? '<span class="im"><img alt="" src="' + esc(x.img) + '"></span>' : '') + '<b>' + esc(x.n) + '</b><small>' + esc(x.shop) + '</small><s>' + rm(x.pv0) + '</s><div class="p">' + rm(x.pv) + '</div></div>'; }).join('') + '</div>'
          + '<button class="go" type="button">REBUT SEKARANG ›</button><button class="shr" type="button">📣 Kongsi kepada kawan &amp; media sosial</button>'
        : '<div class="sun"></div><div class="tp"><div class="gf">🎁</div><span class="tg">MYRIDERKU 🎉 PROMOSI HARI INI</span><h2>Kedai Sekitar <em>Ada Tawaran!</em></h2><div class="sb">' + kisahPop('promo') + '</div></div>'
          + '<div class="pl">' + pr.slice(0, 3).map(function (x, i) { return '<div class="pi" style="animation-delay:' + (0.35 + i * 0.15).toFixed(2) + 's"><span class="pe">' + esc(x.e || '🏪') + '</span><span class="pt"><b>' + esc(x.shop) + '</b><small>🎁 ' + esc(String(x.promo).slice(0, 48)) + '</small></span><span class="pa">›</span></div>'; }).join('') + '</div>'
          + '<button class="go" type="button">LIHAT TAWARAN ›</button>';
      w.innerHTML = '<div class="bx" role="dialog" aria-modal="true" aria-label="Promosi hari ini">' + sp + '<button class="x" type="button" aria-label="Tutup">✕</button>' + body + '</div>';
      d.body.appendChild(w);
      var close = function () { w.remove(); };
      w.onclick = function (e) { if (e.target === w || e.target.closest('.x')) close(); };
      w.querySelector('.go').onclick = function () { close(); if (o.go) o.go(fl.length ? 'flash' : 'promo'); };
      var sh = w.querySelector('.shr'); if (sh) sh.onclick = function () { close(); kongsiFlash(fl, end, o); };
      if (fl.length) { var t = setInterval(function () { if (!d.body.contains(w)) return clearInterval(t); var b = w.querySelectorAll('.ct b'), c = cd(end); for (var j = 0; j < b.length; j++) b[j].textContent = c[j]; }, 1000); }
    }, o.delay || 1200);
  }

  /* 📣 Kongsi Flash Sale ke semua platform — ayat Hook → Problem → Agitate → Relatable → Solution → CTA (data sebenar sahaja) */
  function kongsiFlash(fl, end, o) {
    var x = fl[0] || {}, left = Math.max(0, end - Date.now()), h = Math.floor(left / 36e5), m = Math.floor(left / 6e4) % 60;
    var pv = x.pv != null ? x.pv : x.p, ctx = { item: x.n, nama: x.shop, harga: pv ? 'RM' + Number(pv).toFixed(2) : '', diskaun: x.base ? Math.round((1 - x.p / x.base) * 100) : 0, masa: h ? h + ' jam ' + m + ' minit' : m + ' minit' };
    var url = (o && o.url) || (location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + '/customer-shop.html' + (x.v ? '?kedai=' + encodeURIComponent(x.v) : ''));
    if (W.MRPro && MRPro.share && W.MRKCopy) return MRPro.share({ title: '⚡ Kongsi Flash Sale', sheetTitle: 'Kongsi Flash Sale', kind: 'flash', ctx: ctx, url: url });
    if (!o || !o._ld) {   // muat helaian kongsi (semua platform) hanya bila diperlukan
      var need = [!W.MRKCopy && 'mrk-copy.js?v=10', !W.MRPro && 'myriderku-pro.js?v=45'].filter(Boolean), n = need.length;
      var done = function () { if (--n <= 0) kongsiFlash(fl, end, Object.assign({}, o || {}, { _ld: 1 })); };
      need.forEach(function (src) { var sc = d.createElement('script'); sc.src = src; sc.onload = done; sc.onerror = done; d.head.appendChild(sc); });
      return;
    }
    var t = W.MRKCopy ? MRKCopy.make('flash', ctx).text : ('⚡ Flash Sale ' + (x.n || '') + ' di MYRIDERKU');
    if (navigator.share) navigator.share({ title: 'MYRIDERKU Flash Sale', text: t, url: url }).catch(function () {});
    else location.href = 'https://wa.me/?text='+encodeURIComponent(window.MRKRef?MRKRef.t(t + ' ' + url):(t + ' ' + url));
  }
  W.MRKKongsiFlash = kongsiFlash;

  /* Isyarat hidup daripada Flash Sale SEBENAR: tag pada ikon menu, titik merah tab Kedai, jalur produk berharga + kiraan masa */
  function live(o) {
    css(); o = o || {};
    var fl = (o.flash || []).filter(function (x) { return x && x.left > 0 && x.end > Date.now(); });
    if (!fl.length) return;
    var end = Math.min.apply(null, fl.map(function (x) { return x.end; }));
    if (o.tile) { var ts = d.querySelectorAll('.mrp-t'); for (var i = 0; i < ts.length; i++) if (ts[i].textContent.indexOf(o.tile) === 0 && !ts[i].querySelector('.mh-tag')) { ts[i].style.position = 'relative'; ts[i].insertAdjacentHTML('beforeend', '<span class="mh-tag">⚡ FLASH</span>'); } }
    var tab = d.querySelector('#rkTabs a[href^="customer-shop.html"]'); if (tab && !tab.querySelector('.mh-dot')) { tab.style.position = 'relative'; tab.insertAdjacentHTML('beforeend', '<span class="mh-dot" aria-label="Flash Sale aktif"></span>'); }
    if (o.strip && !d.getElementById('mhStrip')) {
      var w = d.createElement('div'); w.id = 'mhStrip'; w.className = 'mh-strip';
      w.innerHTML = '<div class="hd"><div style="display:flex;align-items:center"><b>⚡ FLASH SALE</b><span class="ct">' + cd(end).map(function (x) { return '<i>' + x + '</i>'; }).join('') + '</span></div><span style="display:flex;gap:10px;align-items:center"><button type="button" class="mh-ks" aria-label="Kongsi Flash Sale" style="border:0;background:rgba(255,255,255,.18);color:inherit;border-radius:99px;padding:4px 10px;font:800 12px system-ui;cursor:pointer">📣 Kongsi</button><a href="' + esc(o.href || 'customer-shop.html') + '">Lihat semua ›</a></span></div>'
        + '<div class="row">' + fl.slice(0, 12).map(function (x) { var sold = x.qty ? Math.round(100 * (x.qty - x.left) / x.qty) : 0;
          return '<button type="button" class="pc mh-shine" data-v="' + esc(x.v) + '">' + (x.img ? '<span class="im"><img loading="lazy" alt="" src="' + esc(x.img) + '"></span>' : '') + '<span class="off">-' + Math.round((1 - x.p / x.base) * 100) + '%</span><b>' + esc(x.n) + '</b><small>' + esc(x.shop) + '</small><div class="p">' + rm(x.pv) + '</div><s>' + rm(x.pv0) + '</s><div class="bar"><i style="width:' + Math.max(6, sold) + '%"></i></div><div class="lf">' + (x.left <= 5 ? '🔥 Tinggal ' + x.left + '!' : 'Baki ' + x.left) + '</div></button>'; }).join('') + '</div>';
      o.strip.insertAdjacentElement('afterend', w);
      w.onclick = function (e) { if (e.target.closest('.mh-ks')) return kongsiFlash(fl, end, o); var b = e.target.closest('.pc'); if (b) location.href = (o.href || 'customer-shop.html') + '?kedai=' + encodeURIComponent(b.dataset.v); };
      var t = setInterval(function () { if (!d.body.contains(w)) return clearInterval(t); if (end <= Date.now()) { w.remove(); return clearInterval(t); } var c = cd(end), ii = w.querySelectorAll('.ct i'); for (var j = 0; j < ii.length; j++) ii[j].textContent = c[j]; }, 1000);
    }
  }

  /* 📰 Berita Kawasan — data sebenar daripada pelayan (berita.js). Kad + LANGSUNG + suka, kongsi, ikuti kedai. */
  function ago(t) { var s = Math.max(1, Math.floor((Date.now() - t) / 1000)); return s < 60 ? 'baru sahaja' : s < 3600 ? Math.floor(s / 60) + ' min lalu' : s < 86400 ? Math.floor(s / 3600) + ' jam lalu' : Math.floor(s / 86400) + ' hari lalu'; }
  function berita(anchor, o) {
    css(); o = o || {}; var V = W.MYRIDERKU_V81; if (!anchor || !V || !V.berita) return;
    if (!d.getElementById('mhBrS')) { var st = d.createElement('style'); st.id = 'mhBrS'; st.textContent = ''
      + '@keyframes mhNew{0%{background:#FEF3C7}100%{background:#fff}}@keyframes mhLv{0%,100%{opacity:1}50%{opacity:.25}}'
      + '.mh-br{margin:14px 16px 4px;border-radius:18px;background:#fff;border:1px solid #E4E7EC;box-shadow:0 6px 18px rgba(16,24,40,.06);overflow:hidden}'
      + '.mh-br .h{display:flex;align-items:center;justify-content:space-between;padding:12px 14px 6px}.mh-br .h b{font-size:16px;font-weight:900;color:#101828}'
      + '.mh-br .lv{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:900;color:#DC2626;letter-spacing:.06em;margin-left:8px}.mh-br .lv i{width:8px;height:8px;border-radius:50%;background:#DC2626;animation:mhLv 1.2s infinite}'
      + '.mh-br .h a{font-size:13px;font-weight:800;color:#B42318;text-decoration:none;cursor:pointer}'
      + '.mh-br .it{display:flex;gap:10px;padding:11px 14px;border-top:1px solid #F2F4F7;animation:mhNew 2.4s ease}.mh-br .ic{flex:none;width:42px;height:42px;border-radius:12px;background:#FFF1F0;display:flex;align-items:center;justify-content:center;font-size:21px;overflow:hidden}.mh-br .ic img{width:100%;height:100%;object-fit:cover}'
      + '.mh-br .tx{flex:1;min-width:0}.mh-br .tx p{margin:0;font-size:13.5px;line-height:1.35;color:#101828;cursor:pointer}.mh-br .tx small{display:block;color:#667085;font-size:11.5px;margin-top:2px}'
      + '.mh-br .ac{display:flex;gap:6px;margin-top:7px;flex-wrap:wrap}.mh-br .ac button{border:1px solid #E4E7EC;background:#fff;border-radius:99px;padding:5px 11px;font-size:12px;font-weight:700;color:#344054;cursor:pointer;font-family:inherit}'
      + '.mh-br .ac button.on{background:#FEE4E2;border-color:#FDA29B;color:#B42318}.mh-br .ac button:active{transform:scale(.92)}'
      + '.mh-br .rs{background:#FFF7ED}.mh-br .more{display:block;width:100%;border:0;border-top:1px solid #F2F4F7;background:#fff;padding:11px;font-weight:800;color:#B42318;font-size:13px;cursor:pointer;font-family:inherit}'
      + '@media (prefers-reduced-motion:reduce){.mh-br .it,.mh-br .lv i{animation:none!important}}';
      d.head.appendChild(st); }
    var box = d.getElementById('mhBr'); if (!box) { box = d.createElement('div'); box.id = 'mhBr'; box.className = 'mh-br'; box.style.display = 'none'; anchor.insertAdjacentElement('afterend', box); }
    var IC = { kedai: '🆕', buka: '🟢', menu: '🍽️', promo: '🏷️', promoKedai: '🎁', flash: '⚡', rasmi: '📣' };
    var all = [], seen = {}, open = false, first = true, fol = {};
    function toast(m) { var t = d.createElement('div'); t.textContent = m; t.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#101828;color:#fff;padding:10px 16px;border-radius:12px;font-size:13.5px;z-index:9900;max-width:90%'; d.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600); }
    function link(x) { return x.url || (x.v ? (o.shopUrl || 'customer-shop.html') + '?kedai=' + encodeURIComponent(x.v) : (o.shopUrl || 'customer-shop.html')); }
    function draw() {
      if (!all.length) { box.style.display = 'none'; return; }
      box.style.display = '';
      var list = open ? all : all.slice(0, 4);
      box.innerHTML = '<div class="h"><div><b>📰 Berita Kawasan</b><span class="lv"><i></i>LANGSUNG</span></div>' + (all.length > 4 ? '<a data-a="tog">' + (open ? 'Tutup' : 'Lihat semua (' + all.length + ')') + '</a>' : '') + '</div>'
        + list.map(function (x) { var nw = !first && !seen[x.id]; return '<div class="it' + (x.t === 'rasmi' ? ' rs' : '') + '" data-id="' + esc(x.id) + '"' + (nw ? '' : ' style="animation:none"') + '><div class="ic">' + (x.img ? '<img loading="lazy" alt="" src="' + esc(x.img) + '">' : (IC[x.t] || '📰')) + '</div><div class="tx"><p data-a="go">' + esc(x.text) + '</p><small>' + esc(x.shop || '') + ' · ' + ago(x.at) + '</small>'
          + '<div class="ac"><button type="button" data-a="suka" class="' + (x.liked ? 'on' : '') + '">' + (x.liked ? '❤️' : '🤍') + ' ' + (x.likes || 'Suka') + '</button><button type="button" data-a="kongsi">↗ Kongsi</button>' + (x.v ? '<button type="button" data-a="ikut" class="' + (fol[x.v] ? 'on' : '') + '">' + (fol[x.v] ? '✓ Mengikuti' : '＋ Ikuti kedai') + '</button>' : '') + '</div></div></div>'; }).join('')
        + (all.length > 4 && !open ? '<button type="button" class="more" data-a="tog">Lihat ' + (all.length - 4) + ' berita lagi ›</button>' : '');
      all.forEach(function (x) { seen[x.id] = 1; }); first = false;
    }
    box.onclick = function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return; var a = b.dataset.a;
      if (a === 'tog') { open = !open; draw(); return; }
      var row = b.closest('.it'), x = row && all.filter(function (y) { return y.id === row.dataset.id; })[0]; if (!x) return;
      if (a === 'go') { location.href = link(x); return; }
      if (a === 'kongsi') { var u = new URL(link(x), location.href).href, t = W.MRKCopy ? MRKCopy.make('berita', { teks: x.text }).text : x.text + '\n\nBila sibuk, berita kedai berdekatan mudah terlepas. Bila baru tahu, mungkin sudah terlambat. Kita semua pernah begitu 😅\nDi MYRIDERKU, berita kedai tempatan dikumpulkan di satu tempat.\n👉 Lihat di sini:'; if (navigator.share) navigator.share({ title: 'MYRIDERKU', text: t, url: u }).catch(function () {}); else W.open('https://wa.me/?text=' + encodeURIComponent(t + ' ' + u), '_blank'); return; }
      b.disabled = true;
      if (a === 'suka') V.berita('suka', { id: x.id, on: !x.liked }).then(function (r) { x.liked = r.data.liked; x.likes = r.data.likes; draw(); }, function (er) { b.disabled = false; toast((er && er.message) || 'Tidak berjaya.'); });
      if (a === 'ikut') (V.social ? V.social('follow', { shop: x.v, on: !fol[x.v] }) : Promise.reject(new Error('Tidak tersedia'))).then(function (r) { fol[x.v] = r.data.following; toast(r.data.following ? '✓ Anda akan dimaklumkan bila kedai ini ada menu atau promosi baharu' : 'Berhenti mengikuti'); draw(); }, function (er) { b.disabled = false; toast((er && er.message) || 'Log masuk dahulu untuk mengikuti kedai.'); });
    };
    function load() {
      if (d.hidden) return; var g = null; try { g = JSON.parse(localStorage.getItem('rkb-geo') || 'null'); } catch (_) {}
      V.berita('list', g && g.length === 2 ? { lat: g[0], lng: g[1] } : {}).then(function (r) { var x = r && r.data; if (!x || !x.enabled) { box.style.display = 'none'; return; }
        var old = {}; all.forEach(function (y) { old[y.id] = 1; }); all = x.items || [];
        if (!first && all.some(function (y) { return !old[y.id]; })) toast('📰 Ada berita baharu di kawasan anda');
        draw(); }, function () {});
    }
    load(); setInterval(load, 90000);
  }

  /* 🏆 Raja Jemput — papan sebenar daripada pelayan (raja.js). Tiada hadiah wang; kedudukan, mahkota & lencana Pembuka Kawasan. */
  function raja(anchor, o) {
    o = o || {}; var R = o.kind === 'rider', U = R ? 'rider' : 'kedai', BID = R ? 'mhRjR' : 'mhRj', TID = BID + 'T';
    css(); var V = W.MYRIDERKU_V81; if (!anchor || !V || !V.rajaJemput) return;
    if (!d.getElementById('mhRjS')) { var st = d.createElement('style'); st.id = 'mhRjS'; st.textContent = ''
      + '@keyframes mhCrown{0%,100%{transform:rotate(-8deg) translateY(0)}50%{transform:rotate(8deg) translateY(-3px)}}'
      + '.mh-rj{margin:14px 16px 4px;border-radius:20px;overflow:hidden;background:linear-gradient(160deg,#2B0A10,#5B0F1B 60%,#7A1F0C);color:#fff;box-shadow:0 10px 26px rgba(91,15,27,.28)}'
      + '.mh-rj .h{padding:14px 15px 4px;display:flex;justify-content:space-between;align-items:flex-start;gap:8px}.mh-rj .h b{font-size:17px;font-weight:900}.mh-rj .h small{display:block;font-size:12px;color:#FBD5D5!important;margin-top:2px}'
      + '.mh-rj .tm{flex:none;background:rgba(0,0,0,.3);border-radius:10px;padding:5px 8px;font-size:11.5px;font-weight:800;color:#FDE047;text-align:center}'
      + '.mh-rj ol{list-style:none;margin:6px 0 0;padding:0 10px}.mh-rj li{display:flex;align-items:center;gap:10px;padding:8px 6px;border-bottom:1px solid rgba(255,255,255,.08)}'
      + '.mh-rj li .r{width:28px;height:28px;flex:none;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:13px;background:rgba(255,255,255,.12)}'
      + '.mh-rj li.g1 .r{background:#EAB308;color:#422006}.mh-rj li.g2 .r{background:#CBD5E1;color:#1E293B}.mh-rj li.g3 .r{background:#D97706;color:#fff}'
      + '.mh-rj li .cr{display:inline-block;animation:mhCrown 1.6s ease-in-out infinite}.mh-rj li .n{flex:1;min-width:0;font-weight:800;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mh-rj li .n i{font-style:normal;font-size:11px;font-weight:700;color:#FDE047;margin-left:5px}'
      + '.mh-rj li .p{font-weight:900;color:#FDE047;font-size:14px;white-space:nowrap}.mh-rj li.me{background:rgba(253,224,71,.12);border-radius:12px}'
      + '.mh-rj .me2{margin:10px 14px 0;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.08);font-size:13px;line-height:1.45}.mh-rj .me2 b{color:#FDE047}'
      + '.mh-rj .ct{display:flex;gap:8px;padding:12px 14px 15px}.mh-rj .ct a{flex:1;text-align:center;text-decoration:none;border-radius:99px;padding:11px 6px;font-weight:900;font-size:13px}'
      + '.mh-rj .ct a.a{background:#FDE047;color:#5B0F1B;box-shadow:0 4px 0 #CA8A04}.mh-rj .ct a.b{background:rgba(255,255,255,.12);color:#fff;border:1px solid rgba(255,255,255,.25)}'
      + '.mh-rj .em{padding:6px 16px 2px;font-size:13.5px;opacity:.92;line-height:1.5}'
      + '@media (prefers-reduced-motion:reduce){.mh-rj li .cr{animation:none!important}}';
      d.head.appendChild(st); }
    var box = d.getElementById(BID); if (!box) { box = d.createElement('div'); box.id = BID; box.className = 'mh-rj'; box.style.display = 'none'; anchor.insertAdjacentElement('afterend', box); }
    var wkEnd = 0;
    function left() { var s = Math.max(0, Math.floor((wkEnd - Date.now()) / 1000)), h = Math.floor(s / 3600); return h >= 24 ? Math.floor(h / 24) + ' hari ' + (h % 24) + ' jam' : h + ' jam ' + Math.floor(s % 3600 / 60) + ' min'; }
    V.rajaJemput(R ? 'boardRider' : 'board', {}).then(function (r) {
      var x = r && r.data; if (!x || !x.enabled) return;
      wkEnd = x.wk + 7 * 864e5; box.style.display = '';
      var me = x.me, rows = x.week || [];
      var meTxt = !me ? 'Log masuk untuk masuk perlumbaan.'
        : me.rank ? 'Anda <b>#' + me.rank + '</b> minggu ini · ' + me.week + ' ' + U + (me.rank > 1 && me.perlu ? ' · bawa <b>' + me.perlu + ' ' + U + ' lagi</b> untuk memintas #' + (me.rank - 1) : me.rank === 1 ? ' · 👑 <b>Anda Raja Jemput' + (R ? ' Rider' : '') + '!</b> Pertahankan takhta' : '')
        : 'Anda belum di papan. ' + (me.perlu ? 'Bawa <b>' + me.perlu + ' ' + U + '</b> untuk masuk 10 teratas!' : 'Bawa <b>1 ' + U + '</b> untuk menjadi Raja Jemput' + (R ? ' Rider' : '') + ' pertama!');
      if (R) meTxt += '<br><small>Rider dikira selepas KYC lulus &amp; ' + (x.syarat || 5) + ' penghantaran sebenar.</small>';
      if (me && me.pembuka && me.pembuka.length) meTxt += '<br>🚩 <b>Pembuka Kawasan</b>: ' + me.pembuka.map(esc).join(', ');
      box.innerHTML = '<div class="h"><div><b>' + (R ? '🛵 Raja Jemput Rider' : '🏆 Raja Jemput') + ' minggu ini</b><small>Siapa paling banyak membawa ' + (R ? 'rider aktif' : 'kedai aktif') + ' ke MYRIDERKU</small></div><div class="tm">⏳ Tamat<br><span id="' + TID + '">' + left() + '</span></div></div>'
        + (rows.length ? '<ol>' + rows.slice(0, 5).map(function (y) { return '<li class="g' + y.rank + (y.me ? ' me' : '') + '"><span class="r">' + (y.rank === 1 ? '<span class="cr">👑</span>' : y.rank) + '</span><span class="n">' + esc(y.n) + (y.me ? ' (anda)' : '') + (y.pembuka ? '<i>🚩×' + y.pembuka + '</i>' : '') + '</span><span class="p">' + y.week + ' ' + U + '</span></li>'; }).join('') + '</ol>'
          : '<div class="em">👑 Takhta masih kosong minggu ini! Orang pertama yang membawa ' + (R ? 'rider aktif' : 'kedai aktif') + ' terus menjadi <b>Raja Jemput' + (R ? ' Rider' : '') + '</b>.</div>')
        + '<div class="me2">' + meTxt + '</div>'
        + (R ? '<div class="ct"><a class="a" href="pembimbing.html">🛵 Jemput kawan jadi Rider</a></div>' : '<div class="ct"><a class="a" href="kedai-dicari.html">🔎 Cadang kedai</a><a class="b" href="pembimbing.html">🤝 Jemput pemilik kedai</a></div>');
      setInterval(function () { var t = d.getElementById(TID); if (t) t.textContent = left(); }, 60000);
    }, function () {});
  }

  /* ✨ Untuk Anda — suapan produk peribadi daripada pelayan (untuk.js). "+ Tambah" = satu tekan terus ke troli kedai.
     Hidup dengan DATA SEBENAR: kiraan masa Flash berdetik, baki stok, "terjual minggu ini", aktiviti pesanan terkini (tanpa nama). */
  var UA = { at: 0, data: null }, UAT = null;
  var FOOD = [[/nasi|rice|briyani|kerabu|lemak/i, '🍛'], [/mee|mi |kuey|laksa|bihun|noodle/i, '🍜'], [/ayam|chicken|goreng/i, '🍗'], [/burger/i, '🍔'], [/pizza/i, '🍕'], [/kek|cake|brownie|muffin|roti|bun/i, '🍰'], [/air|teh|kopi|jus|milo|drink|minum|sirap/i, '🧋'], [/ikan|fish|udang|sotong/i, '🐟'], [/sayur|salad/i, '🥗'], [/buah|fruit|kelapa|santan/i, '🥥'], [/satay|sate/i, '🍢'], [/ais|ice|cendol/i, '🍧']];
  var emo = function (n) { for (var i = 0; i < FOOD.length; i++) if (FOOD[i][0].test(n)) return FOOD[i][1]; return '🛍️'; };
  var hue = function (t) { var h = 0; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 360; return h; };
  var ago = function (t) { var m = Math.max(1, Math.round((Date.now() - t) / 60000)); return m < 60 ? m + ' min lalu' : Math.round(m / 60) + ' jam lalu'; };
  var cdT = function (end) { var s = Math.max(0, Math.floor((end - Date.now()) / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? (h < 10 ? '0' : '') + h + ':' : '') + (m < 10 ? '0' : '') + m + ':' + (x < 10 ? '0' : '') + x; };
  function untuk(anchor, o) {
    css(); o = o || {}; var V = W.MYRIDERKU_V81; if (!anchor || !V || !V.untukAnda) return;
    if (!d.getElementById('mhUaS')) { var st = d.createElement('style'); st.id = 'mhUaS'; st.textContent = ''
      + '@keyframes mhUp{from{opacity:0;transform:translateY(14px) scale(.98)}to{opacity:1;transform:none}}@keyframes mhShm{0%{background-position:-200% 0}100%{background-position:200% 0}}'
      + '@keyframes mhTk{0%{opacity:0;transform:translateY(100%)}12%,88%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-100%)}}@keyframes mhFly{0%{opacity:1;transform:translate(0,0) scale(1)}100%{opacity:0;transform:translate(0,-60px) scale(1.6)}}'
      + '@keyframes mhLive{0%,100%{opacity:1}50%{opacity:.35}}@keyframes mhGlow{0%,100%{box-shadow:0 3px 0 #9A3412,0 0 0 0 rgba(249,115,22,.55)}50%{box-shadow:0 3px 0 #9A3412,0 0 0 7px rgba(249,115,22,0)}}'
      + '.mh-ua{margin:16px 16px 6px}.mh-ua .h{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:2px 8px;margin-bottom:8px}.mh-ua .hp{margin:0 0 10px;padding:10px 12px;border-radius:14px;background:#FFF7F2;border:1px solid #FED7AA;font-size:13px;line-height:1.45;color:#7C2D12}.mh-ua .hp b{color:#9A3412}.mh-ua .h b{font-size:18px;font-weight:900;color:#101828}.mh-ua .h small{color:#667085;font-size:12px;text-align:right}'
      + '.mh-ua .tk{position:relative;height:34px;overflow:hidden;margin:0 0 10px;border-radius:12px;background:#FFF4ED;border:1px solid #FED7AA}.mh-ua .tk div{position:absolute;inset:0;display:flex;align-items:center;gap:6px;padding:0 10px;font-size:12.5px;color:#7C2D12;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;animation:mhTk 4s ease-in-out both}.mh-ua .tk i{font-style:normal;width:8px;height:8px;border-radius:50%;background:#16A34A;flex:none;animation:mhLive 1.2s infinite}.mh-ua .tk b{font-weight:800}'
      + '.mh-ua .g{display:grid;grid-template-columns:1fr 1fr;gap:10px}.mh-ua .c{background:#fff;border:1px solid #EAECF0;border-radius:16px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 4px 14px rgba(16,24,40,.06);cursor:pointer;position:relative;animation:mhUp .45s cubic-bezier(.2,.8,.2,1) both}'
      + '.mh-ua .im{position:relative;aspect-ratio:1/1;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;color:#fff;text-align:center}.mh-ua .im img{width:100%;height:100%;object-fit:cover;animation:mhKb 9s ease-in-out infinite}'
      + '.mh-ua .im .em{font-size:52px;line-height:1;filter:drop-shadow(0 4px 8px rgba(0,0,0,.2))}.mh-ua .im .nm{font-weight:900;font-size:13px;padding:6px 10px 0;text-shadow:0 1px 3px rgba(0,0,0,.3)}'
      + '.mh-ua span.mh-tgx{all:unset;position:absolute!important;top:8px;left:8px;z-index:2;display:inline-block!important;background:rgba(16,24,40,.72)!important;color:#fff!important;font-size:10.5px!important;font-weight:800!important;line-height:1.2!important;border-radius:99px!important;padding:4px 8px!important;max-width:calc(100% - 64px);box-sizing:border-box;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;backdrop-filter:blur(4px)}'
      + '.mh-ua span.mh-tgx.f{background:linear-gradient(135deg,#DC2626,#F97316)!important}.mh-ua span.mh-off{all:unset;position:absolute!important;top:8px;right:8px;z-index:2;background:#FDE047!important;color:#7C2D12!important;font-size:11.5px!important;font-weight:900!important;line-height:1!important;border-radius:8px!important;padding:5px 6px!important}'
      + '.mh-ua .fl{position:absolute;left:0;right:0;bottom:0;z-index:2;padding:6px 8px;background:linear-gradient(transparent,rgba(127,29,29,.92));color:#fff;font-size:11.5px;font-weight:800}.mh-ua .fl .bar{height:5px;border-radius:9px;background:rgba(255,255,255,.3);margin-top:4px;overflow:hidden}.mh-ua .fl .bar i{display:block;height:100%;background:linear-gradient(90deg,#FDE047,#F97316);border-radius:9px}'
      + '.mh-ua .bd{padding:9px 10px 10px;display:flex;flex-direction:column;gap:2px;flex:1}.mh-ua .bd b{font-size:13.5px;line-height:1.25;max-height:2.5em;overflow:hidden;color:#101828}.mh-ua .bd small{font-size:11.5px;color:#667085;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mh-ua .bd .so{color:#C2410C;font-weight:800}'
      + '.mh-ua .pr{display:flex;flex-direction:column;align-items:stretch;gap:6px;margin-top:auto;padding-top:6px}.mh-ua .pr .p{color:#DC2626;font-weight:900;font-size:15.5px;line-height:1.1}.mh-ua .pr s{display:block;color:#98A2B3;font-size:11px;font-weight:600}'
      + '.mh-ua .ad{position:relative;flex:none;width:100%;min-height:40px;text-align:center;border:0;border-radius:99px;background:linear-gradient(135deg,#DC2626,#F97316);color:#fff;font-weight:900;font-size:12.5px;padding:8px 11px;cursor:pointer;box-shadow:0 3px 0 #9A3412;font-family:inherit;animation:mhGlow 2.4s ease-in-out infinite}.mh-ua .ad:active{transform:translateY(2px);box-shadow:0 1px 0 #9A3412}.mh-ua .ad.ok{background:#16A34A;animation:none}'
      + '.mh-ua .ad .fly{position:absolute;left:50%;top:-6px;font-weight:900;color:#DC2626;animation:mhFly .6s ease-out forwards;pointer-events:none}'
      + '.mh-ua .sk{border-radius:16px;aspect-ratio:.72;background:linear-gradient(90deg,#F2F4F7 25%,#E4E7EC 37%,#F2F4F7 63%);background-size:400% 100%;animation:mhShm 1.3s ease infinite}'
      + '@media (prefers-reduced-motion:reduce){.mh-ua *{animation:none!important}}';
      d.head.appendChild(st); }
    var old = d.getElementById('mhUa'); if (old) old.remove();
    var box = d.createElement('div'); box.className = 'mh-ua'; box.id = 'mhUa';
    box.innerHTML = '<div class="h"><b>✨ Untuk Anda</b></div><div class="g"><div class="sk"></div><div class="sk"></div></div>';
    anchor.insertAdjacentElement(o.before ? 'beforebegin' : 'afterend', box);
    var go = function (x, add) { location.href = (o.shopUrl || 'customer-shop.html') + '?kedai=' + encodeURIComponent(x.v) + '&p=' + encodeURIComponent(x.id) + (add ? '&add=1' : ''); };
    var its = [], rec = [], ri = 0;
    function tick() {
      if (!d.body.contains(box)) { clearInterval(UAT); return; }
      box.querySelectorAll('[data-end]').forEach(function (e) { var end = +e.dataset.end; e.textContent = end > Date.now() ? cdT(end) : 'tamat'; });
      var t = box.querySelector('.tk'); if (t && rec.length && Math.floor(Date.now() / 1000) % 4 === 0) { var r = rec[ri++ % rec.length]; t.innerHTML = '<div><i></i>Seseorang baru pesan <b>' + esc(r.n) + '</b> di ' + esc(r.shop) + ' · ' + ago(r.at) + '</div>'; }
    }
    function draw(x) {
      if (!x || !x.enabled || !x.items || !x.items.length) { box.style.display = 'none'; return; }
      its = x.items.slice(0, o.max || 8); rec = x.recent || []; box.style.display = '';
      var HP = [
        ['Perut berbunyi?', 'Nak keluar beli, jalan sesak dan panas.', 'Lama-lama lapar, mood pun hilang.', 'Kita semua pernah begitu.', 'Kedai berhampiran sedia untuk anda — Rider MYRIDERKU hantar ke pintu.', 'Pilih satu, tekan + Tambah'],
        ['Tak tahu nak makan apa?', 'Skrol lama-lama, akhirnya tak jadi pesan.', 'Masa makan berlalu begitu sahaja.', 'Ramai juga rasa begitu setiap hari.', 'Ini pilihan ' + (x.personal ? 'ikut pesanan anda sebelum ini' : 'yang popular berhampiran') + '.', 'Tekan + Tambah, siap'],
        ['Nak jimat sikit hari ini?', 'Harga makan di luar makin naik.', 'Bajet bulanan cepat habis.', 'BOSS tak keseorangan.', 'Item bertanda Promosi dan diskaun ada di bawah.', 'Pilih yang berdiskaun, tekan + Tambah']];
      var hasOff = its.some(function (y) { return y.pct || y.was; }), hp = HP[hasOff ? new Date().getHours() % 3 : new Date().getHours() % 2];
      box.innerHTML = '<div class="h"><b>✨ Untuk Anda</b><small>' + (x.personal ? 'dipilih ikut pesanan anda' : 'pilihan popular berhampiran') + '</small></div>'
        + '<details class="hp"><summary style="list-style:none;cursor:pointer"><b>' + hp[0] + ' ›</b></summary>' + hp[1] + ' ' + hp[2] + ' ' + hp[3] + ' <b>' + hp[4] + '</b> 👉 <b>' + hp[5] + '</b></details>'
        + (rec.length ? '<div class="tk"><div><i></i>Seseorang baru pesan <b>' + esc(rec[0].n) + '</b> di ' + esc(rec[0].shop) + ' · ' + ago(rec[0].at) + '</div></div>' : '')
        + '<div class="g">' + its.map(function (y, i) {
          var f = y.end && y.end > Date.now(), tg = y.why && y.why[0], sub = [];
          if (y.sold7) sub.push('<span class="so">🔥 ' + y.sold7 + ' terjual minggu ini</span>'); else if (y.why && y.why[1]) sub.push(esc(y.why[1]));
          if (y.km != null && !/km|\bm\b/.test(sub.join(''))) sub.push('📍 ' + (y.km < 1 ? Math.round(y.km * 1000) + ' m' : y.km + ' km'));
          var h = hue(y.n), im = y.img ? '<img loading="lazy" alt="' + esc(y.n) + '" src="' + esc(y.img) + '">'
            : '<div style="position:absolute;inset:0;background:linear-gradient(135deg,hsl(' + h + ',85%,62%),hsl(' + ((h + 40) % 360) + ',80%,48%))"></div><span class="em" style="position:relative">' + emo(y.n) + '</span><span class="nm" style="position:relative">' + esc(y.n) + '</span>';
          var fl = f ? '<div class="fl">⏳ <span data-end="' + y.end + '">' + cdT(y.end) + '</span>' + (y.left != null ? ' · ' + (y.left <= 5 ? '🔥 Tinggal ' + y.left + '!' : 'baki ' + y.left) : '') + (y.left != null ? '<div class="bar"><i style="width:' + Math.max(8, Math.min(100, 100 - y.left * 8)) + '%"></i></div>' : '') + '</div>' : '';
          return '<div class="c mh-press" data-i="' + i + '" style="animation-delay:' + (i * 70) + 'ms"><div class="im" data-nk>' + im
            + (tg ? (tg = tg.replace(/Harga promosi/, 'Promosi'), '') + '<span class="mh-tgx' + (/Flash|promosi/.test(tg) ? ' f' : '') + '">' + esc(tg) + '</span>' : '') + (y.pct ? '<span class="mh-off">-' + y.pct + '%</span>' : '') + fl + '</div>'
            + '<div class="bd"><b>' + esc(y.n) + '</b><small>' + esc(y.shop) + '</small>' + (sub.length ? '<small>' + sub.join(' · ') + '</small>' : '')
            + '<div class="pr"><span class="p">' + rm(y.price) + (y.was ? '<s>' + rm(y.was) + '</s>' : '') + '</span><button type="button" class="ad" data-add="' + i + '">+ Tambah</button></div></div></div>'; }).join('') + '</div>';
      box.onclick = function (e) {
        var a = e.target.closest('[data-add]');
        if (a) { e.stopPropagation(); if (a.classList.contains('ok')) return; a.classList.add('ok'); a.innerHTML = '✓ Ditambah<span class="fly">+1</span>'; try { navigator.vibrate && navigator.vibrate(25); } catch (_) {} var y = its[+a.dataset.add]; setTimeout(function () { go(y, true); }, 450); return; }
        var c = e.target.closest('[data-i]'); if (c) go(its[+c.dataset.i], false);
      };
      clearInterval(UAT); UAT = setInterval(tick, 1000);
    }
    function load() {
      var g = null; try { g = JSON.parse(localStorage.getItem('rkb-geo') || 'null'); } catch (_) {}
      V.untukAnda('list', g && g.length === 2 ? { lat: g[0], lng: g[1] } : {}).then(function (r) { UA = { at: Date.now(), data: r && r.data }; if (d.body.contains(box)) draw(UA.data); }, function () { if (!UA.data) box.style.display = 'none'; });
    }
    if (UA.data && Date.now() - UA.at < 60000) draw(UA.data); else load();
    setTimeout(function rl() { if (!d.body.contains(box)) return; if (!d.hidden) load(); setTimeout(rl, 90000); }, 90000);   // segar senyap: stok & aktiviti sebenar
  }

  css(); press(d);
  W.MRKHidup = { grid: grid, search: search, promo: promo, live: live, berita: berita, raja: raja, untuk: untuk, css: css };
})();
