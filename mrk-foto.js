/* MYRIDERKU — 📸 Foto Profil (frontend kongsi): foto gaya pasport Rider & logo kedai Vendor, seperti app antarabangsa.
   • MRKFoto.app('rider'|'vendor')  — dalam app Rider / Vendor: papar foto/logo di header, borang muat naik berpanduan, status semakan.
   • MRKFoto.jejak(orderId, o, el)  — halaman jejak pelanggan: papar foto Rider yang DILULUSKAN (melalui pelayan).
   Bergantung pada suis fotoProfil (lalai MATI) — bila MATI, tiada apa dipaparkan. Gambar dimampatkan di peranti (≤ 600px, JPEG),
   dimuat naik ke Cloudinary oleh pelayan. Tiada Base64 disimpan dalam RTDB. */
(function () {
  'use strict';
  var V = function () { return window.MYRIDERKU_V81; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var css = function () {
    if (document.getElementById('mfCss')) return;
    var s = document.createElement('style'); s.id = 'mfCss';
    s.textContent = 'html body.role-vendor header.hd h1#shopT.mf-ada:before,html body.role-rider .hd h1.mf-ada:before{background-image:var(--mf-img)!important;background-size:cover!important;background-position:center!important}'
      + 'html body .hd h1.mf-klik{cursor:pointer}'
      + 'html.mf-r .ros-hd .id{position:relative;padding-left:54px;cursor:pointer;min-height:46px}'
      + 'html.mf-r .ros-hd .id:before{content:"";position:absolute;left:0;top:50%;transform:translateY(-50%);width:44px;height:44px;border-radius:50%;background:var(--mf-img) center/cover no-repeat,#1f2937;border:2px solid #22C55E;box-shadow:0 0 0 3px rgba(34,197,94,.18)}'
      + '#mfSheet{position:fixed;inset:0;z-index:100000;background:rgba(15,23,42,.6);display:flex;align-items:flex-end;justify-content:center}'
      + '#mfSheet .bx{background:#fff;color:#101828;width:100%;max-width:520px;max-height:92vh;overflow:auto;border-radius:22px 22px 0 0;padding:16px 16px 22px}'
      + '#mfSheet h3{margin:0;font-size:18px;font-weight:800}#mfSheet .mut{color:#667085;font-size:13px;line-height:1.5}'
      + '#mfSheet .pv{width:148px;height:148px;margin:14px auto;border-radius:50%;background:#F2F4F7 center/cover no-repeat;border:3px solid #E4E7EC;display:flex;align-items:center;justify-content:center;font-size:52px}'
      + '#mfSheet .pv.sq{border-radius:24px}#mfSheet ul{margin:8px 0;padding-left:18px;font-size:13px;line-height:1.6;color:#344054}'
      + '#mfSheet .st{padding:9px 12px;border-radius:12px;font-size:13px;font-weight:600;margin:8px 0}'
      + '#mfSheet .st.w{background:#FFFAEB;color:#B54708}#mfSheet .st.ok{background:#ECFDF3;color:#067647}#mfSheet .st.no{background:#FEF3F2;color:#B42318}'
      + '#mfSheet .b{display:block;width:100%;border:0;border-radius:14px;padding:13px;font-weight:800;font-size:15px;margin-top:8px;cursor:pointer}'
      + '#mfSheet .b1{background:linear-gradient(135deg,#DC2626,#F97316);color:#fff}#mfSheet .b2{background:#F2F4F7;color:#101828}#mfSheet .b:disabled{opacity:.55}'
      + '#mfAjak{position:fixed;left:12px;right:12px;bottom:84px;z-index:9000;background:#fff;color:#101828;border-radius:16px;padding:12px 12px 12px 14px;box-shadow:0 10px 30px rgba(16,24,40,.25);display:flex;gap:10px;align-items:center;font-size:13px;line-height:1.4}'
      + '#mfAjak b{display:block;font-size:14px;line-height:1.3}@media(max-width:480px){#mfAjak .ds{display:none}}#mfAjak .go{flex:none;border:0;border-radius:12px;background:#DC2626;color:#fff;font-weight:800;padding:9px 12px}#mfAjak .x{flex:none;border:0;background:none;font-size:18px;color:#98A2B3;padding:4px}'
      + '.mf-jejak{display:flex;align-items:center;gap:12px;margin:0 0 8px}.mf-jejak i{flex:none;width:56px;height:56px;border-radius:50%;background:#F2F4F7 center/cover no-repeat;border:2px solid #22C55E}.mf-jejak small{display:block;color:#667085;font-size:12px}';
    document.head.appendChild(s);
  };


  /* 🎨 Cadangan reka logo percuma ikut jenis perniagaan (pautan luar; akaun vendor sendiri; MYRIDERKU tidak mengenakan caj) */
  var AIK = {
    'Makanan & Minuman': ['food restaurant', 'a bowl of food with spoon and fork', 'warm red and orange'],
    'Runcit & Mini Mart': ['grocery store', 'a shopping basket', 'green and white'],
    'Pasar Basah': ['fresh market', 'fresh fish and vegetables', 'green and ocean blue'],
    'Fesyen & Pakaian': ['fashion boutique', 'a clothes hanger', 'black and gold'],
    'Kecantikan & Penjagaan Diri': ['beauty salon', 'a leaf and soft sparkle', 'soft pink and gold'],
    'Kesihatan & Farmasi': ['pharmacy', 'a simple plus sign', 'green and white'],
    'Elektronik & Telefon': ['phone electronics shop', 'a smartphone', 'blue and grey'],
    'Hardware & Perkakasan': ['hardware store', 'a hammer and wrench', 'orange and dark grey'],
    'Automotif & Alat Ganti': ['auto parts workshop', 'a gear and car', 'red and black'],
    'Pertanian & Hasil Kampung': ['farm produce', 'a leaf and rising sun', 'green and earthy brown'],
    'Hadiah & Bunga': ['flower gift shop', 'a flower bouquet', 'pink and purple'],
    'Dobi & Cucian': ['laundry', 'a washing machine with bubbles', 'blue and white'],
    'Rumah & Perabot': ['home furniture store', 'a simple sofa', 'brown and beige'],
    'Servis & Pembaikan': ['repair service', 'a wrench', 'blue and orange'],
    'Tempahan & Katering': ['catering', 'a covered food tray', 'red and gold']
  };
  function aiTip() {
    var s = null; try { s = (typeof shop !== 'undefined' && shop) || null; } catch (e) {}
    var nm = String((s && s.name) || '').trim().slice(0, 40) || 'Kedai Saya', cat = (s && s.cat) || '';
    var k = AIK[cat] || ['local shop', 'a simple shop front', 'red and white'];
    var prompt = 'Simple modern flat logo for a ' + k[0] + ' called "' + nm + '". Icon: ' + k[1] + '. Colours: ' + k[2] + '. Bold readable shop name, clean white background, no small text, centred, square 1:1, high resolution.';
    var q = encodeURIComponent(k[0] + ' logo');
    return '<div style="margin:6px 0 2px;padding:10px;border:1px solid #E4E7EC;border-radius:12px;background:#fff">'
      + '<div style="font-size:12.5px;color:#475467;margin-bottom:6px">Untuk <b style="color:#101828">' + esc(nm) + '</b>' + (cat ? ' · ' + esc(cat) : '') + '</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">'
      + '<a href="https://www.canva.com/search/templates?q=' + q + '" target="_blank" rel="noopener" style="' + AB + '">🎨 Templat Canva</a>'
      + '<a href="https://designer.microsoft.com/" target="_blank" rel="noopener" style="' + AB + '">✨ Microsoft Designer</a>'
      + '<a href="https://www.adobe.com/express/create/logo" target="_blank" rel="noopener" style="' + AB + '">🅰️ Adobe Express</a>'
      + '<button type="button" id="mfAiCp" style="' + AB + ';background:#101828;color:#fff;border-color:#101828">📋 Salin arahan AI</button></div>'
      + '<textarea id="mfAiP" readonly rows="3" style="width:100%;margin-top:6px;font-size:12px;line-height:1.45;font-family:inherit;border:1px solid #E4E7EC;border-radius:10px;padding:8px;color:#344054;background:#F9FAFB;resize:none">' + esc(prompt) + '</textarea>'
      + '<div style="font-size:12px;color:#475467;line-height:1.5;margin-top:4px"><b>Saiz terbaik:</b> segi empat sama 1:1, sekurang-kurangnya 800 × 800 px, PNG atau JPG. Nama kedai besar & jelas kerana logo dipaparkan kecil dalam senarai. '
      + 'Tampal arahan di alat AI, pilih reka bentuk yang anda suka, muat turun, kemudian tekan <b>Pilih logo</b> di bawah. Pelan percuma biasanya ada had harian.</div></div>';
  }
  var AB = 'display:flex;align-items:center;justify-content:center;text-align:center;min-height:40px;padding:6px 8px;border:1px solid #D0D5DD;border-radius:10px;background:#fff;color:#101828;font-weight:700;font-size:12.5px;text-decoration:none;cursor:pointer';
  /* Mampat: potong tengah segi empat, ≤ 600px, JPEG; turunkan kualiti sehingga < 250KB data URL */
  function mampat(file) {
    return new Promise(function (ok, no) {
      if (!file || !/^image\//.test(file.type)) return no(new Error('Sila pilih fail gambar.'));
      var fr = new FileReader();
      fr.onerror = function () { no(new Error('Gambar tidak dapat dibaca.')); };
      fr.onload = function () {
        var im = new Image();
        im.onerror = function () { no(new Error('Format gambar tidak disokong.')); };
        im.onload = function () {
          var s = Math.min(im.width, im.height), n = Math.min(600, s), c = document.createElement('canvas'); c.width = c.height = n;
          c.getContext('2d').drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, n, n);
          var q = 0.86, d = c.toDataURL('image/jpeg', q);
          while (d.length > 250000 && q > 0.4) { q -= 0.08; d = c.toDataURL('image/jpeg', q); }
          if (d.length > 350000) return no(new Error('Gambar terlalu besar. Cuba gambar lain.'));
          ok(d);
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  var S = { role: null, st: null };
  function pasangHeader() {
    var st = S.st, f = st && st.foto, url = f && f.ok && f.ok.url;
    var h = S.role === 'vendor' ? document.getElementById('shopT') : document.querySelector('.hd h1');
    if (h) { h.classList.add('mf-klik'); h.classList.toggle('mf-ada', !!url); if (url) h.style.setProperty('--mf-img', 'url("' + url + '")'); h.title = S.role === 'vendor' ? 'Logo kedai' : 'Foto profil'; }
    if (S.role === 'rider') { var d = document.documentElement; d.classList.toggle('mf-r', true); d.style.setProperty('--mf-img', url ? 'url("' + url + '")' : 'none'); }
  }
  function ajak() {
    var st = S.st, f = st && st.foto, k = 'mf-ajak-' + S.role;
    if (document.getElementById('mfAjak')) return;
    if (f && (f.ok || f.status === 'menunggu')) return;
    try { if (Date.now() - (+localStorage.getItem(k) || 0) < 864e5) return; } catch (e) {}
    var R = S.role === 'rider', a = document.createElement('div'); a.id = 'mfAjak';
    a.innerHTML = '<div style="font-size:26px">' + (R ? '📸' : '🏪') + '</div><div style="flex:1"><b>' + (f && f.status === 'ditolak' ? (R ? 'Foto anda perlu ditukar' : 'Logo perlu ditukar') : (R ? 'Pelanggan lebih yakin bila nampak wajah anda' : 'Kedai berlogo nampak lebih dipercayai'))
      + '</b><span class="ds">' + (R ? 'Tambah foto gaya pasport — lebih banyak pelanggan berani tempah.' : 'Tambah logo kedai anda — pelanggan lebih mudah kenal.') + '</span></div><button class="go" type="button">Tambah</button><button class="x" type="button" aria-label="Tutup">✕</button>';
    a.querySelector('.go').onclick = function () { a.remove(); buka(); };
    a.querySelector('.x').onclick = function () { a.remove(); try { localStorage.setItem(k, String(Date.now())); } catch (e) {} };
    document.body.appendChild(a);
  }
  function buka() {
    var R = S.role === 'rider', f = (S.st && S.st.foto) || {}, cur = (f.ok && f.ok.url) || '', pend = f.status === 'menunggu' ? f.url : '';
    var old = document.getElementById('mfSheet'); if (old) old.remove();
    var w = document.createElement('div'); w.id = 'mfSheet';
    var stat = f.status === 'menunggu' ? '<div class="st w">⏳ Foto baharu sedang disemak Pasukan Pengesahan. ' + (cur ? 'Foto lama masih dipaparkan.' : 'Biasanya dalam 24 jam.') + '</div>'
      : f.status === 'ditolak' ? '<div class="st no">🙏 Foto belum dapat diluluskan: ' + esc(f.sebab || '') + ' Tak apa, cuba hantar foto baharu ya 🤍</div>'
      : cur ? '<div class="st ok">✅ ' + (R ? 'Foto diluluskan dan dipaparkan kepada pelanggan.' : 'Logo dipaparkan kepada pelanggan.') + '</div>' : '';
    w.innerHTML = '<div class="bx"><div style="display:flex;justify-content:space-between;align-items:center"><h3>' + (R ? '📸 Foto Profil Rider' : '🏪 Logo Kedai') + '</h3><button class="b2" data-x style="border:0;border-radius:10px;padding:6px 10px;font-weight:700">✕</button></div>'
      + '<div class="pv' + (R ? '' : ' sq') + '" id="mfPv" style="' + ((pend || cur) ? 'background-image:url(&quot;' + esc(pend || cur) + '&quot;)' : '') + '">' + ((pend || cur) ? '' : (R ? '🙂' : '🏪')) + '</div>' + stat
      + (R ? '<div class="mut"><b>Pintu diketuk orang yang tidak dikenali?</b> Ramai pelanggan rasa ragu-ragu. Foto anda yang disahkan membuatkan mereka yakin membuka pintu — dan lebih ramai berani tempah.</div><ul><li>Gaya pasport: wajah penuh, pandang kamera</li><li>Latar belakang kosong & cerah</li><li>Tiada cermin mata gelap, topi atau topeng</li><li>Jangan guna gambar MyKad atau gambar orang lain</li></ul><div class="mut">Foto disemak Pasukan Pengesahan dan dipadankan dengan identiti anda sebelum dipaparkan.</div>'
        : '<div class="mut"><b>Kedai anda nampak macam mana di mata pelanggan? 🏪</b> Kedai tanpa logo mudah dilangkau bila pelanggan menatal senarai, walaupun masakan anda sedap. Ramai peniaga baru bermula begini, dan itu tidak mengapa 🤍 Pilihan terbaik ialah <b>gambar sebenar</b>: logo kedai atau papan tanda anda, jelas dan tidak kabur.</div>' + '<details class="mf-tip" style="margin-top:8px;border:1px solid #EEF0F4;border-radius:12px;padding:8px 12px;background:#FAFBFC"><summary style="cursor:pointer;font-weight:700;font-size:14px">💡 Belum ada logo? Ini cadangan kami</summary>' + '<ol style="margin:8px 0 4px;padding-left:20px;font-size:13.5px;line-height:1.55">' + '<li><b>Percuma, paling dipercayai:</b> ambil gambar papan tanda atau hadapan kedai anda, waktu siang, dari depan.</li>' + '<li><b>Percuma:</b> gambar menu paling laris anda, dekat dan terang.</li>' + '<li><b>Percuma dengan AI / templat:</b> reka logo ikut jenis kedai anda, guna akaun anda sendiri.' + aiTip() + '</li>' + '<li><b>Berbayar, pilihan anda:</b> pereka grafik atau perkhidmatan AI berbayar menggunakan akaun anda sendiri. MYRIDERKU tidak mengenakan sebarang caj; terpulang sepenuhnya kepada anda.</li></ol>' + '<div class="mut" style="font-size:12.5px">Elakkan logo jenama lain atau gambar dari internet supaya kedai anda kekal selamat daripada isu hak cipta.</div></details>')
      + '<div id="mfMsg" class="mut" style="margin-top:8px"></div><input type="file" accept="image/*" ' + (R ? 'capture="user"' : '') + ' id="mfIn" hidden>'
      + '<button class="b b1" type="button" id="mfPilih">' + (R ? '📷 Ambil / pilih foto' : '🖼️ Pilih logo') + '</button><button class="b b1" type="button" id="mfHantar" style="display:none">Hantar ' + (R ? 'untuk semakan' : '& paparkan') + '</button></div>';
    document.body.appendChild(w);
    var data = null, msg = w.querySelector('#mfMsg'), inp = w.querySelector('#mfIn'), hb = w.querySelector('#mfHantar');
    w.onclick = function (e) { if (e.target === w || e.target.closest('[data-x]')) w.remove(); };
    w.querySelector('#mfPilih').onclick = function () { inp.click(); };
    var cp = w.querySelector('#mfAiCp'); if (cp) cp.onclick = function () { var t = w.querySelector('#mfAiP'); var done = function () { cp.textContent = '✓ Disalin'; setTimeout(function () { cp.textContent = '📋 Salin arahan AI'; }, 2000); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t.value).then(done, function () { t.select(); document.execCommand('copy'); done(); }); else { t.select(); document.execCommand('copy'); done(); } };
    inp.onchange = function () {
      msg.textContent = 'Memproses gambar…';
      mampat(inp.files && inp.files[0]).then(function (d) { data = d; var pv = w.querySelector('#mfPv'); pv.textContent = ''; pv.style.backgroundImage = 'url("' + d + '")'; msg.textContent = 'Semak foto. Jika jelas, tekan Hantar.'; hb.style.display = 'block'; })
        .catch(function (e) { msg.textContent = e.message; }); inp.value = '';
    };
    hb.onclick = function () {
      if (!data) return; hb.disabled = true; hb.textContent = 'Memuat naik…';
      V().fotoProfil('hantar', { image: data, role: S.role }).then(function (r) {
        var x = (r && r.data) || r || {};
        msg.textContent = x.status === 'lulus' ? '✅ Logo dipaparkan.' : '✅ Dihantar. Pasukan Pengesahan akan menyemak foto anda.';
        hb.style.display = 'none'; return muat();
      }).catch(function (e) { hb.disabled = false; hb.textContent = 'Cuba lagi'; msg.textContent = 'Gagal: ' + ((e && e.message) || e); });
    };
  }
  function muat() {
    return V().fotoProfil('status', {}).then(function (r) {
      S.st = (r && r.data) || r || {}; if (!S.st.enabled) return;
      css(); pasangHeader(); ajak();
    });
  }
  function app(role) {
    S.role = role === 'vendor' ? 'vendor' : 'rider';
    var tunggu = function (n) {
      if (V() && V().fotoProfil && window.firebase && firebase.auth && firebase.auth().currentUser) return muat().catch(function () {});
      if (n > 60) return; setTimeout(function () { tunggu(n + 1); }, 1000);
    };
    tunggu(0);
    document.addEventListener('click', function (e) {
      if (!S.st || !S.st.enabled) return;
      var t = e.target.closest && e.target.closest(S.role === 'vendor' ? '#shopT' : '.hd h1, .ros-hd .id');
      if (t) buka();
    });
    var hdr = setInterval(function () { if (S.st && S.st.enabled) pasangHeader(); }, 4000);   // header dilukis semula oleh app
    window.addEventListener('pagehide', function () { clearInterval(hdr); });
  }
  var JJ = {};
  function jejak(orderId, o, el) {
    if (!el || !o || !o.riderUid || !V() || !V().fotoProfil) return;
    var k = orderId + ':' + o.riderUid, box = document.getElementById('mfJejak');
    var lukis = function (f) {
      css(); if (!f || !f.url) { if (box) box.remove(); return; }
      if (!box) { box = document.createElement('div'); box.id = 'mfJejak'; el.parentNode.insertBefore(box, el); }
      box.className = 'mf-jejak'; box.innerHTML = '<i style="background-image:url(&quot;' + esc(f.url) + '&quot;)"></i><div><b>' + esc(o.riderName || 'Rider') + '</b><small>✅ Foto disahkan Pasukan Pengesahan MYRIDERKU</small></div>';
    };
    if (JJ[k] !== undefined) return lukis(JJ[k]);
    JJ[k] = null;
    V().fotoProfil('lihat', { orderId: orderId }).then(function (r) { var x = (r && r.data) || r || {}; JJ[k] = x.foto || null; lukis(JJ[k]); }).catch(function () {});
  }
  window.MRKFoto = { app: app, jejak: jejak, mampat: mampat };
})();
