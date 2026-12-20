/* MYRIDERKU — butang "Pasang app" terapung (Customer, Rider, Vendor, Admin).
   Sentiasa terapung selagi app belum dipasang. ✕ hanya mengecilkan butang (tidak hilang).
   Hilang sendiri bila: dibuka sebagai app (skrin penuh), atau app sudah dipasang (appinstalled / pernah dibuka sebagai app
   dan Chrome tidak lagi menawarkan pemasangan). Tiada data dihantar ke mana-mana. */
(function () {
  'use strict';
  if (window.__mrkInstall) return; window.__mrkInstall = 1;
  var d = document, ls = window.localStorage;
  var f = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
  var dm = location.pathname.match(/\/([crva])\/[^\/]*$/);
  var APP = dm ? dm[1] : /^rider/.test(f) ? 'r' : /^vendor/.test(f) ? 'v' : /^admin/.test(f) ? 'a' : 'c';
  var M = { c: ['Customer', 'customer', 'Tempah & beli dari kedai berdekatan'], r: ['Rider', 'rider', 'Terima order terus ke telefon'], v: ['Vendor', 'vendor', 'Urus kedai & pesanan di mana-mana'], a: ['Admin', 'admin', 'Pantau operasi masa nyata'] }[APP];
  var KEY = 'mrk_inst_' + APP, MINI = 'mrk_inst_mini_' + APP;
  var dip = window.__dip || null;
  function get(k) { try { return ls.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { v == null ? ls.removeItem(k) : ls.setItem(k, v); } catch (e) { } }
  function standalone() { try { return ['standalone', 'fullscreen', 'minimal-ui'].some(function (m) { return matchMedia('(display-mode: ' + m + ')').matches; }) || navigator.standalone === true; } catch (e) { return false; } }
  if (standalone()) { set(KEY, '1'); return; }
  if (navigator.webdriver && !/[?&]mrkfab\b/.test(location.search)) return; /* ujian automatik: jangan tutup butang lain */
  var ua = navigator.userAgent, ios = /iphone|ipad|ipod/i.test(ua) && !window.MSStream, crios = /CriOS/i.test(ua), inapp = /FBAN|FBAV|Instagram|WhatsApp|Line\/|GSA\//i.test(ua);
  var MSG = ['Buka terus dari skrin utama', 'Skrin penuh, tanpa bar alamat', 'Notifikasi pesanan terus ke telefon', M[2], 'Percuma · saiz kecil · tiada Play Store'];
  var el, tm, rot, built = false;

  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); dip = window.__dip = e; set(KEY, null); show(); });
  addEventListener('appinstalled', function () { set(KEY, '1'); dip = window.__dip = null; done(); });

  function css() {
    if (d.getElementById('mrkInS')) return;
    var s = d.createElement('style'); s.id = 'mrkInS';
    s.textContent = '#mrkInH .tip{margin:10px 0 4px;background:#FDF6E3;border:1px solid #E9B949;border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.5;color:#4A0B13}' +
      '#mrkIn{position:fixed;right:12px;left:auto;bottom:calc(var(--mib,16px) + env(safe-area-inset-bottom));z-index:2450;display:flex;align-items:center;gap:10px;max-width:calc(100vw - 24px);padding:8px 8px 8px 8px;border-radius:20px;background:linear-gradient(135deg,#4A0B13,#22050A);color:#fff;box-shadow:0 10px 28px rgba(18,40,63,.38),0 0 0 1px rgba(255,255,255,.06) inset;font:600 13.5px/1.25 Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;transition:bottom .2s,transform .25s,opacity .25s;animation:mrkInUp .45s cubic-bezier(.2,.9,.3,1.2)}'
      + '#mrkIn img{width:40px;height:40px;border-radius:11px;flex:none;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.25)}'
      + '#mrkIn .tx{min-width:0;flex:1}#mrkIn .t1{font-weight:800;font-size:14px;white-space:nowrap}#mrkIn .t2{font-weight:500;font-size:12px;opacity:.82;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:opacity .3s}'
      + '#mrkIn .go{flex:none;border:0;border-radius:14px;min-height:42px;padding:0 16px;background:linear-gradient(135deg,#E8333F,#D3122A 55%,#9B0D1B);color:#fff;font:inherit;font-weight:800;font-size:14px;cursor:pointer;position:relative;box-shadow:0 4px 14px rgba(211,18,42,.45)}'
      + '#mrkIn .go:after{content:"";position:absolute;inset:-3px;border-radius:17px;border:2px solid rgba(242,132,63,.75);animation:mrkInP 2.2s ease-out infinite}'
      + '#mrkIn .x{flex:none;width:30px;height:42px;border:0;background:none;color:#fff;opacity:.6;font-size:16px;cursor:pointer}'
      + '#mrkIn.mini{padding:0;gap:0;border-radius:50%;width:58px;height:58px;justify-content:center;cursor:pointer}#mrkIn.mini .tx,#mrkIn.mini .go,#mrkIn.mini .x{display:none}#mrkIn.mini img{width:42px;height:42px}'
      + '#mrkIn.mini:after{content:"";position:absolute;inset:-4px;border-radius:50%;border:2px solid rgba(242,132,63,.8);animation:mrkInP 2.2s ease-out infinite}'
      + '#mrkIn.mini .dl{display:flex}#mrkIn .dl{display:none;position:absolute;right:-2px;top:-2px;width:22px;height:22px;border-radius:50%;background:#D3122A;align-items:center;justify-content:center;border:2px solid #fff}#mrkIn .dl svg{width:12px;height:12px}'
      + '@keyframes mrkInP{0%{transform:scale(1);opacity:.9}70%,100%{transform:scale(1.18);opacity:0}}@keyframes mrkInUp{from{transform:translateY(30px);opacity:0}to{transform:none;opacity:1}}'
      + '@media (prefers-reduced-motion:reduce){#mrkIn,#mrkIn .go:after,#mrkIn.mini:after{animation:none}}'
      + '#mrkInH{position:fixed;inset:0;z-index:9500;background:rgba(5,12,24,.55);display:flex;align-items:flex-end;justify-content:center}'
      + '#mrkInH .sh{background:#fff;color:#101828;width:100%;max-width:520px;border-radius:20px 20px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom));font:15px/1.55 Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}'
      + '#mrkInH .mh{display:flex;gap:12px;align-items:center;margin-bottom:8px}#mrkInH .mh img{width:48px;height:48px;border-radius:12px}#mrkInH b.t{font-size:17px}'
      + '#mrkInH ol{margin:10px 0 14px;padding-left:20px;color:#344054}#mrkInH li{margin:5px 0}'
      + '#mrkInH .ios{margin:12px 0 14px;display:grid;gap:8px}#mrkInH .st{display:flex;gap:10px;align-items:flex-start;background:#F7F9FC;border:1px solid #E6EBF2;border-radius:12px;padding:10px 12px}'
      + '#mrkInH .st .n{flex:none;width:22px;height:22px;border-radius:50%;background:#D3122A;color:#fff;font-weight:800;font-size:12.5px;display:flex;align-items:center;justify-content:center;margin-top:1px}'
      + '#mrkInH .st .ic{flex:none;min-width:34px;height:30px;border-radius:8px;background:#fff;border:1px solid #E6EBF2;color:#4A0B13;display:flex;align-items:center;justify-content:center;padding:0 4px}'
      + '#mrkInH .st .sx{font-size:14px;line-height:1.45;color:#344054}#mrkInH .st small{display:block;color:#667085;font-size:12.5px;margin-top:3px}'
      + '#mrkInH .arw{display:block;width:30px;height:30px;margin:10px auto -6px;animation:mrkInB 1s ease-in-out infinite;pointer-events:none}#mrkInH .arw svg{width:30px;height:30px}'
      + '@keyframes mrkInB{0%,100%{transform:none}50%{transform:translateY(6px)}}'
      + '#mrkInH .ok{width:100%;min-height:48px;border:0;border-radius:12px;background:#4A0B13;color:#fff;font:inherit;font-weight:700}';
    d.head.appendChild(s);
  }
  var DL = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v12M7 11l5 5 5-5"/></svg>';
  var SHR = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';
  var ICON = 'icon-' + M[1] + '-v4-192.png';

  /* iPhone/iPad: Safari tidak benarkan butang pasang terus — tunjuk langkah bergambar. */
  var PLUS = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  var DOTS = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';
  function step(n, ic, html) { return '<div class="st"><span class="n">' + n + '</span><span class="ic">' + ic + '</span><span class="sx">' + html + '</span></div>'; }
  function iosSteps() {
    if (inapp) return '<div class="ios">' + step(1, DOTS, 'Pautan ini dibuka dalam app lain (WhatsApp/Facebook/Instagram). Tekan <b>⋯</b> dan pilih <b>Buka dalam Safari</b>.')
      + step(2, SHR, 'Di Safari, tekan ikon <b>Kongsi</b>.') + step(3, PLUS, 'Pilih <b>Tambah ke Skrin Utama</b>, kemudian <b>Tambah</b>.') + '</div>';
    return '<div class="ios">'
      + step(1, SHR, 'Tekan ikon <b>Kongsi</b> ' + (crios ? 'di sebelah alamat, atas skrin (Chrome)' : 'di bar bawah Safari') + '.<small>Tiada ikon Kongsi? Tekan <b>⋯</b> dahulu, kemudian <b>Kongsi</b>.</small>')
      + step(2, PLUS, 'Skrol ke bawah, pilih <b>Tambah ke Skrin Utama</b>.')
      + step(3, '<b style="font-size:13px">Tambah</b>', 'Pastikan <b>Buka sebagai App Web</b> dihidupkan (jika ada), kemudian tekan <b>Tambah</b> di penjuru kanan atas.')
      + step(4, '<img src="' + ICON + '" alt="" style="width:22px;height:22px;border-radius:6px">', 'Buka <b>MYRIDERKU ' + M[0] + '</b> dari skrin utama. Notifikasi pesanan berfungsi selepas app dibuka dari skrin utama (iOS 16.4 ke atas).')
      + '</div>';
  }
  function help() {
    css();
    var h = d.createElement('div'); h.id = 'mrkInH';
    h.innerHTML = '<div class="sh" role="dialog" aria-modal="true" aria-label="Cara pasang app"><div class="mh"><img src="' + ICON + '" alt=""><div><b class="t">Pasang MYRIDERKU ' + M[0] + '</b><br><span style="color:#667085;font-size:13.5px">' + M[2] + '</span></div></div>'
      + (ios ? iosSteps() : inapp ? '<ol><li>Pautan ini dibuka dalam app lain. Tekan <b>⋮</b> dan pilih <b>Buka dalam Chrome</b>.</li><li>Di Chrome, tekan <b>⋮</b> → <b>Pasang app</b>.</li></ol>'
            : '<ol><li>Tekan menu <b>⋮</b> di penjuru atas Chrome.</li><li>Pilih <b>Pasang app</b> (atau <b>Tambah ke skrin utama</b> → <b>Pasang</b>).</li><li>Kalau tertulis <b>Buka dalam app</b>, app ini sudah dipasang: tekan untuk membukanya.</li></ol>'
            + '<div class="tip"><b>Sudah pasang tetapi ikon tiada di skrin utama?</b><br>Tetapan telefon → <b>Apl</b> → <b>Chrome</b> → <b>Kebenaran</b> → hidupkan <b>Pintasan skrin utama</b>. Kalau masih ada app MYRIDERKU lama, nyahpasang dahulu kemudian pasang semula.</div>')
      + '<button class="ok" type="button">Faham</button>' + (ios && !crios && !inapp ? '<div class="arw" aria-hidden="true">' + DL.replace('#fff', '#D3122A') + '</div>' : '') + '</div>';
    h.onclick = function (e) { if (e.target === h || e.target.classList.contains('ok')) h.remove(); };
    d.body.appendChild(h);
  }
  function install() {
    if (dip) { var p = dip; p.prompt(); (p.userChoice || Promise.resolve()).then(function (c) { if (c && c.outcome === 'accepted') { set(KEY, '1'); done(); } dip = window.__dip = null; }).catch(function () { }); return; }
    help();
  }
  function mini(on) { if (!el) return; el.classList.toggle('mini', on); set(MINI, on ? '1' : null); el.setAttribute('aria-label', on ? 'Pasang app MYRIDERKU ' + M[0] : 'Pasang app'); }
  function place() {
    if (!el) return;
    var y = innerHeight - 4, t = d.elementFromPoint(innerWidth / 2, y), off = 16;
    for (var e = t; e && e !== d.body; e = e.parentElement) { if (e === el) break; var p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky') { var r = e.getBoundingClientRect(); if (r.bottom >= innerHeight - 6 && r.height < innerHeight * .5) off = Math.round(innerHeight - r.top + 12); break; } }
    el.style.setProperty('--mib', off + 'px');
  }
  function build() {
    if (built || !d.body) return; built = true; css();
    el = d.createElement('div'); el.id = 'mrkIn'; el.setAttribute('role', 'group'); el.setAttribute('data-noicon', '');
    el.innerHTML = '<img src="' + ICON + '" alt=""><span class="dl" aria-hidden="true">' + DL + '</span><div class="tx"><div class="t1">Pasang app ' + M[0] + '</div><div class="t2">' + MSG[0] + '</div></div><button class="go" type="button">' + (ios ? 'Cara pasang' : 'Pasang') + '</button><button class="x" type="button" aria-label="Kecilkan">✕</button>';
    d.body.appendChild(el);
    el.querySelector('.go').onclick = function (e) { e.stopPropagation(); install(); };
    el.querySelector('.x').onclick = function (e) { e.stopPropagation(); mini(true); };
    el.onclick = function () { if (el.classList.contains('mini')) { mini(false); install(); } };
    if (get(MINI) === '1') mini(true);
    var i = 0, t2 = el.querySelector('.t2');
    rot = setInterval(function () { i = (i + 1) % MSG.length; t2.style.opacity = 0; setTimeout(function () { t2.textContent = MSG[i]; t2.style.opacity = ''; }, 300); }, 4000);
    place(); tm = setInterval(place, 1200); addEventListener('resize', place);
  }
  function done() { clearInterval(tm); clearInterval(rot); if (el) el.remove(); el = null; }
  function show() { if (el || standalone()) return; if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', build); else build(); }

  /* App pernah dibuka sebagai app di telefon ini: tunggu sebentar — kalau Chrome tawarkan pemasangan, app sudah dibuang → papar semula. */
  /* Tanda 'pernah dipasang' mungkin tinggal daripada app lama yang sudah dibuang (Chrome tidak memaklumkan nyahpasang).
     Jadi butang tetap dipaparkan di pelayar; kalau app memang ada, panduan menunjukkan cara membukanya. */
  window.MRKInstall = { open: install };
  if (get(KEY) === '1') { setTimeout(show, 2500); return; }
  show();
})();
