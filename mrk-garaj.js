/* MYRIDERKU — 🚘 Garaj Saya (paparan Rider). Data & semakan 100% di pelayan (functions/garaj.js, suis garajSaya).
   MRKGaraj.bar() = jalur kenderaan untuk Command Centre; MRKGaraj.open() = helaian garaj; acara 'mrk-garaj' bila data berubah. */
(function (g, d) {
  'use strict';
  var D = null, X = null, sibuk = false, G = { on: false };
  var V = function () { return g.MYRIDERKU_V81; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pick = function (k, a) { return g.MRKLembut && MRKLembut.pick ? MRKLembut.pick(k, a) : a[Math.floor(Math.random() * a.length)]; };
  var J = function (j) { return (D && D.jenis.filter(function (x) { return x.j === j; })[0]) || { n: { Motor: 'Motosikal', Kereta: 'Kereta', Pikap: 'Pikap 4x4', Van: 'Van', VanBesar: 'Van Besar', LoriKecil: 'Lori Kecil', LoriSederhana: 'Lori Sederhana', LoriBesar: 'Lori Besar' }[j] || j, i: { Motor: '🛵', Kereta: '🚗', Pikap: '🛻', Van: '🚐', VanBesar: '🚐', LoriBesar: '🚛' }[j] || '🚚', kg: 0, lic: [] }; };
  var kini = function () { return D && D.senarai.filter(function (v) { return v.id === D.guna; })[0]; };
  var msg = function (e) { return (e && e.message) || 'Talian perlahan. Cuba sekali lagi, ya 🤍'; };
  var toast = function (t) { if (typeof g.toast === 'function') g.toast(t); };
  function set(r) { D = r && r.data; G.on = !!(D && D.enabled); if (!G.on) D = null; G.d = D; laci(); try { d.dispatchEvent(new Event('mrk-garaj')); } catch (e) {} return D; }
  function css() {
    if (d.getElementById('gjCss')) return; var s = d.createElement('style'); s.id = 'gjCss';
    s.textContent = '#gjX{position:fixed;inset:0;z-index:5900;background:rgba(8,12,24,.62);display:flex;align-items:flex-end;justify-content:center}'
      + '#gjX .gj{width:100%;max-width:520px;max-height:92vh;overflow:auto;background:#fff;color:#101828;border-radius:22px 22px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom));font:400 14px/1.5 Inter,system-ui,sans-serif;text-align:left}'
      + '#gjX .h{display:flex;align-items:center;gap:10px;margin-bottom:4px}#gjX .h b{flex:1;font-size:19px;font-weight:800;color:#101828}#gjX .xx{width:40px;height:40px;border:0;border-radius:50%;background:#F2F4F7;color:#344054;font-size:16px;cursor:pointer}'
      + '#gjX .m{color:#475467;font-size:13.5px}#gjX .v{display:flex;align-items:center;gap:12px;border:1.5px solid #EAECF0;border-radius:16px;padding:12px;margin-top:10px;background:#fff}#gjX .v.on{border-color:#12B76A;background:#F6FEF9}'
      + '#gjX .v .ic{flex:none;width:46px;height:46px;border-radius:14px;background:#FFF1EC;display:grid;place-items:center;font-size:24px}#gjX .v .t{flex:1;min-width:0}#gjX .v .t b{display:block;font-size:15.5px;color:#101828}#gjX .v .t span{display:block;font-size:12.5px;color:#475467}#gjX .v .t .bg{color:#B54708}#gjX .v .t .no{color:#B42318}'
      + '#gjX .b{min-height:44px;border:0;border-radius:12px;background:#C8102E;color:#fff;font:800 14px Inter,system-ui,sans-serif;padding:0 16px;cursor:pointer}#gjX .b.k{background:#F2F4F7;color:#344054}#gjX .b.f{width:100%;margin-top:14px;min-height:50px;font-size:15px}#gjX .b:disabled{opacity:.55}#gjX .pk{flex:none;font-size:12px;font-weight:800;color:#067647;background:#D1FADF;border-radius:99px;padding:6px 10px}'
      + '#gjX .lk{border:0;background:none;color:#667085;font-size:12.5px;padding:6px 0 0;text-decoration:underline;cursor:pointer}#gjX .kn{background:#FFFAEB;border:1px solid #FEDF89;color:#7A2E0E;border-radius:12px;padding:10px 12px;margin-top:10px;font-size:13px}'
      + '#gjX label{display:block;font-weight:700;font-size:13px;color:#344054;margin:14px 0 6px}#gjX input:not([type=file]),#gjX select{width:100%;box-sizing:border-box;min-height:48px;border:1px solid #D0D5DD;border-radius:12px;padding:0 12px;font:500 16px Inter,system-ui,sans-serif;color:#101828;background:#fff}'
      + '#gjX .js{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}#gjX .js button{border:1.5px solid #EAECF0;border-radius:14px;background:#fff;color:#101828;padding:10px 6px;font:700 13.5px Inter,system-ui,sans-serif;cursor:pointer}#gjX .js button i{display:block;font-style:normal;font-size:26px}#gjX .js button small{display:block;font-weight:500;color:#667085;font-size:12px}#gjX .js button.on{border-color:#C8102E;background:#FFF1F3}'
      + '#gjX .ft{display:flex;align-items:center;gap:10px;border:1.5px dashed #D0D5DD;border-radius:14px;padding:10px 12px;margin:8px 0 0;cursor:pointer;min-height:52px}#gjX .ft.ok{border-style:solid;border-color:#12B76A;background:#F6FEF9}#gjX .ft img{width:44px;height:44px;border-radius:10px;object-fit:cover}#gjX .ft input{display:none}#gjX .er{color:#B42318;font-size:13px;margin-top:10px}'
      + '.ros-gj{display:flex;align-items:center;gap:8px;margin:-2px 0 10px}.ros-gj button{flex:1;min-width:0;display:flex;align-items:center;gap:8px;min-height:44px;border:1.5px solid rgba(255,255,255,.18);border-radius:14px;background:rgba(255,255,255,.07);color:#fff;font:700 13.5px Inter,system-ui,sans-serif;padding:0 12px;cursor:pointer;text-align:left}.ros-gj button span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ros-gj button em{font-style:normal;font-size:12.5px;color:#FDE68A}';
    d.head.appendChild(s);
  }
  function tutup() { if (X) { X.remove(); X = null; } }
  function rangka(h) { css(); if (!X) { X = d.createElement('div'); X.id = 'gjX'; X.setAttribute('role', 'dialog'); X.setAttribute('aria-modal', 'true'); X.setAttribute('aria-label', 'Garaj Saya'); d.body.appendChild(X); X.addEventListener('click', klik); } X.innerHTML = '<div class="gj">' + h + '</div>'; }
  function kad(v) {
    var j = J(v.j), on = v.id === D.guna, kunci = D.aktif > 0;
    var st = on ? '' : v.st === 'semak' ? '<span class="bg">⏳ Sedang disemak Pasukan Pengesahan</span>' : v.st === 'tolak' ? '<span class="no">Perlu dibetulkan: ' + esc(v.sebab) + '</span>' : v.halang ? '<span class="bg">' + esc(v.halang) + '</span>' : '<span>✅ Disahkan</span>';
    if (on && v.halang) st = '<span class="no">' + esc(v.halang) + '</span>';
    return '<div class="v' + (on ? ' on' : '') + '"><div class="ic">' + j.i + '</div><div class="t"><b>' + esc(j.n) + (v.plate ? ' · <i style="font-style:normal;white-space:nowrap">' + esc(v.plate) + '</i>' : '') + '</b>' + (v.model ? '<span>' + esc(v.model) + '</span>' : '') + st + (on ? '' : '<button class="lk" type="button" data-bg="' + esc(v.id) + '">Buang</button>') + '</div>'
      + (on ? '<span class="pk">Sedang guna</span>' : v.st === 'sah' && !v.halang ? '<button class="b" type="button" data-gn="' + esc(v.id) + '"' + (kunci ? ' disabled' : '') + '>Guna</button>' : '') + '</div>';
  }
  function utama() {
    var satu = D.senarai.length < 2;
    rangka('<div class="h"><b>🚘 Garaj Saya</b><button class="xx" type="button" data-x aria-label="Tutup">✕</button></div>'
      + '<div class="m">' + (satu ? pick('garaj', ['Hari hujan nak guna kereta? Tak perlu tunggu kelulusan setiap kali. Ramai Rider ada lebih daripada satu kenderaan. Sahkan sekali, kemudian tukar bila-bila masa.', 'Motosikal masuk bengkel, hari pun terhenti. Kita semua pernah lalui. Simpan kenderaan kedua di sini supaya kerja boleh diteruskan.', 'Ada job besar tetapi sedang guna motosikal? Tambah kereta anda di sini. Selepas disahkan, tukar dengan satu tekan sahaja.']) : pick('garaj2', ['Hari ini nak bawa yang mana? 🤍', 'Pilih kenderaan yang benar-benar anda bawa, supaya pelanggan mudah mengenali anda.', 'Tukar dahulu sebelum menerima pesanan, ya.'])) + '</div>'
      + (D.aktif ? '<div class="kn">🔒 Ada pesanan sedang berjalan. Siapkan dahulu, kemudian anda boleh tukar kenderaan.</div>' : '')
      + D.senarai.map(kad).join('') + '<div class="er" id="gjE" role="alert"></div><button class="b f" type="button" data-tb>＋ Tambah kenderaan</button>');
  }
  var F = null;
  function borang(j) {
    if (!F) F = { j: '', img: {} }; if (j) { F.j = j; F.kelas = ''; }
    var x = F.j && J(F.j), pl = x && !D.lesen.some(function (c) { return x.lic.indexOf(c) >= 0; }), v = function (k) { return esc(F[k] || ''); };
    var ft = function (k, t, s) { return '<label class="ft' + (F.img[k] ? ' ok' : '') + '" style="font-weight:600">' + (F.img[k] ? '<img alt="" src="' + F.img[k] + '">' : '<span style="font-size:22px">📷</span>') + '<span>' + t + '<br><small style="font-weight:500;color:#667085">' + (F.img[k] ? 'Tekan untuk ambil semula' : s) + '</small></span><input type="file" accept="image/*" data-im="' + k + '"></label>'; };
    rangka('<div class="h"><button class="xx" type="button" data-bk aria-label="Kembali">‹</button><b>Tambah kenderaan</b><button class="xx" type="button" data-x aria-label="Tutup">✕</button></div>'
      + '<label>1. Jenis kenderaan</label><div class="js">' + D.jenis.map(function (q) { return '<button type="button" data-j="' + q.j + '" class="' + (q.j === F.j ? 'on' : '') + '"><i>' + q.i + '</i>' + esc(q.n) + '<small>sehingga ' + q.kg.toLocaleString('ms-MY') + ' kg</small></button>'; }).join('') + '</div>'
      + (!x ? '' : (x.barang ? '<div class="kn">Membawa barang orang lain untuk upah dengan ' + esc(x.n.toLowerCase()) + ' memerlukan permit <b>Lesen Pembawa A</b> daripada APAD. Permit ini melindungi anda. Job untuk kenderaan ini belum dibuka; kami simpan dahulu dan maklumkan bila sedia.</div>' : '')
        + '<label for="gjP">2. No. plat</label><input id="gjP" data-f="plate" maxlength="12" autocapitalize="characters" placeholder="cth DAB 1234" value="' + v('plate') + '"><label for="gjM">3. Jenama, model dan warna</label><input id="gjM" data-f="model" maxlength="60" placeholder="' + (x.j === 'Motor' ? 'cth Honda Wave hitam' : 'cth Perodua Myvi putih') + '" value="' + v('model') + '">'
        + (pl ? '<label for="gjL">Kelas lesen untuk ' + esc(x.n.toLowerCase()) + '</label><select id="gjL" data-f="kelas"><option value="">Pilih kelas</option>' + x.lic.map(function (c) { return '<option' + (F.kelas === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>' : '')
        + (x.barang ? '<label for="gjN">No. permit Lesen Pembawa A</label><input id="gjN" data-f="permit" maxlength="40" value="' + v('permit') + '"><label for="gjT">Tarikh tamat permit</label><input id="gjT" type="date" data-f="permitExp" value="' + v('permitExp') + '">' : '')
        + '<label>4. Gambar</label>' + ft('imgKend', 'Kenderaan', 'No. plat mesti jelas') + (pl ? ft('imgLesen', 'Lesen memandu', 'Kelas dan tarikh tamat jelas') : '') + (x.barang ? ft('imgPermit', 'Permit Lesen Pembawa A', 'Semua tulisan jelas') : '')
        + '<div class="er" id="gjE" role="alert"></div><button class="b f" type="button" style="background:#C8102E!important;color:#fff!important;border:0!important" data-ht>Hantar untuk pengesahan</button><div class="m" style="margin-top:8px;font-size:12.5px">🔒 Gambar disimpan secara peribadi dan hanya dilihat oleh Pasukan Pengesahan.</div>'));
    var bx = X.querySelector('.gj');
    bx.oninput = function (e) { var k = e.target.dataset.f; if (k) F[k] = e.target.value; };
    bx.onchange = function (e) { var k = e.target.dataset.im, f = e.target.files && e.target.files[0]; if (e.target.dataset.f) F[e.target.dataset.f] = e.target.value; if (!k || !f) return;
      g.RKB.compressImg(f, 1280, .72).then(function (u) { var t = bx.scrollTop; F.img[k] = u; borang(); X.querySelector('.gj').scrollTop = t; }, function () { ralat('Gambar tidak dapat dibaca. Cuba ambil semula, ya.'); }); };
  }
  function ralat(t) { var e = d.getElementById('gjE'); if (e) { e.textContent = t; e.scrollIntoView({ block: 'nearest' }); } }
  function buat(op, p, b, siap) { if (sibuk) return; sibuk = true; if (b) b.disabled = true; ralat(''); return V().garaj(op, p).then(function (r) { sibuk = false; set(r); if (siap) siap(); if (X) utama(); }, function (e) { sibuk = false; if (b) b.disabled = false; ralat(msg(e)); }); }
  function klik(e) {
    if (e.target === X) return sibuk ? null : tutup(); var b = e.target.closest('button'); if (!b) return; var s = b.dataset;
    if ('x' in s) { if (!sibuk) tutup(); } else if ('bk' in s) utama(); else if ('tb' in s) borang(); else if (s.j) { borang(s.j); }
    else if (s.gn) buat('pilih', { id: s.gn }, b, function () { var v = kini(); toast(J(v.j).i + ' Kini guna ' + J(v.j).n + (v.plate ? ' · ' + v.plate : '')); tutup(); });
    else if (s.bg) { if (confirm('Buang kenderaan ini dari garaj? Untuk guna semula, ia perlu disahkan sekali lagi.')) buat('buang', { id: s.bg }, b); }
    else if ('ht' in s) buat('tambah', Object.assign({ jenis: F.j, plate: F.plate, model: F.model, kelas: F.kelas, permit: F.permit, permitExp: F.permitExp }, F.img), b, function () { F = null; toast('Terima kasih! Kami semak secepat mungkin 🤍'); });
  }
  /* Jalur dalam Command Centre */
  G.bar = function (tier) { css(); var v = kini(), h = v ? '<button type="button" class="ros-gjb"><span>' + J(v.j).i + ' ' + esc(J(v.j).n) + (v.plate ? ' · ' + esc(v.plate) : '') + '</span><em>Tukar ›</em></button>' : ''; return h || tier ? '<div class="ros-gj">' + h + (tier || '') + '</div>' : ''; };
  /* Laci app Rider biasa: elemen asal untuk MRKLaciHP (pautan satu tekan) */
  function laci() { var a = d.getElementById('gjLink'), app = d.getElementById('app'); if (!G.on) { if (a) a.remove(); return; } if (!a && app && d.body.classList.contains('role-rider')) { a = d.createElement('a'); a.id = 'gjLink'; a.href = '#garaj'; a.textContent = '🚘 Garaj Saya'; a.onclick = function (e) { e.preventDefault(); G.open(); }; app.appendChild(a); } }
  G.muat = function () { return V().garaj('saya').then(set, function () { return null; }); };
  G.open = function () { css(); rangka('<div class="h"><b>🚘 Garaj Saya</b><button class="xx" type="button" data-x aria-label="Tutup">✕</button></div><div class="m">Sebentar, ya…</div>'); V().garaj('saya').then(function (r) { if (!X) return; if (set(r)) utama(); else X.querySelector('.m').textContent = 'Garaj Saya akan dibuka tidak lama lagi 🤍'; }, function (e) { if (X) X.querySelector('.m').textContent = msg(e); }); };
  d.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.ros-gjb')) G.open(); });
  g.MRKGaraj = G;
  function mula() { if (!V() || !V().garaj || !g.RKB || !RKB.auth) return; var sudah = false;
    RKB.auth.onAuthStateChanged(function (u) { if (!u || u.isAnonymous) { D = null; G.on = false; sudah = false; return; } if (sudah) return; sudah = true;
      V().featureFlags().then(function (r) { var f = (r && r.data && r.data.flags) || {}; if (!f.garajSaya) return; G.muat().then(function () { if (G.on && /[?&]garaj=1/.test(location.search)) G.open(); }); }, function () {}); }); }
  mula();
})(window, document);
