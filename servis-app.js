/* MYRIDERKU — 🛠️ Servis Rumah (pelanggan + penyedia). Harga, slot & semakan oleh pelayan (servis.js + createMarketplaceOrder). */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, M = $('#sv');
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rm = function (n) { return 'RM' + (+n || 0).toFixed(2); };
  var A = function (op, d) { return window.MYRIDERKU_V81.servis(op, d || {}).then(function (r) { return r.data; }); };
  var toast = function (t) { var e = $('#svToast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { e.hidden = true; }, 3800); };
  var member = function (why) { return window.MRAuth ? MRAuth.require({ reason: why }) : Promise.resolve(); };
  var UN = { sekali: 'sekali', sejam: 'sejam', seunit: 'seunit', semajlis: 'semajlis' };
  var SW = new URLSearchParams(location.search).get('jenis') === 'sewa';
  var S = { tab: (location.hash || '').slice(1) || 'cari', cat: '', geo: null, shop: null, pick: {} };
  function tabs() {
    return (SW ? '<div class="ps-hero"><b>🎪 Kenduri meriah, tuan rumah tak penat.</b><span>Cari khemah, kerusi dan periuk besar dari banyak tempat — telefon sana sini, angkut sendiri, risau tak cukup. Ramai tuan rumah pernah begini. Di sini, pembekal disahkan MYRIDERKU hantar, pasang &amp; ambil semula. Bayar online dengan selamat. 👇 Pilih barang sewaan.</span></div>'
      : '<div class="ps-hero"><b>🛠️ Rumah rosak? Tukang dipercayai, sekali tekan.</b><span>Paip bocor, aircond tak sejuk — tapi tak tahu tukang mana yang boleh dipercayai, takut kena harga melampau. Kita semua pernah begitu. Di sini, penyedia <b>disahkan</b> MYRIDERKU: tempah masa, bayar online dengan selamat. 👇 Pilih servis.</span></div>')
      + '<div class="ps-tabs" id="svTabs">' + [['cari', '🔎 Cari servis'], ['penyedia', '🧰 Penyedia']].map(function (t) { return '<button type="button" data-t="' + t[0] + '" class="' + (S.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><div id="svV"></div>';
  }
  function V(h) { $('#svV').innerHTML = h; }
  function err(e) { return '<div class="ps-card" style="color:#B42318">' + esc(e && e.message || e) + '</div>'; }
  function geo() { return new Promise(function (ok) { if (S.geo || !navigator.geolocation) return ok(S.geo); navigator.geolocation.getCurrentPosition(function (p) { S.geo = [p.coords.latitude, p.coords.longitude]; ok(S.geo); }, function () { ok(null); }, { enableHighAccuracy: true, timeout: 10000 }); }); }

  async function cari() {
    V('<div class="ps-card ps-mut">Mencari penyedia berdekatan…</div>');
    try {
      var g = await geo(), r = await A('senarai', { cat: S.cat, jenis: SW ? 'sewa' : '', lat: g && g[0], lng: g && g[1] });
      var h = '<div class="ps-cats" id="svCats"><button type="button" class="ps-chip' + (S.cat ? '' : ' on') + '" data-c="">Semua</button>' + r.cats.map(function (c) { return '<button type="button" class="ps-chip' + (c === S.cat ? ' on' : '') + '" data-c="' + esc(c) + '">' + esc(c.replace(/^Sewa: /, '')) + '</button>'; }).join('') + '</div>';
      h += r.list.length ? r.list.map(function (s) {
        return '<div class="ps-row" data-v="' + esc(s.v) + '">' + (s.img ? '<img src="' + esc(s.img) + '" alt="">' : '<div class="sv-ic">🛠️</div>') + '<div style="flex:1;min-width:0"><b>' + esc(s.nama) + '</b><div class="ps-mut">' + esc(s.kat.join(' · ')) + (s.km != null ? ' · ' + s.km + ' km' : '') + '</div></div><div style="text-align:right"><small class="ps-mut">dari</small><br><b style="color:#D3122A">' + rm(s.dari) + '</b></div></div>';
      }).join('') : '<div class="ps-card ps-mut">Belum ada ' + (SW ? 'pembekal sewa' : 'penyedia') + ' ' + esc((S.cat || (SW ? '' : 'servis')).replace(/^Sewa: /, '')) + ' disahkan di kawasan anda buat masa ini. Kenal tukang yang bagus? Ajak mereka daftar di tab Penyedia: mereka dapat pelanggan baharu, jiran anda dapat tukang dipercayai.</div>';
      V('<div class="ps-card">' + h + '</div>' + (g ? '' : '<div class="ps-safe">📍 Benarkan lokasi untuk lihat penyedia paling dekat.</div>'));
    } catch (e) { V(err(e)); }
  }
  function minSlot() { var d = new Date(Date.now() + 3 * 36e5); d.setMinutes(0, 0, 0); if (d.getHours() < 8) d.setHours(8); if (d.getHours() >= 21) { d.setDate(d.getDate() + 1); d.setHours(9); } return d; }
  function local(d) { var p = function (n) { return String(n).padStart(2, '0'); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':00'; }
  async function kedai(v) {
    V('<div class="ps-card ps-mut">Memuatkan…</div>');
    try {
      var s = S.shop = await A('kedai', { v: v }); S.pick = {};
      var sv = {}; try { sv = JSON.parse(localStorage.getItem('rkb') || '{}'); } catch (_) {}
      var h = '<div class="ps-card"><button type="button" class="ps-btn g" data-back style="width:auto;margin:0 0 8px">← Kembali</button><b style="font-size:18px">' + esc(s.nama) + '</b><div class="ps-mut">' + esc(s.kat.join(' · ')) + (s.addr ? ' · ' + esc(s.addr) : '') + '</div></div>';
      h += '<div class="ps-card"><b>Pilih servis</b>' + s.items.map(function (it) {
        return '<div class="sv-it" data-i="' + esc(it.id) + '"><div style="flex:1"><b>' + esc(it.n) + '</b><div class="ps-mut">' + esc(it.desc || it.cat) + '</div><b style="color:#D3122A">' + rm(it.p) + '</b> <small class="ps-mut">/ ' + esc(UN[it.unit] || it.unit) + '</small></div>'
          + '<div class="bo-q"><button type="button" data-d="-1">−</button><input type="number" min="0" max="' + (it.mq || 10) + '" data-mq="' + (it.mq || 10) + '" value="0" inputmode="numeric"><button type="button" data-d="1">+</button></div></div>';
      }).join('') + '<div id="svSum" class="ps-mut" style="margin-top:8px">Belum pilih servis.</div></div>';
      h += '<div class="ps-card ps-f"><b>Butiran tempahan</b><label>' + (SW ? 'Tarikh &amp; masa hantar/pasang (8 pagi – 10 malam)' : 'Tarikh &amp; masa (8 pagi – 10 malam)') + '</label><input id="svAt" type="datetime-local" step="3600" min="' + local(minSlot()) + '" value="' + local(minSlot()) + '">'
        + '<label>' + (SW ? 'Alamat penuh tempat majlis' : 'Alamat penuh tempat servis') + '</label><textarea id="svAd" rows="2" placeholder="No rumah, jalan, taman, bandar"></textarea><button type="button" class="ps-btn g" id="svGeo">📍 Guna lokasi saya</button>'
        + '<label>' + (SW ? 'Nota majlis (pilihan)' : 'Terangkan masalah (pilihan)') + '</label><textarea id="svNt" rows="2" maxlength="200" placeholder="' + (SW ? 'Cth: majlis 2 hari, ambil semula Ahad petang' : 'Cth: aircond bilik utama bocor air') + '"></textarea>'
        + '<label>Nama</label><input id="svN" value="' + esc(sv.n || '') + '"><label>Telefon</label><input id="svP" type="tel" value="' + esc(sv.p || '') + '">'
        + '<div class="ps-safe">💳 Bayar online dahulu — wang disimpan dengan selamat dan hanya dilepaskan kepada penyedia selepas kerja siap disahkan.</div>'
        + '<div id="svErr" style="color:#B42318;font-size:13px;margin-top:8px"></div><button type="button" class="ps-btn" id="svGo" disabled>Tempah &amp; bayar</button></div>';
      V(h);
    } catch (e) { V(err(e)); }
  }
  function sum() {
    var s = S.shop, t = 0, n = 0; s.items.forEach(function (it) { var q = S.pick[it.id] || 0; if (q) { t += q * it.p; n += q; } });
    $('#svSum').innerHTML = n ? '<b>' + n + ' servis · Jumlah ' + rm(t) + '</b>' : 'Belum pilih servis.'; $('#svGo').disabled = !n;
  }
  async function book() {
    var s = S.shop, e = $('#svErr'), b = $('#svGo'), nm = $('#svN').value.trim(), ph = $('#svP').value.trim(), ad = $('#svAd').value.trim(), at = new Date($('#svAt').value).getTime();
    e.textContent = '';
    if (!(at > 0)) return (e.textContent = 'Pilih tarikh & masa.');
    if (ad.length < 8) return (e.textContent = 'Tulis alamat penuh tempat servis.');
    if (!S.geo) return (e.textContent = 'Tekan "Guna lokasi saya" supaya penyedia tahu lokasi anda.');
    if (nm.length < 2 || ph.replace(/\D/g, '').length < 9) return (e.textContent = 'Isi nama dan nombor telefon.');
    try { await member('Log masuk untuk menempah servis.'); } catch (_) { return; }
    var items = {}, i = 0; s.items.forEach(function (it) { var q = S.pick[it.id] || 0; if (q) items['i' + (i++)] = { id: it.id, q: q, n: String(it.n).slice(0, 60), p: it.p }; });
    var id = RKB.newId(), od = { name: nm.slice(0, 60), phone: ph.slice(0, 20), items: items, pay: 'online', notes: ('[AMBIL SENDIRI] [#U=0.00;K=0;S=0.00] ' + $('#svNt').value.trim()).slice(0, 300) };
    b.disabled = true; b.textContent = 'Menghantar…';
    try {
      await window.MYRIDERKU_V81.createMarketplaceOrder({ vendorUid: s.v, orderId: id, order: od, delivery: false, servis: { at: at, alamat: ad.slice(0, 200), lat: S.geo[0], lng: S.geo[1], nota: $('#svNt').value.trim().slice(0, 200) } });
      try { localStorage.setItem('rkb', JSON.stringify({ n: nm, p: ph })); } catch (_) {}
      location.href = 'customer-shop.html?v=' + encodeURIComponent(s.v) + '&o=' + encodeURIComponent(id);
    } catch (x) { b.disabled = false; b.textContent = 'Tempah & bayar'; e.textContent = '⚠️ ' + (x && x.message || 'Tempahan gagal. Cuba lagi.'); }
  }

  /* ---------------- Penyedia ---------------- */
  async function penyedia() {
    V('<div class="ps-card ps-mut">Memuatkan…</div>');
    try { await member('Log masuk untuk mendaftar sebagai penyedia servis.'); } catch (_) { return V('<div class="ps-card ps-mut">Log masuk untuk mendaftar sebagai penyedia servis.</div>'); }
    try {
      var r = await A('saya'), info = await A('info');
      if (!r.status || r.status === 'tolak') {
        if (!r.vendor) return V('<div class="ps-card"><b>Jadi penyedia servis</b><p class="ps-mut">Langkah 1: daftar sebagai Vendor di app Vendor (nama perniagaan, lokasi, bank) dan tunggu kelulusan. Langkah 2: kembali ke sini untuk mohon status penyedia servis.</p><a class="ps-btn" style="display:block;text-align:center;text-decoration:none" href="vendor.html">Buka app Vendor</a></div>');
        return V((r.sebab ? '<div class="ps-card" style="color:#B42318">Permohonan lalu ditolak: ' + esc(r.sebab) + '</div>' : '') + '<div class="ps-card ps-f"><b>Mohon jadi penyedia servis</b><label>Nama perniagaan servis</label><input id="pN" maxlength="60" placeholder="Cth: Aircond Pak Mat">'
          + '<label>Kategori (maks 5)</label><div id="pK" class="ps-cats" style="flex-wrap:wrap">' + info.cats.map(function (c) { return '<label class="ps-chip" style="display:inline-flex;gap:4px"><input type="checkbox" value="' + esc(c) + '" style="width:auto">' + esc(c) + '</label>'; }).join('') + '</div>'
          + '<label>Telefon perniagaan</label><input id="pT" type="tel"><label>Sijil / lesen (pilihan, gambar)</label><input id="pD" type="file" accept="image/*">'
          + '<label style="display:flex;gap:8px;font-weight:600"><input type="checkbox" id="pS" style="width:auto">Saya bersetuju hadir tepat masa, bekerja dengan jujur, dan harga dipapar ialah harga sebenar.</label>'
          + '<div id="pE" style="color:#B42318;font-size:13px"></div><button type="button" class="ps-btn" id="pGo">Hantar permohonan</button></div>');
      }
      if (r.status !== 'lulus') return V('<div class="ps-card"><b>' + (r.status === 'menunggu' ? '⏳ Permohonan sedang disemak oleh Pasukan Pengesahan' : '⛔ Akaun penyedia digantung') + '</b>' + (r.sebab ? '<p class="ps-mut">' + esc(r.sebab) + '</p>' : '') + '</div>');
      var h = '<div class="ps-card"><b>✅ ' + esc(r.nama) + '</b><div class="ps-mut">Penyedia disahkan · ' + esc(r.kat.join(', ')) + '. Tempahan masuk ke app Vendor anda (Pesanan).</div></div>';
      h += '<div class="ps-card"><b>Servis saya</b>' + (r.items.length ? r.items.map(function (it) { return '<div class="ps-row" style="cursor:default"><div style="flex:1"><b>' + esc(it.n) + '</b><div class="ps-mut">' + esc(it.cat) + ' · harga anda ' + rm(it.pv) + ' / ' + esc(it.unit) + ' · pelanggan nampak ' + rm(it.p) + '</div></div><button type="button" class="ps-btn g" style="width:auto" data-off="' + esc(it.id) + '" data-on="' + (it.on ? '0' : '1') + '">' + (it.on ? 'Henti' : 'Aktifkan') + '</button></div>'; }).join('') : '<div class="ps-mut">Belum ada servis.</div>') + '</div>';
      h += '<div class="ps-card ps-f"><b>Tambah servis</b><label>Nama servis</label><input id="iN" maxlength="60" placeholder="Cth: Cuci aircond 1–1.5HP"><label>Kategori</label><select id="iC">' + r.kat.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</select>'
        + '<label>Harga anda (RM)</label><input id="iP" type="number" min="10" max="3000" step="1"><label>Unit harga</label><select id="iU"><option value="seunit">seunit</option><option value="sekali">sekali datang</option><option value="sejam">sejam</option><option value="semajlis">semajlis (sewa kenduri)</option></select>'
        + '<label>Penerangan (pilihan)</label><textarea id="iD" rows="2" maxlength="300"></textarea><div id="iE" style="color:#B42318;font-size:13px"></div><button type="button" class="ps-btn" id="iGo">Simpan servis</button></div>';
      V(h);
    } catch (e) { V(err(e)); }
  }
  function small(file) { return new Promise(function (ok, no) { var im = new Image(), u = URL.createObjectURL(file); im.onload = function () { var k = Math.min(1, 1280 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', 0.82)); }; im.onerror = function () { no(new Error('Gambar tidak dapat dibaca.')); }; im.src = u; }); }

  function go(t) { S.tab = t; history.replaceState(null, '', '#' + t); [].forEach.call(document.querySelectorAll('#svTabs button'), function (b) { b.classList.toggle('on', b.dataset.t === t); }); (t === 'penyedia' ? penyedia : cari)(); }
  M.addEventListener('click', async function (e) {
    var t = e.target.closest('[data-t]'); if (t && t.closest('#svTabs')) return go(t.dataset.t);
    var c = e.target.closest('[data-c]'); if (c && c.closest('#svCats')) { S.cat = c.dataset.c; return cari(); }
    var v = e.target.closest('[data-v]'); if (v) return kedai(v.dataset.v);
    if (e.target.closest('[data-back]')) return cari();
    var q = e.target.closest('[data-d]'); if (q) { var row = q.closest('[data-i]'), inp = $('input', row), n = Math.max(0, Math.min(+inp.dataset.mq || 10, (+inp.value || 0) + (+q.dataset.d))); inp.value = n; S.pick[row.dataset.i] = n; return sum(); }
    if (e.target.id === 'svGeo') { S.geo = null; var g = await geo(); e.target.textContent = g ? '📍 Lokasi dikesan ✓' : '📍 Lokasi tidak dapat dikesan — cuba lagi'; return; }
    if (e.target.id === 'svGo') return book();
    if (e.target.id === 'pGo') {
      var kat = [].map.call(document.querySelectorAll('#pK input:checked'), function (x) { return x.value; }), f = $('#pD').files[0], d = { nama: $('#pN').value, kat: kat, tel: $('#pT').value, setuju: $('#pS').checked };
      e.target.disabled = true; try { if (f) d.doc = await small(f); await A('daftar', d); toast('Permohonan dihantar ✅'); penyedia(); } catch (x) { e.target.disabled = false; $('#pE').textContent = x.message; } return;
    }
    if (e.target.id === 'iGo') { e.target.disabled = true; try { await A('item', { n: $('#iN').value, cat: $('#iC').value, p: +$('#iP').value, unit: $('#iU').value, desc: $('#iD').value }); toast('Servis disimpan ✅'); penyedia(); } catch (x) { e.target.disabled = false; $('#iE').textContent = x.message; } return; }
    var off = e.target.closest('[data-off]'); if (off) { try { await A('itemOff', { id: off.dataset.off, on: off.dataset.on === '1' }); penyedia(); } catch (x) { toast(x.message); } }
  });
  M.addEventListener('change', function (e) { var row = e.target.closest('[data-i]'); if (row && e.target.matches('input')) { var n = Math.max(0, Math.min(+e.target.dataset.mq || 10, Math.round(+e.target.value || 0))); e.target.value = n; S.pick[row.dataset.i] = n; sum(); } });
  (function start(n) {
    if (!window.MYRIDERKU_V81 || !MYRIDERKU_V81.servis) { if (n < 40) return setTimeout(function () { start(n + 1); }, 250); M.innerHTML = err('Sambungan belum sedia. Muat semula.'); return; }
    A('info').then(function (i) { if (!i.on) { M.innerHTML = '<div class="ps-card"><b>🛠️ Servis Rumah akan datang</b><p class="ps-mut">Penyedia servis disahkan di kawasan anda akan dibuka tidak lama lagi — tak perlu lagi cari tukang melalui kenalan atau risau harga. Nantikan!</p><a href="customer.html">← Kembali</a></div>'; return; } M.innerHTML = tabs(); go(S.tab); }).catch(function (e) { M.innerHTML = err(e); });
  })(0);
})();
