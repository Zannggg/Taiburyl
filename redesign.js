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
 gear:I('<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>'),
 chat:I('<path d="M4 5h16v11H11l-5 4v-4H4z"/><path d="M8 9.5h8M8 12.5h5"/>'),
 play:I('<rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><path d="M12 3.5v17M3.5 12h17"/>'),
 tasks:I('<path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7M9 7h3"/>'),
 trainer:I('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>'),
 home:I('<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>'),
 puzzles:I('<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>'),
 openings:I('<path d="M4 5.5C7 4 10 4 12 6c2-2 5-2 8-.5V19c-3-1.5-6-1.5-8 .5-2-2-5-2-8-.5z"/><path d="M12 6v13.5"/>'),
 tales:I('<path d="M14 4l6 6-9 9H5v-6z"/><path d="M4 20l3-3"/>'),
 tumars:I('<path d="M12 3l9 16H3z"/><path d="M12 9l2 3-2 3-2-3z" fill="currentColor"/>'),
 aldar:I('<path d="M5 12a7 7 0 0 1 14 0"/><path d="M5 12h14v3a7 7 0 0 1-14 0z"/><path d="M12 5V3"/>'),
 adults:I('<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>'),
 spk:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
 spkOff:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
 flame:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 2.6c.9 3.5 5.6 6 5.6 12.2a5.6 5.6 0 0 1-11.2 0c0-2.3.9-3.9 2.2-5 .2 1.9.9 3 2.1 3.3C10.3 8.3 10.8 5.4 12 2.6z" fill="none" stroke="#FBF1D6" stroke-width="4" stroke-linejoin="round"/><path d="M12 2.6c.9 3.5 5.6 6 5.6 12.2a5.6 5.6 0 0 1-11.2 0c0-2.3.9-3.9 2.2-5 .2 1.9.9 3 2.1 3.3C10.3 8.3 10.8 5.4 12 2.6z" fill="#E8742A" stroke="#4A2E1E" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 19.4a3.1 3.1 0 0 1-3.1-3.1c0-1.8 1.6-2.7 3.1-4.9 1.5 2.2 3.1 3.1 3.1 4.9a3.1 3.1 0 0 1-3.1 3.1z" fill="#F7C85A"/></svg>',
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
/* звуки ходов трека «играющих»: свои, не зависят от общего звука сайта; «Баптаулар → Жүріс дыбыстары» (tb-mvsnd, по умолчанию вкл.),
   громкость — ползунок эффектов. Синтез WebAudio, файлов нет */
let MVC=null;
const mvOn=()=>lget('tb-mvsnd')!=='0';
function mvfx(kind){
  if(!X||X.track()!=='puzzles'||!mvOn())return;
  try{if(!MVC)MVC=new (window.AudioContext||window.webkitAudioContext)();if(MVC.state==='suspended')MVC.resume();}catch(e){return;}
  const c=MVC,now=c.currentTime,vol=.28*(SND.vol.f==null?.7:SND.vol.f);if(!vol)return;
  const tone=(f,d,dur,type,v)=>{const o=c.createOscillator(),g=c.createGain();o.type=type||'triangle';o.frequency.setValueAtTime(f,now+d);
    g.gain.setValueAtTime(0,now+d);g.gain.linearRampToValueAtTime(vol*(v||1),now+d+.006);g.gain.exponentialRampToValueAtTime(.0005,now+d+dur);
    o.connect(g);g.connect(c.destination);o.start(now+d);o.stop(now+d+dur+.03);};
  const knock=(d,f,v)=>{const n=Math.floor(c.sampleRate*.05),b=c.createBuffer(1,n,c.sampleRate),ch=b.getChannelData(0);for(let i=0;i<n;i++)ch[i]=(Math.random()*2-1)*Math.pow(1-i/n,4);
    const s=c.createBufferSource(),bp=c.createBiquadFilter(),g=c.createGain();s.buffer=b;bp.type='bandpass';bp.frequency.value=f;bp.Q.value=1.4;g.gain.value=vol*1.6*(v||1);
    s.connect(bp);bp.connect(g);g.connect(c.destination);s.start(now+d);};
  if(kind==='move')knock(0,900);
  else if(kind==='capture'){knock(0,700,1.2);knock(.045,1300,.8);}
  else if(kind==='check'){knock(0,900);tone(880,.03,.16,'sine',.6);}
  else if(kind==='err')tone(196,0,.22,'triangle',.9);
  else if(kind==='solve'){tone(523,0,.14,'sine',.7);tone(659,.09,.14,'sine',.7);tone(784,.18,.22,'sine',.7);}
  /* «Жылдам» (hype.js): комбо ×2 / ×3 и новый рекорд */
  else if(kind==='combo2'){tone(659,0,.1,'square',.35);tone(988,.07,.16,'sine',.7);}
  else if(kind==='combo3'){tone(659,0,.08,'square',.35);tone(880,.06,.08,'square',.35);tone(1319,.12,.2,'sine',.8);}
  else if(kind==='record'){[523,659,784,1047,1319].forEach((f,i)=>tone(f,i*.09,.22,'sine',.75));}
}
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
  /* один вид для всех аулов: кремовый войлок, красная полоса, золотая дверь. Состояние — яркостью и значком: пройден — ярче и галочка, закрыт — бледнее и замок, текущий — флажок */
  const lock=kind==='lock',done=kind==='done';
  const body=lock?'#E4D5B1':'#FBF1D6',band=lock?'#B5776B':'#B23A2E',door=lock?'#CDB068':'#E3B23C',ink=lock?'#6E5B47':'#4A2E1E',lace=lock?'#EFE3C6':'#FBF1D6';
  const badge=done?`<circle cx="87" cy="20" r="10" fill="#E3B23C" stroke="${ink}" stroke-width="2.2"/><path d="M82 20.4l3.6 3.6 6.4-7.4" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`
   :lock?`<circle cx="87" cy="20" r="10" fill="${body}" stroke="${ink}" stroke-width="2.2"/><rect x="82.6" y="19.6" width="8.8" height="6.6" rx="1.4" fill="${ink}"/><path d="M84.6 19.8v-2.6a2.4 2.4 0 0 1 4.8 0v2.6" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>`:'';
  return `<svg class="yurt" viewBox="0 0 100 92" aria-hidden="true">
   <ellipse cx="50" cy="86" rx="40" ry="5" fill="#5A3A10" opacity=".16"/>
   <path d="M10 84V52Q10 30 50 12Q90 30 90 52V84Z" fill="${body}" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>
   <path d="M10 56h80v13H10z" fill="${band}" stroke="${ink}" stroke-width="2.2"/>
   <path d="M14 62.5h72" stroke="${lace}" stroke-width="3" stroke-dasharray="3 4" stroke-linecap="round"/>
   <path d="M37 84V68Q37 60 50 60Q63 60 63 68V84Z" fill="${door}" stroke="${ink}" stroke-width="2.2"/>
   <path d="M26 38Q50 22 74 38" fill="none" stroke="${ink}" stroke-opacity=".35" stroke-width="1.6" stroke-dasharray="3 3"/>
   <circle cx="50" cy="11" r="4" fill="${lock?'#E8D6A0':'#E3B23C'}" stroke="${ink}" stroke-width="2"/>
   ${kind==='cur'?`<path d="M50 7V-2l9 3-9 3" fill="#B23A2E" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>`:''}${badge}</svg>`;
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
/* шум для тропы: значения зависят только от номера точки на сетке, поэтому тропа выглядит одинаково при любой прокрутке */
const ST_STEP=.035;
const hh=(k,j)=>{const x=Math.sin(k*127.1+j*311.7)*43758.5453;return x-Math.floor(x);};
const vn=(x,j)=>{const i=Math.floor(x),f=x-i,t=f*f*(3-2*f);return hh(i,j)*(1-t)+hh(i+1,j)*t;};
/* замкнутый контур → гладкий путь (квадратичные кривые через середины), обход всегда в одну сторону — слои тропы и ответвления складываются без дыр */
const ring=pts=>{const n=pts.length;if(n<3)return '';let A=0;for(let i=0;i<n;i++){const p=pts[i],q=pts[(i+1)%n];A+=p[0]*q[1]-q[0]*p[1];}if(A<0)pts=pts.slice().reverse();const f=v=>v.toFixed(1),md=(p,q)=>f((p[0]+q[0])/2)+','+f((p[1]+q[1])/2);let d='M'+md(pts[n-1],pts[0]);for(let i=0;i<n;i++){const p=pts[i],q=pts[(i+1)%n];d+='Q'+f(p[0])+','+f(p[1])+' '+md(p,q);}return d+'Z';};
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
  const auls=[];for(let i=0;i<n;i++)auls.push({i,u:pts[aulPt[i]].u,L:pts[aulPt[i]].L,side:1});
  /* юрта стоит рядом с тропой, снаружи изгиба: туда, откуда тропа уходит, она не лезет, и тропа не проходит за юртой */
  auls.forEach(a=>{a.side=-SIDE_OF({auls,lat},a.u,a.i);});
  return {lat,auls,uEnd:u};
}
const SIDE_OF=(w,u,i)=>{const A=w.auls;let d=0;if(i!=null){if(A[i+1])d+=Math.sign(A[i+1].L-A[i].L);if(A[i-1])d+=.6*Math.sign(A[i-1].L-A[i].L);}return (d||Math.sign(w.lat(u+.2)-w.lat(u-.1)))||1;};   /* куда дорога уходит дальше (вправо +1 / влево -1) */

function mapSizes(){
  const mob=isMobile();
  return mob?{yurt:108,chH:100,minW:48,wL:.17,Wh:.5,yhK:.27,bonus:46,reserve:150,kScroll:520,curS:.6}:{yurt:126,chH:146,minW:56,wL:.085,Wh:.42,yhK:.32,bonus:54,reserve:0,kScroll:ROADCFG().scrollPx,curS:.7};
}
function mountsSVG(){
  return `<svg class="m3-mts" viewBox="0 0 800 300" preserveAspectRatio="none" aria-hidden="true">
   <path d="M330 300L400 214L470 300Z" fill="#C9CCE2"/>
   <path d="M0 300V172L70 102L130 152L210 42L290 128L342 150L400 176L458 150L510 128L590 52L660 136L730 96L800 162V300Z" fill="#9A9CC8"/>
   <path d="M210 42L184 86L206 76L222 94L236 76L256 86Z M590 52L570 90L588 82L602 96L616 80L632 90Z M70 102L52 132L70 126L82 136L96 124L108 132Z" fill="#fff"/>
   <path d="M0 300V236L120 188L250 238L330 214L388 252L400 262L412 252L470 214L560 240L690 192L800 236V300Z" fill="#8A8CB8" opacity=".65"/></svg>`;
}
function passSVG(){
  /* перевал в следующую землю: за ставкой между двух дальних вершин светится проход, к нему вьётся тропа */
  const rays=[...Array(9)].map((_,i)=>`<path d="M400 168L${400+Math.cos((200+i*17.5)*Math.PI/180)*190} ${168+Math.sin((200+i*17.5)*Math.PI/180)*190}L${400+Math.cos((205+i*17.5)*Math.PI/180)*190} ${168+Math.sin((205+i*17.5)*Math.PI/180)*190}Z"/>`).join('');
  return `<svg class="m3-pass" viewBox="0 0 800 300" preserveAspectRatio="none" aria-hidden="true">
   <defs><radialGradient id="passGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFF6D2" stop-opacity="1"/><stop offset=".5" stop-color="#FAD068" stop-opacity=".75"/><stop offset="1" stop-color="#F7C85A" stop-opacity="0"/></radialGradient></defs>
   <ellipse cx="400" cy="168" rx="190" ry="110" fill="url(#passGlow)"/>
   <g fill="#FFF3C2" opacity=".5">${rays}</g>
   <path d="M262 226L330 112L370 184L400 170L430 184L472 104L540 226Z" fill="#EFE9FB" stroke="#8E88C0" stroke-width="3" stroke-linejoin="round"/>
   <path d="M330 112L312 148L328 140L342 152ZM472 104L452 144L470 136L484 150Z" fill="#fff"/>
   <path d="M404 228C436 212 366 202 402 190C428 182 390 178 400 168" fill="none" stroke="#B8801C" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 9"/></svg>`;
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
const FYURT=()=>`<svg viewBox="0 0 100 92" aria-hidden="true"><path d="M10 84V52Q10 30 50 12Q90 30 90 52V84Z" fill="#FBF1D6" stroke="#4A2E1E" stroke-width="3" stroke-linejoin="round"/><path d="M10 58h80v12H10z" fill="#B23A2E" stroke="#4A2E1E" stroke-width="2.4"/><path d="M38 84V72Q38 64 50 64Q62 64 62 72V84Z" fill="#E3B23C" stroke="#4A2E1E" stroke-width="2.4"/><circle cx="50" cy="11" r="4" fill="#E3B23C" stroke="#4A2E1E" stroke-width="2"/></svg>`;

/* ставка батыра на холме: цель пути. Рисуется у горизонта, в центре (туда ведёт тропа) */
function yurtMini(x,y,sc,roof){
  return `<g transform="translate(${x} ${y}) scale(${sc})"><path d="M-20 0V-20Q-20 -28 0 -37Q20 -28 20 -20V0Z" fill="${roof||'#FBF1D6'}" stroke="#4A2E1E" stroke-width="2.4" stroke-linejoin="round"/><path d="M-20 -17h40v9h-40z" fill="#B23A2E" stroke="#4A2E1E" stroke-width="2"/><path d="M-5 0V-6Q-5 -11 0 -11Q5 -11 5 -6V0Z" fill="#E3B23C" stroke="#4A2E1E" stroke-width="1.8"/><circle cx="0" cy="-37" r="2.6" fill="#E3B23C" stroke="#4A2E1E" stroke-width="1.4"/></g>`;
}
function ordaSVG(){
  const horse=window.TB_HORSE_MINI||'';
  return `<svg class="m3-orda-svg" viewBox="-120 -134 240 156" aria-hidden="true">
   <path d="M-120 22C-104 -4 -62 -16 0 -18C62 -16 104 -4 120 22Z" fill="#CDB174" stroke="#4A2E1E" stroke-opacity=".5" stroke-width="2"/>
   <path d="M-84 6C-60 -2 -34 -5 -10 -5" fill="none" stroke="#B89B5E" stroke-width="3" stroke-linecap="round" opacity=".7"/>
   ${yurtMini(-88,-2,.62)}${yurtMini(88,-2,.6)}${yurtMini(-62,-8,.5)}${yurtMini(64,-9,.5)}
   <path d="M-44 4h88" stroke="#4A2E1E" stroke-opacity=".35" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round"/>
   ${yurtMini(-38,6,.78)}${yurtMini(40,6,.74)}
   <g><path d="M-33 0V-27Q-33 -52 0 -66Q33 -52 33 -27V0Z" fill="#FFFDF4" stroke="#4A2E1E" stroke-width="2.6" stroke-linejoin="round"/>
   <path d="M-33 -33h66v13h-66z" fill="#B23A2E" stroke="#4A2E1E" stroke-width="2.2"/><path d="M-29 -26.5h58" stroke="#E3B23C" stroke-width="3" stroke-dasharray="4 4" stroke-linecap="round"/>
   <path d="M-10 0V-14Q-10 -23 0 -23Q10 -23 10 -14V0Z" fill="#E3B23C" stroke="#4A2E1E" stroke-width="2.2"/>
   <path d="M-22 -44Q0 -57 22 -44" fill="none" stroke="#4A2E1E" stroke-opacity=".3" stroke-width="1.6" stroke-dasharray="3 3"/>
   <path d="M0 -66V-120" stroke="#4A2E1E" stroke-width="3" stroke-linecap="round"/>
   <path d="M0 -126l-4 8h8z" fill="#E3B23C" stroke="#4A2E1E" stroke-width="1.6" stroke-linejoin="round"/>
   <path d="M2 -118H52L43 -102L52 -86H2Z" fill="#B23A2E" stroke="#4A2E1E" stroke-width="2.2" stroke-linejoin="round"/>
   <circle cx="21" cy="-102" r="12" fill="#FBF1D6" stroke="#E3B23C" stroke-width="2"/>
   <svg x="9" y="-113" width="24" height="20" viewBox="0 0 104 86">${horse}</svg></g></svg>`;
}

function charHTML(ch,role,line,side){
  const base=ch.img;
  return `<div class="chr ${role} ${side}" data-ch="${esc(ch.id)}">
   ${ch.bubble&&line?`<div class="bub"><div class="stitch">${esc(LL(line))}</div></div>`:''}
   <picture><source srcset="${esc(base)}.webp" type="image/webp"><img src="${esc(base)}.png"${ch.size?` width="${ch.size[0]}" height="${ch.size[1]}"`:''} alt="${esc(LL(ch.alt))}" decoding="async" data-ph="${esc((LL(ch.alt)||'?').charAt(0))}"></picture></div>`;
}
const si=()=>X.streakInfo?X.streakInfo():{n:0,had:false};
function streakChip(){const n=si().n;return n>0?`<span class="schip" title="${esc(tr('streak.label',{n}))}" aria-label="${esc(tr('streak.label',{n}))}">${ICO.flame}<b>${n}</b></span>`:'';}
const footLink=(f,k)=>`<a href="${f}.html#${lang()==='kz'?'kk':'ru'}">${esc(tr(k))}</a>`;
/* вход в группы и семьи по ключу (space.js): «Мұғалімдерге», «Ата-аналарға», «Кодпен кіру» — в «Баптаулар» и в подвале */
const spaceLink=(k,key)=>`<a href="#" role="button" data-space="${k}">${esc(tr(key))}</a>`;
const spaceLinks=()=>spaceLink('teacher','sp.teacher')+' · '+spaceLink('parent','sp.parent')+' · '+spaceLink('join','sp.join');
const footLinks=()=>spaceLinks()+' · '+footLink('privacy','foot.privacy')+' · '+footLink('licenses','foot.licenses');

/* ================= v2: детская карта по макетам _design_v2 (Kids, KidsDesktop) =================
   Плоская степь: небо, солнце, зелёные холмы, песчаные полосы; извилистая тропа с пунктиром; аулы — круглые
   объёмные кнопки (пройден — зелёная с галочкой, текущий — золотая «Бастау», закрытый — бежевая с замком);
   юрты по краям; маскот tai.png с облачком у текущего аула; карточка сказки Қорқыт ата с орнаментом.
   Прежняя карта в перспективе остаётся за флагом localStorage tb-map3d = 1 (её проверяют map.e2e и trail.e2e). */
const KMAP_V2=()=>lget('tb-map3d')!=='1';
const ORN_STRIP='<span class="k-orn" aria-hidden="true"></span>';
const K_LOCK='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const K_PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
const K_FLAME='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c2 3 5 5 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3 0-5 1-8z" fill="currentColor"/></svg>';
const K_STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.8z" fill="currentColor"/></svg>';
const kYurt=(x,y,sc,c)=>`<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${sc})"><path d="M-26 0 Q 0 -30 26 0 Z" style="fill:#fff"/><rect x="-26" y="0" width="52" height="22" style="fill:#fff"/><rect x="-26" y="4" width="52" height="5" style="fill:var(${c})"/><rect x="-6" y="9" width="12" height="13" style="fill:var(${c})"/></g>`;
function nextTale(){const i=X.KOR.findIndex(k=>!X.korDone.has(k.id));return i<0?null:{i,k:X.KOR[i]};}
function taleCard(cls){
  const t=nextTale();if(!t)return '';
  const pages=t.k.pages?t.k.pages.length:0,voice=!!voiceFor(t.k.id);
  return `<section class="k-card k-tale${cls?' '+cls:''}">${ORN_STRIP}<div class="k-tale-t"><span class="k-eye">${esc(tr('kmap.korkyt'))}</span><b>${esc(t.k.name[lang()])}</b>
    <small>${esc(tr('kmap.pages',{n:pages}))}${voice?' · '+esc(tr('kmap.voice')):''}</small></div>
    <button type="button" class="k-play" data-ktale="${t.i}" aria-label="${esc(tr('hdr.listen'))}">${K_PLAY}</button></section>`;
}
function openNextTale(i){const k=X.KOR[i];if(!k){X.go('tales');return;}if(voiceFor(k.id))playVoice(k.id);X.openTale(i);}
function renderKidsMap(keepCam){
  const n=X.LESSONS.length,done=doneCount(),ci=curIdx(),allDone=X.nextIdx()==null,cur=allDone?n-1:ci,mob=isMobile(),bset=bDone();
  const prevTop=keepCam&&$('mapbox')?$('mapbox').scrollTop:null;
  let nodes='';
  for(let i=0;i<n;i++){
    const isDone=X.isDone(i),gated=X.isGated(i),isCur=!allDone&&i===ci&&!gated,kind=isCur?'cur':isDone?'done':'lock';
    const label=`${i+1}. ${aulName(i)}${isDone?', '+tr('map.done'):gated?', '+tr('map.lockedAria'):''}`;
    nodes+=`<div class="k-node k-${kind}" data-i="${i}">
      <button type="button" class="aul ${kind} k-btn"${isCur?' id="goPlate"':''} data-aul="${i}" aria-label="${esc(label)}"${gated?' aria-disabled="true"':''}>${isCur?esc(tr('map.start')):kind==='done'?CHECK:K_LOCK}</button>
      <span class="k-lbl">${esc(aulName(i))}</span></div>`;
  }
  CFG.bonuses.filter(b=>b.after>=1&&b.after<n).forEach(b=>{
    const st=bset.has(b.id)?'done':X.isDone(b.after-1)?'open':'locked';
    nodes+=`<button type="button" class="bonus k-bonus ${st}" data-bonus="${esc(b.id)}" data-after="${b.after}" aria-label="${esc((b.type==='task'?tr('bonus.task'):tr('bonus.riddle'))+': '+(st==='open'?tr('bonus.open'):st==='done'?tr('bonus.done'):tr('bonus.locked')))}"${st==='locked'?' aria-disabled="true"':''}>${BIC[st]}</button>`;
  });
  const tai=(CFG.characters.find(c=>c.id==='taiburyl')||{});
  const lines=allDone?(tai.finishLines||[]):(tai.lines||[]),line=lines.length?lines[Math.min(cur,lines.length-1)]:null;
  const region=`<button type="button" class="k-card k-region" id="toPath"><span class="k-eye">${esc(tr('nav.path'))} · ${esc(tr('hdr.aul',{n:allDone?n:ci+1,d:done}))}</span><b>${esc(aulName(cur))}</b></button>`;
  app.innerHTML=`<div class="kmap mapview${mob?' kmob':''}">
    ${mob?taleCard('k-tale-top'):region}
    <div class="k-box" id="mapbox"><div class="k-scene" id="mscene">
      <svg class="k-bg" id="kbg" aria-hidden="true"></svg>
      ${allDone?`<span class="k-soon" id="m3soon">${esc(tr('map.soon'))}</span>`:''}
      <div class="k-nodes" id="m3nodes">${nodes}</div>
      <div class="k-tai chr current" id="ktai" data-ch="taiburyl">${line?`<div class="k-bub">${esc(LL(line))}</div>`:''}<img src="assets/characters/tai.png" width="400" height="449" alt="${esc(LL(tai.alt||{kz:'Тайбурыл',ru:'Тайбурыл'}))}" decoding="async"></div>
    </div></div>
    <div class="k-tools"><button type="button" class="pathchip" id="pathChip" aria-label="${esc(tr('path.all'))}" title="${esc(tr('path.all'))}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg></button>
      ${mob?'':`<button type="button" class="rnd rnd-q" id="qSndBtn" aria-label="${esc(SND.on?tr('snd.quickOff'):tr('snd.quickOn'))}">${SND.on?ICO.spk:ICO.spkOff}</button><button type="button" class="rnd" id="sndBtn" aria-haspopup="dialog" aria-expanded="false" aria-label="${esc(tr('set.title'))}" title="${esc(tr('set.title'))}">${ICO.gear}</button>`}</div>
    ${mob?`<div class="m3-foot k-foot"><div class="mf-row">${spaceLinks()}</div><div class="mf-row">${footLink('privacy','foot.privacy')+' · '+footLink('licenses','foot.licenses')}</div></div>`:''}
  </div>`;
  const box=$('mapbox'),stage=$('mscene');
  const lay=()=>{
    if(!stage.isConnected||!$('kbg'))return;   /* карта уже закрыта */
    const W=Math.max(300,stage.clientWidth),step=mob?124:132,top=mob?230:250,H=top+(n-1)*step+(mob?150:170);
    stage.style.height=H+'px';
    const A=Math.min(W*.27,mob?96:230),cx=W/2+(mob?8:0);
    const pt=i=>({x:cx+A*Math.sin(i*1.15+.5),y:H-(mob?96:110)-i*step});
    const P=[...Array(n)].map((_,i)=>pt(i)),pre={x:cx+A*Math.sin(-.65),y:H+40},post={x:cx+A*.2,y:-20};
    const all=[pre].concat(P,[post]);
    let d=`M${all[0].x.toFixed(1)} ${all[0].y.toFixed(1)}`;
    for(let k=0;k<all.length-1;k++){const p0=all[Math.max(0,k-1)],p1=all[k],p2=all[k+1],p3=all[Math.min(all.length-1,k+2)];
      d+=` C${(p1.x+(p2.x-p0.x)/6).toFixed(1)} ${(p1.y+(p2.y-p0.y)/6).toFixed(1)},${(p2.x-(p3.x-p1.x)/6).toFixed(1)} ${(p2.y-(p3.y-p1.y)/6).toFixed(1)},${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;}
    /* фон: небо сверху, солнце, холмы, песчаные полосы с волнистыми краями; юрты по краям */
    const wave=(y,a)=>`M0 ${y} C ${W*.25} ${y-a}, ${W*.5} ${y+a}, ${W*.72} ${y-a*.6} S ${W} ${y+a*.4}, ${W} ${y} L${W} ${H} L0 ${H} Z`;
    let bands='';for(let y=top+260,k=0;y<H;y+=420,k++)bands+=`<path d="${wave(y,22)}" style="fill:var(${k%2?'--k-sand':'--k-sand-2'})"/>`;
    let yurts='';const cols=['--k-red','--k-blue','--k-ok-d'];
    for(let y=top+120,k=0;y<H-60;y+=mob?300:260,k++){const left=k%2===0,x=left?(mob?34:W*.1):(mob?W-34:W*.9);yurts+=kYurt(x,y,mob?.8:1,cols[k%3]);}
    const svg=$('kbg');svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('width',W);svg.setAttribute('height',H);
    svg.innerHTML=`<rect width="${W}" height="${H}" style="fill:var(--k-sky)"/><circle cx="${W-(mob?60:140)}" cy="${mob?90:120}" r="${mob?34:62}" style="fill:var(--k-sun)"/>
      <path d="${wave(top-40,40)}" style="fill:var(--k-hill)"/><path d="${wave(top+60,26)}" style="fill:var(--k-sand)"/>${bands}${yurts}
      <path d="${d}" fill="none" style="stroke:var(--k-path)" stroke-width="${mob?16:20}" stroke-linecap="round"/><path d="${d}" fill="none" style="stroke:var(--k-path-dot)" stroke-width="3" stroke-dasharray="2 12" stroke-linecap="round"/>`;
    stage.querySelectorAll('.k-node').forEach(el=>{const p=P[+el.dataset.i];el.style.left=p.x.toFixed(0)+'px';el.style.top=p.y.toFixed(0)+'px';});
    stage.querySelectorAll('.k-bonus').forEach(el=>{const a=+el.dataset.after,p0=P[a-1],p1=P[a],side=p0.x+p1.x>2*cx?-1:1;el.style.left=((p0.x+p1.x)/2+side*(mob?70:110)).toFixed(0)+'px';el.style.top=((p0.y+p1.y)/2).toFixed(0)+'px';});
    const c=P[cur],ta=$('ktai'),tw=mob?118:150,side=c.x>cx?-1:1;
    ta.style.width=tw+'px';ta.style.left=Math.max(4,Math.min(W-tw-4,c.x+side*(mob?66:96)-(side<0?tw:0))).toFixed(0)+'px';ta.style.top=(c.y-tw*1.02).toFixed(0)+'px';   /* ноги маскота на уровне текущего аула: ниже — тропа к пройденным */
    ta.classList.toggle('k-left',side<0);
    const s=$('m3soon');if(s){s.style.left=(post.x).toFixed(0)+'px';s.style.top='40px';}
    if(prevTop!=null)box.scrollTop=prevTop;else box.scrollTop=Math.max(0,c.y-box.clientHeight*.55);
  };
  lay();
  if(MAPRO)MAPRO.disconnect();
  if(window.ResizeObserver){let w0=stage.clientWidth,h0=box.clientHeight;MAPRO=new ResizeObserver(()=>{if(!stage.isConnected){MAPRO.disconnect();return;}
    if(stage.clientWidth!==w0){w0=stage.clientWidth;lay();}
    /* высота окна карты изменилась (поворот, панели браузера): текущий аул снова должен быть в кадре */
    if(box.clientHeight!==h0){h0=box.clientHeight;const b=stage.querySelector('.k-cur'),r=b&&b.getBoundingClientRect(),q=box.getBoundingClientRect();if(r&&(r.top<q.top||r.bottom>q.bottom))box.scrollTop+=r.top+r.height/2-(q.top+q.height*.55);}});
    MAPRO.observe(stage);MAPRO.observe(box);}
  const startCur=()=>{X.openLesson(allDone?0:ci);};
  app.querySelector('.kmap').onclick=e=>{
    const tl=e.target.closest('[data-ktale]');if(tl){fx('tap');openNextTale(+tl.dataset.ktale);return;}
    const bn=e.target.closest('[data-bonus]');
    if(bn){if(bn.classList.contains('locked')){X.toast(tr('bonus.locked'));return;}fx('tap');openBonus(bn.dataset.bonus);return;}
    const a=e.target.closest('[data-aul]');
    if(a){const i=+a.dataset.aul;if(X.isGated(i)){sayGate(a);return;}fx('tap');if(a.classList.contains('cur'))startCur();else X.openLesson(i);return;}
    if(e.target.closest('#toPath')||e.target.closest('#pathChip'))X.go('path');
  };
  if($('sndBtn'))$('sndBtn').onclick=e=>{e.stopPropagation();toggleSndPanel();};
  if($('qSndBtn'))$('qSndBtn').onclick=e=>{e.stopPropagation();toggleSound();};
  fillRight();
}
function renderMap(keepCam){
  if(KMAP_V2())return renderKidsMap(keepCam);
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
  const sideCur=w.auls[cur].side>0?'l':'r';   /* персонаж стоит через тропу от юрты */
  (CFG.characters||[]).forEach(ch=>{
    let at=null,role='fixed',side='r',lines=ch.lines||[],line=null;
    if(ch.place==='current'){at=cur;role='current';side=sideCur;lines=allDone?(ch.finishLines||[]):lines;line=lines[Math.min(cur,lines.length-1)];if(allDone)line=lines[0];}
    else if(ch.place==='done'){
      if(lastDone){at=lastDone.i;role='done';side=w.auls[lastDone.i].side>0?'l':'r';line=lines.length?lines[lastDone.i%lines.length]:null;}
      else if(ch.atStart!==false){at=cur;role='current start';side=sideCur==='l'?'r':'l';line=(ch.startLines||[])[0];}
    }else if(ch.place&&ch.place.aul&&w.auls[ch.place.aul-1]){at=ch.place.aul-1;line=lines[0];side=w.auls[at].side>0?'l':'r';}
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
  const decHTML=dec.map(d=>`<i class="m3-d ${d.type}">${d.type==='sheep'?SHEEP:d.type==='yurt'?FYURT():GRASS}</i>`).join('');
  app.innerHTML=`<div class="mapview">
   <header class="plate stitch-w" id="plate"><div class="plate-in">
      <div class="plate-t"><small>${esc(tr('hdr.aul',{n:shownN,d:done}))}</small><button type="button" class="plate-name" id="toPath">${esc(nameCur)}</button></div>
      <div class="plate-r">
       ${streakChip()}<span class="tcount" id="tcount">${ICO.tri}<b>${esc(tr('hdr.tumars',{n:done}))}</b></span>
       <button type="button" class="pbtn" id="listenBtn">${esc(tr('hdr.listen'))}</button>
       <button type="button" class="pbtn go" id="goPlate">${PLAY} ${esc(tr(allDone?'map.replay':'map.start'))}</button>
       <button type="button" class="rnd rnd-q" id="qSndBtn" aria-label="${esc(SND.on?tr('snd.quickOff'):tr('snd.quickOn'))}">${SND.on?ICO.spk:ICO.spkOff}</button><button type="button" class="rnd" id="sndBtn" aria-haspopup="dialog" aria-expanded="false" aria-label="${esc(tr('set.title'))}" title="${esc(tr('set.title'))}">${ICO.gear}</button>
      </div></div></header>
   <div class="mapbox" id="mapbox"><div class="m3-spacer" id="m3sp"><div class="m3-stage" id="mscene">
     <div class="m3-sky"></div><svg class="m3-sun" viewBox="-60 -60 120 120" aria-hidden="true"><g stroke="#F3A83B" stroke-width="5" stroke-linecap="round">${[...Array(12)].map((_,i)=>`<path d="M0 -44V-56" transform="rotate(${i*30})"/>`).join('')}</g><circle r="34" fill="#F7B040" stroke="#E58E26" stroke-width="3"/></svg>
     ${cloudSVG(6,40,1,80)}${cloudSVG(48,92,.8,100)}${cloudSVG(72,22,.65,110)}
     <div class="m3-ground"></div>
     <div class="m3-par" id="m3par">${mountsSVG()}${allDone?passSVG():''}${hillsSVG()}</div>
     <div class="m3-dec" id="m3dec">${decHTML}</div>
     <svg class="m3-road" id="m3road" aria-hidden="true"><path class="r-edge"/><path class="r-fill"/><path class="r-core"/><path class="r-rut"/><path class="r-hoof"/><path class="r-peb"/><path class="r-gr"/></svg>
     ${ridgeSVG()}
     <div class="m3-orda${allDone?' lit':''}" id="m3orda">${ordaSVG()}</div>${allDone?`<span class="m3-soon" id="m3soon">${esc(tr('map.soon'))}</span>`:''}
     <div class="m3-nodes" id="m3nodes">${nodes}</div>
     <div class="m3-chars" id="m3chars">${chars}</div>
     <button type="button" class="pathchip" id="pathChip" aria-label="${esc(tr('path.all'))}" title="${esc(tr('path.all'))}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg></button>
     ${mob?`<div class="m3-foot"><div class="mf-row">${spaceLinks()}</div><div class="mf-row">${footLink('privacy','foot.privacy')+' · '+footLink('licenses','foot.licenses')}</div></div>`:''}
   </div></div></div>
   <button type="button" class="startfix" id="startFix">${PLAY} ${esc(tr(allDone?'map.replay':'map.start'))}</button>
  </div>`;
  const box=$('mapbox'),stage=$('mscene'),spacer=$('m3sp');
  const W=box.clientWidth||innerWidth,H=box.clientHeight||boxHfallback();
  const yh=Math.round(H*sz.yhK),G=H-yh,cx=W/2,Wh=W*sz.Wh,yb=H-sz.reserve;
  /* юрта стоит рядом с тропой: от оси тропы до центра юрты — половина юрты + полуширина тропы с запасом + короткий зазор, в который ложится ответвление */
  const ribEl=stage.querySelector('.aul .rib'),ribHalf=ribEl?ribEl.offsetWidth/2+2:96;   /* полуширина ленты текущего аула (зависит от названия) */
  const rhOf=s=>1.6*sz.wL*Wh*s;
  const aulX=(xr,side,k,s,isC,force)=>{const h=60*k,hb=(isC?Math.max(60,ribHalf):60)*k,r=rhOf(s),x=xr+side*(h+r+12+16*Math.min(1,s)),m=h+r*.75+4;   /* hb — с запасом на ленту текущего аула */
    if(side>0){if(xr+m>W-hb-3&&!force)return null;return Math.max(xr+m,Math.min(x,W-hb-3));}
    if(xr-m<hb+3&&!force)return null;return Math.min(xr-m,Math.max(x,hb+3));};
  /* обычно юрта — снаружи изгиба; если с этой стороны не хватает места до края карты, ставим по другую сторону от тропы */
  const placeAul=(xr,side,k,s,isC)=>{for(const sd of [side,-side]){const x=aulX(xr,sd,k,s,isC);if(x!=null)return {x,side:sd};}return {x:aulX(xr,side,k,s,isC,true),side};};
  /* декор не ставим к краям: даже вблизи он целиком внутри карты */
  const Lmax=Math.max(.3,(W/2-40)/Wh*.98),bot=sz.reserve?yb:H-4;
  dec.forEach(d=>{const near=d.rl+d.side*(sz.wL+.3);const far=d.side*Lmax;d.L=near+(far-near)*d.r2;d.ok=d.side*(far-near)>.04;});
  /* бонусы ставим так, чтобы они не налезали на аулы ни в одном положении камеры: перебираем сторону и отступ от дороги */
  {
    const cams=[];for(let c=w.auls[0].u-.6;c<=w.auls[n-1].u+.2;c+=.03)cams.push(c);
    const aulBox=(a,cam)=>{const s=Math.exp(-(a.u-cam)),y=yh+G*s,isC=a.i===cur&&!allDone,k=Math.min(SZ(s),.9)*(isC?1.15:1)*sz.yurt/120,x=placeAul(cx+a.L*Wh*s,a.side,k,s,isC).x;return {s:(!isC&&120*k<sz.minW)?0:s,x0:x-60*k,x1:x+60*k,y0:y+31-110*k,y1:y+31};};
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
  {const ow=mob?150:Math.max(150,Math.min(220,Math.round(W*.27))),oh=Math.round(ow*156/240),od=q('.m3-orda');
   od.style.cssText=`left:${Math.round(cx-ow/2)}px;top:${Math.round(yh+22-oh)}px;width:${ow}px;height:${oh}px`;
   const so=q('.m3-soon');if(so)so.style.cssText=`left:${Math.round(cx)}px;top:${Math.max(6,Math.round(yh+22-oh-30))}px`;
   const pa=q('.m3-pass');if(pa)pa.style.cssText=mts.style.cssText;}
  const roadSvg=$('m3road');roadSvg.setAttribute('width',W);roadSvg.setAttribute('height',Math.round(yb));roadSvg.style.height=Math.round(yb)+'px';
  stage.querySelectorAll('img[data-ph]').forEach(im=>{im.onerror=()=>{const ph=document.createElement('span');ph.className='chr-ph';ph.textContent=im.dataset.ph;im.closest('picture').replaceWith(ph);};});
  const aulNodes=[...stage.querySelectorAll('.aul')],bonNodes=[...stage.querySelectorAll('.bonus')],decNodes=[...stage.querySelectorAll('.m3-d')],chrNodes=[...stage.querySelectorAll('.chr')];
  charEls.forEach((c,j)=>{const bb=chrNodes[j].querySelector('.bub');c.bw=bb?bb.offsetWidth:0;c.bh=bb?bb.offsetHeight:0;});
  const curU=w.auls[cur].u;
  const fade=y=>sz.reserve?Math.max(0,Math.min(1,(yb-y)/50+.2)):Math.max(0,Math.min(1,(H+40-y)/40));
  const P=(u,cam)=>{const s=Math.exp(-(u-cam));return s;};

  const DBG={};
  function frame(cam){
    lastCam=cam;
    const pan=(ROADCFG().pan||0)*w.lat(cam-Math.log(sz.curS));
    /* параллакс: горы чуть сдвигаются, горизонт стоит на месте */
    const pr=span?(cam-camStart)/span:0;par.style.transform=`translate3d(${(-14+pr*28).toFixed(1)}px,0,0)`;
    /* тропа: неровные мягкие края (три слоя разной ширины), две колеи, камешки и трава по краям, следы копыт на пройденном участке.
       Точки берутся с фиксированной сетки по u, поэтому неровности стоят на месте при прокрутке */
    const wl=sz.wL*Wh,run=[],k0=Math.floor((cam-.5)/ST_STEP);
    for(let k=k0;;k++){const u=k*ST_STEP;if(u>cam+3.3)break;const s=Math.exp(-(u-cam)),y=yh+G*s;if(y>yb+30||s<.05)continue;
      const r=wl*s,x=cx+(w.lat(u)-pan)*Wh*s;run.push({k,u,s,y,r,x,cx:x+(vn(k*.17,3)-.5)*.3*r});}
    const lay=(m,jt,j)=>{const Lp=[],Rp=[];run.forEach(q=>{Lp.push([q.cx-q.r*m*(1+jt*2*(vn(q.k*.3,j*2)-.5)),q.y]);Rp.push([q.cx+q.r*m*(1+jt*2*(vn(q.k*.3,j*2+1)-.5)),q.y]);});return ring(Lp.concat(Rp.reverse()));};
    const RD={E:[lay(1.25,.26,1)],B:[lay(.95,.2,2)],C:[lay(.5,.16,3)],R:[],H:[],P:[],G:[]};
    const lim=allDone?1e9:curU+.02,f1=v=>v.toFixed(1);
    for(let i=0;i<run.length;i++){const q=run[i],nx=run[i+1];
      if(nx&&hh(q.k,5)>.14)for(const sg of [-1,1]){const wd=Math.max(.5,1.7*Math.pow(q.s,.8)),ax=q.cx+sg*.46*q.r,bx=nx.cx+sg*.46*nx.r;RD.R.push(`M${f1(ax-wd)},${f1(q.y)}L${f1(ax+wd)},${f1(q.y)}L${f1(bx+wd*.9)},${f1(nx.y)}L${f1(bx-wd*.9)},${f1(nx.y)}Z`);}
      if(q.k%5===0&&q.u<=lim&&q.s>.07){const sg=(q.k/5)&1?-1:1,x=q.cx+sg*.3*q.r,rx=Math.max(.9,5.2*Math.pow(q.s,.85)),ry=rx*.85;RD.H.push(`M${f1(x-rx)},${f1(q.y)}A${f1(rx)},${f1(ry)} 0 0 1 ${f1(x+rx)},${f1(q.y)}A${f1(rx*.55)},${f1(ry*.55)} 0 0 0 ${f1(x-rx)},${f1(q.y)}Z`);}
      const h1=hh(q.k,7);
      if(h1>.84){const sg=hh(q.k,8)<.5?-1:1,x=q.cx+sg*q.r*(.95+hh(q.k,9)*.9),z=Math.max(.8,3.2*Math.pow(q.s,.8))*(.6+hh(q.k,10)*.8);RD.P.push(`M${f1(x-z)},${f1(q.y)}a${f1(z)},${f1(z*.6)} 0 1 0 ${f1(2*z)},0a${f1(z)},${f1(z*.6)} 0 1 0 ${f1(-2*z)},0Z`);}
      else if(h1>.64&&h1<.72&&q.s>.12){const sg=hh(q.k,11)<.5?-1:1,x=q.cx+sg*q.r*(1.3+hh(q.k,12)*.6),h=Math.max(3,10*Math.pow(q.s,.85))*(.7+hh(q.k,13)*.6);RD.G.push(`M${f1(x)},${f1(q.y)}L${f1(x-h*.22)},${f1(q.y-h)}M${f1(x)},${f1(q.y)}L${f1(x+h*.05)},${f1(q.y-h*1.15)}M${f1(x)},${f1(q.y)}L${f1(x+h*.3)},${f1(q.y-h*.85)}`);}
    }
    /* порядок: 1) текущий аул, 2) Тайбурыл с облачком, 3) Қобыланды (если есть место), 4) остальные аулы, 5) бонусы и декор. Прячем всегда более поздних, а не персонажей. */
    const pos=[],boxes=[],res=[];   /* boxes — аулы, res — лента, персонажи и облачка (занимают место, но частичное касание аула допустимо) */
    const area=(p,q)=>Math.max(0,Math.min(p.x1,q.x1)-Math.max(p.x0,q.x0))*Math.max(0,Math.min(p.y1,q.y1)-Math.max(p.y0,q.y0));
    const over=(p,q,m)=>Math.min(p.x1,q.x1)-Math.max(p.x0,q.x0)>(m==null?-2:m)&&Math.min(p.y1,q.y1)-Math.max(p.y0,q.y0)>(m==null?-2:m);
    const cand=[];
    aulEls.forEach((e,j)=>{
      const a=e.a,s=Math.exp(-(a.u-cam)),y=yh+G*s,isCur=e.kind==='cur',k=Math.min(SZ(s),.9)*(isCur?1.15:1)*sz.yurt/120,xr=cx+(a.L-pan)*Wh*s,pl=placeAul(xr,a.side,k,s,isCur),x=pl.x;
      pos[j]=null;
      if(s<S_CUT||s>1.6||120*k<sz.minW||y+31+(isCur?32*k:0)+3>bot){aulNodes[j].style.visibility='hidden';return;}
      cand.push({j,x,xr,y,k,s,isCur,side:pl.side,prim:a.i===cur,box:{x0:x-60*k,x1:x+60*k,y0:y+31-110*k,y1:y+31}});
    });
    cand.sort((p,q)=>(q.prim-p.prim)||(q.s-p.s));
    /* короткое ответвление: от тропы к двери юрты (рисуется под юртой) */
    const stub=c=>{
      const dy=c.y+31-9.6*c.k,y0=dy-9*c.k,s0=(y0-yh)/G;if(s0<.06||s0>1.7)return;
      const u0=cam-Math.log(s0),x0=cx+(w.lat(u0)-pan)*Wh*s0,r0=wl*s0,t0=r0*.34,t1=Math.max(5,12*c.k)*.5,T=[],Bm=[];
      const mk=m=>{const A=[],Z=[];for(let i=0;i<=6;i++){const t=i/6,e=t*t*(3-2*t),px=x0+(c.x-x0)*e,py=y0+(dy-y0)*Math.pow(t,.8),th=(t0+(t1-t0)*t)*m;A.push([px,py-th]);Z.push([px,py+th]);}return ring(A.concat(Z.reverse()));};
      RD.E.push(mk(1.4));RD.B.push(mk(1));RD.C.push(mk(.5));
    };
    const showAul=c=>{const el=aulNodes[c.j],e=aulEls[c.j];stub(c);
      el.style.visibility='';el.style.opacity=(e.kind==='lock'?Math.min(1,.66+c.s*.5):1)*fade(c.y);
      el.style.transform=`translate3d(${c.x.toFixed(1)}px,${c.y.toFixed(1)}px,0) translate(-50%,-72%) scale(${c.k.toFixed(3)})`;
      el.style.zIndex=Math.round(c.y)+(c.isCur?1000:0);pos[c.j]={x:c.x,y:c.y,k:c.k,s:c.s,xr:c.xr,side:c.side};boxes.push(c.box);};
    /* раскладка персонажа рядом с аулом: за краем дороги; если с одной стороны тесно — пробуем другую */
    /* персонаж «приклеен» к своему аулу: тот же сдвиг, что у аула, постоянный размер (перспектива на персонажей не действует), ноги — на уровне основания юрты */
    const kRef=Math.min(SZ(sz.curS),.9)*1.15*sz.yurt/120,capH=1.5*110*kRef;
    const chLayout=(c,p)=>{
      const h=Math.min(sz.chH,capH),chw=h*c.ratio;
      const half=(c.role.indexOf('current')===0?80:60)*kRef,gap=c.role==='done'?10:14,yb_=p.y+31;
      c.side=(c.role.indexOf('start')>=0?p.side:-p.side)<0?'l':'r';   /* через тропу от юрты (на старте Қобыланды — по другую сторону юрты) */
      const sg=c.side==='l'?-1:1,prim=c.ch.id==='taiburyl';
      /* обычно персонаж стоит через тропу от юрты; если он по эту же сторону (старт: Қобыланды) — за юртой */
      const x0=sg===p.side?p.x+sg*(half+chw/2+gap):p.xr+sg*(rhOf(p.s)*.7+chw/2+gap);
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
      if(curC.isCur){const rib={x0:curC.x-Math.max(60,ribHalf)*curC.k,x1:curC.x+Math.max(60,ribHalf)*curC.k,y0:curC.y+31-110*curC.k-24*curC.k,y1:curC.y+31-110*curC.k+14*curC.k};res.push(rib);}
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
    const ps=roadSvg.children,ks=['E','B','C','R','H','P','G'];ks.forEach((k,i)=>ps[i].setAttribute('d',RD[k].join('')));
    DBG.road=run.map(q=>({x:q.cx,y:q.y,r:q.r}));DBG.pos=pos;DBG.boxes=boxes;
  }
  /* камера <-> прокрутка: прокрутка вверх = вперёд по дороге */
  const camOfScroll=st=>camStart+(maxScroll-st)/sz.kScroll;
  let raf=0;
  box.onscroll=()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;frame(Math.max(camStart,Math.min(camEnd,camOfScroll(box.scrollTop))));});};
  const camInit=keepCam&&lastCam!=null?lastCam:Math.max(camStart,Math.min(camEnd,w.auls[cur].u+Math.log(sz.curS)));
  box.scrollTop=Math.round(maxScroll-(camInit-camStart)*sz.kScroll);
  frame(camInit);
  requestAnimationFrame(()=>stage.classList.add('ready'));
  MAP={frame,box,W,H,dbg:DBG};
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
  $('sndBtn').onclick=e=>{e.stopPropagation();toggleSndPanel();};$('qSndBtn').onclick=e=>{e.stopPropagation();toggleSound();};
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
  if(KMAP_V2())return fillRightV2(r);
  const day=dayGet(),n=X.LESSONS.length,done=doneCount();
  const last=X.LESSONS.map((_,i)=>i).filter(i=>X.isDone(i)).slice(-3).reverse();
  const row=(lbl,a,b)=>`<div class="drow"><b>${esc(lbl)}</b><div class="bar"><span style="width:${Math.min(100,a/b*100)}%"></span></div><i>${esc(tr('day.count',{n:Math.min(a,b),m:b}))}</i></div>`;
  const finished=day.s>=3&&day.r>=1;
  let h=`<section class="card stitch-w" id="cardDay"><div class="stitch"><h2>${esc(tr('day.title'))}</h2>
    <div class="dtask"><span class="dic">${ICO.tri}</span>${row(tr('day.solve'),day.s,3)}</div>
    <div class="dtask"><span class="dic">${BIC.open}</span>${row(tr('day.riddle'),day.r,1)}</div>
    ${finished?`<p class="dgood">${esc(tr('day.done'))}</p>`:''}</div></section>
   <section class="card stitch-w" id="cardTum"><div class="stitch"><h2>${esc(tr('tum.card'))}</h2>
    ${last.length?`<div class="tlast">${last.map(i=>`<button type="button" class="tmini" data-tm="${i}" aria-label="${esc(X.nm(i))}">${X.tumarSVG(i,true)}</button>`).join('')}</div>`:`<p class="tnote">${esc(tr('tum.empty'))}</p>`}
    <p class="tcnt">${esc(tr('tum.total',{n:done,m:n}))}</p>
    <button type="button" class="lnk" id="tumAll">${esc(tr('tum.all'))} →</button></div></section>
   <section class="card stitch-w" id="cardFb"><div class="stitch"><h2>${esc(tr('fb.cardTitle'))}</h2><p class="tnote">${esc(tr('fb.cardText'))}</p><button type="button" class="btn btn-red wide" data-fb>${esc(tr('fb.cardBtn'))}</button></div></section>`;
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

/* v2: правая колонка детской карты (KidsDesktop): серия и тұмары, задание дня с орнаментом, сказка, тұмары, отзыв, ата-ана кабинеті */
function fillRightV2(r){
  const day=dayGet(),n=X.LESSONS.length,done=doneCount(),sn=si().n;
  const last=X.LESSONS.map((_,i)=>i).filter(i=>X.isDone(i)).slice(-3).reverse();
  const pct=v=>Math.min(100,Math.round(v*100));
  const finished=day.s>=3&&day.r>=1;
  let h=`<div class="k-chips"><span class="k-chip k-fl">${K_FLAME}<b>${esc(tr('kmap.days',{n:sn}))}</b></span><button type="button" class="k-chip k-st" id="tumAll">${K_STAR}<b>${esc(tr('hdr.tumars',{n:done}))}</b></button></div>
   <section class="k-card k-day" id="cardDay">${ORN_STRIP}<h2 class="k-eye">${esc(tr('day.title'))}</h2>
    <div class="k-task"><b>${esc(tr('day.solve'))}</b><span class="k-bar"><i style="width:${pct(day.s/3)}%"></i></span><small>${esc(tr('day.count',{n:Math.min(day.s,3),m:3}))}</small></div>
    <div class="k-task"><b>${esc(tr('day.riddle'))}</b><span class="k-bar"><i style="width:${pct(day.r)}%"></i></span><small>${esc(tr('day.count',{n:Math.min(day.r,1),m:1}))}</small></div>
    ${finished?`<p class="k-good">${esc(tr('day.done'))}</p>`:''}</section>
   ${taleCard('')}
   <section class="k-card" id="cardTum"><h2 class="k-eye">${esc(tr('tum.card'))}</h2>
    ${last.length?`<div class="tlast">${last.map(i=>`<button type="button" class="tmini" data-tm="${i}" aria-label="${esc(X.nm(i))}">${X.tumarSVG(i,true)}</button>`).join('')}</div>`:`<p class="k-note">${esc(tr('tum.empty'))}</p>`}
    <p class="k-note">${esc(tr('tum.total',{n:done,m:n}))}</p></section>
   <section class="k-card" id="cardFb"><h2 class="k-eye">${esc(tr('fb.cardTitle'))}</h2><p class="k-note">${esc(tr('fb.cardText'))}</p><button type="button" class="k-3d k-3d-w" data-fb>${esc(tr('fb.cardBtn'))}</button></section>`;
  if(adultsOn())h+=`<section class="k-card k-par" id="cardPar"><h2>${esc(tr('par.title'))}</h2><p class="k-note">${esc(tr('par.lead'))}</p>
    <div class="k-row"><button type="button" class="k-3d k-3d-g" id="parOpen">${esc(tr('par.open'))}</button><button type="button" class="k-3d k-3d-w" id="parLogin">${esc(tr('par.login'))}</button></div><div id="authHome"></div></section>`;
  r.innerHTML=h;
  $('tumAll').onclick=()=>X.go('tumar');
  r.querySelectorAll('[data-tm]').forEach(b=>b.onclick=()=>X.go('tumar'));
  r.querySelectorAll('[data-ktale]').forEach(b=>b.onclick=()=>{fx('tap');openNextTale(+b.dataset.ktale);});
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
const PROG_KEYS=['tb-prog','tb-aprog','tb-kor','tb-leg','tb-pz','tb-ald','tb-aul','tb-path','tb-bonus','tb-pt'];
function isNewVisitor(){if(lget('tb-intro')==='1')return false;return !PROG_KEYS.some(k=>{const v=lget(k);return v&&v!=='[]'&&v!=='0'&&v!=='{"done":[]}';});}
/* v2: первый экран нового посетителя — лендинг (landing.js). Прежняя сцена с Тайбурылом и Қобыланды
   больше не показывается взрослым; дети попадают на путь сказок через «Балаларға → Ертегілер жолын ашу» (туториал как раньше). */
function renderIntro(){
  if(!window.TBLanding){app.innerHTML='';return;}
  TBLanding.render(app,{lang,setLang:l=>X.setLang(l),
    startTrack(k,then){
      lset('tb-intro','1');
      const again=introReplay||lget('tb-tut')!=='1';introReplay=false;
      if(X.trackLocked())X.go('map');else X.setTrack(k);
      if(k==='tales'&&again&&X.track()==='tales')setTimeout(startTutorial,400);
      if(then)setTimeout(then,0);
    }});
}

/* ================= панель «Дыбыс» ================= */
function sndPanelHTML(){
  const sl=(k,lbl,extra)=>`<div class="sl"><label for="vol-${k}"><span>${esc(lbl)}</span><b id="volv-${k}">${Math.round(SND.vol[k]*100)}%</b></label>
    <input type="range" id="vol-${k}" min="0" max="100" step="5" value="${Math.round(SND.vol[k]*100)}" data-vk="${k}" aria-label="${esc(lbl)}">${extra||''}</div>`;
  return `<div class="stitch"><div class="sp-h"><h2>${esc(tr('set.title'))}</h2></div>
   <div class="sl lg"><span class="lgl">${esc(tr('snd.lang'))}</span><div class="lgb lgb-big" role="group" aria-label="${esc(tr('snd.lang'))}"><button type="button" data-lg="kz" aria-pressed="${lang()==='kz'}">${esc(tr('lang.kk'))}</button><button type="button" data-lg="ru" aria-pressed="${lang()==='ru'}">${esc(tr('lang.ru'))}</button></div></div>
   ${X.track()==='puzzles'?`<div class="sl lg sl-pzth"><span class="lgl">${esc(tr('set.pzTheme'))}</span><div class="lgb" role="group" aria-label="${esc(tr('set.pzTheme'))}">${['auto','dark','light'].map(k=>`<button type="button" data-pzth="${k}" aria-pressed="${pzTheme()===k}">${esc(tr('set.pz'+k[0].toUpperCase()+k.slice(1)))}</button>`).join('')}</div></div>
   <div class="sl lg sl-mvs"><span class="lgl">${esc(tr('set.mvSound'))}</span><div class="lgb" role="group" aria-label="${esc(tr('set.mvSound'))}"><button type="button" data-mvs="1" aria-pressed="${mvOn()}">${esc(tr('set.on'))}</button><button type="button" data-mvs="0" aria-pressed="${!mvOn()}">${esc(tr('set.off'))}</button></div></div>
   <div class="sl lg sl-pcs"><span class="lgl">${esc(tr('set.pieces'))}</span><div class="lgb" role="group" aria-label="${esc(tr('set.pieces'))}">${[['classic','set.piecesClassic'],['tale','set.piecesTale']].map(([k,l])=>`<button type="button" data-pcs="${k}" aria-pressed="${(lget('tb-pcs')==='tale'?'tale':'classic')===k}">${esc(tr(l))}</button>`).join('')}</div></div>`:''}
   <div class="sp-h sp-sub"><h3>${esc(tr('snd.title'))}</h3><button type="button" class="pbtn dark" id="spOnOff">${esc(SND.on?tr('snd.off'):tr('snd.on'))}</button></div>
   ${sl('m',tr('snd.music'))}${sl('v',tr('snd.voice'),`<small class="sp-soon">${esc(tr('snd.voiceSoon'))}</small>`)}${sl('f',tr('snd.fx'))}
   <button type="button" class="lnk" id="spIntro">${esc(tr('nav.intro'))}</button>
   <button type="button" class="lnk lnk-fb" data-fb>${ICO.chat}<span>${esc(tr('fb.title'))}</span></button>
   <div class="sp-space"><button type="button" class="lnk" data-space="teacher">${esc(tr('sp.teacher'))}</button><button type="button" class="lnk" data-space="parent">${esc(tr('sp.parent'))}</button><button type="button" class="lnk" data-space="join">${esc(tr('sp.join'))}</button></div>
   <div class="sp-foot">${footLink('privacy','foot.privacy')+' · '+footLink('licenses','foot.licenses')}</div>${adultsOn()&&isMobile()?'<div id="authHomeP"></div>':''}</div>`;
}
let spOpen=false;
function ensurePanel(){
  let p=$('sndp');
  if(!p){p=document.createElement('div');p.id='sndp';p.className='sndp card';p.setAttribute('role','dialog');p.setAttribute('aria-label',tr('snd.title'));p.hidden=true;$('shell').appendChild(p);
    p.addEventListener('input',e=>{const r=e.target.closest('[data-vk]');if(!r)return;const k=r.dataset.vk;SND.vol[k]=+r.value/100;$('volv-'+k).textContent=r.value+'%';saveSnd();applyVol();if(k==='m')syncMusic();if(k==='f')fx('ok');});
    p.addEventListener('click',e=>{
      e.stopPropagation();
      if(e.target.closest('#authHomeP')){closeSndPanel();return;}
      if(e.target.closest('[data-fb]')){closeSndPanel();openFeedback();return;}
      const sp=e.target.closest('[data-space]');if(sp){e.preventDefault();closeSndPanel();if(window.TBSpace)TBSpace.open(sp.dataset.space);return;}
      if(e.target.closest('#spOnOff')){toggleSound();p.innerHTML=sndPanelHTML();mountPanelExtras(p);return;}
      const lg=e.target.closest('[data-lg]');if(lg){X.setLang(lg.dataset.lg);return;}
      const ms=e.target.closest('[data-mvs]');if(ms){lset('tb-mvsnd',ms.dataset.mvs);p.innerHTML=sndPanelHTML();mountPanelExtras(p);if(ms.dataset.mvs==='1')mvfx('move');return;}
      const pc=e.target.closest('[data-pcs]');if(pc){lset('tb-pcs',pc.dataset.pcs);p.innerHTML=sndPanelHTML();mountPanelExtras(p);X.render();return;}
      const pt=e.target.closest('[data-pzth]');if(pt){lset('tb-pzth',pt.dataset.pzth);applyPz();p.innerHTML=sndPanelHTML();mountPanelExtras(p);return;}
      const tk=e.target.closest('[data-trk]');if(tk){if(tk.dataset.trk!==X.track()){closeSndPanel();X.setTrack(tk.dataset.trk);}return;}
      if(e.target.closest('#spIntro')){closeSndPanel();introReplay=true;X.go('intro');}
    });
    document.addEventListener('click',e=>{if(spOpen&&!e.target.closest('#sndp')&&!e.target.closest('#sndBtn')&&!e.target.closest('#sndBtnM')&&!e.target.closest('#sndBtnS')&&!e.target.closest('#qSndBtn')&&!e.target.closest('#qSndM'))closeSndPanel();});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&spOpen)closeSndPanel();});
  }
  return p;
}
function mountPanelExtras(p){const h=p.querySelector('#authHomeP');if(h&&window.TBAuth)window.TBAuth.mountHome(h);}
/* звук вкл/выкл (кнопка в панели и быстрая кнопка в шапке) */
function toggleSound(){SND.on=!SND.on;SND.started=true;if(!SND.ctx)unlock();saveSnd();syncMusic();if(SND.on)fx('ok');syncSndBtns();const p=$('sndp');if(p&&!p.hidden){p.innerHTML=sndPanelHTML();mountPanelExtras(p);}}
function toggleSndPanel(){spOpen?closeSndPanel():openSndPanel();}
function openSndPanel(){const p=ensurePanel();p.innerHTML=sndPanelHTML();mountPanelExtras(p);p.setAttribute('aria-label',tr('snd.title'));p.hidden=false;spOpen=true;
  const b=['sndBtn','sndBtnM','sndBtnS'].map($).find(x=>x&&x.offsetParent!==null);
  if(b){const r=b.getBoundingClientRect();p.style.top=Math.round(r.bottom+8)+'px';p.style.right=Math.max(8,Math.min(Math.round(innerWidth-r.right),innerWidth-p.offsetWidth-8))+'px';}   /* v2: справа от кнопки есть аватарка — панель не должна уходить за левый край */
  document.querySelectorAll('#sndBtn,#sndBtnM,#sndBtnS').forEach(b=>b.setAttribute('aria-expanded','true'));}
function closeSndPanel(){const p=$('sndp');if(p)p.hidden=true;spOpen=false;document.querySelectorAll('#sndBtn,#sndBtnM,#sndBtnS').forEach(b=>b.setAttribute('aria-expanded','false'));}
function syncSndBtns(){
  document.querySelectorAll('#sndBtn,#sndBtnM,#sndBtnS').forEach(b=>{b.innerHTML=ICO.gear;b.setAttribute('aria-label',tr('set.title'));b.title=tr('set.title');});
  document.querySelectorAll('#qSndBtn,#qSndM').forEach(b=>{b.innerHTML=SND.on?ICO.spk:ICO.spkOff;const l=SND.on?tr('snd.quickOff'):tr('snd.quickOn');b.setAttribute('aria-label',l);b.title=l;});
  document.querySelectorAll('#fbBtnM,#fbBtnS').forEach(b=>{b.innerHTML=ICO.chat;b.setAttribute('aria-label',tr('fb.icon'));b.title=tr('fb.icon');});
  const ls=$('langS');if(ls)ls.innerHTML=`<button type="button" data-lg="kz" aria-pressed="${lang()==='kz'}" aria-label="${esc(tr('lang.kk'))}">${esc(tr('lang.kkShort'))}</button><button type="button" data-lg="ru" aria-pressed="${lang()==='ru'}" aria-label="${esc(tr('lang.ru'))}">${esc(tr('lang.ruShort'))}</button>`;
  if(ls)ls.setAttribute('aria-label',tr('lang.switch'));
}
/* ================= отзыв: окно с WhatsApp и почтой. Сайт ничего не сохраняет и не отправляет =================
   Родительской проверки (пример на умножение) больше нет (P4): разделы для взрослых открываются сразу, удаление — через «Вы уверены?». */
const FB_WA='77067037054',FB_MAIL='hello@taiburyl.com';
function openFeedback(){
  if($('fbov'))return;
  const prev=document.activeElement;
  const o=document.createElement('div');o.id='fbov';o.className='fbov';
  const close=()=>{document.removeEventListener('keydown',key,true);o.remove();document.documentElement.classList.remove('modal');if(prev&&prev.focus)try{prev.focus({preventScroll:true});}catch(e){}};
  const key=e=>{if(e.key==='Escape'){e.stopPropagation();close();}else if(e.key==='Tab'){const f=[...o.querySelectorAll('a[href],button,input')].filter(x=>!x.disabled&&x.offsetParent!==null);if(!f.length)return;const i=f.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus();}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus();}}};
  const modal=()=>{
    const wa=`https://wa.me/${FB_WA}?text=${encodeURIComponent(tr('fb.waText')+' ')}`,ml=`mailto:${FB_MAIL}?subject=${encodeURIComponent(tr('fb.mailSubject'))}`;
    o.innerHTML=`<div class="fbc stitch-w" role="dialog" aria-modal="true" aria-labelledby="fbh"><div class="stitch"><h2 id="fbh">${esc(tr('fb.title'))}</h2><p class="fb-lead">${esc(tr('fb.modalLead'))}</p>
    <div class="fb-btns"><a class="btn btn-red fb-wa" id="fbWa" href="${wa}" target="_blank" rel="noopener noreferrer">${esc(tr('fb.wa'))}</a><a class="btn fb-mail" id="fbMail" href="${ml}">${esc(tr('fb.mail'))}</a></div>
    <p class="fb-note">${esc(tr('fb.note'))}</p><div class="fb-row"><button type="button" class="btn" id="fbX">${esc(tr('aria.close'))}</button></div></div></div>`;
    $('fbX').onclick=close;$('fbWa').focus();};
  o.addEventListener('click',e=>{if(e.target===o)close();});
  document.addEventListener('keydown',key,true);document.documentElement.classList.add('modal');
  document.body.appendChild(o);modal();
}
/* ссылка на экране завершения 1-го и 3-го аула: один раз для каждого (localStorage), без всплывающих окон */
function feedbackLink(i){
  if(i!==0&&i!==2)return '';
  const k='tb-fbhint-'+(i+1);if(lget(k)==='1')return '';lset(k,'1');
  return `<button type="button" class="lnk fb-done" data-fb>${esc(tr('fb.doneLink'))}</button>`;
}

/* ================= трек «играющих»: взрослый стиль (pz.css) и тема оформления =================
   html.trk-pz включается только в треке задач (кроме экрана знакомства); data-pz = dark | light.
   Выбор хранится в tb-pzth: auto (как на устройстве, по умолчанию) | dark | light. */
const pzTheme=()=>{const v=lget('tb-pzth');return v==='dark'||v==='auto'?v:'light';};   /* v2: по умолчанию светлая */
const sysDark=()=>!!(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches);
let pzForce=false;   /* space.js: открыт кабинет группы «играющих» — взрослый стиль на любом треке устройства */
function applyPz(v){
  const vv=v||X.view(),h=document.documentElement,on=(X.track()==='puzzles'&&vv!=='intro')||(pzForce&&vv==='space');
  h.classList.toggle('trk-pz',on);
  const t=pzTheme(),th=t==='auto'?(sysDark()?'dark':'light'):t;
  if(on)h.dataset.pz=th;else delete h.dataset.pz;
  /* тёмная тема v2 — во взрослой части (трек задач, аккаунт, кабинеты); сказки и карта всегда светлые */
  const adult=on||['adult','group','parent','teacher','space'].includes(vv);
  if(adult&&th==='dark')h.dataset.theme='dark';else delete h.dataset.theme;
}
if(window.matchMedia)matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(X)applyPz();});

/* ================= оболочка: меню, шапка телефона ================= */
const SEL={map:'path',lesson:'path',path:'path',play:'play',tasks:'tasks',trials:'tasks',aldar:'tasks',tales:'tales',korkyt:'tales',ktale:'tales',legends:'tales',legend:'tales',
  tumar:'tumars',ptrain:'trainer',amap:'aldar',alesson:'aldar',adult:'adults',group:'adults',parent:'adults',teacher:'adults'};
const GO={trainer:'ptrain',path:'map',play:'play',tasks:'tasks',tales:'tales',tumars:'tumar',aldar:'amap'};
/* вызывается ДО отрисовки раздела: оболочка (меню, правая колонка) должна уже иметь итоговый вид, иначе карта измерит чужую ширину */
function prepare(v){const sh=$('shell');if(!sh)return;applyPz(v);sh.classList.toggle('k2',KMAP_V2());sh.dataset.track=X.track()==='puzzles'?'puzzles':'tales';sh.dataset.view=v==='intro'?'intro':(v==='map'||v==='path')?'map':'page';const rc=$('rcol');if(rc)rc.hidden=!(v==='map'||v==='path');}
function shell(){
  const sh=$('shell');if(!sh)return;
  const v=X.view();
  sh.dataset.view=v==='intro'?'intro':(v==='map'||v==='path')?'map':'page';
  const pz=X.track()==='puzzles';
  sh.dataset.track=pz?'puzzles':'tales';
  sh.classList.toggle('k2',KMAP_V2());   /* v2: тёмная боковая панель сказок — только с новой картой-степью */
  applyPz();
  let sel=SEL[v]||(pz?'trainer':'path');
  if(pz&&v==='ptrain'&&window.TBTrainer&&TBTrainer.screen){const sc=TBTrainer.screen();sel=sc==='home'?'trainer':sc==='test'?'test':sc==='openings'?'openings':sc==='rush'?'rush':'puzzles';}
  const lockPz=pz&&X.trackLocked();
  /* v2: меню трека — Басты · Есептер · Дебюттер · Талдау (+ Ойын в верхнем меню компьютера) */
  const pzBase=[['trainer',tr('nav.home')]].concat(window.TBHype?[['rush',tr('nav.rush')]]:[],[['puzzles',tr('nav.puzzles')],['openings',tr('nav.openings')],['test',tr('nav.test')]]);
  const pzItems=pzBase.concat(lockPz?[]:[['play',tr('nav.play')]]);
  const items=pz?pzItems
    :[['path',tr('nav.path')],['play',tr('nav.playK')],['tasks',tr('nav.tasksK')],['tales',tr('nav.tales')],['tumars',tr('nav.tumars')],['aldar',tr('nav.aldar')]];
  const icoOf=k=>pz&&PZI[k]&&window.TBI?TBI(PZI[k]):ICO[k];
  $('nav').innerHTML=items.map(([k,l])=>`<button type="button" data-v="${k}" ${sel===k?'aria-current="true"':''}>${icoOf(k)}<span>${esc(l)}</span></button>`).join('');
  $('nav').setAttribute('aria-label',tr('aria.menu'));
  const adults=adultsOn();
  const meU=window.TBAuth&&TBAuth.user&&TBAuth.user(),me=!!(meU&&meU.role==='self');   /* роль «Өзім үшін»: пункт ведёт на «Менің прогресім» */
  const b4=adults?['adults',me?TBAuth.text('meProg'):tr('nav.parents')]:['tumars',tr('nav.tumars')];
  const bi=pz?pzBase
    :[['path',tr('nav.pathM')],['play',tr('nav.playK')],['tales',tr('nav.tales')],b4];
  $('bnav').innerHTML=bi.map(([k,l])=>`<button type="button" data-v="${k}" ${sel===k?'aria-current="true"':''}>${icoOf(k)}<span>${esc(l)}</span></button>`).join('');
  pzHeader(pz);modeSwitch(pz);
  $('bnav').setAttribute('aria-label',tr('aria.menuBottom'));
  /* шапка телефона */
  const done=doneCount();
  $('mtc').innerHTML=`${ICO.tri}<b>${done}</b>`;   /* в шапке телефона — только число: место для переключателя режима */
  $('mtc').setAttribute('aria-label',tr('nav.tumars')+': '+done);$('mtc').hidden=pz;
  syncSndBtns();
  const sm=$('streakM'),sn=si().n;if(sm){sm.hidden=sn<1;sm.innerHTML=ICO.flame+'<b>'+sn+'</b>';sm.title=tr('streak.label',{n:sn});sm.setAttribute('aria-label',tr('streak.label',{n:sn}));}
  const ft=$('foot');if(ft)ft.innerHTML=esc(X.t().foot)+' · '+footLinks();
  $('rcol').hidden=!(v==='map'||v==='path');
  const sp=$('sndp');if(sp&&!sp.hidden){sp.innerHTML=sndPanelHTML();mountPanelExtras(sp);}
  sh.classList.toggle('has-adults',adults);
  syncMusic();
}
/* v2: иконки Lucide для трека задач */
const PZI={trainer:'house',rush:'zap',puzzles:'puzzle',openings:'book-open',test:'chart-line',play:'swords',adults:'user'};
/* v2: шапка трека задач — плашка уровня (последний тест) и круглая аватарка с буквой (вход/профиль) */
function pzHeader(pz){
  const mt=$('mtop'),sh=$('shell');if(!mt)return;
  sh.classList.toggle('v2-pz',pz);
  let rate=$('rateM'),av=$('avM');
  if(!rate){rate=document.createElement('span');rate.id='rateM';rate.className='v-chip v2-rate';mt.insertBefore(rate,$('sndBtnM'));}
  if(!av){av=document.createElement('button');av.type='button';av.id='avM';av.className='v2-av';mt.appendChild(av);
    av.onclick=()=>{if(window.TBAuth)TBAuth.openAccount();};}
  const h=window.TBAssess?TBAssess.history():[],last=h.length?h[h.length-1]:null;
  rate.hidden=!pz||!last;if(last){rate.textContent=String(last.r);rate.setAttribute('aria-label',tr('nav.level')+': '+last.r);}
  const u=window.TBAuth&&TBAuth.user&&TBAuth.user();
  const letter=u?String((u.name||u.email||'?').trim()[0]||'?').toUpperCase():'';
  av.hidden=!pz;av.innerHTML=letter?`<span>${esc(letter)}</span>`:(window.TBI?TBI('user'):'');
  av.setAttribute('aria-label',u?tr('nav.profile'):tr('nav.login'));
}
/* переключатель режима «Балалар | Ересектер»: одно место в обеих оболочках — шапка справа (на телефоне — в шапке, без меню).
   Выбор хранится в tb-track (app.js → setTrack). Ребёнку группы (трек закреплён) и в режиме класса не показывается */
function modeSwitch(pz){
  const w=$('modeSw');if(!w)return;
  const off=X.trackLocked()||X.view()==='intro';
  w.hidden=off;if(off)return;
  w.setAttribute('aria-label',tr('mode.aria'));
  w.innerHTML=[['kids',tr('mode.kids'),!pz],['adult',tr('mode.adult'),pz]].map(([k,l,on])=>`<button type="button" data-mode="${k}" aria-pressed="${on}">${esc(l)}</button>`).join('');
  placeChips();
}
function navClick(e){
  const b=e.target.closest('[data-v]');if(!b)return;const k=b.dataset.v;unlock();
  if(k==='adults'){const ab=$('adultBtn');if(ab)ab.click();return;}
  if(k==='puzzles'&&window.TBTrainer){X.setMode('chess');TBTrainer.showThemes();return;}
  if(k==='trainer'&&window.TBTrainer){TBTrainer.home();return;}
  if(k==='rush'&&window.TBHype){X.setMode('chess');TBHype.open();return;}
  if(k==='test'&&window.TBAssess){X.setMode('chess');TBAssess.open();return;}
  if(k==='openings'&&window.TBOpenings){X.setMode('chess');TBOpenings.open();return;}
  if(k==='aldar')X.setMode('aldar');else if(GO[k]&&k!=='path'&&k!=='trainer')X.setMode('chess');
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
  if(isMobile()){if(w.parentNode!==mt)mt.insertBefore(w,$('mtc'));}else if(w.parentNode!==foot)foot.insertBefore(w,$('adultBtn'));
  const ms=$('modeSw');if(!ms)return;
  const pz=X&&X.track()==='puzzles',to=isMobile()?mt:pz?foot:document.querySelector('.stage');
  if(ms.parentNode!==to)to.insertBefore(ms,isMobile()?$('mbrand').nextSibling:to.firstChild);}
function init(ctx){
  X=ctx;
  placeChips();if(window.matchMedia)matchMedia('(max-width:759px)').addEventListener('change',()=>{placeChips();if(X.view()==='map'||X.view()==='path')X.render();});
  $('nav').onclick=navClick;$('bnav').onclick=navClick;
  /* логотип ведёт на лендинг; ребёнок группы (трек закреплён) — как раньше, на свою главную */
  const toHome=()=>{if(X.trackLocked())X.go(X.track()==='puzzles'?'ptrain':'map');else{closeSndPanel();X.go('intro');window.scrollTo({top:0});}};
  $('home').onclick=toHome;$('mbrand').onclick=toHome;
  $('home').setAttribute('aria-label','Taiburyl — '+tr('nav.landing'));$('mbrand').setAttribute('aria-label','Taiburyl — '+tr('nav.landing'));
  $('modeSw').onclick=e=>{const b=e.target.closest('[data-mode]');if(!b)return;const k=b.dataset.mode==='adult'?'puzzles':'tales';
    if(X.trackLocked())return;closeSndPanel();if(k!==X.track()){lset('tb-intro','1');X.setTrack(k);}else X.go(k==='puzzles'?'ptrain':'map');};
  $('mtc').onclick=()=>X.go('tumar');
  $('sndBtnM').onclick=e=>{e.stopPropagation();toggleSndPanel();};
  $('sndBtnS').onclick=e=>{e.stopPropagation();toggleSndPanel();};
  $('qSndM').onclick=e=>{e.stopPropagation();toggleSound();};
  $('langS').onclick=e=>{const b=e.target.closest('[data-lg]');if(b&&b.dataset.lg!==lang())X.setLang(b.dataset.lg);};
  document.addEventListener('click',e=>{const f=e.target.closest('[data-fb]');if(f&&!f.closest('#sndp')){e.stopPropagation();closeSndPanel();openFeedback();return;}
    const s=e.target.closest('[data-space]');if(s&&!s.closest('#sndp')){e.preventDefault();e.stopPropagation();closeSndPanel();if(window.TBSpace)TBSpace.open(s.dataset.space);}});
  document.querySelector('.snav-orn').innerHTML=ORN;
  applyVol();
}
/* на телефоне «Есептер» и «Алдар Көсе» лежат внутри «Ойын» */
function mobileLinks(){
  if(!isMobile()||X.view()!=='play'||$('altLinks')||X.track()==='puzzles')return;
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
window.TBR={mvfx,pzCab(on){pzForce=!!on;applyPz();},aulName,lessonIndex:id=>X.LESSONS.findIndex(l=>l.id===id),feedbackLink,mapDebug:()=>MAP&&MAP.dbg,prepare,sayGate,startTutorial,init,afterRender,setTab,renderMap,renderPath,renderTales,renderIntro,isNewVisitor,onSolve,fx,playVoice,syncMusic,
  markIntroSeen(){lset('tb-intro','1');},theme:pzTheme,setTheme(v){lset('tb-pzth',v==='dark'||v==='auto'?v:'light');applyPz();}};
})();
