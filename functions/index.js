/* MYRIDERKU — backend V93 (Firebase Cloud Functions Gen 2, asia-southeast1, Node 20).
   Asas: calon V92 (= staging-v89-1 + pembaikan transaksi null-first + callable Customer).
   V93 menambah:
     - 4 callable yang dipanggil halaman LIVE tetapi hilang daripada GitHub (marketplace.js).
     - Formula kewangan rasmi Pengasas + ledger idempotent (lib/finance.js, lib/ledger.js, settle.js).
       DIKAWAL: tiada perubahan wang/riderPay sehingga Admin menetapkan settings/finance.formulaStart.
     - Penghantaran automatik kepada Rider terdekat (dispatch.js).
     - Universal Program Pembimbing (pembimbing.js).
     - Pembayaran Billplz fail-closed, topup, pengeluaran, rekonsiliasi (payments.js).
   Formula LIVE asal (riderPay 80%) kekal untuk pesanan sebelum formulaStart. */
const { tx } = require('./lib/tx'); const txn = tx;
const { onCall, onRequest, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret, defineString, defineBoolean } = require("firebase-functions/params");
const crypto = require("crypto");
const { initializeApp, getApps } = require("firebase-admin/app");
const { getDatabase, ServerValue } = require("firebase-admin/database");
const { getAuth } = require("firebase-admin/auth");

if (!getApps().length) initializeApp();   // Vercel: aplikasi sudah dimulakan oleh pembungkus (kunci service account daripada env)
const REGION = "asia-southeast1";
const ADMIN_EMAIL = "mnhzuan@gmail.com";
const db = getDatabase();
const WA_ACCESS_TOKEN = defineSecret("WA_ACCESS_TOKEN");
const WA_PHONE_NUMBER_ID = defineSecret("WA_PHONE_NUMBER_ID");
const WA_VERIFY_TOKEN = defineSecret("WA_VERIFY_TOKEN");
const WA_OTP_PEPPER = defineSecret("WA_OTP_PEPPER");
const fin = require("./lib/finance");
const K1 = require("./k1pay");
const { canSee, dalamHad, HAD_KM } = require("./dispatch");

function requireAuth(req) {
  if (!req.auth) throw new HttpsError("unauthenticated", "Sila log masuk.");
  return req.auth.uid;
}
function isAdmin(req) {
  return !!req.auth &&
    String(req.auth.token.email || "").toLowerCase() === ADMIN_EMAIL &&
    req.auth.token.email_verified === true;
}
function money(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > 100000) {
    throw new HttpsError("invalid-argument", "Nilai wang tidak sah.");
  }
  return Math.round(n * 100) / 100;
}
function cleanId(v) {
  const s = String(v || "");
  if (!/^[A-Za-z0-9_-]{6,100}$/.test(s)) {
    throw new HttpsError("invalid-argument", "ID pesanan tidak sah.");
  }
  return s;
}

/**
 * Atomically claims a new order and reserves COD wallet funds.
 * Client must NOT write orders/{id}, riders/{uid}/walletReserved,
 * or wallet fields directly after this endpoint is integrated.
 */
exports.acceptOrder = onCall({ region: REGION }, async (req) => {
  const uid = requireAuth(req);
  const orderId = cleanId(req.data && req.data.orderId);
  const messages = {
    "not-found": "Pesanan atau akaun Rider tidak ditemui.",
    "self-order": "Anda tidak boleh menerima pesanan yang dibuat oleh akaun anda sendiri.",
    "rider-ineligible": "Akaun Rider belum diluluskan, digantung atau tidak online.",
    "already-claimed": "Pesanan telah diambil atau tidak lagi tersedia.",
    "wallet-insufficient": "Baki Wallet tersedia tidak mencukupi untuk COD.",
    "unpaid": "Bayaran pesanan ini belum disahkan oleh Pasukan Pengesahan.",
    "not-offered": "Pesanan ini sedang ditawarkan kepada Rider terdekat. Cuba lagi dalam 1 minit.",
    "vehicle": "Pesanan ini memerlukan Kereta. Hanya pemandu Kereta yang disahkan boleh menerimanya.",
    "lesen": "Lesen memandu anda sudah tamat tempoh. Perbaharui lesen dan hubungi Pasukan Sokongan MYRIDERKU, ya 🤍",
    "penuh": "Anda sudah ada 2 job aktif. Selesaikan satu dahulu sebelum menerima job baharu.",
    "jauh": "Pesanan ini lebih " + HAD_KM + " km dari lokasi anda. Hidupkan lokasi dan pilih pesanan berdekatan supaya pelanggan tidak menunggu lama 🤍"
  };
  const fail = (k) => { throw new HttpsError("failed-precondition", messages[k] || "Pesanan tidak dapat diterima."); };
  /* FASA 1 Rider OS (diluluskan Pengasas): transaksi SEMPIT. Dahulu satu transaksi pada akar (/) memuat turun SELURUH RTDB
     setiap kali Rider menerima pesanan. Kini hanya riders/{uid} (tempahan baki COD) dan orders/{id} (tuntutan) disentuh.
     Peraturan sama: Rider lulus/tidak digantung/online, pesanan 'baru' tanpa Rider, bayaran disahkan, hak tawaran (dispatch),
     baki COD tersedia ≥ need. Dua Rider serentak: transaksi orders/{id} memastikan hanya seorang berjaya; tempahan baki
     Rider yang kalah dilepaskan semula. Formula/medan wallet tidak berubah (walletReserved sahaja, seperti sebelum ini). */
  const orderRef = db.ref("orders/" + orderId), riderRef = db.ref("riders/" + uid);
  /* Bacaan sahaja (tiada tulisan), jadi selamat diulang: sambungan pangkalan data kadangkala terputus seketika dan Rider melihat "Ralat dalaman". */
  let awal = null;
  for (let n = 0; !awal; n++) {
    try { awal = await Promise.all([orderRef.once("value"), riderRef.once("value"), db.ref("dispatch/" + orderId).once("value")]); }
    catch (e) {
      console.error("acceptOrder baca", n, e && e.message);
      if (n >= 2) throw new HttpsError("unavailable", "Sambungan tersekat sekejap. Pesanan belum diambil dan wallet anda tidak disentuh. Cuba tekan Terima sekali lagi.");
      await new Promise((ok) => setTimeout(ok, 250 * (n + 1)));
    }
  }
  const [o0, r0, d0] = awal.map((x) => x.val());
  if (!o0 || !r0) fail("not-found");
  if (r0.approved !== true || r0.suspended === true || r0.online !== true) fail("rider-ineligible");
  if (o0.status !== "baru" || o0.riderUid) fail("already-claimed");
  /* Pesanan akaun sendiri: disekat, kecuali suis pesananSendiri HIDUP (keputusan Pengasas). Kiraan wang sama seperti pesanan lain;
     tidak dikira dalam ranking, Mata Prestasi atau mata VIP, dan tiada tuntutan / laporan "belum terima" terhadap diri sendiri. */
  if (o0.customerUid && o0.customerUid === uid && !(await feat.isOn("pesananSendiri"))) fail("self-order");
  if (o0.payHold) fail("unpaid");
  if (!canSee(d0, uid, Date.now())) fail("not-offered");
  if (await feat.isOn("hadJarakRider") && !dalamHad(o0, r0)) fail("jauh");   /* 📏 had jarak Rider 15 km (suis hadJarakRider) */
  if (o0.vehicle === "Kereta" && await feat.isOn("kenderaanKereta") && (await db.ref("kenderaan/" + uid).get()).val() !== "Kereta") fail("vehicle");   /* 🚗 job Kereta: pemandu Kereta disahkan sahaja */
  const kend = await feat.isOn("garajSaya") ? await garaj.terima(uid, o0.vehicle) : null; if (kend && kend.err) fail(kend.err);   /* 🚘 Garaj Saya: kenderaan & plat yang sedang digunakan */
  if (await feat.isOn("hantarBerkumpulan") && await require("./kumpul").penuh(db, uid)) fail("penuh");   /* 🧺 maks 2 job aktif (adil kepada pelanggan) */
  const need = o0.pay === "cash" ? money(o0.need || 0) : 0;

  // 1) Tempah baki COD pada rekod Rider sahaja. Pesanan tunai: baki tersedia mesti ≥ need walaupun need = 0
  //    (Rider berbaki negatif — berhutang caj platform — tidak boleh ambil job tunai; job online masih dibenarkan).
  if (o0.pay === "cash") {
    let res = "not-found";
    await tx(riderRef, (r) => {
      if (!r) { res = "not-found"; return r; }   // null → pelayan menghantar nilai sebenar & transaksi diulang
      if (r.approved !== true || r.suspended === true || r.online !== true) { res = "rider-ineligible"; return; }
      const held = money(r.walletReserved || 0);
      if (Math.round((Number(r.wallet) || 0) * 100) / 100 - held < need) { res = "wallet-insufficient"; return; }
      if (need <= 0) { res = "ok"; return; }                 // tiada tempahan baki; semakan sahaja
      r.walletReserved = Math.round((held + need) * 100) / 100; res = "ok"; return r;
    });
    if (res !== "ok") fail(res);
  }
  const release = async () => {
    if (need <= 0) return;
    await tx(riderRef.child("walletReserved"), (h) => Math.max(0, Math.round((money(h || 0) - need) * 100) / 100))
      .catch((e) => console.error("acceptOrder release", orderId, uid, e));
  };

  // 2) Tuntut pesanan (hanya orders/{id})
  let outcome = "not-found";
  try {
    await tx(orderRef, (order) => {
      if (!order) { outcome = "not-found"; return order; }   // null → nilai sebenar daripada pelayan
      if (order.status !== "baru" || order.riderUid) { outcome = "already-claimed"; return; }
      if (order.payHold) { outcome = "unpaid"; return; }
      if ((order.pay === "cash" ? money(order.need || 0) : 0) !== need) { outcome = "already-claimed"; return; }   // pesanan berubah: cuba semula
      const now = Date.now();
      order.status = "diterima";
      order.riderUid = uid;
      order.riderName = String(r0.name || "").slice(0, 80);
      order.riderPhone = String(r0.phone || "").slice(0, 24);
      order.riderPlate = String(kend ? kend.plate : r0.plate || "").slice(0, 24); if (kend) order.riderKend = kend.j;
      order.t = Object.assign({}, order.t || {}, { diterima: now });
      if (need > 0) {
        order.walletReservedBy = uid;
        order.walletReservedAmount = need;
        order.walletReservationReleased = false;
      }
      outcome = "accepted";
      return order;
    });
  } catch (e) { await release(); throw e; }
  if (outcome !== "accepted") { await release(); fail(outcome); }
  dispatchApi.clearOffers(orderId).catch((e) => console.error("clearOffers", orderId, e));
  return { ok: true, orderId, status: "diterima" };
});

/** Idempotently releases the COD reservation when an order is cancelled/closed. */
exports.releaseCodReservation = onCall({ region: REGION }, async (req) => {
  const uid = requireAuth(req);
  const orderId = cleanId(req.data && req.data.orderId);
  let outcome = "not-found";
  const tx = await db.ref("/").transaction((root) => {
    if (!root) return root;
    const order = root.orders && root.orders[orderId];
    if (!order) { outcome = "not-found"; return; }
    if (order.riderUid !== uid && !isAdmin(req)) {
      outcome = "forbidden"; return;
    }
    if (order.pay !== "cash" || !order.walletReservedBy || order.walletReservationReleased) {
      outcome = "nothing-to-release"; return root;
    }
    const rider = root.riders && root.riders[order.walletReservedBy];
    if (!rider) { outcome = "rider-not-found"; return; }
    const amount = money(order.walletReservedAmount || order.need || 0);
    const held = money(rider.walletReserved || 0);
    rider.walletReserved = Math.max(0, Math.round((held - amount) * 100) / 100);
    order.walletReservationReleased = true;
    order.walletReservationReleasedAt = Date.now();
    root.riders[order.walletReservedBy] = rider;
    root.orders[orderId] = order;
    outcome = "released";
    return root;
  });
  if (!tx.committed && outcome !== "nothing-to-release") {
    const messages = {
      "not-found": "Pesanan tidak ditemui.",
      "forbidden": "Tidak dibenarkan.",
      "rider-not-found": "Rekod Rider tidak ditemui."
    };
    throw new HttpsError("failed-precondition", messages[outcome] || "Tidak dapat melepaskan tempahan Wallet.");
  }
  return { ok: true, released: outcome === "released" };
});

/**
 * Vendor-only status transition. Keeps global orders and vorders mirror in sync.
 * Actions: accept, reject, check (sahkan item satu persatu), ready, complete, cancel.
 * Aliran (keputusan Pengasas): Terima → sahkan SETIAP item → Siap → Rider ambil (hanya selepas Siap) → Diserah.
 * Batal oleh kedai dibenarkan sebelum Rider mengambil barang sahaja; jika Rider sudah menerima tugasan, pesanan
 * penghantaran turut dibatalkan dan tempahan Wallet COD Rider dilepaskan (atomik). Selepas diambil: tidak boleh batal.
 */
exports.updateVendorOrderStatus = onCall({ region: REGION }, async (req) => {
  const uid = requireAuth(req);
  const orderId = cleanId(req.data && req.data.orderId);
  const action = String(req.data && req.data.action || "");
  const prep = Math.max(0, Math.min(240, Math.round(Number(req.data && req.data.prepMinutes) || 0)));
  const siapPada0 = Date.now() + prep * 60000;
  const reason = String(req.data && req.data.reason || "").trim().slice(0, 120);
  const transitions = {
    accept: [["baru"], "diterima"],
    reject: [["baru"], "ditolak"],
    ready: [["diterima"], "siap"],
    complete: [["siap"], "selesai"],
    cancel: [["baru", "diterima", "siap"], "batal"]
  };
  const PICKED = ["diambil", "selesai"];
  const ownsDel = (o) => !!o && ((o.marketplace && o.marketplace.vendorUid === uid) || o.vendorUid === uid);   // format V93 & format lama
  const PAID_MSG = "Pelanggan sudah membayar dalam talian. Pembatalan selepas pesanan diterima perlu diuruskan oleh Pasukan MYRIDERKU (pemulangan wang).";
  const vref = db.ref("vorders/" + uid + "/" + orderId);

  /* --- Sahkan item satu persatu (hanya semasa disediakan) --- */
  if (action === "check") {
    const idx = String(req.data && req.data.item || ""), on = !(req.data && req.data.on === false);
    if (!/^i\d{1,2}$/.test(idx)) throw new HttpsError("invalid-argument", "Item tidak sah.");
    let out = "not-owned", prog = null;
    await txn(vref, (o) => {
      if (o === null) { out = "not-owned"; return o; }
      if (o.status !== "diterima") { out = "bad-state"; return; }
      if (!o.items || !o.items[idx]) { out = "no-item"; return; }
      o.chk = Object.assign({}, o.chk || {}); if (on) o.chk[idx] = Date.now(); else delete o.chk[idx];
      const keys = Object.keys(o.items); prog = { done: keys.filter((k) => o.chk[k]).length, total: keys.length };
      out = "ok"; return o;
    });
    if (out !== "ok") throw new HttpsError("failed-precondition", { "not-owned": "Pesanan ini bukan milik kedai anda.", "bad-state": "Item hanya boleh disahkan semasa pesanan sedang disediakan.", "no-item": "Item tidak ditemui dalam pesanan." }[out] || "Gagal.");
    const del = await db.ref("orders/" + orderId).once("value");
    if (ownsDel(del.val())) { await db.ref("orders/" + orderId + "/vendorCheck").set(prog); await syncParts(uid, orderId, { vendorCheck: prog }, false); }
    return { ok: true, orderId, action, check: prog };
  }
  if (!transitions[action]) throw new HttpsError("invalid-argument", "Tindakan Vendor tidak sah.");
  const [allowed, next] = transitions[action];
  const timeKey = ({ accept: "diterima", reject: "ditolak", ready: "siap", complete: "selesai", cancel: "batal" })[action];
  const delSnap = await db.ref("orders/" + orderId).once("value");
  const delivery0 = delSnap.val();

  /* --- Diserah: pesanan penghantaran hanya selepas Rider mengambil barang --- */
  if (action === "complete" && ownsDel(delivery0) && !PICKED.includes(delivery0.status)) {
    throw new HttpsError("failed-precondition", delivery0.riderUid ? "Tunggu Rider tekan \"Ambil barang\" semasa menerima pesanan di kedai anda." : "Pesanan ini belum ada Rider. Tunggu Rider datang mengambil barang.");
  }

  let outcome = "not-owned", snapshot = null;
  /* --- Batal selepas diterima dengan pesanan penghantaran wujud: atomik merentas vorders, orders & wallet Rider --- */
  if (action === "cancel" && ownsDel(delivery0)) {
    const t = await db.ref("/").transaction((root) => {
      if (root === null) return root;
      outcome = "not-owned"; snapshot = null;
      const vo = root.vorders && root.vorders[uid] && root.vorders[uid][orderId];
      const od = root.orders && root.orders[orderId];
      if (!vo || !od) { outcome = "not-owned"; return; }
      if (!allowed.includes(String(vo.status))) { outcome = "bad-transition"; return; }
      if (PICKED.includes(od.status)) { outcome = "picked"; return; }
      if (vo.status !== "baru" && vo.paymentStatus === "paid") { outcome = "paid"; return; }   // tiada polisi refund automatik — Admin uruskan
      const now = Date.now();
      vo.status = "batal"; vo.reason = reason || "Dibatalkan kedai"; vo.stk = false; vo.t = Object.assign({}, vo.t || {}, { batal: now });
      if (od.status !== "batal") {
        od.status = "batal"; od.vendorStatus = "batal"; od.cancelledBy = "vendor"; od.reason = "Dibatalkan kedai: " + (reason || "tiada sebab");
        od.t = Object.assign({}, od.t || {}, { batal: now });
        if (od.pay === "cash" && od.walletReservedBy && !od.walletReservationReleased) {   // lepaskan tempahan COD (sama seperti releaseCodReservation)
          const rider = root.riders && root.riders[od.walletReservedBy];
          if (rider) {
            const amount = money(od.walletReservedAmount || od.need || 0), held = money(rider.walletReserved || 0);
            rider.walletReserved = Math.max(0, Math.round((held - amount) * 100) / 100);
            root.riders[od.walletReservedBy] = rider;
          }
          od.walletReservationReleased = true; od.walletReservationReleasedAt = now;
        }
      }
      root.vorders[uid][orderId] = vo; root.orders[orderId] = od;
      snapshot = vo; outcome = "updated"; return root;
    });
    if (!t.committed || outcome !== "updated") {
      throw new HttpsError("failed-precondition", { "not-owned": "Pesanan ini bukan milik kedai anda.", "bad-transition": "Status pesanan telah berubah atau tindakan tidak dibenarkan.", picked: "Rider sudah mengambil barang. Pesanan tidak boleh dibatalkan lagi — hubungi Pasukan Sokongan MYRIDERKU jika ada masalah.", paid: PAID_MSG }[outcome] || "Status tidak dapat dikemas kini.");
    }
    dispatchApi.clearOffers(orderId).catch((e) => console.error("clearOffers", orderId, e));
    await pulangkan(orderId, uid);
    return { ok: true, orderId, action, deliveryCancelled: true };
  }

  /* --- Escrow Ambil Sendiri + Tunai: kunci bahagian MYRIDERKU (markup) daripada wallet Vendor semasa terima --- */
  const vo0 = (action === "accept" || action === "cancel" || action === "complete") ? (await vref.once("value")).val() : null;
  const selfCash = (o) => !!o && o.escrow === 1 && o.delivery !== true && o.pay === "cash" && o.paymentStatus !== "paid";
  const vShare = (o) => Math.round((Number(o.markup || 0) + Number(o.small || 0)) * 100) / 100;
  const vendRef = db.ref("vendors/" + uid);
  let vLocked = 0;
  if (action === "accept" && selfCash(vo0) && vo0.status === "baru" && vShare(vo0) > 0) {
    const need = vShare(vo0); let res = "not-found";
    await txn(vendRef, (v) => {
      if (v === null) { res = "not-found"; return v; }
      const held = Math.round((Number(v.walletReserved) || 0) * 100) / 100, bal = Math.round((Number(v.wallet) || 0) * 100) / 100;
      if (bal - held < need) { res = "insufficient"; return; }
      v.walletReserved = Math.round((held + need) * 100) / 100; res = "ok"; return v;
    });
    if (res !== "ok") throw new HttpsError("failed-precondition", res === "insufficient"
      ? "Baki wallet kedai tidak mencukupi untuk pesanan Ambil Sendiri + Tunai (perlu RM" + need.toFixed(2) + " dikunci). Top up wallet kedai, atau minta pelanggan bayar online."
      : "Rekod kedai tidak ditemui.");
    vLocked = need;
  }
  const vRelease = async (amt) => { if (amt > 0) await txn(vendRef.child("walletReserved"), (h) => Math.max(0, Math.round(((Number(h) || 0) - amt) * 100) / 100)).catch((e) => console.error("vRelease", orderId, e)); };
  let vUnlock = 0;   // kunci yang dilepaskan oleh panggilan ini (batal / selesai)

  // V93: transaksi pada pesanan kedai itu sahaja (bukan akar). Pesanan penghantaran (orders/{id}) TIDAK ditimpa
  // dengan status kedai — hanya medan vendorStatus dicerminkan, supaya aliran Rider kekal betul.
  const needPack = action === "ready" && (await bukti.api.on()) && bukti.api.ready();   // 📸 Fasa A: gambar bungkusan sebelum Siap
  const tx = await txn(vref, (vendorOrder) => {
    if (vendorOrder === null) { outcome = "not-owned"; return vendorOrder; }
    if (!allowed.includes(String(vendorOrder.status))) { outcome = "bad-transition"; return; }
    if (action === "accept" && vendorOrder.payHold) { outcome = "unpaid"; return; }
    if (action === "accept" && vendorOrder.sched && Date.now() < Number(vendorOrder.sched.at) - require("./jadual").LEAD_MS) { outcome = "early"; return; }   // 🗓️ pra-pesanan: Rider dipanggil hampir masa slot sahaja   // Transfer/QR: tunggu Admin sahkan bayaran
    if (action === "ready") {
      const keys = Object.keys(vendorOrder.items || {}), chk = vendorOrder.chk || {};
      if (keys.some((k) => !chk[k])) { outcome = "unchecked"; return; }
      if (needPack && vendorOrder.delivery === true && !vendorOrder.packPhoto) { outcome = "no-pack"; return; }
    }
    if (action === "cancel" && vendorOrder.status !== "baru" && vendorOrder.paymentStatus === "paid") { outcome = "paid"; return; }
    if (action === "complete" && vendorOrder.pos) { outcome = "pos"; return; }   // 📦 pesanan pos: selesai oleh pelanggan ("Diterima") atau auto 7 hari
    const now = Date.now();
    vendorOrder.status = next;
    vendorOrder.t = Object.assign({}, vendorOrder.t || {}, { [timeKey]: now });
    if (action === "accept") { vendorOrder.prep = prep; vendorOrder.stk = true; if (vLocked > 0) { vendorOrder.vLock = vLocked; vendorOrder.vLockAt = now; } }
    vUnlock = 0;
    if ((action === "cancel" || action === "complete") && Number(vendorOrder.vLock) > 0 && !vendorOrder.vLockReleased) {
      vUnlock = Number(vendorOrder.vLock); vendorOrder.vLockReleased = now;
    }
    if (action === "reject" || action === "cancel") { vendorOrder.reason = reason || (action === "reject" ? "Ditolak kedai" : "Dibatalkan kedai"); vendorOrder.stk = false; }
    outcome = "updated"; snapshot = vendorOrder; return vendorOrder;
  });
  if (!tx.committed || outcome !== "updated") {
    const messages = {
      "not-owned": "Pesanan ini bukan milik kedai anda.",
      "bad-transition": "Status pesanan telah berubah atau tindakan tidak dibenarkan.",
      "unchecked": "Sahkan setiap item satu persatu sebelum menanda pesanan siap.",
      "no-pack": "Ambil gambar bungkusan dahulu (bukti keadaan barang sebelum diserahkan kepada Rider).",
      early: "Pra-pesanan ini boleh diterima mulai 60 minit sebelum slot (Rider dipanggil selepas diterima). Tekan \"Sahkan pra-pesanan\" untuk memaklumkan pelanggan.",
      unpaid: "Pelanggan belum membayar (Transfer/QR). Pesanan boleh diterima selepas Pasukan MYRIDERKU mengesahkan bayaran.",
      paid: PAID_MSG,
      pos: "Pesanan pos selesai bila pelanggan tekan \"Diterima\" (atau automatik 7 hari selepas dipos). Masukkan No. Jejak selepas mengepos."
    };
    await vRelease(vLocked);   // terima gagal → lepaskan kunci yang baru dibuat
    throw new HttpsError("failed-precondition", messages[outcome] || "Status tidak dapat dikemas kini.");
  }
  if (vUnlock > 0) {
    await vRelease(vUnlock);
    if (action === "complete") { try { await settleApi.escrowVendorMarkup(uid, orderId, vUnlock); } catch (e) { console.error("escrowVendorMarkup", orderId, e); } }
  }
  let offerFor = null;
  if (action === "accept" && snapshot && snapshot.delivery === true) {
    try { const cd = await mk.createDeliveryForMarketplace(uid, orderId); if (cd.created) offerFor = cd.ids && cd.ids.length ? cd.ids : [orderId]; }
    catch (e) { console.error("createDeliveryForMarketplace", orderId, e); }
  }
  const del = await db.ref("orders/" + orderId).once("value");
  if (ownsDel(del.val())) {
    const up = { vendorStatus: next };
    if (action === "accept") up.vendorCheck = { done: 0, total: Object.keys((snapshot && snapshot.items) || {}).length };
    if (action === "accept" && prep > 0) up.siapPada = siapPada0;   /* 🍳 anggaran siap kedai, untuk Rider (paparan sahaja) */
    await db.ref("orders/" + orderId).update(up);
  }
  await syncParts(uid, orderId, ownsDel(del.val()) ? { vendorStatus: next, ...(action === "accept" ? { ...(prep > 0 ? { siapPada: siapPada0 } : {}), vendorCheck: { done: 0, total: Object.keys((snapshot && snapshot.items) || {}).length } } : {}) } : null, ["cancel", "reject"].includes(action));
  if (offerFor) for (const id of offerFor) {
    const dv = id === orderId ? del.val() : (await db.ref("orders/" + id).once("value")).val();
    if (dv) await dispatchApi.offer(id, Object.assign({}, dv, { vendorStatus: next })).catch((e) => console.error("offer", id, e));
  }
  if (action === "complete") { try { await settleApi.settleMarketplace(uid, orderId); } catch (e) { console.error("settleMarketplace", orderId, e); } await cop.onDone(uid, orderId); }
  if (action === "ready" && snapshot) await kualiti.onReady(uid, orderId, snapshot);   // ⏱️ Jaminan Tepat Masa (tidak pernah melempar)
  if (action === "reject" || action === "cancel") await pulangkan(orderId, uid);
  return { ok: true, orderId, action };
});

/** Admin-only server-side wallet adjustment; every adjustment is logged. */
exports.adminAdjustRiderWallet = onCall({ region: REGION }, async (req) => {
  if (!isAdmin(req)) throw new HttpsError("permission-denied", "Admin sahaja.");
  const uid = String(req.data && req.data.riderUid || "");
  const amount = Number(req.data && req.data.amount);
  const note = String(req.data && req.data.note || "").trim().slice(0, 160);
  if (!uid || !Number.isFinite(amount) || amount === 0 || Math.abs(amount) > 10000) {
    throw new HttpsError("invalid-argument", "UID atau jumlah pelarasan tidak sah.");
  }
  let result = null;
  const tx = await db.ref("/").transaction((root) => {
    result = null;
    if (root === null) return root; // [P1]
    if (!root.riders || !root.riders[uid]) return;
    const rider = root.riders[uid];
    const bal = money(rider.wallet || 0);
    const held = money(rider.walletReserved || 0);
    const next = Math.round((bal + amount) * 100) / 100;
    if (next < held || next < 0) return;
    rider.wallet = next;
    const logRef = root.walletLog || (root.walletLog = {});
    const list = logRef[uid] || (logRef[uid] = {});
    const id = `fn_${Date.now()}_${Math.random().toString(36).slice(2,8)}`;
    list[id] = { amount, balanceAfter: next, note, by: req.auth.uid, at: Date.now(), source: "admin-function" };
    root.riders[uid] = rider;
    root.walletLog[uid] = list;
    result = { balance: next };
    return root;
  });
  if (!tx.committed || !result) throw new HttpsError("failed-precondition", "Pelarasan gagal; baki tidak boleh kurang daripada jumlah COD yang ditempah.");
  return { ok: true, ...result };
});




/** Jumlah tunai yang WAJIB dikutip Rider daripada pelanggan (tambang + caj hujan + tip; + harga produk kedai bagi pesanan Marketplace).
    Pesanan 'beli barang' biasa: harga barang ikut resit sebenar (itemEst hanya anggaran) — tidak dimasukkan di sini. */
function cashDue(o) {
  if (!o || o.pay !== 'cash') return 0;
  const mk = !!(o.marketplace && o.marketplace.vendorUid);
  return Math.round((money(o.price || 0) + money(o.tip || 0) + (mk ? money(o.itemEst || 0) : 0)) * 100) / 100;
}

/** Escrow: harga asal kedai (RM) yang dibayar dari wallet Rider ke wallet Vendor semasa barang diambil (pesanan kedai tunai sahaja). */
function escrowVendorPay(o) {
  if (!o || o.pay !== 'cash' || o.escrow !== 1 || !(o.marketplace && o.marketplace.vendorUid)) return 0;
  return money(o.vendorSub || 0);
}

/** 🍱 Pukal berbilang rider: salin status kedai ke penghantaran bahagian 2..n; batal bahagian yang belum diambil bila pesanan kedai dibatalkan.
    Bahagian tambahan sentiasa bayar online (tiada tunai/kunci wallet), jadi pembatalan tidak menyentuh wallet. */
async function syncParts(vendorUid, orderId, up, cancel) {
  try {
    const n = Number((await db.ref("vorders/" + vendorUid + "/" + orderId + "/riders").once("value")).val()) || 1;
    for (let i = 2; i <= Math.min(5, n); i++) {
      const ref = db.ref("orders/" + orderId + "_" + i), o = (await ref.once("value")).val();
      if (!o || !o.marketplace || o.marketplace.vendorUid !== vendorUid || o.marketplace.oid !== orderId) continue;
      if (up) await ref.update(up);
      if (cancel && !["diambil", "selesai"].includes(o.status) && o.status !== "batal") await ref.update({ status: "batal", reason: "Pesanan kedai dibatalkan", t: Object.assign({}, o.t || {}, { batal: Date.now() }) });
    }
  } catch (e) { console.error("syncParts", orderId, e); }
}

/** Rider status updates are server-validated; COD reservation is released atomically on completion. */
exports.riderUpdateOrderStatus = onCall({ region: REGION }, async (req) => riderStatus(requireAuth(req), req.data || {}));
/** admin=true: dipanggil oleh Admin (adminpesanan.js) bagi pihak Rider; bukti gambar tidak diwajibkan, semua langkah wang sama. */
async function riderStatus(uid, data, admin) {
  const orderId = cleanId(data.orderId);
  const action = String(data.action || '');
  const transitions = { pickup: ['diterima','diambil'], complete: ['diambil','selesai'] };
  if (!transitions[action]) throw new HttpsError('invalid-argument', 'Tindakan Rider tidak sah.');
  const strict = !admin && await bukti.api.on();   // 📸 Fasa A: bukti ambil & serahan wajib (pelayan)
  let outcome = 'not-found';
  const tx = await db.ref('/').transaction((root) => {
    if (root === null) return root; // [P1] panggilan pertama boleh null (cache kosong) — jangan batal
    outcome = 'not-found';
    if (!root.orders || !root.orders[orderId]) { outcome='not-found'; return; }
    const order = root.orders[orderId];
    if (order.riderUid !== uid) { outcome='forbidden'; return; }
    const [expected, next] = transitions[action];
    if (order.status !== expected) { outcome='bad-transition'; return; }
    if (order.payHold) { outcome = 'unpaid'; return; }   // bayaran online belum disahkan
    if (strict && action === 'pickup' && !order.pickPhoto) { outcome = 'no-pick-proof'; return; }
    if (strict && action === 'complete' && !order.dropPhoto && !order.dropCode) { outcome = 'no-drop-proof'; return; }
    if (!admin && action === 'complete' && order.pinSalah && !order.dropPhoto && !order.dropCode) { outcome = 'no-drop-proof'; return; }   // 📍 luar pin: bukti sentiasa wajib
    if (action === 'complete' && order.pay === 'cash' && !(data.cashConfirmed === true)) { outcome = 'cash-unconfirmed'; return; }
    if (action === 'complete' && order.tb && order.tb.prepaid && !order.tb.resit) { outcome = 'no-tb-resit'; return; }   // 🛍️ bayar dahulu: resit wajib sebelum Selesai   // Rider wajib sahkan tunai diterima
    if (action === 'pickup' && order.marketplace && order.marketplace.vendorUid) {   // Rider ambil hanya selepas kedai sahkan semua item & tanda Siap
      const vo = root.vorders && root.vorders[order.marketplace.vendorUid] && root.vorders[order.marketplace.vendorUid][order.marketplace.oid || orderId];   // pukal: bahagian 2..n merujuk pesanan kedai asal
      if (!vo || !['siap', 'selesai'].includes(vo.status)) { outcome = vo && ['batal', 'ditolak'].includes(vo.status) ? 'vendor-cancelled' : 'vendor-not-ready'; return; }
    }
    const now = Date.now();
    order.status = next;
    order.t = Object.assign({}, order.t || {}, { [next]: now });
    if (action === 'pickup' && escrowVendorPay(order) > 0 && !order.vendorPaidAt) {
      // Escrow: barang diserahkan → harga asal kedai dibayar daripada wang Rider yang DIKUNCI (tukar kunci kepada bayaran).
      const rider = root.riders && root.riders[uid];
      if (!rider) { outcome = 'rider-not-found'; return; }
      const pay = escrowVendorPay(order), held = money(rider.walletReserved || 0);
      rider.walletReserved = Math.max(0, Math.round((held - pay) * 100) / 100);
      order.walletReservedAmount = Math.max(0, Math.round((money(order.walletReservedAmount || 0) - pay) * 100) / 100);
      order.vendorPaidAt = now;
      root.riders[uid] = rider;
    }
    if (action === 'complete') {
      const rider = root.riders && root.riders[uid];
      if (order.pay === 'cash' && order.walletReservedBy === uid && !order.walletReservationReleased) {
        if (!rider) { outcome='rider-not-found'; return; }
        const held = money(rider.walletReserved || 0);
        const amount = money(order.walletReservedAmount || order.need || 0);
        rider.walletReserved = Math.max(0, Math.round((held - amount) * 100) / 100);
        root.riders[uid] = rider;
        order.walletReservationReleased = true;
        order.walletReservationReleasedAt = now;
      }
      if (order.pay === 'cash') {
        order.cashCollected = cashDue(order); order.cashCollectedAt = now;
        if (order.cashIssue && !order.cashIssue.resolvedAt) order.cashIssue = Object.assign({}, order.cashIssue, { resolvedAt: now, resolution: 'collected' });
      }
      order.riderLoc = null;
      order.doneGps = data.doneGps === true;
      if (Number.isFinite(Number(data.doneDist))) order.doneDist = Math.max(0, Number(data.doneDist));
    }
    root.orders[orderId] = order; outcome='updated'; return root;
  });
  if (!tx.committed || outcome !== 'updated') {
    const msg = { unpaid: 'Bayaran pelanggan sedang disahkan oleh Pasukan MYRIDERKU. Tunggu sebentar ya 🤍', 'not-found':'Pesanan tidak ditemui.', forbidden:'Pesanan ini bukan milik anda.', 'bad-transition':'Status pesanan telah berubah.', 'rider-not-found':'Rekod Rider tidak ditemui.',
      'vendor-not-ready':'Kedai belum mengesahkan semua item dan menanda pesanan Siap. Tunggu kedai sebelum mengambil barang.', 'vendor-cancelled':'Pesanan ini telah dibatalkan oleh kedai.',
      'cash-unconfirmed':'Sahkan dahulu bahawa anda sudah menerima tunai daripada pelanggan.', 'no-tb-resit':'Hantar gambar resit belian dahulu sebelum menanda Selesai.',
      'no-pick-proof':'Ambil gambar barang dahulu sebelum menanda barang diambil.', 'no-drop-proof':'Ambil gambar bukti hantar atau masukkan kod serahan pelanggan dahulu.' };
    throw new HttpsError('failed-precondition', msg[outcome] || 'Status gagal dikemas kini.');
  }
  const ord = tx.snapshot.val() && tx.snapshot.val().orders ? tx.snapshot.val().orders[orderId] : null;
  if (ord && ord.marketplace && ord.marketplace.vendorUid) {
    const mp = ord.marketplace, oid = mp.oid || orderId;
    if (mp.parts > 1) {   // 🍱 pukal: status Rider 'selesai' hanya bila SEMUA bahagian selesai
      try {
        await db.ref('vorders/' + mp.vendorUid + '/' + oid + '/rp/p' + (mp.part || 1)).set(action === 'pickup' ? 'diambil' : 'selesai');
        const rp = (await db.ref('vorders/' + mp.vendorUid + '/' + oid + '/rp').once('value')).val() || {};
        const all = Array.from({ length: mp.parts }, (_, i) => rp['p' + (i + 1)]);
        await db.ref('vorders/' + mp.vendorUid + '/' + oid).update({ riderStatus: all.every((x) => x === 'selesai') ? 'selesai' : 'diambil', riderLoc: null });
      } catch (e) { console.error('rp', orderId, e); }
    } else db.ref('vorders/' + mp.vendorUid + '/' + orderId).update({ riderStatus: action === 'pickup' ? 'diambil' : 'selesai', riderLoc: null }).catch(() => {});
  }
  if (action === 'pickup' || action === 'complete') { try { await settleApi.escrowVendorPay(orderId); } catch (e) { console.error('escrowVendorPay', orderId, e); } }
  if (action === 'complete') {
    try { await settleApi.escrowRiderMarkup(orderId); } catch (e) { console.error('escrowRiderMarkup', orderId, e); }
    try { await settleApi.settleDelivery(orderId); } catch (e) { console.error('settleDelivery', orderId, e); }
    if (ord && ord.marketplace && ord.marketplace.vendorUid) { const mp = ord.marketplace; if (!(mp.parts > 1) || (await db.ref('vorders/' + mp.vendorUid + '/' + (mp.oid || orderId) + '/riderStatus').once('value')).val() === 'selesai') await siapAuto.rekod(mp.vendorUid, mp.oid || orderId); }   // ✅ kedai terlupa tekan Selesai: diselesaikan 2 jam kemudian
    try { await tolong.onSelesai(orderId); } catch (e) { console.error('tbSelesai', orderId, e); }    /* Kedai Dicari (P0): rekod permintaan sebenar SELEPAS wang selesai; ralat tidak menjejaskan pesanan. Trigger RTDB tidak berjalan di Vercel. */
    try { await grow.onOrderDone(orderId); } catch (e) { console.error('growOnOrderDone', orderId, e); }
    if (ord && ord.marketplace && ord.marketplace.vendorUid && !(ord.marketplace.parts > 1)) await cop.onDone(ord.marketplace.vendorUid, ord.marketplace.oid || orderId);   // 🎫 Kad Cop (tidak pernah melempar)
  }
  return { ok:true, orderId, status: action === 'pickup' ? 'diambil' : 'selesai' };
}

/** Rider: pelanggan tidak membayar tunai. Tanda pesanan bermasalah (tidak diselesaikan) dan maklumkan Pasukan Sokongan MYRIDERKU. Tiada perubahan wang. */
exports.riderCashIssue = onCall({ region: REGION }, async (req) => {
  const uid = requireAuth(req);
  const orderId = cleanId(req.data && req.data.orderId);
  const note = String(req.data && req.data.note || '').trim().slice(0, 300);
  const lat = Number(req.data && req.data.lat), lng = Number(req.data && req.data.lng);
  const loc = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat: +lat.toFixed(6), lng: +lng.toFixed(6) } : null;
  let outcome = 'not-found', snap = null;
  const t = await txn(db.ref('orders/' + orderId), (o) => {
    if (o === null) return o;
    if (o.riderUid !== uid) { outcome = 'forbidden'; return; }
    if (o.pay !== 'cash') { outcome = 'not-cash'; return; }
    if (!['diterima', 'diambil'].includes(o.status)) { outcome = 'bad-status'; return; }
    if (o.cashIssue && !o.cashIssue.resolvedAt) { outcome = 'already'; snap = o; return; }
    o.cashIssue = { at: Date.now(), by: uid, note, due: cashDue(o), loc };
    outcome = 'flagged'; snap = o; return o;
  });
  if (outcome === 'already') return { ok: true, already: true };
  if (!t.committed || outcome !== 'flagged') {
    throw new HttpsError('failed-precondition', { 'not-found': 'Pesanan tidak ditemui.', forbidden: 'Pesanan ini bukan milik anda.', 'not-cash': 'Pesanan ini dibayar online.', 'bad-status': 'Status pesanan tidak membenarkan laporan ini.' }[outcome] || 'Laporan gagal.');
  }
  const r = (await db.ref('riders/' + uid).once('value')).val() || {};
  await db.ref('reports').push({ t: Date.now(), type: 'nopay', from: 'rider', uid, orderId, ref: String(snap.ref || ''), name: String(r.name || '').slice(0, 80), phone: String(r.phone || '').slice(0, 24),
    msg: 'Pelanggan tidak bayar tunai RM' + cashDue(snap).toFixed(2) + (note ? ' — ' + note : ''), loc });
  await push.toAdmins({ title: '💵 Pelanggan belum bayar tunai', body: 'Pesanan ' + String(snap.ref || orderId).slice(0, 30) + ': Rider perlukan bantuan' + (note ? ' — ' + note.slice(0, 120) : '') + '.', url: 'admin.html?tab=order', tag: 'nopay-' + orderId, utama: true }, 'nopay').catch(() => {});
  await percayaApi.dariNoPay(orderId, snap, uid, note).catch((e) => console.error('percaya nopay', orderId, e));   /* 🛡️ masuk semakan Skor Kepercayaan (perlu disahkan Admin) */
  return { ok: true };
});

/** Rider arrival timestamps are written only for the assigned rider. */
exports.riderMarkArrival = onCall({ region: REGION }, async (req) => {
  const uid = requireAuth(req);
  const orderId = cleanId(req.data && req.data.orderId);
  const kind = String(req.data && req.data.kind || '');
  if (!['pickup','drop'].includes(kind)) throw new HttpsError('invalid-argument','Lokasi ketibaan tidak sah.');
  const ref = db.ref('orders/' + orderId);
  let marked = false;
  const tx = await txn(ref, order => {
    marked = false;
    if (order === null) return order; // [P1]
    if (order.riderUid !== uid) return;
    if (kind === 'pickup' && order.status === 'diterima' && !order.arrivedAt) {
      order.arrivedAt = Date.now(); order.t = Object.assign({}, order.t || {}, { arrived: order.arrivedAt }); marked = true; return order;
    }
    if (kind === 'drop' && order.status === 'diambil' && !order.arrivedDropAt) {
      order.arrivedDropAt = Date.now(); order.t = Object.assign({}, order.t || {}, { arrivedDrop: order.arrivedDropAt }); marked = true; return order;
    }
    return;
  });
  if (!tx.committed || !marked) throw new HttpsError('failed-precondition','Ketibaan tidak dapat direkodkan. Semak pemilikan dan status pesanan.');
  return { ok:true, orderId, kind };
});

/** Customer receipt confirmation / non-receipt report.
 * Only the authenticated customer who created a completed order may submit it.
 * Uses Admin SDK so customers do not need direct write access to orders/{id}/conf.
 */
exports.customerConfirmReceipt = onCall({ region: REGION }, async (req) => {
  const uid = requireAuth(req);
  const orderId = cleanId(req.data && req.data.orderId);
  const value = String(req.data && req.data.value || '');
  const message = String(req.data && req.data.message || '').trim().slice(0, 240);
  if (!['ok', 'issue'].includes(value)) {
    throw new HttpsError('invalid-argument', 'Pilihan pengesahan tidak sah.');
  }
  if (value === 'issue' && !message) {
    throw new HttpsError('invalid-argument', 'Sila pilih sebab laporan.');
  }
  const customerSnap = await db.ref('customers/' + uid).once('value');
  const customerProfile = customerSnap.val() || {};
  if (customerProfile.status === 'blocked') {
    throw new HttpsError('permission-denied', 'Akaun Customer disekat. Pengesahan pesanan tidak dibenarkan.');
  }
  const orderRef = db.ref('orders/' + orderId);
  let applied = false;
  const tx = await txn(orderRef, (order) => {
    applied = false;
    if (order === null) return order; // [P1]
    if (order.customerUid !== uid || order.status !== 'selesai') return;
    if (order.conf) return;
    if (value === 'issue' && order.riderUid === uid) return;   // Rider hantar pesanan sendiri: tiada laporan terhadap diri sendiri
    order.conf = { v: value, t: Date.now() };
    if (value === 'issue') order.conf.m = message;
    applied = true;
    return order;
  });
  if (!tx.committed || !applied) {
    const snap = await orderRef.once('value');
    const order = snap.val();
    if (order && order.customerUid !== uid) throw new HttpsError('permission-denied', 'Anda bukan pemilik pesanan ini.');
    if (order && value === 'issue' && order.riderUid === uid) throw new HttpsError('failed-precondition', 'Pesanan ini anda hantar sendiri, jadi laporan belum terima tidak diperlukan.');
    if (order && order.conf) throw new HttpsError('already-exists', 'Pengesahan atau laporan telah dihantar.');
    if (order && order.status !== 'selesai') throw new HttpsError('failed-precondition', 'Pengesahan hanya tersedia selepas pesanan selesai.');
    throw new HttpsError('not-found', 'Pesanan tidak ditemui.');
  }
  if (value === 'issue') {
    const reportId = 'receipt_' + orderId;
    await db.ref('reports/' + reportId).set({
      type: 'customer', orderId, ref: String(tx.snapshot.val().ref || ''),
      from: 'customer', customerUid: uid,
      name: String(tx.snapshot.val().name || ''),
      msg: 'BELUM TERIMA: ' + message, status: 'baru', createdAt: Date.now()
    });
    await push.toAdmins({ title: '📦 Pelanggan lapor belum terima', body: 'Pesanan ' + String(tx.snapshot.val().ref || orderId).slice(0, 30) + ': ' + message.slice(0, 140), url: 'admin.html', tag: 'belum-' + orderId, utama: true }, 'laporan').catch(() => {});
  }
  return { ok: true, orderId, value };
});


function safePhone(raw) { return normalizeMsisdn(raw); }

exports.getCustomerSession = onCall({ region: REGION }, async (req) => {
  const uid = requireAuth(req);
  const snap = await db.ref("customers/" + uid).once("value");
  const p = snap.val() || {};
  if (p.status === "blocked") throw new HttpsError("permission-denied", "Akaun Customer disekat oleh Pasukan MYRIDERKU.");
  return { uid, phone: p.phone || "", verified: p.phoneVerified === true,
    profileComplete: p.profileComplete === true, status: p.status || "active",
    name: p.name || "", address: p.address || "" };
});

exports.saveCustomerProfile = onCall({ region: REGION }, async (req) => {
  const uid = requireAuth(req), d = req.data || {};
  const name = String(d.name || "").trim().replace(/\s+/g, " ").slice(0,100);
  const address = String(d.address || "").trim().slice(0,300);
  if (name.length < 3 || address.length < 8) throw new HttpsError("invalid-argument", "Nama penuh dan alamat lengkap diperlukan.");
  const ref = db.ref("customers/" + uid), snap = await ref.once("value"), p = snap.val() || {};
  if (p.status === "blocked") throw new HttpsError("permission-denied", "Akaun Customer disekat.");
  // V91.1 (keputusan Pengasas): OTP bukan prasyarat simpan profil. Nombor yang sudah disahkan OTP kekal;
  // jika belum, nombor disimpan TANPA ditanda phoneVerified (createCustomerOrder tetap menyemak sendiri).
  const upd = { name, address, profileComplete: true, updatedAt: Date.now() };
  if (!(p.phoneVerified === true && p.phone)) {
    if (!d.phone) throw new HttpsError("invalid-argument", "Nombor telefon diperlukan.");
    upd.phone = normalizeMsisdn(d.phone);
    if (!p.createdAt) upd.createdAt = Date.now();
  }
  await ref.update(upd);
  return { ok: true, profileComplete: true, phone: upd.phone || p.phone, verified: p.phoneVerified === true };
});

exports.adminListCustomers = onCall({ region: REGION }, async (req) => {
  if (!isAdmin(req)) throw new HttpsError("permission-denied", "Akses Admin sahaja.");
  const snap = await db.ref("customers").once("value");
  const data = snap.val() || {};
  return Object.entries(data).map(([uid,p]) => ({
    uid, name: p && p.name || "", phone: p && p.phone || "",
    address: p && p.address || "", status: p && p.status || "active",
    sah: !!(p && p.phoneVerified === true), profileComplete: !!(p && p.profileComplete), createdAt: p && p.createdAt || 0,
    blockedAt: p && p.blockedAt || 0, blockReason: p && p.blockReason || ""
  })).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
});

/* ✏️ Admin ubah maklumat Pelanggan bagi pihak pelanggan (ramai tidak biasa mengedit). Nama, telefon & alamat SAHAJA —
   status sekatan, wallet, pesanan & bayaran tidak disentuh. Telefon disahkan OTP yang ditukar → phoneVerified dibuang (elak pintas anti-penipuan).
   Nilai lama direkod dalam customers/{uid}/editAdmin untuk jejak audit. */
exports.adminSetCustomerProfile = onCall({ region: REGION }, async (req) => {
  if (!isAdmin(req)) throw new HttpsError("permission-denied", "Akses Admin sahaja.");
  const d = req.data || {}, uid = String(d.uid || "");
  if (!/^[A-Za-z0-9_-]{6,128}$/.test(uid)) throw new HttpsError("invalid-argument", "ID pengguna tidak sah.");
  const ref = db.ref("customers/" + uid), p = (await ref.once("value")).val();
  if (!p) throw new HttpsError("not-found", "Akaun Customer tidak ditemui.");
  const upd = {}, lama = {}, LB = { name: "nama", phone: "telefon", address: "alamat" };
  if (d.name != null) { const v = String(d.name).trim().replace(/\s+/g, " ").slice(0, 100); if (v.length < 3) throw new HttpsError("invalid-argument", "Nama terlalu pendek (min 3 huruf)."); if (v !== (p.name || "")) upd.name = v; }
  if (d.address != null) { const v = String(d.address).trim().slice(0, 300); if (v && v.length < 8) throw new HttpsError("invalid-argument", "Alamat terlalu pendek (min 8 aksara)."); if (v !== (p.address || "")) upd.address = v || null; }
  if (d.phone != null && String(d.phone).trim()) { const v = normalizeMsisdn(d.phone); if (v !== (p.phone || "")) { upd.phone = v; if (p.phoneVerified === true) { upd.phoneVerified = null; lama.phoneVerified = true; } } }
  const ks = Object.keys(upd).filter((k) => LB[k]);
  if (!ks.length) return { ok: true, changed: [] };
  for (const k of ks) lama[k] = p[k] == null ? null : String(p[k]).slice(0, 300);
  upd.updatedAt = Date.now();
  if (upd.name && (upd.address || p.address)) upd.profileComplete = true;
  upd.editAdmin = { at: Date.now(), by: req.auth.uid, fields: ks.map((k) => LB[k]).join(", "), lama };
  await ref.update(upd);
  return { ok: true, changed: ks, phone: upd.phone || p.phone || "", phoneUnverified: lama.phoneVerified === true };
});

exports.adminSetCustomerBlocked = onCall({ region: REGION }, async (req) => {
  if (!isAdmin(req)) throw new HttpsError("permission-denied", "Akses Admin sahaja.");
  const uid = String(req.data && req.data.uid || "");
  const blocked = req.data && req.data.blocked === true;
  const reason = String(req.data && req.data.reason || "").trim().slice(0,300);
  if (!/^[A-Za-z0-9_-]{6,128}$/.test(uid)) throw new HttpsError("invalid-argument", "ID pengguna tidak sah.");
  const ref = db.ref("customers/" + uid), snap = await ref.once("value"), p = snap.val();
  if (!p || !(p.phoneVerified || p.profileComplete)) throw new HttpsError("not-found", "Akaun Customer tidak ditemui.");
  await ref.update(blocked ? {
    status:"blocked", blockedAt:Date.now(), blockedBy:req.auth.uid,
    blockReason:reason || "Disekat oleh Pasukan MYRIDERKU"
  } : {
    status:"active", unblockedAt:Date.now(), unblockedBy:req.auth.uid,
    blockReason:null, blockedAt:null, blockedBy:null
  });
  if (blocked) {
    try { await getAuth().revokeRefreshTokens(uid); }
    catch (e) { console.error("Unable to revoke Customer refresh tokens", uid, e); }
  }
  return { ok:true, status:blocked?"blocked":"active" };
});

const custGuard = require("./lib/custguard");
exports.createCustomerOrder = onCall({ region: REGION }, async (req) => {
  const jd=await tjd.untukOrder((req.data&&req.data.order)||{});   // 📅 tempahan berjadual (suis tempahJadual): Tunai, slot dalam waktu operasi
  if(!jd)await operasi.wajibBuka();   // 🕖 di luar waktu operasi → ditolak dengan mesej jelas (tempahan berjadual boleh dibuat bila-bila)
  const uid=requireAuth(req), d=req.data||{}, src=d.order||{}, ci=d.contact||{}, orderId=cleanId(d.orderId);
  const text=(v,n)=>String(v==null?"":v).trim().slice(0,n);
  const point=p=>{const lat=Number(p&&p.lat),lng=Number(p&&p.lng);if(!Number.isFinite(lat)||!Number.isFinite(lng)||lat < -90||lat > 90||lng < -180||lng > 180)throw new HttpsError("invalid-argument","Lokasi tidak sah.");return{lat,lng,addr:text(p.addr,200)};};
  const phone=text(ci.phone,20),km=Number(src.km),vehicle=text(src.vehicle,20),service=text(src.service,40),pay=text(src.pay,20);
  if(!phone||!Number.isFinite(km)||km<=0||km>250||!["Motor","Kereta"].includes(vehicle)||!["cash","online"].includes(pay)||!service)throw new HttpsError("invalid-argument","Maklumat tempahan tidak lengkap atau tidak sah.");
  const verifiedSnap = await db.ref("customers/" + uid).once("value");
  const customer = verifiedSnap.val() || {};
  if (customer.status === "blocked") throw new HttpsError("permission-denied", "Akaun Customer disekat oleh Pasukan MYRIDERKU.");
  await custGuard.beforeOrder(db, req, uid, pay);   // anti-akaun palsu: akaun sebenar + had tunai akaun baharu
  // V91.1 (keputusan Pengasas): OTP bukan prasyarat. Wajib profil lengkap (nama, telefon, alamat) dan telefon sepadan dengan profil.
  // Had 30 saat per telefon di bawah kekal; kontak menyimpan status pengesahan untuk semakan Pasukan Pengesahan.
  if (customer.profileComplete !== true || !customer.phone || normalizeMsisdn(phone) !== customer.phone) {
    throw new HttpsError("failed-precondition", "Tekan “Simpan maklumat Customer” (nama penuh, telefon dan alamat) sebelum membuat tempahan.");
  }
  const pick=point(src.pick),drop=point(src.drop);if(!pick.addr||!drop.addr)throw new HttpsError("invalid-argument","Alamat ambil dan hantar diperlukan.");
  const pc=await hantar.api.forOrder(src,vehicle,service);   // 📦 Hantar Barang & Dokumen (null bila suis MATI / servis lain)
  const tb=await tolong.forOrder(src,service,pay,uid);   // 🛍️ Tolong Belikan (null bila suis MATI / servis lain): had belanja = itemEst
  const itemEst=tb?tb.itemEst:(pay==="cash"?money(src.itemEst||0):0),rain=!jd&&src.rain===true;   // berjadual: caj hujan disemak semasa pengaktifan
  const kv=require("./lib/geo").kmSah(km,pick,drop),kmF=kv.km;   // anti-manipulasi: jarak tambang ≥ garis lurus ambil→hantar (klien tidak boleh pendekkan)
  if(kmF>250)throw new HttpsError("invalid-argument","Jarak terlalu jauh.");
  if(await feat.isOn("semakJarak"))await require("./lib/geo").semakJalan({km:kmF,a:pick,b:drop,vehicle,upah:fin.deliveryFare,maks:250,HttpsError});   // 🛣️ jarak jalan disahkan server
  const fare=fin.deliveryFare(kmF,vehicle),rainFee=rain?2:0;
  const price=Math.round((fare+rainFee)*100)/100;                        // jumlah dibayar Customer (tanpa tip) — sama seperti LIVE
  const fcfg=(await db.ref("settings/finance").once("value")).val()||{};
  const newFormula=!!fcfg.formulaStart&&Date.now()>=Number(fcfg.formulaStart);
  const cfg=await db.ref("publicConfig/walletMinCash").once("value"),minCash=Math.max(0,Number(cfg.val())||0),need=pay==="cash"?Math.max(Math.round((fare+(rain?2:0)+itemEst)*100)/100,minCash):0;   // Escrow: kunci ≥ jumlah dibayar pelanggan (tambang+hujan+barang) & ≥ paras minimum
  const now=Date.now(),ref=text(src.ref,30)||("RKB-"+orderId.slice(0,4).toUpperCase());
  const order={ref,createdAt:now,status:"baru",customerUid:uid,service,vehicle,pick,drop,notes:text(src.notes,600),name:customer.name,km:Math.round(kmF*10)/10,...(kv.laras?{kmLaras:kv.laras}:{}),rain,rainFee,fare,tip:0,price,pay,itemEst,need,...(pay==="cash"?{escrow:1}:{}),
    riderPay:newFormula?fin.splitDelivery({fare,rainFee}).rm.rider:Math.round(price*80)/100,     // formula baharu hanya selepas formulaStart
    formula:newFormula?fin.FORMULA_VERSION:"legacy-80",...(pc?{parcel:pc.parcel}:{}),...(pc&&pc.titik?{titik:pc.titik}:{}),...(tb?{tb:tb.tb}:{})};
  if(jd)Object.assign(order,{status:"jadual",jadualAt:jd.jadualAt});   // 📅 tiada tawaran Rider sehingga 30 minit sebelum masa
  if(pay==="online")Object.assign(order,K1.holdFields("tempah",order,now));   // bayar dahulu: tiada tawaran Rider sehingga Pasukan Pengesahan sahkan
  const phoneKey=customer.phone.replace(/[^0-9]/g,"");
  const contact={customerUid:uid,phone:customer.phone,phoneKey,phoneVerified:customer.phoneVerified===true,recv:pc?pc.recv:text(ci.recv,100),...(pc?{recvPhone:pc.recvPhone}:{})};
  const limitRef=db.ref("ratelimit/"+phoneKey);
  const lock=await tx(limitRef, last=>{
    if(last&&now-Number(last)<30000)return;
    return now;
  });
  if(!lock.committed)throw new HttpsError("resource-exhausted","Sila tunggu 30 saat sebelum menghantar tempahan baharu.");

  // Claim each order ID atomically; never overwrite an existing order.
  const orderRef=db.ref("orders/"+orderId);
  let orderClaimed=false;
  try{
    const claim=await tx(orderRef, current=>{
      if(current!==null)return;
      return order;
    });
    if(!claim.committed){
      throw new HttpsError("already-exists","ID pesanan telah digunakan. Sila jana ID pesanan baharu.");
    }
    orderClaimed=true;
    await db.ref("orderContacts/"+orderId).set(contact);
    await custGuard.record(db, uid, orderId, "o", pay);
    if(tb&&tb.tb.kredit) await tolong.guna(uid,orderId,tb.tb.kredit);   // 💳 kredit baki ditolak (dipulangkan automatik jika pesanan batal)
    if(tb) tolong.noteShop(tb.tb,pick.lat,pick.lng);
    if(pc&&pc.titik) await titik.noteOrder(orderId,order);
  }catch(e){
    if(orderClaimed){
      try{
        await tx(orderRef, current=>{
          if(current&&current.customerUid===uid&&current.createdAt===now&&(current.status==="baru"||current.status==="jadual"))return null;
          return;
        });
      }catch(cleanupError){
        console.error("Unable to roll back incomplete customer order",orderId,cleanupError);
      }
    }
    if(e instanceof HttpsError)throw e;
    console.error("Customer order persistence failed",orderId,e);
    throw new HttpsError("internal","Pesanan tidak dapat disimpan. Sila cuba semula.");
  }
  if(order.payHold){
    await k1.enqueue(orderId,"tempah",null,order.payment.payBy);
    return{ok:true,orderId,ref,price,status:"baru",payment:{status:order.payment.status,amountDue:order.payment.amountDue,payBy:order.payment.payBy}};
  }
  if(jd)return{ok:true,orderId,ref,price,status:"jadual",jadualAt:jd.jadualAt,bila:jd.bila};
  await dispatchApi.offer(orderId,order).catch(e=>console.error("dispatch offer",orderId,e));   // ditunggu: di Vercel kerja selepas jawapan boleh terhenti
  const tiadaRider = (await operasi.riderOnline().catch(() => 1)) === 0;   // 🛵 jujur kepada pelanggan bila tiada Rider bertugas
  return{ok:true,orderId,ref,price,status:"baru",tiadaRider};
});



/**
 * Rider-safe dispatch feed.
 * Returns only fields needed to evaluate/operate a job; no customer name,
 * phone, receiver details, or orderContacts. Admin SDK reads the source.
 */
let tbLast = 0;   // 🛍️ sahkan automatik tuntutan Tolong Belikan (30 minit) — maks sekali seminit setiap instans; cron hanya sandaran
exports.listRiderOrders = onCall({ region: REGION }, async (req) => {
  const uid = requireAuth(req);
  if (Date.now() - tbLast > 60e3) { tbLast = Date.now(); tolong.proses(Date.now()).catch((e) => console.error("tbProses", e.message)); }
  const riderSnap = await db.ref("riders/" + uid).once("value");
  const rider = riderSnap.val() || {};
  if (rider.approved !== true || rider.suspended === true) {
    throw new HttpsError("permission-denied", "Akaun Rider belum diluluskan atau sedang digantung.");
  }
  const [ordersSnap, dispSnap] = await Promise.all([db.ref("orders").orderByChild("status").equalTo("baru").once("value"), db.ref("dispatch").once("value")]);
  const mineSnap = await db.ref("orders").orderByChild("riderUid").equalTo(uid).once("value");
  const all = Object.assign({}, ordersSnap.val() || {}, mineSnap.val() || {});
  const disp = dispSnap.val() || {}, nowL = Date.now();
  const hadOn = await feat.isOn("hadJarakRider"); let jauh = 0;
  const result = {};
  for (const [id, o] of Object.entries(all)) {
    if (!o || typeof o !== "object") continue;
    const available = o.status === "baru" && !o.riderUid;
    const assigned = o.riderUid === uid;
    if (!available && !assigned) continue;
    if (available && o.payHold) continue;                              // Transfer/QR belum disahkan
    if (available && !canSee(disp[id], uid, nowL)) continue;          // tempoh eksklusif Rider terdekat
    if (available && hadOn && !dalamHad(o, rider)) { jauh++; continue; }   // 📏 had jarak Rider (suis hadJarakRider)
    result[id] = {
      ref: String(o.ref || id).slice(0, 40),
      createdAt: Number(o.createdAt || 0),
      status: String(o.status || ""),
      riderUid: assigned ? uid : null,
      service: String(o.service || "").slice(0, 40),
      vehicle: String(o.vehicle || "").slice(0, 20),
      pick: o.pick && { lat: Number(o.pick.lat), lng: Number(o.pick.lng), addr: String(o.pick.addr || "").slice(0, 200) },
      drop: o.drop && { lat: Number(o.drop.lat), lng: Number(o.drop.lng), addr: String(o.drop.addr || "").slice(0, 200) },
      km: Number(o.km || 0),
      rain: o.rain === true,
      rainFee: Number(o.rainFee || 0),
      price: Number(o.price || 0),
      pay: String(o.pay || ""),
      itemEst: Number(o.itemEst || 0),
      need: Number(o.need || 0),
      tip: Number(o.tip || 0),
      cashDue: cashDue(o),                                            // jumlah wajib dikutip (pelayan)
      vendorPay: escrowVendorPay(o) || null,                          // escrow: dibayar ke kedai dari wallet semasa ambil barang
      vendorPaidAt: assigned ? Number(o.vendorPaidAt || 0) || null : null,
      cashCollectedAt: assigned ? Number(o.cashCollectedAt || 0) || null : null,
      cashIssue: assigned && o.cashIssue ? { at: Number(o.cashIssue.at || 0), resolvedAt: Number(o.cashIssue.resolvedAt || 0) || null } : null,
      riderPay: Number(o.riderPay || 0),
      notes: assigned ? String(o.notes || "").slice(0, 300) : "",
      arahan: assigned && o.arahan ? { t: String(o.arahan.t || "").slice(0, 500), at: Number(o.arahan.at || 0) } : null,   // 💬 arahan pelanggan
      name: assigned ? String(o.name || "").slice(0, 80) : "",   // nama pelanggan hanya selepas Rider terima (privasi tawaran)
      t: o.t && typeof o.t === "object" ? o.t : {},
      offered: !!(disp[id] && disp[id].candidates && disp[id].candidates[uid] != null),
      pickPhoto: o.pickPhoto || null, dropPhoto: o.dropPhoto || null, dropCode: o.dropCode || null, pinSalah: assigned && o.pinSalah ? { at: Number(o.pinSalah.at || 0), lat: Number(o.pinSalah.lat), lng: Number(o.pinSalah.lng) } : null, pinBantuan: assigned && o.pinBantuan ? { at: Number(o.pinBantuan.at || 0) } : null, parcel: o.parcel && typeof o.parcel === "object" ? { jenisN: String(o.parcel.jenisN || "").slice(0, 40), nilai: Number(o.parcel.nilai) || 0 } : null, arrivedAt: o.arrivedAt || null, arrivedDropAt: o.arrivedDropAt || null,
      titik: o.titik && typeof o.titik === "object" ? { nama: String(o.titik.nama || "").slice(0, 60), jam: String(o.titik.jam || "").slice(0, 60) } : null,
      tb: o.tb && typeof o.tb === "object" ? { kedai: String(o.tb.kedai || "").slice(0, 80), list: (o.tb.list || []).slice(0, 20), had: Number(o.tb.had || 0), gantiN: String(o.tb.gantiN || ""), resit: assigned && o.tb.resit ? o.tb.resit : null, prepaid: o.tb.prepaid === true, tuntut: assigned && o.tb.tuntut ? { state: o.tb.tuntut.state, rider: o.tb.tuntut.rider == null ? null : o.tb.tuntut.rider, autoAt: o.tb.tuntut.autoAt } : null } : null,
      // Status kedai (Marketplace) supaya Rider nampak bila barang boleh diambil — tiada data peribadi kedai.
      marketplace: !!(o.marketplace && o.marketplace.vendorUid),
      vendorStatus: o.marketplace ? String(o.vendorStatus || "") : null, siapPada: assigned ? Number(o.siapPada || 0) || null : null,
      vendorCheck: o.marketplace && o.vendorCheck ? { done: Number(o.vendorCheck.done || 0), total: Number(o.vendorCheck.total || 0) } : null
    };
  }
  return Object.assign({ orders: result, serverTime: Date.now() }, hadOn ? { hadKm: HAD_KM, jauh, perluLokasi: !(Number.isFinite(+rider.lat) && Number.isFinite(+rider.lng)) } : {});
});

function normalizeMsisdn(raw) {
  let n = String(raw || "").replace(/[^\d]/g, "");
  if (n.startsWith("0")) n = "60" + n.slice(1);
  if (!n.startsWith("60") || n.length < 10 || n.length > 12) {
    throw new HttpsError("invalid-argument", "Masukkan nombor Malaysia yang sah, contoh 0123456789.");
  }
  return n;
}
function otpDigest(uid, phone, otp) {
  return crypto.createHmac("sha256", WA_OTP_PEPPER.value()).update(uid + "|" + phone + "|" + otp).digest("hex");
}

/** Sends a Meta-approved WhatsApp Authentication template OTP. */
exports.startWhatsAppOtp = onCall({
  region: REGION,
  secrets: [WA_ACCESS_TOKEN, WA_PHONE_NUMBER_ID, WA_OTP_PEPPER]
}, async (req) => {
  const uid = requireAuth(req);
  const phone = normalizeMsisdn(req.data && req.data.phone);
  const now = Date.now();
  const existingUid = (await db.ref("customerPhoneIndex/" + phone).once("value")).val();
  if (existingUid) {
    const existingProfile = (await db.ref("customers/" + existingUid).once("value")).val() || {};
    if (existingProfile.status === "blocked") throw new HttpsError("permission-denied", "Nombor ini disekat oleh Pasukan MYRIDERKU.");
  }
  const phoneCooldownRef = db.ref("privatePhoneOtpPhoneIndex/" + phone);
  const phoneCooldown = await tx(phoneCooldownRef, v => {
    if (v && Number(v.lastSentAt) && now - Number(v.lastSentAt) < 60000) return;
    return { lastSentAt: now, uid };
  });
  if (!phoneCooldown.committed) {
    throw new HttpsError("resource-exhausted", "Nombor ini baru menerima OTP. Sila tunggu 60 saat.");
  }
  const ref = db.ref("privatePhoneOtp/" + uid);
  // Reserve cooldown atomically BEFORE contacting Meta to prevent parallel send spam.
  const reservation = await tx(ref, v => {
    v = v || {};
    if (v.lastSentAt && now - Number(v.lastSentAt) < 60000) return;
    return { phone, lastSentAt: now, sending: true, attempts: 0, verified: false };
  });
  if (!reservation.committed) {
    throw new HttpsError("resource-exhausted", "Sila tunggu 60 saat sebelum meminta kod baharu.");
  }
  const otp = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
  const token = WA_ACCESS_TOKEN.value();
  const phoneNumberId = WA_PHONE_NUMBER_ID.value();
  const graphVersion = process.env.META_GRAPH_VERSION || "v27.0";
  const templateName = process.env.WA_OTP_TEMPLATE_NAME || "myriderku_otp";
  const templateLanguage = process.env.WA_OTP_TEMPLATE_LANGUAGE || "en";
  const url = `https://graph.facebook.com/${graphVersion}/${phoneNumberId}/messages`;
  // This payload is for an approved AUTHENTICATION template with a COPY_CODE OTP button.
  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: phone,
    type: "template",
    template: {
      name: templateName,
      language: { code: templateLanguage },
      components: [
        { type: "body", parameters: [{ type: "text", text: otp }] },
        { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: otp }] }
      ]
    }
  };
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("WhatsApp Cloud API send failed", response.status, result);
      await ref.update({ sending: false, sendFailedAt: Date.now() });
      throw new HttpsError("unavailable", "WhatsApp gagal menghantar kod. Semak nombor atau cuba sebentar lagi.");
    }
    await ref.update({
      digest: otpDigest(uid, phone, otp),
      expiresAt: now + 5 * 60 * 1000,
      sending: false,
      attempts: 0,
      verified: false,
      messageId: result.messages && result.messages[0] && result.messages[0].id || null
    });
    return { ok: true, expiresInSeconds: 300, retryAfterSeconds: 60 };
  } catch (e) {
    if (e instanceof HttpsError) throw e;
    await ref.update({ sending: false, sendFailedAt: Date.now() });
    console.error("WhatsApp Cloud API request error", e);
    throw new HttpsError("unavailable", "Sambungan WhatsApp tidak berjaya. Cuba semula selepas 60 saat.");
  }
});

/** Verifies the OTP and records the verified phone against the authenticated UID. */
exports.verifyWhatsAppOtp = onCall({
  region: REGION,
  secrets: [WA_OTP_PEPPER]
}, async (req) => {
  const tempUid = requireAuth(req);
  const phone = normalizeMsisdn(req.data && req.data.phone);
  const otp = String(req.data && req.data.otp || "").replace(/\D/g, "");
  if (!/^\d{6}$/.test(otp)) throw new HttpsError("invalid-argument", "Kod OTP mesti 6 digit.");
  const otpRef = db.ref("privatePhoneOtp/" + tempUid);
  let outcome = "invalid";
  const tx = await txn(otpRef, v => {
    outcome = "expired";
    if (v === null) return v; // [P1]
    if (v.phone !== phone || v.verified || Number(v.expiresAt) < Date.now() || Number(v.attempts || 0) >= 5) {
      outcome = "expired"; return;
    }
    const expected = String(v.digest || ""), actual = otpDigest(tempUid, phone, otp);
    const ok = expected.length === actual.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(actual));
    if (!ok) { v.attempts = Number(v.attempts || 0) + 1; outcome = "wrong"; return v; }
    v.verified = true; v.verifiedAt = Date.now(); outcome = "verified"; return v;
  });
  if (outcome !== "verified" || !tx.committed) {
    const messages = { expired:"Kod tamat tempoh atau had cubaan dicapai. Minta kod baharu.", wrong:"Kod tidak tepat. Semak semula kod WhatsApp." };
    throw new HttpsError("failed-precondition", messages[outcome] || "Pengesahan gagal.");
  }

  // Claim the phone number exactly once. The index is the uniqueness lock.
  const indexRef = db.ref("customerPhoneIndex/" + phone);
  const claim = await txn(indexRef, existing => existing || tempUid);
  if (!claim.committed) throw new HttpsError("aborted", "Nombor telefon sedang digunakan. Cuba semula.");
  const customerUid = String(claim.snapshot.val());
  const customerRef = db.ref("customers/" + customerUid);
  const existing = (await customerRef.once("value")).val() || {};
  if (existing.status === "blocked") {
    throw new HttpsError("permission-denied", "Nombor ini disekat oleh Pasukan MYRIDERKU. Hubungi Pasukan Sokongan MYRIDERKU untuk semakan.");
  }
  if (existing.phone && existing.phone !== phone) {
    throw new HttpsError("failed-precondition", "Akaun ini telah dipautkan kepada nombor telefon lain.");
  }
  await customerRef.update({
    phone, phoneVerified:true, phoneVerifiedAt:Date.now(),
    status: existing.status || "active",
    createdAt: existing.createdAt || Date.now(),
    lastLoginAt:Date.now(),
    ...(existing.name ? {} : { profileComplete:false })
  });
  const customToken = await getAuth().createCustomToken(customerUid, { customer:true, phoneVerified:true });
  return { ok:true, verified:true, customToken, uid:customerUid, existingAccount:customerUid !== tempUid,
    profileComplete:existing.profileComplete===true, name:existing.name||"", address:existing.address||"" };
});


/* ===================== V93: modul tambahan ===================== */
const customerCallables = require("./customer");
exports.listCustomerOrders = onCall({ region: REGION }, (req) => customerCallables.listCustomerOrders(db, requireAuth(req), req.data));
exports.customerCancelOrder = onCall({ region: REGION }, async (req) => {
  const r = await customerCallables.customerCancelOrder(db, requireAuth(req), req.data);
  dispatchApi.clearOffers(String(req.data && req.data.orderId)).catch(() => {});
  await pulangkan(String(req.data && req.data.orderId), null);
  return r;
});

const kegemaranApi = require("./kegemaran")(db, requireAuth, { feat: { isOn: (k) => feat.isOn(k) } });   /* ❤️ Rider Kegemaran */
const dispatchApi = require("./dispatch")(db, requireAuth, (k) => feat.isOn(k), kegemaranApi);
exports.riderKegemaran = onCall({ region: REGION }, kegemaranApi.riderKegemaran);
exports.riderDeclineOrder = onCall({ region: REGION }, dispatchApi.riderDeclineOrder);

const arahan = require("./arahan")(db, { isOn: (k) => feat.isOn(k), push: (u, r, m) => push.toUser(u, r, m), keWa: (id, r, t) => wabot.keCust(id, r, t), peserta: (id) => chat.peserta(id), simpan: (...x) => chat.simpan(...x) });   /* 💬 Arahan Terus kepada Rider (suis arahanRider, lalai MATI) */
const chat = require("./chat")(db, requireAuth, isAdmin, arahan.baru);
exports.chatSend = onCall({ region: REGION }, chat.chatSend);
exports.chatFetch = onCall({ region: REGION }, chat.chatFetch);

const shops = require("./shops")(db, requireAuth, isAdmin, { feat: () => feat });
exports.vendorSetCover = onCall({ region: REGION }, shops.vendorSetCover);
exports.shopCover = onRequest({ region: REGION }, shops.shopCover);
/* Enjin Pertumbuhan Auto (seo.js): halaman kedai SEO + pratonton pautan, sitemap auto, siaran Telegram harian (fail-closed). */
/* Halaman Kawasan & Kategori (kawasan.js): /k, /k/<kawasan>, /k/<kawasan>/<kategori> — data kedai sebenar, masuk sitemap. */
const kawasan = require("./kawasan")(db, { landing: process.env.APP_LANDING_URL || "https://riderkb-fe7e1.web.app/" });
exports.areaPage = onRequest({ region: REGION }, kawasan.areaPage);
const seo = require("./seo")(db, { landing: process.env.APP_LANDING_URL || "https://riderkb-fe7e1.web.app/", kawasan });
exports.shopPage = onRequest({ region: REGION }, seo.shopPage);
exports.sitemap = onRequest({ region: REGION }, seo.sitemap);
exports.robotsTxt = onRequest({ region: REGION }, seo.robotsTxt);
/* Kongsi Jejak: pautan jejak awam bertoken untuk penerima (data ringkas sahaja) */
const trackShare = require("./trackshare")(db, requireAuth, isAdmin);
exports.trackShareCreate = onCall({ region: REGION }, trackShare.trackShareCreate);
exports.trackPublic = onRequest({ region: REGION }, trackShare.trackPublic);
exports.rateOrder = onCall({ region: REGION }, shops.rateOrder);
exports.adminRebuildShopRatings = onCall({ region: REGION, timeoutSeconds: 300 }, shops.adminRebuildShopRatings);

// PRO V2 — Mata Prestasi, Peringkat & Ranking (data sebenar; tiada wang)
const perf = require("./perf")(db, requireAuth, isAdmin, { feat: () => feat, samaran: () => samaran });
/* ✅ Bukti Kepercayaan (yakin.js): angka sebenar, lencana disahkan, masa balas — suis buktiPercaya */
const buktiP = require("./yakin")(db, { feat: () => feat });
exports.yakin = onCall({ region: REGION, timeoutSeconds: 120 }, buktiP.api.bukti);
/* 🕌 Waktu Solat (solat.js): data rasmi e-Solat JAKIM, cache mingguan setiap zon — suis waktuSolat */
const solatM = require("./solat")(db, { feat: () => feat });
exports.solat = onCall({ region: REGION, timeoutSeconds: 30 }, solatM.api.solat);
/* Kunci Ciri (suis Admin, dikuatkuasa backend). Semakan kesediaan Billplz dipasang selepas rahsia ditakrifkan di bawah. */
const featChecks = {};
const feat = require("./features")(db, isAdmin, featChecks);
const samaran = require("./samaran")(db, requireAuth, isAdmin, feat, { screen: require("./social").screen });   /* 🎭 nama samaran Komuniti & ranking (suis namaSamaran, lalai MATI) */
exports.samaran = onCall({ region: REGION }, async (req) => samaran.api.samaran(req));
const PERF_OFF = "Prestasi & Ranking dihentikan sementara oleh Pasukan MYRIDERKU.";
exports.perfMe = onCall({ region: REGION, timeoutSeconds: 120 }, async (req) => { await feat.require("prestasi", PERF_OFF); return perf.perfMe(req); });
exports.perfBoard = onCall({ region: REGION, timeoutSeconds: 120 }, async (req) => { await feat.require("prestasi", PERF_OFF); return perf.perfBoard(req); });
/* 🕖 Waktu Operasi & 🚫 Batal Tanpa Rider (operasi.js; suis waktuOperasi & batalTanpaRider, lalai MATI). Sapuan malas berdikit ≤ 5 minit. */
async function afterBatal(id) {   // selepas batal sistem/WhatsApp: tarik tawaran Rider + notifikasi app & WhatsApp (sekali sahaja setiap status)
  const o = (await db.ref("orders/" + id).once("value")).val(); if (!o) return;
  dispatchApi.clearOffers(String(id)).catch(() => {});
  await Promise.all([push.onOrder(id, { status: "baru" }, o).catch(() => {}), wabot.onOrder(id, { status: "baru" }, o).catch(() => {})]);
}
const operasi = require("./operasi")(db, { feat, isAdmin, onBatal: afterBatal, sebelum: () => tjd.aktifkan(),
  amaranAdmin: async (id, o, minit, dibatal) => {   // 🚨 kepada Admin: push + WhatsApp pemilik (percuma dalam tetingkap 24 jam)
    const ref = String(o.ref || id).slice(0, 30), t = dibatal ? "🚫 " + ref + " dibatal auto (tiada Rider " + minit + " minit). Pelanggan telah dimaklumkan." : "🚨 " + ref + " belum diterima Rider (" + minit + " minit). Tugaskan Rider, lanjutkan atau batal.";
    await Promise.all([push.toAdmins({ title: dibatal ? "🚫 Pesanan dibatal auto" : "🚨 Pesanan tanpa Rider", body: t, url: "admin-ciri.html#ptrCard", tag: "ptr-" + id, wa: false }, "ptr").catch(() => {}), wabot.amaran(t + " Admin → Kunci Ciri → Pesanan Tanpa Rider.").catch(() => {})]);
  },
  tawarSemula: async (id, o) => {   // 🔁 minit ke-15: tawar semula kepada Rider online + push kepada Rider diluluskan yang offline (≤ 40, dalam 25 km)
    await dispatchApi.offer(id, o).catch(() => {});
    const R = (await db.ref("riders").once("value")).val() || {}, P = o.pick || {}, d = (r) => (Number.isFinite(+r.lat) && Number.isFinite(+P.lat) ? Math.hypot((+r.lat - +P.lat) * 111, (+r.lng - +P.lng) * 111 * Math.cos(+P.lat * Math.PI / 180)) : 0);
    const ids = Object.entries(R).filter(([, r]) => r && r.approved === true && r.suspended !== true && d(r) <= 25).map(([u]) => u).slice(0, 60);
    await Promise.all(ids.map((u) => push.toUser(u, ["rider"], { title: "🛵 Ada pesanan menunggu Rider", body: "Pesanan berhampiran belum diterima. Buka app & tekan Online untuk menerimanya.", url: "rider.html", tag: "ptr-" + id }).catch(() => {})));
    const km = Number(o.km || 0);
    await wabot.amaranRider(ids, "🛵 *Ada pesanan menunggu Rider!*\n" + String(o.ref || id).slice(0, 30) + (km ? " · " + km.toFixed(1) + " km" : "") + "\nBuka app & tekan *Online* untuk terima:").catch(() => {});
  },
  bertugas: () => wabot.bertugas() });
exports.waktuOperasi = onCall({ region: REGION }, operasi.api);
/* 📅 Tempahan Berjadual (tempahjadual.js; suis tempahJadual, lalai MATI). Pengaktifan: sapuan malas (≤ 1 minit) + cron jadualAktif setiap 5 minit. */
const tjd = require("./tempahjadual")(db, { feat, isAdmin, jam: () => operasi.jam(),
  kiraHujan: async (o) => {   // caj hujan RM2 — formula sama seperti createCustomerOrder (tiada perubahan formula)
    const fare = money(o.fare || 0), rainFee = 2, price = Math.round((fare + rainFee) * 100) / 100, itemEst = money(o.itemEst || 0);
    const riderPay = o.formula === fin.FORMULA_VERSION ? fin.splitDelivery({ fare, rainFee }).rm.rider : Math.round(price * 80) / 100;
    const p = { rain: true, rainFee, price, riderPay };
    if (o.pay === "cash") p.need = Math.max(Math.round((fare + rainFee + itemEst) * 100) / 100, Number(o.need || 0));
    return p;
  },
  onAktif: async (id) => {   // kini 'baru': tawaran Rider + notifikasi (cron/sapuan tidak melalui inline-triggers)
    const o = (await db.ref("orders/" + id).once("value")).val(); if (!o) return;
    await dispatchApi.offer(id, o).catch((e) => console.error("jadual offer", id, e));
    await Promise.all([push.onOrder(id, { status: "jadual" }, o).catch(() => {}), wabot.onOrder(id, { status: "jadual" }, o).catch(() => {})]);
  },
  ingat: async (id, o, bila) => {   // ⏰ 60 minit sebelum: Admin + Rider bertugas
    const t = "📅 Tempahan berjadual " + String(o.ref || id).slice(0, 30) + " · " + bila + (o.km ? " · " + Number(o.km).toFixed(1) + " km" : "");
    const B = (await db.ref("wa/rider").once("value")).val() || {};
    await Promise.all([push.toAdmins({ title: "📅 Tempahan berjadual 1 jam lagi", body: t, url: "admin-ciri.html#tjCard", tag: "tj-" + id, wa: false }, "ptr").catch(() => {}),
      wabot.amaran(t + ". Pastikan ada Rider bertugas.").catch(() => {}),
      wabot.amaranRider(Object.keys(B), "📅 *Tempahan berjadual 1 jam lagi*\n" + t + "\nPastikan anda *Online* untuk menerimanya:").catch(() => {})]);
  },
  onTukar: async (id, bila) => {
    const o = (await db.ref("orders/" + id).once("value")).val(); if (!o) return;
    await push.toAdmins({ title: "📅 Masa tempahan ditukar", body: String(o.ref || id).slice(0, 30) + " → " + bila, url: "admin-ciri.html#tjCard", tag: "tj-" + id }, "ptr").catch(() => {});
  } });
exports.tempahJadual = onCall({ region: REGION }, tjd.api);
exports.featureFlags = onCall({ region: REGION }, async (req) => { await operasi.sapuMalas(); await siapAuto.sapu(false).catch((e) => console.error("siapAuto", e)); return feat.api.featureFlags(req); });
/* Komuniti MYRIDERKU (modul berasingan; tiada kaitan dengan tempahan/pembayaran/wallet). */
/* Notifikasi push telefon (FCM) — fail-closed sehingga Admin tetapkan kunci Web Push & aktifkan suis pushTelefon. */
const push = require("./push")(db, isAdmin, feat);
featChecks.pushTelefon = () => push.ready();
const tanyaKedai = require("./tanyakedai")(db, requireAuth, feat, push);   /* 🔔 pelanggan ingatkan / hubungi kedai */
exports.tanyaKedai = onCall({ region: REGION }, tanyaKedai.api.tanyaKedai);
exports.pushConfig = onCall({ region: REGION }, push.api.pushConfig);
exports.pushRegister = onCall({ region: REGION }, push.api.pushRegister);
exports.pushUnregister = onCall({ region: REGION }, push.api.pushUnregister);
exports.vendorBaharu = onCall({ region: REGION }, push.api.vendorBaharu);
exports.adminPush = onCall({ region: REGION }, push.api.adminPush);
/* Pencetus RTDB BERASINGAN: hanya membaca perubahan dan menghantar push. Tidak menulis ke pesanan, wallet atau ledger;
   ralat push tidak menjejaskan tempahan. */
const { onValueWritten } = require("firebase-functions/v2/database");
const RTDB_INSTANCE = process.env.RTDB_INSTANCE || "riderkb-fe7e1-default-rtdb";
exports.pushOnOrder = onValueWritten({ ref: "/orders/{id}", instance: RTDB_INSTANCE, region: REGION }, (e) => Promise.all([push.onOrder(e.params.id, e.data.before.val(), e.data.after.val()), arahan.onOrder(e.params.id, e.data.before.val(), e.data.after.val()).catch((x) => console.error('arahan', x))]));
exports.pushOnDispatch = onValueWritten({ ref: "/dispatch/{id}", instance: RTDB_INSTANCE, region: REGION }, (e) => push.onDispatch(e.params.id, e.data.before.val(), e.data.after.val()));
exports.pushOnVorder = onValueWritten({ ref: "/vorders/{v}/{id}", instance: RTDB_INSTANCE, region: REGION }, (e) => Promise.all([push.onVorder(e.params.v, e.params.id, e.data.before.val(), e.data.after.val()), wabot.onVorder(e.params.v, e.params.id, e.data.before.val(), e.data.after.val()).catch((x) => console.error('waOnVorder', x))]));
/* Gambar Komuniti → Cloudinary (socialmedia.js). Nilai Cloudinary dibaca secara malas (ditakrif di bawah, bahagian Gambar produk). */
/* Kunci Cloudinary dibersihkan (tanda petik, ruang, awalan NAMA=, CLOUDINARY_URL) — satu sumber untuk semua modul. */
const cldCreds = require("./lib/cldcred").wrap({ cloudName: () => CLOUDINARY_CLOUD_NAME.value(), apiKey: () => CLOUDINARY_API_KEY.value(), apiSecret: () => CLOUDINARY_API_SECRET.value() });
const socialCld = cldCreds;
const social = require("./social")(db, requireAuth, isAdmin, feat, () => perf.stats(false), push, socialCld, samaran);
/* 🛍️ Pasar MYRIDERKU (pasar.js): jual-beli orang awam + chat; gambar Cloudinary; wang barang tidak melalui MYRIDERKU; suis pasar lalai MATI. */
const pasarM = require("./pasar")(db, requireAuth, isAdmin, { feat, push, media: social.media, screen: require("./social").screen });
exports.pasar = onCall({ region: REGION, timeoutSeconds: 120, memory: "512MiB", secrets: ["CLOUDINARY_API_SECRET"] }, pasarM.api.pasar);
exports.social = onCall({ region: REGION, timeoutSeconds: 120, memory: "512MiB", secrets: ["CLOUDINARY_API_SECRET"] }, social.api.social);
/* 📸 Foto Profil (fotoprofil.js; suis fotoProfil, lalai MATI): foto pasport Rider (diluluskan Admin) & logo Vendor — Cloudinary melalui social.media. */
exports.fotoProfil = onCall({ region: REGION, timeoutSeconds: 120, memory: "512MiB", secrets: ["CLOUDINARY_API_SECRET"] }, require("./fotoprofil")(db, { requireAuth, isAdmin, feat, media: social.media, push }).api);
exports.adminSocial = onCall({ region: REGION, timeoutSeconds: 300, memory: "512MiB", secrets: ["CLOUDINARY_API_SECRET"] }, social.api.adminSocial);
/* Ikuti Kedai: menu / promosi baharu → notifikasi pengikut. BACA SAHAJA vmenu & vshops; ralat tidak menjejaskan Marketplace. */
exports.socialOnMenu = onValueWritten({ ref: "/vmenu/{v}/{id}", instance: RTDB_INSTANCE, region: REGION }, (e) => social.onMenu(e.params.v, e.params.id, e.data.before.val(), e.data.after.val()));
exports.socialOnShopPromo = onValueWritten({ ref: "/vshops/{v}/promo", instance: RTDB_INSTANCE, region: REGION }, (e) => social.onShopPromo(e.params.v, e.data.before.val(), e.data.after.val()));
/* Cabaran Mingguan: juara diberi LENCANA setiap Ahad 23:55 waktu Malaysia (sekali seminggu; tiada wang). */
const { onSchedule } = require("firebase-functions/v2/scheduler");
exports.socialWeeklyAward = onSchedule({ schedule: "55 23 * * 0", timeZone: "Asia/Kuala_Lumpur", region: REGION, memory: "512MiB", timeoutSeconds: 300 }, async () => { await social.awardWeek(); });
exports.adminPerfConfig = onCall({ region: REGION, timeoutSeconds: 300 }, perf.adminPerfConfig);

// PRO V2 — MYRIDERKU AI (bebas penyedia; kunci dalam Secret Manager; fail-closed)
const AI_API_KEY = defineSecret("AI_API_KEY");
const ai = require("./ai")(db, requireAuth, isAdmin, AI_API_KEY);
exports.aiStatus = onCall({ region: REGION, secrets: [AI_API_KEY] }, ai.aiStatus);
exports.aiAsk = onCall({ region: REGION, secrets: [AI_API_KEY], timeoutSeconds: 60 }, ai.aiAsk);
exports.adminAiConfig = onCall({ region: REGION, secrets: [AI_API_KEY] }, ai.adminAiConfig);
exports.adminAiUsage = onCall({ region: REGION }, ai.adminAiUsage);

/* Video Affiliate (affvideo.js): pautan video TikTok/YouTube/Facebook/Instagram → semakan Pasukan Pengesahan → dipaparkan di kedai (kos sifar). */
const affVid = require("./affvideo")(db, requireAuth, isAdmin, { notify: (uid, title, body) => push.toUser(uid, null, { title, body, url: "pembimbing.html#video", tag: "affvideo" }) });
exports.affVideo = onCall({ region: REGION }, affVid.affVideo);
/* ⚡ Flash Sale Vendor (flash.js): harga Flash disahkan di pelayan (priceCart); kuota pelayan sahaja; suis flashSale lalai MATI. */
const selesa = require("./selesa")(db, requireAuth, { feat, push });   /* ⏸️ Rehat · ❤️ Kegemaran · 🛡️ Kongsi Syif */
exports.rehatKedai = onCall({ region: REGION }, selesa.rehatKedai);
exports.kegemaran = onCall({ region: REGION }, selesa.kegemaran);
exports.kongsiSyif = onCall({ region: REGION }, selesa.kongsiSyif);
const flash = require("./flash")(db, requireAuth, isAdmin, { feat, push, selesa });
exports.flash = onCall({ region: REGION, timeoutSeconds: 60 }, flash.api.flash);
/* 🎟️ Baucar Kedai (voucher.js), 🛒 Troli Tertinggal (troli.js), 👥 Pesan Bersama (grup.js) — suis lalai MATI. */
/* 🎁 Ganjaran & VIP (Fasa 1) — mata & tahap daripada pesanan selesai sebenar; tiada perubahan harga/komisen/wallet. */
const vip = require("./vip")(db, requireAuth, isAdmin, { feat });
exports.vip = onCall({ region: REGION, timeoutSeconds: 60 }, vip.api.vip);
const voucher = require("./voucher")(db, requireAuth, isAdmin, { feat, vip });
exports.voucher = onCall({ region: REGION }, voucher.api.voucher);
/* 🎫 Kad Cop Setia (cop.js) & 📣 Siaran Kedai (siaran.js) — suis kadCop / siaranKedai, lalai MATI. */
const cop = require("./cop")(db, requireAuth, isAdmin, { feat, push });
exports.kadCop = onCall({ region: REGION }, cop.api.kadCop);
const siaran = require("./siaran")(db, requireAuth, isAdmin, { feat, push, screen: require("./social").screen });
exports.siaranKedai = onCall({ region: REGION }, siaran.api.siaranKedai);
/* 🔔 Beritahu Bila Kedai Buka & 🧾 Pesan di Kaunter (bilabuka.js) — suis bilaBuka / pesanKaunter, lalai MATI. */
exports.bilaBuka = onCall({ region: REGION }, require("./bilabuka")(db, requireAuth, isAdmin, { feat, push }).api.bilaBuka);
/* 📰 Berita Kawasan (berita.js) — suis beritaKawasan, lalai MATI. Data sebenar sahaja. */
exports.berita = onCall({ region: REGION }, require("./berita")(db, requireAuth, isAdmin, { feat }).api.berita);
/* 🏆 Raja Jemput (raja.js) — suis rajaJemput, lalai MATI. Tiada wang disentuh. */
const rajaApi = require("./raja")(db, requireAuth, isAdmin, { feat, push, samaran }).api;
exports.rajaJemput = onCall({ region: REGION }, async (req) => samaran.bersih(await rajaApi.rajaJemput(req)));
/* ✨ Untuk Anda + 💛 Kami Rindu Anda (untuk.js) — suis untukAnda / kamiRindu, lalai MATI. Tiada wang disentuh. */
const untukM = require("./untuk")(db, requireAuth, isAdmin, { feat, push });
exports.untukAnda = onCall({ region: REGION }, untukM.api.untukAnda);
/* 📅 Peringatan Penting + 🤲 doa (ingat.js) — suis peringatanPenting, lalai MATI. Tiada wang. */
const semangat = require("./semangat")(db, requireAuth, { base: (process.env.APP_LANDING_URL || "https://myriderku.com/").replace(/\/?$/, "/"), feat, push, isAdmin, accountCreated: async (uid) => Date.parse((await getAuth().getUser(uid)).metadata.creationTime) });   /* 🤍 Sambutan & Semangat (suis sambutanSemangat, lalai MATI) */
exports.semangat = onCall({ region: REGION }, semangat.api);
exports.semangatHarian = onSchedule({ schedule: "17 11 * * *", timeZone: "Asia/Kuala_Lumpur", region: REGION, timeoutSeconds: 300 }, async () => { await semangat.daily(Date.now()); });
const wabot = require("./wabot")(db, { base: (process.env.APP_LANDING_URL || "https://myriderku.com/").replace(/\/?$/, "/"), feat, isAdmin, operasi, onBatal: afterBatal, semangat: semangat.balasWa, arahan: arahan.dariWa, sah: (...x) => sahno.dariWa(...x), notis: (m) => push.toAdmins(m, 'wa') });   /* 💬 Bot WhatsApp Tempahan (suis waBot, lalai MATI) */
semangat.setWa(wabot);
push.setWa((m) => wabot.amaran('*' + m.title + '*\n' + (m.body || '') + (m.tambah ? '\n' + m.tambah : ''), { url: m.url, utama: m.utama === true }));   // 🔔 semua notis Admin turut ke WhatsApp pemilik (suis waPlus)
exports.sosRider = onCall({ region: REGION }, require("./sos")(db, requireAuth, { push }));   // 🆘
const sahno = require("./sahno")(db, { isOn: (k) => feat.isOn(k), txn, norm: normalizeMsisdn, providerOf: custGuard.providerOf });   /* ✅ Pengesahan nombor melalui WhatsApp (suis sahTelefon + sahTunai, lalai MATI) */
custGuard.perluSah = sahno.perlu;
const tong = require("./tong")(db, { isOn: (k) => feat.isOn(k), isAdmin, txn });   /* 🗑️ Tong Sampah 30 hari (suis tongSampah, lalai MATI) */
const siapAuto = require("./siapauto")(db, { isOn: (k) => feat.isOn(k), settle: () => settleApi, cop: () => cop, syncParts, push });   /* ✅ Pesanan kedai selesai sendiri 2 jam selepas dihantar (suis selesaiKedaiAuto, lalai MATI) */
exports.tongSampah = onCall({ region: REGION }, tong.api);
exports.sahNombor = onCall({ region: REGION }, sahno.api);
exports.waHook = onRequest({ region: REGION }, wabot.hook);
exports.waPeti = onCall({ region: REGION }, wabot.api);
exports.jemputDekat = onCall({ region: REGION }, require("./jemputdekat")(db, { feat, isAdmin }).api);   /* 🏪 Jemput Kedai Berhampiran (OpenStreetMap, suis jemputDekat, lalai MATI) */
exports.waSambung = onCall({ region: REGION }, wabot.sambung);   /* WhatsApp Plus: pesanan dari pautan WhatsApp → status dihantar ke WhatsApp customer */
exports.waOnOrder = onValueWritten({ ref: "/orders/{id}", instance: RTDB_INSTANCE, region: REGION }, (e) => wabot.onOrder(e.params.id, e.data.before.val(), e.data.after.val()));
const ingat = require("./ingat")(db, requireAuth, { feat, push });
exports.peringatan = onCall({ region: REGION }, ingat.api);
/* 🌅 Peringatan pagi Rider (suis riderBertugas): push kepada semua Rider diluluskan pada awal waktu operasi — taip ON di WhatsApp & tekan Online. */
exports.jadualAktif = onSchedule({ schedule: "*/5 7-19 * * *", timeZone: "Asia/Kuala_Lumpur", region: REGION }, async () => { await tjd.aktifkan(true); });   // 📅 pengaktifan tempahan berjadual (cron-job.org setiap 5 minit)
exports.riderPagi = onSchedule({ schedule: "53 6 * * *", timeZone: "Asia/Kuala_Lumpur", region: REGION }, async () => {
  await wabot.jagaTetingkap(push).catch((e) => console.error("jagaTetingkap", e));   // 💬 kekalkan amaran WhatsApp Admin
  if (!(await feat.isOn("riderBertugas"))) return null;
  const R = (await db.ref("riders").once("value")).val() || {};
  const ids = Object.keys(R).filter((u) => R[u] && R[u].approved === true && R[u].suspended !== true).slice(0, 500);
  await Promise.all(ids.map((u) => push.toUser(u, ["rider"], { title: "🌅 Selamat pagi Rider MYRIDERKU!", body: "Taip ON di WhatsApp MYRIDERKU & tekan Online dalam app untuk mula terima job hari ini.", url: "rider.html", tag: "pagi" }).catch(() => {})));
  return null;
});
exports.operasiSapu = onSchedule({ schedule: "31 19 * * *", timeZone: "Asia/Kuala_Lumpur", region: REGION, timeoutSeconds: 300 }, async () => { await wabot.jagaTetingkap(push).catch((e) => console.error("jagaTetingkap", e)); await operasi.sapu(true); try { await delyvaApi.sapu(); } catch (e) { console.error("delyva sapu", e); } try { await tong.sapu(); } catch (e) { console.error("tong sapu", e); } try { await siapAuto.sapu(true); } catch (e) { console.error("siapAuto sapu", e); } try { await posApi.sapu(); } catch (e) { console.error("posSapu", e); } });   // 🚫 sapuan harian selepas tutup (sandaran kepada sapuan malas)
exports.ingatHarian = onSchedule({ schedule: "23 8 * * *", timeZone: "Asia/Kuala_Lumpur", region: REGION, timeoutSeconds: 300 }, async () => { await ingat.daily(Date.now()); });
const ramal = require("./ramal")(db, requireAuth, { feat, push });   /* 📈 Ramalan Sibuk · 🗓️ Pelan Makan */
exports.ramalanSibuk = onCall({ region: REGION }, ramal.ramalanSibuk);
exports.pelanMakan = onCall({ region: REGION }, ramal.pelanMakan);
exports.pelanRemind = onSchedule({ schedule: "30 7,11,17 * * *", timeZone: "Asia/Kuala_Lumpur", region: REGION, timeoutSeconds: 300 }, async () => { await ramal.pelanRemind(Date.now()); });
exports.rinduHarian = onSchedule({ schedule: "47 11 * * *", timeZone: "Asia/Kuala_Lumpur", region: REGION, memory: "512MiB", timeoutSeconds: 300 }, async () => { await untukM.rindu(Date.now()); });
/* 📈 Laporan Mingguan Vendor (laporan.js, suis laporanMingguan) + 🚀 Pusat Pelancaran Bandar (bandar.js, Admin sahaja, baca sahaja). */
const laporanM = require("./laporan")(db, requireAuth, isAdmin, { feat, push });
exports.laporanVendor = onCall({ region: REGION }, laporanM.api.laporanVendor);
exports.laporanMingguan = onSchedule({ schedule: "13 8 * * 1", timeZone: "Asia/Kuala_Lumpur", region: REGION, memory: "512MiB", timeoutSeconds: 300 }, async () => { await laporanM.run(Date.now()); });
exports.kadQr = onCall({ region: REGION }, require("./kadqr")(db, { feat }).api.kadQr);   /* 📱 Kad QR Saya (kiraan awam) */
const percayaApi = require("./percaya")(db, requireAuth, isAdmin, (k) => feat.isOn(k));
custGuard.trust = percayaApi.sekatTunai;   /* 🛡️ Skor Kepercayaan: Tunai disekat sementara untuk akaun berisiko (suis skorPercaya) */
exports.percaya = onCall({ region: REGION }, percayaApi.percaya);   /* 🛡️ lapor (Rider) · lencana · saya · Admin */
exports.bajet = onCall({ region: REGION }, require("./bajet")(db, requireAuth, { feat }).bajet);   /* 💰 Bajet Saya */
exports.pantas = onCall({ region: REGION }, require("./pantas")(db, requireAuth, isAdmin, { feat }).api.pantas);   /* ⚡ Kedai Pantas · ⏱️ Anggaran Sampai · 🔥 Zon Sibuk */
exports.riderStandby = onCall({ region: REGION }, require("./standby")(db, requireAuth, isAdmin, { feat }).api.riderStandby);   /* 🛵 Rider Standby Kawasan */
exports.waktuNiaga = onCall({ region: REGION }, require("./waktu")(db, requireAuth, isAdmin, { feat }).api.waktuNiaga);   /* ⏰ Waktu Berniaga & Cuti */
exports.bandar = onCall({ region: REGION, memory: "512MiB" }, require("./bandar")(db, requireAuth, isAdmin, { kawasan }).api.bandar);
const troli = require("./troli")(db, requireAuth, isAdmin, { feat, push });
exports.troli = onCall({ region: REGION }, troli.api.troli);
const grup = require("./grup")(db, requireAuth, isAdmin, { feat, push });
exports.grup = onCall({ region: REGION }, grup.api.grup);
/* 🔁 Pesanan Berulang (ulang.js): peringatan push pada hari & slot pilihan pelanggan — tiada caj automatik. Suis: pesananBerulang. */
const ulang = require("./ulang")(db, requireAuth, isAdmin, { feat, push });
exports.ulang = onCall({ region: REGION }, ulang.api.ulang);
/* 🏅 Super Gerai & 📋 Kad Menu Harian Taman (gerai.js). Suis: superGerai, menuHarian. */
const gerai = require("./gerai")(db, requireAuth, isAdmin, { feat, push, kawasan });
exports.gerai = onCall({ region: REGION }, gerai.api.gerai);
/* 📊 Command Intelligence (kpi.js): KPI ulangan, retention D7/D30, keseimbangan kawasan — Admin sahaja. */
const kpi = require("./kpi")(db, isAdmin, { kawasan });
exports.adminKpi = onCall({ region: REGION }, kpi.api.adminKpi);
/* 🏠 Profil Rumah (rumah.js): pedas/alahan/nota tetap → diisi ke catatan checkout. Suis: profilRumah. */
const rumah = require("./rumah")(db, requireAuth, { feat });
exports.rumah = onCall({ region: REGION }, rumah.api.rumah);
/* 🗓️ Pesanan Dijadualkan & 🌙 Mod Ramadan (jadual.js). Suis: jadualPesanan, modRamadan. */
const jadual = require("./jadual")(db, requireAuth, isAdmin, { feat, push, custguard: require("./lib/custguard") });
exports.jadual = onCall({ region: REGION }, jadual.api.jadual);
/* 🗺️ Peta Permintaan Rider (peta.js): data agregat ikut kawasan, tiada harga surge. Suis: petaPermintaan. */
const peta = require("./peta")(db, requireAuth, isAdmin, { feat, kawasan });
exports.petaRider = onCall({ region: REGION }, peta.api.petaRider);
/* 🍱 Tempahan Pukal & Katering Majlis (katering.js): permintaan → kedai terima → bayar dahulu. Suis: tempahanPukal. */
const katering = require("./katering")(db, requireAuth, isAdmin, { feat, push });
exports.katering = onCall({ region: REGION }, katering.api.katering);
const hot = require("./hot")(db, requireAuth, isAdmin, { feat, kawasan });
exports.hot = onCall({ region: REGION }, hot.api.hot);
const tuntutan = require("./tuntutan")(db, requireAuth, isAdmin, { feat, push, media: social.media });
exports.tuntutan = onCall({ region: REGION, timeoutSeconds: 60 }, tuntutan.api.tuntutan);
const penjaga = require("./penjaga")(db, requireAuth, isAdmin, { feat, push, claims: (t) => tuntutan.api.openSummary(t),
  wang: { isOn: (k) => feat.isOn(k), rider: (u, d) => riderStatus(u, d, true), clear: (id) => dispatchApi.clearOffers(id), offer: (id, o) => dispatchApi.offer(id, o), pulang: (id, v) => pulangkan(id, v) } });
const borong = require("./borong")(db, requireAuth, isAdmin, { feat, kawasan, media: social.media, push });
exports.borong = onCall({ region: REGION, timeoutSeconds: 60 }, borong.api.borong);
const cadangan = require("./cadangan")(db, requireAuth, isAdmin, { feat, media: social.media, push });
exports.cadangan = onCall({ region: REGION, timeoutSeconds: 60 }, cadangan.api.cadangan);
const mainanApi = require("./mainan")(db, requireAuth, { feat, samaran, landing: process.env.APP_LANDING_URL || "https://riderkb-fe7e1.web.app/" });
exports.mainan = onCall({ region: REGION }, async (req) => samaran.bersih(await mainanApi.mainan(req)));
exports.cabarPage = onRequest({ region: REGION }, mainanApi.cabarPage);   /* 🎮 Check-in, Game, Liga, Cabar */
const pencapaianApi = require("./pencapaian")(db, requireAuth, isAdmin, { feat });
exports.pencapaian = onCall({ region: REGION }, pencapaianApi.pencapaian);   /* 🏆 Lencana Pencapaian Kedai */
exports.nilaiRider = onCall({ region: REGION }, pencapaianApi.nilaiRider);
exports.masaSedia = onCall({ region: REGION }, pencapaianApi.masaSedia);   /* ⏱️ Masa Sedia Kedai */   /* ⭐ Vendor Nilai Rider */
exports.pinSalah = onCall({ region: REGION }, require("./pinsalah")(db, requireAuth, { isOn: (k) => feat.isOn(k), push, txn }).pinSalah);   /* 📍 Pin lokasi salah (Rider) */
exports.petunjuk = onCall({ region: REGION, timeoutSeconds: 60, secrets: ["CLOUDINARY_API_SECRET"] }, require("./petunjuk")(db, requireAuth, { feat, media: social.media }).petunjuk);   /* 📍 Petunjuk Lokasi Rumah */
const tolong = require("./tolong")(db, requireAuth, isAdmin, { feat, media: social.media, push });
exports.tolong = onCall({ region: REGION, timeoutSeconds: 60 }, tolong.api.tolong);
exports.tbAuto = onSchedule({ schedule: "every 30 minutes", timeZone: "Asia/Kuala_Lumpur", region: REGION, timeoutSeconds: 300 }, async () => { await tolong.proses(Date.now()); });   // 🛍️ sahkan automatik tuntutan Tolong Belikan selepas 2 jam
/* 📍 Titik Ambil + 🛠️ Servis Rumah — di atas aliran Hantar Barang & pesanan kedai sedia ada (harga/komisen/wallet tidak berubah). */
const titik = require("./titik")(db, requireAuth, isAdmin, { feat, push });
exports.titik = onCall({ region: REGION, timeoutSeconds: 60 }, titik.api.titik);
const jana = require("./jana")(db, requireAuth, isAdmin, { feat, perfStats: () => perf.stats(false) });   // cache Prestasi sedia ada (10 minit): tiada imbasan pesanan baharu
exports.jana = onCall({ region: REGION, timeoutSeconds: 30 }, jana.api.jana);   // 📈 Jana Pendapatan: panduan langkah demi langkah (baca sahaja)
const aktif = require("./aktif")(db, requireAuth, isAdmin, { feat });
exports.riderAktif = onCall({ region: REGION, timeoutSeconds: 30 }, aktif.api.riderAktif);
const hadiah = require("./hadiah")(db, requireAuth, isAdmin, { feat });
exports.sumbang = onCall({ region: REGION, timeoutSeconds: 60 }, hadiah.api.sumbang);
const servis = require("./servis")(db, requireAuth, isAdmin, { feat, media: social.media, push });
exports.servis = onCall({ region: REGION, timeoutSeconds: 60 }, servis.api.servis);
const hantar = require("./hantar")(db, requireAuth, { feat, titik });
exports.hantar = onCall({ region: REGION }, hantar.api.hantar);
const kedaipro = require("./kedaipro")(db, requireAuth, isAdmin, { feat, kawasan, media: social.media, push });
exports.kedaiPro = onCall({ region: REGION, timeoutSeconds: 60 }, kedaipro.api.kedaiPro);
const bukti = require("./bukti")(db, requireAuth, { feat, media: social.media });
exports.bukti = onCall({ region: REGION, timeoutSeconds: 60 }, bukti.api.bukti);
exports.penjaga = onCall({ region: REGION, timeoutSeconds: 120, memory: "512MiB" }, penjaga.api.penjaga);
exports.penjagaScan = onSchedule({ schedule: "13 9,14,20 * * *", timeZone: "Asia/Kuala_Lumpur", region: REGION, memory: "512MiB", timeoutSeconds: 300 }, async () => { await payments.sapuPulang(Date.now()).catch((e) => console.error("sapuPulang", e)); await penjaga.api.scheduled(); });
/* MYRIDERKU Wrapped (wrapped.js): ringkasan tahunan peribadi dari pesanan selesai sebenar. Suis: wrapped. */
const wrappedM = require("./wrapped")(db, requireAuth, isAdmin, { feat });
exports.wrapped = onCall({ region: REGION }, wrappedM.api.wrapped);
const beramai = require("./beramai")(db, requireAuth, isAdmin, { feat, push });
exports.beramai = onCall({ region: REGION }, beramai.api.beramai);   // 👥 Beli Beramai-ramai
const kualiti = require("./kualiti")(db, requireAuth, isAdmin, { feat, push });
exports.kualiti = onCall({ region: REGION }, kualiti.kualiti);   // ⏱️ Jaminan Tepat Masa & ⭐ Skor Kualiti Kedai
exports.skorKedai = onSchedule({ schedule: "17 4 * * *", timeZone: "Asia/Kuala_Lumpur", region: REGION, timeoutSeconds: 300 }, async () => { await kualiti.harian(); });
const ebaucarM = require("./ebaucar")(db, requireAuth, isAdmin, { feat, push, cld: cldCreds });
exports.ebaucar = onCall({ region: REGION }, ebaucarM.api.ebaucar);   // 🎁 E-baucar Hadiah
const sibukApi = require("./sibuk")(db, requireAuth, { feat });
const posApi = require("./pos")(db, requireAuth, { feat, push, settle: () => settleApi, cop: () => cop, tahan: (v, id) => delyvaApi.tahan(v, id) });   // 📦 Pos Vendor ke negeri lain (suis posVendor)
exports.kedaiPos = onCall({ region: REGION }, posApi.kedaiPos);
const delyvaApi = require("./delyva")(db, requireAuth, { feat, push, pos: () => posApi });   // 🚚 Delyva: akaun kurier Vendor sendiri (suis delyvaPos)
exports.kedaiDelyva = onCall({ region: REGION }, delyvaApi.kedaiDelyva);
exports.kedaiSibuk = onCall({ region: REGION }, sibukApi.kedaiSibuk);
exports.resit = onCall({ region: REGION }, require("./resit")(db, requireAuth, { feat }).resit);
const mk = require("./marketplace")(db, requireAuth, isAdmin, { feat, baki: { guna: (...a) => tolong.gunaKedai(...a), lepas: (...a) => tolong.lepasKedai(...a), release: (o, v) => k1.releaseExternal(o, v, "kredit") }, sibuk: sibukApi, pos: posApi, kualiti, ebaucar: Object.assign({}, ebaucarM, { release: (o, v) => k1.releaseExternal(o, v, "ebaucar") }), beramai, cabutan: { noteAff: (...a) => cabutan.noteAff(...a) }, affVid, flash, voucher, troli, vip, borong: { forOrder: (a) => borong.forOrder(a) }, servis: { forOrder: (a) => servis.forOrder(a) }, hadiah: { forOrder: (a) => hadiah.forOrder(a), noteOrder: (i, o) => hadiah.noteOrder(i, o) }, jadual: { check: (a) => jadual.check(a), indexOrder: (...a) => jadual.indexOrder(...a) }, katering: { forOrder: (a) => katering.forOrder(a), reserve: (...a) => katering.reserve(...a), release: (...a) => katering.release(...a), orderCancelled: (id) => katering.orderCancelled(id) } });   // jadual: ditakrif selepas grup (suis ciri)
exports.createMarketplaceOrder = onCall({ region: REGION }, async (req) => { if (req.data && req.data.delivery === true) await operasi.wajibBuka(); return mk.createMarketplaceOrder(req); });   // 🕖 penghantaran ikut waktu operasi; Ambil Sendiri tidak terjejas
// 🔁 Langganan Kedai: pra-pesanan harian dicipta melalui createMarketplaceOrder yang SAMA (harga/komisen/escrow tidak berubah)
const langganan = require("./langganan")(db, requireAuth, isAdmin, { feat, push, createOrder: (r) => mk.createMarketplaceOrder(r) });
exports.langganan = onCall({ region: REGION }, langganan.api.langganan);
exports.cancelMarketplaceOrder = onCall({ region: REGION }, async (req) => { const r = await mk.cancelMarketplaceOrder(req); await pulangkan(r.orderId, String(req.data.vendorUid)); return r; });
/** Pesanan dibayar tetapi batal/ditolak → senarai "Perlu Dipulangkan". Tidak pernah melempar: sapuan harian menangkap yang terlepas. */
async function pulangkan(orderId, vendorUid) { try { return await payments.semakPulang(orderId, vendorUid); } catch (e) { console.error("pulangkan", orderId, e); return null; } }
exports.riderSaveProof = onCall({ region: REGION, timeoutSeconds: 60 }, async (req) => ((await bukti.api.on()) && bukti.api.ready()) ? bukti.api.riderProof(req) : mk.riderSaveProof(req));   // 📸 Cloudinary bila Fasa A HIDUP
exports.riderPublishLocation = onCall({ region: REGION }, mk.riderPublishLocation);

/* Liga Duta: persaingan menyebarkan MYRIDERKU (mata daripada hasil sebenar sahaja). */
const duta = require("./duta")(db, requireAuth, { push, samaran });
exports.dutaBoard = onCall({ region: REGION }, async (req) => samaran.bersih(await duta.dutaBoard(req)));
exports.dutaTerimaKasih = onCall({ region: REGION }, duta.terimaKasih);   // 💌 Terima kasih daripada kedai kepada penyebar
exports.dutaDaily = onSchedule({ schedule: "17 11 * * *", timeZone: "Asia/Kuala_Lumpur", region: REGION, timeoutSeconds: 300 }, async () => { await duta.daily(); });
exports.dutaWeekly = onSchedule({ schedule: "5 0 * * 1", timeZone: "Asia/Kuala_Lumpur", region: REGION, timeoutSeconds: 120 }, async () => { await duta.weekly(); });
const pb = require("./pembimbing")(db, requireAuth, isAdmin, {
  duta,
  landing: process.env.APP_LANDING_URL || "https://riderkb-fe7e1.web.app/",
  preview: (req, res) => seo.shopPage(req, res),   // bot pratonton pautan (WhatsApp/FB/Telegram) → kad kedai bergambar, klik tidak dikira
  accountCreated: async (uid) => Date.parse((await getAuth().getUser(uid)).metadata.creationTime),
  authUser: async (uid) => { const u = await getAuth().getUser(uid); return { email: u.email || null, phone: u.phoneNumber || null, created: Date.parse(u.metadata.creationTime) || 0, lastIn: Date.parse(u.metadata.lastSignInTime) || 0, providers: (u.providerData || []).map((x) => x.providerId) }; }
});
exports.pembimbingMe = onCall({ region: REGION }, pb.pembimbingMe);
exports.pembimbingClaim = onCall({ region: REGION }, pb.pembimbingClaim);
exports.pembimbingDevice = onCall({ region: REGION }, pb.pembimbingDevice);
exports.affiliateProducts = onCall({ region: REGION }, pb.affiliateProducts);
exports.pembimbingDashboard = onCall({ region: REGION }, pb.pembimbingDashboard);
exports.refClick = onRequest({ region: REGION }, pb.refClick);
exports.adminListRewards = onCall({ region: REGION }, pb.adminListRewards);
exports.adminAffiliates = onCall({ region: REGION }, pb.adminAffiliates);
exports.adminReviewReward = onCall({ region: REGION }, pb.adminReviewReward);
exports.adminResolveFlag = onCall({ region: REGION }, pb.adminResolveFlag);
/* Enjin Pertumbuhan P0: Kedai Dicari, Sokong Kedai, Jemput Peniaga (grow/* pelayan sahaja; tiada wang disentuh). */
const grow = require("./grow")(db, requireAuth, isAdmin, feat, { push, samaran, ensureCode: async (uid) => { try { const p = await pb.ensure(uid); return (p && p.code) || null; } catch (_) { return null; } },
  accountCreated: async (uid) => Date.parse((await getAuth().getUser(uid)).metadata.creationTime) });
exports.grow = onCall({ region: REGION, timeoutSeconds: 60 }, async (req) => samaran.bersih(await grow.api.grow(req)));
exports.adminGrow = onCall({ region: REGION, timeoutSeconds: 300 }, grow.api.adminGrow);
/* Hebahan Admin: pengumuman kepada Rider / Vendor / Customer (tiada wang disentuh). */
const hebahan = require("./hebahan")(db, isAdmin, { push });
exports.hebahan = onCall({ region: REGION, timeoutSeconds: 60 }, hebahan.api.hebahan);
exports.adminHebahan = onCall({ region: REGION, timeoutSeconds: 300 }, hebahan.api.adminHebahan);
const support = require("./support")(db, isAdmin, { push, vip });
exports.support = onCall({ region: REGION, timeoutSeconds: 60 }, support.api.support);
exports.adminSupport = onCall({ region: REGION, timeoutSeconds: 60 }, support.api.adminSupport);

const settleApi = require("./settle")(db, isAdmin, pb);
exports.adminApplyLedger = onCall({ region: REGION }, settleApi.adminApplyLedger);
exports.adminLedgerSummary = onCall({ region: REGION }, settleApi.adminLedgerSummary);
exports.adminSettleOrder = onCall({ region: REGION }, async (req) => {
  if (!isAdmin(req)) throw new HttpsError("permission-denied", "Admin sahaja.");
  const d = req.data || {};
  return d.vendorUid ? settleApi.settleMarketplace(String(d.vendorUid), cleanId(d.orderId)) : settleApi.settleDelivery(cleanId(d.orderId));
});

/* Pembayaran Billplz — rahsia dipasang HANYA pada fungsi pembayaran, supaya fungsi lain boleh di-deploy tanpanya. */
const BILLPLZ_API_KEY = defineSecret("BILLPLZ_API_KEY");
const BILLPLZ_XSIGN_KEY = defineSecret("BILLPLZ_XSIGN_KEY");
const BILLPLZ_COLLECTION_ID = defineString("BILLPLZ_COLLECTION_ID", { default: "BELUM_DITETAPKAN" });
const BILLPLZ_PAYOUT_COLLECTION_ID = defineString("BILLPLZ_PAYOUT_COLLECTION_ID", { default: "BELUM_DITETAPKAN" });
const BILLPLZ_SANDBOX = defineBoolean("BILLPLZ_SANDBOX", { default: true });
const PAY_SECRETS = [BILLPLZ_API_KEY, BILLPLZ_XSIGN_KEY];
const safe = (f) => { try { const v = f(); return v === "BELUM_DITETAPKAN" ? "" : v; } catch (_) { return ""; } };   // nilai lalai = belum ditetapkan → fail-closed
const bank = require("./bank")(db, requireAuth, isAdmin, { authUser: async (uid) => { const u = await getAuth().getUser(uid); return { email: u.email || null, phone: u.phoneNumber || null, created: Date.parse(u.metadata.creationTime) || null }; } });
const payments = require("./payments")(db, requireAuth, isAdmin, {
  bankOf: (uid) => bank.verifiedBank(uid),
  keluarHarian: () => feat.isOn("keluarHarian"),   /* 💵 minimum RM10, sekali sehari, masa bayaran jelas (suis, lalai MATI) */
  notisKeluar: (w, ok) => push.toUser(w.uid, [w.role === 'mentor' ? 'customer' : w.role], ok
    ? { title: '💵 Duit anda sudah dihantar', body: 'RM' + (w.netSen / 100).toFixed(2) + ' dalam perjalanan ke akaun bank anda. Terima kasih atas usaha anda 🤍', url: 'pengeluaran.html?as=' + w.role, tag: 'wd' }
    : { title: 'Pengeluaran perlu disemak semula', body: 'Duit anda selamat dan sudah dipulangkan ke wallet. Tekan untuk lihat sebabnya 🤍', url: 'pengeluaran.html?as=' + w.role, tag: 'wd' }),
  notisRefund: (payId, ref) => push.toAdmins({ title: '💸 Bayaran perlu dipulangkan', body: 'Pesanan ' + String(ref).slice(0, 40) + ': wang pelanggan perlu dipulangkan. Tekan untuk lihat sebab dan jumlah.', url: 'admin-kewangan.html#rfCard', tag: 'rf-' + payId, utama: true }, 'refund'),
  onOrderPaid: (orderId, vendorUid) => k1.releaseExternal(orderId, vendorUid, "billplz"),
  apiKey: () => safe(() => BILLPLZ_API_KEY.value()), xKey: () => safe(() => BILLPLZ_XSIGN_KEY.value()),
  collectionId: () => safe(() => BILLPLZ_COLLECTION_ID.value()), payoutCollectionId: () => safe(() => BILLPLZ_PAYOUT_COLLECTION_ID.value()),
  sandbox: () => BILLPLZ_SANDBOX.value(),
  callbackUrl: () => process.env.API_BASE_URL ? String(process.env.API_BASE_URL).replace(/\/$/, "") + "/api/req?fn=billplzWebhook" : `https://${REGION}-${process.env.GCLOUD_PROJECT}.cloudfunctions.net/billplzWebhook`,
  returnUrl: () => (process.env.APP_LANDING_URL || "https://riderkb-fe7e1.web.app/") + "bayaran.html"
});
/* Bayaran Online: perlu kunci Billplz sebenar DAN suis Admin "bayaranOnline" (lalai MATI). Webhook TIDAK disekat
   supaya bil sedia ada tetap disahkan. */
featChecks.gambarKomuniti = () => { try { const v = (f) => { const x = String(f() || "").trim(); return x && x !== "BELUM_DITETAPKAN"; }; return v(socialCld.cloudName) && v(socialCld.apiKey) && v(socialCld.apiSecret); } catch (_) { return false; } };
featChecks.pasar = () => featChecks.gambarKomuniti();   // Pasar perlukan Cloudinary untuk gambar barang
featChecks.bayaranOnline = () => !!(safe(() => BILLPLZ_API_KEY.value()) && safe(() => BILLPLZ_XSIGN_KEY.value()) && safe(() => BILLPLZ_COLLECTION_ID.value()));
featChecks.topup = featChecks.bayaranOnline;
exports.adminFeatureFlags = onCall({ region: REGION, secrets: [...PAY_SECRETS, "CLOUDINARY_API_SECRET"] }, feat.api.adminFeatureFlags);
exports.paymentCreate = onCall({ region: REGION, secrets: PAY_SECRETS }, async (req) => {
  await feat.require("bayaranOnline", "Bayaran dalam talian belum diaktifkan oleh Pasukan MYRIDERKU. Sila guna Tunai/COD.");
  if ((req.data || {}).purpose === "topup") await feat.require("topup", "Top Up Wallet AKAN DATANG — belum diaktifkan.");
  const d = req.data || {};
  if (["order", "marketplace"].includes(d.purpose)) await k1.billGuard(String(d.orderId || ""), d.vendorUid);
  const r = await payments.paymentCreate(req);
  if (["order", "marketplace"].includes(d.purpose)) await k1.noteBill(String(d.orderId || ""), d.vendorUid).catch((e) => console.error("noteBill", e));   // jangan tamatkan semasa pelanggan di halaman FPX
  return r;
});
exports.paymentStatus = onCall({ region: REGION }, payments.paymentStatus);
exports.billplzWebhook = onRequest({ region: REGION, secrets: PAY_SECRETS }, payments.billplzWebhook);
exports.adminReconcilePayments = onCall({ region: REGION, secrets: PAY_SECRETS }, payments.adminReconcilePayments);
/* Admin Pro (Command Centre): papan pemuka, transaksi & audit — baca sahaja, Admin sahaja. */
const jaga = require("./jaga")(db, requireAuth, { feat });   /* 🔧 Jaga Motor · 💬 Jawapan Pantas · 🌱 Tanpa Plastik */
exports.jagaMotor = onCall({ region: REGION }, jaga.jagaMotor);
exports.jawapanKedai = onCall({ region: REGION }, jaga.jawapanKedai);
exports.tanpaPlastik = onCall({ region: REGION }, jaga.tanpaPlastik);
const vmaju = require("./vmaju")(db, requireAuth, { feat });   /* 🎓 Akademi Vendor · 📊 Penanda Aras · 🛟 Selamat Pulang */
exports.akademiVendor = onCall({ region: REGION }, vmaju.akademiVendor);
exports.penandaAras = onCall({ region: REGION }, vmaju.penandaAras);
exports.selamatPulang = onCall({ region: REGION }, vmaju.selamatPulang);
const adminPro = require("./adminpro")(db, isAdmin, { claims: (t) => tuntutan.api.openSummary(t), stuck: (t) => penjaga.api.summary(t), selamat: (t) => vmaju.lewat(t) });
exports.adminOverview = onCall({ region: REGION, timeoutSeconds: 60 }, adminPro.adminOverview);
exports.adminTransactions = onCall({ region: REGION, timeoutSeconds: 60 }, adminPro.adminTransactions);
exports.adminAuditLog = onCall({ region: REGION }, adminPro.adminAuditLog);
/* 🔎 Status Google (google.js): halaman dalam Google, prestasi carian, hantar semula sitemap — Admin sahaja. */
exports.adminGoogle = onCall({ region: REGION, timeoutSeconds: 60 }, require("./google")(db, isAdmin).adminGoogle);
exports.adminPaymentRefunds = onCall({ region: REGION }, payments.adminPaymentRefunds);
exports.adminPaymentRefund = onCall({ region: REGION }, async (req) => {
  const r = await payments.adminPaymentRefund(req);   // logik pemulangan tidak diubah
  try {   // MYRIDERKU Affiliate: balikkan ganjaran yang belum dibayar bagi pesanan yang direfund
    const p = (await db.ref("payments/" + String((req.data || {}).payId || "")).once("value")).val();
    if (p && p.orderId) r.affiliate = await pb.reverseOrderRewards(p.orderId, "refund");
  } catch (e) { console.error("reverseOrderRewards", e); }
  return r;
});
exports.withdrawRequest = onCall({ region: REGION }, async (req) => {
  await feat.require("pengeluaran", "Pengeluaran wallet dihentikan sementara oleh Pasukan MYRIDERKU. Baki anda selamat.");
  if (req.data && req.data.op === "info") return payments.withdrawInfo(req);
  const r = await payments.withdrawRequest(req);   // logik pengeluaran tidak diubah; notifikasi Admin hanya selepas berjaya
  await push.toAdmins({ title: '💸 Permohonan pengeluaran', body: 'Ada permohonan pengeluaran wallet baharu untuk disemak.', url: 'admin-kewangan.html', tag: 'adm-wd' }, 'withdraw');
  return r;
});
/* Tanpa rahsia: aliran manual boleh di-deploy sebelum Billplz wujud. Untuk Payment Order API, tambah `secrets: PAY_SECRETS`
   di sini selepas rahsia dicipta (tanpanya panggilan API gagal secara selamat → payoutStatus 'gagal-api'). */
exports.adminReviewWithdrawal = onCall({ region: REGION }, payments.adminReviewWithdrawal);
/* Maklumat Bank (semua peranan). Disimpan di bankAccounts/{uid} (Rules: tiada akses klien); Admin sahkan setiap perubahan. */
exports.bankGet = onCall({ region: REGION }, bank.bankGet);
/* 🎁 Cabutan Bertuah Fasa 1 (cabutan.js): deposit penganjur + caj 10%, cabutan telus, tuntutan ke bank disahkan. Tidak menyentuh wallet/settlement. */
const cabutan = require("./cabutan")(db, requireAuth, isAdmin, { feat, push, bank: { verifiedBank: (u) => bank.verifiedBank(u) }, cld: cldCreds });
exports.cabutan = onCall({ region: REGION, secrets: ["CLOUDINARY_API_SECRET"], timeoutSeconds: 120 }, cabutan.api.cabutan);
exports.cabutIngat = onSchedule({ schedule: "*/5 19-21 * * *", timeZone: "Asia/Kuala_Lumpur", region: REGION, timeoutSeconds: 300 }, async () => { await cabutan.ingatkan(); });   // 🔔 Malam Cabutan: peringatan 1 jam & 5 minit (suis cabutanAcara)
exports.bankSave = onCall({ region: REGION }, async (req) => {
  const r = await bank.bankSave(req);   // logik bank tidak diubah; notis Admin hanya selepas berjaya, tanpa nombor akaun
  if (!r.unchanged) await push.toAdmins({ title: '🏦 Maklumat bank menunggu pengesahan', body: 'Seorang pengguna menghantar atau menukar maklumat bank. Jom semak.', url: 'admin-kewangan.html#bkCard', tag: 'adm-bank-' + req.auth.uid }, 'bank').catch(() => {});
  return r;
});
exports.adminBankList = onCall({ region: REGION }, bank.adminBankList);
exports.adminBankReview = onCall({ region: REGION }, bank.adminBankReview);

/* Gambar produk Vendor — Cloudinary Free, signed upload. API Secret HANYA dalam Secret Manager (CLOUDINARY_API_SECRET);
   Cloud Name & API Key ialah pemboleh ubah persekitaran (functions/.env.<projek>). Lalai = BELUM_DITETAPKAN → fail-closed. */
const CLOUDINARY_API_SECRET = defineSecret("CLOUDINARY_API_SECRET");
const CLOUDINARY_CLOUD_NAME = defineString("CLOUDINARY_CLOUD_NAME", { default: "BELUM_DITETAPKAN" });
const CLOUDINARY_API_KEY = defineString("CLOUDINARY_API_KEY", { default: "BELUM_DITETAPKAN" });
const IMG_SECRETS = [CLOUDINARY_API_SECRET];
const images = require("./images")(db, requireAuth, isAdmin, cldCreds);
/* Bayar Dahulu (Transfer / DuitNow QR) dengan pengesahan Pasukan Pengesahan — k1pay.js. Resit → Cloudinary peribadi (bukan RTDB). */
const k1 = K1(db, requireAuth, isAdmin, {
  cld: cldCreds,
  offer: (id, o) => dispatchApi.offer(id, o),
  billplzOn: async () => featChecks.bayaranOnline() && await feat.isOn("bayaranOnline"),
  onExpired: (id) => payments.closeOrderBills(id, "expired")      // bil Billplz pesanan tamat ditutup → tidak boleh dibayar lewat
});
/* 💰 Padankan Bayaran (suis padanBayar): Admin padankan notifikasi bank dengan pesanan; telefon Admin boleh hantar notifikasi
   secara auto (duitMasuk). Tidak mengubah status bayaran — pengesahan akhir kekal melalui adminVerifyManualPayment. */
const padan = require("./padanbayar")(db, { feat, isAdmin, push: (m) => push.toAdmins(m, "k1") });
exports.padanBayar = onCall({ region: REGION }, padan.api);
exports.duitMasuk = onCall({ region: REGION }, padan.masuk);
exports.customerGetPayment = onCall({ region: REGION, secrets: [...IMG_SECRETS, ...PAY_SECRETS] }, async (req) => {
  const r = await k1.customerGetPayment(req);
  if (r && r.payment && await feat.isOn("padanBayar").catch(() => false)) r.payment.duitAt = await padan.untukPelanggan(r.orderId).catch(() => null);
  return r;
});
exports.submitPaymentProof = onCall({ region: REGION, secrets: IMG_SECRETS, timeoutSeconds: 60 }, async (req) => {
  const r = await k1.submitPaymentProof(req);   // logik bayaran tidak diubah; notifikasi Admin hanya selepas berjaya
  await push.toAdmins({ title: '🧾 Resit bayaran baharu', body: 'Pelanggan menghantar resit pemindahan. Sila sahkan segera.', url: 'admin-kewangan.html', tag: 'adm-k1' }, 'k1');
  return r;
});
exports.adminListPendingPayments = onCall({ region: REGION, secrets: IMG_SECRETS }, async (req) => { const r = await k1.adminListPendingPayments(req); if (r && r.list) await padan.perkaya(r.list).catch(() => {}); return r; });
exports.adminGetPaymentProof = onCall({ region: REGION, secrets: IMG_SECRETS }, k1.adminGetPaymentProof);
exports.adminVerifyManualPayment = onCall({ region: REGION }, k1.adminVerifyManualPayment);
exports.adminRejectPaymentProof = onCall({ region: REGION }, k1.adminRejectPaymentProof);
exports.adminSavePaymentSettings = onCall({ region: REGION, secrets: IMG_SECRETS, timeoutSeconds: 60 }, k1.adminSavePaymentSettings);
/* Rider OS (FASA 1): suis, kumpulan perintis & pilihan paparan Rider (riderui.js). Paparan sahaja — tiada perubahan pesanan/wallet. */
const riderUi = require("./riderui")(db, requireAuth, isAdmin, feat);
exports.riderOsStatus = onCall({ region: REGION }, riderUi.riderOsStatus);
exports.riderSetUi = onCall({ region: REGION }, riderUi.riderSetUi);
exports.adminRiderOs = onCall({ region: REGION }, riderUi.adminRiderOs);
/* Tempoh Simpan Gambar (imgretention.js): gambar tidak penting dibuang selepas tempoh; lalai MATI, Admin hidupkan. */
const imgRet = require("./imgretention")(db, isAdmin, (p) => social.media.drop(p));
social.hooks.feed = () => imgRet.maybe();
exports.adminImgRetention = onCall({ region: REGION, timeoutSeconds: 300, memory: "512MiB", secrets: ["CLOUDINARY_API_SECRET"] }, imgRet.admin);
exports.imgRetention = onSchedule({ schedule: "17 3 * * *", timeZone: "Asia/Kuala_Lumpur", region: REGION, memory: "512MiB", timeoutSeconds: 300, secrets: ["CLOUDINARY_API_SECRET"] }, async () => { await imgRet.scheduled(); try { await kyc.cleanup(); } catch (e) { console.error("kyc cleanup", e && e.message); } });
/* Pengesahan Identiti Rider (kyc.js): dokumen → Cloudinary peribadi (authenticated), MyKad disimpan sebagai 4 digit + HMAC. */
/* Akademi Rider: taklimat SOP + soalan KBAT pilih & alasan; keputusan akhir oleh Pasukan MYRIDERKU. */
const akademi = require("./akademi")(db, requireAuth, isAdmin, { push, aiEval: (sys, u) => ai.evalText(sys, u), auto: () => feat.isOn("akademiAuto") });
exports.akademi = onCall({ region: REGION, timeoutSeconds: 60 }, akademi.akademi);
const kyc = require("./kyc")(db, requireAuth, isAdmin, { cld: cldCreds, push, linked: (u) => pb.linked(u), wa: (k, t) => wabot.ingatKyc(k, t), garajOn: () => feat.isOn("garajSaya") });
const garaj = require("./garaj")(db, requireAuth, isAdmin, { feat, push, docs: kyc.docs });   /* 🚘 Garaj Saya (suis garajSaya) */
exports.kycRemind = onSchedule({ schedule: "37 10 * * *", timeZone: "Asia/Kuala_Lumpur", region: REGION, timeoutSeconds: 300 }, async () => { await kyc.remindDaily(); });
exports.cartRemind = onSchedule({ schedule: "41 12,19 * * *", timeZone: "Asia/Kuala_Lumpur", region: REGION, timeoutSeconds: 300 }, async () => { await troli.remind(); });
exports.langgananJana = onSchedule({ schedule: "23 13 * * *", timeZone: "Asia/Kuala_Lumpur", region: REGION, timeoutSeconds: 300 }, async () => { await langganan.api.jana(); });
exports.repeatRemind = onSchedule({ schedule: "41 7,10,16 * * *", timeZone: "Asia/Kuala_Lumpur", region: REGION, timeoutSeconds: 300 }, async () => { await ulang.remind(); });
exports.jadualRemind = onSchedule({ schedule: "5 7,14 * * *", timeZone: "Asia/Kuala_Lumpur", region: REGION, timeoutSeconds: 300 }, async () => { await jadual.remind(); });
exports.superGeraiDaily = onSchedule({ schedule: "21 3 * * *", timeZone: "Asia/Kuala_Lumpur", region: REGION, timeoutSeconds: 540 }, async () => { await gerai.recompute(); });
exports.kyc = onCall({ region: REGION, secrets: IMG_SECRETS, timeoutSeconds: 60 }, kyc.kyc);
exports.garaj = onCall({ region: REGION, secrets: IMG_SECRETS, timeoutSeconds: 60 }, garaj.garaj);
exports.tgAutoPost = onSchedule({ schedule: "7 10 * * *", timeZone: "Asia/Kuala_Lumpur", region: REGION, timeoutSeconds: 120 }, async () => { await seo.tgAutoPost(); });
exports.k1ExpireUnpaid = onSchedule({ schedule: "every 1 minutes", timeZone: "Asia/Kuala_Lumpur", region: REGION, secrets: PAY_SECRETS }, async () => { const now = Date.now(); await k1.expireDue(now); await payments.sweepOpenBills(now); });
exports.productImageSign = onCall({ region: REGION, secrets: IMG_SECRETS }, images.productImageSign);
exports.productImagesSet = onCall({ region: REGION, secrets: IMG_SECRETS, timeoutSeconds: 60 }, images.productImagesSet);
exports.adminImageStatus = onCall({ region: REGION, secrets: IMG_SECRETS }, images.adminImageStatus);
exports.productImagesOnMenu = onValueWritten({ ref: "/vmenu/{v}/{id}", instance: RTDB_INSTANCE, region: REGION, secrets: IMG_SECRETS },
  (e) => images.onMenuItemWritten(e.params.v, e.params.id, e.data.before.val(), e.data.after.val()).catch((err) => console.error("productImagesOnMenu", err)));

/* Backend Vercel: tiada pencetus RTDB → jalankan pengendali push yang sama selepas setiap fungsi (lib/inline-triggers.js).
   Tidak aktif di Firebase Functions (pencetus sebenar pushOnOrder/pushOnDispatch/pushOnVorder digunakan di sana). */
require("./lib/inline-triggers").wrapExports(exports, db, { onOrder: (id, b, a) => Promise.all([push.onOrder(id, b, a), arahan.onOrder(id, b, a).catch((e) => console.error('arahan', e)), wabot.onOrder(id, b, a).catch((e) => console.error('waOnOrder', e))]), onDispatch: push.onDispatch, onVorder: (v, id, b, a) => Promise.all([push.onVorder(v, id, b, a), wabot.onVorder(v, id, b, a).catch((e) => console.error('waOnVorder', e))]) });
