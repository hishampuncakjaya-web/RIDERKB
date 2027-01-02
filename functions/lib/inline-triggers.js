/* PENCETUS SEBARIS (inline) — ganti pencetus RTDB di backend Vercel.
   Masalah: Vercel hanya menjalankan callable / HTTP / cron. Pencetus onValueWritten (pushOnOrder, pushOnDispatch,
   pushOnVorder) TIDAK PERNAH berjalan di sana, jadi notifikasi telefon tidak pernah dihantar.
   Penyelesaian (tanpa mengubah logik tempahan / wang):
     - Setiap fungsi dibalut dengan AsyncLocalStorage.
     - Nod pesanan yang dinamakan dalam permintaan (data.orderId; vorders melalui vendorUid / mkIndex / uid pemanggil) dibaca dahulu.
     - Kaedah tulis Reference (set / update / transaction / remove) dipantau: sebelum tulisan PERTAMA ke nod
       orders/{id}, dispatch/{id} atau vorders/{v}/{id}, nilai asal nod dibaca sekali.
     - Selepas fungsi selesai (berjaya ATAU gagal), nilai akhir dibaca dan pengendali yang sama seperti pencetus
       dipanggil (before, after). Ralat / masa tamat push TIDAK menjejaskan jawapan fungsi asal.
   Aktif hanya bila VERCEL=1 atau MYRIDERKU_INLINE_PUSH=1 (ujian). Di Firebase Functions, pencetus sebenar digunakan. */
'use strict';
const { AsyncLocalStorage } = require('async_hooks');
const als = new AsyncLocalStorage();
const SEG = '[A-Za-z0-9_-]{1,128}';
const RX = [new RegExp('^orders/(' + SEG + ')(?:/|$)'), new RegExp('^dispatch/(' + SEG + ')(?:/|$)'), new RegExp('^vorders/(' + SEG + ')/(' + SEG + ')(?:/|$)')];
const nodeOf = (p) => { for (const r of RX) { const m = r.exec(p); if (m) return m[0].replace(/\/$/, ''); } return null; };
const clean = (p) => String(p || '').replace(/^\/+|\/+$/g, '');

function enabled() { return process.env.VERCEL === '1' || process.env.MYRIDERKU_INLINE_PUSH === '1'; }

/** Pasang pemantau pada prototaip Reference (sekali sahaja). */
function install(db) {
  const proto = Object.getPrototypeOf(db.ref());
  if (proto.__rkbInline) return;
  proto.__rkbInline = true;
  const pathOf = (ref) => { try { const u = new URL(ref.toString()); return clean(decodeURIComponent(u.pathname)); } catch (_) { return ''; } };
  async function snap(ctx, nodes) {
    const todo = nodes.filter((n) => !ctx.before.has(n));
    for (const n of todo) ctx.before.set(n, null);   // tempah dahulu supaya tidak dibaca dua kali
    await Promise.all(todo.map(async (n) => {
      try { ctx.before.set(n, (await db.ref(n).once('value')).val()); } catch (_) { ctx.before.set(n, undefined); }
    }));
  }
  function touched(base, val, multi) {
    const out = new Set();
    if (multi && val && typeof val === 'object') for (const k of Object.keys(val)) { const n = nodeOf(clean(base + '/' + k)); if (n) out.add(n); }
    const n = nodeOf(base); if (n) out.add(n);
    return [...out];
  }
  for (const m of ['set', 'update', 'transaction', 'remove', 'setWithPriority']) {
    const orig = proto[m]; if (typeof orig !== 'function') continue;
    proto[m] = function (...args) {
      const ctx = als.getStore();
      if (!ctx || ctx.done) return orig.apply(this, args);
      const nodes = touched(pathOf(this), args[0], m === 'update');
      if (!nodes.length || nodes.every((n) => ctx.before.has(n))) return orig.apply(this, args);
      return snap(ctx, nodes).then(() => orig.apply(this, args));
    };
  }
}

const ID = new RegExp('^' + SEG + '$');
async function preload(db, ctx, req) {
  const d = req && typeof req === 'object' && req.data && typeof req.data === 'object' ? req.data : null;
  const id = d && typeof d.orderId === 'string' && ID.test(d.orderId) ? d.orderId : null;
  if (!id) return;
  const nodes = ['orders/' + id, 'dispatch/' + id];
  const vs = new Set();
  if (typeof d.vendorUid === 'string' && ID.test(d.vendorUid)) vs.add(d.vendorUid);
  const uid = req.auth && req.auth.uid; if (typeof uid === 'string' && ID.test(uid)) vs.add(uid);
  try { const ix = (await db.ref('mkIndex/' + id + '/vendorUid').once('value')).val(); if (typeof ix === 'string' && ID.test(ix)) vs.add(ix); } catch (_) {}
  for (const v of vs) nodes.push('vorders/' + v + '/' + id);
  await Promise.all(nodes.map(async (n) => { try { ctx.before.set(n, (await db.ref(n).once('value')).val()); } catch (_) { ctx.before.set(n, undefined); } }));
}

/** Balut pengendali: fn(...args) → selepas selesai, panggil handlers bagi setiap nod yang berubah. */
function wrap(fn, handlers, opts = {}) {
  const timeout = opts.timeoutMs || 8000;
  return async function (...args) {
    const ctx = { before: new Map(), done: false };
    return als.run(ctx, async () => {
      let res, err, failed = false;
      // Sesetengah fungsi menulis melalui transaksi AKAR (db.ref().transaction) — laluan nod tidak kelihatan pada tulisan.
      // Maka nod pesanan yang dinamakan dalam permintaan (data.orderId) dibaca dahulu, sebelum fungsi berjalan.
      try { await preload(handlers.db, ctx, args[0]); } catch (_) {}
      try { res = await fn.apply(this, args); } catch (e) { err = e; failed = true; }
      ctx.done = true;
      if (ctx.before.size) {
        const work = Promise.all([...ctx.before.entries()].map(async ([n, b]) => {
          if (b === undefined) return;   // nilai asal tidak dapat dibaca: jangan teka
          let a; try { a = (await handlers.db.ref(n).once('value')).val(); } catch (_) { return; }
          if (JSON.stringify(a) === JSON.stringify(b)) return;
          const p = n.split('/');
          try {
            if (p[0] === 'orders') await handlers.onOrder(p[1], b, a);
            else if (p[0] === 'dispatch') await handlers.onDispatch(p[1], b, a);
            else if (p[0] === 'vorders') await handlers.onVorder(p[1], p[2], b, a);
          } catch (e) { console.warn('push sebaris gagal (operasi asal tidak terjejas):', e && e.message); }
        }));
        await Promise.race([work, new Promise((r) => setTimeout(r, timeout))]).catch(() => {});
      }
      if (failed) throw err;
      return res;
    });
  };
}

/** Balut semua eksport yang mempunyai .run (callable / HTTP / jadual). Pencetus RTDB tidak disentuh. */
function wrapExports(exp, db, handlers) {
  if (!enabled()) return 0;
  install(db);
  const h = Object.assign({ db }, handlers);
  let n = 0;
  for (const k of Object.keys(exp)) {
    const f = exp[k];
    if (!f || typeof f.run !== 'function' || f.__kind === 'trigger' || f.__rkbInline) continue;
    if ((f.__trigger && f.__trigger.eventTrigger) || (f.__endpoint && f.__endpoint.eventTrigger)) continue;
    f.run = wrap(f.run, h);
    f.__rkbInline = true; n++;
  }
  return n;
}

module.exports = { enabled, install, wrap, wrapExports, nodeOf, _als: als };
