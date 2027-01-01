/* 🔗 Butang Kongsi di kepala halaman yang belum ada butang kongsi. Kod Affiliate dimasukkan oleh mrk-ref.js.
   Pautan sentiasa bersih (tiada ?kod atau data peribadi dari alamat semasa). Ayat bergilir. */
(function () {
  'use strict';
  var J = ' Ramai yang rasa begitu 🤍', S = {
    pasar: ['Ada barang elok yang dah lama tak guna?' + J + ' Iklankan percuma di Pasar MYRIDERKU 👇', 'Stor rumah makin penuh? 📦 Barang yang kita tak guna mungkin sedang dicari jiran. Cuba Pasar MYRIDERKU 👇', 'Nak jual barang tapi risau berurusan dengan orang jauh?' + J + ' Cuba jual-beli dengan jiran di Pasar MYRIDERKU 👇'],
    beramai: ['Nak beli tapi seorang diri rasa berat?' + J + ' Jom beli beramai-ramai di MYRIDERKU 👇', 'Lebih seronok bila beli bersama 👥 Ajak jiran dan kawan, tengok di MYRIDERKU 👇'],
    bazar: ['Penat bersesak mencari juadah berbuka?' + J + ' Tengok Bazar Ramadan di MYRIDERKU 👇', 'Tak sempat singgah bazar hari ini? 🏮 Cuba lihat juadah kedai tempatan di MYRIDERKU 👇'],
    borong: ['Beli stok sikit-sikit, penat berulang?' + J + ' Tengok Pasar Borong MYRIDERKU 👇', 'Kedai perlukan stok? 🏭 Cuba lihat Pasar Borong MYRIDERKU 👇'],
    servis: ['Paip bocor atau aircond tak sejuk, tak tahu nak cari siapa?' + J + ' Tengok Servis Rumah MYRIDERKU 👇', 'Rumah perlukan bantuan kecil? 🛠️ Cuba cari di Servis Rumah MYRIDERKU 👇'],
    ebaucar: ['Nak beri hadiah tapi tak tahu nak beli apa?' + J + ' Tengok E-baucar Hadiah MYRIDERKU 👇', 'Jauh di mata, dekat di hati 🎁 Lihat E-baucar Hadiah MYRIDERKU 👇'],
    runner: ['Barang nak dihantar tapi tak sempat keluar?' + J + ' Tengok cara guna runner MYRIDERKU 👇', 'Perlukan orang tolong belikan atau hantarkan? 🛵 Baca di sini 👇'],
    'hantar-makanan': ['Lapar tapi tak sempat keluar?' + J + ' Tengok cara pesan dari kedai tempatan 👇', 'Kedai kegemaran jauh sikit hari ini? 🍛 Baca cara pesan di MYRIDERKU 👇'],
    'kerja-rider': ['Cari kerja yang boleh ikut masa sendiri?' + J + ' Baca tentang jadi Rider MYRIDERKU 👇', 'Ada motosikal dan mahu bantu jiran? 🛵 Baca tentang jadi Rider MYRIDERKU 👇'],
    'jual-online': ['Masakan sedap tapi pelanggan belum ramai tahu?' + J + ' Baca cara buka kedai di MYRIDERKU 👇', 'Nak jual online tapi tak tahu nak mula? 🏪 Baca panduan mudah ini 👇'],
    'delivery-malaysia': ['Hungry, or need something sent across town? 🤍 See how MYRIDERKU works 👇', 'New in Malaysia and need local delivery? 🛵 Here is a simple guide 👇']
  };
  function mula() {
    var f = (location.pathname.split('/').pop() || '').replace(/\.html$/, ''), A = S[f], h = document.querySelector('header');
    if (!A || !h || document.getElementById('mrkKongsi')) return;
    var en = f === 'delivery-malaysia', L = en ? 'Share' : 'Kongsi', gelap = h.classList.contains('hd'), i = Date.now() % A.length, b = document.createElement('button');
    b.type = 'button'; b.id = 'mrkKongsi'; b.textContent = L;
    b.style.cssText = 'min-height:44px;padding:0 16px;border-radius:999px;font:inherit;font-size:14px;font-weight:700;line-height:1;flex:none;cursor:pointer;margin-left:auto;' + (gelap ? 'border:1px solid rgba(255,255,255,.55);background:rgba(255,255,255,.14);color:#fff' : 'border:1.5px solid #E3D3CF;background:#fff;color:#1D1517');
    if (gelap) { h.style.display = 'flex'; h.style.alignItems = 'center'; h.style.gap = '10px'; }
    else { var l = h.querySelector('a:last-of-type'); if (l) { l.style.marginLeft = 'auto'; b.style.marginLeft = '12px'; } }
    b.onclick = function () {
      var t = A[i++ % A.length] + '\nhttps://myriderku.com/' + f + '.html' + (f === 'pasar' ? '?jual=1' : ''); if (window.MRKRef) t = window.MRKRef.t(t);
      var wa = function () { location.href = 'https://wa.me/?text=' + encodeURIComponent(t); };
      if (navigator.share) navigator.share({ text: t }).catch(function (e) { if (e && e.name !== 'AbortError') wa(); });
      else if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { b.textContent = en ? 'Copied ✓' : 'Disalin ✓'; setTimeout(function () { b.textContent = L; }, 2000); }).catch(wa);
      else wa();
    };
    h.appendChild(b);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mula); else mula();
})();
