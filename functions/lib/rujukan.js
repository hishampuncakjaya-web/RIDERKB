/* MYRIDERKU — Satu rujukan bank hanya boleh mengesahkan SATU bayaran masuk (anti-penipuan resit berulang).
   paymentRefSah/{rujukan}/{kunci} = masa. Pelayan sahaja. Pengecualian (satu pindahan untuk dua pesanan) perlukan sebab bertulis Admin. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const { tx } = require('./tx');
const norm = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 40);

/** lama(k): adakah kunci lain itu sudah disahkan dengan rujukan ini sebelum nod paymentRefSah wujud? */
async function tuntut(db, rujukan, kunci, sebab, lama) {
  const r = norm(rujukan); if (r.length < 4) throw new HttpsError('invalid-argument', 'Isi rujukan transaksi bank (sekurang-kurangnya 4 huruf/nombor).');
  const izin = String(sebab || '').trim().length >= 8; let lain = [], baru = false;
  if (!izin && lama) for (const k of Object.keys((await db.ref('paymentRefs/' + r).once('value')).val() || {})) if (k !== kunci && await lama(k)) lain.push(k);
  if (!lain.length) await tx(db.ref('paymentRefSah/' + r), (c) => {
    lain = Object.keys(c || {}).filter((k) => k !== kunci); baru = false;
    if (lain.length && !izin) return;
    lain = []; if (c && c[kunci]) return; baru = true;
    return Object.assign({}, c, { [kunci]: Date.now() });
  });
  if (lain.length) throw new HttpsError('already-exists', 'RUJUKAN SUDAH DIGUNAKAN untuk mengesahkan ' + lain.slice(0, 3).join(', ') + '. Semak akaun bank dahulu. Jika satu pindahan memang untuk beberapa pesanan, sahkan semula dengan sebab.');
  return { baru, lepas: async () => { if (baru) await db.ref('paymentRefSah/' + r + '/' + kunci).remove(); } };
}
module.exports = { tuntut, norm };
