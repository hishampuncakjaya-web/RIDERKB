/* MYRIDERKU — 🔐 Kunci per pesanan (menggantikan transaksi pada akar database).
   Dahulu: satu transaksi pada "/" memuat turun SELURUH database setiap kali Rider tekan Ambil / Selesai.
   Kini   : hanya orders/{id} (penentu muktamad) dan riders/{uid} disentuh.

   Dua nod tidak boleh ditulis dalam satu transaksi, jadi pelepasan baki direkod dahulu bersama perubahan status:
     orders/{id}/kunciOp/{op} = { u: uid Rider, a: sen }        ← ditulis SEKALI GUS dengan status pesanan
   kemudian dikenakan pada riders/{uid}.walletReserved dalam transaksi yang turut menyimpan tanda
     riders/{uid}/kunciTanda  = '{"<orderId>:<op>":masa}'       ← teks (bukan objek) supaya Rules boleh menguncinya terus
   Jika sambungan terputus di tengah jalan: baki kekal DIKUNCI (selamat), dan flush() menyambungnya tepat sekali.
   Tiada formula, kadar atau baki wallet (wallet) diubah di sini; hanya jumlah yang ditahan (walletReserved). */
'use strict';
const { tx } = require('./tx');
const SEJAM = 3600e3;
const sen = (n) => Math.round((Number(n) || 0) * 100);
const baca = (t) => { try { const x = JSON.parse(t || '{}'); return x && typeof x === 'object' ? x : {}; } catch (_) { return {}; } };

/** Kenakan satu pelepasan tepat sekali. */
async function kena(db, id, op, x) {
  const rRef = db.ref('riders/' + x.u), key = id + ':' + op, opRef = db.ref('orders/' + id + '/kunciOp/' + op);
  /* Tanda lama dibuang hanya selepas catatan pada pesanannya disahkan sudah tiada (jadi mustahil dikenakan semula). */
  const lama = [];
  for (const [k, t] of Object.entries(baca((await rRef.child('kunciTanda').once('value')).val()))) {
    if (Date.now() - Number(t) < SEJAM) continue;
    const i = k.lastIndexOf(':');
    if (!(await db.ref('orders/' + k.slice(0, i) + '/kunciOp/' + k.slice(i + 1)).once('value')).exists()) lama.push(k);
  }
  if (!(await opRef.once('value')).exists()) return;                  // sudah disiapkan oleh panggilan lain
  const t = await tx(rRef, (r) => {
    if (r === null) return r;                                 // cache kosong / Rider tiada: tiada apa untuk dilepaskan
    const m = baca(r.kunciTanda);
    if (m[key]) return r;
    for (const k of lama) delete m[k];
    r.walletReserved = Math.max(0, sen(r.walletReserved) - Number(x.a || 0)) / 100;
    m[key] = Date.now(); r.kunciTanda = JSON.stringify(m);
    return r;
  });
  if (!t.committed) throw new Error('kunciOp tidak dapat dikenakan: ' + key);
  await opRef.remove();
}

/** Siapkan semua pelepasan yang tertunda untuk pesanan ini. Selamat diulang. Pulangkan true jika tiada lagi yang tertunda. */
async function flush(db, id) {
  for (let n = 0; n < 3; n++) {
    try {
      const ops = (await db.ref('orders/' + id + '/kunciOp').once('value')).val() || {};
      for (const [op, x] of Object.entries(ops)) if (x && x.u) await kena(db, id, op, x);
      return true;
    } catch (e) { console.error('kunci flush', id, n, e && e.message); await new Promise((ok) => setTimeout(ok, 200 * (n + 1))); }
  }
  return false;                                               // kekal dalam orders/{id}/kunciOp; Penjaga mengulanginya
}

/** Ubah SATU pesanan secara atomik. f(o, now, lepas) pulangkan sebab gagal (teks) atau null jika berjaya.
    lepas(rm) mencatat pelepasan baki Rider yang memegang kunci pesanan ini. Pulangkan { sebab, order }. */
async function ubah(db, id, f) {
  const now = Date.now(); let sebab = 'not-found', siap = false;
  const t = await tx(db.ref('orders/' + id), (o) => {
    sebab = 'not-found'; siap = false;
    if (o === null) return o;
    let n = 0;
    sebab = f(o, now, (rm) => { if (sen(rm) > 0) o.kunciOp = Object.assign({}, o.kunciOp || {}, { [now + '_' + (++n)]: { u: o.walletReservedBy, a: sen(rm) } }); }) || null;
    if (sebab) return;
    siap = true; return o;
  });
  if (!t.committed || !siap) return { sebab: sebab || 'gagal', order: null };
  const order = t.snapshot.val();
  if (order && order.kunciOp) { await flush(db, id); delete order.kunciOp; }
  return { sebab: null, order };
}

/** Lepaskan SELURUH kunci pesanan ini (sekali sahaja). Dipanggil di dalam f(). Pulangkan jumlah RM yang dilepaskan. */
function lepasSemua(o, now, lepas) {
  if (!o.walletReservedBy || o.walletReservationReleased) return 0;
  const k = sen(o.walletReservedAmount != null ? o.walletReservedAmount : o.need) / 100;
  lepas(k); o.walletReservationReleased = true; o.walletReservationReleasedAt = now;
  return k;
}

/** Tandakan pesanan kedai sebagai batal selepas pesanan penghantaran muktamad dibatalkan. Selamat diulang. */
async function batalKedai(db, v, oid, sebab, now) {
  const FINAL = ['selesai', 'batal', 'dibatalkan', 'tolak', 'ditolak']; let out = null;
  await tx(db.ref('vorders/' + v + '/' + oid), (x) => {
    out = x; if (x === null || FINAL.includes(x.status)) return x;
    x.status = 'batal'; x.reason = sebab; x.stk = false; x.t = Object.assign({}, x.t || {}, { batal: now }); return x;
  });
  return out;
}
module.exports = { ubah, flush, lepasSemua, batalKedai };
