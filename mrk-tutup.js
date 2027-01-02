/* MYRIDERKU — 🧹 Pesanan tergantung (Admin → Order). Senarai & tindakan daripada server: penjaga {op:'gantung'|'tutup'}.
   Kad hanya muncul bila ada pesanan tanpa kemas kini ≥3 jam. Pesanan ditutup, bukan dipadam. */
(function () {
  var box, sibuk = false, E = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var ST = { baru: 'Baru', diterima: 'Diterima Rider', diambil: 'Barang sudah diambil', jadual: 'Dijadualkan', semakan_admin: 'Semakan Admin' };
  var V = function () { return window.MYRIDERKU_V81; }, W = 'min-height:46px;border-radius:12px;font-family:inherit;font-weight:700;font-size:15px;line-height:1.3;padding:10px 14px;';
  /* 📇 Butiran & hubungi: data yang sudah dimuatkan admin.html; pesanan dibaca sekali (senarai admin.html hanya 300 terkini) */
  var simpan = {};
  function butir(L) {
    if (typeof susul !== 'function') return;
    L.forEach(function (o) {
      var isi = function (v) { var d = box.querySelector('[data-bt="' + o.id + '"]'); if (d && v) d.innerHTML = susul(Object.assign({ k: o.id }, v), o.id); };
      if (simpan[o.id]) isi(simpan[o.id]); else RKB.db.ref('orders/' + o.id).once('value').then(function (s) { simpan[o.id] = s.val(); isi(s.val()); }, function () {});
    });
  }
  function lukis(L) {
    if (!L.length) { box.innerHTML = ''; return; }
    box.innerHTML = '<div class="card" style="margin:0 0 14px;border:1.5px solid #F0C36D"><b style="font-size:17px">🧹 Ada ' + L.length + ' pesanan tergantung</b>'
      + '<p style="margin:6px 0 10px;line-height:1.5">Pesanan ini tiada kemas kini lebih 3 jam. Jika barang <b>sudah dihantar</b>, minta Rider tekan Selesai. Jika <b>tidak jadi</b>, tutup di sini.</p>'
      + L.map(function (o) {
        return '<div style="border-top:1px solid #EEE4DF;padding:12px 0"><b>#' + E(o.ref) + '</b> · RM' + (+o.rm || 0).toFixed(2) + ' · ' + (o.pay === 'online' ? 'Online' : 'Tunai')
          + '<div style="margin:4px 0 8px;line-height:1.5">' + E(ST[o.status] || o.status) + ' · ' + new Date(o.at).toLocaleString('ms-MY', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
          + (o.rider ? '<br>Rider: ' + E(o.rider.toUpperCase()) : '') + (o.kunci > 0 ? '<br>🔒 RM' + (+o.kunci).toFixed(2) + ' wallet Rider dikunci. Ia dilepaskan bila ditutup.' : '') + '</div>'
          + '<details class="ssD"' + (L.length < 3 ? ' open' : '') + '><summary>📇 Butiran &amp; hubungi</summary><div data-bt="' + E(o.id) + '"></div></details>'
          + (o.halang ? '<div style="background:#FFF6E0;color:#6B4700;border-radius:10px;padding:10px;line-height:1.5">' + E(o.halang) + '</div>'
            : '<button type="button" data-tg="' + E(o.id) + '" style="' + W + 'width:100%;border:0;background:#9B0D1B;color:#fff">Tutup pesanan</button>') + '</div>';
      }).join('') + '</div>';
    butir(L); setTimeout(function () { butir(L); }, 5000);   // kenalan & kedai mungkin tiba lewat sedikit
  }
  function muat() { if (!box || !V() || !V().penjaga) return; V().penjaga('gantung', {}).then(function (r) { lukis((r.data && r.data.list) || []); }, function () {}); }   // backend lama: tiada kad
  function sahkan(b) {
    var p = b.parentNode, id = b.dataset.tg, kotak = document.createElement('div');
    kotak.innerHTML = '<label style="display:block;font-weight:700;margin-bottom:6px">Kenapa ditutup?<select style="' + W + 'width:100%;margin-top:6px;border:1px solid #D8CBC5;background:#fff;color:#1B1B1B"><option>Penghantaran tidak jadi</option><option>Pesanan ujian</option><option>Tidak dapat hubungi pelanggan</option><option>Rider tidak dapat meneruskan</option></select></label>'
      + '<div style="display:flex;gap:8px;margin-top:8px"><button type="button" data-x style="' + W + 'flex:1;border:1px solid #D8CBC5;background:#fff;color:#1B1B1B">Kembali</button><button type="button" data-y style="' + W + 'flex:1;border:0;background:#9B0D1B;color:#fff">Ya, tutup</button></div><div data-m role="status" style="margin-top:8px;line-height:1.5"></div>';
    b.hidden = true; p.appendChild(kotak);
    kotak.querySelector('[data-x]').onclick = function () { if (sibuk) return; kotak.remove(); b.hidden = false; };
    kotak.querySelector('[data-y]').onclick = function () {
      if (sibuk) return; sibuk = true; var y = this, m = kotak.querySelector('[data-m]'); y.disabled = true; y.textContent = 'Menutup…';
      V().penjaga('tutup', { id: id, sebab: kotak.querySelector('select').value }).then(function (r) {
        sibuk = false; var d = r.data || {}; p.innerHTML = '<b style="color:#0B6B3A">✅ #' + E(d.ref) + ' sudah ditutup.</b>' + (d.lepas > 0 ? ' RM' + (+d.lepas).toFixed(2) + ' wallet Rider dilepaskan.' : ''); setTimeout(muat, 4000);
      }, function (e) { sibuk = false; y.disabled = false; y.textContent = 'Ya, tutup'; m.textContent = (e && e.message) || 'Belum berjaya. Cuba lagi sebentar.'; });
    };
  }
  function mula() {
    box = document.getElementById('tgBox'); if (!box) return;
    box.addEventListener('click', function (e) { var b = e.target.closest('[data-tg]'); if (b) sahkan(b); });
    var n = 0, t = setInterval(function () { var a = document.getElementById('app'); if (a && !a.classList.contains('hide')) { clearInterval(t); muat(); } else if (++n > 240) clearInterval(t); }, 500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mula); else mula();
})();
