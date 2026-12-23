/* MYRIDERKU — 📈 Laporan Mingguan Vendor (paparan). Data daripada pelayan (laporan.js). Tiada data rekaan. */
(function (W, d) {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rm = function (n) { return 'RM' + (+n || 0).toFixed(2); };
  var tgl = function (t) { return new Date(t).toLocaleDateString('ms-MY', { day: 'numeric', month: 'short' }); };
  var C = null, busy = false;
  function css() {
    if (d.getElementById('lmS')) return; var s = d.createElement('style'); s.id = 'lmS';
    s.textContent = '.lm{background:linear-gradient(135deg,#4A0B13,#7A1020);color:#fff;border-radius:18px;padding:16px;margin:0 0 14px;box-shadow:0 8px 24px rgba(74,11,19,.25)}'
      + '.lm h3{margin:0;font-size:16px;font-weight:900;color:#fff!important}.lm .s{color:#FBD5D5;font-size:12px;margin:2px 0 10px}'
      + '.lm .k{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.lm .k div{background:rgba(255,255,255,.1);border-radius:12px;padding:9px}.lm .k b{display:block;font-size:17px}.lm .k small{color:#FBD5D5;font-size:11px}'
      + '.lm .up{color:#86EFAC}.lm .dn{color:#FCA5A5}.lm ol{margin:10px 0 0;padding-left:20px;font-size:13px}.lm .tip{background:#FFF7E0;color:#3B2A00;border-radius:12px;padding:10px;margin-top:10px;font-size:13px;line-height:1.45}'
      + '.lm .nv{display:flex;gap:6px;margin-top:10px}.lm .nv button{flex:1;border:1px solid rgba(255,255,255,.35);background:transparent;color:#fff;border-radius:99px;padding:6px;font:700 12px inherit;cursor:pointer}.lm .nv button.on{background:#fff;color:#4A0B13}';
    d.head.appendChild(s);
  }
  function draw(box, list, i) {
    var r = list[i]; if (!r) return;
    var tr = r.trend == null ? '' : '<small class="' + (r.trend >= 0 ? 'up' : 'dn') + '">' + (r.trend >= 0 ? '▲ +' : '▼ ') + r.trend + '% vs minggu sebelum</small>';
    box.innerHTML = '<div class="lm"><h3>📈 Laporan Mingguan</h3><div class="s">' + tgl(r.dari) + ' – ' + tgl(r.hingga) + '</div>'
      + '<div class="k"><div><small>Pesanan</small><b>' + r.n + '</b></div><div><small>Jualan</small><b>' + rm(r.jualan) + '</b>' + tr + '</div><div><small>Pelanggan</small><b>' + (r.pelanggan || 0) + '</b></div></div>'
      + (r.top && r.top.length ? '<ol>' + r.top.map(function (t) { return '<li>' + esc(t.n) + ' · ' + t.q + ' unit</li>'; }).join('') + '</ol>' : '')
      + '<div class="s" style="margin:8px 0 0">' + (r.peak != null ? '⏰ Waktu tersibuk: sekitar jam ' + r.peak + ':00' : '') + (r.batal ? ' · ❌ ' + r.batal + ' batal' : '') + '</div>'
      + '<div class="tip">💡 ' + esc(r.tip) + '</div>'
      + (list.length > 1 ? '<div class="nv">' + list.map(function (x, j) { return '<button type="button" data-lm="' + j + '" class="' + (j === i ? 'on' : '') + '">' + tgl(x.dari) + '</button>'; }).join('') + '</div>' : '') + '</div>';
    box.onclick = function (e) { var b = e.target.closest('[data-lm]'); if (b) draw(box, list, +b.dataset.lm); };
  }
  function paint(box) {
    var V = W.MYRIDERKU_V81; if (!box || !V || !V.laporanVendor) return; css();
    if (C) { if (C.length) draw(box, C, 0); return; }
    if (busy) return; busy = true;
    V.laporanVendor('saya', {}).then(function (r) { busy = false; C = (r && r.data && r.data.list) || []; if (C.length) draw(box, C, 0); }, function () { busy = false; });
  }
  W.MRKLaporan = { paint: paint };
})(window, document);
