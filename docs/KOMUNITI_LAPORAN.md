# Komuniti MYRIDERKU — Ekosistem Aktiviti Harian (12 Dis 2026)

**Strategi Pengasas:** MYRIDERKU menjadi *daily activity ecosystem* yang menggabungkan Social Community, Business Activity (Vendor), Rider Activity, Mentorship Activity dan Customer Activity. Aktiviti sosial **tidak boleh mengganggu** tempahan, penghantaran, pembayaran, wallet dan Marketplace.

## Seni bina (diasingkan)
- Backend baharu `functions/social.js` dengan dua callable sahaja: `social` (pengguna) dan `adminSocial` (Admin). Jumlah fungsi kini **56**.
- Data di `social/*` dalam RTDB. Klien tiada akses terus; semua akses melalui backend. Rules calon: `social` read/write false.
- Tiada laluan kod ke pesanan, bayaran, wallet atau ledger. Ujian membuktikan wallet, ledger dan pesanan tidak berubah.
- Setiap modul ada suis dalam **Kunci Ciri** (`admin-ciri.html`).

| Modul | Suis | Lalai |
|---|---|---|
| Suapan Komuniti, Profil, Notifikasi aktiviti | `komuniti` | AKTIF |
| Ikuti Kedai + notifikasi siaran kedai | `ikutiKedai` | AKTIF |
| Pasukan Pembimbing (ahli, pencapaian, tahniah, chat pasukan) | `pasukan` | AKTIF |
| Lencana pencapaian (data sebenar, tiada wang) | `lencana` | AKTIF |
| Komuniti Kawasan + pengumuman Admin | `komunitiKawasan` | MATI (aktifkan selepas semak senarai kawasan) |
| Kegiatan Sosial (tiada kutipan wang) | `kegiatanSosial` | MATI (aktifkan bila Admin bersedia memantau) |

## Ciri
- **Navigasi utama:**
  - Kad "Komuniti MYRIDERKU" di laman utama Customer, Rider dan Vendor. Kad ini memaparkan bilangan notifikasi dan aktiviti terkini daripada kedai/pasukan yang diikuti.
  - Tab **Komuniti** dalam navigasi bawah Customer dan Vendor.
  - Halaman `komuniti.html` mempunyai bar navigasi: Suapan · Kegiatan · Pasukan · Notifikasi · Profil.
- **Suapan:** tab Semua / Diikuti / Kawasan. Siaran teks dan gambar sebenar (dimampatkan di pelayar, maksimum ~260KB).
  - Jenis siaran: Umum, Tips, Pengalaman; Promosi untuk Vendor sahaja; Pengumuman untuk Admin sahaja.
  - Pengguna boleh suka, komen, kongsi, padam siaran sendiri dan lapor.
- **Notifikasi aktiviti** (dalam app): suka, komen, siaran kedai diikuti, pengikut baharu, tahniah, penyertaan kegiatan, pengumuman kawasan.
- **Profil:** nama dipendekkan, peranan, peringkat, statistik sebenar, lencana, bio, kawasan, siaran terkini, dan senarai kedai diikuti.
- **Lencana:** Penghantaran 10/100/500, Rider 5 Bintang, Kedai 10/100/500 pesanan, Kedai 5 Bintang, Kedai Popular, Pelanggan Pertama/Tetap/Setia, Pembimbing, Pembimbing 10 Jemputan, Pembina Pasukan, Penyumbang/Aktif Komuniti, Disukai Ramai, Sukarelawan. Semuanya dikira daripada data sebenar dan **tiada nilai wang**.
- **Pasukan Pembimbing:** ahli dibimbing beserta status, pencapaian dan peringkat; pembimbing sendiri; ucap tahniah (sekali sehari bagi setiap ahli); chat pasukan (hanya ahli); butang jemput rakan.
- **Ikuti Kedai:** butang di halaman kedai. Vendor dimaklumkan bila ada pengikut baharu. Pengikut dimaklumkan bila kedai membuat siaran.
- **Kegiatan Sosial:**
  - Pengguna boleh menganjurkan kegiatan (tajuk, tempat, kawasan, masa 1 jam hingga 90 hari dari sekarang) dan menekan "Saya sertai".
  - Penganjur dimaklumkan bila ada peserta. Kegiatan turut disiarkan dalam suapan.
  - Kata seperti derma, transfer, RM dan akaun bank **ditolak**.

## Moderasi (keputusan Pengasas: terus siar + lapor)
- Tapisan automatik menolak kata kesat, nombor telefon/akaun dan pautan luar. Hanya pautan MYRIDERKU dibenarkan.
- Had kadar: 10 siaran sehari (jarak 20 s), 80 komen sehari, 3 kegiatan sehari.
- Siaran yang dilaporkan oleh 3 pengguna berbeza disembunyikan automatik. Pelapor yang sama tidak dikira dua kali.
- Halaman `admin-komuniti.html` membolehkan Admin:
  - menyemak laporan, kemudian Sembunyikan / Papar / Gantung pengguna;
  - melihat siaran terkini dan Padam;
  - melihat kegiatan;
  - membuat pengumuman (ikut kawasan, dengan notifikasi);
  - mengurus senarai kawasan (lalai: 10 daerah Kelantan + Lain-lain).
- Semua tindakan Admin dilog dalam `adminLogs`.

## Privasi
Komuniti tidak memaparkan telefon, emel, alamat atau lokasi langsung. Nama dipendekkan (contoh "Ahmad H."). Identiti dan peranan disahkan oleh pelayan, jadi peranan palsu daripada klien diabaikan. Akaun belum lulus atau disekat boleh membaca suapan tetapi tidak boleh menyiar.

## Ujian (emulator; bukan LIVE)

| Ujian | Keputusan |
|---|---|
| Komuniti backend | 15/15 |
| Kunci Ciri | 11/11 |
| UI e2e | 27/27 (termasuk 3 ujian Komuniti baharu) |
| v93-journey | 46/46 |
| PRO V2 | 17/17 |
| backend-regression | 64/64 |
| Smoke tempatan | LULUS |

Gambar skrin ujian: `docs/deploy/shots/komuniti/`.

## Belum termasuk
- **Notifikasi push** (FCM, di luar app) belum dibina. Notifikasi kini dalam app sahaja: lencana di loceng dan di kad laman utama.
- **Deploy LIVE** menunggu billing Google aktif. Selepas itu, jalankan skrip Cloud Shell yang sama.

## Notifikasi Push ke Telefon (FCM)

- Backend `functions/push.js`: token disimpan melalui backend sahaja (`push/u/{peranan}/{uid}`, `push/o/{pesanan}`), peranan disahkan pelayan, had 10 peranti/akaun, 80 mesej/hari/kunci, token rosak dibuang automatik.
- Pencetus RTDB: `pushOnOrder` (status pesanan & rider tiba → pelanggan; batal → rider), `pushOnDispatch` (tawaran baharu → rider), `pushOnVorder` (pesanan kedai → vendor; status → pelanggan). Notifikasi Komuniti turut dihantar sebagai push.
- Lalai **MATI**: perlu (1) kunci Web Push (VAPID) disimpan di Admin Komuniti dan (2) suis "Notifikasi Push ke Telefon" di Kunci Ciri. Push tidak boleh menggagalkan tempahan: semua penghantaran dalam try/catch, pencetus berasingan.
- Pembetulan keselamatan operasi: SDK Functions 10.x meminta token Messaging pada setiap panggilan bila kebenaran notifikasi diberi; kegagalan service worker lalai menyebabkan panggilan backend (tempahan, wallet) gagal. `v81-callables.js` (v=97) mematikan permintaan token itu (backend tidak menggunakannya).
- iPhone: perlu pasang ke Skrin Utama (iOS 16.4+).

### Ujian
- `functions/tests/push.test.js` 11/11 LULUS (penghantar stub — emulator FCM tiada).
- UI e2e 28/28 LULUS (Chromium headless baharu, kebenaran notifikasi diberi). Tangkapan skrin: `docs/deploy/shots/push/`.
- Penghantaran FCM SEBENAR **belum diuji** — disahkan selepas deploy melalui Admin Komuniti › Hantar ujian.

### Cara aktifkan (selepas deploy)
1. Firebase Console › Project settings › Cloud Messaging › Web Push certificates › Generate key pair.
2. Salin kunci awam → Admin › 💬 Komuniti › Simpan kunci.
3. Admin › 🔐 Kunci Ciri › hidupkan "Notifikasi Push ke Telefon" (taip AKTIF).
4. Daftar peranti ini → Hantar ujian.

## Fasa 1 lengkap — arahan rasmi Pengasas (empat modul sosial)

| Modul | Status | Bukti |
|---|---|---|
| Suapan Komuniti | COMPLETED · TESTED | siar teks+gambar, suka, komen, **balas komen (satu peringkat)**, **padam komen** (penulis/pemilik siaran), lapor siaran & komen, padam siaran, Admin moderasi, pagination, had kadar, tapisan, **sekatan kandungan berulang** (siaran sama 24 jam, komen sama 1 jam) |
| Ikuti Kedai | COMPLETED · TESTED | ikut/berhenti, senarai diikuti, profil kedai, **notifikasi automatik menu baharu / harga promosi / promosi kedai** (pencetus `socialOnMenu`, `socialOnShopPromo` — baca sahaja `vmenu`/`vshops`, sekali setiap item, maks 6 sehari), **senarai pengikut untuk vendor** (nama dipendekkan sahaja) |
| Pasukan Pembimbing | COMPLETED · TESTED | rujukan langsung sebenar (`referrals`), status & pencapaian, sembang kumpulan, ucap tahniah, **lapor mesej pasukan** (2–3 laporan → disembunyi, Admin semak/papar semula) |
| Lencana Pencapaian | COMPLETED · TESTED | **rekod kekal** `social/badges/{uid}/{kod}` = nama, sebab (nilai data), tarikh; ditulis pelayan sahaja melalui transaksi (tiada berganda); tahap 10/100/500/**1,000**; Pelanggan Aktif, Rider Berprestasi, Vendor Cemerlang, Kedai 5 Bintang, Pembimbing Aktif; suka siaran sendiri tidak dikira; notifikasi lencana; **Admin: log terkini, semak pengguna, tarik balik / pulihkan** (dilog `adminLogs`) |

Tiada wang, bonus atau komisen baharu. Formula kewangan, wallet, ledger, pesanan dan `vmenu` disahkan tidak berubah oleh ujian.

### Ujian (Firebase Emulator, kod sebenar)
- `social.test.js` 15/15 · `social2.test.js` 9/9 (baharu) · `features` 11/11 · `push` 11/11 · `pro-v2` 17/17 · `v93-journey` 46/46 · regresi backend 64/64
- UI e2e 29/29 (saiz telefon 390×844) termasuk balas komen & Admin rekod lencana. Tangkapan skrin: `docs/deploy/shots/komuniti/komuniti-balas.png`, `admin-lencana.png`
- Smoke tempatan: LULUS

### Status deployment: BLOCKED
- Projek Firebase pada pelan **Spark** — Cloud Functions memerlukan billing aktif (Blaze).
- Deploy dijalankan Pengasas di Cloud Shell: `bash docs/deploy/deploy-v93-cloudshell.sh` (backup, rollback, smoke automatik).
- Rules V93 menunggu D12; modul sosial tidak memerlukan Rules dibuka (semua melalui backend).
- Ujian telefon Android sebenar & push FCM sebenar: selepas deploy.

## Fasa A — Aktiviti Harian (tanpa ciri wang)

| Ciri | Status | Butiran |
|---|---|---|
| Stori 24 Jam | COMPLETED · TESTED | Teks berwarna (6 warna jenama) atau gambar sebenar; hilang selepas 24 jam (dibuang automatik); kiraan tontonan unik untuk pemilik sahaja; lapor (3 → sembunyi, Admin semak); padam; maks 5 sehari; tapisan & sekatan berulang |
| Ulasan Bergambar Pesanan | COMPLETED · TESTED | Hanya pesanan **selesai milik pelanggan sendiri** dalam 14 hari; kedai dikenal pasti melalui `mkIndex`; 1–5 bintang + gambar → siaran "Pengalaman" dengan lencana "Pesanan sebenar"; kedai dimaklumkan; sekali bagi setiap pesanan. **Tidak mengubah rating pesanan atau penilaian kedai sedia ada.** Butang di `customer-track.html` selepas pesanan selesai |
| Cabaran Mingguan | COMPLETED · TESTED | Rider Paling Rajin & Kedai Paling Laris (statistik Prestasi sebenar, termasuk had anti-manipulasi 3 pesanan/pelanggan/hari), Bintang Komuniti (suka daripada orang lain), Pembimbing Minggu Ini (rujukan langsung minggu ini). Juara diberi **lencana** oleh jadual `socialWeeklyAward` setiap Ahad 23:55 MYT (sekali seminggu). Tiada wang |
| Kad Kongsi Bergambar | COMPLETED · TESTED | Kad 1080×1350 dijana dalam telefon (canvas, tiada pelayan luar) untuk siaran, ulasan, lencana dan kedudukan cabaran; Kongsi gambar (Web Share) / muat turun; pautan jemputan sebenar pengguna |
| Undian | COMPLETED · TESTED | 2–4 pilihan berbeza, dibuka 3 hari, satu undi seorang (transaksi), keputusan % selepas mengundi |

Suis Kunci Ciri baharu: `stori`, `ulasanPesanan`, `cabaran`, `undian` (lalai AKTIF, boleh dihentikan Admin).
Deploy tambahan: pencetus jadual `socialWeeklyAward` (API Cloud Scheduler diaktifkan dalam skrip deploy).

### Ujian
- `social3.test.js` 8/8 (baharu) · social 15/15 · social2 9/9 · features 11/11 · push 11/11 · pro-v2 17/17 · journey 46/46 · regresi 64/64
- UI e2e 30/30 termasuk stori, undian, ulasan pesanan bergambar, kad kongsi, cabaran. Tangkapan skrin: `docs/deploy/shots/komuniti/komuniti-stori.png`, `komuniti-ulasan.png`, `komuniti-kad-kongsi.png`, `komuniti-cabaran.png`
- Smoke tempatan LULUS
- Status deploy: **BLOCKED** (billing Google / pelan Spark), sama seperti di atas.
