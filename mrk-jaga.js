/* 🔧 Jaga Motor Rider · 💬 Jawapan Pantas Kedai · 🌱 Tanpa Plastik. Backend: functions/jaga.js. */
(function (g, d) {
  'use strict';
  var V = function () { return g.MYRIDERKU_V81; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var toast = function (t) { if (g.MRPro && MRPro.toast) return MRPro.toast(t); alert(t); };
  var msg = function (e) { return (e && e.message ? String(e.message) : 'Ralat').replace(/^.*?:\s*/, ''); };
  var data = function (r) { return (r && r.data) || {}; };
  var card = function (id, bg, bd) { var c = d.getElementById(id) || d.createElement('div'); c.id = id; c.className = 'mpc-card'; c.style.background = bg; c.style.borderColor = bd; return c; };
  var tgl = function (t) { return new Date(t).toLocaleDateString('ms-MY', { day: 'numeric', month: 'short', year: 'numeric' }); };

  /* ---------- 🔧 Jaga Motor (Rider) ---------- */
  var MRKMotor = {
    rider: function (box) {
      if (!box || !V() || !V().jagaMotor) return;
      var c = card('jmC', 'linear-gradient(135deg,#F8FAFC,#EEF2FF)', '#C7D2FE');
      var draw = function (x) {
        if (!x.enabled) { c.remove(); return; }
        var pct = Math.min(100, Math.round(x.sejak / x.selang * 100)), col = x.perlu ? '#DC2626' : x.hampir ? '#F59E0B' : '#16A34A';
        c.innerHTML = '<div style="display:flex;align-items:center"><b style="font-size:16px;flex:1">🔧 Jaga Motor</b><small style="opacity:.7">' + x.km + ' km dihantar</small></div>'
          + (x.adaRekod ? '<div style="font-size:14px;margin:8px 0 4px">' + (x.perlu ? '<b style="color:#DC2626">⚠️ Sudah tiba masa servis / tukar minyak hitam</b>' : 'Servis seterusnya dalam <b>' + Math.max(0, x.baki) + ' km</b>') + '</div>'
            + '<div style="height:10px;background:#E2E8F0;border-radius:99px;overflow:hidden"><div style="height:100%;width:' + pct + '%;background:' + col + '"></div></div>'
            + '<small style="display:block;opacity:.7;margin-top:4px">' + x.sejak + ' / ' + x.selang + ' km sejak servis ' + tgl(x.akhirAt) + '</small>'
            : '<div style="font-size:14px;margin:8px 0">Rekod servis terakhir anda untuk mula mengira. Kami akan ingatkan bila tiba masanya.</div>')
          + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' + ['minyak', 'servis', 'tayar', 'brek'].map(function (j) { return '<button type="button" class="mpc-chip" data-jm="' + j + '">＋ ' + esc(x.jenis[j]) + '</button>'; }).join('') + '</div>'
          + '<div style="display:flex;align-items:center;gap:6px;margin-top:8px;font-size:13px">Ingatkan setiap <select id="jmS" style="padding:6px;border-radius:8px;border:1px solid #CBD5E1">' + x.selangPilihan.map(function (s) { return '<option value="' + s + '"' + (s === x.selang ? ' selected' : '') + '>' + s + ' km</option>'; }).join('') + '</select></div>'
          + (x.log.length ? '<details style="margin-top:8px"><summary style="cursor:pointer;font-size:13px">📋 Rekod servis (' + x.log.length + ')</summary>' + x.log.map(function (l) { return '<div style="font-size:13px;padding:4px 0;border-top:1px solid rgba(0,0,0,.06)">' + tgl(l.at) + ' · ' + esc(l.jenis) + ' · pada ' + l.km + ' km</div>'; }).join('') + '</details>' : '')
          + '<small style="display:block;opacity:.65;margin-top:6px">Km dikira daripada jarak penghantaran pesanan selesai sahaja (tidak termasuk perjalanan ke kedai & pulang), jadi semak juga odometer motor anda.</small>';
      };
      var call = function (op, o) { V().jagaMotor(op, o).then(function (r) { draw(data(r)); if (op === 'servis') toast('✅ Servis direkod'); }).catch(function (e) { toast(msg(e)); }); };
      c.onclick = function (e) { var b = e.target.closest('[data-jm]'); if (b && confirm('Rekod "' + b.textContent.replace('＋ ', '') + '" hari ini?')) call('servis', { jenis: b.dataset.jm }); };
      c.onchange = function (e) { if (e.target.id === 'jmS') call('selang', { selang: +e.target.value }); };
      if (!c.parentNode) box.appendChild(c);
      V().jagaMotor('status').then(function (r) { draw(data(r)); }).catch(function () { c.remove(); });
    }
  };

  /* ---------- 💬 Jawapan Pantas ---------- */
  var MRKFaq = {
    vendor: function (box) {
      if (!box || !V() || !V().jawapanKedai) return;
      var c = card('jpC', 'linear-gradient(135deg,#FFFBEB,#FFF7ED)', '#FDE68A');
      V().jawapanKedai('saya').then(function (r) {
        var x = data(r); if (!x.enabled) { c.remove(); return; }
        var L = (x.senarai || []).slice(); if (!L.length) L = x.cadangan.slice(0, 3).map(function (q) { return { q: q, a: '' }; });
        var ubah = !(x.senarai || []).length;   /* tiada jawapan lagi → terus buka borang */
        var I = 'width:100%;box-sizing:border-box;border:1px solid #E2E8F0;border-radius:10px;padding:9px 10px;font:inherit;font-size:14px';
        var draw = function () {
          var ada = L.filter(function (f) { return f.q && f.a; });
          if (!ubah) {
            c.innerHTML = '<div style="font-size:13px;opacity:.8;margin:0 0 8px">Dipaparkan di halaman kedai anda.</div>'
              + ada.map(function (f) { return '<div class="jp-r" style="padding:9px 0;border-bottom:1px solid #F1F5F9"><div style="font-weight:700;font-size:14px">' + esc(f.q) + '</div><div style="font-size:13.5px;color:#475569;margin-top:2px">' + esc(f.a) + '</div></div>'; }).join('')
              + '<button type="button" class="mpc-chip" data-fedit style="margin-top:10px">✏️ Ubah jawapan</button>';
            return;
          }
          c.innerHTML = '<div style="font-size:13px;opacity:.8;margin:0 0 8px">Jawab soalan lazim sekali. Maksimum 8 soalan.</div>'
            + L.map(function (f, i) { return '<div style="background:#fff;border:1px solid #EEF0F4;border-radius:12px;padding:10px;margin-bottom:8px"><input data-fq="' + i + '" maxlength="80" value="' + esc(f.q) + '" placeholder="Soalan" style="' + I + ';font-weight:700;margin-bottom:6px"><textarea data-fa="' + i + '" maxlength="300" rows="2" placeholder="Jawapan anda" style="' + I + ';resize:vertical">' + esc(f.a) + '</textarea><div style="text-align:right"><button type="button" data-fx="' + i + '" style="border:0;background:none;color:#B91C1C;font-size:12.5px;padding:6px 0 0">Buang</button></div></div>'; }).join('')
            + '<div style="display:flex;gap:8px;margin-top:6px">' + (L.length < 8 ? '<button type="button" class="mpc-chip" data-fadd>＋ Soalan</button>' : '') + '<button type="button" class="mpc-go" data-fsave style="margin:0;flex:1">Simpan</button></div>';
        };
        var sync = function () { L.forEach(function (f, i) { var q = c.querySelector('[data-fq="' + i + '"]'), a = c.querySelector('[data-fa="' + i + '"]'); if (q) f.q = q.value; if (a) f.a = a.value; }); };
        c.onclick = function (e) {
          var b = e.target.closest('[data-fx],[data-fadd],[data-fsave],[data-fedit]'); if (!b) return; if (b.hasAttribute('data-fedit')) { ubah = true; return draw(); } sync();
          if (b.dataset.fx != null) { L.splice(+b.dataset.fx, 1); return draw(); }
          if (b.hasAttribute('data-fadd')) { var used = L.map(function (f) { return f.q; }), s = x.cadangan.filter(function (q) { return used.indexOf(q) < 0; })[0] || ''; L.push({ q: s, a: '' }); return draw(); }
          V().jawapanKedai('simpan', { senarai: L }).then(function (r2) { L = (data(r2).senarai || []).slice(); ubah = !L.length; if (!L.length) L.push({ q: '', a: '' }); draw(); toast('💬 Jawapan Pantas disimpan'); }).catch(function (e2) { toast(msg(e2)); });
        };
        draw(); if (!c.parentNode) box.appendChild(c);
      }).catch(function () {});
    },
    kedai: function (v, box) {   // pelanggan: soalan lazim di halaman kedai
      if (!v || !box || !V() || !V().jawapanKedai) return;
      V().jawapanKedai('lihat', { v: v }).then(function (r) {
        var x = data(r); if (!x.enabled || !(x.senarai || []).length || box.querySelector('.jp-k')) return;
        box.insertAdjacentHTML('beforeend', '<div class="jp-k" style="margin:10px 0;background:#fff;border:1px solid #EEF0F4;border-radius:14px;padding:10px"><b>💬 Soalan lazim</b>' + x.senarai.map(function (f) { return '<details style="border-top:1px solid #F1F5F9;padding:8px 0"><summary style="cursor:pointer;font-weight:600">' + esc(f.q) + '</summary><div style="margin-top:6px;opacity:.85">' + esc(f.a) + '</div></details>'; }).join('') + '</div>');
      }).catch(function () {});
    }
  };

  /* ---------- 🌱 Tanpa Plastik (statistik pelanggan) ---------- */
  var MRKHijau = {
    mount: function (box) {
      if (!box || !V() || !V().tanpaPlastik) return;
      V().tanpaPlastik().then(function (r) {
        var x = data(r); if (!x.enabled || d.getElementById('thC')) return;
        var c = card('thC', 'linear-gradient(135deg,#F0FDF4,#ECFDF5)', '#BBF7D0');
        c.innerHTML = '<div style="display:flex;align-items:center;gap:10px"><span style="font-size:28px">🌱</span><span style="flex:1"><b>' + (x.hijau ? 'Lencana Hijau 🏅' : 'Tanpa Plastik') + '</b><br><small style="opacity:.8">' + (x.n ? x.n + ' pesanan tanpa sudu/plastik — terima kasih menjaga bumi!' : 'Pilih "Tak perlu sudu / plastik" semasa pesan bila makan di rumah.') + (x.hijau ? '' : ' Lagi ' + x.perlu + ' untuk Lencana Hijau.') + '</small></span></div>';
        box.appendChild(c);
      }).catch(function () {});
    }
  };
  g.MRKMotor = MRKMotor; g.MRKFaq = MRKFaq; g.MRKHijau = MRKHijau;
})(window, document);
