/* MYRIDERKU — kunci Cloudinary daripada environment variables (backend sahaja).
   Punca biasa "Invalid Signature": nilai yang ditampal dalam Vercel/Secret Manager mengandungi tanda petik,
   ruang/aksara tersembunyi, awalan "NAMA=", atau keseluruhan CLOUDINARY_URL. Modul ini membersihkan nilai tersebut
   dan menyokong CLOUDINARY_URL rasmi (cloudinary://API_KEY:API_SECRET@CLOUD_NAME) sebagai alternatif.
   Rahsia TIDAK pernah dipulangkan kepada klien, tidak disimpan di RTDB dan tidak dilog. */
'use strict';
const NOT_SET = 'BELUM_DITETAPKAN';
const URL_RE = /^cloudinary:\/\/([^:@\s]+):([^@\s]+)@([A-Za-z0-9_-]+)\/?$/;

function clean(v) {
  let s = String(v == null ? '' : v).replace(/[​-‍⁠﻿]/g, '').trim();
  s = s.replace(/^(?:export\s+)?[A-Z][A-Z0-9_]*\s*=\s*/, '');            // "CLOUDINARY_API_SECRET=xxxx"
  for (let i = 0; i < 2 && /^(['"`]).*\1$/s.test(s); i++) s = s.slice(1, -1).trim();   // "xxxx" / 'xxxx'
  return s === NOT_SET ? '' : s;
}
const parseUrl = (v) => { const m = URL_RE.exec(clean(v)); return m ? { apiKey: m[1], apiSecret: m[2], cloudName: m[3] } : null; };

/** fns: { cloudName(), apiKey(), apiSecret() } → fungsi yang sama tetapi dengan nilai yang dibersihkan. */
function wrap(fns) {
  const read = (k) => { try { return clean(fns[k] && fns[k]()); } catch (_) { return ''; } };
  const pick = (k) => () => {
    // CLOUDINARY_URL ditampal ke dalam mana-mana medan → guna ketiga-tiga nilai daripadanya (pasangan sentiasa sepadan)
    const inAny = ['apiSecret', 'apiKey', 'cloudName'].map((f) => parseUrl(read(f))).find(Boolean);
    if (inAny) return inAny[k];
    const v = read(k);
    if (v) return v;
    const u = parseUrl(process.env.CLOUDINARY_URL || '');            // alternatif rasmi
    return u ? u[k] : '';
  };
  return { cloudName: pick('cloudName'), apiKey: pick('apiKey'), apiSecret: pick('apiSecret') };
}

/** Amaran bentuk (tanpa mendedahkan nilai): membantu Admin mengesan medan yang tertukar. */
function shapeWarnings(c) {
  const w = [];
  if (c.apiKey && !/^\d{6,20}$/.test(c.apiKey)) w.push('API Key Cloudinary biasanya nombor sahaja (15 digit). Semak CLOUDINARY_API_KEY.');
  if (c.apiSecret && /^\d{6,20}$/.test(c.apiSecret)) w.push('API Secret kelihatan seperti API Key (nombor sahaja). Kemungkinan medan tertukar.');
  if (c.apiSecret && c.apiKey && c.apiSecret === c.apiKey) w.push('API Secret sama dengan API Key. Salin API Secret yang betul.');
  if (c.apiSecret && /\s/.test(c.apiSecret)) w.push('API Secret mengandungi ruang. Salin semula tanpa ruang.');
  if (c.apiSecret && (c.apiSecret.length < 20 || c.apiSecret.length > 64)) w.push('Panjang API Secret luar biasa. Salin semula daripada Cloudinary Console → API Keys.');
  return w;
}

module.exports = { clean, parseUrl, wrap, shapeWarnings, NOT_SET };
