/* Редизайн интерфейса: оболочка (меню, шапка, правая колонка), карта, бонусы, звук, первый экран.
   Подключается ДО app.js; app.js в конце вызывает TBR.init(мост). Тексты — redesign-texts.js, конфиг — redesign-config.js.
   Логику уроков, задач, Stockfish и регистрации этот файл не трогает. */
(function(){
'use strict';
const CFG=window.TB_CONFIG||{bonuses:[],characters:[],aulNames:[],voice:{},music:{}};
const TX=window.TB_TEXTS||{kz:{},ru:{}};
const $=id=>document.getElementById(id);
const RM=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
let X=null;                     /* мост из app.js */
const lang=()=>X?X.lang():'kz';
const tr=(k,p)=>{let s=(TX[lang()]&&TX[lang()][k])||(TX.kz&&TX.kz[k])||k;if(p)for(const q in p)s=s.split('{'+q+'}').join(p[q]);return s;};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LL=o=>o?(o[lang()]||o.kz||''):'';
const jget=(k,d)=>{try{const v=JSON.parse(X.LS.getItem(k)||'null');return v==null?d:v;}catch(e){return d;}};
const lget=k=>{try{return localStorage.getItem(k);}catch(e){return null;}};
const lset=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};

/* ================= иконки меню ================= */
const I=(d,extra)=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}${extra||''}</svg>`;
const ICO={
 path:I('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.2"/><path d="M12 3v6.8M12 14.2V21M3 12h6.8M14.2 12H21M5.6 5.6l4.8 4.8M13.6 13.6l4.8 4.8M18.4 5.6l-4.8 4.8M10.4 13.6l-4.8 4.8"/>'),
 play:I('<rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><path d="M12 3.5v17M3.5 12h17"/>'),
 tasks:I('<path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7M9 7h3"/>'),
 tales:I('<path d="M14 4l6 6-9 9H5v-6z"/><path d="M4 20l3-3"/>'),
 tumars:I('<path d="M12 3l9 16H3z"/><path d="M12 9l2 3-2 3-2-3z" fill="currentColor"/>'),
 aldar:I('<path d="M5 12a7 7 0 0 1 14 0"/><path d="M5 12h14v3a7 7 0 0 1-14 0z"/><path d="M12 5V3"/>'),
 adults:I('<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>'),
 spk:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
 spkOff:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
 flame:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 2c1.2 4.2 5.6 6.3 5.6 11.3a5.6 5.6 0 0 1-11.2 0c0-2.2 1-3.5 2.2-4.6.1 2 .9 3.1 2 3.4C10 8.6 10.4 5.4 12 2z" fill="#E8742A" stroke="#7A2A1A" stroke-width="1.3" stroke-linejoin="round"/><path d="M12 21.6a3.2 3.2 0 0 1-3.2-3.2c0-1.9 1.7-2.8 3.2-5 1.5 2.2 3.2 3.1 3.2 5a3.2 3.2 0 0 1-3.2 3.2z" fill="#F7C85A"/></svg>',
 tri:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 3l9 16H3z" fill="#E3B23C" stroke="#7A2A1A" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 9l2 3-2 3-2-3z" fill="#B23A2E"/></svg>'
};
const ORN='<svg viewBox="0 0 200 40" aria-hidden="true" class="orn"><path d="M10 28h58M132 28h58" stroke="#B23A2E" stroke-width="2.4" stroke-linecap="round"/><path d="M100 30C84 30 82 12 94 12c8 0 8 10 1 10M100 30c16 0 18-18 6-18-8 0-8 10-1 10" fill="none" stroke="#D9A53A" stroke-width="2.6" stroke-linecap="round"/><path d="M68 28c8 0 12-8 8-12M132 28c-8 0-12-8-8-12" fill="none" stroke="#D9A53A" stroke-width="2.2" stroke-linecap="round"/></svg>';

/* ================= звук: три канала, каждый со своей громкостью =================
   Әуен (музыка, <audio>) · Ертегі дауысы (озвучка, отдельный <audio>, файлы — в config.voice) · Ойын дыбыстары (синтез WebAudio).
   Ничего не играет, пока нет первого нажатия. Ключи: tb-sound ('1' — звук включён), tb-vol ({m,v,f} от 0 до 1). */
const SND={on:lget('tb-sound')==='1',vol:{m:.4,v:.9,f:.7},started:false,ctx:null};
try{const o=JSON.parse(lget('tb-vol')||'null');if(o)['m','v','f'].forEach(k=>{if(typeof o[k]==='number'&&o[k]>=0&&o[k]<=1)SND.vol[k]=o[k];});}catch(e){}
const bgm=new Audio();bgm.loop=true;bgm.preload='none';
const voiceEl=new Audio();voiceEl.preload='none';
const saveSnd=()=>{lset('tb-sound',SND.on?'1':'0');lset('tb-vol',JSON.stringify(SND.vol));};
function applyVol(){bgm.volume=Math.min(1,SND.vol.m*.6);voiceEl.volume=SND.vol.v;}
function musicSrc(){const v=X?X.view():'map';const al=['amap','alesson','aldar'].includes(v);return (CFG.music&&(al?CFG.music.aldar:CFG.music.chess))||'';}
function syncMusic(){
  applyVol();
  const src=musicSrc();
  if(!SND.on||!SND.started||document.hidden||!src||SND.vol.m===0){bgm.pause();return;}
  if(!bgm.src.endsWith(src))bgm.src=src;
  if(bgm.paused)bgm.play().catch(()=>{});
}
function unlock(){
  if(SND.started)return;SND.started=true;
  try{const AC=window.AudioContext||window.webkitAudioContext;if(AC)SND.ctx=new AC();}catch(e){}
  syncMusic();
}
document.addEventListener('pointerdown',unlock,{once:false,passive:true});
document.addEventListener('keydown',unlock,{passive:true});
document.addEventListener('visibilitychange',syncMusic);
/* короткие звуки игры: тон ×громкость канала «Ойын дыбыстары» */
function fx(kind){
  if(!SND.on||!SND.ctx||SND.vol.f===0)return;
  const c=SND.ctx,now=c.currentTime;
  const seq={ok:[[660,0],[880,.11]],no:[[300,0],[240,.12]],tumar:[[523,0],[659,.1],[784,.2],[1047,.3]],tap:[[520,0]]}[kind]||[[520,0]];
  seq.forEach(([f,d])=>{
    const o=c.createOscillator(),g=c.createGain();o.type=kind==='no'?'triangle':'sine';o.frequency.value=f;
    g.gain.setValueAtTime(0,now+d);g.gain.linearRampToValueAtTime(.25*SND.vol.f,now+d+.015);g.gain.exponentialRampToValueAtTime(.0008,now+d+.22);
    o.connect(g);g.connect(c.destination);o.start(now+d);o.stop(now+d+.25);
  });
}
/* озвучка: voice[id] = 'путь.mp3' или {kz:'…',ru:'…'}; нет файла — ничего не делает и возвращает false */
function voiceFor(id){const v=CFG.voice&&CFG.voice[id];if(!v)return '';return typeof v==='string'?v:(v[lang()]||'');}
function playVoice(id){
  const src=voiceFor(id);if(!src||!SND.on||SND.vol.v===0)return false;
  applyVol();voiceEl.src=src;voiceEl.play().catch(()=>{});return true;
}

/* ================= дневные счётчики «Бүгінгі сапар» ================= */
const dKey=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
function dayGet(){const o=jget('tb-day',null);return o&&o.d===dKey()?{d:o.d,s:o.s|0,r:o.r|0}:{d:dKey(),s:0,r:0};}
function daySet(o){try{X.LS.setItem('tb-day',JSON.stringify(o));}catch(e){}}
function onSolve(){const o=dayGet();o.s++;daySet(o);}

/* ================= бонусы ================= */
const bDone=()=>new Set((jget('tb-bonus',[])||[]).filter(x=>typeof x==='string'));
function bSave(set){try{X.LS.setItem('tb-bonus',JSON.stringify([...set]));}catch(e){}}
const bonusState=b=>bDone().has(b.id)?'done':(X.isDone(Math.max(0,Math.min(b.after,12)-1))?'open':'locked');
function rewardInfo(rw){
  if(!rw||rw.kind==='soon')return {name:tr('map.soon'),soon:true};
  if(rw.kind==='tale'){const i=X.KOR.findIndex(k=>k.id===rw.id);return i<0?{name:tr('map.soon'),soon:true}:{name:X.KOR[i].name[lang()],kind:'tale',i};}
  if(rw.kind==='legend'){
    let i=X.LEG.findIndex(k=>k.id===rw.id);if(i>=0)return {name:X.LEG[i].name[lang()],kind:'legend',i,set:0};
    i=X.HLEG.findIndex(k=>k.id===rw.id);if(i>=0)return {name:X.HLEG[i].name[lang()],kind:'legend',i,set:1};
  }
  return {name:tr('map.soon'),soon:true};
}
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
function openBonus(id){
  const b=CFG.bonuses.find(x=>x.id===id);if(!b)return;
  const st=bonusState(b);if(st==='locked')return;
  const ov=$('ov'),rw=rewardInfo(b.reward);
  const opts=shuffle(b.options.map((o,i)=>({t:LL(o),ok:i===0})));
  const head=b.type==='task'?tr('bonus.task'):tr('bonus.riddle');
  const rewardLine='';
  ov.hidden=false;
  ov.innerHTML=`<div class="ovc bn-dlg" role="dialog" aria-modal="true" aria-label="${esc(head)}"><div class="stitch"><span class="bn-tag">${esc(head)}</span>
   <p class="bn-q">${esc(LL(b.q))}</p>
   <div class="bn-opts">${opts.map((o,i)=>`<button type="button" class="btn bn-opt" data-ok="${o.ok?1:0}">${esc(o.t)}</button>`).join('')}</div>
   <p class="bn-msg" id="bnMsg" role="status"></p>
   <div id="bnAfter">${st==='done'?`${rewardLine}`:''}</div>
   <div class="row"><button type="button" class="btn btn-sm" id="bnClose">${esc(st==='done'?tr('aria.close'):tr('bonus.later'))}</button></div></div></div>`;
  const close=()=>{ov.hidden=true;ov.innerHTML='';};
  const afterRight=()=>{
    $('bnMsg').textContent=tr('bonus.right');$('bnMsg').className='bn-msg ok';
    ov.querySelectorAll('.bn-opt').forEach(x=>x.disabled=true);
    let h=rewardLine;
    if(!rw.soon)h+=`<button type="button" class="btn btn-red" id="bnOpen">${esc(tr('bonus.openTale'))} →</button>`;
    $('bnAfter').innerHTML=h;
    $('bnClose').textContent=tr('aria.close');
    const bo=$('bnOpen');if(bo)bo.onclick=()=>{close();if(rw.kind==='tale')X.openTale(rw.i);else X.openLegend(rw.i,rw.set);};
  };
  ov.onclick=e=>{
    if(e.target===ov){close();return;}
    const o=e.target.closest('.bn-opt');if(!o||o.disabled)return;
    if(o.dataset.ok==='1'){
      const s=bDone();const first=!s.has(b.id);s.add(b.id);bSave(s);
      if(first&&b.type==='riddle'){const d=dayGet();d.r++;daySet(d);}
      if(first)X.step();
      fx('ok');o.classList.add('right');afterRight();
      if(X.view()==='map')refreshMapStates();
    }else{fx('no');$('bnMsg').textContent=tr('bonus.wrong');$('bnMsg').className='bn-msg';o.classList.add('wrong');setTimeout(()=>o.classList.remove('wrong'),500);}
  };
  $('bnClose').onclick=close;
  if(st==='done'){ov.querySelectorAll('.bn-opt').forEach(x=>x.disabled=true);$('bnMsg').textContent=tr('bonus.done');$('bnMsg').className='bn-msg ok';
    if(!rw.soon)$('bnAfter').innerHTML+=`<button type="button" class="btn btn-red" id="bnOpen">${esc(tr('bonus.openTale'))} →</button>`;
    const bo=$('bnOpen');if(bo)bo.onclick=()=>{close();if(rw.kind==='tale')X.openTale(rw.i);else X.openLegend(rw.i,rw.set);};}
  const f=ov.querySelector('.bn-opt');if(f)f.focus();
}
/* ================= данные аулов ================= */
const aulName=i=>{const o=CFG.aulNames[i];return o?LL(o):X.nm(i);};
const doneCount=()=>X.LESSONS.filter((_,i)=>X.isDone(i)).length;
const curIdx=()=>{const n=X.nextIdx();return n==null?X.LESSONS.length-1:n;};
const isMobile=()=>window.matchMedia&&matchMedia('(max-width:759px)').matches;
const adultsOn=()=>!!(window.TBAuth&&window.TBAuth.entryVisible&&window.TBAuth.entryVisible());

/* ================= юрты ================= */
function yurtSVG(kind){
  const body=kind==='lock'?'#EFE3C6':'#FBF1D6',band=kind==='cur'?'#2D4D9B':'#B23A2E',door=kind==='cur'?'#B23A2E':'#E3B23C',ink='#4A2E1E';
  return `<svg class="yurt" viewBox="0 0 100 92" aria-hidden="true">
   <ellipse cx="50" cy="86" rx="40" ry="5" fill="#5A3A10" opacity=".16"/>
   <path d="M10 84V52Q10 30 50 12Q90 30 90 52V84Z" fill="${body}" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>
   <path d="M10 56h80v13H10z" fill="${band}" stroke="${ink}" stroke-width="2.2"/>
   <path d="M14 62.5h72" stroke="#FBF1D6" stroke-width="3" stroke-dasharray="3 4" stroke-linecap="round"/>
   <path d="M37 84V68Q37 60 50 60Q63 60 63 68V84Z" fill="${door}" stroke="${ink}" stroke-width="2.2"/>
   <path d="M26 38Q50 22 74 38" fill="none" stroke="${ink}" stroke-opacity=".35" stroke-width="1.6" stroke-dasharray="3 3"/>
   <circle cx="50" cy="11" r="4" fill="#E3B23C" stroke="${ink}" stroke-width="2"/>
   ${kind==='cur'?`<path d="M50 7V-2l9 3-9 3" fill="#B23A2E" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>`:''}</svg>`;
}
const PLAY='<svg class="play" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>';
const BIC={
 open:'<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M10 9h20v22H10z" fill="#FBF1D6" stroke="#4A2E1E" stroke-width="2.4" stroke-linejoin="round"/><path d="M7 9h26M7 31h26" stroke="#4A2E1E" stroke-width="3" stroke-linecap="round"/><path d="M20 14v8" stroke="#B23A2E" stroke-width="3" stroke-linecap="round"/><circle cx="20" cy="26.5" r="1.8" fill="#B23A2E"/></svg>',
 done:'<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M10 9h20v22H10z" fill="#FBF1D6" stroke="#4A2E1E" stroke-width="2.4" stroke-linejoin="round"/><path d="M7 9h26M7 31h26" stroke="#4A2E1E" stroke-width="3" stroke-linecap="round"/><path d="M14 20l4 4 8-9" fill="none" stroke="#2D8A4E" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 locked:'<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="9" y="17" width="22" height="15" rx="2" fill="none" stroke="#4A2E1E" stroke-width="2.4"/><path d="M7 13h26v4H7zM20 13v19" fill="none" stroke="#4A2E1E" stroke-width="2.4"/><path d="M20 13c-5-8-11-2-6 0M20 13c5-8 11-2 6 0" fill="none" stroke="#4A2E1E" stroke-width="2.2" stroke-linecap="round"/></svg>'
};

/* ================= карта ================= */
/* ================= карта: земля в перспективе =================
   Дорога лежит только на земле: чем дальше аул, тем он меньше и ближе к горизонту, у горизонта дорога уходит в ущелье между гор и пропадает за холмом.
   Небо, горы и горизонт не едут вместе с дорогой (лёгкий параллакс). Прокрутка двигает «камеру» вдоль дороги.
   Изгибы дороги задаёт seed из redesign-config.js (road), поэтому карта одинаковая у всех. */
const mul32=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const ROADCFG=()=>Object.assign({seed:20261031,gap:[.36,.5],gapMobile:[.4,.52],ampDesktop:.5,ampMobile:.26,pan:.6,bends:1,bendiness:.5,swing:.34,scrollPx:520},CFG.road||{});
const S_CUT=.13;
const SZ=s=>Math.pow(s,.55);   /* размер убывает медленнее, чем расстояние: далёкие аулы остаются читаемыми */            /* дальше этого масштаба аулы и декор прячутся за холмом */
let MAP=null,MAPRO=null,roT=0;              /* состояние карты (размеры, мир, элементы) */
let lastCam=null;

/* мир: u — «глубина» вдоль дороги (масштаб s=exp(-(u-cam))), L — боковое смещение оси дороги */
function buildWorld(n){
  const R=ROADCFG(),rnd=mul32(R.seed),mob=isMobile(),amp=mob?R.ampMobile:R.ampDesktop;
  const pts=[],aulPt=[];let u=0,prev=0,sgn=1;
  const add=(uu,L,a)=>{pts.push({u:uu,L});if(a!==undefined)aulPt[a]=pts.length-1;};
  add(-.8,0);
  for(let i=0;i<n;i++){
    if(i>0){
      const gp=mob&&R.gapMobile?R.gapMobile:R.gap,g=gp[0]+rnd()*(gp[1]-gp[0]);
      for(let b=1;b<=R.bends;b++)add(u+g*b/(R.bends+1),(rnd()*2-1)*amp*R.bendiness);
      u+=g;
    }
    /* стороны чередуются (иногда две подряд на одну сторону, но слабее): дорога петляет в обе стороны поровну и не прижимается к краю */
    if(i===0)sgn=rnd()<.5?1:-1;else if(rnd()>=R.swing*.5)sgn=-sgn;
    const rep=i>0&&Math.sign(prev)===sgn;
    const L=sgn*amp*(.3+.7*rnd())*(rep?.55:1);prev=L;add(u,L,i);
  }
  add(u+.9,0);add(u+2.8,0);
  const tan=pts.map((_,j)=>{const a=pts[Math.max(0,j-1)],b=pts[Math.min(pts.length-1,j+1)];return (b.L-a.L)/((b.u-a.u)||1);});
  const lat=x=>{
    if(x<=pts[0].u)return pts[0].L;
    let k=0;while(k<pts.length-2&&x>pts[k+1].u)k++;
    const p0=pts[k],p1=pts[k+1],h=p1.u-p0.u,t=Math.min(1,(x-p0.u)/h),t2=t*t,t3=t2*t;
    return (2*t3-3*t2+1)*p0.L+(t3-2*t2+t)*h*tan[k]+(-2*t3+3*t2)*p1.L+(t3-t2)*h*tan[k+1];
  };
  const auls=[];for(let i=0;i<n;i++)auls.push({i,u:pts[aulPt[i]].u,L:pts[aulPt[i]].L});
  return {lat,auls,uEnd:u};
}
const SIDE_OF=(w,u,i)=>{const A=w.auls;let d=0;if(i!=null){if(A[i+1])d+=Math.sign(A[i+1].L-A[i].L);if(A[i-1])d+=.6*Math.sign(A[i-1].L-A[i].L);}return (d||Math.sign(w.lat(u+.2)-w.lat(u-.1)))||1;};   /* куда дорога уходит дальше (вправо +1 / влево -1) */

function mapSizes(){
  const mob=isMobile();
  return mob?{yurt:108,chH:100,minW:48,wL:.17,Wh:.5,yhK:.27,bonus:46,reserve:104,kScroll:520,curS:.6}:{yurt:126,chH:146,minW:56,wL:.085,Wh:.42,yhK:.32,bonus:54,reserve:0,kScroll:ROADCFG().scrollPx,curS:.7};
}
function mountsSVG(){
  return `<svg class="m3-mts" viewBox="0 0 800 300" preserveAspectRatio="none" aria-hidden="true">
   <path d="M360 300L400 236L440 300Z" fill="#C9CCE2"/>
   <path d="M0 300V172L70 102L130 152L210 42L290 142L350 112L392 208L400 232L408 208L450 112L520 152L590 52L660 136L730 96L800 162V300Z" fill="#9A9CC8"/>
   <path d="M210 42L184 86L206 76L222 94L236 76L256 86Z M590 52L570 90L588 82L602 96L616 80L632 90Z M70 102L52 132L70 126L82 136L96 124L108 132Z" fill="#fff"/>
   <path d="M0 300V236L120 188L250 238L340 208L388 252L400 264L412 252L460 208L560 240L690 192L800 236V300Z" fill="#8A8CB8" opacity=".65"/></svg>`;
}
function hillsSVG(){
  return `<svg class="m3-hills" viewBox="0 0 800 100" preserveAspectRatio="none" aria-hidden="true">
   <path d="M0 100V46C70 20 150 26 240 44C330 62 370 56 400 64C430 56 470 62 560 44C650 26 730 20 800 46V100Z" fill="#B7B68C"/>
   <path d="M0 100V70C110 46 200 62 320 74L400 80L480 74C600 62 700 46 800 70V100Z" fill="#CFB97F"/></svg>`;
}
function ridgeSVG(){
  return `<svg class="m3-ridge" viewBox="0 0 800 100" preserveAspectRatio="none" aria-hidden="true">
   <path d="M0 0V58C60 40 130 52 210 66C290 80 330 70 400 78C470 70 510 80 590 66C670 52 740 40 800 58V0Z" fill="#D8BC82"/>
   <path d="M0 0V36C80 22 160 34 260 46C330 54 360 50 400 54C440 50 470 54 540 46C640 34 720 22 800 36V0Z" fill="#CBB57C"/></svg>`;
}
const cloudSVG=(x,y,sc,dur)=>`<svg class="m3-cloud" style="left:${x}%;top:${y}px;width:${130*sc}px;animation-duration:${dur}s" viewBox="0 0 130 50" aria-hidden="true"><path d="M14 44C-4 44-4 20 14 20C16 4 40 -2 52 12C60 0 90 2 94 20C112 18 124 30 118 44Z" fill="#fff" stroke="#E6EEF0" stroke-width="2"/></svg>`;
const SHEEP='<svg viewBox="0 0 50 30" aria-hidden="true"><ellipse cx="24" cy="15" rx="17" ry="11" fill="#fff" stroke="#2A1E1A" stroke-width="2"/><circle cx="42" cy="13" r="6" fill="#2A1E1A"/><path d="M14 24v5M32 24v5" stroke="#2A1E1A" stroke-width="2.4" stroke-linecap="round"/></svg>';
const GRASS='<svg viewBox="0 0 30 26" aria-hidden="true"><path d="M3 24Q4 12 0 4M15 24Q15 10 15 0M27 24Q26 12 30 4" fill="none" stroke="#B88A3A" stroke-width="2.6" stroke-linecap="round"/></svg>';
const FYURT=k=>`<svg viewBox="0 0 100 92" aria-hidden="true"><path d="M10 84V52Q10 30 50 12Q90 30 90 52V84Z" fill="${k?'#2D4D9B':'#FBF1D6'}" stroke="#4A2E1E" stroke-width="3"/><path d="M10 58h80v12H10z" fill="${k?'#FBF1D6':'#B23A2E'}" stroke="#4A2E1E" stroke-width="2.4"/><circle cx="50" cy="11" r="4" fill="#E3B23C"/></svg>`;

function charHTML(ch,role,line,side){
  const base=ch.img;
  return `<div class="chr ${role} ${side}" data-ch="${esc(ch.id)}">
   ${ch.bubble&&line?`<div class="bub"><div class="stitch">${esc(LL(line))}</div></div>`:''}
   <picture><source srcset="${esc(base)}.webp" type="image/webp"><img src="${esc(base)}.png"${ch.size?` width="${ch.size[0]}" height="${ch.size[1]}"`:''} alt="${esc(LL(ch.alt))}" decoding="async" data-ph="${esc((LL(ch.alt)||'?').charAt(0))}"></picture></div>`;
}
const si=()=>X.streakInfo?X.streakInfo():{n:0,had:false};
function streakChip(){const n=si().n;return n>0?`<span class="schip" title="${esc(tr('streak.label',{n}))}" aria-label="${esc(tr('streak.label',{n}))}">${ICO.flame}<b>${n}</b></span>`:'';}
const footLink=(f,k)=>`<a href="${f}.html#${lang()==='kz'?'kk':'ru'}">${esc(tr(k))}</a>`;
const footLinks=()=>footLink('privacy','foot.privacy')+' · '+footLink('licenses','foot.licenses');

function renderMap(keepCam){
  const n=X.LESSONS.length,done=doneCount(),ci=curIdx(),allDone=X.nextIdx()==null,mob=isMobile();
  const sz=mapSizes(),w=buildWorld(n),bset=bDone();
  const shownN=allDone?n:ci+1,nameCur=aulName(ci),cur=allDone?n-1:ci;
  /* узлы */
  let nodes='';
  const aulEls=w.auls.map(a=>{
    const i=a.i,isDone=X.isDone(i),gated=X.isGated(i),isCur=!allDone&&i===ci&&!gated;
    const kind=isCur?'cur':isDone?'done':'lock';
    const label=`${i+1}. ${aulName(i)}${isDone?', '+tr('map.done'):gated?', '+tr('map.lockedAria'):''}`;
    nodes+=`<button type="button" class="aul ${kind}" data-aul="${i}" aria-label="${esc(label)}"${gated?' aria-disabled="true"':''}>
      ${isCur?`<span class="ring" aria-hidden="true"></span><span class="rib" aria-hidden="true">${esc(tr('map.ribbon',{n:i+1,name:aulName(i)}))}</span>`:''}${yurtSVG(kind)}</button>`;
    return {a,kind};
  });
  const bonEls=CFG.bonuses.filter(b=>b.after>=1&&b.after<n).map((b,k)=>{
    const st=bset.has(b.id)?'done':X.isDone(b.after-1)?'open':'locked';
    const cap=st==='open'?(b.type==='task'?tr('bonus.openTask'):tr('bonus.open')):st==='done'?tr('bonus.done'):'';
    nodes+=`<button type="button" class="bonus ${st}" data-bonus="${esc(b.id)}" aria-label="${esc((b.type==='task'?tr('bonus.task'):tr('bonus.riddle'))+(cap?': '+cap:': '+tr('bonus.locked')))}"${st==='locked'?' aria-disabled="true"':''}>
      <span class="bdisc">${BIC[st]}</span>${cap?`<span class="bcap">${esc(cap)}</span>`:''}</button>`;
    const a=w.auls[b.after-1],c=w.auls[b.after],um=a.u+(c.u-a.u)*.58,rl=w.lat(um),side=(Math.sign(rl-(a.L+c.L)/2)||(k%2?1:-1));
    return {b,u:um,L:w.lat(um)+side*(sz.wL+(mob?.46:.4)),st};
  });
  /* персонажи */
  let chars='';const charEls=[];
  const doneAuls=w.auls.filter(a=>X.isDone(a.i)&&a.i<cur);const lastDone=doneAuls[doneAuls.length-1];
  const sideCur=SIDE_OF(w,w.auls[cur].u,cur)>0?'l':'r';
  (CFG.characters||[]).forEach(ch=>{
    let at=null,role='fixed',side='r',lines=ch.lines||[],line=null;
    if(ch.place==='current'){at=cur;role='current';side=sideCur;lines=allDone?(ch.finishLines||[]):lines;line=lines[Math.min(cur,lines.length-1)];if(allDone)line=lines[0];}
    else if(ch.place==='done'){
      if(lastDone){at=lastDone.i;role='done';side=sideCur==='l'?'r':'l';line=lines.length?lines[lastDone.i%lines.length]:null;}
      else if(ch.atStart!==false){at=cur;role='current start';side=sideCur==='l'?'r':'l';line=(ch.startLines||[])[0];}
    }else if(ch.place&&ch.place.aul&&w.auls[ch.place.aul-1]){at=ch.place.aul-1;line=lines[0];side=SIDE_OF(w,w.auls[at].u,at)>0?'l':'r';}
    if(at==null)return;
    chars+=charHTML(ch,role,line,side);charEls.push({at,side,role,ch,ratio:(ch.size?ch.size[0]/ch.size[1]:.8),bw:0,bh:0});
  });
  /* декор: трава, овцы и юрты по краям степи, равномерно по глубине */
  const rnd=mul32(ROADCFG().seed^0x5bd1),dec=[];
  for(let u=-.9,k=0;u<w.uEnd+1.1;u+=.075,k++){
    const rl=w.lat(u),side=rl>0?-1:rl<0?1:(k%2?1:-1);
    const type=k%5===0?'sheep':k%9===4?'yurt':'grass';
    dec.push({u,L:0,side,rl,r2:rnd(),type,flip:rnd()<.5,dark:rnd()<.5});
  }
  const decHTML=dec.map(d=>`<i class="m3-d ${d.type}">${d.type==='sheep'?SHEEP:d.type==='yurt'?FYURT(d.dark):GRASS}</i>`).join('');
  app.innerHTML=`<div class="mapview">
   <header class="plate stitch-w" id="plate"><div class="plate-in">
      <div class="plate-t"><small>${esc(tr('hdr.aul',{n:shownN,d:done}))}</small><button type="button" class="plate-name" id="toPath">${esc(nameCur)}</button></div>
      <div class="plate-r">
       ${streakChip()}<span class="tcount" id="tcount">${ICO.tri}<b>${esc(tr('hdr.tumars',{n:done}))}</b></span>
       <button type="button" class="pbtn" id="listenBtn">${esc(tr('hdr.listen'))}</button>
       <button type="button" class="pbtn go" id="goPlate">${PLAY} ${esc(tr(allDone?'map.replay':'map.start'))}</button>
       <button type="button" class="rnd" id="sndBtn" aria-haspopup="dialog" aria-expanded="false" aria-label="${esc(tr('aria.sound'))}">${SND.on?ICO.spk:ICO.spkOff}</button>
      </div></div></header>
   <div class="mapbox" id="mapbox"><div class="m3-spacer" id="m3sp"><div class="m3-stage" id="mscene">
     <div class="m3-sky"></div><svg class="m3-sun" viewBox="-60 -60 120 120" aria-hidden="true"><g stroke="#F3A83B" stroke-width="5" stroke-linecap="round">${[...Array(12)].map((_,i)=>`<path d="M0 -44V-56" transform="rotate(${i*30})"/>`).join('')}</g><circle r="34" fill="#F7B040" stroke="#E58E26" stroke-width="3"/></svg>
     ${cloudSVG(6,40,1,80)}${cloudSVG(48,92,.8,100)}${cloudSVG(72,22,.65,110)}
     <div class="m3-ground"></div>
     <div class="m3-par" id="m3par">${mountsSVG()}${hillsSVG()}</div>
     <div class="m3-dec" id="m3dec">${decHTML}</div>
     <svg class="m3-road" id="m3road" aria-hidden="true"><path class="r-edge"/><path class="r-fill"/><path class="r-st"/><path class="r-gold"/></svg>
     ${ridgeSVG()}
     <div class="m3-nodes" id="m3nodes">${nodes}</div>
     <div class="m3-chars" id="m3chars">${chars}</div>
     <button type="button" class="pathchip" id="pathChip" aria-label="${esc(tr('path.all'))}" title="${esc(tr('path.all'))}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg></button>
     ${mob?`<div class="m3-foot">${footLinks()}</div>`:''}
   </div></div></div>
   <button type="button" class="startfix" id="startFix">${PLAY} ${esc(tr(allDone?'map.replay':'map.start'))}</button>
  </div>`;
  const box=$('mapbox'),stage=$('mscene'),spacer=$('m3sp');
  const W=box.clientWidth||innerWidth,H=box.clientHeight||boxHfallback();
  const yh=Math.round(H*sz.yhK),G=H-yh,cx=W/2,Wh=W*sz.Wh,yb=H-sz.reserve;
  /* декор не ставим к краям: даже вблизи он целиком внутри карты */
  const Lmax=Math.max(.3,(W/2-40)/Wh*.98),bot=sz.reserve?yb:H-4;
  dec.forEach(d=>{const near=d.rl+d.side*(sz.wL+.3);const far=d.side*Lmax;d.L=near+(far-near)*d.r2;d.ok=d.side*(far-near)>.04;});
  /* бонусы ставим так, чтобы они не налезали на аулы ни в одном положении камеры: перебираем сторону и отступ от дороги */
  {
    const cams=[];for(let c=w.auls[0].u-.6;c<=w.auls[n-1].u+.2;c+=.03)cams.push(c);
    const aulBox=(a,cam)=>{const s=Math.exp(-(a.u-cam)),y=yh+G*s,isC=a.i===cur&&!allDone,k=Math.min(SZ(s),.9)*(isC?1.15:1)*sz.yurt/120,x=cx+a.L*Wh*s;return {s:(!isC&&120*k<sz.minW)?0:s,x0:x-60*k,x1:x+60*k,y0:y+31-110*k,y1:y+31};};
    bonEls.forEach((e,j)=>{
      const a=w.auls[e.b.after-1],c=w.auls[e.b.after];
      const fits=(L,um)=>{
        for(const cam of cams){
          const s=Math.exp(-(um-cam));if(s<S_CUT||s>1.2)continue;
          const y=yh+G*s,kb=Math.min(1,SZ(s)*1.2)*sz.bonus/52,x=cx+L*Wh*s,b0=x-26*kb,b1=x+26*kb,t0=y-26*kb,t1=y+26*kb+34;
          if(t1>bot)continue;
          for(const q of [a,c,w.auls[Math.max(0,e.b.after-2)],w.auls[Math.min(n-1,e.b.after+1)]]){
            const A=aulBox(q,cam);if(A.s<S_CUT)continue;
            if(Math.min(A.x1,b1)-Math.max(A.x0,b0)>-6&&Math.min(A.y1,t1)-Math.max(A.y0,t0)>-6)return false;
          }
        }
        return true;
      };
      let best=null;
      outer:for(const fr of [.58,.5,.66,.42])for(const mag of [.3,.42,.55,.7,.85,1])for(const sdn of [1,-1]){const um=a.u+(c.u-a.u)*fr,rl=w.lat(um),pref=Math.sign(rl-(a.L+c.L)/2)||1,sd=pref*sdn,L=rl+sd*(sz.wL+mag);if(Math.abs(L)*Wh*.85>W/2-40)continue;if(fits(L,um)){best={L,u:um};break outer;}}
      if(best){e.L=best.L;e.u=best.u;}
    });
  }
  /* на низких экранах (Safari с панелями) текущий аул должен помещаться над кнопкой «Бастау»: при необходимости поднимаем его выше */
  {let cs=sz.curS;for(let i=0;i<40;i++){const kk=Math.min(SZ(cs),.9)*1.15*sz.yurt/120;if(yh+G*cs+31+32*kk+8<=bot||cs<=.3)break;cs-=.02;}sz.curS=cs;}
  const camStart=w.auls[0].u+Math.log(sz.curS)-.01,camEnd=w.auls[n-1].u-.4,span=camEnd-camStart;
  const maxScroll=Math.max(1,Math.round(span*sz.kScroll));
  stage.style.height=H+'px';spacer.style.height=(H+maxScroll)+'px';
  const q=sel=>stage.querySelector(sel);
  q('.m3-sky').style.height=(yh+20)+'px';
  const par=$('m3par');par.style.cssText=`top:0;height:${yh+16}px`;
  const mts=q('.m3-mts');mts.style.cssText=`top:${Math.round(yh*.18)}px;height:${Math.round(yh*1.02-yh*.18)}px`;
  const hl=q('.m3-hills');hl.style.cssText=`top:${yh-Math.round(yh*.17)}px;height:${Math.round(yh*.17)+22}px`;
  q('.m3-ground').style.cssText=`top:${yh}px;height:${H-yh}px`;
  const ridgeH=Math.round(G*.13)+10;q('.m3-ridge').style.cssText=`top:${yh-6}px;height:${ridgeH}px`;
  const roadSvg=$('m3road');roadSvg.setAttribute('width',W);roadSvg.setAttribute('height',Math.round(yb));roadSvg.style.height=Math.round(yb)+'px';
  stage.querySelectorAll('img[data-ph]').forEach(im=>{im.onerror=()=>{const ph=document.createElement('span');ph.className='chr-ph';ph.textContent=im.dataset.ph;im.closest('picture').replaceWith(ph);};});
  const aulNodes=[...stage.querySelectorAll('.aul')],bonNodes=[...stage.querySelectorAll('.bonus')],decNodes=[...stage.querySelectorAll('.m3-d')],chrNodes=[...stage.querySelectorAll('.chr')];
  charEls.forEach((c,j)=>{const bb=chrNodes[j].querySelector('.bub');c.bw=bb?bb.offsetWidth:0;c.bh=bb?bb.offsetHeight:0;});
  const curU=w.auls[cur].u;
  const fade=y=>sz.reserve?Math.max(0,Math.min(1,(yb-y)/50+.2)):Math.max(0,Math.min(1,(H+40-y)/40));
  const P=(u,cam)=>{const s=Math.exp(-(u-cam));return s;};

  function frame(cam){
    lastCam=cam;
    const pan=(ROADCFG().pan||0)*w.lat(cam-Math.log(sz.curS));
    /* параллакс: горы чуть сдвигаются, горизонт стоит на месте */
    const pr=span?(cam-camStart)/span:0;par.style.transform=`translate3d(${(-14+pr*28).toFixed(1)}px,0,0)`;
    /* дорога */
    const E=[],I=[],ST=[],GD=[];const wl=sz.wL*Wh;
    let prev=null;
    for(let u=cam-.5;u<=cam+3.3;u+=.035){
      const s=Math.exp(-(u-cam)),y=yh+G*s;if(y>yb+30||s<.05){prev=null;continue;}
      const x=cx+(w.lat(u)-pan)*Wh*s,r=wl*s,cur_={x,y,r,u};
      if(prev){
        const a=prev,b=cur_,quad=(k)=>`M${a.x-a.r*k},${a.y.toFixed(1)}L${a.x+a.r*k},${a.y.toFixed(1)}L${b.x+b.r*k},${b.y.toFixed(1)}L${b.x-b.r*k},${b.y.toFixed(1)}Z`;
        E.push(quad(1.22));I.push(quad(1));
        const idx=Math.round((u-cam)/.035);
        if(idx%2===0){const wd=Math.max(.7,2*Math.min(1,s));ST.push(`M${a.x-wd},${a.y.toFixed(1)}L${a.x+wd},${a.y.toFixed(1)}L${b.x+wd*.9},${b.y.toFixed(1)}L${b.x-wd*.9},${b.y.toFixed(1)}Z`);}
        if(u<=curU+.02&&idx%3===1){const wd=Math.max(.9,2.6*Math.min(1,s));GD.push(`M${a.x-wd},${a.y.toFixed(1)}L${a.x+wd},${a.y.toFixed(1)}L${b.x+wd*.9},${b.y.toFixed(1)}L${b.x-wd*.9},${b.y.toFixed(1)}Z`);}
      }
      prev=cur_;
    }
    const ps=roadSvg.children;ps[0].setAttribute('d',E.join(''));ps[1].setAttribute('d',I.join(''));ps[2].setAttribute('d',ST.join(''));ps[3].setAttribute('d',GD.join(''));
    /* порядок: 1) текущий аул, 2) Тайбурыл с облачком, 3) Қобыланды (если есть место), 4) остальные аулы, 5) бонусы и декор. Прячем всегда более поздних, а не персонажей. */
    const pos=[],boxes=[],res=[];   /* boxes — аулы, res — лента, персонажи и облачка (занимают место, но частичное касание аула допустимо) */
    const area=(p,q)=>Math.max(0,Math.min(p.x1,q.x1)-Math.max(p.x0,q.x0))*Math.max(0,Math.min(p.y1,q.y1)-Math.max(p.y0,q.y0));
    const over=(p,q,m)=>Math.min(p.x1,q.x1)-Math.max(p.x0,q.x0)>(m==null?-2:m)&&Math.min(p.y1,q.y1)-Math.max(p.y0,q.y0)>(m==null?-2:m);
    const cand=[];
    aulEls.forEach((e,j)=>{
      const a=e.a,s=Math.exp(-(a.u-cam)),y=yh+G*s,isCur=e.kind==='cur',k=Math.min(SZ(s),.9)*(isCur?1.15:1)*sz.yurt/120,x=cx+(a.L-pan)*Wh*s;
      pos[j]=null;
      if(s<S_CUT||s>1.6||120*k<sz.minW||y+31+(isCur?32*k:0)+3>bot){aulNodes[j].style.visibility='hidden';return;}
      cand.push({j,x,y,k,s,isCur,prim:a.i===cur,box:{x0:x-60*k,x1:x+60*k,y0:y+31-110*k,y1:y+31}});
    });
    cand.sort((p,q)=>(q.prim-p.prim)||(q.s-p.s));
    const showAul=c=>{const el=aulNodes[c.j],e=aulEls[c.j];
      el.style.visibility='';el.style.opacity=(e.kind==='lock'?Math.min(1,.45+c.s*.7):1)*fade(c.y);
      el.style.transform=`translate3d(${c.x.toFixed(1)}px,${c.y.toFixed(1)}px,0) translate(-50%,-72%) scale(${c.k.toFixed(3)})`;
      el.style.zIndex=Math.round(c.y)+(c.isCur?1000:0);pos[c.j]={x:c.x,y:c.y,k:c.k,s:c.s};boxes.push(c.box);};
    /* раскладка персонажа рядом с аулом: за краем дороги; если с одной стороны тесно — пробуем другую */
    /* персонаж «приклеен» к своему аулу: тот же сдвиг, что у аула, постоянный размер (перспектива на персонажей не действует), ноги — на уровне основания юрты */
    const kRef=Math.min(SZ(sz.curS),.9)*1.15*sz.yurt/120,capH=1.5*110*kRef;
    const chLayout=(c,p)=>{
      const h=Math.min(sz.chH,capH),chw=h*c.ratio;
      const half=(c.role.indexOf('current')===0?80:60)*kRef,gap=c.role==='done'?10:14,yb_=p.y+31;
      const sg=c.side==='l'?-1:1,x0=p.x+sg*(half+chw/2+gap),prim=c.ch.id==='taiburyl';
      /* Тайбурыл не исчезает никогда: если у края тесно, прижимаем внутрь карты; остальные при тесноте гаснут */
      const x=prim?Math.max(chw/2+4,Math.min(W-chw/2-4,x0)):x0;
      const sq=prim?0:Math.max(0,chw/2+4-x,x-(W-chw/2-4));
      const box={x0:x-chw/2,x1:x+chw/2,y0:yb_-h,y1:yb_};
      let bub=null;if(c.bw){const left=c.side==='l'?x-chw/2:x+chw/2-c.bw;bub={x0:left,x1:left+c.bw,y0:yb_-h-6-(isMobile()&&c.role==='current'?12:0)-c.bh,y1:yb_-h};}
      return {x,yb:yb_,h,chw,sq,box,bub};
    };
    const hideChar=(el,soft)=>{el.style.opacity='0';el.style.pointerEvents='none';if(!soft)el.style.visibility='hidden';};
    const showChar=(el,c,L,p)=>{
      el.style.visibility='visible';el.style.opacity=fade(p.y);el.style.pointerEvents='';
      el.style.width=L.chw.toFixed(0)+'px';
      el.style.transform=`translate3d(${L.x.toFixed(1)}px,${L.yb.toFixed(1)}px,0) translate(-50%,-100%)`;
      el.style.zIndex=Math.round(p.y)+70;
      const im=el.querySelector('.chr-ph');if(im)im.style.height=L.h.toFixed(0)+'px';
      const bb=el.querySelector('.bub');if(bb){if(c.side==='l'){bb.style.left='0';bb.style.right='auto';}else{bb.style.right='0';bb.style.left='auto';}}
      res.push(L.box);if(L.bub)res.push(L.bub);
    };
    const curC=cand.find(c=>c.prim);
    if(curC){showAul(curC);
      if(curC.isCur){const rib={x0:curC.x-96*curC.k,x1:curC.x+96*curC.k,y0:curC.y+31-110*curC.k-24*curC.k,y1:curC.y+31-110*curC.k+14*curC.k};res.push(rib);}
      /* Тайбурыл — всегда; Қобыланды у текущего аула — только если хватает места */
      charEls.forEach((c,j)=>{
        if(c.at!==cur||c.role.indexOf('current')!==0)return;
        const el=chrNodes[j],L=chLayout(c,curC),tai=c.ch.id==='taiburyl';
        if(L.sq>6||(!tai&&(boxes.concat(res).some(q=>over(L.box,q,10))||(L.bub&&boxes.concat(res).some(q=>over(L.bub,q,10)))))){hideChar(el,true);return;}
        showChar(el,c,L,curC);
      });
    }else charEls.forEach((c,j)=>{if(c.role.indexOf('current')===0)hideChar(chrNodes[j],false);});
    cand.forEach(c=>{if(c.prim)return;const el=aulNodes[c.j],A=(c.box.x1-c.box.x0)*(c.box.y1-c.box.y0);if(boxes.some(q=>over(q,c.box))||res.some(q=>area(q,c.box)>.3*A)){el.style.visibility='hidden';return;}showAul(c);});
    /* персонажи у пройденных аулов — если есть место */
    charEls.forEach((c,j)=>{
      if(c.role.indexOf('current')===0)return;
      const el=chrNodes[j],p=pos[c.at];
      if(!p){hideChar(el,false);return;}
      const L=chLayout(c,p);
      const others=boxes.filter(q=>!(q.x0===p.x-60*p.k&&q.x1===p.x+60*p.k)).concat(res);
      if(p.y+31>bot||L.sq>6||others.some(q=>over(L.box,q,0))||(L.bub&&others.some(q=>over(L.bub,q,0)))){hideChar(el,true);return;}
      showChar(el,c,L,p);
    });
    bonEls.forEach((e,j)=>{
      const el=bonNodes[j],s=Math.exp(-(e.u-cam)),y=yh+G*s;
      const k=Math.min(1,SZ(s)*1.2)*sz.bonus/52,x=cx+(e.L-pan)*Wh*s;
      const bb={x0:x-26*k,x1:x+26*k,y0:y-26*k,y1:y+26*k};
      if(s<S_CUT||s>1.6||y+26*k+(e.st==='locked'?0:40)>bot||boxes.concat(res).some(q=>over(q,bb,-5))){el.style.visibility='hidden';return;}
      el.style.visibility='';el.style.opacity=(e.st==='locked'?.62:1)*fade(y);
      el.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) scale(${k.toFixed(3)})`;
      el.style.zIndex=Math.round(y);
      const cap=el.querySelector('.bcap');if(cap)cap.style.display=s<.42?'none':'';
    });
    decNodes.forEach((el,j)=>{
      const d=dec[j],s=Math.exp(-(d.u-cam)),y=yh+G*s;
      if(!d.ok||s<S_CUT||s>1.5||y>bot){el.style.visibility='hidden';return;}
      const x=cx+(d.L-pan)*Wh*s;if(x<40||x>W-40){el.style.visibility='hidden';return;}
      const base=d.type==='sheep'?46:d.type==='yurt'?58:28,k=Math.min(1.1,s*1.1),dk=k*base,db={x0:x-dk/2-6,x1:x+dk/2+6,y0:y-dk*.9-6,y1:y+6};
      if(boxes.concat(res).some(q=>over(q,db,0))){el.style.visibility='hidden';return;}
      el.style.visibility='';el.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-100%) scale(${(k*base/30).toFixed(3)},${(k*base/30).toFixed(3)})`;
      el.style.opacity=fade(y);el.style.zIndex=Math.round(y);
    });
  }
  /* камера <-> прокрутка: прокрутка вверх = вперёд по дороге */
  const camOfScroll=st=>camStart+(maxScroll-st)/sz.kScroll;
  let raf=0;
  box.onscroll=()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;frame(Math.max(camStart,Math.min(camEnd,camOfScroll(box.scrollTop))));});};
  const camInit=keepCam&&lastCam!=null?lastCam:Math.max(camStart,Math.min(camEnd,w.auls[cur].u+Math.log(sz.curS)));
  box.scrollTop=Math.round(maxScroll-(camInit-camStart)*sz.kScroll);
  frame(camInit);
  requestAnimationFrame(()=>stage.classList.add('ready'));
  MAP={frame,box,W,H};
  /* пересчёт раскладки, если реальный размер контейнера изменился (шрифты, оболочка, поворот экрана, смена меню) */
  if(MAPRO)MAPRO.disconnect();
  const relayout=()=>{if(X.view()!=='map')return;const b=$('mapbox');if(!b)return;if(Math.abs(b.clientWidth-W)>2||Math.abs(b.clientHeight-H)>2){cancelAnimationFrame(roT);roT=requestAnimationFrame(()=>{if(X.view()==='map')renderMap(true);});}};
  if(window.ResizeObserver){MAPRO=new ResizeObserver(relayout);MAPRO.observe(box);}
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(relayout);
  stage.querySelectorAll('.chr img').forEach(im=>{if(!im.complete)im.addEventListener('load',()=>{if(MAP&&MAP.frame&&X.view()==='map')MAP.frame(lastCam);relayout();});});
  window.addEventListener('load',relayout,{once:true});
  /* события */
  const startCur=()=>{X.openLesson(allDone?0:ci);};
  stage.onclick=e=>{
    const bn=e.target.closest('[data-bonus]');
    if(bn){if(bn.classList.contains('locked')){X.toast(tr('bonus.locked'));return;}fx('tap');openBonus(bn.dataset.bonus);return;}
    const ch=e.target.closest('.chr');
    if(ch&&isMobile()){const was=ch.classList.contains('open');stage.querySelectorAll('.chr.open').forEach(x=>x.classList.remove('open'));if(!was)ch.classList.add('open');return;}
    const a=e.target.closest('[data-aul]');
    if(a){const i=+a.dataset.aul;if(X.isGated(i)){sayGate(a);return;}fx('tap');X.openLesson(i);}
  };
  $('startFix').onclick=startCur;$('goPlate').onclick=startCur;
  $('toPath').onclick=()=>X.go('path');$('pathChip').onclick=()=>X.go('path');
  $('listenBtn').onclick=()=>{const i=X.KOR.findIndex(k=>!X.korDone.has(k.id));if(i<0){X.go('tales');return;}const rw=voiceFor(X.KOR[i].id);if(rw)playVoice(X.KOR[i].id);X.openTale(i);};
  $('sndBtn').onclick=e=>{e.stopPropagation();toggleSndPanel();};
  $('tcount').onclick=()=>X.go('tumar');$('tcount').style.cursor='pointer';
  fillRight();
}
const boxHfallback=()=>isMobile()?innerHeight-117:innerHeight-190;
/* закрытый аул: вместо урока — тёплое облачко Тайбурыла (одно на всё приложение) */
let gateT=0;
function sayGate(anchor){
  const nx=X.nextIdx();if(nx==null)return;
  let b=$('gateBub');if(!b){b=document.createElement('div');b.id='gateBub';b.className='gatebub';b.setAttribute('role','status');document.body.appendChild(b);}
  const tai=(CFG.characters.find(c=>c.id==='taiburyl')||{}).img||'assets/characters/taiburyl';
  b.innerHTML=`<picture><source srcset="${esc(tai)}.webp" type="image/webp"><img src="${esc(tai)}.png" alt="" decoding="async"></picture><div class="stitch">${esc(tr('gate.say',{n:nx+1}))}</div>`;
  b.classList.add('on');fx('no');
  clearTimeout(gateT);gateT=setTimeout(()=>b.classList.remove('on'),3200);
}
function refreshMapStates(){if(X.view()==='map')renderMap(true);}

/* ================= правая колонка ================= */
function fillRight(){
  const r=$('rcol');if(!r)return;
  const day=dayGet(),n=X.LESSONS.length,done=doneCount();
  const last=X.LESSONS.map((_,i)=>i).filter(i=>X.isDone(i)).slice(-3).reverse();
  const row=(lbl,a,b)=>`<div class="drow"><b>${esc(lbl)}</b><div class="bar"><span style="width:${Math.min(100,a/b*100)}%"></span></div><i>${esc(tr('day.count',{n:Math.min(a,b),m:b}))}</i></div>`;
  const finished=day.s>=3&&day.r>=1;
  let h=`<section class="card stitch-w" id="cardDay"><div class="stitch"><h2>${esc(tr('day.title'))}</h2>
    <div class="dtask"><span class="dic">${ICO.tri}</span>${row(tr('day.solve'),day.s,3)}</div>
    <div class="dtask"><span class="dic">${BIC.open}</span>${row(tr('day.riddle'),day.r,1)}</div>
    ${(si().n>0||si().had)?`<div class="srow">${ICO.flame}<b>${esc(si().n>0?tr('streak.row',{n:si().n}):tr('streak.restart'))}</b></div>`:''}
    ${finished?`<p class="dgood">${esc(tr('day.done'))}</p>`:''}</div></section>
   <section class="card stitch-w" id="cardTum"><div class="stitch"><h2>${esc(tr('tum.card'))}</h2>
    ${last.length?`<div class="tlast">${last.map(i=>`<button type="button" class="tmini" data-tm="${i}" aria-label="${esc(X.nm(i))}">${X.tumarSVG(i,true)}</button>`).join('')}</div>`:`<p class="tnote">${esc(tr('tum.empty'))}</p>`}
    <p class="tcnt">${esc(tr('tum.total',{n:done,m:n}))}</p>
    <button type="button" class="lnk" id="tumAll">${esc(tr('tum.all'))} →</button></div></section>`;
  if(adultsOn())h+=`<section class="card stitch-w" id="cardPar"><div class="stitch"><h2>${esc(tr('par.title'))}</h2><p class="tnote">${esc(tr('par.lead'))}</p>
    <button type="button" class="btn btn-red wide" id="parOpen">${esc(tr('par.open'))}</button>
    <button type="button" class="btn wide" id="parLogin">${esc(tr('par.login'))}</button><div id="authHome"></div></div></section>`;
  r.innerHTML=h;
  $('tumAll').onclick=()=>X.go('tumar');
  r.querySelectorAll('[data-tm]').forEach(b=>b.onclick=()=>X.go('tumar'));
  const ab=$('adultBtn');
  if($('parOpen'))$('parOpen').onclick=()=>{if(ab)ab.click();};
  if($('parLogin'))$('parLogin').onclick=()=>{if(ab)ab.click();};
  if($('authHome')&&window.TBAuth&&!isMobile())window.TBAuth.mountHome($('authHome'));
}

const CHECK='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';
const LOCK='<svg class="plk" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="#E3B23C" stroke="#4A2E1E" stroke-width="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="#4A2E1E" stroke-width="2.2" stroke-linecap="round"/></svg>';
function renderPath(){
  const ci=curIdx(),allDone=X.nextIdx()==null;
  app.innerHTML=`<div class="sheet paper"><div class="row" style="justify-content:space-between"><h1>${esc(tr('path.title'))}</h1><button type="button" class="btn btn-sm" id="pBack">← ${esc(tr('nav.pathM'))}</button></div>
   <h2 class="sub">${esc(tr('path.all'))}</h2>
   <ol class="plist">${X.LESSONS.map((_,i)=>{const d=X.isDone(i),gt=X.isGated(i),now=!gt&&!d&&!allDone&&i===ci;
    const num=d?`<span class="pn ok">${CHECK}</span>`:`<span class="pn">${i+1}</span>`;
    const tm=`<span class="ptm${d?'':' off'}" aria-hidden="true">${X.tumarSVG(i,d)}${gt?LOCK:''}</span>`;
    const lbl=d?esc(tr('map.done')):gt?esc(tr('map.lockedAria')):now?esc(tr('path.now')):'';
    if(now)return `<li><div class="pitem now" data-i="${i}" role="group">${num}<span class="pmid"><span class="pnm">${esc(aulName(i))}</span><span class="pst">${lbl}</span></span>${tm}<button type="button" class="btn btn-red pgo" data-i="${i}">${PLAY} ${esc(tr('map.start'))}</button></div></li>`;
    return `<li><button type="button" class="pitem ${d?'done':gt?'lock':''}" data-i="${i}"${gt?' aria-disabled="true"':''}>${num}<span class="pmid"><span class="pnm">${esc(aulName(i))}</span><span class="pst">${lbl}</span></span>${tm}</button></li>`;}).join('')}</ol></div>`;
  $('pBack').onclick=()=>X.go('map');
  app.querySelector('.plist').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;const i=+b.dataset.i;if(X.isGated(i)){sayGate(b);return;}X.openLesson(i);};
  fillRight();
}

/* ================= «Ертегілер»: сказки Қорқыт ата и легенды ================= */
let talesTab=0;
function renderTales(){
  const T_=X.t(),tabs=[T_.korT].concat(T_.legTabs);
  let grid='';
  if(talesTab===0)grid=X.KOR.map((k,i)=>{const d=X.korDone.has(k.id);return `<button type="button" class="lcard ${d?'done':''}" data-k="${i}">${X.korIcon(k.icon)}<b>${i+1}. ${esc(k.name[lang()])}</b><small>${esc(k.sub[lang()])} · ${esc(T_.korPages(k.pages.length))}</small><span class="lst">${d?T_.legRead:T_.legOpen+' →'}</span></button>`;}).join('');
  else{const set=talesTab-1,LS=set?X.HLEG:X.LEG;grid=LS.map((lg,i)=>{const d=X.legDone.has(lg.id);return `<button type="button" class="lcard ${d?'done':''}" data-l="${i}"><svg viewBox="-46 -212 92 218" aria-hidden="true">${X.pieceArt(lg.icon)}</svg><b>${i+1}. ${esc(lg.name[lang()])}</b><small>${esc(lg.sub[lang()])}</small><span class="lst">${d?T_.legRead:T_.legOpen+' →'}</span></button>`;}).join('');}
  app.innerHTML=`<div class="sheet paper"><h1>${esc(tr('nav.tales'))}</h1>
   <div class="tabs" role="tablist">${tabs.map((x,i)=>`<button type="button" role="tab" data-tab="${i}" aria-selected="${i===talesTab}" ${i===talesTab?'aria-current="true"':''}>${esc(x)}</button>`).join('')}</div>
   <p class="lead">${esc(talesTab===0?T_.korLead:talesTab===1?T_.legLead:T_.hlegLead)}</p><div class="lgrid">${grid}</div></div>`;
  app.querySelector('.tabs').onclick=e=>{const b=e.target.closest('[data-tab]');if(b){talesTab=+b.dataset.tab;renderTales();}};
  app.querySelector('.lgrid').onclick=e=>{
    const k=e.target.closest('[data-k]');if(k){X.openTale(+k.dataset.k);return;}
    const l=e.target.closest('[data-l]');if(l)X.openLegend(+l.dataset.l,talesTab-1);
  };
}

/* ================= первый экран ================= */
const PROG_KEYS=['tb-prog','tb-aprog','tb-kor','tb-leg','tb-pz','tb-ald','tb-aul','tb-path','tb-bonus'];
function isNewVisitor(){if(lget('tb-intro')==='1')return false;return !PROG_KEYS.some(k=>{const v=lget(k);return v&&v!=='[]'&&v!=='0'&&v!=='{"done":[]}';});}
function renderIntro(){
  const base=(CFG.characters.find(c=>c.id==='taiburyl')||{}).img||'assets/characters/taiburyl';
  const kob=(CFG.characters.find(c=>c.id==='kobylandy')||{}).img||'assets/characters/kobylandy';
  app.innerHTML=`<div class="intro"><div class="intro-lang" role="group" aria-label="${esc(tr('snd.lang'))}">
     <button type="button" data-lg="kz" aria-pressed="${lang()==='kz'}">${esc(tr('lang.kk'))}</button><button type="button" data-lg="ru" aria-pressed="${lang()==='ru'}">${esc(tr('lang.ru'))}</button></div>
   <h1 class="promise">${esc(tr('first.promise'))}</h1>
   <div class="iscene${RM?' end':''}" id="iscene">
     <div class="isky"></div>
     <svg class="imts" viewBox="0 0 800 200" preserveAspectRatio="none" aria-hidden="true"><path d="M0 200V120L90 60L150 105L250 20L350 100L420 55L520 120L620 40L720 100L800 70V200Z" fill="#9A9CC8"/><path d="M250 20L228 60L246 52L262 66L278 52L296 60Z" fill="#fff"/><path d="M620 40L600 76L618 68L632 80L646 66L662 76Z" fill="#fff"/></svg>
     <svg class="isun" viewBox="-60 -60 120 120" aria-hidden="true"><g stroke="#F3A83B" stroke-width="5" stroke-linecap="round">${[...Array(12)].map((_,i)=>`<path d="M0 -44V-56" transform="rotate(${i*30})"/>`).join('')}</g><circle r="34" fill="#F7B040" stroke="#E58E26" stroke-width="3"/></svg>
     <div class="iground"></div>
     <div class="iyurt y1">${yurtSVG('done')}</div><div class="iyurt y2">${yurtSVG('cur')}</div>
     <picture class="itai"><source srcset="${esc(base)}.webp" type="image/webp"><img src="${esc(base)}.png" alt="${esc(LL({kz:'Тайбурыл',ru:'Тайбурыл'}))}" decoding="async"></picture>
     <picture class="ikob"><source srcset="${esc(kob)}.webp" type="image/webp"><img src="${esc(kob)}.png" alt="${esc(LL({kz:'Қобыланды',ru:'Қобыланды'}))}" decoding="async"></picture>
     <div class="ibub"><div class="stitch">${esc(tr('first.tai'))}</div></div>
     <button type="button" class="iskip" id="iSkip">${esc(tr('first.skip'))}</button>
   </div>
   <button type="button" class="startbig" id="iStart">${esc(tr('first.start'))}</button>
   <p class="inote">${esc(tr('first.note'))}</p></div>`;
  const sc=$('iscene');
  sc.querySelectorAll('img').forEach(im=>{im.onerror=()=>{im.closest('picture').style.visibility='hidden';};});
  $('iSkip').onclick=()=>{sc.classList.add('end');$('iSkip').hidden=true;};
  const to=setTimeout(()=>{const s=$('iSkip');if(s)s.hidden=true;},RM?0:5200);
  if(RM)$('iSkip').hidden=true;
  $('iStart').onclick=()=>{clearTimeout(to);lset('tb-intro','1');const again=introReplay||lget('tb-tut')!=='1';introReplay=false;X.go('map');if(again)setTimeout(startTutorial,400);};
  app.querySelector('.intro-lang').onclick=e=>{const b=e.target.closest('[data-lg]');if(b)X.setLang(b.dataset.lg);};
}

/* ================= панель «Дыбыс» ================= */
function sndPanelHTML(){
  const sl=(k,lbl,extra)=>`<div class="sl"><label for="vol-${k}"><span>${esc(lbl)}</span><b id="volv-${k}">${Math.round(SND.vol[k]*100)}%</b></label>
    <input type="range" id="vol-${k}" min="0" max="100" step="5" value="${Math.round(SND.vol[k]*100)}" data-vk="${k}" aria-label="${esc(lbl)}">${extra||''}</div>`;
  return `<div class="stitch"><div class="sp-h"><h2>${esc(tr('snd.title'))}</h2><button type="button" class="pbtn dark" id="spOnOff">${esc(SND.on?tr('snd.off'):tr('snd.on'))}</button></div>
   ${sl('m',tr('snd.music'))}${sl('v',tr('snd.voice'),`<small class="sp-soon">${esc(tr('snd.voiceSoon'))}</small>`)}${sl('f',tr('snd.fx'))}
   <div class="sl lg"><span class="lgl">${esc(tr('snd.lang'))}</span><div class="lgb" role="group"><button type="button" data-lg="kz" aria-pressed="${lang()==='kz'}">${esc(tr('lang.kk'))}</button><button type="button" data-lg="ru" aria-pressed="${lang()==='ru'}">${esc(tr('lang.ru'))}</button></div></div>
   <button type="button" class="lnk" id="spIntro">${esc(tr('nav.intro'))}</button><div class="sp-foot">${footLinks()}</div>${adultsOn()&&isMobile()?'<div id="authHomeP"></div>':''}</div>`;
}
let spOpen=false;
function ensurePanel(){
  let p=$('sndp');
  if(!p){p=document.createElement('div');p.id='sndp';p.className='sndp card';p.setAttribute('role','dialog');p.setAttribute('aria-label',tr('snd.title'));p.hidden=true;$('shell').appendChild(p);
    p.addEventListener('input',e=>{const r=e.target.closest('[data-vk]');if(!r)return;const k=r.dataset.vk;SND.vol[k]=+r.value/100;$('volv-'+k).textContent=r.value+'%';saveSnd();applyVol();if(k==='m')syncMusic();if(k==='f')fx('ok');});
    p.addEventListener('click',e=>{
      e.stopPropagation();
      if(e.target.closest('#authHomeP')){closeSndPanel();return;}
      if(e.target.closest('#spOnOff')){SND.on=!SND.on;SND.started=true;if(!SND.ctx)unlock();saveSnd();syncMusic();if(SND.on)fx('ok');p.innerHTML=sndPanelHTML();mountPanelExtras(p);syncSndBtns();return;}
      const lg=e.target.closest('[data-lg]');if(lg){X.setLang(lg.dataset.lg);return;}
      if(e.target.closest('#spIntro')){closeSndPanel();introReplay=true;X.go('intro');}
    });
    document.addEventListener('click',e=>{if(spOpen&&!e.target.closest('#sndp')&&!e.target.closest('#sndBtn')&&!e.target.closest('#sndBtnM')&&!e.target.closest('#sndBtnS'))closeSndPanel();});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&spOpen)closeSndPanel();});
  }
  return p;
}
function mountPanelExtras(p){const h=p.querySelector('#authHomeP');if(h&&window.TBAuth)window.TBAuth.mountHome(h);}
function toggleSndPanel(){spOpen?closeSndPanel():openSndPanel();}
function openSndPanel(){const p=ensurePanel();p.innerHTML=sndPanelHTML();mountPanelExtras(p);p.setAttribute('aria-label',tr('snd.title'));p.hidden=false;spOpen=true;
  const b=['sndBtn','sndBtnM','sndBtnS'].map($).find(x=>x&&x.offsetParent!==null);
  if(b){const r=b.getBoundingClientRect();p.style.top=Math.round(r.bottom+8)+'px';p.style.right=Math.max(8,Math.round(innerWidth-r.right))+'px';}
  document.querySelectorAll('#sndBtn,#sndBtnM,#sndBtnS').forEach(b=>b.setAttribute('aria-expanded','true'));}
function closeSndPanel(){const p=$('sndp');if(p)p.hidden=true;spOpen=false;document.querySelectorAll('#sndBtn,#sndBtnM,#sndBtnS').forEach(b=>b.setAttribute('aria-expanded','false'));}
function syncSndBtns(){document.querySelectorAll('#sndBtn,#sndBtnM,#sndBtnS').forEach(b=>{b.innerHTML=SND.on?ICO.spk:ICO.spkOff;});}

/* ================= оболочка: меню, шапка телефона ================= */
const SEL={map:'path',lesson:'path',path:'path',play:'play',tasks:'tasks',trials:'tasks',aldar:'tasks',tales:'tales',korkyt:'tales',ktale:'tales',legends:'tales',legend:'tales',
  tumar:'tumars',amap:'aldar',alesson:'aldar',adult:'adults',group:'adults',parent:'adults',teacher:'adults'};
const GO={path:'map',play:'play',tasks:'tasks',tales:'tales',tumars:'tumar',aldar:'amap'};
/* вызывается ДО отрисовки раздела: оболочка (меню, правая колонка) должна уже иметь итоговый вид, иначе карта измерит чужую ширину */
function prepare(v){const sh=$('shell');if(!sh)return;sh.dataset.view=v==='intro'?'intro':(v==='map'||v==='path')?'map':'page';const rc=$('rcol');if(rc)rc.hidden=!(v==='map'||v==='path');}
function shell(){
  const sh=$('shell');if(!sh)return;
  const v=X.view();
  sh.dataset.view=v==='intro'?'intro':(v==='map'||v==='path')?'map':'page';
  const sel=SEL[v]||'path';
  const items=[['path',tr('nav.path')],['play',tr('nav.play')],['tasks',tr('nav.tasks')],['tales',tr('nav.tales')],['tumars',tr('nav.tumars')],['aldar',tr('nav.aldar')]];
  $('nav').innerHTML=items.map(([k,l])=>`<button type="button" data-v="${k}" ${sel===k?'aria-current="true"':''}>${ICO[k]}<span>${esc(l)}</span></button>`).join('');
  $('nav').setAttribute('aria-label',tr('aria.menu'));
  const adults=adultsOn();
  const b4=adults?['adults',tr('nav.adults')]:['tumars',tr('nav.tumars')];
  const bi=[['path',tr('nav.pathM')],['play',tr('nav.play')],['tales',tr('nav.tales')],b4];
  $('bnav').innerHTML=bi.map(([k,l])=>`<button type="button" data-v="${k}" ${sel===k?'aria-current="true"':''}>${ICO[k]}<span>${esc(l)}</span></button>`).join('');
  $('bnav').setAttribute('aria-label',tr('aria.menuBottom'));
  /* шапка телефона */
  const done=doneCount();
  $('mtc').innerHTML=`${ICO.tri}<b>${esc(tr('hdr.tumars',{n:done}))}</b>`;
  $('mtc').setAttribute('aria-label',tr('nav.tumars')+': '+done);
  ['sndBtnM','sndBtnS'].forEach(i=>$(i).setAttribute('aria-label',tr('aria.sound')));syncSndBtns();
  const sm=$('streakM'),sn=si().n;if(sm){sm.hidden=sn<1;sm.innerHTML=ICO.flame+'<b>'+sn+'</b>';sm.title=tr('streak.label',{n:sn});sm.setAttribute('aria-label',tr('streak.label',{n:sn}));}
  const stt=$('streak');if(stt){stt.hidden=sn<1;stt.innerHTML=ICO.flame+'<b>'+sn+'</b>';stt.title=tr('streak.label',{n:sn});}
  const ft=$('foot');if(ft)ft.innerHTML=esc(X.t().foot)+' · '+footLinks();
  const bi2=$('brandIco'),bm=$('brandIcoM');if(bi2&&bm)bm.innerHTML=bi2.innerHTML;
  $('rcol').hidden=!(v==='map'||v==='path');
  const sp=$('sndp');if(sp&&!sp.hidden){sp.innerHTML=sndPanelHTML();mountPanelExtras(sp);}
  sh.classList.toggle('has-adults',adults);
  syncMusic();
}
function navClick(e){
  const b=e.target.closest('[data-v]');if(!b)return;const k=b.dataset.v;unlock();
  if(k==='adults'){const ab=$('adultBtn');if(ab)ab.click();return;}
  if(k==='aldar')X.setMode('aldar');else if(GO[k]&&k!=='path')X.setMode('chess');
  X.go(GO[k]);
}
/* ================= туториал: 5 шагов, ведёт Тайбурыл. Показывается один раз после первого экрана (tb-tut) ================= */
let introReplay=false;
function tutSteps(){
  const vis=l=>l.map(s=>document.querySelector(s)).find(e=>e&&e.getClientRects().length>0);
  return [
   {t:'tut.1',el:()=>document.querySelector('.aul.cur')||document.querySelector('.aul:not(.lock)'),pad:26},
   {t:'tut.2',el:()=>vis(['#startFix','#goPlate']),pad:8},
   {t:'tut.3',el:()=>vis(['#nav [data-v=play]','#bnav [data-v=play]']),pad:6},
   {t:'tut.4',el:()=>vis(['#nav [data-v=tales]','#bnav [data-v=tales]']),pad:6},
   {t:'tut.5',el:()=>vis(['#nav [data-v=tumars]','#bnav [data-v=tumars]','#mtc']),pad:6}
  ];
}
function startTutorial(){
  if(X.view()!=='map'||$('tut'))return;
  const steps=tutSteps();let i=0;
  const tai=(CFG.characters.find(c=>c.id==='taiburyl')||{}).img||'assets/characters/taiburyl';
  const o=document.createElement('div');o.id='tut';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label',tr('nav.intro'));
  o.innerHTML=`<div class="tut-hole" id="tutHole"></div><div class="tut-card stitch-w" id="tutCard"><div class="tut-in"><picture class="tut-ph"><source srcset="${esc(tai)}.webp" type="image/webp"><img src="${esc(tai)}.png" alt="" decoding="async"></picture>
   <div class="tut-tx"><p id="tutTx" aria-live="polite"></p><div class="tut-row"><span id="tutCt"></span><button type="button" class="btn btn-sm" id="tutSkip">${esc(tr('tut.skip'))}</button><button type="button" class="btn btn-red" id="tutNext"></button></div></div></div></div>`;
  document.body.appendChild(o);
  const finish=()=>{lset('tb-tut','1');window.removeEventListener('resize',place);document.removeEventListener('keydown',key);o.remove();};
  const key=e=>{if(e.key==='Escape')finish();else if(e.key==='Enter'){e.preventDefault();next();}};
  const place=()=>{
    const s=steps[i],el=s.el();const hole=$('tutHole'),card=$('tutCard');if(!card)return;
    const W=innerWidth,H=innerHeight;let r=null;
    if(el){const q=el.getBoundingClientRect();if(q.width>0)r={l:q.left-s.pad,t:q.top-s.pad,w:q.width+s.pad*2,h:q.height+s.pad*2};}
    if(r){hole.style.cssText=`left:${r.l}px;top:${r.t}px;width:${r.w}px;height:${r.h}px`;hole.hidden=false;}else hole.hidden=true;
    const cw=Math.min(340,W-20);card.style.width=cw+'px';const ch=card.offsetHeight;
    let left=r?r.l+r.w/2-cw/2:(W-cw)/2;left=Math.max(10,Math.min(left,W-cw-10));
    let top=r?(r.t+r.h+14+ch<=H-8?r.t+r.h+14:r.t-14-ch):(H-ch)/2;top=Math.max(8,Math.min(top,H-ch-8));
    card.style.left=left+'px';card.style.top=top+'px';
  };
  const show=()=>{
    $('tutTx').textContent=tr(steps[i].t);$('tutCt').textContent=tr('tut.count',{n:i+1});
    $('tutNext').textContent=i===steps.length-1?tr('tut.done'):tr('tut.next');
    $('tutSkip').hidden=i===steps.length-1;place();$('tutNext').focus({preventScroll:true});
  };
  const next=()=>{fx('tap');if(i>=steps.length-1){finish();return;}i++;show();};
  $('tutNext').onclick=next;$('tutSkip').onclick=finish;
  window.addEventListener('resize',place);document.addEventListener('keydown',key);
  show();
}
function placeChips(){const w=$('whoChip');if(!w)return;const mt=$('mtop'),foot=document.querySelector('.snav-foot');
  if(isMobile()){if(w.parentNode!==mt)mt.insertBefore(w,$('mtc'));}else if(w.parentNode!==foot)foot.insertBefore(w,$('adultBtn'));}
function init(ctx){
  X=ctx;
  placeChips();if(window.matchMedia)matchMedia('(max-width:759px)').addEventListener('change',()=>{placeChips();if(X.view()==='map'||X.view()==='path')X.render();});
  $('nav').onclick=navClick;$('bnav').onclick=navClick;
  $('home').onclick=()=>X.go('map');
  $('mbrand').onclick=()=>X.go('map');
  $('mtc').onclick=()=>X.go('tumar');
  $('sndBtnM').onclick=e=>{e.stopPropagation();toggleSndPanel();};
  $('sndBtnS').onclick=e=>{e.stopPropagation();toggleSndPanel();};
  document.querySelector('.snav-orn').innerHTML=ORN;
  applyVol();
}
/* на телефоне «Есептер» и «Алдар Көсе» лежат внутри «Ойын» */
function mobileLinks(){
  if(!isMobile()||X.view()!=='play'||$('altLinks'))return;
  const host=app_().firstElementChild;if(!host)return;
  const d=document.createElement('div');d.id='altLinks';d.className='altlinks';
  d.innerHTML=`<button type="button" class="btn" data-go="tasks">${esc(tr('nav.tasks'))}</button><button type="button" class="btn" data-go="aldar">${esc(tr('nav.aldar'))}</button>`;
  host.insertBefore(d,host.firstChild);
  d.onclick=e=>{const b=e.target.closest('[data-go]');if(!b)return;if(b.dataset.go==='aldar'){X.setMode('aldar');X.go('amap');}else{X.setMode('chess');X.go('tasks');}};
}
const app_=()=>$('app');
/* страховка для Safari: если после показа раздела высота контейнера оказалась пустой, заставляем браузер пересчитать вёрстку */
function guardLayout(){
  if(X.view()==='map'||X.view()==='intro')return;
  const a=$('app'),fix=()=>{if(a.getBoundingClientRect().height<200){a.style.display='none';void a.offsetHeight;a.style.display='';}};
  requestAnimationFrame(()=>{fix();setTimeout(fix,120);});
}
function afterRender(){shell();mobileLinks();guardLayout();}
function setTab(i){talesTab=i;}
window.TBR={prepare,sayGate,startTutorial,init,afterRender,setTab,renderMap,renderPath,renderTales,renderIntro,isNewVisitor,onSolve,fx,playVoice,syncMusic,
  markIntroSeen(){lset('tb-intro','1');}};
})();
