/* ===== TETAPAN FIREBASE =====
   Isi nilai di bawah daripada Firebase Console > Project settings > Your apps (Web).
   Panduan penuh: FIREBASE-SETUP.md                                              */
window.RKB_CFG = {
  /* Alamat API Vercel MYRIDERKU (cth. "https://myriderku-api-xxxx.vercel.app"). Kosong = guna Firebase Cloud Functions.
     Tukar HANYA selepas API baharu lulus /api/health. Rollback: kosongkan semula atau letak alamat lama. */
  apiUrl: "https://myriderku-backend.vercel.app",
  /* Alamat pautan KONGSI kedai sahaja (bukan API, bayaran atau log masuk). Isi "https://kedai.myriderku.com" HANYA selepas domain itu lulus /api/health.
     Kosong = guna apiUrl. */
  kedaiUrl: "https://kedai.myriderku.com",
  firebase: {
    apiKey: "AIzaSyCLe-RqEQ3-KhEEa7HxdaKjUOFkcPr4bFg",
    authDomain: "riderkb-fe7e1.firebaseapp.com",
    databaseURL: "https://riderkb-fe7e1-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "riderkb-fe7e1",
    storageBucket: "riderkb-fe7e1.firebasestorage.app",
    messagingSenderId: "412815286373",
    appId: "1:412815286373:web:1ae9b01be1de978d72668c"
  },
  vapidKey: "",                  // kunci Web Push (Firebase Console > Project settings > Cloud Messaging > Web Push certificates). Kosong = push dimatikan
  appCheckKey: "",                // reCAPTCHA v3 site key untuk Firebase App Check (lihat FIREBASE-SETUP.md). Kosong = tak aktif
  admins: ["mnhzuan@gmail.com"],   // e-mel akaun admin (huruf kecil). Mesti sama dengan dalam rules, dan e-mel mesti DISAHKAN (V32)
  customerInstall: 'hard',        // Customer: wajib melalui pemasangan PWA sebelum meneruskan
  riderMustInstall: true,         // rider wajib pasang app (set false untuk ujian dalam pelayar)
  dropRadiusM: 300,              // rider mesti dalam lingkungan ini (meter) dari lokasi hantar untuk tekan "Dah sampai" / "Hantar selesai"
  confAutoMin: 30,                // minit sebelum order dianggap auto-sah jika customer tak tekan apa-apa
  platformShare: 20,            // % Dana Operasi daripada upah; baki 80% ialah pendapatan rider (admin boleh ubah di Tetapan)
  riderShare: 80,                // keserasian versi lama; dikira sebagai baki selepas Dana Operasi
  vendorMarkup: 10,              // % tambahan atas harga vendor untuk pelanggan (lalai; admin boleh tukar). Vendor terima harga asal
  walletMinCash: 0,               // baki minimum tambahan (RM); satu Wallet Rider, tiada baki negatif
  reviewUrl: "https://g.page/r/CW-FG4feUjmuEAI/review",   // pautan Google Review (kosongkan untuk sorok)
  waNumber: "601139900099"        // WhatsApp rider/pusat, format 60xxxxxxxxx
};
