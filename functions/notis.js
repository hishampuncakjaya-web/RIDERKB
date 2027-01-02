/* 🔔 Notifikasi telefon lengkap: Hook → Problem → Agitate → Relatable → Solution → CTA (arahan Pengasas).
   Tajuk asal = HOOK, isi asal = SOLUTION (fakta sebenar, tidak diubah). Modul ini hanya menambah
   satu kisah pendek (Problem, Agitate, Relatable) sebelum fakta dan satu CTA selepasnya, bergilir setiap kali.
   Hanya ayat: tiada jumlah wang, status, penerima atau pautan diubah.
   Perkara segera, wang dan penolakan (DAHULU): fakta diletakkan di baris PERTAMA, kisah selepasnya, supaya selamat dan jelas dibaca sekilas.
   Tidak ditambah: ayat orang lain (chat, komen Komuniti, Hebahan Admin, Siaran Kedai), Tanya Kedai (sudah lengkap), doa hari jadi, amaran Admin. */
const { pick } = require('./lembut');
const HAD = 320;   // aksara; jika melebihi, isi asal dihantar tanpa kisah supaya fakta tidak terpotong
const R = {   // [ [Problem + Agitate + Relatable...], [CTA...] ]
  o_diterima: [['Menunggu tanpa khabar memang buat kita tertanya-tanya. Semua orang pernah rasa.', 'Tak tahu Rider di mana, nak buat kerja lain pun serba salah. Kita semua pernah begitu.'], ['Tekan untuk jejak 👉', 'Lihat perjalanannya 👉']],
  o_diambil: [['Risau barang lambat atau tersalah arah? Wajar, kita semua begitu.', 'Kalau tiada orang di lokasi, penghantaran boleh tertangguh. Ramai yang pernah terlepas.'], ['Tekan untuk jejak 👉', 'Ikuti sampai ke pintu 👉']],
  o_selesai: [['Rider jarang tahu sama ada usahanya dihargai, dan penat pun terasa sia-sia. Kita semua suka dihargai.', 'Bila sibuk, ucapan terima kasih mudah terlupa. Ramai yang begitu.'], ['Tekan di sini 👉', 'Sebentar saja 👉']],
  o_jadual: [['Hal penting mudah terlupa bila sibuk, dan akhirnya kelam-kabut. Semua orang pernah.', 'Mencari Rider pada saat akhir memang mendebarkan. Kita semua pernah lalui.'], ['Tekan untuk semak butiran 👉']],
  batal: [['Rancangan yang berubah memang mengecewakan, dan masa anda pun terganggu. Bukan salah anda.', 'Dah menunggu, tiba-tiba tak jadi. Sesiapa pun akan terkilan.'], ['Tekan untuk lihat butiran 👉']],
  k_diterima: [['Lapar sambil menunggu tanpa khabar memang menyeksakan. Kita semua pernah.', 'Dah pesan, tetapi risau kedai tak perasan? Ramai yang rasa begitu.'], ['Tekan untuk lihat status 👉']],
  k_siap: [['Makanan paling sedap semasa masih segar, dan rugi kalau terbiar. Kita semua tahu rasanya.', 'Bila asyik dengan kerja, pesanan mudah terlupa. Semua orang pernah.'], ['Tekan untuk lihat pesanan 👉']],
  k_ditolak: [['Dah terbayang menunya, tiba-tiba tak dapat. Sesiapa pun akan terkilan.', 'Perut dah lapar, masa pun berjalan. Kita faham rasanya.'], ['Tekan untuk lihat 👉']],
  k_selesai: [['Kedai kecil susah dikenali tanpa cerita pelanggan, dan lama-lama boleh tenggelam. Kita semua ada kedai kesayangan.', 'Bila dah kenyang, penilaian mudah terlupa. Ramai yang begitu.'], ['Tekan di sini 👉']],
  v_baru: [['Bila sibuk, pesanan mudah terlepas dan pelanggan pula tertunggu. Semua peniaga pernah lalui.', 'Kalau lambat dijawab, pelanggan mungkin mencari kedai lain. Biasa berlaku bila dapur sibuk.'], ['Tekan untuk terima 👉', 'Buka pesanan 👉']],
  v_jadual: [['Bila pesanan datang serentak, bahan boleh tak cukup dan kita pun kelam-kabut. Semua peniaga pernah.'], ['Tekan untuk bersedia awal 👉']],
  troli: [['Bila sibuk, makan pun tertangguh. Akhirnya perut juga yang merana, dan kita semua pernah.', 'Dah pilih elok-elok, tiba-tiba terganggu. Sayang kalau kena cari semula. Ramai yang begitu.'], ['Sambung di sini 👉', 'Tekan untuk teruskan 👉']],
  buka: [['Teringin, tetapi kedai tutup. Bila dah buka, kita pula terlupa. Semua orang pernah.', 'Penat menunggu, takut terlepas lagi. Kita semua faham rasa itu.'], ['Lihat menu 👉', 'Tekan untuk pesan 👉']],
  flash: [['Nak makan sedap, bajet pula terhad. Bila tawaran tamat, baru teringat. Kita semua pernah terlepas.', 'Selalu nampak tawaran bila dah habis? Rasa rugi, dan ramai yang rasa begitu.'], ['Lihat tawaran 👉', 'Tekan sebelum tamat 👉']],
  ulang: [['Setiap kali kena ingat dan pilih semula, akhirnya terlupa makan. Ramai yang begitu.', 'Hari sibuk buat kita lupa pesan awal. Semua orang pernah.'], ['Semak dan pesan 👉']],
  pelan: [['Nak makan apa hari ini? Lama berfikir, waktu makan pun habis. Kita semua pernah.', 'Pelan makan mudah tergendala bila sibuk. Ramai yang begitu.'], ['Lihat menu 👉']],
  rindu: [['Hari yang sibuk buat kita jauh dari kedai kesayangan, dan kedai pun sunyi. Kita semua pernah begitu.', 'Dah lama tak bertemu. Rasa yang dirindui pun makin jauh, dan ramai yang rasa sama.'], ['Singgah sekejap 👉', 'Lihat menu 👉']],
  cop: [['Ganjaran kecil selalu terlupa, dan akhirnya terlepas begitu saja. Kita semua pernah.'], ['Lihat Kad Cop 👉']],
  lg_ok: [['Pagi yang sibuk buat kita terlupa pesan, dan hari pun bermula dengan lapar. Semua orang pernah.'], ['Semak pesanan esok 👉']],
  lg_gagal: [['Kalau tak disedari, esok mungkin tiada pesanan menunggu. Perkara begini boleh berlaku kepada sesiapa.'], ['Tekan untuk semak 👉']],
  lewat: [['Menunggu lebih lama daripada dijanjikan memang mengecewakan, dan masa anda berharga. Sesiapa pun akan rasa begitu.'], ['Lihat kredit anda 👉']],
  duta: [['Berkongsi kadang-kadang terasa seperti tiada yang peduli, dan kita mudah berhenti. Ramai yang pernah rasa begitu.', 'Usaha kecil jarang nampak hasilnya pada awal, lalu ramai yang berputus asa. Anda tidak keseorangan.'], ['Lihat kemajuan anda 👉', 'Teruskan di sini 👉']],
  pintas: [['Sekejap saja kita berehat, kedudukan pun berubah. Kalau dibiarkan, jaraknya makin jauh. Semua peserta pernah lalui.'], ['Bangkit semula 👉', 'Lihat kedudukan 👉']],
  laporan: [['Bila sibuk melayan pelanggan, angka kedai jarang disemak dan peluang pun terlepas. Semua peniaga begitu.'], ['Lihat laporan penuh 👉']],
  bb_ok: [['Selalu nampak tawaran bila dah tamat? Rasa rugi, dan kita semua pernah.'], ['Pesan sekarang 👉']],
  bb_v: [['Pesanan ramai boleh buat dapur kelam-kabut kalau stok tak cukup. Semua peniaga pernah.'], ['Semak stok 👉']],
  menang: [['Hadiah yang lambat dituntut boleh luput, dan sayang sekali. Ramai yang terlupa bila sibuk.'], ['Tuntut di sini 👉']],
  eb_ok: [['Hadiah yang tersimpan tak dapat menggembirakan sesiapa. Bila sibuk, kita semua mudah tertangguh.'], ['Kongsi sekarang 👉']],
  eb_terima: [['Sayang yang tak diucap kadang-kadang tak pernah sampai. Kita semua begitu, tetapi hari ini anda berjaya.'], ['Lihat e-baucar 👉']],
  grup: [['Pesan ramai-ramai mudah tertinggal seorang, dan akhirnya ada yang tak makan. Setiap group pernah lalui.'], ['Lihat pesanan bersama 👉']],
  grow: [['Dulu nak pesan dari sini memang belum boleh, dan rindu pun disimpan saja. Ramai yang rasa sama.'], ['Lihat kedainya 👉']],
  lulus: [['Menunggu semakan memang mendebarkan, dan ada masa rasa nak berputus asa. Setiap orang yang berjaya pernah melaluinya.'], ['Mula di sini 👉']],
  betulkan: [['Satu maklumat yang kurang boleh melambatkan semuanya. Ramai yang mengalaminya, dan ia mudah dibetulkan.'], ['Teruskan di sini 👉']],
  super: [['Layanan yang baik jarang dipuji, dan penat pun disimpan sendiri. Setiap peniaga faham.'], ['Lihat lencana 👉']],
  ingat: [['Tarikh begini mudah terlupa bila sibuk. Bila terlepas, urusan jadi lebih susah, dan semua orang pernah.', 'Urusan kecil yang tertangguh boleh jadi beban nanti. Kita semua pernah begitu.'], ['Tekan untuk semak 👉']],
  pagi: [['Hari yang lambat bermula, peluang awal pun terlepas. Kita semua ada pagi yang berat.'], ['Buka app 👉']],
  video: [['Penat menghasilkan video, tetapi tak pasti ada yang melihat. Ramai pembikin rasa begitu.'], ['Lihat video anda 👉']],
  foto_ok: [['Pintu diketuk orang yang tak dikenali, sesiapa pun ragu. Kita semua begitu, dan kini mereka lebih tenang.'], ['Buka app 👉']],
  tt_siap: [['Selagi belum pasti sampai, hati memang tak tenang. Kita semua begitu, dan sekarang boleh lega.'], ['Lihat butiran 👉']],
  /* Fakta dahulu */
  foto_semula: [['Tanpa foto, pelanggan belum dapat mengenali anda. Perkara begini biasa berlaku, dan bukan salah anda.'], ['Ambil foto baharu 👉']],
  wd_ok: [['Menunggu duit hasil penat sendiri memang mendebarkan. Kita semua pernah rasa.'], ['Lihat butiran 👉']],
  tt_tiba: [['Parcel yang lama menunggu boleh melambatkan urusan penerima. Ramai yang terlupa berkongsi kod bila sibuk.'], ['Kongsi kod ambil 👉', 'Lihat butiran 👉']],
  offer: [['Tawaran yang terlepas tak berulang, dan semua Rider pernah alami. Berhenti di tempat selamat dahulu ya.', 'Job berlalu bila telefon tak disemak. Setiap Rider pernah. Utamakan keselamatan anda dahulu.'], ['Lihat tawaran 👉']],
  r_tunggu: [['Pelanggan masih menunggu, dan rezeki pun boleh berlalu. Setiap Rider pernah terlepas. Berhenti di tempat selamat dahulu ya.'], ['Buka app 👉']],
  tiba: [['Kalau tiada orang menyambut, barang pun tertangguh. Ramai yang tak perasan bila sibuk.'], ['Tekan untuk jejak 👉']],
  r_batal: [['Dah bersedia, tiba-tiba tak jadi, dan masa anda terganggu. Setiap Rider pernah. Bukan salah anda.'], ['Lihat job lain 👉']],
  v_batal: [['Bahan dah disediakan, tiba-tiba tak jadi. Memang terkilan, dan setiap peniaga pernah.'], ['Semak pesanan 👉']],
  tolak: [['Memang terkilan bila belum berjaya, dan mudah rasa nak berhenti. Ramai yang berjaya pernah bermula semula.'], ['Tekan untuk semak 👉']],
  cb_ingat: [['Tarikh begini mudah terlupa bila sibuk, dan tinggallah rasa terkilan. Kita semua pernah.'], ['Buka cabutan 👉']],
  cb_urus: [['Peserta menunggu dan hati penganjur pun berdebar. Setiap penganjur pernah merasainya.'], ['Lihat cabutan 👉']],
  wang: [['Urusan wang memang buat kita risau selagi belum jelas. Sesiapa pun begitu.'], ['Semak butiran 👉']],
  borong: [['Harga yang tak disemak boleh melambatkan stok kedai. Semua peniaga pernah tersepit.'], ['Lihat sebut harga 👉']],
  cadangan: [['Bersuara tanpa jawapan memang mengecewakan. Kita semua mahu didengari.'], ['Lihat jawapan 👉']],
  pos: [['Menunggu bungkusan tanpa khabar memang mendebarkan. Kita semua pernah.'], ['Lihat pesanan 👉']],
  lencana: [['Usaha kecil jarang diraikan, dan lama-lama kita sendiri terlupa. Ramai yang begitu.'], ['Lihat lencana 👉']],
  lambat: [['Menunggu tanpa jawapan memang meletihkan, dan sesiapa pun akan risau. Bukan salah anda.'], ['Buka app 👉']],
  urusan: [['Bila sibuk, berita penting mudah terlepas dan urusan pun tertangguh. Kita semua pernah.'], ['Tekan untuk semak 👉']]
};
const DAHULU = /^(foto_semula|wd_ok|tt_tiba|offer|r_tunggu|tiba|r_batal|v_batal|batal|tolak|betulkan|cb_ingat|cb_urus|wang|borong|cadangan|pos|lencana|lambat|urusan|lewat|menang)$/;
const ORANG = /^(kom|sup|siaran|pasar|heb|tanya|adm)[-_]/;   // ayat orang lain / Admin / sudah lengkap
const OK = /diluluskan|disahkan|Anda kini|kini Titik Ambil/i, TOLAK = /ditolak|disekat|tidak diluluskan|perlu cuba semula|^Status /i;
/* Jenis: msg.k (jelas) didahulukan; selain itu ikut tag yang sudah sedia ada. null = jangan tambah apa-apa. */
function jenis(m) {
  if (m.k !== undefined) return R[m.k] ? m.k : null;
  const g = String(m.tag || ''), t = String(m.title || '');
  if (/^🏅 Lencana baharu/.test(t)) return 'lencana';
  if (g !== 'pasar-adm' && ORANG.test(g) || /ujian/i.test(t)) return null;
  if (TOLAK.test(t)) return 'tolak';
  if (g === 'foto') return /diluluskan/.test(t) ? 'foto_ok' : 'foto_semula';
  if (g === 'wd') return /dihantar/.test(t) ? 'wd_ok' : 'wang';
  if (/^titik-/.test(g)) return /telah diambil/.test(t) ? 'tt_siap' : 'tt_tiba';
  if (/^offer-/.test(g)) return 'offer';
  if (/^ptr-/.test(g)) return 'r_tunggu';
  if (/^cbi-/.test(g)) return 'cb_ingat';
  if (/^cbo-/.test(g)) return 'cb_urus';
  if (/^cbp-/.test(g)) return 'wang';
  if (/^cad-/.test(g)) return 'cadangan';
  if (/dipos$/.test(t)) return 'pos';
  if (/^✅ Pra-pesanan disahkan/.test(t)) return 'k_diterima';
  if (/^MYRIDERKU: /.test(t)) return 'lambat';
  if (g === 'borong' && /Sebut harga/.test(t)) return 'borong';
  if (/^troli-/.test(g)) return 'troli';
  if (/^buka_/.test(g)) return 'buka';
  if (/^flash-/.test(g)) return 'flash';
  if (/^ulang-/.test(g)) return 'ulang';
  if (g === 'rindu') return 'rindu';
  if (/^cop_/.test(g)) return 'cop';
  if (/^lg-/.test(g)) return /esok dibuat/.test(t) ? 'lg_ok' : 'lg_gagal';
  if (/^tm-/.test(g)) return 'lewat';
  if (g === 'duta-overtaken' || /^raja-/.test(g)) return 'pintas';
  if (/^duta-/.test(g)) return 'duta';
  if (/^laporan-/.test(g)) return 'laporan';
  if (/^jadual-/.test(g)) return 'v_jadual';
  if (/^bb-/.test(g)) return /^👥/.test(t) ? 'bb_v' : 'bb_ok';
  if (/^cb-/.test(g)) return /menang/i.test(t) ? 'menang' : null;
  if (/^eb-/.test(g)) return /aktif/.test(t) ? 'eb_ok' : /telah diterima/.test(t) ? 'eb_terima' : null;
  if (/^grup-/.test(g)) return 'grup';
  if (/^grow-/.test(g)) return 'grow';
  if (g === 'super-gerai') return 'super';
  if (g === 'ingat-lahir') return null;   // hari jadi: doa sahaja, tiada masalah untuk diceritakan
  if (/^ingat-/.test(g)) return 'ingat';
  if (g === 'pagi') return 'pagi';
  if (g === 'kyc-remind' || (g === 'kyc' && /dibetulkan/.test(t))) return 'betulkan';
  if (g === 'affvideo') return 'video';
  if (/^(kyc|akademi|borong|servis|titik|ejen)$/.test(g) && (OK.test(t) || /lulus/i.test(t))) return 'lulus';
  return g ? null : 'urusan';
}
/** Kembalikan salinan mesej dengan isi enam langkah. Tidak pernah membuang atau memotong fakta asal. */
function lengkap(m) {
  const j = m && jenis(m); if (!j) return m;
  const fakta = String(m.body || '').trim(), k = pick(R[j][0]), isi = (DAHULU.test(j) ? [fakta, k, pick(R[j][1])] : [k, fakta, pick(R[j][1])]).filter(Boolean).join('\n');
  return isi.length > HAD ? m : Object.assign({}, m, { body: isi });
}
/** Kisah yang sama untuk mesej WhatsApp (panggilan BOSS). */
const kisahWa = (j) => pick(R[j][0]).replace(/\banda\b/gi, 'BOSS');
module.exports = { kisahWa, DAHULU, lengkap, jenis, R, HAD };
