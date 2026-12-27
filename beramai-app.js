/* MYRIDERKU — 👥 Beli Beramai-ramai. ?id=ID → halaman tawaran (sertai, kemajuan, kongsi, pesan); ?urus=1&as=vendor → Vendor. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var Q = new URLSearchParams(location.search), ROLE = window.MYRIDERKU_ROLE || null, V = function () { return window.MYRIDERKU_V81; };
  var AUTH = function () { try { return ROLE ? firebase.app(ROLE).auth() : firebase.auth(); } catch (e) { return null; } };
  var DB = function () { try { return ROLE ? firebase.app(ROLE).database() : firebase.database(); } catch (e) { return null; } };
  var RM = function (n) { return 'RM' + Number(n || 0).toFixed(2); };
  var left = function (t) { var ms = t - Date.now(); if (ms <= 0) return 'tamat'; var h = Math.floor(ms / 36e5), m = Math.floor(ms % 36e5 / 6e4); return (h ? h + ' jam ' : '') + m + ' minit lagi'; };
  var link = function (id) { return location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + location.pathname.replace(/[^/]*$/, '') + 'beramai.html?id=' + encodeURIComponent(id); };
  var ST = { buka: '⏳ Mengumpul peserta', capai: '🎉 Sasaran tercapai — harga dibuka', tamat: 'Tamat', gagal: 'Sasaran tidak tercapai', batal: 'Dibatalkan' };
  function shareText(d) {
    if (window.MRKCopy) return MRKCopy.make(d.baki > 0 ? 'beramai' : 'beramaiok', { item: d.nama, nama: d.kedai, asal: RM(d.harga), harga2: RM(d.hargaB), sasaran: d.sasaran, baki: d.baki }).text + ' ';
    return d.baki > 0 ? '👥 Jom beli sama-sama, jimat sama-sama!\nTeringin ' + d.nama + ' tapi rasa harga tinggi sikit? Beli seorang memang tak dapat potongan.\nKita semua suka barang sedap, tapi bajet kena jaga juga 😅\nDi ' + d.kedai + ', harga turun dari ' + RM(d.harga) + ' ke ' + RM(d.hargaB) + ' kalau ' + d.sasaran + ' orang sertai. Tinggal ' + d.baki + ' orang lagi!\n👉 Sertai percuma (tiada bayaran jika tak cukup orang): '
      : '🎉 Harga beramai dah dibuka! ' + d.nama + ' di ' + d.kedai + ' cuma ' + RM(d.hargaB) + ' (asal ' + RM(d.harga) + ').\nSelalu nampak tawaran bila dah tamat? Kita semua pernah terlepas, dan rasa rugi juga 😅\nYang ini masih dibuka, siap dihantar rider tempatan.\n👉 Sertai & pesan sebelum tamat: ';
  }
  function deal(d) {
    var pct = Math.min(100, Math.round(d.peserta / d.sasaran * 100)), me = d.saya || {};
    var h = '<div class="cb-hero"><span class="ps-mut" style="color:#FFE8E3">' + esc(ST[d.status] || d.status) + '</span><b>' + esc(d.nama) + '</b><span>' + esc(d.kedai) + '</span>' +
      '<div style="margin-top:8px;font-size:30px;font-weight:900;color:#FFE27A">' + RM(d.hargaB) + '<span class="bb-old">' + RM(d.harga) + '</span></div>' +
      '<div class="jn-bar"><i style="width:' + pct + '%"></i></div><span>' + d.peserta + ' / ' + d.sasaran + ' peserta' + (d.baki ? ' · perlu ' + d.baki + ' lagi' : '') + ' · ' + esc(left(d.status === 'capai' ? d.tebusEnd : d.end)) + '</span></div>';
    var act = '';
    if (d.status === 'buka' || (d.status === 'capai' && !me.sertai && Date.now() < d.end)) act = me.sertai ? '<p class="ps-mut">✅ Anda sudah menyertai. Kongsi untuk capai sasaran lebih cepat!</p>' : '<button class="ps-btn" id="bbJoin" type="button">Sertai (percuma)</button>';
    if (d.status === 'capai' && me.sertai) act = me.guna ? '<p class="ps-mut">✅ Harga beramai sudah digunakan untuk pesanan anda.</p>' : '<a class="ps-btn" id="bbBuy" style="display:block;text-align:center;text-decoration:none" href="customer-shop.html?kedai=' + encodeURIComponent(d.v) + '&bbr=' + encodeURIComponent(d.id) + '">Pesan dengan harga ' + RM(d.hargaB) + ' ›</a>';
    h += '<div class="ps-card">' + act + '<button class="ps-btn" id="bbShare" type="button" style="margin-top:10px;background:#fff;color:#C8102E;border:1.5px solid #C8102E">📤 Kongsi kepada kawan</button>' +
      '<p class="ps-mut" style="margin-top:10px">Cara: sertai percuma → kongsi → bila ' + d.sasaran + ' orang sertai, semua peserta boleh pesan pada harga beramai (maks ' + d.maxQ + ' seorang) sehingga 24 jam selepas tawaran tamat. Tiada bayaran jika sasaran tidak tercapai.</p></div>';
    $('#bb').innerHTML = h;
    var j = $('#bbJoin'); if (j) j.onclick = function () { need().then(function () { j.disabled = true; return V().beramai('sertai', { id: d.id }); }).then(function (r) { deal(r.data); }).catch(function (e) { j.disabled = false; if (e) alert(e.message || 'Ralat'); }); };
    $('#bbShare').onclick = function () {
      var t = shareText(d), u = link(d.id);
      if (navigator.share) navigator.share({ title: 'Beli Beramai-ramai', text: t, url: u }).catch(function () {});
      else location.href = 'https://wa.me/?text='+encodeURIComponent(window.MRKRef?MRKRef.t(t + u):(t + u));
    };
  }
  function need() { var a = AUTH(); if (a && a.currentUser && !a.currentUser.isAnonymous) return Promise.resolve(); return window.MRAuth ? MRAuth.require({ reason: 'Log masuk untuk menyertai Beli Beramai.' }) : Promise.reject(new Error('Sila log masuk.')); }
  function urus(u) {
    Promise.all([V().beramai('saya', {}), DB().ref('vmenu/' + u.uid).once('value')]).then(function (x) {
      var list = x[0].data.list || [], menu = x[1].val() || {};
      var opts = Object.keys(menu).filter(function (k) { return menu[k] && menu[k].on !== false && menu[k].p > 0; }).map(function (k) { return '<option value="' + esc(k) + '">' + esc(menu[k].n) + ' · ' + RM(menu[k].p) + '</option>'; }).join('');
      var h = '<div class="cb-hero"><b>👥 Satu tawaran, berpuluh pesanan.</b><span>Promosi biasa jarang dikongsi, dan pesanan masuk satu-satu sahaja. Ramai peniaga rasa begitu. Dengan Beli Beramai-ramai, pelanggan sertai percuma &amp; <b>kongsi sendiri</b> kepada kawan — bila sasaran tercapai, peserta pesan pada harga beramai sekaligus. Diskaun ditanggung kedai. 👇 Buka tawaran pertama anda.</span></div>' +
        '<div class="ps-card bb-f"><b>Tawaran baharu</b><label>Item</label><select id="bI">' + opts + '</select><label>Diskaun (%)</label><input id="bP" type="number" min="5" max="50" value="20"><label>Sasaran peserta</label><input id="bT" type="number" min="3" max="100" value="10"><label>Tempoh (jam)</label><input id="bJ" type="number" min="6" max="72" value="24"><label>Had kuantiti seorang</label><input id="bQ" type="number" min="1" max="5" value="2">' +
        '<button class="ps-btn" id="bGo" type="button" style="margin-top:12px">Buka tawaran</button><p class="ps-mut" id="bE"></p></div>';
      list.forEach(function (d) { h += '<div class="ps-card"><b>' + esc(d.nama) + '</b> · ' + RM(d.hargaB) + ' <span class="bb-old">' + RM(d.harga) + '</span><p class="ps-mut">' + esc(ST[d.status]) + ' · ' + d.peserta + '/' + d.sasaran + ' peserta</p><a href="beramai.html?id=' + encodeURIComponent(d.id) + '" data-id="' + esc(d.id) + '">Lihat & kongsi ›</a></div>'; });
      $('#bb').innerHTML = h;
      $('#bGo').onclick = function () {
        var b = this; b.disabled = true;
        V().beramai('buka', { item: $('#bI').value, pct: +$('#bP').value, target: +$('#bT').value, jam: +$('#bJ').value, maxQ: +$('#bQ').value }).then(function () { urus(u); }).catch(function (e) { b.disabled = false; $('#bE').textContent = e.message || 'Ralat'; });
      };
    }).catch(function (e) { $('#bb').innerHTML = '<div class="ps-card">' + esc(e.message || 'Ralat') + '</div>'; });
  }
  function start() {
    if (!V() || !V().beramai) { $('#bb').innerHTML = '<div class="ps-card">Sambungan pelayan belum tersedia.</div>'; return; }
    var a = AUTH(), off = a.onAuthStateChanged(function (u) {
      off();
      if (Q.get('urus')) { if (!u || u.isAnonymous) { $('#bb').innerHTML = '<div class="ps-card">Log masuk di app Vendor dahulu.</div>'; return; } return urus(u); }
      var id = Q.get('id'); if (!id) { $('#bb').innerHTML = '<div class="cb-hero"><b>👥 Beli sama-sama, jimat sama-sama.</b><span>Beli seorang selalunya harga penuh. Bila ramai sertai, kedai beri harga beramai — dan tiada bayaran jika sasaran tak tercapai. Tawaran dibuka oleh kedai; pautannya dikongsi oleh pelanggan.</span></div><div class="ps-card">Pautan tawaran ini tidak lengkap. Minta pautan penuh daripada kawan yang berkongsi, atau lihat kedai berdekatan.<a class="ps-btn" href="customer-shop.html" style="display:block;text-align:center;margin-top:10px;text-decoration:none">🛍️ Lihat kedai berdekatan</a></div>'; return; }
      V().beramai('lihat', { id: id }).then(function (r) { deal(r.data); }).catch(function (e) { $('#bb').innerHTML = '<div class="ps-card">' + esc(e.message || 'Ralat') + '</div>'; });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
