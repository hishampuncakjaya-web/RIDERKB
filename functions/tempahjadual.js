/* MYRIDERKU — 📅 TEMPAHAN BERJADUAL untuk Tempah (Hantar/Tolong Belikan) — suis tempahJadual, lalai MATI.
   (Berbeza daripada jadual.js = pra-pesanan kedai.)
   Pelanggan memilih masa (slot 30 minit, dalam waktu operasi, ≥ 1 jam dari sekarang, ≤ 7 hari). Pesanan disimpan berstatus
   'jadual' — TIADA tawaran Rider. 60 minit sebelum: peringatan kepada Admin & Rider bertugas. 30 minit sebelum: diaktifkan
   menjadi 'baru' (aliran biasa: tawaran Rider, panggil minit ke-5, batal auto, mesej maaf).
   Wang: upah dikira semasa tempahan (formula sedia ada). Caj hujan TIDAK dikenakan semasa tempahan; disemak semasa pengaktifan
   (Tunai sahaja) dengan formula sedia ada dan pelanggan dimaklumkan. Tunai sahaja (bayar dahulu tidak serasi dengan jadual).
   Pelanggan boleh tukar masa / batal percuma sehingga 30 minit sebelum masa. */
'use strict';
const { sekali } = require('./lib/tx');
const { HttpsError } = require('firebase-functions/v2/https');
const MIN = 60e3, MY = 8 * 3600e3, HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
const ID = /^[A-Za-z0-9_-]{1,128}$/;
function label(ts) {   // cth. "Sabtu 26/12, 10 pagi"
  const d = new Date(Number(ts) + MY), h = d.getUTCHours(), m = d.getUTCMinutes();
  const w = h < 12 ? 'pagi' : h < 14 ? 'tengah hari' : h < 19 ? 'petang' : 'malam';
  return HARI[d.getUTCDay()] + ' ' + d.getUTCDate() + '/' + (d.getUTCMonth() + 1) + ', ' + (h % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : '') + ' ' + w;
}

/* 🌧️ Caj hujan hanya jika hujan JELAS (kelulusan Pengasas 2 Jan 2027): ≥0.5 mm dalam 15 minit, atau ribut petir dengan hujan. Renyai / hujan sudah berhenti = tiada caj.
   Peraturan sama: customer.html. */
const hujanJelas=c=>{c=c||{};const t=+c.interval>0?+c.interval:900,mm=Math.max(+c.precipitation||0,(+c.rain||0)+(+c.showers||0))*900/t;return mm>=0.5||(mm>0&&[95,96,99].includes(Number(c.weather_code)))};

module.exports = function (db, deps) {
  deps = deps || {};
  const nowF = deps.now || Date.now, feat = deps.feat, isAdmin = deps.isAdmin || (() => false);
  const val = async (p) => (await db.ref(p).once('value')).val();


  /** '' jika masa sah; jika tidak, mesej ralat untuk pelanggan. */
  async function semak(ts) {
    ts = Number(ts); const t = nowF();
    if (!Number.isFinite(ts) || ts <= 0) return 'Masa jadual tidak sah.';
    if (ts < t + 60 * MIN) return 'Jadualkan sekurang-kurangnya 1 jam dari sekarang.';
    if (ts > t + 7 * 24 * 60 * MIN) return 'Tempahan boleh dijadualkan paling lewat 7 hari ke hadapan.';
    const d = new Date(ts + MY), m = d.getUTCMinutes();
    if ((m !== 0 && m !== 30) || d.getUTCSeconds() || d.getUTCMilliseconds()) return 'Pilih slot masa setiap 30 minit.';
    const j = deps.jam ? await deps.jam() : { b: 7, t: 19, label: '7 pagi – 7 malam' }, hm = d.getUTCHours() + m / 60;
    if (hm < j.b || hm >= j.t) return 'Pilih masa dalam waktu operasi MYRIDERKU (' + j.label + ').';
    return '';
  }

  /** Dipanggil oleh sapuan (malas ≤ 2 minit + cron): peringatan 60 minit & pengaktifan 30 minit sebelum masa. */
  async function hujanDefault(o) {   // Open-Meteo (percuma, tanpa kunci) — peraturan sama seperti app Customer
    const f = deps.fetch || (typeof fetch === 'function' ? fetch : null); if (!f) return false;
    const one = async (p) => {
      if (!p || !Number.isFinite(+p.lat) || !Number.isFinite(+p.lng)) return false;
      const ac = typeof AbortController === 'function' ? new AbortController() : null, tm = ac ? setTimeout(() => ac.abort(), 6000) : null;
      try {
        const r = await f('https://api.open-meteo.com/v1/forecast?latitude=' + (+p.lat) + '&longitude=' + (+p.lng) + '&current=precipitation,rain,showers,weather_code&timezone=Asia%2FKuala_Lumpur', ac ? { signal: ac.signal } : {});
        const c = ((await r.json()) || {}).current || {};
        return hujanJelas(c);
      } catch (e) { return false; } finally { if (tm) clearTimeout(tm); }   // gagal semak → tiada caj (memihak pelanggan)
    };
    const w = await Promise.all([one(o.pick), one(o.drop)]);
    return w[0] || w[1];
  }
  const hujan = deps.hujan || hujanDefault;

  /** Untuk createCustomerOrder: null jika bukan tempahan berjadual; jika ya, sahkan (suis, Tunai, masa) atau lempar ralat. */
  async function untukOrder(src) {
    const at = src && src.jadualAt; if (at == null || at === '' || at === 0) return null;
    if (!(feat && await feat.isOn('tempahJadual'))) throw new HttpsError('failed-precondition', 'Tempahan berjadual belum dibuka. Sila tempah untuk sekarang.');
    if (String(src.pay || '') !== 'cash') throw new HttpsError('failed-precondition', 'Tempahan berjadual: bayaran Tunai sahaja buat masa ini.');
    const e = await semak(at); if (e) throw new HttpsError('invalid-argument', e);
    return { jadualAt: Number(at), bila: label(at) };
  }

  async function aktifkan(paksa) {
    if (!(feat && await feat.isOn('tempahJadual'))) return { off: true };
    if (!paksa) { const t0 = nowF(), g = await db.ref('settings/operasi/jadualAt').transaction((v) => (v && t0 - v < MIN ? undefined : t0)); if (!g.committed) return { skip: true }; }
    const t = nowF(), rows = (await db.ref('orders').orderByChild('status').equalTo('jadual').limitToFirst(200).once('value')).val() || {};
    const aktif = [], ingat = [];
    for (const [id, o] of Object.entries(rows)) {
      const at = Number(o && o.jadualAt); if (!(at > 0)) continue;
      const left = at - t;
      if (left <= 60 * MIN) {
        const g = await db.ref('operasi/jadualIngat/' + id).transaction((v) => (v ? undefined : t));
        if (g.committed) { ingat.push(id); if (deps.ingat) await Promise.resolve(deps.ingat(id, o, label(at))).catch(() => {}); }
      }
      if (left > 30 * MIN) continue;
      let patch = null;
      if (o.pay === 'cash' && o.rain !== true && deps.kiraHujan) {
        const wet = await Promise.resolve(hujan(o)).catch(() => false);
        if (wet) patch = await deps.kiraHujan(o);
      }
      const tx = await sekali(db.ref('orders/' + id), (x) => {
        if (x === null) return x;   // null pertama: biar pelayan beri nilai sebenar
        if (x.status !== 'jadual') return;
        x.status = 'baru'; x.dibuatAt = x.dibuatAt || x.createdAt; x.createdAt = t; x.jadualAktif = t;
        x.t = Object.assign({}, x.t || {}, { aktif: t });
        if (patch) Object.assign(x, patch, { jadualHujan: true });
        return x;
      });
      if (tx.committed && tx.snapshot.val() && tx.snapshot.val().jadualAktif === t) { aktif.push(id); if (deps.onAktif) await Promise.resolve(deps.onAktif(id, !!patch)).catch(() => {}); }
    }
    return { aktif, ingat };
  }

  async function api(req) {
    const d = (req && req.data) || {}, op = String(d.op || ''), uid = req && req.auth && req.auth.uid;
    if (op === 'info') return { ok: true, on: !!(feat && await feat.isOn('tempahJadual')), jam: deps.jam ? await deps.jam() : null, now: nowF() };
    if (!uid) throw new HttpsError('unauthenticated', 'Log masuk dahulu.');
    if (op === 'senarai') {   // Admin: tempahan berjadual (terdekat dahulu)
      if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
      const rows = (await db.ref('orders').orderByChild('status').equalTo('jadual').limitToFirst(200).once('value')).val() || {};
      const L = Object.entries(rows).filter(([, o]) => o && o.jadualAt).map(([id, o]) => ({ id, ref: String(o.ref || id).slice(0, 40), at: Number(o.jadualAt), bila: label(o.jadualAt),
        ambil: String((o.pick && o.pick.addr) || '').slice(0, 80), hantar: String((o.drop && o.drop.addr) || '').slice(0, 80), km: Number(o.km || 0), servis: String(o.service || '').slice(0, 40) }))
        .sort((a, b) => a.at - b.at);
      return { ok: true, senarai: L };
    }
    if (op === 'tukar') {   // pelanggan tukar masa (percuma sehingga 30 minit sebelum; maks 5 kali)
      const id = String(d.id || ''); if (!ID.test(id)) throw new HttpsError('invalid-argument', 'ID pesanan tidak sah.');
      const o = await val('orders/' + id);
      if (!o) throw new HttpsError('not-found', 'Pesanan tidak ditemui.');
      if (o.customerUid !== uid) throw new HttpsError('permission-denied', 'Pesanan ini bukan milik anda.');
      if (o.status !== 'jadual') throw new HttpsError('failed-precondition', 'Tempahan ini sudah aktif — masa tidak boleh ditukar lagi.');
      if (Number(o.jadualAt) - nowF() < 30 * MIN) throw new HttpsError('failed-precondition', 'Masa tidak boleh ditukar kurang 30 minit sebelum tempahan.');
      if (Number(o.jadualUbah || 0) >= 5) throw new HttpsError('failed-precondition', 'Masa sudah ditukar 5 kali. Sila batal & buat tempahan baharu.');
      const at = Number(d.at), e = await semak(at); if (e) throw new HttpsError('invalid-argument', e);
      let ok = false;
      await sekali(db.ref('orders/' + id), (x) => { if (x === null) return x; if (x.status !== 'jadual' || x.customerUid !== uid) return; x.jadualAt = at; x.jadualUbah = Number(x.jadualUbah || 0) + 1; ok = true; return x; }).then((r) => { ok = r.committed && !!r.snapshot.val() && r.snapshot.val().jadualAt === at; });
      if (!ok) throw new HttpsError('failed-precondition', 'Tempahan ini sudah aktif.');
      await db.ref('operasi/jadualIngat/' + id).remove();
      if (deps.onTukar) await Promise.resolve(deps.onTukar(id, label(at))).catch(() => {});
      return { ok: true, jadualAt: at, bila: label(at) };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak dikenali.');
  }

  return { api, semak, untukOrder, aktifkan, label };
};
module.exports.label = label;
module.exports.hujanJelas = hujanJelas;
