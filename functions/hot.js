/* MYRIDERKU — 🔥 HOT 24 Tempatan + Share Engine (kos sifar).
   HOT 24: apa yang sedang hangat di kawasan pengguna dalam 24 jam lalu, dari DATA SEBENAR sahaja:
     • Kedai     : pesanan kedai sebenar (vorders, bukan batal/tolak/belum bayar) + lawatan unik dari pautan dikongsi + kongsian
     • Menu      : item paling banyak dipesan (kuantiti) dalam 24 jam
     • Komuniti  : siaran komuniti paling banyak suka/komen dalam 24 jam
   Tiada angka jualan/pesanan sebenar kedai lain dipaparkan, hanya kedudukan & label (🔥 Paling laris / ⬆️ Sedang naik).
   Tiada gosip/berita/skandal: hanya kedai, menu & siaran komuniti yang sudah melalui moderasi sedia ada.
   Share Engine: rekod setiap kongsian (saluran) dan lawatan unik dari pautan dikongsi (?s=1). Satu kiraan sehari bagi setiap
   pengguna × sasaran (tidak boleh "digodam" dengan tekan berulang). Tiada ganjaran wang baharu — rujukan kekal satu peringkat
   melalui sistem Affiliate sedia ada.
   Data: hot/s/{ymd}/{vendor} (kongsian), hot/vi/{ymd}/{vendor} (lawatan unik), hot/g/{ymd}/{hash} (penghadang),
         hot/snap/{area|_all} (cache 5 minit). Hari lama (>3 hari) dibersihkan semasa pengiraan.
   Suis Admin: hot24 (lalai MATI). */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const crypto = require('crypto');
const MYT = 8 * 3600e3, DAY = 864e5, TTL = 5 * 60e3;
const ymd = (t) => new Date(t + MYT).toISOString().slice(0, 10).replace(/-/g, '');
const UID = /^[A-Za-z0-9_-]{6,128}$/, PID = /^[A-Za-z0-9_-]{1,64}$/, POST = /^-?[A-Za-z0-9_-]{6,40}$/;
const CH = ['wa', 'fb', 'tg', 'x', 'copy', 'native', 'poster'];
const BAD = ['batal', 'tolak', 'dibatalkan', 'cancelled'];

/** Skor kedai (fungsi tulen, diuji): pesanan berat 3, lawatan dari kongsian 1, kongsian 0.5. */
function score(x) { return (Number(x.o) || 0) * 3 + (Number(x.v) || 0) + (Number(x.s) || 0) * 0.5; }
/** Label tanpa angka sebenar. */
function tag(rank, x) {
  if (rank === 0 && (Number(x.o) || 0) >= 3) return '🔥 Paling laris';
  if ((Number(x.o) || 0) >= 5) return '🔥 Laris hari ini';
  if ((Number(x.v) || 0) + (Number(x.s) || 0) >= 3) return '📣 Ramai kongsi';
  return '⬆️ Sedang naik';
}

module.exports = (db, requireAuth, isAdmin, deps) => {
  deps = deps || {};
  const feat = deps.feat, kawasan = deps.kawasan, nowFn = deps.now || (() => Date.now());
  const val = async (p) => (await db.ref(p).once('value')).val();
  const need = async () => { const f = (await feat.api.featureFlags()).flags; if (!f.hot24) throw new HttpsError('failed-precondition', 'HOT 24 belum diaktifkan oleh Pasukan MYRIDERKU.'); };
  const days2 = (now) => [ymd(now), ymd(now - DAY)];
  const sumDays = (o, k, now) => days2(now).reduce((a, d) => a + (Number(((o || {})[d] || {})[k]) || 0), 0);   // hari ini + semalam (≈24 jam)
  const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  const img = (k, s) => (s.coverV ? { cv: String(s.coverV) } : (/^https:\/\/[^\s"'<>]{8,400}$/.test(String(s.thumb || '')) ? { th: String(s.thumb) } : {}));

  /** Penghadang: sekali sehari bagi setiap kunci. true = kali pertama. */
  async function once(key, now) {
    const h = crypto.createHash('sha256').update(key).digest('hex').slice(0, 32);
    const r = await db.ref('hot/g/' + ymd(now) + '/' + h).transaction((v) => (v ? undefined : 1));
    return r.committed;
  }
  const bump = (p) => db.ref(p).transaction((n) => (Number(n) || 0) + 1);

  async function cleanup(now) {
    const keep = new Set([0, 1, 2].map((i) => ymd(now - i * DAY)));
    for (const b of ['s', 'vi', 'g']) {
      const ks = Object.keys((await db.ref('hot/' + b).orderByKey().limitToFirst(10).once('value')).val() || {});
      const up = {}; for (const k of ks) if (!keep.has(k)) up['hot/' + b + '/' + k] = null;
      if (Object.keys(up).length) await db.ref().update(up);
    }
  }

  /** Kira HOT 24 bagi satu kawasan (atau semua). */
  async function compute(area, now) {
    const key = area || '_all';
    const c = await val('hot/snap/' + key);
    if (c && now - Number(c.at) < TTL && c.data) { try { return JSON.parse(c.data); } catch (_) {} }
    const [shops, arch, A, S, V] = await Promise.all([val('vshops'), val('settings/vendorArchive'), kawasan.areas(), val('hot/s'), val('hot/vi')]);
    const from = now - DAY, list = [];
    for (const [k, s] of Object.entries(shops || {})) {
      if (!s || s.suspended === true || (arch || {})[k] || !UID.test(k)) continue;
      if (area && kawasan.areaOf(s, A) !== area) continue;
      list.push([k, s]);
    }
    const stat = {}, items = {};
    await Promise.all(list.map(async ([k, s]) => {
      const vo = (await db.ref('vorders/' + k).orderByChild('createdAt').startAt(from).endAt(now).once('value')).val() || {};
      let o = 0;
      for (const x of Object.values(vo)) {
        if (!x || BAD.includes(x.status) || x.payHold) continue;
        o++;
        for (const it of Object.values(x.items || {})) {
          if (!it || !PID.test(String(it.id || ''))) continue;
          const ik = k + '|' + it.id, cur = items[ik] || (items[ik] = { k, id: String(it.id), n: clean(it.n, 60), q: 0, o: 0 });
          cur.q += Math.min(50, Math.max(0, Number(it.q) || 0)); cur.o++;
        }
      }
      stat[k] = { o, v: sumDays(V, k, now), s: sumDays(S, k, now) };
    }));
    const byK = Object.fromEntries(list);
    const kedai = Object.entries(stat).filter(([, x]) => score(x) >= 2 && (x.o >= 1 || x.v + x.s >= 3))
      .sort((a, b) => score(b[1]) - score(a[1]) || b[1].o - a[1].o).slice(0, 10)
      .map(([k, x], i) => Object.assign({ k, n: clean(byK[k].name, 60), cat: clean(byK[k].cat, 40), open: !!byK[k].open, tag: tag(i, x) }, img(k, byK[k])));
    // Menu: sekurang-kurangnya 2 pesanan berbeza (elak satu pesanan besar menguasai), satu item terbaik bagi setiap kedai dahulu
    const seen = {}, menu = [];
    for (const it of Object.values(items).filter((x) => x.o >= 2).sort((a, b) => b.o - a.o || b.q - a.q)) {
      if ((seen[it.k] || 0) >= 2) continue; seen[it.k] = (seen[it.k] || 0) + 1;
      menu.push({ k: it.k, id: it.id, n: it.n, shop: clean(byK[it.k].name, 60), tag: menu.length === 0 ? '🔥 Paling banyak dipesan' : '⭐ Pilihan ramai' });
      if (menu.length >= 8) break;
    }
    // Komuniti: siaran 24 jam terakhir (sudah lepas tapisan & tidak disembunyikan)
    const posts = (await db.ref('social/posts').orderByKey().limitToLast(200).once('value')).val() || {};   // kunci push = kronologi; tiada indeks baharu
    const komuniti = Object.entries(posts).filter(([, p]) => p && !p.hidden && !p.deleted && Number(p.at) >= from)
      .map(([id, p]) => ({ id, t: clean(p.text, 90), n: clean(p.n, 30), sc: (Number(p.likes) || 0) + 2 * (Number(p.comments) || 0) }))
      .filter((p) => p.sc >= 2).sort((a, b) => b.sc - a.sc).slice(0, 3).map(({ id, t, n }) => ({ id, t, n }));
    const out = { area: area || null, areaN: area && A[area] ? A[area].n : null, at: now, kedai, menu, komuniti };
    await db.ref('hot/snap/' + key).set({ at: now, data: JSON.stringify(out) });
    if (!c || now - Number(c.at) > 6 * 3600e3) cleanup(now).catch(() => {});
    return out;
  }

  const api = {};
  api.hot = async (req) => {
    const d = req.data || {}, op = String(d.op || 'top'), now = nowFn();
    await need();
    if (op === 'top') {
      const A = await kawasan.areas();
      let area = typeof d.area === 'string' && A[d.area] ? d.area : null;
      if (!area && Number.isFinite(+d.lat) && Number.isFinite(+d.lng) && (+d.lat || +d.lng)) area = kawasan.areaOf({ lat: +d.lat, lng: +d.lng }, A);
      let r = await compute(area, now);
      if (area && !r.kedai.length && !r.menu.length) r = Object.assign({}, await compute(null, now), { fallback: true, wanted: A[area] ? A[area].n : null });
      return Object.assign({ ok: true, areas: Object.entries(A).map(([k, a]) => ({ k, n: a.n })) }, r);
    }
    const uid = requireAuth(req);
    const k = String(d.k || '');
    if (!UID.test(k)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
    const s = await val('vshops/' + k);
    if (!s || s.suspended === true) throw new HttpsError('not-found', 'Kedai tidak ditemui.');
    if (op === 'share') {     // pengguna menekan butang kongsi (WhatsApp/Facebook/…)
      const ch = CH.includes(d.ch) ? d.ch : 'native';
      const counted = uid !== k && await once('s|' + uid + '|' + k, now);   // pemilik kedai berkongsi kedai sendiri: tidak dikira dalam HOT
      if (counted) await bump('hot/s/' + ymd(now) + '/' + k);
      await bump('hot/ch/' + ymd(now).slice(0, 6) + '/' + ch).catch(() => {});   // statistik saluran bulanan (Admin)
      return { ok: true, counted };
    }
    if (op === 'visit') {     // pelawat membuka pautan yang dikongsi (?s=1)
      const counted = uid !== k && await once('v|' + uid + '|' + k, now);
      if (counted) await bump('hot/vi/' + ymd(now) + '/' + k);
      return { ok: true, counted };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  api._compute = compute;
  return { api };
};
module.exports.score = score;
module.exports.tag = tag;
