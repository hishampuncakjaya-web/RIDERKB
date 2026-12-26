# RIDER OS — Laporan FASA 0 (Audit & Persediaan)

Tarikh: 13 Disember 2026 · Cabang: `claude/myriderku-customer-app-30q7uj` · **TIDAK di-deploy ke LIVE.**

Arahan Pengasas: *"Mulakan dengan FASA 0 sahaja … Jangan deploy ke LIVE sehingga saya menyemak laporan dan memberikan kelulusan secara jelas."*
Semua perubahan di bawah ada dalam repo sahaja. Firebase LIVE, Hosting LIVE dan backend Vercel (`main`) **tidak disentuh**.

---

## 1. Ringkasan untuk Tuan

| Perkara | Keputusan |
|---|---|
| Gambar Komuniti Base64 | Dimatikan sementara (suis baharu **Gambar Komuniti**, lalai MATI). Teks, suka, komen, balasan dan stori teks kekal berfungsi. |
| Gambar Base64 sedia ada | **Tidak dipadam.** Alat pindah ke Cloudinary dibina (Admin › Komuniti). Data asal kekal sehingga Tuan luluskan. |
| Cloudinary | Kod siap. Belum aktif kerana 3 kunci belum dimasukkan di Vercel. |
| Formula komisen / wallet / settlement / bayaran / dispatch | **Tidak diubah.** |
| Ujian | Semua ujian emulator PASS (senarai di §8). Tiada ujian LIVE dibuat. |
| Kos | RM0. Tiada perkhidmatan berbayar ditambah. |

---

## 2. Audit Kod Rider (`rider.html`, 49 KB)

**Panggilan backend yang digunakan** (semua melalui `v81-callables.js` → API Vercel):
`listRiderOrders`, `acceptOrder`, `riderUpdateOrderStatus`, `riderMarkArrival`, `riderDeclineOrder`, `riderSaveProof`, `riderPublishLocation`.

**Bacaan/tulisan terus RTDB:** `riders/{uid}` (profil, `online`, `lat/lng/t/spd`), `hazards`, `orderContacts/`, `orders/`, `.info/connected`.

**Status ONLINE:** ditetapkan oleh klien selepas GPS pertama berjaya. `riders/{uid}/online` ditulis semula setiap 15 saat. Ia ditetapkan `false` bila Rider berhenti.

**Amaran pesanan sedia ada:** `RKB.beep()`, fail `rider-alert-aisyah.wav`, notifikasi service worker, `wakeLock`.

**Kesimpulan untuk Rider OS (Fasa 1):** Rider OS boleh dibina sebagai **lapisan paparan baharu** yang memanggil callable yang sama. Tiada backend kedua diperlukan. Rider Classic kekal sebagai lalai dan sandaran.

---

## 3. Audit Penerimaan Pesanan & Dispatch

| Fakta | Nilai sebenar dalam kod |
|---|---|
| Tempoh eksklusif Rider terdekat | 60 saat (`EXCLUSIVE_MS`) |
| Calon maksimum | 5 Rider (`MAX_CANDIDATES`) |
| Selepas 60 s atau semua calon menolak | Dibuka kepada semua Rider layak |
| `acceptOrder` | Transaksi: semak lulus/gantung/online → status `baru` → bayaran disahkan → hak tawaran → baki COD → tempah baki |
| Dua Rider tekan serentak | Hanya seorang berjaya; seorang lagi terima "Pesanan telah diambil" |

**⚠️ Penemuan penting (tidak diubah, perlu keputusan Tuan):** `acceptOrder` menjalankan transaksi pada **akar pangkalan data (`/`)**. Setiap kali Rider menerima pesanan, pelayan memuat turun **seluruh RTDB** (sekarang ±2.6 MB).

Akibatnya:
- Kuota muat turun Firebase cepat habis apabila pesanan bertambah. Contoh: 300 pesanan × 2.6 MB ≈ 780 MB sebulan.
- Transaksi diulang setiap kali ada tulisan lain serentak di mana-mana dalam pangkalan data.

Cadangan untuk Fasa 1, sebelum "Slide to Accept": tukar kepada transaksi yang lebih sempit (pesanan + rider sahaja). Ini perubahan backend kritikal, jadi saya **tidak** mengubahnya tanpa kelulusan Tuan dan ujian penuh.

**Peraturan Pengasas dipatuhi:** dispatch tidak berubah ikut ranking, dan tiada data pesaing palsu.

---

## 4. Audit Gambar Base64 dalam RTDB (melanggar ketetapan "Jangan simpan Base64 dalam RTDB")

| # | Lokasi | Sumber | Status selepas FASA 0 |
|---|---|---|---|
| 1 | `social/media/{pid}` | Siaran & ulasan bergambar Komuniti | **Dihentikan** (suis MATI). Alat pindah ke Cloudinary siap. |
| 2 | `social/storyMedia/{sid}` | Stori gambar | **Dihentikan.** Stori lama hilang sendiri selepas 24 jam, jadi tiada pemindahan diperlukan. |
| 3 | `vcover/{uid}` | Gambar sampul kedai | Belum diubah. Dicadang dipindah dalam Fasa 3. |
| 4 | `proofs/{orderId}` | Bukti hantar Rider | Belum diubah: ini **operasi pesanan**, tidak boleh dimatikan. Dicadang dipindah dalam fasa berasingan dengan kelulusan. |
| 5 | `proofsP/{orderId}` | Bukti ambil Rider | Sama seperti #4. |

Saya tidak membaca LIVE untuk mengira saiz sebenar. Selepas deploy, angka sebenar untuk #1 akan dipaparkan di panel Admin.

---

## 5. Persediaan Cloudinary (dibina dalam FASA 0)

**Backend (`functions/socialmedia.js`, baharu):**
- Suis Kunci Ciri `gambarKomuniti`:
  - lalai **MATI**;
  - **tidak boleh dihidupkan** selagi `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` dan `CLOUDINARY_API_SECRET` belum ada.
- Suis MATI:
  - siaran, stori atau ulasan yang membawa gambar ditolak dengan mesej "Muat naik gambar Komuniti dihentikan sementara… Siaran teks masih boleh dihantar.";
  - **tiada Base64 baharu ditulis**.
- Suis HIDUP:
  - pelayan memuat naik gambar ke Cloudinary (folder `myriderku/komuniti` atau `myriderku/stori`) dan menyimpan **URL sahaja** dalam `social/mediaCld` / `social/storyCld`;
  - padam siaran atau stori juga memadam aset Cloudinary miliknya;
  - stori luput dibersihkan.
- Kuota Cloudinary 100% → muat naik dihentikan. Teks tetap berfungsi. Tiada naik taraf pelan.
- Paparan: URL Cloudinary yang disahkan diutamakan; jika belum dipindah, gambar Base64 lama tetap dipaparkan.

**Alat pindah (Admin › Komuniti › "Gambar Komuniti → Cloudinary"):**
- "Semak (tanpa muat naik)": senarai yang akan dipindah; tiada muat naik.
- "Pindah 10 gambar", untuk setiap gambar:
  1. muat naik;
  2. **sahkan URL benar-benar memaparkan imej** (GET, jenis `image/*`, saiz > 0);
  3. rekod `social/mediaCld/{pid}` dengan cap jari SHA-256 data asal.
- Gagal pengesahan → dicatat sebagai ralat. Tiada rekod dibuat dan gambar lama terus dipaparkan.
- Jalan semula selamat: `public_id` tetap, jadi tiada salinan berganda.
- **Tiada butang padam.** Data asal hanya dipadam selepas kelulusan Tuan (langkah berasingan kemudian).

**Keselamatan:** API Secret hanya di environment variables backend. Pelayar tidak menerima kunci atau tandatangan. Ujian mengesahkan rahsia tidak muncul dalam mana-mana respons atau RTDB.

**Frontend:**
- `komuniti.html`: butang Gambar (siaran, stori, ulasan) diganti notis bila suis MATI.
- `admin-komuniti.html`: panel status dan pindah.
- `myriderku-pro.js`: kad kongsi boleh guna imej Cloudinary (`crossOrigin`).

**Belum diuji:** muat naik ke **akaun Cloudinary sebenar**, kerana kunci belum diberikan. Ujian guna stub yang mengesahkan tandatangan SHA-1 seperti Cloudinary.

---

## 5A. Dasar Tempoh Simpan Gambar (arahan Tuan: "gambar tidak penting simpan sekejap sahaja")

Tujuan: semua gambar kekal dalam had **percuma** (Firebase Spark + Cloudinary Free) sehingga Tuan naik taraf.

| Jenis gambar | Penting? | Tempoh simpan (lalai) | Selepas tempoh |
|---|---|---|---|
| Stori | Tidak | 24 jam (sedia ada) | Stori & gambar hilang |
| Gambar siaran Komuniti | Tidak | **30 hari** (Admin boleh ubah 3–365) | Gambar sahaja dibuang; teks, suka, komen kekal |
| Gambar ulasan pesanan | Sederhana | **90 hari** (14–730) | Gambar sahaja dibuang; teks & bintang kekal |
| Bukti ambil/hantar Rider | Sementara (rujukan aduan) | **30 hari selepas pesanan tamat** (14–365) | Gambar dibuang; rekod masa bukti dalam pesanan kekal. Pesanan aktif tidak disentuh. |
| Gambar produk, sampul kedai, QR DuitNow | **Penting** | Kekal | Tidak dibuang |
| Resit bayaran (K1) | **Penting (kewangan)** | Kekal | Tidak dibuang |
| Pengumuman Admin | Penting | Kekal | Tidak dibuang |

**Cara kerja (`functions/imgretention.js`):**
- **Lalai MATI.** Tuan hidupkan di Admin › Komuniti › "Tempoh Simpan Gambar" dengan menaip `AKTIF`. Pemadaman adalah kekal, jadi ia perlu kelulusan bertaip.
- **Semak** dahulu: hanya menyenaraikan apa yang akan dibuang. Tiada pemadaman.
- Berjalan sendiri paling kerap setiap 6 jam semasa Komuniti digunakan. Jadual harian 03:17 juga disediakan. Tiada cron tambahan diperlukan.
- Had 300 gambar setiap larian. Setiap larian direkod dalam `imgRet/runs` dan setiap perubahan tetapan dilog dalam `adminLogs`.
- Semakan guna senarai kunci sahaja (shallow), jadi gambar tidak dimuat turun semasa semakan dan kuota tidak terbazir.
- Wallet, ledger, pesanan, sampul kedai dan QR disahkan **tidak disentuh** oleh ujian.

**Kesan:** dengan hidup, saiz RTDB berhenti membesar akibat gambar lama. Gambar komuniti di Cloudinary juga dibuang selepas tempoh, jadi kuota Cloudinary Free kekal rendah.

## 6. Laporan Keselamatan

| Perkara | Status |
|---|---|
| `social/*`, `dispatch` | Rules: klien tiada akses (backend sahaja) ✓ |
| `riderOffers/{uid}` | Rider baca miliknya sahaja; tulis = pelayan ✓ |
| `riders/{uid}` | Rider tulis profil sendiri; `approved`, `suspended`, `wallet`, `walletReserved`, `walletLog` dilindungi ✓ |
| `riders/{uid}/online` | Klien boleh tulis sendiri. Risiko kecil: Rider boleh "online" tanpa GPS sebenar. Dicadang semakan masa GPS terakhir di `acceptOrder` (Fasa 1, dengan kelulusan). |
| Rahsia (Billplz, Cloudinary, akaun servis) | Hanya di Vercel Environment Variables; tiada dalam repo awam ✓ |
| Root transaction `acceptOrder` | Lihat §3: risiko kos/prestasi, bukan kebocoran data |

---

## 7. Laporan Kos (ZERO-COST)

> Had di bawah daripada pengetahuan umum. **Belum disahkan dari laman rasmi**: laman Cloudinary, Firebase dan Vercel tidak boleh dicapai dari persekitaran saya. Tuan boleh semak di papan pemuka masing-masing.

**1. Percuma 100%:** Web Audio (siren), Web Speech (suara robot, bergantung pada suara telefon), CSS/SVG (paparan Royal Fusion), GPS pelayar, kod ini sendiri.

**2. Percuma dengan had:**
- Cloudinary Free: ±25 kredit sebulan, tanpa kad. MYRIDERKU berhenti pada 100% dan tidak naik taraf.
- Firebase Spark: RTDB 1 GB simpanan, 10 GB muat turun sebulan, **100 sambungan serentak**. Bila habis, perkhidmatan disekat, tidak dicaj.
- Vercel Hobby: had pelaksanaan; **penggunaan komersial tidak dibenarkan** oleh terma Hobby.
- cron-job.org: percuma.

**3. Berbayar:** tiada digunakan.

**4. Alternatif percuma:**
- Suara rakaman sintetik percuma yang sah, jika suara telefon Melayu tiada.
- Notifikasi melalui FCM sedia ada.

**5. Risiko kos masa depan:**
- Had **100 sambungan serentak** Spark: Rider, pelanggan dan vendor yang aplikasinya terbuka serentak dikira. Ini had pertama yang akan dicapai.
- Muat turun RTDB daripada root transaction `acceptOrder` (§3).
- Terma Hobby Vercel untuk perniagaan.
- Kuota Cloudinary jika gambar komuniti banyak. Dikawal: berhenti pada 100%.

---

## 8. Ujian (emulator sahaja, projek `demo-myriderku`)

| Ujian | Keputusan |
|---|---|
| `socialmedia.test.js` (baharu: suis, pindah, pengesahan, kuota, rahsia) | **10/10 PASS** |
| `imgretention.test.js` (baharu: lalai MATI, Semak, tempoh, bukti aktif kekal, kewangan tidak disentuh, automatik 6 jam) | **6/6 PASS** |
| `social.test.js` / `social2` / `social3` | 15/15 · 9/9 · 8/8 PASS |
| `features.test.js` / `pro-v2` / `images` / `push` | 11/11 · 17/17 · 15/15 · 11/11 PASS |
| `k1pay.test.js` / `v93-journey.test.js` | 16/16 · 50/50 PASS |
| `backend-regression.test.js` (`BACKEND=functions/index.js`) | 64/64 PASS |
| `ui-e2e.emulator.js` (Chromium sebenar) | **39/39 PASS**: termasuk notis gambar MATI, siaran gambar → Cloudinary (tiada Base64), panel Admin pindah & Tempoh Simpan Gambar |

Ujian emulator **bukan** bukti LIVE berfungsi.

---

## 9. Pelan Sandaran (sebelum deploy FASA 0)

1. Jalankan semula skrip go-live di Cloud Shell. Ia membuat sandaran RTDB, Rules dan versi Hosting sebelum apa-apa perubahan.
2. Backend Vercel: deploy baharu boleh dipulihkan dengan **Promote** deployment sebelumnya di Vercel (satu klik).
3. Pemindahan gambar tidak memadam data asal, jadi tiada data hilang walaupun pemindahan gagal.

---

## 10. Fail Diubah

**Baharu:**
- `functions/socialmedia.js`
- `functions/imgretention.js`, `functions/lib/shallow.js`, `functions/tests/imgretention.test.js`
- `functions/tests/socialmedia.test.js`
- `functions/tests/cld-stub.js`
- `docs/RIDER_OS_FASA0_AUDIT.md`

**Diubah:**
- `functions/social.js`
- `functions/social-daily.js`
- `functions/features.js`
- `functions/index.js`
- `komuniti.html`
- `admin-komuniti.html`
- `myriderku-pro.js`
- `sw.js` (cache `v96-13`), `v81-callables.js` (`adminImgRetention`; versi `?v=102` di semua laman)
- `admin.html`, `vendor.html`, `customer.html`, `rider.html` (versi skrip `myriderku-pro.js?v=5`)
- `functions/tests/social.test.js`, `functions/tests/social3.test.js`, `functions/tests/ui-e2e.emulator.js`

**Tidak disentuh:**
- formula komisen 79/19/2;
- wallet, settlement, aliran bayaran, dispatch;
- Rules V93;
- data LIVE.

---

## 11. Isu Terbuka / Menunggu Tuan

1. **Kelulusan deploy FASA 0.** Perlu dua langkah: sync backend ke Vercel `main` (LIVE) dan Hosting.
2. **Kunci Cloudinary:** Tuan masukkan 3 kunci di Vercel › Environment Variables. Jangan tampal dalam chat.
3. Keputusan tentang root transaction `acceptOrder` (§3) sebelum Fasa 1.
4. Pindah `vcover`, `proofs` dan `proofsP` ke Cloudinary: fasa berasingan.
5. Pautan jemputan ikut peranan (commit `8a50dc4`) masih menunggu `bash g.sh` di Cloud Shell.
