/* UJIAN SAHAJA — Firebase compat tiruan dalam memori untuk ujian UI Customer App.
   TIDAK dimuatkan oleh app sebenar. Digunakan oleh tests/e2e.js melalui Playwright route
   supaya ujian tidak menyentuh projek Firebase produksi. */
(function () {
  const calls = [], tree = {}, listeners = [];
  const opts = { createMode: null, delayMs: 0, dbReadFail: false }; // mod kegagalan untuk ujian pesanan berganda
  const get = p => p.split('/').filter(Boolean).reduce((o, k) => (o && typeof o === 'object') ? o[k] : undefined, tree);
  const set = (p, v) => { const ks = p.split('/').filter(Boolean); let o = tree; ks.slice(0, -1).forEach(k => { if (!o[k] || typeof o[k] !== 'object') o[k] = {}; o = o[k]; }); if (v === null) delete o[ks[ks.length - 1]]; else o[ks[ks.length - 1]] = JSON.parse(JSON.stringify(v)); fire(); };
  const snap = (p) => { const v = get(p); return { val: () => v === undefined ? null : JSON.parse(JSON.stringify(v)), exists: () => v !== undefined }; };
  function fire() { listeners.forEach(l => setTimeout(() => l.cb(snap(l.p)), 0)); }
  const db = { ref: (p = '') => ({
    on(ev, cb) { listeners.push({ p, cb }); setTimeout(() => cb(snap(p)), 0); return cb; },
    off(ev, cb) { const i = listeners.findIndex(l => l.p === p && l.cb === cb); if (i >= 0) listeners.splice(i, 1); },
    once() { return opts.dbReadFail ? Promise.reject(err('database/unavailable', 'unavailable')) : Promise.resolve(snap(p)); },
    set(v) { calls.push({ fn: 'db.set', path: p, data: v }); set(p, v); return Promise.resolve(); },
    update(v) { Object.entries(v).forEach(([k, x]) => set(p + '/' + k, x)); return Promise.resolve(); }
  }) };
  let user = null; const obs = [];
  const notify = () => obs.forEach(cb => setTimeout(() => cb(user), 0));
  const accounts = { 'sedia@contoh.my': { pw: 'Rahsia123', uid: 'uidSEDIA0001', name: 'Siti Aminah' } };
  const mkUser = (email, a) => ({ uid: a.uid, email, displayName: a.name || null, isAnonymous: false, emailVerified: false, providerData: [{ providerId: 'password' }],
    updateProfile(p) { this.displayName = p.displayName; a.name = p.displayName; return Promise.resolve(); }, sendEmailVerification() { calls.push({ fn: 'sendEmailVerification' }); return Promise.resolve(); } });
  const err = (code, message) => Object.assign(new Error(message || code), { code });
  const auth = {
    get currentUser() { return user; },
    onAuthStateChanged(cb) { obs.push(cb); setTimeout(() => cb(user), 0); return () => {}; },
    setPersistence() { return Promise.resolve(); },
    signInWithEmailAndPassword(e, p) { const a = accounts[e]; if (!a || a.pw !== p) return Promise.reject(err('auth/invalid-credential')); user = mkUser(e, a); notify(); return Promise.resolve({ user }); },
    createUserWithEmailAndPassword(e, p) { if (accounts[e]) return Promise.reject(err('auth/email-already-in-use')); const a = accounts[e] = { pw: p, uid: 'uid' + Math.random().toString(36).slice(2, 12) }; user = mkUser(e, a); notify(); return Promise.resolve({ user }); },
    sendPasswordResetEmail(e) { calls.push({ fn: 'sendPasswordResetEmail', data: e }); return Promise.resolve(); },
    signInWithPopup() { return Promise.reject(err('auth/operation-not-allowed')); },
    signOut() { user = null; notify(); return Promise.resolve(); }
  };
  const fns = {
    getCustomerSession: () => ({ uid: user.uid, phone: '', verified: false, profileComplete: false, status: 'active', name: '', address: '' }),
    saveCustomerProfile: d => ({ ok: true, profileComplete: true }),
    createCustomerOrder: d => {
      const o = d.order, km = +o.km; if (!(km > 0)) throw err('functions/invalid-argument', 'Maklumat tempahan tidak lengkap atau tidak sah.');
      if (opts.createMode === 'failBeforeWrite') { opts.createMode = null; throw err('functions/unavailable', 'Rangkaian terputus (simulasi).'); }
      if (get('orders/' + d.orderId)) throw err('functions/already-exists', 'ID pesanan telah digunakan. Sila jana ID pesanan baharu.'); // seperti backend V89.1
      const price = Math.round((5 + Math.max(0, km - 5) + (o.vehicle === 'Kereta' ? 10 : 0) + (o.rain ? 2 : 0)) * 100) / 100;
      set('orders/' + d.orderId, Object.assign({}, o, { createdAt: Date.now(), status: 'baru', customerUid: user.uid, price }));
      if (opts.createMode === 'failAfterWrite') { opts.createMode = null; throw err('functions/unavailable', 'Respons hilang (simulasi).'); }
      return { ok: true, orderId: d.orderId, ref: o.ref, price, status: 'baru' };
    },
    customerCancelOrder: d => { const o = get('orders/' + d.orderId); if (!o || o.status !== 'baru') throw err('functions/failed-precondition', 'Tidak boleh batal.'); set('orders/' + d.orderId + '/status', 'batal'); return { ok: true }; },
    listCustomerOrders: () => ({ orders: Object.entries(get('orders') || {}).filter(([, o]) => o.customerUid === user.uid).map(([id, o]) => ({ id, ref: o.ref, status: o.status, createdAt: o.createdAt, service: o.service, price: o.price })) }),
    customerConfirmReceipt: d => { set('orders/' + d.orderId + '/conf', { v: d.value, t: Date.now() }); return { ok: true }; }
  };
  const functions = { httpsCallable: name => data => { calls.push({ fn: name, data }); try { if (!user) throw err('functions/unauthenticated'); if (!fns[name]) throw err('functions/not-found', 'not-found'); const d = opts.delayMs; return new Promise((res, rej) => setTimeout(() => { try { res({ data: fns[name](data) }); } catch (e) { rej(e); } }, d)); } catch (e) { return Promise.reject(e); } } };
  const apps = [];
  const app = name => ({ name, auth: () => auth, database: () => db, functions: () => functions });
  const firebase = {
    apps, initializeApp(cfg, name) { const a = app(name || '[DEFAULT]'); apps.push(a); return a; }, app: n => apps.find(a => a.name === (n || '[DEFAULT]')),
    auth: Object.assign(() => auth, { Auth: { Persistence: { LOCAL: 'local', SESSION: 'session' } }, GoogleAuthProvider: function () {}, OAuthProvider: function (p) { this.p = p; } }),
    database: { ServerValue: { TIMESTAMP: {} } }, appCheck: () => ({ activate() {} })
  };
  window.firebase = firebase;
  window.__mock = { calls, tree, get, set, accounts, opts };
})();
