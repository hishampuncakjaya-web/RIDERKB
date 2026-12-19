# Laporan QA — Customer App Fasa 1

Tarikh: 9 Disember 2026

## Jenis ujian yang dijalankan

| Ujian | Alat | Keputusan |
|---|---|---|
| Sintaks JavaScript (`app.js`, `i18n.js`, ujian) | `node --check` | PASS |
| Liputan terjemahan: setiap kunci digunakan wujud; EN/中文/தமிழ் lengkap | skrip Node | PASS (0 kunci hilang) |
| Ujian UI hujung-ke-hujung (36 kes) | Playwright Chromium, 390×844 + 1280×860 | **36/36 PASS** |

Perintah: `LEAFLET_DIR=<folder leaflet/dist> node customer-app/tests/e2e.js` (tanpa `LEAFLET_DIR`, Leaflet dimuat dari CDN).

## Had ujian — PENTING

Ujian UI menggunakan **Firebase tiruan dalam memori** (`tests/mock-firebase.js`) serta jawapan tiruan untuk OSRM, Nominatim, Open-Meteo dan jubin peta. Ini mengesahkan logik UI, navigasi dan **bentuk** panggilan ke backend. Ia **tidak** mengesahkan:

- Cloud Functions sebenar yang deployed (lihat K2 — sumber deployed tidak ada dalam repo).
- Firebase Rules sebenar (bacaan `orders/{id}`, tulisan `orders/{id}/rating`).
- Firebase Auth E-mel/Kata Laluan sebenar, e-mel pengesahan/reset sebenar, Google/Apple.
- Rider App sebenar menulis `riderLoc`, `arrivedAt`, status.
- GPS peranti Android sebenar, rangkaian lemah, latar belakang.
- Bunyi WebAudio sebenar (Chromium headless; hanya logik togol diuji).

**Ujian integrasi Customer → Backend → Rider → Vendor → Admin BELUM dijalankan.** Ia memerlukan projek Firebase staging/Emulator dan sumber `functions/` yang deployed (D2, D12).

## Senarai kes (semua PASS dengan Firebase tiruan)

A Splash · B Login (salah kata laluan, Google belum aktif dinyatakan jujur, akaun sedia ada) · D Lupa kata laluan · C Daftar (pengesahan medan, berjaya → Dashboard, kod jemputan disimpan) · E Semua butang Dashboard · F Hantar Barang (peta, GPS, carian alamat, jarak 7.4 km, cuaca) · M Semak Pesanan (RM5.00 + RM2.40 = RM7.40) · N Pembayaran (FPX/QRPayBiz/E-Wallet tidak boleh dipilih) · X Akaun (`saveCustomerProfile`) · Hantar pesanan (`createCustomerOrder`; klien **tidak** menghantar `price`, `riderPay`, `status`) · K/L Radar · O Rider terima (tiada penanda rider palsu tanpa `riderLoc`) · O Lokasi LIVE + ETA · O Tiba pickup → diambil → selesai · Q Penilaian · Sahkan terima (`customerConfirmReceipt`) · AE Notifikasi untuk 5 peristiwa · P Pesanan Saya & tab · Batal semasa mencari Rider (`customerCancelOrder`) · G/H/I Marketplace (senarai, kategori, carian, butiran, Makanan & Minuman) · AA Favorit · AB Promosi Vendor · R–W Program Pembimbing (7 skrin, tiada data rekaan) · X/Y/Z/AC Profil, alamat, kaedah bayaran, bantuan/FAQ · Y Tambah alamat · AD 4 bahasa · Bunyi senyap/hidup · AF Log keluar · Pengasingan data antara pengguna · Desktop 1280px · Tiada ralat JavaScript · Tiada permintaan ke Firebase produksi.

## Pepijat ditemui & dibaiki semasa QA
1. Toast menghalang klik butang di bawahnya → `pointer-events:none`, dipindah ke atas.
2. Butang "Tempah Sekarang" boleh ditekan semasa jarak/cuaca dikira → dilumpuhkan sehingga siap.
3. Ralat Leaflet `_leaflet_pos` apabila peta ditutup semasa pemasa/animasi → pengawal ditambah.

## Tangkapan skrin
`docs/customer-app/screenshots/` (login, dashboard, ringkasan 10 skrin).
