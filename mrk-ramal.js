/* 📈 Ramalan Sibuk (Vendor) · 🗓️ Pelan Makan Mingguan (Pelanggan). Backend: functions/ramal.js. Data sebenar sahaja. */
(function (g, d) {
  'use strict';
  var V = function () { return g.MYRIDERKU_V81; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var toast = function (t) { if (g.MRPro && MRPro.toast) return MRPro.toast(t); alert(t); };
  var msg = function (e) { return (e && e.message ? String(e.message) : 'Ralat').replace(/^.*?:\s*/, ''); };
  var data = function (r) { return (r && r.data) || {}; };
  var card = function (id, bg, bd) { var c = d.getElementById(id) || d.createElement('div'); c.id = id; c.className = 'mpc-card'; c.style.background = bg; c.style.borderColor = bd; return c; };

  /* ---------- 📈 Ramalan Sibuk (Vendor) ---------- */
  var HR = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
  var jamS = function (h) { return h === 12 ? '12 tgh' : (h % 12 || 12) + (h < 12 ? ' pg' : h < 19 ? ' ptg' : ' mlm'); };
  var MRKRamal = {
    vendor: function (box, hari) {
      if (!box || !V() || !V().ramalanSibuk) return;
      var c = card('rsC', 'linear-gradient(135deg,#EEF6FF,#F3EEFF)', '#D6DEFA');
      V().ramalanSibuk(hari == null ? {} : { hari: hari }).then(function (r) {
        var x = data(r); if (!x.enabled) { c.remove(); return; }
        var chips = '<div style="display:flex;gap:6px;overflow:auto;margin:6px 0 8px">' + HR.map(function (n, i) { return '<button type="button" class="mpc-chip" data-rh="' + i + '" style="' + (n === x.hari ? 'background:#0F1B3D;color:#fff' : '') + '">' + n.slice(0, 3) + '</button>'; }).join('') + '</div>';
        if (!x.cukup) { c.innerHTML = '<b style="font-size:16px">📈 Ramalan Sibuk</b>' + chips + '<div style="font-size:14px">Belum cukup data untuk ' + esc(x.hari) + '. Ramalan dibuat daripada pesanan sebenar kedai anda (perlu sekurang-kurangnya ' + x.perlu + ' pesanan dan 2 minggu data hari itu; sekarang ' + x.jumlah + ').</div>'; }
        else {
          var max = Math.max.apply(null, x.jam.map(function (j) { return j.purata; }).concat([1])), naik = x.pct >= 10, turun = x.pct <= -10;
          c.innerHTML = '<b style="font-size:16px">📈 Ramalan Sibuk' + (x.esok ? ' Esok' : '') + '</b>' + chips
            + '<div style="font-size:15px;margin-bottom:6px"><b>' + esc(x.hari) + '</b>: biasanya <b>' + x.purata + ' pesanan</b> ' + (naik ? '<span style="color:#C8102E;font-weight:800">(+' + x.pct + '% lebih sibuk 🔥)</span>' : turun ? '<span style="color:#0369A1;font-weight:800">(' + x.pct + '% lebih lengang)</span>' : '(sama seperti hari biasa)') + '</div>'
            + '<div style="display:flex;align-items:flex-end;gap:3px;height:70px;margin:4px 0 2px">' + x.jam.map(function (j) { var p = x.puncak.some(function (q) { return q.jam === j.jam; }); return '<div title="' + jamS(j.jam) + ': ' + j.purata + '" style="flex:1;min-width:6px;border-radius:4px 4px 0 0;height:' + Math.max(6, Math.round(j.purata / max * 70)) + 'px;background:' + (p ? 'linear-gradient(#E8333F,#FFB020)' : '#A5B4FC') + '"></div>'; }).join('') + '</div>'
            + '<div style="display:flex;justify-content:space-between;font-size:11px;opacity:.65">' + (x.jam.length ? '<span>' + jamS(x.jam[0].jam) + '</span><span>' + jamS(x.jam[x.jam.length - 1].jam) + '</span>' : '') + '</div>'
            + '<div style="margin-top:8px;font-size:14px">⏰ Waktu puncak: <b>' + x.puncak.map(function (p) { return jamS(p.jam); }).join(' & ') + '</b></div>'
            + (x.item.length ? '<div style="font-size:14px;margin-top:4px">🍽️ Sediakan lebih: ' + x.item.map(function (i) { return '<b>' + esc(i.n) + '</b> (~' + i.purata + ')'; }).join(', ') + '</div>' : '')
            + '<small style="display:block;opacity:.65;margin-top:6px">Purata ' + x.minggu + ' minggu lepas daripada ' + x.jumlah + ' pesanan sebenar kedai anda. Anggaran sahaja.</small>';
        }
        c.onclick = function (e) { var b = e.target.closest('[data-rh]'); if (b) MRKRamal.vendor(box, +b.dataset.rh); };
        if (!c.parentNode) box.appendChild(c);
      }).catch(function () {});
    }
  };

  /* ---------- 🗓️ Pelan Makan (Pelanggan) ---------- */
  var MRKPelan = {
    open: function (go) {
      if (!V() || !V().pelanMakan) return;
      var w = d.createElement('div'); w.style.cssText = 'position:fixed;inset:0;z-index:9998;background:rgba(15,27,61,.45);display:flex;align-items:flex-end';
      w.innerHTML = '<div style="background:#fff;width:100%;max-height:88vh;overflow:auto;border-radius:20px 20px 0 0;padding:16px"><div style="display:flex;align-items:center"><b style="flex:1;font-size:18px">🗓️ Pelan Makan Mingguan</b><button type="button" data-x style="border:0;background:#F1F5F9;border-radius:50%;width:36px;height:36px;font-size:18px" aria-label="Tutup">✕</button></div><div id="pmB" style="margin-top:10px">Memuat…</div></div>';
      d.body.appendChild(w);
      var P = null, pick = null;
      var draw = function () {
        var B = w.querySelector('#pmB'), today = new Date(Date.now() + 8 * 3600e3).getUTCDay(), order = [1, 2, 3, 4, 5, 6, 0];
        B.innerHTML = '<label style="display:flex;gap:8px;align-items:center;background:#F8FAFC;border-radius:12px;padding:10px;margin-bottom:10px"><input type="checkbox" id="pmIn"' + (P.ingat ? ' checked' : '') + '> <span>🔔 Ingatkan saya pada waktu makan (7:30 pagi · 11:30 · 5:30 petang). Anda tekan sendiri untuk pesan.</span></label>'
          + order.map(function (h) {
            var row = P.pelan[h] || {};
            return '<div style="border:1px solid #EEF0F4;border-radius:14px;padding:10px;margin-bottom:8px' + (h === today ? ';border-color:#E8333F' : '') + '"><b>' + P.hari[h] + (h === today ? ' · hari ini' : '') + '</b>' + P.slot.map(function (s) {
              var x = row[s.k];
              return '<div style="display:flex;align-items:center;gap:8px;margin-top:6px"><small style="width:110px;opacity:.75">' + s.n + '</small>' + (x && !x.hilang ? '<button type="button" data-go="' + esc(x.v) + '|' + esc(x.item) + '" style="flex:1;text-align:left;border:0;background:#FFF5F2;border-radius:10px;padding:8px">' + esc(x.n) + ' <small style="opacity:.7">· ' + esc(x.kedai) + (x.ada ? '' : ' · habis') + '</small></button><button type="button" data-del="' + h + '|' + s.k + '" aria-label="Buang" style="border:0;background:none;font-size:16px">✕</button>' : '<button type="button" data-add="' + h + '|' + s.k + '" style="flex:1;text-align:left;border:1px dashed #CBD5E1;background:#fff;border-radius:10px;padding:8px;opacity:.8">＋ Pilih menu</button>') + '</div>';
            }).join('') + '</div>';
          }).join('');
      };
      var load = function () { V().pelanMakan('lihat').then(function (r) { P = data(r); if (!P.enabled) { w.querySelector('#pmB').textContent = 'Ciri ini belum dibuka.'; return; } draw(); }).catch(function (e) { w.querySelector('#pmB').textContent = msg(e); }); };
      var chooser = function (h, s) {
        if (!g.MRKFav) return toast('Simpan menu dengan 🤍 dahulu.');
        MRKFav.ids(true).then(function () {
          var L = MRKFav._list || []; if (!L.length) return toast('Tekan 🤍 pada menu di halaman kedai dahulu, kemudian pilih di sini.');
          pick = { h: h, s: s }; var B = w.querySelector('#pmB');
          B.innerHTML = '<p style="margin:0 0 8px">Pilih daripada ❤️ Menu Kegemaran:</p>' + L.map(function (x) { return '<button type="button" data-pk="' + esc(x.v) + '|' + esc(x.item) + '" style="display:flex;gap:10px;align-items:center;width:100%;text-align:left;border:1px solid #EEF0F4;background:#fff;border-radius:12px;padding:8px;margin-bottom:6px">' + (x.img ? '<img src="' + esc(x.img) + '" alt="" style="width:44px;height:44px;object-fit:cover;border-radius:8px">' : '<span style="font-size:24px">🍽️</span>') + '<span><b>' + esc(x.n) + '</b><br><small style="opacity:.7">' + esc(x.kedai) + '</small></span></button>'; }).join('') + '<button type="button" data-back style="border:0;background:#F1F5F9;border-radius:10px;padding:10px;width:100%">‹ Kembali</button>';
        }).catch(function (e) { toast(msg(e)); });
      };
      w.addEventListener('change', function (e) { if (e.target.id === 'pmIn') V().pelanMakan('ingat', { on: e.target.checked }).then(function () { toast(e.target.checked ? '🔔 Peringatan dihidupkan' : 'Peringatan dimatikan'); }).catch(function (e2) { toast(msg(e2)); }); });
      w.addEventListener('click', function (e) {
        var t = e.target; if (t === w || t.closest('[data-x]')) return w.remove();
        var b;
        if ((b = t.closest('[data-go]'))) { var p = b.dataset.go.split('|'); w.remove(); return go(p[0], p[1]); }
        if ((b = t.closest('[data-add]'))) { var a = b.dataset.add.split('|'); return chooser(+a[0], a[1]); }
        if (t.closest('[data-back]')) return draw();
        if ((b = t.closest('[data-del]'))) { var q = b.dataset.del.split('|'); return V().pelanMakan('buang', { hari: +q[0], slot: q[1] }).then(load).catch(function (e2) { toast(msg(e2)); }); }
        if ((b = t.closest('[data-pk]')) && pick) { var k = b.dataset.pk.split('|'); return V().pelanMakan('set', { hari: pick.h, slot: pick.s, v: k[0], item: k[1] }).then(function () { toast('🗓️ Ditambah ke pelan'); load(); }).catch(function (e2) { toast(msg(e2)); }); }
      });
      load();
    }
  };
  g.MRKRamal = MRKRamal; g.MRKPelan = MRKPelan;
})(window, document);
