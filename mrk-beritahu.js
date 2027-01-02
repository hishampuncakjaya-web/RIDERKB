/* 💬 Beritahu Kawan (arahan Pengasas 2 Jan 2027): satu alat kongsi di semua app pengguna.
   Psikologi yang jujur: bayangkan SEORANG kawan sebenar → mesej yang membantu dia (bukan iklan) → satu tekan → dihargai.
   Tiada angka rekaan, had masa palsu, janji pendapatan atau paksaan. Kod Affiliate dimasukkan oleh mrk-ref.js.
   Halaman boleh beri kedai semasa: window.MRKBeritahuKedai = () => ({ nama, url }). API: MRKBeritahu.buka(peranan) */
(function (g, d) {
  'use strict';
  if (g.MRKBeritahu) return;
  var P = (location.pathname.split('/').pop() || '').replace(/\.html$/, ''), FOL = (/\/([crv])\//.exec(location.pathname) || [])[1];
  var PERANAN = /^vendor/.test(P) || FOL === 'v' ? 'vendor' : /^(rider|peta-rider|akademi)$/.test(P) || FOL === 'r' ? 'rider' : 'customer';
  var EN = false; try { EN = PERANAN === 'customer' && localStorage.getItem('mrk_lang') === 'en'; } catch (e) {}
  var U = 'https://myriderku.com/', K = 'mrk_bk';
  var pick = function (k, a) { return g.MRKLembut && MRKLembut.pick ? MRKLembut.pick(k, a) : a[new Date().getDate() % a.length]; };
  var kedai = function () { try { var x = g.MRKBeritahuKedai && g.MRKBeritahuKedai(); return x && x.url && x.nama ? x : null; } catch (e) { return null; } };
  var ingat = function () { try { return JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch (e) { return {}; } };
  var simpan = function (o) { try { localStorage.setItem(K, JSON.stringify(Object.assign(ingat(), o))); } catch (e) {} };

  /* [ikon, label, [mesej…], halaman]. {k} = nama kedai. Setiap mesej: Hook → masalah → kesan → “ramai rasa” → penyelesaian → pautan. */
  var ORANG = {
    lapar: ['🍱', 'Selalu lewat makan', ['Dah makan ke belum? 🍱 Saya teringat awak. Bila sibuk, makan asyik tertangguh, badan pula yang penat. Ramai kita begitu 🤍 Cuba tengok kedai berdekatan di MYRIDERKU, rider tempatan yang hantar:', 'Hari ni sibuk lagi? 😅 Jangan sampai masuk angin. Saya pun selalu terlupa makan 🤍 Di sini boleh pesan dari kedai tempatan, tak perlu keluar:'], ''],
    masak: ['🍲', 'Pandai masak / berniaga', ['Masakan awak memang patut lebih ramai orang rasa 🍲 Sayang kalau yang tahu cuma kita-kita. Ramai yang pandai masak tapi segan nak mula 🤍 Cuba baca cara buka kedai di MYRIDERKU:', 'Saya teringat jualan awak tadi 🏪 Barang bagus, tapi kalau jiran tak tahu, susah nak laku. Ramai peniaga rasa begini 🤍 Cuba tengok ini, mana tahu sesuai:'], 'jual-online.html'],
    kerja: ['🛵', 'Cari kerja ikut masa', ['Awak masih cari kerja yang boleh ikut masa sendiri? 🛵 Susah nak jumpa bila ada anak atau kerja lain. Ramai rasa begitu 🤍 Cuba baca dulu tentang jadi Rider MYRIDERKU:', 'Saya jumpa ini dan terus teringat awak 🛵 Ada motor, ada masa lapang, tapi tak tahu nak mula di mana? Bukan awak seorang 🤍 Baca perlahan-lahan di sini:'], 'kerja-rider.html'],
    hantar: ['📦', 'Tak sempat hantar barang', ['Ada barang nak dihantar tapi tak sempat keluar? 📦 Bila tertangguh, orang di sana pun menunggu. Kita semua pernah kena 🤍 Di MYRIDERKU boleh minta rider tempatan tolong:', 'Kunci tertinggal? Dokumen nak cepat? 😅 Berulang-alik memang penat. Ramai pernah lalui 🤍 Simpan pautan ini, senang bila perlu:'], 'runner.html'],
    tetap: ['🤍', 'Pelanggan tetap saya', ['Salam, ini {k} 🤍 Terima kasih sebab selalu sokong kami. Kalau hari ini tak sempat singgah, boleh tengok menu dan pesan di sini:', 'Rindu nak jamu awak lagi 😊 Ini {k}. Bila hari sibuk, nak keluar pun tak sempat. Ramai kita begitu 🤍 Menu kami ada di sini, pesan bila senang:'], '@'],
    jiran: ['🏘️', 'Jiran & group kawasan', ['Salam jiran 👋 Kadang-kadang kita cari jauh-jauh, rupanya ada di sebelah. {k} ada di MYRIDERKU sekarang. Sudi-sudilah tengok 🤍', 'Assalamualaikum dan salam sejahtera jiran semua 🤍 Kami {k}, kedai kecil di kawasan kita. Kalau terasa nak mencuba, menu ada di sini:'], '@'],
    suka: ['😋', 'Mesti suka kedai ini', ['Saya jumpa {k} dan terus teringat awak 😋 Kita selalu makan di tempat sama, sampai tak tahu ada yang lain. Cuba tengok menunya:', 'Nak makan apa hari ni? Selalu susah nak pilih kan 😅 Cuba tengok {k}, mana tahu kena dengan selera awak:'], '@']
  };
  var ORANG_EN = {
    lapar: ['Often skips meals', ['Have you eaten yet? 🍱 I thought of you. Busy days push meals back and we end up worn out. Many of us do it 🤍 MYRIDERKU has nearby shops and local riders deliver:']],
    masak: ['Great cook / small seller', ['More people should taste your cooking 🍲 It’s a pity if only we know about it. Many talented cooks feel shy to start 🤍 Here’s how to open a shop on MYRIDERKU (in Malay):']],
    kerja: ['Needs flexible work', ['Still looking for work that fits your own hours? 🛵 It’s hard to find, and you’re not alone 🤍 Have a read about being a MYRIDERKU rider (in Malay):']],
    hantar: ['No time to send things', ['Something to send but no time to go out? 📦 We’ve all been there 🤍 A local MYRIDERKU rider can help (guide in Malay):']],
    suka: ['Would love this shop', ['I found {k} and thought of you 😋 We always eat at the same place. Take a look at their menu:']]
  };
  var SUSUN = { vendor: ['tetap', 'jiran', 'masak', 'kerja'], rider: ['lapar', 'kerja', 'masak', 'hantar'], customer: ['lapar', 'masak', 'hantar', 'kerja'] };
  /* Kad: [hook, kenapa (masalah → kesan → ramai rasa), jalan keluar] */
  var KAD = {
    customer: [['Siapa yang terlintas bila anda lapar tadi? 😋', 'Mungkin ada kawan yang hari ini pun tak sempat makan. Kalau tiada siapa beritahu, dia terus susah seorang diri. Ramai segan nak bercerita 🤍', 'Hantar kepada seorang sahaja. Mesejnya sudah siap.'],
      ['Ada kedai sedap yang patut dikenali? 🍲', 'Kedai kecil selalunya tak ada bajet iklan. Kalau kita diam, mereka sunyi. Ramai peniaga pernah rasa begitu 🤍', 'Satu mesej anda mungkin jadi pelanggan baharu mereka.'],
      ['Siapa selalu tolong anda selama ini? 🤍', 'Kadang-kadang kita nak balas budi, tapi tak tahu caranya. Lama-lama terlupa. Kita semua begitu.', 'Kongsi sesuatu yang memudahkan hari dia.']],
    rider: [['Lagi ramai jiran tahu, lagi hidup kawasan kita 🛵', 'Ramai jiran belum tahu boleh pesan di sini. Selagi tak tahu, mereka tak memesan. Semua rider pernah menunggu begini 🤍', 'Beritahu seorang jiran bila anda sudah berhenti dengan selamat.'],
      ['Siapa kawan yang selalu tanya “kerja apa sekarang?” 😊', 'Ada yang mencari kerja ikut masa sendiri, tapi tak tahu nak mula di mana. Ramai melalui saat itu 🤍', 'Kongsi cerita ini kepadanya. Biar dia baca dan pilih sendiri.']],
    vendor: [['Siapa pelanggan pertama yang anda ingat? 🤍', 'Pelanggan lama bukan tak sayang, mereka cuma sibuk dan terlupa. Kalau kita diam, mereka sangka kedai tutup. Ramai peniaga rasa begini.', 'Sapa seorang hari ini. Pautan kedai anda sudah disertakan.'],
      ['Jiran tahu anda buka hari ini? 🏪', 'Ada yang lalu setiap hari tapi belum tahu apa yang anda jual. Stok pula menunggu. Ramai pernah melaluinya 🤍', 'Hantar menu anda ke satu group kawasan.']]
  };
  var KAD_EN = [['Who came to mind when you got hungry? 😋', 'A friend may be skipping lunch today too. If nobody says anything, they struggle alone. Many of us feel shy to share 🤍', 'Send it to just one person. The message is ready.'], ['Know a lovely small shop? 🍲', 'Small shops rarely have money for ads. If we stay quiet, they stay unnoticed 🤍', 'Your one message could bring them a new customer.']];
  var SYUKUR = EN ? ['Thank you 🤍 Someone’s day may get a little easier.', 'You’re kind 🤍 Small shops and riders appreciate it.'] : ['Terima kasih 🤍 Mungkin hari seseorang jadi lebih mudah kerana anda.', 'Baik hati anda 🤍 Peniaga dan rider kecil menghargainya.', 'Satu mesej, satu kebaikan 🌱 Terima kasih kerana ingat kepada kawan.'];
  var T = EN ? { b: 'Tell a friend', t: 'Who comes to mind?', s: 'Think of one person. We’ve written the message; change it if you like.', w: 'Send on WhatsApp', l: 'Other apps', c: 'Copy', cd: 'Copied ✓', n: 'Another message', y: 'Why it matters', x: 'Close', m: 'Your message', a: 'One more person', d: 'Done' }
    : { b: 'Beritahu kawan', t: 'Siapa yang terlintas?', s: 'Bayangkan seorang sahaja. Mesejnya sudah siap, boleh diubah ikut gaya anda.', w: 'Hantar di WhatsApp', l: 'App lain', c: 'Salin', cd: 'Disalin ✓', n: 'Ayat lain', y: 'Kenapa ini penting?', x: 'Tutup', m: 'Mesej anda', a: 'Seorang lagi', d: 'Selesai' };

  function css() {
    if (d.getElementById('bkCss')) return; var s = d.createElement('style'); s.id = 'bkCss';
    s.textContent = '#bkKad{box-sizing:border-box;position:relative;margin:16px 0;padding:18px 16px 16px;border-radius:18px;background:#fff;border:1px solid #dbe8e1;color:#10231b;text-align:left;font-size:14.5px;line-height:1.5}#bkKad.tepi{margin:16px}#bkKad .h{display:block;font-size:17px;line-height:1.35;font-weight:800;color:#10231b;padding-right:38px}#bkKad .j{margin:6px 0 0;color:#3f564b}'
      + '#bkKad .tt{position:absolute;top:6px;right:6px;width:44px;height:44px;border:0;background:transparent;color:#4d6359;font-size:16px}#bkKad summary{display:list-item;box-sizing:border-box;min-height:44px;padding:12px 0 0;cursor:pointer;font-weight:700;font-size:13.5px;color:#3f564b}#bkKad details div{padding:2px 0 6px;color:#3f564b;font-size:14px}'
      + '#bkKad .g,#bkS .g{display:flex;align-items:center;justify-content:center;gap:8px;box-sizing:border-box;width:100%;min-height:50px;margin-top:10px;border:0;border-radius:14px;background:#0b6b47;color:#fff;font:inherit;font-size:16px;font-weight:800;cursor:pointer}'
      + 'html[data-theme=dark] #bkKad{background:#0D281E;border-color:#1F4536;color:#E9F5EF}html[data-theme=dark] #bkKad .h{color:#F2FAF6}html[data-theme=dark] #bkKad :is(.j,summary,details div,.tt){color:#B9D0C5}html[data-theme=dark] #bkKad .g{background:#12895C}'
      + '#bkS{position:fixed;inset:0;z-index:99990;background:rgba(4,20,14,.58);display:flex;align-items:flex-end;justify-content:center;font-family:inherit}#bkS *{box-sizing:border-box}#bkS .p{width:100%;max-width:520px;max-height:92vh;overflow:auto;background:#fff;color:#10231b;border-radius:24px 24px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom));text-align:left}'
      + '#bkS .a{display:flex;align-items:flex-start;gap:8px}#bkS .a b{flex:1;font-size:20px;line-height:1.3;color:#10231b}#bkS .a button{width:44px;height:44px;margin:-8px -8px 0 0;border:0;background:transparent;color:#4d6359;font-size:18px}#bkS .k{margin:2px 0 12px;font-size:14.5px;line-height:1.5;color:#3f564b}'
      + '#bkS .o{display:grid;grid-template-columns:1fr 1fr;gap:8px}#bkS .o button{display:flex;align-items:center;gap:8px;min-height:54px;padding:8px 12px;border:1.5px solid #cfe0d8;border-radius:14px;background:#fff;color:#10231b;font:inherit;font-size:14px;font-weight:700;line-height:1.3;text-align:left;cursor:pointer}#bkS .o button[aria-pressed=true]{border-color:#0b6b47;background:#eaf5ef}#bkS .o i{font-style:normal;font-size:20px}'
      + '#bkS label{display:flex;align-items:center;justify-content:space-between;min-height:44px;margin-top:8px;font-size:13.5px;font-weight:700;color:#3f564b!important}#bkS label button{min-height:44px;border:0;background:transparent;color:#0b6b47;font:inherit;font-weight:800;padding:0 4px}#bkS textarea{display:block;width:100%;min-height:150px;padding:12px;border:1.5px solid #cfe0d8;border-radius:14px;background:#f6faf8!important;color:#10231b!important;font:inherit;font-size:16px;line-height:1.5;resize:vertical}'
      + '#bkS .d{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}#bkS .d button{min-height:48px;border:1.5px solid #cfe0d8;border-radius:14px;background:#fff;color:#10231b;font:inherit;font-size:15px;font-weight:700}#bkS .z{text-align:center;padding:18px 4px 4px}#bkS .z i{font-style:normal;font-size:46px;display:block}#bkS .z b{display:block;font-size:19px;line-height:1.4;margin:8px 0 4px;color:#10231b}';
    d.head.appendChild(s);
  }
  var el = function (n, c, t) { var e = d.createElement(n); if (c) e.className = c; if (t != null) e.textContent = t; if (n === 'button') e.type = 'button'; return e; };
  function mesej(k, kd, n) {
    var o = ORANG[k], A = EN && ORANG_EN[k] ? ORANG_EN[k][1] : o[2], u = o[3] === '@' ? kd.url : U + o[3];
    var t = A[n % A.length].replace('{k}', kd ? kd.nama : '') + '\n' + u; return g.MRKRef ? g.MRKRef.t(t) : t;
  }
  function buka(r) {
    css(); r = r || PERANAN; var lama = d.getElementById('bkS'); if (lama) return;
    var kd = kedai(), S = SUSUN[r].filter(function (k) { return ORANG[k][3] !== '@' || kd; }); if (r === 'customer' && kd) S = ['suka'].concat(S).slice(0, 4); if (r === 'vendor' && !kd) S = ['lapar', 'masak', 'kerja', 'hantar'];
    var w = el('div'), p = el('div', 'p'), pilih = S[0], n = Math.floor(Math.random() * 2), fokus = d.activeElement; w.id = 'bkS'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', T.b);
    var a = el('div', 'a'), x = el('button', '', '✕'); x.setAttribute('aria-label', T.x); a.appendChild(el('b', '', T.t)); a.appendChild(x); p.appendChild(a); p.appendChild(el('div', 'k', T.s));
    var o = el('div', 'o'), ta = el('textarea'), lb = el('label', '', T.m), ny = el('button', '', '↻ ' + T.n); ta.setAttribute('aria-label', T.m); lb.appendChild(ny);
    S.forEach(function (k) { var b = el('button'); b.dataset.o = k; b.appendChild(el('i', '', ORANG[k][0])); b.appendChild(el('span', '', EN && ORANG_EN[k] ? ORANG_EN[k][0] : ORANG[k][1])); b.onclick = function () { pilih = k; lukis(); }; o.appendChild(b); });
    var lukis = function () { [].forEach.call(o.children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.o === pilih)); }); ta.value = mesej(pilih, kd, n); ny.style.visibility = (EN && ORANG_EN[pilih] ? ORANG_EN[pilih][1] : ORANG[pilih][2]).length > 1 ? '' : 'hidden'; };
    ny.onclick = function (e) { e.preventDefault(); n++; lukis(); };
    var ws = el('button', 'g', '💬 ' + T.w), dd = el('div', 'd'), ln = el('button', '', '📲 ' + T.l), sl = el('button', '', '📋 ' + T.c); ws.dataset.w = 1; dd.appendChild(ln); dd.appendChild(sl);
    [o, lb, ta, ws, dd].forEach(function (e) { p.appendChild(e); }); w.appendChild(p); d.body.appendChild(w); lukis();
    var siap = function () {
      simpan({ s: Date.now() }); try { if (g.MRKKesan) g.MRKKesan.shared(); } catch (e) {}
      p.textContent = ''; var z = el('div', 'z'), b1 = el('button', 'g', '🤍 ' + T.a), d2 = el('div', 'd'), b2 = el('button', '', T.d); z.appendChild(el('i', '', '🌱')); z.appendChild(el('b', '', pick('bkSyukur', SYUKUR))); p.appendChild(z); p.appendChild(b1); d2.style.gridTemplateColumns = '1fr'; d2.appendChild(b2); p.appendChild(d2);
      b1.onclick = function () { buang(true); buka(r); }; b2.onclick = function () { tutup(); }; var c = d.getElementById('bkKad'); if (c) c.remove();
    };
    var wa = function () { g.open('https://wa.me/?text=' + encodeURIComponent(ta.value), '_blank', 'noopener'); siap(); };
    var salin = function () { var ok = function () { sl.textContent = T.cd; simpan({ s: Date.now() }); setTimeout(function () { sl.textContent = '📋 ' + T.c; }, 2000); }, lamaCara = function () { ta.select(); try { d.execCommand('copy') && ok(); } catch (e) {} }; navigator.clipboard ? navigator.clipboard.writeText(ta.value).then(ok, lamaCara) : lamaCara(); };
    ws.onclick = wa; sl.onclick = salin; if (!navigator.share) { ln.remove(); dd.style.gridTemplateColumns = '1fr'; }
    ln.onclick = function () { navigator.share({ text: ta.value }).then(siap, function (e) { if (e && e.name !== 'AbortError') salin(); }); };
    /* Butang Back telefon menutup helaian, bukan keluar app */
    var tolak = false, onPop = function () { tolak = false; buang(); }, kunci = function (e) { if (e.key === 'Escape') tutup(); };
    function buang(kekal) { g.removeEventListener('popstate', onPop); d.removeEventListener('keydown', kunci); w.remove(); if (tolak && !kekal) { tolak = false; try { if (history.state && history.state.bk) history.back(); } catch (e) {} } try { fokus && fokus.focus && fokus.focus({ preventScroll: true }); } catch (e) {} }
    function tutup() { buang(); }
    try { if (!(history.state && history.state.bk)) history.pushState({ bk: 1 }, ''); tolak = true; g.addEventListener('popstate', onPop); } catch (e) {}
    d.addEventListener('keydown', kunci); x.onclick = tutup; w.onclick = function (e) { if (e.target === w) tutup(); }; p.tabIndex = -1; p.style.setProperty('outline', 'none', 'important'); p.focus({ preventScroll: true });
  }

  /* Butang "Beritahu kawan" / "Ajak jiran" yang sedia ada (skrin kosong & kad kejayaan) memakai helaian yang sama. */
  d.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[data-cta="kongsi"]'); if (!a) return; e.preventDefault(); buka(); }, true);

  /* Tempat kad di setiap app: [pemilih, sebelum/selepas, syarat]. Sentiasa di bawah kerja utama. */
  var TEMPAT = { customer: ['.foot', 'sebelum'], 'customer-shop': ['#v', 'selepas'], 'customer-track': ['#again2', 'selepas', function () { var a = d.getElementById('again2'); return a && !a.classList.contains('hide'); }], rider: ['#list', 'selepas'], vendor: ['#ohist', 'selepas'],
    'kedai-dicari': ['.wrap', 'selepas'], komuniti: 0, akaun: 0, akademi: 0, aktiviti: 0, rewards: 0, 'customer-rewards': 0, cadangan: 0, langganan: 0, 'menu-harian': 0, vip: 0, selamat: 0, alat: 0, pasar: 0, beramai: 0, bazar: 0, borong: 0, servis: 0, ebaucar: 0 };
  function kad() {
    if (!(P in TEMPAT) || d.getElementById('bkKad')) return true; var X = TEMPAT[P] || ['main', 'selepas'], t = d.querySelector(X[0]); if (!t || X[2] && !X[2]()) return false;
    var i = ingat(), kini = Date.now(); if (kini - (i.x || 0) < 7 * 864e5 || kini - (i.s || 0) < 864e5) return true;   // ditutup: diam 7 hari · sudah berkongsi: diam sehari
    if (d.querySelector('a[data-cta="kongsi"]')) return true;   // skrin kosong sudah ada butang yang sama
    if (d.getElementById('app') && d.getElementById('app').classList.contains('hide')) return false;   // belum log masuk
    css(); var k = pick('bkKad' + PERANAN, EN ? KAD_EN : KAD[PERANAN]), c = el('div'), x = el('button', 'tt', '✕'), dt = el('details'), b = el('button', 'g', '💬 ' + T.b); c.id = 'bkKad'; x.setAttribute('aria-label', T.x);
    dt.appendChild(el('summary', '', T.y)); dt.appendChild(el('div', '', k[1])); [el('span', 'h', k[0]), x, dt, el('div', 'j', k[2]), b].forEach(function (e) { c.appendChild(e); });
    if (!t.parentElement.matches('.pad,.wrap') || P === 'customer') c.className = 'tepi';
    x.onclick = function () { simpan({ x: Date.now() }); c.remove(); }; b.onclick = function () { buka(); };
    t.parentNode.insertBefore(c, X[1] === 'sebelum' ? t : t.nextSibling); return true;
  }
  g.MRKBeritahu = { buka: buka, kad: kad, mesej: mesej, ORANG: ORANG, ORANG_EN: ORANG_EN, KAD: KAD, TEMPAT: TEMPAT };
  var n = 0; (function cuba() { if (kad() || ++n > 400) return; setTimeout(cuba, n < 20 ? 1500 : 5000); })();
})(window, document);
