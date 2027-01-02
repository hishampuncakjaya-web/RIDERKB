/* MYRIDERKU — 🧭 Tempah mudah (customer.html, langkah Lokasi): satu soalan pada satu masa.
   Paparan sahaja. Medan #pick/#drop, cadangan alamat, pin, jarak & harga ialah fungsi SEDIA ADA; di sini ia cuma disusun semula. */
(function (g, d) {
  'use strict';
  var $ = function (s) { return d.querySelector(s); }, card = $('#rCard'); if (!card || typeof setPoint !== 'function' || typeof fs !== 'function') return;
  var kini = null, peta = null, arah = 'A', AY = { pick: { t: 'Rider perlu ambil di mana?', s: 'Taip nama kedai, jalan atau taman', p: 'tempat AMBIL' }, drop: { t: 'Nak dihantar ke mana?', s: 'Taip nama taman, jalan atau bangunan', p: 'tempat HANTAR' } };
  if (/[?&]pos=1(&|$)/.test(location.search)) { arah = 'B'; AY.drop = { t: 'Kaunter pos yang mana?', s: 'Taip nama pejabat pos atau kaunter kurier', p: 'KAUNTER POS' }; }   // 📦 Ke negeri lain: dari tempat saya → kaunter
  var st = d.createElement('style'); st.textContent = '#greet,#mapWrap:not(.fs) #fsBtn,#nbCats [data-f],#rCard~.pins,#gPick,#gDrop>.tm-x,#rCard .rc-sw+.mrkI{display:none!important}#gps.tm-ok{display:none}#routeH{scroll-margin-top:110px}body.tm-2 .wrap>:has(~#steps):not(header):not(nav):not(#preFillNote),body.fokus .wrap>:has(~#steps):not(header):not(nav):not(#preFillNote),body.tm-2 section .mrkI,section:has(#tmA) .mrkI{display:none!important}body:not(.tm-profil) #customerProfileActions,body:not(.tm-profil) #waVerifyBox{display:none!important}#tmS .fold,#tmS .fold>summary{background:#F9FAFB!important;color:#101828!important}html body:not(#_x) #tmS:not(#_y) .fold:not(#_z) :not(button):not(svg):not(svg *){background:transparent!important;color:#344054!important;border-color:#EAECF0!important;text-shadow:none!important}html body:not(#_x) #tmS:not(#_y) .fold:not(#_z)>summary{color:#101828!important;-webkit-text-fill-color:#101828!important}html body:not(#_x) #tmS:not(#_y) .fold:not(#_z)>summary *{color:#101828!important;-webkit-text-fill-color:currentColor!important}#tmS .fold{border:1px solid #EAECF0!important;border-radius:16px;box-shadow:none!important}body.tm-l #mrkWr,body.tm-l #qjBtn{display:none!important}'
    + '#tmA{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 12px}#tmA button{display:flex;flex-direction:column;align-items:flex-start;gap:4px;min-height:104px;padding:13px;border:2px solid #E4E7EC;border-radius:18px;background:#fff;color:#101828;text-align:left;font:inherit;cursor:pointer}#tmA button[aria-pressed=true]{border-color:#C8102E;background:#FFF5F6}#tmA i{font-style:normal;font-size:24px;line-height:1.1}#tmA b{font-size:15.5px;line-height:1.25;color:#101828}#tmA small{font-size:12.5px;line-height:1.35;color:#475467}'
    + '#tmG{margin:0 0 10px;padding:11px 14px;border-radius:14px;background:#FFFAEB;color:#7A2E0E;font-weight:700;font-size:14.5px;line-height:1.4}#tmG.ok{background:#ECFDF3;color:#054F31}'
    + '.rc-row.tm-perlu{outline:2.5px solid #C8102E;outline-offset:-2px;background:#FFF5F6!important}.rc-row.tm-perlu b{color:#A50D25!important}'
    + '#tmH{margin:0 0 12px;border:1px solid #EAECF0;border-radius:16px;background:#fff;color:#344054}#tmH summary{list-style:none;cursor:pointer;padding:13px 14px;font-weight:700;color:#101828;min-height:46px;box-sizing:border-box}#tmH summary::-webkit-details-marker{display:none}#tmH div{padding:0 14px 14px;font-size:14px;line-height:1.5}#tmH ol{margin:8px 0 12px;padding-left:20px}#tmH li{margin:4px 0}'
    + '.tm-b{display:block;width:100%;min-height:52px;border:0;border-radius:16px;background:#C8102E!important;color:#fff!important;font:800 16px Inter,system-ui,sans-serif;cursor:pointer}'
    + '#tmV{position:absolute;inset:0;z-index:1050;border:0;background:transparent!important;cursor:pointer;border-radius:18px}#mapWrap.fs #tmV{display:none}#mapWrap:not(.fs) .leaflet-control-zoom{display:none}'
    + '#tmS{position:fixed;inset:0;z-index:4500;background:#fff;color:#101828;display:none;flex-direction:column;font-family:Inter,system-ui,sans-serif}#tmS.on{display:flex;animation:tmN .22s ease-out}@keyframes tmN{from{transform:translateY(28px);opacity:.4}to{transform:none;opacity:1}}@media(prefers-reduced-motion:reduce){#tmS.on{animation:none}}'
    + '#tmS .h{display:flex;align-items:center;gap:8px;padding:calc(10px + env(safe-area-inset-top)) 14px 6px}#tmS .h button{width:46px;height:46px;border:0;border-radius:50%!important;background:#F2F4F7;color:#101828;font-size:22px;cursor:pointer;flex:none}#tmS .h b{font-size:20px;line-height:1.25;color:#101828}#tmS .k{flex:1;overflow:auto;padding:6px 16px calc(20px + env(safe-area-inset-bottom));-webkit-overflow-scrolling:touch}'
    + '#tmS .acw{position:static}#tmS .acw input{width:100%;box-sizing:border-box;min-height:54px;font-size:16px}#tmS .acl{position:static!important;box-shadow:none!important;border:0!important;max-height:none!important;margin-top:112px!important;background:#fff!important}#tmS .r{position:absolute;left:16px;right:16px;display:grid;gap:0}#tmS .r button{display:flex;align-items:center;gap:12px;min-height:52px;border:0;border-bottom:1px solid #EAECF0;border-radius:0!important;background:#fff;color:#101828;font:700 15px Inter,system-ui,sans-serif;text-align:left;cursor:pointer;padding:4px}#tmS .r i{font-style:normal;font-size:20px;width:28px;text-align:center}'
    + '#tmS .tmE{color:#B42318;font-weight:600;font-size:14px;margin:8px 0 0}#tmS .tmE:empty{display:none}#tmS .w[hidden]{display:none}#tmS .fold{margin-top:14px}'
    + '#mapWrap.tm-p #bL2,#mapWrap.tm-p .fsHint{display:none!important}#mapWrap.fs .fsbar .pins{display:flex!important;gap:8px}#mapWrap.fs #bP2,#mapWrap.fs #bD2{flex:1;min-height:50px;border-radius:14px!important;font-weight:800;font-size:14.5px;background:#fff!important;border:2px solid #067647!important;color:#054F31!important}#mapWrap.fs #bD2{border-color:#B42318!important;color:#912018!important}#mapWrap.fs #bP2[aria-pressed=true]{background:#067647!important;color:#fff!important}#mapWrap.fs #bD2[aria-pressed=true]{background:#B42318!important;color:#fff!important}#tmQ{font-size:15.5px;font-weight:800;line-height:1.35;color:#101828;text-align:center;padding:2px 0 8px}#mapWrap:not(.tm-p) #tmQ{display:none}#tmOk{background:#101828!important}body:has(#mapWrap.fs) .mrp-toast{pointer-events:none!important;width:max-content;max-width:88vw!important;bottom:auto!important;top:calc(84px + env(safe-area-inset-top))!important}body:has(#mapWrap.fs) .mrp-fab{display:none!important}#tmF,#tmU{position:absolute;z-index:1200;min-height:48px;padding:0 18px;border:0;border-radius:999px;background:#fff;color:#101828;font:800 15px/1 inherit;font-family:inherit;box-shadow:0 4px 16px rgba(16,24,40,.28)}#tmF{right:14px}#tmU{left:14px}#tmF[hidden],#tmU[hidden]{display:none!important}#mapWrap:not(.tm-p) #tmOk{display:none}#mapWrap.fs .fsHint{font-size:16px;font-weight:800;color:#101828!important;text-align:center;padding:4px 0 8px}#tmOk:disabled{background:#475467!important;opacity:1}'; d.head.appendChild(st); if (location.hash === '#profil') d.body.classList.add('tm-profil');

  /* ---------- Susun semula ---------- */
  var pw = $('#pick').closest('.acw') || $('#pick'), dw = $('#drop').closest('.acw') || $('#drop'), gd = $('#gDrop');
  Array.prototype.slice.call(gd.children).some(function (e) { if (e === dw) return false; if (e.contains($('#recv')) || (e.nextElementSibling && e.nextElementSibling.contains($('#recv')))) return true; if (e.tagName === 'LABEL' || e.classList.contains('mut')) { e.classList.add('tm-x'); return false; } return true; });
  var sh = d.createElement('div'); sh.id = 'tmS'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.setAttribute('aria-labelledby', 'tmT'); sh.hidden = true;
  sh.innerHTML = '<div class="h"><button type="button" data-t="x" aria-label="Kembali">‹</button><b id="tmT"></b></div><div class="k"><div class="w" data-w="pick"></div><div class="w" data-w="drop"></div><div class="tmE" role="alert"></div></div>';
  d.body.appendChild(sh); var K = sh.querySelector('.k');
  [['pick', pw], ['drop', dw]].forEach(function (x) { sh.querySelector('[data-w=' + x[0] + ']').appendChild(x[1]); });
  var R = d.createElement('div'); R.className = 'r'; R.innerHTML = '<button type="button" data-t="gps"><i>🎯</i>Guna lokasi saya sekarang</button><button type="button" data-t="peta"><i>🗺️</i>Tunjuk di peta</button>';
  var fold = d.querySelector('#chips') && d.querySelector('#chips').closest('details'); if (fold) K.appendChild(fold);
  st.textContent += '#tmS .r{position:static;margin-top:8px}#tmS .acl{margin-top:6px!important}';

  var q = d.createElement('div'); q.id = 'tmA'; q.innerHTML = '<button type="button" data-ar="A"><i>🛍️</i><b>Hantar kepada saya</b><small>Rider ambil di kedai, bawa ke tempat saya</small></button><button type="button" data-ar="B"><i>📦</i><b>Hantar dari tempat saya</b><small>Rider ambil barang saya, bawa ke orang lain</small></button>';
  var gd2 = d.createElement('div'); gd2.id = 'tmG'; gd2.setAttribute('role', 'status');
  card.parentNode.insertBefore(q, card); card.parentNode.insertBefore(gd2, card);
  var pernah = false; try { pernah = !!localStorage.getItem('rkb-prev'); } catch (e) {}
  if (!pernah) {
    var h = d.createElement('details'); h.id = 'tmH';
    h.innerHTML = '<summary>🤍 Kali pertama? Tengok caranya</summary><div>Borang yang panjang selalu buat kita ragu: takut tersalah tekan, akhirnya barang yang diperlukan tak sampai. Ramai rasa begitu, bukan salah BOSS. Di sini kita buat satu-satu:<ol><li>Pilih: hantar <b>kepada</b> saya, atau <b>dari</b> tempat saya.</li><li>Pilih satu lagi tempat. Taip nama kedai atau tunjuk di peta.</li><li>Tekan <b>Seterusnya</b> dan beritahu Rider apa yang perlu dibuat.</li></ol>Anggaran upah dipaparkan dahulu sebelum BOSS sahkan.<button type="button" class="tm-b" style="margin-top:12px" data-mula>Jom mula</button></div>';
    card.parentNode.insertBefore(h, q); h.querySelector('[data-mula]').onclick = function () { h.open = false; buka(kurang() || 'pick'); };
  }
  var H = $('#routeH'); if (H) H.textContent = '📍 Apa yang BOSS perlukan?';
  var V = d.createElement('button'); V.id = 'tmV'; V.type = 'button'; V.setAttribute('aria-label', 'Buka peta'); $('#mapWrap').appendChild(V); V.onclick = function () { var k = kurang(); if (k) buka(k); else fs(true); };
  $('#bP2').textContent = 'Gerak pin Ambil'; $('#bD2').textContent = 'Gerak pin Hantar';
  /* ⌖ Fokus semula: kedua-dua pin muat dalam ruang kosong antara butang atas dan panel bawah. Muncul hanya bila peta sudah lari daripada pin. */
  var FK = d.createElement('button'); FK.type = 'button'; FK.id = 'tmF'; FK.hidden = true; FK.textContent = '⌖ Fokus semula'; $('#mapWrap').appendChild(FK);
  var pts = function () { return [S.pick, S.drop].filter(Boolean); }, bawah = function () { return $('.fsbar').offsetHeight + 24; };
  function fokus() { var L0 = pts(); if (!L0.length) return $('#bL').click(); if (L0.length < 2) return map.setView(L0[0], 16); map.fitBounds(L.latLngBounds(L0), { paddingTopLeft: [44, 100], paddingBottomRight: [44, bawah() + 56], maxZoom: 17 }); }
  function fkSemak() {
    var on = $('#mapWrap').classList.contains('fs'), L0 = pts(), z = map.getSize(), q = L0.map(function (x) { return map.latLngToContainerPoint(x); });
    var luar = q.some(function (c) { return c.x < 16 || c.x > z.x - 16 || c.y < 56 || c.y > z.y - bawah(); }), kecil = q.length === 2 && map.getZoom() < 15 && q[0].distanceTo(q[1]) < 60;
    FK.hidden = !(on && L0.length && (luar || kecil)); FK.style.bottom = (bawah() + 8) + 'px';
  }
  FK.onclick = function (e) { e.stopPropagation(); fokus(); }; map.on('moveend zoomend resize', fkSemak); new MutationObserver(function () { setTimeout(fkSemak, 350); }).observe($('#mapWrap'), { attributes: true, attributeFilter: ['class'] });
  /* 🇲🇾 Pagar peta: pin tersilap tekan tidak boleh melompat ke luar Malaysia; bila peta terlalu jauh, tekanan pertama hanya mendekatkan peta. */
  var KW = [[[1.15, 99.5], [6.8, 104.65]], [[0.8, 109.4], [7.5, 119.4]]].map(function (b) { return L.latLngBounds(b); }), lama = null;
  var dalam = function (ll) { return KW.some(function (b) { return b.contains(ll); }); }, kata = function (a) { if (g.MRPro && MRPro.toast) MRPro.toast(a[Math.floor(Math.random() * a.length)]); };
  map.options.maxBoundsViscosity = 1; map.setMaxBounds([[-0.5, 98.2], [8.8, 120.5]]); map.setMinZoom(6);
  var UD = d.createElement('button'); UD.type = 'button'; UD.id = 'tmU'; UD.hidden = true; UD.textContent = '↩ Undur'; $('#mapWrap').appendChild(UD);
  function tahan(w, ll, seret) {   // true = jangan gerakkan pin
    if (!dalam(ll)) { kata(['Tempat itu di luar Malaysia 🤍 Pin kekal di tempat asal.', 'Tertekan jauh ya? Tidak apa 🤍 Pin tidak berubah.']); return true; }
    if (map.getZoom() < 13) { kata(['Peta masih jauh. Kami dekatkan dahulu, kemudian ' + (seret ? 'seret' : 'tekan') + ' sekali lagi 🤍', 'Dekat sikit supaya tepat 🤍 ' + (seret ? 'Seret' : 'Tekan') + ' sekali lagi di tempatnya.']); map.setView(ll, map.getZoom() < 9 ? 11 : 15); return true; }
    var o = S[w === 'pick' ? 'drop' : 'pick']; if (o && map.distance(o, ll) > 250e3) { kata(['Dua tempat ini terlalu jauh antara satu sama lain 🤍 Pilih yang lebih dekat ya.']); return true; }
    lama = S[w] ? { w: w, ll: S[w], t: $('#' + w).value } : null; setTimeout(udSemak, 0); return false;
  }
  function udSemak() { UD.hidden = !(peta && lama); UD.style.bottom = ($('.fsbar').offsetHeight + 32) + 'px'; }
  UD.onclick = function (e) { e.stopPropagation(); if (!lama) return; var x = lama; lama = null; peta = x.w; setPoint(x.w, x.ll, x.t, { tap: true }); map.panTo(x.ll); udSemak(); if (/^Memuat/.test(x.t)) reverse(x.ll).then(function (n) { if (S[x.w] === x.ll) $('#' + x.w).value = n; }); };
  var QM = d.createElement('div'); QM.id = 'tmQ'; QM.setAttribute('role', 'status'); $('.fsbar').insertBefore(QM, $('.fsbar').firstChild);
  var ok = d.createElement('button'); ok.id = 'tmOk'; ok.type = 'button'; ok.className = 'tm-b'; $('.fsbar').appendChild(ok); ok.onclick = function () { tutupPeta(); };

  /* ---------- Helaian pilih tempat ---------- */
  function kurang() { return !S.pick ? 'pick' : !S.drop ? 'drop' : null; }
  function buka(w) {
    if (S.step !== 0 || peta) return; kini = w; setMode(w); $('#err').textContent = ''; sh.querySelector('#tmT').textContent = AY[w].t;
    Array.prototype.forEach.call(sh.querySelectorAll('.w'), function (e) { e.hidden = e.dataset.w !== w; });
    var el = $('#' + w), wp = el.closest('.acw'), bx = wp && wp.querySelector('.acl'); if (bx) wp.insertBefore(R, bx); else el.after(R); el.placeholder = AY[w].s;
    if (sh.hidden) { sh.hidden = false; sh.classList.add('on'); d.body.style.overflow = 'hidden'; try { history.pushState({ mrkTm: 1 }, ''); } catch (e) {} }
    K.scrollTop = 0; setTimeout(function () { try { el.focus({ preventScroll: true }); el.select(); } catch (e) {} }, 60);
  }
  function tutup(balik) { if (sh.hidden) return; kini = null; sh.hidden = true; sh.classList.remove('on'); d.body.style.overflow = ''; try { d.activeElement && sh.contains(d.activeElement) && d.activeElement.blur(); } catch (e) {} if (!balik) { try { if (history.state && history.state.mrkTm) history.back(); } catch (e) {} } lukis(); }
  g.addEventListener('popstate', function () { if (!sh.hidden && !(history.state && history.state.mrkTm)) tutup(true); if (peta && !(history.state && history.state.mrkTp)) tutupPeta(true); });
  sh.addEventListener('click', function (e) {
    var b = e.target.closest('[data-t]'); if (!b) return; var t = b.dataset.t, w = kini;
    if (t === 'x') tutup(); else if (t === 'gps') { setMode(w); $('#bL').click(); } else if (t === 'peta') { tutup(true); try { history.replaceState({ mrkTp: 1 }, ''); } catch (x) {} mulaPeta(w); }
  });
  new MutationObserver(function () { sh.querySelector('.tmE').textContent = $('#err').textContent; }).observe($('#err'), { childList: true, characterData: true, subtree: true });

  /* ---------- Tunjuk di peta ---------- */
  function mulaPeta(w) { peta = w; $('#mapWrap').classList.add('tm-p'); fsAsal(true); pinArm = true; setMode(w); pinLock(); petaAyat(!!S[w]); var o = S[w] || S.pick || S.drop; if (o) setTimeout(function () { map.setView(o, Math.max(map.getZoom(), 15)); }, 120); }
  function petaAyat(ada) {
    var w = peta === 'pick' ? 'pin AMBIL (hijau)' : 'pin HANTAR (merah)'; QM.textContent = ada ? 'Tekan peta atau seret untuk gerakkan ' + w : 'Tekan pada peta: ' + AY[peta].p;
    ok.disabled = !ada; ok.textContent = !ada ? 'Pilih tempat di peta dahulu' : S.pick && S.drop ? '✓ Siap, guna kedua-dua tempat' : '✓ Guna tempat ini';
    $('#bP2').setAttribute('aria-pressed', peta === 'pick'); $('#bD2').setAttribute('aria-pressed', peta === 'drop');
    ['pick', 'drop'].forEach(function (k) { var m = markers[k]; if (!m || m._tm) return; m._tm = 1; m.on('dragstart', function () { if (peta) { peta = k; setMode(k); petaAyat(true); } }); });   // seret mana-mana pin: butangnya terus aktif
  }
  function tukarPin(w) { if (!peta) { try { history.pushState({ mrkTp: 1 }, ''); } catch (e) {} return mulaPeta(w); } peta = w; pinArm = true; setMode(w); pinLock(); petaAyat(!!S[w]); if (S[w]) map.panTo(S[w]); }
  function tutupPeta(balik) { if (!peta) return; peta = null; lama = null; udSemak(); pinArm = false; pinLock(); $('#mapWrap').classList.remove('tm-p'); $('#bP2').removeAttribute('aria-pressed'); $('#bD2').removeAttribute('aria-pressed'); $('.fsHint').textContent = 'Nak ubah? Pilih yang mana'; fsAsal(false); if (!balik) { try { if (history.state && history.state.mrkTp) history.back(); } catch (e) {} } lukis(); setTimeout(function () { gd2.scrollIntoView({ block: 'center' }); }, 60); lanjut(); }
  function lanjut() { var k = kurang(); if (k) setTimeout(function () { if (sh.hidden && !peta && kurang() === k) buka(k); }, 420); }
  var plAsal = pinLocked; pinLocked = function () { return !peta && plAsal(); };   /* semasa memilih, pin bebas ditekan & diseret sehingga "Guna tempat ini" */
  var fsAsal = fs; fs = function (on) { if (!on && peta) return tutupPeta(); fsAsal(on); if (on) $('.fsHint').textContent = 'Nak ubah? Pilih yang mana'; };
  $('#bP2').onclick = function () { tukarPin('pick'); }; $('#bD2').onclick = function () { tukarPin('drop'); };

  var spAsal = setPoint; setPoint = function (w, ll) {
    if (ll && !dalam(ll)) { kata(['Tempat itu di luar Malaysia 🤍 Cuba pilih tempat lain ya.']); return; }
    var r = spAsal.apply(this, arguments);
    if (peta) { if (w === peta) { pinArm = true; setMode(w); pinLock(); petaAyat(true); } } else if (!sh.hidden && w === kini) { setTimeout(function () { tutup(); lanjut(); }, 140); }
    lukis(); return r;
  };

  /* Langkah 2 & 3: hanya borang di skrin (menu utama disorok), supaya "Seterusnya" jelas bergerak ke langkah baharu */
  var shAsal = show; show = function (n) { d.body.classList.toggle('tm-2', n > 0); var r = shAsal.apply(this, arguments); if (n === 0) setTimeout(function () { (H || card).scrollIntoView({ block: 'start' }); }, 30); return r; };

  /* ---------- Kad laluan & arah ---------- */
  var dAsal = $('#rcD').onclick;
  $('#rcP').onclick = function () { buka('pick'); };
  $('#rcD').onclick = function (e) { if (e.target.closest('#rcR') && !g.TL) return dAsal.call(this, e); buka('drop'); };
  var tAsal = $('#rcSw').onclick; $('#rcSw').onclick = function () { tAsal.apply(this, arguments); arah = arah === 'A' ? 'B' : 'A'; lukis(); };
  q.onclick = function (e) { var b = e.target.closest('[data-ar]'); if (!b) return; if (b.dataset.ar !== arah) { if (S.pick || S.drop || $('#pick').value || $('#drop').value) $('#rcSw').onclick(); else arah = b.dataset.ar; } lukis(); var k = !S.pick && !S.drop ? (arah === 'A' ? 'pick' : 'drop') : kurang(); if (k) buka(k); };
  $('#next').addEventListener('click', function (e) { if (S.step !== 0 || geoBusy || (typeof postSend !== 'undefined' && postSend)) return; var k = kurang(); if (k) { e.stopImmediatePropagation(); buka(k); } }, true);

  /* ---------- Langkah 2: simpan maklumat automatik (fungsi sedia ada), supaya pesanan tidak tertolak di langkah akhir ---------- */
  var simpan = false, AD = $('#customerAddress');
  $('#next').addEventListener('click', function (e) {
    if (S.step !== 1 || waProfileReady || !RKB.ok) return; e.stopImmediatePropagation(); if (simpan) return;
    var er = $('#err'), m = valid(), nm = $('#name').value.trim(); if (m) { er.textContent = m; return; }
    if (nm.length < 3) { er.textContent = bad('name', 'Tulis nama penuh ya BOSS, sekurang-kurangnya 3 huruf 🤍'); return; }
    if (AD.value.trim().length < 8) { er.textContent = bad('customerAddress', 'Tulis alamat penuh, supaya Rider tidak tersasar 🤍'); return; }
    var nx = $('#next'), tx = nx.innerHTML; simpan = true; nx.disabled = true; nx.textContent = 'Menyimpan…'; er.textContent = '';
    var siap = function (x) { simpan = false; nx.disabled = false; nx.innerHTML = tx; if (x) er.textContent = x; };
    Promise.resolve(RKB.ensureGuestAuth()).then(function () { return MYRIDERKU_V81.saveCustomerProfile(nm, AD.value.trim(), $('#phone').value.trim()); })
      .then(function () { waProfileReady = true; siap(); nx.click(); }, function (x) { siap((x && x.message) || 'Belum dapat disimpan. Semak internet dan cuba sekali lagi 🤍'); });
  }, true);

  function lukis() {
    if (S.step !== 0) return; var k = kurang(), t, G = $('#gps');
    Array.prototype.forEach.call(q.children, function (b) { b.setAttribute('aria-pressed', b.dataset.ar === arah); });
    $('#rcP').classList.toggle('tm-perlu', k === 'pick'); $('#rcD').classList.toggle('tm-perlu', k === 'drop' && !!S.pick);
    if (!k) t = S.km != null ? '✅ Siap! Semak tempat di bawah, kemudian tekan Seterusnya' : '⏳ Sekejap ya, jarak sedang dikira';
    else t = S.pick || S.drop ? '👇 Satu lagi sahaja: pilih ' + AY[k].p : '👇 Pilih tempat ambil dan tempat hantar';
    if (gd2.textContent !== t) { gd2.textContent = t; gd2.className = k ? '' : 'ok'; }
    var hj = $('#rainBox'); if (hj) { var tk = hj.querySelector('input[type=checkbox]'); hj.style.display = /Tiada hujan/.test(hj.textContent) && !(tk && tk.checked) ? 'none' : ''; }   // paparan sahaja; semakan & caj hujan tidak diubah
    G.classList.toggle('tm-ok', /✅|⇄|📡|Mengesan/.test(G.textContent) || !!(S.pick && S.drop)); var r = $('#rcR'); r.style.display = g.TL && !$('#recv').value.trim() ? 'none' : '';
  }
  lukis(); setInterval(lukis, 700);
  /* butang terapung lain tidak menutup harga & Seterusnya semasa pelanggan sedang mengisi */
  if (g.IntersectionObserver) new IntersectionObserver(function (e) { d.body.classList.toggle('tm-l', e[0].isIntersecting || S.step > 0); }, { rootMargin: '0px 0px -25% 0px' }).observe(card.closest('section') || card);
  g.RKTabSame = function () { try { if (S.step !== 0) show(0); } catch (e) {} (H || card).scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  g.MRKTempah = { buka: buka, tutup: tutup, kini: function () { return kini; }, tahan: tahan };
})(window, document);
