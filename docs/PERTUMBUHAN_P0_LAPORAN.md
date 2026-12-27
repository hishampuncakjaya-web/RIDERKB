# Laporan Pembinaan P0 — Enjin Pertumbuhan MYRIDERKU

Rujukan: `docs/PERTUMBUHAN_VIRAL_SPESIFIKASI.md` (bahagian 5.1–5.4).

**Status:** dibina dan diuji dalam emulator sahaja. Belum di-deploy. Semua suis lalai **TUTUP**, jadi tiada apa yang berubah di LIVE sehingga Admin mengaktifkannya.

## Keputusan Pengasas yang dilaksanakan

| # | Keputusan | Pelaksanaan |
|---|---|---|
| 1 | P0 diluluskan sebagai fasa pertama | Kedai Dicari, Sokong Kedai, Jemput Peniaga dan Iklan Jejak |
| 2 | Ambang mengikut nilai cadangan | Carian ≥3 pengguna unik dalam 30 hari. Penyokong dipaparkan bila ≥5. Pesanan di laman jemputan dipaparkan bila ≥3 dalam 90 hari. Boleh diubah di Admin › Kedai Dicari › Ambang. |
| 3 | Nama kedai dipaparkan hanya selepas Admin lulus | Calon baharu berstatus `semakan` dan tidak kelihatan kepada sesiapa kecuali Admin |
| 4 | Jemputan Rider tanpa had | `invPerDayRider = 0` (tiada had). Vendor 5 sehari. Satu pautan aktif bagi setiap kedai bagi setiap pengajak (pautan sama dipulangkan, bukan spam). |
| 5 | Pelanggan boleh terus mencadangkan kedai baharu | Butang **Cadang** dan **Cadangkan "…"** dalam kotak carian. Cadangan masuk `semakan` (keputusan 3). |
| 6 | Terus ke seluruh Malaysia | Kawasan = 16 negeri. Negeri dikesan daripada poskod atau nama negeri dalam alamat ambil. Pengguna memilih negeri melalui cip. |

## Apa yang dibina

### Backend (`functions/grow.js`, callable `grow` dan `adminGrow`)
- **Kedai Dicari daripada pesanan sebenar**
  - Selepas Rider menekan **Selesai** dan selepas penyelesaian wang (`settleDelivery`), pesanan *Tapau Makanan* atau *Beli Barang / Pasar* tanpa kedai MYRIDERKU direkodkan.
  - Rekod adalah idempoten bagi setiap pesanan.
  - Teks berbentuk alamat rumah atau nombor telefon ditolak.
  - Lokasi dibundarkan kira-kira 500 m.
  - Ralat di sini tidak menjejaskan pesanan.
  - Trigger RTDB tidak berjalan di Vercel, jadi rekod dibuat terus di langkah ini.
- **Carian tanpa hasil:** pengguna berdaftar sahaja. Nama dan uid dihash, maksimum 20 sehari bagi setiap pengguna. Menjadi calon bila ≥3 pengguna unik dalam 30 hari.
- **Sokong:** sekali bagi setiap akaun.
  - Akaun yang berumur kurang 24 jam, disekat, atau tetamu tanpa nama direkod tetapi **tidak dikira**.
  - Pengguna boleh menarik balik sokongan.
- **Jemput Peniaga**
  - Hanya Rider atau Vendor yang diluluskan. Kotak persetujuan wajib.
  - Token rawak, sah selama 14 hari.
  - Kod Pembimbing pengajak disertakan, jadi ganjaran hanya melalui Program Pembimbing sedia ada. Tiada ganjaran berganda dan tiada hak Pembimbing automatik.
- **Admin:** list, approve (boleh ubah nama atau negeri), reject, remove (permintaan pemilik), merge, activate, scan (imbas semula pesanan lepas) dan settings.
  - **Activate** hanya boleh selepas Vendor diluluskan. Semua penyokong menerima notifikasi sekali sahaja (Komuniti dan push jika aktif).
- `grow/*` ditulis oleh pelayan sahaja. Rules LIVE (calon V93) menolak akses klien secara lalai, jadi **tiada perubahan rules**.

### Paparan
| Fail | Fungsi |
|---|---|
| `customer-shop.html` + `mrk-grow.js` | Bahagian **Kedai Dicari** (cip negeri, Sokong, Kongsi, Cadang). Kotak "belum ada" bila carian tiada hasil. Pautan `?dicari=` menyerlahkan kedai. |
| `kedai-dicari.html?as=rider|vendor` | Senarai kedai dicari, butang **Saya kenal peniaga ini**, persetujuan, pautan jemputan, WhatsApp dan Salin |
| `rider.html`, `vendor.html` | Banner **Jemput Peniaga** muncul hanya bila suis aktif. Vendor: `?cand=` dituntut automatik selepas pendaftaran kedai. |
| `jemput.html` (awam, tanpa log masuk) | Nama kedai, kiraan sebenar (jika ≥ ambang), nama ringkas pengajak dan butang **Daftar kedai** (`vendor.html?cand=…&ref=KOD`). Tiada data peribadi. |
| `admin-grow.html` (+ menu Admin Pro) | Tab mengikut status, Lulus, Ubah nama, Tolak, Gabung, Aktifkan, Keluarkan, Imbas 30 hari dan Ambang |
| `jejak.html` | Blok iklan **Kedai Dicari** bila suis `iklanJejak` aktif. Data `trackPublic` tidak diubah. |

## Tidak disentuh
- Formula komisen (79/19/2), tip, wallet, ledger, settlement dan aliran pembayaran.
- Program Pembimbing (hanya dibaca dan diguna semula).
- Data asal: tiada yang dipadam.
- Rules RTDB.
- Firebase LIVE.

## Ujian (emulator sahaja — BUKAN bukti LIVE)

| Ujian | Keputusan |
|---|---|
| `functions/tests/grow.test.js` (11 kes spesifikasi §13 + cadangan, tetamu dan Admin) | 12/12 |
| `functions/tests/grow-ui.emulator.js` (pelayar: suis mati, Customer, Rider, laman awam, Admin, ?dicari, Jejak, wallet tidak berubah, tiada ralat JS) | 13/13 |
| Regresi suite sedia ada | ui-e2e 44/44, adminpro-ui 25/25, customer-auth-ui 12/12, promo-ui 8/8, cash-ui 10/10, trackshare-ui 8/8 |
| Smoke pada binaan hosting simulasi | LULUS (85 aset/pautan, 0 rosak) |

**Nota ujian:**
- Akaun yang baru dicipta dalam emulator Auth (kurang 24 jam) **tidak dikira** sebagai penyokong. Itu tingkah laku yang direka.
- **Kemas kini 27 Dis 2026:** fail ini telah diganti dengan Rules V93 yang tertutup. Catatan asal:
- Fail `database.rules.json` dalam repo ialah fail lama yang dibuka penuh (`.read/.write: true`). Fail ini **tidak** digunakan oleh skrip go-live, yang memasang `rules-candidates/database.rules.V93_CANDIDATE.json`. Jangan deploy `database.rules.json` secara manual.

## Cara mengaktifkan (selepas deploy)
1. Admin Pro › **Kunci Ciri**: aktifkan **Kedai Dicari** dan **Sokong Kedai & Cadang Kedai Baharu**. Taip `AKTIF`.
2. Admin Pro › **Kedai Dicari** › **Imbas 30 hari** untuk mengumpul calon daripada pesanan lepas.
3. Semak tab **Semakan**: luluskan nama yang betul, tolak rumah persendirian atau kedai yang sudah berdaftar.
4. Bila sudah ada beberapa kedai diluluskan, aktifkan **Jemput Peniaga**, kemudian **Iklan Jejak**.
5. Bila sebuah kedai mendaftar dan Vendor diluluskan, tekan **Aktifkan** pada calon itu supaya penyokong dimaklumkan.

---

# Fasa P1 — Scout, Misi Kawasan, Battle mingguan, Kad episod, Metrik

Dibina atas arahan Pengasas "ok awak buatkan yang terbaik" selepas perbandingan dengan dokumen *Community Viral Engine*. Semua bahagian di bawah suis (lalai **TUTUP**) dan **tidak menyentuh wang**.

## Apa yang dibina

| Ciri | Suis | Fungsi |
|---|---|---|
| **Saya jumpa kedai baharu** (Scout) | `jemputPeniaga` | Rider/Vendor yang diluluskan mencadangkan kedai sebenar: nama, kategori, **poskod wajib (5 angka)**, bandar (pilihan), lokasi GPS (pilihan, dibundarkan ~500m), persetujuan wajib. Masuk sebagai **Semakan**, nama penemu (ringkas, cth "Hakim R.") dicatat. Had 20/hari. |
| **Misi Kawasan** | `cabaranKawasan` | Setiap poskod yang ada ≥ 2 kedai diluluskan: bar kemajuan *aktif / jumlah* (cth 16100 Kota Bharu 1/2 aktif). |
| **Battle Kawasan mingguan** | `cabaranKawasan` | Mata dikira daripada data sebenar: +10 setiap kedai diaktifkan minggu ini, +1 setiap pesanan **selesai** di kedai itu (had 30/kedai). Juara minggu lepas dipaparkan. Minggu bermula Isnin 00:00 MYT. |
| **Penggerak terbaik** | `cabaranKawasan` | Rider/Vendor yang menjumpai/menjemput kedai yang kini **aktif** (bukan sekadar klik). |
| **Kad kongsi episod** | `kadViral` | Gambar 1080×1350 dijana dalam telefon (tiada muat naik, tiada Base64 ke RTDB). Episod 1 dicari → 2 N penyokong (hanya bila ≥ ambang) → 3 mendaftar → 4 AKTIF. Kongsi terus (Android) atau Muat turun + WhatsApp. |
| **Metrik klik** | (sentiasa bila Kedai Dicari aktif) | Pautan `?dicari=…&src=wa|fb|tt|ig|kongsi|kad|jejak|copy` dikira sekali setiap sesi pelayar (had 500/kedai/hari). |
| **Kad Metrik Admin** | — | `admin-grow.html`: 7/30/90 hari — klik ikut sumber, buka jemputan, sokongan, cadangan, scout, jemputan, pendaftaran, pengaktifan, **pesanan selesai di kedai aktif**, jadual kedai (poskod, penggerak, tarikh aktif, pesanan pertama). Senarai calon menunjukkan penemu, pengajak dan poskod. |

## Keputusan reka bentuk (untung MYRIDERKU, tiada risiko)
- **Tiada ganjaran baharu.** Ganjaran Rider/Vendor yang membawa kedai kekal melalui Program Pembimbing sedia ada (`mentor_mk_vendor_10pct`). Cadangan "komisen scout 90 hari" dalam dokumen luar **tidak** dibina kerana ia mengubah formula komisen (dilarang).
- Mata Battle hanya daripada **pesanan selesai**, bukan klik atau tontonan — sukar dimanipulasi.
- Kadar komisen tidak dipaparkan di mana-mana.
- Tiada kiraan detik palsu, tiada janji, tiada heatmap lokasi individu.

## Ujian P1 (emulator sahaja — BUKAN bukti LIVE)
| Ujian | Keputusan |
|---|---|
| `grow.test.js` (P0 + Scout, Misi & Battle, Metrik) | 15/15 |
| `grow-ui.emulator.js` (P0 + klik src=wa sekali/sesi, borang Scout, Misi/Battle/Penggerak, kad episod, Metrik Admin) | 18/18 |

## Cara mengaktifkan P1 (selepas deploy)
1. Pastikan P0 sudah berjalan beberapa hari dan ada kedai diluluskan dengan poskod.
2. Kunci Ciri: aktifkan **Kad Kongsi Episod Kedai Dicari** (`kadViral`).
3. Bila ≥ 2 kedai diluluskan dalam poskod yang sama, aktifkan **Misi Kawasan & Battle Kawasan Mingguan** (`cabaranKawasan`).
4. Pantau Admin › Kedai Dicari › **Metrik pertumbuhan** — ukuran utama ialah *pesanan selesai di kedai aktif*, bukan klik.
