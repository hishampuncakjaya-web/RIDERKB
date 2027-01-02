/* MYRIDERKU — Sambutan mesra di skrin log masuk / daftar (Vendor & Rider). Paparan sahaja.
   Hook → Problem → Agitate → Relatable → Solution → CTA: mod Log masuk = sapaan ringkas; mod Daftar = kisah penuh, butang Daftar = CTA.
   Bertukar sendiri bila #regf dibuka/ditutup. */
(function () {
  'use strict';
  var box = document.getElementById('sambut'), reg = document.getElementById('regf'); if (!box || !reg) return;
  var s = document.createElement('style');
  s.textContent = '.smb{border-radius:22px;padding:18px 18px 16px;margin:0 0 12px;color:#fff;background:linear-gradient(135deg,#5B0A16,#C8102E 60%,#F0532B);box-shadow:0 12px 28px rgba(200,16,46,.22)}'
    + '.smb b{display:block;font-size:20px;font-weight:800;line-height:1.25}.smb p{margin:8px 0 0;font-size:14px;line-height:1.55;color:#FFE8E3}'
    + '.smb .ok{margin-top:10px;font-size:13px;font-weight:700;color:#fff}.smb [data-m]{display:none}.smb[data-on="login"] [data-m="login"],.smb[data-on="reg"] [data-m="reg"]{display:block}'
    + '.smb-n{margin-top:12px;font-size:13px;line-height:1.5;color:#475467;background:#F8FAFC;border-radius:12px;padding:10px 12px}';
  document.head.appendChild(s);
  var tukar = function () { box.dataset.on = reg.classList.contains('hide') ? 'login' : 'reg'; };
  tukar(); new MutationObserver(tukar).observe(reg, { attributes: true, attributeFilter: ['class'] });
})();
/* Skrin log masuk/daftar: sembunyikan gelembung terapung (Wrapped) supaya tidak menutup borang */
(function () {
  var L = document.getElementById('login'); if (!L) return;
  var s = document.createElement('style'); s.textContent = 'html.mrk-dilogin #mrkWr{display:none!important}'; document.head.appendChild(s);
  var t = function () { document.documentElement.classList.toggle('mrk-dilogin', !L.classList.contains('hide')); };
  t(); new MutationObserver(t).observe(L, { attributes: true, attributeFilter: ['class'] });
})();
