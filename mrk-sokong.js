/* 🆘 Sokongan Pintar — sebelum buka WhatsApp Admin, pengguna pilih topik (& pesanan berkaitan jika ada).
   Mesej WhatsApp diisi automatik dengan maklumat yang Admin perlukan: peranan, nama, kedai, telefon, ID akaun,
   rujukan pesanan, halaman & versi app — supaya Admin tidak perlu bertanya semula.
   Tiada data sensitif (tiada kata laluan, tiada baki/wang, tiada maklumat bank). Tiada pelayan baharu. */
(function () {
  'use strict';
  var TOPIK = {
    vendor: [['order', '🧾', 'Masalah pesanan'], ['bayar', '💳', 'Bayaran, wallet & pengeluaran'], ['menu', '📦', 'Menu, produk & gambar'], ['kedai', '🏪', 'Profil, lokasi & waktu kedai'], ['akaun', '🔐', 'Akaun, log masuk & pengesahan'], ['cadang', '💡', 'Cadangan / pertanyaan lain']],
    rider: [['order', '🛵', 'Masalah job / pesanan'], ['topup', '💰', 'Top up wallet'], ['bayar', '💳', 'Wallet & pengeluaran'], ['akaun', '🔐', 'Akaun, KYC & pengesahan'], ['app', '📱', 'App / lokasi / notifikasi'], ['cadang', '💡', 'Cadangan / pertanyaan lain']],
    customer: [['order', '🧾', 'Masalah pesanan'], ['bayar', '💳', 'Bayaran & refund'], ['akaun', '🔐', 'Akaun & log masuk'], ['cadang', '💡', 'Cadangan / pertanyaan lain']]
  };
  var PANDU = {
    order: 'Terangkan apa berlaku (cth: item tak cukup, rider lewat, pelanggan tidak jawab).',
    bayar: 'Nyatakan jumlah & tarikh. Lampirkan tangkapan skrin resit jika ada.',
    topup: 'Nyatakan jumlah top up yang dikehendaki.',
    menu: 'Nyatakan nama produk & apa yang tidak berfungsi.',
    kedai: 'Nyatakan apa yang perlu diubah.',
    akaun: 'Nyatakan apa yang berlaku semasa log masuk / pengesahan.',
    app: 'Nyatakan model telefon & apa yang berlaku. Tangkapan skrin sangat membantu.',
    cadang: 'Tulis cadangan atau soalan anda.'
  };
  var ROLE = { vendor: 'Vendor', rider: 'Rider', customer: 'Pelanggan' };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var tm = function (t) { try { return new Date(+t).toLocaleString('ms-MY', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
  var ver = function () { try { var m = /myriderku-v[\w-]+/.exec(Object.keys(localStorage).join(' ')); return m ? m[0] : ''; } catch (e) { return ''; } };

  function msg(o, topik, ord) {
    var t = (TOPIK[o.role] || TOPIK.customer).filter(function (x) { return x[0] === topik; })[0] || ['', '', 'Lain-lain'];
    var L = ['Salam Admin MYRIDERKU 👋', '', '*' + t[1] + ' ' + t[2] + '*', '',
      'Peranan: ' + (ROLE[o.role] || o.role)];
    if (o.name) L.push('Nama: ' + o.name);
    if (o.shop) L.push('Kedai: ' + o.shop);
    if (o.phone) L.push('Telefon akaun: ' + o.phone);
    if (o.plate) L.push('No. plat: ' + o.plate);
    if (o.id) L.push('ID akaun: ' + o.id);
    if (ord) L.push('Pesanan: ' + (ord.ref || ord.id) + (ord.status ? ' (' + ord.status + ')' : '') + (ord.at ? ' · ' + tm(ord.at) : ''));
    L.push('Halaman: ' + (location.pathname.split('/').pop() || 'index.html') + (o.ver || ver() ? ' · ' + (o.ver || ver()) : ''));
    L.push('', 'Masalah / soalan:', '(' + (PANDU[topik] || PANDU.cadang) + ')', '');
    return L.join('\n');
  }
  function wa(num, text) { return 'https://wa.me/' + String(num || '').replace(/\D/g, '') + '?text=' + encodeURIComponent(text); }

  /* o = {role, wa, name, shop, phone, plate, id, orders:[{id,ref,status,at,label}], topik?} */
  function open(o) {
    o = o || {}; var T = TOPIK[o.role] || TOPIK.customer, step = o.topik ? 2 : 1, topik = o.topik || '', ords = (o.orders || []).slice(0, 6);
    var w = document.createElement('div'); w.className = 'mrk-sk';
    w.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(15,23,42,.55);display:flex;align-items:flex-end;justify-content:center';
    var B = 'display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:13px 14px;margin-top:8px;border-radius:14px;border:1px solid #e3e7ef;background:#fff;font:700 14.5px system-ui;color:#162033;cursor:pointer';
    var go = function (ord) {
      var a = document.createElement('a'); a.href = wa(o.wa, msg(o, topik, ord)); a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); shut();
    };
    var draw = function () {
      var h = '<div style="background:#fff;color:#162033;width:100%;max-width:520px;border-radius:22px 22px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom));max-height:88vh;overflow:auto">';
      if (step === 1) {
        h += '<div style="font:900 18px system-ui">💬 Sokongan MYRIDERKU</div><div style="font:600 13px system-ui;color:#667085;margin:4px 0 4px">Pilih topik. Maklumat akaun anda akan diisi automatik supaya Admin boleh bantu dengan cepat.</div><div class="sk-bl" style="font:700 12.5px system-ui;color:#067647"></div>'
          + T.map(function (x) { return '<button type="button" data-skt="' + x[0] + '" style="' + B + '"><span style="font-size:20px">' + x[1] + '</span><span>' + esc(x[2]) + '</span><span style="margin-left:auto;color:#98a2b3">›</span></button>'; }).join('');
      } else {
        h += '<div style="font:900 18px system-ui">🧾 Pesanan yang mana?</div><div style="font:600 13px system-ui;color:#667085;margin:4px 0 4px">Pilih pesanan supaya Admin terus nampak rujukannya.</div>'
          + ords.map(function (x, i) { return '<button type="button" data-sko="' + i + '" style="' + B + '"><span style="min-width:0"><b>' + esc(x.ref || x.id) + '</b> <span style="color:#667085;font-weight:600">· ' + esc(x.status || '') + '</span><br><span style="font:600 12.5px system-ui;color:#667085">' + esc(x.label || '') + (x.at ? ' · ' + tm(x.at) : '') + '</span></span><span style="margin-left:auto;color:#98a2b3">›</span></button>'; }).join('')
          + '<button type="button" data-sko="-1" style="' + B + '"><span>Pesanan lain / tiada dalam senarai</span></button>';
      }
      h += '<button type="button" data-skx="1" style="' + B + ';justify-content:center;background:#f6f8fc">' + (step === 2 && !o.topik ? '‹ Kembali' : 'Tutup') + '</button></div>';
      w.innerHTML = h; if (step === 1 && window.MRKPercaya) MRKPercaya.balas(w.querySelector('.sk-bl'));
    };
    var closed = false, onPop = function () { if (closed) return; closed = true; window.removeEventListener('popstate', onPop); w.remove(); };
    var shut = function () { if (closed) return; closed = true; window.removeEventListener('popstate', onPop); w.remove(); history.back(); };
    w.onclick = function (e) {
      var t = e.target.closest('[data-skt]'); if (t) { topik = t.dataset.skt; if (topik === 'order' && ords.length) { step = 2; draw(); } else go(null); return; }
      var r = e.target.closest('[data-sko]'); if (r) { var i = +r.dataset.sko; go(i >= 0 ? ords[i] : null); return; }
      if (e.target.closest('[data-skx]')) { if (step === 2 && !o.topik) { step = 1; draw(); } else shut(); return; }
      if (e.target === w) shut();
    };
    draw(); document.body.appendChild(w); history.pushState({ mrkSk: 1 }, ''); setTimeout(function () { window.addEventListener('popstate', onPop); }, 0);
  }
  window.MRKSokong = { open: open, msg: msg };
})();
