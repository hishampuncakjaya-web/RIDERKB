# MYRIDERKU — Log Kerja (rujukan sesi seterusnya; jangan ulang kerja yang disahkan)

## Peraturan tetap
- Firebase RTDB = database utama. Jangan ubah wang/komisen (79/19/2)/wallet/ledger/pembayaran/dispatch/Rules tanpa kelulusan.
- Ciri baharu di belakang suis Admin (`functions/features.js`), lalai MATI. Kad landing wajib (`mrk-ciri.js` + EN) — ujian `functions/tests/ciri-landing.test.js`.
- Deploy frontend: pengasas jalankan `golive-vercel-cloudshell.sh` di Cloud Shell (backup versi + semakan Rules + ujian LIVE + simpanan 5 versi). Claude tiada akses deploy.
- Backend (repo private) — gabung ke `main` hanya dengan kelulusan eksplisit setiap kali. Langkau Anggaran Sampai.
- Naikkan `sw.js` CACHE setiap perubahan frontend.

## Audit UX (2026-12, Super App)
Sudah wujud (tidak dibina semula): Rider Classic (status Online + pendapatan Hari ini/7 hari/Bulan di atas), Vendor v26 (suis Buka kedai + statistik di atas),
Customer (Tempah Pantas, grid menu, MYRIDERKU AI terapung), Admin Pro (Perlu Tindakan + KPI), cabaran mingguan, ranking (perfMe/perfBoard),
Liga Duta, Affiliate, Komuniti, Peringatan, Kad Pencapaian, Pek Kongsi, Pesanan Berulang, Wrapped, diagnostik `health-check.js`.
Jurang utama: tiada "satu tindakan paling penting" yang jelas; gambar rosak memaparkan ikon pecah; rider "Online" palsu bila telefon membekukan app.

## Perubahan
| Commit | Perkara | Suis |
|---|---|---|
| bb9bdb9 | `mrk-online.js` Panduan Kekal Online Rider + diagnostik GPS jadi amaran berpenjelasan | panduanOnline |
| 6262066 | Kunci Ciri: butang Muat semula + auto 60s | — |
| (ini) | `mrk-fokus.js` Langkah Seterusnya (Customer: jejak/nilai; Rider: Online/tugas aktif/wallet; Vendor: pesanan baru/buka kedai/produk/gambar) + lazy-load & gambar rosak disembunyikan | homeFokus |

## Ujian
- Pelayar (stub): mrk-online (Samsung), mrk-fokus 10 senario 3 peranan — lulus, tiada ralat JS. Landing 6/6.
- BELUM: telefon sebenar, LIVE.

## Fail tidak digunakan (TIDAK dipadam — tunggu kelulusan)
- 7 fail `*.zip` audit lama (7.4 MB) — tidak dimuat naik ke Hosting (dikecualikan build-hosting.mjs); kekal dalam sejarah git jika dipadam.
- `cek.html` — tiada pautan, tetapi halaman semakan sistem (dibuka terus). Cadang kekal.
- 34 fail `README*` di akar — dokumentasi, tidak dimuat naik.

## Belum selesai
- WhatsApp: WA_PHONE_NUMBER_ID + WA_ACCESS_TOKEN di Vercel, Publish app Meta, hidupkan waBot, ujian sebenar.
- Deploy frontend terkini; hidupkan panduanOnline/homeFokus; uji di telefon.
- Butang MYRIDERKU AI terapung hilang — tunggu mesej sebab dari Alat → MYRIDERKU AI.
- Fasa seterusnya (cadangan): skeleton/empty state seragam, semakan iPhone PWA.
