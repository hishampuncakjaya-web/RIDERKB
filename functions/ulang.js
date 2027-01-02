/* MYRIDERKU — 🔁 Pesanan Berulang (peringatan, BUKAN caj automatik).
   Pelanggan (akaun sebenar) simpan "ingatkan saya" untuk satu troli kedai: hari dalam minggu + slot masa.
   Pada slot itu sistem hantar SATU push "Masa pesan …"; pelanggan buka → troli diisi harga SEMASA → checkout biasa.
   Tiada pesanan dibuat, tiada bayaran ditolak secara automatik; aliran pembayaran & formula tidak berubah.
   Data: repeat/{uid}/{rid} = {v, n, items:{id:q}, days:[0..6], slot, on, at, last}. Maks 5 seorang.
   Slot (MYT): pagi 07:41 · tengahari 10:41 · petang 16:41. Suis Admin: pesananBerulang (lalai MATI). */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const MYT = 8 * 3600e3, UID = /^[A-Za-z0-9_-]{6,128}$/, IID = /^[A-Za-z0-9_-]{1,64}$/, RID = /^r[a-z0-9]{6,20}$/;
const SLOTS = { pagi: { h: 7, n: 'Pagi (7:40)' }, tengahari: { h: 10, n: 'Tengah hari (10:40)' }, petang: { h: 16, n: 'Petang (4:40)' } };
const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
const MAX = 5;

module.exports = (db, requireAuth, isAdmin, deps) => {
  deps = deps || {};
  const feat = deps.feat, push = deps.push;
  const nowFn = deps.now || (() => Date.now());
  const api = {};
  const real = (req) => { const p = req.auth && req.auth.token && req.auth.token.firebase && req.auth.token.firebase.sign_in_provider; return p && p !== 'anonymous'; };
  const cleanItems = (o) => { const out = {}; let n = 0; for (const [k, q] of Object.entries(o || {})) { const v = Math.floor(+q); if (IID.test(k) && v >= 1 && v <= 50 && n < 30) { out[k] = v; n++; } } return out; };
  const view = (rid, r) => ({ id: rid, v: r.v, n: r.n, items: r.items || {}, days: r.days || [], slot: r.slot, slotN: (SLOTS[r.slot] || {}).n || '', on: r.on !== false, last: r.last || null,
    label: (r.days || []).length === 7 ? 'Setiap hari' : (r.days || []).map((d) => HARI[d]).join(', ') });

  const ops = {
    async status() { return { enabled: await feat.isOn('pesananBerulang'), slots: Object.entries(SLOTS).map(([k, s]) => ({ k, n: s.n })), max: MAX }; },
    async list(uid) {
      const all = (await db.ref('repeat/' + uid).once('value')).val() || {};
      return { enabled: await feat.isOn('pesananBerulang'), items: Object.entries(all).map(([k, r]) => view(k, r)).sort((a, b) => String(a.n).localeCompare(String(b.n))) };
    },
    async set(uid, d, req) {
      if (!(await feat.isOn('pesananBerulang'))) throw new HttpsError('failed-precondition', 'Pesanan Berulang belum diaktifkan.');
      if (!real(req)) throw new HttpsError('permission-denied', 'Log masuk dengan akaun untuk menyimpan peringatan.');
      const v = String(d.v || ''); if (!UID.test(v) || v === uid) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
      const shop = (await db.ref('vshops/' + v).once('value')).val();
      if (!shop || !shop.name || shop.suspended === true) throw new HttpsError('failed-precondition', 'Kedai tidak tersedia.');
      const menu = (await db.ref('vmenu/' + v).once('value')).val() || {};
      const items = {}; for (const [k, q] of Object.entries(cleanItems(d.items))) if (menu[k] && menu[k].on !== false) items[k] = q;
      if (!Object.keys(items).length) throw new HttpsError('invalid-argument', 'Pilih sekurang-kurangnya satu item.');
      const days = [...new Set((Array.isArray(d.days) ? d.days : []).map((x) => Math.floor(+x)).filter((x) => x >= 0 && x <= 6))].sort();
      if (!days.length) throw new HttpsError('invalid-argument', 'Pilih sekurang-kurangnya satu hari.');
      if (!SLOTS[d.slot]) throw new HttpsError('invalid-argument', 'Slot masa tidak sah.');
      const all = (await db.ref('repeat/' + uid).once('value')).val() || {};
      let rid = RID.test(String(d.id || '')) && all[d.id] ? d.id : null;
      if (!rid) {
        if (Object.keys(all).length >= MAX) throw new HttpsError('resource-exhausted', 'Maksimum ' + MAX + ' peringatan. Padam yang lama dahulu.');
        rid = 'r' + Math.random().toString(36).slice(2, 10);
      }
      const r = { v, n: String(shop.name).slice(0, 60), items, days, slot: d.slot, on: true, at: nowFn(), last: (all[rid] || {}).last || null };
      await db.ref('repeat/' + uid + '/' + rid).set(r);
      return Object.assign({ ok: true }, view(rid, r));
    },
    async toggle(uid, d) {
      if (!RID.test(String(d.id || ''))) throw new HttpsError('invalid-argument', 'Peringatan tidak sah.');
      const ref = db.ref('repeat/' + uid + '/' + d.id); if (!(await ref.once('value')).exists()) throw new HttpsError('not-found', 'Peringatan tidak ditemui.');
      await ref.child('on').set(!!d.on); return { ok: true, on: !!d.on };
    },
    async remove(uid, d) {
      if (!RID.test(String(d.id || ''))) throw new HttpsError('invalid-argument', 'Peringatan tidak sah.');
      await db.ref('repeat/' + uid + '/' + d.id).remove(); return { ok: true };
    },
    async get(uid, d) {
      if (!RID.test(String(d.id || ''))) throw new HttpsError('invalid-argument', 'Peringatan tidak sah.');
      const r = (await db.ref('repeat/' + uid + '/' + d.id).once('value')).val(); if (!r) throw new HttpsError('not-found', 'Peringatan tidak ditemui.');
      return view(d.id, r);
    },
  };

  api.ulang = async (req) => {
    const d = req.data || {}; const op = String(d.op || '');
    if (op === 'status') return ops.status();
    const uid = requireAuth(req);
    if (!Object.prototype.hasOwnProperty.call(ops, op) || op === 'status') throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    return ops[op](uid, d, req);
  };

  /* Kerja berjadual: hantar peringatan untuk slot semasa (dikira dari jam MYT; ±90 minit). Sekali sehari setiap peringatan. */
  async function remind(now) {
    now = now || nowFn();
    if (!(await feat.isOn('pesananBerulang'))) return { sent: 0, off: true };
    const t = new Date(now + MYT), hr = t.getUTCHours() + t.getUTCMinutes() / 60, day = t.getUTCDay(), date = t.toISOString().slice(0, 10);
    const slot = Object.keys(SLOTS).find((k) => Math.abs(hr - (SLOTS[k].h + 41 / 60)) <= 1.5);
    if (!slot) return { sent: 0, slot: null };
    const all = (await db.ref('repeat').once('value')).val() || {};
    const shops = {}; let sent = 0, skipped = 0;
    for (const [uid, list] of Object.entries(all)) {
      for (const [rid, r] of Object.entries(list || {})) {
        if (!r || r.on === false || r.slot !== slot || !(r.days || []).includes(day) || r.last === date) continue;
        if (!(r.v in shops)) shops[r.v] = (await db.ref('vshops/' + r.v).once('value')).val();
        const sh = shops[r.v];
        if (!sh || sh.suspended === true || !sh.open) { skipped++; continue; }   // kedai tutup: tiada push mengelirukan
        await db.ref('repeat/' + uid + '/' + rid + '/last').set(date);
        const names = Object.keys(r.items || {}).length;
        try { await push.toUser(uid, ['customer'], { title: '🔁 Masa pesan dari ' + String(sh.name || r.n).slice(0, 40), body: 'Pesanan berulang anda (' + names + ' item) sedia untuk disemak. Harga semasa dipaparkan — tekan untuk pesan.', url: 'customer-shop.html?kedai=' + encodeURIComponent(r.v) + '&ulang=' + rid, tag: 'ulang-' + rid }); sent++; } catch (e) { console.error('ulang push', e); }
        if (sent >= 500) return { sent, skipped, slot, capped: true };
      }
    }
    return { sent, skipped, slot };
  }
  return { api, remind, SLOTS };
};
