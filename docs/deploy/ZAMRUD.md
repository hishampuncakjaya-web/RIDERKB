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

## Modul 2 — app Rider (v96-603)
- Folder aktif: `ZAMRUD = ['c','r']` dalam `build-hosting.mjs`. Undur: buang `'r'` dan deploy semula.
- SOS kekal merah. Ambil = hijau, Hantar = terakota (peta, senarai, petunjuk, Rider OS).
- Wallet = kad hutan bertepi emas; Rider OS = emas atas hutan. Log keluar dipindah ke penjuru atas supaya kerja utama naik.
- Diuji dengan Firebase tiruan dan data contoh; bukan bukti STAGING atau LIVE.

## Modul 3 — app Vendor (v96-604)
- Folder aktif: `ZAMRUD = ['c','r','v']`. Undur: buang `'v'` dan deploy semula.
- Bar bawah hutan, jualan hari ini beremas, graf zamrud, mod gelap hijau, butang menu sebaris pada telefon kecil.
- Laporan Kedai: ralat teknikal diganti ayat mesra + "Cuba lagi" (`mrk-kedaipro.js`).
- Diuji dengan Firebase tiruan dan data contoh; bukan bukti STAGING atau LIVE.

## Modul 4 — Komuniti & Affiliate (Pembimbing) (v96-605)
- Halaman dikongsi dalam c/, r/, v/. Nombor loceng emas, butang kedua (`.btn.o`) putih, undian pudina, Liga hutan + emas.
- Affiliate: penerangan panjang masuk laci; ayat tanpa janji pendapatan; butang susun produk menunjukkan pilihan sebenar; tiada lebihan pada 360px.
- Tiada perubahan pada formula ganjaran, komisen atau kelulusan. Diuji dengan data contoh sahaja.

## Modul 5 — Admin (v96-606)
- Semua halaman `a/` (Admin, Admin Pro, konsol). Graf: Penghantaran hijau hutan, Kedai emas.
- Kelas `bhy` = tindakan bahaya (Tolak, Padam, Gantung, Sekat): sentiasa putih dengan tulisan merah, supaya tidak keliru dengan Lulus. Wajib untuk butang bahaya baharu.
- `--red` dalam halaman Admin kekal merah (ralat). Tiada perubahan logik, kebenaran atau wang.

## Modul 6 — Laman utama & halaman carian (v96-607)
- Akar laman ('.') ditukar selepas c/ r/ v/ a/ disalin. Logo putih rasmi atas kepala hijau; latar hero ikut waktu (pagi/petang champagne, tengah hari pudina, malam hutan).
- Teks, pautan, JSON-LD, sitemap dan canonical tidak berubah (disemak dalam ujian).
