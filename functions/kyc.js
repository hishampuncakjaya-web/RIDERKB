/* MYRIDERKU — Pengesahan Identiti Rider (KYC), wajib sebelum Rider baharu diluluskan.
   Aliran:
     1. Rider isi maklumat: nama penuh ikut MyKad, no. MyKad, lesen (kelas + tarikh tamat), no. plat & kenderaan,
        waris/kontak kecemasan, media sosial (PILIHAN).
     2. Rider muat naik 4 gambar: MyKad (depan), selfie sambil pegang MyKad, lesen memandu, kenderaan dengan no. plat jelas.
     3. Rider sahkan nombor telefon melalui WhatsApp (kod 6 digit dihantar ke nombor Admin) — kos sifar, tiada SMS.
     4. Rider tanda persetujuan (PDPA) dan hantar → status 'submitted' → Admin dimaklumkan.
     5. Pasukan Pengesahan menyemak satu per satu (senarai semak wajib), kemudian LULUS (riders/{uid}/approved = true) atau TOLAK dengan sebab.
        Rider yang ditolak boleh betulkan & hantar semula.
   KESELAMATAN & PRIVASI:
     - Gambar dokumen TIDAK disimpan dalam RTDB dan TIDAK awam. Pelayan memuat naik ke Cloudinary sebagai aset "authenticated"
       (peribadi). RTDB simpan public_id sahaja. Admin melihat melalui pautan bertandatangan yang tamat dalam 10 minit.
     - No. MyKad penuh TIDAK disimpan. Hanya 4 digit terakhir + HMAC-SHA256 (kunci pelayan) untuk kesan MyKad yang sama
       digunakan oleh akaun lain (kycIc/{hash}).
     - Semua nod kyc* dibaca/ditulis oleh pelayan sahaja (Rules lalai: tolak).
     - Dokumen permohonan yang DITOLAK dan tidak dihantar semula dalam 30 hari, atau draf yang tidak disentuh 60 hari,
       dipadam dari Cloudinary oleh kerja harian (cleanup).
   Nod: kyc/{uid}, kycIc/{hash}, kycQueue/{uid}, kycRL/{uid}/{hari}, kycAudit/{push}. */
'use strict';
const crypto = require('crypto');
const { HttpsError } = require('firebase-functions/v2/https');

const KINDS = { ic: 'MyKad (depan)', selfie: 'Selfie sambil pegang MyKad', license: 'Lesen memandu', vehicle: 'Kenderaan dengan no. plat' };
const CHECKS = { name: 'Nama MyKad padan dengan nama akaun', selfie: 'Wajah selfie padan dengan MyKad', license: 'Lesen sah & kelas betul', plate: 'No. plat padan dengan gambar kenderaan', phone: 'Telefon disahkan melalui WhatsApp' };
const LIC = ['B2', 'B1', 'B', 'D', 'DA', 'E'];
/* 🚗 Jenis kenderaan (Motor/Kereta): disahkan Pasukan Pengesahan → kenderaan/{uid}. Hanya 'Kereta' yang disahkan boleh menerima
   job Kereta (dispatch + acceptOrder). Rider tanpa jenis disahkan = Motor.
   Disimpan di kenderaan/{uid} (pelayan sahaja — klien tidak boleh menulis), BUKAN riders/{uid} yang boleh ditulis Rider sendiri. Tiada wang/tambang/formula disentuh. */
const JENIS = ['Motor', 'Kereta'], JLIC = { Motor: ['B2', 'B1', 'B'], Kereta: ['D', 'DA'] };
const licOk = (j, cls) => (cls || []).some((c) => JLIC[j].includes(c));
const URL_TTL_S = 600, MAX_DATAURL = 1400000, DAILY_UPLOADS = 25, NOT_SET = 'BELUM_DITETAPKAN';
const REJECT_KEEP_MS = 30 * 864e5, DRAFT_KEEP_MS = 60 * 864e5;
const UID_RE = /^[A-Za-z0-9_-]{1,128}$/;
const text = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const digits = (v) => String(v == null ? '' : v).replace(/\D/g, '');
const mytDay = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);

/** No. MyKad: 12 digit YYMMDD-PB-####. Pulangkan tarikh lahir (ms) atau null jika tidak sah. */
function icDob(ic) {
  if (!/^\d{12}$/.test(ic)) return null;
  const yy = +ic.slice(0, 2), mm = +ic.slice(2, 4), dd = +ic.slice(4, 6);
  const nowYY = new Date().getUTCFullYear() % 100, year = (yy > nowYY ? 1900 : 2000) + yy;
  const t = Date.UTC(year, mm - 1, dd);
  const d = new Date(t);
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== mm - 1 || d.getUTCDate() !== dd) return null;
  return t;
}
const ageAt = (dob, now) => { const a = new Date(now), b = new Date(dob); let y = a.getUTCFullYear() - b.getUTCFullYear(); if (a.getUTCMonth() < b.getUTCMonth() || (a.getUTCMonth() === b.getUTCMonth() && a.getUTCDate() < b.getUTCDate())) y--; return y; };

/** Pautan media sosial (pilihan): https pada domain dikenali, atau @nama. Selain itu ditolak. */
function social(v, hosts) {
  const s = String(v == null ? '' : v).trim().slice(0, 150);
  if (!s) return null;
  if (/^@?[A-Za-z0-9._]{2,40}$/.test(s)) return s.charAt(0) === '@' ? s : '@' + s;
  try { const u = new URL(s); if (u.protocol === 'https:' && hosts.some((h) => u.hostname === h || u.hostname.endsWith('.' + h))) return u.href.slice(0, 150); } catch (_) {}
  throw new HttpsError('invalid-argument', 'Pautan media sosial tidak sah. Gunakan pautan profil (https://…) atau @nama.');
}

module.exports = function (db, requireAuth, isAdmin, deps) {
  deps = deps || {};
  const api = {};
  const val = async (p) => (await db.ref(p).once('value')).val();
  const fetchImpl = (...a) => (process.env.FUNCTIONS_EMULATOR === 'true' && global.__cldFetch ? global.__cldFetch : fetch)(...a);
  const BASE = () => (process.env.FUNCTIONS_EMULATOR === 'true' && /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.CLOUDINARY_API_BASE || '') ? process.env.CLOUDINARY_API_BASE : 'https://api.cloudinary.com');
  const cfg = () => {
    const g = (f) => { try { const v = String((f && f()) || '').trim(); return v === NOT_SET ? '' : v; } catch (_) { return ''; } };
    const c = { cloudName: g(deps.cld && deps.cld.cloudName), apiKey: g(deps.cld && deps.cld.apiKey), apiSecret: g(deps.cld && deps.cld.apiSecret) };
    c.ok = !!(c.cloudName && c.apiKey && c.apiSecret && /^[a-z0-9_-]{2,64}$/i.test(c.cloudName));
    return c;
  };
  const sign = (params, secret) => {
    const s = Object.keys(params).filter((k) => params[k] !== '' && params[k] != null).sort().map((k) => k + '=' + params[k]).join('&');
    return crypto.createHash('sha1').update(s + secret).digest('hex');
  };
  /** Kunci HMAC untuk no. MyKad: KYC_PEPPER jika ditetapkan, jika tidak diterbitkan daripada rahsia Cloudinary (pelayan sahaja). */
  const pepper = () => { const p = String(process.env.KYC_PEPPER || '').trim(); if (p.length >= 16) return p; const c = cfg(); return c.apiSecret ? 'kycv1|' + c.apiSecret : ''; };
  const icHash = (ic) => { const k = pepper(); return k ? crypto.createHmac('sha256', k).update('MYKAD:' + ic).digest('hex').slice(0, 40) : null; };
  const NO_CLD = 'Muat naik dokumen belum diaktifkan (Cloudinary belum ditetapkan oleh Pasukan MYRIDERKU). Sila hubungi Pasukan Sokongan MYRIDERKU.';
  const requireAdmin = (req) => { requireAuth(req); if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.'); return req.auth.uid; };
  const audit = (action, uid, by, note) => db.ref('kycAudit').push({ at: Date.now(), action, uid, by: by || null, note: note ? text(note, 200) : null });
  const notify = (fn) => { try { const p = fn(); if (p && p.catch) p.catch(() => {}); } catch (_) {} };

  async function riderOf(uid) {
    const r = await val('riders/' + uid);
    if (!r) throw new HttpsError('permission-denied', 'Akaun Rider tidak ditemui. Daftar sebagai Rider dahulu.');
    return r;
  }
  const editable = (k) => !k || !k.status || k.status === 'draft' || k.status === 'rejected';

  /** Langkah yang belum lengkap (dipaparkan kepada Rider & dalam peringatan). */
  /* 💳 Keputusan Pengasas (28 Dis 2026): akaun bank WAJIB diisi sebelum permohonan boleh dihantar. Semakan bank kekal di bank.js; di sini hanya 'sudah diisi & tidak ditolak'. */
  const bankAda = (b) => !!(b && b.accountNo && b.status !== 'rejected');
  function todo(k, bank) {
    k = k || {}; const t = [];
    if (!k.fullName || !k.icLast4) t.push('Maklumat MyKad'); if (!k.licenseClass || !k.licenseClass.length || !k.licenseExpiry) t.push('Lesen memandu');
    if (!k.plate || !k.vehicle || !JENIS.includes(k.jenis)) t.push('Kenderaan & no. plat'); if (!k.emergency || !k.emergency.phone) t.push('Kontak kecemasan');
    Object.keys(KINDS).forEach((x) => { if (!(k.docs && k.docs[x] && k.docs[x].pid)) t.push('Gambar ' + KINDS[x]); });
    if (!k.phone || !k.phone.code) t.push('Sahkan telefon WhatsApp');
    if (!bankAda(bank)) t.push('Akaun bank');
    return t;
  }
  /** Paparan untuk pemilik (tanpa no. MyKad penuh / hash / public_id). */
  async function mine(k, r, uid) {
    const bank = await val('bankAccounts/' + uid);
    k = k || {};
    const docs = {}; Object.keys(KINDS).forEach((x) => { docs[x] = !!(k.docs && k.docs[x] && k.docs[x].pid); });
    return {
      status: k.status || 'none', legacy: !k.status && r && r.approved === true,
      fullName: k.fullName || '', icLast4: k.icLast4 || '', licenseClass: k.licenseClass || [], licenseExpiry: k.licenseExpiry || '',
      plate: k.plate || (r && r.plate) || '', vehicle: k.vehicle || '', jenis: k.jenis || '', jenisSah: (r && r._kend) || '', jenisMinta: k.jenisMinta || null, emergency: k.emergency || { name: '', phone: '', rel: '' },
      social: k.social || {}, docs, phone: k.phone ? { code: k.phone.code, at: k.phone.at } : null, consentAt: k.consentAt || null,
      submittedAt: k.submittedAt || null, reviewedAt: k.reviewedAt || null, rejectReason: k.status === 'rejected' ? (k.rejectReason || '') : '',
      kinds: KINDS, licClasses: LIC, uploadReady: cfg().ok, todo: ['none', 'draft', 'rejected'].includes(k.status || 'none') ? todo(k, bank) : [], bankWajib: true
    };
  }

  /* ---------- Rider ---------- */
  async function me(req) { const uid = req.auth.uid; const [r, k, kd] = await Promise.all([riderOf(uid), val('kyc/' + uid), val('kenderaan/' + uid)]); return mine(k, Object.assign({}, r, { _kend: kd || 'Motor' }), uid); }

  async function save(req) {
    const uid = req.auth.uid, d = req.data || {}, now = Date.now();
    const r = await riderOf(uid), k = (await val('kyc/' + uid)) || {};
    if (!editable(k)) throw new HttpsError('failed-precondition', k.status === 'approved' ? 'Identiti anda sudah disahkan. Hubungi Pasukan Sokongan MYRIDERKU untuk sebarang perubahan.' : 'Permohonan sedang disemak oleh Pasukan Pengesahan. Tunggu keputusan dahulu.');
    const up = { updatedAt: now, status: k.status || 'draft' };
    if (d.fullName != null) {
      const n = text(d.fullName, 80).toUpperCase();
      if (!/^[A-Z@'\/.\- ]{3,80}$/.test(n) || n.replace(/[^A-Z]/g, '').length < 3) throw new HttpsError('invalid-argument', 'Nama penuh mesti sama seperti dalam MyKad (huruf sahaja).');
      up.fullName = n;
    }
    if (d.ic != null && digits(d.ic)) {
      const ic = digits(d.ic), dob = icDob(ic);
      if (!dob) throw new HttpsError('invalid-argument', 'No. MyKad tidak sah. Isi 12 digit (cth 900101-03-1234).');
      if (ageAt(dob, now) < 18) throw new HttpsError('failed-precondition', 'Rider mesti berumur 18 tahun ke atas.');
      up.icLast4 = ic.slice(-4); up.icHash = icHash(ic); up.dobYear = new Date(dob).getUTCFullYear();
    }
    if (d.licenseClass != null) {
      const cls = [...new Set((Array.isArray(d.licenseClass) ? d.licenseClass : [d.licenseClass]).map((x) => String(x).toUpperCase()).filter((x) => LIC.includes(x)))];
      if (!cls.length) throw new HttpsError('invalid-argument', 'Pilih kelas lesen memandu.');
      up.licenseClass = cls;
    }
    if (d.licenseExpiry != null && d.licenseExpiry !== '') {
      const e = String(d.licenseExpiry);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(e) || isNaN(Date.parse(e))) throw new HttpsError('invalid-argument', 'Tarikh tamat lesen tidak sah.');
      if (Date.parse(e) + 864e5 < now) throw new HttpsError('failed-precondition', 'Lesen memandu anda sudah tamat tempoh. Perbaharui lesen dahulu.');
      up.licenseExpiry = e;
    }
    if (d.plate != null) { const p = text(d.plate, 12).toUpperCase().replace(/[^A-Z0-9 ]/g, ''); if (!/^[A-Z]{1,3} ?\d{1,4} ?[A-Z]{0,2}$/.test(p)) throw new HttpsError('invalid-argument', 'No. plat tidak sah (cth DAB 1234).'); up.plate = p; }
    if (d.jenis != null) { if (!JENIS.includes(d.jenis)) throw new HttpsError('invalid-argument', 'Pilih jenis kenderaan: Motor atau Kereta.'); up.jenis = d.jenis; }
    if (d.vehicle != null) { const v = text(d.vehicle, 60); if (v.length < 3) throw new HttpsError('invalid-argument', 'Nyatakan jenama/model & warna kenderaan (cth Honda Wave hitam).'); up.vehicle = v; }
    if (d.emergency != null) {
      const e = d.emergency || {}, ph = digits(e.phone);
      const em = { name: text(e.name, 60), phone: ph, rel: text(e.rel, 30) };
      if (em.name.length < 3 || !/^(60|0)\d{8,11}$/.test(ph) || em.rel.length < 2) throw new HttpsError('invalid-argument', 'Lengkapkan waris / kontak kecemasan: nama, hubungan dan no. telefon yang sah.');
      if (r.phone && digits(r.phone).slice(-9) === ph.slice(-9)) throw new HttpsError('invalid-argument', 'No. telefon waris mesti berbeza daripada nombor anda sendiri.');
      up.emergency = em;
    }
    if (d.social != null) {
      const s = d.social || {};
      up.social = { fb: social(s.fb, ['facebook.com', 'fb.com', 'fb.me']), tiktok: social(s.tiktok, ['tiktok.com']), ig: social(s.ig, ['instagram.com']) };
    }
    if (d.consent === true) up.consentAt = now;
    if (k.status === 'rejected') up.status = 'rejected';      // kekal 'rejected' sehingga dihantar semula
    await db.ref('kyc/' + uid).update(up);
    if (up.plate && up.plate !== r.plate) await db.ref('riders/' + uid + '/plate').set(up.plate);
    return mine(Object.assign({}, k, up), r, uid);
  }

  async function upload(req) {
    const uid = req.auth.uid, d = req.data || {}, kind = String(d.kind || ''), img = String(d.image || '');
    if (!KINDS[kind]) throw new HttpsError('invalid-argument', 'Jenis dokumen tidak sah.');
    const r = await riderOf(uid), k = (await val('kyc/' + uid)) || {};
    if (!editable(k)) throw new HttpsError('failed-precondition', 'Dokumen tidak boleh ditukar semasa disemak atau selepas disahkan.');
    const doc = await simpan(uid, kind, img);
    const old = k.docs && k.docs[kind] && k.docs[kind].pid;
    await db.ref('kyc/' + uid).update({ ['docs/' + kind]: doc, updatedAt: Date.now(), status: k.status || 'draft' });
    if (old && old !== doc.pid) destroy(cfg(), old).catch(() => {});      // gambar lama yang diganti dipadam
    return mine(Object.assign({}, k, { status: k.status || 'draft', docs: Object.assign({}, k.docs, { [kind]: { pid: doc.pid } }) }), r, uid);
  }

  /** Simpan satu gambar dokumen ke Cloudinary PERIBADI (dikongsi dengan garaj.js). Pulangkan { pid, format, bytes, at }. */
  async function simpan(uid, kind, img) {
    img = String(img || ''); const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(img);
    if (!m || img.length > MAX_DATAURL) throw new HttpsError('invalid-argument', 'Gambar tidak sah atau terlalu besar.');
    const c = cfg(); if (!c.ok) throw new HttpsError('failed-precondition', NO_CLD);
    let over = false;
    await db.ref('kycRL/' + uid + '/' + mytDay()).transaction((n) => { over = false; if ((n || 0) >= DAILY_UPLOADS) { over = true; return; } return (n || 0) + 1; });
    if (over) throw new HttpsError('resource-exhausted', 'Terlalu banyak muat naik hari ini. Cuba lagi esok atau hubungi Pasukan Sokongan MYRIDERKU.');
    const ts = Math.floor(Date.now() / 1000), params = { folder: 'myriderku/kyc/' + uid, public_id: kind + '_' + ts, timestamp: ts, type: 'authenticated', overwrite: 'false' };
    const form = new URLSearchParams(Object.assign({}, params, { file: img, api_key: c.apiKey, signature: sign(params, c.apiSecret) }));
    let up;
    try {
      const res = await fetchImpl(BASE() + '/v1_1/' + c.cloudName + '/image/upload', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form.toString() });
      up = await res.json().catch(() => ({}));
      if (!res.ok || !up.public_id) throw new Error('upload ' + res.status + ' ' + ((up.error && up.error.message) || ''));
    } catch (e) {
      console.error('kyc upload', uid, kind, e.message);
      throw new HttpsError('unavailable', 'Gambar tidak dapat dimuat naik sekarang. Cuba lagi sebentar.');
    }
    if (up.type && up.type !== 'authenticated') throw new HttpsError('internal', 'Jenis simpanan dokumen tidak sah.');
    return { pid: up.public_id, format: String(up.format || m[1]).slice(0, 8), bytes: +up.bytes || 0, at: Date.now() };
  }

  /** Kod 6 digit untuk dihantar oleh Rider melalui WhatsApp ke nombor Admin (bukti pemilik nombor, kos sifar). */
  async function phoneCode(req) {
    const uid = req.auth.uid, r = await riderOf(uid), k = (await val('kyc/' + uid)) || {};
    if (!editable(k)) return { code: k.phone && k.phone.code, phone: r.phone || '' };
    let code = k.phone && k.phone.code;
    if (!code || Date.now() - (k.phone.at || 0) > 7 * 864e5) code = String(crypto.randomInt(100000, 1000000));
    await db.ref('kyc/' + uid).update({ phone: { code, at: Date.now(), num: digits(r.phone).slice(0, 15), o: require('./asal').daripada(req) }, status: k.status || 'draft', updatedAt: Date.now() });
    return { code, phone: r.phone || '' };
  }

  async function submit(req) {
    const uid = req.auth.uid, d = req.data || {}, now = Date.now();
    const r = await riderOf(uid), k = (await val('kyc/' + uid)) || {};
    if (!editable(k)) throw new HttpsError('failed-precondition', k.status === 'approved' ? 'Identiti anda sudah disahkan.' : 'Permohonan sudah dihantar dan sedang disemak.');
    const miss = [];
    if (!k.fullName) miss.push('nama penuh'); if (!k.icLast4) miss.push('no. MyKad');
    if (!k.licenseClass || !k.licenseClass.length || !k.licenseExpiry) miss.push('lesen memandu'); if (!k.plate || !k.vehicle || !JENIS.includes(k.jenis)) miss.push('kenderaan & jenis kenderaan'); else if (k.licenseClass && !licOk(k.jenis, k.licenseClass)) miss.push('kelas lesen yang sepadan dengan ' + k.jenis + ' (' + JLIC[k.jenis].join('/') + ')');
    if (!k.emergency || !k.emergency.phone) miss.push('waris / kontak kecemasan');
    Object.keys(KINDS).forEach((x) => { if (!(k.docs && k.docs[x] && k.docs[x].pid)) miss.push('gambar ' + KINDS[x]); });
    if (!k.phone || !k.phone.code) miss.push('pengesahan telefon WhatsApp');
    if (!bankAda(await val('bankAccounts/' + uid))) miss.push('akaun bank');
    if (!(d.consent === true || k.consentAt)) miss.push('persetujuan privasi');
    if (miss.length) throw new HttpsError('failed-precondition', 'Belum lengkap: ' + miss.join(', ') + '.');
    if (k.licenseExpiry && Date.parse(k.licenseExpiry) + 864e5 < now) throw new HttpsError('failed-precondition', 'Lesen memandu anda sudah tamat tempoh.');
    let dupOf = null;
    if (k.icHash) {
      const owner = await val('kycIc/' + k.icHash);
      if (owner && owner !== uid) dupOf = [owner];
    }
    const n = (k.submits || 0) + 1;
    await db.ref().update({
      ['kyc/' + uid + '/status']: 'submitted', ['kyc/' + uid + '/submittedAt']: now, ['kyc/' + uid + '/submits']: n, ['kyc/' + uid + '/dupOf']: dupOf,
      ['kyc/' + uid + '/consentAt']: k.consentAt || now, ['kyc/' + uid + '/rejectReason']: null, ['kycQueue/' + uid]: now
    });
    await audit('submitted', uid, uid, dupOf ? 'MyKad sama dengan akaun lain' : null);
    if (deps.push) notify(() => deps.push.toAdmins({ title: '🪪 Pengesahan identiti Rider', body: (r.name ? String(r.name).slice(0, 40) + ' ' : 'Seorang Rider ') + 'menghantar dokumen untuk disemak.', url: 'admin-pengesahan.html', tag: 'adm-kyc' }, 'kyc'));
    return mine(Object.assign({}, k, { status: 'submitted', submittedAt: now }), r, uid);
  }

  /* ---------- Admin ---------- */
  async function adminList(req) {
    requireAdmin(req);
    const st = String((req.data || {}).status || 'submitted');
    let ids;
    if (st === 'submitted') ids = Object.keys((await val('kycQueue')) || {});
    else ids = Object.keys((await db.ref('kyc').orderByChild('status').equalTo(['approved', 'rejected', 'draft'].includes(st) ? st : 'submitted').limitToLast(200).once('value')).val() || {});
    const rows = await Promise.all(ids.slice(0, 200).map(async (uid) => {
      const [k, r] = await Promise.all([val('kyc/' + uid), val('riders/' + uid)]);
      if (!k) { if (st === 'submitted') await db.ref('kycQueue/' + uid).remove(); return null; }
      return { uid, status: k.status, name: (r && r.name) || '', fullName: k.fullName || '', phone: (r && r.phone) || '', plate: k.plate || '', submittedAt: k.submittedAt || 0, reviewedAt: k.reviewedAt || 0, dup: !!(k.dupOf && k.dupOf.length), submits: k.submits || 0, rejectReason: k.rejectReason || '' };
    }));
    const list = rows.filter(Boolean).sort((a, b) => (a.submittedAt || 0) - (b.submittedAt || 0));
    // Ringkasan status semua Rider (untuk paparan senarai Rider di Admin).
    const all = (await val('kyc')) || {}, map = {};
    Object.keys(all).forEach((u) => { map[u] = all[u].status || 'draft'; });
    return { list, statusMap: map, checks: CHECKS, kinds: KINDS, uploadReady: cfg().ok };
  }

  async function adminGet(req) {
    requireAdmin(req);
    const uid = String((req.data || {}).uid || '');
    if (!UID_RE.test(uid)) throw new HttpsError('invalid-argument', 'ID tidak sah.');
    const [k, r, bank] = await Promise.all([val('kyc/' + uid), val('riders/' + uid), val('bankAccounts/' + uid)]);
    if (!k) throw new HttpsError('not-found', 'Rider ini belum mengisi pengesahan identiti.');
    const c = cfg(), ts = Math.floor(Date.now() / 1000), imgs = {};
    Object.keys(KINDS).forEach((x) => {
      const p = k.docs && k.docs[x];
      if (!p || !p.pid || !c.ok) { imgs[x] = null; return; }
      const params = { public_id: p.pid, format: p.format || 'jpg', type: 'authenticated', timestamp: ts, expires_at: ts + URL_TTL_S };
      imgs[x] = { url: BASE() + '/v1_1/' + c.cloudName + '/image/download?' + new URLSearchParams(Object.assign({}, params, { api_key: c.apiKey, signature: sign(params, c.apiSecret) })).toString(), at: p.at };
    });
    let dups = [];
    if (k.dupOf && k.dupOf.length) dups = await Promise.all(k.dupOf.slice(0, 5).map(async (u) => { const x = (await val('riders/' + u)) || {}; const kk = (await val('kyc/' + u)) || {}; return { uid: u, name: x.name || '', phone: x.phone || '', status: kk.status || '', approved: x.approved === true, suspended: !!x.suspended }; }));
    let net = null;
    if (deps.linked) { try { net = await deps.linked(uid); } catch (_) {} }
    await audit('viewed', uid, req.auth.uid);
    const au = Object.values((await db.ref('kycAudit').orderByChild('uid').equalTo(uid).limitToLast(20).once('value')).val() || {}).sort((a, b) => b.at - a.at);
    return {
      uid, status: k.status, account: { name: (r && r.name) || '', phone: (r && r.phone) || '', email: (r && r.email) || '', approved: !!(r && r.approved === true), plate: (r && r.plate) || '', reg: (r && r.reg) || 0 },
      fullName: k.fullName || '', icLast4: k.icLast4 || '', dobYear: k.dobYear || null, licenseClass: k.licenseClass || [], licenseExpiry: k.licenseExpiry || '',
      plate: k.plate || '', vehicle: k.vehicle || '', jenis: k.jenis || '', jenisMinta: k.jenisMinta || null, emergency: k.emergency || null, social: k.social || {}, phone: k.phone || null,
      consentAt: k.consentAt || null, submittedAt: k.submittedAt || null, submits: k.submits || 0, reviewedAt: k.reviewedAt || null, rejectReason: k.rejectReason || '', checks: k.checks || {},
      bankName: bank && bank.accountName ? String(bank.accountName) : '', bankStatus: bank && bank.status || '',
      net, kycAt: (r && r.kycAt) || null, dups, imgs, expiresAt: (ts + URL_TTL_S) * 1000, checkList: CHECKS, kinds: KINDS, audit: au
    };
  }

  async function adminDecide(req) {
    const by = requireAdmin(req), d = req.data || {}, uid = String(d.uid || ''), approve = d.approve === true, now = Date.now();
    if (!UID_RE.test(uid)) throw new HttpsError('invalid-argument', 'ID tidak sah.');
    const k = await val('kyc/' + uid);
    if (!k || k.status !== 'submitted') throw new HttpsError('failed-precondition', 'Permohonan ini tidak menunggu semakan.');
    const checks = {}; Object.keys(CHECKS).forEach((x) => { checks[x] = !!(d.checks && d.checks[x] === true); });
    if (approve) {
      const miss = Object.keys(CHECKS).filter((x) => !checks[x]);
      if (miss.length) throw new HttpsError('failed-precondition', 'Tandakan semua semakan sebelum meluluskan: ' + miss.map((x) => CHECKS[x]).join('; ') + '.');
      if (k.dupOf && k.dupOf.length && d.dupOk !== true) throw new HttpsError('failed-precondition', 'MyKad ini sudah digunakan akaun lain. Sahkan anda sudah menyemak (contoh: pemilik sama tukar akaun) sebelum meluluskan.');
      // Keputusan Pengasas: Akademi Rider WAJIB lulus sebelum akaun diaktifkan. Jika belum, identiti disahkan dahulu;
      // akaun diaktifkan automatik sebaik Pasukan Pengesahan meluluskan Akademi (akademi.js).
      const akd = await val('akademi/' + uid + '/status'), act = akd === 'passed';
      const w = {
        ['kyc/' + uid + '/status']: 'approved', ['kyc/' + uid + '/checks']: checks, ['kyc/' + uid + '/reviewedAt']: now, ['kyc/' + uid + '/reviewedBy']: by, ['kyc/' + uid + '/rejectReason']: null,
        ['kycQueue/' + uid]: null, ['riders/' + uid + '/kycAt']: now, ['kenderaan/' + uid]: k.jenis === 'Kereta' ? 'Kereta' : 'Motor'
      };
      if (act) w['riders/' + uid + '/approved'] = true;
      if (k.icHash) w['kycIc/' + k.icHash] = uid;
      await db.ref().update(w);
      await audit('approved', uid, by, d.dupOk ? 'MyKad pendua disemak oleh Pasukan Pengesahan' : null);
      if (deps.push) notify(() => deps.push.toUser(uid, ['rider'], act ? { title: '✅ Akaun Rider diluluskan', body: 'Identiti anda telah disahkan. Selamat datang ke MYRIDERKU!', url: 'rider.html', tag: 'kyc' }
        : { title: '✅ Identiti disahkan — satu langkah lagi', body: 'Lengkapkan Akademi Rider (10 minit) untuk mengaktifkan akaun anda.', url: 'akademi.html', tag: 'kyc' }));
      return { ok: true, status: 'approved', activated: act, needAkademi: !act };
    }
    const reason = text(d.reason, 300);
    if (reason.length < 5) throw new HttpsError('invalid-argument', 'Nyatakan sebab penolakan supaya Rider tahu apa yang perlu dibetulkan.');
    await db.ref().update({ ['kyc/' + uid + '/status']: 'rejected', ['kyc/' + uid + '/checks']: checks, ['kyc/' + uid + '/reviewedAt']: now, ['kyc/' + uid + '/reviewedBy']: by, ['kyc/' + uid + '/rejectReason']: reason, ['kycQueue/' + uid]: null });
    await audit('rejected', uid, by, reason);
    if (deps.push) notify(() => deps.push.toUser(uid, ['rider'], { title: 'Pengesahan identiti perlu dibetulkan', body: reason.slice(0, 120), url: 'pengesahan.html', tag: 'kyc' }));
    return { ok: true, status: 'rejected' };
  }

  /* ---------- Penyimpanan: padam dokumen lama (dipanggil kerja harian) ---------- */
  async function destroy(c, pid) {
    const ts = Math.floor(Date.now() / 1000), params = { public_id: pid, timestamp: ts, type: 'authenticated', invalidate: 'true' };
    const body = new URLSearchParams(Object.assign({}, params, { api_key: c.apiKey, signature: sign(params, c.apiSecret) }));
    const r = await fetchImpl(BASE() + '/v1_1/' + c.cloudName + '/image/destroy', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.toString() });
    const j = await r.json().catch(() => ({}));
    return r.ok && (j.result === 'ok' || j.result === 'not found');
  }
  api.cleanup = async (now) => {
    now = now || Date.now();
    const c = cfg(); if (!c.ok) return { skipped: 'no-cloudinary' };
    const all = (await val('kyc')) || {};
    let removed = 0;
    for (const [uid, k] of Object.entries(all)) {
      const old = (k.status === 'rejected' && now - (k.reviewedAt || 0) > REJECT_KEEP_MS) || ((!k.status || k.status === 'draft') && now - (k.updatedAt || 0) > DRAFT_KEEP_MS);
      if (!old || !k.docs) continue;
      for (const [kind, p] of Object.entries(k.docs)) {
        if (!p || !p.pid) continue;
        try { if (await destroy(c, p.pid)) { await db.ref('kyc/' + uid + '/docs/' + kind).remove(); removed++; } } catch (e) { console.error('kyc destroy', uid, kind, e.message); }
      }
      await audit('docs_purged', uid, 'system', k.status === 'rejected' ? 'ditolak > 30 hari' : 'draf > 60 hari');
    }
    return { removed };
  };

  /* ---------- Peringatan bimbingan (Rider belum hantar pengesahan) ---------- */
  /* Hook → Problem → Agitate → Relatable → Solution → CTA; berselang-seli supaya tidak membosankan */
  const AKINGAT = {
    mula: [['🎉 Identiti anda sudah lulus!', 'Tinggal Akademi Rider sahaja. Selagi belum dijawab, akaun belum boleh menerima pesanan. Ramai berdebar bila dengar perkataan ujian 🤍 Taklimat ada untuk dibaca dahulu. Tekan untuk mula.'],
      ['🛵 Satu langkah lagi, jangan berhenti di sini', 'Akademi Rider anda masih menunggu, dan sayang kalau usaha anda terhenti sedekat ini. Hari sibuk memang mudah buat kita terlupa 🤍 Baca taklimat, kemudian jawab. Tekan untuk teruskan.'],
      ['🌤️ Tempat anda masih ada', 'Identiti sudah lulus, cuma Akademi belum siap. Tanpanya kami belum boleh mengaktifkan akaun. Semua Rider melalui langkah ini 🤍 Tekan untuk buka Akademi.']],
    semula: [['🤍 Mahu cuba Akademi sekali lagi?', 'Jawapan kali lepas belum lulus, jadi akaun belum boleh diaktifkan. Ramai yang perlu mencuba lebih sekali. Baca semula taklimat, kemudian jawab dengan tenang. Tekan untuk cuba.'],
      ['🌱 Sikit lagi, anda boleh', 'Akademi boleh dicuba semula sekarang. Sayang kalau usaha anda berhenti hanya kerana satu cubaan 🤍 Tekan untuk baca taklimat dan cuba lagi.']]
  };
  async function remindOne(uid, by) {
    const [r, k] = await Promise.all([riderOf(uid), val('kyc/' + uid)]);
    const st = (k && k.status) || 'none';
    if (!r || r.approved === true) return { sent: false, reason: 'Rider ini sudah aktif' };
    let ak = '';   // 🎓 identiti lulus tetapi Akademi belum siap: dahulu Rider di langkah ini tidak pernah diingatkan
    if (st === 'approved') {
      const a = (await val('akademi/' + uid)) || {}, as = a.status || 'none';
      if (as === 'submitted') return { sent: false, reason: 'giliran Admin: semak jawapan Akademi' };
      if (as === 'passed') return { sent: false, reason: 'giliran Admin: aktifkan Rider' };
      if (as === 'rejected' && (a.tries || 0) >= 3) return { sent: false, reason: 'had cubaan Akademi dicapai, hubungi Rider sendiri' };
      if (as === 'rejected' && Date.now() - (a.decidedAt || 0) < 24 * 3600e3) return { sent: false, reason: 'Rider perlu tunggu 24 jam sebelum mencuba semula' };
      ak = as === 'rejected' ? 'semula' : 'mula';
    } else if (!['none', 'draft', 'rejected'].includes(st)) return { sent: false, reason: 'giliran Admin: semak identiti' };
    const lk = ak ? 'ak' : 'id';   // langkah berubah = Rider bergerak ke hadapan → kiraan peringatan bermula semula
    let ok = false; await db.ref('kycRemind/' + uid).transaction((x) => { x = x || { n: 0, at: 0 }; ok = false; if (Date.now() - (x.at || 0) < 20 * 3600e3) return; ok = true; return { n: ((x.lk || 'id') === lk ? (x.n || 0) : 0) + 1, at: Date.now(), by: by || 'auto', lk }; });
    if (!ok) return { sent: false, reason: 'sudah diingatkan dalam 20 jam lepas' };
    if (ak) {
      const m = AKINGAT[ak][Math.floor(Math.random() * AKINGAT[ak].length)];
      if (deps.push) await deps.push.toUser(uid, ['rider'], { title: m[0], body: m[1], url: 'akademi.html', tag: 'akademi-remind' }).catch(() => {});
      await audit('reminded', uid, by || 'system', 'Akademi (' + ak + ')');
      return { sent: true, todo: ['Akademi Rider'], wa: false };
    }
    const t = todo(k, await val('bankAccounts/' + uid)), left = t.length ? 'Tinggal ' + t.length + ' langkah: ' + t.slice(0, 3).join(', ') + (t.length > 3 ? '…' : '') + '.' : 'Semua langkah lengkap — tekan Hantar.';
    if (deps.push) await deps.push.toUser(uid, ['rider'], { title: st === 'rejected' ? '⚠️ Betulkan pengesahan identiti anda' : '🪪 Akaun Rider anda hampir siap!', body: left + ' Tekan untuk teruskan.', url: 'pengesahan.html', tag: 'kyc-remind' }).catch(() => {});
    let wa = false;   // 💬 WhatsApp percuma jika Rider mesej kod dalam 24 jam lepas; gagal = notifikasi app tetap dihantar
    if (deps.wa && st === 'draft' && r.approved !== false && r.suspended !== true) wa = await deps.wa(k, t).catch(() => false);
    await audit('reminded', uid, by || 'system', left + (wa ? ' [WhatsApp]' : ''));
    return { sent: true, todo: t, wa };
  }
  async function adminRemind(req) { requireAdmin(req); const uid = String((req.data || {}).uid || ''); if (!/^[A-Za-z0-9_-]{1,128}$/.test(uid)) throw new HttpsError("invalid-argument", "Rider tidak sah."); return remindOne(uid, req.auth.uid); }
  /** Jadual harian: ingatkan Rider belum lulus (maks 5 kali setiap langkah, makin jarang: selang 1, 2, 4, 7 & 14 hari). Selepas itu sistem berhenti; akaun TIDAK dipadam. */
  const SELANG = [0, 2, 4, 7, 14].map((d) => d * 864e5 - (d ? 4 * 3600e3 : 0));
  api.remindDaily = async () => {
    const R = (await val('riders')) || {}, cut = Date.now() - 30 * 864e5; let sent = 0;
    for (const u of Object.keys(R)) {
      const r = R[u]; if (!r || r.approved === true || (r.createdAt && r.createdAt < cut)) continue;
      const x = (await val('kycRemind/' + u)) || {}; const n = x.n || 0;
      if (r.approved === false || r.suspended === true || r.archived === true) continue;   // digantung: bukan calon
      const naik = (x.lk || 'id') === 'id' && (await val('kyc/' + u + '/status')) === 'approved';   // sudah naik ke Akademi: kiraan baharu
      if (!naik && (n >= SELANG.length || Date.now() - (x.at || 0) < SELANG[n])) continue;
      if ((await remindOne(u, 'auto')).sent) sent++; if (sent >= 200) break;
    }
    return { sent };
  };

  /** Rider sedia ada (sudah disahkan): mohon tukar/isi jenis kenderaan → Pasukan Pengesahan sahkan. */
  async function jenisMinta(req) {
    const uid = req.auth.uid, d = req.data || {}, r = await riderOf(uid), k = (await val('kyc/' + uid)) || {};
    if (!JENIS.includes(d.jenis)) throw new HttpsError('invalid-argument', 'Pilih jenis kenderaan: Motor atau Kereta.');
    if (!editable(k) && deps.garajOn && await deps.garajOn()) throw new HttpsError('failed-precondition', 'Kini lebih mudah: buka Garaj Saya di app Rider untuk tambah atau tukar kenderaan 🤍');
    if (editable(k)) return save({ auth: req.auth, data: { jenis: d.jenis } });   // KYC belum dihantar: simpan terus dalam draf
    if (d.jenis === 'Motor') { await db.ref().update({ ['kenderaan/' + uid]: 'Motor', ['kyc/' + uid + '/jenis']: 'Motor', ['kyc/' + uid + '/jenisMinta']: null, ['jenisQueue/' + uid]: null }); return mine(Object.assign({}, k, { jenis: 'Motor', jenisMinta: null }), Object.assign({}, r, { _kend: 'Motor' }), uid); }   // turun taraf: tiada risiko
    if ((await val('kenderaan/' + uid)) === 'Kereta') return mine(k, Object.assign({}, r, { _kend: 'Kereta' }), uid);
    if (!licOk('Kereta', k.licenseClass)) throw new HttpsError('failed-precondition', 'Lesen anda tiada kelas D/DA. Kemas kini lesen melalui Pasukan Sokongan dahulu.');
    const m = { j: 'Kereta', at: Date.now(), plate: text(d.plate || '', 12).toUpperCase().replace(/[^A-Z0-9 ]/g, ''), model: text(d.model || '', 60) };
    if (!/^[A-Z]{1,3} ?\d{1,4} ?[A-Z]{0,2}$/.test(m.plate)) throw new HttpsError('invalid-argument', 'No. plat kereta tidak sah (cth DAB 1234).');
    if (m.model.length < 3) throw new HttpsError('invalid-argument', 'Nyatakan jenama/model & warna kereta (cth Perodua Myvi putih).');
    await db.ref().update({ ['kyc/' + uid + '/jenisMinta']: m, ['jenisQueue/' + uid]: m.at });
    return mine(Object.assign({}, k, { jenisMinta: m }), r, uid);
  }
  async function adminJenis(req) {
    const by = requireAdmin(req), d = req.data || {};
    if (d.list) { const q = (await val('jenisQueue')) || {}; return { ok: true, list: await Promise.all(Object.keys(q).slice(0, 100).map(async (u) => { const [k, r] = await Promise.all([val('kyc/' + u), val('riders/' + u)]); return { uid: u, name: (r && r.name) || '', fullName: (k && k.fullName) || '', lic: (k && k.licenseClass) || [], minta: k && k.jenisMinta, kini: (await val('kenderaan/' + u)) || 'Motor' }; })) }; }
    const uid = String(d.uid || ''); if (!UID_RE.test(uid)) throw new HttpsError('invalid-argument', 'ID tidak sah.');
    const k = (await val('kyc/' + uid)) || {}, m = k.jenisMinta; if (!m) throw new HttpsError('failed-precondition', 'Tiada permohonan jenis kenderaan.');
    const w = { ['kyc/' + uid + '/jenisMinta']: null, ['jenisQueue/' + uid]: null };
    if (d.ok === true) Object.assign(w, { ['kenderaan/' + uid]: m.j, ['riders/' + uid + '/plate']: m.plate, ['kyc/' + uid + '/jenis']: m.j, ['kyc/' + uid + '/plate']: m.plate, ['kyc/' + uid + '/vehicle']: m.model });
    await db.ref().update(w); await audit(d.ok === true ? 'jenis-lulus' : 'jenis-tolak', uid, by, m.j + ' ' + m.plate);
    if (deps.push) notify(() => deps.push.toUser(uid, ['rider'], d.ok === true ? { title: '🚗 Kereta disahkan', body: 'Anda kini boleh menerima job Kereta (bungkusan besar) selain job biasa.', url: 'rider.html', tag: 'kyc' } : { title: 'Permohonan Kereta ditolak', body: 'Hubungi Pasukan Sokongan MYRIDERKU untuk maklumat lanjut.', url: 'rider.html', tag: 'kyc' }));
    return { ok: true };
  }
  const OPS = { me, save, upload, phoneCode, submit, jenisMinta };
  const ADMIN_OPS = { adminList, adminGet, adminDecide, adminRemind, adminJenis };
  /** Satu callable 'kyc' dengan { op }. */
  api.kyc = async (req) => {
    requireAuth(req);
    const op = String((req.data || {}).op || '');
    if (ADMIN_OPS[op]) return ADMIN_OPS[op](req);
    if (OPS[op]) return OPS[op](req);
    throw new HttpsError('invalid-argument', 'Operasi tidak dikenali.');
  };
  /** Dokumen peribadi untuk garaj.js: simpan, pautan sementara (10 minit), padam. */
  api.docs = {
    simpan,
    pautan: (p) => { const c = cfg(), ts = Math.floor(Date.now() / 1000); if (!p || !p.pid || !c.ok) return null;
      const q = { public_id: p.pid, format: p.format || 'jpg', type: 'authenticated', timestamp: ts, expires_at: ts + URL_TTL_S };
      return BASE() + '/v1_1/' + c.cloudName + '/image/download?' + new URLSearchParams(Object.assign({}, q, { api_key: c.apiKey, signature: sign(q, c.apiSecret) })).toString(); },
    padam: (p) => { const c = cfg(); if (p && p.pid && c.ok) destroy(c, p.pid).catch(() => {}); }
  };
  api._ = { icDob, ageAt, social };
  return api;
};
