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
function refreshMapStates(){if(X.view()==='map')renderMap(true);}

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
const TOPPAD=300;const botPad=()=>isMobile()?175:210;
let mapGeo=null;
const boxH=()=>innerWidth<760?innerHeight-117:innerHeight-170;
/* шаг между аулами зависит от высоты окна: на экране помещаются текущий, 2 пройденных и 2–3 следующих аула */
const spacing=()=>isMobile()?128:Math.round(Math.max(128,Math.min(170,(boxH()-150)/4)));
/* аулы впереди идут чуть теснее: дорога «уходит вдаль к горам» */
function geometry(){
  const n=X.LESSONS.length,ci=curIdx(),SP=spacing();
  const ys=[0];for(let i=1;i<n;i++)ys.push(ys[i-1]+(i>ci?SP*Math.max(.78,1-.04*(i-ci)):SP));
  const BOTPAD=botPad(),H=TOPPAD+ys[n-1]+BOTPAD;
  const bw=innerWidth>=1000?innerWidth-640:innerWidth>=760?innerWidth-270:innerWidth,amp=bw<520?12:bw<760?17:22,jit=[0,3,-2,4,-3,2];
  const mob=isMobile();
  const auls=X.LESSONS.map((_,i)=>({i,y:Math.round(H-BOTPAD-ys[i]),x:mob?50+(i%2?1:-1)*Math.min(13,6*Math.abs(i-ci)):50+(i%2?1:-1)*(amp+jit[i%6]*.6)}));
  const bon=CFG.bonuses.filter(b=>b.after>=1&&b.after<n).map(b=>{const a=auls[b.after-1],c=auls[b.after],t=b.after-1===ci?.62:.5;const bx=a.x+(c.x-a.x)*t;return {b,rx:bx,x:mob?(b.after%2?79:21):bx,y:Math.round(a.y+(c.y-a.y)*t)};});
  return {H,auls,bon,SP};
}
function roadD(pts){
  let d=`M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(1)}`;
  for(let i=0;i<pts.length-1;i++){
    const p0=pts[i-1]||pts[i],p1=pts[i],p2=pts[i+1],p3=pts[i+2]||p2;
    const c1=[p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6],c2=[p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6];
    d+=` C${c1[0].toFixed(2)},${c1[1].toFixed(1)} ${c2[0].toFixed(2)},${c2[1].toFixed(1)} ${p2[0].toFixed(2)},${p2[1].toFixed(1)}`;
  }
  return d;
}
const rng0=s=>()=>{s=(s*16807)%2147483647;return s/2147483647;};
/* небо, горы и холмы — «приклеены» к верху окна карты (position:sticky); степь с травой, овцами и юртами едет под ними и скрывается за горами */
function backdrop(){
  const cl=(x,y,sc,dur)=>`<svg class="cloud" style="left:${x}%;top:${y}px;width:${130*sc}px;animation-duration:${dur}s" viewBox="0 0 130 50" aria-hidden="true"><path d="M14 44C-4 44-4 20 14 20C16 4 40 -2 52 12C60 0 90 2 94 20C112 18 124 30 118 44Z" fill="#fff" stroke="#E6EEF0" stroke-width="2"/></svg>`;
  const bird=(x,y)=>`<svg class="bird" style="left:${x}%;top:${y}px" viewBox="0 0 40 16" aria-hidden="true"><path d="M2 12Q10 0 20 10Q30 0 38 12" fill="none" stroke="#3A3A4A" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  return `<div class="backdrop"><div class="sky"></div>
   <svg class="sun" viewBox="-60 -60 120 120" aria-hidden="true"><g stroke="#F3A83B" stroke-width="5" stroke-linecap="round">${[...Array(12)].map((_,i)=>`<path d="M0 -44V-56" transform="rotate(${i*30})"/>`).join('')}</g><circle r="34" fill="#F7B040" stroke="#E58E26" stroke-width="3"/></svg>
   ${cl(8,50,1,70)+cl(52,100,.8,90)+cl(30,150,.6,110)+cl(74,20,.7,100)}${bird(38,110)+bird(44,90)+bird(68,140)}
   <svg class="mts" viewBox="0 0 800 300" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 300V190L90 120L150 175L250 40L350 160L420 100L520 205L600 90L700 165L800 110V300Z" fill="#9A9CC8"/>
    <path d="M250 40L224 84L246 74L262 92L276 74L296 84Z" fill="#fff"/><path d="M600 90L580 126L598 118L612 132L626 116L642 126Z" fill="#fff"/><path d="M90 120L72 150L90 144L102 154L116 142L128 150Z" fill="#fff"/>
    <path d="M0 300V240L130 190L260 245L400 200L540 250L680 200L800 240V300Z" fill="#8A8CB8" opacity=".6"/></svg>
   <svg class="hills" viewBox="0 0 800 120" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 120V54C90 22 170 30 260 52C360 76 440 28 540 36C640 44 720 62 800 40V120Z" fill="#B9B88C"/>
    <path d="M0 120V82C110 54 210 70 320 84C430 98 520 60 620 66C700 71 760 84 800 78V120Z" fill="#D4BB82"/>
    <path d="M0 120V104C140 90 260 106 400 100C540 94 680 108 800 98V120Z" fill="#E3BF7C"/></svg></div>`;
}
function roadX(seq,y){for(let i=0;i<seq.length-1;i++){const a=seq[i],b=seq[i+1];if(y<=a.y&&y>=b.y){const t=(a.y-y)/(a.y-b.y||1);return a.x+(b.x-a.x)*t;}}return 50;}
function decor(g,seq){
  const mob=isMobile(),H=g.H,rng=rng0(11);let s='';
  let k=0;
  for(let y=(mob?TOPPAD+90:TOPPAD-20);y<H-(mob?botPad()-30:30);y+=(mob?58:64)){
    k++;
    const rx=roadX(seq,y);
    /* места по краям степи, подальше от дороги */
    const slots=(mob?[11,22,78,86]:[7,17,83,93]).filter(x=>Math.abs(x-rx)>(mob?24:22));
    if(!slots.length)continue;
    const x=slots[Math.floor(rng()*slots.length)]+(rng()-.5)*4;
    if(k%4===0)s+=`<svg class="sheep" style="left:${x.toFixed(1)}%;top:${y}px" viewBox="0 0 50 30" aria-hidden="true"><ellipse cx="24" cy="15" rx="17" ry="11" fill="#fff" stroke="#2A1E1A" stroke-width="2"/><circle cx="42" cy="13" r="6" fill="#2A1E1A"/><path d="M14 24v5M32 24v5" stroke="#2A1E1A" stroke-width="2.4" stroke-linecap="round"/></svg>`;
    else if(k%7===0)s+=`<svg class="fyurt" style="left:${x.toFixed(1)}%;top:${y}px;width:46px" viewBox="0 0 100 92" aria-hidden="true"><path d="M10 84V52Q10 30 50 12Q90 30 90 52V84Z" fill="${k%2?'#2D4D9B':'#FBF1D6'}" stroke="#4A2E1E" stroke-width="3"/><path d="M10 58h80v12H10z" fill="${k%2?'#FBF1D6':'#B23A2E'}" stroke="#4A2E1E" stroke-width="2.4"/><circle cx="50" cy="11" r="4" fill="#E3B23C"/></svg>`;
    else s+=`<svg class="grass" style="left:${x.toFixed(1)}%;top:${y}px" viewBox="0 0 30 26" aria-hidden="true"><path d="M3 24Q4 12 0 4M15 24Q15 10 15 0M27 24Q26 12 30 4" fill="none" stroke="#B88A3A" stroke-width="2.6" stroke-linecap="round"/></svg>`;
  }
  return s;
}
function characterHTML(ch,pt,role,idxForLine,sideOv,fin){
  const lines=fin?(ch.finishLines||[]):(ch.lines||[]);let line=null;
  if(role==='current')line=lines[Math.min(idxForLine,lines.length-1)];else if(lines.length)line=lines[idxForLine%lines.length];
  const side=sideOv||(pt.x>50?'l':'r');
  const base=ch.img;
  return `<div class="chr ${role} ${side}" style="left:${pt.x.toFixed(1)}%;top:${pt.y}px" data-ch="${esc(ch.id)}">
   ${ch.bubble&&line?`<div class="bub"><div class="stitch">${esc(LL(line))}</div></div>`:''}
   <picture><source srcset="${esc(base)}.webp" type="image/webp"><img src="${esc(base)}.png" alt="${esc(LL(ch.alt))}" loading="lazy" decoding="async" data-ph="${esc((LL(ch.alt)||'?').charAt(0))}"></picture></div>`;
}
/* персонажи не должны выходить за края карты: после вёрстки сдвигаем внутрь */
const si=()=>X.streakInfo?X.streakInfo():{n:0,had:false};
function streakChip(){const n=si().n;return n>0?`<span class="schip" title="${esc(tr('streak.label',{n}))}" aria-label="${esc(tr('streak.label',{n}))}">${ICO.flame}<b>${n}</b></span>`:'';}
const footLink=(f,k)=>`<a href="${f}.html#${lang()==='kz'?'kk':'ru'}">${esc(tr(k))}</a>`;
const footLinks=()=>footLink('privacy','foot.privacy')+' · '+footLink('licenses','foot.licenses');
function fitChars(sc){
  const W=sc.clientWidth;
  sc.querySelectorAll('.chr').forEach(c=>{
    const img=c.querySelector('img,.chr-ph');if(!img)return;
    const r=c.getBoundingClientRect(),b=sc.getBoundingClientRect();
    const l=r.left-b.left,rt=b.right-r.right;
    let dx=0;if(rt<6)dx=rt-6;else if(l<6)dx=6-l;
    if(dx)c.style.marginLeft=Math.round(dx)+'px';
    const bub=c.querySelector('.bub');
    if(bub){const q=bub.getBoundingClientRect();let d=0;if(q.right>b.right-6)d=b.right-6-q.right;else if(q.left<b.left+6)d=b.left+6-q.left;if(d)bub.style.marginLeft=Math.round(d)+'px';}
  });
}
function renderMap(keepScroll){
  const prevScroll=keepScroll&&$('mapbox')?$('mapbox').scrollTop:0;
  const L_=lang(),n=X.LESSONS.length,done=doneCount(),ci=curIdx(),allDone=X.nextIdx()==null;
  const g=geometry();mapGeo=g;
  const bset=bDone();
  /* дорога */
  const seq=[];g.auls.forEach((a,i)=>{seq.push({x:a.x,y:a.y});const bb=g.bon.find(q=>q.b.after===i+1);if(bb)seq.push({x:bb.rx,y:bb.y});});
  const pts=seq.map(p=>[p.x,p.y]);
  const doneIdx=allDone?pts.length-1:seq.findIndex(p=>p.y===g.auls[ci].y);
  const dAll=roadD(pts),dDone=doneIdx>=1?roadD(pts.slice(0,doneIdx+1)):'';
  let nodes='';
  g.auls.forEach(a=>{
    const i=a.i,isDone=X.isDone(i),gated=X.isGated(i),cur=!allDone&&i===ci&&!gated;
    const kind=cur?'cur':isDone?'done':'lock';
    const dist=Math.max(0,i-ci);const sc=kind==='lock'?Math.max(isMobile()?.82:.55,1-.07*dist):1;
    const op=kind==='lock'?Math.max(isMobile()?.5:.28,.7-.06*dist):1;
    const label=`${i+1}. ${aulName(i)}${isDone?', '+tr('map.done'):gated?', '+tr('map.lockedAria'):''}`;
    nodes+=`<button type="button" class="aul ${kind}" data-aul="${i}" style="left:${a.x.toFixed(1)}%;top:${a.y}px;--sc:${sc};--op:${op}" aria-label="${esc(label)}"${gated?' aria-disabled="true"':''}>
      ${cur?`<span class="ring" aria-hidden="true"></span><span class="rib" aria-hidden="true">${esc(tr('map.ribbon',{n:i+1,name:aulName(i)}))}</span>`:''}
      ${yurtSVG(kind)}
      ${cur?`<span class="gobtn" data-start="1">${PLAY} ${esc(tr(allDone?'map.replay':'map.start'))}</span>`:''}</button>`;
  });
  g.bon.forEach(q=>{
    const st=bset.has(q.b.id)?'done':X.isDone(q.b.after-1)?'open':'locked';
    const rw=rewardInfo(q.b.reward);
    const cap=st==='open'?(q.b.type==='task'?tr('bonus.openTask'):tr('bonus.open')):st==='done'?tr('bonus.done'):'';
    const dist=Math.max(0,q.b.after-1-ci);
    nodes+=`<button type="button" class="bonus ${st}${q.x>50?' left':''}" data-bonus="${esc(q.b.id)}" style="left:${q.x.toFixed(1)}%;top:${q.y}px;${st==='locked'?`--op:${Math.max(.3,.6-.05*dist)}`:''}" aria-label="${esc((q.b.type==='task'?tr('bonus.task'):tr('bonus.riddle'))+(cap?': '+cap:': '+tr('bonus.locked')))}"${st==='locked'?' aria-disabled="true"':''}>
      <span class="bdisc">${BIC[st]}</span>${cap?`<span class="bcap">${esc(cap)}</span>`:''}</button>`;
  });
  /* персонажи: Тайбурыл — сбоку от текущего аула (облачко над ним), Қобыланды — у пройденных; если пройденных нет, у текущего с другой стороны */
  let chars='';
  const cur=g.auls[allDone?n-1:ci];
  const outer=cur.x<50?'l':'r',inner=cur.x<50?'r':'l';
  const mainSide=outer,otherSide=inner;
  const doneAuls=g.auls.filter(a=>X.isDone(a.i)&&a.i<(allDone?n-1:ci)).slice(-2);
  (CFG.characters||[]).forEach(ch=>{
    if(ch.place==='current')chars+=characterHTML(ch,cur,'current',cur.i,mainSide,allDone);
    else if(ch.place==='done'){
      if(doneAuls.length)doneAuls.forEach((a,k)=>{chars+=characterHTML(ch,{x:a.x,y:a.y+40},'done',a.i+k,a.x<50?'l':'r');});
      else if(ch.atStart!==false)chars+=characterHTML(Object.assign({},ch,{lines:ch.startLines||[]}),cur,'current start',0,otherSide);
    }else if(ch.place&&ch.place.aul&&g.auls[ch.place.aul-1]){chars+=characterHTML(ch,g.auls[ch.place.aul-1],'fixed',ch.place.aul-1);}
  });
  const shownN=allDone?n:ci+1;
  const nameCur=aulName(ci);
  app.innerHTML=`<div class="mapview">
   <header class="plate stitch-w" id="plate">
     <div class="plate-in">
      <div class="plate-t"><small>${esc(tr('hdr.aul',{n:shownN,d:done}))}</small><button type="button" class="plate-name" id="toPath">${esc(nameCur)}</button></div>
      <div class="plate-r">
       ${streakChip()}<span class="tcount" id="tcount">${ICO.tri}<b>${esc(tr('hdr.tumars',{n:done}))}</b></span>
       <button type="button" class="pbtn" id="listenBtn">${esc(tr('hdr.listen'))}</button>
       <button type="button" class="rnd" id="sndBtn" aria-haspopup="dialog" aria-expanded="false" aria-label="${esc(tr('aria.sound'))}">${SND.on?ICO.spk:ICO.spkOff}</button>
      </div></div></header>
   <div class="mapbox" id="mapbox"><div class="mapfade" aria-hidden="true"></div><button type="button" class="pathchip" id="pathChip" aria-label="${esc(tr('path.all'))}" title="${esc(tr('path.all'))}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg></button><div class="mscene" id="mscene" style="height:${g.H}px">
      ${decor(g,seq)}
      ${backdrop()}
      <svg class="road" viewBox="0 0 100 ${g.H}" preserveAspectRatio="none" aria-hidden="true">
        <path d="${dAll}" class="r-edge"/><path d="${dAll}" class="r-fill"/><path d="${dAll}" class="r-stitch"/>
        ${dDone?`<path d="${dDone}" class="r-done"/>`:''}</svg>
      ${nodes}${chars}
      ${isMobile()?`<div class="mapfoot">${footLinks()}</div>`:''}
   </div></div>
   <button type="button" class="startfix" id="startFix">${PLAY} ${esc(tr(allDone?'map.replay':'map.start'))}</button>
  </div>`;
  const box=$('mapbox'),sc=$('mscene');
  sc.querySelectorAll('img[data-ph]').forEach(im=>{im.onerror=()=>{const ph=document.createElement('span');ph.className='chr-ph';ph.textContent=im.dataset.ph;im.closest('picture').replaceWith(ph);};});
  const startCur=()=>{X.openLesson(allDone?0:ci);};
  sc.onclick=e=>{
    const bn=e.target.closest('[data-bonus]');
    if(bn){if(bn.classList.contains('locked')){X.toast(tr('bonus.locked'));return;}fx('tap');openBonus(bn.dataset.bonus);return;}
    const ch=e.target.closest('.chr');
    if(ch&&isMobile()){const was=ch.classList.contains('open');sc.querySelectorAll('.chr.open').forEach(x=>x.classList.remove('open'));if(!was)ch.classList.add('open');return;}
    const a=e.target.closest('[data-aul]');
    if(a){const i=+a.dataset.aul;if(X.isGated(i)){X.toast(X.gatedMsg());return;}fx('tap');X.openLesson(i);}
  };
  fitChars(sc);
  $('startFix').onclick=startCur;
  $('toPath').onclick=()=>X.go('path');$('pathChip').onclick=()=>X.go('path');
  $('listenBtn').onclick=()=>{const i=X.KOR.findIndex(k=>!X.korDone.has(k.id));if(i<0){X.go('tales');return;}const rw=voiceFor(X.KOR[i].id);if(rw)playVoice(X.KOR[i].id);X.openTale(i);};
  $('sndBtn').onclick=e=>{e.stopPropagation();toggleSndPanel();};
  $('tcount').onclick=()=>X.go('tumar');
  $('tcount').style.cursor='pointer';
  if(keepScroll){box.scrollTop=prevScroll;}
  else{
    const h=box.clientHeight||boxH(),ahead=Math.min(n-1,(allDone?n-1:ci)+(h>650?3:2));
    const cy=g.auls[allDone?n-1:ci].y,top=(allDone||ci>=n-2)?200:(innerWidth<760?110:104),maxSt=Math.max(0,g.H-h);
    let st=0;
    for(let a=ahead;a>=(allDone?n-1:ci);a--){
      st=Math.max(0,Math.min(g.auls[a].y-top,maxSt));
      if(g.auls[a].y-st>=top-14&&cy-st<=h*(innerWidth<760?.6:.84))break;
    }
    box.scrollTop=st;
  }
  fillRight();
}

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

/* ================= обзор «Тайбурылдың жолы» ================= */
function renderPath(){
  const ci=curIdx(),allDone=X.nextIdx()==null;
  app.innerHTML=`<div class="sheet paper"><div class="row" style="justify-content:space-between"><h1>${esc(tr('path.title'))}</h1><button type="button" class="btn btn-sm" id="pBack">← ${esc(tr('nav.pathM'))}</button></div>
   <h2 class="sub">${esc(tr('path.all'))}</h2>
   <ol class="plist">${X.LESSONS.map((_,i)=>{const d=X.isDone(i),gt=X.isGated(i),now=!gt&&!d&&!allDone&&i===ci;
    return `<li><button type="button" class="pitem ${d?'done':gt?'lock':now?'now':''}" data-i="${i}"${gt?' aria-disabled="true"':''}><span class="pn">${i+1}</span><span class="pnm">${esc(aulName(i))}</span><span class="pst">${d?esc(tr('map.done')):gt?esc(tr('map.lockedAria')):now?esc(tr('path.now')):''}</span></button></li>`;}).join('')}</ol></div>`;
  $('pBack').onclick=()=>X.go('map');
  app.querySelector('.plist').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;const i=+b.dataset.i;if(X.isGated(i)){X.toast(X.gatedMsg());return;}X.openLesson(i);};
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
   {t:'tut.2',el:()=>vis(['#startFix','.aul.cur .gobtn']),pad:8},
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
window.TBR={startTutorial,init,afterRender,setTab,renderMap,renderPath,renderTales,renderIntro,isNewVisitor,onSolve,fx,playVoice,syncMusic,
  markIntroSeen(){lset('tb-intro','1');}};
})();
