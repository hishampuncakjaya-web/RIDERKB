/* MYRIDERKU — 🛡️ Caruman PERKESO Rider (suis perkesoRider).
   • MRKPerkeso.saya()  : halaman Rider "Caruman PERKESO Saya" (data: perkesoSaya).
   • #pksCard           : kad Admin di Kewangan (data: adminPerkeso). Semua kiraan dibuat oleh pelayan. */
(function (g) {
  'use strict';
  var d = document, V = function () { return g.MYRIDERKU_V81; }, $ = function (i) { return d.getElementById(i); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rm = function (sen) { return 'RM' + ((+sen || 0) / 100).toLocaleString('ms-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var ayat = function (e) { return (e && e.message) || 'Talian terputus seketika. Cuba lagi sebentar 🤍'; };
  var BLN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
  var kini = function () { return new Date(Date.now() + 288e5).toISOString(); };
  var KISAH = [
    'Di jalan, siapa jaga kita? Hujan, lubang, kereta keluar simpang. Bila cedera, kerja berhenti tetapi bil tetap datang. Ramai Rider pernah rasa begini 🤍 Sebab itu sedikit caruman disimpan daripada setiap tugasan.',
    'Keluarga menunggu anda pulang. Satu kemalangan kecil pun boleh mengganggu pendapatan seisi rumah. Kita semua pernah risau tentang itu 🤍 Caruman kecil setiap tugasan ialah payung untuk hari yang tidak dijangka.',
    'Anda jaga pesanan orang setiap hari. Siapa jaga anda? Tanpa caruman, semuanya ditanggung sendiri. Ramai yang hanya sedar selepas kejadian 🤍 Di sini, caruman berjalan sendiri selepas setiap tugasan.'];

  function css() {
    if ($('pksCss')) return; var s = d.createElement('style'); s.id = 'pksCss';
    s.textContent = '#pksSheet{position:fixed;inset:0;z-index:9500;background:#f4f8f6;color:#10231b;display:flex;flex-direction:column;font-family:inherit}#pksSheet *{box-sizing:border-box}'
      + '#pksSheet .t{background:#fff;display:flex;align-items:center;gap:8px;padding:calc(10px + env(safe-area-inset-top)) 12px 10px;border-bottom:1px solid #dfe9e4}#pksSheet .t button{width:44px;height:44px;border:0;border-radius:12px;background:transparent;color:#10231b;font-size:22px}#pksSheet .t b{flex:1;font-size:18px;color:#10231b}'
      + '#pksSheet .s{flex:1;overflow:auto;padding:14px 14px calc(24px + env(safe-area-inset-bottom))}#pksSheet .h{border-radius:20px;padding:18px;background:linear-gradient(135deg,#0b6b47,#0c3a28)}#pksSheet .h small,#pksSheet .h b,#pksSheet .h span{display:block;color:#fff!important}#pksSheet .h small{font-size:13px;opacity:.9}#pksSheet .h b{font-size:34px;margin:2px 0 4px}#pksSheet .h span{font-size:13.5px;line-height:1.45}'
      + '#pksSheet .bar{height:8px;border-radius:9px;background:rgba(255,255,255,.25);margin:10px 0 8px;overflow:hidden}#pksSheet .bar i{display:block;height:100%;background:#fff;border-radius:9px}'
      + '#pksSheet .th{display:flex;gap:8px;margin:14px 0 6px;overflow-x:auto}#pksSheet .th button{min-height:44px;padding:0 18px;border-radius:12px;border:1.5px solid #cfe0d8;background:#fff;color:#10231b;font:inherit;font-weight:800}#pksSheet .th button.on{background:#0b6b47;border-color:#0b6b47;color:#fff}'
      + '#pksSheet .r{display:flex;justify-content:space-between;gap:12px;background:#fff;border:1px solid #e1ebe6;border-radius:14px;padding:13px 14px;margin-top:8px}#pksSheet .r b{color:#10231b;font-size:16px}#pksSheet .r small{display:block;color:#4d6359;font-size:13px;margin-top:2px}#pksSheet .n{color:#4d6359;font-size:13.5px;line-height:1.55;margin:14px 2px 0}#pksSheet .k{background:#fff;border:1px dashed #b9d0c5;border-radius:16px;padding:20px 16px;text-align:center;color:#33483e;margin-top:10px;line-height:1.55}'
      + '#pksSheet .c{display:block;width:100%;min-height:50px;border:0;border-radius:14px;background:#0b6b47;color:#fff;font:inherit;font-weight:800;font-size:16px;margin-top:16px}'
      + '#pksCard .pr{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid #e5e7eb}#pksCard .pr small{display:block;opacity:.7;font-size:12.5px;line-height:1.4}#pksCard .pr b{white-space:nowrap}#pksCard h3{margin:16px 0 4px;font-size:15px}#pksCard input{width:100%;min-height:44px;padding:9px;font-size:16px;border:1px solid #cbd3dc;border-radius:10px;box-sizing:border-box}#pksCard label{display:block;margin-top:8px;font-weight:700;font-size:13.5px}#pksCard .btn{min-height:44px}#pksCard details{border-top:1px solid #e5e7eb;margin-top:10px;padding-top:10px}#pksCard summary{font-weight:800;min-height:32px;cursor:pointer}';
    d.head.appendChild(s);
  }

  /* ---- Rider ---- */
  function saya(o) {
    o = o || {}; css(); var lama = $('pksSheet'); if (lama) lama.remove();
    var w = d.createElement('div'); w.id = 'pksSheet'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', 'Caruman PERKESO Saya');
    w.innerHTML = '<div class="t"><button type="button" data-k aria-label="Kembali">←</button><b>Caruman PERKESO Saya</b></div><div class="s"><div class="k">Memuatkan…</div></div>'; d.body.appendChild(w);
    var b = w.querySelector('.s'), cerita = g.MRKLembut && MRKLembut.pick ? MRKLembut.pick('perkesoRider', KISAH) : KISAH[new Date().getDate() % KISAH.length], giliran = 0;
    function tutup(pop) { g.removeEventListener('popstate', onPop); w.remove(); if (pop !== true) try { if (history.state && history.state.pks) history.back(); } catch (_) {} }
    function onPop() { tutup(true); }
    try { history.pushState({ pks: 1 }, ''); g.addEventListener('popstate', onPop); } catch (_) {}
    function muat(th) {
      var n = ++giliran; return V().perkesoSaya(th).then(function (r) {
        if (n !== giliran) return; var x = r.data || {}, ini = +kini().slice(0, 4), awal = x.mula ? +new Date(x.mula + 288e5).toISOString().slice(0, 4) : ini, T = []; for (var i = ini; i >= Math.max(awal, ini - 6); i--) T.push(i);
        b.innerHTML = '<div class="h"><small>Jumlah caruman ' + esc(x.tahun) + '</small><b>' + rm(x.sen) + '</b>' + (x.had ? '<div class="bar"><i style="width:' + Math.min(100, Math.round(x.sen / x.had * 100)) + '%"></i></div>' : '')
          + '<span>' + (x.had ? (x.sen >= x.had ? '✅ Caruman tahun ini sudah cukup. Tiada lagi potongan.' : 'Potongan berhenti sendiri apabila cukup ' + rm(x.had) + '.') : x.n + ' tugasan direkodkan') + '</span></div>'
          + '<div class="n">' + esc(cerita) + '</div><div class="th">' + T.map(function (t) { return '<button type="button" data-th="' + t + '" class="' + (t === x.tahun ? 'on' : '') + '">' + t + '</button>'; }).join('') + '</div>'
          + (x.bulan && x.bulan.length ? x.bulan.map(function (m) { return '<div class="r"><div><b>' + BLN[+m.bulan.slice(5) - 1] + '</b><small>' + m.n + ' tugasan · pendapatan ' + rm(m.upah) + '</small></div><b>' + rm(m.sen) + '</b></div>'; }).join('')
            : '<div class="k">Belum ada caruman direkodkan untuk tahun ' + esc(x.tahun) + '.<br>Ia muncul di sini selepas tugasan anda selesai 🤍</div>')
          + '<div class="n">Tip pelanggan tidak dipotong. Ini rekod potongan oleh MYRIDERKU; status caruman rasmi ada dalam aplikasi PRIHATIN PERKESO.</div>' + (o.sejarah ? '<button class="c" type="button" data-sj>Lihat setiap potongan</button>' : '');
      }, function (e) { if (n === giliran) b.innerHTML = '<div class="k">' + esc(ayat(e)) + '<button class="c" type="button" data-th="' + esc(th || '') + '">Cuba lagi</button></div>'; });
    }
    w.onclick = function (e) { if (e.target.closest('[data-k]')) return tutup(); var t = e.target.closest('[data-th]'); if (t) { t.disabled = true; return muat(t.dataset.th); } if (e.target.closest('[data-sj]')) { tutup(); setTimeout(o.sejarah, 60); } };
    muat(); return w;
  }

  /* ---- Admin ---- */
  var A = null;
  function lukis(x) {
    A = x; var t = x.tetapan, baki = x.jumlah - x.dibayar, tarikh = t.mula ? new Date(t.mula + 288e5).toISOString().slice(0, 10) : '';
    $('pksIsi').innerHTML = '<div class="pr"><span>Status potongan<small>' + (x.aktif ? 'Setiap tugasan yang selesai dipotong secara automatik.' : x.sedia ? 'Dihentikan sementara. Simpan semula pendaftaran di bawah untuk menghidupkannya.' : 'Isi nombor pendaftaran PERKESO sekali sahaja. Selepas itu semuanya berjalan sendiri.') + '</small></span><b>' + (x.aktif ? '🟢 HIDUP' : '⚪ MATI') + '</b></div>'
      + '<div class="pr"><span>Caruman terkumpul<small>' + x.riders.length + ' Rider · wang amanah, bukan hasil MYRIDERKU</small></span><b>' + rm(x.jumlah) + '</b></div><div class="pr"><span>Sudah dibayar kepada PERKESO' + x.bayaran.map(function (b) { return '<small>' + esc(b.ruj) + ' · ' + rm(b.sen) + '</small>'; }).join('') + '</span><b>' + rm(x.dibayar) + '</b></div><div class="pr"><span>Baki perlu dibayar</span><b>' + rm(baki) + '</b></div>'
      + (x.riders.length ? '<details><summary>Senarai Rider (' + x.riders.length + ')</summary>' + x.riders.slice(0, 200).map(function (r) { return '<div class="pr"><span>' + esc(r.nama || 'RIDER …' + String(r.uid).slice(-6)) + '<small>' + r.n + ' tugasan · pendapatan ' + rm(r.upah) + '</small></span><b>' + rm(r.sen) + '</b></div>'; }).join('') + '<button class="btn g" type="button" id="pksCsv">⬇️ Muat turun CSV</button></details>' : '')
      + (baki > 0 ? '<details><summary>Rekod bayaran kepada PERKESO</summary><label>Jumlah dibayar (RM)<input id="pksAmt" type="number" step="0.01" inputmode="decimal" value="' + (baki / 100).toFixed(2) + '"></label><label>Nombor rujukan bayaran<input id="pksRuj" maxlength="60" autocomplete="off"></label><div style="margin-top:10px"><button class="btn g" type="button" id="pksByr">Simpan rekod bayaran</button></div></details>' : '')
      + '<details' + (x.sedia ? '' : ' open') + '><summary>Pendaftaran & kadar</summary><label>Nombor pendaftaran platform (daripada PERKESO)<input id="pksNo" maxlength="40" autocomplete="off" value="' + esc(t.daftar) + '"></label><label>Mula potong pada<input id="pksMula" type="date" value="' + tarikh + '"></label><label>Kadar (%)<input id="pksKadar" type="number" step="0.01" inputmode="decimal" value="' + t.kadar + '"></label><label>Had setahun seorang Rider (RM, 0 = tiada had)<input id="pksHad" type="number" step="0.01" inputmode="decimal" value="' + t.had.toFixed(2) + '"></label><div style="margin-top:10px"><button class="btn g" type="button" id="pksSim">Simpan & hidupkan automatik</button></div></details>';
  }
  function muatAdmin() { return V().adminPerkeso('bulan', { bulan: $('pksBulan').value }).then(function (r) { lukis(r.data); }, function (e) { $('pksIsi').innerHTML = '<div class="mut">' + esc(ayat(e)) + '</div>'; }); }
  function csv() {
    var q = function (s) { s = String(s); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }, L = [['Rider', 'ID', 'Tugasan', 'Pendapatan (RM)', 'Caruman (RM)']].concat(A.riders.map(function (r) { return [r.nama, r.uid, r.n, (r.upah / 100).toFixed(2), (r.sen / 100).toFixed(2)]; }), [['JUMLAH', '', '', '', (A.jumlah / 100).toFixed(2)]]);
    var a = d.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + L.map(function (r) { return r.map(q).join(','); }).join('\r\n')], { type: 'text/csv' })); a.download = 'caruman-perkeso-' + A.bulan + '.csv'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  function hantar(op, p, b, siap) { var m = $('pksMsg'); b.disabled = true; m.textContent = 'Menyimpan…'; V().adminPerkeso(op, p).then(function () { m.textContent = siap; return muatAdmin(); }, function (e) { b.disabled = false; m.textContent = ayat(e); }); }
  function mula() {
    if (!$('pksCard')) return; css(); var t = kini().slice(0, 7); $('pksBulan').value = t; $('pksBulan').max = t;
    $('pksGo').onclick = function () { var b = this; b.disabled = true; $('pksMsg').textContent = ''; muatAdmin().then(function () { b.disabled = false; b.textContent = 'Muat semula'; }); };
    /* Auto: dimuatkan sendiri apabila kad kelihatan; notifikasi awal bulan membuka bulan yang betul. */
    var q = /[?&]pks=(\d{4}-\d\d)(&|$)/.exec(location.search); if (q && q[1] <= t) $('pksBulan').value = q[1]; $('pksBulan').onchange = function () { $('pksGo').click(); };
    if (g.IntersectionObserver) { var io = new IntersectionObserver(function (L) { if (L.some(function (x) { return x.isIntersecting; })) { io.disconnect(); $('pksGo').click(); } }); io.observe($('pksCard')); if (q) { var n = 0, ti = setInterval(function () { if (++n > 40 || $('pksCard').offsetParent) { clearInterval(ti); if ($('pksCard').offsetParent) $('pksCard').scrollIntoView(); } }, 500); } }
    $('pksIsi').onclick = function (e) { var i = e.target.id;
      if (i === 'pksCsv') csv();
      if (i === 'pksSim') { if (!confirm('Simpan dan hidupkan potongan automatik?\n\nSetiap tugasan yang selesai mulai ' + $('pksMula').value + ' akan dipotong ' + $('pksKadar').value + '% untuk caruman PERKESO Rider.')) return; hantar('tetap', { hidup: true, daftar: $('pksNo').value, mula: $('pksMula').value, kadar: $('pksKadar').value, had: $('pksHad').value }, e.target, '✅ Siap. Potongan, laporan dan peringatan kini berjalan sendiri.'); }
      if (i === 'pksByr' && confirm('Rekod bayaran RM' + (+$('pksAmt').value).toFixed(2) + ' kepada PERKESO untuk ' + A.bulan + '?')) hantar('bayar', { bulan: A.bulan, amount: $('pksAmt').value, reference: $('pksRuj').value }, e.target, '✅ Bayaran direkodkan.'); };
  }
  g.MRKPerkeso = { saya: saya, muatAdmin: muatAdmin };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', mula); else mula();
})(window);
