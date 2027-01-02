/* 🚚 MYRIDERKU × Delyva (suis delyvaPos, MATI lalai; perlukan suis posVendor).
   Model "SaaS/Platform" Delyva: setiap Vendor menyambung akaun Delyva SENDIRI. Kos kurier ditolak oleh Delyva daripada
   kredit Delyva Vendor itu. MYRIDERKU tidak memegang, membayar atau menokok kos kurier; wallet, ledger, komisen dan
   caj pos yang dibayar pelanggan TIDAK disentuh oleh fail ini.

   Keselamatan:
   - Kunci API Vendor disulitkan (AES-256-GCM, diikat pada uid) di delyva/{uid}; tidak pernah dipulangkan ke telefon.
   - delyva, delyvaJob, delyvaAktif: pelayan sahaja (peraturan pangkalan data menolak akses klien secara lalai).
   - Kos kurier disimpan di delyvaJob sahaja, tidak dalam vorders (pelanggan boleh membaca vorders).
   - Tempahan tidak boleh berganda: satu kunci idempotency bagi setiap pesanan, diguna semula jika talian terputus.
   - Status diambil terus daripada Delyva, bukan daripada data yang dihantar orang luar. */
'use strict';
const { sekali } = require('./lib/tx');
const crypto = require('crypto');
const { HttpsError } = require('firebase-functions/v2/https');

const BASE = 'https://api.delyva.app/v1.0';
const ID = /^[A-Za-z0-9_-]{1,128}$/;
const DID = /^[A-Za-z0-9-]{1,64}$/;
const SEGAR_MS = 10 * 60e3, PASTI_MS = 23 * 36e5;
const NEGERI = { sm: ['Johor', 'Kedah', 'Kelantan', 'Melaka', 'Negeri Sembilan', 'Pahang', 'Perak', 'Perlis', 'Pulau Pinang', 'Selangor', 'Terengganu', 'W.P. Kuala Lumpur', 'W.P. Putrajaya'], ss: ['Sabah', 'Sarawak', 'W.P. Labuan'] };
const CONTOH = { sm: { address1: 'Jalan Ampang', city: 'Kuala Lumpur', state: 'Kuala Lumpur', postcode: '50450', country: 'MY' }, ss: { address1: 'Jalan Gaya', city: 'Kota Kinabalu', state: 'Sabah', postcode: '88000', country: 'MY' } };
const TIADA = [11, 99, 900];                                      // tempahan tidak jadi: boleh tempah semula
const MASALAH = [501, 650, 651, 654, 655, 661, 663, 701];         // jangan lepaskan bayaran secara automatik
const TAMAT = [651, 663, 700, 701, 1000];
const TEKS = { 0: 'Tempahan dibuat', 10: 'Menunggu bayaran di Delyva', 100: 'Tempahan kurier berjaya', 110: 'Label sedia', 200: 'Menunggu kurier mengambil bungkusan', 400: 'Kurier dalam perjalanan mengambil', 450: 'Kurier tiba untuk mengambil', 475: 'Kurier belum berjaya mengambil bungkusan', 500: 'Kurier sudah mengambil bungkusan', 501: 'Penghantaran ditahan sementara', 555: 'Tiba di hab kurier', 556: 'Bertolak dari hab kurier', 600: 'Dalam penghantaran ke alamat', 625: 'Kurier tiba di alamat', 650: 'Penghantaran belum berjaya', 651: 'Bungkusan hilang atau rosak', 654: 'Penghantaran dibatalkan kurier', 655: 'Penghantaran gagal', 661: 'Dalam perjalanan pulang ke kedai', 663: 'Pemulangan belum berjaya', 700: 'Bungkusan sudah sampai', 701: 'Bungkusan dipulangkan ke kedai', 1000: 'Penghantaran selesai' };
const teks = (c) => TEKS[c] || 'Dalam proses kurier';

const r2 = (n) => Math.round(Number(n) * 100) / 100;
const text = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const tel = (v) => { const d = String(v || '').replace(/\D/g, ''); return d.startsWith('0') ? '6' + d : d; };
const negeriApi = (n) => String(n || '').replace(/^W\.P\.\s*/, '').replace('Pulau Pinang', 'Penang');
const berat = (v) => { const n = Number(v); if (!Number.isFinite(n) || n < 0.1 || n > 30) throw new HttpsError('invalid-argument', 'Berat mesti antara 0.1 hingga 30 kg.'); return r2(n); };

function rahsia() {
  const s = process.env.KURIER_KEY || process.env.FIREBASE_SERVICE_ACCOUNT_B64 || (process.env.FUNCTIONS_EMULATOR === 'true' ? 'ujian-emulator-sahaja' : '');
  if (!s) throw new HttpsError('failed-precondition', 'Sambungan kurier belum dikonfigurasi di pelayan.');
  return Buffer.from(crypto.hkdfSync('sha256', s, 'myriderku-delyva', 'kunci-api-vendor-v1', 32));
}
const sulit = (uid, s) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', rahsia(), iv); c.setAAD(Buffer.from(uid)); const b = Buffer.concat([c.update(s, 'utf8'), c.final()]); return [iv, c.getAuthTag(), b].map((x) => x.toString('base64')).join('.'); };
const buka = (uid, s) => {
  try { const [iv, tag, b] = String(s).split('.').map((x) => Buffer.from(x, 'base64')); const d = crypto.createDecipheriv('aes-256-gcm', rahsia(), iv); d.setAAD(Buffer.from(uid)); d.setAuthTag(tag); return Buffer.concat([d.update(b), d.final()]).toString('utf8'); }
  catch (e) { if (e instanceof HttpsError) throw e; throw new HttpsError('failed-precondition', 'Sila sambung semula akaun Delyva anda.'); }
};

module.exports = (db, requireAuth, deps) => {
  const on = async () => (await deps.feat.isOn('posVendor')) && (await deps.feat.isOn('delyvaPos'));
  const val = async (p) => (await db.ref(p).once('value')).val();

  /** Panggil API Delyva. Ralat membawa .pasti = true bila Delyva jelas menolak (tiada tempahan dibuat). */
  async function api(key, method, path, body, opt) {
    const o = opt || {}, ctl = new AbortController(), t = setTimeout(() => ctl.abort(), o.ms || 15000);
    const salah = (kod, m, pasti) => Object.assign(new HttpsError(kod, m), { pasti: !!pasti });
    try {
      let res;
      try { res = await fetch(BASE + path, { method, redirect: 'error', signal: ctl.signal, headers: Object.assign({ 'X-Delyvax-Access-Token': key, Accept: o.pdf ? 'application/pdf' : 'application/json' }, body ? { 'Content-Type': 'application/json' } : {}, o.idem ? { 'idempotency-key': o.idem } : {}), body: body ? JSON.stringify(body) : undefined }); }
      catch (e) { throw salah('unavailable', 'Delyva tidak dapat dihubungi sekarang. Cuba sebentar lagi 🤍'); }
      if (o.pdf && res.ok) { const b = Buffer.from(await res.arrayBuffer()); if (b.length > 3e6 || b.slice(0, 4).toString() !== '%PDF') throw salah('failed-precondition', 'Label belum sedia. Cuba sebentar lagi, atau cetak terus di portal Delyva.'); return b; }
      let j = null; try { j = await res.json(); } catch (e) { j = null; }
      if (res.status === 401 || res.status === 403) throw salah('failed-precondition', 'Kunci API Delyva tidak diterima. Semak dan sambung semula akaun Delyva anda.', true);
      const er = j && (j.error || (Array.isArray(j.errors) && j.errors[0]));
      if (!res.ok || er) {
        const m = text((er && er.message) || (j && j.message) || '', 140), jelas = res.status >= 400 && res.status < 500 && ![408, 409, 425, 429].includes(res.status);
        console.warn('delyva', method, path.split('/')[1], res.status);
        throw salah('failed-precondition', m ? 'Delyva: ' + m : 'Delyva tidak dapat memproses permintaan ini sekarang.', jelas);
      }
      if (!j || typeof j !== 'object') throw salah('unavailable', 'Jawapan Delyva tidak dapat dibaca. Cuba sebentar lagi.');
      return j.data !== undefined && j.data !== null ? j.data : j;
    } finally { clearTimeout(t); }
  }

  const akaun = async (uid) => { const a = await val('delyva/' + uid); if (!a || !a.k) throw new HttpsError('failed-precondition', 'Sambung akaun Delyva anda dahulu.'); return { key: buka(uid, a.k), cust: a.cust, asal: a.asal }; };
  const titik = (a) => ({ address1: a.alamat, city: a.bandar, state: negeriApi(a.negeri), postcode: a.poskod, country: 'MY' });
  const tujuan = (p) => ({ address1: p.alamat, city: '', state: negeriApi(p.negeri), postcode: p.poskod, country: 'MY' });

  /** Harga kurier untuk bungkusan. Servis segera/hari sama tidak dipaparkan: itu kerja Rider MYRIDERKU. */
  async function harga(ak, ke, kg) {
    const d = await api(ak.key, 'POST', '/service/instantQuote', { customerId: ak.cust, origin: titik(ak.asal), destination: ke, weight: { unit: 'kg', value: kg }, itemType: 'PARCEL' });
    return (Array.isArray(d.services) ? d.services : []).map((x) => {
      const s = x.service || {}, c = s.serviceCompany || x.serviceCompany || {};
      return { kod: String(s.code || ''), nama: text(s.name || c.name, 60), kurier: text(c.name || s.name, 40), rm: r2(x.price && x.price.amount), my: !x.price || !x.price.currency || x.price.currency === 'MYR', jenis: String(s.serviceType || '') };
    }).filter((x) => /^[A-Za-z0-9_.-]{1,60}$/.test(x.kod) && x.my && x.rm > 0 && !/instant|same.?day|\bmoto|^SDD?$|^COD-|international/i.test(x.kod + ' ' + x.nama) && !/^(INSTANT|SD|MOTO|INTERNATIONAL|COD)/i.test(x.jenis))
      .sort((a, b) => a.rm - b.rm).slice(0, 12).map(({ kod, nama, kurier, rm }) => ({ kod, nama, kurier, rm }));
  }

  const buang = async (v, id) => {
    await sekali(db.ref('vorders/' + v + '/' + id), (o) => { if (!o || !o.pos || o.pos.dipos) return o; const p = Object.assign({}, o.pos); delete p.dv; delete p.awb; delete p.kurier; o.pos = p; return o; });
    await db.ref().update({ ['delyvaJob/' + id]: null, ['delyvaAktif/' + id]: null });
  };

  /** Salin status Delyva ke pesanan. Selepas kurier mengambil bungkusan, pesanan ditanda "dipos" secara automatik. */
  async function salin(v, id, job, d) {
    const code = Number(d && d.statusCode), awb = String((d && d.consignmentNo) || job.awb || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 30), now = Date.now();
    const c = Number.isInteger(code) ? code : Number(job.code || 0);
    const o = await val('vorders/' + v + '/' + id);
    if (TIADA.includes(c) && !(o && o.pos && o.pos.dipos)) { await buang(v, id); return { batal: true, code: c }; }
    let baharu = false;
    await db.ref('delyvaJob/' + id).transaction((j) => { if (!j) return j; baharu = Number(j.code) !== c; j.code = c; j.awb = awb; j.segar = now; return j; });
    await sekali(db.ref('vorders/' + v + '/' + id), (x) => { if (!x || !x.pos) return x; x.pos = Object.assign({}, x.pos, { kurier: job.kurier, dv: { code: c, txt: teks(c), at: now } }, awb ? { awb } : {}); return x; });
    await db.ref('delyvaAktif/' + id).set(TAMAT.includes(c) ? null : { v, at: now });
    if (awb.length >= 6 && o && o.status === 'siap' && !(o.pos && o.pos.dipos) && (c >= 500 && c !== 900)) await deps.pos().catat(v, id, job.kurier, awb).catch((e) => console.warn('delyva catat', id, e.message));
    if (baharu && o && (c === 700 || c === 1000) && o.status === 'siap' && deps.push) Promise.resolve(deps.push.toUser(o.customerUid, ['customer'], { title: '🏠 Bungkusan anda sudah sampai?', body: 'Kurier memaklumkan bungkusan sudah dihantar. Semak dengan tenang, kemudian tekan "Diterima" ya 🤍', url: '/customer-shop.html' })).catch(() => {});
    return { code: c, awb, txt: teks(c) };
  }
  async function segarkan(v, id, paksa) {
    const job = await val('delyvaJob/' + id); if (!job || job.v !== v || job.st !== 'ok' || !DID.test(String(job.did))) return null;
    if (!paksa && Date.now() - Number(job.segar || 0) < SEGAR_MS) return { code: job.code, awb: job.awb || '', txt: teks(job.code) };
    const ak = await akaun(v);
    await db.ref('delyvaJob/' + id + '/segar').set(Date.now());
    return salin(v, id, job, await api(ak.key, 'GET', '/order/' + job.did, null, { ms: 8000 }));
  }

  const A = { harga, TEKS };
  /** Sapuan harian: kemas kini status pos yang masih bergerak (maks 40, paling lama tidak disemak dahulu). */
  A.sapu = async () => {
    if (!(await on())) return { n: 0 };
    const L = Object.entries((await val('delyvaAktif')) || {}).sort((a, b) => Number(a[1].at || 0) - Number(b[1].at || 0)).slice(0, 40); let n = 0;
    for (let i = 0; i < L.length; i += 10) await Promise.all(L.slice(i, i + 10).map(async ([id, x]) => { try { if (await segarkan(x.v, id)) n++; } catch (e) { console.warn('delyva sapu', id, e.message); await db.ref('delyvaAktif/' + id + '/at').set(Date.now()).catch(() => {}); } }));
    return { n };
  };
  /** Auto-selesai 7 hari ditahan jika kurier melaporkan masalah (hilang, gagal, dipulangkan): lindungi wang pelanggan. */
  A.tahan = async (v, id) => {
    const dv = await val('vorders/' + v + '/' + id + '/pos/dv'); if (!dv) return false;
    if (!MASALAH.includes(Number(dv.code))) return false;
    const r = await db.ref('delyvaJob/' + id + '/amaran').transaction((x) => (x ? undefined : Date.now()));
    if (r.committed && deps.push && deps.push.toAdmins) Promise.resolve(deps.push.toAdmins({ title: '📦 Pos perlu perhatian', body: teks(Number(dv.code)) + '. Bayaran pesanan pos ditahan sehingga disemak.', url: 'admin.html' }, 'vorder')).catch(() => {});
    return true;
  };

  A.kedaiDelyva = async (req) => {
    const d = req.data || {}, op = String(d.op || '');
    if (!(await on())) return { enabled: false };
    const uid = requireAuth(req), id = String(d.orderId || '');
    if (op === 'jejak') {   // pelanggan atau kedai pesanan ini
      const v = d.v ? String(d.v) : uid; if (!ID.test(v) || !ID.test(id)) throw new HttpsError('invalid-argument', 'Pesanan tidak sah.');
      const o = await val('vorders/' + v + '/' + id); if (!o || (v !== uid && o.customerUid !== uid)) throw new HttpsError('permission-denied', 'Pesanan ini bukan milik anda.');
      return Object.assign({ enabled: true }, await segarkan(v, id));
    }
    const vend = await val('vendors/' + uid);
    if (!vend || vend.approved !== true) throw new HttpsError('permission-denied', 'Untuk Vendor yang diluluskan sahaja.');
    if (op === 'get') { const a = await val('delyva/' + uid); return { enabled: true, sambung: !!(a && a.k), asal: (a && a.asal) || null, negeri: NEGERI.sm.concat(NEGERI.ss) }; }
    if (op === 'putus') { await db.ref('delyva/' + uid).remove(); return { ok: true }; }
    if (['sambung', 'anggar', 'harga', 'tempah'].includes(op)) {
      const now = Date.now(), k = await db.ref('ratelimit/dv_' + uid).transaction((t) => (t && now - Number(t) < 1500) ? undefined : now);
      if (!k.committed) throw new HttpsError('resource-exhausted', 'Sekejap ya, permintaan tadi masih diproses 🤍');
    }
    if (op === 'sambung') {
      const a = d.asal || {}, asal = { nama: text(a.nama, 60), tel: tel(a.tel), alamat: text(a.alamat, 200), bandar: text(a.bandar, 50), poskod: String(a.poskod || '').trim(), negeri: text(a.negeri, 40) };
      if (asal.nama.length < 2 || asal.tel.length < 10 || asal.tel.length > 13) throw new HttpsError('invalid-argument', 'Isi nama dan telefon pengirim.');
      if (asal.alamat.length < 8 || asal.bandar.length < 2) throw new HttpsError('invalid-argument', 'Isi alamat dan bandar tempat kurier mengambil bungkusan.');
      if (!/^\d{5}$/.test(asal.poskod)) throw new HttpsError('invalid-argument', 'Poskod mesti 5 digit.');
      if (!NEGERI.sm.concat(NEGERI.ss).includes(asal.negeri)) throw new HttpsError('invalid-argument', 'Pilih negeri.');
      const lama = await val('delyva/' + uid), key = String(d.key || '').trim();
      if (!key) { if (!lama || !lama.k) throw new HttpsError('invalid-argument', 'Tampal kunci API Delyva anda.'); await db.ref('delyva/' + uid + '/asal').set(asal); return { ok: true }; }
      if (!/^[\x21-\x7e]{16,2000}$/.test(key)) throw new HttpsError('invalid-argument', 'Kunci API tidak lengkap. Salin semula dari portal Delyva.');
      const c = await api(key, 'GET', '/customer'), cust = Number((Array.isArray(c) ? c[0] : c || {}).id);
      if (!Number.isInteger(cust) || cust <= 0) throw new HttpsError('failed-precondition', 'Akaun pelanggan Delyva tidak ditemui untuk kunci ini.');
      await db.ref('delyva/' + uid).set({ k: sulit(uid, key), cust, asal, at: Date.now() });
      return { ok: true };
    }
    if (op === 'anggar') {
      const kg = berat(d.kg), ak = await akaun(uid), out = {};
      await Promise.all(['sm', 'ss'].map(async (z) => { const L = await harga(ak, CONTOH[z], kg); out[z] = L[0] ? { rm: L[0].rm, kurier: L[0].kurier } : null; }));
      return { ok: true, kg, anggar: out };
    }
    if (!ID.test(id)) throw new HttpsError('invalid-argument', 'Pesanan tidak sah.');
    const o = await val('vorders/' + uid + '/' + id); if (!o || !o.pos) throw new HttpsError('failed-precondition', 'Ini bukan pesanan pos.');
    const job = await val('delyvaJob/' + id);
    if (op === 'harga' || op === 'tempah') {
      if (o.status !== 'siap') throw new HttpsError('failed-precondition', 'Sahkan semua item, kemudian tanda pesanan "Siap" dahulu.');
      if (job && job.st === 'ok') { if (op === 'tempah') return { ok: true, already: true, awb: job.awb || '', kurier: job.kurier, rm: job.rm }; throw new HttpsError('failed-precondition', 'Kurier sudah ditempah untuk pesanan ini.'); }
      if (o.pos.awb || o.pos.dipos) throw new HttpsError('failed-precondition', 'Pesanan ini sudah ada No. Jejak.');
    }
    if (op === 'harga') { if (job) return { ok: true, tunggu: true, pilih: { kod: job.kod, kurier: job.kurier, rm: job.rm, kg: job.kg } }; return { ok: true, kg: berat(d.kg), pos: r2(o.pos.rm), senarai: await harga(await akaun(uid), tujuan(o.pos), berat(d.kg)) }; }
    if (op === 'tempah') {
      const ak = await akaun(uid); let J = job;
      if (J && Date.now() - Number(J.at) > PASTI_MS) {   // kunci idempotency Delyva luput selepas 24 jam
        if (d.semak !== true) throw new HttpsError('failed-precondition', 'Cubaan lama belum dapat dipastikan. Semak portal Delyva dahulu. Jika tiada tempahan untuk pesanan ini, sahkan untuk cuba semula.', { semak: true });
        await db.ref('delyvaJob/' + id).remove(); J = null;
      }
      if (!J) {
        const kg = berat(d.kg), kod = String(d.kod || ''), s = (await harga(ak, tujuan(o.pos), kg)).find((x) => x.kod === kod);
        if (!s) throw new HttpsError('failed-precondition', 'Kurier ini tidak tersedia sekarang. Semak harga semula.');
        if (!(Math.abs(s.rm - Number(d.rm)) <= 0.011)) throw new HttpsError('failed-precondition', 'Harga kurier telah berubah kepada RM' + s.rm.toFixed(2) + '. Semak harga semula.');
        J = { v: uid, st: 'proses', idem: 'mrk-' + id + '-' + crypto.randomBytes(6).toString('hex'), kg, kod, kurier: s.kurier, rm: s.rm, at: Date.now() };
      }
      const now = Date.now(), L = await db.ref('delyvaJob/' + id).transaction((x) => (x && (x.st === 'ok' || now - Number(x.kunci || 0) < 25000)) ? undefined : Object.assign({}, x || J, { kunci: now }));
      if (!L.committed) throw new HttpsError('aborted', 'Tempahan sedang diproses. Tunggu sebentar ya 🤍');
      J = L.snapshot.val();
      const inv = [{ name: 'Barang kedai', type: 'PARCEL', price: { amount: r2(Number(o.sub) || 0), currency: 'MYR' }, weight: { unit: 'kg', value: J.kg }, quantity: 1 }];
      let r;
      try {
        r = await api(ak.key, 'POST', '/order', { customerId: ak.cust, process: true, poll: true, serviceCode: J.kod, itemType: 'PARCEL', source: 'MYRIDERKU', referenceNo: id,
          origin: { scheduledAt: 'now', inventory: inv, contact: Object.assign({ name: ak.asal.nama, phone: ak.asal.tel }, titik(ak.asal)) },
          destination: { inventory: inv, contact: Object.assign({ name: o.pos.nama, phone: tel(o.pos.tel) }, tujuan(o.pos)) } }, { idem: J.idem, ms: 20000 });
      } catch (e) {
        if (e.pasti) { await db.ref('delyvaJob/' + id).remove(); throw e; }
        await db.ref('delyvaJob/' + id + '/kunci').remove();
        throw new HttpsError('unavailable', 'Talian ke Delyva terputus dan tempahan belum dapat dipastikan. Tekan "Cuba semula": sistem menyambung tempahan yang sama, tidak menempah dua kali.');
      }
      const did = String(r.orderId || r.id || '');
      if (!DID.test(did)) { await db.ref('delyvaJob/' + id + '/kunci').remove(); throw new HttpsError('unavailable', 'Jawapan Delyva belum lengkap. Tekan "Cuba semula"; tempahan tidak akan berganda.'); }
      const siap = { v: uid, st: 'ok', did, kg: J.kg, kod: J.kod, kurier: J.kurier, rm: J.rm, at: J.at, code: Number(r.statusCode) || 0 };
      await db.ref('delyvaJob/' + id).set(siap);
      const s = await salin(uid, id, siap, r);
      if (s.batal) throw new HttpsError('failed-precondition', 'Delyva tidak dapat membuat tempahan ini. Semak kredit Delyva anda, kemudian cuba semula.');
      return { ok: true, awb: s.awb, kurier: J.kurier, rm: J.rm, txt: s.txt };
    }
    if (!job || job.st !== 'ok' || job.v !== uid) throw new HttpsError('failed-precondition', 'Tiada tempahan Delyva untuk pesanan ini.');
    if (op === 'label') return { ok: true, pdf: (await api((await akaun(uid)).key, 'GET', '/order/' + job.did + '/label', null, { pdf: true })).toString('base64') };
    if (op === 'serah') { if (!job.awb) throw new HttpsError('failed-precondition', 'No. Jejak belum keluar. Tekan Semak status dahulu.'); return deps.pos().catat(uid, id, job.kurier, job.awb); }
    if (op === 'batal') {
      if (o.pos.dipos) throw new HttpsError('failed-precondition', 'Bungkusan sudah diserahkan kepada kurier.');
      await api((await akaun(uid)).key, 'POST', '/order/' + job.did + '/cancel', {}); 
      const r = await segarkan(uid, id, true); if (!r || !r.batal) throw new HttpsError('unavailable', 'Pembatalan sedang diproses oleh Delyva. Semak status sebentar lagi.');
      return { ok: true };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak dikenali.');
  };
  return A;
};
