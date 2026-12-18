/* MYRIDERKU — Caj pemprosesan bayaran dalam talian (Billplz FPX/Kad), keputusan Pengasas 18 Dis 2026:
   "caj untuk semua bayaran billplz" — caj ditanggung PEMBAYAR, bukan MYRIDERKU.

   - Kadar ditetapkan Admin di settings/payments: onlineFeeRm (RM tetap) + onlineFeePct (% amaun). Lalai 0 → tiada caj.
   - Caj ialah baris BERASINGAN di atas amaun asal. Ia TIDAK masuk ke formula komisen (79/19/2), bahagian Vendor,
     wallet atau penyelesaian — semua itu kekal dikira daripada amaun asal.
   - Tunai/COD dan Transfer/QR manual TIDAK dikenakan caj ini. */
'use strict';

const LIMIT_RM = 10, LIMIT_PCT = 5;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };

/** Normalkan konfigurasi (nilai tidak sah / di luar had → dipotong ke had). */
function norm(p) {
  p = p || {};
  return { rm: Math.round(clamp(num(p.onlineFeeRm), 0, LIMIT_RM) * 100) / 100, pct: Math.round(clamp(num(p.onlineFeePct), 0, LIMIT_PCT) * 100) / 100 };
}

/** Caj dalam sen bagi amaun asal baseSen. */
function feeSen(baseSen, c) {
  c = c || { rm: 0, pct: 0 };
  const b = Math.max(0, Math.round(num(baseSen)));
  return Math.max(0, Math.round(Math.round(c.rm * 100) + (b * c.pct) / 100));
}

async function read(db) {
  return norm((await db.ref('settings/payments').once('value')).val());
}

module.exports = { norm, feeSen, read, LIMIT_RM, LIMIT_PCT };
