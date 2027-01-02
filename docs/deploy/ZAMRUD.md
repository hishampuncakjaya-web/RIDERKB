# Design System MYRIDERKU — Hijau Zamrud (arahan Pengasas, 2 Jan 2027)

Redesign rupa sahaja. Firebase, Rules, API, wallet, komisen, Billplz, Pembimbing, dispatch, GPS, notifikasi dan log masuk tidak diubah.

## Satu sumber
| Fail | Kerja |
|---|---|
| `mrk-zamrud.css` | Token warna (`--z-*`) dan rupa komponen: kepala, menu, butang, kad, harga, skrin kosong, fokus |
| `.github/deploy/tenang.mjs` | Semasa bina: merah jenama lama → zamrud, pic → champagne, suntik `mrk-zamrud.css` |
| `.github/deploy/build-hosting.mjs` | Senarai folder app yang sudah diaktifkan (kini `c` = Pelanggan) |

**Peranan warna:** zamrud = tindakan utama · hutan = kepala · emas = premium/harga · putih & gading = kandungan · merah = ralat/SOS sahaja · terakota = pin hantar.
Logo, kad dan poster kongsi (`mrk-kad.js`) kekal identiti rasmi.

## Audit (2 Jan 2027)
- 78 halaman HTML, 34 fail CSS; `customer.html` memuat 23 fail gaya, `admin.html` 28, `rider.html` 26, `vendor.html` 25 (lapisan lama bertindih).
- Dikongsi hampir semua halaman: `mrk-fon.css` (76), `myriderku-ui-2028.css` (54), `myriderku-brand-2027.css` (43).
- Tidak seragam: 21 halaman Admin (`mrk-console`), `admin-pro`, `rider-os`, `wrapped`, `resit`, `qr`, halaman SEO (gaya sendiri).

## Pelan modul
| # | Modul | Risiko | Kawalan |
|---|---|---|---|
| 1 | Pelanggan, Kedai, Bayaran, Jejak, Komuniti (folder `c`) | pin ambil/hantar keliru; kontras | pin terakota; ujian kontras |
| 2 | Rider (`r`) | butang job & SOS mesti kekal jelas | SOS merah dikecualikan; uji Terima → Ambil → Selesai |
| 3 | Vendor (`v`) | status pesanan bergantung pada warna | ikon + tulisan pada setiap status |
| 4 | Admin (`a`) | graf & amaran menggunakan merah | warna amaran dikekalkan |
| 5 | Laman utama & halaman SEO (akar) | fail akar dikongsi semua app | dibuat terakhir |

Undur: keluarkan folder daripada senarai dalam `build-hosting.mjs`, atau jalankan `golive-hosting.sh` dengan commit lama.
