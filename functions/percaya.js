/* MYRIDERKU — 🛡️ Skor Kepercayaan Pelanggan (kos sifar, berasaskan bukti, adil kepada semua pihak).
   Tujuan: melindungi Rider & Vendor daripada pesanan Tunai yang tidak diambil/dibayar, TANPA menghukum pelanggan jujur.
   - Rider boleh LAPOR pelanggan hanya untuk job miliknya yang sudah diambil, selepas menanda "Sampai di lokasi hantar"
     sekurang-kurangnya 5 minit (bukti masa direkod pelayan). Satu laporan setiap pesanan.
   - Laporan TIDAK memberi kesan sehingga Pasukan Pengesahan MENGESAHKANNYA (Admin). Laporan ditolak tiada kesan langsung.
   - Tahap (dikira pelayan, tiada paparan awam):
       berisiko   = ≥ 1 laporan disahkan dalam 90 hari, ATAU ≥ 3 pesanan dibatalkan sistem kerana tidak bayar dalam 30 hari
                    → Tunai tidak tersedia buat sementara (bayaran online masih boleh). Pulih sendiri selepas tempoh tamat,
                      atau Admin "Pulihkan" (cth salah faham).
       dipercayai = ≥ 3 pesanan selesai dan tidak berisiko → Rider nampak lencana "✅ Pelanggan dipercayai".
   - Pelanggan TIDAK dilabel secara terbuka; Rider hanya nampak lencana positif. Tiada perubahan harga, komisen, wallet,
     settlement atau aliran bayaran. Suis Admin: skorPercaya (lalai MATI).
   Data (pelayan sahaja): percayaLapor/{id}, percayaQ/{id}, percayaCust/{uid}/{sah/{id}:at, resetAt}. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const DAY = 864e5, SAH_HARI = 90, SYS_HARI = 30, SYS_MAX = 3, LAPOR_MIN = 5 * 60e3;
const ID = /^[A-Za-z0-9_-]{6,128}$/;
const SEBAB = { tidak_jawab: 'Tidak menjawab panggilan / tiada di lokasi', enggan_bayar: 'Enggan bayar / enggan terima', alamat_palsu: 'Alamat palsu / tidak wujud', lain: 'Lain-lain' };
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

module.exports = (db, requireAuth0, isAdmin, isOn) => {
  const requireAuth = (req) => { const u = requireAuth0(req); return u || req.auth.uid; };
  const requireAdmin = (req) => { requireAuth(req); if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.'); return req.auth.uid; };
  const val = async (p) => (await db.ref(p).once('value')).val();
  const api = {};

  /** Tahap pelanggan: { tahap:'baharu'|'biasa'|'dipercayai'|'berisiko', selesai, sah, sys, sampai } */
  async function tahap(uid, now = Date.now()) {
    if (!uid || !/^[A-Za-z0-9_-]{1,128}$/.test(uid)) return { tahap: 'baharu', selesai: 0, sah: 0, sys: 0 };
    const [pc, co] = await Promise.all([val('percayaCust/' + uid), val('custOrders/' + uid)]);
    const reset = Number((pc && pc.resetAt) || 0);
    const sahT = Object.values((pc && pc.sah) || {}).map(Number).filter((t) => t > Math.max(reset, now - SAH_HARI * DAY));
    const rows = Object.keys(co || {}).map((id) => Object.assign({ id }, co[id] || {})).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 30);
    let selesai = 0, sys = 0;
    await Promise.all(rows.map(async (r) => {
      if (r.k === 'm') { const s = r.v ? await val('vorders/' + r.v + '/' + r.id + '/status') : null; if (s === 'selesai') selesai++; return; }
      const o = (await val('orders/' + r.id)) || {};
      if (o.status === 'selesai') selesai++;
      else if (o.status === 'batal' && o.cancelledBy === 'system' && Number(r.at || 0) > Math.max(reset, now - SYS_HARI * DAY)) sys++;
    }));
    const risiko = sahT.length >= 1 || sys >= SYS_MAX;
    const sampai = risiko ? Math.max(sahT.length ? Math.max(...sahT) + SAH_HARI * DAY : 0, sys >= SYS_MAX ? now + DAY : 0) : null;
    return { tahap: risiko ? 'berisiko' : selesai >= 3 ? 'dipercayai' : selesai >= 1 ? 'biasa' : 'baharu', selesai, sah: sahT.length, sys, sampai };
  }
  api.tahap = tahap;

  /** Dipanggil custguard sebelum pesanan Tunai: true = Tunai disekat buat sementara. */
  api.sekatTunai = async (uid) => !!(isOn && await isOn('skorPercaya')) && (await tahap(uid)).tahap === 'berisiko';

  async function lapor(req) {
    const uid = requireAuth(req), d = req.data || {}, id = String(d.orderId || ''), now = Date.now();
    if (!ID.test(id)) throw new HttpsError('invalid-argument', 'ID pesanan tidak sah.');
    if (!SEBAB[d.sebab]) throw new HttpsError('invalid-argument', 'Pilih sebab laporan.');
    const o = await val('orders/' + id);
    if (!o || o.riderUid !== uid) throw new HttpsError('permission-denied', 'Hanya Rider bagi pesanan ini boleh membuat laporan.');
    if (o.status !== 'diambil') throw new HttpsError('failed-precondition', 'Laporan hanya untuk job yang barangnya sudah diambil dan belum selesai.');
    const ar = Number((o.t && o.t.arrivedDrop) || o.arrivedDropAt || 0);
    if (!ar) throw new HttpsError('failed-precondition', 'Tanda "Sampai di lokasi hantar" dahulu, kemudian cuba hubungi pelanggan.');
    if (now - ar < LAPOR_MIN) throw new HttpsError('failed-precondition', 'Tunggu sekurang-kurangnya 5 minit selepas sampai sambil cuba menghubungi pelanggan. Baki ' + Math.ceil((LAPOR_MIN - (now - ar)) / 60e3) + ' minit.');
    if (!o.customerUid) throw new HttpsError('failed-precondition', 'Pesanan ini tiada akaun pelanggan.');
    if (await val('percayaLapor/' + id)) throw new HttpsError('already-exists', 'Laporan untuk pesanan ini sudah dihantar.');
    await db.ref().update({
      ['percayaLapor/' + id]: { cust: o.customerUid, rider: uid, ref: String(o.ref || id).slice(0, 40), sebab: d.sebab, nota: clean(d.nota, 300), pay: o.pay || '', at: now, sampaiAt: ar, st: 'baru' },
      ['percayaQ/' + id]: now
    });
    return { ok: true, msg: 'Laporan dihantar kepada Pasukan Pengesahan. Hubungi Pasukan Sokongan untuk urusan barang/pesanan ini.' };
  }

  /** Rider: lencana positif untuk pesanan yang Rider boleh lihat (baru / miliknya). Tiada label negatif didedahkan. */
  async function lencana(req) {
    const uid = requireAuth(req), ids = (Array.isArray((req.data || {}).ids) ? req.data.ids : []).map(String).filter((x) => ID.test(x)).slice(0, 20);
    const r = await val('riders/' + uid); if (!r || r.approved !== true) throw new HttpsError('permission-denied', 'Untuk Rider diluluskan sahaja.');
    if (!(isOn && await isOn('skorPercaya'))) return { on: false, ok: {} };
    const ok = {}, memo = {};
    await Promise.all(ids.map(async (id) => {
      const o = await val('orders/' + id); if (!o || !o.customerUid || !(o.status === 'baru' || o.riderUid === uid)) return;
      const t = memo[o.customerUid] || (memo[o.customerUid] = tahap(o.customerUid));
      const x = await t; if (x.tahap === 'dipercayai') ok[id] = x.selesai;
    }));
    return { on: true, ok };
  }

  /** Pelanggan: status sendiri (untuk mesej jelas di checkout). */
  async function saya(req) {
    const uid = requireAuth(req), x = await tahap(uid), on = !!(isOn && await isOn('skorPercaya'));
    return { on, tunai: !(on && x.tahap === 'berisiko'), tahap: on ? (x.tahap === 'berisiko' ? 'terhad' : x.tahap) : null, sampai: on && x.tahap === 'berisiko' ? x.sampai : null };
  }

  async function adminSenarai(req) {
    requireAdmin(req);
    const q = (await val('percayaQ')) || {}, ids = Object.keys(q).sort((a, b) => q[b] - q[a]).slice(0, 100);
    const list = await Promise.all(ids.map(async (id) => {
      const L = (await val('percayaLapor/' + id)) || {};
      const [c, rd, x] = await Promise.all([val('customers/' + L.cust), val('riders/' + L.rider), tahap(L.cust)]);
      return { id, ref: L.ref, sebab: SEBAB[L.sebab] || L.sebab, nota: L.nota || '', pay: L.pay, at: L.at, sampaiAt: L.sampaiAt, cust: L.cust, custName: (c && c.name) || '', rider: L.rider, riderName: (rd && rd.name) || '', selesai: x.selesai, sah: x.sah };
    }));
    return { ok: true, list };
  }
  async function adminPutus(req) {
    const by = requireAdmin(req), d = req.data || {}, id = String(d.id || '');
    if (!ID.test(id)) throw new HttpsError('invalid-argument', 'ID tidak sah.');
    const L = await val('percayaLapor/' + id); if (!L || L.st !== 'baru') throw new HttpsError('failed-precondition', 'Laporan ini sudah diputuskan.');
    const sah = d.sah === true, now = Date.now(), w = { ['percayaQ/' + id]: null, ['percayaLapor/' + id + '/st']: sah ? 'sah' : 'tolak', ['percayaLapor/' + id + '/by']: by, ['percayaLapor/' + id + '/doneAt']: now };
    if (sah) w['percayaCust/' + L.cust + '/sah/' + id] = now;
    await db.ref().update(w);
    return { ok: true };
  }
  async function adminSemak(req) {
    requireAdmin(req); const u = String((req.data || {}).uid || '');
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(u)) throw new HttpsError('invalid-argument', 'UID tidak sah.');
    return Object.assign({ ok: true, uid: u }, await tahap(u));
  }
  async function adminPulih(req) {
    const by = requireAdmin(req), u = String((req.data || {}).uid || '');
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(u)) throw new HttpsError('invalid-argument', 'UID tidak sah.');
    await db.ref('percayaCust/' + u).update({ resetAt: Date.now(), resetBy: by });
    return Object.assign({ ok: true, uid: u }, await tahap(u));
  }

  /** Laporan "Pelanggan tidak bayar" sedia ada (reportNoPay) → masuk barisan semakan yang sama (suis HIDUP, ada bukti sampai). */
  api.dariNoPay = async (id, o, rider, note) => {
    if (!(isOn && await isOn('skorPercaya')) || !o || !o.customerUid) return false;
    const ar = Number((o.t && o.t.arrivedDrop) || o.arrivedDropAt || 0); if (!ar || await val('percayaLapor/' + id)) return false;
    const now = Date.now();
    await db.ref().update({ ['percayaLapor/' + id]: { cust: o.customerUid, rider, ref: String(o.ref || id).slice(0, 40), sebab: 'enggan_bayar', nota: clean(note, 300), pay: o.pay || '', at: now, sampaiAt: ar, st: 'baru' }, ['percayaQ/' + id]: now });
    return true;
  };

  const OPS = { lapor, lencana, saya }, ADM = { adminSenarai, adminPutus, adminSemak, adminPulih };
  api.percaya = async (req) => {
    const op = String((req.data || {}).op || '');
    if (ADM[op]) return ADM[op](req);
    if (!OPS[op]) throw new HttpsError('invalid-argument', 'Operasi tidak dikenali.');
    if (op !== 'lencana' && op !== 'saya' && !(isOn && await isOn('skorPercaya'))) throw new HttpsError('failed-precondition', 'Skor Kepercayaan belum diaktifkan oleh Pasukan MYRIDERKU.');
    return OPS[op](req);
  };
  api.SEBAB = SEBAB;
  return api;
};
