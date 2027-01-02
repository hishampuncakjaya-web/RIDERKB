/* MYRIDERKU — Kos gerbang bayaran dan pindahan bank.
   KEPUTUSAN PENGASAS (Jan 2027): semua caj berkaitan MYRIDERKU dan gerbang bayaran DITANGGUNG OLEH MYRIDERKU dan direkod
   sebagai perbelanjaan. Pelanggan membayar tepat jumlah pesanan; Rider, Vendor dan Affiliate menerima penuh amaun pengeluaran.
   (Menggantikan keputusan 18 Dis 2026 yang mengenakan caj kepada pembayar.)

   - settings/payments.onlineFeeRm + onlineFeePct = KADAR KOS SEBENAR Billplz yang ditetapkan Admin → lejar 'gateway_cost'.
   - settings/payments.withdrawFee = kos pindahan bank setiap pengeluaran → lejar 'withdraw_cost'.
   - Kos tidak menyentuh formula 79/19/2, wallet atau penyelesaian. Tanpa kadar (0), tiada kos direkod. */
'use strict';

const LIMIT_RM = 10, LIMIT_PCT = 5;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };

/** Normalkan konfigurasi (nilai tidak sah / di luar had → dipotong ke had). */
function norm(p) {
  p = p || {};
  return { rm: Math.round(clamp(num(p.onlineFeeRm), 0, LIMIT_RM) * 100) / 100, pct: Math.round(clamp(num(p.onlineFeePct), 0, LIMIT_PCT) * 100) / 100 };
}

/** Kos gerbang dalam sen bagi amaun baseSen. */
function kosSen(baseSen, c) {
  c = c || { rm: 0, pct: 0 };
  const b = Math.max(0, Math.round(num(baseSen)));
  return Math.max(0, Math.round(Math.round(c.rm * 100) + (b * c.pct) / 100));
}
/** Kos pindahan bank bagi satu pengeluaran (sen). */
const kosKeluar = (p) => Math.round(clamp(num((p || {}).withdrawFee), 0, LIMIT_RM) * 100);

async function read(db) {
  return norm((await db.ref('settings/payments').once('value')).val());
}

module.exports = { norm, kosSen, kosKeluar, read, LIMIT_RM, LIMIT_PCT };
