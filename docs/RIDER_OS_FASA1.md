# RIDER OS — FASA 1 (Command Centre, opt-in)

Tarikh: 13 Disember 2026 · Cawangan: `claude/myriderku-customer-app-30q7uj`

## 1. Apa yang dibina
| Bahagian | Butiran |
|---|---|
| Suis Admin | Ciri baharu `riderOS` dalam **Kunci Ciri** (lalai **OFF**). Selepas ON, hanya Rider dalam **Kumpulan Ujian** (senarai pilot di `admin-ciri.html`) yang nampak pilihan Rider OS. |
| Pilihan Rider | Butang **🤖 Cuba Rider OS** di kad Rider. Lalai = **Rider Classic**. Pilihan disimpan di `riderPrefs/{uid}/ui`. Kembali ke Classic dari tab PROFIL bila-bila masa. Tiada data dipadam/dipindah. |
| Tab | COMMAND · PESANAN · KOMUNITI · ARENA · PROFIL (gaya Royal Fusion). PESANAN = senarai Classic sedia ada. Pembimbing dicapai dari ARENA dan PROFIL. |
| COMMAND | Pintu besi (BUKA PINTU = ONLINE melalui butang Classic yang sama, GPS sebenar). Statistik hari ini dari pesanan sebenar + Mata Prestasi (`perfMe`). Radar memaparkan pesanan **sebenar** yang tersedia untuk Rider itu sahaja — tiada Rider pesaing atau lokasi rekaan. |
| Amaran | "SASARAN DIKESAN": butiran sebenar (ambil, hantar, upah Rider, jarak, bayaran). Kiraan tempoh keutamaan dari `riderOffers`. **Leret untuk terima** (≥90%) memanggil `acceptOrder` yang sama. Amaran ditutup sendiri bila pesanan diambil Rider lain. Tiada kadar komisen dipaparkan. |
| Audio | Siren WEE-OO (Web Audio, 90% volum app, maksimum 3 kitaran, berhenti serta-merta bila pesanan tiada) + suara arahan. Tetapan: Siren / Suara / Mekanikal ON-OFF, Volum, Ulangan, Uji Bunyi. Volum sistem telefon tidak diubah. |
| Dispatch | **Tidak diubah.** Rider OS hanya membaca `dispatch`/`riderOffers` yang sedia ada melalui `rider.html`. |

## 2. Pembaikan backend: `acceptOrder` transaksi sempit
Sebelum ini `acceptOrder` menggunakan transaksi pada akar pangkalan data (berat dan boleh gagal bila data besar).
Kini:
1. baca `orders/{id}`, `riders/{uid}`, `dispatch/{id}` (semakan & mesej sama seperti dahulu);
2. jika COD perlukan tempahan baki: transaksi pada `riders/{uid}` sahaja;
3. transaksi pada `orders/{id}` sahaja untuk menuntut pesanan;
4. jika tuntutan gagal, tempahan baki dilepaskan semula.

Formula komisen, wallet, settlement dan aliran bayaran **tidak diubah**.

## 3. Fail diubah
- Backend: `functions/index.js` (acceptOrder + eksport), `functions/riderui.js` (baharu: `riderOsStatus`, `riderSetUi`, `adminRiderOs`), `functions/features.js` (`riderOS`).
- Frontend: `rider.html` (jambatan baca-sahaja `window.RKB_RIDER` + cangkuk), `rider-os.js`, `rider-os.css` (baharu), `admin-ciri.html` (panel Kumpulan Ujian), `v81-callables.js` (v=103), `sw.js` (cache v96-14), semua halaman yang memuat `v81-callables.js` (nombor versi sahaja).
- Deploy: `.github/deploy/common.mjs` (3 callable baharu).
- Ujian: `functions/tests/riderui.test.js` (baharu), `functions/tests/ui-e2e.emulator.js` (ujian Rider OS).

## 4. Keputusan ujian (EMULATOR sahaja — bukan bukti LIVE)
| Suite | Keputusan |
|---|---|
| UI end-to-end (Chromium + emulator) | 40/40 PASS (termasuk Rider OS) |
| Regression backend | 64/64 PASS |
| Perjalanan V93 | 50/50 PASS |
| K1 | 16/16 |
| Rider OS backend | 6/6 |
| Kunci Ciri 11/11 · Gambar Produk 15/15 · Tempoh Simpan Gambar 6/6 · PRO V2 17/17 · Push 11/11 | PASS |
| Komuniti 15/15 · Fasa 1 9/9 · Fasa A 8/8 · Gambar Komuniti 10/10 | PASS |

## 5. Belum disahkan (jujur)
- **Amaran semasa skrin dikunci / app di latar belakang**: BELUM disahkan. Pelayar boleh menghentikan audio bila app tidak di hadapan. Notifikasi push sedia ada kekal digunakan.
- Suara Bahasa Melayu bergantung pada suara yang ada dalam telefon; jika tiada, suara Bahasa Indonesia/lalai digunakan.
- Mod senyap telefon tidak boleh dikesan oleh laman web; Rider boleh matikan Siren/Suara dalam PROFIL.
- Belum diuji pada telefon Android sebenar dan LIVE.
- Data ujian dalam emulator tidak mempunyai `riderPay`, jadi "UPAH ANDA" dalam tangkapan skrin ujian tertera RM 0.00. Pesanan sebenar sentiasa mempunyai `riderPay`.

## 6. Nota teknikal (tidak diubah dalam fasa ini)
- `releaseCodReservation` masih menggunakan transaksi akar.
- `listRiderOrders` masih membaca seluruh `dispatch`.

## 7. Cara aktifkan selepas deploy
1. Admin → **Kunci Ciri** → Rider OS → taip **AKTIF**.
2. Dalam panel **Rider OS — Kumpulan Ujian**, tandakan beberapa Rider sahaja.
3. Rider tersebut tekan **🤖 Cuba Rider OS**. Rider lain kekal Classic.
4. Untuk hentikan: Kunci Ciri → taip **HENTI**. Semua Rider kembali ke Classic serta-merta.
