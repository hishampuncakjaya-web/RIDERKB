/* MYRIDERKU — butang ⓘ penerangan ringkas di halaman Admin.
   Paparan sahaja: tidak mengubah data, formula atau fungsi butang asal.
   Tambah penerangan baharu dengan atribut data-info="Tajuk|Penerangan" pada mana-mana elemen,
   atau tambah entri dalam senarai T di bawah (padanan ikut id atau permulaan teks tajuk). */
(function () {
  'use strict';
  var T = {
    /* Kewangan */
    '#togR': ['Wallet Rider automatik', 'HIDUP: bila pesanan selesai, pendapatan Rider terus masuk wallet dan komisen tunai terus ditolak.\nMATI: entri hanya direkod; Admin perlu kenakan sendiri.\nCadangan: biar HIDUP.'],
    '#togA': ['Wallet Kedai automatik', 'HIDUP: hasil jualan online Kedai terus masuk wallet Kedai.\nMATI: hasil jualan hanya direkod; Admin kenakan sendiri.'],
    '#actF': ['Formula Pengasas', 'Mengaktifkan formula komisen rasmi bagi pesanan BAHARU sahaja. Pesanan lama tidak berubah. Perlu taip AKTIF untuk sahkan.'],
    '#rec': ['Rekonsiliasi Billplz', 'Semak semula bayaran FPX/Billplz yang tersangkut (contohnya pelanggan sudah bayar tetapi status belum dikemas kini). Selamat ditekan bila-bila masa: bayaran yang sama tidak akan dikira dua kali.'],
    '#k1r': ['Muat semula', 'Ambil senarai bayaran Transfer/QR terkini.'],
    '#padKey': ['Jana kunci baharu', 'Menghasilkan kunci rahsia untuk MacroDroid di telefon Admin. Kunci dipaparkan SEKALI sahaja. Jika dijana semula, kunci lama terus tidak berfungsi dan MacroDroid perlu dikemas kini.'],
    '#pSave': ['Akaun bayaran rasmi', 'Nama bank, nombor akaun dan QR yang dipaparkan kepada pelanggan semasa bayar Transfer/QR. Pastikan betul sebelum simpan.'],
    '#padOn': ['Padankan Bayaran QR', 'Kesan duit masuk QRPayBiz secara automatik dan tandakan pesanan yang sepadan. Admin tetap tekan Sahkan sendiri, jadi tiada bayaran disahkan tanpa semakan.'],
    'h2:Bayaran Transfer / QR': ['Bayaran Transfer / QR', 'Pesanan yang pelanggan bayar dahulu. Semak duit benar-benar masuk ke akaun MYRIDERKU, masukkan rujukan dan tekan Sahkan. Selepas disahkan barulah Rider dicari.'],
    'h2:💸 Bayaran perlu dipulangkan': ['Perlu refund', 'Pelanggan yang sudah bayar tetapi pesanan batal / tamat. Pulangkan duit mereka dan tandakan selesai.'],
    'h2:Status formula': ['Status formula kewangan', 'Menunjukkan formula komisen yang sedang aktif dan suis wallet automatik.'],
    'h2:Ringkasan ledger': ['Buku akaun 30 hari', 'Setiap ringgit yang bergerak dalam MYRIDERKU dicatat di sini. Nombor tolak (–) = duit ditolak daripada wallet. Pasangan seperti "Pengeluaran ditahan" dan "Tahanan dilepaskan" yang sama nilai bermaksud tiada duit hilang.'],
    'h2:Ganjaran Affiliate': ['Ganjaran Affiliate', 'Komisen Affiliate yang menunggu kelulusan Admin. Luluskan hanya selepas pesanan berkaitan selesai dan tiada refund.'],
    'h2:🎬 Video Affiliate': ['Video Affiliate', 'Video promosi yang dihantar Affiliate. Tonton dahulu; luluskan hanya jika sopan, tepat dan tiada maklumat palsu.'],
    'h2:Bendera anti-penipuan': ['Anti-penipuan', 'Akaun yang dikesan mencurigakan (contohnya banyak akaun dari telefon yang sama). Semak sebelum ambil tindakan; bendera bukan bukti muktamad.'],
    'h2:Pengesahan Maklumat Bank': ['Pengesahan bank', 'Sahkan nama pemilik akaun bank sama dengan nama pengguna. Pengeluaran hanya dibayar ke akaun yang disahkan.'],
    'h2:Permohonan pengeluaran': ['Pengeluaran', 'Permohonan keluar duit dari wallet. Duit ditahan dahulu; selepas Admin pindahkan ke bank, tandakan Dibayar. Jika ditolak, duit dipulangkan ke wallet.'],
    /* Kunci Ciri */
    'h2:🚨 Pesanan Tanpa Rider': ['Pesanan Tanpa Rider', 'Pesanan yang belum dapat Rider dalam masa ditetapkan. Admin boleh tugaskan Rider atau hubungi pelanggan.'],
    'h2:📅 Tempahan Berjadual': ['Tempahan Berjadual', 'Tempahan untuk masa akan datang. Sistem mula mencari Rider beberapa minit sebelum masa tempahan.'],
    'h2:🕖 Waktu Operasi': ['Waktu Operasi', 'Jam MYRIDERKU menerima tempahan, dan jarak carian Rider. Di luar waktu, pelanggan boleh jadualkan tempahan.'],
    'h2:📦 Pakej Jemput Kedai': ['Pakej Jemput Kedai', 'Hidupkan sekumpulan ciri untuk menarik kedai baharu dengan satu tekan. Ciri yang belum siap akan dilangkau.'],
    'h2:Ciri & status': ['Suis ciri', 'Setiap ciri baharu MATI secara lalai. Hidupkan satu demi satu dan uji. MATIKAN semula jika ada masalah: data tidak dipadam.'],
    'h2:🤖 Rider OS': ['Rider OS', 'Paparan Rider versi baharu untuk kumpulan perintis sahaja sebelum dibuka kepada semua.'],
    'h2:📷 Gambar Produk': ['Gambar Produk', 'Gambar produk disimpan di Cloudinary (percuma). Semak kuota supaya tidak melebihi had percuma.'],
    '#opSave': ['Simpan', 'Simpan waktu operasi dan jarak carian Rider. Butang bertukar ✓ Tersimpan bila berjaya.'],
    '#pkOn': ['Hidupkan semua', 'Hidupkan semua ciri dalam pakej. Boleh dimatikan semula satu persatu.'],
    /* Alat Kerja (admin.html) */
    'a[href="admin-kewangan.html"].hbtn': ['Kewangan', 'Sahkan bayaran QR, refund, pengeluaran, ledger dan bank.'],
    'a[href="admin-ciri.html"].hbtn': ['Kunci Ciri', 'Suis hidup/mati setiap ciri, waktu operasi dan tetapan Rider.'],
    'a[href="admin-hebahan.html"].hbtn': ['Hebahan', 'Hantar pengumuman kepada Rider, Kedai atau pelanggan dalam app.'],
    'a[href="admin-sokongan.html"].hbtn': ['Chat', 'Balas mesej pengguna yang menghubungi Admin dalam app.'],
    'a[href="admin-komuniti.html"].hbtn': ['Komuniti', 'Pantau dan sederhanakan hantaran komuniti.'],
    'a[href="admin-ai.html"].hbtn': ['AI & Prestasi', 'Tetapan pembantu AI dan mata prestasi Rider.'],
    '[data-a="assign"]': ['Tugaskan rider', 'Pilih Rider untuk pesanan ini. Status bertukar kepada "diterima" dan Rider dimaklumkan.'],
    '[data-a="status"]': ['Tukar status', 'Ubah status pesanan secara manual. Gunakan hanya jika perlu (contohnya Rider terlupa tekan selesai).'],
    '[data-a="del"]': ['Padam', 'Padam pesanan selamanya. Gunakan hanya untuk pesanan ujian / palsu. Untuk pesanan sebenar, tukar status kepada batal.'],
    '#csv': ['Eksport CSV', 'Muat turun senarai pesanan sebagai fail Excel/CSV.']
  };

  var css = '.mrkI{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;min-width:20px;margin-left:6px;border-radius:50%;border:1.5px solid currentColor;background:transparent;color:inherit;opacity:.6;font:700 12px/1 system-ui;cursor:pointer;padding:0;vertical-align:middle}' +
    '.mrkI:active{opacity:1}#mrkIbg{position:fixed;inset:0;background:rgba(15,23,42,.5);z-index:99998;display:none}#mrkIbg.on{display:block}' +
    '#mrkIs{position:fixed;left:0;right:0;bottom:0;z-index:99999;background:#fff;color:#172b45;border-radius:20px 20px 0 0;padding:18px 18px max(18px,env(safe-area-inset-bottom));box-shadow:0 -10px 40px rgba(0,0,0,.25);transform:translateY(110%);transition:transform .2s ease;max-height:70vh;overflow:auto}' +
    '#mrkIs.on{transform:none}#mrkIs b{display:block;font-size:17px;margin-bottom:8px}#mrkIs p{margin:0 0 14px;line-height:1.55;font-size:15px;white-space:pre-line}#mrkIs button{width:100%;padding:12px;border-radius:12px;border:0;background:#4A0B13;color:#fff;font-weight:800;font-size:15px}';

  var bg, sh, pushed = false;
  function build() {
    if (sh) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    bg = document.createElement('div'); bg.id = 'mrkIbg';
    sh = document.createElement('div'); sh.id = 'mrkIs'; sh.setAttribute('role', 'dialog');
    sh.innerHTML = '<b></b><p></p><button type="button">Faham ✓</button>';
    document.body.appendChild(bg); document.body.appendChild(sh);
    bg.onclick = close; sh.querySelector('button').onclick = close;
    window.addEventListener('popstate', function () { if (sh.classList.contains('on')) { pushed = false; hide(); } });
  }
  function hide() { sh.classList.remove('on'); bg.classList.remove('on'); }
  function close() { if (pushed && history.state && history.state.mrkI) { history.back(); } else hide(); }
  function open(t, x) {
    build(); sh.querySelector('b').textContent = 'ⓘ ' + t; sh.querySelector('p').textContent = x;
    sh.classList.add('on'); bg.classList.add('on');
    if (!(history.state && history.state.mrkI)) { history.pushState({ mrkI: 1 }, ''); pushed = true; }
  }
  window.MRKInfo = { open: open };

  function addI(el, t, x) {
    if (!el || el.dataset.mrkI) return; el.dataset.mrkI = '1';
    var b = document.createElement('button'); b.type = 'button'; b.className = 'mrkI'; b.textContent = 'i';
    b.setAttribute('aria-label', 'Maklumat: ' + t);
    b.onclick = function (e) { e.preventDefault(); e.stopPropagation(); open(t, x); };
    var tag = el.tagName;
    if (tag === 'H2' || tag === 'H3') { el.appendChild(b); }
    else if (tag === 'SELECT' || tag === 'A' || tag === 'BUTTON' || tag === 'INPUT') { el.insertAdjacentElement('afterend', b); }
    else el.appendChild(b);
  }
  function scan() {
    Object.keys(T).forEach(function (k) {
      var d = T[k];
      if (k.indexOf('h2:') === 0) {
        var pre = k.slice(3);
        document.querySelectorAll('h2').forEach(function (h) { if ((h.textContent || '').trim().indexOf(pre) === 0) addI(h, d[0], d[1]); });
      } else {
        try { document.querySelectorAll(k).forEach(function (el) { addI(el, d[0], d[1]); }); } catch (_) {}
      }
    });
    document.querySelectorAll('[data-info]').forEach(function (el) { var p = String(el.getAttribute('data-info')).split('|'); addI(el, p[0], p[1] || p[0]); });
  }
  var tm = 0;
  function later() { clearTimeout(tm); tm = setTimeout(scan, 250); }
  function start() { scan(); try { new MutationObserver(later).observe(document.body, { childList: true, subtree: true }); } catch (_) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
