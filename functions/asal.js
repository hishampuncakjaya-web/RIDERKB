/* 🔗 Alamat app yang SEDANG digunakan pengguna (myriderku.com atau alamat lama riderkb-fe7e1.web.app).
   Log masuk disimpan berasingan bagi setiap alamat; pautan yang dihantar mesti kembali ke alamat yang sama supaya pengguna tidak diminta log masuk semula.
   Hanya alamat rasmi diterima: nilai lain diabaikan (elak pautan palsu). */
'use strict';
const SAH = /^https:\/\/((www\.)?myriderku\.com|riderkb-fe7e1\.(web\.app|firebaseapp\.com))$/;
const sah = (o) => (typeof o === 'string' && SAH.test(o) ? o : null);
/** Daripada permintaan callable (pengepala Origin yang ditetapkan pelayar). */
const daripada = (req) => { const h = (req && req.rawRequest && req.rawRequest.headers) || {}; return sah(String(h.origin || '').toLowerCase()); };
module.exports = { sah, daripada };
