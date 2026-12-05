(function(){
'use strict';
const C={ink:'#2A1E1A',red:'#B23A2E',redD:'#8C2A22',gold:'#D9A53A',goldL:'#F0C766',teal:'#1F8A8A',cream:'#FBF3E0',
  skin:'#EBBE95',skinS:'#C98A66',wood:'#7A4A22',steel:'#B7BECC',indigo:'#27315C',leaf:'#4E7A30'};
const WHITE={robe:'#F8F2E4',trim:C.red}, BLACK={robe:'#2F2A3C',trim:C.gold,dark:true};
const TAI={body:'#A9A5BA',mane:'#4A4462',cloth:C.red,spots:'#CAC6D8'};
const WH={body:'#F4EEE0',mane:'#C9B48E'};
const RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const G=(x,y,s,inner,flip,rot)=>`<g transform="translate(${x},${y})${rot?` rotate(${rot})`:''} scale(${flip?-s:s},${s})">${inner}</g>`;
const SW=w=>`stroke="${C.ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const as=(a,b)=>Object.assign({},a,b);
let L='kz';
/* LS — хранилище прогресса. У гостя это обычный localStorage. Когда выбран ребёнок (auth.js), ov подменяет его,
   а RELOAD перечитывает всё состояние из нового источника. Остальные ключи (tb-lang, tb-hints, tb-sound…) идут прямо в localStorage. */
const LS={ov:null,getItem(k){return this.ov?this.ov.get(k):localStorage.getItem(k);},setItem(k,v){if(this.ov)this.ov.set(k,v);else localStorage.setItem(k,v);}};
const RELOAD=[];

/* ================= drawing kit ================= */
const DEFS=`<defs>
<linearGradient id="skday" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4FA7A6"/><stop offset=".62" stop-color="#B9E0D0"/><stop offset="1" stop-color="#F3E5BD"/></linearGradient>
<linearGradient id="skeve" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B9473A"/><stop offset=".55" stop-color="#EB9256"/><stop offset="1" stop-color="#F8D78F"/></linearGradient>
<linearGradient id="sknight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#121842"/><stop offset=".7" stop-color="#2B3775"/><stop offset="1" stop-color="#46508E"/></linearGradient>
<linearGradient id="steppe" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D6B86C"/><stop offset="1" stop-color="#B38A41"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#FFF4C8" stop-opacity=".95"/><stop offset="1" stop-color="#FFF4C8" stop-opacity="0"/></radialGradient>
<pattern id="kerL" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#FBF5E6"/><path d="M0,0 L9,9 M9,0 L0,9" stroke="#D6C29A" stroke-width="1.2"/></pattern>
<pattern id="kerD" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#3A3448"/><path d="M0,0 L9,9 M9,0 L0,9" stroke="#57516E" stroke-width="1.2"/></pattern>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .25  0 0 0 0 .16  0 0 0 0 .08  0 0 0 .16 0"/></filter>
</defs>`;
const horn=(x,y,s,col,rot)=>`<path transform="translate(${x},${y}) rotate(${rot||0}) scale(${s})" d="M0,6 C0,-4 -8,-8 -10,-3 C-12,2 -6,4 -5,0 M0,6 C0,-4 8,-8 10,-3 C12,2 6,4 5,0" fill="none" stroke="${col}" stroke-width="${2/s}" stroke-linecap="round"/>`;
const FRAME=(()=>{
  let s=`<path d="M0,0 H800 V450 H0 Z M16,16 V434 H784 V16 Z" fill="${C.redD}" fill-rule="evenodd"/>`;
  const dia=(x,y)=>`<path d="M${x},${y-4.5} L${x+4.5},${y} L${x},${y+4.5} L${x-4.5},${y} Z" fill="${C.gold}"/>`;
  for(let x=44;x<=756;x+=24){s+=dia(x,8)+dia(x,442);}
  for(let y=44;y<=406;y+=24){s+=dia(8,y)+dia(792,y);}
  s+=`<rect x="16" y="16" width="768" height="418" fill="none" stroke="${C.gold}" stroke-width="2.5"/><rect x="1" y="1" width="798" height="448" fill="none" stroke="${C.ink}" stroke-width="2"/>`;
  [[16,16],[784,16],[16,434],[784,434]].forEach(p=>{
    s+=`<g transform="translate(${p[0]},${p[1]})"><rect x="-16" y="-16" width="32" height="32" fill="${C.indigo}" stroke="${C.gold}" stroke-width="2"/>${[0,90,180,270].map(r=>horn(0,0,.9,C.gold,r)).join('')}<circle r="2.2" fill="${C.gold}"/></g>`;
  });
  return `<g pointer-events="none">${s}</g>`;
})();
const GRAIN=`<rect width="800" height="450" filter="url(#grain)" pointer-events="none"/>`;
const svg=(inner,label,crop)=>`<svg class="fade" viewBox="0 0 800 450"${crop?` data-crop="${crop}"`:''} xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label||''}">${DEFS}${inner}${GRAIN}${FRAME}</svg>`;

function horse(c,extra){
  const S=SW(2.2);
  const sp=c.spots?[[34,44,3.2],[43,51,2.6],[51,40,2.8],[28,51,2.2],[67,47,2.4],[60,39,1.8]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="${p[2]}" fill="${c.spots}"/>`).join(''):'';
  return `<g transform="translate(-55,-82)">
  <path d="M23,42 C9,41 2,54 5,74 C9,68 11,63 15,61 C14,68 16,73 22,76 C18,64 19,54 26,48 Z" fill="${c.mane}" ${S}/>
  <path d="M9,60 C11,56 13,54 16,52" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M33,54 C31,62 34,66 33,71 L33,77 L39,77 L39,71 C40,65 39,59 41,55 Z" fill="${c.body}" ${S}/>
  <path d="M64,54 L64,77 L70,77 L71,54 Z" fill="${c.body}" ${S}/>
  <path d="M33,54 C31,62 34,66 33,71 L33,77 L39,77 L39,71 C40,65 39,59 41,55 Z M64,54 L64,77 L70,77 L71,54 Z" fill="#000" opacity=".14"/>
  <path d="M25,52 C22,61 26,66 25,72 L25,78 L32,78 L32,71 C33,65 32,58 34,54 Z" fill="${c.body}" ${S}/>
  <path d="M57,54 L56,78 L63,78 L64,54 Z" fill="${c.body}" ${S}/>
  ${[[24.5,76],[32.5,75],[55.5,76],[63.5,75]].map(([x,y])=>`<rect x="${x}" y="${y}" width="8" height="6" rx="1.8" fill="${C.ink}"/>`).join('')}
  <path d="M20,46 C20,36 30,32 44,33 L60,32 C70,31 78,37 78,45 C78,55 71,59.5 62,59.5 L32,59.5 C24,59.5 20,54 20,46 Z" fill="${c.body}" ${S}/>
  <path d="M24,53 C32,59 58,60 74,53 C72,57.5 67,59.5 62,59.5 L32,59.5 C27,59.5 24,57 24,53 Z" fill="#000" opacity=".1"/>
  <path d="M29,37.5 C39,34.5 51,34.5 61,35" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="2" stroke-linecap="round"/>
  <path d="M59,40 C61,30 65,20 71,12 L84,16 C80,24 78,34 78,45 Z" fill="${c.body}" ${S}/>
  <path d="M78,6 L82,-2 L85,6 Z" fill="${c.body}" ${S}/>
  <path d="M71,11 C72,4 81,2 86,6 L97,18 C100,23 98,29 92,29 C87,29 82,26 78,23 Z" fill="${c.body}" ${S}/>
  <path d="M90,19 L97,18 C100,23 98,29 92,29 C90,27 89,23 90,19 Z" fill="#000" opacity=".13"/>
  <path d="M74,8 L76,-1 L80,7 Z" fill="${c.body}" ${S}/>
  <path d="M71,8 C63,12 66,17 61,21 C66,23 59,27 60,32 C63,34 58,38 58,42 L63,42 C65,31 69,21 75,12 Z" fill="${c.mane}" ${S}/>
  <path d="M77,4 C72,5 70,10 73,13" fill="${c.mane}" ${SW(1.6)}/>
  ${sp}
  <ellipse cx="84" cy="12.6" rx="2.2" ry="2.7" fill="${C.ink}"/><circle cx="84.8" cy="11.6" r=".85" fill="#fff"/>
  <path d="M81.2,10 q2.3,-2.2 5.4,-1" fill="none" stroke="${C.ink}" stroke-width="1.1" stroke-linecap="round"/>
  <circle cx="95" cy="23.6" r="1.2" fill="${C.ink}"/>
  <path d="M90.5,27 q2.6,1.2 5.2,-.8" fill="none" stroke="${C.ink}" stroke-width="1.2" stroke-linecap="round"/>
  <circle cx="88" cy="20" r="2.4" fill="#E0846F" opacity=".35"/>
  <path d="M77,9 L80,24 L93,28 M80,24 L76,30" fill="none" stroke="${C.gold}" stroke-width="1.8" stroke-linecap="round"/>
  ${c.cloth?`<path d="M36,33 L59,33 L61,52 L34,52 Z" fill="${c.cloth}" ${S}/>
    <path d="M35,47 L60,47" stroke="${C.gold}" stroke-width="2.4"/>
    ${[38,43,48,53,58].map(x=>`<path d="M${x},52 l0,3.4" stroke="${C.gold}" stroke-width="1.8" stroke-linecap="round"/>`).join('')}
    ${horn(47.5,40,.42,C.gold,0)}
    <path d="M37,34 Q38,27 43,30 L53,30 Q58,26 60,33 Z" fill="${C.wood}" ${SW(1.8)}/>
    <path d="M49,40 L49,57" stroke="${C.ink}" stroke-width="1.4"/><rect x="45.5" y="56" width="7" height="3" rx="1" fill="${C.gold}" ${SW(1)}/>`:''}
  ${extra||''}
  </g>`;
}
function spear(flag){
  return `<path d="M-31,4 L-31,-160" stroke="${C.wood}" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M-31,-180 L-25,-161 L-37,-161 Z" fill="${C.steel}" ${SW(2)}/>
  ${flag?`<path d="M-30,-157 C-20,-160 -12,-150 -3,-152 C-10,-146 -18,-140 -30,-140 Z" fill="${C.red}" ${SW(2)}/>`:''}`;
}
function person(o){
  const r=o.robe,t=o.trim,k=o.kind,dk=!!o.dark,S=SW(2.5),S2=SW(2),S15=SW(1.5);
  const inner=dk?'#4A4360':'#FFFDF6', orn=dk?C.goldL:C.cream;
  const arm=sx=>{const d=`M${17*sx},-80 C${25*sx},-74 ${29.5*sx},-61 ${31*sx},-46`;
    return `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="14" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${r}" stroke-width="9.5" stroke-linecap="round"/>
    <path d="M${29.6*sx},-50.5 L${31.2*sx},-44.5" stroke="${t}" stroke-width="10.5"/>
    <ellipse cx="${31.4*sx}" cy="-38.6" rx="5.8" ry="6" fill="${C.skin}" ${S2}/>`;};
  let s='';
  /* за спиной: копьё, посох, колчан */
  if(k==='kob') s+=spear(true);
  else if(k==='sarbaz') s+=`<path d="M-31,2 L-31,-106" stroke="${C.wood}" stroke-width="3.5" stroke-linecap="round"/><path d="M-31,-121 L-26.5,-105 L-35.5,-105 Z" fill="${C.steel}" ${SW(2)}/>`;
  if(o.staff) s+=`<path d="M-31,2 L-31,-120 Q-31,-134 -19,-131" fill="none" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/><path d="M-31,2 L-31,-120 Q-31,-134 -19,-131" fill="none" stroke="${C.wood}" stroke-width="3.6" stroke-linecap="round"/>`;
  if(k==='archer') s+=`<g transform="rotate(-20 -14 -84)"><path d="M-20,-119 l-2,-9 M-15,-119 l0,-11 M-10,-119 l2,-9" stroke="${C.wood}" stroke-width="1.6"/>
    <path d="M-24,-128 l-2,-5 l4,1 Z M-16,-131 l-1,-6 l3,2 Z M-8,-128 l1,-6 l2,4 Z" fill="${t}" ${SW(1)}/>
    <rect x="-21" y="-121" width="13" height="40" rx="3.5" fill="${C.wood}" ${S2}/><path d="M-21,-112 h13" stroke="${C.gold}" stroke-width="2.4"/></g>`;
  /* сапоги-кебіс с загнутым носком */
  if(o.boots!==false) s+=`<path d="M-17,-12 L-4,-12 L-4,0 L-21,0 Q-26,-1 -25,-6 Q-22,-3 -18,-5 Z" fill="${C.ink}"/><path d="M17,-12 L4,-12 L4,0 L21,0 Q26,-1 25,-6 Q22,-3 18,-5 Z" fill="${C.ink}"/>`;
  if(k==='archer'||k==='kob') s+=`<path d="M-19,-108 L-21,-81 L21,-81 L19,-108 Z" fill="#8E96A8" ${S2}/>${[-14,-7,0,7,14].map(x=>`<path d="M${x-3},-88 q3,4 6,0" fill="none" stroke="#6C7488" stroke-width="1.2"/>`).join('')}`;
  /* чапан */
  const body='M-17,-84 C-25,-83 -28,-77 -28.5,-70 L-35,-9 Q-35,-4 -29,-4 L29,-4 Q35,-4 35,-9 L28.5,-70 C28,-77 25,-83 17,-84 Z';
  s+=`<path d="${body}" fill="${r}" ${S}/>
  <path d="M10,-84 L17,-84 C25,-83 28,-77 28.5,-70 L35,-9 Q35,-4 29,-4 L14,-4 Z" fill="#000" opacity=".1"/>
  <path d="M-22,-73 L-28,-24" stroke="#fff" stroke-width="3" opacity="${dk?.1:.55}" stroke-linecap="round"/>
  <path d="M-8,-83 L8,-83 L10.5,-5 L-10.5,-5 Z" fill="${inner}" ${S15}/>
  <path d="M-8.4,-83 L-10.8,-5 M8.4,-83 L10.8,-5" stroke="${t}" stroke-width="4.2"/>
  ${[-72,-38,-30].map(y=>`<circle cx="${-9-(y+83)/40}" cy="${y}" r="1.3" fill="${orn}"/><circle cx="${9+(y+83)/40}" cy="${y}" r="1.3" fill="${orn}"/>`).join('')}
  <path d="M-33.4,-21 L33.4,-21 L35,-9 Q35,-4 29,-4 L-29,-4 Q-35,-4 -35,-9 Z" fill="${t}" ${S2}/>
  ${[-19,0,19].map(x=>horn(x,-13.5,.72,orn,0)).join('')}`;
  if(k==='khansha') s+=`<path d="M-17,-84 C-22,-82 -24,-78 -24,-72 L-21,-48 L-10,-48 L-8.4,-83 Z M17,-84 C22,-82 24,-78 24,-72 L21,-48 L10,-48 L8.4,-83 Z" fill="${t}" ${S2}/>
    ${[-66,-58].map(y=>`<path d="M-17,${y} l2.5,2.5 l-2.5,2.5 l-2.5,-2.5 Z M17,${y} l2.5,2.5 l-2.5,2.5 l-2.5,-2.5 Z" fill="${C.goldL}"/>`).join('')}`;
  s+=`<path d="M-12.5,-84 Q0,-73 12.5,-84" fill="none" stroke="${t}" stroke-width="4.5" stroke-linecap="round"/>
  <rect x="-25" y="-53" width="50" height="7" rx="3" fill="${t}" ${S2}/><rect x="-4.5" y="-55" width="9" height="11" rx="2" fill="${C.goldL}" ${S15}/><circle cx="0" cy="-49.5" r="1.6" fill="${C.red}"/>`;
  if(k==='khan') s+=`<path d="M-21,-85 Q-16,-77 -10,-83 Q-6,-76 -1.5,-81 Q0,-78 1.5,-81 Q6,-76 10,-83 Q16,-77 21,-85 Q12,-92 0,-90 Q-12,-92 -21,-85 Z" fill="#8A5A34" ${S2}/>
    <path d="M-14,-86 q2,-2 4,0 M-4,-87 q2,-2 4,0 M6,-87 q2,-2 4,0" stroke="#B07D4F" stroke-width="1.3" fill="none"/>`;
  if(o.armL!==false) s+=arm(-1);
  if(o.heart) s+=`<path d="M17,-80 Q18,-60 3,-62" fill="none" stroke="${C.ink}" stroke-width="14" stroke-linecap="round"/><path d="M17,-80 Q18,-60 3,-62" fill="none" stroke="${r}" stroke-width="9.5" stroke-linecap="round"/><ellipse cx="1" cy="-63" rx="5.8" ry="6" fill="${C.skin}" ${S2}/>`;
  else if(o.armR!==false) s+=arm(1);
  /* голова: чуть крупнее, глаза с бликом, румянец, нос */
  s+=`<circle cx="-16.2" cy="-98" r="3.8" fill="${C.skin}" ${S2}/><circle cx="16.2" cy="-98" r="3.8" fill="${C.skin}" ${S2}/>
  <ellipse cx="0" cy="-99" rx="16.4" ry="16" fill="${C.skin}" ${S}/>
  <path d="M10,-111 C15,-106 16,-98 13,-90" fill="none" stroke="${C.skinS}" stroke-width="2" opacity=".35" stroke-linecap="round"/>
  <ellipse cx="-5.8" cy="-100" rx="2.3" ry="2.9" fill="${C.ink}"/><ellipse cx="5.8" cy="-100" rx="2.3" ry="2.9" fill="${C.ink}"/>
  <circle cx="-5" cy="-101.2" r=".95" fill="#fff"/><circle cx="6.6" cy="-101.2" r=".95" fill="#fff"/>
  <path d="M-.6,-97.5 q2.6,2.6 .2,4.6" stroke="${C.skinS}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  <ellipse cx="-10" cy="-93.6" rx="3.4" ry="2.4" fill="#E0846F" opacity=".5"/><ellipse cx="10" cy="-93.6" rx="3.4" ry="2.4" fill="#E0846F" opacity=".5"/>`;
  if(o.elder){
    s+=`<path d="M-10,-106 q4,-3.2 8,0 M2,-106 q4,-3.2 8,0" stroke="#FFFFFF" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <path d="M-13.5,-93 Q-16,-71 0,-58 Q16,-71 13.5,-93 Q6,-88 0,-89 Q-6,-88 -13.5,-93 Z" fill="#F7F3EA" ${S2}/>
    <path d="M-5,-80 q1,6 0,10 M0,-82 q1,9 0,15 M5,-80 q-1,6 0,10" stroke="#D8D1C2" stroke-width="1.2" fill="none"/>
    <path d="M-10.5,-91 Q-5,-96.5 0,-91.5 Q5,-96.5 10.5,-91" fill="none" stroke="${C.ink}" stroke-width="5.5" stroke-linecap="round"/>
    <path d="M-10.5,-91 Q-5,-96.5 0,-91.5 Q5,-96.5 10.5,-91" fill="none" stroke="#F7F3EA" stroke-width="3" stroke-linecap="round"/>`;
  } else {
    if(k==='kob'||k==='archer') s+=`<path d="M-10,-105.5 l7,1.6 M10,-105.5 l-7,1.6" stroke="${C.ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M-8.5,-92.5 Q-4,-96.8 0,-92.5 Q4,-96.8 8.5,-92.5" fill="none" stroke="${C.ink}" stroke-width="2.6" stroke-linecap="round"/><path d="M-4,-88.4 Q0,-85.4 4,-88.4" fill="none" stroke="${C.ink}" stroke-width="1.6" stroke-linecap="round"/>`;
    else {
      s+=k==='ert'?`<path d="M-10,-106 l7,1.8 M10,-106 l-7,1.8" stroke="${C.ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`:`<path d="M-9.5,-105.5 q3.8,-2.8 7.6,0 M1.9,-105.5 q3.8,-2.8 7.6,0" stroke="${C.ink}" stroke-width="1.9" fill="none" stroke-linecap="round"/>`;
      if(k==='aldar'){}
      else if(o.young) s+=`<path d="M-4.6,-88.6 Q0,-84.4 4.6,-88.6" fill="none" stroke="${C.ink}" stroke-width="1.8" stroke-linecap="round"/>`;
      else s+=`<path d="M-5,-89.2 Q0,-83.4 5,-89.2 Q0,-87.9 -5,-89.2 Z" fill="#C2523F" stroke="${C.ink}" stroke-width="1.4" stroke-linejoin="round"/><path d="M-2.4,-86.2 Q0,-84.6 2.4,-86.2" fill="none" stroke="#F09A86" stroke-width="1.4" stroke-linecap="round"/>`;
    }
  }
  if(k==='khan'){
    s+=`<rect x="-18.5" y="-117" width="37" height="10" rx="4.5" fill="#7B4A26" ${S2}/>
    ${[-12,-6,0,6,12].map(x=>`<path d="M${x},-115 l1.5,4.4" stroke="#5A341A" stroke-width="1.2"/>`).join('')}
    <path d="M-14,-117 L-14,-133 L-7,-125 L0,-140 L7,-125 L14,-133 L14,-117 Z" fill="${C.gold}" ${S2}/>
    <path d="M-10,-120 L-10,-126 M10,-120 L10,-126" stroke="#fff" stroke-width="1.6" opacity=".5" stroke-linecap="round"/>
    <circle cx="0" cy="-124" r="2.9" fill="${C.red}" ${SW(1)}/><circle cx="-14" cy="-134" r="2" fill="${C.goldL}" ${SW(1)}/><circle cx="14" cy="-134" r="2" fill="${C.goldL}" ${SW(1)}/><circle cx="0" cy="-141" r="2" fill="${C.goldL}" ${SW(1)}/>`;
  } else if(k==='khansha'){
    s+=`<path d="M-15,-108 L-17,-80 M15,-108 L17,-80 M-11,-108 L-12,-86 M11,-108 L12,-86" stroke="${C.gold}" stroke-width="1.8"/>
    <circle cx="-17" cy="-78" r="2.6" fill="${C.gold}"/><circle cx="17" cy="-78" r="2.6" fill="${C.gold}"/><circle cx="-12" cy="-84" r="2" fill="${C.red}"/><circle cx="12" cy="-84" r="2" fill="${C.red}"/>
    <path d="M-14,-108 L-4,-176 L4,-176 L14,-108 Z" fill="${r}" ${S2}/>
    <path d="M2,-176 L4,-176 L14,-108 L7,-108 Z" fill="#000" opacity=".08"/>
    <path d="M-11,-126 L11,-126 M-8.6,-142 L8.6,-142 M-6,-158 L6,-158" stroke="${t}" stroke-width="3"/>
    ${[-134,-150,-166].map(y=>`<path d="M0,${y-3} l3,3 l-3,3 l-3,-3 Z" fill="${C.gold}"/>`).join('')}
    <rect x="-17" y="-115" width="34" height="9" rx="3" fill="${C.gold}" ${S2}/>
    ${[-10,0,10].map(x=>`<circle cx="${x}" cy="-110.5" r="1.6" fill="${C.red}"/>`).join('')}
    <path d="M-5,-176 L5,-176 L3,-183 L-3,-183 Z" fill="${C.gold}" ${S15}/>
    <path d="M0,-183 C-9,-196 0,-205 3,-191 C7,-202 15,-191 0,-183 Z" fill="#F2ECDD" ${S15}/>`;
  } else if(k==='archer'||k==='kob'){
    s+=`<path d="M-16,-104 Q-17,-128 0,-138 Q17,-128 16,-104 Z" fill="${C.steel}" ${S2}/>
    <path d="M-6,-130 Q-4,-120 -5,-108" stroke="#fff" stroke-width="2.4" opacity=".55" fill="none" stroke-linecap="round"/>
    <path d="M-17,-106 L17,-106" stroke="${C.gold}" stroke-width="4"/>
    <path d="M0,-138 L0,-150" stroke="${C.ink}" stroke-width="2.5"/>
    <path d="M0,-150 C-12,-160 -20,-152 -24,-140 C-14,-147 -6,-145 0,-150 Z" fill="${k==='kob'?C.red:t}" ${S2}/>`;
    if(k==='archer') s+=`<path d="M34,-100 Q66,-49 34,2" fill="none" stroke="${C.ink}" stroke-width="6.5" stroke-linecap="round"/><path d="M34,-100 Q66,-49 34,2" fill="none" stroke="${C.wood}" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M34,-100 L34,2" stroke="${C.ink}" stroke-width="1.2"/><path d="M45,-56 l4,-4 M45,-44 l4,4" stroke="${C.gold}" stroke-width="2.2" stroke-linecap="round"/>`;
  } else if(k==='ert'){
    s+=`<path d="M-15,-108 Q-15,-131 0,-136 Q15,-131 15,-108 Z" fill="${C.red}" ${S2}/>
    <path d="M-5,-128 Q-3,-120 -4,-112" stroke="#fff" stroke-width="2" opacity=".45" fill="none" stroke-linecap="round"/>
    ${[-120,-128].map(y=>`<path d="M-9,${y} Q0,${y-4} 9,${y}" fill="none" stroke="${C.gold}" stroke-width="2"/>`).join('')}
    <path d="M-19,-103 Q-20,-114 -14,-116 Q0,-120 14,-116 Q20,-114 19,-103 Q0,-108 -19,-103 Z" fill="#8A5A34" ${S2}/>
    <path d="M-13,-112 q2,-2.4 4,0 M-3,-114 q2,-2.4 4,0 M7,-112 q2,-2.4 4,0" stroke="#B07D4F" stroke-width="1.3" fill="none"/>
    <path d="M0,-136 C-7,-150 2,-157 3,-146 C7,-155 14,-146 0,-136 Z" fill="#F2ECDD" ${S15}/>`;
  } else if(k==='sarbaz'){
    s+=`<path d="M-15,-107 Q0,-132 15,-107 Z" fill="${t}" ${S2}/><path d="M-5,-121 Q-2,-116 -3,-110" stroke="#fff" stroke-width="2" opacity=".45" fill="none" stroke-linecap="round"/>
    <path d="M0,-126 L0,-133" stroke="${C.ink}" stroke-width="2.5" stroke-linecap="round"/><circle cx="0" cy="-134" r="2.4" fill="${C.red}" ${SW(1)}/>
    <rect x="-17" y="-111" width="34" height="8" rx="3" fill="#7B4A26" ${S2}/>
    ${[-11,-5,1,7].map(x=>`<path d="M${x},-109.5 l1.4,4" stroke="#5A341A" stroke-width="1.1"/>`).join('')}
    <circle cx="30" cy="-48" r="13.5" fill="${t}" ${S2}/><circle cx="30" cy="-48" r="9" fill="none" stroke="${r}" stroke-width="1.5"/>${horn(30,-47,.5,r,0)}<circle cx="30" cy="-48" r="1.6" fill="${r}"/>`;
  }
  return s;
}
const KOB={robe:C.red,trim:C.gold,kind:'kob'};
function rider(){
  return G(48,38,0.42,`<path d="M10,-10 L16,24" stroke="${C.ink}" stroke-width="12" stroke-linecap="round"/><path d="M10,-10 L16,24" stroke="${C.red}" stroke-width="8" stroke-linecap="round"/><path d="M10,20 L24,20 Q28,26 22,30 L10,30 Z" fill="${C.ink}"/>`+person(as(KOB,{boots:false})));
}
function tower(dark){
  const st=dark?'#3A3448':'#EFE6D2', ln=dark?'#57516E':'#CFC2A6', b=dark?C.gold:C.red, S=SW(2.5);
  let bricks='';
  [-100,-86,-72,-44,-30,-16].forEach((y,i)=>{(i%2?[-15,-1,13]:[-8,6]).forEach(x=>{bricks+=`<path d="M${x-4},${y} h9" stroke="${ln}" stroke-width="2" stroke-linecap="round"/>`;});});
  return `<path d="M0,-127 L0,-146" stroke="${C.ink}" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M0,-146 C6,-148 10,-142 16,-143 C12,-139 8,-135 0,-136 Z" fill="${b}" ${SW(1.6)}/>
  <path d="M-26,0 L-21,-112 L21,-112 L26,0 Z" fill="${st}" ${S}/>
  <path d="M8,-112 L21,-112 L26,0 L12,0 Z" fill="#000" opacity=".09"/>
  <path d="M-16,-104 L-20,-6" stroke="#fff" stroke-width="3" opacity="${dark?.08:.5}" stroke-linecap="round"/>
  ${bricks}
  ${[-25,-6,13].map(x=>`<rect x="${x}" y="-127" width="12" height="16" rx="1.5" fill="${st}" ${S}/>`).join('')}
  <rect x="-24" y="-115" width="48" height="7" fill="${b}" ${S}/>
  <path d="M-23.2,-62 L23.2,-62 L23.7,-50 L-23.7,-50 Z" fill="${b}" ${SW(2)}/>
  ${[-12,0,12].map(x=>horn(x,-54,.5,dark?C.ink:C.cream,0)).join('')}
  <path d="M-4,-74 L-4,-88 Q0,-94 4,-88 L4,-74 Z" fill="${C.ink}"/>
  <path d="M-10,0 L-10,-24 Q0,-38 10,-24 L10,0 Z" fill="${C.wood}" ${S}/>
  <path d="M-4,-31 L-4,0 M4,-31 L4,0" stroke="${C.ink}" stroke-width="1.1" opacity=".45"/>
  <circle cx="5.5" cy="-12" r="1.8" fill="${C.goldL}" ${SW(1)}/>`;
}
function yurt(x,y,s,dark){
  const dome=dark?'#2E2A3B':'#F0E5CB', band=dark?C.gold:C.red, S=SW(2.5);
  return G(x,y,s,`<path d="M-64,-44 Q0,-114 64,-44 Z" fill="${dome}" ${S}/>
  <path d="M10,-74 Q40,-66 64,-44 L40,-44 Z" fill="#000" opacity=".08"/>
  <path d="M-50,-53 Q0,-101 50,-53" fill="none" stroke="${band}" stroke-width="6"/>
  <path d="M-50,-53 Q0,-101 50,-53" fill="none" stroke="${dark?C.ink:C.cream}" stroke-width="1.5" stroke-dasharray="3 5"/>
  <ellipse cx="0" cy="-80" rx="13" ry="4.5" fill="${C.ink}"/><path d="M-9,-80 L9,-80 M0,-83.5 L0,-76.5" stroke="${C.gold}" stroke-width="1.5"/>
  <rect x="-60" y="-45" width="120" height="45" fill="url(#${dark?'kerD':'kerL'})" ${S}/>
  <rect x="-60" y="-32" width="120" height="9" fill="${band}" ${SW(1.8)}/>
  ${[-48,-30,30,48].map(x=>`<path d="M${x},-31 l3.5,3.5 l-3.5,3.5 l-3.5,-3.5 Z" fill="${dark?C.ink:C.cream}"/>`).join('')}
  <path d="M-17,-40 L17,-40" stroke="${C.ink}" stroke-width="3.5" stroke-linecap="round"/>
  <rect x="-13" y="-38" width="26" height="38" fill="#9A5B2B" ${SW(2)}/>
  <path d="M0,-6 C0,-16 -7,-20 -8.5,-16 C-10,-12 -5,-11 -5,-14 M0,-6 C0,-16 7,-20 8.5,-16 C10,-12 5,-11 5,-14" fill="none" stroke="${C.goldL}" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M0,-34 l4,4 l-4,4 l-4,-4 Z" fill="${C.goldL}"/>`);
}
function sun(x,y,r){
  r=r||40;let rays='';
  for(let i=0;i<16;i++) rays+=`<path d="M0,${-r-20} L6,${-r-5} L-6,${-r-5} Z" transform="rotate(${i*22.5})" fill="${i%2?'#F0B940':'#E39E2F'}"/>`;
  return `<circle cx="${x}" cy="${y}" r="${r*2.6}" fill="url(#glow)"/><g transform="translate(${x},${y})"><g class="spin">${rays}</g>
  <circle r="${r}" fill="#F6C651" stroke="${C.gold}" stroke-width="3"/>
  <circle r="${r-9}" fill="none" stroke="#E39E2F" stroke-width="2" stroke-dasharray="4 5"/>
  ${[0,90,180,270].map(a=>horn(0,0,r/28,'#D98A22',a)).join('')}<circle r="${r/10}" fill="#D98A22"/></g>`;
}
const cloud=(x,y,s)=>G(x,y,s,`<path d="M-62,0 C-66,-16 -48,-22 -38,-14 C-34,-32 -8,-36 2,-22 C10,-36 38,-34 42,-16 C54,-22 68,-10 62,0 Z" fill="#FFFBF0" opacity=".95"/>
  <path d="M-38,-14 C-36,-6 -26,-6 -27,-13 M2,-22 C4,-12 16,-12 14,-20" fill="none" stroke="#E7DCC5" stroke-width="2.5" stroke-linecap="round"/>`);
const birds=pts=>pts.map(p=>G(p[0],p[1],p[2]||1,`<path d="M0,0 q8,-8 16,0 q8,-8 16,0" fill="none" stroke="${C.ink}" stroke-width="2.5" stroke-linecap="round"/>`)).join('');
const tulip=(x,y,col,s)=>G(x,y,s||1,`<path d="M0,0 L0,-20" stroke="${C.leaf}" stroke-width="2.5" stroke-linecap="round"/><path d="M0,-4 Q-10,-8 -11,-18 Q-3,-15 0,-8 Z" fill="#5E8C3A"/><path d="M-6,-20 Q-7,-31 -3,-33 L0,-27 L3,-33 Q7,-31 6,-20 Q0,-16 -6,-20 Z" fill="${col}" ${SW(1.5)}/>`);
const flowers=list=>list.map(p=>tulip(p[0],p[1],p[2]?'#F0C14B':'#D8402F',p[3]||1)).join('');
const grass=(x,y,col)=>`<path transform="translate(${x},${y})" d="M0,0 q-4,-14 -10,-20 M0,0 q2,-16 0,-24 M0,0 q4,-12 10,-18" stroke="${col||'#8A6A2A'}" fill="none" stroke-width="2" stroke-linecap="round"/>`;
function mountains(dy,mode){
  const c={day:['#8FA2C8','#F7F3E8'],eve:['#9B5E74','#F6D4C2'],night:['#283066','#8B95C8']}[mode||'day'];
  return `<g transform="translate(0,${dy||0})"><path d="M16,252 L70,196 L118,220 L190,150 L258,208 L320,178 L400,232 L470,162 L540,204 L600,142 L680,198 L740,172 L784,206 L784,300 L16,300 Z" fill="${c[0]}"/>
  ${[[190,150],[470,162],[600,142],[70,196]].map(p=>`<path d="M${p[0]-16},${p[1]+14} L${p[0]},${p[1]} L${p[0]+16},${p[1]+14} L${p[0]+8},${p[1]+10} L${p[0]},${p[1]+17} L${p[0]-7},${p[1]+10} Z" fill="${c[1]}"/>`).join('')}</g>`;
}
function hills(mode){
  const c={day:['#D3B266','#C29C4E','#AC853B','#8A6A2A'],eve:['#C98A55','#AF6F40','#91562F','#6E3F1F'],night:['#46487A','#373868','#2A2A55','#1E1E44']}[mode||'day'];
  let s=`<path d="M0,282 C140,252 300,292 450,266 C600,240 710,278 800,258 L800,450 L0,450 Z" fill="${c[0]}"/>
  <path d="M0,322 C180,300 380,340 560,315 C680,300 760,310 800,305 L800,450 L0,450 Z" fill="${c[1]}"/>
  <path d="M0,372 C200,350 420,392 600,364 C700,350 760,358 800,354 L800,450 L0,450 Z" fill="${c[2]}"/>
  <path d="M60,338 C160,328 250,344 340,334 M120,402 C240,392 330,410 430,400" fill="none" stroke="#FFF6DC" stroke-opacity=".22" stroke-width="3" stroke-linecap="round"/>`;
  [[40,432],[330,438],[240,418],[470,430],[610,438],[760,432]].forEach(p=>s+=grass(p[0],p[1],c[3]));
  return s;
}
function sky(mode){
  let s=`<rect width="800" height="450" fill="url(#sk${mode||'day'})"/>`;
  if(mode==='night'){
    [[60,48],[150,92],[245,36],[330,74],[420,30],[500,98],[560,46],[760,146],[95,170],[618,118],[300,152],[205,198],[722,38],[470,180]].forEach((p,i)=>{
      s+=`<g class="tw" style="animation-delay:${(i%5)*.45}s"><path d="M${p[0]},${p[1]-6} L${p[0]+2},${p[1]-2} L${p[0]+6},${p[1]} L${p[0]+2},${p[1]+2} L${p[0]},${p[1]+6} L${p[0]-2},${p[1]+2} L${p[0]-6},${p[1]} L${p[0]-2},${p[1]-2} Z" fill="#F5E6B8"/></g>`;
    });
    s+=`<circle cx="672" cy="86" r="70" fill="url(#glow)" opacity=".35"/><circle cx="672" cy="86" r="34" fill="#F3E7C2"/><circle cx="688" cy="77" r="30" fill="#151B45"/>`;
  }
  return s;
}
const land=mode=>sky(mode)+mountains(0,mode)+hills(mode);
const bw=t=>Math.round(t.length*12.8+44);
function bubble(x,y,text,tailX){
  const w=bw(text), tx=(tailX!=null?tailX:w/2);
  return `<g transform="translate(${x},${y})">
  <rect x="3" y="4" width="${w}" height="54" rx="20" fill="${C.ink}" opacity=".25"/>
  <rect width="${w}" height="54" rx="20" fill="#FFFDF6" ${SW(2.5)}/>
  <path d="M${tx-10},53 L${tx+10},53 L${tx+(tx<w/2?-6:6)},78 Z" fill="#FFFDF6" ${SW(2.5)}/>
  <path d="M${tx-8},54 L${tx+8},54" stroke="#FFFDF6" stroke-width="5"/>
  <text x="${w/2}" y="35" text-anchor="middle" font-family="Nunito, 'Trebuchet MS', sans-serif" font-weight="900" font-size="22" fill="${C.ink}">${text}</text></g>`;
}
function boardRect(x,y,size){
  const pad=10;let s=`<rect x="${x-pad}" y="${y-pad}" width="${size+pad*2}" height="${size+pad*2}" rx="8" fill="${C.wood}" ${SW(3)}/>`;
  const n=Math.floor((size+pad)/22);
  for(let i=0;i<n;i++){const p=x+6+i*((size-12)/(n-1));s+=`<path d="M${p-3},${y-5} l3,-3 l3,3 l-3,3 Z M${p-3},${y+size+5} l3,-3 l3,3 l-3,3 Z" fill="${C.goldL}"/>`;}
  return s;
}
/* рамка доски 8×8 с подписями a–h и 1–8 (для картинок-сказок, где доска нарисована отдельно от boardSVG) */
function boardFrame(x,y,size,fs){
  const c=size/8,pad=20;let s=`<rect x="${x-pad}" y="${y-pad}" width="${size+pad*2}" height="${size+pad*2}" rx="10" fill="${C.wood}" ${SW(3)}/><g pointer-events="none" font-family="Nunito, sans-serif" font-weight="900" font-size="${fs}" fill="#FFF1CF" text-anchor="middle">`;
  for(let i=0;i<8;i++)s+=`<text x="${x+i*c+c/2}" y="${y+size+pad/2+fs*.35}">${'abcdefgh'[i]}</text><text x="${x-pad/2}" y="${y+i*c+c/2+fs*.35}">${8-i}</text>`;
  return s+'</g>';
}
function starPts(cx,cy,R,r){let p='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r:R;p+=`${(cx+rr*Math.cos(a)).toFixed(1)},${(cy+rr*Math.sin(a)).toFixed(1)} `;}return p;}

/* piece art, anchored bottom-centre */
const PIECE={
  story:{art:()=>{let s='';for(let r=0;r<3;r++)for(let c=0;c<3;c++)s+=`<rect x="${-36+c*24}" y="${-72+r*24}" width="24" height="24" fill="${(r+c)%2?'#B8783E':'#F1DDAF'}"/>`;return `<rect x="-40" y="-76" width="80" height="80" rx="5" fill="${C.wood}" ${SW(2.5)}/>${s}<rect x="-36" y="-72" width="72" height="72" fill="none" ${SW(2)}/>`;},k:1},
  rook:{art:()=>tower(false),k:1},
  bishop:{art:()=>`<g transform="translate(-14,0)">${person(as(WHITE,{kind:'archer'}))}</g>`,k:1},
  queen:{art:()=>person(as(WHITE,{kind:'khansha'})),k:1},
  king:{art:()=>person(as(WHITE,{kind:'khan',elder:true})),k:1},
  knight:{art:()=>horse(TAI),k:1.3},
  pawn:{art:()=>`<g transform="translate(-4,0)">${person(as(WHITE,{kind:'sarbaz'}))}</g>`,k:1},
  safe:{art:()=>person(as(WHITE,{kind:'khan',elder:true})),k:1}
};
const art=(kind,x,y,s)=>G(x,y,s*PIECE[kind].k,PIECE[kind].art());

/* ================= content ================= */
const LESSONS=[
 {id:'board',kind:'board',isPaid:false,
  name:{ru:'Шахматная доска',kz:'Шахмат тақтасы'},
  intro:{ru:[],kz:[]},
  outro:{ru:'Теперь ты знаешь имена всех клеток. Тайбурыл рад: дорогу по доске найдём вместе!',kz:'Енді сен барлық шаршының атын білесің. Тайбурыл қуанып тұр: тақтадағы жолды бірге табамыз!'},
  teaser:{ru:'Тайбурыл ждёт тебя у доски. Здесь у каждой клетки есть имя.',kz:'Тайбурыл сені тақта жанында күтіп тұр. Мұнда әр шаршының өз аты бар.'}},
 {id:'story',kind:'story',isPaid:false,
  name:{ru:'Шахматная степь',kz:'Шахмат даласы'},
  teaser:{ru:'Впереди сказка о двух аулах на клетчатой степи. Тайбурыл уже ждёт на дороге.',kz:'Алда шаршы далада тұрған екі ауыл туралы ертегі бар. Тайбурыл жолда күтіп тұр.'},
  intro:{ru:['Сначала сказка. Про два аула, которые жили на клетчатой степи.','Почитайте её вместе со взрослым, а потом возвращайся сюда за первым тұмаром.'],
         kz:['Алдымен ертегі. Шаршы далада тұрған екі ауыл туралы.','Оны үлкендермен бірге оқы, сосын осында қайта кел: алғашқы тұмар сені күтіп тұр.']},
  outro:{ru:'Вот и познакомились со всеми жителями шахматной степи.',kz:'Шахмат даласының тұрғындарымен танысып алдық.'}},
 {id:'rook',kind:'rook',isPaid:false,n:5,start:[0,4],stars:[[0,1],[3,1],[3,4]],
  name:{ru:'Ладья',kz:'Тура'},
  teaser:{ru:'В этом ауле живёт ладья. Она любит ходить прямо и далеко.',kz:'Бұл ауылда тура тұрады. Ол түзу әрі алысқа жүргенді жақсы көреді.'},
  intro:{ru:['Это ладья. Ходит она только по прямой: вперёд, назад, вправо или влево.','За один ход может пройти хоть всю доску, но сворачивать по дороге не умеет.'],
         kz:['Бұл — тура. Ол тек түзу жүреді: алға, артқа, оңға не солға.','Бір жүрісте бүкіл тақтаны кесіп өте алады, бірақ жолда бұрылуды білмейді.']},
  task:{ru:'Помоги ладье собрать все звёздочки.',kz:'Тураға барлық жұлдызшаны жинауға көмектес.'},
  outro:{ru:'Ладья ходит только по прямой. Запомнили!',kz:'Тура тек түзу жүреді. Есте сақтадық!'}},
 {id:'bishop',kind:'bishop',isPaid:false,n:5,start:[2,4],stars:[[4,2],[2,0],[0,2]],
  name:{ru:'Слон',kz:'Піл'},
  teaser:{ru:'Здесь живёт слон. Он ходит наискосок, как летит стрела.',kz:'Мұнда піл тұрады. Ол қиғаш жүреді, жебе ұшқандай.'},
  intro:{ru:['Слон ходит наискосок, как летит стрела.','Посмотри: он всегда остаётся на клетках одного цвета.'],
         kz:['Піл қиғаш жүреді — жебе ұшқандай.','Назар аудар: ол әрқашан бір түсті шаршыларда қалады.']},
  task:{ru:'Собери звёздочки, шагая наискосок.',kz:'Қиғаш жүріп, жұлдызшаларды жина.'},
  outro:{ru:'Слон ходит наискосок и не меняет цвет клетки.',kz:'Піл қиғаш жүреді және әрдайым бір түсті шаршыда қалады.'}},
 {id:'queen',kind:'queen',isPaid:false,n:5,start:[2,4],stars:[[2,1],[4,3],[0,1],[0,4]],
  name:{ru:'Ферзь',kz:'Уәзір'},
  teaser:{ru:'В ауле ждёт ферзь, самая сильная фигура. Ей подвластны все дороги.',kz:'Ауылда уәзір күтіп тұр, ең күшті фигура. Оған барлық жол бағынады.'},
  intro:{ru:['Ферзь умеет ходить и как ладья, и как слон.','Прямо, наискосок, далеко или близко — как ему удобно.'],
         kz:['Уәзір тура сияқты да, піл сияқты да жүре алады.','Түзу де, қиғаш та, алысқа да, жақынға да — қалай ыңғайлы болса, солай.']},
  task:{ru:'Ферзю нужно обойти четыре звёздочки.',kz:'Уәзір төрт жұлдызшаны аралап шығуы керек.'},
  outro:{ru:'Сильнее ферзя в ауле никого нет.',kz:'Ауылда уәзірден күшті ешкім жоқ.'}},
 {id:'king',kind:'king',isPaid:false,n:5,start:[2,2],stars:[[1,1],[3,1],[3,3],[1,4]],
  name:{ru:'Король',kz:'Патша'},
  teaser:{ru:'Тут живёт король. Он ходит не спеша, на одну клетку.',kz:'Мұнда патша тұрады. Ол асықпай, бір шаршыдан жүреді.'},
  intro:{ru:['Король — самый главный, но ходит не спеша.','Всего на одну клетку, зато в любую сторону.'],
         kz:['Патша — ең басты, бірақ асықпай жүреді.','Бір-ақ шаршы, есесіне кез келген жаққа.']},
  task:{ru:'Проведи короля по всем звёздочкам.',kz:'Патшаны барлық жұлдызшаларға апар.'},
  outro:{ru:'Король ходит на одну клетку. Береги его!',kz:'Патша бір шаршы жүреді. Оны қорға!'}},
 {id:'knight',kind:'knight',isPaid:false,n:5,start:[0,4],stars:[[1,2],[3,1],[4,3]],walls:[{t:'P',c:0,r:3},{t:'P',c:1,r:3},{t:'P',c:1,r:4},{t:'P',c:2,r:2}],
  name:{ru:'Конь',kz:'Ат'},
  teaser:{ru:'В этом ауле конь прыгает буквой «Г». Прыгнуть через друзей он тоже умеет!',kz:'Бұл ауылда ат «Г» әрпімен секіреді. Достарының үстінен де секіре алады!'},
  intro:{ru:['Конь прыгает буквой «Г»: две клетки прямо и одну вбок.','И только он умеет перепрыгивать через других.'],
         kz:['Ат «Г» әрпімен секіреді: екі шаршы тік, бір шаршы бүйірге.','Басқа фигуралардың үстінен секіре алатыны — тек сол.']},
  task:{ru:'Коня окружили свои пешки. Перепрыгни через них буквой «Г» и собери звёздочки!',kz:'Атты өз пешкалары қоршап алды. Олардың үстінен «Г» әрпімен секіріп, жұлдызшаларды жина!'},
  outro:{ru:'Вот он, прыжок буквой «Г». Загородить коню дорогу нельзя: он просто перепрыгнет.',kz:'«Г» әрпімен секіру — аттың әдісі. Оның жолын бөгей алмайсың: ол жай ғана секіріп өтеді.'}},
 {id:'pawn',kind:'pawn',isPaid:false,n:5,start:[2,4],stars:[[3,0]],foes:[[2,2],[3,2]],
  name:{ru:'Пешка',kz:'Пешка'},
  teaser:{ru:'Здесь маленькая смелая пешка. Она идёт только вперёд и мечтает дойти до края.',kz:'Мұнда кішкентай батыл пешка тұрады. Ол тек алға жүріп, шетке жетуді армандайды.'},
  intro:{ru:['Пешка смелая: она идёт только вперёд и никогда не отступает.','Первый шаг можно сделать сразу на две клетки.','А бьёт пешка по-особому: не прямо, а наискосок, на одну клетку вперёд.','Если пешка дойдёт до края доски, она может стать кем захочет, даже ферзём.'],
         kz:['Пешка батыл: тек алға жүреді, ешқашан шегінбейді.','Алғашқы қадамда бірден екі шаршы жүре алады.','Ал жауды басқаша жейді: тура емес, алдындағы қиғаш шаршыдағыны.','Пешка тақтаның шетіне жетсе, қалаған фигураға айнала алады, тіпті уәзірге.']},
  task:{ru:'Чёрная пешка загородила дорогу. Съешь другую наискосок и доведи свою пешку до края: пусть станет ферзём!',kz:'Қара пешка жолды бөгеп тұр. Екіншісін қиғаш жеп, өз пешкаңды шетке жеткіз: уәзір болсын!'},
  outro:{ru:'Пешка ходит прямо, а бьёт наискосок. Дойдя до края, она стала ферзём!',kz:'Пешка тура жүреді, ал қиғаш жейді. Шетке жетіп, ол уәзір болды!'}},
 {id:'safe',kind:'safe',isPaid:false,n:5,start:[1,4],stars:[[0,2],[2,1],[3,3]],enemy:[4,0],
  name:{ru:'Береги короля',kz:'Патшаны қорға'},
  teaser:{ru:'В ауле есть опасные клетки. Нужно уберечь короля!',kz:'Ауылда қауіпті шаршылар бар. Патшаны қорғау керек!'},
  intro:{ru:['Чёрная ладья смотрит вдоль своих линий. Эти клетки отмечены красным.','Королю туда вставать нельзя. Обходи их стороной.'],
         kz:['Қара тура өз сызықтарын бақылап тұр. Ол шаршылар қызылмен белгіленген.','Патша ол шаршыларға тұра алмайды. Оларды айналып өт.']},
  task:{ru:'Собери звёздочки и не наступай на красные клетки.',kz:'Қызыл шаршыларға баспай, жұлдызшаларды жина.'},
  outro:{ru:'Король цел. Дальше — шах и мат.',kz:'Патша аман. Келесі сабақ — шах пен мат.'}},
 {id:'check',kind:'check',isPaid:false,n:5,
  name:{ru:'Шах и мат',kz:'Шах пен мат'},
  teaser:{ru:'Тебя ждут шах и мат. Так заканчивается партия.',kz:'Сені шах пен мат күтіп тұр. Партия осылай аяқталады.'},
  intro:{ru:['Когда на короля нападают, это называется «шах». Король должен спастись сразу же!','Есть три способа: уйти, закрыться или съесть того, кто напал.','А если спастись нельзя никак, это «мат». Кто поставил мат — тот победил!'],
         kz:['Патшаға шабуыл жасалса, оны «шах» дейді. Патша бірден құтылуы керек!','Үш тәсіл бар: кету, жабылу немесе шабуыл жасағанды жеу.','Ал құтылудың еш жолы болмаса, бұл — «мат». Кім мат қойса — сол жеңеді!']},
  task:{ru:'Спаси короля от шаха тремя способами, а потом найди мат.',kz:'Патшаны шахтан үш тәсілмен құтқар, сосын матты тап.'},
  outro:{ru:'Шах — нападение на короля. Мат — шах, от которого не спастись. Так и заканчивается шахматная партия.',kz:'Шах — патшаға шабуыл. Мат — құтылуға болмайтын шах. Шахмат партиясы осылай аяқталады.'},
  phases:[
   {kind:'king',start:[2,3],enemy:[2,0],any:true,stars:[[1,2],[3,2],[1,3],[3,3],[1,4],[3,4]],
    lab:{ru:'1 · Уйди',kz:'1 · Кет'},
    task:{ru:'Шах! Чёрная ладья напала на короля. Уведи короля на любую звёздочку: там ладья его не достанет.',kz:'Шах! Қара тура патшаға шабуыл жасады. Патшаны кез келген жұлдызшаға апар: онда тура жете алмайды.'}},
   {kind:'rook',start:[2,4],enemy:[0,2],walls:[{t:'K',c:4,r:2}],marks:[[1,2],[2,2],[3,2],[4,2]],any:true,stars:[[1,2],[2,2],[3,2]],
    lab:{ru:'2 · Закройся',kz:'2 · Жабыл'},
    task:{ru:'Снова шах! Теперь закройся: поставь свою ладью на любую звёздочку между королём и чёрной ладьёй.',kz:'Тағы шах! Енді жабыл: өз тураңды патша мен қара тураның арасындағы кез келген жұлдызшаға қой.'}},
   {kind:'king',start:[2,4],enemy:[2,3],capture:true,stars:[[2,3]],
    lab:{ru:'3 · Съешь',kz:'3 · Же'},
    task:{ru:'Шах! Чёрная ладья подошла вплотную, и её никто не защищает. Съешь её королём!',kz:'Шах! Қара тура тап жанына келді, оны ешкім қорғамайды. Патшамен жеп қой!'}},
   {quiz:true,walls:[{t:'K',w:false,c:0,r:0},{t:'R',c:4,r:0},{t:'K',c:0,r:2}],marks:[[0,0],[1,0],[0,1],[1,1]],a:2,
    lab:{ru:'4 · Мат?',kz:'4 · Мат па?'},
    task:{ru:'Теперь нападаешь ты! Белая ладья напала на чёрного короля. Может ли он спастись?',kz:'Енді сен шабуыл жасайсың! Ақ тура қара патшаға шабуыл жасады. Ол құтыла ала ма?'},
    opts:{ru:['Да, он может уйти','Да, он может закрыться','Нет, это мат!'],kz:['Иә, кете алады','Иә, жабыла алады','Жоқ, бұл — мат!']},
    wrong:{ru:'Посмотри внимательно: все клетки рядом с чёрным королём под ударом, а закрыться нечем.',kz:'Мұқият қарашы: қара патшаның жанындағы барлық шаршы соққы астында, ал жабылатын ешкім жоқ.'},
    ex:{ru:'Верно, это мат! Король под шахом, уйти некуда, закрыться нечем, а ладья далеко, её не съесть. Кто поставил мат — тот победил. А если бы на короля не напали, но ходить ему было бы некуда, это был бы не мат, а «пат» — ничья.',kz:'Дұрыс, бұл — мат! Патша шахта, кететін жер жоқ, жабылатын ешкім жоқ, ал тура алыста, оны жеуге болмайды. Кім мат қойса — сол жеңеді. Ал патшаға шабуыл жасалмаса, бірақ оның жүретін жері болмаса, бұл мат емес, «пат» — тең ойын.'}}
  ]},
 {id:'rules',kind:'rules',isPaid:false,
  name:{ru:'Правила',kz:'Ережелер'},
  teaser:{ru:'Здесь старые обычаи двух аулов: рокировка, взятие на проходе и другие.',kz:'Мұнда екі ауылдың ескі әдет-ғұрыптары бар: рокировка, жолай жеу және басқалары.'},
  intro:{ru:[],kz:[]},
  outro:{ru:'Теперь ты знаешь все особые правила: рокировку, взятие на проходе, превращение пешки, пат и мат.',kz:'Енді сен барлық ерекше ережені білесің: рокировка, жолай жеу, пешканың айналуы, пат пен мат.'}},
 {id:'mates',kind:'mates',isPaid:true,
  name:{ru:'Простые маты',kz:'Қарапайым маттар'},
  teaser:{ru:'В последнем ауле учатся ставить мат. Дорога была долгой, и ты почти дошёл.',kz:'Соңғы ауылда мат қоюды үйренеді. Жол ұзақ болды, сен жетуге таяу қалдың.'},
  intro:{ru:[],kz:[]},
  outro:{ru:'Ферзь, две ладьи, ладья и король: простые маты нам теперь знакомы. Ими заканчивается почти любая партия.',kz:'Уәзір, екі тура, тура мен патша: қарапайым маттармен таныстық. Дерлік кез келген партия солармен аяқталады.'}}
];
const TEACH=[
 {real:{ru:'Шахматная доска',kz:'Шахмат тақтасы'},goal:{ru:'Доска 8×8: 64 клетки, светлые и тёмные. Светлая клетка справа внизу. Горизонтали (цифры 1–8), вертикали (буквы a–h), диагонали. У каждой клетки есть имя: буква и цифра, например e4.',kz:'8×8 тақта: 64 шаршы, ашық және қою. Оң жақ төменде — ашық шаршы. Қатарлар (1–8 сандары), тік сызықтар (a–h әріптері), қиғаш сызықтар. Әр шаршының аты бар: әріп пен сан, мысалы, e4.'},
  phys:{ru:'Разложите на полу 8 рядов по 8 листов, светлые и тёмные по очереди. Назовите клетку, например «e4!», ребёнок встаёт на неё. Потом меняйтесь ролями.',kz:'Еденге 8 қатар, әр қатарда 8 парақ қойыңдар: ашық және қою кезекпен. Шаршының атын атаңдар, мысалы, «e4!»: бала сол шаршыға тұрады. Сосын рөлмен алмасыңдар.'}},
 {real:{ru:'Знакомство с доской',kz:'Тақтамен танысу'},goal:{ru:'64 клетки, белые и чёрные, два аула. Белые ходят первыми: уступаем старшим. После игры говорим «рахмет».',kz:'64 шаршы, ақ және қара, екі ауыл. Ақтар бірінші жүреді: үлкенге жол береміз. Ойыннан кейін «рахмет» айтамыз.'},phys:{ru:'«Короли здороваются»: дети в парах жмут руки и говорят «рахмет».',kz:'«Патшалар амандасады»: балалар жұптасып қол алысып, «рахмет» айтады.'}},
 {real:{ru:'Ладья',kz:'Тура'},goal:{ru:'Ладья ходит по прямой на любое число клеток.',kz:'Тура түзу сызық бойымен кез келген қашықтыққа жүреді.'},phys:{ru:'Шагаем по комнате только прямо, поворот — на месте.',kz:'Бөлмеде тек тік жүреміз, бұрылыс — тұрған орында.'}},
 {real:{ru:'Слон',kz:'Піл'},goal:{ru:'Слон ходит по диагонали и остаётся на клетках одного цвета.',kz:'Піл қиғаш жүреді және бір түсті шаршыларда қалады.'},phys:{ru:'Натягиваем лук и делаем шаги наискосок.',kz:'Садақты тартып, қиғаш қадам басамыз.'}},
 {real:{ru:'Ферзь',kz:'Уәзір'},goal:{ru:'Ферзь объединяет ходы ладьи и слона.',kz:'Уәзір тура мен пілдің жүрісін біріктіреді.'},phys:{ru:'Ферзь кланяется во все восемь сторон.',kz:'Уәзір сегіз жаққа иіліп сәлем береді.'}},
 {real:{ru:'Король',kz:'Патша'},goal:{ru:'Король ходит на одну клетку в любую сторону.',kz:'Патша кез келген жаққа бір шаршы жүреді.'},phys:{ru:'Один маленький шаг в любую сторону и замри.',kz:'Кез келген жаққа бір кішкене қадам жасап, қатып қал.'}},
 {real:{ru:'Конь',kz:'Ат'},goal:{ru:'Конь ходит буквой «Г» и перепрыгивает через фигуры.',kz:'Ат «Г» әрпімен жүреді және фигуралардың үстінен секіреді.'},phys:{ru:'Прыгаем как конь: два прыжка вперёд, один вбок.',kz:'Атша секіреміз: екі рет алға, бір рет бүйірге.'}},
 {real:{ru:'Пешка',kz:'Пешка'},goal:{ru:'Пешка идёт только вперёд, первым ходом может пойти на две клетки, а на краю доски превращается в другую фигуру.',kz:'Пешка тек алға жүреді, алғашқы жүрісінде екі шаршы жүре алады, ал тақта шетінде басқа фигураға айналады.'},phys:{ru:'Пешки маршируют строем только вперёд.',kz:'Пешкалар сапқа тұрып тек алға жүреді.'}},
 {real:{ru:'Король под ударом',kz:'Патша соққы астында'},goal:{ru:'Король не может вставать на атакованную клетку. Подготовка к понятию «шах».',kz:'Патша соққы астындағы шаршыға тұра алмайды. «Шах» ұғымына дайындық.'},phys:{ru:'Игра «Король, прячься!»: ведущий-ладья смотрит по линии, король прячется.',kz:'«Патша, тығыл!» ойыны: жүргізуші-тура сызық бойымен қарайды, патша тығылады.'}}
];

/* ================= story (lesson 1, built in) ================= */
let timers=[];
function clearTimers(){timers.forEach(x=>{clearTimeout(x);clearInterval(x);});timers=[];}
const KHAN_W=as(WHITE,{kind:'khan',elder:true}), KHAN_B=as(BLACK,{kind:'khan',young:true});
const yurtsDay=()=>yurt(95,338,.6,false)+yurt(705,338,.6,true);
const sCover=()=>svg(land('day')+sun(670,92)+cloud(160,92,1)+cloud(445,70,.7)+birds([[300,128],[338,108,.8],[540,150,.7]])
  +yurt(92,338,.6,false)+yurt(176,354,.72,false)+yurt(632,350,.72,true)+yurt(716,336,.6,true)
  +G(400,430,2.45,horse(TAI,rider()))+flowers([[70,428],[110,436,1],[690,430],[728,438,1],[560,438,0,.8],[250,436,1,.8]]));
const sGreet=()=>svg(land('day')+sun(690,90,34)+cloud(460,74,.8)+yurt(100,340,.6,false)+yurt(718,334,.55,true)
  +G(290,425,1.55,person(KOB))+G(530,425,2.3,horse(TAI),true)+bubble(205,82,'Сәлем!',70)
  +flowers([[60,432],[92,438,1],[720,436],[750,428,1],[400,438,1,.8]]));
const sAuls=()=>svg(land('day')+sun(400,78,30)+cloud(165,86,.8)+cloud(635,92,.9)+birds([[360,142,.8],[402,126,.7]])
  +yurt(88,352,.72,false)+yurt(198,375,.95,false)+yurt(122,418,.85,false)
  +yurt(602,375,.95,true)+yurt(712,352,.72,true)+yurt(678,418,.85,true)
  +G(405,412,.95,horse(TAI))+flowers([[300,436],[330,428,1],[500,432],[470,440,1]]));
function sBoard(){
  let sq='';
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const i=r*8+c, light=(r+c)%2===0;
    sq+=`<rect id="q${i}" x="${224+c*44}" y="${46+r*44}" width="44" height="44" fill="${light?'#F1DDAF':'#B8783E'}" data-l="${light?1:0}"/>
    <text id="qn${i}" x="${246+c*44}" y="${74+r*44}" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="16" fill="${light?C.ink:'#FFF8E8'}" opacity="0">${i+1}</text>`;
  }
  return svg(land('day')+cloud(118,78,.8)+cloud(690,70,.7)
    +yurt(100,330,.72,false)+yurt(130,415,.9,false)+yurt(700,330,.72,true)+yurt(670,415,.9,true)
    +boardFrame(224,46,352,15)+sq
    +`<text id="bigN" x="400" y="266" text-anchor="middle" font-family="'Yeseva One', Georgia, serif" font-size="130" fill="${C.goldL}" stroke="${C.ink}" stroke-width="5" paint-order="stroke" opacity="0">64!</text>`);
}
const sPeople=()=>svg(land('day')+sun(400,70,26)+cloud(170,76,.8)+cloud(630,86,.8)
  +yurt(64,344,.6,false)+yurt(736,344,.6,true)
  +G(165,428,1.22,person(KHAN_W))+G(272,428,1.22,person(as(WHITE,{kind:'khansha'})))
  +G(528,428,1.22,person(as(BLACK,{kind:'khansha'})))+G(635,428,1.22,person(KHAN_B))
  +flowers([[400,436],[372,428,1],[428,430,1]]));
function sArmy(){
  const back=['tower','horse','archer','khansha','khan','archer','horse','tower'];
  let s=land('day')+cloud(140,64,.7)+cloud(660,60,.7);
  back.forEach((k,i)=>{
    const x=60+i*97;
    s+= k==='tower'?G(x,292,.78,tower(false)) : k==='horse'?G(x,292,.95,horse(WH),i>3) : k==='khan'?G(x,292,.78,person(KHAN_W)) : G(x,292,.78,person(as(WHITE,{kind:k})));
  });
  for(let i=0;i<8;i++){
    const x=60+i*97;
    s+=`<g class="sb" data-i="${i}" role="button" aria-label="сарбаз ${i+1}"><rect x="${x-40}" y="318" width="80" height="116" fill="transparent"/><g class="sbody">${G(x,432,.6,person(as(WHITE,{kind:'sarbaz'})))}</g>
    <g class="badge"><circle cx="${x}" cy="320" r="17" fill="${C.teal}" ${SW(2.5)}/><text class="bn" x="${x}" y="328" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="21" fill="#fff"></text></g></g>`;
  }
  return svg(s);
}
function storyTable(){
  let b='';for(let i=0;i<8;i++)b+=`<rect x="${342+i*14.5}" y="370" width="14.5" height="10" fill="${i%2?'#B8783E':'#F1DDAF'}"/><rect x="${342+i*14.5}" y="360" width="14.5" height="10" fill="${i%2?'#F1DDAF':'#B8783E'}"/>`;
  return `<rect x="322" y="380" width="156" height="15" rx="4" fill="${C.wood}" ${SW(2.5)}/>${[340,372,404,436].map(x=>`<path d="M${x},387 l4,-4 l4,4 l-4,4 Z" fill="${C.goldL}"/>`).join('')}
  <path d="M336,395 L332,428 L346,428 L348,395 Z M452,395 L454,428 L468,428 L464,395 Z" fill="${C.wood}" ${SW(2)}/>`+b+`<rect x="342" y="360" width="116" height="20" fill="none" ${SW(2)}/>`;
}
function sEvening(){
  const tx=L==='kz'?'Кел, ойнайық!':'Давай сыграем!', w=bw(tx);
  return svg(sky('eve')+mountains(0,'eve')+sun(400,322,60)+hills('eve')+birds([[150,116],[190,100,.8]])
    +yurt(95,338,.6,false)+yurt(705,338,.6,true)+storyTable()
    +G(232,430,1.3,person(as(KHAN_W,{staff:true})))+G(568,430,1.3,person(KHAN_B))
    +bubble(40,96,tx,w-40)+bubble(760-w,96,tx,40));
}
function sElder(){
  const tx=L==='kz'?'Аға, сіз бастаңыз!':'Аға, начинайте вы!', w=bw(tx);
  return svg(sky('eve')+mountains(0,'eve')+sun(400,322,60)+hills('eve')
    +yurt(95,338,.6,false)+yurt(705,338,.6,true)+storyTable()
    +`<g transform="translate(372,356)">${[0,14,28,42].map(x=>`<circle cx="${x}" cy="0" r="4.5" fill="#FFFDF6" ${SW(1.5)}/>`).join('')}</g>`
    +G(232,430,1.3,person(as(KHAN_W,{staff:true})))+G(572,430,1.3,person(as(KHAN_B,{heart:true})),false,-7)
    +bubble(784-24-w,70,tx,64));
}
function sRule(){
  let s=land('day')+boardRect(200,25,400);
  for(let r=0;r<5;r++)for(let c=0;c<5;c++) s+=`<rect x="${200+c*80}" y="${25+r*80}" width="80" height="80" fill="${(r+c)%2?'#B8783E':'#F1DDAF'}"/>`;
  for(let r=1;r<=3;r++)for(let c=1;c<=3;c++){ if(r===2&&c===2)continue;
    const x=200+c*80+40,y=25+r*80+40;
    s+=`<circle cx="${x}" cy="${y}" r="22" fill="#FBE3D6" ${SW(2.5)}/><path d="M${x-9},${y-9} L${x+9},${y+9} M${x+9},${y-9} L${x-9},${y+9}" stroke="${C.red}" stroke-width="5" stroke-linecap="round"/>`;
  }
  s+=`<rect x="363" y="188" width="74" height="74" rx="8" fill="#E0584A" fill-opacity=".45" stroke="${C.red}" stroke-width="4"/>`;
  s+=`<path d="M150,225 L344,225" stroke="${C.red}" stroke-width="7" stroke-dasharray="12 9" stroke-linecap="round"/><path d="M340,211 L361,225 L340,239 Z" fill="${C.red}"/>`;
  s+=G(400,259,.42,person(KHAN_B));
  s+=G(108,250,.7,tower(false))+G(108,432,.7,person(as(WHITE,{kind:'khansha'})))+G(692,250,.7,person(as(WHITE,{kind:'archer'})))+G(692,425,.95,horse(WH),true);
  return svg(s);
}
function sFriends(){
  const hx=400,hy=356;
  const arm=(x0,col)=>`<path d="M${x0},322 L${hx},${hy}" stroke="${C.ink}" stroke-width="17" stroke-linecap="round"/><path d="M${x0},322 L${hx},${hy}" stroke="${col}" stroke-width="11.5" stroke-linecap="round"/>`;
  return svg(land('night')+yurt(110,348,.7,false)+yurt(690,348,.7,true)
    +`<circle cx="400" cy="300" r="120" fill="url(#glow)" opacity=".25"/>`
    +G(318,432,1.35,person(as(KHAN_W,{armR:false})))
    +G(482,432,1.35,person(as(KHAN_B,{armL:false})))
    +arm(345,WHITE.robe)+arm(455,BLACK.robe)+`<circle cx="${hx}" cy="${hy}" r="10" fill="${C.skin}" ${SW(2.5)}/>`
    +bubble(400-bw('Рахмет!')/2,118,'Рахмет!',bw('Рахмет!')/2));
}
const SP=[
 {scene:sCover,
  title:{ru:'Тайбурыл и шахматная степь',kz:'Тайбурыл және шахмат даласы'},
  sub:{ru:'Сказка-вступление. Рассказывает батыр Қобыланды',kz:'Ертегі-кіріспе. Айтып беретін — Қобыланды батыр'},
  tale:{ru:['Нажми «Дальше», и сказка начнётся.'],kz:['Ертегіні бастау үшін «Әрі қарай» батырмасын бас.']},
  q:{ru:['Как ты думаешь, кто сидит на коне?','Батыр Қобыланды!'],kz:['Атта кім отыр деп ойлайсың?','Қобыланды батыр!']}},
 {scene:sGreet,
  tale:{ru:['Сәлем! Я Қобыланды-батыр.','А это мой конь Тайбурыл. Его вырастила моя жена Құртқа, и обогнать его в степи пока никому не удавалось. Садись, расскажу тебе одну старую сказку.'],
        kz:['Сәлем! Мен — Қобыланды батырмын.','Ал мынау — менің тұлпарым Тайбурыл. Оны жарым Құртқа баптап өсірген, далада оны әлі ешкім басып озған емес. Отыр, саған бір ескі ертегі айтып берейін.']},
  q:{ru:['Как зовут коня батыра?','Тайбурыл!'],kz:['Батырдың тұлпары қалай аталады?','Тайбурыл!']}},
 {scene:sAuls,
  tale:{ru:['Давным-давно, в большой степи, жили два дружных аула.','Аулы стояли прямо напротив друг друга.'],
        kz:['Ерте, ерте, ертеде, ұлан-байтақ далада екі тату ауыл өмір сүріпті.','Ауылдар бір-біріне қарама-қарсы орналасыпты.']},
  q:{ru:['Сколько аулов ты видишь? Чем они отличаются?','Два: светлый и тёмный.'],kz:['Неше ауылды көріп тұрсың? Олардың айырмашылығы неде?','Екеу: ақ және қара.']}},
 {scene:sBoard,mount:'count',
  tale:{ru:['Степь была необычная: вся в квадратиках, светлых и тёмных, как клетки в тетрадке.','Таких квадратиков было ровно 64!'],
        kz:['Ол дала ерекше еді: дәптердің торкөздері сияқты, ақшыл және қоңыр шаршылардан тұратын.','Ондай шаршылар дәл 64 болатын!']},
  q:{ru:['Какие бывают клетки: только светлые или ещё и тёмные?','И светлые, и тёмные — они чередуются.'],kz:['Шаршылар қандай: тек ақшыл ма, әлде қоңыры да бар ма?','Ақшыл да, қоңыр да бар — кезектесіп тұрады.']}},
 {scene:sPeople,
  tale:{ru:['Люди первого аула носили белую одежду. Люди второго аула — чёрную.','В каждом ауле был хан (в шахматах — король), самый главный, вроде царя. А рядом с ханом — его жена, ханша (в шахматах — ферзь, самая сильная фигура). Без её совета хан ничего не решал.'],
        kz:['Бірінші ауылдың адамдары ақ киім киетін. Екінші ауылдың адамдары — қара киім.','Әр ауылдың ханы (шахматта — патша) болды, ең басты адам. Ал ханның қасында — жұбайы ханым (шахматта — уәзір, ең күшті фигура). Хан оның кеңесінсіз ештеңе шешпейтін.']},
  q:{ru:['Найди ханшу. Как называется её высокая шапка?','Саукеле!'],kz:['Ханымды тап. Оның биік бас киімі қалай аталады?','Сәукеле!']}},
 {scene:sArmy,mount:'sarbaz',
  tale:{ru:['Хана охраняли друзья: две высокие башни (в шахматах — ладьи), два быстрых коня, два батыра-лучника (в шахматах — слоны) и восемь маленьких сарбазов (в шахматах — пешки). Батырами называли самых смелых героев.','Сарбазы — это воины. Давай посчитаем их вместе!'],
        kz:['Ханды достары қорғайтын: екі биік мұнара (шахматта — тура), екі жүйрік ат, екі садақшы батыр (шахматта — піл) және сегіз кішкентай сарбаз (шахматта — пешка). Ең батыл ерлерді батыр деп атаған.','Сарбаз дегеніміз — жауынгер. Оларды бірге санайық!']},
  q:{ru:['Кого больше всего в армии хана?','Сарбазов — их восемь!'],kz:['Хан әскерінде кім ең көп?','Сарбаздар — сегізеу!']}},
 {scene:sEvening,
  tale:{ru:['Ханы двух аулов любили потягаться. Только не силой, а умом.','Каждый вечер они говорили друг другу: <q>Давай сыграем!</q>'],
        kz:['Екі ауылдың хандары жарысуды жақсы көретін, бірақ күшпен емес, ақылмен.','Әр кеш сайын олар бір-біріне: <q>Кел, ойнайық!</q> — дейтін.']},
  q:{ru:['Ханы соревнуются в силе или в уме?','В уме!'],kz:['Хандар күшпен жарыса ма, әлде ақылмен бе?','Ақылмен!']}},
 {scene:sElder,
  tale:{ru:['Белый хан был старше — с белой-белой бородой. А чёрный хан был совсем молодой.','У казахов есть хороший обычай: уступать дорогу старшим. Поэтому молодой хан всегда говорил: <q>Аға, начинайте вы!</q> Вот почему в шахматах белые всегда ходят первыми.'],
        kz:['Ақ хан жасы үлкен еді, сақал-шашы ағарған. Ал қара хан әлі жас болатын.','Қазақта жақсы дәстүр бар: үлкенге жол беру. Сондықтан жас хан әрдайым: <q>Аға, сіз бастаңыз!</q> — дейтін. Міне, сондықтан шахматта ақтар әрқашан бірінші жүреді.']},
  q:{ru:['Кто всегда ходит первым: белые или чёрные?','Белые — ведь белый хан старше!'],kz:['Кім әрқашан бірінші жүреді: ақтар ма, қаралар ма?','Ақтар — өйткені ақ хан үлкен!']}},
 {scene:sRule,
  tale:{ru:['Правило было простое: нужно напасть на чужого хана так, чтобы он не смог спастись. Нападение на хана называется <q>шах</q>, а шах, от которого не спастись, — <q>мат</q>.','Кто первым поставит мат — тот победил.'],
        kz:['Ереже қарапайым еді: қарсы жақтың ханына ол құтыла алмайтындай етіп шабуыл жасау керек. Ханға шабуыл жасауды <q>шах</q> дейді, ал құтылуға болмайтын шахты — <q>мат</q>.','Кім бірінші мат қойса — сол жеңеді.']},
  q:{ru:['Посмотри на чёрного хана. На него напали? Может ли он куда-нибудь уйти?','Белая башня напала — это шах! А уйти некуда: все клетки вокруг закрыты. Это мат!'],kz:['Қара ханға назар сал. Оған шабуыл жасалды ма? Ол бір жаққа кете ала ма?','Ақ мұнара шабуыл жасады — бұл шах! Ал қашатын жер жоқ: айналадағы шаршылардың бәрі жабық. Бұл — мат!']}},
 {scene:sFriends,phys:true,
  tale:{ru:['А после игры ханы всегда пожимали друг другу руки и говорили <q>рахмет</q> — спасибо.','Кто бы ни выиграл, завтра вечером они снова садились играть.'],
        kz:['Ойыннан кейін хандар әрқашан бір-бірімен қол алысып, <q>рахмет</q> дейтін.','Кім жеңсе де, келесі күні кешке тағы ойнауға отыратын.']},
  q:{ru:['Что говорят ханы после игры?','«Рахмет» — спасибо!'],kz:['Ойыннан кейін хандар не дейді?','«Рахмет!»']}}
];
const PHYS={
 story:{ru:'Встаньте парами, как два хана. Пожмите друг другу руки и скажите «рахмет»!',kz:'Екі хан сияқты жұптасып тұрыңдар. Бір-біріңнің қолыңды алып, «рахмет» деңдер!'},
 rook:{ru:'Встаньте! Шагайте как ладья: только прямо вперёд, потом прямо назад. Повернуться можно только стоя на месте.',kz:'Тұрыңдар! Турадай жүріңдер: тек тура алға, сосын тура артқа. Бұрылуға тек тұрған жерде болады.'},
 bishop:{ru:'Натяните лук — вот так! А теперь шагайте наискосок, как летит стрела.',kz:'Садақты тартыңдар — міне, осылай! Енді жебе ұшқандай қиғаш адымдаңдар.'},
 queen:{ru:'Ферзь кланяется во все стороны: вперёд, назад, вправо, влево и наискосок. Медленно и красиво!',kz:'Уәзір жан-жаққа иіліп сәлем береді: алға, артқа, оңға, солға және қиғаш. Баяу әрі әдемі!'},
 king:{ru:'Король ходит важно: один маленький шаг — и замри! Ещё шаг в другую сторону — замри!',kz:'Патша маңғаз жүреді: бір кішкене қадам — қатып қал! Тағы бір қадам басқа жаққа — қатып қал!'},
 knight:{ru:'Прыгаем, как конь: прыг, прыг вперёд и прыг вбок! Получилась буква «Г».',kz:'Атша секіреміз: екі рет алға, бір рет бүйірге! «Г» әрпі шықты.'},
 pawn:{ru:'Пешки, в строй! Маршируем только вперёд: раз, два, раз, два! Назад нельзя.',kz:'Пешкалар, сапқа тұрыңдар! Тек алға жүреміз: бір, екі, бір, екі! Артқа болмайды.'},
 safe:{ru:'Игра «Король, прячься!»: один ребёнок — ладья, он смотрит прямо перед собой. Короли, спрячьтесь там, где ладья вас не видит!',kz:'«Патша, тығыл!» ойыны: бір бала — тура, ол тура алдына қарайды. Патшалар, тура көрмейтін жерге тығылыңдар!'}
};


const T={
 ru:{tag:'шахматы и математика через сказки',navMap:'Карта',navTumar:'Тұмары',navTeach:'Для взрослых',
  mapTitle:'Путь Тайбурыла',mapLead:'На пути {P_AUL}. В каждом ждёт урок и тұмар.',
  done:'пройден',now:'дальше',open:'',progress:(d,n)=>`Пройдено ${d} из ${n}`,go:'Продолжить путь',again:'Пройти заново',
  lessonOf:(i,n)=>`Урок ${i} из ${n}`,says:'Говорит Қобыланды',taskH:'Задание',toMap:'← Карта',next:'Следующий урок →',
  restart:'Заново',hints:'Подсказки',openStory:'Открыть сказку',storyDone:'Сказку прочитали',
  miss:'Попробуй ещё раз',blocked:'Туда нельзя: там смотрит чёрная ладья. Попробуй ещё раз',here:'Выбери другую клетку',
  hooray:'Ура!',gotT:n=>`Тұмар «${n}» теперь твой`,toMapBtn:'На карту',nextBtn:'Следующий урок',
  tumTitle:'Мои тұмары',tumLead:'Тұмар — треугольный оберег. Раньше его зашивали детям в одежду и давали с собой в дальнюю дорогу. Здесь тұмар дают за каждый пройденный урок.',locked:'ещё впереди',got:'получен',
  tTitle:'Кабинет воспитателя',tTabs:['Программа','Пилот'],
  progLead:'{P_ZAN} по 15 минут. Каждое занятие строится одинаково, дети быстро привыкают к ритму. Сказка помогает запомнить фигуры, а названия везде настоящие шахматные.',
  flow:[['3','мин','Қобыланды рассказывает о новой фигуре'],['3','мин','Физминутка: двигаемся как фигура'],['7','мин','Задание на доске, дети выходят по очереди'],['2','мин','Вопрос Тайбурыла и «рахмет»']],
  goalL:'Цель:',physL:'Физминутка:',
  pilT:'Пилот: 2 недели бесплатно',pilLead:'Берём 3 садика или центра. Работает в браузере на смарт-доске или ноутбуке с проектором, установка не нужна.',
  pilBoxes:[
   ['Что вы получаете',['{P_ZAN} по 15 минут, 4 раза в неделю','Готовые планы и физминутки к каждому уроку','Сказку и уроки на казахском и русском','Отчёт по группе в конце пилота']],
   ['Что мы просим',['Проводить занятия по графику','Короткий разговор с воспитателем (15 минут) в конце','Отзыв, если понравится']],
   ['Как поймём, что получилось',['Дети сами просят ещё','Воспитатель проводит урок без нашей помощи','70% группы проходят урок до конца']]],
  pilNote:'Мы не собираем имена и фото детей. Стоимость после пилота обсуждаем на встрече.',places:'места на пилот',
  reset:'Сбросить прогресс',resetDone:'Прогресс сброшен',
  foot:'Тайбурыл · taiburyl.com'},
 kz:{tag:'ертегі арқылы шахмат пен математика',navMap:'Карта',navTumar:'Тұмарлар',navTeach:'Ересектерге',
  mapTitle:'Тайбурылдың жолы',mapLead:'Жолда {N_LES} ауыл бар. Әрқайсысында сабақ пен тұмар күтіп тұр.',
  done:'өтті',now:'келесі',open:'',progress:(d,n)=>`Өтті: ${d}/${n}`,go:'Жолды жалғастыру',again:'Қайта өту',
  lessonOf:(i,n)=>`Сабақ ${i}/${n}`,says:'Қобыланды айтады',taskH:'Тапсырма',toMap:'← Карта',next:'Келесі сабақ →',
  restart:'Қайта бастау',hints:'Көмек',openStory:'Ертегіні ашу',storyDone:'Ертегіні оқыдық',
  miss:'Тағы бір рет байқап көр',blocked:'Ол жаққа болмайды: қара тура қарап тұр. Тағы бір рет байқап көр',here:'Басқа шаршыны таңда',
  hooray:'Алақай!',gotT:n=>`Сен «${n}» тұмарын алдың`,toMapBtn:'Картаға',nextBtn:'Келесі сабақ',
  tumTitle:'Менің тұмарларым',tumLead:'Тұмар — үшбұрышты бойтұмар. Бұрын оны балалардың киіміне тігіп, алыс жолға шыққанға берген. Мұнда әр өткен сабақ үшін тұмар беріледі.',locked:'алда',got:'алынды',
  tTitle:'Тәрбиеші кабинеті',tTabs:['Бағдарлама','Пилот'],
  progLead:'15 минуттық {N_LES} сабақ. Әр сабақ бірдей құрылады, балалар ырғаққа тез үйренеді. Ертегі фигураларды есте сақтауға көмектеседі, ал атаулары әрқашан нағыз шахматтық.',
  flow:[['3','мин','Қобыланды жаңа фигура туралы айтады'],['3','мин','Сергіту сәті: фигура сияқты қозғаламыз'],['7','мин','Тақтадағы тапсырма, балалар кезекпен шығады'],['2','мин','Тайбурылдың сұрағы және «рахмет»']],
  goalL:'Мақсаты:',physL:'Сергіту сәті:',
  pilT:'Пилот: 2 апта тегін',pilLead:'3 балабақша немесе орталық аламыз. Смарт-тақтада немесе проекторлы ноутбукта браузер арқылы жұмыс істейді, орнатудың қажеті жоқ.',
  pilBoxes:[
   ['Сіз не аласыз',['Аптасына 4 рет, 15 минуттан {N_LES} сабақ','Әр сабаққа дайын жоспар мен сергіту сәті','Ертегі мен сабақтар қазақ және орыс тілінде','Пилот соңында топ бойынша есеп']],
   ['Біз не сұраймыз',['Сабақтарды кесте бойынша өткізу','Соңында тәрбиешімен 15 минуттық әңгіме','Ұнаса, пікір қалдыру']],
   ['Нәтижені қалай білеміз',['Балалар өздері тағы сабақ сұрайды','Тәрбиеші сабақты біздің көмегімізсіз өткізеді','Топтың 70%-ы сабақты соңына дейін өтеді']]],
  pilNote:'Балалардың аты-жөні мен суретін жинамаймыз. Пилоттан кейінгі бағаны кездесуде бірге талқылаймыз.',places:'пилотқа орын',
  reset:'Прогрессті тазалау',resetDone:'Прогресс тазаланды',
  foot:'Тайбурыл · taiburyl.com'}
};

/* ================= state ================= */
let view='map', cur=0, tTab=0, hints=true, prog={done:[]};
try{const s=localStorage.getItem('tb-lang');if(s==='kz'||s==='ru')L=s;}catch(e){}
const loadProg=()=>{prog={done:[]};try{const p=JSON.parse(LS.getItem('tb-prog')||'null');if(p&&Array.isArray(p.done)){const ok=new Set(LESSONS.map(l=>l.id));prog={done:[...new Set(p.done.filter(x=>typeof x==='string'&&ok.has(x)))]};}}catch(e){}};RELOAD.push(loadProg);loadProg();
try{const h=localStorage.getItem('tb-hints');if(h==='0')hints=false;}catch(e){}
const h0=(location.hash||'').slice(1);{const mL=/^lesson-(\d+)$/.exec(h0);if(mL){const li=+mL[1]-1;if(li>=0&&li<LESSONS.length){view='lesson';cur=li;}}}if(h0==='teacher')view='teacher';else if(h0==='tumar')view='tumar';else if(h0==='trial')view='trials';else if(h0==='aldar')view='aldar';
const save=()=>{touchStreak();try{LS.setItem('tb-prog',JSON.stringify(prog));}catch(e){}};
const isDone=i=>prog.done.includes(LESSONS[i].id);
const nextIdx=()=>{const i=LESSONS.findIndex((_,k)=>!isDone(k));return i<0?null:i;};
/* аулы открываются по очереди: аул открыт, если пройден предыдущий. Тот, у кого уже есть пройденные аулы, ничего не теряет:
   открыто всё до последнего пройденного аула плюс один следующий. «Открыть все аулы» в кабинете воспитателя снимает порядок. */
let openAll=false;try{openAll=localStorage.getItem('tb-openall')==='1';}catch(e){}
const maxDone=()=>{let m=-1;LESSONS.forEach((l,i)=>{if(prog.done.includes(l.id))m=i;});return m;};
/* последовательное открытие: открыты пройденные аулы и текущий (первый непройденный); «Открыть все аулы» из кабинета работает только там, где доступны взрослые экраны (Preview, localhost) */
const openAllOn=()=>openAll&&!!(window.TBAuth&&TBAuth.entryVisible&&TBAuth.entryVisible());
/* аулы, которые группа прошла в режиме класса (classOpen: id уроков), открыты у детей этой группы; в режиме класса открыт выбранный учителем аул */
const classOpen=new Set();
const isGated=i=>!openAllOn()&&!(isDone(i)||i===nextIdx()||classOpen.has(LESSONS[i].id));
const canOpen=i=>i>=0&&i<LESSONS.length&&!isGated(i);
/* значки вместо эмодзи (единый стиль сайта) */
const _ic=(d,x)=>`<svg class="ic" viewBox="0 0 24 24" width="1.1em" height="1.1em" aria-hidden="true" ${x||'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"'}>${d}</svg>`;
const IC_PLAY=_ic('<path d="M7 4.5v15l12-7.5z"/>','fill="currentColor"');
const IC_BULB=_ic('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>');
const IC_FACE={joy:_ic('<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5q3.5 3.5 7 0M9 9.5v.5M15 9.5v.5"/>'),sad:_ic('<circle cx="12" cy="12" r="9"/><path d="M8.5 16q3.5-3 7 0M9 9.5v.5M15 9.5v.5"/>'),ang:_ic('<circle cx="12" cy="12" r="9"/><path d="M8.5 16h7M7.5 8.5l3 1.5M16.5 8.5l-3 1.5"/>')};
const $=id=>document.getElementById(id);
const app=$('app');
const t=()=>T[L];
const nm=i=>LESSONS[i].name[L];

const mini=`<g transform="translate(55,82)">${horse(TAI)}</g>`;
window.TB_HORSE_MINI=mini;   /* мультяшный конь — только для детской карты (орда); в шапке знак v2 */
const ICONS={
 map:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14 M15 6v14" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`,
 tumar:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 L21 18 H3 Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9 l2.5 3 -2.5 3 -2.5 -3z" fill="currentColor"/><path d="M8 18v3 M12 18v3 M16 18v3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
 trial:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 20h12 M8 20v-3h8v3 M9 17l1-6 M15 17l-1-6 M8 11h8 M10 11V7.5a2 2 0 0 1 4 0V11 M12 5.5V3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
 teach:`<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 20h8 M12 16v4 M7 12l3-3 3 2 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
};

function medal(n){
  return `<svg class="medal" viewBox="-30 -30 60 60" aria-hidden="true">${[...Array(8)].map((_,i)=>`<path d="M0,-29 L5,-21 L0,-15 L-5,-21 Z" transform="rotate(${i*45})" fill="#D9A53A" stroke="#2A1E1A" stroke-width="1"/>`).join('')}
  <circle r="21" fill="#8C2A22" stroke="#D9A53A" stroke-width="2.5"/><circle r="16.5" fill="none" stroke="#D9A53A" stroke-width="1" stroke-dasharray="2 2.6"/>
  <text y="7.5" text-anchor="middle" font-family="'Yeseva One', Georgia, serif" font-size="20" fill="#FBF3E0">${n}</text></svg>`;
}
function tumarSVG(i,got){
  const k=LESSONS[i].kind;
  const fill=got?C.red:'#D9CBAE', edge=got?C.gold:'#B9A887', inner=got?C.cream:'#EFE5CF';
  return `<svg viewBox="-70 -78 140 160" aria-hidden="true">
  <path d="M-30,-58 Q0,-90 30,-58" fill="none" stroke="${got?C.ink:'#B9A887'}" stroke-width="3"/>
  <path d="M0,-62 L58,36 L-58,36 Z" fill="${fill}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M0,-48 L46,30 L-46,30 Z" fill="none" stroke="${edge}" stroke-width="2.5" stroke-dasharray="${got?'5 4':'0'}"/>
  <path d="M0,-34 L33,22 L-33,22 Z" fill="${inner}" stroke="${C.ink}" stroke-width="2"/>
  ${[-40,-20,0,20,40].map(x=>`<path d="M${x},36 L${x},58" stroke="${got?C.ink:'#B9A887'}" stroke-width="2"/><circle cx="${x}" cy="62" r="4.5" fill="${got?C.gold:'#D9CBAE'}" stroke="${got?C.ink:'#B9A887'}" stroke-width="1.6"/>`).join('')}
  ${horn(-36,26,.7,edge,0)}${horn(36,26,.7,edge,0)}
  <g opacity="${got?1:.35}">${art(k,0,19,k==='story'||k==='board'?.46:k==='knight'?.42:k==='queen'?.25:k==='rook'?.34:.3)}</g>
  ${got?'':`<text x="0" y="-2" text-anchor="middle" font-family="'Yeseva One', Georgia, serif" font-size="28" fill="#9C8B6B">?</text>`}
  </svg>`;
}

/* ================= views ================= */
function render(){
  clearTimers();
  const T_=t();
  document.documentElement.lang=L==='kz'?'kk':'ru';
  $('foot').textContent=T_.foot;
  if(window.TBAuth&&!TBAuth.entryVisible()&&['adult','group','parent','teacher'].includes(view))view='map';
  if(view==='lesson'&&isGated(cur)){view='map';setTimeout(()=>TBR.sayGate(null),350);}
  if(view==='home')view='map';
  /* трек «Ойнай аламын»: карта, сказки и тұмары скрыты, остаются тренажёр и игра */
  if(track()==='puzzles'&&!(trackForced?PT_VIEWS_GROUP:PT_VIEWS).includes(view)&&!document.documentElement.classList.contains('classmode'))view='ptrain';
  if(view==='korkyt'){view='tales';TBR.setTab(0);}
  if(view==='legends'){view='tales';TBR.setTab(legSet+1);}
  if(ALDAR_VIEWS.includes(view))setMode('aldar');else if(!['intro','path','tales','korkyt','ktale','tasks','parent','adult','group','space','ptrain'].includes(view))setMode('chess');
  document.documentElement.dataset.view=view;
  TBR.prepare(view);
  ({intro:TBR.renderIntro,map:TBR.renderMap,path:TBR.renderPath,tales:TBR.renderTales,lesson:renderLesson,tumar:renderTumar,trials:renderTrials,aldar:renderAldar,
    legend:renderLegend,amap:renderAmap,alesson:renderAlesson,ktale:renderKtale,tasks:renderTasks,parent:renderParent,play:renderPlay,adult:()=>TBAuth.render(app),group:()=>TBAuth.render(app),space:()=>TBSpace.render(),ptrain:()=>TBTrainer.render()}[view]||renderTeacher)();
}

/* ---------- map ---------- */
const STOPS=[[70,398],[180,362],[295,396],[410,360],[525,394],[640,360],[735,285],[625,235],[510,268],[395,232],[280,266],[180,236]];
const TOP_ROW=6; /* с этого номера дорога идёт по верхнему ряду справа налево */
function roadPath(p){
  let d=`M${p[0][0]},${p[0][1]}`;
  for(let i=0;i<p.length-1;i++){
    const p0=p[i-1]||p[i],p1=p[i],p2=p[i+1],p3=p[i+2]||p2;
    const c1=[p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6],c2=[p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6];
    d+=` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1]}`;
  }
  return d;
}
/* два разных замка. Замок прогресса: шлагбаум на дороге, серый, снимается, когда пройден предыдущий аул.
   Платный замок (isPaid, пока выключен AUL_LOCK): золотой навесной замок с монетой. Формы и цвета не совпадают. */
const gateIcon=(x,y)=>`<g class="gate" pointer-events="none"><rect x="${x-25}" y="${y-13}" width="6" height="26" rx="2" fill="#8E8A84" ${SW(2)}/><rect x="${x+19}" y="${y-13}" width="6" height="26" rx="2" fill="#8E8A84" ${SW(2)}/>
  <rect x="${x-22}" y="${y-5}" width="44" height="10" rx="3" fill="#EFEBE2" ${SW(2.2)}/><path d="M${x-14},${y+5} l7,-10 M${x-4},${y+5} l7,-10 M${x+6},${y+5} l7,-10" stroke="#8E8A84" stroke-width="3.4" stroke-linecap="round"/></g>`;
const paidLockIcon=(x,y)=>`<g class="plock" pointer-events="none"><path d="M${x-7},${y-4} v-6 a7,7 0 0 1 14,0 v6" fill="none" ${SW(3)}/><rect x="${x-11}" y="${y-4}" width="22" height="17" rx="4" fill="${C.goldL}" ${SW(2.4)}/>
  <circle cx="${x}" cy="${y+4.5}" r="3.6" fill="${C.gold}" ${SW(1.6)}/></g>`;
/* opt.lit — номер аула, который сейчас «зажигается» (рисуется закрытым, пока не скажут иначе); opt.noHorse — без Тайбурыла */
function mapSVG(opt){
  opt=opt||{};
  const nx=nextIdx();
  let s=`<rect width="800" height="450" fill="url(#skday)"/>`+sun(712,62,22)+cloud(150,58,.6)+cloud(470,46,.5)+birds([[300,70,.7],[330,58,.6]])
   +mountains(-58)
   +`<path d="M0,190 C160,170 330,200 480,182 C620,166 720,186 800,176 L800,450 L0,450 Z" fill="url(#steppe)"/>
     <path d="M0,300 C200,284 400,316 600,292 C700,282 760,290 800,286" fill="none" stroke="#FFF6DC" stroke-opacity=".25" stroke-width="3"/>
     <path d="M0,420 C200,404 420,436 800,410" fill="none" stroke="#FFF6DC" stroke-opacity=".2" stroke-width="3"/>`;
  s+=yurt(60,318,.42,false)+yurt(135,300,.36,false)+yurt(112,226,.34,true)+yurt(52,214,.28,true);
  [[300,300],[460,300],[600,312],[760,420],[180,430],[470,440],[740,300],[640,200],[120,250]].forEach(p=>s+=grass(p[0],p[1]));
  s+=flowers([[300,440,0,.7],[620,438,1,.7],[760,330,0,.7],[455,265,1,.6]]);
  const rd=roadPath(STOPS);
  s+=`<path d="${rd}" fill="none" stroke="${C.ink}" stroke-width="30" stroke-linecap="round"/>
      <path d="${rd}" fill="none" stroke="#EBD6A6" stroke-width="25" stroke-linecap="round"/>
      <path d="${rd}" fill="none" stroke="#C9A867" stroke-width="3" stroke-dasharray="2 12" stroke-linecap="round"/>`;
  STOPS.forEach((p,i)=>{
    const d=isDone(i), k=LESSONS[i].kind;
    const gated=opt.lockedIdx===i||(opt.lockedIdx==null&&isGated(i)), paid=isLocked(LESSONS[i]);
    const now=!gated&&!d&&i===nx;
    const sc=k==='story'||k==='board'?.36:k==='knight'?.4:k==='queen'?.21:k==='rook'?.3:.27;
    s+=`<g class="stop${gated?' gated':''}${d?' done':''}${now?' now':''}${opt.glow===i?' glow':''}" data-i="${i}" tabindex="0" role="button" aria-label="${i+1}. ${nm(i)}${d?', '+t().done:gated?', '+t().gatedL:now?', '+t().now:''}"${gated?' aria-disabled="true"':''}>
      <circle cx="${p[0]}" cy="${p[1]}" r="60" fill="transparent"/>
      ${now?`<circle class="pulse" cx="${p[0]}" cy="${p[1]}" r="44" fill="none" stroke="${C.teal}" stroke-width="5" stroke-dasharray="9 6"/>`:''}
      <circle cx="${p[0]+2}" cy="${p[1]+4}" r="34" fill="${C.ink}" opacity=".25"/>
      ${opt.glow===i?`<circle class="ignite" cx="${p[0]}" cy="${p[1]}" r="40" fill="${C.goldL}" opacity=".0"/>`:''}
      <circle class="disc" cx="${p[0]}" cy="${p[1]}" r="34" fill="${d?C.goldL:gated?'#CFCBC4':C.cream}" ${SW(3)}/>
      <circle cx="${p[0]}" cy="${p[1]}" r="28" fill="none" stroke="${d?C.red:gated?'#A8A39B':C.gold}" stroke-width="2" stroke-dasharray="3 3.5"/>
      <g opacity="${gated?.32:1}"${gated?' style="filter:grayscale(1)"':''}>${art(k,p[0],p[1]+(k==='story'||k==='board'?14:22),sc)}</g>
      ${gated?gateIcon(p[0],p[1]+2):''}${paid&&!gated?paidLockIcon(p[0]+22,p[1]+22):''}
      <circle cx="${p[0]-23}" cy="${p[1]-23}" r="12" fill="${d?C.teal:gated?'#8E8A84':C.red}" ${SW(2)}/>
      <text x="${p[0]-23}" y="${p[1]-18.5}" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="13" fill="#fff">${i+1}</text>
      ${d?`<polygon points="${starPts(p[0]+24,p[1]-22,11,5)}" fill="${C.goldL}" ${SW(1.8)}/>`:''}
    </g>`;
  });
  if(opt.noHorse){/* без Тайбурыла: его рисует анимация */}
  else if(nx!=null){const p=STOPS[nx];s+=`<g pointer-events="none">${G(p[0]+58,p[1]+8,.5,horse(TAI,rider()),nx>=TOP_ROW)}</g>`;}
  else {const p=STOPS[STOPS.length-1];s+=`<g pointer-events="none">${G(p[0]-70,p[1]+10,.5,horse(TAI,rider()))}</g>`;}
  return svg(s,t().mapTitle);
}
function renderMap(){
  const T_=t(),n=LESSONS.length,d=prog.done.length,nx=nextIdx();
  app.innerHTML=`<div class="mapwrap"><div class="scene" id="mapScene">${mapSVG()}</div>
   <aside class="side paper">
     <h1>${T_.mapTitle}</h1>
     <p class="tale" style="margin:0">${T_.mapLead}</p>
     <div class="prog"><div class="bar"><span style="width:${d/n*100}%"></span></div><b style="font-variant-numeric:tabular-nums">${d}/${n}</b></div>
     <button type="button" class="pathlink" id="pathLink">${T_.pathMini(RANKS[rankIdx(path)][1],path)}</button>
     <ol class="lessons">${LESSONS.map((l,i)=>{const dn=isDone(i),gt=isGated(i),now=!gt&&i===nx;
       return `<li><button type="button" data-i="${i}" class="${dn?'done':gt?'gated':now?'now':''}"${gt?' aria-disabled="true"':''}><span class="n">${i+1}</span>${nm(i)}<span class="st">${dn?T_.done:gt?T_.gatedL:now?T_.now:''}</span></button></li>`;}).join('')}</ol>
     <div class="row" style="margin-top:auto"><button type="button" class="btn btn-red" id="goNext">${nx==null?T_.again:T_.go} →</button></div>
   </aside></div>`;
  const open=e=>{const g=e.target.closest('[data-i]');if(g)openLesson(+g.dataset.i);};
  $('mapScene').onclick=open;
  $('mapScene').onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.closest('.stop')){e.preventDefault();open(e);}};
  app.querySelector('.lessons').onclick=open;
  $('goNext').onclick=()=>openLesson(nx==null?0:nx);
  $('pathLink').onclick=()=>{view='tumar';render();};
}
function openLesson(i){if(isLocked(LESSONS[i]))return;
  if(isGated(i)){TBR.sayGate(null);return;}view='lesson';cur=i;lstep=0;spage=0;lph=0;au=null;render();window.scrollTo({top:0,behavior:RM?'auto':'smooth'});}

/* ---------- lesson ---------- */
const BX=376,BY=30,BS=390;
let G_=null;
function lessonSVG(Ls){
  const T_=t(),k=Ls.kind;
  let s=land()+cloud(120,70,.6);
  if(k==='story'){
    s+=sun(670,92)+cloud(445,70,.7)+yurt(92,338,.6,false)+yurt(176,354,.72,false)+yurt(632,350,.72,true)+yurt(716,336,.6,true)
     +G(400,430,2.45,horse(TAI,rider()))+flowers([[70,428],[110,436,1],[690,430],[728,438,1]]);
    return svg(s,Ls.name[L]);
  }
  const n=Ls.n,c=BS/n;
  const big={rook:1.6,bishop:1.38,queen:1.22,king:1.42,knight:2.1,pawn:1.4,safe:1.42,check:1.42}[k];
  s+=`<g id="hero">${art(k,k==='knight'?186:190,430,big)}</g>`+bubble(28,40,Ls.name[L],60)+flowers([[60,438],[318,434,1,.8]]);
  s+=boardRect(BX,BY,BS);
  for(let r=0;r<n;r++)for(let cc=0;cc<n;cc++) s+=`<rect class="gc" data-c="${cc}" data-r="${r}" x="${BX+cc*c}" y="${BY+r*c}" width="${c}" height="${c}" fill="${(r+cc)%2?'#B8783E':'#F1DDAF'}"/>`;
  s+=`<g id="bl"></g><g id="tg"></g><g id="en"></g><g id="ob"></g><g id="st"></g><g id="pc"></g><g id="fx"></g>`;
  return svg(s,Ls.name[L],'366 20 420 420');
}
Object.assign(T.ru,{
  stepNames:['Знакомство','Физминутка','Задание'],toPhys:'Дальше: физминутка →',toTask:'Сделали! К заданию →',
  physH:'Физминутка',physSub:'Встаём все вместе',physStart:'Начать · 30 секунд',physAgain:'Ещё раз',physEnd:'Молодцы!',
  closeTale:'✕ Закрыть сказку',storyPage:(i,n)=>`Сказка · ${i} из ${n}`,prev:'← Назад',nextP:'Дальше →',asks:'Тайбурыл спрашивает',ans:'Показать ответ',
  count:'Посчитать клетки',recount:'Посчитать ещё раз',cells:'Клеток',nums:['Один','Два','Три','Четыре','Пять','Шесть','Семь','Восемь'],
  sbHint:'Нажимай на сарбазов по одному и считай вслух.',sbDone:'Восемь сарбазов. Всё верно!',
  tumQ:'Что такое тұмар?',tumA:'Тұмар — казахский оберег-треугольник. Мамы зашивали его в одежду детям, а батырам давали в дальнюю дорогу. Здесь тұмар — награда за урок вместо оценки.',
  tumWhy:'Всего тұмаров: {N_LES}. Сколько уже у тебя?'
});
Object.assign(T.kz,{
  stepNames:['Танысу','Сергіту сәті','Тапсырма'],toPhys:'Әрі қарай: сергіту сәті →',toTask:'Жасадық! Тапсырмаға →',
  physH:'Сергіту сәті',physSub:'Бәріміз бірге тұрамыз',physStart:'Бастау · 30 секунд',physAgain:'Тағы бір рет',physEnd:'Жарайсыңдар!',
  closeTale:'✕ Ертегіні жабу',storyPage:(i,n)=>`Ертегі · ${i}/${n}`,prev:'← Артқа',nextP:'Әрі қарай →',asks:'Тайбурыл сұрайды',ans:'Жауабын көру',
  count:'Шаршыларды санау',recount:'Қайта санау',cells:'Шаршы',nums:['Бір','Екі','Үш','Төрт','Бес','Алты','Жеті','Сегіз'],
  sbHint:'Сарбаздарды бір-бірлеп басып, дауыстап сана.',sbDone:'Сегіз сарбаз. Дұп-дұрыс!',
  tumQ:'Тұмар деген не?',tumA:'Тұмар — үшбұрышты қазақ бойтұмары. Аналар оны балаларының киіміне тігіп, батырларға алыс жолға берген. Мұнда тұмар — бағаның орнына сабақ үшін берілетін сыйлық.',
  tumWhy:'Барлығы {N_LES} тұмар. Сенде қаншасы бар?'
});
let lstep=0, spage=0, lph=0;
const PHYS_SEC=30;
function physHTML(text){
  const T_=t();
  return `<div class="phys"><div class="phys-top">
    <svg viewBox="0 0 58 58" aria-hidden="true"><circle cx="29" cy="29" r="24" fill="#fff" stroke="#E6D3AC" stroke-width="6"/>
    <circle id="ringFg" cx="29" cy="29" r="24" fill="none" stroke="${C.teal}" stroke-width="6" stroke-linecap="round" stroke-dasharray="150.8" stroke-dashoffset="0" transform="rotate(-90 29 29)"/>
    <text id="ringT" x="29" y="35" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="17" fill="${C.ink}">${PHYS_SEC}</text></svg>
    <div><span>${T_.physSub}</span><b>${T_.physH}</b></div></div>
    ${coachHTML()}<p>${text}</p>
    <div class="row"><button type="button" class="btn btn-gold btn-sm" id="physGo">${IC_PLAY} ${T_.physStart}</button><span class="say" id="physMsg"></span></div></div>`;
}
function wirePhys(){
  const go=$('physGo');if(!go)return;
  go.onclick=()=>{
    clearTimers();
    let left=PHYS_SEC;const fg=$('ringFg'),tx=$('ringT');
    go.disabled=true;$('physMsg').textContent='';
    const hero=$('hero');if(hero)hero.classList.add('hop');
    const tick=()=>{
      if(!$('ringFg'))return clearTimers();
      fg.setAttribute('stroke-dashoffset',(150.8*(1-left/PHYS_SEC)).toFixed(1));tx.textContent=left;
      if(left<=0){clearTimers();go.disabled=false;go.textContent='↺ '+t().physAgain;$('physMsg').textContent=t().physEnd;if(hero)hero.classList.remove('hop');return;}
      left--;
    };
    tick();timers.push(setInterval(tick,1000));
  };
}
function renderLesson(){
  const Ls=LESSONS[cur];
  if(Ls.kind==='story')return renderStory();
  if(AULS[Ls.id])return renderAul();
  app.innerHTML=`<div class="spread"><div class="scene" id="scene">${lessonSVG(Ls)}</div><section class="page paper" id="lpage" aria-live="polite"></section></div>`;
  startGame(Ls);
  fillPage();
  enableDrag($('scene').querySelector('svg'),{
    pick:(c,r)=>lstep===2&&G_&&!G_.over&&!G_.P.quiz&&G_.pos&&G_.pos[0]===c&&G_.pos[1]===r?legal():null,
    el:()=>$('pc').querySelector('.pcg'),
    click:(c,r)=>onCell({target:$('scene').querySelector(`.gc[data-c="${c}"][data-r="${r}"]`)}),
    drop:(c,r)=>{const pc=$('pc');pc.style.transition='none';onCell({target:$('scene').querySelector(`.gc[data-c="${c}"][data-r="${r}"]`)});pc.getBoundingClientRect();pc.style.transition='';},
    reject:(c,r)=>onCell({target:$('scene').querySelector(`.gc[data-c="${c}"][data-r="${r}"]`)})});
  $('scene').querySelector('svg').addEventListener('click',onCell);
}
function setStep(s){clearTimers();lstep=s;const h=$('hero');if(h)h.classList.remove('hop');fillPage();drawGame();}
function fillPage(){
  const T_=t(),Ls=LESSONS[cur],n=LESSONS.length;
  let body='';
  if(lstep===0){
    body=`<div class="who">${T_.says}</div><div class="tale">${Ls.intro[L].map(p=>`<p>${p}</p>`).join('')}</div>
      <div class="row"><button type="button" class="btn btn-red" data-go="1">${T_.toPhys}</button></div>`;
  } else if(lstep===1){
    body=physHTML(PHYS[Ls.kind][L])+`<div class="row"><button type="button" class="btn btn-red" data-go="2">${T_.toTask}</button></div>`;
  } else {
    const P=G_.P;
    body=`<div class="task"><svg viewBox="0 0 104 86" aria-hidden="true">${mini}</svg><div><b>${T_.taskH}${P.lab?` · ${P.lab[L]}`:''}</b><span class="t">${(P.task||Ls.task)[L]}</span>${P.quiz?'':'<div class="stars" id="starRow"></div>'}</div></div>
      ${Ls.phases?`<div class="phases">${Ls.phases.map((x,i)=>`<span class="${i<lph?'ok':i===lph?'on':''}">${x.lab[L]}</span>`).join('')}</div>`:''}
      ${P.quiz?`<div class="opts" id="qOpts">${P.opts[L].map((o,i)=>`<button type="button" class="btn${G_.qok&&i===P.a?' ok':''}" data-q="${i}">${o}</button>`).join('')}</div>`:''}
      <div class="msg" id="msg">${P.quiz&&G_.qok?T_.right:''}</div>
      ${P.quiz&&G_.qok?`<p class="lead">${P.ex[L]}</p><div class="row"><button type="button" class="btn btn-red" id="qDone">${T_.takeTumar} →</button></div>`:''}
      <div class="row"><button type="button" class="btn btn-sm" id="restart">↺ ${T_.restart}</button>
      <button type="button" class="toggle" id="hintT" aria-pressed="${hints}"><i></i>${T_.hints}</button></div>`;
  }
  $('lpage').innerHTML=`<div class="head">${medal(cur+1)}<div class="meta">${T_.lessonOf(cur+1,n)}</div></div>
     <h1>${Ls.name[L]}</h1>
     ${INTL[Ls.kind]?`<p class="realname">${T_.realL} <b lang="en">${INTL[Ls.kind]}</b></p>`:''}
     <ol class="steps">${T_.stepNames.map((x,i)=>`<li><button type="button" data-go="${i}" class="${i<lstep?'ok':''}" ${i===lstep?'aria-current="step"':''}><i>${i<lstep?'✓':i+1}</i>${x}</button></li>`).join('')}</ol>
     ${body}
     <nav class="pager"><button type="button" class="btn" id="toMap">${T_.toMap}</button>
       ${cur<n-1&&canOpen(cur+1)?`<button type="button" class="btn" id="nextL">${T_.next}</button>`:''}</nav>`;
  $('lpage').onclick=e=>{const b=e.target.closest('[data-go]');if(b)setStep(+b.dataset.go);};
  $('toMap').onclick=()=>{view='map';render();};
  if($('nextL'))$('nextL').onclick=()=>openLesson(cur+1);
  if(lstep===1)wirePhys();
  if(lstep===2){
    $('restart').onclick=()=>{startGame(Ls);fillPage();};
    if($('qOpts'))$('qOpts').onclick=e=>{const b=e.target.closest('[data-q]');if(!b||G_.qok)return;
      if(+b.dataset.q===G_.P.a){G_.qok=true;fillPage();}
      else{const m=$('msg');m.textContent=G_.P.wrong[L];m.classList.remove('shake');void m.offsetWidth;m.classList.add('shake');}};
    if($('qDone'))$('qDone').onclick=()=>{G_.over=true;complete(cur);};
    $('hintT').onclick=()=>{hints=!hints;try{localStorage.setItem('tb-hints',hints?'1':'0');}catch(e){}$('hintT').setAttribute('aria-pressed',hints);drawGame();};
    drawGame();
  }
}

/* ---------- story view ---------- */
function renderStory(){
  clearTimers();
  const T_=t(),p=SP[spage],N=SP.length,last=spage===N-1;
  const q=p.q[L];
  app.innerHTML=`<div class="spread"><div class="scene" id="scene">${p.scene()}</div>
   <section class="page paper" aria-live="polite">
     <div class="head">${medal(cur+1)}<div class="meta">${T_.storyPage(spage+1,N)}</div><button type="button" class="btn btn-sm closeX" id="closeS">${T_.closeTale}</button></div>
     ${p.title?`<h1>${p.title[L]}</h1><p class="sub">${p.sub[L]}</p>`:''}
     <div class="tale">${p.tale[L].map(x=>`<p>${x}</p>`).join('')}</div>
     <div class="row" id="act"></div>
     <div class="ask"><svg viewBox="0 0 104 86" aria-hidden="true">${mini}</svg><div><b>${T_.asks}</b><span class="qtext">${q[0]}</span><br><button type="button" class="reveal" id="rev">${T_.ans}</button><span class="ans" id="ansT" hidden>${q[1]}</span></div></div>
     ${last?physHTML(PHYS.story[L])+`<div class="row"><button type="button" class="btn btn-red" id="storyDone">${T_.storyDone} ✓</button></div>`:''}
     <nav class="pager"><button type="button" class="btn" id="sPrev" ${spage===0?'disabled':''}>${T_.prev}</button>
       <div class="dots">${SP.map((_,i)=>`<button type="button" class="dot" aria-label="${i+1}" ${i===spage?'aria-current="true"':''} data-p="${i}"></button>`).join('')}</div>
       ${last?'':`<button type="button" class="btn btn-red" id="sNext">${T_.nextP}</button>`}</nav>
   </section></div>`;
  if(!$('act').innerHTML)$('act').hidden=true;
  $('closeS').onclick=()=>{view='map';render();};
  $('rev').onclick=()=>{$('ansT').hidden=false;$('rev').hidden=true;};
  $('sPrev').onclick=()=>{if(spage>0){spage--;renderStory();}};
  if($('sNext'))$('sNext').onclick=()=>{spage++;renderStory();};
  app.querySelector('.dots').onclick=e=>{const b=e.target.closest('[data-p]');if(b){spage=+b.dataset.p;renderStory();}};
  if(last){wirePhys();$('storyDone').onclick=()=>{clearTimers();complete(LESSONS.findIndex(l=>l.kind==='story'));};}
  if(p.mount==='count')mountCount();
  if(p.mount==='sarbaz')mountSarbaz();
}
function mountCount(){
  const T_=t(),act=$('act');act.hidden=false;
  act.innerHTML=`<button type="button" class="btn btn-gold btn-sm" id="cntBtn">${T_.count}</button><span class="tally" id="tally"></span>`;
  $('cntBtn').onclick=()=>{
    clearTimers();
    for(let i=0;i<64;i++){const r=$('q'+i);r.setAttribute('fill',r.dataset.l==='1'?'#F1DDAF':'#B8783E');$('qn'+i).setAttribute('opacity','0');}
    $('bigN').setAttribute('opacity','0');$('cntBtn').disabled=true;
    const step=RM?0:55;
    for(let i=0;i<64;i++){
      timers.push(setTimeout(()=>{
        const r=$('q'+i);if(!r)return;
        r.setAttribute('fill',r.dataset.l==='1'?'#A6DDD3':'#3E9488');
        $('qn'+i).setAttribute('opacity','1');$('tally').textContent=`${T_.cells}: ${i+1}`;
        if(i===63){$('bigN').setAttribute('opacity','1');$('cntBtn').disabled=false;$('cntBtn').textContent=T_.recount;}
      },i*step));
    }
  };
}
function mountSarbaz(){
  const T_=t(),act=$('act');let n=0;act.hidden=false;
  act.innerHTML=`<span class="say" id="say">${T_.sbHint}</span>`;
  $('scene').querySelector('svg').addEventListener('click',e=>{
    const g=e.target.closest('.sb');if(!g||g.dataset.done)return;
    g.dataset.done='1';n++;
    const b=g.querySelector('.badge');b.querySelector('.bn').textContent=n;b.classList.add('on');
    $('say').textContent=n<8?`${T_.nums[n-1]}!`:`${T_.nums[7]}! ${T_.sbDone}`;
  });
}
document.addEventListener('keydown',e=>{
  if(view!=='lesson'||LESSONS[cur].kind!=='story'||!$('ov').hidden)return;
  if(e.key==='ArrowRight'&&spage<SP.length-1){spage++;renderStory();}
  if(e.key==='ArrowLeft'&&spage>0){spage--;renderStory();}
});
const DIRS={rook:[[1,0],[-1,0],[0,1],[0,-1]],bishop:[[1,1],[1,-1],[-1,1],[-1,-1]]};
DIRS.queen=DIRS.rook.concat(DIRS.bishop);
const KING=DIRS.queen, KN=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
function startGame(Ls){
  const P=Ls.phases?Ls.phases[lph]:Ls,n=Ls.n;
  const blocked=new Set();
  if(P.enemy){const [ec,er]=P.enemy;for(let i=0;i<n;i++){blocked.add(i+','+er);blocked.add(ec+','+i);}}
  G_={Ls,P,n,c:BS/n,kind:P.kind||Ls.kind,pos:P.start?P.start.slice():null,stars:(P.stars||[]).map(x=>x.slice()),
      total:P.any?1:(P.stars||[]).length,blocked,walls:(P.walls||[]).map(w=>Object.assign({},w)),foes:(P.foes||[]).map(f=>f.slice()),
      enemyOn:!!P.enemy,promoted:false,qok:false,over:false};
  redrawBoard();
  if($('msg'))$('msg').textContent='';
  $('fx').innerHTML='';
  drawGame();
}
/* фигуры на доске урока: своя фигура, чёрная башня, стоящие фигуры, красные клетки */
function redrawBoard(){
  const P=G_.P,c=G_.c,k=G_.kind==='safe'?'king':G_.kind;
  const pc=$('pc');
  if(!G_.pos)pc.innerHTML='';
  else{const kk=G_.promoted?(G_.promoKind||'queen'):k;pc.innerHTML=cellPiece(PIECE[kk].art(),'L'+kk,-c/2,-(c-6),c);}
  if(G_.enemyOn)$('en').innerHTML=cellPiece(tower(true),'Eb',BX+P.enemy[0]*c,BY+P.enemy[1]*c,c);else $('en').innerHTML='';
  const marks=P.marks?P.marks.map(m=>m.join(',')):(G_.enemyOn?[...G_.blocked].filter(key=>key!==P.enemy.join(',')):[]);
  $('bl').innerHTML=marks.map(key=>{const [cc,r]=key.split(',').map(Number);const x=BX+cc*c,y=BY+r*c;
    return `<rect x="${x+3}" y="${y+3}" width="${c-6}" height="${c-6}" rx="6" fill="#E0584A" fill-opacity=".38" stroke="${C.red}" stroke-width="2.5"/><path d="M${x+c/2-8},${y+c/2-8} l16,16 M${x+c/2+8},${y+c/2-8} l-16,16" stroke="${C.red}" stroke-width="4" stroke-linecap="round"/>`;}).join('');
  const one=(t,w,cc,r)=>{const x=BX+cc*c,y=BY+r*c;
    if(t==='K')return cellPiece(person(w?KHAN_W:KHAN_B),'K'+(w?'w':'b'),x,y,c);
    if(t==='R')return cellPiece(tower(!w),'R'+(w?'w':'b'),x,y,c);
    return cellPiece(`<g transform="translate(-4,0)">${person(as(w?WHITE:BLACK,{kind:'sarbaz'}))}</g>`,'P'+(w?'w':'b'),x,y,c);};
  $('ob').innerHTML=G_.walls.map(w=>one(w.t,w.w!==false,w.c,w.r)).join('')+G_.foes.map(f=>one('P',false,f[0],f[1])).join('');
  if(G_.pos)place(false);
}
function bottom(cc,r){return [BX+cc*G_.c+G_.c/2, BY+r*G_.c+G_.c-6];}
function place(anim){
  const pc=$('pc');const [x,y]=bottom(G_.pos[0],G_.pos[1]);
  if(!anim)pc.style.transition='none';
  pc.style.transform=`translate(${x}px,${y}px)`;
  if(!anim){pc.getBoundingClientRect();pc.style.transition='';}
}
function legal(){
  const {n,pos,blocked,P,walls,foes}=G_,k=G_.kind==='safe'?'king':G_.kind;
  if(!pos)return [];
  const inb=(c,r)=>c>=0&&c<n&&r>=0&&r<n;
  const wall=(c,r)=>walls.some(w=>w.c===c&&w.r===r);
  const foe=(c,r)=>foes.some(f=>f[0]===c&&f[1]===r);
  const enemy=(c,r)=>G_.enemyOn&&P.enemy[0]===c&&P.enemy[1]===r;
  const ok=(c,r)=>{
    if(!inb(c,r)||wall(c,r)||foe(c,r))return false;
    if(enemy(c,r))return !!P.capture;
    if(k==='king'&&blocked.has(c+','+r))return false;   /* хану нельзя вставать под удар */
    return true;
  };
  const out=[];
  if(DIRS[k]){DIRS[k].forEach(([dc,dr])=>{let c=pos[0]+dc,r=pos[1]+dr;while(ok(c,r)){out.push([c,r]);if(enemy(c,r))break;c+=dc;r+=dr;}});}
  else if(k==='king'){KING.forEach(([dc,dr])=>{if(ok(pos[0]+dc,pos[1]+dr))out.push([pos[0]+dc,pos[1]+dr]);});}
  else if(k==='knight'){KN.forEach(([dc,dr])=>{if(ok(pos[0]+dc,pos[1]+dr))out.push([pos[0]+dc,pos[1]+dr]);});}  /* конь прыгает через фигуры */
  else if(k==='pawn'){const [c,r]=pos;
    if(ok(c,r-1)){out.push([c,r-1]);if(r===n-1&&ok(c,r-2))out.push([c,r-2]);}
    [[c-1,r-1],[c+1,r-1]].forEach(([x,y])=>{if(foe(x,y))out.push([x,y]);});}   /* бьёт только наискосок */
  return out;
}
function drawGame(){
  if(!G_||!$('tg'))return;
  const c=G_.c;
  $('tg').innerHTML=(hints&&!G_.over&&lstep===2)?legal().map(([cc,r])=>{const x=BX+cc*c+c/2,y=BY+r*c+c/2;return `<circle class="pulse" cx="${x}" cy="${y}" r="${c*.32}" fill="#7FD6C9" fill-opacity=".55" stroke="${C.teal}" stroke-width="3.5" stroke-dasharray="7 5"/>`;}).join(''):'';
  $('st').innerHTML=G_.stars.map(([cc,r])=>`<polygon class="pulse" points="${starPts(BX+cc*c+c/2,BY+r*c+c/2,c*.27,c*.12)}" fill="${C.goldL}" ${SW(2.5)}/>`).join('');
  const got=G_.P.any?(G_.stars.length?0:1):G_.total-G_.stars.length;
  if($('starRow'))$('starRow').innerHTML=[...Array(G_.total)].map((_,i)=>`<svg viewBox="-14 -14 28 28" aria-hidden="true"><polygon points="${starPts(0,0,12,5.4)}" fill="${i<got?C.goldL:'none'}" stroke="${i<got?C.ink:C.goldL}" stroke-width="2" stroke-linejoin="round"/></svg>`).join('');
}
function onCell(e){
  const cell=e.target.closest('.gc');if(!cell||!G_||G_.over)return;
  if(lstep<2){setStep(2);return;}
  if(G_.P.quiz)return;
  const m=[+cell.dataset.c,+cell.dataset.r];
  const msg=$('msg'),T_=t();
  const shake=()=>{msg.classList.remove('shake');void msg.offsetWidth;msg.classList.add('shake');};
  if(m[0]===G_.pos[0]&&m[1]===G_.pos[1]){msg.textContent=T_.here;return;}
  if(!legal().some(([c,r])=>c===m[0]&&r===m[1])){
    const k=G_.kind;
    if(k==='pawn'&&m[0]===G_.pos[0]&&m[1]===G_.pos[1]-1&&G_.foes.some(f=>f[0]===m[0]&&f[1]===m[1]))msg.textContent=T_.pawnStraight;
    else if(G_.walls.some(w=>w.c===m[0]&&w.r===m[1]))msg.textContent=T_.ownPiece;
    else if(G_.enemyOn&&(k==='king'||k==='safe')&&G_.blocked.has(m.join(',')))msg.textContent=T_.blocked;
    else msg.textContent=T_.miss;
    shake();return;
  }
  msg.textContent='';
  G_.pos=m;place(true);
  const x=BX+m[0]*G_.c+G_.c/2,y=BY+m[1]*G_.c+G_.c/2,burst=()=>{$('fx').innerHTML=`<polygon class="burst" points="${starPts(x,y,G_.c*.3,G_.c*.13)}" fill="${C.goldL}" ${SW(2)}/>`;};
  const fi=G_.foes.findIndex(f=>f[0]===m[0]&&f[1]===m[1]);
  if(fi>=0){G_.foes.splice(fi,1);redrawBoard();burst();msg.textContent=T_.captured;}
  if(G_.enemyOn&&G_.P.capture&&m[0]===G_.P.enemy[0]&&m[1]===G_.P.enemy[1]){G_.enemyOn=false;G_.blocked=new Set();redrawBoard();burst();msg.textContent=T_.ateRook;}
  if(G_.kind==='pawn'&&m[1]===0&&!G_.promoted)G_.promoting=true;
  const si=G_.stars.findIndex(([c,r])=>c===m[0]&&r===m[1]);
  if(si>=0){
    if(G_.P.any)G_.stars=[];else G_.stars.splice(si,1);
    burst();
  }
  if(!G_.stars.length){G_.over=true;drawGame();if(G_.promoting&&!G_.promoted){showPromo();return;}setTimeout(phaseDone,RM?50:900);return;}
  drawGame();
}
/* урок из нескольких этапов: следующий этап или тұмар */
function phaseDone(){
  const Ls=LESSONS[cur];
  if(view!=='lesson')return;
  if(Ls.phases&&lph<Ls.phases.length-1){lph++;startGame(Ls);fillPage();const m=$('msg');if(m)m.textContent=t().phaseOk;}
  else complete(cur);
}
/* ---------- после аула: награда → Тайбурыл скачет к следующему аулу → аул загорается → фраза-тизер ---------- */
Object.assign(T.ru,{openAllL:'Открыть все аулы',openAllD:'Для занятий в центре: все аулы доступны сразу, без прохождения по порядку. Хранится только на этом устройстве.',jRide:n=>`Тайбурыл скачет к аулу «${n}»…`,jOpen:n=>`Открылся аул «${n}»!`,jSkip:'Пропустить',jEnter:'В аул →',jFurther:'Дальше →'});
Object.assign(T.kz,{openAllL:'Барлық ауылды ашу',openAllD:'Орталықтағы сабақтарға: барлық ауыл бірден ашық, ретімен өтудің қажеті жоқ. Тек осы құрылғыда сақталады.',jRide:n=>`Тайбурыл «${n}» ауылына шауып барады…`,jOpen:n=>`«${n}» ауылы ашылды!`,jSkip:'Өткізіп жіберу',jEnter:'Ауылға →',jFurther:'Әрі қарай →'});
function segPath(i){
  const p=STOPS,p0=p[i-1]||p[i],p1=p[i],p2=p[i+1],p3=p[i+2]||p2;
  const c1=[p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6],c2=[p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6];
  return `M${p1[0]},${p1[1]} C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1]}`;
}
const closeOv=()=>{const ov=$('ov');ov.hidden=true;ov.innerHTML='';};
function journey(i){
  const T_=t(),nx=i+1,ov=$('ov'),name=nm(nx);
  ov.innerHTML=`<div class="ovc jny" role="dialog" aria-modal="true" aria-labelledby="jt">
    <div class="jmap" id="jmap">${mapSVG({lockedIdx:nx,noHorse:true})}</div>
    <div class="jtxt" aria-live="polite"><b id="jt"></b><span id="jx"></span></div>
    <div class="row" id="jrow" style="justify-content:center"></div></div>`;
  ov.hidden=false;
  const svgEl=$('jmap').querySelector('svg'),dir=STOPS[nx][0]<STOPS[i][0];
  const horseG=document.createElementNS('http://www.w3.org/2000/svg','g');horseG.setAttribute('pointer-events','none');
  svgEl.appendChild(horseG);
  const put=(x,y,fl)=>{horseG.setAttribute('transform',`translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${(fl==null?dir:fl)?-.5:.5},.5)`);};
  horseG.innerHTML=horse(TAI,rider());
  let raf=0,done=false;
  const finish=()=>{
    if(done)return;done=true;cancelAnimationFrame(raf);
    /* аул «загорается»: меняется только его группа на карте, остальная карта не перерисовывается (не дёргается) */
    const tmp=document.createElement('div');tmp.innerHTML=mapSVG({glow:nx,noHorse:true});
    const ng=tmp.querySelector(`.stop[data-i="${nx}"]`),og=svgEl.querySelector(`.stop[data-i="${nx}"]`);
    if(ng&&og)og.replaceWith(ng);
    put(STOPS[nx][0]+58,STOPS[nx][1]+8,nx>=TOP_ROW);   /* там же, где Тайбурыл стоит на карте */
    $('jt').textContent=T_.jOpen(name);$('jx').textContent=LESSONS[nx].teaser[L];$('jx').classList.add('on');
    $('jrow').innerHTML=`<button type="button" class="btn" id="jMap">${T_.toMapBtn}</button><button type="button" class="btn btn-red" id="jGo">${T_.jEnter}</button>`;
    $('jMap').onclick=()=>{closeOv();view='map';render();};
    $('jGo').onclick=()=>{closeOv();openLesson(nx);};
    $('jGo').focus();
  };
  $('jt').textContent=T_.jRide(name);
  if(RM){finish();return;}
  $('jrow').innerHTML=`<button type="button" class="btn btn-sm" id="jSkip">${T_.jSkip}</button>`;
  $('jSkip').onclick=finish;$('jSkip').focus();
  $('jmap').onclick=finish;
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',segPath(i));
  const len=path.getTotalLength(),D=2600,t0=performance.now();
  const f=now=>{
    if(done)return;
    const k=Math.min(1,(now-t0)/D),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;   /* плавный разгон и торможение */
    const pt=path.getPointAtLength(len*e);
    put(pt.x,pt.y+6-Math.abs(Math.sin(k*Math.PI*9))*3*(k<1?1:0));
    if(k<1)raf=requestAnimationFrame(f);else finish();
  };
  put(STOPS[i][0],STOPS[i][1]+6);
  raf=requestAnimationFrame(f);
}
let classHook=null; /* режим класса (space.js): вместо награды ребёнку — отметка аула для группы */
function complete(i){
  if(classHook){classHook(i);return;}
  const id=LESSONS[i].id,wasNew=!prog.done.includes(id);
  if(wasNew){prog.done.push(id);save();TBR.fx('tumar');}
  step();
  const T_=t(),nx=i+1<LESSONS.length?i+1:-1,ride=wasNew&&nx>=0&&!isDone(nx);
  const ov=$('ov');
  ov.innerHTML=`<div class="ovc" role="dialog" aria-modal="true" aria-labelledby="ovh">${tumarSVG(i,true)}
    <h2 id="ovh">${T_.hooray}</h2><p><b>${T_.gotT(nm(i))}</b></p><p class="hero"><small>${T_.says}</small>${LESSONS[i].outro[L]}</p>${feelHTML('done')}${wasNew?TBR.feedbackLink(i):''}
    <div class="row" style="justify-content:center;margin-top:6px"><button type="button" class="btn" id="ovMap">${T_.toMapBtn}</button>
    ${nx<0?'':ride?`<button type="button" class="btn btn-red" id="ovNext">${T_.jFurther}</button>`:`<button type="button" class="btn btn-red" id="ovNext">${T_.nextBtn} →</button>`}</div></div>`;
  ov.hidden=false;
  $('ovMap').onclick=()=>{closeOv();view='map';render();};
  if($('ovNext')){$('ovNext').onclick=()=>{if(ride)journey(i);else{closeOv();openLesson(nx);}};$('ovNext').focus();} else $('ovMap').focus();
}
$('ov').addEventListener('click',e=>{if(e.target.id==='ov'){$('ov').hidden=true;$('ov').innerHTML='';if(view==='lesson')view='map';else if(view==='alesson')view='amap';render();}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('ov').hidden){$('ov').hidden=true;$('ov').innerHTML='';if(view==='lesson')view='map';else if(view==='alesson')view='amap';render();}});

/* окно: пока открыто, фон не прокручивается */
new MutationObserver(()=>document.documentElement.classList.toggle('modal',!$('ov').hidden)).observe($('ov'),{attributes:true,attributeFilter:['hidden']});

/* на телефоне доска занимает всю ширину: клетки достаточно крупные для пальца */
function applyCrop(){document.querySelectorAll('svg[data-crop]').forEach(e=>{const v=window.innerWidth<700?e.dataset.crop:'0 0 800 450';if(e.getAttribute('viewBox')!==v)e.setAttribute('viewBox',v);});}
new MutationObserver(applyCrop).observe($('app'),{childList:true});
/* разворот книги высотой в экран: только для видов с картинкой слева и текстом справа */
new MutationObserver(()=>document.body.classList.toggle('fit',!!$('app').querySelector(':scope>.spread,:scope>.mapwrap'))).observe($('app'),{childList:true});
window.addEventListener('resize',applyCrop);

/* ---------- tumar ---------- */
function renderTumar(){
  const T_=t();
  app.innerHTML=`<div class="sheet paper">${pathPanel()}<div><h1>${T_.tumTitle}</h1></div>
   <div class="tinfo" style="max-width:640px">${tumarSVG(LESSONS.findIndex(l=>l.kind==='knight'),true)}<div><b>${T_.tumQ}</b><p>${T_.tumA}</p></div></div>
   <div class="prog" style="max-width:420px"><div class="bar"><span style="width:${prog.done.length/LESSONS.length*100}%"></span></div><b>${prog.done.length}/${LESSONS.length}</b></div>
   <div class="tgrid">${LESSONS.map((l,i)=>{const g=isDone(i);
     return `<button type="button" class="tcard ${g?'':'locked'}" data-i="${i}" style="cursor:pointer;font:inherit;color:inherit">${tumarSVG(i,g)}<b>${nm(i)}</b><small>${g?T_.got:T_.locked}</small></button>`;}).join('')}</div></div>`;
  app.querySelector('.tgrid').onclick=e=>{const b=e.target.closest('[data-i]');if(b)openLesson(+b.dataset.i);};
  $('gameBtn').onclick=openGame;
}

/* ---------- teacher ---------- */
function renderTeacher(){
  const T_=t();
  let body='';
  if(tTab===0){
    body=`<div class="box" style="max-width:75ch"><button type="button" class="toggle" id="openAllT" aria-pressed="${openAll}"><i></i>${T_.openAllL}</button><p class="note" style="margin:6px 0 0">${T_.openAllD}</p></div><p class="lead">${T_.progLead}</p><p class="note" style="max-width:75ch">${T_.orderWhy}</p>
     <div class="flow">${T_.flow.map(f=>`<div><b>${f[0]} <small style="font-size:.5em">${f[1]}</small></b><span>${f[2]}</span></div>`).join('')}</div>
     <div class="pgrid">${LESSONS.map((l,i)=>{const k=l.kind;
       return `<div class="pcard"><svg viewBox="-40 -60 80 80" aria-hidden="true">${art(k,0,14,k==='story'||k==='board'?.5:k==='knight'?.55:k==='queen'?.33:.42)}</svg>
       <div><h3>${i+1}. ${nm(i)}</h3>${TEACH[i].real[L]!==nm(i)?`<div class="real">${TEACH[i].real[L]}</div>`:''}
       <p><em>${T_.goalL}</em> ${TEACH[i].goal[L]}</p><p><em>${T_.physL}</em> ${TEACH[i].phys[L]}</p></div></div>`;}).join('')}</div>`;
  } else {
    body=`<div class="cols"><div class="box hi"><span class="big">3</span><h3 style="margin-top:4px">${T_.places}</h3></div>
       <div class="box" style="grid-column:span 2;min-width:0"><h2>${T_.pilT}</h2><p class="lead" style="margin-top:8px">${T_.pilLead}</p></div></div>
     <div class="cols">${T_.pilBoxes.map(b=>`<div class="box"><h3>${b[0]}</h3><ul>${b[1].map(x=>`<li>${x}</li>`).join('')}</ul></div>`).join('')}</div>
     <p class="note">${T_.pilNote}</p>
     <div class="row"><button type="button" class="btn btn-sm" id="reset">${T_.reset}</button><span class="note" id="resetMsg"></span></div>`;
  }
  app.innerHTML=`<div class="sheet paper">${whoBar('tea')}<h1>${T_.tTitle}</h1>
   <div class="tabs" role="tablist">${T_.tTabs.map((x,i)=>`<button type="button" role="tab" data-t="${i}" ${i===tTab?'aria-current="true" aria-selected="true"':'aria-selected="false"'}>${x}</button>`).join('')}</div>
   ${body}</div>`;
  app.querySelector('.tabs').onclick=e=>{const b=e.target.closest('[data-t]');if(b){tTab=+b.dataset.t;renderTeacher();}};
  if($('openAllT'))$('openAllT').onclick=()=>{openAll=!openAll;try{localStorage.setItem('tb-openall',openAll?'1':'0');}catch(e){}renderTeacher();};
  if($('reset'))$('reset').onclick=()=>{prog={done:[]};try{LS.setItem('tb-prog',JSON.stringify(prog));}catch(e){}path=0;savePath();$('resetMsg').textContent=T_.resetDone;};
}

/* ================= trials (3–4 grade) ================= */
Object.assign(T.ru,{navTrial:'Испытание батыра',trTitle:'Испытание батыра',trLead:'Для 3–4 классов. Белые начинают, как велит обычай: старший ходит первым.',
  trTabs:['Мат в 1 ход','Путь коня'],pick:'Сначала выбери белую фигуру',wrong:'Попробуй ещё раз',mate:'Мат! Чёрному королю некуда уйти',
  hint:'Подсказка',hintTxt:p=>`Ходит ${p}`,next:'Следующая задача →',again:'Заново',team:'Командная битва',turnOf:n=>`Ходит команда: ${n}`,
  aulA:'Белый аул',aulB:'Чёрный аул',reset:'Сбросить счёт',solved:'решено',
  kTask:'Доведи коня до звёздочки за как можно меньше прыжков.',kCount:n=>`Прыжков: ${n}`,kBest:(n,b)=>n===b?`${n} — короче не бывает!`:`Получилось за ${n}. А можно за ${b}. Попробуешь?`,newTarget:'Новая цель',
  says:'Говорит Қобыланды'});
Object.assign(T.kz,{navTrial:'Батыр сынағы',trTitle:'Батыр сынағы',trLead:'3–4 сыныптарға. Дәстүр бойынша ақтар бастайды: үлкен бірінші жүреді.',
  trTabs:['1 жүрісте мат','Аттың жолы'],pick:'Алдымен ақ фигураны таңда',wrong:'Тағы бір рет байқап көр',mate:'Мат! Қара патшаға қашатын жер жоқ',
  hint:'Көмек',hintTxt:p=>`${p} жүреді`,next:'Келесі есеп →',again:'Қайтадан',team:'Командалық шайқас',turnOf:n=>`Кезек: ${n}`,
  aulA:'Ақ ауыл',aulB:'Қара ауыл',reset:'Есепті тазалау',solved:'шешілді',
  kTask:'Атты жұлдызшаға ең аз секіріспен жеткіз.',kCount:n=>`Секіріс: ${n}`,kBest:(n,b)=>n===b?`${n} — бұдан қысқа жол жоқ!`:`${n} секіріспен жеттің. ${b} секіріспен де болады. Тағы байқап көресің бе?`,newTarget:'Жаңа мақсат',
  says:'Қобыланды айтады'});
/* кони на доске: белый и чёрный — в цветах остальных фигур (WHITE.robe / BLACK.robe), без седла и пятен, чтобы не походить на Тайбурыла */
const BH={body:'#2F2A3C',mane:'#17131F'};
const WHN={body:'#F8F2E4',mane:'#BBA37C'};
const PNAME={R:{ru:'ладья',kz:'тура'},Q:{ru:'ферзь',kz:'уәзір'},N:{ru:'Конь',kz:'Ат'},B:{ru:'слон',kz:'піл'},K:{ru:'король',kz:'патша'},P:{ru:'пешка',kz:'пешка'}};
const sq=(s)=>[s.charCodeAt(0)-97,8-(+s[1])];
const P_=(str)=>str.split(' ').map(x=>({t:x[1].toUpperCase(),w:x[0]==='w',c:sq(x.slice(2))[0],r:sq(x.slice(2))[1]}));
const PUZ=[
 {name:{ru:'Ладья у края',kz:'Шеттегі тура'},say:{ru:'Чёрный король спрятался за своими пешками. Но иногда они сами закрывают ему дорогу!',kz:'Қара патша пешкаларының артына тығылды. Бірақ кейде олар өздері жолын жауып тұрады!'},
  pcs:P_('bkg8 bpf7 bpg7 bph7 wra1 wkg1 wpf2 wpg2 wph2'),sol:[['a1','a8']],hp:'R'},
 {name:{ru:'Ферзь и король',kz:'Уәзір мен патша'},say:{ru:'Белый король подошёл близко. Теперь ферзь может закончить дело одним ходом.',kz:'Ақ патша жақын келді. Енді уәзір бір жүріспен істі бітіре алады.'},
  pcs:P_('bkh8 wkg6 wqd1'),sol:[['d1','d8']],hp:'Q'},
 {name:{ru:'Прыжок коня',kz:'Аттың секірісі'},say:{ru:'Короля окружили его же друзья. Только конь умеет перепрыгнуть всех!',kz:'Патшаны өз достары қоршап алды. Тек ат бәрінің үстінен секіре алады!'},
  pcs:P_('bkh8 brg8 bpg7 bph7 wng5 wkb1'),sol:[['g5','f7']],hp:'N'},
 {name:{ru:'Ферзь и слон',kz:'Уәзір мен піл'},say:{ru:'Слон прикрывает ферзя издалека. Значит, ему можно подойти к самому королю.',kz:'Піл уәзірді алыстан қорғап тұр. Демек, ол патшаның тап жанына бара алады.'},
  pcs:P_('bke8 bqd8 bbf8 bng8 bpd7 bpf7 bpg7 wqh5 wbc4 wke1'),sol:[['h5','f7']],hp:'Q'},
 {name:{ru:'Две ладьи',kz:'Екі тура'},say:{ru:'Одна ладья держит линию, другая наносит удар. Это называется «лесенка».',kz:'Бір тура сызықты ұстап тұр, екіншісі соққы береді. Мұны «баспалдақ» дейді.'},
  pcs:P_('bkh8 wra7 wrb1 wke1'),sol:[['b1','b8']],hp:'R'}
];
let trTab=0, pzI=0, pzState=null, team={on:false,a:0,b:0,turn:0}, kn=null, pzDone=new Set();
const TB={x:396,y:34,s:384};
/* фигура целиком в своей клетке: границы рисунка меряются один раз (getBBox), масштаб и сдвиг подбираются так,
   чтобы он занимал PFIT от клетки по центру; вложенный <svg> с overflow:hidden только страхует */
const PFIT=.85,PBOX={};
function pieceBox(key,inner){
  if(PBOX[key])return PBOX[key];
  let b={x:-40,y:-110,w:80,h:110};
  try{
    const sv=document.createElementNS('http://www.w3.org/2000/svg','svg');
    sv.setAttribute('style','position:absolute;left:-9999px;top:0;width:10px;height:10px;visibility:hidden');
    sv.innerHTML=`<g>${inner}</g>`;document.body.appendChild(sv);
    const r=sv.firstChild.getBBox();document.body.removeChild(sv);
    if(r.width>1&&r.height>1)b={x:r.x-2,y:r.y-2,w:r.width+4,h:r.height+4};
  }catch(e){}
  return PBOX[key]=b;
}
function cellPiece(inner,key,x,y,cell,shadow,attrs){
  const b=pieceBox(key,inner),s=Math.min(cell*PFIT/b.w,cell*PFIT/b.h);
  const cx=cell/2,cy=cell/2,by=cy+b.h*s/2;
  const sh=shadow?`<ellipse cx="${cx}" cy="${by-1}" rx="${Math.min(cell*.36,b.w*s/2)}" ry="${cell*.07}" fill="${shadow==='d'?'#2A1E1A':'#FFF6DC'}" opacity="${shadow==='d'?.18:.75}"/>`:'';
  return `<g class="pcg"${attrs||''}><svg x="${x}" y="${y}" width="${cell}" height="${cell}" viewBox="0 0 ${cell} ${cell}" overflow="hidden" style="overflow:hidden">${sh}<g transform="translate(${cx},${cy}) scale(${s}) translate(${-(b.x+b.w/2)},${-(b.y+b.h/2)})">${inner}</g></svg></g>`;
}
/* классические фигуры (cburnett, vendor/cburnett-pieces.js) — только в треке «играющих» и если не выбраны сказочные (tb-pcs) */
const pieceSet=()=>{try{return localStorage.getItem('tb-pcs')==='tale'?'tale':'classic';}catch(e){return 'classic';}};
const classicOn=()=>track()==='puzzles'&&pieceSet()==='classic'&&!!window.TB_CLASSIC_PIECES;
function pieceArt(p,cell){
  const w=p.w; let inner;
  if(classicOn())return `<g class="pcg pcc" data-c="${p.c}" data-r="${p.r}"><svg x="${TB.x+p.c*cell}" y="${TB.y+p.r*cell}" width="${cell}" height="${cell}" viewBox="0 0 45 45">${window.TB_CLASSIC_PIECES[(w?'w':'b')+p.t]}</svg></g>`;
  if(p.t==='K') inner=person(w?KHAN_W:KHAN_B);
  else if(p.t==='Q') inner=person(as(w?WHITE:BLACK,{kind:'khansha'}));
  else if(p.t==='R') inner=tower(!w);
  else if(p.t==='B') inner=`<g transform="translate(-14,0)">${person(as(w?WHITE:BLACK,{kind:'archer'}))}</g>`;
  else if(p.t==='N') inner=horse(w?WHN:BH);
  else inner=`<g transform="translate(-4,0)">${person(as(w?WHITE:BLACK,{kind:'sarbaz'}))}</g>`;
  return cellPiece(inner,p.t+(w?'w':'b'),TB.x+p.c*cell,TB.y+p.r*cell,cell,w?'d':'l',` data-c="${p.c}" data-r="${p.r}"`);
}
/* перетаскивание фигур (мышь и палец, pointer events) поверх обычных нажатий.
   A.pick(c,r) -> список клеток [[c,r]…] | true (любая клетка) | null; A.begin(c,r) — выбрать фигуру (если нужно);
   A.el(c,r) — группа фигуры; A.click(c,r) — тот же код, что у нажатия на клетку; A.hl — подсветка ходов поверх доски */
function enableDrag(svg,A){
  svg.style.touchAction='none';svg.style.userSelect='none';svg.style.webkitUserSelect='none';
  let st=null,lastDrag=0,tw=0;
  const local=(el,e)=>{const m=el.parentNode.getScreenCTM();if(!m)return {x:0,y:0};const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(m.inverse());};
  const setT=(el,dx,dy,px,py,k)=>el.setAttribute('transform',`translate(${dx+px},${dy+py}) scale(${k}) translate(${-px},${-py})`);
  const cellAtPoint=e=>{const n=document.elementFromPoint(e.clientX,e.clientY);const g=n&&n.closest&&n.closest('.gc');return g&&svg.contains(g)?[+g.dataset.c,+g.dataset.r]:null;};
  const gcAt=(c,r)=>svg.querySelector(`.gc[data-c="${c}"][data-r="${r}"]`);
  const clearHl=()=>{const g=svg.querySelector('#dnd');if(g)g.remove();};
  svg.addEventListener('click',e=>{if(Date.now()-lastDrag<400){e.stopImmediatePropagation();e.preventDefault();}});
  svg.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0))return;
    cancelAnimationFrame(tw);
    const gc=e.target.closest&&e.target.closest('.gc');if(!gc||!svg.contains(gc))return;
    const c=+gc.dataset.c,r=+gc.dataset.r,tg=A.pick(c,r);if(!tg)return;
    st={id:e.pointerId,c,r,x0:e.clientX,y0:e.clientY,drag:false,tg};
  });
  svg.addEventListener('pointermove',e=>{
    if(!st||e.pointerId!==st.id)return;
    if(!st.drag){
      if(Math.hypot(e.clientX-st.x0,e.clientY-st.y0)<7)return;
      if(A.begin)A.begin(st.c,st.r);
      const el=A.el(st.c,st.r);if(!el){st=null;return;}
      st.drag=true;st.el=el;
      try{svg.setPointerCapture(e.pointerId);}catch(_){}
      const p0=local(el,{clientX:st.x0,clientY:st.y0});st.px=p0.x;st.py=p0.y;
      el.parentNode.appendChild(el);
      if(A.hl&&Array.isArray(st.tg)){
        const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.id='dnd';g.setAttribute('pointer-events','none');
        g.innerHTML=st.tg.map(([cc,rr])=>A.hl(cc,rr)).join('');
        const ref=svg.querySelector('#pcs')||svg.querySelector('#pc');ref.parentNode.insertBefore(g,ref);
      }
    }
    const p=local(st.el,e);setT(st.el,p.x-st.px,p.y-st.py,st.px,st.py,1.15);
    e.preventDefault();
  });
  const end=(e,cancel)=>{
    if(!st||e.pointerId!==st.id)return;
    const s=st;st=null;
    if(!s.drag)return;
    lastDrag=Date.now();clearHl();
    try{svg.releasePointerCapture(e.pointerId);}catch(_){}
    const to=cancel?null:cellAtPoint(e),el=s.el;
    const ok=to&&(to[0]!==s.c||to[1]!==s.r)&&(s.tg===true||s.tg.some(([a,b])=>a===to[0]&&b===to[1]));
    if(ok||(to&&s.tg===true&&(to[0]!==s.c||to[1]!==s.r))){
      el.removeAttribute('transform');
      if(A.drop)A.drop(to[0],to[1]);else A.click(to[0],to[1]);
    }else if(to&&(to[0]!==s.c||to[1]!==s.r)&&A.reject){
      A.reject(to[0],to[1]);
    }
    if(el.isConnected&&el.getAttribute('transform')){/* вернуть на место плавно */
      const m=/translate\(([-\d.e]+),([-\d.e]+)\)/.exec(el.getAttribute('transform'));
      const dx=m?+m[1]-s.px:0,dy=m?+m[2]-s.py:0,t0=performance.now(),D=RM?1:200;
      const f=t=>{const k=Math.min(1,(t-t0)/D),q=1-(1-k)*(1-k),a=1-q;
        if(!el.isConnected)return;
        if(k>=1)el.removeAttribute('transform');else{setT(el,dx*a,dy*a,s.px,s.py,1+.15*a);tw=requestAnimationFrame(f);}};
      tw=requestAnimationFrame(f);
    }
  };
  svg.addEventListener('pointerup',e=>end(e,false));
  svg.addEventListener('pointercancel',e=>end(e,true));
}
const dndRing=(cc,rr,x0,y0,c,cap)=>{const x=x0+cc*c+c/2,y=y0+rr*c+c/2;
  return cap?`<circle cx="${x}" cy="${y}" r="${c*.42}" fill="none" stroke="${C.red}" stroke-width="4" stroke-opacity=".8"/>`
            :`<circle cx="${x}" cy="${y}" r="${c*.3}" fill="#7FD6C9" fill-opacity=".55" stroke="${C.teal}" stroke-width="3" stroke-dasharray="6 4"/>`;};
/* координаты доски: буквы a–h снизу, цифры 1–8 слева, прямо на деревянной рамке (не мешают фигурам).
   При развороте доски (чёрные снизу) подписи идут в обратную сторону */
const BPAD=20;
/* рамка влезает в окно 16…434 (по вертикали) и 16…784, поэтому слева и снизу под подписи 20 и 16, сверху и справа — узкий край */
function coordsHTML(flip){
  const c=TB.s/8;let s='';
  if(track()==='puzzles'){   /* трек «играющих»: подписи внутри крайних клеток; cd — на тёмной клетке (светлая подпись), cl — на светлой */
    for(let i=0;i<8;i++){
      /* в самом углу клетки, мельче фигуры: основание фигуры (до 0.86 клетки) подпись не задевает */
      s+=`<text x="${TB.x+i*c+c-2}" y="${TB.y+TB.s-2}" text-anchor="end" font-size="9.5" class="${(7+i)%2?'cd':'cl'}">${'abcdefgh'[flip?7-i:i]}</text>`;
      s+=`<text x="${TB.x+2}" y="${TB.y+i*c+10}" font-size="9.5" class="${i%2?'cd':'cl'}">${flip?i+1:8-i}</text>`;
    }
    return s;
  }
  for(let i=0;i<8;i++){
    s+=`<text x="${TB.x+i*c+c/2}" y="${TB.y+TB.s+12.5}" text-anchor="middle">${'abcdefgh'[flip?7-i:i]}</text>`;
    s+=`<text x="${TB.x-BPAD/2}" y="${TB.y+i*c+c/2+6}" text-anchor="middle">${flip?i+1:8-i}</text>`;
  }
  return s;
}
function setFlip(flip){const g=$('crd');if(g&&g.dataset.f!==(flip?'1':'0')){g.dataset.f=flip?'1':'0';g.innerHTML=coordsHTML(flip);}}
/* названия клеток в тексте (g1, e5…) становятся кнопками: нажал — клетка на доске подсвечивается */
const SQ_RE=/(?<![A-Za-z0-9])([a-h][1-8])(?![A-Za-z0-9])/g;
const sqText=h=>String(h==null?'':h).split(/(<[^>]+>)/).map(x=>x[0]==='<'?x:x.replace(SQ_RE,'<button type="button" class="sqref" data-sq="$1">$1</button>')).join('');
let flashT=0;
function flashSq(list){
  const sv=$('scene')&&$('scene').querySelector('svg'),crd=$('crd');if(!sv||!crd)return;
  const flip=crd.dataset.f==='1',c=TB.s/8;
  const old=$('flash');if(old)old.remove();
  const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.id='flash';g.setAttribute('pointer-events','none');
  g.innerHTML=list.map(q=>{let [cc,rr]=sq(q);if(flip){cc=7-cc;rr=7-rr;}
    return `<rect class="flashsq" x="${TB.x+cc*c+1.5}" y="${TB.y+rr*c+1.5}" width="${c-3}" height="${c-3}" rx="5" fill="${C.goldL}" fill-opacity=".5" stroke="${C.red}" stroke-width="4"/>`;}).join('');
  sv.appendChild(g);
  clearTimeout(flashT);flashT=setTimeout(()=>{const f=$('flash');if(f)f.remove();},3600);
  const r=$('scene').getBoundingClientRect();
  if(r.top<0||r.bottom>window.innerHeight*.6)$('scene').scrollIntoView({block:'start',behavior:RM?'auto':'smooth'});
}
/* подсказка с названием клетки сама подсвечивает её */
const flashIn=txt=>{const m=String(txt||'').match(SQ_RE);if(m)flashSq([...new Set(m)]);};
app.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.sqref');if(b)flashSq([b.dataset.sq]);});
function boardSVG(extra){
  if(track()==='puzzles')return boardSVGpz(extra);
  const c=TB.s/8;let s=land('day')+cloud(130,64,.6);
  s+=G(150,432,1.25,person(KOB));
  s+=`<rect x="${TB.x-BPAD}" y="${TB.y-12}" width="${TB.s+BPAD+4}" height="${TB.s+28}" rx="8" fill="${C.wood}" ${SW(3)}/>`;
  s+=`<g id="crd" data-f="0" pointer-events="none" font-family="Nunito, sans-serif" font-weight="900" font-size="16" fill="#FFF1CF">${coordsHTML(false)}</g>`;
  for(let r=0;r<8;r++)for(let cc=0;cc<8;cc++) s+=`<rect class="gc" data-c="${cc}" data-r="${r}" x="${TB.x+cc*c}" y="${TB.y+r*c}" width="${c}" height="${c}" fill="${(r+cc)%2?'#B8783E':'#F1DDAF'}"/>`;
  s+=`<g id="hl" pointer-events="none"></g><g id="pcs" pointer-events="none"></g><g id="fx2" pointer-events="none"></g>`+(extra||'');
  return svg(s,t().trTitle,'376 14 424 424');
}
/* доска трека «играющих»: только клетки и подписи, без сказочной рамки и фона; viewBox — ровно доска */
function boardSVGpz(extra){
  const c=TB.s/8;let s='';
  for(let r=0;r<8;r++)for(let cc=0;cc<8;cc++) s+=`<rect class="gc" data-c="${cc}" data-r="${r}" x="${TB.x+cc*c}" y="${TB.y+r*c}" width="${c}" height="${c}" fill="${(r+cc)%2?'#B8783E':'#F1DDAF'}"/>`;
  s+=`<g id="crd" class="pz-crd" data-f="0" pointer-events="none" font-size="11" font-weight="700">${coordsHTML(false)}</g>`;
  s+=`<g id="hl" pointer-events="none"></g><g id="pcs" pointer-events="none"></g><g id="fx2" pointer-events="none"></g>`+(extra||'');
  return `<svg class="fade pzb" viewBox="${TB.x} ${TB.y} ${TB.s} ${TB.s}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${t().trTitle||''}">${s}</svg>`;
}
function teamBar(){
  const T_=t();
  if(!team.on) return `<button type="button" class="toggle" id="teamT" aria-pressed="false"><i></i>${T_.team}</button>`;
  const n=team.turn?T_.aulB:T_.aulA;
  return `<div class="score"><div class="sc ${team.turn===0?'on':''}"><span>${T_.aulA}</span><b>${team.a}</b></div><div class="sc dark ${team.turn===1?'on':''}"><span>${T_.aulB}</span><b>${team.b}</b></div></div>
  <div class="row"><span class="tally" style="color:#8C2A22">${T_.turnOf(n)}</span><button type="button" class="toggle" id="teamT" aria-pressed="true"><i></i>${T_.team}</button><button type="button" class="btn btn-sm" id="teamR">${T_.reset}</button></div>`;
}
function addPoint(){if(!team.on)return;if(team.turn===0)team.a++;else team.b++;team.turn^=1;}
function renderTrials(){
  const T_=t();
  app.innerHTML=`<div class="spread"><div class="scene" id="scene">${boardSVG()}</div>
   <section class="page paper" aria-live="polite" id="tpage"></section></div>`;
  enableDrag($('scene').querySelector('svg'),{
    pick:(c,r)=>{
      if(trTab===1)return !kn.done&&kn.pos[0]===c&&kn.pos[1]===r?knMoves():null;
      if(trTab!==0||pzState.done)return null;
      const at=pzState.pcs.find(p=>p.c===c&&p.r===r);return at&&at.w?pzTargets(c,r):null;
    },
    begin:(c,r)=>{if(trTab===0)trClick({target:$('scene').querySelector(`.gc[data-c="${c}"][data-r="${r}"]`)});},
    el:(c,r)=>$('pcs').querySelector(`.pcg[data-c="${c}"][data-r="${r}"]`),
    click:(c,r)=>trClick({target:$('scene').querySelector(`.gc[data-c="${c}"][data-r="${r}"]`)}),
    reject:(c,r)=>trClick({target:$('scene').querySelector(`.gc[data-c="${c}"][data-r="${r}"]`)}),
    hl:(cc,rr)=>hints?dndRing(cc,rr,TB.x,TB.y,TB.s/8,false):''});
  $('scene').querySelector('svg').addEventListener('click',trClick);
  if(trTab===0)startPuzzle();else if(trTab===1)startKnight(false);else startAldar();
}
function trHead(){
  const T_=t();
  return `<div class="head"><div class="meta">${T_.trLead}</div></div><h1>${T_.trTitle}</h1>
  <div class="tabs" role="tablist" style="border:0;padding:0">${T_.trTabs.map((x,i)=>`<button type="button" data-tt="${i}" ${i===trTab?'aria-current="true"':''}>${x}</button>`).join('')}</div>`;
}
function wireTr(){
  const p=$('tpage');
  p.querySelectorAll('[data-tt]').forEach(b=>b.onclick=()=>{trTab=+b.dataset.tt;renderTrials();});
  if($('teamT'))$('teamT').onclick=()=>{team.on=!team.on;fillTr();};
  if($('teamR'))$('teamR').onclick=()=>{team.a=0;team.b=0;team.turn=0;fillTr();};
}
/* --- mate in one --- */
function startPuzzle(){
  const z=PUZ[pzI];
  pzState={pcs:z.pcs.map(p=>Object.assign({},p)),sel:null,done:false,msg:'',hint:false,miss:0,show:false};
  fillTr();drawPz();
}
function drawPz(){
  const c=TB.s/8,S=pzState;
  let h='';
  if(S.sel){h+=`<rect x="${TB.x+S.sel.c*c+2}" y="${TB.y+S.sel.r*c+2}" width="${c-4}" height="${c-4}" fill="#7FD6C9" fill-opacity=".55" stroke="${C.teal}" stroke-width="3" rx="4"/>`;}
  if(S.hint&&!S.done){PUZ[pzI].pcs.forEach(p=>{const f=sq(PUZ[pzI].sol[0][0]);if(p.c===f[0]&&p.r===f[1])h+=`<rect class="pulse" x="${TB.x+p.c*c+2}" y="${TB.y+p.r*c+2}" width="${c-4}" height="${c-4}" fill="none" stroke="${C.goldL}" stroke-width="4" rx="4"/>`;});}
  if(S.show&&!S.done){PUZ[pzI].sol[0].map(sq).forEach(([cc,r])=>{h+=`<rect class="pulse" x="${TB.x+cc*c+2}" y="${TB.y+r*c+2}" width="${c-4}" height="${c-4}" fill="${C.goldL}" fill-opacity=".45" stroke="${C.felt||C.red}" stroke-width="4" rx="4"/>`;});}
  if(S.done&&(PUZ[pzI].g||'mate')==='mate'){const k=S.pcs.find(p=>p.t==='K'&&!p.w);h+=`<rect x="${TB.x+k.c*c+2}" y="${TB.y+k.r*c+2}" width="${c-4}" height="${c-4}" fill="#E0584A" fill-opacity=".55" stroke="${C.red}" stroke-width="3" rx="4"/>`;}
  $('hl').innerHTML=h;
  $('pcs').innerHTML=S.pcs.slice().sort((a,b)=>a.r-b.r).map(p=>pieceArt(p,c)).join('');
}
function fillTr(){
  const T_=t();
  if(trTab===1)return fillKnight();
  if(trTab===2)return fillAldar();
  const z=PUZ[pzI],S=pzState;
  $('tpage').innerHTML=trHead()+`
   ${puzRow()}
   <div class="row" style="gap:10px"><span class="chip">${T_.grp[z.g||'mate']}</span><span class="chip">${T_.lvTag[z.lv||0]}</span></div>
   <h2 style="font-size:1.7rem">${pzI+1}. ${z.name[L]}</h2>
   <div class="who">${T_.says}</div>
   <div class="tale" style="font-size:1.12rem"><p>${sqText(z.say[L])}</p></div>${isDone(CHECK_I)||z.g==='win'||z.g==='fork'?'':`<div class="row" style="gap:8px"><span class="note" style="flex:1 1 220px">${T_.needCheck}</span><button type="button" class="btn btn-sm btn-gold" id="toCheck">${T_.openCheck}</button></div>`}
   <div class="msg" id="msg">${sqText(S.msg)}</div>${S.done?`<p class="lead">${sqText(z.why[L])}</p>${feelHTML('done')}`:''}
   <div class="row"><button type="button" class="btn btn-sm" id="pzHint">${IC_BULB} ${T_.hint}</button><button type="button" class="btn btn-sm" id="pzAgain">↺ ${T_.again}</button>${S.miss>=2&&!S.done&&!S.show?`<button type="button" class="btn btn-sm btn-gold" id="pzShow">${T_.showMove}</button>`:''}
   ${pzI<PUZ.length-1?`<button type="button" class="btn btn-red btn-sm" id="pzNext">${T_.next}</button>`:''}</div>
   ${teamBar()}`;
  $('tpage').querySelectorAll('[data-pz]').forEach(b=>b.onclick=()=>{pzI=+b.dataset.pz;startPuzzle();});
  $('pzHint').onclick=()=>{S.hint=true;S.msg=T_.hintTxt(PNAME[z.hp][L]);fillTr();drawPz();flashIn(S.msg);};
  $('pzAgain').onclick=()=>startPuzzle();
  if($('toCheck'))$('toCheck').onclick=()=>openLesson(CHECK_I);
  if($('pzShow'))$('pzShow').onclick=()=>{S.show=true;S.msg=T_.showTxt;fillTr();drawPz();};
  if($('pzNext'))$('pzNext').onclick=()=>{pzI++;startPuzzle();};
  wireTr();
}
/* ходы выбранной белой фигуры в задаче: по chess.js; если позицию он не принял, true (любая клетка, решает обычная проверка) */
function pzTargets(c,r){
  try{
    const b=Array.from({length:8},()=>Array(8).fill(''));
    pzState.pcs.forEach(p=>{b[p.r][p.c]=p.w?p.t:p.t.toLowerCase();});
    const fen=b.map(row=>{let o='',n=0;row.forEach(x=>{if(x){if(n){o+=n;n=0;}o+=x;}else n++;});return o+(n||'');}).join('/')+' w - - 0 1';
    return new window.Chess(fen).moves({square:'abcdefgh'[c]+(8-r),verbose:true}).map(m=>sq(m.to));
  }catch(e){return true;}
}
function trClick(e){
  const cell=e.target.closest('.gc');if(!cell)return;
  const c=+cell.dataset.c,r=+cell.dataset.r;
  if(trTab===1)return knClick(c,r);
  if(trTab===2)return;
  const S=pzState;if(S.done)return;
  const at=S.pcs.find(p=>p.c===c&&p.r===r);
  if(at&&at.w){S.sel={c,r};S.msg='';fillTr();drawPz();return;}
  if(!S.sel){S.msg=t().pick;fillTr();drawPz();return;}
  const z=PUZ[pzI],from='abcdefgh'[S.sel.c]+(8-S.sel.r),to='abcdefgh'[c]+(8-r);
  if(z.sol.some(m=>m[0]===from&&m[1]===to)){
    S.pcs=S.pcs.filter(p=>!(p.c===c&&p.r===r));
    const mv=S.pcs.find(p=>p.c===S.sel.c&&p.r===S.sel.r);mv.c=c;mv.r=r;
    S.sel=null;S.done=true;S.msg=puzOk(z);pzDone.add(pzI);savePz();if(!S.show)addPoint();step();fillTr();drawPz();
    const cc=TB.s/8;$('fx2').innerHTML=`<polygon class="burst" points="${starPts(TB.x+c*cc+cc/2,TB.y+r*cc+cc/2,cc*.4,cc*.18)}" fill="${C.goldL}" ${SW(2)}/>`;
  } else {S.miss++;S.msg=t().wrong;fillTr();drawPz();const m=$('msg');m.classList.remove('shake');void m.offsetWidth;m.classList.add('shake');}
}
/* --- knight path --- */
function bfs(a,b){const D=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];const seen={};const q=[[a[0],a[1],0]];seen[a]=1;
  while(q.length){const [c,r,d]=q.shift();if(c===b[0]&&r===b[1])return d;for(const [dc,dr] of D){const n=[c+dc,r+dr];if(n[0]<0||n[0]>7||n[1]<0||n[1]>7||seen[n])continue;seen[n]=1;q.push([n[0],n[1],d+1]);}}return -1;}
function startKnight(newT){
  const start=[0,7];let tg=[7,0];
  if(newT){do{tg=[Math.floor(Math.random()*8),Math.floor(Math.random()*8)];}while(bfs(start,tg)<4);}
  else if(kn&&kn.tg)tg=kn.tg;
  kn={pos:start.slice(),tg,n:0,best:bfs(start,tg),done:false,msg:''};
  fillTr();drawKn();
}
function knMoves(){return [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]].map(d=>[kn.pos[0]+d[0],kn.pos[1]+d[1]]).filter(p=>p[0]>=0&&p[0]<8&&p[1]>=0&&p[1]<8);}
function drawKn(){
  const c=TB.s/8;
  let h=kn.done?'':knMoves().map(([cc,r])=>hints?`<circle class="pulse" cx="${TB.x+cc*c+c/2}" cy="${TB.y+r*c+c/2}" r="${c*.3}" fill="#7FD6C9" fill-opacity=".55" stroke="${C.teal}" stroke-width="3" stroke-dasharray="6 4"/>`:'').join('');
  h+=`<polygon class="pulse" points="${starPts(TB.x+kn.tg[0]*c+c/2,TB.y+kn.tg[1]*c+c/2,c*.32,c*.14)}" fill="${C.goldL}" ${SW(2)}/>`;
  $('hl').innerHTML=h;
  $('pcs').innerHTML=pieceArt({t:'N',w:true,c:kn.pos[0],r:kn.pos[1]},c);
}
function fillKnight(){
  const T_=t();
  $('tpage').innerHTML=trHead()+`
   <div class="who">${T_.says}</div>
   <div class="tale" style="font-size:1.12rem"><p>${T_.kTask}</p></div>
   <p class="tally" style="margin:0">${T_.kCount(kn.n)}</p>
   <div class="msg" id="msg">${kn.msg}</div>${kn.done?feelHTML('done'):''}
   <div class="row"><button type="button" class="btn btn-sm" id="kAgain">↺ ${T_.again}</button><button type="button" class="btn btn-red btn-sm" id="kNew">${T_.newTarget}</button>
   <button type="button" class="toggle" id="hintT2" aria-pressed="${hints}"><i></i>${T_.hints}</button></div>
   ${teamBar()}`;
  $('kAgain').onclick=()=>startKnight(false);
  $('kNew').onclick=()=>startKnight(true);
  $('hintT2').onclick=()=>{hints=!hints;try{localStorage.setItem('tb-hints',hints?'1':'0');}catch(e){}fillKnight();drawKn();};
  wireTr();
}
function knClick(c,r){
  if(kn.done)return;
  if(!knMoves().some(p=>p[0]===c&&p[1]===r)){kn.msg=t().wrong;fillKnight();drawKn();return;}
  kn.pos=[c,r];kn.n++;kn.msg='';
  if(c===kn.tg[0]&&r===kn.tg[1]){kn.done=true;kn.msg=t().kBest(kn.n,kn.best);step();if(kn.n===kn.best)addPoint();}
  fillKnight();drawKn();
}

/* ================= Путь батыра · эмоции · Алдар Көсе ================= */
/* Эмоции нигде не сохраняются и никуда не отправляются. В localStorage хранится только число шагов. */
const ruPl=(n,a,b,c)=>{const m=n%10,h=n%100;return m===1&&h!==11?a:m>=2&&m<=4&&(h<12||h>14)?b:c;};
Object.assign(T.ru,{
  trTabs:['Мат в 1 ход','Путь коня','Цена фигур'],
  feelQ:'Как ты себя чувствуешь?',fJoy:'Весело',fSad:'Грустно',fAng:'Злюсь',
  feelA:{
    joy:'Тайбурыл весело ржёт: «И-го-го!» Расскажи дома, что у тебя сегодня получилось.',
    sad:'Грустить можно. Тайбурыл посидит рядом. Хорошо, что ты об этом рассказываешь.',
    ang:'Злиться нормально, даже батыры злятся. Давай подышим, как Тайбурыл после скачки: глубокий вдох носом… и медленный выдох: «фффф». Ещё два раза. Стало чуть легче?'},
  feelLose:{
    joy:'Проигрыш, а настроение хорошее? Это здорово: сыграть было интересно.',
    sad:'Проигрывать грустно, даже Қобыланды бывало грустно. Но партия доиграна до конца, и шаг на Пути батыра всё равно твой.',
    ang:'Злиться после проигрыша нормально. Давай подышим, как Тайбурыл: глубокий вдох носом… и медленный выдох: «фффф». Ещё два раза. Потом, если захочешь, посмотрим, где можно было сыграть иначе.'},
  pathT:'Путь батыра',
  pathRule:'Шаг даётся за каждый урок, задачу или партию, доведённые до конца. Проигрыш тоже считается.',
  pathN:n=>`${n} ${ruPl(n,'шаг','шага','шагов')}`,
  pathNext:(n,r)=>`До звания «${r}»: ещё ${n} ${ruPl(n,'шаг','шага','шагов')}`,
  pathMax:'Весь путь пройден. Теперь ты — Қаһарман!',
  pathMini:(r,n)=>`Путь батыра: <b>${r}</b> · ${n} ${ruPl(n,'шаг','шага','шагов')}`,
  stepT:'+1 шаг на Пути батыра',streakNew:'Начнём новую серию!',streakT:'Дни подряд',streakLead:'День засчитывается за любой пройденный урок, задачу, сказку или партию.',rankT:r=>`Новое звание: ${r}!`,
  gameBtn:'Отметить партию',gameLead:'Была партия на настоящей доске или дома с родителями? Отметь её здесь.',
  gameQ:'Как закончилась партия?',gWin:'Победа',gDraw:'Ничья',gLose:'Проигрыш',gStop:'Не доиграли',
  gStopA:'Ничего страшного! Доиграй следующую партию до конца, и Тайбурыл сделает шаг по Пути батыра.',
  gDoneT:'Партия сыграна!',close:'Готово',
  showMove:'Показать ход',showTxt:'Смотри: нужный ход подсвечен. Теперь сделай этот ход, и задача решена.',
  aldWho:'Говорит Алдар Көсе',aldVal:'Цена батыров в монетах',aldWrong:'Хм, Алдар хитро прищурился… Посчитай монеты ещё раз.',
  aldOk:'Верно! Тебя, как и Алдара, так просто не проведёшь.',aldNext:'Следующая хитрость →',
  pilNote:T.ru.pilNote+' Эмоции, которые выбирает ребёнок после игры, не сохраняются и никуда не отправляются.'
});
Object.assign(T.kz,{
  trTabs:['1 жүрісте мат','Аттың жолы','Фигуралар құны'],
  feelQ:'Қазір көңіл-күйің қалай?',fJoy:'Қуаныштымын',fSad:'Мұңдымын',fAng:'Ашулымын',
  feelA:{
    joy:'Тайбурыл қуана кісінейді: «Иһаһа!» Бүгін не істей алғаныңды үйдегілерге айтып бер.',
    sad:'Мұңаюға болады. Тайбурыл қасыңда отырады. Сезіміңді айтқаның жақсы.',
    ang:'Ашулану — қалыпты нәрсе, батырлар да ашуланады. Шабыстан кейінгі Тайбурылдай тыныс алайық: мұрынмен терең дем ал… баяу дем шығар: «фффф». Тағы екі рет. Сәл жеңілдеді ме?'},
  feelLose:{
    joy:'Жеңілсең де көңілің көтеріңкі ме? Дұрыс: ойын қызықты болды ғой.',
    sad:'Жеңілу мұңды, Қобыланды да мұңайған кездері болған. Бірақ партия соңына дейін ойналды, Батыр жолындағы қадам бәрібір сенікі.',
    ang:'Жеңілгеннен кейін ашулану — қалыпты. Тайбурылдай тыныс алайық: мұрынмен терең дем ал… баяу дем шығар: «фффф». Тағы екі рет. Кейін қаласаң, қай жерде басқаша жүруге болатынын бірге қараймыз.'},
  pathT:'Батыр жолы',
  pathRule:'Соңына дейін жеткізілген әр сабақ, есеп не партия үшін бір қадам беріледі. Жеңіліс те есептеледі.',
  pathN:n=>`${n} қадам`,
  pathNext:(n,r)=>`«${r}» атағына дейін тағы ${n} қадам`,
  pathMax:'Бүкіл жол өтілді. Енді сен — Қаһармансың!',
  pathMini:(r,n)=>`Батыр жолы: <b>${r}</b> · ${n} қадам`,
  stepT:'Батыр жолында +1 қадам',streakNew:'Жаңа серияны бастаймыз!',streakT:'Күн қатарынан',streakLead:'Күн кез келген өткен сабақ, есеп, ертегі немесе партия үшін есептеледі.',rankT:r=>`Жаңа атақ: ${r}!`,
  gameBtn:'Партияны белгілеу',gameLead:'Нағыз тақтада не үйде ата-анаңмен ойнадың ба? Партияны осында белгіле.',
  gameQ:'Партия қалай аяқталды?',gWin:'Жеңіс',gDraw:'Тең ойын',gLose:'Жеңіліс',gStop:'Аяқтамадық',
  gStopA:'Оқасы жоқ! Келесі партияны соңына дейін ойна, сонда Тайбурыл Батыр жолында бір қадам жасайды.',
  gDoneT:'Партия ойналды!',close:'Дайын',
  showMove:'Жүрісті көрсету',showTxt:'Қарашы: керек жүріс белгіленді. Оны өзің жаса, сонда есеп шешіледі.',
  aldWho:'Алдар Көсе айтады',aldVal:'Батырлардың тиынмен құны',aldWrong:'Хм, Алдар қулана көзін қысты… Тиындарды қайта санап көр.',
  aldOk:'Дұрыс! Сені де Алдар сияқты оңай алдай алмайды.',aldNext:'Келесі айла →',
  pilNote:T.kz.pilNote+' Ойыннан кейін бала таңдаған көңіл-күй сақталмайды және ешқайда жіберілмейді.'
});

/* --- Путь батыра --- */
const RANKS=[[0,'Бала'],[3,'Сарбаз'],[8,'Жігіт'],[15,'Батыр'],[25,'Ер батыр'],[40,'Қаһарман']];
let path=0;
const loadPath=()=>{path=0;try{const n=parseInt(LS.getItem('tb-path')||'0',10);if(Number.isInteger(n)&&n>=0&&n<100000)path=n;}catch(e){}};RELOAD.push(loadPath);loadPath();
const savePath=()=>{try{LS.setItem('tb-path',String(path));}catch(e){}};
const rankIdx=n=>{let k=0;RANKS.forEach(([v],i)=>{if(n>=v)k=i;});return k;};
const toastEl=document.createElement('div');toastEl.className='toast';toastEl.setAttribute('role','status');document.body.appendChild(toastEl);
let toastT=null;
function toast(msg){if(streakNote){msg=msg?msg+' · '+streakNote:streakNote;streakNote='';}toastEl.textContent=msg;toastEl.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>toastEl.classList.remove('on'),2600);}
/* ================= стрик: дни подряд, ключ tb-streak (только дата устройства и число) ================= */
let streak={last:'',n:0},streakNote='';
const loadStreak=()=>{streak={last:'',n:0};try{const o=JSON.parse(LS.getItem('tb-streak')||'null');if(o&&/^\d{4}-\d{2}-\d{2}$/.test(o.last)&&Number.isInteger(o.n)&&o.n>0&&o.n<100000)streak={last:o.last,n:o.n};}catch(e){}};RELOAD.push(loadStreak);loadStreak();
const dayKey=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const dayNum=k=>{const p=k.split('-');return Date.UTC(+p[0],+p[1]-1,+p[2])/864e5;};
/* сколько дней серии показывать сейчас: пропущенный день обнуляет показ, но не пишет в хранилище */
function streakShown(){return streak.last&&dayNum(dayKey(new Date()))-dayNum(streak.last)<=1?streak.n:0;}
function touchStreak(){
  const today=dayKey(new Date());if(streak.last===today)return;
  const diff=streak.last?dayNum(today)-dayNum(streak.last):0;
  if(!streak.last)streak.n=1;
  else if(diff===1)streak.n++;
  else if(diff===2&&track()==='puzzles'&&useFreeze(today)){streak.n++;}   /* «мұздату» (трек «Ойнай аламын»): раз в неделю пропуск одного дня не рвёт серию */
  else if(diff>1){streakNote=t().streakNew;streak.n=1;}
  streak.last=today;
  try{LS.setItem('tb-streak',JSON.stringify(streak));}catch(e){}
  syncStreak();
  if(streakNote)setTimeout(()=>{if(streakNote)toast('');},0);
}
/* заморозка серии: tb-frz = {w: понедельник недели, когда она потрачена} */
function useFreeze(today){
  const d=new Date(today+'T12:00:00'),dw=(d.getDay()+6)%7;d.setDate(d.getDate()-dw);const w=dayKey(d);
  let o=null;try{o=JSON.parse(LS.getItem('tb-frz')||'null');}catch(e){}
  if(o&&o.w===w)return false;
  try{LS.setItem('tb-frz',JSON.stringify({w}));}catch(e){}
  return true;
}
const FLAME='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" fill="#E8742A"/><path d="M12 22a3 3 0 0 1-3-3c0-2 2-3 3-5 1 2 3 3 3 5a3 3 0 0 1-3 3z" fill="#F0C766"/></svg>';
const streakLabel=n=>L==='kz'?`${n} күн қатарынан`:`${n} ${ruPl(n,'день','дня','дней')} подряд`;
function syncStreak(){
  const b=$('streak');if(!b)return;const n=streakShown();
  b.hidden=n<1;b.innerHTML=FLAME+'<b>'+n+'</b>';b.title=streakLabel(n);b.setAttribute('aria-label',streakLabel(n));
}
function step(){touchStreak();const r0=rankIdx(path);path++;savePath();const r1=rankIdx(path);if(track()==='puzzles')return;   /* «Батыр жолы» — путь сказочного трека */
  toast(r1>r0?t().rankT(RANKS[r1][1]):t().stepT);}
function pathPanel(){
  const T_=t(),ri=rankIdx(path),nx=RANKS[ri+1];
  return `<section class="box hpath" aria-label="${T_.pathT}">
   <div class="row" style="justify-content:space-between"><h2 style="margin:0">${T_.pathT}</h2><span class="chip">${T_.pathN(path)}</span></div>
   <ol>${RANKS.map(([v,n],i)=>`<li class="${i<=ri?'got':''}${i===ri?' cur':''}"><i>${i===ri?`<svg viewBox="0 0 104 86" aria-hidden="true">${mini}</svg>`:''}</i><b>${n}</b><small>${v}</small></li>`).join('')}</ol>
   <p class="note">${nx?T_.pathNext(nx[0]-path,nx[1]):T_.pathMax}</p>
   <p class="lead" style="font-size:.98rem">${T_.pathRule}</p>
   <div class="row"><button type="button" class="btn btn-red" id="gameBtn">${T_.gameBtn}</button><span class="note" style="flex:1 1 200px">${T_.gameLead}</span></div>
  </section>`;
}

/* --- эмоции после игры --- */
function feelHTML(ctx){
  const T_=t();
  return `<div class="feel" data-ctx="${ctx==='lose'?'lose':'done'}"><b>${T_.feelQ}</b>
   <div class="feelrow">${[['joy',IC_FACE.joy,T_.fJoy],['sad',IC_FACE.sad,T_.fSad],['ang',IC_FACE.ang,T_.fAng]].map(([k,e,l])=>`<button type="button" data-f="${k}" aria-pressed="false"><span aria-hidden="true">${e}</span>${l}</button>`).join('')}</div>
   <p class="feelA" aria-live="polite"></p></div>`;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('.feel [data-f]');if(!b)return;
  const box=b.closest('.feel'),T_=t(),set=box.dataset.ctx==='lose'?T_.feelLose:T_.feelA,k=b.dataset.f;
  if(!Object.prototype.hasOwnProperty.call(set,k))return;
  box.querySelectorAll('[data-f]').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));
  box.querySelector('.feelA').textContent=set[k];
});

/* --- живая партия (на доске / с родителями) --- */
function openGame(){
  const T_=t(),ov=$('ov');
  ov.innerHTML=`<div class="ovc" role="dialog" aria-modal="true" aria-labelledby="gq"><svg viewBox="0 0 104 86" style="width:110px" aria-hidden="true">${mini}</svg>
   <h2 id="gq" style="font-size:1.8rem">${T_.gameQ}</h2>
   <div class="opts" style="justify-content:center">${[['win',T_.gWin],['draw',T_.gDraw],['lose',T_.gLose],['stop',T_.gStop]].map(([k,l])=>`<button type="button" class="btn${k==='stop'?' btn-sm':''}" data-g="${k}">${l}</button>`).join('')}</div></div>`;
  ov.hidden=false;
  const box=ov.querySelector('.ovc');
  box.querySelector('[data-g]').focus();
  box.querySelector('.opts').onclick=e=>{
    const b=e.target.closest('[data-g]');if(!b)return;
    const k=b.dataset.g;
    if(k==='stop'){
      box.innerHTML=`<svg viewBox="0 0 104 86" style="width:110px" aria-hidden="true">${mini}</svg><p>${T_.gStopA}</p><button type="button" class="btn btn-red" id="gClose">${T_.close}</button>`;
    } else {
      step();
      box.innerHTML=`<svg viewBox="0 0 104 86" style="width:110px" aria-hidden="true">${mini}</svg><h2 style="font-size:2rem">${T_.gDoneT}</h2><p><b>${T_.stepT}</b></p>${feelHTML(k==='lose'?'lose':'done')}<button type="button" class="btn btn-red" id="gClose">${T_.close}</button>`;
    }
    $('gClose').onclick=()=>{ov.hidden=true;ov.innerHTML='';render();};
    $('gClose').focus();
  };
}

/* --- Хитрости Алдара Көсе: счёт через цену фигур --- */
const VAL={P:1,N:3,B:3,R:5,Q:9};
const ALD=[
 {pcs:'wrd1 wnb1 wpa2 wpb2',
  q:{ru:'Алдар Көсе считает силу батыров в монетах. Сколько монет стоит белое войско на доске?',kz:'Алдар Көсе батырлардың күшін тиынмен санайды. Тақтадағы ақ әскер қанша тиын тұрады?'},
  opts:['8','10','12'],a:1,
  ex:{ru:'Ладья 5 + конь 3 + две пешки 1 + 1 = 10 монет.',kz:'Тура 5 + ат 3 + екі пешка 1 + 1 = 10 тиын.'}},
 {pcs:'wra1 bng8',
  q:{ru:'Жадный бай говорит: «Отдай мне свою ладью, а я дам тебе коня». Соглашаться?',kz:'Сараң бай айтады: «Тураңды маған бер, мен саған атты беремін». Келісу керек пе?'},
  opts:{ru:['Да, это выгодно','Нет, ладья дороже','Всё равно: они одинаковые'],kz:['Иә, бұл тиімді','Жоқ, тура қымбатырақ','Бәрібір: олар бірдей']},a:1,
  ex:{ru:'Ладья стоит 5, конь — 3. Бай хотел обмануть, но Алдара не проведёшь!',kz:'Тура — 5, ат — 3. Бай алдағысы келді, бірақ Алдарды алдай алмайсың!'}},
 {pcs:'wnd1 bpc7 bpe7 bbf8',
  q:{ru:'Теперь Алдар сам предлагает баю: «Дай мне две пешки и слона, а я отдам тебе коня». Кто выиграл в этом обмене?',kz:'Енді Алдар өзі байға ұсынады: «Маған екі пешка мен пілді бер, мен саған атты беремін». Бұл айырбаста кім ұтты?'},
  opts:{ru:['Алдар','Бай','Никто'],kz:['Алдар','Бай','Ешкім']},a:0,
  ex:{ru:'1 + 1 + 3 = 5 монет, а конь стоит 3. Алдар получил на 2 монеты больше. Вот почему его зовут хитрецом!',kz:'1 + 1 + 3 = 5 тиын, ал ат — 3. Алдар 2 тиын артық алды. Сондықтан оны айлакер дейді!'}},
 {pcs:'wqd1 bra8 brh8',
  q:{ru:'У белых один ферзь. У чёрных две ладьи. Чьё войско дороже?',kz:'Ақтарда бір уәзір бар. Қараларда екі тура бар. Кімнің әскері қымбатырақ?'},
  opts:{ru:['У белых','У чёрных','Поровну'],kz:['Ақтардікі','Қаралардікі','Тең']},a:1,
  ex:{ru:'Ферзь — 9, две ладьи — 5 + 5 = 10. Две ладьи дороже на 1 монету.',kz:'Уәзір — 9, екі тура — 5 + 5 = 10. Екі тура 1 тиынға қымбат.'}},
 {pcs:'wrd4',show:'R',
  q:{ru:'Ладья стоит в центре доски. Сколько клеток она может достать за один ход?',kz:'Тура тақтаның ортасында тұр. Бір жүріспен қанша шаршыға жете алады?'},
  opts:['8','14','16'],a:1,
  ex:{ru:'7 клеток вверх-вниз и 7 влево-вправо: 7 + 7 = 14.',kz:'Жоғары-төмен 7 шаршы, солға-оңға 7 шаршы: 7 + 7 = 14.'}},
 {pcs:'wna1',show:'N',
  q:{ru:'Конь стоит в углу. Сколько у него прыжков?',kz:'Ат бұрышта тұр. Оның қанша секірісі бар?'},
  opts:['2','4','8'],a:0,
  ex:{ru:'Всего 2! А в центре доски у коня 8 прыжков. Хитрость Алдара: держи коня ближе к центру.',kz:'Небәрі 2! Ал тақтаның ортасында аттың 8 секірісі бар. Алдардың айласы: атты ортаға жақын ұста.'}},
 {pcs:'wqd1 wra1 wbh1',
  q:{ru:'Ферзь стоит 9 монет. У Алдара есть ладья и слон. Кого добавить, чтобы получилось столько же?',kz:'Уәзір 9 тиын тұрады. Алдарда тура мен піл бар. Тең болу үшін кімді қосу керек?'},
  opts:{ru:['Пешки','Коня','Ещё ладью'],kz:['Пешканы','Атты','Тағы тураны']},a:0,
  ex:{ru:'5 + 3 = 8. До 9 не хватает 1, а 1 монета — это пешка.',kz:'5 + 3 = 8. 9-ға дейін 1 жетпейді, ал 1 тиын — пешка.'}}
];
let alI=0, al=null; const alDone=new Set();
function reach(kind,c,r){
  const out=[];
  if(kind==='R'){for(let i=0;i<8;i++){if(i!==c)out.push([i,r]);if(i!==r)out.push([c,i]);}}
  else [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]].forEach(([dc,dr])=>{const x=c+dc,y=r+dr;if(x>=0&&x<8&&y>=0&&y<8)out.push([x,y]);});
  return out;
}
function startAldar(){al={pcs:P_(ALD[alI].pcs),ok:false,msg:''};fillAldar();drawAld();}
function drawAld(){
  const c=TB.s/8,z=ALD[alI];let h='';
  if(al.ok&&z.show){const p=al.pcs[0];h=reach(z.show,p.c,p.r).map(([cc,r])=>`<circle cx="${TB.x+cc*c+c/2}" cy="${TB.y+r*c+c/2}" r="${c*.24}" fill="#7FD6C9" fill-opacity=".7" stroke="${C.teal}" stroke-width="3"/>`).join('');}
  $('hl').innerHTML=h;
  $('pcs').innerHTML=al.pcs.slice().sort((a,b)=>a.r-b.r).map(p=>pieceArt(p,c)).join('');
}
function fillAldar(){
  const T_=t(),z=ALD[alI],op=Array.isArray(z.opts)?z.opts:z.opts[L];
  $('tpage').innerHTML=trHead()+`
   <div class="row" style="gap:6px">${ALD.map((_,i)=>`<button type="button" class="pzn ${i===alI?'on':''} ${alDone.has(i)?'ok':''}" data-al="${i}">${i+1}</button>`).join('')}</div>
   <div class="vals"><b>${T_.aldVal}:</b>${['P','N','B','R','Q'].map(k=>`<span>${PNAME[k][L]}<i>${VAL[k]}</i></span>`).join('')}</div>
   <div class="who">${T_.aldWho}</div>
   <div class="tale" style="font-size:1.12rem"><p>${z.q[L]}</p></div>
   <div class="opts">${op.map((o,i)=>`<button type="button" class="btn${al.ok&&i===z.a?' ok':''}" data-o="${i}" ${al.ok?'aria-disabled="true"':''}>${o}</button>`).join('')}</div>
   <div class="msg" id="msg">${al.msg}</div>
   ${al.ok?`<p class="lead">${z.ex[L]}</p>${feelHTML('done')}`:''}
   ${alI<ALD.length-1?`<div class="row"><button type="button" class="btn btn-red btn-sm" id="alNext">${T_.aldNext}</button></div>`:''}
   ${teamBar()}`;
  $('tpage').querySelectorAll('[data-al]').forEach(b=>b.onclick=()=>{alI=+b.dataset.al;startAldar();});
  $('tpage').querySelector('.opts').onclick=e=>{
    const b=e.target.closest('[data-o]');if(!b||al.ok)return;
    if(+b.dataset.o===z.a){al.ok=true;al.msg=T_.aldOk;alDone.add(alI);addPoint();step();fillAldar();drawAld();}
    else{al.msg=T_.aldWrong;fillAldar();const m=$('msg');m.classList.remove('shake');void m.offsetWidth;m.classList.add('shake');}
  };
  if($('alNext'))$('alNext').onclick=()=>{alI++;startAldar();};
  wireTr();
}

/* ================= Задачки Алдара Көсе: математика и логика ================= */
Object.assign(T.ru,{navAld:'Алдар Көсе',aTitle:'Задачки Алдара Көсе',
  aLead:'Задачки на смекалку от Алдара Көсе. Начинай с лёгких.',
  aTabs:['Математика','Логика'],lvl:['5–7 лет','8–10 лет'],
  aWrong:'Не совсем. Алдар подмигивает: прочитай подсказку!',aOk:'Верно! Ты хитрее бая!',aNext:'Следующая задачка →'});
Object.assign(T.kz,{navAld:'Алдар Көсе',aTitle:'Алдар Көсенің есептері',
  aLead:'Алдар Көседен тапқырлық есептері. Жеңілдерінен баста.',
  aTabs:['Математика','Логика'],lvl:['5–7 жас','8–10 жас'],
  aWrong:'Дәл емес. Алдар көз қысады: көмекті оқы!',aOk:'Дұрыс! Сен байдан да айлакерсің!',aNext:'Келесі есеп →'});
ICONS.ald=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 16 C5 8 9 4 12 4 C15 4 19 8 19 16 Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M3 16h18v3H3z" fill="currentColor"/></svg>`;

const AQ={
 math:[
  {lv:0,v:'🐑🐑🐑🐑🐑',
   q:{ru:'Алдар пас овец жадного бая. На лугу было 5 овец, 3 убежали за холм. Сколько овец осталось на лугу?',kz:'Алдар сараң байдың қойын бақты. Шалғында 5 қой болды, 3-еуі төбенің арғы жағына қашып кетті. Шалғында неше қой қалды?'},
   o:['2','3','8'],a:0,
   h:{ru:'Убери 3 овцы из 5 и посчитай остальных.',kz:'5 қойдың 3-еуін алып таста да, қалғанын сана.'},
   e:{ru:'5 − 3 = 2. Остались две овцы. Алдар быстро пригнал остальных, и бай ничего не заметил!',kz:'5 − 3 = 2. Екі қой қалды. Алдар қалғандарын тез айдап әкелді, бай ештеңе байқамады!'}},
  {lv:0,v:'CCCCCC',
   q:{ru:'У Алдара 6 монет. Он поделил их поровну между собой и другом. Сколько монет у каждого?',kz:'Алдарда 6 тиын бар. Ол оларды өзі мен досына тең бөлді. Әрқайсысында неше тиын?'},
   o:['2','3','4'],a:1,
   h:{ru:'Раздай монеты по одной: себе, другу, себе, другу…',kz:'Тиындарды бір-бірден тарат: өзіне, досына, өзіне, досына…'},
   e:{ru:'6 : 2 = 3. По три монеты каждому. С друзьями Алдар всегда делится честно.',kz:'6 : 2 = 3. Әрқайсысына үш тиыннан. Алдар достарымен әрқашан әділ бөліседі.'}},
  {lv:0,v:'🐎',
   q:{ru:'Алдар скачет в соседний аул. Дорога — 10 км, он уже проехал 7. Сколько км осталось?',kz:'Алдар көрші ауылға шауып барады. Жол — 10 шақырым, ол 7 шақырым жүрді. Неше шақырым қалды?'},
   o:['3','7','17'],a:0,
   h:{ru:'От 10 отними 7.',kz:'10-нан 7-ні ал.'},
   e:{ru:'10 − 7 = 3 км. Ещё чуть-чуть, и Алдар будет в гостях!',kz:'10 − 7 = 3 шақырым. Сәл қалды, Алдар қонақта болады!'}},
  {lv:0,v:{t:'2   4   6   8   ?'},
   q:{ru:'Алдар раскладывает монеты кучками: 2, 4, 6, 8… Сколько монет будет в следующей кучке?',kz:'Алдар тиындарды үйіп қояды: 2, 4, 6, 8… Келесі үйіндіде неше тиын болады?'},
   o:['9','10','12'],a:1,
   h:{ru:'Каждый раз Алдар добавляет одно и то же число. Какое?',kz:'Алдар әр жолы бірдей сан қосады. Қандай?'},
   e:{ru:'2, 4, 6, 8 — каждый раз +2. Значит, дальше 8 + 2 = 10.',kz:'2, 4, 6, 8 — әр жолы +2. Демек, келесісі 8 + 2 = 10.'}},
  {lv:1,v:'🐎🐎🐔🐔🐔',
   q:{ru:'Во дворе у бая 2 коня и 3 курицы. Сколько всего ног?',kz:'Байдың ауласында 2 ат пен 3 тауық бар. Барлығы неше аяқ?'},
   o:['10','14','20'],a:1,
   h:{ru:'У коня 4 ноги, у курицы 2. Посчитай отдельно и сложи.',kz:'Аттың 4 аяғы, тауықтың 2 аяғы бар. Бөлек санап, қос.'},
   e:{ru:'Кони: 4 + 4 = 8. Курицы: 2 + 2 + 2 = 6. Всего 8 + 6 = 14.',kz:'Аттар: 4 + 4 = 8. Тауықтар: 2 + 2 + 2 = 6. Барлығы 8 + 6 = 14.'}},
  {lv:1,v:'YYYY',
   q:{ru:'В ауле 4 юрты. В каждой живут 3 человека. Сколько всего людей в ауле?',kz:'Ауылда 4 киіз үй бар. Әрқайсысында 3 адам тұрады. Ауылда барлығы неше адам?'},
   o:['7','12','16'],a:1,
   h:{ru:'3 + 3 + 3 + 3 = ?',kz:'3 + 3 + 3 + 3 = ?'},
   e:{ru:'4 × 3 = 12 человек.',kz:'4 × 3 = 12 адам.'}},
  {lv:1,v:{t:'10   ↔   3 + 3 + 3 + 3'},
   q:{ru:'Бай хитрит: «Дам тебе 10 монет сегодня или по 3 монеты каждый день, 4 дня подряд». Что выбрать Алдару?',kz:'Бай айла жасайды: «Саған бүгін 10 тиын беремін, не болмаса 4 күн бойы күн сайын 3 тиыннан беремін». Алдар қайсысын таңдауы керек?'},
   o:{ru:['10 монет сегодня','По 3 монеты 4 дня','Всё равно'],kz:['Бүгін 10 тиын','4 күн 3 тиыннан','Бәрібір']},a:1,
   h:{ru:'Посчитай: 3 + 3 + 3 + 3 = ? Это больше или меньше 10?',kz:'Санап көр: 3 + 3 + 3 + 3 = ? Бұл 10-нан көп пе, аз ба?'},
   e:{ru:'3 × 4 = 12 монет, а это больше 10. Бай надеялся, что Алдар не умеет считать!',kz:'3 × 4 = 12 тиын, ал бұл 10-нан көп. Бай Алдар санай алмайды деп ойлаған!'}},
  {lv:1,v:'🐎',
   q:{ru:'Алдару 20 лет, его коню 5. Сколько лет будет коню, когда Алдару исполнится 25?',kz:'Алдар 20 жаста, оның аты 5 жаста. Алдар 25 жасқа толғанда, аты неше жаста болады?'},
   o:['10','25','30'],a:0,
   h:{ru:'Сколько лет пройдёт, пока Алдару станет 25? Столько же прибавится и коню.',kz:'Алдар 25 жасқа толғанша неше жыл өтеді? Атқа да сонша жыл қосылады.'},
   e:{ru:'Пройдёт 25 − 20 = 5 лет. Коню тоже прибавится 5: 5 + 5 = 10.',kz:'25 − 20 = 5 жыл өтеді. Атқа да 5 жыл қосылады: 5 + 5 = 10.'}}
 ],
 logic:[
  {lv:0,v:'YYY',
   q:{ru:'Алдар спрятал монету под одной из трёх юрт. Под первой её нет. Под третьей тоже нет. Где монета?',kz:'Алдар тиынды үш киіз үйдің біреуінің астына жасырды. Біріншісінде жоқ. Үшіншісінде де жоқ. Тиын қайда?'},
   o:{ru:['Под первой','Под второй','Под третьей'],kz:['Біріншісінде','Екіншісінде','Үшіншісінде']},a:1,
   h:{ru:'Если две юрты не подходят, какая остаётся?',kz:'Екі киіз үй сәйкес келмесе, қайсысы қалады?'},
   e:{ru:'Первая — нет, третья — нет. Осталась только вторая!',kz:'Біріншісі — жоқ, үшіншісі — жоқ. Тек екіншісі қалды!'}},
  {lv:0,v:'🐎🐑🐎🐑🐎',
   q:{ru:'Алдар выстроил караван: конь, овца, конь, овца, конь… Кто пойдёт следующим?',kz:'Алдар керуен түзеді: ат, қой, ат, қой, ат… Келесі кім жүреді?'},
   o:{ru:['Конь','Овца','Верблюд'],kz:['Ат','Қой','Түйе']},a:1,
   h:{ru:'Посмотри, как они идут по очереди.',kz:'Олардың кезектесіп жүруіне қара.'},
   e:{ru:'Конь и овца идут по очереди. После коня — овца.',kz:'Ат пен қой кезектесіп жүреді. Аттан кейін — қой.'}},
  {lv:0,v:'🐎🐫🐑🦅',
   q:{ru:'Что здесь лишнее?',kz:'Мұнда не артық?'},
   o:{ru:['Конь','Верблюд','Овца','Орёл'],kz:['Ат','Түйе','Қой','Бүркіт']},a:3,
   h:{ru:'Кто из них умеет летать?',kz:'Олардың қайсысы ұша алады?'},
   e:{ru:'Конь, верблюд и овца — домашние животные, они ходят по земле. Орёл (бүркіт) — птица, он летает.',kz:'Ат, түйе, қой — жерде жүретін үй жануарлары. Бүркіт — құс, ол ұшады.'}},
  {lv:0,v:'👦👦👦',
   q:{ru:'Асан старше Үсена. Үсен старше Есена. Кто самый младший?',kz:'Асан Үсеннен үлкен. Үсен Есеннен үлкен. Ең кішісі кім?'},
   o:['Асан','Үсен','Есен'],a:2,
   h:{ru:'Поставь их по порядку: от старшего к младшему.',kz:'Оларды үлкенінен кішісіне қарай ретке қой.'},
   e:{ru:'Асан → Үсен → Есен. Есен младше всех.',kz:'Асан → Үсен → Есен. Есен — ең кішісі.'}},
  {lv:1,v:'🐺🐐🥬',
   q:{ru:'Алдару нужно перевезти через реку волка, козу и капусту. В лодку помещается только кто-то один. Нельзя оставлять волка с козой и козу с капустой. Кого Алдар повезёт первым?',kz:'Алдар өзеннен қасқыр, ешкі және қырыққабатты өткізуі керек. Қайыққа тек біреуі сыяды. Қасқыр мен ешкіні, ешкі мен қырыққабатты бірге қалдыруға болмайды. Алдар алдымен кімді өткізеді?'},
   o:{ru:['Волка','Козу','Капусту'],kz:['Қасқырды','Ешкіні','Қырыққабатты']},a:1,
   h:{ru:'Подумай: кто для кого опасен? Кто есть в обеих опасных парах?',kz:'Ойлан: кім кімге қауіпті? Екі қауіпті жұптың екеуінде де кім бар?'},
   e:{ru:'Если увезти козу, на берегу останутся волк и капуста, а волк капусту не ест. Коза есть в обеих опасных парах, поэтому её везём первой!',kz:'Ешкіні алып кетсе, жағада қасқыр мен қырыққабат қалады, ал қасқыр қырыққабат жемейді. Ешкі екі қауіпті жұптың екеуінде де бар, сондықтан оны бірінші өткіземіз!'}},
  {lv:1,v:null,
   q:{ru:'Бай спрашивает: «Что тяжелее — килограмм пуха или килограмм железа?»',kz:'Бай сұрайды: «Не ауыр — бір келі мамық па, әлде бір келі темір ме?»'},
   o:{ru:['Пух','Железо','Одинаково'],kz:['Мамық','Темір','Бірдей']},a:2,
   h:{ru:'Прочитай вопрос ещё раз, медленно. Сколько весит каждое?',kz:'Сұрақты баяу тағы бір оқы. Әрқайсысы қанша тартады?'},
   e:{ru:'И то и другое весит 1 килограмм! Бай хотел подловить, но Алдар слушает внимательно.',kz:'Екеуі де 1 келі тартады! Бай қақпан құрғысы келді, бірақ Алдар мұқият тыңдайды.'}},
  {lv:1,v:{t:'28'},
   q:{ru:'Сколько месяцев в году имеют 28 дней?',kz:'Жылдың неше айында 28 күн бар?'},
   o:['1','6','12'],a:2,
   h:{ru:'Есть ли месяц, в котором нет 28-го числа?',kz:'28-і жоқ ай бар ма?'},
   e:{ru:'Во всех 12 месяцах есть 28 дней! Просто в некоторых дней ещё больше. Хитрый вопрос в стиле Алдара.',kz:'Барлық 12 айда 28 күн бар! Кейбірінде одан да көп. Алдарша айлалы сұрақ.'}},
  {lv:1,v:null,
   q:{ru:'Позавчера был понедельник. Какой день сегодня?',kz:'Бүрсігүні дүйсенбі болды. Бүгін қай күн?'},
   o:{ru:['Вторник','Среда','Четверг'],kz:['Сейсенбі','Сәрсенбі','Бейсенбі']},a:1,
   h:{ru:'Позавчера — это два дня назад. Шагни от понедельника на два дня вперёд.',kz:'Бүрсігүні — екі күн бұрын. Дүйсенбіден екі күн алға жүр.'},
   e:{ru:'Понедельник → вторник (вчера) → среда (сегодня).',kz:'Дүйсенбі → сейсенбі (кеше) → сәрсенбі (бүгін).'}}
 ]
};
let aTab=0, aI=[0,0], aS=null; const aDone=[new Set(),new Set()];
const aList=()=>aTab===0?AQ.math:AQ.logic;

function aldarFig(){
  let s=person({robe:'#5F8040',trim:'#C9A867',kind:'aldar'});
  s+=`<path d="M-21,-68 l9,-1 l1,9 l-9,1 Z" fill="#C46A3A" ${SW(1.5)}/><path d="M-19,-66 l5,5 M-14,-66 l-5,5" stroke="${C.ink}" stroke-width="1"/>
   <path d="M11,-38 l10,0 l1,9 l-10,0 Z" fill="#D9A53A" ${SW(1.5)}/>
   <ellipse cx="5.5" cy="-100" rx="3.3" ry="3.7" fill="${C.skin}"/><path d="M2.4,-99.6 q3.1,-2.6 6.2,0" stroke="${C.ink}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
   <ellipse cx="0" cy="-90" rx="5.6" ry="2.9" fill="${C.skin}"/><path d="M-4,-91 Q2,-86.5 8,-93" stroke="${C.ink}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
   <path d="M-16,-109 C-14,-128 -6,-137 0,-137 C6,-137 14,-128 16,-109 Z" fill="#F4F0E6" ${SW(2)}/>
   <path d="M-6,-131 Q0,-121 6,-131" fill="none" stroke="#C9A867" stroke-width="1.6"/>
   <path d="M-18,-107 L-16,-116 L-1,-114 L-1,-107 Z M18,-107 L16,-116 L1,-114 L1,-107 Z" fill="${C.ink}"/>`;
  return s;
}
function aVis(v,ok){
  const cx=535,cy=205;let s='';
  if(!v){
    s+=[[-60,30],[-20,40],[20,34],[60,42],[-40,0],[0,10],[40,4]].map(([x,y])=>aCoin(cx+x,cy+y+20,22)).join('');
    s+=`<text x="${cx}" y="${cy-30}" text-anchor="middle" font-family="'Yeseva One', Georgia, serif" font-size="96" fill="${C.redD}">?</text>`;
  } else if(typeof v==='object'){
    s+=`<text x="${cx}" y="${cy+22}" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="${v.t.length>12?44:72}" fill="${C.ink}" style="white-space:pre">${v.t}</text>`;
  } else {
    const tk=Array.from(v),n=tk.length,per=n>5?Math.ceil(n/2):n,rows=Math.ceil(n/per),gap=Math.min(82,380/per);
    tk.forEach((k,i)=>{
      const row=Math.floor(i/per),col=i%per,inRow=Math.min(per,n-row*per);
      const x=cx+(col-(inRow-1)/2)*gap,y=cy+(row-(rows-1)/2)*96;
      if(k==='C')s+=aCoin(x,y,28);
      else if(k==='Y')s+=yurt(x,y+40,.62,i%2===1);
      else s+=`<text x="${x}" y="${y+24}" text-anchor="middle" font-size="64">${k}</text>`;
    });
  }
  return s+(ok?`<polygon class="burst" points="${starPts(cx+170,cy-110,34,15)}" fill="${C.goldL}" ${SW(2.5)}/>`:'');
}
function aCoin(x,y,r){return `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.goldL}" ${SW(2.5)}/><circle cx="${x}" cy="${y}" r="${r*.68}" fill="none" stroke="${C.gold}" stroke-width="2.5"/><rect x="${x-r*.18}" y="${y-r*.18}" width="${r*.36}" height="${r*.36}" fill="none" stroke="${C.ink}" stroke-width="2"/>`;}
function aScene(z,ok){
  let s=land('day')+cloud(140,70,.6)+cloud(700,60,.5);
  s+=G(150,432,1.3,aldarFig());
  s+=`<rect x="308" y="44" width="454" height="330" rx="22" fill="${C.ink}" opacity=".25" transform="translate(4,6)"/>
   <rect x="308" y="44" width="454" height="330" rx="22" fill="${C.cream}" stroke="${ok?C.gold:C.ink}" stroke-width="${ok?6:3}"/>
   <rect x="322" y="58" width="426" height="302" rx="14" fill="none" stroke="${C.gold}" stroke-width="2" stroke-dasharray="4 5"/>`;
  s+=aVis(z.v,ok);
  return svg(s,t().aTitle);
}
function renderAldar(){
  app.innerHTML=`<div class="spread"><div class="scene" id="aScene"></div><section class="page paper" aria-live="polite" id="apage"></section></div>`;
  startAld();
}
function startAld(){aS={ok:false,msg:'',hint:false};fillAld();}
function fillAld(){
  const T_=t(),list=aList(),i=aI[aTab],z=list[i],op=Array.isArray(z.o)?z.o:z.o[L];
  $('aScene').innerHTML=aScene(z,aS.ok);
  $('apage').innerHTML=`<div class="head"><div class="meta">${T_.aLead}</div></div><h1>${T_.aTitle}</h1>
   <div class="tabs" role="tablist" style="border:0;padding:0">${T_.aTabs.map((x,k)=>`<button type="button" data-at="${k}" ${k===aTab?'aria-current="true"':''}>${x}</button>`).join('')}</div>
   ${aldRow(list,i)}
   <div class="row" style="gap:10px"><span class="chip">${T_.lvl[z.lv]}</span><span class="who" style="margin:0">${T_.aldWho}</span></div>
   <div class="tale" style="font-size:1.14rem"><p>${z.q[L]}</p></div>
   <div class="opts">${op.map((o,k)=>`<button type="button" class="btn${aS.ok&&k===z.a?' ok':''}" data-o="${k}" ${aS.ok?'aria-disabled="true"':''}>${o}</button>`).join('')}</div>
   <div class="msg" id="msg">${aS.msg}</div>
   ${aS.hint&&!aS.ok?`<p class="lead" style="font-weight:700;color:var(--indigo)">${IC_BULB} ${z.h[L]}</p>`:''}
   ${aS.ok?`<p class="lead">${z.e[L]}</p>${feelHTML('done')}`:''}
   <div class="row">${!aS.ok&&!aS.hint?`<button type="button" class="btn btn-sm" id="aHint">${IC_BULB} ${T_.hint}</button>`:''}
   ${i<list.length-1?`<button type="button" class="btn btn-red btn-sm" id="aNext">${T_.aNext}</button>`:''}</div>`;
  const pg=$('apage');
  pg.querySelectorAll('[data-at]').forEach(b=>b.onclick=()=>{aTab=+b.dataset.at;startAld();});
  pg.querySelectorAll('[data-aq]').forEach(b=>b.onclick=()=>{aI[aTab]=+b.dataset.aq;startAld();});
  pg.querySelector('.opts').onclick=e=>{
    const b=e.target.closest('[data-o]');if(!b||aS.ok)return;
    if(+b.dataset.o===z.a){aS.ok=true;aS.msg=T_.aOk;aDone[aTab].add(i);saveAld();step();fillAld();}
    else{aS.msg=T_.aWrong;aS.hint=true;fillAld();const m=$('msg');m.classList.remove('shake');void m.offsetWidth;m.classList.add('shake');}
  };
  if($('aHint'))$('aHint').onclick=()=>{aS.hint=true;fillAld();};
  if($('aNext'))$('aNext').onclick=()=>{aI[aTab]++;startAld();window.scrollTo({top:0,behavior:RM?'auto':'smooth'});};
}

/* ================= методика: шах и мат, сарбаз, защита, названия ================= */
Object.assign(T.ru,{
  pawnStraight:'Прямо пешка не бьёт — только наискосок!',ownPiece:'Здесь стоит свой. Вставать на своих нельзя, выбери другую клетку.',
  captured:'Есть! Пешка бьёт наискосок.',ateRook:'Ладья попалась! Напала и сама попалась.',promoted:'Пешка дошла до края и стала ферзём!',
  phaseOk:'Король спасён! Теперь следующий способ.',right:'Верно!',takeTumar:'Забрать тұмар',realL:'По-английски:',
  needCheck:'Ещё не знаешь, что такое шах и мат? Сначала пройди урок «Шах и мат».',openCheck:'Открыть урок',
  orderWhy:'Почему начинаем с ладьи, а не с пешки? У ладьи самый простой ход: только прямо. Пешка по правилам самая сложная: ходит прямо, а бьёт наискосок, первым ходом может пойти на две клетки, а на краю доски превращается в другую фигуру. Поэтому она идёт ближе к концу, когда дети уже уверенно двигают фигуры. Сказка помогает запомнить фигуры, а настоящие шахматные названия (король, ферзь, ладья, слон, конь, пешка) ребёнок учит с первого урока, чтобы легко перейти в шахматный кружок.'
});
Object.assign(T.kz,{
  pawnStraight:'Пешка тура жемейді — тек қиғаш!',ownPiece:'Бұл жерде өзіміздікі тұр. Өз фигураңның орнына тұруға болмайды, басқа шаршыны таңда.',
  captured:'Жедің! Пешка қиғаш жейді.',ateRook:'Тура ұсталды! Шабуылдап келіп, өзі ұсталды.',promoted:'Пешка шетке жетіп, уәзір болды!',
  phaseOk:'Патша құтқарылды! Енді келесі тәсіл.',right:'Дұрыс!',takeTumar:'Тұмарды алу',realL:'Ағылшынша:',
  needCheck:'Шах пен мат деген не екенін әлі білмейсің бе? Алдымен «Шах пен мат» сабағын өт.',openCheck:'Сабақты ашу',
  orderWhy:'Неге пешкадан емес, турадан бастаймыз? Тураның жүрісі ең қарапайым: тек түзу. Ал пешка ереже бойынша ең күрделі: тура жүреді, бірақ қиғаш жейді, алғашқы жүрісінде екі шаршы жүре алады, ал тақта шетінде басқа фигураға айналады. Сондықтан ол балалар фигураларды сенімді жүргізе бастағанда, соңына қарай келеді. Ертегі фигураларды есте сақтауға көмектеседі, ал шахматтың нағыз атауларын (патша, уәзір, тура, піл, ат, пешка) бала бірінші сабақтан бастап үйренеді — шахмат үйірмесіне өту оңай болады.'
});
const INTL={rook:'Rook',bishop:'Bishop',queen:'Queen',king:'King',knight:'Knight',pawn:'Pawn'};
const CHECK_I=LESSONS.findIndex(l=>l.id==='check');
PIECE.check={art:()=>person(as(WHITE,{kind:'khan',elder:true})),k:1};
PHYS.check={ru:'Игра «Шах!»: ведущий-ладья показывает рукой на одного ребёнка-короля и говорит «Шах!». Король быстро делает шаг в сторону, и все хлопают. Потом ведущим становится другой ребёнок.',
            kz:'«Шах!» ойыны: жүргізуші-тура бір бала-патшаны қолымен көрсетіп, «Шах!» дейді. Патша тез бір қадам бүйірге басады, бәрі қол соғады. Сосын басқа бала жүргізуші болады.'};
TEACH.push({real:{ru:'Шах и мат',kz:'Шах пен мат'},
  goal:{ru:'Шах — нападение на короля. Три защиты: уйти, закрыться, взять нападающего. Мат — шах, от которого нет защиты: партия окончена. Пат — королю не напали, но ходить некуда: ничья.',kz:'Шах — патшаға шабуыл. Үш қорғаныс: кету, жабылу, шабуыл жасағанды жеу. Мат — қорғанысы жоқ шах: партия бітті. Пат — патшаға шабуыл жоқ, бірақ жүретін жер жоқ: тең ойын.'},
  phys:{ru:'Игра «Шах!»: ведущий говорит «Шах!» и показывает на короля, король отступает на шаг.',kz:'«Шах!» ойыны: жүргізуші «Шах!» деп патшаны көрсетеді, патша бір қадам шегінеді.'}});
/* почему это мат — объяснение после каждой задачи */
const WHY=[
 {ru:'Ладья напала на короля по линии — это шах. Король уйти не может: впереди его же пешки, а клетки сбоку тоже на линии ладьи. Закрыться нечем, съесть ладью нельзя. Мат!',
  kz:'Тура патшаға сызық бойымен шабуыл жасады — бұл шах. Патша кете алмайды: алдында өз пешкалары, ал бүйірдегі шаршылар да тураның сызығында. Жабылатын ешкім жоқ, тураны жеуге болмайды. Мат!'},
 {ru:'Ферзь напал по линии — это шах. Соседняя клетка тоже на линии ферзя, а клетки снизу сторожит белый король. Спастись некуда — мат! Если бы ферзь встал в другое место, чёрный король нашёл бы свободную клетку. Тогда был бы просто шах, а не мат.',
  kz:'Уәзір сызық бойымен шабуыл жасады — бұл шах. Көрші шаршы да уәзірдің сызығында, ал төменгі шаршыларды ақ патша күзетіп тұр. Құтылатын жер жоқ — мат! Егер уәзір басқа жерге тұрса, қара патша бос шаршы табар еді. Онда бұл мат емес, жай шах болар еді.'},
 {ru:'Конь напал на короля прыжком — это шах. От прыжка не закроешься: конь перепрыгивает всех. А уйти королю некуда, вокруг стоят его же друзья. Мат!',
  kz:'Ат патшаға секіріспен шабуыл жасады — бұл шах. Секірістен жабыла алмайсың: ат бәрінің үстінен секіреді. Ал патшаның қашатын жері жоқ, айналасында өз достары тұр. Мат!'},
 {ru:'Ферзь напал вплотную — это шах. Король хотел бы его съесть, но нельзя: ферзя защищает слон. Если король съест ферзя, слон сразу нападёт на него, а королю вставать под удар нельзя. Уйти тоже некуда — мат!',
  kz:'Уәзір тап жанынан шабуыл жасады — бұл шах. Патша оны жегісі келеді, бірақ болмайды: уәзірді піл қорғап тұр. Патша уәзірді жесе, піл бірден оған шабуыл жасайды, ал патша соққы астындағы шаршыға тұра алмайды. Қашатын жер де жоқ — мат!'},
 {ru:'Одна ладья не пускает короля вниз, вторая напала сверху — это шах. Все клетки рядом с королём под ударом, закрыться нечем. Мат!',
  kz:'Бір тура патшаны төмен жібермейді, екіншісі жоғарыдан шабуыл жасады — бұл шах. Патшаның жанындағы барлық шаршы соққы астында, жабылатын ешкім жоқ. Мат!'}
];
PUZ.forEach((z,i)=>{z.why=WHY[i];});

/* ================= две тропы: шахматы и Алдар Көсе; легенды; курс математики ================= */
Object.assign(T.ru,{
  homeT:'Во что сегодня играем?',homeLead:'Выбери тропу. Передумаешь — кнопка «Сменить тропу» всегда наверху.',
  hChessT:'Шахматы с Тайбурылом',hChessD:'Қобыланды и его конь учат, как ходят фигуры. {P_URO}, задачи и легенды.',
  hAldT:'Математика и логика с Алдаром Көсе',hAldD:'Алдар Көсе снова обхитрил бая, и каждый раз с помощью счёта. {P_SKZ} с задачками.',
  hAge:'5–10 лет',hGo:'Начать',
  navHome:'Сменить тропу',navLeg:'Легенды',navAmap:'Тропа Алдара',navTrain:'Тренажёр',
  coachK:'Ведёт Қобыланды батыр',coachE:'Ведёт Ер Төстік со своим беркутом',coachSub:'Повторяйте за мной!',
  promoQ:'Пешка дошла до края! Кем она станет?',
  legT:'Легенды шахматной степи',legTabs:['Сказки о правилах','Шахматные легенды'],hlegLead:'Это было на самом деле: настоящие партии и рекорды. Қобыланды пересказывает их по-своему.',srcL:'Откуда история:',legLead:'Короткие сказки о хитрых правилах: как пешка становится ферзём, что такое вечный шах и когда мат невозможен.',
  legOpen:'Читать',legRead:'Прочитано ✓',legPage:(i,n)=>`Легенда · ${i} из ${n}`,legBack:'✕ К легендам',legDone:'Дочитали',
  promoPick:'Нажми, кем станет пешка:',
  amapT:'Тропа Алдара Көсе',amapLead:'{P_SKZ} про Алдара и жадного бая. В каждой Алдар пускает в ход новый приём счёта.',
  aLessonOf:(i,n)=>`Сказка ${i} из ${n}`,aSteps:['Сказка','Физминутка','Задачи'],toTasks:'К задачам →',toAmap:'✕ К тропе',
  aNextTask:'Следующая задача →',aFinish:'Получить тұмар',aDoneH:'Ура!',aDoneT:n=>`Сказка «${n}» пройдена`,
  aDoneP:'Алдар доволен: бай опять остался ни с чем.',toTrail:'К тропе',nextTale:'Следующая сказка'
});
Object.assign(T.kz,{
  homeT:'Бүгін не ойнаймыз?',homeLead:'Соқпақты таңда. Ойың өзгерсе, жоғарыда «Соқпақты ауыстыру» батырмасы бар.',
  hChessT:'Тайбурылмен шахмат',hChessD:'Қобыланды мен оның тұлпары фигуралардың қалай жүретінін үйретеді. {N_LES} сабақ, есептер мен аңыздар.',
  hAldT:'Алдар Көсемен математика және логика',hAldD:'Алдар Көсе байды тағы алдады, әр жолы санаудың арқасында. Есептері бар {N_ALE} ертегі.',
  hAge:'5–10 жас',hGo:'Бастау',
  navHome:'Соқпақты ауыстыру',navLeg:'Аңыздар',navAmap:'Алдар соқпағы',navTrain:'Жаттықтырғыш',
  coachK:'Жүргізеді: Қобыланды батыр',coachE:'Жүргізеді: Ер Төстік пен оның бүркіті',coachSub:'Менің артымнан қайталаңдар!',
  promoQ:'Пешка шетке жетті! Ол кім болады?',
  legT:'Шахмат даласының аңыздары',legTabs:['Ереже ертегілері','Шахмат аңыздары'],hlegLead:'Бұлар шынымен болған: нағыз партиялар мен рекордтар. Қобыланды оларды өзінше айтып береді.',srcL:'Оқиға қайдан:',legLead:'Айлалы ережелер туралы қысқа ертегілер: пешка қалай уәзірге айналады, мәңгі шах деген не және мат қою қашан мүмкін емес.',
  legOpen:'Оқу',legRead:'Оқылды ✓',legPage:(i,n)=>`Аңыз · ${i}/${n}`,legBack:'✕ Аңыздарға',legDone:'Оқып шықтық',
  promoPick:'Пешка кім болатынын таңда:',
  amapT:'Алдар Көсенің соқпағы',amapLead:'Алдар мен сараң бай туралы {N_ALE} ертегі. Әрқайсысында Алдар санаудың жаңа тәсілін қолданады.',
  aLessonOf:(i,n)=>`Ертегі · ${i}/${n}`,aSteps:['Ертегі','Сергіту сәті','Есептер'],toTasks:'Есептерге →',toAmap:'✕ Соқпаққа',
  aNextTask:'Келесі есеп →',aFinish:'Тұмарды алу',aDoneH:'Алақай!',aDoneT:n=>`Сен «${n}» ертегісін өттің`,
  aDoneP:'Алдар риза: бай тағы құр алақан қалды.',toTrail:'Соқпаққа',nextTale:'Келесі ертегі'
});
ICONS.home=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h13l-3-3 M20 16H7l3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
ICONS.leg=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5c3-1 5-1 8 1 3-2 5-2 8-1v14c-3-1-5-1-8 1-3-2-5-2-8-1z M12 6v14" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`;
ICONS.amap=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20c0-6 14-4 14-10 0-3-3-5-6-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 3"/><circle cx="5" cy="20" r="2" fill="currentColor"/><path d="M13 2l-3 3 3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/* --- тропа (режим) --- */
let mode=null;
try{const m=localStorage.getItem('tb-mode');if(m==='chess'||m==='aldar')mode=m;}catch(e){}
const setMode=m=>{mode=m;try{localStorage.setItem('tb-mode',m);}catch(e){}};
const ALDAR_VIEWS=['amap','alesson','aldar'];
/* --- трек: 'tales' (сказки, карта) или 'puzzles' (тренажёр задач). Выбор на первом экране, меняется в «Баптаулар».
   trackForced — трек группы ребёнка, вошедшего по коду (сильнее выбора на устройстве) --- */
let trackPref='tales',trackForced=null;
try{if(localStorage.getItem('tb-track')==='puzzles')trackPref='puzzles';}catch(e){}
const track=()=>trackForced||trackPref;
const PT_VIEWS=['ptrain','play','intro','space','adult','group','parent','teacher'];
const PT_VIEWS_GROUP=PT_VIEWS.filter(v=>v!=='play'); /* ребёнок группы «играющих»: только тренажёр и задания */
function setTrack(k){trackPref=k==='puzzles'?'puzzles':'tales';try{localStorage.setItem('tb-track',trackPref);}catch(e){}
  /* смена трека: шапка и меню на месте, содержимое плавно появляется (brand.css → .tb-swap) */
  const ap=$('app');if(ap){ap.classList.add('tb-swap');setTimeout(()=>ap.classList.remove('tb-swap'),400);}
  clearTimers();view=track()==='puzzles'?'ptrain':'map';if(window.TBTrainer&&view==='ptrain'){TBTrainer.home();return;}render();window.scrollTo({top:0});}
if(!location.hash)view=TBR.isNewVisitor()?'intro':track()==='puzzles'?'ptrain':mode==='aldar'?'amap':'map';
/* реклама /?src=… (screen.js): «Тағы есеп шешу» → #puzzles — трек «Ойнай аламын», сразу набор «мат в 1 ход»; «Тайбурыл туралы» → #about — лендинг */
let openPzSet=null;
if(h0==='puzzles'){trackPref='puzzles';try{localStorage.setItem('tb-track','puzzles');localStorage.setItem('tb-intro','1');}catch(e){}view='ptrain';openPzSet='mateIn1-1';}
else if(h0==='about')view='intro';
/* «Жылдам»: челлендж /c/<slug> → /?c=<slug>; ссылка из карточки «Бөлісу» → /?src=share — трек «Ойнай аламын», сразу Жылдам */
let openHype=null;
{const qp=new URLSearchParams(location.search),cs=(qp.get('c')||'').toLowerCase(),sh=qp.get('src')==='share';
  if(/^[a-z0-9][a-z0-9-]{0,30}[a-z0-9]$/.test(cs))openHype={event:cs};else if(sh)openHype={share:1};
  if(openHype){if(!trackForced){trackPref='puzzles';try{localStorage.setItem('tb-track','puzzles');localStorage.setItem('tb-intro','1');}catch(e){}}view='ptrain';}
  if(sh){try{if(!sessionStorage.getItem('tb-src-share')){sessionStorage.setItem('tb-src-share','1');fetch('/api/src',{method:'POST',credentials:'omit',headers:{'content-type':'application/json'},body:JSON.stringify({src:'share',ev:'open'})}).catch(()=>{});}}catch(e){}
    qp.delete('src');try{history.replaceState(null,'',location.pathname+(qp.toString()?'?'+qp:'')+location.hash);}catch(e){}}}
if(h0==='puzzles'||h0==='about')try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
if(window.TBSpace&&TBSpace.wantsWho())view='space'; /* устройство вошло по коду группы/семьи: каждый раз сначала «Кім ойнайды?» */
const ERT={robe:'#2C6E8E',trim:C.gold,kind:'ert'};
function eagle(){
  const S=SW(1.8);
  return `<path d="M-4,-2 L-11,15 L5,15 L6,-2 Z" fill="#4A3322" ${S}/>
  <path d="M-12,-30 C-15,-12 -6,0 4,0 C14,-2 16,-16 10,-30 C6,-39 -8,-39 -12,-30 Z" fill="#7A5230" ${S}/>
  <path d="M0,-28 C6,-22 8,-10 4,-2 C2,-10 0,-18 0,-28 Z" fill="#A87B4C"/>
  <path d="M-12,-28 C-19,-13 -12,3 3,4 C-4,-8 -6,-20 -12,-28 Z" fill="#5E3E22" ${S}/>
  <path d="M-11,-20 q4,4 3,9 M-12,-12 q4,4 4,8" fill="none" stroke="#7A5230" stroke-width="1.4" stroke-linecap="round"/>
  <circle cx="2" cy="-38" r="8.5" fill="#C99A5B" ${S}/>
  <path d="M9,-41 C15,-41 16,-34 11.5,-33 L9.5,-36 Z" fill="#E3B23C" ${SW(1.4)}/>
  <circle cx="5" cy="-40.5" r="1.7" fill="${C.ink}"/><circle cx="5.5" cy="-41.1" r=".55" fill="#fff"/>
  <path d="M1,-44.5 q3,-1.5 6,0" fill="none" stroke="${C.ink}" stroke-width="1.2" stroke-linecap="round"/>
  <path d="M-3,0 l-2,4 M0,0 l0,4.5 M3,0 l2,4" stroke="#E3B23C" stroke-width="2" stroke-linecap="round"/>`;
}
function ertFig(){
  const r=ERT.robe,d='M17,-80 C26,-86 32,-96 34,-103';
  return person(as(ERT,{armR:false}))
   +`<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="14" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${r}" stroke-width="9.5" stroke-linecap="round"/>
   <path d="M32.2,-99 L34.4,-104.6" stroke="${ERT.trim}" stroke-width="10.5"/>
   <ellipse cx="35.5" cy="-109" rx="7.5" ry="6.5" fill="#6B4A2A" ${SW(2)}/>
   <g transform="translate(37,-114)">${eagle()}</g>`;
}

function navItems(T_){
  if(view==='home')return [];
  const it=mode==='aldar'?[['amap',T_.navAmap,ICONS.amap],['tasks',T_.navTasks,ICONS.ald]]
    :[['map',T_.navMap,ICONS.map],['tumar',T_.navTumar,ICONS.tumar],['tasks',T_.navTasks,ICONS.trial],['play',T_.navPlay,ICONS.play],['legends',T_.navLeg,ICONS.leg],['teacher',T_.navTeach,ICONS.teach]];
  it.push(['home',T_.navHome,ICONS.home]);
  return it;
}

/* --- стартовый экран --- */
function homeChessSVG(){
  return land('day')+sun(670,92,30)+cloud(160,86,.8)+cloud(470,64,.6)+yurt(110,352,.6,false)+yurt(700,350,.6,true)
    +G(410,432,2.3,horse(TAI,rider()))+flowers([[60,430],[740,434,1]]);
}
function homeAldarSVG(){
  let s=land('day')+cloud(130,76,.7)+cloud(640,60,.5);
  s+=`<g><path d="M452,330 L452,410 M708,330 L708,410" stroke="${C.wood}" stroke-width="10" stroke-linecap="round"/>
   <rect x="420" y="96" width="320" height="240" rx="16" fill="${C.wood}" ${SW(3)}/>
   <rect x="436" y="112" width="288" height="208" rx="10" fill="#2F4A3A" ${SW(2)}/>
   <text x="580" y="170" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="40" fill="${C.cream}">3 + 2 = 5</text>
   <text x="580" y="228" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="40" fill="${C.goldL}">6 : 2 = 3</text>
   <text x="580" y="290" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="40" fill="${C.cream}">2 · 4 · 6 · ?</text></g>`;
  s+=aCoin(300,410,16)+aCoin(336,416,16)+aCoin(318,394,16);
  s+=G(190,432,1.75,aldarFig());
  return s;
}
function renderHome(){
  const T_=t();
  app.innerHTML=`<div class="home paper">${whoBar('kid')}<div><h1>${T_.homeT}</h1><p class="lead" style="margin-top:6px">${T_.homeLead}</p></div>
   ${korBanner(T_)}
   <div class="home-cards">
    <article class="hcard"><div class="hscene">${svg(homeChessSVG(),T_.hChessT)}</div>
     <div class="hbody"><span class="chip">${T_.hAge}</span><h2>${T_.hChessT}</h2><p>${T_.hChessD}</p><button type="button" class="btn btn-red" data-m="chess">${T_.hGo} →</button></div></article>
    <article class="hcard"><div class="hscene">${svg(homeAldarSVG(),T_.hAldT)}</div>
     <div class="hbody"><span class="chip">${T_.hAge}</span><h2>${T_.hAldT}</h2><p>${T_.hAldD}</p><button type="button" class="btn btn-red" data-m="aldar">${T_.hGo} →</button></div></article>
    <article class="hcard"><div class="hscene">${svg(homeTasksSVG(),T_.hTasksT)}</div>
     <div class="hbody"><span class="chip">${T_.hTasksAge}</span><h2>${T_.hTasksT}</h2><p>${T_.hTasksD}</p><button type="button" class="btn btn-red" data-m="tasks">${T_.hGo} →</button></div></article>
   </div><div id="authHome"></div></div>`;
  if(window.TBAuth)TBAuth.mountHome($('authHome'));
  $('toKor').onclick=()=>{view='korkyt';render();window.scrollTo({top:0});};
  app.querySelector('.home-cards').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;const m=b.dataset.m;if(m==='tasks')view='tasks';else{setMode(m);view=m==='aldar'?'amap':'map';}render();window.scrollTo({top:0});};
}

/* --- физминутку ведёт герой --- */
function coachHTML(){
  const T_=t(),ert=view==='alesson';
  return `<div class="coach"><svg viewBox="${ert?'-30 -170 92 98':'-36 -160 72 86'}" aria-hidden="true">${ert?ertFig():person(KOB)}</svg><div><b>${ert?T_.coachE:T_.coachK}</b><span>${T_.coachSub}</span></div></div>`;
}

/* --- сарбаз выбирает, кем стать --- */
const PROMO=[['queen',{ru:'Ферзём',kz:'Уәзір'},{ru:'Пешка стала ферзём!',kz:'Пешка уәзір болды!'}],
  ['rook',{ru:'Ладьёй',kz:'Тура'},{ru:'Пешка стала ладьёй!',kz:'Пешка тура болды!'}],
  ['bishop',{ru:'Слоном',kz:'Піл'},{ru:'Пешка стала слоном!',kz:'Пешка піл болды!'}],
  ['knight',{ru:'Конём',kz:'Ат'},{ru:'Пешка стала конём!',kz:'Пешка ат болды!'}]];
function showPromo(){
  const T_=t(),msg=$('msg');if(!msg||!G_)return;
  msg.innerHTML=`${T_.promoQ}<div class="opts" style="margin-top:8px">${PROMO.map(([k,n])=>`<button type="button" class="btn btn-sm" data-pk="${k}">${n[L]}</button>`).join('')}</div>`;
  msg.querySelector('.opts').onclick=e=>{
    const b=e.target.closest('[data-pk]');if(!b||G_.promoted)return;
    const pr=PROMO.find(x=>x[0]===b.dataset.pk);
    G_.promoted=true;G_.promoKind=pr[0];redrawBoard();
    const x=BX+G_.pos[0]*G_.c+G_.c/2,y=BY+G_.pos[1]*G_.c+G_.c/2;
    $('fx').innerHTML=`<polygon class="burst" points="${starPts(x,y,G_.c*.36,G_.c*.16)}" fill="${C.goldL}" ${SW(2)}/>`;
    msg.textContent=pr[2][L];
    setTimeout(phaseDone,RM?50:1400);
  };
}
(()=>{const pw=LESSONS.find(l=>l.id==='pawn');
  pw.task={ru:'Чёрная пешка загородила дорогу. Съешь другую наискосок, доведи свою пешку до края и выбери, кем она станет!',kz:'Қара пешка жолды бөгеп тұр. Екіншісін қиғаш жеп, өз пешкаңды шетке жеткіз де, кім болатынын таңда!'};
  pw.outro={ru:'Пешка ходит прямо, а бьёт наискосок. На краю доски она может стать кем угодно, кроме короля.',kz:'Пешка тура жүреді, ал қиғаш жейді. Тақтаның шетінде ол кез келген фигураға айнала алады, тек патша бола алмайды.'};})();

/* --- легенды шахматной степи --- */
const LEG=[
 {id:'promo',icon:'pawn',name:{ru:'Мечта пешки',kz:'Пешканың арманы'},sub:{ru:'Кем может стать пешка на краю доски',kz:'Тақта шетінде пешка кім бола алады'},
  pages:[
   {pos:'wpe5 wkc1 bkh5',marks:[['e6','ok'],['e7','ok'],['e8','ok']],
    t:{ru:'Жил-был маленький сарбаз (в шахматах — пешка). Он шагал только вперёд и всё время мечтал: «Вот дойду до края степи — и стану кем захочу!»',kz:'Ертеде кішкентай сарбаз (шахматта — пешка) болыпты. Ол тек алға жүріп, үнемі армандайтын: «Даланың шетіне жетсем — қалағаныма айналамын!»'},
    q:{ru:['Куда может ходить сарбаз?','Только вперёд. Назад сарбазы не ходят!'],kz:['Сарбаз қайда жүре алады?','Тек алға. Сарбаздар артқа жүрмейді!']}},
   {pos:'wpe7 wkc1 bkh5',act:'promo',marks:[['e8','ok']],
    t:{ru:'И вот сарбаз дошёл до края! Теперь он может стать ферзём (ханшей), ладьёй (башней), слоном (лучником) или конём. Только королём (ханом) стать нельзя: король у аула один.',kz:'Міне, сарбаз шетке жетті! Енді ол уәзір (ханым), тура (мұнара), піл (садақшы) немесе ат бола алады. Тек патша (хан) бола алмайды: ауылдың патшасы біреу.'},
    q:{ru:['Почему чаще всего сарбаз становится ханшей?','Потому что ханша самая сильная: она ходит и как башня, и как лучник.'],kz:['Неге сарбаз көбінесе ханым болады?','Өйткені ханым ең күшті: ол мұнарадай да, садақшыдай да жүреді.']}},
   {pos:'wqe8 wkc1 bkh5',done:true,
    t:{ru:'Вот так маленький сарбаз стал ханшей. Поэтому сарбазов зря не отдают: любой из них может однажды дойти до края.',kz:'Осылай кішкентай сарбаз ханымға айналды. Сондықтан сарбаздарды бекер бермейді: кез келгені бір күні шетке жетуі мүмкін.'},
    q:{ru:['Сколько сарбазов у каждого аула?','Восемь! И каждый может стать ханшей.'],kz:['Әр ауылда неше сарбаз бар?','Сегіз! Әрқайсысы ханым бола алады.']}}]},
 {id:'perpetual',icon:'queen',name:{ru:'Вечный шах',kz:'Мәңгі шах'},sub:{ru:'Как один ферзь спас аул от поражения',kz:'Бір уәзір ауылды жеңілістен қалай құтқарды'},
  pages:[
   {pos:'wka1 wpa2 wpb2 wqf8 bkh8 bph6 bpg7 bqc3 bre2',marks:[['h8','atk'],['h7','ok']],
    t:{ru:'Однажды белый аул попал в беду: у чёрных было большое войско, а у белых — одна ханша (ферзь). «Проиграем!» — испугались белые. Но ханша не растерялась: «Я не дам чёрному хану (королю) покоя!» Шах! Хану пришлось отойти в сторону.',kz:'Бірде ақ ауыл қиын жағдайға тап болды: қараларда үлкен әскер бар, ал ақтарда — бір ғана ханым (уәзір). «Жеңілеміз!» — деп қорықты ақтар. Бірақ ханым сасқан жоқ: «Қара ханға (патшаға) тыныштық бермеймін!» — деді. Шах! Хан бір жаққа шегінуге мәжбүр болды.'},
    q:{ru:['Как хан спасся от шаха?','Он отошёл на соседнюю клетку.'],kz:['Хан шахтан қалай құтылды?','Ол көрші шаршыға шегінді.']}},
   {pos:'wka1 wpa2 wpb2 wqf5 bkh7 bph6 bpg7 bqc3 bre2',marks:[['h7','atk'],['h8','ok']],
    t:{ru:'А ханша снова: шах! Хан вернулся назад. Ханша опять: шах! Хан снова отошёл. Так они бегали туда-сюда, а чёрное войско не успевало сделать ни одного хода.',kz:'Ал ханым тағы: шах! Хан артқа оралды. Ханым тағы да: шах! Хан қайта шегінді. Олар осылай әрі-бері жүгірді, ал қара әскер бірде-бір жүріс жасай алмады.'},
    q:{ru:['Почему чёрные не могли напасть?','Каждый раз им приходилось спасать хана от шаха.'],kz:['Неге қаралар шабуыл жасай алмады?','Әр жолы оларға ханды шахтан құтқару керек болды.']}},
   {pos:'wka1 wpa2 wpb2 wqf8 bkh8 bph6 bpg7 bqc3 bre2',marks:[['h8','atk']],
    t:{ru:'Тогда пришёл аксакал и сказал: «Одно и то же повторилось три раза. Значит — ничья, мир!» Это называется вечный шах. Белые были почти проиграны, а ушли с ничьей.',kz:'Сонда ақсақал келіп: «Бір жағдай үш рет қайталанды. Демек — тең ойын, татулық!» — деді. Мұны мәңгі шах дейді. Ақтар жеңілуге шақ қалған еді, бірақ тең ойынмен шықты.'},
    q:{ru:['Когда партия с вечным шахом заканчивается ничьей?','Когда одна и та же позиция повторится три раза.'],kz:['Мәңгі шахпен партия қашан тең аяқталады?','Бір позиция үш рет қайталанғанда.']}}]},
 {id:'bare',icon:'king',name:{ru:'Одни короли',kz:'Жалғыз патшалар'},sub:{ru:'Что будет, если остались только два короля',kz:'Тек екі патша қалса не болады'},
  pages:[
   {pos:'wke4 bke6',marks:[['d5','x'],['e5','x'],['f5','x']],
    t:{ru:'После долгой битвы на доске остались только два хана (в шахматах — короли) — белый и чёрный. Все воины ушли домой. Ханы посмотрели друг на друга…',kz:'Ұзақ шайқастан кейін тақтада тек екі хан (шахматта — патша) қалды — ақ пен қара. Барлық жауынгер үйіне кетті. Хандар бір-біріне қарады...'},
    q:{ru:['Может ли хан подойти вплотную к другому хану?','Нет! Клетки рядом с чужим ханом под ударом, туда вставать нельзя.'],kz:['Хан басқа ханның тап жанына бара ала ма?','Жоқ! Басқа ханның жанындағы шаршылар соққы астында, онда тұруға болмайды.']}},
   {pos:'wke4 bke6',marks:[['d5','x'],['e5','x'],['f5','x']],
    t:{ru:'Хан ходит только на одну клетку. Одному хану никак не поставить мат другому: напасть он не может, а помощников не осталось.',kz:'Хан тек бір шаршы жүреді. Бір хан екіншісіне ешқалай мат қоя алмайды: шабуыл жасай алмайды, ал көмекшілері қалмады.'},
    q:{ru:['Почему хан не может напасть на другого хана?','Для этого ему пришлось бы встать рядом, а это запрещено.'],kz:['Неге хан басқа ханға шабуыл жасай алмайды?','Ол үшін оның жанына тұру керек, ал бұған тыйым салынған.']}},
   {pos:'wke4 bke6',
    t:{ru:'«Раз никто не может победить, давайте жить в мире», — сказали ханы, пожали друг другу руки и сказали «рахмет». Когда остаются одни ханы — это ничья.',kz:'«Ешкім жеңе алмайтын болса, татулықта өмір сүрейік», — деді хандар, қол алысып, «рахмет» айтты. Тек хандар қалса — бұл тең ойын.'},
    q:{ru:['Чем заканчивается партия, если остались только два хана?','Ничьей!'],kz:['Тек екі хан қалса, партия немен аяқталады?','Тең ойынмен!']}}]},
 {id:'nomate',icon:'bishop',name:{ru:'Когда мат невозможен',kz:'Мат мүмкін болмағанда'},sub:{ru:'Почему королю с одним слоном не победить',kz:'Неге бір пілі бар патша жеңе алмайды'},
  pages:[
   {pos:'wkf6 wbd5 bkh8',marks:[['h7','ok']],
    t:{ru:'В одной битве у белых остались только хан (король) и лучник (слон), а у чёрных — один хан. «Сейчас поставим мат!» — решили белые. Но лучник ходит только по клеткам одного цвета, и чёрный хан всё время убегает на другие.',kz:'Бір шайқаста ақтарда тек хан (патша) мен садақшы (піл) қалды, ал қараларда — жалғыз хан. «Қазір мат қоямыз!» — деп шешті ақтар. Бірақ садақшы тек бір түсті шаршылармен жүреді, ал қара хан үнемі басқаларына қашып кетеді.'},
    q:{ru:['Почему лучнику трудно поймать хана?','Он ходит только по клеткам одного цвета, а хан может встать на любую.'],kz:['Неге садақшыға ханды ұстау қиын?','Ол тек бір түсті шаршылармен жүреді, ал хан кез келгеніне тұра алады.']}},
   {pos:'wkf6 wng5 bkh8',marks:[['g8','ok']],
    t:{ru:'То же самое с конём: хан и один конь тоже не могут поставить мат. Сил слишком мало. Шахматисты так и говорят: «недостаточно материала» — и это ничья.',kz:'Атпен де солай: хан мен бір ат та мат қоя алмайды. Күш тым аз. Шахматшылар мұны «материал жеткіліксіз» дейді — бұл тең ойын.'},
    q:{ru:['Хватит ли сил у хана с одним конём, чтобы поставить мат?','Нет. Это ничья.'],kz:['Хан мен бір аттың мат қоюға күші жете ме?','Жоқ. Бұл тең ойын.']}},
   {pos:'wkg6 wra8 bkh8',marks:[['h8','atk']],
    t:{ru:'А вот башня (ладья) — другое дело! Хан и башня вместе ставят мат одинокому хану. С ханшей (ферзём) тоже получится. Запомни: король со слоном или король с конём — ничья, а король с ладьёй или король с ферзём могут победить.',kz:'Ал мұнара (тура) — басқа әңгіме! Хан мен мұнара бірге жалғыз ханға мат қояды. Ханыммен (уәзірмен) де болады. Есте сақта: патша мен піл немесе патша мен ат — тең ойын, ал патша мен тура немесе патша мен уәзір жеңе алады.'},
    q:{ru:['Кто вместе со своим ханом может поставить мат одинокому хану: лучник или башня?','Башня! С одним лучником мат невозможен.'],kz:['Өз ханымен бірге жалғыз ханға кім мат қоя алады: садақшы ма, мұнара ма?','Мұнара! Бір садақшымен мат қою мүмкін емес.']}}]}
];
const HLEG=[
 {id:'kingwalk',icon:'king',src:{ru:'Партия Шорт — Тимман, Тильбург, 1991. Схемы на доске упрощены.',kz:'Шорт — Тимман партиясы, Тильбург, 1991. Тақтадағы сызбалар жеңілдетілген.'},
  name:{ru:'Король, который сам пошёл в бой',kz:'Шайқасқа өзі шыққан патша'},sub:{ru:'Найджел Шорт, 1991',kz:'Найджел Шорт, 1991'},
  pages:[
   {pos:'wkh2 bkh8',marks:[['g3','ok'],['f4','ok'],['g5','ok'],['h6','ok']],
    t:{ru:'Обычно хана прячут за спинами воинов: он самый главный, и его нужно беречь. Но в 1991 году в городе Тильбург английский шахматист Найджел Шорт сделал удивительное: его белый хан (король) сам отправился в поход через доску!',kz:'Әдетте ханды жауынгерлердің артына жасырады: ол ең басты, оны қорғау керек. Бірақ 1991 жылы Тильбург қаласында ағылшын шахматшысы Найджел Шорт таңғаларлық іс жасады: оның ақ ханы (патшасы) өзі тақта бойымен жорыққа шықты!'},
    q:{ru:['Почему обычно хана прячут?','Потому что если хану поставят мат, партия проиграна.'],kz:['Неге әдетте ханды жасырады?','Өйткені ханға мат қойылса, партия жеңіледі.']}},
   {pos:'wkg5 bkh8',marks:[['h2','ok'],['g3','ok'],['f4','ok'],['h6','ok']],
    t:{ru:'Шаг за шагом хан прошёл по клеткам h2, g3, f4, g5. Чёрные фигуры были связаны и не могли его остановить. Хан шёл к клетке h6, чтобы помочь своей ханше (ферзю) поставить мат.',kz:'Хан қадам сайын h2, g3, f4, g5 шаршыларынан өтті. Қара фигуралар байланып қалған еді, оны тоқтата алмады. Хан ханымына (уәзіріне) мат қоюға көмектесу үшін h6 шаршысына бет алды.'},
    q:{ru:['Зачем хан пошёл вперёд?','Чтобы помочь ханше поставить мат.'],kz:['Хан неге алға жүрді?','Ханымға мат қоюға көмектесу үшін.']}},
   {pos:'wkg5 bkh8',marks:[['h6','ok']],
    t:{ru:'Соперник, нидерландский гроссмейстер Ян Тимман, не смог спастись, и белые победили. Эта партия стала одной из самых известных в истории шахмат. Выходит, когда фигур на доске мало, хан и сам может пойти в бой.',kz:'Қарсыласы, нидерландтық гроссмейстер Ян Тимман құтыла алмады, ақтар жеңді. Бұл партия шахмат тарихындағы ең әйгілі партиялардың біріне айналды. Демек, тақтада фигуралар аз болса, хан да шайқасқа шыға алады.'},
    q:{ru:['Может ли хан помогать в атаке?','Да! Когда на доске мало фигур, хан — сильный боец.'],kz:['Хан шабуылға көмектесе ала ма?','Иә! Тақтада фигуралар аз болғанда, хан — мықты жауынгер.']}}]},
 {id:'checks74',icon:'queen',src:{ru:'Ребичкова — Ворацова, первенство Чехии среди девочек до 16 лет, 1995 (по сборнику рекордов Тима Краббе). Схемы на доске упрощены.',kz:'Ребичкова — Ворацова, Чехияның 16 жасқа дейінгі қыздар чемпионаты, 1995 (Тим Краббенің рекордтар жинағы бойынша). Тақтадағы сызбалар жеңілдетілген.'},
  name:{ru:'74 шаха подряд',kz:'Қатарынан 74 шах'},sub:{ru:'Рекорд девочек из Чехии, 1995',kz:'Чехиялық қыздардың рекорды, 1995'},
  pages:[
   {pos:'wkg1 bqd4 bkg8',marks:[['g1','atk']],
    t:{ru:'В 1995 году в Чехии проходил чемпионат для девочек до 16 лет. В одной партии у чёрных была ханша (ферзь), и она начала объявлять шахи белому хану (королю).',kz:'1995 жылы Чехияда 16 жасқа дейінгі қыздар арасында чемпионат өтті. Бір партияда қараларда ханым (уәзір) бар еді, ол ақ ханға (патшаға) шах жариялай бастады.'},
    q:{ru:['Что должен сделать хан, когда ему объявили шах?','Спастись: уйти, закрыться или съесть того, кто напал.'],kz:['Ханға шах жарияланса, ол не істеуі керек?','Құтылу: кету, жабылу немесе шабуыл жасағанды жеу.']}},
   {pos:'wkh2 bqf4 bkg8',marks:[['h2','atk'],['g1','ok']],
    t:{ru:'Шах! Хан уходит. Шах! Хан снова уходит. Шах, шах, шах… Чёрная ханша объявила 74 шаха подряд! Эту партию Тим Краббе, который собирает шахматные рекорды, записал в свою коллекцию.',kz:'Шах! Хан кетеді. Шах! Хан тағы кетеді. Шах, шах, шах... Қара ханым қатарынан 74 шах жариялады! Шахмат рекордтарын жинайтын Тим Краббе бұл партияны өз жинағына енгізді.'},
    q:{ru:['Кто объявил 74 шаха подряд?','Чёрная ханша — самая сильная фигура.'],kz:['Қатарынан 74 шахты кім жариялады?','Қара ханым — ең күшті фигура.']}},
   {pos:'wkg1 bqd4 bkg8',
    t:{ru:'Обе девочки играли очень долго и не сдавались. Представь, сколько нужно терпения, чтобы 74 раза подряд найти шах. И чтобы 74 раза от него уйти!',kz:'Екі қыз да ұзақ ойнап, берілмеді. Қатарынан 74 рет шах табу үшін де, 74 рет одан құтылу үшін де қаншама шыдам керек!'},
    q:{ru:['Что важнее в долгой партии: спешить или быть терпеливым?','Быть терпеливым и внимательно искать лучший ход.'],kz:['Ұзақ партияда не маңызды: асығу ма, шыдамды болу ма?','Шыдамды болып, ең жақсы жүрісті мұқият іздеу.']}}]},
 {id:'checks141',icon:'rook',src:{ru:'Вегнер — Йонсен, Гаусдал, 1991 (по сборнику рекордов Тима Краббе). Схемы на доске упрощены.',kz:'Вегнер — Йонсен, Гаусдал, 1991 (Тим Краббенің рекордтар жинағы бойынша). Тақтадағы сызбалар жеңілдетілген.'},
  name:{ru:'141 шах в одной партии',kz:'Бір партияда 141 шах'},sub:{ru:'Больше всего шахов в одной партии, 1991',kz:'Ең көп шах қойылған партия, 1991'},
  pages:[
   {pos:'wqd5 wkg1 bqe4 bkg7',
    t:{ru:'В 1991 году в норвежском городке Гаусдал двое шахматистов, Вегнер и Йонсен, сыграли очень-очень длинную партию — целых 200 ходов!',kz:'1991 жылы Норвегияның Гаусдал қалашығында Вегнер мен Йонсен деген екі шахматшы өте-өте ұзақ партия ойнады — 200 жүріс!'},
    q:{ru:['Что больше: 200 ходов или 20 ходов?','200 — в десять раз больше!'],kz:['Қайсысы көп: 200 жүріс пе, 20 жүріс пе?','200 — он есе көп!']}},
   {pos:'wqd7 wkg1 bqb4 bkg7',marks:[['g7','atk']],
    t:{ru:'Ханши (ферзи) летали по доске и объявляли шахи то одному хану (королю), то другому. Всего в партии был 141 шах, и 98 из них объявили белые. Это тоже рекорд из коллекции Краббе.',kz:'Ханымдар (уәзірлер) тақта бойымен ұшып, бірде бір ханға (патшаға), бірде екіншісіне шах жариялады. Партияда барлығы 141 шах болды, оның 98-ін ақтар жариялады. Бұл да Краббе жинағындағы рекорд.'},
    q:{ru:['Белые объявили 98 шахов из 141. Сколько объявили чёрные?','141 − 98 = 43. Хитрая задачка в стиле Алдара!'],kz:['141 шахтың 98-ін ақтар жариялады. Қаралар нешеуін жариялады?','141 − 98 = 43. Алдарша айлалы есеп!']}},
   {pos:'wqd5 wkg1 bqe4 bkg7',
    t:{ru:'200 ходов — это несколько часов за доской. Попробуй как-нибудь посчитать, сколько ходов длится твоя партия.',kz:'200 жүріс — тақта басында бірнеше сағат. Бір күні өз партияң неше жүріске созылатынын санап көр.'},
    q:{ru:['Чему учат такие долгие партии?','Терпению и выдержке.'],kz:['Мұндай ұзақ партиялар неге үйретеді?','Шыдамдылық пен төзімділікке.']}}]}
];
let legSet=0;
const LSET=()=>legSet?HLEG:LEG;
let legI=0,legP=0,legPromo=null; const legDone=new Set();
const loadLeg=()=>{legDone.clear();try{const a=JSON.parse(LS.getItem('tb-leg')||'[]');if(Array.isArray(a))a.forEach(x=>{if(LEG.some(l=>l.id===x)||HLEG.some(l=>l.id===x))legDone.add(x);});}catch(e){}};RELOAD.push(loadLeg);loadLeg();
const saveLeg=()=>{touchStreak();try{LS.setItem('tb-leg',JSON.stringify([...legDone]));}catch(e){}};
const PROMO_T={queen:'Q',rook:'R',bishop:'B',knight:'N'};
function renderLegends(){
  const T_=t();
  const LS=LSET();
  app.innerHTML=`<div class="sheet paper"><h1>${T_.legT}</h1>
   <div class="tabs" role="tablist">${T_.legTabs.map((x,i)=>`<button type="button" role="tab" data-ls="${i}" ${i===legSet?'aria-current="true" aria-selected="true"':'aria-selected="false"'}>${x}</button>`).join('')}</div>
   <p class="lead">${legSet?T_.hlegLead:T_.legLead}</p>
   <div class="lgrid">${LS.map((lg,i)=>{const d=legDone.has(lg.id);
     return `<button type="button" class="lcard ${d?'done':''}" data-l="${i}"><svg viewBox="-46 -212 92 218" aria-hidden="true">${PIECE[lg.icon].art()}</svg><b>${i+1}. ${lg.name[L]}</b><small>${lg.sub[L]}</small><span class="lst">${d?T_.legRead:T_.legOpen+' →'}</span></button>`;}).join('')}</div></div>`;
  app.querySelector('.tabs').onclick=e=>{const b=e.target.closest('[data-ls]');if(b){legSet=+b.dataset.ls;renderLegends();}};
  app.querySelector('.lgrid').onclick=e=>{const b=e.target.closest('[data-l]');if(!b)return;legI=+b.dataset.l;legP=0;legPromo=null;view='legend';render();window.scrollTo({top:0});};
}
function drawLegBoard(){
  const pg=LSET()[legI].pages[legP],c=TB.s/8;
  let pcs=P_(pg.pos);
  if(pg.act==='promo'&&legPromo){pcs=pcs.filter(p=>p.t!=='P');const [cc,r]=sq('e8');pcs.push({t:PROMO_T[legPromo],w:true,c:cc,r});}
  if(pg.done&&legPromo){pcs.forEach(p=>{if(p.t==='Q'&&p.w)p.t=PROMO_T[legPromo];});}
  $('pcs').innerHTML=pcs.slice().sort((a,b)=>a.r-b.r).map(p=>pieceArt(p,c)).join('');
  $('hl').innerHTML=(pg.marks||[]).map(([s2,k])=>{const [cc,r]=sq(s2),x=TB.x+cc*c,y=TB.y+r*c;
    if(k==='atk')return `<rect x="${x+2}" y="${y+2}" width="${c-4}" height="${c-4}" rx="4" fill="#E0584A" fill-opacity=".5" stroke="${C.red}" stroke-width="3"/>`;
    if(k==='x')return `<rect x="${x+3}" y="${y+3}" width="${c-6}" height="${c-6}" rx="5" fill="#E0584A" fill-opacity=".3" stroke="${C.red}" stroke-width="2.5"/><path d="M${x+c/2-8},${y+c/2-8} l16,16 M${x+c/2+8},${y+c/2-8} l-16,16" stroke="${C.red}" stroke-width="4" stroke-linecap="round"/>`;
    return `<circle cx="${x+c/2}" cy="${y+c/2}" r="${c*.3}" fill="#7FD6C9" fill-opacity=".6" stroke="${C.teal}" stroke-width="3" stroke-dasharray="6 4"/>`;}).join('');
  if(pg.act==='promo'&&legPromo){const [cc,r]=sq('e8');$('fx2').innerHTML=`<polygon class="burst" points="${starPts(TB.x+cc*c+c/2,TB.y+r*c+c/2,c*.4,c*.18)}" fill="${C.goldL}" ${SW(2)}/>`;}
}
function renderLegend(){
  const T_=t(),lg=LSET()[legI],pg=lg.pages[legP],N=lg.pages.length,last=legP===N-1,q=pg.q[L];
  /* последняя страница «Мечты сарбаза» говорит о той фигуре, которую выбрал ребёнок */
  let tale=pg.t[L];
  if(pg.done&&legPromo&&legPromo!=='queen'){const pr=PROMO.find(x=>x[0]===legPromo);tale=pr[2][L]+tale.slice(tale.indexOf('.')+1);}
  app.innerHTML=`<div class="spread"><div class="scene" id="scene">${boardSVG()}</div>
   <section class="page paper" aria-live="polite">
    <div class="head">${medal(legI+1)}<div class="meta">${T_.legPage(legP+1,N)}</div><button type="button" class="btn btn-sm closeX" id="legClose">${T_.legBack}</button></div>
    <h1>${lg.name[L]}</h1>
    <div class="who">${T_.says}</div>
    <div class="tale"><p>${sqText(tale)}</p></div>
    ${pg.act==='promo'?`<div><p class="note" style="margin-bottom:8px">${T_.promoPick}</p><div class="opts" id="legPromo">${PROMO.map(([k,n])=>`<button type="button" class="btn btn-sm${legPromo===k?' btn-gold':''}" data-pk="${k}" aria-pressed="${legPromo===k}">${n[L]}</button>`).join('')}</div></div>`:''}
    <div class="ask"><svg viewBox="0 0 104 86" aria-hidden="true">${mini}</svg><div><b>${T_.asks}</b><span class="qtext">${sqText(q[0])}</span><br><button type="button" class="reveal" id="rev">${T_.ans}</button><span class="ans" id="ansT" hidden>${sqText(q[1])}</span></div></div>
    ${last?`<div class="row"><button type="button" class="btn btn-red" id="legDone">${T_.legDone} ✓</button></div>`:''}
    ${lg.src?`<p class="note">${T_.srcL} ${lg.src[L]}</p>`:''}
    <nav class="pager"><button type="button" class="btn" id="lPrev" ${legP===0?'disabled':''}>${T_.prev}</button>
     <div class="dots">${lg.pages.map((_,i)=>`<button type="button" class="dot" aria-label="${i+1}" ${i===legP?'aria-current="true"':''} data-p="${i}"></button>`).join('')}</div>
     ${last?'':`<button type="button" class="btn btn-red" id="lNext">${T_.nextP}</button>`}</nav>
   </section></div>`;
  drawLegBoard();
  $('legClose').onclick=()=>{view='legends';render();};
  $('rev').onclick=()=>{$('ansT').hidden=false;$('rev').hidden=true;};
  $('lPrev').onclick=()=>{if(legP>0){legP--;renderLegend();}};
  if($('lNext'))$('lNext').onclick=()=>{legP++;renderLegend();};
  app.querySelector('.dots').onclick=e=>{const b=e.target.closest('[data-p]');if(b){legP=+b.dataset.p;renderLegend();}};
  if($('legPromo'))$('legPromo').onclick=e=>{const b=e.target.closest('[data-pk]');if(!b)return;legPromo=b.dataset.pk;renderLegend();};
  if($('legDone'))$('legDone').onclick=()=>{const first=!legDone.has(lg.id);legDone.add(lg.id);saveLeg();if(first)step();view='legends';render();};
}

/* --- курс Алдара: 8 сказок с баем --- */
const AT=(lv,v,q,o,a,h,e)=>({lv,v,q,o,a,h,e});
const ALES=[
 {id:'count',name:{ru:'Счёт: Алдар пасёт овец',kz:'Санау: Алдар қой бағады'},
  pages:[{v:'🐑🐑🐑',t:{ru:'Жадный бай нанял Алдара пасти овец. «Каждый вечер пересчитывай! Если одной не хватит — не заплачу!» Алдар засмеялся: «Считать я умею лучше всех в степи».',kz:'Сараң бай Алдарды қой бағуға жалдады. «Әр кеш сайын санап шық! Біреуі жетпесе — ақы төлемеймін!» Алдар күлді: «Санауды далада менен жақсы ешкім білмейді».'}},
         {v:'🐑🐑🐑🐑🐑',t:{ru:'Алдар считает так: каждую овцу трогает по одной и называет число. Один, два, три, четыре, пять! Главное — никого не пропустить и никого не посчитать два раза.',kz:'Алдар былай санайды: әр қойды бір-бірден ұстап, санын атайды. Бір, екі, үш, төрт, бес! Ең бастысы — ешкімді өткізіп алмау және ешкімді екі рет санамау.'}}],
  phys:{ru:'Считаем вместе! Хлопните в ладоши десять раз и считайте вслух: раз, два, три… до десяти!',kz:'Бірге санайық! Алақандарыңды он рет соғып, дауыстап санаңдар: бір, екі, үш... онға дейін!'},
  tasks:[AT(0,'🐑🐑🐑🐑🐑🐑🐑',{ru:'Сколько овец пригнал Алдар вечером?',kz:'Алдар кешке неше қой айдап әкелді?'},['6','7','8'],1,{ru:'Показывай пальцем на каждую овцу и считай по одной.',kz:'Әр қойды саусағыңмен көрсетіп, бір-бірден сана.'},{ru:'Семь овец! Все на месте, бай должен заплатить.',kz:'Жеті қой! Бәрі орнында, бай ақы төлеуі керек.'}),
         AT(0,'CCCCCCCCC',{ru:'Бай заплатил Алдару монетами. Сколько монет?',kz:'Бай Алдарға тиынмен төледі. Неше тиын?'},['8','9','10'],1,{ru:'Считай по рядам: сначала верхний, потом нижний.',kz:'Қатармен сана: алдымен жоғарғысын, сосын төменгісін.'},{ru:'Девять монет: пять сверху и четыре снизу.',kz:'Тоғыз тиын: жоғарыда бес, төменде төрт.'})]},
 {id:'compare',name:{ru:'Больше и меньше: два мешка',kz:'Көп пен аз: екі қап'},
  pages:[{v:{t:'5   ?   8'},t:{ru:'Бай принёс два мешка: «В одном 5 монет, в другом 8. Выбирай любой, Алдар!» И подмигнул: он думал, что Алдар не умеет сравнивать.',kz:'Бай екі қап әкелді: «Біреуінде 5 тиын, екіншісінде 8. Қалағаныңды ал, Алдар!» — деп көзін қысты: ол Алдар салыстыра алмайды деп ойлады.'}},
         {v:{t:'8 > 5'},t:{ru:'Алдар знает: чем дальше число при счёте, тем оно больше. 8 идёт после 5, значит 8 больше. Это записывают так: 8 > 5. Клювик знака всегда смотрит на меньшее число.',kz:'Алдар біледі: санағанда сан неғұрлым кейін келсе, соғұрлым үлкен. 8 саны 5-тен кейін келеді, демек 8 үлкен. Мұны былай жазады: 8 > 5. Белгінің тұмсығы әрқашан кіші санға қарайды.'}}],
  phys:{ru:'«Большой!» — тянемся вверх на носочках. «Маленький!» — приседаем. Ещё раз, быстрее!',kz:'«Үлкен!» — аяқтың ұшына тұрып, жоғары созыламыз. «Кішкентай!» — отырамыз. Тағы бір рет, тезірек!'},
  tasks:[AT(0,{t:'7   ?   4'},{ru:'Какой знак поставить между 7 и 4?',kz:'7 мен 4-тің арасына қай белгіні қою керек?'},['>','<','='],0,{ru:'Клювик смотрит на меньшее число. Какое меньше: 7 или 4?',kz:'Тұмсық кіші санға қарайды. Қайсысы кіші: 7 ме, 4 пе?'},{ru:'7 > 4: семь больше четырёх, клювик смотрит на 4.',kz:'7 > 4: жеті төрттен үлкен, тұмсық 4-ке қарайды.'}),
         AT(0,'🐎🐎🐎🐑🐑🐑🐑🐑',{ru:'Кого у бая больше: коней или овец?',kz:'Байда кім көп: аттар ма, қойлар ма?'},{ru:['Коней','Овец','Поровну'],kz:['Аттар','Қойлар','Тең']},1,{ru:'Посчитай отдельно коней и овец.',kz:'Аттар мен қойларды бөлек сана.'},{ru:'Коней 3, овец 5. 5 > 3 — овец больше.',kz:'Ат 3, қой 5. 5 > 3 — қой көп.'})]},
 {id:'add',name:{ru:'Сложение: монеты в кошель',kz:'Қосу: тиындар қалтаға'},
  pages:[{v:'CCC',t:{ru:'Утром бай дал Алдару 3 монеты за работу. А вечером Алдар перехитрил бая в споре и получил ещё 2.',kz:'Таңертең бай Алдарға жұмысы үшін 3 тиын берді. Ал кешке Алдар дауда байды алдап, тағы 2 тиын алды.'}},
         {v:{t:'3 + 2 = 5'},t:{ru:'Когда к одному добавляют другое, это сложение. Знак «плюс» похож на два скрещённых копья. 3 монеты плюс 2 монеты — получается 5. Можно досчитать: три… четыре, пять!',kz:'Біреуіне екіншісін қосқанда, бұл — қосу. «Қосу» белгісі айқасқан екі найзаға ұқсайды. 3 тиынға 2 тиынды қоссаң — 5 болады. Әрі қарай санауға болады: үш... төрт, бес!'}}],
  phys:{ru:'«Плюс!» — шаг вперёд. «Ещё плюс!» — ещё шаг. И ещё! Сколько шагов сделали? Посчитайте вместе!',kz:'«Қосу!» — алға бір қадам. «Тағы қосу!» — тағы қадам. Және тағы! Неше қадам жасадық? Бірге санаңдар!'},
  tasks:[AT(0,'CCCC',{ru:'У Алдара 4 монеты. Друг дал ему ещё 3. Сколько стало?',kz:'Алдарда 4 тиын бар. Досы тағы 3 берді. Неше болды?'},['6','7','8'],1,{ru:'Начни с 4 и досчитай ещё три: пять, шесть, семь.',kz:'4-тен бастап, тағы үшті сана: бес, алты, жеті.'},{ru:'4 + 3 = 7 монет.',kz:'4 + 3 = 7 тиын.'}),
         AT(0,'🐑🐑🐑🐑🐑',{ru:'На лугу паслись 5 овец. Прибежали ещё 5. Сколько овец на лугу?',kz:'Шалғында 5 қой жайылып жүрді. Тағы 5 қой жүгіріп келді. Шалғында неше қой?'},['9','10','11'],1,{ru:'Пять и ещё пять — посчитай на пальцах двух рук.',kz:'Бес және тағы бес — екі қолыңның саусағымен сана.'},{ru:'5 + 5 = 10. Как пальцев на двух руках!',kz:'5 + 5 = 10. Екі қолдың саусағындай!'})]},
 {id:'sub',name:{ru:'Вычитание: овцы убежали',kz:'Азайту: қойлар қашып кетті'},
  pages:[{v:'🐑🐑🐑🐑🐑',t:{ru:'Однажды Алдар задремал под деревом, а 3 овцы из 5 убежали за холм. Сколько осталось на лугу?',kz:'Бірде Алдар ағаштың түбінде мызғып кетті, ал 5 қойдың 3-еуі төбенің арғы жағына қашып кетті. Шалғында нешеуі қалды?'}},
         {v:{t:'5 − 3 = 2'},t:{ru:'Когда что-то убирают, это вычитание. Знак «минус» — как прямая палка пастуха. Было 5, убежали 3, осталось 2. Проверка: 2 + 3 = 5 — все овцы снова вместе!',kz:'Бірдеңені алып тастағанда, бұл — азайту. «Азайту» белгісі — малшының түзу таяғындай. 5 болды, 3-еуі қашты, 2 қалды. Тексеру: 2 + 3 = 5 — барлық қой қайта бірге!'}}],
  phys:{ru:'«Минус!» — шаг назад. Делаем три шага вперёд и один назад. Где мы теперь? А теперь два вперёд и два назад!',kz:'«Азайту!» — артқа бір қадам. Алға үш қадам, артқа бір қадам жасаймыз. Енді қайдамыз? Ал енді алға екі, артқа екі!'},
  tasks:[AQ.math[0],AQ.math[2]]},
 {id:'mul',name:{ru:'Умножение: юрты в ауле',kz:'Көбейту: ауылдағы киіз үйлер'},
  pages:[{v:'YYY',t:{ru:'В ауле у бая 3 юрты, и в каждой живут по 2 человека. Бай спросил: «Сколько людей кормить?» Алдар не стал считать каждого по одному.',kz:'Байдың ауылында 3 киіз үй бар, әрқайсысында 2 адамнан тұрады. Бай сұрады: «Қанша адамды тамақтандыру керек?» Алдар әрқайсысын бір-бірден санамады.'}},
         {v:{t:'2 + 2 + 2 = 3 × 2'},t:{ru:'Если одно и то же число складывают много раз, это умножение. Три раза по два: 2 + 2 + 2 = 6. Короче записывают так: 3 × 2 = 6. Так быстрее, и Алдар это знает.',kz:'Бір санды көп рет қосқанда, бұл — көбейту. Екіден үш рет: 2 + 2 + 2 = 6. Қысқаша былай жазады: 3 × 2 = 6. Бұлай жылдамырақ, Алдар мұны біледі.'}}],
  phys:{ru:'Прыгаем тройками: прыг-прыг-прыг — пауза! И так четыре раза. Сколько всего прыжков?',kz:'Үштен секіреміз: секір-секір-секір — үзіліс! Осылай төрт рет. Барлығы неше секіріс?'},
  tasks:[AQ.math[5],AQ.math[4],AQ.math[6]]},
 {id:'div',name:{ru:'Деление: делим поровну',kz:'Бөлу: тең бөлеміз'},
  pages:[{v:'CCCCCC',t:{ru:'Алдар заработал 6 монет и решил честно поделиться с другом. Жадный бай нашёптывал: «Возьми себе 5, а ему дай 1!» Но Алдар так не делает.',kz:'Алдар 6 тиын тауып, досымен әділ бөлісуді шешті. Сараң бай: «Өзіңе 5-еуін ал, оған 1-еуін бер!» — деп сыбырлады. Бірақ Алдар олай істемейді.'}},
         {v:{t:'6 : 2 = 3'},t:{ru:'Делить — значит раздавать поровну. Алдар раскладывает монеты по одной: себе, другу, себе, другу… У каждого по 3. Записывают так: 6 : 2 = 3.',kz:'Бөлу — тең таратып беру. Алдар тиындарды бір-бірден салады: өзіне, досына, өзіне, досына... Әрқайсысында 3-тен. Былай жазады: 6 : 2 = 3.'}}],
  phys:{ru:'Встаньте парами! А теперь тройками! Ер Төстік проверяет: всем хватило пары? Кто остался без пары — машет рукой!',kz:'Жұп-жұбымен тұрыңдар! Енді үштен! Ер Төстік тексереді: бәріне жұп жетті ме? Жалғыз қалған — қол бұлғайды!'},
  tasks:[AQ.math[1],AT(1,{t:'8 : 4 = ?'},{ru:'8 баурсаков разделили поровну между 4 детьми. Сколько баурсаков у каждого?',kz:'8 бауырсақты 4 балаға тең бөлді. Әрқайсысында неше бауырсақ?'},['2','3','4'],0,{ru:'Раздавай по одному каждому, пока баурсаки не закончатся.',kz:'Бауырсақ біткенше әрқайсысына бір-бірден тарат.'},{ru:'8 : 4 = 2. Каждому по два баурсака.',kz:'8 : 4 = 2. Әрқайсысына екі бауырсақтан.'})]},
 {id:'pattern',name:{ru:'Узоры: караван Алдара',kz:'Өрнектер: Алдардың керуені'},
  pages:[{v:'🐎🐑🐎🐑',t:{ru:'Бай задумал проверить Алдара: «Угадай, кто пойдёт дальше в моём караване!» А Алдар заметил секрет: всё повторяется.',kz:'Бай Алдарды тексергісі келді: «Керуенімде әрі қарай кім жүретінін тап!» Ал Алдар құпияны байқады: бәрі қайталанады.'}},
         {v:{t:'2   4   6   8'},t:{ru:'Узор — это то, что повторяется по правилу. В караване: конь, овца, конь, овца. В числах тоже: 2, 4, 6, 8 — каждый раз плюс 2. Найди правило — и угадаешь, что дальше!',kz:'Өрнек — ереже бойынша қайталанатын нәрсе. Керуенде: ат, қой, ат, қой. Сандарда да: 2, 4, 6, 8 — әр жолы 2-ге артады. Ережені тап — әрі қарай не болатынын білесің!'}}],
  phys:{ru:'Хлоп — топ — хлоп — топ… Продолжаем узор вместе! А теперь новый: хлоп-хлоп — топ, хлоп-хлоп — топ!',kz:'Шапалақ — тарс — шапалақ — тарс... Өрнекті бірге жалғастырамыз! Енді жаңасы: шапалақ-шапалақ — тарс, шапалақ-шапалақ — тарс!'},
  tasks:[AQ.logic[1],AQ.math[3],AQ.math[7]]},
 {id:'logic',name:{ru:'Логика: думай как Алдар',kz:'Логика: Алдарша ойла'},
  pages:[{v:'YYY',t:{ru:'Алдара любят за смекалку: он никогда не спешит с ответом. Сначала думает, что известно, а потом отбрасывает лишнее.',kz:'Алдарды тапқырлығы үшін жақсы көреді: ол жауап беруге асықпайды. Алдымен не белгілі екенін ойлайды, сосын артығын алып тастайды.'}},
         {v:null,t:{ru:'Секрет Алдара: прочитай вопрос медленно, найди подвох и проверь ответ. Бай любит вопросы с подвохом. Алдар их тоже любит, особенно отвечать на них.',kz:'Алдардың құпиясы: сұрақты баяу оқы, қулығын тап, жауабыңды тексер. Бай қулығы бар сұрақтарды жақсы көреді. Алдар да оларды жақсы көреді, әсіресе жауап бергенді.'}}],
  phys:{ru:'Игра «Да — нет»: Ер Төстік говорит, а вы прыгаете, если это правда, и приседаете, если нет. «У коня четыре ноги!» «Орёл умеет плавать!» «Зимой идёт снег!»',kz:'«Иә — жоқ» ойыны: Ер Төстік айтады, рас болса — секіресіңдер, өтірік болса — отырасыңдар. «Аттың төрт аяғы бар!» «Бүркіт жүзе алады!» «Қыста қар жауады!»'},
  tasks:[AQ.logic[0],AQ.logic[2],AQ.logic[4],AQ.logic[5]]}
];
let alc=0,alStep=0,alPage=0,alTask=0,alS={ok:false,msg:'',hint:false};
const aprog=new Set();
const loadAprog=()=>{aprog.clear();try{const a=JSON.parse(LS.getItem('tb-aprog')||'[]');if(Array.isArray(a))a.forEach(x=>{if(ALES.some(l=>l.id===x))aprog.add(x);});}catch(e){}};RELOAD.push(loadAprog);loadAprog();
const saveAprog=()=>{touchStreak();try{LS.setItem('tb-aprog',JSON.stringify([...aprog]));}catch(e){}};
const aNext=()=>{const i=ALES.findIndex(l=>!aprog.has(l.id));return i<0?null:i;};
function amapSVG(){
  let s=land('day')+sun(700,70,26)+cloud(120,70,.7)+cloud(560,54,.5);
  s+=`<path d="M452,330 L452,412 M708,330 L708,412" stroke="${C.wood}" stroke-width="10" stroke-linecap="round"/>
   <rect x="420" y="100" width="320" height="236" rx="16" fill="${C.wood}" ${SW(3)}/>
   <rect x="436" y="116" width="288" height="204" rx="10" fill="#2F4A3A" ${SW(2)}/>
   <text x="580" y="168" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="34" fill="${C.cream}">1 · 2 · 3 · 4 · 5</text>
   <text x="580" y="222" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="34" fill="${C.goldL}">3 + 2 = 5</text>
   <text x="580" y="276" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="34" fill="${C.cream}">3 × 2 = 6</text>`;
  s+=aCoin(330,412,15)+aCoin(362,418,15)+aCoin(346,397,15);
  s+=G(190,432,1.75,aldarFig());
  return s;
}
function renderAmap(){
  const T_=t(),n=ALES.length,d=ALES.filter(l=>aprog.has(l.id)).length,nx=aNext();
  app.innerHTML=`<div class="mapwrap"><div class="scene">${svg(amapSVG(),T_.amapT)}</div>
   <aside class="side paper">
    <h1>${T_.amapT}</h1>
    <p class="tale" style="margin:0">${T_.amapLead}</p>
    <div class="prog"><div class="bar"><span style="width:${d/n*100}%"></span></div><b style="font-variant-numeric:tabular-nums">${d}/${n}</b></div>
    <p class="note" style="margin:0">${T_.pathMini(RANKS[rankIdx(path)][1],path)}</p>
    <ol class="lessons">${ALES.map((l,i)=>{const dn=aprog.has(l.id),now=i===nx;
      return `<li><button type="button" data-a="${i}" class="${dn?'done':now?'now':''}"><span class="n">${i+1}</span>${l.name[L]}<span class="st">${dn?T_.done:now?T_.now:''}</span></button></li>`;}).join('')}</ol>
    <div class="row" style="margin-top:auto"><button type="button" class="btn btn-red" id="aGo">${nx==null?T_.again:T_.go} →</button><button type="button" class="btn" id="aTrain">${T_.navTrain}</button></div>
   </aside></div>`;
  app.querySelector('.lessons').onclick=e=>{const b=e.target.closest('[data-a]');if(b)openAles(+b.dataset.a);};
  $('aGo').onclick=()=>openAles(nx==null?0:nx);
  $('aTrain').onclick=()=>{view='aldar';render();};
}
function openAles(i){view='alesson';alc=i;alStep=0;alPage=0;alTask=0;alS={ok:false,msg:'',hint:false};render();window.scrollTo({top:0,behavior:RM?'auto':'smooth'});}
function alScene(v,ok,ert){
  let s=land('day')+cloud(140,70,.6)+cloud(700,60,.5);
  s+=G(150,432,1.3,ert?ertFig():aldarFig());
  s+=`<rect x="308" y="44" width="454" height="330" rx="22" fill="${C.ink}" opacity=".25" transform="translate(4,6)"/>
   <rect x="308" y="44" width="454" height="330" rx="22" fill="${C.cream}" stroke="${ok?C.gold:C.ink}" stroke-width="${ok?6:3}"/>
   <rect x="322" y="58" width="426" height="302" rx="14" fill="none" stroke="${C.gold}" stroke-width="2" stroke-dasharray="4 5"/>`;
  s+=ert?`<text x="535" y="236" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="64" fill="${C.felt||C.red}">1 · 2 · 3!</text>`:aVis(v,ok);
  return svg(s,t().amapT);
}
function renderAlesson(){
  const T_=t(),Ls=ALES[alc],n=ALES.length;
  let body='',v=null,ok=false;
  if(alStep===0){
    const pg=Ls.pages[alPage],lastP=alPage===Ls.pages.length-1;v=pg.v;
    body=`<div class="who">${T_.aldWho}</div><div class="tale"><p>${pg.t[L]}</p></div>
     <nav class="pager"><button type="button" class="btn" id="apPrev" ${alPage===0?'disabled':''}>${T_.prev}</button>
      <div class="dots">${Ls.pages.map((_,i)=>`<button type="button" class="dot" aria-label="${i+1}" ${i===alPage?'aria-current="true"':''} data-ap="${i}"></button>`).join('')}</div>
      ${lastP?`<button type="button" class="btn btn-red" data-ago="1">${T_.toPhys}</button>`:`<button type="button" class="btn btn-red" id="apNext">${T_.nextP}</button>`}</nav>`;
  } else if(alStep===1){
    body=physHTML(Ls.phys[L])+`<div class="row"><button type="button" class="btn btn-red" data-ago="2">${T_.toTasks}</button></div>`;
  } else {
    const z=Ls.tasks[alTask],op=Array.isArray(z.o)?z.o:z.o[L],lastT=alTask===Ls.tasks.length-1;v=z.v;ok=alS.ok;
    body=`<div class="row" style="gap:6px">${Ls.tasks.map((_,i)=>`<span class="pzn ${i===alTask?'on':''} ${i<alTask||(i===alTask&&ok)?'ok':''}" style="display:grid;place-items:center">${i+1}</span>`).join('')}</div>
     <div class="row" style="gap:10px"><span class="chip">${T_.lvl[z.lv]}</span><span class="who" style="margin:0">${T_.aldWho}</span></div>
     <div class="tale" style="font-size:1.14rem"><p>${z.q[L]}</p></div>
     <div class="opts" id="alOpts">${op.map((o,k)=>`<button type="button" class="btn${ok&&k===z.a?' ok':''}" data-o="${k}" ${ok?'aria-disabled="true"':''}>${o}</button>`).join('')}</div>
     <div class="msg" id="msg">${alS.msg}</div>
     ${alS.hint&&!ok?`<p class="lead" style="font-weight:700;color:var(--indigo)">${IC_BULB} ${z.h[L]}</p>`:''}
     ${ok?`<p class="lead">${z.e[L]}</p>${feelHTML('done')}`:''}
     <div class="row">${!ok&&!alS.hint?`<button type="button" class="btn btn-sm" id="alHint">${IC_BULB} ${T_.hint}</button>`:''}
      ${ok?(lastT?`<button type="button" class="btn btn-red" id="alFinish">${T_.aFinish} →</button>`:`<button type="button" class="btn btn-red btn-sm" id="alNextT">${T_.aNextTask}</button>`):''}</div>`;
  }
  app.innerHTML=`<div class="spread"><div class="scene" id="aScene">${alScene(v,ok,alStep===1)}</div>
   <section class="page paper" id="alpage" aria-live="polite">
    <div class="head">${medal(alc+1)}<div class="meta">${T_.aLessonOf(alc+1,n)}</div><button type="button" class="btn btn-sm closeX" id="toAmap">${T_.toAmap}</button></div>
    <h1>${Ls.name[L]}</h1>
    <ol class="steps">${T_.aSteps.map((x,i)=>`<li><button type="button" data-ago="${i}" class="${i<alStep?'ok':''}" ${i===alStep?'aria-current="step"':''}><i>${i<alStep?'✓':i+1}</i>${x}</button></li>`).join('')}</ol>
    ${body}
   </section></div>`;
  const pg=$('alpage');
  pg.onclick=e=>{const b=e.target.closest('[data-ago]');if(b){clearTimers();alStep=+b.dataset.ago;renderAlesson();}};
  $('toAmap').onclick=()=>{view='amap';render();};
  if(alStep===0){
    $('apPrev').onclick=()=>{if(alPage>0){alPage--;renderAlesson();}};
    if($('apNext'))$('apNext').onclick=()=>{alPage++;renderAlesson();};
    pg.querySelector('.dots').onclick=e=>{const b=e.target.closest('[data-ap]');if(b){e.stopPropagation();alPage=+b.dataset.ap;renderAlesson();}};
  }
  if(alStep===1)wirePhys();
  if(alStep===2){
    const z=Ls.tasks[alTask];
    $('alOpts').onclick=e=>{const b=e.target.closest('[data-o]');if(!b||alS.ok)return;
      if(+b.dataset.o===z.a){alS={ok:true,msg:T_.aOk,hint:alS.hint};renderAlesson();}
      else{alS.msg=T_.aWrong;alS.hint=true;renderAlesson();const m=$('msg');m.classList.remove('shake');void m.offsetWidth;m.classList.add('shake');}};
    if($('alHint'))$('alHint').onclick=()=>{alS.hint=true;renderAlesson();};
    if($('alNextT'))$('alNextT').onclick=()=>{alTask++;alS={ok:false,msg:'',hint:false};renderAlesson();};
    if($('alFinish'))$('alFinish').onclick=()=>aComplete(alc);
  }
}
function aComplete(i){
  const T_=t(),l=ALES[i],last=i===ALES.length-1;
  if(!aprog.has(l.id)){aprog.add(l.id);saveAprog();}
  step();
  const ov=$('ov');
  ov.innerHTML=`<div class="ovc" role="dialog" aria-modal="true" aria-labelledby="aovh"><svg viewBox="-56 -150 112 156" aria-hidden="true" style="width:130px">${aldarFig()}</svg>
    <h2 id="aovh">${T_.aDoneH}</h2><p><b>${T_.aDoneT(l.name[L])}</b></p><p>${T_.aDoneP}</p>${feelHTML('done')}
    <div class="row" style="justify-content:center;margin-top:6px"><button type="button" class="btn" id="aovMap">${T_.toTrail}</button>
    ${last?'':`<button type="button" class="btn btn-red" id="aovNext">${T_.nextTale} →</button>`}</div></div>`;
  ov.hidden=false;
  const close=()=>{ov.hidden=true;ov.innerHTML='';};
  $('aovMap').onclick=()=>{close();view='amap';render();};
  if($('aovNext')){$('aovNext').onclick=()=>{close();openAles(i+1);};$('aovNext').focus();} else $('aovMap').focus();
}

/* ================= Сказки Қорқыт ата: введение во вселенную Тайбурыла ================= */
Object.assign(T.ru,{
  kBanT:'Начни со сказок Қорқыт ата',kBanD:'Старый сказитель расскажет, откуда взялись шахматы и кто такие Қобыланды, Құртқа, Алдар Көсе, Ер Төстік и Кенжекей.',kBanGo:'Слушать',
  korT:'Сказки Қорқыт ата',korLead:'Қорқыт ата играет на кобызе и знает все старые сказки. С него и начнём.',
  korWho:'Рассказывает Қорқыт ата',korPage:(i,n)=>`Страница ${i} из ${n}`,korBack:'✕ К сказкам',korToHome:'← К тропам',
  korPages:n=>`${n} ${ruPl(n,'страница','страницы','страниц')}`
});
Object.assign(T.kz,{
  kBanT:'Қорқыт ата ертегілерінен баста',kBanD:'Қарт жырау шахматтың қайдан шыққанын және Қобыланды, Құртқа, Алдар Көсе, Ер Төстік пен Кенжекейдің кім екенін айтып береді.',kBanGo:'Тыңдау',
  korT:'Қорқыт ата ертегілері',korLead:'Қорқыт ата қобыз тартады, барлық көне ертегіні біледі. Содан бастайық.',
  korWho:'Қорқыт ата айтады',korPage:(i,n)=>`Бет ${i}/${n}`,korBack:'✕ Ертегілерге',korToHome:'← Соқпақтарға',
  korPages:n=>`${n} бет`
});

/* ---------- мелкие помощники ---------- */
const LL=(ru,kz)=>L==='kz'?kz:ru;
const TX=(x,y,s,fs,col,anc)=>`<text x="${x}" y="${y}" text-anchor="${anc||'middle'}" font-family="Nunito, sans-serif" font-weight="900" font-size="${fs}" fill="${col||C.ink}" stroke="#FFFDF6" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${s}</text>`;
const note=(x,y,s,col)=>`<text x="${x}" y="${y}" font-family="Nunito, sans-serif" font-weight="900" font-size="${s}" fill="${col}" stroke="#FFFDF6" stroke-width="3" paint-order="stroke">♪</text>`;
const wind=(x,y,s)=>G(x,y,s||1,`<path d="M0,0 C30,-10 50,8 80,-2 C96,-8 100,-24 88,-26 M10,18 C40,10 64,26 104,14" fill="none" stroke="#FFFDF6" stroke-width="4" stroke-linecap="round" opacity=".9"/>`);
const arrowP=(d,col)=>`<path d="${d}" fill="none" stroke="${col||C.red}" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 10"/>`;
const arrowH=(x,y,rot,col)=>`<path transform="translate(${x},${y}) rotate(${rot})" d="M-10,-9 L6,0 L-10,9 Z" fill="${col||C.red}" ${SW(1.5)}/>`;
const shadow=(x,y,rx)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx*.16}" fill="${C.ink}" opacity=".18"/>`;
function upArm(sx,robe,trim){
  const d=`M${17*sx},-80 C${28*sx},-92 ${34*sx},-110 ${34*sx},-124`;
  return `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="14" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${robe}" stroke-width="9.5" stroke-linecap="round"/>
   <path d="M${34*sx},-118 L${34*sx},-124" stroke="${trim}" stroke-width="10.5"/><ellipse cx="${34*sx}" cy="-130" rx="5.8" ry="6" fill="${C.skin}" ${SW(2)}/>`;
}
function kalpak(col){
  return `<path d="M-16,-109 C-14,-128 -6,-137 0,-137 C6,-137 14,-128 16,-109 Z" fill="${col||'#F4F0E6'}" ${SW(2)}/>
   <path d="M-6,-131 Q0,-121 6,-131" fill="none" stroke="${C.gold}" stroke-width="1.6"/>
   <path d="M-18,-107 L-16,-116 L-1,-114 L-1,-107 Z M18,-107 L16,-116 L1,-114 L1,-107 Z" fill="${C.ink}"/>`;
}
const hair=girl=>{
  const hc='#2B1A14';
  if(!girl)return `<path d="M-16.5,-102 Q-17,-119 0,-120 Q17,-119 16.5,-102 Q9,-111 0,-110 Q-9,-111 -16.5,-102 Z" fill="${hc}"/>`;
  let s=`<path d="M-17.4,-98 C-19,-116 -8,-121 0,-120 C8,-121 19,-116 17.4,-98 C15,-107 9,-112 1.5,-111.5 L0,-106 L-1.5,-111.5 C-9,-112 -15,-107 -17.4,-98 Z" fill="${hc}" stroke="${C.ink}" stroke-width="1.4" stroke-linejoin="round"/>
   <path d="M-9,-116 q6,-3 11,-2" stroke="#fff" stroke-width="1.6" opacity=".3" fill="none" stroke-linecap="round"/>`;
  [-1,1].forEach(sx=>{
    for(let i=0;i<5;i++){const x=sx*(16.5+i*.7),y=-93+i*6.6;
      s+=`<ellipse cx="${x}" cy="${y}" rx="3.6" ry="4" fill="${hc}" stroke="${C.ink}" stroke-width="1.2"/><path d="M${x-sx*3},${y-1.2} q${sx*3},2.6 ${sx*6},0" stroke="#5A3A2A" stroke-width="1" fill="none"/>`;}
    const ex=sx*19.6,ey=-58.5;
    s+=`<path d="M${ex-3.2},${ey} l6.4,0 l-1,3.6 l-4.4,0 Z" fill="${C.red}" stroke="${C.ink}" stroke-width="1"/>
     <path d="M${ex-2.2},${ey+3.6} Q${ex},${ey+10} ${ex+2.2},${ey+3.6} Z" fill="${hc}" stroke="${C.ink}" stroke-width="1"/>`;
  });
  return s;
};
const kidFig=(robe,girl)=>G(0,0,.93,child(girl
  ?{girl:true,style:'dress',top:robe,trim:C.goldL,under:'#FFFDF6',hair:'long',hairC:'#5A3424',hat:'band',hatC:robe===C.red?C.gold:C.red,expr:'smile',pose:'stand'}
  :{style:'kamzol',top:robe,trim:C.goldL,under:'#FFFDF6',bottom:'#3A2E4A',hair:'short',expr:'smile',pose:'stand'}));
/* женское лицо поверх person(): ресницы, губы, пряди */
function fem(locks){
  return `<ellipse cx="0" cy="-86.6" rx="6.2" ry="3.8" fill="${C.skin}"/>
   <path d="M-4.2,-88 Q0,-84.2 4.2,-88 Q0,-86.8 -4.2,-88 Z" fill="#D0605A" stroke="${C.ink}" stroke-width="1" stroke-linejoin="round"/>
   <path d="M-8.2,-101.8 l-2.6,-2.2 M-7,-102.9 l-1.3,-2.8 M8.2,-101.8 l2.6,-2.2 M7,-102.9 l1.3,-2.8" stroke="${C.ink}" stroke-width="1.4" stroke-linecap="round"/>`
   +(locks?`<path d="M-15.5,-108 C-19.5,-100 -18.5,-90 -14.5,-83 L-12.4,-85.5 C-14.4,-93 -14.4,-101 -11.4,-108 Z M15.5,-108 C19.5,-100 18.5,-90 14.5,-83 L12.4,-85.5 C14.4,-93 14.4,-101 11.4,-108 Z" fill="#2B1A14" stroke="${C.ink}" stroke-width="1.2" stroke-linejoin="round"/>`:'');
}
const lady=o=>person(o)+fem(true);
const man=(robe,hat)=>person({robe,trim:C.gold})+kalpak(hat);
function womanFig(robe,trim){ /* жаулық-кимешек */
  return `<path d="M-21,-98 C-24,-124 24,-124 21,-98 L22,-76 Q0,-68 -22,-76 Z" fill="#FFFDF6" ${SW(2)}/>`
   +person({robe,trim:trim||C.gold,young:true})
   +fem(false)+`<path d="M-17.5,-104 Q-19,-125 0,-127 Q19,-125 17.5,-104 Q0,-111 -17.5,-104 Z" fill="#FFFDF6" ${SW(2)}/><path d="M-15,-113 Q0,-118 15,-113" fill="none" stroke="${C.red}" stroke-width="2.5"/>`;
}
function dombra(){
  return `<path d="M6,-40 L66,-118" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/><path d="M6,-40 L66,-118" stroke="${C.wood}" stroke-width="4" stroke-linecap="round"/>
   <path d="M-8,-20 C-24,-28 -20,-54 0,-58 C18,-60 26,-40 14,-26 C6,-16 0,-14 -8,-20 Z" fill="#A86A34" ${SW(2.2)}/><circle cx="2" cy="-38" r="4" fill="${C.ink}"/>`;
}
function miniBoard(x,y,size,n,dark){
  n=n||8;const c=size/n;let s=`<rect x="${x-5}" y="${y-5}" width="${size+10}" height="${size+10}" rx="4" fill="${C.wood}" ${SW(2.5)}/>`;
  for(let r=0;r<n;r++)for(let k=0;k<n;k++)s+=`<rect x="${x+k*c}" y="${y+r*c}" width="${c}" height="${c}" fill="${(r+k)%2?(dark||'#B8783E'):'#F1DDAF'}"/>`;
  return s+`<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="none" ${SW(1.5)}/>`;
}
function river(){
  return `<path d="M0,326 C160,306 300,350 470,328 C620,308 720,334 800,322 L800,352 C720,364 620,338 470,360 C300,382 160,338 0,358 Z" fill="#5FA8C8" ${SW(2.5)}/>
   <path d="M60,338 q20,-5 40,0 M300,350 q20,-5 40,0 M560,334 q20,-5 40,0 M700,340 q16,-4 32,0" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>`;
}

/* ---------- герои и звери ---------- */
function kobyz(){
  return `<path d="M-3.5,-56 L-4.5,-118 Q-4,-127 1,-129 Q7,-127 6,-118 L4.5,-56 Z" fill="${C.wood}" ${SW(2)}/>
  <path d="M-14,-4 C-20,-22 -16,-48 0,-57 C16,-48 20,-22 14,-4 Q0,4 -14,-4 Z" fill="#8B5A2B" ${SW(2.2)}/>
  <path d="M-12,-24 C-12,-12 -8,-6 0,-5 C8,-6 12,-12 12,-24 Q0,-30 -12,-24 Z" fill="#E8D5B0" ${SW(1.6)}/>
  <path d="M-1.6,-118 L-1.6,-10 M1.6,-118 L1.6,-10" stroke="#F3E3C3" stroke-width="1"/>
  ${horn(0,-41,.6,C.goldL,0)}`;
}
function korkytFig(noK){
  return (noK?'':G(40,0,1,kobyz()))+person({robe:'#5B3F7A',trim:C.gold,elder:true})
   +`<path d="M-16,-107 Q-14,-138 0,-145 Q14,-138 16,-107 Z" fill="#F4EEE0" ${SW(2)}/>
   <path d="M-6,-131 Q-4,-122 -5,-112" stroke="#fff" stroke-width="2" opacity=".6" fill="none" stroke-linecap="round"/>
   <path d="M-18,-105 L-16,-114 L-1,-112 L-1,-105 Z M18,-105 L16,-114 L1,-112 L1,-105 Z" fill="${C.ink}"/>
   <path d="M-6,-135 Q0,-127 6,-135" fill="none" stroke="${C.gold}" stroke-width="1.8"/>`;
}
function baiFig(o){
  o=o||{};const r=o.robe||'#7A2E5A',t=o.trim||C.gold;
  const arm=sx=>{const d=`M${17*sx},-80 C${33*sx},-74 ${38*sx},-56 ${22*sx},-46`;
    return `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="14" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${r}" stroke-width="9.5" stroke-linecap="round"/><ellipse cx="${21*sx}" cy="-46" rx="6" ry="6" fill="${C.skin}" ${SW(2)}/>`;};
  let s=person({robe:r,trim:t,armL:false,armR:false});
  s+=`<path d="M-26,-70 C-40,-56 -40,-24 -28,-10 L28,-10 C40,-24 40,-56 26,-70 Z" fill="${r}" ${SW(2.5)}/>
   <path d="M-8,-70 C-13,-50 -13,-26 -10,-10 L10,-10 C13,-26 13,-50 8,-70 Z" fill="#FFFDF6" ${SW(1.5)}/>
   <path d="M-37,-38 Q0,-26 37,-38" fill="none" stroke="${C.ink}" stroke-width="10" stroke-linecap="round"/><path d="M-37,-38 Q0,-26 37,-38" fill="none" stroke="${t}" stroke-width="6.5" stroke-linecap="round"/>
   <rect x="-5.5" y="-37" width="11" height="10" rx="2" fill="${C.goldL}" ${SW(1.5)}/>`+arm(-1)+arm(1);
  if(o.laugh)s+=`<ellipse cx="-5.8" cy="-100" rx="3.4" ry="3.8" fill="${C.skin}"/><ellipse cx="5.8" cy="-100" rx="3.4" ry="3.8" fill="${C.skin}"/>
   <path d="M-9,-99 q3.2,-3.4 6.4,0 M2.6,-99 q3.2,-3.4 6.4,0" stroke="${C.ink}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  s+=`<path d="M-1,-93.5 Q-8,-96 -13,-87 Q-9,-90.5 -1,-90.6 Z M1,-93.5 Q8,-96 13,-87 Q9,-90.5 1,-90.6 Z" fill="${C.ink}"/>
   <path d="M-6,-86 Q0,-68 6,-86 Q0,-83 -6,-86 Z" fill="${C.ink}"/>
   <path d="M-14,-110 Q-13,-136 0,-140 Q13,-136 14,-110 Z" fill="${r}" ${SW(2)}/><circle cx="0" cy="-141" r="3" fill="${C.goldL}" ${SW(1.2)}/>
   <path d="M-21,-101 Q-23,-117 -14,-119 Q0,-124 14,-119 Q23,-117 21,-101 Q0,-108 -21,-101 Z" fill="#5A3A22" ${SW(2)}/>
   <path d="M-15,-112 q2,-2.6 4,0 M-5,-115 q2,-2.6 4,0 M5,-115 q2,-2.6 4,0 M13,-112 q2,-2.6 4,0" stroke="#8A6040" stroke-width="1.4" fill="none"/>`;
  return s;
}
function animal(k,o){
  o=o||{};const goat=k==='kid'||k==='goat',small=k==='kid'||k==='lamb',thin=!!o.thin;
  const wool=goat?(k==='kid'?'#EADFCB':'#D6C8AE'):'#F7F1E3',face=goat?'#8A6A4A':'#3A2E2A';
  const rx=k==='ram'?32:24,ry=k==='ram'?19:(thin?11:15),by=k==='ram'?-34:-28;
  let s=[-rx*.6,-rx*.3,rx*.35,rx*.62].map((x,i)=>`<path d="M${x},${by+ry-6} L${x+(i%2?1:-1)},-3" stroke="${C.ink}" stroke-width="${thin?3.6:4.6}" stroke-linecap="round"/><path d="M${x+(i%2?1:-1)-2.6},-3 h5.4 v3 h-5.4 Z" fill="${C.ink}"/>`).join('');
  if(k==='ram')s+=`<path d="M${-rx+2},${by-4} C${-rx-16},${by-2} ${-rx-16},${by+20} ${-rx+4},${by+16} Z" fill="${wool}" ${SW(2)}/>`;
  if(goat)s+=`<path d="M${-rx+3},${by-6} l-9,-12 l5,13 Z" fill="${wool}" ${SW(1.8)}/>`;
  if(goat)s+=`<ellipse cx="0" cy="${by}" rx="${rx}" ry="${ry}" fill="${wool}" ${SW(2.2)}/>`;
  else{
    s+=`<ellipse cx="0" cy="${by}" rx="${rx}" ry="${ry}" fill="${wool}" ${SW(2.2)}/>`;
    for(let i=0;i<7;i++){const a=Math.PI*(1.08+i*.14);s+=`<circle cx="${(Math.cos(a)*rx*.88).toFixed(1)}" cy="${(by+Math.sin(a)*ry*.85).toFixed(1)}" r="${ry*.42}" fill="${wool}" ${SW(1.8)}/>`;}
    s+=`<ellipse cx="0" cy="${by+2}" rx="${rx-5}" ry="${ry-5}" fill="${wool}"/>`;
  }
  if(thin)s+=`<path d="M-6,${by-4} q-3,7 0,12 M2,${by-5} q-3,8 0,13 M10,${by-4} q-3,7 0,11" fill="none" stroke="#B9A98A" stroke-width="1.8" stroke-linecap="round"/>`;
  const hx=rx+3,hy=by-ry+(o.sad?4:-4);
  s+=`<g transform="translate(${hx},${hy}) rotate(${o.sad?40:20})">
    <ellipse cx="-4" cy="-4" rx="${goat?4:5}" ry="${goat?9:7}" transform="rotate(${o.sad?60:-50})" fill="${face}" ${SW(1.6)}/>
    <ellipse cx="4" cy="0" rx="${small?7:8.5}" ry="${small?9.5:11.5}" fill="${face}" ${SW(2)}/>
    <circle cx="6.5" cy="-3" r="2.4" fill="#fff"/><circle cx="7" cy="-3" r="1.3" fill="${C.ink}"/>`;
  if(k==='ram')s+=`<path d="M-2,-8 C-14,-14 -16,6 -4,6 C2,6 2,-2 -4,-2" fill="none" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/><path d="M-2,-8 C-14,-14 -16,6 -4,6 C2,6 2,-2 -4,-2" fill="none" stroke="#C9A36A" stroke-width="4" stroke-linecap="round"/>`;
  if(k==='goat')s+=`<path d="M0,-10 C-4,-22 -12,-24 -16,-20" fill="none" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/><path d="M0,-10 C-4,-22 -12,-24 -16,-20" fill="none" stroke="#B9A98A" stroke-width="2.6" stroke-linecap="round"/>`;
  if(goat)s+=`<path d="M4,10 l-2,8 l5,-6 Z" fill="${face}" ${SW(1.2)}/>`;
  s+='</g>';
  return G(0,0,small?.72:1,s);
}
function camel(pack){
  const b='#C9A36A',S=SW(2.2);
  let s=[-30,-18,22,34].map((x,i)=>`<path d="M${x},-60 L${x+(i%2?2:-2)},-24 L${x},-2" fill="none" stroke="${C.ink}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M${x},-60 L${x+(i%2?2:-2)},-24 L${x},-2" fill="none" stroke="${i%2?b:'#B08A52'}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  s+=`<circle cx="-16" cy="-86" r="16" fill="${b}" ${S}/><circle cx="16" cy="-86" r="16" fill="${b}" ${S}/>
   <path d="M-44,-66 C-46,-82 -30,-88 0,-86 C30,-88 44,-82 44,-66 C44,-54 30,-50 0,-52 C-30,-50 -44,-54 -44,-66 Z" fill="${b}" ${S}/>
   <path d="M-46,-70 q-10,10 -6,22" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>
   <path d="M36,-72 C52,-74 54,-100 64,-112" fill="none" stroke="${C.ink}" stroke-width="18" stroke-linecap="round"/><path d="M36,-72 C52,-74 54,-100 64,-112" fill="none" stroke="${b}" stroke-width="13" stroke-linecap="round"/>
   <path d="M44,-80 q-4,6 -2,12 M50,-92 q-4,6 -2,12" fill="none" stroke="#9A7646" stroke-width="2.2" stroke-linecap="round"/>
   <ellipse cx="72" cy="-114" rx="15" ry="9" fill="${b}" ${S}/><path d="M62,-122 l-3,-6 l6,2 Z" fill="${b}" ${SW(1.5)}/>
   <circle cx="72" cy="-117" r="1.8" fill="${C.ink}"/><path d="M84,-110 q2,2 0,4" stroke="${C.ink}" stroke-width="1.5" fill="none"/>`;
  if(pack)s+=`<path d="M-34,-92 Q0,-110 34,-92 L36,-64 Q0,-58 -36,-64 Z" fill="${C.red}" ${S}/>
   <path d="M-30,-84 Q0,-98 30,-84" fill="none" stroke="${C.goldL}" stroke-width="3"/>${[-22,0,22].map(x=>horn(x,-74,.5,C.goldL,0)).join('')}
   <rect x="-44" y="-74" width="16" height="24" rx="5" fill="${C.teal}" ${SW(2)}/><rect x="28" y="-74" width="16" height="24" rx="5" fill="${C.teal}" ${SW(2)}/>`;
  return s;
}
function elephant(col){
  const b=col||'#9C9AA8',S=SW(2.4);
  let s=[-30,-12,16,32].map(x=>`<rect x="${x-8}" y="-40" width="16" height="40" rx="5" fill="${b}" ${S}/>`).join('');
  s+=`<ellipse cx="0" cy="-58" rx="46" ry="32" fill="${b}" ${S}/>
   <path d="M-46,-60 q-10,8 -8,20" fill="none" stroke="${C.ink}" stroke-width="2.5" stroke-linecap="round"/>
   <circle cx="44" cy="-66" r="22" fill="${b}" ${S}/>
   <path d="M58,-58 C70,-48 66,-22 72,-14 C76,-10 82,-12 80,-18" fill="none" stroke="${C.ink}" stroke-width="13" stroke-linecap="round"/><path d="M58,-58 C70,-48 66,-22 72,-14 C76,-10 82,-12 80,-18" fill="none" stroke="${b}" stroke-width="8.5" stroke-linecap="round"/>
   <path d="M56,-52 q10,6 16,2" fill="none" stroke="#FFFDF6" stroke-width="5" stroke-linecap="round"/>
   <ellipse cx="34" cy="-64" rx="13" ry="18" fill="#85839A" ${S}/>
   <circle cx="52" cy="-72" r="2.4" fill="${C.ink}"/>`;
  if(!col)s+=`<path d="M-26,-86 Q0,-98 26,-86 L28,-60 Q0,-54 -28,-60 Z" fill="${C.red}" ${S}/><path d="M-26,-62 Q0,-56 26,-62" fill="none" stroke="${C.goldL}" stroke-width="3"/>
   <rect x="-16" y="-110" width="32" height="20" rx="4" fill="${C.gold}" ${S}/><path d="M-18,-110 Q0,-126 18,-110 Z" fill="${C.teal}" ${S}/>`;
  return s;
}
function chariot(){
  return `<path d="M-40,-30 L-40,-66 Q-20,-72 0,-66 L4,-30 Z" fill="${C.red}" ${SW(2.4)}/><path d="M-36,-58 L0,-58" stroke="${C.goldL}" stroke-width="3"/>
   <path d="M4,-34 L58,-46" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/><path d="M4,-34 L58,-46" stroke="${C.wood}" stroke-width="3.5" stroke-linecap="round"/>
   <circle cx="-18" cy="-26" r="25" fill="none" stroke="${C.ink}" stroke-width="9"/><circle cx="-18" cy="-26" r="25" fill="none" stroke="${C.wood}" stroke-width="5"/>
   ${[0,45,90,135].map(a=>`<path d="M-18,-26 l${(25*Math.cos(a*Math.PI/180)).toFixed(1)},${(25*Math.sin(a*Math.PI/180)).toFixed(1)} M-18,-26 l${(-25*Math.cos(a*Math.PI/180)).toFixed(1)},${(-25*Math.sin(a*Math.PI/180)).toFixed(1)}" stroke="${C.ink}" stroke-width="2.5"/>`).join('')}
   <circle cx="-18" cy="-26" r="5" fill="${C.goldL}" ${SW(1.5)}/>`;
}
function eagleFly(){
  return `<path d="M-4,0 C-30,-30 -60,-30 -78,-14 C-60,-16 -46,-8 -40,2 C-30,-4 -16,0 -4,6 Z" fill="#6B4528" ${SW(2)}/>
   <path d="M4,0 C30,-30 60,-30 78,-14 C60,-16 46,-8 40,2 C30,-4 16,0 4,6 Z" fill="#6B4528" ${SW(2)}/>
   <path d="M-66,-16 l-4,8 M-56,-20 l-3,9 M66,-16 l4,8 M56,-20 l3,9" stroke="#A87B4C" stroke-width="2" stroke-linecap="round"/>
   <ellipse cx="0" cy="4" rx="11" ry="16" fill="#7A5230" ${SW(2)}/><path d="M-7,18 L0,30 L7,18 Z" fill="#5E3E22" ${SW(1.8)}/>
   <circle cx="0" cy="-12" r="8" fill="#C99A5B" ${SW(1.8)}/><path d="M6,-14 C12,-14 12,-7 8,-6 L6,-9 Z" fill="#E3B23C" ${SW(1.3)}/><circle cx="2.5" cy="-14" r="1.6" fill="${C.ink}"/>`;
}
function samrukBig(){
  const S=SW(2.4);
  const feather=(d,c)=>`<path d="${d}" fill="${c}" ${S}/>`;
  let s=feather('M-20,20 C-60,50 -110,60 -150,40 C-110,40 -80,28 -40,6 Z',C.red)
   +feather('M-10,26 C-40,70 -80,96 -120,94 C-84,82 -50,58 -26,18 Z',C.teal)
   +feather('M0,28 C-6,80 -30,120 -60,134 C-40,110 -24,70 -14,24 Z',C.gold);
  const wing=sx=>{const P=(x,y)=>`${(x*sx).toFixed(1)},${y}`;
    const tr=[[190,-92],[168,-58],[140,-40],[110,-26],[80,-14],[50,-2],[22,8]];let d=`M${P(14,-22)} C${P(60,-70)} ${P(120,-104)} ${P(190,-92)}`;
    for(let i=1;i<tr.length;i++){const [x0,y0]=tr[i-1],[x1,y1]=tr[i];d+=` Q${P((x0+x1)/2+6,(y0+y1)/2+22)} ${P(x1,y1)}`;}
    let f='';for(let i=1;i<tr.length-1;i++){const [x,y]=tr[i];f+=`<path d="M${P(x,y)} L${P(x*.62,y*.62-26)}" stroke="#B8701E" stroke-width="2" stroke-linecap="round"/>`;}
    return `<path d="${d} Z" fill="${C.gold}" ${S}/>`+f+`<path d="M${P(20,-26)} C${P(60,-62)} ${P(110,-84)} ${P(160,-86)}" fill="none" stroke="${C.goldL}" stroke-width="7" stroke-linecap="round"/>`
     +`<path d="M${P(30,-30)} C${P(60,-52)} ${P(90,-64)} ${P(120,-66)}" fill="none" stroke="${C.red}" stroke-width="3" stroke-linecap="round" opacity=".7"/>`;};
  s+=wing(-1)+wing(1)+`
   <ellipse cx="0" cy="0" rx="30" ry="40" fill="#E8902E" ${S}/>
   <path d="M-14,-22 C-20,6 -10,26 0,32 C10,26 20,6 14,-22 Q0,-16 -14,-22 Z" fill="${C.goldL}" ${SW(1.6)}/>
   ${[-8,4,16].map(y=>`<path d="M-8,${y} q4,4 8,0 q4,4 8,0" fill="none" stroke="${C.gold}" stroke-width="2"/>`).join('')}
   <path d="M-6,-62 C-14,-86 -4,-92 -2,-74 C0,-96 12,-96 6,-72 C14,-88 24,-80 10,-60 Z" fill="${C.red}" ${SW(2)}/>
   <circle cx="0" cy="-50" r="19" fill="#E8902E" ${S}/>
   <path d="M15,-54 C30,-54 32,-40 22,-38 L16,-44 Z" fill="${C.goldL}" ${SW(2)}/>
   <circle cx="6" cy="-54" r="4.4" fill="#fff" ${SW(1.4)}/><circle cx="7.2" cy="-54" r="2.4" fill="${C.ink}"/>`;
  return s;
}
const chick=(x,y)=>`<circle cx="${x}" cy="${y}" r="11" fill="${C.goldL}" ${SW(2)}/><path d="M${x+6},${y-4} l11,-2 l-9,5 l9,3 l-11,-1 Z" fill="${C.red}" ${SW(1.2)}/><circle cx="${x+2}" cy="${y-5}" r="1.7" fill="${C.ink}"/><path d="M${x-3},${y-11} q2,-6 5,-1" fill="none" stroke="${C.ink}" stroke-width="1.6"/>`;
const nest=(x,y,w)=>`<path d="M${x-w},${y-6} Q${x},${y+26} ${x+w},${y-6} Q${x},${y+6} ${x-w},${y-6} Z" fill="#8A5A34" ${SW(2.4)}/><path d="M${x-w+8},${y} l${w*.6},8 M${x+w-8},${y} l-${w*.6},8 M${x-w*.4},${y+8} l${w*.8},-4" stroke="#C9A36A" stroke-width="2"/>`;
const goldEgg=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r*1.9}" fill="url(#glow)" opacity=".7"/><ellipse cx="${x}" cy="${y}" rx="${r*.8}" ry="${r}" fill="${C.goldL}" ${SW(2.4)}/><ellipse cx="${x-r*.28}" cy="${y-r*.35}" rx="${r*.2}" ry="${r*.3}" fill="#fff" opacity=".7"/>`;
function dragon(){
  const d='M0,0 C50,-6 70,-46 40,-80 C10,-112 46,-150 96,-142 C130,-136 144,-160 132,-186';
  let s=`<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="30" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#4E8A3A" stroke-width="24" stroke-linecap="round"/>
   <path d="${d}" fill="none" stroke="#9DBF5A" stroke-width="7" stroke-linecap="round" stroke-dasharray="6 6" transform="translate(4,3)"/>`;
  [[28,-14,-30],[58,-48,-80],[30,-100,-150],[80,-150,-100],[124,-150,-50]].forEach(([x,y,r])=>s+=`<path transform="translate(${x},${y}) rotate(${r})" d="M-6,0 L0,-16 L6,0 Z" fill="${C.red}" ${SW(1.6)}/>`);
  s+=`<g transform="translate(132,-192) rotate(-20)">
   <path d="M-8,-12 L-18,-34 L-2,-16 M6,-14 L4,-38 L14,-14" fill="${C.goldL}" ${SW(2)}/>
   <path d="M-18,6 C-22,-14 -4,-22 16,-16 C30,-12 40,-6 42,4 L18,4 L40,14 C30,22 6,22 -18,6 Z" fill="#4E8A3A" ${SW(2.4)}/>
   <path d="M20,6 l4,6 l4,-6 M30,6 l3,5 l3,-5" fill="#fff" ${SW(1)}/>
   <path d="M40,10 L62,8 M62,8 l8,-5 M62,8 l8,5" stroke="${C.red}" stroke-width="3" stroke-linecap="round"/>
   <circle cx="10" cy="-8" r="5" fill="${C.goldL}" ${SW(1.6)}/><path d="M10,-12 L10,-4" stroke="${C.ink}" stroke-width="2.2"/></g>`;
  return s;
}
function jalmauyz(){
  return `<path d="M44,2 L46,-118 Q48,-130 40,-134" fill="none" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/><path d="M44,2 L46,-118 Q48,-130 40,-134" fill="none" stroke="#5A4030" stroke-width="3.6" stroke-linecap="round"/>
   <path d="M-28,0 C-34,-40 -26,-84 -4,-100 C14,-110 30,-98 32,-82 C36,-54 34,-24 30,0 Z" fill="#4B3B5C" ${SW(2.5)}/>
   <path d="M-20,-10 L24,-10" stroke="#2F2540" stroke-width="5"/>
   <path d="M-14,-96 C-30,-86 -36,-56 -34,-30 M-8,-102 C-26,-96 -28,-70 -26,-50 M-2,-106 C-18,-104 -18,-84 -16,-70" fill="none" stroke="#D8D2C4" stroke-width="5" stroke-linecap="round"/>
   <path d="M22,-78 C32,-74 40,-72 44,-70" fill="none" stroke="${C.ink}" stroke-width="12" stroke-linecap="round"/><path d="M22,-78 C32,-74 40,-72 44,-70" fill="none" stroke="#4B3B5C" stroke-width="8" stroke-linecap="round"/>
   <circle cx="45" cy="-70" r="5.5" fill="#B9AE8E" ${SW(1.8)}/>
   <circle cx="14" cy="-104" r="16" fill="#B9AE8E" ${SW(2.4)}/>
   <path d="M26,-104 C40,-100 40,-90 30,-92" fill="#B9AE8E" ${SW(2)}/>
   <circle cx="16" cy="-108" r="3" fill="#fff" ${SW(1)}/><circle cx="17" cy="-108" r="1.5" fill="${C.red}"/>
   <path d="M10,-114 l10,3" stroke="${C.ink}" stroke-width="2.2" stroke-linecap="round"/>
   <path d="M14,-94 Q20,-90 26,-95" fill="none" stroke="${C.ink}" stroke-width="2" stroke-linecap="round"/><path d="M19,-93 l1.5,5 l1.5,-4.5" fill="#F3E3A0" ${SW(1)}/>
   <path d="M-4,-112 C-6,-128 18,-132 30,-118 C22,-122 6,-122 -4,-112 Z" fill="#D8D2C4" ${SW(1.8)}/>`;
}
function ertUp(){ /* Ер Төстік: меч вверх, беркут на руке */
  const r=ERT.robe;
  return person(as(ERT,{armR:false,armL:false}))+upArm(-1,r,ERT.trim)
   +`<path d="M-34,-136 L-40,-196" stroke="${C.ink}" stroke-width="8" stroke-linecap="round"/><path d="M-34,-136 L-40,-196" stroke="${C.steel}" stroke-width="4.5" stroke-linecap="round"/><path d="M-44,-136 L-24,-138" stroke="${C.gold}" stroke-width="5" stroke-linecap="round"/>`
   +upArm(1,r,ERT.trim)+`<g transform="translate(36,-134)">${eagle()}</g>`;
}
const SHAL={body:'#8A4E2A',mane:'#2A1E1A',cloth:C.teal};
function baiterekTower(){
  let s=`<rect x="-60" y="-10" width="120" height="14" rx="4" fill="#D9CDB4" ${SW(2.2)}/>
   <path d="M-22,-10 L-10,-250 L10,-250 L22,-10 Z" fill="#F4F1EA" ${SW(2.4)}/>`;
  for(let y=-30;y>-240;y-=26)s+=`<path d="M${-20+(-y)*.04},${y} L${18-(-y)*.04},${y-24} M${20-(-y)*.04},${y} L${-18+(-y)*.04},${y-24}" stroke="#C9C1B0" stroke-width="2"/>`;
  [[-70,-300],[-50,-330],[-24,-344],[24,-344],[50,-330],[70,-300],[-82,-270],[82,-270]].forEach(([x,y])=>{
    const d=`M0,-246 C${x*.3},${-260} ${x*.8},${y+40} ${x},${y}`;
    s+=`<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="8" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#F4F1EA" stroke-width="4.5" stroke-linecap="round"/>`;});
  s+=`<circle cx="0" cy="-306" r="70" fill="url(#glow)" opacity=".6"/><circle cx="0" cy="-306" r="40" fill="${C.goldL}" ${SW(2.6)}/>
   <path d="M-40,-306 Q0,-292 40,-306 M-34,-326 Q0,-314 34,-326 M-34,-286 Q0,-274 34,-286" fill="none" stroke="${C.gold}" stroke-width="2.2"/>
   <ellipse cx="-14" cy="-322" rx="8" ry="12" fill="#fff" opacity=".6"/>`;
  return s;
}
function lifeTree(){
  let s=`<path d="M-34,0 C-20,-70 -30,-150 -10,-210 L12,-210 C30,-150 20,-70 34,0 Z" fill="${C.wood}" ${SW(2.6)}/>
   <path d="M-8,-30 q6,-30 0,-60 M10,-60 q-6,-30 2,-60" fill="none" stroke="#5A3418" stroke-width="2.5"/>`;
  [[-110,-250],[110,-250],[-70,-300],[70,-300],[0,-320]].forEach(([x,y])=>{const d=`M0,-200 C${x*.3},-230 ${x*.7},${y+30} ${x},${y}`;
    s+=`<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="14" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${C.wood}" stroke-width="9" stroke-linecap="round"/>`;});
  [[-120,-250,40],[-80,-300,44],[0,-326,46],[80,-300,44],[120,-250,40],[-40,-268,36],[40,-268,36]].forEach(([x,y,r])=>s+=`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r*.62}" fill="${C.leaf}" ${SW(2.2)}/><ellipse cx="${x-r*.3}" cy="${y-r*.2}" rx="${r*.4}" ry="${r*.2}" fill="#6E9A48"/>`);
  return s;
}
function roots(){
  return `<rect x="0" y="388" width="800" height="62" fill="#5A3A22"/><path d="M0,388 L800,388" stroke="${C.ink}" stroke-width="3"/>
   ${['M400,388 C380,410 340,420 300,440','M400,388 C420,414 470,420 510,446','M400,388 C396,420 404,436 398,450','M400,388 C360,398 320,396 270,404','M400,388 C440,400 500,396 540,404'].map(d=>`<path d="${d}" fill="none" stroke="#8A5A34" stroke-width="7" stroke-linecap="round"/>`).join('')}`;
}
function memorial(){
  const stele=sx=>`<g transform="scale(${sx},1)"><path d="M14,0 C10,-40 30,-70 46,-80 C56,-110 48,-150 34,-190 C30,-204 40,-214 50,-210 C70,-200 78,-150 74,-110 C70,-80 82,-50 90,0 Z" fill="#E4DCCB" ${SW(2.6)}/>
   ${[-30,-50,-70].map(y=>`<ellipse cx="${56+(y+30)*-.05}" cy="${y}" rx="4" ry="7" fill="#7A7468"/>`).join('')}
   <path d="M52,-200 C62,-190 66,-160 64,-130" fill="none" stroke="#fff" stroke-width="3" opacity=".7" stroke-linecap="round"/></g>`;
  return `<ellipse cx="0" cy="4" rx="130" ry="16" fill="#CFC4AC" ${SW(2.4)}/>${stele(-1)}${stele(1)}`;
}
function ivorySet(){
  const iv='#EFE3C8';
  return G(-120,0,.5,elephant(iv))+G(-10,0,.62,horse({body:iv,mane:'#D8C9A6'}))+G(90,0,.52,person({robe:iv,trim:'#D8C9A6',kind:'sarbaz'}))
   +G(170,0,.46,`<path d="M-26,0 L-20,-70 Q0,-84 20,-70 L26,0 Z" fill="${iv}" ${SW(2.4)}/><circle cx="0" cy="-84" r="14" fill="${iv}" ${SW(2.4)}/>`);
}
function kzFlag(){
  return `<path d="M0,0 L0,-150" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/>
   <path d="M2,-150 Q40,-160 80,-150 Q120,-140 150,-150 L150,-90 Q120,-80 80,-90 Q40,-100 2,-90 Z" fill="#00AFCA" ${SW(2.2)}/>
   <circle cx="80" cy="-124" r="13" fill="${C.goldL}"/>${Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return `<path d="M${(80+17*Math.cos(a)).toFixed(1)},${(-124+17*Math.sin(a)).toFixed(1)} L${(80+22*Math.cos(a)).toFixed(1)},${(-124+22*Math.sin(a)).toFixed(1)}" stroke="${C.goldL}" stroke-width="3"/>`;}).join('')}
   <path d="M64,-104 q16,8 32,0" fill="none" stroke="${C.goldL}" stroke-width="3"/>`;
}
const trophy=`<path d="M-20,-60 L20,-60 L16,-30 Q0,-16 -16,-30 Z" fill="${C.goldL}" ${SW(2.4)}/><path d="M-20,-54 q-14,0 -12,12 q2,8 10,8 M20,-54 q14,0 12,12 q-2,8 -10,8" fill="none" stroke="${C.ink}" stroke-width="3"/>
 <path d="M-4,-24 L-6,-10 L6,-10 L4,-24 Z" fill="${C.gold}" ${SW(2)}/><rect x="-14" y="-10" width="28" height="10" rx="2" fill="${C.wood}" ${SW(2)}/><path d="M-6,-50 q-2,10 2,18" stroke="#fff" stroke-width="3" opacity=".6" fill="none" stroke-linecap="round"/>`;
function palace(){
  return `<rect x="-90" y="-90" width="180" height="90" fill="#F3E1C2" ${SW(2.4)}/>
   ${[-60,0,60].map(x=>`<path d="M${x-18},0 L${x-18},-40 Q${x},-62 ${x+18},-40 L${x+18},0 Z" fill="#C98A55" ${SW(2)}/>`).join('')}
   <path d="M-46,-90 C-46,-130 -10,-140 0,-170 C10,-140 46,-130 46,-90 Z" fill="#F3E1C2" ${SW(2.4)}/><path d="M0,-170 L0,-186" stroke="${C.ink}" stroke-width="3"/><circle cx="0" cy="-188" r="4" fill="${C.gold}" ${SW(1.2)}/>
   ${[-80,80].map(x=>`<path d="M${x-10},-90 L${x-10},-120 Q${x},-140 ${x+10},-120 L${x+10},-90 Z" fill="#F3E1C2" ${SW(2)}/>`).join('')}`;
}
const raja=()=>person({robe:'#E0A030',trim:C.red,kind:'khan'});
const sage=()=>person({robe:'#F4EEE0',trim:C.teal,elder:true,staff:true})+`<path d="M-17,-104 Q-18,-124 0,-126 Q18,-124 17,-104 Q0,-112 -17,-104 Z" fill="#F4EEE0" ${SW(2)}/>`;
const grains=(x,y,n,w)=>{let s='';for(let i=0;i<n;i++){const a=i*2.4,rr=Math.sqrt(i)*w;s+=`<ellipse cx="${(x+rr*Math.cos(a)).toFixed(1)}" cy="${(y+rr*Math.sin(a)).toFixed(1)}" rx="2.6" ry="1.8" fill="${C.gold}" stroke="${C.ink}" stroke-width=".6"/>`;}return s;};
function aulBack(dark){return yurt(90,330,.55,false)+yurt(170,342,.62,!!dark)+yurt(690,334,.58,true);}
function speed(x,y){return `<path d="M${x},${y} h-50 M${x+6},${y+16} h-70 M${x},${y+32} h-46" stroke="#FFFDF6" stroke-width="4" stroke-linecap="round" opacity=".9"/>`;}

/* ---------- сцены: по одной на страницу ---------- */
const KSC={
 /* Қорқыт ата */
 korGreet:()=>land('day')+sun(670,86,30)+cloud(200,70,.7)+river()+aulBack()+G(380,430,1.75,korkytFig())+note(520,190,46,C.redD)+note(560,250,34,C.teal)+flowers([[620,430],[700,420,1],[130,434,1]]),
 korTravel:()=>land('eve')+sun(150,110,34)+cloud(560,70,.6)
   +G(470,420,1.4,camel(false)+G(0,-84,.62,korkytFig(true))+`<path d="M-30,-96 Q0,-108 30,-96 L32,-70 Q0,-64 -32,-70 Z" fill="${C.red}" ${SW(2)}/>`)
   +`<g transform="translate(700,110)"><circle r="46" fill="${C.cream}" ${SW(3)}/><circle r="38" fill="none" stroke="${C.gold}" stroke-width="2" stroke-dasharray="3 5"/>
     <path d="M0,-40 L7,-7 L40,0 L7,7 L0,40 L-7,7 L-40,0 L-7,-7 Z" fill="${C.goldL}" ${SW(2)}/>
     <path d="M0,-40 L7,-7 L-7,-7 Z" fill="${C.red}" ${SW(1.5)}/><path d="M-22,-22 L0,-6 L22,22 L0,6 Z" fill="${C.teal}" opacity=".55"/><circle r="5" fill="${C.ink}"/></g>`
   +`<path d="M600,210 C520,150 380,170 300,230" fill="none" stroke="${C.red}" stroke-width="4" stroke-dasharray="2 10" stroke-linecap="round"/>`
   +TX(470,170,LL('Желмая','Желмая'),26,C.redD)+`<path d="M200,404 h-40 M230,418 h-60" stroke="#FFFDF6" stroke-width="4" stroke-linecap="round"/>`,
 korThink:()=>land('eve')+sun(660,120,30)+G(200,430,1.5,korkytFig())
   +G(462,430,1,ERA({expr:'wow'}))+G(528,430,.95,ARU({expr:'smile',pose:'stand'}))+G(600,430,1.5,man('#2C6E8E'))+G(680,430,1.5,womanFig('#7A2E5A'))
   +`<path d="M300,150 C360,110 440,110 500,150" fill="none" stroke="${C.gold}" stroke-width="4" stroke-dasharray="2 10" stroke-linecap="round"/>`
   +TX(400,120,'♫ ✦ ♫',36,C.redD),
 korKobyz:()=>land('day')+cloud(160,70,.6)+G(160,430,1.3,korkytFig())
   +`<rect x="300" y="50" width="460" height="320" rx="22" fill="${C.cream}" ${SW(3)}/>`
   +G(470,350,2.3,kobyz())
   +`<path d="M560,300 Q640,250 700,120" fill="none" stroke="${C.ink}" stroke-width="6" stroke-linecap="round"/><path d="M560,300 Q640,250 700,120" fill="none" stroke="${C.wood}" stroke-width="3" stroke-linecap="round"/><path d="M566,296 L700,124" stroke="#F3E3C3" stroke-width="2"/>`
   +TX(380,130,LL('дерево','ағаш'),24,C.wood)+arrowP('M410,140 L456,200',C.wood)
   +TX(610,330,LL('смычок','ысқыш'),24,C.ink)
   +TX(380,250,LL('конский волос','жылқы қылы'),22,C.redD)+arrowP('M420,262 L464,290',C.redD),
 korRiver:()=>land('eve')+sun(400,150,40)+river()+G(250,420,1.6,korkytFig())+note(360,210,44,C.redD)+note(420,170,36,C.teal)+note(480,230,30,C.gold)
   +G(560,430,.95,horse(WH))+G(676,430,1,ERA({expr:'grin'}))+G(738,430,.95,ARU({pose:'wave',expr:'grin'}))+birds([[540,120,.8],[580,100,.7]]),
 korMemorial:()=>land('day')+cloud(160,60,.7)+river()+G(400,410,1.25,memorial())+wind(100,170,1)+wind(560,130,1)+note(520,110,40,C.redD)+note(270,120,34,C.teal)
   +G(636,430,.9,ARU({expr:'wow',pose:'stand'}))+G(700,430,.92,ERA({expr:'grin',pose:'point'}))+TX(400,170,LL('Кызылорда','Қызылорда'),24,C.ink),
 /* шахматы */
 chIndia:()=>land('day')+sun(680,80,30)+G(400,300,1,palace())+G(200,430,1.4,raja())+G(600,430,1.4,sage())+miniBoard(350,340,100)
   +bubble(440,160,LL('Чатуранга!','Чатуранга!'),40),
 chArmy:()=>land('day')+cloud(150,70,.6)+G(140,420,1.15,elephant())+G(330,420,1.3,horse(WH))+G(500,420,1.3,chariot())+G(660,424,1.25,person(as(WHITE,{kind:'sarbaz'})))
   +TX(140,250,LL('слон','піл'),26)+TX(330,250,LL('конь','ат'),26)+TX(490,250,LL('колесница','арба'),26)+TX(660,230,LL('пехота','жаяу'),26),
 chGrain:()=>{let s=land('day')+G(130,430,1.3,raja())+G(680,430,1.3,sage())+miniBoard(260,150,280);
   const c=35;[1,2,4,8,16,32].forEach((n,i)=>{s+=grains(260+c*i+c/2,150+c*7+c/2,n,2.6);});
   s+=TX(400,128,'1 · 2 · 4 · 8 · 16 · 32 …',28,C.redD);return s;},
 chGrain2:()=>land('day')+G(130,430,1.3,raja())
   +`<path d="M300,430 C340,250 420,170 520,160 C620,170 700,250 760,430 Z" fill="${C.goldL}" ${SW(3)}/>`+grains(520,300,90,9)
   +G(330,430,1,man('#2C6E8E'))+G(420,430,.9,man('#7A2E5A'))+TX(520,120,LL('Сколько зерна!','Қанша дән!'),34,C.redD),
 chCaravan:()=>land('eve')+sun(660,110,34)
   +`<path d="M520,280 l0,-40 q20,-30 40,0 l0,40 Z M580,280 l0,-60 q24,-36 48,0 l0,60 Z M640,280 l0,-30 q16,-22 32,0 l0,30 Z" fill="#B07A50" opacity=".8"/>`
   +G(150,420,.95,camel(true))+G(330,410,.9,camel(true))+G(480,400,.8,camel(true))+G(250,430,1,man('#7A2E5A','#D9A53A'))
   +TX(600,320,LL('Отрар','Отырар'),24)+TX(120,170,LL('Шёлковый путь','Жібек жолы'),30,C.redD,'start'),
 chIvory:()=>land('day')+`<rect x="80" y="300" width="640" height="150" fill="#7A2E5A"/><path d="M80,300 L720,300" stroke="${C.goldL}" stroke-width="5"/>`
   +G(400,400,1.6,ivorySet())
   +`<circle cx="640" cy="200" r="54" fill="#fff" fill-opacity=".35" stroke="${C.ink}" stroke-width="8"/><path d="M680,240 L730,290" stroke="${C.ink}" stroke-width="14" stroke-linecap="round"/><path d="M680,240 L730,290" stroke="${C.wood}" stroke-width="8" stroke-linecap="round"/>`
   +TX(220,150,LL('≈ 1300 лет','≈ 1300 жыл'),40,C.redD)+TX(220,196,LL('Самарканд, 1977','Самарқанд, 1977'),24),
 chMat:()=>land('day')+cloud(160,70,.6)+miniBoard(120,190,200)
   +G(220,300,.9,person(as(WHITE,{kind:'khan',elder:true})))+G(160,420,.55,person(as(BLACK,{kind:'khansha'})))+G(290,420,.55,tower(true))
   +TX(220,150,LL('Шах и мат!','Шах пен мат!'),38,C.redD)
   +G(515,430,1.2,ARU({expr:'grin',pose:'hip'}))+`<rect x="570" y="370" width="60" height="60" fill="${C.wood}" ${SW(2.4)}/>`+G(600,370,1.2,trophy)+TX(560,250,LL('Следующая чемпионка?','Келесі чемпион — сен бе?'),26,C.redD)+G(680,430,.8,kzFlag()),
 /* Қобыланды */
 kbSing:()=>land('eve')+sun(660,150,26)+aulBack(true)+G(400,420,1.55,man('#2C6E8E')+G(0,0,.8,dombra()))
   +G(214,430,.95,ARU({expr:'smile',pose:'stand'}))+G(282,430,.98,ERA({expr:'wow'}))+G(540,430,.95,kidFig('#5B3F7A'))+G(600,430,.9,kidFig(C.gold,true))
   +note(480,200,40,C.redD)+note(320,180,32,C.teal),
 kbFoal:()=>land('day')+sun(670,90,28)+yurt(140,350,.8,false)+G(330,430,1.6,lady({robe:'#2C6E8E',trim:C.goldL,kind:'khansha',heart:true}))
   +G(520,430,.95,horse(TAI))+flowers([[620,430],[700,420,1]])+`<path d="M470,330 q12,-14 24,0 q-12,-4 -24,0 Z" fill="#E0846F"/>`,
 kbGrown:()=>land('day')+cloud(180,70,.7)+G(220,430,1.55,lady({robe:'#2C6E8E',trim:C.goldL,kind:'khansha'}))+G(420,430,2,horse(TAI))+G(640,430,1.55,person(KOB))
   +bubble(120,120,LL('Он не подведёт!','Ол сені тастамайды!'),80),
 kbRide:()=>land('day')+cloud(600,60,.6)+river()+G(400,350,2.2,horse(TAI,rider()),false,-12)+speed(220,250)+speed(250,300)
   +`<path d="M520,370 l8,-10 l4,12 M560,380 l10,-6 l0,12" stroke="${C.goldL}" stroke-width="3" stroke-linecap="round"/>`,
 kbJump:()=>{let s=land('day')+miniBoard(90,100,280);const c=35;
   s+=G(90+c*2.5,100+c*6,.3,horse(TAI))+`<path d="M${90+c*2.5},${100+c*5.6} L${90+c*2.5},${100+c*3.5} L${90+c*3.5},${100+c*3.5}" fill="none" stroke="${C.red}" stroke-width="6" stroke-linecap="round" stroke-dasharray="2 10"/>`
   +`<circle cx="${90+c*3.5}" cy="${100+c*3.5}" r="11" fill="${C.goldL}" ${SW(2)}/>`+G(90+c*2.5,100+c*5,.22,person(as(WHITE,{kind:'sarbaz'})))+G(90+c*2.5,100+c*4,.22,person(as(BLACK,{kind:'sarbaz'})));
   s+=`<path d="M440,420 L540,250 L640,420 Z" fill="#8FA2C8" ${SW(2.5)}/><path d="M520,284 L540,250 L560,284 Z" fill="#F7F3E8"/>`
   +G(560,300,1.1,horse(TAI),false,-20)+`<path d="M420,380 C460,160 620,160 700,380" fill="none" stroke="${C.red}" stroke-width="5" stroke-dasharray="2 10" stroke-linecap="round"/>`+TX(600,140,LL('Прыг!','Секір!'),34,C.redD);return s;},
 kbLegends:()=>land('eve')+sun(680,120,28)+G(230,430,1.6,person(KOB))+miniBoard(380,220,150)
   +G(455,300,.55,person(as(WHITE,{kind:'khan',elder:true})))+G(596,430,.98,ARU({expr:'wow',pose:'stand'}))+G(668,430,1,ERA({expr:'grin'}))
   +TX(455,190,'141 × ✦',30,C.redD),
 /* Алдар Көсе */
 alIntro:()=>land('day')+sun(670,86,28)+aulBack()+G(400,430,1.7,aldarFig())+bubble(470,110,LL('Сәлем!','Сәлем!'),30)+flowers([[560,430],[250,428,1]]),
 alBai:()=>{let s=land('day')+cloud(600,60,.6)+yurt(150,340,1,false);
   [[440,370],[510,360],[580,374],[650,362],[720,376],[470,410],[550,420],[630,414],[710,420]].forEach(([x,y],i)=>s+=G(x,y,1.05,animal(i%3===0?'goat':'ram')));
   return s+G(290,430,1.6,baiFig())+G(80,430,1.2,aldarFig())+G(110,360,.8,aCoin(0,0,14)+aCoin(26,0,14));},
 alKid:()=>land('day')+yurt(660,330,.8,false)+G(220,430,1.6,aldarFig())+G(560,430,1.6,baiFig())+G(395,430,1.9,animal('kid',{thin:true,sad:true}),true)
   +G(500,340,1,aCoin(0,0,15)+aCoin(30,0,15))+bubble(110,110,LL('Продай козлёнка!','Лақты сат!'),60),
 alLamb:()=>land('day')+yurt(660,330,.8,false)+G(200,430,1.6,aldarFig())+G(580,430,1.6,baiFig())
   +G(450,430,1.8,animal('kid',{thin:true,sad:true}),true)+G(320,430,1.8,animal('lamb',{thin:true}))+G(560,330,1,aCoin(0,0,15)+aCoin(30,0,15))
   +arrowP('M330,300 C370,250 420,250 450,300')+arrowH(452,304,60)+arrowP('M440,240 C400,200 360,210 330,250',C.teal)+arrowH(328,254,120,C.teal)+TX(390,200,LL('обмен','айырбас'),24,C.teal),
 alGoat:()=>land('day')+yurt(660,330,.8,false)+G(190,430,1.6,aldarFig())+G(590,430,1.6,baiFig({laugh:true}))
   +G(460,430,1.8,animal('lamb',{thin:true}),true)+G(320,430,1.5,animal('goat',{thin:true}))+G(570,330,1,aCoin(0,0,15)+aCoin(30,0,15))
   +arrowP('M330,280 C370,230 420,230 460,290')+arrowH(462,294,60)+arrowP('M450,250 C400,210 360,210 330,240',C.teal)+arrowH(328,244,120,C.teal),
 alRam:()=>land('day')+cloud(160,70,.6)+G(220,430,1.65,G(0,-58,1,animal('ram'))+aldarFig())+G(560,430,1.6,baiFig({laugh:true}))
   +G(420,430,1.5,animal('kid',{thin:true}),true)+G(690,430,1.4,animal('lamb',{thin:true}))+G(750,436,1.2,animal('goat',{thin:true}))
   +bubble(470,100,LL('Ха-ха! Глупец!','Ха-ха! Ақымақ!'),50),
 alCount:()=>{let s=land('day')+`<rect x="70" y="40" width="660" height="350" rx="22" fill="${C.cream}" ${SW(3)}/><path d="M400,90 L400,370" stroke="${C.gold}" stroke-width="3" stroke-dasharray="4 6"/>`;
   s+=TX(235,82,LL('Было у бая','Байда болды'),28)+TX(565,82,LL('Стало у бая','Байда қалды'),28);
   s+=G(165,220,1.35,animal('ram'))+G(305,220,1.5,animal('kid',{thin:true}))+G(165,350,1.5,animal('lamb',{thin:true}))+G(305,350,1.2,animal('goat',{thin:true}));
   s+=G(495,220,1.5,animal('kid',{thin:true}))+G(635,220,1.5,animal('lamb',{thin:true}))+G(495,350,1.2,animal('goat',{thin:true}))+aCoin(612,318,22)+aCoin(660,318,22);
   s+=`<rect x="100" y="120" width="130" height="114" rx="16" fill="none" stroke="${C.red}" stroke-width="5"/><rect x="578" y="284" width="116" height="68" rx="16" fill="none" stroke="${C.red}" stroke-width="5"/>`
     +`<path d="M462,350 L440,350 M462,220 L440,220 M600,220 L640,220" stroke="none"/>`
     +TX(400,250,'↺',44,C.teal)
     +TX(400,430,LL('1 баран = 2 монеты','1 қошқар = 2 тиын'),32,C.redD);
   return s;},
 alMoral:()=>land('day')+sun(670,86,28)+aulBack()+G(300,430,1.7,G(0,-58,1,animal('ram'))+aldarFig())
   +`<rect x="470" y="120" width="250" height="130" rx="18" fill="${C.cream}" ${SW(3)}/>`+TX(595,175,'1 + 1 = 2',40,C.redD)+TX(595,222,LL('Считай!','Сана!'),30)
   +G(556,430,.95,ERA({expr:'wink',pose:'wave'}))+G(624,430,.92,ARU({expr:'grin',pose:'stand'})),
 /* Ер Төстік */
 etBrothers:()=>land('eve')+sun(150,130,26)+yurt(140,350,.8,true)+G(260,430,1.45,man('#7A5A3A','#F4F0E6'))+G(330,430,1.35,womanFig('#5B3F7A'))
   +[[520,330],[580,325],[640,330],[700,322]].map(([x,y])=>G(x,y,.55,horse(as(WH,{body:'#C9A36A'}),rider()))).join('')
   +[[560,350],[620,352],[680,348],[740,350]].map(([x,y])=>G(x,y,.4,animal('ram'))).join('')
   +`<path d="M240,250 q6,10 0,16" stroke="#5FA8C8" stroke-width="3" fill="none"/>`,
 etGrow:()=>land('day')+sun(670,86,28)+G(180,430,.7,kidFig(ERT.robe))+G(360,430,1.05,kidFig(ERT.robe))+G(570,430,1.65,ertFig())
   +arrowP('M220,330 L300,300')+arrowH(306,298,-20)+arrowP('M410,290 L490,250')+arrowH(496,246,-25),
 etReturn:()=>land('day')+sun(160,86,28)+yurt(700,340,.9,false)+G(620,430,1.3,man('#7A5A3A'))+G(680,430,1.25,womanFig('#5B3F7A'))
   +G(170,420,1.2,horse(TAI))+G(330,430,1.4,ertFig())+[[220,350],[270,345],[400,350],[450,345]].map(([x,y])=>G(x,y,.8,man(['#2C6E8E','#7A2E5A','#4E7A30','#8A4E2A'][x%4]))).join('')
   +[[480,420],[530,428],[420,430]].map(([x,y])=>G(x,y,.6,animal('ram'))).join(''),
 etHorse:()=>land('day')+cloud(160,70,.6)+G(200,430,1.6,lady({robe:'#3F7A4A',trim:C.goldL,kind:'khansha'}))
   +G(460,430,1.9,horse(SHAL))+`<path d="M410,360 C380,380 370,410 380,430 C392,412 398,396 412,384 Z" fill="${C.ink}"/>`+G(650,430,1.5,ertFig())
   +TX(460,180,'Шалқұйрық',32,C.redD)+arrowP('M250,250 C300,210 360,220 400,260'),
 etWitch:()=>land('eve')+`<path d="M300,430 C320,380 360,370 420,372 C480,370 520,390 530,430 Z" fill="#1E1E44" ${SW(3)}/><path d="M340,430 C360,400 400,394 440,396 C480,396 500,410 506,430 Z" fill="#0E0E24"/>`
   +G(180,430,1.5,jalmauyz())+G(450,380,1.2,ertFig(),false,25)+`<path d="M560,330 q10,-20 20,0 M590,300 q10,-20 20,0" stroke="${C.ink}" stroke-width="3" fill="none"/>`,
 etFriends:()=>`<rect width="800" height="450" fill="#2A2A55"/><path d="M0,0 L800,0 L800,90 C700,130 640,80 560,110 C480,140 400,90 300,120 C200,150 120,100 0,130 Z" fill="#1A1A3A"/>
   <path d="M0,330 C160,310 300,340 480,320 C620,306 720,330 800,320 L800,450 L0,450 Z" fill="#4A3A5A"/>`
   +G(150,430,1.4,ertFig())+G(330,430,1.35,person({robe:'#C98A55',trim:C.goldL})+kalpak())+speed(290,350)+speed(270,390)
   +G(500,430,1.35,person({robe:'#8A4E2A',trim:C.goldL,armL:false,armR:false})+upArm(-1,'#8A4E2A',C.goldL)+upArm(1,'#8A4E2A',C.goldL)+hair()+`<ellipse cx="0" cy="-152" rx="46" ry="26" fill="#8C8698" ${SW(2.5)}/><path d="M-20,-160 q10,-6 20,0" stroke="#B5AFC2" stroke-width="3" fill="none"/>`)
   +G(670,430,1.35,person({robe:'#2C6E8E',trim:C.goldL})+kalpak('#C9A36A')+`<circle cx="-11" cy="-92" r="6" fill="${C.skin}" ${SW(1.5)}/><circle cx="11" cy="-92" r="6" fill="${C.skin}" ${SW(1.5)}/>`)
   +`<ellipse cx="610" cy="420" rx="34" ry="8" fill="#5FA8C8" ${SW(2)}/><path d="M640,410 q10,-30 24,-60" fill="none" stroke="#5FA8C8" stroke-width="5" stroke-dasharray="3 6" stroke-linecap="round"/>`
   +TX(330,200,'Желаяқ',24,C.goldL)+TX(500,200,'Таусоғар',24,C.goldL)+TX(680,200,'Көлтауысар',24,C.goldL),
 etChicks:()=>`<rect width="800" height="450" fill="#33366A"/><path d="M0,360 C200,340 400,370 800,350 L800,450 L0,450 Z" fill="#4A3A5A"/>`
   +G(540,450,1,lifeTree())+nest(540,180,60)+chick(510,170)+chick(540,164)+chick(570,170)
   +G(780,450,1.05,dragon(),true)+G(260,430,1.5,ertUp())+G(420,200,.9,eagleFly()),
 etHome:()=>`<rect width="800" height="450" fill="url(#skday)"/>`+cloud(160,70,.6)+cloud(600,90,.5)
   +`<path d="M0,370 C200,350 400,380 800,360 L800,450 L0,450 Z" fill="#C29C4E"/>`+yurt(640,380,.7,false)+G(700,430,1.3,lady({robe:'#3F7A4A',trim:C.goldL,kind:'khansha'}))
   +G(340,220,1.1,samrukBig()+G(0,-20,.5,ertFig()))+speed(160,280),
 /* Самұрық */
 smTree:()=>`<rect width="800" height="450" fill="url(#skday)"/>`+sun(680,80,28)+cloud(140,70,.6)+`<path d="M0,330 C200,310 400,340 800,320 L800,388 L0,388 Z" fill="#C29C4E"/>`+roots()
   +G(400,388,1,lifeTree())+yurt(160,370,.6,false)+G(640,384,.7,horse(WH))+birds([[300,60,.8],[500,50,.7]])
   +TX(70,60,LL('небо','аспан'),22,C.ink,'start')+TX(70,350,LL('люди','адамдар'),22,C.ink,'start')+TX(70,416,LL('подземный мир','жер асты'),22,C.goldL,'start'),
 smBird:()=>`<rect width="800" height="450" fill="url(#skeve)"/>`+sun(700,320,46)+G(400,520,1.1,lifeTree())+G(400,170,1.25,samrukBig())+birds([[120,80,.8],[160,60,.6]]),
 smEgg:()=>`<rect width="800" height="450" fill="url(#skday)"/>`+G(400,620,1.4,lifeTree())+nest(400,300,110)+goldEgg(400,250,46)+chick(320,280)+chick(480,280),
 smHelp:()=>`<rect width="800" height="450" fill="url(#skday)"/>`+cloud(150,80,.7)+cloud(640,70,.6)+mountains(140,'day')
   +G(400,230,1.15,samrukBig()+G(0,-20,.5,ertFig())),
 smTower:()=>land('day')+cloud(140,80,.6)+`<path d="M560,420 l0,-120 l40,0 l0,120 Z M610,420 l0,-160 l30,0 l0,160 Z M150,420 l0,-90 l46,0 l0,90 Z M90,420 l0,-60 l40,0 l0,60 Z" fill="#9BA9C8" ${SW(2)}/>`
   +G(380,430,1,baiterekTower())+`<path d="M500,430 L500,100" stroke="${C.ink}" stroke-width="3"/><path d="M490,100 h20 M490,430 h20" stroke="${C.ink}" stroke-width="3"/>`
   +TX(560,260,LL('105 м','105 м'),40,C.redD)+G(700,430,1,ARU({pose:'wave',expr:'wow'})),
 smInside:()=>`<rect width="800" height="450" fill="url(#skday)"/>`+cloud(200,90,.7)+cloud(600,70,.5)
   +`<path d="M0,380 L0,330 L60,330 L60,290 L110,290 L110,320 L180,320 L180,260 L220,260 L220,330 L300,330 L300,300 L360,300 L360,340 L460,340 L460,280 L510,280 L510,320 L600,320 L600,270 L640,270 L640,330 L720,330 L720,300 L800,300 L800,380 Z" fill="#9BA9C8" ${SW(2)}/>`
   +`<rect x="0" y="380" width="800" height="70" fill="#E8DCC0" ${SW(2.5)}/><path d="M0,372 L800,372" stroke="${C.ink}" stroke-width="6"/><path d="M0,372 L800,372" stroke="${C.gold}" stroke-width="3"/>`
   +`<circle cx="400" cy="300" r="470" fill="none" stroke="${C.ink}" stroke-width="96"/><circle cx="400" cy="300" r="470" fill="none" stroke="${C.goldL}" stroke-width="88"/>`
   +[150,280,400,520,650].map(x=>`<path d="M${x},0 Q${400+(x-400)*.7},200 ${x},372" fill="none" stroke="${C.gold}" stroke-width="5" opacity=".7"/>`).join('')
   +G(320,440,1.3,ERA({expr:'wow'}))+G(470,440,1.25,ARU({pose:'point',expr:'grin'}))+G(600,150,.42,samrukBig())
};
/* Томирис */
const TMQ={robe:'#8C2A22',trim:C.goldL,kind:'khansha'};
const tmRide=(x,y,sc,c,o)=>G(x,y,sc,horse(c)+G(-2,-44,.52,lady(o||TMQ)));
Object.assign(KSC,{
 tmQueen:()=>land('day')+sun(670,86,30)+cloud(180,72,.7)+aulBack()
   +[[560,372,.7,TAI],[660,380,.62,WH]].map(([x,y,k,c])=>G(x,y,k,horse(c,rider()))).join('')
   +tmRide(380,432,1.85,WH)+flowers([[90,432],[720,430,1]]),
 tmEnvoys:()=>land('eve')+sun(150,110,30)+cloud(520,70,.6)
   +G(190,430,1.5,man('#6A2C70'))+G(280,430,1.45,man('#2C6E8E'))
   +`<g ${SW(2.5)}><rect x="352" y="380" width="56" height="40" rx="5" fill="${C.wood}"/><path d="M352,396 h56" stroke="${C.goldL}" stroke-width="5"/><rect x="374" y="392" width="12" height="12" rx="2" fill="${C.goldL}"/></g>`
   +G(600,430,1.65,lady(TMQ))+TX(600,190,'?',64,C.redD)+TX(235,200,LL('Кир','Кир'),26,C.redD),
 tmAnswer:()=>land('day')+cloud(160,70,.6)+aulBack()
   +G(300,430,1.75,lady(TMQ))+G(640,430,1.45,man('#6A2C70'),true)+speed(760,330)
   +`<rect x="420" y="86" width="290" height="96" rx="18" fill="${C.cream}" ${SW(3)}/><path d="M440,182 L400,230 L482,182 Z" fill="${C.cream}" ${SW(3)}/>`
   +TX(565,128,LL('Правь своей страной,','Өз еліңді биле,'),24,C.redD)+TX(565,162,LL('а мы — на своей','біз өз жерімізде'),24,C.redD),
 tmRiders:()=>land('day')+sun(140,86,28)+cloud(560,64,.6)
   +`<ellipse cx="640" cy="404" rx="64" ry="14" fill="#5FA8C8" ${SW(2.5)}/><path d="M610,404 q16,-5 32,0 M650,408 q14,-4 28,0" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/>`
   +[[110,372,.62],[220,386,.66],[330,372,.62],[640,350,.55]].map(([x,y,k],i)=>G(x,y,k,horse(i%2?TAI:WH,rider()))).join('')
   +tmRide(470,432,1.7,WH)+`<path d="M520,262 C580,230 650,230 720,262" fill="none" stroke="${C.red}" stroke-width="4" stroke-dasharray="2 10" stroke-linecap="round"/>`,
 tmVictory:()=>land('day')+sun(670,86,30)+cloud(200,70,.7)
   +tmRide(210,432,1.55,WH)+G(60,380,.7,horse(TAI,rider()))+speed(330,330)
   +`<g ${SW(2.5)}><path d="M470,110 h200 q14,0 14,14 v140 q0,14 -14,14 h-200 q-14,0 -14,-14 v-140 q0,-14 14,-14 Z" fill="${C.cream}"/>${[150,176,202,228].map(y=>`<path d="M486,${y} h168" stroke="${C.ink}" stroke-width="3" stroke-linecap="round" opacity=".55"/>`).join('')}</g>`
   +G(740,430,1.35,person({robe:'#E8E0D0',trim:C.teal,elder:true}))+TX(570,320,LL('Геродот','Геродот'),28,C.redD),
 tmBoard:()=>land('day')+cloud(140,70,.6)+G(190,430,1.8,lady(TMQ))
   +miniBoard(430,80,300,8)+G(540,206,.28,person(as(WHITE,{kind:'khansha'})))+G(630,300,.2,person(as(BLACK,{kind:'sarbaz'})))
   +TX(580,50,LL('Ферзь','Уәзір'),30,C.redD)
});

const KOR=[
 {id:'korkyt',icon:'korkyt',name:{ru:'Кто такой Қорқыт ата',kz:'Қорқыт ата кім'},sub:{ru:'Сказитель, который искал вечное',kz:'Мәңгілікті іздеген жырау'},
  pages:[
   {sc:'korGreet',t:{ru:'Здравствуй! Меня зовут Қорқыт ата. Я жил больше тысячи лет назад на берегу Сырдарьи. Знал много историй и играл на кобызе, поэтому меня и звали сказителем.',kz:'Сәлем, балақай! Менің атым — Қорқыт ата. Мен мың жылдан астам уақыт бұрын Сырдарияның жағасында өмір сүрдім. Көп әңгіме білетінмін, қобыз тартатынмын, сондықтан халық мені жырау деп атады.'},
    q:{ru:['Как зовут сказителя?','Қорқыт ата.'],kz:['Жыраудың аты кім?','Қорқыт ата.']}},
   {sc:'korTravel',t:{ru:'Когда я был молодым, мне очень хотелось, чтобы всё хорошее никогда не кончалось. Я сел на свою быструю верблюдицу Желмая и поехал искать край, где всё живёт вечно. Я ехал на север и на юг, на восток и на запад.',kz:'Жас кезімде барлық жақсылық ешқашан бітпесе екен деп армандадым. Жүйрік інгенім Желмаяға мініп, бәрі мәңгі жасайтын жерді іздеп шықтым. Солтүстікке де, оңтүстікке де, шығысқа да, батысқа да бардым.'},
    q:{ru:['На ком путешествовал Қорқыт ата?','На быстрой верблюдице Желмая.'],kz:['Қорқыт ата неге мініп сапар шекті?','Жүйрік інгені Желмаяға.']}},
   {sc:'korThink',t:{ru:'Но куда бы я ни приехал, везде говорили одно: всё на свете когда-нибудь кончается. Я долго об этом думал. А потом заметил: песню, которую люди любят, поют и через сто лет. Бабушки помнят её и учат внуков.',kz:'Бірақ қайда барсам да, бәрі бір сөзді айтты: дүниеде бәрі бір күні бітеді. Мен бұл туралы ұзақ ойландым. Сосын байқадым: халық сүйген әнді жүз жылдан кейін де айтады. Оны әжелер есте сақтап, немерелеріне үйретеді.'},
    q:{ru:['Что люди помнят и через сто лет?','Любимые песни и сказки.'],kz:['Халық жүз жылдан кейін де нені есте сақтайды?','Сүйікті ән мен ертегіні.']}},
   {sc:'korKobyz',t:{ru:'И я сделал кобыз. Его вырезают из цельного куска дерева, а струны делают из конского волоса. Смычок похож на маленький лук. Ведёшь смычком по струнам — и кобыз поёт то тихо, как ручей, то громко, как ветер в степи.',kz:'Сөйтіп мен қобыз жасадым. Оны тұтас ағаштан ояды, ал ішектерін жылқы қылынан жасайды. Ысқышы кішкентай садаққа ұқсайды. Ысқышпен ішекті тартсаң, қобыз бірде бұлақтай сыңғырлайды, бірде дала желіндей гүрілдейді.'},
    q:{ru:['Из чего делают струны кобыза?','Из конского волоса.'],kz:['Қобыздың ішегін неден жасайды?','Жылқы қылынан.']}},
   {sc:'korRiver',t:{ru:'Я вернулся на берег Сырдарьи и стал играть. Люди, кони и птицы останавливались и слушали. Говорят, мой кобыз умел играть даже сам. Күи, которые называют моим именем, исполняют и сейчас.',kz:'Мен Сырдарияның жағасына оралып, қобыз тарта бастадым. Адамдар да, жылқылар да, құстар да тоқтап тыңдады. Менің қобызым өздігінен де ойнай алатын деседі. Менің атыммен аталатын күйлер әлі күнге дейін орындалады.'},
    q:{ru:['Кто слушал кобыз Қорқыт ата?','Люди, кони и птицы.'],kz:['Қорқыттың қобызын кім тыңдады?','Адамдар, жылқылар және құстар.']}},
   {sc:'korMemorial',t:{ru:'Сейчас в Кызылординской области, у Сырдарьи, стоит памятник мне. Он похож на четыре больших кобыза. Внутри металлические трубы, и когда дует ветер, памятник гудит, как орган. А теперь расскажу, откуда к нам пришли шахматы и кто такие наши герои.',kz:'Қазір Қызылорда облысында, Сырдария бойында маған арналған ескерткіш тұр. Ол төрт үлкен қобызға ұқсайды. Ішінде темір құбырлар бар, жел соққанда ескерткіш органдай гуілдейді. Ал енді шахматтың бізге қайдан келгенін және батырларымыздың кім екенін айтып берейін.'},
    q:{ru:['Что делает памятник, когда дует ветер?','Гудит, будто поёт.'],kz:['Жел соққанда ескерткіш не істейді?','Ән салғандай гуілдейді.']}}]},
 {id:'chesshist',icon:'story',name:{ru:'Как шахматы пришли в степь',kz:'Шахмат далаға қалай келді'},sub:{ru:'Индия, зёрнышки и Шёлковый путь',kz:'Үндістан, дәндер және Жібек жолы'},
  pages:[
   {sc:'chIndia',t:{ru:'Давным-давно, примерно полторы тысячи лет назад, в Индии жил раджа — так там называли царя. Однажды мудрец принёс ему новую игру — чатурангу. Раджа удивился: на доске стояло настоящее маленькое войско!',kz:'Ерте-ерте заманда, шамамен бір жарым мың жыл бұрын, Үндістанда раджа — патша өмір сүріпті. Бірде дана оған жаңа ойын — чатуранганы әкеліпті. Раджа таңғалды: тақтада кішкентай нағыз әскер тұр!'},
    q:{ru:['Как называлась самая первая игра, похожая на шахматы?','Чатуранга.'],kz:['Шахматқа ұқсас ең алғашқы ойын қалай аталды?','Чатуранга.']}},
   {sc:'chArmy',t:{ru:'В войске чатуранги было четыре рода: пехота, конница, слоны и колесницы. Пехота стала пешками, конница — конём, колесница — ладьёй. А слон так и остался слоном: по-казахски эта фигура до сих пор называется «піл», а по-русски — «слон».',kz:'Чатуранга әскерінде төрт түрі болды: жаяу әскер, атты әскер, пілдер және арбалар. Жаяу әскер пешкаға, атты әскер атқа, арба тураға айналды. Ал піл піл болып қалды: қазақша бұл фигура әлі күнге «піл» деп аталады.'},
    q:{ru:['Как по-казахски называется шахматный слон?','Піл.'],kz:['Шахматтағы піл орысша қалай аталады?','Слон.']}},
   {sc:'chGrain',t:{ru:'Есть легенда. Раджа сказал мудрецу: «Проси любую награду!» Мудрец ответил: «Положи на первую клетку доски одно зёрнышко, на вторую — два, на третью — четыре, и на каждую следующую — вдвое больше». Раджа засмеялся: «Какая маленькая просьба!»',kz:'Мынадай аңыз бар. Раджа данаға: «Қалаған сыйыңды сұра!» — депті. Дана: «Тақтаның бірінші шаршысына бір дән, екіншісіне екі, үшіншісіне төрт, әр келесісіне екі есе көп сал», — депті. Раджа күліпті: «Қандай кішкентай тілек!»'},
    q:{ru:['Сколько зёрнышек на четвёртой клетке?','Восемь: 1, 2, 4, 8.'],kz:['Төртінші шаршыда неше дән?','Сегіз: 1, 2, 4, 8.']}},
   {sc:'chGrain2',t:{ru:'Слуги стали считать — и не смогли собрать столько зерна! Для последней клетки нужно было больше, чем выросло на всей Земле. Вот как быстро растут числа, если каждый раз удваивать. Раджа понял, что мудрец его перехитрил.',kz:'Қызметшілер санай бастады — бірақ сонша дән жинай алмады! Соңғы шаршыға бүкіл Жерде өскеннен де көп дән керек болды. Әр жолы екі еселесең, сандар осылай тез өседі. Раджа дананың өзінен асып түскенін түсінді.'},
    q:{ru:['Почему раджа не смог отдать награду?','Зерна нужно было больше, чем есть на всей Земле.'],kz:['Раджа неге сыйды бере алмады?','Бүкіл Жердегіден де көп дән керек болды.']}},
   {sc:'chCaravan',t:{ru:'Из Индии игра пришла в Персию, где её назвали «шатрандж». А потом шахматы поехали с караванами верблюдов по Великому шёлковому пути — через города Отрар и Тараз, через нашу степь. Купцы играли в них на привалах у костра.',kz:'Үндістаннан ойын Парсыға келіп, онда «шатрандж» деп аталды. Кейін шахмат түйелі керуендермен Ұлы Жібек жолымен жүрді: Отырар мен Тараз қалаларынан өтіп, біздің даланы кесіп өтті. Саудагерлер аялдағанда от басында ойнайтын.'},
    q:{ru:['С кем шахматы путешествовали по степи?','С караванами верблюдов по Шёлковому пути.'],kz:['Шахмат даламен кіммен бірге саяхаттады?','Жібек жолындағы түйе керуендерімен.']}},
   {sc:'chIvory',t:{ru:'В 1977 году под Самаркандом учёные нашли семь маленьких фигурок из слоновой кости: слона, всадника на коне, воина… Им около 1300 лет! Это одни из самых древних шахматных фигур на свете. Самарканд недалеко от Казахстана, так что и в наших краях в шахматы играли очень давно.',kz:'1977 жылы Самарқандтың маңынан ғалымдар піл сүйегінен жасалған жеті кішкентай фигура тапты: піл, атты жауынгер, сарбаз… Олардың жасы шамамен 1300 жыл! Бұл — әлемдегі ең көне шахмат фигураларының бірі. Самарқанд Қазақстанға жақын, демек, біздің өлкеде де шахматты ерте ойнаған.'},
    q:{ru:['Из чего были сделаны древние фигурки?','Из слоновой кости.'],kz:['Көне фигуралар неден жасалған?','Піл сүйегінен.']}},
   {sc:'chMat',t:{ru:'Слово «шах» по-персидски значит «царь», а «шах мат» — «царь беспомощен». Так говорят, когда королю некуда уйти. А теперь про наших. Бибисара Асаубаева из Актау три раза становилась чемпионкой мира по блицу, так называют очень быстрые шахматы. А Жансая Абдумалик первой из казахстанок получила мужское звание гроссмейстера. Интересно, чьё имя будет следующим?',kz:'«Шах» сөзі парсыша «патша» дегенді, ал «шах мат» — «патша дәрменсіз» дегенді білдіреді. Патшаның барар жері қалмағанда осылай айтамыз. Ал енді біздікілер туралы. Ақтаулық Бибісара Асаубаева блицтен, яғни өте жылдам шахматтан, үш рет әлем чемпионы атанды. Ал Жансая Әбдімәлік ерлер арасындағы гроссмейстер атағын алған алғашқы қазақстандық қыз болды. Келесі кімнің есімі шығады екен?'},
    q:{ru:['Что значит «шах мат»?','«Царь беспомощен».'],kz:['«Шах мат» нені білдіреді?','«Патша дәрменсіз».']}}]},
 {id:'kobylandy',icon:'kob',name:{ru:'Қобыланды батыр и Тайбурыл',kz:'Қобыланды батыр мен Тайбурыл'},sub:{ru:'Как Құртқа вырастила тұлпара',kz:'Құртқа тұлпарды қалай баптады'},
  pages:[
   {sc:'kbSing',t:{ru:'Тёплым вечером в ауле дети садились вокруг жыршы — певца-сказителя. Он брал домбру и пел жыр — длинную песню-сказание. Самый любимый жыр — о Қобыланды батыре, смелом защитнике своего народа.',kz:'Жылы кеште ауылдың балалары жыршыны қоршап отыратын. Ол домбырасын алып, жыр айтатын. Ең сүйікті жыр — өз халқының батыл қорғаушысы Қобыланды батыр туралы.'},
    q:{ru:['Как называется певец-сказитель?','Жыршы.'],kz:['Жыр айтатын адам қалай аталады?','Жыршы.']}},
   {sc:'kbFoal',t:{ru:'У Қобыланды была жена, Құртқа. Однажды она заметила в табуне неказистого серого жеребёнка. Все проходили мимо, а Құртқа сказала: «Из него вырастет тұлпар». И сама стала его растить: кормила, поила, укрывала от ветра.',kz:'Қобыландының жары Құртқа еді. Бірде ол үйірден көзге қораш боз құлынды байқады. Басқалар елемей өтіп кетті, ал Құртқа: «Мұнан тұлпар шығады», — деді. Сөйтіп оны өзі баптай бастады: жемдеді, суарды, желден қорғады.'},
    q:{ru:['Кто растил жеребёнка?','Құртқа.'],kz:['Құлынды кім баптады?','Құртқа.']}},
   {sc:'kbGrown',t:{ru:'Жеребёнок вырос и стал могучим конём по имени Тайбурыл. Когда Қобыланды собрался в дальний поход защищать народ, Құртқа вывела ему коня: «Вот твой верный друг. Он не подведёт тебя ни в горах, ни в пустыне».',kz:'Құлын өсіп, Тайбурыл деген алып тұлпарға айналды. Қобыланды халқын қорғау үшін алыс жорыққа аттанғанда, Құртқа оған тұлпарды жетектеп шықты: «Міне, сенің адал досың. Ол сені тауда да, шөлде де тастамайды».'},
    q:{ru:['Как звали коня Қобыланды?','Тайбурыл.'],kz:['Қобыланды батырдың тұлпарын қалай атайды?','Тайбурыл.']}},
   {sc:'kbRide',t:{ru:'Тайбурыл мчался быстрее ветра. В жыре поётся, что он перелетал через реки и горы, а из-под копыт летели искры. Батыру даже не нужно было ничего говорить: Тайбурыл понимал его и так.',kz:'Тайбурыл желден де жүйрік шапты. Жырда ол өзен мен таудан ұшып өтіп, тұяғынан от шашқаны айтылады. Батырға сөйлеудің де қажеті жоқ еді: Тайбурыл оны сөзсіз түсінетін.'},
    q:{ru:['Как понимали друг друга батыр и конь?','Без слов, как настоящие друзья.'],kz:['Батыр мен ат бірін-бірі қалай түсінді?','Сөзсіз, нағыз достардай.']}},
   {sc:'kbJump',t:{ru:'Поэтому в шахматах конь ходит особенной буквой «Г», совсем как Тайбурыл в степи: два шага прямо и один в сторону. И только конь умеет перепрыгивать через другие фигуры — как через горы!',kz:'Сондықтан шахматта ат Тайбурылдай ерекше «Г» әрпімен жүреді: екі қадам алға және бір қадам бүйірге. Басқа фигуралардың үстінен тек ат қана секіре алады — таулардың үстінен секіргендей!'},
    q:{ru:['Какая фигура умеет перепрыгивать через другие?','Конь.'],kz:['Басқа фигуралардан қай фигура секіре алады?','Ат.']}},
   {sc:'kbLegends',t:{ru:'А сам Қобыланды теперь рассказывает шахматные легенды. Загляни в раздел «Легенды»: там вечный шах, король, который прошёл через всю доску, и партия, где был 141 шах.',kz:'Ал Қобыландының өзі енді шахмат аңыздарын айтады. «Аңыздар» бөліміне кір: онда мәңгі шах, бүкіл тақтадан өткен патша және 141 шах болған партия бар.'},
    q:{ru:['Где Қобыланды рассказывает легенды?','В разделе «Легенды».'],kz:['Қобыланды аңыздарды қай жерде айтады?','«Аңыздар» бөлімінде.']}}]},
 {id:'aldarkose',icon:'aldar',name:{ru:'Алдар Көсе и жадный бай',kz:'Алдар Көсе мен сараң бай'},sub:{ru:'Как две монеты превратились в барана',kz:'Екі тиын қалай қошқарға айналды'},
  pages:[
   {sc:'alIntro',t:{ru:'Алдар Көсе — самый хитрый и весёлый герой казахских сказок. «Көсе» значит «безбородый»: на подбородке у него всего пара волосков. Алдар беден, зато находчив. Бедных он не трогает, а жадных баев проучивает при каждом удобном случае.',kz:'Алдар Көсе — қазақ ертегілеріндегі ең айлакер әрі көңілді кейіпкер. «Көсе» — сақалы жоқ деген сөз: иегінде бірер тал ғана түк бар. Алдар кедей, есесіне тапқыр. Кедейге тиіспейді, ал сараң байларға реті келсе сабақ береді.'},
    q:{ru:['Кого любит проучить Алдар?','Жадных баев.'],kz:['Алдар кімге сабақ бергенді жақсы көреді?','Сараң байларға.']}},
   {sc:'alBai',t:{ru:'В одном ауле жил Шығайбай. У него были тысячи овец, коз и баранов, но он был очень жадным: даже соседу зимой ни одного ягнёнка не давал. «Проучу-ка я его», — подумал Алдар и пошёл к баю. В кармане у него было всего две монеты.',kz:'Бір ауылда Шығайбай тұрыпты. Оның мыңдаған қойы, ешкісі, қошқары бар еді, бірақ ол өте сараң болатын: қыста көршісіне бір қозы да бермейтін. «Бұған сабақ берейін», — деп ойлады да, Алдар байға барды. Қалтасында небәрі екі тиын бар еді.'},
    q:{ru:['Сколько монет было у Алдара?','Две.'],kz:['Алдарда неше тиын болды?','Екі.']}},
   {sc:'alKid',t:{ru:'«Бай-ага, вот две монеты. Продай мне козлёнка!» Жадный бай взял монеты и выбрал самого худого и больного козлёнка. «Держи, — сказал он, — и спасибо скажи».',kz:'«Бай аға, міне екі тиын. Маған бір лақ сатыңызшы!» Сараң бай тиынды алып, ең арық, ауру лақты таңдады. «Ал, ала ғой, — деді ол, — рахмет айт».'},
    q:{ru:['Какого козлёнка дал бай?','Самого худого и больного.'],kz:['Бай қандай лақ берді?','Ең арық, ауру лақты.']}},
   {sc:'alLamb',t:{ru:'Алдар почесал затылок: «Знаешь, бай-ага, козлёнок мне не нужен. Возьми его обратно, а дай мне ягнёнка». Бай обрадовался: монеты остались у него, и козлёнок вернулся! И он отдал самого маленького ягнёнка.',kz:'Алдар желкесін қасыды: «Бай аға, лақ маған керек емес екен. Оны қайта алып, маған қозы беріңізші». Бай қуанды: тиын өзінде қалды, лақ та қайтып келді! Сөйтіп ол ең кішкентай қозыны берді.'},
    q:{ru:['Что вернулось к баю?','Козлёнок. А монеты так и остались у него.'],kz:['Байға не қайтып келді?','Лақ. Ал тиындар онда қалды.']}},
   {sc:'alGoat',t:{ru:'«Нет, ягнёнок слишком маленький, — сказал Алдар. — Забери его и дай мне козу». Бай снова получил ягнёнка обратно и отдал самую тощую козу. «Какой глупый этот Алдар!» — посмеивался он.',kz:'«Жоқ, қозы тым кішкентай екен, — деді Алдар. — Оны алып, маған ешкі беріңіз». Бай қозысын тағы қайтып алып, ең арық ешкіні берді. «Мына Алдар қандай ақымақ!» — деп күлді ол.'},
    q:{ru:['Что Алдар получил в третий раз?','Тощую козу.'],kz:['Алдар үшінші рет не алды?','Арық ешкі.']}},
   {sc:'alRam',t:{ru:'«Ладно, бай-ага, последний раз! Забери козу, а мне дай одного барана — только я сам его выберу». Бай махнул рукой: «Бери!» Алдар выбрал самого большого и жирного барана, взвалил его на плечи и ушёл. А бай хохотал: «Глупец! Мне досталось две монеты, козлёнок, ягнёнок и коза, а я отдал всего одного барана!»',kz:'«Жарайды, бай аға, соңғы рет! Ешкіні алып, маған бір қошқар беріңіз — бірақ оны өзім таңдаймын». Бай қолын сілтеді: «Ал!» Алдар ең үлкен, ең семіз қошқарды таңдап, иығына салып кетті. Ал бай қарқылдап күлді: «Ақымақ! Маған екі тиын, лақ, қозы және ешкі қалды, ал мен бір ғана қошқар бердім!»'},
    q:{ru:['Какого барана выбрал Алдар?','Самого большого и жирного.'],kz:['Алдар қандай қошқар таңдады?','Ең үлкен, ең семізін.']}},
   {sc:'alCount',t:{ru:'Давай посчитаем, как Алдар! Козлёнок, ягнёнок и коза и так были бая: они только ушли и вернулись обратно. Новое у бая — только две монеты. Значит, бай продал своего лучшего барана всего за две монеты — по цене больного козлёнка! В этом и была хитрость.',kz:'Алдар сияқты санап көрейік! Лақ, қозы және ешкі бұрыннан байдікі еді: олар тек кетіп, қайтып келді. Байдағы жаңа нәрсе — тек екі тиын. Демек, бай ең жақсы қошқарын небәрі екі тиынға — ауру лақтың бағасына сатты! Айла осында болды.'},
    q:{ru:['Что бай на самом деле получил за барана?','Только две монеты.'],kz:['Бай қошқар үшін шын мәнінде не алды?','Тек екі тиын.']}},
   {sc:'alMoral',t:{ru:'А бай так ничего и не понял. Он думал только о том, как бы взять побольше, и забыл посчитать. Другие истории про Алдара ждут на его тропе. Задачки там же.',kz:'Ал бай ештеңе түсінбеді. Ол тек көбірек алуды ойлап, санауды ұмытты. Алдар туралы басқа ертегілер оның соқпағында. Есептер де сонда.'},
    q:{ru:['Почему бай остался в дураках?','Он не посчитал, что получил на самом деле.'],kz:['Бай неге алданып қалды?','Ол шын мәнінде не алғанын санамады.']}}]},
 {id:'ertostik',icon:'ert',name:{ru:'Ер Төстік',kz:'Ер Төстік'},sub:{ru:'Путешествие в подземный мир',kz:'Жер астына саяхат'},
  pages:[
   {sc:'etBrothers',t:{ru:'Жил-был старик Ерназар. У него было восемь сыновей и большое хозяйство. Однажды выдался трудный год, и сыновья угнали скот далеко-далеко искать хорошие пастбища. Долго они не возвращались, и старики очень скучали.',kz:'Ерте заманда Ерназар деген қарт болыпты. Оның сегіз ұлы және мол малы бар еді. Бір жылы қиын жұт болып, ұлдары малды алысқа, жайлау іздеп айдап кетті. Олар ұзақ уақыт оралмады, қарттар қатты сағынды.'},
    q:{ru:['Сколько сыновей ушло со скотом?','Восемь.'],kz:['Малмен неше ұл кетті?','Сегіз.']}},
   {sc:'etGrow',t:{ru:'А потом у Ерназара родился ещё один сын — Төстік. Он рос не по дням, а по часам и стал сильным и смелым. Узнав, что где-то далеко у него есть восемь братьев, Төстік сказал: «Я их найду!»',kz:'Кейін Ерназардың тағы бір ұлы — Төстік дүниеге келді. Ол күн санап емес, сағат санап өсіп, күшті әрі батыл болды. Алыста сегіз ағасы бар екенін біліп, Төстік: «Мен оларды табамын!» — деді.'},
    q:{ru:['Как быстро рос Төстік?','Не по дням, а по часам.'],kz:['Төстік қалай өсті?','Күн санап емес, сағат санап.']}},
   {sc:'etReturn',t:{ru:'Долго искал Төстік братьев — и нашёл! Он привёл их домой вместе со всем скотом. Как же обрадовались старики! С тех пор его зовут Ер Төстік. «Ер» значит «храбрый молодец».',kz:'Төстік ағаларын ұзақ іздеп, ақыры тапты! Оларды бүкіл малымен бірге үйге алып келді. Қарттар қатты қуанды! Сол кезден бастап оны Ер Төстік деп атайды. «Ер» — батыл жігіт деген сөз.'},
    q:{ru:['Что значит «ер»?','Храбрый молодец.'],kz:['«Ер» деген не?','Батыл жігіт.']}},
   {sc:'etHorse',t:{ru:'Ер Төстік женился на Кенжекей. Она умела думать наперёд. Когда пришло время выбирать коня, Кенжекей прошла мимо самых красивых и показала на Шалқұйрыка: «Этот не подведёт». Так и вышло: Шалқұйрық потом не раз спасал батыра. А у нас рядом с Ер Төстіком всегда его беркут.',kz:'Ер Төстік Кенжекейге үйленді. Ол алдын ала ойлай білетін. Ат таңдайтын кез келгенде, Кенжекей ең сұлу аттардың қасынан өтіп кетіп, Шалқұйрықты көрсетті: «Мынау сені тастамайды». Солай болды да: Шалқұйрық кейін батырды талай рет құтқарды. Ал бізде Ер Төстіктің қасында әрқашан бүркіті жүреді.'},
    q:{ru:['Кто выбрал коня Шалқұйрық?','Кенжекей.'],kz:['Шалқұйрықты кім таңдады?','Кенжекей.']}},
   {sc:'etWitch',t:{ru:'Но в тех краях жила злая колдунья Жалмауыз кемпір. Она хитростью заманила Ер Төстіка к глубокой расщелине, и он провалился в подземный мир. Там темно, там живут чудища, и выбраться оттуда очень трудно.',kz:'Бірақ ол өлкеде зұлым Жалмауыз кемпір тұратын. Ол айламен Ер Төстікті терең жарға алып келді, батыр жер астына құлап кетті. Онда қараңғы, онда құбыжықтар тұрады, ол жерден шығу өте қиын.'},
    q:{ru:['Кто заманил Ер Төстіка?','Колдунья Жалмауыз кемпір.'],kz:['Ер Төстікті кім алдады?','Жалмауыз кемпір.']}},
   {sc:'etFriends',t:{ru:'В подземном мире Ер Төстік встретил чудесных друзей. Желаяқ бегал быстрее ветра. Таусоғар был таким сильным, что мог свернуть гору. А Көлтауысар мог выпить целое озеро! Вместе они прошли там, где один ни за что бы не прошёл.',kz:'Жер астында Ер Төстік ғажайып достар тапты. Желаяқ желден де жүйрік жүгіретін. Таусоғар тауды қопара алатындай күшті еді. Ал Көлтауысар бір көлді түгел іше алатын! Бірге олар жалғыз адам ешқашан өте алмайтын жерден өтті.'},
    q:{ru:['Кто из друзей бегал быстрее ветра?','Желаяқ.'],kz:['Достардың қайсысы желден жүйрік еді?','Желаяқ.']}},
   {sc:'etChicks',t:{ru:'Однажды Ер Төстік увидел огромное дерево, а на нём — гнездо великой птицы Самұрық с птенцами. К гнезду подползало страшное чудище! Батыр не испугался: вместе с беркутом он прогнал чудище и спас птенцов.',kz:'Бірде Ер Төстік алып ағашты, ал оның басында ұлы Самұрық құстың балапандары бар ұяны көрді. Ұяға қорқынышты құбыжық жорғалап келе жатыр еді! Батыр қорықпады: бүркітімен бірге құбыжықты қуып, балапандарды құтқарды.'},
    q:{ru:['Кого спас Ер Төстік?','Птенцов птицы Самұрық.'],kz:['Ер Төстік кімді құтқарды?','Самұрық құстың балапандарын.']}},
   {sc:'etHome',t:{ru:'Самұрық вернулась и узнала, кто спас её птенцов. Она посадила Ер Төстіка себе на крылья и вынесла из подземного мира. А дома батыра ждала Кенжекей.',kz:'Самұрық оралып, балапандарын кім құтқарғанын білді. Ол Ер Төстікті қанатына мінгізіп, жер астынан алып шықты. Ал үйде батырды Кенжекей күтіп отыр еді.'},
    q:{ru:['Как Самұрық отблагодарила батыра?','Вынесла его из подземного мира на крыльях.'],kz:['Самұрық батырға қалай алғыс айтты?','Оны қанатымен жер астынан алып шықты.']}}]},
 {id:'samruk',icon:'samruk',name:{ru:'Самұрық — птица счастья',kz:'Самұрық — бақыт құсы'},sub:{ru:'Дерево Бәйтерек и золотое яйцо',kz:'Бәйтерек ағашы және алтын жұмыртқа'},
  pages:[
   {sc:'smTree',t:{ru:'В старинных сказаниях посреди мира растёт великое дерево — Бәйтерек. Его корни уходят в подземный мир, ствол стоит в мире людей и зверей, а крона касается неба. Так дерево соединяет три мира.',kz:'Көне аңыздарда әлемнің ортасында ұлы ағаш — Бәйтерек өседі. Оның тамыры жер астына кетеді, діңі адамдар мен аңдар әлемінде тұрады, ал басы аспанға тиеді. Осылайша ағаш үш әлемді жалғайды.'},
    q:{ru:['Сколько миров соединяет Бәйтерек?','Три: подземный, мир людей и небо.'],kz:['Бәйтерек неше әлемді жалғайды?','Үшеуін: жер асты, адамдар әлемі және аспан.']}},
   {sc:'smBird',t:{ru:'На самой вершине Бәйтерека живёт Самұрық — огромная волшебная птица счастья. Говорят, одним крылом она закрывает небо, а другим встречает солнце на рассвете.',kz:'Бәйтеректің ең басында Самұрық — алып сиқырлы бақыт құсы тұрады. Ол бір қанатымен аспанды жауып, екінші қанатымен таң шапағында күнді қарсы алады деседі.'},
    q:{ru:['Где живёт Самұрық?','На вершине дерева Бәйтерек.'],kz:['Самұрық қайда тұрады?','Бәйтерек ағашының басында.']}},
   {sc:'smEgg',t:{ru:'В гнезде Самұрық лежит золотое яйцо. Оно сияет, как маленькое солнце. Это яйцо — знак жизни, которая всегда начинается заново: после ночи приходит утро, после зимы — весна.',kz:'Самұрықтың ұясында алтын жұмыртқа жатыр. Ол кішкентай күндей жарқырайды. Бұл жұмыртқа — әрдайым қайта басталатын өмірдің белгісі: түннен кейін таң, қыстан кейін көктем келеді.'},
    q:{ru:['Что означает золотое яйцо?','Жизнь, которая всегда начинается заново.'],kz:['Алтын жұмыртқа нені білдіреді?','Әрдайым қайта басталатын өмірді.']}},
   {sc:'smHelp',t:{ru:'Самұрық помогает тем, у кого доброе сердце. Помнишь Ер Төстіка? Он спас её птенцов, и птица вынесла его из подземного мира на своих крыльях. Самұрық никогда не забывает добра.',kz:'Самұрық жүрегі мейірімді адамдарға көмектеседі. Ер Төстік есіңде ме? Ол оның балапандарын құтқарды, ал құс оны қанатымен жер астынан алып шықты. Самұрық жақсылықты ешқашан ұмытпайды.'},
    q:{ru:['Кому помогает Самұрық?','Тем, у кого доброе сердце.'],kz:['Самұрық кімге көмектеседі?','Жүрегі мейірімді адамдарға.']}},
   {sc:'smTower',t:{ru:'В Астане люди построили башню Бәйтерек — как то сказочное дерево. Её высота — 105 метров, это примерно тридцать юрт, поставленных друг на друга! А наверху — огромный золотистый шар. Это яйцо Самұрық.',kz:'Астанада адамдар сол ертегідегі ағаш сияқты Бәйтерек мұнарасын салды. Оның биіктігі — 105 метр, бұл бірінің үстіне бірі қойылған шамамен отыз киіз үй! Ал басында — алып алтын түсті шар. Бұл — Самұрықтың жұмыртқасы.'},
    q:{ru:['Какой высоты башня Бәйтерек?','105 метров.'],kz:['Бәйтерек мұнарасының биіктігі қанша?','105 метр.']}},
   {sc:'smInside',t:{ru:'Внутри шара есть смотровая площадка. Туда поднимает быстрый лифт, и оттуда виден весь город — как с крыла Самұрық! Стекло шара меняет цвет от солнечного света. Будешь в Астане — поднимись наверх и посмотри на город сверху, как Самұрық.',kz:'Шардың ішінде көру алаңы бар. Оған жылдам лифт көтереді, ол жерден бүкіл қала көрінеді — Самұрықтың қанатынан қарағандай! Шардың шынысы күн сәулесінен түсін өзгертеді. Астанаға барсаң, жоғары көтеріліп, қаланы Самұрық сияқты биіктен көр.'},
    q:{ru:['Что находится внутри шара?','Смотровая площадка, откуда видно весь город.'],kz:['Шардың ішінде не бар?','Бүкіл қала көрінетін көру алаңы.']}}]},
 {id:'tomiris',icon:'queen',name:{ru:'Томирис — царица степи',kz:'Томирис — дала патшайымы'},sub:{ru:'Как степь отстояла свою землю',kz:'Дала өз жерін қалай қорғап қалды'},
  pages:[
   {sc:'tmQueen',t:{ru:'Почти две с половиной тысячи лет назад в степях у Каспийского моря кочевали массагеты. Правила ими царица Томирис. Её слушались и старые воины, и молодые.',kz:'Шамамен екі жарым мың жыл бұрын Каспий теңізі маңындағы далада массагеттер көшіп жүрген. Оларды Томирис патшайым басқарған. Оны кәрі жауынгерлер де, жастар да тыңдайтын.'},
    q:{ru:['Кто правил массагетами?','Царица Томирис.'],kz:['Массагеттерді кім басқарды?','Томирис патшайым.']}},
   {sc:'tmEnvoys',t:{ru:'Далеко на юге правил персидский царь Кир. Он уже покорил много стран и захотел забрать и степь. Сначала он прислал послов: «Выходи за меня замуж, и твоя земля станет моей». Томирис сразу поняла, в чём хитрость.',kz:'Алыста, оңтүстікте парсы патшасы Кир билік құрды. Ол көп елді жаулап алған еді, енді даланы да алғысы келді. Алдымен елшілерін жіберді: «Маған тұрмысқа шық, сонда сенің жерің менікі болады». Томирис бұл айланы бірден түсінді.'},
    q:{ru:['Почему Томирис не согласилась?','Она поняла, что Кир хочет забрать её землю.'],kz:['Томирис неге келіспеді?','Кир оның жерін тартып алғысы келетінін түсінді.']}},
   {sc:'tmAnswer',t:{ru:'Она ответила: «Царь Кир, правь своей страной, а мы будем жить на своей». Но Кир не послушал и повёл войско в степь.',kz:'Ол былай жауап берді: «Кир патша, өз еліңді биле, біз өз жерімізде тұрайық». Бірақ Кир тыңдамай, әскерін далаға бастап келді.'},
    q:{ru:['Что ответила Томирис?','Чтобы Кир правил своей страной, а их землю не трогал.'],kz:['Томирис не деп жауап берді?','Кир өз елін билесін, біздің жерге тиіспесін деді.']}},
   {sc:'tmRiders',t:{ru:'Томирис собрала всадников. Кочевники знали степь лучше всех: где вода, где можно укрыться, где пройдут кони. Царица сначала думала, а потом действовала, как хороший шахматист перед ходом.',kz:'Томирис атты әскерін жинады. Көшпелілер даланы бәрінен жақсы білді: су қайда, қайда тасалануға болады, ат қай жерден өтеді. Патшайым алдымен ойланып, сосын әрекет ететін — жүріс жасар алдындағы жақсы шахматшы сияқты.'},
    q:{ru:['Что помогло кочевникам?','Они знали свою степь лучше чужого войска.'],kz:['Көшпелілерге не көмектесті?','Олар өз даласын бөтен әскерден жақсы білді.']}},
   {sc:'tmVictory',t:{ru:'В большой битве степняки победили, и Кир так и не вернулся домой с победой. Эту историю записал древнегреческий историк Геродот.',kz:'Үлкен шайқаста далалықтар жеңді, Кир еліне жеңіспен орала алмады. Бұл оқиғаны көне грек тарихшысы Геродот жазып қалдырған.'},
    q:{ru:['Кто записал историю о Томирис?','Геродот.'],kz:['Томирис туралы оқиғаны кім жазып қалдырды?','Геродот.']}},
   {sc:'tmBoard',t:{ru:'В шахматах самая сильная фигура — ферзь. Когда видишь, как он защищает своего короля, легко вспомнить Томирис.',kz:'Шахматта ең күшті фигура — уәзір. Оның өз патшасын қалай қорғайтынын көргенде, Томирис оңай есіңе түседі.'},
    q:{ru:['Какая фигура в шахматах самая сильная?','Ферзь.'],kz:['Шахматта қай фигура ең күшті?','Уәзір.']}}
  ]}
];
let korI=0,korP=0; const korDone=new Set();
const loadKor=()=>{korDone.clear();try{const a=JSON.parse(LS.getItem('tb-kor')||'[]');if(Array.isArray(a))a.forEach(x=>{if(KOR.some(k=>k.id===x))korDone.add(x);});}catch(e){}};RELOAD.push(loadKor);loadKor();
const saveKor=()=>{touchStreak();try{LS.setItem('tb-kor',JSON.stringify([...korDone]));}catch(e){}};
function korIcon(k){
  if(k==='korkyt')return `<svg viewBox="-46 -175 108 180" aria-hidden="true">${korkytFig()}</svg>`;
  if(k==='kob')return `<svg viewBox="-62 -128 124 132" aria-hidden="true">${horse(TAI,rider())}</svg>`;
  if(k==='aldar')return `<svg viewBox="-46 -160 92 166" aria-hidden="true">${aldarFig()}</svg>`;
  if(k==='ert')return `<svg viewBox="-40 -172 100 178" aria-hidden="true">${ertFig()}</svg>`;
  if(k==='samruk')return `<svg viewBox="-200 -110 400 250" aria-hidden="true">${samrukBig()}</svg>`;
  return `<svg viewBox="-46 -212 92 218" aria-hidden="true">${PIECE[k].art()}</svg>`;
}
function korScene(pg){return svg(KSC[pg.sc](),t().korT);}
function renderKorkyt(){
  const T_=t();
  app.innerHTML=`<div class="sheet paper">
   <div class="row" style="justify-content:space-between;align-items:flex-start"><div style="flex:1 1 300px"><h1>${T_.korT}</h1><p class="lead" style="margin-top:6px">${T_.korLead}</p></div>
    <button type="button" class="btn btn-sm" id="korHome">${T_.korToHome}</button></div>
   <div class="lgrid">${KOR.map((k,i)=>{const d=korDone.has(k.id);
     return `<button type="button" class="lcard ${d?'done':''}" data-k="${i}">${korIcon(k.icon)}<b>${i+1}. ${k.name[L]}</b><small>${k.sub[L]} · ${T_.korPages(k.pages.length)}</small><span class="lst">${d?T_.legRead:T_.legOpen+' →'}</span></button>`;}).join('')}</div></div>`;
  $('korHome').onclick=()=>{view='home';render();};
  app.querySelector('.lgrid').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;korI=+b.dataset.k;korP=0;view='ktale';render();window.scrollTo({top:0});};
}
function renderKtale(){
  const T_=t(),k=KOR[korI],pg=k.pages[korP],N=k.pages.length,last=korP===N-1,q=pg.q[L];
  app.innerHTML=`<div class="spread"><div class="scene" id="scene">${korScene(pg)}</div>
   <section class="page paper" aria-live="polite">
    <div class="head">${medal(korI+1)}<div class="meta">${T_.korPage(korP+1,N)}</div><button type="button" class="btn btn-sm closeX" id="korClose">${T_.korBack}</button></div>
    <h1>${k.name[L]}</h1>
    <div class="who">${T_.korWho}</div>
    <div class="tale"><p>${pg.t[L]}</p></div>
    <div class="ask"><svg viewBox="0 0 104 86" aria-hidden="true">${mini}</svg><div><b>${T_.asks}</b><span class="qtext">${q[0]}</span><br><button type="button" class="reveal" id="rev">${T_.ans}</button><span class="ans" id="ansT" hidden>${q[1]}</span></div></div>
    ${last?`<div class="row"><button type="button" class="btn btn-red" id="korDone">${T_.legDone} ✓</button></div>`:''}
    <nav class="pager"><button type="button" class="btn" id="kPrev" ${korP===0?'disabled':''}>${T_.prev}</button>
     <div class="dots">${k.pages.map((_,i)=>`<button type="button" class="dot" aria-label="${i+1}" ${i===korP?'aria-current="true"':''} data-p="${i}"></button>`).join('')}</div>
     ${last?'':`<button type="button" class="btn btn-red" id="kNext">${T_.nextP}</button>`}</nav>
   </section></div>`;
  const go=p=>{korP=p;renderKtale();const sc=$('scene');if(sc&&sc.getBoundingClientRect().top<0)sc.scrollIntoView({block:'start'});};
  $('korClose').onclick=()=>{view='korkyt';render();};
  $('rev').onclick=()=>{$('ansT').hidden=false;$('rev').hidden=true;};
  $('kPrev').onclick=()=>{if(korP>0)go(korP-1);};
  if($('kNext'))$('kNext').onclick=()=>go(korP+1);
  app.querySelector('.dots').onclick=e=>{const b=e.target.closest('[data-p]');if(b)go(+b.dataset.p);};
  if($('korDone'))$('korDone').onclick=()=>{const first=!korDone.has(k.id);korDone.add(k.id);saveKor();if(first)step();
    if(korI<KOR.length-1){korI++;korP=0;renderKtale();window.scrollTo({top:0});}else{view='korkyt';render();}};
}
function korBanner(T_){
  return `<div class="kbanner"><svg viewBox="-46 -175 108 180" aria-hidden="true">${korkytFig()}</svg>
   <div><b>${T_.kBanT}</b><p>${T_.kBanD}</p></div><button type="button" class="btn btn-gold" id="toKor">${T_.kBanGo} →</button></div>`;
}

const PUZ2=[{"id": "m6", "g": "mate", "lv": 0, "pcs": "bkg8 bpf7 bpg7 bph7 wqe2 wkg1", "sol": [["e2", "e8"]], "hp": "Q", "name": {"ru": "Ферзь на краю", "kz": "Шеттегі уәзір"}, "say": {"ru": "Чёрный король снова прячется за пешками. Кто из белых достанет его по линии?", "kz": "Қара патша тағы пешкаларының артына тығылды. Ақтардың қайсысы оған сызықпен жетеді?"}, "why": {"ru": "Ферзь встал на последнюю горизонталь и напал на короля. Его пешки закрыли ему дорогу вперёд — это мат!", "kz": "Уәзір соңғы қатарға тұрып, патшаға шабуыл жасады. Пешкалары оның алдағы жолын жапты — бұл мат!"}}, {"id": "m7", "g": "mate", "lv": 0, "pcs": "bka8 wkb6 wqc1", "sol": [["c1", "c8"]], "hp": "Q", "name": {"ru": "Король в углу", "kz": "Бұрыштағы патша"}, "say": {"ru": "Белый король подошёл вплотную. Найди ход ферзя, после которого чёрному королю некуда деться. Осторожно: если шаха не будет, а ходить королю будет некуда, это пат — ничья!", "kz": "Ақ патша жақын келді. Қара патшаға барар жер қалмайтындай уәзірдің жүрісін тап. Абайла: шах болмай, ал патшаның жүретін жері қалмаса, бұл — пат, тең ойын!"}, "why": {"ru": "Ферзь нападает по линии, а соседние клетки сторожит белый король. Мат! Если бы ферзь не напал, а просто запер короля, был бы пат — ничья.", "kz": "Уәзір сызық бойымен шабуыл жасайды, ал көрші шаршыларды ақ патша күзетеді. Мат! Уәзір шабуыл жасамай, патшаны жай қамап қойса, пат — тең ойын болар еді."}}, {"id": "m8", "g": "mate", "lv": 0, "pcs": "bkh8 wkh6 wra1", "sol": [["a1", "a8"]], "hp": "R", "name": {"ru": "Ладья и король", "kz": "Тура мен патша"}, "say": {"ru": "Белый король встал прямо перед чёрным. Теперь дело за ладьёй!", "kz": "Ақ патша қара патшаның дәл алдына тұрды. Енді кезек турада!"}, "why": {"ru": "Ладья напала по последней горизонтали. Вперёд король не пройдёт — там белый король. Это мат!", "kz": "Тура соңғы қатар бойымен шабуыл жасады. Алға патша өте алмайды — онда ақ патша тұр. Бұл мат!"}}, {"id": "m9", "g": "mate", "lv": 0, "pcs": "bkd8 wra7 wrh1 wke1", "sol": [["h1", "h8"]], "hp": "R", "name": {"ru": "Лесенка", "kz": "Баспалдақ"}, "say": {"ru": "Одна ладья уже держит линию. Куда поставить вторую?", "kz": "Бір тура сызықты ұстап тұр. Екіншісін қайда қоясың?"}, "why": {"ru": "Верхняя ладья закрыла королю дорогу вперёд, а вторая напала по его линии. Две ладьи шагают, как по лесенке, — мат!", "kz": "Жоғарғы тура патшаның алдыңғы жолын жапты, екіншісі оның сызығымен шабуыл жасады. Екі тура баспалдақпен жүргендей — мат!"}}, {"id": "m10", "g": "mate", "lv": 1, "pcs": "bka8 brb8 bpa7 bpb7 wne6 wkg1", "sol": [["e6", "c7"]], "hp": "N", "name": {"ru": "Конь в гостях", "kz": "Ат қонақта"}, "say": {"ru": "Король в углу, а вокруг только свои. Кто умеет прыгать через всех?", "kz": "Патша бұрышта, айналасында тек өзінікілер. Бәрінің үстінен кім секіре алады?"}, "why": {"ru": "Конь прыгнул и напал на короля. Король не может уйти: все клетки заняли его же друзья. Такой мат называют «спёртым».", "kz": "Ат секіріп, патшаға шабуыл жасады. Патша кете алмайды: барлық шаршыны өз достары алып тұр. Мұндай матты «тұншықтыру» деп атайды."}}, {"id": "m11", "g": "mate", "lv": 1, "pcs": "bkg8 brd8 bpf7 bpg7 bph7 wbb2 wqg4 wkg1", "sol": [["g4", "g7"]], "hp": "Q", "name": {"ru": "Длинная стрела", "kz": "Ұзын жебе"}, "say": {"ru": "Слон целится издалека по диагонали. Ферзь может пойти прямо к королю — слон его прикроет.", "kz": "Піл алыстан қиғашпен көздеп тұр. Уәзір патшаға тура бара алады — піл оны қорғайды."}, "why": {"ru": "Ферзь съел пешку прямо перед королём. Король не может съесть ферзя: его охраняет слон. Мат!", "kz": "Уәзір патшаның дәл алдындағы пешканы жеді. Патша уәзірді жей алмайды: оны піл қорғайды. Мат!"}}, {"id": "m12", "g": "mate", "lv": 1, "pcs": "bkg8 brf8 bpf7 bpg7 bph7 wng5 wqh5 wkg1", "sol": [["h5", "h7"]], "hp": "Q", "name": {"ru": "Ферзь и конь", "kz": "Уәзір мен ат"}, "say": {"ru": "Конь уже стоит рядом с королём. Ферзь может ворваться — конь его прикроет.", "kz": "Ат патшаның қасында тұр. Уәзір кіріп бара алады — ат оны қорғайды."}, "why": {"ru": "Ферзь съел пешку у короля. Съесть его нельзя — охраняет конь. Убежать некуда: рядом своя ладья. Мат!", "kz": "Уәзір патшаның қасындағы пешканы жеді. Оны жеуге болмайды — ат қорғайды. Қашатын жер жоқ: қасында өз турасы. Мат!"}}, {"id": "m13", "g": "mate", "lv": 1, "pcs": "bka8 wrh7 wrg1 wke1", "sol": [["g1", "g8"]], "hp": "R", "name": {"ru": "Две ладьи у угла", "kz": "Бұрыштағы екі тура"}, "say": {"ru": "Одна ладья уже заперла короля сверху. Вторая может закончить дело.", "kz": "Бір тура патшаны жоғарыдан қамап тастады. Екіншісі істі бітіре алады."}, "why": {"ru": "Ладья напала по линии короля, а вторая не даёт ему шагнуть вниз. Мат!", "kz": "Тура патша тұрған сызықпен шабуыл жасады, ал екіншісі оған төмен түсуге жол бермейді. Мат!"}}, {"id": "m14", "g": "mate", "lv": 0, "pcs": "bke8 wke6 wqa1", "sol": [["a1", "h8"], ["a1", "a8"]], "hp": "Q", "name": {"ru": "Король против короля", "kz": "Патша мен патша"}, "say": {"ru": "Белый король стоит прямо напротив чёрного. Куда ударит ферзь?", "kz": "Ақ патша қара патшаның дәл қарсысында тұр. Уәзір қайда соққы береді?"}, "why": {"ru": "Ферзь напал по последней горизонтали, а все клетки впереди сторожит белый король. Мат!", "kz": "Уәзір соңғы қатар бойымен шабуыл жасады, ал алдағы барлық шаршыны ақ патша күзетеді. Мат!"}}, {"id": "m15", "g": "mate", "lv": 1, "pcs": "bkh8 bph7 wbh6 wra1 wkg1", "sol": [["a1", "a8"]], "hp": "R", "name": {"ru": "Слон и ладья", "kz": "Піл мен тура"}, "say": {"ru": "Слон уже сторожит одну клетку возле короля. Ладье осталось напасть.", "kz": "Піл патшаның қасындағы бір шаршыны күзетіп тұр. Тураға шабуыл жасау ғана қалды."}, "why": {"ru": "Ладья напала по линии. Одну клетку закрыла сама ладья, другую сторожит слон. Мат!", "kz": "Тура сызықпен шабуыл жасады. Бір шаршыны тураның өзі жабады, екіншісін піл күзетеді. Мат!"}}, {"id": "m16", "g": "mate", "lv": 2, "pcs": "bkh8 wnf6 wrb7 wkg1", "sol": [["b7", "h7"]], "hp": "R", "name": {"ru": "Степной мат", "kz": "Дала маты"}, "say": {"ru": "Конь стоит рядом с королём. Как ладье и коню действовать вместе?", "kz": "Ат патшаның қасында тұр. Тура мен ат қалай бірге әрекет етеді?"}, "why": {"ru": "Ладья встала вплотную к королю, а конь её охраняет и сторожит последнюю свободную клетку. Этот мат называют «арабским» — ему больше тысячи лет!", "kz": "Тура патшаның жанына тұрды, ал ат оны қорғап, соңғы бос шаршыны күзетеді. Бұл матты «араб маты» дейді — оған мың жылдан асады!"}}, {"id": "m17", "g": "mate", "lv": 2, "pcs": "bkg8 bpf7 bph7 wpf6 wqh6 wkg1", "sol": [["h6", "g7"]], "hp": "Q", "name": {"ru": "Пешка-помощник", "kz": "Көмекші пешка"}, "say": {"ru": "Белая пешка пробралась к самому королю. Кто может встать рядом с ним?", "kz": "Ақ пешка патшаның өзіне дейін жетті. Оның қасына кім тұра алады?"}, "why": {"ru": "Ферзь встал прямо перед королём. Съесть его нельзя: его охраняет пешка. Даже маленькая пешка помогает поставить мат!", "kz": "Уәзір патшаның дәл алдына тұрды. Оны жеуге болмайды: оны пешка қорғайды. Кішкентай пешка да мат қоюға көмектеседі!"}}, {"id": "w1", "g": "win", "lv": 0, "pcs": "bkg8 brd5 bpg7 wbf3 wkg1", "sol": [["f3", "d5"]], "hp": "B", "name": {"ru": "Беззащитная ладья", "kz": "Қорғансыз тура"}, "say": {"ru": "Чёрная ладья стоит одна, её никто не охраняет. Кто из белых может её съесть?", "kz": "Қара тура жалғыз тұр, оны ешкім қорғамайды. Ақтардың қайсысы оны жей алады?"}, "why": {"ru": "Слон съел ладью по диагонали, и в ответ его никто не съест. Фигуру, которую никто не охраняет, можно смело брать.", "kz": "Піл тураны қиғашпен жеді, оны ешкім қайта жемейді. Ешкім қорғамаған фигураны батыл алуға болады."}}, {"id": "w2", "g": "win", "lv": 0, "pcs": "bkg8 bpg7 bqd7 wnb6 wkg1", "sol": [["b6", "d7"]], "hp": "N", "name": {"ru": "Прыжок за ферзём", "kz": "Уәзірге секіріс"}, "say": {"ru": "Чёрный ферзь зазевался. Конь может до него допрыгнуть!", "kz": "Қара уәзір аңдамай қалды. Ат оған секіріп жете алады!"}, "why": {"ru": "Конь прыгнул и съел ферзя — самую сильную фигуру! Никто не может съесть его в ответ.", "kz": "Ат секіріп, уәзірді — ең күшті фигураны жеді! Оны ешкім қайта жей алмайды."}}, {"id": "w3", "g": "win", "lv": 1, "pcs": "bkg8 bpf7 bpg7 bph7 bra8 wqf3 wkg1", "sol": [["f3", "a8"]], "hp": "Q", "name": {"ru": "Что съесть?", "kz": "Нені жеу керек?"}, "say": {"ru": "Ферзь может съесть пешку у короля или ладью в углу. Только одно из них безопасно!", "kz": "Уәзір патшаның қасындағы пешканы не бұрыштағы тураны жей алады. Тек біреуі ғана қауіпсіз!"}, "why": {"ru": "Ладью в углу никто не охраняет — её можно брать. А пешку у короля охраняет сам король: если ферзь её съест, король съест ферзя.", "kz": "Бұрыштағы тураны ешкім қорғамайды — оны алуға болады. Ал патшаның қасындағы пешканы патшаның өзі қорғайды: уәзір оны жесе, патша уәзірді жейді."}}, {"id": "w4", "g": "win", "lv": 0, "pcs": "bkg8 bnd5 wpe4 wkg1", "sol": [["e4", "d5"]], "hp": "P", "name": {"ru": "Пешка бьёт наискосок", "kz": "Пешка қиғаш жейді"}, "say": {"ru": "Вспомни, как бьёт пешка. Она может съесть коня!", "kz": "Пешканың қалай жейтінін еске түсір. Ол атты жей алады!"}, "why": {"ru": "Пешка ходит прямо, а бьёт наискосок. Она съела коня — фигуру намного сильнее себя!", "kz": "Пешка тура жүреді, бірақ қиғаш жейді. Ол өзінен әлдеқайда күшті атты жеді!"}}, {"id": "w5", "g": "win", "lv": 1, "pcs": "bkg8 bpb7 bna6 bbd1 wra1 wkh3 wph2", "sol": [["a1", "d1"]], "hp": "R", "name": {"ru": "Охраняемый конь", "kz": "Қорғалған ат"}, "say": {"ru": "Ладья может съесть двоих. Но одного из них сторожит пешка. Кого брать?", "kz": "Тура екеуін жей алады. Бірақ біреуін пешка күзетіп тұр. Қайсысын алу керек?"}, "why": {"ru": "Слона никто не охраняет — его можно брать. А коня охраняет пешка: съешь коня, и пешка съест ладью.", "kz": "Пілді ешкім қорғамайды — оны алуға болады. Ал атты пешка қорғайды: атты жесең, пешка тураны жейді."}}, {"id": "w6", "g": "win", "lv": 0, "pcs": "bkg8 bph7 bqb5 wbe2 wkg1", "sol": [["e2", "b5"]], "hp": "B", "name": {"ru": "Стрела слона", "kz": "Пілдің жебесі"}, "say": {"ru": "Слон стреляет по диагонали. Посмотри, кто стоит у него на пути!", "kz": "Піл қиғашпен атады. Оның жолында кім тұрғанына қара!"}, "why": {"ru": "Слон съел чёрного ферзя. Ферзь — самая сильная фигура, поэтому это большая победа!", "kz": "Піл қара уәзірді жеді. Уәзір — ең күшті фигура, сондықтан бұл үлкен жеңіс!"}}, {"id": "f1", "g": "fork", "lv": 1, "pcs": "bke8 bra8 bpd7 wnb5 wke1", "sol": [["b5", "c7"]], "hp": "N", "name": {"ru": "Вилка коня", "kz": "Аттың айыры"}, "say": {"ru": "Конь может напасть сразу на двоих: на короля и на ладью. Найди такой прыжок!", "kz": "Ат бірден екеуіне шабуыл жасай алады: патшаға да, тураға да. Сондай секірісті тап!"}, "why": {"ru": "Конь напал и на короля, и на ладью. Король должен уйти, а следующим ходом конь съест ладью. Нападение на двоих сразу называют «вилкой».", "kz": "Ат патшаға да, тураға да шабуыл жасады. Патша кетуі керек, ал келесі жүрісте ат тураны жейді. Бірден екеуіне шабуылды «айыр» деп атайды."}}, {"id": "f2", "g": "fork", "lv": 1, "pcs": "bkg8 bqc8 bpf7 bpg7 bph7 wnd5 wkg1", "sol": [["d5", "e7"]], "hp": "N", "name": {"ru": "Король и ферзь", "kz": "Патша мен уәзір"}, "say": {"ru": "Найди прыжок, после которого конь нападёт на короля и на ферзя сразу.", "kz": "Ат патшаға да, уәзірге да бірден шабуыл жасайтын секірісті тап."}, "why": {"ru": "Шах королю и нападение на ферзя! Король обязан спасаться, и ферзь достанется коню.", "kz": "Патшаға шах және уәзірге шабуыл! Патша құтылуы керек, ал уәзір атқа қалады."}}, {"id": "f3", "g": "fork", "lv": 2, "pcs": "bkb8 bpa7 bqe7 wnd4 wkg1", "sol": [["d4", "c6"]], "hp": "N", "name": {"ru": "Дальний прыжок", "kz": "Алыс секіріс"}, "say": {"ru": "Король и ферзь стоят далеко друг от друга. Есть клетка, с которой конь достанет обоих!", "kz": "Патша мен уәзір бір-бірінен алыс тұр. Ат екеуіне де жететін шаршы бар!"}, "why": {"ru": "С этой клетки конь нападает и на короля, и на ферзя. Король уходит — ферзь наш!", "kz": "Осы шаршыдан ат патшаға да, уәзірге да шабуыл жасайды. Патша кетеді — уәзір біздікі!"}}, {"id": "f4", "g": "fork", "lv": 2, "pcs": "bkg8 bpg7 bnc5 bre5 wpd3 wkg1", "sol": [["d3", "d4"]], "hp": "P", "name": {"ru": "Вилка пешки", "kz": "Пешканың айыры"}, "say": {"ru": "Даже маленькая пешка умеет делать вилку. Куда ей шагнуть?", "kz": "Кішкентай пешка да айыр жасай алады. Ол қайда басуы керек?"}, "why": {"ru": "Пешка шагнула вперёд и напала сразу на коня и на ладью. Обеих не спасти — одну она съест!", "kz": "Пешка алға басып, атқа да, тураға да бірден шабуыл жасады. Екеуін бірдей құтқару мүмкін емес — біреуін жейді!"}}, {"id": "s1", "g": "save", "lv": 1, "pcs": "wkg1 wpf2 wpg2 wph2 wrd1 bre1 bkg8", "sol": [["d1", "e1"]], "hp": "R", "name": {"ru": "Съешь нападающего", "kz": "Шабуылдаушыны же"}, "say": {"ru": "Шах белому королю! Уйти некуда. Но, может быть, кто-то съест обидчика?", "kz": "Ақ патшаға шах! Кететін жер жоқ. Бәлкім, біреу шабуылдаушыны жей ала ма?"}, "why": {"ru": "Белая ладья съела чёрную, и шаха больше нет. Это третий способ спастись: съесть того, кто нападает.", "kz": "Ақ тура қара тураны жеді, енді шах жоқ. Бұл құтылудың үшінші тәсілі: шабуыл жасағанды жеу."}}, {"id": "s2", "g": "save", "lv": 1, "pcs": "wkg1 wpf2 wpg2 wph2 wbe3 bra1 bkg8", "sol": [["e3", "c1"]], "hp": "B", "name": {"ru": "Закройся!", "kz": "Жабыл!"}, "say": {"ru": "Чёрная ладья напала издалека. Уйти король не может. Кто встанет между ними?", "kz": "Қара тура алыстан шабуыл жасады. Патша кете алмайды. Олардың арасына кім тұрады?"}, "why": {"ru": "Слон встал между ладьёй и королём и закрыл его. Это второй способ спастись от шаха.", "kz": "Піл тура мен патшаның арасына тұрып, оны жапты. Бұл шахтан құтылудың екінші тәсілі."}}, {"id": "s3", "g": "save", "lv": 0, "pcs": "wke1 wpd2 wpe2 wpg2 bra1 bkg8", "sol": [["e1", "f2"]], "hp": "K", "name": {"ru": "Отойди в сторону", "kz": "Бүйірге шық"}, "say": {"ru": "Шах! Закрыться нечем, съесть ладью нельзя. Найди для короля безопасную клетку.", "kz": "Шах! Жабылатын ешкім жоқ, тураны жеуге болмайды. Патшаға қауіпсіз шаршы тап."}, "why": {"ru": "Король ушёл с линии ладьи на безопасную клетку. Это первый способ спастись — уйти.", "kz": "Патша тураның сызығынан қауіпсіз шаршыға кетті. Бұл құтылудың бірінші тәсілі — кету."}}];
/* --- новые задачи Алдара: математика --- */
const AQM2=[
 {lv:0,v:'🍎🍎🍎🍎',q:{ru:'У Алдара 4 яблока. Соседка угостила его ещё тремя. Сколько яблок стало у Алдара?',kz:'Алдарда 4 алма бар. Көрші апай оған тағы үш алма берді. Алдарда неше алма болды?'},
  o:['6','7','8'],a:1,h:{ru:'К 4 прибавь 3. Можно считать на пальцах: 5, 6, 7…',kz:'4-ке 3-ті қос. Саусақпен санауға болады: 5, 6, 7…'},
  e:{ru:'4 + 3 = 7. Алдар поделился яблоками с детьми аула.',kz:'4 + 3 = 7. Алдар алмаларды ауыл балаларымен бөлісті.'}},
 {lv:0,v:'🐑🐑🐑🐑🐑🐑🐑',q:{ru:'Алдар пасёт овец на лугу. Посчитай: сколько их?',kz:'Алдар шалғында қой бағып жүр. Санап көр: неше қой?'},
  o:['6','7','8'],a:1,h:{ru:'Трогай каждую овцу пальцем и называй число.',kz:'Әр қойды саусағыңмен түртіп, санын ата.'},
  e:{ru:'Семь овец. Бай пересчитал — все на месте!',kz:'Жеті қой. Бай санап шықты — бәрі орнында!'}},
 {lv:0,v:'🐎🐎🐎 🐫🐫',q:{ru:'Кого у бая больше: коней или верблюдов?',kz:'Байда кім көп: аттар ма, түйелер ме?'},
  o:{ru:['Коней','Верблюдов','Поровну'],kz:['Аттар','Түйелер','Тең']},a:0,h:{ru:'Поставь каждого верблюда в пару с конём. Кто останется без пары?',kz:'Әр түйеге бір аттан жұп қой. Кім жұпсыз қалады?'},
  e:{ru:'Коней 3, верблюдов 2. 3 больше, чем 2: один конь остался без пары.',kz:'Ат 3, түйе 2. 3 саны 2-ден көп: бір ат жұпсыз қалды.'}},
 {lv:0,v:'🥚🥚🥚🥚🥚🥚🥚🥚',q:{ru:'Куры снесли 8 яиц. Алдар сварил 2 на завтрак. Сколько яиц осталось?',kz:'Тауықтар 8 жұмыртқа салды. Алдар таңғы асқа 2-еуін пісірді. Неше жұмыртқа қалды?'},
  o:['5','6','10'],a:1,h:{ru:'Закрой пальцем 2 яйца и посчитай остальные.',kz:'2 жұмыртқаны саусағыңмен жауып, қалғанын сана.'},
  e:{ru:'8 − 2 = 6 яиц.',kz:'8 − 2 = 6 жұмыртқа.'}},
 {lv:0,v:{t:'5 + 5'},q:{ru:'На одной руке у Алдара 5 пальцев. Сколько пальцев на двух руках?',kz:'Алдардың бір қолында 5 саусақ бар. Екі қолында неше саусақ?'},
  o:['9','10','11'],a:1,h:{ru:'Посмотри на свои руки!',kz:'Өз қолыңа қара!'},
  e:{ru:'5 + 5 = 10. Вот почему так удобно считать десятками.',kz:'5 + 5 = 10. Сондықтан ондықпен санау ыңғайлы.'}},
 {lv:0,v:'🍞🍞🍞',q:{ru:'К Алдару пришли 3 гостя. На дастархане 3 лепёшки. Хватит ли каждому гостю по одной?',kz:'Алдарға 3 қонақ келді. Дастарханда 3 нан бар. Әр қонаққа бір наннан жете ме?'},
  o:{ru:['Да, всем хватит','Нет, не хватит','Одна лишняя'],kz:['Иә, бәріне жетеді','Жоқ, жетпейді','Біреуі артық']},a:0,h:{ru:'Дай каждому гостю одну лепёшку. Осталось что-нибудь?',kz:'Әр қонаққа бір нан бер. Бірдеңе қалды ма?'},
  e:{ru:'3 гостя и 3 лепёшки — поровну. Каждому по одной.',kz:'3 қонақ және 3 нан — тең. Әрқайсысына біреуден.'}},
 {lv:0,v:{t:'7 · 8 · 9 · ?'},q:{ru:'Бай считает баранов: 7, 8, 9… Какое число он скажет дальше?',kz:'Бай қошқарларды санайды: 7, 8, 9… Ол келесі қандай санды айтады?'},
  o:['10','11','90'],a:0,h:{ru:'Каждый раз число становится на один больше.',kz:'Сан әр жолы бірге көбейеді.'},
  e:{ru:'После 9 идёт 10 — первое «круглое» число.',kz:'9-дан кейін 10 келеді — алғашқы «дөңгелек» сан.'}},
 {lv:0,v:'⭐⭐⭐⭐⭐⭐',q:{ru:'Вечером Аружан насчитала на небе 6 звёзд. Потом зажглись ещё 4. Сколько звёзд стало?',kz:'Кешке Аружан аспаннан 6 жұлдыз санады. Сосын тағы 4 жұлдыз жанды. Неше жұлдыз болды?'},
  o:['9','10','11'],a:1,h:{ru:'От 6 отсчитай ещё четыре: 7, 8, 9…',kz:'6-дан тағы төртеуін сана: 7, 8, 9…'},
  e:{ru:'6 + 4 = 10 звёзд.',kz:'6 + 4 = 10 жұлдыз.'}},
 {lv:0,v:'🧀🧀🧀🧀🧀🧀🧀🧀🧀🧀',q:{ru:'Бабушка поровну раздала Аружан и Ерасылу 10 кусочков курта. Сколько курта у каждого?',kz:'Әжесі Аружан мен Ерасылға 10 түйір құртты тең бөліп берді. Әрқайсысында неше құрт?'},
  o:['4','5','6'],a:1,h:{ru:'Раздавай по одному: первому, второму, первому, второму…',kz:'Бір-бірден тарат: біріншіге, екіншіге, біріншіге, екіншіге…'},
  e:{ru:'10 : 2 = 5. По пять кусочков каждому.',kz:'10 : 2 = 5. Әрқайсысына бес түйірден.'}},
 {lv:0,v:{t:'7   ?   5'},q:{ru:'Какой знак поставить между числами 7 и 5?',kz:'7 мен 5 сандарының арасына қандай белгі қоямыз?'},
  o:['>','<','='],a:0,h:{ru:'Знак как открытый рот: он открыт к большему числу, а клювик смотрит на меньшее.',kz:'Белгі ашық ауыз сияқты: үлкен санға қарай ашылады, ал тұмсығы кіші санға қарайды.'},
  e:{ru:'7 > 5: семь больше пяти. Рот открыт к 7, клювик смотрит на 5.',kz:'7 > 5: жеті бестен үлкен. Аузы 7-ге ашық, тұмсығы 5-ке қарайды.'}},
 {lv:0,v:'🐄🐄🐄🐄',q:{ru:'У бая 4 коровы, а у Алдара — ни одной. Сколько коров у них вместе?',kz:'Байда 4 сиыр бар, ал Алдарда бір де біреуі жоқ. Екеуінде барлығы неше сиыр?'},
  o:['0','4','8'],a:1,h:{ru:'Если прибавить ноль, число не меняется.',kz:'Нөлді қоссаң, сан өзгермейді.'},
  e:{ru:'4 + 0 = 4. Ноль — это «ничего».',kz:'4 + 0 = 4. Нөл — «ештеңе» деген сөз.'}},
 {lv:1,v:{t:'5 × 4'},q:{ru:'Алдар купил 5 лепёшек, каждая стоит 4 тиына. Сколько он заплатил?',kz:'Алдар 5 нан сатып алды, әрқайсысы 4 тиын тұрады. Ол қанша төледі?'},
  o:['9','20','25'],a:1,h:{ru:'4 + 4 + 4 + 4 + 4 = ?',kz:'4 + 4 + 4 + 4 + 4 = ?'},
  e:{ru:'5 × 4 = 20 тиынов.',kz:'5 × 4 = 20 тиын.'}},
 {lv:1,v:'🐎🐎🐎🐎🐎🐎',q:{ru:'Кузнец подковал 6 коней, каждому по 4 подковы. Сколько подков он сделал?',kz:'Ұста 6 атты тағалады, әрқайсысына 4 тағадан. Ол неше таға жасады?'},
  o:['10','24','26'],a:1,h:{ru:'У каждого коня 4 копыта. 6 раз по 4.',kz:'Әр аттың 4 тұяғы бар. 6 рет 4-тен.'},
  e:{ru:'6 × 4 = 24 подковы.',kz:'6 × 4 = 24 таға.'}},
 {lv:1,v:{t:'24 : 3'},q:{ru:'24 барана разделили поровну на 3 отары. Сколько баранов в каждой отаре?',kz:'24 қошқарды 3 отарға тең бөлді. Әр отарда неше қошқар?'},
  o:['6','8','9'],a:1,h:{ru:'Какое число, умноженное на 3, даст 24?',kz:'Қандай санды 3-ке көбейтсе, 24 шығады?'},
  e:{ru:'24 : 3 = 8, потому что 8 × 3 = 24.',kz:'24 : 3 = 8, өйткені 8 × 3 = 24.'}},
 {lv:1,v:{t:'8:00 + 3 ч'},q:{ru:'Алдар выехал из аула в 8 часов утра и ехал 3 часа. Во сколько он приехал?',kz:'Алдар ауылдан таңғы 8-де шығып, 3 сағат жүрді. Ол сағат нешеде жетті?'},
  o:['10:00','11:00','12:00'],a:1,h:{ru:'Отсчитай часы: 9, 10, 11…',kz:'Сағаттарды сана: 9, 10, 11…'},
  e:{ru:'8 + 3 = 11. Алдар приехал в 11 часов.',kz:'8 + 3 = 11. Алдар сағат 11-де жетті.'}},
 {lv:1,v:{t:'100 − 35'},q:{ru:'У Алдара 100 тиынов. Он купил тюбетейку за 35. Сколько тиынов у него осталось?',kz:'Алдарда 100 тиын бар. Ол 35 тиынға тақия сатып алды. Оның неше тиыны қалды?'},
  o:['55','65','75'],a:1,h:{ru:'Сначала отними 30, потом ещё 5.',kz:'Алдымен 30-ды ал, сосын тағы 5-ті.'},
  e:{ru:'100 − 30 = 70, 70 − 5 = 65.',kz:'100 − 30 = 70, 70 − 5 = 65.'}},
 {lv:1,v:'CCCCCCCCCCCC',q:{ru:'Алдар разложил 12 монет поровну в 3 кошелька. Потом из одного кошелька потратил 2 монеты. Сколько монет осталось в этом кошельке?',kz:'Алдар 12 тиынды 3 әмиянға тең салды. Сосын бір әмияннан 2 тиын жұмсады. Сол әмиянда неше тиын қалды?'},
  o:['2','4','10'],a:0,h:{ru:'Сначала узнай, сколько монет в одном кошельке.',kz:'Алдымен бір әмиянда неше тиын барын біл.'},
  e:{ru:'12 : 3 = 4 монеты в кошельке. 4 − 2 = 2.',kz:'Бір әмиянда 12 : 3 = 4 тиын. 4 − 2 = 2.'}},
 {lv:1,v:{t:'□ + □ = 14'},q:{ru:'Два одинаковых мешка с зерном вместе весят 14 кг. Сколько весит один мешок?',kz:'Бірдей екі қап астық бірге 14 кг тартады. Бір қап қанша тартады?'},
  o:['6 кг','7 кг','8 кг'],a:1,h:{ru:'Какое число, сложенное с самим собой, даёт 14?',kz:'Қандай сан өзіне қосылғанда 14 болады?'},
  e:{ru:'7 + 7 = 14, значит, один мешок — 7 кг.',kz:'7 + 7 = 14, демек, бір қап — 7 кг.'}},
 {lv:1,v:'🦅',q:{ru:'Беркут пролетает 3 км за минуту. Сколько километров он пролетит за 5 минут?',kz:'Бүркіт минутына 3 км ұшады. Ол 5 минутта неше шақырым ұшады?'},
  o:['8','15','35'],a:1,h:{ru:'Каждую минуту ещё 3 км: 3, 6, 9…',kz:'Әр минут сайын тағы 3 км: 3, 6, 9…'},
  e:{ru:'5 × 3 = 15 км.',kz:'5 × 3 = 15 км.'}},
 {lv:1,v:{t:'1 м = 100 см'},q:{ru:'Верёвка длиной 2 метра. Алдар отрезал от неё 50 см. Сколько сантиметров осталось?',kz:'Жіптің ұзындығы 2 метр. Алдар одан 50 см кесіп алды. Неше сантиметр қалды?'},
  o:['50 см','150 см','250 см'],a:1,h:{ru:'2 метра — это 200 см.',kz:'2 метр — бұл 200 см.'},
  e:{ru:'200 − 50 = 150 см.',kz:'200 − 50 = 150 см.'}},
 {lv:1,v:'🐔🐔🐔🐔🐔',q:{ru:'У Алдара 5 кур. Каждая несёт по 2 яйца в день. Сколько яиц будет за 3 дня?',kz:'Алдардың 5 тауығы бар. Әрқайсысы күніне 2 жұмыртқадан салады. 3 күнде неше жұмыртқа болады?'},
  o:['10','15','30'],a:2,h:{ru:'Сначала посчитай, сколько яиц за один день.',kz:'Алдымен бір күнде неше жұмыртқа болатынын сана.'},
  e:{ru:'За день 5 × 2 = 10 яиц. За 3 дня 10 × 3 = 30.',kz:'Бір күнде 5 × 2 = 10 жұмыртқа. 3 күнде 10 × 3 = 30.'}},
 {lv:1,v:{t:'? − 7 = 8'},q:{ru:'Алдар задумал число, отнял от него 7 и получил 8. Какое число он задумал?',kz:'Алдар бір сан ойлап, одан 7-ні алып, 8 алды. Ол қандай сан ойлады?'},
  o:['1','15','56'],a:1,h:{ru:'Сделай наоборот: к 8 прибавь 7.',kz:'Керісінше жаса: 8-ге 7-ні қос.'},
  e:{ru:'8 + 7 = 15. Проверим: 15 − 7 = 8.',kz:'8 + 7 = 15. Тексерейік: 15 − 7 = 8.'}}
];
/* --- новые задачи Алдара: логика --- */
const AQL2=[
 {lv:0,v:'🐑🐑🐐🐑',q:{ru:'Кто здесь лишний?',kz:'Мұнда кім артық?'},
  o:{ru:['Овца','Коза','Все одинаковые'],kz:['Қой','Ешкі','Бәрі бірдей']},a:1,h:{ru:'Посмотри на рога и шерсть.',kz:'Мүйізі мен жүніне қара.'},
  e:{ru:'Три овцы и одна коза. Коза — лишняя.',kz:'Үш қой және бір ешкі. Ешкі — артық.'}},
 {lv:0,v:'🍎🍐🍎🍐🍎❓',q:{ru:'Алдар выкладывает фрукты по порядку. Что будет дальше?',kz:'Алдар жемістерді ретімен қояды. Келесі не болады?'},
  o:['🍎','🍐','🍞'],a:1,h:{ru:'Яблоко, груша, яблоко, груша… Что чередуется?',kz:'Алма, алмұрт, алма, алмұрт… Не кезектеседі?'},
  e:{ru:'Яблоко и груша идут по очереди. После яблока — груша.',kz:'Алма мен алмұрт кезекпен келеді. Алмадан кейін — алмұрт.'}},
 {lv:0,v:'🐎🐫🐎🐫🐎❓',q:{ru:'Караван идёт по порядку. Кто пойдёт следующим?',kz:'Керуен ретімен жүріп келеді. Келесі кім жүреді?'},
  o:['🐎','🐫','🐑'],a:1,h:{ru:'Конь, верблюд, конь, верблюд…',kz:'Ат, түйе, ат, түйе…'},
  e:{ru:'Конь и верблюд чередуются. После коня идёт верблюд.',kz:'Ат пен түйе кезектеседі. Аттан кейін түйе жүреді.'}},
 {lv:0,v:'🔺🔵🔺🔵🔺❓',q:{ru:'Какая фигура будет следующей?',kz:'Келесі қандай пішін болады?'},
  o:['🔺','🔵','⭐'],a:1,h:{ru:'Треугольник, круг, треугольник…',kz:'Үшбұрыш, дөңгелек, үшбұрыш…'},
  e:{ru:'Треугольник и круг идут по очереди. Дальше круг.',kz:'Үшбұрыш пен дөңгелек кезектеседі. Келесісі — дөңгелек.'}},
 {lv:0,v:null,q:{ru:'Аружан выше Ерасыла, а Ерасыл выше маленькой Айши. Кто самый низкий?',kz:'Аружанның бойы Ерасылдан ұзын, ал Ерасылдың бойы кішкентай Айшадан ұзын. Кімнің бойы ең қысқа?'},
  o:{ru:['Аружан','Ерасыл','Айша'],kz:['Аружан','Ерасыл','Айша']},a:2,h:{ru:'Поставь всех в ряд от высокого к низкому.',kz:'Бәрін бойы ұзынынан қысқасына қарай қатарға тұрғыз.'},
  e:{ru:'Аружан → Ерасыл → Айша. Айша самая низкая.',kz:'Аружан → Ерасыл → Айша. Айшаның бойы ең қысқа.'}},
 {lv:0,v:'🐟🦅🐎',q:{ru:'Кто из них живёт в воде?',kz:'Олардың қайсысы суда тұрады?'},
  o:['🐟','🦅','🐎'],a:0,h:{ru:'Кто умеет плавать и дышать под водой?',kz:'Кім жүзе алады және су астында тыныс алады?'},
  e:{ru:'Рыба живёт в воде, беркут — в небе, конь — в степи.',kz:'Балық суда, бүркіт аспанда, ат далада тұрады.'}},
 {lv:0,v:null,q:{ru:'Ночью Алдар видит луну и звёзды. А что светит ему днём?',kz:'Түнде Алдар айды және жұлдыздарды көреді. Ал күндіз оған не жарқырайды?'},
  o:{ru:['Солнце','Луна','Звёзды'],kz:['Күн','Ай','Жұлдыздар']},a:0,h:{ru:'Почему днём светло?',kz:'Күндіз неге жарық?'},
  e:{ru:'Днём светит солнце.',kz:'Күндіз күн жарқырайды.'}},
 {lv:0,v:{t:'6'},q:{ru:'Аружан перевернула карточку с числом 6 вверх ногами. Какое число получилось?',kz:'Аружан 6 саны жазылған карточканы төңкеріп қойды. Қандай сан шықты?'},
  o:['6','9','0'],a:1,h:{ru:'Нарисуй 6 на бумаге и переверни лист.',kz:'Қағазға 6 салып, парақты төңкер.'},
  e:{ru:'Перевёрнутая шестёрка похожа на девятку!',kz:'Төңкерілген алты тоғызға ұқсайды!'}},
 {lv:0,v:'🐎🐎🐎',q:{ru:'Бай хвастается: «Все мои кони белые!» А Алдар видит в его табуне чёрного коня. Правду ли сказал бай?',kz:'Бай мақтанады: «Менің аттарымның бәрі ақ!» Ал Алдар оның үйірінен қара атты көреді. Бай шындықты айтты ма?'},
  o:{ru:['Да','Нет'],kz:['Иә','Жоқ']},a:1,h:{ru:'Если хоть один конь не белый, можно ли сказать «все белые»?',kz:'Бір ат болса да ақ емес болса, «бәрі ақ» деуге бола ма?'},
  e:{ru:'Достаточно одного чёрного коня, чтобы слова «все белые» оказались неправдой.',kz:'«Бәрі ақ» деген сөз жалған болуы үшін бір қара ат жеткілікті.'}},
 {lv:0,v:null,q:{ru:'Какое слово лишнее: домбра, кобыз, сабля?',kz:'Қай сөз артық: домбыра, қобыз, қылыш?'},
  o:{ru:['Домбра','Кобыз','Сабля'],kz:['Домбыра','Қобыз','Қылыш']},a:2,h:{ru:'На чём можно сыграть музыку?',kz:'Немен күй ойнауға болады?'},
  e:{ru:'Домбра и кобыз — музыкальные инструменты, а сабля — оружие.',kz:'Домбыра мен қобыз — музыка аспаптары, ал қылыш — қару.'}},
 {lv:0,v:null,q:{ru:'Что бывает после зимы?',kz:'Қыстан кейін не болады?'},
  o:{ru:['Весна','Лето','Осень'],kz:['Көктем','Жаз','Күз']},a:0,h:{ru:'Когда тает снег и прилетают птицы?',kz:'Қар қашан ериді, құстар қашан ұшып келеді?'},
  e:{ru:'Зима → весна → лето → осень. А весной, 22 марта, празднуют Наурыз!',kz:'Қыс → көктем → жаз → күз. Ал көктемде, 22 наурызда, Наурыз тойланады!'}},
 {lv:1,v:null,q:{ru:'У колодца очередь. Аружан пятая с начала и третья с конца. Сколько человек в очереди?',kz:'Құдықтың басында кезек тұр. Аружан басынан бесінші, аяғынан үшінші. Кезекте неше адам?'},
  o:['7','8','9'],a:0,h:{ru:'Нарисуй очередь кружками. Аружан не считай дважды!',kz:'Кезекті дөңгелектермен сал. Аружанды екі рет санама!'},
  e:{ru:'Перед Аружан 4 человека, за ней 2, и она сама: 4 + 1 + 2 = 7.',kz:'Аружанның алдында 4 адам, артында 2 адам және өзі: 4 + 1 + 2 = 7.'}},
 {lv:1,v:{t:'▭ → ▭ ▭ ▭ ▭'},q:{ru:'Алдар распилил бревно на 4 части. Сколько распилов он сделал?',kz:'Алдар бөренені аралап, 4 бөлікке бөлді. Ол неше рет аралады?'},
  o:['3','4','5'],a:0,h:{ru:'Нарисуй бревно и раздели его на 4 части. Посчитай линии.',kz:'Бөренені салып, оны 4 бөлікке бөл. Сызықтарды сана.'},
  e:{ru:'Чтобы получить 4 части, нужно 3 распила. Распилов всегда на один меньше, чем частей.',kz:'4 бөлік алу үшін 3 рет аралау керек. Аралау саны әрқашан бөлік санынан біреуге кем.'}},
 {lv:1,v:'🐑🐑🐑🐑🐑🐑🐑',q:{ru:'У бая было 7 овец. Все, кроме трёх, убежали. Сколько овец осталось?',kz:'Байда 7 қой болды. Үшеуінен басқасының бәрі қашып кетті. Неше қой қалды?'},
  o:['3','4','7'],a:0,h:{ru:'Прочитай ещё раз: «все, кроме трёх»…',kz:'Тағы оқы: «үшеуінен басқасы»…'},
  e:{ru:'Убежали все, кроме трёх. Значит, три и остались! Хитрый вопрос.',kz:'Үшеуінен басқасы қашты. Демек, үшеуі қалды! Айлалы сұрақ.'}},
 {lv:1,v:{t:'1 · 3 · 5 · 7 · ?'},q:{ru:'Какое число будет следующим?',kz:'Келесі қандай сан болады?'},
  o:['8','9','10'],a:1,h:{ru:'На сколько увеличивается число каждый раз?',kz:'Сан әр жолы қаншаға өседі?'},
  e:{ru:'Каждый раз +2: 7 + 2 = 9. Это нечётные числа.',kz:'Әр жолы +2: 7 + 2 = 9. Бұл — тақ сандар.'}},
 {lv:1,v:{t:'1 · 2 · 4 · 8 · ?'},q:{ru:'Вспомни легенду о зёрнышках на шахматной доске. Какое число будет дальше?',kz:'Шахмат тақтасындағы дәндер туралы аңызды еске түсір. Келесі қандай сан болады?'},
  o:['10','12','16'],a:2,h:{ru:'Каждое число вдвое больше предыдущего.',kz:'Әр сан алдыңғысынан екі есе көп.'},
  e:{ru:'8 × 2 = 16. Так числа растут очень быстро!',kz:'8 × 2 = 16. Сандар осылай өте тез өседі!'}},
 {lv:1,v:null,q:{ru:'Алдар поставил на огонь 3 котелка рядом. Каждый закипает за 10 минут. Через сколько минут закипят все три?',kz:'Алдар отқа 3 қазанды қатар қойды. Әрқайсысы 10 минутта қайнайды. Үшеуі неше минутта қайнайды?'},
  o:['10','20','30'],a:0,h:{ru:'Котелки греются по очереди или все вместе?',kz:'Қазандар кезекпен қызады ма, әлде бәрі бірге ме?'},
  e:{ru:'Они стоят на огне одновременно, поэтому все закипят через 10 минут.',kz:'Олар отта бір мезгілде тұр, сондықтан бәрі 10 минуттан кейін қайнайды.'}},
 {lv:1,v:null,q:{ru:'Аружан собирается в темноте, чтобы не разбудить младшего брата. В сундуке белые и чёрные носки. Сколько носков взять не глядя, чтобы точно получилась пара одного цвета?',kz:'Аружан інісін оятып алмас үшін қараңғыда киініп жатыр. Сандықта ақ және қара шұлықтар бар. Бір түсті жұп міндетті түрде шығуы үшін қарамай неше шұлық алу керек?'},
  o:['2','3','4'],a:1,h:{ru:'Представь самый неудачный случай для первых двух носков.',kz:'Алғашқы екі шұлық үшін ең сәтсіз жағдайды елестет.'},
  e:{ru:'Первые два могут быть разными: белый и чёрный. Третий точно совпадёт с одним из них.',kz:'Алғашқы екеуі әртүрлі болуы мүмкін: ақ және қара. Үшіншісі міндетті түрде біреуімен сәйкес келеді.'}},
 {lv:1,v:null,q:{ru:'Сегодня среда. Какой день недели будет через 3 дня?',kz:'Бүгін сәрсенбі. 3 күннен кейін аптаның қай күні болады?'},
  o:{ru:['Пятница','Суббота','Воскресенье'],kz:['Жұма','Сенбі','Жексенбі']},a:1,h:{ru:'Четверг — первый, пятница — второй…',kz:'Бейсенбі — бірінші, жұма — екінші…'},
  e:{ru:'Четверг, пятница, суббота. Через 3 дня — суббота.',kz:'Бейсенбі, жұма, сенбі. 3 күннен кейін — сенбі.'}},
 {lv:1,v:'CCC',q:{ru:'Из трёх монет одна фальшивая — она легче. Сколько раз нужно взвесить на чашечных весах, чтобы её найти?',kz:'Үш тиынның біреуі жалған — ол жеңілірек. Оны табу үшін табақты таразыда неше рет өлшеу керек?'},
  o:['1','2','3'],a:0,h:{ru:'Положи по одной монете на каждую чашу. Что будет, если весы в равновесии?',kz:'Әр табаққа бір тиыннан қой. Тараза тең тұрса, не болады?'},
  e:{ru:'Кладём две монеты на чаши. Если одна чаша поднялась, фальшивая на ней. Если весы ровные, фальшивая — третья. Хватит одного взвешивания!',kz:'Екі тиынды табақтарға қоямыз. Бір табақ көтерілсе, жалғаны сонда. Тараза тең болса, жалғаны — үшіншісі. Бір өлшеу жеткілікті!'}},
 {lv:1,v:'🐎🐎🐎',q:{ru:'Шалқұйрық бегает быстрее Тайбурыла, а Тайбурыл быстрее рыжего коня. Кто бегает медленнее всех?',kz:'Шалқұйрық Тайбурылдан жүйрік, ал Тайбурыл жирен аттан жүйрік. Ең баяу жүгіретін кім?'},
  o:{ru:['Шалқұйрық','Тайбурыл','Рыжий конь'],kz:['Шалқұйрық','Тайбурыл','Жирен ат']},a:2,h:{ru:'Расставь коней от самого быстрого к самому медленному.',kz:'Аттарды ең жүйрігінен ең баяуына қарай қой.'},
  e:{ru:'Шалқұйрық → Тайбурыл → рыжий конь. Рыжий — самый медленный.',kz:'Шалқұйрық → Тайбурыл → жирен ат. Жирен — ең баяуы.'}},
 {lv:1,v:null,q:{ru:'У отца Алдара три сына. Первого зовут Асан, второго — Үсен. Как зовут третьего?',kz:'Алдардың әкесінің үш ұлы бар. Біріншісінің аты — Асан, екіншісінің — Үсен. Үшіншісінің аты кім?'},
  o:{ru:['Есен','Алдар','Бай'],kz:['Есен','Алдар','Бай']},a:1,h:{ru:'Чей это отец?',kz:'Бұл кімнің әкесі?'},
  e:{ru:'Это же отец Алдара! Значит, третий сын — сам Алдар.',kz:'Бұл Алдардың әкесі ғой! Демек, үшінші ұлы — Алдардың өзі.'}}
];

/* ================= Задачник, экран родителя, три входа ================= */
Object.assign(T.ru,{
  whoKid:'Ребёнку',whoPar:'Родителю',whoTea:'Учителю',navTasks:'Задачник',
  tasksT:'Задачник',tasksLead:'Лёгкие задачи для 5–7 лет, трудные для 8–10. Каждая новая решённая задача — шаг на Пути батыра.',
  tkChess:'Шахматы на доске',tkChessD:'Мат в 1 ход, «съешь фигуру», вилка коня и «спаси короля».',
  tkMath:'Математика Алдара',tkMathD:'Счёт, сложение и вычитание, умножение и деление, деньги, время и длина.',
  tkLogic:'Логика Алдара',tkLogicD:'Закономерности, лишний предмет, порядок и хитрые вопросы.',
  tkSolved:(a,b)=>`Решено ${a} из ${b}`,tkOpen:'Решать',tkMore:'Ещё испытания на доске:',tkKnight:'Путь коня',tkValue:'Цена фигур',
  hTasksT:'Задачник',hTasksD:'{P_ZAD}: шахматы на доске, математика и логика Алдара. От лёгких до трудных.',hTasksAge:'5–10 лет',
  grp:{mate:'Мат в 1 ход',win:'Съешь фигуру',fork:'Вилка',save:'Спаси короля'},lvTag:['лёгкая','средняя','трудная'],
  okWin:'Фигура твоя, и забрать её в ответ никто не может.',okFork:'Вилка! Под ударом сразу двое.',okSave:'Король спасён!',
  trLead:'Задачи на доске для детей 5–10 лет. Белые начинают, как велит обычай: старший ходит первым.',
  parT:'Для родителей',parLead:'Здесь видно, что ребёнок уже прошёл. Прогресс хранится только на этом устройстве, в интернет ничего не отправляется.',
  parRank:'Звание на Пути батыра',parSteps:n=>`${n} ${ruPl(n,'шаг','шага','шагов')}`,
  parRows:['Уроки шахмат','Уроки Алдара','Сказки Қорқыт ата','Легенды','Шахматные задачи','Задачи по математике','Задачи по логике'],
  parNext:'Что дальше',parGo:'Продолжить →',
  nxChess:n=>`Следующий урок шахмат: «${n}».`,nxAld:n=>`Следующий урок Алдара: «${n}».`,nxKor:n=>`Следующая сказка Қорқыт ата: «${n}».`,nxTasks:'Все уроки пройдены! Теперь задачник: решайте задачи посложнее.',
  parTipsT:'Как помочь ребёнку',
  parTips:['15 минут в день лучше, чем час раз в неделю.','Сыграйте настоящую партию на доске и отметьте её на Пути батыра: за доведённую до конца игру шаг даётся даже при проигрыше.','После партии спросите, как ребёнку игралось, а не только кто выиграл.','Хвалите за старание и за доигранную партию, а не только за победу.','Читайте сказки вслух вместе: вопрос Тайбурыла в конце страницы — повод поговорить.'],
  parNote:'Сменили устройство или браузер? Прогресс начнётся заново: так мы не собираем данные о детях.'
});
Object.assign(T.kz,{
  whoKid:'Балаға',whoPar:'Ата-анаға',whoTea:'Мұғалімге',navTasks:'Есептер',
  tasksT:'Есептер жинағы',tasksLead:'Жеңіл есептер 5–7 жасқа, қиындары 8–10 жасқа. Әр жаңа шешілген есеп — Батыр жолындағы бір қадам.',
  tkChess:'Тақтадағы шахмат',tkChessD:'1 жүрісте мат, «фигураны же», аттың айыры және «патшаны құтқар».',
  tkMath:'Алдардың математикасы',tkMathD:'Санау, қосу мен азайту, көбейту мен бөлу, ақша, уақыт және ұзындық.',
  tkLogic:'Алдардың логикасы',tkLogicD:'Заңдылықтар, артық зат, рет және айлалы сұрақтар.',
  tkSolved:(a,b)=>`Шешілді: ${a}/${b}`,tkOpen:'Шешу',tkMore:'Тақтадағы басқа сынақтар:',tkKnight:'Аттың жолы',tkValue:'Фигуралар құны',
  hTasksT:'Есептер жинағы',hTasksD:'{N_ZAD} есеп: тақтадағы шахмат, Алдардың математикасы мен логикасы. Жеңілден қиынға дейін.',hTasksAge:'5–10 жас',
  grp:{mate:'1 жүрісте мат',win:'Фигураны же',fork:'Айыр',save:'Патшаны құтқар'},lvTag:['жеңіл','орташа','қиын'],
  okWin:'Фигура сенікі, оны жауап ретінде ешкім ала алмайды.',okFork:'Айыр! Бірден екеуі шабуылда.',okSave:'Патша құтқарылды!',
  trLead:'5–10 жастағы балаларға арналған тақтадағы есептер. Дәстүр бойынша ақтар бастайды: үлкен бірінші жүреді.',
  parT:'Ата-аналарға',parLead:'Мұнда баланың не өткені көрінеді. Прогресс тек осы құрылғыда сақталады, интернетке ештеңе жіберілмейді.',
  parRank:'Батыр жолындағы атақ',parSteps:n=>`${n} қадам`,
  parRows:['Шахмат сабақтары','Алдар сабақтары','Қорқыт ата ертегілері','Аңыздар','Шахмат есептері','Математика есептері','Логика есептері'],
  parNext:'Әрі қарай не істейміз',parGo:'Жалғастыру →',
  nxChess:n=>`Келесі шахмат сабағы: «${n}».`,nxAld:n=>`Алдардың келесі сабағы: «${n}».`,nxKor:n=>`Қорқыт атаның келесі ертегісі: «${n}».`,nxTasks:'Барлық сабақ өтілді! Енді есептер жинағы: қиынырақ есептерді шешіңіздер.',
  parTipsT:'Балаға қалай көмектесуге болады',
  parTips:['Аптасына бір сағаттан гөрі күніне 15 минут жақсы.','Тақтада нағыз партия ойнап, оны Батыр жолында белгілеңіз: соңына дейін ойналған партия үшін жеңілсе де қадам беріледі.','Партиядан кейін кім жеңгенін ғана емес, ойын қалай өткенін де сұраңыз.','Тек жеңіс үшін емес, тырысқаны мен партияны соңына дейін ойнағаны үшін де мақтаңыз.','Ертегілерді бірге дауыстап оқыңыз: беттің соңындағы Тайбурылдың сұрағы — әңгімелесуге себеп.'],
  parNote:'Құрылғыны не браузерді ауыстырдыңыз ба? Прогресс қайтадан басталады: біз балалар туралы деректер жинамаймыз.'
});
T.ru.trTabs[0]='Задачи на доске';T.kz.trTabs[0]='Тақтадағы есептер';

/* ---------- шахматные задачи: группы, уровни, id ---------- */
[['mate',0],['mate',0],['mate',1],['mate',1],['mate',0]].forEach(([g,lv],i)=>Object.assign(PUZ[i],{id:'p'+(i+1),g,lv}));
const PUZ3=[{"id": "m18", "g": "mate", "lv": 0, "pcs": "bkg8 bpf7 bpg7 bph7 wrd1 wkg1 wpf2 wpg2 wph2", "sol": [["d1", "d8"]], "hp": "R", "name": {"ru": "Ладья на последней горизонтали", "kz": "Соңғы қатардағы тура"}, "say": {"ru": "Чёрный король снова сидит за своими пешками. Какая белая фигура дойдёт до последней горизонтали?", "kz": "Қара патша тағы пешкаларының артында отыр. Соңғы қатарға қай ақ фигура жетеді?"}, "why": {"ru": "Ладья встала на последнюю горизонталь и напала на короля. Вперёд ему не уйти: там свои пешки. Мат.", "kz": "Тура соңғы қатарға шығып, патшаға шабуыл жасады. Алға кете алмайды: онда өз пешкалары тұр. Мат."}}, {"id": "m19", "g": "mate", "lv": 1, "pcs": "bkg8 brf8 bpf7 bpg6 bph7 wbb2 wqd4 wkg1", "sol": [["d4", "g7"], ["d4", "h8"]], "hp": "Q", "name": {"ru": "Ферзь и слон", "kz": "Уәзір мен піл"}, "say": {"ru": "Слон стоит в углу и смотрит через всю доску. Куда ферзю встать, чтобы слон его охранял?", "kz": "Піл бұрышта тұрып, бүкіл тақтаны қиғаштап қарап тұр. Піл қорғайтындай уәзір қайда тұруы керек?"}, "why": {"ru": "Ферзь напал на короля, а слон его охраняет, поэтому съесть его нельзя. Уйти королю тоже некуда. Мат.", "kz": "Уәзір патшаға шабуыл жасады, оны піл қорғап тұр, сондықтан жеуге болмайды. Патшаның кететін жері де жоқ. Мат."}}, {"id": "m20", "g": "mate", "lv": 1, "pcs": "bkg8 brf8 bpf7 bpg7 wqd3 wrh1 wkb1", "sol": [["d3", "h7"]], "hp": "Q", "name": {"ru": "Ладья держит край", "kz": "Тура шетті ұстап тұр"}, "say": {"ru": "Белая ладья смотрит вверх по краю доски. С её помощью ферзь может подойти к самому королю.", "kz": "Ақ тура тақтаның шетімен жоғары қарап тұр. Соның көмегімен уәзір патшаның тап жанына бара алады."}, "why": {"ru": "Ферзь напал на короля, и ладья его охраняет. Соседнюю клетку закрыла чёрная ладья, а впереди свои пешки. Мат.", "kz": "Уәзір патшаға шабуыл жасады, оны тура қорғап тұр. Көрші шаршыны қара тура жауып тұр, алдында өз пешкалары. Мат."}}, {"id": "m21", "g": "mate", "lv": 0, "pcs": "bka4 wrb1 wrh2 wkg1", "sol": [["h2", "a2"]], "hp": "R", "name": {"ru": "Две ладьи у края", "kz": "Шеттегі екі тура"}, "say": {"ru": "Одна ладья уже не пускает короля в сторону. Куда поставить вторую?", "kz": "Бір тура патшаны бүйірге жібермей тұр. Екіншісін қайда қоясың?"}, "why": {"ru": "Одна ладья закрыла соседнюю линию, вторая напала по краю. Королю некуда шагнуть. Мат.", "kz": "Бір тура көрші сызықты жапты, екіншісі шетпен шабуыл жасады. Патшаның басатын жері жоқ. Мат."}}, {"id": "m22", "g": "mate", "lv": 1, "pcs": "bkh8 bph7 wkf7 wpg6", "sol": [["g6", "g7"]], "hp": "P", "name": {"ru": "Пешка ставит мат", "kz": "Пешка мат қояды"}, "say": {"ru": "Даже маленькая пешка может поставить мат. Белый король стоит рядом и поможет.", "kz": "Кішкентай пешка да мат қоя алады. Ақ патша қасында тұр, көмектеседі."}, "why": {"ru": "Пешка шагнула вперёд и напала на короля наискосок. Съесть его нельзя: рядом белый король. Мат.", "kz": "Пешка алға басып, патшаға қиғаш шабуыл жасады. Оны жеуге болмайды: қасында ақ патша тұр. Мат."}}, {"id": "m23", "g": "mate", "lv": 2, "pcs": "bkh7 bpg7 wne7 wrd3 wkb1", "sol": [["d3", "h3"]], "hp": "R", "name": {"ru": "Конь сторожит", "kz": "Ат күзетте"}, "say": {"ru": "Конь уже закрыл королю две клетки. Остался один ход ладьи.", "kz": "Ат патшаға екі шаршыны жауып қойды. Тураның бір жүрісі қалды."}, "why": {"ru": "Ладья напала по краю доски. Клетки рядом с королём сторожит конь, а рядом своя пешка. Мат.", "kz": "Тура тақтаның шетімен шабуыл жасады. Патшаның жанындағы шаршыларды ат күзетіп тұр, қасында өз пешкасы. Мат."}}, {"id": "w7", "g": "win", "lv": 0, "pcs": "bkg8 bpg7 bph7 bnd6 wrd1 wkg1 wpg2 wph2", "sol": [["d1", "d6"]], "hp": "R", "name": {"ru": "Конь без охраны", "kz": "Күзетсіз ат"}, "say": {"ru": "Чёрный конь ушёл далеко от своих. Кто из белых может его съесть?", "kz": "Қара ат өзіндіктерден алыс кетіп қалды. Ақтардың қайсысы оны жей алады?"}, "why": {"ru": "Ладья съела коня, и в ответ её никто не съест.", "kz": "Тура атты жеді, оны жауап ретінде ешкім жей алмайды."}}, {"id": "w8", "g": "win", "lv": 0, "pcs": "bkg8 bpg7 bph7 bre4 wnc3 wkg1 wpg2 wph2", "sol": [["c3", "e4"]], "hp": "N", "name": {"ru": "Прыжок за ладьёй", "kz": "Тураға секіріс"}, "say": {"ru": "Чёрная ладья стоит одна. Конь может до неё допрыгнуть.", "kz": "Қара тура жалғыз тұр. Ат оған секіріп жете алады."}, "why": {"ru": "Конь съел ладью, а она стоит целых 5 монет.", "kz": "Ат тураны жеді, ал ол 5 тиын тұрады."}}, {"id": "w9", "g": "win", "lv": 1, "pcs": "bkg8 bpf7 bpg7 bph7 bng5 bbb6 bpa7 wqe3 wkg1 wpf2 wpg2 wph2", "sol": [["e3", "g5"]], "hp": "Q", "name": {"ru": "Что безопаснее?", "kz": "Қайсысы қауіпсіз?"}, "say": {"ru": "Ферзь может съесть коня или слона. Но одного из них охраняет пешка.", "kz": "Уәзір атты не пілді жей алады. Бірақ біреуін пешка күзетіп тұр."}, "why": {"ru": "Конь стоял без охраны. А если съесть слона, пешка съест ферзя.", "kz": "Ат күзетсіз тұрған. Ал пілді жесең, пешка уәзірді жейді."}}, {"id": "w10", "g": "win", "lv": 1, "pcs": "bkg8 bpg7 bph7 bqd5 bnf5 wpe4 wkg1 wpg2 wph2", "sol": [["e4", "d5"]], "hp": "P", "name": {"ru": "Ферзь или конь?", "kz": "Уәзір бе, ат па?"}, "say": {"ru": "Белая пешка может съесть двоих. Кого выгоднее?", "kz": "Ақ пешка екеуін жей алады. Қайсысын алған тиімді?"}, "why": {"ru": "Ферзь стоит 9 монет, конь всего 3. Выгоднее забрать ферзя.", "kz": "Уәзір 9 тиын, ат небәрі 3 тиын тұрады. Уәзірді алған тиімді."}}, {"id": "w11", "g": "win", "lv": 2, "pcs": "bkg8 bpf7 bpg7 bph7 bra4 bnb6 bbh5 wqd1 wkg1 wpf2 wpg2 wph2", "sol": [["d1", "h5"]], "hp": "Q", "name": {"ru": "Не торопись", "kz": "Асықпа"}, "say": {"ru": "Ферзь может съесть ладью или слона. Посмотри, кто их охраняет.", "kz": "Уәзір тураны не пілді жей алады. Оларды кім күзетіп тұрғанына қара."}, "why": {"ru": "Ладью охранял конь: съешь её — потеряешь ферзя. А слон стоял один.", "kz": "Тураны ат күзетіп тұрған: оны жесең, уәзірден айырыласың. Ал піл жалғыз тұрған."}}, {"id": "w12", "g": "win", "lv": 0, "pcs": "bkg8 bpf7 bph7 brh6 wbc1 wkg1 wpf2 wpg2 wph2", "sol": [["c1", "h6"]], "hp": "B", "name": {"ru": "Через всю доску", "kz": "Бүкіл тақта арқылы"}, "say": {"ru": "Слон смотрит через всю доску. Кто стоит на его линии?", "kz": "Піл бүкіл тақтаны қиғаштап қарап тұр. Оның сызығында кім тұр?"}, "why": {"ru": "Слон съел ладью через всю доску. Пешки рядом её не охраняли.", "kz": "Піл бүкіл тақта арқылы тураны жеді. Қасындағы пешкалар оны күзетпеген."}}, {"id": "f5", "g": "fork", "lv": 1, "pcs": "bkg8 bpf7 bph7 bqd7 wne4 wkg1 wpf2 wpg2 wph2", "sol": [["e4", "f6"]], "hp": "N", "name": {"ru": "Шах и ферзь", "kz": "Шах және уәзір"}, "say": {"ru": "Конь может одним прыжком напасть и на короля, и на ферзя.", "kz": "Ат бір секіріспен патшаға да, уәзірге да шабуыл жасай алады."}, "why": {"ru": "Король под шахом и должен уйти. Следующим ходом конь съест ферзя.", "kz": "Патша шахта тұр, ол кетуі керек. Келесі жүрісте ат уәзірді жейді."}}, {"id": "f6", "g": "fork", "lv": 1, "pcs": "bkg8 bpf7 bpg7 bph7 bqc7 bre7 wnc3 wkg1 wpf2 wpg2 wph2", "sol": [["c3", "d5"]], "hp": "N", "name": {"ru": "Ферзь и ладья", "kz": "Уәзір мен тура"}, "say": {"ru": "Найди клетку, с которой конь достанет и ферзя, и ладью.", "kz": "Ат уәзірге да, тураға да жететін шаршыны тап."}, "why": {"ru": "Чёрные успеют спасти только одну фигуру. Вторую съест конь.", "kz": "Қаралар тек бір фигураны құтқарып үлгереді. Екіншісін ат жейді."}}, {"id": "f7", "g": "fork", "lv": 2, "pcs": "bkg8 bpg7 bph7 bba5 wqf3 wkg1 wpf2 wpg2 wph2", "sol": [["f3", "d5"], ["f3", "a8"]], "hp": "Q", "name": {"ru": "Вилка ферзя", "kz": "Уәзірдің айыры"}, "say": {"ru": "Ферзь тоже умеет делать вилку. Найди шах, после которого он нападёт ещё и на слона.", "kz": "Уәзір да айыр жасай алады. Пілге да шабуыл жасайтын шахты тап."}, "why": {"ru": "Король уходит от шаха, а ферзь забирает слона.", "kz": "Патша шахтан кетеді, ал уәзір пілді алады."}}, {"id": "f8", "g": "fork", "lv": 1, "pcs": "bkg8 bpg7 bph7 bnd6 brf6 wpe4 wpd4 wkg1 wpg2 wph2", "sol": [["e4", "e5"]], "hp": "P", "name": {"ru": "Пешка между двумя", "kz": "Екеуінің ортасындағы пешка"}, "say": {"ru": "Пешка бьёт наискосок сразу в обе стороны. Куда ей шагнуть?", "kz": "Пешка екі жаққа бірдей қиғаш жейді. Ол қайда басуы керек?"}, "why": {"ru": "Пешка напала на коня и на ладью. Одну фигуру чёрные потеряют, а пешка стоит всего 1 монету.", "kz": "Пешка атқа да, тураға да шабуыл жасады. Қаралар бір фигурадан айырылады, ал пешка небәрі 1 тиын тұрады."}}, {"id": "s4", "g": "save", "lv": 0, "pcs": "bkg8 bpg7 bph7 bbb4 wke1 wpf2 wpg2 wph2", "sol": [["e1", "f1"], ["e1", "e2"], ["e1", "d1"]], "hp": "K", "name": {"ru": "Шах от слона", "kz": "Пілдің шахы"}, "say": {"ru": "Чёрный слон напал на короля издалека. Закрыться нечем. Куда королю уйти?", "kz": "Қара піл патшаға алыстан шабуыл жасады. Жабылатын ешкім жоқ. Патша қайда кетеді?"}, "why": {"ru": "Король ушёл с линии слона. Шаха больше нет.", "kz": "Патша пілдің сызығынан кетті. Шах жоқ."}}, {"id": "s5", "g": "save", "lv": 1, "pcs": "bkg8 bpg7 bph7 brb1 wbd3 wkg1 wpf2 wpg2 wph2", "sol": [["d3", "b1"], ["d3", "f1"]], "hp": "B", "name": {"ru": "Слон спешит на помощь", "kz": "Піл көмекке келеді"}, "say": {"ru": "Чёрная ладья напала на короля по нижней горизонтали. Белый слон может помочь двумя способами.", "kz": "Қара тура патшаға төменгі қатар бойымен шабуыл жасады. Ақ піл екі тәсілмен көмектесе алады."}, "why": {"ru": "Слон может съесть ладью или встать между ней и королём. Съесть лучше: ладья стоит дороже.", "kz": "Піл тураны жей алады немесе тура мен патшаның арасына тұра алады. Жеу тиімдірек: тура қымбатырақ."}}, {"id": "s6", "g": "save", "lv": 1, "pcs": "bkg8 bpg7 bph7 bnf3 wkg1 wpf2 wpg2 wph2", "sol": [["g2", "f3"], ["g1", "h1"], ["g1", "f1"]], "hp": "P", "name": {"ru": "Конь у ворот", "kz": "Қақпадағы ат"}, "say": {"ru": "Чёрный конь напал на короля. От прыжка не закроешься. Как спасти короля?", "kz": "Қара ат патшаға шабуыл жасады. Секірістен жабыла алмайсың. Патшаны қалай құтқарасың?"}, "why": {"ru": "От шаха коня можно уйти или съесть его. Лучше всего съесть его пешкой.", "kz": "Ат берген шахтан кетуге не оны жеуге болады. Ең дұрысы — оны пешкамен жеу."}}, {"id": "s7", "g": "save", "lv": 2, "pcs": "bkg8 bpg7 bph7 bra1 wne3 wkh1 wpg2 wph2", "sol": [["e3", "f1"], ["e3", "d1"]], "hp": "N", "name": {"ru": "Конь закрывает", "kz": "Ат жабады"}, "say": {"ru": "Чёрная ладья напала по нижней горизонтали. Королю некуда уйти. Кто встанет на пути?", "kz": "Қара тура төменгі қатар бойымен шабуыл жасады. Патшаның кететін жері жоқ. Жолға кім тұрады?"}, "why": {"ru": "Конь прыгнул на нижнюю горизонталь и закрыл короля.", "kz": "Ат төменгі қатарға секіріп, патшаны жауып қалды."}}];
/* дополнительные задачи (вилка, спаси хана): позиции и решения проверены Stockfish */
const PUZ4=[{"id":"f9","g":"fork","lv":1,"pcs":"bqd8 bkh8 bpg7 bph7 wne5 wpf2 wpg2 wph2 wkg1","sol":[["e5","f7"]],"hp":"N","name":{"ru":"Прыжок на f7","kz":"f7-ге секіріс"},"say":{"ru":"Чёрный король спрятался в углу, а ферзь стоит рядом. Найди прыжок коня, который нападёт на обоих.","kz":"Қара патша бұрышқа тығылды, ал уәзір жанында тұр. Екеуіне де шабуыл жасайтын аттың секірісін тап."},"why":{"ru":"Конь на f7 даёт шах королю и нападает на ферзя. Король уходит, а ферзь достаётся коню.","kz":"f7-дегі ат патшаға шах берді де, уәзірге шабуыл жасады. Патша кетеді, ал уәзір атқа қалады."}},{"id":"f10","g":"fork","lv":1,"pcs":"bnd8 bkg8 bpf7 bpg7 bph7 wrf4 bnd3 wpf2 wpg2 wph2 wkg1","sol":[["f4","d4"]],"hp":"R","name":{"ru":"Ладья против двух коней","kz":"Тура екі атқа қарсы"},"say":{"ru":"Два чёрных коня стоят на одной линии, далеко друг от друга. Найди клетку, с которой ладья нападёт на обоих.","kz":"Екі қара ат бір сызықта алшақ тұр. Тура екеуіне де шабуыл жасайтын шаршыны тап."},"why":{"ru":"Ладья встала на линию между двумя конями и напала на обоих. Спасти сразу двоих чёрные не успеют.","kz":"Тура екі аттың арасындағы сызыққа тұрып, екеуіне де шабуыл жасады. Қаралар екеуін бірден құтқара алмайды."}},{"id":"f11","g":"fork","lv":2,"pcs":"bkg8 bpf7 bpg7 bph7 brc6 bbd6 wpf2 wpg2 wph2 wqa1 wkg1","sol":[["a1","a8"]],"hp":"Q","name":{"ru":"Ферзь на последней горизонтали","kz":"Уәзір соңғы қатарда"},"say":{"ru":"Ферзь может дать шах по последней горизонтали и заодно напасть на чёрную ладью по диагонали. Найди этот ход.","kz":"Уәзір соңғы қатар бойымен шах беріп, сонымен бірге қара тураға диагональ бойымен шабуыл жасай алады. Сол жүрісті тап."},"why":{"ru":"Чёрным надо отвечать на шах, а ферзь заберёт ладью. Если закрыться ладьёй, ферзь съест её на c8.","kz":"Қаралар шахқа жауап беруі керек, ал уәзір тураны алады. Турамен жабылса, уәзір оны c8-де жейді."}},{"id":"s8","g":"save","lv":0,"pcs":"bkg8 bpg7 bph7 bpf2 wpg2 wph2 wkg1","sol":[["g1","f1"],["g1","f2"],["g1","h1"]],"hp":"K","name":{"ru":"Пешка у ворот","kz":"Қақпадағы пешка"},"say":{"ru":"Чёрная пешка подошла вплотную и нападает на короля наискосок. Съешь её или уйди с линии удара.","kz":"Қара пешка тап келіп, патшаға қиғаш шабуыл жасап тұр. Оны же немесе соққы сызығынан кет."},"why":{"ru":"От пешки можно уйти или съесть её королём. Съесть лучше: чёрные остались без пешки.","kz":"Пешкадан кетуге де, оны патшамен жеуге де болады. Жеген жақсы: қаралар пешкасыз қалды."}},{"id":"s9","g":"save","lv":1,"pcs":"bkg8 bpf7 bpg7 bph7 bbb6 wqd2 wpg2 wph2 wkg1","sol":[["d2","d4"],["d2","e3"],["d2","f2"],["g1","f1"],["g1","h1"]],"hp":"Q","name":{"ru":"Слон издалека","kz":"Алыстағы піл"},"say":{"ru":"Чёрный слон напал на короля по диагонали. Белый ферзь может помочь. Как спасти короля?","kz":"Қара піл патшаға диагональ бойымен шабуыл жасады. Ақ уәзір көмектесе алады. Патшаны қалай құтқарамыз?"},"why":{"ru":"Ферзь встал на линию удара и закрыл короля. Можно было и просто увести короля в сторону.","kz":"Уәзір соққы сызығына тұрып, патшаны жапты. Патшаны жай ғана шетке алып кетуге де болар еді."}},{"id":"s10","g":"save","lv":1,"pcs":"bke8 bqh4 wpg2 wke1","sol":[["e1","d1"],["e1","d2"],["e1","e2"],["e1","f1"],["g2","g3"]],"hp":"P","name":{"ru":"Ферзь издалека","kz":"Алыстағы уәзір"},"say":{"ru":"Чёрный ферзь напал на короля по диагонали. Даже маленькая пешка может закрыть короля. Куда ей шагнуть?","kz":"Қара уәзір патшаға диагональ бойымен шабуыл жасады. Кішкентай пешка да патшаны жаба алады. Ол қайда жүруі керек?"},"why":{"ru":"Пешка шагнула на g3 и закрыла короля от ферзя. Король тоже мог бы уйти с линии удара.","kz":"Пешка g3-ке жүріп, патшаны уәзірден жапты. Патша да соққы сызығынан кете алар еді."}}];
PUZ2.concat(PUZ3,PUZ4).forEach(z=>PUZ.push(Object.assign({},z,{pcs:P_(z.pcs)})));
{const ord={mate:0,win:1,fork:2,save:3};const tmp=PUZ.slice().sort((a,b)=>ord[a.g]-ord[b.g]||a.lv-b.lv);PUZ.length=0;tmp.forEach(z=>PUZ.push(z));}
const puzOk=z=>({win:t().okWin,fork:t().okFork,save:t().okSave}[z.g]||t().mate);
const loadPz=()=>{pzDone.clear();try{const a=JSON.parse(LS.getItem('tb-pz')||'[]');if(Array.isArray(a))a.forEach(id=>{const i=PUZ.findIndex(z=>z.id===id);if(i>=0)pzDone.add(i);});}catch(e){}};RELOAD.push(loadPz);loadPz();
const savePz=()=>{touchStreak();TBR.onSolve();try{LS.setItem('tb-pz',JSON.stringify([...pzDone].map(i=>PUZ[i].id)));}catch(e){}};
function puzRow(){
  const T_=t();
  return `<div class="pzgroups">${['mate','win','fork','save'].map(g=>`<div class="pzg"><b>${T_.grp[g]}</b><div class="row" style="gap:6px">${PUZ.map((z,i)=>z.g!==g?'':`<button type="button" class="pzn lv${z.lv} ${i===pzI?'on':''} ${pzDone.has(i)?'ok':''}" data-pz="${i}" aria-label="${i+1}. ${z.name[L]}" title="${T_.lvTag[z.lv]}">${i+1}</button>`).join('')}</div></div>`).join('')}<div class="pzlegend">${T_.lvTag.map((x,i)=>`<span><i class="lv${i}"></i>${x}</span>`).join('')}</div></div>`;
}

/* ---------- задачи Алдара: id, уровни, сохранение ---------- */
/* новые задачи (50 в каждом разделе): только в конец, id строятся по индексу */
const AQM3=[{"lv": 0, "v": "🍏🍏🍏🍏🍏🍏", "q": {"ru": "Аружан собрала 6 яблок и 2 отдала Ерасылу. Сколько яблок у Аружан осталось?", "kz": "Аружан 6 алма жинап, 2-еуін Ерасылға берді. Аружанда неше алма қалды?"}, "o": ["3", "4", "8"], "a": 1, "h": {"ru": "Убери 2 яблока из 6 и посчитай остальные.", "kz": "6 алманың 2-еуін алып таста да, қалғанын сана."}, "e": {"ru": "6 − 2 = 4. У Аружан четыре яблока.", "kz": "6 − 2 = 4. Аружанда төрт алма қалды."}}, {"lv": 0, "v": "🐑🐑🐑🐑🐑🐑🐑🐑🐑", "q": {"ru": "Сколько здесь овец?", "kz": "Мұнда неше қой бар?"}, "o": ["8", "9", "10"], "a": 1, "h": {"ru": "Считай по рядам: сначала верхний, потом нижний.", "kz": "Қатармен сана: алдымен жоғарғысын, сосын төменгісін."}, "e": {"ru": "Девять овец: пять сверху и четыре снизу.", "kz": "Тоғыз қой: жоғарыда бес, төменде төрт."}}, {"lv": 0, "v": {"t": "3 + 4"}, "q": {"ru": "Утром Құртқа принесла Тайбурылу 3 ведра воды, а вечером ещё 4. Сколько вёдер за день?", "kz": "Құртқа Тайбурылға таңертең 3 шелек, кешке тағы 4 шелек су әкелді. Бір күнде неше шелек?"}, "o": ["6", "7", "8"], "a": 1, "h": {"ru": "К 3 прибавь 4: четыре, пять, шесть, семь.", "kz": "3-ке 4-ті қос: төрт, бес, алты, жеті."}, "e": {"ru": "3 + 4 = 7 вёдер.", "kz": "3 + 4 = 7 шелек."}}, {"lv": 0, "v": {"t": "10 − 3"}, "q": {"ru": "Кенжекей пожарила 10 баурсаков. Гости съели 3. Сколько баурсаков осталось?", "kz": "Кенжекей 10 бауырсақ пісірді. Қонақтар 3-еуін жеді. Неше бауырсақ қалды?"}, "o": ["6", "7", "13"], "a": 1, "h": {"ru": "От 10 отсчитай назад три: 9, 8, 7.", "kz": "10-нан артқа қарай үшеуін сана: 9, 8, 7."}, "e": {"ru": "10 − 3 = 7 баурсаков.", "kz": "10 − 3 = 7 бауырсақ."}}, {"lv": 0, "v": {"t": "9   ?   6"}, "q": {"ru": "Какой знак поставить между 9 и 6?", "kz": "9 бен 6-ның арасына қандай белгі қоямыз?"}, "o": [">", "<", "="], "a": 0, "h": {"ru": "Клювик знака смотрит на меньшее число.", "kz": "Белгінің тұмсығы кіші санға қарайды."}, "e": {"ru": "9 > 6: девять больше шести, клювик смотрит на 6.", "kz": "9 > 6: тоғыз алтыдан үлкен, тұмсығы 6-ға қарайды."}}, {"lv": 0, "v": {"t": "8 : 2"}, "q": {"ru": "Аружан и Ерасыл разделили 8 асыков поровну. Сколько асыков у каждого?", "kz": "Аружан мен Ерасыл 8 асықты тең бөлісті. Әрқайсысында неше асық?"}, "o": ["3", "4", "6"], "a": 1, "h": {"ru": "Раздавай по одному: Аружан, Ерасыл, Аружан, Ерасыл…", "kz": "Бір-бірден тарат: Аружанға, Ерасылға, Аружанға, Ерасылға…"}, "e": {"ru": "8 : 2 = 4. По четыре асыка каждому.", "kz": "8 : 2 = 4. Әрқайсысына төрт асықтан."}}, {"lv": 0, "v": {"t": "1 · 2 · 3"}, "q": {"ru": "Аружан стоит в очереди третьей. Сколько человек перед ней?", "kz": "Аружан кезекте үшінші тұр. Оның алдында неше адам бар?"}, "o": ["2", "3", "4"], "a": 0, "h": {"ru": "Если она третья, то перед ней стоят первый и второй.", "kz": "Ол үшінші болса, алдында біріншісі мен екіншісі тұр."}, "e": {"ru": "Перед Аружан два человека.", "kz": "Аружанның алдында екі адам тұр."}}, {"lv": 0, "v": "CCC", "q": {"ru": "Тақия стоит 5 тиынов, а у Ерасыла 3 тиына. Сколько тиынов не хватает?", "kz": "Тақия 5 тиын тұрады, ал Ерасылда 3 тиын бар. Қанша тиын жетпейді?"}, "o": ["1", "2", "8"], "a": 1, "h": {"ru": "Досчитай от 3 до 5: четыре, пять.", "kz": "3-тен 5-ке дейін санап көр: төрт, бес."}, "e": {"ru": "5 − 3 = 2. Не хватает двух тиынов.", "kz": "5 − 3 = 2. Екі тиын жетпейді."}}, {"lv": 0, "v": {"t": "7 = ?"}, "q": {"ru": "В неделе 7 дней. Ерасыл решал задачи 7 дней подряд. Сколько это недель?", "kz": "Аптада 7 күн бар. Ерасыл 7 күн қатарынан есеп шығарды. Бұл неше апта?"}, "o": ["1", "2", "7"], "a": 0, "h": {"ru": "Сколько дней в одной неделе?", "kz": "Бір аптада неше күн бар?"}, "e": {"ru": "7 дней — ровно одна неделя.", "kz": "7 күн — дәл бір апта."}}, {"lv": 0, "v": "🐫🐫🐫🐫", "q": {"ru": "У бая было 4 верблюда. Все 4 ушли с караваном. Сколько верблюдов осталось?", "kz": "Байда 4 түйе болды. 4-еуі де керуенмен кетіп қалды. Неше түйе қалды?"}, "o": ["0", "1", "4"], "a": 0, "h": {"ru": "Если ушли все, кто остался?", "kz": "Бәрі кетсе, кім қалады?"}, "e": {"ru": "4 − 4 = 0. Ни одного.", "kz": "4 − 4 = 0. Бірде-біреуі қалмады."}}, {"lv": 1, "v": {"t": "3 × 4"}, "q": {"ru": "Құртқа шьёт 3 тұмара в день. Сколько тұмаров она сошьёт за 4 дня?", "kz": "Құртқа күніне 3 тұмар тігеді. 4 күнде неше тұмар тігеді?"}, "o": ["7", "12", "34"], "a": 1, "h": {"ru": "3 + 3 + 3 + 3 = ?", "kz": "3 + 3 + 3 + 3 = ?"}, "e": {"ru": "3 × 4 = 12 тұмаров.", "kz": "3 × 4 = 12 тұмар."}}, {"lv": 1, "v": {"t": "18 : 6"}, "q": {"ru": "В юрту пришли 18 гостей. За каждый дастархан садятся 6 человек. Сколько дастарханов нужно?", "kz": "Киіз үйге 18 қонақ келді. Әр дастарханға 6 адам отырады. Неше дастархан керек?"}, "o": ["2", "3", "4"], "a": 1, "h": {"ru": "Сколько раз по 6 помещается в 18?", "kz": "18-де 6 неше рет бар?"}, "e": {"ru": "18 : 6 = 3, потому что 6 × 3 = 18.", "kz": "18 : 6 = 3, өйткені 6 × 3 = 18."}}, {"lv": 1, "v": {"t": "15:00 + 45 мин"}, "q": {"ru": "Урок шахмат начался в 15:00 и длился 45 минут. Во сколько он закончился?", "kz": "Шахмат сабағы 15:00-де басталып, 45 минутқа созылды. Ол сағат нешеде бітті?"}, "o": ["15:30", "15:45", "16:45"], "a": 1, "h": {"ru": "45 минут — это меньше часа.", "kz": "45 минут — бір сағаттан аз."}, "e": {"ru": "15:00 + 45 минут = 15:45.", "kz": "15:00 + 45 минут = 15:45."}}, {"lv": 1, "v": {"t": "9 м + 4 м"}, "q": {"ru": "Кенжекей сплела аркан длиной 9 м, а аркан Ер Төстіка на 4 м длиннее. Какой длины аркан Ер Төстіка?", "kz": "Кенжекей ұзындығы 9 м арқан өрді, ал Ер Төстіктің арқаны 4 м ұзынырақ. Ер Төстіктің арқанының ұзындығы қанша?"}, "o": ["5 м", "13 м", "14 м"], "a": 1, "h": {"ru": "«Длиннее» значит прибавить.", "kz": "«Ұзынырақ» — қосу керек деген сөз."}, "e": {"ru": "9 + 4 = 13 м.", "kz": "9 + 4 = 13 м."}}, {"lv": 1, "v": {"t": "5 + 5 + 12"}, "q": {"ru": "Баурсак стоит 5 тиынов, айран — 12 тиынов. Аружан купила 2 баурсака и айран. Сколько она заплатила?", "kz": "Бауырсақ 5 тиын, айран 12 тиын тұрады. Аружан 2 бауырсақ пен айран сатып алды. Ол қанша төледі?"}, "o": ["17", "22", "27"], "a": 1, "h": {"ru": "Сначала сложи два баурсака, потом прибавь айран.", "kz": "Алдымен екі бауырсақты қос, сосын айранды қос."}, "e": {"ru": "5 + 5 = 10, 10 + 12 = 22 тиына.", "kz": "5 + 5 = 10, 10 + 12 = 22 тиын."}}, {"lv": 1, "v": {"t": "30 − 8 − 8"}, "q": {"ru": "У Алдара 30 тиынов. Он купил 2 лепёшки по 8 тиынов. Сколько тиынов у него осталось?", "kz": "Алдарда 30 тиын бар. Ол 8 тиыннан 2 нан сатып алды. Оның неше тиыны қалды?"}, "o": ["14", "16", "22"], "a": 0, "h": {"ru": "Две лепёшки стоят 8 + 8.", "kz": "Екі нан 8 + 8 тұрады."}, "e": {"ru": "8 + 8 = 16, 30 − 16 = 14 тиынов.", "kz": "8 + 8 = 16, 30 − 16 = 14 тиын."}}, {"lv": 1, "v": {"t": "8 × 8"}, "q": {"ru": "На шахматной доске 8 рядов, в каждом 8 клеток. Сколько всего клеток?", "kz": "Шахмат тақтасында 8 қатар, әр қатарда 8 шаршы. Барлығы неше шаршы?"}, "o": ["16", "56", "64"], "a": 2, "h": {"ru": "Вспомни сказку о шахматной степи.", "kz": "Шахмат даласы туралы ертегіні еске түсір."}, "e": {"ru": "8 × 8 = 64 клетки.", "kz": "8 × 8 = 64 шаршы."}}, {"lv": 1, "v": "🐎", "q": {"ru": "Половина табуна — 15 коней. Сколько коней во всём табуне?", "kz": "Үйірдің жартысы — 15 жылқы. Бүкіл үйірде неше жылқы бар?"}, "o": ["15", "30", "45"], "a": 1, "h": {"ru": "Половина — одна из двух равных частей.", "kz": "Жартысы — екі тең бөліктің біреуі."}, "e": {"ru": "15 + 15 = 30 коней.", "kz": "15 + 15 = 30 жылқы."}}, {"lv": 1, "v": {"t": "20 × 3"}, "q": {"ru": "Ерасыл играет в шахматы по 20 минут в день. Сколько минут за 3 дня?", "kz": "Ерасыл күн сайын 20 минут шахмат ойнайды. 3 күнде неше минут?"}, "o": ["23", "60", "80"], "a": 1, "h": {"ru": "20 + 20 + 20 = ?", "kz": "20 + 20 + 20 = ?"}, "e": {"ru": "20 × 3 = 60 минут — ровно час.", "kz": "20 × 3 = 60 минут — дәл бір сағат."}}, {"lv": 1, "v": {"t": "□ + 9 = 17"}, "q": {"ru": "Какое число Алдар спрятал в квадратике?", "kz": "Алдар шаршыға қандай санды жасырды?"}, "o": ["7", "8", "26"], "a": 1, "h": {"ru": "Сделай наоборот: 17 − 9.", "kz": "Керісінше жаса: 17 − 9."}, "e": {"ru": "17 − 9 = 8. Проверим: 8 + 9 = 17.", "kz": "17 − 9 = 8. Тексерейік: 8 + 9 = 17."}}],AQL3=[{"lv": 0, "v": null, "q": {"ru": "Что лишнее: тұмар, саукеле, тақия?", "kz": "Қайсысы артық: тұмар, сәукеле, тақия?"}, "o": {"ru": ["Тұмар", "Саукеле", "Тақия"], "kz": ["Тұмар", "Сәукеле", "Тақия"]}, "a": 0, "h": {"ru": "Что из этого надевают на голову?", "kz": "Бұлардың қайсысын басқа киеді?"}, "e": {"ru": "Саукеле и тақия — головные уборы, а тұмар — оберег.", "kz": "Сәукеле мен тақия — бас киім, ал тұмар — бойтұмар."}}, {"lv": 0, "v": "🐎🐑🐑🐎🐑🐑❓", "q": {"ru": "Конь, овца, овца, конь, овца, овца… Кто пойдёт следующим?", "kz": "Ат, қой, қой, ат, қой, қой… Келесі кім жүреді?"}, "o": ["🐎", "🐑"], "a": 0, "h": {"ru": "Посчитай, сколько овец идёт после каждого коня.", "kz": "Әр аттан кейін неше қой жүретінін сана."}, "e": {"ru": "После двух овец снова идёт конь.", "kz": "Екі қойдан кейін тағы ат жүреді."}}, {"lv": 0, "v": null, "q": {"ru": "Аружан пришла раньше Ерасыла, а Ерасыл раньше Алдара. Кто пришёл последним?", "kz": "Аружан Ерасылдан бұрын келді, ал Ерасыл Алдардан бұрын келді. Ең соңынан кім келді?"}, "o": ["Аружан", "Ерасыл", "Алдар"], "a": 2, "h": {"ru": "Расставь их по порядку: кто первый, кто второй?", "kz": "Оларды ретімен қой: кім бірінші, кім екінші?"}, "e": {"ru": "Аружан → Ерасыл → Алдар. Последним пришёл Алдар.", "kz": "Аружан → Ерасыл → Алдар. Ең соңынан Алдар келді."}}, {"lv": 0, "v": "🐎 🐢", "q": {"ru": "Тайбурыл быстрый, а черепаха…", "kz": "Тайбурыл жүйрік, ал тасбақа…"}, "o": {"ru": ["медленная", "большая", "зелёная"], "kz": ["баяу", "үлкен", "жасыл"]}, "a": 0, "h": {"ru": "Подбери слово с противоположным смыслом.", "kz": "Мағынасы қарама-қарсы сөзді тап."}, "e": {"ru": "Быстрый — медленный. Это слова-противоположности.", "kz": "Жүйрік — баяу. Бұлар — мағынасы қарама-қарсы сөздер."}}, {"lv": 0, "v": null, "q": {"ru": "Что не подходит: лето, понедельник, осень?", "kz": "Қайсысы сәйкес келмейді: жаз, дүйсенбі, күз?"}, "o": {"ru": ["Лето", "Понедельник", "Осень"], "kz": ["Жаз", "Дүйсенбі", "Күз"]}, "a": 1, "h": {"ru": "Два слова — времена года. А третье?", "kz": "Екі сөз — жыл мезгілдері. Ал үшіншісі?"}, "e": {"ru": "Понедельник — день недели, а не время года.", "kz": "Дүйсенбі — апта күні, жыл мезгілі емес."}}, {"lv": 0, "v": null, "q": {"ru": "Ферзь ходит и как ладья, и как слон. Может ли он ходить буквой «Г»?", "kz": "Уәзір тура сияқты да, піл сияқты да жүреді. Ол «Г» әрпімен жүре ала ма?"}, "o": {"ru": ["Да", "Нет"], "kz": ["Иә", "Жоқ"]}, "a": 1, "h": {"ru": "Кто в шахматах прыгает буквой «Г»?", "kz": "Шахматта «Г» әрпімен кім секіреді?"}, "e": {"ru": "Нет. Буквой «Г» прыгает только конь.", "kz": "Жоқ. «Г» әрпімен тек ат секіреді."}}, {"lv": 0, "v": null, "q": {"ru": "Сегодня пятница. Какой день был вчера?", "kz": "Бүгін жұма. Кеше қай күн болды?"}, "o": {"ru": ["Четверг", "Суббота", "Среда"], "kz": ["Бейсенбі", "Сенбі", "Сәрсенбі"]}, "a": 0, "h": {"ru": "Вчера — это на один день назад.", "kz": "Кеше — бір күн бұрын."}, "e": {"ru": "Перед пятницей идёт четверг.", "kz": "Жұманың алдында бейсенбі болады."}}, {"lv": 0, "v": {"t": "10 · 20 · 30 · ?"}, "q": {"ru": "Какое число будет следующим?", "kz": "Келесі қандай сан болады?"}, "o": ["31", "40", "50"], "a": 1, "h": {"ru": "Сколько прибавляется каждый раз?", "kz": "Әр жолы қанша қосылады?"}, "e": {"ru": "Каждый раз +10: 30 + 10 = 40.", "kz": "Әр жолы +10: 30 + 10 = 40."}}, {"lv": 0, "v": "🦅", "q": {"ru": "У всех птиц есть крылья. Беркут — птица. Есть ли у беркута крылья?", "kz": "Барлық құстың қанаты бар. Бүркіт — құс. Бүркіттің қанаты бар ма?"}, "o": {"ru": ["Да", "Нет", "Неизвестно"], "kz": ["Иә", "Жоқ", "Белгісіз"]}, "a": 0, "h": {"ru": "Беркут — птица, а у всех птиц…", "kz": "Бүркіт — құс, ал барлық құстың…"}, "e": {"ru": "Да. Если у всех птиц есть крылья, то и у беркута тоже.", "kz": "Иә. Барлық құстың қанаты болса, бүркіттің де қанаты бар."}}, {"lv": 0, "v": "🔴🔴🟦🔴", "q": {"ru": "Какая фигура лишняя?", "kz": "Қай пішін артық?"}, "o": ["🔴", "🟦"], "a": 1, "h": {"ru": "Посмотри на форму и цвет.", "kz": "Пішіні мен түсіне қара."}, "e": {"ru": "Три круга и один квадрат. Квадрат лишний.", "kz": "Үш дөңгелек пен бір шаршы. Шаршы артық."}}, {"lv": 1, "v": null, "q": {"ru": "Ерасыл стоит лицом к Аружан и поднял правую руку. Для Аружан эта рука слева или справа?", "kz": "Ерасыл Аружанға қарап тұрып, оң қолын көтерді. Аружан үшін бұл қол сол жақта ма, оң жақта ма?"}, "o": {"ru": ["Слева", "Справа"], "kz": ["Сол жақта", "Оң жақта"]}, "a": 0, "h": {"ru": "Встань напротив кого-нибудь и проверь.", "kz": "Біреуге қарама-қарсы тұрып, тексеріп көр."}, "e": {"ru": "Когда двое стоят лицом друг к другу, правая рука одного — слева для другого.", "kz": "Екі адам бір-біріне қарап тұрғанда, біреуінің оң қолы екіншісі үшін сол жақта болады."}}, {"lv": 1, "v": null, "q": {"ru": "Алдар говорит: «Я старше Ерасыла». Ерасыл говорит: «Я старше Алдара». Могут ли быть правы оба?", "kz": "Алдар: «Мен Ерасылдан үлкенмін», — дейді. Ерасыл: «Мен Алдардан үлкенмін», — дейді. Екеуі де дұрыс айтуы мүмкін бе?"}, "o": {"ru": ["Да", "Нет"], "kz": ["Иә", "Жоқ"]}, "a": 1, "h": {"ru": "Могут ли двое быть старше друг друга?", "kz": "Екі адам бір-бірінен үлкен бола ала ма?"}, "e": {"ru": "Нет. Старше может быть только один из них, значит, кто-то ошибается.", "kz": "Жоқ. Екеуінің біреуі ғана үлкен, демек, біреуі қателесіп тұр."}}, {"lv": 1, "v": null, "q": {"ru": "На доске остались только два короля. Кто выиграет?", "kz": "Тақтада тек екі патша қалды. Кім жеңеді?"}, "o": {"ru": ["Белые", "Чёрные", "Ничья"], "kz": ["Ақтар", "Қаралар", "Тең ойын"]}, "a": 2, "h": {"ru": "Вспомни легенду «Одни короли».", "kz": "«Жалғыз патшалар» аңызын еске түсір."}, "e": {"ru": "Один король не может поставить мат другому. Это ничья.", "kz": "Бір патша екіншісіне мат қоя алмайды. Бұл — тең ойын."}}, {"lv": 1, "v": {"t": "2 · 5 · 8 · 11 · ?"}, "q": {"ru": "Какое число будет следующим?", "kz": "Келесі қандай сан болады?"}, "o": ["13", "14", "15"], "a": 1, "h": {"ru": "На сколько увеличивается число каждый раз?", "kz": "Сан әр жолы қаншаға өседі?"}, "e": {"ru": "Каждый раз +3: 11 + 3 = 14.", "kz": "Әр жолы +3: 11 + 3 = 14."}}, {"lv": 1, "v": null, "q": {"ru": "Рюкзак Аружан тяжелее рюкзака Ерасыла, но легче рюкзака Айши. Чей рюкзак самый тяжёлый?", "kz": "Аружанның сөмкесі Ерасылдікінен ауыр, бірақ Айшанікінен жеңіл. Кімнің сөмкесі ең ауыр?"}, "o": ["Аружан", "Ерасыл", "Айша"], "a": 2, "h": {"ru": "Расставь рюкзаки от лёгкого к тяжёлому.", "kz": "Сөмкелерді жеңілінен ауырына қарай ретте."}, "e": {"ru": "Ерасыл → Аружан → Айша. Самый тяжёлый рюкзак у Айши.", "kz": "Ерасыл → Аружан → Айша. Ең ауыр сөмке — Айшанікі."}}, {"lv": 1, "v": null, "q": {"ru": "Аружан, Ерасыл и Айша после игры пожали руки: каждый каждому один раз. Сколько было рукопожатий?", "kz": "Аружан, Ерасыл және Айша ойыннан кейін бір-бірімен бір реттен қол алысты. Барлығы неше рет қол алысты?"}, "o": ["2", "3", "6"], "a": 1, "h": {"ru": "Выпиши пары: Аружан и Ерасыл, …", "kz": "Жұптарды жаз: Аружан мен Ерасыл, …"}, "e": {"ru": "Аружан–Ерасыл, Аружан–Айша, Ерасыл–Айша. Всего три.", "kz": "Аружан–Ерасыл, Аружан–Айша, Ерасыл–Айша. Барлығы үш рет."}}, {"lv": 1, "v": null, "q": {"ru": "Ерасыл поставил в ряд 5 столбиков и натянул верёвку между соседними. Сколько кусков верёвки понадобилось?", "kz": "Ерасыл 5 бағананы қатарға қойып, көрші бағаналардың арасына арқан керді. Неше арқан кесіндісі керек болды?"}, "o": ["4", "5", "6"], "a": 0, "h": {"ru": "Нарисуй 5 точек и соедини соседние.", "kz": "5 нүкте салып, көршілерін қос."}, "e": {"ru": "Между 5 столбиками 4 промежутка, значит, 4 куска.", "kz": "5 бағананың арасында 4 аралық бар, демек, 4 кесінді."}}, {"lv": 1, "v": null, "q": {"ru": "Аружан задумала число. Оно больше 5, меньше 8 и чётное. Какое это число?", "kz": "Аружан бір сан ойлады. Ол 5-тен үлкен, 8-ден кіші және жұп. Бұл қандай сан?"}, "o": ["6", "7", "8"], "a": 0, "h": {"ru": "Между 5 и 8 есть 6 и 7. Какое из них чётное?", "kz": "5 пен 8-дің арасында 6 мен 7 бар. Қайсысы жұп?"}, "e": {"ru": "Подходят 6 и 7, но чётное только 6.", "kz": "6 мен 7 сәйкес келеді, бірақ жұбы тек 6."}}, {"lv": 1, "v": null, "q": {"ru": "Слон стоит на белой клетке. Может ли он когда-нибудь попасть на чёрную?", "kz": "Піл ақ шаршыда тұр. Ол бір күні қара шаршыға бара ала ма?"}, "o": {"ru": ["Да", "Нет"], "kz": ["Иә", "Жоқ"]}, "a": 1, "h": {"ru": "Вспомни, как ходит слон.", "kz": "Пілдің қалай жүретінін еске түсір."}, "e": {"ru": "Нет. Слон ходит наискосок и всегда остаётся на клетках своего цвета.", "kz": "Жоқ. Піл қиғаш жүреді және әрдайым өз түсіндегі шаршыда қалады."}}, {"lv": 1, "v": null, "q": {"ru": "Аружан на 2 года старше Ерасыла. На сколько лет она будет старше через 5 лет?", "kz": "Аружан Ерасылдан 2 жас үлкен. 5 жылдан кейін ол Ерасылдан неше жас үлкен болады?"}, "o": ["2", "5", "7"], "a": 0, "h": {"ru": "Через 5 лет оба станут старше на 5 лет.", "kz": "5 жылдан кейін екеуінің де жасы 5-ке қосылады."}, "e": {"ru": "Разница в возрасте не меняется: всё так же 2 года.", "kz": "Жас айырмасы өзгермейді: бәрібір 2 жас."}}];
AQ.math.push(...AQM2,...AQM3);AQ.logic.push(...AQL2,...AQL3);
['math','logic'].forEach((k,ti)=>{AQ[k].forEach((z,i)=>{z.id=(ti?'l':'m')+i;});AQ[k].sort((a,b)=>a.lv-b.lv);});
const loadAld=()=>{aDone[0].clear();aDone[1].clear();try{const a=JSON.parse(LS.getItem('tb-ald')||'[]');if(Array.isArray(a))a.forEach(id=>{if(typeof id!=='string')return;const ti=id[0]==='l'?1:0,i=(ti?AQ.logic:AQ.math).findIndex(z=>z.id===id);if(i>=0)aDone[ti].add(i);});}catch(e){}};RELOAD.push(loadAld);loadAld();
const saveAld=()=>{touchStreak();TBR.onSolve();try{LS.setItem('tb-ald',JSON.stringify([...[...aDone[0]].map(i=>AQ.math[i].id),...[...aDone[1]].map(i=>AQ.logic[i].id)]));}catch(e){}};
function aldRow(list,i){
  const T_=t();
  return `<div class="pzgroups">${[0,1].map(lv=>`<div class="pzg"><b>${T_.lvl[lv]}</b><div class="row" style="gap:6px">${list.map((z,k)=>z.lv!==lv?'':`<button type="button" class="pzn ${k===i?'on':''} ${aDone[aTab].has(k)?'ok':''}" data-aq="${k}" aria-label="${k+1}">${k+1}</button>`).join('')}</div></div>`).join('')}</div>`;
}

/* ---------- три входа ---------- */
function whoBar(cur){
  const T_=t();
  return `<div class="who3" role="tablist">${[['kid',T_.whoKid],['par',T_.whoPar],['tea',T_.whoTea]].map(([k,l])=>`<button type="button" role="tab" data-who="${k}" aria-selected="${k===cur}" ${k===cur?'aria-current="true"':''}>${l}</button>`).join('')}</div>`;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-who]');if(!b)return;
  const k=b.dataset.who;
  if(k==='kid')view='home';else if(k==='par')view='parent';else{setMode('chess');view='teacher';}
  render();window.scrollTo({top:0});
});
function homeTasksSVG(){
  let s=land('day')+cloud(140,70,.6)+cloud(660,60,.5);
  s+=`<rect x="270" y="80" width="260" height="300" rx="14" fill="${C.cream}" ${SW(3)}/><rect x="282" y="92" width="236" height="276" rx="10" fill="none" stroke="${C.gold}" stroke-width="2" stroke-dasharray="4 5"/>
   <text x="400" y="150" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="38" fill="${C.redD}">1 + 2 = ?</text>
   <text x="400" y="210" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="38" fill="${C.ink}">🍎 🍐 🍎 ?</text>`;
  s+=miniBoard(330,240,120,4)+G(375,345,.3,horse(TAI))+`<circle cx="420" cy="270" r="9" fill="${C.goldL}" ${SW(2)}/>`;
  s+=G(150,432,1.55,aldarFig())+G(650,432,1.55,person(KOB));
  return s;
}

/* ---------- задачник ---------- */
function tkIcon(k){
  if(k==='chess')return `<svg viewBox="-70 -132 140 138" aria-hidden="true">${horse(TAI)}</svg>`;
  if(k==='math')return `<svg viewBox="-60 -70 120 76" aria-hidden="true">${aCoin(-30,-22,20)+aCoin(10,-22,20)+aCoin(-10,-50,20)}<text x="34" y="0" font-family="Nunito, sans-serif" font-weight="900" font-size="34" fill="${C.redD}">+</text></svg>`;
  return `<svg viewBox="-46 -160 92 166" aria-hidden="true">${aldarFig()}</svg>`;
}
function renderTasks(){
  const T_=t();
  const cards=[['chess',T_.tkChess,T_.tkChessD,pzDone.size,PUZ.length],['math',T_.tkMath,T_.tkMathD,aDone[0].size,AQ.math.length],['logic',T_.tkLogic,T_.tkLogicD,aDone[1].size,AQ.logic.length]];
  app.innerHTML=`<div class="sheet paper">
   <div><h1>${T_.tasksT}</h1><p class="lead" style="margin-top:6px">${T_.tasksLead}</p></div>
   <div class="lgrid">${cards.map(([k,n,d,a,b])=>`<button type="button" class="lcard tkcard" data-tk="${k}">${tkIcon(k)}<b>${n}</b><small>${d}</small>
     <div class="prog" style="width:100%"><div class="bar"><span style="width:${a/b*100}%"></span></div><b>${a}/${b}</b></div><span class="lst">${T_.tkOpen} →</span></button>`).join('')}</div>
   <div class="row"><span class="note" style="margin:0">${T_.tkMore}</span><button type="button" class="btn btn-sm" data-tr="1">${T_.tkKnight}</button><button type="button" class="btn btn-sm" data-tr="2">${T_.tkValue}</button></div></div>`;
  app.querySelector('.lgrid').onclick=e=>{const b=e.target.closest('[data-tk]');if(!b)return;const k=b.dataset.tk;
    if(k==='chess'){setMode('chess');trTab=0;view='trials';}else{setMode('aldar');aTab=k==='math'?0:1;view='aldar';}
    render();window.scrollTo({top:0});};
  app.querySelectorAll('[data-tr]').forEach(b=>b.onclick=()=>{setMode('chess');trTab=+b.dataset.tr;view='trials';render();window.scrollTo({top:0});});
}

/* ---------- экран родителя ---------- */
function renderParent(){
  const T_=t(),ri=rankIdx(path);
  const legN=LEG.length+HLEG.length;
  const rows=[[prog.done.length,LESSONS.length],[aprog.size,ALES.length],[korDone.size,KOR.length],[legDone.size,legN],[pzDone.size,PUZ.length],[aDone[0].size,AQ.math.length],[aDone[1].size,AQ.logic.length]];
  let nx,go;
  const ci=LESSONS.findIndex((_,i)=>!isDone(i)),ai=ALES.findIndex(a=>!aprog.has(a.id)),ki=KOR.findIndex(k=>!korDone.has(k.id));
  if(ki===0){nx=T_.nxKor(KOR[0].name[L]);go=()=>{korI=0;korP=0;view='ktale';};}
  else if(ci>=0){nx=T_.nxChess(nm(ci));go=()=>{setMode('chess');view='map';};}
  else if(ai>=0){nx=T_.nxAld(ALES[ai].name[L]);go=()=>{setMode('aldar');view='amap';};}
  else if(ki>=0){nx=T_.nxKor(KOR[ki].name[L]);go=()=>{korI=ki;korP=0;view='ktale';};}
  else{nx=T_.nxTasks;go=()=>{view='tasks';};}
  app.innerHTML=`<div class="sheet paper">${whoBar('par')}
   <div><h1>${T_.parT}</h1><p class="lead" style="margin-top:6px">${T_.parLead}</p></div>
   <div class="cols">
    <div class="box hi"><svg viewBox="0 0 104 86" style="width:84px" aria-hidden="true">${mini}</svg><h3 style="margin:6px 0 2px">${T_.parRank}</h3><span class="big" style="font-size:2rem">${RANKS[ri][1]}</span><p class="note" style="margin:4px 0 0">${T_.parSteps(path)}</p></div>
    <div class="box" style="grid-column:span 2;min-width:0"><h3>${T_.parNext}</h3><p class="lead" style="margin:8px 0 12px">${nx}</p><button type="button" class="btn btn-red" id="parGo">${T_.parGo}</button></div>
   </div>
   <div class="box streakbox"><div><h3 style="margin:0">${T_.streakT}</h3><span class="big" style="font-size:1.8rem">${streakShown()}</span><p class="note" style="margin:2px 0 0">${T_.streakLead}</p></div></div>
   <div class="box"><div class="prows">${rows.map(([a,b],i)=>`<div class="crow"><span class="lbl">${T_.parRows[i]}</span><div class="track"><div class="fill" style="width:${b?a/b*100:0}%"></div></div><span class="v">${a}/${b}</span></div>`).join('')}</div></div>
   <div class="box"><h3>${T_.parTipsT}</h3><ul>${T_.parTips.map(x=>`<li>${x}</li>`).join('')}</ul></div>
   <p class="note">${T_.parNote}</p></div>`;
  $('parGo').onclick=()=>{go();render();window.scrollTo({top:0});};
}
{const h1=(location.hash||'').slice(1);if(h1==='parent'||h1==='tasks'||h1==='play')view=h1;}

/* ================= Главные герои: дети (прототипы) ================= */
/* child(o): ноги в y=0, рост ~150. o: {girl, top, trim, under, bottom, style:'chapan'|'kamzol'|'dress'|'hoodie'|'tee',
   hair:'braids2'|'braid1'|'bob'|'tuft'|'short'|'curly', hairC, hat:'takiya'|'borik'|'kalpak'|'band'|'none', hatC,
   acc:[...], pose:'stand'|'wave'|'hold'|'hip', expr:'smile'|'grin'|'wow'|'think'|'wink', boots} */
function child(o){
  const S=SW(2.4),S2=SW(2),S15=SW(1.6),sk=C.skin,hc=o.hairC||'#2B1A14',top=o.top,tr=o.trim||C.gold,un=o.under||'#FFFDF6',bt=o.bottom||'#3A2E4A';
  const dress=o.style==='dress';
  let back='',s='';
  /* --- волосы сзади --- */
  if(o.hair==='braids2'){
    back+=`<path d="M-25,-104 C-30,-80 -26,-70 -22,-66 L22,-66 C26,-70 30,-80 25,-104 Z" fill="${hc}" ${S2}/>`;
    [-1,1].forEach(sx=>{let b='';for(let i=0;i<6;i++){const y=-82+i*8.5;b+=`<ellipse cx="${sx*(25+i*.6)}" cy="${y}" rx="5.4" ry="6" fill="${hc}" ${SW(1.6)}/><path d="M${sx*(21+i*.6)},${y-2} q${sx*4},4 ${sx*8},0" stroke="#4A3226" stroke-width="1.2" fill="none"/>`;}
      b+=`<rect x="${sx*28-4}" y="-34" width="8" height="5" rx="2" fill="${C.red}" ${SW(1.2)}/>`;
      if((o.acc||[]).includes('sholpy'))b+=`<path d="M${sx*28},-29 l0,6" stroke="${C.gold}" stroke-width="1.6"/>${[0,1,2].map(k=>`<circle cx="${sx*28+(k-1)*4}" cy="${-20+(k%2)*3}" r="2.6" fill="${C.goldL}" ${SW(1)}/>`).join('')}`;
      else b+=`<path d="M${sx*28},-29 q${sx*-3},6 0,10 q${sx*3},-4 0,-10" fill="${hc}" ${SW(1.2)}/>`;
      back+=b;});
  } else if(o.hair==='long'){
    back+=`<path d="M-26,-106 C-33,-84 -34,-62 -30,-44 Q-26,-38 -18,-42 L18,-42 Q26,-38 30,-44 C34,-62 33,-84 26,-106 Z" fill="${hc}" ${S2}/>
     <path d="M-28,-80 q-2,14 0,28 M28,-80 q2,14 0,28" stroke="#fff" stroke-width="1.6" opacity=".18" fill="none" stroke-linecap="round"/>`;
  } else if(o.hair==='braid1'){
    back+=`<path d="M-25,-104 C-30,-84 -26,-74 -20,-70 L20,-70 C26,-74 30,-84 25,-104 Z" fill="${hc}" ${S2}/>`;
  } else if(o.hair==='bob'){
    back+=`<path d="M-28,-102 C-32,-78 -28,-72 -20,-72 L20,-72 C28,-72 32,-78 28,-102 Z" fill="${hc}" ${S2}/>`;
  } else if(o.hair==='curly'){
    back+=[[-26,-90],[26,-90],[-24,-78],[24,-78]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="8" fill="${hc}" ${S15}/>`).join('');
  }
  /* --- ноги и обувь --- */
  const boot=sx=>o.boots==='sneak'
    ?`<path d="M${sx*3},-9 L${sx*14},-9 Q${sx*21},-8 ${sx*21},-3 L${sx*21},0 L${sx*3},0 Z" fill="#FFFDF6" ${S2}/><path d="M${sx*3},-3 L${sx*21},-3" stroke="${C.red}" stroke-width="2.4"/>`
    :`<path d="M${sx*4},-13 L${sx*13},-13 L${sx*14},-3 Q${sx*20},-4 ${sx*22},-9 Q${sx*23},0 ${sx*14},0 L${sx*4},0 Z" fill="${C.ink}"/><path d="M${sx*6},-11 L${sx*12},-11" stroke="#5A4A5A" stroke-width="1.4"/>`;
  s+=`<path d="M-12,-30 L-11,-11 L-4,-11 L-3,-30 Z M12,-30 L11,-11 L4,-11 L3,-30 Z" fill="${dress?'#C9B79A':bt}" ${S2}/>`+boot(-1)+boot(1);
  /* --- одежда --- */
  if(dress){
    s+=`<path d="M-15,-72 C-22,-60 -30,-36 -32,-22 Q0,-14 32,-22 C30,-36 22,-60 15,-72 Z" fill="${un}" ${S}/>
     <path d="M-31,-26 Q0,-18 31,-26" fill="none" stroke="${tr}" stroke-width="4"/>${[-18,-6,6,18].map(x=>`<path d="M${x-3},-21 l3,-4 l3,4" fill="none" stroke="${C.red}" stroke-width="1.6"/>`).join('')}
     <path d="M-17,-73 C-22,-66 -24,-56 -24,-44 L-9,-44 L-6,-73 Z M17,-73 C22,-66 24,-56 24,-44 L9,-44 L6,-73 Z" fill="${top}" ${S2}/>
     <path d="M-6,-73 L-9,-44 M6,-73 L9,-44" stroke="${tr}" stroke-width="3"/>
     ${[-62,-53].map(y=>`<path d="M-17,${y} l2.5,2.5 l-2.5,2.5 l-2.5,-2.5 Z M17,${y} l2.5,2.5 l-2.5,2.5 l-2.5,-2.5 Z" fill="${C.goldL}"/>`).join('')}`;
  } else if(o.style==='hoodie'){
    s+=`<path d="M-17,-73 C-24,-70 -26,-60 -26,-48 L-25,-28 Q0,-24 25,-28 L26,-48 C26,-60 24,-70 17,-73 Z" fill="${top}" ${S}/>
     <path d="M-24,-30 Q0,-26 24,-30 L24,-24 Q0,-20 -24,-24 Z" fill="${tr}" ${S15}/>
     <path d="M-10,-46 L10,-46 L12,-36 L-12,-36 Z" fill="none" stroke="${C.ink}" stroke-width="1.6"/>
     ${horn(0,-56,.75,tr,0)}<path d="M-5,-72 L-4,-62 M5,-72 L4,-62" stroke="#FFFDF6" stroke-width="2" stroke-linecap="round"/>`;
  } else if(o.style==='tee'){
    s+=`<path d="M-16,-73 C-23,-70 -25,-60 -25,-50 L-24,-38 L24,-38 L25,-50 C25,-60 23,-70 16,-73 Z" fill="${top}" ${S}/>${horn(0,-58,.8,tr,0)}
     <path d="M-24,-40 L-23,-28 L23,-28 L24,-40 Z" fill="${bt}" ${S2}/>`;
  } else {
    const long=o.style==='chapan';
    s+=`<path d="M-8,-73 L8,-73 L10,${long?-24:-34} L-10,${long?-24:-34} Z" fill="${un}" ${S15}/>
     <path d="M-16,-73 C-23,-71 -26,-62 -26,-52 L-${long?28:25},${long?-22:-32} Q-${long?28:25},${long?-19:-29} -${long?24:21},${long?-19:-29} L-8,${long?-19:-29} L-8,-73 Z" fill="${top}" ${S}/>
     <path d="M16,-73 C23,-71 26,-62 26,-52 L${long?28:25},${long?-22:-32} Q${long?28:25},${long?-19:-29} ${long?24:21},${long?-19:-29} L8,${long?-19:-29} L8,-73 Z" fill="${top}" ${S}/>
     <path d="M8,-73 L16,-73 C23,-71 26,-62 26,-52 L${long?28:25},${long?-22:-32} L8,${long?-22:-32} Z" fill="#000" opacity=".1"/>
     <path d="M-8.5,-73 L-8.5,${long?-19:-29} M8.5,-73 L8.5,${long?-19:-29}" stroke="${tr}" stroke-width="3.6"/>
     <path d="M-${long?27:24},${long?-26:-36} L-8,${long?-26:-36} M${long?27:24},${long?-26:-36} L8,${long?-26:-36}" stroke="${tr}" stroke-width="3.4"/>
     ${horn(-17,long?-32:-42,.5,tr,0)}${horn(17,long?-32:-42,.5,tr,0)}
     ${long?'':`<path d="M-24,-33 L-23,-28 L23,-28 L24,-33 Z" fill="${bt}" ${S2}/>`}`;
  }
  /* пояс */
  if(o.style!=='tee'&&o.style!=='hoodie')s+=`<rect x="-${dress?16:20}" y="-47" width="${dress?32:40}" height="6" rx="3" fill="${dress?tr:C.wood}" ${SW(1.6)}/><rect x="-3.5" y="-48.5" width="7" height="9" rx="2" fill="${C.goldL}" ${SW(1.3)}/>`;
  /* --- аксессуары на теле --- */
  const acc=o.acc||[];
  if(acc.includes('pouch'))s+=`<path d="M14,-44 L14,-38 M22,-44 L22,-38" stroke="${C.ink}" stroke-width="1.4"/><path d="M11,-38 Q18,-41 25,-38 L26,-26 Q18,-21 10,-26 Z" fill="#B07D4F" ${S2}/><path d="M12,-36 Q18,-33 24,-36" fill="none" stroke="${C.red}" stroke-width="1.8"/>
    <path d="M15,-31 l2,-2 l3,0 l2,2 l-2,2 l-3,0 Z" fill="#F3E3C3" ${SW(1)}/>`;
  if(acc.includes('backpack'))s+=`<path d="M-15,-72 L-12,-46 M15,-72 L12,-46" stroke="${C.teal}" stroke-width="4" stroke-linecap="round"/>`;
  if(acc.includes('tumar'))s+=`<path d="M-9,-74 Q0,-62 9,-74" fill="none" stroke="${C.red}" stroke-width="1.4"/><path d="M-6,-64 L6,-64 L0,-54 Z" fill="${C.goldL}" ${SW(1.5)}/><path d="M-2.5,-61.5 h5 v4 h-5 Z" fill="${C.ink}" opacity=".75"/><path d="M-1.2,-60.5 h2.4 v2 h-2.4 Z" fill="#F1DDAF"/>`;
  /* --- руки --- */
  const sleeve=o.style==='tee'?sk:top;
  const arm=(sx,d,hx,hy)=>`<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="13" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${sleeve}" stroke-width="8.6" stroke-linecap="round"/>
    ${o.style==='tee'?`<path d="M${sx*16},-72 L${sx*22},-64" stroke="${top}" stroke-width="9" stroke-linecap="round"/>`:`<circle cx="${hx-sx*1}" cy="${hy+ (hy<-80?5:-5)}" r="4.6" fill="${tr}"/>`}
    <circle cx="${hx}" cy="${hy}" r="5.6" fill="${sk}" ${SW(1.8)}/>`;
  const pose=o.pose||'stand';
  const L_=pose==='hold'?arm(-1,'M-16,-70 C-24,-62 -22,-50 -10,-46',-9,-46):pose==='hip'?arm(-1,'M-16,-70 C-30,-64 -30,-52 -22,-46',-22,-46):arm(-1,'M-16,-70 C-24,-62 -27,-50 -27,-38',-27,-36);
  const R_=pose==='wave'?arm(1,'M16,-70 C26,-78 30,-96 28,-110',28,-113):pose==='hold'?arm(1,'M16,-70 C24,-62 22,-50 10,-46',9,-46):pose==='point'?arm(1,'M16,-70 C28,-74 38,-80 46,-86',48,-87):arm(1,'M16,-70 C24,-62 27,-50 27,-38',27,-36);
  /* предметы в руках (до/после рук) */
  let hand='';
  if(acc.includes('board'))hand+=`<g transform="translate(0,-40) rotate(-8)"><rect x="-20" y="-14" width="40" height="22" rx="3" fill="${C.wood}" ${S2}/>${[0,1,2,3].map(i=>`<rect x="${-16+i*8}" y="-10" width="8" height="7" fill="${i%2?'#F1DDAF':'#B8783E'}"/><rect x="${-16+i*8}" y="-3" width="8" height="7" fill="${i%2?'#B8783E':'#F1DDAF'}"/>`).join('')}</g>`;
  if(acc.includes('scroll'))hand+=`<g transform="translate(0,-44) rotate(-6)"><rect x="-16" y="-9" width="32" height="18" fill="#F3E3C3" ${S15}/><circle cx="-16" cy="0" r="5" fill="#E2CB9E" ${S15}/><circle cx="16" cy="0" r="5" fill="#E2CB9E" ${S15}/><path d="M-9,-3 q6,-4 10,1 q4,4 8,-2" stroke="${C.red}" stroke-width="1.5" fill="none" stroke-dasharray="2 2"/></g>`;
  if(acc.includes('dombra'))s+=G(10,-24,.78,dombra(),true,-12);
  if(acc.includes('bow'))s+=`<path d="M-30,-104 Q-48,-62 -30,-20" fill="none" stroke="${C.ink}" stroke-width="5.6" stroke-linecap="round"/><path d="M-30,-104 Q-48,-62 -30,-20" fill="none" stroke="${C.wood}" stroke-width="3" stroke-linecap="round"/><path d="M-30,-104 L-30,-20" stroke="${C.ink}" stroke-width="1"/>`;
  if(acc.includes('asyk')&&pose==='wave')hand+=`<g transform="translate(29,-118)"><path d="M-7,-4 l3,-4 l8,0 l3,4 l-3,4 l-8,0 Z" fill="${C.goldL}" ${SW(1.6)}/><path d="M-3,-4 q3,3 6,0" stroke="${C.gold}" stroke-width="1.4" fill="none"/></g>`;
  s+=L_+R_+hand;
  /* --- голова --- */
  s+=`<path d="M-6,-77 L6,-77 L5,-72 L-5,-72 Z" fill="${C.skinS}"/>
   <circle cx="-24" cy="-98" r="5.2" fill="${sk}" ${S2}/><circle cx="24" cy="-98" r="5.2" fill="${sk}" ${S2}/>
   <ellipse cx="0" cy="-100" rx="25" ry="24" fill="${sk}" ${S}/>
   <path d="M15,-117 C22,-110 24,-100 20,-88" fill="none" stroke="${C.skinS}" stroke-width="2.2" opacity=".35" stroke-linecap="round"/>`;
  /* волосы спереди */
  if(o.hair==='tuft')s+=`<path d="M-25,-100 C-27,-118 -14,-127 0,-126 C14,-127 27,-118 25,-100 C21,-108 16,-112 10,-111 C6,-116 -2,-117 -8,-112 C-14,-114 -21,-108 -25,-100 Z" fill="${hc}" ${S2}/><path d="M-2,-126 C-6,-136 2,-140 6,-134 C2,-134 0,-131 -2,-126 Z" fill="${hc}" ${SW(1.6)}/>`;
  else if(o.hair==='short')s+=`<path d="M-25,-102 C-26,-118 -14,-126 0,-126 C14,-126 26,-118 25,-102 C18,-112 8,-114 0,-113 C-8,-114 -18,-112 -25,-102 Z" fill="${hc}" ${S2}/>`;
  else if(o.hair==='curly')s+=[[-18,-118],[-6,-124],[6,-124],[18,-118],[-24,-106],[24,-106]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="9" fill="${hc}" ${S15}/>`).join('')+`<path d="M-22,-108 Q0,-120 22,-108 L22,-112 Q0,-126 -22,-112 Z" fill="${hc}"/>`;
  else s+=`<path d="M-25,-100 C-27,-118 -14,-126 0,-126 C14,-126 27,-118 25,-100 C20,-110 10,-114 2,-112 L0,-106 L-3,-112 C-12,-113 -20,-110 -25,-100 Z" fill="${hc}" ${S2}/><path d="M-12,-120 q8,-4 16,-2" stroke="#fff" stroke-width="2" opacity=".25" fill="none" stroke-linecap="round"/>`;
  if(o.hair==='long')s+=`<path d="M-24,-108 C-28,-98 -28,-88 -25,-78 L-21,-82 C-23,-92 -22,-100 -19,-108 Z M24,-108 C28,-98 28,-88 25,-78 L21,-82 C23,-92 22,-100 19,-108 Z" fill="${hc}" ${SW(1.4)}/>`;
  if(o.hair==='braid1')s+=`<path d="M25,-92 C33,-82 31,-70 26,-58" fill="none" stroke="${C.ink}" stroke-width="12" stroke-linecap="round"/><path d="M25,-92 C33,-82 31,-70 26,-58" fill="none" stroke="${hc}" stroke-width="8" stroke-linecap="round"/>${[-88,-78,-68].map(y=>`<path d="M${26+(y+88)*.05},${y} q5,3 7,-1" stroke="#4A3226" stroke-width="1.3" fill="none"/>`).join('')}<circle cx="26" cy="-55" r="3.6" fill="${C.red}" ${SW(1.2)}/>`;
  /* лицо */
  const ex=o.expr||'smile';
  const eye=x=>ex==='wink'&&x>0?`<path d="M${x-4.5},-98 q4.5,-4 9,0" stroke="${C.ink}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`
    :`<ellipse cx="${x}" cy="-98" rx="${ex==='wow'?4.6:4}" ry="${ex==='wow'?5.6:5}" fill="${C.ink}"/><circle cx="${x+1.4}" cy="-100" r="1.7" fill="#fff"/><circle cx="${x-1.2}" cy="-96" r=".8" fill="#fff"/>`
     +(o.girl?`<path d="M${x+(x<0?-3.6:3.6)},-101.5 l${x<0?-2.6:2.6},-2" stroke="${C.ink}" stroke-width="1.6" stroke-linecap="round"/>`:'');
  s+=eye(-9.5)+eye(9.5);
  const br=ex==='wow'?-111:ex==='think'?-108:-108.5;
  s+=ex==='think'?`<path d="M-14,${br} q5,-2 9,0" stroke="${hc}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M5,${br-3} q5,1 9,3" stroke="${hc}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`
    :`<path d="M-14,${br-1} q4.5,-3.6 9,0 M5,${br-1} q4.5,-3.6 9,0" stroke="${hc}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  s+=`<path d="M-1,-94 q2.6,2 .4,4" stroke="${C.skinS}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
   <ellipse cx="-15" cy="-89" rx="4.4" ry="2.8" fill="#E0846F" opacity=".5"/><ellipse cx="15" cy="-89" rx="4.4" ry="2.8" fill="#E0846F" opacity=".5"/>`;
  s+=ex==='grin'?`<path d="M-7,-86 Q0,-77 7,-86 Q0,-84 -7,-86 Z" fill="#9C3B2E" ${SW(1.5)}/><path d="M-3,-82 Q0,-79.6 3,-82" fill="none" stroke="#F09A86" stroke-width="2"/>`
    :ex==='wow'?`<ellipse cx="0" cy="-83" rx="3.6" ry="4.4" fill="#9C3B2E" ${SW(1.5)}/>`
    :ex==='think'?`<path d="M-1,-85 q4,1.6 8,-1" stroke="${C.ink}" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="20" cy="-128" r="2.2" fill="${C.teal}"/><circle cx="26" cy="-136" r="3" fill="${C.teal}"/><text x="31" y="-140" font-family="Nunito, sans-serif" font-weight="900" font-size="14" fill="${C.teal}">?</text>`
    :`<path d="M-6,-86 Q0,-80 6,-86" stroke="${C.ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  /* --- головные уборы --- */
  const hat=o.hat||'none',hcol=o.hatC||C.red;
  if(hat==='takiya')s+=`<path d="M-17,-118 Q-16,-134 0,-136 Q16,-134 17,-118 Q0,-122 -17,-118 Z" fill="${hcol}" ${S2}/>
    <path d="M-16,-121 Q0,-125 16,-121" fill="none" stroke="${C.goldL}" stroke-width="2.4"/>${[-9,0,9].map(x=>`<path d="M${x-2.4},-128 l2.4,-3 l2.4,3 l-2.4,3 Z" fill="${C.goldL}"/>`).join('')}
    <path d="M2,-136 C-4,-150 -2,-160 4,-162 C4,-154 8,-150 6,-144 C12,-152 18,-152 18,-146 C12,-146 8,-140 4,-136 Z" fill="#F2ECDD" ${SW(1.5)}/>
    <path d="M3,-140 C1,-148 2,-154 4,-158 M5,-140 C9,-146 13,-148 16,-147" stroke="#C9C1B0" stroke-width="1" fill="none"/>`;
  else if(hat==='borik')s+=`<path d="M-17,-116 Q-16,-138 0,-140 Q16,-138 17,-116 Z" fill="${hcol}" ${S2}/>
    <path d="M-25,-106 Q-27,-120 -17,-122 Q0,-127 17,-122 Q27,-120 25,-106 Q0,-113 -25,-106 Z" fill="#8A5A34" ${S2}/>
    ${[-16,-6,4,14].map(x=>`<path d="M${x},-117 q2,-2.6 4,0" stroke="#B07D4F" stroke-width="1.3" fill="none"/>`).join('')}<circle cx="0" cy="-141" r="3.4" fill="${C.goldL}" ${SW(1.2)}/>`;
  else if(hat==='kalpak')s+=`<path d="M-19,-114 C-16,-134 -6,-144 0,-144 C6,-144 16,-134 19,-114 Z" fill="${hcol}" ${S2}/>
    <path d="M-7,-138 Q0,-128 7,-138" fill="none" stroke="${C.gold}" stroke-width="1.8"/>
    <path d="M-22,-110 L-19,-121 L-1,-119 L-1,-110 Z M22,-110 L19,-121 L1,-119 L1,-110 Z" fill="${C.ink}"/>`;
  else if(hat==='band')s+=`<path d="M-24,-112 Q0,-124 24,-112" fill="none" stroke="${C.ink}" stroke-width="7.5" stroke-linecap="round"/><path d="M-24,-112 Q0,-124 24,-112" fill="none" stroke="${hcol}" stroke-width="5" stroke-linecap="round"/>${horn(0,-119,.42,C.goldL,0)}`;
  else if(hat==='cap')s+=`<path d="M-24,-108 Q-24,-130 0,-131 Q24,-130 24,-108 Z" fill="${hcol}" ${S2}/><path d="M-4,-110 L36,-108 Q38,-104 32,-103 L-4,-104 Z" fill="${hcol}" ${S2}/>${horn(0,-120,.4,'#FFFDF6',0)}`;
  return back+s;
}

/* имена героев — менять только здесь */
const HERO_NAMES={g:{ru:'Аружан',kz:'Аружан'},b:{ru:'Ерасыл',kz:'Ерасыл'}};
/* утверждённый вариант 1 */
const ARU_BASE={girl:true,style:'dress',top:'#1F8A8A',trim:C.gold,under:'#FFFDF6',hair:'braids2',hat:'takiya',hatC:C.red,acc:['tumar','sholpy'],pose:'wave',expr:'grin'};
const ERA_BASE={style:'chapan',top:'#C0392B',trim:C.goldL,under:'#FFFDF6',bottom:'#3A2E4A',hair:'tuft',acc:['pouch','asyk'],pose:'stand',expr:'wink'};
const ARU=o=>child(Object.assign({},ARU_BASE,o||{})),ERA=o=>child(Object.assign({},ERA_BASE,o||{}));

/* AUL-BEGIN */
/* ================= аулы с задачами: «Правила» и «Простые маты» =================
   Доска и перетаскивание те же, что в задачах (boardSVG, pieceArt, enableDrag); ходы и правила даёт chess.js из vendor/.
   Данные аулов (сказка, объяснения, позиции FEN, решения) — в AULS ниже, проверены Stockfish. */
const AUL_LOCK=false; /* isPaid: когда подключится оплата, достаточно поставить true (карта и openLesson уже учитывают) */
const isLocked=l=>AUL_LOCK&&!!l.isPaid;
const AULS={};
let au=null;
const auDone=new Set();
const loadAu=()=>{auDone.clear();try{const a=JSON.parse(LS.getItem('tb-aul')||'[]');if(Array.isArray(a))a.forEach(x=>{if(typeof x==='string')auDone.add(x);});}catch(e){}};RELOAD.push(loadAu);loadAu();
const saveAu=()=>{touchStreak();try{LS.setItem('tb-aul',JSON.stringify([...auDone]));}catch(e){}};
const auData=()=>AULS[LESSONS[cur].id];
PIECE.rules={art:()=>`<rect x="-30" y="-92" width="60" height="84" rx="7" fill="${C.cream}" ${SW(4)}/><path d="M-18,-72 H18 M-18,-56 H18 M-18,-40 H18 M-18,-24 H4" stroke="${C.red}" stroke-width="5" stroke-linecap="round"/>`,k:1};
PIECE.mates={art:()=>person(as(WHITE,{kind:'khansha'})),k:1};
TEACH.push({real:{ru:'Особые правила',kz:'Ерекше ережелер'},goal:{ru:'Рокировка, взятие на проходе, превращение пешки, пат и мат. Каждое правило объясняется на доске и закрепляется задачами.',kz:'Рокировка, жолай жеу, пешканың айналуы, пат пен мат. Әр ереже тақтада түсіндіріліп, есептермен бекітіледі.'},
  phys:{ru:'Игра «Король прячется»: король делает два шага к ладье, ладья перепрыгивает через него. Потом повторяем с другой ладьёй.',kz:'«Патша тығылады» ойыны: патша тураға қарай екі қадам жасайды, тура оның үстінен өтеді. Содан кейін екінші турамен қайталаймыз.'}},
 {real:{ru:'Простые маты',kz:'Қарапайым маттар'},goal:{ru:'Мат ферзём, двумя ладьями («лесенка»), ладьёй и королём, мат по последней горизонтали и защита от него. Задачи идут от простых к сложным.',kz:'Уәзірмен, екі турамен («баспалдақ»), турамен және патшамен, соңғы қатардағы мат және одан қорғану. Есептер жеңілден қиынға қарай.'},
  phys:{ru:'Двое детей — две ладьи: идут «лесенкой», одна за другой, и оттесняют третьего, короля, к краю комнаты.',kz:'Екі бала — екі тура: «баспалдақпен» бірінен соң бірі жүріп, үшіншісін, патшаны, бөлменің шетіне қарай ығыстырады.'}});
Object.assign(T.ru,{auSteps:['Сказка','Объяснение','Задачи'],auTasksGo:'К задачам →',auTaskOf:(i,n)=>`Задача ${i}/${n}`,auCardOf:(i,n)=>`Правило ${i}/${n}`,
  auReply:'Чёрный король ответил. Теперь поставь мат!',auPromoQ:'Кем станет пешка?',auSolved:(a,b)=>`Решено ${a} из ${b}`,auAll:'Все задачи решены!',
  auStale:'Пат! Ходить некуда, но шаха нет: ничья.',auDoneOk:'Верно!',auCard:'Правило'});
Object.assign(T.kz,{auSteps:['Ертегі','Түсіндірме','Есептер'],auTasksGo:'Есептерге →',auTaskOf:(i,n)=>`Есеп ${i}/${n}`,auCardOf:(i,n)=>`Ереже ${i}/${n}`,
  auReply:'Қара патша жауап қайтарды. Енді мат қой!',auPromoQ:'Пешка кім болады?',auSolved:(a,b)=>`Шешілді: ${a}/${b}`,auAll:'Барлық есеп шешілді!',
  auStale:'Пат! Жүретін жер жоқ, бірақ шах жоқ: тең ойын.',auDoneOk:'Дұрыс!',auCard:'Ереже'});
const auSq=s=>sq(s);
const auPieces=ch=>{const p=[];ch.board().forEach((row,r)=>row.forEach((x,c)=>{if(x)p.push({t:x.type.toUpperCase(),w:x.color==='w',c,r});}));return p;};
const auRect=(cc,r,fill,stroke,cls)=>{const c=TB.s/8;return `<rect${cls?` class="${cls}"`:''} x="${TB.x+cc*c+2}" y="${TB.y+r*c+2}" width="${c-4}" height="${c-4}" fill="${fill}" stroke="${stroke}" stroke-width="3" rx="4"/>`;};
function auPaint(hl){
  const c=TB.s/8;if(!$('pcs'))return;
  $('hl').innerHTML=hl||'';
  $('pcs').innerHTML=(au.board?auBoardPcs():auPieces(au.ch)).sort((a,b)=>a.r-b.r).map(p=>pieceArt(p,c)).join('');
}
/* аул «Шахматная доска»: фигур на доске нет, кроме тех, что названы в самой задаче (pcs), а FEN нужен только chess.js */
function auBoardPcs(){const src=au.step===1?auData().cards[au.card]:au.step===2&&au.S?au.S.z:null;return src&&src.pcs?P_(src.pcs):[];}
function auStart(ti){
  const D=auData(),z=D.tasks[ti];
  au.ti=ti;au.ch=new window.Chess(z.fen);
  au.S={z,sel:null,done:false,msg:'',miss:0,hint:false,show:false,ph:0,fin:null,promo:null,pend:null,qok:false,found:[],bad:null};
}
function auSqName(s,x0,y0,c){const [a,b]=auSq(s);return `<text x="${TB.x+a*c+c/2}" y="${TB.y+b*c+c/2+c*.14}" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="${(c*.36).toFixed(1)}" fill="${C.ink}" stroke="#FFF8E8" stroke-width="3.5" paint-order="stroke" pointer-events="none">${s}</text>`;}
function auBoardDraw(){
  const S=au.S,z=S.z,c=TB.s/8;let h='';
  const R=(s,fill,stroke,cls)=>{const [a,b]=auSq(s);return auRect(a,b,fill,stroke,cls);};
  (z.hl||[]).forEach(s=>{h+=R(s,C.goldL+'99',C.red,'pulse');});
  S.found.forEach(s=>{h+=R(s,'#7FD6C999',C.teal);});
  if(S.bad)h+=R(S.bad,'#E0584A66',C.red);
  if(S.hint&&!S.done&&z.k==='tap'){const [a,b]=auSq(z.to);
    h+=`<rect x="${TB.x+a*c}" y="${TB.y}" width="${c}" height="${TB.s}" fill="${C.teal}" fill-opacity=".2"/><rect x="${TB.x}" y="${TB.y+b*c}" width="${TB.s}" height="${c}" fill="${C.teal}" fill-opacity=".2"/>`;}
  if(S.show&&!S.done)(z.k==='tap'?[z.to]:z.set.filter(x=>!S.found.includes(x))).forEach(x=>{h+=R(x,C.goldL+'73',C.red,'pulse');});
  if(S.done&&z.k==='tap')h+=R(z.to,'#7FD6C9AA',C.teal);
  if(S.done&&z.parcel){const [a,b]=auSq(z.to),x=TB.x+a*c+c/2,y=TB.y+b*c+c/2;
    h+=`<g pointer-events="none"><rect x="${x-c*.26}" y="${y-c*.2}" width="${c*.52}" height="${c*.4}" rx="4" fill="${C.goldL}" ${SW(2.4)}/><path d="M${x},${y-c*.2} v${c*.4} M${x-c*.26},${y} h${c*.52}" stroke="${C.red}" stroke-width="3.4"/></g>`;}
  auPaint(h);
}
function auBoardTap(c,r){
  const S=au.S,z=S.z;if(S.done)return;
  const s='abcdefgh'[c]+(8-r),T_=t();S.bad=null;
  if(z.k==='tap'){
    if(s===z.to){S.done=true;S.found=[];auDone.add(z.id);saveAu();step();S.msg=T_.auDoneOk;}
    else{S.miss++;S.bad=s;S.msg=T_.auSqWrong(s);auFill();auBoardDraw();auShake();return;}
  }else{
    if(S.found.includes(s))return;
    if(z.set.includes(s)){S.found.push(s);
      if(S.found.length===z.set.length){S.done=true;auDone.add(z.id);saveAu();step();S.msg=T_.auDoneOk;}
      else S.msg=T_.auFound(S.found.length,z.set.length);}
    else{S.miss++;S.bad=s;S.msg=T_.auSqNot(s);auFill();auBoardDraw();auShake();return;}
  }
  auFill();auBoardDraw();
  if(S.done){const [a,b]=auSq(z.k==='tap'?z.to:s),fx=$('fx2'),cc=TB.s/8;
    if(fx)fx.innerHTML=`<polygon class="burst" points="${starPts(TB.x+a*cc+cc/2,TB.y+b*cc+cc/2,cc*.4,cc*.18)}" fill="${C.goldL}" ${SW(2)}/>`;}
}
function auDraw(){
  if(au.step===1&&au.board){const k=auData().cards[au.card],c=TB.s/8;au.ch=new window.Chess(k.fen);
    let h=(k.hl2||[]).map(s=>{const [a,b]=auSq(s);return `<rect x="${TB.x+a*c}" y="${TB.y+b*c}" width="${c}" height="${c}" fill="${C.teal}" fill-opacity=".22"/>`;}).join('');
    h+=(k.hl||[]).map(s=>{const [a,b]=auSq(s);return auRect(a,b,C.goldL+'99',C.red,'pulse');}).join('');
    if(k.lab)h+=(k.hl||[]).map(s=>auSqName(s,0,0,c)).join('');
    auPaint(h);return;}
  if(au.step===2&&au.board){auBoardDraw();return;}
  if(au.step===1){const k=auData().cards[au.card];au.ch=new window.Chess(k.fen);auPaint((k.hl||[]).map(s=>{const [a,b]=auSq(s);return auRect(a,b,C.goldL+'66',C.red,'pulse');}).join(''));return;}
  if(au.step!==2)return;
  const S=au.S,z=S.z,c=TB.s/8;let h='';
  if(S.sel){const [a,b]=auSq(S.sel);h+=auRect(a,b,'#7FD6C966',C.teal);
    if(hints&&!S.done)au.ch.moves({square:S.sel,verbose:true}).forEach(m=>{const [x,y]=auSq(m.to);h+=dndRing(x,y,TB.x,TB.y,c,!!m.captured||m.flags.includes('e'));});}
  const okl=S.ph===0?z.ok:S.fin;
  if(S.hint&&!S.done&&okl){const [a,b]=auSq(okl[0].slice(0,2));h+=auRect(a,b,'none',C.goldL,'pulse');}
  if(S.show&&!S.done&&okl)[okl[0].slice(0,2),okl[0].slice(2,4)].forEach(s=>{const [a,b]=auSq(s);h+=auRect(a,b,C.goldL+'73',C.red,'pulse');});
  if(S.done&&au.ch.isCheckmate()){const k=au.ch.board().flat().find(x=>x&&x.type==='k'&&x.color===au.ch.turn());if(k){const [a,b]=auSq(k.square);h+=auRect(a,b,'#E0584A8C',C.red);}}
  auPaint(h);
}
function auShake(){const m=$('msg');if(m){m.classList.remove('shake');void m.offsetWidth;m.classList.add('shake');}}
function auSquare(c,r){
  if(au.step!==2)return;
  const S=au.S;
  if(au.board){if(S.z.k==='tap'||S.z.k==='all')auBoardTap(c,r);return;}
  if(S.done||S.z.k==='quiz'||S.promo||S.pend)return;
  const to='abcdefgh'[c]+(8-r),pc=au.ch.get(to);
  if(pc&&pc.color===au.ch.turn()){S.sel=to;S.msg='';auFill();auDraw();return;}
  if(!S.sel){S.msg=t().pick;auFill();auDraw();return;}
  const mv=au.ch.moves({square:S.sel,verbose:true}).filter(m=>m.to===to);
  if(!mv.length){S.miss++;S.msg=t().here;auFill();auDraw();auShake();return;}
  if(mv.length>1){S.promo={from:S.sel,to};S.msg='';auFill();auDraw();return;}
  auTry(mv[0]);
}
function auTry(mv){
  const S=au.S,z=S.z,u=mv.from+mv.to+(mv.promotion||''),okl=S.ph===0?z.ok:S.fin;
  S.sel=null;S.promo=null;
  if(!okl.includes(u)){S.miss++;S.msg=t().wrong;auFill();auDraw();auShake();return;}
  au.ch.move({from:mv.from,to:mv.to,promotion:mv.promotion});
  if(z.m2&&S.ph===0){
    const rp=z.m2[u];S.ph=1;S.fin=rp[1];S.pend=rp[0];S.msg=t().auReply;S.hint=false;S.show=false;S.miss=0;auFill();auDraw();
    if(RM)auReply();else timers.push(setTimeout(auReply,750));
    return;
  }
  auSolved(mv.to);
}
function auReply(){
  const S=au&&au.S;if(!S||!S.pend)return;
  const m=S.pend;S.pend=null;au.ch.move({from:m.slice(0,2),to:m.slice(2,4),promotion:m[4]});
  if($('hl')){auFill();auDraw();}
}
function auSolved(to){
  const S=au.S,z=S.z;
  S.done=true;auDone.add(z.id);saveAu();step();
  S.msg=au.ch.isCheckmate()?t().mate:au.ch.isStalemate()?t().auStale:t().auDoneOk;
  auFill();auDraw();
  const c=TB.s/8,[x,y]=auSq(to);const fx=$('fx2');
  if(fx)fx.innerHTML=`<polygon class="burst" points="${starPts(TB.x+x*c+c/2,TB.y+y*c+c/2,c*.4,c*.18)}" fill="${C.goldL}" ${SW(2)}/>`;
}
function auQuiz(i){
  const S=au.S,z=S.z;if(S.done)return;
  if(i===z.a){S.done=true;S.qok=true;auDone.add(z.id);saveAu();step();S.msg=t().auDoneOk;auFill();auDraw();}
  else{S.miss++;S.msg=t().wrong;auFill();auShake();}
}
function renderAul(){
  const T_=t();
  if(!window.Chess){
    app.innerHTML=`<div class="home paper"><p class="lead">${T_.plLoad}</p></div>`;
    window.addEventListener('chess-ready',()=>{if(view==='lesson')render();},{once:true});return;
  }
  const D=auData();
  if(!au||au.id!==LESSONS[cur].id){au={id:LESSONS[cur].id,step:0,card:0,ti:0,board:!!D.board};
    const first=D.tasks.findIndex(z=>!auDone.has(z.id));au.ti=first<0?0:first;}
  if(!au.S)auStart(au.ti);
  const sc=au.step===0?svg(homeChessSVG(),T_.mapTitle):boardSVG();
  app.innerHTML=`<div class="spread"><div class="scene" id="scene">${sc}</div><section class="page paper" id="lpage" aria-live="polite"></section></div>`;
  if(au.step>0){
    const svgEl=$('scene').querySelector('svg');
    enableDrag(svgEl,{
      pick:(c,r)=>{if(au.board||au.step!==2||au.S.done||au.S.z.k==='quiz'||au.S.promo||au.S.pend)return null;
        const sqn='abcdefgh'[c]+(8-r),pc=au.ch.get(sqn);
        return pc&&pc.color===au.ch.turn()?au.ch.moves({square:sqn,verbose:true}).map(m=>auSq(m.to)):null;},
      begin:(c,r)=>auSquare(c,r),
      el:(c,r)=>$('pcs').querySelector(`.pcg[data-c="${c}"][data-r="${r}"]`),
      click:(c,r)=>auSquare(c,r),
      reject:(c,r)=>auSquare(c,r),
      hl:(cc,rr)=>hints?dndRing(cc,rr,TB.x,TB.y,TB.s/8,false):''});
    svgEl.addEventListener('click',e=>{const cell=e.target.closest('.gc');if(cell)auSquare(+cell.dataset.c,+cell.dataset.r);});
  }
  if(au.S.pend)auReply();
  auFill();auDraw();
}
function auPromoHTML(){
  const T_=t();
  return `${T_.auPromoQ}<div class="opts" style="margin-top:8px">${PROMO.map(([k,n])=>`<button type="button" class="btn btn-sm" data-pk="${PROMO_T[k].toLowerCase()}">${n[L]}</button>`).join('')}</div>`;
}
function auFill(){
  const T_=t(),Ls=LESSONS[cur],D=auData(),n=LESSONS.length;
  const head=`<div class="head">${medal(cur+1)}<div class="meta">${T_.lessonOf(cur+1,n)}</div></div><h1>${Ls.name[L]}</h1>
   <ol class="steps">${T_.auSteps.map((x,i)=>`<li><button type="button" data-go="${i}" class="${i<au.step?'ok':''}" ${i===au.step?'aria-current="step"':''}><i>${i<au.step?'✓':i+1}</i>${x}</button></li>`).join('')}</ol>`;
  const pager=`<nav class="pager"><button type="button" class="btn" id="toMap">${T_.toMap}</button>${cur<n-1&&canOpen(cur+1)?`<button type="button" class="btn" id="nextL">${T_.next}</button>`:''}</nav>`;
  let body='';
  if(au.step===0){
    body=`<div class="who">${T_.says}</div><div class="tale">${D.tale[L].map(p=>`<p>${sqText(p)}</p>`).join('')}</div>
      <div class="row"><button type="button" class="btn btn-red" data-go="1">${T_.nextP}</button></div>`;
  }else if(au.step===1){
    const N=D.cards.length,k=D.cards[au.card],last=au.card===N-1;
    body=`<div class="meta" style="font-weight:800">${D.cardOf?D.cardOf[L](au.card+1,N):T_.auCardOf(au.card+1,N)}</div><h2 style="font-size:1.7rem">${k.t[L]}</h2>
      <div class="tale">${k.p[L].map(p=>`<p>${sqText(p)}</p>`).join('')}</div>
      ${last?`<div class="row"><button type="button" class="btn btn-red" data-go="2">${T_.auTasksGo}</button></div>`:''}
      <nav class="pager" style="margin-top:6px"><button type="button" class="btn" id="cPrev" ${au.card===0?'disabled':''}>${T_.prev}</button>
       <div class="dots">${D.cards.map((_,i)=>`<button type="button" class="dot" aria-label="${i+1}" ${i===au.card?'aria-current="true"':''} data-c="${i}"></button>`).join('')}</div>
       ${last?'':`<button type="button" class="btn btn-red" id="cNext">${T_.nextP}</button>`}</nav>`;
  }else{
    const S=au.S,z=S.z,N=D.tasks.length,done=D.tasks.filter(x=>auDone.has(x.id)).length,all=done===N;
    const okl=S.ph===0?z.ok:S.fin;
    const rows=`<div class="pzgroups">${D.groups.map(g=>`<div class="pzg"><b>${g.name[L]}</b><div class="row" style="gap:6px">${D.tasks.map((x,i)=>x.g!==g.id?'':`<button type="button" class="pzn lv${x.lv} ${i===au.ti?'on':''} ${auDone.has(x.id)?'ok':''}" data-t="${i}" aria-label="${i+1}. ${x.name[L]}" title="${T_.lvTag[x.lv]}">${i+1}</button>`).join('')}</div></div>`).join('')}<div class="pzlegend">${T_.lvTag.map((x,i)=>`<span><i class="lv${i}"></i>${x}</span>`).join('')}</div></div>`;
    const g=D.groups.find(x=>x.id===z.g);
    body=`<div class="meta" style="font-weight:800">${T_.auSolved(done,N)}</div>${rows}
      <div class="row" style="gap:10px"><span class="chip">${g.name[L]}</span><span class="chip">${T_.lvTag[z.lv]}</span><span class="chip">${T_.auTaskOf(au.ti+1,N)}</span></div>
      <h2 style="font-size:1.7rem">${au.ti+1}. ${z.name[L]}</h2>
      <div class="who">${T_.says}</div><div class="tale" style="font-size:1.12rem"><p>${sqText(z.say[L])}</p></div>
      ${z.k==='quiz'?`<div class="opts" id="qOpts">${z.opts[L].map((o,i)=>`<button type="button" class="btn${S.qok&&i===z.a?' ok':''}" data-q="${i}">${o}</button>`).join('')}</div>`:''}
      <div class="msg" id="msg">${S.promo?auPromoHTML():sqText(S.msg)}</div>
      ${S.done?`<p class="lead">${sqText(z.why[L])}</p>${feelHTML('done')}`:''}
      ${S.done&&all&&!isDone(cur)?`<div class="row"><b>${T_.auAll}</b><button type="button" class="btn btn-red" id="auTum">${T_.takeTumar} →</button></div>`:''}
      <div class="row">${z.k==='quiz'?'':`<button type="button" class="btn btn-sm" id="auHint">${IC_BULB} ${T_.hint}</button>`}<button type="button" class="btn btn-sm" id="auAgain">↺ ${T_.again}</button>
       ${S.miss>=2&&!S.done&&!S.show&&z.k!=='quiz'?`<button type="button" class="btn btn-sm btn-gold" id="auShow">${T_.showMove}</button>`:''}
       ${au.ti<N-1?`<button type="button" class="btn btn-red btn-sm" id="auNext">${T_.next}</button>`:''}
       ${z.k==='quiz'?'':`<button type="button" class="toggle" id="auHintT" aria-pressed="${hints}"><i></i>${T_.hints}</button>`}</div>`;
  }
  $('lpage').innerHTML=head+body+pager;
  const lp=$('lpage');
  lp.onclick=e=>{
    const b=e.target.closest('[data-go]');if(b){au.step=+b.dataset.go;renderAul();return;}
    const c=e.target.closest('[data-c]');if(c){au.card=+c.dataset.c;auFill();auDraw();return;}
    const tt=e.target.closest('[data-t]');if(tt){clearTimers();auStart(+tt.dataset.t);auFill();auDraw();return;}
    const q=e.target.closest('[data-q]');if(q){auQuiz(+q.dataset.q);return;}
    const pk=e.target.closest('[data-pk]');if(pk&&au.S.promo){const p=au.S.promo,mv=au.ch.moves({square:p.from,verbose:true}).find(m=>m.to===p.to&&m.promotion===pk.dataset.pk);if(mv)auTry(mv);}
  };
  $('toMap').onclick=()=>{view='map';render();};
  if($('nextL'))$('nextL').onclick=()=>openLesson(cur+1);
  if($('cPrev'))$('cPrev').onclick=()=>{au.card--;auFill();auDraw();};
  if($('cNext'))$('cNext').onclick=()=>{au.card++;auFill();auDraw();};
  if(au.step===2){
    const S=au.S,z=S.z;
    if($('auHint'))$('auHint').onclick=()=>{S.hint=true;if(au.board){S.msg=z.hint[L];auFill();auDraw();flashIn(S.msg);return;}const pc=au.ch.get((S.ph===0?z.ok:S.fin)[0].slice(0,2));S.msg=T_.hintTxt(PNAME[pc.type.toUpperCase()][L]);auFill();auDraw();};
    $('auAgain').onclick=()=>{clearTimers();auStart(au.ti);auFill();auDraw();};
    if($('auShow'))$('auShow').onclick=()=>{S.show=true;S.msg=au.board?T_.auShowSq:T_.showTxt;auFill();auDraw();};
    if($('auNext'))$('auNext').onclick=()=>{clearTimers();auStart(au.ti+1);auFill();auDraw();};
    if($('auTum'))$('auTum').onclick=()=>complete(cur);
    if($('auHintT'))$('auHintT').onclick=()=>{hints=!hints;try{localStorage.setItem('tb-hints',hints?'1':'0');}catch(e){}$('auHintT').setAttribute('aria-pressed',hints);auDraw();};
  }
}

/* данные аулов: позиции проверены Stockfish 19 (ходы, мат/пат, число решений) */
AULS.rules={tale:{"ru":["Два аула стоят друг напротив друга много лет, и у каждого есть старые обычаи. Их знают все, поэтому партии идут по порядку.","Один обычай про хана (король) и башню (ладья): когда в степи неспокойно, они ходят вместе, за один раз: хан прячется в укрытие, а башня встаёт рядом. Другой про сарбазов (пешки): если один проскочил мимо соседа, сосед может окликнуть его и остановить. Третий про край степи: кто дошёл до него, возвращается другим.","А ещё бывает тишина: хану идти некуда, но никто на него и не нападает. Тогда никто не побеждает. Сегодня Қобыланды расскажет про каждый обычай по очереди."],"kz":["Екі ауыл бір-біріне қарама-қарсы көп жылдан бері тұр, әрқайсысының өз ескі әдет-ғұрпы бар. Оларды бәрі біледі, сондықтан партия тәртіппен жүреді.","Бір әдет хан (патша) мен мұнара (тура) туралы: далада мазасыз болса, олар бірге, бір жүрісте жүреді: хан паналайды, ал мұнара қасына тұрады. Екіншісі сарбаздар (пешкалар) туралы: біреуі көршісінің жанынан өтіп кетсе, көрші оны тоқтата алады. Үшіншісі дала шеті туралы: оған жеткен басқа болып қайтады.","Тағы бір жағдай бар: хан жүретін жер таппайды, бірақ оған ешкім шабуыл жасамайды. Сонда ешкім жеңбейді. Бүгін Қобыланды әр әдетті кезекпен айтып береді."]},
 groups:[{"id":"castle","name":{"ru":"Рокировка","kz":"Рокировка"}},{"id":"no","name":{"ru":"Когда нельзя рокироваться","kz":"Рокировка болмайтын кез"}},{"id":"ep","name":{"ru":"Взятие на проходе","kz":"Жолай жеу"}},{"id":"promo","name":{"ru":"Превращение пешки","kz":"Пешканың айналуы"}},{"id":"stale","name":{"ru":"Пат и мат","kz":"Пат пен мат"}}],
 cards:[{"t":{"ru":"Короткая рокировка","kz":"Қысқа рокировка"},"p":{"ru":["Рокировка — особый ход: за один раз ходят и король, и ладья. Король сдвигается на две клетки в сторону ладьи, а ладья перепрыгивает через него и встаёт рядом.","Короткая рокировка идёт с ближней ладьёй: король с e1 на g1, ладья с h1 на f1."],"kz":["Рокировка — ерекше жүріс: бір жүрісте патша да, тура да жүреді. Патша тура жаққа екі шаршы жылжиды, ал тура оның үстінен өтіп, қасына тұрады.","Қысқа рокировка жақын турамен жасалады: патша e1-ден g1-ге, тура h1-ден f1-ге барады."]},"fen":"4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1","hl":["e1","g1","h1","f1"]},{"t":{"ru":"Длинная рокировка","kz":"Ұзын рокировка"},"p":{"ru":["Длинная рокировка идёт с дальней ладьёй: король с e1 на c1, ладья с a1 на d1.","Король всегда идёт ровно на две клетки, а ладья встаёт с другой стороны от него. Между ними должно быть пусто."],"kz":["Ұзын рокировка алыс турамен жасалады: патша e1-ден c1-ге, тура a1-ден d1-ге барады.","Патша әрқашан дәл екі шаршы жүреді, ал тура оның екінші жағына тұрады. Араларында ештеңе болмауы керек."]},"fen":"4k3/8/8/8/8/8/PPP5/R3K3 w Q - 0 1","hl":["e1","c1","a1","d1"]},{"t":{"ru":"Когда рокироваться нельзя","kz":"Рокировка жасауға болмайтын кез"},"p":{"ru":["Нельзя, если король или эта ладья уже ходили. Нельзя, если король под шахом. Нельзя, если по дороге король проходит через клетку под ударом или встаёт на неё. Нельзя, если между королём и ладьёй стоит другая фигура.","Можно, если нападают на саму ладью или на клетку, через которую проходит только ладья."],"kz":["Патша немесе сол тура бұрын жүрсе, болмайды. Патша шах астында тұрса, болмайды. Жолда патша соққы астындағы шаршыдан өтсе немесе соған тұрса, болмайды. Патша мен тураның арасында басқа фигура тұрса, болмайды.","Тураның өзіне немесе тек тура өтетін шаршыға шабуыл жасалса, болады."]},"fen":"5r2/4k3/8/8/8/8/8/R3K2R w KQ - 0 1","hl":["f1","g1"]},{"t":{"ru":"Взятие на проходе","kz":"Жолай жеу"},"p":{"ru":["Первым ходом пешка может пройти две клетки. Если при этом она проскочила клетку, которую бьёт пешка соседа, сосед может взять её так, будто та сделала один шаг.","Сделать это можно только сразу, на следующем ходу. Потом такая возможность пропадает."],"kz":["Бірінші жүрісте пешка екі шаршы жүре алады. Егер ол көрші пешка шабуылдайтын шаршыдан өтіп кетсе, көрші оны бір қадам ғана жүргендей етіп жей алады.","Мұны тек бірден, келесі жүрісте жасауға болады. Кейін мұндай мүмкіндік жоғалады."]},"fen":"4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1","hl":["e5","d5","d6"]},{"t":{"ru":"Превращение пешки","kz":"Пешканың айналуы"},"p":{"ru":["Пешка дошла до последней горизонтали? Теперь она становится ферзём, ладьёй, слоном или конём. Король и пешка остаться не могут.","Чаще всего выбирают ферзя. Но иногда другая фигура лучше: например, когда с ферзём получился бы пат."],"kz":["Пешка соңғы қатарға жетті ме? Енді ол уәзір, тура, піл немесе ат болады. Патша не пешка болып қала алмайды.","Көбіне уәзірді таңдайды. Бірақ кейде басқа фигура тиімдірек: мысалы, уәзірмен пат болатын болса."]},"fen":"8/4P3/8/8/8/8/k7/4K3 w - - 0 1","hl":["e7","e8"]},{"t":{"ru":"Пат","kz":"Пат"},"p":{"ru":["Если у чёрных нет ни одного хода, а их королю никто не угрожает, это пат. Партия заканчивается вничью.","Поэтому, когда у тебя много сил, смотри, чтобы чёрному королю оставался хотя бы один ход. Иначе победа превратится в ничью."],"kz":["Егер қаралардың бірде-бір жүрісі болмаса, ал олардың патшасына ешкім қауіп төндірмесе, бұл — пат. Партия тең аяқталады.","Сондықтан күшің көп болса, қара патшаға ең болмағанда бір жүріс қалуын қадағала. Әйтпесе жеңіс теңдікке айналады."]},"fen":"k7/8/1Q6/8/8/8/8/4K3 b - - 0 1","hl":["a8"]},{"t":{"ru":"Мат","kz":"Мат"},"p":{"ru":["Мат — это шах, от которого нельзя спастись: ни уйти, ни закрыться, ни съесть нападающего.","Кто поставил мат, тот выиграл партию."],"kz":["Мат — құтылуға болмайтын шах: кетуге де, жабылуға да, шабуылдаушыны жеуге де болмайды.","Мат қойған адам партияда жеңеді."]},"fen":"k7/1Q6/2K5/8/8/8/8/8 b - - 0 1","hl":["a8","b7"]}],
 tasks:[
  {"id":"r01","g":"castle","lv":0,"fen":"4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1","ok":["e1g1"],"name":{"ru":"Короткая рокировка","kz":"Қысқа рокировка"},"say":{"ru":"Король и ладья стоят на своих местах, между ними пусто. Сделай короткую рокировку: ходи королём на две клетки к ладье.","kz":"Патша мен тура өз орындарында, арасы бос. Қысқа рокировка жаса: патшамен тура жаққа екі шаршы жүр."},"why":{"ru":"Король ушёл на g1, а ладья сама встала на f1. За один ход король спрятался, а ладья вышла в бой.","kz":"Патша g1-ге барды, ал тура f1-ге өзі келіп тұрды. Бір жүрісте патша жасырынды, ал тура ұрысқа шықты."}},
  {"id":"r02","g":"castle","lv":0,"fen":"4k3/8/8/8/8/8/PPP5/R3K3 w Q - 0 1","ok":["e1c1"],"name":{"ru":"Длинная рокировка","kz":"Ұзын рокировка"},"say":{"ru":"Теперь с дальней ладьёй. Король идёт на две клетки влево, к ладье a1.","kz":"Енді алыс турамен. Патша сол жаққа, a1 турасына қарай екі шаршы жүреді."},"why":{"ru":"Король на c1, ладья на d1. Король всегда идёт на две клетки, а ладья встаёт с другой стороны от него.","kz":"Патша c1-де, тура d1-де. Патша әрқашан екі шаршы жүреді, ал тура оның екінші жағына тұрады."}},
  {"id":"r03","g":"castle","lv":1,"fen":"r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 6 5","ok":["e1g1"],"name":{"ru":"Рокировка в настоящей партии","kz":"Нағыз партиядағы рокировка"},"say":{"ru":"Как в настоящей партии: обе стороны вывели войско. Сделай короткую рокировку.","kz":"Нағыз партиядағыдай: екі жақ та әскерін шығарды. Қысқа рокировка жаса."},"why":{"ru":"Король спрятался за пешками, а ладья вышла на середину доски. Так обычно начинают партию.","kz":"Патша пешкалардың артына тығылды, ал тура тақтаның ортасына шықты. Партияны әдетте осылай бастайды."}},
  {"id":"r04","g":"castle","lv":1,"fen":"1r2k3/8/8/8/8/8/8/R3K2R w KQ - 0 1","ok":["e1c1"],"name":{"ru":"Ладья смотрит на b1","kz":"Тура b1-ге қарап тұр"},"say":{"ru":"Чёрная ладья бьёт клетку b1, но король через неё не пройдёт. Сделай длинную рокировку.","kz":"Қара тура b1 шаршысына шабуыл жасап тұр, бірақ патша ол арқылы өтпейді. Ұзын рокировка жаса."},"why":{"ru":"Король прошёл через d1 и встал на c1. Эти клетки безопасны. Клетка b1 короля не касается, поэтому рокировка разрешена.","kz":"Патша d1 арқылы өтіп, c1-ге тұрды. Бұл шаршылар қауіпсіз. b1 шаршысы патшаға қатысты емес, сондықтан рокировкаға болады."}},
  {"id":"r05","g":"no","lv":1,"fen":"4k3/4r3/8/8/8/8/8/R3K2R w KQ - 0 1","k":"quiz","a":1,"opts":{"ru":["Можно","Нельзя"],"kz":["Болады","Болмайды"]},"name":{"ru":"Шах королю","kz":"Патшаға шах"},"say":{"ru":"Чёрная ладья напала на короля: шах! Можно ли сейчас рокироваться?","kz":"Қара тура патшаға шабуыл жасады: шах! Қазір рокировка жасауға бола ма?"},"why":{"ru":"Нельзя. Король под шахом, а из-под шаха рокироваться нельзя. Сначала надо спасти короля.","kz":"Болмайды. Патша шах астында, ал шах кезінде рокировка жасауға болмайды. Алдымен патшаны құтқару керек."}},
  {"id":"r06","g":"no","lv":1,"fen":"5r2/4k3/8/8/8/8/8/R3K2R w KQ - 0 1","k":"quiz","a":1,"opts":{"ru":["Можно","Нельзя"],"kz":["Болады","Болмайды"]},"name":{"ru":"Клетка под ударом","kz":"Соққы астындағы шаршы"},"say":{"ru":"Чёрная ладья стоит на f8 и смотрит вниз по линии. Можно ли сделать короткую рокировку?","kz":"Қара тура f8-де тұрып, сызық бойымен төмен қарап тұр. Қысқа рокировка жасауға бола ма?"},"why":{"ru":"Нельзя. Ладья бьёт клетку f1, а королю по дороге надо пройти через неё. Через клетки под ударом король проходить не может.","kz":"Болмайды. Тура f1 шаршысына шабуыл жасап тұр, ал патшаға жолда сол арқылы өту керек. Патша соққы астындағы шаршылардан өте алмайды."}},
  {"id":"r07","g":"no","lv":2,"fen":"4k3/8/8/8/8/8/8/4K2R w - - 0 1","k":"quiz","a":1,"opts":{"ru":["Можно","Нельзя"],"kz":["Болады","Болмайды"]},"name":{"ru":"Ладья уже ходила","kz":"Тура бұрын жүрген"},"say":{"ru":"Ладья на h1 раньше ходила вперёд и вернулась обратно. Можно ли теперь рокироваться?","kz":"h1-дегі тура бұрын алға жүріп, кері оралған. Енді рокировка жасауға бола ма?"},"why":{"ru":"Нельзя. Если король или ладья хоть раз сходили с места, рокировка с этой ладьёй закрыта до конца партии.","kz":"Болмайды. Патша не тура бір рет орнынан қозғалса, сол турамен рокировка партия аяғына дейін жабылады."}},
  {"id":"r08","g":"no","lv":2,"fen":"4k3/8/8/8/8/8/8/R2QK3 w Q - 0 1","k":"quiz","a":1,"opts":{"ru":["Можно","Нельзя"],"kz":["Болады","Болмайды"]},"name":{"ru":"Между королём и ладьёй","kz":"Патша мен тураның арасында"},"say":{"ru":"Между королём и ладьёй стоит ферзь. Можно ли сделать длинную рокировку?","kz":"Патша мен тураның арасында уәзір тұр. Ұзын рокировка жасауға бола ма?"},"why":{"ru":"Нельзя. Между королём и ладьёй должно быть пусто. Сначала надо убрать ферзя.","kz":"Болмайды. Патша мен тураның арасы бос болуы керек. Алдымен уәзірді алып тастау керек."}},
  {"id":"r09","g":"ep","lv":0,"fen":"4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1","ok":["e5d6"],"name":{"ru":"Возьми на проходе","kz":"Жолай же"},"say":{"ru":"Чёрная пешка только что прыгнула через две клетки: с d7 на d5, и встала рядом с твоей. Возьми её на проходе.","kz":"Қара пешка енді ғана екі шаршы секірді: d7-ден d5-ке, сенің пешкаңның қасына тұрды. Оны жолай же."},"why":{"ru":"Твоя пешка встала на d6, как будто чёрная сделала один шаг. Чёрная пешка с d5 исчезла.","kz":"Сенің пешкаң d6-ға тұрды, қара пешка бір қадам ғана жүргендей. d5-тегі қара пешка жоғалды."}},
  {"id":"r10","g":"ep","lv":1,"fen":"4k3/8/8/2pP4/8/8/8/4K3 w - c6 0 1","ok":["d5c6"],"name":{"ru":"Прыжок с c7 на c5","kz":"c7-ден c5-ке секіріс"},"say":{"ru":"Чёрная пешка прыгнула с c7 на c5, а твоя пешка стоит на d5. Возьми её на проходе.","kz":"Қара пешка c7-ден c5-ке секірді, ал сенің пешкаң d5-те тұр. Оны жолай же."},"why":{"ru":"Пешка пошла наискосок на c6, а чёрная на c5 исчезла. Взять на проходе можно в любую сторону.","kz":"Пешка c6-ға қиғаш жүрді, c5-тегі қара пешка жоғалды. Жолай жеуді екі жаққа да жасауға болады."}},
  {"id":"r11","g":"ep","lv":2,"fen":"4k3/8/8/2pPp3/8/8/8/4K3 w - e6 0 1","ok":["d5e6"],"name":{"ru":"Два соседа","kz":"Екі көрші"},"say":{"ru":"У твоей пешки на d5 два соседа. Только что чёрные прыгнули пешкой с e7 на e5. Возьми на проходе того, кто прыгнул.","kz":"Сенің d5-тегі пешкаңның екі көршісі бар. Қаралар енді ғана e7-ден e5-ке пешкамен секірді. Секірген пешканы жолай же."},"why":{"ru":"Взять на проходе можно только того, кто прыгнул прямо сейчас. Пешка на c5 стояла давно, её так не взять.","kz":"Жолай жеуге тек дәл қазір секірген пешканы болады. c5-тегі пешка баяғыда тұр, оны олай жеуге болмайды."}},
  {"id":"r12","g":"ep","lv":2,"fen":"4k3/8/8/3pP3/8/8/8/4K3 w - - 0 1","k":"quiz","a":1,"opts":{"ru":["Можно","Нельзя"],"kz":["Болады","Болмайды"]},"name":{"ru":"Пешка стоит давно","kz":"Пешка баяғыдан тұр"},"say":{"ru":"Чёрная пешка на d5 пришла сюда одним шагом, ещё два хода назад. Можно ли взять её на проходе?","kz":"d5-тегі қара пешка осында бір қадаммен келген, екі жүріс бұрын. Оны жолай жеуге бола ма?"},"why":{"ru":"Нельзя. Взять на проходе можно только сразу после прыжка на две клетки, на следующем ходу.","kz":"Болмайды. Жолай жеуге тек екі шаршы секіргеннен кейін бірден, келесі жүрісте болады."}},
  {"id":"r13","g":"promo","lv":0,"fen":"8/4P3/8/8/8/8/k7/4K3 w - - 0 1","ok":["e7e8q"],"name":{"ru":"Стань ферзём","kz":"Уәзір бол"},"say":{"ru":"Твоя пешка стоит перед последней горизонталью. Сделай ход вперёд и выбери ферзя.","kz":"Сенің пешкаң соңғы қатардың алдында тұр. Алға жүріп, уәзірді таңда."},"why":{"ru":"Пешка превратилась в ферзя. Это самая сильная фигура.","kz":"Пешка уәзірге айналды. Бұл — ең күшті фигура."}},
  {"id":"r14","g":"promo","lv":1,"fen":"k7/2P5/1K6/8/8/8/8/8 w - - 0 1","ok":["c7c8q","c7c8r"],"name":{"ru":"Превращение с матом","kz":"Матпен айналу"},"say":{"ru":"Чёрный король в углу, а твоя пешка стоит перед последней горизонталью. Выбери фигуру, после которой будет мат.","kz":"Қара патша бұрышта, ал сенің пешкаң соңғы қатардың алдында тұр. Мат болатындай фигураны таңда."},"why":{"ru":"Мат ставят и ферзь, и ладья, поэтому подойдёт любая из них. Слон или конь здесь мат не поставили бы.","kz":"Мат қоюға уәзір да, тура да жарайды, сондықтан кез келгені болады. Піл мен ат мұнда мат қоя алмас еді."}},
  {"id":"r15","g":"promo","lv":2,"fen":"2r2k2/3P4/8/8/8/8/8/4K3 w - - 0 1","ok":["d7c8q"],"name":{"ru":"Съешь ладью и стань ферзём","kz":"Тураны же де, уәзір бол"},"say":{"ru":"Пешка может съесть чёрную ладью наискосок, на c8. Съешь её и выбери ферзя.","kz":"Пешка қара тураны қиғаш, c8-де жей алады. Оны же де, уәзірді таңда."},"why":{"ru":"Пешка съела ладью и сразу стала ферзём. Превратиться можно и со взятием.","kz":"Пешка тураны жеп, бірден уәзір болды. Жеп барып та айналуға болады."}},
  {"id":"r16","g":"stale","lv":0,"fen":"k7/8/1Q6/8/8/8/8/4K3 b - - 0 1","k":"quiz","a":1,"opts":{"ru":["Мат","Пат","Партия продолжается"],"kz":["Мат","Пат","Ойын жалғасады"]},"name":{"ru":"Мат или пат?","kz":"Мат па, пат па?"},"say":{"ru":"Чёрных ждёт ход, но их король заперт, и никто на него не нападает. Что на доске?","kz":"Қаралардың жүретін кезегі, бірақ олардың патшасы қамалған, ал оған ешкім шабуыл жасап тұрған жоқ. Тақтада не бар?"},"why":{"ru":"Это пат. Ходить некуда, а шаха нет. Партия заканчивается вничью.","kz":"Бұл — пат. Жүретін жер жоқ, ал шах жоқ. Партия тең аяқталады."}},
  {"id":"r17","g":"stale","lv":0,"fen":"k7/1Q6/2K5/8/8/8/8/8 b - - 0 1","k":"quiz","a":0,"opts":{"ru":["Мат","Пат","Партия продолжается"],"kz":["Мат","Пат","Ойын жалғасады"]},"name":{"ru":"Король под шахом","kz":"Патша шах астында"},"say":{"ru":"Ферзь стоит рядом с чёрным королём, и его защищает белый король. Что на доске?","kz":"Уәзір қара патшаның қасында тұр, оны ақ патша қорғап тұр. Тақтада не бар?"},"why":{"ru":"Это мат. Король под шахом, ферзя съесть нельзя, уйти некуда. Белые выиграли.","kz":"Бұл — мат. Патша шах астында, уәзірді жеуге болмайды, кететін жер жоқ. Ақтар жеңді."}},
  {"id":"r18","g":"stale","lv":1,"fen":"7k/8/5K2/8/8/8/8/6Q1 w - - 0 1","ok":["g1g7"],"name":{"ru":"Осторожно, пат!","kz":"Абай бол, пат!"},"say":{"ru":"Поставь мат одним ходом. Один из заманчивых ходов ферзя даст пат, и победа превратится в ничью.","kz":"Бір жүрісте мат қой. Уәзірдің бір қызықтырарлық жүрісі пат береді, сонда жеңіс теңдікке айналады."},"why":{"ru":"Ферзь на g7 ставит мат. А на g6 у чёрного короля не осталось бы ходов, но шаха не было бы. Это пат.","kz":"g7-дегі уәзір мат қояды. Ал g6-ға барса, қара патшаның жүрісі қалмас еді, бірақ шах болмас еді. Бұл — пат."}},
  {"id":"r19","g":"stale","lv":2,"fen":"k1K5/8/4R3/8/8/8/8/8 w - - 0 1","ok":["e6a6"],"name":{"ru":"Пат ждёт рядом","kz":"Пат жақын жерде"},"say":{"ru":"Чёрный король в углу. Ладья может поставить мат, а может случайно запереть короля без шаха. Найди мат.","kz":"Қара патша бұрышта. Тура мат қоя алады, не патшаны шахсыз қамап қоя алады. Матты тап."},"why":{"ru":"Ладья на a6 даёт шах по линии, и ходить некуда. Ход на e7 закрыл бы все клетки, но шаха бы не было: пат.","kz":"a6-дағы тура сызық бойымен шах береді, жүретін жер жоқ. e7-ге жүріс барлық шаршыны жабар еді, бірақ шах болмас еді: пат."}}]};
AULS.mates={tale:{"ru":["Вечером хан (король) чёрного аула остался без войска. Один, на краю степи. Белые не хотели его обижать, они хотели закончить партию.","Ханша (ферзь) шла к нему по прямой, как ветер. Две башни (ладьи) пошли лесенкой, одна за другой, и закрыли ему все дороги. Башня и хан стали с двух сторон, как стены двора.","Чёрный хан посмотрел по сторонам и понял, что идти некуда. В ауле это называют матом. Давай научимся ставить его сами."],"kz":["Кешке қарай қара ауылдың ханы (патшасы) әскерсіз қалды. Жалғыз, дала шетінде. Ақтар оны ренжіткісі келмеді, олар партияны аяқтағысы келді.","Ханым (уәзір) оған желдей түзу жүріп барды. Екі мұнара (тура) баспалдақпен, бірінен соң бірі жүріп, оның барлық жолын жапты. Мұнара мен хан екі жағынан қабырғадай тұрды.","Қара хан жан-жағына қарады да, жүретін жер жоқ екенін түсінді. Ауылда мұны мат дейді. Кел, оны өзіміз қоюды үйренейік."]},
 groups:[{"id":"q","name":{"ru":"Ферзь и король","kz":"Уәзір мен патша"}},{"id":"rr","name":{"ru":"Две ладьи: лесенка","kz":"Екі тура: баспалдақ"}},{"id":"r","name":{"ru":"Ладья и король","kz":"Тура мен патша"}},{"id":"back","name":{"ru":"Мат по последней горизонтали","kz":"Соңғы қатардағы мат"}}],
 cards:[{"t":{"ru":"Мат ферзём и королём","kz":"Уәзірмен және патшамен мат"},"p":{"ru":["Ферзь сильный, но один мат не поставит. Ему помогает свой король: он стоит рядом и защищает ферзя.","Тогда чёрный король не может её съесть, а все клетки вокруг него закрыты. Это и есть мат."],"kz":["Уәзір күшті, бірақ жалғыз мат қоя алмайды. Оған өз патшасы көмектеседі: ол қасында тұрып, уәзірді қорғайды.","Сонда қара патша оны жей алмайды, ал оның айналасындағы шаршылардың бәрі жабық. Мат осы."]},"fen":"7k/6Q1/5K2/8/8/8/8/8 b - - 0 1","hl":["g7","f6","h8"]},{"t":{"ru":"Две ладьи: лесенка","kz":"Екі тура: баспалдақ"},"p":{"ru":["Одна ладья закрывает королю всю горизонталь, другая встаёт на следующую и ставит мат. Ладьи идут одна за другой, как ступени лесенки.","Король не может ни пройти вперёд, ни съесть ладью: одна закрывает седьмую горизонталь, другая ставит шах по последней."],"kz":["Бір тура патшаға бүкіл қатарды жабады, екіншісі келесі қатарға тұрып, мат қояды. Туралар баспалдақтың сатысындай бірінен соң бірі жүреді.","Патша алға өте алмайды, тураны да жей алмайды: біреуі жетінші қатарды жауып тұр, екіншісі соңғы қатар бойымен шах қояды."]},"fen":"k5R1/4R3/8/8/8/8/8/2K5 b - - 0 1","hl":["e7","g8","a8"]},{"t":{"ru":"Мат ладьёй и королём","kz":"Турамен және патшамен мат"},"p":{"ru":["Ладье одной не справиться. Король должен подойти и встать напротив чёрного короля, через одну клетку.","Тогда чёрный король не может выйти вперёд, а ладья ставит мат по самому краю доски."],"kz":["Тураға жалғыз күші жетпейді. Патша барып, қара патшаның қарсысына, бір шаршы қалдырып тұруы керек.","Сонда қара патша алға шыға алмайды, ал тура тақтаның дәл шетінде мат қояды."]},"fen":"4k3/8/4K3/8/8/8/8/R7 w - - 0 1","hl":["e6","e8","a1"]},{"t":{"ru":"Мат по последней горизонтали","kz":"Соңғы қатардағы мат"},"p":{"ru":["Часто король сам запирает себя: он стоит на последней горизонтали, а перед ним его же пешки. Уйти вперёд королю некуда.","Тогда ладья или ферзь ставят шах по этой горизонтали, и это мат. Но то же самое могут сделать с твоим королём: заранее освободи ему клетку или закрой линию."],"kz":["Патша көбіне өзін-өзі қамап қояды: ол соңғы қатарда тұрады, ал алдында өз пешкалары. Алға жүруге жер жоқ.","Сонда тура немесе уәзір осы қатар бойымен шах береді, бұл — мат. Дәл солай сенің патшаңа да жасай алады: оған алдын ала шаршы босат не сызықты жап."]},"fen":"R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1","hl":["a8","g8","f7","g7","h7"]}],
 tasks:[
  {"id":"m01","g":"q","lv":0,"fen":"1k6/8/1K6/8/8/8/8/6Q1 w - - 0 1","ok":["g1g8"],"name":{"ru":"Ферзь по краю","kz":"Шеттегі уәзір"},"say":{"ru":"Чёрный король прижат к краю, а белый король стоит рядом. Поставь мат ферзём одним ходом.","kz":"Қара патша шетке тірелді, ал ақ патша қасында тұр. Уәзірмен бір жүрісте мат қой."},"why":{"ru":"Ферзь напал по последней горизонтали, а твой король закрыл клетки перед чёрным королём. Уйти ему некуда.","kz":"Уәзір соңғы қатар бойымен шабуыл жасады, ал сенің патшаң қара патшаның алдындағы шаршыларды жапты. Оның кететін жері жоқ."}},
  {"id":"m02","g":"q","lv":0,"fen":"3k4/8/4K3/8/1Q6/8/8/8 w - - 0 1","ok":["b4b8"],"name":{"ru":"Ферзь спешит на помощь","kz":"Уәзір көмекке асығады"},"say":{"ru":"Ферзь далеко, но по прямой он долетит до короля. Найди мат.","kz":"Уәзір алыста, бірақ түзу сызықпен патшаға жете алады. Матты тап."},"why":{"ru":"Ферзь напал по последней горизонтали, а твой король закрыл клетки перед чёрным королём. Уйти ему некуда.","kz":"Уәзір соңғы қатар бойымен шабуыл жасады, ал сенің патшаң қара патшаның алдындағы шаршыларды жапты. Оның кететін жері жоқ."}},
  {"id":"m03","g":"q","lv":0,"fen":"1k6/5Q2/2K5/8/8/8/8/8 w - - 0 1","ok":["f7b7"],"name":{"ru":"Ферзь вплотную","kz":"Уәзір тап жанында"},"say":{"ru":"Ферзь может встать вплотную к чёрному королю, если его защищает свой король. Где это место?","kz":"Уәзір өз патшасы қорғап тұрса, қара патшаның тап жанына тұра алады. Ол қай шаршы?"},"why":{"ru":"Ферзь напал на чёрного короля, а твой король защищает его. Чёрный король не может ни съесть ферзя, ни уйти.","kz":"Уәзір қара патшаға шабуыл жасады, ал сенің патшаң оны қорғап тұр. Қара патша уәзірді жей де, кете де алмайды."}},
  {"id":"m04","g":"q","lv":1,"fen":"8/5K1k/8/Q7/8/8/8/8 w - - 0 1","ok":["a5h5"],"name":{"ru":"Ферзь с другого края","kz":"Уәзір екінші шеттен"},"say":{"ru":"Ферзь стоит далеко слева, но одним ходом по линии он ставит мат.","kz":"Уәзір алыста сол жақта тұр, бірақ сызық бойымен бір жүрісте мат қоя алады."},"why":{"ru":"Ферзь напал по краю доски, а твой король закрыл чёрному королю все клетки рядом. Уйти ему некуда.","kz":"Уәзір тақта шетінен шабуыл жасады, ал сенің патшаң қара патшаның қасындағы барлық шаршыны жапты. Оның кететін жері жоқ."}},
  {"id":"m05","g":"q","lv":1,"fen":"8/3Q4/8/7k/5K2/8/8/8 w - - 0 1","ok":["d7h7"],"name":{"ru":"Король у стены","kz":"Қабырғадағы патша"},"say":{"ru":"Чёрный король стоит у правой стены. Ферзь должен закрыть ему последние дороги.","kz":"Қара патша оң жақ қабырғада тұр. Уәзір оның соңғы жолдарын жабуы керек."},"why":{"ru":"Ферзь напал по краю доски, а твой король закрыл чёрному королю все клетки рядом. Уйти ему некуда.","kz":"Уәзір тақта шетінен шабуыл жасады, ал сенің патшаң қара патшаның қасындағы барлық шаршыны жапты. Оның кететін жері жоқ."}},
  {"id":"m06","g":"q","lv":1,"fen":"4Q3/8/8/8/8/1K6/8/2k5 w - - 0 1","ok":["e8e1"],"name":{"ru":"Ферзь с дальнего конца","kz":"Уәзір алыс шеттен"},"say":{"ru":"Ферзь стоит на самой верхней горизонтали, а чёрный король внизу. Найди мат одним ходом.","kz":"Уәзір ең жоғарғы қатарда тұр, ал қара патша төменде. Матты бір жүрісте тап."},"why":{"ru":"Ферзь напал по нижней горизонтали, а твой король закрыл клетки b2 и c2. Чёрному королю некуда деться.","kz":"Уәзір төменгі қатар бойымен шабуыл жасады, ал сенің патшаң b2 және c2 шаршыларын жапты. Қара патшаға барар жер жоқ."}},
  {"id":"m07","g":"rr","lv":0,"fen":"1k6/4R3/8/8/8/8/8/2K3R1 w - - 0 1","ok":["g1g8"],"name":{"ru":"Лесенка: первая ступень","kz":"Баспалдақ: бірінші саты"},"say":{"ru":"Одна ладья уже закрыла королю седьмую горизонталь. Второй ладьёй поставь мат на последней.","kz":"Бір тура патшаға жетінші қатарды жауып қойды. Екінші турамен соңғы қатарда мат қой."},"why":{"ru":"Одна ладья закрыла королю седьмую горизонталь, а вторая напала по последней. Уйти ему некуда.","kz":"Бір тура патшаға жетінші қатарды жапты, ал екіншісі соңғы қатар бойымен шабуыл жасады. Оның кететін жері жоқ."}},
  {"id":"m08","g":"rr","lv":0,"fen":"k7/7R/8/5R2/8/8/8/1K6 w - - 0 1","ok":["f5f8"],"name":{"ru":"Лесенка у угла","kz":"Бұрыштағы баспалдақ"},"say":{"ru":"Чёрный король в углу. Верхняя ладья держит седьмую горизонталь. Какая ладья ставит мат?","kz":"Қара патша бұрышта. Жоғарғы тура жетінші қатарды ұстап тұр. Қай тура мат қояды?"},"why":{"ru":"Одна ладья закрыла королю седьмую горизонталь, а вторая напала по последней. Уйти ему некуда.","kz":"Бір тура патшаға жетінші қатарды жапты, ал екіншісі соңғы қатар бойымен шабуыл жасады. Оның кететін жері жоқ."}},
  {"id":"m09","g":"rr","lv":1,"fen":"3k4/5R2/8/8/8/R7/8/K7 w - - 0 1","ok":["a3a8"],"name":{"ru":"Лесенка издалека","kz":"Алыстан баспалдақ"},"say":{"ru":"Вторая ладья стоит далеко, но она тоже ходит по прямой. Поставь мат.","kz":"Екінші тура алыста тұр, бірақ ол да түзу жүреді. Мат қой."},"why":{"ru":"Одна ладья закрыла королю седьмую горизонталь, а вторая напала по последней. Уйти ему некуда.","kz":"Бір тура патшаға жетінші қатарды жапты, ал екіншісі соңғы қатар бойымен шабуыл жасады. Оның кететін жері жоқ."}},
  {"id":"m10","g":"rr","lv":1,"fen":"3k4/8/8/R7/4R3/8/8/7K w - - 0 1","ok":["a5a7"],"m2":{"a5a7":["d8c8",["e4e8"]]},"name":{"ru":"Лесенка в два хода","kz":"Екі жүрістегі баспалдақ"},"say":{"ru":"Поставь мат за два хода. Первой ладьёй закрой горизонталь, а второй закончи. Чёрный король ответит между ними.","kz":"Екі жүріспен мат қой. Бірінші турамен қатарды жап, екіншісімен аяқта. Қара патша араларында жауап береді."},"why":{"ru":"Первый ход закрыл королю дорогу. Что бы он ни ответил, следующим ходом будет мат.","kz":"Бірінші жүріс патшаның жолын жапты. Ол не жауап берсе де, келесі жүрісте мат болады."}},
  {"id":"m11","g":"rr","lv":2,"fen":"4k3/8/1R1R4/8/8/8/8/2K5 w - - 0 1","ok":["b6b7"],"m2":{"b6b7":["e8f8",["d6d8"]]},"name":{"ru":"Две ладьи рядом","kz":"Екі тура қатар"},"say":{"ru":"Обе ладьи стоят на одной линии. Какая из них должна подняться на седьмую горизонталь так, чтобы король её не съел?","kz":"Екі тура да бір сызықта тұр. Қайсысы жетінші қатарға көтерілуі керек, патша оны жемеуі үшін?"},"why":{"ru":"Первый ход закрыл королю дорогу. Что бы он ни ответил, следующим ходом будет мат.","kz":"Бірінші жүріс патшаның жолын жапты. Ол не жауап берсе де, келесі жүрісте мат болады."}},
  {"id":"m12","g":"rr","lv":2,"fen":"4k3/8/8/8/6R1/5R2/8/5K2 w - - 0 1","ok":["g4g7"],"m2":{"g4g7":["e8d8",["f3f8"]]},"name":{"ru":"Лесенка от своего короля","kz":"Өз патшасынан басталған баспалдақ"},"say":{"ru":"Ладьи стоят внизу. Выведи первую на седьмую горизонталь, чтобы вторая потом поставила мат.","kz":"Туралар төменде тұр. Бірінші тураны жетінші қатарға шығар, сонда екіншісі мат қояды."},"why":{"ru":"Первый ход закрыл королю дорогу. Что бы он ни ответил, следующим ходом будет мат.","kz":"Бірінші жүріс патшаның жолын жапты. Ол не жауап берсе де, келесі жүрісте мат болады."}},
  {"id":"m13","g":"r","lv":0,"fen":"4k3/8/4K3/8/8/8/8/R7 w - - 0 1","ok":["a1a8"],"name":{"ru":"Король напротив короля","kz":"Патша қарсы патшада"},"say":{"ru":"Твой король стоит напротив чёрного. Ладья поставит мат по верхней горизонтали.","kz":"Сенің патшаң қара патшаның қарсысында тұр. Тура жоғарғы қатарда мат қояды."},"why":{"ru":"Король стоит напротив чёрного короля и закрывает ему дорогу. Ладья напала по краю, и уйти чёрному королю некуда.","kz":"Патша қара патшаның қарсысында тұрып, оның жолын жауып тұр. Тура шетте шабуыл жасады, қара патшаның кететін жері жоқ."}},
  {"id":"m14","g":"r","lv":0,"fen":"k7/2K5/8/8/6R1/8/8/8 w - - 0 1","ok":["g4a4"],"name":{"ru":"Ладья на краю доски","kz":"Тақта шетіндегі тура"},"say":{"ru":"Чёрный король в углу, твой король стоит рядом. Ладья ставит мат по краю.","kz":"Қара патша бұрышта, сенің патшаң қасында тұр. Тура шетте мат қояды."},"why":{"ru":"Король стоит напротив чёрного короля и закрывает ему дорогу. Ладья напала по краю, и уйти чёрному королю некуда.","kz":"Патша қара патшаның қарсысында тұрып, оның жолын жауып тұр. Тура шетте шабуыл жасады, қара патшаның кететін жері жоқ."}},
  {"id":"m15","g":"r","lv":1,"fen":"8/5K1k/8/8/6R1/8/8/8 w - - 0 1","ok":["g4h4"],"name":{"ru":"Ладья у правой стены","kz":"Оң қабырғадағы тура"},"say":{"ru":"Чёрный король стоит у правой стены. Ладья должна занять эту линию.","kz":"Қара патша оң қабырғада тұр. Тура сол сызықты алуы керек."},"why":{"ru":"Король стоит напротив чёрного короля и закрывает ему дорогу. Ладья напала по краю, и уйти чёрному королю некуда.","kz":"Патша қара патшаның қарсысында тұрып, оның жолын жауып тұр. Тура шетте шабуыл жасады, қара патшаның кететін жері жоқ."}},
  {"id":"m16","g":"r","lv":1,"fen":"8/8/k1K5/8/8/6R1/8/8 w - - 0 1","ok":["g3a3"],"name":{"ru":"Ладья с другой стороны","kz":"Тура екінші жағынан"},"say":{"ru":"Чёрный король у левой стены, а твой король стоит через линию. Ладья на другом конце доски.","kz":"Қара патша сол қабырғада, ал сенің патшаң бір сызық аралықта тұр. Тура тақтаның екінші шетінде."},"why":{"ru":"Король стоит напротив чёрного короля и закрывает ему дорогу. Ладья напала по краю, и уйти чёрному королю некуда.","kz":"Патша қара патшаның қарсысында тұрып, оның жолын жауып тұр. Тура шетте шабуыл жасады, қара патшаның кететін жері жоқ."}},
  {"id":"m17","g":"r","lv":1,"fen":"7k/8/6K1/8/8/8/3R4/8 w - - 0 1","ok":["d2d8"],"name":{"ru":"Ладья по верхней горизонтали","kz":"Жоғарғы қатардағы тура"},"say":{"ru":"Чёрный король в верхнем углу. Ладья может перекрыть всю верхнюю горизонталь сразу.","kz":"Қара патша жоғарғы бұрышта. Тура жоғарғы қатарды түгел жауып тастай алады."},"why":{"ru":"Король стоит напротив чёрного короля и закрывает ему дорогу. Ладья напала по краю, и уйти чёрному королю некуда.","kz":"Патша қара патшаның қарсысында тұрып, оның жолын жауып тұр. Тура шетте шабуыл жасады, қара патшаның кететін жері жоқ."}},
  {"id":"m18","g":"r","lv":2,"fen":"1R6/8/8/8/8/5K2/8/5k2 w - - 0 1","ok":["b8b1"],"name":{"ru":"Ладья с края на край","kz":"Шеттен шетке тура"},"say":{"ru":"Чёрный король внизу, а твой король стоит напротив него. Ладья на верхней горизонтали.","kz":"Қара патша төменде, ал сенің патшаң оның қарсысында тұр. Тура жоғарғы қатарда тұр."},"why":{"ru":"Король стоит напротив чёрного короля и закрывает ему дорогу. Ладья напала по краю, и уйти чёрному королю некуда.","kz":"Патша қара патшаның қарсысында тұрып, оның жолын жауып тұр. Тура шетте шабуыл жасады, қара патшаның кететін жері жоқ."}},
  {"id":"m19","g":"back","lv":0,"fen":"6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1","ok":["a1a8"],"name":{"ru":"Король за своими пешками","kz":"Патша өз пешкаларының артында"},"say":{"ru":"Чёрный король спрятался за своими пешками и сам закрыл себе дорогу. Поставь мат ладьёй по последней горизонтали.","kz":"Қара патша өз пешкаларының артына тығылып, жолын өзі жауып алды. Турамен соңғы қатарда мат қой."},"why":{"ru":"Король заперт своими пешками, и ладья (или ферзь) напала на него по последней горизонтали. Закрыться и уйти нельзя.","kz":"Патша өз пешкаларымен қамалды, ал тура (не уәзір) оған соңғы қатар бойымен шабуыл жасады. Жабылуға да, кетуге де болмайды."}},
  {"id":"m20","g":"back","lv":0,"fen":"6k1/5ppp/8/8/8/8/6PP/3R1K2 w - - 0 1","ok":["d1d8"],"name":{"ru":"Ладья по линии d","kz":"d сызығындағы тура"},"say":{"ru":"Ладья стоит на открытой линии. Одним ходом выведи её на последнюю горизонталь.","kz":"Тура ашық сызықта тұр. Бір жүрісте оны соңғы қатарға шығар."},"why":{"ru":"Король заперт своими пешками, и ладья (или ферзь) напала на него по последней горизонтали. Закрыться и уйти нельзя.","kz":"Патша өз пешкаларымен қамалды, ал тура (не уәзір) оған соңғы қатар бойымен шабуыл жасады. Жабылуға да, кетуге де болмайды."}},
  {"id":"m21","g":"back","lv":1,"fen":"6k1/5ppp/8/8/8/8/5PPP/4Q1K1 w - - 0 1","ok":["e1e8"],"name":{"ru":"Ферзь на последней горизонтали","kz":"Уәзір соңғы қатарда"},"say":{"ru":"Ферзь тоже ставит такой мат. Найди ход по открытой линии.","kz":"Уәзір да осындай мат қояды. Ашық сызық бойымен жүрісті тап."},"why":{"ru":"Король заперт своими пешками, и ладья (или ферзь) напала на него по последней горизонтали. Закрыться и уйти нельзя.","kz":"Патша өз пешкаларымен қамалды, ал тура (не уәзір) оған соңғы қатар бойымен шабуыл жасады. Жабылуға да, кетуге де болмайды."}},
  {"id":"m22","g":"back","lv":1,"fen":"1k6/ppp5/8/8/8/8/8/K2R4 w - - 0 1","ok":["d1d8"],"name":{"ru":"Король с другой стороны","kz":"Патша екінші жақта"},"say":{"ru":"Чёрный король прикрыт тремя пешками с другого края доски. Мат тот же.","kz":"Қара патшаны тақтаның екінші шетінде үш пешка жауып тұр. Мат сол."},"why":{"ru":"Король заперт своими пешками, и ладья (или ферзь) напала на него по последней горизонтали. Закрыться и уйти нельзя.","kz":"Патша өз пешкаларымен қамалды, ал тура (не уәзір) оған соңғы қатар бойымен шабуыл жасады. Жабылуға да, кетуге де болмайды."}},
  {"id":"m23","g":"back","lv":2,"fen":"3r2k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1","ok":["d1d8"],"name":{"ru":"Съесть и поставить мат","kz":"Жеп, мат қою"},"say":{"ru":"Чёрная ладья стоит на той же линии. Можно ли съесть её так, чтобы это был мат?","kz":"Қара тура сол сызықта тұр. Оны жеп, мат қоюға бола ма?"},"why":{"ru":"Король заперт своими пешками, и ладья (или ферзь) напала на него по последней горизонтали. Закрыться и уйти нельзя.","kz":"Патша өз пешкаларымен қамалды, ал тура (не уәзір) оған соңғы қатар бойымен шабуыл жасады. Жабылуға да, кетуге де болмайды."}},
  {"id":"m24","g":"back","lv":2,"fen":"r5k1/5ppp/8/8/8/8/5PPP/Q5K1 w - - 0 1","ok":["a1a8"],"name":{"ru":"Ферзь съедает ладью","kz":"Уәзір тураны жейді"},"say":{"ru":"Чёрная ладья стоит в углу. Ферзь может съесть её, и королю некуда деться. Найди ход.","kz":"Қара тура бұрышта тұр. Уәзір оны жей алады, ал патшаға барар жер жоқ. Жүрісті тап."},"why":{"ru":"Король заперт своими пешками, и ладья (или ферзь) напала на него по последней горизонтали. Закрыться и уйти нельзя.","kz":"Патша өз пешкаларымен қамалды, ал тура (не уәзір) оған соңғы қатар бойымен шабуыл жасады. Жабылуға да, кетуге де болмайды."}},
  {"id":"m25","g":"back","lv":1,"fen":"4r1k1/5ppp/8/8/8/5PBP/5PPP/6K1 w - - 0 1","ok":["g1f1","g3e5"],"name":{"ru":"Угроза твоему королю","kz":"Патшаңа төнген қауіп"},"say":{"ru":"Теперь чёрные хотят поставить мат тебе: ладья с e8 пойдёт на e1. Свои пешки заперли короля. Найди ход, после которого мата не будет.","kz":"Енді қаралар саған мат қойғысы келеді: e8-дегі тура e1-ге барады. Өз пешкаларың патшаны қамап қойды. Мат болмайтындай жүріс тап."},"why":{"ru":"Слон встал на линию e и закрыл дорогу ладье. Уйти королём на f1 тоже помогало: ладья на e1 попала бы под короля. Любой другой ход оставлял мат.","kz":"Піл e сызығына тұрып, тураның жолын жапты. Патшамен f1-ге кету де көмектесті: e1-ге барған тура патшаның соққысына түсер еді. Басқа кез келген жүріс матты қалдырды."}},
  {"id":"m26","g":"back","lv":2,"fen":"3q2k1/5ppp/8/8/5N2/5PPP/5PPP/6K1 w - - 0 1","ok":["f4d3","f4d5"],"name":{"ru":"Ферзь целится в d1","kz":"Уәзір d1-ге көздеп тұр"},"say":{"ru":"Чёрный ферзь на d8 хочет пойти на d1 и поставить мат. Король заперт своими пешками. Найди ход, после которого мата не будет.","kz":"d8-дегі қара уәзір d1-ге барып, мат қойғысы келеді. Патша өз пешкаларымен қамалған. Мат болмайтындай жүріс тап."},"why":{"ru":"Конь прыгнул на линию d и закрыл дорогу ферзю. Любой другой ход оставлял мат на d1.","kz":"Ат d сызығына секіріп, уәзірдің жолын жапты. Басқа кез келген жүріс d1-дегі матты қалдырды."}}]};
/* ---- аул «Шахматная доска»: объяснения и игровые задачи без chess.js (FEN — только заглушка с двумя королями) ---- */
PIECE.board={art:()=>{let g='';for(let r=0;r<4;r++)for(let c=0;c<4;c++)g+=`<rect x="${-36+c*18}" y="${-76+r*18}" width="18" height="18" fill="${(r+c)%2?'#B8783E':'#F1DDAF'}"/>`;
  return `<rect x="-40" y="-80" width="80" height="84" rx="5" fill="${C.wood}" ${SW(2.5)}/>${g}<rect x="-36" y="-76" width="72" height="72" fill="none" ${SW(2)}/><rect x="0" y="-40" width="18" height="18" fill="${C.goldL}" ${SW(1.6)}/>`;},k:1};
Object.assign(T.ru,{auSqWrong:s=>`Это клетка ${s}. Нужна другая. Попробуй ещё раз.`,auSqNot:s=>`Клетка ${s} не подходит. Ищем дальше.`,auFound:(a,b)=>`Найдено ${a} из ${b}`,
  auShowSq:'Смотри: нужные клетки подсвечены. Нажми на них.',gatedL:'закрыт',gatedMsg:'Сначала пройди предыдущий аул.'});
Object.assign(T.kz,{auSqWrong:s=>`Бұл ${s} шаршысы. Басқасы керек. Тағы бір рет байқап көр.`,auSqNot:s=>`${s} шаршысы келмейді. Әрі қарай іздейміз.`,auFound:(a,b)=>`Табылды: ${a}/${b}`,
  auShowSq:'Қарашы: керек шаршылар белгіленді. Соларды бас.',gatedL:'жабық',gatedMsg:'Алдымен алдыңғы ауылды өт.'});
{
const FEN='4k3/8/8/8/8/8/8/4K3 w - - 0 1';
const Q=(ru,kz)=>({ru,kz});
const row=n=>'abcdefgh'.split('').map(f=>f+n), col=f=>[1,2,3,4,5,6,7,8].map(n=>f+n);
const O=a=>({ru:a,kz:a});
const COLOR={ru:['Светлая','Тёмная'],kz:['Ашық','Қою']};
AULS.board={
 board:true,
 cardOf:{ru:(i,n)=>`Объяснение ${i} из ${n}`,kz:(i,n)=>`Түсіндірме ${i}/${n}`},
 tale:{ru:['Тайбурыл привёз Қобыланды к большой клетчатой доске. Это шахматная доска. На ней мы играем.',
           'На доске живут 64 клетки. Они стоят рядами, как маленькие домики. Одни светлые, другие тёмные.',
           'У каждой клетки есть своё имя, как у людей в ауле. Тайбурыл знает их все. Хочешь узнать, как они называются?'],
       kz:['Тайбурыл Қобыландыны үлкен шаршылы тақтаға алып келді. Бұл — шахмат тақтасы. Біз осында ойнаймыз.',
           'Тақтада 64 шаршы тұр. Олар қатар-қатар, кішкентай үйшіктер сияқты. Біреулері ашық, біреулері қою.',
           'Әр шаршының өз аты бар, ауылдағы адамдар сияқты. Тайбурыл олардың бәрін біледі. Аттарын білгің келе ме?']},
 groups:[{id:'find',name:Q('Найди клетку','Шаршыны тап')},{id:'guide',name:Q('Посылка Тайбурыла','Тайбурылдың сәлемдемесі')},{id:'all',name:Q('Найди все клетки','Барлық шаршыны тап')},
         {id:'color',name:Q('Цвет клетки','Шаршының түсі')},{id:'name',name:Q('Как называется клетка','Шаршының аты қалай')}],
 cards:[
  {t:Q('64 клетки','64 шаршы'),fen:FEN,
   p:{ru:['Шахматная доска — это квадрат. В нём восемь рядов.','В каждом ряду по восемь клеток. Всего получается 64 клетки.'],
      kz:['Шахмат тақтасы — шаршы. Онда сегіз қатар бар.','Әр қатарда сегізден шаршы. Барлығы 64 шаршы болады.']}},
  {t:Q('Светлые и тёмные','Ашық және қою'),fen:FEN,hl:['a1','b1'],lab:true,
   p:{ru:['Клетки идут по очереди: тёмная, светлая, тёмная, светлая.','Рядом со светлой клеткой всегда стоит тёмная. Посмотри на a1 и b1.'],
      kz:['Шаршылар кезекпен тұрады: қою, ашық, қою, ашық.','Ашық шаршының қасында әрқашан қою шаршы тұрады. a1 мен b1-ге қарашы.']}},
  {t:Q('Как поставить доску','Тақтаны қалай қою'),fen:FEN,hl:['h1'],lab:true,
   p:{ru:['Доску ставят так, чтобы справа внизу была светлая клетка. Это клетка h1.','Запомни: «светлая справа». Если справа тёмная, доску нужно повернуть.'],
      kz:['Тақтаны оң жақ төменгі бұрышта ашық шаршы болатындай етіп қояды. Бұл — h1 шаршысы.','Есіңде болсын: «ашық шаршы оң жақта». Оң жақта қою шаршы болса, тақтаны бұру керек.']}},
  {t:Q('Горизонтали: цифры','Қатарлар: сандар'),fen:FEN,hl:row(3),
   p:{ru:['Ряд слева направо называется горизонталь. Горизонталей восемь.','Их считают цифрами от 1 до 8, снизу вверх. Здесь подсвечена горизонталь 3.'],
      kz:['Солдан оңға қарай тұрған қатарды қатар (горизонталь) дейді. Қатар сегіз.','Оларды 1-ден 8-ге дейінгі сандармен санайды, төменнен жоғары қарай. Мұнда 3-қатар белгіленген.']}},
  {t:Q('Вертикали: буквы','Тік сызықтар: әріптер'),fen:FEN,hl:col('e'),
   p:{ru:['Ряд снизу вверх называется вертикаль. Вертикалей тоже восемь.','Их называют буквами от a до h, слева направо. Здесь подсвечена вертикаль e.'],
      kz:['Төменнен жоғары қарай тұрған қатарды тік сызық (вертикаль) дейді. Тік сызық та сегіз.','Оларды a-дан h-қа дейінгі әріптермен атайды, солдан оңға қарай. Мұнда e сызығы белгіленген.']}},
  {t:Q('Диагонали','Қиғаш сызықтар'),fen:FEN,hl:['a1','b2','c3','d4','e5','f6','g7','h8'],
   p:{ru:['Есть ещё диагонали. Они идут наискосок и проходят через клетки одного цвета.','Самая длинная диагональ идёт от a1 до h8.'],
      kz:['Қиғаш сызықтар да бар. Олар қиғаш жүріп, бір түсті шаршылардан өтеді.','Ең ұзын қиғаш сызық a1-ден h8-ге дейін барады.']}},
  {t:Q('У клетки есть имя','Шаршының аты бар'),fen:FEN,hl:['e4'],hl2:[...col('e'),...row(4)],lab:true,
   p:{ru:['Имя клетки — это буква и цифра. Сначала буква, потом цифра.','Клетка e4 стоит там, где встретились вертикаль e и горизонталь 4.'],
      kz:['Шаршының аты — әріп пен сан. Алдымен әріп, сосын сан.','e4 шаршысы e тік сызығы мен 4-қатар түйіскен жерде тұр.']}},
  {t:Q('Центр доски','Тақта ортасы'),fen:FEN,hl:['d4','d5','e4','e5'],lab:true,
   p:{ru:['Посередине доски четыре клетки: d4, d5, e4 и e5. Это центр.','Из центра фигуры видят всю доску. Поэтому его любят занимать.'],
      kz:['Тақтаның ортасында төрт шаршы бар: d4, d5, e4 және e5. Бұл — орталық.','Орталықтан фигуралар бүкіл тақтаны көреді. Сондықтан оны алуды жақсы көреді.']}}
 ],
 tasks:[
  {id:'b01',g:'find',lv:0,k:'tap',to:'e4',fen:FEN,name:Q('Клетка e4','e4 шаршысы'),
   say:Q('Нажми на клетку e4.','e4 шаршысын бас.'),
   hint:Q('Буква e — это вертикаль, цифра 4 — горизонталь. Клетка стоит там, где они встречаются.','e әрпі — тік сызық, 4 саны — қатар. Шаршы олар түйіскен жерде тұр.'),
   why:Q('Верно! e4 — это вертикаль e и горизонталь 4.','Дұрыс! e4 — e тік сызығы мен 4-қатар.')},
  {id:'b02',g:'find',lv:0,k:'tap',to:'a1',fen:FEN,name:Q('Клетка a1','a1 шаршысы'),
   say:Q('Нажми на клетку a1.','a1 шаршысын бас.'),
   hint:Q('Буква a — первая вертикаль слева. Цифра 1 — самая нижняя горизонталь.','a әрпі — солдағы бірінші тік сызық. 1 саны — ең төменгі қатар.'),
   why:Q('Верно! a1 — левый нижний угол доски.','Дұрыс! a1 — тақтаның сол жақ төменгі бұрышы.')},
  {id:'b03',g:'find',lv:1,k:'tap',to:'h8',fen:FEN,name:Q('Клетка h8','h8 шаршысы'),
   say:Q('Теперь нажми на клетку h8.','Енді h8 шаршысын бас.'),
   hint:Q('Буква h — последняя вертикаль справа. Цифра 8 — самая верхняя горизонталь.','h әрпі — оң жақтағы соңғы тік сызық. 8 саны — ең жоғарғы қатар.'),
   why:Q('Верно! h8 — правый верхний угол.','Дұрыс! h8 — оң жақ жоғарғы бұрыш.')},
  {id:'b04',g:'find',lv:1,k:'tap',to:'d5',fen:FEN,name:Q('Клетка в центре','Ортадағы шаршы'),
   say:Q('Найди одну из центральных клеток: d5.','Орталық шаршылардың бірін тап: d5.'),
   hint:Q('Буква d — четвёртая вертикаль слева. Цифра 5 — пятая горизонталь снизу.','d әрпі — солдан төртінші тік сызық. 5 саны — төменнен бесінші қатар.'),
   why:Q('Верно! d5 — одна из четырёх клеток центра.','Дұрыс! d5 — орталықтағы төрт шаршының бірі.')},
  {id:'b05',g:'guide',lv:0,k:'tap',to:'c6',parcel:true,fen:FEN,name:Q('Посылка на c6','c6-ға сәлемдеме'),
   say:Q('Тайбурыл просит отвезти посылку на клетку c6. Нажми на неё.','Тайбурыл сәлемдемені c6 шаршысына апаруды сұрап тұр. Соны бас.'),
   hint:Q('Буква c — третья вертикаль слева. Цифра 6 — шестая горизонталь снизу.','c әрпі — солдан үшінші тік сызық. 6 саны — төменнен алтыншы қатар.'),
   why:Q('Посылка доставлена! Тайбурыл говорит «рахмет».','Сәлемдеме жеткізілді! Тайбурыл «рахмет» дейді.')},
  {id:'b06',g:'guide',lv:1,k:'tap',to:'f2',parcel:true,fen:FEN,name:Q('Посылка на f2','f2-ге сәлемдеме'),
   say:Q('Теперь посылка для клетки f2. Тайбурыл ждёт.','Енді f2 шаршысына сәлемдеме бар. Тайбурыл күтіп тұр.'),
   hint:Q('Буква f — шестая вертикаль слева. Цифра 2 — вторая горизонталь снизу.','f әрпі — солдан алтыншы тік сызық. 2 саны — төменнен екінші қатар.'),
   why:Q('Доставлено! f2 — вертикаль f и горизонталь 2.','Жеткізілді! f2 — f тік сызығы мен 2-қатар.')},
  {id:'b07',g:'guide',lv:2,k:'tap',to:'g7',parcel:true,fen:FEN,name:Q('Посылка на g7','g7-ге сәлемдеме'),
   say:Q('Последняя посылка едет на клетку g7. Найдёшь её?','Соңғы сәлемдеме g7 шаршысына барады. Табасың ба?'),
   hint:Q('Буква g — седьмая вертикаль слева. Цифра 7 — седьмая горизонталь снизу.','g әрпі — солдан жетінші тік сызық. 7 саны — төменнен жетінші қатар.'),
   why:Q('Доставлено! Тайбурыл доволен.','Жеткізілді! Тайбурыл риза.')},
  {id:'b08',g:'all',lv:1,k:'all',set:row(3),fen:FEN,name:Q('Горизонталь 3','3-қатар'),
   say:Q('Найди все клетки горизонтали 3. Их восемь.','3-қатардың барлық шаршысын тап. Олар сегіз.'),
   hint:Q('Горизонталь идёт слева направо. Цифра у всех клеток одна и та же: 3.','Қатар солдан оңға қарай барады. Барлық шаршыда сан бірдей: 3.'),
   why:Q('Все восемь клеток найдены! У них у всех цифра 3: a3, b3, c3, d3, e3, f3, g3, h3.','Сегіз шаршының бәрі табылды! Бәрінде 3 саны бар: a3, b3, c3, d3, e3, f3, g3, h3.')},
  {id:'b09',g:'all',lv:1,k:'all',set:col('c'),fen:FEN,name:Q('Вертикаль c','c тік сызығы'),
   say:Q('Найди все клетки вертикали c.','c тік сызығының барлық шаршысын тап.'),
   hint:Q('Вертикаль идёт снизу вверх. Буква у всех клеток одна и та же: c.','Тік сызық төменнен жоғары қарай барады. Барлық шаршыда әріп бірдей: c.'),
   why:Q('Верно! У всех этих клеток буква c: от c1 до c8.','Дұрыс! Бұл шаршылардың бәрінде c әрпі бар: c1-ден c8-ге дейін.')},
  {id:'b10',g:'all',lv:2,k:'all',set:['b1','d1','f1','h1'],fen:FEN,name:Q('Светлые клетки горизонтали 1','1-қатардағы ашық шаршылар'),
   say:Q('Найди все светлые клетки самой нижней горизонтали.','Ең төменгі қатардағы барлық ашық шаршыны тап.'),
   hint:Q('Нижняя горизонталь — это цифра 1. Клетки в ней идут: тёмная, светлая, тёмная, светлая.','Төменгі қатар — 1 саны. Ондағы шаршылар: қою, ашық, қою, ашық.'),
   why:Q('Четыре светлые клетки: b1, d1, f1 и h1. Тёмная a1 стоит в начале.','Төрт ашық шаршы: b1, d1, f1 және h1. Қою a1 басында тұр.')},
  {id:'b11',g:'all',lv:2,k:'all',set:['a1','b2','c3','d4','e5','f6','g7','h8'],fen:FEN,name:Q('Длинная диагональ','Ұзын қиғаш сызық'),
   say:Q('Найди все клетки диагонали от a1 до h8.','a1-ден h8-ге дейінгі қиғаш сызықтың барлық шаршысын тап.'),
   hint:Q('Начни с угла a1 и иди наискосок вправо и вверх: b2, c3 и дальше.','a1 бұрышынан бастап, қиғаш оңға және жоғары қарай жүр: b2, c3 және әрі қарай.'),
   why:Q('Верно! У каждой клетки диагонали буква и цифра идут по порядку: a1, b2, c3…','Дұрыс! Қиғаш сызықтың әр шаршысында әріп пен сан бірінен соң бірі келеді: a1, b2, c3…')},
  {id:'b12',g:'color',lv:0,k:'quiz',hl:['a1'],fen:FEN,a:1,opts:COLOR,name:Q('Цвет клетки a1','a1 шаршысының түсі'),
   say:Q('Какого цвета клетка a1?','a1 шаршысы қандай түсті?'),
   why:Q('a1 тёмная. Левый нижний угол всегда тёмный.','a1 — қою. Сол жақ төменгі бұрыш әрқашан қою болады.')},
  {id:'b13',g:'color',lv:0,k:'quiz',hl:['h1'],fen:FEN,a:0,opts:COLOR,name:Q('Цвет клетки h1','h1 шаршысының түсі'),
   say:Q('А какого цвета клетка h1?','Ал h1 шаршысы қандай түсті?'),
   why:Q('h1 светлая. Помнишь? Светлая клетка стоит справа внизу.','h1 — ашық. Есіңде ме? Ашық шаршы оң жақ төменде тұрады.')},
  {id:'b14',g:'color',lv:1,k:'quiz',hl:['d4'],fen:FEN,a:1,opts:COLOR,name:Q('Цвет клетки d4','d4 шаршысының түсі'),
   say:Q('Какого цвета клетка d4?','d4 шаршысы қандай түсті?'),
   why:Q('d4 тёмная. Клетки идут по очереди, поэтому рядом e4 светлая.','d4 — қою. Шаршылар кезекпен тұрады, сондықтан қасындағы e4 — ашық.')},
  {id:'b15',g:'name',lv:0,k:'quiz',hl:['e4'],fen:FEN,a:0,opts:O(['e4','d4','e5']),name:Q('Как называется клетка','Шаршының аты қалай'),
   say:Q('Как называется подсвеченная клетка?','Белгіленген шаршының аты қалай?'),
   why:Q('Верно, это e4: вертикаль e и горизонталь 4.','Дұрыс, бұл e4: e тік сызығы мен 4-қатар.')},
  {id:'b16',g:'name',lv:1,k:'quiz',hl:['g1'],fen:FEN,a:2,opts:O(['a7','g8','g1']),name:Q('Нижний ряд','Төменгі қатар'),
   say:Q('Как называется подсвеченная клетка?','Белгіленген шаршының аты қалай?'),
   why:Q('Верно, это g1: седьмая вертикаль и самая нижняя горизонталь.','Дұрыс, бұл g1: жетінші тік сызық және ең төменгі қатар.')},
  {id:'b17',g:'name',lv:1,k:'quiz',hl:['b6'],fen:FEN,a:1,opts:O(['6b','b6','b5']),name:Q('Сначала буква','Алдымен әріп'),
   say:Q('Как правильно назвать подсвеченную клетку?','Белгіленген шаршыны қалай дұрыс атайды?'),
   why:Q('Верно, это b6. Сначала буква, потом цифра.','Дұрыс, бұл b6. Алдымен әріп, сосын сан.')},
  {id:'b18',g:'name',lv:2,k:'quiz',hl:['h3'],fen:FEN,a:1,opts:O(['c8','h3','h8']),name:Q('Клетка у правого края','Оң жақ шеттегі шаршы'),
   say:Q('Как называется подсвеченная клетка?','Белгіленген шаршының аты қалай?'),
   why:Q('Верно, это h3: последняя вертикаль и третья горизонталь.','Дұрыс, бұл h3: соңғы тік сызық және үшінші қатар.')},
  {id:'b19',g:'name',lv:2,k:'quiz',hl:['e1'],pcs:'wke1',fen:FEN,a:0,opts:O(['e1','e8','d1']),name:Q('Где стоит король','Патша қайда тұр'),
   say:Q('Король стоит на подсвеченной клетке. Как она называется?','Патша белгіленген шаршыда тұр. Оның аты қалай?'),
   why:Q('Верно, король стоит на e1. Так начинается партия.','Дұрыс, патша e1-де тұр. Партия осылай басталады.')}
 ]
};
}
/* AUL-END */
/* ================= wiring ================= */
function setLang(l){L=l;try{localStorage.setItem('tb-lang',l);}catch(e){}
  if(view==='lesson'&&G_&&LESSONS[cur].kind!=='story'&&!AULS[LESSONS[cur].id]){const keep={pos:G_.pos,stars:G_.stars,over:G_.over,foes:G_.foes,enemyOn:G_.enemyOn,blocked:G_.blocked,promoted:G_.promoted,qok:G_.qok,promoKind:G_.promoKind,promoting:G_.promoting};render();Object.assign(G_,keep);redrawBoard();fillPage();if(G_.promoting&&!G_.promoted&&G_.over)showPromo();}
  
  else render();}
/* ================= Игра 1 на 1 на одном устройстве (#play), правила — chess.js из vendor/ ================= */
Object.assign(T.ru,{navPlay:'Игра',plT:'Игра',plLead:'Партия вдвоём на одном устройстве. Ходят по очереди, первыми белые.',
  plTurnW:'Ходят белые',plTurnB:'Ходят чёрные',plCheck:'Шах!',plMateW:'Мат! Победили белые',plMateB:'Мат! Победили чёрные',
  plStale:'Пат — ничья',plDraw:'Ничья',plNew:'Новая партия',plUndo:'Отменить ход',plFlip:'Развернуть доску',
  plEndT:'Партия окончена',plWhoW:'Белые',plWhoB:'Чёрные',plSteps:'Каждому +1 шаг на Пути батыра',plLoad:'Загрузка…',plClose:'Закрыть',
  plHelp:'Нажми на фигуру, потом на клетку, куда она идёт.'});
Object.assign(T.kz,{navPlay:'Ойын',plT:'Ойын',plLead:'Бір құрылғыда екі адам ойнайды. Кезекпен жүреді, алдымен ақтар.',
  plTurnW:'Ақтар жүреді',plTurnB:'Қаралар жүреді',plCheck:'Шах!',plMateW:'Мат! Ақтар жеңді',plMateB:'Мат! Қаралар жеңді',
  plStale:'Пат — тең ойын',plDraw:'Тең ойын',plNew:'Жаңа партия',plUndo:'Жүрісті қайтару',plFlip:'Тақтаны аудару',
  plEndT:'Партия аяқталды',plWhoW:'Ақтар',plWhoB:'Қаралар',plSteps:'Әрқайсысына Батыр жолында +1 қадам',plLoad:'Жүктелуде…',plClose:'Жабу',
  plHelp:'Фигураны бас, сосын ол баратын шаршыны бас.'});
ICONS.play=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 20h8 M9 20c0-3 1-4 1-6-2-1-3-3-3-5a5 5 0 0 1 10 0c0 2-1 4-3 5 0 2 1 3 1 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
Object.assign(T.ru,{plModeTwo:'Вдвоём',plModeBot:'С ботом',plPickT:'Выбери соперника',plColT:'Цвет фигур',plColW:'Белые',plColB:'Чёрные',plColAny:'Любой',
  plStart:'Начать',plWins:n=>`Побед: ${n}`,plThink:'Думает…',plYou:'Твой ход',plOpp:n=>`Соперник: ${n}`,plChange:'Сменить соперника',
  plBotFail:'Этот соперник не загрузился. Можно сыграть с Алдаром Көсе.',plToAldar:'Играть с Алдаром',plWin:'Победа!',plLoseT:'Проигрыш',plDrawT:'Ничья',plYouAre:c=>`Ты играешь ${c}`,
  plLvN:n=>`Бот · уровень ${n}`,plLvR:r=>`Рейтинг ≈${r}`,plBotFailPz:'Бот не загрузился. Можно сыграть с ботом уровня 1.',plToL1:'Играть с уровнем 1',
  plBotN:{aldar:'Алдар Көсе',ertostik:'Ер Төстік',kobylandy:'Қобыланды'},
  plBotD:{aldar:'Ходит как придётся. Самый лёгкий соперник.',ertostik:'Смотрит на пару ходов вперёд, но иногда ошибается.',kobylandy:'Играет по-настоящему. Самый сильный соперник.'},
  plYouW:'белыми',plYouB:'чёрными'});
Object.assign(T.ru,{tcT:'Контроль времени',tcNone:'Без часов',tcCustom:'Своё',tcMin:'Минуты',tcInc:'Добавка за ход, с',tcBad:'Минуты: от 1 до 180, добавка: от 0 до 60 секунд.',
  tcAria:(m,i)=>`${m} мин${i?` + ${i} с за ход`:''}`,clkW:'Белые',clkB:'Чёрные',clkPause:'Пауза',clkGo:'Продолжить',clkPaused:'Пауза. Часы остановлены.',
  plTimeW:'У белых кончилось время. Победили чёрные.',plTimeB:'У чёрных кончилось время. Победили белые.',
  plTimeWD:'У белых кончилось время, но у чёрных только король — ничья.',plTimeBD:'У чёрных кончилось время, но у белых только король — ничья.',
  rvRes:'Итог',rvClk:'На часах после хода'});
Object.assign(T.kz,{tcT:'Уақыт бақылауы',tcNone:'Сағатсыз',tcCustom:'Өз уақытым',tcMin:'Минут',tcInc:'Әр жүріске қосу, сек',tcBad:'Минут: 1-ден 180-ге дейін, қосу: 0-ден 60 секундқа дейін.',
  tcAria:(m,i)=>`${m} минут${i?` + әр жүріске ${i} секунд`:''}`,clkW:'Ақтар',clkB:'Қаралар',clkPause:'Үзіліс',clkGo:'Жалғастыру',clkPaused:'Үзіліс. Сағат тоқтап тұр.',
  plTimeW:'Ақтардың уақыты бітті. Қаралар жеңді.',plTimeB:'Қаралардың уақыты бітті. Ақтар жеңді.',
  plTimeWD:'Ақтардың уақыты бітті, бірақ қараларда тек патша қалды — тең ойын.',plTimeBD:'Қаралардың уақыты бітті, бірақ ақтарда тек патша қалды — тең ойын.',
  rvRes:'Нәтиже',rvClk:'Жүрістен кейін сағатта'});
Object.assign(T.kz,{plModeTwo:'Екі адам',plModeBot:'Ботпен',plPickT:'Қарсыласыңды таңда',plColT:'Фигура түсі',plColW:'Ақ',plColB:'Қара',plColAny:'Кез келген',
  plStart:'Бастау',plWins:n=>`Жеңіс: ${n}`,plThink:'Ойлануда…',plYou:'Сенің жүрісің',plOpp:n=>`Қарсылас: ${n}`,plChange:'Қарсыласты ауыстыру',
  plBotFail:'Бұл қарсылас жүктелмеді. Алдар Көсемен ойнауға болады.',plToAldar:'Алдармен ойнау',plWin:'Жеңіс!',plLoseT:'Жеңіліс',plDrawT:'Тең ойын',plYouAre:c=>`Сен ${c} ойнайсың`,
  plLvN:n=>`Бот · ${n}-деңгей`,plLvR:r=>`Рейтинг ≈${r}`,plBotFailPz:'Бот жүктелмеді. 1-деңгейдегі ботпен ойнауға болады.',plToL1:'1-деңгеймен ойнау',
  plBotN:{aldar:'Алдар Көсе',ertostik:'Ер Төстік',kobylandy:'Қобыланды'},
  plBotD:{aldar:'Қалай келсе, солай жүреді. Ең жеңіл қарсылас.',ertostik:'Бір-екі жүріс алға қарайды, бірақ кейде қателеседі.',kobylandy:'Шындап ойнайды. Ең күшті қарсылас.'},
  plYouW:'ақпен',plYouB:'қарамен'});
/* --- Stockfish: однопоточный lite WASM в Web Worker, грузится только когда нужен ер Төстік или Қобыланды --- */
const SF={w:null,ready:null,ls:new Set(),cur:null,stale:0};
/* основной движок: WASM (через sf-worker.js); если за 8 с не ответил uciok или упал — asm.js без WebAssembly из vendor/stockfish-asm/ */
function sfSpawn(url,ms){
  return new Promise((res,rej)=>{
    let w,done=false,to;
    try{w=new Worker(url);}catch(e){rej(e);return;}
    const fail=e=>{if(done)return;done=true;clearTimeout(to);try{w.terminate();}catch(_){}rej(e);};
    to=setTimeout(()=>fail(new Error('timeout')),ms);
    w.onerror=fail;
    w.onmessage=e=>{
      const l=typeof e.data==='string'?e.data:'';
      if(l==='uciok'){w.postMessage('isready');return;}
      if(l==='readyok'&&!done){done=true;clearTimeout(to);w.onerror=()=>{if(SF.w===w){SF.w=null;SF.ready=null;}};w.onmessage=ev=>{
        const t=typeof ev.data==='string'?ev.data:'';
        if(t.startsWith('bestmove')&&SF.stale>0){SF.stale--;return;}
        SF.ls.forEach(f=>f(t));
      };res(w);}
    };
    w.postMessage('uci');
  });
}
function sfLoad(){
  if(SF.ready)return SF.ready;
  const wasm='vendor/stockfish/sf-worker.js#'+encodeURIComponent(new URL('vendor/stockfish/stockfish-19-lite-single.wasm',location.href).href);
  SF.ready=sfSpawn(wasm,8000).then(w=>{SF.kind='wasm';return w;},()=>sfSpawn('vendor/stockfish-asm/stockfish.asm.js',30000).then(w=>{SF.kind='asm';return w;}))
    .then(w=>{SF.w=w;return w;});
  SF.ready.catch(()=>{SF.w=null;SF.ready=null;});
  return SF.ready;
}
function sfBest(fen,skill,go){
  return sfLoad().then(w=>new Promise(res=>{
    const f=l=>{if(l.startsWith('bestmove')){SF.ls.delete(f);SF.cur=null;res(l.split(' ')[1]);}};
    SF.ls.add(f);SF.cur=f;
    w.postMessage('setoption name Skill Level value '+skill);
    w.postMessage('position fen '+fen);
    w.postMessage(go);
  }));
}
function sfCancel(){if(SF.w&&SF.cur){SF.ls.delete(SF.cur);SF.cur=null;SF.stale++;SF.w.postMessage('stop');}}
const BOTS=['aldar','ertostik','kobylandy'];
/* трек «играющих»: нейтральные боты по силе (без сказочных персонажей), примерный рейтинг */
const BOTS_PZ=[['l1',400],['l2',800],['l3',1100],['l4',1400],['l5',1800]];
const pzOn=()=>track()==='puzzles';
const botIds=()=>pzOn()?BOTS_PZ.map(b=>b[0]):BOTS;
const curBot=()=>pzOn()?(BOTS_PZ.some(b=>b[0]===PLS.pzbot)?PLS.pzbot:'l3'):PLS.bot;
const botName=(T_,b)=>{const i=BOTS_PZ.findIndex(x=>x[0]===b);return i>=0?T_.plLvN(i+1):T_.plBotN[b];};
function botFig(id){
  if(id==='aldar')return `<svg viewBox="-46 -160 92 166" aria-hidden="true">${aldarFig()}</svg>`;
  if(id==='ertostik')return `<svg viewBox="-40 -172 100 178" aria-hidden="true">${ertFig()}</svg>`;
  return `<svg viewBox="-62 -128 124 132" aria-hidden="true">${horse(TAI,rider())}</svg>`;
}
let botWins={aldar:0,ertostik:0,kobylandy:0,l1:0,l2:0,l3:0,l4:0,l5:0};
const ALLBOTS=BOTS.concat(BOTS_PZ.map(b=>b[0]));
const loadBotWins=()=>{ALLBOTS.forEach(b=>{botWins[b]=0;});try{const o=JSON.parse(LS.getItem('tb-botwins')||'null');if(o)ALLBOTS.forEach(b=>{if(Number.isInteger(o[b])&&o[b]>0&&o[b]<100000)botWins[b]=o[b];});}catch(e){}};RELOAD.push(loadBotWins);loadBotWins();
const saveBotWins=()=>{try{LS.setItem('tb-botwins',JSON.stringify(botWins));}catch(e){}};
const pick=a=>a[Math.floor(Math.random()*a.length)];
const uciMove=u=>({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||undefined});
function plBotChoose(){
  const g=PL.g,moves=g.moves({verbose:true}),id=PL.bot;
  const rnd=()=>Promise.resolve(pick(moves));
  if(id==='aldar'){const caps=moves.filter(m=>m.captured);return Promise.resolve(caps.length&&Math.random()<.5?pick(caps):pick(moves));}
  if(id==='ertostik'){if(Math.random()<.25)return rnd();return sfBest(g.fen(),20,'go depth 2').then(uciMove);}
  if(id==='l1'){const caps=moves.filter(m=>m.captured);return Promise.resolve(caps.length&&Math.random()<.5?pick(caps):pick(moves));}
  if(id==='l2'){if(Math.random()<.5)return rnd();return sfBest(g.fen(),20,'go depth 1').then(uciMove);}
  if(id==='l3'){if(Math.random()<.25)return rnd();return sfBest(g.fen(),20,'go depth 2').then(uciMove);}
  if(id==='l5')return sfBest(g.fen(),10,'go movetime '+plBotMs(800)).then(uciMove);
  return sfBest(g.fen(),3,'go movetime '+plBotMs(600)).then(uciMove);
}
/* с часами бот думает не дольше 1/30 своего остатка: на 1+0 он не проигрывает по времени из-за пауз «для вида» */
function plBotMs(ms){const c=PL&&PL.clk;if(!c)return ms;return Math.max(30,Math.min(ms,Math.floor(TBClock.left(c,PL.me==='w'?'b':'w',performance.now())/30)));}
function plCancelBot(){if(PL){PL.req++;PL.thinking=false;}sfCancel();}
function plBotTurn(){
  const g=PL.g;
  if(PL.mode!=='bot'||PL.phase!=='play'||plOver()||g.turn()===PL.me||PL.clk&&PL.clk.paused)return;
  const id=++PL.req,t0=Date.now(),delay=plBotMs(600+Math.random()*400);
  PL.thinking=true;PL.botFail=false;plFill();
  const stale=()=>!PL||PL.req!==id;
  plBotChoose().then(m=>{
    setTimeout(()=>{if(stale()||view!=='play')return;PL.thinking=false;plMove(m);},Math.max(0,delay-(Date.now()-t0)));
  }).catch(()=>{if(stale())return;PL.thinking=false;PL.botFail=true;if(view==='play')plFill();});
}
/* --- игра --- */
const PLS={mode:'two',bot:'aldar',pzbot:'l3',col:'any',tc:'none',tcMin:10,tcInc:5};
/* контроль времени: tb-tc = {k:'none'|'1+0'|…|'c', m, i} (последний выбор, общий для «вдвоём» и «с ботом») */
const TC_KEYS=['none'].concat(TBClock.PRESETS.map(x=>x[0]),['c']);
const loadTc=()=>{try{const o=JSON.parse(localStorage.getItem('tb-tc')||'null');if(o&&TC_KEYS.includes(o.k)){const c=TBClock.custom(o.m,o.i);PLS.tc=o.k==='c'&&!c?'none':o.k;if(c){PLS.tcMin=c[0];PLS.tcInc=c[1];}}}catch(e){}};loadTc();
const saveTc=()=>{try{localStorage.setItem('tb-tc',JSON.stringify({k:PLS.tc,m:PLS.tcMin,i:PLS.tcInc}));}catch(e){}};
const plMkClock=()=>{const sp=TBClock.spec(PLS.tc,PLS.tcMin,PLS.tcInc);return sp?Object.assign(TBClock.create(sp[0],sp[1]),{key:sp[0]+'+'+sp[1]}):null;};
let PL=null;
function plNewGame(){
  const keep=PL;
  PL={g:new window.Chess(),sel:null,flip:keep?keep.flip:false,counted:false,promo:null,last:null,over:false,res:null,
    mode:PLS.mode,bot:curBot(),me:'w',phase:PLS.mode==='bot'?'setup':'play',thinking:false,botFail:false,req:keep?keep.req+1:0,clk:PLS.mode==='bot'?null:plMkClock()};
  plClockUI();
}
/* партия окончена: правила (мат, пат, ничья) или флажок */
const plOver=()=>!!PL&&(!!PL.res||PL.g.isGameOver());
const plSide=s=>s==='w'?'b':'w';
/* ---- часы: время только из performance.now(); requestAnimationFrame лишь перерисовывает цифры и ловит флажок ---- */
let plTickOn=false;
function plTick(){
  const c=PL&&PL.clk;
  if(!c||view!=='play'||!c.run||c.paused||PL.rev){plTickOn=false;plClockUI();return;}
  const f=TBClock.check(c,performance.now());
  if(f){plTickOn=false;plFlag(f);return;}
  plClockUI();requestAnimationFrame(plTick);
}
function plTickGo(){if(!plTickOn&&PL&&PL.clk&&PL.clk.run&&!PL.clk.paused){plTickOn=true;requestAnimationFrame(plTick);}}
function plClockUI(){
  const sc=$('scene'),c=PL&&PL.clk,show=!!(c&&view==='play'&&!PL.rev&&PL.phase==='play');
  if(!sc)return;
  sc.classList.toggle('has-clk',show);
  ['clkTop','clkBot'].forEach((id,i)=>{
    const el=$(id);if(!el)return;
    el.hidden=!show;if(!show)return;
    const side=(i===0)!==PL.flip?'b':'w',ms=TBClock.left(c,side,performance.now()),T_=t();
    const on=c.run===side&&!c.paused&&!PL.res,lo=TBClock.low(ms),txt=TBClock.fmt(ms);
    if(el.dataset.side!==side){el.dataset.side=side;el.querySelector('.clk-n').textContent=side==='w'?T_.clkW:T_.clkB;}
    const tt=el.querySelector('.clk-t');if(tt.textContent!==txt)tt.textContent=txt;
    el.classList.toggle('on',on);el.classList.toggle('low',lo);el.classList.toggle('out',ms<=0);el.classList.toggle('paused',!!c.paused);
  });
}
/* флажок упал: итог по правилу недостатка материала (у соперника только король — ничья) */
function plFlag(side){
  if(!PL||PL.res)return;
  PL.res=Object.assign({by:'time'},TBClock.timeResult(side,PL.g.board()));
  plCancelBot();PL.sel=null;PL.promo=null;
  if(view!=='play')return;
  plFill();plDraw();plClockUI();
  if(!PL.over){PL.over=true;setTimeout(plEnd,RM?50:400);}
}
/* бот: часы встают, когда вкладка скрыта или открыт другой раздел (иначе бот «думает» дольше реального времени);
   вдвоём часы идут всегда, для перерыва есть кнопка «Пауза» */
function plAutoPause(hide){
  const c=PL&&PL.clk;if(!c||PL.mode!=='bot'||PL.res)return;
  if(hide){if(c.run&&!c.paused){TBClock.pause(c,performance.now());c.auto=true;plCancelBot();}}
  else if(c.auto&&c.paused){c.auto=false;TBClock.resume(c,performance.now());plTickGo();plBotTurn();}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)plAutoPause(true);else if(view==='play')plAutoPause(false);});
window.TBPlay={debug:()=>PL&&{mode:PL.mode,phase:PL.phase,me:PL.me,turn:PL.g.turn(),fen:PL.g.fen(),hist:PL.g.history(),res:PL.res,over:plOver(),
  clk:PL.clk&&{run:PL.clk.run,paused:PL.clk.paused,flag:PL.clk.flag,key:PL.clk.key,w:TBClock.left(PL.clk,'w',performance.now()),b:TBClock.left(PL.clk,'b',performance.now()),log:PL.clk.log.slice()},
  rev:PL.rev&&{phase:PL.rev.phase,mode:PL.rev.mode}},
  /* только для тестов: поставить позицию в текущую партию (часы не трогаются) */
  load(fen){if(!PL)return;PL.g=new window.Chess(fen);PL.last=null;PL.sel=null;plFill();plDraw();}};
function plStartBot(){
  plCancelBot();
  PL.me=PLS.col==='w'?'w':PLS.col==='b'?'b':pick(['w','b']);
  const req=PL.req;
  PL={g:new window.Chess(),sel:null,flip:PL.me==='b',counted:false,promo:null,last:null,over:false,res:null,
    mode:'bot',bot:curBot(),me:PL.me,phase:'play',thinking:false,botFail:false,req:req+1,clk:plMkClock()};
  plFill();plDraw();plClockUI();plBotTurn();
}
function plPos(c,r){return PL.flip?[7-c,7-r]:[c,r];}
function renderPlay(){
  const T_=t();
  const clk=i=>`<div class="clk" id="${i}" hidden role="timer" aria-live="off"><span class="clk-n"></span><b class="clk-t"></b></div>`;
  app.innerHTML=`<div class="spread"><div class="scene" id="scene">${clk('clkTop')}${boardSVG('<g id="evb" pointer-events="none"></g>')}${clk('clkBot')}</div>
   <section class="page paper" aria-live="polite" id="tpage"></section></div>`;
  enableDrag($('scene').querySelector('svg'),{
    pick:(c,r)=>{
      if(!window.Chess||!PL||PL.rev||PL.promo||PL.phase!=='play'&&PL.mode==='bot')return null;
      if(PL.mode==='bot'&&(PL.thinking||PL.g.turn()!==PL.me))return null;
      const g=PL.g;if(plOver()||PL.clk&&PL.clk.paused)return null;
      const [cc,rr]=plPos(c,r),p=g.get('abcdefgh'[cc]+(8-rr));
      return p&&p.color===g.turn()?g.moves({square:'abcdefgh'[cc]+(8-rr),verbose:true}).map(m=>{const [mc,mr]=sq(m.to);return plPos(mc,mr);}):null;
    },
    begin:(c,r)=>plClick({target:$('scene').querySelector(`.gc[data-c="${c}"][data-r="${r}"]`)}),
    el:(c,r)=>$('pcs').querySelector(`.pcg[data-c="${c}"][data-r="${r}"]`),
    click:(c,r)=>plClick({target:$('scene').querySelector(`.gc[data-c="${c}"][data-r="${r}"]`)})});
  $('scene').querySelector('svg').addEventListener('click',plClick);
  if(!window.Chess){
    $('tpage').innerHTML=`<h1>${T_.plT}</h1><p class="lead">${T_.plLoad}</p>`;
    window.addEventListener('chess-ready',()=>{if(view==='play')renderPlay();},{once:true});
    return;
  }
  if(!PL)plNewGame();
  if(PL.rev&&PL.rev.phase==='run'&&!PL.rev.live){revCancel();PL.rev=null;}
  PL.thinking=false;
  plFill();plDraw();plClockUI();
  if(PL.clk&&PL.clk.flag&&!PL.res)plFlag(PL.clk.flag);
  plAutoPause(false);plTickGo();
  plBotTurn();
}
function plStatus(){
  const T_=t(),g=PL.g;
  if(PL.res&&PL.res.by==='time'){const w=PL.res.loser==='w';return {txt:PL.res.draw?(w?T_.plTimeWD:T_.plTimeBD):(w?T_.plTimeW:T_.plTimeB),end:PL.res.draw?'draw':'time'};}
  if(g.isCheckmate())return {txt:g.turn()==='w'?T_.plMateB:T_.plMateW,end:'mate'};
  if(g.isStalemate())return {txt:T_.plStale,end:'draw'};
  if(g.isDraw())return {txt:T_.plDraw,end:'draw'};
  let turn=g.turn()==='w'?T_.plTurnW:T_.plTurnB;
  if(PL.mode==='bot')turn=PL.thinking?T_.plThink:T_.plYou;
  if(PL.clk&&PL.clk.paused&&!PL.clk.auto)return {txt:T_.clkPaused,end:null};
  return {txt:g.inCheck()?`${T_.plCheck} ${turn}`:turn,end:null};
}
function plFill(){
  if(PL.rev){revFill();return;}
  const T_=t(),st=plStatus(),bot=PL.mode==='bot';
  const tcSel=`<h2 class="tc-h" style="font-size:1.2rem;margin:8px 0 2px">${T_.tcT}</h2>
     <div class="opts tcopts" role="group" aria-label="${T_.tcT}">${TC_KEYS.map(k=>{const sp=TBClock.spec(k,PLS.tcMin,PLS.tcInc);
       return `<button type="button" class="btn btn-sm" data-tc="${k}" aria-pressed="${PLS.tc===k}"${sp&&k!=='c'?` aria-label="${T_.tcAria(sp[0],sp[1])}"`:''}>${k==='none'?T_.tcNone:k==='c'?T_.tcCustom:k}</button>`;}).join('')}</div>
     ${PLS.tc==='c'?`<div class="tccust"><label>${T_.tcMin}<input type="number" id="tcMin" min="1" max="${TBClock.MIN_MAX}" step="1" inputmode="numeric" value="${PLS.tcMin}"></label><label>${T_.tcInc}<input type="number" id="tcInc" min="0" max="${TBClock.INC_MAX}" step="1" inputmode="numeric" value="${PLS.tcInc}"></label></div><p class="note tc-bad" id="tcBad" hidden>${T_.tcBad}</p>`:''}`;
  const modes=`<div class="tabs" role="tablist" style="border:0;padding:0">${[['two',T_.plModeTwo],['bot',T_.plModeBot]].map(([k,l])=>`<button type="button" data-pm="${k}" ${PLS.mode===k?'aria-current="true"':''}>${l}</button>`).join('')}</div>`;
  let body;
  if(bot&&PL.phase==='setup'){
    body=`<h2 style="font-size:1.4rem;margin:4px 0">${T_.plPickT}</h2>
     <div class="botlist">${pzOn()?BOTS_PZ.map(([b,r],i)=>`<button type="button" class="botcard botlv" data-b="${b}" aria-pressed="${curBot()===b}"><span><b>${T_.plLvN(i+1)}</b><small>${T_.plLvR(r)}</small><em>${T_.plWins(botWins[b])}</em></span></button>`).join(''):BOTS.map(b=>`<button type="button" class="botcard" data-b="${b}" aria-pressed="${PLS.bot===b}">${botFig(b)}<span><b>${T_.plBotN[b]}</b><small>${T_.plBotD[b]}</small><em>${T_.plWins(botWins[b])}</em></span></button>`).join('')}</div>
     <h2 style="font-size:1.2rem;margin:8px 0 2px">${T_.plColT}</h2>
     <div class="opts">${[['w',T_.plColW],['b',T_.plColB],['any',T_.plColAny]].map(([k,l])=>`<button type="button" class="btn btn-sm" data-pc="${k}" aria-pressed="${PLS.col===k}">${l}</button>`).join('')}</div>
     ${tcSel}
     <div class="row"><button type="button" class="btn btn-red" id="plGo">${T_.plStart}</button></div>`;
  } else {
    const info=bot?`<p class="note" style="margin:0">${T_.plOpp(botName(T_,PL.bot))} · ${T_.plYouAre(PL.me==='w'?T_.plYouW:T_.plYouB)}</p>`:'';
    const fail=PL.botFail?`<div class="msg">${pzOn()?T_.plBotFailPz:T_.plBotFail}</div><button type="button" class="btn btn-sm btn-gold" id="plToAldar">${pzOn()?T_.plToL1:T_.plToAldar}</button>`:'';
    const clk=PL.clk,n=PL.g.history().length,over=plOver();
    /* с часами ход не отменяется: время уже списано */
    const canUndo=n&&!PL.promo&&!clk&&!over&&!(bot&&n<(PL.me==='w'?1:2));
    const pauseB=!bot&&clk&&(clk.run||clk.paused)&&!over?`<button type="button" class="btn btn-sm" id="plPause" aria-pressed="${!!clk.paused}">${clk.paused?'▶ '+T_.clkGo:'⏸ '+T_.clkPause}</button>`:'';
    body=`<div class="msg" id="msg" style="font-size:1.3rem">${PL.promo?T_.promoQ:st.txt}</div>${fail}${info}
     ${PL.promo?`<div class="opts" id="plPromo">${PROMO.map(([k,n])=>`<button type="button" class="btn btn-sm" data-pk="${k}">${n[L]}</button>`).join('')}</div>`:`<p class="note" style="margin:0">${T_.plHelp}</p>`}
     <div class="row"><button type="button" class="btn btn-red btn-sm" id="plNew">${T_.plNew}</button>${pauseB}
      ${clk?'':`<button type="button" class="btn btn-sm" id="plUndo" ${canUndo?'':'disabled'}>↶ ${T_.plUndo}</button>`}
      <button type="button" class="btn btn-sm" id="plFlip">⇅ ${T_.plFlip}</button>${over?`<button type="button" class="btn btn-sm btn-gold" id="plRev">${T_.rvBtn}</button>`:''}${bot?`<button type="button" class="btn btn-sm" id="plChange">${T_.plChange}</button>`:''}</div>
     <button type="button" class="toggle" id="plHint" aria-pressed="${hints}"><i></i>${T_.hints}</button>${!bot&&!n&&!over?tcSel:''}`;
  }
  $('tpage').innerHTML=`<div class="head"><div class="meta">${T_.plLead}</div></div><h1>${T_.plT}</h1>${modes}${body}`;
  $('tpage').querySelectorAll('[data-pm]').forEach(b=>b.onclick=()=>{
    if(PLS.mode===b.dataset.pm)return;
    plCancelBot();PLS.mode=b.dataset.pm;plNewGame();plFill();plDraw();
  });
  /* выбор контроля времени: в настройке бота и вдвоём до первого хода */
  $('tpage').querySelectorAll('[data-tc]').forEach(b=>b.onclick=()=>{PLS.tc=b.dataset.tc;saveTc();if(!bot)PL.clk=plMkClock();plFill();plClockUI();});
  const tcIn=()=>{const c=TBClock.custom(+$('tcMin').value,+$('tcInc').value);$('tcBad').hidden=!!c;if(!c)return;PLS.tcMin=c[0];PLS.tcInc=c[1];saveTc();if(!bot&&!PL.g.history().length)PL.clk=plMkClock();plClockUI();};
  if($('tcMin')){$('tcMin').onchange=tcIn;$('tcInc').onchange=tcIn;}
  if(bot&&PL.phase==='setup'){
    $('tpage').querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{if(pzOn())PLS.pzbot=b.dataset.b;else PLS.bot=b.dataset.b;plFill();});
    $('tpage').querySelectorAll('[data-pc]').forEach(b=>b.onclick=()=>{PLS.col=b.dataset.pc;plFill();});
    $('plGo').onclick=plStartBot;
    return;
  }
  $('plNew').onclick=()=>{plCancelBot();if(bot)plStartBot();else{plNewGame();plFill();plDraw();}};
  if($('plFlip'))$('plFlip').addEventListener('click',()=>plClockUI());
  if($('plPause'))$('plPause').onclick=()=>{const c=PL.clk,now=performance.now();if(c.paused)TBClock.resume(c,now);else{TBClock.check(c,now);if(c.flag){plFlag(c.flag);return;}TBClock.pause(c,now);PL.sel=null;}plFill();plDraw();plClockUI();plTickGo();};
  if($('plUndo'))$('plUndo').onclick=()=>{
    if(PL.promo)return;
    const wasThinking=PL.thinking;plCancelBot();
    PL.g.undo();
    if(bot&&PL.g.turn()!==PL.me&&PL.g.history().length&&!wasThinking)PL.g.undo();
    PL.sel=null;PL.over=false;const h=PL.g.history({verbose:true});PL.last=h.length?h[h.length-1]:null;
    plFill();plDraw();plBotTurn();
  };
  $('plFlip').onclick=()=>{PL.flip=!PL.flip;plDraw();};
  if($('plRev'))$('plRev').onclick=revOpen;
  if($('plChange'))$('plChange').onclick=()=>{plCancelBot();plNewGame();plFill();plDraw();};
  if($('plToAldar'))$('plToAldar').onclick=()=>{if(pzOn())PLS.pzbot='l1';else PLS.bot='aldar';plStartBot();};
  $('plHint').onclick=()=>{hints=!hints;try{localStorage.setItem('tb-hints',hints?'1':'0');}catch(e){}$('plHint').setAttribute('aria-pressed',hints);plDraw();};
  if($('plPromo'))$('plPromo').onclick=e=>{
    const b=e.target.closest('[data-pk]');if(!b||!PL.promo)return;
    const pk={queen:'q',rook:'r',bishop:'b',knight:'n'}[b.dataset.pk],p=PL.promo;PL.promo=null;
    plMove({from:p.from,to:p.to,promotion:pk});
  };
}
function plDraw(){
  plClockUI();
  if(PL.rev&&(PL.rev.phase==='show'||PL.rev.phase==='run')){revDraw();return;}
  rvVB(false);$('fx2').innerHTML='';setFlip(PL.flip);
  const c=TB.s/8,g=PL.g;let h='';
  const rect=(cc,rr,style)=>{const [x,y]=plPos(cc,rr);return `<rect x="${TB.x+x*c+2}" y="${TB.y+y*c+2}" width="${c-4}" height="${c-4}" rx="4" ${style}/>`;};
  if(PL.last)[PL.last.from,PL.last.to].forEach(s=>{const [cc,rr]=sq(s);h+=rect(cc,rr,`fill="${C.goldL}" fill-opacity=".45"`);});
  if(g.inCheck()){const k=g.board().flat().find(p=>p&&p.type==='k'&&p.color===g.turn());if(k){const [cc,rr]=sq(k.square);h+=rect(cc,rr,`fill="#E0584A" fill-opacity=".55" stroke="${C.red}" stroke-width="3"`);}}
  if(PL.sel){
    const [cc,rr]=sq(PL.sel);h+=rect(cc,rr,`fill="#7FD6C9" fill-opacity=".55" stroke="${C.teal}" stroke-width="3"`);
    if(hints)g.moves({square:PL.sel,verbose:true}).forEach(m=>{
      const [mc,mr]=sq(m.to),[x,y]=plPos(mc,mr),cap=!!m.captured;
      h+=cap?`<circle cx="${TB.x+x*c+c/2}" cy="${TB.y+y*c+c/2}" r="${c*.42}" fill="none" stroke="${C.red}" stroke-width="4" stroke-opacity=".8"/>`
            :`<circle cx="${TB.x+x*c+c/2}" cy="${TB.y+y*c+c/2}" r="${c*.14}" fill="${C.teal}" fill-opacity=".75"/>`;
    });
  }
  $('hl').innerHTML=h;
  const pcs=[];
  g.board().forEach((row,r)=>row.forEach((p,cc)=>{if(p){const [x,y]=plPos(cc,r);pcs.push({t:p.type.toUpperCase(),w:p.color==='w',c:x,r:y});}}));
  $('pcs').innerHTML=pcs.sort((a,b)=>a.r-b.r).map(p=>pieceArt(p,c)).join('');
}
function plClick(e){
  if(!window.Chess||!PL||PL.rev||PL.promo||PL.phase!=='play'&&PL.mode==='bot')return;
  if(PL.mode==='bot'&&(PL.thinking||PL.g.turn()!==PL.me))return;
  const cell=e.target.closest('.gc');if(!cell)return;
  const g=PL.g;if(plOver()||PL.clk&&PL.clk.paused)return;
  const [cc,rr]=plPos(+cell.dataset.c,+cell.dataset.r),s='abcdefgh'[cc]+(8-rr);
  const at=g.get(s);
  if(PL.sel){
    const m=g.moves({square:PL.sel,verbose:true}).filter(x=>x.to===s);
    if(m.length){
      if(m[0].promotion){PL.promo={from:PL.sel,to:s};PL.sel=null;plFill();plDraw();return;}
      plMove({from:PL.sel,to:s});return;
    }
  }
  PL.sel=at&&at.color===g.turn()?s:null;plDraw();
}
/* плавный ход фигуры: группа уже стоит на новой клетке, едет к ней от старой (disp: клетка → [c, r] на экране) */
function animMove(mv,disp){
  if(!mv||RM||!$('pcs'))return;
  const [fc,fr]=disp(mv.from),[tc,tr]=disp(mv.to),el=$('pcs').querySelector(`.pcg[data-c="${tc}"][data-r="${tr}"]`);if(!el)return;
  const c=TB.s/8,dx=(fc-tc)*c,dy=(fr-tr)*c,t0=performance.now(),D=280;
  el.parentNode.appendChild(el);el.setAttribute('transform',`translate(${dx},${dy})`);
  const f=t=>{if(!el.isConnected)return;const k=Math.min(1,(t-t0)/D),q=1-(1-k)*(1-k);if(k>=1)el.removeAttribute('transform');else{el.setAttribute('transform',`translate(${dx*(1-q)},${dy*(1-q)})`);requestAnimationFrame(f);}};
  requestAnimationFrame(f);
}
function plMove(m){
  const c=PL.clk,now=performance.now();
  if(PL.res)return;
  if(c&&TBClock.check(c,now)){plFlag(c.flag);return;}
  const side=PL.g.turn();
  let mv;try{mv=PL.g.move(m);}catch(e){return;}
  if(c){TBClock.press(c,side,now);if(PL.g.isGameOver())TBClock.stop(c,now);plTickGo();}
  PL.last=mv;PL.sel=null;plFill();plDraw();plClockUI();
  animMove(mv,q=>{const [cc,rr]=sq(q);return plPos(cc,rr);});
  if(TBR.mvfx)TBR.mvfx(PL.g.inCheck()?'check':mv.captured?'capture':'move');
  if(PL.g.isGameOver()&&!PL.over){PL.over=true;setTimeout(plEnd,RM?50:600);}
  else plBotTurn();
}
function plEnd(){
  if(view!=='play'||!PL||!PL.over)return;
  const T_=t(),g=PL.g,st=plStatus(),ov=$('ov'),bot=PL.mode==='bot';
  const win=PL.res?PL.res.winner:g.isCheckmate()?plSide(g.turn()):null;
  const winW=win==='w',winB=win==='b';
  let head=st.txt,feels;
  if(bot){
    const won=win===PL.me,lost=!!win&&!won;
    head=won?T_.plWin:lost?T_.plLoseT:T_.plDrawT;
    if(!PL.counted){PL.counted=true;step();if(won){botWins[PL.bot]++;saveBotWins();}}
    feels=pzOn()?'':feelHTML(lost?'lose':'done');
    ov.innerHTML=`<div class="ovc" role="dialog" aria-modal="true" aria-labelledby="plh">${pzOn()?'':`<svg viewBox="0 0 104 86" style="width:110px" aria-hidden="true">${mini}</svg>`}
     <h2 id="plh" style="font-size:2rem">${head}</h2><p>${st.txt}</p>${pzOn()?'':`<p><b>${T_.stepT}</b></p>`}${feels}
     <div class="row" style="justify-content:center"><button type="button" class="btn btn-red" id="plAgain">${T_.plNew}</button><button type="button" class="btn" id="plClose">${T_.plClose}</button></div><button type="button" class="btn btn-gold btn-sm" id="plRevO">${T_.rvBtn}</button></div>`;
  } else {
    if(!PL.counted){PL.counted=true;step();step();}
    ov.innerHTML=`<div class="ovc" role="dialog" aria-modal="true" aria-labelledby="plh">${pzOn()?'':`<svg viewBox="0 0 104 86" style="width:110px" aria-hidden="true">${mini}</svg>`}
     <h2 id="plh" style="font-size:2rem">${head}</h2>${pzOn()?'':`<p><b>${T_.plSteps}</b></p>
     <b>${T_.plWhoW}</b>${feelHTML(winB?'lose':'done')}<b>${T_.plWhoB}</b>${feelHTML(winW?'lose':'done')}`}
     <div class="row" style="justify-content:center"><button type="button" class="btn btn-red" id="plAgain">${T_.plNew}</button><button type="button" class="btn" id="plClose">${T_.plClose}</button></div><button type="button" class="btn btn-gold btn-sm" id="plRevO">${T_.rvBtn}</button></div>`;
  }
  ov.hidden=false;
  $('plRevO').onclick=revOpen;
  $('plAgain').onclick=()=>{ov.hidden=true;ov.innerHTML='';if(bot)plStartBot();else{plNewGame();plFill();plDraw();}};
  $('plClose').onclick=()=>{ov.hidden=true;ov.innerHTML='';plFill();};
  $('plClose').focus();
}

/* ================= Разбор партии с героем (#play): шаблонные фразы, Stockfish из vendor/, партия только в памяти ================= */
const COACH={"coaches":{"kobylandy":{"name":{"ru":"Қобыланды","kz":"Қобыланды"},"intro":[{"ru":"Давай пройдём по партии ход за ходом. Я покажу пару мест.","kz":"Партияны жүріс-жүріспен бірге қарайық. Бірнеше жерді көрсетемін."},{"ru":"Хорошая была битва. Посмотрим, где были самые смелые ходы.","kz":"Жақсы шайқас болды. Ең батыл жүрістер қай жерде болғанын көрейік."}],"praise":[{"ru":"Вот это ход! Так сходил бы и я.","kz":"Міне, жүріс! Мен де осылай жүрер едім."},{"ru":"Сильно. После этого хода сопернику стало трудно.","kz":"Күшті. Осы жүрістен кейін қарсыласқа қиын болды."},{"ru":"Точно в цель, как стрела.","kz":"Жебедей дәл нысанаға тиді."}],"inaccuracy":[{"ru":"Неплохо, но был ход сильнее. Смотри на стрелку.","kz":"Жаман емес, бірақ күштірек жүріс болды. Көрсеткіге қара."},{"ru":"Можно было ещё лучше. Стрелка покажет как.","kz":"Бұдан да жақсы болатын. Көрсеткі қалай екенін көрсетеді."}],"mistake":[{"ru":"Здесь батыр остановился бы и подумал. Стрелка показывает ход получше.","kz":"Мұнда батыр тоқтап, ойланар еді. Көрсеткі жақсырақ жүрісті көрсетіп тұр."},{"ru":"Этот ход помог сопернику. Посмотри, куда можно было пойти.","kz":"Бұл жүріс қарсыласқа көмектесіп жіберді. Қайда жүруге болатынын қара."},{"ru":"Тут было опасно. В следующий раз перед ходом посмотри, что задумал соперник.","kz":"Мұнда қауіпті еді. Келесі жолы жүрер алдында қарсыластың не ойлағанына қара."}],"blunder":[{"ru":"Ой, здесь фигура досталась сопернику даром. Бывает и с батырами.","kz":"Ой, мұнда фигура қарсыласқа текке кетті. Батырлардың да басында болады."},{"ru":"Вот здесь партия повернулась. Посмотри на стрелку и запомни это место.","kz":"Партия осы жерде бұрылды. Көрсеткіге қарап, бұл жерді есіңде сақта."},{"ru":"Большая потеря. Хорошо, что теперь мы знаем, где она случилась.","kz":"Үлкен шығын. Жақсысы — енді оның қай жерде болғанын білеміз."}],"outro":[{"ru":"Спасибо за битву. Рахмет!","kz":"Шайқас үшін рахмет!"},{"ru":"В следующей партии перед каждым ходом спроси себя: что задумал соперник?","kz":"Келесі партияда әр жүріс алдында өзіңнен сұра: қарсылас не ойлап жүр?"},{"ru":"Тайбурыл уже ждёт новую партию.","kz":"Тайбурыл жаңа партияны күтіп тұр."}]},"kurtka":{"name":{"ru":"Құртқа","kz":"Құртқа"},"intro":[{"ru":"Давай не спеша посмотрим, как шла твоя партия.","kz":"Партияң қалай өрбігенін асықпай қарайық."},{"ru":"Садись рядом. Посмотрим партию внимательно, как я когда-то смотрела за жеребёнком.","kz":"Қасыма отыр. Мен бір кезде құлынға қарағандай, партияңа да мұқият қарайық."}],"praise":[{"ru":"Хороший ход. Спокойный и верный.","kz":"Жақсы жүріс. Сабырлы әрі дұрыс."},{"ru":"Здесь видно, что ход обдуманный.","kz":"Бұл жерде жүрістің ойланып жасалғаны көрініп тұр."},{"ru":"Так и растят тұлпара: шаг за шагом. Хороший ход.","kz":"Тұлпар осылай бапталады: қадам сайын. Жақсы жүріс."}],"inaccuracy":[{"ru":"Неплохо. Но можно было не торопиться и найти ход получше.","kz":"Жаман емес. Бірақ асықпай, жақсырақ жүріс табуға болатын еді."},{"ru":"Почти. Стрелка подскажет ход чуть сильнее.","kz":"Сәл ғана жетпеді. Көрсеткі сәл күштірек жүрісті көрсетеді."}],"mistake":[{"ru":"Этот ход сделан быстро. Минутка подумать — и нашёлся бы ход лучше.","kz":"Бұл жүріс тез жасалды. Бір минут ойлансаң, жақсырақ жүріс табылар еді."},{"ru":"Посмотри, что изменилось после этого хода. Сопернику стало легче.","kz":"Осы жүрістен кейін не өзгергеніне қара. Қарсыласқа жеңілірек болды."},{"ru":"Ничего страшного. Стрелка показывает, куда лучше было пойти.","kz":"Оқасы жоқ. Көрсеткі қайда жүрген жақсы екенін көрсетіп тұр."}],"blunder":[{"ru":"Здесь фигура осталась одна, и её забрали. Перед ходом проверяй: кто её охраняет?","kz":"Мұнда фигура жалғыз қалып, оны алып кетті. Жүрер алдында тексер: оны кім күзетіп тұр?"},{"ru":"Это самое важное место партии. Давай посмотрим на него ещё раз.","kz":"Бұл — партияның ең маңызды жері. Оны тағы бір рет қарайық."},{"ru":"Обидная потеря. Посмотри на стрелку: так фигура осталась бы цела.","kz":"Өкінішті шығын. Көрсеткіге қара: осылай жүрсең, фигура аман қалар еді."}],"outro":[{"ru":"Спасибо за партию. Приходи ещё.","kz":"Партия үшін рахмет. Тағы кел."},{"ru":"В следующий раз попробуй перед ходом сосчитать до трёх.","kz":"Келесі жолы жүрер алдында үшке дейін санап көр."},{"ru":"Тайбурыла я растила долго. Шахматы тоже не любят спешки.","kz":"Тайбурылды мен ұзақ баптадым. Шахмат та асығыстықты ұнатпайды."}]},"aldar":{"name":{"ru":"Алдар Көсе","kz":"Алдар Көсе"},"intro":[{"ru":"Ну-ка, посмотрим, где ты перехитрил соперника, а где он тебя.","kz":"Ал, қарайық: қай жерде сен қарсыласты алдадың, қай жерде ол сені."},{"ru":"Я люблю считать. Давай посчитаем твои ходы.","kz":"Мен санағанды жақсы көремін. Жүрістеріңді санап көрейік."}],"praise":[{"ru":"Хитро! Даже бай бы не заметил.","kz":"Айлалы! Тіпті бай да байқамас еді."},{"ru":"Вот это счёт! Ход что надо.","kz":"Міне, санау деген осы! Керемет жүріс."},{"ru":"Ха! Соперник такого не ждал.","kz":"Ха! Қарсылас мұны күтпеген."}],"inaccuracy":[{"ru":"Неплохо, но можно было выгадать больше. Глянь на стрелку.","kz":"Жаман емес, бірақ көбірек ұтуға болатын еді. Көрсеткіге қара."},{"ru":"Почти хитро. Есть ход ещё хитрее.","kz":"Айлалы дерлік. Бұдан да айлалы жүріс бар."}],"mistake":[{"ru":"Тут обмен вышел невыгодный. Посчитай монеты.","kz":"Мұнда айырбас тиімсіз болды. Тиындарды санап көр."},{"ru":"Хм, этот ход понравился бы баю. А мы баю подарков не делаем!","kz":"Хм, бұл жүріс байға ұнар еді. Ал біз байға сыйлық бермейміз!"},{"ru":"Соперник обрадовался этому ходу. Давай найдём ход, от которого он бы загрустил.","kz":"Қарсылас бұл жүріске қуанды. Ол мұңаятын жүрісті табайық."}],"blunder":[{"ru":"Ой-ой, фигура ушла даром! Даже бай дал бы за неё хоть монетку.","kz":"Ой-бай, фигура текке кетті! Бай да ол үшін бір тиын берер еді."},{"ru":"Здесь соперник тебя перехитрил. Запомни этот приём, в следующий раз хитрить будешь ты.","kz":"Мұнда қарсылас сені алдап кетті. Бұл айланы есіңе сақта, келесі жолы сен алдайсың."},{"ru":"Эх, фигура осталась без охраны. Перед ходом спроси: кто её стережёт?","kz":"Әттең, фигура күзетсіз қалды. Жүрер алдында сұра: оны кім күзетеді?"}],"outro":[{"ru":"Ну что, ещё партию? Я никуда не спешу.","kz":"Ал, тағы бір партия ма? Мен ешқайда асықпаймын."},{"ru":"Хорошая игра. А задачки на моей тропе ещё ждут.","kz":"Жақсы ойын. Ал менің соқпағымда есептер әлі күтіп тұр."},{"ru":"Считай фигуры, как монеты, и тебя никто не проведёт.","kz":"Фигураларды тиын сияқты сана, сонда сені ешкім алдай алмайды."}]},"ertostik":{"name":{"ru":"Ер Төстік","kz":"Ер Төстік"},"intro":[{"ru":"Мой беркут всё видел сверху. Посмотрим вместе.","kz":"Бүркітім бәрін жоғарыдан көрді. Бірге қарайық."},{"ru":"В каждой партии есть трудные места, как на дороге в подземный мир. Пройдём её ещё раз.","kz":"Әр партияда жер астына апаратын жолдағыдай қиын жерлер болады. Оны тағы бір өтейік."}],"praise":[{"ru":"Отличный ход! Беркут доволен.","kz":"Тамаша жүріс! Бүркіт риза."},{"ru":"Здесь фигуры действуют вместе, как мои друзья Желаяқ и Таусоғар.","kz":"Мұнда фигуралар бірге әрекет етеді, менің достарым Желаяқ пен Таусоғар сияқты."},{"ru":"Смело и точно.","kz":"Батыл әрі дәл."}],"inaccuracy":[{"ru":"Неплохо. Но сверху видна дорога покороче.","kz":"Жаман емес. Бірақ жоғарыдан қысқарақ жол көрінеді."},{"ru":"Хороший ход, но есть и получше. Глянь на стрелку.","kz":"Жақсы жүріс, бірақ одан да жақсысы бар. Көрсеткіге қара."}],"mistake":[{"ru":"Здесь дорога свернула не туда. Стрелка покажет верную.","kz":"Мұнда жол басқа жаққа бұрылып кетті. Көрсеткі дұрысын көрсетеді."},{"ru":"Одна фигура здесь осталась без друзей. Им лучше держаться вместе.","kz":"Мұнда бір фигура достарсыз қалды. Оларға бірге болған жақсы."},{"ru":"Беркут заметил опасность раньше. Посмотри, что он увидел.","kz":"Бүркіт қауіпті ертерек байқады. Оның не көргеніне қара."}],"blunder":[{"ru":"Тут как в подземном мире: одна ошибка — и трудно выбраться. Посмотри на стрелку.","kz":"Мұнда жер асты әлеміндегідей: бір қателік — шығу қиын. Көрсеткіге қара."},{"ru":"Фигура пропала. Но я тоже падал в подземный мир и выбрался.","kz":"Фигура жоғалды. Бірақ мен де жер астына құлағанмын, сонда да шығып кеттім."},{"ru":"Здесь соперник получил подарок. Запомни это место.","kz":"Мұнда қарсылас сыйлық алды. Бұл жерді есіңде сақта."}],"outro":[{"ru":"Дорога пройдена. Беркут ждёт следующую партию.","kz":"Жол өтілді. Бүркіт келесі партияны күтіп тұр."},{"ru":"Хорошая была дорога. Рахмет!","kz":"Жақсы жол болды. Рахмет!"},{"ru":"В следующий раз держи фигуры поближе друг к другу.","kz":"Келесі жолы фигураларды бір-біріне жақын ұста."}]},"korkyt":{"name":{"ru":"Қорқыт ата","kz":"Қорқыт ата"},"intro":[{"ru":"Садись рядом. Партия похожа на күй: послушаем её с начала.","kz":"Қасыма отыр, балам. Партия күйге ұқсайды: оны басынан тыңдайық."},{"ru":"Я видел много партий. Твою посмотрю внимательно.","kz":"Мен көп партия көрдім. Сенікін мұқият қараймын."}],"praise":[{"ru":"Красивый ход. Звучит, как чистая струна.","kz":"Әдемі жүріс. Таза ішектей естіледі."},{"ru":"Мудрый ход. Так играют те, кто думает наперёд.","kz":"Дана жүріс. Алдын ала ойлайтындар осылай ойнайды."},{"ru":"Хорошо. Этот ход я бы запомнил.","kz":"Жақсы. Бұл жүрісті мен есімде сақтар едім."}],"inaccuracy":[{"ru":"Неплохо, но струна чуть фальшивит. Есть ход точнее.","kz":"Жаман емес, бірақ ішек сәл бұзылып тұр. Дәлірек жүріс бар."},{"ru":"Почти верно. Посмотри на стрелку.","kz":"Дұрыс дерлік. Көрсеткіге қара."}],"mistake":[{"ru":"Здесь поторопились. Посмотри, какой ход был спокойнее.","kz":"Мұнда асығып кеттің. Қай жүріс сабырлырақ болғанына қара."},{"ru":"Этот ход открыл дорогу сопернику. Стрелка покажет, как её закрыть.","kz":"Бұл жүріс қарсыласқа жол ашып берді. Көрсеткі оны қалай жабуға болатынын көрсетеді."},{"ru":"Остановимся здесь. Что хотел соперник?","kz":"Осы жерде тоқтайық. Қарсылас не қаламақ еді?"}],"blunder":[{"ru":"Здесь фигура ушла, как вода в песок. Посмотри, где была опасность.","kz":"Мұнда фигура құмға сіңген судай кетті. Қауіп қай жерде болғанын қара."},{"ru":"Самое трудное место партии. Запомни его, и в другой раз ты его узнаешь.","kz":"Партияның ең қиын жері. Оны есіңде сақта, келесі жолы танисың."},{"ru":"Здесь соперник взял лишнее. Посмотри, как можно было спасти фигуру.","kz":"Мұнда қарсылас артық алып кетті. Фигураны қалай құтқаруға болатынын қара."}],"outro":[{"ru":"Партия сыграна до последней ноты. Рахмет.","kz":"Партия соңғы нотасына дейін ойналды. Рахмет."},{"ru":"Приходи ещё. Времени у меня много.","kz":"Тағы кел. Менің уақытым көп."},{"ru":"Перед каждым ходом прислушайся к доске, как к кобызу.","kz":"Әр жүріс алдында тақтаны қобызды тыңдағандай тыңда."}]}},"reasons":{"hanging":[{"ru":"Эта фигура осталась без охраны, и соперник её забрал.","kz":"Бұл фигура күзетсіз қалды, қарсылас оны алып кетті."},{"ru":"Здесь фигуру отдали даром. Перед ходом проверяй, кто её охраняет.","kz":"Мұнда фигура текке берілді. Жүрер алдында оны кім күзететінін тексер."}],"missedMate":[{"ru":"Здесь был мат в один ход! Найдёшь его?","kz":"Мұнда бір жүрісте мат бар еді! Таба аласың ба?"},{"ru":"Посмотри на чужого короля: ему некуда было уйти. Мат был рядом.","kz":"Қарсыластың патшасына қара: оның кететін жері жоқ еді. Мат жақын болды."}],"missedCapture":[{"ru":"Здесь можно было забрать фигуру соперника и ничего не отдать.","kz":"Мұнда қарсыластың фигурасын ештеңе бермей алуға болатын еді."},{"ru":"Чужая фигура стояла без охраны. Стрелка покажет, кто мог её взять.","kz":"Қарсыластың фигурасы күзетсіз тұрған. Көрсеткі оны кім ала алатынын көрсетеді."}],"missedFork":[{"ru":"Здесь конь мог напасть сразу на двоих. Видишь вилку?","kz":"Мұнда ат бірден екеуіне шабуыл жасай алатын еді. Айырды көріп тұрсың ба?"},{"ru":"Один прыжок коня — и под ударом две фигуры. Посмотри на стрелку.","kz":"Аттың бір секірісі — және екі фигура соққы астында. Көрсеткіге қара."}],"kingDanger":[{"ru":"Здесь твой король оказался в опасности. Ему нужна защита.","kz":"Мұнда патшаң қауіпке тап болды. Оған қорған керек."},{"ru":"Король остался открытым. Поставь рядом с ним своих, так будет спокойнее.","kz":"Патша ашық қалды. Қасына өзіңдікілерді қойсаң, тынышырақ болады."}],"clean":[{"ru":"Ошибок почти не было. Красивая партия.","kz":"Қателік жоқтың қасы. Әдемі партия."},{"ru":"Чистая партия. Тут и разбирать почти нечего.","kz":"Таза партия. Мұнда талдайтын нәрсе де аз."}]}};
Object.assign(T.ru,{rvBtn:'Разобрать партию',rvSideT:'Чьи ходы разобрать?',rvPickT:'Кто разберёт партию?',rvGo:'Разобрать',rvBack:'Назад',
  rvRun:'Анализирую…',rvCancel:'Отмена',rvFail:'Разбор не получился: движок не загрузился. Можно попробовать ещё раз позже.',rvClose:'Закрыть',
  rvPrev:'Назад',rvNext:'Дальше',rvNone:'В этой партии слишком мало ходов для разбора.',
  rvCoachN:{kobylandy:'Қобыланды',kurtka:'Құртқа',aldar:'Алдар Көсе',ertostik:'Ер Төстік',korkyt:'Қорқыт ата'},
  rvCoachD:{kobylandy:'Батыр, говорит прямо.',kurtka:'Спокойная и внимательная.',aldar:'Хитрец, любит пошутить.',ertostik:'Смелый, ходит вперёд.',korkyt:'Старый сказитель.'},
  rvLegend:'Зелёная стрелка — лучший ход, красная — твой.',rvLegendG:'Зелёная стрелка — твой удачный ход.'});
Object.assign(T.kz,{rvBtn:'Партияны талдау',rvSideT:'Кімнің жүрістерін талдаймыз?',rvPickT:'Партияны кім талдайды?',rvGo:'Талдау',rvBack:'Артқа',
  rvRun:'Талдап жатыр…',rvCancel:'Болдырмау',rvFail:'Талдау болмады: қозғалтқыш жүктелмеді. Кейінірек қайталап көруге болады.',rvClose:'Жабу',
  rvPrev:'Артқа',rvNext:'Әрі қарай',rvNone:'Бұл партияда талдауға жүріс тым аз.',
  rvCoachN:{kobylandy:'Қобыланды',kurtka:'Құртқа',aldar:'Алдар Көсе',ertostik:'Ер Төстік',korkyt:'Қорқыт ата'},
  rvCoachD:{kobylandy:'Батыр, ашық айтады.',kurtka:'Сабырлы әрі зейінді.',aldar:'Айлакер, әзілді жақсы көреді.',ertostik:'Батыл, алға жүреді.',korkyt:'Қарт жырау.'},
  rvLegend:'Жасыл көрсеткі — ең жақсы жүріс, қызыл — сенің жүрісің.',rvLegendG:'Жасыл көрсеткі — сенің жақсы жүрісің.'});
const COACHES=['kobylandy','kurtka','aldar','ertostik','korkyt'];
function coachFig(id){
  if(id==='aldar')return `<svg viewBox="-46 -160 92 166" aria-hidden="true">${aldarFig()}</svg>`;
  if(id==='ertostik')return `<svg viewBox="-40 -172 100 178" aria-hidden="true">${ertFig()}</svg>`;
  if(id==='kurtka')return `<svg viewBox="-46 -160 92 166" aria-hidden="true">${womanFig('#2E7D78',C.gold)}</svg>`;
  if(id==='korkyt')return `<svg viewBox="-46 -160 92 166" aria-hidden="true">${korkytFig(true)}</svg>`;
  return `<svg viewBox="-46 -160 92 166" aria-hidden="true">${person(KOB)}</svg>`;
}
let coachId='kobylandy';
try{const c=localStorage.getItem('tb-coach');if(COACHES.includes(c))coachId=c;}catch(e){}
const saveCoach=()=>{try{localStorage.setItem('tb-coach',coachId);}catch(e){}};

/* --- экран разбора: PL.rev = {phase:'side'|'hero'|'run'|'fail'|'none'|'show', mode:'sum'|'all', side, depth, token, ...}; в localStorage не пишется (кроме tb-coach, tb-rvdepth) --- */
Object.assign(T.ru,{rvDepthT:'Глубина разбора',rvDeep:'Глубоко',rvFast:'Быстро',rvDeepD:'точнее, но дольше',rvFastD:'быстрее, но чуть менее точно',
  rvAllT:'Все ходы',rvAll:'Все ходы',rvSum:'К герою',rvAcc:'Точность',rvBest:'Лучших ходов',rvGraph:'График оценки по ходам',
  rvLine:'Лучший вариант',rvWin:'Шанс на победу',rvEv:'Оценка',rvBeforeB:'Позиция до хода',rvAfterB:'Позиция после хода',rvStart:'Начальная позиция',
  rvLegAll:'Цветная стрелка — сыгранный ход (красная, если неточность), зелёная — лучший ход.',rvKeys:'Листать: стрелки ← → на клавиатуре.',
  rvTrunc:'Разобраны первые 150 ходов.',rvCnts:'Ходы по категориям',rvYouW:'Белые',rvYouB:'Чёрные',rvMissedT:'Здесь был выигрыш.',
  rvCat:{best:'Лучший',excellent:'Отличный',good:'Хороший',inacc:'Неточность',mistake:'Ошибка',blunder:'Грубая ошибка',missed:'Упущенный выигрыш'},
  rvSumPz:'Итоги',rvPzIntro:(p,n,e)=>`Точность: ${p}. Лучших ходов: ${n}. Ошибок: ${e}.`,rvPzBest:w=>`Лучший ход — ${w}.`,rvPzGood:'Сильный ход.',
  rvPzOutro:'Разбор закончен. Каждый ход можно посмотреть в разделе «Все ходы».',
  rvDone:(d,n)=>`${d}/${n}`});
Object.assign(T.kz,{rvDepthT:'Талдау тереңдігі',rvDeep:'Терең',rvFast:'Жылдам',rvDeepD:'дәлірек, бірақ ұзағырақ',rvFastD:'тезірек, сәл дәлдігі азырақ',
  rvAllT:'Барлық жүрістер',rvAll:'Барлық жүрістер',rvSum:'Кейіпкерге',rvAcc:'Дәлдік',rvBest:'Үздік жүрістер',rvGraph:'Жүрістер бойынша баға графигі',
  rvLine:'Ең жақсы нұсқа',rvWin:'Жеңіс мүмкіндігі',rvEv:'Баға',rvBeforeB:'Жүріске дейінгі позиция',rvAfterB:'Жүрістен кейінгі позиция',rvStart:'Бастапқы позиция',
  rvLegAll:'Түсті көрсеткі — жасалған жүріс (дәл емес болса, қызыл), жасыл — ең жақсы жүріс.',rvKeys:'Парақтау: пернетақтадағы ← → көрсеткілері.',
  rvTrunc:'Алғашқы 150 жүріс талданды.',rvCnts:'Жүрістер санаты бойынша',rvYouW:'Ақтар',rvYouB:'Қаралар',rvMissedT:'Мұнда жеңіс бар еді.',
  rvCat:{best:'Үздік',excellent:'Тамаша',good:'Жақсы',inacc:'Дәлсіздік',mistake:'Қателік',blunder:'Өрескел қателік',missed:'Жіберіп алған жеңіс'},
  rvSumPz:'Қорытынды',rvPzIntro:(p,n,e)=>`Дәлдік: ${p}. Үздік жүрістер: ${n}. Қателіктер: ${e}.`,rvPzBest:w=>`Ең жақсы жүріс — ${w}.`,rvPzGood:'Күшті жүріс.',
  rvPzOutro:'Талдау аяқталды. Әр жүрісті «Барлық жүрістер» бетінен қарауға болады.',
  rvDone:(d,n)=>`${d}/${n}`});
const RV_MAX=300; /* полуходов: до 150 ходов */
const RV_EVW=18;   /* трек «играющих»: шкала оценки слева, вплотную к доске (зазор 2) — поле viewBox под неё */
const RV_CAT={best:['★','#1E9A4A','#fff'],excellent:['!','#2E9E86','#fff'],good:['✓','#7F9A6B','#fff'],inacc:['?!','#E3B400','#3a2c00'],
  mistake:['?','#E07B1A','#fff'],blunder:['??','#D43A2C','#fff'],missed:['✕','#8A3FB0','#fff']};
const RV_ORDER=Object.keys(RV_CAT);
const RV_ERR=['inacc','mistake','blunder','missed'];
const rvCol=c=>`var(--rv-${c},${RV_CAT[c][1]})`;   /* цвета разбора — переменные (pz.css задаёт их для тёмной/светлой темы), у сказок — прежние */
const rvGlyph=c=>`<span class="rvg" style="background:${rvCol(c)};color:var(--rv-${c}-t,${RV_CAT[c][2]})" aria-hidden="true">${RV_CAT[c][0]}</span>`;
/* Lichess: шанс на победу из сантипешек и точность хода по падению шанса */
const rvWin=cp=>50+50*(2/(1+Math.exp(-0.00368208*Math.max(-1000,Math.min(1000,cp))))-1);
const rvAccOf=d=>Math.max(0,Math.min(100,103.1668*Math.exp(-0.04354*d)-3.1669));
const rvSideAcc=(R,c)=>{const a=R.items.filter(i=>i.color===c);return a.length?a.reduce((s,i)=>s+rvAccOf(i.drop),0)/a.length:null;};
const rvPct=x=>x==null?'—':Math.round(x)+'%';
let rvDepth=(()=>{let d=0;try{d=+localStorage.getItem('tb-rvdepth');}catch(e){}
  if(d===10||d===14)return d;
  return window.matchMedia&&(matchMedia('(pointer:coarse)').matches||innerWidth<=820)?10:14;})();
function revOpen(){
  const ov=$('ov');if(ov){ov.hidden=true;ov.innerHTML='';}
  PL.rev={phase:PL.mode==='bot'?'hero':'side',mode:'sum',side:PL.mode==='bot'?PL.me:null,token:0,slides:[],i:0};
  plFill();plDraw();
}
function revClose(){revCancel();PL.rev=null;plFill();plDraw();}
function revHead(T_,title){return `<div class="head"><div class="meta">${T_.plLead}</div></div><h1>${title}</h1>`;}
/* строка итога в разборе: «Итог: … · 5+0» (без часов — только итог) */
function revRes(T_,R){if(!R.res)return '';return `<p class="note rvres" id="rvRes" style="margin:0"><b>${T_.rvRes}:</b> ${R.res}${R.clk?` · <span class="rvtc">⏱ ${R.clk.key}</span>`:''}</p>`;}
function revFill(){
  const T_=t(),R=PL.rev,tp=$('tpage');let h;
  if(R.phase==='side'){
    h=revHead(T_,T_.rvSideT)+`<div class="opts"><button type="button" class="btn btn-gold" data-rs="w">${T_.plColW}</button><button type="button" class="btn btn-gold" data-rs="b">${T_.plColB}</button></div>
     <div class="row"><button type="button" class="btn btn-sm" id="rvX">${T_.rvClose}</button></div>`;
    tp.innerHTML=h;
    tp.querySelectorAll('[data-rs]').forEach(b=>b.onclick=()=>{R.side=b.dataset.rs;R.phase='hero';plFill();});
    $('rvX').onclick=revClose;return;
  }
  if(R.phase==='hero'){
    h=(pzOn()?revHead(T_,T_.rvBtn):revHead(T_,T_.rvPickT)+`<div class="botlist">${COACHES.map(c=>`<button type="button" class="botcard" data-c="${c}" aria-pressed="${coachId===c}">${coachFig(c)}<span><b>${T_.rvCoachN[c]}</b><small>${T_.rvCoachD[c]}</small></span></button>`).join('')}</div>`)+`
     <h2 style="font-size:1.2rem;margin:8px 0 2px">${T_.rvDepthT}</h2>
     <div class="opts">${[[14,T_.rvDeep,T_.rvDeepD],[10,T_.rvFast,T_.rvFastD]].map(([d,n,s])=>`<button type="button" class="btn btn-sm" data-d="${d}" aria-pressed="${rvDepth===d}">${n}<small style="display:block;font-weight:700">${s}</small></button>`).join('')}</div>
     <div class="row"><button type="button" class="btn btn-red" id="rvGo">${T_.rvGo}</button><button type="button" class="btn btn-sm" id="rvX">${T_.rvClose}</button></div>`;
    tp.innerHTML=h;
    tp.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{coachId=b.dataset.c;saveCoach();tp.querySelectorAll('[data-c]').forEach(x=>x.setAttribute('aria-pressed',x===b));});
    tp.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{rvDepth=+b.dataset.d;try{localStorage.setItem('tb-rvdepth',String(rvDepth));}catch(e){}tp.querySelectorAll('[data-d]').forEach(x=>x.setAttribute('aria-pressed',x===b));});
    $('rvGo').onclick=revStart;$('rvX').onclick=revClose;return;
  }
  revFill2(T_,R,tp);
}
const PV={p:1,n:3,b:3,r:5,q:9,k:0};
/* одна оценка позиции: depth D, MultiPV 1; возвращает лучший ход, оценку (за сторону на ходу) и основной вариант */
function sfAnalyse(fen,depth){
  return sfLoad().then(w=>new Promise(res=>{
    let sc=null,pv=[];
    const f=l=>{
      if(l.startsWith('info')&&l.indexOf(' score ')>0&&!/bound/.test(l)){
        const m=/score (cp|mate) (-?\d+)/.exec(l),p=/ pv (.+)$/.exec(l);
        if(m){sc={k:m[1],v:+m[2]};if(p)pv=p[1].trim().split(/\s+/).slice(0,3);}
      }else if(l.startsWith('bestmove')){SF.ls.delete(f);SF.cur=null;res({best:l.split(' ')[1],sc,pv});}
    };
    SF.ls.add(f);SF.cur=f;
    w.postMessage('setoption name MultiPV value 1');
    w.postMessage('setoption name Skill Level value 20');
    w.postMessage('position fen '+fen);
    w.postMessage('go depth '+depth);
  }));
}
/* причина ошибки по правилам chess.js; null, если ничего из списка не нашлось */
function revReason(fen,played,best,color,drop){
  const opp=color==='w'?'b':'w';
  const gb=new window.Chess(fen);let bm;
  try{bm=gb.move(uciMove(best));}catch(e){return null;}
  if(gb.isCheckmate())return {key:'missedMate'};
  const gp=new window.Chess(fen);
  try{gp.move(uciMove(played));}catch(e){return null;}
  const sqs=[];for(let r=1;r<=8;r++)for(const f of 'abcdefgh')sqs.push(f+r);
  for(const s of sqs){const p=gp.get(s);
    if(p&&p.color===color&&p.type!=='k'&&PV[p.type]>=3&&gp.isAttacked(s,opp)&&!gp.isAttacked(s,color))return {key:'hanging',sq:s};}
  if(bm.captured&&PV[bm.captured]>=3&&!gb.moves({verbose:true}).some(x=>x.captured&&x.to===bm.to))return {key:'missedCapture'};
  if(bm.piece==='n'){
    const c0=bm.to.charCodeAt(0)-97,r0=+bm.to[1];let n=0;
    KN.forEach(([dc,dr])=>{const c=c0+dc,r=r0+dr;if(c<0||c>7||r<1||r>8)return;const p=gb.get('abcdefgh'[c]+r);if(p&&p.color===opp&&(p.type==='k'||PV[p.type]>=3))n++;});
    if(n>=2)return {key:'missedFork'};
  }
  if(drop>=10&&gp.moves({verbose:true}).some(x=>/[+#]/.test(x.san)))return {key:'kingDanger'};
  return null;
}
function revCancel(){const R=PL&&PL.rev;if(R){R.token++;}sfCancel();}
/* оценка позиции для белых: cpw (сантипешки) или mw (мат, + в пользу белых), wp — шанс белых на победу */
function rvPosEval(fen,a){
  const sg=fen.split(' ')[1]==='w'?1:-1;let cpw=0,mw=null;
  if(a.sc){if(a.sc.k==='mate')mw=sg*a.sc.v;else cpw=sg*a.sc.v;}
  return {cpw,mw,wp:mw!=null?(mw>0?100:0):rvWin(cpw),pv:a.pv&&a.pv.length?a.pv:[a.best],best:a.best};
}
function rvItem(R,k){
  const m=R.moves[k],Eb=R.E[k],Ea=R.E[k+1],w=m.color==='w',sg=w?1:-1;
  const pov=x=>w?x:100-x,wb=pov(Eb.wp),wa=pov(Ea.wp);
  const same=!!Eb.best&&Eb.best===m.uci;
  const drop=same?0:Math.max(0,wb-wa);
  const cpb=Eb.mw!=null?sg*Eb.mw>0?1e4:-1e4:sg*Eb.cpw;
  let cat;
  if(cpb>300&&wa<=55)cat='missed';
  else if(drop<2)cat=same?'best':'excellent';
  else if(drop<5)cat='good';
  else if(drop<10)cat='inacc';
  else if(drop<20)cat='mistake';
  else cat='blunder';
  return {k,m,san:m.san,color:m.color,drop,cat,wb,wa,fen:R.fens[k],best:Eb.best,same};
}
function revStart(){
  const R=PL.rev;R.phase='run';R.mode='all';R.done=0;R.sel=-1;R.follow=true;R.before=false;R.depth=rvDepth;const tok=++R.token;
  const hist=PL.g.history({verbose:true}),gg=new window.Chess();
  R.trunc=hist.length>RV_MAX;
  R.moves=hist.slice(0,RV_MAX).map(m=>({san:m.san,color:m.color,from:m.from,to:m.to,promotion:m.promotion,uci:m.from+m.to+(m.promotion||'')}));
  R.fens=[gg.fen()];R.term=[null];
  R.moves.forEach(m=>{
    gg.move({from:m.from,to:m.to,promotion:m.promotion});R.fens.push(gg.fen());
    R.term.push(gg.isCheckmate()?'mate':gg.isGameOver()?'draw':null);
  });
  R.E=[];R.items=[];R.total=R.fens.length;R.endFen=PL.g.fen();
  /* итог партии и часы сохраняются в разбор: остаток после каждого хода и контроль */
  R.res=plStatus().txt;R.clk=PL.clk?{key:PL.clk.key,log:PL.clk.log.slice()}:null;
  plFill();plDraw();
  R.live=true;
  const stale=()=>!PL||PL.rev!==R||R.token!==tok||view!=='play';
  (async()=>{
    for(let i=0;i<R.total;i++){
      const fen=R.fens[i],tm=R.term[i];let e;
      if(tm==='mate'){const wtm=fen.split(' ')[1]==='w';e={cpw:wtm?-10000:10000,mw:null,wp:wtm?0:100,pv:[],best:null,term:true,mated:true};}
      else if(tm==='draw'){e={cpw:0,mw:null,wp:50,pv:[],best:null,term:true};}
      else{const a=await sfAnalyse(fen,R.depth);if(stale())return;e=rvPosEval(fen,a);}
      R.E.push(e);R.done=i+1;
      if(i>=1){R.items.push(rvItem(R,i-1));if(R.follow)R.sel=i-1;}
      if(view==='play')revRefresh();
    }
    if(stale())return;
    revBuild(R);
  })().catch(()=>{if(!stale()){R.phase='fail';plFill();plDraw();}}).then(()=>{R.live=false;});
}
/* резюме героя: 1–3 замечания, 1–2 похвалы, всё по ходам выбранной стороны */
/* ход словами для разбора: «конь на f3» / «ат f3-ке» (нотация — только в списке ходов) */
const MVW={ru:{K:'король',Q:'ферзь',R:'ладья',B:'слон',N:'конь',P:'пешка',ck:'короткая рокировка',cq:'длинная рокировка',to:(p,q)=>`${p} на ${q}`},
  kz:{K:'патша',Q:'уәзір',R:'тура',B:'піл',N:'ат',P:'пешка',ck:'қысқа рокировка',cq:'ұзын рокировка',to:(p,q)=>`${p} ${q}-${({1:'ге',2:'ге',3:'ке',4:'ке',5:'ке',6:'ға',7:'ге',8:'ге'})[q[1]]}`}};
function mvWords(san,lg){const W=MVW[lg],s=String(san).replace(/[+#?!]/g,'');if(/^O-O-O/.test(s))return W.cq;if(/^O-O/.test(s))return W.ck;
  const q=(s.match(/[a-h][1-8]/g)||[]).pop()||'';return W.to(W[/^[KQRBN]/.test(s)?s[0]:'P'],q);}
/* трек «играющих»: нейтральный разбор — точность, метка хода, лучший ход словами и стрелкой, причина ошибки */
function revBuildPz(R,items){
  const both=f=>({ru:f(T.ru,'ru'),kz:f(T.kz,'kz')}),tx=a=>pick(a);
  const errs=items.filter(i=>RV_ERR.includes(i.cat));
  const rem=errs.slice().sort((a,b)=>(b.cat==='missed')-(a.cat==='missed')||b.drop-a.drop).slice(0,3);
  const good=items.filter(i=>i.cat==='best'&&i.same).slice(0,items.length>=6?2:1);
  const acc=rvPct(rvSideAcc(R,R.side)),nb=items.filter(i=>i.cat==='best').length;
  const sl=[{fen:new window.Chess().fen(),arrows:[],t:[both(TT=>TT.rvPzIntro(acc,nb,errs.length))].concat(errs.length?[]:[tx(COACH.reasons.clean)])}];
  rem.concat(good).sort((a,b)=>a.k-b.k).forEach(it=>{
    const no=Math.floor(it.k/2)+1,lbl=TT=>`${no}${it.color==='w'?'.':'…'} ${it.san} — ${TT.rvCat[it.cat]}.`;
    if(!RV_ERR.includes(it.cat)){sl.push({fen:it.fen,arrows:[{u:it.m.uci,c:'g'}],t:[both(TT=>lbl(TT)+' '+TT.rvPzGood)]});return;}
    let bs='';try{const g=new window.Chess(it.fen);bs=g.move(uciMove(it.best)).san;}catch(e){}
    const rs=revReason(it.fen,it.m.uci,it.best,it.color,it.drop);
    const t=[both((TT,lg)=>lbl(TT)+(bs?' '+TT.rvPzBest(mvWords(bs,lg)):''))];if(rs)t.push(tx(COACH.reasons[rs.key]));
    sl.push({fen:it.fen,arrows:[{u:it.m.uci,c:'r'},{u:it.best,c:'g'}],hl:rs&&rs.sq,t});
  });
  sl.push({fen:R.endFen,arrows:[],t:[both(TT=>TT.rvPzOutro)]});
  R.slides=sl;R.i=0;R.mode='sum';R.phase='show';plFill();plDraw();
}
function revBuild(R){
  if(pzOn()){const items=R.items.filter(i=>i.color===R.side);if(!items.length){R.phase='none';plFill();plDraw();return;}revBuildPz(R,items);return;}
  const co=COACH.coaches[coachId],tx=a=>pick(a);
  const items=R.items.filter(i=>i.color===R.side);
  if(!items.length){R.phase='none';plFill();plDraw();return;}
  const ck=c=>c==='inacc'?'inaccuracy':c==='mistake'?'mistake':'blunder';
  const rem=items.filter(i=>RV_ERR.includes(i.cat)).sort((a,b)=>(b.cat==='missed')-(a.cat==='missed')||b.drop-a.drop).slice(0,3).sort((a,b)=>a.k-b.k);
  const cand=items.filter(i=>(i.cat==='best'||i.cat==='excellent')&&i.best).map(it=>{
    const g=new window.Chess(it.fen);let mv;try{mv=g.move({from:it.m.from,to:it.m.to,promotion:it.m.promotion});}catch(e){}
    const gain=(mv&&mv.captured?PV[mv.captured]:0)+(g.inCheck()?2:0)+(g.isCheckmate()?20:0);
    return {it,sc:(it.same?10:0)+gain+Math.random()};
  }).sort((a,b)=>b.sc-a.sc).slice(0,items.length>=6?2:1).map(x=>x.it).sort((a,b)=>a.k-b.k);
  const sl=[];
  const intro={fen:new window.Chess().fen(),arrows:[],t:[tx(co.intro)],acc:true};
  if(!rem.length)intro.t.push(tx(COACH.reasons.clean));
  sl.push(intro);
  rem.concat(cand).sort((a,b)=>a.k-b.k).forEach(it=>{
    const praise=!RV_ERR.includes(it.cat),rs=praise?null:revReason(it.fen,it.m.uci,it.best,it.color,it.drop);
    const t=[tx(praise?co.praise:co[ck(it.cat)])];if(rs)t.push(tx(COACH.reasons[rs.key]));
    const ar=praise?[{u:it.m.uci,c:'g'}]:[{u:it.m.uci,c:'r'},{u:it.best,c:'g'}];
    sl.push({fen:it.fen,arrows:ar,hl:rs&&rs.sq,t});
  });
  sl.push({fen:R.endFen,arrows:[],t:[tx(co.outro)]});
  R.slides=sl;R.i=0;R.mode='sum';R.phase='show';plFill();plDraw();
}
function revFill2(T_,R,tp){
  if(R.phase==='fail'||R.phase==='none'){
    tp.innerHTML=revHead(T_,T_.rvBtn)+`<div class="msg">${R.phase==='fail'?T_.rvFail:T_.rvNone}</div><div class="row"><button type="button" class="btn btn-sm" id="rvX">${T_.rvClose}</button></div>`;
    $('rvX').onclick=revClose;return;
  }
  if(R.mode==='all'||R.phase==='run'){revAll(T_,R,tp);return;}
  revShow(T_,R,tp);
}
function revShow(T_,R,tp){
  const s=R.slides[R.i],n=R.slides.length;
  const leg=s.arrows.length?`<p class="note" style="margin:0">${s.arrows.length>1?T_.rvLegend:T_.rvLegendG}</p>`:'';
  const acc=s.acc?`<p class="note" style="margin:0"><b>${T_.rvAcc}: ${rvPct(rvSideAcc(R,R.side))}</b> · ${T_.rvBest}: ${R.items.filter(i=>i.color===R.side&&i.cat==='best').length}</p>`:'';
  const say=sqText(s.t.map(o=>o[L]).join(' '));
  tp.innerHTML=(pzOn()?revHead(T_,T_.rvBtn)+revRes(T_,R)+`<div class="rvsum" aria-live="polite">${say}</div>`:revHead(T_,T_.rvCoachN[coachId])+revRes(T_,R)+`<div class="coach"><div class="cfig">${coachFig(coachId)}</div><div class="cbub" aria-live="polite">${say}</div></div>`)+`${acc}${leg}
   <div class="row" style="align-items:center"><button type="button" class="btn btn-sm rvnav" id="rvP" aria-label="${T_.rvPrev}" ${R.i?'':'disabled'}>←</button><b class="tally">${R.i+1}/${n}</b><button type="button" class="btn btn-sm rvnav" id="rvN" aria-label="${T_.rvNext}" ${R.i<n-1?'':'disabled'}>→</button></div>
   <div class="row"><button type="button" class="btn btn-gold" id="rvAll">${T_.rvAll}</button><button type="button" class="btn btn-sm btn-red" id="rvX">${T_.rvClose}</button></div>`;
  $('rvP').onclick=()=>revStep(-1);$('rvN').onclick=()=>revStep(1);
  $('rvAll').onclick=()=>{R.mode='all';R.follow=false;R.sel=R.items.length?R.items.findIndex(i=>i.color===R.side):-1;R.before=false;plFill();plDraw();};
  $('rvX').onclick=revClose;
}
function revStep(d){
  const R=PL&&PL.rev;if(!R)return;
  if(R.phase==='show'&&R.mode==='sum'){const j=R.i+d;if(j>=0&&j<R.slides.length){R.i=j;plFill();plDraw();}return;}
  if(R.mode==='all'||R.phase==='run'){revSel(Math.max(-1,Math.min(R.items.length-1,R.sel+d)));}
}
function revSel(i){const R=PL.rev;R.sel=i;R.follow=false;R.before=false;revRefresh();}
document.addEventListener('keydown',e=>{
  if(view!=='play'||!PL||!PL.rev||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
  const tg=e.target&&e.target.tagName;if(tg==='INPUT'||tg==='SELECT'||tg==='TEXTAREA')return;
  if(PL.rev.phase!=='show'&&PL.rev.phase!=='run')return;
  e.preventDefault();revStep(e.key==='ArrowLeft'?-1:1);
});
/* экран «Все ходы»: каркас строится один раз, части обновляются по мере анализа */
function revAll(T_,R,tp){
  const run=R.phase==='run';
  tp.innerHTML=revHead(T_,T_.rvAllT)+revRes(T_,R)+
   (run?`<div class="row" style="align-items:center"><div class="bar"><span id="rvBar"></span></div><b class="tally" id="rvCnt"></b></div>`:'')+
   `<div class="rvdet" id="rvDet" aria-live="polite"></div>
    <div class="rvgraph"><svg id="rvG" viewBox="0 0 300 84" preserveAspectRatio="none" role="img" aria-label="${T_.rvGraph}"></svg></div>
    <div class="rvaccs" id="rvAcc"></div>
    <div class="rvlist" id="rvList"></div>
    <p class="note" style="margin:0">${T_.rvLegAll} ${T_.rvKeys}${R.trunc?' '+T_.rvTrunc:''}</p>
    <div id="rvCnts"></div>
    <div class="row">${run?`<button type="button" class="btn btn-sm" id="rvX">${T_.rvCancel}</button>`:`<button type="button" class="btn btn-gold" id="rvS">${pzOn()?T_.rvSumPz:T_.rvSum}</button><button type="button" class="btn btn-sm btn-red" id="rvX">${T_.rvClose}</button>`}</div>`;
  $('rvX').onclick=revClose;
  if($('rvS'))$('rvS').onclick=()=>{R.mode='sum';plFill();plDraw();};
  const g=$('rvG');
  g.onclick=e=>{const r=g.getBoundingClientRect(),tot=Math.max(1,R.fens.length-1);
    const p=Math.round((e.clientX-r.left)/r.width*tot);revSel(Math.min(R.items.length-1,Math.max(-1,p-1)));};
  R.listTop=0;revRefresh();
}
const rvLab=e=>e.term?(e.mated?'#':'0.0'):e.mw!=null?(e.mw>0?'+':'−')+'M'+Math.abs(e.mw):(e.cpw>=0?'+':'−')+(Math.abs(e.cpw)/100).toFixed(1);
function pvSan(fen,pv){
  const g=new window.Chess(fen),o=[];
  for(const u of pv){let m;try{m=g.move(uciMove(u));}catch(e){break;}if(!m)break;o.push(m.san);}
  return o;
}
function revRefresh(){
  const R=PL&&PL.rev;if(!R||R.mode!=='all'&&R.phase!=='run')return;
  if(!$('rvDet'))return;
  revUpdate();revDraw();
}
function revUpdate(){
  const T_=t(),R=PL.rev,it=R.sel>=0?R.items[R.sel]:null;
  if($('rvBar')){$('rvBar').style.width=Math.round(R.done/R.total*100)+'%';$('rvCnt').textContent=T_.rvDone(R.done,R.total);}
  /* карточка выбранного хода */
  let d;
  if(!it){d=`<b>${T_.rvStart}</b>`;}
  else{
    const num=Math.floor(it.k/2)+1,mv=`${num}${it.color==='w'?'.':'...'} ${it.san}`;
    const cn=T_.rvCat[it.cat],pos=R.E[R.before?it.k:it.k+1];
    d=`<div class="rvtag">${rvGlyph(it.cat)}<span>${mv} · ${cn}</span></div>
     <div>${T_.rvWin}: ${Math.round(it.wb)}% → ${Math.round(it.wa)}% · ${T_.rvEv}: ${rvLab(pos)}</div>`;
    if(it.cat==='missed')d+=`<div>${T_.rvMissedT}</div>`;
    if(R.clk&&R.clk.log[it.k]!=null)d+=`<div class="rvclk">${T_.rvClk}: <b>${TBClock.fmt(R.clk.log[it.k])}</b></div>`;
    const line=pvSan(it.fen,R.E[it.k].pv);
    if(line.length)d+=`<div>${T_.rvLine}: <b>${line.join(' ')}</b></div>`;
  }
  d+=`<div class="row" style="align-items:center"><button type="button" class="btn btn-sm rvnav" id="rvP" aria-label="${T_.rvPrev}" ${R.sel>-1?'':'disabled'}>←</button><button type="button" class="btn btn-sm rvnav" id="rvN" aria-label="${T_.rvNext}" ${R.sel<R.items.length-1?'':'disabled'}>→</button>${it?`<button type="button" class="btn btn-sm" id="rvB" aria-pressed="${R.before}">${R.before?T_.rvAfterB:T_.rvBeforeB}</button>`:''}</div>`;
  $('rvDet').innerHTML=d;
  $('rvP').onclick=()=>revStep(-1);$('rvN').onclick=()=>revStep(1);
  if($('rvB'))$('rvB').onclick=()=>{R.before=!R.before;revRefresh();};
  /* график */
  const W=300,H=84,tot=Math.max(1,R.fens.length-1),X=i=>i/tot*W,Y=w=>H-w/100*H;
  let gs=`<rect width="${W}" height="${H}" style="fill:var(--rv-g-bg,#3d3d3d)"/>`;
  if(R.E.length){
    const pts=R.E.map((e,i)=>`${X(i).toFixed(1)},${Y(e.wp).toFixed(1)}`).join(' L');
    gs+=`<path d="M0,${H} L${pts} L${X(R.E.length-1).toFixed(1)},${H} Z" style="fill:var(--rv-g-w,#F4F0E6)"/>`;
  }
  gs+=`<line x1="0" x2="${W}" y1="${H/2}" y2="${H/2}" style="stroke:var(--rv-g-mid,#999)" stroke-width="1" vector-effect="non-scaling-stroke"/>`;
  R.items.forEach(i=>{if(i.cat==='mistake'||i.cat==='blunder'||i.cat==='missed'){const e=R.E[i.k+1];
    gs+=`<line x1="${X(i.k+1).toFixed(1)}" x2="${X(i.k+1).toFixed(1)}" y1="${Math.max(0,Y(e.wp)-6).toFixed(1)}" y2="${Math.min(H,Y(e.wp)+6).toFixed(1)}" style="stroke:${rvCol(i.cat)}" stroke-width="4" vector-effect="non-scaling-stroke"/>`;}});
  const cur=X(R.sel+1+(R.before&&it?-1:0)).toFixed(1);
  gs+=`<line x1="${cur}" x2="${cur}" y1="0" y2="${H}" style="stroke:var(--rv-g-cur,#D43A2C)" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
  $('rvG').innerHTML=gs;
  /* точность и список */
  const aw=rvSideAcc(R,'w'),ab=rvSideAcc(R,'b');
  $('rvAcc').innerHTML=`<div class="rvac"><i style="background:var(--rv-ev-w,#F4F0E6);border:2px solid var(--ink)"></i><span>${T_.rvYouW}<b>${rvPct(aw)}</b></span></div><div class="rvac"><i style="background:var(--rv-ev-b,#2b2b2b)"></i><span>${T_.rvYouB}<b>${rvPct(ab)}</b></span></div>`;
  const lst=$('rvList'),top=lst.scrollTop;let h='';
  for(let k=0;k<R.items.length;k+=2){
    h+=`<div class="rvrow"><b class="rvn">${k/2+1}.</b>`;
    for(let j=k;j<k+2;j++){
      const m=R.items[j];
      if(m){h+=`<button type="button" class="rvm" data-k="${j}" aria-current="${j===R.sel}" aria-label="${m.san}, ${T_.rvCat[m.cat]}">${rvGlyph(m.cat)}<span>${m.san}</span></button>`;}
      else h+='<span></span>';
    }
    h+='</div>';
  }
  lst.innerHTML=h;lst.scrollTop=top;
  lst.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>revSel(+b.dataset.k));
  const cb=lst.querySelector('[aria-current="true"]');
  if(cb&&R.sel!==R.lastSel){const o=cb.offsetTop-lst.offsetTop;if(o<lst.scrollTop||o+cb.offsetHeight>lst.scrollTop+lst.clientHeight)lst.scrollTop=Math.max(0,o-lst.clientHeight/2);}
  R.lastSel=R.sel;
  /* счётчик категорий */
  const cnt=(c,cat)=>R.items.filter(i=>i.color===c&&i.cat===cat).length;
  $('rvCnts').innerHTML=`<table class="rvtab"><caption>${T_.rvCnts}</caption><thead><tr><th></th><th>${T_.rvYouW}</th><th>${T_.rvYouB}</th></tr></thead><tbody>${RV_ORDER.map(c=>`<tr><th scope="row">${rvGlyph(c)} ${T_.rvCat[c]}</th><td>${cnt('w',c)}</td><td>${cnt('b',c)}</td></tr>`).join('')}</tbody></table>`;
}
function rvVB(wide){
  const sv=$('scene')&&$('scene').querySelector('svg');if(!sv)return;
  if(sv.classList.contains('pzb')){delete sv.dataset.crop;sv.setAttribute('viewBox',wide?`${TB.x-RV_EVW} ${TB.y} ${TB.s+RV_EVW} ${TB.s}`:`${TB.x} ${TB.y} ${TB.s} ${TB.s}`);sv.classList.toggle('pzb-wide',!!wide);}   /* доска трека: ровно клетки (+ шкала оценки слева) */
  else{sv.dataset.crop=wide?'352 14 448 424':'376 14 424 424';applyCrop();}
  if(!wide&&$('evb'))$('evb').innerHTML='';
}
function revDraw(){
  const R=PL.rev;
  if(R.mode==='all'||R.phase==='run'){revDrawAll(R);return;}
  rvVB(false);
  const s=R.slides[R.i],c=TB.s/8,flip=R.side==='b';setFlip(flip);
  const pos=(cc,rr)=>flip?[7-cc,7-rr]:[cc,rr];
  let h='';
  if(s.hl){const [cc,rr]=sq(s.hl),[x,y]=pos(cc,rr);h+=`<rect x="${TB.x+x*c+2}" y="${TB.y+y*c+2}" width="${c-4}" height="${c-4}" rx="4" fill="#E0584A" fill-opacity=".45" stroke="${C.red}" stroke-width="3"/>`;}
  $('hl').innerHTML=h;$('fx2').innerHTML=rvArrows(s.arrows,flip);rvPieces(s.fen,flip);
}
function rvArrows(arrows,flip){
  const c=TB.s/8,pos=(cc,rr)=>flip?[7-cc,7-rr]:[cc,rr],ctr=u=>{const [cc,rr]=sq(u),[x,y]=pos(cc,rr);return [TB.x+x*c+c/2,TB.y+y*c+c/2];};
  const COL={g:'var(--rv-ar-g,#1E9A4A)',r:'var(--rv-ar-r,#D43A2C)',b:'var(--rv-ar-b,#2E6FB0)'};
  let ah='';
  arrows.forEach(a=>{
    const [x1,y1]=ctr(a.u.slice(0,2)),[x2,y2]=ctr(a.u.slice(2,4)),col=COL[a.c];
    const ang=Math.atan2(y2-y1,x2-x1),hl=c*.34,ex=x2-Math.cos(ang)*c*.12,ey=y2-Math.sin(ang)*c*.12,bx=ex-Math.cos(ang)*hl,by=ey-Math.sin(ang)*hl,w=c*.11;
    ah+=`<g opacity=".88"><line x1="${x1}" y1="${y1}" x2="${bx}" y2="${by}" style="stroke:${col}" stroke-width="${w}" stroke-linecap="round"/><path d="M${ex},${ey} L${bx-Math.sin(ang)*hl*.55},${by+Math.cos(ang)*hl*.55} L${bx+Math.sin(ang)*hl*.55},${by-Math.cos(ang)*hl*.55} Z" style="fill:${col}"/></g>`;
  });
  return ah;
}
function rvPieces(fen,flip){
  const c=TB.s/8,pcs=[];
  new window.Chess(fen).board().forEach((row,r)=>row.forEach((p,cc)=>{if(p){const [x,y]=flip?[7-cc,7-r]:[cc,r];pcs.push({t:p.type.toUpperCase(),w:p.color==='w',c:x,r:y});}}));
  $('pcs').innerHTML=pcs.sort((a,b)=>a.r-b.r).map(p=>pieceArt(p,c)).join('');
}
function revDrawAll(R){
  rvVB(true);
  const it=R.sel>=0?R.items[R.sel]:null,flip=R.side==='b',c=TB.s/8;setFlip(flip);
  const idx=it?(R.before?it.k:it.k+1):0;
  const fen=R.fens[idx];
  let ar=[],h='';
  if(it){
    const err=RV_ERR.includes(it.cat);
    if(it.same)ar.push({u:it.m.uci,c:'g'});
    else{
      ar.push({u:it.m.uci,c:err?'r':'b'});
      /* зелёная стрелка рисуется от клетки до хода; после хода она верна, только если не пересекается с сыгранным ходом */
      const b=it.best;
      if(b&&(R.before||(b.slice(0,2)!==it.m.from&&b.slice(0,2)!==it.m.to&&b.slice(2,4)!==it.m.to)))ar.push({u:b,c:'g'});
    }
    [it.m.from,it.m.to].forEach(s=>{const [cc,rr]=sq(s),[x,y]=flip?[7-cc,7-rr]:[cc,rr];
      h+=`<rect x="${TB.x+x*c+2}" y="${TB.y+y*c+2}" width="${c-4}" height="${c-4}" rx="4" fill="${C.goldL}" fill-opacity=".4" pointer-events="none"/>`;});
  }
  $('hl').innerHTML=h;$('fx2').innerHTML=rvArrows(ar,flip);rvPieces(fen,flip);
  /* шкала оценки сбоку от доски */
  const e=R.E[idx]||{wp:50},wp=e.wp,pz=pzOn(),bx=pz?TB.x-15:TB.x-38,bw=pz?12:14,wh=TB.s*wp/100;
  const wy=flip?TB.y:TB.y+TB.s-wh;
  $('evb').innerHTML=`<rect x="${bx}" y="${TB.y}" width="${bw}" height="${TB.s}" rx="3" style="fill:var(--rv-ev-b,#2b2b2b);stroke:var(--rv-ev-line,#2b2b2b)" stroke-width="2"/><rect x="${bx}" y="${wy}" width="${bw}" height="${wh}" rx="3" style="fill:var(--rv-ev-w,#F4F0E6)"/><line x1="${bx}" x2="${bx+bw}" y1="${TB.y+TB.s/2}" y2="${TB.y+TB.s/2}" style="stroke:var(--rv-g-cur,#D43A2C)" stroke-width="2"/>`;
}

/* числа в текстах считаются из массивов: в строках стоят метки {N_*} (число) и {P_*} (число со склонением для русского) */
{
  const nL=LESSONS.length,nA=ALES.length,nZ=PUZ.length+AQ.math.length+AQ.logic.length;
  const P=(n,a,b,c)=>n+' '+ruPl(n,a,b,c);
  const rep=(lang,txt)=>txt.replace(/\{([NP])_([A-Z]+)\}/g,(_,k,w)=>{
    const n={LES:nL,AUL:nL,ZAN:nL,URO:nL,ALE:nA,SKZ:nA,ZAD:nZ,ZAN2:nL}[w];
    if(k==='N')return n;
    return {AUL:P(n,'аул','аула','аулов'),ZAN:P(n,'занятие','занятия','занятий'),URO:P(n,'урок','урока','уроков'),SKZ:P(n,'сказка','сказки','сказок'),ZAD:P(n,'задача','задачи','задач')}[w];
  });
  const walk=(o,lang)=>{for(const k in o){const v=o[k];if(typeof v==='string'){if(v.indexOf('{')>=0)o[k]=rep(lang,v);}else if(v&&typeof v==='object')walk(v,lang);}};
  walk(T.ru,'ru');walk(T.kz,'kz');
}

/* ================= звук: три канала (музыка, голос сказок, звуки игры) — redesign.js ================= */
{const _render=render;render=function(){if(view!=='play')plAutoPause(true);_render();syncStreak();if(window.TBAuth)TBAuth.chrome();if(window.TBSpace)TBSpace.chrome();TBR.afterRender();};}
/* ================= мост для auth.js: регистрация, кабинеты, прогресс на сервере =================
   Записи прогресса для API (aul_id / task_id; status всегда 'solved', stars 0, tumar_id только у уроков шахмат):
     chess.<урок>/lesson · chess.<урок>/<задача аула> · aldar.<урок>/lesson · tales.<id>/tale · legends.<id>/legend
     tasks.chess/<id задачи> · tasks.math/<id> · tasks.logic/<id>
   Когда выбран ребёнок, LS.ov подменяет localStorage: прогресс гостя не трогается, а изменения уходят в auth.js на синхронизацию. */
let accessState=null; /* ответ /api/access/me. AUL_LOCK пока выключен; когда включим, замок читает hasFullAccess() */
const hasFullAccess=()=>!!(accessState&&accessState.full_access);
const BR_ID=/^[A-Za-z0-9_.:-]{1,64}$/;
const brAulOf=()=>{const m={};Object.keys(AULS).forEach(k=>{((AULS[k]&&AULS[k].tasks)||[]).forEach(z=>{m[z.id]=k;});});return m;};
const brSrcMem=()=>({prog:prog.done.slice(),aprog:[...aprog],kor:[...korDone],leg:[...legDone],pz:[...pzDone].map(i=>PUZ[i].id),
  ald:[...aDone[0]].map(i=>AQ.math[i].id).concat([...aDone[1]].map(i=>AQ.logic[i].id)),aul:[...auDone]});
function brSrcGuest(){
  const rd=k=>{try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}};
  const arr=a=>Array.isArray(a)?a:[];
  const p=rd('tb-prog');
  return {prog:p&&Array.isArray(p.done)?p.done:[],aprog:arr(rd('tb-aprog')),kor:arr(rd('tb-kor')),leg:arr(rd('tb-leg')),pz:arr(rd('tb-pz')),ald:arr(rd('tb-ald')),aul:arr(rd('tb-aul'))};
}
function brRecords(src){
  const out=[],au=brAulOf();
  const known={prog:new Set(LESSONS.map(l=>l.id)),aprog:new Set(ALES.map(l=>l.id)),kor:new Set(KOR.map(k=>k.id)),leg:new Set(LEG.concat(HLEG).map(l=>l.id)),
    pz:new Set(PUZ.map(z=>z.id)),ald:new Set(AQ.math.concat(AQ.logic).map(z=>z.id))};
  const ok=(k,id)=>typeof id==='string'&&known[k].has(id);
  const add=(a,t,tm)=>{if(BR_ID.test(a)&&BR_ID.test(t))out.push({aul_id:a,task_id:t,status:'solved',stars:0,tumar_id:tm||null});};
  src.prog.forEach(id=>{if(ok('prog',id))add('chess.'+id,'lesson',id);});
  src.aprog.forEach(id=>{if(ok('aprog',id))add('aldar.'+id,'lesson');});
  src.kor.forEach(id=>{if(ok('kor',id))add('tales.'+id,'tale');});
  src.leg.forEach(id=>{if(ok('leg',id))add('legends.'+id,'legend');});
  src.pz.forEach(id=>{if(ok('pz',id))add('tasks.chess',id);});
  src.ald.forEach(id=>{if(ok('ald',id))add(id[0]==='l'?'tasks.logic':'tasks.math',id);});
  src.aul.forEach(id=>{if(typeof id==='string'&&au[id])add('chess.'+au[id],id);});
  return out;
}
function brAdd(list){
  const au=brAulOf();let n=0;
  list.forEach(r=>{
    if(!r||r.status!=='solved'||typeof r.aul_id!=='string'||typeof r.task_id!=='string')return;
    if(r.aul_id.slice(0,3)==='pz.'){if(window.TBTrainer)TBTrainer.addRecord(r);return;} /* тренажёр задач: pz.<тема>-<уровень> / <id задачи> */
    if(r.aul_id.slice(0,3)==='op.'){if(window.TBOpenings)TBOpenings.addRecord(r);return;} /* дебюты: op.<дебют> / learned | <id задачи> */
    n++;
    const i=r.aul_id.indexOf('.'),kind=r.aul_id.slice(0,i),key=r.aul_id.slice(i+1),task=r.task_id;
    if(kind==='chess'){if(task==='lesson'){if(LESSONS.some(l=>l.id===key)&&!prog.done.includes(key))prog.done.push(key);}else if(au[task]===key)auDone.add(task);}
    else if(kind==='aldar'){if(task==='lesson'&&ALES.some(l=>l.id===key))aprog.add(key);}
    else if(kind==='tales'){if(KOR.some(k=>k.id===key))korDone.add(key);}
    else if(kind==='legends'){if(LEG.some(l=>l.id===key)||HLEG.some(l=>l.id===key))legDone.add(key);}
    else if(kind==='tasks'){
      if(key==='chess'){const j=PUZ.findIndex(z=>z.id===task);if(j>=0)pzDone.add(j);}
      else{const ti=key==='logic'?1:0,j=(ti?AQ.logic:AQ.math).findIndex(z=>z.id===task);if(j>=0)aDone[ti].add(j);}
    }
  });
  if(path<n){path=n;savePath();} /* шагов на Пути батыра у ребёнка не меньше, чем выполненных заданий */
}
function brCatalog(){
  const out=[];
  LESSONS.forEach(l=>out.push({id:'chess.'+l.id,name:l.name,total:1+((AULS[l.id]&&AULS[l.id].tasks)||[]).length}));
  ALES.forEach(l=>out.push({id:'aldar.'+l.id,name:l.name,total:1}));
  KOR.forEach(k=>out.push({id:'tales.'+k.id,name:k.name,total:1}));
  LEG.concat(HLEG).forEach(l=>out.push({id:'legends.'+l.id,name:l.name,total:1}));
  [['chess',4,PUZ.length],['math',5,AQ.math.length],['logic',6,AQ.logic.length]].forEach(([k,i,n])=>out.push({id:'tasks.'+k,name:{ru:T.ru.parRows[i],kz:T.kz.parRows[i]},total:n}));
  return out;
}
const AV_ART={
  tulpar:['-62 -104 124 108',()=>horse(TAI)],at:['-62 -104 124 108',()=>horse(WH)],
  samuryk:['-170 -90 340 190',()=>samrukBig()],burkit:['-22 -56 44 66',()=>eagle()],
  tura:['-34 -100 68 104',()=>tower(false)],uazir:['-34 -132 68 138',()=>person(as(WHITE,{kind:'khansha'}))],
  pil:['-34 -132 68 138',()=>person(as(WHITE,{kind:'archer'}))],patsha:['-34 -132 68 138',()=>person(as(WHITE,{kind:'khan',elder:true}))]
};
const brAvatar=id=>AV_ART[id]?`<svg viewBox="${AV_ART[id][0]}" aria-hidden="true">${AV_ART[id][1]()}</svg>`:'';
const TBAPP={
  lang:()=>L,view:()=>view,setLang:l=>setLang(l),
  setTrackQuiet(k){trackPref=k==='puzzles'?'puzzles':'tales';try{localStorage.setItem('tb-track',trackPref);}catch(e){}},   /* v2: сменить трек, не уходя с экрана аккаунта */
  go(v){clearTimers();view=v;render();window.scrollTo({top:0});},
  render:()=>render(),
  softRender(){if(['home','map','tumar','parent','amap','tasks','legends','korkyt'].includes(view))render();},
  toast:m=>toast(m),
  exportRecords:()=>brRecords(brSrcMem()).concat(window.TBTrainer?TBTrainer.records():[],window.TBOpenings?TBOpenings.records():[]),guestRecords:()=>brRecords(brSrcGuest()).concat(window.TBTrainer?TBTrainer.guestRecords():[],window.TBOpenings?TBOpenings.guestRecords():[]),
  track:()=>track(),setTrack:k=>setTrack(k),forceTrack(k){trackForced=k==='puzzles'||k==='tales'?k:null;},
  addRecords:brAdd,catalog:brCatalog,avatar:brAvatar,
  enterChild(ov){LS.ov=ov;RELOAD.forEach(f=>f());syncStreak();},
  leaveChild(){LS.ov=null;RELOAD.forEach(f=>f());syncStreak();},
  setAccess(a){accessState=a;},
  /* серия дней «своего профиля» (роль «Өзім үшін»): auth.js сверяет её с днями на сервере */
  streakDay:()=>streak.last?dayNum(streak.last):null,
  setStreak(o){try{LS.setItem('tb-streak',JSON.stringify(o));}catch(e){}loadStreak();syncStreak();},
  lessons:()=>LESSONS.map(l=>({id:l.id})),openLesson:i=>{const l=LESSONS[i];if(l)classOpen.add(l.id);openLesson(i);},
  setClassOpen(ids){classOpen.clear();(ids||[]).forEach(x=>classOpen.add(x));},
  setCompleteHook(f){classHook=f||null;}
};
if(window.TBTrainer)window.TBTrainer.init({C,TB,RM,LS,RELOAD,PNAME,IC_BULB,t,lang:()=>L,view:()=>view,hints:()=>hints,
  boardSVG,pieceArt,enableDrag,setFlip,sq,dndRing,sfBest,sfCancel,toast:m=>toast(m),
  fx:k=>TBR.fx(k),onSolve(){touchStreak();TBR.onSolve();},mv:k=>TBR.mvfx&&TBR.mvfx(k),anim:(mv,disp)=>animMove(mv,disp),streak:()=>streakShown(),streakInfo:()=>({n:streakShown(),last:streak.last?dayNum(streak.last):null}),trackLocked:()=>!!trackForced,
  later(f,ms){const id=setTimeout(f,ms);timers.push(id);return id;},
  go(v){clearTimers();view=v;render();window.scrollTo({top:0});}});
if(window.TBOpenings)window.TBOpenings.init();
if(window.TBAssess)window.TBAssess.init();
if(window.TBHype)window.TBHype.init();
if(window.TBAuth)window.TBAuth.init(TBAPP);
if(window.TBSpace)window.TBSpace.init(TBAPP);
TBR.init({LS,track:()=>track(),trackLocked:()=>!!trackForced,setTrack:k=>setTrack(k),step:()=>step(),streakInfo:()=>({n:streakShown(),had:!!streak.last}),lang:()=>L,setLang:l=>setLang(l),view:()=>view,t,LESSONS,KOR,LEG,HLEG,korDone,legDone,isDone,isGated,nextIdx,nm,tumarSVG,toast,
  gatedMsg:()=>t().gatedMsg,openAllOn,openLesson,setMode,
  korIcon,pieceArt:k=>PIECE[k].art(),
  go(v){clearTimers();view=v;render();window.scrollTo({top:0});},
  render:()=>render(),
  openTale(i){korI=i;korP=0;view='ktale';render();window.scrollTo({top:0});},
  openLegend(i,set){legSet=set||0;legI=i;legP=0;legPromo=null;view='legend';render();window.scrollTo({top:0});}});

render();
if(openPzSet&&view==='ptrain'&&window.TBTrainer)TBTrainer.open(openPzSet);
if(openHype&&view==='ptrain'&&window.TBHype){if(openHype.event)TBHype.openEvent(openHype.event);else TBHype.open();}
})();
