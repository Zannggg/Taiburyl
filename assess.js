/* Тайбурыл: «Талдау / Анализ» трека «Ойнай аламын» — тест уровня и отчёт.
   12 задач из 12 разных тем (наборы puzzles/), сложность подстраивается: оценка уровня — рейтинг Эло по рейтингу задач Lichess,
   следующая задача — ближайшая по рейтингу к текущей оценке (верно → сложнее, ошибка → проще). Лимит 10 минут, без подсказок,
   одна попытка на задачу. Решение задач — тренажёр (TBTrainer.replaceTest, режим теста).
   Отчёт: уровень ≈рейтинг, изменение к прошлому тесту, сильные и слабые темы с точностью, 2–3 набора «Бастау».
   История — tb-ts (до 20 отчётов) через LS; у ребёнка группы отчёт уходит тренеру (extra.onAssessment → /api/group/assessment). */
(function(){
'use strict';
const TX={
kz:{
  title:'Деңгейді анықтау',intro:'12 есеп, әр тақырыптан бір-бірден. Дұрыс шешсең — келесісі қиынырақ, қателессең — оңайырақ. Көмек жоқ, әр есепке бір мүмкіндік.',
  limit:'Уақыты: 10 минут',start:'Бастау',progress:(i,n)=>`Есеп ${i} / ${n}`,left:t=>`Қалды ${t}`,wrong:m=>`Қате. Дұрыс жүріс — ${m}`,next:'Келесі есеп',
  timeUp:'Уақыт бітті. Нәтижені шешкен есептер бойынша есептейміз.',quit:'Тестті тоқтату',quitAsk:'Тест тоқтатылса, нәтиже сақталмайды. Тоқтатайық па?',yes:'Иә',no:'Жоқ',
  rTitle:'Нәтиже',level:'Деңгейің',delta:d=>`Өткен тестпен салыстырғанда ${d}`,first:'Бұл сенің алғашқы тестің',solved:(k,n,t)=>`${k} / ${n} есеп шешілді · ${t}`,
  strong:'Күшті тақырыптар',weak:'Әлсіз тақырыптар',acc:p=>`дәлдік ${p}%`,none:'Әзірге жоқ',rec:'Саған арналған жаттығулар',again:'Тестті қайта өту',
  againSoon:'Келесі тестті бір аптадан кейін өткен дұрыс',note:'Деңгей — шамамен алынған баға, ол Lichess есептерінің рейтингі бойынша есептеледі.',
  history:'Тесттер тарихы',histRow:(d,n,x)=>`${d} · деңгей ${n}${x?' · '+x:''}`,histEmpty:'Тест әлі өтілмеген',coach:'Нәтиже жаттықтырушыға көрінеді',
  toHome:'Басты бетке',result:'Нәтиже',loading:'Есептер жүктелуде…',loadErr:'Есептер жүктелмеді. Интернетті тексеріп, қайталап көр',retry:'Қайталау'
},
ru:{
  title:'Определение уровня',intro:'12 задач из разных тем. Решишь верно — следующая сложнее, ошибёшься — проще. Подсказок нет, на каждую задачу одна попытка.',
  limit:'Время: 10 минут',start:'Начать',progress:(i,n)=>`Задача ${i} из ${n}`,left:t=>`Осталось ${t}`,wrong:m=>`Неверно. Правильный ход — ${m}`,next:'Следующая задача',
  timeUp:'Время вышло. Считаем результат по решённым задачам.',quit:'Прервать тест',quitAsk:'Если прервать тест, результат не сохранится. Прервать?',yes:'Да',no:'Нет',
  rTitle:'Результат',level:'Твой уровень',delta:d=>`По сравнению с прошлым тестом ${d}`,first:'Это твой первый тест',solved:(k,n,t)=>`Решено ${k} из ${n} · ${t}`,
  strong:'Сильные темы',weak:'Слабые темы',acc:p=>`точность ${p}%`,none:'Пока нет',rec:'Тренировки для тебя',again:'Пройти тест снова',
  againSoon:'Следующий тест лучше пройти через неделю',note:'Уровень — примерная оценка по рейтингу задач Lichess.',
  history:'История тестов',histRow:(d,n,x)=>`${d} · уровень ${n}${x?' · '+x:''}`,histEmpty:'Тестов ещё не было',coach:'Результат увидит тренер',
  toHome:'На главную',result:'Результат',loading:'Задачи загружаются…',loadErr:'Задачи не загрузились. Проверь интернет и попробуй ещё раз',retry:'Повторить'
}};
const N=12,LIMIT=600,KEY='tb-ts',START=1100;
let A=null,hist=[],R=null,view='intro',err=false;
const extraX=()=>window.TBTrainer&&TBTrainer.extra?TBTrainer.extra():null;   /* R — идущий тест */
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bridge=()=>{if(!A&&window.TBTrainer)A=TBTrainer.bridge();return A;};
const tx=()=>TX[A.lang()==='ru'?'ru':'kz'];
const TR=()=>window.TBTrainer;
const mmss=s=>{s=Math.max(0,Math.round(s));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;};
const fmtDate=t=>{const d=new Date(t*1000);return `${String(d.getDate()).padStart(2,'0')}.${String(d.getMonth()+1).padStart(2,'0')}.${d.getFullYear()}`;};
const levelOf=r=>r<1000?1:r<1400?2:3;
const sign=d=>d>0?'+'+d:String(d);

/* ================= история ================= */
function load(){
  hist=[];
  try{const a=JSON.parse(bridge().LS.getItem(KEY)||'[]');if(Array.isArray(a))hist=a.filter(x=>x&&Number.isInteger(x.r)&&Number.isInteger(x.t)&&x.th&&typeof x.th==='object').slice(-20);}catch(e){}
}
function save(){try{A.LS.setItem(KEY,JSON.stringify(hist.slice(-20)));}catch(e){}}
const last=()=>hist.length?hist[hist.length-1]:null;

/* ================= ход теста ================= */
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
async function pool(th){const out=[];for(const l of [1,2,3]){try{(await TR().loadSet(th+'-'+l)).forEach(p=>out.push(p.concat([th])));}catch(e){}}return out;}
async function pick(){
  const th=R.themes[R.i],list=(await pool(th)).filter(p=>!R.used.has(p[0])&&p[3]);
  if(!list.length)throw new Error('empty');
  list.sort((a,b)=>Math.abs(a[3]-R.est)-Math.abs(b[3]-R.est));
  const p=list[Math.floor(Math.random()*Math.min(3,list.length))];R.used.add(p[0]);return p;
}
function begin(){
  const ths=shuffle(TR().themes().slice()).slice(0,N);
  const prev=last();
  R={i:0,themes:ths,est:prev?prev.r:START,res:{},used:new Set(),t0:Date.now(),done:0,solved:0,over:false,quitAsk:false};
  view='run';next();
}
function next(){
  if(!R||R.over)return;
  if(R.i>=N||left()<=0){finish(left()<=0);return;}
  const r=R;
  pick().then(p=>{if(R!==r||r.over)return;r.cur=p;
    TR().replaceTest([p.slice(0,4)],{test:true,title:tx().title,theme:p[4],nav:'test',store:{get:()=>0,set(){}},
      nextText:r.i>=N-1?tx().result:tx().next,top,chips,wire,wrongText,onResult,next:()=>{r.i++;next();}});
    tick();
  },()=>{if(R!==r)return;err=true;view='intro';R=null;TR().show('test',render);});
}
const left=()=>R?LIMIT-(Date.now()-R.t0)/1000:LIMIT;
function tick(){const r=R;A.later(()=>{if(R!==r||r.over)return;const el=$('tsLeft');if(el)el.textContent=tx().left(mmss(left()));if(left()<=0){finish(true);return;}tick();},1000);}
function top(){
  const T=tx();
  if(R.quitAsk)return `<div class="ts-quit"><p>${esc(T.quitAsk)}</p><div class="row pt-btns"><button type="button" class="btn btn-sm btn-red" id="tsQuitYes">${esc(T.yes)}</button><button type="button" class="btn btn-sm" id="tsQuitNo">${esc(T.no)}</button></div></div>`;
  return `<div class="head ts-head"><button type="button" class="btn btn-sm" id="tsQuit">${esc(T.quit)}</button></div>`;
}
function chips(){const T=tx();return `<div class="row pt-chips"><span class="chip" id="tsNo">${esc(T.progress(R.i+1,N))}</span><span class="chip" id="tsLeft">${esc(T.left(mmss(left())))}</span></div>
  <div class="ts-bar" aria-hidden="true">${R.themes.map((th,i)=>`<i class="${i<R.i?(R.res[th]?'ok':'no'):i===R.i?'cur':''}"></i>`).join('')}</div>`;}
function wire(p){
  if($('tsQuit'))$('tsQuit').onclick=()=>{R.quitAsk=true;TR().refresh();};
  if($('tsQuitNo'))$('tsQuitNo').onclick=()=>{R.quitAsk=false;TR().refresh();};
  if($('tsQuitYes'))$('tsQuitYes').onclick=()=>{R.over=true;R=null;view='intro';A.sfCancel();TR().show('test',render);};
  void p;
}
function wrongText(s){
  try{const g=new window.Chess(s.back),u=s.moves[s.idx],mv=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||undefined});
    return tx().wrong(window.TBOpenings?TBOpenings.words(mv.san):mv.san);}catch(e){return tx().wrong('');}
}
function onResult(r){
  if(!R||R.over||R.res[R.themes[R.i]]!==undefined)return;
  const th=R.themes[R.i],pr=r.rating||R.est,sc=r.solved?1:0;
  const E=1/(1+Math.pow(10,(pr-R.est)/400)),K=Math.max(60,200-15*R.i);
  R.est=Math.max(300,Math.min(2200,R.est+K*(sc-E)));
  R.res[th]=sc;R.done++;R.solved+=sc;
}
function finish(timeUp){
  if(!R||R.over)return;
  const r=R;r.over=true;A.sfCancel();
  if(!r.done){R=null;view='intro';err=false;TR().show('test',render);return;}
  const rep={t:Math.floor(Date.now()/1000),r:Math.round(r.est/10)*10,n:r.solved,m:r.done,ms:Math.round((Date.now()-r.t0)/1000),th:r.res,up:timeUp?1:0};
  const prev=last();rep.d=prev?rep.r-prev.r:null;
  hist.push(rep);save();
  /* v2: план на главной — 2–3 слабые темы теста первыми, затем ещё не начатые до 5 тем */
  try{const all=TR().themes?TR().themes():Object.keys(rep.th),weak=Object.keys(rep.th).filter(t=>rep.th[t]===0);
    const rest=all.filter(t=>!weak.includes(t)&&rep.th[t]!==1).concat(all.filter(t=>rep.th[t]===1&&!weak.includes(t)));
    A.LS.setItem('tb-plan',JSON.stringify({themes:weak.slice(0,3).concat(rest).slice(0,5),t:Date.now(),src:'test',r:rep.r}));}catch(e){}
  const extra=extraX();if(extra&&extra.onAssessment)try{extra.onAssessment({rating:rep.r,solved:rep.n,total:rep.m,themes:rep.th});}catch(e){}
  A.onSolve();
  R=null;view='report';TR().show('test',render);
}

/* ================= экраны ================= */
function themeAcc(th,test){
  let n=0,c=0;[1,2,3].forEach(l=>{const d=TR().solvedIds(th+'-'+l);Object.keys(d).forEach(id=>{n++;if(d[id]>=3)c++;});});
  if(test!==undefined){n++;c+=test;}
  return n?Math.round(c*100/n):0;
}
function renderIntro(){
  const T=tx(),root=$('app'),h=hist.slice().reverse();
  root.innerHTML=`<div class="pz-page ts-page"><div class="pz-hello"><h1>${esc(T.title)}</h1><p>${esc(T.intro)}</p></div>
    ${err?`<div class="msg pt-err">${esc(T.loadErr)}</div>`:''}
    <section class="pz-card pz-new"><div><h2>${esc(T.title)}</h2><small>${esc(T.limit)}</small></div><div class="pz-newb"><button type="button" class="pz-btn" id="tsStart">${esc(T.start)}</button></div></section>
    ${histHTML(h)}</div>`;
  $('tsStart').onclick=()=>{err=false;begin();};
  wireHist(root);
}
function histHTML(h){
  const T=tx();
  return `<section class="pz-card ts-hist"><h2>${esc(T.history)}</h2>${h.length?`<ul>${h.map((x,i)=>`<li><button type="button" data-rep="${hist.length-1-i}">${esc(T.histRow(fmtDate(x.t),x.r,x.d==null?'':sign(x.d)))}</button></li>`).join('')}</ul>`:`<p class="pz-note">${esc(T.histEmpty)}</p>`}</section>`;
}
function wireHist(root){root.querySelectorAll('[data-rep]').forEach(b=>b.onclick=()=>{view='report';shown=+b.dataset.rep;render();});}
let shown=-1;
function renderReport(){
  const T=tx(),root=$('app'),idx=shown>=0&&hist[shown]?shown:hist.length-1,rep=hist[idx];
  if(!rep){view='intro';return renderIntro();}
  const D=TR().text('th')||{},ths=Object.keys(rep.th);
  const strong=ths.filter(t=>rep.th[t]===1),weak=ths.filter(t=>rep.th[t]===0).map(t=>({t,p:themeAcc(t,0)})).sort((a,b)=>a.p-b.p);
  const recs=weak.slice(0,3).map(w=>w.t+'-'+levelOf(rep.r));
  const ex=extraX(),kid=ex&&ex.who&&ex.who();
  root.innerHTML=`<div class="pz-page ts-page ts-rep"><section class="pz-card ts-hero"><div class="pz-orn" aria-hidden="true"></div>
      <h2>${esc(T.rTitle)} · ${esc(fmtDate(rep.t))}</h2><div class="ts-lv"><span class="pz-sl">${esc(T.level)}</span><b class="ts-num">≈${rep.r}</b>${rep.d!=null?`<span class="pz-delta ${rep.d>=0?'up':'down'}">${rep.d>=0?'▲':'▼'} ${Math.abs(rep.d)}</span>`:''}</div>
      <p>${esc(rep.d==null?T.first:T.delta(sign(rep.d)))}</p>${hist.length>1&&TR().levelChart?TR().levelChart(hist.slice(Math.max(0,idx-7),idx+1)):''}<p class="pz-note">${esc(T.solved(rep.n,rep.m,mmss(rep.ms)))}</p>${rep.up?`<p class="pz-note">${esc(T.timeUp)}</p>`:''}${kid?`<p class="pz-note">${esc(T.coach)}</p>`:''}</section>
    <div class="pz-cols"><section class="pz-card"><h2>${esc(T.weak)}</h2>${weak.length?`<ul class="ts-th">${weak.map(w=>`<li><span>${esc(D[w.t]||w.t)}</span><b class="ts-bad">${esc(T.acc(w.p))}</b><span class="pz-bar ts-bar-w"><i style="width:${Math.max(2,w.p)}%"></i></span></li>`).join('')}</ul>`:`<p class="pz-note">${esc(T.none)}</p>`}</section>
      <section class="pz-card"><h2>${esc(T.strong)}</h2>${strong.length?`<ul class="ts-th">${strong.map(t=>`<li><span>${esc(D[t]||t)}</span><b class="ts-ok">${esc(T.acc(themeAcc(t,1)))}</b><span class="pz-bar ts-bar-s"><i style="width:${themeAcc(t,1)}%"></i></span></li>`).join('')}</ul>`:`<p class="pz-note">${esc(T.none)}</p>`}</section></div>
    ${recs.length?`<section class="pz-card pz-rec"><h2>${esc(T.rec)}</h2><div class="pz-recs">${recs.map(k=>{const [th,l]=k.split('-');return `<div class="pz-ri"><b>${esc(D[th]||th)}</b><span class="pz-rl">${esc(TR().levelName(+l))}</span><small>${esc(T.acc(themeAcc(th,0)))}</small><button type="button" class="pz-btn pz-btn-s" data-set="${k}">${esc(T.start)}</button></div>`;}).join('')}</div></section>`:''}
    <div class="row pt-btns"><button type="button" class="pz-btn" id="tsAgain">${esc(T.again)}</button><button type="button" class="pz-lnk" id="tsHome">${esc(T.toHome)} →</button></div>
    <p class="pz-note">${esc(T.againSoon)} ${esc(T.note)}</p>
    ${histHTML(hist.slice().reverse())}</div>`;
  root.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>TR().open(b.dataset.set));
  $('tsAgain').onclick=()=>{shown=-1;begin();};
  $('tsHome').onclick=()=>{shown=-1;TR().home();};
  wireHist(root);
}
function render(){
  if(!bridge())return;
  if(view==='report')return renderReport();
  view='intro';renderIntro();
}
function init(){if(!bridge())return;A.RELOAD.push(()=>{load();R=null;view='intro';});load();}
window.TBAssess={init,render,reload(){if(bridge()&&!R)load();},text:k=>tx()[k],open(){bridge();if(R&&!R.over)return;view='intro';shown=-1;TR().show('test',render);},
  last,history:()=>hist.slice(),debug:()=>R?{i:R.i,est:R.est,res:Object.assign({},R.res),left:left()}:{view,n:hist.length}};
})();
