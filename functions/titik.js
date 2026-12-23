/* MYRIDERKU — 📍 Titik Ambil (kedai rakan sebagai pusat letak & ambil bungkusan). Suis: titikAmbil (lalai MATI).
   Prinsip (tiada backend berganda; harga, escrow, komisen & aliran bayaran TIDAK berubah):
   - Titik Ambil = Vendor DILULUSKAN yang memohon (alamat & lokasi kedai sedia ada, waktu buka, had parcel) → Admin lulus.
   - Hantar Barang (servis "Bungkusan / Pos") boleh dihantar ke Titik Ambil: lokasi hantar MESTI lokasi kedai itu (≤ 150 m) —
     tambang dikira seperti biasa daripada jarak sebenar. Rider siapkan penghantaran dengan gambar bukti seperti biasa.
   - Kedai sahkan terima parcel → kod ambil 6 digit dijana & pengirim dimaklumkan (kongsi kepada penerima).
     Penerima datang ke kedai, beri kod → kedai serahkan. 5 cubaan salah → dikunci (hubungi Pasukan Sokongan MYRIDERKU).
   - Fasa 1: TIADA bayaran kepada kedai (manfaat: pelanggan datang ke kedai). Bayaran kedai perlu kelulusan Pengasas.
   Nod: titikS/{v}, titikIn/{v}/{orderId}. Semua tulisan melalui pelayan. */
'use strict';
const crypto = require('crypto');
const { HttpsError } = require('firebase-functions/v2/https');

const MAXR = 0.15, LIST_KM = 15, ST_SIMPAN = 14;
const s = (v, n) => String(v == null ? '' : v).trim().slice(0, n || 80);
const VID = /^[A-Za-z0-9_-]{6,128}$/, OID = /^[A-Za-z0-9_-]{6,64}$/;
function hav(a, b, c, d) { const R = 6371, t = Math.PI / 180, x = Math.sin((c - a) * t / 2) ** 2 + Math.cos(a * t) * Math.cos(c * t) * Math.sin((d - b) * t / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); }

module.exports = function (db, requireAuth, isAdmin, deps) {
  const { feat, push } = deps || {};
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = () => feat.isOn('titikAmbil');
  async function active(v) {
    const [t, ve, sh] = await Promise.all([val('titikS/' + v), val('vendors/' + v), val('vshops/' + v)]);
    return (t && t.status === 'lulus' && t.buka !== false && ve && ve.approved === true && !ve.suspended && !ve.archived && sh && sh.lat != null) ? { t, sh } : null;
  }
  const pub = (v, t, sh, km) => ({ v, nama: s(sh.name || t.nama, 60), addr: s(sh.addr, 160), lat: +sh.lat, lng: +sh.lng, jam: t.jam || '', km: km == null ? null : Math.round(km * 10) / 10 });

  /* Dipanggil hantar.forOrder bila parcel.titik. Lokasi hantar mesti lokasi kedai (tambang tidak diubah). */
  async function forParcel(v, drop) {
    if (!(await on())) throw new HttpsError('failed-precondition', 'Titik Ambil belum dibuka.');
    v = s(v, 128); const a = VID.test(v) ? await active(v) : null;
    if (!a) throw new HttpsError('failed-precondition', 'Titik Ambil ini tidak aktif. Pilih titik lain.');
    if (!drop || !(hav(+drop.lat, +drop.lng, +a.sh.lat, +a.sh.lng) <= MAXR)) throw new HttpsError('invalid-argument', 'Lokasi hantar mesti lokasi Titik Ambil yang dipilih.');
    const n = Object.values((await val('titikIn/' + v)) || {}).filter((x) => x.st === 'otw' || x.st === 'ada').length;
    if (n >= (+a.t.maks || 30)) throw new HttpsError('resource-exhausted', 'Titik Ambil ini penuh buat masa ini. Pilih titik lain.');
    return { v, nama: s(a.sh.name || a.t.nama, 60), addr: s(a.sh.addr, 160), jam: a.t.jam || '' };
  }
  async function noteOrder(orderId, o) {
    try { if (o && o.titik && o.titik.v) await db.ref('titikIn/' + o.titik.v + '/' + orderId).set({ st: 'otw', at: Date.now(), ref: s(o.ref, 20) }); } catch (_) {}
  }

  const api = {};
  api.titik = async (req) => {
    const d = req.data || {}, op = String(d.op || ''), now = Date.now();
    if (op === 'info') return { ok: true, on: await on(), maxM: MAXR * 1000 };
    if (op.startsWith('a_')) {
      if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
      const by = req.auth.uid;
      if (op === 'a_senarai') {
        const st = ['menunggu', 'lulus', 'tolak', 'gantung'].includes(d.status) ? d.status : 'menunggu';
        const all = (await db.ref('titikS').orderByChild('status').equalTo(st).limitToLast(100).once('value')).val() || {}, list = [];
        for (const [u, t] of Object.entries(all)) { const sh = (await val('vshops/' + u)) || {}; const inn = Object.values((await val('titikIn/' + u)) || {}); list.push({ uid: u, nama: s(sh.name || t.nama, 60), addr: s(sh.addr, 160), jam: t.jam, maks: t.maks, at: t.at, sebab: t.sebab || null, ada: inn.filter((x) => x.st === 'ada').length, serah: inn.filter((x) => x.st === 'diserah').length }); }
        return { ok: true, list: list.sort((a, b) => b.at - a.at) };
      }
      const u = s(d.uid, 128), t = VID.test(u) ? await val('titikS/' + u) : null;
      if (!t) throw new HttpsError('not-found', 'Titik Ambil tidak ditemui.');
      const sebab = s(d.sebab, 200);
      if (op === 'a_lulus') { if (t.status === 'lulus') throw new HttpsError('failed-precondition', 'Sudah diluluskan.'); await db.ref('titikS/' + u).update({ status: 'lulus', by, doneAt: now, sebab: null }); }
      else if (op === 'a_tolak' || op === 'a_gantung') { if (sebab.length < 5) throw new HttpsError('invalid-argument', 'Nyatakan sebab.'); await db.ref('titikS/' + u).update({ status: op === 'a_tolak' ? 'tolak' : 'gantung', by, doneAt: now, sebab }); }
      else throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
      await db.ref('adminAudit').push({ at: now, by, action: 'titik_' + op.slice(2), ref: u, note: sebab || null });
      if (push) push.toUser(u, ['vendor'], { title: op === 'a_lulus' ? '📍 Kedai anda kini Titik Ambil MYRIDERKU' : 'Status Titik Ambil', body: op === 'a_lulus' ? 'Parcel pelanggan akan mula dihantar ke kedai anda.' : sebab, url: 'vendor.html#titik', tag: 'titik' }).catch(() => {});
      return { ok: true };
    }
    if (!(await on())) throw new HttpsError('failed-precondition', 'Titik Ambil belum dibuka.');
    if (op === 'senarai') {
      const lat = +d.lat, lng = +d.lng; if (!Number.isFinite(lat) || !Number.isFinite(lng)) throw new HttpsError('invalid-argument', 'Lokasi diperlukan.');
      const all = (await db.ref('titikS').orderByChild('status').equalTo('lulus').limitToLast(300).once('value')).val() || {}, list = [];
      await Promise.all(Object.keys(all).map(async (v) => { const a = await active(v); if (!a) return; const km = hav(lat, lng, +a.sh.lat, +a.sh.lng); if (km <= LIST_KM) list.push(pub(v, a.t, a.sh, km)); }));
      return { ok: true, list: list.sort((a, b) => a.km - b.km).slice(0, 20) };
    }
    const uid = requireAuth(req);
    if (op === 'kod') {   // pengirim: status parcel & kod ambil
      const id = s(d.orderId, 64); if (!OID.test(id)) throw new HttpsError('invalid-argument', 'ID pesanan tidak sah.');
      const o = await val('orders/' + id);
      if (!o || o.customerUid !== uid || !o.titik) throw new HttpsError('permission-denied', 'Bukan pesanan Titik Ambil anda.');
      const x = (await val('titikIn/' + o.titik.v + '/' + id)) || {};
      return { ok: true, st: x.st || 'otw', kod: x.st === 'ada' ? x.kod : null, titik: o.titik, adaAt: x.adaAt || null, serahAt: x.serahAt || null };
    }
    if (op === 'daftar') {
      const v = await val('vendors/' + uid), sh = await val('vshops/' + uid);
      if (!v || v.approved !== true) throw new HttpsError('failed-precondition', 'Hanya kedai (Vendor) yang diluluskan boleh menjadi Titik Ambil.');
      if (!sh || sh.lat == null || !s(sh.addr)) throw new HttpsError('failed-precondition', 'Lengkapkan alamat & lokasi kedai di Profil Kedai dahulu.');
      const cur = await val('titikS/' + uid);
      if (cur && ['menunggu', 'lulus'].includes(cur.status)) throw new HttpsError('failed-precondition', cur.status === 'lulus' ? 'Kedai anda sudah Titik Ambil.' : 'Permohonan sedang disemak.');
      const jam = s(d.jam, 60), maks = Math.round(+d.maks);
      if (jam.length < 5) throw new HttpsError('invalid-argument', 'Nyatakan waktu buka (cth: 9 pagi – 10 malam setiap hari).');
      if (!(maks >= 5 && maks <= 200)) throw new HttpsError('invalid-argument', 'Had parcel disimpan 5 hingga 200.');
      if (d.setuju !== true) throw new HttpsError('failed-precondition', 'Sila bersetuju untuk menyimpan parcel dengan selamat & serah hanya dengan kod.');
      await db.ref('titikS/' + uid).set({ status: 'menunggu', nama: s(sh.name, 60), jam, maks, at: now, buka: true });
      if (push) push.toAdmins({ title: '📍 Permohonan Titik Ambil', body: s(sh.name, 60) + ' · ' + s(sh.addr, 80), url: 'admin-servis.html?m=titik', tag: 'titik' }, 'titik').catch(() => {});
      return { ok: true, status: 'menunggu' };
    }
    if (op === 'saya') {
      const t = await val('titikS/' + uid);
      if (!t) return { ok: true, status: null };
      const inn = (await val('titikIn/' + uid)) || {}, list = [];
      await Promise.all(Object.entries(inn).filter(([, x]) => x.st !== 'diserah' || now - (x.serahAt || 0) < 3 * 864e5).map(async ([id, x]) => {
        const [o, c] = await Promise.all([val('orders/' + id), val('orderContacts/' + id)]);
        const tel = String((c && c.recvPhone) || '');
        list.push({ id, ref: x.ref, st: x.st, at: x.at, adaAt: x.adaAt || null, serahAt: x.serahAt || null, os: o ? o.status : null, rider: o && o.riderName || '', jenis: o && o.parcel && o.parcel.jenisN || '', penerima: s(c && c.recv, 60), tel4: tel ? '•••' + tel.slice(-4) : '', lewat: x.st === 'ada' && now - (x.adaAt || 0) > ST_SIMPAN * 864e5 });
      }));
      return { ok: true, status: t.status, sebab: t.sebab || null, jam: t.jam, maks: t.maks, buka: t.buka !== false, list: list.sort((a, b) => b.at - a.at) };
    }
    if (op === 'buka') { const t = await val('titikS/' + uid); if (!t || t.status !== 'lulus') throw new HttpsError('failed-precondition', 'Bukan Titik Ambil aktif.'); await db.ref('titikS/' + uid + '/buka').set(d.buka === true); return { ok: true }; }
    if (op === 'terima' || op === 'serah') {
      const id = s(d.orderId, 64); if (!OID.test(id)) throw new HttpsError('invalid-argument', 'ID pesanan tidak sah.');
      const ref = db.ref('titikIn/' + uid + '/' + id), x = await val('titikIn/' + uid + '/' + id);
      if (!x) throw new HttpsError('not-found', 'Parcel ini bukan untuk kedai anda.');
      if (op === 'terima') {
        if (x.st !== 'otw') throw new HttpsError('failed-precondition', 'Parcel sudah diterima.');
        const o = await val('orders/' + id);
        if (!o || !['diambil', 'selesai'].includes(o.status)) throw new HttpsError('failed-precondition', 'Rider belum membawa parcel ini.');
        const kod = String(crypto.randomInt(0, 1e6)).padStart(6, '0');
        await ref.update({ st: 'ada', kod, adaAt: now, n: 0 });
        if (push) push.toOrder(id, { title: '📍 Parcel tiba di Titik Ambil', body: o.titik.nama + ' · Kod ambil: ' + kod + ' — kongsi kepada penerima.', url: 'customer-track.html?id=' + id, tag: 'titik-' + id }).catch(() => {});
        return { ok: true, kod };
      }
      if (x.st !== 'ada') throw new HttpsError('failed-precondition', x.st === 'diserah' ? 'Parcel sudah diserahkan.' : 'Sahkan terima parcel daripada Rider dahulu.');
      if ((+x.n || 0) >= 5) throw new HttpsError('resource-exhausted', 'Terlalu banyak cubaan salah. Hubungi Pasukan Sokongan MYRIDERKU.');
      const kod = String(d.kod || '').replace(/\D/g, '');
      if (kod !== x.kod) { await ref.child('n').set((+x.n || 0) + 1); throw new HttpsError('invalid-argument', 'Kod salah. Minta penerima semak kod dalam mesej pengirim.'); }
      await ref.update({ st: 'diserah', serahAt: now, kod: null });
      if (push) push.toOrder(id, { title: '✅ Parcel telah diambil', body: 'Penerima telah mengambil parcel di Titik Ambil.', url: 'customer-track.html?id=' + id, tag: 'titik-' + id }).catch(() => {});
      return { ok: true };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  return { api, forParcel, noteOrder };
};
