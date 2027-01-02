/* HEBAHAN ADMIN — Admin menghantar pengumuman kepada Rider, Vendor, Customer atau semua.
   Prinsip:
   - Tiada wang, komisen, wallet atau data pengguna diubah. Hanya hebahan/* ditulis (pelayan sahaja; rules lalai menolak klien).
   - Tiada salinan mesej kepada setiap pengguna (jimat kos): app membaca peti hebahan aktif mengikut peranan.
   - Push (pilihan) menggunakan modul push sedia ada; pengguna tanpa token push tetap nampak banner dalam app.
   - Pautan hanya ke halaman dalaman MYRIDERKU (tiada pautan luar → elak penipuan).
   Data:
     hebahan/msgs/{id}       = { title, body, aud, url, push, at, by, active, target, pushed, viewN, closeN, withdrawnAt? }
     hebahan/view/{id}/{uid} = masa pertama dilihat (kiraan capaian sebenar)
     hebahan/seen/{uid}/{id} = masa ditutup oleh pengguna
     hebahan/day/{ymd}       = bilangan hebahan dihantar hari itu (had harian)
*/
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');

const AUD = { rider: 'Rider', vendor: 'Vendor', customer: 'Customer', semua: 'Semua pengguna' };
const ROLES = ['rider', 'vendor', 'customer'];
const DAY = 864e5, KEEP_DAYS = 14, PER_DAY = 10, PUSH_CAP = 3000;
const ID = /^-?[A-Za-z0-9_-]{6,40}$/;
const URL_OK = /^[a-z0-9-]+\.html(\?[A-Za-z0-9=&_-]{0,60})?$/;
const MYT = 8 * 36e5;
const ymd = (t) => new Date(t + MYT).toISOString().slice(0, 10).replace(/-/g, '');
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').replace(/[ \t]+/g, ' ').trim().slice(0, n);

module.exports = (db, isAdmin, opts = {}) => {
  const push = opts.push || null;
  const val = async (p) => (await db.ref(p).once('value')).val();

  /** Senarai uid sasaran sebenar mengikut peranan (diluluskan / tidak disekat). */
  async function targets(role) {
    if (role === 'rider') { const all = (await val('riders')) || {}; return Object.keys(all).filter((u) => all[u] && all[u].approved === true && all[u].suspended !== true); }
    if (role === 'vendor') { const all = (await val('vendors')) || {}; return Object.keys(all).filter((u) => all[u] && all[u].approved === true && all[u].suspended !== true); }
    if (role === 'customer') { const all = (await val('customers')) || {}; return Object.keys(all).filter((u) => all[u] && all[u].status !== 'blocked'); }
    return [];
  }
  const rolesOf = (aud) => (aud === 'semua' ? ROLES : [aud]);

  async function member(uid, role) {
    if (role === 'rider') { const r = await val('riders/' + uid); return !!(r && r.approved === true && r.suspended !== true); }
    if (role === 'vendor') { const v = await val('vendors/' + uid); return !!(v && v.approved === true && v.suspended !== true); }
    if (role === 'customer') { const c = await val('customers/' + uid); return !!(c && c.status !== 'blocked'); }
    return false;
  }

  const api = {};

  /* ---------- Admin ---------- */
  api.adminHebahan = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = req.data || {}, op = String(d.op || ''), by = req.auth.uid, now = Date.now();
    const alog = (x) => db.ref('adminLogs').push(Object.assign({ type: 'hebahan_' + op, by, at: now }, x));

    if (op === 'count') {
      const out = {};
      for (const r of ROLES) out[r] = (await targets(r)).length;
      out.semua = out.rider + out.vendor + out.customer;
      return { ok: true, counts: out, perDay: PER_DAY, sentToday: Number(await val('hebahan/day/' + ymd(now))) || 0 };
    }

    if (op === 'send') {
      const aud = String(d.aud || '');
      if (!AUD[aud]) throw new HttpsError('invalid-argument', 'Pilih penerima: Rider, Vendor, Customer atau Semua.');
      const title = clean(d.title, 60), body = clean(d.body, 500);
      if (title.length < 3) throw new HttpsError('invalid-argument', 'Tajuk terlalu pendek (sekurang-kurangnya 3 aksara).');
      if (body.length < 5) throw new HttpsError('invalid-argument', 'Mesej terlalu pendek (sekurang-kurangnya 5 aksara).');
      const url = d.url ? String(d.url) : '';
      if (url && !URL_OK.test(url)) throw new HttpsError('invalid-argument', 'Pautan hanya boleh ke halaman dalam app MYRIDERKU.');
      if (d.confirm !== true) throw new HttpsError('failed-precondition', 'Sahkan penghantaran dahulu.');
      let over = false;
      await db.ref('hebahan/day/' + ymd(now)).transaction((n) => { n = Number(n) || 0; if (n >= PER_DAY) { over = true; return; } over = false; return n + 1; });
      if (over) throw new HttpsError('resource-exhausted', 'Had ' + PER_DAY + ' hebahan sehari telah dicapai. Cuba esok.');
      const lists = {}; let target = 0;
      for (const r of rolesOf(aud)) { lists[r] = await targets(r); target += lists[r].length; }
      const ref = db.ref('hebahan/msgs').push();
      const msg = { title, body, aud, url: url || null, push: d.push === true, at: now, by, active: true, target, pushed: 0, viewN: 0, closeN: 0 };
      await ref.set(msg);
      let pushed = 0, tried = 0;
      if (msg.push && push) {
        outer: for (const r of Object.keys(lists)) {
          const ids = lists[r];
          for (let i = 0; i < ids.length; i += 50) {
            const batch = ids.slice(i, i + 50).slice(0, Math.max(0, PUSH_CAP - tried)); if (!batch.length) break outer;
            tried += batch.length;
            const res = await Promise.all(batch.map((u) => push.toUser(u, [r], { title: '📣 ' + title, body, url: url || (r === 'customer' ? 'customer-shop.html' : r + '.html'), tag: 'heb-' + ref.key }).catch(() => ({ sent: 0 }))));
            pushed += res.filter((x) => x && Number(x.sent) > 0).length;
          }
        }
        await ref.child('pushed').set(pushed);
      }
      await alog({ id: ref.key, aud, target, pushed, title });
      return { ok: true, id: ref.key, target, pushed, pushCapped: tried >= PUSH_CAP };
    }

    if (op === 'list') {
      const all = (await db.ref('hebahan/msgs').orderByChild('at').limitToLast(30).once('value')).val() || {};
      const rows = Object.entries(all).map(([id, m]) => Object.assign({ id }, m)).sort((a, b) => b.at - a.at);
      return { ok: true, rows, aud: AUD, keepDays: KEEP_DAYS };
    }

    if (op === 'withdraw') {
      if (!ID.test(String(d.id || ''))) throw new HttpsError('invalid-argument', 'ID tidak sah.');
      const m = await val('hebahan/msgs/' + d.id); if (!m) throw new HttpsError('not-found', 'Hebahan tidak ditemui.');
      await db.ref('hebahan/msgs/' + d.id).update({ active: false, withdrawnAt: now });
      await alog({ id: d.id }); return { ok: true };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak dikenali.');
  };

  /* ---------- Pengguna (Rider / Vendor / Customer) ---------- */
  api.hebahan = async (req) => {
    if (!req.auth || !req.auth.uid) return { ok: true, items: [] };
    const d = req.data || {}, op = String(d.op || ''), uid = req.auth.uid, now = Date.now();
    const as = ROLES.includes(d.as) ? d.as : null;
    if (op === 'inbox') {
      if (!as || !(await member(uid, as))) return { ok: true, items: [] };
      const all = (await db.ref('hebahan/msgs').orderByChild('at').startAt(now - KEEP_DAYS * DAY).once('value')).val() || {};
      const seen = (await val('hebahan/seen/' + uid)) || {};
      const items = Object.entries(all)
        .filter(([id, m]) => m && m.active === true && (m.aud === as || m.aud === 'semua') && !seen[id])
        .sort((a, b) => b[1].at - a[1].at).slice(0, 3)
        .map(([id, m]) => ({ id, title: m.title, body: m.body, url: m.url || null, at: m.at }));
      await Promise.all(items.map(async (it) => {
        const r = await db.ref('hebahan/view/' + it.id + '/' + uid).transaction((x) => (x ? undefined : now));
        if (r.committed) await db.ref('hebahan/msgs/' + it.id + '/viewN').transaction((n) => (Number(n) || 0) + 1);
      }));
      return { ok: true, items };
    }
    if (op === 'dismiss') {
      if (!ID.test(String(d.id || ''))) throw new HttpsError('invalid-argument', 'ID tidak sah.');
      if (!(await val('hebahan/msgs/' + d.id + '/at'))) return { ok: true };
      const r = await db.ref('hebahan/seen/' + uid + '/' + d.id).transaction((x) => (x ? undefined : now));
      if (r.committed) await db.ref('hebahan/msgs/' + d.id + '/closeN').transaction((n) => (Number(n) || 0) + 1);
      return { ok: true };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak dikenali.');
  };

  return { api, AUD };
};
