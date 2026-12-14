/* Stub Cloudinary untuk ujian emulator sahaja (global.__cldFetch dibenarkan hanya bila FUNCTIONS_EMULATOR=true).
   Mengesahkan tandatangan SHA-1 (formula rasmi Cloudinary) bagi upload & destroy, dan melayan GET URL res.cloudinary.com.
   Muat naik SEBENAR ke Cloudinary tidak diuji di sini — perlu akaun Cloudinary Pengasas. */
'use strict';
const crypto = require('crypto');
const CLOUD = 'myriderku-ujian', KEY = '123456789012345', SECRET = 'rahsiaUjianCloudinary_JANGAN_BOCOR';
const sha1 = (p) => crypto.createHash('sha1').update(Object.keys(p).filter((k) => p[k] !== '' && p[k] != null).sort().map((k) => k + '=' + p[k]).join('&') + SECRET).digest('hex');
const resp = (status, body, ct) => ({ ok: status >= 200 && status < 300, status, json: async () => body,
  headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? (ct || 'application/json') : null) }, arrayBuffer: async () => Buffer.from(body && body.bin ? body.bin : JSON.stringify(body)) });
function install() {
  const S = { store: {}, uploads: 0, destroyed: [], brokenGet: false, offline: false };
  global.__cldFetch = async (url, opt = {}) => {
    if (S.offline) throw new Error('rangkaian terputus');
    const u = new URL(url);
    if (u.host === 'res.cloudinary.com') {   // pengesahan paparan imej
      const pid = Object.keys(S.store).find((k) => S.store[k].secure_url === url);
      if (!pid || S.brokenGet) return resp(404, { error: 'tiada' }, 'text/html');
      return resp(200, { bin: S.store[pid].bin }, 'image/jpeg');
    }
    if (!u.pathname.startsWith('/v1_1/' + CLOUD + '/')) return resp(404, { error: { message: 'cloud salah' } });
    const rest = u.pathname.slice(('/v1_1/' + CLOUD + '/').length), b = new URLSearchParams(opt.body || '');
    const authOk = ((opt.headers || {}).Authorization || '') === 'Basic ' + Buffer.from(KEY + ':' + SECRET).toString('base64');
    if (rest === 'ping') { S.pings = (S.pings || 0) + 1; return authOk ? resp(200, { status: 'ok' }) : resp(401, { error: { message: 'Invalid api_key or api_secret' } }); }
    const params = {}; for (const [k, v] of b) if (!['file', 'api_key', 'signature'].includes(k)) params[k] = v;
    if (b.get('api_key') !== KEY || b.get('signature') !== sha1(params)) return resp(401, { error: { message: 'Invalid Signature' } });
    if (rest === 'image/upload') {
      const m = /^data:image\/[a-z]+;base64,(.+)$/.exec(b.get('file') || ''); if (!m) return resp(400, { error: { message: 'Invalid image file' } });
      const pid = params.folder + '/' + params.public_id;
      if (!S.store[pid]) { S.uploads++; S.store[pid] = { public_id: pid, bytes: Buffer.from(m[1], 'base64').length, bin: Buffer.from(m[1], 'base64'), secure_url: 'https://res.cloudinary.com/' + CLOUD + '/image/upload/v1/' + pid + '.jpg' }; }
      const r = S.store[pid]; return resp(200, { public_id: r.public_id, bytes: r.bytes, secure_url: r.secure_url, type: 'upload' });
    }
    if (rest === 'image/destroy') { const had = !!S.store[params.public_id]; S.destroyed.push(params.public_id); delete S.store[params.public_id]; return resp(200, { result: had ? 'ok' : 'not found' }); }
    return resp(404, {});
  };
  return S;
}
const configure = () => Object.assign(process.env, { CLOUDINARY_CLOUD_NAME: CLOUD, CLOUDINARY_API_KEY: KEY, CLOUDINARY_API_SECRET: SECRET });
const unconfigure = () => Object.assign(process.env, { CLOUDINARY_CLOUD_NAME: 'BELUM_DITETAPKAN', CLOUDINARY_API_KEY: 'BELUM_DITETAPKAN', CLOUDINARY_API_SECRET: 'BELUM_DITETAPKAN' });
const isCld = (u) => typeof u === 'string' && u.startsWith('https://res.cloudinary.com/' + CLOUD + '/');
module.exports = { install, configure, unconfigure, isCld, CLOUD, KEY, SECRET };
