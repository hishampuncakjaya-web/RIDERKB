/* MYRIDERKU — ⏰ Waktu Berniaga & 🏖️ Cuti (paparan). Logik sama dengan pelayan (functions/waktu.js openNow). */
(function (W, d) {
  'use strict';
  var MY = 8 * 3600e3, HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
  var RG = /^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)$/, YMD = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ymd = function (t) { return new Date(t + MY).toISOString().slice(0, 10); };
  function rng(s) { var m = RG.exec(String(s || '')); return m ? [+m[1] * 60 + +m[2], +m[3] * 60 + +m[4]] : null; }
  var jam12 = function (hm) { var h = +hm.slice(0, 2), m = hm.slice(3); return (h % 12 || 12) + (m !== '00' ? ':' + m : '') + (h < 12 ? ' pg' : h < 19 ? ' ptg' : ' mlm'); };
  var tgl = function (s) { return new Date(s + 'T00:00:00+08:00').toLocaleDateString('ms-MY', { day: 'numeric', month: 'short' }); };
  var H = null;   // 🇲🇾 cuti umum rasmi (publicConfig/cutiUmum, diisi Admin)
  function load(db) { if (H || !db) return Promise.resolve(H); return db.ref('publicConfig/cutiUmum').once('value').then(function (x) { H = x.val() || {}; return H; }, function () { H = {}; return H; }); }
  function holOf(d, ng) { var h = H && H[d]; if (!h || !h.n) return null; var L = Array.isArray(h.ng) ? h.ng : Object.values(h.ng || {}); return L.indexOf('*') >= 0 || (ng && L.indexOf(ng) >= 0) ? h : null; }
  function openNow(sh, now) {
    now = now || Date.now(); if (!sh) return { ok: false };
    if (+sh.rehat > now && +sh.rehat - now <= 61 * 60e3) return { ok: false, why: 'rehat', hingga: +sh.rehat };   // ⏸️ Rehat Sekejap
    var c = sh.cuti, today = ymd(now);
    if (c && YMD.test(c.dari) && YMD.test(c.hingga) && today >= c.dari && today <= c.hingga) return { ok: false, why: 'cuti', hingga: c.hingga, nota: c.nota };
    var j = sh.jam;
    if (j && j.cu === true) { var hh = holOf(today, j.negeri); if (hh) return { ok: false, why: 'cuti', hingga: today, nota: hh.n, umum: 1 }; } if (!j || j.auto !== true || !Array.isArray(j.d)) return { ok: true };
    var dt = new Date(now + MY), dow = dt.getUTCDay(), t = dt.getUTCHours() * 60 + dt.getUTCMinutes();
    var r = rng(j.d[dow]); if (r && (r[1] > r[0] ? t >= r[0] && t < r[1] : t >= r[0])) return { ok: true };
    var y = rng(j.d[(dow + 6) % 7]); if (y && y[1] <= y[0] && t < y[1]) return { ok: true };
    for (var i = 0; i < 7; i++) { var dd = (dow + i) % 7, s = j.d[dd], q = rng(s); if (q && (i > 0 || q[0] > t)) return { ok: false, why: 'luar', next: (i === 0 ? 'hari ini ' : i === 1 ? 'esok ' : HARI[dd] + ' ') + jam12(s.slice(0, 5)) }; }
    return { ok: false, why: 'luar' };
  }
  /** Label pendek untuk pelanggan. */
  function label(sh) {
    var w = openNow(sh); if (w.ok) { var j = sh && sh.jam; if (j && j.auto && Array.isArray(j.d)) { var s = j.d[new Date(Date.now() + MY).getUTCDay()]; if (s) return '⏰ Hari ini ' + jam12(s.slice(0, 5)) + ' – ' + jam12(s.slice(6)); } return ''; }
    if (w.why === 'cuti') return w.umum ? '🇲🇾 Tutup hari ini · ' + w.nota : '🏖️ Bercuti hingga ' + tgl(w.hingga) + (w.nota ? ' · ' + w.nota : '');
    if (w.why === 'rehat') { var dt = new Date(w.hingga + MY); return '⏸️ Rehat sekejap · buka semula ' + jam12(('0' + dt.getUTCHours()).slice(-2) + ':' + ('0' + dt.getUTCMinutes()).slice(-2)); }
    if (w.why === 'luar') return '⏰ Buka ' + (w.next || 'semula kemudian');
    return '';
  }
  /** Kedai dibuka suis tetapi di luar waktu/cuti → dianggap tutup (sama seperti pelayan). */
  function apply(shops) { Object.keys(shops || {}).forEach(function (k) { var s = shops[k]; if (s && s.open === true && !openNow(s).ok) { s.open = false; s._wt = 1; } }); return shops; }

  /* ---------- Editor Vendor ---------- */
  function editor(box) {
    var V = W.MYRIDERKU_V81; if (!box || !V || !V.waktuNiaga) return;
    V.waktuNiaga('info', {}).then(function (r) {
      var x = r.data; if (!x || !x.enabled) { box.innerHTML = ''; return; }
      var j = x.jam || { auto: false, d: ['', '', '', '', '', '', ''] }, c = x.cuti;
      var row = function (i) { var s = (j.d || [])[i] || '', o = s ? s.slice(0, 5) : '08:00', cl = s ? s.slice(6) : '22:00';
        return '<div class="wt-r" data-i="' + i + '"><label class="wt-d"><input type="checkbox" class="wt-on"' + (s ? ' checked' : '') + '><span>' + HARI[i] + '</span></label><input type="time" class="wt-o" value="' + o + '"><span class="wt-s">–</span><input type="time" class="wt-c" value="' + cl + '"></div>'; };
      box.innerHTML = '<div class="card wt"><style>'
        + '.wt .wt-r{display:grid;grid-template-columns:minmax(96px,1.1fr) 1fr 10px 1fr;gap:6px;align-items:center;margin:6px 0}'
        + '.wt .wt-d{display:flex!important;align-items:center;gap:8px;font-weight:700;font-size:14px;margin:0!important}'
        + '.wt input[type=checkbox]{width:20px!important;height:20px!important;min-width:20px;margin:0!important;padding:0!important;flex:none;accent-color:#D3122A}'
        + '.wt input[type=time],.wt input[type=date],.wt input[type=text],.wt select{width:100%;min-width:0;box-sizing:border-box;padding:8px 6px!important;border:1px solid #e3e7ef;border-radius:10px;font:inherit;font-size:14px!important;height:auto!important}'
        + '.wt .wt-s{text-align:center;color:#98A2B3}.wt .st{font-weight:800;margin:4px 0 8px}.wt .g2{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:6px 0}'
        + '.wt .op{display:flex!important;gap:10px;align-items:flex-start;font-weight:700;margin:8px 0!important;font-size:14px;line-height:1.35}.wt .hl{font-size:12.5px;margin:4px 0 0;padding-left:0;list-style:none}.wt .hl li{padding:3px 0;border-bottom:1px dashed #EAECF0}'
        + '</style>'
        + '<div class="big">⏰ Waktu Berniaga</div><div class="st">' + esc(x.st && x.st.ok ? '🟢 Dalam waktu berniaga sekarang' : x.st && x.st.why === 'cuti' ? '🏖️ Bercuti hari ini' + (x.st.nota ? ' · ' + x.st.nota : '') : '🔴 Di luar waktu berniaga') + '</div>'
        + '<label class="op"><input type="checkbox" id="wtAuto"' + (j.auto ? ' checked' : '') + '><span>Tutup automatik di luar waktu ini</span></label>'
        + '<div class="mut" style="font-size:12px;margin:2px 0 6px">Suis Buka/Tutup kekal suis utama. Lepas tengah malam dibenarkan (cth. 18:00 – 02:00). Hari tidak ditanda = tutup.</div>'
        + [1, 2, 3, 4, 5, 6, 0].map(row).join('')
        + '<div class="big" style="margin-top:14px">🇲🇾 Cuti Umum</div>'
        + '<label class="op"><input type="checkbox" id="wtCu"' + (j.cu ? ' checked' : '') + '><span>Tutup automatik pada cuti umum nasional &amp; negeri saya</span></label>'
        + '<select id="wtNg"><option value="">— Pilih negeri kedai —</option>' + (x.negeriL || []).map(function (n) { return '<option' + (j.negeri === n ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select>'
        + (x.akan && x.akan.length ? '<ul class="hl">' + x.akan.slice(0, 8).map(function (h) { return '<li>' + (h.kena ? '🔴' : '⚪') + ' ' + tgl(h.t) + ' · ' + esc(h.n) + (h.kena ? ' <b>(tutup)</b>' : '') + '</li>'; }).join('') + '</ul>' : '<div class="mut" style="font-size:12px;margin-top:4px">Senarai cuti umum dikemas kini oleh MYRIDERKU mengikut pengumuman rasmi.</div>')
        + '<button class="btn" type="button" id="wtSave" style="margin-top:10px;width:100%">Simpan waktu &amp; cuti umum</button>'
        + '<div class="big" style="margin-top:16px">🏖️ Cuti Kedai</div>' + (c ? '<div class="st">Cuti ' + tgl(c.dari) + ' – ' + tgl(c.hingga) + (c.nota ? ' · ' + esc(c.nota) : '') + ' <button class="btn sm" type="button" id="wtBatal">Batal cuti</button></div>' : '')
        + '<div class="g2"><label class="mut" style="font-size:12px">Dari<input type="date" id="wtD1" value="' + ymd(Date.now()) + '"></label><label class="mut" style="font-size:12px">Hingga<input type="date" id="wtD2" value="' + ymd(Date.now()) + '"></label></div><input type="text" id="wtN" maxlength="60" placeholder="Nota (cth. Balik kampung)">'
        + '<button class="btn" type="button" id="wtCuti" style="margin-top:6px;width:100%">Tetapkan cuti kedai</button><div class="mut" id="wtMsg"></div></div>';
      var $ = function (i) { return box.querySelector('#' + i); }, msg = function (t) { $('wtMsg').textContent = t; if (W.toast) W.toast(t); };
      $('wtSave').onclick = function () {
        var dd = ['', '', '', '', '', '', '']; box.querySelectorAll('.wt-r').forEach(function (r) { if (r.querySelector('.wt-on').checked) dd[+r.dataset.i] = r.querySelector('.wt-o').value + '-' + r.querySelector('.wt-c').value; });
        V.waktuNiaga('jam', { auto: $('wtAuto').checked, d: dd, cu: $('wtCu').checked, negeri: $('wtNg').value }).then(function () { msg('✅ Disimpan'); editor(box); }, function (e) { msg(e.message); });
      };
      $('wtCuti').onclick = function () { V.waktuNiaga('cuti', { dari: $('wtD1').value, hingga: $('wtD2').value, nota: $('wtN').value }).then(function () { msg('✅ Cuti ditetapkan — pelanggan nampak tarikh kedai dibuka semula'); editor(box); }, function (e) { msg(e.message); }); };
      if ($('wtBatal')) $('wtBatal').onclick = function () { V.waktuNiaga('cutiBatal', {}).then(function () { msg('Cuti dibatalkan'); editor(box); }, function (e) { msg(e.message); }); };
    }, function () {});
  }
  W.MRKWaktu = { openNow: openNow, label: label, apply: apply, editor: editor, load: load };
})(window, document);
