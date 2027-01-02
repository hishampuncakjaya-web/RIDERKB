/* MYRIDERKU V93 — Marketplace & operasi Rider yang hilang daripada sumber GitHub (dipanggil oleh halaman LIVE):
     createMarketplaceOrder  (customer-shop.html:193)   cancelMarketplaceOrder (customer-shop.html:259)
     riderSaveProof          (rider.html:472)           riderPublishLocation   (rider.html:478, README_V91_7)
   Dipulihkan berdasarkan KONTRAK DATA frontend LIVE (bukan salinan sumber V91 yang hilang).
   Prinsip: harga dikira semula di pelayan daripada vmenu; jumlah daripada pelanggan hanya untuk semakan. */
'use strict';
const { tx } = require('./lib/tx');
const { HttpsError } = require('firebase-functions/v2/https');
const K1 = require('./k1pay');
const fin = require('./lib/finance');
const GEO = require('./lib/geo');
const custGuard = require('./lib/custguard');
const { activeFs } = require('./flash');

const r2 = (n) => Math.round((+n || 0) * 100) / 100;
const text = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
// SATU fungsi harga rasmi (pelayan): MARKUP = MAX(RM1.00, harga Vendor × 10%) seunit; harga Customer = harga Vendor + markup.
// Sama dengan common.js RKB.vMarkup (paparan sahaja). Jumlah kewangan SENTIASA dikira semula di sini.
const vMarkup = (b) => { const base = r2(Math.max(0, +b || 0)); return Math.max(1, r2(base * 0.10)); };
const vPrice = (b) => r2(Math.max(0, +b || 0) + vMarkup(b));
const baseOf = (m) => (m.pp != null && +m.pp < +m.p) ? +m.pp : +m.p;   // harga vendor (customer-shop.html:62)
const TAGRE = /\[#U=([\d.]+);K=([\d.]+);S=([\d.]+)\]\s?/;
const UID = (v, what) => { const s = String(v || ''); if (!/^[A-Za-z0-9_-]{1,128}$/.test(s)) throw new HttpsError('invalid-argument', (what || 'ID') + ' tidak sah.'); return s; };
const ID = (v, what) => { const s = String(v || ''); if (!/^[A-Za-z0-9_-]{6,128}$/.test(s)) throw new HttpsError('invalid-argument', (what || 'ID') + ' tidak sah.'); return s; };

/* 🍱 Set Combo Vendor (suis setCombo): item menu dengan cb = { idKomponen: bil } (2–6 keping, komponen bukan set).
   Harga Vendor set ≤ jumlah harga Vendor komponen (pelanggan tidak pernah bayar lebih). MARKUP MYRIDERKU = jumlah markup
   komponen (seperti dibeli berasingan) → bahagian MYRIDERKU tidak berkurang; diskaun ditanggung Vendor. Tiada Flash/Beli Beramai. */
function comboOf(menu, m) {
  const cb = m && m.cb; if (!cb || typeof cb !== 'object') return null;
  let pcs = 0, sumB = 0, mk = 0; const parts = [];
  for (const [cid, c0] of Object.entries(cb)) {
    const c = menu[cid], n = Math.round(Number(c0));
    if (!c || c.cb || c.on === false || c.st === 0 || !(n >= 1 && n <= 6)) return { bad: true };
    const b = r2((c.pp != null && +c.pp < +c.p) ? +c.pp : +c.p); if (!(b > 0)) return { bad: true };
    pcs += n; sumB += b * n; mk += vMarkup(b) * n; parts.push({ id: cid, n, st: c.st });
  }
  if (pcs < 2 || pcs > 6 || Object.keys(cb).length > 6) return { bad: true };
  return { bad: false, sumB: r2(sumB), mk: r2(mk), parts };
}

function priceCart(menu, items, opts) {
  opts = opts || {}; const now = opts.now || Date.now();
  const list = Object.values(items || {});
  if (!list.length || list.length > 40) throw new HttpsError('invalid-argument', 'Troli kosong atau terlalu besar.');
  let sub = 0, markup = 0; const out = {};
  list.forEach((it, i) => {
    const id = text(it && it.id, 40), q = Math.round(Number(it && it.q));
    const m = menu[id];
    if (!m || m.on === false || m.st === 0) throw new HttpsError('failed-precondition', 'Item tidak lagi tersedia. Sila semak semula troli.');
    const cbx = m.cb ? comboOf(menu, m) : null;
    if (cbx && (!opts.combo || cbx.bad || r2(baseOf(m)) > cbx.sumB)) throw new HttpsError('failed-precondition', 'Set "' + text(m.n, 40) + '" tidak lagi tersedia. Sila semak semula troli.');
    if (cbx && cbx.parts.some((x) => x.st > 0 && x.st < x.n * Math.round(Number(it && it.q)))) throw new HttpsError('failed-precondition', 'Stok komponen set berubah, sila semak semula pesanan.');
    if (!Number.isInteger(q) || q < 1 || q > (opts.maxQ || 50) || (!opts.noStock && m.st > 0 && q > m.st)) throw new HttpsError('failed-precondition', 'Stok berubah, sila semak semula pesanan.');
    const fs = opts.flash && !cbx ? activeFs(m, now) : null;   // ⚡ Flash Sale: hanya bila ciri AKTIF & dalam tempoh (kuota ditempah selepas ini)
    if (fs && q > fs.qty) throw new HttpsError('failed-precondition', 'Kuantiti melebihi had Flash Sale (' + fs.qty + ').');
    // 👥 Beli Beramai: harga beramai untuk item tawaran sahaja (bukan Flash); markup MYRIDERKU atas harga ASAL → tidak rugi.
    const dl = (!fs && !cbx && opts.deal && opts.deal.item === id) ? opts.deal : null;
    if (dl && q > dl.maxQ) throw new HttpsError('failed-precondition', 'Kuantiti melebihi had Beli Beramai (' + dl.maxQ + ').');
    const unit = r2(fs ? fs.p : dl ? dl.p : baseOf(m));
    if (!(unit > 0 && unit <= 5000)) throw new HttpsError('failed-precondition', 'Harga item tidak sah.');
    const mk = cbx ? cbx.mk : vMarkup(dl ? r2(baseOf(m)) : unit);
    sub += unit * q; markup += mk * q;
    out['i' + i] = Object.assign({ n: text(m.n, 60), q, p: unit, cp: r2(unit + mk), id }, fs ? { fs: fs.id, fq: fs.qty } : {}, dl ? { bb: dl.id, vp: r2(baseOf(m)) } : {}, cbx ? { cb: cbx.parts.map((x) => text((menu[x.id] || {}).n, 40) + (x.n > 1 ? ' ×' + x.n : '')).join(' + ').slice(0, 200) } : {});   // p = harga Vendor (diterima 100%), cp = harga jualan seunit kepada Customer
  });
  sub = r2(sub); markup = r2(markup);
  /* 🎟️ Baucar Kedai: diskaun % pada harga Vendor (bukan item Flash) bila jumlah asal ≥ belanja minimum.
     Markup MYRIDERKU KEKAL dikira atas harga asal → bahagian MYRIDERKU tidak berkurang; Vendor menanggung diskaun. */
  const vc = opts.voucher;
  if (vc && r2(sub + markup) >= r2(vc.min)) {
    let s2 = 0, save = 0;
    Object.values(out).forEach((x) => {
      if (!x.fs && !x.bb) {
        const mk = r2(x.cp - x.p), u2 = r2(x.p * (100 - vc.pct) / 100);
        if (u2 > 0) { save += (x.p - u2) * x.q; x.vp = x.p; x.p = u2; x.cp = r2(u2 + mk); }
      }
      s2 += x.p * x.q;
    });
    save = r2(save);
    if (save > 0) return { items: out, sub: r2(s2), markup, total: r2(r2(s2) + markup), vc: { code: vc.code, pct: vc.pct, save } };
  }
  return { items: out, sub, markup, total: r2(sub + markup) };
}

module.exports = (db, requireAuth, isAdmin, deps) => {
  deps = deps || {};
  const api = {};

  api.createMarketplaceOrder = async (req) => {
    const uid = requireAuth(req), d = req.data || {}, src = d.order || {};
    const vendorUid = UID(d.vendorUid, 'Kedai'), orderId = ID(d.orderId, 'ID pesanan'), delivery = d.delivery === true;
    const [shopS, vendS, menuS, custS] = await Promise.all(['vshops/' + vendorUid, 'vendors/' + vendorUid, 'vmenu/' + vendorUid, 'customers/' + uid].map((p) => db.ref(p).once('value')));
    const shop = shopS.val(), vendor = vendS.val() || {}, cust = custS.val() || {};
    if (!shop) throw new HttpsError('not-found', 'Kedai tidak ditemui.');
    // 🗓️ Pra-pesanan (jadual.js): kedai yang menerima pra-pesanan boleh dipesan untuk slot kemudian walaupun sedang tutup.
    // 🍱 Tempahan Pukal (katering.js): permintaan yang DITERIMA kedai → pra-pesanan bayar dahulu, item mesti sama.
    const pk = (d.pukal && deps.katering) ? await deps.katering.forOrder({ uid, vendorUid, id: d.pukal.id, items: src.items, at: d.sched && d.sched.at, pay: src.pay, voucher: d.voucher }) : null;
    const sched = pk || ((d.sched && deps.jadual) ? await deps.jadual.check({ shop, uid, at: d.sched.at, pay: src.pay }) : null);
    const sv = (d.servis && deps.servis && !pk && d.borong !== true) ? await deps.servis.forOrder({ vendorUid, items: src.items, pay: src.pay, voucher: d.voucher, sv: d.servis }) : null;   // 🛠️ Servis Rumah: harga tetap penyedia, tanpa penghantaran
    if (sv && delivery) throw new HttpsError('invalid-argument', 'Tempahan servis tidak melibatkan penghantaran.');
    const bo = (d.borong === true && deps.borong && !pk) ? await deps.borong.forOrder({ uid, vendorUid, items: src.items, pay: src.pay, voucher: d.voucher }) : null;   // 🏭 Pasar Borong: harga tier & MOQ (pelayan)
    if ((shop.open === false && !sched && !bo && !sv) || vendor.suspended === true || vendor.approved === false) throw new HttpsError('failed-precondition', 'Kedai tidak menerima pesanan sekarang.');
    { const w = require('./waktu').openNow(shop, Date.now(), (shop.jam && shop.jam.cu === true) ? (await db.ref('publicConfig/cutiUmum').once('value')).val() : null); if (!w.ok && !sched && !bo && !sv) throw new HttpsError('failed-precondition', w.why === 'rehat' ? 'Kedai sedang rehat sekejap. Cuba lagi selepas ' + new Date(w.hingga + 8 * 3600e3).toISOString().slice(11, 16) + '.' : w.why === 'cuti' ? (w.nota ? 'Kedai tutup sempena ' + w.nota + '.' : 'Kedai sedang bercuti hingga ' + w.hingga + '.') : 'Kedai di luar waktu berniaga sekarang.'); }   // ⏰ Waktu Berniaga & Cuti (waktu.js)
    if (cust.status === 'blocked') throw new HttpsError('permission-denied', 'Akaun disekat oleh Pasukan MYRIDERKU.');
    const flashOn = !!(deps.flash && await deps.flash.on());
    const comboOn = !!(deps.feat && await deps.feat.isOn('setCombo'));
    const vcIn = d.voucher ? await deps.voucher.resolve(vendorUid, d.voucher, uid) : null;   // 🎟️ Baucar Kedai (ralat jelas jika tidak sah)
    const bbIn = (d.bbr && deps.beramai && !sv && !bo && !d.pukal) ? await deps.beramai.resolve(d.bbr, uid, vendorUid) : null;   // 👥 Beli Beramai
    if (bbIn && vcIn) throw new HttpsError('failed-precondition', 'Harga Beli Beramai tidak boleh digabung dengan baucar.');
    const priced = sv ? priceCart(sv.menu, src.items, { flash: false, maxQ: sv.maxQ || 10, noStock: true }) : bo ? priceCart(bo.menu, src.items, { flash: false, maxQ: 10000, noStock: true }) : priceCart(menuS.val() || {}, src.items, pk ? { flash: false, maxQ: 1000, noStock: true } : { flash: flashOn, voucher: vcIn, deal: bbIn, combo: comboOn });
    if (!sv && !bo && deps.feat && await deps.feat.isOn('pilihanProduk')) require('./pilihan').pakai(menuS.val() || {}, priced.items, d.pilih);   // 🎨 saiz & warna (teks sahaja, harga tidak disentuh)
    if (bbIn && !Object.values(priced.items).some((x) => x.bb)) throw new HttpsError('failed-precondition', 'Item Beli Beramai tiada dalam troli.');
    if (vcIn && !priced.vc) throw new HttpsError('failed-precondition', 'Belanja minimum untuk baucar "' + vcIn.code + '" ialah RM' + vcIn.min.toFixed(2) + '.');
    const posIn = deps.pos ? await deps.pos.forOrder({ d, shop, pay: ['cash', 'online'].includes(src.pay) ? src.pay : null, delivery }) : null;   // 📦 Pos Vendor (kadar kedai, dikira pelayan)
    if (posIn && (sv || bo || pk || sched || d.kaunter === true || d.hadiah || d.sumbang)) throw new HttpsError('invalid-argument', 'Pos tidak boleh digabung dengan servis, borong, pukal, pra-pesanan atau hadiah.');
    if (src.total != null && Math.abs(Number(src.total) - priced.total - (posIn ? posIn.rm : 0)) > 0.011) throw new HttpsError('failed-precondition', 'Harga telah berubah. Sila semak semula troli.');
    // MYRIDERKU Affiliate — Product Affiliate: kadar ditetapkan Vendor bagi setiap produk (vmenu.aff, 1–30%),
    // disnapshot pada masa pesanan (perubahan kadar kemudian tidak menjejaskan pesanan ini). Harga pelanggan TIDAK berubah.
    let paff = null;
    const affCode = String(d.aff || '').trim().toUpperCase();
    if (/^[A-Z0-9]{4,20}$/.test(affCode)) {
      try {
        const affUid = (await db.ref('refCodes/' + affCode).once('value')).val();
        const ap = affUid ? (await db.ref('pembimbing/' + affUid).once('value')).val() : null;
        if (affUid && affUid !== vendorUid && ap && ap.status === 'active' && !(ap.hold && ap.hold.confirmedFraud)) {
          const menu = menuS.val() || {}, it = {}; let sen = 0;
          Object.entries(priced.items).forEach(([k, x]) => {
            const pct = Math.round(Number(menu[x.id] && menu[x.id].aff));
            if (pct >= 1 && pct <= 30) { const a = Math.round(x.p * 100 * x.q * pct / 100); if (a > 0) { it[k] = { id: x.id, pct, sen: a }; sen += a; } }
          });
          if (sen > 0) paff = { uid: affUid, code: affCode, sen, items: it, self: affUid === uid };
          if (paff && d.affVd && deps.affVid) { try { paff.vd = await deps.affVid.attachOrder(String(d.affVd), affCode, vendorUid); } catch (_) {} }
        }
      } catch (e) { console.error('paff', e.message); }
    }
    const pay = ['cash', 'online'].includes(src.pay) ? src.pay : null;
    if (!pay) throw new HttpsError('invalid-argument', 'Kaedah bayaran tidak sah.');
    // 🎁 E-baucar Hadiah: pesanan online biasa yang dibayar daripada baki baucar (pegangan dilepaskan seperti Billplz)
    const ebIn = (d.ebc && deps.ebaucar && !sv && !bo && !d.pukal) ? await deps.ebaucar.resolve(d.ebc, uid, vendorUid) : null;
    if (ebIn && pay !== 'online') throw new HttpsError('failed-precondition', 'Pilih bayaran online untuk menggunakan E-baucar.');
    await custGuard.beforeOrder(db, req, uid, pay);   // anti-akaun palsu: akaun sebenar + had tunai akaun baharu
    if (deps.sibuk && !sched) await deps.sibuk.semak(vendorUid, shop);   // 🚦 Had Pesanan Kedai: ditolak sebelum bayaran/stok/baucar ditempah
    const name = text(src.name, 60), phone = text(src.phone, 20);
    if (name.length < 2 || phone.replace(/\D/g, '').length < 9) throw new HttpsError('invalid-argument', 'Nama dan telefon diperlukan.');
    let fee = null, km = 0, addr = '', lat = null, lng = null, kmLaras = null;
    const nRiders = (pk && delivery) ? Math.min(5, Math.max(1, Math.round(+pk.pk.riders || 1))) : 1;
    const tag = String(src.notes || '').match(TAGRE);
    if (delivery) {
      lat = Number(src.lat); lng = Number(src.lng); addr = text(src.addr, 200); km = tag ? Number(tag[2]) : NaN;
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180 || !addr) throw new HttpsError('invalid-argument', 'Lokasi penghantaran tidak sah.');
      if (!(km > 0 && km <= 60)) throw new HttpsError('invalid-argument', 'Jarak penghantaran tidak sah.');
      const kv = GEO.kmSah(km, shop, { lat, lng }); km = kv.km; if (kv.laras) kmLaras = kv.laras;   // anti-manipulasi: jarak ≥ garis lurus kedai→pelanggan
      const kend = bo ? bo.vehicle : 'Motor', hadK = GEO.HAD[kend];
      if (km > hadK) throw new HttpsError('invalid-argument', 'Kedai ini lebih ' + hadK + ' km dari lokasi anda, terlalu jauh untuk Rider 🤍 Pilih Ambil Sendiri, atau Pos jika kedai menyediakannya.');
      if (deps.feat && await deps.feat.isOn('semakJarak')) await GEO.semakJalan({ km, a: shop, b: { lat, lng }, vehicle: bo ? bo.vehicle : 'Motor', upah: fin.deliveryFare, maks: hadK, HttpsError });   // 🛣️ jarak jalan disahkan server
      fee = fin.deliveryFare(km, bo ? bo.vehicle : 'Motor');   // borong: produk besar → tambang Kereta sedia ada
      if (tag && Math.abs(Number(tag[1]) - fee) > 0.011) throw new HttpsError('failed-precondition', 'Upah penghantaran telah berubah. Sila semak semula.');
      if (nRiders > 1) fee = r2(fee * nRiders);   // 🍱 pukal besar: setiap rider = satu penghantaran penuh (upah & formula biasa)
    }
    const hd = (deps.hadiah && (d.hadiah || d.sumbang)) ? await deps.hadiah.forOrder({ d, delivery, pay, lat, lng }) : null;   // 🎁 hadiah / 🤲 sumbangan
    const now = Date.now();
    const lock = await tx(db.ref('ratelimit/mk_' + uid), (last) => (last && now - Number(last) < 15000) ? undefined : now);
    if (!lock.committed) throw new HttpsError('resource-exhausted', 'Sila tunggu sebentar sebelum menghantar pesanan baharu.');
    const notes = (delivery ? '[HANTAR] ' : '[AMBIL SENDIRI] ') + `[#U=${delivery ? fee.toFixed(2) : '0.00'};K=${delivery ? km : 0};S=0.00] ` + text((pk ? '🍱 TEMPAHAN PUKAL ' + sched.label + ' · ' : '') + (sched && !pk ? '🗓️ PRA-PESANAN ' + sched.label + (sched.kind === 'berbuka' ? ' (berbuka)' : sched.kind === 'sahur' ? ' (sahur)' : '') + ' · ' : '') + String(src.notes || '').replace(TAGRE, '').replace(/^\[(HANTAR|AMBIL SENDIRI)\]\s*/, ''), 240);
    // ⏱️ Kredit Tepat Masa: potong MARKUP MYRIDERKU sahaja (maks 50% markup pesanan ini); harga Vendor & upah Rider tidak berubah
    const tmIn = (d.tmk && deps.kualiti && !sv && !bo && !pk) ? await deps.kualiti.credit(uid, d.tmk, priced.markup) : null;
    const od = {
      ref: 'KDI-' + orderId.slice(0, 4).toUpperCase(), createdAt: now, customerUid: uid, vendorUid,
      name, phone, phoneKey: phone.replace(/\D/g, '').replace(/^0/, '60'), items: priced.items,
      sub: priced.sub, markup: priced.markup, total: priced.total, pricingPolicy: 'vendor_full_price_plus_platform_markup_v1',
      status: 'baru', pay, notes, delivery, serverPriced: true, formula: fin.FORMULA_VERSION,
      escrow: 1,                                              // Escrow wallet (Pengasas, Dis 2026): penyelesaian tunai melalui wallet
    };
    if (tmIn) { od.markup = r2(od.markup - tmIn.off); od.total = r2(od.total - tmIn.off); od.tmk = { rm: tmIn.off }; }
    if (posIn) { od.pos = posIn; od.total = r2(od.total + posIn.rm); od.notes = text(od.notes.replace(/^\[AMBIL SENDIRI\] /, '[POS] ').replace(/(\[#U=[^\]]*\]\s?)/, '$1📦 POS ' + posIn.negeri + ' · '), 600); }   // caj pos 100% Vendor (entri ledger vendor_postage)
    if (delivery) Object.assign(od, { addr, lat, lng, km, fee, ...(kmLaras ? { kmLaras } : {}) });
    if (hd) { Object.assign(od, hd.hadiah ? { hadiah: hd.hadiah } : { sumbang: hd.sumbang }); if (hd.addr) od.addr = hd.addr; od.notes = text(od.notes.replace(/(\[#U=[^\]]*\]\s?)/, '$1' + hd.note), 600); }
    if (delivery && nRiders > 1) Object.assign(od, { riders: nRiders, feeEach: r2(fee / nRiders) });
    if (sched) od.sched = { at: sched.at, kind: sched.kind };
    if (d.tp === true && deps.feat && await deps.feat.isOn('tanpaPlastik')) od.tp = true;   // 🌱 Tanpa Plastik: tanda sahaja, harga tidak berubah
    if (!delivery && d.kaunter === true && !sched && !pk && !sv && !bo && deps.feat && await deps.feat.isOn('pesanKaunter')) { od.kaunter = true; od.notes = text(od.notes.replace(/(\[#U=[^\]]*\]\s?)/, '$1🧾 KAUNTER · '), 600); }   // 🧾 pelanggan di kedai (aliran Ambil Sendiri sedia ada)
    if (pk) Object.assign(od, { pukal: pk.pk, preOk: true, preOkAt: now });   // kedai sudah terima permintaan
    if (bo) Object.assign(od, { borong: { n: bo.n }, vehicle: bo.vehicle, notes: text(od.notes.replace(/(\[#U=[^\]]*\]\s?)/, '$1🏭 BORONG · '), 600) });
    if (sv) Object.assign(od, { servis: sv.sv, notes: text(od.notes.replace(/(\[#U=[^\]]*\]\s?)/, '$1' + (sv.sv.sewa ? '🎪 SEWA KENDURI ' : '🛠️ SERVIS RUMAH ') + sv.sv.label + ' · ' + sv.sv.alamat + ' · '), 600) });
    if (priced.vc) od.vc = priced.vc;
    if (deps.vip) { try { const vt = await deps.vip.tierOf(uid); if (vt && vt !== 'gangsa') od.vipT = vt; } catch (_) {} }   // 🎁 lencana VIP untuk kedai (paparan sahaja)   // paparan: kod, %, jumlah jimat (ditanggung Vendor)
    if (paff) od.paff = Object.assign({ code: paff.code, sen: paff.sen, items: paff.items }, paff.vd ? { vd: paff.vd } : {});   // paparan Vendor; pemilik komisen disimpan di paffOrders (pelayan sahaja)
    if (pay === 'online') Object.assign(od, K1.holdFields('kedai', od, now));   // bayar dahulu: Vendor terima selepas Pasukan Pengesahan sahkan bayaran
    const fsItems = flashOn ? Object.values(priced.items).filter((x) => x.fs).map((x) => ({ id: x.id, n: x.n, q: x.q, fs: x.fs, fsQty: x.fq })) : [];
    if (fsItems.length) await deps.flash.reserveOrder(vendorUid, orderId, fsItems);   // stok Flash habis → ditolak di sini
    if (priced.vc) {
      try { await deps.voucher.reserve(vendorUid, vcIn, orderId, uid); }
      catch (e) { if (fsItems.length) await deps.flash.releaseOrder(vendorUid, orderId, fsItems); throw e; }
    }
    if (tmIn) await deps.kualiti.useCredit(uid, tmIn.k, orderId, vendorUid);   // dipulangkan sendiri jika pesanan tidak wujud / batal
    if (ebIn) {
      const due = od.payment.amountDue;
      if (!(await deps.ebaucar.charge(ebIn.kod, orderId, vendorUid, due))) {
        if (fsItems.length) await deps.flash.releaseOrder(vendorUid, orderId, fsItems);
        if (priced.vc) await deps.voucher.release(vendorUid, priced.vc.code, orderId);
        throw new HttpsError('failed-precondition', 'Baki E-baucar RM' + ebIn.baki.toFixed(2) + ' tidak mencukupi untuk jumlah RM' + due.toFixed(2) + '. Kurangkan troli.');
      }
    }
    if (bbIn) {
      try { await deps.beramai.reserve(bbIn, uid, vendorUid, orderId); }
      catch (e) { if (fsItems.length) await deps.flash.releaseOrder(vendorUid, orderId, fsItems); throw e; }
    }
    if (pk) {
      try { await deps.katering.reserve(pk.pk.id, orderId); }
      catch (e) { if (priced.vc) await deps.voucher.release(vendorUid, priced.vc.code, orderId); throw e; }
    }
    const claim = await tx(db.ref('vorders/' + vendorUid + '/' + orderId), (cur) => (cur !== null ? undefined : od));
    if (!claim.committed) {
      const ex = claim.snapshot.val();
      if (priced.vc && !(ex && ex.customerUid === uid)) await deps.voucher.release(vendorUid, priced.vc.code, orderId);
      if (fsItems.length && !(ex && ex.customerUid === uid)) await deps.flash.releaseOrder(vendorUid, orderId, fsItems);
      if (pk && !(ex && ex.customerUid === uid)) await deps.katering.release(pk.pk.id, orderId);
      if (bbIn && !(ex && ex.customerUid === uid)) await deps.beramai.release(bbIn, uid, orderId);
      if (ebIn && !(ex && ex.customerUid === uid)) await deps.ebaucar.uncharge(ebIn.kod, orderId);
      if (ex && ex.customerUid === uid) return { ok: true, orderId, ref: ex.ref, total: ex.total, fee: ex.fee || 0, duplicate: true }; // cuba semula yang selamat
      throw new HttpsError('already-exists', 'ID pesanan telah digunakan.');
    }
    await db.ref('mkIndex/' + orderId).set({ vendorUid, customerUid: uid, at: now });
    if (hd && deps.hadiah) await deps.hadiah.noteOrder(orderId, od);
    if (sched) await deps.jadual.indexOrder(orderId, vendorUid, sched.at);
    if (deps.troli) deps.troli.clear(uid, vendorUid).catch(() => {});   // troli tertinggal: pesanan dibuat → tiada peringatan
    if (deps.cabutan && d.cab) await deps.cabutan.noteAff(orderId, d.cab, vendorUid, uid);   // 🎁 Cabutan Affiliate: rekod pautan sahaja (tiada kesan kewangan)
    if (paff) await db.ref('paffOrders/' + orderId).set({ uid: paff.uid, code: paff.code, sen: paff.sen, vendorUid, self: paff.self || null, vd: paff.vd || null, at: now });
    await custGuard.record(db, uid, orderId, 'm', pay, vendorUid);
    /* 🪙 Beli Guna Baki: selepas pesanan wujud. Harga, markup & bahagian Vendor tidak berubah — hanya amaun perlu dibayar berkurang. */
    if (d.gunaBaki === true && od.payHold && deps.baki && !ebIn && !sv && !bo && !pk && !hd) {
      const due = od.payment.amountDue;
      let kredit = 0;
      try { kredit = await deps.baki.guna(uid, vendorUid, orderId, due); } catch (e) { console.error('gunaBaki', orderId, e.message); }
      if (kredit > 0) {
        let set = false;
        await tx(db.ref('vorders/' + vendorUid + '/' + orderId), (o) => {
          set = false;
          if (o === null) return null;
          if (!o.payHold || o.paymentStatus === 'paid' || o.kredit || !o.payment || o.payment.amountDue !== due) return;
          o.kredit = kredit; o.payment = Object.assign({}, o.payment, { amountDue: r2(due - kredit) }); set = true; return o;
        });
        if (!set) await deps.baki.lepas(uid, vendorUid, orderId);
        else {
          od.kredit = kredit; od.payment.amountDue = r2(due - kredit);
          if (od.payment.amountDue <= 0) {
            const rel = await deps.baki.release(orderId, vendorUid);
            if (rel && rel.out === 'ok') return { ok: true, orderId, ref: od.ref, total: od.total, fee: od.fee || 0, kredit, payment: { status: 'verified_kredit', amountDue: 0 } };
          }
        }
      }
    }
    if (od.payHold && ebIn) {
      const rel = await deps.ebaucar.release(orderId, vendorUid);
      if (rel && rel.out === 'ok') { await deps.ebaucar.paid(ebIn.kod, orderId, od.payment.amountDue); return { ok: true, orderId, ref: od.ref, total: od.total, fee: od.fee || 0, ebaucar: true, payment: { status: 'verified_ebaucar', amountDue: od.payment.amountDue } }; }
    }
    if (od.payHold) {
      await db.ref('payQueue/' + orderId).set({ kind: 'kedai', vendorUid, at: now, payBy: od.payment.payBy });
      return { ok: true, orderId, ref: od.ref, total: od.total, fee: od.fee || 0, ...(od.kredit ? { kredit: od.kredit } : {}), payment: { status: od.payment.status, amountDue: od.payment.amountDue, payBy: od.payment.payBy } };
    }
    return { ok: true, orderId, ref: od.ref, total: od.total, fee: od.fee || 0 };
  };

  api.cancelMarketplaceOrder = async (req) => {
    const uid = requireAuth(req), d = req.data || {};
    const vendorUid = UID(d.vendorUid, 'Kedai'), orderId = ID(d.orderId, 'ID pesanan');
    let out = 'not-found', items = null, vcCode = null, pkId = null;
    await tx(db.ref('vorders/' + vendorUid + '/' + orderId), (o) => {
      if (o === null) return o;
      if (o.customerUid !== uid && !isAdmin(req)) { out = 'forbidden'; return; }
      if (o.status !== 'baru') { out = 'too-late'; return; }
      if (o.sched && o.preOk && !isAdmin(req) && Date.now() > Number(o.sched.at) - (o.pukal ? require('./katering').LOCK_MS : require('./jadual').PRE_LOCK_MS)) { out = o.pukal ? 'pk-lock' : 'pre-lock'; return; }   // kedai sudah sahkan & mula sedia
      items = o.items; vcCode = o.vc && o.vc.code; pkId = o.pukal && o.pukal.id; o.status = 'batal'; o.reason = 'Dibatalkan pelanggan'; o.t = Object.assign({}, o.t || {}, { batal: Date.now() }); out = 'ok'; return o;
    });
    const msg = { 'not-found': 'Pesanan tidak ditemui.', forbidden: 'Pesanan ini bukan milik anda.', 'too-late': 'Kedai sudah memproses pesanan ini. Hubungi kedai.', 'pk-lock': 'Tempahan pukal tidak boleh dibatalkan dalam tempoh 24 jam sebelum majlis. Sila hubungi kedai melalui Chat.', 'pre-lock': 'Kedai sudah mengesahkan pra-pesanan ini dan mula menyediakan. Pembatalan kurang 2 jam sebelum slot perlu melalui kedai (Chat kedai).' };
    if (out !== 'ok') throw new HttpsError('failed-precondition', msg[out]);
    if (deps.voucher && vcCode) await deps.voucher.release(vendorUid, vcCode, orderId);
    if (pkId && deps.katering) await deps.katering.orderCancelled(pkId);
    if (deps.flash && items) await deps.flash.releaseOrder(vendorUid, orderId, Object.values(items).filter((x) => x && x.fs).map((x) => ({ id: x.id, fs: x.fs })));
    return { ok: true, orderId, status: 'batal' };
  };

  api.riderSaveProof = async (req) => {
    const uid = requireAuth(req), d = req.data || {};
    const orderId = ID(d.orderId, 'ID pesanan'), kind = String(d.kind || '');
    const img = String(d.image || d.data || '');
    if (!['pickup', 'drop'].includes(kind)) throw new HttpsError('invalid-argument', 'Jenis bukti tidak sah.');
    if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > 400000) throw new HttpsError('invalid-argument', 'Gambar tidak sah atau terlalu besar (maks ~300KB).');
    const o = (await db.ref('orders/' + orderId).once('value')).val();
    if (!o) throw new HttpsError('not-found', 'Pesanan tidak ditemui.');
    if (o.riderUid !== uid) throw new HttpsError('permission-denied', 'Pesanan ini bukan milik anda.');
    const okStatus = kind === 'pickup' ? o.status === 'diterima' : o.status === 'diambil';
    if (!okStatus) throw new HttpsError('failed-precondition', kind === 'pickup' ? 'Bukti ambil hanya sebelum barang diambil.' : 'Bukti hantar hanya semasa penghantaran.');
    const up = {};
    up[(kind === 'pickup' ? 'proofsP/' : 'proofs/') + orderId] = img;
    up['orders/' + orderId + '/' + (kind === 'pickup' ? 'pickPhoto' : 'dropPhoto')] = Date.now();
    await db.ref().update(up);
    return { ok: true, orderId, kind };
  };

  api.riderPublishLocation = async (req) => {
    const uid = requireAuth(req), d = req.data || {};
    const orderId = ID(d.orderId, 'ID pesanan'), loc = d.loc || {};
    const lat = Number(loc.lat), lng = Number(loc.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) throw new HttpsError('invalid-argument', 'Lokasi tidak sah.');
    const [oS, iS] = await Promise.all([db.ref('orders/' + orderId).once('value'), db.ref('mkIndex/' + orderId).once('value')]);
    const o = oS.val(), ix = iS.val();
    if (!o || o.riderUid !== uid) throw new HttpsError('permission-denied', 'Pesanan ini bukan milik anda.');
    if (!['diterima', 'diambil'].includes(o.status)) throw new HttpsError('failed-precondition', 'Pesanan tidak aktif.');
    if (!ix) return { ok: true, vendor: false };            // bukan pesanan marketplace — tiada Vendor untuk dimaklumkan
    await db.ref('vorders/' + ix.vendorUid + '/' + orderId).update({
      riderUid: uid, riderName: text(o.riderName, 80), riderPhone: text(o.riderPhone, 24), riderPlate: text(o.riderPlate, 24), ...(o.riderKend ? { riderKend: text(o.riderKend, 20) } : {}),
      riderStatus: o.status, riderLoc: { lat: +lat.toFixed(6), lng: +lng.toFixed(6), t: Date.now() },
    });
    return { ok: true, vendor: true };
  };

  /** Dipanggil oleh updateVendorOrderStatus selepas 'accept': cipta pesanan penghantaran di pelayan (ganti tulisan terus klien). */
  api.createDeliveryForMarketplace = async (vendorUid, orderId) => {
    const [vo, shop] = await Promise.all([db.ref('vorders/' + vendorUid + '/' + orderId).once('value'), db.ref('vshops/' + vendorUid).once('value')]);
    const o = vo.val(), sh = shop.val();
    if (!o || o.delivery !== true || !sh || sh.lat == null || o.lat == null) return { created: false };
    const cfg = Number((await db.ref('publicConfig/walletMinCash').once('value')).val()) || 0;
    const cash = o.pay === 'cash', productTotal = r2(o.total + (o.small || 0));
    const veh = o.borong && o.vehicle === 'Kereta' ? 'Kereta' : 'Motor';   // 🏭 borong: kenderaan ditetapkan semasa pesanan (tambang sedia ada)
    const fare = fin.deliveryFare(o.km, veh);
    const parts = (o.pay !== 'cash' && +o.riders > 1) ? Math.min(5, Math.round(+o.riders)) : 1;   // 🍱 pukal: beberapa rider (bayar online sahaja)
    const order = {
      ref: 'RKB-' + orderId.slice(0, 4).toUpperCase(), createdAt: Date.now(), status: 'baru', customerUid: o.customerUid,
      mkItems: Object.values(o.items || {}).slice(0, 40).map((x) => ({ n: text(x.n, 60), q: +x.q || 0, ...(x.pl ? { pl: text(x.pl, 300) } : {}) })),   // 🧾 senarai barang untuk Rider (nama & bilangan sahaja, TIADA harga)
      service: o.borong ? 'Bungkusan / Pos' : 'Tapau Makanan', vehicle: veh, marketplace: Object.assign({ vendorUid, ref: o.ref }, parts > 1 ? { oid: orderId, part: 1, parts } : {}),
      pick: { lat: +sh.lat, lng: +sh.lng, addr: text(sh.name + (sh.addr ? ', ' + sh.addr : ''), 200) },
      drop: { lat: +o.lat, lng: +o.lng, addr: text(o.addr, 200) },
      notes: text('Ambil pesanan kedai ' + sh.name + ' #' + o.ref + (cash ? ' (KUTIP TUNAI RM' + r2(productTotal + fare).toFixed(2) + ': produk RM' + productTotal.toFixed(2) + ' + upah RM' + fare.toFixed(2) + ')' : ' (sudah dibayar online, tiada kutipan)'), 600),
      name: text(o.name, 60), km: o.km, rain: false, rainFee: 0, fare, tip: 0, price: fare, pay: o.pay,
      itemEst: cash ? productTotal : 0,
      ...(o.hadiah ? { hadiah: { dari: o.hadiah.dari || '', ucapan: o.hadiah.ucapan || '', kejut: o.hadiah.kejut === true } } : {}), ...(o.sumbang ? { sumbang: { nama: o.sumbang.nama } } : {}),
      // Escrow: Rider wajib ada & dikunci SEKURANG-KURANGNYA jumlah dibayar pelanggan (produk + upah), dan ≥ paras minimum.
      need: cash ? (o.escrow === 1 ? Math.max(r2(productTotal + fare), cfg) : r2(cfg + productTotal)) : 0,
      ...(cash && o.escrow === 1 ? { escrow: 1, vendorSub: r2(o.sub), mkShare: r2((+o.markup || 0) + (+o.small || 0)) } : {}),
      split: fin.splitDelivery({ fare, eligibleMentor: false }).rm, formula: fin.FORMULA_VERSION,
    };
    const fc = (await db.ref('settings/finance').once('value')).val() || {};
    const newFormula = !!fc.formulaStart && Date.now() >= Number(fc.formulaStart);
    order.riderPay = newFormula ? order.split.rider : r2(fare * 0.8);   // formula baharu hanya selepas formulaStart
    order.formula = newFormula ? fin.FORMULA_VERSION : 'legacy-80';
    if (!newFormula) delete order.split;
    const claim = await tx(db.ref('orders/' + orderId), (cur) => (cur !== null ? undefined : order));
    const rcv = o.hadiah ? { recv: o.hadiah.nama, recvPhone: o.hadiah.tel } : o.sumbang ? { recv: o.sumbang.nama, recvPhone: (((await db.ref('sumbangP/' + o.sumbang.id + '/tel').once('value')).val()) || '') } : {};
    if (claim.committed) await db.ref('orderContacts/' + orderId).set(Object.assign({ customerUid: o.customerUid, phone: o.phone, phoneKey: o.phoneKey || '' }, rcv));
    const ids = claim.committed ? [orderId] : [];
    if (claim.committed && parts > 1) {
      for (let n = 2; n <= parts; n++) {
        const pid = orderId + '_' + n, po = JSON.parse(JSON.stringify(order));
        po.ref = order.ref + '-' + n; po.marketplace.part = n;
        po.notes = text('Bahagian ' + n + '/' + parts + ' · ' + order.notes, 600);
        const c2 = await tx(db.ref('orders/' + pid), (cur) => (cur !== null ? undefined : po));
        if (c2.committed) { ids.push(pid); await db.ref('orderContacts/' + pid).set(Object.assign({ customerUid: o.customerUid, phone: o.phone, phoneKey: o.phoneKey || '' }, rcv)); }
      }
      await db.ref('orders/' + orderId + '/notes').set(text('Bahagian 1/' + parts + ' · ' + order.notes, 600));
    }
    return { created: claim.committed, ids };
  };

  return api;
};
module.exports.priceCart = priceCart;
module.exports.vMarkup = vMarkup;
module.exports.vPrice = vPrice;
module.exports.comboOf = comboOf;
