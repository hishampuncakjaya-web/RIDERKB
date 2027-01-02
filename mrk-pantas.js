/* MYRIDERKU — ⚡ Lencana Kedai Pantas · ⏱️ Anggaran Sampai · 🔥 Zon Sibuk Rider (paparan). Data daripada callable `pantas` (functions/pantas.js).
   Tiada angka rekaan: bila suis MATI atau data tiada, tiada apa dipaparkan (atau paparan sedia ada dikekalkan). */
(function (W, d) {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var C = { at: 0, k: '', p: null };
  /** Muat lencana + ETA semua kedai (satu panggilan, cache 5 minit). me = [lat,lng] | null */
  function load(me) {
    var V = W.MYRIDERKU_V81; if (!V || !V.pantas) return Promise.resolve(null);
    var k = me && me.length === 2 ? (+me[0]).toFixed(3) + ',' + (+me[1]).toFixed(3) : '';
    if (C.p && C.k === k && Date.now() - C.at < 300000) return C.p;
    C.k = k; C.at = Date.now();
    C.p = Promise.race([
      V.pantas('kedai', k ? { lat: +me[0], lng: +me[1] } : {}).then(function (r) { var x = r && r.data; return x && x.enabled ? x : null; }, function () { return null; }),
      new Promise(function (res) { setTimeout(function () { res(null); }, 4000); })
    ]);
    return C.p;
  }
  var one = function (P, u) { return P && P.kedai && P.kedai[u] || null; };
  function etaTxt(P, u) { var x = one(P, u); return x && x.eta ? x.eta.lo + '–' + x.eta.hi + ' min' : ''; }
  function badge(P, u) { var x = one(P, u); return x && x.pantas ? '<span class="mp-b">⚡ KEDAI PANTAS</span>' : ''; }
  function css() {
    if (d.getElementById('mpCss')) return; var s = d.createElement('style'); s.id = 'mpCss';
    s.textContent = '.mp-b{display:inline-block;background:linear-gradient(135deg,#FEF3C7,#FDE68A);color:#92400E;font-weight:900;font-size:10.5px;border-radius:99px;padding:3px 8px;margin:2px 4px 2px 0;letter-spacing:.2px}'
      + '.mp-s{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.mp-s>div{flex:1 1 140px;background:#fff;border:1px solid #EAECF0;border-radius:14px;padding:10px 12px;font-size:12.5px;color:#475467}.mp-s b{display:block;font-size:15px;color:#101828}'
      + '.mp-z .bar{display:flex;align-items:flex-end;gap:2px;height:46px;margin:8px 0 2px}.mp-z .bar i{flex:1;background:#FDBA74;border-radius:3px 3px 0 0;min-height:2px}.mp-z .bar i.on{background:#DC2626}'
      + '.mp-z .ax{display:flex;justify-content:space-between;font-size:10px;color:#98A2B3}.mp-z ol{margin:8px 0 0;padding-left:20px}.mp-z li{margin:4px 0}.mp-z a{color:#B42318;font-weight:800;text-decoration:none}'
      + '.mp-v .pg{height:8px;border-radius:9px;background:#F2F4F7;overflow:hidden;margin:4px 0 8px}.mp-v .pg i{display:block;height:100%;background:linear-gradient(90deg,#F59E0B,#16A34A)}';
    d.head.appendChild(s);
  }
  /** Halaman kedai (pelanggan): lencana + anggaran sampai. */
  function shop(el, u, me) {
    if (!el) return; css();
    load(me).then(function (P) {
      var x = one(P, u); if (!x || (!x.pantas && !x.eta)) return;
      var h = '<div class="mp-s">';
      if (x.pantas) h += '<div><b>⚡ Kedai Pantas</b>Sedia ~' + x.prep + ' min · ' + x.acc + '% pesanan diterima</div>';
      if (x.eta) h += '<div><b>⏱️ ' + x.eta.lo + '–' + x.eta.hi + ' min</b>Anggaran sampai · ' + x.eta.km + ' km' + (P.basis === 'awal' ? ' · anggaran awal' : '') + '</div>';
      el.insertAdjacentHTML('afterbegin', h + '</div>');
    });
  }
  /** Vendor: prestasi sendiri + langkah untuk dapat lencana. */
  function vendor(box) {
    var V = W.MYRIDERKU_V81; if (!box || !V || !V.pantas) return; css();
    V.pantas('saya', {}).then(function (r) {
      var x = r && r.data; if (!x || !x.enabled) { box.innerHTML = ''; return; }
      var s = x.s, Y = x.syarat, pct = function (a, b) { return Math.max(4, Math.min(100, Math.round(a / b * 100))); };
      box.innerHTML = '<div class="card mp-v"><div class="big">' + (s.pantas ? '⚡ Kedai anda berlencana KEDAI PANTAS' : '⚡ Lencana Kedai Pantas') + '</div>'
        + '<div class="mut" style="font-size:12px;margin:2px 0 8px">Dikira automatik daripada pesanan 30 hari terakhir. Pelanggan nampak lencana ini pada kedai anda.</div>'
        + '<div style="font-size:13px">Pesanan diputuskan: <b>' + s.n + '</b> / ' + Y.n + '</div><div class="pg"><i style="width:' + pct(s.n, Y.n) + '%"></i></div>'
        + '<div style="font-size:13px">Kadar terima: <b>' + s.acc + '%</b> (sasaran ≥' + Y.acc + '%)</div><div class="pg"><i style="width:' + pct(s.acc, Y.acc) + '%"></i></div>'
        + '<div style="font-size:13px">Masa sedia: <b>' + (s.prep != null ? '~' + s.prep + ' min' : 'belum cukup data') + '</b> (sasaran ≤' + Y.prep + ' min) · Batal selepas terima: <b>' + s.can + '%</b></div>'
        + (x.perlu.length ? '<ul style="margin:8px 0 0;padding-left:18px;font-size:13px">' + x.perlu.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' : '<div style="margin-top:8px;color:#11683a;font-weight:800">✅ Semua syarat dipenuhi — teruskan!</div>')
        + '</div>';
    }, function () { box.innerHTML = ''; });
  }
  /** Rider: zon sibuk jam ini + graf 24 jam. */
  function zon(box) {
    var V = W.MYRIDERKU_V81; if (!box || !V || !V.pantas) return; css();
    var go = function (p) {
      V.pantas('zon', p || {}).then(function (r) {
        var x = r && r.data; if (!x || !x.enabled) { box.innerHTML = ''; return; }
        var mx = Math.max.apply(null, x.jam.concat([1])), h = x.jamIni, nx = (h + 1) % 24;
        box.innerHTML = '<div class="card mp-z"><div class="big">🔥 Zon Sibuk · jam ' + h + ':00–' + ((h + 2) % 24) + ':00</div>'
          + (x.top.length ? '<ol>' + x.top.map(function (z) { return '<li><a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' + z.lat + ',' + z.lng + '">' + esc(z.nm || 'Kawasan ' + z.lat.toFixed(2) + ', ' + z.lng.toFixed(2)) + '</a> · ' + z.n + ' pesanan' + (z.km != null ? ' · ' + z.km + ' km' : '') + '</li>'; }).join('') + '</ol>'
            : '<div class="mut" style="margin-top:6px">Belum ada corak pesanan untuk jam ini berhampiran anda.</div>')
          + '<div class="bar">' + x.jam.map(function (n, i) { return '<i class="' + (i === h || i === nx ? 'on' : '') + '" style="height:' + Math.round(n / mx * 100) + '%" title="' + i + ':00 · ' + n + '"></i>'; }).join('') + '</div>'
          + '<div class="ax"><span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>11pm</span></div>'
          + '<div class="mut" style="font-size:11.5px;margin-top:6px">Daripada pesanan selesai ' + x.hari + ' hari terakhir (radius 15 km). Panduan sahaja — tiada jaminan pesanan.</div></div>';
      }, function () { box.innerHTML = ''; });
    };
    if (navigator.geolocation) navigator.geolocation.getCurrentPosition(function (p) { go({ lat: p.coords.latitude, lng: p.coords.longitude }); }, function () { go({}); }, { timeout: 8000, maximumAge: 300000 });
    else go({});
  }
  W.MRKPantas = { load: load, etaTxt: etaTxt, badge: badge, shop: shop, vendor: vendor, zon: zon, css: css };
})(window, document);
