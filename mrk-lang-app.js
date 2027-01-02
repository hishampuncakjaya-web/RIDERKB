/* MYRIDERKU — 🌐 App Pelanggan Dwibahasa (suis appDwibahasa). Enjin: mrk-lang.js (bahasa automatik / ?lang= / pilihan tersimpan).
   Terjemah teks antara muka sahaja secara langsung (MutationObserver). Nama kedai, menu & catatan Vendor TIDAK diterjemah.
   Suis MATI → app kekal BM sepenuhnya dan butang bahasa tidak dipaparkan. */
(function (g) {
  if (!g.MRKLang) return;
  var RAW = [
'Tempah=>Book', 'Kedai=>Shops', 'Jejak=>Track', 'Profil=>Profile',
'Makanan=>Food', 'Runcit=>Groceries', 'Fesyen=>Fashion', 'Kecantikan=>Beauty',
'Kesihatan=>Health', 'Elektronik=>Electronics', 'Hardware=>Hardware', 'Automotif=>Automotive',
'Pertanian=>Farm', 'Hadiah=>Gifts', 'Dobi=>Laundry', 'Servis=>Services',
'Peta kedai buka sekarang=>Map of open shops', 'Bajet Saya=>My Budget', 'Taip bajet, kami cari menu yang muat termasuk upah hantar=>Type your budget, we find menus that fit, delivery included', 'Guna lokasi saya untuk jarak & anggaran masa=>Use my location for distance & estimated time',
'Untuk Anda=>For You', '😋 Kedai kegemaran anda belum ada di sini?=>😋 Is your favourite shop not here yet?', 'Penat keluar beratur, atau tak pasti kedai itu buka hari ini?=>Tired of queueing, or unsure if the shop is open today?', 'Bawa kedai itu masuk ke MYRIDERKU=>Bring that shop to MYRIDERKU',
'— pesan dari rumah, rider hantar terus ke pintu.=>— order from home, a rider delivers to your door.', 'Cadang=>Suggest', 'Cadang ›=>Suggest ›', 'nama kedai=>the shop name',
'Sokong=>Support', '& kongsi kepada kawan=>& share with friends', 'Paling banyak sokongan=>Shops with the most support', 'dijemput dahulu=>get invited first',
'🏁 Belum ada sesiapa mencadangkan kedai untuk kawasan ini.=>🏁 Nobody has suggested a shop for this area yet.', 'Jadilah yang pertama=>Be the first', '— kedai yang anda cadangkan boleh menjadi kedai pertama di sini!=>— the shop you suggest could be the first one here!', 'Nama kedai, cth. Nasi Kerabu Kak Yah=>Shop name, e.g. Nasi Kerabu Kak Yah',
'Kenal pemilik kedai?=>Know the shop owner?', 'Jemput terus dengan pautan Affiliate anda — bila kedai itu mendaftar dan menerima pesanan, anda dapat ganjaran Affiliate (selepas disahkan).=>Invite them with your Affiliate link — once the shop joins and receives orders, you earn an Affiliate reward (after verification).', 'Dapatkan pautan saya ›=>Get my link ›', 'Pasang app Customer=>Install the Customer app',
'Skrin penuh, tanpa bar alamat=>Full screen, no address bar', 'Pasang=>Install',
'MARKETPLACE=>MARKETPLACE', 'Kedai MYRIDERKU=>MYRIDERKU Shops', 'Pesan terus dari kedai rakan kami=>Order straight from our partner shops', 'Kedai tempatan, rider tempatan — terus ke pintu anda=>Local shops, local riders — straight to your door', '👇 Pilih kedai di bawah & pesan sekarang=>👇 Pick a shop below & order now', '‹ Utama=>‹ Home',
'MYRIDERKU | Kedai=>MYRIDERKU | Shops', 'MYRIDERKU | Jejak Pesanan=>MYRIDERKU | Track Order', 'JEJAK ORDER=>TRACK ORDER', '＋ Tempah=>＋ Order',
'Cari kedai, makanan atau servis…=>Search shops, food or services…', 'Cari=>Search', 'Semua=>All', 'Lain-lain=>Others',
'Makanan & Minuman=>Food & Drinks', 'Runcit & Mini Mart=>Groceries & Mini Mart', 'Kesihatan & Farmasi=>Health & Pharmacy', 'Kecantikan & Penjagaan Diri=>Beauty & Personal Care',
'Fesyen & Pakaian=>Fashion & Clothing', 'Elektronik & Telefon=>Electronics & Phones', 'Hardware & Perkakasan=>Hardware & Tools', 'Automotif & Alat Ganti=>Automotive & Spare Parts',
'Servis & Pembaikan=>Services & Repairs', 'Dobi & Cucian=>Laundry', 'Hadiah & Bunga=>Gifts & Flowers', 'Pertanian & Hasil Kampung=>Farm & Village Produce',
'Buka=>Open', 'Tutup=>Closed', 'Disyorkan=>Recommended', 'Terdekat=>Nearest', 'Terkini=>Latest', 'Baharu=>New', 'Ditaja=>Sponsored', 'HABIS=>SOLD OUT', 'Tidak tersedia=>Unavailable',
'Hari ini=>Today', 'Esok=>Tomorrow', 'Isnin=>Monday', 'Selasa=>Tuesday', 'Rabu=>Wednesday', 'Khamis=>Thursday', 'Jumaat=>Friday', 'Sabtu=>Saturday', 'Ahad=>Sunday',
'Lihat semua ›=>See all ›', 'Lihat status ›=>View status ›', '‹ Semua kedai=>‹ All shops', '‹ Ubah pesanan=>‹ Edit order', 'Ke senarai kedai=>To shop list', '🏪 Semua kedai=>🏪 All shops',
'Memuatkan kedai…=>Loading shops…', 'Memuatkan menu…=>Loading menu…', 'Memuatkan pesanan…=>Loading order…', 'Memuatkan penerima…=>Loading recipients…', 'Memuatkan…=>Loading…', 'Memuatkan order…=>Loading order…',
'Tak dapat memuatkan kedai. Semak internet dan cuba lagi.=>Could not load shops. Check your internet and try again.', 'Tak dapat memuatkan menu.=>Could not load the menu.',
'Tak dapat membaca pesanan. Cuba lagi.=>Could not read the order. Try again.', 'Sistem belum tersedia. Sila cuba sebentar lagi.=>System not ready yet. Please try again shortly.',
'Kedai ini belum ada menu.=>This shop has no menu yet.', 'Kedai ini tidak lagi tersedia.=>This shop is no longer available.', 'Kedai tidak ditemui.=>Shop not found.',
'Tiada kedai dibuka untuk carian ini.=>No open shop matches this search.', 'Pesanan tak dijumpai.=>Order not found.', '🔄 Cuba lagi=>🔄 Try again', '🔄 Muat semula=>🔄 Reload',
'Promosi hari ini=>Today\'s deals', '📣 Kedai pilihan=>📣 Featured shops', '🍽️ Menu paling dipesan=>🍽️ Most ordered', '💬 Hangat di Komuniti=>💬 Trending in Community',
'🏅 SUPER GERAI=>🏅 SUPER STALL', '🏮 Bazar Ramadan=>🏮 Ramadan Bazaar', 'Menu Harian Taman=>Neighbourhood Daily Menu', '⚡ Flash Sale=>⚡ Flash Sale', '⚡ Flash Sale · tamat=>⚡ Flash Sale · ends',
'stok & masa terhad=>limited stock & time', '🛒 Rebut sekarang=>🛒 Grab it now', '🔥 Tinggal=>🔥 Only', '☕ Minum petang=>☕ Afternoon tea', '🌅 Untuk sarapan=>🌅 For breakfast',
'Berbuka Puasa=>Iftar', '🎉 Minggu gaji — hidangan untuk keluarga=>🎉 Payday week — meals for the family', '💰 Jimat hujung bulan — bawah RM10=>💰 End-of-month savings — under RM10',
'Kedai buka hari ini di kawasan anda · kongsi ke WhatsApp=>Shops open today in your area · share to WhatsApp', 'Kedai sedang sibuk=>Shop is busy',
'Kedai sedang tutup — pilih masa untuk pra-pesanan.=>The shop is closed — pick a time to pre-order.', 'Kedai sudah dibuka! 🟢=>The shop is open now! 🟢',
'🔔 Kami maklumkan bila kedai dibuka=>🔔 We\'ll notify you when the shop opens', '🔔 Beritahu saya bila dibuka=>🔔 Notify me when it opens', '✅ Anda akan dimaklumkan=>✅ You\'ll be notified',
'Tak perlu semak berulang kali. Kami hantar=>No need to keep checking. We\'ll send', 'satu notifikasi=>one notification', 'sebaik kedai ini dibuka — anda boleh pesan sebelum sibuk.=>as soon as this shop opens — order before the rush.',
'＋ Ikuti kedai=>＋ Follow shop', '✓ Diikuti ·=>✓ Following ·', 'Kegemaran=>Favourite', 'Kegemaran ✓=>Favourite ✓', '🎬 Video tentang kedai ini=>🎬 Video about this shop',
'📦 Hantar ke negeri lain=>📦 Send to another state', '📦 Ke negeri lain=>📦 To another state', '🛵 Minta Rider=>🛵 Get a Rider', '🛵 Minta Rider ke kaunter pos=>🛵 Get a Rider to the post counter', 'Bungkus barang dengan kemas.=>Pack the item well.', 'Buat dan bayar label pos dengan kurier pilihan anda, kemudian lekatkan pada parcel.=>Create and pay for a postage label with your chosen courier, then stick it on the parcel.', 'Minta Rider, dan pilih kaunter pos sebagai tempat hantar.=>Get a Rider, and choose the post counter as the drop-off.', 'Dua bayaran berasingan=>Two separate payments', '📦 Caj pos: bayar kepada kurier semasa buat label.=>📦 Postage: pay the courier when you create the label.', '🛵 Tambang Rider: dikira sampai kaunter pos sahaja, dan dipaparkan sebelum anda sahkan.=>🛵 Rider fare: only up to the post counter, shown before you confirm.', 'Pastikan kaunter masih dibuka.=>Make sure the counter is still open.', 'Nanti dahulu=>Maybe later',
'Pesan=>Order', 'Ditambah ✓=>Added ✓', 'Had kuantiti dicapai=>Quantity limit reached', '➕ Tambah sekali?=>➕ Add this too?', 'Tiada pilihan=>No options', '✓ Dipilih=>✓ Selected',
'Item=>Item', 'Item & kuantiti=>Items & quantity', 'Item tidak lagi dijual:=>Item no longer sold:', 'Jumlah=>Total', 'Jumlah produk=>Product total', 'Jumlah bayar=>Total to pay', 'Jumlah tambang=>Delivery fare',
'Harga akhir=>Final price', 'Minimum=>Minimum', 'Baki=>Balance', 'Caj pesanan kecil=>Small order fee', '🛵 Upah rider=>🛵 Rider fee', '✅ Upah rider sudah termasuk=>✅ Rider fee included',
'Mengira upah rider…=>Calculating rider fee…', 'Stok berubah, sila semak semula pesanan.=>Stock changed, please review your order.', 'Troli anda dipulihkan. Harga semasa dipaparkan — semak & pesan.=>Your cart was restored. Current prices shown — review & order.',
'💰 Ditambah ke troli. Semak & checkout.=>💰 Added to cart. Review & checkout.', 'Cara terima=>How to receive', '🛵 Hantar barang=>🛵 Deliver', '🚶 Ambil sendiri=>🚶 Self pickup', 'Ambil Sendiri=>Self Pickup',
'🛵 Panggil rider hantar=>🛵 Call a rider to deliver', '🧾 Pesan di Kaunter=>🧾 Order at the Counter', 'Anda di kedai — pilih=>You\'re at the shop — choose',
', bayar di telefon dan tunggu nama/nombor pesanan dipanggil. Tak perlu beratur.=>, pay on your phone and wait for your name/order number to be called. No queueing.',
'Alamat hantar=>Delivery address', 'No rumah, taman, kawasan=>House no., neighbourhood, area', '📍 Guna lokasi saya=>📍 Use my location', '📍 Ikut lokasi saya=>📍 Near me',
'Mengesan…=>Detecting…', 'Lokasi tidak dibenarkan.=>Location not allowed.', 'Peranti tidak menyokong lokasi.=>This device does not support location.', 'Peranti tak sokong lokasi.=>This device does not support location.',
'Hantar ke=>Deliver to', 'Lokasi ambil=>Pickup location', 'Lokasi hantar=>Drop-off location', '🎁 Ini hadiah untuk orang lain=>🎁 This is a gift for someone else', 'Nama penerima=>Recipient name',
'Telefon penerima=>Recipient phone', '🤫 Kejutan — Rider tidak menyebut harga kepada penerima=>🤫 Surprise — the rider won\'t mention the price to the recipient',
'Nama=>Name', 'No. telefon=>Phone no.', 'Telefon=>Phone', 'Telefon:=>Phone:', 'Catatan=>Notes', 'Catatan (pilihan)=>Notes (optional)', 'Cth: kurang pedas=>E.g. less spicy',
'Cth: bungkus berasingan, kurang pedas, lauk tambahan=>E.g. pack separately, less spicy, extra side', 'Cth: tak nak sayur, sudu plastik=>E.g. no vegetables, plastic spoon',
'Bila?=>When?', '⚡ Secepat mungkin=>⚡ As soon as possible', '🗓️ Jadualkan=>🗓️ Schedule', 'Tarikh=>Date', 'Masa=>Time', 'Dijadualkan:=>Scheduled:', 'Hari=>Day',
'Bayaran=>Payment', '💵 Tunai=>💵 Cash', 'Tunai=>Cash', '📲 Transfer / QR=>📲 Transfer / QR', '💵 Tunai · sediakan=>💵 Cash · prepare', 'Teruskan & bayar=>Continue & pay',
'🛒 Hantar pesanan ·=>🛒 Place order ·', '🗓️ Hantar pra-pesanan ·=>🗓️ Place pre-order ·', 'Baucar=>Voucher', 'Baucar dibuang=>Voucher removed', 'Guna=>Use',
'🎁 E-baucar Hadiah akan digunakan untuk pesanan ini (bayaran online)=>🎁 Your Gift e-voucher will be used for this order (online payment)', '🎫 Kad Cop Setia=>🎫 Loyalty Stamp Card', 'Ganjaran Kad Cop ·=>Stamp Card reward ·',
'⏱️ Kredit Tepat Masa=>⏱️ On-Time Credit', 'Alahan=>Allergies', 'Alahan lain (pilihan)=>Other allergies (optional)', 'Tahap pedas=>Spice level', 'Nota tetap=>Saved note',
'Isi automatik di checkout=>Auto-fill at checkout', 'Diisi automatik ke catatan setiap kali checkout. Anda boleh ubah sebelum hantar.=>Auto-filled into notes at every checkout. You can edit before sending.',
'🏠 Profil Rumah=>🏠 Home Profile', 'Profil Rumah disimpan ✓=>Home Profile saved ✓', 'Profil Rumah belum diaktifkan.=>Home Profile is not enabled yet.', '💾 Simpan pilihan saya=>💾 Save my preferences', 'Pilihan anda disimpan ✓=>Your preferences are saved ✓',
'Simpan=>Save', 'Ubah=>Edit', 'Batal=>Cancel', 'Tutup sekarang=>Closed now', 'Sambung=>Resume', 'Henti=>Stop', 'Hidup=>On', 'Mati=>Off', 'Sila tunggu=>Please wait',
'Pesanan anda sedang berjalan=>Your order is in progress', 'Pesanan diterima=>Order accepted', 'Pesanan siap=>Order ready', 'Pesanan ditolak=>Order rejected', 'Pesanan dibatalkan=>Order cancelled', 'Pesanan dibatalkan.=>Order cancelled.',
'🆕 Menunggu kedai terima=>🆕 Waiting for the shop to accept', '👨‍🍳 Kedai sedang sediakan=>👨‍🍳 Shop is preparing', '✅ Siap! Boleh diambil=>✅ Ready! You can pick it up', '✅ Pesanan selesai=>✅ Order completed',
'❌ Ditolak kedai=>❌ Rejected by shop', '🚫 Dibatalkan=>🚫 Cancelled', 'Dibatalkan=>Cancelled', 'Dibatalkan.=>Cancelled.', '🎉 Selesai=>🎉 Completed', 'Selesai=>Completed', 'Selesai.=>Done.',
'💳 Menunggu bayaran disahkan=>💳 Waiting for payment confirmation', 'Sila bayar dahulu untuk teruskan pesanan 💳=>Please pay first to continue your order 💳',
'Resit diterima — menunggu Pasukan Pengesahan sahkan bayaran ⏳=>Receipt received — waiting for our Verification Team to confirm payment ⏳', 'Anggaran siap dalam=>Estimated ready in',
'Sila ambil pesanan anda di=>Please collect your order at', 'Ambil pesanan kedai=>Pick up shop order', 'Rider sedang dicari / dalam perjalanan.=>Looking for a rider / on the way.',
'⏳ Memanggil rider…=>⏳ Calling a rider…', '🛵 Rider sekitar sedang sibuk. Kami boleh cuba panggil sekali lagi untuk anda 🤍=>🛵 Nearby riders are busy. We can try calling one again for you 🤍', '🔁 Cuba panggil rider=>🔁 Try calling a rider again', '📡 Jejak rider=>📡 Track rider', 'Lihat jejak pesanan=>View order tracking',
'🚫 Batalkan pesanan=>🚫 Cancel order', 'Batalkan pesanan ini?=>Cancel this order?', 'Batalkan order ini?=>Cancel this order?', '🔐 Kod serahan:=>🔐 Handover code:', 'Beri kod ini kepada Rider=>Give this code to the rider',
'Tiada apa-apa lagi untuk anda buat.=>Nothing more for you to do.', 'Bagaimana pesanan anda?=>How was your order?', 'Penilaian anda membantu pelanggan lain dan kedai tempatan.=>Your rating helps other customers and local shops.',
'Ulasan ringkas (pilihan): rasa, kebersihan, layanan…=>Short review (optional): taste, cleanliness, service…', 'Hantar penilaian=>Submit rating', 'Terima kasih atas penilaian anda=>Thank you for your rating', 'Terima kasih! Penilaian dihantar.=>Thank you! Rating submitted.',
'⭐ Tulis ulasan di Google=>⭐ Write a Google review', 'Suka pesanan ini?=>Liked this order?', 'Pesan semula=>Order again', '🔁 Tempah lagi=>🔁 Order again', '🔁 Ingatkan saya pesan semula=>🔁 Remind me to reorder',
'📋 Ada masalah dengan pesanan ini? Buat tuntutan=>📋 Problem with this order? Make a claim', 'Apa masalahnya?=>What\'s the problem?', 'Apa yang berlaku?=>What happened?', 'Aduan dihantar ✓=>Complaint sent ✓', 'Aduan diterima.=>Complaint received.',
'Daripada kedai=>From the shop', 'Dari kedai yang sama — dihantar bersama, tiada caj penghantaran tambahan.=>From the same shop — delivered together, no extra delivery fee.', 'Jom pesan dari=>Let\'s order from',
'📤 Kongsi pautan=>📤 Share link', 'Dikongsi oleh komuniti MYRIDERKU Affiliate.=>Shared by the MYRIDERKU Affiliate community.', 'Seluruh MYRIDERKU=>All of MYRIDERKU',
'👥 Pesan Bersama rakan · satu penghantaran=>👥 Group Order with friends · one delivery', 'Kumpulan dibuka 45 minit. Kongsi pautan kepada rakan.=>The group is open for 45 minutes. Share the link with friends.', 'Jumlah produk kumpulan:=>Group product total:',
'Tutup kumpulan dan masukkan semua item ke troli anda?=>Close the group and move all items into your cart?', '✅ Tutup & masukkan ke troli=>✅ Close & add to cart', 'Kumpulan ini sudah ditutup oleh=>This group was closed by', 'Kedai kumpulan ini tidak tersedia.=>This group\'s shop is unavailable.',
'👥 Harga beramai RM=>👥 Group price RM', '🔁 Pesanan berulang=>🔁 Recurring order', '🔁 Pesanan berulang saya=>🔁 My recurring orders', '🔁 Langganan disimpan=>🔁 Subscription saved', 'Langganan Saya=>My Subscriptions',
'Pesanan Berulang belum diaktifkan.=>Recurring Orders are not enabled yet.', 'Langganan hanya untuk bayaran Tunai — pesanan ini dibuat sekali sahaja.=>Subscriptions are for Cash payment only — this order is placed once.', 'Pesanan berjaya, tetapi langganan tidak disimpan:=>Order placed, but the subscription was not saved:',
'sahaja. Boleh langkau, jeda atau henti bila-bila masa di=>only. Skip, pause or stop any time in', 'tiada bayaran=>no payment', 'tiada bayaran ditolak secara automatik=>no automatic charges', 'Cukup untuk hari ini=>Enough for today',
'Masa peringatan=>Reminder time', 'Simpan peringatan=>Save reminder', 'Padam peringatan ini?=>Delete this reminder?', 'Peringatan disimpan ✓ Kami akan ingatkan anda.=>Reminder saved ✓ We\'ll remind you.',
'Tempahan Pukal & Katering Majlis=>Bulk Orders & Event Catering', 'Tempahan pukal=>Bulk order', '🍱 Tempahan pukal saya=>🍱 My bulk orders', 'Jenis majlis=>Event type', 'Bilangan pax=>Number of guests', '🛵 Hantar ke lokasi majlis=>🛵 Deliver to the event venue',
'Hantar permintaan=>Send request', 'Hantar permintaan dahulu —=>Send a request first —', 'Permintaan dihantar ✓ Kami maklumkan bila kedai menjawab.=>Request sent ✓ We\'ll let you know when the shop replies.', 'Batalkan permintaan tempahan pukal ini?=>Cancel this bulk order request?',
'🍱 Bayar tempahan pukal ·=>🍱 Pay bulk order ·', 'Boleh terima=>Can accept', '🤲 Sumbang hidangan ini kepada penerima memerlukan=>🤲 Donate this meal to someone in need', 'Belum ada penerima berdaftar berdekatan kedai ini.=>No registered recipients near this shop yet.',
'Selamat hari jadi! 🎂=>Happy birthday! 🎂', 'Disahkan ✓=>Confirmed ✓', 'Menghantar pengesahan…=>Sending confirmation…', 'Terima kasih!=>Thank you!', 'Terima kasih 💖=>Thank you 💖', 'Notification=>Notification',
'Kami tengah carikan rider terdekat untuk anda…=>We\'re finding the nearest rider for you…', 'Kito tengah cari rider paling dekak untuk demo…=>We\'re finding the nearest rider for you…',
'Rider dah terima order anda 🛵=>A rider accepted your order 🛵', 'Rider doh terima order demo 🛵=>A rider accepted your order 🛵', 'Rider ditemui=>Rider found', 'Rider disahkan=>Rider verified', 'Menuju lokasi ambil=>Heading to pickup',
'Rider dah sampai di lokasi ambil=>Rider has arrived at the pickup point', 'Rider dah sampai di lokasi ambil 📍=>Rider has arrived at the pickup point 📍', 'Barang telah diambil=>Items picked up',
'Barang dah diambil, rider menuju ke lokasi anda 📦=>Items picked up, rider is heading to you 📦', 'Barang doh ambik, rider tengah mari 📦=>Items picked up, rider is heading to you 📦', 'Dalam perjalanan=>On the way', 'Dalam perjalanan ke anda=>On the way to you',
'Rider telah tiba=>Rider has arrived', 'Rider dah sampai di lokasi anda=>Rider has arrived at your location', 'Order anda dah sampai! 🎉=>Your order has arrived! 🎉', 'Doh sampai! 🎉=>Arrived! 🎉', 'Doh sampai! Terima kaseh ye 🎉=>Arrived! Thank you 🎉',
'Sampai! Terima kasih sebab percayakan kami 🎉=>Arrived! Thanks for trusting us 🎉', 'Order dibatalkan=>Order cancelled', 'Lokasi rider dikemas kini=>Rider location updated', 'Lokasi tidak terkini=>Location not up to date', 'Nak batal order=>I want to cancel', 'Nak tukar alamat=>I want to change the address',
'Status:=>Status:', 'Kenderaan:=>Vehicle:', 'No. pendaftaran:=>Registration no.:', 'Kelajuan:=>Speed:', 'Kemas kini:=>Updated:', 'Lokasi GPS:=>GPS location:', 'Kod ambil:=>Pickup code:', 'Bayar Rider:=>Pay the rider:',
'Rider akan beri butiran bayaran. Sila bayar selepas barang sampai.=>The rider will share payment details. Please pay after your items arrive.', '📋 Salin no. akaun=>📋 Copy account no.', '💬 WhatsApp=>💬 WhatsApp',
'Kongsi kod ini kepada penerima. Kedai hanya serah parcel dengan kod betul.=>Share this code with the recipient. The shop only hands over the parcel with the right code.', '🔗 Kongsi jejak kepada penerima=>🔗 Share tracking with the recipient',
'Semak barang anda=>Check your items', 'Barang dah sampai pada anda?=>Have your items arrived?', '✅ Dah terima=>✅ Received', '⚠️ Belum terima=>⚠️ Not yet', '✅ Sahkan barang diterima=>✅ Confirm items received',
'Sahkan semua barang diterima dengan betul? Rider akan dibayar balik ikut resit.=>Confirm all items were received correctly? The rider will be reimbursed per the receipt.', '✅ Terima kasih, anda dah sahkan barang diterima.=>✅ Thank you, you confirmed the items were received.',
'⏳ Menunggu Rider membeli & menghantar resit…=>⏳ Waiting for the rider to buy & send the receipt…', '⚠️ Lapor masalah=>⚠️ Report a problem', '⚠️ Laporan anda dah sampai kepada admin.=>⚠️ Your report has reached our team.', 'Terangkan ringkas…=>Describe briefly…',
'Kami akan hubungi anda secepat mungkin.=>We\'ll contact you as soon as possible.', '✏️ Lain-lain…=>✏️ Other…', 'Hantar=>Send', 'Komen (pilihan)=>Comment (optional)', 'Macam mana rider tadi? Pendapat anda bantu rider kami ⭐=>How was your rider? Your feedback helps our riders ⭐',
'Terima kasih! Penilaian anda sangat bermakna untuk rider 💖=>Thank you! Your rating means a lot to the rider 💖', '📷 Bukti hantar=>📷 Proof of delivery', '🔔 Aktifkan notifikasi=>🔔 Turn on notifications',
'📸 Kongsi pengalaman di Komuniti MYRIDERKU=>📸 Share your experience in the MYRIDERKU Community', 'TERIMA KASIH ORANG BAIK=>THANK YOU, KIND SOUL', 'ORANG BAIK=>KIND SOUL', 'Semoga urusan=>May your day',
'Rakan yang mendaftar melalui pautan anda dikira dalam MYRIDERKU Affiliate anda.=>Friends who sign up through your link count toward your MYRIDERKU Affiliate.', 'hanya selepas=>only after', 'penerima=>recipient',
'anda menerima dan menyemak barang. Jangan kongsi lebih awal.=>you receive and check the items. Don\'t share it earlier.',
/* Petunjuk Lokasi & Cari Suara */
'Petunjuk untuk rider=>Directions for the rider', 'Belum ada. Bantu rider jumpa rumah anda lebih cepat.=>None yet. Help the rider find your home faster.', 'Ubah petunjuk=>Edit directions', 'Tambah petunjuk=>Add directions',
'Petunjuk Lokasi Rumah=>Home Directions', 'Rider hanya nampak petunjuk ini selepas menerima pesanan anda, dan hanya bila penghantaran ke rumah ini.=>Riders see these directions only after accepting your order, and only for deliveries to this home.',
'Cth: rumah pagar hijau sebelah surau, lorong kedua selepas kedai runcit=>E.g. house with the green gate next to the surau, second lane after the grocery shop', 'Gambar pintu / pagar (pilihan)=>Photo of door / gate (optional)', 'Buang gambar=>Remove photo',
'Guna lokasi saya sekarang sebagai rumah=>Use my current location as home', 'Simpan petunjuk=>Save directions', 'Lokasi rumah ditetapkan ✓=>Home location set ✓', 'Lokasi rumah belum ditetapkan.=>Home location not set.', 'Lokasi tidak dapat dikesan.=>Location could not be detected.',
'Tetapkan lokasi rumah dahulu.=>Set your home location first.', 'Menyimpan…=>Saving…', 'Gagal menyimpan.=>Failed to save.', 'Gambar terlalu besar.=>Photo is too large.',
'Cari guna suara — tekan dan sebut nama kedai atau makanan=>Voice search — tap and say a shop or food name', 'Sila sebut sekarang=>Please speak now', 'Benarkan mikrofon untuk cari guna suara.=>Allow the microphone to use voice search.', 'Suara tidak dapat dikesan. Cuba lagi.=>Couldn\'t hear you. Try again.',
'Tukar ke Bahasa Melayu=>Tukar ke Bahasa Melayu'];
  var APP = {}; RAW.forEach(function (x) { var i = x.indexOf('=>'); APP[x.slice(0, i)] = x.slice(i + 2); });
  var EN = g.MRKLang.EN; Object.keys(APP).forEach(function (k) { EN[k] = APP[k]; });
  /* Corak dinamik (nombor / nama di tengah ayat). */
  var PAT = [[/^Anda ada (\d+) ganjaran — pilih 🎫 di atas\.$/, 'You have $1 rewards — tap 🎫 above.'], [/^(\d+) kedai$/, '$1 shops'], [/^(\d+) kedai dibuka$/, '$1 shops open'], [/^Hari ini (\d[\d:.]*) pg – (\d[\d:.]*) (?:mlm|ptg)$/, 'Today $1 am – $2 pm'], [/^(\d[\d:.]*) pg – (\d[\d:.]*) (?:mlm|ptg)$/, '$1 am – $2 pm'], [/^(\d+) minit$/, '$1 min'], [/^Kumpulan ini sudah ditutup oleh (.+)$/, 'This group was closed by $1']];
  var PRE = Object.keys(EN).filter(function (k) { return k.length >= 6; }).sort(function (a, b) { return b.length - a.length; });
  function tr(s) {
    var k = String(s).replace(/\s+/g, ' ').trim(); if (!k) return null;
    if (EN[k] != null) return EN[k];
    var em = /^([^A-Za-z0-9‹＋]+?)\s*([A-Za-z‹].*)$/.exec(k); if (em && EN[em[2]] != null) return em[1] + ' ' + EN[em[2]];   /* emoji di depan */
    for (var i = 0; i < PAT.length; i++) if (PAT[i][0].test(k)) return k.replace(PAT[i][0], PAT[i][1]);
    for (var j = 0; j < PRE.length; j++) { var p = PRE[j]; if (k.length > p.length && k.indexOf(p) === 0 && !/[A-Za-z]/.test(k.charAt(p.length))) return EN[p] + k.slice(p.length); }
    return null;
  }
  var SKIP = 'script,style,textarea,[data-noi18n],[contenteditable]';
  function node(n) { if (!n.parentElement || n.parentElement.closest(SKIP)) return; var r = tr(n.nodeValue); if (r != null && r !== n.nodeValue.trim()) n.nodeValue = n.nodeValue.replace(/\S[\s\S]*\S|\S/, r); }
  function attrs(e) { ['placeholder', 'aria-label', 'title', 'alt'].forEach(function (a) { var v = e.getAttribute && e.getAttribute(a); if (v) { var r = tr(v); if (r != null) e.setAttribute(a, r); } }); }
  function walk(root) {
    if (root.nodeType === 3) return node(root); if (root.nodeType !== 1 || root.closest(SKIP)) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n, l = []; while ((n = w.nextNode())) l.push(n); l.forEach(node);
    attrs(root); root.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(attrs);
  }
  var started = false;
  /** Mulakan terjemahan langsung (hanya bila suis AKTIF & bahasa English). */
  function live() {
    if (started || g.MRKLang.lang() !== 'en') return; started = true;
    document.documentElement.lang = 'en'; walk(document.body); var tt = tr(document.title); if (tt) document.title = tt;
    new MutationObserver(function (ms) { ms.forEach(function (m) { if (m.type === 'characterData') node(m.target); else if (m.type === 'attributes') attrs(m.target); else m.addedNodes.forEach(walk); }); })
      .observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'aria-label', 'title'] });
    ['alert', 'confirm', 'prompt'].forEach(function (f) { var o = g[f]; if (o) g[f] = function (m) { var a = [].slice.call(arguments); if (typeof m === 'string') a[0] = tr(m) || m; return o.apply(g, a); }; });
  }
  /** Butang tukar bahasa dalam header app (sebelum butang header sedia ada). */
  function button(header) {
    if (!header || header.querySelector('.lang-app')) return;
    var en = g.MRKLang.lang() === 'en', b = document.createElement('button'); b.type = 'button'; b.className = 'hbtn lang-app'; b.setAttribute('data-noi18n', '');
    b.textContent = en ? 'BM' : 'EN'; b.setAttribute('aria-label', en ? 'Tukar ke Bahasa Melayu' : 'Switch to English'); b.style.marginLeft = 'auto'; b.style.marginRight = '6px';
    b.onclick = function () { var nl = en ? 'ms' : 'en'; try { localStorage.setItem('mrk_lang', nl); } catch (e) {} var u = new URL(location.href); u.searchParams.set('lang', nl); location.href = u.href; };
    var last = header.lastElementChild; header.insertBefore(b, last && last !== header.firstElementChild ? last : null);
  }
  /** Semak suis (cache sesi 10 minit, sama seperti laman utama) → butang + terjemahan. */
  function init() {
    var go = function (f) { if (!f || !f.appDwibahasa) return; button(document.querySelector('header.hd')); live(); };
    try { var c = JSON.parse(sessionStorage.getItem('mrk_ff') || 'null'); if (c && Date.now() - c.at < 600000) return go(c.f); } catch (e) {}
    var V = g.MYRIDERKU_V81; if (!V || !V.featureFlags) return;
    V.featureFlags().then(function (r) { var f = r && r.data && r.data.flags; if (f) try { sessionStorage.setItem('mrk_ff', JSON.stringify({ at: Date.now(), f: f })); } catch (e) {} go(f); }).catch(function () {});
  }
  g.MRKLangApp = { on: function () { return started; }, tr: tr, live: live, button: button, init: init, APP: APP };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
})(window);
