# Maklumat Bank: Customer, Rider, Vendor dan Pembimbing

**Arahan Pengasas (13 Dis 2026):**
> "customer rider vendor mmg kena ada maklumat bank sbb nak claim pendapatan dan sebagainya"

**Status:** kod siap dan lulus ujian emulator. **BELUM di-deploy.**

## Aliran
1. Pengguna membuka **Maklumat Bank** (`bank.html`). Pautan disediakan di:
   - Customer: menu grid "Maklumat Bank";
   - Rider dan Vendor: butang 💳 di kepala aplikasi;
   - Pembimbing: pautan di sebelah "Keluarkan";
   - halaman Pengeluaran.
2. Pengguna memilih bank (22 bank Malaysia, kod BIC), mengisi nombor akaun dan nama pemegang akaun, kemudian **menandakan pengesahan pemilikan**.
3. Status menjadi **Sedang disemak Admin**. Pengguna hanya nampak nombor akaun separa, contohnya `****8901`.
4. Admin membuka **admin-kewangan.html → Pengesahan Maklumat Bank**:
   - Admin nampak nombor penuh, nama pemegang **dan nama berdaftar** setiap peranan (Customer / Rider / Vendor) untuk perbandingan.
   - Admin menekan **Sahkan**, atau **Tolak**. Penolakan wajib disertakan sebab, dan sebab itu dipaparkan kepada pengguna.
5. **Pengeluaran** hanya dibenarkan ke akaun yang **disahkan**. Backend mengabaikan sebarang maklumat bank yang dihantar oleh telefon.
6. Jika pengguna **menukar** maklumat bank, status kembali kepada menunggu dan pengeluaran disekat sehingga disahkan semula. Rekod akaun sebelumnya (4 digit terakhir) disimpan untuk Admin.

## Keselamatan
- Data disimpan di `bankAccounts/{uid}`. Rules: **tiada akses klien langsung**, termasuk pemilik. Semua akses melalui backend.
- Jejak audit di `bankAudit/{uid}` merekod tambah, tukar, disahkan dan ditolak, beserta masa dan pelaku.
- Had perubahan ialah 5 kali sehari (`bankRL`).
- Maklumat bank tidak dipaparkan kepada pengguna lain.
- Modul ini tidak mengubah wallet, formula kewangan atau ledger.

## Fail
- `functions/bank.js`: modul baharu, mengandungi `bankGet`, `bankSave`, `adminBankList`, `adminBankReview`, dan `verifiedBank` untuk pengeluaran.
- `functions/index.js`: eksport 4 callable, dan `payments.withdrawRequest` kini menggunakan akaun yang disahkan.
- `bank.html`: halaman baharu.
- Diubah: `pengeluaran.html`, `admin-kewangan.html`, `rider.html`, `vendor.html`, `customer.html`, `pembimbing.html` dan `v81-callables.js` (v=100).
- `rules-candidates/database.rules.V93_CANDIDATE.json`: `bankAccounts`, `bankAudit` dan `bankRL` ditutup kepada klien.
- `.github/deploy/common.mjs` dan `smoke.mjs`: fungsi dan halaman baharu ditambah ke senarai deploy dan semakan.

## Keputusan ujian (emulator Firebase, 13 Dis 2026)
| Ujian | Keputusan |
|---|---|
| `functions/tests/v93-journey.test.js` | **49/49** |
| Ujian backend lain: regression, komuniti (3), kunci ciri, push, PRO V2, gambar produk | **semua lulus** (regression 64/64) |
| `rules-candidates/tests/rules-v93.test.js` | **23/23** |
| UI e2e (`functions/tests/ui-e2e.emulator.js`) | **33/33** |
| Smoke | **LULUS** |

Ujian journey meliputi:
- tiada bank → pengeluaran ditolak;
- nombor tidak sah ditolak;
- simpan tanpa pengesahan pemilikan ditolak;
- simpan → menunggu, dan pemilik nampak `****6789` sahaja;
- bukan Admin tidak boleh melihat senarai;
- Admin nampak nombor penuh dan nama berdaftar;
- sahkan → pengeluaran ke akaun disahkan, manakala bank yang dihantar klien diabaikan;
- tukar akaun → menunggu semula dan pengeluaran disekat;
- tolak tanpa sebab tidak dibenarkan;
- tolak → pengguna nampak sebab;
- jejak audit lengkap.

UI e2e meliputi aliran sebenar di skrin:
1. Rider buka Pengeluaran. Butang dikunci dengan mesej "Belum ada maklumat bank".
2. Rider isi bank, dan perlu menanda pengesahan pemilikan.
3. Status "Sedang disemak Admin" dengan `****8901`.
4. Admin melihat "Rider: Rider Ujian" dan nombor penuh, kemudian menekan Sahkan.
5. Status Rider menjadi "Disahkan" dan pengeluaran RM50 berjaya.

Pautan Maklumat Bank dalam Wallet juga diuji.

Tangkapan skrin: `docs/deploy/shots/bank/`.

**Belum diuji:** peranti Android sebenar, dan pemindahan bank sebenar. Pemindahan dibuat secara manual oleh Admin, kemudian ditanda "Tanda dibayar" bersama rujukan.

**Deploy:** BELUM. Ia bergantung pada keputusan sama ada backend dijalankan di Firebase Functions (perlukan pelan Blaze) atau di Vercel mengikut seni bina LIVE.
