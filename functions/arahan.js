/* MYRIDERKU — 💬 Arahan Terus kepada Rider (suis arahanRider, lalai MATI).
   Guna sembang pesanan sedia ada (chat.js). Modul ini hanya:
     1) memaklumkan peserta lain melalui notifikasi telefon apabila ada mesej baharu;
     2) memasukkan mesej WhatsApp pelanggan ke dalam sembang pesanan, dan balasan Rider/Kedai kembali ke WhatsApp;
     3) memaparkan arahan pelanggan pada kad pesanan Rider (orders/{id}/arahan), hanya selepas Rider menerima.
   Tidak menyentuh harga, alamat, status, wallet atau komisen. */
'use strict';
const bersih = (x, n) => String(x == null ? '' : x).replace(/[\u0000-\u001F\u007F]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const JALAN = ['diterima', 'diambil'];

module.exports = (db, deps) => {
  const val = async (p) => (await db.ref(p).once('value')).val();
  const now = () => (deps.now ? deps.now() : Date.now());
  const on = async () => !!(await deps.isOn('arahanRider'));
  const pick = (a) => require('./lembut').pick(a);

  /* Tiga mesej pelanggan terakhir pada kad Rider, supaya "terima kasih" tidak menutup arahan sebenar */
  async function kad(id) {
    const o = await val('orders/' + id); if (!o || !o.riderUid || !JALAN.includes(o.status)) return false;
    const m = Object.values((await val('chats/' + id + '/m')) || {}).filter((x) => x && x.role === 'customer' && x.text).sort((a, b) => a.at - b.at).slice(-3);
    if (!m.length) return false;
    await db.ref('orders/' + id + '/arahan').set({ t: m.map((x) => bersih(x.text, 160)).join('\n'), at: m[m.length - 1].at });
    return true;
  }
  async function notis(id, uid, peranan, dari, teks, info) {
    const t = now(), seen = Number(await val('chats/' + id + '/seen/' + uid)) || 0;
    if (t - seen < 6000) return;   // sembang sedang dibuka
    const tx = await db.ref('chats/' + id + '/nt/' + uid).transaction((x) => (x && t - Number(x) < 15000 ? undefined : t)); if (!tx.committed) return;
    const e = encodeURIComponent(id), url = peranan === 'rider' ? 'rider.html?chat=' + e : peranan === 'vendor' ? 'vendor.html' : info.ord ? 'customer-track.html?id=' + e + '&chat=1' : 'customer-shop.html?v=' + encodeURIComponent(info.vendorUid || '') + '&o=' + e;
    const title = { customer: pick(['💬 Pesanan daripada pelanggan', '🤍 Pelanggan menitipkan pesan']), rider: pick(['💬 Mesej daripada Rider anda', '🛵 Rider anda ada pesan']), vendor: '💬 Mesej daripada kedai', admin: '💬 Pasukan MYRIDERKU' }[dari] || '💬 Mesej baharu';
    await deps.push(uid, [peranan], { title, body: bersih(teks, 160), url, tag: 'chat-' + id, acts: [{ t: '💬 Balas', u: url }] });
  }
  /** Dipanggil selepas mesej sembang disimpan. Tidak pernah menggagalkan penghantaran mesej. */
  async function baru(id, uid, role, teks, info) {
    try {
      if (!(await on())) return;
      await Promise.all([role === 'customer' ? kad(id) : null,
        role !== 'customer' && deps.keWa ? deps.keWa(id, role, teks) : null,
        ...Object.entries(info.p).filter(([u, r]) => u !== uid && ['customer', 'rider', 'vendor'].includes(r)).map(([u, r]) => notis(id, u, r, role, teks, info))]);
    } catch (e) { console.warn('arahan:', e && e.message); }
  }
  /** Mesej WhatsApp pelanggan → sembang pesanan. Memulangkan 'rider' | 'vendor' | 'simpan' | null (null = bot guna cara lama). */
  async function dariWa(id, teks) {
    if (!(await on())) return null;
    const info = await deps.peserta(id).catch(() => null); if (!info || info.closed) return null;
    const cu = Object.keys(info.p).find((u) => info.p[u] === 'customer'); if (!cu) return null;
    const ada = (r) => Object.values(info.p).includes(r), text = bersih(teks, 500); if (!text) return null;
    await deps.simpan(id, cu, 'customer', text, info);
    return ada('rider') ? 'rider' : ada('vendor') ? 'vendor' : 'simpan';
  }
  /** Rider baru menerima pesanan: arahan yang ditinggalkan lebih awal terus dipaparkan & dimaklumkan */
  async function onOrder(id, b, a) {
    if (!a || !a.riderUid || !JALAN.includes(a.status) || (b && b.riderUid === a.riderUid) || !(await on())) return null;
    if (!(await kad(id))) return null;
    const t = await val('orders/' + id + '/arahan/t');
    return deps.push(a.riderUid, ['rider'], { title: pick(['💬 Pelanggan ada meninggalkan arahan', '🤍 Ada pesan daripada pelanggan']), body: bersih(t, 160), url: 'rider.html?chat=' + encodeURIComponent(id), tag: 'chat-' + id });
  }
  return { baru, dariWa, onOrder };
};
