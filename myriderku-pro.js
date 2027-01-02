/* MYRIDERKU PRO V2 — komponen antara muka bersama (Customer / Rider / Vendor / Admin).
   - MRPro.grid(el, tiles)        : grid menu ikon garis (gaya app penghantaran profesional)
   - MRPro.ai(role)               : MYRIDERKU AI (aiStatus/aiAsk; fail-closed — papar "belum aktif" jika tiada konfigurasi)
   - MRPro.perf(role)             : Mata Prestasi, Peringkat & Carta Ranking (perfMe/perfBoard — data pelayan sebenar)
   - MRPro.wallet(opts)           : Wallet — Keluarkan & Sejarah aktif; Top Up / Pindah / Modal Pusingan / Beli guna Baki DIKUNCI (AKAN DATANG)
   - MRPro.share(opts)            : kongsi pautan ke WhatsApp/Facebook/Telegram/X/TikTok/Instagram/YouTube (manual; tiada iklan automatik)
   Tiada transaksi kewangan dibuat oleh modul ini. Semua data datang dari callable backend. */
(function (g) {
  if (g.MRPro) return;
  var d = document;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var P = {
    order: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    box: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/>',
    promo: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/>',
    store: '<path d="M4 10v10h16V10"/><path d="M3 10 5 4h14l2 6c0 1.7-1.3 3-3 3s-3-1.3-3-3c0 1.7-1.3 3-3 3s-3-1.3-3-3c0 1.7-1.3 3-3 3s-3-1.3-3-3z"/><path d="M10 20v-5h4v5"/>',
    wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2"/><path d="M6 6l9-3 2 3"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 20c.6-3.4 2.8-5.5 5.5-5.5s4.9 2.1 5.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.6c2.4.2 4 2 4.5 5"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6"/>',
    ai: '<rect x="5" y="7" width="14" height="11" rx="4"/><path d="M12 3v4M9 12h.01M15 12h.01M9.5 15h5"/><path d="M3 11v3M21 11v3"/>',
    share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4"/>',
    bank: '<path d="M3 10 12 4l9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    plus: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    swap: '<path d="M7 7h12l-3-3M17 17H5l3 3"/>',
    cycle: '<path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3"/><path d="M18 3v4h-4M6 21v-4h4"/>',
    cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/><path d="M3 4h2l2.4 11h11L21 8H6.2"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>',
    bike: '<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M6 17h6l3-6h-4M15 11l3 6M13 7h3"/>',
    truck: '<path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    gift: '<rect x="3" y="9" width="18" height="12" rx="1"/><path d="M3 13h18M12 9v12M12 9C10 5 6.5 5 6.5 7.3 6.5 9 12 9 12 9zm0 0c2-4 5.5-4 5.5-1.7C17.5 9 12 9 12 9z"/>',
    map: '<path d="M12 21s-6-5.4-6-11a6 6 0 0 1 12 0c0 5.6-6 11-6 11z"/><circle cx="12" cy="10" r="2.3"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
    food: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 0-3 2.5-3 6h3v12"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    send: '<path d="M4 12 20 4l-6 16-3-7z"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    feed: '<path d="M4 5h16v10H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    heart: '<path d="M12 20s-7-4.4-8.6-9A4.6 4.6 0 0 1 12 6.5 4.6 4.6 0 0 1 20.6 11C19 15.6 12 20 12 20z"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    cmt: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
    img: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-8 9"/>',
    more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>'
  };
  var I = function (k, sz) { return '<svg viewBox="0 0 24 24" width="' + (sz || 24) + '" height="' + (sz || 24) + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[k] || P.help) + '</svg>'; };
  var MASCOT = 'myriderku-mark-tile.png';

  var css = ''
    + '.mrp-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:10px 0 14px}'
    + '.mrp-t{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;background:#fff;border:1px solid #f0e3e3;border-radius:18px;padding:12px 4px 10px;font:inherit;font-size:11.5px;font-weight:800;color:#4A0B13;text-align:center;line-height:1.2;box-shadow:0 6px 16px rgba(74,11,19,.06);cursor:pointer;min-height:86px;text-decoration:none}a.mrp-t,a.mrp-t:visited,a.mrp-row,a.mrp-row:visited,.mrp-soc a,.mrp-soc a:visited{color:#4A0B13!important;text-decoration:none!important}'
    + '.mrp-t:active{transform:scale(.97)}'
    + '.mrp-i{width:42px;height:42px;border-radius:14px;display:grid;place-items:center;color:#fff;background:linear-gradient(145deg,#E8333F,#9B0D1B);box-shadow:0 6px 14px rgba(211,18,42,.25)}'
    + '.mrp-t.gold .mrp-i{background:linear-gradient(145deg,#2C5A85,#4A0B13);color:#fff;box-shadow:0 6px 14px rgba(211,18,42,.3)}'
    + '.mrp-t.navy .mrp-i{background:linear-gradient(145deg,#24386a,#4A0B13);box-shadow:0 6px 14px rgba(74,11,19,.25)}'
    + '.mrp-t.soon{opacity:.82}.mrp-t.soon .mrp-i{background:linear-gradient(145deg,#c9ced8,#9aa3b2);box-shadow:none}'
    + '.mrp-b{position:absolute;top:-6px;right:-2px;background:#D3122A;color:#2b1d00;font-size:8.5px;font-weight:900;letter-spacing:.3px;padding:2px 6px;border-radius:999px;white-space:nowrap}'
    + '.mrp-n{position:absolute;top:4px;right:4px;background:#D3122A;color:#fff;font-size:9px;font-weight:800;letter-spacing:.02em;min-width:16px;height:16px;border-radius:8px;display:grid;place-items:center;padding:0 4px}'
    + '.mrp-ov{position:fixed;inset:0;background:rgba(5,11,28,.55);z-index:9500;display:flex;align-items:flex-end;justify-content:center;animation:mrpF .18s}'
    + '.mrp-sh{background:#f7f8fb;width:100%;max-width:560px;max-height:92vh;border-radius:24px 24px 0 0;display:flex;flex-direction:column;overflow:hidden;animation:mrpU .22s;font-family:inherit;color:#4A0B13}'
    + '.mrp-hd{display:flex;align-items:center;gap:10px;padding:14px 16px;background:linear-gradient(130deg,#4A0B13,#6B0F1B 60%,#9B0D1B);color:#fff}'
    + '.mrp-hd h3,html body .mrp-sh .mrp-hd h3{margin:0;font-size:17px;flex:1;color:#fff!important}.mrp-hd img{width:40px;height:40px}'
    + '.mrp-x{background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.35);color:#fff;border-radius:12px;width:38px;height:38px;display:grid;place-items:center;cursor:pointer}'
    + '.mrp-bd{padding:14px 16px 20px;overflow:auto;flex:1}'
    + '.mrp-c{background:#fff;border-radius:18px;padding:14px;margin-bottom:12px;box-shadow:0 4px 14px rgba(74,11,19,.06)}'
    + '.mrp-row{display:flex;align-items:center;gap:12px;padding:12px 4px;border-bottom:1px solid #eef0f4;font-weight:700;font-size:14.5px;color:#4A0B13;text-decoration:none;background:none;border-left:0;border-right:0;border-top:0;width:100%;font-family:inherit;text-align:left;cursor:pointer}'
    + '.mrp-row:last-child{border-bottom:0}[data-tuslot]>.mrp-row:last-child{border-bottom:1px solid #eef0f4}.mrp-row .mrp-i{width:36px;height:36px;border-radius:12px;flex:none}.mrp-row>span:not(.mrp-i):not(.mrp-pill){flex:1}.mrp-pill{flex:none}.mrp-row small{display:block;color:#6b7590;font-weight:600;font-size:12px}'
    + '.mrp-row.soon{color:#6b7590}.mrp-row.soon .mrp-i{background:linear-gradient(145deg,#c9ced8,#9aa3b2);box-shadow:none}'
    + '.mrp-pill{background:#D3122A;color:#2b1d00;font-size:10px;font-weight:900;padding:3px 8px;border-radius:999px;white-space:nowrap}'
    + '.mrp-bal{position:relative;overflow:hidden;background:radial-gradient(120% 140% at 100% 0,rgba(211,18,42,.55),rgba(211,18,42,0) 55%),linear-gradient(135deg,#4A0B13,#22050A);color:#fff;border-radius:20px;padding:18px 18px 16px;margin-bottom:12px;box-shadow:0 12px 26px rgba(18,40,63,.28)}'
    + '.mrp-bal small{display:block;color:rgba(255,255,255,.86)!important;opacity:1!important;font-size:13px;font-weight:600;letter-spacing:.02em}'
    + '.mrp-bal b{display:block;color:#fff!important;font-size:32px;font-weight:800;letter-spacing:-.01em;margin:6px 0 4px;font-variant-numeric:tabular-nums}'
    + '.mrp-bal .mrp-bs{color:rgba(255,255,255,.78)!important;font-weight:500;letter-spacing:0}.mrp-bal b.ld{font-size:16px;font-weight:600;color:rgba(255,255,255,.8)!important;margin:12px 0 8px}'
    + '.mrp-note{font-size:12.5px;color:#5b6479;line-height:1.5}'
    + '.mrp-kom{background:#fff;border:1px solid #e6e9f0;border-radius:16px;padding:12px;margin:12px 0;box-shadow:0 2px 10px rgba(74,11,19,.05)}'
    + '.mrp-kh{display:flex;align-items:center;gap:10px;text-decoration:none;color:#4A0B13}.mrp-kh .mrp-i{width:42px;height:42px;border-radius:12px;background:linear-gradient(135deg,#E8333F,#9B0D1B);color:#fff;display:grid;place-items:center;flex:none}'
    + '.mrp-kh span b{display:block;font-size:15px}.mrp-kh small{color:#5f6b7f;font-size:12px}.mrp-kb{margin-left:auto;background:#D3122A;color:#fff;border-radius:99px;padding:4px 9px;font:800 12px system-ui;display:flex;gap:4px;align-items:center}.mrp-kb.z{background:#eef1f6;color:#5f6b7f}'
    + '.mrp-kl{margin:10px 0 8px;font-size:13px;color:#3b4a66}.mrp-kl a,.mrp-kl span{display:block;color:#3b4a66;text-decoration:none;padding:6px 0;border-top:1px dashed #e6e9f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mrp-kl b{color:#4A0B13}'
    + '.mrp-kc{display:flex;gap:6px;flex-wrap:wrap}.mrp-kc a{display:flex;align-items:center;gap:5px;text-decoration:none;color:#4A0B13;background:#fff8e6;border:1px solid #f0d58a;border-radius:99px;padding:6px 11px;font:700 12.5px system-ui}'
    + '.mrp-tabs{display:flex;gap:8px;margin:4px 0 10px}.mrp-tabs button{flex:1;border:1px solid #e3e6ee;background:#fff;border-radius:12px;padding:9px;font:inherit;font-weight:800;color:#4A0B13;cursor:pointer}.mrp-tabs button.on{background:#D3122A;color:#fff;border-color:#D3122A}'
    + '.mrp-tier{border-radius:20px;padding:16px;color:#fff;margin-bottom:12px;position:relative;overflow:hidden}'
    + '.mrp-tier.gangsa{background:linear-gradient(130deg,#8a4b21,#c17a3f)}.mrp-tier.perak{background:linear-gradient(130deg,#5d6676,#a9b2c0)}.mrp-tier.emas{background:linear-gradient(130deg,#8E6B12,#D3122A 60%,#f3d772);color:#2b1d00}.mrp-tier.platinum{background:linear-gradient(130deg,#4A0B13,#3a4f86)}'
    + '.mrp-tier h4{margin:0;font-size:24px;color:inherit}.mrp-tier small,.mrp-tier div{color:inherit!important}.mrp-tier small{opacity:.92;font-weight:700}.mrp-bar{height:8px;background:rgba(255,255,255,.35);border-radius:9px;margin-top:10px;overflow:hidden}.mrp-bar i{display:block;height:100%;background:#fff;border-radius:9px}'
    + '.mrp-st{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.mrp-st div{background:#fff;border-radius:14px;padding:10px;text-align:center;box-shadow:0 4px 12px rgba(74,11,19,.05)}.mrp-st b{display:block;font-size:19px;color:#D3122A}.mrp-st small{font-size:11px;color:#5b6479;font-weight:700;display:block;line-height:1.3}'
    + '.mrp-lb{display:flex;align-items:center;gap:10px;padding:10px 4px;border-bottom:1px solid #eef0f4;font-size:14px}.mrp-lb.me{background:#FDEFE7;border-radius:12px;padding:10px 8px}'
    + '.mrp-rk{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-weight:900;background:#eef0f4;color:#4A0B13;flex:none}.mrp-rk.r1{background:#D3122A;color:#2b1d00}.mrp-rk.r2{background:#c0c6d0}.mrp-rk.r3{background:#c17a3f;color:#fff}'
    + '.mrp-lb span{flex:1;font-weight:800}.mrp-lb em{font-style:normal;color:#5b6479;font-size:12px;display:block;font-weight:600}.mrp-lb b{color:#D3122A}'
    + '.mrp-chat{display:flex;flex-direction:column;gap:8px;min-height:200px}'
    + '.mrp-m{max-width:86%;padding:10px 12px;border-radius:16px;font-size:14.5px;line-height:1.5;white-space:pre-wrap;word-wrap:break-word}'
    + '.mrp-m.u{align-self:flex-end;background:#D3122A;color:#fff;border-bottom-right-radius:4px}.mrp-m.a{align-self:flex-start;background:#fff;border:1px solid #eceff4;border-bottom-left-radius:4px}'
    + '.mrp-fab{position:fixed;right:14px;z-index:9990;width:58px;height:58px;border-radius:50%;border:3px solid #fff;padding:0;background:linear-gradient(135deg,#E8333F,#7A0A16);box-shadow:0 8px 22px rgba(122,10,22,.38);display:grid;place-items:center;touch-action:none;cursor:pointer;color:#fff}'
    + '.mrp-fab img{width:40px;height:40px;border-radius:50%;background:#fff;pointer-events:none}.mrp-fab span{position:absolute;bottom:-6px;left:50%;transform:translateX(-50%);background:#0F1B3D;color:#fff;font:800 9px/1 system-ui;padding:3px 6px;border-radius:8px;white-space:nowrap;pointer-events:none}'
    + '.mrp-sd{display:block}.mrp-sd .mrp-hero{position:relative;overflow:hidden;border-radius:20px;padding:16px 16px 14px;color:#fff;background:linear-gradient(135deg,#C8102E,#7A0A16 60%,#0F1B3D);box-shadow:0 10px 24px rgba(122,10,22,.25)}'
    + '.mrp-sd .mrp-hero b{display:block;font-size:19px;font-weight:900;line-height:1.25}.mrp-sd .mrp-hero p{margin:6px 0 10px;font-size:13px;opacity:.9;line-height:1.45}.mrp-sd .mrp-hero .mrp-st{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;position:relative;z-index:1}.mrp-sd .mrp-hero .mrp-st span{text-align:center;white-space:nowrap;color:#fff;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.25);border-radius:99px;padding:4px 10px;font-size:12px;font-weight:800}'
    + '.mrp-sd .mrp-hero:after{content:"";position:absolute;right:-30px;top:-30px;width:120px;height:120px;border-radius:50%;background:rgba(242,201,76,.18)}'
    + '.mrp-sd .mrp-cd{background:#fff;border-radius:18px;padding:14px;margin-top:12px;box-shadow:0 4px 14px rgba(15,27,61,.06);border:1px solid #f1e6e0}.mrp-sd .mrp-cd h4{margin:0 0 8px;font-size:14px;font-weight:900;color:#0F1B3D;display:flex;align-items:center;gap:8px}.mrp-sd .mrp-cd h4 i{font-style:normal;width:22px;height:22px;border-radius:50%;background:#C8102E;color:#fff;font-size:12px;display:inline-grid;place-items:center}'
    + '.mrp-sd label{display:block;font-weight:800;font-size:12.5px;margin:10px 0 6px;color:#5b6479}.mrp-sd input,.mrp-sd select,.mrp-sd textarea{width:100%;box-sizing:border-box;border:1.5px solid #e6e8ee;border-radius:14px;padding:11px 12px;font:inherit;font-size:15px;background:#fafbfc;color:#0F1B3D}.mrp-sd input:focus,.mrp-sd select:focus,.mrp-sd textarea:focus{outline:0;border-color:#E8333F;background:#fff}'
    + '.mrp-sd textarea{min-height:170px;resize:vertical;line-height:1.5}.mrp-sd .mrp-pl{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.mrp-sd .mrp-pl button{border:1.5px solid #e6e8ee;background:#fff;border-radius:12px;padding:9px 2px;font-weight:800;font-size:12px;color:#0F1B3D;cursor:pointer}.mrp-sd .mrp-pl button.on{border-color:#C8102E;background:#FFF1EE;color:#C8102E}'
    + '.mrp-btn{width:100%;margin-top:10px;border:0;border-radius:14px;padding:13px;font-weight:900;font-size:15px;color:#fff;background:linear-gradient(135deg,#E8333F,#9B0D1B);cursor:pointer;box-shadow:0 6px 14px rgba(200,16,46,.22)}.mrp-btn.navy{background:linear-gradient(135deg,#0F1B3D,#2B3C7A);box-shadow:0 6px 14px rgba(15,27,61,.25)}'
    + 'body:has(.mrp-ov) .mrp-fab{display:none}.mrp-fab.mrp-sorok{display:none!important}'
    + '.mrp-fab.mrp-prof{background:linear-gradient(135deg,#FFD9C9,#E8333F)}.mrp-fab.mrp-prof>svg{border-radius:50%;pointer-events:none}'
    + '.mrp-hero .mrp-pf{height:150px;width:110px;margin:0 auto}.mrp-m .mrp-pf{height:74px;width:54px;margin-bottom:4px}.mrp-sorokbtn{display:block;margin:12px auto 0;background:none;border:0;color:#5b6479;text-decoration:underline;font:700 12.5px system-ui;cursor:pointer}'
    + '.mrp-btn.alt{background:#fff;color:#7A0A16;border:1.5px solid #F5CBAE;box-shadow:none}.mrp-btn:disabled{opacity:.55}.mrp-sd .mrp-acts{display:grid;grid-template-columns:1fr 1fr;gap:8px}.mrp-sd .mrp-acts .mrp-btn{font-size:14px;padding:11px 6px}.mrp-sd .mrp-msg{font-size:13px;color:#5b6479;margin-top:8px;min-height:0}.mrp-sd .mrp-msg:empty{display:none}'
    + '.mrp-chips{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.mrp-chips button{border:1px solid #F5CBAE;background:#FDECEE;color:#3b2a00;border-radius:999px;padding:7px 11px;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer}'
    + '.mrp-in{display:flex;gap:8px;padding:10px 12px;background:#fff;border-top:1px solid #eceff4}.mrp-in input{flex:1;border:1px solid #dfe3ea;border-radius:14px;padding:12px;font:inherit;font-size:15px;min-width:0}'
    + '.mrp-in button{background:linear-gradient(135deg,#E8333F,#9B0D1B);color:#fff;border:0;border-radius:14px;width:48px;display:grid;place-items:center;cursor:pointer}.mrp-in button:disabled{opacity:.5}'
    + '.mrp-hero{text-align:center;padding:8px 0 4px}.mrp-hero img{width:120px;height:120px}'
    + '.mrp-soc{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.mrp-soc a,.mrp-soc button{display:flex;flex-direction:column;align-items:center;gap:6px;font:inherit;font-size:11.5px;font-weight:800;color:#4A0B13;text-decoration:none;background:none;border:0;cursor:pointer}'
    + '.mrp-soc i{width:48px;height:48px;border-radius:14px;display:grid;place-items:center;color:#fff;font-style:normal;font-weight:900;font-size:17px}'
    + '.mrp-toast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#4A0B13;color:#fff;padding:11px 16px;border-radius:14px;font-size:14px;z-index:9600;max-width:90vw;text-align:center;box-shadow:0 10px 24px rgba(0,0,0,.25)}'
    + '@keyframes mrpU{from{transform:translateY(40px);opacity:.4}to{transform:none;opacity:1}}@keyframes mrpF{from{opacity:0}to{opacity:1}}';
  var st = d.createElement('style'); st.textContent = css; (d.head || d.documentElement).appendChild(st);

  function toast(t) { var e = d.createElement('div'); e.className = 'mrp-toast'; e.textContent = t; d.body.appendChild(e); setTimeout(function () { e.remove(); }, 3200); return e; }
  function api() { if (!g.MYRIDERKU_V81) throw new Error('Sambungan backend belum dimuat.'); return g.MYRIDERKU_V81; }
  function errMsg(e) { return e && e.message ? String(e.message) : 'Ralat sambungan.'; }

  function sheet(title, html, opt) {
    opt = opt || {};
    var ov = d.createElement('div'); ov.className = 'mrp-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', title);
    ov.innerHTML = '<div class="mrp-sh"><div class="mrp-hd">' + (opt.mascot ? '<img src="' + MASCOT + '" alt="">' : '') + '<h3>' + esc(title) + '</h3><button class="mrp-x" type="button" aria-label="Tutup">' + I('x', 20) + '</button></div><div class="mrp-bd">' + html + '</div>' + (opt.foot || '') + '</div>';
    var close = function () { ov.remove(); d.removeEventListener('keydown', key); if (opt.onClose) opt.onClose(); };
    var key = function (e) { if (e.key === 'Escape') close(); };
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    ov.querySelector('.mrp-x').onclick = close; d.addEventListener('keydown', key);
    d.body.appendChild(ov); return { el: ov, bd: ov.querySelector('.mrp-bd'), close: close };
  }

  /* ---------- Grid menu ---------- */
  function grid(el, tiles) {
    if (!el) return null;
    var w = d.createElement('div'); w.className = 'mrp-grid';
    tiles.forEach(function (t) {
      var a = d.createElement(t.href && !t.soon ? 'a' : 'button');
      if (a.tagName === 'A') a.href = t.href; else a.type = 'button';
      a.className = 'mrp-t' + (t.tone ? ' ' + t.tone : '') + (t.soon ? ' soon' : '');
      if (t.id) a.id = t.id;
      a.innerHTML = '<span class="mrp-i">' + I(t.soon ? 'lock' : t.ic, 22) + '</span>' + esc(t.label) + (t.soon ? '<span class="mrp-b">AKAN DATANG</span>' : '') + (t.badge ? '<span class="mrp-n">' + esc(t.badge) + '</span>' : '');
      a.addEventListener('click', function (e) {
        if (t.soon) { e.preventDefault(); toast(t.soonMsg || (t.label + ' akan datang. Fungsi ini belum diaktifkan.')); return; }
        if (t.act) { e.preventDefault(); t.act(); }
      });
      w.appendChild(a);
    });
    el.innerHTML = ''; el.appendChild(w); return w;
  }

  /* ---------- Wallet ---------- */
  /* Top Up wallet Rider/Vendor melalui Billplz (backend paymentCreate purpose 'topup', RM10–RM1000; dikreditkan selepas webhook sah). */
  function topup(role, btn) {
    var v = window.prompt('Amaun top up (RM10 – RM1000):', '50'); if (v === null) return;
    var amt = Math.round(Number(String(v).replace(/[^0-9.]/g, '')) * 100) / 100;
    if (!(amt >= 10 && amt <= 1000)) { toast('Amaun mesti antara RM10 dan RM1000.'); return; }
    var api = window.MYRIDERKU_V81; if (!api || !api.paymentCreate) { toast('Sambungan pembayaran tidak tersedia.'); return; }
    btn.disabled = true;
    api.paymentCreate({ purpose: 'topup', role: role, amount: amt }).then(function (r) {
      var x = (r && (r.data || r)) || {}, u = x.url;
      if (!(u && /^https:\/\//.test(u))) throw new Error('Pautan bayaran tidak diterima.');
      if (x.amount != null && Number(x.amount) !== amt && !window.confirm('Jumlah bayaran FPX: RM' + Number(x.amount).toFixed(2) + (x.fee ? ' (termasuk caj pemprosesan RM' + Number(x.fee).toFixed(2) + ')' : '') + '. Teruskan ke Billplz?')) { btn.disabled = false; return; }
      location.href = u;
    }).catch(function (e) { btn.disabled = false; toast((e && e.message) || 'Top up tidak dapat dibuka.'); });
  }
  function wallet(opts) {
    opts = opts || {}; var role = opts.role || 'customer';
    var wd = 'pengeluaran.html' + (role === 'rider' || role === 'vendor' ? '?as=' + role : '');
    var bal = opts.balance;
    var row = function (ic, t, s, href, soon) { return soon ? '<button type="button" class="mrp-row soon" data-soon="' + esc(t) + '"><span class="mrp-i">' + I('lock', 18) + '</span><span>' + esc(t) + '<small>' + esc(s) + '</small></span><span class="mrp-pill">AKAN DATANG</span></button>' : '<a class="mrp-row" href="' + href + '"><span class="mrp-i">' + I(ic, 18) + '</span><span>' + esc(t) + '<small>' + esc(s) + '</small></span>›</a>'; };
    var html = '<div class="mrp-bal"><small>' + esc(opts.label || 'Baki Wallet') + '</small>' + (typeof bal === 'number' && isFinite(bal) ? '<b>RM ' + bal.toFixed(2) + '</b>' : '<b class="ld" data-wbal>Memuatkan baki…</b>') + '<small class="mrp-bs" data-wsub>' + esc(opts.sub || (typeof bal === 'number' ? 'Dikira oleh sistem (ledger pelayan)' : 'Ganjaran Pembimbing yang telah diluluskan')) + '</small></div>'
      + '<div class="mrp-c">'
      + (opts.onHistory ? '<button type="button" class="mrp-row" data-hist="1"><span class="mrp-i">' + I('clock', 18) + '</span><span>Sejarah Transaksi<small>Semua pergerakan wallet &amp; pendapatan order, ikut tarikh</small></span><span class="mrp-pill" style="background:#ecfdf3;color:#7A0B1A">BAHARU</span></button>' : '')
      + (role === 'customer' ? '' : row('bank', 'Keluarkan', 'Ke akaun bank anda — tiada caj pengeluaran', wd))
      + row('clock', 'Status Pengeluaran', 'Rekod permohonan pengeluaran & status', wd)
      + row('bank', 'Maklumat Bank', 'Akaun untuk menerima pendapatan — disahkan oleh Pasukan Pengesahan', 'bank.html?as=' + (role === 'rider' || role === 'vendor' ? role : 'customer'))
      + (role === 'customer' ? row('gift', 'Ganjaran Jemputan', 'Lihat ganjaran Jemput & Promosi anda', 'pembimbing.html#ganjaran') : '')
      + '</div><div class="mrp-c">'
      + '<div data-tuslot="1" style="display:contents">' + row('plus', 'Top Up', 'Tambah baki melalui FPX/kad', '', true) + '</div>'
      + row('swap', 'Pindah Wang', 'Pindah baki kepada pengguna lain', '', true)
      + row('cycle', 'Modal Pusingan', 'Guna baki untuk modal jual-beli', '', true)
      + row('cart', 'Beli Guna Baki Wallet', 'Bayar pesanan menggunakan baki', '', true)
      + '</div><p class="mrp-note">Fungsi bertanda <b>AKAN DATANG</b> dikunci dan tidak memproses sebarang transaksi sehingga integrasi pembayaran, keselamatan, rekonsiliasi dan keperluan undang-undang disahkan. Baki, rekod transaksi dan pengeluaran sedia ada tidak terjejas.</p>';
    var s = sheet('MYRIDERKU Wallet', html);
    /* Pelanggan: baki sebenar dibaca daripada pelayan (ganjaran Pembimbing diluluskan) — tiada angka rekaan. */
    var wb = s.bd.querySelector('[data-wbal]');
    if (wb) {
      var api1 = window.MYRIDERKU_V81;
      if (!api1 || !api1.pembimbingDashboard) { wb.textContent = 'Baki tidak dapat dibaca sekarang'; }
      else api1.pembimbingDashboard().then(function (r) {
        var d = (r && (r.data || r)) || {}, w = d.earnings && +d.earnings.wallet;
        if (typeof w === 'number' && isFinite(w)) { wb.className = ''; wb.textContent = 'RM ' + w.toFixed(2); }
        else wb.textContent = 'Baki tidak dapat dibaca sekarang';
      }).catch(function () { wb.textContent = 'Log masuk untuk melihat baki'; var sb = s.bd.querySelector('[data-wsub]'); if (sb) sb.textContent = 'Baki wallet dikaitkan dengan akaun anda'; });
    }
    /* Top Up hanya aktif bila Admin hidupkan suis 'topup' DAN 'bayaranOnline' (backend juga menyemak — fail-closed). */
    var api0 = window.MYRIDERKU_V81;
    if (opts.topup && (role === 'rider' || role === 'vendor') && api0 && api0.featureFlags) api0.featureFlags().then(function (r) {
      var f = (r && (r.data || r) || {}).flags || {}, slot = s.bd.querySelector('[data-tuslot]');
      if (slot && f.topup === true && f.bayaranOnline === true) slot.innerHTML = '<button type="button" class="mrp-row" data-topup="1"><span class="mrp-i">' + I('plus', 18) + '</span><span>Top Up<small>Tambah baki melalui FPX (Billplz) — tiada caj tambahan</small></span></button>';
    }).catch(function () {});
    s.bd.addEventListener('click', function (e) { var h = e.target.closest('[data-hist]'); if (h) { s.close(); opts.onHistory(); return; }
      var tu = e.target.closest('[data-topup]'); if (tu) { topup(role, tu); return; } var b = e.target.closest('[data-soon]'); if (b) toast(b.dataset.soon + ' akan datang. Belum diaktifkan.'); });
    return s;
  }

  /* ---------- Kongsi ---------- */
  function share(opts) {
    opts = opts || {};
    var gen = opts.kind && window.MRKCopy ? function () { return MRKCopy.make(opts.kind, opts.ctx || {}).text; } : null;   // ✍️ Hook→Masalah→Penyelesaian→CTA, berubah ikut situasi
    var url = opts.url || location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + '/'; if (window.MRKRef) url = MRKRef.t(url); var text = gen ? gen() : (opts.text || 'MYRIDERKU'), full = text + ' ' + url;
    var u = encodeURIComponent(url), t = encodeURIComponent(text), f = encodeURIComponent(full);
    var soc = [
      ['WhatsApp', '#25D366', 'W', 'https://wa.me/?text=' + f],
      ['Facebook', '#1877F2', 'f', 'https://www.facebook.com/sharer/sharer.php?u=' + u, 2],   // Facebook tidak benarkan ayat diisi automatik → ayat disalin dahulu
      ['Telegram', '#229ED9', 'T', 'https://t.me/share/url?url=' + u + '&text=' + t],
      ['X', '#111', 'X', 'https://twitter.com/intent/tweet?url=' + u + '&text=' + t],
      ['TikTok', '#000', '♪', 'https://www.tiktok.com/upload', 1],
      ['Instagram', 'linear-gradient(45deg,#f09433,#dc2743,#bc1888)', 'IG', 'https://www.instagram.com/', 1],
      ['YouTube', '#FF0000', '▶', 'https://studio.youtube.com/', 1]
    ];
    var html = '<div class="mrp-c"><div style="font-weight:800;margin-bottom:6px">' + esc(opts.title || 'Kongsi') + '</div><div class="mrp-note" id="mrpShTx" style="word-break:break-word;white-space:pre-line;margin-bottom:12px">' + esc(full) + '</div>'
      + (gen ? '<button type="button" class="mrp-row" data-regen="1" style="margin:-4px 0 12px"><span class="mrp-i">🔄</span><span>Ayat lain<small>Ayat baharu yang sesuai dengan masa sekarang</small></span>›</button>' : '') + '<div class="mrp-soc">'
      + soc.map(function (x) { return '<a href="' + x[3] + '" target="_blank" rel="noopener"' + (x[4] ? ' data-copy="' + x[4] + '"' : '') + '><i style="background:' + x[1] + '">' + x[2] + '</i>' + x[0] + '</a>'; }).join('')
      + '<button type="button" data-cp="1"><i style="background:#4A0B13">' + I('copy', 20) + '</i>Salin</button></div>'
      + (navigator.share ? '<button type="button" class="mrp-row" data-native="1" style="margin-top:10px"><span class="mrp-i">' + I('share', 18) + '</span><span>Kongsi melalui app lain…</span>›</button>' : '')
      + '</div><p class="mrp-note">Perkongsian dibuat secara manual melalui akaun media sosial anda sendiri. Untuk Facebook, TikTok, Instagram dan YouTube, ayat & pautan disalin dahulu — tekan lama kotak tulisan dan pilih Tampal (Paste). Facebook sendiri tidak membenarkan ayat diisi automatik. Tiada pengiklanan berbayar atau automatik dibuat oleh MYRIDERKU.</p>';
    var s = sheet(opts.sheetTitle || 'Kongsi & Promosi', html);
    var redo = function () {
      text = gen(); full = text + ' ' + url; t = encodeURIComponent(text); f = encodeURIComponent(full);
      var tx = s.bd.querySelector('#mrpShTx'); if (tx) tx.textContent = full;
      s.bd.querySelectorAll('.mrp-soc a').forEach(function (a) { var h = a.getAttribute('href'); if (/wa\.me/.test(h)) a.href = 'https://wa.me/?text=' + f; else if (/t\.me|twitter/.test(h)) a.href = h.replace(/text=[^&]*/, 'text=' + t); });
    };
    var copy = function (msg) { try { navigator.clipboard.writeText(full).then(function () { toast(msg || 'Pautan disalin ✓'); }, function () { toast(full); }); } catch (e) { toast(full); } };
    var TIP = { '1': 'Ayat & pautan disalin ✓ Tampal dalam kapsyen / penerangan.', '2': 'Ayat disalin ✓ Dalam Facebook, tekan lama kotak tulisan → Tampal (Paste).' };
    s.bd.addEventListener('click', function (e) {
      var a = e.target.closest('a,button'); if (!a) return;
      if (a.dataset.regen) { redo(); return; }
      if (a.dataset.copy === '2' && !a.dataset.go) {   // Facebook: salin dahulu, tunjuk arahan, kemudian buka
        e.preventDefault(); copy(TIP['2']);
        var bx = s.bd.querySelector('#mrpFb') || d.createElement('div'); bx.id = 'mrpFb';
        bx.style.cssText = 'margin:12px 0 0;padding:12px;border-radius:14px;background:#EEF4FF;border:1px solid #C9DAFF;font:600 14px system-ui;color:#14213d';
        bx.innerHTML = '✅ <b>Ayat & pautan sudah disalin.</b><br>Dalam Facebook: <b>tekan lama</b> kotak "What\'s on your mind?" → pilih <b>Tampal / Paste</b>. Pratonton pautan muncul selepas anda Post.'
          + '<a href="' + esc(a.getAttribute('href')) + '" target="_blank" rel="noopener" data-copy="2" data-go="1" style="display:block;margin-top:10px;text-align:center;background:#1877F2;color:#fff;border-radius:12px;padding:12px;font-weight:800;text-decoration:none">Buka Facebook ›</a>';
        if (!bx.parentNode) s.bd.querySelector('.mrp-soc').insertAdjacentElement('afterend', bx);
        return;
      }
      if (a.dataset.copy) copy(TIP[a.dataset.copy]);
      if (a.dataset.cp) copy();
      if (a.dataset.native) navigator.share({ title: opts.title || 'MYRIDERKU', text: text, url: url }).catch(function () {});
    });
    return s;
  }

  /* ---------- Kad kongsi bergambar (canvas tempatan; tiada pelayan luar) ---------- */
  function wrapText(ctx, text, x, y, maxW, lh, maxLines) {
    var words = String(text || '').replace(/\s+/g, ' ').trim().split(' '), line = '', n = 0;
    for (var i = 0; i < words.length; i++) {
      var t = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(t).width > maxW && line) { if (n === maxLines - 1) { while (ctx.measureText(line + '…').width > maxW && line.length) line = line.slice(0, -1); ctx.fillText(line + '…', x, y + n * lh); return n + 1; } ctx.fillText(line, x, y + n * lh); n++; line = words[i]; }
      else line = t;
    }
    if (line) { ctx.fillText(line, x, y + n * lh); n++; }
    return n;
  }
  /** o: {kicker, title, body, foot, stars, url, img(dataURL)} → Promise<{dataUrl, blob}> */
  /* qrcode.js dimuat bila perlu (tidak semua halaman memuatkannya) — tanpa ini QR poster/video kosong */
  var qrP = null;
  function loadQR() {
    if (g.qrcode) return Promise.resolve(true);
    if (!qrP) qrP = new Promise(function (r) { var sc = d.createElement('script'); sc.src = '/qrcode.js'; sc.onload = function () { r(!!g.qrcode); }; sc.onerror = function () { qrP = null; r(false); }; d.head.appendChild(sc); });
    return qrP;
  }
  var PTH = [['#5E0710', '#2A0A22', '#0A1838', '255,200,90', 'Merah Klasik'], ['#0B0F2A', '#1A0B3D', '#04121F', '34,227,255', 'Neon Malam'], ['#0E3B2E', '#0A2A2A', '#061A24', '120,255,190', 'Hijau Segar'],
    ['#4A1D6E', '#2A0F45', '#0F0A2E', '255,140,220', 'Ungu Pesta'], ['#7A3A06', '#4A1A06', '#1E0A06', '255,190,80', 'Senja Oren'], ['#0A3D62', '#0A2440', '#06121F', '120,200,255', 'Biru Laut']];
  function makeCard(o) {
    if (o && o.qr && o.url && !g.qrcode && !o._q) return loadQR().then(function () { return makeCard(Object.assign({}, o, { _q: 1 })); });
    return new Promise(function (ok) {
      var W = 1080, H = 1350, c = document.createElement('canvas');
      c.width = W; c.height = H;
      var x = c.getContext('2d'), cx = W / 2, F = ' system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
      var GOLD = '#F2C94C', GOLD2 = '#C8962B', CREAM = '#FFF4D2';
      /* Tema latar poster: tetap (0) secara lalai; o.theme='rawak' atau nombor → poster berbeza setiap kali */
      var th = o.theme === 'rawak' ? Math.floor(Math.random() * PTH.length) : (+o.theme >= 0 && +o.theme < PTH.length ? +o.theme : 0);
      var kick = String(o.kicker || '').replace(/^[^A-Za-z0-9]+\s*/, '');
      var type = /lencana/i.test(kick) ? 'badge' : /cabaran/i.test(kick) ? 'cup' : 'post';
      var rr = function (px, py, w, h, r) {
        x.beginPath();
        if (x.roundRect) x.roundRect(px, py, w, h, r);
        else { x.moveTo(px+r,py); x.arcTo(px+w,py,px+w,py+h,r); x.arcTo(px+w,py+h,px,py+h,r); x.arcTo(px,py+h,px,py,r); x.arcTo(px,py,px+w,py,r); }
        x.closePath();
      };
      var wrap = function (text, maxW, maxLines) {
        var words = String(text || '').split(/\s+/).filter(Boolean), lines = [], line = '';
        words.forEach(function (w) { var t = line ? line + ' ' + w : w; if (line && x.measureText(t).width > maxW) { lines.push(line); line = w; } else line = t; });
        if (line) lines.push(line);
        if (lines.length > maxLines) { lines = lines.slice(0, maxLines); var l = lines[maxLines - 1]; while (l && x.measureText(l + '…').width > maxW) l = l.slice(0, -1); lines[maxLines - 1] = l + '…'; }
        return lines;
      };
      var center = function (lines, y, lh) { x.textAlign = 'center'; lines.forEach(function (l, i) { x.fillText(l, cx, y + i * lh); }); x.textAlign = 'left'; return lines.length * lh; };
      var fit = function (text, weight, size, maxW, min) { x.font = weight + ' ' + size + 'px' + F; while (x.measureText(text).width > maxW && size > (min || 20)) { size -= 2; x.font = weight + ' ' + size + 'px' + F; } return size; };
      var star = function (sx, sy, r, fill) { x.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * .45 : r; x.lineTo(sx + Math.cos(a) * rad, sy + Math.sin(a) * rad); } x.closePath(); x.fillStyle = fill; x.fill(); };
      var goldGrad = function (y0, y1) { var g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#FFE9A3'); g.addColorStop(.5, GOLD); g.addColorStop(1, GOLD2); return g; };
      var logo = function (lx, ly, s) {
        x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = 6 * s;
        x.strokeStyle = '#ff5a3c'; x.beginPath(); x.moveTo(lx + 3 * s, ly + 23 * s); x.lineTo(lx + 11 * s, ly + 4 * s); x.lineTo(lx + 18 * s, ly + 15 * s); x.stroke();
        x.strokeStyle = '#C73448'; x.beginPath(); x.moveTo(lx + 18 * s, ly + 15 * s); x.lineTo(lx + 23 * s, ly + 4 * s); x.lineTo(lx + 31 * s, ly + 23 * s); x.stroke(); x.restore();
      };
      /* Pingat dengan daun palma (lencana) */
      var medal = function (my, r) {
        x.save();
        // riben
        [[-1, '#B3101C'], [1, '#8E0B15']].forEach(function (s) {
          x.fillStyle = s[1]; x.beginPath(); x.moveTo(cx + s[0] * r * .25, my + r * .55); x.lineTo(cx + s[0] * r * .95, my + r * 1.75); x.lineTo(cx + s[0] * r * .55, my + r * 1.6); x.lineTo(cx + s[0] * r * .4, my + r * 1.95); x.lineTo(cx - s[0] * r * .2, my + r * .7); x.closePath(); x.fill();
        });
        // daun palma
        [-1, 1].forEach(function (s) {
          for (var i = 0; i < 9; i++) {
            var a = Math.PI / 2 + s * (0.35 + i * 0.27), lx = cx + Math.cos(a) * r * 1.32, ly = my + Math.sin(a) * r * 1.32;
            x.save(); x.translate(lx, ly); x.rotate(a + Math.PI / 2 - s * .55);
            x.fillStyle = goldGrad(-r * .2, r * .2); x.beginPath(); x.ellipse(0, 0, r * .21, r * .07, 0, 0, Math.PI * 2); x.fill(); x.restore();
          }
        });
        x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 30; x.shadowOffsetY = 10;
        x.fillStyle = goldGrad(my - r, my + r); x.beginPath(); x.arc(cx, my, r, 0, Math.PI * 2); x.fill(); x.shadowColor = 'transparent';
        // gerigi tepi
        x.strokeStyle = 'rgba(120,80,10,.35)'; x.lineWidth = 3; for (var k = 0; k < 48; k++) { var t = k / 48 * Math.PI * 2; x.beginPath(); x.moveTo(cx + Math.cos(t) * r * .9, my + Math.sin(t) * r * .9); x.lineTo(cx + Math.cos(t) * r * .98, my + Math.sin(t) * r * .98); x.stroke(); }
        var inner = x.createRadialGradient(cx - r * .2, my - r * .25, r * .1, cx, my, r * .78); inner.addColorStop(0, '#D9202C'); inner.addColorStop(1, '#7A0A12');
        x.fillStyle = inner; x.beginPath(); x.arc(cx, my, r * .78, 0, Math.PI * 2); x.fill();
        x.strokeStyle = CREAM; x.lineWidth = 5; x.beginPath(); x.arc(cx, my, r * .7, 0, Math.PI * 2); x.stroke();
        star(cx, my + 4, r * .5, goldGrad(my - r * .5, my + r * .5));
        x.restore();
      };
      /* Piala (cabaran) */
      var cup = function (my, r) {
        x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 30; x.shadowOffsetY = 10;
        x.fillStyle = goldGrad(my - r, my + r * 1.4);
        x.beginPath(); x.moveTo(cx - r * .85, my - r * .8); x.lineTo(cx + r * .85, my - r * .8); x.quadraticCurveTo(cx + r * .85, my + r * .55, cx, my + r * .7); x.quadraticCurveTo(cx - r * .85, my + r * .55, cx - r * .85, my - r * .8); x.fill();
        x.lineWidth = r * .14; x.strokeStyle = x.fillStyle; x.beginPath(); x.arc(cx - r * .85, my - r * .35, r * .32, Math.PI * .5, Math.PI * 1.5); x.stroke(); x.beginPath(); x.arc(cx + r * .85, my - r * .35, r * .32, -Math.PI * .5, Math.PI * .5); x.stroke();
        x.fillRect(cx - r * .12, my + r * .65, r * .24, r * .4); rr(cx - r * .55, my + r * 1.02, r * 1.1, r * .3, 10); x.fill();
        x.shadowColor = 'transparent'; star(cx, my - r * .18, r * .34, '#8E0B15'); x.restore();
      };
      var panelKisah = function (atas, bawah) {
        var ph = Math.min(bawah - atas, 330), K = kisahKad((o.title || '') + ' ' + (o.kicker || '')); if (ph < 180) return false;
        var py = atas + (bawah - atas - ph) / 2, qs = Math.min(ph - 56, 230), ada = !!(g.qrcode && o.url), tx = 118, tw = W - 236;
        rr(80, py, W - 160, ph, 28); x.fillStyle = 'rgba(255,255,255,.09)'; x.fill(); x.strokeStyle = 'rgba(242,201,76,.55)'; x.lineWidth = 2; x.stroke();
        if (ada) try {
          var qr = g.qrcode(0, 'M'); qr.addData(String(o.url)); qr.make();
          var n = qr.getModuleCount(), cell = Math.floor((qs - 24) / n), q0 = 108, qw = cell * n + 24, qy = py + (ph - qw) / 2;
          rr(q0, qy, qw, qw, 16); x.fillStyle = '#fff'; x.fill(); x.fillStyle = '#111';
          for (var a = 0; a < n; a++) for (var b = 0; b < n; b++) if (qr.isDark(a, b)) x.fillRect(q0 + 12 + b * cell, qy + 12 + a * cell, cell, cell);
          tx = q0 + qw + 32; tw = W - 112 - tx;
        } catch (e) { ada = false; }
        var h1 = ph > 250 ? 38 : 32, h2 = ph > 250 ? 29 : 25, L1, L2, t;
        do { x.font = '900 ' + h1 + 'px' + F; L1 = wrap(K[0], tw, 3); x.font = '600 ' + h2 + 'px' + F; L2 = wrap(K[1], tw, 6); t = L1.length * (h1 + 7) + 10 + L2.length * (h2 + 9); if (t <= ph - 36 && L2.join('').slice(-1) !== '…' && L1.join('').slice(-1) !== '…') break; h1 -= 1; h2 -= 1; } while (h2 > 18);
        var ty = py + (ph - t) / 2 + h1 * .82;
        x.fillStyle = GOLD; x.font = '900 ' + h1 + 'px' + F; L1.forEach(function (l, i) { x.fillText(l, tx, ty + i * (h1 + 7)); });
        ty += L1.length * (h1 + 7) + 8; x.fillStyle = CREAM; x.font = '600 ' + h2 + 'px' + F; L2.forEach(function (l, i) { x.fillText(l, tx, ty + i * (h2 + 9)); });
        return ada;
      };
      var draw = function (pic) {
        // Latar: merah gelap ke biru tua + cahaya di belakang lambang
        var T = PTH[th], bg = x.createLinearGradient(0, 0, W, H); bg.addColorStop(0, T[0]); bg.addColorStop(.55, T[1]); bg.addColorStop(1, T[2]);
        x.fillStyle = bg; x.fillRect(0, 0, W, H);
        var ey = pic ? 0 : 400, glow = x.createRadialGradient(cx, ey || 400, 20, cx, ey || 400, 560); glow.addColorStop(0, 'rgba(' + T[3] + ',.42)'); glow.addColorStop(1, 'rgba(' + T[3] + ',0)');
        x.fillStyle = glow; x.fillRect(0, 0, W, H);
        if (!pic) { x.save(); x.translate(cx, ey); x.globalAlpha = .1; x.fillStyle = '#FFE08A'; for (var i = 0; i < 24; i++) { x.rotate(Math.PI / 12); x.beginPath(); x.moveTo(0, 0); x.lineTo(-38, -900); x.lineTo(38, -900); x.closePath(); x.fill(); } x.restore(); }
        x.save(); x.globalAlpha = .08; x.fillStyle = '#fff'; for (var d = 0; d < 70; d++) { var px = (d * 397) % W, py = (d * 613) % H; x.beginPath(); x.arc(px, py, (d % 3) + 1.5, 0, Math.PI * 2); x.fill(); } x.restore();
        // Bingkai emas
        x.strokeStyle = 'rgba(242,201,76,.75)'; x.lineWidth = 4; rr(28, 28, W - 56, H - 56, 34); x.stroke();
        x.strokeStyle = 'rgba(242,201,76,.3)'; x.lineWidth = 2; rr(42, 42, W - 84, H - 84, 26); x.stroke();
        // Kepala: logo + jenis
        logo(78, 82, 1.7); x.fillStyle = '#fff'; x.font = '900 46px' + F; x.fillText('MYRIDERKU', 148, 120);
        var tag = (type === 'badge' ? 'LENCANA PENCAPAIAN' : type === 'cup' ? 'CABARAN MINGGUAN' : kick.toUpperCase()).slice(0, 30);
        x.font = '800 24px' + F; var tw = x.measureText(tag).width + 44; rr(W - 78 - tw, 80, tw, 50, 25); x.fillStyle = 'rgba(242,201,76,.16)'; x.fill(); x.strokeStyle = GOLD; x.lineWidth = 2; x.stroke();
        x.fillStyle = GOLD; x.fillText(tag, W - 78 - tw + 22, 114);
        var y;
        if (pic) {
          var ph = type === 'post' && !o.qr ? (String(o.body || '').trim() || o.stars > 0 ? 330 : 350) : 470, iw = W - 160; x.save(); rr(80, 175, iw, ph, 28); x.clip();
          var sc = Math.max(iw / pic.width, ph / pic.height), sw = iw / sc, sh = ph / sc; x.drawImage(pic, (pic.width - sw) / 2, (pic.height - sh) / 2, sw, sh, 80, 175, iw, ph); x.restore();
          x.strokeStyle = GOLD; x.lineWidth = 4; rr(80, 175, iw, ph, 28); x.stroke(); y = ph === 470 ? 720 : 175 + ph + 38;
        } else if (type === 'post') {
          x.fillStyle = goldGrad(230, 500); x.font = '900 300px Georgia, serif'; x.textAlign = 'center'; x.fillText('“', cx, 520); x.textAlign = 'left'; y = 560;
        } else { if (type === 'cup') cup(345, 135); else medal(330, 128); y = 640; }
        if (type !== 'post') { x.fillStyle = GOLD; x.font = '900 34px' + F; x.textAlign = 'center'; x.fillText('★  T A H N I A H  ★', cx, y); x.textAlign = 'left'; y += 20; }
        // Tajuk
        var title = String(o.title || 'Pencapaian MYRIDERKU'), tsz = fit(title, '900', 88, 900, 56), mt = type === 'post' && !o.qr ? 4 : 2;
        var tl = wrap(title, 920, mt); if (mt === 4 && (tl.length > 3 || /…$/.test(tl[3] || ''))) { tsz = 46; x.font = '900 46px' + F; tl = wrap(title, 920, 4); } x.fillStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 12;
        y += center(tl, y + tsz * .8, tsz + 6) + 10; x.shadowColor = 'transparent';
        // Bintang ulasan
        if (o.stars > 0) { for (var s = 0; s < 5; s++) star(cx - 140 + s * 70, y + 30, 28, s < o.stars ? GOLD : 'rgba(255,255,255,.25)'); y += 80; }
        // Statistik besar (cth. "12 pesanan selesai")
        var body = String(o.body || '').replace(/\s*Diiktiraf berdasarkan rekod sebenar di MYRIDERKU\.?/i, '').trim(), m = /^(\d[\d,.]*)\s+([^.]{2,40})/.exec(body);
        if (m && type !== 'post') {
          body = body.slice(m[0].length).replace(/^[.\s]+/, '');
          x.font = '900 110px' + F; var nw = x.measureText(m[1]).width; x.font = '800 30px' + F; var lw = x.measureText(m[2].toUpperCase()).width;
          var bw = Math.max(nw, lw) + 120, by = y + 4; rr(cx - bw / 2, by, bw, 180, 30); x.fillStyle = 'rgba(255,255,255,.08)'; x.fill(); x.strokeStyle = 'rgba(242,201,76,.6)'; x.lineWidth = 2; x.stroke();
          x.textAlign = 'center'; x.fillStyle = goldGrad(by, by + 120); x.font = '900 110px' + F; x.fillText(m[1], cx, by + 115);
          x.fillStyle = CREAM; x.font = '800 30px' + F; x.fillText(m[2].toUpperCase(), cx, by + 155); x.textAlign = 'left'; y = by + 200;
        }
        if (body) { x.fillStyle = 'rgba(255,244,210,.9)'; x.font = '500 34px' + F; y += center(wrap(body, 860, pic || type === 'post' ? 4 : 2), y + 34, 46) + 6; }
        // Riben nama
        var who = String(o.foot || '').replace(/^—\s*/, '').trim();
        if (who) {
          var ry = Math.min(Math.max(y + (type === 'post' && !o.qr ? 18 : 30), type === 'post' ? (o.qr ? 860 : 0) : 960), o.role || o.date ? 1000 : 1050); x.font = '900 44px' + F; var nwid = Math.min(820, x.measureText(who.toUpperCase()).width + 140);
          x.fillStyle = '#8E0B15'; x.beginPath(); x.moveTo(cx - nwid / 2 - 40, ry + 10); x.lineTo(cx - nwid / 2 + 10, ry + 10); x.lineTo(cx - nwid / 2 + 10, ry + 80); x.lineTo(cx - nwid / 2 - 40, ry + 80); x.lineTo(cx - nwid / 2 - 15, ry + 45); x.closePath(); x.fill();
          x.beginPath(); x.moveTo(cx + nwid / 2 + 40, ry + 10); x.lineTo(cx + nwid / 2 - 10, ry + 10); x.lineTo(cx + nwid / 2 - 10, ry + 80); x.lineTo(cx + nwid / 2 + 40, ry + 80); x.lineTo(cx + nwid / 2 + 15, ry + 45); x.closePath(); x.fill();
          rr(cx - nwid / 2, ry, nwid, 80, 12); x.fillStyle = goldGrad(ry, ry + 80); x.fill();
          x.fillStyle = '#3A0A0E'; x.textAlign = 'center'; fit(who.toUpperCase(), '900', 44, nwid - 60, 26); x.fillText(who.toUpperCase(), cx, ry + 55);
          var sub = [o.role, o.date ? 'Diterima ' + o.date : ''].filter(Boolean).join('  •  ');
          if (sub) { x.fillStyle = CREAM; x.font = '700 28px' + F; x.fillText(sub, cx, ry + 122); }
          x.textAlign = 'left'; y = ry + (sub ? 135 : 92);
        }
        // Kad siaran: ruang yang tinggal diisi kisah ringkas + QR (tiada kad kosong; QR berfungsi walaupun Facebook membuang ayat)
        var isi = type === 'post' && !o.qr && panelKisah(y + 24, 1148);
        // Cop disahkan
        x.fillStyle = 'rgba(255,244,210,.75)'; x.font = '700 24px' + F; x.textAlign = 'center';
        x.fillText(o.stamp || (type === 'post' ? 'Dikongsi dari Komuniti MYRIDERKU' : '✔  Disahkan daripada rekod sebenar MYRIDERKU'), cx, 1185); x.textAlign = 'left';
        // QR pautan (Studio Promosi) — perlukan qrcode.js; jika tiada, poster kekal dengan pautan teks
        if (o.qr && o.url && g.qrcode) { try {
          var qr = g.qrcode(0, 'M'); qr.addData(String(o.url)); qr.make();
          var n = qr.getModuleCount(), qs = 230, cell = qs / n, qx = cx - qs / 2, qy = 1212 - qs - 75;
          rr(qx - 14, qy - 14, qs + 28, qs + 28, 22); x.fillStyle = '#fff'; x.fill(); x.fillStyle = '#111';
          for (var r = 0; r < n; r++) for (var cc = 0; cc < n; cc++) if (qr.isDark(r, cc)) x.fillRect(qx + cc * cell, qy + r * cell, Math.ceil(cell), Math.ceil(cell));
        } catch (e) {} }
        // Kaki: ajakan + pautan
        var fy = 1212; rr(70, fy, W - 140, 86, 43); x.fillStyle = goldGrad(fy, fy + 86); x.fill();
        x.fillStyle = '#2A0A0E'; x.font = '800 27px' + F; x.textAlign = 'center';
        var alamat = String(o.url || location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com')).replace(/^https?:\/\//, '').replace(/\/index\.html$/, '').slice(0, 44);
        if (type === 'post' && !o.qr) {   // gambar tak boleh ditekan: tunjukkan cara membukanya
          x.fillText(isi ? 'Imbas QR atau buka di telefon · percuma' : 'Buka di telefon · percuma', cx, fy + 37, W - 190);
          x.font = '700 23px' + F; x.fillText(alamat, cx, fy + 68, W - 190);
        } else x.fillText('Sertai saya di MYRIDERKU  ›  ' + alamat, cx, fy + 54, W - 190);
        x.textAlign = 'left';
        var dU = c.toDataURL('image/png');
        if (c.toBlob) c.toBlob(function (b) { ok({ dataUrl: dU, blob: b, theme: PTH[th][4] }); }, 'image/png');
        else ok({ dataUrl: dU, blob: null, theme: PTH[th][4] });
      };
      if (o.img) {
        var im = new Image();
        if (!/^data:/.test(o.img)) im.crossOrigin = 'anonymous';
        im.onload = function () { draw(im); }; im.onerror = function () { draw(null); }; im.src = o.img;
      } else draw(null);
    });
  }
  /** Kongsi kad: gambar (Web Share fail / muat turun) + pautan jemputan sebenar pengguna jika ada. */
  /* Ayat kongsi: Hook → Problem → Agitate → Relatable → Solution → CTA; berganti setiap kongsi. */
  var SEBELUM = {};
  function gilir(k, a) { var i = Math.floor(Math.random() * a.length); if (a.length > 1 && i === SEBELUM[k]) i = (i + 1) % a.length; SEBELUM[k] = i; return a[i]; }
  function topikIni(t) { return /rider|penghantaran|menghantar/i.test(String(t || '').replace(/myriderku/ig, '')) ? 'r' : /kedai|peniaga|berniaga|juadah|masakan/i.test(t || '') ? 'k' : ''; }
  /* Kisah ringkas atas kad: [Hook, Problem → Agitate → Relatable → Solution]; CTA = QR & kaki kad */
  function kisahKad(t) {
    var en = false; try { en = localStorage.getItem('mrk_lang') === 'en'; } catch (e) {}
    if (en) return gilir('kk-en', [
      ['Who lives nearby and is working hard today?', 'Many small shops and riders go unnoticed, and their income slips away. We all know someone like that. On MYRIDERKU, you order and a local rider delivers.'],
      ['Craving something, but no time to go out?', 'Rain and busy days keep us at home, and nearby shops go quiet. We have all been there. On MYRIDERKU, order from your phone and a rider delivers.']]);
    var tp = topikIni(t);
    if (tp === 'r') return gilir('kk-r', [
      ['Siapa yang berpanas dan berhujan untuk kita?', 'Ramai rider jarang dikenali, dan penat mereka mudah dipandang biasa. Kita semua ada kawan begitu. Di MYRIDERKU, setiap pesanan anda memberi kerja kepada rider tempatan.'],
      ['Kenal orang yang sedang mencari rezeki?', 'Ada yang rajin, tetapi tidak tahu mula dari mana, dan hari terus berlalu. Kita semua pernah begitu. Di MYRIDERKU, daftar rider percuma dan masa pilih sendiri.'],
      ['Di sebalik helmet itu, ada keluarga yang menunggu', 'Kita jarang nampak penat mereka, lalu terlupa berterima kasih. Ramai antara kita begitu. Di MYRIDERKU, anda boleh pesan, jejak dan beri ulasan kepada rider.']]);
    if (tp === 'k') return gilir('kk-k', [
      ['Kedai jiran sedap, tapi siapa yang tahu?', 'Ramai peniaga kecil hanya menunggu orang lalu, dan modal mereka yang menanggung. Kita semua ada kedai kegemaran begitu. Di MYRIDERKU, pesan dari telefon dan rider hantar.'],
      ['Bila kali terakhir kita beli dari jiran sendiri?', 'Hari sibuk buat kita terlupa, dan kedai mereka makin sunyi. Bukan salah sesiapa. Di MYRIDERKU, kedai berdekatan boleh dipesan dari telefon.']]);
    return gilir('kk-u', [
      ['Siapa jiran kita yang sedang mencari rezeki?', 'Ramai peniaga kecil dan rider belum dikenali, lalu rezeki mereka terlepas. Kita semua kenal orang begitu. Di MYRIDERKU, anda pesan dan rider tempatan hantar.'],
      ['Teringin sesuatu, tapi tak sempat keluar?', 'Hujan dan hari sibuk buat kita tangguh, dan kedai dekat rumah pun sunyi. Kita semua pernah begitu. Di MYRIDERKU, pesan dari telefon dan rider hantar.'],
      ['Satu pesanan kecil, siapa yang gembira?', 'Kadang kita lupa kedai dan rider di sekeliling kita, dan mereka terus menunggu. Ramai yang begitu. Di MYRIDERKU, sokong mereka semudah memesan dari telefon.']]);
  }
  function ajak(tajuk, url) {
    var en = false; try { en = localStorage.getItem('mrk_lang') === 'en'; } catch (e) {}
    var T = en ? [
      ['Ever wished your neighbourhood looked out for each other more? 🤍', 'Good food nearby, but no time to go and get it? 🤍'],
      ['Many small local shops and riders are still unknown to the people next door.', 'Busy days, rain or no transport keep us at home.'],
      ['So their income slips away, and we miss what is close to us.', 'So a shop around the corner starts to feel far away.'],
      ['We have all been there, it is nobody’s fault.', 'Many of our neighbours feel the same.'],
      ['On MYRIDERKU you can order from nearby shops, a local rider delivers, and the community shares its stories.'],
      ['Tap to look around, it’s free', 'Come and see, it’s free']
    ] : [
      ['Pernah rasa nak bantu jiran sendiri, tapi tak tahu mula dari mana? 🤍', 'Kedai sedap dekat rumah, tapi tak sempat nak pergi? 🤍', 'Siapa jiran yang tengah berniaga atau cari rezeki dekat kita? 🤍'],
      ['Ramai peniaga kecil dan rider tempatan masih belum dikenali orang sekeliling.', 'Hari sibuk, hujan atau tiada kenderaan buat kita terus di rumah.'],
      ['Akhirnya rezeki mereka terlepas, dan kita pun terlepas yang dekat.', 'Kedai selang beberapa rumah pun terasa jauh.'],
      ['Kita semua pernah begitu, bukan salah sesiapa.', 'Ramai jiran kita rasa perkara yang sama.'],
      ['Di MYRIDERKU boleh pesan dari kedai berdekatan, rider tempatan hantar, dan komuniti kongsi cerita.'],
      ['Tekan sini tengok, percuma', 'Jom tengok dulu, percuma']
    ];
    /* Ikut topik cerita: kisah rider → ajakan rider; kisah kedai → ajakan kedai */
    var topik = topikIni(tajuk);
    if (!en && topik === 'r') T = [
      ['Pernah tak terfikir siapa yang hantar makanan sampai ke pintu kita? 🤍', 'Kenal orang dekat kita yang cari pendapatan di jalan raya? 🤍'],
      ['Ramai rider berpanas dan berhujan, tetapi jarang dikenali jiran sendiri.'],
      ['Penat mereka mudah dipandang biasa, sedangkan ada keluarga yang menunggu di rumah.'],
      ['Kita semua ada saudara atau kawan begitu.'],
      ['Di MYRIDERKU, jiran boleh pesan dan rider tempatan yang hantar. Mahu jadi rider pun boleh daftar, masa pilih sendiri.'],
      ['Sertai sekarang, daftar percuma', 'Jom sertai, sokong rider kampung kita']
    ];
    if (!en && topik === 'k') T = [
      ['Kedai jiran kita sedap, tapi berapa orang yang tahu? 🤍', 'Ada peniaga dekat rumah yang patut lebih dikenali? 🤍'],
      ['Ramai peniaga kecil masak dengan hati, tetapi pelanggan hanya yang lalu depan kedai.'],
      ['Bila sunyi, modal dan penat mereka yang tanggung.'],
      ['Kita semua ada kedai kegemaran begitu.'],
      ['Di MYRIDERKU, pelanggan pesan dari telefon dan rider tempatan hantar. Peniaga pun boleh daftar kedai.'],
      ['Sertai sekarang, daftar percuma', 'Jom sertai, sokong kedai jiran']
    ];
    var j = Math.floor(Math.random() * T[1].length);   // Problem & Agitate sepasang
    return (tajuk ? tajuk + '\n\n' : '') + '*' + gilir('h', T[0]) + '*\n' + T[1][j] + ' ' + T[2][j] + ' ' + gilir('r', T[3]) + '\n\n' + gilir('s', T[4]) + '\n\n👉 *' + gilir('c', T[5]) + ':*\n' + url;
  }
  function shareCard(o) {
    var s = sheet('Kongsi kad', '<div class="mrp-c mrp-note">Menyediakan kad…</div>');
    var urlP = (api().pembimbingDashboard ? api().pembimbingDashboard().then(function (r) { return r.data && r.data.url; }).catch(function () { return null; }) : Promise.resolve(null));
    urlP.then(function (ref) {
      var url = o.linkUrl || ref || location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + '/index.html';   // linkUrl: pautan khusus (cth. kedai sendiri)
      return loadQR().then(function () { return makeCard(Object.assign({}, o, { url: g.MRKRef ? MRKRef.t(url) : url })); }).then(function (k) {
        var file = k.blob && typeof File === 'function' ? new File([k.blob], 'myriderku.png', { type: 'image/png' }) : null;
        var canFile = !!(file && navigator.canShare && navigator.canShare({ files: [file] }));
        s.bd.innerHTML = '<div class="mrp-c"><img src="' + k.dataUrl + '" alt="Kad kongsi" style="width:100%;border-radius:14px;display:block"></div>'
          + (canFile ? '<button type="button" class="mrp-row" data-f="1"><span class="mrp-i">' + I('share', 18) + '</span><span><b>Kongsi gambar</b> ke WhatsApp, TikTok, Instagram…</span>›</button>' : '')
          + '<a class="mrp-row" download="myriderku.png" href="' + k.dataUrl + '" style="text-decoration:none;color:inherit"><span class="mrp-i">' + I('img', 18) + '</span><span><b>Muat turun gambar</b></span>›</a>'
          + '<button type="button" class="mrp-row" data-l="1"><span class="mrp-i">' + I('copy', 18) + '</span><span><b>Kongsi pautan</b>' + (ref ? ' (pautan jemputan anda)' : '') + '</span>›</button>'
          + (canFile ? '<p class="mrp-note"><b>Berkongsi ke Facebook?</b> Facebook membuang ayat apabila gambar dikongsi, jadi ayat & pautan disalin untuk anda. Tekan lama kotak tulisan → <b>Tampal (Paste)</b>.</p>' : '')
          + '<p class="mrp-note">Kad dijana dalam telefon anda. Perkongsian dibuat secara manual melalui akaun media sosial anda sendiri.</p>';
        s.bd.addEventListener('click', function (e) {
          var khas = o.shareText || o.linkUrl;   // kad kedai sendiri dsb. kekal dengan ayatnya
          if (e.target.closest('[data-f]')) navigator.share({ files: [file], title: 'MYRIDERKU', text: khas ? (o.title || 'MYRIDERKU') + ' ' + url : ajak(o.title, url) }).catch(function () {});
          if (e.target.closest('[data-l]')) { s.close(); share({ title: o.title || 'MYRIDERKU', text: khas ? (o.shareText || o.title) : ajak(o.title, '').replace(/\n+$/, ''), url: url }); }
        });
      });
    }).catch(function () { s.bd.innerHTML = '<div class="mrp-c mrp-note">Kad tidak dapat dijana pada peranti ini.</div>'; });
    return s;
  }

  /* ---------- Prestasi & Ranking ---------- */
  function perf(role) {
    role = role === 'vendor' ? 'vendor' : 'rider';
    var s = sheet('Prestasi & Ranking', '<div class="mrp-c mrp-note">Memuatkan prestasi sebenar…</div>');
    var nf = function (x, suf) { return x == null ? '—' : x + (suf || ''); };
    api().perfMe(role).then(function (r) {
      var m = r.data.me, f = r.data.formula, tr = m.tier, pts = Math.max(0, m.all.points);
      var pct = tr.next ? Math.min(100, Math.round(((pts - tr.min) / (tr.next.min - tr.min)) * 100)) : 100;
      var rk = function (x) { return x ? '#' + x.rank + ' / ' + x.of : 'Belum layak'; };
      s.bd.innerHTML = '<div class="mrp-tier ' + esc(tr.k) + '"><small>Peringkat Saya</small><h4>' + esc(tr.n) + '</h4><div>' + pts + ' Mata Prestasi (sepanjang masa)</div>'
        + '<div class="mrp-bar"><i style="width:' + pct + '%"></i></div><small>' + (tr.next ? 'Lagi ' + tr.next.need + ' mata ke ' + esc(tr.next.n) : 'Peringkat tertinggi dicapai') + '</small></div>'
        + '<div class="mrp-st" style="margin-bottom:12px"><div><b>' + m.week.done + '</b><small>Selesai minggu ini</small></div><div><b>' + m.week.points + '</b><small>Mata minggu ini</small></div><div><b>' + (m.all.rating ? '★ ' + m.all.rating : '—') + '</b><small>Penilaian (' + m.all.rc + ')</small></div>'
        + '<div><b>' + nf(m.acceptRate, '%') + '</b><small>Kadar terima</small></div><div><b>' + nf(m.completeRate, '%') + '</b><small>Kadar selesai</small></div><div><b>' + m.month.done + '</b><small>Selesai bulan ini</small></div></div>'
        + '<div class="mrp-c"><div style="display:flex;justify-content:space-between;font-weight:800"><span>Kedudukan minggu ini</span><span style="color:#D3122A">' + rk(r.data.rank.week) + '</span></div><div style="display:flex;justify-content:space-between;font-weight:800;margin-top:8px"><span>Kedudukan bulan ini</span><span style="color:#D3122A">' + rk(r.data.rank.month) + '</span></div></div>'
        + '<div class="mrp-c"><div style="font-weight:900;margin-bottom:6px">Carta Ranking ' + (role === 'vendor' ? 'Kedai' : 'Rider') + '</div><div class="mrp-tabs"><button type="button" class="on" data-p="week">Mingguan</button><button type="button" data-p="month">Bulanan</button></div><div id="mrpLb" class="mrp-note">Memuatkan…</div></div>'
        + '<details class="mrp-c"><summary style="font-weight:800;cursor:pointer">Bagaimana mata dikira?</summary><div class="mrp-note" style="margin-top:8px">Mata = ' + f.wSelesai + ' × pesanan selesai + ' + f.wBintang + ' × (bintang − 3) bagi setiap penilaian pelanggan (5★ = +' + 2 * f.wBintang + ', 1★ = −' + 2 * f.wBintang + ').<br>Pesanan sendiri tidak dikira; maksimum ' + f.perCustomerPerDay + ' pesanan dikira bagi setiap pelanggan sehari. Ranking memerlukan sekurang-kurangnya ' + f.minRank + ' pesanan selesai dalam tempoh itu.<br>Peringkat: ' + f.tiers.map(function (t) { return esc(t.n) + ' ' + t.min + '+'; }).join(' · ') + '.<br>Minggu bermula Isnin 00:00 dan bulan bermula hari pertama (waktu Malaysia). Mata Prestasi ialah pengiktirafan, bukan wang atau komisen.</div></details>';
      var load = function (p) {
        var lb = s.bd.querySelector('#mrpLb'); lb.textContent = 'Memuatkan…';
        api().perfBoard(role, p).then(function (b) {
          var rows = b.data.rows;
          lb.innerHTML = rows.length ? rows.map(function (x) { return '<div class="mrp-lb' + (x.me ? ' me' : '') + '"><div class="mrp-rk r' + x.rank + '">' + x.rank + '</div><span>' + esc(x.n) + (x.me ? ' (Anda)' : '') + '<em>' + x.done + ' selesai · ' + esc(x.tier) + (x.rating ? ' · ★ ' + x.rating : '') + '</em></span><b>' + x.points + '</b></div>'; }).join('')
            : '<div class="mrp-note">Belum ada yang layak dalam tempoh ini (minimum ' + b.data.minRank + ' pesanan selesai).</div>';
        }).catch(function (e) { lb.textContent = errMsg(e); });
      };
      s.bd.querySelector('.mrp-tabs').onclick = function (e) { var b = e.target.closest('[data-p]'); if (!b) return; s.bd.querySelectorAll('.mrp-tabs button').forEach(function (x) { x.classList.toggle('on', x === b); }); load(b.dataset.p); };
      load('week');
    }).catch(function (e) { s.bd.innerHTML = '<div class="mrp-c">' + esc(errMsg(e)) + '</div>'; });
    return s;
  }

  /* ---------- MYRIDERKU AI ---------- */
  var QUICK = {
    customer: ['Macam mana nak hantar barang?', 'Cara beli di kedai MYRIDERKU', 'Bagaimana jejak pesanan saya?', 'Apa itu Program Pembimbing?'],
    rider: ['Tips dapat lebih banyak tawaran', 'Langkah selamat waktu hujan', 'Cara buat pengeluaran wallet', 'Bagaimana Mata Prestasi dikira?'],
    vendor: ['Beri idea promosi minggu ini', 'Tulis kapsyen TikTok untuk kedai saya', 'Cadangkan menu baharu', 'Analisis jualan 30 hari saya'],
    admin: ['Draf pengumuman kepada Rider', 'Ringkaskan polisi pengeluaran', 'Idea kempen pelanggan baharu']
  };
  function sorok() { try { return localStorage.getItem('mrp_fab_sorok') === '1'; } catch (e) { return false; } }
  function prof(pose) { return g.MRKProf ? '<div class="mrp-pf">' + g.MRKProf.svg(pose) + '</div>' : '<img src="' + MASCOT + '" alt="Maskot MYRIDERKU">'; }
  function ai(role) {
    role = QUICK[role] ? role : 'customer';
    var KEY = 'mrp_ai_' + role, hist = [];
    try { hist = JSON.parse(sessionStorage.getItem(KEY) || '[]').slice(-12); } catch (e) { hist = []; }
    var foot = '<div class="mrp-in"><input id="mrpQ" maxlength="600" placeholder="Tanya MYRIDERKU AI…" autocomplete="off" disabled><button type="button" id="mrpGo" aria-label="Hantar" disabled>' + I('send', 20) + '</button></div>';
    var s = sheet('MYRIDERKU AI', '<div id="mrpAi"><div class="mrp-hero">' + prof('biasa') + '</div><div class="mrp-note" style="text-align:center">Menyemak status…</div></div>', { mascot: false, foot: foot });
    var box = s.bd.querySelector('#mrpAi'), q = s.el.querySelector('#mrpQ'), go = s.el.querySelector('#mrpGo'), remain = null;
    var gaya = 'lambai';
    var draw = function () {
      box.innerHTML = '<div class="mrp-hero">' + prof(gaya) + '<div style="font-weight:900;margin-top:4px">Hai! Saya Profesor MYRIDERKU.</div><div class="mrp-note">Tanya Profesor, kita cari jawapannya sama-sama 🤍 Jawapan AI mungkin tidak tepat — untuk hal bayaran dan polisi, rujuk Pasukan MYRIDERKU.</div></div>'
        + '<div class="mrp-chips"><button type="button" data-st="1" style="background:#0F1B3D;color:#fff;border-color:#0F1B3D">✨ Studio Promosi</button>' + QUICK[role].map(function (x) { return '<button type="button">' + esc(x) + '</button>'; }).join('') + '</div>'
        + '<div class="mrp-chat">' + hist.map(function (m, i) { return '<div class="mrp-m ' + (m.r === 'u' ? 'u' : 'a') + '">' + (gaya === 'angguk' && i === hist.length - 1 && g.MRKProf ? prof('angguk') : '') + esc(m.t) + '</div>'; }).join('') + '</div>'
        + (remain != null ? '<div class="mrp-note" style="text-align:center;margin-top:8px">Baki soalan hari ini: ' + remain + '</div>' : '')
        + (d.querySelector('.mrp-fab') ? '<button type="button" class="mrp-sorokbtn">' + (sorok() ? 'Tunjuk butang Profesor' : 'Sorok butang Profesor (masih ada dalam menu ☰)') + '</button>' : '');
      s.bd.scrollTop = s.bd.scrollHeight;
    };
    var ask = function (text) {
      text = String(text || '').trim(); if (text.length < 2 || go.disabled) return;
      var prev = hist.slice(-6);
      gaya = 'biasa'; hist.push({ r: 'u', t: text }); draw();
      var wait = d.createElement('div'); wait.className = 'mrp-m a'; wait.innerHTML = (g.MRKProf ? prof('fikir') : '') + 'Sedang berfikir…'; box.querySelector('.mrp-chat').appendChild(wait); s.bd.scrollTop = s.bd.scrollHeight;
      q.value = ''; go.disabled = true;
      api().aiAsk(role, text, prev).then(function (r) {
        hist.push({ r: 'a', t: r.data.answer }); remain = r.data.remaining; gaya = 'angguk';
      }).catch(function (e) { gaya = 'biasa'; hist.push({ r: 'a', t: '⚠️ ' + errMsg(e) }); }).then(function () {
        try { sessionStorage.setItem(KEY, JSON.stringify(hist.slice(-12))); } catch (e) {}
        go.disabled = false; draw(); q.focus();
      });
    };
    box.addEventListener('click', function (e) { var z = e.target.closest('.mrp-sorokbtn'); if (z) { var h = !sorok(); try { localStorage.setItem('mrp_fab_sorok', h ? '1' : '0'); } catch (x) {} var f = d.querySelector('.mrp-fab'); if (f) f.classList.toggle('mrp-sorok', h); draw(); return; } var b = e.target.closest('.mrp-chips button'); if (!b) return; if (b.dataset.st) { s.close(); studio({ role: role }); return; } ask(b.textContent); });
    go.onclick = function () { ask(q.value); };
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter') ask(q.value); });
    api().aiStatus(role).then(function (r) {
      var x = r.data;
      if (!x.active) {
        box.innerHTML = '<div class="mrp-hero">' + prof('biasa') + '</div><div class="mrp-c" style="text-align:center"><span class="mrp-pill">BELUM AKTIF</span><div style="font-weight:900;margin:10px 0 4px">MYRIDERKU AI</div><div class="mrp-note">' + esc(x.msg || 'MYRIDERKU AI belum diaktifkan.') + '</div></div>'
          + '<div class="mrp-c mrp-note">Apabila diaktifkan, MYRIDERKU AI boleh membantu: ' + (role === 'vendor' ? 'idea promosi, kapsyen media sosial, cadangan menu dan analisis jualan kedai anda.' : role === 'rider' ? 'tips kerja, keselamatan, penerangan Mata Prestasi dan bantuan aplikasi.' : 'cara menempah, membeli di kedai, menjejak pesanan dan bantuan aplikasi.') + '</div>';
        return;
      }
      remain = x.remaining; q.disabled = false; go.disabled = false; draw(); q.focus();
    }).catch(function (e) { box.innerHTML = '<div class="mrp-c">' + esc(errMsg(e)) + '</div>'; });
    return s;
  }

  /* Kongsi pautan jemputan Program Pembimbing (kod & pautan sebenar dari backend) */
  function shareReferral() {
    var w = toast('Menyediakan pautan jemputan…');
    api().pembimbingDashboard().then(function (r) {
      w.remove();
      var x = r.data; share({ title: 'Jemput rakan ke MYRIDERKU (kod ' + x.code + ')', sheetTitle: 'Jemput Rakan Niaga', url: x.url, text: 'Jom sertai MYRIDERKU — penghantaran & kedai tempatan. Guna kod saya ' + x.code + ':' });
    }).catch(function (e) { toast(errMsg(e)); });
  }
  /* ---------- Komuniti: kad aktiviti harian di laman utama (backend social; tersembunyi jika suis dimatikan) ---------- */
  function community(el, role) {
    if (!el || !g.MYRIDERKU_V81 || !g.MYRIDERKU_V81.social) return;
    var as = role === 'rider' || role === 'vendor' ? role : 'customer', url = 'komuniti.html' + (as === 'customer' ? '' : '?as=' + as);
    var S = function (op, x) { x = x || {}; x.as = as; return api().social(op, x).then(function (r) { return r.data; }); };
    var fa; try { fa = as === 'customer' ? g.firebase.app() : g.firebase.app(as); } catch (e) { return; }
    var done = false, off = fa.auth().onAuthStateChanged(function (u) { if (!u || done) return; done = true; if (off) off(); run(); });
    function run() { S('status').then(function (st) {
      if (!st.flags || !st.flags.komuniti) { el.innerHTML = ''; return; }
      var q = function (v) { return url + (url.indexOf('?') < 0 ? '?' : '&') + 'v=' + v; };
      var chips = [['Siar', 'feed', q('feed')]]; if (st.flags.pasukan) chips.push(['Pasukan', 'users', q('team')]); if (st.flags.kegiatanSosial) chips.push(['Kegiatan', 'cal', q('ev')]); if (st.flags.cabaran) chips.push(['Cabaran', 'trophy', q('cab')]); chips.push(['Profil', 'user', q('prof')]); if (g.Notification && Notification.permission === 'default' && api().pushConfig) api().pushConfig().then(function (r) { if (r.data && r.data.active) { var c = el.querySelector('.mrp-kc'); if (c) c.insertAdjacentHTML('afterbegin', '<a href="' + q('notif') + '">' + I('bell', 16) + ' Notifikasi telefon</a>'); } }).catch(function () {});
      el.innerHTML = '<div class="mrp-kom"><a class="mrp-kh" href="' + url + '"><span class="mrp-i">' + I('feed', 22) + '</span><span><b>Komuniti MYRIDERKU</b><small>Aktiviti terkini kedai & rakan anda</small></span>'
        + '<span class="mrp-kb' + (st.unread ? '' : ' z') + '">' + I('bell', 16) + ' ' + (st.unread > 9 ? '9+' : st.unread) + '</span></a><div class="mrp-kl">Memuatkan aktiviti…</div>'
        + '<div class="mrp-kc">' + chips.map(function (c) { return '<a href="' + c[2] + '">' + I(c[1], 16) + ' ' + c[0] + '</a>'; }).join('') + '</div></div>';
      var list = el.querySelector('.mrp-kl');
      S('feed', { tab: 'ikuti' }).then(function (r) { return r.posts && r.posts.length ? r : S('feed', { tab: 'semua' }); }).then(function (r) {
        var ps = (r.posts || []).slice(0, 3);
        list.innerHTML = ps.length ? ps.map(function (p) { return '<a href="' + url + '"><b>' + esc(p.n) + '</b> ' + esc(String(p.text || '').replace(/\s+/g, ' ').slice(0, 90)) + '</a>'; }).join('') : '<span>Belum ada siaran. Jadilah yang pertama berkongsi!</span>';
      }).catch(function () { list.innerHTML = '<span>Buka komuniti untuk melihat aktiviti.</span>'; });
    }).catch(function () { el.innerHTML = ''; }); }
  }


  /* ---------- Studio Promosi: kapsyen AI (aiAsk mode promo, kuota harian sama) + poster QR dalam telefon (percuma) ---------- */
  var PLAT = ['TikTok', 'Facebook', 'Instagram', 'WhatsApp'], LANG = ['Bahasa Melayu', 'Bahasa Melayu loghat santai', 'English', 'Mandarin (中文)', 'Tamil'];
  function studio(o) {
    o = o || {};
    var role = ['customer', 'rider', 'vendor', 'admin'].indexOf(o.role) >= 0 ? o.role : 'customer';
    var subj0 = o.subject || (role === 'rider' ? 'Jom jadi Rider MYRIDERKU — jana pendapatan ikut masa sendiri' : role === 'vendor' ? 'Kedai saya kini di MYRIDERKU — tempah & dihantar terus' : 'MYRIDERKU — penghantaran & kedai tempatan seluruh Malaysia');
    var opt = function (a) { return a.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join(''); };
    var s = sheet('Studio Promosi', '<div class="mrp-sd">'
      + '<div class="mrp-hero"><b>Promosi dalam 1 minit ✨</b><p>MYRIDERKU AI tulis kapsyen, anda dapat poster & video siap dengan QR pautan anda sendiri.</p><div class="mrp-st"><span>📝 Kapsyen</span><span>🖼️ Poster QR</span><span>🎬 Video 9:16</span></div></div>'
      + '<div class="mrp-cd"><h4><i>1</i>Apa yang hendak dipromosi?</h4><input id="stS" maxlength="160" aria-label="Subjek promosi">'
      + '<label>Platform</label><div class="mrp-pl" id="stPl">' + PLAT.map(function (x, i) { return '<button type="button" data-p="' + esc(x) + '"' + (i ? '' : ' class="on"') + '>' + esc(x) + '</button>'; }).join('') + '</div><input type="hidden" id="stP" value="' + esc(PLAT[0]) + '">'
      + '<label for="stL">Bahasa</label><select id="stL">' + opt(LANG) + '</select>'
      + '<button type="button" class="mrp-btn" id="stGo">✨ Jana kapsyen AI</button><div class="mrp-msg" id="stM"></div></div>'
      + '<div class="mrp-cd"><h4><i>2</i>Kapsyen anda</h4><textarea id="stO" maxlength="2200" aria-label="Kapsyen" placeholder="Tekan ✨ Jana kapsyen AI, atau tulis sendiri di sini."></textarea>'
      + '<div class="mrp-acts"><button type="button" class="mrp-btn alt" id="stC">📋 Salin</button><button type="button" class="mrp-btn alt" id="stSh">↗ Kongsi</button></div></div>'
      + '<div class="mrp-cd"><h4><i>3</i>Poster & video</h4><button type="button" class="mrp-btn" id="stPo">🖼️ Poster QR</button>'
      + '<label>📷 Gambar produk untuk video (hingga 4)</label><div id="stGm" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px"></div>'
      + '<div class="mrp-acts"><button type="button" class="mrp-btn alt" id="stGp">🛍️ Pilih produk</button><button type="button" class="mrp-btn alt" id="stGg">🖼️ Dari galeri</button></div><input type="file" id="stGf" accept="image/*" multiple hidden><div id="stGl"></div>'
      + '<label>Muzik video</label><div class="mrp-pl" id="stMu" style="grid-template-columns:repeat(3,1fr)">' + [['rawak', '🎲 Rawak'], ['ceria', '😄 Ceria'], ['santai', '🌙 Santai'], ['bertenaga', '⚡ Bertenaga'], ['tradisional', '🥁 Tradisional'], ['tiada', '🔇 Tiada']].map(function (m, i) { return '<button type="button" data-mu="' + m[0] + '"' + (i ? '' : ' class="on"') + '>' + m[1] + '</button>'; }).join('') + '</div>'
      + '<label for="stVs">Skrip video (Hook → Masalah → Penyelesaian → CTA)</label><textarea id="stVs" style="min-height:118px;font-size:13.5px" placeholder="Tekan 🎬 Video baharu — MYRIDERKU AI tulis skrip baharu setiap kali. Anda boleh ubah sebelum jana semula."></textarea>'
      + '<div class="mrp-acts"><button type="button" class="mrp-btn navy" id="stVd">🎬 Video baharu</button><button type="button" class="mrp-btn alt" id="stVr">🎲 Gaya lain</button></div>' + (function () { try { var c = JSON.parse(sessionStorage.getItem('mrk_ff') || 'null'); return g.MRKVidKilat && c && c.f && c.f.videoKilat ? '<button type="button" class="mrp-btn" id="stVk" style="margin-top:8px;width:100%">🎞️ Video Kilat — dari gambar anda (1 ketik)</button>' + (g.MRKSkrip ? '<button type="button" class="mrp-btn alt" id="stSk" style="margin-top:8px;width:100%">🎬 Skrip Video AI — Hook, Masalah, Penyelesaian, CTA</button>' : '') + '' : ''; } catch (e) { return ''; } })() + '<div class="mrp-msg" id="stM2"></div><div id="stImg"></div></div>'
      + '<p class="mrp-note" style="margin-top:12px">Kapsyen AI mungkin tidak tepat — semak sebelum dikongsi. Perkongsian dibuat secara manual melalui akaun anda sendiri, ikut polisi setiap platform.</p></div>');
    var $ = function (id) { return s.bd.querySelector('#' + id); }, curM = 'stM', msg = function (t) { $(curM).textContent = t || ''; };
    $('stS').value = subj0;
    if ($('stSk')) $('stSk').onclick = function () { s.close(); g.MRKSkrip.open({ role: role === 'admin' ? 'customer' : role, url: o.url || null }); };
    if ($('stVk')) $('stVk').onclick = function () { s.close(); g.MRKVidKilat.open({ role: role === 'admin' ? 'customer' : role, url: o.url || null }); };
    $('stPl').onclick = function (e) { var t = e.target.closest('[data-p]'); if (!t) return; [].forEach.call(this.children, function (c) { c.classList.toggle('on', c === t); }); $('stP').value = t.getAttribute('data-p'); };
    var dash = function () { return api().pembimbingDashboard ? api().pembimbingDashboard().then(function (r) { return r.data || {}; }).catch(function () { return {}; }) : Promise.resolve({}); };
    // o.refShop: pautan kedai + kod rujukan Vendor sendiri (klik & pelanggan baharu dikira dalam statistik promosi)
    var apiB = String((g.RKB_CFG && (g.RKB_CFG.kedaiUrl || g.RKB_CFG.apiUrl)) || '').replace(/\/$/, ''), kd = (String(o.url || '').match(/[?&]kedai=([^&#]+)/) || [])[1];
    // Pautan pendek API (/r/KOD?k=kedai): klik dikira + pratonton kedai bergambar di WhatsApp/FB/Telegram
    var urlP = o.url && o.refShop ? dash().then(function (x) { return x.code ? (apiB && kd ? (g.MRPromo && g.MRPromo.nama && g.RKB_CFG.kedaiUrl ? g.MRPromo.link(decodeURIComponent(kd), x.code) : apiB + '/r/' + encodeURIComponent(x.code) + '?k=' + kd) : o.url + (o.url.indexOf('?') < 0 ? '?' : '&') + 'ref=' + encodeURIComponent(x.code)) : o.url; })
      : o.url ? Promise.resolve(o.url) : (api().pembimbingDashboard ? api().pembimbingDashboard().then(function (r) { return r.data && r.data.url; }).catch(function () { return null; }) : Promise.resolve(null));
    var link = function () { return urlP.then(function (u) { return u || location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + '/index.html'; }); };
    var cap = function () { return $('stO').value.trim(); };
    $('stGo').onclick = function () { curM = 'stM';
      var b = this; b.disabled = true; msg('MYRIDERKU AI sedang menulis…');
      link().then(function (u) {
        var q = 'Platform: ' + $('stP').value + '. Bahasa: ' + $('stL').value + '. Subjek: ' + $('stS').value.trim().slice(0, 160) + '. Pautan: ' + u + (o.hint ? '. Maklumat: ' + String(o.hint).slice(0, 160) : '');
        return api().aiAsk(role, q.slice(0, 600), [], 'promo').then(function (r) { $('stO').value = r.data.answer; msg('Siap. Baki soalan AI hari ini: ' + r.data.remaining); });
      }).catch(function (e) {
        // AI tidak tersedia → templat asas supaya Studio tetap berguna (tiada dakwaan rekaan)
        link().then(function (u) { if (!cap()) $('stO').value = $('stS').value.trim() + '\n\nKedai dan rider tempatan kita berusaha setiap hari, tetapi ramai jiran belum mengenali mereka. Lama-lama, yang dekat pun terasa jauh. Kita semua pernah begitu 🤍\n\nDi MYRIDERKU, pesan dari kedai tempatan dan rider tempatan hantar.\n\n👉 Tengok di sini: ' + u + '\n\n#MYRIDERKU #Malaysia #PenghantaranTempatan'; });
        msg('⚠️ ' + errMsg(e) + ' Templat asas disediakan — boleh diubah.');
      }).then(function () { b.disabled = false; });
    };
    $('stC').onclick = function () { if (!cap()) return msg('Tiada kapsyen.'); (navigator.clipboard ? navigator.clipboard.writeText(cap()) : Promise.reject()).then(function () { msg('Kapsyen disalin ✔'); }).catch(function () { $('stO').select(); msg('Tekan lama untuk salin.'); }); };
    $('stSh').onclick = function () { if (!cap()) return msg('Tiada kapsyen.'); if (navigator.share) navigator.share({ text: cap() }).catch(function () {}); else link().then(function (u) { share({ title: $('stS').value.trim(), text: cap(), url: u }); }); };
    $('stPo').onclick = function () { curM = 'stM2';
      var b = this; b.disabled = true; msg('Menyediakan poster…');
      link().then(function (u) {
        var body = cap().replace(/https?:\/\/\S+/g, '').replace(/#\S+/g, '').replace(/\s+/g, ' ').trim().slice(0, 220);
        return makeCard({ qr: true, stamp: 'Imbas QR atau tekan pautan untuk mula', kicker: o.kicker || 'MYRIDERKU', title: $('stS').value.trim().slice(0, 90), body: body || 'Imbas QR untuk mula.', url: u, img: o.img || null, theme: 'rawak' }).then(function (k) {
          var file = k.blob && typeof File === 'function' ? new File([k.blob], 'myriderku-promosi.png', { type: 'image/png' }) : null;
          var canFile = !!(file && navigator.canShare && navigator.canShare({ files: [file] }));
          $('stImg').innerHTML = '<img src="' + k.dataUrl + '" alt="Poster promosi" style="width:100%;border-radius:14px;margin-top:8px;display:block">'
            + '<div class="mrp-acts" style="grid-template-columns:1fr 1fr">' + (canFile ? '<button type="button" class="mrp-btn" data-pf="1">Kongsi poster</button>' : '') + '<a class="mrp-btn alt" style="text-align:center;text-decoration:none" download="myriderku-promosi.png" href="' + k.dataUrl + '">Muat turun</a></div>';
          var pf = $('stImg').querySelector('[data-pf]'); if (pf) pf.onclick = function () { navigator.share({ files: [file], text: cap() || u }).catch(function () {}); };
          msg('Poster siap (gaya ' + (k.theme || 'klasik') + '). Tekan Poster QR lagi untuk gaya lain 🎲');
        });
      }).catch(function () { msg('Poster tidak dapat dijana pada peranti ini.'); }).then(function () { b.disabled = false; });
    };
    $('stMu').onclick = function (e) { var t = e.target.closest('[data-mu]'); if (!t) return; [].forEach.call(this.children, function (c) { c.classList.toggle('on', c === t); }); };
    var lib = makeVideo.lib({ role: role, kicker: o.kicker, url: o.url }), vName = String(o.subject || $('stS').value || '').split(/ kini | dari | — | \(/)[0].trim().slice(0, 40);
    var getScript = function (fresh) {
      var cur = makeVideo.parse($('stVs').value);
      if (cur && !fresh) return Promise.resolve(cur);
      var q = 'Jenis: ' + ({ pelanggan: 'ajak orang guna MYRIDERKU', rider: 'ajak orang jadi Rider MYRIDERKU', kedai: 'promosi kedai di MYRIDERKU', produk: 'promosi produk pilihan di MYRIDERKU' }[lib]) + '. Subjek: ' + $('stS').value.trim().slice(0, 160) + '. Bahasa: ' + $('stL').value + '. Pilih situasi harian yang berbeza daripada biasa.';
      return (api().aiAsk ? api().aiAsk(role, q.slice(0, 600), [], 'video').then(function (r) { var p = makeVideo.parse(r.data && r.data.answer); if (!p) throw new Error('format'); return p; }) : Promise.reject(new Error('x')))
        .catch(function () { return makeVideo.script(lib, vName); });
    };
    var render = function (b, fresh) { curM = 'stM2';
      if (!makeVideo.ok()) return msg('Telefon/pelayar ini tidak menyokong rakaman video. Guna Poster.');
      var bs = [$('stVd'), $('stVr')]; bs.forEach(function (x) { x.disabled = true; }); msg(fresh ? 'MYRIDERKU AI sedang menulis skrip baharu…' : 'Menjana gaya baharu…');
      var mu = (s.bd.querySelector('#stMu .on') || {}).getAttribute ? s.bd.querySelector('#stMu .on').getAttribute('data-mu') : 'rawak';
      Promise.all([link(), getScript(fresh)]).then(function (r) {
        var u = r[0], sc = r[1]; $('stVs').value = makeVideo.text(sc); msg('Menjana video… (±15 saat, jangan tutup skrin)');
        return makeVideo({ script: sc, url: u, img: GM.length ? null : o.img || null, imgEls: GM.map(function (q) { return q.im; }), music: mu === 'rawak' ? null : mu }).then(function (v) {
          var file = typeof File === 'function' ? new File([v.blob], 'myriderku-promosi.' + v.ext, { type: v.type }) : null;
          var canFile = !!(file && navigator.canShare && navigator.canShare({ files: [file] })), src = URL.createObjectURL(v.blob);
          $('stImg').innerHTML = '<video src="' + src + '" controls playsinline loop style="width:100%;max-height:70vh;border-radius:14px;margin-top:8px;background:#000;display:block"></video>'
            + '<div class="mrp-acts" style="grid-template-columns:1fr 1fr">' + (canFile ? '<button type="button" class="mrp-btn" data-vf="1">Kongsi video</button>' : '') + '<a class="mrp-btn alt" style="text-align:center;text-decoration:none" download="myriderku-promosi.' + v.ext + '" href="' + src + '">Muat turun</a></div>';
          var vf = $('stImg').querySelector('[data-vf]'); if (vf) vf.onclick = function () { navigator.share({ files: [file], text: cap() || u }).catch(function () {}); };
          msg('Siap: gaya ' + v.theme + (v.music ? ' · muzik ' + v.music : ' · tanpa muzik') + ' (' + v.ext.toUpperCase() + ', ' + Math.round(v.blob.size / 1024) + ' KB). Tekan 🎲 untuk gaya lain.');
        });
      }).catch(function (e) { msg('Video tidak dapat dijana: ' + errMsg(e)); }).then(function () { bs.forEach(function (x) { x.disabled = false; }); });
    };
    /* 📷 Gambar produk: produk sebenar (affiliateProducts sedia ada; Vendor hanya produk sendiri) atau galeri telefon. Harga tidak dipaparkan. */
    var GM = [], drawGm = function () { $('stGm').innerHTML = GM.length ? GM.map(function (g2, i) { return '<span style="position:relative"><img src="' + esc(g2.src) + '" alt="" style="width:64px;height:64px;object-fit:cover;border-radius:12px;display:block"><button type="button" data-gx="' + i + '" aria-label="Buang" style="position:absolute;top:-6px;right:-6px;width:22px;height:22px;border-radius:50%;border:0;background:#C73448;color:#fff;font-weight:900">×</button></span>'; }).join('') : '<span class="mrp-note" style="margin:0">Tiada gambar — video guna latar warna. Tambah gambar produk supaya lebih menarik.</span>'; };
    var addGm = function (src, cors) { if (GM.length >= 4) return msg('Maksimum 4 gambar.'); var im = new Image(); if (cors) im.crossOrigin = 'anonymous'; im.onload = function () { GM.push({ src: src, im: im }); drawGm(); }; im.onerror = function () { msg('Gambar tidak dapat dimuatkan.'); }; im.src = src; };
    drawGm(); if (o.img && /^https:\/\//.test(o.img)) addGm(o.img, true);
    $('stGm').onclick = function (e) { var b = e.target.closest('[data-gx]'); if (!b) return; var k = +b.getAttribute('data-gx'); if (/^blob:/.test(GM[k].src)) URL.revokeObjectURL(GM[k].src); GM.splice(k, 1); drawGm(); };
    $('stGg').onclick = function () { $('stGf').click(); };
    $('stGf').onchange = function () { [].slice.call(this.files || [], 0, 4).forEach(function (f) { if (/^image\//.test(f.type)) addGm(URL.createObjectURL(f), false); }); this.value = ''; };
    var PRS = null;
    $('stGp').onclick = function () { var V = g.MYRIDERKU_V81; if (!V || typeof V.affiliateProducts !== 'function') { $('stGl').innerHTML = '<p class="mrp-note">Log masuk untuk memilih produk.</p>'; return; }
      $('stGl').innerHTML = '<p class="mrp-note">Memuatkan produk…</p>';
      V.affiliateProducts().then(function (r) { PRS = ((r && r.data && r.data.products) || []).filter(function (p2) { return p2.img && (role !== 'vendor' || !o.uid || p2.v === o.uid); }).slice(0, 60);
        $('stGl').innerHTML = PRS.length ? '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;max-height:240px;overflow:auto;margin-top:6px">' + PRS.map(function (p2, i) { return '<button type="button" data-gi="' + i + '" style="border:0;padding:0;background:none;text-align:left"><img src="' + esc(p2.img) + '" alt="" loading="lazy" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;display:block"><small style="display:block;font-size:11px;line-height:1.2;max-height:2.4em;overflow:hidden">' + esc(p2.n) + '</small></button>'; }).join('') + '</div>' : '<p class="mrp-note">Tiada produk bergambar ditemui. Guna 🖼️ Dari galeri.</p>'; },
        function () { $('stGl').innerHTML = '<p class="mrp-note">Tidak dapat memuatkan produk. Cuba lagi.</p>'; }); };
    $('stGl').onclick = function (e) { var b = e.target.closest('[data-gi]'); if (!b) return; var p2 = PRS[+b.getAttribute('data-gi')]; addGm(p2.img, true); b.style.opacity = '.4'; };
    $('stVd').onclick = function () { render(this, true); };
    $('stVr').onclick = function () { render(this, false); };
    return s;
  }

  /* ---------- Video Promosi 9:16 dijana dalam telefon (canvas + MediaRecorder + Web Audio; tiada pelayan, tiada kos) ----------
     Struktur: HOOK → MASALAH → PENYELESAIAN → CTA (QR pautan pengguna). Setiap video: tema, latar, animasi teks & muzik dipilih
     secara rawak, jadi tiada dua video yang sama. Muzik dicipta oleh kod (bukan lagu orang) — tiada isu hak cipta. */
  function pickType(audio) {
    if (!g.MediaRecorder || !MediaRecorder.isTypeSupported) return null;
    var L = (audio ? ['video/mp4;codecs=avc1,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus'] : [])
      .concat(['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']);
    for (var i = 0; i < L.length; i++) if (MediaRecorder.isTypeSupported(L[i])) return L[i];
    return null;
  }
  var rnd = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  /* Perpustakaan skrip (digunakan bila AI tidak aktif/gagal). Situasi harian sebenar; tiada harga/angka/janji rekaan. */
  var VLIB = {
    pelanggan: { s: [
      ['Hujan lebat, perut lapar?', 'Nak keluar beli makanan pun susah, jalan pula licin.', 'Tempah di MYRIDERKU — rider tempatan hantar terus ke pintu.'],
      ['Sibuk kerja sampai lupa makan?', 'Tiada masa nak keluar, kedai pula jauh.', 'Pilih kedai berdekatan dalam MYRIDERKU, tunggu sahaja sampai.'],
      ['Barang tertinggal di rumah kawan?', 'Nak ambil sendiri makan masa dan minyak.', 'MYRIDERKU hantarkan — boleh jejak rider secara langsung.'],
      ['Anak demam, ubat dah habis?', 'Tak boleh tinggalkan anak seorang diri di rumah.', 'Minta rider MYRIDERKU belikan dan hantar ke rumah.'],
      ['Teringin makanan kedai kampung?', 'Kedai kegemaran tiada dalam app besar.', 'Kedai tempatan kini di MYRIDERKU — sokong peniaga sekitar anda.'],
      ['Nak kirim barang dalam bandar hari ini?', 'Servis pos biasa ambil masa berhari-hari.', 'Rider MYRIDERKU ambil dan hantar terus, hari yang sama.'],
      ['Balik kerja lewat malam, dapur kosong?', 'Kedai dekat rumah dah nak tutup.', 'Buka MYRIDERKU, pilih kedai yang masih buka, rider hantarkan.'],
      ['Tetamu datang mengejut?', 'Tak sempat masak untuk semua orang.', 'Tempah dari kedai tempatan di MYRIDERKU — sampai sebelum tetamu bosan.'],
      ['Kereta rosak, nak beli barang dapur?', 'Kedai runcit jauh, tiada kenderaan.', 'Rider MYRIDERKU belikan dan hantar ke rumah anda.'],
      ['Hari gaji dah dekat, nak belanja keluarga?', 'Bawa semua orang keluar makan memang penat.', 'Tempah makanan kegemaran keluarga di MYRIDERKU, makan di rumah.'],
      ['Dokumen penting perlu sampai hari ini?', 'Tak sempat hantar sendiri, mesyuarat bertindih.', 'Rider MYRIDERKU ambil dan hantar — boleh pantau di peta.'],
      ['Ibu bapa tinggal jauh?', 'Risau mereka susah nak keluar beli keperluan.', 'Tempah melalui MYRIDERKU, rider tempatan hantar ke rumah mereka.'],
      ['Bersalin, berpantang di rumah?', 'Tak boleh keluar, tapi keperluan tetap ada.', 'MYRIDERKU bantu hantar makanan dan barang terus ke pintu.'],
      ['Nak sarapan tapi malas keluar?', 'Pagi-pagi jalan sesak, parkir pun susah.', 'Pilih kedai sarapan berdekatan di MYRIDERKU, tunggu di rumah.'],
      ['Kerja dari rumah sepanjang hari?', 'Mesyuarat tak henti, tiada masa keluar makan tengah hari.', 'Tempah di MYRIDERKU antara mesyuarat — rider hantar terus.'],
      ['Hadiah hari jadi terlupa?', 'Kedai jauh, majlis malam ini.', 'Pilih dari kedai tempatan di MYRIDERKU, rider hantar hari ini juga.']],
      c: ['Imbas QR & cuba sekarang', 'Daftar percuma hari ini', 'Tekan pautan, tempah sekarang'] },
    rider: { s: [
      ['Ada motor, ada masa terluang?', 'Masa lapang terbuang begitu sahaja.', 'Jadi Rider MYRIDERKU — ambil job ikut masa sendiri.'],
      ['Nak kerja ikut jadual sendiri?', 'Kerja tetap susah nak seimbang dengan keluarga.', 'Rider MYRIDERKU pilih sendiri bila nak online.'],
      ['Kenal jalan kampung sendiri?', 'Kepakaran tempatan tak pernah dihargai.', 'MYRIDERKU perlukan rider yang kenal kawasan sendiri.'],
      ['Habis kerja, terus balik rumah?', 'Petang dan malam berlalu tanpa pendapatan tambahan.', 'Online sebagai Rider MYRIDERKU bila-bila anda sedia.'],
      ['Pelajar perlukan duit belanja?', 'Kerja sambilan biasa ikat jadual kelas.', 'Rider MYRIDERKU fleksibel — anda tentukan masa.'],
      ['Motor ada, minyak naik?', 'Belanja harian makin tinggi.', 'Jadikan perjalanan anda pendapatan tambahan bersama MYRIDERKU.'],
      ['Hujung minggu terluang?', 'Duduk rumah tanpa buat apa-apa.', 'Online sebagai Rider MYRIDERKU hujung minggu, ikut masa anda.'],
      ['Baru berhenti kerja?', 'Cari kerja baharu ambil masa.', 'Sementara itu, daftar Rider MYRIDERKU dan mula ambil job tempatan.'],
      ['Suka meronda kawasan sendiri?', 'Tak sangka boleh jadi sumber pendapatan.', 'Rider MYRIDERKU hantar dalam kawasan yang anda kenal.'],
      ['Nak bantu peniaga tempatan?', 'Kedai kecil susah nak hantar ke pelanggan.', 'Jadi Rider MYRIDERKU — jambatan kedai tempatan dan pelanggan.'],
      ['Pesara yang masih aktif?', 'Masa banyak, tenaga masih ada.', 'Rider MYRIDERKU: pilih sendiri job dan jarak yang selesa.'],
      ['Tunggu anak habis sekolah?', 'Masa menunggu terbuang setiap hari.', 'Ambil job MYRIDERKU berdekatan sementara menunggu.'],
      ['Pendapatan sekarang tak cukup?', 'Kos hidup naik setiap bulan.', 'Rider MYRIDERKU boleh jadi sumber tambahan ikut masa anda.'],
      ['Nak kerja tanpa bos memantau?', 'Kerja pejabat rasa terkongkong.', 'Sebagai Rider MYRIDERKU, anda yang tentukan bila online.'],
      ['Kenal semua jalan pintas kawasan?', 'Kemahiran itu belum pernah jadi duit.', 'MYRIDERKU hargai rider yang kenal kawasan sendiri.'],
      ['Selalu tolong jiran belikan barang?', 'Buat secara percuma, penat pun tak terbalas.', 'Daftar Rider MYRIDERKU — bantu orang dan dapat pendapatan.']],
      c: ['Imbas QR & daftar Rider', 'Jom sertai hari ini', 'Tekan pautan & mula'] },
    kedai: { s: [
      ['Masakan sedap, tapi kedai sunyi?', 'Ramai orang tak tahu kedai ini wujud.', '{S} kini di MYRIDERKU — tempah terus dari telefon.'],
      ['Tak sempat singgah kedai kegemaran?', 'Hujan, sibuk, jauh — selalu terlepas.', '{S} hantar ke rumah melalui rider MYRIDERKU.'],
      ['Lapar? Tak payah beratur.', 'Waktu puncak, kedai penuh dan lama menunggu.', 'Tempah {S} di MYRIDERKU, rider ambilkan untuk anda.'],
      ['Cari kedai tempatan yang betul-betul sedap?', 'Susah jumpa dalam app besar yang penuh iklan.', '{S} ada di MYRIDERKU — sokong peniaga tempatan.'],
      ['Menu baharu baru keluar!', 'Pelanggan tetap belum tahu pun.', '{S} — lihat menu penuh & tempah di MYRIDERKU.'],
      ['Hujan turun, malas keluar?', 'Kedai kegemaran tetap teringat-ingat.', '{S} boleh dihantar ke rumah melalui MYRIDERKU.'],
      ['Tengah hari, perut berbunyi?', 'Waktu rehat singkat, kedai penuh.', 'Tempah {S} di MYRIDERKU sebelum lapar makin teruk.'],
      ['Kenduri kecil di rumah?', 'Nak masak banyak memang tak menang tangan.', 'Tempah dari {S} melalui MYRIDERKU, dihantar terus.'],
      ['Rasa air tangan tempatan?', 'Makanan francais rasa sama sahaja di mana-mana.', '{S} — cita rasa tempatan, tempah di MYRIDERKU.'],
      ['Supper malam ni?', 'Dah pakai baju tidur, malas nak keluar.', '{S} ada di MYRIDERKU — rider hantar ke pintu.'],
      ['Kawan sekerja ajak pesan makan?', 'Seorang kena turun ambil, semua menunggu.', 'Tempah {S} bersama di MYRIDERKU, rider hantar ke pejabat.'],
      ['Peniaga tempatan perlukan sokongan anda!', 'Kedai kecil sukar bersaing dengan rangkaian besar.', 'Tempah dari {S} di MYRIDERKU — setiap pesanan menyokong mereka.'],
      ['Hari ini masak apa?', 'Soalan sama setiap hari, idea dah habis.', 'Lihat menu {S} di MYRIDERKU — biar kedai yang masak.'],
      ['Baru pindah ke kawasan ini?', 'Belum tahu kedai mana yang sedap.', 'Cuba {S} — terus tempah di MYRIDERKU.'],
      ['Bajet terhad tapi nak makan sedap?', 'Susah cari pilihan berpatutan.', 'Semak menu & harga {S} di MYRIDERKU sebelum tempah.'],
      ['Hujung minggu bersama keluarga?', 'Semua orang nak makanan berbeza.', 'Pilih dari menu {S} di MYRIDERKU, satu pesanan untuk semua.']],
      c: ['Imbas QR & tempah sekarang', 'Cuba hari ini, tekan pautan', 'Tempah sekarang di MYRIDERKU'] },
    produk: { s: [
      ['Yang ini memang saya suka!', 'Selalu ragu nak beli barang tempatan secara online?', '{S} — tempah di MYRIDERKU, dihantar rider tempatan.'],
      ['Tengah cari buah tangan?', 'Nak keluar cari pun tiada masa.', '{S} boleh ditempah di MYRIDERKU dan dihantar terus.'],
      ['Ini pilihan saya minggu ini 👇', 'Barang bagus selalunya tersorok di kedai kecil.', '{S} kini di MYRIDERKU — senang tempah, terus sampai.'],
      ['Jumpa barang ni, terus jatuh hati!', 'Susah nak jumpa di kedai biasa.', '{S} — tempah di MYRIDERKU, sampai ke rumah.'],
      ['Stok terhad — jangan terlepas!', 'Barang tempatan yang bagus cepat habis.', 'Dapatkan {S} di MYRIDERKU sementara ada.'],
      ['Hadiah untuk orang tersayang?', 'Tak tahu nak beli apa, masa pula suntuk.', '{S} — tempah di MYRIDERKU, rider hantar terus.'],
      ['Saya dah cuba, memang berbaloi!', 'Ramai ragu nak cuba produk kedai kecil.', '{S} ada di MYRIDERKU — cuba sendiri.'],
      ['Keperluan rumah dah habis?', 'Nak keluar beli satu barang pun leceh.', 'Tempah {S} di MYRIDERKU, tak perlu keluar rumah.'],
      ['Sokong produk tempatan hari ini!', 'Produk tempatan selalu tenggelam dengan jenama besar.', '{S} — beli di MYRIDERKU, sokong peniaga sekitar.'],
      ['Tengah cari idea snek petang?', 'Snek sama sahaja setiap hari, dah bosan.', 'Cuba {S} dari MYRIDERKU — dihantar terus.'],
      ['Kawan-kawan tanya saya beli di mana?', 'Penat nak terangkan satu-satu.', 'Ini dia — {S} di MYRIDERKU, tekan pautan saya.'],
      ['Barang wajib minggu ini 👇', 'Senarai beli-belah makin panjang.', 'Tambah {S} — tempah mudah di MYRIDERKU.'],
      ['Kualiti kedai tempatan, harga berpatutan?', 'Susah percaya sebelum cuba.', 'Lihat sendiri {S} di MYRIDERKU.'],
      ['Rezeki peniaga kecil, rezeki kita bersama.', 'Peniaga kecil perlukan pelanggan baharu.', 'Tempah {S} di MYRIDERKU dan kongsikan.'],
      ['Nak cuba sesuatu yang baharu?', 'Asyik beli benda yang sama.', 'Terokai {S} di MYRIDERKU hari ini.']],
      c: ['Imbas QR & dapatkan sekarang', 'Tekan pautan untuk tempah', 'Tempah melalui pautan saya'] }
  };
  function vScript(lib, name) {
    var L = VLIB[lib] || VLIB.pelanggan, f = function (t) { return t.replace(/\{S\}/g, name || 'Kedai ini'); };
    // Elak ulangan: ingat 8 skrip terakhir (localStorage) dan pilih yang belum digunakan
    var K = 'mrpVs_' + (VLIB[lib] ? lib : 'pelanggan'), used = []; try { used = JSON.parse(localStorage.getItem(K) || '[]'); } catch (e) { }
    var free = L.s.map(function (x, i) { return i; }).filter(function (i) { return used.indexOf(i) < 0; }), ix = rnd(free.length ? free : L.s.map(function (x, i) { return i; })), s = L.s[ix];
    try { used.push(ix); localStorage.setItem(K, JSON.stringify(used.slice(-Math.min(8, L.s.length - 1)))); } catch (e) { }
    return { hook: f(s[0]), masalah: f(s[1]), penyelesaian: f(s[2]), cta: rnd(L.c) };
  }
  function parseScript(t) {
    var g2 = function (k) { var m = new RegExp('^\\s*\\**' + k + '\\**\\s*[:：-]\\s*(.+)$', 'im').exec(String(t || '')); return m ? m[1].replace(/\*+/g, '').trim().slice(0, 110) : ''; };
    var r = { hook: g2('HOOK'), masalah: g2('MASALAH'), penyelesaian: g2('PENYELESAIAN'), cta: g2('CTA') };
    return r.hook && r.masalah && r.penyelesaian && r.cta ? r : null;
  }
  function scriptText(s) { return 'HOOK: ' + s.hook + '\nMASALAH: ' + s.masalah + '\nPENYELESAIAN: ' + s.penyelesaian + '\nCTA: ' + s.cta; }
  var THEMES = [
    { n: 'Merah Klasik', bg: ['#7A0A16', '#2A0A0E', '#0F1B3D'], ac: '#F2C94C', tag: '#E8333F' },
    { n: 'Neon Malam', bg: ['#0B0F2A', '#1A0B3D', '#04121F'], ac: '#22E3FF', tag: '#FF2E9A' },
    { n: 'Minimal Putih', bg: ['#FFFFFF', '#FFF4EE', '#FFE7DC'], ac: '#C8102E', tag: '#0F1B3D', dark: 1 },
    { n: 'Pasar Malam', bg: ['#FF6B2C', '#E8333F', '#7A0A16'], ac: '#FFF35C', tag: '#0F1B3D' },
    { n: 'Hijau Kampung', bg: ['#0E5E3A', '#0B3B2A', '#062019'], ac: '#F6D365', tag: '#FF8A3D' },
    { n: 'Biru Laut', bg: ['#0F4C81', '#0A2E55', '#06182E'], ac: '#FFD166', tag: '#EF476F' }
  ];
  /* Muzik asli dijana kod: 4 mood, progresi & melodi rawak setiap video. */
  function music(ac, out, mood, T) {
    var t0 = ac.currentTime + 0.05, M = {
      ceria: { bpm: 118 + Math.random() * 10, sc: [0, 2, 4, 5, 7, 9, 11], lead: 'square', kick: [0, 2], snare: [1, 3], hat: 2 },
      santai: { bpm: 80 + Math.random() * 8, sc: [0, 2, 3, 5, 7, 8, 10], lead: 'sine', kick: [0, 2.5], snare: [1, 3], hat: 1 },
      bertenaga: { bpm: 132 + Math.random() * 12, sc: [0, 2, 3, 5, 7, 8, 10], lead: 'sawtooth', kick: [0, 1, 2, 3], snare: [1, 3], hat: 4 },
      tradisional: { bpm: 96 + Math.random() * 10, sc: [0, 2, 4, 7, 9], lead: 'triangle', kick: [0, 1.5, 2.5], snare: [1, 3], hat: 2 }
    }[mood] || null;
    if (!M) return;
    var root = 48 + Math.floor(Math.random() * 7), beat = 60 / M.bpm, bars = Math.ceil(T / (beat * 4)) + 1;
    var prog = rnd([[0, 5, 3, 4], [0, 3, 4, 3], [5, 3, 0, 4], [0, 4, 5, 3]]), hz = function (n) { return 440 * Math.pow(2, (n - 69) / 12); };
    var deg = function (i) { var o = Math.floor(i / M.sc.length); return M.sc[((i % M.sc.length) + M.sc.length) % M.sc.length] + 12 * o; };
    var master = ac.createGain(); master.gain.setValueAtTime(0, t0); master.gain.linearRampToValueAtTime(0.55, t0 + 0.4); master.gain.setValueAtTime(0.55, t0 + T - 1.2); master.gain.linearRampToValueAtTime(0, t0 + T); master.connect(out);
    var nb = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate), nd = nb.getChannelData(0); for (var i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    var tone = function (type, f, t, dur, vol) { var o = ac.createOscillator(), gn = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(vol, t + 0.015); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(gn); gn.connect(master); o.start(t); o.stop(t + dur + 0.05); };
    var noise = function (t, dur, vol, fType, fq) { var s = ac.createBufferSource(), f = ac.createBiquadFilter(), gn = ac.createGain(); s.buffer = nb; f.type = fType; f.frequency.value = fq; gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(gn); gn.connect(master); s.start(t); s.stop(t + dur + 0.02); };
    var kick = function (t) { var o = ac.createOscillator(), gn = ac.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.18); gn.gain.setValueAtTime(0.9, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.25); o.connect(gn); gn.connect(master); o.start(t); o.stop(t + 0.3); };
    var mel = Math.floor(Math.random() * 4) + 7;
    for (var b = 0; b < bars; b++) {
      var bt = t0 + b * beat * 4, ch = prog[b % 4];
      if (bt > t0 + T) break;
      [0, 2, 4].forEach(function (k) { tone(mood === 'santai' ? 'sine' : 'triangle', hz(root + 12 + deg(ch + k)), bt, beat * 3.8, mood === 'santai' ? 0.06 : 0.04); });   // kord
      for (var q = 0; q < 4; q++) {
        var qt = bt + q * beat;
        tone('triangle', hz(root - 12 + deg(ch)), qt, beat * 0.9, 0.22);   // bass
        if (M.kick.indexOf(q) >= 0 || M.kick.indexOf(q + 0.5) >= 0) kick(qt + (M.kick.indexOf(q + 0.5) >= 0 ? beat / 2 : 0));
        if (M.snare.indexOf(q) >= 0) noise(qt, mood === 'tradisional' ? 0.12 : 0.18, mood === 'tradisional' ? 0.5 : 0.35, mood === 'tradisional' ? 'lowpass' : 'bandpass', mood === 'tradisional' ? 900 : 1800);
        for (var h = 0; h < M.hat; h++) noise(qt + h * beat / M.hat, 0.04, 0.12, 'highpass', 7000);
        for (var e = 0; e < 2; e++) { if (Math.random() < 0.65) { mel = Math.max(5, Math.min(14, mel + rnd([-2, -1, 1, 1, 2, 0]))); tone(M.lead, hz(root + 12 + deg(mel)), qt + e * beat / 2, beat * 0.45, M.lead === 'sine' ? 0.12 : 0.05); } }
      }
    }
  }
  function loadImgV(src) { return new Promise(function (ok) { if (!src || !/^https:\/\//.test(src)) return ok(null); var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = src; setTimeout(function () { ok(null); }, 6000); }); }
  function makeVideo(o) {
    if (o && o.url && !g.qrcode && !o._q) return loadQR().then(function () { return makeVideo(Object.assign({}, o, { _q: 1 })); });
    if (o && o.img && !o._i) return loadImgV(o.img).then(function (im) { return makeVideo(Object.assign({}, o, { _i: 1, imgEl: im, imgEls: o.imgEls && o.imgEls.length ? o.imgEls : im ? [im] : null })); });
    return new Promise(function (ok, bad) {
      var AC = g.AudioContext || g.webkitAudioContext, moods = ['ceria', 'santai', 'bertenaga', 'tradisional'];
      var mood = o.music === 'tiada' ? null : (moods.indexOf(o.music) >= 0 ? o.music : rnd(moods)), withA = !!(mood && AC);
      var type = pickType(withA); if (!type) return bad(new Error('Rakaman video tidak disokong.'));
      var th = o.theme != null && THEMES[o.theme] ? THEMES[o.theme] : rnd(THEMES), bgFx = rnd(['rays', 'bubbles', 'grid', 'confetti', 'waves']), txFx = rnd(['pop', 'slide', 'zoom', 'type']);
      var sc = o.script || vScript('pelanggan'), W = 720, H = 1280, c = d.createElement('canvas'); c.width = W; c.height = H;
      var PH = (o.imgEls || []).filter(Boolean); if (PH.length && !o.imgEl) o.imgEl = PH[0];
      var x = c.getContext('2d'), F = ' system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', cx = W / 2, fg = th.dark && !PH.length ? '#0F1B3D' : '#fff';
      var S = [{ k: 'hook', d: 3, tag: '', emo: rnd(['🤔', '😮', '👀', '⚡']) }, { k: 'masalah', d: 3, tag: 'MASALAH', emo: rnd(['😩', '😓', '🥲', '😤']) },
        { k: 'penyelesaian', d: 3.6, tag: 'PENYELESAIAN', emo: rnd(['✅', '🛵', '🎉', '💡']) }, { k: 'cta', d: 4.2, tag: '', emo: '👇' }];
      var T = 0; S.forEach(function (s) { s.t0 = T; T += s.d; });
      var qr = null; try { if (g.qrcode && o.url) { qr = g.qrcode(0, 'M'); qr.addData(String(o.url)); qr.make(); } } catch (e) { qr = null; }
      var dots = []; for (var i = 0; i < 26; i++) dots.push({ x: Math.random() * W, y: Math.random() * H, r: 6 + Math.random() * 26, v: 20 + Math.random() * 60, c: rnd([th.ac, th.tag, fg]) });
      var wrap = function (t, maxW) { var w = String(t).split(/\s+/), out = [], l = ''; w.forEach(function (k) { var q = l ? l + ' ' + k : k; if (l && x.measureText(q).width > maxW) { out.push(l); l = k; } else l = q; }); if (l) out.push(l); return out.slice(0, 6); };
      var ease = function (p) { p = Math.max(0, Math.min(1, p)); return 1 - Math.pow(1 - p, 3); };
      var back = function (p) { p = Math.max(0, Math.min(1, p)); var s2 = 1.70158; return 1 + (s2 + 1) * Math.pow(p - 1, 3) + s2 * Math.pow(p - 1, 2); };
      var logo = function (lx, ly, sc2) { x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = 6 * sc2; x.strokeStyle = '#ff5a3c'; x.beginPath(); x.moveTo(lx + 3 * sc2, ly + 23 * sc2); x.lineTo(lx + 11 * sc2, ly + 4 * sc2); x.lineTo(lx + 18 * sc2, ly + 15 * sc2); x.stroke(); x.strokeStyle = '#C73448'; x.beginPath(); x.moveTo(lx + 18 * sc2, ly + 15 * sc2); x.lineTo(lx + 23 * sc2, ly + 4 * sc2); x.lineTo(lx + 31 * sc2, ly + 23 * sc2); x.stroke(); x.restore(); };
      var cover = function (im, z, px, py) { var r = Math.max(W / im.width, H / im.height) * z, w = im.width * r, h = im.height * r; x.drawImage(im, (W - w) / 2 + px, (H - h) / 2 + py, w, h); };
      var bg = function (t) {
        if (PH.length) {   // 📷 gambar produk sebenar sebagai latar penuh (Ken Burns + peralihan), lapisan gelap supaya teks jelas
          var seg = T / PH.length, k = Math.min(PH.length - 1, Math.floor(t / seg)), lt2 = t - k * seg, z = 1.08 + .1 * (lt2 / seg), dir = k % 2 ? -1 : 1;
          cover(PH[k], z, dir * 30 * (lt2 / seg - .5), -20 * (lt2 / seg - .5));
          if (k + 1 < PH.length && lt2 > seg - .5) { x.save(); x.globalAlpha = (lt2 - seg + .5) / .5; cover(PH[k + 1], 1.08, 0, 0); x.restore(); }
          var sh = x.createLinearGradient(0, 0, 0, H); sh.addColorStop(0, 'rgba(10,16,35,.55)'); sh.addColorStop(.35, 'rgba(10,16,35,.25)'); sh.addColorStop(.6, 'rgba(10,16,35,.6)'); sh.addColorStop(1, 'rgba(10,16,35,.9)'); x.fillStyle = sh; x.fillRect(0, 0, W, H);
          logo(48, 60, 1.6); x.fillStyle = '#fff'; x.font = '900 40px' + F; x.textAlign = 'left'; x.fillText('MYRIDERKU', 112, 96); return;
        }
        var gr = x.createLinearGradient(0, 0, W * .3, H); gr.addColorStop(0, th.bg[0]); gr.addColorStop(.55, th.bg[1]); gr.addColorStop(1, th.bg[2]); x.fillStyle = gr; x.fillRect(0, 0, W, H);
        x.save(); x.globalAlpha = th.dark ? .08 : .1;
        if (bgFx === 'rays') { x.translate(cx, H * .45); x.rotate(t * .2); x.fillStyle = th.ac; for (var i = 0; i < 12; i++) { x.rotate(Math.PI / 6); x.beginPath(); x.moveTo(0, 0); x.lineTo(-60, -1100); x.lineTo(60, -1100); x.fill(); } }
        else if (bgFx === 'grid') { x.strokeStyle = th.ac; x.lineWidth = 2; var off = (t * 40) % 80; for (var gx = -80; gx < W + 80; gx += 80) { x.beginPath(); x.moveTo(gx + off, 0); x.lineTo(gx + off, H); x.stroke(); } for (var gy = -80; gy < H + 80; gy += 80) { x.beginPath(); x.moveTo(0, gy + off); x.lineTo(W, gy + off); x.stroke(); } }
        else if (bgFx === 'waves') { x.fillStyle = th.ac; for (var k = 0; k < 4; k++) { x.beginPath(); x.moveTo(0, H); for (var wx = 0; wx <= W; wx += 20) x.lineTo(wx, H * (.62 + k * .09) + Math.sin(wx / 90 + t * (1.4 + k * .3) + k) * 26); x.lineTo(W, H); x.fill(); } }
        else { x.globalAlpha = th.dark ? .14 : .18; dots.forEach(function (p) { var yy = (p.y - t * p.v) % H; if (yy < 0) yy += H; x.fillStyle = p.c; x.beginPath(); if (bgFx === 'confetti') { x.save(); x.translate(p.x, yy); x.rotate(t * 2 + p.r); x.fillRect(-p.r / 2, -p.r / 5, p.r, p.r / 2.5); x.restore(); } else { x.arc(p.x, yy, p.r, 0, 7); x.fill(); } }); }
        x.restore();
        logo(48, 60, 1.6); x.fillStyle = fg; x.font = '900 40px' + F; x.textAlign = 'left'; x.fillText('MYRIDERKU', 112, 96);
      };
      var bigText = function (txt, y0, lt, size, color) {
        x.font = '900 ' + size + 'px' + F; x.fillStyle = color; x.textAlign = 'center';
        var ls = wrap(txt, W - 110), lh = size * 1.22, top = y0 - (ls.length - 1) * lh / 2, words = 0, total = String(txt).split(/\s+/).length;
        ls.forEach(function (l, i) {
          var p = ease((lt - .1 - i * .14) / .5), y = top + i * lh;
          x.save();
          if (txFx === 'slide') { x.globalAlpha = p; x.translate((1 - p) * (i % 2 ? -260 : 260), 0); x.fillText(l, cx, y); }
          else if (txFx === 'zoom') { var z = back((lt - i * .12) / .55); x.globalAlpha = Math.min(1, p * 1.5); x.translate(cx, y); x.scale(Math.max(.01, z), Math.max(.01, z)); x.fillText(l, 0, 0); }
          else if (txFx === 'type') { var n = Math.floor(Math.max(0, lt - .1) * 26) - words; var vis = Math.max(0, Math.min(l.length, n)); x.fillText(l.slice(0, vis), cx, y); words += l.length; }
          else { var wl = l.split(' '), ww = x.measureText(l).width, sx = cx - ww / 2; x.textAlign = 'left'; wl.forEach(function (w, j) { var q = back((lt - .05 - (words + j) * (Math.min(1.2, 1.6 / total))) / .35); x.globalAlpha = Math.max(0, Math.min(1, q)); var wx = sx + x.measureText(wl.slice(0, j).join(' ') + (j ? ' ' : '')).width, mw = x.measureText(w).width; x.save(); x.translate(wx + mw / 2, y); x.scale(Math.max(.01, q), Math.max(.01, q)); x.fillText(w, -mw / 2, 0); x.restore(); }); words += wl.length; }
          x.restore();
        });
        return top + ls.length * lh;
      };
      var pill = function (txt, y, col) { x.font = '900 28px' + F; var w = x.measureText(txt).width + 44; x.fillStyle = col; x.beginPath(); if (x.roundRect) x.roundRect(cx - w / 2, y - 36, w, 52, 26); else x.rect(cx - w / 2, y - 36, w, 52); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText(txt, cx, y); };
      var frame = function (t) {
        bg(t); var s = S[S.length - 1]; for (var i = 0; i < S.length; i++) if (t < S[i].t0 + S[i].d) { s = S[i]; break; }
        var lt = t - s.t0, out = s.k === 'cta' ? 1 : 1 - ease((lt - s.d + .3) / .3);
        x.save(); x.globalAlpha = Math.max(0, out);
        if (lt < .12 && s.k !== 'hook') { x.fillStyle = th.ac; x.globalAlpha = .35 * (1 - lt / .12); x.fillRect(0, 0, W, H); x.globalAlpha = out; }   // kilat peralihan
        x.textAlign = 'center';
        if (s.k !== 'cta') {
          var em = back(lt / .45); x.font = Math.round(120 * Math.max(.01, em)) + 'px' + F; x.fillText(s.emo, cx, 400);
          if (s.tag) pill(s.tag, 500, s.k === 'masalah' ? th.tag : '#16A34A');
          var endY = bigText(sc[s.k], s.k === 'hook' ? 690 : 680, lt, s.k === 'hook' ? 64 : 54, fg);
          if (s.k === 'penyelesaian' && o.imgEl) { var ip = ease((lt - .5) / .5), iw = 380, ih = 260; x.globalAlpha = ip * out; x.save(); x.beginPath(); if (x.roundRect) x.roundRect(cx - iw / 2, endY + 10 + (1 - ip) * 40, iw, ih, 24); else x.rect(cx - iw / 2, endY + 10, iw, ih); x.clip(); var r = Math.max(iw / o.imgEl.width, ih / o.imgEl.height); x.drawImage(o.imgEl, cx - o.imgEl.width * r / 2, endY + 10 + (1 - ip) * 40 + ih / 2 - o.imgEl.height * r / 2, o.imgEl.width * r, o.imgEl.height * r); x.restore(); }
        } else {
          var e2 = ease(lt / .6), qs = 340, qx = cx - qs / 2, qy = 520;
          x.globalAlpha = e2; bigText(sc.cta, 400, lt, 52, fg);
          x.fillStyle = '#fff'; x.beginPath(); if (x.roundRect) x.roundRect(qx - 22, qy - 22, qs + 44, qs + 44, 28); else x.rect(qx - 22, qy - 22, qs + 44, qs + 44); x.fill();
          if (qr) { var n = qr.getModuleCount(), cl = qs / n; x.fillStyle = '#111'; for (var rr = 0; rr < n; rr++) for (var cc = 0; cc < n; cc++) if (qr.isDark(rr, cc)) x.fillRect(qx + cc * cl, qy + rr * cl, Math.ceil(cl), Math.ceil(cl)); }
          var pu = 1 + Math.sin(lt * 6) * .04, py = qy + qs + 100; x.save(); x.translate(cx, py); x.scale(pu, pu); x.translate(-cx, -py); pill('👆 Tekan pautan / imbas QR', py, th.tag); x.restore();
          x.globalAlpha = e2; x.fillStyle = th.ac; x.font = '800 26px' + F; x.textAlign = 'center'; x.fillText(String(o.url || '').replace(/^https?:\/\//, '').slice(0, 44), cx, qy + qs + 170);
        }
        x.restore();
        x.fillStyle = th.dark ? 'rgba(15,27,61,.12)' : 'rgba(255,255,255,.15)'; x.fillRect(48, H - 70, W - 96, 6); x.fillStyle = th.ac; x.fillRect(48, H - 70, (W - 96) * Math.min(1, t / T), 6);
        x.fillStyle = th.dark ? 'rgba(15,27,61,.7)' : 'rgba(255,255,255,.75)'; x.font = '700 24px' + F; x.textAlign = 'center'; x.fillText('Penghantaran & kedai tempatan · seluruh Malaysia', cx, H - 100);
      };
      var stream, rec, chunks = [], t0 = 0, iv = null, ac = null;
      try {
        frame(0); stream = c.captureStream(30);
        if (withA) { try { ac = new AC(); var dest = ac.createMediaStreamDestination(); music(ac, dest, mood, T); var at = dest.stream.getAudioTracks()[0]; if (at) stream.addTrack(at); } catch (e) { ac = null; } }
        rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 2500000 });
      } catch (e) { return bad(e); }
      rec.ondataavailable = function (ev) { if (ev.data && ev.data.size) chunks.push(ev.data); };
      rec.onstop = function () { clearInterval(iv); if (ac) ac.close().catch(function () {}); var bt = type.split(';')[0], blob = new Blob(chunks, { type: bt }); if (!blob.size) return bad(new Error('Video kosong.')); (g.MRKVidFix ? g.MRKVidFix.fix(blob, T) : Promise.resolve(blob)).then(function (fb) { ok({ blob: fb, type: bt, ext: /mp4/.test(bt) ? 'mp4' : 'webm', theme: th.n, music: ac ? mood : null, script: sc }); }); };   // MRKVidFix: tempoh penuh dibaca WhatsApp
      (ac && ac.resume ? ac.resume() : Promise.resolve()).catch(function () {}).then(function () {
        rec.start(500); t0 = performance.now();
        iv = setInterval(function () { var t = (performance.now() - t0) / 1000; frame(Math.min(t, T)); if (t >= T + .2 && rec.state === 'recording') rec.stop(); }, 33);
      });
    });
  }
  makeVideo.lib = function (o) { var k = String(o.kicker || ''); return /PILIHAN/.test(k) || /produk=/.test(String(o.url || '')) ? 'produk' : o.role === 'vendor' ? 'kedai' : o.role === 'rider' ? 'rider' : 'pelanggan'; };
  makeVideo.script = vScript; makeVideo.parse = parseScript; makeVideo.text = scriptText;
  makeVideo.ok = function () { return !!(pickType() && d.createElement('canvas').captureStream); };

  /* ---------- Butang terapung MYRIDERKU AI (muncul hanya jika AI aktif untuk peranan ini; boleh diseret ke atas/bawah) ---------- */
  function fab(role, opt) {
    opt = opt || {};
    if (d.querySelector('.mrp-fab')) return;
    var KEY = 'mrp_fab_ok_' + role, tries = 0, authHook = false;
    var show = function () {
      if (d.querySelector('.mrp-fab')) return;   // semakan biasa & log masuk boleh selesai serentak: satu butang sahaja
      var b = d.createElement('button'); b.type = 'button'; b.className = 'mrp-fab'; b.setAttribute('aria-label', 'Buka MYRIDERKU AI');
      if (g.MRKProf) { b.className = 'mrp-fab mrp-prof pf-jalan'; b.innerHTML = g.MRKProf.svg('lambai', true) + '<span>AI</span>';
        setTimeout(function () { b.classList.remove('pf-jalan'); b.innerHTML = g.MRKProf.svg('biasa', true) + '<span>AI</span>'; }, 3500);
      } else b.innerHTML = '<img src="' + MASCOT + '" alt=""><span>AI</span>';
      if (sorok()) b.classList.add('mrp-sorok');
      /* Boleh diseret ke mana-mana; melekat ke tepi kiri/kanan; kedudukan diingati; elak menutup butang lain secara automatik. */
      var PK = 'mrp_fab_p_' + role, W = function () { return g.innerWidth || 390; }, H = function () { return g.innerHeight || 700; };
      var pos = null; try { pos = JSON.parse(localStorage.getItem(PK) || 'null'); } catch (x) {}
      if (!pos) pos = { s: 'r', b: Number(localStorage.getItem('mrp_fab_b_' + role)) || Math.max(opt.bottom || 96, 160) };   // lalai di atas butang QR Jemput
      var put = function (s, bt, x) {
        bt = Math.max(16, Math.min(H() - 80, bt)); b.style.setProperty('bottom', bt + 'px', 'important');
        if (x != null) { b.style.setProperty('left', Math.max(4, Math.min(W() - 62, x)) + 'px', 'important'); b.style.setProperty('right', 'auto', 'important'); }
        else if (s === 'l') { b.style.setProperty('left', '-10px', 'important'); b.style.setProperty('right', 'auto', 'important'); }
        else { b.style.setProperty('right', '-10px', 'important'); b.style.setProperty('left', 'auto', 'important'); }
        return bt;
      };
      /* kecil & 'mengintip' di tepi supaya tidak menutup kad */
      b.style.setProperty('touch-action', 'none', 'important'); b.style.setProperty('width', '46px', 'important'); b.style.setProperty('height', '46px', 'important');
      var cur = put(pos.s, pos.b), start = null, moved = false, userAt = 0;
      b.addEventListener('pointerdown', function (e) { var r = b.getBoundingClientRect(); start = { x: e.clientX, y: e.clientY, l: r.left, b: cur }; moved = false; try { b.setPointerCapture(e.pointerId); } catch (x) {} });
      b.addEventListener('pointermove', function (e) { if (!start) return; var dx = e.clientX - start.x, dy = start.y - e.clientY; if (Math.abs(dx) + Math.abs(dy) > 8) moved = true; if (moved) cur = put(pos.s, start.b + dy, start.l + dx); });
      var drop = function () { if (!start) return; start = null; if (!moved) return; var r = b.getBoundingClientRect(); pos = { s: r.left + r.width / 2 < W() / 2 ? 'l' : 'r', b: cur }; cur = put(pos.s, cur); userAt = Date.now(); try { localStorage.setItem(PK, JSON.stringify(pos)); } catch (x) {} };
      b.addEventListener('pointerup', drop); b.addEventListener('pointercancel', drop);
      b.addEventListener('click', function (e) { if (moved) { e.preventDefault(); moved = false; return; } ai(role); });
      var hits = function () {   // adakah butang AI sedang menutup butang/pautan/input lain?
        var r = b.getBoundingClientRect(), pts = [[r.left + 6, r.top + 6], [r.right - 6, r.top + 6], [r.left + 6, r.bottom - 6], [r.right - 6, r.bottom - 6], [r.left + r.width / 2, r.top + r.height / 2]];
        var q = d.getElementById('qjBtn');   // jangan sekali-kali duduk atas butang QR Jemput
        if (q) { var z = q.getBoundingClientRect(); if (r.left < z.right && r.right > z.left && r.top < z.bottom && r.bottom > z.top) return true; }
        b.style.visibility = 'hidden';
        try { return pts.some(function (p) { var el = d.elementFromPoint(p[0], p[1]); if (!el || !el.closest) return false;
          if (el.closest('input,select,textarea,.leaflet-control')) return true;
          var bt = el.closest('button'); if (bt && bt.getBoundingClientRect().width > W() * .7) return true;
          for (var n = el; n && n !== d.body && n !== d.documentElement; n = n.parentElement) { var ps = getComputedStyle(n).position; if (ps === 'fixed' || ps === 'sticky') return true; }   // bar tetap sahaja; kad biasa tidak menolak butang
          return false; }); }
        finally { b.style.visibility = ''; }
      };
      var dodge = function () {
        if (start || !b.isConnected || getComputedStyle(b).display === 'none' || Date.now() - userAt < 1500 || !hits()) return;
        var base = pos.b, tries = [];
        for (var k = 1; k <= 12; k++) tries.push([pos.s, base + k * 40], [pos.s, base - k * 40], [pos.s === 'r' ? 'l' : 'r', base + (k - 1) * 40]);
        for (var t = 0; t < tries.length; t++) { if (tries[t][1] < 16 || tries[t][1] > H() - 80) continue; cur = put(tries[t][0], tries[t][1]); if (!hits()) return; }
        cur = put(pos.s, pos.b);
      };
      setInterval(dodge, 1200); g.addEventListener('resize', function () { cur = put(pos.s, pos.b); });
      d.body.appendChild(b);
    };
    var check = function () {
      var c = null; try { c = sessionStorage.getItem(KEY); } catch (e) {}
      if (c === '1') return show(); if (c === '0') return;
      if (!g.MYRIDERKU_V81) { if (++tries < 6) setTimeout(check, 2500); return; }
      if (!authHook) { try { authHook = true; (role === 'customer' ? g.firebase.app() : g.firebase.app(role)).auth().onAuthStateChanged(function (u) { if (u && !d.querySelector('.mrp-fab')) { tries = 0; try { sessionStorage.removeItem(KEY); } catch (e) {} setTimeout(check, 800); } }); } catch (e) {} }
      api().aiStatus(role).then(function (r) { var ok = !!(r.data && r.data.active); try { sessionStorage.setItem(KEY, ok ? '1' : '0'); } catch (e) {} if (ok) show(); })
        .catch(function () { if (++tries < 6) setTimeout(check, 2500); });   // belum log masuk → cuba semula
    };
    setTimeout(check, 1500);
  }

  g.MRPro = { studio: studio, makeVideo: makeVideo, fab: fab, community: community, grid: grid, shareReferral: shareReferral, wallet: wallet, share: share, shareCard: shareCard, makeCard: makeCard, perf: perf, ai: ai, sheet: sheet, toast: toast, icon: I, esc: esc };
})(window);
