/* MYRIDERKU — ✅ Sahkan nombor melalui WhatsApp (pelanggan). Pelayan: functions/sahno.js, suis sahTelefon & sahTunai (lalai MATI).
   Percuma: pelanggan menghantar kod dari WhatsApp mereka; app menyemak sendiri dan menutup helaian apabila selesai.
   Jika pesanan Tunai ditolak kerana nombor belum disahkan (reason PHONE_VERIFY), helaian ini dibuka sendiri. */
(function (g) {
  'use strict';
  var d = document, V = function () { return g.MYRIDERKU_V81; }, el = null, jam = 0;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pick = function (k, a) { return g.MRKLembut && MRKLembut.pick ? MRKLembut.pick(k, a) : a[Math.floor(Math.random() * a.length)]; };
  var wa = function () { var n = String((g.RKB_CFG || {}).waNumber || '601139900099').replace(/\D/g, ''); return /^60\d{8,11}$/.test(n) ? n : '601139900099'; };
  var tmp = function (p) { p = String(p || '').replace(/\D/g, ''); return p.indexOf('60') === 0 ? '0' + p.slice(2) : p; };
  function tutup() { clearInterval(jam); jam = 0; if (el) { el.remove(); el = null; } }
  function buka(opt) {
    opt = opt || {}; tutup();
    var no = tmp(opt.phone); if (!no) try { no = tmp((JSON.parse(localStorage.getItem('rkb') || '{}') || {}).p); } catch (e) {}
    el = d.createElement('div'); el.id = 'mrkSah'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'sahT');
    el.style.cssText = 'position:fixed;inset:0;z-index:9700;background:rgba(5,12,24,.58);display:flex;align-items:flex-end;justify-content:center';
    el.innerHTML = '<div style="background:#fff;color:#101828;width:100%;max-width:480px;max-height:92vh;overflow:auto;border-radius:20px 20px 0 0;padding:20px 20px calc(20px + env(safe-area-inset-bottom));font:15px/1.5 system-ui,sans-serif;box-sizing:border-box">'
      + '<div style="display:flex;gap:12px;justify-content:space-between;align-items:flex-start"><b id="sahT" style="font-size:20px;line-height:1.3">' + esc(pick('sahT', ['Betulkah ini nombor anda? 🤍', 'Rider boleh hubungi anda, kan? 🤍', 'Jom jaga nombor anda 🤍'])) + '</b><button type="button" data-x aria-label="Tutup" style="flex:none;width:44px;height:44px;border:0;border-radius:12px;background:#F2F4F7;color:#344054;font-size:17px">✕</button></div>'
      + '<p style="margin:8px 0 14px;color:#475467;font-size:14px">' + esc(pick('sahK', [
        'Satu digit tersilap, Rider sudah sampai tetapi panggilan tidak berjawab. Makanan pun sejuk. Ramai yang pernah lalui.',
        'Kadang-kadang ada orang guna nombor kita tanpa izin. Risau juga, kan? Kita semua mahu nombor sendiri dijaga.'])) + ' Sahkan sekali sahaja melalui WhatsApp, percuma.</p>'
      + '<label for="sahP" style="display:block;font-weight:600;font-size:13px;margin-bottom:6px">Nombor WhatsApp anda</label><input id="sahP" type="tel" inputmode="tel" autocomplete="tel" maxlength="16" placeholder="Contoh: 0123456789" value="' + esc(no) + '" style="width:100%;box-sizing:border-box;min-height:48px;padding:0 14px;border:1px solid #D0D5DD;border-radius:12px;background:#fff;color:#101828;font:inherit;font-size:16px">'
      + '<div id="sahB"><button type="button" data-go style="width:100%;min-height:50px;margin-top:14px;border:0;border-radius:12px;background:#0E7A3A;color:#fff;font:inherit;font-weight:700">Sahkan melalui WhatsApp</button></div><div id="sahM" role="status" aria-live="polite" style="min-height:20px;margin-top:10px;font-size:13.5px;color:#475467"></div></div>';
    d.body.appendChild(el);
    var q = function (s) { return el.querySelector(s); }, M = function (t, buruk) { if (el) { q('#sahM').textContent = t; q('#sahM').style.color = buruk ? '#B42318' : '#475467'; } };
    function siap(phone) {
      try { var l = JSON.parse(localStorage.getItem('rkb') || '{}') || {}; l.p = tmp(phone) || l.p; localStorage.setItem('rkb', JSON.stringify(l)); } catch (e) {}
      var f = d.getElementById('phone'); if (f && phone) f.value = tmp(phone);
      tutup(); var t = '✅ Nombor anda sudah disahkan. Terima kasih 🤍' + (opt.pesan ? ' Tekan pesan sekali lagi ya.' : '');
      if (g.MRPro && MRPro.toast) MRPro.toast(t); else if (g.RKB && RKB.toast) RKB.toast(t);
      if (opt.siap) opt.siap(phone);
    }
    var sibuk = false;
    function semak() {
      if (sibuk || !el || d.hidden) return; sibuk = true;
      V().sahNombor('semak').then(function (r) { sibuk = false; var x = (r && r.data) || {}; if (!el || !jam) return;
        if (x.sah) return siap(x.phone);
        if (x.sebab) { clearInterval(jam); jam = 0; M({ nombor: 'Mesej datang dari nombor WhatsApp yang lain. Semak nombor di atas, kemudian cuba lagi 🤍', guna: 'Nombor ini sudah disahkan pada akaun lain. Log masuk ke akaun itu, atau hubungi Admin.', sekat: 'Akaun ini perlu disemak oleh Admin dahulu.' }[x.sebab] || 'Belum berjaya. Cuba sekali lagi ya.', true); asal(); } }, function () { sibuk = false; });
    }
    function asal() { if (el) q('#sahB').innerHTML = '<button type="button" data-go style="width:100%;min-height:50px;margin-top:14px;border:0;border-radius:12px;background:#0E7A3A;color:#fff;font:inherit;font-weight:700">Cuba lagi</button>'; }
    el.onclick = function (e) {
      if (e.target === el || e.target.closest('[data-x]')) return tutup();
      var b = e.target.closest('[data-go]'); if (!b) return;
      var p = q('#sahP').value.trim(); if (p.replace(/\D/g, '').length < 9) return M('Isi nombor WhatsApp anda dahulu ya, contoh 0123456789.', true);
      b.disabled = true; M('Menyediakan kod anda…');
      V().sahNombor('mula', p).then(function (r) {
        var x = (r && r.data) || {}; if (!el) return; if (x.sah) return siap(x.phone);
        var u = 'https://wa.me/' + wa() + '?text=' + encodeURIComponent('Salam MYRIDERKU, sahkan nombor saya: ' + x.kod);
        q('#sahB').innerHTML = '<a href="' + esc(u) + '" target="_blank" rel="noopener" style="display:flex;align-items:center;justify-content:center;min-height:50px;margin-top:14px;border-radius:12px;background:#0E7A3A;color:#fff;font-weight:700;text-decoration:none">💬 Buka WhatsApp & tekan Hantar</a>';
        M('Kod anda ' + x.kod + ' sah selama 15 minit. Selepas menghantar, kembali ke sini. Kami semak sendiri.');
        clearInterval(jam); var tamat = Date.now() + 15 * 60e3;
        jam = setInterval(function () { if (!el) return tutup(); if (Date.now() > tamat) { clearInterval(jam); jam = 0; M('Kod sudah tamat. Tak apa, minta kod baharu 🤍', true); return asal(); } semak(); }, 4000);
      }, function (x) { b.disabled = false; M((x && x.message) || 'Talian belum stabil. Cuba lagi ya.', true); });
    };
    setTimeout(function () { var f = el && (no ? q('[data-go]') : q('#sahP')); if (f) f.focus(); }, 60);
  }
  /* Pesanan Tunai yang perlu pengesahan: buka helaian; mesej asal pelayan kekal dipaparkan di skrin pesanan */
  function pasang() {
    var v = V(); if (!v) return;
    ['createOrder', 'createMarketplaceOrder'].forEach(function (k) {
      var f = v[k]; if (typeof f !== 'function' || f.__sah) return;
      var w = function () { var p = f.apply(v, arguments); p.catch(function (e) { if (e && e.details && e.details.reason === 'PHONE_VERIFY') buka({ pesan: true }); }); return p; };
      w.__sah = true; try { v[k] = w; } catch (e) {}
    });
  }
  g.MRKSah = { buka: buka, tutup: tutup };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', pasang); else pasang();
})(window);
