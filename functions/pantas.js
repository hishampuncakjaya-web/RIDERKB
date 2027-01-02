/* MYRIDERKU — ⚡ Lencana Kedai Pantas · ⏱️ Anggaran Sampai · 🔥 Zon Sibuk Rider. Kos sifar; TIADA wang/dispatch/formula disentuh.
   Semua angka dikira daripada masa SEBENAR pesanan 30 hari terakhir (tiada data rekaan):
   - Kedai: vorders/{v}/{id}.t.{diterima,siap,ditolak,batal} → kadar terima, median masa sedia, kadar batal selepas terima.
     Lencana "⚡ Kedai Pantas" hanya bila ≥10 pesanan diputuskan, terima ≥90%, batal ≤5%, median sedia ≤20 min.
   - Penghantaran: orders selesai → median tunggu rider (createdAt→t.diterima) & minit/km (t.diambil→t.selesai ÷ jarak).
     Data belum cukup (<5 sampel) → nilai awal konservatif, ditanda basis:'awal' (paparan "anggaran awal").
   - Zon Sibuk (Rider diluluskan sahaja): grid ~1 km titik AMBIL pesanan selesai ikut jam MYT. Nama kedai sahaja bila titik
     ambil ialah kedai marketplace; selain itu tiada alamat (privasi pengirim).
   Suis Admin (lalai MATI): lencanaPantas, anggaranSampai, zonSibuk. Cache pantas/cache (6 jam), tiada akses klien. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const DAY = 86400e3, MY = 8 * 3600e3, WIN = 30 * DAY, TTL = 6 * 3600e3;
const MIN_N = 10, MIN_S = 5, DEF = { wait: 6, perKm: 3, prep: 15, fix: 5 };
const km = (a, b, c, d) => { const R = 6371, x = (c - a) * Math.PI / 180, y = (d - b) * Math.PI / 180; const h = Math.sin(x / 2) ** 2 + Math.cos(a * Math.PI / 180) * Math.cos(c * Math.PI / 180) * Math.sin(y / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const med = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const ok = (p) => p && Number.isFinite(+p.lat) && Number.isFinite(+p.lng) && (+p.lat || +p.lng);
const hourMY = (t) => new Date(t + MY).getUTCHours();
const clean = (s, n) => String(s || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);

module.exports = (db, requireAuth, isAdmin, deps) => {
  const { feat } = deps || {};
  const val = async (p) => (await db.ref(p).once('value')).val();
  const isOn = async (k) => !!(feat && await feat.isOn(k));

  /** Kira semula statistik (dipanggil bila cache > 6 jam). */
  async function compute(now) {
    const from = now - WIN, shops = (await val('vshops')) || {}, kedai = {};
    await Promise.all(Object.keys(shops).map(async (v) => {
      const L = (await db.ref('vorders/' + v).orderByChild('createdAt').startAt(from).once('value')).val() || {};
      let dec = 0, acc = 0, can = 0; const prep = [];
      for (const o of Object.values(L)) {
        if (!o || o.sched || o.pukal || o.cancelledBy === 'customer' || o.cancelledBy === 'system') continue; const t = o.t || {};
        if (t.diterima) { dec++; acc++; if (t.batal) can++; if (t.siap) { const m = (t.siap - t.diterima) / 60e3; if (m >= 1 && m <= 180) prep.push(m); } }
        else if (t.ditolak || o.status === 'ditolak') dec++;
      }
      if (!dec) return;
      const s = { n: dec, acc: Math.round(acc / dec * 100), can: acc ? Math.round(can / acc * 100) : 0, prep: prep.length >= MIN_S ? Math.round(med(prep)) : null };
      s.pantas = dec >= MIN_N && s.acc >= 90 && s.can <= 5 && s.prep != null && s.prep <= 20;
      kedai[v] = s;
    }));
    const os = (await db.ref('orders').orderByChild('createdAt').startAt(from).once('value')).val() || {};
    const wait = [], perKm = [], cells = {};
    for (const o of Object.values(os)) {
      if (!o || o.status !== 'selesai') continue; const t = o.t || {}, c = +o.createdAt || 0; if (c < from) continue;
      if (t.diterima && t.diterima > c) { const m = (t.diterima - c) / 60e3; if (m <= 120) wait.push(m); }
      if (t.diambil && t.selesai && ok(o.pick) && ok(o.drop)) { const d = km(+o.pick.lat, +o.pick.lng, +o.drop.lat, +o.drop.lng), m = (t.selesai - t.diambil) / 60e3; if (d >= 0.5 && m >= 1 && m <= 180) perKm.push(m / d); }
      if (ok(o.pick)) {
        const la = Math.round(+o.pick.lat * 100) / 100, ln = Math.round(+o.pick.lng * 100) / 100, k = la.toFixed(2) + '_' + ln.toFixed(2);
        const z = cells[k] || (cells[k] = { lat: la, lng: ln, h: new Array(24).fill(0), nm: {} });
        z.h[hourMY(c)]++; const vu = o.marketplace && o.marketplace.vendorUid; if (vu && shops[vu] && shops[vu].name) z.nm[vu] = (z.nm[vu] || 0) + 1;
      }
    }
    const zon = Object.values(cells).map((z) => { const top = Object.entries(z.nm).sort((a, b) => b[1] - a[1])[0]; return { lat: z.lat, lng: z.lng, h: z.h, nm: top ? clean(shops[top[0]].name, 40) : null }; });
    const del = { wait: wait.length >= MIN_S ? Math.round(med(wait)) : DEF.wait, perKm: perKm.length >= MIN_S ? Math.round(med(perKm) * 10) / 10 : DEF.perKm, basis: (wait.length >= MIN_S && perKm.length >= MIN_S) ? 'data' : 'awal' };
    return { at: now, kedai, del, zon };
  }
  async function stats() {
    const now = Date.now(), c = await val('pantas/cache');
    if (c && now - (+c.at || 0) < TTL) return c;
    let mine = false;
    await db.ref('pantas/lock').transaction((x) => { if (x && now - x < 120e3) return; mine = true; return now; });
    if (!mine && c) return c;
    const s = await compute(now); await db.ref('pantas/cache').set(s); await db.ref('pantas/lock').remove(); return s;
  }
  /** ETA (minit) bagi satu kedai → titik pelanggan. */
  function eta(s, k, shop, p) {
    const prep = (k && k.prep) || DEF.prep, d = (ok(shop) && ok(p)) ? km(+shop.lat, +shop.lng, +p.lat, +p.lng) : null;
    if (d == null) return null;
    const lo = Math.max(prep, s.del.wait + DEF.fix) + d * s.del.perKm + 2, r5 = (x) => Math.max(10, Math.round(x / 5) * 5);
    return { lo: r5(lo), hi: r5(lo) + (s.del.basis === 'data' ? 10 : 15), km: Math.round(d * 10) / 10 };
  }
  const api = {};
  api.pantas = async (req) => {
    const d = req.data || {}, op = String(d.op || 'kedai');
    const [lp, as, zs] = await Promise.all([isOn('lencanaPantas'), isOn('anggaranSampai'), isOn('zonSibuk')]);
    if (op === 'kedai') {   // awam: lencana + parameter ETA untuk SEMUA kedai (satu panggilan untuk senarai)
      if (!lp && !as) return { ok: true, enabled: false };
      const s = await stats(), shops = (await val('vshops')) || {}, out = {};
      const p = ok(d) ? { lat: +d.lat, lng: +d.lng } : null;
      for (const [v, k] of Object.entries(s.kedai || {})) out[v] = { pantas: lp ? !!k.pantas : false, prep: lp && k.pantas ? k.prep : null, acc: lp && k.pantas ? k.acc : null };
      if (as && p) for (const v of Object.keys(shops)) { const e = eta(s, (s.kedai || {})[v], shops[v], p); if (e) (out[v] = out[v] || {}).eta = e; }
      return { ok: true, enabled: true, lencana: lp, anggaran: as, basis: s.del.basis, kedai: out };
    }
    if (op === 'saya') {   // vendor: prestasi sendiri + apa yang perlu untuk dapat lencana
      const uid = requireAuth(req); if (!lp) return { ok: true, enabled: false };
      const k = ((await stats()).kedai || {})[uid] || { n: 0, acc: 0, can: 0, prep: null, pantas: false };
      const perlu = [];
      if (k.n < MIN_N) perlu.push('Lengkapkan ' + (MIN_N - k.n) + ' pesanan lagi (30 hari)');
      if (k.acc < 90) perlu.push('Terima ≥90% pesanan (kini ' + k.acc + '%)');
      if (k.can > 5) perlu.push('Kurangkan batal selepas terima ≤5% (kini ' + k.can + '%)');
      if (k.prep == null) perlu.push('Tekan "Tandakan siap" bila makanan siap supaya masa sedia dikira');
      else if (k.prep > 20) perlu.push('Masa sedia ≤20 min (kini ~' + k.prep + ' min)');
      return { ok: true, enabled: true, s: k, perlu, syarat: { n: MIN_N, acc: 90, can: 5, prep: 20 } };
    }
    if (op === 'zon') {   // rider diluluskan: zon sibuk berhampiran untuk jam ini & jam seterusnya
      const uid = requireAuth(req); if (!zs) return { ok: true, enabled: false };
      const rd = (await val('riders/' + uid)) || {};
      if (rd.approved !== true || rd.suspended === true) throw new HttpsError('permission-denied', 'Hanya Rider yang diluluskan.');
      const s = await stats(), p = ok(d) ? { lat: +d.lat, lng: +d.lng } : null, h = hourMY(Date.now()), h2 = (h + 1) % 24;
      const near = (s.zon || []).map((z) => Object.assign({}, z, { km: p ? Math.round(km(p.lat, p.lng, z.lat, z.lng) * 10) / 10 : null })).filter((z) => z.km == null || z.km <= 15);
      const jam = new Array(24).fill(0); near.forEach((z) => z.h.forEach((n, i) => { jam[i] += n; }));
      const top = near.map((z) => ({ lat: z.lat, lng: z.lng, nm: z.nm, km: z.km, n: z.h[h] + z.h[h2] })).filter((z) => z.n > 0).sort((a, b) => b.n - a.n).slice(0, 5);
      return { ok: true, enabled: true, jamIni: h, top, jam, hari: 30 };
    }
    if (op === 'segar') { if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.'); const s = await compute(Date.now()); await db.ref('pantas/cache').set(s); return { ok: true, kedai: Object.keys(s.kedai).length, zon: s.zon.length, del: s.del }; }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  return { api, compute, eta };
};
