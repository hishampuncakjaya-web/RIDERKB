/* 🚚 MYRIDERKU × Delyva — paparan Vendor (suis delyvaPos + posVendor). Backend: functions/delyva.js (kedaiDelyva).
   Vendor guna akaun Delyva SENDIRI; kos kurier ditolak oleh Delyva daripada kredit Vendor. Cara manual (isi No. Jejak) kekal berfungsi.
   Kad pesanan dilukis semula setiap kali data berubah, jadi keadaan panel disimpan dalam S[orderId]. */
(function () {
  'use strict';
  if (window.MRKDelyva) return;
  var PORTAL = 'https://my.delyva.app/customer';
  var d = document, $ = function (i) { return d.getElementById(i); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rm = function (n) { return 'RM' + (Math.round(Number(n) * 100) / 100).toFixed(2); };
  var kg = function (v) { return Number(String(v || '').trim().replace(',', '.')); };
  var msg = function (e) { return String((e && e.message) || 'Belum berjaya. Cuba sebentar lagi 🤍'); };
  var P = function (op, x) { return window.MYRIDERKU_V81.kedaiDelyva(op, x || {}).then(function (r) { return (r && r.data) || {}; }); };
  var A = null, S = {};   // A = status akaun Delyva kedai; S = keadaan panel setiap pesanan
  function css() {
    if ($('dv-css')) return; var s = d.createElement('style'); s.id = 'dv-css';
    s.textContent = '.dv{margin-top:10px;padding:12px;border:1.5px solid #F3C3B5;border-radius:14px;background:#FFF8F4;color:#3B0D14}.dv label{display:block;font-size:13px;font-weight:700;margin-top:8px}.dv-m{font-size:13px;line-height:1.5;color:#5f4a4a}.dv-o{display:flex;gap:10px;align-items:center;width:100%;min-height:52px;margin-top:6px;padding:9px 12px;border:1.5px solid #e3d5d0;border-radius:12px;background:#fff;color:#1E1214;font:inherit;text-align:left;cursor:pointer}.dv-o.on{border-color:#C8102E;background:#FFF1F1}.dv-o span{flex:1;min-width:0;overflow-wrap:anywhere}.dv-o small{display:block;color:#5f4a4a}.dv-b{display:grid;gap:8px;margin-top:10px}.dv-e{margin-top:8px;font-size:13.5px;font-weight:700;color:#B42318}.dv-l{font-size:13px;font-weight:700;color:#A30D24}';
    d.head.appendChild(s);
  }

  /* ---------- Laci tetapan: sambung akaun ---------- */
  function settings(el) {
    if (!el || !window.MYRIDERKU_V81 || !MYRIDERKU_V81.kedaiDelyva) return; css();
    P('get').then(function (r) { A = r; lukis(el, false); segar(); }).catch(function () { if (!el._r) { el._r = 1; setTimeout(function () { settings(el); }, 3000); } });
  }
  function lukis(el, terbuka) {
    if (!A || !A.enabled) { el.innerHTML = ''; return; }
    var a = A.asal || {}, on = A.sambung, f = function (id, t, v, x) { return '<label for="' + id + '">' + t + '</label><input id="' + id + '" value="' + esc(v || '') + '" ' + (x || '') + '>'; };
    el.innerHTML = '<details class="card mp-box" id="dvCard"' + (terbuka ? ' open' : '') + '><summary style="cursor:pointer;font-weight:800">🚚 ' + (on ? 'Delyva <span style="color:#067647">· BERSAMBUNG</span>' : 'Penat taip alamat kurier satu per satu?') + '</summary>' +
      '<div class="dv-m" style="margin-top:6px">Setiap bungkusan perlu dibandingkan harganya, disalin alamatnya dan ditaip No. Jejaknya. Satu nombor tersilap, pelanggan pula yang risau. Ramai peniaga kecil lalui perkara sama 🤍 Sambung akaun Delyva anda sekali sahaja. Selepas itu banding harga kurier, tempah dan cetak label terus dari kad pesanan, dan No. Jejak masuk sendiri.</div>' +
      (on ? '<div class="dv"><b>🧮 Berapa patut saya caj pos?</b><div class="dv-m">Masukkan berat biasa bungkusan kedai anda.</div><label for="dvAk">Berat (kg)</label><input id="dvAk" inputmode="decimal" value="1"><div class="dv-b"><button type="button" class="btn gry full" id="dvAn">Semak kos kurier</button></div><div id="dvAr" aria-live="polite"></div></div>'
        : '<div class="dv-m" style="margin-top:8px">1. Buka <a class="dv-l" href="' + PORTAL + '" target="_blank" rel="noopener">portal Delyva ↗</a>, daftar dan tambah kredit.<br>2. Di portal itu, cari bahagian <b>API</b> dan salin kunci API (access token).<br>3. Tampal di bawah bersama alamat tempat kurier mengambil bungkusan.</div>') +
      '<label for="dvK">' + (on ? 'Kunci API baharu (biarkan kosong jika tidak bertukar)' : 'Kunci API Delyva') + '</label><input id="dvK" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Tampal di sini">' +
      f('dvN', 'Nama pengirim', a.nama, 'maxlength="60"') + f('dvT', 'Telefon pengirim', a.tel, 'type="tel" maxlength="20"') + f('dvA', 'Alamat ambil bungkusan', a.alamat, 'maxlength="200"') + f('dvB', 'Bandar', a.bandar, 'maxlength="50"') +
      '<div class="mp-row"><div>' + f('dvP', 'Poskod', a.poskod, 'inputmode="numeric" maxlength="5"') + '</div><div><label for="dvS">Negeri</label><select id="dvS"><option value="">Pilih</option>' + (A.negeri || []).map(function (n) { return '<option' + (n === a.negeri ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="dv-m" style="margin-top:8px">🔒 Kunci disulitkan di pelayan dan tidak dipaparkan semula. Kos kurier ditolak daripada kredit Delyva anda, bukan daripada wallet MYRIDERKU.</div>' +
      '<div class="dv-b"><button type="button" class="btn full" id="dvGo">' + (on ? '💾 Simpan perubahan' : '🔗 Sambung Delyva') + '</button>' + (on ? '<button type="button" class="btn gry full" id="dvX">Putuskan sambungan</button>' : '') + '</div><div class="dv-m" id="dvMs" aria-live="polite" style="margin-top:6px"></div></details>';
    var ms = $('dvMs'), v = function (i) { return $(i).value.trim(); };
    $('dvGo').onclick = function () {
      var b = this; b.disabled = true; ms.textContent = '⏳ Menyemak dengan Delyva…';
      P('sambung', { key: v('dvK'), asal: { nama: v('dvN'), tel: v('dvT'), alamat: v('dvA'), bandar: v('dvB'), poskod: v('dvP'), negeri: $('dvS').value } }).then(function () { return P('get'); }).then(function (r) { A = r; lukis(el, true); $('dvMs').textContent = '✅ Disimpan. Panel Delyva kini ada pada kad pesanan pos yang sudah Siap.'; segar(); })
        .catch(function (e) { b.disabled = false; ms.textContent = msg(e); });
    };
    if (!on) return;
    $('dvX').onclick = function () { if (!confirm('Putuskan Delyva? Tempahan yang sudah dibuat kekal di portal Delyva.')) return; P('putus').then(function () { A.sambung = false; A.asal = null; lukis(el, true); segar(); }).catch(function (e) { ms.textContent = msg(e); }); };
    $('dvAn').onclick = function () {
      var b = this, o = $('dvAr'); b.disabled = true; o.textContent = '⏳ Menyemak harga…';
      P('anggar', { kg: kg(v('dvAk')) }).then(function (r) { var x = r.anggar || {}, t = function (z, n) { return '<div style="margin-top:6px"><b>' + n + ':</b> ' + (x[z] ? 'dari ' + rm(x[z].rm) + ' (' + esc(x[z].kurier) + ')' : 'tiada kurier ditemui') + '</div>'; };
        o.innerHTML = t('sm', 'Semenanjung') + t('ss', 'Sabah / Sarawak') + '<div class="dv-m">Anggaran ke bandar utama sahaja. Kawasan pedalaman atau bungkusan lebih besar boleh lebih mahal, jadi tetapkan caj pos dengan sedikit ruang.</div>'; })
        .catch(function (e) { o.textContent = msg(e); }).then(function () { b.disabled = false; });
    };
  }

  /* ---------- Panel dalam kad pesanan ---------- */
  function html(o, id) {
    var p = o.pos, s = S[id] || (S[id] = {}), b = function (op, t, c) { return '<button type="button" class="btn ' + (c || '') + ' full" data-dv="' + op + '" data-id="' + esc(id) + '"' + (s.sibuk ? ' disabled' : '') + '>' + (s.sibuk === op ? '⏳ Sekejap ya…' : t) + '</button>'; };
    var e = s.ralat ? '<div class="dv-e" role="alert">' + esc(s.ralat) + '</div>' : '';
    if (p.dv) return '<b>🚚 ' + esc(p.kurier || 'Kurier') + '</b><div style="margin-top:4px">' + esc(p.dv.txt || 'Dalam proses kurier') + '</div>' + (p.awb ? '' : '<div class="dv-m">No. Jejak sedang dijana oleh kurier. Tekan Semak status sebentar lagi.</div>') +
      '<div class="dv-b">' + b('label', '🖨️ Muat turun label') + (!p.dipos && p.awb ? b('serah', '📮 Sudah serah kepada kurier', 'gry') : '') + b('jejak', '🔄 Semak status', 'gry') + (!p.dipos ? b('batal', 'Batalkan tempahan kurier', 'gry') : '') + '</div>' + (s.ok ? '<div class="dv-m" style="margin-top:6px">' + esc(s.ok) + '</div>' : '') + e;
    var h = '<b>🚚 Tempah kurier dengan Delyva</b>';
    if (s.semak) return h + '<div class="dv-m">Semak portal Delyva dahulu. Tekan butang di bawah hanya jika <b>tiada</b> tempahan untuk pesanan ini.</div>' + e + '<div class="dv-b"><a class="btn gry full" style="text-align:center;text-decoration:none" href="' + PORTAL + '" target="_blank" rel="noopener">Buka portal Delyva ↗</a>' + b('semula', 'Tiada tempahan. Cuba semula') + '</div>';
    if (s.tunggu) return h + '<div class="dv-m">Cubaan dengan ' + esc(s.tunggu.kurier) + ' (' + rm(s.tunggu.rm) + ') belum dapat dipastikan. Cuba semula menyambung tempahan yang sama.</div>' + e + '<div class="dv-b">' + b('lagi', '🔁 Cuba semula') + '</div>';
    h += '<label for="dvkg_' + esc(id) + '">Berat bungkusan (kg)</label><input id="dvkg_' + esc(id) + '" data-dvkg="' + esc(id) + '" inputmode="decimal" placeholder="Cth: 1.5" value="' + esc(s.kg || '') + '">';
    if (s.L) {
      h += '<div class="dv-m" style="margin-top:8px">Pelanggan sudah bayar caj pos <b>' + rm(p.rm) + '</b>. Pilih kurier:</div>' + (s.L.length ? s.L.map(function (x) { var beza = Math.round((p.rm - x.rm) * 100) / 100; return '<button type="button" class="dv-o' + (s.kod === x.kod ? ' on' : '') + '" data-dvk="' + esc(x.kod) + '" data-id="' + esc(id) + '" aria-pressed="' + (s.kod === x.kod) + '"><span><b>' + esc(x.kurier) + '</b><small>' + esc(x.nama) + (beza < 0 ? ' · kedai tambah ' + rm(-beza) : '') + '</small></span><b>' + rm(x.rm) + '</b></button>'; }).join('') : '<div class="dv-m">Tiada kurier untuk alamat atau berat ini. Semak berat, atau pos sendiri dan isi No. Jejak di bawah.</div>');
    }
    var c = s.L && s.L.filter(function (x) { return x.kod === s.kod; })[0];
    return h + e + '<div class="dv-b">' + (c ? b('tempah', '✅ Tempah ' + esc(c.kurier) + ' · ' + rm(c.rm)) : '') + b('harga', s.L ? 'Semak harga semula' : 'Banding harga kurier', s.L ? 'gry' : '') + '</div>';
  }
  function order(o, id) {   // dipanggil oleh MRKPos.vendorOrder
    if (!o || !o.pos || !A || !A.enabled) return '';
    if (!(o.pos.dv || (A.sambung && o.status === 'siap' && !o.pos.awb)) || o.status === 'selesai' || o.status === 'batal') return '';
    css(); (S[id] = S[id] || {}).o = o; return '<div class="dv" data-dvp="' + esc(id) + '">' + html(o, id) + '</div>';
  }
  function lagi(id) { var e = d.querySelector('[data-dvp="' + id + '"]'), s = S[id]; if (e && s && s.o) e.innerHTML = html(s.o, id); }
  function segar() { try { if (typeof window.__mrkLukis === 'function') window.__mrkLukis(); } catch (_) {} }
  function muat(pdf, id) {
    var b = atob(pdf), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    var a = d.createElement('a'); a.href = URL.createObjectURL(new Blob([u], { type: 'application/pdf' })); a.download = 'label-' + String(id).slice(0, 8) + '.pdf'; d.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
  }
  function buat(op, id) {
    var s = S[id]; if (!s || s.sibuk) return; var p = null, pilih = s.L && s.L.filter(function (x) { return x.kod === s.kod; })[0];
    s.ralat = ''; s.ok = '';
    if (op === 'harga') { var w = kg(s.kg); if (!(w >= 0.1 && w <= 30)) { s.ralat = 'Isi berat antara 0.1 hingga 30 kg.'; return lagi(id); } s.kod = ''; p = function () { return P('harga', { orderId: id, kg: w }).then(function (r) { if (r.tunggu) s.tunggu = r.pilih; else { s.L = r.senarai || []; s.w = r.kg; } }); }; }
    if (op === 'tempah' && pilih) { if (!confirm('Tempah ' + pilih.kurier + ' dengan harga ' + rm(pilih.rm) + '? Kos ini ditolak daripada kredit Delyva anda.')) return; p = function () { return P('tempah', { orderId: id, kg: s.w, kod: pilih.kod, rm: pilih.rm }); }; s.tunggu0 = { kod: pilih.kod, kurier: pilih.kurier, rm: pilih.rm, kg: s.w }; }
    if (op === 'lagi') p = function () { return P('tempah', { orderId: id, kg: s.tunggu.kg, kod: s.tunggu.kod, rm: s.tunggu.rm }); };
    if (op === 'semula') p = function () { var t = s.tunggu || {}; return P('tempah', { orderId: id, kg: t.kg, kod: t.kod, rm: t.rm, semak: true }); };
    if (op === 'label') p = function () { return P('label', { orderId: id }).then(function (r) { muat(r.pdf, id); s.ok = '✅ Label dimuat turun. Cetak dan tampal pada bungkusan.'; }); };
    if (op === 'jejak') p = function () { return P('jejak', { orderId: id }).then(function (r) { s.ok = r.txt ? 'Status terkini: ' + r.txt : 'Belum ada status baharu.'; }); };
    if (op === 'serah') { if (!confirm('Bungkusan sudah diserahkan kepada kurier? Pelanggan akan dimaklumkan.')) return; p = function () { return P('serah', { orderId: id }); }; }
    if (op === 'batal') { if (!confirm('Batalkan tempahan kurier ini? Pesanan pelanggan tidak dibatalkan.')) return; p = function () { return P('batal', { orderId: id }).then(function () { var o = s.o; S[id] = s = { o: o, kg: s.kg }; }); }; }
    if (!p) return; s.sibuk = op; lagi(id);
    p().then(function (r) { if (/tempah|lagi|semula/.test(op)) { s.L = s.tunggu = s.semak = null; s.ok = '✅ Kurier ditempah. Muat turun label dan tampal pada bungkusan.'; } })
      .catch(function (e) { s.ralat = msg(e); if (e && e.details && e.details.semak) { s.semak = true; } else if (/tempah|lagi|semula/.test(op)) { s.semak = false; if (/Cuba semula/.test(s.ralat)) s.tunggu = s.tunggu || s.tunggu0; else { s.tunggu = null; s.L = null; } } })
      .then(function () { S[id].sibuk = ''; lagi(id); });
  }
  d.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-dv],[data-dvk]'); if (!t) return; e.preventDefault(); var id = t.dataset.id;
    if (t.dataset.dvk) { S[id].kod = t.dataset.dvk; return lagi(id); } buat(t.dataset.dv, id);
  });
  d.addEventListener('input', function (e) { var i = e.target && e.target.dataset && e.target.dataset.dvkg; if (i && S[i]) S[i].kg = e.target.value; });

  window.MRKDelyva = { settings: settings, order: order };
})();
