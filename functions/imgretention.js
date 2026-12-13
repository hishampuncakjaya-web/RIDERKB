/* MYRIDERKU — TEMPOH SIMPAN GAMBAR (arahan Pengasas: "gambar tidak penting simpan sekejap sahaja … supaya semuanya
   percuma sementara belum naik taraf Firebase").
   Dasar (boleh diubah Admin, dalam had MIN..MAX):
     stori         : 24 jam (sedia ada, social-daily.js)
     siaran        : gambar siaran Komuniti dibuang selepas N hari (lalai 30) — TEKS, suka & komen KEKAL
     ulasan        : gambar ulasan pesanan dibuang selepas N hari (lalai 90) — teks & bintang KEKAL
     bukti         : bukti ambil/hantar Rider (proofs, proofsP) dibuang N hari selepas pesanan SELESAI/BATAL (lalai 30).
                     Pesanan masih aktif TIDAK disentuh. Rekod masa bukti (orders/{id}/pickPhoto, dropPhoto) kekal.
   PENTING (tidak dibuang): gambar produk, sampul kedai, QR DuitNow, resit bayaran, pengumuman Admin.
   KESELAMATAN DATA:
   - Lalai MATI. Dihidupkan Admin dengan pengesahan bertaip "AKTIF"; setiap perubahan dilog (adminLogs).
   - "Semak" (dryRun) menyenaraikan apa yang akan dibuang tanpa memadam apa-apa.
   - Had setiap larian (LIMIT) supaya tiada pemadaman besar sekaligus. Ringkasan setiap larian: imgRet/runs.
   - Senarai kunci dibaca secara shallow (tiada muat turun gambar). Tiada rakaman kewangan/pesanan dipadam.
   Larian: jadual harian (imgRetention), atau automatik paling kerap setiap 6 jam bila Komuniti digunakan. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const { shallowKeys } = require('./lib/shallow');

const DAY = 864e5, EVERY = 6 * 3600e3, LIMIT = 300;
const DEF = { siaran: 30, ulasan: 90, bukti: 30 };
const MIN = { siaran: 3, ulasan: 14, bukti: 14 }, MAX = { siaran: 365, ulasan: 730, bukti: 365 };
const ENDED = ['selesai', 'batal', 'ditolak'];
const endAt = (o) => { const t = o.t || {}; return Number(t.selesai || t.batal || t.ditolak || o.completedAt || o.cancelledAt || o.updatedAt || o.createdAt || 0); };

module.exports = function (db, isAdmin, dropCld) {
  const val = async (p) => (await db.ref(p).once('value')).val();
  async function conf() {
    const c = (await val('settings/imgRetention')) || {};
    const days = {}; for (const k of Object.keys(DEF)) { const n = Math.round(Number((c.days || {})[k])); days[k] = n >= MIN[k] && n <= MAX[k] ? n : DEF[k]; }
    return { on: c.on === true, days, by: c.by || null, at: c.at || null };
  }

  /** Satu larian. dry=true → tiada pemadaman. */
  async function run(now, dry, by) {
    const c = await conf(), out = { at: now, dry: !!dry, by: by || 'jadual', siaran: 0, ulasan: 0, bukti: 0, buktiP: 0, kept: 0, items: [] };
    let budget = LIMIT;
    // 1) Gambar siaran & ulasan Komuniti (Base64 lama di social/media + salinan Cloudinary social/mediaCld)
    const pids = [...new Set([...(await shallowKeys(db, 'social/media')), ...(await shallowKeys(db, 'social/mediaCld'))])];
    for (const pid of pids) {
      if (budget <= 0) break;
      const p = await val('social/posts/' + pid);
      if (p && (p.kind === 'pengumuman' || p.r === 'admin')) { out.kept++; continue; }
      const cat = p && p.kind === 'ulasan' ? 'ulasan' : 'siaran';
      if (p && now - Number(p.at || 0) < c.days[cat] * DAY) continue;
      budget--; out[cat]++; if (out.items.length < 50) out.items.push({ t: cat, id: pid, at: p ? p.at : null });
      if (dry) continue;
      await dropCld('social/mediaCld/' + pid);
      const up = { ['social/media/' + pid]: null, ['social/mediaCld/' + pid]: null };
      if (p) Object.assign(up, { ['social/posts/' + pid + '/img']: false, ['social/posts/' + pid + '/imgExp']: now });
      await db.ref().update(up);
    }
    // 2) Bukti Rider — hanya pesanan yang telah TAMAT melebihi tempoh
    for (const [node, key] of [['proofs', 'bukti'], ['proofsP', 'buktiP']]) {
      for (const id of await shallowKeys(db, node)) {
        if (budget <= 0) break;
        const o = await val('orders/' + id);
        if (o && !ENDED.includes(o.status)) continue;                       // pesanan aktif: jangan sentuh
        if (o && now - endAt(o) < c.days.bukti * DAY) continue;
        budget--; out[key]++; if (out.items.length < 50) out.items.push({ t: key, id, at: o ? endAt(o) : null });
        if (!dry) await db.ref(node + '/' + id).remove();
      }
    }
    out.more = budget <= 0;
    if (!dry) await db.ref('imgRet/runs').push(Object.assign({}, out, { items: null }));
    return out;
  }

  const api = {};
  /** Dipanggil oleh jadual harian. */
  api.scheduled = async () => { const c = await conf(); if (!c.on) return { skipped: 'mati' }; return run(Date.now(), false, 'jadual'); };
  /** Automatik ringan (paling kerap setiap 6 jam) — tiada cron tambahan diperlukan. */
  api.maybe = async () => {
    const c = await conf(); if (!c.on) return;
    let go = false; const now = Date.now();
    await db.ref('imgRet/lastRun').transaction((t) => { go = false; if (t && now - t < EVERY) return; go = true; return now; });
    if (go) await run(now, false, 'auto');
  };
  /** Admin: get | set {on, days, confirm} | dry | run */
  api.admin = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = req.data || {}, op = String(d.op || 'get'), by = req.auth.uid;
    if (op === 'set') {
      const cur = await conf(), next = { on: cur.on, days: Object.assign({}, cur.days) };
      if (d.days && typeof d.days === 'object') for (const k of Object.keys(DEF)) if (d.days[k] != null) {
        const n = Math.round(Number(d.days[k]));
        if (!(n >= MIN[k] && n <= MAX[k])) throw new HttpsError('invalid-argument', 'Tempoh ' + k + ' mesti ' + MIN[k] + '–' + MAX[k] + ' hari.');
        next.days[k] = n;
      }
      if (typeof d.on === 'boolean' && d.on !== cur.on) {
        if (d.on && d.confirm !== 'AKTIF') throw new HttpsError('failed-precondition', 'Taip AKTIF untuk mengesahkan. Gambar melebihi tempoh akan dibuang secara kekal.');
        if (!d.on && d.confirm !== 'HENTI') throw new HttpsError('failed-precondition', 'Taip HENTI untuk mengesahkan.');
        next.on = d.on;
      }
      await db.ref('settings/imgRetention').set({ on: next.on, days: next.days, by, at: Date.now() });
      await db.ref('adminLogs').push({ type: 'img_retention', from: cur, to: next, by, at: Date.now() });
    }
    if (op === 'dry') return { ok: true, conf: await conf(), result: await run(Date.now(), true, by) };
    if (op === 'run') { const c = await conf(); if (!c.on) throw new HttpsError('failed-precondition', 'Hidupkan Tempoh Simpan Gambar dahulu.'); const r = await run(Date.now(), false, by); return { ok: true, conf: c, result: r }; }
    const runs = Object.values((await db.ref('imgRet/runs').orderByKey().limitToLast(5).once('value')).val() || {}).reverse();
    return { ok: true, conf: await conf(), defaults: DEF, min: MIN, max: MAX, runs };
  };
  return api;
};
module.exports.DEF = DEF;
