/* MYRIDERKU — Enjin Laci HP (Hook → Problem → Agitate → Relatable → Solution → CTA). Paparan sahaja; tiada data/backend.
   MRKLaciHP.pasang({
     id, pane: () => Element,                 // kawasan yang disusun
     letak: (wrap, pane) => void,             // di mana kumpulan laci diletakkan
     kump: [{ k, ik, t }],
     baris: [{ q: () => Element, k, ik, t, hook, par, st: el => ({ t, on }), pautan: true }]
   })
   • Kad asal DIPINDAHKAN (bukan disalin) ke dalam laci → skrip asal terus berfungsi.
   • pautan:true → baris satu-tekan yang memanggil klik elemen asal (elemen asal disembunyikan).
   • Baris tertutup = Hook (atau status bila AKTIF); atas laci = Problem→Agitate→Relatable; isi = Solution; butang = CTA.
   • Elemen yang disembunyikan oleh suis/skripnya → lacinya turut tersembunyi. Laci yang dibuka diingat. */
(function (g) {
  'use strict';
  function css() {
    if (document.getElementById('lvCss')) return;
    var s = document.createElement('style'); s.id = 'lvCss';
    s.textContent = '.lv-g{margin:14px 0 0}.lv-gh{display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:0 4px 6px}.lv-gh b{font-size:15px;font-weight:800;color:#101828}.lv-gh small{color:#667085;font-size:12px}html[data-theme="dark"] .lv-gh b{color:#F2F4F7}html[data-theme="dark"] .lv-gh small{color:#98A2B3}'
      + '.lv-box{background:#fff;border:1px solid #EAECF0;border-radius:18px;overflow:hidden;box-shadow:0 1px 2px rgba(16,24,40,.04)}'
      + '.lv-box>.lv{display:block;border-top:1px solid #F2F4F7}.lv-box>.lv:first-child{border-top:0}.lv[hidden]{display:none!important}'
      + '.lv>summary,.lv-a>.lv-s{list-style:none;display:flex;align-items:center;gap:12px;padding:14px 16px;cursor:pointer;-webkit-tap-highlight-color:transparent;color:inherit}.lv>summary::-webkit-details-marker{display:none}'
      + '.lv-ik{flex:none;width:38px;height:38px;border-radius:12px;background:#FFF1EC;display:flex;align-items:center;justify-content:center;font-size:19px}'
      + '.lv-tx{flex:1;min-width:0}.lv-tx b{display:block;font-size:15px;font-weight:700;color:#101828;line-height:1.25}.lv-tx small{display:block;font-size:12.5px;color:#667085;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.lv-on{flex:none;font-size:11px;font-weight:800;letter-spacing:.04em;color:#067647;background:#ECFDF3;border:1px solid #ABEFC6;border-radius:999px;padding:3px 8px}'
      + '.lv-ch{flex:none;color:#98A2B3;font-size:20px;transition:transform .2s}.lv[open]>summary .lv-ch{transform:rotate(90deg)}'
      + '.lv-b{padding:0 16px 16px}'
      + 'html body .lv-b .card,html body .lv-b .card.mp-v,html body.role-vendor .lv-b .card,html body.role-rider .lv-b .card{margin:0!important;padding:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;background:transparent!important}'
      + 'html body .lv-b label:has(>input[type=checkbox]){display:flex!important;align-items:center!important;justify-content:flex-start!important;gap:10px!important;text-align:left!important}'
      + 'html body .lv-b input[type=checkbox]{width:22px!important;height:22px!important;min-width:22px!important;flex:none!important;margin:0!important;accent-color:#DC2626}'
      + 'html body .lv-b summary.bj-add,html body .lv-b button.bj-add{color:#fff!important;background:#14213d!important}'
      + '.lv-par{font-size:13px;line-height:1.55;color:#475467;background:#FFF7F2;border-left:3px solid #F97316;border-radius:10px;padding:9px 11px;margin:0 0 12px}'
      + '.lv-b .lv-h{display:none!important}.lv-hid{display:none!important}';
    document.head.appendChild(s);
  }
  function pasang(C) {
    css();
    var KEY = 'mrk-lv-' + C.id, buka = [], D = [], wrap = null, P = null;
    try { buka = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) {}
    var simpan = function () { try { localStorage.setItem(KEY, JSON.stringify(buka.slice(-6))); } catch (e) {} };
    function bina() {
      P = C.pane(); if (!P) return false; if (wrap && P.contains(wrap)) return true;
      wrap = document.createElement('div'); wrap.className = 'lv-wrap'; wrap.dataset.lv = C.id;
      C.kump.forEach(function (k) {
        var s = document.createElement('div'); s.className = 'lv-g'; s.dataset.g = k.k; s.hidden = true;
        s.innerHTML = '<div class="lv-gh"><b>' + k.ik + ' ' + k.t + '</b><small></small></div><div class="lv-box"></div>';
        k.el = s; wrap.appendChild(s);
      });
      C.letak(wrap, P); return true;
    }
    function baris(r, i) {
      var el = null; try { el = r.q(); } catch (e) {}
      if (!el || el === (D[i] && D[i].el)) return;
      if (el.closest && el.closest('.lv-wrap') && !(D[i] && D[i].el === el) && !el.closest('[data-lv="' + C.id + '"]')) return;
      var k = C.kump.filter(function (x) { return x.k === r.k; })[0], d, kepala = '<span class="lv-ik">' + r.ik + '</span><span class="lv-tx"><b>' + r.t + '</b><small></small></span><span class="lv-ch">›</span>';
      if (r.pautan) {
        d = document.createElement('div'); d.className = 'lv lv-a'; d.setAttribute('role', 'button'); d.tabIndex = 0;
        d.innerHTML = '<div class="lv-s">' + kepala + '</div>';
        var go = function () { var t = D[i] && D[i].el; if (!t) return; var a = t.matches('a,button,[onclick]') ? t : (t.querySelector('a[href],button') || t); a.click(); };
        d.onclick = go; d.onkeydown = function (e) { if (e.key === 'Enter') go(); };
        el.classList.add('lv-hid');
      } else {
        d = document.createElement('details'); d.className = 'lv';
        d.innerHTML = '<summary>' + kepala + '</summary><div class="lv-b">' + (r.par ? '<div class="lv-par"></div>' : '') + '</div>';
        if (r.par) d.querySelector('.lv-par').textContent = r.par;
        d.querySelector('.lv-b').appendChild(el);
        var key = r.t; if (buka.indexOf(key) >= 0) d.open = true;
        d.addEventListener('toggle', function () { buka = buka.filter(function (x) { return x !== key; }); if (d.open) buka.push(key); simpan(); kemas(); });
      }
      d.dataset.i = i;
      if (D[i] && D[i].d && D[i].d.parentNode) D[i].d.parentNode.removeChild(D[i].d);
      D[i] = { el: el, d: d, r: r, k: k };
      var box = k.el.querySelector('.lv-box'), sel = null;
      Array.prototype.some.call(box.children, function (c) { if (+c.dataset.i > i) { sel = c; return true; } });
      box.insertBefore(d, sel);
    }
    function nampak(o) {
      var el = o.el; if (!el || !el.isConnected || el.hidden || el.classList.contains('hide') || el.style.display === 'none') return false;
      if (o.r.pautan) return true;
      return !!el.innerHTML.trim() && el.style.display !== 'none';
    }
    var tm = 0;
    function kemas() {
      clearTimeout(tm);
      tm = setTimeout(function () {
        C.kump.forEach(function (k) { k.n = 0; k.on = 0; });
        D.forEach(function (o) {
          if (!o) return; var v = nampak(o); if (o.d.hidden !== !v) o.d.hidden = !v; if (!v) return; o.k.n++;
          if (!o.r.pautan && !o.r.kekalH) { var c = o.el.classList.contains('card') ? o.el : (o.el.querySelector('.card') || o.el), h = c.querySelector(':scope > h3, :scope > h2, :scope > .big:first-child, :scope > .kp-h') || (c.classList.contains('mpc-card') ? c.querySelector(':scope > b:first-child') : null); if (h && !h.classList.contains('lv-h')) h.classList.add('lv-h'); }
          var s = {}; try { s = (o.r.st && o.r.st(o.el)) || {}; } catch (e) {}
          var sm = o.d.querySelector('.lv-tx small'), nt = s.on ? s.t : (o.r.hook || s.t || ''); if (sm.textContent !== nt) sm.textContent = nt;
          var b = o.d.querySelector('.lv-on');
          if (s.on && !b) { b = document.createElement('span'); b.className = 'lv-on'; b.textContent = s.lab || 'AKTIF'; o.d.querySelector('.lv-ch').before(b); }
          if (!s.on && b) b.remove(); if (s.on) o.k.on++;
        });
        C.kump.forEach(function (k) { if (!k.el) return; if (k.el.hidden !== !k.n) k.el.hidden = !k.n; var gs = k.el.querySelector('.lv-gh small'), gt = k.on ? k.on + ' aktif' : ''; if (gs.textContent !== gt) gs.textContent = gt; });
      }, 120);
    }
    var hashDone = '';
    function bukaHash() { /* pautan #id ke kad dalam laci → buka laci & skrol */
      var id = (location.hash || '').slice(1); if (!id || id === hashDone) return;
      var t = document.getElementById(id), d = t && t.closest('details.lv'); if (!d || !wrap || !wrap.contains(d)) return;
      hashDone = id; d.open = true; [80, 700, 1800].forEach(function (ms) { setTimeout(function () { var y = t.getBoundingClientRect().top; if (Math.abs(y) > 40) t.scrollIntoView({ block: 'start' }); }, ms); });
    }
    function imbas() { if (!bina()) return; C.baris.forEach(baris); kemas(); bukaHash(); }
    window.addEventListener('hashchange', function () { hashDone = ''; bukaHash(); });
    imbas();
    var mo = new MutationObserver(function () { imbas(); });
    var lihat = function () { var p = C.pane(); if (p) mo.observe(p, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] }); };
    lihat(); document.addEventListener('change', kemas, true);
    var n = 0, t = setInterval(function () { imbas(); lihat(); if (++n > 30) clearInterval(t); }, 1500);
    return { imbas: imbas };
  }
  g.MRKLaciHP = { pasang: pasang };
})(window);
