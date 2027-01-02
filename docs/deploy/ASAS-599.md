# Asas v96-599 — BELUM LIVE (menunggu kelulusan Pengasas)

Semua diuji dalam emulator sahaja. Formula wang, kadar dan aliran bayaran tidak berubah.

| Bahagian | Fail | Cara masuk LIVE |
|---|---|---|
| Kunci per pesanan | `functions/lib/kunci.js`, `lib/tx.js` dan modul berkaitan | merge backend ke `main` |
| Rules rating & nama Rider | `database.rules.json` | terbit Rules di Firebase (simpan salinan Rules lama dahulu) |
| Nama Rider lulus tidak diminta semula | `rider.html` | `golive-hosting.sh` |
| Sandaran berkunci | `docs/deploy/sandaran.sh` | dijalankan oleh Pengasas di Cloud Shell; baca sahaja |

**Urutan selamat:** sandaran → backend → hosting → Rules. Backend dan Rules tidak bergantung antara satu sama lain, jadi mana-mana boleh diundur sendiri.

**Undur:** backend = pulihkan commit `main` sebelumnya; Rules = tampal semula salinan lama; hosting = jalankan `golive-hosting.sh` dengan commit lama.
Sebelum mengundur backend, buka Penjaga Tersekat sekali supaya tiada `orders/*/kunciOp` yang tertunda.

**Ujian:** `tests/kunci.test.js`, `tests/sandaran.test.js` dan semua ujian backend sedia ada.
