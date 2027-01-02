/* MYRIDERKU — 💡 Kotak Cadangan (Pelanggan / Rider / Vendor). Semua tulisan melalui backend `cadangan`. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var M = $('#sv'), ROLE = (new URLSearchParams(location.search).get('r') || 'customer'), BACK = { customer: 'customer.html', rider: 'rider.html', vendor: 'vendor.html' }[ROLE] || 'customer.html', img = null, info = null;
  var toast = function (t) { var e = $('#cdToast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { e.hidden = true; }, 3800); };
  var A = function (op, d) { return window.MYRIDERKU_V81.cadangan(op, d || {}).then(function (r) { return r.data; }); };
  var dt = function (t) { return new Date(t).toLocaleDateString('ms-MY', { day: '2-digit', month: 'short', year: 'numeric' }); };
  function compress(file) { return new Promise(function (ok, no) { var r = new FileReader(); r.onerror = no; r.onload = function () { var im = new Image(); im.onerror = no; im.onload = function () { var k = Math.min(1, 1100 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.75)); }; im.src = r.result; }; r.readAsDataURL(file); }); }
  function render(list) {
    M.innerHTML = '<div class="ps-hero"><b>💡 Idea anda boleh mengubah MYRIDERKU.</b><span>Pernah rasa "kalau ada ciri ni kan senang"? Jangan simpan seorang — ramai pengguna lain mungkin fikir benda sama. Suara anda dibaca terus oleh Pasukan MYRIDERKU. 👇 Tulis cadangan anda.</span></div>'
      + '<div class="ps-card ps-f"><label>Jenis</label><select id="cJ">' + Object.keys(info.jenis).map(function (k) { return '<option value="' + k + '">' + esc(info.jenis[k]) + '</option>'; }).join('') + '</select>'
      + '<label>Bahagian</label><select id="cM">' + info.modul.map(function (m) { return '<option>' + esc(m) + '</option>'; }).join('') + '</select>'
      + '<label>Cadangan / masalah anda</label><textarea id="cT" rows="5" maxlength="1000" placeholder="Cth: Saya cadangkan ada pilihan jadualkan pesanan untuk esok pagi."></textarea>'
      + '<label>Tangkapan skrin (pilihan)</label><input id="cI" type="file" accept="image/*">'
      + '<div id="cE" style="color:#B42318;font-size:13px"></div><button type="button" class="ps-btn" id="cGo">Hantar kepada Pasukan MYRIDERKU</button></div>'
      + '<div class="ps-card"><b>Maklum balas saya</b>' + (list.length ? list.map(function (c) {
        return '<div style="border-top:1px solid #F1E8E5;padding:8px 0"><b>' + esc(c.jenisN) + '</b> · ' + esc(c.modul) + ' · <small class="ps-mut">' + dt(c.at) + '</small>'
          + '<div style="white-space:pre-wrap;font-size:13.5px;margin:4px 0">' + esc(c.teks) + '</div><span class="ps-st' + (c.status === 'tolak' ? ' x' : '') + '">' + esc(c.statusN) + '</span>'
          + (c.balas ? '<div class="ps-safe" style="margin-top:6px">💬 Pasukan MYRIDERKU: ' + esc(c.balas) + '</div>' : '') + '</div>';
      }).join('') : '<div class="ps-mut" style="margin-top:6px">Belum ada. Cadangan pertama anda mungkin jadi ciri seterusnya!</div>') + '</div>'
      + '<a class="ps-btn g" style="display:block;text-align:center;text-decoration:none" href="' + BACK + '">‹ Kembali</a>';
    $('#cI').onchange = function () { var f = this.files[0]; img = null; if (f) compress(f).then(function (d) { img = d; }).catch(function () { toast('Gambar tidak dapat diproses.'); }); };
    $('#cGo').onclick = function () {
      var b = this; b.disabled = true; $('#cE').textContent = '';
      A('hantar', { role: ROLE, jenis: $('#cJ').value, modul: $('#cM').value, teks: $('#cT').value, img: img || undefined })
        .then(function () { toast('✅ Terima kasih! Pasukan MYRIDERKU akan menyemak.'); img = null; load(); })
        .catch(function (e) { b.disabled = false; $('#cE').textContent = e.message; });
    };
  }
  function load() { return A('saya').then(function (r) { render(r.list); }).catch(function (e) { M.innerHTML = '<div class="ps-card" style="color:#B42318">' + esc(e.message) + '</div>'; }); }
  (function start(n) {
    if (!window.MYRIDERKU_V81 || !MYRIDERKU_V81.cadangan || !window.firebase || !firebase.auth) { if (n < 40) return setTimeout(function () { start(n + 1); }, 250); return; }
    A('info').then(function (i) {
      info = i; if (!i.on) { M.innerHTML = '<div class="ps-card"><b>💡 Kotak Cadangan akan dibuka tidak lama lagi.</b><br><a href="' + BACK + '">‹ Kembali</a></div>'; return; }
      var go = function () { (window.MRAuth ? MRAuth.require({ reason: 'Log masuk untuk menghantar cadangan kepada Pasukan MYRIDERKU.' }) : Promise.resolve()).then(load).catch(function () { M.innerHTML = '<div class="ps-card">Sila log masuk dahulu. <a href="' + BACK + '">‹ Kembali</a></div>'; }); };
      var u = ((window.RKB && RKB.auth) || firebase.auth()).onAuthStateChanged(function () { u(); go(); });
    }).catch(function (e) { M.innerHTML = '<div class="ps-card" style="color:#B42318">' + esc(e.message) + '</div>'; });
  })(0);
})();
