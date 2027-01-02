/* MYRIDERKU — 📱 QR Jemput: satu tekan, QR jemputan terus di skrin (paparan sahaja; tiada perubahan wang/backend).
   Hook: "Depan kedai yang belum sertai?" → tunjuk QR, pemilik imbas & daftar percuma.
   Ikut suis sedia ada jemputPeniaga. Kod rujukan peribadi dari pembimbingDashboard (sedia ada) — tanpa log masuk, QR umum tanpa kod.
   QR dijana dalam telefon (qrcode.js), pautan sama seperti Kad QR Pembimbing (MRKKadQR.link). */
(function (W, d) {
  'use strict';
  if (W.MRKQRJemput) return;
  var K = 'mrk_myqr', T = {
    v: { ic: '🏪', n: 'Kedai', h: 'Depan kedai yang belum sertai?', s: 'Tunjuk QR ini kepada pemilik kedai. Imbas, daftar percuma, dan pesanan dari rumah pelanggan sampai ke telefon mereka.' },
    r: { ic: '🛵', n: 'Rider', h: 'Kenal orang yang cari pendapatan tambahan?', s: 'Biar mereka imbas QR ini untuk daftar sebagai rider tempatan. Pilih masa sendiri.' },
    c: { ic: '🙋', n: 'Kawan', h: 'Kawan selalu tanya beli makan di mana?', s: 'Biar mereka imbas QR ini untuk pesan dari kedai jiran, rider tempatan hantar.' }
  };
  function ff(k) { try { var c = JSON.parse(sessionStorage.getItem('mrk_ff') || 'null'); return !!(c && c.f && c.f[k || 'jemputPeniaga']); } catch (e) { return false; } }
  function load(src) { return new Promise(function (ok, no) { var s = d.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; d.head.appendChild(s); }); }
  function libs() { return (W.qrcode ? Promise.resolve() : load('qrcode.js?v=1')).then(function () { return W.MRKKadQR ? 0 : load('mrk-kadqr.js?v=2'); }); }
  function saved() { try { return JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) { return null; } }
  function code() {
    var c = saved(); if (c && c.code && Date.now() - (c.at || 0) < 864e5) return Promise.resolve(c);
    var V = W.MYRIDERKU_V81; if (!V || !V.pembimbingDashboard) return Promise.resolve(c);
    return V.pembimbingDashboard().then(function (r) { var x = r && r.data; if (x && x.code) { x = { code: x.code, url: x.url, at: Date.now() }; try { localStorage.setItem(K, JSON.stringify(x)); } catch (e) {} return x; } return c; }).catch(function () { return c; });
  }
  function css() {
    if (d.getElementById('qjCss')) return; var s = d.createElement('style'); s.id = 'qjCss';
    s.textContent = '#qjBtn{position:fixed;right:10px;bottom:calc(92px + env(safe-area-inset-bottom));z-index:2400;display:flex;align-items:center;justify-content:center;width:48px;height:48px;border:0!important;border-radius:50%!important;padding:0!important;background:#0B6B47!important;color:#fff!important;opacity:1!important;box-shadow:0 8px 22px rgba(16,24,40,.3)!important;cursor:pointer;transition:opacity .2s,transform .2s}'
      + '#qjBtn.off{opacity:0!important;transform:scale(.6);pointer-events:none}'
      + '#qjBtn svg{width:24px;height:24px}'
      + '#qjS{position:fixed;inset:0;z-index:9500;background:#fff;color:#101828;display:flex;flex-direction:column;font-family:Inter,system-ui,sans-serif;overflow:auto}'
      + '#qjS .hd{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 6px}#qjS .hd b{font-size:17px}#qjS .x{border:0;background:#F2F4F7;border-radius:12px;width:40px;height:40px;font-size:18px;cursor:pointer}'
      + '#qjS .tb{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:6px 16px;background:#F2F4F7;border-radius:14px;padding:4px}'
      + '#qjS .tb button{border:0;border-radius:11px;padding:10px 4px;font:700 13.5px/1 inherit;background:transparent;color:#475467;cursor:pointer}#qjS .tb button.on{background:#fff;color:#101828;box-shadow:0 1px 4px rgba(16,24,40,.12)}'
      + '#qjS .bd{flex:1;display:flex;flex-direction:column;align-items:center;padding:8px 20px 20px;text-align:center}'
      + '#qjS h2{margin:10px 0 4px;font-size:19px;line-height:1.3}#qjS p{margin:0 0 12px;color:#475467;font-size:14px;line-height:1.5;max-width:360px}'
      + '#qjS .qr{width:min(72vw,300px);aspect-ratio:1;border:1px solid #EAECF0;border-radius:20px;padding:14px;background:#fff;display:flex;align-items:center;justify-content:center}#qjS .qr img{width:100%;height:100%;image-rendering:pixelated}'
      + '#qjS .kd{margin:10px 0 2px;font-size:13px;color:#475467}#qjS .kd b{color:#101828;letter-spacing:1px}'
      + '#qjS .ac{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%;max-width:380px;margin-top:12px}'
      + '#qjS .ac a,#qjS .ac button{display:flex;align-items:center;justify-content:center;gap:6px;min-height:46px;border-radius:14px;border:1px solid #D0D5DD;background:#fff;color:#101828;font:700 14px/1.2 inherit;text-decoration:none;cursor:pointer}'
      + '#qjS .ac .wa{background:#16A34A;border-color:#16A34A;color:#fff}#qjS .ac .full{grid-column:1/-1}';
    d.head.appendChild(s);
  }
  var cur = 'v', me = null;
  function draw() {
    var S = d.getElementById('qjS'); if (!S) return; var t = T[cur];
    [].forEach.call(S.querySelectorAll('.tb button'), function (b) { b.classList.toggle('on', b.dataset.t === cur); });
    var o = { code: me && me.code, apiB: (W.RKB_CFG || {}).kedaiUrl || (W.RKB_CFG || {}).apiUrl, landing: location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + '/' };
    var url = o.code && W.MRKKadQR ? W.MRKKadQR.link(o, cur) : location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + '/qr.html?t=' + cur;
    var img = '';
    try { var q = W.qrcode(0, 'M'); q.addData(url); q.make(); img = q.createDataURL(10, 2); } catch (e) {}
    if (!W.MRKKad && W.MRKKadSedia) W.MRKKadSedia().then(function () { draw(); }, function () {});
    var msg = W.MRKKad ? W.MRKKad.ayat(W.MRKKad.kisah({ v: 'kedai', c: 'pelanggan', r: 'rider' }[cur] || 'pelanggan'), url) : t.h + ' ' + t.s.replace(/^Tunjuk QR ini kepada pemilik kedai\. |^Biar mereka imbas QR ini untuk /, '') + '\n' + url;
    S.querySelector('.bd').innerHTML = '<h2>' + t.ic + ' ' + t.h + '</h2><p>' + t.s + '</p>'
      + '<div class="qr">' + (img ? '<img alt="QR jemputan ' + t.n + '" src="' + img + '">' : '…') + '</div>'
      + (o.code ? '<div class="kd">Kod jemputan anda: <b>' + String(o.code).replace(/[^A-Za-z0-9]/g, '') + '</b></div>' : '<div class="kd">Log masuk supaya jemputan direkod atas nama anda 🤍</div>')
      + '<div class="ac">' + (cur === 'v' && ff('jemputDekat') && !/kedai-dicari/.test(location.pathname)
        ? '<a class="full" href="kedai-dicari.html?as=' + (/rider/.test(location.pathname) ? 'rider' : /vendor/.test(location.pathname) ? 'vendor' : 'customer') + '&cari=1">📍 Cari kedai berhampiran saya</a>' : '')
      + '<a class="wa" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(msg) + '">🟢 WhatsApp</a>'
      + '<button type="button" data-cp>📋 Salin pautan</button>'
      + (img ? '<a href="' + img + '" download="myriderku-jemput-' + cur + '.png">⬇️ Simpan QR</a>' : '')
      + '<a href="pembimbing.html">🖨️ Poster & stiker</a></div>';
    var cp = S.querySelector('[data-cp]'); cp.onclick = function () { var ok = function () { cp.textContent = '✓ Disalin'; setTimeout(function () { cp.textContent = '📋 Salin pautan'; }, 1800); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, ok); else ok(); };
  }
  function open(t) {
    css(); cur = T[t] ? t : 'v';
    var S = d.getElementById('qjS'); if (S) S.remove();
    S = d.createElement('div'); S.id = 'qjS'; S.setAttribute('role', 'dialog'); S.setAttribute('aria-label', 'QR jemputan');
    S.innerHTML = '<div class="hd"><b>📱 QR Jemput</b><button class="x" type="button" aria-label="Tutup">✕</button></div>'
      + '<div class="tb">' + Object.keys(T).map(function (k) { return '<button type="button" data-t="' + k + '">' + T[k].ic + ' ' + T[k].n + '</button>'; }).join('') + '</div><div class="bd"><p style="margin-top:40px">Menyediakan QR…</p></div>';
    d.body.appendChild(S);
    S.querySelector('.x').onclick = function () { S.remove(); };
    S.querySelector('.tb').onclick = function (e) { var b = e.target.closest('[data-t]'); if (b) { cur = b.dataset.t; draw(); } };
    libs().then(function () { draw(); return code(); }).then(function (c) { me = c; draw(); }).catch(function () { var b = S.querySelector('.bd'); if (b) b.innerHTML = '<p style="margin-top:40px">QR belum dapat dibuka. Semak internet dan cuba lagi ya 🤍</p>'; });
  }
  function fab() {
    if (d.getElementById('qjBtn') || !ff()) return; css();
    var b = d.createElement('button'); b.id = 'qjBtn'; b.type = 'button'; b.setAttribute('aria-label', 'Buka QR jemputan');
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4"/></svg>'; b.title = 'QR Jemput';
    d.body.appendChild(b);
    /* Boleh diseret ke mana-mana; melekat ke tepi; kedudukan diingati */
    b.style.setProperty('touch-action', 'none', 'important');
    var PK = 'mrk_qj_pos', st = null, moved = false, side = 'r';
    var put = function (bt, x) { bt = Math.max(16, Math.min(Math.max(92, innerHeight * .5), bt));   // separuh bawah skrin sahaja: tidak menutup notis & kad kerja di atas
      b.style.setProperty('bottom', bt + 'px', 'important');
      if (x != null) { b.style.setProperty('left', Math.max(4, Math.min(innerWidth - 52, x)) + 'px', 'important'); b.style.setProperty('right', 'auto', 'important'); }
      else { b.style.setProperty(side === 'l' ? 'left' : 'right', '10px', 'important'); b.style.setProperty(side === 'l' ? 'right' : 'left', 'auto', 'important'); } };
    try { var sv = JSON.parse(localStorage.getItem(PK) || 'null'); if (sv) { side = sv.s; if (sv.b <= innerHeight * .5) put(sv.b); } } catch (e) {}
    b.addEventListener('pointerdown', function (e) { var r = b.getBoundingClientRect(); st = { x: e.clientX, y: e.clientY, l: r.left, b: innerHeight - r.bottom }; moved = false; try { b.setPointerCapture(e.pointerId); } catch (x) {} });
    b.addEventListener('pointermove', function (e) { if (!st) return; var dx = e.clientX - st.x, dy = st.y - e.clientY; if (Math.abs(dx) + Math.abs(dy) > 8) moved = true; if (moved) put(st.b + dy, st.l + dx); });
    var drop = function () { if (!st) return; st = null; if (!moved) return; var r = b.getBoundingClientRect(); side = r.left + r.width / 2 < innerWidth / 2 ? 'l' : 'r'; var bt = innerHeight - r.bottom; put(bt);
      try { localStorage.setItem(PK, JSON.stringify({ s: side, b: bt })); } catch (x) {} };
    b.addEventListener('pointerup', drop); b.addEventListener('pointercancel', drop);
    b.onclick = function () { if (moved) { moved = false; return; } open('v'); };
    /* Jangan tindih butang lain (cth. bar Balik/Seterusnya semasa tempahan): sembunyi sendiri bila ada elemen boleh tekan di bawahnya */
    var chk = function () { if (st) return; var r = b.getBoundingClientRect(), pf = d.querySelector('.mrp-fab'), pv = pf && pf.style.visibility; b.style.visibility = 'hidden'; if (pf) pf.style.visibility = 'hidden';   // butang Profesor yang mengelak, bukan QR yang hilang
      var hit = [[.5, .5], [.15, .5], [.85, .5], [.5, .15], [.5, .85]].some(function (k) { var e = d.elementFromPoint(r.left + r.width * k[0], r.top + r.height * k[1]);
        if (!e || e === d.body || e === d.documentElement) return false;
        if (e.closest('input,select,textarea')) return true;
        var bt = e.closest('button'); if (bt && bt.getBoundingClientRect().width > innerWidth * .7) return true;   // butang utama (cth. Seterusnya); kad kedai tidak menyorokkan QR
        for (var n = e; n && n !== d.body; n = n.parentElement) { var ps = getComputedStyle(n).position; if (ps === 'fixed' || ps === 'sticky') return true; }   // bar tetap (cth. harga & Seterusnya)
        return false; });
      b.style.visibility = ''; if (pf) pf.style.visibility = pv; b.classList.toggle('off', hit); };
    var tq = null, later = function () { clearTimeout(tq); tq = setTimeout(chk, 120); };
    W.addEventListener('scroll', later, { passive: true }); W.addEventListener('resize', later); setInterval(chk, 1500); chk();
  }
  W.MRKQRJemput = { open: open };
  /* Halaman yang belum simpan status suis: ambil sekali daripada pelayan, supaya butang QR tidak "hilang" */
  function suis(n) { try { if (sessionStorage.getItem('mrk_ff')) return; } catch (e) { return; } var V = W.MYRIDERKU_V81;
    if (!V || !V.featureFlags) { if (n < 10) setTimeout(function () { suis(n + 1); }, 800); return; }
    V.featureFlags().then(function (r) { try { sessionStorage.setItem('mrk_ff', JSON.stringify({ at: Date.now(), f: (r && r.data && r.data.flags) || {} })); } catch (e) {} fab(); }).catch(function () {}); }
  function start() { var n = 0; suis(0); fab(); var iv = setInterval(function () { fab(); if (++n > 15 || d.getElementById('qjBtn')) clearInterval(iv); }, 2000); }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();
})(window, document);
