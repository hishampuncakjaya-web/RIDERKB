/* MYRIDERKU — 🔗 Pautan Nama Kedai: kedai.myriderku.com/kaklah-kitchen (ganti kod panjang).
   Sumber kebenaran: kedaiNama/<nama> = uid (pelayan sahaja; siapa dahulu dia dapat, tidak pernah dipindahkan kepada kedai lain).
   Salinan awam: vshops/<uid>/slug (untuk butang kongsi). Kedai tukar nama → nama baharu ditempah; pautan lama kekal berfungsi.
   Nama sama → -2, -3… Apa-apa ralat → '' dan pautan kod panjang /s/<uid> terus digunakan. */
'use strict';
const SLUG = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;
const SIMPAN = new Set(['api', 'admin', 'rider', 'vendor', 'customer', 'kedai', 'login', 'bayar', 'bayaran', 'resit', 'wallet', 'bantuan', 'support', 'www', 'sitemap', 'robots', 'null', 'undefined', 'test']);
const asas = (nama) => { const s = String(nama || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f'’`]/g, '').replace(/&/g, ' dan ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 34).replace(/-+$/, ''); return SLUG.test(s) && !SIMPAN.has(s) && !/^myriderku/.test(s) ? s : ''; };
const padan = (slug, a) => !!a && typeof slug === 'string' && (slug === a || (slug.startsWith(a + '-') && /^\d{1,2}$/.test(slug.slice(a.length + 1))));

module.exports = (db) => {
  /** Nama pautan kedai. Sudah ada → terus pulang (tiada bacaan DB); belum ada / nama bertukar → tempah. */
  async function untuk(uid, s) {
    const a = asas(s && s.name); if (!a) return '';
    if (padan(s.slug, a)) return s.slug;
    try {
      for (let i = 1; i <= 30; i++) {
        const c = i === 1 ? a : a + '-' + i, r = await db.ref('kedaiNama/' + c).transaction((v) => (v === null || v === uid ? uid : undefined));
        if (!r.committed || r.snapshot.val() !== uid) continue;
        await db.ref('vshops/' + uid + '/slug').set(c); s.slug = c; return c;
      }
    } catch (e) { console.warn('namakedai', e && e.message); }
    return '';
  }
  /** Sediakan nama bagi senarai [uid, kedai]; maksimum 40 tempahan baharu setiap permintaan. */
  async function semua(list) { const L = list.filter(([, s]) => { const a = asas(s && s.name); return a && !padan(s.slug, a); }).slice(0, 40); for (const [k, s] of L) await untuk(k, s); }
  /** uid daripada nama pautan; '' jika tiada. */
  async function cari(slug) { if (!SLUG.test(String(slug || ''))) return ''; try { return String((await db.ref('kedaiNama/' + slug).once('value')).val() || ''); } catch (_) { return ''; } }
  /** Laluan pautan tanpa menulis apa-apa. */
  const laluan = (uid, s) => (s && padan(s.slug, asas(s.name)) ? '/' + s.slug : '/s/' + encodeURIComponent(uid));
  return { untuk, semua, cari, laluan, asas };
};
