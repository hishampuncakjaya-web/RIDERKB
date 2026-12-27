/* MYRIDERKU — Laci untuk halaman Admin khusus (admin-*.html) melalui MRKLaciHP. Paparan sahaja: tiada data, wang atau logik berubah.
   Prinsip: kerja utama halaman (senarai/baris gilir) kekal di atas & terbuka.
   • Panduan panjang (kotak .warn / kad "Cara guna…") → satu laci "Cara guna halaman ini" di atas (tertutup).
   • Kad tetapan, laporan & alat sampingan → laci berkategori di bawah, baris tertutup = Hook.
   • Pautan #kad dari menu Admin Pro membuka laci yang berkenaan secara automatik. */
(function () {
  'use strict';
  if (!window.MRKLaciHP) return;
  var pg = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
  var P = function () { return document.getElementById('app') || document.querySelector('main'); };
  var $ = function (s) { return function () { return document.querySelector(s); }; };
  var byT = function (re) {
    return function () {
      var p = P(); if (!p) return null;
      var cs = p.querySelectorAll(':scope > .card, :scope > details.card');
      for (var i = 0; i < cs.length; i++) { var h = cs[i].querySelector('h1,h2,h3,summary'); if (re.test(((h || cs[i]).textContent || '').trim())) return cs[i]; }
      return null;
    };
  };
  var info = function () {
    var p = P(); if (!p) return null;
    var w = p.querySelector(':scope > .warn'); if (w) return w;
    var cs = p.querySelectorAll(':scope > .card');
    for (var i = 0; i < cs.length; i++) if (/^\s*(Cara guna|Cara baca|Cara kerja|Penting|Adil kepada|Moderasi)/i.test(cs[i].textContent || '')) return cs[i];
    return null;
  };
  var bil = function (e) { var m = /\((\d+)\)/.exec((e.querySelector('h2,h3') || e).textContent || ''); return m && +m[1] ? { t: m[1] + ' rekod' } : {}; };

  var IS = {"Balasan Facebook & Messenger": ["Soalan yang lambat dijawab buat orang berpaling, dan ayat yang sama berulang nampak seperti robot.", "Pilih tempat dan jenis soalan di bawah, kemudian salin balasannya."], "Cara guna halaman ini": ["Halaman baharu boleh terasa mengelirukan, dan tindakan tersalah mengambil masa untuk dibetulkan.", "Baca panduan ringkas di bawah sebelum mula."], "Penyedia & Kawalan Kos": ["Tanpa had, penggunaan AI boleh melebihi bajet tanpa disedari.", "Tetapkan penyedia dan had kos di bawah."], "Penggunaan Bulan Ini": ["Penggunaan yang tidak dipantau boleh jadi kos yang mengejutkan di hujung bulan.", "Lihat angka sebenar bulan ini di bawah."], "Mata Prestasi & Ranking": ["Usaha Rider dan Vendor yang tidak dihargai lama-lama memudar semangatnya.", "Semak ranking daripada data sebenar di bawah."], "Aduan Tolong Belikan": ["Aduan yang lambat dijawab menghakis kepercayaan pelanggan.", "Semak dan selesaikan satu persatu di bawah."], "Kedai Paling Kerap Dibeli": ["Kedai yang pelanggan cari mungkin belum menyertai, dan peluang jualan mereka terlepas.", "Lihat senarai di bawah dan pilih kedai untuk dijemput."], "Pesanan Tanpa Rider": ["Pesanan yang lama menunggu membuat pelanggan kecewa dan makanan sejuk.", "Pantau dan tindak di bawah."], "Tempahan Berjadual": ["Tempahan yang terlupa boleh merosakkan majlis seseorang.", "Semak tempahan akan datang di bawah."], "Waktu Operasi MYRIDERKU": ["Pesanan di luar waktu operasi sukar dipenuhi dan pelanggan tertunggu.", "Tetapkan waktu operasi di bawah."], "Pakej Jemput Kedai": ["Menghidupkan ciri satu persatu memakan masa dan mudah tertinggal.", "Semak pakej di bawah dan hidupkan bila bersedia."], "MYRIDERKU AI": ["Tetapan yang tersembunyi mudah terlupa disemak.", "Lihat status di bawah; tetapan penuh di halaman MYRIDERKU AI."], "Rider OS — Kumpulan Perintis": ["Ciri yang dibuka terus kepada semua boleh mengganggu Rider jika ada masalah.", "Uji dengan kumpulan kecil di bawah dahulu."], "Gambar Produk (Cloudinary)": ["Gambar besar dalam pangkalan data memperlahankan app.", "Semak sambungan simpanan gambar di bawah."], "Command Intelligence": ["Tanpa data, tenaga mudah dihabiskan di tempat yang salah.", "Lihat ringkasan daripada pesanan sebenar di bawah."], "Metrik Pertumbuhan": ["Jika tidak tahu di mana pengguna berhenti, masalah yang sama terus berulang.", "Semak angka corong di bawah."], "Imbas Pesanan Lepas": ["Kedai yang dicari pelanggan boleh terlepas daripada senarai.", "Imbas semula pesanan lama di bawah."], "Ambang": ["Ambang terlalu rendah membanjiri senarai; terlalu tinggi melepaskan peluang.", "Laraskan di bawah dan semak hasilnya."], "Sejarah Hebahan": ["Mesej yang berulang membuat pengguna bosan dan mula mengabaikannya.", "Semak hebahan lepas di bawah sebelum hantar yang baharu."], "Status Formula Kewangan": ["Formula yang salah menjejaskan semua pihak.", "Semak statusnya di bawah."], "Ringkasan Ledger (30 hari)": ["Perbezaan kecil yang tidak disemak semakin sukar dikesan kemudian.", "Lihat ringkasan daripada ledger sebenar di bawah."], "Senarai MYRIDERKU Affiliate": ["Affiliate yang tidak diberi perhatian mudah rasa bersendirian dan berhenti.", "Lihat senarai yang berdaftar di bawah."], "Akaun Bayaran Rasmi": ["Butiran yang salah bermakna wang pelanggan tersalah hantar.", "Semak dua kali di bawah."], "Notifikasi Telefon (Push)": ["Tanpa notifikasi, pengguna terlepas balasan dan aktiviti.", "Semak tetapan notifikasi di bawah dan uji pada telefon."], "Tempoh Simpan Gambar": ["Gambar lama yang bertimbun memenuhkan storan.", "Semak tempoh simpanan di bawah dengan teliti sebelum menyimpan."], "Gambar Komuniti → Cloudinary": ["Gambar dalam pangkalan data membuatkan app berat dan lambat.", "Semak simpanan gambar di bawah."], "Pengumuman Komuniti": ["Berita penting yang tidak diumumkan menimbulkan tanda tanya.", "Tulis pengumuman rasmi di bawah."], "Rekod Lencana": ["Pemberian tanpa rekod boleh dipersoalkan sebagai tidak adil.", "Semak rekod di bawah."], "Peserta Komuniti": ["Ahli yang tidak disapa boleh menjauh perlahan-lahan.", "Kenali peserta di bawah."], "Siaran Terkini": ["Siaran yang tidak disemak boleh melukai atau mengelirukan jiran lain.", "Semak siaran terbaru di bawah."], "Kegiatan Sosial": ["Kegiatan baik boleh sepi jika tiada siapa perasan.", "Lihat kegiatan yang dianjurkan di bawah."], "Senarai Kawasan": ["Kawasan yang sunyi mudah terlepas daripada perhatian.", "Semak kawasan berdaftar di bawah."], "Semak / Pulihkan Pelanggan": ["Sekatan yang tersilap merugikan pelanggan jujur.", "Semak dan pulihkan di bawah jika wajar."], "Pautan Hantar Siap": ["Menaip alamat dan butiran berulang kali memakan masa dan mudah tersilap.", "Sediakan pautan siap di bawah."], "Balasan Pantas": ["Soalan sama yang lambat dijawab membuat pelanggan menunggu.", "Salin jawapan siap di bawah."], "Arahan AI Agent WhatsApp": ["Jawapan AI tanpa arahan boleh tersasar daripada polisi.", "Salin arahan siap di bawah."]};
  var REL = ['Ramai yang mengurus platform rasa begini 🤍', 'Kita semua pernah terlepas perkara begini 🤍', 'Biasa berlaku bila kerja bertimbun, ramai pernah lalui 🤍'];
  var acak = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  var par = function (t, lama) { var x = IS[t]; return x ? x[0] + ' ' + acak(REL) + ' ' + x[1] : lama; };

  /* Laci panduan di atas: sama untuk semua halaman yang ada panduan panjang */
  MRKLaciHP.pasang({
    id: 'ad-info-' + pg, pane: P, letak: function (w, p) { p.prepend(w); },
    kump: [{ k: 'i', ik: 'ℹ️', t: 'Panduan' }],
    baris: [{ q: info, k: 'i', ik: '📖', t: 'Cara guna halaman ini', hook: 'Panduan ringkas · buka bila perlu', par: par('Cara guna halaman ini'), kekalH: true }]
  });

  var R = function (q, k, ik, t, hook, p, st) { return { q: q, k: k, ik: ik, t: t, hook: hook, par: par(t, p), st: st }; };
  var CFG = {
    'admin-ai': { kump: [{ k: 't', ik: '⚙️', t: 'Tetapan & Laporan AI' }], baris: [
      R(byT(/^Konfigurasi penyedia/), 't', '🔧', 'Penyedia & Kawalan Kos', 'Kos AI terkawal bulan ini?', 'Tanpa had, penggunaan AI boleh melebihi bajet tanpa disedari. Tetapkan penyedia dan had kos di sini.'),
      R(byT(/^Penggunaan bulan ini/), 't', '📊', 'Penggunaan Bulan Ini', 'Berapa banyak AI digunakan bulan ini?', 'Pantau penggunaan sebelum ia menjadi kos yang mengejutkan.'),
      R(byT(/^Mata Prestasi/), 't', '🏆', 'Mata Prestasi & Ranking', 'Siapa Rider dan Vendor terbaik minggu ini?', 'Ranking dikira daripada data sebenar, bukan input manual.')] },
    'admin-borong': { kump: [{ k: 't', ik: '🧰', t: 'Aduan & Peluang' }], baris: [
      R($('#tbAduCard'), 't', '🛡️', 'Aduan Tolong Belikan', 'Ada pelanggan minta kredit dipulangkan?', 'Aduan yang lambat dijawab menghakis kepercayaan pelanggan. Semak dan selesaikan di sini.'),
      R(byT(/Kedai paling kerap dibeli/), 't', '🛍️', 'Kedai Paling Kerap Dibeli', 'Kedai mana patut dijemput menyertai MYRIDERKU?', 'Kedai yang selalu dibeli melalui Tolong Belikan ialah calon terbaik untuk dijemput.')] },
    'admin-ciri': { kump: [{ k: 'o', ik: '🚦', t: 'Operasi Harian' }, { k: 't', ik: '🧰', t: 'Alat & Konfigurasi' }], baris: [
      R($('#ptrCard'), 'o', '🚨', 'Pesanan Tanpa Rider', 'Ada pesanan yang belum diambil Rider?', 'Pesanan yang lama menunggu buat pelanggan kecewa. Pantau dan tindak di sini.'),
      R($('#tjCard'), 'o', '📅', 'Tempahan Berjadual', 'Tempahan akan datang sudah bersedia?', 'Tempahan berjadual mudah terlupa. Semua tempahan akan datang disenaraikan di sini.'),
      R($('#opCard'), 'o', '🕖', 'Waktu Operasi MYRIDERKU', 'Bila MYRIDERKU menerima pesanan?', 'Pesanan di luar waktu operasi sukar dipenuhi. Tetapkan waktu operasi di sini.'),
      R($('#pkCard'), 't', '📦', 'Pakej Jemput Kedai', 'Nak hidupkan semua ciri kedai sekali tekan?', 'Menghidupkan ciri satu persatu memakan masa. Pakej ini menyediakannya sekaligus.'),
      R(byT(/^MYRIDERKU AI/), 't', '🤖', 'MYRIDERKU AI', 'Status pembantu AI', 'Tetapan penuh AI berada di halaman MYRIDERKU AI.'),
      R($('#rosCard'), 't', '🛵', 'Rider OS — Kumpulan Perintis', 'Siapa mencuba Rider OS?', 'Ciri baharu diuji dengan kumpulan kecil dahulu sebelum dibuka kepada semua.'),
      R($('#imgCard'), 't', '📷', 'Gambar Produk (Cloudinary)', 'Gambar produk disimpan dengan selamat?', 'Gambar besar dalam pangkalan data memperlahankan app. Gambar disimpan di Cloudinary percuma.')] },
    'admin-grow': { kump: [{ k: 'l', ik: '📊', t: 'Laporan & Tetapan' }], baris: [
      R($('#ciCard'), 'l', '📊', 'Command Intelligence', 'Kawasan mana paling banyak permintaan?', 'Tanpa data, sukar tahu di mana patut fokus. Ringkasan ini daripada pesanan sebenar.'),
      R(byT(/^Metrik pertumbuhan/), 'l', '📈', 'Metrik Pertumbuhan', 'Pertumbuhan naik atau perlahan?', 'Angka corong menunjukkan di mana pengguna berhenti.'),
      R(byT(/^Imbas pesanan lepas/), 'l', '🔍', 'Imbas Pesanan Lepas', 'Ada kedai dicari yang belum dikesan?', 'Imbas semula pesanan lama untuk mencari calon kedai baharu.'),
      R(byT(/^Ambang/), 'l', '🎚️', 'Ambang', 'Bila calon kedai dikira layak?', 'Ambang yang terlalu rendah membanjiri senarai; terlalu tinggi melepaskan peluang.')] },
    'admin-hebahan': { kump: [{ k: 's', ik: '🗂️', t: 'Rekod' }], baris: [
      R(byT(/^Sejarah hebahan/), 's', '📜', 'Sejarah Hebahan', 'Hebahan apa yang sudah dihantar?', 'Semak hebahan lepas supaya mesej tidak berulang.')] },
    'admin-kewangan': { kump: [{ k: 'l', ik: '📊', t: 'Laporan & Tetapan Kewangan' }], baris: [
      R($('#finCard'), 'l', '🧮', 'Status Formula Kewangan', 'Formula kewangan berjalan betul?', 'Formula yang salah menjejaskan semua pihak. Semak statusnya di sini.'),
      R(byT(/^Ringkasan ledger/), 'l', '📒', 'Ringkasan Ledger (30 hari)', 'Duit masuk dan keluar seimbang?', 'Ringkasan 30 hari daripada ledger sebenar.'),
      R($('#afCard'), 'l', '🤝', 'Senarai MYRIDERKU Affiliate', 'Siapa Affiliate aktif?', 'Senarai Affiliate (Pembimbing) yang berdaftar.', bil),
      R(byT(/^Akaun bayaran rasmi/), 'l', '🏦', 'Akaun Bayaran Rasmi', 'Butiran akaun yang pelanggan nampak betul?', 'Butiran yang salah bermakna wang pelanggan tersalah hantar. Semak dua kali.')] },
    'admin-komuniti': { kump: [{ k: 't', ik: '⚙️', t: 'Tetapan Komuniti' }, { k: 'r', ik: '🗂️', t: 'Rekod & Senarai' }], baris: [
      R($('#pushCard'), 't', '📲', 'Notifikasi Telefon (Push)', 'Notifikasi sampai ke telefon pengguna?', 'Tanpa push, pengguna terlepas balasan dan aktiviti.'),
      R($('#retCard'), 't', '⏳', 'Tempoh Simpan Gambar', 'Storan gambar kekal percuma?', 'Gambar lama dibuang ikut tempoh supaya storan kekal percuma.'),
      R($('#cldCard'), 't', '🖼', 'Gambar Komuniti → Cloudinary', 'Gambar disimpan dengan cekap?', 'Gambar disimpan di Cloudinary, bukan dalam pangkalan data.'),
      R(byT(/^Pengumuman komuniti/), 'r', '📢', 'Pengumuman Komuniti', 'Ada berita untuk komuniti?', 'Pengumuman rasmi dipaparkan kepada semua ahli komuniti.'),
      R($('#bdgCard'), 'r', '🏅', 'Rekod Lencana', 'Siapa menerima lencana?', 'Setiap lencana direkod supaya adil dan boleh disemak.'),
      R(byT(/^Peserta Komuniti/), 'r', '👥', 'Peserta Komuniti', 'Siapa yang aktif dalam komuniti?', 'Senarai peserta komuniti.'),
      R(byT(/^Siaran terkini/), 'r', '📰', 'Siaran Terkini', 'Apa yang dikongsi hari ini?', 'Siaran terbaru daripada ahli komuniti.'),
      R(byT(/^Kegiatan sosial/), 'r', '🤲', 'Kegiatan Sosial', 'Ada kegiatan komuniti akan datang?', 'Kegiatan yang dianjurkan oleh ahli komuniti.'),
      R(byT(/^Senarai kawasan/), 'r', '📍', 'Senarai Kawasan', 'Kawasan mana yang aktif?', 'Kawasan komuniti yang berdaftar.')] },
    'admin-percaya': { kump: [{ k: 't', ik: '🧰', t: 'Alat' }], baris: [
      R(byT(/^Semak \/ pulihkan pelanggan/), 't', '🔎', 'Semak / Pulihkan Pelanggan', 'Ada pelanggan disekat tanpa sebab?', 'Sekatan yang salah merugikan pelanggan jujur. Semak dan pulihkan di sini.')] },
    'admin-wa': { kump: [{ k: 't', ik: '🧰', t: 'Alat WhatsApp' }], baris: [
      R(byT(/Pautan Hantar Siap/), 't', '🔗', 'Pautan Hantar Siap', 'Nak hantar pautan siap kepada pelanggan?', 'Menaip alamat dan butiran berulang kali memakan masa. Pautan siap mengisi semuanya.'),
      R(byT(/Balasan Pantas/), 't', '⚡', 'Balasan Pantas', 'Jawab soalan biasa dalam satu tekan', 'Soalan yang sama ditanya setiap hari. Salin jawapan siap ke WhatsApp Business.'),
      R(byT(/Balasan Komen Facebook/), 't', '💬', 'Balasan Facebook & Messenger', 'Komen atau mesej menunggu jawapan?', ''),
      R(byT(/Arahan untuk AI agent/), 't', '🤖', 'Arahan AI Agent WhatsApp', 'Sediakan AI agent untuk WhatsApp', 'Arahan siap untuk AI agent WhatsApp supaya jawapannya ikut polisi MYRIDERKU.')] }
  };
  /* Laci bahagian panel butiran (#det) — Akademi Rider & Pengesahan Identiti.
     Panel dijana semula setiap kali calon dibuka; tajuk h3 ditukar jadi laci (nod asal dipindah, butang kekal berfungsi).
     Bahagian keputusan (Senarai semak, Tolak, Keputusan) tidak dipadankan → kekal terbuka seperti biasa. */
  var SEK = {
    'admin-akademi': [
      { re: /^Skor automatik/, buka: 1, hook: 'Purata skor rubrik yang sama untuk semua calon' },
      { re: /^Rumusan AI/, hook: 'Ringkasan AI · panduan sahaja, keputusan oleh Admin' },
      { re: /^Jawapan calon/, buka: 1, hook: 'Tekan setiap soalan untuk baca alasan calon', qa: 1 }],
    'admin-pengesahan': [
      { re: /^Akaun/, hook: 'Akaun berganda atau rangkaian sama?', bukaJika: function (b) { return /[1-9]\d* akaun lain/.test(b.textContent); } },
      { re: /^Maklumat identiti/, buka: 1, hook: 'Nama, MyKad & lesen' },
      { re: /^Dokumen/, buka: 1, hook: 'Gambar MyKad, lesen & selfie' },
      { re: /^Semakan$/, hook: 'Keputusan semakan lepas' },
      { re: /^Jejak audit/, hook: 'Siapa buat apa, dan bila' }]
  };
  if (SEK[pg]) {
    var st = document.createElement('style');
    st.textContent = '.lvs{border:1px solid #EAECF0;border-radius:14px;margin:10px 0;background:#fff;overflow:hidden}.lvs>summary{list-style:none;display:grid;grid-template-columns:1fr auto;gap:2px 10px;padding:12px 14px;cursor:pointer}.lvs>summary::-webkit-details-marker{display:none}'
      + '.lvs-t{font-weight:800;font-size:15px;color:#101828}.lvs>summary small{grid-column:1;color:#667085;font-size:12.5px}.lvs[open]>summary small{display:none}.lvs-c{grid-column:2;grid-row:1/span 2;align-self:center;color:#98A2B3;font-size:20px;transition:transform .2s}.lvs[open]>summary .lvs-c{transform:rotate(90deg)}'
      + '.lvs-b{padding:0 14px 12px}.lvq>summary{list-style:none;cursor:pointer}.lvq>summary::-webkit-details-marker{display:none}.lvq>summary b::after{content:" ›";color:#98A2B3}.lvq[open]>summary b::after{content:" ⌄"}';
    document.head.appendChild(st);
    var tukar = function () {
      var det = document.getElementById('det'); if (!det) return;
      var kids = Array.prototype.slice.call(det.children), cur = null, rule = null;
      if (!kids.some(function (k) { return k.tagName === 'H3'; })) return;
      kids.forEach(function (k) {
        if (k.tagName === 'H3') {
          var t = (k.textContent || '').trim(); rule = SEK[pg].filter(function (x) { return x.re.test(t); })[0];
          if (!rule) { cur = null; return; }
          var d = document.createElement('details'); d.className = 'lvs'; d._r = rule;
          var sm = document.createElement('summary'); sm.innerHTML = '<span class="lvs-t"></span><small></small><span class="lvs-c">›</span>';
          while (k.firstChild) sm.firstChild.appendChild(k.firstChild); sm.querySelector('small').textContent = rule.hook || '';
          var b = document.createElement('div'); b.className = 'lvs-b'; d.appendChild(sm); d.appendChild(b); k.replaceWith(d); cur = b; return;
        }
        if (cur) cur.appendChild(k);
      });
      det.querySelectorAll('details.lvs').forEach(function (d) {
        var r = d._r; if (!r || d._siap) return; d._siap = 1; d.open = !!(r.buka || (r.bukaJika && r.bukaJika(d)));
        if (r.qa) d.querySelectorAll(':scope > .lvs-b > .qa').forEach(function (q) { /* soalan: tertutup = soalan + pilihan; dibuka = alasan & rubrik */
          var b = q.querySelector(':scope > b'); if (!b) return; var pick = b.nextElementSibling;
          var dq = document.createElement('details'); dq.className = 'lvq'; var s2 = document.createElement('summary');
          var lv = q.querySelector(':scope > .lv'); if (lv) s2.appendChild(lv); s2.appendChild(b); if (pick) s2.appendChild(pick);
          dq.appendChild(s2); while (q.firstChild) dq.appendChild(q.firstChild); q.appendChild(dq);
        });
      });
    };
    var mula = function () { var det = document.getElementById('det'); if (!det) return; tukar(); new MutationObserver(tukar).observe(det, { childList: true }); };
    document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', mula) : mula();
  }
  var c = CFG[pg]; if (!c) return;
  MRKLaciHP.pasang({ id: 'ad-' + pg, pane: P, letak: function (w, p) { p.append(w); }, kump: c.kump, baris: c.baris });
})();
