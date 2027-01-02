/* MYRIDERKU — 🧮 Pusat Kewangan (Admin sahaja): semakan keseimbangan harian, penyata bulanan dan pulangan aduan.
   Data: adminKewangan & adminPulangAduan (pelayan). Fail ini hanya memaparkan dan menghantar pilihan Admin; tiada kiraan wang di sini. */
(function (g) {
  'use strict';
  var d = document, V = function () { return g.MYRIDERKU_V81; }, $ = function (i) { return d.getElementById(i); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rm = function (sen) { var n = (+sen || 0) / 100; return (n < 0 ? '−' : '') + 'RM' + Math.abs(n).toLocaleString('ms-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var ayat = function (e) { return (e && e.message) || 'Talian terputus seketika. Cuba lagi sebentar 🤍'; };
  var masa = function (t) { return t ? new Date(t).toLocaleString('ms-MY', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'belum pernah'; };
  var baris = function (k, v, x) { return '<div class="pk-r"><span>' + k + (x ? '<small>' + x + '</small>' : '') + '</span><b>' + v + '</b></div>'; };

  function css() {
    if ($('pkCss')) return; var s = d.createElement('style'); s.id = 'pkCss';
    s.textContent = '#pkCard .pk-r,#paCard .pk-r{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid #e5e7eb}#pkCard .pk-r small{display:block;font-weight:500;opacity:.7;font-size:12.5px;line-height:1.4}#pkCard .pk-r b{white-space:nowrap}'
      + '#pkCard h3{margin:16px 0 4px;font-size:15px}#pkCard .pk-ok,#pkCard .pk-isu{border-radius:12px;padding:12px;margin:8px 0;line-height:1.5;font-weight:600}#pkCard .pk-ok{background:#ecfdf3;color:#05603a}#pkCard .pk-isu{background:#fffaeb;color:#7a2e0e}'
      + '#pkCard input,#paCard input,#paCard select{width:100%;min-height:44px;padding:9px;font-size:16px;border:1px solid #cbd3dc;border-radius:10px;box-sizing:border-box}#paCard label{display:block;margin-top:8px;font-weight:700;font-size:13.5px}#pkCard .btn,#paCard .btn{min-height:44px}';
    d.head.appendChild(s);
  }

  /* ---- Semakan keseimbangan ---- */
  function lukisSemak(r) {
    var a = r.akhir, L = r.isu || [], w = (a && a.wallet) || {}, n = function (k) { return (w[k] || {}).sen || 0; };
    if (!a) { $('pkSemak').innerHTML = '<div class="mut">Semakan pertama belum dibuat. Tekan “Semak sekarang”.</div>'; return; }
    $('pkSemak').innerHTML = (L.length
      ? '<div class="pk-isu">⚠️ ' + L.length + ' perkara perlu disemak. Baki wallet tidak sepadan dengan rekod lejar.</div>' + L.slice(0, 30).map(function (x) {
        return '<div class="pk-r"><span>' + esc({ rider: '🛵 Rider', vendor: '🏪 Kedai', mentor: '🤝 Affiliate' }[x.role] || '') + ' …' + esc(String(x.uid || '').slice(-6)) + '<small>' + esc(x.text) + ' · sejak ' + esc(masa(x.at)) + '</small></span>' + (/^led_/.test(x.k) ? '' : '<button class="btn" type="button" data-pks="' + esc(x.k) + '">Sudah disiasat</button>') + '</div>'; }).join('')
      : '<div class="pk-ok">✅ Semua baki wallet sepadan dengan rekod lejar.</div>')
      + '<h3>Wang yang MYRIDERKU perlu sediakan</h3>'
      + baris('Wallet Rider', rm(n('rider')), ((w.rider || {}).n || 0) + ' akaun · dikunci untuk pesanan ' + rm((w.rider || {}).kunciSen)) + baris('Wallet Kedai', rm(n('vendor')), ((w.vendor || {}).n || 0) + ' akaun')
      + baris('Wallet Affiliate', rm(n('mentor')), ((w.mentor || {}).n || 0) + ' akaun · menunggu kelulusan ' + rm((a.ganjaran || {}).sen))
      + baris('Pengeluaran belum dibayar', rm((a.pengeluaran || {}).sen), ((a.pengeluaran || {}).n || 0) + ' permohonan') + baris('Pulangan kepada pelanggan', rm((a.pulangan || {}).sen), ((a.pulangan || {}).n || 0) + ' pelanggan menunggu')
      + baris('JUMLAH', rm(n('rider') + n('vendor') + n('mentor') + ((a.pengeluaran || {}).sen || 0) + ((a.pulangan || {}).sen || 0)), 'Disemak ' + esc(masa(a.at)) + '. Bandingkan dengan baki bank + Billplz.');
  }
  function muat(op) { return V().adminKewangan(op || 'ringkasan', {}).then(function (r) { lukisSemak(r.data || {}); }, function (e) { $('pkSemak').innerHTML = '<div class="mut">' + esc(ayat(e)) + '</div>'; }); }

  /* ---- Penyata bulanan ---- */
  var akhir = null;
  function penyata() {
    var b = $('pkBulan').value; if (!b) return; $('pkPny').innerHTML = '<div class="mut">Mengira…</div>';
    return V().adminKewangan('penyata', { bulan: b }).then(function (r) {
      var p = akhir = r.data, ada = function (x) { return x.sen !== 0; }, sen = function (x) { return baris(esc(x.nama), rm(x.jenis === 'kos' ? -x.sen : x.sen)); }, aneh = Object.keys(p.asing || {});
      $('pkPny').innerHTML = '<h3>Untung rugi ' + esc(p.bulan) + '</h3>' + (p.untungRugi.filter(ada).map(sen).join('') || '<div class="mut">Tiada hasil atau kos direkod bulan ini.</div>')
        + baris('Jumlah hasil', rm(p.hasil)) + baris('Jumlah kos', rm(-p.kos)) + baris(p.untung < 0 ? '🔻 RUGI BERSIH' : '💚 UNTUNG BERSIH', rm(p.untung), 'Kos yang direkod dalam sistem sahaja. Gaji, server dan iklan belum termasuk.')
        + '<h3>Kedudukan pada akhir tempoh</h3>' + p.kedudukan.filter(ada).map(sen).join('')
        + '<div class="' + (p.seimbang && !aneh.length ? 'pk-ok' : 'pk-isu') + '">' + (p.seimbang ? '✅ Debit = kredit (' + rm(p.debit) + ', ' + p.n + ' catatan)' : '⚠️ Buku tidak seimbang. Hubungi pembangun.') + (aneh.length ? '<br>⚠️ Jenis catatan belum dikenali: ' + esc(aneh.join(', ')) : '') + '</div>'
        + '<div class="mut">Dikira daripada lejar MYRIDERKU, bukan penyata bank. Untuk cukai dan audit, sahkan dengan akauntan.</div><button class="btn g" type="button" id="pkCsv">⬇️ Muat turun CSV</button>';
    }, function (e) { $('pkPny').innerHTML = '<div class="mut">' + esc(ayat(e)) + '</div>'; });
  }
  function csv() {
    if (!akhir) return; var q = function (s) { return '"' + String(s).replace(/"/g, '""') + '"'; }, f = function (n) { return (n / 100).toFixed(2); };
    var L = [['Penyata', akhir.bulan], ['Akaun', 'Jenis', 'RM']].concat(akhir.untungRugi.concat(akhir.kedudukan).map(function (x) { return [x.nama, x.jenis, f(x.sen)]; }), [['Untung bersih', '', f(akhir.untung)], ['Jumlah debit', '', f(akhir.debit)], ['Jumlah kredit', '', f(akhir.kredit)]]);
    var a = d.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + L.map(function (r) { return r.map(q).join(','); }).join('\r\n')], { type: 'text/csv' })); a.download = 'penyata-myriderku-' + akhir.bulan + '.csv'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  /* ---- Pulangan aduan (pesanan selesai) ---- */
  function aduan() {
    var b = $('paGo'), msg = $('paMsg'), body = $('paIsi'), id = $('paId').value.trim(); if (id.length < 3) { msg.textContent = 'Masukkan ID pesanan dahulu.'; return; }
    b.disabled = true; msg.textContent = 'Menyemak…'; body.innerHTML = '';
    V().adminPulangAduan('semak', { orderId: id }).then(function (r) {
      var x = r.data; msg.textContent = '';
      if (x.ada && x.ada.state !== 'batal') { body.innerHTML = '<div class="pk-r"><span>Pesanan #' + esc(x.ref) + '<br>Pulangan RM' + (+x.ada.amount).toFixed(2) + (x.ada.state === 'done' ? ' sudah dibuat ✅' : ' sudah dalam senarai di atas.') + '</span>' + (x.ada.state === 'needed' ? '<button class="btn r bhy" type="button" id="paX">Batalkan</button>' : '') + '</div>'; if ($('paX')) $('paX').onclick = function () { if (!confirm('Batalkan pulangan pesanan #' + x.ref + '?')) return; hantar('batal', { orderId: id }, this); }; return; }
      body.innerHTML = '<div class="pk-r"><span>Pesanan #' + esc(x.ref) + '</span><b>dibayar RM' + (+x.had).toFixed(2) + '</b></div><label>Jumlah dipulangkan (RM)<input id="paAmt" type="number" step="0.01" min="0.01" max="' + x.had + '" value="' + (+x.had).toFixed(2) + '" inputmode="decimal"></label>'
        + '<label>Punca<select id="paPihak"><option value="myriderku">MYRIDERKU</option><option value="kedai">Kedai</option><option value="rider">Rider</option><option value="luar">Luar kawalan (cuaca, kemalangan)</option></select></label><label>Apa yang berlaku<input id="paSebab" maxlength="200" placeholder="cth. Nasi tumpah semasa hantar"></label><div class="mut" style="margin:8px 0">Kos ditanggung MYRIDERKU. Wallet Kedai dan Rider tidak ditolak.</div><button class="btn g" type="button" id="paOk">Masukkan ke senarai pulangan</button>';
      $('paOk').onclick = function () { var s = $('paSebab').value.trim(), amt = +$('paAmt').value; if (s.length < 8) { msg.textContent = 'Tulis apa yang berlaku (sekurang-kurangnya 8 huruf).'; return; }
        if (confirm('Pulangkan RM' + amt.toFixed(2) + ' untuk pesanan #' + x.ref + '?')) hantar('cipta', { orderId: id, amount: amt, sebab: s, pihak: $('paPihak').value }, this); };
    }, function (e) { msg.textContent = ayat(e); }).then(function () { b.disabled = false; });
  }
  function hantar(op, p, b) { b.disabled = true; V().adminPulangAduan(op, p).then(function () { $('paIsi').innerHTML = ''; $('paId').value = ''; $('paMsg').textContent = op === 'batal' ? '✅ Pulangan dibatalkan.' : '✅ Dimasukkan. Buat pindahan bank, kemudian tekan “Tanda dipulangkan” di atas.'; if (g.MRKMuatPulang) g.MRKMuatPulang(); }, function (e) { b.disabled = false; $('paMsg').textContent = ayat(e); }); }

  function mula() {
    if (!$('pkCard')) return; css();
    var t = new Date(Date.now() + 288e5).toISOString().slice(0, 7); $('pkBulan').value = t; $('pkBulan').max = t;
    $('pkGo').onclick = function () { var b = this; b.disabled = true; muat('semak').then(function () { b.disabled = false; }); };
    $('pkKira').onclick = penyata; $('pkPny').onclick = function (e) { if (e.target.id === 'pkCsv') csv(); };
    $('pkSemak').onclick = function (e) { var b = e.target.closest('[data-pks]'); if (!b) return; var s = prompt('Apa hasil siasatan? (disimpan dalam rekod audit)'); if (!s) return; b.disabled = true;
      V().adminKewangan('sahkan', { k: b.dataset.pks, sebab: s }).then(function () { return muat(); }, function (x) { b.disabled = false; alert(ayat(x)); }); };
    $('paGo').onclick = aduan;
  }
  g.MRKPusatKewangan = { muat: muat };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', mula); else mula();
})(window);
