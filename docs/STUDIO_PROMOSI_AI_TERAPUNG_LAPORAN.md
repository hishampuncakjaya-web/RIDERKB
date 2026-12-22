# Studio Promosi + MYRIDERKU AI Terapung (Dis 2026)

Status: **dibina dan diuji dalam emulator/pelayar tempatan sahaja.** Ia hanya LIVE selepas backend digabung (dengan kelulusan Pengasas) dan deploy dibuat di Cloud Shell.

## MYRIDERKU AI terapung
- Butang bulat maskot "AI" sentiasa terapung di app Pelanggan, Rider, Vendor dan Affiliate. Boleh diseret ke atas atau bawah, dan kedudukannya diingati.
- Butang hanya muncul jika AI **AKTIF** untuk peranan itu (`aiStatus`, disemak sekali bagi setiap sesi). Jika AI dimatikan Admin, butang tidak muncul (tiada butang hiasan).
- Tekan untuk membuka MYRIDERKU AI. Cip pertama ialah "✨ Studio Promosi".

## Studio Promosi
- Pengguna pilih subjek, platform (TikTok, Facebook, Instagram, WhatsApp) dan bahasa (BM, BM santai, English, Mandarin, Tamil).
- **Kapsyen AI**: `aiAsk` dengan `mode:'promo'` dan arahan penulis iklan:
  - Pautan mesti disertakan tepat seperti asal.
  - Dilarang mereka harga, diskaun atau hadiah.
  - Dilarang menyebut kadar komisen.
  - Dilarang kandungan yang melanggar polisi platform.
- **Tiada konteks peribadi atau sejarah chat** dihantar kepada penyedia AI. Mod ini guna kuota harian yang sama, dan log ditanda `mode: promo`.
- Jika AI tidak aktif atau gagal, templat asas disediakan supaya Studio tetap berguna.
- **Poster ber-QR** (1080×1350) dilukis dalam telefon, jadi tiada kos. QR membawa ke pautan pengguna. Poster boleh dikongsi atau dimuat turun.
- **Pautan yang digunakan:**
  - Pelanggan dan Rider: pautan jemputan Affiliate masing-masing.
  - Vendor: pautan kedai dengan kod rujukan sendiri (`&ref=`).
  - Affiliate: butang "✨ AI" pada setiap produk, menggunakan pautan komisen produk itu.
- Perkongsian dibuat secara manual melalui akaun pengguna sendiri. Tiada penerbitan automatik.

## Video Promosi (9:16)
- Butang "🎬 Jana Video Promosi" menghasilkan video **720×1280, kira-kira 12–16 saat**, terus dalam telefon (canvas + MediaRecorder). Tiada pelayan dan tiada kos.
- Kandungan video:
  1. Babak pembuka dengan logo dan tajuk beranimasi.
  2. 1–4 ayat daripada kapsyen, dipaparkan satu demi satu.
  3. Babak penutup dengan **QR dan pautan pengguna sendiri**.
- Format video MP4 (H.264) jika pelayar menyokong. Jika tidak, WebM. Video boleh dikongsi terus atau dimuat turun.
- Versi ini **tanpa suara**. Suara AI (Gemini TTS) belum dibina.

## Kos
Kapsyen menggunakan model teks Gemini peringkat percuma yang sedia ada. Poster dijana dalam telefon. Tiada API baharu dan tiada penjanaan gambar AI (yang memerlukan bayaran).

## Ujian (emulator / pelayar tempatan, bukan bukti LIVE)

| Suite | Keputusan |
|---|---|
| pro-v2 | 19/19, termasuk ujian STUDIO PROMOSI baharu |
| studio-ui.static | 13/13 (termasuk video 720×1280, H.264, disemak dengan ffprobe) |
| ui-e2e | 44/44 (grid kini 10 menu) |
| sound-ui | 14/14 |
| grow-ui | 19/19 |
| adminpro-ui | 25/25 |
| alert-ui | 8/8 |
| promo-ui | 13/13 |
| smoke | LULUS |
