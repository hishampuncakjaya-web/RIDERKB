/* NOTIFIKASI PUSH MYRIDERKU (Firebase Cloud Messaging) — sampai ke telefon walaupun app ditutup.
   - Token peranti didaftarkan MELALUI BACKEND (pushRegister) selepas pengguna membenarkan notifikasi.
     Peranan disahkan pelayan (rekod rider/vendor/customer, Admin melalui e-mel). Klien tiada akses terus ke push/*.
       push/u/{role}/{uid}/{hash} = { t, at }      (akaun)
       push/o/{orderId}/{hash}    = { t, at }      (pelanggan tanpa log masuk yang menjejak pesanan; dibuang bila pesanan tamat)
   - Penghantaran: FCM HTTP v1 melalui firebase-admin (kelayakan akaun perkhidmatan Cloud Functions; tiada kunci rahsia tambahan).
     Mesej "data sahaja" — sw.js memaparkan notifikasi (tajuk, teks, pautan).
   - FAIL-CLOSED: suis Kunci Ciri `pushTelefon` (lalai MATI) dan kunci awam Web Push (VAPID) mesti ditetapkan oleh Pasukan MYRIDERKU.
   - Kawalan: had 80 push / pengguna / hari; token tidak sah dibuang automatik; ralat push TIDAK menjejaskan operasi asal.
   - Pencetus pesanan dipanggil oleh fungsi pencetus RTDB berasingan (index.js) — kod tempahan/pembayaran tidak diubah.
     Di backend Vercel (tiada pencetus RTDB), lib/inline-triggers.js memanggil pengendali yang sama selepas setiap fungsi.
   - Admin: pesanan baharu, pesanan kedai baharu, mesej Chat Sokongan, resit bayaran, permohonan pengeluaran (toAdmins). */
'use strict';
const crypto = require('crypto');
const { HttpsError } = require('firebase-functions/v2/https');
const { tx } = require('./lib/tx');
const { lengkap } = require('./notis');   // 🔔 Hook → Problem → Agitate → Relatable → Solution → CTA

const ROLES = ['customer', 'rider', 'vendor', 'admin'];
const TOKEN = /^[A-Za-z0-9:_\-.]{20,4096}$/;
const OID = /^[A-Za-z0-9_-]{6,100}$/;
const VAPID = /^[A-Za-z0-9_-]{80,100}$/;
const DAILY = 80;
const MYT = 8 * 3600 * 1000;
const ymd = (t) => new Date(t + MYT).toISOString().slice(0, 10).replace(/-/g, '');
const hash = (t) => crypto.createHash('sha256').update(t).digest('hex').slice(0, 32);
const BAD_TOKEN = /registration-token-not-registered|invalid-registration-token|invalid-argument|mismatched-credential|unregistered/i;
let sender = null;   // diganti hanya dalam ujian emulator (FCM tiada emulator)

module.exports = (db, isAdmin, feat, opts = {}) => {
  const base = () => opts.base || process.env.APP_LANDING_URL || 'https://riderkb-fe7e1.web.app/';
  const val = async (p) => (await db.ref(p).once('value')).val();
  async function send(msg) {
    if (sender) return sender(msg);
    const { getMessaging } = require('firebase-admin/messaging');
    return getMessaging().sendEachForMulticast(msg);
  }
  async function active() { return (await feat.isOn('pushTelefon')) && VAPID.test(String((await val('settings/push/vapidKey')) || '')); }
  async function capOk(key) {
    let ok = false;
    await tx(db.ref('push/rl/' + ymd(Date.now()) + '/' + key), (c) => { ok = false; if ((Number(c) || 0) >= DAILY) return; ok = true; return (Number(c) || 0) + 1; });
    return ok;
  }
  /** Hantar kepada set token di laluan tertentu. msg = { title, body, url, tag }. Tidak pernah membaling ralat. */
  async function toPaths(paths, msg, capKey) {
    try {
      if (!(await active())) return { sent: 0, skipped: 'inactive' };
      const recs = [];
      for (const p of paths) for (const [h, x] of Object.entries((await val(p)) || {})) if (x && x.t) recs.push({ path: p + '/' + h, t: x.t });
      const uniq = [...new Map(recs.map((r) => [r.t, r])).values()];
      if (!uniq.length) return { sent: 0, skipped: 'no-token' };
      if (capKey && !(await capOk(capKey))) return { sent: 0, skipped: 'cap' };
      const url = /^https?:\/\//.test(msg.url || '') ? msg.url : base() + String(msg.url || '').replace(/^\//, '');
      const data = { title: String(msg.title || 'MYRIDERKU').slice(0, 80), body: String(msg.body || '').slice(0, 500), url, tag: String(msg.tag || 'rkb').slice(0, 60), icon: 'icon-192.png' };
      // 🖼️ Notis kaya (pilihan): gambar pengirim/kedai di kiri, gambar besar, hingga 2 butang. Hanya URL https (gambar) & laluan app sendiri (butang).
      const https = (u) => (typeof u === 'string' && /^https:\/\/[^\s"'<>]{4,400}$/.test(u)) ? u : null;
      if (https(msg.who)) data.who = msg.who;
      if (https(msg.img)) data.img = msg.img;
      const acts = (Array.isArray(msg.acts) ? msg.acts : []).slice(0, 2).map((x, i) => ({ a: 'a' + i, t: String(x && x.t || '').slice(0, 24), u: /^https?:\/\//.test(String(x && x.u || '')) ? '' : base() + String(x && x.u || '').replace(/^\//, '') })).filter((x) => x.t && x.u);
      if (acts.length) data.acts = JSON.stringify(acts);
      let sent = 0, removed = 0;
      for (let i = 0; i < uniq.length; i += 500) {
        const chunk = uniq.slice(i, i + 500);
        const r = await send({ tokens: chunk.map((x) => x.t), data, webpush: { headers: { Urgency: 'high', TTL: '86400' }, fcmOptions: { link: url } } });
        (r.responses || []).forEach((x, j) => {
          if (x.success) sent++;
          else if (BAD_TOKEN.test(String((x.error && (x.error.code || x.error.message)) || ''))) { removed++; db.ref(chunk[j].path).remove().catch(() => {}); }
        });
      }
      await tx(db.ref('push/stats/' + ymd(Date.now())), (s) => { s = s || {}; s.sent = (s.sent || 0) + sent; s.removed = (s.removed || 0) + removed; s.calls = (s.calls || 0) + 1; return s; });
      return { sent, removed };
    } catch (e) {
      console.warn('push gagal (operasi asal tidak terjejas):', e && e.message);
      return { sent: 0, error: String(e && e.message || e) };
    }
  }
  const toUser = (uid, roles, msg) => (uid && /^[A-Za-z0-9_-]{1,128}$/.test(uid)) ? toPaths((roles || ROLES).filter((r) => ROLES.includes(r)).map((r) => 'push/u/' + r + '/' + uid), lengkap(msg), uid) : Promise.resolve({ sent: 0 });
  /** Semua Admin yang telah membenarkan notifikasi (push/u/admin/*). capKey berasingan setiap jenis supaya satu jenis tidak menghabiskan had jenis lain. */
  let waAdmin = null;   // 💬 salinan ke WhatsApp pemilik (wabot.amaran); msg.wa === false = sudah dihantar oleh modul lain
  const setWa = (f) => { waAdmin = f; };
  async function toAdmins(msg, kind) {
    const wa = waAdmin && msg.wa !== false ? Promise.race([Promise.resolve().then(() => waAdmin(msg)), new Promise((r) => { const j = setTimeout(() => r(null), 6000); if (j.unref) j.unref(); })]).catch((e) => { console.warn('wa admin', e && e.message); return null; }) : null;
    const r = await telefonAdmin(msg, kind);
    return wa ? Object.assign({}, r, { wa: await wa }) : r;
  }
  async function telefonAdmin(msg, kind) {
    try { const ids = Object.keys((await db.ref('push/u/admin').once('value')).val() || {}).filter((u) => /^[A-Za-z0-9_-]{1,128}$/.test(u)).slice(0, 20);
      return ids.length ? toPaths(ids.map((u) => 'push/u/admin/' + u), msg, 'adm_' + String(kind || 'x').replace(/[^a-z0-9_]/gi, '').slice(0, 20)) : { sent: 0, skipped: 'no-token' };
    } catch (e) { return { sent: 0, error: String(e && e.message || e) }; }
  }
  const toOrder = (orderId, customerUid, msg) => toPaths(['push/o/' + orderId].concat(customerUid ? ['push/u/customer/' + customerUid] : []), lengkap(msg), customerUid || ('o_' + orderId));

  /* ---------- Pencetus (dipanggil oleh fungsi RTDB; fungsi tulen + hantar) ---------- */
  const FINAL = ['selesai', 'batal', 'ditolak'];
  async function onOrder(id, b, a) {
    if (!a) return null;
    const isNew = !b || !b.status;
    b = b || {};
    const url = 'customer-track.html?id=' + encodeURIComponent(id), tag = 'ord-' + id;
    const out = [];
    if (isNew && a.status && !a.marketplace) out.push(toAdmins({ title: '🆕 Pesanan baharu', body: 'Pesanan ' + String(a.ref || id).slice(0, 30) + (a.price ? ' · RM' + (Number(a.price) || 0).toFixed(2) : '') + '. Pantau di Admin.', url: 'admin.html', tag: 'adm-ord-' + id, wa: false }, 'order'));
    if (a.status !== b.status) {
      const LB = require('./lembut'), M = { diterima: LB.m('r_diterima'), diambil: LB.m('r_diambil'), selesai: LB.m('r_selesai'), batal: LB.m('r_batal') };   // 🤍 nada kasih sayang, berubah setiap kali
      if (a.status === 'jadual') M.jadual = ['📅 Tempahan dijadualkan', 'Untuk ' + require('./tempahjadual').label(a.jadualAt) + '. Kami mula carikan Rider 30 minit sebelum masa itu.'];
      if (a.status === 'baru' && b.status === 'jadual') M.baru = ['⏰ Tempahan berjadual kini aktif', 'Kami sedang carikan Rider untuk anda.' + (a.jadualHujan ? ' Hujan dikesan: caj hujan RM2 ditambah (jumlah RM' + (Number(a.price) || 0).toFixed(2) + ').' : '')];
      if (a.status === 'batal' && (a.cancelledBy === 'sistem_tiada_rider' || a.cancelledBy === 'admin')) M.batal = ['🙏 Mohon maaf BOSS', a.batalSebab === 'luar_waktu' ? 'Tempahan dibuat di luar waktu Rider bertugas, jadi kami batalkan dahulu — tiada sebarang bayaran dikenakan. MYRIDERKU beroperasi ' + (a.batalJam || '7 pagi – 7 malam') + ' setiap hari 🧡' : a.cancelledBy === 'admin' ? 'Kami mohon maaf sangat-sangat, tempahan kali ini terpaksa kami batalkan — tiada sebarang bayaran dikenakan. Terima kasih atas kepercayaan BOSS, kami sentiasa sedia membantu 🧡' : 'Rider kami sedang sibuk, jadi tempahan dibatalkan dahulu — tiada sebarang bayaran dikenakan. Boleh tempah semula sebentar lagi 🧡'];
      if (M[a.status]) out.push(toOrder(id, a.customerUid, { title: M[a.status][0], body: M[a.status][1], url, tag, k: { diterima: 'o_diterima', diambil: 'o_diambil', selesai: 'o_selesai', jadual: 'o_jadual', baru: 'o_jadual', batal: 'batal' }[a.status] || null, acts: a.status === 'selesai' ? [{ t: '⭐ Nilai Rider', u: url }] : [{ t: '📍 Jejak pesanan', u: url }] }));
      if (a.status === 'batal' && a.riderUid && b.status && b.status !== 'baru') out.push(toUser(a.riderUid, ['rider'], { title: '🚫 Pesanan dibatalkan', body: 'Pesanan yang anda terima telah dibatalkan.', url: 'rider.html', tag, k: 'r_batal' }));
      if (FINAL.includes(a.status)) out.push(db.ref('push/o/' + id).remove());
    }
    if (a.arrivedAt && !b.arrivedAt) out.push(toOrder(id, a.customerUid, { title: '📍 Rider telah tiba', body: 'Rider telah tiba di lokasi ambil.', url, tag, k: 'tiba' }));
    return Promise.all(out);
  }
  async function onDispatch(id, b, a) {
    const before = (b && b.candidates) || {}, after = (a && a.candidates) || {};
    const fresh = Object.keys(after).filter((u) => !before[u]).slice(0, 50);
    return Promise.all(fresh.map((u) => toUser(u, ['rider'], { title: require('./lembut').m('rider_tawaran'), body: 'Ada pesanan berhampiran anda (' + (Number(after[u]) ? Number(after[u]).toFixed(1) + ' km' : 'dekat') + '). Buka app untuk terima.', url: 'rider.html', tag: 'offer-' + id, acts: [{ t: '👀 Lihat tawaran', u: 'rider.html' }] })));
  }
  async function onVorder(vendorUid, id, b, a) {
    if (!a) return null;
    b = b || {};
    const out = [], tag = 'vord-' + id;
    if (!b.status && a.status === 'baru') {
      out.push(toUser(vendorUid, ['vendor'], a.sched && +a.sched.at > 0
        ? { title: '🗓️ Pra-pesanan baharu', body: 'Untuk ' + require('./jadual').label(+a.sched.at) + '. Sahkan pra-pesanan; butang Terima dibuka 60 minit sebelum slot.', url: 'vendor.html', tag, k: 'v_jadual' }
        : { title: require('./lembut').m('vendor_baru'), body: 'Kedai anda menerima pesanan baharu' + (a.total ? ' · RM' + (Number(a.total) || 0).toFixed(2) : '') + '. Sila sahkan segera.', url: 'vendor.html', tag, k: 'v_baru', acts: [{ t: '🧾 Lihat pesanan', u: 'vendor.html' }] }));
      out.push(toAdmins({ title: '🛍️ Pesanan kedai baharu', body: 'Satu pesanan kedai baharu diterima. Pantau di Admin.', url: 'admin.html', tag: 'adm-' + tag }, 'vorder'));
    }
    if (a.status !== b.status && b.status) {
      const LB = require('./lembut'), M = { diterima: LB.m('k_diterima'), siap: LB.m('k_siap'), ditolak: LB.m('k_ditolak'), selesai: LB.m('k_selesai'), batal: LB.m('k_batal') };   // 🤍 nada kasih sayang, berubah setiap kali
      if (M[a.status] && a.customerUid) {
        let sh = null; try { sh = (await db.ref('vshops/' + vendorUid).once('value')).val(); } catch (_) {}
        const u2 = 'customer-shop.html?v=' + encodeURIComponent(vendorUid) + '&o=' + encodeURIComponent(id);
        out.push(toUser(a.customerUid, ['customer'], { title: (sh && sh.name ? String(sh.name).slice(0, 30) + ' · ' : '') + M[a.status][0], body: M[a.status][1], url: u2, tag, k: a.status === 'batal' ? 'batal' : 'k_' + a.status, who: sh && sh.img, acts: [{ t: '📍 Lihat pesanan', u: u2 }] }));
      }
      if (a.status === 'batal' && b.status !== 'baru') out.push(toUser(vendorUid, ['vendor'], { title: '🚫 Pesanan dibatalkan', body: 'Satu pesanan kedai telah dibatalkan.', url: 'vendor.html', tag, k: 'v_batal' }));
    }
    return Promise.all(out);
  }

  /* ---------- Callable ---------- */
  async function roleOk(req, role) {
    const uid = req.auth && req.auth.uid; if (!uid) return false;
    if (role === 'admin') return isAdmin(req);
    if (role === 'rider') return !!(await val('riders/' + uid));
    if (role === 'vendor') return !!(await val('vendors/' + uid));
    return true;   // customer: mana-mana akaun log masuk
  }
  const api = {};
  api.pushConfig = async () => ({ ok: true, active: await active(), vapidKey: (await active()) ? String(await val('settings/push/vapidKey')) : null });
  api.pushRegister = async (req) => {
    const d = req.data || {}, t = String(d.token || '');
    if (!TOKEN.test(t)) throw new HttpsError('invalid-argument', 'Token peranti tidak sah.');
    if (!(await active())) throw new HttpsError('failed-precondition', 'Notifikasi telefon belum diaktifkan oleh Pasukan MYRIDERKU.');
    const h = hash(t), at = Date.now();
    if (d.orderId) {
      const id = String(d.orderId); if (!OID.test(id)) throw new HttpsError('invalid-argument', 'Pesanan tidak sah.');
      const o = await val('orders/' + id); if (!o || FINAL.includes(o.status)) throw new HttpsError('failed-precondition', 'Pesanan tidak aktif.');
      const cur = Object.keys((await val('push/o/' + id)) || {});
      if (cur.length >= 5 && !cur.includes(h)) throw new HttpsError('resource-exhausted', 'Terlalu banyak peranti untuk pesanan ini.');
      await db.ref('push/o/' + id + '/' + h).set({ t, at });
      return { ok: true, scope: 'order' };
    }
    if (!req.auth) throw new HttpsError('unauthenticated', 'Sila log masuk.');
    const role = ROLES.includes(d.role) ? d.role : 'customer';
    if (!(await roleOk(req, role))) throw new HttpsError('permission-denied', 'Peranan tidak sah untuk akaun ini.');
    const p = 'push/u/' + role + '/' + req.auth.uid, cur = (await val(p)) || {};
    const keys = Object.keys(cur).filter((k) => k !== h).sort((x, y) => (cur[x].at || 0) - (cur[y].at || 0));
    const up = { [h]: { t, at } }; while (keys.length >= 10) up[keys.shift()] = null;   // maks 10 peranti setiap akaun
    await db.ref(p).update(up);
    return { ok: true, scope: 'account', role };
  };
  api.pushUnregister = async (req) => {
    const d = req.data || {}, t = String(d.token || ''); if (!TOKEN.test(t)) return { ok: true };
    const h = hash(t);
    if (req.auth) for (const r of ROLES) await db.ref('push/u/' + r + '/' + req.auth.uid + '/' + h).remove();
    return { ok: true };
  };
  /** 🏪 Kedai baharu menunggu semakan → push kepada Admin, SEKALI bagi setiap kedai. Data dibaca di pelayan (bukan daripada telefon);
      tanda hanya kekal jika sekurang-kurangnya satu telefon Admin menerima, jadi kegagalan dicuba semula pada lawatan seterusnya. */
  api.vendorBaharu = async (req) => {
    const uid = req.auth && req.auth.uid; if (!uid) throw new HttpsError('unauthenticated', 'Sila log masuk.');
    if (!(await feat.isOn('notisKedaiBaru')) || !(await active())) return { ok: true, sent: false };
    const v = await val('vendors/' + uid);
    if (!v || v.approved === true || v.approved === false) return { ok: true, sent: false };   // hanya yang masih menunggu
    const ref = db.ref('push/adm/vendor/' + uid), now = Date.now(); let mine = false;
    await tx(ref, (c) => { mine = false; if (c) return; mine = true; return now; });
    if (!mine) return { ok: true, sent: false };
    const shop = String(v.shop || 'Kedai baharu').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
    const r = await toAdmins({ title: '🏪 Kedai baharu menunggu semakan', body: shop + ' baru mendaftar. Jom sambut mereka seperti keluarga 🤍', url: 'admin.html?tab=vendor&f=wait', tag: 'adm-vendor-' + uid.slice(0, 40), acts: [{ t: '✅ Semak kedai', u: 'admin.html?tab=vendor&f=wait' }] }, 'vendor');
    if (!(r.sent > 0)) await ref.remove();
    return { ok: true, sent: r.sent > 0 };
  };
  api.adminPush = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = req.data || {}, op = String(d.op || 'status');
    if (op === 'setKey') {
      const k = String(d.vapidKey || '').trim();
      if (k && !VAPID.test(k)) throw new HttpsError('invalid-argument', 'Kunci Web Push tidak sah. Salin "Key pair" daripada Firebase Console › Project settings › Cloud Messaging › Web Push certificates.');
      await db.ref('settings/push/vapidKey').set(k || null);
      await db.ref('adminLogs').push({ type: 'push_key', set: !!k, by: req.auth.uid, at: Date.now() });
    }
    if (op === 'test') {
      const r = await toPaths(['push/u/admin/' + req.auth.uid], { title: '✅ Ujian notifikasi MYRIDERKU', body: 'Jika anda menerima ini, notifikasi telefon berfungsi.', url: 'admin.html', tag: 'test' }, null);
      return Object.assign({ ok: true }, r);
    }
    const [k, st, u] = await Promise.all([val('settings/push/vapidKey'), val('push/stats/' + ymd(Date.now())), val('push/u')]);
    const counts = {}; for (const r of ROLES) counts[r] = Object.keys((u || {})[r] || {}).length;
    return { ok: true, active: await active(), keySet: VAPID.test(String(k || '')), flag: await feat.isOn('pushTelefon'), accounts: counts, today: st || { sent: 0, removed: 0, calls: 0 },
      mine: Object.keys(((u || {}).admin || {})[req.auth.uid] || {}).length };
  };
  return { api, toUser, toOrder, toAdmins, setWa, onOrder, onDispatch, onVorder, active, ready: async () => VAPID.test(String((await val('settings/push/vapidKey')) || '')) };
};
module.exports._setSender = (fn) => { if (process.env.FUNCTIONS_EMULATOR !== 'true') throw new Error('Ujian sahaja'); sender = fn; };
