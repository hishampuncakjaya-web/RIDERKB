/* MYRIDERKU — 🏭 Pasar Borong Tempatan (pembeli + pembekal). Semua harga & semakan oleh pelayan (borong.js + createMarketplaceOrder). */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, M = $('#bo');
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rm = function (n) { return 'RM' + (+n || 0).toFixed(2); }, r2 = function (n) { return Math.round((+n || 0) * 100) / 100; };
  var cust = function (p) { return r2(p + Math.max(1, r2(p * 0.10))); };   // harga dipapar = harga pelanggan (sama seperti kedai biasa)
  var fare = function (km, kereta) { return r2(5 + Math.max(0, km - 5) + (kereta ? 10 : 0)); };
  var B = function (op, d) { return window.MYRIDERKU_V81.borong(op, d || {}).then(function (r) { return r.data; }); };
  var toast = function (t) { var e = $('#boToast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { e.hidden = true; }, 3500); };
  var member = function (why) { return window.MRAuth ? MRAuth.require({ reason: why || 'Log masuk untuk menggunakan Pasar Borong.' }) : Promise.resolve(); };
  var S = { tab: (location.hash || '').slice(1) || 'beli', area: '', cat: '', info: null, shop: null, qty: {}, mode: 'hantar', geo: null };
  var CATS = [];

  function tabs() {
    return '<div class="ps-hero"><b>🏭 Stok kedai, terus dari sumber.</b><span>Ulang-alik ke kedai borong makan masa dan minyak, harga pula berbeza-beza ikut siapa yang ditanya — untung kedai makin nipis. Ramai peniaga kecil rasa begini. Di Pasar Borong, beli stok secara pukal terus daripada pemborong &amp; pengilang <b>disahkan</b> di kawasan anda, atau minta sebut harga daripada beberapa pembekal sekaligus. 👇 Mula cari stok anda.</span></div>'
      + '<div class="ps-tabs" id="boTabs">' + [['beli', '🛒 Beli stok'], ['rfq', '📝 Minta Sebut Harga'], ['pembekal', '🏭 Pembekal']].map(function (t) { return '<button type="button" data-t="' + t[0] + '" class="' + (S.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><div id="boV"></div>';
  }
  function V(h) { $('#boV').innerHTML = h; }
  function err(e) { return '<div class="ps-card" style="color:#B42318">' + esc(e && e.message || e) + '</div>'; }

  /* ---------------- Beli ---------------- */
  async function beli() {
    V('<div class="ps-card ps-mut">Memuatkan pembekal…</div>');
    try {
      var r = await B('senarai', { area: S.area, cat: S.cat }); CATS = r.cats;
      var h = '<div class="ps-f" style="display:flex;gap:8px"><select id="boA" style="flex:1"><option value="">Semua kawasan</option>' + r.areas.map(function (a) { return '<option value="' + esc(a.k) + '"' + (a.k === S.area ? ' selected' : '') + '>' + esc(a.n) + '</option>'; }).join('') + '</select>'
        + '<select id="boC" style="flex:1"><option value="">Semua kategori</option>' + r.cats.map(function (c) { return '<option' + (c === S.cat ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></div>';
      h += r.list.length ? r.list.map(function (s) {
        return '<div class="ps-row" data-v="' + esc(s.v) + '">' + (s.img ? '<img src="' + esc(s.img) + '" alt="">' : '<div style="width:48px;height:48px;border-radius:10px;background:#F3ECE9;display:grid;place-items:center">🏭</div>')
          + '<div><b>' + esc(s.n) + '</b> <span class="ps-st">✔ Disahkan</span><div class="ps-mut">' + esc(s.jenis) + (s.area ? ' · ' + esc(s.area) : '') + ' · ' + s.produk + ' produk · dari ' + rm(cust(s.dari)) + '</div></div><span>›</span></div>';
      }).join('') : '<div class="ps-card ps-mut">Belum ada pembekal untuk pilihan ini — jangan putus asa! Tekan <b>Minta Sebut Harga</b>: nyatakan barang &amp; kuantiti, pembekal yang sesuai akan menghubungi anda dengan harga.</div>';
      V(h);
      $('#boA').onchange = function () { S.area = this.value; beli(); }; $('#boC').onchange = function () { S.cat = this.value; beli(); };
    } catch (e) { V(err(e)); }
  }
  async function kedai(v) {
    V('<div class="ps-card ps-mut">Memuatkan…</div>');
    try { S.shop = await B('kedai', { v: v }); S.qty = {}; drawShop(); } catch (e) { V(err(e)); }
  }
  function tierOf(it, q) { var p = null; it.tiers.forEach(function (t) { if (q >= t.q) p = t.p; }); return p; }
  function drawShop() {
    var s = S.shop;
    var h = '<button type="button" class="ps-chip" id="boBack">‹ Semua pembekal</button><div class="ps-card"><b style="font-size:18px">' + esc(s.n) + '</b> <span class="ps-st">✔ Pembekal disahkan</span><div class="ps-mut">' + esc(s.jenis) + (s.addr ? ' · ' + esc(s.addr) : '') + '</div></div>';
    h += s.items.length ? s.items.map(function (it) {
      var q = S.qty[it.id] || 0, p = q ? tierOf(it, q) : null;
      return '<div class="ps-card" data-i="' + esc(it.id) + '"><div style="display:flex;gap:10px">' + (it.img ? '<img src="' + esc(it.img) + '" alt="" style="width:72px;height:72px;border-radius:12px;object-fit:cover">' : '')
        + '<div style="flex:1"><b>' + esc(it.n) + '</b>' + (it.priv ? ' <span class="ps-st">🤝 Harga sebut harga anda</span>' : '') + (it.kereta ? ' <span class="ps-st x">🚗 Kereta</span>' : '') + '<div class="ps-mut">Dijual ikut: <b>' + esc(it.unit) + '</b> · Min. ' + it.moq + '</div>'
        + '<div class="bo-tiers">' + it.tiers.map(function (t) { return '<span class="' + (p === t.p ? 'on' : '') + '">' + t.q + '+ : <b>' + rm(cust(t.p)) + '</b></span>'; }).join('') + '</div>'
        + (it.desc ? '<div class="ps-mut">' + esc(it.desc) + '</div>' : '') + '</div></div>'
        + '<div class="bo-q"><button type="button" data-d="-1">−</button><input inputmode="numeric" value="' + (q || '') + '" placeholder="0" aria-label="Kuantiti ' + esc(it.n) + '"><button type="button" data-d="1">+</button><span>' + (q ? (p == null ? '<b style="color:#B42318">Min. ' + it.moq + '</b>' : q + ' × ' + rm(cust(p)) + ' = <b>' + rm(q * cust(p)) + '</b>') : '') + '</span></div></div>';
    }).join('') : '<div class="ps-card ps-mut">Pembekal ini belum ada produk.</div>';
    h += '<div id="boCo"></div>';
    V(h); $('#boBack').onclick = beli; checkout();
  }
  function cartSum() {
    var sub = 0, ok = true, n = 0, kereta = false;
    S.shop.items.forEach(function (it) { var q = S.qty[it.id] || 0; if (!q) return; var p = tierOf(it, q); n++; if (p == null) ok = false; else sub += q * cust(p); if (it.kereta) kereta = true; });
    return { sub: r2(sub), ok: ok, n: n, kereta: kereta };
  }
  function checkout() {
    var c = cartSum(), box = $('#boCo'); if (!box) return;
    if (!c.n) { box.innerHTML = ''; return; }
    var km = S.geo && S.shop.lat != null ? +(RKB.hav([S.shop.lat, S.shop.lng], S.geo) * 1.3).toFixed(1) : null, fee = S.mode === 'hantar' && km ? fare(km, c.kereta) : 0;
    var saved = {}; try { saved = JSON.parse(localStorage.getItem('rkb') || '{}'); } catch (_) {}
    box.innerHTML = '<div class="ps-card ps-f"><b>Pesanan borong</b><div class="ps-tabs"><button type="button" data-m="hantar" class="' + (S.mode === 'hantar' ? 'on' : '') + '">' + (c.kereta ? '🚗' : '🛵') + ' Hantar ke kedai saya</button><button type="button" data-m="ambil" class="' + (S.mode === 'ambil' ? 'on' : '') + '">🏃 Ambil sendiri</button></div>'
      + '<label>Nama kedai / pembeli</label><input id="boN" value="' + esc($('#boN') ? $('#boN').value : saved.n || '') + '"><label>Telefon</label><input id="boP" inputmode="tel" value="' + esc($('#boP') ? $('#boP').value : saved.p || '') + '">'
      + (S.mode === 'hantar' ? '<label>Alamat penghantaran</label><input id="boAd" value="' + esc($('#boAd') ? $('#boAd').value : '') + '" placeholder="No. lot, jalan, taman"><button type="button" class="ps-btn g" id="boGeo">📍 ' + (S.geo ? 'Lokasi dikesan (' + km + ' km) — kesan semula' : 'Guna lokasi saya') + '</button>' : '')
      + '<label>Nota kepada pembekal</label><input id="boNt" maxlength="200" placeholder="cth: hantar sebelum 10 pagi">'
      + '<div class="ps-safe">💳 Pesanan borong dibayar <b>online dahulu</b> (tiada tunai). Pembekal menyediakan barang selepas bayaran disahkan. ' + (c.kereta ? 'Produk besar dihantar dengan Kereta.' : '') + '</div>'
      + '<div class="ps-row" style="cursor:default"><div>Produk</div><b>' + rm(c.sub) + '</b></div>' + (S.mode === 'hantar' ? '<div class="ps-row" style="cursor:default"><div>' + (c.kereta ? '🚗' : '🛵') + ' Upah penghantaran ' + (km ? '<small class="ps-mut">(' + km + ' km, anggaran)</small>' : '') + '</div><b>' + (km ? rm(fee) : '—') + '</b></div>' : '')
      + '<button type="button" class="ps-btn" id="boGo"' + (c.ok ? '' : ' disabled') + '>' + (c.ok ? '💳 Pesan &amp; bayar · ' + rm(c.sub + fee) : 'Kuantiti di bawah minimum') + '</button><div id="boErr" style="color:#B42318;font-size:13px;margin-top:6px"></div></div>';
  }
  async function locate() {
    if (!navigator.geolocation) return toast('Telefon ini tidak menyokong lokasi.');
    navigator.geolocation.getCurrentPosition(function (p) { S.geo = [p.coords.latitude, p.coords.longitude]; checkout(); }, function () { toast('Lokasi tidak dapat dikesan. Benarkan akses lokasi.'); }, { enableHighAccuracy: true, timeout: 12000 });
  }
  async function order() {
    var c = cartSum(), b = $('#boGo'), e = $('#boErr'), nm = $('#boN').value.trim(), ph = $('#boP').value.trim(), s = S.shop;
    e.textContent = '';
    if (nm.length < 2 || ph.replace(/\D/g, '').length < 9) { e.textContent = 'Isi nama dan nombor telefon.'; return; }
    var hantar = S.mode === 'hantar', addr = hantar ? $('#boAd').value.trim() : '';
    if (hantar && (!S.geo || !addr)) { e.textContent = 'Isi alamat dan tekan "Guna lokasi saya" supaya upah penghantaran dapat dikira.'; return; }
    if (hantar && s.lat == null) { e.textContent = 'Pembekal belum tetapkan lokasi. Pilih Ambil sendiri.'; return; }
    try { await member('Log masuk untuk membuat pesanan borong.'); } catch (_) { return; }
    var km = hantar ? +(RKB.hav([s.lat, s.lng], S.geo) * 1.3).toFixed(1) : 0, fee = hantar ? fare(km, c.kereta) : 0, items = {}, i = 0;
    s.items.forEach(function (it) { var q = S.qty[it.id] || 0; if (q) items['i' + (i++)] = { id: it.id, q: q, n: String(it.n).slice(0, 60), p: tierOf(it, q) }; });
    var id = RKB.newId(), od = { name: nm.slice(0, 60), phone: ph.slice(0, 20), items: items, pay: 'online', notes: ((hantar ? '[HANTAR] ' : '[AMBIL SENDIRI] ') + '[#U=' + fee.toFixed(2) + ';K=' + km + ';S=0.00] ' + $('#boNt').value.trim()).slice(0, 300) };
    if (hantar) { od.addr = addr.slice(0, 200); od.lat = S.geo[0]; od.lng = S.geo[1]; }
    b.disabled = true; b.textContent = 'Menghantar…';
    try {
      await window.MYRIDERKU_V81.createMarketplaceOrder({ vendorUid: s.v, orderId: id, order: od, delivery: hantar, borong: true });
      try { localStorage.setItem('rkb', JSON.stringify({ n: nm, p: ph })); } catch (_) {}
      location.href = 'customer-shop.html?v=' + encodeURIComponent(s.v) + '&o=' + encodeURIComponent(id);
    } catch (x) { b.disabled = false; checkout(); $('#boErr').textContent = '⚠️ ' + (x && x.message || 'Pesanan gagal. Cuba lagi.'); }
  }

  /* ---------------- Minta Sebut Harga ---------------- */
  async function rfq() {
    V('<div class="ps-card ps-mut">Memuatkan…</div>');
    try { await member('Log masuk untuk meminta sebut harga.'); } catch (_) { V('<div class="ps-card ps-mut">Log masuk diperlukan.</div>'); return; }
    try {
      var info = S.info || (S.info = await B('info')), r = await B('rfqSaya'), A = (await B('senarai', {}).catch(function () { return { areas: [] }; })).areas;
      var h = '<div class="ps-card ps-f"><b>📝 Cari pembekal untuk barang anda</b><div class="ps-mut">Pembekal disahkan di kawasan anda akan menghantar harga. Permintaan dibuka ' + info.rfqDays + ' hari.</div>'
        + '<label>Barang dicari</label><input id="qN" maxlength="80" placeholder="cth: Telur Gred A"><div style="display:flex;gap:8px"><div style="flex:1"><label>Kuantiti</label><input id="qQ" inputmode="numeric" placeholder="40"></div><div style="flex:1"><label>Unit</label><input id="qU" maxlength="40" placeholder="papan 30 biji"></div></div>'
        + '<label>Kategori</label><select id="qC">' + info.cats.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</select>'
        + '<label>Kawasan</label><select id="qA"><option value="">Semua kawasan</option>' + A.map(function (a) { return '<option value="' + esc(a.k) + '">' + esc(a.n) + '</option>'; }).join('') + '</select>'
        + '<label>Nota</label><input id="qT" maxlength="300" placeholder="cth: hantar setiap Isnin"><button type="button" class="ps-btn" id="qGo">Hantar permintaan</button><div id="qE" style="color:#B42318;font-size:13px"></div></div>';
      h += '<h3 style="margin:16px 4px 6px">Permintaan saya</h3>' + (r.list.length ? r.list.map(function (q) {
        return '<div class="ps-card" data-q="' + esc(q.id) + '"><b>' + esc(q.n) + '</b> · ' + q.qty + ' ' + esc(q.unit) + ' <span class="ps-st' + (q.status === 'buka' || q.status === 'diterima' ? '' : ' x') + '">' + esc({ buka: 'Dibuka', diterima: 'Diterima', tutup: 'Ditutup', tamat: 'Tamat' }[q.status] || q.status) + '</span><div class="ps-mut">' + esc(q.areaN) + '</div>'
          + (q.quotes.length ? q.quotes.map(function (x) {
            return '<div class="ps-row" style="cursor:default"><div><b>' + esc(x.nama) + '</b><div class="ps-mut">' + rm(cust(x.p)) + ' / ' + esc(q.unit) + ' · min. ' + x.moq + ' · sedia ' + (x.days ? x.days + ' hari' : 'hari ini') + (x.note ? ' · ' + esc(x.note) : '') + '</div></div>'
              + (q.status === 'buka' ? '<button type="button" class="ps-chip on" data-acc="' + esc(x.v) + '">Terima</button>' : x.status === 'diterima' ? '<button type="button" class="ps-chip on" data-shop="' + esc(x.v) + '">Pesan ›</button>' : '') + '</div>';
          }).join('') : '<div class="ps-mut">Menunggu sebut harga daripada pembekal…</div>')
          + (q.status === 'buka' ? '<button type="button" class="ps-chip" data-close="1">Tutup permintaan</button>' : '') + '</div>';
      }).join('') : '<div class="ps-card ps-mut">Belum ada permintaan sebut harga. Cari stok tapi tak jumpa? Hantar satu permintaan — biar pembekal yang datang kepada anda.</div>');
      V(h);
      $('#qGo').onclick = async function () {
        this.disabled = true;
        try { await B('rfq', { n: $('#qN').value, qty: +$('#qQ').value, unit: $('#qU').value, cat: $('#qC').value, area: $('#qA').value, note: $('#qT').value }); toast('Permintaan dihantar kepada pembekal.'); rfq(); }
        catch (e) { this.disabled = false; $('#qE').textContent = e.message; }
      };
    } catch (e) { V(err(e)); }
  }

  /* ---------------- Pembekal ---------------- */
  async function pembekal() {
    V('<div class="ps-card ps-mut">Memuatkan…</div>');
    try { await member('Log masuk dengan akaun Vendor anda.'); } catch (_) { V('<div class="ps-card ps-mut">Log masuk diperlukan.</div>'); return; }
    try {
      var r = await B('saya'), h = '';
      if (!r.status || r.status === 'tolak') {
        h = '<div class="ps-card ps-f"><b>🏭 Daftar sebagai Pembekal Borong</b><div class="ps-mut">Untuk Vendor MYRIDERKU yang telah diluluskan. Pasukan Pengesahan menyemak pendaftaran SSM sebelum anda boleh menjual borong.</div>'
          + (r.status === 'tolak' ? '<div class="ps-safe">Permohonan lepas ditolak: ' + esc(r.sebab) + '</div>' : '')
          + '<label>Nama perniagaan berdaftar</label><input id="dN" maxlength="60"><label>No. pendaftaran SSM</label><input id="dS" maxlength="20" placeholder="202301234567"><label>Jenis</label><select id="dJ"><option>Pemborong</option><option>Pengilang</option><option>Pengedar</option><option>Petani/Nelayan</option></select>'
          + '<label>Gambar sijil SSM (pilihan, membantu semakan)</label><input id="dD" type="file" accept="image/*"><button type="button" class="ps-btn" id="dGo">Hantar permohonan</button><div id="dE" style="color:#B42318;font-size:13px"></div></div>';
        V(h);
        $('#dGo').onclick = async function () {
          this.disabled = true; var f = $('#dD').files[0];
          try { await B('daftar', { nama: $('#dN').value, ssm: $('#dS').value, jenis: $('#dJ').value, doc: f ? await small(f) : null }); toast('Permohonan dihantar.'); pembekal(); }
          catch (e) { this.disabled = false; $('#dE').textContent = e.message; }
        };
        return;
      }
      if (r.status !== 'lulus') { V('<div class="ps-card"><b>' + esc(r.nama) + '</b><div class="ps-mut">' + esc(r.statusN) + (r.sebab ? ': ' + esc(r.sebab) : '') + '</div></div>'); return; }
      h = '<div class="ps-card"><b>' + esc(r.nama) + '</b> <span class="ps-st">✔ ' + esc(r.statusN) + '</span><div class="ps-mut">Pesanan borong masuk ke senarai pesanan biasa di app Vendor anda.</div></div>';
      h += '<div class="ps-card ps-f"><b>➕ Produk borong</b><input type="hidden" id="iId"><label>Nama produk</label><input id="iN" maxlength="60" placeholder="Air Mineral 500ml"><label>Dijual ikut (unit pek)</label><input id="iU" maxlength="40" placeholder="Karton 24 botol">'
        + '<label>Kategori</label><select id="iC">' + r.cats.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</select>'
        + '<label>Harga ikut kuantiti (harga anda seunit pek; tingkat pertama = kuantiti minimum)</label>' + [0, 1, 2].map(function (k) { return '<div style="display:flex;gap:8px;margin-bottom:6px"><input class="tq" inputmode="numeric" placeholder="' + ['5', '10', '50'][k] + ' unit+"><input class="tp" inputmode="decimal" placeholder="RM ' + ['12.00', '11.00', '10.00'][k] + '"></div>'; }).join('')
        + '<label><input type="checkbox" id="iK" style="width:auto"> Barang besar/berat — perlu Kereta</label><label>Penerangan</label><input id="iD" maxlength="200"><label>Gambar</label><input id="iI" type="file" accept="image/*">'
        + '<button type="button" class="ps-btn" id="iGo">Simpan produk</button><div id="iE" style="color:#B42318;font-size:13px"></div></div>';
      h += r.items.map(function (it) { return '<div class="ps-row" style="cursor:default" data-it="' + esc(it.id) + '"><div><b>' + esc(it.n) + '</b>' + (it.on ? '' : ' <span class="ps-st x">Disembunyi</span>') + '<div class="ps-mut">' + esc(it.unit) + ' · ' + it.tiers.map(function (t) { return t.q + '+ ' + rm(t.p); }).join(' · ') + '</div></div><button type="button" class="ps-chip" data-ed="1">Ubah</button><button type="button" class="ps-chip" data-on="' + (it.on ? '0' : '1') + '">' + (it.on ? 'Sembunyi' : 'Papar') + '</button></div>'; }).join('');
      h += '<h3 style="margin:16px 4px 6px">📝 Permintaan sebut harga dibuka</h3><div id="rq"><div class="ps-mut">Memuatkan…</div></div>';
      V(h); S.mine = r.items;
      $('#iGo').onclick = async function () {
        this.disabled = true; var tq = document.querySelectorAll('.tq'), tp = document.querySelectorAll('.tp'), tiers = [], f = $('#iI').files[0];
        for (var k = 0; k < 3; k++) if (tq[k].value && tp[k].value) tiers.push({ q: +tq[k].value, p: +tp[k].value });
        try { await B('item', { id: $('#iId').value || undefined, n: $('#iN').value, unit: $('#iU').value, cat: $('#iC').value, tiers: tiers, kereta: $('#iK').checked, desc: $('#iD').value, img: f ? await small(f) : undefined }); toast('Produk disimpan.'); pembekal(); }
        catch (e) { this.disabled = false; $('#iE').textContent = e.message; }
      };
      var Q = await B('rfqBuka');
      $('#rq').innerHTML = Q.list.length ? Q.list.map(function (q) {
        return '<div class="ps-card ps-f" data-rq="' + esc(q.id) + '"><b>' + esc(q.n) + '</b> · ' + q.qty + ' ' + esc(q.unit) + '<div class="ps-mut">' + esc(q.areaN) + ' · ' + esc(q.cat) + (q.note ? ' · ' + esc(q.note) : '') + '</div>'
          + (q.mine ? '<div class="ps-st">Sebut harga anda: ' + rm(q.mine.p) + ' · min. ' + q.mine.moq + '</div>' : '')
          + '<div style="display:flex;gap:8px"><input class="qp" inputmode="decimal" placeholder="Harga anda / ' + esc(q.unit) + ' (RM)"><input class="qm" inputmode="numeric" placeholder="Min. ' + q.qty + '"><input class="qd" inputmode="numeric" placeholder="Sedia (hari)"></div><input class="qn" maxlength="200" placeholder="Nota (pilihan)" style="margin-top:6px">'
          + '<button type="button" class="ps-btn g" data-qt="1">' + (q.mine ? 'Kemas kini sebut harga' : 'Hantar sebut harga') + '</button><div class="qe" style="color:#B42318;font-size:13px"></div></div>';
      }).join('') : '<div class="ps-card ps-mut">Tiada permintaan dibuka sekarang.</div>';
    } catch (e) { V(err(e)); }
  }
  function small(file) {   // kecilkan gambar sebelum dihantar ke pelayan (disimpan di Cloudinary, bukan Base64 dalam pangkalan data)
    return new Promise(function (ok, no) {
      var im = new Image(), u = URL.createObjectURL(file);
      im.onload = function () { var k = Math.min(1, 1280 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', 0.82)); };
      im.onerror = function () { no(new Error('Gambar tidak dapat dibaca.')); }; im.src = u;
    });
  }

  function go(t) { S.tab = t; history.replaceState(null, '', '#' + t); [].forEach.call(document.querySelectorAll('#boTabs button'), function (b) { b.classList.toggle('on', b.dataset.t === t); }); (t === 'rfq' ? rfq : t === 'pembekal' ? pembekal : beli)(); }
  M.addEventListener('click', async function (e) {
    var t = e.target.closest('[data-t]'); if (t && t.closest('#boTabs')) return go(t.dataset.t);
    var v = e.target.closest('[data-v]'); if (v) return kedai(v.dataset.v);
    var d = e.target.closest('[data-d]'); if (d) { var c = d.closest('[data-i]'), it = S.shop.items.find(function (x) { return x.id === c.dataset.i; }), q = S.qty[it.id] || 0; q = +d.dataset.d > 0 ? (q ? q + 1 : it.moq) : (q - 1 < it.moq ? 0 : q - 1); S.qty[it.id] = q; return drawShop(); }
    var m = e.target.closest('[data-m]'); if (m) { S.mode = m.dataset.m; return checkout(); }
    if (e.target.id === 'boGeo') return locate();
    if (e.target.id === 'boGo') return order();
    var acc = e.target.closest('[data-acc]'); if (acc) { if (!confirm('Terima sebut harga ini? Permintaan akan ditutup dan harga dikhaskan untuk anda selama 14 hari.')) return; try { await B('terima', { id: acc.closest('[data-q]').dataset.q, v: acc.dataset.acc }); toast('Diterima. Tekan "Pesan" untuk membuat pesanan.'); rfq(); } catch (x) { toast(x.message); } return; }
    var sh = e.target.closest('[data-shop]'); if (sh) { S.tab = 'beli'; history.replaceState(null, '', '#beli'); [].forEach.call(document.querySelectorAll('#boTabs button'), function (b) { b.classList.toggle('on', b.dataset.t === 'beli'); }); return kedai(sh.dataset.shop); }
    var cl = e.target.closest('[data-close]'); if (cl) { try { await B('tutup', { id: cl.closest('[data-q]').dataset.q }); rfq(); } catch (x) { toast(x.message); } return; }
    var on = e.target.closest('[data-on]'); if (on) { try { await B('itemOff', { id: on.closest('[data-it]').dataset.it, on: on.dataset.on === '1' }); pembekal(); } catch (x) { toast(x.message); } return; }
    var ed = e.target.closest('[data-ed]'); if (ed) { var x = S.mine.find(function (i) { return i.id === ed.closest('[data-it]').dataset.it; }); $('#iId').value = x.id; $('#iN').value = x.n; $('#iU').value = x.unit; $('#iC').value = x.cat; $('#iK').checked = x.kereta; $('#iD').value = x.desc; var tq = document.querySelectorAll('.tq'), tp = document.querySelectorAll('.tp'); for (var k = 0; k < 3; k++) { tq[k].value = x.tiers[k] ? x.tiers[k].q : ''; tp[k].value = x.tiers[k] ? x.tiers[k].p : ''; } $('#iN').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    var qt = e.target.closest('[data-qt]'); if (qt) { var c2 = qt.closest('[data-rq]'); qt.disabled = true; try { await B('quote', { id: c2.dataset.rq, p: +$('.qp', c2).value, moq: +$('.qm', c2).value || undefined, days: +$('.qd', c2).value || 0, note: $('.qn', c2).value }); toast('Sebut harga dihantar.'); pembekal(); } catch (x) { qt.disabled = false; $('.qe', c2).textContent = x.message; } }
  });
  M.addEventListener('change', function (e) {
    var c = e.target.closest('[data-i]'); if (!c || e.target.tagName !== 'INPUT') return;
    var it = S.shop.items.find(function (x) { return x.id === c.dataset.i; }); S.qty[it.id] = Math.max(0, Math.min(10000, Math.round(+e.target.value || 0))); drawShop();
  });

  (async function start() {
    try {
      await RKB.ensureGuestAuth();
      S.info = await B('info');
      if (!S.info.on) { M.innerHTML = '<div class="ps-hero"><b>🏭 Pasar Borong Tempatan</b><span>Akan dibuka tidak lama lagi — tak lama lagi, stok kedai boleh dipesan terus dari pemborong disahkan di kawasan anda, tanpa ulang-alik. Nantikan!</span></div>'; return; }
      M.innerHTML = tabs(); go(S.tab);
    } catch (e) { M.innerHTML = err(e); }
  })();
})();
