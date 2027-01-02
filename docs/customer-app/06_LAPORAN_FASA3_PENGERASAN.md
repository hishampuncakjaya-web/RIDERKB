# Laporan Fasa 3 — Pengerasan & Kualiti Customer App (SANDBOX)

Tarikh: 2026-12-12 · Branch: `claude/myriderku-customer-app-30q7uj`
**Tiada deploy, tiada merge, tiada perubahan fail/Rules/database/konfigurasi LIVE.** Hanya folder `customer-app/` (tidak digunakan oleh LIVE) dan dokumen diubah.
Fasa ini dipilih kerana tidak memerlukan keputusan Pengasas. Kerja backend, kewangan dan pembayaran sebenar kekal menunggu D1, D2 (sumber V91), D4–D9 dan semakan Rules produksi.

> **Kemas kini Fasa 3B:** Leaflet `unpkg`+SRI dan Firebase `gstatic` telah digantikan dengan salinan hos sendiri dalam `customer-app/vendor/`; CSP diketatkan. Lihat `08_LAPORAN_UAT_FASA3B.md` §B.

## A. Ringkasan
| Bidang | Hasil |
|---|---|
| Ujian serangan XSS (data pelayan + URL berbahaya) | Lulus; ujian mutasi membuktikan ujian dapat mengesan kelemahan |
| Content-Security-Policy + SRI Leaflet | Dipasang dan diuji |
| Aksesibiliti WCAG 2.1 A/AA (axe-core 4) pada 14 skrin | 0 pelanggaran serius/kritikal (1 dibaiki: kontras kedai tutup) |
| Mod luar talian (Service Worker skop `/customer-app/`) | 5/5 lulus |
| Audit XSS statik halaman LIVE (laporan sahaja) | Tiada XSS ditemui |
| E2E Customer App | **41/41 PASS** (sebelum ini 37) |

## B. Keselamatan pelayar
1. **Ujian XSS sebenar** (`customer-app/tests/e2e.js`):
   - Muatan `<img onerror>`, `<svg onload>` dan `<script>` disuntik ke dalam `ref`, `service`, `riderName`, `riderPhone`, `riderPlate`, alamat ambil/hantar, nota, carian Marketplace (URL) dan ID pesanan (URL).
   - Muatan dipaparkan sebagai teks dan tidak dilaksanakan.
   - **Ujian mutasi:** apabila fungsi `esc` dirosakkan secara sengaja, ujian GAGAL seperti dijangka. Kod kemudian dipulihkan.
2. **Content-Security-Policy** (meta dalam `customer-app/index.html`):
   - Skrip hanya daripada `self`, `unpkg.com` (Leaflet), `gstatic` (Firebase) dan hos Firebase. Tiada `unsafe-inline` untuk skrip.
   - `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`.
   - `connect-src` dihadkan kepada Firebase, OSRM, Nominatim dan Open-Meteo.
3. **Subresource Integrity:**
   - Leaflet 1.9.4 kini dimuat daripada `unpkg.com` dengan hash SHA-256 rasmi. Hash ini disahkan sama dengan pakej npm `leaflet@1.9.4`.
   - Fail CDN yang diubah akan ditolak oleh pelayar.
   - Firebase (`gstatic`) tidak menerbitkan hash SRI, jadi ia dilindungi oleh CSP sahaja.
4. **Cadangan pengehosan (D3, tidak dilaksanakan):** `frame-ancestors`, HSTS dan `X-Content-Type-Options` mesti dihantar sebagai header HTTP oleh pengehos, bukan melalui meta. Contoh untuk `_headers` (fail LIVE, TIDAK diubah):
   ```
   /customer-app/*
     X-Content-Type-Options: nosniff
     Referrer-Policy: strict-origin-when-cross-origin
     Permissions-Policy: camera=(), microphone=(), geolocation=(self)
     Content-Security-Policy: frame-ancestors 'none'
   ```

## C. Aksesibiliti (WCAG 2.1 A/AA, axe-core 4)
- **Skrin yang diimbas:** Login, Daftar, Lupa kata laluan, Utama, Hantar Barang, Pesanan, Marketplace, Pembimbing, Profil, Bantuan, Notifikasi, Bahasa, Alamat dan Kaedah Bayaran.
- **Dibaiki:** kedai yang tutup sebelum ini dipaparkan dengan `opacity .55`, jadi kontras teks gagal AA. Kini latar kelabu dan ikon kelabu, manakala teks kekal kontras penuh.
- **Belum diimbas automatik:** skrin radar/jejak pesanan yang aktif (peta) dan semakan pesanan. Skrin ini dimasukkan dalam UAT manual.

## D. Luar talian
- **Service worker** `customer-app/sw.js` (skop `/customer-app/` sahaja):
  - Fail app diambil dari rangkaian dahulu; cache hanya sebagai sandaran.
  - Leaflet diambil dari cache dahulu.
  - **Firebase, Functions, peta, laluan dan cuaca tidak pernah disimpan dalam cache.**
- `sw.js` LIVE di root tidak diubah. SW app baharu hanya mengawal `/customer-app/`.
- **Banner luar talian** dalam 4 bahasa: "Tiada sambungan internet… tempahan & pembayaran tidak dapat dihantar".
- **Ujian** `customer-app/tests/offline.js`:
  - SW berdaftar dengan skop yang betul.
  - Shell disimpan dalam cache, tiada data API dalam cache.
  - Muat semula semasa luar talian masih membuka app, dan banner dipaparkan.
  - Banner hilang apabila sambungan kembali. Tiada ralat JS.
- **Push/FCM** belum diaktifkan (D11, kunci VAPID).

## E. Audit XSS statik halaman LIVE (laporan sahaja)
- **Diimbas:** `customer.html`, `customer-track.html`, `customer-shop.html`, `rider.html`, `vendor.html`, `admin.html` dan `common.js`. Semakan merangkumi semua interpolasi `${…}` dalam `innerHTML`, pengendali `on*=` sebaris, serta `href`/`src` dinamik.
- **Dapatan:**
  - Semua data pengguna yang dipaparkan melalui HTML melalui `esc()`, atau dipaparkan menggunakan `textContent`.
  - Pautan Google Maps dibina daripada koordinat berangka (`f6`).
  - URL gambar dilarikan (`img src`, yang tidak boleh melaksanakan `javascript:`).
  - **Tiada XSS ditemui.**
- **Had:** ini semakan statik (heuristik + semakan manual baris yang ditanda), bukan ujian penembusan penuh.
- Risiko LIVE yang terbesar kekal **Rules** (Laporan 05: S1). Jika pangkalan data terbuka, penyerang boleh menulis data terus tanpa perlu XSS.

## F. Fail berubah
| Fail | Perubahan |
|---|---|
| `customer-app/index.html` | CSP, referrer policy, Leaflet `unpkg` + SRI, versi aset v2 |
| `customer-app/app.js` | Banner luar talian, pendaftaran SW (skop sendiri) |
| `customer-app/i18n.js` | `offline`, `backOnline` (BM/EN/中文/தமிழ்) |
| `customer-app/app.css` | Kontras kedai tutup, gaya `.netbar` |
| `customer-app/sw.js` | Baharu |
| `customer-app/tests/e2e.js` | +XSS, +CSP/SRI, +axe (2 ujian), SW disekat dalam suite utama, laluan Leaflet `unpkg` |
| `customer-app/tests/offline.js` | Baharu |
| `docs/customer-app/06_…`, `07_SENARAI_SEMAK_UAT.md`, `CHANGELOG.md` | Dokumen |

## G. Cara ulang ujian
```
npm i axe-core@4 leaflet@1.9.4        # sekali, dalam folder kerja
AXE=node_modules/axe-core/axe.min.js LEAFLET_DIR=node_modules/leaflet/dist node customer-app/tests/e2e.js
LEAFLET_DIR=node_modules/leaflet/dist node customer-app/tests/offline.js
```
Tanpa `AXE`, ujian aksesibiliti dilangkau (bukan dikira lulus).

## H. Risiko terbuka (dibawa dari Fasa 2B)
S1 Rules produksi belum disahkan · S2/S3 pepijat backend (perlu sumber V91) · S5 transaksi akar DB · S6 formula 80% vs 79/19/2 · D1 kaedah log masuk · K8 VAPID/App Check kosong.

## I. Keputusan Pengasas yang masih diperlukan
D1, D2 (sumber V91), D3 (pengehosan/header), D4–D9, D11, D14 (semakan terjemahan 中文/தமிழ் oleh penutur asli), D15. Juga keputusan skrip `semak-rules-produksi.sh`.

## J. Rollback
`git revert <commit Fasa 3>`, atau pulihkan folder `customer-app/` daripada commit `7a5da0e`. Untuk peranti yang sudah memasang SW baharu, buang pendaftarannya melalui DevTools → Application → Service Workers → Unregister. App baharu belum di-deploy, jadi tiada pengguna LIVE terjejas.
