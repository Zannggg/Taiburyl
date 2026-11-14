/* Раздел «Тарих / История»: интерактивные сказки о том, что было на самом деле. Рассказчик — Қорқыт ата.
   Тексты сказок лежат в data/tarih-*.js (window.TB_TARIH), здесь только показ и задания.
   Файл подключается ПЕРЕД app.js; рисовалки и состояние приложения (t, render, svg, land, yurt…) app.js передаёт в TBTarih.init.
   Раздел бесплатный, в карту аулов не входит. Прогресс и тұмары хранятся как у остальных разделов: у гостя в localStorage (tb-tarih),
   у выбранного ребёнка — в его профиле с синхронизацией кабинета (запись tarih.<id>/tale, см. мост в app.js). */
window.TBTarih=(function(){
'use strict';
/* из app.js (init) */
let X=null,t,render,svg,land,sun,cloud,yurt,G,horse,WH,TAI,korkytFig,aulBack,man,womanFig,C,TX,SW,flowers,grass,camel,river,ERA,ARU,birds,DEFS,FRAME,RM,medal,korIcon,tumarSVG,closeOv,app,ruPl;
function init(ctx){X=ctx;({ruPl,t,render,svg,land,sun,cloud,yurt,G,horse,WH,TAI,korkytFig,aulBack,man,womanFig,C,TX,SW,flowers,grass,camel,river,ERA,ARU,birds,DEFS,FRAME,RM,medal,korIcon,tumarSVG,closeOv,app}=ctx);}
const UI={
  kz:{nav:'Тарих',lead:'Қорқыт ата шын болған оқиғаларды айтып береді.',toTask:'Тапсырма →',scenes:n=>`${n} көрініс`},
  ru:{nav:'История',lead:'Қорқыт ата рассказывает о том, что было на самом деле.',toTask:'Задание →',scenes:n=>`${n} ${ruPl(n,'сцена','сцены','сцен')}`}
};
const list=()=>window.TB_TARIH||[];
const lk=()=>X.lang()==='kz'?'kk':'ru';
const tx=o=>o?o[lk()]:'';
const ui=()=>UI[X.lang()==='kz'?'kz':'ru'];

/* ---------- прогресс: хранит app.js так же, как сказки Қорқыт ата (LS → профиль ребёнка → синхронизация кабинета).
   Тұмар сказки есть у того, кто её прошёл: X.done — множество id пройденных сказок, X.at — на какой сцене остановились. */
const isDone=id=>X.done.has(id);

function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const idx=n=>[...Array(n).keys()];

/* ---------- состояние открытой сказки ---------- */
let TS=null;
function newTask(){
  const task=list()[TS.n].scenes[TS.i].task;
  TS.ok=false;TS.hint=false;TS.busy=false;TS.tried=[];TS.wob=[];
  if(task.type==='order'){
    const n=task.cards.length;let p=shuffle(idx(n));
    for(let k=0;k<8&&p.every((v,i)=>v===i);k++)p=shuffle(idx(n));
    if(p.every((v,i)=>v===i))p.push(p.shift());
    TS.perm=p;TS.slots=Array(n).fill(null);
  }else if(task.type==='map')TS.perm=[];
  else TS.perm=shuffle(idx(task.options.length));
}
function open(n){
  const S=list()[n];if(!S)return;
  const fin=isDone(S.id),at=fin?0:Math.min(X.at.get(S.id),S.scenes.length-1);
  TS={n,i:at,step:'read',max:fin?S.scenes.length-1:at};
  X.go('ttale');
}
function go(i,step){
  TS.i=i;TS.step=step;if(i>TS.max)TS.max=i;
  if(step==='task')newTask();
  const S=list()[TS.n];
  if(!isDone(S.id))X.at.set(S.id,TS.max);
  renderTale();
  const sc=document.getElementById('scene');if(sc&&sc.getBoundingClientRect().top<0)sc.scrollIntoView({block:'start'});
}

/* ---------- картинки к сценам (по id сказки) ---------- */
const ART={
  khanate:[
    ()=>land('day')+sun(700,76,24)+cloud(210,64,.7)
      +[[80,326,.5],[165,342,.56,1],[255,328,.5],[345,346,.56],[440,330,.5,1],[530,346,.56],[620,328,.5],[715,344,.56,1]].map(p=>yurt(p[0],p[1],p[2],!!p[3])).join('')
      +G(330,436,.55,horse(WH))+G(470,432,.5,horse(TAI),true)+G(600,438,.55,horse(WH))+G(690,430,.5,horse(TAI))
      +G(150,440,1.35,korkytFig()),
    ()=>land('day')+sun(680,84,28)+cloud(170,70,.6)+aulBack()
      +G(320,436,1.6,man('#2C6E8E'))+G(480,436,1.6,man(C.redD))
      +TX(320,150,'Керей',30,C.ink)+TX(480,150,'Жәнібек',30,C.ink)+flowers([[590,436],[230,440,1]]),
    ()=>land('eve')+sun(680,116,34)+cloud(300,66,.6)
      +`<path d="M40,396 C200,372 420,410 760,372" fill="none" stroke="#FFFDF6" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round" opacity=".8"/>`
      +G(170,426,.72,camel(true))+G(330,430,.86,camel(true))+G(510,434,1,camel(true))+G(660,438,1.25,man('#2C6E8E')),
    ()=>land('day')+cloud(160,66,.7)+sun(690,80,24)+river()+yurt(120,304,.6,false)+yurt(690,300,.6,true)
      +G(330,440,1.55,man('#7A2E5A'))+G(480,440,1.55,man('#2C6E8E'),true)+flowers([[600,438],[650,430,1],[210,440,1]]),
    ()=>land('day')+sun(680,84,28)+cloud(200,66,.7)+aulBack()+yurt(300,338,.5,true)+yurt(420,346,.7,false)+yurt(545,336,.5,false)
      +G(240,436,1,ERA({expr:'grin'}))+G(320,436,.95,ARU({pose:'wave',expr:'grin'}))+G(620,434,.85,horse(WH))+birds([[330,96,.8],[380,80,.7],[520,110,.7]]),
    ()=>land('day')+sun(400,110,38)+cloud(150,70,.6)+cloud(650,60,.6)+yurt(280,372,1.25,false)
      +G(500,438,1.7,man(C.red))+G(630,438,1.2,man('#2C6E8E'))+G(710,438,1.15,womanFig('#7A2E5A'))+flowers([[90,438],[140,430,1],[760,440,1]])
  ]
};
function sceneArt(S,i){const a=ART[S.id];return a&&a[i]?a[i]():land('day')+sun(670,86,30)+aulBack()+G(380,430,1.75,korkytFig());}

/* ---------- карта: схема Казахстана из трёх крупных зон, без точных границ ---------- */
const ZPOS={'south-east':[598,328],'center':[400,140],'south-west':[202,328],'north':[400,140],'west':[200,140],'east':[600,140]};
const ZDECOR={
  'south-east':(x,y)=>`<ellipse cx="${x-88}" cy="${y+4}" rx="26" ry="9" fill="#5FA8C8" ${SW(2)}/>`
    +[0,1,2,3,4,5,6].map(k=>`<path d="M${x-34+k*17},${y+36} q-6,-14 -22,-22" fill="none" stroke="#5FA8C8" stroke-width="4" stroke-linecap="round"/>`).join('')
    +[[x-6,y+66,.8],[x+48,y+66,1],[x+98,y+62,.8]].map(p=>`<path d="M${p[0]-30*p[2]},${p[1]} L${p[0]},${p[1]-44*p[2]} L${p[0]+30*p[2]},${p[1]} Z" fill="#8FA2C8" ${SW(2)}/><path d="M${p[0]-9*p[2]},${p[1]-31*p[2]} L${p[0]},${p[1]-44*p[2]} L${p[0]+9*p[2]},${p[1]-31*p[2]} L${p[0]},${p[1]-25*p[2]} Z" fill="#F7F3E8"/>`).join(''),
  'center':(x,y)=>[[x-76,y+48],[x,y+58],[x+76,y+48]].map(p=>`<path d="M${p[0]-32},${p[1]} q32,-30 64,0" fill="#C29C4E" ${SW(2)}/>`).join('')+grass(x-112,y+16,'#8A6A2A')+grass(x+114,y+14,'#8A6A2A'),
  'south-west':(x,y)=>`<path d="M${x-112},${y+12} c-6,-24 22,-36 36,-18 c14,18 -4,40 -22,36 c-8,-2 -12,-8 -14,-18 Z" fill="#5FA8C8" ${SW(2)}/>`
    +`<path d="M${x-74},${y+18} c34,6 40,34 78,30 c30,-4 40,10 66,4" fill="none" stroke="#5FA8C8" stroke-width="6" stroke-linecap="round"/>`
};
const TOK0=[112,112];
function mapSVG(task,label){
  const zs=task.zones,done=TS.ok;
  const land_=`<rect width="800" height="450" fill="#CFE3E8"/>
   <path d="M74,146 C120,70 268,54 404,66 C524,46 690,78 744,152 C786,226 764,336 694,394 C604,434 474,402 384,414 C284,434 172,424 112,364 C50,302 40,208 74,146 Z" fill="#E4CB8A" ${SW(3)}/>
   <path d="M74,146 C120,70 268,54 404,66 C524,46 690,78 744,152" fill="none" stroke="#FFF6DC" stroke-width="3" stroke-opacity=".5" stroke-dasharray="3 9" stroke-linecap="round"/>
   <path d="M0,214 C40,208 62,238 56,286 C52,330 70,372 40,408 L0,420 Z" fill="#5FA8C8" ${SW(2.5)}/>
   <g transform="translate(742,62)"><circle r="30" fill="${C.cream}" ${SW(2.5)}/><path d="M0,-26 L6,-6 L26,0 L6,6 L0,26 L-6,6 L-26,0 L-6,-6 Z" fill="${C.goldL}" ${SW(1.6)}/><path d="M0,-26 L6,-6 L-6,-6 Z" fill="${C.red}" ${SW(1.4)}/></g>`;
  const zones=zs.map(z=>{
    const p=ZPOS[z.position]||ZPOS.center,tried=TS.tried.includes(z.id),hit=done&&z.correct;
    return `<g class="th-zone${tried?' tried':''}${hit?' hit':''}" data-z="${z.id}" role="button" tabindex="${done?-1:0}" aria-label="${tx(z)}">
      <ellipse cx="${p[0]}" cy="${p[1]}" rx="160" ry="86" fill="${hit?C.goldL:'#FFFDF6'}" fill-opacity="${hit?.75:.5}" stroke="${C.ink}" stroke-width="3" stroke-dasharray="${hit?'0':'10 8'}"/>
      ${(ZDECOR[z.position]||(()=>''))(p[0],p[1])}
      ${TX(p[0],p[1]-36,tx(z),30,C.ink)}</g>`;}).join('');
  const zc=zs.find(z=>z.correct),pc=ZPOS[zc.position]||ZPOS.center;
  const at=done?[pc[0],pc[1]+24]:TOK0;
  const tok=`<g class="th-tok${done?'':' live'}" id="thTok" transform="translate(${at[0]},${at[1]})${done?' scale(.8)':''}" data-x="${at[0]}" data-y="${at[1]}">
     <circle r="58" fill="${C.cream}" ${SW(3)}/><circle r="49" fill="none" stroke="${C.gold}" stroke-width="2.5" stroke-dasharray="4 5"/>
     ${G(-8,40,.58,camel(true))}</g>`;
  return `<svg class="fade th-map" id="thMap" viewBox="0 0 800 450" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="${label}">${DEFS}${land_}${zones}${tok}${FRAME}</svg>`;
}
function bindMap(task){
  const sv=document.getElementById('thMap'),tok=document.getElementById('thTok');if(!sv||!tok||TS.ok)return;
  const drop=id=>{
    if(TS.ok||!id)return;
    const z=task.zones.find(q=>q.id===id);if(!z)return;
    if(z.correct){TS.ok=true;TS.hint=false;TBR.fx('ok');}
    else{TS.hint=true;if(!TS.tried.includes(id))TS.tried.push(id);TBR.fx('tap');}
    renderTale();
  };
  const local=e=>{const m=sv.getScreenCTM();if(!m)return {x:0,y:0};const pt=sv.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(m.inverse());};
  const bx=+tok.dataset.x,by=+tok.dataset.y;
  let st=null,lastDrag=0;
  tok.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0))return;
    const p=local(e);st={id:e.pointerId,x:p.x,y:p.y,moved:false};
    try{tok.setPointerCapture(e.pointerId);}catch(_){}
    tok.classList.add('drag');e.preventDefault();
  });
  tok.addEventListener('pointermove',e=>{
    if(!st||e.pointerId!==st.id)return;
    const p=local(e),dx=p.x-st.x,dy=p.y-st.y;
    if(!st.moved&&Math.hypot(dx,dy)<6)return;
    st.moved=true;
    tok.setAttribute('transform',`translate(${Math.max(40,Math.min(760,bx+dx))},${Math.max(40,Math.min(410,by+dy))}) scale(1.08)`);
    e.preventDefault();
  });
  const end=(e,cancel)=>{
    if(!st||e.pointerId!==st.id)return;
    const s=st;st=null;tok.classList.remove('drag');
    try{tok.releasePointerCapture(e.pointerId);}catch(_){}
    if(!s.moved)return;
    lastDrag=Date.now();
    let id=null;
    if(!cancel){
      tok.style.pointerEvents='none';
      const n=document.elementFromPoint(e.clientX,e.clientY),g=n&&n.closest&&n.closest('[data-z]');
      tok.style.pointerEvents='';
      if(g&&sv.contains(g))id=g.dataset.z;
    }
    if(id)drop(id);else tok.setAttribute('transform',`translate(${bx},${by})`);
  };
  tok.addEventListener('pointerup',e=>end(e,false));
  tok.addEventListener('pointercancel',e=>end(e,true));
  /* без перетаскивания: нажать на зону (и Enter/пробел с клавиатуры) */
  sv.addEventListener('click',e=>{if(Date.now()-lastDrag<400)return;const g=e.target.closest('[data-z]');if(g)drop(g.dataset.z);});
  sv.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const g=e.target.closest('[data-z]');if(g){e.preventDefault();drop(g.dataset.z);}});
}

/* ---------- задания ---------- */
function optsHTML(task){
  return `<div class="opts th-opts" id="thOpts">${TS.perm.map(k=>{const o=task.options[k],tried=TS.tried.includes(k),win=TS.ok&&o.correct;
    return `<button type="button" class="btn${win?' ok':''}${tried?' th-tried':''}" data-o="${k}" ${TS.ok||tried?'aria-disabled="true"':''}>${tx(o)}</button>`;}).join('')}</div>`;
}
function taskHTML(task){
  const q=tx(task.question);
  if(task.type==='choice')return `<p class="th-q">${q}</p>${optsHTML(task)}`;
  if(task.type==='fill'){
    const parts=q.split('___'),w=tx(task.options.find(o=>o.correct));
    return `<p class="th-q">${parts[0]}<span class="th-blank${TS.ok?' ok':''}">${TS.ok?w:'&nbsp;'}</span>${parts.slice(1).join('___')}</p>${optsHTML(task)}`;
  }
  if(task.type==='map')return `<p class="th-q">${q}</p>`;
  /* order */
  const card=c=>`<button type="button" class="btn th-card${TS.wob.includes(c)?' shake':''}" data-card="${c}" ${TS.ok?'aria-disabled="true"':''}>${tx(task.cards[c])}</button>`;
  return `<p class="th-q">${q}</p>
    <ol class="th-slots${TS.ok?' ok':''}" id="thSlots">${TS.slots.map((c,k)=>`<li class="th-slot${c!=null?' full':''}" data-slot="${k}"><i>${k+1}</i>${c!=null?card(c):''}</li>`).join('')}</ol>
    <div class="th-pool" id="thPool" data-pool="1">${TS.perm.filter(c=>!TS.slots.includes(c)).map(card).join('')}</div>`;
}
function bindOpts(task){
  const el=document.getElementById('thOpts');if(!el)return;
  el.onclick=e=>{
    const b=e.target.closest('[data-o]');if(!b||TS.ok)return;
    const k=+b.dataset.o;if(TS.tried.includes(k))return;
    if(task.options[k].correct){TS.ok=true;TS.hint=false;TBR.fx('ok');}
    else{TS.hint=true;TS.tried.push(k);TBR.fx('tap');}
    renderTale();
  };
}
function orderCheck(task){
  if(TS.slots.some(c=>c==null)){renderTale();return;}
  if(TS.slots.every((c,k)=>c===k)){TS.ok=true;TS.hint=false;TBR.fx('ok');renderTale();return;}
  /* не всё на месте: карточки, вставшие верно, остаются, остальные возвращаются вниз; Қорқыт ата подсказывает */
  TS.hint=true;TS.wob=TS.slots.filter((c,k)=>c!==k);TS.busy=true;TBR.fx('tap');
  renderTale();
  const back=()=>{if(!TS||!TS.busy)return;TS.slots=TS.slots.map((c,k)=>c===k?c:null);TS.wob=[];TS.busy=false;if(X.view()==='ttale')renderTale();};
  if(RM)back();else X.later(back,700);
}
function bindOrder(task){
  const page=document.getElementById('thTask');if(!page||TS.ok)return;
  const place=(c,k)=>{ /* k — номер места или -1 (вернуть вниз) */
    if(TS.ok||TS.busy)return;
    const from=TS.slots.indexOf(c);
    if(k<0){if(from>=0)TS.slots[from]=null;renderTale();return;}
    if(from===k){renderTale();return;}
    const other=TS.slots[k];
    if(from>=0)TS.slots[from]=other;
    TS.slots[k]=c;
    orderCheck(task);
  };
  let st=null,lastDrag=0;
  page.addEventListener('click',e=>{
    const b=e.target.closest('[data-card]');if(!b||Date.now()-lastDrag<400)return;
    const c=+b.dataset.card;
    if(TS.slots.includes(c))place(c,-1);else{const k=TS.slots.indexOf(null);if(k>=0)place(c,k);}
  });
  page.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0)||TS.busy)return;
    const b=e.target.closest('[data-card]');if(!b)return;
    st={id:e.pointerId,el:b,c:+b.dataset.card,x:e.clientX,y:e.clientY,moved:false};
  });
  page.addEventListener('pointermove',e=>{
    if(!st||e.pointerId!==st.id)return;
    const dx=e.clientX-st.x,dy=e.clientY-st.y;
    if(!st.moved){
      if(Math.hypot(dx,dy)<7)return;
      st.moved=true;st.el.classList.add('drag');
      try{st.el.setPointerCapture(e.pointerId);}catch(_){}
    }
    st.el.style.transform=`translate(${dx}px,${dy}px) scale(1.03)`;
    page.querySelectorAll('.th-slot.over').forEach(x=>x.classList.remove('over'));
    const n=document.elementFromPoint(e.clientX,e.clientY),sl=n&&n.closest&&n.closest('[data-slot]');
    if(sl)sl.classList.add('over');
    e.preventDefault();
  });
  const end=(e,cancel)=>{
    if(!st||e.pointerId!==st.id)return;
    const s=st;st=null;
    if(!s.moved)return;
    lastDrag=Date.now();
    try{s.el.releasePointerCapture(e.pointerId);}catch(_){}
    const n=cancel?null:document.elementFromPoint(e.clientX,e.clientY);
    const sl=n&&n.closest&&n.closest('[data-slot]'),pool=n&&n.closest&&n.closest('[data-pool]');
    s.el.classList.remove('drag');s.el.style.transform='';
    page.querySelectorAll('.th-slot.over').forEach(x=>x.classList.remove('over'));
    if(sl)place(s.c,+sl.dataset.slot);else if(pool)place(s.c,-1);
  };
  page.addEventListener('pointerup',e=>end(e,false));
  page.addEventListener('pointercancel',e=>end(e,true));
}

/* ---------- экран сказки ---------- */
const korFace=()=>`<svg viewBox="-29 -136 62 62" aria-hidden="true">${korkytFig(true)}</svg>`;
function renderTale(){
  const S=TS&&list()[TS.n];
  if(!S){X.go('tarih');return;}
  const T_=t(),U=ui(),N=S.scenes.length,sc=S.scenes[TS.i],task=sc.task,last=TS.i===N-1,read=TS.step==='read';
  const dots=`<div class="dots">${S.scenes.map((_,i)=>`<button type="button" class="dot" aria-label="${i+1}" ${i===TS.i?'aria-current="true"':''} ${i>TS.max?'disabled':''} data-p="${i}"></button>`).join('')}</div>`;
  let body;
  if(read){
    body=`${TS.i===0?`<span class="chip th-badge">${tx(S.badge)}</span>`:''}
     <div class="who">${T_.korWho}</div>
     <div class="tale"><p>${tx(sc.text)}</p></div>
     <nav class="pager"><button type="button" class="btn" id="thPrev" ${TS.i===0?'disabled':''}>${T_.prev}</button>${dots}
      <button type="button" class="btn btn-red" id="thToTask">${U.toTask}</button></nav>`;
  }else{
    body=`<div id="thTask" class="th-task">${taskHTML(task)}</div>
     ${TS.hint&&!TS.ok?`<div class="ask th-hint" role="status">${korFace()}<div><b>${T_.korWho}</b><span class="qtext">${tx(task.hint)}</span></div></div>`:''}
     ${TS.ok?`<div class="msg th-good" role="status">${T_.right}</div>`:''}
     <nav class="pager"><button type="button" class="btn" id="thPrev">${T_.prev}</button>${dots}
      ${TS.ok?(last?`<button type="button" class="btn btn-red" id="thFin">${T_.takeTumar} →</button>`:`<button type="button" class="btn btn-red" id="thNext">${T_.nextP}</button>`):''}</nav>`;
  }
  const pic=!read&&task.type==='map'?mapSVG(task,tx(task.question)):svg(sceneArt(S,TS.i),tx(sc.title));
  app.innerHTML=`<div class="spread th"><div class="scene" id="scene">${pic}</div>
   <section class="page paper" aria-live="polite">
    <div class="head">${medal(TS.i+1)}<div class="meta"><span class="th-st">${tx(S.title)} · </span>${T_.korPage(TS.i+1,N)}</div><button type="button" class="btn btn-sm closeX" id="thClose">✕ ${U.nav}</button></div>
    <h1>${tx(sc.title)}</h1>
    ${body}
   </section></div>`;
  const $$=id=>document.getElementById(id);
  $$('thClose').onclick=()=>X.go('tarih');
  $$('thPrev').onclick=()=>{if(!read)go(TS.i,'read');else if(TS.i>0)go(TS.i-1,'read');};
  app.querySelector('.dots').onclick=e=>{const b=e.target.closest('[data-p]');if(b&&!b.disabled)go(+b.dataset.p,'read');};
  if($$('thToTask'))$$('thToTask').onclick=()=>go(TS.i,'task');
  if($$('thNext')){$$('thNext').onclick=()=>go(TS.i+1,'read');}
  if($$('thFin'))$$('thFin').onclick=()=>finale();
  if(!read){
    if(task.type==='map')bindMap(task);
    else if(task.type==='order')bindOrder(task);
    else bindOpts(task);
  }
}

/* ---------- финал: тұмар ---------- */
function tumarArt(id){return G(0,20,.3,yurt(0,0,1,false))+`<circle cx="0" cy="-22" r="5" fill="${C.goldL}" stroke="${C.ink}" stroke-width="1.4"/>`;}
function finale(){
  const S=list()[TS.n],tm=S.finale.tumar,first=!isDone(S.id);
  if(first){X.finish(S.id);X.at.set(S.id,0);}
  TS.max=S.scenes.length-1;
  if(first)TBR.fx('tumar');
  const T_=t(),ov=document.getElementById('ov');
  ov.innerHTML=`<div class="ovc" role="dialog" aria-modal="true" aria-labelledby="ovh">${tumarSVG(0,true,tumarArt(tm.id))}
    <h2 id="ovh">${T_.hooray}</h2><p><b>${T_.gotT(tx(tm))}</b></p><p class="hero"><small>${T_.korWho}</small>${tx(S.finale.text)}</p>
    <div class="row" style="justify-content:center;margin-top:6px"><button type="button" class="btn" id="thOvBack">${ui().nav}</button>
    <button type="button" class="btn btn-red" id="thOvTum">${T_.navTumar} →</button></div></div>`;
  ov.hidden=false;
  document.getElementById('thOvBack').onclick=()=>{closeOv();X.go('tarih');};
  const b=document.getElementById('thOvTum');b.onclick=()=>{closeOv();X.go('tumar');};b.focus();
}

/* ---------- то, что показывают другие экраны ---------- */
/* карточки сказок для вкладки «Тарих» в «Ертегілер» */
function cards(){
  const T_=t();
  return list().map((S,n)=>{const d=isDone(S.id);
    return `<button type="button" class="lcard ${d?'done':''}" data-th="${n}">${korIcon('korkyt')}<b>${n+1}. ${tx(S.title)}</b><small>${tx(S.badge)} · ${ui().scenes(S.scenes.length)}</small><span class="lst">${d?T_.legRead:T_.legOpen+' →'}</span></button>`;}).join('');
}
/* тұмары раздела для страницы «Тұмарлар» */
function tumarCards(){
  const T_=t();
  return list().map((S,n)=>{const tm=S.finale.tumar,g=isDone(S.id);
    return `<button type="button" class="tcard ${g?'':'locked'}" data-th="${n}" style="cursor:pointer;font:inherit;color:inherit">${tumarSVG(0,g,tumarArt(tm.id))}<b>${tx(tm)}</b><small>${g?T_.got:T_.locked}</small></button>`;}).join('');
}
return {init,open,renderTale,cards,tumarCards,label:()=>ui().nav,lead:()=>ui().lead,count:()=>list().length,active:()=>!!TS};
})();
