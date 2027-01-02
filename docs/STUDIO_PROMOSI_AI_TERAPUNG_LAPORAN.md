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

## Video Promosi v2 — sentiasa berubah (Dis 2026)
- **Struktur:** HOOK → MASALAH → PENYELESAIAN → CTA (QR dan pautan pengguna). Video kira-kira 14 saat, 720×1280.
- **Skrip:**
  - `🎬 Video baharu` meminta MYRIDERKU AI (`aiAsk` `mode:'video'`) menulis skrip baharu dengan situasi harian Malaysia yang berbeza setiap kali.
  - Tiada konteks peribadi dihantar kepada AI. AI dilarang mereka harga, angka pendapatan atau janji, dan dilarang menyebut komisen.
  - Jika AI tidak aktif, skrip diambil dari perpustakaan situasi sebenar (Pelanggan, Rider, Kedai, Produk).
  - Skrip boleh diubah oleh pengguna.
- **Gaya:**
  - 6 tema warna, 5 latar bergerak dan 4 animasi teks dipilih secara rawak. Emoji babak juga rawak.
  - `🎲 Gaya lain` menjana semula dengan skrip yang sama **tanpa menggunakan kuota AI**.
  - Gambar produk (Affiliate) dimasukkan dalam babak Penyelesaian.
- **Muzik asli dijana kod (Web Audio):**
  - 4 mood: Ceria, Santai, Bertenaga dan Tradisional. Tempo, kunci, progresi dan melodi berubah setiap video.
  - Ia bukan lagu orang, jadi tiada isu hak cipta.
  - Ada pilihan Tiada muzik, supaya pengguna boleh tambah lagu trending dalam TikTok atau Reels.
- **Format fail:**
  - MP4 jika pelayar menyokong rakaman H.264 dan AAC.
  - Jika tidak, WebM (VP9 dan Opus), yang diterima oleh TikTok, Facebook dan YouTube.
- **Ujian (pelayar tempatan):**
  - studio-ui.static 17/17.
  - Video bermuzik disemak dengan ffprobe: ada aliran video dan aliran audio, dan audio tidak senyap (puncak -5.4 dB).
