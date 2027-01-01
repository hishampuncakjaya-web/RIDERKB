/* MYRIDERKU V93 — widget Chat dalam app (gaya aplikasi mesej). Memerlukan v81-callables.js (chatSend/chatFetch).
   Guna: MRChat.attach(orderId, {title}) → butang 💬 terapung + lencana mesej baharu
         MRChat.open(orderId, {title})   → buka terus panel chat
         MRChat.detach()
   Semua kawalan akses dibuat di pelayan (hanya peserta pesanan). */
(function (g) {
  if (g.MRChat) return;
  var css = '#mrc-fab{position:fixed;right:16px;bottom:calc(96px + env(safe-area-inset-bottom));z-index:3000;width:58px;height:58px;border-radius:50%;border:0;background:#D3122A;color:#fff;font-size:26px;box-shadow:0 8px 24px #d7000055;cursor:pointer}' +
    '#mrc-fab b{position:absolute;top:-3px;right:-3px;min-width:22px;height:22px;border-radius:11px;background:#D3122A;color:#1b1300;font:800 12px/22px system-ui;padding:0 5px;display:none}' +
    '#mrc{position:fixed;inset:0;z-index:3001;background:#0b1b3d99;display:none;align-items:flex-end;justify-content:center}#mrc.on{display:flex}' +
    '#mrc .sh{width:100%;max-width:560px;height:min(86vh,720px);background:#eef1f6;border-radius:22px 22px 0 0;display:flex;flex-direction:column;overflow:hidden;font:15px system-ui,-apple-system,"Segoe UI",sans-serif;color:#14213d}' +
    '#mrc .mrc-hd{background:#4A0B13!important;background-image:none!important;border-radius:0!important;box-shadow:none!important;margin:0!important;color:#fff;padding:14px 16px;display:flex;align-items:center;gap:10px;border-bottom:3px solid #D3122A}#mrc .mrc-hd b{flex:1;font-size:16px}#mrc .mrc-hd small{display:block;font-weight:400;opacity:.75;font-size:12px}' +
    '#mrc .x{background:transparent;border:0;color:#fff;font-size:24px;cursor:pointer}#mrc .ls{flex:1;overflow:auto;padding:14px 12px;display:flex;flex-direction:column;gap:6px}' +
    '#mrc .m{max-width:78%;padding:9px 12px;border-radius:16px;line-height:1.4;word-wrap:break-word;white-space:pre-wrap;box-shadow:0 1px 2px #0001}#mrc .m.me{align-self:flex-end;background:#D3122A;color:#fff;border-bottom-right-radius:4px}' +
    '#mrc .m.ot{align-self:flex-start;background:#fff;border-bottom-left-radius:4px}#mrc .m i{display:block;font-style:normal;font-size:10.5px;opacity:.7;margin-top:3px;text-align:right}#mrc .m u{display:block;text-decoration:none;font-size:11px;font-weight:800;color:#4A0B13;margin-bottom:2px}' +
    '#mrc .em{margin:auto;text-align:center;color:#5f6b7f;font-size:13px}#mrc .qr{display:flex;gap:6px;overflow:auto;padding:8px 10px 0;background:#fff}#mrc .qr button{flex:0 0 auto;border:1px solid #D3122A;background:#fffaf0;color:#5a4300;border-radius:99px;padding:7px 11px;font:600 12.5px system-ui;cursor:pointer}' +
    '#mrc .in{display:flex;gap:8px;padding:10px;background:#fff;padding-bottom:calc(10px + env(safe-area-inset-bottom))}#mrc textarea{flex:1;resize:none;border:1px solid #dde2ea;border-radius:18px;padding:10px 14px;font:inherit;max-height:110px}' +
    '#mrc .sd{width:46px;height:46px;border-radius:50%;border:0;background:#D3122A;color:#fff;font-size:19px;cursor:pointer}#mrc .sd:disabled{opacity:.4}#mrc .er{color:#D3122A;font-size:12px;padding:0 14px 6px;background:#fff}';
  var ROLE = { customer: 'Pelanggan', rider: 'Rider', vendor: 'Kedai', admin: 'Sokongan MYRIDERKU' };
  var QUICK = {
    customer: ['Saya dah tunggu di lokasi', 'Tolong telefon bila sampai', 'Letak di pondok pengawal', 'Terima kasih!', 'Di mana anda sekarang?'],
    rider: ['Saya dalam perjalanan 🛵', 'Saya dah sampai 📍', 'Lokasi tepat di mana?', 'Barang dah diambil'],
    vendor: ['Pesanan sedang disediakan 👨‍🍳', 'Pesanan dah siap ✅', 'Item habis, boleh tukar?', 'Terima kasih!'],
    admin: ['Kami sedang semak', 'Terima kasih atas maklum balas']
  };
  var st = { id: null, title: '', since: 0, msgs: {}, open: false, timer: null, unread: 0, me: null, seenAt: 0 };
  function el(t, a, h) { var e = document.createElement(t); if (a) for (var k in a) e.setAttribute(k, a[k]); if (h != null) e.innerHTML = h; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hm(t) { try { return new Date(t).toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
  var ui = null;
  function build() {
    if (ui) return ui;
    document.head.appendChild(el('style', null, css));
    var fab = el('button', { id: 'mrc-fab', type: 'button', 'aria-label': 'Chat pesanan' }, '💬<b></b>');
    var box = el('div', { id: 'mrc', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Chat' },
      '<div class="sh"><div class="mrc-hd"><b><span class="tt">Chat</span><small class="sb"></small></b><button class="x" type="button" aria-label="Tutup">×</button></div>' +
      '<div class="ls" aria-live="polite"></div><div class="qr"></div><div class="er"></div><div class="in"><textarea rows="1" maxlength="500" placeholder="Tulis mesej…" aria-label="Mesej"></textarea><button class="sd" type="button" aria-label="Hantar">➤</button></div></div>');
    document.body.appendChild(fab); document.body.appendChild(box);
    ui = { fab: fab, box: box, badge: fab.querySelector('b'), ls: box.querySelector('.ls'), qr: box.querySelector('.qr'), er: box.querySelector('.er'), ta: box.querySelector('textarea'), sd: box.querySelector('.sd'), tt: box.querySelector('.tt'), sb: box.querySelector('.sb') };
    fab.onclick = function () { open(st.id, { title: st.title }); };
    box.querySelector('.x').onclick = close;
    box.onclick = function (e) { if (e.target === box) close(); };
    ui.sd.onclick = function () { send(ui.ta.value); };
    ui.ta.onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(ui.ta.value); } };
    ui.qr.onclick = function (e) { var b = e.target.closest('button'); if (b) send(b.textContent); };
    return ui;
  }
  function render() {
    var list = Object.keys(st.msgs).map(function (k) { return st.msgs[k]; }).sort(function (a, b) { return a.at - b.at; });
    ui.ls.innerHTML = list.length ? list.map(function (m) {
      return '<div class="m ' + (m.mine ? 'me' : 'ot') + '">' + (m.mine ? '' : '<u>' + esc(ROLE[m.role] || m.role) + '</u>') + esc(m.text) + '<i>' + hm(m.at) + '</i></div>';
    }).join('') : '<div class="em">Belum ada mesej.<br>Mulakan perbualan dengan ' + esc(st.title || 'pihak pesanan') + '.</div>';
    ui.ls.scrollTop = ui.ls.scrollHeight;
    ui.qr.innerHTML = (QUICK[st.me] || []).map(function (q) { return '<button type="button">' + esc(q) + '</button>'; }).join('');
  }
  function badge() { ui.badge.textContent = st.unread > 9 ? '9+' : String(st.unread); ui.badge.style.display = st.unread ? 'block' : 'none'; }
  function poll() {
    if (!st.id || !g.MYRIDERKU_V81 || !g.MYRIDERKU_V81.chatFetch) return;
    var id = st.id;
    g.MYRIDERKU_V81.chatFetch(id, st.since).then(function (r) {
      if (id !== st.id) return; var d = r.data || {}; st.me = d.me;
      if (d.ref) ui.sb.textContent = 'Pesanan #' + d.ref + (d.closed ? ' · ditutup' : '');
      ui.ta.disabled = ui.sd.disabled = !!d.closed;
      var fresh = 0, added = 0;
      (d.messages || []).forEach(function (m) { if (!st.msgs[m.id]) { st.msgs[m.id] = m; added++; if (!m.mine && m.at > st.seenAt) fresh++; } if (m.at > st.since) st.since = m.at; });
      if (st.open) { st.seenAt = st.since; st.unread = 0; if (added || !ui.ls.children.length || !ui.qr.children.length) render(); }
      else if (fresh) { st.unread += fresh; try { navigator.vibrate && navigator.vibrate(120); } catch (e) {} }
      badge(); ui.er.textContent = '';
    }).catch(function (e) { if (st.open) ui.er.textContent = (e && e.message) || 'Sambungan chat terganggu.'; });
  }
  function schedule() { clearTimeout(st.timer); st.timer = setTimeout(function () { poll(); schedule(); }, st.open ? 3000 : 15000); }
  function send(t) {
    t = String(t || '').trim(); if (!t || !st.id) return;
    ui.sd.disabled = true;
    g.MYRIDERKU_V81.chatSend(st.id, t).then(function () { ui.ta.value = ''; poll(); })
      .catch(function (e) { ui.er.textContent = (e && e.message) || 'Mesej tidak dihantar.'; })
      .then(function () { ui.sd.disabled = false; ui.ta.focus(); });
  }
  function attach(id, o) {
    build(); if (st.id !== id) { st.id = id; st.since = 0; st.msgs = {}; st.unread = 0; st.seenAt = Date.now() - 60000; }
    st.title = (o && o.title) || st.title; ui.tt.textContent = 'Chat · ' + (st.title || 'Pesanan'); ui.fab.style.display = 'block'; badge(); poll(); schedule();
  }
  function open(id, o) { attach(id, o); st.open = true; ui.box.classList.add('on'); st.unread = 0; badge(); render(); poll(); schedule(); setTimeout(function () { ui.ta.focus(); }, 50); }
  function close() { st.open = false; ui.box.classList.remove('on'); schedule(); }
  function detach() { clearTimeout(st.timer); st.id = null; if (ui) { ui.fab.style.display = 'none'; ui.box.classList.remove('on'); } }
  g.MRChat = { attach: attach, open: open, close: close, detach: detach, _state: st };
})(window);
