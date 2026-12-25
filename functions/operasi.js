/* MYRIDERKU — 🕖 Waktu Operasi & 🚫 Batal Tanpa Rider (kos sifar).
   • Waktu operasi (lalai 7 pagi – 7 malam MYT, Admin boleh ubah di settings/operasi {buka, tutup} jam 0–24):
     di luar waktu, tempahan Rider & pesanan kedai berhantar ditolak dengan mesej jelas; bot WhatsApp maklumkan waktu operasi.
   • Batal auto: pesanan Tempah status 'baru' tanpa Rider melebihi 30 minit → dibatalkan sistem & pelanggan dimaklumkan
     (WhatsApp jika pesanan dari bot). Hanya pesanan BELUM DIBAYAR ONLINE (Tunai / belum bayar) — pesanan yang sudah dibayar
     online TIDAK disentuh (Admin urus bayaran balik di Kewangan). Pesanan kedai tidak disentuh (aliran kedai sendiri).
   • batal(oid, oleh): logik sama seperti customerCancelOrder (status baru/semakan_admin, tiada Rider) — dipakai arahan BATAL WhatsApp.
   TIDAK mengubah komisen, wallet, settlement atau harga. Suis: waktuOperasi (lalai MATI), batalTanpaRider (lalai MATI). */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const MY = 8 * 3600e3, MIN = 60e3;
const TUNGGU = 30 * MIN;

module.exports = (db, deps) => {
  deps = deps || {};
  const feat = deps.feat, nowF = deps.now || Date.now, isAdmin = deps.isAdmin || (() => false);
  const val = async (p) => (await db.ref(p).once('value')).val();
  const jamTxt = (h) => (h === 0 || h === 24 ? '12 tengah malam' : h === 12 ? '12 tengah hari' : (h % 12) + (h < 12 ? ' pagi' : h < 19 ? ' petang' : ' malam'));

  async function jam() {
    const c = (await val('settings/operasi')) || {};
    const b = Number.isInteger(c.buka) && c.buka >= 0 && c.buka < 24 ? c.buka : 7;
    const t = Number.isInteger(c.tutup) && c.tutup > b && c.tutup <= 24 ? c.tutup : 19;
    return { b, t, label: jamTxt(b) + ' – ' + jamTxt(t) };
  }
  /** { on, buka, label } — on:false bila suis MATI (sentiasa buka). */
  async function status() {
    if (!(feat && await feat.isOn('waktuOperasi'))) return { on: false, buka: true };
    const j = await jam(), h = new Date(nowF() + MY).getUTCHours();
    return { on: true, buka: h >= j.b && h < j.t, label: j.label, b: j.b, t: j.t };
  }
  const tutupMsg = (label) => 'MYRIDERKU beroperasi ' + label + ' setiap hari. Sila buat tempahan dalam waktu operasi ya 🙏';
  async function wajibBuka() {
    const s = await status();
    if (s.on && !s.buka) throw new HttpsError('failed-precondition', tutupMsg(s.label));
  }
  async function riderOnline() {
    const r = (await val('riders')) || {};
    return Object.values(r).filter((x) => x && x.approved === true && x.suspended !== true && x.online === true).length;
  }
  const dibayar = (o) => o.paymentStatus === 'paid' || (o.payment && o.payment.status === 'paid');
  const kedai = (o) => !!(o.marketplace || o.vendorUid || o.vorderId || /^Ambil pesanan kedai/.test(String(o.notes || '')));

  /** Batal oleh pelanggan (WhatsApp) atau sistem. Pulangkan 'ok' | 'already' | 'claimed' | 'paid' | 'kedai' | 'not-found'. */
  async function batal(oid, oleh, syarat) {
    let out = 'not-found';
    const tx = await db.ref('orders/' + oid).transaction((o) => {
      if (o === null) { out = 'not-found'; return o; }
      if (o.status === 'batal') { out = 'already'; return; }
      if (kedai(o)) { out = 'kedai'; return; }
      if (o.riderUid || (o.status !== 'baru' && o.status !== 'semakan_admin')) { out = 'claimed'; return; }
      if (dibayar(o)) { out = 'paid'; return; }
      if (syarat && !syarat(o)) { out = 'skip'; return; }
      const t = nowF(); o.status = 'batal'; o.cancelledBy = oleh; o.cancelledAt = t; o.t = Object.assign({}, o.t || {}, { batal: t });
      out = 'ok'; return o;
    });
    if (out === 'ok' && !tx.committed) out = 'claimed';
    if (out === 'ok') await db.ref('adminLogs').push({ type: 'order_batal', orderId: oid, by: oleh, at: nowF() }).catch(() => {});
    return out;
  }

  /** Sapu pesanan Tempah 'baru' tanpa Rider > 30 minit (dipanggil malas, berdikit ≤ sekali / 5 minit, + cron harian). */
  async function sapu(paksa) {
    if (!(feat && await feat.isOn('batalTanpaRider'))) return { off: true };
    const t = nowF();
    if (!paksa) { const g = await db.ref('settings/operasi/sapuAt').transaction((v) => (v && t - v < 5 * MIN ? undefined : t)); if (!g.committed) return { skip: true }; }
    const rows = (await db.ref('orders').orderByChild('status').equalTo('baru').limitToFirst(200).once('value')).val() || {};
    const done = [];
    for (const [id, o] of Object.entries(rows)) {
      if (!o || o.riderUid || kedai(o) || dibayar(o) || !(Number(o.createdAt) > 0) || t - Number(o.createdAt) < TUNGGU) continue;
      const r = await batal(id, 'sistem_tiada_rider', (x) => t - Number(x.createdAt) >= TUNGGU);
      if (r === 'ok') { done.push(id); if (deps.onBatal) await Promise.resolve(deps.onBatal(id)).catch(() => {}); }
    }
    return { ok: true, batal: done };
  }
  const sapuMalas = () => sapu(false).catch(() => null);

  const api = async (req) => {
    const d = (req && req.data) || {}, op = String(d.op || 'status');
    if (op === 'status') { const s = await status(); return Object.assign({ ok: true }, s); }
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    if (op === 'set') {
      const b = Number(d.buka), t = Number(d.tutup);
      if (!Number.isInteger(b) || !Number.isInteger(t) || b < 0 || b > 23 || t <= b || t > 24) throw new HttpsError('invalid-argument', 'Jam tidak sah (0–24, tutup selepas buka).');
      await db.ref('settings/operasi').update({ buka: b, tutup: t, by: req.auth.uid, at: nowF() });
      await db.ref('adminLogs').push({ type: 'waktu_operasi', buka: b, tutup: t, by: req.auth.uid, at: nowF() });
      return Object.assign({ ok: true }, await jam());
    }
    if (op === 'sapu') return sapu(true);
    throw new HttpsError('invalid-argument', 'Operasi tidak dikenali.');
  };

  return { api, status, wajibBuka, tutupMsg, riderOnline, batal, sapu, sapuMalas, jam };
};
