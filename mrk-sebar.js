/* 📣 Sebar Sekarang (Dis 2026) — SATU tekan: idea hari ini → skrip + video + kapsyen + pautan pengguna sendiri → Kongsi.
   Kos sifar (semua dalam telefon). Idea harian ikut hari dalam minggu. Suis Admin: videoKilat. API: MRKSebar.go(role, o) · MRKSebar.idea(role) */
(function (g) {
  'use strict';
  if (g.MRKSebar) return;
  var IDEA = [ { kat: 'runcit', t: '🛒 Ahad — stok dapur untuk minggu depan' }, { kat: 'app', t: '📱 Isnin — mulakan minggu dengan lebih mudah' },
    { kat: 'makanan', t: '🍛 Selasa — makan tengah hari tanpa beratur' }, { kat: 'rider', t: '🛵 Rabu — ajak kawan jadi Rider' },
    { kat: 'vendor', t: '🏪 Khamis — jemput peniaga buka kedai' }, { kat: 'makanan', t: '🕌 Jumaat Berkat — sokong kedai makan tempatan' },
    { kat: 'pasar', t: '🏮 Sabtu — jelajah kedai tempatan' } ];
  var idea = function (role) { var x = IDEA[new Date().getDay()]; if (role === 'vendor') return { kat: 'makanan', t: '🏪 Kedai anda — promosikan kedai sendiri hari ini' }; if (role === 'rider' && x.kat === 'vendor') return { kat: 'rider', t: '🛵 Ajak kawan jadi Rider' }; return x; };
  var lang = function () { try { return localStorage.getItem('mrk_sk_lang') || 'ms'; } catch (e) { return 'ms'; } };
  function go(role, o) {
    o = o || {}; role = role || 'customer';
    if (!g.MRKSkrip || !g.MRKVidKilat) return;
    var id = idea(role), kat = o.kat || id.kat, l = lang(), r = g.MRKSkrip.build({ kat: kat, nama: o.nama || '', role: role, lang: l });
    g.MRKVidKilat.open({ role: role, kat: kat, nama: o.nama || '', url: o.url || null, imgUrl: o.imgUrl, skrip: r.s, lang: l, mode: 'babak', autoGo: true });
  }
  g.MRKSebar = { go: go, idea: idea };
})(window);
