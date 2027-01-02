/* 📅 Peringatan Penting + 🤲 doa — UI (suis peringatanPenting). Tarikh diisi pengguna sendiri; notifikasi dihantar pelayan.
   API: MRKIngat.open(role) */
(function (g, d) {
  'use strict';
  if (g.MRKIngat) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var F = { lesen: ['🪪', 'Lesen memandu'], roadtax: ['🚦', 'Road tax (LKM)'], insurans: ['🛡️', 'Insurans kenderaan'], pbt: ['🏪', 'Lesen perniagaan PBT'], halal: ['✅', 'Sijil halal'], tifoid: ['💉', 'Suntikan tifoid'] };
  var BLN = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
  var DOA = ['Semoga dipermudahkan segala urusan dan sentiasa dilindungi. 🤲', 'Semoga dimurahkan rezeki yang baik dan melimpah.', 'Semoga selamat pergi dan selamat pulang kepada keluarga.', 'Semoga sihat, tenang dan bahagia bersama orang tersayang.'];
  var chip = function (n, sv) { var L0 = sv ? 'Lewat ' : 'Tamat '; var c = n < 0 ? '#DC2626' : n <= 7 ? '#EA580C' : n <= 30 ? '#CA8A04' : '#16A34A', t = n < 0 ? L0 + (-n) + ' hari' + (sv ? '' : ' lalu') : n === 0 ? (sv ? 'Hari ini' : 'Tamat hari ini') : n === 1 ? 'Esok' : n + ' hari lagi'; return '<span style="background:' + c + '1A;color:' + c + ';font-weight:800;font-size:12px;padding:4px 9px;border-radius:99px;white-space:nowrap">' + t + '</span>'; };
  var inp = 'style="width:100%;padding:10px;border:1.5px solid #D5DAE3;border-radius:10px;font:inherit;background:#fff"';

  function open(role) {
    var V = g.MYRIDERKU_V81; if (!V || !V.peringatan) return;
    var ov = d.createElement('div'); ov.style.cssText = 'position:fixed;inset:0;z-index:2147483100;background:rgba(10,15,30,.6);display:flex;align-items:flex-end;justify-content:center';
    ov.innerHTML = '<div style="background:#fff;color:#0F1B3D;width:100%;max-width:520px;max-height:92vh;overflow:auto;border-radius:22px 22px 0 0;padding:18px 16px 28px;font:14.5px/1.45 system-ui,sans-serif">'
      + '<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:18px">📅 Peringatan Penting</b><button type="button" data-x style="border:0;background:#F1F3F7;width:36px;height:36px;border-radius:12px">✕</button></div>'
      + '<p style="margin:6px 0 10px;color:#55607A;font-size:13px">' + (window.MRKLembut ? MRKLembut.pick('ingat-doa', DOA) : DOA[Math.floor(Math.random() * DOA.length)]) + '<br>Isi tarikh tamat — kami ingatkan 30, 14, 7 dan 1 hari sebelum. Hanya anda yang nampak maklumat ini.</p><div data-b>Memuatkan…</div></div>';
    d.body.appendChild(ov);
    var close = function () { ov.remove(); }; ov.querySelector('[data-x]').onclick = close; ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    var B = ov.querySelector('[data-b]'), keys = ['lesen', 'roadtax', 'insurans'].concat(role === 'vendor' ? ['pbt', 'halal', 'tifoid'] : []);
    var draw = function (r) {
      var by = {}; (r.items || []).forEach(function (x) { by[x.k] = x; }); var lh = (r.lahir || '').split('-'), sv = by.servis || {};
      var h = keys.map(function (k) { var x = by[k] || {};
        return '<div style="border:1.5px solid #E3E7EF;border-radius:14px;padding:10px 12px;margin-bottom:8px"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px"><b>' + F[k][0] + ' ' + F[k][1] + '</b>' + (x.date ? chip(x.left) : '') + '</div>'
          + '<input type="date" data-k="' + k + '" value="' + esc(x.date || '') + '" ' + inp + '>' + (x.kyc ? '<small style="color:#7A849A">Diambil daripada pengesahan identiti anda.</small>' : '') + '</div>'; }).join('');
      h += '<div style="border:1.5px solid #E3E7EF;border-radius:14px;padding:10px 12px;margin-bottom:8px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b>🔧 Servis kenderaan</b>' + (sv.date ? chip(sv.left, 1) : '') + '</div>'
        + '<div style="display:grid;grid-template-columns:1.4fr 1fr;gap:6px"><label style="font-size:12px;color:#55607A">Servis terakhir<input type="date" data-sv-at value="' + esc(sv.last || '') + '" ' + inp + '></label><label style="font-size:12px;color:#55607A">Setiap<select data-sv-b ' + inp + '>' + [1, 2, 3, 4, 6, 12].map(function (b) { return '<option value="' + b + '"' + ((sv.b || 3) === b ? ' selected' : '') + '>' + b + ' bulan</option>'; }).join('') + '</select></label></div>'
        + '<button type="button" data-sv style="margin-top:6px;border:0;border-radius:10px;padding:9px 12px;background:#0F1B3D;color:#fff;font-weight:700">✔ Saya baru servis hari ini</button></div>';
      h += '<div style="border:1.5px solid #E3E7EF;border-radius:14px;padding:10px 12px;margin-bottom:8px"><b>🎂 Hari jadi</b> <small style="color:#7A849A">(pilihan — hari & bulan sahaja)</small><div style="display:grid;grid-template-columns:1fr 1.4fr;gap:6px;margin-top:6px"><select data-hd ' + inp + '><option value="">Hari</option>' + Array.from({ length: 31 }, function (_, i) { var v = ('0' + (i + 1)).slice(-2); return '<option' + (lh[1] === v ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select><select data-hm ' + inp + '><option value="">Bulan</option>' + BLN.map(function (m, i) { var v = ('0' + (i + 1)).slice(-2); return '<option value="' + v + '"' + (lh[0] === v ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select></div><small style="color:#7A849A">Kami hantar ucapan & doa pada hari istimewa anda 🤲</small></div>';
      h += '<label style="display:flex;gap:10px;align-items:center;padding:8px 2px"><input type="checkbox" data-doa' + (r.doa !== false ? ' checked' : '') + ' style="width:20px;height:20px"> Sertakan doa baik dalam peringatan 🤲</label><p data-m style="font-size:12.5px;color:#16A34A;min-height:16px;margin:4px 0 0"></p>';
      B.innerHTML = h;
    };
    var msg = function (t, bad) { var m = B.querySelector('[data-m]'); if (m) { m.style.color = bad ? '#DC2626' : '#16A34A'; m.textContent = t; } };
    var call = function (o) { return V.peringatan(o.op, o).then(function (r) { draw((r && r.data) || {}); msg('✔ Disimpan. Semoga dipermudahkan urusan anda 🤲'); }, function (e) { msg((e && e.message) || 'Gagal disimpan.', true); }); };
    V.peringatan('senarai', {}).then(function (r) { draw((r && r.data) || {}); }, function (e) { B.textContent = (e && e.message) || 'Tidak dapat dimuatkan.'; });
    B.addEventListener('change', function (e) { var t = e.target;
      if (t.dataset.k) return call({ op: t.value ? 'set' : 'padam', k: t.dataset.k, v: t.value });
      if (t.hasAttribute('data-sv-at') || t.hasAttribute('data-sv-b')) { var at = B.querySelector('[data-sv-at]').value; if (at) call({ op: 'set', k: 'servis', at: at, b: +B.querySelector('[data-sv-b]').value }); return; }
      if (t.hasAttribute('data-hd') || t.hasAttribute('data-hm')) { var dd = B.querySelector('[data-hd]').value, mm = B.querySelector('[data-hm]').value; if (dd && mm) call({ op: 'set', k: 'lahir', v: mm + '-' + dd }); else if (!dd && !mm) call({ op: 'padam', k: 'lahir' }); return; }
      if (t.hasAttribute('data-doa')) call({ op: 'doa', v: t.checked });
    });
    B.addEventListener('click', function (e) { if (!e.target.closest('[data-sv]')) return; var n = new Date(), v = n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2) + '-' + ('0' + n.getDate()).slice(-2); call({ op: 'set', k: 'servis', at: v, b: +B.querySelector('[data-sv-b]').value }); });
  }
  g.MRKIngat = { open: open };
})(window, document);
