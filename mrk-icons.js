/* MYRIDERKU 2027 — emoji kepada ikon garis yang seragam (visual sahaja).
   Menukar emoji dalam teks halaman kepada ikon SVG kecil yang mewarisi warna teks.
   Tidak menyentuh input, textarea, pilihan <select>, tajuk tab, notifikasi atau data yang disimpan.
   Simbol tipografi (✓ ★ ✕ › ➜ dsb.) dikekalkan. */
(function () {
  'use strict';
  if (window.__mrkIcons) return; window.__mrkIcons = 1;
  var P = {
    check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.6 2.6L16 9.5"/>',
    alert: '<path d="M10.3 3.9L2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    scooter: '<circle cx="5" cy="16.5" r="3"/><circle cx="19" cy="16.5" r="3"/><path d="M5 16.5h5.5l2.5-4.5h3.5l2.5 4.5"/><path d="M8.5 12h4.5"/><path d="M15 7.5h2.2l1.6 4.5"/><path d="M7 12l1.5-2.5h3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
    sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    chat: '<path d="M21 14.5a2 2 0 0 1-2 2H8l-4.5 4V5a2 2 0 0 1 2-2H19a2 2 0 0 1 2 2z"/>',
    cart: '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2.5 3.5h3l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21.5 8H6.4"/>',
    camera: '<path d="M4 7.5h3l1.8-2.5h6.4L17 7.5h3a1.5 1.5 0 0 1 1.5 1.5v9.5A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5V9A1.5 1.5 0 0 1 4 7.5z"/><circle cx="12" cy="13.5" r="3.5"/>',
    store: '<path d="M3.5 9L5 4h14l1.5 5"/><path d="M3.5 9h17v1.5a2.8 2.8 0 0 1-5.6 0 2.8 2.8 0 0 1-5.8 0 2.8 2.8 0 0 1-5.6 0z"/><path d="M5 13v7.5h14V13"/><path d="M10 20.5v-4.5h4v4.5"/>',
    box: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8.5l9 5 9-5V8"/><path d="M12 13v8.5"/>',
    xc: '<circle cx="12" cy="12" r="9"/><path d="M15 9l-6 6M9 9l6 6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M21.5 20a6.5 6.5 0 0 0-4-6"/>',
    bank: '<path d="M3 9.5L12 4l9 5.5"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8"/><path d="M3 20.5h18"/>',
    signal: '<path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19" r="1"/><path d="M1.5 9a15 15 0 0 1 21 0"/>',
    bell: '<path d="M6 8.5a6 6 0 0 1 12 0c0 6.5 3 8 3 8H3s3-1.5 3-8"/><path d="M10.3 20a1.9 1.9 0 0 0 3.4 0"/>',
    belloff: '<path d="M8.7 3.7A6 6 0 0 1 18 8.5c0 2.7.5 4.6 1.2 5.8M17 16.5H3s3-1.5 3-8c0-.5 0-.9.1-1.4"/><path d="M10.3 20a1.9 1.9 0 0 0 3.4 0M3 3l18 18"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h3"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    key: '<circle cx="7.5" cy="15.5" r="4"/><path d="M10.5 12.5L20 3M16 7l3 3M14 9l2 2"/>',
    receipt: '<path d="M5 3h14v18l-2.5-1.5L14 21l-2-1.5L10 21l-2.5-1.5L5 21z"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>',
    tag: '<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.4"/>',
    cash: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9.5v.01M18 14.5v.01"/>',
    wallet: '<path d="M19 7V5.5A1.5 1.5 0 0 0 17.5 4H5a2 2 0 0 0 0 4h14a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 20H5a2 2 0 0 1-2-2V6"/><path d="M16.5 14h.01"/>',
    heart: '<path d="M20.4 5.6a5 5 0 0 0-7.1 0L12 6.9l-1.3-1.3a5 5 0 0 0-7.1 7.1L12 21l8.4-8.3a5 5 0 0 0 0-7.1z"/>',
    call: '<path d="M21 16.5v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 1.1 3.7 2 2 0 0 1 3.1 1.5h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L7.1 9.4a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    flag: '<path d="M5 21V4M5 4h11l-1.5 4L16 12H5"/>',
    rain: '<path d="M17.5 15a4.5 4.5 0 0 0-1-8.9A6 6 0 0 0 5 8.5 3.8 3.8 0 0 0 6 15.9"/><path d="M8 18l-1 2.5M12 18l-1 2.5M16 18l-1 2.5"/>',
    cloud: '<path d="M17.5 19a4.5 4.5 0 0 0 0-9h-1.3A7 7 0 1 0 6 18.5"/><path d="M6 18.5h11.5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a6.5 6.5 0 0 0 11 11z"/>',
    save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-7H7v7M7 3v5h8"/>',
    clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.5h6V4M8.5 10h7M8.5 14h7M8.5 18h4"/>',
    edit: '<path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    basket: '<path d="M3 10h18l-1.8 9a2 2 0 0 1-2 1.5H6.8a2 2 0 0 1-2-1.5z"/><path d="M8 10l3-6M16 10l-3-6M9 14v3M15 14v3"/>',
    car: '<path d="M5 17h14v-4.5l-2-5H7l-2 5z"/><path d="M3 12.5h18"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/>',
    ban: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
    refresh: '<path d="M20.5 11A8.5 8.5 0 0 0 5.6 6.4L3.5 8.5"/><path d="M3.5 3.5v5h5"/><path d="M3.5 13a8.5 8.5 0 0 0 14.9 4.6l2.1-2.1"/><path d="M20.5 20.5v-5h-5"/>',
    bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 13.5v1M15 13.5v1M9.5 17h5"/><circle cx="12" cy="3.5" r="1"/>',
    money: '<circle cx="12" cy="12" r="9"/><path d="M15 9.2c-.6-.8-1.7-1.2-3-1.2-1.7 0-3 .8-3 2s1.3 1.6 3 2 3 .9 3 2.1-1.3 2-3 2c-1.4 0-2.6-.5-3.2-1.4M12 6.5v11"/>',
    sos: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6"/>',
    trash: '<path d="M3.5 6h17M8.5 6V4h7v2M6 6l1 14h10l1-14"/>',
    home: '<path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    link: '<path d="M10 13.5a4.5 4.5 0 0 0 6.4.4l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.7 1.7"/><path d="M14 10.5a4.5 4.5 0 0 0-6.4-.4l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.7-1.7"/>',
    medal: '<circle cx="12" cy="15" r="6"/><path d="M8.5 9.5L6 2.5M15.5 9.5L18 2.5M9 2.5h6"/>',
    shield: '<path d="M12 21.5s8-3.5 8-10V5l-8-3-8 3v6.5c0 6.5 8 10 8 10z"/>',
    shieldok: '<path d="M12 21.5s8-3.5 8-10V5l-8-3-8 3v6.5c0 6.5 8 10 8 10z"/><path d="M8.5 11.8l2.4 2.4L15.5 9.6"/>',
    plus: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8.5h14V12M12 8v12.5M12 8S10.5 3 8 3.5 7.5 8 12 8zM12 8s1.5-5 4-4.5S16.5 8 12 8z"/>',
    megaphone: '<path d="M3 10.5v3a1.5 1.5 0 0 0 1.5 1.5H7l7 4.5V4.5L7 9H4.5A1.5 1.5 0 0 0 3 10.5z"/><path d="M18 9a4 4 0 0 1 0 6"/>',
    wrench: '<path d="M14.7 6.3a4.5 4.5 0 0 0 5.7 5.7L12.5 20a2.1 2.1 0 0 1-3-3l8-7.9a4.5 4.5 0 0 0-5.7-5.7l2.9 2.9z"/>',
    food: '<path d="M7 2.5v19M4 2.5v5.5a3 3 0 0 0 6 0V2.5M17 21.5V2.5c-2.5 1-4 4-4 8h4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20.5 20.5l-4.5-4.5"/>',
    trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5M12 14v4M8 21h8M9.5 18h5"/>',
    map: '<path d="M9 4L3 6.5v14L9 18l6 2.5 6-2.5v-14L15 6.5z"/><path d="M9 4v14M15 6.5v14"/>',
    hand: '<path d="M11 17l-2.5-2.5a2 2 0 0 1 2.8-2.8L13 13.4M7.5 12.5L3 8l3.5-3.5L11 9"/><path d="M13 13.4l3.8-3.8a2 2 0 0 1 2.8 2.8L13 19a3 3 0 0 1-4.2 0L7 17.2"/><path d="M17 8l1.5-1.5L22 10"/>',
    pill: '<rect x="2.6" y="8.5" width="18.8" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="M8.7 8.7l6.6 6.6"/>',
    mail: '<rect x="2.5" y="4.5" width="19" height="15" rx="2"/><path d="M3 6.5l9 6.5 9-6.5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18z"/>',
    image: '<rect x="3" y="3.5" width="18" height="17" rx="2"/><circle cx="8.5" cy="9" r="1.8"/><path d="M21 15.5l-5-5L5 20.5"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    building: '<rect x="4" y="2.5" width="16" height="19" rx="1.5"/><path d="M9 21.5v-4h6v4M8.5 6.5h.01M12 6.5h.01M15.5 6.5h.01M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01M8.5 14h.01M12 14h.01M15.5 14h.01"/>',
    palette: '<path d="M12 21.5a9.5 9.5 0 1 1 9.5-9.5c0 2.6-2.1 4-4.4 4H15a2 2 0 0 0-1.5 3.3c.4.5.5 1.2.1 1.7-.4.4-1 .5-1.6.5z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10.5" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
    shirt: '<path d="M8 3l-5 3 2 4.5 2-1V21h10V9.5l2 1L21 6l-5-3a4 4 0 0 1-8 0z"/>',
    eye: '<path d="M1.5 12S5.5 4.5 12 4.5 22.5 12 22.5 12 18.5 19.5 12 19.5 1.5 12 1.5 12z"/><circle cx="12" cy="12" r="3"/>',
    headset: '<path d="M3.5 15v-3a8.5 8.5 0 0 1 17 0v3"/><rect x="2.5" y="14" width="4.5" height="6" rx="1.5"/><rect x="17" y="14" width="4.5" height="6" rx="1.5"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
    volume: '<path d="M11 5L6 9H2.5v6H6l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
    coin: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/>',
    bag: '<path d="M5.5 7.5h13l-1 13.5H6.5z"/><path d="M9 7.5V6a3 3 0 0 1 6 0v1.5"/>',
    cal: '<rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
    walk: '<circle cx="13" cy="4" r="1.8"/><path d="M9 21l2.5-6.5L14 16v5M7.5 11l2.5-3.5h3.5l2 3.5 2.5 1M11.5 14.5L13 8"/>',
    ruler: '<path d="M3 16.5L16.5 3l4.5 4.5L7.5 21z"/><path d="M7.5 12.5l2 2M10.5 9.5l2 2M13.5 6.5l2 2"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    note: '<path d="M14 2.5H6a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8.5z"/><path d="M14 2.5v6h6M8 13h8M8 17h5"/>',
    chart: '<path d="M3 3.5v17h17.5"/><path d="M7.5 16v-4M12 16V8M16.5 16v-6.5"/>',
    down: '<path d="M12 3.5v12M7 11l5 5 5-5M4 20.5h16"/>',
    up: '<path d="M12 20.5v-12M7 13l5-5 5 5M4 3.5h16"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.3 9a2.8 2.8 0 0 1 5.4 1c0 2-2.7 2.5-2.7 4M12 17.5h.01"/>',
    rocket: '<path d="M12 15l-3-3c1.5-4.5 5-8.5 11.5-8.5 0 6.5-4 10-8.5 11.5z"/><path d="M9 12H5l2.5-3.5H11M12 15v4l3.5-2.5V13M5.5 16.5c-1.5 1-2 4-2 4s3-.5 4-2"/>',
    file: '<path d="M14 2.5H6a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8.5z"/><path d="M14 2.5v6h6"/>',
    pause: '<rect x="6" y="4.5" width="4" height="15" rx="1"/><rect x="14" y="4.5" width="4" height="15" rx="1"/>',
    mosque: '<path d="M4 21V12a8 8 0 0 1 16 0v9M2.5 21h19M12 4V2M9 21v-4a3 3 0 0 1 6 0v4"/>',
    leaf: '<path d="M11 20A7 7 0 0 1 4 13c0-6 5-9.5 16-10-.5 11-4 16-9 17z"/><path d="M4 20c3-5 6-8 11-11"/>',
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9.5h.01M15 9.5h.01"/>',
    dot: null
  };
  var C = { ok: '#12B76A', warn: '#F79009', bad: '#F04438', or: '#D3122A', y: '#EAB308', g: '#94A3B8' };
  /* emoji -> [ikon, warna pilihan] */
  var E = {
    '✅': ['check', C.ok], '⚠': ['alert', C.warn], '📍': ['pin'], '🛵': ['scooter'], '🏍': ['scooter'], '⏳': ['clock'], '⌛': ['clock'], '🕒': ['clock'], '🕘': ['clock'], '⏰': ['clock'],
    '📲': ['phone'], '📱': ['phone'], '⭐': ['star', C.y], '🌟': ['star', C.y], '🎉': ['sparkle', C.or], '✨': ['sparkle', C.or], '💬': ['chat'], '🗣': ['chat'], '🛒': ['cart'], '📷': ['camera'], '📸': ['camera'],
    '🏪': ['store'], '🏬': ['store'], '📦': ['box'], '❌': ['xc', C.bad], '👤': ['user'], '🧑‍💼': ['user'], '🧑‍✈️': ['user'], '👥': ['users'], '🏦': ['bank'], '📡': ['signal'], '🔔': ['bell'], '🛎': ['bell'], '🔕': ['belloff'],
    '💳': ['card'], '🔒': ['lock'], '🔐': ['lock'], '🔑': ['key'], '🧾': ['receipt'], '🏷': ['tag'], '💵': ['cash'], '💸': ['cash'], '💰': ['money'], '🪙': ['coin'], '👛': ['wallet'], '💼': ['wallet'],
    '💛': ['heart', C.or], '❤': ['heart', C.bad], '💖': ['heart', C.or], '💚': ['heart', C.ok], '🤍': ['heart'], '💝': ['heart', C.or], '📞': ['call'], '☎': ['call'], '🏁': ['flag'], '📌': ['pin'],
    '🌧': ['rain'], '☁': ['cloud'], '⛅': ['cloud'], '☀': ['sun', C.y], '🌙': ['moon'], '💾': ['save'], '📋': ['clip'], '📝': ['note'], '✏': ['edit'], '🧺': ['basket'], '🚗': ['car'], '🚫': ['ban', C.bad], '⛔': ['ban', C.bad],
    '🔁': ['refresh'], '🔄': ['refresh'], '🤖': ['bot'], '🆘': ['sos', C.bad], '🚨': ['alert', C.bad], '🗑': ['trash'], '🏠': ['home'], '🎯': ['target'], '🔗': ['link'], '🏅': ['medal', C.or], '🥉': ['medal', C.or], '🏆': ['trophy', C.or],
    '🚔': ['shield'], '🛡': ['shieldok'], '➕': ['plus'], '🎁': ['gift'], '🎟': ['tag'], '📢': ['megaphone'], '🛠': ['wrench'], '🔧': ['wrench'], '🔌': ['wrench'], '🍴': ['food'], '🍽': ['food'], '🍱': ['food'], '🍔': ['food'], '👨‍🍳': ['food'],
    '🔍': ['search'], '🔎': ['search'], '🗺': ['map'], '🧭': ['compass'], '🤝': ['hand'], '🤲': ['hand'], '💊': ['pill'], '✉': ['mail'], '📧': ['mail'], '📮': ['mail'], '🌐': ['globe'], '🖼': ['image'], '🎨': ['palette'],
    '⚙': ['gear'], '🏢': ['building'], '👕': ['shirt'], '👗': ['shirt'], '👁': ['eye'], '🎧': ['headset'], '🔳': ['qr'], '🔊': ['volume'], '🛍': ['bag'], '📅': ['cal'], '🗓': ['cal'], '🚶': ['walk'], '📏': ['ruler'],
    '📊': ['chart'], '⬇': ['down'], '📤': ['up'], '⬆': ['up'], '❓': ['help'], '🚀': ['rocket'], '📄': ['file'], '📚': ['file'], '⏸': ['pause'], '🕌': ['mosque'], '🌱': ['leaf'], '🌾': ['leaf'], '🌸': ['leaf'], '💐': ['leaf'],
    '😊': ['smile'], '🙂': ['smile'], '💪': ['smile'], '💄': ['sparkle'], '🆕': ['sparkle', C.or], '🟢': ['dot', C.ok], '🔴': ['dot', C.bad], '🟡': ['dot', C.y], '🟠': ['dot', C.or], '⚪': ['dot', C.g], '🔷': ['dot', '#2563EB'],
    '☕': ['food'], '🧋': ['food'], '🎂': ['gift'], '🐟': ['food'], '🍼': ['bag'], '🐶': ['smile'], '⚖': ['chart'], '🗄': ['box']
  };
  var keys = Object.keys(E).sort(function (a, b) { return b.length - a.length; });
  var RX = new RegExp('(' + keys.map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')\\uFE0F?', 'g');
  var css = '.mki{display:inline-block;width:1.15em;height:1.15em;vertical-align:-.2em;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;margin:0 .05em}'
    + '.mki-dot{display:inline-block;width:.62em;height:.62em;border-radius:50%;vertical-align:.05em;margin:0 .15em;flex:none}';
  var st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);
  var NS = 'http://www.w3.org/2000/svg';
  function make(e) {
    var m = E[e]; if (!m) return null;
    if (m[0] === 'dot') { var d = document.createElement('span'); d.className = 'mki-dot'; d.style.background = m[1]; d.setAttribute('aria-hidden', 'true'); return d; }
    var s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'mki'); s.setAttribute('aria-hidden', 'true');
    if (m[1]) s.style.color = m[1];
    s.innerHTML = P[m[0]]; return s;
  }
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, OPTION: 1, SELECT: 1, TITLE: 1, NOSCRIPT: 1, CODE: 1, PRE: 1 };
  function skip(el) {
    for (var n = el; n && n.nodeType === 1; n = n.parentNode) {
      if (SKIP[n.tagName] || n.namespaceURI === NS || n.isContentEditable || (n.hasAttribute && n.hasAttribute('data-noicon'))) return true;
    }
    return false;
  }
  function fix(t) {
    var v = t.nodeValue; if (!v) return; RX.lastIndex = 0; if (!RX.test(v)) return;
    var p = t.parentNode; if (!p || skip(p)) return;
    RX.lastIndex = 0; var f = document.createDocumentFragment(), last = 0, m;
    while ((m = RX.exec(v))) {
      if (m.index > last) f.appendChild(document.createTextNode(v.slice(last, m.index)));
      var ic = make(m[1]); if (ic) f.appendChild(ic); else f.appendChild(document.createTextNode(m[0]));
      last = m.index + m[0].length;
    }
    if (last < v.length) f.appendChild(document.createTextNode(v.slice(last)));
    p.replaceChild(f, t);
  }
  function scan(root) {
    if (!root) return;
    if (root.nodeType === 3) return fix(root);
    if (root.nodeType !== 1 && root.nodeType !== 11) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), list = [], n;
    while ((n = w.nextNode())) { if (n.nodeValue && /[\u2300-\u27BF\uD83C-\uD83E]/.test(n.nodeValue)) list.push(n); }
    list.forEach(fix);
  }
  var q = [], sched = false;
  function flush() { sched = false; var a = q; q = []; a.forEach(function (n) { if (n.isConnected) scan(n); }); }
  function push(n) { q.push(n); if (!sched) { sched = true; (window.requestAnimationFrame || setTimeout)(flush); } }
  function start() {
    scan(document.body);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === 'characterData') push(m.target);
        else for (var i = 0; i < m.addedNodes.length; i++) push(m.addedNodes[i]);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
