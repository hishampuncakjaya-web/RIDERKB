# Audit Peta — MYRIDERKU Universal Map Engine (Seksyen 13)

Tarikh: 18 Disember 2026 · Status: **AUDIT SAHAJA — tiada kod diubah, tiada deploy**

## Asas rujukan

| | Sumber |
|---|---|
| **LIVE** | Branch `live-snapshot` (commit `5b9edbc`, 13 Dis 2026). Ini salinan fail hosting LIVE. Ia mengandungi nota `README_V91_6_ALL_MAPS_STANDARD_MS.md` dan `README_V91_7_LIVE_RADAR_DETAILS_MS.md`. |
| Branch kerja | `claude/myriderku-customer-app-30q7uj` (commit `358cd53`), belum dideploy |

**Kaedah:** semakan kod statik dan perbandingan baris demi baris antara LIVE dan branch.
**Had:** audit ini **tidak** diuji pada telefon sebenar, di STAGING atau di LIVE. Semua keputusan "ada" bermaksud *kod wujud*, bukan *disahkan berfungsi pada peranti*. Ujian penerimaan seksyen 14 masih perlu dibuat di STAGING dengan peranti sebenar.

## 1. Teknologi peta semasa (LIVE)

| Komponen | Penyedia | Kos | Catatan |
|---|---|---|---|
| Library peta | Leaflet 1.9.4 | Percuma | Leaflet hanya memaparkan peta; ia tidak mengira laluan. |
| Tile | `tile.openstreetmap.org` | Percuma | Polisi OSM melarang penggunaan berat tanpa pelayan sendiri. Ini risiko apabila trafik membesar. |
| Laluan jalan sebenar | OSRM awam: `router.project-osrm.org`, sandaran `routing.openstreetmap.de` | Percuma, tanpa API key | Pelayan demo tanpa jaminan perkhidmatan (SLA) dan tanpa data trafik. Profil laluan ialah **kereta (driving)**, termasuk untuk motosikal. |
| Carian alamat | Nominatim (OSM) | Percuma | Had 1 permintaan sesaat. `mrk-loc.js` dalam branch sudah menghadkannya kepada 1.1 saat. |
| GPS | `navigator.geolocation` (pelayar) | Percuma | |
| API key rahsia di frontend | **Tiada** | | Sudah mematuhi seksyen 12. |

Fail peta yang dikongsi:
- `common.js`: `baseMap()` (peta dan butang ⛶), `getRoute()` (OSRM), `makeNav()` (garisan laluan Rider), `flowLine()`, `glide()`.
- `map-controls.js` (V88): butang skrin penuh, pinch zoom, dan double tap untuk **zoom**.
- Helper V91.6 dalam setiap halaman: double tap atau double click untuk **skrin penuh**, dengan pin, popup dan kawalan dikecualikan.

## 2. Senarai peta

| Halaman | Peta | Status LIVE |
|---|---|---|
| `customer.html` | Peta Tempah (Ambil / Hantar) | Berfungsi |
| `customer-track.html` | Jejak pesanan + lokasi Rider | Berfungsi |
| `rider.html` | Peta tugasan + GPS Rider | Berfungsi |
| `vendor.html` | Lokasi kedai | **ROSAK di LIVE**: peta kelabu. Puncanya `let L=[]` pada baris 176 menindih Leaflet `L`. Sudah dibaiki dalam branch (`e4536d5`), belum dideploy. |
| `admin.html` | Radar Admin (Rider + pesanan) | Berfungsi |
| `track.html`, `shop.html` | Halaman lama (V lama, `common.js?v=46/38`) | Tidak dipautkan oleh navigasi semasa. Cadangan: kekalkan dan jangan ubah. |
| `customer-shop.html`, `admin-kewangan.html` | Tiada peta | Carian `L.map(` sebelum ini memberi padanan palsu (pembolehubah biasa). |

Perbezaan kod peta antara LIVE dan branch: **hanya** `customer.html` (pusat peta dinamik dan bias carian ikut lokasi pengguna) dan `vendor.html` (pembaikan `L` dan pusat dinamik). Kod peta `rider.html`, `customer-track.html`, `admin.html` dan `common.js` adalah **sama** dengan LIVE.

## 3. Matriks berbanding Ketetapan (✅ ada · ⚠️ separa / risiko · ❌ belum ada)

| Ciri | Customer | Jejak | Rider | Vendor | Admin |
|---|---|---|---|---|---|
| Dua pin, warna berbeza | ✅ hijau / merah | ✅ | ✅ (Ambil/Hantar pesanan) | — satu pin kedai (dibenarkan, seksyen 2) | ✅ |
| Pin boleh diseret | ✅ kedua-dua | — (paparan sahaja) | — | ✅ | — |
| Letak pin dengan ketik peta | ✅ ketik sekali | — | — | ❌ | — |
| Letak pin dengan **double tap** | ❌ (double tap = skrin penuh) | — | — | ❌ | — |
| Carian alamat | ✅ Nominatim | — | — | ⚠️ ada medan alamat, tiada carian pada peta | — |
| Koordinat + alamat sepadan | ✅ | ✅ | ✅ | ✅ | ✅ |
| My Location | ✅ | ❌ tiada butang | ✅ GPS berterusan (`watchPosition`) | ✅ butang GPS (`#sgeo`) | ✅ pusatkan ke lokasi saya |
| Double tap skrin penuh + butang tutup | ✅ (V91.6) | ✅ | ✅ | ✅ | ✅ |
| Butang ⛶ skrin penuh | ✅ | ✅ | ✅ | ✅ | ✅ |
| Pinch zoom + butang +/− | ✅ | ✅ | ✅ | ✅ | ✅ |
| Auto fokus / auto fit | ✅ fit dua pin | ✅ fit pin + Rider | ✅ ikut tugasan | ⚠️ fokus pin kedai sahaja | ✅ fit semua + butang "radarFit" |
| Laluan jalan sebenar | ✅ OSRM | ✅ `makeNav` | ✅ `makeNav` | ❌ tiada pratonton laluan | ✅ `makeNav` setiap pesanan aktif |
| Jarak ikut laluan | ✅ `distance` OSRM | ⚠️ papar `o.km` yang disimpan | ⚠️ jarak garis lurus (haversine) | — | — |
| ETA | ✅ `duration` OSRM + 8 min | ❌ tiada | ❌ tiada | — | — |
| Lokasi Rider langsung | — | ✅ | ✅ | ⚠️ panel butiran (V91.7), bukan peta | ✅ |
| Kira semula laluan | — | ⚠️ refresh setiap 15 s jika bergerak > 80 m | ⚠️ sama | — | ⚠️ sama |
| Kesan penyimpangan laluan | — | ❌ | ❌ | — | — |
| Mesej jika laluan gagal | ✅ "⚠️ Laluan jalan tak dapat dimuat, jarak dianggar" | ❌ garis lurus putus-putus tanpa label | ❌ sama | — | ❌ sama |
| Mesej jika GPS tiada / pilih manual | ✅ (branch: chip "Pilih lokasi anda") | — | ⚠️ | ✅ | ⚠️ |

**Global Logistics (9.5):** tiada modul dalam LIVE atau branch. Tiada yang perlu diaudit, dan tiada yang patut dibina tanpa arahan khusus.

## 4. Penemuan penting

1. **Peta Vendor rosak di LIVE.** Pembaikan sudah ada dalam branch dan menunggu deploy Tuan.
2. **Pertindihan gerak isyarat double tap (perlu disahkan pada telefon).** `map-controls.js` (V88) menukar double tap kepada *zoom in*, manakala helper V91.6 menukar double tap kepada *skrin penuh*. Kedua-dua pendengar dipasang pada peta yang sama, jadi satu double tap berkemungkinan menyebabkan **zoom dan skrin penuh serentak**. Ini belum diuji pada peranti.
3. **Konflik dalam Ketetapan sendiri.** Seksyen 2 mahu *double tap untuk letak pin*, manakala seksyen 4 mahu *double tap untuk skrin penuh*. Satu gerak isyarat tidak boleh buat kedua-duanya. Ini perlu keputusan Pengasas (lihat seksyen 5).
4. **Garis lurus tanpa label.** Jika OSRM gagal, `makeNav` (Rider, Jejak, Admin) melukis garis lurus putus-putus tanpa memberitahu pengguna. Seksyen 7 melarang garis lurus dijadikan pengganti laluan jalan. Customer sudah memaparkan amaran; tiga peta lain belum.
5. **Rider tiada ETA dan jarak berbaki ikut jalan.** Jarak Rider dikira dengan garis lurus (haversine). OSRM sudah memulangkan `distance` dan `duration` tanpa kos tambahan, tetapi nilai itu tidak dipaparkan.
6. **Jejak Customer tiada ETA** dan tiada butang My Location.
7. **Pusat lalai `baseMap()` masih Kota Bharu** (`[6.1254,102.2381]`) untuk Rider, Jejak dan Admin sebelum auto fit berlaku. Ini bertentangan dengan arahan lokasi dinamik seluruh Malaysia, walaupun kesannya hanya sekejap.
8. **Profil laluan ialah kereta.** OSRM awam hanya ada profil kereta. Untuk motosikal, laluan mungkin berbeza sedikit (contohnya lorong motosikal). Tiada alternatif percuma yang setara tanpa pelayan sendiri.
9. **Risiko kapasiti.** Tile OSM, OSRM demo dan Nominatim adalah perkhidmatan awam percuma yang mempunyai polisi penggunaan. Ia sesuai untuk peringkat sekarang, tetapi bukan jaminan untuk skala besar. Menukar penyedia memerlukan audit kos dan kelulusan Pengasas (seksyen 15).
10. **Tiada API key rahsia** dalam frontend peta. Ini mematuhi seksyen 12.

## 5. Keputusan yang diperlukan daripada Pengasas

| # | Perkara | Pilihan |
|---|---|---|
| P1 | Fungsi double tap | (a) Kekal seperti LIVE V91.6: **skrin penuh**. Letak pin guna ketik sekali (seperti sekarang). Buang zoom double tap dalam `map-controls.js` supaya tiada pertindihan. *(Cadangan)* · (b) Double tap = letak pin, dan skrin penuh guna butang ⛶ sahaja. |
| P2 | Garis lurus bila laluan gagal | Kekalkan garis putus-putus tetapi tambah label jelas "Anggaran garis lurus — laluan jalan tidak dapat dimuat" *(Cadangan)*, atau sembunyikan garis sepenuhnya. |
| P3 | Penyedia laluan | Kekal OSRM awam percuma (zero-cost). Kajian alternatif hanya bila trafik memerlukan, dengan audit kos. |

## 6. Pelan integrasi berperingkat (selepas kelulusan; tiada perubahan dibuat lagi)

Prinsip: **tambah dalam modul bersama, jangan bina semula.** Fungsi LIVE yang baik dikekalkan.

| Fasa | Kerja | Fail | Risiko |
|---|---|---|---|
| M1 | Selesaikan pertindihan double tap mengikut P1 | `map-controls.js` | Rendah |
| M2 | Label "laluan anggaran" bila OSRM gagal (P2) dan pulangkan `distance`/`duration` daripada `makeNav` | `common.js` | Rendah |
| M3 | Rider: papar **jarak berbaki dan ETA ikut jalan** daripada OSRM, dikemas kini setiap refresh laluan sedia ada (15 s) | `rider.html` | Sederhana; aliran tugasan tidak disentuh |
| M4 | Jejak Customer: ETA Rider ke pickup/destinasi + butang My Location | `customer-track.html` | Rendah |
| M5 | Vendor: ketik peta untuk letak pin, carian alamat (Nominatim melalui `MRKLoc`), dan pratonton destinasi pesanan | `vendor.html` | Sederhana |
| M6 | Pusat lalai `baseMap()` ikut `MRKLoc` atau paparan Malaysia (bukan Kota Bharu) | `common.js` | Rendah |
| M7 | Kesan penyimpangan Rider: jika Rider > 150 m dari garisan, kira semula serta-merta (dalam had kekerapan) | `common.js` `makeNav` | Sederhana |

Setiap fasa: ujian emulator dan pelayar tanpa sambungan dahulu, kemudian **ujian STAGING pada telefon sebenar oleh Tuan** berpandukan senarai semak seksyen 14. Tiada deploy automatik.

## 7. Perlindungan LIVE (seksyen 15)

Audit ini tidak mengubah Firebase LIVE, Rules, konfigurasi hosting atau sebarang fail kod. Tiada penyedia ditukar, dan tiada deploy dibuat.

## 8. Keputusan Pengasas (18 Dis 2026)

> "map saya nak berfungsi seperti yang sedang live"

- Fungsi peta **dikekalkan seperti LIVE V91.6/V91.7**. Pelan M1 hingga M7 **tidak dilaksanakan** tanpa arahan baharu.
- Perbezaan peta dalam branch berbanding LIVE yang dikekalkan:
  1. Pembaikan peta Vendor yang kelabu di LIVE (`let L` → `ORDERS`). Tanpa pembaikan ini, peta Vendor tidak dapat berfungsi seperti peta lain.
  2. Pusat peta Customer dan Vendor serta bias carian alamat ikut lokasi pengguna, bukan Kota Bharu tetap. Ini mengikut arahan lokasi dinamik Pengasas. Pin, seret, laluan, skrin penuh dan zoom tidak berubah.
