/* 📦 MYRIDERKU — Pos ke Negeri Lain (suis posVendor). Vendor pos sendiri guna akaun kurier (cth. EasyParcel).
   Paparan sahaja: caj pos & pengesahan dikira di PELAYAN (kedaiPos / createMarketplaceOrder). Tiada harga tekaan di sini.
   Corak: Hook → Problem → Agitate → Relatable → Solution → CTA, nada kasih sayang. */
(function () {
  'use strict';
  if (window.MRKPos) return;
  var NEG = { sm: ['Johor', 'Kedah', 'Kelantan', 'Melaka', 'Negeri Sembilan', 'Pahang', 'Perak', 'Perlis', 'Pulau Pinang', 'Selangor', 'Terengganu', 'W.P. Kuala Lumpur', 'W.P. Putrajaya'], ss: ['Sabah', 'Sarawak', 'W.P. Labuan'] };
  var ZN = { sm: 'Semenanjung', ss: 'Sabah / Sarawak / Labuan' };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rm = function (n) { return 'RM' + (Math.round(Number(n) * 100) / 100).toFixed(2); };
  var V = function () { return window.MYRIDERKU_V81; };
  var msg = function (e) { return (e && e.message) || 'Tak dapat disimpan sekarang. Cuba sebentar lagi 🤍'; };
  var D = null;   // data checkout pos semasa
  var css = '.mp-box{border:1.5px solid #FED7AA;background:#FFF7ED;border-radius:14px;padding:12px;margin-top:10px}.mp-box label{display:block;font-weight:700;font-size:13px;margin:8px 0 3px}.mp-box input,.mp-box select{width:100%;box-sizing:border-box;padding:11px;border-radius:10px;border:1px solid #E4E7EC;font:inherit;background:#fff;color:#101828}.mp-row{display:flex;gap:8px}.mp-row>*{flex:1}.mp-mut{color:#475467;font-size:13px;line-height:1.5}.mp-awb{font:800 18px ui-monospace,monospace;letter-spacing:1px;background:#fff;border:1px dashed #F97316;border-radius:10px;padding:8px 10px;margin:6px 0;display:flex;justify-content:space-between;align-items:center;gap:8px;color:#101828}';
  function addCss() { if (document.getElementById('mp-css')) return; var s = document.createElement('style'); s.id = 'mp-css'; s.textContent = css; document.head.appendChild(s); }

  /* ---------- Pelanggan: checkout ---------- */
  function checkout(o) {
    // o: { shop, nm, ph, total, setPay(v), onTotal(rm|null) }
    var p = o.shop && o.shop.pos; if (!p || p.on !== true) return;
    var zon = ['sm', 'ss'].filter(function (z) { return p[z] != null && isFinite(+p[z]); }); if (!zon.length) return;
    var modeEl = document.getElementById('mode'); if (!modeEl || modeEl.querySelector('[data-m="pos"]')) return;
    addCss();
    var b = document.createElement('button'); b.type = 'button'; b.dataset.m = 'pos'; b.textContent = '📦 Pos (negeri lain)'; modeEl.appendChild(b);
    var box = document.createElement('div'); box.id = 'posBox'; box.className = 'mp-box hide';
    box.innerHTML = '<b>📦 Jauh dari kedai ini?</b><div class="mp-mut" style="margin-top:4px">Rindu rasa kampung tapi tinggal di negeri lain? Ramai yang rasa begitu 🤍 Kedai ini boleh pos terus ke rumah anda. Kedai pos sendiri dan berikan No. Jejak dalam app.</div>' +
      '<label>Kawasan</label><select id="mpZ">' + zon.map(function (z) { return '<option value="' + z + '">' + ZN[z] + ' · caj pos ' + rm(p[z]) + '</option>'; }).join('') + '</select>' +
      '<label>Nama penerima</label><input id="mpN" maxlength="60" value="' + esc(o.nm || '') + '">' +
      '<label>Telefon penerima</label><input id="mpT" type="tel" maxlength="20" value="' + esc(o.ph || '') + '">' +
      '<label>Alamat pos penuh</label><input id="mpA" maxlength="250" placeholder="No rumah, jalan, taman, bandar">' +
      '<div class="mp-row"><div><label>Poskod</label><input id="mpP" inputmode="numeric" maxlength="5" placeholder="43000"></div><div><label>Negeri</label><select id="mpS"></select></div></div>' +
      '<div class="mp-mut" style="margin-top:8px">🔒 Nama, telefon dan alamat ini dikongsi dengan kedai dan kurier untuk penghantaran sahaja.<br>💳 Pos dibayar online sahaja. Selepas bungkusan sampai, tekan <b>Diterima</b>. Jika anda terlupa, pesanan selesai sendiri 7 hari selepas dipos.</div>';
    var addrBox = document.getElementById('addrBox'); (addrBox ? addrBox.parentNode : modeEl.parentNode).insertBefore(box, addrBox ? addrBox.nextSibling : null);
    var z = document.getElementById('mpZ'), st = document.getElementById('mpS');
    var fillNeg = function () { st.innerHTML = NEG[z.value].map(function (n) { return '<option>' + n + '</option>'; }).join(''); upd(); };
    var on = false;
    var upd = function () { D = on ? { zon: z.value, rm: Math.round(+p[z.value] * 100) / 100 } : null; if (o.onTotal) o.onTotal(D ? D.rm : null); };
    z.onchange = fillNeg; fillNeg();
    modeEl.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      on = t.dataset.m === 'pos'; box.classList.toggle('hide', !on);
      var pay = document.getElementById('pay');
      if (pay) { var cb = pay.querySelector('[data-p="cash"]'), ob = pay.querySelector('[data-p="online"]'); if (cb) cb.style.display = on ? 'none' : ''; if (on && ob && !ob.classList.contains('on')) ob.click(); }
      if (on && o.setPay) o.setPay('online');
      upd();
    });
  }
  function validate() {
    if (!D) return 'Pilih kawasan pos.';
    var g = function (id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; };
    D.nama = g('mpN'); D.tel = g('mpT'); D.alamat = g('mpA'); D.poskod = g('mpP'); D.negeri = g('mpS');
    if (D.nama.length < 2) return 'Isi nama penerima.';
    if (D.tel.replace(/\D/g, '').length < 9) return 'Isi telefon penerima.';
    if (D.alamat.length < 10) return 'Isi alamat pos penuh (no rumah, jalan, taman, bandar).';
    if (!/^\d{5}$/.test(D.poskod)) return 'Poskod mesti 5 digit.';
    return '';
  }

  /* ---------- Pelanggan: kad pesanan pos ---------- */
  var SEMAK = {};
  function orderView(el, o, v, id) {
    if (!el || !o || !o.pos) return; addCss();
    var p = o.pos, big = document.querySelector('#view .big, .card .big');
    if (o.status === 'siap' && big) big.textContent = p.dipos ? '📦 Sudah dipos — dalam perjalanan' : '📦 Kedai sedang mengepos';
    var h = '<div class="card mp-box" style="margin-top:8px"><b>📦 Pos ke ' + esc(p.negeri) + '</b><div class="mp-mut">' + esc(p.nama) + ' · ' + esc(p.alamat) + ', ' + esc(p.poskod) + '</div>' +
      '<div class="row" style="margin-top:6px"><span>Caj pos (termasuk dalam jumlah)</span><span>' + rm(p.rm) + '</span></div>';
    if (p.dv) h += '<div style="margin-top:8px;font-weight:700">🚚 ' + esc(p.dv.txt) + '</div>';
    if (p.awb) h += '<div style="margin-top:8px;font-weight:700">' + esc(p.kurier) + '</div><div class="mp-awb"><span>' + esc(p.awb) + '</span><button type="button" class="btn gry sm" id="mpCp">📋 Salin</button></div><div class="mp-mut">Salin No. Jejak dan semak di laman atau app kurier ' + esc(p.kurier) + '.</div>';
    else if (o.status !== 'selesai') h += '<div class="mp-mut" style="margin-top:6px">Kedai akan mengepos dan memasukkan No. Jejak di sini. Anda akan dapat notifikasi 🤍</div>';
    if (p.dipos && o.status === 'siap') h += '<button type="button" class="btn full" id="mpOk" style="margin-top:10px">✅ Bungkusan sudah sampai — Diterima</button>';
    if (o.status === 'selesai') h += '<div class="mp-mut" style="margin-top:6px">✅ Diterima. Terima kasih kerana menyokong peniaga tempatan 🤍</div>';
    el.innerHTML = h + '</div>';
    if (p.dv && o.status === 'siap' && !SEMAK[id] && V() && V().kedaiDelyva) { SEMAK[id] = 1; V().kedaiDelyva('jejak', { v: v, orderId: id }).catch(function () {}); }   // status terkini; paparan dilukis semula oleh data langsung
    var cp = document.getElementById('mpCp'); if (cp) cp.onclick = function () { try { navigator.clipboard.writeText(p.awb); cp.textContent = '✅ Disalin'; } catch (_) {} };
    var ok = document.getElementById('mpOk'); if (ok) ok.onclick = function () {
      if (!confirm('Bungkusan sudah sampai dengan baik? Bayaran akan dilepaskan kepada kedai.')) return;
      ok.disabled = true; ok.textContent = '⏳ Menyimpan…';
      V().kedaiPos('terima', { v: v, orderId: id }).then(function () { ok.textContent = '✅ Terima kasih!'; }).catch(function (e) { ok.disabled = false; ok.textContent = '✅ Bungkusan sudah sampai — Diterima'; alert(msg(e)); });
    };
  }

  /* ---------- Vendor: kad pesanan pos (No. Jejak) ---------- */
  var KUR = ['J&T Express', 'Pos Laju', 'Ninja Van', 'DHL eCommerce', 'Flash Express', 'City-Link', 'Skynet', 'GDEX', 'Shopee Xpress', 'Lain-lain'];
  function vendorOrder(o, id) {
    if (!o || !o.pos) return ''; addCss();
    var p = o.pos;
    var h = '<div class="mp-box"><b>📦 POS ke ' + esc(p.negeri) + ' · ' + rm(p.rm) + ' untuk kurier</b><div class="mp-mut" style="margin-top:4px">' + esc(p.nama) + ' · ' + esc(p.tel) + '<br>' + esc(p.alamat) + ', ' + esc(p.poskod) + ' ' + esc(p.negeri) + '</div>';
    if (p.awb) h += '<div class="mp-awb"><span>' + esc(p.kurier) + ' · ' + esc(p.awb) + '</span></div><div class="mp-mut">Selesai bila pelanggan tekan Diterima, atau automatik 7 hari selepas dipos.</div>';
    var dv = window.MRKDelyva ? MRKDelyva.order(o, id) : ''; h += dv;
    if (dv && !p.dv) h += '<div class="mp-mut" style="margin-top:10px">Atau pos sendiri dan isi No. Jejak:</div>';
    if (p.dv) { /* No. Jejak diisi sendiri oleh Delyva */ }
    else if (o.status === 'siap') h += '<div class="mp-row" style="margin-top:8px"><select data-mpk="' + esc(id) + '">' + KUR.map(function (k) { return '<option' + (p.kurier === k ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select><input data-mpa="' + esc(id) + '" placeholder="No. Jejak" value="' + esc(p.awb || '') + '" maxlength="30"></div><button type="button" class="btn full" data-mph="' + esc(id) + '" style="margin-top:8px">' + (p.awb ? '💾 Kemas kini No. Jejak' : '📮 Sudah pos — simpan No. Jejak') + '</button>';
    else if (o.status === 'diterima' || o.status === 'baru') h += '<div class="mp-mut" style="margin-top:6px">Sahkan item dan tanda <b>Siap</b>, kemudian pos guna akaun kurier anda (cth. EasyParcel) dan masukkan No. Jejak di sini.</div>';
    return h + '</div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-mph]'); if (!b) return;
    var id = b.dataset.mph, k = document.querySelector('[data-mpk="' + id + '"]'), a = document.querySelector('[data-mpa="' + id + '"]');
    b.disabled = true; var t0 = b.textContent; b.textContent = '⏳ Menyimpan…';
    V().kedaiPos('hantar', { orderId: id, kurier: k && k.value, awb: a && a.value }).then(function (r) { b.textContent = '✅ Disimpan: ' + ((r && r.data && r.data.awb) || ''); }).catch(function (err) { b.disabled = false; b.textContent = t0; alert(msg(err)); });
  });

  /* ---------- Vendor: tetapan caj pos (laci) ---------- */
  function vendorSettings(el) {
    if (!el || !V() || !V().kedaiPos) return; addCss();
    V().kedaiPos('get').then(function (r) {
      var d = r && r.data; if (!d || !d.enabled) { el.innerHTML = ''; return; }
      var p = d.pos || {};
      el.innerHTML = '<details class="card mp-box"' + (p.on ? '' : '') + '><summary style="cursor:pointer;font-weight:800">📦 Pos ke Negeri Lain ' + (p.on ? '<span style="color:#067647">· AKTIF</span>' : '') + '</summary>' +
        '<div class="mp-mut" style="margin-top:6px">Ada pelanggan di negeri lain yang rindu produk anda? Tanpa pos, mereka terpaksa cari kedai lain dan anda terlepas jualan. Ramai peniaga kecil pun begitu 🤍 Kini anda boleh pos sendiri guna akaun kurier anda (cth. EasyParcel), dan caj pos yang anda tetapkan dibayar oleh pelanggan, 100% untuk anda.</div>' +
        '<label style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" id="mpOn" style="width:22px;height:22px"' + (p.on ? ' checked' : '') + '> Buka pos untuk kedai saya</label>' +
        '<div class="mp-row"><div><label>Caj pos Semenanjung (RM)</label><input id="mpSm" inputmode="decimal" placeholder="Kosong = tidak hantar" value="' + (p.sm != null ? p.sm : '') + '"></div><div><label>Sabah / Sarawak / Labuan (RM)</label><input id="mpSs" inputmode="decimal" placeholder="Kosong = tidak hantar" value="' + (p.ss != null ? p.ss : '') + '"></div></div>' +
        '<div class="mp-mut" style="margin-top:6px">Tip: semak harga sebenar di akaun kurier anda dahulu, kemudian tetapkan caj yang menampung bungkusan biasa kedai anda.</div>' +
        '<button type="button" class="btn full" id="mpSv" style="margin-top:10px">💾 Simpan tetapan pos</button><div class="mp-mut" id="mpMs"></div></details>';
      var num = function (id) { var v = document.getElementById(id).value.trim().replace(',', '.'); return v === '' ? null : Number(v); };
      document.getElementById('mpSv').onclick = function () {
        var ms = document.getElementById('mpMs'); ms.textContent = '⏳ Menyimpan…';
        V().kedaiPos('set', { on: document.getElementById('mpOn').checked, sm: num('mpSm'), ss: num('mpSs') }).then(function () { ms.textContent = '✅ Disimpan. Pelanggan kini nampak pilihan 📦 Pos semasa checkout.'; }).catch(function (e) { ms.textContent = msg(e); });
      };
    }).catch(function () { el.innerHTML = ''; if (!el._r) { el._r = 1; setTimeout(function () { vendorSettings(el); }, 3000); } });   // log masuk mungkin belum siap
  }

  window.MRKPos = { checkout: checkout, validate: validate, data: function () { return D; }, reset: function () { D = null; }, orderView: orderView, vendorOrder: vendorOrder, vendorSettings: vendorSettings };
})();
