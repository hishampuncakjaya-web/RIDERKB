/* MYRIDERKU — 🛍️ Pasar MYRIDERKU (frontend). Semua data melalui backend `pasar` (tiada tulisan terus ke RTDB).
   Wang barang antara pembeli & penjual; MYRIDERKU menyediakan tempat, chat selamat & Rider untuk menghantar. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rm = function (n) { return 'RM' + (+n || 0).toFixed(2); };
  var PTX = { bulan: '/bulan', hari: '/hari', jam: '/jam', sekali: '' }, KL = ['Jawatan Kosong', 'Rumah & Bilik Sewa', 'Hartanah Dijual', 'Kelas & Tuisyen'];
  var price = function (x) { return rm(x.p) + (x.pt ? (PTX[x.pt] || '') : ''); };
  var condT = function (x) { return x.cat === 'Jawatan Kosong' ? 'Gaji' : x.cat === 'Rumah & Bilik Sewa' ? 'Sewa' : x.cat === 'Hartanah Dijual' ? 'Harga jual' : x.cond ? (x.cond === 'baru' ? 'Baru' : 'Terpakai') : 'Yuran'; };
  var V = function () { return window.MYRIDERKU_V81; };
  var Q = new URLSearchParams(location.search);
  var S = { tab: 'beli', cat: Q.get('cat') || '', q: (Q.get('q') || '').trim().slice(0, 60), cats: [], near: false, geo: null, unread: 0 };
  var box = $('#ps');
  function toast(t) { var e = $('#psToast'); e.textContent = t; e.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(function () { e.hidden = true; }, 3500); }
  function errMsg(e) { return String((e && e.message) || e || 'Ralat').replace(/^[a-z-]+:\s*/i, ''); }
  function call(op, d) { return V().pasar(op, d || {}).then(function (r) { return r.data; }); }
  function ago(t) { var m = Math.round((Date.now() - t) / 60000); return m < 60 ? Math.max(1, m) + ' min' : m < 1440 ? Math.round(m / 60) + ' jam' : Math.round(m / 1440) + ' hari'; }
  function member() { return window.MRAuth ? MRAuth.require({ reason: 'Log masuk untuk menjual atau menghubungi penjual di Pasar.' }) : Promise.resolve(firebase.auth().currentUser); }
  function head() {
    return (S.tab === 'beli' ? '<div class="ps-hero"><b>Barang lama masih elok? Jadikan duit.</b><span>Ia makan ruang di stor, sedangkan ada yang sedang mencarinya. Kita semua pernah begitu 🤍 Iklankan, kemudian chat terus dalam app.</span><button type="button" class="ps-ikl" data-tab="jual">➕ Iklankan barang, percuma</button></div>' : '') +
      '<div class="ps-tabs">' + [['beli', '🛒 Beli'], ['jual', '➕ Jual barang'], ['mine', '📦 Iklan saya'], ['inbox', '💬 Mesej' + (S.unread ? ' <span class="ps-badge">' + S.unread + '</span>' : '')]].map(function (t) {
        return '<button type="button" data-tab="' + t[0] + '" class="' + (S.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
  }
  function off() {
    box.innerHTML = '<div class="ps-hero"><b>Pasar MYRIDERKU</b><span>Akan datang</span></div><div class="ps-card">Pasar MYRIDERKU sedang disediakan dan akan dibuka tidak lama lagi. Terima kasih kerana bersabar.<button class="ps-btn g" type="button" onclick="history.length>1?history.back():location.href=\'customer.html\'">‹ Kembali</button></div>';
  }
  /* ---------- Beli ---------- */
  function beli() {
    box.innerHTML = head() + '<div class="ps-search"><input id="psQ" placeholder="Cari barang atau kawasan…" value="' + esc(S.q) + '"><button class="ps-chip ' + (S.near ? 'on' : '') + '" id="psNear" type="button">📍 Dekat</button></div>' +
      '<div class="ps-cats">' + [''].concat(S.cats).map(function (c) { return '<button type="button" class="ps-chip ' + (S.cat === c ? 'on' : '') + '" data-cat="' + esc(c) + '">' + esc(c ? c.split(' & ')[0] : 'Semua') + '</button>'; }).join('') + '</div><div id="psList" class="ps-mut" style="margin-top:12px">Memuatkan…</div>';
    var t; $('#psQ').oninput = function () { clearTimeout(t); var v = this.value; t = setTimeout(function () { S.q = v.trim(); load(); }, 400); };
    $('#psNear').onclick = function () {
      if (S.near) { S.near = false; return beli(); }
      if (!navigator.geolocation) return toast('Peranti tidak menyokong lokasi.');
      navigator.geolocation.getCurrentPosition(function (p) { S.geo = [p.coords.latitude, p.coords.longitude]; S.near = true; beli(); }, function () { toast('Lokasi tidak dibenarkan.'); }, { timeout: 8000 });
    };
    load();
  }
  function load() {
    var d = { cat: S.cat || undefined, q: S.q || undefined };
    if (S.near && S.geo) { d.near = 1; d.lat = S.geo[0]; d.lng = S.geo[1]; }
    call('list', d).then(function (r) {
      if (!r.enabled) return off();
      var el = $('#psList'); if (!el) return;
      if (!r.items.length) { el.innerHTML = '<div class="ps-card">' + (S.q || S.cat ? 'Belum ada barang untuk carian ini — cuba kata lain atau kategori lain. 🔍' : '<b>Pasar kawasan anda masih kosong… peluang anda!</b><br>Iklan pertama paling menonjol. Ada barang tak guna di rumah? <b>👉 Tekan ➕ Jual barang</b> — percuma.') + '</div>'; return; }
      el.className = 'ps-grid';
      el.innerHTML = r.items.map(function (x) {
        return '<button type="button" class="ps-it" data-id="' + esc(x.id) + '">' + (x.img[0] ? '<img loading="lazy" src="' + esc(x.img[0]) + '" alt="' + esc(x.t) + '">' : '<span class="ph"></span>') +
          (x.boost ? '<em class="ps-bo">⭐ Ditonjolkan</em>' : x.ejen ? '<em class="ps-bo" style="background:#067647">✅ Ejen</em>' : '') + '<div><b>' + price(x) + '</b><span>' + esc(x.t) + '</span><small>📍 ' + esc(x.area) + (x.km != null && x.km < 9000 ? ' · ' + x.km + ' km' : '') + ' · ' + ago(x.at) + '</small></div></button>';
      }).join('');
    }).catch(function (e) { var el = $('#psList'); if (el) el.innerHTML = '<div class="ps-card">Tak dapat memuatkan Pasar: ' + esc(errMsg(e)) + '</div>'; });
  }
  /* ---------- Kongsi iklan (kod Affiliate dimasukkan oleh mrk-ref.js) ---------- */
  var KG = { aku: [['Barang ini masih elok, cuma kami sudah jarang guna.', 'Sayang kalau tersimpan sahaja. Mungkin anda atau kawan sedang mencarinya 🤍'], ['Saya sedang mencari rumah baharu untuk barang ini.', 'Daripada terbiar, lebih baik ia membantu orang lain. Kita semua ada barang begini 🤍']],
    lain: [['Ternampak iklan ini dan teringat kepada anda.', 'Mencari barang yang sesuai memang penat. Mungkin ini yang dicari 🤍'], ['Ada sesiapa sedang mencari barang ini?', 'Kadang-kadang ia terlepas pandang. Tolong panjangkan kepada yang memerlukan 🤍']], n: 0 };
  function kongsi(id, t, area, aku) {
    var A = aku ? KG.aku : KG.lain, k = A[KG.n++ % A.length], x = k[0] + '\n\n🛍️ *' + t + '*' + (area ? '\n📍 ' + area : '') + '\n\n' + k[1] + '\n\nLihat gambar & chat terus 👉 https://myriderku.com/pasar.html?id=' + encodeURIComponent(id);
    if (window.MRKRef) x = MRKRef.t(x);
    var wa = function () { location.href = 'https://wa.me/?text=' + encodeURIComponent(x); };
    if (navigator.share) navigator.share({ text: x }).catch(function (e) { if (e && e.name !== 'AbortError') wa(); }); else wa();
  }
  /* ---------- Butiran ---------- */
  function detail(id) {
    box.innerHTML = '<div class="ps-card ps-mut">Memuatkan…</div>';
    call('get', { id: id }).then(function (r) {
      var x = r.item;
      box.innerHTML = '<button class="ps-chip" type="button" data-tab="beli">‹ Kembali</button><div class="ps-card">' +
        (x.img.length ? '<div class="ps-gal">' + x.img.map(function (u) { return '<img src="' + esc(u) + '" alt="' + esc(x.t) + '">'; }).join('') + '</div>' : '') +
        '<div style="font-size:22px;font-weight:900;color:#D3122A;margin-top:10px">' + price(x) + '</div><div style="font-size:17px;font-weight:800">' + esc(x.t) + '</div>' +
        '<div class="ps-mut">' + esc(x.cat) + ' · ' + condT(x) + ' · 📍 ' + esc(x.area) + ' · ' + ago(x.at) + ' lalu · ' + (x.views || 0) + ' tontonan</div>' +
        (x.st === 'terjual' ? '<div class="ps-st x" style="margin-top:6px">TERJUAL</div>' : '') +
        '<p style="white-space:pre-wrap;margin:12px 0">' + esc(x.d || '') + '</p><div class="ps-mut">Penjual: <b>' + esc(x.n) + '</b>' + (x.ejen ? ' <span class="ps-st" style="background:#ECFDF3;color:#067647">✅ Ejen Berdaftar ' + esc(x.ejen.ren) + ' · ' + esc(x.ejen.agensi) + '</span>' : '') + '</div>' +
        (x.st === 'aktif' ? '<button class="ps-btn' + (r.mine ? '' : ' g') + '" type="button" data-kg="' + esc(x.id) + '" data-aku="' + (r.mine ? 1 : '') + '" data-t="' + esc(x.t) + '" data-ar="' + esc(x.area) + '">↗ Kongsi iklan ini</button>' : '') +
        (r.mine ? '<button class="ps-btn g" type="button" data-tab="mine">Urus iklan ini di Iklan saya</button>' :
          (x.st === 'aktif' ? '<button class="ps-btn" id="psChat" type="button">💬 Chat ' + (x.cat === 'Jawatan Kosong' ? 'majikan' : x.cat === 'Rumah & Bilik Sewa' || x.cat === 'Hartanah Dijual' ? (x.ejen ? 'ejen' : 'pemilik') : 'penjual') + '</button>' + (KL.indexOf(x.cat) >= 0 ? '' : '<a class="ps-btn g" style="display:block;text-align:center;text-decoration:none" href="customer.html?pasar=1&n=' + encodeURIComponent('Pasar MYRIDERKU: ' + x.t) + '">🛵 Tempah Rider hantar barang</a>') : '') +
          (x.cat === 'Jawatan Kosong' ? '<div class="ps-safe" style="border-color:#B42318"><b>⚠️ Awas penipuan kerja:</b> Majikan sebenar TIDAK meminta yuran, deposit, pembelian produk atau tugasan "like/follow". Jangan serah IC, akaun bank atau kata laluan. Laporkan iklan yang mencurigakan.</div>' : (x.cat === 'Rumah & Bilik Sewa' || x.cat === 'Hartanah Dijual') ? '<div class="ps-safe" style="border-color:#B42318"><b>⚠️ Awas:</b> Semak pendaftaran ejen di laman rasmi LPPEH dan hak milik hartanah sebelum membayar. Lihat rumah/bilik dan sahkan pemilik sebelum membayar sebarang deposit. Minta perjanjian sewa bertulis.</div>' : '') +
          '<button class="ps-btn g" id="psRpt" type="button">🚩 Laporkan iklan</button>') +
        '<div class="ps-safe"><b>Tip selamat:</b> Jumpa di tempat awam atau guna Rider MYRIDERKU. Periksa barang sebelum bayar. Jangan bayar deposit kepada orang yang tidak dikenali. Bayaran barang dibuat terus antara pembeli dan penjual.</div></div>';
      var c = $('#psChat'); if (c) c.onclick = function () { member().then(function () { thread(x.id + '_' + firebase.auth().currentUser.uid, x); }).catch(function () {}); };
      var rp = $('#psRpt'); if (rp) rp.onclick = function () { member().then(function () { var why = prompt('Kenapa iklan ini perlu disemak? (cth. penipuan, barang dilarang)'); if (why === null) return; return call('report', { id: x.id, why: why }).then(function (r2) { toast(r2.already ? 'Anda sudah melaporkan iklan ini.' : 'Terima kasih. Pasukan MYRIDERKU akan menyemak.'); }); }).catch(function (e) { if (e && e.code !== 'busy') toast(errMsg(e)); }); };
    }).catch(function (e) { box.innerHTML = '<div class="ps-card">' + esc(errMsg(e)) + '<button class="ps-btn g" type="button" data-tab="beli">‹ Kembali</button></div>'; });
  }
  /* ---------- Jual ---------- */
  var imgs = [];
  function compress(file) { return new Promise(function (ok, no) { var r = new FileReader(); r.onerror = no; r.onload = function () { var im = new Image(); im.onerror = no; im.onload = function () {
    var max = 1280, q = 0.82, out; for (var i = 0; i < 8; i++) { var k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); out = c.toDataURL('image/jpeg', q); if (out.length < 340000) return ok(out); max = Math.round(max * 0.8); q = Math.max(0.5, q - 0.07); } no(new Error('besar')); }; im.src = r.result; }; r.readAsDataURL(file); }); }
  function jual() {
    Promise.resolve().then(function () {   /* borang dibuka terus; log masuk hanya semasa Terbitkan */
      imgs = [];
      box.innerHTML = head() + '<div class="ps-card ps-f"><b>Iklankan barang anda</b><div class="ps-mut">Ambil gambar, tulis harga, siap. Pembeli chat dalam app, jadi nombor telefon anda tak perlu didedahkan. Percuma, aktif 30 hari. Log masuk hanya semasa menerbitkan.</div>' +
        '<label>Gambar sebenar (1–3)</label><input id="fImg" type="file" accept="image/*" multiple><div class="ps-thumbs" id="fTh"></div>' +
        '<label>Tajuk</label><input id="fT" maxlength="70" placeholder="cth. Kipas berdiri KDK, elok">' +
        '<label>Harga (RM)</label><input id="fP" type="number" inputmode="decimal" min="1" max="20000" step="0.5">' +
        '<label>Kategori</label><select id="fC">' + S.cats.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</select>' +
        '<div id="fKw"><label>Keadaan</label><select id="fK"><option value="terpakai">Terpakai</option><option value="baru">Baru</option></select></div>' +
        '<div id="fPw" hidden><label>Jenis harga</label><select id="fPt"><option value="bulan">Sebulan</option><option value="hari">Sehari</option><option value="jam">Sejam</option><option value="sekali">Sekali / runding</option></select></div>' +
        '<label>Kawasan</label><input id="fA" maxlength="40" placeholder="cth. Kota Bharu">' +
        '<label>Penerangan</label><textarea id="fD" rows="4" maxlength="800" placeholder="Keadaan, saiz, sebab jual… (tanpa nombor telefon; pembeli chat dalam app)"></textarea>' +
        '<label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" id="fL" style="width:auto"> Tunjukkan anggaran jarak (lokasi dibundarkan ~1 km)</label>' +
        '<div class="ps-safe">Dilarang: dadah, senjata, arak, rokok/vape, ubat, haiwan dilindungi, barang tiruan/curi, akaun & dokumen, pelaburan/pinjaman, judi. Iklan yang melanggar akan disekat.</div>' +
        '<button class="ps-btn" id="fGo" type="button">Terbitkan iklan</button></div>' +
        '<div class="ps-card ps-f" id="ejBox" hidden><b>🏡 Ejen hartanah berdaftar?</b><div class="ps-mut">Mohon lencana <b>✅ Ejen Berdaftar</b> — Pasukan Pengesahan menyemak No. pendaftaran anda dengan daftar rasmi.</div><div id="ejSt"></div>' +
        '<label>Nama penuh</label><input id="ejN" maxlength="60"><label>No. REN / REA / PEA</label><input id="ejR" maxlength="20" placeholder="cth: REN 12345"><label>Agensi</label><input id="ejA" maxlength="80">' +
        '<label style="display:flex;gap:8px;font-weight:600"><input type="checkbox" id="ejS" style="width:auto">Saya sahkan maklumat ini benar.</label><button class="ps-btn g" id="ejGo" type="button">Mohon lencana</button></div>';
      $('#fC').onchange = function () { var k = KL.indexOf(this.value) >= 0, j = this.value === 'Jawatan Kosong'; $('#fKw').hidden = k; $('#fPw').hidden = !k;
        $('#fP').previousElementSibling.textContent = j ? 'Gaji (RM)' : this.value === 'Rumah & Bilik Sewa' ? 'Sewa (RM)' : this.value === 'Hartanah Dijual' ? 'Harga jual (RM)' : this.value === 'Kelas & Tuisyen' ? 'Yuran (RM)' : 'Harga (RM)';
        $('#fImg').previousElementSibling.textContent = j ? 'Gambar / poster (pilihan, maks 3)' : 'Gambar sebenar (1–3)'; };
      var fco = $('#fC').onchange; $('#fC').onchange = function () { fco.call(this); var h = this.value === 'Rumah & Bilik Sewa' || this.value === 'Hartanah Dijual'; $('#ejBox').hidden = !h;
        if (h && !S.ejT) { S.ejT = 1; call('ejenSaya').then(function (r) { var e = r.ejen; if (e) $('#ejSt').innerHTML = '<div class="ps-safe">' + (e.status === 'lulus' ? '✅ Anda Ejen Berdaftar (' + esc(e.ren) + ').' : e.status === 'menunggu' ? '⏳ Permohonan sedang disemak oleh Pasukan Pengesahan.' : 'Ditolak: ' + esc(e.sebab || '')) + '</div>'; }).catch(function () {}); } };
      $('#ejGo').onclick = function () { var b = this; b.disabled = true; member().then(function () { return call('ejen', { nama: $('#ejN').value, ren: $('#ejR').value, agensi: $('#ejA').value, setuju: $('#ejS').checked }); }).then(function () { toast('✅ Permohonan dihantar kepada Pasukan MYRIDERKU.'); $('#ejSt').innerHTML = '<div class="ps-safe">⏳ Permohonan sedang disemak oleh Pasukan Pengesahan.</div>'; }).catch(function (e) { b.disabled = false; toast(errMsg(e)); }); };
      var DR = ['fT', 'fP', 'fA', 'fD'], simpan = function () { try { var o = {}; DR.forEach(function (k) { o[k] = $('#' + k).value; }); sessionStorage.setItem('ps_draf', JSON.stringify(o)); } catch (_) {} };
      try { var lama = JSON.parse(sessionStorage.getItem('ps_draf') || '{}'); DR.forEach(function (k) { if (lama[k]) $('#' + k).value = lama[k]; }); } catch (_) {}
      DR.forEach(function (k) { $('#' + k).addEventListener('input', simpan); });   /* teks tidak hilang jika halaman dimuat semula selepas log masuk */
      if (S.cat && S.cats.indexOf(S.cat) >= 0) { $('#fC').value = S.cat; $('#fC').onchange(); }
      $('#fImg').onchange = function () { var fs = [].slice.call(this.files || [], 0, 3); imgs = []; $('#fTh').innerHTML = '';
        Promise.all(fs.map(compress)).then(function (a) { imgs = a; $('#fTh').innerHTML = a.map(function (d) { return '<img src="' + d + '" alt="">'; }).join(''); }).catch(function () { toast('Gambar tidak dapat diproses. Cuba gambar lain.'); }); };
      $('#fGo').onclick = function () {
        var b = this, d = { t: $('#fT').value, p: +$('#fP').value, cat: $('#fC').value, cond: $('#fK').value, pt: $('#fPt').value, area: $('#fA').value, d: $('#fD').value, img: imgs };
        if (!imgs.length && d.cat !== 'Jawatan Kosong') return toast('Sertakan sekurang-kurangnya 1 gambar.');
        var go = function () { b.disabled = true; b.textContent = 'Memuat naik…'; call('create', d).then(function (r) { try { sessionStorage.removeItem('ps_draf'); } catch (_) {} toast('✅ Iklan diterbitkan. Kongsikan supaya lebih ramai nampak 🤍'); detail(r.id); }).catch(function (e) { b.disabled = false; b.textContent = 'Terbitkan iklan'; toast(errMsg(e)); }); };
        member().then(function () { if ($('#fL').checked && navigator.geolocation) navigator.geolocation.getCurrentPosition(function (p) { d.lat = p.coords.latitude; d.lng = p.coords.longitude; go(); }, go, { timeout: 8000 }); else go(); })
          .catch(function (e) { if (e && e.code === 'busy') return; toast('Iklan anda masih ada di sini 🤍 Log masuk bila sedia untuk menerbitkannya.'); });
      };
    }).catch(function () { S.tab = 'beli'; beli(); });
  }
  /* ---------- Iklan saya ---------- */
  /* ⭐ Iklan Tonjol (berbayar): pindahan ke akaun MYRIDERKU + resit; Admin sahkan. */
  function tonjol(id) {
    var T = S.tj; if (!T) return;
    var pend = (T.reqs || []).filter(function (r) { return r.status === 'menunggu'; })[0];
    var el = document.createElement('div'); el.className = 'ps-card ps-f'; el.id = 'tjBox';
    el.innerHTML = '<b>⭐ Tonjolkan iklan</b><div class="ps-mut">Iklan dipaparkan di bahagian atas Pasar dengan label “Ditonjolkan” — lebih ramai pembeli / pencari kerja / penyewa nampak.</div>' +
      (pend ? '<div class="ps-safe">⏳ Permohonan ' + esc(pend.pkgN) + ' (' + rm(pend.rm) + ') sedang disemak oleh Pasukan Pengesahan.</div>' : !T.pay ? '<div class="ps-safe">Maklumat bayaran MYRIDERKU belum ditetapkan. Hubungi Pasukan Sokongan MYRIDERKU.</div>' :
      '<label>Pakej</label><select id="tjP">' + Object.keys(T.harga).map(function (k) { return '<option value="' + k + '">' + esc(T.pkgN[k]) + ' — ' + rm(T.harga[k]) + '</option>'; }).join('') + '</select>' +
      '<div class="ps-safe">Pindahkan jumlah pakej ke:<br><b>' + esc(T.pay.bank) + ' · ' + esc(T.pay.acc) + '</b><br>' + esc(T.pay.name) + (T.pay.qr ? '<br><img src="' + esc(T.pay.qr) + '" alt="QR" style="width:150px;margin-top:6px;border-radius:10px">' : '') + '</div>' +
      '<label>Gambar resit pindahan</label><input id="tjR" type="file" accept="image/*"><label>No. rujukan (pilihan)</label><input id="tjF" maxlength="60">' +
      '<button class="ps-btn" id="tjGo" type="button" data-i="' + esc(id) + '">Hantar untuk pengesahan</button>');
    var old = $('#tjBox'); if (old) old.remove(); $('#psMine').before(el); el.scrollIntoView({ behavior: 'smooth' });
    var go = $('#tjGo'); if (go) go.onclick = function () {
      var f = $('#tjR').files[0]; if (!f) return toast('Sila pilih gambar resit.');
      go.disabled = true; go.textContent = 'Menghantar…';
      compress(f).then(function (img) { return V().kedaiPro('tonjol', { item: id, pkg: $('#tjP').value, resit: img, ref: $('#tjF').value }); })
        .then(function () { toast('✅ Dihantar. Iklan ditonjolkan selepas Pasukan Pengesahan sahkan bayaran.'); tjLoad().then(mine); })
        .catch(function (e) { go.disabled = false; go.textContent = 'Hantar untuk pengesahan'; toast(errMsg(e)); });
    };
  }
  function tjLoad() { return V().kedaiPro('tonjolInfo', {}).then(function (r) { S.tj = r.data; }).catch(function () { S.tj = null; }); }
  function mine() {
    member().then(function () {
      box.innerHTML = head() + '<div id="psMine" class="ps-card ps-mut">Memuatkan…</div>';
      return (S.tj === undefined ? tjLoad() : Promise.resolve()).then(function () { return call('mine'); }).then(function (r) {
        var el = $('#psMine');
        if (!r.items.length) { el.innerHTML = 'Belum ada iklan. Barang yang terperap hari ini boleh jadi duit esok — mula dengan satu iklan percuma. <button class="ps-btn" type="button" data-tab="jual">➕ Jual barang</button>'; return; }
        var L = { aktif: 'Aktif', terjual: 'Terjual', tarik: 'Ditarik', semak: 'Disemak Pasukan Pengesahan', sekat: 'Disekat' };
        el.className = 'ps-card';
        el.innerHTML = r.items.map(function (x) {
          return '<div class="ps-row" data-id="' + esc(x.id) + '"><img src="' + esc(x.img[0] || '') + '" alt=""><div><b>' + esc(x.t) + '</b><span>' + rm(x.p) + ' · ' + (x.views || 0) + ' tontonan · <i class="ps-st ' + (x.st === 'aktif' ? '' : 'x') + '">' + esc(L[x.st] || x.st) + '</i></span></div></div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 8px">' + (x.st === 'aktif' ? '<button class="ps-chip" data-kg="' + esc(x.id) + '" data-aku="1" data-t="' + esc(x.t) + '" data-ar="' + esc(x.area) + '" type="button">↗ Kongsi</button>' + (S.tj ? '<button class="ps-chip" data-tj="' + esc(x.id) + '" type="button">' + (x.boost ? '⭐ Dilanjutkan' : '⭐ Tonjolkan') + '</button>' : '') + '<button class="ps-chip" data-st="terjual" data-i="' + esc(x.id) + '" type="button">✔ Terjual</button><button class="ps-chip" data-st="tarik" data-i="' + esc(x.id) + '" type="button">Tarik</button>' :
              (x.st === 'terjual' || x.st === 'tarik') ? '<button class="ps-chip" data-st="aktif" data-i="' + esc(x.id) + '" type="button">↻ Aktifkan semula</button>' : '') + '</div>';
        }).join('');
      });
    }).catch(function (e) { if (e && e.code === 'busy') return; S.tab = 'beli'; beli(); });
  }
  /* ---------- Mesej ---------- */
  function inbox() {
    member().then(function () {
      box.innerHTML = head() + '<div id="psIn" class="ps-card ps-mut">Memuatkan…</div>';
      return call('inbox').then(function (r) {
        S.unread = r.unread || 0; var el = $('#psIn');
        el.innerHTML = r.items.length ? r.items.map(function (x) {
          return '<div class="ps-row" data-tid="' + esc(x.tid) + '"><img src="' + esc(x.img || '') + '" alt=""><div><b>' + esc(x.t || 'Barang') + (x.unread ? ' <span class="ps-badge">' + x.unread + '</span>' : '') + '</b><span>' + esc(x.with ? x.with + ': ' : '') + esc(x.last || '') + '</span></div><small class="ps-mut">' + (x.at ? ago(x.at) : '') + '</small></div>';
        }).join('') : 'Tiada mesej lagi.';
      });
    }).catch(function () {});
  }
  function thread(tid, item) {
    box.innerHTML = '<div class="ps-card ps-mut">Memuatkan perbualan…</div>';
    var draw = function (r) {
      var x = r.item, seller = r.seller;
      box.innerHTML = '<button class="ps-chip" type="button" data-tab="inbox">‹ Mesej</button><div class="ps-card"><div class="ps-row" data-id="' + esc(x.id) + '"><img src="' + esc(x.img[0] || '') + '" alt=""><div><b>' + esc(x.t) + '</b><span>' + rm(x.p) + ' · ' + (seller ? 'Anda penjual' : 'Penjual: ' + esc(x.n)) + '</span></div></div>' +
        '<div class="ps-msgs" id="psMs">' + (r.msgs.length ? r.msgs.map(function (m) { return '<div class="ps-m ' + (m.me ? 'me' : '') + '">' + esc(m.text) + '</div>'; }).join('') : '<div class="ps-mut">Mulakan perbualan. Contoh: "Salam, barang ini masih ada?"</div>') + '</div>' +
        '<div class="ps-search" style="margin-top:8px"><input id="psTx" maxlength="400" placeholder="Tulis mesej… (tanpa nombor telefon)"><button class="ps-chip on" id="psSend" type="button">Hantar</button></div>' +
        '<a class="ps-btn g" style="display:block;text-align:center;text-decoration:none" href="customer.html?pasar=1&n=' + encodeURIComponent('Pasar MYRIDERKU: ' + x.t) + '">🛵 Tempah Rider hantar barang</a>' +
        '<div class="ps-safe">Jangan kongsi kata laluan, OTP atau maklumat bank. Laporkan jika ada yang mencurigakan.</div></div>';
      var ms = $('#psMs'); ms.scrollTop = ms.scrollHeight;
      var send = function () { var t = $('#psTx').value.trim(); if (!t) return; var b = $('#psSend'); b.disabled = true;
        var buyer = tid.slice(tid.indexOf('_') + 1);
        call('msg', { id: x.id, text: t, buyer: seller ? buyer : undefined }).then(function () { return call('thread', { tid: tid }); }).then(draw).catch(function (e) { b.disabled = false; toast(errMsg(e)); }); };
      $('#psSend').onclick = send; $('#psTx').onkeydown = function (e) { if (e.key === 'Enter') send(); };
    };
    call('thread', { tid: tid }).then(draw).catch(function (e) {
      if (item) draw({ item: item, seller: false, msgs: [] }); else { toast(errMsg(e)); S.tab = 'inbox'; inbox(); }
    });
  }
  function go(tab) { S.tab = tab; ({ beli: beli, jual: jual, mine: mine, inbox: inbox })[tab](); scrollTo(0, 0); }
  box.addEventListener('click', function (e) {
    var t = e.target.closest('[data-tab]'); if (t) return go(t.dataset.tab);
    var c = e.target.closest('[data-cat]'); if (c) { S.cat = c.dataset.cat; return beli(); }
    var kg = e.target.closest('[data-kg]'); if (kg) return kongsi(kg.dataset.kg, kg.dataset.t, kg.dataset.ar, kg.dataset.aku);
    var tj = e.target.closest('[data-tj]'); if (tj) return tonjol(tj.dataset.tj);
    var s = e.target.closest('[data-st]'); if (s) { s.disabled = true; return call('update', { id: s.dataset.i, st: s.dataset.st }).then(function () { toast('Dikemas kini'); mine(); }).catch(function (er) { s.disabled = false; toast(errMsg(er)); }); }
    var th = e.target.closest('[data-tid]'); if (th) return thread(th.dataset.tid);
    var i = e.target.closest('[data-id]'); if (i) return detail(i.dataset.id);
  });
  function start() {
    if (!V() || !V().pasar) { box.innerHTML = '<div class="ps-card">Sambungan belum sedia. Muat semula halaman.</div>'; return; }
    call('status').then(function (r) {
      if (!r.enabled) return off();
      S.cats = r.cats || [];
      var u = firebase.auth().currentUser;
      if (u && !u.isAnonymous) call('inbox').then(function (x) { S.unread = x.unread || 0; var b = document.querySelector('[data-tab="inbox"]'); if (b && S.unread) b.innerHTML = '💬 Mesej <span class="ps-badge">' + S.unread + '</span>'; }).catch(function () {});
      if (Q.get('t')) return thread(Q.get('t'));
      if (Q.get('id')) return detail(Q.get('id'));
      go(Q.get('mine') ? 'mine' : Q.get('jual') ? 'jual' : 'beli');
    }).catch(function () {
      box.innerHTML = '<div class="ps-card"><b>Talian perlahan sekejap. Bukan salah anda 🤍</b><div class="ps-mut">Pasar belum sempat dibuka. Semua iklan masih ada.</div><button class="ps-btn" type="button" id="psLagi">Cuba sekali lagi</button></div>';
      $('#psLagi').onclick = function () { this.disabled = true; this.textContent = 'Membuka…'; start(); };
    });
  }
  var a = firebase.auth(); var once = a.onAuthStateChanged(function () { once(); start(); });
})();
