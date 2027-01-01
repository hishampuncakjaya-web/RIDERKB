/* 💬 Jawapan bot WhatsApp: Hook → Problem → Agitate → Relatable → Solution → CTA (arahan Pengasas).
   Fakta (Solution) dan pautan (CTA) kekal di wabot.js; fail ini hanya menyimpan Hook dan kisah, bergilir setiap kali.
   Tiada harga, janji masa atau dakwaan. J: { kunci: [ [Hook...], [Problem + Agitate + Relatable...] ] } */
const J = {
  sapa: [['Ada barang yang perlu sampai, tetapi masa tak cukup?', 'Hari ini sibuk ya BOSS?', 'Ada urusan hantar yang tertangguh?'],
    ['Bila semua datang serentak, hal kecil pun tertangguh dan kita makin penat. Semua orang pernah lalui 🤍', 'Nak keluar sekejap pun susah, dan akhirnya barang tak sampai juga. Ramai yang begitu 🤍', 'Meredah jalan untuk satu barang memang memenatkan, dan masa dengan keluarga pun hilang. Kita semua faham 🤍']],
  umum: [['Baik BOSS, kami di sini 😊', 'Terima kasih atas mesej, BOSS 😊', 'Ya BOSS, kami dengar 😊'],
    ['Bila urusan bertimbun, penghantaran mudah tertangguh. Semua orang pernah 🤍', 'Hal kecil yang ditangguh boleh jadi beban nanti. Ramai yang begitu 🤍']],
  vendor: [['Masakan atau produk BOSS patut dikenali lebih ramai orang 🏪', 'Nak kedai BOSS lebih mudah dicapai pelanggan? 🏪'],
    ['Pelanggan berdekatan kadang-kadang tak sempat datang, lalu membeli di tempat lain. Ramai peniaga melaluinya 🤍', 'Penat menyediakan jualan, tetapi pelanggan tak nampak. Memang terkilan, dan setiap peniaga pernah bermula begitu 🤍']],
  rider: [['Nak bekerja ikut masa sendiri, BOSS? 🛵', 'Sudah bersedia untuk menjadi Rider MYRIDERKU? 🛵'],
    ['Mencari kerja yang sesuai dengan masa keluarga memang tak mudah, dan menunggu lama pun meresahkan. Ramai yang melaluinya 🤍', 'Langkah pertama selalu terasa berat, dan kalau ditangguh, ia terus tertangguh. Semua Rider pernah bermula dari kosong 🤍']],
  masa: [['Risau barang lambat sampai, BOSS?', 'Nak tahu bila barang akan sampai?'],
    ['Menunggu tanpa khabar memang buat hati tak senang dan kerja lain pun terganggu. Kita semua pernah 🤍', 'Tak tahu Rider di mana, kita asyik menjenguk ke luar. Semua orang pernah begitu 🤍']],
  caj: [['Bagus BOSS bertanya dahulu 👍', 'Nak tahu caj sebelum tempah? Memang patut 👍'],
    ['Tak siapa suka terkejut dengan caj pada saat akhir. Hati pun jadi serba salah, dan kita semua pernah 🤍', 'Bila caj tak jelas, kita ragu dan urusan terus tertangguh. Wajar BOSS berhati-hati 🤍']],
  bayar: [['Nak cara bayar yang mudah, BOSS?', 'Tak pasti nak bayar macam mana?'],
    ['Kadang-kadang tunai tak cukup, dan urusan pun terhenti di pintu. Ramai yang pernah 🤍', 'Hal bayaran memang buat kita berhati-hati, sebab tersilap memang merisaukan. Wajar sangat 🤍']],
  kawasan: [['Risau kawasan BOSS tak dapat dihantar?', 'Nak pastikan kawasan BOSS ada dalam liputan?'],
    ['Dah sediakan barang, tiba-tiba tak boleh dihantar. Memang membazir masa, dan sesiapa pun akan kecewa 🤍', 'Meneka jarak hanya buat kita ragu dan tertangguh. Ramai yang bertanya soalan sama 🤍']],
  pos: [['Nak hantar barang ke negeri lain, BOSS? 📦', 'Ada barang untuk orang jauh, BOSS? 📦'],
    ['Nak ke kaunter kena keluar dan beratur, dan bila sibuk ia terus tertangguh. Ramai yang begitu 🤍', 'Barang dah siap dibungkus, tetapi tak sempat keluar. Orang di sana pun menunggu, dan kita semua pernah 🤍']],
  cara: [['Baru pertama kali guna, BOSS? Kami tunjukkan 😊', 'Mudah je BOSS, kami bimbing satu-satu 😊'],
    ['Benda baharu selalu nampak susah, lalu kita tangguhkan. Semua orang pernah rasa begitu 🤍', 'Tersilap langkah buat kita malas nak cuba lagi. Bukan salah BOSS, semua orang belajar perlahan-lahan 🤍']],
  ambil: [['Satu langkah lagi BOSS 😊', 'Bagus, separuh jalan sudah siap 😊'],
    ['Alamat yang kurang tepat boleh buat Rider tersesat dan BOSS menunggu lama. Semua orang pernah 🤍', 'Kalau berhenti di sini, barang belum dapat bergerak. Biasa terjadi bila sibuk 🤍']],
  siap: [['Tempahan BOSS hampir siap 🎉', 'Tinggal satu tekan lagi, BOSS 🎉'],
    ['Pautan mudah tenggelam antara mesej lain, dan barang pun tertinggal. Ramai yang pernah 🤍', 'Kalau ditangguh, kita mudah terlupa dan kelam-kabut kemudian. Kita semua begitu 🤍']],
  penting: [['Baik BOSS, perkara BOSS penting bagi kami 🤍', 'Terima kasih kerana memberitahu kami, BOSS 🤍'],
    ['Urusan yang tergantung memang merisaukan. Sesiapa pun akan rasa begitu.', 'Menunggu jawapan memang meletihkan, dan kami faham perasaan itu.']],
  fail: [['📎 Terima kasih BOSS, kami dah terima 😊', '📎 Sudah sampai kepada kami, BOSS 😊'],
    ['Hantar gambar, kemudian tak pasti ada yang melihat. Memang buat kita risau, dan semua orang pernah 🤍']],
  tutup: [['Kami rehat sekejap, BOSS 🌙', 'Maaf BOSS, Rider kami sedang berehat 🌙'],
    ['Perlu cepat, tetapi kami belum bertugas. Memang mengecewakan, dan kami faham 🤍', 'Urusan tertangguh memang tak selesa. Rider kami pun ada keluarga yang menunggu 🤍']],
  ulang: [['Laluan biasa lagi, BOSS? 🔁', 'Selamat kembali BOSS 🔁'],
    ['Isi alamat yang sama berulang kali memang leceh, dan mudah tersilap. Kita semua pernah 🤍']],
  ulangtiada: [['Nak ulang tempahan, BOSS? 😊'], ['Kami cari, tetapi rekodnya belum ada. Maaf buat BOSS tertunggu, perkara ini biasa untuk kali pertama 🤍']],
  menu: [['Dah terbayang nak makan apa, BOSS? 😋', 'Jom tengok menu, BOSS 😋'],
    ['Lapar, tetapi tak sempat keluar. Akhirnya makan pun tertangguh, dan kita semua pernah 🤍', 'Lama berfikir nak makan apa, waktu makan pun habis. Ramai yang begitu 🤍']],
  menutiada: [['Teringin sangat dengan kedai itu ya, BOSS?'], ['Dah terbayang rasanya, tiba-tiba tak jumpa. Memang terkilan, dan sesiapa pun begitu 🤍']],
  jemput: [['BOSS memang baik hati 🤝', 'Terima kasih sebab ingat kedai kesayangan BOSS 🤝'],
    ['Kedai yang bagus kadang-kadang tak dikenali, dan lama-lama boleh tenggelam. Kita semua ada kedai kesayangan 🤍']],
  jemputada: [['Berita gembira BOSS 😊'], ['Ramai yang teringin, tetapi tak tahu kedai itu sudah boleh dipesan, lalu terlepas. Bukan BOSS seorang 🤍']],
  jadual: [['Rancangan berubah, BOSS? Tak mengapa 🕒'], ['Masa yang tak sesuai boleh buat BOSS terkejar-kejar. Semua orang pernah 🤍']],
  batal: [['Tak mengapa BOSS, kami faham 🤍', 'Baik BOSS, kami dengar 🤍'],
    ['Rancangan kadang-kadang berubah, dan hati pun serba salah. Kita semua pernah.', 'Bila keadaan tak mengizinkan, urusan pun terganggu. Bukan salah BOSS.']],
  jejak: [['Tempahan BOSS sudah selamat bersama kami 🎉'], ['Selepas menempah, hati masih tertanya-tanya sampai ke mana. Kita semua begitu 🤍']],
  ron: [['Selamat bertugas, wira jalanan 🛵', 'Semoga hari ini dipermudahkan 🛵'],
    ['Job boleh terlepas bila telefon senyap, dan rezeki pun berlalu. Setiap Rider pernah 🤍']],
  roff: [['Rehat secukupnya ya 👋', 'Terima kasih atas khidmat hari ini 👋'], ['Badan yang letih mudah hilang tumpuan di jalan. Setiap Rider ada hari begitu 🤍']],
  kyc: [['Satu langkah lagi untuk menjadi Rider 🛵'], ['Menunggu semakan memang mendebarkan, dan kadang-kadang rasa nak berhenti. Semua Rider pernah melaluinya 🤍']],
  kycingat: [['Sikit lagi untuk menjadi Rider 🛵', 'Kami masih menunggu anda 🤍', 'Tempat anda masih ada di sini 🌤️'], ['Hari yang sibuk mudah buat kita terlupa, dan permohonan separuh siap belum boleh kami semak. Ramai Rider pernah begini, bukan salah anda.', 'Borang yang panjang memang memenatkan. Selagi belum dihantar, kami belum boleh membantu anda ke langkah seterusnya. Ramai yang melaluinya juga 🤍']],
  kyctiada: [['Jangan risau, mudah dibetulkan 🤍'], ['Kod kadang-kadang sudah bertukar, dan permohonan pun tersekat. Ramai yang mengalaminya, bukan salah anda.']]
};
const AKHIR = {};
function gilir(id, a) { let i = Math.floor(Math.random() * a.length); if (a.length > 1 && i === AKHIR[id]) i = (i + 1) % a.length; AKHIR[id] = i; return a[i]; }
const hook = (k) => gilir(k + 'h', J[k][0]), kisah = (k) => gilir(k + 'k', J[k][1]);
const HAD = 1000;   // mesej berbutang lokasi dihadkan Meta kepada 1024 aksara
/** Susun enam langkah. Jika terlalu panjang, kisah digugurkan dahulu supaya fakta dan CTA tidak terpotong. */
function susun(k, fakta, cta) {
  const h = hook(k), a = [h, kisah(k), fakta, cta].filter(Boolean).join('\n\n');
  return a.length <= HAD ? a : [h, fakta, cta].filter(Boolean).join('\n\n');
}
module.exports = { J, hook, kisah, susun, HAD };
