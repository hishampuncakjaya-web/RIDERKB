/* MRKAlert — pop up SKRIN PENUH untuk perkara penting (pesanan baharu, status pesanan, mesej Admin).
   Dikongsi Vendor, Customer dan Admin. Rider guna #job sedia ada.
   - Menutup seluruh skrin di atas semua paparan lain; tidak boleh terlepas pandang.
   - Beberapa amaran dibariskan (satu demi satu); id sama tidak dipaparkan dua kali.
   - Butang utama memanggil fungsi sebenar app (tiada logik baharu di sini); "Tutup" hanya menutup pop up.
   MRKAlert.show({ id, tone:'new'|'ok'|'warn'|'bad'|'info', icon, kicker, title, sub, rows:[[kiri,kanan]], chips:[..],
                   amount, amountLabel, note, primary:{label,fn}, secondary:{label,fn}, close:'Tutup', vibrate:true, beep:true }) */
(function () {
  'use strict';
  if (window.MRKAlert) return;
  var Q = [], cur = null, seen = {}, el = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var TONE = { 'new': ['#B3122E', '#F2542D'], ok: ['#0E7A43', '#22B573'], warn: ['#A35A00', '#F0A020'], bad: ['#7A0E1E', '#C8283C'], info: ['#13233F', '#2F5D9E'] };
  function css() {
    if (document.getElementById('mrkAlertCss')) return;
    var s = document.createElement('style'); s.id = 'mrkAlertCss';
    s.textContent =
      '#mrkAlert{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;background:#fff;font-family:inherit;color:#13233F;animation:mrkaIn .22s ease-out}' +
      '#mrkAlert.hide{display:none}' +
      '#mrkAlert .mka-top{flex:1 0 auto;display:flex;flex-direction:column;justify-content:center;padding:calc(env(safe-area-inset-top,0px) + 26px) 22px 26px;color:#fff;text-align:center;position:relative}' +
      '#mrkAlert .mka-ic{width:96px;height:96px;margin:4px auto 12px;border-radius:50%;background:rgba(255,255,255,.18);display:flex;align-items:center;justify-content:center;font-size:52px;animation:mrkaPulse 1.2s ease-in-out infinite}' +
      '#mrkAlert .mka-k{font-size:13px;letter-spacing:.14em;font-weight:800;opacity:.9;text-transform:uppercase}' +
      '#mrkAlert .mka-t{font-size:28px;font-weight:900;line-height:1.15;margin-top:6px}' +
      '#mrkAlert .mka-s{font-size:16px;margin-top:8px;opacity:.95;line-height:1.4}' +
      '#mrkAlert .mka-n{position:absolute;top:calc(env(safe-area-inset-top,0px) + 12px);right:14px;background:rgba(0,0,0,.28);border-radius:99px;padding:4px 10px;font-size:12px;font-weight:800}' +
      '#mrkAlert .mka-b{flex:0 1 auto;max-height:58vh;overflow:auto;padding:18px 20px 8px}' + '#mrkAlert .mka-b:empty{display:none}' +
      '#mrkAlert .mka-ch{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-bottom:14px}' +
      '#mrkAlert .mka-ch span{background:#F2F4F8;border:1px solid #E1E5EE;border-radius:99px;padding:6px 12px;font-size:14px;font-weight:700}' +
      '#mrkAlert .mka-r{display:flex;justify-content:space-between;gap:12px;padding:10px 2px;border-bottom:1px solid #EEF0F4;font-size:17px}' +
      '#mrkAlert .mka-r span:last-child{font-weight:700;white-space:nowrap}' +
      '#mrkAlert .mka-al{text-align:center;font-size:13px;font-weight:800;opacity:.7;margin-top:14px;text-transform:uppercase;letter-spacing:.04em}' +
      '#mrkAlert .mka-al+.mka-a{margin-top:2px}' +
      '#mrkAlert .mka-a{text-align:center;font-size:40px;font-weight:900;margin:16px 0 4px}' +
      '#mrkAlert .mka-no{background:#FFF7E0;border:2px solid #F0C64A;border-radius:14px;padding:12px 14px;font-size:15px;font-weight:600;margin-top:12px;line-height:1.45}' +
      '#mrkAlert .mka-f{padding:12px 18px calc(env(safe-area-inset-bottom,0px) + 16px);display:grid;gap:10px;background:#fff;box-shadow:0 -6px 20px rgba(19,35,63,.08)}' +
      '#mrkAlert .mka-f button{min-height:60px;border-radius:16px;border:0;font-size:19px;font-weight:800;cursor:pointer;font-family:inherit}' +
      '#mrkAlert .mka-p{color:#fff}' +
      '#mrkAlert .mka-2{background:#F2F4F8;color:#13233F;border:1px solid #D9DEE8 !important}' +
      '#mrkAlert .mka-c{background:transparent;color:#5B6478;min-height:44px !important;font-size:16px !important}' +
      '@keyframes mrkaIn{from{opacity:0;transform:scale(1.03)}to{opacity:1;transform:none}}' +
      '@keyframes mrkaPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.09)}}' +
      '@media (prefers-reduced-motion:reduce){#mrkAlert,#mrkAlert .mka-ic{animation:none}}';
    document.head.appendChild(s);
  }
  function box() {
    if (el && document.body.contains(el)) return el;
    css(); el = document.createElement('div'); el.id = 'mrkAlert'; el.className = 'hide';
    el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-modal', 'true');
    document.body.appendChild(el); return el;
  }
  function done(fn) {
    var a = cur; cur = null; if (el) el.classList.add('hide'); document.documentElement.style.overflow = '';
    try { if (fn) fn(a); } catch (e) { console.warn('MRKAlert', e); }
    setTimeout(next, 120);
  }
  function next() {
    if (cur || !Q.length) return;
    cur = Q.shift(); var a = cur, e = box(), t = TONE[a.tone] || TONE['new'];
    var h = '<div class="mka-top" style="background:linear-gradient(160deg,' + t[0] + ',' + t[1] + ')">' +
      (Q.length ? '<div class="mka-n">+' + Q.length + ' lagi</div>' : '') +
      '<div class="mka-ic" aria-hidden="true">' + esc(a.icon || '🔔') + '</div>' +
      (a.kicker ? '<div class="mka-k">' + esc(a.kicker) + '</div>' : '') +
      '<div class="mka-t">' + esc(a.title || '') + '</div>' +
      (a.sub ? '<div class="mka-s">' + esc(a.sub) + '</div>' : '') + '</div><div class="mka-b">';
    if (a.chips && a.chips.length) h += '<div class="mka-ch">' + a.chips.filter(Boolean).map(function (c) { return '<span>' + esc(c) + '</span>'; }).join('') + '</div>';
    if (a.amount) h += (a.amountLabel ? '<div class="mka-al">' + esc(a.amountLabel) + '</div>' : '') + '<div class="mka-a">' + esc(a.amount) + '</div>';
    (a.rows || []).forEach(function (r) { h += '<div class="mka-r"><span>' + esc(r[0]) + '</span><span>' + esc(r[1] == null ? '' : r[1]) + '</span></div>'; });
    if (a.note) h += '<div class="mka-no">' + esc(a.note) + '</div>';
    h += '</div><div class="mka-f">';
    if (a.primary) h += '<button type="button" class="mka-p" data-k="p" style="background:' + t[0] + '">' + esc(a.primary.label) + '</button>';
    if (a.secondary) h += '<button type="button" class="mka-2" data-k="s">' + esc(a.secondary.label) + '</button>';
    h += a.primary ? '<button type="button" class="mka-c" data-k="c">' + esc(a.close || 'Tutup') + '</button></div>'
                   : '<button type="button" class="mka-p" data-k="c" style="background:' + t[0] + '">' + esc(a.close || 'OK') + '</button></div>';
    e.innerHTML = h; e.classList.remove('hide'); document.documentElement.style.overflow = 'hidden';
    e.onclick = function (ev) {
      var b = ev.target.closest && ev.target.closest('button[data-k]'); if (!b) return;
      var k = b.dataset.k; done(k === 'p' ? a.primary && a.primary.fn : k === 's' ? a.secondary && a.secondary.fn : a.onClose);
    };
    try { if (a.vibrate !== false && navigator.vibrate) navigator.vibrate([300, 120, 300, 120, 500]); } catch (_) {}
    try { if (a.beep && window.RKB && RKB.beep) RKB.beep({ title: (a.icon ? a.icon + ' ' : '') + (a.kicker || a.title || 'MYRIDERKU'), body: [a.title, a.sub].filter(Boolean).join(' · '), tag: a.id || 'alert', kind: a.kind }); } catch (_) {}
    try { var p = e.querySelector('[data-k="p"]') || e.querySelector('[data-k="c"]'); if (p) p.focus({ preventScroll: true }); } catch (_) {}
  }
  window.MRKAlert = {
    show: function (a) {
      if (!a) return false; var id = a.id ? String(a.id) : null;
      if (id && (seen[id] || (cur && cur.id === id) || Q.some(function (x) { return x.id === id; }))) return false;
      if (id) seen[id] = 1;
      Q.push(a); if (document.body) next(); else document.addEventListener('DOMContentLoaded', next); return true;
    },
    /** Buang amaran yang belum dijawab tetapi sudah tidak relevan (cth. pesanan sudah diterima di peranti lain). */
    drop: function (id) {
      id = String(id); Q = Q.filter(function (x) { return x.id !== id; });
      if (cur && cur.id === id) done(null);
    },
    isOpen: function () { return !!cur; },
    pending: function () { return Q.length + (cur ? 1 : 0); }
  };
})();
