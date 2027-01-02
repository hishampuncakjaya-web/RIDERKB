/* Hebahan Admin dalam app (Rider / Vendor / Customer).
   MRKHebahan.start(role, anchorEl) — papar hebahan aktif daripada Admin di atas anchorEl. Butang "Faham" menutupnya
   (direkod di pelayan supaya tidak muncul lagi pada peranti lain). Tiada data dipaparkan jika tiada hebahan. */
(function (g) {
  'use strict';
  var d = g.document, started = {};
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var call = function (op, x) { var v = g.MYRIDERKU_V81; if (!v || !v.hebahan) return Promise.reject(new Error('API belum dimuat')); return v.hebahan(op, x || {}).then(function (r) { return r.data || {}; }); };
  function css() {
    if (d.getElementById('mhbCss')) return;
    var s = d.createElement('style'); s.id = 'mhbCss';
    s.textContent = '.mhb{margin:12px 0;display:grid;gap:10px}.mhb-c{position:relative;border-radius:18px;padding:12px 104px 12px 12px;background:linear-gradient(135deg,#4A0B13,#22050A);color:#fff;box-shadow:0 10px 24px rgba(74,11,19,.18);border:1px solid rgba(233,185,73,.35)}'
      + '.mhb-k{display:flex;align-items:center;gap:6px;font:800 11px/1 Inter,system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#E9B949!important}'
      + '.mhb-c summary{list-style:none;display:flex;align-items:center;gap:10px;min-height:40px;cursor:pointer}.mhb-c summary::-webkit-details-marker{display:none}.mhb-i{flex:none;font-size:22px}.mhb-h{flex:1;min-width:0}.mhb-h b{display:block;margin-top:4px;font:800 14.5px/1.3 Inter,system-ui,sans-serif;color:#fff!important}.mhb-h b:after{content:" ›"}.mhb-c details[open] .mhb-h b:after{content:""}.mhb-c p{margin:10px -92px 0 0;font:500 13.5px/1.5 Inter,system-ui,sans-serif;color:rgba(255,255,255,.9)!important;white-space:pre-line;overflow-wrap:anywhere}'
      + '.mhb-a.ak{position:absolute;top:12px;right:12px;margin:0}.mhb-a{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}.mhb-a.ak{margin-top:0}.mhb-a a,.mhb-a button{min-height:40px;border-radius:12px;padding:0 14px;font:800 13px Inter,system-ui,sans-serif;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;text-decoration:none;border:0}'
      + 'html body .mhb-a .go{background:#E9B949!important;color:#22050A!important}html body .mhb-a .ok{background:rgba(255,255,255,.12)!important;color:#fff!important;border:1px solid rgba(255,255,255,.3)!important}';
    d.head.appendChild(s);
  }
  function when(t) { try { return new Date(t).toLocaleDateString('ms-MY', { day: 'numeric', month: 'short' }); } catch (_) { return ''; } }
  function render(box, items) {
    if (!items.length) { box.remove(); return; }
    box.innerHTML = items.map(function (it) {
      return '<div class="mhb-c" data-hid="' + esc(it.id) + '"><details><summary><span class="mhb-i">📣</span><span class="mhb-h"><span class="mhb-k">Hebahan · ' + esc(when(it.at)) + '</span><b>' + esc(it.title) + '</b></span></summary><p>' + esc(it.body) + '</p>'
        + (it.url ? '<div class="mhb-a"><a class="go" href="' + esc(it.url) + '">Buka</a></div>' : '') + '</details><div class="mhb-a ak"><button type="button" class="ok" data-hok="' + esc(it.id) + '">Faham ✓</button></div></div>';
    }).join('');
  }
  function authOf(role) {
    try { if (g.firebase && g.firebase.apps && g.firebase.apps.some(function (x) { return x.name === role; })) return g.firebase.app(role).auth(); } catch (_) {}
    try { if (g.RKB && g.RKB.auth) return g.RKB.auth; } catch (_) {}
    try { return g.firebase.auth(); } catch (_) { return null; }
  }
  /* Tunggu pengguna log masuk dahulu (menu app mungkin dilukis sebelum log masuk). */
  function start(role, anchor) {
    if (!anchor || started[role]) return; started[role] = true;
    var a = authOf(role);
    if (a && !a.currentUser) { var off = a.onAuthStateChanged(function (u) { if (!u) return; try { off(); } catch (_) {} load(role, anchor); }); return; }
    load(role, anchor);
  }
  function load(role, anchor) {
    css();
    call('inbox', { as: role }).then(function (r) {
      var items = (r && r.items) || []; if (!items.length || !anchor.parentNode) return;
      var box = d.createElement('div'); box.className = 'mhb'; box.id = 'mrkHebahan';
      anchor.parentNode.insertBefore(box, anchor); render(box, items);
      /* Bunyi "Mesej & hebahan MYRIDERKU" sekali bagi setiap hebahan baharu (id disimpan dalam telefon ini). */
      try { var seen = JSON.parse(localStorage.getItem('mrkHbSeen') || '[]'), nw = items.filter(function (x) { return seen.indexOf(x.id) < 0; });
        if (nw.length) { localStorage.setItem('mrkHbSeen', JSON.stringify(seen.concat(nw.map(function (x) { return x.id; })).slice(-50)));
          if (g.RKB && g.RKB.beep) g.RKB.beep({ kind: 'msg', title: '📣 Hebahan MYRIDERKU', body: String(nw[0].title || '').slice(0, 100), tag: 'hebahan' }); } } catch (_) {}
      box.onclick = function (e) {
        var b = e.target.closest('[data-hok]'); if (!b) return; var id = b.dataset.hok;
        items = items.filter(function (x) { return x.id !== id; }); render(box, items);
        call('dismiss', { id: id }).catch(function () {});
      };
    }).catch(function () { started[role] = false; });
  }
  g.MRKHebahan = { start: start };
})(window);
