/* MYRIDERKU — 🎁 Ganjaran & VIP (paparan Pelanggan). Mata & tahap dikira PELAYAN (vip.js) daripada pesanan selesai sebenar. */
(function () {
  'use strict';
  var M = document.getElementById('vp');
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rm = function (n) { return 'RM' + (+n || 0).toFixed(2); };
  function wait(n) { return new Promise(function (ok) { (function t(i) { if (window.MYRIDERKU_V81 && MYRIDERKU_V81.vip) return ok(true); if (i > 40) return ok(false); setTimeout(function () { t(i + 1); }, 250); })(0); }); }
  function off(msg) { M.innerHTML = '<div class="vp-card"><h3>🎁 Ganjaran &amp; VIP akan datang</h3><div class="vp-mut">' + esc(msg || 'Mata dan tahap VIP akan dikira daripada pesanan sebenar apabila dilancarkan.') + '</div><p><a href="customer.html">← Kembali</a></p></div>'; }

  async function load(fresh) {
    if (!(await wait())) return off('Sambungan belum sedia. Cuba muat semula.');
    try { if (window.MRAuth) await MRAuth.require({ reason: 'Setiap pesanan anda sebenarnya mengumpul mata — rugi kalau tak tahu! Log masuk untuk melihat mata & tahap VIP anda.' }); } catch (_) { return off('Sila log masuk untuk melihat mata & tahap VIP anda.'); }
    var r;
    try { r = (await MYRIDERKU_V81.vip('saya', fresh ? { fresh: true } : {})).data; } catch (e) { M.innerHTML = '<div class="vp-card" style="color:#B42318">' + esc(e.message || e) + '</div>'; return; }
    if (!r || !r.on) return off();
    var pct = r.next ? Math.min(100, Math.round(100 * (r.pts - (r.tiers.find(function (t) { return t.k === r.tier; }) || { min: 0 }).min) / Math.max(1, r.next.min - (r.tiers.find(function (t) { return t.k === r.tier; }) || { min: 0 }).min))) : 100;
    var h = '<div class="vp-hero ' + esc(r.tier) + '"><small>Tahap anda</small><b class="t">' + esc(r.e + ' ' + r.tierN) + '</b>'
      + '<div class="pts"><b>' + r.pts + '</b> mata · ' + r.n + ' pesanan selesai (12 bulan)</div>'
      + '<div class="vp-bar"><i style="width:' + pct + '%"></i></div>'
      + '<small>' + (r.next ? 'Lagi <b>' + r.next.baki + '</b> mata ke ' + esc(r.next.e + ' ' + r.next.n) : 'Tahap tertinggi — terima kasih kerana setia! 💎') + '</small></div>';
    h += '<div class="vp-card"><h3>Faedah tahap anda</h3>' + r.perks.map(function (p) { return '<div class="vp-t"><em>✅</em><span>' + esc(p) + '</span></div>'; }).join('') + '</div>';
    h += '<div class="vp-card"><h3>Semua tahap</h3>' + r.tiers.map(function (t) { return '<div class="vp-t' + (t.k === r.tier ? ' on' : '') + '"><em>' + esc(t.e) + '</em><span>' + esc(t.n) + (t.k === r.tier ? ' · anda di sini' : '') + '</span><small>' + (t.min ? t.min + ' mata' : 'Mula') + '</small></div>'; }).join('') + '</div>';
    h += '<div class="vp-card" id="vpVc"><h3>🎟️ Baucar VIP kedai</h3><div class="vp-mut">Mencari baucar VIP di kedai berdekatan…</div></div>';
    h += '<div class="vp-card"><h3>Cara kumpul mata</h3><div class="vp-mut">• 1 mata bagi setiap RM1 pesanan yang <b>selesai</b> (penghantaran Rider &amp; kedai).<br>• Pesanan batal atau dipulangkan tidak dikira.<br>• Mata dikira bagi 12 bulan terakhir.</div>'
      + '<button type="button" id="vpR" style="margin-top:10px;border:1px solid #E5DAD6;background:#fff;border-radius:12px;padding:9px 12px;font:inherit;font-weight:700">🔄 Kira semula sekarang</button></div>';
    M.innerHTML = h;
    document.getElementById('vpR').onclick = function () { M.innerHTML = '<div class="vp-card vp-mut">Mengira semula…</div>'; load(true); };
    vouchers(r);
  }
  async function vouchers(r) {
    var box = document.getElementById('vpVc'); if (!box) return;
    var shops = [];
    try { var raw = localStorage.getItem('mrk-recent-shops') || localStorage.getItem('rkb-recent-shops') || '[]'; shops = (JSON.parse(raw) || []).map(function (x) { return typeof x === 'string' ? x : x && (x.v || x.id); }).filter(Boolean).slice(0, 8); } catch (_) {}
    if (!shops.length || !MYRIDERKU_V81.voucher) { box.innerHTML = '<h3>🎟️ Baucar VIP kedai</h3><div class="vp-mut">Kedai boleh tawarkan baucar khas untuk ahli VIP. Lihat tanda 🥈🥇💎 pada baucar di halaman kedai.</div><p><a href="customer-shop.html">Pergi ke kedai →</a></p>'; return; }
    var out = [];
    await Promise.all(shops.map(async function (v) { try { var L = (await MYRIDERKU_V81.voucher('list', { v: v })).data; (L.items || []).forEach(function (x) { if (x.tier) out.push({ v: v, x: x }); }); } catch (_) {} }));
    box.innerHTML = '<h3>🎟️ Baucar VIP kedai</h3>' + (out.length ? out.map(function (o) { return '<div class="vp-v"><b>' + esc(o.x.code) + '</b><span>' + o.x.pct + '%' + (+o.x.min ? ' · min ' + rm(o.x.min) : '') + ' · VIP ' + esc(o.x.tierN) + '+</span><a href="customer-shop.html?v=' + encodeURIComponent(o.v) + '">Guna →</a></div>'; }).join('')
      : '<div class="vp-mut">Belum ada baucar VIP di kedai yang anda lawati. Teruskan memesan dari kedai kegemaran — bila kedai menawarkan baucar khas VIP, ia akan muncul di sini.</div><p><a href="customer-shop.html">Pergi ke kedai →</a></p>');
  }
  load(false);
})();
