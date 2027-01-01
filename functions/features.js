/* KUNCI CIRI MYRIDERKU — suis Admin untuk mengaktifkan/menghentikan ciri, dikuatkuasa di BACKEND.
   Prinsip (keputusan Pengasas):
   - Ciri yang BELUM DIBINA (Top Up, Pindah Wang, Modal Pusingan, Beli Guna Baki, Ride Penumpang, Iklan Berbayar)
     TIDAK BOLEH diaktifkan dari panel ini. Suis berkunci sehingga backend sebenar dibina, diuji dan diluluskan.
   - Bayaran Online hanya boleh diaktifkan jika kunci Billplz sebenar sudah ada dalam Secret Manager (tiada simulasi).
   - Mengaktifkan memerlukan pengesahan bertaip "AKTIF"; menghentikan memerlukan "HENTI". Setiap perubahan dilog di adminLogs.
   - Ciri sedia ada (Pengeluaran Wallet, Prestasi) lalai AKTIF — suis ini hanya "brek kecemasan"; lalai tidak mengubah LIVE.
   - Tiada baki wallet, ledger atau formula kewangan disentuh oleh modul ini.
   Simpanan: settings/features/{kunci} = { on, by, at }. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');

const FEATURES = [
  { k: 'bayaranOnline', label: 'Bayaran Online (Billplz: FPX / kad)', built: true, def: false,
    needs: 'Akaun Billplz + kunci API, X-Signature dan Collection ID dalam Secret Manager.' },
  { k: 'pengeluaran', label: 'Pengeluaran Wallet (Rider & Vendor)', built: true, def: true,
    needs: 'Sudah berfungsi. Hentikan hanya untuk kecemasan.' },
  { k: 'keluarHarian', label: '💵 Keluar Harian (pengeluaran serendah RM10, sekali sehari; mohon sebelum 3 petang dibayar hari yang sama)', built: true, def: false,
    needs: 'Permohonan yang masuk sebelum 3 petang mesti Admin bayar pada hari itu juga (termasuk hujung minggu), selebihnya esok. Matikan jika tiada Admin bertugas. Kelulusan Admin dan akaun bank disahkan kekal wajib.' },
  { k: 'prestasi', label: 'Prestasi, Peringkat & Ranking', built: true, def: true,
    needs: 'Sudah berfungsi (data sebenar). Hentikan hanya jika perlu.' },
  { k: 'komuniti', label: 'Komuniti: Suapan, Profil & Notifikasi', built: true, def: true,
    needs: 'Sudah berfungsi. Hentikan hanya jika perlu (cth. isu moderasi).' },
  { k: 'ikutiKedai', label: 'Ikuti Kedai', built: true, def: true, needs: 'Sudah berfungsi.' },
  { k: 'pasukan', label: 'Pasukan Affiliate (ahli, tahniah, chat pasukan)', built: true, def: true, needs: 'Sudah berfungsi.' },
  { k: 'lencana', label: 'Lencana Pencapaian (data sebenar, tiada wang)', built: true, def: true, needs: 'Sudah berfungsi.' },
  { k: 'gambarKomuniti', label: 'Gambar Komuniti (siaran, stori & ulasan — simpanan Cloudinary)', built: true, def: false,
    needs: 'CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY dan CLOUDINARY_API_SECRET dalam environment variables backend. Tiada Base64 baharu dalam RTDB.' },
  { k: 'fotoProfil', label: '📸 Foto Profil — foto gaya pasport Rider (diluluskan Pasukan Pengesahan) & logo kedai Vendor, dipaparkan kepada pelanggan seperti app antarabangsa', built: true, def: false,
    needs: 'CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY dan CLOUDINARY_API_SECRET dalam environment variables backend (sama seperti gambar produk). Tiada Base64 dalam RTDB.' },
  { k: 'riderOS', label: 'Rider OS (paparan Command Centre — pilihan Rider, Classic kekal lalai)', built: true, def: false,
    needs: 'Sudah dibina. Pilih kumpulan perintis di Admin › Kunci Ciri › Rider OS, kemudian aktifkan.' },
  { k: 'stori', label: 'Stori 24 Jam (gambar/teks hilang selepas sehari)', built: true, def: true, needs: 'Sudah berfungsi.' },
  { k: 'ulasanPesanan', label: 'Ulasan Bergambar daripada Pesanan Selesai → Suapan', built: true, def: true, needs: 'Sudah berfungsi (pesanan sebenar sahaja).' },
  { k: 'cabaran', label: 'Cabaran Mingguan & Juara (lencana sahaja, tiada wang)', built: true, def: true, needs: 'Sudah berfungsi (data sebenar).' },
  { k: 'undian', label: 'Undian dalam Suapan', built: true, def: true, needs: 'Sudah berfungsi.' },
  { k: 'komunitiKawasan', label: 'Komuniti Kawasan + Pengumuman Admin', built: true, def: false,
    needs: 'Sudah dibina. Semak senarai kawasan di Admin Komuniti, kemudian aktifkan.' },
  { k: 'kegiatanSosial', label: 'Kegiatan Sosial (gotong-royong, bantuan — tiada kutipan wang)', built: true, def: false,
    needs: 'Sudah dibina. Aktifkan bila Admin bersedia memantau kegiatan.' },
  { k: 'pushTelefon', label: 'Notifikasi Push ke Telefon (FCM)', built: true, def: false,
    needs: 'Masukkan kunci Web Push (VAPID) di Admin Komuniti › Notifikasi Telefon, kemudian aktifkan.' },
  { k: 'topup', label: 'Top Up Wallet Rider & Vendor (Billplz FPX, RM10–RM1000)', built: true, def: false,
    needs: 'Sudah dibina (butang Top Up dalam Wallet Rider & Vendor; dikreditkan selepas webhook Billplz sah; caj pemprosesan ditanggung pembayar). Perlu kunci Billplz & Bayaran Online AKTIF. Top up manual melalui Admin kekal.' },
  { k: 'kedaiDicari', label: 'Kedai Dicari (permintaan sebenar: pesanan Tempah & carian tanpa hasil)', built: true, def: false,
    needs: 'Sudah dibina. Nama hanya dipaparkan selepas Pasukan Pengesahan lulus di Admin › Kedai Dicari.' },
  { k: 'sokongKedai', label: 'Sokong Kedai & Cadang Kedai Baharu (pelanggan)', built: true, def: false,
    needs: 'Sudah dibina. Aktifkan bersama Kedai Dicari.' },
  { k: 'jemputKategori', label: 'Jemput Kedai ikut Kategori (tab kategori, kad kategori kurang kedai, Misi Rider, kedai pelengkap Vendor, peta jurang Admin)', built: true, def: false,
    needs: 'Perlu suis Jemput Kedai Berhampiran HIDUP untuk senarai kedai. Ganjaran misi Rider ialah lencana sahaja.' },
  { k: 'waktuOperasi', label: '🕖 Waktu Operasi MYRIDERKU (lalai 7 pagi – 7 malam; di luar waktu tempahan & penghantaran ditolak dengan mesej jelas, bot WhatsApp maklumkan waktu operasi). LALAI HIDUP atas arahan Pengasas — kekal 7 pagi – 7 malam selagi Admin tidak mengubah waktu/suis', built: true, def: true, needs: 'Tiada' },
  { k: 'batalTanpaRider', label: '🚫 Pesanan Tanpa Rider (minit ke-5 (pilih 5/10/15): panggil semua Rider berhampiran melalui notifikasi telefon; minit ke-15: amaran Admin; tiada Rider dalam had 30/60/90 minit, lalai 60 → dibatalkan & pelanggan dimaklumkan; pesanan dibayar online tidak disentuh)', built: true, def: false, needs: 'Tiada' },
  { k: 'riderBertugas', label: '🟢 Rider Daftar Masuk Bertugas (Rider taip ON/OFF di WhatsApp; pesanan menunggu → WhatsApp percuma kepada Rider bertugas, had 6/jam; peringatan pagi 6:53 kepada semua Rider)', built: true, def: false, needs: 'Bot WhatsApp (waBot)' },
  { k: 'jemputPlaces', label: 'Nombor kedai AUTO (Google Places) untuk Jemput Kedai', built: true, def: false,
    needs: 'Perlu GOOGLE_PLACES_KEY dalam Vercel (akaun Google Cloud + kad). Had keras 900 panggilan sebulan (dalam kuota percuma); bila penuh, kembali ke cara manual. Nombor dari Google tidak disimpan.' },
  { k: 'notisJemput', label: 'Notis Jemput Kedai (carian tiada hasil, selepas pesanan selesai, baris JEMPUT dalam WhatsApp terima kasih)', built: true, def: false,
    needs: 'Perlu suis Jemput Kedai Berhampiran atau Jemput Peniaga HIDUP. Baris WhatsApp perlu WhatsApp Plus. Paling kerap sekali seminggu bagi setiap pengguna.' },
  { k: 'jemputPeniaga', label: 'Jemput Peniaga (Rider & Vendor kongsi pautan jemputan)', built: true, def: false,
    needs: 'Sudah dibina. Ganjaran hanya melalui MYRIDERKU Affiliate sedia ada.' },
  { k: 'kadViral', label: 'Kad Kongsi Episod Kedai Dicari (gambar automatik, angka sebenar sahaja)', built: true, def: false, needs: 'Sudah dibina. Aktifkan bersama Kedai Dicari.' },
  { k: 'cabaranKawasan', label: 'Misi Kawasan (poskod) & Battle Kawasan Mingguan — lencana/pengiktirafan sahaja, tiada wang', built: true, def: false,
    needs: 'Sudah dibina. Mata dikira daripada kedai yang diaktifkan & pesanan selesai sahaja.' },
  { k: 'iklanJejak', label: 'Iklan MYRIDERKU di laman Kongsi Jejak awam', built: true, def: false, needs: 'Sudah dibina.' },
  { k: 'flashSale', label: '⚡ Flash Sale Vendor (diskaun masa & stok terhad; harga disahkan pelayan; markup MYRIDERKU kekal)', built: true, def: false,
    needs: 'Sudah dibina. Vendor tetapkan di menu produk; pengikut kedai dimaklumkan (push, maks sekali / 6 jam).' },
  { k: 'pasar', label: '🛍️ Pasar MYRIDERKU (jual-beli orang awam + chat + tempah Rider)', built: true, def: false,
    needs: 'Sudah dibina. Gambar guna Cloudinary (kunci CLOUDINARY_*). Pantau laporan di Admin › Pasar.' },
  { k: 'baucarKedai', label: '🎟️ Baucar Kedai (diskaun dibiayai Vendor; markup MYRIDERKU kekal)', built: true, def: false,
    needs: 'Sudah dibina. Vendor cipta kod di tab Menu; pelanggan guna di troli. Satu kegunaan seorang setiap kod.' },
  { k: 'troliTertinggal', label: '🛒 Peringatan Troli Tertinggal (push sekali, maks 1 sehari)', built: true, def: false,
    needs: 'Sudah dibina. Perlu notifikasi telefon (push) aktif. Dijalankan 12:41 & 19:41 setiap hari.' },
  { k: 'pesanBersama', label: '👥 Pesan Bersama (troli berkumpulan, satu penghantaran)', built: true, def: false,
    needs: 'Sudah dibina. Ketua kongsi pautan; satu pesanan biasa, caj penghantaran dikongsi sesama ahli.' },
  { k: 'pesananBerulang', label: '🔁 Pesanan Berulang (peringatan ikut hari & masa, tiada caj automatik)', built: true, def: false,
    needs: 'Sudah dibina. Perlu notifikasi telefon (push) aktif. Peringatan pagi 7:41, tengah hari 10:41, petang 4:41.' },
  { k: 'tambahSekali', label: '➕ Tambah Sekali di checkout (cadangan item murah dari kedai sama)', built: true, def: false,
    needs: 'Sudah dibina. Harga & formula tidak berubah; item ditambah ke pesanan yang sama.' },
  { k: 'superGerai', label: '🏅 Lencana Super Gerai (dikira harian dari data pesanan sebenar)', built: true, def: false,
    needs: 'Sudah dibina. Syarat 30 hari: ≥15 selesai, tolak ≤5%, ≥5 penilaian purata ≥4.5. Tidak boleh dibeli.' },
  { k: 'menuHarian', label: '📋 Kad Menu Harian Taman (kad kongsi WhatsApp ikut kawasan)', built: true, def: false,
    needs: 'Sudah dibina. Guna kawasan dari Halaman Kawasan; kedai buka sahaja, harga pelanggan sebenar.' },
  { k: 'profilRumah', label: '🏠 Profil Rumah (pedas, alahan & nota tetap diisi automatik di checkout)', built: true, def: false,
    needs: 'Sudah dibina. Nota sampai kepada kedai seperti catatan biasa; pelanggan boleh ubah sebelum hantar. Harga & bayaran tidak berubah.' },
  { k: 'cadanganKonteks', label: '💡 Cadangan ikut konteks (minggu gaji, hujung bulan, sarapan, minum petang)', built: true, def: false,
    needs: 'Sudah dibina. Peraturan mudah ikut tarikh & masa (tiada AI berbayar); item sebenar kedai sahaja, harga biasa.' },
  { k: 'jadualPesanan', label: '🗓️ Pesanan Dijadualkan (pra-pesanan sehingga 3 hari; kedai pilih sendiri)', built: true, def: false,
    needs: 'Sudah dibina. Butang Terima vendor (panggil Rider) dibuka 60 minit sebelum slot. Pra-pesanan Tunai hanya untuk pelanggan yang ada pesanan selesai. Harga & bayaran tidak berubah.' },
  { k: 'modRamadan', label: '🌙 Mod Ramadan (Bazar Ramadan, slot sebelum berbuka & sahur, kiraan waktu berbuka)', built: true, def: false,
    needs: 'Sudah dibina. Tetapkan tarikh & waktu berbuka/imsak di bawah sebelum menghidupkan. Waktu ialah anggaran — rujuk jadual rasmi.' },
  { k: 'petaPermintaan', label: '🗺️ Peta Permintaan Rider (kawasan perlukan rider, waktu biasa sibuk)', built: true, def: false,
    needs: 'Sudah dibina. Data agregat ikut kawasan sahaja (tiada alamat/nama). Tiada harga surge — upah tidak berubah; panduan, bukan jaminan tugasan.' },
  { k: 'tempahanPukal', label: '🍱 Tempahan Pukal & Katering Majlis (kenduri, mesyuarat, tahlil)', built: true, def: false,
    needs: 'Sudah dibina. Kedai hidupkan sendiri & tetapkan pax minimum/notis. Wajib bayar dahulu (online). Harga & formula sama seperti pesanan biasa.' },
  { k: 'hot24', label: '🔥 HOT 24 Tempatan + Share Engine (kedai, menu & siaran paling hangat di kawasan; kiraan kongsi)', built: true, def: false,
    needs: 'Sudah dibina. Data sebenar 24 jam sahaja (pesanan, lawatan pautan dikongsi, kongsian, siaran komuniti). Tiada angka jualan kedai dipaparkan, tiada gosip/berita.' },
  { k: 'pusatTuntutan', label: '📋 Pusat Tuntutan (tiket rasmi Customer/Rider/Vendor, bukti gambar, keputusan bertulis, SLA 24/72 jam)', built: true, def: false,
    needs: 'Sudah dibina. Tiada wang bergerak automatik — refund/pelarasan tetap dibuat Admin melalui aliran sedia ada. Bukti gambar perlukan Cloudinary.' },
  { k: 'penjagaTersekat', label: '🛡️ Penjaga Tersekat (amaran perkara menunggu terlalu lama, status permohonan untuk pengguna, kunci wallet tanpa pesanan aktif)', built: true, def: false,
    needs: 'Sudah dibina. Baca sahaja — tiada wang digerakkan, tiada kunci dilepaskan automatik. Imbasan 3 kali sehari (Vercel Cron) + push Admin.' },
  { k: 'cegahTuntutan', label: '📸 Cegah Tuntutan (gambar bungkusan Vendor, bukti ambil/hantar wajib, kod serahan, had masa aduan, pihak bertanggungjawab)', built: true, def: false,
    needs: 'Sudah dibina. Tiada wang bergerak. Gambar bungkusan & bukti ke Cloudinary perlukan Cloudinary; tanpanya, gambar bungkusan tidak diwajibkan dan bukti Rider kekal cara lama.' },
  { k: 'jaminanTepat', label: '⏱️ Jaminan Tepat Masa (kedai siap lewat >10 minit → Kredit RM2 untuk pesanan seterusnya; ditolak daripada markup, maks 50%)', built: true, def: false,
    needs: 'Tiada.' },
  { k: 'skorKualiti', label: '⭐ Skor Kualiti Kedai (0–100 daripada data sebenar 30 hari; lencana Cemerlang/Dipercayai; tip untuk Vendor)', built: true, def: false,
    needs: 'Kerja berjadual skorKedai harian 04:17 MYT (Vercel Cron).' },
  { k: 'kadCop', label: '🎫 Kad Cop Setia Digital (beli N kali → baucar peribadi; diskaun ditanggung Vendor, markup MYRIDERKU kekal)', built: true, def: false,
    needs: 'Tiada. Vendor tetapkan kad cop sendiri di app Vendor. Maksimum 1 cop sehari setiap kedai.' },
  { k: 'kadQr', label: '📱 Kad QR Saya (stiker, poster & wallpaper QR jemputan peribadi + halaman imbasan peniaga/pelanggan/rider dengan kiraan sebenar)', built: true, def: false, needs: 'Tiada' },
  { k: 'lencanaPantas', label: '⚡ Lencana Kedai Pantas (dikira automatik: ≥10 pesanan, terima ≥90%, batal ≤5%, sedia ≤20 min — 30 hari)', built: true, def: false, needs: 'Tiada' },
  { k: 'anggaranSampai', label: '⏱️ Anggaran Sampai (julat minit daripada masa sedia sebenar kedai, tunggu rider & kelajuan penghantaran sebenar)', built: true, def: false, needs: 'Tiada' },
  { k: 'zonSibuk', label: '🔥 Zon Sibuk Rider (kawasan ambil paling sibuk ikut jam, daripada pesanan selesai 30 hari — Rider diluluskan sahaja)', built: true, def: false, needs: 'Tiada' },
  { k: 'pesananDibaca', label: '🔊 Pesanan Dibacakan (Vendor: telefon sebut item pesanan baharu; tiada nama/harga dibaca; Vendor hidupkan sendiri)', built: true, def: false,
    needs: 'Sebutan suara terbina dalam telefon; tiada kos.' },
  { k: 'modMudahAkses', label: '♿ Mod Mudah Akses (pelanggan: teks besar, kontras tinggi, butang besar, label TalkBack)', built: true, def: false,
    needs: 'Paparan sahaja; pilihan disimpan pada peranti.' },
  { k: 'petaKedai', label: '🗺️ Peta Kedai Buka Sekarang (pin kedai sebenar yang buka & berlokasi; tekan → buka kedai)', built: true, def: false,
    needs: 'Peta OpenStreetMap (Leaflet) sedia ada.' },
  { k: 'jagaMotor', label: '🔧 Jaga Motor Rider (km penghantaran sebenar + peringatan servis/minyak hitam + rekod servis)', built: true, def: false, needs: [] },
  { k: 'jawapanKedai', label: '💬 Jawapan Pantas Kedai (Vendor isi soalan lazim; pelanggan nampak di halaman kedai; tiada AI)', built: true, def: false, needs: [] },
  { k: 'tanpaPlastik', label: '🌱 Tanpa Plastik (pelanggan pilih tak perlu sudu/plastik; Vendor nampak tanda; lencana Hijau; harga tidak berubah)', built: true, def: false, needs: [] },
  { k: 'peringatanPenting', label: '📅 Peringatan Penting + 🤲 doa (lesen, road tax, insurans, servis, hari jadi; Vendor: lesen PBT, sijil halal, tifoid — notifikasi 30/14/7/1 hari, tarikh diisi pengguna sendiri)', built: true, def: false, needs: [] },
  { k: 'sebarGembira', label: '😊 Sebar Gembira (kesan anda minggu ini, kad pencapaian, siri kongsi, 💌 terima kasih daripada kedai, misi komuniti — data sebenar Liga Duta, tiada wang)', built: true, def: false, needs: [] },
  { k: 'waktuSolat', label: '🕌 Waktu Solat (data rasmi e-Solat JAKIM dalam app Pelanggan, kiraan masa ke waktu seterusnya, satu slot Kedai Ditaja daripada Iklan Kedai berbayar)', built: true, def: false },
  { k: 'sumbangMasjid', label: '🕌🤲 Sumbang Juadah ke Masjid (pintu khas Sumbang Hidangan untuk surau/masjid disahkan: moreh, iftar, kenduri — perlukan Sumbang Hidangan HIDUP)', built: true, def: false },
  { k: 'buktiPercaya', label: '✅ Bukti Kepercayaan (angka sebenar di laman utama, lencana Kedai/Rider disahkan, masa balas Chat Admin, halaman Jaminan — angka disembunyi jika belum cukup)', built: true, def: false },
  { k: 'pinSalah', label: '📍 Pin Lokasi Salah (Rider tidak lagi tersekat jika pin pelanggan salah: hubungi pelanggan, pilih sebab, bukti wajib, kemudian selesaikan; Admin & pelanggan dimaklumkan; upah & komisen tidak berubah)', built: true, def: false },
  { k: 'pesananSendiri', label: '🙋 Rider Boleh Hantar Pesanan Sendiri (akaun yang sama boleh memesan dan menghantar; bayaran dikira seperti biasa, tetapi tidak dikira dalam ranking, Mata Prestasi, mata VIP atau tuntutan)', built: true, def: false },
  { k: 'adilSendiri', label: '⚖️ Adil untuk semua (pesanan dari kedai sendiri tetap dibenarkan & dibayar penuh, tetapi TIDAK dikira dalam ulasan bintang kedai, Mata Prestasi/ranking Rider & Vendor dan ganjaran Raja Jemput)', built: true, def: false },
  { k: 'aktivitiSaya', label: '🧾 Aktiviti Saya (sejarah pesanan pelanggan: ringkasan, tapis Berjalan/Selesai/Dibatalkan, ikut bulan, Jejak/Butiran/Tempah semula; data pelanggan sendiri sahaja)', built: true, def: false },
  { k: 'cabutanAcara', label: '🎉 Malam Cabutan (Cabutan Bertuah dicabut serentak jam 9:00 malam selepas tempoh tunggu; tiket bernombor — nombor berputar berhenti tepat pada tiket pemenang sebenar; butang Ingatkan saya + peringatan 1 jam & 5 minit sebelum. Keputusan tetap telus & boleh disemak; tiada perubahan hadiah/deposit)', built: true, def: false },
  { k: 'akademiAuto', label: '🤖 Saringan Akademi Automatik (calon Rider yang skornya belum cukup dibimbing dan mencuba semula selepas 24 jam tanpa menunggu Admin; hanya yang lulus saringan, atau cubaan ketiga, sampai kepada Admin. Keputusan akhir kekal di tangan Admin)', built: true, def: false, needs: 'Tiada' },
  { k: 'sambutanSemangat', label: '🤍 Sambutan & Semangat (pengguna BAHARU: kad sambutan, bantuan hari 2 jika belum bermula, tip hari 7, raikan pesanan pertama; notis kedai diluluskan; paling banyak satu notis sehari, pengguna boleh hentikan)', built: true, def: false, needs: [] },
  { k: 'perjalananRider', label: '🏁 Perjalanan Rider (peta langkah pendaftaran: Daftar → Identiti → Semakan → Akademi → Lulus, kata semangat bila ditolak, sambutan + kad "Rider Rasmi" untuk dikongsi di media sosial bila lulus; paparan sahaja)', built: true, def: false },
  { k: 'padanBayar', label: '💰 Padankan Bayaran Transfer/QR (Admin taip jumlah dari notifikasi bank → pesanan sama jumlah ditonjolkan; pilihan auto-baca notifikasi telefon Admin melalui MacroDroid → "duit masuk dikesan". Tidak sahkan automatik — Admin tetap tekan Sahkan)', built: true, def: false },
  { k: 'tempahJadual', label: '📅 Tempahan Berjadual (pelanggan pilih Sekarang / Jadualkan slot 30 minit dalam waktu operasi, ≤ 7 hari; Tunai sahaja; peringatan 60 minit kepada Admin & Rider bertugas; diaktifkan auto 30 minit sebelum; tukar masa/batal percuma; caj hujan disemak semasa pengaktifan)', built: true, def: false,
    needs: 'Kerja jadualAktif setiap 5 minit (cron-job.org → /api/cron?job=jadualAktif) — tanpanya pengaktifan bergantung pada aktiviti app (sapuan malas ≤ 1 minit)' },
  { k: 'tempahLangkah', label: '🪜 Borang Tempah Satu Langkah Satu Skrin (laluan → servis & hanya medan servis itu → sahkan; penerima & maklumat hubungan dilipat; Back telefon = langkah sebelum — paparan sahaja)', built: true, def: false, needs: 'Tiada' },
  { k: 'homeRingkas', label: '✨ Paparan Ringkas halaman Tempah (kad promosi besar digabung jadi satu jalur kecil berputar; tekan untuk buka; jemputan selepas tempahan pertama — paparan sahaja)', built: true, def: false, needs: 'Tiada' },
  { k: 'homeFokus', label: '🎯 Langkah Seterusnya di Home (satu tindakan paling penting untuk Customer/Rider/Vendor dari data sebenar + gambar lazy-load & gambar rosak disembunyikan — tidak mengubah wang/pesanan)', built: true, def: false, needs: [] },
  { k: 'panduanOnline', label: '🟢 Panduan Kekal Online Rider (status Online jujur bila sambungan terputus + kad panduan tetapan bateri/lokasi ikut jenis telefon bila GPS terhenti — tidak mengubah agihan job atau wang)', built: true, def: false, needs: [] },
  { k: 'jemputDekat', label: '🏪 Jemput Kedai Berhampiran (senarai perniagaan sekitar pengguna dari OpenStreetMap; butang WhatsApp/Call/Email dibuka dari telefon pengguna sendiri; had sehari & kiraan jemputan)', built: true, def: false, needs: 'Tiada (OpenStreetMap percuma). Perlukan suis Jemput Peniaga untuk halaman Kedai Dicari.' },
  { k: 'waPlus', label: '💬 WhatsApp Plus (percuma, dalam tetingkap 24 jam): status pesanan & minta penilaian ke WhatsApp customer, arahan ULANG & MENU <kedai>, terima gambar/resit, amaran pemilik — perlukan Bot WhatsApp', built: true, def: false, needs: 'Bot WhatsApp mesti AKTIF. Amaran pemilik: isi nombor WhatsApp peribadi di Peti Masuk & mesej bot sekali sehari.' },
  { k: 'waBot', label: '💬 Bot WhatsApp Tempahan (customer WhatsApp kongsi lokasi → terus masuk Peti Masuk Admin; Admin hantar pautan tempahan siap — caj formula rasmi, customer sahkan sendiri)', built: true, def: false, needs: [] },
  { k: 'videoKilat', label: '🎞️ Video Kilat + 🎬 Skrip Video AI (video 1 ketik dari gambar sebenar & skrip Hook-Masalah-Penyelesaian-CTA + prompt video AI, dijana dalam telefon pengguna — kos sifar; tiada harga dipaparkan)', built: true, def: false, needs: [] },
  { k: 'akademiVendor', label: '🎓 Akademi Vendor (5 modul ringkas: foto, bungkus, masa, ulasan, kebersihan → lencana Kedai Terlatih)', built: true, def: false, needs: [] },
  { k: 'penandaAras', label: '📊 Penanda Aras Kedai (banding dengan purata kedai 15 km, tanpa nama; guna data Skor Kualiti harian)', built: true, def: false, needs: 'Hidupkan juga Skor Kualiti Kedai (skorKualiti) supaya skor dikira setiap hari.' },
  { k: 'selamatPulang', label: '🛟 Rider Selamat Pulang (pilihan Rider; lewat sahkan → Admin Pro Perlu Tindakan; tiada lokasi dijejak)', built: true, def: false, needs: [] },
  { k: 'ramalanSibuk', label: '📈 Ramalan Sibuk Vendor (sejarah kedai sendiri 8 minggu: jam puncak & item terlaris hari esok; perlu ≥ 20 pesanan)', built: true, def: false, needs: [] },
  { k: 'pelanMakan', label: '🗓️ Pelan Makan Mingguan (susun menu Isnin–Ahad + peringatan notifikasi 7:30/11:30/17:30; TIADA pesanan/bayaran automatik; menu dipilih dari Menu Kegemaran)', built: true, def: false, needs: 'Hidupkan juga Menu Kegemaran (menuKegemaran).' },
  { k: 'rehatKedai', label: '⏸️ Rehat Sekejap Kedai (15/30/60 min, buka semula automatik, maks 4 kali sehari; pelayan sekat pesanan semasa rehat)', built: true, def: false, needs: [] },
  { k: 'menuKegemaran', label: '❤️ Menu Kegemaran (pelanggan tanda ❤️ item; senarai kegemaran + notifikasi bila item masuk Flash Sale)', built: true, def: false, needs: [] },
  { k: 'kongsiSyif', label: '🛡️ Kongsi Syif Rider (pautan status & lokasi semasa syif untuk keluarga; tamat bila offline/16 j; tiada butiran pelanggan)', built: true, def: false, needs: [] },
  { k: 'misiHarian', label: '🎯 Misi Harian (3 misi sehari ikut peranan, disahkan dari data sebenar, +100 mata Liga Mingguan; perlu suis checkinGame)', built: true, def: false, needs: [] },
  { k: 'masaSedia', label: '⏱️ Masa Sedia Kedai (median minit Diterima→Siap; Vendor nampak banding purata platform + tip; anggaran masa pelanggan lebih tepat)', built: true, def: false, needs: [] },
  { k: 'posterHarian', label: '📣 Poster Status Harian Vendor (poster menu hari ini 1080×1920 untuk Status WhatsApp/Story, gambar sebenar + QR kedai, tanpa harga)', built: true, def: false, needs: [] },
  { k: 'checkinGame', label: '🎮 Check-in Harian, Game Ringan 30 s, Liga Mingguan (individu/geng/kawasan/peranan) & Cabar Kawan — lencana sahaja, tiada wang; skor disemak pelayan, had 15 main sehari', built: true, def: false, needs: [] },
  { k: 'appHidup', label: '✨ App Hidup (animasi semua app: kad muncul berperingkat, butang responsif, baris kedai bergerak & giliran adil, denyut pesanan baharu, konfeti; senarai pesanan/wallet tidak bertukar tempat; mati sendiri dalam mod kurang gerakan/Penjimat Data)', built: true, def: false, needs: [] },
  { k: 'lencanaKedai', label: '🏆 Lencana Pencapaian Kedai (10/50/100/250/500/1000… pesanan selesai sebenar → kad bergambar sedia kongsi)', built: true, def: false, needs: [] },
  { k: 'nilaiRiderVendor', label: '⭐ Vendor Nilai Rider (👍/👎 + sebab, sekali setiap pesanan selepas Rider ambil barang; Admin lihat, Rider lihat ringkasan)', built: true, def: false, needs: [] },
  { k: 'petunjukLokasi', label: '📍 Petunjuk Lokasi Rumah (nota + gambar pintu/pagar; Rider nampak selepas terima job sahaja, titik hantar ≤ 300 m dari rumah)', built: true, def: false,
    needs: 'Gambar disimpan di Cloudinary (bukan Base64). Laluan custHint pelayan sahaja.' },
  { k: 'appDwibahasa', label: '🌐 App Pelanggan Dwibahasa (butang English di app kedai, troli, checkout & jejak; nama menu & kedai kekal seperti ditulis Vendor)', built: true, def: false,
    needs: 'Paparan sahaja. Modul jarang (Pasar, Borong, Servis) kekal BM buat masa ini.' },
  { k: 'cariSuara', label: '🎙️ Cari Guna Suara (pengecaman suara terbina dalam telefon; tiada kos AI/API)', built: true, def: false,
    needs: 'Butang tersembunyi sendiri pada pelayar yang tidak menyokong.' },
  { k: 'hadPesanan', label: '🚦 Had Pesanan Kedai (Vendor tetapkan maksimum pesanan sedang disediakan; bila penuh, pesanan baharu ditahan sementara)', built: true, def: false,
    needs: 'Ditolak sebelum bayaran/stok/baucar ditempah. Tempahan berjadual tidak terjejas. Pesanan yang Rider sudah ambil tidak dikira.' },
  { k: 'tagMakanan', label: '🏷️ Tag Makanan & Penapis (Halal pengakuan Vendor, Pedas, Vegetarian, Tanpa Kacang, Sesuai Kanak-kanak)', built: true, def: false,
    needs: 'Tag ialah pengakuan Vendor sendiri (bukan pensijilan MYRIDERKU).' },
  { k: 'tanyaKedai', label: '🔔 Tanya Kedai (pesanan belum diterima: pelanggan ingatkan kedai; selepas 5 minit Call/WhatsApp nombor berdaftar kedai)', built: true, def: false,
    needs: 'Vendor dimaklumkan dalam app bahawa nombor berdaftar boleh dihubungi. Notifikasi Telefon (pushTelefon) diperlukan untuk Ingatkan. Harga, komisen & wallet tidak berubah.' },
  { k: 'namaSamaran', label: '🎭 Nama Samaran (Pelanggan & Rider pilih satu nama untuk Komuniti dan ranking; kedai kekal nama kedai)', built: true, def: false,
    needs: 'Nama sebenar dalam pesanan, chat pesanan, Kongsi Jejak, Pasar, ulasan & KYC tidak berubah. Admin boleh semak dan padam di Admin → Komuniti.' },
  { k: 'resitRasmi', label: '🧾 Resit Pesanan Rasmi (pelanggan muat turun / cetak / kongsi resit pesanan kedai yang selesai)', built: true, def: false,
    needs: 'Hanya jumlah yang pelanggan bayar dipaparkan; tiada pecahan dalaman syarikat.' },
  { k: 'bajetSaya', label: '💰 Bajet Saya (pelanggan taip bajet → menu kedai buka berdekatan yang muat termasuk anggaran upah hantar)', built: true, def: false,
    needs: 'Harga daripada fungsi harga rasmi pelayan; upah ialah anggaran, jumlah sebenar dikira semasa checkout.' },
  { k: 'rodaMakan', label: '🎡 Nak Makan Apa Hari Ini? (roda kategori → menu sebenar kedai makanan yang sedang buka berdekatan; tiada hadiah, baucar atau wang)', built: true, def: false },
  { k: 'setCombo', label: '🍱 Set Combo Vendor (vendor bina set daripada menu sendiri; pelanggan jimat; markup MYRIDERKU = jumlah markup komponen)', built: true, def: false,
    needs: 'Diskaun set ditanggung Vendor. Set lebih mahal daripada jumlah komponen ditolak pelayan.' },
  { k: 'riderKegemaran', label: '❤️ Rider Kegemaran (pelanggan tanda Rider selepas pesanan selesai; tawaran pertama kepada Rider kegemaran ≤ 5 km)', built: true, def: false,
    needs: 'Tambang, upah, komisen & wallet tidak berubah. Tempoh eksklusif 60 saat, kemudian dibuka kepada semua.' },
  { k: 'hadJarakRider', label: '📏 Had Jarak Rider 15 km (pesanan baharu hanya dipaparkan dan boleh diterima oleh Rider dalam 15 km dari lokasi ambil — sedia untuk seluruh Malaysia)', built: true, def: false,
    needs: 'Tambang, upah, komisen & wallet tidak berubah. Rider perlu hidupkan lokasi untuk nampak pesanan baharu. Admin masih nampak semua pesanan.' },
  { k: 'notisKedaiBaru', label: '🏪 Notis Kedai Baharu (telefon Admin berbunyi sebaik peniaga mendaftar dan menunggu semakan; sekali sahaja bagi setiap kedai)', built: true, def: false,
    needs: 'Notifikasi Telefon (pushTelefon) aktif & telefon Admin sudah dibenarkan menerima notifikasi.' },
  { k: 'semakJarak', label: '🛣️ Semak Jarak Jalan di Server (tempahan ditolak bila jarak daripada telefon lebih pendek daripada jalan sebenar sehingga upah lebih murah > RM0.50; pelanggan lihat angka baharu & sahkan)', built: true, def: false,
    needs: 'Formula tambang, komisen & wallet tidak berubah. Guna peta percuma OSRM; jika tidak menjawab, semakan dilangkau. Deploy app terkini dahulu sebelum hidupkan.' },
  { k: 'posVendor', label: '📦 Pos ke Negeri Lain (Vendor pos sendiri guna akaun kurier seperti EasyParcel; pelanggan bayar online caj pos kedai; selesai bila pelanggan tekan Diterima atau auto 7 hari)', built: true, def: false,
    needs: 'Formula komisen tidak berubah. Caj pos 100% kepada Vendor (entri ledger vendor_postage). Bayaran online sahaja. MYRIDERKU tidak keluar modal.' },
  { k: 'beliGunaBaki', label: '🪙 Beli Guna Baki (pelanggan guna kredit sedia ada daripada Tolong Belikan untuk pesanan kedai, bayar online; tiada tambah nilai, tiada pindahan)', built: true, def: false,
    needs: 'Harga, markup, komisen & bahagian Vendor tidak berubah. Kredit ialah wang yang sudah dibayar pelanggan kepada MYRIDERKU. Kredit kekal jika pesanan batal.' },
  { k: 'hantarBerkumpulan', label: '🧺 Hantar Berkumpulan (job baharu dari kedai yang sama ditawarkan dahulu kepada Rider yang masih di kedai; lencongan pelanggan maks 2 km; maks 2 job aktif seorang)', built: true, def: false,
    needs: 'Tambang, upah setiap job, komisen & wallet tidak berubah. Bila HIDUP, Rider dihadkan 2 job aktif pada satu masa.' },
  { k: 'skorPercaya', label: '🛡️ Skor Kepercayaan Pelanggan (Rider lapor dengan bukti; Admin sahkan; akaun berisiko bayar online sahaja buat sementara; lencana Pelanggan dipercayai untuk Rider)', built: true, def: false,
    needs: 'Semak laporan di Admin › Skor Kepercayaan. Laporan hanya memberi kesan selepas Admin mengesahkannya.' },
  { k: 'kenderaanKereta', label: '🚗 Job Kereta hanya untuk pemandu Kereta disahkan (hidupkan selepas sekurang-kurangnya seorang pemandu Kereta diluluskan di Pengesahan Identiti)', built: true, def: false },
  { k: 'modBertugas', label: '🗺️ Mod Bertugas (peta penuh Rider semasa membawa pesanan: arahan belok, hentian 1-2-3, anggaran sampai & siap, SOS sentiasa kelihatan)', built: true, def: false,
    needs: 'Tiada. Paparan sahaja; peta & laluan percuma (OpenStreetMap/OSRM). Google Maps dan Waze kekal satu tekan.' },
  { k: 'garajSaya', label: '🚘 Garaj Saya (Rider simpan beberapa kenderaan yang disahkan sekali; tukar motosikal ↔ kereta dengan satu tekan; dikunci semasa ada pesanan aktif)', built: true, def: false,
    needs: 'Tambang, upah, komisen & wallet tidak berubah. Bila HIDUP, job Kereta hanya untuk Rider yang sedang menggunakan Kereta disahkan, jadi pastikan ada pemandu Kereta diluluskan. Semak permohonan di Pengesahan Identiti › Garaj.' },
  { k: 'garajBarang', label: '🛻 Garaj: terima pendaftaran pikap, van & lori (wajib bukti Lesen Pembawa A daripada APAD; job jenis ini belum dibuka)', built: true, def: false,
    needs: 'Perlu suis Garaj Saya. Pendaftaran & pengesahan sahaja: tempahan pikap/van/lori menunggu kadar tambang daripada Pengasas.' },
  { k: 'riderStandby', label: '🛵 Rider Standby Kawasan (rider tekan Saya sedia 1–4 jam; pelanggan & vendor nampak bilangan rider sedia berhampiran)', built: true, def: false,
    needs: 'Sudah dibina. Kiraan sahaja (tiada nama/lokasi rider). Amaran, bukan sekatan pesanan. Dispatch & upah TIDAK berubah.' },
  { k: 'rajaJemputRider', label: '🛵 Raja Jemput Rider (papan mingguan siapa bawa rider aktif: KYC lulus + 5 penghantaran sebenar)', built: true, def: false,
    needs: 'Sudah dibina. Rider dikira hanya selepas KYC lulus & 5 penghantaran untuk pelanggan lain. Tiada ganjaran wang baharu.' },
  { k: 'waktuNiaga', label: '⏰ Waktu Berniaga & Cuti (vendor tetapkan jam buka setiap hari + tarikh cuti; kedai tutup automatik di luar waktu)', built: true, def: false,
    needs: 'Sudah dibina. Suis Buka/Tutup kekal sebagai suis utama. Disahkan di pelayan semasa pesanan dibuat.' },
  { k: 'laporanMingguan', label: '📈 Laporan Mingguan Vendor (setiap Isnin: pesanan, jualan, banding minggu lepas, 3 menu terlaris, waktu tersibuk + 1 cadangan tindakan)', built: true, def: false,
    needs: 'Sudah dibina. Data pesanan kedai sendiri sahaja. Laporan penuh kekal Vendor Pro (berbayar).' },
  { k: 'untukAnda', label: '✨ Untuk Anda (suapan produk peribadi ikut pesanan sebenar, kedai diikuti, laris, jarak + butang Tambah terus)', built: true, def: false,
    needs: 'Sudah dibina. Hanya item kedai BUKA & diluluskan; harga pelanggan sebenar. Profil dikira daripada pesanan selesai (pelayan sahaja).' },
  { k: 'kamiRindu', label: '💛 Kami Rindu Anda (1 notifikasi kepada pelanggan senyap 14–90 hari; kandungan dari kedai kegemaran sebenar)', built: true, def: false,
    needs: 'Sudah dibina. Maks sekali 30 hari setiap pelanggan, 300 sehari. Tiada diskaun MYRIDERKU — hanya Flash/harga promosi/menu sebenar kedai.' },
  { k: 'rajaJemput', label: '🏆 Raja Jemput (papan siapa paling banyak bawa kedai aktif, notifikasi dipintas, lencana Pembuka Kawasan)', built: true, def: false,
    needs: 'Sudah dibina. Kedai dikira hanya selepas diluluskan Admin DAN ada pesanan selesai pertama oleh pelanggan lain. Tiada wang/hadiah — kedudukan & lencana sahaja.' },
  { k: 'beritaKawasan', label: '📰 Berita Kawasan (kedai baharu, kedai dibuka, menu baharu, promosi, Flash Sale & hebahan rasmi — data sebenar sahaja)', built: true, def: false,
    needs: 'Sudah dibina. Imbasan pertama hanya mengingati keadaan semasa; berita muncul untuk perubahan selepas itu. Tiada berita rekaan.' },
  { k: 'bilaBuka', label: '🔔 Beritahu Bila Kedai Buka (pelanggan tunggu kedai tutup → 1 notifikasi bila dibuka)', built: true, def: false,
    needs: 'Notifikasi Telefon (pushTelefon) aktif.' },
  { k: 'pesanKaunter', label: '🧾 Pesan di Kaunter (poster QR di kedai → pesan & bayar dalam app, ambil bila siap; tanpa Rider)', built: true, def: false,
    needs: 'Tiada. Vendor cetak poster QR kaunter dari app Vendor.' },
  { k: 'siaranKedai', label: '📣 Siaran Kedai ke Pengikut (1 percuma seminggu; Vendor Pro 3 seminggu; ditapis)', built: true, def: false,
    needs: 'Notifikasi Telefon (pushTelefon) aktif supaya pengikut menerima siaran.' },
  { k: 'ebaucarHadiah', label: '🎁 E-baucar Hadiah (beli baucar RM10–200 + caj 5%, disahkan Pasukan Pengesahan, penerima tebus sebagai bayaran online)', built: true, def: false,
    needs: 'Akaun bank / DuitNow QR rasmi di Tetapan Bayaran. Pengesahan di halaman Cabutan (Admin).' },
  { k: 'beliBeramai', label: '👥 Beli Beramai-ramai (harga turun bila sasaran peserta tercapai; diskaun ditanggung Vendor, markup kekal)', built: true, def: false,
    needs: 'Tiada. Vendor buka tawaran di app Vendor; pelanggan sertai percuma & kongsi pautan.' },
  { k: 'langgananKedai', label: '🔁 Langganan Kedai (pra-pesanan Tunai dicipta automatik setiap hari pada hari & masa pilihan pelanggan)', built: true, def: false,
    needs: 'Kerja berjadual langgananJana (harian 13:23 MYT). Kedai mesti terima pra-pesanan (suis jadualPesanan HIDUP).' },
  { k: 'janaPendapatan', label: '📈 Jana Pendapatan (panduan langkah demi langkah Rider, Vendor & Affiliate; status dikira dari data sebenar)', built: true, def: false,
    needs: 'Tiada — baca sahaja' },
  { k: 'cabutanBertuah', label: '🎁 Cabutan Bertuah (Cabutan Kedai oleh Vendor & Cabutan Affiliate; deposit hadiah + caj pengurusan 10%, cabutan telus, bayaran ke bank pemenang)', built: true, def: false,
    needs: 'Akaun rasmi bayaran (Transfer/QR) ditetapkan; semak syarat peraduan dengan pihak berkuasa sebelum dibuka' },
  { k: 'riderAktif', label: '⏱️ Rider Aktif (masa ONLINE hari ini, streak hari berturut-turut, amaran "kawasan sibuk" dari pesanan sebenar)', built: true, def: false,
    needs: 'Sudah dibina. Dikira dari ping GPS sebenar semasa ONLINE di Command Centre. Tiada komisen atau pendapatan dipaparkan.' },
  { k: 'hantarHadiah', label: '🎁 Hantar Hadiah (pesan dari kedai untuk orang lain: nama & telefon penerima, kad ucapan, mod kejutan)', built: true, def: false,
    needs: 'Sudah dibina di atas pesanan kedai + penghantaran sedia ada. Harga, komisen & wallet tidak berubah.' },
  { k: 'sumbangHidangan', label: '🤲 Sumbang Hidangan (pelanggan belanja hidangan untuk penerima disahkan oleh Pasukan Pengesahan: rumah anak yatim, tahfiz, asnaf)', built: true, def: false,
    needs: 'Sudah dibina. Daftar penerima di Admin › Sumbang Hidangan dahulu (lokasi & had sehari). Bayar online sahaja. Harga, komisen & wallet tidak berubah.' },
  { k: 'kotakCadangan', label: '💡 Kotak Cadangan (Pelanggan, Rider & Vendor hantar cadangan / masalah / pujian kepada Pasukan MYRIDERKU; Admin tetapkan status & balas)', built: true, def: false,
    needs: 'Sudah dibina. Kos sifar. Gambar (pilihan) perlukan Cloudinary. Urus di Admin › Kotak Cadangan.' },
  { k: 'iklanPasar', label: '⭐ Iklan Tonjol Pasar (iklan jual-beli / kerja / rumah sewa dipaparkan di atas senarai; pengiklan bayar pakej, Admin sahkan resit)', built: true, def: false,
    needs: 'Sudah dibina. Pendapatan terus MYRIDERKU; tiada kaitan dengan komisen atau wallet. Perlukan suis Pasar AKTIF, maklumat bayaran awam & Cloudinary (resit). Harga di Admin › Iklan & Vendor Pro.' },
  { k: 'iklanKedai', label: '📣 Iklan Kedai (Kedai Ditaja di laman utama pelanggan; Vendor bayar pakej, Admin sahkan resit)', built: true, def: false,
    needs: 'Sudah dibina. Pendapatan terus MYRIDERKU; formula komisen tidak disentuh. Vendor bayar ke akaun MYRIDERKU (maklumat bayaran awam) + resit — perlukan Cloudinary untuk resit. Tetapkan harga di Admin › Iklan & Vendor Pro.' },
  { k: 'vendorPro', label: '📊 Vendor Pro (laporan jualan lanjutan, waktu puncak, menu tak laku, pelanggan berulang, banding kawasan)', built: true, def: false,
    needs: 'Sudah dibina. Laporan asas 7 hari percuma untuk semua Vendor; Pro berbayar melalui resit yang disahkan oleh Pasukan Pengesahan (perlukan Cloudinary).' },
  { k: 'hantarBarang', label: '📦 Hantar Barang & Dokumen (jenis bungkusan, penerima wajib, nilai diisytihar, sahkan bukan barang larangan)', built: true, def: false,
    needs: 'Sudah dibina di atas servis Bungkusan / Pos sedia ada. Harga, escrow, komisen & aliran bayaran tidak berubah.' },
  { k: 'pasarBorong', label: '🏭 Pasar Borong Tempatan (pembekal disahkan SSM, harga ikut kuantiti, MOQ, Minta Sebut Harga)', built: true, def: false,
    needs: 'Sudah dibina. Pesanan melalui aliran pesanan kedai sedia ada (bayar online sahaja, markup sedia ada). Lori/van menunggu kadar Pengasas; produk besar guna tambang Kereta.' },
  { k: 'ganjaranVip', label: '🎁 Ganjaran & VIP (mata daripada pesanan selesai, tahap Gangsa–Platinum, Baucar VIP kedai, sokongan keutamaan)', built: true, def: false,
    needs: 'Sudah dibina (Fasa 1). Tiada perubahan harga/komisen/wallet. Diskaun dibiayai MYRIDERKU (Fasa 2) perlu kelulusan Pengasas.' },
  { k: 'tolongBayarDahulu', label: '💳 Tolong Belikan BAYAR DAHULU (pelanggan bayar upah + had belanja kepada MYRIDERKU; Rider dibayar balik ikut resit selepas pelanggan sahkan / 30 minit; baki jadi kredit pelanggan)', built: true, def: false,
    needs: 'Perlu Tolong Belikan AKTIF dan bayaran Transfer/QR atau FPX. Aduan & permintaan pulang kredit diurus di Admin › Tolong Belikan. Bila MATI: aliran tunai lama.' },
  { k: 'tolongBelikan', label: '🛍️ Tolong Belikan (senarai belian, had belanja, resit bergambar oleh Rider)', built: true, def: false,
    needs: 'Sudah dibina di atas servis Beli Barang. Barang dibayar tunai kepada Rider ikut resit (≤ had). Tambang & escrow sedia ada.' },
  { k: 'servisRumah', label: '🛠️ Servis Rumah (tukang, elektrik, aircond, cuci rumah — penyedia disahkan, tempah slot, bayar online)', built: true, def: false,
    needs: 'Sudah dibina. Melalui pesanan kedai sedia ada tanpa penghantaran (markup sama, K1 bayar dahulu, escrow & settlement sama). Penyedia perlu kelulusan Pasukan Pengesahan.' },
  { k: 'titikAmbil', label: '📍 Titik Ambil (kedai rakan simpan parcel Hantar Barang; penerima ambil dengan kod 6 digit)', built: true, def: false,
    needs: 'Sudah dibina di atas Hantar Barang (tambang biasa). Fasa 1 tiada bayaran kepada kedai — perlu kelulusan Pengasas untuk bayaran.' },
  { k: 'wrapped', label: '🎁 MYRIDERKU Wrapped (ringkasan tahunan untuk dikongsi)', built: true, def: false,
    needs: 'Sudah dibina. Dikira dari pesanan selesai sebenar; kad boleh dikongsi ke WhatsApp. Tiada wang atau kadar komisen dipaparkan.' },
  { k: 'pindahWang', label: 'Pindah Wang', built: false, needs: 'Belum dibina — perlu polisi, keselamatan & kelulusan Pengasas.' },
  { k: 'modalPusingan', label: 'Modal Pusingan', built: false, needs: 'Belum dibina — perlu polisi kewangan & keperluan undang-undang.' },
  { k: 'ridePenumpang', label: 'Ride Penumpang', built: false, needs: 'Belum dibina — menunggu keputusan D5.' },
  { k: 'iklanBerbayar', label: 'Iklan Berbayar', built: false, needs: 'Sudah diganti oleh 📣 Iklan Kedai, ⭐ Iklan Tonjol Pasar dan Iklan Jejak — hidupkan suis-suis tersebut.' }
];
const BY = Object.fromEntries(FEATURES.map((f) => [f.k, f]));

/** checks: { [kunci]: () => boolean } — semakan kesediaan sebenar (cth. kunci Billplz wujud). */
module.exports = (db, isAdmin, checks = {}) => {
  async function stored() { return (await db.ref('settings/features').once('value')).val() || {}; }
  const onOf = (f, s) => f.built && (s[f.k] && typeof s[f.k].on === 'boolean' ? s[f.k].on : f.def === true);
  const readyOf = async (f) => { if (!f.built) return false; const c = checks[f.k]; try { return c ? !!(await c()) : true; } catch (_) { return false; } };

  /** Untuk fungsi lain: true jika ciri aktif. */
  async function isOn(k) { const f = BY[k]; if (!f) return false; return onOf(f, await stored()); }
  async function require(k, msg) {
    if (!(await isOn(k))) throw new HttpsError('failed-precondition', msg || ((BY[k] || {}).label || k) + ' belum diaktifkan oleh Pasukan MYRIDERKU.');
  }

  const api = {};
  /** Awam: status hidup/mati sahaja (tiada maklumat konfigurasi). */
  api.featureFlags = async () => {
    const s = await stored();
    return { ok: true, flags: Object.fromEntries(FEATURES.map((f) => [f.k, onOf(f, s)])) };
  };

  /** Admin: senarai penuh + ubah suis. data.set = { kunci: true|false }, data.confirm = 'AKTIF' | 'HENTI'. */
  api.adminFeatureFlags = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = req.data || {};
    if (d.set && typeof d.set === 'object') {
      const ent = Object.entries(d.set);
      if (ent.length !== 1) throw new HttpsError('invalid-argument', 'Ubah satu ciri pada satu masa.');
      const [k, want] = ent[0];
      const f = BY[k];
      if (!f) throw new HttpsError('invalid-argument', 'Ciri tidak dikenali.');
      if (typeof want !== 'boolean') throw new HttpsError('invalid-argument', 'Nilai mesti hidup atau mati.');
      if (want) {
        if (!f.built) throw new HttpsError('failed-precondition', f.label + ' belum dibina dan tidak boleh diaktifkan. ' + f.needs);
        if (!(await readyOf(f))) throw new HttpsError('failed-precondition', f.label + ' belum sedia: ' + f.needs);
        if (d.confirm !== 'AKTIF') throw new HttpsError('failed-precondition', 'Taip AKTIF untuk mengesahkan.');
      } else if (d.confirm !== 'HENTI') throw new HttpsError('failed-precondition', 'Taip HENTI untuk mengesahkan.');
      const prev = onOf(f, await stored());
      await db.ref('settings/features/' + k).set({ on: want, by: req.auth.uid, at: Date.now() });
      await db.ref('adminLogs').push({ type: 'feature_flag', feature: k, from: prev, to: want, by: req.auth.uid, at: Date.now() });
    }
    const s = await stored();
    const ready = await Promise.all(FEATURES.map(readyOf));
    return { ok: true, features: FEATURES.map((f, i) => ({ k: f.k, label: f.label, built: f.built, ready: ready[i], on: onOf(f, s),
      def: f.def === true, needs: f.needs, at: (s[f.k] || {}).at || null })) };
  };

  return { api, isOn, require, FEATURES };
};
