# Aliran Marketplace: Kedai ↔ Rider (pembetulan)

Arahan Pengasas: "Rider tak boleh ambil barang sebelum vendor mengesahkan satu persatu; bila Rider dah ambil barang, vendor tak boleh cancel."

## Aliran baharu (dikuatkuasa di backend, bukan paparan sahaja)
1. Kedai **Terima** → pesanan penghantaran dicipta dan Rider ditawarkan (seperti sebelum ini).
2. Kedai **sahkan setiap item satu persatu** (kotak semak) semasa disediakan. Kemajuan `n/jumlah` dicerminkan kepada Rider.
3. Butang **Dah siap** dikunci sehingga semua item disahkan. Backend menolak `ready` jika ada item belum disahkan.
4. Rider **tidak boleh tekan "Barang dah diambil"** selagi kedai belum tanda Siap. Butang Rider bertukar kepada "⏳ Menunggu kedai sahkan item (n/jumlah) & tanda Siap". Backend menolak `pickup` dengan `vendor-not-ready`.
5. Kedai **tidak boleh tanda Diserah** sebelum Rider tekan "Ambil barang".
6. **Batal oleh kedai:**
   - Dibenarkan semasa Baru, Disediakan atau Siap, **sebelum** Rider mengambil barang.
   - Jika Rider sudah menerima tugasan, pesanan penghantaran turut dibatalkan secara atomik, dan tempahan Wallet COD Rider dilepaskan.
   - **Selepas Rider ambil barang: tidak boleh batal.** Butang Batal disembunyikan dan backend menolak dengan mesej "hubungi Admin".
   - Jika pelanggan **sudah bayar dalam talian** dan pesanan sudah diterima, kedai tidak boleh batal sendiri, dan Admin perlu uruskan pemulangan wang. Tiada polisi refund automatik dicipta. Ia memerlukan keputusan Pengasas.

## Pepijat lama yang turut dibetulkan
- `vendor.html`: templat kad Rider ada satu `</div>` berlebihan. Sebaik sahaja Rider ditugaskan, browser menutup kad pesanan terlalu awal, jadi butang kedai (Dah siap / Batal / Diserah) terkeluar dari kad.
- Kad pesanan kedai kini kekal terbuka semasa kemas kini masa nyata, termasuk semasa menanda item.
- `listRiderOrders` kini menghantar `marketplace`, `vendorStatus` dan `vendorCheck`, tanpa data peribadi kedai.

## Bukti ujian (emulator)

| Suite | Keputusan |
|---|---|
| v93-journey | 47/47 PASS (termasuk ujian baharu untuk setiap sekatan di atas) |
| backend-regression | 64/64 PASS |
| social / social2 / social3 / features / push / pro-v2 | semua PASS |
| UI e2e | 31/31 PASS — ujian baharu "Aliran Marketplace" dengan Chromium sebenar |
| Smoke | LULUS |

Tangkapan skrin: `docs/deploy/shots/marketplace/`.

## Deploy
**BELUM DEPLOY.** Projek masih pada pelan Spark, jadi Cloud Functions tidak boleh di-deploy sehingga billing diaktifkan. Bila billing aktif, jalankan `docs/deploy/deploy-v93-cloudshell.sh`. Backend dan frontend mesti di-deploy bersama.
