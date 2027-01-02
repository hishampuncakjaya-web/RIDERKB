/* MYRIDERKU Customer App (Fasa 1)
   - Firebase RTDB kekal pangkalan data utama; app ini TIDAK menulis harga, status atau wang.
   - Tempahan melalui callable sedia ada `createCustomerOrder`; harga muktamad daripada pelayan.
   - Tracking membaca `orders/{id}` (status, riderLoc) secara masa nyata. Tiada koordinat rekaan.
   - Sesi auth diasingkan (app Firebase bernama) supaya tidak mengganggu customer.html LIVE. */
(function () {
'use strict';
const CFG = window.RKB_CFG || {}, I18N = window.MYR_I18N || { ms: {} };
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const LS = {
  get(k, d) { try { const v = localStorage.getItem('myr.' + k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
  set(k, v) { try { localStorage.setItem('myr.' + k, JSON.stringify(v)); } catch (_) {} },
  del(k) { try { localStorage.removeItem('myr.' + k); } catch (_) {} }
};
let lang = LS.get('lang', 'ms'); if (!['ms', 'en', 'zh', 'ta'].includes(lang) || !Object.prototype.hasOwnProperty.call(I18N, lang)) lang = 'ms';
const own = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k) && typeof o[k] === 'string';
const t = k => own(I18N[lang], k) ? I18N[lang][k] : own(I18N.ms, k) ? I18N.ms[k] : k;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rm = n => 'RM' + (Math.round((+n || 0) * 100) / 100).toFixed(2);
const r2 = n => Math.round((+n || 0) * 100) / 100;
const hm = ts => ts ? new Date(+ts).toLocaleTimeString(lang === 'ms' ? 'ms-MY' : lang === 'zh' ? 'zh-CN' : lang === 'ta' ? 'ta-IN' : 'en-MY', { hour: '2-digit', minute: '2-digit' }) : '';
const dt = ts => ts ? new Date(+ts).toLocaleString('ms-MY', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
const telIntl = p => { p = String(p || '').replace(/\D/g, ''); if (p.startsWith('0')) p = '6' + p; return p; };
const normPhone = v => { let d = String(v || '').replace(/\D/g, ''); if (d.startsWith('60')) d = '0' + d.slice(2); return d; };
const phoneOk = v => /^01\d{8,9}$/.test(normPhone(v));
const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim());
const newId = () => { const a = new Uint8Array(12); crypto.getRandomValues(a); return Array.from(a, x => (x % 36).toString(36)).join(''); };
const hav = (a, b) => { const R = 6371, r = x => x * Math.PI / 180, dl = r(b[0] - a[0]), dn = r(b[1] - a[1]); const h = Math.sin(dl / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const validLL = p => p && Number.isFinite(+p.lat) && Number.isFinite(+p.lng) && Math.abs(+p.lat) <= 90 && Math.abs(+p.lng) <= 180 && !(+p.lat === 0 && +p.lng === 0);

/* ---------- Polisi tambang (paparan sahaja; pelayan mengira semula) ----------
   Sama seperti createCustomerOrder: RM5 untuk 5 KM pertama + RM1/KM selepas itu, kereta +RM10, hujan +RM2. */
const FARE = { base: 5, baseKm: 5, perKm: 1, car: 10, rain: 2 };
function fareOf(d) {
  const km = Math.max(0, +d.km || 0), extra = r2(Math.max(0, km - FARE.baseKm) * FARE.perKm);
  const car = d.vehicle === 'Kereta' ? FARE.car : 0, rain = d.rain ? FARE.rain : 0;
  return { km: Math.round(km * 10) / 10, base: FARE.base, extra, car, rain, total: r2(FARE.base + extra + car + rain) };
}
const ITEMS = { parcel: ['itemParcel', 'Bungkusan / Pos', '📦'], food: ['itemFood', 'Tapau Makanan', '🍱'], shop: ['itemShop', 'Beli Barang / Pasar', '🧺'], other: ['itemOther', 'Ambil & Hantar', '🛵'] };
const BUY_ITEMS = ['food', 'shop'];
const FINAL = ['selesai', 'batal'];

/* ---------- Firebase (app bernama: sesi berasingan daripada halaman LIVE) ---------- */
const FB = { ok: false };
try {
  if (window.firebase && CFG.firebase && CFG.firebase.apiKey) {
    const name = 'myr-customer';
    FB.app = firebase.apps.find(a => a.name === name) || firebase.initializeApp(CFG.firebase, name);
    if (CFG.appCheckKey && firebase.appCheck) { try { firebase.appCheck(FB.app).activate(CFG.appCheckKey, true); } catch (e) { console.warn('AppCheck', e); } }
    FB.auth = FB.app.auth(); FB.db = FB.app.database(); FB.fns = FB.app.functions('asia-southeast1'); FB.ok = true;
  }
} catch (e) { console.error('Firebase init', e); }
function call(name, data) {
  if (!FB.ok) return Promise.reject(new Error(t('errNoFb')));
  return FB.fns.httpsCallable(name, { timeout: 20000 })(data).then(r => r.data);
}
function fbMsg(e) {
  const c = String(e && e.code || '');
  const map = {
    'auth/invalid-credential': t('e_cred'), 'auth/wrong-password': t('e_cred'), 'auth/user-not-found': t('e_cred'),
    'auth/invalid-email': t('errEmail'), 'auth/email-already-in-use': t('e_inuse'), 'auth/weak-password': t('errPw'),
    'auth/too-many-requests': t('e_many'), 'auth/network-request-failed': t('e_net'),
    'auth/operation-not-allowed': t('e_opna'), 'auth/popup-blocked': t('e_popup'),
    'auth/popup-closed-by-user': t('e_popclosed'), 'auth/unauthorized-domain': t('e_domain'),
    'functions/unavailable': t('e_unavail'), 'functions/deadline-exceeded': t('e_deadline'),
    'functions/unauthenticated': t('e_session')
  };
  if (map[c]) return map[c];
  if (c === 'functions/not-found' && /^not[ -_]?found$/i.test(String(e.message || '').trim())) return t('e_fnmissing');
  if (c === 'functions/internal' && /^internal$/i.test(String(e.message || '').trim())) return t('e_internal');
  return (e && e.message) || t('e_unexpected');
}

/* ---------- Keadaan ---------- */
const S = {
  authReady: false, user: null, session: null, sessionErr: '',
  profile: LS.get('profile', {}), draft: LS.get('draft', null) || freshDraft(),
  orders: LS.get('orders', []), ostate: LS.get('ostate', {}), ocache: {},
  notifs: LS.get('notifs', []), muted: LS.get('muted', false),
  addresses: LS.get('addresses', []), favs: LS.get('favs', []), shops: null, pubCfg: null
};
function freshDraft() { return { pick: null, drop: null, item: 'parcel', weight: 'w5', vehicle: 'Motor', note: '', recv: '', itemEst: '', pay: 'cash', km: null, rain: false, rainState: '', routeKey: '', pendingId: '' }; }
const saveDraft = () => LS.set('draft', S.draft);
const scoped = k => (S.user ? S.user.uid.slice(0, 10) + '.' : '') + k;
function loadUserScoped() {
  S.orders = LS.get(scoped('orders'), []); S.ostate = LS.get(scoped('ostate'), {}); S.notifs = LS.get(scoped('notifs'), []);
  S.profile = LS.get(scoped('profile'), {}); S.addresses = LS.get(scoped('addresses'), []); S.favs = LS.get(scoped('favs'), []);
}
const persist = k => LS.set(scoped(k), S[k]);

/* ---------- Bunyi (WebAudio; dibuka selepas sentuhan pertama mengikut sekatan autoplay) ---------- */
const SND = {
  ctx: null,
  unlock() { try { if (!this.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (C) this.ctx = new C(); } if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); } catch (_) {} },
  play(kind) {
    try { if (navigator.vibrate) navigator.vibrate(kind === 'done' ? [200, 80, 200, 80, 300] : [180, 80, 180]); } catch (_) {}
    if (S.muted || !this.ctx || this.ctx.state !== 'running') return;
    const seq = { confirm: [660, 880], accept: [523, 659, 784], pickup: [784, 659, 784], picked: [587, 784, 988], drop: [880, 740], done: [523, 659, 784, 1047], info: [700] }[kind] || [700];
    const c = this.ctx, t0 = c.currentTime + 0.02;
    seq.forEach((f, i) => {
      const o = c.createOscillator(), g = c.createGain(), s = t0 + i * 0.17;
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.32, s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.32);
      o.connect(g); g.connect(c.destination); o.start(s); o.stop(s + 0.34);
    });
  }
};
['pointerdown', 'keydown', 'touchstart'].forEach(ev => document.addEventListener(ev, () => SND.unlock(), { passive: true }));

/* ---------- UI asas ---------- */
const APP = $('#app');
let disposers = [];
const onCleanup = fn => disposers.push(fn);
function cleanup() { disposers.forEach(f => { try { f(); } catch (_) {} }); disposers = []; }
function toast(msg, ms) { const old = $('.toast'); if (old) old.remove(); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = msg; document.body.appendChild(d); setTimeout(() => d.remove(), ms || 3500); }
function sheet(html) {
  const bg = document.createElement('div'); bg.className = 'sheet-bg'; bg.innerHTML = '<div class="sheet" role="dialog" aria-modal="true">' + html + '</div>';
  bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('[data-close]')) close(); });
  document.body.appendChild(bg); const close = () => bg.remove(); onCleanup(close); return { el: bg, close };
}
function confirmBox(msg) {
  return new Promise(res => {
    const s = sheet(`<p style="font-size:16px;font-weight:700;margin:4px 0 16px">${esc(msg)}</p><div style="display:flex;gap:10px"><button class="btn out" data-no>${t('no')}</button><button class="btn" data-yes>${t('yes')}</button></div>`);
    s.el.querySelector('[data-no]').onclick = () => { s.close(); res(false); };
    s.el.querySelector('[data-yes]').onclick = () => { s.close(); res(true); };
  });
}
const go = h => { if (location.hash === '#/' + h) render(); else location.hash = '#/' + h; };
function back() { if (S._navCount > 1) history.back(); else go('home'); }
const LOGO = (cls) => `<svg class="${cls || ''}" viewBox="0 0 150 96" width="150" height="96" aria-hidden="true">
  <g stroke="#E0A526" stroke-width="5" stroke-linecap="round"><path d="M6 44h28M2 57h26M10 70h20"/></g>
  <rect x="38" y="26" width="24" height="20" rx="4" fill="#E0A526"/><path d="M42 33h16" stroke="#fff" stroke-width="2.5"/>
  <circle cx="52" cy="74" r="14" fill="none" stroke="currentColor" stroke-width="7"/><circle cx="118" cy="74" r="14" fill="none" stroke="currentColor" stroke-width="7"/>
  <path d="M52 74 64 50h36l18 24" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round"/>
  <path d="M62 50q4-14 20-14h14l6 14z" fill="currentColor"/><path d="M100 50l9-22h10" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>
  <path d="M74 36q8-8 20 0l-4 12H76z" fill="currentColor"/><circle cx="86" cy="18" r="11" fill="#E0A526"/><path d="M79 17h14" stroke="#7a1010" stroke-width="3" stroke-linecap="round"/></svg>`;
function hdr(title, opt) {
  opt = opt || {};
  return `<header class="hdr"><div class="row">${opt.back === false ? '' : `<button class="ib" data-back aria-label="${esc(t('back'))}">←</button>`}<h1>${esc(title)}</h1>${opt.right || ''}</div>${opt.extra || ''}</header>`;
}
function nav(active) {
  const it = [['home', '🏠', 'navHome'], ['orders', '🧾', 'navOrders'], ['market', '🛒', 'navBuy'], ['mentor', '👥', 'navMentor'], ['profile', '👤', 'navProfile']];
  return `<nav class="nav" aria-label="${esc(t('navMain'))}">${it.map(([r, i, k]) => `<a href="#/${r}" class="${active === r ? 'on' : ''}"${active === r ? ' aria-current="page"' : ''}><span class="ni">${i}</span>${esc(t(k))}</a>`).join('')}</nav>`;
}
function view(html, opt) {
  opt = opt || {};
  APP.innerHTML = opt.raw ? html : `<main class="scr${opt.nav ? '' : ' nonav'}">${html}</main>${opt.nav ? nav(opt.nav) : ''}`;
  document.documentElement.lang = lang === 'zh' ? 'zh' : lang;
}
APP.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); go(g.dataset.go); return; }
  if (e.target.closest('[data-back]')) { e.preventDefault(); back(); }
});
function busy(btn, on, label) { if (!btn) return; if (on) { btn.dataset.l = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin" style="width:20px;height:20px;border-width:3px;margin:0"></span> ' + esc(label || t('loading')); } else { btn.disabled = false; if (btn.dataset.l) btn.innerHTML = btn.dataset.l; } }

/* ---------- Router ---------- */
const PUBLIC = ['login', 'register', 'forgot'];
const ROUTES = {};
S._navCount = 0;
function render() {
  cleanup();
  if (!S.authReady) return;
  S._navCount++;
  const parts = location.hash.replace(/^#\/?/, '').split('/').map(x => { try { return decodeURIComponent(x); } catch (_) { return x; } });
  const name = parts[0] || 'home';
  if (!S.user && !PUBLIC.includes(name)) { location.replace('#/login'); return; }
  if (S.user && PUBLIC.includes(name)) { location.replace('#/home'); return; }
  (ROUTES[name] || ROUTES.home).apply(null, parts.slice(1));
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', render);

/* ---------- Splash & auth ---------- */
function splash() {
  APP.innerHTML = `<div class="splash" role="img" aria-label="MYRIDERKU">${LOGO('').replace('<svg ', '<svg style="color:#fff;width:190px;height:122px" ')}<div class="logo-word"><span class="my">MY</span>RIDERKU</div><div class="tag">${esc(t('tagline'))}</div><div class="spin" aria-hidden="true"></div></div>`;
}
splash();
const splashMin = new Promise(r => setTimeout(r, 1300));
if (FB.ok) {
  FB.auth.onAuthStateChanged(async u => {
    const real = u && !u.isAnonymous ? u : null;
    const changed = (S.user && S.user.uid) !== (real && real.uid);
    S.user = real;
    if (changed) { stopWatchers(); loadUserScoped(); if (real) { S.session = null; refreshSession(); startWatchers(); } }
    if (!S.authReady) { await splashMin; S.authReady = true; }
    render();
  });
} else {
  splashMin.then(() => { S.authReady = true; render(); toast(t('errNoFb'), 6000); });
}
function refreshSession() {
  return call('getCustomerSession').then(s => { S.session = s || {}; S.sessionErr = ''; if (s && s.name && !S.profile.name) { S.profile.name = s.name; persist('profile'); } if (s && s.address && !S.profile.address) { S.profile.address = s.address; persist('profile'); } })
    .catch(e => { S.sessionErr = fbMsg(e); });
}
const displayName = () => S.profile.name || (S.user && S.user.displayName) || (S.session && S.session.name) || t('customer');

/* ---------- A–D: Log masuk, Daftar, Lupa kata laluan ---------- */
const ICON = { mail: '✉️', lock: '🔒', user: '👤', phone: '📞', gift: '🎟️' };
function fld(id, icon, type, ph, extra) {
  const pw = type === 'password';
  return `<label class="fld"><span class="ic" aria-hidden="true">${icon}</span><span class="sr">${esc(ph)}</span><input id="${id}" type="${type}" placeholder="${esc(ph)}" ${extra || ''}>${pw ? `<button type="button" class="eye" data-eye="${id}" aria-label="${esc(t('showPw'))}">👁</button>` : ''}</label>`;
}
function bindEyes() { $$('[data-eye]').forEach(b => b.onclick = () => { const i = $('#' + b.dataset.eye); i.type = i.type === 'password' ? 'text' : 'password'; }); }
const langPick = () => `<div class="center" style="margin-top:18px;position:relative;z-index:1">${['ms', 'en', 'zh', 'ta'].map(l => `<button type="button" class="lnk" data-lang="${l}" style="margin:0 6px;${l === lang ? 'color:var(--red);text-decoration:underline' : ''}">${{ ms: 'BM', en: 'EN', zh: '中文', ta: 'தமிழ்' }[l]}</button>`).join('')}</div>`;
function bindLang() { $$('[data-lang]').forEach(b => b.onclick = () => { lang = b.dataset.lang; LS.set('lang', lang); render(); }); }

ROUTES.login = function () {
  view(`<div class="auth"><div class="lg" style="color:var(--red)">${LOGO()}<div class="logo-word dark"><span class="my">MY</span>RIDERKU</div></div>
  <h2>${esc(t('welcome'))}<br>MYRIDERKU</h2>
  <form id="f" novalidate>
    ${fld('em', ICON.mail, 'email', t('email'), 'autocomplete="email" inputmode="email" required')}
    ${fld('pw', ICON.lock, 'password', t('password'), 'autocomplete="current-password" required')}
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><label class="chk" style="margin:0"><input type="checkbox" id="rem" checked>${esc(t('remember'))}</label><button type="button" class="lnk" data-go="forgot">${esc(t('forgot'))}</button></div>
    <div class="err" id="err" role="alert"></div>
    <button class="btn" id="go" type="submit">${esc(t('login'))}</button>
    <button type="button" class="btn out" style="margin-top:10px" data-go="register">${esc(t('register'))}</button>
    <div class="or">${esc(t('or'))}</div>
    <div class="social"><button type="button" id="gg" aria-label="Google"><svg viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg></button>
    <button type="button" id="ap" aria-label="Apple"><svg viewBox="0 0 24 24"><path d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.8-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8s2 .8 3.4.8c1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9-.1 0-2.6-1-2.6-4.1zM13.9 5c.7-.9 1.2-2 1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.2.1 2.3-.6 3.1-1.5z"/></svg></button></div>
  </form>${langPick()}</div>`, { raw: true });
  bindEyes(); bindLang();
  $('#f').onsubmit = async e => {
    e.preventDefault(); const em = $('#em').value.trim(), pw = $('#pw').value, er = $('#err'); er.textContent = '';
    if (!em || !pw) return er.textContent = t('errRequired'); if (!emailOk(em)) return er.textContent = t('errEmail');
    if (!FB.ok) return er.textContent = t('errNoFb');
    const b = $('#go'); busy(b, true);
    try { await FB.auth.setPersistence($('#rem').checked ? firebase.auth.Auth.Persistence.LOCAL : firebase.auth.Auth.Persistence.SESSION); await FB.auth.signInWithEmailAndPassword(em, pw); }
    catch (x) { er.textContent = fbMsg(x); busy(b, false); }
  };
  const social = async prov => { const er = $('#err'); er.textContent = ''; if (!FB.ok) return er.textContent = t('errNoFb'); try { await FB.auth.signInWithPopup(prov); } catch (x) { er.textContent = fbMsg(x); } };
  $('#gg').onclick = () => FB.ok ? social(new firebase.auth.GoogleAuthProvider()) : ($('#err').textContent = t('errNoFb'));
  $('#ap').onclick = () => FB.ok ? social(new firebase.auth.OAuthProvider('apple.com')) : ($('#err').textContent = t('errNoFb'));
};

ROUTES.register = function () {
  view(`<div class="auth"><button class="back" data-back aria-label="${esc(t('back'))}">←</button><div class="lg" style="color:var(--red);margin-top:0">${LOGO()}<div class="logo-word dark"><span class="my">MY</span>RIDERKU</div></div>
  <h2>${esc(t('register'))}</h2>
  <form id="f" novalidate>
    ${fld('nm', ICON.user, 'text', t('fullName'), 'autocomplete="name" maxlength="80" required')}
    ${fld('em', ICON.mail, 'email', t('email'), 'autocomplete="email" inputmode="email" required')}
    ${fld('ph', ICON.phone, 'tel', t('phone'), 'autocomplete="tel" inputmode="tel" maxlength="15" required')}
    ${fld('pw', ICON.lock, 'password', t('password'), 'autocomplete="new-password" minlength="8" required')}
    ${fld('pw2', ICON.lock, 'password', t('confirmPw'), 'autocomplete="new-password" required')}
    ${fld('rc', ICON.gift, 'text', t('refCode'), 'maxlength="20" autocapitalize="characters"')}
    <label class="chk"><input type="checkbox" id="ag"><span>${esc(t('agree'))}</span></label>
    <div class="err" id="err" role="alert"></div>
    <button class="btn" id="go" type="submit">${esc(t('signUp'))}</button>
  </form>${langPick()}</div>`, { raw: true });
  bindEyes(); bindLang();
  const pre = new URLSearchParams(location.search).get('ref'); if (pre) $('#rc').value = pre.slice(0, 20).toUpperCase();
  $('#f').onsubmit = async e => {
    e.preventDefault(); const er = $('#err'); er.textContent = '';
    const nm = $('#nm').value.trim().replace(/\s+/g, ' '), em = $('#em').value.trim(), ph = $('#ph').value.trim(), pw = $('#pw').value, pw2 = $('#pw2').value, rc = $('#rc').value.trim().toUpperCase();
    if (nm.length < 3 || !em || !ph || !pw) return er.textContent = t('errRequired');
    if (!emailOk(em)) return er.textContent = t('errEmail'); if (!phoneOk(ph)) return er.textContent = t('errPhone');
    if (pw.length < 8) return er.textContent = t('errPw'); if (pw !== pw2) return er.textContent = t('errPwMatch');
    if (!$('#ag').checked) return er.textContent = t('errAgree');
    if (rc && !/^[A-Z0-9]{4,20}$/.test(rc)) return er.textContent = t('e_ref');
    if (!FB.ok) return er.textContent = t('errNoFb');
    const b = $('#go'); busy(b, true);
    try {
      const cred = await FB.auth.createUserWithEmailAndPassword(em, pw);
      const u = cred.user; const key = u.uid.slice(0, 10) + '.';
      LS.set(key + 'profile', { name: nm, phone: normPhone(ph), agreedAt: Date.now() });
      if (rc) LS.set(key + 'pendingRef', { code: rc, at: Date.now() });
      S.profile = LS.get(key + 'profile', {});
      try { await u.updateProfile({ displayName: nm }); } catch (_) {}
      try { await u.sendEmailVerification(); } catch (_) {}
      if (rc) toast(t('refSaved'), 6000);
    } catch (x) { er.textContent = fbMsg(x); busy(b, false); }
  };
};

ROUTES.forgot = function () {
  view(`<div class="auth"><button class="back" data-back aria-label="${esc(t('back'))}">←</button><div class="lg" style="color:var(--red)">${LOGO()}</div>
  <h2>${esc(t('resetTitle'))}</h2><p class="mut center" style="position:relative;z-index:1">${esc(t('resetDesc'))}</p>
  <form id="f" novalidate>${fld('em', ICON.mail, 'email', t('email'), 'autocomplete="email" inputmode="email" required')}
  <div class="err" id="err" role="alert"></div><div id="ok" class="notice info hide"></div>
  <button class="btn" id="go" type="submit">${esc(t('resetSend'))}</button>
  <button type="button" class="btn out" style="margin-top:10px" data-go="login">${esc(t('backLogin'))}</button></form></div>`, { raw: true });
  $('#f').onsubmit = async e => {
    e.preventDefault(); const em = $('#em').value.trim(), er = $('#err'); er.textContent = '';
    if (!emailOk(em)) return er.textContent = t('errEmail'); if (!FB.ok) return er.textContent = t('errNoFb');
    const b = $('#go'); busy(b, true);
    try { await FB.auth.sendPasswordResetEmail(em); }
    catch (x) { if (!['auth/user-not-found', 'auth/invalid-email'].includes(x.code)) { er.textContent = fbMsg(x); busy(b, false); return; } }
    busy(b, false); $('#ok').textContent = t('resetSent'); $('#ok').classList.remove('hide');   // mesej sama walaupun e-mel tiada: elak pendedahan akaun
  };
};

/* ---------- E: Dashboard ---------- */
ROUTES.home = function () {
  const unread = S.notifs.some(n => !n.read);
  const active = S.orders.map(o => ({ o, st: (S.ostate[o.id] || {}).status })).find(x => x.st && !FINAL.includes(x.st));
  const needVerify = S.user && S.user.providerData.some(p => p.providerId === 'password') && !S.user.emailVerified;
  view(`<header class="hdr"><div class="row"><button class="ib" id="menu" aria-label="${esc(t('menuL'))}">☰</button><div class="brand"><b>MY</b>RIDERKU</div><button class="ib" data-go="notifs" aria-label="${esc(t('notif'))}" style="position:relative">🔔${unread ? '<span class="badge-dot"></span>' : ''}</button></div>
    <div class="greet">${esc(t('hello'))}<b>${esc(displayName())}</b></div>
    <form class="search" id="sf" role="search"><span aria-hidden="true">🔍</span><input id="q" placeholder="${esc(t('searchPh'))}" aria-label="${esc(t('searchPh'))}" enterkeyhint="search"></form><div style="height:18px"></div></header>
  <div class="pad" style="padding-top:0">
    <div class="tiles">
      <button class="tile" data-go="send/parcel"><span class="em">📦</span><b>${esc(t('svcSend'))}</b></button>
      <button class="tile" data-go="market"><span class="em">🏪</span><b>${esc(t('svcMarket'))}</b><small>${esc(t('svcMarketSub'))}</small></button>
      <button class="tile" data-go="market/cat/Makanan & Minuman"><span class="em">🍴</span><b>${esc(t('svcFood'))}</b></button>
      <button class="tile" data-go="send/other"><span class="em">🛵</span><b>${esc(t('svcRider'))}</b><small>${esc(t('svcRiderSub'))}</small></button>
    </div>
    <div class="quick">
      <button class="qk" data-go="promos"><span>🏷️</span>${esc(t('promo'))}</button><button class="qk" data-go="favs"><span>❤️</span>${esc(t('fav'))}</button>
      <button class="qk" data-go="orders"><span>🕘</span>${esc(t('history'))}</button><button class="qk" data-go="help"><span>🎧</span>${esc(t('help'))}</button>
    </div>
    ${active ? `<button class="card active-card ord" data-go="order/${esc(active.o.id)}"><span class="em">🛵</span><span class="tx"><b>${esc(t('activeOrder'))} #${esc(active.o.ref || '')}</b><span>${esc(statusLabel(active.st))} · ${esc(t('tapTrack'))}</span></span><span class="chev">›</span></button>` : ''}
    ${needVerify ? `<div class="notice">✉️ ${esc(t('verifyEmail'))} <button class="lnk redt" id="rv" style="font-weight:800">${esc(t('resend'))}</button></div>` : ''}
    ${S.sessionErr ? `<div class="notice">⚠️ ${esc(S.sessionErr)}</div>` : ''}
    <button class="banner" data-go="mentor"><span class="em">👥</span><span style="flex:1"><b>${esc(t('mentorProg'))}</b><span>${esc(t('mentorBanner'))}</span></span><span class="chev">›</span></button>
  </div>`, { nav: 'home' });
  $('#sf').onsubmit = e => { e.preventDefault(); const q = $('#q').value.trim(); go('market/q/' + encodeURIComponent(q)); };
  const rv = $('#rv'); if (rv) rv.onclick = async () => { try { await S.user.sendEmailVerification(); toast('✓'); } catch (x) { toast(fbMsg(x)); } };
  $('#menu').onclick = () => {
    const s = sheet(`<div class="list" style="box-shadow:none">${[['profile', '👤', 'profile'], ['orders', '🧾', 'myOrders'], ['language', '🌐', 'language'], ['help', '🎧', 'helpSupport'], ['notifs', '🔔', 'notif']].map(([r, i, k]) => `<button class="li" data-r="${r}"><span class="ic">${i}</span><span class="tx"><b>${esc(t(k))}</b></span><span class="chev">›</span></button>`).join('')}</div><button class="btn out" data-close>${esc(t('close'))}</button>`);
    s.el.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) { s.close(); go(b.dataset.r); } });
  };
};

/* ---------- F/J: Hantar Barang & Servis Rider ---------- */
const NOMI = 'https://nominatim.openstreetmap.org/';
const geoCache = new Map();
async function nomi(url) {
  if (geoCache.has(url)) return geoCache.get(url);
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 9000);
  try { const r = await fetch(url, { signal: ctl.signal, headers: { 'Accept-Language': lang === 'ms' ? 'ms,en' : lang } }); if (!r.ok) throw new Error('geo ' + r.status); const j = await r.json(); geoCache.set(url, j); return j; } finally { clearTimeout(tm); }
}
const shortAddr = j => { const a = (j && j.address) || {}; const parts = [a.house_number && a.road ? a.house_number + ' ' + a.road : a.road, a.neighbourhood || a.suburb || a.village || a.hamlet, a.town || a.city || a.county, a.state].filter(Boolean); return parts.join(', ') || (j && j.display_name) || ''; };
async function getRoute(a, b) {
  const q = `${a[1]},${a[0]};${b[1]},${b[0]}?overview=full&geometries=geojson`;
  for (const h of ['https://router.project-osrm.org/route/v1/driving/', 'https://routing.openstreetmap.de/routed-car/route/v1/driving/']) {
    try { const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 8000); const r = await fetch(h + q, { signal: ctl.signal }); clearTimeout(tm); const j = await r.json(); if (j.routes && j.routes[0]) return j.routes[0]; } catch (_) {}
  }
  return null;
}
async function wetAt(p) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(p.lat)}&longitude=${encodeURIComponent(p.lng)}&current=precipitation,rain,showers,weather_code&timezone=Asia%2FKuala_Lumpur`;
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 9000);
  try {
    const r = await fetch(url, { signal: ctl.signal, cache: 'no-store' }); if (!r.ok) throw new Error('weather'); const c = (await r.json()).current || {}, code = Number(c.weather_code);
    return Number(c.precipitation || 0) > 0 || Number(c.rain || 0) > 0 || Number(c.showers || 0) > 0 || [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code);
  } finally { clearTimeout(tm); }
}
async function computeTrip(onUpdate) {
  const d = S.draft; if (!validLL(d.pick) || !validLL(d.drop)) return;
  const key = [d.pick.lat, d.pick.lng, d.drop.lat, d.drop.lng].map(x => (+x).toFixed(5)).join(',');
  if (d.routeKey === key && d.km != null && d.rainState && d.rainState !== 'pending') return;
  d.routeKey = key; d.km = null; d.rainState = 'pending'; onUpdate();
  const [route, wet] = await Promise.all([
    getRoute([d.pick.lat, d.pick.lng], [d.drop.lat, d.drop.lng]),
    Promise.all([wetAt(d.pick), wetAt(d.drop)]).then(x => x.some(Boolean)).catch(() => null)
  ]);
  if (S.draft.routeKey !== key) return;
  const straight = hav([d.pick.lat, d.pick.lng], [d.drop.lat, d.drop.lng]);
  d.km = route ? route.distance / 1000 : straight * 1.3;   // sama seperti sandaran pelayan: garis lurus × 1.3
  d.km = Math.round(d.km * 10) / 10; if (d.km <= 0) d.km = 0.1;
  d.routeSrc = route ? 'osrm' : 'est';
  d.rain = wet === true; d.rainState = wet === null ? 'err' : wet ? 'yes' : 'no';
  saveDraft(); onUpdate();
}
ROUTES.send = function (svc) {
  const d = S.draft; if (svc && ITEMS[svc]) { d.item = svc; saveDraft(); }
  const locBtn = (k, icon, label) => { const p = d[k]; return `<button class="loc" data-loc="${k}"><span class="pin" aria-hidden="true">${icon}</span><span class="tx"><b>${esc(label)}</b><span>${p ? esc(p.addr) : esc(t('setLoc'))}</span></span><span class="chev">›</span></button>`; };
  view(hdr(svc === 'other' ? t('svcRider') : t('svcSend')) + `<div class="pad">
    ${locBtn('pick', '📍', t('pickup'))}${locBtn('drop', '🏁', t('dest'))}
    <label class="l" for="it">${esc(t('itemType'))}</label><div class="fld"><span class="ic">📦</span><select id="it">${Object.entries(ITEMS).map(([k, v]) => `<option value="${k}" ${d.item === k ? 'selected' : ''}>${esc(t(v[0]))}</option>`).join('')}</select></div>
    <label class="l" for="wt">${esc(t('weight'))}</label><div class="fld"><span class="ic">⚖️</span><select id="wt">${['w5', 'w10', 'w20'].map(k => `<option value="${k}" ${d.weight === k ? 'selected' : ''}>${esc(t(k))}</option>`).join('')}</select></div>
    <label class="l">${esc(t('vehicle'))}</label><div class="seg" id="vh"><button type="button" data-v="Motor" class="${d.vehicle === 'Motor' ? 'on' : ''}">🏍️ ${esc(t('motor'))}</button><button type="button" data-v="Kereta" class="${d.vehicle === 'Kereta' ? 'on' : ''}">🚗 ${esc(t('car'))} (+${rm(FARE.car)})</button></div>
    <div id="ieBox" class="${BUY_ITEMS.includes(d.item) ? '' : 'hide'}"><label class="l" for="ie">${esc(t('itemEst'))}</label><div class="fld"><span class="ic">💵</span><input id="ie" type="number" inputmode="decimal" min="0" max="2000" step="0.5" value="${esc(d.itemEst)}"></div></div>
    <label class="l" for="rv">${esc(t('receiver'))}</label><div class="fld"><span class="ic">👤</span><input id="rv" maxlength="100" value="${esc(d.recv)}"></div>
    <label class="l" for="nt">${esc(t('noteRider'))}</label><div class="fld"><textarea id="nt" maxlength="400" placeholder="${esc(t('notePh'))}">${esc(d.note)}</textarea></div>
    <div class="card" id="fare"></div>
    <div class="err" id="err" role="alert"></div>
    <button class="btn" id="go">${esc(t('bookNow'))}</button></div>`);
  const drawFare = () => {
    const el = $('#fare'); if (!el) return; const gb = $('#go'); if (gb) gb.disabled = validLL(d.pick) && validLL(d.drop) && (d.km == null || d.rainState === 'pending');
    if (!validLL(d.pick) || !validLL(d.drop)) { el.innerHTML = `<div class="mut">${esc(t('chooseBoth'))}</div>`; return; }
    if (d.km == null) { el.innerHTML = `<div class="row2"><span>${esc(t('distance'))}</span><b>${esc(t('calculating'))}</b></div>`; return; }
    const f = fareOf(d), rs = { yes: '🌧️ ' + t('rainYes'), no: '☀️ ' + t('rainNo'), err: '⚠️ ' + t('rainErr'), pending: '⏳ ' + t('calculating') }[d.rainState] || '';
    el.innerHTML = `<div class="row2"><span>${esc(t('distance'))}</span><b>${f.km.toFixed(1)} km</b></div><div class="row2"><span>${esc(t('rainCheck'))}</span><span class="small">${esc(rs)}</span></div><div class="total"><span>${esc(t('fareEst'))}</span><b>${rm(f.total)}</b></div>`;
  };
  drawFare(); computeTrip(drawFare);
  $$('[data-loc]').forEach(b => b.onclick = () => openPicker(b.dataset.loc, p => { d[b.dataset.loc] = p; d.pendingId = ''; saveDraft(); render(); }));
  $('#it').onchange = e => { d.item = e.target.value; $('#ieBox').classList.toggle('hide', !BUY_ITEMS.includes(d.item)); saveDraft(); };
  $('#wt').onchange = e => { d.weight = e.target.value; saveDraft(); };
  $('#vh').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; d.vehicle = b.dataset.v; $$('#vh button').forEach(x => x.classList.toggle('on', x === b)); saveDraft(); drawFare(); };
  ['ie', 'rv', 'nt'].forEach(id => $('#' + id).oninput = e => { d[{ ie: 'itemEst', rv: 'recv', nt: 'note' }[id]] = e.target.value; saveDraft(); });
  $('#go').onclick = () => {
    const er = $('#err'); er.textContent = '';
    if (!validLL(d.pick) || !validLL(d.drop)) return er.textContent = t('chooseBoth');
    if (!d.pick.addr || !d.drop.addr) return er.textContent = t('errRequired');
    if (d.km == null || d.rainState === 'pending') return er.textContent = t('calculating');
    if (d.km > 250) return er.textContent = 'Jarak melebihi had perkhidmatan (250 KM).';
    if (d.itemEst !== '' && !(+d.itemEst >= 0 && +d.itemEst <= 2000)) return er.textContent = t('e_itemEst');
    go('review');
  };
};

/* Pemilih lokasi: peta + carian + GPS */
function openPicker(kind, done) {
  const d = S.draft, cur = d[kind], last = LS.get('lastGeo', null);
  const start = cur ? [cur.lat, cur.lng] : last ? [last.lat, last.lng] : [6.1254, 102.2381];
  const el = document.createElement('div'); el.className = 'picker';
  el.innerHTML = hdr(t('pickTitle')).replace('data-back', 'data-x') + `
    <div class="pad" style="padding-bottom:6px"><div class="fld" style="margin:0"><span class="ic">🔍</span><input id="ps" placeholder="${esc(t('searchAddr'))}" enterkeyhint="search"></div><div class="sugg" id="pg"></div></div>
    <div class="map" id="pm"><div class="center-pin" aria-hidden="true">${kind === 'pick' ? '📍' : '🏁'}</div></div>
    <div class="foot"><button class="btn soft sm" id="pgps" style="width:100%;margin-bottom:8px">🎯 ${esc(t('useMyLoc'))}</button>
      <label class="sr" for="pa">${esc(t('addrDetail'))}</label><div class="fld"><span class="ic">🏠</span><input id="pa" maxlength="200" placeholder="${esc(t('addrDetail'))}" value="${esc(cur ? cur.addr : '')}"></div>
      <div class="err" id="perr"></div><button class="btn" id="pok">${esc(t('confirmLoc'))}</button></div>`;
  document.body.appendChild(el);
  let closed = false, rt = null;
  const close = () => { closed = true; clearTimeout(rt); try { map && map.remove(); } catch (_) {} el.remove(); };
  onCleanup(close);
  el.querySelector('[data-x]').onclick = close;
  if (!window.L) { el.querySelector('#perr').textContent = t('e_map'); }
  const map = window.L ? L.map(el.querySelector('#pm'), { zoomControl: true }).setView(start, cur ? 17 : 14) : null;
  if (map) L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
  let typed = !!cur, seq = 0;
  const pa = el.querySelector('#pa'); pa.oninput = () => { typed = true; };
  const rev = async () => {
    if (!map || closed) return; const c = map.getCenter(), my = ++seq;
    try { const j = await nomi(`${NOMI}reverse?format=jsonv2&zoom=18&lat=${c.lat.toFixed(6)}&lon=${c.lng.toFixed(6)}`); if (my === seq && !typed) pa.value = shortAddr(j); } catch (_) {}
  };
  if (map) map.on('moveend', () => { clearTimeout(rt); rt = setTimeout(rev, 600); });
  if (map && !cur) rt = setTimeout(rev, 300);
  setTimeout(() => { if (map && map._container && map._container.isConnected) map.invalidateSize(); }, 120);
  // cadangan: alamat tersimpan + carian
  const pg = el.querySelector('#pg');
  const showSaved = () => { pg.innerHTML = S.addresses.map((a, i) => `<button data-sa="${i}">⭐ <b>${esc(a.label)}</b> · ${esc(a.addr)}</button>`).join(''); };
  showSaved();
  let st = null;
  el.querySelector('#ps').oninput = e => {
    const q = e.target.value.trim(); clearTimeout(st); if (q.length < 3) { showSaved(); return; }
    st = setTimeout(async () => {
      try { const j = await nomi(`${NOMI}search?format=jsonv2&limit=6&countrycodes=my&addressdetails=1&q=${encodeURIComponent(q)}`); pg.innerHTML = (j || []).map((r, i) => `<button data-r="${i}">📍 ${esc(r.display_name)}</button>`).join('') || `<div class="mut small" style="padding:8px">—</div>`; pg._r = j; }
      catch (_) { pg.innerHTML = `<div class="err">${esc(t('loadFail'))}</div>`; }
    }, 600);
  };
  pg.onclick = e => {
    const r = e.target.closest('[data-r]'), s = e.target.closest('[data-sa]');
    if (r && pg._r) { const x = pg._r[+r.dataset.r]; typed = true; pa.value = shortAddr(x) || x.display_name; map && map.setView([+x.lat, +x.lon], 17); pg.innerHTML = ''; }
    if (s) { const a = S.addresses[+s.dataset.sa]; typed = true; pa.value = a.addr; map && map.setView([a.lat, a.lng], 17); }
  };
  el.querySelector('#pgps').onclick = () => {
    const er = el.querySelector('#perr'); er.textContent = '';
    if (!navigator.geolocation) { er.textContent = t('gpsFail'); return; }
    navigator.geolocation.getCurrentPosition(p => { const ll = [p.coords.latitude, p.coords.longitude]; LS.set('lastGeo', { lat: ll[0], lng: ll[1], at: Date.now() }); typed = false; map && map.setView(ll, 17); },
      () => { er.textContent = t('gpsFail'); }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
  };
  el.querySelector('#pok').onclick = () => {
    const er = el.querySelector('#perr'); if (!map) return;
    const c = map.getCenter(), addr = pa.value.trim().slice(0, 200);
    if (addr.length < 4) { er.textContent = t('addrDetail'); return; }
    const p = { lat: +c.lat.toFixed(6), lng: +c.lng.toFixed(6), addr };
    close(); done(p);
  };
}

/* ---------- M: Semak pesanan ---------- */
const PAY = {
  cash: { k: 'cod', sub: 'codSub', ic: '💵', on: true },
  online: { k: 'manual', sub: 'manualSub', ic: '🏦', on: true },
  fpx: { k: 'fpx', sub: 'notActive', ic: '🔷', on: false },
  qrpay: { k: 'qrpay', sub: 'notActive', ic: '🔳', on: false },
  ewallet: { k: 'ewallet', sub: 'ewalletSub', ic: '👛', on: false }
};
function needDraft() { const d = S.draft; if (!validLL(d.pick) || !validLL(d.drop) || d.km == null) { go('send'); return false; } return true; }
function fareRows(d) {
  const f = fareOf(d);
  return `<div class="row2"><span>${esc(t('distance'))}</span><b>${f.km.toFixed(1)} km</b></div>
    <div class="row2"><span>${esc(t('baseFare'))}</span><b>${rm(f.base)}</b></div>
    ${f.extra ? `<div class="row2"><span>${esc(t('extraKm'))} (${(f.km - FARE.baseKm).toFixed(1)} km)</span><b>${rm(f.extra)}</b></div>` : ''}
    ${f.car ? `<div class="row2"><span>${esc(t('carFee'))}</span><b>${rm(f.car)}</b></div>` : ''}
    ${f.rain ? `<div class="row2"><span>${esc(t('rainFee'))}</span><b>${rm(f.rain)}</b></div>` : ''}
    <div class="total"><span>${esc(t('total'))}</span><b>${rm(f.total)}</b></div>`;
}
ROUTES.review = function () {
  if (!needDraft()) return; const d = S.draft, p = PAY[d.pay] || PAY.cash;
  view(hdr(t('review')) + `<div class="pad">
    <div class="card"><div class="h2">${esc(t('summary'))}</div>
      <div class="row2"><span>📍 ${esc(t('pickup'))}</span></div><div class="mut" style="margin:-4px 0 8px 24px">${esc(d.pick.addr)}</div>
      <div class="row2"><span>🏁 ${esc(t('dest'))}</span></div><div class="mut" style="margin:-4px 0 8px 24px">${esc(d.drop.addr)}</div>
      <div class="row2"><span>${esc(t('service'))}</span><b>${esc(t(ITEMS[d.item][0]))}</b></div>
      <div class="row2"><span>${esc(t('weight'))}</span><b>${esc(t(d.weight))}</b></div>
      <div class="row2"><span>${esc(t('vehicle'))}</span><b>${esc(d.vehicle === 'Kereta' ? t('car') : t('motor'))}</b></div>
      ${fareRows(d)}
      <p class="mut small" style="margin:8px 0 0">${esc(t('serverPriceNote'))}</p></div>
    <div class="card"><div class="h2">${esc(t('payMethod'))}<button data-go="pay">${esc(t('change'))}</button></div>
      <div class="pm on" style="margin:0"><span class="lg2">${p.ic}</span><span class="tx"><b>${esc(t(p.k))}</b><span>${esc(t(p.sub))}</span></span></div></div>
    <div class="card flat"><div class="row2"><span>💝 ${esc(t('tip'))}</span><span class="pill gry">—</span></div><div class="mut small">${esc(t('tipSoon'))}</div></div>
    <button class="btn" data-go="pay">${esc(t('confirmPay'))}</button></div>`);
};

/* ---------- N: Pembayaran ---------- */
ROUTES.pay = function () {
  if (!needDraft()) return; const d = S.draft, f = fareOf(d);
  if (!PAY[d.pay] || !PAY[d.pay].on) d.pay = 'cash';
  const row = (k, p) => `<button class="pm ${d.pay === k ? 'on' : ''}" data-p="${k}" ${p.on ? '' : 'disabled aria-disabled="true"'}><span class="lg2">${p.ic}</span><span class="tx"><b>${esc(t(p.k))}</b><span>${esc(p.on ? t(p.sub) : t('notActive'))}</span></span><span class="rd"></span></button>`;
  view(hdr(t('payment')) + `<div class="pad">
    <div class="card center" style="background:var(--gold-l)"><div class="mut" style="color:#6B5320;font-weight:700">${esc(t('amountDue'))}</div><div style="font-size:34px;font-weight:900;color:var(--red)">${rm(f.total)}</div><div class="mut small">${esc(t('serverPriceNote'))}</div></div>
    <div id="pms">${['fpx', 'qrpay', 'ewallet', 'cash', 'online'].map(k => row(k, PAY[k])).join('')}</div>
    <div class="err" id="err" role="alert"></div>
    <button class="btn" id="go">${esc(t('payNow'))}</button>
    <p class="center mut small">🔒 ${esc(t('paySecure'))}</p></div>`);
  $('#pms').onclick = e => { const b = e.target.closest('[data-p]'); if (!b || b.disabled) return; d.pay = b.dataset.p; saveDraft(); $$('#pms .pm').forEach(x => x.classList.toggle('on', x === b)); };
  $('#go').onclick = () => submitOrder($('#go'), $('#err'));
};
async function submitOrder(btn, er) {
  const d = S.draft; er.textContent = '';
  const name = (S.profile.name || (S.user && S.user.displayName) || '').trim(), phone = normPhone(S.profile.phone);
  if (name.length < 3 || !phoneOk(phone)) { er.innerHTML = esc(t('errPhone')) + ` <button class="lnk redt" data-go="account" style="font-weight:800">${esc(t('account'))} ›</button>`; return; }
  if (!PAY[d.pay] || !PAY[d.pay].on) { er.textContent = t('notActive'); return; }
  if (!FB.ok) { er.textContent = t('errNoFb'); return; }
  if (!navigator.onLine) { er.textContent = t('offline'); return; }
  if (btn.disabled) return;
  try { const lt = LS.get(scoped('lastSend'), 0), w = 30000 - (Date.now() - lt); if (w > 0) { er.textContent = t('waitSec').replace('{n}', Math.ceil(w / 1000)); return; } } catch (_) {}
  if (!d.pendingId) { d.pendingId = newId(); saveDraft(); }
  const id = d.pendingId, ref = 'RKB-' + id.slice(0, 4).toUpperCase(), buy = BUY_ITEMS.includes(d.item) && d.pay === 'cash';
  const itemEst = buy ? Math.max(0, r2(+d.itemEst || 0)) : 0, minCash = Math.max(0, +(CFG.walletMinCash || 0));
  const notes = ('[Berat ' + (I18N.ms[d.weight] || d.weight) + '] ' + (d.note || '')).trim().slice(0, 600);
  const order = { ref, service: ITEMS[d.item][1], vehicle: d.vehicle, pick: { lat: d.pick.lat, lng: d.pick.lng, addr: d.pick.addr.slice(0, 200) }, drop: { lat: d.drop.lat, lng: d.drop.lng, addr: d.drop.addr.slice(0, 200) },
    notes, name: name.slice(0, 60), km: Math.round(d.km * 10) / 10, rain: d.rain === true, pay: d.pay, itemEst, need: d.pay === 'cash' ? r2(minCash + itemEst) : 0 };
  const contact = { phone, phoneKey: phone.replace(/\D/g, '').slice(-10) }; if (d.recv.trim()) contact.recv = d.recv.trim().slice(0, 100);
  busy(btn, true, t('sending'));
  try {
    const res = await call('createCustomerOrder', { orderId: id, order, contact });
    if (!res || !Number.isFinite(Number(res.price))) throw new Error(t('e_price'));
    const oid = res.orderId || id;
    S.orders = [{ id: oid, ref: res.ref || ref, at: Date.now(), svc: d.item }].concat(S.orders.filter(o => o.id !== oid)).slice(0, 100); persist('orders');
    S.ostate[oid] = { status: res.status || 'baru' }; persist('ostate');
    LS.set(scoped('lastSend'), Date.now());
    addNotif(oid, '✅ ' + t('orderOk') + ' #' + (res.ref || ref) + ' · ' + rm(res.price)); SND.play('confirm');
    const keep = { item: d.item, vehicle: d.vehicle, pay: d.pay }; S.draft = Object.assign(freshDraft(), keep); saveDraft();
    watchOrder(oid); go('order/' + oid);
  } catch (x) {
    // tindak balas mungkin hilang selepas pesanan tersimpan: semak dahulu sebelum lapor gagal
    try { const sn = await FB.db.ref('orders/' + id + '/status').once('value'); if (sn.exists()) { S.orders = [{ id, ref, at: Date.now(), svc: d.item }].concat(S.orders.filter(o => o.id !== id)); persist('orders'); S.draft = freshDraft(); saveDraft(); watchOrder(id); go('order/' + id); return; } } catch (_) {}
    busy(btn, false);
    const kb = Number(x && x.details && x.details.kmBaru);
    if (kb > 0) { d.km = kb; d.routeSrc = 'osrm'; saveDraft(); ROUTES.pay(); $('#err').textContent = x.message; return; }   // jarak jalan dikemas kini server
    er.textContent = t('orderFail') + ': ' + fbMsg(x);
  }
}

/* ---------- K/L/O/Q: Radar, tracking masa nyata, selesai & penilaian ---------- */
function statusLabel(st) { return { baru: t('searching'), semakan_admin: t('underReview'), diterima: t('stToPickup'), diambil: t('stDelivering'), selesai: t('stDone'), batal: t('cancelled') }[st] || st || '—'; }
const pinIcon = c => L.divIcon({ className: '', html: `<div class="mk-pin" style="background:${c}"></div>`, iconSize: [30, 30], iconAnchor: [15, 30] });
const riderIcon = () => L.divIcon({ className: '', html: '<div class="mk-rider">🛵</div>', iconSize: [42, 42], iconAnchor: [21, 21] });
ROUTES.order = function (id) {
  if (!/^[A-Za-z0-9_-]{6,100}$/.test(String(id || ''))) { go('orders'); return; }
  let o = null, mode = null, map = null, pm = null, dm = null, rmk = null, line = null, plan = null, lastRoute = 0, lastRiderLL = null, eta = null, stars = 0;
  const muteBtn = () => `<button class="ib" id="mute" aria-label="${esc(t('sound'))}">${S.muted ? '🔕' : '🔔'}</button>`;
  view(hdr(t('trackOrder'), { right: muteBtn() }) + `<div id="ob" class="pad"><div class="empty"><span class="spin" style="margin:10px auto"></span>${esc(t('loading'))}</div></div>`);
  const bindMute = () => { const m = $('#mute'); if (m) m.onclick = () => { S.muted = !S.muted; LS.set('muted', S.muted); SND.unlock(); m.textContent = S.muted ? '🔕' : '🔔'; toast(t('sound') + ': ' + (S.muted ? t('soundOff') : t('soundOn'))); }; };
  bindMute();
  if (!FB.ok) { $('#ob').innerHTML = `<div class="notice">${esc(t('errNoFb'))}</div>`; return; }
  const ref = FB.db.ref('orders/' + id);
  const cb = s => { o = s.val(); paint(); };
  ref.on('value', cb, e => { $('#ob').innerHTML = `<div class="notice">⚠️ ${esc(t('loadFail'))} (${esc(e.code || e.message)})</div>`; });
  onCleanup(() => { ref.off('value', cb); if (map) { try { map.remove(); } catch (_) {} } });
  function modeOf(o) { if (!o) return 'none'; if (o.status === 'baru') return 'radar'; if (o.status === 'semakan_admin') return 'review'; if (o.status === 'diterima' || o.status === 'diambil') return 'track'; if (o.status === 'selesai') return 'done'; if (o.status === 'batal') return 'cancel'; return 'other'; }
  let sig = '';
  function paint() {
    const m = modeOf(o), sg = m + '|' + !!(o && o.rating && o.rating.stars) + '|' + !!(o && o.conf && o.conf.v);
    if (m === mode && m === 'done' && sg !== sig) { sig = sg; full(); return; } // penilaian / pengesahan terima berjaya → lukis semula
    sig = sg;
    if (m !== mode && o && o.status) { const sr = document.getElementById('srs'); if (sr) sr.textContent = t('statusNow').replace('{s}', statusLabel(o.status)); }
    if (m !== mode) { if (map) { try { map.remove(); } catch (_) {} map = null; rmk = null; line = null; plan = null; } mode = m; full(); }
    else if (m === 'track') updateTrack();
  }
  function summary() {
    return `<div class="card"><div class="h2">#${esc(o.ref || id)}<span class="pill ${o.status === 'selesai' ? 'ok' : o.status === 'batal' ? 'red' : 'warn'}">${esc(statusLabel(o.status))}</span></div>
      <div class="row2"><span>📍</span><span class="small" style="text-align:right">${esc(o.pick && o.pick.addr)}</span></div>
      <div class="row2"><span>🏁</span><span class="small" style="text-align:right">${esc(o.drop && o.drop.addr)}</span></div>
      <div class="row2"><span>${esc(t('service'))}</span><b>${esc(o.service || '')}</b></div>
      <div class="row2"><span>${esc(t('distance'))}</span><b>${(+o.km || 0).toFixed(1)} km</b></div>
      <div class="row2"><span>${esc(t('payMethod'))}</span><b>${esc(o.pay === 'online' ? t('manual') : t('cod'))}</b></div>
      <div class="total"><span>${esc(t('total'))}</span><b>${rm(o.price)}</b></div></div>`;
  }
  function full() {
    const box = $('#ob'); if (!box) return;
    if (mode === 'none') { box.innerHTML = `<div class="empty"><span class="em">🔎</span>${esc(t('orderNotFound'))}</div><button class="btn out" data-go="orders">${esc(t('myOrders'))}</button>`; return; }
    if (mode === 'radar' || mode === 'review') {
      const blips = mode === 'radar' ? [[22, 30], [70, 24], [62, 72], [30, 66]].map(([x, y], i) => `<span class="blip" style="left:${x}%;top:${y}%;animation-delay:${i * 0.6}s"></span>`).join('') : '';
      box.innerHTML = `<div class="radar-wrap"><div class="radar" role="img" aria-label="${esc(t('searching'))}">${mode === 'radar' ? '<div class="sweep"></div><div class="wave"></div><div class="wave w2"></div><div class="wave w3"></div>' : ''}${blips}<div class="core">🛵</div></div>
        <h2 style="margin:22px 0 4px">${esc(mode === 'radar' ? t('searching') : t('summary'))}</h2><p class="mut center" style="margin:0 0 14px">${esc(mode === 'radar' ? t('searchingSub') : t('underReview'))}</p></div>
        ${summary()}<div class="err" id="err" role="alert"></div>${o.status === 'baru' ? `<button class="btn soft" id="cx">${esc(t('cancelOrder'))}</button>` : ''}`;
      const cx = $('#cx'); if (cx) cx.onclick = async () => {
        if (!(await confirmBox(t('cancelQ')))) return; busy(cx, true);
        try { await call('customerCancelOrder', { orderId: id }); toast(t('cancelled')); }
        catch (x) { busy(cx, false); $('#err').textContent = t('cancelFail') + ' (' + fbMsg(x) + ')'; }
      };
      return;
    }
    if (mode === 'track') {
      box.innerHTML = `<div class="card"><div class="rider"><span class="av">🧑‍✈️</span><span class="tx"><span class="pill ok">${esc(t('riderFound'))}</span><b id="rn"></b><span class="mut small" id="rp"></span></span><span id="rc" style="display:flex;gap:8px"></span></div></div>
        <div class="card"><ul class="tl" id="tl"></ul></div>
        <div class="card" style="padding:8px"><div class="map tall" id="tmap" role="region" aria-label="${esc(t('mapLabel'))}"></div><div class="mut small" id="gps" style="padding:8px 6px 2px"></div></div>
        ${summary()}<div id="payc"></div>`;
      initMap(); updateTrack(); return;
    }
    if (mode === 'done') {
      const rated = o.rating && o.rating.stars;
      box.innerHTML = `<div class="center" style="padding:10px 0 6px"><div class="bigok">✓</div><h2 style="margin:8px 0 2px">${esc(t('completed'))}</h2><p class="mut" style="margin:0">${esc(t('thanks'))}</p></div>
        <div class="card center" id="rate"><div class="h2" style="justify-content:center">${esc(t('rateRider'))}</div>
          ${rated ? `<div class="stars">${[1, 2, 3, 4, 5].map(i => `<span style="font-size:34px;color:${i <= o.rating.stars ? 'var(--gold)' : '#DDD'}">★</span>`).join('')}</div><p class="okt">${esc(t('ratingSent'))}</p>`
            : `<div class="stars" id="st">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-s="${i}" aria-pressed="false" aria-label="${esc(t('starN').replace('{n}', i))}">★</button>`).join('')}</div>
          <div class="fld"><textarea id="rcm" maxlength="140" placeholder="${esc(t('writeReview'))}"></textarea></div><div class="err" id="rerr"></div><button class="btn" id="rs" disabled>${esc(t('sendRating'))}</button>`}</div>
        ${(o.conf && o.conf.v) ? '' : `<button class="btn out" id="cr" style="margin-bottom:12px">✅ ${esc(t('confirmRecv'))}</button>`}
        ${summary()}<div id="payc"></div><button class="btn soft" data-go="send">${esc(t('bookNow'))}</button>`;
      const stEl = $('#st'); if (stEl) stEl.onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; stars = +b.dataset.s; $$('#st button').forEach(x => { x.classList.toggle('on', +x.dataset.s <= stars); x.setAttribute('aria-pressed', String(+x.dataset.s <= stars)); }); $('#rs').disabled = false; };
      const rs = $('#rs'); if (rs) rs.onclick = async () => {
        if (!stars) return; busy(rs, true);
        const r = { stars, t: Date.now() }, c = $('#rcm').value.trim().slice(0, 140); if (c) r.c = c;
        try { await FB.db.ref('orders/' + id + '/rating').set(r); toast(t('ratingSent')); }   // laluan & bentuk sama seperti customer-track.html LIVE
        catch (x) { busy(rs, false); $('#rerr').textContent = t('ratingFail') + ' (' + fbMsg(x) + ')'; }
      };
      const cr = $('#cr'); if (cr) cr.onclick = async () => { busy(cr, true); try { await call('customerConfirmReceipt', { orderId: id, value: 'ok', message: '' }); toast('✓'); cr.remove(); } catch (x) { busy(cr, false); toast(fbMsg(x), 5000); } };
      drawPay(); return;
    }
    if (mode === 'cancel') { box.innerHTML = `<div class="empty"><span class="em">✖️</span><b>${esc(t('cancelled'))}</b></div>${summary()}<button class="btn" data-go="send">${esc(t('bookNow'))}</button>`; return; }
    box.innerHTML = summary();
  }
  function drawPay() {
    const b = $('#payc'); if (!b) return;
    if (o.pay !== 'online' || !(o.status === 'diambil' || o.status === 'selesai')) { b.innerHTML = ''; return; }
    const show = v => {
      const okQr = v && typeof v.qr === 'string' && /^(https:\/\/res\.cloudinary\.com\/|data:image\/(png|jpe?g|webp);base64,)/.test(v.qr);
      b.innerHTML = `<div class="card"><div class="h2">🏦 ${esc(t('manual'))} · ${rm(o.price)}</div>${v && (v.acc || okQr) ? `${v.bank ? `<div>${esc(v.bank)}</div>` : ''}${v.acc ? `<div>${esc(t('accNo'))}: <b>${esc(v.acc)}</b></div>` : ''}${v.name ? `<div>${esc(v.name)}</div>` : ''}${okQr ? `<img alt="QR" src="${esc(v.qr)}" style="display:block;max-width:220px;width:100%;margin:10px auto 0;border-radius:12px">` : ''}` : `<div class="mut">Rider akan memberi butiran bayaran.</div>`}</div>`;
    };
    if (S.pubCfg) show(S.pubCfg.payment); else FB.db.ref('publicConfig/payment').once('value').then(s => { S.pubCfg = { payment: s.val() }; show(s.val()); }).catch(() => show(null));
  }
  function initMap() {
    if (!window.L || !$('#tmap')) return;
    map = L.map('tmap', { zoomControl: true }); L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
    const pts = [];
    if (validLL(o.pick)) { pm = L.marker([o.pick.lat, o.pick.lng], { icon: pinIcon('#1FA45B'), title: t('pickup') }).addTo(map).bindPopup(t('pickup')); pts.push(pm.getLatLng()); }
    if (validLL(o.drop)) { dm = L.marker([o.drop.lat, o.drop.lng], { icon: pinIcon('#C8102E'), title: t('dest') }).addTo(map).bindPopup(t('dest')); pts.push(dm.getLatLng()); }
    if (pts.length) map.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 16, animate: false }); else map.setView([6.1254, 102.2381], 13);
    if (validLL(o.pick) && validLL(o.drop)) getRoute([o.pick.lat, o.pick.lng], [o.drop.lat, o.drop.lng]).then(r => { if (r && map) plan = L.geoJSON(r.geometry, { style: { color: '#9a9a9a', weight: 4, dashArray: '6 8', opacity: .8 } }).addTo(map); });
    const mref = map; setTimeout(() => { if (map === mref && map && map._container.isConnected) map.invalidateSize(); }, 150);
  }
  function updateTrack() {
    if (!$('#tl')) return;
    $('#rn').textContent = o.riderName || 'Rider';
    $('#rp').textContent = [o.vehicle, o.riderPlate].filter(Boolean).join(' · ');
    const tel = telIntl(o.riderPhone);
    $('#rc').innerHTML = tel ? `<a class="circ red" href="tel:+${esc(tel)}" aria-label="${esc(t('call'))}">📞</a><a class="circ grn" href="https://wa.me/${esc(tel)}?text=${encodeURIComponent('Salam, pesanan MYRIDERKU #' + (o.ref || ''))}" target="_blank" rel="noopener" aria-label="WhatsApp">💬</a>` : '';
    const st = o.status, tt = o.t || {}, picked = st === 'diambil' || st === 'selesai';
    const steps = [
      [t('stAccepted'), true, tt.diterima],
      [t('stToPickup'), !!o.arrivedAt || picked, null, st === 'diterima' && !o.arrivedAt],
      [t('stAtPickup'), !!o.arrivedAt || picked, o.arrivedAt, st === 'diterima' && !!o.arrivedAt],
      [t('stPicked'), picked, tt.diambil],
      [t('stDelivering'), !!o.arrivedDropAt || st === 'selesai', null, st === 'diambil' && !o.arrivedDropAt],
      [t('stAtDrop'), !!o.arrivedDropAt, o.arrivedDropAt, st === 'diambil' && !!o.arrivedDropAt],
      [t('stDone'), st === 'selesai', tt.selesai]
    ];
    $('#tl').innerHTML = steps.map(([lb, dn, ts, now]) => `<li class="${now ? 'now' : dn ? 'done' : ''}"><span class="dot">${dn && !now ? '✓' : ''}</span><span class="tx"><b>${esc(lb)}</b>${ts ? `<span>${esc(hm(ts))}</span>` : ''}</span></li>`).join('');
    // Lokasi LIVE: hanya daripada riderLoc yang ditulis oleh Rider App. Tiada simulasi.
    const loc = o.riderLoc, gpsEl = $('#gps');
    if (loc && validLL(loc) && map) {
      const ll = [+loc.lat, +loc.lng], age = Date.now() - (+loc.t || 0), fresh = age >= 0 && age <= 90000;
      if (!rmk) { rmk = L.marker(ll, { icon: riderIcon(), zIndexOffset: 900, title: 'Rider', keyboard: false }).addTo(map); const b = [ll]; if (pm && st === 'diterima') b.push(pm.getLatLng()); if (dm) b.push(dm.getLatLng()); map.fitBounds(L.latLngBounds(b), { padding: [40, 40], maxZoom: 16, animate: false }); }
      else glide(rmk, ll);
      const target = st === 'diterima' ? o.pick : o.drop;
      const moved = !lastRiderLL || hav(lastRiderLL, ll) > 0.08;
      if (validLL(target) && (moved && Date.now() - lastRoute > 25000)) {
        lastRoute = Date.now(); lastRiderLL = ll;
        getRoute(ll, [target.lat, target.lng]).then(r => {
          if (!map || !r) return; if (line) map.removeLayer(line);
          line = L.geoJSON(r.geometry, { style: { color: '#C8102E', weight: 5, opacity: .9 } }).addTo(map); eta = Math.max(1, Math.round(r.duration / 60)); gpsLine();
        });
      }
      const gpsLine = () => { if (gpsEl) gpsEl.innerHTML = `${fresh ? '🟢 ' + esc(t('gpsFresh')) : '🟠 ' + esc(t('gpsStale'))} · ${esc(hm(loc.t))}${loc.spd != null ? ' · ' + esc(loc.spd) + ' km/j' : ''}${eta ? ` · <b>${esc(t('eta'))}: ~${eta} min</b>` : ''}`; };
      gpsLine();
    } else {
      if (rmk && map) { map.removeLayer(rmk); rmk = null; } if (line && map) { map.removeLayer(line); line = null; } eta = null;
      if (gpsEl) gpsEl.textContent = '⚪ ' + t('noGps');
    }
    if (st === 'diambil' && pm && map && map.hasLayer(pm)) map.removeLayer(pm);
    drawPay();
  }
}
function glide(m, to) {
  const from = m.getLatLng(), t0 = performance.now(), ms = 1400;
  const step = now => { if (!m._map) return; const k = Math.min(1, (now - t0) / ms); m.setLatLng([from.lat + (to[0] - from.lat) * k, from.lng + (to[1] - from.lng) * k]); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

/* ---------- Pemantau pesanan aktif (bunyi + notifikasi) ---------- */
const watchers = {};
function stopWatchers() { Object.values(watchers).forEach(off => { try { off(); } catch (_) {} }); Object.keys(watchers).forEach(k => delete watchers[k]); }
function startWatchers() { S.orders.slice(0, 20).forEach(o => { const st = (S.ostate[o.id] || {}).status; if (!st || !FINAL.includes(st)) watchOrder(o.id); }); }
function watchOrder(id) {
  if (!FB.ok || watchers[id]) return;
  const ref = FB.db.ref('orders/' + id);
  const cb = s => {
    const o = s.val(); if (!o) return;
    const prev = S.ostate[id] || {}, ev = [];
    if (prev.status && prev.status !== o.status) {
      if (o.status === 'diterima') ev.push(['accept', '🛵 ' + t('riderFound') + (o.riderName ? ': ' + o.riderName : '')]);
      if (o.status === 'diambil') ev.push(['picked', '📦 ' + t('stPicked')]);
      if (o.status === 'selesai') ev.push(['done', '🎉 ' + t('completed')]);
      if (o.status === 'batal') ev.push(['info', '✖️ ' + t('cancelled')]);
    }
    if (prev.status && o.arrivedAt && !prev.arrivedAt) ev.push(['pickup', '📍 ' + t('stAtPickup')]);
    if (prev.status && o.arrivedDropAt && !prev.arrivedDropAt) ev.push(['drop', '📍 ' + t('stAtDrop')]);
    S.ostate[id] = { status: o.status, arrivedAt: o.arrivedAt || 0, arrivedDropAt: o.arrivedDropAt || 0 }; persist('ostate');
    S.ocache[id] = o;
    ev.forEach(([k, msg], i) => { setTimeout(() => SND.play(k), i * 900); addNotif(id, msg + ' · #' + (o.ref || '')); sysNotify('MYRIDERKU #' + (o.ref || ''), msg); });
    if (ev.length && !location.hash.startsWith('#/order/' + id)) toast(ev[ev.length - 1][1]);
    if (FINAL.includes(o.status) && watchers[id]) { watchers[id](); delete watchers[id]; }
  };
  ref.on('value', cb, () => {});
  watchers[id] = () => ref.off('value', cb);
}
function addNotif(orderId, msg) { S.notifs = [{ id: newId(), orderId, msg, at: Date.now(), read: false }].concat(S.notifs).slice(0, 60); persist('notifs'); }
function sysNotify(title, body) {
  try { if (!document.hidden || !('Notification' in window) || Notification.permission !== 'granted') return; new Notification(title, { body, icon: '../icon-customer-192.png', tag: 'myr-' + title }); } catch (_) {}
}

/* ---------- P: Senarai pesanan ---------- */
ROUTES.orders = function (tab) {
  tab = tab || 'all';
  view(hdr(t('myOrders'), { back: false }) + `<div class="pad"><div class="tabs" role="tablist">${[['all', 'all'], ['ongoing', 'ongoing'], ['done', 'done']].map(([k, l]) => `<button role="tab" aria-selected="${tab === k}" class="${tab === k ? 'on' : ''}" data-go="orders/${k}">${esc(t(l))}</button>`).join('')}</div><div id="ol"></div>
    <a class="btn out sm" href="../customer-shop.html" style="width:100%;margin-top:6px">${esc(t('mkOrders'))}</a></div>`, { nav: 'orders' });
  const ol = $('#ol');
  const draw = () => {
    if (!S.orders.length) { ol.innerHTML = `<div class="empty"><span class="em">🧾</span>${esc(t('noOrders'))}</div><button class="btn" data-go="send">${esc(t('bookNow'))}</button>`; return; }
    const rows = S.orders.map(x => { const o = S.ocache[x.id], st = o ? o.status : (S.ostate[x.id] || {}).status; return { x, o, st }; })
      .filter(r => tab === 'all' || (tab === 'done' ? FINAL.includes(r.st) : r.st && !FINAL.includes(r.st)));
    ol.innerHTML = rows.length ? rows.map(({ x, o, st }) => `<button class="ord" data-go="order/${esc(x.id)}"><span class="em">${(ITEMS[x.svc] || ITEMS.parcel)[2]}</span><span class="tx"><b>#${esc((o && o.ref) || x.ref || x.id)}</b><span>${esc((o && o.service) || '')} · ${esc(dt(x.at))}</span>
      <span class="pill ${st === 'selesai' ? 'ok' : st === 'batal' ? 'red' : 'warn'}" style="margin-top:4px">${esc(statusLabel(st))}</span></span>${o && o.price != null ? `<b>${rm(o.price)}</b>` : ''}<span class="chev">›</span></button>`).join('')
      : `<div class="empty"><span class="em">🧾</span>${esc(t('noOrders'))}</div>`;
  };
  draw();
  // Sejarah merentas peranti: guna callable listCustomerOrders jika sudah di-deploy; jika belum, kekal senarai peranti.
  if (FB.ok) call('listCustomerOrders', { limit: 50 }).then(r => {
    const rows = (r && r.orders) || []; if (!rows.length) return;
    rows.forEach(o => { if (!S.orders.some(x => x.id === o.id)) S.orders.push({ id: o.id, ref: o.ref, at: o.createdAt, svc: (Object.entries(ITEMS).find(([, v]) => v[1] === o.service) || ['parcel'])[0] });
      S.ocache[o.id] = Object.assign({}, S.ocache[o.id], { status: o.status, ref: o.ref, service: o.service, price: o.price }); S.ostate[o.id] = Object.assign({}, S.ostate[o.id], { status: o.status }); });
    S.orders.sort((a, b) => (b.at || 0) - (a.at || 0)); S.orders = S.orders.slice(0, 100); persist('orders'); persist('ostate');
    if (location.hash.startsWith('#/orders')) draw();
  }).catch(() => {});
  if (FB.ok) Promise.all(S.orders.slice(0, 30).map(x => FB.db.ref('orders/' + x.id).once('value').then(s => { if (s.val()) { S.ocache[x.id] = s.val(); S.ostate[x.id] = Object.assign({}, S.ostate[x.id], { status: s.val().status }); } }).catch(() => {}))).then(() => { persist('ostate'); if (location.hash.startsWith('#/orders')) draw(); });
};

/* ---------- G/H/I: Marketplace, kedai, makanan & minuman ---------- */
const CAT_EMO = { 'Makanan & Minuman': '🍴', 'Runcit & Mini Mart': '🧺', 'Fesyen & Pakaian': '👗', 'Kecantikan & Penjagaan Diri': '💄', 'Kesihatan & Farmasi': '💊', 'Elektronik & Telefon': '📱', 'Hardware & Perkakasan': '🔧', 'Automotif & Alat Ganti': '🚗', 'Pertanian & Hasil Kampung': '🌾', 'Hadiah & Bunga': '💐', 'Dobi & Cucian': '🧺', 'Servis & Pembaikan': '🛠️' };
ROUTES.market = function (mode, val) {
  let cat = mode === 'cat' ? val : 'Semua', q = mode === 'q' ? (val || '') : '';
  view(hdr(t('marketTitle'), { back: mode ? true : false }) + `<div class="pad">
    <form class="search" id="sf" role="search" style="box-shadow:var(--sh);margin:0 0 12px"><span aria-hidden="true">🔍</span><input id="q" value="${esc(q)}" placeholder="${esc(t('searchPh'))}" aria-label="${esc(t('searchPh'))}"></form>
    <div class="mk-banner"><b><span>MY</span>RIDERKU<br>Marketplace</b><div style="margin-top:8px;font-size:14px">${esc(t('mkBanner'))}<br>${esc(t('mkBanner2'))}</div><span class="em">🧺</span></div>
    <div class="cats" id="cats"></div><div class="h2">${esc(t('nearby'))}</div><div id="sl"><div class="empty"><span class="spin" style="margin:6px auto"></span>${esc(t('loading'))}</div></div></div>`, { nav: 'market' });
  const geo = LS.get('lastGeo', null);
  const draw = () => {
    const E = Object.entries(S.shops || {}).filter(([, s]) => s && s.name && s.approved !== false);
    const cats = ['Semua'].concat(Array.from(new Set(E.map(([, s]) => s.cat).filter(Boolean))).sort());
    $('#cats').innerHTML = cats.map(c => `<button type="button" data-cat="${esc(c)}" class="${c === cat ? 'on' : ''}"><span>${c === 'Semua' ? '🏬' : CAT_EMO[c] || '🏷️'}</span>${esc(c === 'Semua' ? t('all') : c.split(' & ')[0])}</button>`).join('');
    const ql = q.toLowerCase();
    const rows = E.filter(([, s]) => (cat === 'Semua' || s.cat === cat) && (!ql || [s.name, s.cat, s.addr, s.desc, s.promo].join(' ').toLowerCase().includes(ql)))
      .map(([u, s]) => ({ u, s, km: geo && Number.isFinite(+s.lat) && Number.isFinite(+s.lng) ? hav([geo.lat, geo.lng], [+s.lat, +s.lng]) : null }))
      .sort((a, b) => (!!b.s.open - !!a.s.open) || ((a.km == null ? 1e9 : a.km) - (b.km == null ? 1e9 : b.km)) || String(a.s.name).localeCompare(String(b.s.name)));
    $('#sl').innerHTML = rows.length ? `<div class="shops">${rows.map(({ u, s, km }) => `<button class="shop ${s.open ? '' : 'off'}" data-u="${esc(u)}"><span class="im">${CAT_EMO[s.cat] || '🏪'}</span><span class="tx"><b>${esc(s.name)}</b><span>${s.open ? '🟢 ' + esc(t('open')) : '🔴 ' + esc(t('closed'))}${km != null ? ' · ' + km.toFixed(1) + ' km' : ''}</span>${s.promo ? `<span style="display:block;color:var(--red)">🏷️ ${esc(s.promo)}</span>` : ''}</span></button>`).join('')}</div>`
      : `<div class="empty"><span class="em">🏪</span>${esc(t('noShops'))}</div>`;
  };
  $('#sf').onsubmit = e => { e.preventDefault(); };
  $('#q').oninput = e => { q = e.target.value.trim(); draw(); };
  $('#cats').onclick = e => { const b = e.target.closest('[data-cat]'); if (b) { cat = b.dataset.cat; draw(); } };
  $('#sl').onclick = e => { const b = e.target.closest('[data-u]'); if (b) shopSheet(b.dataset.u); };
  if (S.shops) draw();
  else if (FB.ok) FB.db.ref('vshops').once('value').then(s => { S.shops = s.val() || {}; if (location.hash.startsWith('#/market')) draw(); }).catch(() => { $('#sl').innerHTML = `<div class="notice">⚠️ ${esc(t('loadFail'))}</div>`; });
  else $('#sl').innerHTML = `<div class="notice">${esc(t('errNoFb'))}</div>`;
};
function shopSheet(u) {
  const s = (S.shops || {})[u]; if (!s) return; const fav = S.favs.some(f => f.type === 'shop' && f.id === u);
  const sh = sheet(`<div class="h2" style="font-size:19px">${esc(s.name)}<button id="fv" aria-label="${esc(t('fav'))}" style="font-size:24px">${fav ? '❤️' : '🤍'}</button></div>
    <div class="mut">${esc(s.cat || '')}${s.addr ? ' · ' + esc(s.addr) : ''}</div>${s.desc ? `<p>${esc(s.desc)}</p>` : ''}${s.promo ? `<p class="redt">🏷️ ${esc(s.promo)}</p>` : ''}
    <p><span class="pill ${s.open ? 'ok' : 'red'}">${s.open ? esc(t('open')) : esc(t('closed'))}</span></p>
    <a class="btn" href="../customer-shop.html" ${s.open ? '' : 'aria-disabled="true" style="opacity:.6"'}>🛒 ${esc(t('shopOrderVia'))}</a>
    <p class="mut small">${esc(t('mkNote'))}</p>
    <button class="btn out" data-close>${esc(t('close'))}</button>`);
  sh.el.querySelector('#fv').onclick = e => {
    const i = S.favs.findIndex(f => f.type === 'shop' && f.id === u);
    if (i >= 0) S.favs.splice(i, 1); else S.favs.unshift({ type: 'shop', id: u, name: s.name, cat: s.cat || '' });
    persist('favs'); e.target.textContent = i >= 0 ? '🤍' : '❤️';
  };
}

/* ---------- R–W: Program Pembimbing ---------- */
const MENTOR_ITEMS = [['code', '🔳', 'myCode'], ['share', '🔗', 'shareInvite'], ['members', '👥', 'myMembers'], ['rewards', '🏆', 'myRewards'], ['log', '🧾', 'rewardLog'], ['guide', 'ℹ️', 'guide']];
ROUTES.mentor = function (sub) {
  const pend = `<div class="notice">⏳ ${esc(t('mentorPending'))}</div>`;
  const pr = LS.get(scoped('pendingRef'), null);
  if (!sub) {
    view(hdr(t('mentorTitle'), { back: false }) + `<div class="pad"><div class="card hero-c"><div class="em">👥</div><h2 style="margin:4px 0">${esc(t('mentorHead'))}</h2><p class="mut">${esc(t('mentorDesc'))}</p></div>${pend}
      ${pr ? `<div class="notice info">🎟️ ${esc(t('refCode'))}: <b>${esc(pr.code)}</b> — ${esc(t('refSaved'))}</div>` : ''}
      ${MENTOR_ITEMS.map(([k, i, l]) => `<button class="btn" style="margin-bottom:10px;justify-content:flex-start" data-go="mentor/${k}"><span>${i}</span>${esc(t(l))}</button>`).join('')}</div>`, { nav: 'mentor' });
    return;
  }
  const title = t((MENTOR_ITEMS.find(x => x[0] === sub) || [, , 'mentorTitle'])[2]);
  let body = '';
  if (sub === 'code' || sub === 'share') body = `<div class="card center"><div class="qr"><span class="mut">QR</span></div><div class="mut">${esc(t('myCode'))}</div><div class="code">— — —</div></div>${pend}`;
  else if (sub === 'members') body = `<div class="stat3"><div><b>—</b><span>${esc(t('totalMembers'))}</span></div><div><b class="okt">—</b><span>${esc(t('activeM'))}</span></div><div><b class="redt">—</b><span>${esc(t('inactiveM'))}</span></div></div><div class="h2">${esc(t('memberList'))}</div>${pend}`;
  else if (sub === 'rewards' || sub === 'log') body = `<div class="card center"><div class="mut">${esc(t('myRewards'))}</div><div style="font-size:30px;font-weight:900;color:var(--red)">—</div></div>${pend}`;
  else body = `<div class="card"><div class="h2">${esc(t('guide'))}</div><ol style="padding-left:18px;line-height:1.7;margin:0">
      <li>Satu program rujukan untuk semua kategori: Customer, Rider, Vendor dan Rakan Niaga.</li>
      <li>Setiap ahli mempunyai seorang Pembimbing langsung sahaja, dan hubungan ini kekal.</li>
      <li>Pembimbing yang layak menerima 2% mengikut polisi yang diluluskan; jika tiada Pembimbing layak, bahagian itu kekal kepada MYRIDERKU.</li>
      <li>Tiada ganjaran automatik tanpa pengesahan kelayakan oleh sistem.</li>
      <li>Pesanan yang dibatalkan atau dipulangkan dikendalikan mengikut polisi ganjaran yang diluluskan.</li>
      <li>Tip dan caj hujan adalah 100% milik Rider dan tidak termasuk dalam pengiraan ganjaran.</li></ol></div><p class="mut small">Syarat kelayakan terperinci akan dipaparkan selepas polisi muktamad diluluskan Pengasas.</p>`;
  view(hdr(title) + `<div class="pad">${body}</div>`, { nav: 'mentor' });
};

/* ---------- X–AF: Profil, alamat, bayaran, favorit, promosi, bantuan, bahasa, notifikasi, log keluar ---------- */
ROUTES.profile = function () {
  const u = S.user;
  const items = [['account', '👤', 'account'], ['addresses', '📍', 'myAddr'], ['paymethods', '💳', 'payMethods'], ['orders', '🧾', 'myOrders'], ['mentor', '👥', 'mentorReward'], ['favs', '❤️', 'favs'], ['promos', '🏷️', 'promoVoucher'], ['language', '🌐', 'language'], ['notifs', '🔔', 'notif'], ['help', 'ℹ️', 'helpSupport']];
  view(hdr(t('profile'), { back: false }) + `<div class="pad"><div class="card rider"><span class="av" style="background:var(--red);color:#fff;font-size:30px">👤</span><span class="tx"><b style="font-size:18px">${esc(displayName())}</b><span class="mut">${esc(u.email || '')}</span></span></div>
    <div class="list">${items.map(([r, i, k]) => `<button class="li" data-go="${r}"><span class="ic">${i}</span><span class="tx"><b>${esc(t(k))}</b>${r === 'language' ? `<span>BM | EN | 中文 | தமிழ்</span>` : ''}</span><span class="chev">›</span></button>`).join('')}
    <button class="li" id="lo"><span class="ic">↪️</span><span class="tx"><b>${esc(t('logout'))}</b></span></button></div>
    <p class="center mut small">MYRIDERKU Customer · Fasa 1</p></div>`, { nav: 'profile' });
  $('#lo').onclick = async () => { if (!(await confirmBox(t('logoutQ')))) return; stopWatchers(); try { await FB.auth.signOut(); } catch (_) {} };
};
ROUTES.account = function () {
  const p = S.profile, se = S.session || {};
  view(hdr(t('account')) + `<div class="pad"><form id="f" novalidate>
    <label class="l" for="nm">${esc(t('fullName'))}</label><div class="fld"><span class="ic">👤</span><input id="nm" maxlength="80" value="${esc(p.name || S.user.displayName || '')}" autocomplete="name"></div>
    <label class="l" for="ph">${esc(t('phone'))}</label><div class="fld"><span class="ic">📞</span><input id="ph" type="tel" inputmode="tel" maxlength="15" value="${esc(p.phone || '')}" autocomplete="tel"></div>
    <label class="l">${esc(t('email'))}</label><div class="fld" style="background:#F6F3F2"><span class="ic">✉️</span><input value="${esc(S.user.email || '')}" disabled></div>
    <label class="l" for="ad">${esc(t('myAddr'))}</label><div class="fld"><textarea id="ad" maxlength="300" placeholder="${esc(t('addrDetail'))}">${esc(p.address || se.address || '')}</textarea></div>
    ${se.profileComplete ? `<p class="okt small">${esc(t('profSrvOk'))}</p>` : `<p class="mut small">${esc(t('profileNeedAddr'))}</p>`}
    <div class="err" id="err" role="alert"></div><button class="btn" id="go" type="submit">${esc(t('save'))}</button></form></div>`);
  $('#f').onsubmit = async e => {
    e.preventDefault(); const er = $('#err'); er.textContent = '';
    const nm = $('#nm').value.trim().replace(/\s+/g, ' '), ph = $('#ph').value.trim(), ad = $('#ad').value.trim();
    if (nm.length < 3) return er.textContent = t('errRequired'); if (!phoneOk(ph)) return er.textContent = t('errPhone');
    S.profile = Object.assign({}, S.profile, { name: nm, phone: normPhone(ph), address: ad }); persist('profile');
    const b = $('#go'); busy(b, true);
    try { await S.user.updateProfile({ displayName: nm }); } catch (_) {}
    if (ad.length >= 8) {
      try { await call('saveCustomerProfile', { name: nm, address: ad }); await refreshSession(); toast(t('saved')); }
      catch (x) { er.textContent = t('savedLocal') + fbMsg(x); }
    } else toast(t('saved'));
    busy(b, false);
  };
};
ROUTES.addresses = function () {
  const draw = () => {
    view(hdr(t('myAddr')) + `<div class="pad">${S.addresses.length ? `<div class="list">${S.addresses.map((a, i) => `<div class="li"><span class="ic">⭐</span><span class="tx"><b>${esc(a.label)}</b><span>${esc(a.addr)}</span></span><button class="btn soft sm" data-del="${i}">${esc(t('del'))}</button></div>`).join('')}</div>` : `<div class="empty"><span class="em">📍</span>${esc(t('noAddr'))}</div>`}
      <button class="btn" id="add">＋ ${esc(t('addAddr'))}</button><p class="mut small">${esc(t('addrLocal'))}</p></div>`);
    $$('[data-del]').forEach(b => b.onclick = () => { S.addresses.splice(+b.dataset.del, 1); persist('addresses'); draw(); });
    $('#add').onclick = () => openPicker('pick', p => {
      const s = sheet(`<label class="l" for="lb">${esc(t('label'))}</label><div class="fld"><input id="lb" maxlength="30" value="Rumah"></div><button class="btn" id="ok">${esc(t('save'))}</button>`);
      s.el.querySelector('#ok').onclick = () => { S.addresses.unshift({ label: s.el.querySelector('#lb').value.trim().slice(0, 30) || 'Alamat', addr: p.addr, lat: p.lat, lng: p.lng }); S.addresses = S.addresses.slice(0, 20); persist('addresses'); s.close(); draw(); };
    });
  };
  draw();
};
ROUTES.paymethods = function () {
  view(hdr(t('payMethods')) + `<div class="pad">${['cash', 'online', 'fpx', 'qrpay', 'ewallet'].map(k => { const p = PAY[k]; return `<div class="pm" style="cursor:default"><span class="lg2">${p.ic}</span><span class="tx"><b>${esc(t(p.k))}</b><span>${esc(p.on ? t(p.sub) : t('notActive'))}</span></span><span class="pill ${p.on ? 'ok' : 'gry'}">${p.on ? '✓' : '—'}</span></div>`; }).join('')}
    <div class="notice info">Kelayakan COD dan pembayaran dalam talian (FPX, QRPayBiz, E-Wallet) akan diaktifkan selepas integrasi rasmi disahkan oleh backend MYRIDERKU.</div></div>`);
};
ROUTES.favs = function () {
  const draw = () => {
    view(hdr(t('favs')) + `<div class="pad">${S.favs.length ? `<div class="list">${S.favs.map((f, i) => `<div class="li"><span class="ic">${f.type === 'shop' ? '🏪' : '📍'}</span><span class="tx"><b>${esc(f.name)}</b><span>${esc(f.cat || '')}</span></span><button class="btn soft sm" data-del="${i}">${esc(t('del'))}</button></div>`).join('')}</div>` : `<div class="empty"><span class="em">❤️</span>${esc(t('noFav'))}</div>`}
      <button class="btn out" data-go="market">🛒 ${esc(t('marketTitle'))}</button></div>`);
    $$('[data-del]').forEach(b => b.onclick = () => { S.favs.splice(+b.dataset.del, 1); persist('favs'); draw(); });
  };
  draw();
};
ROUTES.promos = function () {
  view(hdr(t('promoVoucher')) + `<div class="pad" id="pb"><div class="empty"><span class="spin" style="margin:6px auto"></span></div></div>`);
  const show = list => { const pb = $('#pb'); if (!pb) return; pb.innerHTML = list.length ? list.map(([u, s]) => `<div class="card"><b>${esc(s.name)}</b><div class="redt">🏷️ ${esc(s.promo)}</div></div>`).join('') : `<div class="empty"><span class="em">🏷️</span>${esc(t('noPromo'))}</div>`; };
  const fromShops = () => show(Object.entries(S.shops || {}).filter(([, s]) => s && s.promo && s.open));   // promosi sebenar yang ditetapkan Vendor
  if (S.shops) fromShops(); else if (FB.ok) FB.db.ref('vshops').once('value').then(s => { S.shops = s.val() || {}; fromShops(); }).catch(() => show([])); else show([]);
};
ROUTES.help = function () {
  const wa = telIntl(CFG.waNumber || ''), waL = m => wa ? `https://wa.me/${wa}?text=${encodeURIComponent(m)}` : '#';
  const it = [['faq', '❓', 'faq', 'faqSub'], ['wa1', '💬', 'chat', 'chatSub'], ['wa2', '🟢', 'waSupport', 'waSupportSub'], ['rep', '⚠️', 'report', 'reportSub'], ['terms', '📄', 'terms', 'termsSub'], ['priv', '🛡️', 'privacy', 'privacySub']];
  view(hdr(t('helpSupport')) + `<div class="pad"><div class="list">${it.map(([k, i, a, b]) => `<button class="li" data-h="${k}"><span class="ic">${i}</span><span class="tx"><b>${esc(t(a))}</b><span>${esc(t(b))}</span></span><span class="chev">›</span></button>`).join('')}</div></div>`);
  APP.querySelector('.list').onclick = e => {
    const b = e.target.closest('[data-h]'); if (!b) return; const k = b.dataset.h;
    if (k === 'wa1' || k === 'wa2') { if (wa) window.open(waL('Salam MYRIDERKU, saya perlukan bantuan.'), '_blank', 'noopener'); return; }
    if (k === 'rep') { const last = S.orders[0]; if (wa) window.open(waL('LAPORAN MASALAH MYRIDERKU' + (last ? ' · Pesanan #' + (last.ref || last.id) : '') + '\n\nButiran: '), '_blank', 'noopener'); return; }
    if (k === 'faq') { sheet(`<div class="h2">${esc(t('faq'))}</div>${[
      [t('faq1q'), t('faq1a')], [t('faq2q'), t('faq2a')], [t('faq3q'), t('faq3a')], [t('faq4q'), t('faq4a')]
    ].map(([q, a]) => `<details class="card flat"><summary><b>${esc(q)}</b></summary><p class="mut">${esc(a)}</p></details>`).join('')}<button class="btn out" data-close>${esc(t('close'))}</button>`); return; }
    sheet(`<div class="h2">${esc(t(k === 'terms' ? 'terms' : 'privacy'))}</div><div class="notice">${esc(t('docPending').replace('{d}', t(k === 'terms' ? 'terms' : 'privacy')))}</div><button class="btn out" data-close>${esc(t('close'))}</button>`);
  };
};
ROUTES.language = function () {
  view(hdr(t('language')) + `<div class="pad"><div id="lg">${[['ms', 'Bahasa Melayu', 'BM'], ['en', 'English', 'EN'], ['zh', '中文', '中文'], ['ta', 'தமிழ்', 'தமிழ்']].map(([k, n, s]) => `<button class="pm ${lang === k ? 'on' : ''}" data-l="${k}"><span class="lg2">${s.length > 2 ? '🌐' : s}</span><span class="tx"><b>${n}</b></span><span class="rd"></span></button>`).join('')}</div>
    <p class="mut small">Terjemahan 中文 dan தமிழ் perlu disemak penutur asli sebelum LIVE (D14).</p></div>`);
  $('#lg').onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; lang = b.dataset.l; LS.set('lang', lang); render(); };
};
ROUTES.notifs = function () {
  const canN = 'Notification' in window, perm = canN ? Notification.permission : 'unsupported';
  view(hdr(t('notif')) + `<div class="pad">
    <div class="card"><div class="row2"><span>🔊 ${esc(t('sound'))}</span><button class="btn sm ${S.muted ? 'out' : ''}" id="mu">${esc(S.muted ? t('soundOff') : t('soundOn'))}</button></div>
    ${canN ? `<div class="row2"><span>📲 ${esc(t('browserNotif'))}</span>${perm === 'granted' ? '<span class="pill ok">✓</span>' : perm === 'denied' ? `<span class="pill red">${esc(t('blockedP'))}</span>` : '<button class="btn sm" id="np">Benarkan</button>'}</div>` : ''}
    <p class="mut small" style="margin:6px 0 0">${esc(t('notifNote'))}</p></div>
    ${S.notifs.length ? `<div class="list">${S.notifs.map(n => `<button class="li" ${n.orderId ? `data-go="order/${esc(n.orderId)}"` : ''}><span class="ic">${n.read ? '🔔' : '🟡'}</span><span class="tx"><b style="font-weight:${n.read ? 600 : 800}">${esc(n.msg)}</b><span>${esc(dt(n.at))}</span></span></button>`).join('')}</div>` : `<div class="empty"><span class="em">🔔</span>${esc(t('noNotif'))}</div>`}</div>`);
  $('#mu').onclick = () => { S.muted = !S.muted; LS.set('muted', S.muted); SND.unlock(); if (!S.muted) SND.play('info'); render(); };
  const np = $('#np'); if (np) np.onclick = async () => { try { await Notification.requestPermission(); } catch (_) {} render(); };
  S.notifs.forEach(n => n.read = true); persist('notifs');
};

/* ---------- Luar talian & Service Worker (skop /customer-app/ sahaja) ---------- */
function netBanner() {
  let b = document.getElementById('netbar');
  if (navigator.onLine) { if (b) { b.remove(); toast(t('backOnline')); } return; }
  if (!b) { b = document.createElement('div'); b.id = 'netbar'; b.className = 'netbar'; b.setAttribute('role', 'alert'); document.body.appendChild(b); }
  b.textContent = '📡 ' + t('offline');
}
addEventListener('offline', netBanner);
addEventListener('online', () => { netBanner(); if (/^#\/orders/.test(location.hash) || !location.hash) render(); });
if (!navigator.onLine) netBanner();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) {
  // Versi baharu: JANGAN muat semula automatik (boleh mengganggu tempahan yang sedang diisi) — tawarkan butang.
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || document.getElementById('updbar')) return;
    const b = document.createElement('div'); b.id = 'updbar'; b.className = 'updbar'; b.setAttribute('role', 'status');
    b.innerHTML = `<span>🔄 ${esc(t('newVersion'))}</span><button type="button" class="btn sm" id="updgo">${esc(t('reloadNow'))}</button>`;
    document.body.appendChild(b); b.querySelector('#updgo').onclick = () => location.reload();
  });
  addEventListener('load', () => navigator.serviceWorker.register('sw.js', { scope: './' }).then(r => { setInterval(() => r.update().catch(() => {}), 30 * 60 * 1000); }).catch(() => {}));
}
})();
