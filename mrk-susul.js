/* MYRIDERKU — 📇 Butiran & hubungi (halaman Admin sahaja): Pelanggan, Penerima, Kedai dan Rider bagi satu pesanan.
   Paparan sahaja: membaca data yang sudah dimuatkan oleh admin.html, tidak menulis apa-apa.
   MRKSusul.html(o, id, {contact, rider, vendor, vo}) → HTML. o = orders/{id} (null jika pesanan kedai belum ada penghantaran); vo = vorders. */
(function (g) {
  'use strict';
  var E = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var B = function (x) { return E(String(x || '').trim().toUpperCase()); };
  var tel = function (p) { p = String(p || '').replace(/\D/g, ''); if (p[0] === '0') p = '6' + p; return p.length >= 10 && p.length <= 15 ? p : ''; };
  var masa = function (t) { return +t ? new Date(+t).toLocaleString('ms-MY', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : ''; };
  var rm = function (n) { return 'RM' + (+n || 0).toFixed(2); };
  var ST = { baru: 'Baru', jadual: 'Dijadualkan', diterima: 'Diterima', diambil: 'Barang diambil', siap: 'Sedia diambil', selesai: 'Selesai', batal: 'Dibatalkan', ditolak: 'Ditolak' };
  var TAMAT = ['selesai', 'batal', 'dibatalkan', 'tolak', 'ditolak'];

  /* Mesej susulan: Hook → Problem → Agitate → Relatable → Solution → CTA. {r} = nombor pesanan. Bergilir setiap kali ditekan. */
  var MESEJ = {
    c: ['Salam sejahtera 🤍 Kami dari MYRIDERKU. Pesanan #{r} anda sudah selamat sampai?\n\nDalam sistem kami ia masih belum selesai, dan kami tidak mahu anda tertanya-tanya. Perkara begini kadang-kadang berlaku, bukan salah anda.\n\nKami sedia menyelesaikannya untuk anda. Balas SUDAH atau BELUM sahaja ya.',
      'Hai 👋 Ini pasukan MYRIDERKU. Boleh kami bertanya tentang pesanan #{r}?\n\nStatusnya masih terbuka, dan menunggu tanpa berita memang merisaukan. Kita semua pernah melaluinya.\n\nBeritahu kami keadaannya, kami uruskan sampai selesai. Sudah terima atau belum? 🤍'],
    p: ['Salam sejahtera 🤍 Kami dari MYRIDERKU. Ada penghantaran #{r} untuk anda. Sudah terima?\n\nStatusnya masih belum selesai, dan kami tidak mahu barang anda tersangkut. Perkara begini boleh berlaku kepada sesiapa pun.\n\nBalas SUDAH atau BELUM, kami bantu uruskan.',
      'Hai 👋 Ini pasukan MYRIDERKU tentang penghantaran #{r} kepada anda.\n\nKami belum pasti ia sudah sampai, dan anda tentu tidak mahu ternanti-nanti. Kami faham 🤍\n\nBeritahu kami sahaja, kami semak dengan Rider. Sudah sampai?'],
    v: ['Salam sejahtera 🤍 Kami dari MYRIDERKU. Apa khabar pesanan #{r} di kedai anda?\n\nIa masih belum selesai dalam sistem. Kalau dibiarkan, pelanggan dan kedai sama-sama menunggu. Bila sibuk, memang mudah terlepas pandang.\n\nKami bantu selesaikan bersama. Barang sudah diambil atau belum?',
      'Hai 👋 Ini pasukan MYRIDERKU. Boleh bantu kami semak pesanan #{r}?\n\nStatusnya masih terbuka dan kami mahu urusan kedai anda kemas. Ramai peniaga pernah melaluinya 🤍\n\nBalas keadaannya di sini, kami uruskan selebihnya.'],
    r: ['Salam sejahtera 🤍 Kami dari MYRIDERKU. Pesanan #{r} sudah siap dihantar?\n\nIa masih terbuka atas nama anda, dan selagi terbuka urusan anda belum lengkap. Selepas hari yang panjang, memang mudah terlupa menekan butang.\n\nJika sudah dihantar, tekan Selesai dalam app. Jika ada masalah, balas di sini dan kami bantu.',
      'Hai 👋 Ini pasukan MYRIDERKU. Semuanya baik dengan pesanan #{r}?\n\nStatusnya belum selesai, dan pelanggan mungkin masih menunggu. Ramai Rider pernah melaluinya, bukan salah anda 🤍\n\nBerhenti di tempat selamat dahulu, kemudian beritahu kami: sudah hantar, atau perlukan bantuan?']
  };
  function pilih(k) { var L = MESEJ[k], i = 0; try { i = (+(localStorage.getItem('mrk_ss_' + k) || -1) + 1) % L.length; localStorage.setItem('mrk_ss_' + k, i); } catch (e) {} return L[i]; }

  function bayar(o) {
    var p = (o.payment || {}).status || '';
    if (o.pay !== 'online') return ['Tunai', o.cashCollected ? 'Sudah dikutip' : TAMAT.indexOf(o.status) > 0 ? 'Tidak dikutip' : o.status === 'selesai' ? 'Selesai' : 'Belum dikutip'];
    return ['Online', o.paymentStatus === 'paid' ? 'Sudah dibayar' : p === 'proof_submitted' ? 'Resit menunggu semakan' : p === 'proof_rejected' ? 'Resit ditolak' : p === 'expired_unpaid' ? 'Tamat tempoh, belum dibayar' : 'Belum dibayar'];
  }
  function orang(k, ikon, label, nama, phone, x) {
    var n = tel(phone), q = x.titik, b = 'class="ssB';
    return '<div class="ssO"><div class="ssH"><span class="ssI" aria-hidden="true">' + ikon + '</span><div><small>' + label + '</small><b>' + (B(nama) || 'NAMA BELUM ADA') + '</b>'
      + (n ? '<span>' + E(phone) + '</span>' : '<span class="ssK">Nombor telefon belum ada</span>') + (x.info ? '<span>' + E(x.info) + '</span>' : '') + (x.uid ? '<span>Akaun: ' + E((x.akaun || {}).email || 'e-mel belum direkod') + (x.st ? ' · ' + E(x.st) : '') + '</span><span class="ssU">ID akaun: ' + E(x.uid) + '</span>' : '') + (x.alamat ? '<span>📍 ' + E(x.alamat) + '</span>' : '') + '</div></div>'
      + (n || q || x.uid ? '<div class="ssA">' + (n ? '<a ' + b + '" href="tel:+' + n + '">📞 Telefon</a><a ' + b + ' ssW" target="_blank" rel="noopener" href="https://wa.me/' + n + '"'
        + (x.aktif ? ' data-ss="' + k + '" data-ssr="' + E(x.ref) + '"' : ' data-wst="' + (k === 'c' && x.wst || 'umum') + '" data-wnm="' + E(nama) + '"') + '>💬 WhatsApp</a>' : '')
        + (q ? '<a ' + b + '" target="_blank" rel="noopener" href="https://www.google.com/maps?q=' + q + '">🗺️ Peta</a>' : '') + (x.uid ? '<button type="button" ' + b + '" data-ssk="' + k + '" data-ssu="' + E(x.uid) + '">👤 Akaun</button>' : '') + '</div>' : '') + '</div>';
  }
  var titik = function (p) { return p && isFinite(+p.lat) && isFinite(+p.lng) && (+p.lat || +p.lng) ? (+p.lat) + ',' + (+p.lng) : ''; };
  function html(o, id, c) {
    c = c || {}; var vo = c.vo || null, m = o || vo; if (!m) return '';
    var K = c.contact || {}, R = c.rider || {}, V = c.vendor || {}, ref = m.ref || id, aktif = TAMAT.indexOf(m.status) < 0, kedai = !!(vo || m.marketplace), pick = (o && o.pick) || {}, drop = (o && o.drop) || {};
    var wst = { baru: 'hBaru', diterima: 'hJalan', diambil: 'hJalan', selesai: 'hSiap', batal: 'hBatal' }[m.status], x = function (e) { e.ref = ref; e.aktif = aktif; e.wst = wst; return e; };
    var C = c.customer || {}, cu = m.customerUid || (vo || {}).customerUid || '', vu = c.vendorUid || '', sah = function (z) { return z.approved === true ? 'Aktif' : z.approved === false ? 'Digantung' : z.approved === undefined && !z.name && !z.shop ? 'Akaun tiada dalam rekod' : 'Menunggu kelulusan'; };
    var h = orang('c', '👤', 'Pelanggan', m.name || (vo || {}).name || C.name, K.phone || m.phone || (vo || {}).phone || C.phone, x({ uid: cu, akaun: C, st: C.status === 'blocked' ? 'Disekat' : C.uid ? 'Aktif' : '', info: C.name && m.name && B(C.name) !== B(m.name) ? 'Nama akaun: ' + String(C.name).toUpperCase() : '', alamat: K.recvPhone ? '' : drop.addr || (vo || {}).addr, titik: K.recvPhone ? '' : titik(drop) || titik(vo) }));
    if (K.recvPhone || K.recv) h += orang('p', '🎁', 'Penerima', K.recv, K.recvPhone, x({ alamat: K.recvPhone ? drop.addr : '', titik: K.recvPhone ? titik(drop) : '' }));
    if (kedai) h += orang('v', '🏪', 'Kedai', V.shop || V.name || (vo || {}).shop, V.phone, x({ uid: vu, akaun: V, st: sah(V), info: V.shop && V.name ? 'Pemilik: ' + String(V.name).toUpperCase() : '', alamat: pick.addr, titik: titik(pick) }));
    else if (pick.addr) h += '<div class="ssO"><div class="ssH"><span class="ssI" aria-hidden="true">📦</span><div><small>Tempat ambil</small><span>📍 ' + E(pick.addr) + '</span></div></div>' + (titik(pick) ? '<div class="ssA"><a class="ssB" target="_blank" rel="noopener" href="https://www.google.com/maps?q=' + titik(pick) + '">🗺️ Peta</a></div>' : '') + '</div>';
    if (o && (o.riderUid || o.riderName)) h += orang('r', '🛵', 'Rider', R.name || o.riderName, R.phone || o.riderPhone, x({ uid: o.riderUid, akaun: R, st: sah(R), info: [String(R.plate || o.riderPlate || '').toUpperCase(), +R.t ? 'Kali terakhir dilihat ' + masa(R.t) : ''].filter(Boolean).join(' · ') }));
    else if (o || (vo && vo.delivery)) h += '<div class="ssO"><div class="ssH"><span class="ssI" aria-hidden="true">🛵</span><div><small>Rider</small><b>BELUM ADA RIDER</b></div></div></div>';
    var by = bayar(m), T = Object.assign({}, (vo && vo.t) || {}, (o && o.t) || {}), J = [['Dibuat', m.createdAt]].concat(Object.keys(T).filter(function (k) { return +T[k] && ST[k]; }).sort(function (a, b) { return T[a] - T[b]; }).map(function (k) { return [ST[k], T[k]]; }));
    var br = [['Status', (ST[m.status] || m.status || '-') + (vo && o ? ' · Kedai: ' + (ST[vo.status] || vo.status || '-') : '')], ['Kaedah bayaran', by[0]], ['Status bayaran', by[1]]];
    if (vo && vo.items) br.push(['Barang', (Array.isArray(vo.items) ? vo.items : Object.values(vo.items)).filter(Boolean).map(function (i) { return (+i.q || 1) + '× ' + (i.n || '-'); }).join(', ')]);
    var nota = String(m.notes || '').replace(/\[#U=[^\]]*\]\s?/, '').trim(); if (nota) br.push(['Nota', nota]);
    if (m.reason) br.push(['Sebab', m.reason]);
    return '<div class="ssX">' + h + '<div class="ssO">' + br.map(function (b) { return '<div class="ssR"><small>' + b[0] + '</small><span>' + E(b[1]) + '</span></div>'; }).join('')
      + '<div class="ssR"><small>Perjalanan</small><span>' + J.filter(function (j) { return +j[1]; }).map(function (j) { return E(j[0]) + ' ' + masa(j[1]); }).join('<br>') + '</span></div></div></div>';
  }
  g.MRKSusul = { html: html, MESEJ: MESEJ };
  /* Tangkap dahulu (capture) supaya mrk-wabiz.js menerima pautan yang sudah ada mesej */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-ss]'); if (!a) return;
    a.href = a.href.split('?')[0] + '?text=' + encodeURIComponent(pilih(a.getAttribute('data-ss')).replace('{r}', function () { return a.getAttribute('data-ssr'); }));
  }, true);
  var st = document.createElement('style');
  st.textContent = '.ssX{display:grid;gap:10px;margin:10px 0;color:#172b45;text-align:left}.ssO{background:#fff;border:1.5px solid #E4DAD5;border-radius:14px;padding:12px}.ssH{display:flex;gap:10px}.ssH>div{min-width:0;flex:1}.ssH small,.ssR small{display:block;color:#5b6878;font-size:13px;font-weight:600}.ssH b{display:block;font-size:16px;line-height:1.35;overflow-wrap:anywhere}.ssH span:not(.ssI){display:block;font-size:14.5px;line-height:1.45;margin-top:2px;overflow-wrap:anywhere}.ssI{flex:none;width:40px;height:40px;border-radius:12px;background:#FBEFEA;display:grid;place-items:center;font-size:20px}.ssK{color:#8A5A00}'
    + '.ssX .ssU{font-size:13px!important;color:#5b6878}.ssA{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}html body .ssX .ssB{box-shadow:none;transition:none;gap:6px;font-family:inherit;padding:8px;min-width:0;min-height:46px;display:flex;align-items:center;justify-content:center;border:1.5px solid #CDD3DB;border-radius:12px;background:#fff!important;color:#172b45!important;-webkit-text-fill-color:currentColor!important;font-size:14px;font-weight:700;text-decoration:none;white-space:nowrap}html body .ssX .ssW{background:#137A3A!important;border-color:#137A3A;color:#fff!important}'
    + '.ssR{display:grid;grid-template-columns:110px 1fr;gap:8px;padding:6px 0;font-size:14.5px;line-height:1.45}.ssR span{overflow-wrap:anywhere}.ssD>summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:700;font-size:14px}';
  (document.head || document.documentElement).appendChild(st);
})(window);
