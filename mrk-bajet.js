/* MYRIDERKU — 💰 Bajet Saya (pelanggan) + ❤️ Rider Kegemaran (butang pelanggan) + 🍱 Editor Set Combo (Vendor).
   Paparan sahaja: semua harga/kelayakan dikira pelayan (callable bajet, riderKegemaran) atau disahkan semasa checkout. */
(function () {
  var V = function () { return window.MYRIDERKU_V81; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rm = function (n) { return 'RM' + (+n || 0).toFixed(2); };
  var r2 = function (n) { return Math.round((+n || 0) * 100) / 100; };
  var css = function () {
    if (document.getElementById('bjCss')) return;
    var s = document.createElement('style'); s.id = 'bjCss';
    s.textContent = '.bj-btn{display:flex;align-items:center;gap:10px;width:100%;margin:8px 0 4px;padding:12px 14px;border:1px solid #f3d3a1;border-radius:16px;background:linear-gradient(135deg,#fff8ec,#ffefd6);font:800 14px system-ui;color:#7a4a00;cursor:pointer;text-align:left}'
      + '.bj-btn small{display:block;font:600 12px system-ui;color:#9a6b1f}.bj-ov{position:fixed;inset:0;background:rgba(10,15,30,.55);z-index:9999;display:flex;align-items:flex-end;justify-content:center}'
      + '.bj-sh{background:#fff;width:100%;max-width:560px;max-height:88vh;overflow:auto;border-radius:20px 20px 0 0;padding:16px 16px 24px}.bj-sh h3{margin:0 0 6px;font:800 17px system-ui;color:#14213d}'
      + '.bj-chips{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.bj-chip{border:1px solid #e3e7ef;background:#fff;border-radius:999px;padding:8px 14px;font:700 13px system-ui;cursor:pointer}.bj-chip.on{background:#14213d;color:#fff;border-color:#14213d}'
      + '.bj-in{display:flex;gap:8px;align-items:center}.bj-in input{flex:1;padding:12px;border:1px solid #d0d5dd;border-radius:12px;font:800 18px system-ui}.bj-go{border:0;border-radius:12px;padding:12px 16px;background:#D3122A;color:#fff;font:800 14px system-ui;cursor:pointer}'
      + '.bj-it{display:flex;gap:10px;align-items:center;border:1px solid #eef0f4;border-radius:14px;padding:10px;margin:8px 0}.bj-it img,.bj-ph{width:58px;height:58px;border-radius:12px;object-fit:cover;flex:0 0 58px;background:#fff4e5;display:flex;align-items:center;justify-content:center;font-size:26px}'
      + '.bj-it .t{flex:1;min-width:0}.bj-it b{display:block;font:800 14px system-ui;color:#14213d}.bj-it .m{font:600 12px system-ui;color:#5f6b7f}.bj-it .tot{font:900 15px system-ui;color:#11683a;text-align:right;white-space:nowrap}'
      + '.bj-add{border:0;border-radius:10px;padding:8px 12px;background:#14213d;color:#fff;font:800 12px system-ui;cursor:pointer;margin-top:4px}.bj-tag{display:inline-block;background:#fff4e5;color:#7a4a00;border-radius:8px;padding:1px 6px;font:800 11px system-ui;margin-right:4px}'
      + '.fv-btn{border:1px solid #f5c2c7;background:#fff0f2;color:#b42318;border-radius:12px;padding:10px 14px;font:800 13px system-ui;cursor:pointer;width:100%;margin-top:8px}';
    document.head.appendChild(s);
  };

  /* ---------- 💰 Bajet Saya ---------- */
  function sheet(loc, pick) {
    css(); var ov = document.createElement('div'); ov.className = 'bj-ov';
    var last = +(localStorage.getItem('mrk_bajet') || 10) || 10, ambil = false;
    ov.innerHTML = '<div class="bj-sh" role="dialog" aria-label="Bajet Saya"><h3>💰 Bajet Saya</h3><div class="m" style="font:600 13px system-ui;color:#5f6b7f">Berapa bajet anda? Kami cari menu kedai yang sedang buka berdekatan — <b>termasuk upah hantar</b>.</div>'
      + '<div class="bj-chips">' + [5, 8, 10, 15, 20, 30].map(function (n) { return '<button class="bj-chip" data-n="' + n + '" type="button">RM' + n + '</button>'; }).join('') + '</div>'
      + '<div class="bj-in"><span style="font:900 18px system-ui">RM</span><input id="bjRm" type="number" inputmode="decimal" min="2" max="500" step="0.5" value="' + last + '"><button class="bj-go" id="bjGo" type="button">Cari</button></div>'
      + '<div class="bj-chips"><button class="bj-chip on" data-m="h" type="button">🛵 Hantar</button><button class="bj-chip" data-m="a" type="button">🏃 Ambil sendiri</button></div>'
      + '<div id="bjOut"></div><button class="bj-chip" id="bjX" type="button" style="width:100%;margin-top:10px">Tutup</button></div>';
    document.body.appendChild(ov);
    var $ = function (i) { return ov.querySelector('#' + i); };
    var go = function () {
      var n = r2($('bjRm').value); if (!(n >= 2)) { $('bjOut').innerHTML = '<div class="m">Masukkan bajet sekurang-kurangnya RM2.</div>'; return; }
      localStorage.setItem('mrk_bajet', String(n)); $('bjOut').innerHTML = '<div class="m" style="padding:12px 0">Mencari…</div>';
      V().bajet('cari', { rm: n, lat: loc && loc.lat, lng: loc && loc.lng, ambil: ambil }).then(function (r) {
        var d = r.data || {}, L = d.items || [];
        if (!d.enabled) { $('bjOut').innerHTML = '<div class="m">Bajet Saya belum diaktifkan.</div>'; return; }
        $('bjOut').innerHTML = (L.length ? '<div class="m" style="margin:6px 0">' + L.length + ' pilihan muat dalam ' + rm(n) + '. ' + esc(d.nota || '') + '</div>' + L.map(function (x, i) {
          return '<div class="bj-it">' + (x.img ? '<img src="' + esc(x.img) + '" alt="" loading="lazy">' : '<div class="bj-ph">🍽️</div>') + '<div class="t"><b>' + esc(x.n) + '</b><div class="m">' + esc(x.shop) + ' · ' + x.km + ' km</div>'
            + '<div class="m">' + (x.cb ? '<span class="bj-tag">🍱 Set</span>' : '') + (x.fs ? '<span class="bj-tag">⚡ Flash</span>' : '') + (x.jimat ? '<span class="bj-tag">Jimat ' + rm(x.jimat) + '</span>' : '') + 'Makanan ' + rm(x.cp) + (d.hantar ? ' + upah ~' + rm(x.fee) : '') + '</div></div>'
            + '<div><div class="tot">' + rm(x.total) + '</div><div class="m" style="text-align:right">baki ' + rm(x.baki) + '</div><button class="bj-add" data-i="' + i + '" type="button">Pilih</button></div></div>';
        }).join('') : '<div class="m" style="padding:12px 0">Tiada menu kedai buka berdekatan yang muat dalam ' + rm(n) + '. Cuba naikkan sedikit bajet atau pilih Ambil sendiri.</div>');
        ov.querySelectorAll('.bj-add').forEach(function (b) { b.onclick = function () { var x = L[+b.dataset.i]; ov.remove(); pick(x.v, x.id, ambil); }; });
      }, function (e) { $('bjOut').innerHTML = '<div class="m">' + esc((e && e.message) || 'Gagal mencari.') + '</div>'; });
    };
    ov.addEventListener('click', function (e) {
      var c = e.target.closest('[data-n]'); if (c) { $('bjRm').value = c.dataset.n; go(); return; }
      var m = e.target.closest('[data-m]'); if (m) { ambil = m.dataset.m === 'a'; ov.querySelectorAll('[data-m]').forEach(function (x) { x.classList.toggle('on', x === m); }); return; }
      if (e.target === ov || e.target.id === 'bjX') ov.remove();
    });
    $('bjGo').onclick = go;
  }
  function mount(box, loc, pick, on) {
    if (!box || !on || !V() || !V().bajet) return; css();
    box.innerHTML = '<button class="bj-btn" type="button"><span style="font-size:26px">💰</span><span>Bajet Saya<small>Taip bajet, kami cari menu yang muat termasuk upah hantar</small></span></button>';
    box.firstChild.onclick = function () {
      if (!loc || loc.lat == null) { alert('Benarkan lokasi (butang "Guna lokasi saya") supaya kami boleh cari kedai berdekatan.'); return; }
      sheet(loc, pick);
    };
  }

  /* ---------- ❤️ Rider Kegemaran (pelanggan) ---------- */
  function favBtn(box, orderId, riderName) {
    if (!box || !V() || !V().riderKegemaran) return; css();
    box.innerHTML = '<button class="fv-btn" type="button">❤️ Jadikan ' + esc(riderName || 'Rider ini') + ' Rider kegemaran</button>';
    box.firstChild.onclick = function () {
      var b = this; b.disabled = true;
      V().riderKegemaran('tanda', { orderId: orderId }).then(function () { b.textContent = '❤️ Rider kegemaran anda — pesanan seterusnya ditawarkan kepadanya dahulu jika dia berdekatan'; },
        function (e) { b.disabled = false; b.textContent = (e && e.message) || 'Gagal. Cuba lagi.'; });
    };
  }

  /* ---------- 🍱 Editor Set Combo (Vendor) ---------- */
  function vendor(box, db, uid, menu) {
    if (!box) return; css();
    var vM = function (b) { b = r2(Math.max(0, +b || 0)); return Math.max(1, r2(b * 0.10)); };
    var bOf = function (m) { return r2((m.pp != null && +m.pp < +m.p) ? +m.pp : +m.p); };
    var base = Object.entries(menu || {}).filter(function (e) { return e[1] && e[1].n && !e[1].cb && +e[1].p > 0; });
    var sets = Object.entries(menu || {}).filter(function (e) { return e[1] && e[1].cb; });
    box.innerHTML = '<div class="card"><h3>🍱 Set Combo</h3><div class="mut">Gabungkan 2–6 item menu anda dalam satu set dengan harga set anda sendiri. Pelanggan nampak "Jimat RMx". Harga set mesti <b>tidak melebihi</b> jumlah harga item berasingan.</div>'
      + (sets.length ? sets.map(function (e) { var m = e[1]; return '<div class="bj-it"><div class="bj-ph">🍱</div><div class="t"><b>' + esc(m.n) + '</b><div class="m">' + Object.entries(m.cb).map(function (c) { var x = menu[c[0]]; return esc(x ? x.n : '(item dipadam)') + (+c[1] > 1 ? ' ×' + c[1] : ''); }).join(' + ') + '</div><div class="m">Harga set anda: <b>' + rm(m.p) + '</b>' + (m.on === false ? ' · <b style="color:#b42318">Disembunyikan</b>' : '') + '</div></div><button class="bj-add" data-del="' + esc(e[0]) + '" type="button" style="background:#b42318">Padam</button></div>'; }).join('') : '<div class="mut" style="margin:8px 0">Belum ada set.</div>')
      + (base.length >= 2 ? '<details style="margin-top:8px"><summary class="bj-add" style="display:inline-block">+ Bina set baharu</summary><div style="margin-top:10px"><input id="cbN" placeholder="Nama set (cth Set Sarapan Jimat)" maxlength="60" style="width:100%;padding:10px;border:1px solid #d0d5dd;border-radius:10px;margin-bottom:8px">'
        + base.map(function (e) { return '<label style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid #f0f2f5"><span>' + esc(e[1].n) + ' <span class="mut">' + rm(bOf(e[1])) + '</span></span><input type="number" min="0" max="6" value="0" data-cb="' + esc(e[0]) + '" style="width:64px;padding:6px;border:1px solid #d0d5dd;border-radius:8px"></label>'; }).join('')
        + '<div style="margin-top:8px">Harga set anda (RM): <input id="cbP" type="number" min="0.5" step="0.1" style="width:110px;padding:8px;border:1px solid #d0d5dd;border-radius:8px"></div><div class="mut" id="cbS" style="margin:6px 0"></div><button class="bj-add" id="cbSave" type="button">Simpan set</button></div></details>' : '<div class="mut">Tambah sekurang-kurangnya 2 item menu dahulu.</div>')
      + '</div>';
    var calc = function () {
      var pcs = 0, sum = 0, cb = {};
      box.querySelectorAll('[data-cb]').forEach(function (i) { var n = Math.max(0, Math.min(6, Math.round(+i.value || 0))); if (n) { cb[i.dataset.cb] = n; pcs += n; sum += bOf(menu[i.dataset.cb]) * n; } });
      var p = r2(box.querySelector('#cbP') && box.querySelector('#cbP').value), sumC = 0, mkS = 0;
      Object.keys(cb).forEach(function (k) { var b = bOf(menu[k]); sumC += (b + vM(b)) * cb[k]; mkS += vM(b) * cb[k]; });
      var s = box.querySelector('#cbS'); if (s) s.innerHTML = pcs ? ('Jumlah harga item anda: <b>' + rm(sum) + '</b>' + (p > 0 ? (p > r2(sum) ? ' · <b style="color:#b42318">Harga set melebihi jumlah — tidak dibenarkan</b>' : ' · Anda terima <b>' + rm(p) + '</b> setiap set · Pelanggan bayar ' + rm(p + mkS) + ' (jimat ' + rm(r2(sumC - p - mkS)) + ')') : '')) : '';
      return { cb: cb, pcs: pcs, sum: r2(sum), p: p };
    };
    box.oninput = calc;
    box.onclick = function (e) {
      var d = e.target.closest('[data-del]');
      if (d) { if (confirm('Padam set ini?')) db.ref('vmenu/' + uid + '/' + d.dataset.del).remove(); return; }
      if (e.target.id !== 'cbSave') return;
      var c = calc(), n = String(box.querySelector('#cbN').value || '').trim().slice(0, 60);
      if (n.length < 3) return alert('Isi nama set.');
      if (c.pcs < 2 || c.pcs > 6) return alert('Set mesti ada 2 hingga 6 keping item.');
      if (!(c.p > 0) || c.p > c.sum) return alert('Harga set mesti lebih daripada RM0 dan tidak melebihi ' + rm(c.sum) + '.');
      db.ref('vmenu/' + uid).push({ n: n, p: c.p, cb: c.cb, c: '🍱 Set Combo', on: true, at: Date.now() })
        .then(function () { alert('Set disimpan ✓'); }, function (er) { alert(er.message); });
    };
  }

  /* ---------- 🏷️ Tag Makanan (pengakuan Vendor) ---------- */
  var TAGS = [['h', '☪️', 'Halal'], ['p', '🌶️', 'Pedas'], ['v', '🥬', 'Vegetarian'], ['k', '🥜', 'Tanpa kacang'], ['c', '🧒', 'Sesuai kanak-kanak']];
  var tagsOf = function (m) { var t = (m && m.tg) || {}; return TAGS.filter(function (x) { return t[x[0]] === true; }); };
  /* 🌶️ Tahap pedas: Vendor tetapkan tahap asal (1–3) & sama ada pelanggan boleh pilih. Tiada kesan pada harga. */
  var PL = ['', 'Sedikit pedas', 'Pedas sederhana', 'Sangat pedas'];
  var PC = ['Tidak pedas', 'Kurang pedas', 'Biasa', 'Lebih pedas'];
  var lvl = function (m) { var t = (m && m.tg) || {}, n = Math.round(+t.pl || 0); return t.p === true ? (n >= 1 && n <= 3 ? n : 0) : 0; };
  var boleh = function (m) { return !!(m && m.tg && m.tg.pc === true); };
  var chips = function (m) { css(); return tagsOf(m).map(function (x) {
      var lab = x[1] + ' ' + x[2];
      if (x[0] === 'p') { var n = lvl(m); lab = n ? '🌶️'.repeat(n) + ' ' + PL[n] : lab; if (boleh(m)) lab += ' · boleh pilih tahap'; }
      return '<span class="bj-tag" title="' + x[2] + ' (pengakuan kedai)">' + lab + '</span>'; }).join(''); };
  var CB = 'display:inline-flex;align-items:center;gap:8px;border:1px solid #e3e7ef;border-radius:999px;padding:9px 14px;font:700 13px system-ui;cursor:pointer;background:#fff;width:auto;margin:0';
  var BX = 'width:18px;height:18px;min-height:0;margin:0;padding:0;flex:0 0 18px;accent-color:#C8102E';
  var tagForm = function (m) {
    var t = (m && m.tg) || {}, n = lvl(m) || 2;
    return '<div style="margin:10px 0" data-tgbox="1"><b style="font:800 13px system-ui">🏷️ Tag makanan</b> <span class="mut" style="font-size:12px">(pengakuan anda sendiri — pastikan benar)</span><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">'
      + TAGS.map(function (x) { return '<label style="' + CB + '"><input type="checkbox" style="' + BX + '" data-tg="' + x[0] + '"' + (t[x[0]] === true ? ' checked' : '') + ' onchange="if(this.dataset.tg===\'p\'){var b=this.closest(\'[data-tgbox]\').querySelector(\'[data-pdbox]\');if(b)b.hidden=!this.checked}"><span>' + x[1] + ' ' + x[2] + '</span></label>'; }).join('')
      + '</div><div data-pdbox="1"' + (t.p === true ? '' : ' hidden') + ' style="margin-top:10px;padding:10px 12px;border:1px dashed #f3b6a8;border-radius:12px;background:#fff8f5">'
      + '<div style="font:800 13px system-ui;margin-bottom:6px">🌶️ Tahap pedas asal</div><div style="display:flex;flex-wrap:wrap;gap:8px">'
      + [1, 2, 3].map(function (i) { return '<label style="' + CB + '"><input type="radio" name="tgpl" style="' + BX + '" data-tgpl="' + i + '"' + (n === i ? ' checked' : '') + '><span>' + '🌶️'.repeat(i) + ' ' + PL[i] + '</span></label>'; }).join('')
      + '</div><label style="' + CB + ';margin-top:8px;border-radius:12px"><input type="checkbox" style="' + BX + '" data-tgpc="1"' + (t.pc === true ? ' checked' : '') + '><span>Pelanggan boleh pilih tahap (Tidak / Kurang / Biasa / Lebih pedas)</span></label></div></div>';
  };
  var tagRead = function (root) { var o = {}, n = 0; root.querySelectorAll('[data-tg]').forEach(function (i) { if (i.checked) { o[i.dataset.tg] = true; n++; } });
    if (o.p) { var r = root.querySelector('[data-tgpl]:checked'); o.pl = r ? +r.dataset.tgpl : 2; var c = root.querySelector('[data-tgpc]'); if (c && c.checked) o.pc = true; }
    return n ? o : null; };
  /* Pelanggan pilih tahap pedas (helaian bawah). cb(i) dengan i = indeks PC. */
  var pilihPedas = function (nama, cur, cb) {
    var w = document.createElement('div'); w.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(15,23,42,.55);display:flex;align-items:flex-end;justify-content:center';
    w.innerHTML = '<div style="background:#fff;color:#162033;width:100%;max-width:520px;border-radius:22px 22px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom))"><div style="font:900 17px system-ui">🌶️ Tahap pedas</div><div style="font:600 13px system-ui;color:#667085;margin:4px 0 12px">' + String(nama || '').replace(/[<>&]/g, '') + '</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'
      + PC.map(function (l, i) { return '<button type="button" data-pci="' + i + '" style="padding:14px 10px;border-radius:14px;border:2px solid ' + (cur === i ? '#C8102E' : '#e3e7ef') + ';background:' + (cur === i ? '#fff1ee' : '#fff') + ';font:800 14px system-ui;color:#162033">' + (i ? '🌶️'.repeat(i) : '🚫') + '<br>' + l + '</button>'; }).join('')
      + '</div><button type="button" data-pcx="1" style="margin-top:12px;width:100%;padding:12px;border-radius:12px;border:1px solid #e3e7ef;background:#fff;font:700 14px system-ui">Ikut biasa kedai</button></div>';
    var done = false, onPop = function () { if (done) return; done = true; window.removeEventListener('popstate', onPop); w.remove(); cb(cur == null ? 2 : cur); };
    var close = function (i) { if (done) return; done = true; window.removeEventListener('popstate', onPop); w.remove(); history.back(); cb(i); };
    w.onclick = function (e) { var b = e.target.closest('[data-pci]'); if (b) return close(+b.dataset.pci);
      if (e.target === w || e.target.closest('[data-pcx]')) close(2); };
    document.body.appendChild(w); history.pushState({pdk: 1}, ''); setTimeout(function () { window.addEventListener('popstate', onPop); }, 0);
  };

  /* ---------- 🚦 Had Pesanan Kedai (Vendor) ---------- */
  function had(box) {
    if (!box || !V() || !V().kedaiSibuk) return; css();
    var draw = function (d) {
      box.innerHTML = '<div class="card"><h3>🚦 Had Pesanan Serentak</h3><div class="mut">Bila pesanan yang sedang anda sediakan mencapai had ini, pelanggan baharu nampak "Kedai sibuk" dan boleh cuba semula beberapa minit kemudian. Tempahan berjadual tidak terjejas. 0 = tiada had.</div>'
        + '<div style="display:flex;gap:8px;align-items:center;margin-top:8px"><input id="hpN" type="number" min="0" max="50" value="' + (d.max || 0) + '" style="width:90px;padding:10px;border:1px solid #d0d5dd;border-radius:10px;font:800 16px system-ui"><button class="bj-add" id="hpS" type="button">Simpan</button></div>'
        + '<div class="mut" style="margin-top:6px">Sedang disediakan sekarang: <b>' + (d.aktif || 0) + '</b>' + (d.max ? ' / ' + d.max + (d.aktif >= d.max ? ' · <b style="color:#b42318">SIBUK</b>' : '') : '') + '</div></div>';
      box.querySelector('#hpS').onclick = function () { V().kedaiSibuk('set', { max: +box.querySelector('#hpN').value }).then(function (r) { draw(r.data); }, function (e) { alert(e.message); }); };
    };
    V().kedaiSibuk('saya', {}).then(function (r) { if (r.data && r.data.enabled) draw(r.data); }).catch(function () {});
  }

  window.MRKBajet = { mount: mount, favBtn: favBtn, vendor: vendor, TAGS: TAGS, tagsOf: tagsOf, chips: chips, PL: PL, PC: PC, lvl: lvl, boleh: boleh, pilihPedas: pilihPedas, tagForm: tagForm, tagRead: tagRead, had: had };
})();
