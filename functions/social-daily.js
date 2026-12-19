/* MYRIDERKU KOMUNITI — FASA A: aktiviti harian (keputusan Pengasas). TIADA ciri wang.
   Dimuatkan oleh social.js (router callable `social` / `adminSocial`). Semua akses melalui backend; Rules: social/* tertutup.
   Suis Kunci Ciri:
     stori         : Stori 24 jam (teks berwarna / gambar), kiraan tontonan untuk pemilik, lapor, luput automatik
     ulasanPesanan : Ulasan bergambar daripada pesanan SELESAI milik pelanggan sendiri → siaran 'Pengalaman' dalam suapan.
                     Sekali bagi setiap pesanan, dalam 14 hari. TIDAK mengubah penilaian/rating pesanan sedia ada.
     cabaran       : Cabaran mingguan (data sebenar): Rider Paling Rajin, Kedai Paling Laris, Bintang Komuniti, Pembimbing
                     Minggu Ini. Juara diberi LENCANA sahaja (rekod social/badges) — tiada wang/bonus/komisen.
     undian        : Undian 2–4 pilihan dalam siaran; satu undi seorang (transaksi).
   Data: social/stories/{sid}, social/storyMedia/{sid}, social/storyByUser/{uid}/{sid}, social/storyViews/{sid}/{uid},
         social/reviewed/{orderId}, social/weekly/{minggu}/likes/{uid}, social/challengeCache/{minggu},
         social/challengeAwarded/{minggu}, social/pollVotes/{pid}/{uid}. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const { tx } = require('./lib/tx');

const MYT = 8 * 3600 * 1000;
const DAY = 864e5;
const STORY_TTL = DAY;
const LIMITS = { storiesPerDay: 5, storyGapMs: 20000, reviewDays: 14 };
/** Permulaan minggu (Isnin 00:00 waktu Malaysia), sama seperti perf.js. */
function weekStart(now) { const d = new Date(now + MYT); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.getTime() - MYT; }
const wkKey = (t) => new Date(weekStart(t) + MYT).toISOString().slice(0, 10).replace(/-/g, '');
const fmtDay = (t) => new Date(t + MYT).toISOString().slice(0, 10).split('-').reverse().join('/');

module.exports = (h) => {
  const { media, db, val, on, need, who, author, limit, noDup, notify, createPost, clean, screen, bump, award, perfStats, UID, KEY, IMG } = h;
  const ops = {};

  /* ================= STORI 24 JAM ================= */
  async function purgeStories(max) {   // buang stori luput (lebih 1 jam selepas tamat) — kemas data, tiada kesan lain
    const now = Date.now();
    const old = (await db.ref('social/stories').orderByKey().limitToFirst(max).once('value')).val() || {};
    const up = {};
    for (const [sid, s] of Object.entries(old)) {
      if (!s || Number(s.exp) > now - 3600e3) continue;
      if (s.img) await media.drop('social/storyCld/' + sid);
      Object.assign(up, { ['social/stories/' + sid]: null, ['social/storyMedia/' + sid]: null, ['social/storyCld/' + sid]: null, ['social/storyViews/' + sid]: null });
      if (s.uid && UID.test(s.uid)) up['social/storyByUser/' + s.uid + '/' + sid] = null;
    }
    if (Object.keys(up).length) await db.ref().update(up);
    return Object.keys(up).length;
  }
  ops.storyPost = async (uid, d) => {
    await need('komuniti', 'Komuniti'); await need('stori', 'Stori');
    const me = await author(uid, d.as);
    const text = clean(d.text, 200), img = d.img ? String(d.img) : '';
    if (!text && !img) throw new HttpsError('invalid-argument', 'Tulis sesuatu atau pilih gambar.');
    if (text) screen(text, 'Stori');
    if (img && (img.length > 360000 || !IMG.test(img))) throw new HttpsError('invalid-argument', 'Gambar tidak sah atau terlalu besar (maks ~260KB selepas mampatan).');
    if (text) await noDup(uid, 'story', text, DAY, 'Stori');
    await limit(uid, 'story', LIMITS.storiesPerDay, LIMITS.storyGapMs);
    const sid = db.ref('social/stories').push().key;
    const cldImg = await media.take(img, 'stori', sid);   // suis gambarKomuniti mati → stori gambar ditolak; stori teks kekal
    const at = Date.now(), exp = at + STORY_TTL;
    const st = { uid, n: me.n, r: me.role, text, bg: Math.max(0, Math.min(5, Number(d.bg) || 0)), img: !!img, at, exp, views: 0 };
    const up = { ['social/stories/' + sid]: st, ['social/storyByUser/' + uid + '/' + sid]: exp };
    if (cldImg) up['social/storyCld/' + sid] = cldImg;
    await db.ref().update(up);
    purgeStories(40).catch(() => {});
    return { ok: true, id: sid, exp };
  };
  ops.stories = async (uid) => {
    await need('komuniti', 'Komuniti'); await need('stori', 'Stori');
    const now = Date.now();
    const all = (await db.ref('social/stories').orderByKey().limitToLast(300).once('value')).val() || {};
    const [fol, pb, refs] = await Promise.all([val('social/follows/' + uid), val('pembimbing/' + uid), val('referrals/' + uid)]);
    const close = new Set([...Object.keys(fol || {}), ...Object.keys(refs || {}), ...(pb && pb.mentorUid ? [pb.mentorUid] : [])]);
    const groups = {};
    for (const [sid, s] of Object.entries(all)) {
      if (!s || s.hidden || Number(s.exp) <= now) continue;
      const g = groups[s.uid] || (groups[s.uid] = { uid: s.uid, n: s.n, r: s.r, items: [], last: 0, mine: s.uid === uid, close: close.has(s.uid) });
      g.items.push({ id: sid, text: s.text || '', bg: s.bg || 0, img: !!s.img, at: s.at, exp: s.exp, views: s.uid === uid ? (s.views || 0) : undefined });
      g.last = Math.max(g.last, s.at);
    }
    const list = Object.values(groups).map((g) => { g.items.sort((a, b) => a.at - b.at); return g; })
      .sort((a, b) => (b.mine - a.mine) || (b.close - a.close) || (b.last - a.last)).slice(0, 40);
    return { ok: true, groups: list };
  };
  ops.storyMedia = async (uid, d) => {
    const sid = String(d.id || ''); if (!KEY.test(sid)) throw new HttpsError('invalid-argument', 'Stori tidak sah.');
    const s = await val('social/stories/' + sid); if (!s || s.hidden || Number(s.exp) <= Date.now()) throw new HttpsError('not-found', 'Stori telah tamat.');
    return { ok: true, img: await media.storyImg(sid) };
  };
  ops.storyView = async (uid, d) => {
    const sid = String(d.id || ''); if (!KEY.test(sid)) throw new HttpsError('invalid-argument', 'Stori tidak sah.');
    const s = await val('social/stories/' + sid); if (!s || Number(s.exp) <= Date.now()) return { ok: true };
    if (s.uid === uid) return { ok: true };
    let first = false;
    await tx(db.ref('social/storyViews/' + sid + '/' + uid), (c) => { first = false; if (c) return; first = true; return Date.now(); });
    if (first) await bump('social/stories/' + sid + '/views', 1);
    return { ok: true };
  };
  ops.storyDel = async (uid, d, admin) => {
    const sid = String(d.id || ''); if (!KEY.test(sid)) throw new HttpsError('invalid-argument', 'Stori tidak sah.');
    const s = await val('social/stories/' + sid); if (!s) throw new HttpsError('not-found', 'Stori tiada.');
    if (s.uid !== uid && !admin) throw new HttpsError('permission-denied', 'Hanya pemilik boleh memadam stori.');
    if (s.img) await media.drop('social/storyCld/' + sid);
    await db.ref().update({ ['social/stories/' + sid]: null, ['social/storyMedia/' + sid]: null, ['social/storyCld/' + sid]: null, ['social/storyViews/' + sid]: null, ['social/storyByUser/' + s.uid + '/' + sid]: null });
    return { ok: true };
  };
  ops.storyReport = async (uid, d) => {
    const sid = String(d.id || ''); if (!KEY.test(sid)) throw new HttpsError('invalid-argument', 'Stori tidak sah.');
    const s = await val('social/stories/' + sid); if (!s) throw new HttpsError('not-found', 'Stori tiada.');
    if (s.uid === uid) throw new HttpsError('invalid-argument', 'Tidak boleh melaporkan stori sendiri.');
    const reason = ['kesat', 'spam', 'palsu', 'tidak-sesuai', 'privasi', 'lain'].includes(d.reason) ? d.reason : 'lain';
    let first = false;
    await tx(db.ref('social/reportedBy/s_' + sid + '/' + uid), (c) => { first = false; if (c) return; first = true; return Date.now(); });
    if (!first) return { ok: true, already: true };
    await db.ref('social/reports').push({ story: sid, by: uid, reason, at: Date.now(), status: 'open' });
    let n = 0; await tx(db.ref('social/stories/' + sid + '/reports'), (c) => { n = (Number(c) || 0) + 1; return n; });
    if (n >= 3) await db.ref('social/stories/' + sid + '/hidden').set(true);
    return { ok: true, hidden: n >= 3 };
  };

  /* ================= ULASAN PESANAN BERGAMBAR ================= */
  const doneAt = (o) => Number((o.t || {}).selesai || o.completedAt || o.updatedAt || o.createdAt || 0);
  async function orderInfo(id, o) {
    const ix = await val('mkIndex/' + id);
    if (ix && ix.vendorUid && UID.test(ix.vendorUid)) {
      const sh = (await val('vshops/' + ix.vendorUid)) || {}, v = (await val('vendors/' + ix.vendorUid)) || {};
      return { kind: 'kedai', shop: ix.vendorUid, sn: String(sh.name || v.shop || 'Kedai').replace(/[<>]/g, '').slice(0, 40) };
    }
    return { kind: 'servis', shop: null, sn: o.riderName ? 'Rider ' + String(o.riderName).replace(/[<>]/g, '').split(/\s+/)[0].slice(0, 14) : 'Servis MYRIDERKU', svc: String(o.service || o.vehicle || 'Penghantaran').slice(0, 30) };
  }
  ops.reviewable = async (uid) => {
    await need('komuniti', 'Komuniti'); await need('ulasanPesanan', 'Ulasan Pesanan');
    const snap = await db.ref('orders').orderByChild('customerUid').equalTo(uid).limitToLast(60).once('value');
    const now = Date.now(), out = [];
    const rows = []; snap.forEach((c) => { const o = c.val() || {}; if (o.customerUid === uid && o.status === 'selesai' && now - doneAt(o) < LIMITS.reviewDays * DAY) rows.push([c.key, o]); });
    rows.sort((a, b) => doneAt(b[1]) - doneAt(a[1]));
    for (const [id, o] of rows.slice(0, 15)) {
      if (await val('social/reviewed/' + id)) continue;
      const inf = await orderInfo(id, o);
      out.push({ id, kind: inf.kind, n: inf.sn, svc: inf.svc || null, at: doneAt(o), ref: String(o.ref || id).slice(0, 24) });
    }
    return { ok: true, orders: out };
  };
  ops.review = async (uid, d) => {
    await need('komuniti', 'Komuniti'); await need('ulasanPesanan', 'Ulasan Pesanan');
    const me = await author(uid, 'customer');
    const id = String(d.orderId || ''); if (!/^[A-Za-z0-9_-]{6,128}$/.test(id)) throw new HttpsError('invalid-argument', 'Pesanan tidak sah.');
    const o = await val('orders/' + id);
    if (!o || o.customerUid !== uid) throw new HttpsError('permission-denied', 'Hanya pesanan anda sendiri boleh diulas.');
    if (o.status !== 'selesai') throw new HttpsError('failed-precondition', 'Ulasan hanya untuk pesanan yang telah selesai.');
    if (Date.now() - doneAt(o) > LIMITS.reviewDays * DAY) throw new HttpsError('failed-precondition', 'Tempoh ulasan (14 hari) telah tamat.');
    const stars = Math.round(Number(d.stars)); if (!(stars >= 1 && stars <= 5)) throw new HttpsError('invalid-argument', 'Pilih 1 hingga 5 bintang.');
    const text = clean(d.text, 600); if (text.length < 5) throw new HttpsError('invalid-argument', 'Ceritakan sedikit pengalaman anda (sekurang-kurangnya 5 aksara).');
    screen(text, 'Ulasan');
    if (me.role !== 'customer') me.role = 'customer';
    let first = false;
    await tx(db.ref('social/reviewed/' + id), (c) => { first = false; if (c) return; first = true; return { by: uid, at: Date.now() }; });
    if (!first) throw new HttpsError('already-exists', 'Pesanan ini sudah diulas.');
    try {
      const inf = await orderInfo(id, o);
      const { pid } = await createPost(Object.assign({}, me, { n: (me.roles && me.roles.customer) || me.n }), { text, kind: 'ulasan', img: d.img }, { screened: true, rev: { stars, kind: inf.kind, shop: inf.shop, sn: inf.sn } });
      await db.ref('social/reviewed/' + id + '/pid').set(pid);
      if (inf.shop) await notify(inf.shop, { t: 'ulasan', from: uid, fromN: me.n, pid, text: '★'.repeat(stars) + ' ' + text.slice(0, 70) });
      return { ok: true, id: pid };
    } catch (e) { await db.ref('social/reviewed/' + id).remove(); throw e; }   // gagal (cth. gambar tidak sah) → boleh cuba lagi
  };

  /* ================= CABARAN MINGGUAN ================= */
  const BOARDS = [
    { k: 'rider', n: 'Rider Paling Rajin', u: 'penghantaran', ic: 'bike' },
    { k: 'kedai', n: 'Kedai Paling Laris', u: 'pesanan', ic: 'store' },
    { k: 'komuniti', n: 'Bintang Komuniti', u: 'suka diterima', ic: 'heart' },
    { k: 'pembimbing', n: 'Pembimbing Minggu Ini', u: 'ahli baharu', ic: 'users' }
  ];
  async function compute(now) {
    const ws = weekStart(now), wk = wkKey(now);
    const s = await perfStats().catch(() => null);
    const raw = { rider: [], kedai: [], komuniti: [], pembimbing: [] };
    if (s && s.starts && s.starts.week === ws) {   // statistik perf mesti bagi minggu yang sama
      for (const [u, x] of Object.entries(s.rider || {})) if (x.week.done > 0) raw.rider.push([u, x.week.done]);
      for (const [u, x] of Object.entries(s.vendor || {})) if (x.week.done > 0) raw.kedai.push([u, x.week.done]);
    }
    for (const [u, c] of Object.entries((await val('social/weekly/' + wk + '/likes')) || {})) if (Number(c) > 0 && UID.test(u)) raw.komuniti.push([u, Number(c)]);
    for (const [m, list] of Object.entries((await val('referrals')) || {})) {
      const c = Object.values(list || {}).filter((x) => x && Number(x.at) >= ws && Number(x.at) <= now).length;
      if (c > 0 && UID.test(m)) raw.pembimbing.push([m, c]);
    }
    const boards = [];
    for (const b of BOARDS) {
      const top = raw[b.k].sort((a, z) => z[1] - a[1]).slice(0, 10);
      const rows = [];
      for (const [u, v] of top) { const w = await who(u, b.k === 'kedai' ? 'vendor' : b.k === 'rider' ? 'rider' : null); rows.push({ uid: u, n: w.n || 'Ahli', r: w.role, v }); }
      boards.push(Object.assign({}, b, { top: rows, all: raw[b.k] }));
    }
    return { wk, ws, we: ws + 7 * DAY, boards };
  }
  ops.challenges = async (uid) => {
    await need('komuniti', 'Komuniti'); await need('cabaran', 'Cabaran Mingguan');
    const now = Date.now(), wk = wkKey(now);
    let c = await val('social/challengeCache/' + wk);
    if (!c || now - Number(c.at) > 10 * 60e3) {   // cache 10 minit — jimat bacaan
      const r = await compute(now);
      c = { at: now, ws: r.ws, we: r.we, boards: r.boards.map((b) => ({ k: b.k, n: b.n, u: b.u, ic: b.ic, top: b.top, mine: Object.fromEntries(b.all.map(([u, v], i) => [u, v])) })) };
      const store = JSON.parse(JSON.stringify(c)); store.boards.forEach((b) => { b.mine = Object.fromEntries(Object.entries(b.mine).slice(0, 2000)); });
      await db.ref('social/challengeCache/' + wk).set(store);
    }
    const champs = (await val('social/challengeAwarded/' + wkKey(now - 7 * DAY))) || null;
    return { ok: true, ws: c.ws, we: c.we, at: c.at,
      boards: (c.boards || []).map((b) => {
        const mv = (b.mine || {})[uid] || 0; const sorted = Object.values(b.mine || {}).sort((a, z) => z - a);
        return { k: b.k, n: b.n, u: b.u, ic: b.ic, top: b.top || [], me: mv ? { v: mv, rank: sorted.indexOf(mv) + 1, of: sorted.length } : null };
      }),
      last: champs && champs.winners ? champs.winners : null };
  };
  /** Juara minggu (dipanggil jadual Ahad 23:55 MYT, atau Admin). Sekali seminggu (transaksi). Lencana sahaja. */
  async function awardWeek(now, by) {
    if (!(await on('cabaran'))) return { ok: false, reason: 'Cabaran dimatikan' };
    const r = await compute(now);
    let first = false;
    await tx(db.ref('social/challengeAwarded/' + r.wk), (c) => { first = false; if (c) return; first = true; return { at: Date.now(), by: by || 'jadual' }; });
    if (!first) return { ok: true, already: true, wk: r.wk };
    const winners = [];
    for (const b of r.boards) {
      const w = b.top[0]; if (!w || !(w.v > 0)) continue;
      const k = 'j' + b.k.slice(0, 3) + r.wk.slice(2);   // cth. jrid261207
      await award(w.uid, k, 'Juara Mingguan: ' + b.n, 'Minggu ' + fmtDay(r.ws) + ' — ' + w.v + ' ' + b.u);
      winners.push({ k: b.k, n: b.n, uid: w.uid, name: w.n, v: w.v, u: b.u });
    }
    await db.ref('social/challengeAwarded/' + r.wk + '/winners').set(winners);
    return { ok: true, wk: r.wk, winners };
  }

  /* ================= UNDIAN ================= */
  ops.pollVote = async (uid, d) => {
    await need('komuniti', 'Komuniti'); await need('undian', 'Undian');
    await author(uid, d.as);
    const pid = String(d.id || ''); if (!KEY.test(pid)) throw new HttpsError('invalid-argument', 'Siaran tidak sah.');
    const p = await val('social/posts/' + pid); if (!p || p.hidden || p.deleted || !p.poll) throw new HttpsError('not-found', 'Undian tiada.');
    const i = Number(d.opt); if (!(Number.isInteger(i) && i >= 0 && i < (p.poll.o || []).length)) throw new HttpsError('invalid-argument', 'Pilihan tidak sah.');
    if (p.poll.end && Date.now() > p.poll.end) throw new HttpsError('failed-precondition', 'Undian telah ditutup.');
    let first = false;
    await tx(db.ref('social/pollVotes/' + pid + '/' + uid), (c) => { first = false; if (c != null) return; first = true; return i; });
    if (!first) throw new HttpsError('already-exists', 'Anda sudah mengundi.');
    await bump('social/posts/' + pid + '/poll/c/' + i, 1);
    const q = await val('social/posts/' + pid + '/poll');
    return { ok: true, my: i, c: (q.o || []).map((_, j) => Number((q.c || {})[j]) || 0) };
  };
  function pollIn(d) {   // dipanggil oleh ops.post sebelum siaran dicipta
    if (!d.poll) return null;
    const o = (Array.isArray(d.poll) ? d.poll : []).map((x) => clean(x, 40)).filter((x) => x.length >= 1);
    if (o.length < 2 || o.length > 4) throw new HttpsError('invalid-argument', 'Undian perlu 2 hingga 4 pilihan.');
    if (new Set(o.map((x) => x.toLowerCase())).size !== o.length) throw new HttpsError('invalid-argument', 'Pilihan undian mesti berbeza.');
    o.forEach((x) => screen(x, 'Pilihan undian'));
    return { o, end: Date.now() + 3 * DAY };
  }

  /* ================= ADMIN ================= */
  const admin = {
    awardWeek: async (d, by) => {   // manual hanya pada Ahad selepas 8 malam (elak minggu dikunci terlalu awal)
      const now = Date.now(), t = new Date(now + MYT);
      if (!(t.getUTCDay() === 0 && t.getUTCHours() >= 20)) throw new HttpsError('failed-precondition', 'Juara diberi automatik setiap Ahad 11:55 malam. Pemberian manual hanya dibenarkan pada Ahad selepas 8 malam.');
      return awardWeek(now, by);
    },
    storyDel: async (d, by) => ops.storyDel(by, d, true)
  };
  return { ops, admin, awardWeek, pollIn, wkKey, weekStart };
};
