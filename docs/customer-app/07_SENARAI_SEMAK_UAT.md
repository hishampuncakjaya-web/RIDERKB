# Senarai Semak UAT — MYRIDERKU Customer App

Untuk dijalankan oleh **manusia pada peranti sebenar** di persekitaran **STAGING** (bukan LIVE), selepas D1, D2, D12 dan D15 diluluskan dan staging disediakan.
Ujian automatik (emulator/mock) **tidak** menggantikan senarai ini. Tandakan ✅ / ❌ dan catat peranti, versi pelayar dan masa.

**Peranti minimum:** Android Chrome (versi rendah & tinggi), iPhone Safari, Android WebView/PWA dipasang, desktop Chrome.
**Akaun ujian:** Customer A, Customer B, Rider diluluskan (wallet cukup & tidak cukup), Rider belum diluluskan, Vendor, Admin. **Jangan guna akaun/data pelanggan sebenar.**

## 1. Akses & akaun
| # | Langkah | Jangkaan | ✅/❌ |
|---|---|---|---|
| 1.1 | Buka app kali pertama | Splash → Login dalam BM | |
| 1.2 | Daftar akaun baharu | Akaun dicipta; e-mel pengesahan dihantar | |
| 1.3 | Log masuk salah kata laluan | Mesej ralat jelas, tiada butiran teknikal | |
| 1.4 | Lupa kata laluan | E-mel set semula diterima | |
| 1.5 | Pengesahan telefon (ikut D1) | OTP WhatsApp diterima & disahkan | |
| 1.6 | Log keluar & log masuk sebagai Customer B | Tiada pesanan/alamat Customer A kelihatan | |
| 1.7 | Akaun disekat Admin | Tidak boleh membuat tempahan; mesej jelas | |

## 2. Aliran tempahan (18 langkah)
| # | Langkah | Jangkaan | ✅/❌ |
|---|---|---|---|
| 2.1 | Pilih servis & kenderaan | Pilihan disimpan | |
| 2.2 | Lokasi AMBIL melalui GPS | Koordinat sebenar peranti; alamat dipaparkan | |
| 2.3 | Lokasi HANTAR melalui carian/peta | Pin boleh dialihkan | |
| 2.4 | GPS dinafikan | Mesej meminta kebenaran; boleh pilih pada peta | |
| 2.5 | Jarak & laluan dikira | KM munasabah berbanding Google Maps (±15%) | |
| 2.6 | Semakan cuaca | Caj hujan hanya jika hujan disahkan; gagal semak → tiada caj + amaran | |
| 2.7 | Semak pesanan | Harga = harga daripada pelayan selepas hantar | |
| 2.8 | Hantar tempahan | Status `baru`; bunyi + notifikasi | |
| 2.9 | Hantar dua kali dengan cepat | Hanya satu pesanan; had 30 saat | |
| 2.10 | Radar mencari Rider | Animasi radar; tiada Rider palsu | |
| 2.11 | Rider terima | Nama/plat Rider; status `diterima`; bunyi | |
| 2.12 | Lokasi Rider bergerak | Marker bergerak mengikut GPS Rider sebenar | |
| 2.13 | Rider tiba di lokasi ambil | Notifikasi "Rider tiba" | |
| 2.14 | Barang diambil | Status `diambil` | |
| 2.15 | Rider tiba di lokasi hantar | Notifikasi | |
| 2.16 | Selesai | Status `selesai`; marker Rider hilang | |
| 2.17 | Sahkan terima / lapor tidak terima | Hanya sekali; laporan sampai ke Admin | |
| 2.18 | Penilaian 1–5 bintang | Sekali sahaja; tidak boleh nilai pesanan orang lain | |

## 3. Pembatalan & kes tepi
| # | Langkah | Jangkaan | ✅/❌ |
|---|---|---|---|
| 3.1 | Batal sebelum Rider terima | Status `batal`; Rider tidak nampak lagi | |
| 3.2 | Cuba batal selepas Rider terima | Ditolak dengan mesej jelas | |
| 3.3 | Internet terputus semasa jejak | Banner luar talian; pulih automatik | |
| 3.4 | Tutup & buka semula app semasa pesanan aktif | Kembali ke skrin jejak | |
| 3.5 | Log masuk di peranti kedua | Sejarah pesanan kelihatan | |
| 3.6 | Telefon dalam mod senyap / bunyi dimatikan dalam app | Tiada bunyi; notifikasi visual kekal | |

## 4. Pembayaran
| # | Langkah | Jangkaan | ✅/❌ |
|---|---|---|---|
| 4.1 | COD | Tersedia; jumlah tunai jelas | |
| 4.2 | FPX / QRPayBiz / E-Wallet | **Dipaparkan sebagai "akan datang", tidak boleh dipilih** sehingga D9 | |
| 4.3 | (Selepas D9, sandbox penyedia) bayaran berjaya | Status `paid` hanya selepas webhook | |
| 4.4 | (Selepas D9) bayaran gagal/dibatalkan | Pesanan tidak dihantar ke Rider | |

## 5. Marketplace, Pembimbing, Profil
| # | Langkah | Jangkaan | ✅/❌ |
|---|---|---|---|
| 5.1 | Senarai kedai, kategori, carian | Kedai tutup ditanda; data sebenar | |
| 5.2 | Pesan dari kedai | Mengikut aliran `customer-shop.html` | |
| 5.3 | Program Pembimbing | Notis "menunggu kelulusan polisi"; tiada angka ganjaran rekaan | |
| 5.4 | Tambah/padam alamat | Tersimpan pada akaun sendiri sahaja | |
| 5.5 | Tukar bahasa EN / 中文 / தமிழ் | Semua teks bertukar; **semakan penutur asli (D14)** | |

## 6. Peranan lain (regresi LIVE)
| # | Langkah | Jangkaan | ✅/❌ |
|---|---|---|---|
| 6.1 | Rider: senarai, terima, tiba, ambil, selesai | Semua berjaya (semak S2 dalam laporan 05) | |
| 6.2 | Rider wallet tidak cukup untuk COD | Ditolak | |
| 6.3 | Vendor: terima/siap/selesai pesanan | Status selari Customer & Vendor | |
| 6.4 | Admin: laras wallet Rider | Berjaya & dilog (semak S2) | |
| 6.5 | Admin: sekat/nyahsekat Customer | Berkesan serta-merta | |

## 7. Keselamatan (oleh penguji)
| # | Langkah | Jangkaan | ✅/❌ |
|---|---|---|---|
| 7.1 | `bash rules-candidates/semak-rules-produksi.sh` | Hanya `/vshops` & `/publicConfig` terbuka | |
| 7.2 | Customer B buka URL jejak pesanan Customer A | Tiada data dipaparkan | |
| 7.3 | DevTools: tiada kunci rahsia dalam sumber (selain apiKey Firebase awam) | Disahkan | |

## 8. Fasa 3B — staging & peranti sebenar
| # | Langkah | Jangkaan | ✅/❌ |
|---|---|---|---|
| 8.1 | Staging: buka DevTools Console, log masuk, buat pesanan, buka peta jejak | Tiada mesej `Refused to …` (pelanggaran CSP) | |
| 8.2 | Android ≤3 GB RAM, Chrome, `chrome://inspect` → Lighthouse Mobile (3 kali, median) | Performance ≥70; LCP ≤4 s | |
| 8.3 | Isyarat 3G sebenar: lawatan pertama & ulangan | Borang login ≤12 s / ≤3.5 s | |
| 8.4 | Putuskan data semasa Hantar pesanan, sambung semula, tekan Hantar lagi | Satu pesanan sahaja dalam Pesanan Saya | |
| 8.5 | TalkBack: radar & jejak pesanan | Status diumumkan sekali; peta & bintang dibaca dengan label | |
| 8.6 | Terbit versi baharu di staging semasa app dibuka | Banner "Versi baharu"; tiada muat semula paksa | |
| 8.7 | Penutur asli 中文 & தமிழ் semak semua skrin (D14) | Terjemahan diluluskan | |

**Syarat lulus UAT:** semua baris ✅, atau ❌ yang diterima secara bertulis oleh Pengasas. Kemudian barulah D15 (kelulusan deploy bertulis).
