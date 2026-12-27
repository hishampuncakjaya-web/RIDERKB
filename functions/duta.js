/* MYRIDERKU — LIGA DUTA (persaingan menyebarkan MYRIDERKU, kos sifar).
   Mata HANYA daripada hasil sebenar yang disahkan pelayan (bukan tekan butang kongsi):
     klik unik pautan (1, had 30/hari) · pendaftaran melalui pautan (10) · pesanan pertama jemputan (30) · pesanan seterusnya (5).
   Pendaftaran yang ditahan kerana bendera fraud tidak diberi mata. Pesanan yang direfund → mata ditarik balik.
   Liga mingguan (Isnin–Ahad, waktu Malaysia): ranking, jurang ke kedudukan atas, streak hari, misi mingguan, peringkat seumur hidup,
   notifikasi hasil ("pautan diklik", "rakan mendaftar", "pesanan pertama") & "anda dipintas", Juara mingguan + lencana.
   Tiada ganjaran tunai tambahan (ganjaran wang kekal pada Affiliate sedia ada); tiada kadar komisen dipaparkan.
   Nod (pelayan sahaja): duta/ev/{uid}/{key}, duta/w/{minggu}/{uid}, duta/u/{uid}, duta/cap/{hari}/{uid}, duta/nt/{uid}, duta/hof/{minggu}, duta/vi/{vendorUid}/{orderId} (💌 terima kasih). */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const { tx } = require('./lib/tx');
const UID = /^[A-Za-z0-9_-]{1,128}$/;
const PTS = { click: 1, signup: 10, first: 30, order: 5 };
const CLICK_CAP = 30;
const TIERS = [[0, 'Gangsa', '🥉'], [50, 'Perak', '🥈'], [200, 'Emas', '🥇'], [600, 'Platinum', '💠'], [1500, 'Berlian', '💎']];

module.exports = (db, requireAuth, opts) => {
  opts = opts || {};
  const push = opts.push || null, now = opts.now || (() => Date.now());
  const myt = (t) => new Date(t + 8 * 3600 * 1000);
  const day = (t) => myt(t).toISOString().slice(0, 10).replace(/-/g, '');
  const week = (t) => { const d = myt(t), wd = (d.getUTCDay() + 6) % 7; return day(t - wd * 86400000); };   // Isnin minggu itu (MYT)
  const tier = (total) => { let r = TIERS[0]; TIERS.forEach((x) => { if (total >= x[0]) r = x; }); const nx = TIERS[TIERS.indexOf(r) + 1]; return { name: r[1], icon: r[2], next: nx ? { name: nx[1], need: nx[0] - total } : null }; };
  const val = async (p) => (await db.ref(p).once('value')).val();
  const short = (n) => { const p = String(n || '').trim().split(/\s+/).filter(Boolean); return p.length ? (p[0].slice(0, 14) + (p[1] ? ' ' + p[1][0].toUpperCase() + '.' : '')) : 'Duta'; };
  async function nameOf(uid) {
    const [c, r, v] = await Promise.all(['customers/', 'riders/', 'vendors/'].map((x) => val(x + uid)));
    if (v && (v.shop || v.name)) return { n: String(v.shop || v.name).slice(0, 24), r: 'vendor' };
    if (r && r.name) return { n: short(r.name), r: 'rider' };
    return { n: short(c && c.name), r: 'customer' };
  }
  const notify = async (uid, kind, msg) => {   // had: setiap jenis notifikasi maks sekali / 30 minit bagi setiap pengguna
    if (!push || !push.toUser) return;
    const ok = await tx(db.ref('duta/nt/' + uid + '/' + kind), (t) => (t && now() - t < 30 * 60000 ? undefined : now()));
    if (ok.committed) await push.toUser(uid, null, Object.assign({ url: 'pembimbing.html#liga', tag: 'duta-' + kind }, msg)).catch(() => {});
  };

  /** Beri mata (idempoten mengikut key). */
  async function award(uid, kind, key, meta) {
    if (!uid || !UID.test(uid) || !PTS[kind]) return null;
    const t = now(), wk = week(t), d = day(t), pts = PTS[kind];
    if (kind === 'click') { const c = await tx(db.ref('duta/cap/' + d + '/' + uid), (n) => ((Number(n) || 0) >= CLICK_CAP ? undefined : (Number(n) || 0) + 1)); if (!c.committed) return null; }
    const ev = await tx(db.ref('duta/ev/' + uid + '/' + String(key).replace(/[.#$/[\]]/g, '_').slice(0, 120)), (e) => (e ? undefined : { k: kind, p: pts, w: wk, at: t, m: meta || null }));
    if (!ev.committed) return null;
    // 💌 Indeks pesanan → Duta untuk "Terima kasih daripada kedai" (identiti Duta TIDAK didedahkan kepada vendor)
    if (/^o_/.test(String(key))) { try { const oid = String(key).slice(2).replace(/[.#$/[\]]/g, '_'), vu = await val('orders/' + oid + '/vendorUid'); if (vu && UID.test(String(vu))) await db.ref('duta/vi/' + vu + '/' + oid).set({ u: uid, at: t }); } catch (_) {} }
    let before = 0, after = 0;
    await tx(db.ref('duta/w/' + wk + '/' + uid), (x) => { x = x || { p: 0, c: 0, s: 0, o: 0 }; before = Number(x.p) || 0; x.p = before + pts; after = x.p; x[{ click: 'c', signup: 's', first: 'o', order: 'o' }[kind]] = (x[{ click: 'c', signup: 's', first: 'o', order: 'o' }[kind]] || 0) + 1; x.at = t; return x; });
    const u0 = await val('duta/u/' + uid);
    const nm = u0 && u0.n ? null : await nameOf(uid);
    await tx(db.ref('duta/u/' + uid), (u) => {
      u = u || { total: 0 }; u.total = (Number(u.total) || 0) + pts;
      if (nm) { u.n = nm.n; u.r = nm.r; }
      if (u.last !== d) { const y = day(t - 86400000); u.streak = u.last === y ? (Number(u.streak) || 0) + 1 : 1; u.best = Math.max(Number(u.best) || 0, u.streak); u.last = d; }
      return u;
    });
    // Notifikasi hasil kepada Duta
    const M = { click: ['👀 Pautan anda diklik!', 'Seseorang membuka pautan MYRIDERKU anda. +1 mata Liga Duta.'], signup: ['🎉 Rakan mendaftar melalui pautan anda!', '+10 mata Liga Duta. Teruskan menyebarkan!'], first: ['🛵 Pesanan pertama daripada jemputan anda!', '+30 mata Liga Duta. Hebat!'], order: ['📦 Jemputan anda membuat pesanan lagi', '+5 mata Liga Duta.'] }[kind];
    await notify(uid, kind, { title: M[0], body: M[1] });
    // Duta yang baru dipintas (mata mereka di antara sebelum & selepas) → "Anda dipintas!"
    try {
      const board = (await db.ref('duta/w/' + wk).orderByChild('p').startAt(before).endAt(after - 0.001).limitToLast(20).once('value')).val() || {};
      await Promise.all(Object.keys(board).filter((o) => o !== uid && Number(board[o].p) >= before && Number(board[o].p) < after)
        .map((o) => notify(o, 'overtaken', { title: '⚡ Anda dipintas dalam Liga Duta!', body: 'Seorang Duta baru memintas kedudukan anda minggu ini. Kongsi sekarang untuk rampas semula!' })));
    } catch (_) {}
    return { pts, week: wk };
  }

  /** Tarik balik mata (contoh: pesanan direfund). */
  async function revoke(uid, key) {
    if (!uid || !UID.test(uid)) return false;
    const ref = db.ref('duta/ev/' + uid + '/' + String(key).replace(/[.#$/[\]]/g, '_').slice(0, 120));
    let e = null; const r = await tx(ref, (x) => { e = null; if (x === null) return null; if (x.r) return undefined; e = Object.assign({}, x); x.r = now(); return x; });   // null → paksa baca nilai pelayan
    if (!r.committed || !e || !r.snapshot.exists()) return false;
    const f = { click: 'c', signup: 's', first: 'o', order: 'o' }[e.k];
    await tx(db.ref('duta/w/' + e.w + '/' + uid), (w) => { if (w === null) return null; w.p = Math.max(0, (Number(w.p) || 0) - e.p); if (f) w[f] = Math.max(0, (Number(w[f]) || 0) - 1); return w; });
    await tx(db.ref('duta/u/' + uid + '/total'), (p) => Math.max(0, (Number(p) || 0) - e.p));
    return true;
  }

  /** Papan Liga: ranking mingguan, kedudukan saya, jurang, misi, streak, peringkat, juara minggu lalu. */
  async function dutaBoard(req) {
    const uid = requireAuth(req), t = now(), wk = week(t), prev = week(t - 7 * 86400000);
    const [all, me, hof, prize] = await Promise.all([val('duta/w/' + wk), val('duta/u/' + uid), val('duta/hof/' + prev), val('settings/duta/hadiah')]);
    const rows = Object.entries(all || {}).filter(([, x]) => x && Number(x.p) > 0).sort((a, b) => (b[1].p - a[1].p) || ((a[1].at || 0) - (b[1].at || 0)));
    const names = {};
    await Promise.all(rows.slice(0, 50).map(async ([u]) => { const x = await val('duta/u/' + u); names[u] = x || {}; }));
    const sm = opts.samaran ? await opts.samaran.peta(rows.slice(0, 50).map(([u]) => u).filter((u) => names[u].r !== 'vendor')) : {};   // 🎭
    const idx = rows.findIndex(([u]) => u === uid), mw = (all && all[uid]) || { p: 0, c: 0, s: 0, o: 0 };
    const total = Number(me && me.total) || 0, tr = tier(total);
    const board = rows.slice(0, 50).map(([u, x], i) => { const n = names[u] || {}; return { rank: i + 1, name: sm[u] || n.n || 'Duta', role: n.r || 'customer', tier: tier(Number(n.total) || 0).icon, p: x.p, me: u === uid || undefined }; });
    return {
      week: wk, endsAt: Date.parse(wk.slice(0, 4) + '-' + wk.slice(4, 6) + '-' + wk.slice(6, 8) + 'T00:00:00+08:00') + 7 * 86400000,
      me: { rank: idx >= 0 ? idx + 1 : null, p: Number(mw.p) || 0, gap: idx > 0 ? Math.max(1, rows[idx - 1][1].p - (Number(mw.p) || 0) + 1) : (idx === -1 ? 1 : null),
        clicks: mw.c || 0, signups: mw.s || 0, orders: mw.o || 0, total, tier: tr, streak: me && me.last && (me.last === day(t) || me.last === day(t - 86400000)) ? Number(me.streak) || 0 : 0, best: Number(me && me.best) || 0,
        badges: Object.keys((me && me.b) || {}).slice(-20), thanks: Number(me && me.ty) || 0 },
      community: await community(rows, prev),
      missions: [{ t: 'Dapat 5 klik unik', cur: Math.min(5, mw.c || 0), goal: 5 }, { t: '1 pendaftaran baharu', cur: Math.min(1, mw.s || 0), goal: 1 }, { t: '1 pesanan daripada jemputan', cur: Math.min(1, mw.o || 0), goal: 1 }],
      board, players: rows.length, champions: hof || [], prize: prize ? String(prize).slice(0, 140) : null,
      points: PTS,
      coach: coach(rows, idx, mw, me, total, t),
    };
  }

  /** 🤝 Misi komuniti mingguan: jumlah pendaftaran + pesanan SEBENAR semua Duta minggu ini (agregat sahaja).
      Sasaran: settings/duta/misi (Admin, nombor) atau automatik = 110% minggu lepas (min 10). */
  async function community(rows, prev) {
    const cur = rows.reduce((a, [, x]) => a + (Number(x.s) || 0) + (Number(x.o) || 0), 0);
    const [set, last] = await Promise.all([val('settings/duta/misi'), val('duta/w/' + prev)]);
    const lp = Object.values(last || {}).reduce((a, x) => a + (Number(x && x.s) || 0) + (Number(x && x.o) || 0), 0);
    const goal = Number(set) > 0 ? Math.floor(Number(set)) : Math.max(10, Math.ceil(lp * 1.1));
    return { cur, goal, people: rows.length, t: 'Bersama-sama bantu kedai & rider tempatan: pendaftaran + pesanan melalui perkongsian minggu ini' };
  }

  /** 💌 Terima kasih daripada kedai. op 'senarai': pesanan kedai ini yang datang melalui perkongsian Duta (tanpa identiti Duta).
      op 'hantar' {id}: sekali bagi setiap pesanan → notifikasi kepada Duta + kiraan "dihargai". Tiada wang terlibat. */
  async function terimaKasih(req) {
    const uid = requireAuth(req), d0 = (req && req.data) || {};
    if (d0.op === 'hantar') {
      const id = String(d0.id || '').replace(/[.#$/[\]]/g, '_').slice(0, 120); if (!id) throw new HttpsError('invalid-argument', 'Pesanan tidak sah.');
      const x = await val('duta/vi/' + uid + '/' + id); if (!x || !x.u) throw new HttpsError('not-found', 'Pesanan ini bukan daripada perkongsian.');
      const r = await tx(db.ref('duta/vi/' + uid + '/' + id + '/ty'), (v) => (v ? undefined : now())); if (!r.committed) return { ok: true, already: true };
      await tx(db.ref('duta/u/' + x.u + '/ty'), (n) => (Number(n) || 0) + 1);
      const v = (await val('vendors/' + uid)) || {}, shop = String(v.shop || v.name || 'Sebuah kedai tempatan').slice(0, 30);
      if (push && push.toUser) await push.toUser(x.u, null, { title: '💌 ' + shop + ' berterima kasih kepada anda!', body: 'Pesanan melalui perkongsian anda telah diterima. Terima kasih kerana menyokong kedai tempatan!', url: 'pembimbing.html#liga', tag: 'duta-ty' }).catch(() => {});
      return { ok: true };
    }
    const all = (await val('duta/vi/' + uid)) || {};
    const rows = Object.entries(all).map(([id, x]) => ({ id, at: Number(x && x.at) || 0, ty: !!(x && x.ty) })).sort((a, b) => b.at - a.at).slice(0, 30);
    return { ok: true, rows };
  }

  /** JURULATIH DUTA (tanpa AI, kos sifar): analisis jurang, kelebihan/kelemahan berbanding purata liga (agregat sahaja),
      pelan harian/mingguan/bulanan dan misi pintar. Tiada janji kemenangan; tiada data peribadi pesaing. */
  function coach(rows, idx, mw, me, total, t) {
    const n = rows.length, sum = (k) => rows.reduce((a, [, x]) => a + (Number(x[k]) || 0), 0);
    const avg = n ? { p: Math.round(sum('p') / n), c: +(sum('c') / n).toFixed(1), s: +(sum('s') / n).toFixed(1), o: +(sum('o') / n).toFixed(1) } : { p: 0, c: 0, s: 0, o: 0 };
    const c = mw.c || 0, s = mw.s || 0, o = mw.o || 0, p = Number(mw.p) || 0;
    const conv = c ? s / c : 0, strengths = [], weak = [];
    if (c > avg.c && c >= 3) strengths.push('Pautan anda banyak diklik (lebih daripada purata liga).'); else weak.push({ k: 'klik', t: 'Klik pautan masih rendah', why: 'Lebih ramai yang melihat pautan anda = lebih banyak peluang pendaftaran.', how: 'Kongsi di WhatsApp Status, kumpulan komuniti dan Reels/TikTok dengan video dari Studio Promosi.' });
    if (s > avg.s && s >= 1) strengths.push('Rakan anda mendaftar melebihi purata liga.'); else if (c >= 5 && conv < 0.1) weak.push({ k: 'daftar', t: 'Ramai klik tetapi kurang mendaftar', why: 'Orang berminat, tetapi belum nampak sebab untuk mendaftar.', how: 'Terangkan manfaat dengan jelas (kedai tempatan, rider kawasan sendiri) dan bantu rakan mendaftar secara bersemuka.' });
    else weak.push({ k: 'daftar', t: 'Belum ada pendaftaran minggu ini', why: 'Pendaftaran memberi 10 mata — sama dengan 10 klik.', how: 'Jemput 3 orang terdekat secara peribadi; mesej peribadi lebih berkesan daripada siaran umum.' });
    if (o > avg.o && o >= 1) strengths.push('Jemputan anda aktif membuat pesanan — mata paling tinggi datang dari sini.'); else weak.push({ k: 'pesanan', t: 'Jemputan belum membuat pesanan', why: 'Pesanan pertama memberi 30 mata, nilai paling tinggi.', how: 'Kongsi kedai kegemaran (butang Promosi Kedai) kepada rakan yang sudah mendaftar supaya mereka mula memesan.' });
    const streak = me && me.last && (me.last === day(t) || me.last === day(t - 86400000)) ? Number(me.streak) || 0 : 0;
    if (streak >= 3) strengths.push('Konsisten ' + streak + ' hari berturut-turut.');
    const gap = idx > 0 ? rows[idx - 1][1].p - p + 1 : null;
    // cara paling cekap menutup jurang (tanpa janji)
    const route = gap == null ? null : gap <= 10 ? 'Satu pendaftaran rakan (10 mata) sudah cukup untuk berpeluang memintas.' : gap <= 30 ? 'Satu pesanan pertama daripada jemputan (30 mata) boleh menutup jurang ini.' : 'Gabungkan 1–2 pendaftaran dan 1 pesanan pertama; klik sahaja tidak mencukupi (maks 30 mata sehari).';
    const focus = (weak[0] || {}).k || 'pesanan';
    const daily = [
      { t: 'Kongsi 1 kandungan baharu', why: 'Kandungan segar menarik klik unik baharu.', how: 'Studio Promosi → 🎬 Video baharu atau 🖼️ Poster QR, kemudian kongsi.' },
      focus === 'klik' ? { t: 'Sertai 1 kumpulan komuniti tempatan & kongsi secara sopan', why: 'Audiens tempatan paling relevan untuk kedai & rider kawasan anda.', how: 'Ikut peraturan kumpulan; jangan spam.' }
        : focus === 'daftar' ? { t: 'Mesej peribadi 3 orang', why: 'Jemputan peribadi lebih dipercayai.', how: 'Butang Kongsi pautan saya → WhatsApp → pilih kenalan.' }
        : { t: 'Cadangkan 1 kedai kepada rakan yang sudah mendaftar', why: 'Pesanan pertama memberi mata tertinggi.', how: 'Tab Promosi Kedai → pilih kedai → Kongsi.' },
      { t: 'Semak keputusan petang ini', why: 'Ketahui kandungan mana yang berkesan.', how: 'Lihat klik/daftar/pesanan di atas; ulang gaya yang berjaya.' }];
    const weekly = [{ t: 'Klik unik', goal: Math.max(5, Math.ceil(c * 1.3)) }, { t: 'Pendaftaran', goal: Math.max(1, s + 1) }, { t: 'Pesanan daripada jemputan', goal: Math.max(1, o + 1) }];
    const monthly = total < 50 ? 'Bulan ini: capai peringkat Perak (50 mata) dengan membina rutin kongsi harian.' : total < 200 ? 'Bulan ini: sasarkan Emas (200 mata) — fokus pada pesanan daripada jemputan.' : 'Bulan ini: kekalkan dalam 10 teratas dan bina rangkaian rakan yang aktif memesan.';
    return { avg, strengths, weak: weak.slice(0, 2), gap, route, daily, weekly, monthly, note: 'Cadangan berdasarkan data anda & purata liga. Keputusan tidak dijamin.' };
  }

  /** Tutup minggu lepas: Juara (3 teratas) + lencana, lencana misi lengkap, notifikasi kepada 10 teratas. Idempoten. */
  async function weekly() {
    const wk = week(now() - 7 * 86400000);
    if (await val('duta/hof/' + wk)) return { ok: true, already: true };
    const all = (await val('duta/w/' + wk)) || {};
    const rows = Object.entries(all).filter(([, x]) => x && Number(x.p) > 0).sort((a, b) => (b[1].p - a[1].p) || ((a[1].at || 0) - (b[1].at || 0)));
    const hof = [];
    for (let i = 0; i < Math.min(3, rows.length); i++) { const [u, x] = rows[i]; const n = (await val('duta/u/' + u)) || {}; const sm = opts.samaran && n.r !== 'vendor' ? await opts.samaran.nama(u) : null; hof.push({ rank: i + 1, name: sm || n.n || 'Duta', p: x.p }); await db.ref('duta/u/' + u + '/b/juara' + (i + 1) + '_' + wk).set(now()); }
    await db.ref('duta/hof/' + wk).set(hof.length ? hof : [{ rank: 0, name: '-', p: 0 }]);
    const up = {}; rows.forEach(([u, x]) => { if ((x.c || 0) >= 5 && (x.s || 0) >= 1 && (x.o || 0) >= 1) up['duta/u/' + u + '/b/misi_' + wk] = now(); });
    if (Object.keys(up).length) await db.ref().update(up);
    await Promise.all(rows.slice(0, 10).map(([u], i) => notify(u, 'weekly', { title: i < 3 ? '🏆 Tahniah! Anda Juara #' + (i + 1) + ' Liga Duta' : '🔥 Anda #' + (i + 1) + ' dalam Liga Duta minggu lalu', body: 'Liga baharu sudah bermula. Pertahankan kedudukan anda!' })));
    return { ok: true, week: wk, champions: hof.length, missions: Object.keys(up).length };
  }

  /** "Kandungan Hari Ini": peringatan harian (percuma) kepada Duta aktif 14 hari lepas, dengan idea berbeza setiap hari. */
  const IDEAS = ['🎬 Buat video 15 saat hari ini — Studio Promosi tulis skrip untuk anda.', '🏪 Pilih satu kedai kegemaran & kongsi poster QR-nya di WhatsApp Status.', '📸 Kongsi menu yang paling anda suka — pautan anda dah siap dalam Studio.',
    '⚡ Pesaing anda dalam Liga sedang aktif. Satu kongsian boleh ubah kedudukan!', '🛵 Kenal sesiapa yang cari kerja sambilan? Kongsi pautan Rider anda.', '🎯 Semak misi minggu ini — lengkapkan untuk lencana Misi.', '🌧️ Hari hujan = ramai pesan dari rumah. Masa terbaik untuk berkongsi!'];
  async function daily() {
    const t = now(), all = (await val('duta/u')) || {}, cut = day(t - 14 * 86400000), idea = IDEAS[Math.floor(t / 86400000) % IDEAS.length];
    const L = Object.keys(all).filter((u) => UID.test(u) && all[u] && all[u].last && all[u].last >= cut).slice(0, 500);
    for (const u of L) await notify(u, 'daily', { title: '✨ Kandungan Hari Ini', body: idea });
    return { ok: true, sent: L.length };
  }

  return { award, revoke, dutaBoard, terimaKasih, weekly, daily, week, day, tier };
};
