/* MYRIDERKU — pop up "Cara jana pendapatan" (muncul sendiri, sopan, tidak mengganggu).
   - Hanya bila suis Admin "janaPendapatan" HIDUP (callable jana('on')); tiada suis baharu, tiada perubahan backend.
   - Muncul selepas pengguna melihat app ~15 saat; paling kerap sekali setiap 3 hari, maksimum 3 kali.
     Tekan "Jangan tunjuk lagi" untuk berhenti terus. Butang Back telefon menutupnya.
   - Tiada kadar komisen atau angka pendapatan didedahkan. */
(function () {
  'use strict';
  var K = 'mrk_jn_tip', now = Date.now(), st;
  try { st = JSON.parse(localStorage.getItem(K) || '{}'); } catch (_) { st = {}; }
  if (st.off || (st.n || 0) >= 3 || (st.t && now - st.t < 3 * 864e5)) return;
  var pg = (location.pathname.split('/').pop() || '').toLowerCase();
  var ROLE = /^rider/.test(pg) ? 'r' : /^vendor/.test(pg) ? 'v' : 'c';
  var W = {
    c: [['🛵', 'Jadi Rider MYRIDERKU', 'Ada motor? Ambil order bila lapang, waktu kerja anda tentukan sendiri.'],
        ['🏪', 'Buka kedai percuma', 'Jual makanan / barang anda. Pelanggan sekitar boleh terus pesan dan Rider hantar.'],
        ['🔗', 'Kongsi & dapat ganjaran', 'Kongsi pautan Affiliate kedai kegemaran. Bila kawan beli, anda dapat ganjaran.']],
    r: [['🔗', 'Kongsi pautan Affiliate', 'Kongsi kedai & produk kepada kawan. Ganjaran masuk bila mereka beli.'],
        ['🏪', 'Jemput kedai sertai', 'Kenalkan kedai berhampiran kepada MYRIDERKU. Lebih banyak kedai = lebih banyak order untuk anda.'],
        ['⭐', 'Naik peringkat', 'Prestasi baik membuka lebih banyak peluang order.']],
    v: [['📣', 'Affiliate untuk produk anda', 'Biar pelanggan & Rider promosikan produk anda. Anda tetapkan ganjaran mereka.'],
        ['🧾', 'Poster QR kaunter', 'Pelanggan imbas di kedai dan pesan semula dari rumah.'],
        ['⚡', 'Flash Sale & baucar', 'Tarik pelanggan baharu pada waktu kedai lengang.']]
  };
  var T = { c: 'BOSS juga boleh jana pendapatan 💰', r: 'Tambah pendapatan anda 💰', v: 'Lebih banyak jualan untuk kedai anda 💰' };

  function save() { try { localStorage.setItem(K, JSON.stringify(st)); } catch (_) {} }
  function show() {
    if (document.hidden || document.getElementById('jnTip')) return;
    if (document.querySelector('#mtX, #mtP, #tmS.on, body.tm-l, #mrkIs.on, .order-compact[open], [role="dialog"][open]')) { setTimeout(show, 20000); return; }
    st.n = (st.n || 0) + 1; st.t = Date.now(); save();
    var css = '#jnTipBg{position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:99990}' +
      '#jnTip{position:fixed;left:0;right:0;bottom:0;z-index:99991;background:#fff;color:#13213C;border-radius:22px 22px 0 0;padding:20px 18px max(18px,env(safe-area-inset-bottom));box-shadow:0 -12px 40px rgba(0,0,0,.25);max-height:86vh;overflow:auto;animation:jnUp .25s ease;font-family:inherit}' +
      '#jnTip h3{margin:0 0 4px;font-size:19px}#jnTip p.s{margin:0 0 12px;color:#5B6B80;font-size:14px}' +
      '#jnTip .w{display:flex;gap:12px;align-items:flex-start;padding:12px;border:1.5px solid #F5C451;background:#FFF8E6;border-radius:14px;margin:0 0 8px}#jnTip .w span{font-size:26px;line-height:1}#jnTip .w b{display:block;font-size:15px}#jnTip .w small{color:#5B4A2A;font-size:13px;line-height:1.45}' +
      '#jnTip a.go{display:block;text-align:center;margin:12px 0 8px;padding:14px;border-radius:14px;background:#D3122A;color:#fff;font-weight:800;text-decoration:none;font-size:16px}' +
      '#jnTip .row{display:flex;gap:8px}#jnTip .row button{flex:1;padding:11px;border-radius:12px;border:1.5px solid #d1d5db;background:#fff;color:#334155;font-weight:700;font-size:14px}' +
      '@keyframes jnUp{from{transform:translateY(60px);opacity:.3}to{transform:none;opacity:1}}';
    var s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
    var bg = document.createElement('div'); bg.id = 'jnTipBg';
    var d = document.createElement('div'); d.id = 'jnTip'; d.setAttribute('role', 'dialog');
    d.innerHTML = '<h3>' + T[ROLE] + '</h3><p class="s">Tiga cara mudah bersama MYRIDERKU:</p>' +
      W[ROLE].map(function (x) { return '<div class="w"><span>' + x[0] + '</span><div><b>' + x[1] + '</b><small>' + x[2] + '</small></div></div>'; }).join('') +
      '<a class="go" href="jana.html">📈 Lihat cara langkah demi langkah ›</a>' +
      '<div class="row"><button type="button" data-j="later">Nanti</button><button type="button" data-j="off">Jangan tunjuk lagi</button></div>';
    document.body.appendChild(bg); document.body.appendChild(d);
    var pushed = false;
    function hide() { bg.remove(); d.remove(); s.remove(); }
    function close() { if (pushed && history.state && history.state.jnTip) history.back(); else hide(); }
    window.addEventListener('popstate', function f() { if (document.getElementById('jnTip')) hide(); window.removeEventListener('popstate', f); });
    try { history.pushState({ jnTip: 1 }, ''); pushed = true; } catch (_) {}
    bg.onclick = close;
    d.addEventListener('click', function (e) {
      var b = e.target.closest('[data-j]'); if (!b) return;
      if (b.dataset.j === 'off') { st.off = 1; save(); }
      close();
    });
    d.querySelector('a.go').addEventListener('click', function () { st.off = 1; save(); });
  }
  function check() {
    var V = window.MYRIDERKU_V81; if (!V || !V.jana) return;
    V.jana('on', {}).then(function (r) { if (r && r.data && r.data.on) setTimeout(show, 15000); }).catch(function () {});
  }
  if (document.readyState === 'complete') setTimeout(check, 1500); else window.addEventListener('load', function () { setTimeout(check, 1500); });
})();
