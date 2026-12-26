/* 🛡️ Kepercayaan MYRIDERKU — jalur jaminan, kaki laman rasmi & peringatan bayaran untuk SEMUA app.
   Hanya fakta sebenar sistem (Billplz FPX, KYC Rider, ulasan pembeli sebenar, peraturan adil). Tiada angka rekaan.
   MRKPercaya.strip(el)   — jalur 4 jaminan
   MRKPercaya.footer()    — kaki laman rasmi (Tentang, Keselamatan, Privasi, saluran rasmi) — auto bila data-percaya-ft
   MRKPercaya.payNote(el) — peringatan semasa bayar */
(function () {
  'use strict';
  var d = document, en = function () { if ((d.documentElement.lang || '').slice(0, 2) === 'en') return true; try { return (localStorage.getItem('mrk_lang') || '') === 'en'; } catch (e) { return false; } };
  var WA = function () { var n = String(((window.RKB_CFG || {}).waNumber) || '601139900099').replace(/\D/g, ''); return /^60\d{8,11}$/.test(n) ? n : '601139900099'; };
  var telFmt = function () { var n = WA().replace(/^60/, '0'); return n.slice(0, 3) + '-' + n.slice(3, 7) + ' ' + n.slice(7); };
  function css() {
    if (d.getElementById('mrkPcCss')) return;
    var s = d.createElement('style'); s.id = 'mrkPcCss';
    s.textContent = '.pc-strip{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:14px 0}.pc-it{display:flex;gap:8px;align-items:flex-start;background:#fff;border:1px solid #E7EAF0;border-radius:14px;padding:10px 11px;font:600 12.5px/1.35 system-ui,Inter,sans-serif;color:#1F2A44;text-align:left}.pc-it b{display:block;font-weight:800;font-size:13px;color:#0F1B33}.pc-it i{font-style:normal;font-size:19px;line-height:1}'
      + '.pc-ft{margin:28px auto 96px;max-width:720px;padding:16px 14px;border-top:1px solid #E7EAF0;font:600 12.5px/1.6 system-ui,Inter,sans-serif;color:#667085;text-align:center}.pc-ft a{color:#B4121F;text-decoration:none;font-weight:800}.pc-ft .pc-l{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 14px;margin:6px 0}'
      + '.pc-pay{display:flex;gap:8px;align-items:flex-start;background:#F0FDF4;border:1px solid #BBF7D0;border-radius:12px;padding:10px 12px;margin:10px 0;font:600 12.5px/1.45 system-ui,Inter,sans-serif;color:#14532D}';
    d.head.appendChild(s);
  }
  function strip(el) {
    if (!el) return; css(); var E = en();
    var L = E ? [['🔒', 'Licensed payments', 'Online payment via Billplz FPX (bank-licensed gateway).'], ['🪪', 'Verified riders', 'Every rider passes identity verification before working.'], ['⭐', 'Honest reviews', 'Only real buyers can rate. Owners cannot rate their own shop.'], ['💬', 'Real support', 'Official WhatsApp ' + telFmt() + ', 7am–7pm.']]
      : [['🔒', 'Bayaran berlesen', 'Bayaran online melalui Billplz FPX (gerbang pembayaran berlesen bank).'], ['🪪', 'Rider disahkan', 'Setiap Rider lulus pengesahan identiti sebelum bertugas.'], ['⭐', 'Ulasan jujur', 'Hanya pembeli sebenar boleh menilai. Pemilik tidak boleh menilai kedai sendiri.'], ['💬', 'Bantuan sebenar', 'WhatsApp rasmi ' + telFmt() + ', 7 pagi – 7 malam.']];
    el.innerHTML = '<div class="pc-strip" data-noi18n>' + L.map(function (x) { return '<div class="pc-it"><i>' + x[0] + '</i><span><b>' + x[1] + '</b>' + x[2] + '</span></div>'; }).join('') + '</div>';
  }
  function footer(host) {
    if (d.querySelector('.pc-ft')) return; css(); var E = en(), f = d.createElement('div'); f.className = 'pc-ft'; f.setAttribute('data-noi18n', '');
    f.innerHTML = '<div><b style="color:#1F2A44">MYRIDERKU</b> · ' + (E ? 'Malaysia’s local community & delivery platform' : 'Platform komuniti & penghantaran tempatan Malaysia') + '</div>'
      + '<div class="pc-l"><a href="selamat.html">' + (E ? '🛡️ About & Safety' : '🛡️ Tentang & Keselamatan') + '</a><a href="selamat.html#terma">' + (E ? 'Terms' : 'Terma') + '</a><a href="privasi.html">' + (E ? 'Privacy' : 'Privasi') + '</a><a href="selamat.html#penipuan">' + (E ? 'Spot a scam' : 'Kenal penipuan') + '</a></div>'
      + '<div>' + (E ? 'Official channels only' : 'Saluran rasmi sahaja') + ': WhatsApp <a href="https://wa.me/' + WA() + '" target="_blank" rel="noopener">' + telFmt() + '</a> · <a href="mailto:ohmyriderku@gmail.com">ohmyriderku@gmail.com</a></div>'
      + '<div style="margin-top:4px">' + (E ? 'MYRIDERKU never asks you to pay into a personal account.' : 'MYRIDERKU tidak pernah meminta bayaran ke akaun peribadi.') + '</div>';
    (host || d.body).appendChild(f);
  }
  function payNote(el) {
    if (!el || el.querySelector('.pc-pay')) return; css(); var E = en(), n = d.createElement('div'); n.className = 'pc-pay'; n.setAttribute('data-noi18n', '');
    n.innerHTML = '<span style="font-size:17px">🛡️</span><span>' + (E ? '<b>Pay only inside the MYRIDERKU app.</b> Never transfer money to anyone who contacts you privately claiming to be MYRIDERKU, a rider or a shop.'
      : '<b>Bayar hanya di dalam app MYRIDERKU.</b> Jangan pindah wang kepada sesiapa yang menghubungi anda secara peribadi dan mengaku sebagai MYRIDERKU, rider atau kedai.') + '</span>';
    el.appendChild(n);
  }
  window.MRKPercaya = { strip: strip, footer: footer, payNote: payNote };
  var auto = function () { if (d.documentElement.hasAttribute('data-percaya-ft') || (d.body && d.body.hasAttribute('data-percaya-ft'))) footer(); var s = d.getElementById('pcStrip'); if (s) strip(s);
    /* peringatan bayaran: #pcPay (statik) & .pcPayS (dilukis semula semasa checkout) */
    var pay = function () { [].forEach.call(d.querySelectorAll('#pcPay,.pcPayS'), function (el) { if (!el.querySelector('.pc-pay')) payNote(el); }); };
    pay(); if (window.MutationObserver && /customer-shop/.test(location.pathname)) { var t = 0; new MutationObserver(function () { clearTimeout(t); t = setTimeout(pay, 120); }).observe(d.body, { childList: true, subtree: true }); } };
  /* tukar bahasa → lukis semula jalur & kaki laman */
  if (window.MutationObserver) new MutationObserver(function () { var s = d.getElementById('pcStrip'); if (s) strip(s); var f = d.querySelector('.pc-ft'); if (f) { var h = f.parentNode; f.remove(); footer(h); } [].forEach.call(d.querySelectorAll('.pc-pay'), function (n) { var h = n.parentNode; n.remove(); payNote(h); }); }).observe(d.documentElement, { attributes: true, attributeFilter: ['lang'] });
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', auto); else auto();
})();
