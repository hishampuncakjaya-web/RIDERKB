/* MYRIDERKU — 📍 Pin Lokasi Salah (helaian Rider). Semua semakan & rekod dibuat oleh pelayan (callable pinSalah).
   Aliran: hubungi pelanggan → pergi ke lokasi sebenar → sahkan → bukti seperti biasa. Atau minta bantuan Admin. */
(function () {
  var V = function () { return window.MYRIDERKU_V81; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pick = function (a) { return window.MRKLembut ? MRKLembut.pick('pinsalah', a) : a[0]; };
  var HOOK = [
    ['Pin di sini, pelanggan di sana?', 'Kalau dibiarkan, masa dan minyak anda habis berpusing. Ramai Rider pernah lalui, bukan salah anda 🤍'],
    ['Dah sampai, tapi bukan rumahnya?', 'Barang di tangan, pelanggan pula menunggu. Kita semua pernah sesat begini, dan anda tidak perlu selesaikannya seorang diri 🤍'],
    ['Lokasi tak sama dengan alamat?', 'Penat mencari sendiri, lagi lama lagi risau. Perkara biasa di jalan, jom kita selesaikan sama-sama 🤍']
  ];
  var css = function () {
    if (document.getElementById('psCss')) return; var s = document.createElement('style'); s.id = 'psCss';
    s.textContent = '.ps-ov{position:fixed;inset:0;background:rgba(10,15,30,.6);z-index:99990;display:flex;align-items:flex-end;justify-content:center}.ps-sh{background:#fff;color:#14213d;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:20px 20px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom));font:500 15px/1.5 system-ui}'
      + '.ps-sh h3{margin:0 0 4px;font:800 19px/1.3 system-ui;color:#14213d}.ps-sh p{margin:0 0 14px;color:#4b5768}.ps-sh h4{margin:16px 0 8px;font:800 15px system-ui;color:#14213d}'
      + '.ps-2{display:flex;gap:8px}.ps-b{flex:1;display:flex;align-items:center;justify-content:center;min-height:48px;box-sizing:border-box;padding:10px 12px;border-radius:12px;border:1px solid #c9d0da;background:#fff;color:#14213d;font:800 15px system-ui;text-decoration:none;cursor:pointer;width:100%}'
      + '.ps-b.go{background:#C8102E;border-color:#C8102E;color:#fff}.ps-b[disabled]{opacity:.55}.ps-sh label{display:flex;align-items:center;gap:10px;min-height:44px;font-weight:600;color:#14213d}.ps-sh input[type=radio],.ps-sh input[type=checkbox]{width:20px;height:20px;flex:none;accent-color:#C8102E}'
      + '.ps-sh textarea{width:100%;box-sizing:border-box;min-height:56px;padding:10px;border:1px solid #c9d0da;border-radius:12px;background:#fff;color:#14213d;font:500 16px system-ui}.ps-e{color:#b42318;font-weight:700;min-height:22px;margin:8px 0}.ps-sh .ps-n{font-size:13.5px;color:#4b5768;margin:8px 0 0}';
    document.head.appendChild(s);
  };
  var radio = function (n, L) { return L.map(function (x) { return '<label><input type="radio" name="' + n + '" value="' + x[0] + '">' + esc(x[1]) + '</label>'; }).join(''); };
  function buka(c) {
    if (!V() || !V().pinSalah || document.querySelector('.ps-ov')) return; css();
    var tel = String(c.phone || '').replace(/\D/g, '').replace(/^0/, '60'), ref = (c.o && c.o.ref) || '', A = !!(c.o && c.o.status === 'diterima'), h = pick(HOOK), mod = A ? 'bantuan' : 'sampai';   /* A = masih mencari lokasi AMBIL */
    var wa = 'Hai BOSS 🤍 Saya Rider MYRIDERKU untuk pesanan #' + ref + '. Saya sudah di pin' + (A ? ' tempat ambil' : '') + ', tetapi lokasinya nampak tidak tepat. Boleh kongsi lokasi semasa di WhatsApp? Terima kasih.';
    var ov = document.createElement('div'); ov.className = 'ps-ov';
    var tutup = function () { ov.remove(); };
    var lukis = function () {
      var S = mod === 'sampai';
      ov.innerHTML = '<div class="ps-sh" role="dialog" aria-modal="true" aria-label="Pin lokasi salah"><h3>' + esc(S ? h[0] : A ? h[0].replace('pelanggan di sana', 'tempat ambil di sana').replace('rumahnya', 'tempatnya') : 'Kami bantu anda 🤍') + '</h3><p>' + esc(S ? h[1] : A ? 'Bukan salah anda 🤍 Ramai Rider pernah lalui. Hubungi pelanggan dahulu untuk lokasi sebenar. Jika masih tidak jumpa, beritahu Admin dan tunggu di tempat selamat.' : 'Admin akan nampak pesanan ini dan menghubungi anda. Simpan barang dengan selamat, jangan tinggalkannya dahulu ya.') + '</p>'
        + (S ? '<h4>1. Hubungi pelanggan</h4>' + (tel ? '<div class="ps-2"><a class="ps-b" href="tel:+' + tel + '">📞 Telefon</a><a class="ps-b" target="_blank" rel="noopener" href="https://wa.me/' + tel + '?text=' + encodeURIComponent(wa) + '">💬 Minta lokasi</a></div>' : '<div class="ps-n">Nombor pelanggan belum tersedia. Guna Chat atau minta bantuan Admin.</div>')
          + '<div class="ps-n">Lokasi sebenar jauh? Minta bantuan Admin sebelum bergerak.</div><h4>2. Bila sudah bersama pelanggan, pilih sebab</h4>'
          + radio('psS', [['pin_tersilap', 'Pelanggan tersalah letak pin'], ['tukar_tempat', 'Pelanggan minta tempat lain'], ['pin_umum', 'Pin di tempat umum, bukan rumah'], ['lain', 'Lain-lain']])
          + '<label style="margin-top:6px"><input type="checkbox" id="psH">Saya sudah hubungi dan kini bersama pelanggan</label>'
          : (A && tel ? '<div class="ps-2"><a class="ps-b" href="tel:+' + tel + '">📞 Telefon</a><a class="ps-b" target="_blank" rel="noopener" href="https://wa.me/' + tel + '?text=' + encodeURIComponent(wa) + '">💬 Minta lokasi</a></div>' : '') + '<h4>Apa yang berlaku?</h4>' + radio('psS', [['tidak_jawab', 'Pelanggan tidak menjawab'], ['terlalu_jauh', 'Lokasi sebenar terlalu jauh'], ['alamat_tiada', 'Alamat tidak dijumpai'], ['lain', 'Lain-lain']]))
        + '<textarea id="psN" maxlength="200" aria-label="Catatan" placeholder="Catatan (pilihan)"></textarea><div class="ps-e" role="alert"></div>'
        + '<button type="button" class="ps-b go" id="psG">' + (S ? '📍 Saya bersama pelanggan' : '🆘 Hantar kepada Admin') + '</button>'
        + '<div class="ps-2" style="margin-top:8px">' + (A ? '' : '<button type="button" class="ps-b" id="psT">' + (S ? '🆘 Bantuan Admin' : '‹ Kembali') + '</button>') + '<button type="button" class="ps-b" id="psX">Tutup</button></div>'
        + (S ? '<div class="ps-n">Lokasi, jarak dan sebab direkod. Pelanggan dan Admin dimaklumkan. Upah anda kekal sama.</div>' : '') + '</div>';
      var q = function (s) { return ov.querySelector(s); }, E = function (t) { q('.ps-e').textContent = t; };
      q('#psX').onclick = tutup; if (q('#psT')) q('#psT').onclick = function () { mod = S ? 'bantuan' : 'sampai'; lukis(); };
      q('#psG').onclick = function () {
        var b = this, r = q('input[name=psS]:checked'), p = c.pos && c.pos(), t = b.textContent;
        if (!r) return E('Pilih satu sebab dahulu ya.');
        if (S && !q('#psH').checked) return E('Tandakan bahawa anda sudah bersama pelanggan.');
        if (S && !p) return E('GPS belum dikesan. Hidupkan lokasi telefon, kemudian cuba lagi.');
        b.disabled = true; b.textContent = 'Sekejap ya…'; E('');
        V().pinSalah(mod, { orderId: c.k, sebab: r.value, nota: q('#psN').value, hubungi: S, lat: p ? +p[0] : null, lng: p ? +p[1] : null }).then(function () {
          tutup(); if (window.toast) toast(S ? 'Lokasi sebenar direkod 📍 Ambil gambar bukti atau minta kod pelanggan.' : A ? 'Admin sudah dimaklumkan. Tunggu di tempat selamat ya 🤍' : 'Admin sudah dimaklumkan. Simpan barang dengan selamat ya 🤍');
          if (c.siap) c.siap(S ? { at: Date.now(), lat: +p[0], lng: +p[1] } : null);
        }, function (e) { b.disabled = false; b.textContent = t; E((e && e.message) || 'Belum berjaya. Cuba lagi ya 🤍'); });
      };
    };
    ov.onclick = function (e) { if (e.target === ov) tutup(); };
    lukis(); document.body.appendChild(ov);
  }
  window.MRKPinSalah = { buka: buka };
})();
