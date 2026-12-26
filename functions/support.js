/* SOKONGAN — Chat Admin ↔ Rider / Vendor / Customer dalam app.
   Prinsip:
   - Satu bilik sembang bagi setiap akaun + peranan; semua mesej direkod (bukti), nombor peribadi Admin tidak digunakan.
   - Tiada wang, komisen, wallet atau data pesanan diubah. Hanya support/* ditulis (pelayan sahaja; rules lalai menolak klien).
   - Pengguna yang belum diluluskan / digantung TETAP boleh menghubungi Pasukan Sokongan MYRIDERKU (itulah saat mereka paling perlu bantuan),
     tetapi mesti mempunyai rekod akaun bagi peranan itu.
   - Kawalan kos: 500 aksara, 1 mesej / 0.8 s, maksimum 60 mesej sehari bagi setiap pengguna; Admin tanpa had harian.
   - Push (pilihan) melalui modul push sedia ada apabila Admin membalas; jika push tidak aktif, lencana dalam app tetap muncul.
   Data:
     support/t/{key}/meta = { uid, role, name, last, lastFrom, at, unA, unU, st: 'open'|'closed', startedAt }
     support/t/{key}/m/{id} = { from: 'user'|'admin', by, text, at }
     support/rl/{uid}       = masa mesej terakhir (had kadar)
     support/day/{ymd}/{uid} = bilangan mesej pengguna hari itu
   key = {role}_{uid}
*/
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');

const ROLES = ['rider', 'vendor', 'customer'];
const LABEL = { rider: 'Rider', vendor: 'Vendor', customer: 'Customer' };
const UID = /^[A-Za-z0-9_-]{1,128}$/;
const MAX = 500, GAP = 800, PER_DAY = 60;
const MYT = 8 * 36e5;
const ymd = (t) => new Date(t + MYT).toISOString().slice(0, 10).replace(/-/g, '');
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim().slice(0, n);
const keyOf = (role, uid) => role + '_' + uid;

module.exports = (db, isAdmin, opts = {}) => {
  const push = opts.push || null;
  const val = async (p) => (await db.ref(p).once('value')).val();
  const PATH = { rider: 'riders/', vendor: 'vendors/', customer: 'customers/' };

  async function profile(uid, role) {
    if (!ROLES.includes(role) || !UID.test(uid)) return null;
    const p = await val(PATH[role] + uid);
    return p && typeof p === 'object' ? p : null;
  }

  async function messages(key, since) {
    const snap = await db.ref('support/t/' + key + '/m').orderByChild('at').startAt((Number(since) || 0) + 1).limitToLast(100).once('value');
    const out = [];
    snap.forEach((c) => { const m = c.val() || {}; out.push({ id: c.key, from: m.from, text: m.text, at: m.at }); });
    return out;
  }

  async function write(key, meta, msg, bump) {
    const ref = db.ref('support/t/' + key + '/m').push();
    await ref.set(msg);
    await db.ref('support/t/' + key + '/meta').transaction((c) => {
      const x = Object.assign({}, c || {}, meta);
      x.last = msg.text.slice(0, 80); x.lastFrom = msg.from; x.at = msg.at; x.st = 'open';
      if (!x.startedAt) x.startedAt = msg.at;
      x[bump] = (Number((c || {})[bump]) || 0) + 1;
      return x;
    });
    return ref.key;
  }

  const api = {};

  /* ---------- Pengguna ---------- */
  api.support = async (req) => {
    if (!req.auth || !req.auth.uid) throw new HttpsError('unauthenticated', 'Sila log masuk dahulu.');
    const d = req.data || {}, op = String(d.op || ''), uid = req.auth.uid, now = Date.now();
    const role = ROLES.includes(d.as) ? d.as : null;
    if (!role) throw new HttpsError('invalid-argument', 'Peranan tidak sah.');
    const key = keyOf(role, uid);

    if (op === 'peek') {
      const meta = await val('support/t/' + key + '/meta');
      return { ok: true, unread: Number(meta && meta.unU) || 0 };
    }
    const p = await profile(uid, role);
    if (!p) throw new HttpsError('permission-denied', 'Akaun ' + LABEL[role] + ' tidak ditemui.');

    if (op === 'fetch') {
      const msgs = await messages(key, d.since);
      const meta = await val('support/t/' + key + '/meta');
      if (meta && meta.unU) await db.ref('support/t/' + key + '/meta/unU').set(0);
      return { ok: true, messages: msgs, closed: !!(meta && meta.st === 'closed') };
    }

    if (op === 'send') {
      const text = clean(d.text, MAX);
      if (!text) throw new HttpsError('invalid-argument', 'Mesej kosong.');
      let fast = false;
      await db.ref('support/rl/' + uid).transaction((last) => { if (last && now - Number(last) < GAP) { fast = true; return; } fast = false; return now; });
      if (fast) throw new HttpsError('resource-exhausted', 'Terlalu pantas. Cuba sebentar lagi.');
      let over = false;
      await db.ref('support/day/' + ymd(now) + '/' + uid).transaction((n) => { n = Number(n) || 0; if (n >= PER_DAY) { over = true; return; } over = false; return n + 1; });
      if (over) throw new HttpsError('resource-exhausted', 'Had ' + PER_DAY + ' mesej sehari dicapai. Pasukan Sokongan MYRIDERKU akan membalas mesej anda.');
      let vt = null; if (role === 'customer' && opts.vip) { try { vt = await opts.vip.tierOf(uid); } catch (_) {} }
      const prio = vt === 'emas' || vt === 'platinum';   // 🎁 sokongan keutamaan VIP
      const id = await write(key, Object.assign({ uid, role, name: clean(p.name, 60) || LABEL[role] }, prio ? { vip: vt } : {}), { from: 'user', by: uid, text, at: now }, 'unA');
      if (opts.push && opts.push.toAdmins) await opts.push.toAdmins({ title: (prio ? '⭐ VIP ' + (vt === 'platinum' ? 'Platinum' : 'Emas') + ' · ' : '') + '💬 ' + (clean(p.name, 40) || LABEL[role]) + ' (' + LABEL[role] + ')', body: text.slice(0, 140), url: 'admin-sokongan.html?uid=' + encodeURIComponent(uid) + '&role=' + role, tag: 'sup-' + key }, 'support');
      return { ok: true, id, at: now };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak dikenali.');
  };

  /* ---------- Admin ---------- */
  api.adminSupport = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = req.data || {}, op = String(d.op || ''), by = req.auth.uid, now = Date.now();

    if (op === 'list') {
      const all = (await db.ref('support/t').orderByChild('meta/at').limitToLast(80).once('value')).val() || {};
      const rows = Object.entries(all).map(([key, t]) => Object.assign({ key }, (t && t.meta) || {}))
        .filter((r) => r.uid && r.at).sort((a, b) => b.at - a.at)
        .map((r) => ({ key: r.key, uid: r.uid, role: r.role, name: r.name || '', last: r.last || '', lastFrom: r.lastFrom || '', at: r.at, unA: Number(r.unA) || 0, st: r.st || 'open' }));
      return { ok: true, rows, unread: rows.reduce((s, r) => s + (r.unA ? 1 : 0), 0) };
    }

    const role = ROLES.includes(d.role) ? d.role : null, uid = String(d.uid || '');
    if (!role || !UID.test(uid)) throw new HttpsError('invalid-argument', 'Pengguna tidak sah.');
    const key = keyOf(role, uid);

    if (op === 'fetch') {
      const p = await profile(uid, role);
      const msgs = await messages(key, d.since);
      const meta = (await val('support/t/' + key + '/meta')) || null;
      if (meta && meta.unA) await db.ref('support/t/' + key + '/meta/unA').set(0);
      return { ok: true, messages: msgs, who: { uid, role, name: (p && clean(p.name, 60)) || (meta && meta.name) || LABEL[role], phone: (p && p.phone) || '', exists: !!p }, closed: !!(meta && meta.st === 'closed') };
    }

    if (op === 'send') {
      const text = clean(d.text, MAX);
      if (!text) throw new HttpsError('invalid-argument', 'Mesej kosong.');
      const p = await profile(uid, role);
      if (!p) throw new HttpsError('not-found', 'Akaun ' + LABEL[role] + ' tidak ditemui.');
      const id = await write(key, { uid, role, name: clean(p.name, 60) || LABEL[role] }, { from: 'admin', by, text, at: now }, 'unU');
      let pushed = 0;
      if (push) {
        const url = role === 'customer' ? 'customer-shop.html?sokongan=1' : role + '.html?sokongan=1';
        const r = await push.toUser(uid, [role], { title: '💬 Mesej daripada Pasukan Sokongan MYRIDERKU', body: text.slice(0, 120), url, tag: 'sup-' + key }).catch(() => ({ sent: 0 }));
        pushed = Number(r && r.sent) || 0;
      }
      return { ok: true, id, at: now, pushed };
    }

    if (op === 'close') {
      if (!(await val('support/t/' + key + '/meta/at'))) throw new HttpsError('not-found', 'Perbualan tidak ditemui.');
      await db.ref('support/t/' + key + '/meta').update({ st: 'closed', unA: 0, closedAt: now, closedBy: by });
      await db.ref('adminLogs').push({ type: 'support_close', by, at: now, key });
      return { ok: true };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak dikenali.');
  };

  return { api };
};
