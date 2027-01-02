/* 👤 Siapa yang terima? — nama & telefon penerima terus di skrin pertama Tempah (semua pengguna).
   Nombor penerima pergi ke #recv → orderContacts.recv: hanya Admin dan Rider yang menerima tugasan boleh membacanya. TIDAK disimpan di telefon atau dalam nota.
   Tanda rumah (bukan nombor telefon) ditambah pada nota Rider semasa dihantar. Harga dan aliran bayaran tidak berubah. */
(function () {
  'use strict';
  var d = document, $ = function (i) { return d.getElementById(i); }, card = $('rCard'), recv = $('recv');
  if (!card || !recv || window.MRKPenerima || /[?&]pos=1(&|$)/.test(location.search)) return;   // ke kaunter pos: penerima ialah kaunter
  var mod = 'saya', pilih = false, pick = function (k, a) { return window.MRKLembut && MRKLembut.pick ? MRKLembut.pick(k, a) : a[0]; };
  var st = d.createElement('style');
  st.textContent = '#mrP{margin:12px 0;padding:14px;border-radius:20px;background:#fff;box-shadow:0 6px 18px rgba(13,27,46,.07);color:#101828}#mrP h3{margin:0 0 10px;font-size:16px;line-height:1.3;color:#101828}'
    + '#mrP .s{display:grid;grid-template-columns:1fr 1fr;gap:8px}#mrP .s button{min-height:48px;border-radius:14px;border:1.5px solid #CFE3D8;background:#fff;color:#0B3D2A;font:700 15px Inter,system-ui,sans-serif;padding:0 8px;cursor:pointer}#mrP .s button[aria-pressed=true]{background:#0B6B45;border-color:#0B6B45;color:#fff}'
    + '#mrP .f{margin-top:12px}#mrP .f[hidden]{display:none}#mrP p{margin:0 0 4px;font-size:13.5px;line-height:1.5;color:#475467}#mrP label{display:block;margin:10px 0 4px;font-size:14px;font-weight:700;color:#101828}#mrP input{width:100%;box-sizing:border-box;min-height:50px;font-size:16px}#mrP input.bad{border-color:#B42318!important}'
    + '#mrP .e{color:#B42318;font-size:13.5px;font-weight:600;margin-top:4px}#mrP .e:empty{display:none}#mrP .k{width:100%;min-height:46px;margin-top:4px;border-radius:14px;border:1.5px dashed #0B6B45;background:#F3FAF6;color:#0B6B45;font:700 14.5px Inter,system-ui,sans-serif;cursor:pointer}'
    + '#recv,.mr-x,.tl-f:has(#recv){display:none!important}';
  d.head.appendChild(st);
  var lb = recv.previousElementSibling; if (lb && lb.tagName === 'LABEL') lb.classList.add('mr-x');
  var b = d.createElement('div'); b.id = 'mrP';
  b.innerHTML = '<h3 id="mrH">👤 Siapa yang terima barang?</h3><div class="s" role="group" aria-labelledby="mrH"><button type="button" data-p="saya" aria-pressed="true">Saya sendiri</button><button type="button" data-p="lain" aria-pressed="false">Orang lain</button></div>'
    + '<div class="f" hidden><p id="mrK"></p>' + (navigator.contacts && navigator.contacts.select ? '<button type="button" class="k">📇 Pilih daripada kenalan</button>' : '')
    + '<label for="mrN">Nama penerima</label><input id="mrN" maxlength="40" autocomplete="off" autocapitalize="characters" placeholder="Contoh: SITI"><div class="e" id="mrNE" role="alert"></div>'
    + '<label for="mrT">No. telefon penerima</label><input id="mrT" type="tel" inputmode="tel" maxlength="16" autocomplete="off" placeholder="Contoh: 012 345 6789"><div class="e" id="mrTE" role="alert"></div>'
    + '<p style="margin-top:8px">🔒 Nombor ini hanya dilihat oleh Pasukan MYRIDERKU dan Rider yang menerima tugasan anda.</p></div>'
    + '<div class="f" style="display:block"><label for="mrA">No. rumah / tanda tempat <span style="font-weight:400;color:#475467">(jika ada)</span></label><input id="mrA" maxlength="80" autocomplete="off" placeholder="Contoh: No 12, pagar biru"></div>';
  card.insertAdjacentElement('afterend', b);
  var N = $('mrN'), T = $('mrT'), F = b.querySelector('.f');
  function tel() { var x = T.value.replace(/\D/g, ''); if (x.indexOf('60') === 0) x = '0' + x.slice(2); return x; }
  function telOk() { return /^(01\d{8,9}|0[3-9]\d{7,8})$/.test(tel()); }
  function nama() { return N.value.replace(/\s+/g, ' ').trim().toUpperCase(); }
  function segerak() {   // satu sumber: #recv; kotak parcel diisi sama supaya pengguna tidak menaip dua kali
    recv.value = mod === 'lain' ? (nama() + (telOk() ? ' ' + tel() : '')).trim() : '';
    var pn = $('pcN'), pt = $('pcT'), ph = $('phone'), nm = $('name'), isi = function (e, v) { if (e && !e.dataset.ubah && d.activeElement !== e) e.value = v || ''; };
    if (!pn || pn.dataset.pos) return;
    isi(pn, mod === 'lain' ? nama() : nm && nm.value.trim()); isi(pt, mod === 'lain' ? (telOk() ? tel() : '') : ph && ph.value.trim());
  }
  ['pcN', 'pcT'].forEach(function (i) { var e = $(i); if (e) e.addEventListener('input', function () { e.dataset.ubah = '1'; }); });
  ['name', 'phone'].forEach(function (i) { var e = $(i); if (e) e.addEventListener('change', segerak); });
  function set(m) {
    mod = m; F.hidden = m !== 'lain'; ['pcN', 'pcT'].forEach(function (i) { var e = $(i); if (e) delete e.dataset.ubah; });
    [].forEach.call(b.querySelectorAll('[data-p]'), function (x) { x.setAttribute('aria-pressed', String(x.dataset.p === m)); });
    if (m === 'lain') $('mrK').textContent = pick('penerima', ['Rider sampai, tetapi tak tahu nak cari siapa? Isi nama dan nombornya supaya barang selamat ke tangan yang betul 🤍', 'Hantar untuk mak, kawan atau pelanggan? Beritahu kami siapa, biar Rider terus hubungi dia 🤍', 'Kita semua pernah tertunggu barang yang tak jumpa tuannya. Dua maklumat ini memudahkan semua orang 🤍']);
    segerak();
  }
  function ralat(e, m) { e.classList.add('bad'); $(e.id + 'E').textContent = m; e.scrollIntoView({ block: 'center', behavior: 'smooth' }); try { e.focus({ preventScroll: true }); } catch (_) {} return m; }
  b.addEventListener('click', function (ev) {
    var x = ev.target.closest('[data-p]'); if (x) { pilih = true; return set(x.dataset.p); }
    if (ev.target.closest('.k')) navigator.contacts.select(['name', 'tel'], { multiple: false }).then(function (r) {
      var c = r && r[0]; if (!c) return; N.value = String((c.name || [])[0] || '').slice(0, 40); T.value = String((c.tel || [])[0] || '').slice(0, 16); bersih(); segerak();
    }).catch(function () {});
  });
  function bersih() { [N, T].forEach(function (e) { e.classList.remove('bad'); $(e.id + 'E').textContent = ''; }); }
  [N, T].forEach(function (e) { e.addEventListener('input', function () { bersih(); segerak(); }); });
  N.addEventListener('blur', function () { N.value = nama(); });
  d.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('[data-ar]'); if (a && !pilih) set(a.dataset.ar === 'B' ? 'lain' : 'saya');   // "Hantar dari tempat saya" = biasanya kepada orang lain
    if (ev.target.closest && ev.target.closest('#rcR')) { ev.stopPropagation(); ev.preventDefault(); pilih = true; set('lain'); b.scrollIntoView({ block: 'center', behavior: 'smooth' }); setTimeout(function () { N.focus({ preventScroll: true }); }, 350); }
  }, true);
  window.MRKPenerima = {
    semak: function () {
      segerak(); if (mod !== 'lain') return '';
      if (nama().length < 2) return ralat(N, 'Isi nama penerima, atau pilih "Saya sendiri".');
      if (!telOk()) return ralat(T, 'Semak semula nombor ini. Contoh: 0123456789');
      return '';
    },
    nota: function (n) { var t = $('mrA').value.replace(/\s+/g, ' ').trim(); return (t ? '📍 ' + t + '\n' : '') + n; }
  };
  segerak();
})();
