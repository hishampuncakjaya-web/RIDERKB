/* Chat Sokongan MYRIDERKU dalam app (Rider / Vendor / Customer ↔ Admin).
   MRKSokongan.start(role, anchorEl) — kad "Hubungi Pasukan Sokongan MYRIDERKU" di atas anchorEl + helaian chat.
   Semua perbualan direkod di pelayan (callable `support`); tiada nombor peribadi Admin digunakan.
   Kos rendah: semak mesej baharu setiap 2 minit hanya bila app kelihatan; setiap 4 saat hanya semasa chat dibuka.
   Pautan ?sokongan=1 (daripada notifikasi push) membuka chat terus. */
(function (g) {
  'use strict';
  var d = g.document, S = { role: null, open: false, since: 0, msgs: {}, t: null, unread: 0, card: null, ui: null, openedAt: 0 };
  /* Bunyi "Mesej & hebahan MYRIDERKU" (mrk-sound.js) — hanya bila ada balasan BAHARU daripada Admin. */
  function ding(n) { try { if (g.RKB && g.RKB.beep) g.RKB.beep({ kind: 'msg', title: '💬 Balasan daripada Pasukan MYRIDERKU', body: n > 1 ? n + ' mesej baharu' : 'Buka Chat untuk membaca', tag: 'sokongan' }); } catch (_) {} }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var call = function (op, x) { var v = g.MYRIDERKU_V81; if (!v || !v.support) return Promise.reject(new Error('API belum dimuat')); var o = x || {}; o.as = S.role; return v.support(op, o).then(function (r) { return r.data || {}; }); };
  var hm = function (t) { try { var x = new Date(t), n = new Date(); return (x.toDateString() === n.toDateString() ? '' : x.toLocaleDateString('ms-MY', { day: 'numeric', month: 'short' }) + ' ') + x.toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
  var QUICK = {
    rider: ['Saya ada masalah dengan pesanan', 'Soal wallet / pengeluaran', 'Akaun saya belum diluluskan', 'Aplikasi ada ralat'],
    vendor: ['Saya ada masalah dengan pesanan', 'Soal bayaran kedai', 'Bantuan tambah produk', 'Akaun kedai saya'],
    customer: ['Pesanan saya bermasalah', 'Soal bayaran / refund', 'Rider belum sampai', 'Cadangan untuk MYRIDERKU']
  };
  function css() {
    if (d.getElementById('msgCss')) return;
    var s = d.createElement('style'); s.id = 'msgCss';
    s.textContent = '.msp{margin:12px 0;display:flex;align-items:center;gap:12px;border-radius:18px;padding:12px 14px;background:#fff;border:1px solid #e6e8ef;box-shadow:0 6px 18px rgba(11,27,61,.06);cursor:pointer;font-family:Inter,system-ui,sans-serif}'
      + '.msp i{font-style:normal;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:#4A0B13;color:#fff;font-size:21px;flex:0 0 auto;position:relative}'
      + '.msp i b{position:absolute;top:-6px;right:-6px;min-width:20px;height:20px;border-radius:10px;background:#D3122A;color:#fff;font:800 11px/20px system-ui;padding:0 5px;display:none;border:2px solid #fff}'
      + '.msp div{flex:1;min-width:0}.msp strong{display:block;font:800 14.5px/1.3 Inter,system-ui,sans-serif;color:#0b1b3d!important}.msp small{display:block;font:500 12.5px/1.4 Inter,system-ui,sans-serif;color:#5f6b7f!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.msp u{text-decoration:none;font:800 13px Inter,system-ui;color:#D3122A!important}'
      + '#mrs{position:fixed;inset:0;z-index:3002;background:#0b1b3d99;display:none;align-items:flex-end;justify-content:center}#mrs.on{display:flex}'
      + '#mrs .sh{width:100%;max-width:560px;height:min(88vh,720px);background:#eef1f6;border-radius:22px 22px 0 0;display:flex;flex-direction:column;overflow:hidden;font:15px Inter,system-ui,sans-serif}'
      + '#mrs .hd{background:#4A0B13;color:#fff;padding:14px 16px;display:flex;align-items:center;gap:10px}#mrs .hd b{flex:1;display:block;font-weight:800}#mrs .hd small{display:block;font-weight:500;font-size:12px;opacity:.8}'
      + '#mrs .x{background:transparent;border:0;color:#fff;font-size:26px;cursor:pointer;line-height:1}#mrs .ls{flex:1;overflow:auto;padding:14px 12px;display:flex;flex-direction:column;gap:6px}'
      + '#mrs .m{max-width:80%;padding:9px 12px;border-radius:16px;line-height:1.45;overflow-wrap:anywhere;white-space:pre-wrap;box-shadow:0 1px 2px #0001}'
      + '#mrs .m.me{align-self:flex-end;background:#D3122A;color:#fff;border-bottom-right-radius:4px}#mrs .m.ot{align-self:flex-start;background:#fff;color:#0b1b3d;border-bottom-left-radius:4px}'
      + '#mrs .m u{display:block;text-decoration:none;font-size:11px;font-weight:800;color:#4A0B13;margin-bottom:2px}#mrs .m em{display:block;font-style:normal;font-size:10.5px;opacity:.7;margin-top:3px;text-align:right}'
      + '#mrs .em{margin:auto;text-align:center;color:#5f6b7f;font-size:13.5px;line-height:1.5;padding:0 18px}#mrs .qr{display:flex;gap:6px;overflow:auto;padding:8px 10px 0;background:#fff}'
      + '#mrs .qr button{flex:0 0 auto;border:1px solid #dde2ea;background:#fff;color:#0b1b3d;border-radius:16px;padding:7px 12px;font:600 12.5px Inter,system-ui;cursor:pointer}'
      + '#mrs .er{color:#D3122A;font-size:12px;padding:0 12px;background:#fff}#mrs .in{display:flex;gap:8px;padding:10px;background:#fff;padding-bottom:calc(10px + env(safe-area-inset-bottom))}'
      + '#mrs textarea{flex:1;resize:none;border:1px solid #dde2ea;border-radius:18px;padding:11px 14px;font:15px Inter,system-ui;max-height:120px}'
      + '#mrs .sd{width:46px;height:46px;border-radius:50%;border:0;background:#D3122A;color:#fff;font-size:19px;cursor:pointer}#mrs .sd:disabled{opacity:.4}';
    d.head.appendChild(s);
  }
  function build() {
    if (S.ui) return S.ui;
    var box = d.createElement('div'); box.id = 'mrs'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Chat dengan Pasukan Sokongan');
    box.innerHTML = '<div class="sh"><div class="hd"><span style="font-size:22px">🛟</span><b>Sokongan MYRIDERKU<small>Pasukan MYRIDERKU akan membalas secepat mungkin · perbualan direkod</small></b><button class="x" type="button" aria-label="Tutup">×</button></div>'
      + '<div class="ls" aria-live="polite"></div><div class="qr"></div><div class="er"></div>'
      + '<div class="in"><textarea rows="1" maxlength="500" placeholder="Tulis mesej kepada Pasukan MYRIDERKU…" aria-label="Mesej"></textarea><button class="sd" type="button" aria-label="Hantar">➤</button></div></div>';
    d.body.appendChild(box);
    var ui = { box: box, ls: box.querySelector('.ls'), qr: box.querySelector('.qr'), er: box.querySelector('.er'), ta: box.querySelector('textarea'), sd: box.querySelector('.sd') };
    box.querySelector('.x').onclick = close;
    box.onclick = function (e) { if (e.target === box) close(); };
    ui.sd.onclick = function () { send(ui.ta.value); };
    ui.ta.onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(ui.ta.value); } };
    ui.qr.onclick = function (e) { var b = e.target.closest('button'); if (b) { ui.ta.value = b.textContent + ': '; ui.ta.focus(); } };
    S.ui = ui; return ui;
  }
  function render() {
    var ui = S.ui, list = Object.keys(S.msgs).map(function (k) { return S.msgs[k]; }).sort(function (a, b) { return a.at - b.at; });
    ui.ls.innerHTML = list.length ? list.map(function (m) {
      var me = m.from === 'user';
      return '<div class="m ' + (me ? 'me' : 'ot') + '">' + (me ? '' : '<u>Pasukan Sokongan MYRIDERKU</u>') + esc(m.text) + '<em>' + esc(hm(m.at)) + '</em></div>';
    }).join('') : '<div class="em">👋 Salam! Ada soalan atau masalah?<br>Tulis mesej di bawah — Pasukan Sokongan MYRIDERKU akan membalas di sini.</div>';
    ui.qr.style.display = list.length ? 'none' : 'flex';
    ui.qr.innerHTML = (QUICK[S.role] || []).map(function (q) { return '<button type="button">' + esc(q) + '</button>'; }).join('');
    ui.ls.scrollTop = ui.ls.scrollHeight;
  }
  function badge() {
    if (!S.card) return; var b = S.card.querySelector('i b');
    b.textContent = S.unread > 9 ? '9+' : String(S.unread); b.style.display = S.unread ? 'block' : 'none';
    S.card.querySelector('small').textContent = S.unread ? 'Ada balasan baharu daripada Pasukan Sokongan' : 'Tanya apa-apa — perbualan direkod & selamat';
  }
  function fetchNew() {
    return call('fetch', { since: S.since }).then(function (r) {
      var added = 0;
      var fresh = 0;
      (r.messages || []).forEach(function (m) { if (!S.msgs[m.id]) { S.msgs[m.id] = m; added++; if (m.from !== 'user' && m.at > S.openedAt) fresh++; } if (m.at > S.since) S.since = m.at; });
      if (fresh) ding(fresh);
      S.unread = 0; badge(); if (added || !S.ui.ls.children.length) render(); S.ui.er.textContent = '';
    }).catch(function (e) { S.ui.er.textContent = (e && e.message) || 'Sambungan terganggu.'; });
  }
  function peek() {
    if (S.open || d.hidden) return;
    call('peek').then(function (r) { var n = Number(r.unread) || 0; if (n > S.unread) ding(n - S.unread); S.unread = n; badge(); }).catch(function () {});
  }
  function loop() {
    clearTimeout(S.t);
    S.t = setTimeout(function () { (S.open ? fetchNew() : Promise.resolve(peek())).then(loop, loop); }, S.open ? 4000 : 120000);
  }
  function send(t) {
    t = String(t || '').trim(); if (!t) return; var ui = S.ui; ui.sd.disabled = true;
    call('send', { text: t }).then(function () { ui.ta.value = ''; return fetchNew(); })
      .catch(function (e) { ui.er.textContent = (e && e.message) || 'Mesej tidak dihantar.'; })
      .then(function () { ui.sd.disabled = false; ui.ta.focus(); });
  }
  function open() { css(); build(); if (!S.openedAt) S.openedAt = Date.now(); S.open = true; S.ui.box.classList.add('on'); render(); fetchNew(); loop(); setTimeout(function () { S.ui.ta.focus(); }, 60); }
  function close() { S.open = false; if (S.ui) S.ui.box.classList.remove('on'); loop(); }
  function authOf(role) {
    try { if (g.firebase && g.firebase.apps && g.firebase.apps.some(function (x) { return x.name === role; })) return g.firebase.app(role).auth(); } catch (_) {}
    try { if (g.RKB && g.RKB.auth) return g.RKB.auth; } catch (_) {}
    try { return g.firebase.auth(); } catch (_) { return null; }
  }
  function mount(anchor) {
    css();
    var c = d.createElement('div'); c.className = 'msp'; c.id = 'mrkSokongan'; c.setAttribute('role', 'button'); c.tabIndex = 0;
    c.innerHTML = '<i>💬<b></b></i><div><strong>Hubungi Pasukan Sokongan MYRIDERKU</strong><small></small></div><u>Chat ›</u>';
    c.onclick = open; c.onkeydown = function (e) { if (e.key === 'Enter') open(); };
    anchor.parentNode.insertBefore(c, anchor); S.card = c; badge(); try { if (g.MRKTuntutan) g.MRKTuntutan.card(S.role, c); } catch (_) {}   // Pusat Tuntutan (suis pusatTuntutan)
    d.addEventListener('visibilitychange', function () { if (!d.hidden) peek(); });
    peek(); loop();
    try { if (/[?&]sokongan=1/.test(location.search)) open(); } catch (_) {}
  }
  function start(role, anchor) {
    if (!anchor || !anchor.parentNode || S.role) return; S.role = role;
    var a = authOf(role);
    if (a && !a.currentUser) { var off = a.onAuthStateChanged(function (u) { if (!u) return; try { off(); } catch (_) {} mount(anchor); }); return; }
    mount(anchor);
  }
  g.MRKSokongan = { start: start, open: function () { if (S.role) open(); } };
})(window);
