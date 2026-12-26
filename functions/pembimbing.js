/* MYRIDERKU V93 — Universal MYRIDERKU Affiliate (backend).
   Data (semua ditulis oleh pelayan sahaja; lihat Rules V93):
     refCodes/{CODE}                 = uid                    (indeks keunikan kod)
     pembimbing/{uid}                = { code, role, createdAt, status, mentorUid?, mentorCode?, attributedAt?,
                                         stats:{clicks,signups,active}, wallet, walletApplied, rewards/{entryId}, hold? }
     referrals/{mentorUid}/{menteeUid} = { at, role, status:'registered'|'active', firstOrderAt?, flags? }
     refClicks/{CODE}/{yyyymmdd}     = kiraan klik
     fraudFlags/{id}                 = { type, uid, mentorUid, code, at, detail }   (semakan Pasukan Pengesahan)
   Ganjaran direkod dalam ledger sebagai 'pending' dan HANYA dikreditkan selepas kelulusan Pasukan Pengesahan. */
'use strict';
const { tx } = require('./lib/tx');
const crypto = require('crypto');
const { HttpsError } = require('firebase-functions/v2/https');
const L = require('./lib/ledger');

const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // tanpa 0/O/1/I untuk elak keliru
const CODE_RE = /^[A-Z0-9]{4,20}$/;
const PREVIEW_BOT = /facebookexternalhit|Facebot|WhatsApp|TelegramBot|Twitterbot|Slackbot|LinkedInBot|Discordbot|Pinterest|SkypeUriPreview|vkShare|redditbot|Applebot|Googlebot|bingbot|ZaloBot|Line\//i;
const ATTRIBUTION_WINDOW_MS = 7 * 24 * 3600 * 1000;     // atribusi mesti dalam 7 hari selepas akaun dicipta
const VELOCITY_LIMIT = 20;                              // >20 pendaftaran/jam pada satu kod → tanda fraud & tahan ganjaran
const day = (t) => new Date(t + 8 * 3600 * 1000).toISOString().slice(0, 10).replace(/-/g, '');
const newCode = () => 'MR' + Array.from(crypto.randomBytes(6), (b) => ALPH[b % ALPH.length]).join('');

/** Kunci HMAC untuk IP (pelayan sahaja). IP mentah tidak pernah disimpan. */
const ipPepper = () => String(process.env.KYC_PEPPER || process.env.CLOUDINARY_API_SECRET || '').trim() || 'mrk-ip-v1';
const ipHash = (ip) => (ip ? crypto.createHmac('sha256', ipPepper()).update('IP:' + ip).digest('hex').slice(0, 24) : '');
function clientIp(req) {
  const r = req && req.rawRequest; if (!r || !r.headers) return '';
  return String(r.headers['x-forwarded-for'] || r.ip || '').split(',')[0].trim().slice(0, 64);
}
/** Model telefon ringkas daripada pelayar (cth. "Android 14; SM-A155F"). */
function cleanUa(x) {
  let s = String(x || ''); const m = /\(([^)]+)\)/.exec(s); if (m) s = m[1];
  return s.replace(/[^\w .,;:\/+-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
}

async function roleOf(db, uid) {
  const [r, v, c] = await Promise.all(['riders/', 'vendors/', 'customers/'].map((p) => db.ref(p + uid).once('value')));
  if (v.exists()) return { role: 'vendor', node: v.val() };
  if (r.exists()) return { role: 'rider', node: r.val() };
  return { role: 'customer', node: c.val() || {} };
}

module.exports = (db, requireAuth, isAdmin, opts = {}) => {
  const landing = opts.landing || 'https://riderkb-fe7e1.web.app/';
  /* Liga Duta (duta.js): mata daripada hasil sebenar. Tidak sekali-kali menggagalkan aliran wang/rujukan. */
  // Ditunggu (await) supaya tiada tulisan serentak dengan transaksi root aliran pesanan; ralat ditelan.
  const duta = async (fn) => { try { if (opts.duta) await fn(opts.duta); } catch (e) { console.error('duta', e); } };
  const dutaOrder = async (D, mentorUid, menteeUid, orderId) => {
    const f = await tx(db.ref('duta/first/' + mentorUid + '_' + menteeUid), (v) => (v ? undefined : Date.now()));
    return D.award(mentorUid, f.committed ? 'first' : 'order', 'o_' + orderId, { mentee: menteeUid });
  };
  const api = {};

  async function ensure(uid) {
    const ref = db.ref('pembimbing/' + uid);
    const cur = (await ref.once('value')).val();
    if (cur && cur.code) return cur;
    const { role, node } = await roleOf(db, uid);
    let accountCreated = Number(node && (node.createdAt || node.registeredAt)) || 0;
    if (!accountCreated && opts.accountCreated) { try { accountCreated = Number(await opts.accountCreated(uid)) || 0; } catch (_) {} }
    for (let i = 0; i < 8; i++) {
      const code = newCode();
      const claim = await tx(db.ref('refCodes/' + code), (v) => (v === null ? uid : undefined));
      if (!claim.committed) continue;
      let out = null;
      await tx(ref, (p) => {
        p = p || {};
        if (p.code) { out = p; return; }                 // proses lain sudah mencipta kod
        Object.assign(p, { code, role, createdAt: p.createdAt || accountCreated || Date.now(), status: p.status || 'active', stats: p.stats || { clicks: 0, signups: 0, active: 0 } });
        out = p; return p;
      });
      if (out && out.code !== code) await db.ref('refCodes/' + code).remove(); // kod lebihan dilepaskan
      return (await ref.once('value')).val();
    }
    throw new HttpsError('unavailable', 'Tidak dapat menjana kod. Cuba lagi.');
  }

  const links = (code) => {
    const url = landing + '?ref=' + encodeURIComponent(code);
    const msg = encodeURIComponent('Hai 😊 Saya nak kongsi MYRIDERKU — mudah untuk hantar barang, tapau makanan & beli dari kedai berdekatan, sambil sokong peniaga dan rider tempatan. Kalau perlu bantuan untuk mula, beritahu saya ya, saya sedia bantu. Daftar guna kod saya: ' + code + ' ' + url);
    return {
      url, code,
      share: {
        whatsapp: 'https://wa.me/?text=' + msg,
        telegram: 'https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent('Daftar MYRIDERKU guna kod ' + code),
        facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url),
        tiktok: url, // TikTok tiada URL perkongsian web rasmi — salin pautan/kapsyen ke bio atau kapsyen video
      },
    };
  };

  async function flag(type, detail) {
    const id = type + '_' + Date.now() + '_' + crypto.randomBytes(3).toString('hex');
    await db.ref('fraudFlags/' + id).set(Object.assign({ type, at: Date.now(), status: 'baru' }, detail));
    return id;
  }

  api.pembimbingMe = async (req) => {
    const uid = requireAuth(req);
    const p = await ensure(uid);
    return { code: p.code, role: p.role, status: p.status, mentorCode: p.mentorCode || null, ...links(p.code) };
  };

  /** Atribusi semasa pendaftaran. Sekali sahaja, kekal, dalam tempoh 7 hari, bukan diri sendiri, tiada kitaran. */
  api.pembimbingClaim = async (req) => {
    const uid = requireAuth(req), d = req.data || {};
    const code = String(d.code || '').trim().toUpperCase();
    const deviceId = String(d.deviceId || '').slice(0, 64).replace(/[^A-Za-z0-9_-]/g, '');
    if (!CODE_RE.test(code)) throw new HttpsError('invalid-argument', 'Kod jemputan tidak sah.');
    const mentorUid = (await db.ref('refCodes/' + code).once('value')).val();
    if (!mentorUid) throw new HttpsError('not-found', 'Kod jemputan tidak ditemui.');
    if (mentorUid === uid) { await flag('self-referral', { uid, code }); throw new HttpsError('failed-precondition', 'Anda tidak boleh menggunakan kod sendiri.'); }
    const [me, mentor] = await Promise.all([ensure(uid), db.ref('pembimbing/' + mentorUid).once('value').then((s) => s.val() || {})]);
    if (me.mentorUid) throw new HttpsError('already-exists', 'Affiliate anda telah ditetapkan dan tidak boleh ditukar.');
    if (mentor.status !== 'active') throw new HttpsError('failed-precondition', 'Kod jemputan ini tidak aktif.');
    if (mentor.mentorUid === uid) { await flag('cycle', { uid, mentorUid, code }); throw new HttpsError('failed-precondition', 'Kod jemputan tidak sah untuk akaun ini.'); }
    const created = Number(me.createdAt || 0);
    if (created && Date.now() - created > ATTRIBUTION_WINDOW_MS) throw new HttpsError('failed-precondition', 'Tempoh menggunakan kod jemputan (7 hari selepas pendaftaran) telah tamat.');
    const flags = [];
    if (deviceId) {
      const mentorDevices = mentor.devices || {};
      if (mentorDevices[deviceId]) flags.push(await flag('same-device', { uid, mentorUid, code, deviceId }));
    }
    const hourAgo = Date.now() - 3600 * 1000;
    const recent = Object.values((await db.ref('referrals/' + mentorUid).orderByChild('at').startAt(hourAgo).once('value')).val() || {}).length;
    if (recent >= VELOCITY_LIMIT) flags.push(await flag('velocity', { uid, mentorUid, code, recent }));
    let ok = false;
    await tx(db.ref('pembimbing/' + uid), (p) => {
      if (p === null) return p;
      if (p.mentorUid) { ok = false; return; }
      p.mentorUid = mentorUid; p.mentorCode = code; p.attributedAt = Date.now();
      if (flags.length) p.hold = { flags, at: Date.now() };      // ganjaran ditahan sehingga Pasukan Pengesahan menyemak
      if (deviceId) p.devices = Object.assign({}, p.devices || {}, { [deviceId]: true });
      ok = true; return p;
    });
    if (!ok) throw new HttpsError('already-exists', 'Affiliate anda telah ditetapkan dan tidak boleh ditukar.');
    if (!flags.length) await duta((D) => D.award(mentorUid, 'signup', 's_' + uid));   // pendaftaran berbendera fraud: tiada mata
    await Promise.all([
      db.ref('referrals/' + mentorUid + '/' + uid).set({ at: Date.now(), role: me.role, status: 'registered', flags: flags.length ? flags : null }),
      tx(db.ref('pembimbing/' + mentorUid + '/stats/signups'), (n) => (Number(n) || 0) + 1),
    ]);
    return { ok: true, mentorCode: code, held: flags.length > 0 };
  };

  /** Rekod peranti pengguna (untuk pengesanan fraud peranti sama + banyak akaun satu telefon).
      Peranti = ID rawak dalam pelayar (bukan IMEI). IP TIDAK disimpan mentah: hanya HMAC (tidak boleh dibaca semula).
      Nod (pelayan sahaja): devUsers/{dev}/{uid}=masa, devInfo/{dev}={ua,last}, ipUsers/{ipHash}/{uid}, acctIp/{uid}/{ipHash},
      multiAcctSeen/{dev}/{uid} (elak bendera berulang). */
  api.pembimbingDevice = async (req) => {
    const uid = requireAuth(req), d = req.data || {};
    const deviceId = String(d.deviceId || '').slice(0, 64).replace(/[^A-Za-z0-9_-]/g, '');
    if (deviceId.length < 8) throw new HttpsError('invalid-argument', 'ID peranti tidak sah.');
    await ensure(uid);
    const now = Date.now(), ua = cleanUa(d.ua), ih = ipHash(clientIp(req));
    const up = { ['pembimbing/' + uid + '/devices/' + deviceId]: true, ['devUsers/' + deviceId + '/' + uid]: now, ['devInfo/' + deviceId + '/last']: now };
    if (ua) up['devInfo/' + deviceId + '/ua'] = ua;
    if (ih) { up['ipUsers/' + ih + '/' + uid] = now; up['acctIp/' + uid + '/' + ih] = now; }
    await db.ref().update(up);
    const others = Object.keys((await db.ref('devUsers/' + deviceId).once('value')).val() || {}).filter((x) => x !== uid);
    let multi = false;
    if (others.length) {
      const g = await tx(db.ref('multiAcctSeen/' + deviceId + '/' + uid), (v) => (v ? undefined : now));
      if (g.committed) {
        multi = true;
        await flag('multi-account', { uid, others: others.slice(0, 20), deviceId, n: others.length + 1 });
        // Tahan ganjaran Affiliate daripada akaun ini sehingga Pasukan Pengesahan menyemak (Lepaskan = buang tahanan).
        await db.ref('pembimbing/' + uid + '/hold').transaction((h) => h || { flags: ['multi-account'], at: now });
      }
    }
    return { ok: true, multi };
  };

  /** Akaun yang berkongsi peranti / rangkaian dengan pengguna ini (Admin sahaja). */
  async function linked(u) {
    const devs = Object.keys((await db.ref('pembimbing/' + u + '/devices').once('value')).val() || {}).slice(0, 10);
    const same = new Set(), devices = [];
    await Promise.all(devs.map(async (dv) => {
      const [users, info] = await Promise.all([db.ref('devUsers/' + dv).once('value'), db.ref('devInfo/' + dv).once('value')]);
      const us = Object.keys(users.val() || {}).filter((x) => x !== u); us.forEach((x) => same.add(x));
      const i = info.val() || {};
      devices.push({ ua: i.ua ? String(i.ua).slice(0, 80) : null, last: Number(i.last) || 0, others: us.length });
    }));
    const ips = Object.keys((await db.ref('acctIp/' + u).once('value')).val() || {}).slice(0, 10);
    const ipSame = new Set();
    await Promise.all(ips.map(async (h) => Object.keys((await db.ref('ipUsers/' + h).once('value')).val() || {}).forEach((x) => { if (x !== u) ipSame.add(x); })));
    const sameDevice = await Promise.all([...same].slice(0, 10).map(async (x) => {
      const [r, v, c] = await Promise.all(['riders/', 'vendors/', 'customers/'].map((p) => db.ref(p + x).once('value').then((s) => s.val())));
      const n = (r && r.name) || (v && (v.shop || v.name)) || (c && c.name) || null;
      return { uid: x, name: n ? String(n).slice(0, 60) : null, roles: [r && 'rider', v && 'vendor', c && 'customer'].filter(Boolean) };
    }));
    return { devices, sameDevice, sameDeviceCount: same.size, sameIpCount: ipSame.size };
  }
  api.linked = linked;

  api.pembimbingDashboard = async (req) => {
    const uid = requireAuth(req);
    const p = await ensure(uid);
    const refs = (await db.ref('referrals/' + uid).once('value')).val() || {};
    const rewards = Object.entries(p.rewards || {}).map(([id, r]) => ({ id, ...r })).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 100);
    const sum = (st) => rewards.filter((r) => st.includes(r.status)).reduce((s, r) => s + (r.amountSen || 0), 0) / 100;
    const list = Object.entries(refs).map(([mid, r]) => ({ id: mid.slice(0, 4) + '…', role: r.role, status: r.status, at: r.at, flagged: !!r.flags }));
    // MYRIDERKU Affiliate: pecahan ikut kategori (jumlah RM sahaja; tiada kadar / bahagian syarikat dipaparkan).
    const CAT = { mentor_mk_customer_5pct: 'customerShop', mentor_fare_2pct: 'customerDelivery', mentor_rider_fare_2pct: 'rider', mentor_mk_vendor_10pct: 'vendor', product_aff: 'product' };
    const byCat = {}; ['customerShop', 'customerDelivery', 'vendor', 'rider', 'product'].forEach((k) => { byCat[k] = { pending: 0, paid: 0, reversed: 0, n: 0 }; });
    Object.values(p.rewards || {}).forEach((r) => {
      const c = byCat[CAT[r.kind]]; if (!c) return; const a = Number(r.amountSen) || 0; c.n++;
      if (['pending', 'approved'].includes(r.status)) c.pending += a; else if (['applied', 'paid'].includes(r.status)) c.paid += a; else if (r.status === 'reversed') c.reversed += a;
    });
    Object.values(byCat).forEach((c) => { c.pending /= 100; c.paid /= 100; c.reversed /= 100; });
    const byRole = { customer: 0, rider: 0, vendor: 0 }; Object.values(refs).forEach((r) => { if (byRole[r.role] != null) byRole[r.role]++; });
    let shopPromo = null;   // Vendor: klik pautan kedai (oleh Vendor sendiri & Affiliate) 30 hari terakhir
    if ((await db.ref('vshops/' + uid + '/name').once('value')).exists()) {
      const since = day(Date.now() - 29 * 86400000), per = (await db.ref('vpromo/' + uid).orderByKey().startAt(since).once('value')).val() || {};
      shopPromo = { clicks30: Object.values(per).reduce((a, n) => a + (Number(n) || 0), 0) };
    }
    const qrS = (await db.ref('qrScan/' + p.code).once('value')).val() || {};
    return {
      shopPromo, byCat, byRole, qr: { v: +qrS.v || 0, c: +qrS.c || 0, r: +qrS.r || 0 },
      ...links(p.code), status: p.status,
      stats: { clicks: (p.stats && p.stats.clicks) || 0, signups: list.length, active: list.filter((r) => r.status === 'active').length },
      earnings: { pending: sum(['pending']), approved: sum(['approved']), paid: sum(['applied']), rejected: sum(['rejected']), wallet: Number(p.wallet || 0) },
      referrals: list.sort((a, b) => b.at - a.at).slice(0, 200), rewards,
    };
  };

  /** Klik pautan rujukan: kira (IP di-hash, tiada IP mentah disimpan) dan arahkan ke laman pendaftaran. */
  api.refClick = async (req, res) => {
    const code = String((req.query && (req.query.c || req.query.ref)) || (req.path || '').split('/').pop() || '').toUpperCase();
    // Promosi kedai: ?k=<uid Vendor> → terus ke kedai itu (hanya kedai wujud & tidak digantung/diarkib), kod rujukan dibawa.
    const k = String((req.query && req.query.k) || '');
    let shop = null;
    if (/^[A-Za-z0-9_-]{6,128}$/.test(k)) { try { const s = (await db.ref('vshops/' + k).once('value')).val(); if (s && s.suspended !== true) shop = k; } catch (_) {} }
    const q = CODE_RE.test(code) ? 'ref=' + encodeURIComponent(code) : '';
    // Bot pratonton pautan → halaman kedai dengan og:title/og:image (pautan dikongsi nampak cantik). Bot tidak dikira sebagai klik.
    if (shop && opts.preview && PREVIEW_BOT.test(String(req.headers['user-agent'] || ''))) {
      req.query = Object.assign({}, req.query, { k: shop, ref: CODE_RE.test(code) ? code : '' });
      return opts.preview(req, res);
    }
    // 📱 Kad QR Saya: ?q=v|c|r → halaman scan khusus (peniaga / pelanggan / rider), kod rujukan dibawa.
    const qt = ['v', 'c', 'r'].includes(String((req.query && req.query.q) || '')) ? String(req.query.q) : '';
    const dest = !shop && qt ? landing + 'qr.html?t=' + qt + (q ? '&' + q : '') : shop ? landing + 'customer-shop.html?kedai=' + encodeURIComponent(shop) + '&s=1' + (q ? '&' + q : '') : landing + (q ? '?' + q : '');
    try {
      if (CODE_RE.test(code) && (await db.ref('refCodes/' + code).once('value')).exists()) {
        const ip = String(req.headers['x-forwarded-for'] || req.ip || '').split(',')[0].trim();
        const h = crypto.createHash('sha256').update(code + '|' + ip + '|' + day(Date.now())).digest('hex').slice(0, 32);
        const first = await tx(db.ref('refClickGuard/' + day(Date.now()) + '/' + h), (v) => (v ? undefined : 1));
        if (first.committed) {
          const uid = (await db.ref('refCodes/' + code).once('value')).val();
          await duta((D) => D.award(String(uid || ''), 'click', 'c' + day(Date.now()) + h));
          await Promise.all([
            tx(db.ref('refClicks/' + code + '/' + day(Date.now())), (n) => (Number(n) || 0) + 1),
            tx(db.ref('pembimbing/' + uid + '/stats/clicks'), (n) => (Number(n) || 0) + 1),
            qt ? tx(db.ref('qrScan/' + code + '/' + qt), (n) => (Number(n) || 0) + 1) : null,   // imbasan Kad QR ikut jenis
            shop ? tx(db.ref('vpromo/' + shop + '/' + day(Date.now())), (n) => (Number(n) || 0) + 1) : null,   // klik pautan promosi kedai (sesiapa yang berkongsi)
          ]);
        }
      }
    } catch (e) { console.error('refClick', e); }
    res.set('Cache-Control', 'no-store'); res.redirect(302, dest);
  };

  /** Cari Affiliate yang LAYAK bagi seorang pengguna (untuk ganjaran). */
  api.eligibleMentorOf = async (uid) => {
    if (!uid) return null;
    const me = (await db.ref('pembimbing/' + uid).once('value')).val();
    if (!me || !me.mentorUid || me.hold) return null;
    const m = (await db.ref('pembimbing/' + me.mentorUid).once('value')).val();
    if (!m || m.status !== 'active') return null;
    return me.mentorUid;
  };

  /** Rekod ganjaran (pending) dalam ledger + cermin dalam pembimbing/{mentor}/rewards. Idempotent. */
  api.recordReward = async ({ mentorUid, menteeUid, orderId, kind, amountSen, formula, note }) => {
    if (!mentorUid || !(amountSen > 0)) return null;
    const id = L.entryId(orderId, kind);
    const { created } = await L.postEntry(db, id, {
      orderId, kind, account: 'mentor:' + mentorUid, amountSen, status: 'pending', formula, note: note || null, menteeUid: menteeUid || null,
      applyTo: { path: 'pembimbing/' + mentorUid, field: 'wallet' },
    });
    if (created) {
      await db.ref('pembimbing/' + mentorUid + '/rewards/' + id).set({ amountSen, kind, orderId, status: 'pending', at: Date.now() });
      if (menteeUid) await db.ref('referrals/' + mentorUid + '/' + menteeUid).update({ status: 'active', lastOrderAt: Date.now() });
      if (menteeUid && menteeUid !== mentorUid) await duta((D) => dutaOrder(D, mentorUid, menteeUid, orderId));
    }
    return id;
  };

  /** Identiti ringkas untuk semakan Pasukan Pengesahan sahaja (data sedia ada; tiada data baharu dikumpul). */
  async function person(u) {
    const [r, v, c, p] = await Promise.all(['riders/', 'vendors/', 'customers/', 'pembimbing/'].map((x) => db.ref(x + u).once('value').then((s) => s.val())));
    const s = (x, n) => (x == null || x === '' ? null : String(x).slice(0, n || 80));
    const roles = [r && 'rider', v && 'vendor', c && 'customer'].filter(Boolean);
    const out = {
      uid: u, roles, name: s((r && r.name) || (v && v.name) || (c && c.name)), shop: s(v && v.shop),
      phone: s((r && r.phone) || (v && v.phone) || (c && c.phone), 20), email: s((r && r.email) || (v && v.email) || (c && c.email), 120),
      plate: s(r && r.plate, 12), approved: r ? r.approved === true : (v ? v.approved === true : null),
      blocked: !!((r && (r.suspended || r.banned)) || (v && (v.suspended || v.status === 'blocked')) || (c && c.status === 'blocked')),
      code: s(p && p.code, 12), signups: Number(p && p.stats && p.stats.signups) || 0, created: Number(p && p.createdAt) || 0
    };
    try { out.net = await linked(u); } catch (_) {}
    if (opts.authUser) { try { const a = await opts.authUser(u); out.email = out.email || a.email; out.phone = out.phone || a.phone; out.created = a.created || out.created; out.lastIn = a.lastIn || 0; out.providers = a.providers; } catch (_) { out.noAuth = true; } }
    return out;
  }

  api.adminListRewards = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const status = String((req.data || {}).status || 'pending');
    const snap = await db.ref('ledger').orderByChild('status').equalTo(status).limitToLast(300).once('value');
    const rows = Object.entries(snap.val() || {}).filter(([, e]) => String(e.account || '').startsWith('mentor:')).map(([id, e]) => ({ id, ...e }));
    const flags = (await db.ref('fraudFlags').orderByChild('status').equalTo('baru').limitToLast(200).once('value')).val() || {};
    const list = Object.entries(flags).map(([id, f]) => ({ id, ...f }));
    const uids = [...new Set(list.flatMap((f) => [f.uid, f.mentorUid].concat(Array.isArray(f.others) ? f.others.slice(0, 3) : [])).filter((u) => typeof u === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(u)))].slice(0, 100);
    const people = {};
    await Promise.all(uids.map(async (u) => { people[u] = await person(u); }));
    return { rewards: rows, fraudFlags: list, people };
  };

  /** Admin lulus/tolak ganjaran; jika lulus, kreditkan wallet Affiliate tepat sekali. */
  api.adminReviewReward = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = req.data || {}, id = String(d.entryId || ''), approve = d.approve === true;
    const e = (await db.ref('ledger/' + id).once('value')).val();
    if (!e || !String(e.account || '').startsWith('mentor:')) throw new HttpsError('not-found', 'Ganjaran tidak ditemui.');
    const st = await L.reviewEntry(db, id, approve, req.auth.uid, d.note);
    if (!['approved', 'rejected'].includes(st)) throw new HttpsError('failed-precondition', 'Ganjaran sudah disemak (' + st + ').');
    const mentorUid = e.account.slice(7);
    let res = { applied: false };
    if (approve && e.kind === 'product_aff' && e.vendorUid) {
      // Product Affiliate dibiayai Vendor: wallet Vendor ditolak HANYA bila komisen diluluskan (ditolak/dibalikkan → tiada caj).
      const fid = L.entryId(e.orderId, 'vendor_aff_fee');
      await L.postEntry(db, fid, { orderId: e.orderId, kind: 'vendor_aff_fee', account: 'vendor:' + e.vendorUid, vendorUid: e.vendorUid, amountSen: -e.amountSen, status: 'recorded', formula: 'product-aff-v1',
        note: 'Komisen Affiliate produk (kadar ditetapkan kedai)', applyTo: { path: 'vendors/' + e.vendorUid, field: 'wallet' } });
      await L.applyEntry(db, fid, req.auth.uid);
    }
    if (approve) res = await L.applyEntry(db, id, req.auth.uid);
    await db.ref('pembimbing/' + mentorUid + '/rewards/' + id + '/status').set(approve ? (res.applied || res.duplicate ? 'applied' : 'approved') : 'rejected');
    return { ok: true, status: approve ? 'applied' : 'rejected', balanceAfter: res.balanceAfter == null ? null : res.balanceAfter };
  };

  api.adminResolveFlag = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = req.data || {}, id = String(d.flagId || ''), release = d.release === true;
    const f = (await db.ref('fraudFlags/' + id).once('value')).val();
    if (!f) throw new HttpsError('not-found', 'Rekod tidak ditemui.');
    await db.ref('fraudFlags/' + id).update({ status: release ? 'dilepaskan' : 'disahkan-fraud', by: req.auth.uid, resolvedAt: Date.now() });
    if (f.uid && release) await db.ref('pembimbing/' + f.uid + '/hold').remove();
    if (f.uid && !release) await db.ref('pembimbing/' + f.uid + '/hold').update({ confirmedFraud: true });
    return { ok: true };
  };

  /** Pesanan direfund/dibatalkan: ganjaran Affiliate yang BELUM dibayar ditanda 'reversed' (tidak boleh diluluskan lagi).
      Ganjaran yang SUDAH dikreditkan tidak ditolak automatik (tiada potongan senyap) — ditanda untuk keputusan Pasukan Pengesahan. */
  api.reverseOrderRewards = async (orderId, reason) => {
    if (!orderId) return { reversed: 0, review: 0 };
    let reversed = 0, review = 0;
    for (const kind of ['mentor_fare_2pct', 'mentor_rider_fare_2pct', 'mentor_mk_vendor_10pct', 'mentor_mk_customer_5pct', 'product_aff']) {
      const id = L.entryId(orderId, kind), ref = db.ref('ledger/' + id);
      if (!(await ref.once('value')).exists()) continue;
      let out = null;
      await tx(ref, (e) => {
        out = null; if (e === null) return e;
        if (['pending', 'approved'].includes(e.status)) { e.status = 'reversed'; e.reversedAt = Date.now(); e.reversedReason = String(reason || 'refund').slice(0, 120); out = 'reversed'; return e; }
        if (['applied', 'applying'].includes(e.status) && !e.refundReview) { e.refundReview = { at: Date.now(), reason: String(reason || 'refund').slice(0, 120) }; out = 'review'; return e; }
        return;
      });
      const e = (await ref.once('value')).val() || {}, m = String(e.account || '').slice(7);
      if (out === 'reversed') { reversed++; if (m) await db.ref('pembimbing/' + m + '/rewards/' + id + '/status').set('reversed'); }
      if ((out === 'reversed' || out === 'review') && m) await duta((D) => D.revoke(m, 'o_' + orderId));
      if (out === 'review') { review++; await flag('reward-after-refund', { uid: e.menteeUid || null, mentorUid: m || null, orderId, entryId: id, amountSen: e.amountSen || 0 }); }
    }
    return { reversed, review };
  };

  /** Product Affiliate: pesanan kedai selesai → komisen 'pending' untuk Affiliate (Pasukan Pengesahan menyemak). Idempotent.
      Pemilik komisen dibaca daripada paffOrders (pelayan sahaja), bukan daripada vorders (boleh ditulis Vendor). */
  api.recordProductAff = async (vendorUid, orderId) => {
    const pa = (await db.ref('paffOrders/' + orderId).once('value')).val();
    if (!pa || pa.vendorUid !== vendorUid || !(pa.sen > 0)) return null;
    const o = (await db.ref('vorders/' + vendorUid + '/' + orderId).once('value')).val();
    if (!o || o.status !== 'selesai') return null;
    const id = L.entryId(orderId, 'product_aff');
    const { created } = await L.postEntry(db, id, {
      orderId, kind: 'product_aff', account: 'mentor:' + pa.uid, amountSen: pa.sen, status: 'pending', formula: 'product-aff-v1', vendorUid,
      menteeUid: o.customerUid || null, self: pa.self || null, note: 'Komisen produk (dibiayai kedai)', applyTo: { path: 'pembimbing/' + pa.uid, field: 'wallet' },
    });
    if (created) {
      await ensure(pa.uid);
      await db.ref('pembimbing/' + pa.uid + '/rewards/' + id).set({ amountSen: pa.sen, kind: 'product_aff', orderId, status: 'pending', at: Date.now() });
      if (!pa.self && o.customerUid && o.customerUid !== pa.uid) await duta((D) => dutaOrder(D, pa.uid, o.customerUid, orderId));
      if (pa.vd && /^[A-Za-z0-9_-]{6,40}$/.test(pa.vd)) await tx(db.ref('affVideos/' + pa.vd + '/stats'), (s) => { s = s || {}; return { orders: s.orders || 0, sales: (s.sales || 0) + 1, sen: (s.sen || 0) + pa.sen }; });
    }
    return id;
  };

  /** Senarai produk yang menawarkan komisen Affiliate (kadar ditetapkan Vendor). Dipaparkan sebagai RM seunit, bukan peratus. */
  let prodCache = { at: 0, list: [] };
  api.affiliateProducts = async (req) => {
    requireAuth(req);
    if (Date.now() - prodCache.at > 5 * 60 * 1000) {
      const [shops, vendors, menus] = await Promise.all(['vshops', 'vendors', 'vmenu'].map((x) => db.ref(x).once('value').then((s) => s.val() || {})));
      const r2 = (n) => Math.round((+n || 0) * 100) / 100, list = [];
      Object.entries(menus).forEach(([v, menu]) => {
        const sh = shops[v], vd = vendors[v] || {};
        if (!sh || sh.suspended === true || vd.suspended === true || vd.approved === false) return;
        Object.entries(menu || {}).forEach(([pid, m]) => {
          const pct = Math.round(Number(m && m.aff));
          if (!m || !m.n || m.on === false || m.st === 0 || !(pct >= 1 && pct <= 30)) return;
          const unit = r2((m.pp != null && +m.pp < +m.p) ? +m.pp : +m.p); if (!(unit > 0)) return;
          list.push({ v, shop: String(sh.name || '').slice(0, 60), open: sh.open !== false, pid, n: String(m.n).slice(0, 60), img: (m.img && m.img[0]) || null,
            price: r2(unit + Math.max(1, r2(unit * 0.10))), earn: Math.round(unit * pct) / 100, pct,
            ...(sh.lat != null && sh.lng != null && isFinite(+sh.lat) && isFinite(+sh.lng) ? { lat: Math.round(+sh.lat * 1000) / 1000, lng: Math.round(+sh.lng * 1000) / 1000 } : {}) });   // lokasi kedai (awam, dibundar ~100m) untuk 'Terdekat'
        });
      });
      list.sort((a, b) => b.earn - a.earn);
      prodCache = { at: Date.now(), list: list.slice(0, 300) };
    }
    return { products: prodCache.list };
  };

  api.ensure = ensure;
  /** 👤 Admin: senarai & profil MYRIDERKU Affiliate — BACA SAHAJA (tiada tulisan, tiada perubahan wang). */
  api.adminAffiliates = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const u = String((req.data || {}).uid || '');
    const sen = (rw, st) => Object.values(rw || {}).filter((r) => st.includes(r.status)).reduce((a, r) => a + (Number(r.amountSen) || 0), 0) / 100;
    if (!u) {
      const all = (await db.ref('pembimbing').once('value')).val() || {};
      const rows = Object.entries(all).filter(([, p]) => p && p.code).map(([id, p]) => ({
        uid: id, code: p.code, role: p.role || null, status: p.status || 'active', created: Number(p.createdAt) || 0, held: !!p.hold,
        clicks: Number(p.stats && p.stats.clicks) || 0, signups: Number(p.stats && p.stats.signups) || 0, wallet: Number(p.wallet) || 0,
        pending: sen(p.rewards, ['pending', 'approved']), paid: sen(p.rewards, ['applied', 'paid']),
      })).sort((a, b) => (b.signups - a.signups) || (b.paid + b.pending - a.paid - a.pending) || (b.created - a.created));
      const top = rows.slice(0, 150);
      await Promise.all(top.map(async (r) => { try { const x = await person(r.uid); r.name = x.name; r.shop = x.shop; r.phone = x.phone; r.email = x.email; r.roles = x.roles; r.blocked = x.blocked; } catch (_) {} }));
      return { total: rows.length, list: top };
    }
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(u)) throw new HttpsError('invalid-argument', 'ID tidak sah.');
    const [p, refs, who] = await Promise.all([db.ref('pembimbing/' + u).once('value').then((x) => x.val() || {}), db.ref('referrals/' + u).once('value').then((x) => x.val() || {}), person(u)]);
    const qr = p.code ? ((await db.ref('qrScan/' + p.code).once('value')).val() || {}) : {};
    const rw = Object.entries(p.rewards || {}).map(([id, r]) => ({ id, kind: r.kind, status: r.status, amount: (Number(r.amountSen) || 0) / 100, at: r.at || 0 })).sort((a, b) => b.at - a.at);
    const rl = Object.values(refs).map((r) => ({ role: r.role || null, status: r.status || null, at: r.at || 0, flagged: !!r.flags })).sort((a, b) => b.at - a.at);
    return {
      who, code: p.code || null, status: p.status || null, created: Number(p.createdAt) || 0, hold: p.hold || null, wallet: Number(p.wallet) || 0,
      stats: { clicks: Number(p.stats && p.stats.clicks) || 0, signups: rl.length, active: rl.filter((r) => r.status === 'active').length },
      earnings: { pending: sen(p.rewards, ['pending']), approved: sen(p.rewards, ['approved']), paid: sen(p.rewards, ['applied', 'paid']), rejected: sen(p.rewards, ['rejected']), reversed: sen(p.rewards, ['reversed']) },
      qr: { v: +qr.v || 0, c: +qr.c || 0, r: +qr.r || 0 }, rewards: rw.slice(0, 30), referrals: rl.slice(0, 50),
    };
  };

  return api;
};
