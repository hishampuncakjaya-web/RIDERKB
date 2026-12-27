/* 🎓 Profesor MYRIDERKU — maskot AI dilukis dalam kod (SVG): tiada gambar/video dimuat turun, tiada kos.
   MRKProf.svg(pose, kepala) — pose: biasa | lambai | fikir | angguk. */
(function (g) {
  const SKIN='#D9A074', SH='#C48A5F', INK='#2A1D17';
  function svg(pose, kepala){
  const think=pose==='fikir', wave=pose==='lambai', nod=pose==='angguk';
  const eyes= nod ? `<path d="M76 108q8-8 16 0M128 108q8-8 16 0" stroke="${INK}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`
    : `<g class="pf-mata"><g fill="${INK}"><ellipse cx="${think?87:84}" cy="${think?104:108}" rx="6" ry="7.5"/><ellipse cx="${think?139:136}" cy="${think?104:108}" rx="6" ry="7.5"/></g><g fill="#fff"><circle cx="${think?89:86}" cy="${think?101:105}" r="2.2"/><circle cx="${think?141:138}" cy="${think?101:105}" r="2.2"/></g></g>`;
  const mouth= think?`<path d="M103 140q8-3 15 0" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`
    : wave||nod?`<path d="M97 136q13 15 26 0z" fill="#8E3B36" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`
    : `<path d="M99 138q11 8 22 0" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  const armL=`<path d="M82 176q-22 10-22 40" stroke="#7A0A16" stroke-width="21" fill="none" stroke-linecap="round"/><circle cx="60" cy="224" r="10" fill="${SKIN}"/>`;
  let armR=`<path d="M138 176q22 10 22 40" stroke="#7A0A16" stroke-width="21" fill="none" stroke-linecap="round"/><circle cx="160" cy="224" r="10" fill="${SKIN}"/>`, front='';
  if(wave) armR=`<g class="pf-tangan"><path d="M140 178q30 2 38-30" stroke="#7A0A16" stroke-width="21" fill="none" stroke-linecap="round"/><circle cx="181" cy="137" r="12" fill="${SKIN}"/><path d="M197 122q8 9 6 20M203 112q13 14 9 32" stroke="#E8333F" stroke-width="3.5" fill="none" stroke-linecap="round"/></g>`;
  if(think){ armR=''; front=`<path d="M138 178q30 26-4 30q-16 0-18-28" stroke="#8B1220" stroke-width="20" fill="none" stroke-linecap="round"/><circle cx="117" cy="167" r="11" fill="${SKIN}" stroke="${SH}" stroke-width="2"/><g fill="#fff" stroke="#C9CDD6" stroke-width="2"><circle cx="184" cy="66" r="6"/><circle cx="196" cy="47" r="10"/><ellipse cx="190" cy="18" rx="26" ry="15"/></g><g fill="#7A0A16"><circle cx="179" cy="18" r="3.5"/><circle cx="190" cy="18" r="3.5"/><circle cx="201" cy="18" r="3.5"/></g>`; }
  return `<svg xmlns="http://www.w3.org/2000/svg" class="pf pf-${pose}" viewBox="${kepala?'34 14 152 152':'0 0 220 300'}" aria-hidden="true">
<g class="pf-badan">
<ellipse cx="110" cy="286" rx="58" ry="8" fill="#000" opacity=".13"/>
<path d="M88 236h20v36H88zM112 236h20v36h-20z" fill="#2C2C31"/>
<ellipse cx="94" cy="277" rx="19" ry="10" fill="#0E0E10"/><ellipse cx="126" cy="277" rx="19" ry="10" fill="#0E0E10"/>
${armL}${armR}
<path d="M80 178q4-22 30-22t30 22l6 62q-36 14-72 0z" fill="#17171A"/>
<path d="M95 158l15 17l15-17l-6-4h-18z" fill="${SH}"/>
<path d="M93 158l17 18l-13 8l-10-20zM127 158l-17 18l13 8l10-20z" fill="#27272C"/>
<g fill="#6B6B73"><circle cx="110" cy="192" r="3"/><circle cx="110" cy="210" r="3"/><circle cx="110" cy="228" r="3"/></g>
<path d="M84 171q8-12 14-13l-2 92q-12-1-26-6zM136 171q-8-12-14-13l2 92q12-1 26-6z" fill="#7A0A16"/>
<path d="M98 158l-2 92M122 158l2 92" stroke="#F2C14E" stroke-width="5" fill="none"/>
<g transform="${think?'rotate(6 110 140)':nod?'rotate(-4 110 140) translate(0 4)':''}">
<ellipse cx="50" cy="112" rx="11" ry="15" fill="${SKIN}"/><ellipse cx="170" cy="112" rx="11" ry="15" fill="${SKIN}"/>
<path d="M52 92q0-48 58-48t58 48v18q0 58-58 58t-58-58z" fill="${SKIN}"/>
<path d="M52 108q-4-32 12-42l10 8q-12 10-12 34zM168 108q4-32-12-42l-10 8q12 10 12 34z" fill="#1D1A19"/>
<path d="M59 72q0-48 51-50t51 50q-51-14-102 0z" fill="#FAFAFA" stroke="#CFD2D8" stroke-width="2.5"/>
<path d="M72 89q12-6 24-1M124 88q12-5 24 1" stroke="${INK}" stroke-width="4.5" fill="none" stroke-linecap="round"/>
${eyes}
<g fill="#fff" fill-opacity=".10" stroke="#101014" stroke-width="3.8"><rect x="66" y="96" width="37" height="26" rx="8"/><rect x="117" y="96" width="37" height="26" rx="8"/><path d="M103 105q7-5 14 0M66 105l-14-3M154 105l14-3" fill="none"/></g>
<path d="M107 118q-4 11 5 11" stroke="${SH}" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M95 135q8-6 15-3q7-3 15 3" stroke="#3A2A22" stroke-width="3.2" fill="none" stroke-linecap="round"/>
${mouth}
<path d="M99 151q11 4 22 0q-2 15-11 16q-9-1-11-16z" fill="#3A2A22"/>
<g fill="#E8857A" opacity=".35"><ellipse cx="70" cy="132" rx="9" ry="5.5"/><ellipse cx="150" cy="132" rx="9" ry="5.5"/></g>
</g>${front}
<g transform="rotate(-10 56 214)"><rect x="34" y="196" width="40" height="50" rx="4" fill="#0F1B3D"/><rect x="70" y="199" width="5" height="44" fill="#F4EFE2"/><path d="M42 208h24M42 217h24" stroke="#F2C14E" stroke-width="3.5" stroke-linecap="round"/></g><circle cx="62" cy="232" r="10" fill="${SKIN}" stroke="${SH}" stroke-width="2"/>
${nod?'<g class="pf-mentol"><circle cx="190" cy="36" r="17" fill="#FFD84D" stroke="#E0A400" stroke-width="3"/><rect x="182" y="53" width="16" height="12" rx="3" fill="#8A8F9C"/><path d="M190 8v-7M168 18l-6-6M212 18l6-6M165 38h-8M215 38h4" stroke="#E0A400" stroke-width="4" stroke-linecap="round"/></g>':''}</g></svg>`;
}
  const CSS='.pf{display:block;width:100%;height:100%;overflow:hidden}'
    +'.pf-badan{transform-origin:110px 280px;animation:pfNafas 2.6s ease-in-out 4}'
    +'.pf-mata{transform-origin:110px 108px;animation:pfKelip 6s infinite}'
    +'.pf-tangan{transform-origin:140px 178px;animation:pfLambai .6s ease-in-out 5}'
    +'.pf-fikir .pf-badan{animation-iteration-count:infinite}'
    +'.pf-angguk .pf-badan{animation:pfAngguk .7s ease-in-out 3}'
    +'.pf-mentol{animation:pfMentol .8s ease-in-out 3}'
    +'@keyframes pfNafas{50%{transform:scale(1.012,1.025)}}@keyframes pfKelip{0%,94%,100%{transform:none}97%{transform:scaleY(.1)}}'
    +'@keyframes pfLambai{50%{transform:rotate(-18deg)}}@keyframes pfAngguk{50%{transform:translateY(7px)}}@keyframes pfMentol{50%{opacity:.45}}'
    +'.pf-jalan{animation:pfJalan 1.4s ease-out 1}@keyframes pfJalan{0%{transform:translateX(90px) rotate(8deg)}20%{transform:translateX(70px) rotate(-8deg)}40%{transform:translateX(48px) rotate(8deg)}60%{transform:translateX(28px) rotate(-7deg)}80%{transform:translateX(10px) rotate(5deg)}100%{transform:none}}'
    +'@media (prefers-reduced-motion:reduce){.pf *,.pf-jalan{animation:none!important}}';
  if (g.document) { const s=g.document.createElement('style'); s.textContent=CSS; (g.document.head||g.document.documentElement).appendChild(s); }
  g.MRKProf={svg:svg};
})(window);
