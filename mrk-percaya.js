/* 🛡️ Kepercayaan MYRIDERKU — jalur jaminan, kaki laman rasmi & peringatan bayaran untuk SEMUA app.
   Hanya fakta sebenar sistem (Billplz FPX, KYC Rider, ulasan pembeli sebenar, peraturan adil). Tiada angka rekaan.
   MRKPercaya.strip(el)   — jalur 4 jaminan
   MRKPercaya.footer()    — kaki laman rasmi (Tentang, Keselamatan, Privasi, saluran rasmi) — auto bila data-percaya-ft
   MRKPercaya.kata(el)    — ayat asal ulasan Google sebenar (KATA) dalam satu baris berlaci — auto pada #pcKata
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
      + '.pc-ft .pc-l{display:flex!important;justify-content:center;gap:18px;flex-wrap:wrap}.pc-ft .pc-l a{color:#667085!important;font-weight:600!important}.pc-ft .pc-c{margin-top:6px;font-size:11.5px;color:#667085}.pc-ft{margin:28px auto 96px;max-width:720px;padding:16px 14px;border-top:1px solid #E7EAF0;font:600 12.5px/1.6 system-ui,Inter,sans-serif;color:#667085;text-align:center}.pc-ft a{color:#B4121F;text-decoration:none;font-weight:800}.pc-ft .pc-l{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 14px;margin:6px 0}'
      + '.pc-num{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:6px 0 2px}.pc-num div{background:#fff;border:1px solid #E7EAF0;border-radius:14px;padding:10px 12px;text-align:left}.pc-num b{display:block;font:900 20px/1.1 system-ui,Inter,sans-serif;color:#B4121F}.pc-num span{font:600 12px/1.3 system-ui,Inter,sans-serif;color:#475467}.pc-numm{font:600 11px system-ui;color:#98a2b3;margin:2px 0 8px}.pc-sah{display:inline-flex;align-items:center;gap:4px;background:#ECFDF3;color:#067647;border:1px solid #ABEFC6;border-radius:999px;padding:3px 9px;font:800 12px system-ui,Inter,sans-serif;vertical-align:middle}'
      + '#pcKata{margin:12px 16px}body.fokus #pcKata{display:none!important}.pad #pcKata{margin:12px 0}.pc-kt{background:#fff;border:1px solid #E7EAF0;border-radius:16px;padding:0 14px;color:#1F2A44;font:600 13.5px/1.5 system-ui,Inter,sans-serif}.pc-kt summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:48px;padding:10px 0}.pc-kt summary::-webkit-details-marker{display:none}.pc-kt summary b{display:block;font-weight:800;font-size:14px}.pc-kt summary i{font-style:normal;font-size:20px;color:#98A2B3;transition:transform .2s}.pc-kt[open] summary i{transform:rotate(90deg)}.pc-b{display:block;color:#B45309;letter-spacing:2px;font-size:13px}.pc-kt p{margin:0 0 10px;color:#475467}.pc-q{border-top:1px solid #EEF0F4;padding:10px 0;font-weight:800}.pc-a{display:flex;justify-content:space-between;align-items:center;gap:12px;border-top:1px solid #EEF0F4}.pc-a a,.pc-a button{display:inline-flex;align-items:center;min-height:46px;background:none;border:0;padding:0;font:800 13px system-ui,Inter,sans-serif;color:#B4121F;text-decoration:none;cursor:pointer}.pc-a button{color:#667085}'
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
    /* Gaya app antarabangsa: satu baris kecil yang tenang. Butiran keselamatan ada dalam halaman Tentang & Keselamatan; peringatan bayaran hanya semasa bayar (payNote). */
    f.innerHTML = '<div class="pc-l"><a href="https://wa.me/' + WA() + '" data-waa="hBantu" target="_blank" rel="noopener">' + (E ? 'Help' : 'Bantuan') + '</a><a href="selamat.html">' + (E ? 'About' : 'Tentang') + '</a><a href="selamat.html#terma">' + (E ? 'Terms' : 'Terma') + '</a><a href="privasi.html">' + (E ? 'Privacy' : 'Privasi') + '</a></div>'
      + '<div class="pc-c">© ' + new Date().getFullYear() + ' MYRIDERKU · ' + (E ? 'Made in Malaysia' : 'Buatan Malaysia') + '</div>';
    (host || d.body).appendChild(f);
    if (!window.MRKWaApp && !d.querySelector('script[src*="mrk-wa-app"]')) { var wj = d.createElement('script'); wj.src = 'mrk-wa-app.js?v=2'; d.head.appendChild(wj); }   // 💬 mesej bantuan siap
    if (!host) rapatkan(f);
  }
  /* Tiada jurang kosong: buang ruang berlapis di atas footer; di bawah footer tinggalkan setinggi bar bawah yang BENAR-BENAR ada sahaja. */
  function rapatkan(f) {
    var st = d.createElement('style'); st.id = 'mrkPcRapat';
    st.textContent = 'html:root body .wrap,html:root body #app,html:root body #app .pad,html:root body #app [data-p]{padding-bottom:10px!important}html:root body .pc-ft{margin:14px auto 0}';
    d.head.appendChild(st);
    var lama = -1, ukur = function () {
      if (d.hidden || !f.offsetHeight) return;
      var bar = 0, e = d.elementFromPoint(window.innerWidth / 2, window.innerHeight - 4);
      for (; e && e !== d.body && e !== d.documentElement; e = e.parentElement) {
        if (getComputedStyle(e).position !== 'fixed') continue;
        var h = window.innerHeight - e.getBoundingClientRect().top;
        if (h > window.innerHeight * 0.45) return;   // pop-up atau skrin penuh: jangan ubah
        bar = h; break;
      }
      var perlu = Math.round(bar) + 14;
      if (perlu !== lama) { lama = perlu; d.body.style.setProperty('padding-bottom', perlu + 'px', 'important'); }
    };
    setTimeout(ukur, 300); setInterval(ukur, 1200);
  }
  /* ⭐ Ayat ASAL ulasan Google, tanpa nama. Tambah hanya ulasan pelanggan sebenar yang disahkan Pengasas; jangan ubah perkataan (kemas kini juga #kataMereka di index.html). */
  var KATA = [['penghantaran cepat dan sangat berpuas hati', 'fast delivery and very satisfied'], ['Quick service, Puas hati', 'Quick service, satisfied']];
  function kata(el) {
    if (!el) return; var K = 'mrk_kata_x'; try { if (localStorage.getItem(K) && !el.hasAttribute('data-kekal')) { el.innerHTML = ''; return; } } catch (e) {}
    css(); var E = en(), i = el.__i == null ? (el.__i = window.MRKLembut && MRKLembut.pick ? KATA.indexOf(MRKLembut.pick('pc_kata', KATA)) : Math.floor(Math.random() * KATA.length)) : el.__i; if (i < 0) i = 0;
    var q = function (x) { return '“' + (E ? x[1] : x[0]) + '”'; }, B = '<span class="pc-b" role="img" aria-label="' + (E ? '5 out of 5 stars' : '5 daripada 5 bintang') + '">★★★★★</span>';
    el.innerHTML = '<details class="pc-kt" data-noi18n' + (el.hasAttribute('data-kekal') ? ' open' : '') + '><summary><span>' + B + '<b>' + q(KATA[i]) + '</b></span><i aria-hidden="true">›</i></summary>'
      + '<p>' + (E ? 'First time here? It is natural to worry whether your order will arrive. Many feel the same 🤍 Here is what customers wrote on Google' + ' (translated).' : 'Baru pertama kali? Wajar risau sama ada pesanan akan sampai, dan ramai pun rasa begitu 🤍 Ini ayat pelanggan sendiri di Google.') + '</p>'
      + KATA.filter(function (x, n) { return n !== i; }).map(function (x) { return '<div class="pc-q">' + B + q(x) + '</div>'; }).join('')
      + '<div class="pc-a"><a href="https://maps.google.com/maps?cid=12554156551974913391" target="_blank" rel="noopener">' + (E ? 'Read all reviews on Google' : 'Baca semua ulasan di Google') + '</a>' + (el.hasAttribute('data-kekal') ? '' : '<button type="button">' + (E ? 'Hide' : 'Sembunyikan') + '</button>') + '</div></details>';
    var x = el.querySelector('button'); if (x) x.onclick = function () { try { localStorage.setItem(K, '1'); } catch (e) {} el.innerHTML = ''; };
  }
  function payNote(el) {
    if (!el || el.querySelector('.pc-pay')) return; css(); var E = en(), n = d.createElement('div'); n.className = 'pc-pay'; n.setAttribute('data-noi18n', '');
    n.innerHTML = '<span style="font-size:17px">🛡️</span><span>' + (E ? '<b>Pay only inside the MYRIDERKU app.</b> Never transfer money to anyone who contacts you privately claiming to be MYRIDERKU, a rider or a shop.'
      : '<b>Bayar hanya di dalam app MYRIDERKU.</b> Jangan pindah wang kepada sesiapa yang menghubungi anda secara peribadi dan mengaku sebagai MYRIDERKU, rider atau kedai.') + '</span>';
    el.appendChild(n);
  }
  /* ✅ Bukti Kepercayaan (suis buktiPercaya): data sebenar dari pelayan; angka yang belum cukup disembunyikan oleh pelayan */
  var BK = null;
  function bukti(op, data) {
    var V = window.MYRIDERKU_V81; if (V && typeof V.yakin === 'function') return V.yakin(op, data).then(function (r) { return r.data || {}; });
    var base = String(((window.RKB_CFG || {}).apiUrl) || '').replace(/\/$/, ''); if (!base) return Promise.resolve({ enabled: false });
    var o = data || {}; o.op = op;
    return fetch(base + '/api/call?fn=yakin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: o }) }).then(function (r) { return r.json(); }).then(function (j) { return (j && j.result) || {}; });
  }
  function stat() {
    if (BK) return BK;
    try { var c = JSON.parse(sessionStorage.getItem('mrk_bk') || 'null'); if (c && Date.now() - c.t < 6e5) return (BK = Promise.resolve(c.d)); } catch (e) {}
    return (BK = bukti('stat').then(function (d) { try { sessionStorage.setItem('mrk_bk', JSON.stringify({ t: Date.now(), d: d })); } catch (e) {} return d; }).catch(function () { BK = null; return { enabled: false }; }));
  }
  var fmt = function (n) { return n >= 1000 ? (Math.floor(n / 100) / 10).toLocaleString('ms-MY') + 'k' : String(n); };
  function angka(el) {
    if (!el) return; stat().then(function (d) {
      if (!d || !d.enabled) return; var E = en(), L = [];
      if (d.kedai) L.push([fmt(d.kedai), E ? 'verified shops' : 'kedai disahkan']);
      if (d.rider) L.push([fmt(d.rider), E ? 'ID-verified riders' : 'rider lulus pengesahan identiti']);
      if (d.pesanan) L.push([fmt(d.pesanan), E ? 'orders completed this month' : 'pesanan selesai bulan ini']);
      if (d.balasMin) L.push(['~' + d.balasMin + (E ? ' min' : ' minit'), E ? 'typical in-app support reply' : 'biasanya Admin membalas']);
      if (!L.length) return; css();
      el.innerHTML = '<div class="pc-num" data-noi18n>' + L.map(function (x) { return '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div><div class="pc-numm" data-noi18n>' + (E ? 'Live figures from the MYRIDERKU system.' : 'Angka sebenar daripada sistem MYRIDERKU.') + '</div>';
    });
  }
  function balas(el) { if (!el) return; stat().then(function (d) { if (d && d.enabled && d.balasMin) el.textContent = (en() ? 'Admin usually replies in ~' + d.balasMin + ' min (in-app chat, 7am–7pm)' : 'Biasanya Admin membalas dalam ~' + d.balasMin + ' minit (Chat Admin, 7 pagi – 7 malam)'); }); }
  function lencana(el, kind, arg) {
    if (!el) return; var p = kind === 'kedai' ? bukti('kedai', { v: arg }) : bukti('rider', { orderId: arg });
    p.then(function (d) { if (!d || !d.enabled || !(kind === 'kedai' ? d.sah : d.kyc)) return; css(); var E = en();
      el.innerHTML = '<span class="pc-sah" data-noi18n title="' + (kind === 'kedai' ? (E ? 'Shop approved by the MYRIDERKU Team' : 'Kedai diluluskan Pasukan MYRIDERKU') : (E ? 'Rider passed identity verification' : 'Rider lulus pengesahan identiti')) + '">✅ ' + (kind === 'kedai' ? (E ? 'Verified shop' : 'Kedai disahkan') : (E ? 'ID-verified rider' : 'Rider disahkan identiti')) + '</span>'; }).catch(function () {});
  }
  window.MRKPercaya = { strip: strip, footer: footer, payNote: payNote, kata: kata, stat: stat, angka: angka, balas: balas, lencana: lencana };
  var auto = function () { if (d.documentElement.hasAttribute('data-percaya-ft') || (d.body && d.body.hasAttribute('data-percaya-ft'))) footer(); var s = d.getElementById('pcStrip'); if (s) strip(s); kata(d.getElementById('pcKata')); angka(d.getElementById('pcNum')); balas(d.getElementById('pcBalas'));
    /* peringatan bayaran: #pcPay (statik) & .pcPayS (dilukis semula semasa checkout) */
    var pay = function () { [].forEach.call(d.querySelectorAll('#pcPay,.pcPayS'), function (el) { if (!el.querySelector('.pc-pay')) payNote(el); }); };
    pay(); if (window.MutationObserver && /customer-shop/.test(location.pathname)) { var t = 0; new MutationObserver(function () { clearTimeout(t); t = setTimeout(pay, 120); }).observe(d.body, { childList: true, subtree: true }); } };
  /* tukar bahasa → lukis semula jalur & kaki laman */
  if (window.MutationObserver) new MutationObserver(function () { var s = d.getElementById('pcStrip'); if (s) strip(s); kata(d.getElementById('pcKata')); var f = d.querySelector('.pc-ft'); if (f) { var h = f.parentNode; f.remove(); footer(h); } [].forEach.call(d.querySelectorAll('.pc-pay'), function (n) { var h = n.parentNode; n.remove(); payNote(h); }); }).observe(d.documentElement, { attributes: true, attributeFilter: ['lang'] });
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', auto); else auto();
})();
