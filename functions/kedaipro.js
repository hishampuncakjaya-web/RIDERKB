/* MYRIDERKU — 📣 Iklan Kedai (Ditaja) & 📊 Vendor Pro. Kos sifar; pendapatan terus MYRIDERKU, formula komisen TIDAK disentuh.
   Bayaran: Vendor bayar ke akaun MYRIDERKU (maklumat bayaran awam sedia ada) + muat naik resit → Admin sahkan → aktif.
   TIADA perubahan aliran Billplz, wallet atau settlement (keputusan Pengasas). Hasil direkod di kpHasil (rekod sahaja).
   Iklan: label "Ditaja" jelas, had slot setiap kawasan, kedai kerap cuai (faultStats ≥3) / digantung tidak boleh beriklan.
   Vendor Pro: laporan jualan daripada data pesanan sebenar kedai sendiri; perbandingan kawasan = purata agregat sahaja.
   Suis: iklanKedai, vendorPro (lalai MATI).
   Nod: settings/kedaiPro, kpReq/{id}, kpReqU/{uid}/{id}, iklan/{id}, iklanStat/{id}/{v,c}, vendorPro/{uid}, kpHasil/{yyyymm}/{id}, kpArea/{area}/{ymd}. */
const { HttpsError } = require('firebase-functions/v2/https');

const DAY = 864e5;
const DEF = { iklan: { d1: 5, d7: 25, d30: 80 }, pro: { m1: 15, m3: 39 }, tonjol: { t3: 5, t7: 10 }, slot: 3 };
const PKG = { iklan: { d1: 1, d7: 7, d30: 30 }, pro: { m1: 30, m3: 90 }, tonjol: { t3: 3, t7: 7 } };
const PKG_N = { d1: '1 hari', d7: '7 hari', d30: '30 hari', m1: '1 bulan', m3: '3 bulan', t3: '3 hari', t7: '7 hari' };
const ST = { menunggu: 'Menunggu pengesahan bayaran', lulus: 'Diluluskan', tolak: 'Ditolak', batal: 'Dibatalkan' };
const UID = /^[A-Za-z0-9_-]{6,128}$/, RID = /^k[a-z0-9]{8,20}$/;
const s = (v, n) => String(v == null ? '' : v).trim().slice(0, n || 80);
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const ym = (t) => { const d = new Date(t + 8 * 3600e3); return d.getUTCFullYear() + String(d.getUTCMonth() + 1).padStart(2, '0'); };
const ymd = (t) => new Date(t + 8 * 3600e3).toISOString().slice(0, 10).replace(/-/g, '');
const hourMY = (t) => new Date(t + 8 * 3600e3).getUTCHours();
const FINAL_BAD = ['batal', 'tolak', 'ditolak'];

module.exports = function (db, requireAuth, isAdmin, deps) {
  const { feat, kawasan, media, push } = deps || {};
  const val = async (p) => (await db.ref(p).once('value')).val();
  const cfg = async () => { const c = (await val('settings/kedaiPro')) || {}; return { iklan: Object.assign({}, DEF.iklan, c.iklan), pro: Object.assign({}, DEF.pro, c.pro), tonjol: Object.assign({}, DEF.tonjol, c.tonjol), slot: Math.max(1, Math.min(10, +c.slot || DEF.slot)) }; };
  const needAdmin = (req) => { if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.'); };
  const isPro = async (uid, now) => { const p = await val('vendorPro/' + uid); return !!(p && +p.until > now); };

  async function activeAds(now) {
    const all = (await db.ref('iklan').orderByChild('end').startAt(now).once('value')).val() || {};
    return Object.entries(all).filter(([, a]) => a && +a.start <= now && +a.end > now);
  }

  /* ---------- Laporan Vendor (asas percuma / Pro) ---------- */
  async function report(uid, days, pro, now) {
    const from = now - days * DAY;
    const [list, menu, shop] = await Promise.all([db.ref('vorders/' + uid).orderByChild('createdAt').startAt(from).once('value').then((x) => x.val() || {}), val('vmenu/' + uid), val('vshops/' + uid)]);
    let n = 0, done = 0, bad = 0, salesSen = 0; const items = {}, hours = new Array(24).fill(0), cust = {}, daysArr = {};
    for (const o of Object.values(list)) {
      if (!o || typeof o !== 'object' || o.payHold) continue;
      n++;
      if (FINAL_BAD.includes(o.status)) { bad++; continue; }
      if (o.status !== 'selesai') continue;
      done++; salesSen += Math.round((+o.sub || 0) * 100);
      hours[hourMY(+o.createdAt)]++;
      const dk = ymd(+o.createdAt); daysArr[dk] = (daysArr[dk] || 0) + Math.round((+o.sub || 0) * 100);
      if (o.customerUid) cust[o.customerUid] = (cust[o.customerUid] || 0) + 1;
      for (const it of Object.values(o.items || {})) { if (!it) continue; const k = s(it.id || it.n, 60); const e = items[k] || (items[k] = { n: s(it.n, 60), q: 0 }); e.q += Math.max(0, +it.q || 0); }
    }
    const top = Object.values(items).sort((a, b) => b.q - a.q);
    const out = { days, n, done, batal: bad, batalPct: n ? Math.round(bad / n * 100) : 0, jualan: r2(salesSen / 100), purata: done ? r2(salesSen / 100 / done) : 0, top: top.slice(0, pro ? 10 : 3), pro };
    if (!pro) return out;
    const sold = new Set(Object.keys(items));
    out.slow = Object.entries(menu || {}).filter(([k, m]) => m && m.on !== false && !sold.has(k) && !sold.has(s(m.n, 60))).map(([, m]) => s(m.n, 60)).slice(0, 15);
    out.hours = hours;
    out.peak = hours.map((c, h) => [h, c]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map((x) => x[0]);
    const cs = Object.values(cust); out.pelanggan = cs.length; out.berulang = cs.filter((c) => c >= 2).length;
    out.harian = Object.entries(daysArr).sort().map(([d, v]) => ({ d, rm: r2(v / 100) }));
    /* Perbandingan kawasan: purata pesanan selesai bagi kedai aktif dalam kawasan sama (agregat, tiada nama kedai lain). */
    try {
      const A = await kawasan.areas(), area = shop ? kawasan.areaOf(shop, A) : null;
      if (area) {
        const ck = 'kpArea/' + area + '/' + ymd(now) + '_' + days; let c = await val(ck);
        if (!c) {
          const shops = (await val('vshops')) || {}; let tot = 0, act = 0;
          for (const [v, sh] of Object.entries(shops)) {
            if (!sh || kawasan.areaOf(sh, A) !== area) continue;
            const L = (await db.ref('vorders/' + v).orderByChild('createdAt').startAt(from).once('value')).val() || {};
            const d = Object.values(L).filter((o) => o && o.status === 'selesai').length; if (d > 0) { act++; tot += d; }
          }
          c = { avg: act ? Math.round(tot / act) : 0, shops: act }; await db.ref(ck).set(c);
        }
        out.kawasan = { n: A[area] ? A[area].n : area, purata: c.avg, kedai: c.shops };
      }
    } catch (e) { console.warn('kp area', e.message); }
    /* 💡 Laporan Pintar: cadangan tindakan berasaskan peraturan dari data sebenar di atas (kos sifar, tiada AI berbayar). */
    const tip = [], hh = (h) => (h % 12 || 12) + (h < 12 ? ' pagi' : h < 19 ? ' ptg' : ' mlm');
    if (!out.done) tip.push('Belum ada pesanan selesai dalam ' + days + ' hari. Kongsi pautan kedai ke WhatsApp, Facebook & TikTok — pelanggan pertama biasanya datang dari kenalan.');
    if (out.peak.length) tip.push('Waktu paling sibuk: jam ' + out.peak.map(hh).join(', ') + '. Pastikan kedai buka & stok cukup sebelum waktu ini.');
    { const on = hours.map((c, h) => [h, c]).filter((x) => x[1] > 0); if (on.length >= 3) { const a = on[0][0], b = on[on.length - 1][0], q = hours.map((c, h) => [h, c]).filter((x) => x[0] > a && x[0] < b).sort((x, y) => x[1] - y[1])[0]; if (q && q[1] * 3 <= Math.max(...hours)) tip.push('Jam ' + hh(q[0]) + ' paling sepi antara waktu operasi anda — cuba ⚡ Flash Sale pada waktu ini untuk tarik pesanan.'); } }
    if (top[0] && out.done >= 3) tip.push('Menu terlaris: "' + top[0].n + '". Jadikan gambar utama kedai dan cuba set / kombo bersama menu lain.');
    if (out.slow.length) tip.push(out.slow.length + ' menu tiada jualan (cth: ' + out.slow.slice(0, 2).join(', ') + '). Tambah gambar jelas, semak harga atau sembunyikan sementara.');
    { const noImg = Object.values(menu || {}).filter((m) => m && m.on !== false && !m.img && !m.photo).length; if (noImg) tip.push(noImg + ' menu tiada gambar. Menu bergambar lebih mudah dipilih pelanggan.'); }
    if (out.n >= 5 && out.batalPct >= 15) tip.push('Kadar batal ' + out.batalPct + '% agak tinggi. Kemas kini stok habis dan sahkan pesanan dengan cepat.');
    if (out.pelanggan >= 5 && out.berulang / out.pelanggan < 0.2) tip.push('Hanya ' + Math.round(out.berulang / out.pelanggan * 100) + '% pelanggan datang semula. Cipta 🎟️ Baucar Kedai untuk galakkan pesanan kedua.');
    if (out.kawasan && out.kawasan.purata > out.done) tip.push('Kedai aktif di ' + out.kawasan.n + ' purata ' + out.kawasan.purata + ' pesanan; anda ' + out.done + '. Cuba 📣 Iklan Kedai atau promosi kongsi pautan.');
    out.cadangan = tip.slice(0, 6);
    /* Prestasi iklan sendiri */
    const mine = (await db.ref('iklan').orderByChild('uid').equalTo(uid).once('value')).val() || {};
    out.iklan = [];
    for (const [id, a] of Object.entries(mine)) { const st = (await val('iklanStat/' + id)) || {}; out.iklan.push({ id, area: a.areaN || 'Semua kawasan', start: a.start, end: a.end, papar: +st.v || 0, klik: +st.c || 0 }); }
    out.iklan.sort((a, b) => b.start - a.start);
    return out;
  }

  const api = {};
  api.kedaiPro = async (req) => {
    const d = req.data || {}, op = String(d.op || ''), now = Date.now();

    /* Awam (pelanggan): kedai ditaja dalam kawasan */
    if (op === 'tajaan') {
      requireAuth(req);
      if (!(await feat.isOn('iklanKedai'))) return { ok: true, list: [] };
      const area = s(d.area, 40), ads = await activeAds(now), C = await cfg(), shops = {};
      const pick = ads.filter(([, a]) => !a.area || !area || a.area === area).sort(() => Math.random() - 0.5).slice(0, C.slot);
      const out = [];
      for (const [id, a] of pick) {
        const sh = shops[a.uid] || (shops[a.uid] = await val('vshops/' + a.uid));
        const vd = await val('vendors/' + a.uid);
        if (!sh || (vd && (vd.suspended || vd.archived))) continue;
        out.push({ id, k: a.uid, n: s(sh.name, 60), cat: s(sh.cat, 40), img: s(sh.img || sh.logo || '', 300) || null, open: sh.open !== false });
        db.ref('iklanStat/' + id + '/v').transaction((x) => (+x || 0) + 1).catch(() => {});
      }
      return { ok: true, list: out };
    }
    if (op === 'klik') {
      requireAuth(req); const id = s(d.id, 30);
      if (RID.test(id) && (await val('iklan/' + id))) await db.ref('iklanStat/' + id + '/c').transaction((x) => (+x || 0) + 1);
      return { ok: true };
    }

    /* Vendor */
    /* ⭐ Iklan Tonjol Pasar (suis iklanPasar): sesiapa yang mempunyai iklan Pasar aktif boleh bayar pakej (pindahan + resit ke akaun MYRIDERKU),
       Admin sahkan → iklan dipaparkan di atas senarai Pasar dengan label "Ditonjolkan" sehingga tamat. Tiada kaitan dengan komisen / wallet. */
    if (op === 'tonjolInfo' || op === 'tonjol') {
      const uid = requireAuth(req), tok = (req.auth && req.auth.token) || {};
      if (!(await feat.isOn('iklanPasar'))) throw new HttpsError('failed-precondition', 'Iklan Tonjol belum diaktifkan.');
      const mine = Object.keys((await val('kpReqU/' + uid)) || {}).slice(-10), reqs = [];
      for (const k of mine) { const r = await val('kpReq/' + k); if (r && r.type === 'tonjol') reqs.push({ id: k, item: r.item, pkgN: PKG_N[r.pkg], rm: r2(r.sen / 100), status: r.status, statusN: ST[r.status], sebab: r.sebab || null, at: r.at }); }
      if (op === 'tonjolInfo') {
        const C = await cfg(), pay = ((await val('publicConfig')) || {}).payment || null;
        return { ok: true, harga: C.tonjol, pkgN: PKG_N, reqs: reqs.reverse(), pay: pay ? { bank: s(pay.bank, 60), acc: s(pay.acc || pay.account, 40), name: s(pay.name, 80), qr: s(pay.qr, 400) || null } : null };
      }
      if (!tok.email || (tok.firebase && tok.firebase.sign_in_provider === 'anonymous')) throw new HttpsError('unauthenticated', 'Log masuk dengan akaun sebenar.');
      const item = s(d.item, 40), it = /^[A-Za-z0-9_-]{6,40}$/.test(item) ? await val('pasar/items/' + item) : null;
      if (!it || it.uid !== uid) throw new HttpsError('not-found', 'Iklan tidak ditemui.');
      if (it.st !== 'aktif') throw new HttpsError('failed-precondition', 'Hanya iklan aktif boleh ditonjolkan.');
      const pkg = String(d.pkg || ''); if (!PKG.tonjol[pkg]) throw new HttpsError('invalid-argument', 'Sila pilih pakej.');
      if (reqs.some((r) => r.status === 'menunggu')) throw new HttpsError('resource-exhausted', 'Anda masih ada permohonan yang menunggu pengesahan Pasukan Pengesahan.');
      const sen = Math.round(r2((await cfg()).tonjol[pkg]) * 100);
      const img = String(d.resit || ''); if (!/^data:image\/(jpeg|png|webp);base64,/.test(img)) throw new HttpsError('invalid-argument', 'Sila muat naik gambar resit bayaran.');
      const id = 'k' + now.toString(36) + Math.random().toString(36).slice(2, 6), up = await media.upTo(img, 'myriderku/resit-kedaipro', id);
      const rec = { type: 'tonjol', uid, pkg, item, area: '', areaN: s(it.t, 60), sen, resit: up.url, ref: s(d.ref, 60), status: 'menunggu', at: now, shop: 'Pasar: ' + s(it.t, 50) };
      await db.ref().update({ ['kpReq/' + id]: rec, ['kpReqU/' + uid + '/' + id]: now });
      if (push) push.toAdmins({ title: '⭐ Permohonan Iklan Tonjol Pasar', body: rec.shop + ' · RM' + (sen / 100).toFixed(2) + ' — semak resit & sahkan.', url: 'admin-kedaipro.html', tag: 'kp' }, 'kp').catch(() => {});
      return { ok: true, id, rm: sen / 100 };
    }
    if (['pakej', 'mohon', 'saya', 'batal', 'laporan'].includes(op)) {
      const uid = requireAuth(req);
      const v = await val('vendors/' + uid);
      if (!v) throw new HttpsError('permission-denied', 'Akaun Vendor tidak ditemui.');
      const [onAd, onPro] = await Promise.all([feat.isOn('iklanKedai'), feat.isOn('vendorPro')]);
      if (!onAd && !onPro) throw new HttpsError('failed-precondition', 'Ciri ini belum diaktifkan.');
      if (op === 'laporan') {
        const pro = onPro && (await isPro(uid, now)), days = pro && +d.hari === 30 ? 30 : 7;
        const r = await report(uid, days, pro, now), p = await val('vendorPro/' + uid);
        return { ok: true, r, proUntil: p && +p.until > now ? +p.until : null, onPro };
      }
      if (op === 'pakej') {
        const C = await cfg(), A = await kawasan.areas(), ads = await activeAds(now), used = {};
        for (const [, a] of ads) used[a.area || ''] = (used[a.area || ''] || 0) + 1;
        const pay = ((await val('publicConfig')) || {}).payment || null;
        const p = await val('vendorPro/' + uid);
        return { ok: true, onAd, onPro, harga: C, slot: C.slot, kawasan: Object.entries(A).map(([k, a]) => ({ k, n: a.n, penuh: (used[k] || 0) >= C.slot })),
          pay: pay ? { bank: s(pay.bank, 60), acc: s(pay.acc || pay.account, 40), name: s(pay.name, 80), qr: s(pay.qr, 400) || null } : null,
          proUntil: p && +p.until > now ? +p.until : null, pkgN: PKG_N };
      }
      if (op === 'saya') {
        const ks = Object.keys((await db.ref('kpReqU/' + uid).orderByValue().limitToLast(20).once('value')).val() || {});
        const list = [];
        for (const k of ks.reverse()) { const r = await val('kpReq/' + k); if (r) list.push({ id: k, type: r.type, pkgN: PKG_N[r.pkg], areaN: r.areaN || null, rm: r2(r.sen / 100), status: r.status, statusN: ST[r.status], at: r.at, sebab: r.sebab || null, start: r.start || null, end: r.end || null }); }
        return { ok: true, list };
      }
      if (op === 'batal') {
        const id = s(d.id, 30); const r = RID.test(id) ? await val('kpReq/' + id) : null;
        if (!r || r.uid !== uid) throw new HttpsError('not-found', 'Permohonan tidak ditemui.');
        if (r.status !== 'menunggu') throw new HttpsError('failed-precondition', 'Hanya permohonan yang menunggu boleh dibatalkan.');
        await db.ref('kpReq/' + id).update({ status: 'batal', doneAt: now }); return { ok: true };
      }
      /* mohon */
      const type = d.type === 'pro' ? 'pro' : 'iklan';
      if (type === 'iklan' && !onAd) throw new HttpsError('failed-precondition', 'Iklan Kedai belum diaktifkan.');
      if (type === 'pro' && !onPro) throw new HttpsError('failed-precondition', 'Vendor Pro belum diaktifkan.');
      if (v.approved !== true || v.suspended || v.archived) throw new HttpsError('failed-precondition', 'Kedai mesti diluluskan dan aktif.');
      const pkg = String(d.pkg || ''); if (!PKG[type][pkg]) throw new HttpsError('invalid-argument', 'Sila pilih pakej.');
      if (type === 'iklan') { const f = await val('faultStats/' + uid); if (f && +f.n >= 3) throw new HttpsError('failed-precondition', 'Kedai dengan rekod kecuaian berulang tidak boleh beriklan buat masa ini. Hubungi Pasukan Sokongan MYRIDERKU.'); }
      let area = '', areaN = 'Semua kawasan';
      if (type === 'iklan' && d.area) { const A = await kawasan.areas(); if (!A[d.area]) throw new HttpsError('invalid-argument', 'Kawasan tidak sah.'); area = String(d.area); areaN = A[area].n; }
      const open = Object.keys((await val('kpReqU/' + uid)) || {}).slice(-10);
      for (const k of open) if ((await val('kpReq/' + k + '/status')) === 'menunggu') throw new HttpsError('resource-exhausted', 'Anda masih ada permohonan yang menunggu pengesahan. Tunggu Admin sahkan dahulu.');
      const C = await cfg(), sen = Math.round(r2(C[type][pkg]) * 100);
      if (sen <= 0) throw new HttpsError('failed-precondition', 'Harga pakej belum ditetapkan.');
      const id = 'k' + now.toString(36) + Math.random().toString(36).slice(2, 6);
      const img = String(d.resit || '');
      if (!/^data:image\/(jpeg|png|webp);base64,/.test(img)) throw new HttpsError('invalid-argument', 'Sila muat naik gambar resit bayaran.');
      const up = await media.upTo(img, 'myriderku/resit-kedaipro', id);
      const rec = { type, uid, pkg, area, areaN, sen, resit: up.url, ref: s(d.ref, 60), status: 'menunggu', at: now, shop: s(v.shop || v.name, 60) };
      await db.ref().update({ ['kpReq/' + id]: rec, ['kpReqU/' + uid + '/' + id]: now });
      if (push) push.toAdmins({ title: type === 'pro' ? '📊 Langganan Vendor Pro' : '📣 Permohonan Iklan Kedai', body: rec.shop + ' · RM' + (sen / 100).toFixed(2) + ' — semak resit & sahkan.', url: 'admin-kedaipro.html', tag: 'kp' }, 'kp').catch(() => {});
      return { ok: true, id, rm: sen / 100 };
    }

    /* Admin */
    if (op.startsWith('a_')) {
      requireAuth(req); needAdmin(req); const by = req.auth.uid;
      if (op === 'a_senarai') {
        const st = ['menunggu', 'lulus', 'tolak'].includes(d.status) ? d.status : 'menunggu';
        const all = (await db.ref('kpReq').orderByChild('status').equalTo(st).limitToLast(100).once('value')).val() || {};
        const list = Object.entries(all).map(([id, r]) => ({ id, type: r.type, pkgN: PKG_N[r.pkg], areaN: r.areaN, rm: r2(r.sen / 100), shop: r.shop, uid: r.uid, resit: r.resit, ref: r.ref || '', at: r.at, sebab: r.sebab || null })).sort((a, b) => b.at - a.at);
        const ads = await activeAds(now), act = [];
        for (const [id, a] of ads) { const stt = (await val('iklanStat/' + id)) || {}; act.push({ id, shop: a.shop, areaN: a.areaN, end: a.end, papar: +stt.v || 0, klik: +stt.c || 0 }); }
        const h = (await val('kpHasil/' + ym(now))) || {}; let bulan = 0; for (const x of Object.values(h)) bulan += +x.sen || 0;
        return { ok: true, list, aktif: act, hasilBulan: r2(bulan / 100), harga: await cfg() };
      }
      if (op === 'a_harga') {
        const c = d.harga || {}, num = (x, lo, hi) => { x = r2(x); if (!(x >= lo && x <= hi)) throw new HttpsError('invalid-argument', 'Harga tidak sah.'); return x; };
        const cur = await cfg(), tj = (k, hi) => (c.tonjol && c.tonjol[k] != null ? num(c.tonjol[k], 1, hi) : cur.tonjol[k]);
        const nv = { tonjol: { t3: tj('t3', 200), t7: tj('t7', 400) }, iklan: { d1: num(c.iklan && c.iklan.d1, 1, 500), d7: num(c.iklan && c.iklan.d7, 1, 2000), d30: num(c.iklan && c.iklan.d30, 1, 5000) }, pro: { m1: num(c.pro && c.pro.m1, 1, 500), m3: num(c.pro && c.pro.m3, 1, 1500) }, slot: Math.max(1, Math.min(10, +c.slot || 3)) };
        await db.ref('settings/kedaiPro').set(nv); await db.ref('adminAudit').push({ at: now, by, action: 'kedaipro_harga', ref: JSON.stringify(nv).slice(0, 200) });
        return { ok: true, harga: nv };
      }
      const id = s(d.id, 30), r = RID.test(id) ? await val('kpReq/' + id) : null;
      if (!r) throw new HttpsError('not-found', 'Permohonan tidak ditemui.');
      if (r.status !== 'menunggu') throw new HttpsError('failed-precondition', 'Permohonan ini sudah diproses.');
      if (op === 'a_tolak') {
        const sebab = s(d.sebab, 200); if (sebab.length < 5) throw new HttpsError('invalid-argument', 'Nyatakan sebab (contoh: resit tidak sepadan).');
        await db.ref('kpReq/' + id).update({ status: 'tolak', sebab, by, doneAt: now });
        await db.ref('adminAudit').push({ at: now, by, action: 'kedaipro_tolak', ref: id, note: sebab });
        if (push) push.toUser(r.uid, ['vendor'], { title: 'Permohonan ditolak', body: sebab }).catch(() => {});
        return { ok: true };
      }
      if (op === 'a_lulus') {
        const C = await cfg(), len = PKG[r.type][r.pkg] * DAY, up = {};
        let start = now, end;
        if (r.type === 'tonjol') {
          const it = await val('pasar/items/' + r.item); if (!it) throw new HttpsError('not-found', 'Iklan Pasar sudah tiada. Tolak dan pulangkan bayaran.');
          start = Math.max(now, +it.boost || 0); end = start + len; up['pasar/items/' + r.item + '/boost'] = end;
        } else if (r.type === 'iklan') {
          const used = (await activeAds(now)).filter(([, a]) => (a.area || '') === (r.area || '')).length;
          if (used >= C.slot) throw new HttpsError('resource-exhausted', 'Slot iklan kawasan ini penuh (' + C.slot + '). Tunggu slot kosong atau tolak dengan sebab.');
          end = start + len;
          up['iklan/' + id] = { uid: r.uid, area: r.area || '', areaN: r.areaN, shop: r.shop, start, end, reqId: id };
        } else {
          const cur = await val('vendorPro/' + r.uid); start = Math.max(now, (cur && +cur.until) || 0); end = start + len;
          up['vendorPro/' + r.uid] = { until: end, since: (cur && cur.since) || now, lastReq: id };
        }
        Object.assign(up, { ['kpReq/' + id + '/status']: 'lulus', ['kpReq/' + id + '/by']: by, ['kpReq/' + id + '/doneAt']: now, ['kpReq/' + id + '/start']: start, ['kpReq/' + id + '/end']: end,
          ['kpHasil/' + ym(now) + '/' + id]: { sen: r.sen, type: r.type, uid: r.uid, at: now } });
        const L = require('./lib/ledger'), RJ = require('./lib/rujukan');
        if (RJ.norm(r.ref).length >= 4) await RJ.tuntut(db, r.ref, 'KP_' + id, d.sebab);   // satu rujukan bank = satu bayaran
        await L.postEntry(db, L.entryId('KP_' + id, 'kedaipro_in'), { orderId: 'KP_' + id, kind: 'kedaipro_in', account: 'platform', amountSen: Math.round(+r.sen || 0), status: 'recorded', note: PKG_N[r.pkg] + ' · ruj ' + (r.ref || '-') });
        await db.ref().update(up);
        await db.ref('adminAudit').push({ at: now, by, action: 'kedaipro_lulus', ref: id, amountSen: r.sen, type: r.type });
        if (push) push.toUser(r.uid, r.type === 'tonjol' ? ['customer', 'vendor'] : ['vendor'], { title: r.type === 'tonjol' ? '⭐ Iklan Pasar anda kini ditonjolkan' : r.type === 'pro' ? '📊 Vendor Pro aktif' : '📣 Iklan kedai anda aktif', body: 'Aktif sehingga ' + new Date(end + 8 * 3600e3).toISOString().slice(0, 10) + '.' }).catch(() => {});
        return { ok: true, start, end };
      }
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  return { api, report };
};
module.exports.DEF = DEF;
