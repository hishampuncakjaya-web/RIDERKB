# MYRIDERKU — Enjin Pertumbuhan Viral Komuniti (Spesifikasi)

**Status dokumen:** SPESIFIKASI SAHAJA. Tiada kod, Rules, Firebase LIVE, komisen, wallet, aliran pembayaran atau deployment diubah oleh dokumen ini.
**Disediakan:** 20 Disember 2026, berdasarkan audit kod dalam branch `claude/myriderku-customer-app-30q7uj`.
**Perlu:** kelulusan Pengasas pada senarai keputusan dalam bahagian 14 sebelum pembangunan bermula.

Tiga istilah dalam dokumen ini tidak sama maksudnya:
- **Dibina:** ada dalam kod.
- **Diuji:** ada bukti ujian emulator.
- **LIVE:** disahkan berjalan di production.

Semua modul baharu di bawah ialah **belum dibina**.

---

## 1. Matlamat

Jadikan setiap Pelanggan, Rider dan Vendor **sebab orang lain menyertai MYRIDERKU**, bukan sekadar orang yang berkongsi pautan. Ia dibuat melalui dua arah:

1. **Permintaan dahulu.** Kawasan tiada kedai, tetapi pelanggan mencari atau memesan dari kedai tertentu. Kedai itu masuk senarai **Kedai Dicari**, pelanggan **menyokong**, Rider **menjemput** peniaga, dan peniaga mendaftar.
2. **Kedai dahulu.** Kedai sudah ada tetapi pesanan belum ramai. Vendor berkongsi kedai dan menjemput vendor lain. Setiap penghantaran pula menjadi iklan melalui Kongsi Jejak.

## 2. Prinsip yang tidak boleh dilanggar

| Prinsip | Maksud dalam pelaksanaan |
|---|---|
| Tiada duit baharu | Tiada bayaran untuk mendaftar, berkongsi atau menekan pautan. Ganjaran hanya melalui **Program Pembimbing sedia ada**, iaitu dari pesanan sebenar selepas kelulusan Admin. |
| Formula tidak berubah | Komisen 79/19/2, wallet, ledger, settlement dan aliran pembayaran tidak disentuh. |
| Tiada data palsu | Setiap angka yang dipaparkan dikira pelayan daripada data sebenar. Kad dan angka hanya dipaparkan selepas mencapai ambang minimum (bahagian 9). |
| Privasi | Tiada nama penuh, telefon, alamat atau lokasi tepat pelanggan dipaparkan. Carian mentah tidak pernah dipaparkan kepada umum. |
| Kebenaran peniaga | Maklumat hubungan peniaga hanya disimpan bila peniaga sendiri mengisinya. |
| Kadar komisen tidak dipaparkan | Kad dan paparan Rider tidak menunjukkan peratus ganjaran atau komisen. |
| Kos sifar | Hanya RTDB dan fungsi sedia ada di Vercel. Tiada SMS berbayar: semua perkongsian dibuat pengguna sendiri melalui pautan `wa.me`, Facebook dan TikTok. |
| Suis MATI | Setiap modul baharu ada suis Kunci Ciri sendiri, MATI secara lalai. |

## 3. Audit: apa yang sudah ada dan akan diguna semula

| Sedia ada (dibina) | Fail | Diguna semula untuk |
|---|---|---|
| Ikuti Kedai + notifikasi pengikut | `functions/social.js` (`social/follows`, `social/followers`) | Pengikut kedai berdaftar. Ditiru untuk "Sokong" calon kedai, dalam struktur berasingan. |
| Penapis kandungan (kata kesat, telefon, pautan) | `social.js` `screen()` | Menapis nama calon kedai sebelum dipaparkan. |
| Program Pembimbing: kod, atribusi 7 hari, satu Pembimbing sekali sahaja dan tidak boleh ditukar, tanda penipuan, ganjaran *pending* sehingga Admin lulus | `functions/pembimbing.js`, `functions/settle.js` | Ganjaran Rider atau Vendor yang menjemput peniaga. **Tiada logik ganjaran baharu.** |
| Klik pautan setiap kod (`refClicks/{CODE}/{yyyymmdd}`) | `pembimbing.js` | Ditambah dimensi sumber (WhatsApp/FB/TikTok/Jejak). |
| Promosikan Kedai: pautan, kod, poster QR, statistik | `promo-kedai.js`, `qrcode.js` | Kad dan poster jemputan. |
| Kongsi Jejak: pautan awam bertoken, data ringkas sahaja | `functions/trackshare.js`, `jejak.html` | Blok "iklan" pada halaman jejak. |
| Prestasi, Peringkat & Ranking dari data sebenar | `functions/perf.js` | Kad bangga Rider dan Vendor. |
| Komuniti Kawasan (`social/areaMembers`, `settings/social/areas`) | `social.js` (suis `komunitiKawasan` MATI) | Struktur kawasan. Senarai lalai sekarang 10 daerah Kelantan dan "Lain-lain". |
| Senarai negeri Malaysia | `mrk-loc.js` `STATES` | Asas struktur negeri, daerah dan zon. |
| Kunci Ciri (suis) | `functions/features.js`, `admin-ciri.html` | Suis untuk setiap modul baharu. |
| Kedai pilihan Admin | `admin.html` (tab Kedai) | Calon kedai yang diluluskan Admin boleh ditanda sebagai kedai pilihan. |

**Belum ada (disahkan melalui carian kod):** rekod carian tanpa hasil, identiti calon kedai, sokongan calon kedai, jemputan peniaga bertoken, halaman jemputan peniaga, iklan dalam Kongsi Jejak, kad kawasan dan cabaran kawasan.

Ada dua lagi perkara:
- Carian kedai di `customer-shop.html?q=` ditapis di telefon sahaja, jadi **carian tanpa hasil tidak direkod** sekarang.
- Pesanan Tempah (Tapau/Beli Barang) menyimpan lokasi ambil sebagai teks bebas dan pin.

## 4. Gelung viral

```
Pelanggan cari / pesan dari kedai yang belum ada
        ↓
Kedai muncul dalam "Kedai Dicari" (selepas ambang dan tapisan)
        ↓
Pelanggan tekan "Sokong" dan kongsi kad ke WhatsApp → lebih ramai menyokong
        ↓
Rider (atau Vendor jiran) tekan "Saya kenal peniaga ini" → pautan jemputan + bukti sebenar
        ↓
Peniaga mendaftar guna kod jemputan → Admin sahkan → kedai AKTIF
        ↓
Semua penyokong dapat notifikasi "Kedai dah buka!" → pesanan pertama
        ↓
Setiap penghantaran → Kongsi Jejak → penerima nampak "Sokong kedai di kawasan anda"
        ↓
(ulang)
```

---

## 5. P0 — Modul teras

### 5.1 Kedai Dicari (suis `kedaiDicari`, MATI)

**Sumber permintaan (pelayan sahaja):**

1. **Pesanan Tempah selesai** untuk servis *Tapau Makanan* atau *Beli Barang / Pasar*, tanpa `vendorUid`:
   - Pelayan mengambil teks lokasi ambil, menormalkan nama (huruf kecil, buang tanda baca dan perkataan umum seperti "kedai" atau "restoran"), dan membundarkan pin kepada ~500 m.
   - Kiraan dibuat sekali bagi setiap pesanan (idempoten ikut `orderId`).
   - Teks yang mengandungi nombor telefon atau alamat rumah (contohnya "No 12", "Lorong") ditolak oleh penapis.
2. **Carian tanpa hasil** di Kedai: callable `growLogMiss({q, area})`.
   - Had 20 sehari bagi setiap pengguna. Teks ditapis dengan `screen()`.
   - Disimpan sebagai hash dan kiraan pengguna unik. **Teks mentah tidak pernah dipaparkan.**
   - Ia hanya menjadi calon bila ≥ 3 pengguna berbeza mencari perkara sama dalam kawasan yang sama dalam 30 hari.
3. **Sokongan terus** (5.2).

**Identiti calon kedai (supaya tidak berganda):**

```
grow/cand/{cid} = {
  name, nameKey, cat, area, geo:{lat,lng} (dibundarkan ~500 m),
  src:{orders, misses, supporters},       // kiraan unik sahaja
  status: 'semakan'|'dicari'|'dijemput'|'mendaftar'|'aktif'|'ditolak'|'dikeluarkan',
  vendorUid?, approvedBy?, createdAt, updatedAt
}
grow/candKey/{areaSlug}/{nameKey} = cid          // indeks unik ikut kawasan + nama
grow/misses/{areaSlug}/{hash}/{uidHash} = ymd    // pengguna unik bagi carian sama
grow/log/{id}                                   // jejak audit setiap perubahan status
```

**Peraturan:**
- Calon baharu bermula dengan status `semakan`. Ia **hanya dipaparkan selepas Admin lulus** dalam Admin, tab baharu "Kedai Dicari".
- Calon yang mempunyai nama dan pin yang hampir sama digabungkan. Admin boleh gabung atau pisah secara manual.
- Pemilik kedai boleh minta nama kedai dikeluarkan (status `dikeluarkan`, kekal tersembunyi).
- Bila vendor sebenar didaftar dan disahkan Admin, calon dipautkan (`vendorUid`) dan status menjadi `aktif`.

**Paparan:**
- Pelanggan: bahagian "Kedai dicari di kawasan anda", dengan nama, kategori dan bilangan penyokong.
- Rider: senarai yang sama dalam radius kerjanya, dengan butang "Saya kenal peniaga ini".
- Admin: semua calon, sumber permintaan, gabung, lulus atau tolak.

### 5.2 Sokong Kedai Kampung Saya (suis `sokongKedai`, MATI)

- Butang **"Saya nak kedai ini"** pada calon kedai. Pelanggan juga boleh **mencadangkan** kedai baharu (nama, kategori, pin), yang masuk status `semakan`.
- `grow/support/{cid}/{uid} = at`. Satu sokongan bagi setiap akaun, dan perlu log masuk. Akaun baharu (< 24 jam) atau yang digantung tidak dikira.
- **Kad kongsi** dijana di telefon guna corak kad kongsi sedia ada:
  > 🍛 Jom bawa **Nasi Kerabu Kak Wok** masuk MYRIDERKU! **37** orang dah sokong. Sokong juga 👉 pautan
  - Pautan: `/s/?c={cid}&src=wa|fb|tt|copy`.
  - Angka dipaparkan hanya bila ≥ 5 penyokong. Sebelum itu kad berbunyi "Jadi antara penyokong pertama".
- Bila kedai menjadi `aktif`, setiap penyokong menerima notifikasi melalui `social/notif` sedia ada, dan push jika suis Push hidup: "Kedai dah buka! Buat pesanan pertama."
- **Bukan pledge:** tiada janji membeli, tiada bayaran dan tiada wang dikunci.

### 5.3 Jemput Peniaga (suis `jemputPeniaga`, MATI)

**Siapa:** Rider aktif dan Vendor aktif (vendor bawa vendor). Pelanggan juga boleh berkongsi, tetapi hanya Rider dan Vendor yang mendapat token jemputan rasmi.

**Aliran:**
1. Rider tekan **"Saya kenal peniaga ini"** pada calon kedai, atau "Jemput peniaga baharu" dengan nama dan pin.
2. Rider tandakan **"Pemilik kedai bersetuju dihubungi"**. Ini wajib, kerana tiada telefon peniaga disimpan.
3. Pelayan mencipta `grow/inv/{tok} = {cid, by, role, code (kod Pembimbing pengajak), at, exp: 14 hari}`.
   - Had: 5 jemputan sehari bagi setiap pengajak, dan 1 jemputan aktif bagi setiap calon bagi setiap pengajak.
4. Rider berkongsi pautan `/jemput.html?i={tok}` melalui WhatsApp, atau menunjukkan **kod QR** di kaunter kedai.
5. **Halaman jemputan peniaga** memaparkan **bukti sebenar sahaja**, tanpa maklumat pelanggan:
   - "**23** pesanan dari kedai anda dihantar melalui MYRIDERKU dalam 90 hari"
   - "**41** orang di kawasan anda menunggu kedai anda"
   - Kelebihan menyertai, pendaftaran percuma, dan nama pendek pengajak ("Dijemput oleh Rider Ahmad H.").
6. Butang **Daftar** membuka `vendor.html?ref={CODE}&cand={cid}` guna pendaftaran Vendor **sedia ada**.
7. Selepas Admin sahkan vendor, calon menjadi `aktif` dan penyokong dimaklumkan.

**Ganjaran:** tiada logik baharu. Kod pengajak diproses oleh `pembimbing.js` sedia ada:
- atribusi dalam 7 hari;
- satu Pembimbing sahaja, tidak boleh ditukar;
- tanda penipuan;
- ganjaran *pending* sehingga Admin lulus, dan hanya dari pesanan sebenar vendor itu.

Jemputan **tidak** memberi hak Pembimbing secara automatik sebelum proses ini selesai. Jika vendor sudah mempunyai Pembimbing, jemputan baharu tidak mengubahnya, jadi tiada ganjaran bertindih.

### 5.4 Iklan dalam Kongsi Jejak (suis `iklanJejak`, MATI)

- Pada `jejak.html`, di bawah peta, tambah satu blok statik:
  - "Kedai mana di kawasan anda yang anda nak dalam MYRIDERKU?", yang membuka Sokong Kedai (5.2).
  - "Pesan dari MYRIDERKU", yang membuka laman utama dengan `src=jejak`.
- **Tiada data tambahan pesanan** didedahkan. `trackPublic` tidak berubah, dan blok ini hanya HTML statik dengan pautan.

---

## 6. P1

| Modul | Ringkasan | Guna semula |
|---|---|---|
| **Pautan kongsi pintar** (`kadViral`) | Semua pautan kongsi membawa `src=` (wa, fb, tt, qr, jejak, copy). Pelayan merekod `refClicks/{CODE}/{ymd}/{src}` dan sumber pada pendaftaran, untuk mengukur saluran yang benar-benar membawa pendaftaran dan pesanan. | `pembimbing.js` refClicks |
| **Vendor bawa vendor** | Di Vendor: "Jemput kedai jiran", guna 5.3 dengan peranan vendor. | Pembimbing sedia ada |
| **Kad bangga** | Kad merah emas dijana di telefon dari data Prestasi: "Rider No.1 Pasir Mas minggu ini · 48 penghantaran", "Pesanan ke-100 Kedai Pak Ali", "Rating 4.9 · 120 pesanan bulan ini". Tanpa kadar komisen. | `perf.js`, kad kongsi |
| **Kad kawasan** | "Kota Bharu: 128 kedai aktif · 46 rider · 2,450 pesanan". Dipaparkan **hanya** bila kawasan mencapai ambang (bahagian 9). Sebelum itu: "Pasir Mas 64% ke arah dibuka". | Agregat harian pelayan |

## 7. P2

| Modul | Ringkasan |
|---|---|
| **Cabaran kawasan** (`cabaranKawasan`) | Papan markah antara daerah dan taman ikut aktiviti **sah**: kedai aktif, pesanan selesai dan penyokong unik, bukan klik. Ganjaran: lencana dan pengiktirafan sahaja (guna `social/badges`). |
| **Kad loghat** | Templat kad dalam loghat setiap negeri, contohnya "Hari ni nok tapau gapo?", guna mod loghat sedia ada. |
| **Papan pemuka pertumbuhan** (Admin) | Corong: calon → dijemput → mendaftar → aktif → pesanan pertama; masa purata; saluran terbaik; kadar penipuan. |
| **Kawasan seluruh Malaysia** | `settings/social/areas` disusun **negeri → daerah → zon** (negeri dari `mrk-loc.js` STATES). Data `areaMembers` lama dipetakan, dan Kelantan kekal. |

## 8. Keselamatan, privasi dan anti-penipuan

| Risiko | Kawalan |
|---|---|
| Vendor didaftar berulang | Indeks `candKey` ikut kawasan + nama. Gabungan ikut jarak pin. Admin sahkan vendor sebelum `aktif`. |
| Scout atau jemputan palsu | Ganjaran hanya dari pesanan sebenar selepas Admin lulus (Pembimbing). Had 5 jemputan sehari. Token luput 14 hari. Tanda penipuan sedia ada (kod sendiri, >20 pendaftaran sejam). |
| Sokongan palsu | Wajib log masuk. Satu sokongan bagi setiap akaun. Akaun < 24 jam atau digantung tidak dikira. Angka dikira pelayan. |
| Data peniaga tanpa kebenaran | Tiada telefon atau e-mel peniaga disimpan dari jemputan. Peniaga mengisi sendiri semasa mendaftar. Rider wajib tanda persetujuan. |
| Carian mengandungi data peribadi | Hash sahaja. `screen()` menolak nombor dan pautan. Teks mentah tidak dipaparkan, dan hanya nama calon yang **diluluskan Admin** dipaparkan. |
| Lokasi pelanggan terdedah | Pin dibundarkan ~500 m. Tiada alamat bertulis atau ID pengguna dalam paparan awam. |
| Spam WhatsApp | Tiada hantar automatik. Pengguna sendiri menekan kongsi. Had kad dan jemputan sehari. |
| Manipulasi papan markah | Hanya aktiviti sah dikira. Admin boleh membatalkan kiraan, dan setiap perubahan direkod dalam `grow/log`. |

**Rules:** semua `grow/*` **pelayan sahaja** (klien tiada baca atau tulis terus), sama seperti `social/*` dan `trackShare/*`. Akses melalui callable `grow` dan `adminGrow`.

## 9. Ambang paparan (tiada angka kecil yang menjatuhkan keyakinan)

| Paparan | Ambang cadangan |
|---|---|
| Calon dari carian tanpa hasil | ≥ 3 pengguna unik / 30 hari / kawasan |
| Angka penyokong pada kad | ≥ 5 penyokong |
| Angka "pesanan dari kedai anda" di halaman jemputan | ≥ 3 pesanan / 90 hari |
| Kad kawasan dengan angka penuh | ≥ 10 kedai aktif **dan** ≥ 5 rider aktif |
| Zon "dibuka" (dipromosi umum) | ≥ 10 kedai aktif, ≥ 5 rider, ≥ 50 pesanan selesai / 30 hari |

Semua ambang boleh diubah Admin dalam `settings/grow`.

## 10. Suis Kunci Ciri baharu (semua MATI secara lalai)

`kedaiDicari`, `sokongKedai`, `jemputPeniaga`, `iklanJejak`, `kadViral`, `cabaranKawasan`.

Setiap suis menerangkan keperluannya dalam `admin-ciri.html`, sama seperti suis sedia ada.

## 11. Kos

- RTDB: penulisan kecil, iaitu kiraan, token dan sokongan. Anggaran jauh di bawah had percuma pada skala awal.
- Fungsi: callable baharu dalam backend Vercel sedia ada. Tiada perkhidmatan berbayar baharu.
- Kad dijana di telefon (canvas), jadi tiada storan gambar.
- **Tiada SMS, tiada iklan berbayar, tiada ganjaran tunai baharu.**

## 12. Metrik kejayaan

- Masa dari calon diluluskan → kedai aktif.
- Kadar calon → dijemput → aktif → pesanan pertama dalam 7 hari.
- Pesanan sebenar dari kedai yang datang melalui jemputan, berbanding semua kedai.
- Saluran (`src`) yang membawa pendaftaran dan pesanan.
- Penyokong yang membuat pesanan pertama selepas kedai aktif.
- Kadar tanda penipuan dan sokongan yang dibatalkan.

## 13. Ujian (emulator) yang wajib sebelum dilaporkan siap

1. Pesanan Tempah selesai tanpa vendor → calon `semakan`. Dua pesanan dari tempat sama → satu calon dengan kiraan 2. Teks dengan nombor telefon ditolak.
2. Carian tanpa hasil < 3 pengguna → tiada calon. Tepat 3 pengguna → calon `semakan`. Pengguna sama berulang → dikira sekali.
3. Calon `semakan` tidak kelihatan kepada pelanggan atau rider. Selepas Admin lulus → kelihatan.
4. Sokong: dua kali oleh akaun sama → kiraan 1. Akaun < 24 jam → tidak dikira. Kad tanpa angka bila < 5.
5. Jemputan: tanpa persetujuan → ditolak. Jemputan ke-6 hari itu → ditolak. Token luput → halaman memberitahu.
6. Halaman jemputan tidak mengandungi telefon, alamat atau ID pelanggan.
7. Vendor mendaftar guna kod pengajak → atribusi Pembimbing sedia ada. Ganjaran `pending`, dan tiada kredit sebelum Admin lulus. Vendor yang sudah ada Pembimbing → tidak berubah.
8. Vendor disahkan → calon `aktif` → semua penyokong menerima notifikasi.
9. `jejak.html` dengan `iklanJejak` hidup → blok kelihatan, data `trackPublic` tidak berubah.
10. Semua suis MATI → tiada perubahan pada paparan atau aliran sedia ada. Suite ui-e2e, cash-ui, adminpro-ui, customer-auth-ui dan promo-ui kekal lulus.
11. Rules: klien tidak boleh membaca atau menulis `grow/*` secara terus.

## 14. Keputusan Pengasas yang diperlukan sebelum pembangunan

1. Lulus **P0** (5.1–5.4) sebagai fasa pertama?
2. Ambang dalam bahagian 9: terima nilai cadangan atau ubah?
3. Nama calon kedai dipaparkan **hanya selepas Admin lulus** (cadangan), atau automatik selepas ambang?
4. Had jemputan Rider: 5 sehari (cadangan)?
5. Pelanggan boleh mencadangkan kedai baharu terus (masuk `semakan`), atau hanya melalui pesanan dan carian?
6. Struktur kawasan seluruh Malaysia (negeri → daerah → zon): mula dengan negeri mana selepas Kelantan?

Selepas kelulusan, pembangunan mengikut susunan: P0 (di belakang suis MATI) → ujian emulator → laporan → Pengasas deploy sendiri → Pengasas hidupkan suis dalam Kunci Ciri.
