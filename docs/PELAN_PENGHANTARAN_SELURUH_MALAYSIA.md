# MYRIDERKU — Pelan Penghantaran Kurier Seluruh Malaysia (Fasa G1)

Status: **DOKUMEN PERANCANGAN SAHAJA.** Tiada kod ditulis, tiada deploy, tiada perubahan Firebase/Rules LIVE, tiada transaksi sebenar.
Tarikh: 18 Dis 2026. Pembangunan bermula hanya selepas kelulusan Pengasas.

Arahan Pengasas yang dipatuhi: *"buatkan yang terbaik tapi jangan merugikan MYRIDERKU dan pastikan MYRIDERKU sentiasa untung"*.
Ketetapan yang kekal: formula komisen Rider 79/19/2 tidak disentuh; Vendor kekal menerima 100% harga asal; markup produk
MAX(RM1, 10%) tidak berubah; sistem pesanan Rider tempatan tidak diganti; Firebase RTDB kekal database utama.

---

## 1. Laporan audit sistem sedia ada (bukti kod)

| Perkara | Keadaan sekarang | Rujukan |
|---|---|---|
| Pesanan kedai | `vorders/{vendorUid}/{orderId}`; harga dikira semula di pelayan daripada `vmenu` | `functions/marketplace.js` `createMarketplaceOrder`, `priceCart` |
| Markup | `vMarkup = MAX(RM1, 10%)` seunit; `p` = harga Vendor, `cp` = harga Customer | `functions/marketplace.js:16-19` |
| Mod hantar | Hanya `delivery: true` (Rider, jarak ≤ 60 km, `fin.deliveryFare`) atau ambil sendiri | `functions/marketplace.js` (`km > 0 && km <= 60`) |
| Status pesanan kedai | `baru → diterima → siap → selesai`, `ditolak`, `batal` | `functions/index.js` `updateVendorOrderStatus` |
| Produk | `vmenu/{v}/{id}` = `{n, p, pp, st, on, c, d}` — **tiada berat / dimensi** | `vendor.html` (simpan produk) |
| Alamat kedai | `vshops/{v}.addr` teks bebas + `lat/lng` | `vendor.html` (simpan profil) |
| Alamat pelanggan | Teks bebas + pin (Nominatim); alamat tersimpan hanya di `localStorage` (`rkb-addr`) — **tiada poskod/negeri berstruktur** | `akaun.html`, `customer-shop.html` |
| Bayaran | Tunai, Transfer/QR (K1 bayar-dahulu + pengesahan Admin), Billplz FPX/Kad (+ caj FPX ditanggung pembayar) | `functions/k1pay.js`, `functions/payments.js`, `functions/lib/onlinefee.js` |
| Ledger | Entri ID tetap, idempotent; kesan wallet hanya melalui `applyTo` | `functions/lib/ledger.js` |
| Penyelesaian kedai | `vendor_sale` (100% Vendor) + `platform_markup`; ganjaran Pembimbing 10%/5% | `functions/settle.js` `settleMarketplace` |
| Pemulangan wang | **Tiada polisi automatik**; Admin uruskan (keputusan D3 masih terbuka) | `functions/index.js:193,236` |
| Suis ciri | Kunci Ciri (`settings/features`) dengan lalai MATI untuk ciri baharu | `functions/features.js` |
| Cron | Vercel cron (backend `myriderku-backend`) | repo backend `myriderku-api` |

**Kesimpulan audit:** asas bayaran, ledger, wallet, pengeluaran, pengesahan Admin dan suis ciri sudah matang dan boleh
diguna semula. Yang tiada: berat produk, alamat berstruktur, mod penghantaran kurier, integrasi kurier, status pos dan
pengurusan pemulangan.

## 2. Fungsi yang boleh digunakan semula

| Sedia ada | Kegunaan dalam G1 |
|---|---|
| `priceCart`, `vMarkup` | Harga produk kekal sama sepenuhnya |
| K1 bayar-dahulu + Billplz + caj FPX | Kurier = **bayar dahulu sahaja** (tiada COD) |
| `lib/ledger` | Entri baharu `shipping_fee_in`, `courier_cost`, `weight_surcharge` |
| `settleMarketplace` | Tidak diubah; dipanggil bila bungkusan "Diterima" |
| Wallet + pengeluaran + Maklumat Bank | Vendor menerima hasil jualan seperti biasa |
| Kunci Ciri | Suis `kurierMalaysia` (lalai MATI) |
| Chat, push, Cloudinary | Komunikasi, notifikasi status pos, gambar bukti bungkusan |
| Vercel cron | Semakan status jejak berkala + selesai automatik |

## 3. Fungsi baharu (belum dibina — tiada yang ditanda siap)

1. Berat (gram) & tanda "Boleh dipos" pada produk; dimensi pilihan.
2. Alamat berstruktur pelanggan & alamat ambil Vendor (poskod 5 digit ↔ negeri, disemak pelayan).
3. Sebut harga pos di pelayan (`shipQuote`) melalui penyesuai penyedia.
4. Cabang `delivery: 'courier'` dalam `createMarketplaceOrder` (cabang tambahan; laluan Rider tidak disentuh).
5. Tempah kurier + AWB + label (`vendorShipBook`) dengan **pengawal untung**.
6. Webhook / semakan jejak + status pos.
7. "Sudah terima" pelanggan + selesai automatik.
8. Konsol Vendor: senarai untuk dipos, cetak label, berat sebenar.
9. Papan Admin Logistik: bungkusan lewat, gagal, hilang, baki prabayar, untung pos.
10. Pertikaian & pemulangan (bergantung keputusan D3).

## 4. Pengawal untung — MYRIDERKU tidak boleh rugi

| Risiko rugi | Kawalan |
|---|---|
| Harga kurier naik antara bayar dan tempah | Sebut harga disimpan dengan tamat tempoh. Semasa tempah, sistem **sebut harga semula**; jika kos baharu menjadikan untung < margin minimum, tempahan **TIDAK** dibuat automatik — Admin diberi amaran. |
| Margin terlalu kecil | Caj pelanggan = `bundar_naik_10sen( kos × (1 + penimbal%) + margin )`, dengan **margin minimum RM** yang Admin tetapkan. Sistem menolak sebarang sebut harga di bawah minimum. |
| Caj berat tidak tepat daripada kurier | Berat diisytihar oleh Vendor → caj tambahan dipotong daripada **wallet Vendor** (entri `weight_surcharge`, perlu kelulusan Pengasas). Penimbal % juga menampung perbezaan kecil. |
| Pelanggan tidak bayar | Tiada COD untuk pos. Label hanya dibeli **selepas bayaran disahkan**. |
| Baki prabayar habis | Semak baki sebelum tempah; amaran baki rendah di Admin; tempahan ditahan (bukan gagal senyap). |
| Batal selepas AWB | Caj pos tidak dipulangkan kepada pelanggan kecuali penyedia memulangkannya kepada MYRIDERKU. |
| Gagal hantar / dipulangkan | Caj pemulangan ditanggung pihak yang bersalah (pelanggan: alamat salah / tiada di rumah; Vendor: barang salah). Perlu keputusan Pengasas. |
| API kurier rosak | **Fail-closed:** pilihan pos disembunyikan ("Pos tidak tersedia sekarang"). Tiada harga tekaan. |
| Caj FPX | Sudah ditanggung pembayar (`lib/onlinefee`) — dikira atas jumlah termasuk caj pos. |

Setiap pesanan merekod dalam ledger: `shipping_fee_in` (dibayar pelanggan), `courier_cost` (kos sebenar),
dan untung pos = beza keduanya. Admin melihat jumlah untung pos setiap hari/bulan.

## 5. Cadangan struktur database (STAGING dahulu)

```
vmenu/{v}/{id}            + w (gram), ship (true = boleh dipos), dim {l,w,h} (cm, pilihan)
vshops/{v}/shipFrom       { name, phone, addr1, addr2, postcode, city, state }   // disahkan Vendor
vorders/{v}/{id}          + delivery: 'courier'
                          + ship { to {name, phone, addr1, addr2, postcode, city, state},
                                   weightG, quote {provider, service, costSen, feeSen, marginSen, quoteId, exp},
                                   status, awb, courier, trackUrl, bookedAt, deliveredAt }
shipments/{shipId}        { vendorUid, orderId, provider, providerRef, awb, status, history{...}, costSen, feeSen }
shipIndex/{providerRef}   → shipId                                              // untuk webhook
settings/shipping         { provider, marginRm, marginPct, bufferPct, minMarginRm, maxWeightKg, autoCompleteDays }
publicConfig/shipping     { enabled, maxWeightKg }                               // tiada kos/margin didedahkan
```
Rahsia (kunci API kurier, rahsia webhook) **hanya** dalam pemboleh ubah persekitaran Vercel — tidak pernah di frontend atau RTDB.
Rules baharu (`shipments`, `shipIndex`: tiada akses klien) diuji di STAGING; Rules LIVE tidak diubah tanpa kelulusan.

## 6. Cadangan Cloud Functions / callable (backend Vercel)

| Nama | Siapa | Tugas |
|---|---|---|
| `shipQuote` | Customer | Kira berat dari `vmenu`, minta harga daripada penyedia, pulangkan caj pelanggan (bukan kos) |
| `createMarketplaceOrder` (cabang baharu) | Customer | `delivery:'courier'` + `quoteId`; semak semula sebut harga; bayar dahulu |
| `vendorShipBook` | Vendor | Selepas dibayar & disediakan: sebut harga semula → pengawal untung → tempah → AWB/label |
| `vendorShipLabel` | Vendor | Muat turun label (URL bertandatangan, tamat tempoh) |
| `shipWebhook` (HTTP) | Penyedia | Sahkan tandatangan, kemas kini status (idempotent) |
| `shipPoll` (cron) | Sistem | Semak status yang tidak dikemas kini webhook |
| `customerConfirmReceived` | Customer | Tandakan diterima → `settleMarketplace` |
| `shipAutoComplete` (cron) | Sistem | Selesai automatik selepas N hari "Dihantar" tanpa pertikaian |
| `adminShipList` / `adminShipAction` | Admin | Senarai, tempah semula, batal, tanda hilang, kenakan caj berat |

Penyesuai penyedia: `functions/lib/ship/<penyedia>.js` dengan antara muka sama (`quote`, `book`, `label`, `track`, `cancel`, `verifyWebhook`)
+ penyesuai **stub** untuk ujian. Menukar penyedia kemudian tidak mengubah aliran pesanan.

## 7. Aliran pesanan pos

```
Pelanggan pilih produk "Boleh dipos" → isi alamat berstruktur → shipQuote → lihat
  [Produk RMx] + [Caj pos RMy] (+ Caj FPX jika FPX) → Bayar dahulu (FPX / Transfer-QR)
→ Pembayaran disahkan → Vendor terima (status 'diterima') → bungkus, timbang, tekan "Sedia dipos" (status 'siap')
→ vendorShipBook: sebut harga semula → pengawal untung → AWB + label → status 'dipos'
→ Kurier ambil / Vendor hantar di kaunter → webhook/poll: 'dalam_transit' → 'dihantar'
→ Pelanggan tekan "Sudah terima" ATAU selesai automatik selepas N hari → status 'selesai'
→ settleMarketplace (TIDAK berubah): vendor_sale 100% + platform_markup ; ledger pos: shipping_fee_in, courier_cost
Cabang: 'gagal_hantar', 'dipulangkan', 'hilang', 'pertikaian' → Admin
```

## 8. Perbandingan penyedia kurier

**Belum dapat disahkan.** Rangkaian sesi pembangunan ini tidak dapat membuka laman pembangun penyedia kurier
(percubaan pada 18 Dis 2026 ke dokumentasi EasyParcel, Delyva dan Ninja Van gagal — hos tidak dibenarkan oleh
tetapan rangkaian). Tiada harga, ciri atau syarat ditulis daripada ingatan.

Calon untuk dinilai (agregator dahulu kerana satu API untuk banyak kurier): EasyParcel, Delyva; kurier terus:
Ninja Van, J&T Express, Pos Laju. Senarai semak yang perlu dijawab oleh setiap penyedia (Pengasas boleh tanya terus):

| Soalan | Kenapa penting |
|---|---|
| Ada API sebut harga, tempah, AWB/label, jejak (webhook?), batal? | Automatik penuh |
| Ada sandbox / akaun ujian? | Uji tanpa bungkusan sebenar |
| Cara bayar: prabayar, invois, yuran bulanan, yuran API? | Kos tetap & aliran tunai |
| Liputan Sabah, Sarawak, Labuan, kawasan pedalaman? | Seluruh Malaysia |
| Polisi caj berat tidak tepat? | Elak rugi |
| Batal selepas AWB — wang dipulangkan? | Elak rugi |
| Caj gagal hantar / pemulangan? | Elak rugi |
| Pengambilan di kedai — caj & minimum? | Kemudahan Vendor |
| Had kadar API, kaedah pengesahan, tandatangan webhook? | Keselamatan |

## 9. Anggaran kos integrasi

| Kos | Anggaran |
|---|---|
| Pembangunan | Dibuat dalam sesi ini — tiada kos vendor luar |
| Hos (Firebase + Vercel) | Dijangka dalam had percuma sedia ada pada jumlah awal; dipantau |
| Kos kurier setiap bungkusan | **Belum disahkan** — dibayar daripada wang pelanggan (caj pos), bukan wang MYRIDERKU |
| Baki prabayar penyedia | **Perlu modal awal MYRIDERKU** (jumlah ditentukan Pengasas) jika penyedia guna prabayar |
| Yuran langganan / API | **Belum disahkan** |

## 10. Pelan ujian STAGING

1. **Emulator + penyesuai stub** (tiada rangkaian): sebut harga, pengawal untung (kos naik → tempahan ditahan),
   bayar → tempah → webhook palsu → selesai → ledger betul; caj berat → wallet Vendor; batal selepas AWB; API gagal → fail-closed.
2. **Ujian UI** (Playwright): pelanggan pilih pos, alamat poskod salah ditolak, pecahan caj; Vendor cetak label; Admin papan logistik.
3. **Projek STAGING berasingan** (Firebase projek baharu + projek Vercel baharu, pelan percuma) dengan **sandbox penyedia**:
   kunci sandbox dimasukkan oleh Pengasas ke Vercel STAGING, tidak dalam chat.
4. **Satu bungkusan sebenar terkawal** di LIVE dengan suis Kunci Ciri hidup untuk akaun ujian sahaja, selepas kelulusan.
5. Hanya selepas itu suis dibuka kepada semua.

Ujian emulator/staging **bukan** bukti LIVE berfungsi.

## 11. Risiko & kebergantungan

| Risiko | Tindakan |
|---|---|
| Butiran penyedia belum disahkan | Pengasas dapatkan jawapan senarai semak §8, atau benarkan akses rangkaian ke laman penyedia |
| Modal prabayar | Pengasas tetapkan had & amaran baki |
| Barang larangan / berbahaya / makanan mudah rosak | Hanya produk bertanda "Boleh dipos"; senarai larangan penyedia dipaparkan kepada Vendor |
| Pertikaian & pemulangan (D3 belum diputuskan) | Perlu keputusan sebelum dibuka kepada umum |
| Berat salah oleh Vendor | Caj berat dipotong dari wallet Vendor (perlu kelulusan) |
| Kebocoran kunci API | Hanya pemboleh ubah persekitaran Vercel; tidak dalam repo awam |
| Data peribadi (alamat penuh) | Akses Rules terhad kepada pemilik, Vendor berkaitan dan Admin (PDPA) |

## 12. Keputusan Pengasas diperlukan

1. Penyedia kurier yang dipilih (selepas senarai semak §8 dijawab).
2. Margin pos: RM tetap dan/atau %, margin minimum, penimbal %.
3. Caj berat tidak tepat → wallet Vendor? (cadangan: ya)
4. Gagal hantar / pemulangan → siapa tanggung? (berkait D3)
5. Hari selesai automatik (cadangan: 7 hari selepas "Dihantar").
6. Modal baki prabayar & paras amaran.

### Keputusan Pengasas — 19 Dis 2026

| # | Perkara | Keputusan |
|---|---|---|
| 1 | Pendekatan | **Tunggu penyedia dipilih.** Tiada pembangunan sehingga Pengasas mendapat jawapan senarai semak §8. |
| 2 | Margin pos | **RM1.50 + penimbal 5%**: caj = `bundar_naik_10sen(kos × 1.05 + 1.50)` (contoh kos RM7.00 → RM8.90). Boleh diubah Admin. |
| 3–4 | Berat salah / gagal hantar | **Pihak bersalah.** Berat salah → wallet Vendor. Alamat salah / pelanggan tiada → caj pemulangan ditolak daripada pemulangan wang pelanggan. MYRIDERKU tidak menanggung. |
| 5 | Selesai automatik | **7 hari selepas "Dihantar"** jika pelanggan tidak menekan "Diterima". |
| 6 | Modal prabayar & paras amaran | Belum diputuskan — bergantung pada cara bayar penyedia. |

### Keputusan Pengasas — 26 Dis 2026
- **Cara B dipilih:** Vendor guna akaun kurier sendiri (contohnya EasyParcel). MYRIDERKU tidak keluar modal dan tidak mengambil margin pos. Margin RM1.50 + 5% di atas hanya untuk Cara A pada masa depan.
- **Telah dibina:** `functions/pos.js`, `mrk-pos.js`, suis `posVendor` (MATI lalai), dan ujian `tests/pos.test.js` (7/7, emulator).
- **Backend:** di-merge ke `main` (`d293069`) dengan kelulusan Pengasas.
- **Panduan Vendor:** `docs/PANDUAN_POS_VENDOR.md`.
