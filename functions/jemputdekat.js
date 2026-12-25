/* MYRIDERKU — 🏪 Jemput Kedai Berhampiran (suis jemputDekat, lalai MATI). Kos sifar.
   - Senarai perniagaan di sekitar pengguna dari OpenStreetMap (Overpass API, percuma, data awam © OpenStreetMap contributors, ODbL).
   - Butang ikut maklumat awam kedai: WhatsApp (nombor mudah alih 01x / contact:whatsapp), Call (talian tetap), Email, Laman web.
   - Jemputan dihantar dari TELEFON PENGGUNA SENDIRI (wa.me / tel: / mailto:) — bukan dari nombor rasmi MYRIDERKU (tiada kos Meta, tiada risiko sekatan).
   - Kedai yang sudah menjadi Vendor MYRIDERKU disembunyikan (padanan nama berhampiran).
   - Anti-spam: had carian & jemputan sehari setiap pengguna; kiraan "sudah dijemput N orang" dipapar supaya kedai tidak diganggu berulang kali.
   - PRIVASI: lokasi pengguna dibundarkan (~100m) sebelum dihantar ke Overpass dari pelayan; maklumat hubungan kedai TIDAK disimpan dalam RTDB
     (hanya ID OSM + kiraan jemputan). Tiada wang, komisen atau ganjaran disentuh. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const km = (a, b, c, d) => { const R = 6371, x = (c - a) * Math.PI / 180, y = (d - b) * Math.PI / 180; const h = Math.sin(x / 2) ** 2 + Math.cos(a * Math.PI / 180) * Math.cos(c * Math.PI / 180) * Math.sin(y / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const CARI_SEHARI = 15, JEMPUT_SEHARI = 20, JEJARI = 2000;
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
/** Nombor Malaysia → { wa: '601xxxxxxxx' jika mudah alih, tel: '+60...' } */
function nombor(raw) {
  const out = {};
  for (const p of String(raw || '').split(/[;,/]/)) {
    let d = p.replace(/\D/g, ''); if (!d) continue;
    if (d.startsWith('0')) d = '6' + d; else if (!d.startsWith('60')) continue;
    if (d.length < 10 || d.length > 12) continue;
    if (/^601\d{8,9}$/.test(d)) { if (!out.wa) out.wa = d; }
    if (!out.tel) out.tel = '+' + d;
  }
  return out;
}
const JENIS = { restaurant: 'Restoran', cafe: 'Kafe', fast_food: 'Makanan segera', food_court: 'Medan selera', bakery: 'Kedai roti', pharmacy: 'Farmasi', convenience: 'Kedai runcit', supermarket: 'Pasar raya', clothes: 'Pakaian', hardware: 'Perkakasan', mobile_phone: 'Telefon', florist: 'Bunga', beverages: 'Minuman', butcher: 'Daging', greengrocer: 'Sayur & buah' };

module.exports = (db, deps) => {
  deps = deps || {};
  const feat = deps.feat, nowF = deps.now || (() => Date.now());
  const fetchF = deps.fetch || (typeof fetch === 'function' ? fetch : null);
  const URL = deps.overpass || 'https://overpass-api.de/api/interpreter';
  const val = async (p) => (await db.ref(p).once('value')).val();
  const hari = () => new Date(nowF() + 8 * 3600e3).toISOString().slice(0, 10);
  async function had(uid, jenis, max) {
    let over = false;
    await db.ref('jd/rl/' + uid + '/' + hari() + '/' + jenis).transaction((n) => { over = false; if ((n || 0) >= max) { over = true; return; } return (n || 0) + 1; });
    return !over;
  }
  async function vendorNama(lat, lng) {   // nama Vendor MYRIDERKU berhampiran (untuk disembunyikan)
    const s = (await val('vshops')) || {}, out = [];
    for (const v of Object.values(s)) if (v && v.name && (v.lat == null || km(lat, lng, +v.lat, +v.lng) <= 5)) out.push(String(v.name).toLowerCase().replace(/[^a-z0-9]/g, ''));
    return out;
  }

  const GHOST = /^https:\/\/(maps\.app\.goo\.gl|goo\.gl|(www\.)?google\.[a-z.]{2,6}|maps\.google\.[a-z.]{2,6})\//i;
  /** Hurai pautan Google Maps: /place/<nama>/@lat,lng · !3dlat!4dlng · ?q=lat,lng · ?q=<nama>. Pautan pendek diikut (maks 3 lompatan, hos Google sahaja). */
  async function gmap(url) {
    if (!GHOST.test(url)) return { found: false, why: 'Tampal pautan Google Maps (maps.app.goo.gl atau google.com/maps).' };
    let u = url;
    for (let i = 0; i < 3 && /^https:\/\/(maps\.app\.goo\.gl|goo\.gl)\//i.test(u) && fetchF; i++) {
      try { const r = await fetchF(u, { method: 'GET', redirect: 'manual' }); const loc = r.headers && r.headers.get && r.headers.get('location'); if (!loc || !GHOST.test(loc)) break; u = loc; } catch (e) { break; }
    }
    let s = u; try { s = decodeURIComponent(u); } catch (_) {}
    let lat = null, lng = null, m;
    if ((m = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(s))) { lat = +m[1]; lng = +m[2]; }
    else if ((m = /@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(s))) { lat = +m[1]; lng = +m[2]; }
    else if ((m = /[?&](?:q|query|ll|destination)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/.exec(s))) { lat = +m[1]; lng = +m[2]; }
    let name = '';
    if ((m = /\/place\/([^/@?]+)/.exec(s))) name = m[1];
    else if ((m = /[?&](?:q|query)=([^&]+)/.exec(s)) && !/^-?\d+\.\d+,/.test(m[1])) name = m[1];
    name = clean(name.replace(/\+/g, ' ').split(',')[0], 60);
    const okL = lat != null && lat > 0.5 && lat < 7.6 && lng > 99.5 && lng < 119.5;
    if (!name && !okL) return { found: false, why: 'Nama atau lokasi kedai tidak dapat dibaca dari pautan ini. Isi secara manual.' };
    return { found: true, name, lat: okL ? lat : null, lng: okL ? lng : null };
  }
  async function api(req) {
    const uid = req && req.auth && req.auth.uid; if (!uid) throw new HttpsError('unauthenticated', 'Log masuk dahulu.');
    const d = (req && req.data) || {}, op = String(d.op || 'cari');
    if (op === 'notis') return { ok: true, on: !!(feat && await feat.isOn('notisJemput') && (await feat.isOn('jemputDekat') || await feat.isOn('jemputPeniaga'))) };
    if (op === 'gmap') {   // 📍 pautan Google Maps yang ditampal pengguna → nama & lokasi kedai (tiada API berbayar; ikut redirect pautan pendek sahaja)
      if (!(feat && (await feat.isOn('jemputDekat') || await feat.isOn('jemputPeniaga')))) return { ok: true, on: false };
      if (!(await had(uid, 'gmap', 30))) throw new HttpsError('resource-exhausted', 'Had hari ini telah dicapai.');
      return Object.assign({ ok: true, on: true }, await gmap(String(d.url || '').trim().slice(0, 600)));
    }
    if (!(feat && await feat.isOn('jemputDekat'))) return { ok: true, on: false };
    if (op === 'on') return { ok: true, on: true };
    if (op === 'cari') {
      const lat = +(+d.lat).toFixed(3), lng = +(+d.lng).toFixed(3);
      if (!(lat > 0.5 && lat < 7.6 && lng > 99.5 && lng < 119.5)) throw new HttpsError('invalid-argument', 'Lokasi mesti di Malaysia.');
      if (!(await had(uid, 'cari', CARI_SEHARI))) throw new HttpsError('resource-exhausted', 'Had carian hari ini telah dicapai. Cuba lagi esok.');
      if (!fetchF) return { ok: false, why: 'tiada-rangkaian' };
      const q = '[out:json][timeout:20];(nwr["name"]["shop"](around:' + JEJARI + ',' + lat + ',' + lng + ');nwr["name"]["amenity"~"^(restaurant|cafe|fast_food|food_court|pharmacy|ice_cream)$"](around:' + JEJARI + ',' + lat + ',' + lng + '););out center tags 120;';
      let j;
      try {
        const r = await fetchF(URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'MYRIDERKU-jemput/1.0' }, body: 'data=' + encodeURIComponent(q) });
        if (!r.ok) return { ok: false, why: 'Pelayan peta sibuk (http ' + r.status + '). Cuba sebentar lagi.' };
        j = await r.json();
      } catch (e) { return { ok: false, why: 'Pelayan peta tidak dapat dihubungi. Cuba sebentar lagi.' }; }
      const vn = await vendorNama(lat, lng), seen = {}, rows = [];
      for (const e of (j && j.elements) || []) {
        const t = e.tags || {}, name = clean(t.name, 80); if (!name) continue;
        const la = e.lat != null ? e.lat : e.center && e.center.lat, lo = e.lon != null ? e.lon : e.center && e.center.lon; if (la == null) continue;
        const key = name.toLowerCase().replace(/[^a-z0-9]/g, ''); if (!key || seen[key]) continue; seen[key] = 1;
        if (vn.some((v) => v && (v === key || (v.length >= 5 && key.includes(v)) || (key.length >= 5 && v.includes(key))))) continue;   // sudah Vendor MYRIDERKU
        const n = nombor([t['contact:whatsapp'], t.phone, t['contact:phone'], t.mobile, t['contact:mobile']].filter(Boolean).join(';'));
        const wa = nombor(t['contact:whatsapp']).wa || n.wa;
        const email = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(t.email || t['contact:email'] || '') ? clean(t.email || t['contact:email'], 100) : '';
        const web = /^https?:\/\//i.test(t.website || t['contact:website'] || '') ? clean(t.website || t['contact:website'], 200) : '';
        rows.push({ id: e.type[0] + e.id, name, cat: JENIS[t.shop] || JENIS[t.amenity] || 'Kedai', km: +km(lat, lng, la, lo).toFixed(2), wa: wa || '', tel: n.tel || '', email, web });
      }
      rows.sort((a, b) => a.km - b.km); const top = rows.slice(0, 60);
      const inv = await Promise.all(top.map((x) => val('jd/osm/' + x.id + '/n')));
      top.forEach((x, i) => { x.n = inv[i] || 0; });
      return { ok: true, on: true, rows: top, sumber: '© OpenStreetMap contributors' };
    }
    if (op === 'jemput') {   // rekod jemputan (kiraan sahaja) — dipanggil sebelum pengguna membuka WhatsApp/Call/Email sendiri
      const id = String(d.id || ''); if (!/^[nwr]\d{1,14}$/.test(id)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
      const mine = await val('jd/osm/' + id + '/by/' + uid);
      if (!mine) {
        if (!(await had(uid, 'jemput', JEMPUT_SEHARI))) throw new HttpsError('resource-exhausted', 'Had ' + JEMPUT_SEHARI + ' jemputan sehari telah dicapai. Terima kasih atas sokongan anda!');
        await db.ref('jd/osm/' + id + '/by/' + uid).set(nowF());
        await db.ref('jd/osm/' + id + '/n').transaction((n) => (n || 0) + 1);
        await db.ref('jd/kira/' + uid).transaction((n) => (n || 0) + 1);
      }
      return { ok: true, n: (await val('jd/osm/' + id + '/n')) || 1, again: !!mine };
    }
    throw new HttpsError('invalid-argument', 'Op tidak sah.');
  }
  return { api, nombor, gmap };
};
