/* MYRIDERKU — 📈 Laporan Mingguan Vendor. Kos sifar; TIADA wang/wallet/komisen disentuh.
   Setiap Isnin pagi (kerja laporanMingguan): bagi setiap kedai diluluskan yang ada pesanan dalam 14 hari,
   ringkasan minggu lepas (Isnin–Ahad, waktu Malaysia) daripada pesanan SEBENAR kedai itu sendiri:
     pesanan selesai, jualan (harga Vendor sendiri, sama seperti paparan Jualan), banding minggu sebelumnya,
     3 menu terlaris, waktu tersibuk, pesanan batal, dan SATU cadangan tindakan berdasarkan data.
   Laporan penuh (waktu puncak lengkap, menu tak laku, banding kawasan) kekal ciri berbayar Vendor Pro.
   Nod: laporan/v/{uid}/{wk} (pelayan sahaja), laporan/sent/{wk}/{uid}. Suis: laporanMingguan (lalai MATI). */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');

const DAY = 864e5, MY = 8 * 3600e3, UID = /^[A-Za-z0-9_-]{6,128}$/;
const r2 = (n) => Math.round((+n || 0) * 100) / 100;
const clean = (s, n) => String(s == null ? '' : s).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const BAD = ['batal', 'tolak', 'ditolak'];
/** Mula minggu (Isnin 00:00 MYT) yang mengandungi masa t. */
const weekStart = (t) => { const d = new Date(t + MY); const dow = (d.getUTCDay() + 6) % 7; return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - dow * DAY - MY; };
const wkId = (t) => new Date(t + MY).toISOString().slice(0, 10).replace(/-/g, '');
const hasImg = (m) => { const u = Array.isArray(m.img) ? m.img[0] : (m.img && typeof m.img === 'object' ? Object.values(m.img)[0] : m.img); return /^https:\/\//.test(String(u || '')); };

module.exports = (db, requireAuth, isAdmin, deps) => {
  const { feat, push } = deps || {};
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = async () => !!(feat && await feat.isOn('laporanMingguan'));

  function sum(list, a, b) {
    let n = 0, sen = 0, bad = 0; const items = {}, hours = new Array(24).fill(0), cust = new Set();
    for (const o of list) {
      const t = +o.createdAt || 0; if (t < a || t >= b || o.payHold) continue;
      if (BAD.includes(o.status)) { bad++; continue; }
      if (o.status !== 'selesai') continue;
      n++; sen += Math.round((+o.sub || 0) * 100); hours[new Date(t + MY).getUTCHours()]++;
      if (o.customerUid) cust.add(String(o.customerUid));
      for (const it of Object.values(o.items || {})) { if (!it || !it.n) continue; const k = clean(it.id || it.n, 64); const e = items[k] || (items[k] = { n: clean(it.n, 50), q: 0 }); e.q += Math.max(0, Math.min(500, +it.q || 0)); }
    }
    const peak = hours.reduce((bi, c, h) => (c > hours[bi] ? h : bi), 0);
    return { n, jualan: r2(sen / 100), batal: bad, top: Object.values(items).sort((x, y) => y.q - x.q).slice(0, 3), peak: n ? peak : null, pelanggan: cust.size };
  }

  /** Bina laporan minggu [a, a+7h) untuk satu kedai. */
  async function build(uid, a) {
    const [list, menu] = await Promise.all([db.ref('vorders/' + uid).orderByChild('createdAt').startAt(a - 7 * DAY).endAt(a + 7 * DAY).once('value').then((x) => Object.values(x.val() || {}).filter((o) => o && typeof o === 'object')), val('vmenu/' + uid)]);
    const cur = sum(list, a, a + 7 * DAY), prev = sum(list, a - 7 * DAY, a);
    const live = Object.values(menu || {}).filter((m) => m && m.on !== false && m.n);
    const noImg = live.filter((m) => !hasImg(m)).length, flashOn = live.some((m) => m.fs && +m.fs.end > Date.now());
    const trend = prev.jualan > 0 ? Math.round((cur.jualan - prev.jualan) / prev.jualan * 100) : null;
    let tip;
    if (!cur.n && prev.n) tip = 'Minggu lepas tiada pesanan selesai. Cuba Flash Sale pada menu terlaris anda atau hantar siaran kepada pengikut kedai.';
    else if (noImg > 0) tip = noImg + ' menu anda belum ada gambar. Menu bergambar lebih mudah menarik pelanggan — tambah gambar di tab Menu.';
    else if (cur.batal >= 2) tip = cur.batal + ' pesanan dibatalkan minggu lepas. Kemas kini stok dan tutup menu yang habis supaya pesanan tidak ditolak.';
    else if (cur.peak != null && !flashOn) tip = 'Waktu tersibuk anda sekitar jam ' + cur.peak + ':00. Buat Flash Sale 1–2 jam sebelum itu untuk menarik lebih ramai pelanggan.';
    else if (trend != null && trend > 0) tip = 'Jualan naik ' + trend + '% — teruskan! Kongsi pautan kedai anda di WhatsApp untuk kekalkan momentum.';
    else tip = 'Kongsi pautan kedai anda di WhatsApp dan media sosial — setiap pelanggan baharu datang terus ke kedai anda.';
    return { wk: wkId(a), dari: a, hingga: a + 7 * DAY - 1, n: cur.n, jualan: cur.jualan, batal: cur.batal, pelanggan: cur.pelanggan, top: cur.top, peak: cur.peak, prevN: prev.n, prevJualan: prev.jualan, trend, tip, at: Date.now() };
  }

  /** Kerja mingguan: laporan minggu lepas untuk setiap kedai aktif; sekali seminggu setiap kedai. */
  async function run(now) {
    now = now || Date.now();
    if (!(await on())) return { sent: 0, off: true };
    const a = weekStart(now) - 7 * DAY, wk = wkId(a);
    const [vend, shops] = await Promise.all([val('vendors'), val('vshops')]);
    let sent = 0;
    for (const [uid, vd] of Object.entries(vend || {})) {
      if (!UID.test(uid) || !vd || vd.approved !== true || vd.suspended === true) continue;
      const any = await db.ref('vorders/' + uid).orderByChild('createdAt').startAt(a - 7 * DAY).limitToFirst(1).once('value');
      if (!any.exists()) continue;
      let first = false;
      await db.ref('laporan/sent/' + wk + '/' + uid).transaction((x) => { first = !x; return x || now; });
      if (!first) continue;
      const r = await build(uid, a);
      await db.ref('laporan/v/' + uid + '/' + wk).set(r);
      const nm = clean(((shops || {})[uid] || {}).name || 'Kedai anda', 40);
      const body = r.n + ' pesanan · RM' + r.jualan.toFixed(2) + (r.trend != null ? ' (' + (r.trend >= 0 ? '+' : '') + r.trend + '%)' : '') + '. ' + r.tip;
      await db.ref('social/notif/' + uid).push({ at: now, read: false, t: 'umum', fromN: 'MYRIDERKU', text: '📈 Laporan Mingguan ' + nm + ': ' + body }).catch(() => {});
      if (push && push.toUser) await push.toUser(uid, ['vendor'], { title: '📈 Laporan Mingguan ' + nm, body, url: 'vendor.html#jualan', tag: 'laporan-' + wk }).catch(() => {});
      sent++;
    }
    return { sent, wk };
  }

  const api = {};
  api.laporanVendor = async (req) => {
    const d = req.data || {}, op = String(d.op || 'saya');
    const uid = requireAuth(req);
    if (op === 'saya') {
      if (!(await on())) return { ok: true, enabled: false, list: [] };
      const v = await val('vendors/' + uid); if (!v || v.approved !== true) return { ok: true, enabled: true, list: [] };
      const s = await db.ref('laporan/v/' + uid).orderByKey().limitToLast(4).once('value');
      const list = Object.values(s.val() || {}).sort((x, y) => y.dari - x.dari);
      return { ok: true, enabled: true, list };
    }
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    if (op === 'jana') { const r = await run(Date.now()); return { ok: true, sent: r.sent, off: !!r.off }; }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  return { api, run, build, weekStart };
};
