/* Senarai KUNCI sahaja di bawah satu laluan RTDB (REST ?shallow=true) — tidak memuat turun nilai (cth. gambar Base64),
   jadi kuota muat turun Firebase Spark tidak terbazir. Produksi: token OAuth daripada kelayakan Admin SDK.
   Emulator: header "Bearer owner". Jika REST gagal, fallback halaman orderByKey (memuat turun nilai, lebih mahal). */
'use strict';
const { getApp } = require('firebase-admin/app');

async function shallowKeys(db, path) {
  try {
    const app = getApp(), base = String(app.options.databaseURL || '');
    const emu = process.env.FIREBASE_DATABASE_EMULATOR_HOST;
    let url, headers = {};
    if (emu) {
      const ns = (/[?&]ns=([^&]+)/.exec(base) || [])[1] || process.env.GCLOUD_PROJECT;
      url = 'http://' + emu + '/' + path + '.json?shallow=true&ns=' + encodeURIComponent(ns);
      headers = { Authorization: 'Bearer owner' };
    } else {
      const tok = await app.options.credential.getAccessToken();
      url = base.replace(/\/+$/, '') + '/' + path + '.json?shallow=true';
      headers = { Authorization: 'Bearer ' + tok.access_token };
    }
    const r = await fetch(url, { headers });
    if (!r.ok) throw new Error('shallow ' + r.status);
    return Object.keys((await r.json()) || {}).sort();   // susunan kunci tetap (sama seperti orderByKey bagi kunci push)
  } catch (e) {
    console.warn('shallowKeys fallback', path, e.message);
    const out = []; let last = null;
    for (;;) {
      let q = db.ref(path).orderByKey().limitToFirst(50); if (last) q = q.startAfter(last);
      const ks = Object.keys((await q.once('value')).val() || {}); if (!ks.length) break;
      out.push(...ks); last = ks[ks.length - 1]; if (ks.length < 50) break;
    }
    return out;
  }
}
module.exports = { shallowKeys };
