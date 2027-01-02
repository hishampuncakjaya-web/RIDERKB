/* MYRIDERKU — 🕖 Waktu Operasi & 🚫 Batal Tanpa Rider (kos sifar).
   • Waktu operasi (lalai 7 pagi – 7 malam MYT, Admin boleh ubah di settings/operasi {buka, tutup} jam 0–24):
     di luar waktu, tempahan Rider & pesanan kedai berhantar ditolak dengan mesej jelas; bot WhatsApp maklumkan waktu operasi.
   • Batal auto: pesanan Tempah status 'baru' tanpa Rider melebihi 30 minit → dibatalkan sistem & pelanggan dimaklumkan
     (WhatsApp jika pesanan dari bot). Hanya pesanan BELUM DIBAYAR ONLINE (Tunai / belum bayar) — pesanan yang sudah dibayar
     online TIDAK disentuh (Admin urus bayaran balik di Kewangan). Pesanan kedai tidak disentuh (aliran kedai sendiri).
   • batal(oid, oleh): logik sama seperti customerCancelOrder (status baru/semakan_admin, tiada Rider) — dipakai arahan BATAL WhatsApp.
   TIDAK mengubah komisen, wallet, settlement atau harga. Minit ke-15: amaran Admin (WhatsApp pemilik + push) & tawaran semula kepada Rider. Had batal pilihan Admin 30/60/90 minit (lalai 60),
   Admin boleh Lanjutkan 30 minit / Batal sekarang (kad 🚨 Pesanan Tanpa Rider). Suis: waktuOperasi (lalai HIDUP — arahan Pengasas), batalTanpaRider (lalai MATI). */
'use strict';
const { sekali } = require('./lib/tx');
const { HttpsError } = require('firebase-functions/v2/https');
const MY = 8 * 3600e3, MIN = 60e3;
const AMARAN = 15 * MIN, HADS = [30, 60, 90], AWALS = [5, 10, 15];   // amaran Admin minit ke-15; panggil Rider pada minit 5/10/15 (lalai 5); had batal 30/60/90 (lalai 60)

module.exports = (db, deps) => {
  deps = deps || {};
  const feat = deps.feat, nowF = deps.now || Date.now, isAdmin = deps.isAdmin || (() => false);
  const val = async (p) => (await db.ref(p).once('value')).val();
  const jamTxt = (h) => (h === 0 || h === 24 ? '12 tengah malam' : h === 12 ? '12 tengah hari' : (h % 12) + (h < 12 ? ' pagi' : h < 19 ? ' petang' : ' malam'));

  async function jam() {
    const c = (await val('settings/operasi')) || {};
    const b = Number.isInteger(c.buka) && c.buka >= 0 && c.buka < 24 ? c.buka : 7;
    const t = Number.isInteger(c.tutup) && c.tutup > b && c.tutup <= 24 ? c.tutup : 19;
    const had = HADS.includes(c.had) ? c.had : 60, awal = AWALS.includes(c.awal) ? c.awal : 5;
    return { b, t, had, awal, label: jamTxt(b) + ' – ' + jamTxt(t) };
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
    const r = (await db.ref('riders').orderByChild('online').equalTo(true).once('value')).val() || {};
    return Object.values(r).filter((x) => x && x.approved === true && x.suspended !== true && x.online === true).length;
  }
  const dibayar = (o) => o.paymentStatus === 'paid' || (o.payment && o.payment.status === 'paid');
  const kedai = (o) => !!(o.marketplace || o.vendorUid || o.vorderId || /^Ambil pesanan kedai/.test(String(o.notes || '')));

  /** Batal oleh pelanggan (WhatsApp) atau sistem. Pulangkan 'ok' | 'already' | 'claimed' | 'paid' | 'kedai' | 'not-found'. */
  async function batal(oid, oleh, syarat) {
    let out = 'not-found';
    const J = oleh === 'sistem_tiada_rider' ? await jam() : null, hMyt = (ts) => new Date(Number(ts) + 8 * 3600e3).getUTCHours();
    const tx = await sekali(db.ref('orders/' + oid), (o) => {
      if (o === null) { out = 'not-found'; return o; }
      if (o.status === 'batal') { out = 'already'; return; }
      if (kedai(o)) { out = 'kedai'; return; }
      if (o.riderUid || (o.status !== 'baru' && o.status !== 'semakan_admin' && o.status !== 'jadual')) { out = 'claimed'; return; }
      if (dibayar(o)) { out = 'paid'; return; }
      if (syarat && !syarat(o)) { out = 'skip'; return; }
      const t = nowF(); o.status = 'batal'; o.cancelledBy = oleh; o.cancelledAt = t; o.t = Object.assign({}, o.t || {}, { batal: t });
      if (J) { const h = hMyt(o.createdAt || t); o.batalSebab = h >= J.b && h < J.t ? 'rider_sibuk' : 'luar_waktu'; o.batalJam = J.label; }   // untuk mesej maaf yang lembut & tepat
      out = 'ok'; return o;
    });
    if (out === 'ok' && !tx.committed) out = 'claimed';
    if (out === 'ok') await db.ref('adminLogs').push({ type: 'order_batal', orderId: oid, by: oleh, at: nowF() }).catch(() => {});
    return out;
  }

  /** Sapu pesanan Tempah 'baru' tanpa Rider (dipanggil malas ≤ sekali / 5 minit + cron harian):
      minit ke-15 → amaran Admin + tawaran semula kepada Rider (sekali); melepasi had (30/60/90, lalai 60; boleh dilanjutkan Admin) → batal + maklum pelanggan. */
  async function sapu(paksa) {
    if (!(feat && await feat.isOn('batalTanpaRider'))) return { off: true };
    const t = nowF();
    if (!paksa) { const g = await db.ref('settings/operasi/sapuAt').transaction((v) => (v && t - v < 2 * MIN ? undefined : t)); if (!g.committed) return { skip: true }; }
    const { had, awal } = await jam(), HAD = had * MIN;
    const rows = (await db.ref('orders').orderByChild('status').equalTo('baru').limitToFirst(200).once('value')).val() || {};
    const lanjut = (await val('operasi/lanjut')) || {};
    const done = [], amar = [];
    for (const [id, o] of Object.entries(rows)) {
      if (!o || o.riderUid || kedai(o) || !(Number(o.createdAt) > 0)) continue;
      const umur = t - Number(o.createdAt);
      if (umur >= awal * MIN && deps.tawarSemula) {   // 🛵 panggil Rider (sekali setiap pesanan)
        const w = await db.ref('operasi/tawar/' + id).transaction((v) => (v ? undefined : t));
        if (w.committed) await Promise.resolve(deps.tawarSemula(id, o)).catch(() => {});
      }
      if (umur >= AMARAN) {
        const a = await db.ref('operasi/amaran/' + id).transaction((v) => (v ? undefined : t));
        if (a.committed) { amar.push(id); if (deps.amaranAdmin) await Promise.resolve(deps.amaranAdmin(id, o, Math.round(umur / MIN))).catch(() => {}); }
      }
      if (dibayar(o)) continue;   // dibayar online: tidak dibatal auto (Admin urus bayaran balik)
      const hadO = Math.max(HAD, Number(lanjut[id] || 0) - Number(o.createdAt));
      if (umur < hadO) continue;
      const r = await batal(id, 'sistem_tiada_rider', (x) => t - Number(x.createdAt) >= hadO);
      if (r === 'ok') { done.push(id);
        await db.ref('operasi/log').push({ id, ref: String(o.ref || id).slice(0, 40), at: t, minit: Math.round(umur / MIN), sebab: 'Tiada Rider' });
        if (deps.onBatal) await Promise.resolve(deps.onBatal(id)).catch(() => {});
        if (deps.amaranAdmin) await Promise.resolve(deps.amaranAdmin(id, o, Math.round(umur / MIN), true)).catch(() => {}); }
    }
    return { ok: true, batal: done, amaran: amar };
  }
  const sapuMalas = async () => { if (deps.sebelum) await Promise.resolve().then(deps.sebelum).catch(() => null); return sapu(false).catch(() => null); };   // 📅 aktifkan tempahan berjadual dahulu

  const api = async (req) => {
    const d = (req && req.data) || {}, op = String(d.op || 'status');
    if (op === 'status') { await sapuMalas(); const s = await status(); return Object.assign({ ok: true }, s); }   // halaman jejak ping setiap 2 minit → sapuan tepat
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    if (op === 'set') {
      const b = Number(d.buka), t = Number(d.tutup);
      if (!Number.isInteger(b) || !Number.isInteger(t) || b < 0 || b > 23 || t <= b || t > 24) throw new HttpsError('invalid-argument', 'Jam tidak sah (0–24, tutup selepas buka).');
      await db.ref('settings/operasi').update({ buka: b, tutup: t, by: req.auth.uid, at: nowF() });
      await db.ref('adminLogs').push({ type: 'waktu_operasi', buka: b, tutup: t, by: req.auth.uid, at: nowF() });
      return Object.assign({ ok: true }, await jam());
    }
    if (op === 'sapu') return sapu(true);
    if (op === 'awal') {
      const h = Number(d.awal); if (!AWALS.includes(h)) throw new HttpsError('invalid-argument', 'Pilih 5, 10 atau 15 minit.');
      await db.ref('settings/operasi/awal').set(h); await db.ref('adminLogs').push({ type: 'awal_panggil_rider', awal: h, by: req.auth.uid, at: nowF() });
      return Object.assign({ ok: true }, await jam());
    }
    if (op === 'radius') {   // 📏 jarak carian Rider pertama (tiada Rider dalam jarak → dibesarkan ke 15 km)
      const r = Number(d.radius); if (![3, 5, 7, 10, 15].includes(r)) throw new HttpsError('invalid-argument', 'Pilih 3, 5, 7, 10 atau 15 km.');
      await db.ref('settings/operasi/radius').set(r); await db.ref('adminLogs').push({ type: 'radius_rider', radius: r, by: req.auth.uid, at: nowF() });
      return { ok: true, radius: r };
    }
    if (op === 'had') {
      const h = Number(d.had); if (!HADS.includes(h)) throw new HttpsError('invalid-argument', 'Pilih 30, 60 atau 90 minit.');
      await db.ref('settings/operasi/had').set(h); await db.ref('adminLogs').push({ type: 'had_tanpa_rider', had: h, by: req.auth.uid, at: nowF() });
      return Object.assign({ ok: true }, await jam());
    }
    const oid = String(d.id || '').replace(/[.#$/[\]]/g, '').slice(0, 128);
    if (op === 'senarai') {   // 🚨 Pesanan Tanpa Rider: menunggu + sejarah batal auto
      const t = nowF(), { had } = await jam(), lj = (await val('operasi/lanjut')) || {}, am = (await val('operasi/amaran')) || {};
      const rows = (await db.ref('orders').orderByChild('status').equalTo('baru').limitToFirst(200).once('value')).val() || {};
      const tunggu = Object.entries(rows).filter(([, o]) => o && !o.riderUid && !kedai(o) && Number(o.createdAt) > 0).map(([id, o]) => {
        const hadAt = Math.max(Number(o.createdAt) + had * MIN, Number(lj[id] || 0));
        return { id, ref: String(o.ref || id).slice(0, 40), minit: Math.round((t - Number(o.createdAt)) / MIN), pay: String(o.pay || ''), dibayar: dibayar(o),
          ambil: String((o.pick && o.pick.addr) || '').slice(0, 80), hantar: String((o.drop && o.drop.addr) || '').slice(0, 80), km: Number(o.km || 0),
          amaran: !!am[id], batalDalam: dibayar(o) ? null : Math.max(0, Math.round((hadAt - t) / MIN)) };
      }).sort((a, b) => b.minit - a.minit);
      const log = Object.values((await db.ref('operasi/log').limitToLast(30).once('value')).val() || {}).sort((a, b) => b.at - a.at);
      return { ok: true, had, awal: (await jam()).awal, radius: [3, 5, 7, 10, 15].includes(+(await val('settings/operasi/radius'))) ? +(await val('settings/operasi/radius')) : 15, online: await riderOnline(), bertugas: deps.bertugas ? await deps.bertugas() : null, tunggu, log };
    }
    if (op === 'lanjut') {
      const o = await val('orders/' + oid); if (!o || o.status !== 'baru' || o.riderUid) throw new HttpsError('failed-precondition', 'Pesanan tiada / sudah diterima.');
      const { had } = await jam(), cur = Math.max(Number(o.createdAt) + had * MIN, Number((await val('operasi/lanjut/' + oid)) || 0), nowF());
      await db.ref('operasi/lanjut/' + oid).set(cur + 30 * MIN); await db.ref('adminLogs').push({ type: 'lanjut_tanpa_rider', orderId: oid, by: req.auth.uid, at: nowF() });
      return { ok: true, sehingga: cur + 30 * MIN };
    }
    if (op === 'batal') {
      const r = await batal(oid, 'admin');
      if (r === 'ok') { await db.ref('operasi/log').push({ id: oid, ref: oid, at: nowF(), sebab: 'Dibatal Admin' }); if (deps.onBatal) await Promise.resolve(deps.onBatal(oid)).catch(() => {}); }
      if (!['ok', 'already'].includes(r)) throw new HttpsError('failed-precondition', { claimed: 'Rider sudah menerima pesanan ini.', paid: 'Pesanan dibayar online — batal & bayaran balik di Kewangan.', kedai: 'Pesanan kedai — urus di halaman kedai.' }[r] || 'Pesanan tidak ditemui.');
      return { ok: true };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak dikenali.');
  };

  return { api, status, wajibBuka, tutupMsg, riderOnline, batal, sapu, sapuMalas, jam };
};
