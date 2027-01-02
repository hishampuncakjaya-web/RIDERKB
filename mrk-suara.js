/* MYRIDERKU — 🎙️ Cari Guna Suara + 🔊 baca keputusan (mesra warga emas & pengguna kurang penglihatan).
   Pengecaman & sebutan suara TERBINA DALAM pelayar/telefon (Web Speech API): tiada kos AI/API, tiada audio dihantar ke MYRIDERKU.
   Butang tidak dipaparkan jika pelayar tidak menyokong. Keputusan turut diumumkan kepada pembaca skrin (aria-live). */
(function () {
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var en = function () { return !!(window.MRKLangApp && window.MRKLangApp.on()); };   /* English hanya bila App Dwibahasa AKTIF */
  var T = function (s) { return en() ? (window.MRKLangApp.tr(s) || s) : s; };
  var live = function () {
    var el = document.getElementById('mrkLive'); if (el) return el;
    el = document.createElement('div'); el.id = 'mrkLive'; el.setAttribute('aria-live', 'polite'); el.setAttribute('role', 'status');
    el.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap'; document.body.appendChild(el); return el;
  };
  /** Umum kepada pembaca skrin + (pilihan) sebut dengan suara telefon. */
  function say(text, speak) {
    var l = live(); l.textContent = ''; setTimeout(function () { l.textContent = text; }, 60);
    if (speak && window.speechSynthesis && window.SpeechSynthesisUtterance) {
      try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(text); u.lang = en() ? 'en-US' : 'ms-MY'; u.rate = 0.95; speechSynthesis.speak(u); } catch (e) {}
    }
  }
  var css = function () {
    if (document.getElementById('srCss')) return; var s = document.createElement('style'); s.id = 'srCss';
    s.textContent = '.sr-mic{flex:0 0 auto;width:44px;height:44px;border-radius:50%;border:0;background:#D3122A;color:#fff;font-size:20px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;margin-left:6px}'
      + '.sr-mic.on{animation:srP 1s infinite}@keyframes srP{0%{box-shadow:0 0 0 0 rgba(211,18,42,.55)}100%{box-shadow:0 0 0 14px rgba(211,18,42,0)}}@media (prefers-reduced-motion:reduce){.sr-mic.on{animation:none;outline:3px solid #14213d}}';
    document.head.appendChild(s);
  };
  /** Pasang butang mikrofon selepas input. onDone(teks) dipanggil selepas carian dijalankan (input event). */
  function mic(input, onDone) {
    if (!SR || !input || input.parentNode.querySelector('.sr-mic')) return false; css();
    var b = document.createElement('button'); b.type = 'button'; b.className = 'sr-mic'; b.textContent = '🎙️';
    b.setAttribute('aria-label', T('Cari guna suara — tekan dan sebut nama kedai atau makanan'));
    input.parentNode.appendChild(b);
    var rec = null;
    b.onclick = function () {
      if (rec) { try { rec.stop(); } catch (e) {} return; }
      rec = new SR(); rec.lang = en() ? 'en-US' : 'ms-MY'; rec.interimResults = true; rec.maxAlternatives = 1;
      var fin = '';
      rec.onstart = function () { b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); say(T('Sila sebut sekarang'), false); };
      rec.onresult = function (e) { var t = ''; for (var i = e.resultIndex; i < e.results.length; i++) { t += e.results[i][0].transcript; if (e.results[i].isFinal) fin = t; } input.value = t; };
      rec.onerror = function (e) { say(e.error === 'not-allowed' ? T('Benarkan mikrofon untuk cari guna suara.') : T('Suara tidak dapat dikesan. Cuba lagi.'), true); };
      rec.onend = function () {
        b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); rec = null;
        var q = (fin || input.value || '').trim(); if (!q) return;
        input.value = q; input.dispatchEvent(new Event('input', { bubbles: true }));
        setTimeout(function () { if (onDone) onDone(q); }, 350);
      };
      try { rec.start(); } catch (e) { rec = null; }
    };
    return true;
  }
  window.MRKSuara = { ok: !!SR, mic: mic, say: say };
})();
