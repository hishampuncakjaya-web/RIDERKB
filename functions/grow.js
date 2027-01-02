/* ENJIN PERTUMBUHAN MYRIDERKU — P0 (rujuk docs/PERTUMBUHAN_VIRAL_SPESIFIKASI.md).
   Kedai Dicari · Sokong Kedai · Jemput Peniaga. Seluruh Malaysia (kawasan = negeri).
   Prinsip:
   - Data SEBENAR sahaja: pesanan Tempah yang benar-benar selesai, carian tanpa hasil (pengguna log masuk, dihash),
     sokongan pengguna sebenar. Tiada nombor rekaan; kiraan hanya dipaparkan bila mencapai ambang.
   - Nama kedai TIDAK dipaparkan kepada umum sebelum Pasukan Pengesahan meluluskan (status 'semakan' → 'dicari').
   - Tiada wang, komisen, wallet atau ledger disentuh. Ganjaran jemputan hanya melalui Program Pembimbing sedia ada
     (?ref=KOD) — tiada ganjaran berganda, tiada hak Pembimbing automatik.
   - grow/* hanya ditulis pelayan (rules: tiada akses klien — lalai ditolak).
   Data:
     grow/cand/{cid}            = { name, nameKey, cat, area, geo, src:{orders,misses,supporters,suggest}, status, vendorUid?, by?, createdAt, updatedAt }
     grow/cand/{cid}/ord/{oid}  = masa selesai (indeks idempoten pesanan)
     grow/candKey/{area}/{key}  = cid
     grow/misses/{area}/{h}/{uh}= ymd   ·  grow/missName/{area}/{h} = nama
     grow/support/{cid}/{uid}   = { at, ok }   (ok=false: akaun < 24 jam / disekat — direkod tetapi tidak dikira)
     grow/inv/{tok}             = { cid, by, role, code, at, exp }   ·  grow/invBy/{uid}/{cid} = tok
     grow/ordSeen/{oid}         = 1   ·  grow/rl/{ymd}/{uid}/{kind} = n   ·  grow/log/{id}
   Suis Kunci Ciri: kedaiDicari, sokongKedai, jemputPeniaga (lalai TUTUP). */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const { tx } = require('./lib/tx');
const crypto = require('crypto');
const { screen } = require('./social');

const STATES = ['Johor', 'Kedah', 'Kelantan', 'Melaka', 'Negeri Sembilan', 'Pahang', 'Perak', 'Perlis', 'Pulau Pinang', 'Sabah', 'Sarawak', 'Selangor', 'Terengganu', 'W.P. Kuala Lumpur', 'W.P. Labuan', 'W.P. Putrajaya'];
const OTHER = 'Lain-lain';
const DEF = { missMin: 3, missDays: 30, supportShow: 5, invOrdersMin: 3, invDays: 90, invPerDayVendor: 5, invPerDayRider: 0, invPerDayCustomer: 3, invExpDays: 14, suggestPerDay: 5, missPerDay: 20, scoutPerDay: 20, missionMin: 2, battleActivate: 10, battleOrderCap: 30 };
const SHOW = ['dicari', 'dijemput', 'mendaftar', 'aktif'];
const OPEN = ['dicari', 'dijemput'];
const BUY = { 'Tapau Makanan': 'makan', 'Beli Barang / Pasar': 'barang' };
const CATS = { makan: 'Makanan & Minuman', barang: 'Barang / Pasar', lain: 'Lain-lain' };
const UID = /^[A-Za-z0-9_-]{1,128}$/;
const KEY = /^-?[A-Za-z0-9_-]{6,40}$/;
const TOK = /^[a-z0-9]{16,32}$/;
const MYT = 8 * 3600 * 1000, DAY = 864e5;
const ymd = (t) => new Date(t + MYT).toISOString().slice(0, 10).replace(/-/g, '');
const h24 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 24);
const slug = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const nameKey = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/\b(kedai|restoran|restaurant|rest|cafe|kafe|warung|gerai|stall|the|dan|and|sdn|bhd|enterprise|ent)\b/g, ' ').replace(/[^a-z0-9]+/g, '').slice(0, 40);
const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001F\u007F<>"`]/g, ' ').replace(/\s{2,}/g, ' ').trim().slice(0, max);
const short = (n, fb) => { const p = String(n || fb || '').replace(/[<>]/g, '').trim().split(/\s+/); return (p[0] || fb).slice(0, 14) + (p[1] ? ' ' + p[1][0].toUpperCase() + '.' : ''); };

/** Poskod Malaysia → negeri (julat rasmi Pos Malaysia, dipermudah). */
function stateFromPostcode(pc) {
  const n = Math.floor(Number(pc) / 1000);
  if (!Number.isFinite(n)) return null;
  const R = [[1, 2, 'Perlis'], [5, 9, 'Kedah'], [10, 14, 'Pulau Pinang'], [15, 18, 'Kelantan'], [20, 24, 'Terengganu'], [25, 28, 'Pahang'], [39, 39, 'Pahang'], [49, 49, 'Pahang'],
    [30, 36, 'Perak'], [40, 48, 'Selangor'], [63, 68, 'Selangor'], [50, 60, 'W.P. Kuala Lumpur'], [62, 62, 'W.P. Putrajaya'], [70, 73, 'Negeri Sembilan'], [75, 78, 'Melaka'],
    [79, 86, 'Johor'], [87, 87, 'W.P. Labuan'], [88, 91, 'Sabah'], [93, 98, 'Sarawak']];
  const r = R.find(([a, b]) => n >= a && n <= b);
  return r ? r[2] : null;
}
/** Negeri daripada alamat (poskod dahulu, kemudian nama negeri). */
function stateOf(addr) {
  const s = String(addr || '');
  const pc = (s.match(/\b(\d{5})\b/g) || []).map(stateFromPostcode).find(Boolean);
  if (pc) return pc;
  const low = s.toLowerCase();
  if (/kuala lumpur/.test(low)) return 'W.P. Kuala Lumpur';
  if (/putrajaya/.test(low)) return 'W.P. Putrajaya';
  if (/labuan/.test(low)) return 'W.P. Labuan';
  if (/penang|pulau pinang/.test(low)) return 'Pulau Pinang';
  if (/negeri sembilan|\bn\.?\s?sembilan/.test(low)) return 'Negeri Sembilan';
  if (/malacca|melaka/.test(low)) return 'Melaka';
  return STATES.find((x) => !/^W\.P\./.test(x) && low.includes(x.toLowerCase())) || null;
}
/** Poskod & bandar daripada alamat ("…, 15050 Kota Bharu, Kelantan") — kawasan misi (P1). */
function pcOf(addr) {
  const m = /\b(\d{5})\b\s*,?\s*([A-Za-z][A-Za-z .'-]{2,30})?/.exec(String(addr || ''));
  if (!m || !stateFromPostcode(m[1])) return { pc: null, town: null };
  const town = m[2] ? clean(m[2].replace(/\s+(malaysia|kelantan|terengganu|selangor|johor|kedah|perak|pahang|melaka|sabah|sarawak|perlis)$/i, ''), 30) : null;
  return { pc: m[1], town: town && !/^(malaysia)$/i.test(town) ? town : null };
}
const MYT_WEEK = (t) => { const d = new Date(t + MYT), day = (d.getUTCDay() + 6) % 7; return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day) - MYT; };   // Isnin 00:00 MYT
const normArea = (a) => { const s = String(a || '').trim(); return STATES.find((x) => x.toLowerCase() === s.toLowerCase()) || OTHER; };

/** Nama kedai daripada teks (segmen pertama). null jika kelihatan seperti alamat rumah / nombor telefon / terlalu umum. */
function shopName(raw) {
  let s = clean(String(raw || '').split(/[,\n|]/)[0], 80);
  s = s.replace(/^\s*(kedai|restoran)\s*:\s*/i, '').trim();
  if (s.length < 3 || s.length > 60) return null;
  if (/\d{6,}|(\+?6?0)1\d[\s.-]?\d{3,4}[\s.-]?\d{3,4}/.test(s)) return null;                         // telefon / no. akaun
  if (/^(no\.?|lot|jalan|jln|lorong|lrg|kg\.?|kampung|kampong|taman|tmn|blok|block|unit|rumah|flat|pangsapuri|apartment|kondo|condo|lebuh|persiaran|simpang)\b/i.test(s)) return null;
  if (/^\d/.test(s) || /\brumah\b/i.test(s)) return null;
  if (/^(lokasi saya|lokasi semasa|my location|pin|current location|rumah saya|tempat kerja|pejabat)$/i.test(s)) return null;
  if (!/[a-z]{2,}/i.test(s)) return null;
  const k = nameKey(s); if (k.length < 3) return null;
  try { screen(s, 'Nama'); } catch (_) { return null; }
  return s;
}

module.exports = (db, requireAuth, isAdmin, feat, opts = {}) => {
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = (k) => feat.isOn(k);
  const need = async (k, label) => { if (!(await on(k))) throw new HttpsError('failed-precondition', label + ' belum diaktifkan oleh Pasukan MYRIDERKU.'); };
  const cfg = async () => Object.assign({}, DEF, (await val('settings/grow')) || {});
  const push = opts.push || null;
  const ensureCode = opts.ensureCode || (async (uid) => ((await val('pembimbing/' + uid)) || {}).code || null);
  const accountCreated = opts.accountCreated || (async () => { throw new Error('tiada'); });

  async function limit(uid, kind, perDay) {
    if (!perDay) return;   // 0 = tiada had (keputusan Pengasas: jemputan Rider tanpa had)
    let err = null;
    await tx(db.ref('grow/rl/' + ymd(Date.now()) + '/' + uid + '/' + kind), (c) => { err = null; c = Number(c) || 0; if (c >= perDay) { err = 1; return; } return c + 1; });
    if (err) throw new HttpsError('resource-exhausted', 'Had harian dicapai. Cuba lagi esok.');
  }
  /** Akaun dikira untuk sokongan: ≥ 24 jam dan tidak disekat. */
  async function counted(uid) {
    const [c, r, v, ban] = await Promise.all(['customers/', 'riders/', 'vendors/', 'social/banned/'].map((p) => val(p + uid)));
    if (ban || (c && c.status === 'blocked') || (r && r.suspended === true) || (v && v.suspended === true)) return false;
    let born = null;
    try { born = await accountCreated(uid); } catch (_) { born = null; }
    if (!Number.isFinite(born)) born = Math.min(...[c, r, v].map((x) => Number(x && x.createdAt)).filter((n) => n > 0), Infinity);
    return Number.isFinite(born) && Date.now() - born >= DAY;
  }
  async function log(type, x) { await db.ref('grow/log').push(Object.assign({ type, at: Date.now() }, x)); }
  /** Kaunter corong harian (metrik Admin): grow/stats/{ymd}/{kunci}. Ralat diabaikan. */
  const STATK = /^[a-z]+(_[a-z]+)?$/;
  async function stat(k, n) { if (!STATK.test(k)) return; try { await tx(db.ref('grow/stats/' + ymd(Date.now()) + '/' + k), (c) => (Number(c) || 0) + (n || 1)); } catch (_) {} }

  /** Cari atau cipta calon (status 'semakan'). Pulangkan cid. */
  async function upsert(name, area, cat, geo, srcKey, by, extra) {
    extra = extra || {};
    const a = slug(area) || 'lain-lain', k = nameKey(name);
    const newId = db.ref('grow/cand').push().key; let cid = null;
    await tx(db.ref('grow/candKey/' + a + '/' + k), (c) => { cid = c || newId; return cid; });
    const now = Date.now();
    await tx(db.ref('grow/cand/' + cid), (c) => {
      if (c) { c.updatedAt = now; if (!c.geo && geo) c.geo = geo; if (!c.pc && extra.pc) { c.pc = extra.pc; c.town = extra.town || null; } if (extra.scoutBy && !c.scoutBy) { c.scoutBy = extra.scoutBy; c.scoutN = extra.scoutN; c.scoutRole = extra.scoutRole; } if (extra.tel && !c.tel) c.tel = extra.tel; if (extra.jenis && !c.jenis) c.jenis = extra.jenis; return c; }
      return { name, nameKey: k, cat: CATS[cat] ? cat : 'lain', area, geo: geo || null, pc: extra.pc || null, town: extra.town || null, src: { orders: 0, misses: 0, supporters: 0, suggest: srcKey === 'suggest' ? 1 : 0, scout: srcKey === 'scout' ? 1 : 0 }, status: 'semakan', by: by || null,
        scoutBy: extra.scoutBy || null, scoutN: extra.scoutN || null, scoutRole: extra.scoutRole || null, tel: extra.tel || null, jenis: extra.jenis || null, createdAt: now, updatedAt: now };
    });
    return cid;
  }
  async function recountSupport(cid) {
    const s = (await val('grow/support/' + cid)) || {};
    const n = Object.values(s).filter((x) => x && x.ok).length;
    await db.ref('grow/cand/' + cid + '/src/supporters').set(n);
    return n;
  }
  async function recentOrders(cid, days) {
    const o = (await val('grow/cand/' + cid + '/ord')) || {}, since = Date.now() - days * DAY;
    return Object.values(o).filter((t) => Number(t) >= since).length;
  }
  function pub(id, c, C, mine) {
    const s = c.src || {};
    return { id, name: c.name, cat: c.cat, catN: CATS[c.cat] || CATS.lain, area: c.area, status: c.status,
      supporters: (s.supporters || 0) >= C.supportShow ? s.supporters : null,   // bawah ambang: tidak dipaparkan
      hot: (s.orders || 0) + (s.misses || 0) + (s.supporters || 0), mine: !!mine, pc: c.pc || null, town: c.town || null,
      scoutN: c.status !== 'semakan' && c.scoutN ? c.scoutN : null,
      wa: c.status !== 'semakan' && /^601\d{8,9}$/.test(c.tel || '') ? c.tel : null, tel: c.status !== 'semakan' && c.tel ? '+' + c.tel : null };   // nombor PERNIAGAAN (dari Scout, disemak Admin) untuk butang jemput
  }

  /* ---------- Kedai Dicari: pesanan Tempah selesai (dipanggil selepas Rider tekan Selesai) ---------- */
  async function onOrderDone(orderId) {
    if (!KEY.test(String(orderId || '')) || !(await on('kedaiDicari'))) return { ok: false };
    const o = await val('orders/' + orderId);
    if (!o || o.status !== 'selesai' || !BUY[o.service] || (o.marketplace && o.marketplace.vendorUid) || o.vendorUid || o.vendorId) return { ok: false };
    const name = shopName(o.pick && o.pick.addr); if (!name) return { ok: false };
    let first = false;
    await tx(db.ref('grow/ordSeen/' + orderId), (c) => { first = !c; return 1; });
    if (!first) return { ok: false, dup: true };
    const lat = Number(o.pick.lat), lng = Number(o.pick.lng);
    const geo = Number.isFinite(lat) && Number.isFinite(lng) ? { lat: Math.round(lat * 200) / 200, lng: Math.round(lng * 200) / 200 } : null;   // ~500 m
    const area = stateOf(o.pick.addr) || OTHER;
    const cid = await upsert(name, area, BUY[o.service], geo, 'orders', null, pcOf(o.pick.addr));
    stat('order');
    const t = Number(o.t && o.t.selesai) || Date.now();
    await db.ref('grow/cand/' + cid + '/ord/' + orderId).set(t);
    await tx(db.ref('grow/cand/' + cid + '/src/orders'), (c) => (Number(c) || 0) + 1);
    return { ok: true, cid };
  }

  /* ---------- Pengguna ---------- */
  const ops = {};
  ops.list = async (uid, d) => {
    const [kd, sk, ji] = await Promise.all([on('kedaiDicari'), on('sokongKedai'), on('jemputPeniaga')]);
    if (!kd && !sk) return { ok: true, on: false, items: [], states: STATES };
    const C = await cfg(), area = d.area ? normArea(d.area) : null;
    const all = (await val('grow/cand')) || {};
    let items = Object.entries(all).filter(([, c]) => c && SHOW.includes(c.status) && c.status !== 'aktif' && (!area || c.area === area));
    const mine = uid ? await Promise.all(items.map(([id]) => val('grow/support/' + id + '/' + uid))) : [];
    items = items.map(([id, c], i) => pub(id, c, C, mine[i])).sort((a, b) => b.hot - a.hot).slice(0, 60);
    let one = null;
    if (d.c && KEY.test(String(d.c))) { const c = all[d.c]; if (c && SHOW.includes(c.status)) one = pub(String(d.c), c, C, uid ? await val('grow/support/' + d.c + '/' + uid) : false); }
    const [kad, kaw] = await Promise.all([on('kadViral'), on('cabaranKawasan')]);
    return { ok: true, on: true, sokong: sk, jemput: ji, kad, kawasan: kaw, items, one, states: STATES, area };
  };
  ops.support = async (uid, d) => {
    await need('sokongKedai', 'Sokong Kedai');
    if (!uid) throw new HttpsError('unauthenticated', 'Sila log masuk untuk menyokong kedai.');
    const cid = String(d.c || ''); if (!KEY.test(cid)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
    const c = await val('grow/cand/' + cid);
    if (!c || !SHOW.includes(c.status)) throw new HttpsError('not-found', 'Kedai ini tiada dalam senarai Kedai Dicari.');
    const ref = db.ref('grow/support/' + cid + '/' + uid);
    if (d.on === false) { await ref.remove(); return { ok: true, on: false, supporters: await recountSupport(cid) }; }
    await limit(uid, 'support', 60);
    if (!(await val('grow/support/' + cid + '/' + uid))) { await ref.set({ at: Date.now(), ok: await counted(uid) }); stat('support'); }
    const n = await recountSupport(cid), C = await cfg();
    return { ok: true, on: true, supporters: n >= C.supportShow ? n : null };
  };
  ops.suggest = async (uid, d) => {
    await need('sokongKedai', 'Cadang Kedai');
    if (!uid) throw new HttpsError('unauthenticated', 'Sila log masuk untuk mencadangkan kedai.');
    const raw = clean(d.name, 60);
    screen(raw, 'Nama kedai');
    const name = shopName(raw);
    if (!name) throw new HttpsError('invalid-argument', 'Tulis nama kedai sahaja (bukan alamat rumah atau nombor telefon).');
    const C = await cfg();
    await limit(uid, 'suggest', C.suggestPerDay);
    const area = normArea(d.area), cat = CATS[d.cat] ? d.cat : 'lain';
    const cid = await upsert(name, area, cat, null, 'suggest', uid);
    const c = await val('grow/cand/' + cid);
    if (!(await val('grow/support/' + cid + '/' + uid))) await db.ref('grow/support/' + cid + '/' + uid).set({ at: Date.now(), ok: await counted(uid) });
    await recountSupport(cid);
    await log('suggest', { cid, by: uid }); stat('suggest');
    return { ok: true, id: cid, status: c.status, review: c.status === 'semakan' };
  };
  ops.logMiss = async (uid, d) => {
    if (!uid || !(await on('kedaiDicari'))) return { ok: true, skipped: true };
    const name = shopName(d.q); if (!name) return { ok: true, skipped: true };
    const C = await cfg();
    try { await limit(uid, 'miss', C.missPerDay); } catch (_) { return { ok: true, skipped: true }; }
    const area = normArea(d.area), a = slug(area), h = h24('n|' + nameKey(name)), uh = h24('u|' + uid);
    await db.ref('grow/misses/' + a + '/' + h + '/' + uh).set(ymd(Date.now()));
    await db.ref('grow/missName/' + a + '/' + h).set(name);
    const since = ymd(Date.now() - C.missDays * DAY);
    const n = Object.values((await val('grow/misses/' + a + '/' + h)) || {}).filter((y) => String(y) >= since).length;
    let cid = await val('grow/candKey/' + a + '/' + nameKey(name));
    if (!cid && n >= C.missMin) cid = await upsert(name, area, 'lain', null, 'misses');
    if (cid) await db.ref('grow/cand/' + cid + '/src/misses').set(n);
    stat('miss');
    return { ok: true };
  };
  /** Jemput Peniaga — Rider / Vendor yang diluluskan, atau Pelanggan berdaftar (≥ 24 jam); persetujuan wajib. */
  ops.invite = async (uid, d) => {
    await need('jemputPeniaga', 'Jemput Peniaga');
    if (!uid) throw new HttpsError('unauthenticated', 'Sila log masuk.');
    if (d.consent !== true) throw new HttpsError('failed-precondition', 'Sahkan dahulu bahawa anda mengenali peniaga ini dan akan berkongsi pautan secara sopan.');
    const cid = String(d.c || ''); if (!KEY.test(cid)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
    const [r, v] = await Promise.all([val('riders/' + uid), val('vendors/' + uid)]);
    const okR = r && r.approved === true && r.suspended !== true, okV = v && v.approved === true && v.suspended !== true;
    let role = d.as === 'vendor' && okV ? 'vendor' : d.as === 'customer' ? null : okR ? 'rider' : okV ? 'vendor' : null, cu = null;
    // Pelanggan berdaftar juga boleh menjemput (strategi MYRIDERKU merebak): akaun ≥ 24 jam, tidak disekat, had harian.
    if (!role) { cu = await val('customers/' + uid); if (cu && cu.status !== 'blocked' && await counted(uid)) role = 'customer'; }
    if (!role && d.as === 'customer') throw new HttpsError('permission-denied', 'Jemput Peniaga dibuka untuk akaun Pelanggan berdaftar yang berumur sekurang-kurangnya 24 jam. Cuba lagi esok.');
    if (!role) throw new HttpsError('permission-denied', 'Hanya Rider, Vendor atau Pelanggan berdaftar boleh menjemput peniaga.');
    const c = await val('grow/cand/' + cid);
    if (!c || !OPEN.includes(c.status)) throw new HttpsError('failed-precondition', 'Kedai ini tidak lagi menerima jemputan.');
    const C = await cfg(), now = Date.now();
    const prev = await val('grow/invBy/' + uid + '/' + cid);
    if (prev) { const iv = await val('grow/inv/' + prev); if (iv && iv.exp > now) return { ok: true, tok: prev, url: 'jemput.html?i=' + prev, again: true }; }
    await limit(uid, 'invite', role === 'rider' ? C.invPerDayRider : role === 'customer' ? (C.invPerDayCustomer || 3) : C.invPerDayVendor);
    const code = await ensureCode(uid);
    const tok = crypto.randomBytes(12).toString('hex').slice(0, 20);
    const name = role === 'vendor' ? clean(((await val('vshops/' + uid)) || {}).name || v.shop || 'Kedai MYRIDERKU', 30) : role === 'customer' ? short(cu && cu.name, 'Pelanggan MYRIDERKU') : short(r.name, 'Rider');
    await db.ref('grow/inv/' + tok).set({ cid, by: uid, role, n: name, code: code || null, at: now, exp: now + C.invExpDays * DAY });
    await db.ref('grow/invBy/' + uid + '/' + cid).set(tok);
    if (c.status === 'dicari') await db.ref('grow/cand/' + cid).update({ status: 'dijemput', updatedAt: now });
    await log('invite', { cid, by: uid, role }); stat('invite');
    await db.ref('grow/cand/' + cid + '/invitedBy').transaction((x) => x || { uid, n: name, role });
    return { ok: true, tok, url: 'jemput.html?i=' + tok };
  };
  /** Laman jemputan awam: data sebenar sahaja, kiraan bawah ambang tidak dipaparkan. */
  ops.invitePublic = async (uid, d) => {
    await need('jemputPeniaga', 'Jemput Peniaga');
    const tok = String(d.i || ''); if (!TOK.test(tok)) throw new HttpsError('invalid-argument', 'Pautan jemputan tidak sah.');
    const iv = await val('grow/inv/' + tok); if (!iv) throw new HttpsError('not-found', 'Pautan jemputan tidak ditemui.');
    const c = (await val('grow/cand/' + iv.cid)) || {}, C = await cfg();
    if (!SHOW.includes(c.status)) throw new HttpsError('not-found', 'Jemputan ini tidak lagi sah.');
    const ord = await recentOrders(iv.cid, C.invDays), sup = (c.src && c.src.supporters) || 0;
    await tx(db.ref('grow/inv/' + tok + '/views'), (x) => (Number(x) || 0) + 1); stat('invview');
    return { ok: true, c: iv.cid, name: c.name, area: c.area, catN: CATS[c.cat] || CATS.lain, status: c.status,
      orders: ord >= C.invOrdersMin ? ord : null, days: C.invDays, supporters: sup >= C.supportShow ? sup : null,
      by: iv.n, role: iv.role, code: iv.code || null, expired: Date.now() > iv.exp };
  };
  /** Vendor baharu mendaftar daripada jemputan: pautkan calon (status 'mendaftar'). Admin aktifkan selepas lulus. */
  ops.claim = async (uid, d) => {
    if (!uid) throw new HttpsError('unauthenticated', 'Sila log masuk.');
    if (!(await on('jemputPeniaga')) && !(await on('kedaiDicari'))) return { ok: true, skipped: true };
    const cid = String(d.c || ''); if (!KEY.test(cid)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
    if (!(await val('vendors/' + uid))) throw new HttpsError('failed-precondition', 'Lengkapkan pendaftaran kedai dahulu.');
    let res = 'tiada';
    await tx(db.ref('grow/cand/' + cid), (c) => {
      res = 'tiada'; if (c === null) return c;   // panggilan pertama boleh null (cache kosong)
      if (c.vendorUid && c.vendorUid !== uid) { res = 'diambil'; return; }
      if (!OPEN.includes(c.status) && c.vendorUid !== uid) { res = 'tutup'; return; }
      c.vendorUid = uid; c.status = 'mendaftar'; c.updatedAt = Date.now(); res = 'ok'; return c;
    });
    if (res === 'diambil') throw new HttpsError('already-exists', 'Kedai ini telah dituntut oleh akaun lain. Hubungi Pasukan Sokongan MYRIDERKU.');
    if (res !== 'ok') throw new HttpsError('failed-precondition', 'Jemputan ini tidak lagi sah.');
    await log('claim', { cid, by: uid }); stat('claim');
    return { ok: true };
  };

  /* ---------- P1: Rider/Vendor "Saya jumpa kedai ini" (Cari Sampai Jumpa) ---------- */
  ops.scout = async (uid, d) => {
    await need('jemputPeniaga', 'Jemput Peniaga');
    if (!uid) throw new HttpsError('unauthenticated', 'Sila log masuk.');
    if (d.consent !== true) throw new HttpsError('failed-precondition', 'Sahkan dahulu bahawa ini kedai sebenar yang masih beroperasi.');
    const [r, v] = await Promise.all([val('riders/' + uid), val('vendors/' + uid)]);
    const okR = r && r.approved === true && r.suspended !== true, okV = v && v.approved === true && v.suspended !== true;
    const role = d.as === 'vendor' && okV ? 'vendor' : okR ? 'rider' : okV ? 'vendor' : null;
    if (!role) throw new HttpsError('permission-denied', 'Hanya Rider atau Vendor yang diluluskan boleh mencadangkan kedai.');
    const raw = clean(d.name, 60); screen(raw, 'Nama kedai');
    const name = shopName(raw); if (!name) throw new HttpsError('invalid-argument', 'Tulis nama kedai sahaja (bukan alamat rumah atau nombor telefon).');
    const pc = /^\d{5}$/.test(String(d.pc || '')) && stateFromPostcode(d.pc) ? String(d.pc) : null;
    if (!pc) throw new HttpsError('invalid-argument', 'Masukkan poskod kedai (5 angka) yang sah.');
    const C = await cfg(); await limit(uid, 'scout', C.scoutPerDay);
    const lat = Number(d.lat), lng = Number(d.lng);
    const geo = Number.isFinite(lat) && Number.isFinite(lng) && lat > 0.5 && lat < 7.6 && lng > 99.5 && lng < 119.5 ? { lat: Math.round(lat * 200) / 200, lng: Math.round(lng * 200) / 200 } : null;
    const town = clean(d.town, 30).replace(/[^A-Za-z .'-]/g, '').trim() || null;
    const jenis = /^(makan|runcit|farmasi|fesyen|elektronik|hadiah|servis)$/.test(String(d.jenis || '')) ? String(d.jenis) : null;
    let tel = String(d.tel || '').replace(/\D/g, ''); if (tel.startsWith('0')) tel = '6' + tel; tel = /^60\d{8,10}$/.test(tel) ? tel : null;   // nombor perniagaan (pilihan)
    const sn = role === 'vendor' ? clean(((await val('vshops/' + uid)) || {}).name || v.shop || 'Kedai MYRIDERKU', 30) : (opts.samaran && await opts.samaran.nama(uid)) || short(r.name, 'Rider');
    const cid = await upsert(name, stateFromPostcode(pc), CATS[d.cat] ? d.cat : 'lain', geo, 'scout', uid, { pc, town, scoutBy: uid, scoutN: sn, scoutRole: role, tel, jenis });
    if (jenis) { const t0 = new Date(Date.now() + 8 * 3600e3); t0.setUTCHours(0, 0, 0, 0); t0.setUTCDate(t0.getUTCDate() - ((t0.getUTCDay() + 6) % 7));
      await db.ref('jd/misi/' + uid + '/' + t0.toISOString().slice(0, 10) + '/' + jenis + '/' + cid).set(true); }   // kemajuan Misi Kategori (lencana sahaja)
    await log('scout', { cid, by: uid, role }); stat('scout');
    const c = await val('grow/cand/' + cid);
    return { ok: true, id: cid, status: c.status, review: c.status === 'semakan', mine: c.scoutBy === uid };
  };
  /** Klik pautan kongsi (?dicari=&src=) — metrik corong sahaja; dihadkan setiap calon setiap hari. */
  const SRCS = ['wa', 'fb', 'tt', 'ig', 'kongsi', 'kad', 'jejak', 'copy'];
  ops.hit = async (uid, d) => {
    const src = SRCS.includes(String(d.src)) ? String(d.src) : null; if (!src || !(await on('kedaiDicari'))) return { ok: true };
    const cid = KEY.test(String(d.c || '')) ? String(d.c) : null;
    if (cid) { let over = false; await tx(db.ref('grow/hits/' + ymd(Date.now()) + '/' + cid), (c) => { c = Number(c) || 0; over = c >= 500; return over ? c : c + 1; }); if (over) return { ok: true }; }
    stat('klik_' + src); return { ok: true };
  };
  /** Misi Kawasan (poskod) + Battle Kawasan mingguan + Scout. Data SEBENAR: kedai aktif & pesanan selesai di kedai gerakan. */
  async function boardData(area) {
    const key = 'grow/boardCache/' + (slug(area) || 'semua'), cached = await val(key), now = Date.now();
    if (cached && now - cached.at < 10 * 60 * 1000) return cached.data;
    const C = await cfg(), all = (await val('grow/cand')) || {}, wk = MYT_WEEK(now), pw = wk - 7 * DAY;
    const mis = {}, pts = { cur: {}, prev: {} }, sc = {};
    const add = (o, pc, town, n) => { if (!o[pc]) o[pc] = { pc, town: town || null, n: 0 }; o[pc].n += n; if (!o[pc].town && town) o[pc].town = town; };
    for (const [, c] of Object.entries(all)) {
      if (!c || !SHOW.includes(c.status) || (area && c.area !== area) || !c.pc) continue;
      const m = mis[c.pc] || (mis[c.pc] = { pc: c.pc, town: c.town || null, area: c.area, total: 0, aktif: 0 });
      m.total++; if (!m.town && c.town) m.town = c.town;
      if (c.status !== 'aktif' || !c.vendorUid) continue;
      m.aktif++;
      const at = Number(c.activatedAt || c.notifiedAt || 0);
      if (at >= wk) add(pts.cur, c.pc, c.town, C.battleActivate); else if (at >= pw) add(pts.prev, c.pc, c.town, C.battleActivate);
      const credit = c.scoutBy ? { uid: c.scoutBy, n: c.scoutN, role: c.scoutRole } : c.invitedBy || null;
      if (credit && credit.uid) { const s = sc[credit.uid] || (sc[credit.uid] = { n: credit.n || 'Ahli', role: credit.role || 'rider', all: 0, week: 0 }); s.all++; if (at >= wk) s.week++; }
      const vo = (await val('vorders/' + c.vendorUid)) || {};
      let cw = 0, cp = 0;
      for (const o of Object.values(vo)) {
        if (!o || o.status !== 'selesai') continue; const t = Number((o.t && o.t.selesai) || o.doneAt || o.updatedAt || o.createdAt || 0);
        if (t >= wk && cw < C.battleOrderCap) cw++; else if (t >= pw && t < wk && cp < C.battleOrderCap) cp++;
      }
      if (cw) add(pts.cur, c.pc, c.town, cw); if (cp) add(pts.prev, c.pc, c.town, cp);
    }
    const top = (o) => Object.values(o).filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 10);
    const data = {
      missions: Object.values(mis).filter((m) => m.total >= C.missionMin).sort((a, b) => (b.aktif / b.total - a.aktif / a.total) || (b.total - a.total)).slice(0, 12),
      battle: top(pts.cur), champion: top(pts.prev)[0] || null, weekStart: wk,
      scouts: await (async () => { const L = Object.entries(sc).filter(([, s]) => s.all > 0).sort(([, a], [, b]) => (b.week - a.week) || (b.all - a.all)).slice(0, 5), sm = opts.samaran ? await opts.samaran.peta(L.filter(([, s]) => s.role !== 'vendor').map(([u]) => u)) : {}; return L.map(([u, s]) => (sm[u] ? Object.assign({}, s, { n: sm[u] }) : s)); })(),
      rules: { activate: C.battleActivate, orderCap: C.battleOrderCap } };
    await db.ref(key).set({ at: now, data });
    return data;
  }
  ops.board = async (uid, d) => {
    if (!(await on('cabaranKawasan'))) return { ok: true, on: false };
    const area = d.area ? normArea(d.area) : null;
    return Object.assign({ ok: true, on: true, area }, await boardData(area === OTHER ? null : area));
  };

  async function notifySupporters(cid, c) {
    const s = (await val('grow/support/' + cid)) || {}, text = c.name + ' kini menerima pesanan di MYRIDERKU. Terima kasih atas sokongan anda!';
    const ids = Object.keys(s).filter((u) => UID.test(u));
    for (let i = 0; i < ids.length; i += 100) await Promise.all(ids.slice(i, i + 100).map(async (u) => {
      await db.ref('social/notif/' + u).push({ at: Date.now(), read: false, t: 'umum', fromN: 'MYRIDERKU', text });
      if (push && c.vendorUid) await push.toUser(u, ['customer'], { title: '🎉 Kedai yang anda sokong kini dibuka', body: text, url: 'customer-shop.html?kedai=' + c.vendorUid, tag: 'grow-' + cid }).catch(() => {});
    }));
    return ids.length;
  }

  const api = {};
  api.grow = async (req) => {
    const d = req.data || {}, op = String(d.op || '');
    if (!Object.prototype.hasOwnProperty.call(ops, op)) throw new HttpsError('invalid-argument', 'Operasi tidak dikenali.');
    let uid = req.auth ? req.auth.uid : null;
    if (!['list', 'invitePublic', 'hit', 'board'].includes(op)) requireAuth(req);
    const anon = !!(req.auth && req.auth.token && req.auth.token.firebase && req.auth.token.firebase.sign_in_provider === 'anonymous');
    if (anon && op === 'logMiss') return { ok: true, skipped: true };
    if (anon && ['support', 'suggest', 'invite', 'claim', 'scout'].includes(op)) throw new HttpsError('unauthenticated', 'Daftar atau log masuk akaun MYRIDERKU dahulu.');
    if (anon) uid = null;
    return ops[op](uid, d);
  };

  /* ---------- Admin ---------- */
  api.adminGrow = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = req.data || {}, op = String(d.op || ''), by = req.auth.uid, now = Date.now();
    const alog = (x) => db.ref('adminLogs').push(Object.assign({ type: 'grow_' + op, by, at: now }, x));
    const getC = async (id) => { if (!KEY.test(String(id || ''))) throw new HttpsError('invalid-argument', 'ID tidak sah.'); const c = await val('grow/cand/' + id); if (!c) throw new HttpsError('not-found', 'Calon tidak ditemui.'); return c; };
    if (op === 'list') {
      const all = (await val('grow/cand')) || {}, st = d.status ? String(d.status) : null;
      const rows = await Promise.all(Object.entries(all).filter(([, c]) => c && (!st || c.status === st)).map(async ([id, c]) => {
        const v = c.vendorUid ? await val('vendors/' + c.vendorUid) : null;
        return { id, name: c.name, cat: c.cat, area: c.area, status: c.status, src: c.src || {}, geo: c.geo || null, createdAt: c.createdAt, updatedAt: c.updatedAt, vendorUid: c.vendorUid || null, vendorApproved: !!(v && v.approved === true), mergedInto: c.mergedInto || null, pc: c.pc || null, town: c.town || null, scoutN: c.scoutN || null, scoutRole: c.scoutRole || null, tel: c.tel || null, invitedBy: c.invitedBy ? { n: c.invitedBy.n || null, role: c.invitedBy.role || null } : null };
      }));
      rows.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      return { ok: true, rows: rows.slice(0, 300), states: STATES, cfg: await cfg(), flags: { kedaiDicari: await on('kedaiDicari'), sokongKedai: await on('sokongKedai'), jemputPeniaga: await on('jemputPeniaga'), kadViral: await on('kadViral'), cabaranKawasan: await on('cabaranKawasan'), iklanJejak: await on('iklanJejak') } };
    }
    if (op === 'approve') {
      const c = await getC(d.id);
      if (!['semakan', 'ditolak'].includes(c.status)) throw new HttpsError('failed-precondition', 'Hanya calon dalam semakan boleh diluluskan.');
      const up = { status: 'dicari', approvedBy: by, updatedAt: now };
      if (d.name) { const n = shopName(d.name); if (!n) throw new HttpsError('invalid-argument', 'Nama tidak sah.'); up.name = n; }
      if (d.area) up.area = normArea(d.area);
      if (d.cat && CATS[d.cat]) up.cat = d.cat;
      await db.ref('grow/cand/' + d.id).update(up); await alog({ id: d.id }); return { ok: true };
    }
    if (op === 'reject' || op === 'remove') {
      await getC(d.id);
      await db.ref('grow/cand/' + d.id).update({ status: op === 'reject' ? 'ditolak' : 'dikeluarkan', updatedAt: now, note: clean(d.note, 200) || null });
      await alog({ id: d.id }); return { ok: true };
    }
    if (op === 'merge') {
      const from = await getC(d.from), into = await getC(d.into);
      if (d.from === d.into) throw new HttpsError('invalid-argument', 'Pilih dua calon berbeza.');
      const [sf, of] = await Promise.all([val('grow/support/' + d.from), val('grow/cand/' + d.from + '/ord')]);
      const up = {};
      for (const [u, s] of Object.entries(sf || {})) up['grow/support/' + d.into + '/' + u] = s;
      for (const [o, t] of Object.entries(of || {})) up['grow/cand/' + d.into + '/ord/' + o] = t;
      up['grow/cand/' + d.into + '/src/misses'] = ((into.src || {}).misses || 0) + ((from.src || {}).misses || 0);
      up['grow/cand/' + d.into + '/src/orders'] = Object.keys(Object.assign({}, (await val('grow/cand/' + d.into + '/ord')) || {}, of || {})).length;
      up['grow/cand/' + d.from + '/status'] = 'ditolak'; up['grow/cand/' + d.from + '/mergedInto'] = d.into; up['grow/cand/' + d.from + '/updatedAt'] = now;
      up['grow/candKey/' + slug(from.area) + '/' + from.nameKey] = d.into;
      await db.ref().update(up); await recountSupport(d.into); await alog({ from: d.from, into: d.into }); return { ok: true };
    }
    if (op === 'activate') {
      const c = await getC(d.id), vu = String(d.vendorUid || c.vendorUid || '');
      if (!UID.test(vu)) throw new HttpsError('invalid-argument', 'Nyatakan akaun Vendor.');
      const v = await val('vendors/' + vu);
      if (!v || v.approved !== true) throw new HttpsError('failed-precondition', 'Vendor ini belum diluluskan. Luluskan Vendor dahulu.');
      let first = false;
      await tx(db.ref('grow/cand/' + d.id), (x) => { first = false; if (x === null) return x; first = !x.notifiedAt; x.status = 'aktif'; x.vendorUid = vu; x.updatedAt = now; if (first) { x.notifiedAt = now; x.activatedAt = now; } return x; });
      if (first) stat('activate');
      await db.ref('grow/boardCache').remove();   // papan Battle dikira semula
      const notified = first ? await notifySupporters(d.id, Object.assign({}, c, { vendorUid: vu })) : 0;
      await alog({ id: d.id, vendorUid: vu, notified }); return { ok: true, notified };
    }
    if (op === 'scan') {
      if (!(await on('kedaiDicari'))) throw new HttpsError('failed-precondition', 'Aktifkan suis Kedai Dicari dahulu.');
      const days = Math.min(90, Math.max(1, Number(d.days) || 30));
      const snap = await db.ref('orders').orderByChild('createdAt').startAt(now - days * DAY).limitToLast(3000).once('value');
      let seen = 0, added = 0;
      for (const id of Object.keys(snap.val() || {})) { seen++; const r = await onOrderDone(id).catch(() => ({})); if (r && r.ok) added++; }
      await alog({ days, seen, added }); return { ok: true, seen, added };
    }
    if (op === 'stats') {
      const days = Math.min(90, Math.max(1, Number(d.days) || 30)), tot = {}, series = [];
      const st = (await db.ref('grow/stats').orderByKey().startAt(ymd(now - (days - 1) * DAY)).once('value')).val() || {};
      for (const [day, o] of Object.entries(st)) { series.push(Object.assign({ day }, o)); for (const [k, n] of Object.entries(o || {})) tot[k] = (tot[k] || 0) + (Number(n) || 0); }
      const all = (await val('grow/cand')) || {}, byStatus = {}, shops = [];
      for (const [id, c] of Object.entries(all)) { byStatus[c.status] = (byStatus[c.status] || 0) + 1;
        if (c.status === 'aktif' && c.vendorUid) { const vo = Object.values((await val('vorders/' + c.vendorUid)) || {}).filter((o) => o && o.status === 'selesai');
          shops.push({ id, name: c.name, pc: c.pc || null, orders: vo.length, first: vo.length ? Math.min(...vo.map((o) => Number(o.createdAt) || Infinity)) : null, activatedAt: c.activatedAt || c.notifiedAt || null, scout: c.scoutN || (c.invitedBy && c.invitedBy.n) || null }); } }
      shops.sort((a, b) => b.orders - a.orders);
      return { ok: true, days, tot, series, byStatus, shops: shops.slice(0, 50), withOrders: shops.filter((x) => x.orders > 0).length, orders: shops.reduce((a, x) => a + x.orders, 0) };
    }
    if (op === 'settings') {
      if (d.set && typeof d.set === 'object') {
        const up = {};
        for (const k of Object.keys(DEF)) if (d.set[k] != null) { const n = Math.floor(Number(d.set[k])); if (!Number.isFinite(n) || n < 0 || n > 1000) throw new HttpsError('invalid-argument', 'Nilai ' + k + ' tidak sah.'); up[k] = n; }
        if (up.missMin === 0 || up.supportShow === 0) throw new HttpsError('invalid-argument', 'Ambang tidak boleh 0.');
        await db.ref('settings/grow').update(up); await alog({ set: up });
      }
      return { ok: true, cfg: await cfg(), def: DEF };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak dikenali.');
  };

  return { api, onOrderDone, STATES, boardData };
};
module.exports.shopName = shopName;
module.exports.stateOf = stateOf;
module.exports.nameKey = nameKey;
module.exports.pcOf = pcOf;
