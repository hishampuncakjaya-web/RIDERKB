/* 🤍 Nada kasih sayang yang sentiasa berubah untuk notifikasi telefon & WhatsApp.
   Setiap mesej ada beberapa versi; satu dipilih secara rawak setiap kali dihantar supaya pengguna tidak bosan.
   Hanya ayat: tiada logik, jumlah wang atau status diubah. */
const TETAP = process.env.FUNCTIONS_EMULATOR === 'true' || !!process.env.FIREBASE_DATABASE_EMULATOR_HOST;   /* ujian emulator: versi pertama (deterministik) */
const pick = (a) => (Array.isArray(a) ? a[TETAP ? 0 : Math.floor(Math.random() * a.length)] : a);
const P = {
  /* Pelanggan — pesanan Rider (hantar barang/tempahan) */
  r_diterima: [['🛵 Rider dalam perjalanan', 'Rider sudah menerima pesanan anda dan sedang menuju ke lokasi ambil 🤍'],
    ['🛵 Rider sudah dijumpai!', 'Pesanan anda di tangan yang baik. Kami kemas kini anda di setiap langkah 🤍'],
    ['🛵 Berita baik!', 'Rider tempatan sedang dalam perjalanan untuk pesanan anda.']],
  r_diambil: [['📦 Barang telah diambil', 'Rider sedang membawa pesanan anda dengan berhati-hati 🤍'],
    ['📦 Dalam perjalanan ke anda', 'Barang sudah diambil. Sekejap lagi sampai, insya-Allah.'],
    ['📦 Hampir sampai!', 'Rider sedang menghantar pesanan anda. Terima kasih kerana menunggu 🤍']],
  r_selesai: [['✅ Pesanan selesai', 'Terima kasih kerana bersama MYRIDERKU 🤍 Sudi nilai Rider anda?'],
    ['✅ Selamat sampai!', 'Semoga urusan anda dipermudahkan 🤲 Penilaian anda sangat bermakna untuk Rider.'],
    ['✅ Siap, terima kasih!', 'Setiap pesanan anda menyokong Rider tempatan 🤍 Nilai perjalanan ini?']],
  r_batal: [['🚫 Pesanan dibatalkan', 'Pesanan anda telah dibatalkan. Maaf atas kesulitan 🙏 Kami sedia membantu bila-bila masa.'],
    ['🚫 Pesanan dibatalkan', 'Maaf, pesanan ini tidak dapat diteruskan 🙏 Tiada apa yang hilang, cuba lagi bila anda bersedia.']],
  /* Pelanggan — pesanan kedai */
  k_diterima: [['👨‍🍳 Kedai sedang menyediakan', 'Pesanan anda diterima dan sedang disediakan dengan teliti 🤍'],
    ['👨‍🍳 Dapur sudah mula!', 'Kedai sedang menyediakan pesanan anda. Kami beritahu bila siap.'],
    ['👨‍🍳 Pesanan diterima', 'Terima kasih kerana menyokong kedai tempatan 🤍 Pesanan anda sedang disediakan.']],
  k_siap: [['✅ Pesanan siap', 'Pesanan anda sudah siap 🤍'], ['✅ Siap dan menunggu', 'Pesanan anda sudah siap. Sekejap lagi dalam perjalanan!']],
  k_ditolak: [['🙏 Maaf, kedai tidak dapat menerima', 'Kedai tidak dapat menerima pesanan ini buat masa ini. Bukan salah anda 🤍 Cuba kedai lain berdekatan?'],
    ['🙏 Mohon maaf', 'Kedai tidak sempat menerima pesanan anda kali ini. Banyak lagi kedai jiran sedia berkhidmat 🤍']],
  k_selesai: [['🎉 Pesanan selesai', 'Terima kasih kerana menyokong kedai tempatan 🤍 Sudi beri penilaian?'],
    ['🎉 Selamat menikmati!', 'Semoga anda suka 🤍 Penilaian anda membantu kedai jiran terus maju.']],
  k_batal: [['🚫 Pesanan dibatalkan', 'Pesanan kedai anda telah dibatalkan. Maaf atas kesulitan 🙏'],
    ['🚫 Pesanan dibatalkan', 'Maaf, pesanan ini tidak dapat diteruskan 🙏 Kami sedia membantu bila-bila masa.']],
  /* Rider & Vendor */
  rider_tawaran: ['🔔 Tawaran pesanan baharu', '🔔 Ada rezeki berhampiran!', '🔔 Job baharu untuk anda'],
  vendor_baru: ['🧾 Pesanan baharu', '🧾 Rezeki masuk!', '🧾 Ada pesanan untuk kedai anda']
};
module.exports = { pick, P, m: (k) => pick(P[k]) };
