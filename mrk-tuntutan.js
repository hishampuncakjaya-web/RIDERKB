/* 📋 Pusat Tuntutan MYRIDERKU (Customer / Rider / Vendor).
   MRKTuntutan.card(role, afterEl)        — kad "Tuntutan saya" (dipasang di bawah kad Hubungi Pasukan Sokongan MYRIDERKU)
   MRKTuntutan.open({role, orderId, v, ref}) — helaian: tuntutan saya + borang tuntutan baharu
   Callable `tuntutan` (pelayan menyemak pemilikan pesanan, had, SLA). Gambar bukti dimampatkan dalam telefon (≤3) dan
   dimuat naik oleh pelayan ke Cloudinary — tiada Base64 disimpan dalam pangkalan data. Tiada wang bergerak automatik. */
(function (g) {
  'use strict';
  var d = g.document, CF = null, FLAG = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var call = function (op, x) { var v = g.MYRIDERKU_V81; if (!v || !v.tuntutan) return Promise.reject(new Error('API belum dimuat')); return v.tuntutan(op, x || {}).then(function (r) { return r.data || {}; }); };
  var dt = function (t) { try { return new Date(t).toLocaleString('ms-MY', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
  var ago = function (t) { var m = Math.round((Date.now() - t) / 60000); return m < 60 ? m + ' min' : m < 1440 ? Math.round(m / 60) + ' jam' : Math.round(m / 1440) + ' hari'; };
  function flagOn() {
    if (FLAG !== null) return Promise.resolve(FLAG);
    var v = g.MYRIDERKU_V81; if (!v || !v.featureFlags) return Promise.resolve(false);
    return v.featureFlags().then(function (r) { FLAG = !!(r && r.data && r.data.flags && r.data.flags.pusatTuntutan); return FLAG; }).catch(function () { return false; });
  }
  function cats() { return CF ? Promise.resolve(CF) : call('cats').then(function (r) { CF = r; return r; }); }
  function css() {
    if (d.getElementById('tnCss')) return;
    var s = d.createElement('style'); s.id = 'tnCss';
    s.textContent = '#tn{position:fixed;inset:0;background:rgba(11,27,61,.55);z-index:99500;display:flex;align-items:flex-end;justify-content:center;font-family:Inter,system-ui,sans-serif}'
      + '#tn .sh{background:#F6F7FB;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:22px 22px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom));color:#0b1b3d}'
      + '#tn .hd{display:flex;align-items:center;gap:10px;margin-bottom:10px}#tn .hd b{flex:1;font-size:17px}#tn .x{border:0;background:#fff;border-radius:50%;width:36px;height:36px;font-size:20px;cursor:pointer}'
      + '#tn .tb{display:flex;gap:6px;margin-bottom:12px}#tn .tb button{flex:1;border:1px solid #dde2ea;background:#fff;border-radius:12px;padding:10px;font:700 13.5px Inter,system-ui;color:#0b1b3d;cursor:pointer}#tn .tb button.on{background:#4A0B13;color:#fff;border-color:#4A0B13}'
      + '#tn .c{background:#fff;border:1px solid #e6e8ef;border-radius:16px;padding:12px 14px;margin-bottom:10px}#tn label{display:block;font-weight:700;font-size:13px;margin:10px 0 4px}'
      + '#tn select,#tn input,#tn textarea{width:100%;box-sizing:border-box;border:1px solid #dde2ea;border-radius:12px;padding:11px 12px;font:15px Inter,system-ui;background:#fff;color:#0b1b3d}#tn textarea{min-height:110px;resize:vertical}'
      + '#tn .go{width:100%;border:0;border-radius:14px;padding:14px;font:800 15px Inter,system-ui;background:#D3122A;color:#fff;margin-top:12px;cursor:pointer}#tn .go:disabled{opacity:.5}'
      + '#tn .mut{color:#5f6b7f;font-size:12.5px;line-height:1.5}#tn .er{color:#D3122A;font-size:13px;margin-top:8px;font-weight:600}'
      + '#tn .st{display:inline-block;font:800 11px Inter,system-ui;border-radius:99px;padding:3px 9px;background:#EEF1F6;color:#4A0B13}#tn .st.selesai{background:#E7F6EC;color:#067647}#tn .st.ditolak,#tn .st.batal{background:#F2F4F7;color:#475467}#tn .st.perlu_info{background:#FEF0C7;color:#B54708}'
      + '#tn .row{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}#tn .row b{font-size:14.5px}#tn .m{border-left:3px solid #dde2ea;padding:4px 0 4px 10px;margin:8px 0;font-size:13.5px;white-space:pre-wrap}#tn .m.admin{border-color:#D3122A}'
      + '#tn .m small{display:block;color:#5f6b7f;font-size:11px}#tn .dec{background:#FFF7F5;border:1px solid #F7C9C2;border-radius:12px;padding:10px;margin-top:8px;font-size:13.5px}'
      + '#tn .im{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}#tn .im img{width:64px;height:64px;object-fit:cover;border-radius:10px;border:1px solid #e6e8ef}'
      + '#tn .lk{border:0;background:none;color:#D3122A;font:700 13px Inter,system-ui;padding:6px 0;cursor:pointer}';
    d.head.appendChild(s);
  }
  /* Mampatkan gambar dalam telefon (≤1280px, JPEG) supaya ≤ ~260KB. */
  function shrink(file) {
    return new Promise(function (ok, no) {
      var r = new FileReader(); r.onerror = function () { no(new Error('Gambar tidak dapat dibaca.')); };
      r.onload = function () {
        var im = new Image(); im.onerror = function () { no(new Error('Fail bukan gambar.')); };
        im.onload = function () {
          var W = 1280, s = Math.min(1, W / Math.max(im.width, im.height)), cv = d.createElement('canvas');
          cv.width = Math.round(im.width * s); cv.height = Math.round(im.height * s); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
          var q = 0.75, u = cv.toDataURL('image/jpeg', q);
          while (u.length > 340000 && q > 0.3) { q -= 0.1; u = cv.toDataURL('image/jpeg', q); }
          if (u.length > 350000) { var c2 = d.createElement('canvas'); c2.width = Math.round(cv.width / 2); c2.height = Math.round(cv.height / 2); c2.getContext('2d').drawImage(cv, 0, 0, c2.width, c2.height); u = c2.toDataURL('image/jpeg', 0.7); }
          ok(u);
        };
        im.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }
  function open(o) {
    o = o || {}; css();
    var old = d.getElementById('tn'); if (old) old.remove();
    var w = d.createElement('div'); w.id = 'tn'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', 'Pusat Tuntutan');
    w.innerHTML = '<div class="sh"><div class="hd"><span style="font-size:22px">📋</span><b>Pusat Tuntutan</b><button class="x" type="button" aria-label="Tutup">×</button></div>'
      + '<div class="tb"><button type="button" data-t="baru">➕ Buat tuntutan</button><button type="button" data-t="saya">🗂️ Tuntutan saya</button></div><div id="tnBd"><div class="c mut">Memuatkan…</div></div></div>';
    d.body.appendChild(w);
    var B = w.querySelector('#tnBd'), close = function () { w.remove(); };
    w.querySelector('.x').onclick = close; w.addEventListener('click', function (e) { if (e.target === w) close(); });
    function tab(t) {
      [].forEach.call(w.querySelectorAll('.tb button'), function (b) { b.classList.toggle('on', b.dataset.t === t); });
      if (t === 'saya') return mine(); form();
    }
    w.querySelector('.tb').onclick = function (e) { var b = e.target.closest('[data-t]'); if (b) tab(b.dataset.t); };
    function form() {
      B.innerHTML = '<div class="c mut">Memuatkan…</div>';
      cats().then(function (cf) {
        var C = cf.cats[o.role] || {}, imgs = [];
        B.innerHTML = '<div class="c"><div class="mut">Tuntutan direkod dengan nombor tiket. Pasukan Sokongan menjawab dalam <b>' + cf.sla.first + ' jam</b> dan membuat keputusan bertulis dalam <b>' + cf.sla.decide + ' jam</b>.</div>'
          + '<label for="tnC">Jenis tuntutan</label><select id="tnC"><option value="">— Pilih —</option>' + Object.keys(C).map(function (k) { return '<option value="' + k + '">' + esc(C[k]) + '</option>'; }).join('') + '</select>'
          + '<label for="tnO">No. pesanan <span class="mut" id="tnOh">(jika berkaitan)</span></label><input id="tnO" maxlength="80" placeholder="Contoh: -Nabc123…" value="' + esc(o.orderId || '') + '">'
          + (o.ref ? '<div class="mut">Pesanan #' + esc(o.ref) + '</div>' : '')
          + '<label for="tnT">Terangkan masalah</label><textarea id="tnT" maxlength="1000" placeholder="Apa yang berlaku, bila, dan apa yang anda harapkan."></textarea>'
          + '<label for="tnF">Bukti gambar (pilihan, maks 3)</label><input id="tnF" type="file" accept="image/*" multiple><div class="im" id="tnI"></div>'
          + '<div class="mut" style="margin-top:8px">Refund atau pelarasan baki (jika diluluskan) dibuat oleh Pasukan MYRIDERKU melalui sistem pembayaran rasmi.</div>'
          + '<button class="go" type="button" id="tnGo">Hantar tuntutan</button><div class="er" id="tnE"></div></div>';
        var sel = B.querySelector('#tnC');
        sel.onchange = function () { B.querySelector('#tnOh').textContent = cf.needOrder.indexOf(sel.value) >= 0 ? '(wajib)' : '(jika berkaitan)'; };
        B.querySelector('#tnF').onchange = function (e) {
          var fs = [].slice.call(e.target.files || [], 0, 3); imgs = []; B.querySelector('#tnI').innerHTML = '';
          Promise.all(fs.map(shrink)).then(function (a) { imgs = a; B.querySelector('#tnI').innerHTML = a.map(function (u) { return '<img alt="Bukti" src="' + u + '">'; }).join(''); }, function (er) { B.querySelector('#tnE').textContent = er.message; });
        };
        B.querySelector('#tnGo').onclick = function () {
          var btn = this, E = B.querySelector('#tnE'); E.textContent = ''; btn.disabled = true; btn.textContent = 'Menghantar…';
          call('hantar', { role: o.role, cat: sel.value, orderId: B.querySelector('#tnO').value.trim(), v: o.v || null, text: B.querySelector('#tnT').value, imgs: imgs })
            .then(function (r) { B.innerHTML = '<div class="c"><div style="font-size:34px">✅</div><b>Tuntutan ' + esc(r.no) + ' dihantar</b><div class="mut" style="margin-top:6px">Pasukan MYRIDERKU akan menjawab sebelum ' + esc(dt(r.dueAt)) + '. Anda akan menerima notifikasi bila status berubah.</div><button class="lk" type="button" id="tnSee">Lihat tuntutan saya ›</button></div>'; B.querySelector('#tnSee').onclick = function () { tab('saya'); }; })
            .catch(function (er) { E.textContent = (er && er.message) || 'Tuntutan tidak dihantar.'; btn.disabled = false; btn.textContent = 'Hantar tuntutan'; });
        };
      }).catch(function (er) { B.innerHTML = '<div class="c er">' + esc((er && er.message) || 'Tidak dapat dimuatkan.') + '</div>'; });
    }
    function mine() {
      B.innerHTML = '<div class="c mut">Memuatkan…</div>';
      var V = g.MYRIDERKU_V81, P = '';
      var pj = V && V.penjaga ? V.penjaga('saya', { role: o.role }).then(function (x) { return x.data || {}; }, function () { return null; }) : Promise.resolve(null);
      Promise.all([call('saya'), pj]).then(function (rr) {
        var r = rr[0], q = rr[1];
        if (q && q.list && q.list.length) P = '<div class="c" id="tnPj"><b>⏳ Permohonan dalam proses</b>' + q.list.map(function (x) {
          return '<div class="m"><b>' + esc(x.label) + '</b> · ' + esc(x.text) + '<small>Dihantar ' + esc(dt(x.since)) + ' · ' + (x.late ? '<span style="color:#B42318;font-weight:700">Melebihi tempoh biasa — Pasukan Sokongan telah dimaklumkan dan sedang mengutamakannya.</span>' : 'Dijangka selesai sebelum ' + esc(dt(x.dueAt))) + '</small></div>';
        }).join('') + '</div>';
        if (!r.list.length) { B.innerHTML = P + '<div class="c mut">Tiada tuntutan lagi.</div>'; return; }
        B.innerHTML = P + r.list.map(function (c) {
          var openSt = ['baru', 'semak', 'perlu_info'].indexOf(c.status) >= 0;
          return '<div class="c" data-id="' + esc(c.id) + '"><div class="row"><b>' + esc(c.no) + ' · ' + esc(c.catN) + '</b><span class="st ' + esc(c.status) + '">' + esc(c.statusN) + '</span></div>'
            + '<div class="mut">' + (c.ref ? 'Pesanan #' + esc(c.ref) + ' · ' : '') + 'Dihantar ' + esc(dt(c.createdAt)) + (openSt ? ' · disemak sejak ' + ago(c.createdAt) + (c.dueAt ? ' · dijangka ' + esc(dt(c.dueAt)) : '') : '') + '</div>'
            + '<div class="m">' + esc(c.text) + (c.imgs.length ? '<div class="im">' + c.imgs.map(function (u) { return '<img alt="Bukti" src="' + esc(u) + '">'; }).join('') + '</div>' : '') + '</div>'
            + c.m.map(function (m) { return '<div class="m ' + (m.from === 'admin' ? 'admin' : '') + '"><small>' + (m.from === 'admin' ? 'Pasukan MYRIDERKU' : 'Anda') + ' · ' + esc(dt(m.at)) + '</small>' + esc(m.text) + (m.imgs && m.imgs.length ? '<div class="im">' + m.imgs.map(function (u) { return '<img alt="Bukti" src="' + esc(u) + '">'; }).join('') + '</div>' : '') + '</div>'; }).join('')
            + (c.decision ? '<div class="dec"><b>Keputusan:</b> ' + esc(c.decision) + (c.liableN ? '<br><span class="mut">Pihak bertanggungjawab: ' + esc(c.liableN) + '</span>' : '') + (c.remedyN ? '<br><span class="mut">Tindakan: ' + esc(c.remedyN) + '</span>' : '') + '</div>' : '')
            + (openSt ? '<label>Tambah maklumat</label><textarea maxlength="800" data-r="1" style="min-height:70px"></textarea><div class="row"><button class="lk" type="button" data-send="1">Hantar maklumat ›</button><button class="lk" type="button" data-x="1" style="color:#5f6b7f">Batalkan tuntutan</button></div><div class="er"></div>' : '')
            + '</div>';
        }).join('');
      }).catch(function (er) { B.innerHTML = '<div class="c er">' + esc((er && er.message) || 'Tidak dapat dimuatkan.') + '</div>'; });
    }
    B.addEventListener('click', function (e) {
      var card = e.target.closest('[data-id]'); if (!card) return; var id = card.dataset.id, E = card.querySelector('.er');
      if (e.target.closest('[data-send]')) { var t = card.querySelector('[data-r]').value; call('balas', { id: id, text: t }).then(mine, function (er) { E.textContent = er.message; }); }
      if (e.target.closest('[data-x]')) { if (!g.confirm('Batalkan tuntutan ini?')) return; call('batal', { id: id }).then(mine, function (er) { E.textContent = er.message; }); }
    });
    tab(o.tab || (o.orderId ? 'baru' : 'saya'));
  }
  function card(role, after) {
    if (!after || !after.parentNode || d.getElementById('mrkTuntutan')) return;
    flagOn().then(function (on) {
      if (!on || d.getElementById('mrkTuntutan')) return;
      var c = d.createElement('div'); c.className = 'msp'; c.id = 'mrkTuntutan'; c.setAttribute('role', 'button'); c.tabIndex = 0;
      c.innerHTML = '<i>📋</i><div><strong>Pusat Tuntutan</strong><small>Tuntutan rasmi bertiket · keputusan bertulis Pasukan MYRIDERKU</small></div><u>Buka ›</u>';
      c.onclick = function () { open({ role: role }); }; c.onkeydown = function (e) { if (e.key === 'Enter') open({ role: role }); };
      after.parentNode.insertBefore(c, after.nextSibling);
    });
  }
  g.MRKTuntutan = { open: open, card: card, flagOn: flagOn };
})(window);
