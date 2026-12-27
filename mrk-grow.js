/* MYRIDERKU — Enjin Pertumbuhan P0 (paparan pelanggan): Kedai Dicari, Sokong Kedai, Cadang Kedai, carian tanpa hasil.
   Semua data datang daripada callable `grow` (pelayan). Tiada nombor rekaan: kiraan penyokong hanya ada bila pelayan
   memulangkannya (≥ ambang). Bila suis Admin TUTUP, modul ini tidak memaparkan apa-apa.
   API: MRKGrow.shop(hostEl, {query, empty})  — dipanggil oleh customer-shop selepas setiap lukisan.
        MRKGrow.claimHook()                   — vendor.html: tuntut calon (?cand=) selepas pendaftaran kedai. */
(function (g) {
  if (g.MRKGrow) return;
  var d = g.document, data = null, loading = null, missSent = {}, missT = 0, area = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var V = function () { return g.MYRIDERKU_V81; };
  var call = function (op, x) { var v = V(); if (!v || !v.grow) return Promise.reject(new Error('API belum dimuat')); return v.grow(op, x || {}).then(function (r) { return r.data || {}; }); };
  var Q = new URLSearchParams(g.location.search);
  var focus = /^-?[A-Za-z0-9_-]{6,40}$/.test(Q.get('dicari') || '') ? Q.get('dicari') : null;
  var hitSent = false;
  function hit() { if (hitSent) return; hitSent = true; var src = Q.get('src'); if (!src) return; try { if (g.sessionStorage.getItem('mg_hit_' + (focus || '') + src)) return; g.sessionStorage.setItem('mg_hit_' + (focus || '') + src, '1'); } catch (_) {} var x = { src: src }; if (focus) x.c = focus; call('hit', x).catch(function () {}); }
  var toast = function (t) { if (typeof g.toast === 'function') g.toast(t); else alert(t); };
  var errMsg = function (e) { return String((e && e.message) || 'Ralat. Cuba lagi.').replace(/^(FirebaseError:\s*)/, ''); };
  function myState() {
    try { var l = g.MRKLoc && g.MRKLoc.get(); var s = l && l.state ? String(l.state) : ''; if (/kuala lumpur/i.test(s)) return 'W.P. Kuala Lumpur'; if (/putrajaya/i.test(s)) return 'W.P. Putrajaya'; if (/labuan/i.test(s)) return 'W.P. Labuan'; if (/penang|pinang/i.test(s)) return 'Pulau Pinang'; if (/malacca|melaka/i.test(s)) return 'Melaka'; return s || null; } catch (_) { return null; }
  }
  function css() {
    if (d.getElementById('mrkGrowCss')) return;
    var s = d.createElement('style'); s.id = 'mrkGrowCss';
    s.textContent = '.mg-box{margin:16px 0;border-radius:18px;background:linear-gradient(135deg,#4A0B13,#22050A);color:#fff;padding:14px;box-shadow:0 10px 26px rgba(74,11,19,.18)}'
      + '.mg-box h3{margin:0;font-size:16.5px;font-weight:800;color:#fff!important;display:flex;gap:8px;align-items:center}.mg-box p{margin:4px 0 10px;font-size:12.5px;opacity:.85}'
      + '.mg-ar{display:flex;gap:6px;overflow-x:auto;padding-bottom:6px;scrollbar-width:none}.mg-ar button{flex:none;border:1px solid rgba(233,185,73,.45);background:transparent;color:#F4D58A;border-radius:99px;padding:5px 11px;font:inherit;font-size:12px;font-weight:700;cursor:pointer}.mg-ar button.on{background:#E9B949;color:#22050A;border-color:#E9B949}'
      + '.mg-l{display:grid;gap:8px}.mg-i{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:10px 12px;display:flex;align-items:center;gap:10px}.mg-i.fx{border-color:#E9B949;box-shadow:0 0 0 2px rgba(233,185,73,.35)}'
      + '.mg-i .t{flex:1;min-width:0}.mg-i b{display:block;font-size:14.5px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mg-i small{display:block;font-size:11.5px;color:#F4D58A}'
      + '.mg-b{border:0;border-radius:12px;min-height:38px;padding:0 12px;font:inherit;font-weight:800;font-size:13px;cursor:pointer;background:#E9B949;color:#22050A;display:inline-flex;align-items:center;gap:5px}.mg-b.on{background:#fff;color:#9B0D1B}.mg-b.gh{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.35)}'
      + '.mg-f{display:flex;gap:6px;margin-top:10px}.mg-f input{flex:1;min-width:0;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.1);color:#fff;padding:0 12px;min-height:40px;font:inherit;font-size:14px}.mg-f input::placeholder{color:rgba(255,255,255,.6)}'
      + '.mg-miss{margin:12px 0;border:1.5px dashed #D3122A;background:#FDECEE;border-radius:16px;padding:14px;color:#4A0B13}.mg-miss b{display:block;font-size:15px}.mg-miss p{margin:4px 0 10px;font-size:13px;color:#5b6678}'
      + '.mg-st{display:flex;flex-direction:column;gap:5px;margin:0 0 10px;font-size:12.5px}.mg-st span{background:rgba(255,255,255,.08);border-radius:10px;padding:6px 9px}'
      + '.mg-jp{display:block;margin-top:10px;padding:10px 12px;border-radius:12px;background:rgba(234,179,8,.16);border:1px dashed rgba(234,179,8,.6);color:#fff!important;font-size:12.5px;line-height:1.45;text-decoration:none}.mg-jp u{color:#FDE047}'
      + '.mg-miss .mg-b{background:#D3122A;color:#fff}.mg-e{font-size:12.5px;opacity:.8;padding:8px 2px}'
      + '.mg-bd{margin-top:14px;border-top:1px solid rgba(255,255,255,.15);padding-top:12px}.mg-bd h4{margin:0 0 6px;font-size:14px;color:#E9B949!important;display:flex;gap:6px;align-items:center}.mg-bd .r{font-size:11.5px;opacity:.75;margin:-2px 0 8px}'
      + '.mg-ms{display:grid;gap:8px;margin-bottom:12px}.mg-m{background:rgba(255,255,255,.07);border-radius:12px;padding:9px 11px}.mg-m b{font-size:13.5px;color:#fff}.mg-m small{float:right;color:#F4D58A!important;font-size:12px;font-weight:700}'
      + '.mg-pb{height:8px;border-radius:9px;background:rgba(255,255,255,.14);margin-top:6px;overflow:hidden}.mg-pb i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#E9B949,#F4D58A)}'
      + '.mg-rk{display:grid;gap:5px;margin-bottom:12px}.mg-rk div{display:flex;gap:8px;align-items:center;font-size:13px}.mg-rk .n{width:22px;height:22px;border-radius:50%;background:#E9B949;color:#22050A;font-weight:900;font-size:12px;display:inline-flex;align-items:center;justify-content:center;flex:none}.mg-rk .p{margin-left:auto;color:#F4D58A;font-weight:800}'
      + '.mg-ch{background:rgba(233,185,73,.15);border:1px solid rgba(233,185,73,.4);border-radius:12px;padding:8px 10px;font-size:12.5px;margin-bottom:10px}'
      + '.mg-ov{position:fixed;inset:0;z-index:9999;background:rgba(34,5,10,.7);display:flex;align-items:center;justify-content:center;padding:16px}.mg-cd{background:#fff;border-radius:18px;padding:14px;max-width:380px;width:100%;text-align:center}.mg-cd img{width:100%;border-radius:12px}.mg-cd .mg-r2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.mg-cd a,.mg-cd button{min-height:44px;border-radius:12px;border:0;font:inherit;font-weight:800;display:flex;align-items:center;justify-content:center;text-decoration:none;cursor:pointer}.mg-cd .p1{background:#D3122A;color:#fff}.mg-cd .p2{background:#F6F2EE;color:#4A0B13}';
    d.head.appendChild(s);
  }
  function load(force) {
    if (data && !force) return Promise.resolve(data);
    if (loading && !force) return loading;
    var x = {}; if (area) x.area = area; if (focus) x.c = focus;
    loading = call('list', x).then(function (r) { data = r; if (!area && r.area) area = r.area; return r; }, function () { data = { on: false, items: [] }; return data; });
    return loading;
  }
  function member() {
    var a; try { a = (g.firebase && g.firebase.app().auth()); } catch (_) { a = null; }
    var u = a && a.currentUser;
    if (g.MRAuth && (!u || !g.MRAuth.isMember(u))) return g.MRAuth.open({});
    return Promise.resolve(u);
  }
  function shareUrl(c, src) { return g.location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + '/customer-shop.html?dicari=' + encodeURIComponent(c) + '&src=' + src; }
  /* ---------- P1: Misi Kawasan & Battle mingguan (data sebenar daripada pelayan) ---------- */
  var boards = {};
  function board(a) { var k = a || '*'; if (boards[k]) return boards[k]; return (boards[k] = call('board', a ? { area: a } : {}).catch(function () { return { on: false }; })); }
  function drawBoard(bx, b) {
    if (!b || !b.on) { bx.remove(); return; }
    var lbl = function (x) { return esc(x.pc + (x.town ? ' ' + x.town : '')); }, h = '';
    if (b.champion) h += '<div class="mg-ch">🏆 Juara minggu lepas: <b>' + lbl(b.champion) + '</b> (' + b.champion.n + ' mata)</div>';
    if (b.missions && b.missions.length) h += '<h4>🎯 Misi Kawasan</h4><div class="r">Kedai yang dicari di setiap poskod — berapa yang sudah aktif di MYRIDERKU.</div><div class="mg-ms">'
      + b.missions.slice(0, 6).map(function (m) { var pct = Math.round(100 * m.aktif / m.total); return '<div class="mg-m"><b>' + lbl(m) + '</b><small>' + m.aktif + '/' + m.total + ' aktif</small><div class="mg-pb"><i style="width:' + Math.max(pct, 3) + '%"></i></div></div>'; }).join('') + '</div>';
    if (b.battle && b.battle.length) h += '<h4>⚔️ Battle Kawasan minggu ini</h4><div class="r">+' + b.rules.activate + ' mata setiap kedai diaktifkan · +1 setiap pesanan selesai di kedai itu</div><div class="mg-rk">'
      + b.battle.slice(0, 5).map(function (x, i) { return '<div><span class="n">' + (i + 1) + '</span>' + lbl(x) + '<span class="p">' + x.n + '</span></div>'; }).join('') + '</div>';
    if (b.scouts && b.scouts.length) h += '<h4>🧭 Penggerak terbaik</h4><div class="mg-rk">'
      + b.scouts.slice(0, 3).map(function (x, i) { return '<div><span class="n">' + (i + 1) + '</span>' + esc(x.n) + ' <small style="opacity:.7">(' + (x.role === 'vendor' ? 'Vendor' : 'Rider') + ')</small><span class="p">' + x.all + ' kedai aktif</span></div>'; }).join('') + '</div>';
    if (!h) h = '<div class="mg-e">🎯 <b>Misi Kawasan</b> bermula bila 2 kedai dalam poskod anda diluluskan. Ajak jiran sokong — taman yang paling cepat bersatu, paling cepat dapat kedai baharu!</div>';
    bx.innerHTML = h;
  }
  /* ---------- P1: Kad Kongsi episod (gambar dijana dalam telefon; angka sebenar sahaja) ---------- */
  function episode(it) {
    if (it.status === 'aktif') return ['EPISOD 4/4', 'KINI AKTIF di MYRIDERKU! 🎉', 'Terima kasih semua penyokong'];
    if (it.status === 'mendaftar') return ['EPISOD 3/4', 'Hampir! Kedai sedang mendaftar', 'Sikit lagi boleh pesan terus'];
    if (it.supporters) return ['EPISOD 2/4', it.supporters + ' orang sudah menyokong', 'Jom cukupkan sokongan kawasan kita'];
    return ['EPISOD 1/4', 'Kedai ini sedang dicari!', 'Pelanggan mahu pesan dari sini'];
  }
  function wrap(cx, t, maxW) { var w = String(t).split(/\s+/), lines = [], cur = ''; w.forEach(function (x) { var n = cur ? cur + ' ' + x : x; if (cx.measureText(n).width > maxW && cur) { lines.push(cur); cur = x; } else cur = n; }); if (cur) lines.push(cur); return lines.slice(0, 3); }
  function makeCard(it) {
    var W = 1080, H = 1350, cv = d.createElement('canvas'); cv.width = W; cv.height = H; var cx = cv.getContext('2d'), ep = episode(it);
    var g1 = cx.createLinearGradient(0, 0, W, H); g1.addColorStop(0, '#6B0F1B'); g1.addColorStop(1, '#22050A'); cx.fillStyle = g1; cx.fillRect(0, 0, W, H);
    cx.fillStyle = 'rgba(233,185,73,.12)'; cx.beginPath(); cx.arc(W - 120, 140, 320, 0, 7); cx.fill();
    var F = 'Inter,system-ui,sans-serif';
    cx.fillStyle = '#E9B949'; cx.font = '800 44px ' + F; cx.fillText('MYRIDERKU', 80, 130);
    cx.fillStyle = 'rgba(255,255,255,.75)'; cx.font = '700 34px ' + F; cx.fillText('KEDAI DICARI · ' + ep[0], 80, 190);
    cx.fillStyle = '#fff'; cx.font = '900 96px ' + F; var y = 420; wrap(cx, it.name, W - 160).forEach(function (l) { cx.fillText(l, 80, y); y += 110; });
    cx.fillStyle = '#F4D58A'; cx.font = '700 40px ' + F; cx.fillText((it.pc ? it.pc + (it.town ? ' ' + it.town : '') + ' · ' : '') + it.area, 80, y + 10);
    cx.fillStyle = '#E9B949'; if (cx.roundRect) { cx.beginPath(); cx.roundRect(80, y + 80, W - 160, 230, 36); cx.fill(); } else cx.fillRect(80, y + 80, W - 160, 230);
    cx.fillStyle = '#22050A'; cx.font = '900 62px ' + F; wrap(cx, ep[1], W - 240).slice(0, 2).forEach(function (l, i) { cx.fillText(l, 120, y + 170 + i * 72); });
    cx.font = '600 36px ' + F; cx.fillText(ep[2], 120, y + 285);
    cx.fillStyle = '#fff'; cx.font = '800 46px ' + F; cx.fillText('Sokong di MYRIDERKU', 80, H - 150);
    cx.fillStyle = 'rgba(255,255,255,.7)'; cx.font = '600 32px ' + F; cx.fillText(g.location.host + ' · Kedai Dicari', 80, H - 95);
    return cv;
  }
  function shareCard(it) {
    var cv = makeCard(it), url = shareUrl(it.id, 'kad'), text = episode(it)[1] + ' — ' + it.name + '. Sokong di MYRIDERKU: ' + url;
    cv.toBlob(function (b) {
      var f = null; try { f = new File([b], 'myriderku-kedai-dicari.png', { type: 'image/png' }); } catch (_) {}
      if (f && g.navigator.canShare && g.navigator.canShare({ files: [f] })) return g.navigator.share({ files: [f], text: text }).catch(function () {});
      var ov = d.createElement('div'); ov.className = 'mg-ov'; var u = cv.toDataURL('image/png');
      ov.innerHTML = '<div class="mg-cd"><img alt="Kad Kedai Dicari" src="' + u + '"><div class="mg-r2"><a class="p1" download="myriderku-kedai-dicari.png" href="' + u + '">Muat turun</a><a class="p1" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(text) + '">WhatsApp</a></div><div class="mg-r2" style="grid-template-columns:1fr"><button type="button" class="p2">Tutup</button></div></div>';
      ov.onclick = function (e) { if (e.target === ov || e.target.closest('button')) ov.remove(); }; d.body.appendChild(ov);
    }, 'image/png');
  }
  function share(it) {
    if (data && data.kad) return shareCard(it);
    var text = (g.MRKCopy ? g.MRKCopy.make('dicari', { nama: it.name }).text : 'Jom sokong ' + it.name + ' supaya boleh dipesan di MYRIDERKU!') + (it.supporters ? ' (Sudah ' + it.supporters + ' orang menyokong.)' : '');
    var url = shareUrl(it.id, 'wa');
    if (g.navigator.share) return g.navigator.share({ title: 'Kedai Dicari — MYRIDERKU', text: text, url: shareUrl(it.id, 'kongsi') }).catch(function () {});
    g.open('https://wa.me/?text=' + encodeURIComponent(text + ' ' + url), '_blank', 'noopener');
  }
  function item(it) {
    return '<div class="mg-i' + (it.id === focus ? ' fx' : '') + '" data-gid="' + esc(it.id) + '"><div class="t"><b>' + esc(it.name) + '</b><small>' + esc(it.catN) + ' · ' + esc(it.pc ? it.pc + (it.town ? ' ' + it.town : '') : it.area)
      + (it.scoutN ? ' · dijumpai ' + esc(it.scoutN) : '')
      + (it.supporters ? ' · ' + it.supporters + ' penyokong' : '') + (it.status === 'mendaftar' ? ' · sedang mendaftar' : it.status === 'dijemput' ? ' · telah dijemput' : '') + '</small></div>'
      + (data.sokong ? '<button type="button" class="mg-b' + (it.mine ? ' on' : '') + '" data-gs="' + esc(it.id) + '">' + (it.mine ? '✓ Disokong' : '♥ Sokong') + '</button>' : '')
      + '<button type="button" class="mg-b gh" data-gk="' + esc(it.id) + '" aria-label="Kongsi">↗</button></div>';
  }
  function render(el) {
    var r = data; if (!r || !r.on) { el.innerHTML = ''; el.hidden = true; return; }
    el.hidden = false;
    var items = r.items || []; if (r.one && !items.some(function (x) { return x.id === r.one.id; })) items = [r.one].concat(items);
    var states = ['Semua'].concat(r.states || []);
    el.innerHTML = '<div class="mg-box"><h3>😋 Kedai kegemaran anda belum ada di sini?</h3>'
      + '<p>Penat keluar beratur, atau tak pasti kedai itu buka hari ini? <b>Bawa kedai itu masuk ke MYRIDERKU</b> — pesan dari rumah, rider hantar terus ke pintu.</p>'
      + '<div class="mg-st"><span>1️⃣ <b>Cadang</b> nama kedai</span><span>2️⃣ <b>Sokong</b> & kongsi kepada kawan</span><span>3️⃣ Paling banyak sokongan <b>dijemput dahulu</b></span></div>'
      + '<div class="mg-ar">' + states.map(function (s) { var on = (s === 'Semua' && !area) || s === area; return '<button type="button" data-ga="' + esc(s) + '" class="' + (on ? 'on' : '') + '">' + esc(s.replace('W.P. ', '')) + '</button>'; }).join('') + '</div>'
      + (items.length ? '<div class="mg-l">' + items.slice(0, 12).map(item).join('') + '</div>' : '<div class="mg-e">🏁 Belum ada sesiapa mencadangkan kedai untuk ' + esc(area ? area.replace('W.P. ', '') : 'kawasan ini') + '. <b>Jadilah yang pertama</b> — kedai yang anda cadangkan boleh menjadi kedai pertama di sini!</div>')
      + (r.kawasan ? '<div class="mg-bd" id="mgBoard"></div>' : '')
      + (r.sokong ? '<form class="mg-f" data-gf="1"><input name="n" maxlength="60" placeholder="Nama kedai, cth. Nasi Kerabu Kak Yah" aria-label="Nama kedai"><button class="mg-b" type="submit">Cadang ›</button></form>'
      + '<a class="mg-jp" href="pembimbing.html">🤝 <b>Kenal pemilik kedai?</b> Jemput terus dengan pautan Affiliate anda — bila kedai itu mendaftar dan menerima pesanan, anda dapat ganjaran Affiliate (selepas disahkan). <u>Dapatkan pautan saya ›</u></a>' : '')
      + '</div>';
    el.onclick = function (e) {
      var a = e.target.closest('[data-ga]'); if (a) { area = a.dataset.ga === 'Semua' ? null : a.dataset.ga; load(true).then(function () { render(el); }); return; }
      var s = e.target.closest('[data-gs]'); if (s) { var it = items.find(function (x) { return x.id === s.dataset.gs; }); support(it, el, s); return; }
      var k = e.target.closest('[data-gk]'); if (k) { var it2 = items.find(function (x) { return x.id === k.dataset.gk; }); if (it2) share(it2); }
    };
    var f = el.querySelector('[data-gf]'); if (f) f.onsubmit = function (e) { e.preventDefault(); suggest(f.n.value, f.querySelector('button')); };
    if (r.kawasan) board(area).then(function (b) { var bx = el.querySelector('#mgBoard'); if (bx) drawBoard(bx, b); });
    if (focus && !render.scrolled) { render.scrolled = 1; var fx = el.querySelector('.mg-i.fx'); if (fx) setTimeout(function () { fx.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 300); }
  }
  function support(it, el, btn) {
    if (!it) return; btn.disabled = true;
    member().then(function (u) {
      if (!u) throw new Error('Sila log masuk dahulu.');
      return call('support', { c: it.id, on: !it.mine });
    }).then(function (r) { it.mine = !!r.on; it.supporters = r.supporters || null; toast(r.on ? 'Terima kasih! Kongsi supaya lebih ramai menyokong.' : 'Sokongan ditarik balik.'); render(el); if (r.on) share(it); })
      .catch(function (e) { btn.disabled = false; if (e && /batal|cancel/i.test(e.message || '')) return; toast(errMsg(e)); });
  }
  function suggest(name, btn) {
    name = String(name || '').trim(); if (name.length < 3) return toast('Tulis nama kedai (sekurang-kurangnya 3 huruf).');
    if (btn) btn.disabled = true;
    member().then(function (u) {
      if (!u) throw new Error('Sila log masuk dahulu.');
      var st = area || myState(); return call('suggest', { name: name, area: st || 'Lain-lain', cat: 'lain' });
    }).then(function (r) { toast(r.review ? 'Terima kasih! Cadangan dihantar untuk semakan Pasukan MYRIDERKU.' : 'Kedai ini sudah dalam senarai — sokongan anda direkodkan.'); load(true).then(function () { var el = d.getElementById('mrkGrow'); if (el) render(el); }); })
      .catch(function (e) { if (e && /batal|cancel/i.test(e.message || '')) return; toast(errMsg(e)); })
      .then(function () { if (btn) btn.disabled = false; });
  }
  function missBox(host, q) {
    var box = d.createElement('div'); box.className = 'mg-miss';
    box.innerHTML = '<b>“' + esc(q) + '” belum ada di MYRIDERKU</b><p>Carian ini direkodkan (tanpa maklumat peribadi) supaya kami boleh menjemput kedai yang paling dicari di kawasan anda.</p>'
      + (data && data.sokong ? '<button type="button" class="mg-b">+ Cadangkan "' + esc(q.slice(0, 30)) + '"</button>' : '');
    var b = box.querySelector('button'); if (b) b.onclick = function () { suggest(q, b); };
    host.appendChild(box);
    clearTimeout(missT);
    missT = setTimeout(function () {   // hanya selepas pengguna berhenti menaip; sekali bagi setiap carian
      var k = q.toLowerCase(); if (missSent[k]) return; missSent[k] = 1;
      call('logMiss', { q: q, area: area || myState() || 'Lain-lain' }).catch(function () {});
    }, 1500);
  }
  /** customer-shop: tambah bahagian Kedai Dicari (laman utama) atau kotak "belum ada" (carian tanpa hasil). */
  function shop(host, o) {
    if (!host) return; o = o || {}; css();
    var q = String(o.query || '').trim();
    load().then(function (r) {
      if (!r || !r.on || !host.isConnected) return;
      hit();
      if (q) { if (o.empty && q.length >= 3 && !host.querySelector('.mg-miss')) missBox(host, q); return; }
      var el = d.getElementById('mrkGrow');
      if (!el || !host.contains(el)) { el = d.createElement('div'); el.id = 'mrkGrow'; host.appendChild(el); }
      render(el);
    });
  }
  /** vendor.html: simpan ?cand= dan tuntut selepas akaun Vendor wujud (pelayan menyemak semua syarat). */
  function claimHook() {
    try {
      var c = Q.get('cand'); if (c && /^-?[A-Za-z0-9_-]{6,40}$/.test(c)) g.localStorage.setItem('mrk_cand', c);
      var go = function () {
        var app; try { app = g.MYRIDERKU_ROLE ? g.firebase.app(g.MYRIDERKU_ROLE) : (function () { try { return g.firebase.app('vendor'); } catch (_) { return g.firebase.app(); } })(); } catch (_) { return; }
        if (!app.auth) return;
        var tries = 0, timer = null;
        var attempt = function () {
          var u = app.auth().currentUser, cid = g.localStorage.getItem('mrk_cand');
          if (!cid) { clearInterval(timer); return; } if (!u || ++tries > 30) return;
          call('claim', { c: cid }).then(function (r) { if (r.ok && !r.skipped) { g.localStorage.removeItem('mrk_cand'); toast('Terima kasih kerana menyertai MYRIDERKU! Pelanggan yang menyokong kedai anda akan dimaklumkan selepas kedai diluluskan.'); } })
            .catch(function (e) { var k = String(e && e.code || ''); if (/already-exists|invalid-argument|permission-denied/.test(k) || /tidak lagi sah/.test(e.message || '')) g.localStorage.removeItem('mrk_cand'); });
        };
        app.auth().onAuthStateChanged(function (u) { if (u && g.localStorage.getItem('mrk_cand')) { attempt(); if (!timer) timer = setInterval(attempt, 45000); } });   // cuba semula selepas borang pendaftaran kedai dihantar
      };
      if (d.readyState === 'complete') setTimeout(go, 0); else g.addEventListener('load', go);   // tunggu app Firebase peranan dimulakan
    } catch (_) {}
  }
  g.MRKGrow = { shop: shop, claimHook: claimHook, call: call, myState: myState, esc: esc, board: board, drawBoard: drawBoard, css: css };
})(window);
