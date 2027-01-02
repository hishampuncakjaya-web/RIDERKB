/* MYRIDERKU — 🎁 Hantar Hadiah + 🤲 Sumbang Hidangan (dibina di atas pesanan kedai + penghantaran sedia ada).
   🎁 Hantar Hadiah (suis hantarHadiah): pelanggan pesan dari kedai untuk ORANG LAIN — nama & telefon penerima, kad ucapan,
      mod kejutan (Rider diminta tidak menyebut harga; pautan jejak awam memang tidak memaparkan harga). Rider nampak penerima.
   🤲 Sumbang Hidangan (suis sumbangHidangan): Admin mendaftar PENERIMA disahkan (rumah anak yatim, tahfiz, asnaf, surau…)
      dengan lokasi & had hidangan sehari. Pelanggan pilih kedai + penerima → bayar ONLINE → Rider hantar ke lokasi penerima
      (lokasi hantar MESTI dalam 300 m lokasi berdaftar). Gambar bukti hantar Rider sedia ada = bukti kepada penderma.
   Harga, markup, tambang, komisen, wallet & settlement TIDAK berubah — ini pesanan kedai biasa dengan maklumat tambahan.
   Data: sumbangP/{id} = {nama, jenis, alamat, lat, lng, tel, had, on, at}; sumbangN/{id}/{yyyymmdd} = bil; sumbangLog/{id}/{orderId}. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');

const JENIS = ['Rumah anak yatim', 'Maahad tahfiz', 'Asnaf / keluarga memerlukan', 'Surau / masjid', 'Rumah orang tua', 'Lain-lain'];
const s = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001F\u007F<>]/g, ' ').trim().slice(0, n);
const hav = (a, b, c, d) => { const R = 6371, x = (c - a) * Math.PI / 180, y = (d - b) * Math.PI / 180, q = Math.sin(x / 2) ** 2 + Math.cos(a * Math.PI / 180) * Math.cos(c * Math.PI / 180) * Math.sin(y / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(q)); };
const day = (t) => new Date(t + 8 * 3600e3).toISOString().slice(0, 10).replace(/-/g, '');
const PID = /^p[a-z0-9]{6,20}$/;
const tel = (v) => { let t = String(v || '').replace(/\D/g, ''); if (t.startsWith('0')) t = '6' + t; return /^601\d{8,9}$/.test(t) ? t : null; };

module.exports = function (db, requireAuth, isAdmin, deps) {
  const feat = deps.feat;
  const val = async (p) => (await db.ref(p).once('value')).val();

  /* Dipanggil oleh createMarketplaceOrder selepas lokasi hantar disahkan. */
  async function forOrder({ d, delivery, pay, lat, lng }) {
    if (!d.hadiah && !d.sumbang) return null;
    if (d.hadiah && d.sumbang) throw new HttpsError('invalid-argument', 'Pilih sama ada hadiah atau sumbangan, bukan kedua-duanya.');
    if (!delivery) throw new HttpsError('invalid-argument', d.hadiah ? 'Hadiah mesti dihantar oleh Rider.' : 'Sumbangan mesti dihantar oleh Rider.');
    if (d.hadiah) {
      if (!(await feat.isOn('hantarHadiah'))) throw new HttpsError('failed-precondition', 'Hantar Hadiah belum dibuka.');
      const h = d.hadiah || {}, nama = s(h.nama, 60), t = tel(h.tel);
      if (nama.length < 2) throw new HttpsError('invalid-argument', 'Isi nama penerima hadiah.');
      if (!t) throw new HttpsError('invalid-argument', 'Nombor telefon penerima tidak sah (cth: 0123456789).');
      const hadiah = { nama, tel: t, dari: s(h.dari, 40), ucapan: s(h.ucapan, 200), kejut: h.kejut === true };
      return { hadiah, recv: nama, recvPhone: t, note: '🎁 HADIAH untuk ' + nama + (hadiah.kejut ? ' (KEJUTAN — jangan sebut harga)' : '') + (hadiah.ucapan ? ' · Kad: "' + hadiah.ucapan + '"' : '') + ' · ' };
    }
    if (!(await feat.isOn('sumbangHidangan'))) throw new HttpsError('failed-precondition', 'Sumbang Hidangan belum dibuka.');
    if (pay !== 'online') throw new HttpsError('failed-precondition', 'Sumbangan hanya melalui bayaran online.');
    const id = s(d.sumbang && d.sumbang.id, 30), p = PID.test(id) ? await val('sumbangP/' + id) : null;
    if (!p || p.on === false) throw new HttpsError('failed-precondition', 'Penerima sumbangan tidak aktif.');
    if (hav(lat, lng, +p.lat, +p.lng) > 0.3) throw new HttpsError('failed-precondition', 'Lokasi hantar mesti lokasi penerima yang dipilih.');
    const n = +(await val('sumbangN/' + id + '/' + day(Date.now()))) || 0;
    if (n >= (+p.had || 30)) throw new HttpsError('resource-exhausted', p.nama + ' sudah cukup sumbangan untuk hari ini. Terima kasih — sila pilih penerima lain atau cuba esok.');
    return { sumbang: { id, nama: p.nama, jenis: p.jenis }, addr: s(p.nama + ', ' + p.alamat, 200), recv: p.nama, recvPhone: p.tel || '', note: '🤲 SUMBANGAN untuk ' + p.nama + ' · ' };
  }
  async function noteOrder(orderId, od) {
    if (!od || !od.sumbang) return;
    const id = od.sumbang.id;
    await db.ref('sumbangN/' + id + '/' + day(od.createdAt || Date.now())).transaction((n) => (+n || 0) + 1);
    await db.ref('sumbangLog/' + id + '/' + orderId).set({ at: od.createdAt || Date.now(), uid: od.customerUid, total: +od.total || 0, v: od.vendorUid });
  }

  const api = {};
  api.sumbang = async (req) => {
    const d = req.data || {}, op = String(d.op || ''), now = Date.now();
    if (op === 'info') return { ok: true, hadiah: await feat.isOn('hantarHadiah'), sumbang: await feat.isOn('sumbangHidangan'), jenis: JENIS };
    if (op === 'senarai') {
      if (!(await feat.isOn('sumbangHidangan'))) return { ok: true, list: [] };
      const all = (await val('sumbangP')) || {}, lat = +d.lat, lng = +d.lng, geo = Number.isFinite(lat) && Number.isFinite(lng), dk = day(now), list = [];
      for (const [id, p] of Object.entries(all)) {
        if (!p || p.on === false) continue;
        const km = geo ? hav(lat, lng, +p.lat, +p.lng) : null; if (km != null && km > 40) continue;
        const n = +(await val('sumbangN/' + id + '/' + dk)) || 0;
        list.push({ id, nama: p.nama, jenis: p.jenis, alamat: p.alamat, lat: +p.lat, lng: +p.lng, km: km == null ? null : Math.round(km * 10) / 10, baki: Math.max(0, (+p.had || 30) - n), had: +p.had || 30 });
      }
      return { ok: true, list: list.sort((a, b) => (a.km == null ? 999 : a.km) - (b.km == null ? 999 : b.km)).slice(0, 40) };
    }
    if (op.startsWith('a_')) {
      requireAuth(req); if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
      if (op === 'a_senarai') {
        const all = (await val('sumbangP')) || {}, from = now - 30 * 864e5, out = [];
        for (const [id, p] of Object.entries(all)) {
          const L = (await db.ref('sumbangLog/' + id).orderByChild('at').startAt(from).once('value')).val() || {}, xs = Object.values(L);
          out.push(Object.assign({ id }, p, { bil30: xs.length, rm30: Math.round(xs.reduce((a, x) => a + (+x.total || 0), 0) * 100) / 100, penderma30: new Set(xs.map((x) => x.uid)).size }));
        }
        return { ok: true, list: out.sort((a, b) => (b.at || 0) - (a.at || 0)), jenis: JENIS };
      }
      if (op === 'a_penaja') {   // 👤 Admin: senarai & profil penaja Sumbang Hidangan — BACA SAHAJA (tiada tulisan, tiada perubahan wang)
        const P = (await val('sumbangP')) || {}, LOG = (await val('sumbangLog')) || {}, want = s(d.uid, 128), rows = [];
        for (const [pid, os] of Object.entries(LOG)) for (const [oid, x] of Object.entries(os || {})) if (x && x.uid && (!want || x.uid === want)) rows.push({ pid, oid, uid: x.uid, at: +x.at || 0, total: +x.total || 0, v: x.v || null });
        const who = async (u) => { const [c, r, v] = await Promise.all(['customers/', 'riders/', 'vendors/'].map((k) => val(k + u))); const C = c || {}, R = r || {}, V0 = v || {};
          return { name: s(C.name || R.name || V0.name, 60) || null, phone: s(C.phone || R.phone || V0.phone, 20) || null, email: s(C.email || R.email || V0.email, 120) || null, shop: s(V0.shop, 60) || null, roles: [c && 'Pelanggan', r && 'Rider', v && 'Vendor'].filter(Boolean) }; };
        const R2 = (n) => Math.round(n * 100) / 100;
        if (!want) {
          const g = {}; rows.forEach((x) => { const a = g[x.uid] = g[x.uid] || { uid: x.uid, n: 0, rm: 0, pen: new Set(), last: 0 }; a.n++; a.rm += x.total; a.pen.add(x.pid); a.last = Math.max(a.last, x.at); });
          const list = Object.values(g).map((a) => ({ uid: a.uid, n: a.n, rm: R2(a.rm), penerima: a.pen.size, last: a.last })).sort((a, b) => b.rm - a.rm || b.n - a.n).slice(0, 150);
          await Promise.all(list.map(async (a) => Object.assign(a, await who(a.uid))));
          return { ok: true, total: Object.keys(g).length, list };
        }
        if (!/^[A-Za-z0-9_-]{6,128}$/.test(want)) throw new HttpsError('invalid-argument', 'ID tidak sah.');
        const shops = {}; for (const v of new Set(rows.map((x) => x.v).filter(Boolean))) shops[v] = s(((await val('vshops/' + v + '/name')) || ''), 60);
        rows.sort((a, b) => b.at - a.at);
        const by = {}; rows.forEach((x) => { const k = x.pid; by[k] = by[k] || { nama: (P[k] && P[k].nama) || '-', jenis: (P[k] && P[k].jenis) || '', n: 0, rm: 0 }; by[k].n++; by[k].rm = R2(by[k].rm + x.total); });
        return { ok: true, uid: want, who: await who(want), n: rows.length, rm: R2(rows.reduce((a, x) => a + x.total, 0)), first: rows.length ? rows[rows.length - 1].at : 0, last: rows.length ? rows[0].at : 0,
          penerima: Object.values(by).sort((a, b) => b.rm - a.rm), sejarah: rows.slice(0, 30).map((x) => ({ at: x.at, total: x.total, penerima: (P[x.pid] && P[x.pid].nama) || '-', kedai: shops[x.v] || '-' })) };
      }
      if (op === 'a_penerima') {   // 🏠 Admin: profil penerima Sumbang Hidangan — BACA SAHAJA (tiada tulisan, tiada perubahan wang)
        const id = s(d.id, 40); if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) throw new HttpsError('invalid-argument', 'ID tidak sah.');
        const p = await val('sumbangP/' + id); if (!p) throw new HttpsError('not-found', 'Penerima tidak ditemui.');
        const [L, N] = await Promise.all([val('sumbangLog/' + id), val('sumbangN/' + id)]), R2 = (n) => Math.round(n * 100) / 100;
        const rows = Object.entries(L || {}).filter(([, x]) => x && x.uid).map(([oid, x]) => ({ oid, uid: x.uid, at: +x.at || 0, total: +x.total || 0, v: x.v || null })).sort((a, b) => b.at - a.at);
        const nm = {}, nmOf = async (u) => { if (!(u in nm)) { const [c, r, v] = await Promise.all(['customers/', 'riders/', 'vendors/'].map((k) => val(k + u + '/name'))); nm[u] = s(c || r || v, 60) || '(tiada nama)'; } return nm[u]; };
        const shops = {}; for (const v of new Set(rows.map((x) => x.v).filter(Boolean))) shops[v] = s(((await val('vshops/' + v + '/name')) || ''), 60) || '-';
        const g = {}; rows.forEach((x) => { const a = g[x.uid] = g[x.uid] || { uid: x.uid, n: 0, rm: 0, last: 0 }; a.n++; a.rm = R2(a.rm + x.total); a.last = Math.max(a.last, x.at); });
        const penaja = Object.values(g).sort((a, b) => b.rm - a.rm || b.n - a.n).slice(0, 30); await Promise.all(penaja.map(async (a) => { a.nama = await nmOf(a.uid); }));
        const kd = {}; rows.forEach((x) => { const k = shops[x.v] || '-'; kd[k] = (kd[k] || 0) + 1; });
        const hari = Object.entries(N || {}).filter(([k]) => /^20\d{6}$/.test(k)).sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 14).map(([k, n]) => ({ ymd: k, n: +n || 0 }));
        const sej = rows.slice(0, 30); await Promise.all(sej.map(async (x) => { x.nama = await nmOf(x.uid); }));
        return { ok: true, id, p: { nama: s(p.nama, 80), jenis: s(p.jenis, 40), alamat: s(p.alamat, 200), tel: s(p.tel, 20) || null, had: +p.had || 0, on: p.on !== false, lat: +p.lat || null, lng: +p.lng || null, at: +p.at || 0 },
          n: rows.length, rm: R2(rows.reduce((a, x) => a + x.total, 0)), penderma: Object.keys(g).length, hariIni: +((N || {})[day(now)]) || 0, first: rows.length ? rows[rows.length - 1].at : 0, last: rows.length ? rows[0].at : 0,
          penaja, kedai: Object.entries(kd).map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n).slice(0, 10), hari, sejarah: sej.map((x) => ({ at: x.at, total: x.total, nama: x.nama, kedai: shops[x.v] || '-' })) };
      }
      if (op === 'a_simpan') {
        const nama = s(d.nama, 80), alamat = s(d.alamat, 200), lat = +d.lat, lng = +d.lng, had = Math.round(+d.had || 30);
        if (nama.length < 3 || alamat.length < 8) throw new HttpsError('invalid-argument', 'Nama dan alamat penuh diperlukan.');
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) throw new HttpsError('invalid-argument', 'Lokasi (lat, lng) tidak sah.');
        if (!(had >= 1 && had <= 500)) throw new HttpsError('invalid-argument', 'Had sehari 1 hingga 500.');
        let id = s(d.id, 30); if (!PID.test(id) || !(await val('sumbangP/' + id))) id = 'p' + now.toString(36);
        const rec = { nama, jenis: JENIS.includes(d.jenis) ? d.jenis : 'Lain-lain', alamat, lat, lng, tel: tel(d.tel) || '', had, on: d.on !== false, at: now, by: req.auth.uid };
        await db.ref('sumbangP/' + id).set(rec);
        await db.ref('adminAudit').push({ at: now, by: req.auth.uid, action: 'sumbang_simpan', ref: id });
        return { ok: true, id };
      }
      throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    }
    const uid = requireAuth(req);
    if (op === 'saya') {
      const all = (await val('sumbangP')) || {}; let bil = 0, rm = 0; const kepada = {};
      for (const id of Object.keys(all)) {
        const L = (await db.ref('sumbangLog/' + id).orderByChild('uid').equalTo(uid).once('value')).val() || {};
        for (const x of Object.values(L)) { bil++; rm += +x.total || 0; kepada[all[id].nama] = (kepada[all[id].nama] || 0) + 1; }
      }
      return { ok: true, bil, rm: Math.round(rm * 100) / 100, kepada };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  return { api, forOrder, noteOrder, JENIS };
};
