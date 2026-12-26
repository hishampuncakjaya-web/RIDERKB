/* 🕌 WAKTU SOLAT — data RASMI e-Solat JAKIM (tiada kiraan sendiri, tiada data rekaan). Suis: waktuSolat (MATI lalai).
   op 'hari' {zone}: waktu hari ini & esok bagi zon JAKIM. Diambil sekali seminggu bagi setiap zon dan disimpan di publik/solat/{zone}
   (pelayan sahaja) supaya pelayan JAKIM tidak dibebani. Gagal ambil → { ok:false } (fail-closed: app memaparkan "rujuk e-Solat JAKIM").
   Zon disahkan dengan senarai kod JAKIM (elak cache diisi sampah). Tiada data pengguna disimpan. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const ZON = ('JHR01 JHR02 JHR03 JHR04 KDH01 KDH02 KDH03 KDH04 KDH05 KDH06 KDH07 KTN01 KTN02 MLK01 NGS01 NGS02 NGS03 PHG01 PHG02 PHG03 PHG04 PHG05 PHG06 '
  + 'PLS01 PNG01 PRK01 PRK02 PRK03 PRK04 PRK05 PRK06 PRK07 SBH01 SBH02 SBH03 SBH04 SBH05 SBH06 SBH07 SBH08 SBH09 SGR01 SGR02 SGR03 '
  + 'SWK01 SWK02 SWK03 SWK04 SWK05 SWK06 SWK07 SWK08 SWK09 TRG01 TRG02 TRG03 TRG04 WLY01 WLY02').split(' ');
const MON = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };
const ymd = (t) => new Date(t + 8 * 36e5).toISOString().slice(0, 10);   // MYT
const hm = (v) => { const m = /^(\d{1,2}):(\d{2})/.exec(String(v || '')); return m ? m[1].padStart(2, '0') + ':' + m[2] : null; };
const URL_ = (z) => 'https://www.e-solat.gov.my/index.php?r=esolatApi/TakwimSolat&period=week&zone=' + z;

module.exports = (db, deps) => {
  const feat = () => (deps && (typeof deps.feat === 'function' ? deps.feat() : deps.feat)) || null;
  const now = (deps && deps.now) || (() => Date.now());
  const ambil = (deps && deps.fetch) || ((u, o) => fetch(u, o));

  function parse(j) {
    const out = {};
    for (const p of ((j && j.prayerTime) || [])) {
      const m = /^(\d{2})-([A-Za-z]{3})-(\d{4})$/.exec(String(p.date || '')); if (!m || !MON[m[2]]) continue;
      const k = m[3] + '-' + MON[m[2]] + '-' + m[1];
      const w = { imsak: hm(p.imsak), subuh: hm(p.fajr), syuruk: hm(p.syuruk), zohor: hm(p.dhuhr), asar: hm(p.asr), maghrib: hm(p.maghrib), isyak: hm(p.isha), hijri: String(p.hijri || '').slice(0, 10) };
      if (w.subuh && w.zohor && w.asar && w.maghrib && w.isyak) out[k] = w;
    }
    return out;
  }

  async function minggu(z) {
    const ref = db.ref('publik/solat/' + z), c = (await ref.once('value')).val(), hari = ymd(now()), esok = ymd(now() + 864e5);
    if (c && c.d && c.d[hari] && c.d[esok]) return c.d;
    if (c && now() - Number(c.cuba || 0) < 10 * 60e3 && !(c.d && c.d[hari])) return null;   // baru gagal: tunggu 10 minit
    let d = null;
    try {
      const ac = typeof AbortController !== 'undefined' ? new AbortController() : null, t = ac && setTimeout(() => ac.abort(), 8000);
      const r = await ambil(URL_(z), { headers: { Accept: 'application/json' }, signal: ac ? ac.signal : undefined });
      if (t) clearTimeout(t);
      if (r && r.ok) d = parse(await r.json());
    } catch (e) { console.error('solat', z, e.message); }
    if (d && Object.keys(d).length) { const keep = Object.assign({}, (c && c.d) || {}, d); for (const k of Object.keys(keep)) if (k < ymd(now() - 2 * 864e5)) delete keep[k]; await ref.set({ d: keep, at: now() }); return keep; }
    await ref.update({ cuba: now() });
    return (c && c.d) || null;
  }

  const api = {};
  api.solat = async (req) => {
    const d = (req && req.data) || {}, op = String(d.op || 'hari');
    const f = feat(); if (!(f && await f.isOn('waktuSolat').catch(() => false))) return { enabled: false };
    if (op !== 'hari') throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    const z = String(d.zone || '').toUpperCase(); if (!ZON.includes(z)) throw new HttpsError('invalid-argument', 'Zon waktu solat tidak sah.');
    const w = await minggu(z), hari = ymd(now()), esok = ymd(now() + 864e5);
    if (!w || !w[hari]) return { enabled: true, ok: false, zone: z, msg: 'Waktu solat tidak dapat dimuatkan sekarang. Rujuk e-Solat JAKIM.' };
    return { enabled: true, ok: true, zone: z, tarikh: hari, hari: w[hari], esok: w[esok] || null, sumber: 'e-Solat JAKIM' };
  };
  return { api, parse, ZON };
};
