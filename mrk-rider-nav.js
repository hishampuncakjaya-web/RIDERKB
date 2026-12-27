/* 🧭 Panel bawah peta Rider: destinasi semasa, anggaran jarak/masa, Navigasi/Waze/Telefon/Chat.
   Anggaran daripada laluan peta (profil kereta) — panduan Rider sahaja, bukan janji kepada pelanggan. */
(function (g) {
  var info = null, last = '', cur = null;
  var CSS = '#rnav{margin:8px 0;padding:12px 14px;border-radius:18px;background:#fff;color:#1d1400;border:1px solid #F3D9D2;box-shadow:0 6px 18px #0002}' +
    '#rnav .rn-h{font-weight:900;font-size:13px;letter-spacing:.03em;color:#9B0E22}#rnav .rn-a{font-weight:800;margin:3px 0;line-height:1.35}' +
    '#rnav .rn-e{font-size:22px;font-weight:900;color:#1d4ed8;margin:2px 0}#rnav .rn-e small{font-size:12px;font-weight:700;color:#667085}' +
    '#rnav .rn-go{display:block;text-align:center;text-decoration:none;margin-top:8px;padding:14px;border-radius:14px;background:#1d4ed8;color:#fff;font-weight:900;font-size:17px}' +
    '#rnav .rn-r{display:flex;gap:8px;margin-top:8px}#rnav .rn-r>*{flex:1;display:flex;align-items:center;justify-content:center;gap:4px;text-align:center;text-decoration:none;padding:10px;border-radius:12px;border:1px solid #D0D5DD;background:#F9FAFB;color:#1d1400;font:inherit;font-weight:800}' +
    '.rn-sos{display:block;width:52px;height:52px;border-radius:50%;border:3px solid #fff;background:#D92D20;color:#fff;font:900 15px/1 system-ui;box-shadow:0 3px 12px #0007;cursor:pointer}' +
    '.map.fs~#rnav{position:fixed;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom));z-index:3001;margin:0}.map.fs.rn-on .leaflet-bottom{margin-bottom:calc(var(--rn-h,260px) + 12px + env(safe-area-inset-bottom))}';
  function style() { if (document.getElementById('rnCss')) return; var s = document.createElement('style'); s.id = 'rnCss'; s.textContent = CSS; document.head.appendChild(s); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function eta(o) {
    if (!info || !o || info.key !== o.ref + o.status) return '';
    var at = new Date(Date.now() + info.min * 60000);
    return '<div class="rn-e">± ' + info.min + ' min · ' + info.km.toFixed(1) + ' km <small>sampai ± ' + ('0' + at.getHours()).slice(-2) + ':' + ('0' + at.getMinutes()).slice(-2) + '</small></div>';
  }
  function draw() {
    var map = document.getElementById('map'); if (!map) return;
    var box = document.getElementById('rnav');
    if (!cur) { if (box) box.remove(); map.classList.remove('rn-on'); last = ''; return; }
    style();
    if (!box) { box = document.createElement('div'); box.id = 'rnav'; map.parentNode.insertBefore(box, map.nextSibling); last = ''; if (g.ResizeObserver) new ResizeObserver(function (e) { map.style.setProperty('--rn-h', e[0].target.offsetHeight + 'px'); }).observe(box); box.addEventListener('click', function (e) { if (e.target.closest('[data-rn="chat"]') && cur && cur.chat) cur.chat(); }); }
    var o = cur.o, pick = o.status === 'diterima', tel = cur.tel;
    var h = '<div class="rn-h">' + (pick ? (o.marketplace ? '🏪 KE KEDAI' : '📍 KE LOKASI AMBIL') : '🏠 KE PELANGGAN') + ' · #' + esc(o.ref) + '</div>' +
      '<div class="rn-a">' + esc((pick ? o.pick : o.drop).addr || '-') + '</div>' + eta(o) +
      '<a class="rn-go" target="_blank" rel="noopener" href="' + esc(cur.gm) + '">🧭 Navigasi</a>' +
      '<div class="rn-r"><a target="_blank" rel="noopener" href="' + esc(cur.waze) + '">Waze</a>' + (tel ? '<a href="tel:+' + esc(tel) + '">📞 Pelanggan</a>' : '') + '<button type="button" data-rn="chat">💬 Chat</button></div>';
    map.classList.add('rn-on');
    if (h !== last) { box.innerHTML = h; last = h; }
    /* tinggi panel sebenar → kotak kelajuan & atribusi peta sentiasa di atas panel dalam skrin penuh */
    map.style.setProperty('--rn-h', box.offsetHeight + 'px');
  }
  g.MRKRiderNav = {
    /** v = {o, gm, waze, tel, chat} atau null (tiada tugasan aktif). */
    show: function (v) { cur = v; draw(); },
    route: function (r) { info = r; draw(); },
    sos: function (map, fn) {
      if (!g.L || !map) return; style();
      var C = g.L.Control.extend({ options: { position: 'topleft' }, onAdd: function () {
        var b = g.L.DomUtil.create('button', 'rn-sos'); b.type = 'button'; b.textContent = 'SOS'; b.setAttribute('aria-label', 'SOS kepada admin');
        g.L.DomEvent.disableClickPropagation(b); g.L.DomEvent.on(b, 'click', fn); return b; } });
      map.addControl(new C());
    }
  };
})(window);
