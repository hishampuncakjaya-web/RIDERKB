# MYRIDERKU PRO V2: laporan pembangunan

Status: **siap dibangunkan dan diuji dalam sandbox (emulator).** Belum dideploy ke LIVE. Deploy hanya dibuat oleh Pengasas melalui skrip Cloud Shell.

## Keputusan Pengasas yang dilaksanakan

| Perkara | Keputusan | Pelaksanaan |
|---|---|---|
| Logo | Logo **M moden** kekal sebagai logo rasmi utama | Ikon app, favicon dan kepala portal menggunakan logo M |
| Maskot | Robot premium MYRIDERKU sebagai **maskot berasingan**. Nama rasmi MYRIDERKU, tiada nama lain, tiada logo mahkota | Fail `myriderku-mascot.svg`: vektor merah, putih dan emas dengan lambang M di dahi. Dipakai dalam MYRIDERKU AI dan halaman Admin AI di semua portal |
| Wallet | Paparkan semua fungsi. Top Up, Pindah Wang, Modal Pusingan dan Beli Guna Baki **dikunci, berlabel AKAN DATANG** | Fungsi yang dikunci tidak memanggil sebarang backend. Keluarkan dan Sejarah kekal menggunakan aliran pengeluaran sedia ada (caj ditanggung pemohon) |
| MYRIDERKU AI | Bina sepenuhnya; aktif hanya apabila kunci API dimasukkan | `functions/ai.js` + UI + panel Admin, dengan fail-closed |
| Peringkat, Mata Prestasi, Ranking | Data sebenar sahaja; tiada ganjaran wang | `functions/perf.js` + UI + panel Admin |
| Iklan & perkongsian | Kongsi pautan kedai, produk dan promosi; jangan dakwa integrasi API | Kongsi manual ke WhatsApp, Facebook, Telegram, X, TikTok, Instagram dan YouTube |
| Ride penumpang | Ditangguh (D5) | Butang dikunci dengan mesej "menunggu kelulusan polisi Fasa D5" |

## MYRIDERKU AI

- **Bebas penyedia.** Menggunakan penyesuai *OpenAI-compatible Chat Completions*, yang disokong oleh DeepSeek, OpenAI dan penyedia lain. Admin memilih penyedia, model dan URL di `admin-ai.html`.
- **Kunci API** disimpan dalam Secret Manager `AI_API_KEY` sahaja. Kunci tidak disimpan dalam RTDB dan tidak dihantar ke pelayar. Skrip deploy mencipta placeholder `BELUM_DITETAPKAN`.
- **Fail-closed.** Tiada panggilan keluar dibuat jika AI dimatikan, kunci tiada, model atau URL tiada, atau had dicapai. Pengguna nampak status "BELUM AKTIF". Tiada jawapan simulasi.
- **Kawalan kos:**
  - had soalan per pengguna sehari (lalai 20);
  - had global sehari;
  - had token sebulan;
  - bajet USD sebulan;
  - token maksimum setiap jawapan;
  - jarak minimum 3 saat antara soalan.

  Jika penyedia gagal, kuota pengguna dikembalikan.
- **Log:**
  - `ai/usage/{bulan}` menyimpan agregat permintaan, token, kos dan peranan;
  - `ai/log` menyimpan metadata sahaja. **Kandungan soalan dan jawapan tidak disimpan.**
- **Peranan disahkan pelayan.** Pelanggan tidak boleh menyamar sebagai Vendor atau Admin.
- **Konteks** hanya daripada data sebenar pengguna itu sendiri. Contohnya untuk Vendor: nama kedai, bilangan produk, penilaian, dan jualan serta produk terlaris 30 hari.
- **Peraturan AI:**
  - tidak boleh membuat atau mengubah pesanan, bayaran, wallet atau ganjaran;
  - tidak menjanjikan bonus;
  - tidak meminta kata laluan atau OTP;
  - dimaklumkan bahawa fungsi wallet baharu belum tersedia.
- **Pengaktifan memerlukan dua langkah:**
  1. Masukkan kunci dalam Cloud Shell:
     `printf '%s' 'KUNCI' | gcloud secrets versions add AI_API_KEY --data-file=- --project riderkb-fe7e1`
  2. Deploy semula `aiStatus, aiAsk, adminAiConfig`.

  Selepas itu, di `admin-ai.html`, tetapkan penyedia dan model, kemudian tekan **Aktifkan AI** dan taip `AKTIF`.

## Mata Prestasi, Peringkat & Ranking (formula `perf-v1`)

- **Mata** = wSelesai × pesanan selesai + wBintang × Σ(bintang − 3). Nilai lalai: wSelesai = 10, wBintang = 2.
- **Sumber data:**
  - Rider: `orders/{id}` dengan status `selesai`; penilaian daripada `orders/{id}/rating` (sedia ada, dikawal Rules).
  - Vendor: `vorders` dengan status `selesai`; penilaian daripada `vorders/.../rating` (`rateOrder`).
- **Kadar terima:**
  - Rider: tawaran eksklusif `dispatch/{id}.candidates` yang diterima.
  - Vendor: diterima ÷ (diterima + ditolak).
- **Kadar selesai** = selesai ÷ (selesai + batal selepas diterima).
- **Anti-manipulasi:**
  - pesanan sendiri tidak dikira;
  - maksimum 3 pesanan dikira bagi setiap pelanggan sehari;
  - setiap pesanan dikira sekali;
  - akaun digantung atau belum diluluskan tidak disenaraikan;
  - minimum 3 pesanan selesai untuk masuk ranking.
- **Tempoh** mengikut waktu Malaysia: minggu bermula Isnin 00:00; bulan bermula hari 1.
- **Peringkat** berdasarkan mata sepanjang masa: Gangsa 0, Perak 300, Emas 1000, Platinum 3000.
- **Privasi:** ranking memaparkan nama pendek (cth. "Ahmad H.") atau nama kedai sahaja. UID tidak didedahkan.
- **Tiada wang.** Tiada perubahan pada wallet, ledger atau Formula. Admin boleh melaras pemberat di `admin-ai.html`, dan setiap perubahan direkod dalam `adminLogs`.

## Antara muka PRO V2

Modul bersama `myriderku-pro.js` dipasang ke dalam portal sedia ada. Log masuk, aliran pesanan dan Firebase tidak diubah.

- **Vendor:** grid 12 menu:
  - Pesanan, Produk, Promosi, Kongsi Kedai;
  - Wallet, Jaringan, Analitik, Prestasi;
  - MYRIDERKU AI, Ulasan, Bantuan, Iklan Berbayar (dikunci).

  Navigasi bawah menggunakan ikon garis.
- **Rider:** grid 8 menu:
  - Terima Order, Tugas Aktif, Wallet (baki sebenar), Pendapatan;
  - Prestasi & Ranking, Jemput Rakan, MYRIDERKU AI, Ride Penumpang (dikunci).
- **Pelanggan:** grid 8 menu:
  - Hantar Barang, Beli di Kedai, Jejak Pesanan, Ganjaran & VIP;
  - Jemput Rakan, Wallet, MYRIDERKU AI, Ride Penumpang (dikunci).
- **Admin:** halaman baharu `admin-ai.html` untuk status AI, konfigurasi, penggunaan dan kos, serta pemberat Prestasi.
- **Pautan terus kedai:** `customer-shop.html?kedai=<uid>`, untuk perkongsian ke media sosial.

## Fungsi backend baharu (7)

`perfMe`, `perfBoard`, `adminPerfConfig`, `aiStatus`, `aiAsk`, `adminAiConfig`, `adminAiUsage` (jumlah 52 fungsi).

## Rules (calon V93; belum dideploy, D12)

`perf` dan `ai` ditutup kepada klien. `vorders/$uid` diberi `.indexOn: createdAt`. Rules LIVE sedia ada sudah menutup nod baharu secara lalai (`.read/.write: false` di akar).

## Belum dibuat / menunggu keputusan

- Kod QR kedai: belum dibuat. Perkongsian pautan sudah tersedia.
- Gambar 3D maskot: versi vektor disediakan. Jika Pengasas mempunyai fail 3D asal (PNG lutsinar beresolusi tinggi), ia boleh menggantikan `myriderku-mascot.svg` tanpa perubahan kod.
- Top Up, Pindah Wang, Modal Pusingan dan Beli Guna Baki: menunggu Billplz (D9) dan kelulusan polisi.
- Ride penumpang: D5.

## Log deploy (12 Dis 2026)

1. **Cubaan deploy dari Cloud Shell.** Sandaran RTDB berjaya dibuat (`~/myriderku-sandaran/20261212-*`).
2. **Functions: GAGAL.** Billing projek tidak aktif (`UREQ_PROJECT_BILLING_NOT_OPEN`, `billingEnabled: false`). Pemeriksaan menunjukkan 0/52 fungsi menjawab, termasuk fungsi lama. Ini bermakna backend LIVE sudah terhenti disebabkan billing, bukan disebabkan deploy ini.
3. **Hosting.** Versi skrip `a2a0238` belum mempunyai pagar "jangan sentuh Hosting jika Functions gagal", jadi frontend V93 (`93453ad6d4e9a39a`) sempat dinaikkan ke LIVE.
4. **Rollback Hosting: BERJAYA.** LIVE dikembalikan ke versi asal `8db7118edad91bc5`, disahkan melalui API Hosting.
5. **Skrip dibaiki (`c3debb5`).**
   - Billing disemak di awal; skrip berhenti tanpa mengubah apa-apa jika billing tidak aktif.
   - Hosting tidak disentuh melainkan semua Functions berjaya dideploy.
   - Tiada prompt `gcloud` yang tersembunyi.
   - Had masa dikenakan pada setiap semakan.
6. **Langkah seterusnya.** Pengasas mengaktifkan semula billing (pelan Blaze), kemudian menjalankan semula skrip.

## Kunci Ciri Admin (`admin-ciri.html`) — tambahan 12 Dis 2026

Panel Admin untuk menghidupkan/menghentikan ciri apabila sudah sedia (cth. selepas akaun Billplz dibayar & kunci ditetapkan). Dikuatkuasa di **backend** (`functions/features.js`), bukan sekadar butang paparan.

| Ciri | Lalai | Boleh diaktifkan bila |
|---|---|---|
| Bayaran Online (Billplz) | MATI | Kunci Billplz sebenar (API, X-Signature, Collection ID) wujud dalam Secret Manager → Admin taip `AKTIF` |
| Pengeluaran Wallet | AKTIF | Brek kecemasan — `HENTI` menyekat permohonan baharu; baki tidak disentuh |
| Prestasi & Ranking | AKTIF | Brek kecemasan |
| Top Up, Pindah Wang, Modal Pusingan, Beli Guna Baki, Ride Penumpang, Iklan Berbayar | AKAN DATANG | **Tidak boleh** diaktifkan dari panel — perlu pembangunan + kelulusan Pengasas |
| MYRIDERKU AI | MATI | Diurus di `admin-ai.html` (status dipaparkan di panel ini) |

- `paymentCreate` kini memerlukan suis Bayaran Online; tujuan `topup` turut memerlukan suis Top Up (terkunci). `billplzWebhook` tidak disekat supaya bil sedia ada tetap disahkan.
- Setiap perubahan: satu ciri sekali, pengesahan bertaip, log `adminLogs` (type `feature_flag`, from/to/by/at). Simpanan `settings/features` (Rules sedia ada: Admin sahaja).
- Fungsi baharu: `featureFlags`, `adminFeatureFlags` → jumlah **54** fungsi.
- Ujian (emulator): Kunci Ciri 11/11 · UI e2e 24/24 · v93-journey 46/46 · PRO V2 17/17 · backend-regression 64/64 · smoke tempatan LULUS (59 aset, 0 rosak).
