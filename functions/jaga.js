/* 🔧 Jaga Motor Rider (suis jagaMotor) · 💬 Jawapan Pantas Kedai (suis jawapanKedai) · 🌱 Tanpa Plastik (suis tanpaPlastik). Lalai MATI.
   Tiada wang, harga, komisen, wallet atau tambang disentuh.
   - Jaga Motor: jumlah km PENGHANTARAN SEBENAR (pesanan selesai Rider, medan km / K= dalam nota) — perjalanan ke kedai & pulang tidak
     termasuk, jadi angka ini sentiasa di bawah odometer sebenar (dinyatakan kepada Rider). Peringatan bila km sejak servis ≥ selang.
     motor/{uid} = { selang, akhirKm, akhirAt, log/{id}: { at, km, jenis, nota } } (pelayan sahaja).
   - Jawapan Pantas: vfaq/{v} = [{q,a}] maks 8, ditulis Vendor sendiri; dibaca awam melalui op 'lihat'. Tiada AI.
   - Tanpa Plastik: pelanggan pilih semasa pesan (orders.tp = true, dicatat oleh marketplace). Statistik dikira daripada pesanan
     SELESAI sebenar; lencana Hijau ≥ 5. Harga tidak berubah. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const SELANG = [1000, 2000, 3000, 4000, 5000], JENIS = { minyak: 'Tukar minyak hitam', servis: 'Servis penuh', tayar: 'Tayar', brek: 'Brek', rantai: 'Rantai / sproket', lain: 'Lain-lain' };
const ID = /^[A-Za-z0-9_-]{4,128}$/;
const txt = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const kmOf = (o) => { const k = +o.km; if (isFinite(k) && k > 0 && k < 300) return k; const m = /K=([\d.]+)/.exec(String(o.notes || '')); const n = m ? +m[1] : 0; return isFinite(n) && n > 0 && n < 300 ? n : 0; };

module.exports = (db, requireAuth, deps) => {
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = (k) => deps.feat.isOn(k);
  const api = {};

  /* ---------- 🔧 Jaga Motor ---------- */
  const jumlahKm = async (uid) => { const L = (await db.ref('orders').orderByChild('riderUid').equalTo(uid).once('value')).val() || {}; let km = 0, n = 0; for (const o of Object.values(L)) { if (o && o.status === 'selesai') { const k = kmOf(o); if (k) { km += k; n++; } } } return { km: Math.round(km * 10) / 10, n }; };
  api.jagaMotor = async (req) => {
    const uid = requireAuth(req), d = req.data || {}, op = String(d.op || 'status');
    if (!(await on('jagaMotor'))) return { enabled: false };
    const r = await val('riders/' + uid); if (!r || r.approved !== true) throw new HttpsError('permission-denied', 'Untuk Rider yang diluluskan sahaja.');
    const [{ km, n }, m0] = await Promise.all([jumlahKm(uid), val('motor/' + uid)]); const m = m0 || {};
    if (op === 'selang') { const s = +d.selang; if (!SELANG.includes(s)) throw new HttpsError('invalid-argument', 'Selang tidak sah.'); await db.ref('motor/' + uid + '/selang').set(s); m.selang = s; }
    else if (op === 'servis') {
      const j = String(d.jenis || ''); if (!JENIS[j]) throw new HttpsError('invalid-argument', 'Jenis servis tidak sah.');
      const now = Date.now(), up = { ['motor/' + uid + '/log/' + db.ref().push().key]: { at: now, km, jenis: j, nota: txt(d.nota, 80) } };
      if (j === 'minyak' || j === 'servis') { up['motor/' + uid + '/akhirKm'] = km; up['motor/' + uid + '/akhirAt'] = now; m.akhirKm = km; m.akhirAt = now; }
      await db.ref().update(up); m.log = Object.assign({}, m.log, { x: up[Object.keys(up)[0]] });
    } else if (op !== 'status') throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    const selang = m.selang || 3000, sejak = Math.max(0, Math.round((km - (+m.akhirKm || 0)) * 10) / 10);
    const log = Object.values(m.log || {}).sort((a, b) => b.at - a.at).slice(0, 10).map((x) => ({ at: x.at, km: x.km, jenis: JENIS[x.jenis] || x.jenis, nota: x.nota || '' }));
    return { enabled: true, km, pesanan: n, selang, sejak, baki: Math.round((selang - sejak) * 10) / 10, perlu: sejak >= selang, hampir: sejak >= selang * 0.9, akhirAt: m.akhirAt || null, adaRekod: !!m.akhirAt, log, jenis: JENIS, selangPilihan: SELANG };
  };

  /* ---------- 💬 Jawapan Pantas Kedai ---------- */
  api.jawapanKedai = async (req) => {
    const d = req.data || {}, op = String(d.op || 'lihat');
    if (!(await on('jawapanKedai'))) return { enabled: false };
    if (op === 'lihat') { const v = String(d.v || ''); if (!ID.test(v)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.'); const L = (await val('vfaq/' + v)) || []; return { enabled: true, senarai: (Array.isArray(L) ? L : Object.values(L)).filter((x) => x && x.q && x.a).slice(0, 8) }; }
    const uid = requireAuth(req); const v = await val('vendors/' + uid); if (!v || v.approved !== true) throw new HttpsError('permission-denied', 'Untuk Vendor yang diluluskan sahaja.');
    if (op === 'saya') { const L = (await val('vfaq/' + uid)) || []; return { enabled: true, senarai: Array.isArray(L) ? L : Object.values(L), cadangan: ['Adakah makanan halal?', 'Buka pukul berapa?', 'Ada tempat letak kereta?', 'Boleh kurangkan pedas?', 'Terima tempahan majlis?'] }; }
    if (op === 'simpan') {
      const L = (Array.isArray(d.senarai) ? d.senarai : []).slice(0, 8).map((x) => ({ q: txt(x && x.q, 80), a: txt(x && x.a, 300) })).filter((x) => x.q.length >= 3 && x.a.length >= 1);
      if (L.some((x) => /https?:|www\.|wa\.me|\b0\d{8,10}\b|\+?60\d{8,10}/i.test(x.q + ' ' + x.a))) throw new HttpsError('invalid-argument', 'Jangan letak pautan atau nombor telefon dalam jawapan — pelanggan boleh chat dalam app.');
      await db.ref('vfaq/' + uid).set(L.length ? L : null); return { enabled: true, ok: true, senarai: L };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };

  /* ---------- 🌱 Tanpa Plastik ---------- */
  api.tanpaPlastik = async (req) => {
    const uid = requireAuth(req);
    if (!(await on('tanpaPlastik'))) return { enabled: false };
    const L = (await db.ref('orders').orderByChild('customerUid').equalTo(uid).limitToLast(500).once('value')).val() || {};
    const n = Object.values(L).filter((o) => o && o.tp === true && o.status === 'selesai').length;
    return { enabled: true, n, hijau: n >= 5, perlu: Math.max(0, 5 - n) };
  };
  api._ = { kmOf };
  return api;
};
