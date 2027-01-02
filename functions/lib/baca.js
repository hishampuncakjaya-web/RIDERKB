/* MYRIDERKU — 📖 Bacaan pesanan yang jimat (baca sahaja; tiada wang digerakkan).
   Dahulu beberapa fungsi memuat turun SEMUA pesanan sejak hari pertama setiap kali dipanggil. Di sini hanya yang diperlukan dibaca:
     belumFinal  → semua tempahan yang belum muktamad, apa-apa umur, termasuk status kosong atau tidak dikenali;
     pesanan     → belumFinal + yang dicipta sejak `sejak` + tempahan lama yang diingat;
     kedai       → pesanan kedai sejak `sejak` + pesanan kedai lama yang diingat.
   "Diingat" = penjaga/lama: kes lama yang masih perlukan perhatian. Ditulis oleh imbasan PENUH Penjaga setiap hari.
   Jika ingatan itu tiada atau sudah basi, `segar` memulangkan null dan pemanggil membaca semuanya seperti dahulu (selamat, cuma lambat). */
'use strict';
const { shallowKeys } = require('./shallow');
const DAY = 864e5, HARI = 60, BASI = 36 * 3600e3, INGAT = 57 * DAY;   // INGAT < HARI supaya tiada jurang antara dua imbasan penuh
const FINAL = ['batal', 'dibatalkan', 'ditolak', 'selesai', 'tolak'];   // MESTI ikut susunan abjad (dijadikan sempadan julat)
const isi = async (q) => (await q.once('value')).val() || {};

async function belumFinal(db) {
  const q = () => db.ref('orders').orderByChild('status'), julat = [q().endBefore(FINAL[0])];
  FINAL.forEach((f, i) => julat.push(i + 1 < FINAL.length ? q().startAfter(f).endBefore(FINAL[i + 1]) : q().startAfter(f)));
  return Object.assign({}, ...(await Promise.all(julat.map(isi))));
}
async function segar(db, now) {
  const m = (await db.ref('penjaga/lama').once('value')).val();
  return m && now - (+m.at || 0) < BASI ? { o: Object.keys(m.o || {}), v: m.v || {} } : null;
}
async function pesanan(db, sejak, ingat) {
  const [a, b, c] = await Promise.all([belumFinal(db), isi(db.ref('orders').orderByChild('createdAt').startAt(sejak)),
    Promise.all(((ingat || {}).o || []).map(async (id) => [id, (await db.ref('orders/' + id).once('value')).val()]))]);
  return Object.assign({}, a, b, Object.fromEntries(c.filter((x) => x[1])));
}
async function kedai(db, sejak, ingat) {
  const lama = (ingat || {}).v || {}, out = {};
  await Promise.all((await shallowKeys(db, 'vorders')).map(async (v) => {
    const [a, b] = await Promise.all([isi(db.ref('vorders/' + v).orderByChild('createdAt').startAt(sejak)),
      Promise.all(Object.keys(lama[v] || {}).map(async (id) => [id, (await db.ref('vorders/' + v + '/' + id).once('value')).val()]))]);
    const x = Object.assign({}, a, Object.fromEntries(b.filter((y) => y[1]))); if (Object.keys(x).length) out[v] = x;
  }));
  return out;
}
/** Kes lama yang imbasan pantas tidak akan jumpa sendiri (tulen; daripada bacaan penuh). */
function lama(orders, vorders, now) {
  const had = now - INGAT, o = {}, v = {};
  for (const [id, x] of Object.entries(orders)) if (x && typeof x === 'object' && !(+x.createdAt >= had) && ((x.settleHold && !x.settlement) || x.kunciOp || (x.settlement && +x.settlement.at >= now - (HARI + 2) * DAY))) o[id] = true;
  for (const [u, L] of Object.entries(vorders)) for (const [id, x] of Object.entries(L || {})) if (x && typeof x === 'object' && !(+x.createdAt >= had) && !FINAL.includes(x.status)) (v[u] = v[u] || {})[id] = true;
  return { at: now, o, v };
}
module.exports = { belumFinal, segar, pesanan, kedai, lama, HARI, FINAL };
