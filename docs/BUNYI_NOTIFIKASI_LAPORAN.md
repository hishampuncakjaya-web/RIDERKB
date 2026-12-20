# Bunyi Notifikasi — suara dibuang, pengguna pilih bunyi sendiri

Keputusan Pengasas: buang suara notifikasi; guna bunyi yang sesuai; pengguna boleh tukar bunyi ikut suka mereka
(melalui telefon, app Zedge dan sebagainya).

## 1. Apa yang dibuang
| Dahulu | Sekarang |
|---|---|
| Vendor: rakaman suara `vendor-order-aisyah.wav` | Bunyi pilihan Vendor |
| Rider Classic: rakaman suara `rider-alert-aisyah.wav` | Bunyi pilihan Rider |
| Rider OS: suara robot (speechSynthesis) + siren terbina | Bunyi pilihan Rider (suis "Bunyi Amaran" ON/OFF kekal) |

Fail `.wav` lama masih ada dalam repo tetapi tidak lagi dirujuk atau dimainkan oleh mana-mana app.

## 2. Pilihan bunyi (semasa app dibuka) — `mrk-sound.js`
| Pilihan | Penerangan |
|---|---|
| 🔔 Loceng MYRIDERKU (lalai) | Ding-dong jelas, dijana dalam telefon (Web Audio) — tiada fail, tiada kos |
| 📱 Bunyi notifikasi telefon | App papar notifikasi sistem; telefon mainkan nada yang dipilih dalam Tetapan telefon (termasuk nada Zedge). Jika notifikasi belum dibenarkan, app guna Loceng. |
| 🎵 Fail bunyi saya | Pengguna pilih fail bunyi dari telefon (cth. muat turun dari Zedge). Maks 5 MB, dimainkan maks 10 saat. |
| ✨ Ding ringkas | Satu bunyi pendek |
| 🚨 Siren | Kuat, sesuai di jalan raya |
| 📳 Getar sahaja | Tiada bunyi |

- Tetapan disimpan **dalam telefon pengguna sahaja** (localStorage; fail bunyi dalam IndexedDB). Tiada apa-apa dimuat naik ke
  Firebase atau pelayan — tiada kos, tiada Base64 dalam pangkalan data.
- Getaran tetap berlaku untuk semua pilihan.

## 3. Semasa app ditutup (notifikasi push)
Bunyi ditentukan oleh telefon. Lembaran tetapan memaparkan panduan:
1. Muat turun nada (cth. dari app Zedge) dan tetapkan sebagai bunyi notifikasi.
2. Tetapan telefon › Apl › MYRIDERKU (jika app belum dipasang: Chrome) › Notifikasi.
3. Kategori notifikasi › Bunyi › pilih nada.

iPhone: bunyi notifikasi app web mengikut bunyi lalai iPhone (had iOS).
Service worker kini menetapkan `silent: false` secara jelas bagi notifikasi push.

## 4. Di mana pengguna buka tetapan
| App | Tempat |
|---|---|
| Customer | Menu utama › **Bunyi Notifikasi** |
| Vendor | Menu utama › **Bunyi Notifikasi**; Lagi › Tetapan › **🔔 Bunyi notifikasi** |
| Rider Classic | Menu utama › **Bunyi Notifikasi**; butang **🔔 Bunyi notifikasi** |
| Rider OS | Bar bawah **🎵 Pilih bunyi**; Profil › Bunyi Amaran › **Pilih bunyi notifikasi** |
| Admin | Butang **🔔 Bunyi** di kepala konsol |

## 5. Bila bunyi dimainkan
- Vendor: pesanan baharu (diulang selagi belum dijawab dan kedai dibuka, seperti dahulu).
- Rider: tawaran pesanan baharu.
- Customer: pop up status pesanan (Rider terima, diambil, tiba, kedai siap, dll.) — sebelum ini getar sahaja.
- Admin: pesanan baharu, SOS Rider, pendaftaran baharu.

## 6. Ujian (emulator sahaja — bukan bukti LIVE)
- `functions/tests/sound-ui.emulator.js` (baharu, 9 kes): tiada rujukan suara/wav; pesanan baharu Vendor → Loceng (bukan suara);
  lembaran tetapan 6 pilihan + panduan Zedge; pilihan disimpan; fail bunyi dipilih, disimpan dalam telefon dan dimainkan, tiada
  dimuat naik ke Firebase; mod telefon → notifikasi sistem `silent:false`; Customer pop up berbunyi; menu Customer & Rider; Rider OS
  tiada "Suara Robot"; tiada ralat JS.
- Nota: Chromium headless sentiasa melaporkan kebenaran notifikasi "denied", jadi ujian mod telefon mensimulasikan "granted".
  Bunyi sebenar pada telefon fizikal mesti diuji oleh pengguna selepas deploy.
- `ui-e2e`: bilangan menu Rider/Customer dikemas kini 8 → 9.
