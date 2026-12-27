/* MYRIDERKU — Kongsi Jejak (Pelanggan & Vendor).
   MRTrack.share(orderId, ref) → minta token dari pelayan (trackShareCreate) → helaian: WhatsApp / Salin / Kongsi.
   Pautan: jejak.html?t=<token rawak> — penerima boleh jejak tanpa log masuk; data ringkas sahaja; luput selepas pesanan tamat. */
(function () {
  'use strict';
  var d = document;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function base() { return location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + location.pathname.replace(/[^/]*$/, '').replace(/\/(?:c|r|v|a)\/$/, '/'); }
  function css() {
    if (d.getElementById('mrtjS')) return;
    var s = d.createElement('style'); s.id = 'mrtjS';
    s.textContent = '#mrtj{position:fixed;inset:0;z-index:9700;background:rgba(5,12,24,.58);display:flex;align-items:flex-end;justify-content:center;font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}'
      + '#mrtj .mrtj-sh{background:#fff;color:#101828;width:100%;max-width:520px;border-radius:20px 20px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));text-align:left}'
      + '@media(min-width:600px){#mrtj{align-items:center}#mrtj .mrtj-sh{border-radius:20px}}'
      + '#mrtj .mrtj-hd{display:flex;justify-content:space-between;align-items:center;gap:10px}#mrtj .mrtj-tt{font-size:18px;font-weight:700;color:#101828}'
      + '#mrtj .mrtj-x{width:36px;height:36px;min-height:0;border:0;border-radius:10px;background:#F2F4F7;color:#344054;font-size:16px;cursor:pointer;padding:0}'
      + '#mrtj .mrtj-sub{color:#667085;font-size:13.5px;margin:4px 0 12px}'
      + '#mrtj .mrtj-ln{display:flex;gap:8px}#mrtj .mrtj-ln input{flex:1;min-width:0;min-height:42px;border:1px solid #D0D5DD;border-radius:10px;padding:0 10px;font:inherit;font-size:13px;color:#344054;background:#F9FAFB}'
      + '#mrtj .mrtj-b{display:flex;align-items:center;justify-content:center;min-height:44px;border-radius:11px;border:1px solid #D0D5DD;background:#fff;color:#101828;font:inherit;font-weight:600;font-size:14px;text-decoration:none;cursor:pointer;padding:0 12px}'
      + '#mrtj .mrtj-b.mrtj-p{background:#4A0B13;border-color:#4A0B13;color:#fff}#mrtj .mrtj-gr{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}'
      + '#mrtj .mrtj-nt{font-size:12.5px;color:#667085;margin-top:12px}#mrtj .mrtj-er{color:#B42318;font-size:14px}';
    d.head.appendChild(s);
  }
  function sheet(inner) {
    css(); var old = d.getElementById('mrtj'); if (old) old.remove();
    var w = d.createElement('div'); w.id = 'mrtj';
    w.innerHTML = '<div class="mrtj-sh" role="dialog" aria-modal="true" aria-label="Kongsi jejak"><div class="mrtj-hd"><div class="mrtj-tt">Kongsi jejak penghantaran</div><button class="mrtj-x" type="button" aria-label="Tutup">✕</button></div><div class="mrtj-bd">' + inner + '</div></div>';
    d.body.appendChild(w);
    var close = function () { w.remove(); };
    w.addEventListener('click', function (e) { if (e.target === w || e.target.closest('.mrtj-x')) close(); });
    return { w: w, close: close, set: function (h) { w.querySelector('.mrtj-bd').innerHTML = h; } };
  }
  function share(orderId, ref, pc) {
    pc = pc || {};
    var s = sheet('<div class="mrtj-sub">Menyediakan pautan…</div>');
    var V = window.MYRIDERKU_V81;
    if (!V || !V.trackShare) { s.set('<div class="mrtj-er">Fungsi kongsi belum tersedia. Muat semula halaman.</div>'); return Promise.resolve(null); }
    return V.trackShare(orderId).then(function (r) {
      var tok = r && r.data && r.data.token; if (!tok) throw new Error('Pautan tidak dapat dicipta.');
      var url = base() + 'jejak.html?t=' + encodeURIComponent(tok);
      var text = window.MRKCopy ? MRKCopy.make('jejak', { tambah: ref ? '📦 Pesanan #' + ref : '' }).text + ' ' : 'Jejak penghantaran MYRIDERKU' + (ref ? ' #' + ref : '') + ' secara langsung: ';
      if (pc.tel) text = 'Salam' + (pc.nama ? ' ' + pc.nama : '') + ' 👋 Ada barang untuk anda melalui MYRIDERKU' + (ref ? ' (#' + ref + ')' : '') + ' 📦\n\n'
        + 'Menunggu barang tanpa tahu di mana ia berada memang merisaukan. Kalau kod serahan pula diberi terlalu awal, barang yang rosak atau tidak cukup sukar dibetulkan. Ramai yang tidak perasan perkara ini 🤍\n\n'
        + (pc.kod ? '🔐 Kod serahan: *' + pc.kod + '* — beri kod ini kepada Rider HANYA selepas anda menerima dan menyemak barang.\n' : '🔐 Kod serahan akan dihantar sebaik Rider mengambil barang.\n')
        + '\n👉 Jejak barang anda di sini: ';
      var wa = 'https://wa.me/' + (pc.tel ? encodeURIComponent(String(pc.tel).replace(/\D/g, '')) : '') + '?text=';
      s.set('<div class="mrtj-sub">Sesiapa yang ada pautan ini boleh melihat kedudukan Rider dan anggaran masa sampai, tanpa log masuk. Telefon, harga dan alamat bertulis tidak dipaparkan. Pautan tamat selepas pesanan selesai.</div>'
        + '<div class="mrtj-ln"><input readonly value="' + esc(url) + '" aria-label="Pautan jejak"><button class="mrtj-b" type="button" data-c="1">Salin</button></div>'
        + '<div class="mrtj-gr"><a class="mrtj-b mrtj-p" target="_blank" rel="noopener" href="' + wa + encodeURIComponent(text + url) + '">' + (pc.tel ? 'WhatsApp penerima' : 'WhatsApp') + '</a>'
        + '<button class="mrtj-b" type="button" data-n="1">' + (navigator.share ? 'Kongsi…' : 'Salin pautan') + '</button></div>'
        + '<div class="mrtj-nt">Hantar kepada penerima barang supaya mereka tahu bila Rider akan sampai.</div>');
      s.w.querySelector('[data-c]').onclick = function () {
        var b = this, inp = s.w.querySelector('.mrtj-ln input');
        (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { b.textContent = 'Disalin ✓'; }, function () { inp.select(); try { d.execCommand('copy'); b.textContent = 'Disalin ✓'; } catch (e) { } });
      };
      s.w.querySelector('[data-n]').onclick = function () {
        if (navigator.share) navigator.share({ title: 'Jejak penghantaran MYRIDERKU', text: text, url: url }).catch(function () { });
        else s.w.querySelector('[data-c]').click();
      };
      return url;
    }).catch(function (e) {
      var m = String((e && e.message) || 'Pautan tidak dapat dicipta. Cuba lagi.');
      s.set('<div class="mrtj-er">' + esc(m) + '</div>'); return null;
    });
  }
  window.MRTrack = { share: share };
})();
