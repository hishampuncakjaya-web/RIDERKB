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

/* 🗂️ Kategori (suis jemputKategori): padanan tag OSM & kategori Vendor (vshops.cat) → 7 kumpulan mudah */
const KAT = {
  makan: { n: 'Makanan', em: '🍛', vs: /makan|minum/i, sh: /^(bakery|beverages|confectionery|pastry|deli|coffee|tea|ice_cream)$/, am: /^(restaurant|cafe|fast_food|food_court|ice_cream)$/ },
  runcit: { n: 'Runcit', em: '🛒', vs: /runcit|mart|kampung|pertanian/i, sh: /^(convenience|supermarket|grocery|butcher|greengrocer|seafood|general|frozen_food|farm)$/ },
  farmasi: { n: 'Farmasi', em: '💊', vs: /farmasi|kesihatan/i, sh: /^(chemist|medical_supply|herbalist|nutrition_supplements)$/, am: /^pharmacy$/ },
  fesyen: { n: 'Fesyen', em: '👗', vs: /fesyen|pakaian|kecantikan/i, sh: /^(clothes|shoes|fabric|tailor|boutique|bag|cosmetics|beauty|hairdresser|jewelry)$/ },
  elektronik: { n: 'Elektronik', em: '📱', vs: /elektronik|telefon/i, sh: /^(mobile_phone|electronics|computer|appliance)$/ },
  hadiah: { n: 'Hadiah', em: '🎁', vs: /hadiah|bunga/i, sh: /^(gift|florist|toys|stationery|books)$/ },
  servis: { n: 'Servis', em: '🔧', vs: /hardware|perkakasan|automotif|servis|dobi/i, sh: /^(hardware|doityourself|car_repair|car_parts|motorcycle|laundry|dry_cleaning|tyres)$/ }
};
const KATK = Object.keys(KAT);
/* Kedai rangkaian besar: keputusan di ibu pejabat, bukan di kaunter → tidak dipaparkan (tag brand OSM atau nama dikenali) */
const RANGKAIAN = /^(7[- ]?eleven|mr\.? ?diy|mr\.? ?dollar|kk ?(super ?)?mart|99 ?speed ?mart|myn?ews|family ?mart|watsons|guardian|aeon|giant|mydin|lotus'?s?|tesco|econsave|speedmart|mcdonald'?s?|kfc|pizza hut|domino'?s?|marrybrown|texas chicken|subway|starbucks|tealive|zus|baskin|secret recipe|dunkin|a&w|old ?town|petronas|shell|petron|caltex|bhp|maybank|cimb|bank islam|public bank|rhb|bsn|ambank|hong leong|bank rakyat|agrobank|affin|pos malaysia|celcom|maxis|digi|u ?mobile|unifi|mr\.? ?toy|eco[- ]?shop|daiso|uniqlo|padini|bata|vivo|oppo|samsung|huawei|senheng|courts|harvey norman|hwang ?dbs|pos laju|j&t|ninja ?van|gdex|dhl|shopee|lazada)\b/i;
const katOsm = (t) => KATK.find((k) => (KAT[k].am && KAT[k].am.test(t.amenity || '')) || KAT[k].sh.test(t.shop || '')) || 'lain';
const katVs = (c) => KATK.find((k) => KAT[k].vs.test(String(c || ''))) || 'lain';
const minggu = (t) => { const d = new Date(t + 8 * 3600e3); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };

/* Akaun tanpa had carian (kelulusan Pengasas): Admin, dan akaun penguji di bawah. Hanya cap SHA-256 e-mel disimpan dalam kod. */
const TANPA_HAD = ['37bc7eee92c6b0236d0827f2b6fe8147f657e510d1c02dda03eb6e6246051543'];
const cap = (s) => require('crypto').createHash('sha256').update(String(s || '').trim().toLowerCase()).digest('hex');

module.exports = (db, deps) => {
  deps = deps || {};
  const env = deps.env || process.env, PLACES_HAD = Number(deps.placesHad) || 900;
  const feat = deps.feat, isAdmin = deps.isAdmin || (() => false), nowF = deps.now || (() => Date.now());
  const fetchF = deps.fetch || (typeof fetch === 'function' ? fetch : null);
  const URL = deps.overpass || 'https://overpass-api.de/api/interpreter';
  const val = async (p) => (await db.ref(p).once('value')).val();
  const hari = () => new Date(nowF() + 8 * 3600e3).toISOString().slice(0, 10);
  async function had(uid, jenis, max) {
    let over = false;
    await db.ref('jd/rl/' + uid + '/' + hari() + '/' + jenis).transaction((n) => { over = false; if ((n || 0) >= max) { over = true; return; } return (n || 0) + 1; });
    return !over;
  }
  const pulang = (uid, jenis) => db.ref('jd/rl/' + uid + '/' + hari() + '/' + jenis).transaction((n) => (n > 0 ? n - 1 : 0));   // carian gagal tidak dikira
  const tanpaHad = (req) => { const t = (req.auth && req.auth.token) || {}; return isAdmin(req) || (t.email_verified === true && TANPA_HAD.includes(cap(t.email))); };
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
    /* 🗂️ Ikut kategori (suis jemputKategori, lalai MATI) */
    if (op === 'kat' || op === 'jurang' || op === 'misi' || op === 'jurangAdmin') {
      if (!(feat && await feat.isOn('jemputKategori'))) return { ok: true, on: false };
      const K = KATK.map((k) => ({ k, n: KAT[k].n, em: KAT[k].em }));
      if (op === 'kat') return { ok: true, on: true, kat: K };
      const vs = (await val('vshops')) || {}, arch = (await val('settings/vendorArchive')) || {};
      const aktif = Object.entries(vs).filter(([k, v]) => v && v.name && v.suspended !== true && !arch[k]).map(([, v]) => v);
      if (op === 'jurangAdmin') {
        if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
        const cand = (await val('grow/cand')) || {}, osm = (await val('jd/osm')) || {}, rows = {};
        KATK.concat(['lain']).forEach((k) => { rows[k] = { k, n: KAT[k] ? KAT[k].em + ' ' + KAT[k].n : 'Lain-lain', vendor: 0, scout: 0, jemput: 0, dicari: 0 }; });
        aktif.forEach((v) => { rows[katVs(v.cat)].vendor++; });
        Object.values(cand).forEach((c) => { if (!c || c.status === 'ditolak' || c.status === 'dikeluarkan') return; const r = rows[KAT[c.jenis] ? c.jenis : 'lain']; if (c.src && c.src.scout) r.scout++; r.dicari += (c.src && (c.src.misses || 0) + (c.src.orders || 0) + (c.src.supporters || 0)) || 0; });
        Object.values(osm).forEach((o) => { if (o && o.n) rows[KAT[o.j] ? o.j : 'lain'].jemput++; });
        const out = Object.values(rows).map((r) => Object.assign(r, { jurang: r.vendor === 0 && (r.jemput + r.scout + r.dicari) > 0 ? 'TINGGI' : r.vendor < 3 ? 'SEDERHANA' : 'RENDAH' }));
        return { ok: true, on: true, rows: out };
      }
      const lat = +d.lat, lng = +d.lng, ada = lat > 0.5 && lat < 7.6 && lng > 99.5 && lng < 119.5;
      const dekat = (k) => aktif.filter((v) => katVs(v.cat) === k && (!ada || v.lat == null || km(lat, lng, +v.lat, +v.lng) <= 5)).length;
      if (op === 'jurang') {   // pelanggan tekan kategori → berapa Vendor aktif kategori itu dalam 5 km
        const k = String(d.jenis || ''); if (!KAT[k]) throw new HttpsError('invalid-argument', 'Kategori tidak sah.');
        const n = dekat(k); return { ok: true, on: true, k, nama: KAT[k].n, em: KAT[k].em, n, kurang: n < 3 };
      }
      /* misi Rider: kategori paling kurang Vendor di kawasan; cari 3 kedai minggu ini (Scout) → lencana sahaja */
      const cnt = KATK.map((k) => [k, dekat(k)]).sort((a, b) => a[1] - b[1] || KATK.indexOf(a[0]) - KATK.indexOf(b[0]));
      const w = minggu(nowF()), sasar = cnt[0][0], buat = Object.keys((await val('jd/misi/' + uid + '/' + w + '/' + sasar)) || {}).length;
      return { ok: true, on: true, minggu: w, k: sasar, nama: KAT[sasar].n, em: KAT[sasar].em, vendor: cnt[0][1], sasaran: 3, buat: Math.min(buat, 3), siap: buat >= 3, lencana: buat >= 3 ? '🏅 Peninjau ' + KAT[sasar].n : null };
    }
    if (!(feat && await feat.isOn('jemputDekat'))) return { ok: true, on: false };
    if (op === 'on') return { ok: true, on: true, gp: !!(env.GOOGLE_PLACES_KEY && fetchF && await feat.isOn('jemputPlaces')) };   // butang ⚡ hanya bila Google benar-benar tersedia
    if (op === 'cari') {
      const lat = +(+d.lat).toFixed(3), lng = +(+d.lng).toFixed(3);
      if (!(lat > 0.5 && lat < 7.6 && lng > 99.5 && lng < 119.5)) throw new HttpsError('invalid-argument', 'Lokasi mesti di Malaysia.');
      const bebas = tanpaHad(req);
      if (!bebas && !(await had(uid, 'cari', CARI_SEHARI))) throw new HttpsError('resource-exhausted', 'Had carian hari ini telah dicapai. Cuba lagi esok.');
      const gagal = async (why) => { if (!bebas) await pulang(uid, 'cari'); return { ok: false, why }; };
      if (!fetchF) return gagal('tiada-rangkaian');
      const q = '[out:json][timeout:20];(nwr["name"]["shop"](around:' + JEJARI + ',' + lat + ',' + lng + ');nwr["name"]["amenity"~"^(restaurant|cafe|fast_food|food_court|pharmacy|ice_cream)$"](around:' + JEJARI + ',' + lat + ',' + lng + '););out center tags 120;';
      let j;
      try {
        const r = await fetchF(URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'MYRIDERKU-jemput/1.0' }, body: 'data=' + encodeURIComponent(q) });
        if (!r.ok) return gagal('Pelayan peta sibuk (http ' + r.status + '). Cuba sebentar lagi.');
        j = await r.json();
      } catch (e) { return gagal('Pelayan peta tidak dapat dihubungi. Cuba sebentar lagi.'); }
      const vn = await vendorNama(lat, lng), seen = {}, rows = [], rk = [], rkSeen = {};
      for (const e of (j && j.elements) || []) {
        const t = e.tags || {}, name = clean(t.name, 80); if (!name) continue;
        const la = e.lat != null ? e.lat : e.center && e.center.lat, lo = e.lon != null ? e.lon : e.center && e.center.lon; if (la == null) continue;
        const key = name.toLowerCase().replace(/[^a-z0-9]/g, ''); if (!key || seen[key]) continue; seen[key] = 1;
        if (t.brand || t['brand:wikidata'] || RANGKAIAN.test(name)) {   // kedai rangkaian besar → senarai berasingan (keputusan di ibu pejabat)
          const br = clean(t.brand || name, 60), sl = br.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 40);
          if (sl && !rkSeen[sl] && rk.length < 15) { rkSeen[sl] = 1; rk.push({ id: e.type[0] + e.id, b: sl, brand: br, name, km: +km(lat, lng, la, lo).toFixed(2), la: +(+la).toFixed(5), lo: +(+lo).toFixed(5) }); }
          continue;
        }
        if (vn.some((v) => v && (v === key || (v.length >= 5 && key.includes(v)) || (key.length >= 5 && v.includes(key))))) continue;   // sudah Vendor MYRIDERKU
        const n = nombor([t['contact:whatsapp'], t.phone, t['contact:phone'], t.mobile, t['contact:mobile']].filter(Boolean).join(';'));
        const wa = nombor(t['contact:whatsapp']).wa || n.wa;
        const email = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(t.email || t['contact:email'] || '') ? clean(t.email || t['contact:email'], 100) : '';
        const web = /^https?:\/\//i.test(t.website || t['contact:website'] || '') ? clean(t.website || t['contact:website'], 200) : '';
        const jn = katOsm(t); if (KAT[d.jenis] && jn !== d.jenis) continue;   // tapis kategori (pilihan)
        rows.push({ id: e.type[0] + e.id, jenis: jn, name, cat: JENIS[t.shop] || JENIS[t.amenity] || (KAT[jn] ? KAT[jn].n : 'Kedai'), km: +km(lat, lng, la, lo).toFixed(2), la: +(+la).toFixed(5), lo: +(+lo).toFixed(5), wa: wa || '', tel: n.tel || '', email, web });
      }
      rows.sort((a, b) => a.km - b.km); const top = rows.slice(0, 60);
      const inv = await Promise.all(top.map((x) => Promise.all([val('jd/osm/' + x.id + '/n'), x.wa || x.tel ? null : val('jd/osm/' + x.id + '/sah')])));
      top.forEach((x, i) => { x.n = inv[i][0] || 0; const s = inv[i][1]; if (s) { const nn = nombor(s); x.wa = nn.wa || ''; x.tel = nn.tel || ''; x.dari = 'pengguna'; } });
      rk.sort((a, b) => a.km - b.km);
      const rn = await Promise.all(rk.map((x) => Promise.all([val('jd/rk/' + x.b + '/n'), val('jd/rk/' + x.b + '/by/' + uid)])));
      rk.forEach((x, i) => { x.n = rn[i][0] || 0; x.mine = !!rn[i][1]; });
      const res = { ok: true, on: true, rows: top, rangkaian: rk, sumber: '© OpenStreetMap contributors' };
      if (!bebas) res.baki = Math.max(0, CARI_SEHARI - Number((await val('jd/rl/' + uid + '/' + hari() + '/cari')) || 0));   // baki carian hari ini (paparan sahaja)
      return res;
    }
    if (op === 'nombor') {   // 🤝 nombor PERNIAGAAN yang ditampal pengguna — sah selepas 2 pengguna BERBEZA tampal nombor sama
      const id = String(d.id || ''); if (!/^[nwr]\d{1,14}$/.test(id)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
      let t = String(d.tel || '').replace(/\D/g, ''); if (t.startsWith('0')) t = '6' + t; if (!/^60\d{8,10}$/.test(t)) throw new HttpsError('invalid-argument', 'Nombor tidak sah.');
      if (!(await had(uid, 'nombor', 30))) throw new HttpsError('resource-exhausted', 'Had hari ini telah dicapai.');
      await db.ref('jd/osm/' + id + '/t/' + t + '/' + uid).set(true);
      const by = (await val('jd/osm/' + id + '/t/' + t)) || {};
      if (Object.keys(by).length >= 2 && !(await val('jd/osm/' + id + '/sah'))) await db.ref('jd/osm/' + id + '/sah').set(t);
      return { ok: true, sah: Object.keys(by).length >= 2 };
    }
    if (op === 'telefon') {   // ⚡ nombor auto dari Google Places (suis jemputPlaces, lalai MATI; had keras sebulan; keputusan TIDAK disimpan — ikut syarat Google)
      const id = String(d.id || ''); if (!/^[nwr]\d{1,14}$/.test(id)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
      const sah = await val('jd/osm/' + id + '/sah');
      if (sah) { const nn = nombor(sah); return Object.assign({ ok: true, found: true, dari: 'pengguna' }, nn); }
      const key = env.GOOGLE_PLACES_KEY;
      if (!(feat && await feat.isOn('jemputPlaces')) || !key || !fetchF) return { ok: true, found: false, why: 'manual' };
      const la = +d.la, lo = +d.lo, nm = clean(d.name, 80); if (!nm || !(la > 0.5 && la < 7.6 && lo > 99.5 && lo < 119.5)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
      if (!(await had(uid, 'telefon', 30))) throw new HttpsError('resource-exhausted', 'Had hari ini telah dicapai.');
      const bln = hari().slice(0, 7); let penuh = false;
      await db.ref('jd/gp/' + bln).transaction((n) => { penuh = false; if ((n || 0) >= PLACES_HAD) { penuh = true; return; } return (n || 0) + 1; });
      if (penuh) return { ok: true, found: false, why: 'kuota' };
      try {
        const r = await fetchF('https://places.googleapis.com/v1/places:searchText', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'places.nationalPhoneNumber,places.internationalPhoneNumber,places.googleMapsUri' },
          body: JSON.stringify({ textQuery: nm, maxResultCount: 1, languageCode: 'ms', locationBias: { circle: { center: { latitude: la, longitude: lo }, radius: 300 } } }) });
        if (!r.ok) return { ok: true, found: false, why: 'google-' + r.status };
        const pl = ((await r.json()) || {}).places || [], p0 = pl[0] || {};
        const nn = nombor(p0.internationalPhoneNumber || p0.nationalPhoneNumber || '');
        return { ok: true, found: !!(nn.wa || nn.tel), dari: 'google', wa: nn.wa || '', tel: nn.tel || '', maps: /^https:\/\//.test(p0.googleMapsUri || '') ? p0.googleMapsUri : '' };
      } catch (e) { return { ok: true, found: false, why: 'google-ralat' }; }
    }
    if (op === 'mahu') {   // 👍 "Saya mahu <jenama> dalam MYRIDERKU" — sekali setiap pengguna setiap jenama; bukti permintaan untuk Admin hubungi ibu pejabat
      const b = String(d.b || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 40); if (!b) throw new HttpsError('invalid-argument', 'Jenama tidak sah.');
      const mine = await val('jd/rk/' + b + '/by/' + uid);
      if (!mine) {
        if (!(await had(uid, 'mahu', JEMPUT_SEHARI))) throw new HttpsError('resource-exhausted', 'Had hari ini telah dicapai.');
        await db.ref('jd/rk/' + b + '/by/' + uid).set(nowF());
        await db.ref('jd/rk/' + b).update({ nama: clean(d.brand || b, 60), at: nowF() });
        await db.ref('jd/rk/' + b + '/n').transaction((n) => (n || 0) + 1);
      }
      return { ok: true, n: (await val('jd/rk/' + b + '/n')) || 1, again: !!mine };
    }
    if (op === 'rangkaianAdmin') {
      if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
      const all = (await val('jd/rk')) || {};
      return { ok: true, on: true, rows: Object.entries(all).map(([b, x]) => ({ b, nama: (x && x.nama) || b, n: (x && x.n) || 0, at: (x && x.at) || 0 })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 100) };
    }
    if (op === 'jemput') {   // rekod jemputan (kiraan sahaja) — dipanggil sebelum pengguna membuka WhatsApp/Call/Email sendiri
      const id = String(d.id || ''); if (!/^[nwr]\d{1,14}$/.test(id)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
      const mine = await val('jd/osm/' + id + '/by/' + uid);
      if (!mine) {
        if (!(await had(uid, 'jemput', JEMPUT_SEHARI))) throw new HttpsError('resource-exhausted', 'Had ' + JEMPUT_SEHARI + ' jemputan sehari telah dicapai. Terima kasih atas sokongan anda!');
        await db.ref('jd/osm/' + id + '/by/' + uid).set(nowF());
        if (KAT[d.jenis]) await db.ref('jd/osm/' + id + '/j').set(d.jenis);   // kategori untuk peta jurang Admin
        await db.ref('jd/osm/' + id + '/n').transaction((n) => (n || 0) + 1);
        await db.ref('jd/kira/' + uid).transaction((n) => (n || 0) + 1);
      }
      return { ok: true, n: (await val('jd/osm/' + id + '/n')) || 1, again: !!mine };
    }
    throw new HttpsError('invalid-argument', 'Op tidak sah.');
  }
  return { api, nombor, gmap, KAT, katOsm, katVs, minggu };
};
