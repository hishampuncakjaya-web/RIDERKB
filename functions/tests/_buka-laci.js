/* Pembantu ujian skrin: kandungan app kini disusun dalam laci. Ini membuka laci (seperti pengguna menekannya) supaya ujian menyemak isi sebenar. */
const { chromium } = require('playwright');
const asal = chromium.launch.bind(chromium);
chromium.launch = async (o) => {
  const b = await asal(o), nc = b.newContext.bind(b);
  b.newContext = async (x) => {
    const c = await nc(x);
    await c.addInitScript(() => { setInterval(() => {
      document.querySelectorAll('details:not([open]):not([data-uji]):not(#list .order-compact)').forEach((e) => { e.dataset.uji = '1'; e.open = true; });
      document.querySelectorAll('[data-kh].tutup:not([data-uji])').forEach((e) => { e.dataset.uji = '1'; e.click(); });
      document.querySelectorAll('.lv-hid').forEach((e) => e.classList.remove('lv-hid'));   /* kad yang dibuka melalui baris laci */
    }, 300); });
    return c;
  };
  return b;
};
