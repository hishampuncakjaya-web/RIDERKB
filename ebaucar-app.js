/* MYRIDERKU — 🎁 E-baucar Hadiah. Tanpa parameter: beli & senarai saya. ?k=KOD: halaman hadiah (tuntut & guna). ?kedai=V: baucar untuk kedai itu. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var Q = new URLSearchParams(location.search), V = function () { return window.MYRIDERKU_V81; };
  var RM = function (n) { return 'RM' + Number(n || 0).toFixed(2); };
  var tgl = function (t) { return t ? new Date(t).toLocaleDateString('ms-MY', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'; };
  var link = function (k) { return location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + location.pathname.replace(/[^/]*$/, '') + 'ebaucar.html?k=' + encodeURIComponent(k); };
  var ST = { draf: 'Belum dibayar', semak: 'Pembayaran sedang disahkan', aktif: 'Aktif', tamat: 'Tamat tempoh' };
  var box = function (h) { $('#eb').innerHTML = h; };
  var fail = function (e) { box('<div class="ps-card">' + esc((e && e.message) || 'Ralat') + '</div>'); };
  var need = function (why) { return window.MRAuth ? MRAuth.require({ reason: why }) : Promise.resolve(); };
  function card(x) {
    return '<div class="eb-card"><div>🎁 E-baucar Hadiah MYRIDERKU</div><div class="v">' + RM(x.baki != null ? x.baki : x.nilai) + '</div>' +
      '<div>Untuk <b>' + esc(x.untuk) + '</b> daripada <b>' + esc(x.dari) + '</b></div>' + (x.ucapan ? '<div style="margin-top:8px;font-style:italic">“' + esc(x.ucapan) + '”</div>' : '') +
      '<div style="margin-top:8px;font-size:13px">' + (x.kedai ? 'Untuk ' + esc(x.kedai) : 'Boleh digunakan di semua kedai MYRIDERKU') + (x.tamat ? ' · sah hingga ' + tgl(x.tamat) : '') + '</div></div>';
  }
  var useUrl = function (x, k) { return 'customer-shop.html?' + (x.v ? 'kedai=' + encodeURIComponent(x.v) + '&' : '') + 'ebc=' + encodeURIComponent(k); };
  function share(x, k) {
    var t = window.MRKCopy ? MRKCopy.make('ebaucar', { untuk: x.untuk, dari: x.dari, nilai: RM(x.nilai), di: x.kedai ? 'di ' + x.kedai : 'untuk mana-mana kedai MYRIDERKU' }).text + ' ' : '🎁 ' + x.untuk + ', ada seseorang sedang ingat kepada awak 🤍\nMasing-masing sibuk, kadang-kadang sayang pun tak sempat diucap. Kita semua begitu.\nHari ini ' + x.dari + ' hadiahkan E-baucar ' + RM(x.nilai) + (x.kedai ? ' di ' + x.kedai : ' untuk mana-mana kedai MYRIDERKU') + '. Pilih ikut selera sendiri, rider tempatan hantar.\n👉 Tuntut hadiah awak di sini: ';
    if (navigator.share) navigator.share({ title: 'E-baucar Hadiah', text: t, url: link(k) }).catch(function () {});
    else location.href = 'https://wa.me/?text='+encodeURIComponent(window.MRKRef?MRKRef.t(t + link(k)):(t + link(k)));
  }
  /* ---------- Halaman hadiah (penerima) ---------- */
  function hadiah(k) {
    V().ebaucar('lihat', { kod: k }).then(function (r) {
      var x = r.data, h = card(x), act = '';
      if (x.status !== 'aktif') act = '<p class="ps-mut">' + esc(ST[x.status] || x.status) + '.</p>';
      else if (x.saya === 'penerima') act = x.baki > 0 ? '<a class="ps-btn" id="ebUse" style="display:block;text-align:center;text-decoration:none" href="' + useUrl(x, k) + '">Guna sekarang (' + RM(x.baki) + ') ›</a>' : '<p class="ps-mut">Baki telah habis digunakan.</p>';
      else if (x.saya === 'pembeli') act = '<button class="ps-btn" id="ebShare" type="button">📤 Kongsi kepada ' + esc(x.untuk) + '</button><p class="ps-mut">' + (x.dituntut ? '✅ Telah dituntut oleh penerima.' : 'Belum dituntut.') + '</p>';
      else act = x.dituntut ? '<p class="ps-mut">E-baucar ini sudah dituntut.</p>' : '<button class="ps-btn" id="ebClaim" type="button">🎉 Tuntut hadiah saya</button>';
      box(h + '<div class="ps-card">' + act + '<p class="ps-mut" style="margin-top:10px">Cara guna: tuntut → pilih makanan/barang di kedai → pilih bayaran online. Jumlah pesanan ditolak daripada baki; baki selebihnya kekal untuk pesanan seterusnya. Baucar tidak boleh ditunaikan.</p></div>');
      var c = $('#ebClaim'); if (c) c.onclick = function () { need('Log masuk untuk menuntut hadiah anda.').then(function () { c.disabled = true; return V().ebaucar('tuntut', { kod: k }); }).then(function () { hadiah(k); }).catch(function (e) { c.disabled = false; if (e) alert(e.message || 'Ralat'); }); };
      var s = $('#ebShare'); if (s) s.onclick = function () { share(x, k); };
    }).catch(fail);
  }
  /* ---------- Beli & senarai ---------- */
  var F = { nilai: 50 };
  function bayar(k, info, x) {
    var b = info.bayar || {};
    box(card(x) + '<div class="ps-card bb-f"><b>Langkah 2: Bayar ' + RM(x.bayar) + '</b><p class="ps-mut">Nilai ' + RM(x.nilai) + ' + caj pengurusan ' + RM(x.caj) + '. Pindahkan jumlah TEPAT ke akaun rasmi MYRIDERKU:</p>' +
      '<p>' + esc(b.bank) + '<br>No. akaun: <b>' + esc(b.acc) + '</b><br>' + esc(b.name) + '</p>' + (b.qr ? '<img src="' + esc(b.qr) + '" alt="DuitNow QR" style="max-width:220px">' : '') +
      '<label>Rujukan transaksi bank</label><input id="eRuj" maxlength="60"><label>Gambar resit (pilihan)</label><input id="eImg" type="file" accept="image/*">' +
      '<button class="ps-btn" id="eSend" type="button" style="margin-top:12px">Hantar resit</button><p class="ps-mut" id="eErr">Pasukan Pengesahan MYRIDERKU akan menyemak bayaran. Anda akan dimaklumkan bila baucar aktif.</p></div>');
    $('#eSend').onclick = function () {
      var btn = this, f = $('#eImg').files[0]; btn.disabled = true;
      (f ? shrink(f) : Promise.resolve(null)).then(function (img) { return V().ebaucar('resit', { kod: k, ruj: $('#eRuj').value, img: img }); })
        .then(function () { saya(); }).catch(function (e) { btn.disabled = false; $('#eErr').textContent = e.message || 'Ralat'; });
    };
  }
  function shrink(file) {
    return new Promise(function (ok, no) {
      var r = new FileReader(); r.onload = function () { var im = new Image(); im.onload = function () { var m = 1280, w = im.width, h = im.height, s = Math.min(1, m / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.75)); }; im.onerror = no; im.src = r.result; }; r.onerror = no; r.readAsDataURL(file);
    });
  }
  function saya() {
    Promise.all([V().ebaucar('info', {}), V().ebaucar('saya', {})]).then(function (x) {
      var info = x[0].data, list = x[1].data.list || [], kd = Q.get('kedai');
      var h = '<div class="cb-hero"><b>🎁 Hadiah yang pasti disukai.</b><span>Tak tahu nak hadiahkan apa? Takut hadiah tak kena dengan citarasa, akhirnya tersimpan saja. Kita semua pernah rasa begitu. Beri E-baucar — penerima pilih sendiri makanan atau barang kegemaran, dihantar terus ke rumah. 👇 Beli E-baucar sekarang.</span></div>' +
        '<div class="ps-card bb-f"><b>Langkah 1: Pilih hadiah</b><label>Nilai</label><div class="eb-chips" id="eN">' + info.nilai.map(function (n) { return '<button type="button" data-n="' + n + '" class="' + (n === F.nilai ? 'on' : '') + '">RM' + n + '</button>'; }).join('') + '</div>' +
        '<label>Nama penerima</label><input id="eU" maxlength="40"><label>Daripada (nama anda)</label><input id="eD" maxlength="40"><label>Ucapan</label><input id="eC" maxlength="200" placeholder="Selamat hari jadi!">' +
        (kd ? '<p class="ps-mut">Untuk kedai ini sahaja.</p>' : '<p class="ps-mut">Boleh digunakan di semua kedai MYRIDERKU.</p>') +
        '<p id="eT"></p><button class="ps-btn" id="eGo" type="button">Teruskan ke bayaran</button><p class="ps-mut" id="eE"></p></div>';
      list.forEach(function (y) {
        h += '<div class="ps-card"><b>' + (y.saya === 'penerima' ? '🎉 Diterima: ' : '🎁 Untuk ') + esc(y.saya === 'penerima' ? y.dari : y.untuk) + '</b> · ' + RM(y.nilai) + '<p class="ps-mut">' + esc(ST[y.status] || y.status) + (y.status === 'aktif' ? ' · baki ' + RM(y.baki) : '') + (y.nota ? ' · ' + esc(y.nota) : '') + '</p>' +
          (y.status === 'draf' && y.saya === 'pembeli' ? '<button class="ps-btn" type="button" data-pay="' + esc(y.kod) + '">Bayar & hantar resit</button>' : '<a href="ebaucar.html?k=' + encodeURIComponent(y.kod) + '">' + (y.saya === 'pembeli' && y.status === 'aktif' ? 'Kongsi kepada penerima ›' : 'Buka ›') + '</a>') + '</div>';
      });
      box(h);
      var tot = function () { var c = Math.ceil(F.nilai * info.cajPct) / 100; $('#eT').innerHTML = 'Jumlah bayaran: <b>' + RM(F.nilai + c) + '</b> (termasuk caj pengurusan ' + info.cajPct + '%)'; };
      tot();
      $('#eN').onclick = function (e) { var b = e.target.closest('[data-n]'); if (!b) return; F.nilai = +b.dataset.n; [].forEach.call(this.children, function (c) { c.classList.toggle('on', c === b); }); tot(); };
      $('#eGo').onclick = function () {
        var btn = this; btn.disabled = true;
        V().ebaucar('cipta', { nilai: F.nilai, untuk: $('#eU').value, dari: $('#eD').value, ucapan: $('#eC').value, v: kd || null }).then(function (r) {
          return V().ebaucar('lihat', { kod: r.data.kod }).then(function (l) { bayar(r.data.kod, info, l.data); });
        }).catch(function (e) { btn.disabled = false; $('#eE').textContent = e.message || 'Ralat'; });
      };
      $('#eb').addEventListener('click', function (e) { var p = e.target.closest('[data-pay]'); if (p) V().ebaucar('lihat', { kod: p.dataset.pay }).then(function (l) { bayar(p.dataset.pay, info, l.data); }).catch(fail); });
    }).catch(fail);
  }
  function start() {
    if (!V() || !V().ebaucar) return box('<div class="ps-card">Sambungan pelayan belum tersedia.</div>');
    var k = Q.get('k');
    if (k) return hadiah(k);
    need('Log masuk untuk membeli & melihat E-baucar anda.').then(saya).catch(function () { box('<div class="ps-card">Sila log masuk untuk meneruskan.</div>'); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
