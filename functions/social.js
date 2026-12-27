/* MYRIDERKU KOMUNITI — ekosistem aktiviti harian (keputusan Pengasas, 12 Dis 2026).
   Modul BERASINGAN: tidak menyentuh tempahan, penghantaran, pembayaran, wallet, ledger atau Marketplace.
   Semua akses melalui dua callable (social / adminSocial) — klien tiada akses terus ke social/* (Rules: tiada).
   Ciri & suis Kunci Ciri:
     komuniti        : Suapan Komuniti (siar, suka, komen, lapor), Profil, Notifikasi aktiviti      (lalai AKTIF)
     ikutiKedai      : Ikuti Kedai + notifikasi siaran kedai yang diikuti                          (lalai AKTIF)
     pasukan         : Pasukan Affiliate (ahli, pencapaian, ucap tahniah, chat pasukan)          (lalai AKTIF)
     lencana         : Lencana pencapaian dari data sebenar (tiada wang)                           (lalai AKTIF)
     komunitiKawasan : Komuniti ikut kawasan + pengumuman Admin                                    (lalai MATI)
     kegiatanSosial  : Kegiatan sosial (gotong-royong, bantuan) — TIADA kutipan wang              (lalai MATI)
   Moderasi (keputusan Pengasas): terus siar + tapisan automatik (kata kesat, nombor telefon, pautan luar) + lapor;
   3 laporan berbeza → disembunyikan automatik sementara Pasukan Pengesahan menyemak. Admin boleh sembunyi/papar & gantung akaun.
   Privasi: nama dipendekkan ("Ahmad H."), tiada telefon/emel/lokasi langsung didedahkan; UID hanya untuk pautan profil.
   Data: social/posts/{pid}, social/media/{pid}, social/byUser/{uid}/{pid}, social/byArea/{area}/{pid},
         social/likes/{pid}/{uid}, social/comments/{pid}/{cid}, social/follows/{uid}/{shop}, social/followers/{shop}/{uid},
         social/notif/{uid}/{nid}, social/profiles/{uid}, social/stats/{uid}, social/team/{mentorUid}/{mid},
         social/events/{eid}, social/eventGoing/{eid}/{uid}, social/areaMembers/{area}/{uid}, social/reports/{rid},
         social/banned/{uid}, social/rl/{ymd}/{uid}, social/badges/{uid}/{kod}, social/badgeLog/{id}, social/dup/{uid}/{hash},
         social/menuNotified/{vendor}/{item_jenis}.
   Fasa 1 lengkap (arahan Pengasas): balas komen (satu peringkat), sekatan kandungan berulang, notifikasi menu/promosi
   baharu kepada pengikut kedai (pencetus vmenu/vshops — baca sahaja), senarai pengikut untuk vendor, lapor mesej pasukan,
   rekod lencana kekal (tarikh, sebab, bukti) yang hanya ditulis pelayan, sekali sahaja, boleh disemak & ditarik balik Admin. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const { tx } = require('./lib/tx');
const crypto = require('crypto');
const hash = (s) => crypto.createHash('sha256').update(String(s).toLowerCase().replace(/[^a-z0-9\u00C0-\uFFFF]+/g, '')).digest('hex').slice(0, 24);

const IMG = /^data:image\/(jpeg|webp|png);base64,([A-Za-z0-9+/=]+)$/;
const UID = /^[A-Za-z0-9_-]{1,128}$/;
const KEY = /^-?[A-Za-z0-9_-]{6,40}$/;
const MYT = 8 * 3600 * 1000;
const ymd = (t) => new Date(t + MYT).toISOString().slice(0, 10).replace(/-/g, '');
// Lalai neutral (bukan satu bandar sahaja). Admin boleh tetapkan senarai sendiri di settings/social/areas.
const DEFAULT_AREAS = ['Johor', 'Kedah', 'Kelantan', 'Melaka', 'Negeri Sembilan', 'Pahang', 'Perak', 'Perlis', 'Pulau Pinang',
  'Sabah', 'Sarawak', 'Selangor', 'Terengganu', 'W.P. Kuala Lumpur', 'W.P. Labuan', 'W.P. Putrajaya', 'Lain-lain'];
const slug = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const KINDS = { umum: 'Umum', tips: 'Tips', promo: 'Promosi', ulasan: 'Pengalaman', kegiatan: 'Kegiatan', pengumuman: 'Pengumuman' };
const REASONS = ['kesat', 'spam', 'palsu', 'tidak-sesuai', 'privasi', 'lain'];
const LIMITS = { postsPerDay: 10, postGapMs: 20000, commentsPerDay: 80, commentGapMs: 4000, eventsPerDay: 3, teamMsgPerDay: 120 };
const short = (n, fb) => { const p = String(n || fb || 'Ahli').replace(/[<>]/g, '').trim().split(/\s+/); return (p[0] || fb || 'Ahli').slice(0, 14) + (p[1] ? ' ' + p[1][0].toUpperCase() + '.' : ''); };

/* ---- Tapisan kandungan (moderasi automatik) ---- */
const BAD = ['babi', 'bodoh', 'sial', 'pukimak', 'puki', 'pantat', 'lancau', 'celaka', 'jahanam', 'bangsat', 'keparat', 'kote', 'butoh', 'pepek', 'jubur', 'bapuk', 'haramjadah', 'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'dick'];
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' };
/* Pautan video TikTok/YouTube sahaja, dalam Siaran sahaja. ID video panjang (angka) tidak dikira sebagai nombor telefon. */
const VIDEO = /(?<![^\s(])(?:https?:\/\/)?(?:(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:[^\s#]*&)?v=|shorts\/|live\/)|youtu\.be\/)[\w-]{11}(?![\w-])|(?:www\.|m\.)?tiktok\.com\/(?:@(?![\w.-]*\d{8})[\w.-]+\/video\/\d{8,25}(?!\d)|t\/[A-Za-z0-9]{5,15}(?![\w-]))|v[tm]\.tiktok\.com\/[A-Za-z0-9]{5,15}(?![\w-]))(?:[\/?#&][^\s]*)?/gi;
function screen(text, what) {
  const s = what === 'Siaran' ? String(text || '').replace(VIDEO, ' ') : String(text || '');
  const norm = s.toLowerCase().replace(/[013457@$]/g, (c) => LEET[c] || c);
  const words = norm.split(/[^a-z]+/).filter(Boolean);
  const joined = norm.replace(/[^a-z]/g, '');
  if (words.some((w) => BAD.includes(w)) || ['pukimak', 'haramjadah'].some((b) => joined.includes(b))) throw new HttpsError('invalid-argument', what + ' mengandungi perkataan yang tidak dibenarkan.');
  if (/(\+?6?0)1\d[\s.-]?\d{3,4}[\s.-]?\d{4}\b|\b0[3-9][\s.-]?\d{3,4}[\s.-]?\d{4}\b|\d{10,}/.test(s)) throw new HttpsError('invalid-argument', 'Demi keselamatan, jangan kongsi nombor telefon atau akaun dalam ' + what.toLowerCase() + '. Gunakan chat dalam app.');
  const links = s.match(/(https?:\/\/|www\.)[^\s]+/gi) || [];
  if (links.some((l) => !/^(https?:\/\/)?(?:riderkb-fe7e1\.web\.app|(?:www\.)?myriderku\.com)(?=[\/?#]|[.,!)]*$)/i.test(l))) throw new HttpsError('invalid-argument', 'Pautan luar tidak dibenarkan. Hanya pautan MYRIDERKU dan video TikTok / YouTube (dalam siaran) boleh dikongsi.');
}
const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B-\u001F\u007F<>]/g, ' ').replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);

module.exports = (db, requireAuth, isAdmin, feat, perfStats, push, cld, samaran) => {
  const media = require('./socialmedia')(db, feat, cld || {});
  const hooks = {};
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = (k) => feat.isOn(k);
  const need = async (k, label) => { if (!(await on(k))) throw new HttpsError('failed-precondition', label + ' belum diaktifkan oleh Pasukan MYRIDERKU.'); };
  async function areas() { const a = await val('settings/social/areas'); return Array.isArray(a) && a.length ? a : DEFAULT_AREAS; }

  /** Identiti sebenar pengguna (disahkan pelayan). want = peranan yang diminta klien (hanya dipakai jika sah). */
  async function who(uid, want) {
    const [r, v, c, sh, ban] = await Promise.all(['riders/', 'vendors/', 'customers/', 'vshops/', 'social/banned/'].map((p) => val(p + uid)));
    const roles = {};
    if (v && v.approved === true && v.suspended !== true) roles.vendor = String((sh && sh.name) || v.shop || v.name || 'Kedai').replace(/[<>]/g, '').slice(0, 30);
    if (r && r.approved === true && r.suspended !== true) roles.rider = short(r.name, 'Rider');
    if (c && c.status !== 'blocked' && (c.name || c.phone)) roles.customer = short(c.name, 'Pelanggan');
    if (samaran && (roles.rider || roles.customer)) { const sm = await samaran.nama(uid); if (sm) { if (roles.rider) roles.rider = sm; if (roles.customer) roles.customer = sm; } }   // 🎭 pilihan pengguna; kedai kekal nama kedai
    const role = roles[want] ? want : (roles.vendor ? 'vendor' : roles.rider ? 'rider' : roles.customer ? 'customer' : null);
    return { uid, role, roles, n: role ? roles[role] : null, banned: !!ban };
  }
  async function author(uid, want) {
    const me = await who(uid, want);
    if (!me.role) throw new HttpsError('failed-precondition', 'Lengkapkan profil atau tunggu akaun diluluskan sebelum menyertai komuniti.');
    if (me.banned) throw new HttpsError('permission-denied', 'Akaun anda digantung daripada aktiviti komuniti. Hubungi Pasukan Sokongan MYRIDERKU.');
    return me;
  }
  /** Had kadar harian + jarak masa (transaksi). */
  async function limit(uid, kind, perDay, gapMs) {
    const now = Date.now(); let err = null;
    await tx(db.ref('social/rl/' + ymd(now) + '/' + uid + '/' + kind), (c) => {
      err = null; c = c || { n: 0, last: 0 };
      if (c.n >= perDay) { err = 'Had harian dicapai. Cuba lagi esok.'; return; }
      if (gapMs && now - c.last < gapMs) { err = 'Terlalu pantas. Tunggu sebentar.'; return; }
      return { n: c.n + 1, last: now };
    });
    if (err) throw new HttpsError('resource-exhausted', err);
  }
  const PUSH_T = { suka: '❤️ %s menyukai siaran anda', komen: '💬 %s mengulas siaran anda', kedai: '🏪 %s membuat siaran baharu', ikut: '👥 %s mula mengikuti kedai anda',
    tahniah: '🏆 %s mengucapkan tahniah', balas: '↩️ %s membalas komen anda', menu: '🍽️ %s: menu baharu', promosi: '🏷️ %s: promosi baharu', lencana: '🏅 Lencana baharu untuk anda', ulasan: '⭐ %s mengulas kedai anda', sertai: '📅 %s akan menyertai kegiatan anda', umum: '📢 Pengumuman MYRIDERKU' };
  async function notify(to, n) {
    if (!to || !UID.test(to) || to === n.from) return;
    await db.ref('social/notif/' + to).push(Object.assign({ at: Date.now(), read: false }, n));
    if (!push) return;
    const title = (PUSH_T[n.t] || '🔔 %s').replace('%s', n.fromN || 'MYRIDERKU');
    for (const r of ['customer', 'rider', 'vendor'])   // push ralat tidak pernah membaling (lihat push.js)
      await push.toUser(to, [r], { title, body: n.text || 'Buka Komuniti MYRIDERKU', url: 'komuniti.html' + (r === 'customer' ? '?v=notif' : '?as=' + r + '&v=notif'), tag: 'kom-' + (n.pid || n.ev || n.t) });
  }
  async function bump(path, d) { await tx(db.ref(path), (c) => Math.max(0, (Number(c) || 0) + d)); }
  /** Sekat kandungan berulang: teks sama oleh pengguna sama dalam tempoh windowMs ditolak. */
  async function noDup(uid, scope, text, windowMs, what) {
    const h = hash(scope + '|' + text); if (!h) return;
    const now = Date.now(); let dup = false;
    await tx(db.ref('social/dup/' + uid + '/' + h), (c) => { dup = false; if (c && now - Number(c) < windowMs) { dup = true; return; } return now; });
    if (dup) throw new HttpsError('already-exists', what + ' yang sama telah dihantar. Elakkan kandungan berulang.');
  }

  /* ---------- Lencana (data sebenar; tiada wang) ---------- */
  async function badgesFor(uid) {
    const [s, st, refs, sh, fc, pb] = await Promise.all([perfStats().catch(() => null), val('social/stats/' + uid), val('referrals/' + uid), val('vshops/' + uid), val('social/followerCount/' + uid), val('pembimbing/' + uid)]);
    const B = [], add = (k, n, d) => B.push({ k, n, d });
    const R = s && s.rider && s.rider[uid], V = s && s.vendor && s.vendor[uid], C = s && s.customer && s.customer[uid];
    if (R) {
      const d = R.all.done;
      if (d >= 10) add('r10', '10 Penghantaran', 'Rider bermula: ' + d + ' penghantaran selesai');
      if (d >= 100) add('r100', '100 Penghantaran', 'Rider berpengalaman: ' + d + ' penghantaran selesai');
      if (d >= 500) add('r500', '500 Penghantaran', 'Rider veteran: ' + d + ' penghantaran selesai');
      if (d >= 1000) add('r1000', '1,000 Penghantaran', 'Rider legenda MYRIDERKU: ' + d + ' penghantaran selesai');
      if (R.all.rating >= 4.8 && R.all.rc >= 10) add('r5s', 'Rider 5 Bintang', 'Purata ≥ 4.8 daripada ' + R.all.rc + ' penilaian');
      if (R.tier && (R.tier.k === 'emas' || R.tier.k === 'platinum')) add('tier', 'Rider Berprestasi', 'Peringkat ' + R.tier.n + ' (Mata Prestasi tinggi)');
    }
    if (V) {
      const d = V.all.done;
      if (d >= 10) add('v10', '10 Pesanan Kedai', 'Kedai bermula: ' + d + ' pesanan selesai');
      if (d >= 100) add('v100', '100 Pesanan Kedai', 'Kedai pilihan: ' + d + ' pesanan selesai');
      if (d >= 500) add('v500', '500 Pesanan Kedai', 'Kedai mapan: ' + d + ' pesanan selesai');
      if (d >= 1000) add('v1000', '1,000 Pesanan Kedai', 'Kedai ikonik: ' + d + ' pesanan selesai');
      if (V.tier && (V.tier.k === 'emas' || V.tier.k === 'platinum')) add('vtier', 'Vendor Cemerlang', 'Peringkat ' + V.tier.n + ' (Mata Prestasi tinggi)');
    }
    const rt = sh && sh.rating;
    if (rt && Number(rt.avg) >= 4.8 && Number(rt.count) >= 10) add('v5s', 'Kedai 5 Bintang', 'Purata ' + rt.avg + ' daripada ' + rt.count + ' ulasan');
    if (Number(fc) >= 50) add('vpop', 'Kedai Popular', fc + ' pengikut');
    if (C >= 1) add('c1', 'Pesanan Pertama', C + ' pesanan selesai');
    if (C >= 10) add('c10', 'Pelanggan Aktif', C + ' pesanan selesai');
    if (C >= 50) add('c50', 'Pelanggan Setia', C + ' pesanan selesai');
    const team = Object.values(refs || {}), act = team.filter((x) => x && x.status === 'active').length;
    if (team.length >= 1) add('m1', 'Affiliate', 'Membimbing ' + team.length + ' ahli (rujukan langsung)');
    if (team.length >= 10) add('m10', 'Affiliate 10 Jemputan', team.length + ' ahli dibimbing (rujukan langsung)');
    if (act >= 5) add('mteam', 'Affiliate Aktif', act + ' ahli pasukan aktif');
    const p = Number((st || {}).posts) || 0, lk = Number((st || {}).likes) || 0, ev = Number((st || {}).events) || 0;
    if (p >= 1) add('s1', 'Penyumbang Komuniti', p + ' siaran');
    if (p >= 20) add('s20', 'Aktif Komuniti', p + ' siaran');
    if (lk >= 100) add('slike', 'Disukai Ramai', lk + ' suka diterima');
    if (ev >= 1) add('svol', 'Sukarelawan', 'Menyertai ' + ev + ' kegiatan sosial');
    return { list: B, done: { rider: R ? R.all.done : 0, vendor: V ? V.all.done : 0, customer: C || 0 }, tier: (R && R.tier && R.tier.n) || (V && V.tier && V.tier.n) || null, team: team.length, code: (pb && pb.code) || null };
  }

  /** Beri satu lencana (cth. Juara Mingguan) — sekali sahaja, pelayan sahaja. */
  async function award(uid, k, n, d) {
    if (!UID.test(uid) || !/^[a-z0-9]{1,12}$/.test(k)) return false;
    let added = false; const at = Date.now();
    await tx(db.ref('social/badges/' + uid + '/' + k), (c) => { added = false; if (c) return; added = true; return { n, d, at }; });
    if (added) { await db.ref('social/badgeLog').push({ uid, k, n, d, at }); await notify(uid, { t: 'lencana', fromN: 'MYRIDERKU', text: n + ' — ' + d }); }
    return added;
  }
  /** Rekod lencana kekal: hanya pelayan menulis; setiap kod sekali sahaja (transaksi); yang ditarik balik Admin tidak diberi semula. */
  async function syncBadges(uid, b) {
    if (!UID.test(uid) || !b) return [];
    const fresh = [];
    for (const x of b.list) {
      let added = false; const at = Date.now();
      await tx(db.ref('social/badges/' + uid + '/' + x.k), (c) => { added = false; if (c) return; added = true; return { n: x.n, d: x.d, at }; });
      if (added) { fresh.push(x); await db.ref('social/badgeLog').push({ uid, k: x.k, n: x.n, d: x.d, at }); }
    }
    for (const x of fresh.slice(0, 3)) await notify(uid, { t: 'lencana', fromN: 'MYRIDERKU', text: x.n + ' — ' + x.d });
    const rec = (await val('social/badges/' + uid)) || {};
    return Object.entries(rec).filter(([, r]) => r && !r.revoked).map(([k, r]) => ({ k, n: r.n, d: r.d, at: r.at })).sort((a, z) => z.at - a.at);
  }

  /* ---------- Suapan ---------- */
  async function pub(pid, p, uid) {
    if (!p || p.hidden || p.deleted) return null;
    const liked = uid ? !!(await val('social/likes/' + pid + '/' + uid)) : false;
    return { id: pid, uid: p.uid, n: p.n, r: p.r, kind: p.kind, text: p.text, img: !!p.img, area: p.area || null, at: p.at, likes: p.likes || 0, comments: p.comments || 0, liked,
      mine: p.uid === uid, ev: p.ev || null, rev: p.rev || null,
      poll: p.poll ? { o: p.poll.o || [], c: (p.poll.o || []).map((_, j) => Number((p.poll.c || {})[j]) || 0), end: p.poll.end || null, my: uid ? await val('social/pollVotes/' + pid + '/' + uid) : null } : null };
  }
  async function keysFrom(path, before, n) {
    let q = db.ref(path).orderByKey();
    if (before) q = q.endBefore(before);
    return Object.keys((await q.limitToLast(n).once('value')).val() || {});
  }
  async function loadPosts(keys, uid) {
    const out = [];
    for (const k of keys.sort().reverse().slice(0, 20)) { const x = await pub(k, await val('social/posts/' + k), uid); if (x) out.push(x); }
    return out;
  }

  const ops = {};
  ops.status = async (uid, d) => {
    const me = await who(uid, d.as);
    const flags = (await feat.api.featureFlags()).flags;
    const ns = (await db.ref('social/notif/' + uid).orderByKey().limitToLast(30).once('value')).val() || {};
    const prof = (await val('social/profiles/' + uid)) || {};
    return { me: { uid, role: me.role, n: me.n, roles: Object.keys(me.roles), banned: me.banned, area: prof.area || null },
      flags: { gambarKomuniti: flags.gambarKomuniti && media.ready(), komuniti: flags.komuniti, ikutiKedai: flags.ikutiKedai, pasukan: flags.pasukan, lencana: flags.lencana, stori: flags.stori, ulasanPesanan: flags.ulasanPesanan, cabaran: flags.cabaran, namaSamaran: flags.namaSamaran, undian: flags.undian, komunitiKawasan: flags.komunitiKawasan, kegiatanSosial: flags.kegiatanSosial },
      unread: Object.values(ns).filter((x) => !x.read).length, areas: await areas(), kinds: KINDS };
  };
  ops.feed = async (uid, d) => {
    await need('komuniti', 'Komuniti');
    if (hooks.feed) hooks.feed().catch((e) => console.warn('hook feed', e.message));   // cth. Tempoh Simpan Gambar (paling kerap 6 jam)
    const tab = ['semua', 'ikuti', 'kawasan'].includes(d.tab) ? d.tab : 'semua';
    const before = d.before && KEY.test(String(d.before)) ? String(d.before) : null;
    let keys = [];
    if (tab === 'semua') keys = await keysFrom('social/posts', before, 25);
    else if (tab === 'kawasan') {
      await need('komunitiKawasan', 'Komuniti Kawasan');
      const a = slug(d.area || ((await val('social/profiles/' + uid)) || {}).area);
      if (!a) return { ok: true, tab, posts: [], needArea: true };
      keys = await keysFrom('social/byArea/' + a, before, 25);
    } else {
      const [fol, pb, refs] = await Promise.all([val('social/follows/' + uid), val('pembimbing/' + uid), val('referrals/' + uid)]);
      const authors = [...new Set([...Object.keys(fol || {}), ...(pb && pb.mentorUid ? [pb.mentorUid] : []), ...Object.keys(refs || {})])].filter((x) => UID.test(x)).slice(0, 80);
      for (const a of authors) keys.push(...await keysFrom('social/byUser/' + a, before, 10));
      keys = [...new Set(keys)];
      if (!authors.length) return { ok: true, tab, posts: [], empty: 'Ikuti kedai kegemaran anda atau jemput rakan untuk melihat aktiviti mereka di sini.' };
    }
    const posts = await loadPosts(keys, uid);
    return { ok: true, tab, posts, next: posts.length ? posts[posts.length - 1].id : null };
  };
  ops.one = async (uid, d) => {
    await need('komuniti', 'Komuniti');
    const pid = String(d.id || ''); if (!KEY.test(pid)) throw new HttpsError('invalid-argument', 'Siaran tidak sah.');
    const x = await pub(pid, await val('social/posts/' + pid), uid);
    if (!x) throw new HttpsError('not-found', 'Siaran tidak lagi tersedia.');
    return { ok: true, post: x };
  };
  ops.media = async (uid, d) => {
    const pid = String(d.id || ''); if (!KEY.test(pid)) throw new HttpsError('invalid-argument', 'Siaran tidak sah.');
    const p = await val('social/posts/' + pid); if (!p || p.hidden || p.deleted) throw new HttpsError('not-found', 'Siaran tiada.');
    return { ok: true, img: await media.postImg(pid) };
  };
  async function createPost(me, d, extra) {
    const text = clean(d.text, 1000);
    if (text.length < 2) throw new HttpsError('invalid-argument', 'Tulis sesuatu dahulu.');
    if (!(extra && extra.screened)) screen(text, 'Siaran');
    let kind = KINDS[d.kind] ? d.kind : 'umum';
    if (kind === 'promo' && me.role !== 'vendor') kind = 'umum';
    if (kind === 'pengumuman' && me.role !== 'admin') kind = 'umum';
    if (kind === 'kegiatan' && !(extra && extra.ev)) kind = 'umum';
    const img = d.img ? String(d.img) : '';
    if (img && (img.length > 360000 || !IMG.test(img))) throw new HttpsError('invalid-argument', 'Gambar tidak sah atau terlalu besar (maks ~260KB selepas mampatan).');
    let area = null;
    if (d.area) { const list = await areas(); if (!list.includes(String(d.area))) throw new HttpsError('invalid-argument', 'Kawasan tidak sah.'); area = String(d.area); }
    const pid = db.ref('social/posts').push().key;
    const cldImg = await media.take(img, 'siaran', pid);   // suis gambarKomuniti mati → ditolak; TIADA Base64 baharu dalam RTDB
    const at = Date.now();
    const post = { uid: me.uid, n: me.n, r: me.role, kind, text, img: !!img, at, likes: 0, comments: 0 };
    if (area) post.area = area;
    if (extra && extra.ev) post.ev = extra.ev;
    if (extra && extra.rev) post.rev = extra.rev;
    if (extra && extra.poll) post.poll = extra.poll;
    const up = { ['social/posts/' + pid]: post, ['social/byUser/' + me.uid + '/' + pid]: at };
    if (cldImg) up['social/mediaCld/' + pid] = Object.assign(cldImg, { src: 'baru', verifiedAt: cldImg.at });
    if (area) up['social/byArea/' + slug(area) + '/' + pid] = at;
    await db.ref().update(up);
    if (me.uid !== 'admin') await bump('social/stats/' + me.uid + '/posts', 1);
    return { pid, post };
  }
  ops.post = async (uid, d) => {
    await need('komuniti', 'Komuniti');
    const me = await author(uid, d.as);
    screen(clean(d.text, 1000), 'Siaran');            // tapis dahulu: kandungan ditolak tidak menggunakan kuota
    let poll = null;
    if (d.poll) { if (!(await on('undian'))) throw new HttpsError('failed-precondition', 'Undian belum diaktifkan oleh Pasukan MYRIDERKU.'); poll = daily.pollIn(d); }
    await noDup(uid, 'post', clean(d.text, 1000), 24 * 3600e3, 'Siaran');
    await limit(uid, 'post', LIMITS.postsPerDay, LIMITS.postGapMs);
    const { pid, post } = await createPost(me, d, poll ? { poll } : undefined);
    let notified = 0;
    if (me.role === 'vendor' && await on('ikutiKedai')) {
      const fol = Object.keys((await val('social/followers/' + uid)) || {}).slice(0, 2000);
      const msg = { t: 'kedai', from: uid, fromN: me.n, pid, text: post.text.slice(0, 80) };
      for (let i = 0; i < fol.length; i += 100) await Promise.all(fol.slice(i, i + 100).map((f) => notify(f, msg)));
      notified = fol.length;
    }
    return { ok: true, id: pid, notified };
  };
  ops.del = async (uid, d, admin) => {
    const pid = String(d.id || ''); if (!KEY.test(pid)) throw new HttpsError('invalid-argument', 'Siaran tidak sah.');
    const p = await val('social/posts/' + pid); if (!p) throw new HttpsError('not-found', 'Siaran tiada.');
    if (p.uid !== uid && !admin) throw new HttpsError('permission-denied', 'Hanya pemilik boleh memadam siaran.');
    const up = { ['social/posts/' + pid + '/deleted']: true, ['social/posts/' + pid + '/text']: '', ['social/media/' + pid]: null, ['social/mediaCld/' + pid]: null, ['social/byUser/' + p.uid + '/' + pid]: null };
    await media.drop('social/mediaCld/' + pid);   // pemilik/Admin memadam siaran sendiri (tingkah laku sedia ada)
    if (p.area) up['social/byArea/' + slug(p.area) + '/' + pid] = null;
    await db.ref().update(up);
    if (p.uid !== 'admin') await bump('social/stats/' + p.uid + '/posts', -1);
    return { ok: true };
  };
  ops.like = async (uid, d) => {
    await need('komuniti', 'Komuniti');
    const me = await author(uid, d.as);
    const pid = String(d.id || ''); if (!KEY.test(pid)) throw new HttpsError('invalid-argument', 'Siaran tidak sah.');
    const p = await val('social/posts/' + pid); if (!p || p.hidden || p.deleted) throw new HttpsError('not-found', 'Siaran tiada.');
    let now = false;
    await tx(db.ref('social/likes/' + pid + '/' + uid), (c) => { now = !c; return c ? null : Date.now(); });
    await bump('social/posts/' + pid + '/likes', now ? 1 : -1);
    if (p.uid !== 'admin' && p.uid !== uid) {   // suka sendiri tidak dikira untuk lencana / cabaran
      await bump('social/stats/' + p.uid + '/likes', now ? 1 : -1);
      if (now || Number(p.at) >= daily.weekStart(Date.now())) await bump('social/weekly/' + daily.wkKey(Date.now()) + '/likes/' + p.uid, now ? 1 : -1);
    }
    if (now) { let first = false; await tx(db.ref('social/likeNotified/' + pid + '/' + uid), (c) => { first = false; if (c) return; first = true; return 1; }); if (first) await notify(p.uid, { t: 'suka', from: uid, fromN: me.n, pid, text: String(p.text || '').slice(0, 60) }); }
    return { ok: true, liked: now, likes: Number(await val('social/posts/' + pid + '/likes')) || 0 };
  };
  ops.comments = async (uid, d) => {
    await need('komuniti', 'Komuniti');
    const pid = String(d.id || ''); if (!KEY.test(pid)) throw new HttpsError('invalid-argument', 'Siaran tidak sah.');
    const c = (await db.ref('social/comments/' + pid).orderByKey().limitToLast(50).once('value')).val() || {};
    return { ok: true, comments: Object.entries(c).filter(([, x]) => x && !x.hidden && !x.deleted).map(([id, x]) => ({ id, uid: x.uid, n: x.n, r: x.r, text: x.text, at: x.at, mine: x.uid === uid, re: x.re || null, reN: x.reN || null })) };
  };
  ops.comment = async (uid, d) => {
    await need('komuniti', 'Komuniti');
    const me = await author(uid, d.as);
    const pid = String(d.id || ''); if (!KEY.test(pid)) throw new HttpsError('invalid-argument', 'Siaran tidak sah.');
    const p = await val('social/posts/' + pid); if (!p || p.hidden || p.deleted) throw new HttpsError('not-found', 'Siaran tiada.');
    const text = clean(d.text, 300); if (text.length < 1) throw new HttpsError('invalid-argument', 'Komen kosong.');
    screen(text, 'Komen');
    let parent = null, re = null;
    if (d.re) {   // balas komen: satu peringkat sahaja (balasan kepada balasan dikaitkan dengan komen asal)
      re = String(d.re); if (!KEY.test(re)) throw new HttpsError('invalid-argument', 'Komen tidak sah.');
      parent = await val('social/comments/' + pid + '/' + re);
      if (!parent || parent.hidden || parent.deleted) throw new HttpsError('not-found', 'Komen yang dibalas tiada lagi.');
      if (parent.re) re = parent.re;
    }
    await noDup(uid, 'c' + pid, text, 3600e3, 'Komen');
    await limit(uid, 'comment', LIMITS.commentsPerDay, LIMITS.commentGapMs);
    const row = { uid, n: me.n, r: me.role, text, at: Date.now() };
    if (re) { row.re = re; row.reN = parent.n || 'Ahli'; }
    const ref = await db.ref('social/comments/' + pid).push(row);
    await bump('social/posts/' + pid + '/comments', 1);
    if (parent && parent.uid !== p.uid) await notify(parent.uid, { t: 'balas', from: uid, fromN: me.n, pid, text: text.slice(0, 80) });
    await notify(p.uid, { t: parent && parent.uid === p.uid ? 'balas' : 'komen', from: uid, fromN: me.n, pid, text: text.slice(0, 80) });
    return { ok: true, id: ref.key };
  };
  ops.commentDel = async (uid, d) => {
    const pid = String(d.id || ''), cid = String(d.cid || '');
    if (!KEY.test(pid) || !KEY.test(cid)) throw new HttpsError('invalid-argument', 'Komen tidak sah.');
    const c = await val('social/comments/' + pid + '/' + cid);
    if (!c || c.deleted) throw new HttpsError('not-found', 'Komen tiada.');
    const p = (await val('social/posts/' + pid)) || {};
    if (c.uid !== uid && p.uid !== uid) throw new HttpsError('permission-denied', 'Hanya penulis komen atau pemilik siaran boleh memadam.');
    await db.ref('social/comments/' + pid + '/' + cid).update({ deleted: true, text: '' });
    await bump('social/posts/' + pid + '/comments', -1);
    return { ok: true };
  };
  ops.report = async (uid, d) => {
    await need('komuniti', 'Komuniti');
    const pid = String(d.id || ''); if (!KEY.test(pid)) throw new HttpsError('invalid-argument', 'Siaran tidak sah.');
    const cid = d.cid ? String(d.cid) : null; if (cid && !KEY.test(cid)) throw new HttpsError('invalid-argument', 'Komen tidak sah.');
    const reason = REASONS.includes(d.reason) ? d.reason : 'lain';
    const p = await val('social/posts/' + pid); if (!p) throw new HttpsError('not-found', 'Siaran tiada.');
    const target = cid ? 'social/comments/' + pid + '/' + cid : 'social/posts/' + pid;
    let first = false;
    await tx(db.ref('social/reportedBy/' + pid + (cid ? '_' + cid : '') + '/' + uid), (c) => { first = false; if (c) return; first = true; return Date.now(); });
    if (!first) return { ok: true, already: true };
    await db.ref('social/reports').push({ pid, cid, by: uid, reason, at: Date.now(), status: 'open' });
    let n = 0; await tx(db.ref(target + '/reports'), (c) => { n = (Number(c) || 0) + 1; return n; });
    if (n >= 3) await db.ref(target + '/hidden').set(true);   // sembunyi automatik sementara Pasukan Pengesahan menyemak
    return { ok: true, hidden: n >= 3 };
  };

  /* ---------- Ikuti kedai ---------- */
  ops.follow = async (uid, d) => {
    await need('ikutiKedai', 'Ikuti Kedai');
    const shop = String(d.shop || ''); if (!UID.test(shop) || shop === uid) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
    const v = await val('vendors/' + shop); if (!v || v.approved !== true || v.suspended === true) throw new HttpsError('not-found', 'Kedai tidak ditemui.');
    const want = d.on !== false; let changed = false;
    await tx(db.ref('social/follows/' + uid + '/' + shop), (c) => { changed = false; if (!!c === want) return; changed = true; return want ? Date.now() : null; });
    if (changed) {
      await db.ref('social/followers/' + shop + '/' + uid).set(want ? Date.now() : null);
      await bump('social/followerCount/' + shop, want ? 1 : -1);
      if (want) { const me = await who(uid, d.as); let first = false; await tx(db.ref('social/followNotified/' + shop + '/' + uid), (c) => { first = false; if (c) return; first = true; return 1; }); if (first) await notify(shop, { t: 'ikut', from: uid, fromN: me.n || 'Pelanggan', text: 'mula mengikuti kedai anda' }); }
    }
    return { ok: true, following: want, followers: Number(await val('social/followerCount/' + shop)) || 0 };
  };
  ops.followState = async (uid, d) => {
    const shop = String(d.shop || ''); if (!UID.test(shop)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
    return { ok: true, enabled: await on('ikutiKedai'), following: !!(await val('social/follows/' + uid + '/' + shop)), followers: Number(await val('social/followerCount/' + shop)) || 0 };
  };
  ops.following = async (uid) => {
    await need('ikutiKedai', 'Ikuti Kedai');
    const f = Object.keys((await val('social/follows/' + uid)) || {}).slice(0, 200);
    const shops = await Promise.all(f.map(async (s) => ({ uid: s, n: String(((await val('vshops/' + s)) || {}).name || 'Kedai').slice(0, 30) })));
    return { ok: true, shops };
  };

  ops.followers = async (uid, d) => {
    await need('ikutiKedai', 'Ikuti Kedai');
    const me = await who(uid, 'vendor');
    if (!me.roles.vendor) throw new HttpsError('permission-denied', 'Untuk vendor sahaja.');
    const all = (await val('social/followers/' + uid)) || {};
    const ids = Object.entries(all).sort((a, b) => b[1] - a[1]).slice(0, 100);
    const list = await Promise.all(ids.map(async ([f, at]) => { const w = await who(f, 'customer'); return { uid: f, n: w.n || 'Ahli', at }; }));   // nama dipendekkan sahaja — tiada telefon/emel
    const wk = Object.values(all).filter((t) => Date.now() - Number(t) < 7 * 864e5).length;
    return { ok: true, count: Number(await val('social/followerCount/' + uid)) || 0, newWeek: wk, followers: list };
  };

  /* ---------- Profil ---------- */
  ops.profile = async (uid, d) => {
    await need('komuniti', 'Komuniti');
    const target = d.uid && UID.test(String(d.uid)) ? String(d.uid) : uid;
    const t = await who(target, d.as && target === uid ? d.as : null);
    if (!t.role) throw new HttpsError('not-found', 'Profil tidak ditemui.');
    const [prof, st, fc] = await Promise.all([val('social/profiles/' + target), val('social/stats/' + target), val('social/followerCount/' + target)]);
    const b = (await on('lencana')) ? await badgesFor(target) : null;
    const rec = b ? await syncBadges(target, b) : null;
    const keys = await keysFrom('social/byUser/' + target, null, 10);
    return { ok: true, me: target === uid, profile: { uid: target, n: t.n, role: t.role, roles: Object.keys(t.roles), bio: (prof || {}).bio || '', area: (prof || {}).area || null },
      stats: { posts: Number((st || {}).posts) || 0, likes: Number((st || {}).likes) || 0, events: Number((st || {}).events) || 0, followers: t.roles.vendor ? Number(fc) || 0 : null,
        done: b ? b.done : null, tier: b ? b.tier : null, team: b ? b.team : null },
      badges: rec, posts: await loadPosts(keys, uid) };
  };
  ops.profileSave = async (uid, d) => {
    await need('komuniti', 'Komuniti');
    await author(uid, d.as);
    const bio = clean(d.bio, 160); if (bio) screen(bio, 'Bio');
    const up = { bio, at: Date.now() };
    const prev = (await val('social/profiles/' + uid)) || {};
    if (d.area != null) {
      const list = await areas(); const a = String(d.area || '');
      if (a && !list.includes(a)) throw new HttpsError('invalid-argument', 'Kawasan tidak sah.');
      up.area = a || null;
      if (prev.area && prev.area !== a) await db.ref('social/areaMembers/' + slug(prev.area) + '/' + uid).remove();
      if (a) await db.ref('social/areaMembers/' + slug(a) + '/' + uid).set(Date.now());
    }
    await db.ref('social/profiles/' + uid).update(up);
    return { ok: true };
  };

  /* ---------- Notifikasi ---------- */
  ops.notifs = async (uid) => {
    const ns = (await db.ref('social/notif/' + uid).orderByKey().limitToLast(40).once('value')).val() || {};
    return { ok: true, items: Object.entries(ns).reverse().map(([id, x]) => ({ id, t: x.t, fromN: x.fromN || 'MYRIDERKU', from: x.from || null, pid: x.pid || null, ev: x.ev || null, shop: x.shop || null, text: x.text || '', at: x.at, read: !!x.read })) };
  };
  ops.notifsRead = async (uid) => {
    const ns = (await db.ref('social/notif/' + uid).orderByKey().limitToLast(40).once('value')).val() || {};
    const up = {}; for (const [id, x] of Object.entries(ns)) if (!x.read) up[id + '/read'] = true;
    if (Object.keys(up).length) await db.ref('social/notif/' + uid).update(up);
    return { ok: true, marked: Object.keys(up).length };
  };

  /* ---------- Pasukan Affiliate ---------- */
  async function teamAccess(uid, room) {
    if (!UID.test(room)) throw new HttpsError('invalid-argument', 'Pasukan tidak sah.');
    if (room === uid) return true;
    if (await val('referrals/' + room + '/' + uid)) return true;
    throw new HttpsError('permission-denied', 'Anda bukan ahli pasukan ini.');
  }
  ops.team = async (uid) => {
    await need('pasukan', 'Pasukan Affiliate');
    const [pb, refs] = await Promise.all([val('pembimbing/' + uid), val('referrals/' + uid)]);
    const s = await perfStats().catch(() => null);
    const member = async (m, x) => {
      const w = await who(m); const R = s && s.rider && s.rider[m], V = s && s.vendor && s.vendor[m];
      return { uid: m, n: w.n || 'Ahli baharu', role: w.role || (x && x.role) || 'customer', status: (x && x.status) || 'registered', at: (x && x.at) || null,
        done: (R ? R.all.done : 0) + (V ? V.all.done : 0) + ((s && s.customer && s.customer[m]) || 0), tier: (R && R.tier && R.tier.n) || (V && V.tier && V.tier.n) || null };
    };
    const ids = Object.keys(refs || {}).filter((x) => UID.test(x)).slice(0, 300);
    const members = [];
    for (let i = 0; i < ids.length; i += 25) members.push(...await Promise.all(ids.slice(i, i + 25).map((m) => member(m, refs[m]))));
    members.sort((a, b) => (b.at || 0) - (a.at || 0));
    const mentor = pb && pb.mentorUid && UID.test(pb.mentorUid) ? await member(pb.mentorUid, null) : null;
    return { ok: true, code: (pb && pb.code) || null, members, mentor, active: members.filter((m) => m.status === 'active').length, newWeek: members.filter((m) => m.at && Date.now() - m.at < 7 * 864e5).length };
  };
  ops.teamChat = async (uid, d) => {
    await need('pasukan', 'Pasukan Affiliate');
    const room = String(d.room || uid); await teamAccess(uid, room);
    const m = (await db.ref('social/team/' + room).orderByKey().limitToLast(60).once('value')).val() || {};
    return { ok: true, room, msgs: Object.entries(m).filter(([, x]) => x && !x.hidden).map(([id, x]) => ({ id, uid: x.uid, n: x.n, text: x.text, at: x.at, mine: x.uid === uid, lead: x.uid === room })) };
  };
  ops.teamSend = async (uid, d) => {
    await need('pasukan', 'Pasukan Affiliate');
    const me = await author(uid, d.as);
    const room = String(d.room || uid); await teamAccess(uid, room);
    const text = clean(d.text, 400); if (!text) throw new HttpsError('invalid-argument', 'Mesej kosong.');
    screen(text, 'Mesej');
    await limit(uid, 'team', LIMITS.teamMsgPerDay, 2000);
    const ref = await db.ref('social/team/' + room).push({ uid, n: me.n, text, at: Date.now() });
    return { ok: true, id: ref.key };
  };
  ops.teamReport = async (uid, d) => {
    await need('pasukan', 'Pasukan Affiliate');
    const room = String(d.room || ''); await teamAccess(uid, room);
    const mid = String(d.mid || ''); if (!KEY.test(mid)) throw new HttpsError('invalid-argument', 'Mesej tidak sah.');
    const m = await val('social/team/' + room + '/' + mid); if (!m) throw new HttpsError('not-found', 'Mesej tiada.');
    if (m.uid === uid) throw new HttpsError('invalid-argument', 'Tidak boleh melaporkan mesej sendiri.');
    const reason = REASONS.includes(d.reason) ? d.reason : 'lain';
    let first = false;
    await tx(db.ref('social/reportedBy/t_' + room + '_' + mid + '/' + uid), (c) => { first = false; if (c) return; first = true; return Date.now(); });
    if (!first) return { ok: true, already: true };
    await db.ref('social/reports').push({ team: room, mid, by: uid, reason, at: Date.now(), status: 'open' });
    let n = 0; await tx(db.ref('social/team/' + room + '/' + mid + '/reports'), (c) => { n = (Number(c) || 0) + 1; return n; });
    const lim = Object.keys((await val('referrals/' + room)) || {}).length >= 4 ? 3 : 2;   // pasukan kecil: 2 laporan
    if (n >= lim) await db.ref('social/team/' + room + '/' + mid + '/hidden').set(true);
    return { ok: true, hidden: n >= lim };
  };
  ops.congrats = async (uid, d) => {
    await need('pasukan', 'Pasukan Affiliate');
    const me = await author(uid, d.as);
    const m = String(d.member || ''); if (!UID.test(m) || m === uid) throw new HttpsError('invalid-argument', 'Ahli tidak sah.');
    const pb = await val('pembimbing/' + uid);
    if (!(await val('referrals/' + uid + '/' + m)) && !(pb && pb.mentorUid === m)) throw new HttpsError('permission-denied', 'Hanya ahli pasukan anda.');
    let first = false; await tx(db.ref('social/rl/' + ymd(Date.now()) + '/' + uid + '/tahniah_' + m), (c) => { first = false; if (c) return; first = true; return 1; });
    if (!first) throw new HttpsError('resource-exhausted', 'Anda sudah mengucapkan tahniah hari ini.');
    await notify(m, { t: 'tahniah', from: uid, fromN: me.n, text: clean(d.text, 120) || 'Tahniah atas usaha anda! Teruskan 💪' });
    return { ok: true };
  };

  /* ---------- Kegiatan sosial (tiada wang) ---------- */
  ops.events = async (uid, d) => {
    await need('kegiatanSosial', 'Kegiatan Sosial');
    const all = (await db.ref('social/events').orderByKey().limitToLast(150).once('value')).val() || {};
    const now = Date.now(), area = d.area ? String(d.area) : null;
    const out = [];
    for (const [id, e] of Object.entries(all)) {
      if (!e || e.hidden || e.cancelled || Number(e.at) < now - 6 * 3600e3) continue;
      if (area && e.area !== area) continue;
      out.push({ id, title: e.title, desc: e.desc, place: e.place, area: e.area, at: e.at, n: e.n, by: e.by, going: e.going || 0, me: !!(await val('social/eventGoing/' + id + '/' + uid)), mine: e.by === uid });
    }
    out.sort((a, b) => a.at - b.at);
    return { ok: true, events: out.slice(0, 60) };
  };
  ops.eventCreate = async (uid, d) => {
    await need('kegiatanSosial', 'Kegiatan Sosial');
    const me = await author(uid, d.as);
    const title = clean(d.title, 80), desc = clean(d.desc, 600), place = clean(d.place, 120), at = Number(d.at), now = Date.now();
    if (title.length < 5) throw new HttpsError('invalid-argument', 'Tajuk terlalu pendek.');
    if (place.length < 3) throw new HttpsError('invalid-argument', 'Nyatakan tempat.');
    if (!(at > now + 3600e3 && at < now + 90 * 864e5)) throw new HttpsError('invalid-argument', 'Tarikh mesti antara 1 jam hingga 90 hari dari sekarang.');
    [title, desc, place].forEach((x) => x && screen(x, 'Kegiatan'));
    if (/\b(derma|sumbangan wang|bayar|transfer|pindah wang|akaun bank|duit|rm\s?\d)/i.test(title + ' ' + desc)) throw new HttpsError('invalid-argument', 'Kutipan wang/derma tidak dibenarkan dalam kegiatan MYRIDERKU. Kegiatan hanya untuk penyertaan sukarela.');
    const list = await areas(); const area = list.includes(String(d.area)) ? String(d.area) : null;
    if (!area) throw new HttpsError('invalid-argument', 'Pilih kawasan.');
    await limit(uid, 'event', LIMITS.eventsPerDay, 30000);
    const ref = db.ref('social/events').push();
    await ref.set({ title, desc, place, area, at, by: uid, n: me.n, r: me.role, going: 1, created: now });
    await db.ref('social/eventGoing/' + ref.key + '/' + uid).set(now);
    await bump('social/stats/' + uid + '/events', 1);
    const when = new Date(at + MYT).toISOString().slice(0, 16).replace('T', ' ');
    await createPost(me, { text: '📅 ' + title + '\n🗓 ' + when + ' · 📍 ' + place + (desc ? '\n' + desc.slice(0, 300) : ''), kind: 'kegiatan', area }, { ev: ref.key, screened: true });
    return { ok: true, id: ref.key };
  };
  ops.eventJoin = async (uid, d) => {
    await need('kegiatanSosial', 'Kegiatan Sosial');
    const me = await author(uid, d.as);
    const id = String(d.id || ''); if (!KEY.test(id)) throw new HttpsError('invalid-argument', 'Kegiatan tidak sah.');
    const e = await val('social/events/' + id); if (!e || e.hidden || e.cancelled) throw new HttpsError('not-found', 'Kegiatan tiada.');
    const want = d.on !== false; let changed = false;
    await tx(db.ref('social/eventGoing/' + id + '/' + uid), (c) => { changed = false; if (!!c === want) return; changed = true; return want ? Date.now() : null; });
    if (changed) {
      await bump('social/events/' + id + '/going', want ? 1 : -1);
      await bump('social/stats/' + uid + '/events', want ? 1 : -1);
      if (want) await notify(e.by, { t: 'sertai', from: uid, fromN: me.n, ev: id, text: 'akan menyertai "' + e.title + '"' });
    }
    return { ok: true, going: want, count: Number(await val('social/events/' + id + '/going')) || 0 };
  };

  const daily = require('./social-daily')({ media, db, val, on, need, who, author, limit, noDup, notify, createPost, clean, screen, bump, award, perfStats, UID, KEY, IMG });
  Object.assign(ops, daily.ops);
  const api = {};
  api.social = async (req) => {
    const uid = requireAuth(req), d = req.data || {};
    const op = String(d.op || '');
    if (!Object.prototype.hasOwnProperty.call(ops, op)) throw new HttpsError('invalid-argument', 'Operasi tidak dikenali.');
    const hasil = await ops[op](uid, d, false);
    return samaran ? samaran.bersih(hasil) : hasil;   // semakan suis Kunci Ciri dibuat dalam setiap operasi
  };

  /* ---------- Admin ---------- */
  api.adminSocial = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = req.data || {}, op = String(d.op || ''), by = req.auth.uid, log = (x) => db.ref('adminLogs').push(Object.assign({ type: 'social_' + op, by, at: Date.now() }, x));
    if (op === 'overview') {
      const [rep, posts, ev] = await Promise.all([db.ref('social/reports').orderByKey().limitToLast(100).once('value'), db.ref('social/posts').orderByKey().limitToLast(30).once('value'), db.ref('social/events').orderByKey().limitToLast(30).once('value')]);
      const reports = [];
      for (const [id, r] of Object.entries(rep.val() || {}).reverse()) {
        if (r.status !== 'open') continue;
        if (r.story) { const st = (await val('social/stories/' + r.story)) || {}; reports.push({ id, story: r.story, reason: r.reason, at: r.at, text: st.text ? String(st.text).slice(0, 200) : (st.img ? '[stori gambar]' : '[stori telah tamat]'), author: st.n, authorUid: st.uid, hidden: !!st.hidden }); continue; }
        if (r.team) { const m = (await val('social/team/' + r.team + '/' + r.mid)) || {}; reports.push({ id, team: r.team, mid: r.mid, reason: r.reason, at: r.at, text: String(m.text || '').slice(0, 200), author: m.n, authorUid: m.uid, hidden: !!m.hidden }); continue; }
        const p = (await val('social/posts/' + r.pid)) || {}, c = r.cid ? (await val('social/comments/' + r.pid + '/' + r.cid)) || {} : null;
        reports.push({ id, pid: r.pid, cid: r.cid || null, reason: r.reason, at: r.at, text: String(c ? c.text : p.text || '').slice(0, 200), author: c ? c.n : p.n, authorUid: c ? c.uid : p.uid, hidden: !!(c ? c.hidden : p.hidden) });
      }
      return { ok: true, reports, areas: await areas(),
        posts: Object.entries(posts.val() || {}).reverse().map(([id, p]) => ({ id, n: p.n, r: p.r, kind: p.kind, text: String(p.text || '').slice(0, 160), at: p.at, likes: p.likes || 0, comments: p.comments || 0, hidden: !!p.hidden, deleted: !!p.deleted, uid: p.uid })),
        events: Object.entries(ev.val() || {}).reverse().map(([id, e]) => ({ id, title: e.title, area: e.area, at: e.at, going: e.going || 0, hidden: !!e.hidden, n: e.n })) };
    }
    if (op === 'hide') {
      const team = d.team ? String(d.team) : null, story = !!d.story;
      const pid = String(d.id || ''), cid = d.cid ? String(d.cid) : null, kind = d.event ? 'event' : 'post';
      if (!KEY.test(pid) || (cid && !KEY.test(cid)) || (team && !UID.test(team))) throw new HttpsError('invalid-argument', 'ID tidak sah.');
      const path = story ? 'social/stories/' + pid : team ? 'social/team/' + team + '/' + pid : kind === 'event' ? 'social/events/' + pid : cid ? 'social/comments/' + pid + '/' + cid : 'social/posts/' + pid;
      if (!(await val(path))) throw new HttpsError('not-found', 'Tiada.');
      await db.ref(path + '/hidden').set(d.hidden !== false ? true : null);
      if (d.hidden === false) await db.ref(path + '/reports').set(0);
      const rep = (await val('social/reports')) || {}; const up = {};
      for (const [id, r] of Object.entries(rep)) if (r.status === 'open' && (story ? r.story === pid : team ? r.team === team && r.mid === pid : r.pid === pid && (r.cid || null) === cid)) up[id + '/status'] = d.hidden !== false ? 'tindakan' : 'ditolak';
      if (Object.keys(up).length) await db.ref('social/reports').update(up);
      await log({ target: path, hidden: d.hidden !== false });
      return { ok: true };
    }
    if (op === 'peserta') {   // 👥 Admin: senarai & profil peserta Komuniti — BACA SAHAJA (tiada tulisan)
      const S = (x, n) => (x == null || x === '' ? null : clean(x, n || 80) || null);
      const whoA = async (u) => { const [c, r, v] = await Promise.all(['customers/', 'riders/', 'vendors/'].map((x) => val(x + u))); const C = c || {}, R = r || {}, Vd = v || {};
        return { name: S(C.name || R.name || Vd.name, 60), phone: S(C.phone || R.phone || Vd.phone, 20), email: S(C.email || R.email || Vd.email, 120), shop: S(Vd.shop, 60), roles: [c && 'Pelanggan', r && 'Rider', v && 'Vendor'].filter(Boolean) }; };
      const want = String(d.uid || '');
      if (!want) {
        const [st, ban] = await Promise.all([val('social/stats'), val('social/banned')]);
        const ids = Object.keys(st || {}).filter((u) => UID.test(u) && u !== 'admin');
        const list = ids.map((u) => { const x = st[u] || {}; return { uid: u, posts: +x.posts || 0, likes: +x.likes || 0, events: +x.events || 0, banned: !!(ban || {})[u] }; })
          .sort((a, b) => (b.posts + b.likes) - (a.posts + a.likes)).slice(0, 150);
        await Promise.all(list.map(async (a) => { const [w, pr] = await Promise.all([whoA(a.uid), val('social/profiles/' + a.uid + '/area')]); Object.assign(a, w, { area: S(pr, 40) }); }));
        return { ok: true, total: ids.length, list };
      }
      if (!UID.test(want)) throw new HttpsError('invalid-argument', 'ID tidak sah.');
      const [w, prof, st, fc, fol, bdg, ban, mine] = await Promise.all([whoA(want), val('social/profiles/' + want), val('social/stats/' + want), val('social/followerCount/' + want), val('social/follows/' + want), val('social/badges/' + want), val('social/banned/' + want), db.ref('social/byUser/' + want).orderByKey().limitToLast(20).once('value').then((x) => x.val() || {})]);
      const P = prof || {}, pids = Object.keys(mine).reverse();
      const posts = (await Promise.all(pids.map(async (pid) => { const x = await val('social/posts/' + pid); return x ? { id: pid, kind: S(x.kind, 20), text: S(x.text, 200), at: +x.at || 0, likes: +x.likes || 0, comments: +x.comments || 0, hidden: !!x.hidden, deleted: !!x.deleted, img: !!x.img } : null; }))).filter(Boolean);
      const rep = (await db.ref('social/reports').orderByKey().limitToLast(300).once('value')).val() || {}, set = new Set(pids);
      const laporan = Object.values(rep).filter((r) => r && r.pid && set.has(r.pid)).map((r) => ({ reason: S(r.reason, 80), at: +r.at || 0, status: S(r.status, 20) })).sort((a, b) => b.at - a.at).slice(0, 20);
      return { ok: true, uid: want, who: w, area: S(P.area, 40), bio: S(P.bio, 200), stat: { posts: +(st || {}).posts || 0, likes: +(st || {}).likes || 0, events: +(st || {}).events || 0, pengikut: +fc || 0, mengikuti: Object.keys(fol || {}).length },
        lencana: Object.entries(bdg || {}).map(([k, b]) => ({ k, n: S((b || {}).n, 40) || k, at: +(b || {}).at || 0, revoked: !!(b || {}).revoked })).sort((a, b) => b.at - a.at),
        banned: ban ? { at: +ban.at || 0, reason: S(ban.reason, 200) } : null, posts, laporan };
    }
    if (op === 'ban') {
      const u = String(d.uid || ''); if (!UID.test(u)) throw new HttpsError('invalid-argument', 'ID tidak sah.');
      await db.ref('social/banned/' + u).set(d.on === false ? null : { at: Date.now(), by, reason: clean(d.reason, 200) });
      await log({ uid: u, on: d.on !== false });
      return { ok: true };
    }
    if (op === 'announce') {
      const text = clean(d.text, 1000); if (text.length < 5) throw new HttpsError('invalid-argument', 'Pengumuman terlalu pendek.');
      const area = d.area ? String(d.area) : null;
      if (area && !(await areas()).includes(area)) throw new HttpsError('invalid-argument', 'Kawasan tidak sah.');
      const { pid } = await createPost({ uid: 'admin', n: 'MYRIDERKU', role: 'admin' }, { text, kind: 'pengumuman', area });
      let notified = 0;
      if (area) {
        const mem = Object.keys((await val('social/areaMembers/' + slug(area))) || {}).slice(0, 5000);
        for (let i = 0; i < mem.length; i += 100) await Promise.all(mem.slice(i, i + 100).map((m) => notify(m, { t: 'umum', fromN: 'MYRIDERKU', pid, text: text.slice(0, 80) })));
        notified = mem.length;
      }
      await log({ pid, area, notified });
      return { ok: true, id: pid, notified };
    }
    if (op === 'areas') {
      const list = (Array.isArray(d.areas) ? d.areas : []).map((x) => clean(x, 40)).filter((x) => x.length >= 2);
      const uniq = [...new Set(list)].slice(0, 60);
      if (uniq.length < 1) throw new HttpsError('invalid-argument', 'Sekurang-kurangnya satu kawasan.');
      await db.ref('settings/social/areas').set(uniq);
      await log({ n: uniq.length });
      return { ok: true, areas: uniq };
    }
    if (op === 'badges') {   // semak rekod lencana: terkini, atau seorang pengguna
      if (d.uid) {
        const u = String(d.uid); if (!UID.test(u)) throw new HttpsError('invalid-argument', 'ID tidak sah.');
        const w = await who(u); const rec = (await val('social/badges/' + u)) || {};
        return { ok: true, user: { uid: u, n: w.n, role: w.role }, badges: Object.entries(rec).map(([k, r]) => Object.assign({ k }, r)).sort((a, z) => z.at - a.at) };
      }
      const log = (await db.ref('social/badgeLog').orderByKey().limitToLast(60).once('value')).val() || {};
      return { ok: true, recent: Object.entries(log).reverse().map(([id, x]) => Object.assign({ id }, x)) };
    }
    if (op === 'badgeRevoke') {
      const u = String(d.uid || ''), k = String(d.k || '');
      if (!UID.test(u) || !/^[a-z0-9]{1,12}$/.test(k)) throw new HttpsError('invalid-argument', 'ID tidak sah.');
      const ref = db.ref('social/badges/' + u + '/' + k); const r = await val('social/badges/' + u + '/' + k);
      if (!r) throw new HttpsError('not-found', 'Rekod lencana tiada.');
      const on = d.on === false;   // on:false = pulihkan
      await ref.update(on ? { revoked: null, revokedBy: null, revokedAt: null, why: null } : { revoked: true, revokedBy: by, revokedAt: Date.now(), why: clean(d.reason, 200) || 'Semakan Admin' });
      await log({ uid: u, k, revoked: !on });
      return { ok: true };
    }
    if (op === 'awardWeek') { const r = await daily.admin.awardWeek(d, by); await log({ wk: r.wk, winners: (r.winners || []).length }); return r; }
    if (op === 'storyDel') { const r = await daily.admin.storyDel(d, by); await log({ story: String(d.id || '') }); return r; }
    if (op === 'del') return ops.del(by, d, true);
    if (op === 'mediaStatus') return media.status();
    if (op === 'mediaMigrate') { const r = await media.migrate(d, by); if (!r.dryRun) await log({ tried: r.summary.tried, okCount: r.summary.ok }); return r; }
    throw new HttpsError('invalid-argument', 'Operasi tidak dikenali.');
  };
  /* ---------- Pencetus: menu & promosi kedai baharu → pengikut (baca sahaja vmenu/vshops; tidak menulis Marketplace) ---------- */
  async function tellFollowers(v, kind, key, text) {
    try {
      if (!UID.test(v) || !(await on('komuniti')) || !(await on('ikutiKedai'))) return 0;
      let first = false;
      await tx(db.ref('social/menuNotified/' + v + '/' + key), (c) => { first = false; if (c) return; first = true; return Date.now(); });
      if (!first) return 0;
      let ok = false;   // had: 6 notifikasi kedai sehari (elak spam bila vendor muat naik banyak produk)
      await tx(db.ref('social/rl/' + ymd(Date.now()) + '/' + v + '/shopNotif'), (c) => { ok = false; if ((Number(c) || 0) >= 6) return; ok = true; return (Number(c) || 0) + 1; });
      if (!ok) return 0;
      const sh = (await val('vshops/' + v)) || {}, vd = (await val('vendors/' + v)) || {};
      if (vd.approved !== true || vd.suspended === true) return 0;
      const n = String(sh.name || vd.shop || 'Kedai').replace(/[<>]/g, '').slice(0, 30);
      const fol = Object.keys((await val('social/followers/' + v)) || {}).slice(0, 2000);
      const msg = { t: kind, from: v, fromN: n, shop: v, text: String(text).slice(0, 80) };
      for (let i = 0; i < fol.length; i += 100) await Promise.all(fol.slice(i, i + 100).map((f) => notify(f, msg).catch(() => {})));
      return fol.length;
    } catch (e) { console.warn('social tellFollowers', e.message); return 0; }
  }
  const onMenu = async (v, id, b, a) => {
    if (!a || a.on === false || !a.n) return 0;
    const nm = String(a.n).replace(/[<>]/g, '').slice(0, 60);
    if (!b) return tellFollowers(v, 'menu', String(id).slice(0, 40) + '_m', 'Menu baharu: ' + nm);
    if ((b.pp == null || b.pp === '') && a.pp != null && a.pp !== '') return tellFollowers(v, 'promosi', String(id).slice(0, 40) + '_p' + String(a.pp).replace(/\D/g, ''), 'Harga promosi untuk ' + nm);
    return 0;
  };
  const onShopPromo = async (v, b, a) => {
    const t = String(a || '').replace(/[<>]/g, '').trim();
    if (!t || t === String(b || '').trim()) return 0;
    return tellFollowers(v, 'promosi', 'promo_' + hash(t), t);
  };
  return { api, media, hooks, screen, badgesFor, onMenu, onShopPromo, awardWeek: (now) => daily.awardWeek(now || Date.now(), 'jadual') };
};
module.exports.screen = screen;
module.exports.slug = slug;
