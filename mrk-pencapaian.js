/* 🏆 Lencana Pencapaian Kedai + ⭐ Vendor Nilai Rider (frontend). Data sebenar dari pelayan; tiada nombor rekaan. */
(function (g) {
  'use strict';
  var d = document, V = function () { return g.MYRIDERKU_V81; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var toast = function (t) { if (g.MRPro && MRPro.toast) return MRPro.toast(t); var e = d.createElement('div'); e.textContent = t; e.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#0F1B3D;color:#fff;padding:10px 16px;border-radius:12px;z-index:99999;font:600 14px system-ui;max-width:90vw'; d.body.appendChild(e); setTimeout(function () { e.remove(); }, 3200); };
  var err = function (e) { return (e && (e.message || (e.details && e.details.message))) || 'Ralat. Cuba lagi.'; };
  var sheet = function (title, html) {
    var w = d.createElement('div'); w.className = 'mpc-w';
    w.innerHTML = '<div class="mpc-s" role="dialog" aria-label="' + esc(title) + '"><div class="mpc-h"><b>' + esc(title) + '</b><button type="button" class="mpc-x" aria-label="Tutup">✕</button></div><div class="mpc-b">' + html + '</div></div>';
    w.addEventListener('click', function (e) { if (e.target === w || e.target.closest('.mpc-x')) w.remove(); });
    d.body.appendChild(w); return w;
  };
  if (!d.getElementById('mpcCss')) { var st = d.createElement('style'); st.id = 'mpcCss';
    st.textContent = '.mpc-w{position:fixed;inset:0;background:rgba(10,15,35,.55);z-index:9999;display:flex;align-items:flex-end;justify-content:center}.mpc-s{background:#fff;color:#0F1B3D;width:100%;max-width:520px;border-radius:20px 20px 0 0;max-height:88vh;overflow:auto;padding:16px 16px calc(16px + env(safe-area-inset-bottom));font-family:system-ui,sans-serif}.mpc-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:17px}.mpc-x{border:0;background:#F2F4F8;border-radius:50%;width:34px;height:34px;font-size:16px}'
      + '.mpc-chip{display:inline-block;margin:4px;padding:10px 12px;border-radius:14px;border:1.5px solid #E3E7EF;background:#fff;font:600 14px system-ui;color:#0F1B3D}.mpc-chip.on{border-color:#C8102E;background:#FFF1EE}.mpc-v{display:flex;gap:10px;margin:6px 0 12px}.mpc-v button{flex:1;font-size:28px;padding:12px;border-radius:16px;border:2px solid #E3E7EF;background:#fff}.mpc-v button.on{border-color:#C8102E;background:#FFF1EE}'
      + '.mpc-go{display:block;width:100%;margin-top:12px;padding:14px;border:0;border-radius:14px;background:linear-gradient(135deg,#E8333F,#9E0B1C);color:#fff;font:800 15px system-ui}.mpc-go:disabled{opacity:.5}.mpc-ta{width:100%;box-sizing:border-box;margin-top:8px;border:1.5px solid #E3E7EF;border-radius:12px;padding:10px;font:14px system-ui;min-height:60px}'
      + '.mpc-card{margin:12px 0;padding:14px;border-radius:18px;background:linear-gradient(135deg,#FFF4E5,#FFE8EC);border:1px solid #FFD8C2;color:#0F1B3D;font-family:system-ui,sans-serif}.mpc-bar{height:10px;border-radius:9px;background:#fff;overflow:hidden;margin:8px 0 4px}.mpc-bar i{display:block;height:100%;background:linear-gradient(90deg,#FFB020,#E8333F)}.mpc-bd{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.mpc-bd span{background:#fff;border-radius:999px;padding:4px 10px;font:700 12.5px system-ui}';
    d.head.appendChild(st); }

  /* ---------- 🏆 Lencana Pencapaian Kedai (Vendor) ---------- */
  var MRKLencana = {
    vendor: function (box, shopName) {
      if (!box || !V() || !V().pencapaian) return;
      V().pencapaian().then(function (r) {
        var x = r && r.data; if (!x || !x.enabled) return;
        var lo = x.terkini || 0, pct = x.next ? Math.round((x.n - lo) / (x.next - lo) * 100) : 100;
        var c = d.getElementById('mpcLen') || d.createElement('div'); c.id = 'mpcLen'; c.className = 'mpc-card';
        c.innerHTML = '<b style="font-size:16px">🏆 Pencapaian Kedai</b><div style="margin-top:4px">' + x.n + ' pesanan selesai</div>'
          + (x.next ? '<div class="mpc-bar"><i style="width:' + Math.max(3, pct) + '%"></i></div><small>Lagi ' + x.baki + ' pesanan untuk lencana ' + x.next + ' 🎯</small>' : '<small>Semua lencana dicapai 👑</small>')
          + (x.capai.length ? '<div class="mpc-bd">' + x.capai.map(function (t) { return '<span>🏅 ' + t + '</span>'; }).join('') + '</div><button type="button" class="mpc-go" data-len="1">🎉 Kongsi pencapaian ' + x.terkini + ' pesanan</button>' : '<div style="margin-top:6px;font-size:13px;opacity:.8">Lencana pertama pada 10 pesanan selesai.</div>');
        if (!c.parentNode) box.insertAdjacentElement('afterbegin', c);
        c.onclick = function (e) { if (!e.target.closest('[data-len]')) return; MRKLencana.kongsi(x.terkini, shopName); };
      }).catch(function () {});
    },
    teks: function (t, nama) { return '🎉 ' + (nama || 'Kedai kami') + ' telah mencapai ' + t + ' pesanan di MYRIDERKU! Terima kasih semua pelanggan. Jom pesan lagi 🛵'; },
    kongsi: function (t, nama) {
      if (g.MRKAppHidup) MRKAppHidup.confetti();
      var uid = g.firebase && firebase.auth && firebase.auth().currentUser && firebase.auth().currentUser.uid;
      var url = g.MRPromo && uid ? MRPromo.link(uid) : location.origin + '/';
      var title = MRKLencana.teks(t, nama);
      if (g.MRPro && MRPro.shareCard) {   // kad bergambar 1080x1350 dijana dalam telefon
        return MRPro.shareCard({ kicker: '🏆 PENCAPAIAN', title: (nama || 'Kedai kami') + ' capai ' + t + ' pesanan!', body: 'Terima kasih semua pelanggan yang menyokong. Jom pesan lagi di MYRIDERKU 🛵', stamp: '🏅 ' + t, qr: true, linkUrl: url, shareText: title });
      }
      if (g.MRPro && MRPro.share) return MRPro.share({ title: 'Pencapaian', text: title, url: url });
    }
  };

  /* ---------- ⭐ Vendor Nilai Rider ---------- */
  var sebabP = null;
  var MRKNilai = {
    open: function (orderId, done) {
      if (!V() || !V().nilaiRider) return;
      if (!sebabP) sebabP = V().nilaiRider('sebab', {}).then(function (r) { return r.data; }).catch(function (e) { sebabP = null; throw e; });
      sebabP.then(function (S) {
        if (!S || !S.enabled) return toast('Ciri ini belum diaktifkan.');
        var w = sheet('⭐ Nilai Rider', '<div style="font-size:14px;opacity:.85">Bagaimana Rider untuk pesanan ini? Penilaian hanya dilihat oleh Admin; Rider nampak ringkasan sahaja.</div>'
          + '<div class="mpc-v"><button type="button" data-v="1" aria-label="Bagus">👍</button><button type="button" data-v="-1" aria-label="Kurang baik">👎</button></div><div id="mpcSb"></div>'
          + '<textarea class="mpc-ta" id="mpcNt" maxlength="160" placeholder="Nota (pilihan)" hidden></textarea><button type="button" class="mpc-go" id="mpcGo" disabled>Hantar penilaian</button>');
        var v = 0, sb = '';
        var draw = function () {
          var L = v === 1 ? S.naik : v === -1 ? S.turun : [];
          w.querySelector('#mpcSb').innerHTML = L.map(function (x) { return '<button type="button" class="mpc-chip' + (sb === x[0] ? ' on' : '') + '" data-s="' + esc(x[0]) + '">' + esc(x[1]) + '</button>'; }).join('');
          w.querySelector('#mpcNt').hidden = !v; w.querySelector('#mpcGo').disabled = !(v && sb);
          w.querySelectorAll('[data-v]').forEach(function (b) { b.classList.toggle('on', +b.dataset.v === v); });
        };
        w.addEventListener('click', function (e) {
          var b = e.target.closest('[data-v]'); if (b) { v = +b.dataset.v; sb = ''; draw(); return; }
          var s = e.target.closest('[data-s]'); if (s) { sb = s.dataset.s; draw(); return; }
          if (e.target.closest('#mpcGo')) {
            var go = w.querySelector('#mpcGo'); go.disabled = true;
            V().nilaiRider('nilai', { orderId: orderId, v: v, sebab: sb, nota: w.querySelector('#mpcNt').value }).then(function () { w.remove(); toast('Terima kasih ✓ Penilaian dihantar.'); if (done) done(); })
              .catch(function (e2) { go.disabled = false; toast(err(e2)); });
          }
        });
      }).catch(function (e) { toast(err(e)); });
    },
    rider: function (box) {   // Rider: ringkasan pujian
      if (!box || !V() || !V().nilaiRider) return;
      V().nilaiRider('saya', {}).then(function (r) {
        var x = r && r.data; if (!x || !x.enabled || !(x.naik + x.turun)) return;
        var c = d.getElementById('mpcRv') || d.createElement('div'); c.id = 'mpcRv'; c.className = 'mpc-card';
        c.innerHTML = '<b>⭐ Penilaian dari Vendor</b><div style="margin-top:4px">👍 ' + x.naik + ' &nbsp; 👎 ' + x.turun + '</div>' + (x.puji.length ? '<div class="mpc-bd">' + x.puji.map(function (p) { return '<span>' + esc(p[0]) + ' × ' + p[1] + '</span>'; }).join('') + '</div>' : '');
        if (!c.parentNode) box.appendChild(c);
      }).catch(function () {});
    },
    admin: function (riderUid, box) {
      if (!box || !V() || !V().nilaiRider) return;
      box.innerHTML = '<small>Memuat penilaian Vendor…</small>';
      V().nilaiRider('admin', { riderUid: riderUid }).then(function (r) {
        var x = r && r.data; if (!x || !x.enabled) { box.innerHTML = '<small>Suis "Vendor Nilai Rider" belum dihidupkan.</small>'; return; }
        box.innerHTML = '<b>⭐ Penilaian Vendor</b> 👍 ' + (+x.sum.naik || 0) + ' · 👎 ' + (+x.sum.turun || 0)
          + (x.list.length ? '<div style="margin-top:6px">' + x.list.map(function (e) { return '<div style="padding:6px 0;border-top:1px solid #eee;font-size:13px">' + (e.v > 0 ? '👍' : '👎') + ' ' + esc(e.sebab) + (e.nota ? ' — <i>' + esc(e.nota) + '</i>' : '') + '<br><small style="opacity:.7">Pesanan ' + esc(e.orderId) + ' · ' + new Date(e.at).toLocaleString('ms-MY') + '</small></div>'; }).join('') + '</div>' : '<div><small>Tiada penilaian lagi.</small></div>');
      }).catch(function (e) { box.innerHTML = '<small>' + esc(err(e)) + '</small>'; });
    }
  };
  g.MRKLencana = MRKLencana; g.MRKNilai = MRKNilai;
})(window);
