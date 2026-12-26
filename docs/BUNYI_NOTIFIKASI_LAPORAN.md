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

## 2b. Bunyi berbeza ikut jenis notifikasi
Dalam lembaran tetapan pengguna pilih **"Satu bunyi untuk semua"** (lalai) atau **"Bunyi ikut jenis"**. Dalam mod ikut jenis,
setiap jenis boleh guna mana-mana 6 pilihan di atas, termasuk **fail bunyi berbeza** bagi setiap jenis (cth. nada Zedge A untuk
pesanan baharu, nada Zedge B untuk pembatalan). Butang ▶ di sebelah setiap jenis menguji bunyinya.
Bila mod ikut jenis mula dibuka, setiap jenis bermula dengan pilihan "semua" yang sedang digunakan.

Hanya jenis yang benar-benar dicetuskan oleh app tersebut disenaraikan (tiada pilihan hiasan):

| App | Jenis | Dicetuskan bila |
|---|---|---|
| Rider | 🆕 Tawaran pesanan baharu | Tawaran pesanan (Classic & Rider OS) |
| Rider | ❌ Pesanan dibatalkan | Pesanan yang sedang dibawa Rider dibatalkan (pop up baharu) |
| Rider | ✅ Pesanan selesai | Skrin "Selesai" selepas tamat penghantaran |
| Rider | 💬 Mesej & hebahan Admin | Balasan baharu Chat Admin; hebahan Admin baharu |
| Vendor | 🛎️ Pesanan baharu | Pesanan baharu (diulang selagi belum dijawab & kedai dibuka) |
| Vendor | 🛵 Rider datang & ambil barang | Rider ditugaskan ke pesanan penghantaran; Rider tanda ambil barang |
| Vendor | ❌ Pesanan dibatalkan | Pesanan dibatalkan oleh pelanggan / Admin |
| Vendor | 💬 Mesej & hebahan Admin | Balasan baharu Chat Admin; hebahan Admin baharu |
| Pelanggan | 👍 Pesanan diterima | Rider terima / kedai terima pesanan |
| Pelanggan | 📦 Barang diambil Rider | Status "diambil" |
| Pelanggan | 📍 Rider tiba | Rider sampai di lokasi ambil |
| Pelanggan | 🍽️ Pesanan kedai siap | Kedai tanda "siap" |
| Pelanggan | ✅ Pesanan selesai | Penghantaran / pesanan kedai selesai |
| Pelanggan | ❌ Pesanan dibatalkan / ditolak | Dibatalkan, atau kedai tolak pesanan |
| Pelanggan | 💬 Mesej & hebahan Admin | Balasan baharu Chat Admin; hebahan Admin baharu (laman Kedai) |
| Admin | 🆕 Pesanan baharu | Pesanan baharu masuk konsol |
| Admin | ⏰ Pesanan belum ada Rider | Pesanan menunggu lebih had minit |
| Admin | 🆘 SOS & laporan Rider | Laporan / SOS baharu |
| Admin | 📝 Pendaftaran baharu | Rider / Vendor baharu menunggu kelulusan |

Had ulangan 1.2 saat dikira bagi setiap jenis, supaya bunyi jenis lain (cth. pembatalan) tidak ditelan oleh bunyi pesanan baharu
yang sedang berulang.

## 3. Semasa app ditutup (notifikasi push)
Bunyi ditentukan oleh telefon — **satu bunyi untuk semua notifikasi app** (had Android/Chrome bagi app web; bunyi ikut jenis
hanya berlaku semasa app dibuka). Lembaran tetapan memaparkan panduan:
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
Lihat jadual jenis dalam bahagian 2b. Peristiwa baharu yang dibina untuk ini: Rider — pop up + bunyi bila pesanan yang sedang dibawa dibatalkan; Vendor — bunyi bila Rider ditugaskan/ambil barang dan bila pesanan dibatalkan; Pelanggan — bunyi bila pesanan selesai di halaman jejak; Chat Admin & Hebahan — bunyi bila ada balasan / hebahan baharu.

## 6. Ujian (emulator sahaja — bukan bukti LIVE)
- `functions/tests/sound-ui.emulator.js` (14 kes). Tambahan bagi bunyi ikut jenis: senarai jenis Vendor (4), Pelanggan (7),
  Rider (4), Admin (4); pilihan berbeza bagi setiap jenis termasuk fail berbeza; peristiwa sebenar memainkan bunyi jenisnya
  (Vendor: Rider ditugaskan/ambil barang, dibatalkan → fail sendiri; Pelanggan: diterima, tiba, diambil, selesai; Rider: pesanan
  dibatalkan → pop up + bunyi; Admin: pesanan baharu, belum ada Rider, pendaftaran, SOS).
- `support-ui` & `hebahan-ui`: kini turut menyemak bunyi "Mesej & hebahan Admin" dimainkan.
- Kes asal: tiada rujukan suara/wav; pesanan baharu Vendor → Loceng (bukan suara);
  lembaran tetapan 6 pilihan + panduan Zedge; pilihan disimpan; fail bunyi dipilih, disimpan dalam telefon dan dimainkan, tiada
  dimuat naik ke Firebase; mod telefon → notifikasi sistem `silent:false`; Customer pop up berbunyi; menu Customer & Rider; Rider OS
  tiada "Suara Robot"; tiada ralat JS.
- Nota: Chromium headless sentiasa melaporkan kebenaran notifikasi "denied", jadi ujian mod telefon mensimulasikan "granted".
  Bunyi sebenar pada telefon fizikal mesti diuji oleh pengguna selepas deploy.
- `ui-e2e`: bilangan menu Rider/Customer dikemas kini 8 → 9.
