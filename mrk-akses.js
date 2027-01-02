/* MYRIDERKU — ♿ Mod Mudah Akses (pelanggan, suis modMudahAkses) + 🔊 Pesanan Dibacakan (Vendor, suis pesananDibaca).
   Kedua-duanya paparan sahaja, kos sifar (sebutan suara terbina dalam telefon). Pilihan pengguna disimpan pada peranti. */
(function (g, d) {
  'use strict';
  var ls = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  function flags() {
    try { var c = JSON.parse(sessionStorage.getItem('mrk_ff') || 'null'); if (c && Date.now() - c.at < 600000) return Promise.resolve(c.f || {}); } catch (e) {}
    var V = g.MYRIDERKU_V81; if (!V || !V.featureFlags) return Promise.resolve({});
    return V.featureFlags().then(function (r) { var f = (r && r.data && r.data.flags) || {}; try { sessionStorage.setItem('mrk_ff', JSON.stringify({ at: Date.now(), f: f })); } catch (e) {} return f; }, function () { return {}; });
  }
  var TTS = !!(g.speechSynthesis && g.SpeechSynthesisUtterance);
  function voice(pref) {
    var v = TTS ? speechSynthesis.getVoices() : []; if (!v.length) return null;
    for (var i = 0; i < pref.length; i++) { for (var j = 0; j < v.length; j++) if (String(v[j].lang).toLowerCase().indexOf(pref[i]) === 0) return v[j]; }
    return null;
  }
  function speak(text, en) {
    if (!TTS || !text) return false;
    try { var u = new SpeechSynthesisUtterance(text), v = voice(en ? ['en'] : ['ms', 'id']); u.lang = v ? v.lang : (en ? 'en-US' : 'ms-MY'); if (v) u.voice = v; u.rate = 0.95; speechSynthesis.speak(u); return true; } catch (e) { return false; }
  }

  /* ---------------- 🔊 Pesanan Dibacakan (Vendor) ---------------- */
  var B = { on: false, ready: false, said: {} };
  try { B.said = JSON.parse(sessionStorage.getItem('mrk_baca') || '{}'); } catch (e) {}
  var KEY = 'mrk_baca_on';
  /** Teks yang dibacakan: jenis + item (kuantiti & nama). Tiada nama/telefon pelanggan, tiada harga. */
  function orderText(o) {
    var L = Object.values(o.items || {}), del = o.delivery === true || (o.delivery == null && /^\s*\[HANTAR\]/.test(String(o.notes || '')));
    var it = L.slice(0, 6).map(function (i) { return (+i.q || 1) + ' ' + String(i.n || '').replace(/[^\p{L}\p{N}\s&'-]/gu, ' ').replace(/\s+/g, ' ').trim(); }).join(', ');
    return (o.sched ? 'Pra-pesanan baharu. ' : 'Pesanan baharu. ') + (it ? it + (L.length > 6 ? ', dan ' + (L.length - 6) + ' item lagi' : '') + '. ' : '') + (del ? 'Rider akan ambil.' : 'Pelanggan ambil sendiri.');
  }
  /** Dipanggil oleh vendor.html untuk setiap pesanan status baru. Sekali sahaja setiap pesanan. */
  function order(o) {
    if (!o || !o.id || B.said[o.id]) return false;
    B.said[o.id] = Date.now();
    var ks = Object.keys(B.said); if (ks.length > 80) ks.sort(function (a, b) { return B.said[a] - B.said[b]; }).slice(0, ks.length - 80).forEach(function (k) { delete B.said[k]; });
    try { sessionStorage.setItem('mrk_baca', JSON.stringify(B.said)); } catch (e) {}
    if (!B.on || !B.ready) return false;
    return speak(orderText(o), false);
  }
  /** Bar suis di atas senarai pesanan Vendor. Pertama kali dihidupkan dengan sentuhan (syarat pelayar untuk suara). */
  function vendorBar(before) {
    if (!TTS || !before || d.getElementById('bacaBar')) return;
    flags().then(function (f) {
      if (!f.pesananDibaca || d.getElementById('bacaBar')) return;
      B.ready = true; B.on = ls.get(KEY) === '1';
      var bar = d.createElement('div'); bar.id = 'bacaBar';
      bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 10px;padding:10px 12px;border-radius:14px;background:#F2F6FF;border:1px solid #D6E2FF;font:600 13.5px system-ui;color:#14213d';
      var paint = function () {
        bar.innerHTML = '<span>🔊 <b>Bacakan pesanan baharu</b><br><small style="color:#5f6b7f;font-weight:500">Telefon sebut item pesanan — tak perlu berhenti memasak.</small></span>'
          + '<button type="button" role="switch" aria-checked="' + B.on + '" style="flex:0 0 auto;border:0;border-radius:999px;padding:9px 14px;font:800 13px system-ui;cursor:pointer;background:' + (B.on ? '#16a34a' : '#d0d5dd') + ';color:' + (B.on ? '#fff' : '#14213d') + '">' + (B.on ? 'HIDUP' : 'MATI') + '</button>';
        bar.querySelector('button').onclick = function () { B.on = !B.on; ls.set(KEY, B.on ? '1' : '0'); paint(); if (B.on) speak('Bacaan pesanan dihidupkan.', false); else if (TTS) speechSynthesis.cancel(); };
      };
      paint(); before.parentNode.insertBefore(bar, before);
    });
  }

  /* ---------------- ♿ Mod Mudah Akses (pelanggan) ---------------- */
  var AK = 'mrk_akses';
  var CSS = 'html.mma{font-size:118%}html.mma body{font-size:17px!important;line-height:1.55}'
    + 'html.mma body,html.mma .card,html.mma .mk-card,html.mma .ph-sh{color:#000!important}html.mma .mut,html.mma small,html.mma .sm{color:#1f2937!important;opacity:1!important}'
    + 'html.mma button,html.mma .btn,html.mma a.hbtn,html.mma input,html.mma select,html.mma textarea{min-height:48px;font-size:17px!important}'
    + 'html.mma .btn,html.mma button{font-weight:800!important}html.mma .btn.sm{padding:12px 16px!important}'
    + 'html.mma a{text-decoration-thickness:2px}html.mma :focus-visible{outline:4px solid #1d4ed8!important;outline-offset:2px!important}'
    + 'html.mma img{filter:none!important}html.mma .mk-card,html.mma .card{border:2px solid #111!important}html.mma .mk-st{font-size:14px!important}'
    + 'html.mma *{animation-duration:.001s!important;animation-iteration-count:1!important;transition-duration:.001s!important}'
    + '.mma-b{margin-left:auto;margin-right:6px}.mma-b+.lang-app,.lang-app+.mma-b{margin-left:0!important}';
  function aksesOn() { return ls.get(AK) === '1'; }
  function applyAkses(on) { d.documentElement.classList.toggle('mma', !!on); }
  /* Label TalkBack bagi butang/pautan ikon sahaja (tiada teks) — diambil daripada title / alt imej / data-*. */
  function labelIcons(root) {
    (root || d).querySelectorAll('button:not([aria-label]),a:not([aria-label]),[role=button]:not([aria-label])').forEach(function (b) {
      if ((b.textContent || '').replace(/[\s\u200d\ufe0f]/g, '').replace(/[^\p{L}\p{N}]/gu, '').length) return;
      var t = b.getAttribute('title') || (b.querySelector('img[alt]') || {}).alt || b.getAttribute('data-label') || (b.dataset && (b.dataset.cat || b.dataset.u && 'Buka kedai'));
      if (t) b.setAttribute('aria-label', t);
    });
  }
  function akses(header) {
    var st = d.createElement('style'); st.textContent = CSS; d.head.appendChild(st);
    flags().then(function (f) {
      if (!f.modMudahAkses) { applyAkses(false); return; }
      applyAkses(aksesOn()); labelIcons();
      new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) labelIcons(n); }); }); }).observe(d.body, { childList: true, subtree: true });
      if (!header || header.querySelector('.mma-b')) return;
      var b = d.createElement('button'); b.type = 'button'; b.className = 'hbtn mma-b';
      var paint = function () { var on = aksesOn(); b.textContent = on ? 'Aa ✓' : 'Aa'; b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Mod Mudah Akses hidup. Tekan untuk matikan.' : 'Hidupkan Mod Mudah Akses: teks besar, kontras tinggi, butang besar'); };
      b.onclick = function () { var on = !aksesOn(); ls.set(AK, on ? '1' : '0'); applyAkses(on); paint(); if (g.MRKSuara) g.MRKSuara.say(on ? 'Mod Mudah Akses dihidupkan' : 'Mod Mudah Akses dimatikan', false); };
      paint();
      var lang = header.querySelector('.lang-app'), last = header.lastElementChild; header.insertBefore(b, lang || (last !== header.firstElementChild ? last : null));
    });
  }
  g.MRKBaca = { order: order, vendorBar: vendorBar, text: orderText, speak: speak };
  g.MRKAkses = { mount: akses, apply: applyAkses, labelIcons: labelIcons };
})(window, document);
