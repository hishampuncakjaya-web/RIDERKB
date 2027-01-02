/* ✨ PAPARAN RINGKAS — halaman Tempah Customer (suis homeRingkas, lalai MATI).
   Kad promosi besar (Jana pendapatan, Raja Jemput, Berita, Untuk Anda, Komuniti, Flash) disorok dan digabung
   menjadi SATU jalur kecil yang berputar. Tekan → kad asal dibuka dalam laci bawah (elemen asal yang sama, fungsi kekal).
   Kad jemputan hanya dipaparkan selepas pengguna pernah membuat tempahan. ✕ = sorok jalur 7 hari.
   Paparan sahaja: tiada data, wang, harga atau aliran pesanan disentuh. Matikan suis → paparan lama kembali. */
(function () {
  'use strict';
  var d = document, W = window, KEY = 'mrk_ringkas_x', DAY = 864e5;
  var ITEMS = [   // [pemilih, ikon, label, jemputan?]
    ['#jnLink', '📈', 'Jana pendapatan dengan MYRIDERKU', true],
    ['#mhRj', '👑', 'Raja Jemput minggu ini', true],
    ['#mhRjR', '🛵', 'Jemput kawan jadi Rider', true],
    ['.mh-strip', '⚡', 'Flash Sale sedang berlangsung', false],
    ['#mhUa', '✨', 'Pilihan untuk anda', false],
    ['#mhBr', '📰', 'Berita terkini MYRIDERKU', false],
    ['#proKom', '👥', 'Komuniti MYRIDERKU', false]
  ];
  var ff = function () {
    try { var c = JSON.parse(sessionStorage.getItem('mrk_ff') || 'null'); if (c && Date.now() - c.at < 600000) return Promise.resolve(c.f || {}); } catch (e) {}
    var V = W.MYRIDERKU_V81; if (!V || !V.featureFlags) return Promise.resolve({});
    return V.featureFlags().then(function (r) { var f = (r && r.data && r.data.flags) || {}; try { sessionStorage.setItem('mrk_ff', JSON.stringify({ at: Date.now(), f: f })); } catch (e) {} return f; }).catch(function () { return {}; });
  };
  var pernahTempah = function () { var a = d.getElementById('again'); return !!(a && a.textContent.trim()); };

  function css() {
    if (d.getElementById('rkS')) return;
    var s = d.createElement('style'); s.id = 'rkS';
    s.textContent = 'body.ringkas #jnLink,body.ringkas #mhRj,body.ringkas #mhRjR,body.ringkas .mh-strip,body.ringkas #mhUa,body.ringkas #mhBr,body.ringkas #proKom{display:none!important}'
      + 'body.ringkas #rkSheet #jnLink,body.ringkas #rkSheet #mhRj,body.ringkas #rkSheet #mhRjR,body.ringkas #rkSheet .mh-strip,body.ringkas #rkSheet #mhUa,body.ringkas #rkSheet #mhBr,body.ringkas #rkSheet #proKom{display:block!important}'
      + '#rkBar{margin:10px 16px 0;display:flex;align-items:center;gap:8px;background:#fff;border:1px solid #F1E4D8;border-radius:14px;padding:8px 8px 8px 12px;box-shadow:0 1px 2px rgba(16,24,40,.04)}'
      + '#rkBar .rk-t{flex:1;min-width:0;overflow:hidden;height:22px;position:relative;cursor:pointer}'
      + '#rkBar .rk-i{position:absolute;inset:0;display:flex;align-items:center;gap:8px;font-weight:700;font-size:14px;color:#13213C;white-space:nowrap;transition:transform .4s,opacity .4s}'
      + '#rkBar .rk-i span:last-child{overflow:hidden;text-overflow:ellipsis}#rkBar .rk-i.out{transform:translateY(-100%);opacity:0}#rkBar .rk-i.in{transform:translateY(100%);opacity:0}'
      + '#rkBar .rk-g{border:0;background:#FFF1E8;color:#C2410C;font-weight:800;border-radius:10px;padding:6px 10px;font-size:13px}'
      + '#rkBar .rk-x{border:0;background:transparent;color:#98A2B3;font-size:16px;padding:4px 6px}#rkBar .rk-d{font-size:11px;color:#98A2B3;min-width:28px;text-align:center}'
      + '#rkBg{position:fixed;inset:0;background:rgba(16,24,40,.45);z-index:9998;opacity:0;transition:opacity .25s}#rkBg.on{opacity:1}'
      + '#rkSheet{position:fixed;left:0;right:0;bottom:0;max-height:82vh;overflow:auto;background:#F8F9FB;border-radius:20px 20px 0 0;z-index:9999;padding:10px 0 18px;transform:translateY(100%);transition:transform .3s}'
      + '#rkSheet.on{transform:none}#rkSheet .rk-h{display:flex;justify-content:space-between;align-items:center;padding:4px 16px 8px;font-weight:800;color:#13213C}#rkSheet .rk-h button{border:0;background:#EEF0F4;border-radius:10px;padding:6px 10px;font-weight:700}';
    d.head.appendChild(s);
  }

  function aktif() {   // item yang benar-benar wujud & ada kandungan (tiada data rekaan)
    var jp = pernahTempah();
    return ITEMS.map(function (x) { var el = d.querySelector(x[0]); return el && el.innerHTML.trim() && (!x[3] || jp) ? { el: el, ic: x[1], lb: x[2] } : null; }).filter(Boolean);
  }

  var L = [], I = 0, timer = null, bar = null;
  function draw(anim) {
    if (!bar) return;
    if (!L.length) { bar.style.display = 'none'; return; }
    bar.style.display = ''; I = I % L.length;
    var t = bar.querySelector('.rk-t'), old = t.querySelector('.rk-i'), n = d.createElement('div');
    n.className = 'rk-i' + (anim && old ? ' in' : ''); n.innerHTML = '<span>' + L[I].ic + '</span><span></span>'; n.lastChild.textContent = L[I].lb;
    t.appendChild(n);
    if (anim && old) { requestAnimationFrame(function () { old.classList.add('out'); n.classList.remove('in'); }); setTimeout(function () { if (old.parentNode) old.remove(); }, 450); }
    else if (old) old.remove();
    bar.querySelector('.rk-d').textContent = L.length > 1 ? (I + 1) + '/' + L.length : '';
  }
  function putar() { clearInterval(timer); if (L.length > 1) timer = setInterval(function () { if (!d.hidden && !d.getElementById('rkSheet')) { I++; draw(true); } }, 5000); }

  function buka(it) {   // pindahkan elemen asal ke laci (fungsi & kemas kini langsung kekal), pulangkan semasa tutup
    var ph = d.createComment('rk'), bg = d.createElement('div'), sh = d.createElement('div');
    it.el.parentNode.insertBefore(ph, it.el);
    bg.id = 'rkBg'; sh.id = 'rkSheet'; sh.setAttribute('role', 'dialog');
    sh.innerHTML = '<div class="rk-h"><span></span><button type="button">Tutup ✕</button></div>'; sh.querySelector('.rk-h span').textContent = it.ic + ' ' + it.lb;
    sh.appendChild(it.el); d.body.appendChild(bg); d.body.appendChild(sh);
    requestAnimationFrame(function () { bg.classList.add('on'); sh.classList.add('on'); });
    var tutup = function () { sh.classList.remove('on'); bg.classList.remove('on'); setTimeout(function () { if (ph.parentNode) ph.parentNode.replaceChild(it.el, ph); sh.remove(); bg.remove(); }, 300); W.removeEventListener('popstate', tutup); };
    bg.onclick = tutup; sh.querySelector('.rk-h button').onclick = function () { if (history.state && history.state.rk) history.back(); else tutup(); };
    try { history.pushState({ rk: 1 }, ''); W.addEventListener('popstate', tutup); } catch (e) {}
  }

  function mula() {
    if (d.body.classList.contains('fokus')) return;   // pautan tempahan pantas: mod fokus sedia ada diutamakan
    var g = d.getElementById('proGrid'); if (!g) return;
    css(); d.body.classList.add('ringkas');
    var x = +localStorage.getItem(KEY) || 0, sorok = Date.now() - x < 7 * DAY;
    bar = d.createElement('div'); bar.id = 'rkBar'; bar.style.display = 'none';
    bar.innerHTML = '<div class="rk-t" role="button" tabindex="0" aria-label="Buka"></div><span class="rk-d"></span><button type="button" class="rk-g">Lihat ›</button><button type="button" class="rk-x" aria-label="Sorok 7 hari">✕</button>';
    g.insertAdjacentElement('afterend', bar);
    var go = function () { if (L[I]) buka(L[I]); };
    bar.querySelector('.rk-t').onclick = go; bar.querySelector('.rk-g').onclick = go;
    bar.querySelector('.rk-x').onclick = function () { localStorage.setItem(KEY, String(Date.now())); bar.remove(); bar = null; clearInterval(timer); };
    var sx = 0; bar.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    bar.addEventListener('touchend', function (e) { var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40 && L.length > 1) { I = (I + (dx < 0 ? 1 : L.length - 1)) % L.length; draw(true); putar(); } }, { passive: true });
    if (sorok) { bar.remove(); bar = null; return; }   // kad tetap disorok; jalur ditutup pengguna (7 hari)
    var sig = '', kemas = function () { var N = aktif(), s2 = N.map(function (z) { return z.lb; }).join('|'); if (s2 === sig) return; sig = s2;   // lukis semula hanya bila senarai berubah
      var cur = L[I] && L[I].el; L = N; var j = cur ? L.findIndex(function (z) { return z.el === cur; }) : -1; I = j >= 0 ? j : 0; draw(false); putar(); };
    var tm = null, ob = new MutationObserver(function (ms) { if (d.getElementById('rkSheet') || !bar || ms.every(function (m) { return bar.contains(m.target); })) return; clearTimeout(tm); tm = setTimeout(kemas, 400); });
    ob.observe(g.parentNode, { childList: true, subtree: true });
    kemas(); setTimeout(kemas, 3000);
  }

  var cuba = function (n) { if (!W.MYRIDERKU_V81) { if (n < 20) setTimeout(function () { cuba(n + 1); }, 300); return; } ff().then(function (f) { if (f.homeRingkas) mula(); }); };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', function () { cuba(0); }); else cuba(0);
})();
