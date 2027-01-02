/* MYRIDERKU — Sejarah Transaksi (Rider). Skrin penuh gaya senarai app penghantaran: ikut tarikh, amaun +/−, baki selepas.
   Sumber data SEBENAR sahaja (tiada perubahan backend):
     • riders/<uid>/walletApplied/<entryId> = {a: sen, t: masa}  — setiap entri ledger yang telah dikenakan pada wallet
       (entryId = "<orderId|payId|wdId>__<jenis>", jenis: rider_earning, rider_commission_due, topup, withdraw_hold, withdraw_release)
     • walletLog/<uid>/<id> = {amount, balanceAfter, note, at}  — pelarasan Admin (boleh dibaca oleh pemilik sahaja)
     • pesanan selesai Rider (dari senarai pesanan dalam app) — tab "Pendapatan", termasuk order tunai (tiada kesan wallet).
   Baki selepas setiap transaksi dikira ke belakang daripada baki semasa; jika rekod Admin menyimpan baki sebenar, nilai itu digunakan. */
(function () {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rm = function (n) { return 'RM' + (Math.abs(+n || 0)).toFixed(2); };
  var sgn = function (n) { return (n < 0 ? '−' : '+') + rm(n); };
  var dayKey = function (t) { var d = new Date(t); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); };
  var dayLbl = function (t) {
    var d = new Date(t), today = new Date(); today.setHours(0, 0, 0, 0); var y = new Date(today.getTime() - 864e5);
    if (t >= today.getTime()) return 'Hari ini';
    if (t >= y.getTime()) return 'Semalam';
    return d.toLocaleDateString('ms-MY', { day: 'numeric', month: 'long', year: d.getFullYear() === today.getFullYear() ? undefined : 'numeric' });
  };
  var hm = function (t) { return new Date(t).toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' }); };
  var KIND = {
    admin_adjust: ['Pelarasan oleh Pasukan MYRIDERKU', 'Ada soalan? Hubungi kami melalui Sokongan'],
    vendor_postage: ['Caj pos dibayar pelanggan order', '100% untuk kedai'],
    vendor_markup_due: ['Pelarasan jualan Ambil Sendiri order', 'Tunai dikutip terus oleh kedai; wallet dilaraskan automatik'],
    vendor_sale: ['Jualan online order', 'Masuk ke wallet kedai'],
    vendor_cod_sale: ['Jualan tunai order', 'Dibayar semasa Rider mengambil barang'],
    tb_item_rider: ['Bayaran balik barang order', 'Harga barang Tolong Belikan dipulangkan kepada Rider'],
    rider_earning: ['Pendapatan order', 'Bayaran online dikreditkan ke wallet'],
    rider_commission_due: ['Pelarasan order tunai', 'Tunai dikutip daripada pelanggan; wallet dilaraskan automatik'],
    rider_perkeso: ['Caruman PERKESO order', 'Simpanan perlindungan anda. Tip tidak dipotong'],
    rider_tip: ['Tip pelanggan order', 'Tip 100% untuk Rider'],
    rider_vendor_pay: ['Bayaran kedai order', 'Harga kedai dibayar dari wallet semasa ambil barang (tunai dikutip daripada pelanggan)'],
    vendor_aff_fee: ['Komisen Affiliate order', 'Komisen produk ikut kadar yang anda tetapkan'],
    rider_markup_due: ['Pelarasan produk order', 'Tunai produk dikutip daripada pelanggan; wallet dilaraskan automatik'],
    topup: ['Tambah nilai wallet', 'Bayaran online (FPX/Kad)'],
    wallet_topup: ['Tambah nilai wallet', 'Bayaran FPX (Billplz)'],
    withdraw_hold: ['Pengeluaran ke bank', 'Permohonan pengeluaran'],
    withdraw_release: ['Pengeluaran dipulangkan', 'Permohonan tidak diluluskan']
  };

  function css() {
    if (document.getElementById('whCss')) return;
    var st = document.createElement('style'); st.id = 'whCss';
    st.textContent = [
      '#whSheet{position:fixed;inset:0;z-index:9500;background:#f4f6f9;color:#0d1b2e;display:flex;flex-direction:column;font-family:inherit;animation:whIn .22s ease-out}',
      '@keyframes whIn{from{transform:translateX(30px);opacity:0}to{transform:none;opacity:1}}',
      '#whSheet *{box-sizing:border-box}',
      '#whSheet .wh-top{background:#fff;display:flex;align-items:center;gap:8px;padding:calc(10px + env(safe-area-inset-top)) 12px 10px;border-bottom:1px solid #e6ebf1}',
      '#whSheet .wh-back{width:42px;height:42px;border-radius:12px;border:0;background:transparent;font-size:22px;color:#0d1b2e;cursor:pointer}',
      '#whSheet .wh-title{font-size:18px;font-weight:900;flex:1;text-align:center;margin-right:42px;color:#0d1b2e}',
      '#whSheet .wh-scroll{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding-bottom:calc(24px + env(safe-area-inset-bottom))}',
      '#whSheet .wh-bal{margin:12px;border-radius:20px;padding:16px 18px;background:linear-gradient(135deg,#0f9d58,#0b5e36);color:#fff;box-shadow:0 10px 26px rgba(11,94,54,.25)}',
      '#whSheet .wh-bal small{display:block;opacity:.85;font-size:12.5px;font-weight:700;color:#fff}',
      '#whSheet .wh-bal b{display:block;font-size:32px;font-weight:900;margin:2px 0 6px;font-variant-numeric:tabular-nums;color:#fff}',
      '#whSheet .wh-bal .r{display:flex;gap:16px;flex-wrap:wrap;font-size:12.5px;color:#fff;opacity:.95}',
      '#whSheet .wh-tabs{display:flex;gap:8px;margin:4px 12px 8px}',
      '#whSheet .wh-tab{flex:1;border:1.5px solid #dbe3ec;background:#fff;color:#334155;border-radius:12px;padding:10px;font:inherit;font-weight:800;font-size:14px;cursor:pointer}',
      '#whSheet .wh-tab.on{background:#0d1b2e;border-color:#0d1b2e;color:#fff}',
      '#whSheet .wh-day{display:flex;justify-content:space-between;background:#eaeef3;color:#334155;font-weight:800;font-size:14.5px;padding:10px 16px;margin-top:6px}',
      '#whSheet .wh-day span{font-weight:700;color:#0b7a43}',
      '#whSheet .wh-day span.neg{color:#b42318}',
      '#whSheet .wh-it{display:flex;gap:10px;align-items:flex-start;background:#fff;padding:12px 16px;border-bottom:1px solid #eef1f5}',
      '#whSheet .wh-ic{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;font-size:18px;flex:0 0 auto;background:#ecfdf3}',
      '#whSheet .wh-ic.neg{background:#fef1f1}',
      '#whSheet .wh-ic.info{background:#f1f5f9}',
      '#whSheet .wh-tx{flex:1;min-width:0}',
      '#whSheet .wh-tx .t{font-size:12.5px;color:#64748b;font-weight:600}',
      '#whSheet .wh-tx b{display:block;font-size:15.5px;font-weight:800;color:#0d1b2e;margin:1px 0}',
      '#whSheet .wh-tx .d{font-size:13px;color:#64748b;line-height:1.4;overflow-wrap:anywhere}',
      '#whSheet .wh-tx .bl{font-size:12.5px;color:#334155;margin-top:2px;font-weight:600}',
      '#whSheet .wh-am{font-weight:900;font-size:16px;color:#0b7a43;white-space:nowrap;font-variant-numeric:tabular-nums;padding-top:16px}',
      '#whSheet .wh-am.neg{color:#b42318}',
      '#whSheet .wh-am.info{color:#334155}',
      '#whSheet .wh-empty{margin:24px 16px;background:#fff;border-radius:18px;padding:22px 16px;text-align:center;color:#475569;line-height:1.55;border:1px dashed #cbd5e1}',
      '#whSheet .wh-note{margin:14px 16px 0;font-size:12px;color:#64748b;line-height:1.5}',
      'html body #whSheet .wh-bal small,html body #whSheet .wh-bal b,html body #whSheet .wh-bal span{color:#fff!important;opacity:1!important}',
      'html body #whSheet .wh-tx .t,html body #whSheet .wh-tx .d{color:#64748b!important}',
      'html body #whSheet .wh-tx b{color:#0d1b2e!important}',
      'html body #whSheet .wh-tx .bl{color:#334155!important}',
      'html body #whSheet .wh-am{color:#0b7a43!important}',
      'html body #whSheet .wh-am.neg,html body #whSheet .wh-day span.neg{color:#b42318!important}',
      'html body #whSheet .wh-day{color:#334155!important}',
      'html body #whSheet .wh-day span{color:#0b7a43!important}',
      '#whSheet .wh-more{display:block;margin:14px auto 0;border:1.5px solid #dbe3ec;background:#fff;border-radius:12px;padding:10px 18px;font:inherit;font-weight:800;color:#0d1b2e;cursor:pointer}'
    ].join('\n');
    document.head.appendChild(st);
  }

  /* Bina senarai transaksi wallet daripada data sebenar. */
  function walletRows(node, log, orders) {
    var rows = [], ap = (node && node.walletApplied) || {};
    /* SOCSO dipaparkan dalam baris pendapatan pesanan yang sama: amaun bersih + "SOCSO: RM0.05". */
    var induk = function (ref) { return ['rider_earning', 'rider_commission_due'].map(function (k) { return ref + '__' + k; }).filter(function (k) { return ap[k] && +ap[k].a && +ap[k].t; })[0]; };
    Object.keys(ap).forEach(function (id) {
      var m = ap[id] || {}, a = (+m.a || 0) / 100, t = +m.t || 0, pk = null; if (!t || !a) return;
      if (/__rider_perkeso$/.test(id) && induk(id.slice(0, id.lastIndexOf('__')))) return;
      if (/__(rider_earning|rider_commission_due)$/.test(id)) { pk = ap[id.slice(0, id.lastIndexOf('__')) + '__rider_perkeso']; if (pk && +pk.a) { a = Math.round(+m.a + +pk.a) / 100; t = Math.max(t, +pk.t || 0); } else pk = null; }
      var i = id.lastIndexOf('__'), ref = i > 0 ? id.slice(0, i) : id, kind = i > 0 ? id.slice(i + 2) : '';
      var k = KIND[kind] || ['Transaksi wallet', ''], o = orders && orders[ref];
      var tag = o && o.ref ? '#' + o.ref : (/^wd_/.test(ref) ? '' : '#' + ref.slice(-6).toUpperCase());
      rows.push({ t: t, a: a, title: k[0] + (tag && /order/.test(k[0]) ? ' ' + tag : ''), desc: k[1] + (pk ? ' · SOCSO: ' + rm(pk.a / 100) : ''), ic: kind === 'topup' || kind === 'wallet_topup' ? '💳' : kind === 'rider_vendor_pay' ? '🏪' : /withdraw/.test(kind) ? '🏦' : kind === 'rider_tip' ? '💚' : a < 0 ? '🧾' : '🛵',
        known: pk ? (pk.b != null && isFinite(+pk.b) && +pk.t >= +m.t ? (+pk.b) / 100 : null) : m.b != null && isFinite(+m.b) ? (+m.b) / 100 : null });   // baki selepas sebenar (disimpan pelayan sejak Dis 2026)
    });
    Object.keys(log || {}).forEach(function (id) {
      var x = log[id] || {}, a = +x.amount || 0, t = +x.at || 0; if (!t || !a) return;
      rows.push({ t: t, a: a, title: a > 0 ? 'Tambah nilai / pelarasan Admin' : 'Pelarasan Admin', desc: x.note ? String(x.note) : '', ic: '🛡️', known: x.balanceAfter != null ? +x.balanceAfter : null });
    });
    rows.sort(function (p, q) { return q.t - p.t; });
    var run = Math.round((+((node && node.wallet) || 0)) * 100) / 100;
    rows.forEach(function (r) {
      if (r.known != null && isFinite(r.known)) run = r.known;      // baki yang direkod Admin diutamakan
      r.bal = Math.round(run * 100) / 100;
      run = Math.round((run - r.a) * 100) / 100;
    });
    return rows;
  }
  /* Pendapatan setiap order selesai (termasuk tunai) — dari senarai pesanan Rider. */
  function earnRows(list, extras) {
    return (list || []).map(function (o) {
      var t = (o.t && o.t.selesai) || o.doneAt || 0, e = extras ? extras(o) : { total: +o.riderPay || 0, bonus: 0, tip: 0 };
      var parts = []; if (e.bonus > 0) parts.push('bonus ' + rm(e.bonus)); if (e.tip > 0) parts.push('tip ' + rm(e.tip));
      return { t: t, a: +e.total || 0, title: 'Pendapatan #' + (o.ref || String(o.k || '').slice(-6).toUpperCase()), ic: '🛵',
        desc: [o.service, (+o.km || 0) > 0 ? (+o.km).toFixed(1) + ' km' : '', o.pay === 'online' ? 'Online' : 'Tunai dikutip'].filter(Boolean).join(' · ') + (parts.length ? ' · ' + parts.join(', ') : '') };
    }).filter(function (r) { return r.t; }).sort(function (p, q) { return q.t - p.t; });
  }

  function render(body, rows, mode, limit) {
    if (!rows.length) {
      body.innerHTML = '<div class="wh-empty">' + (mode === 'w' ? 'Belum ada transaksi wallet direkodkan.<br>Transaksi akan muncul di sini selepas tambah nilai, pengeluaran atau penyelesaian order.' : 'Belum ada order selesai.<br>Pendapatan setiap order akan dipaparkan di sini.') + '</div>';
      return;
    }
    var h = '', cur = null, shown = rows.slice(0, limit);
    var sums = {}; rows.forEach(function (r) { var k = dayKey(r.t); sums[k] = (sums[k] || 0) + r.a; });
    shown.forEach(function (r) {
      var k = dayKey(r.t);
      if (k !== cur) { cur = k; var s = Math.round(sums[k] * 100) / 100; h += '<div class="wh-day">' + esc(dayLbl(r.t)) + '<span class="' + (s < 0 ? 'neg' : '') + '">' + sgn(s) + '</span></div>'; }
      var neg = r.a < 0;
      h += '<div class="wh-it"><div class="wh-ic ' + (neg ? 'neg' : '') + '">' + r.ic + '</div><div class="wh-tx"><div class="t">' + hm(r.t) + '</div><b>' + esc(r.title) + '</b>' +
        (r.desc ? '<div class="d">' + esc(r.desc) + '</div>' : '') + (mode === 'w' && r.bal != null ? '<div class="bl">Baki selepas: ' + rm(r.bal) + '</div>' : '') +
        '</div><div class="wh-am ' + (neg ? 'neg' : '') + '">' + sgn(r.a) + '</div></div>';
    });
    if (rows.length > limit) h += '<button class="wh-more" type="button" data-more>Lihat lagi (' + (rows.length - limit) + ')</button>';
    h += '<div class="wh-note">' + (mode === 'w' ? 'Rekod daripada sistem kewangan MYRIDERKU. Baki selepas ialah baki wallet sejurus selepas setiap transaksi.' : 'Order tunai: wang dikutip terus daripada pelanggan; bahagian platform ditolak daripada wallet (lihat tab Wallet).') + '</div>';
    body.innerHTML = h;
  }

  /** open({uid, node, orders, completed, extras, title}) */
  function open(o) {
    o = o || {}; css();
    var old = document.getElementById('whSheet'); if (old) old.remove();
    var w = document.createElement('div'); w.id = 'whSheet'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', 'Sejarah transaksi');
    var node = o.node || {}, bal = +node.wallet || 0, held = +node.walletReserved || 0;
    var done = earnRows(o.completed, o.extras), today = new Date(); today.setHours(0, 0, 0, 0);
    var tEarn = done.filter(function (r) { return r.t >= today.getTime(); }).reduce(function (s, r) { return s + r.a; }, 0);
    w.innerHTML = '<div class="wh-top"><button class="wh-back" type="button" aria-label="Kembali">←</button><div class="wh-title">' + esc(o.title || 'Sejarah Transaksi') + '</div></div>' +
      '<div class="wh-scroll"><div class="wh-bal"><small>Baki wallet</small><b>' + rm(bal) + '</b><div class="r"><span>Tersedia ' + rm(Math.max(0, bal - held)) + '</span>' + (held > 0 ? '<span>Ditahan (COD) ' + rm(held) + '</span>' : '') + '<span>Pendapatan hari ini ' + rm(tEarn) + '</span></div></div>' +
      '<div class="wh-tabs"><button class="wh-tab on" type="button" data-m="w">Wallet</button><button class="wh-tab" type="button" data-m="e">Pendapatan order</button></div><div id="whBody"><div class="wh-empty">Memuatkan…</div></div></div>';
    document.body.appendChild(w);
    var body = w.querySelector('#whBody'), mode = o.mode === 'e' ? 'e' : 'w', limit = 40, wRows = null;
    w.querySelectorAll('.wh-tab').forEach(function (b) { b.classList.toggle('on', b.dataset.m === mode); });
    var draw = function () { if (mode === 'w') { if (wRows) render(body, wRows, 'w', limit); } else render(body, done, 'e', limit); };
    w.addEventListener('click', function (e) {
      if (e.target.closest('.wh-back')) { close(); return; }
      var t = e.target.closest('[data-m]'); if (t) { mode = t.dataset.m; limit = 40; w.querySelectorAll('.wh-tab').forEach(function (b) { b.classList.toggle('on', b === t); }); draw(); return; }
      if (e.target.closest('[data-more]')) { limit += 40; draw(); }
    });
    var onPop = function () { close(true); };
    function close(fromPop) { window.removeEventListener('popstate', onPop); w.remove(); if (!fromPop) try { if (history.state && history.state.wh) history.back(); } catch (_) {} }
    try { history.pushState({ wh: 1 }, ''); window.addEventListener('popstate', onPop); } catch (_) {}
    var finish = function (log) { wRows = walletRows(node, log, o.orders); draw(); };
    if (o.uid && window.RKB && RKB.db) RKB.db.ref('walletLog/' + o.uid).limitToLast(200).once('value').then(function (s) { finish(s.val() || {}); }).catch(function () { finish({}); });
    else finish(o.log || {});
    return w;
  }
  window.MRKWallet = { open: open, _walletRows: walletRows };
})();
