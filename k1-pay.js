/* MYRIDERKU — Bayar Dahulu (Transfer / DuitNow QR): komponen Customer.
   K1Pay.mount(box, { orderId, vendorUid?, onChange? })
   Data SENTIASA daripada pelayan (customerGetPayment). Status "dibayar" hanya selepas Pasukan Pengesahan mengesahkan — butang di sini
   cuma menghantar resit untuk disemak, tidak pernah menanda pesanan sebagai dibayar. */
(function (g) {
  if (g.K1Pay) return;
  var CSS = '.k1p{background:#4A0B13;color:#fff;border:2px solid #D3122A;border-radius:18px;padding:16px;margin:12px 0;line-height:1.55;font-size:16px}' +
    '.k1p *{color:inherit}.k1p h3{margin:0 0 6px;font-size:20px;color:#F5D77A}.k1p .amt{font-size:30px;font-weight:900;letter-spacing:.5px}' +
    '.k1p .cd{display:inline-block;background:#D3122A;color:#fff;border-radius:10px;padding:2px 10px;font-weight:800}' +
    '.k1p .qr{display:block;width:100%;max-width:280px;margin:10px auto;background:#fff;border-radius:12px;padding:8px}' +
    '.k1p ol{margin:8px 0 8px 20px;padding:0}.k1p li{margin:4px 0}.k1p b.ref{background:#F5D77A;color:#4A0B13;padding:1px 8px;border-radius:6px}' +
    '.k1p .bt{display:block;width:100%;min-height:54px;border-radius:14px;border:2px solid #D3122A;background:#13284f;color:#fff;font:800 17px system-ui;margin:8px 0;cursor:pointer}' +
    '.k1p .bt.go{background:#D3122A;border-color:#D3122A}.k1p .bt:disabled{opacity:.55;cursor:not-allowed}' +
    '.k1p input[type=text]{width:100%;box-sizing:border-box;min-height:50px;border-radius:12px;border:2px solid #D3122A;background:#fff;color:#111;font-size:17px;padding:8px 12px}' +
    '.k1p .pv{max-width:100%;max-height:240px;display:block;margin:8px auto;border-radius:10px}' +
    '.k1p .st{border-radius:12px;padding:10px;font-weight:700;margin:8px 0}.k1p .bad{background:#fee2e2;color:#7f1d1d}.k1p .good{background:#dcfce7;color:#14532d}.k1p .wait{background:#fef3c7;color:#713f12}' +
    '.k1p .msg{min-height:22px;font-weight:700}.k1p .msg.er{color:#fecaca}.k1p .msg.ok{color:#bbf7d0}.k1p small{color:#e8dcb5}.k1p [hidden]{display:none!important}' +
    /* Tema Pelanggan memaksa teks gelap dalam .card (!important) → teks kad bayaran tidak kelihatan atas latar biru gelap. Kunci warna kad di sini. */
    'html body .k1p.k1p{background:#4A0B13!important;color:#fff!important}html body .k1p.k1p *{color:inherit!important}html body .k1p.k1p h3{color:#F5D77A!important}' +
    'html body .k1p.k1p .cd{color:#fff!important}html body .k1p.k1p b.ref{color:#4A0B13!important}html body .k1p.k1p small{color:#e8dcb5!important}' +
    'html body .k1p.k1p .bad{color:#7f1d1d!important}html body .k1p.k1p .good{color:#14532d!important}html body .k1p.k1p .wait{color:#713f12!important}' +
    'html body .k1p.k1p .msg.er{color:#fecaca!important}html body .k1p.k1p .msg.ok{color:#bbf7d0!important}html body .k1p.k1p input[type=text]{color:#111!important}html body .k1p.k1p .bt{color:#fff!important}';
  CSS += '.k1p .fpxf{border:1px solid #D3122A;border-radius:12px;padding:8px 12px;margin:10px 0 2px;font-size:15px}.k1p .fpxf div{display:flex;justify-content:space-between;gap:10px}' +
    '.k1p .fpxf .t{border-top:1px dashed #D3122A;margin-top:4px;padding-top:4px;font-size:17px;color:#F5D77A}html body .k1p.k1p .fpxf .t{color:#F5D77A!important}';
  function css() { if (document.getElementById('k1p-css')) return; var s = document.createElement('style'); s.id = 'k1p-css'; s.textContent = CSS; document.head.appendChild(s); }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rm = function (n) { return 'RM' + (Number(n) || 0).toFixed(2); };
  var fpxLbl = function (f) { return f ? '🏦 Bayar FPX / Kad · ' + rm(f.total) : '🏦 Bayar FPX / Kad (Billplz)'; };
  var api = function () { return g.MYRIDERKU_V81 || {}; };

  function compress(file) {
    var C = g.RKB && g.RKB.compressImg;
    if (!C) return Promise.reject(new Error('Pemampat gambar tiada.'));
    return C(file, 1400, 0.72).then(function (d) { return d.length > 1350000 ? C(file, 1000, 0.6) : d; }).then(function (d) {
      if (d.length > 1350000) throw new Error('Gambar resit terlalu besar. Cuba tangkap layar resit sahaja.');
      return d;
    });
  }

  function mount(box, o) {
    css(); o = o || {};
    if (!box || !o.orderId) return null;
    if (box._k1) { box._k1.refresh(); return box._k1; }
    var st = { d: null, img: null, key: '', skew: 0 };
    var q = function (s) { return box.querySelector('[' + s + ']'); };
    function msg(t, ok) { var m = q('data-msg'); if (m) { m.textContent = t || ''; m.className = 'msg ' + (ok ? 'ok' : 'er'); } }
    function draw() {
      var d = st.d; if (!d) return;
      var p = d.payment || {}, s = p.status || '';
      var fpx = d.fpx || null, fee = fpx && fpx.fee > 0 ? fpx : null;
      var lr = d.lateRefund || null;
      var key = [s, p.rejectReason || '', p.payBy || 0, d.status, d.billplz ? 1 : 0, fee ? fee.fee : 0, p.billAt || 0, lr ? lr.state : '', p.duitAt || 0].join('|');
      if (key === st.key) return; st.key = key;
      if (o.onChange) try { o.onChange(d); } catch (_) {}
      var ref = String(d.ref || d.orderId), amt = rm(p.amountDue);
      if (!d.payment) { box.innerHTML = ''; return; }
      if (lr) {
        box.innerHTML = '<div class="k1p"><h3>' + (lr.state === 'done' ? '✅ Wang telah dipulangkan' : '💸 Bayaran akan dipulangkan') + '</h3>' +
          '<div>Pesanan <b class="ref">#' + esc(ref) + '</b> ' + (lr.reason === 'double_payment' ? 'sudah dibayar sebelum ini, jadi bayaran kedua anda' : (/^(cancelled|rejected)_after_paid$/.test(lr.reason) ? (lr.reason === 'rejected_after_paid' ? 'tidak dapat disediakan oleh kedai, jadi bayaran' : 'telah dibatalkan, jadi bayaran') : 'telah dibatalkan sebelum bayaran anda diterima, jadi bayaran')) + ' sebanyak <b>' + esc(rm(lr.state === 'done' && lr.refunded ? lr.refunded : lr.amount)) + '</b> ' +
          (lr.state === 'done' ? 'telah dipulangkan oleh MYRIDERKU ke akaun anda.' : 'akan dipulangkan oleh Pasukan MYRIDERKU. Anda tidak perlu buat apa-apa — Pasukan MYRIDERKU akan menghubungi anda jika perlu.') + '</div></div>';
        stop(); return;
      }
      if (p.verified) { var auto = /^verified_(?!manual)/.test(s); box.innerHTML = '<div class="k1p"><div class="st good">✅ Bayaran ' + esc(amt) + (auto ? ' disahkan automatik oleh bank. ' + (d.kind === 'kedai' ? 'Kedai kini boleh menerima pesanan anda.' : 'Kami sedang mencari Rider untuk anda.') : ' telah disahkan oleh Pasukan MYRIDERKU. Terima kasih!') + '</div></div>'; stop(); return; }
      if (s === 'expired_unpaid' || d.status === 'batal') {
        box.innerHTML = '<div class="k1p"><h3>⌛ Tempoh bayaran tamat</h3><div>Pesanan <b class="ref">#' + esc(ref) + '</b> dibatalkan kerana tiada bayaran dalam tempoh.' + (p.billAt ? ' Bil FPX untuk pesanan ini telah ditutup — tiada caj dikenakan.' : '') + '</div><small>Jika anda SUDAH membayar melalui pindahan bank, hubungi Pasukan Sokongan MYRIDERKU melalui WhatsApp dengan resit dan nombor pesanan ini. Bayaran FPX yang diterima selepas tamat tempoh akan dipulangkan secara automatik oleh Pasukan MYRIDERKU.</small></div>';
        stop(); return;
      }
      if (s === 'proof_submitted') {
        box.innerHTML = '<div class="k1p"><h3>⏳ Menunggu pengesahan bayaran</h3><div class="st wait">Resit anda sudah diterima. Pasukan Pengesahan sedang menyemak penyata bank. Pesanan anda TIDAK akan dibatalkan semasa semakan.</div><small>Jumlah: ' + esc(amt) + ' · Rujukan: #' + esc(ref) + '</small></div>';
        return;
      }
      var t = d.payTo || {}, rej = s === 'proof_rejected';
      box.innerHTML = '<div class="k1p"><h3>💳 Bayar dahulu untuk teruskan pesanan</h3>' +
        (rej ? '<div class="st bad">❌ Resit ditolak: ' + esc(p.rejectReason || '') + '<br>Sila hantar resit yang betul.</div>' : '') +
        '<div>Bayar jumlah TEPAT</div><div class="amt">' + esc(amt) + '</div>' +
        '<div>Masa tinggal: <span class="cd" data-cd>--:--</span></div><small>Tiada bayaran dalam tempoh → pesanan dibatalkan automatik dan bil ditutup.</small>' +
        (d.billplz ? (fee ? '<div class="fpxf" data-fpxf><div><span>Jumlah pesanan</span><b>' + esc(amt) + '</b></div><div><span>Caj pemprosesan FPX / Kad</span><b>' + esc(rm(fee.fee)) + '</b></div><div class="t"><span>Jumlah bayaran FPX</span><b>' + esc(rm(fee.total)) + '</b></div></div>' : '') +
          '<button class="bt go" type="button" data-fpx>' + esc(p.billAt ? '🏦 Sambung bayar FPX / Kad' + (fee ? ' · ' + rm(fee.total) : '') : fpxLbl(fee)) + '</button>' +
          (p.billAt ? '<div class="st wait">Bil FPX anda sudah dibuka. Tekan butang di atas untuk sambung bayar bil yang SAMA (tiada bil kedua). Bil ditutup automatik bila masa tamat.</div>' : '') +
          '<small>Disahkan automatik oleh bank.' + (fee ? ' Caj pemprosesan ditanggung pembayar; Transfer/QR manual di bawah tiada caj ini.' : '') + ' Atau bayar manual di bawah:</small>' : '') +
        (p.duitAt ? '<div class="st good" style="font-weight:800">💚 Bayaran anda telah dikesan masuk. Pasukan MYRIDERKU sedang membuat pengesahan akhir — tiada tindakan lain diperlukan. Terima kasih BOSS!</div>' : '') +
        (t.qr ? '<img class="qr" src="' + esc(t.qr) + '" alt="DuitNow QR MYRIDERKU">' +
          '<button class="bt go" type="button" data-saveqr>💾 Simpan QR ke galeri</button>' +
          '<div class="st wait" style="font-size:13px"><b>Bayar guna telefon yang sama?</b> Tekan <b>Simpan QR</b>, buka app bank → <b>DuitNow QR / Scan</b> → pilih ikon <b>🖼️ Galeri</b> dan pilih gambar QR tadi. Atau guna <b>Salin no. akaun</b> di bawah.</div>' : '') +
        ((t.bank || t.acc) ? '<div style="text-align:center"><b>' + esc(t.bank) + '</b><br>No. akaun: <b>' + esc(t.acc) + '</b><br>' + esc(t.name) + '</div>' : '') +
        (!t.qr && !t.acc ? '<div class="st bad">Maklumat akaun bayaran belum ditetapkan oleh Pasukan MYRIDERKU. Hubungi Pasukan Sokongan MYRIDERKU melalui WhatsApp.</div>' : '') +
        (t.acc ? '<button class="bt" type="button" data-copy>📋 Salin no. akaun</button>' : '') +
        '<ol><li>Buka app bank anda (DuitNow QR atau pindahan ke akaun di atas).</li><li>Masukkan jumlah tepat <b>' + esc(amt) + '</b> <button class="bt" type="button" data-copyamt style="display:inline-block;width:auto;padding:4px 10px;margin:0 0 0 4px">📋 Salin</button></li>' +
        '<li>Di ruang rujukan, tulis nombor pesanan <b class="ref">' + esc(ref) + '</b>.</li><li>Tangkap layar resit dan muat naik di bawah.</li></ol>' +
        (d.uploadReady ? '' : '<div class="st wait">Muat naik resit belum diaktifkan. Selepas bayar, hantar resit kepada Pasukan MYRIDERKU melalui WhatsApp dengan nombor pesanan <b>#' + esc(ref) + '</b>.</div>') +
        '<div' + (d.uploadReady ? '' : ' hidden') + '><button class="bt" type="button" data-pick>📷 Pilih gambar resit</button><input type="file" accept="image/*" data-file hidden>' +
        '<img class="pv" data-pv alt="Pratonton resit" hidden>' +
        '<label><small>No. rujukan transaksi bank (jika ada)</small><input type="text" data-refin maxlength="60" placeholder="cth. MBB123456789" autocomplete="off"></label>' +
        '<button class="bt go" type="button" data-send disabled>Hantar resit untuk disemak</button></div>' +
        '<div class="msg" data-msg></div></div>';
      var ca = q('data-copyamt'); if (ca) ca.onclick = function () { try { navigator.clipboard.writeText(String(amt).replace(/[^\d.]/g, '')); ca.textContent = 'Disalin ✓'; } catch (_) {} };
      var sq = q('data-saveqr'); if (sq) sq.onclick = function () {
        var nm = 'QR-MYRIDERKU-' + String(ref || 'bayar').replace(/[^\w-]/g, '') + '.png', old = sq.textContent; sq.disabled = true; sq.textContent = '⏳ Menyimpan…';
        var fin = function (ok) { sq.disabled = false; sq.textContent = ok ? '✓ QR disimpan — buka app bank → Scan → 🖼️ Galeri' : old; };
        var dl = function (u) { var a = document.createElement('a'); a.href = u; a.download = nm; document.body.appendChild(a); a.click(); a.remove(); };
        fetch(t.qr).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) {
          var f = null; try { f = new File([b], nm, { type: b.type || 'image/png' }); } catch (_) {}
          if (f && navigator.canShare && navigator.canShare({ files: [f] }) && /iPhone|iPad/i.test(navigator.userAgent)) {
            return navigator.share({ files: [f], title: 'QR MYRIDERKU' }).then(function () { fin(true); }, function () { fin(false); });   /* iPhone: Kongsi → Simpan Imej */
          }
          var u = URL.createObjectURL(b); dl(u); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); fin(true);
        }).catch(function () { try { window.open(t.qr, '_blank'); } catch (_) {} sq.disabled = false; sq.textContent = 'Tekan lama gambar QR → Simpan imej'; });
      };
      var cp = q('data-copy'); if (cp) cp.onclick = function () { try { navigator.clipboard.writeText(String(t.acc).replace(/\s/g, '')); cp.textContent = 'Disalin ✓'; } catch (_) {} };
      var fx = q('data-fpx'); if (fx) fx.onclick = function () {
        fx.disabled = true; fx.textContent = 'Membuka Billplz…'; msg('');
        api().paymentCreate({ purpose: o.vendorUid ? 'marketplace' : 'order', orderId: o.orderId, vendorUid: o.vendorUid || '' }).then(function (r) {
          var x = (r && (r.data || r)) || {}, u = x.url;
          if (!(u && /^https:\/\//.test(u))) throw new Error('Pautan bayaran tidak diterima.');
          /* Jika jumlah sebenar pelayan berbeza daripada paparan (contoh: Admin ubah kadar), minta pengesahan dahulu. */
          var shown = fee ? fee.total : p.amountDue;
          if (x.amount != null && Math.abs(Number(x.amount) - Number(shown)) > 0.001 &&
              !window.confirm('Jumlah bayaran FPX: ' + rm(x.amount) + (x.fee ? ' (termasuk caj pemprosesan ' + rm(x.fee) + ')' : '') + '. Teruskan ke Billplz?')) { fx.disabled = false; fx.textContent = fpxLbl(fee); return; }
          location.href = u;
        }).catch(function (e) { fx.disabled = false; fx.textContent = fpxLbl(fee); msg('⚠️ ' + ((e && e.message) || 'Billplz tidak dapat dibuka.')); });
      };
      if (!d.uploadReady) return;
      q('data-pick').onclick = function () { q('data-file').click(); };
      q('data-file').onchange = function (e) {
        var f = e.target.files && e.target.files[0]; if (!f) return; msg('Memproses gambar…', true);
        compress(f).then(function (x) { st.img = x; var pv = q('data-pv'); pv.src = x; pv.hidden = false; q('data-send').disabled = false; msg('Resit sedia. Tekan "Hantar resit".', true); },
          function (er) { st.img = null; q('data-send').disabled = true; msg(er.message || 'Gambar tidak dapat dibaca.'); });
      };
      q('data-send').onclick = function () {
        var b = q('data-send'); if (!st.img) { msg('Pilih gambar resit dahulu.'); return; }
        b.disabled = true; b.textContent = '⏳ Menghantar…';
        api().submitPaymentProof(o.orderId, st.img, q('data-refin').value.trim(), o.vendorUid || '').then(function () {
          msg('✅ Resit dihantar. Menunggu pengesahan Pasukan Pengesahan.', true); st.img = null; refresh();
        }, function (e) { b.disabled = false; b.textContent = 'Hantar resit untuk disemak'; msg('⚠️ ' + ((e && e.message) || 'Resit tidak dapat dihantar. Cuba lagi.')); });
      };
    }
    function tick() {
      var d = st.d, cd = q('data-cd'); if (!d || !d.payment || !cd) return;
      var left = Math.max(0, Number(d.payment.payBy || 0) - (Date.now() + st.skew));
      cd.textContent = Math.floor(left / 60000) + ':' + String(Math.floor(left / 1000) % 60).padStart(2, '0');
      if (left <= 0) { cd.textContent = 'tamat'; var s = q('data-send'); if (s) s.disabled = true; }
    }
    function refresh() {
      var f = api().customerGetPayment; if (!f) return Promise.resolve();
      return f(o.orderId, o.vendorUid || '').then(function (r) {
        st.d = r && r.data; if (st.d && st.d.serverTime) st.skew = st.d.serverTime - Date.now();
        draw(); tick();
      }, function (e) { if (!st.d) box.innerHTML = '<div class="k1p"><div class="st bad">Status bayaran tidak dapat dimuat: ' + esc((e && e.message) || '') + '</div></div>'; });
    }
    var t1 = setInterval(function () { if (!document.body.contains(box)) return stop(); tick(); }, 1000);
    var t2 = setInterval(function () { if (!document.hidden) refresh(); }, 20000);
    function stop() { clearInterval(t1); clearInterval(t2); }
    box._k1 = { refresh: refresh, stop: stop };
    refresh();
    return box._k1;
  }
  g.K1Pay = { mount: mount };
})(window);
