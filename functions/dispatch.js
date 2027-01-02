/* MYRIDERKU V93 — Penghantaran automatik kepada Rider terdekat.
   Selepas pesanan dicipta: pilih sehingga 5 Rider (diluluskan, online, lokasi segar ≤ 3 minit, wallet cukup untuk COD)
   yang paling dekat dengan lokasi ambil. Mereka mendapat TEMPOH EKSKLUSIF 60 saat; selepas itu (atau jika semua menolak)
   pesanan dibuka kepada semua Rider yang layak.
     dispatch/{orderId}       = { candidates:{uid:km}, declined:{uid:true}, at, open:false }
     riderOffers/{uid}/{id}   = { at, km, ref }   (Rider membaca tawaran sendiri) */
'use strict';
const { tx } = require('./lib/tx');
const { HttpsError } = require('firebase-functions/v2/https');
const kumpul = require('./kumpul');

const EXCLUSIVE_MS = 60000, FRESH_MS = 180000, MAX_CANDIDATES = 5;
const hav = (a, b) => { const R = 6371, t = (x) => x * Math.PI / 180, dLa = t(b.lat - a.lat), dLo = t(b.lng - a.lng); const h = Math.sin(dLa / 2) ** 2 + Math.cos(t(a.lat)) * Math.cos(t(b.lat)) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };

/** 📏 Had jarak Rider (suis hadJarakRider, diluluskan Pengasas: 15 km). Pesanan 'baru' hanya dipaparkan / boleh diterima oleh
    Rider yang lokasi terakhirnya ≤ HAD_KM dari lokasi ambil. Pesanan tanpa koordinat ambil → tidak dihadkan (data lama). */
const HAD_KM = 15;
function dalamHad(order, rider) {
  const p = order && order.pick;
  if (!p || !Number.isFinite(+p.lat) || !Number.isFinite(+p.lng) || (+p.lat === 0 && +p.lng === 0)) return true;
  if (!rider || !Number.isFinite(+rider.lat) || !Number.isFinite(+rider.lng)) return false;
  return hav({ lat: +p.lat, lng: +p.lng }, { lat: +rider.lat, lng: +rider.lng }) <= HAD_KM;
}

/** Peraturan eksklusif (fungsi tulen; digunakan juga dalam transaksi acceptOrder). */
function canSee(dispatch, uid, now) {
  if (!dispatch || dispatch.open) return true;
  const c = dispatch.candidates || {}, dec = dispatch.declined || {};
  const remaining = Object.keys(c).filter((u) => !dec[u]);
  if (!remaining.length) return true;
  if (now - Number(dispatch.at || 0) >= EXCLUSIVE_MS) return true;
  return c[uid] != null && !dec[uid];   // km 0 (Rider di kedai) ialah calon sah
}

module.exports = (db, requireAuth, isOn, kegemaran) => {
  const api = {};

  api.offer = async (orderId, order) => {
    if (!order || !order.pick) return { candidates: 0 };
    const riders = (await db.ref('riders').orderByChild('online').equalTo(true).once('value')).val() || {};   // hanya Rider online dibaca
    // 🚗 Suis kenderaanKereta HIDUP: job Kereta hanya pemandu Kereta disahkan (kenderaan/{uid}, pelayan sahaja). MATI: tingkah laku asal.
    const ketat = order.vehicle === 'Kereta' && !!(isOn && (await isOn('kenderaanKereta') || await isOn('garajSaya')));   // 🚘 Garaj Saya: ikut kenderaan yang SEDANG digunakan
    const kend = ketat ? ((await db.ref('kenderaan').once('value')).val() || {}) : {};
    const now = Date.now(), need = Number(order.need || 0);
    const rv = +((await db.ref('settings/operasi/radius').once('value')).val()), RAD = [3, 5, 7, 10, 15].includes(rv) ? rv : 15;   // 📏 jarak carian (Admin: 3/5/7/10/15 km)
    const semua = Object.entries(riders).filter(([u, r]) => r && r.approved === true && r.suspended !== true && r.online === true
      && Number.isFinite(+r.lat) && Number.isFinite(+r.lng) && now - Number(r.t || 0) <= FRESH_MS
      && (order.pay !== 'cash' || (+r.wallet || 0) - (+r.walletReserved || 0) >= need)
      && (order.vehicle !== 'Kereta' || (ketat ? kend[u] === 'Kereta' : String(r.vehicle || '').toLowerCase().includes('kereta'))))
      .map(([uid, r]) => [uid, Math.round(hav(order.pick, { lat: +r.lat, lng: +r.lng }) * 10) / 10])
      .filter(([, km]) => km <= 15).sort((a, b) => a[1] - b[1]);
    const dekat = semua.filter(([, km]) => km <= RAD), elig = dekat.length ? dekat : semua;   // tiada Rider dalam jarak pilihan → besarkan ke 15 km (pelanggan tidak terbiar)
    let list = elig.slice(0, MAX_CANDIDATES), kp = {};
    // 🧺 Hantar Berkumpulan: Rider yang masih di kedai yang sama mendapat tawaran eksklusif dahulu (suis hantarBerkumpulan).
    if (isOn && await isOn('hantarBerkumpulan')) {
      const b = await kumpul.pilih(db, orderId, order, new Set(elig.map(([u]) => u))).catch((e) => { console.error('kumpul', orderId, e); return []; });
      if (b.length) { const km = Object.fromEntries(elig); list = b.map(([u]) => [u, km[u]]); b.forEach(([u, ref]) => { kp[u] = ref; }); }
    }
    // ❤️ Rider Kegemaran: jika tiada job berkumpulan, Rider kegemaran pelanggan (layak, ≤ 5 km) mendapat tawaran eksklusif dahulu.
    let fav = [];
    if (!Object.keys(kp).length && kegemaran) {
      const km = Object.fromEntries(elig);
      fav = await kegemaran.pilih(order, km).catch((e) => { console.error('kegemaran', orderId, e); return []; });
      if (fav.length) list = fav.map((u) => [u, km[u]]);
    }
    const candidates = Object.fromEntries(list);
    const up = { ['dispatch/' + orderId]: Object.assign({ candidates, at: now, open: list.length === 0 }, Object.keys(kp).length ? { kumpul: kp } : {}, fav.length ? { fav } : {}) };
    for (const [uid, km] of list) up['riderOffers/' + uid + '/' + orderId] = Object.assign({ at: now, km, ref: String(order.ref || '').slice(0, 40) }, kp[uid] ? { kumpul: kp[uid] } : {}, fav.includes(uid) ? { fav: true } : {});
    await db.ref().update(up);
    return { candidates: list.length };
  };

  api.riderDeclineOrder = async (req) => {
    const uid = requireAuth(req), orderId = String((req.data || {}).orderId || '');
    if (!/^[A-Za-z0-9_-]{6,128}$/.test(orderId)) throw new HttpsError('invalid-argument', 'ID pesanan tidak sah.');
    let ok = false;
    await tx(db.ref('dispatch/' + orderId), (d) => {
      if (d === null) return d;
      if (!d.candidates || d.candidates[uid] == null) { ok = false; return; }
      d.declined = Object.assign({}, d.declined || {}, { [uid]: true });
      if (Object.keys(d.candidates).every((u) => d.declined[u])) d.open = true;   // semua menolak → buka kepada semua
      ok = true; return d;
    });
    await db.ref('riderOffers/' + uid + '/' + orderId).remove();
    if (!ok) throw new HttpsError('failed-precondition', 'Tiada tawaran untuk pesanan ini.');
    return { ok: true };
  };

  api.clearOffers = async (orderId) => {
    const d = (await db.ref('dispatch/' + orderId).once('value')).val();
    const up = {}; for (const uid of Object.keys((d && d.candidates) || {})) up['riderOffers/' + uid + '/' + orderId] = null;
    if (Object.keys(up).length) await db.ref().update(up);
  };

  return api;
};
module.exports.canSee = canSee;
module.exports.dalamHad = dalamHad;
module.exports.HAD_KM = HAD_KM;
module.exports.EXCLUSIVE_MS = EXCLUSIVE_MS;
