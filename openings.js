/* Тайбурыл: раздел «Дебюттер / Дебюты» трека «Ойнай аламын».
   Данные — openings/index.json (scripts/build_openings.js): линии и названия из lichess-org/chess-openings (CC0),
   задачи — база Lichess по OpeningTags. Своих ходов здесь нет.
   Режимы: «Қарау» — линия по ходам со стрелкой; «Өзің ойна» — ребёнок ходит за свою сторону, доска отвечает,
   при ошибке показывается правильный ход (вторая ошибка — ход делается сам), есть «Көмек»; «Қайталау» — то же без «Көмек».
   «Үйренілді» — после 2 прохождений подряд без ошибок и подсказок; потом повтор через 1, 3, 7, 14 дней (ошибка → снова через день).
   Хранение: tb-op = { <id>: { c: чистых подряд, L: 1 если выучен, s: ступень повтора, d: день повтора, p: { <id задачи>: звёзды } } } через LS.
   Синхронизация ребёнка группы: op.<id>/learned и op.<id>/<id задачи> (расписание повторов — только на устройстве).
   Тексты — в утверждённой владельцем таблице docs/P4_PLAN.md; в идеях и подсказках ходы словами, нотация только в списке ходов. */
(function(){
'use strict';
const TX={
kz:{
  title:'Дебюттер',sub:'Ойынның басы: фигураларды шығару, орталық үшін күрес, патшаның қауіпсіздігі.',
  white:'Ақтармен',black:'Қаралармен',learned:'Үйренілді',due:'Қайталау керек',fresh:'Жаңа',dueList:'Бүгін қайталау',
  watch:'Қарау',play:'Өзің ойна',repeat:'Қайталау',puzzles:'Есептер',idea:'Идеясы',line:'Негізгі жол',yourMove:'Сенің жүрісің',
  wrong:m=>`Бұл жүріс емес. Дұрысы — ${m}`,auto:'Жүрісті өзім жасадым — қарап ал',done:'Жол аяқталды!',clean:k=>`Қатесіз: ${k} / 2`,
  learnedNow:d=>`Дебют үйренілді. ${d} күннен кейін қайталаймыз.`,again:'Тағы бір рет',prev:'Алдыңғы жүріс',next:'Келесі жүріс',toStart:'Басына',
  opPuzzles:'Осы дебюттен есептер',back:'Дебюттер',hint:'Көмек',loading:'Жүктелуде…',loadErr:'Дебюттер жүктелмеді. Интернетті тексеріп, қайталап көр',retry:'Қайталау',
  pzSolved:(n,m)=>`Шешілді: ${n}/${m}`,start:'Бастау',oppTurn:'Қарсылас жүреді…',
  pc:{K:'патша',Q:'уәзір',R:'тура',B:'піл',N:'ат',P:'пешка'},castleK:'қысқа рокировка',castleQ:'ұзын рокировка',
  to:(p,sq)=>`${p} ${sq}-${({1:'ге',2:'ге',3:'ке',4:'ке',5:'ке',6:'ға',7:'ге',8:'ге'})[sq[1]]}`,
  names:{italian:'Итальян партиясы',ruy:'Испан партиясы',scotch:'Шотланд партиясы',qgd:'Уәзір гамбиті',kga:'Патша гамбиті',sicilian:'Сицилия қорғанысы',
    french:'Француз қорғанысы',caro:'Каро-Канн қорғанысы',twoknights:'Екі ат қорғанысы',london:'Лондон жүйесі',scandi:'Скандинав қорғанысы',slav:'Славян қорғанысы'},
  ideas:{
    italian:'Ақтар e4 пешкасын қойып, кейін c3 және d3 жүрістерімен орталықты асықпай нығайтады. Піл c4-тен f7 шаршысына қарайды — қара патшаның ең әлсіз нүктесіне. Фигураларды тез шығарып, патшаны рокировкамен жасырамыз.',
    ruy:'Піл b5 шаршысынан e5 пешкасын қорғап тұрған c6 атына шабуыл жасайды. Ақтар орталыққа ұзақ қысым көрсетеді: c3 және d4 жүрістерін дайындап, фигураларды асықпай шығарады.',
    scotch:'Ақтар бірден d4 жүрісімен орталықты ашады және e5 пешкасын айырбастайды. Ойын ашық: фигуралар тез шығады, ал d4-тегі ат орталықта мықты тұрады.',
    qgd:'Ақтар c4 пешкасын ұсынып, қаралардың d5 пешкасын орталықтан алшақтатқысы келеді. Қаралар пешканы алмай, e6 жүрісімен орталықты берік ұстайды. Екі жақ та фигураларды шығарып, рокировка жасайды. Фигуралар шыққан соң ғана қаралар c4-тегі пешканы алып, атты d5-ке шығарып, позициясын босатады.',
    kga:'Ақтар f4 пешкасын құрбан етіп, f бағанын ашады. Қаралар пешканы алып, бірден d5 жүрісімен орталықта қарсы шабуылға шығады. Ақтардың міндеті — фигураларды тезірек шығарып, ашық f бағанын пайдалану.',
    sicilian:'Қаралар e5 емес, c5 жүрісімен d4 шаршысы үшін күреседі. Позиция тепе-тең емес: ақтар патша қанатында, қаралар уәзір қанатында ойнайды. Бұл — жеңіске ойнайтындардың дебюты.',
    french:'Қаралар e6 және d5 пешкаларымен берік қамал салады. Ақтар e5 жүрісімен кеңістік алғанда, қаралар c5 жүрісімен пешкалар тізбегінің негізіне — d4-ке шабуыл жасайды.',
    caro:'Қаралар алдымен c6, содан кейін d5 жүрісін жасап, орталыққа сенімді қарсы тұрады. Ақ шаршылы піл пешкалар тізбегінен бұрын f5-ке шығады — бұл қаралардың басты идеясы.',
    twoknights:'Ақтар c4-ке піл шығарса, қаралар екінші атты f6-ға шығарып, e4 пешкасына шабуыл жасайды. Ақтар оны d3 жүрісімен тыныш қорғайды, ал қаралар h6 жүрісімен ақтардың аты мен пілін g5-ке жібермей, d6 жүрісін дайындайды.',
    london:'Ақтар қарсыластың жүрістеріне қарамай, бір жоспармен ойнайды: d4, піл f4-ке, e3, c3, ат d2 мен f3-ке. Жаңадан бастағандарға ыңғайлы: ойынның басы әрдайым таныс.',
    scandi:'Қаралар бірінші жүрістен-ақ d5 жүрісімен e4 пешкасына шабуыл жасайды. Уәзір ерте шығады, сондықтан оны қауіпсіз a5 шаршысына қойып, кейін піл мен аттарды тез шығару керек.',
    slav:'Қаралар d5 пешкасын c6 жүрісімен қорғайды да, ақ шаршылы пілді жаппай сақтайды. c4-тегі пешканы уақытша алып, піл f5-ке шыққан соң, e6 жүрісімен берік позиция құрады.'}
},
ru:{
  title:'Дебюты',sub:'Начало партии: развитие фигур, борьба за центр, безопасность короля.',
  white:'За белых',black:'За чёрных',learned:'Выучено',due:'Пора повторить',fresh:'Новый',dueList:'Повторить сегодня',
  watch:'Смотреть',play:'Играй сам',repeat:'Повторение',puzzles:'Задачи',idea:'Идея',line:'Главная линия',yourMove:'Твой ход',
  wrong:m=>`Не этот ход. Правильно — ${m}`,auto:'Я сделал ход за тебя — посмотри',done:'Линия пройдена!',clean:k=>`Без ошибок: ${k} из 2`,
  learnedNow:d=>`Дебют выучен. Повторим через ${d} дн.`,again:'Ещё раз',prev:'Предыдущий ход',next:'Следующий ход',toStart:'В начало',
  opPuzzles:'Задачи из этого дебюта',back:'Дебюты',hint:'Подсказка',loading:'Загрузка…',loadErr:'Дебюты не загрузились. Проверь интернет и попробуй ещё раз',retry:'Повторить',
  pzSolved:(n,m)=>`Решено: ${n}/${m}`,start:'Начать',oppTurn:'Соперник ходит…',
  pc:{K:'король',Q:'ферзь',R:'ладья',B:'слон',N:'конь',P:'пешка'},castleK:'короткая рокировка',castleQ:'длинная рокировка',
  to:(p,sq)=>`${p} на ${sq}`,
  names:{italian:'Итальянская партия',ruy:'Испанская партия',scotch:'Шотландская партия',qgd:'Ферзевый гамбит',kga:'Королевский гамбит',sicilian:'Сицилианская защита',
    french:'Французская защита',caro:'Защита Каро-Канн',twoknights:'Защита двух коней',london:'Лондонская система',scandi:'Скандинавская защита',slav:'Славянская защита'},
  ideas:{
    italian:'Белые ставят пешку на e4, а потом спокойно укрепляют центр ходами c3 и d3. Слон с c4 смотрит на f7 — самую слабую точку у чёрного короля. Быстро развиваем фигуры и прячем короля рокировкой.',
    ruy:'Слон с b5 нападает на коня c6, который защищает пешку e5. Белые долго давят на центр: готовят c3 и d4 и спокойно развивают фигуры.',
    scotch:'Белые сразу ходом d4 открывают центр и меняют пешку e5. Игра открытая: фигуры развиваются быстро, а конь на d4 сильно стоит в центре.',
    qgd:'Белые предлагают пешку c4, чтобы отвлечь чёрных от центральной пешки d5. Чёрные не берут, а крепко держат центр ходом e6. Обе стороны развиваются и делают рокировку. Только когда фигуры развиты, чёрные меняют на c4 и освобождают позицию, выводя коня на d5.',
    kga:'Белые жертвуют пешку f4, чтобы открыть линию f. Чёрные берут пешку и сразу контратакуют в центре ходом d5. Задача белых — быстрее развить фигуры и использовать открытую линию f.',
    sicilian:'Чёрные борются за поле d4 не ходом e5, а c5. Позиция несимметричная: белые играют на королевском фланге, чёрные — на ферзевом. Это дебют для тех, кто играет на победу.',
    french:'Чёрные строят прочную крепость пешками e6 и d5. Когда белые захватывают пространство ходом e5, чёрные атакуют основание пешечной цепи — d4 — ходом c5.',
    caro:'Чёрные сначала играют c6, потом d5 и надёжно спорят за центр. Светлопольный слон выходит на f5 раньше, чем его запрут пешки, — это главная идея чёрных.',
    twoknights:'В ответ на слона c4 чёрные выводят второго коня на f6 и нападают на пешку e4. Белые спокойно защищают её ходом d3, а чёрные ходом h6 не пускают коня и слона белых на g5 и готовят d6.',
    london:'Белые играют по одной схеме почти против всего: d4, слон на f4, e3, c3, кони на d2 и f3. Удобно для начинающих: начало партии всегда знакомое.',
    scandi:'Чёрные с первого хода нападают на пешку e4 ходом d5. Ферзь выходит рано, поэтому его ставят в безопасное место на a5 и быстро развивают слона и коней.',
    slav:'Чёрные защищают пешку d5 ходом c6 и не запирают светлопольного слона. Временно берут пешку c4, выводят слона на f5 и строят прочную позицию ходом e6.'}
}};
const KEY='tb-op',INTERVALS=[1,3,7,14],ID_RE=/^[A-Za-z0-9]{1,16}$/;
let A=null,data=null,busy=false,err=false,st={},V=null;
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tx=()=>TX[A.lang()==='ru'?'ru':'kz'];
const today=()=>{const d=new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*60000)/864e5);};
const bridge=()=>{if(!A&&window.TBTrainer)A=TBTrainer.bridge();return A;};

/* ================= прогресс ================= */
function parse(raw){
  const out={};
  try{const o=JSON.parse(raw||'null');if(o&&typeof o==='object')Object.keys(o).forEach(id=>{const v=o[id];if(!/^[a-z]{2,16}$/.test(id)||!v||typeof v!=='object')return;
    const p={};if(v.p&&typeof v.p==='object')Object.keys(v.p).forEach(k=>{if(ID_RE.test(k))p[k]=Math.max(1,Math.min(3,v.p[k]|0));});
    out[id]={c:Math.max(0,Math.min(2,v.c|0)),L:v.L?1:0,s:Math.max(0,Math.min(3,v.s|0)),d:v.d|0,p};});}catch(e){}
  return out;
}
function load(){st=parse(bridge()&&A.LS.getItem(KEY));}
function save(){try{A.LS.setItem(KEY,JSON.stringify(st));}catch(e){}}
const rec=id=>st[id]=st[id]||{c:0,L:0,s:0,d:0,p:{}};
const status=id=>{const r=st[id];if(!r||!r.L)return 'fresh';return r.d&&r.d<=today()?'due':'learned';};
const toRecords=s=>{const out=[];Object.keys(s).forEach(id=>{const r=s[id];if(r.L)out.push({aul_id:'op.'+id,task_id:'learned',status:'solved',stars:3,tumar_id:null});
  Object.keys(r.p).forEach(pid=>out.push({aul_id:'op.'+id,task_id:pid,status:'solved',stars:r.p[pid],tumar_id:null}));});return out;};
function addRecord(r){
  const id=String(r.aul_id||'').slice(3);if(!/^[a-z]{2,16}$/.test(id)||typeof r.task_id!=='string')return false;
  const x=rec(id);
  if(r.task_id==='learned'){if(!x.L){x.L=1;x.c=2;if(!x.d)x.d=today()+1;}return true;}
  if(!ID_RE.test(r.task_id))return false;x.p[r.task_id]=Math.max(x.p[r.task_id]||0,Math.max(1,Math.min(3,r.stars|0)));return true;
}
function stats(){const n=data?data.openings.length:12;let learned=0;Object.keys(st).forEach(id=>{if(st[id].L)learned++;});return {n,learned};}

/* ================= данные ================= */
function loadData(){
  if(data||busy)return;busy=true;err=false;
  fetch('openings/index.json',{credentials:'same-origin'}).then(r=>{if(!r.ok)throw new Error('http');return r.json();})
    .then(o=>{data=o&&Array.isArray(o.openings)?o:null;if(!data)err=true;},()=>{err=true;})
    .then(()=>{busy=false;if(visible())render();});
}
const visible=()=>A&&A.view()==='ptrain'&&window.TBTrainer&&TBTrainer.screen()==='openings';
const byId=id=>data&&data.openings.find(o=>o.id===id);

/* ход словами: «конь на f3» / «ат f3-ке», рокировка */
function words(san){
  const T=tx(),s=String(san).replace(/[+#?!]/g,'');
  if(/^O-O-O/.test(s))return T.castleQ;if(/^O-O/.test(s))return T.castleK;
  const sq=(s.match(/[a-h][1-8]/g)||[]).pop()||'';const p=/^[KQRBN]/.test(s)?s[0]:'P';
  return T.to(T.pc[p],sq);
}

/* ================= экран списка ================= */
function renderList(){
  const T=tx(),root=$('app');
  if(!data){root.innerHTML=`<div class="pz-page"><h1>${esc(T.title)}</h1>${err?`<div class="msg pt-err">${esc(T.loadErr)} <button type="button" class="btn btn-sm" id="opRetry">${esc(T.retry)}</button></div>`:`<p class="lead">${esc(T.loading)}</p>`}</div>`;
    if($('opRetry'))$('opRetry').onclick=()=>{err=false;loadData();render();};loadData();return;}
  const due=data.openings.filter(o=>status(o.id)==='due');
  const card=o=>{const s=status(o.id),r=st[o.id],pn=r?Object.keys(r.p).length:0;
    return `<button type="button" class="pz-op" data-op="${o.id}"><span class="pz-ops"><span class="pz-chip">${esc(o.side==='w'?T.white:T.black)}</span><span class="pz-chip pz-st-${s}">${esc(s==='learned'?T.learned:s==='due'?T.due:T.fresh)}</span></span>
      <b>${esc(T.names[o.id])}</b><small class="pz-opl">${esc(o.san.slice(0,6).map((m,i)=>(i%2?'':(i/2+1)+'.')+m).join(' '))}…</small><small>${esc(T.pzSolved(pn,o.puzzles.length))}</small></button>`;};
  root.innerHTML=`<div class="pz-page pz-ops-page"><div class="pz-hello"><h1>${esc(T.title)}</h1><p>${esc(T.sub)}</p></div>
    ${due.length?`<section class="pz-card pz-due"><h2>${esc(T.dueList)}</h2><div class="pz-due-l">${due.map(o=>`<button type="button" class="pz-btn pz-btn-s" data-op="${o.id}" data-mode="repeat">${esc(T.names[o.id])}</button>`).join('')}</div></section>`:''}
    <div class="pz-op-grid">${data.openings.map(card).join('')}</div></div>`;
  root.querySelector('.pz-ops-page').onclick=e=>{const b=e.target.closest('[data-op]');if(b)openOp(b.dataset.op,b.dataset.mode||'watch');};
}

/* ================= экран дебюта ================= */
function openOp(id,mode){
  if(!byId(id))return;
  V={id,mode:mode||'watch',k:0,g:null,errs:0,errAt:-1,hints:0,hint:false,phase:'idle',msg:'',tok:0,result:null};
  if(V.mode==='play'||V.mode==='repeat')reset();
  TBTrainer.show('openings',render);
}
function reset(){const o=byId(V.id);V.k=0;V.g=new window.Chess();V.errs=0;V.errAt=-1;V.hints=0;V.hint=false;V.result=null;V.last=null;V.sel=null;V.tok++;V.msg='';V.phase=o.side==='w'?'me':'opp';}
function posAt(k){const o=byId(V.id),g=new window.Chess();let last=null;for(let i=0;i<k;i++)last=g.move(o.san[i]);return {g,last};}
function renderOp(){
  const T=tx(),o=byId(V.id),root=$('app');
  if(!window.Chess){root.innerHTML=`<div class="pz-page"><p class="lead">${esc(T.loading)}</p></div>`;window.addEventListener('chess-ready',()=>{if(visible())render();},{once:true});return;}
  if((V.mode==='play'||V.mode==='repeat')&&!V.g)reset();
  root.innerHTML=`<div class="spread pz-op-solve"><div class="scene" id="scene">${A.boardSVG()}</div><section class="page paper" aria-live="polite" id="tpage"></section></div>`;
  const svg=$('scene').querySelector('svg');
  const hit=(c,r)=>click({target:svg.querySelector(`.gc[data-c="${c}"][data-r="${r}"]`)});
  A.enableDrag(svg,{
    pick:(c,r)=>{if(!V||!V.g||V.phase!=='me')return null;const q=sqAt(c,r),p=V.g.get(q);return p&&p.color===o.side?V.g.moves({square:q,verbose:true}).map(m=>disp(m.to)):null;},
    begin:hit,el:(c,r)=>$('pcs').querySelector(`.pcg[data-c="${c}"][data-r="${r}"]`),click:hit});
  svg.addEventListener('click',click);
  fill();draw();
  if(V.phase==='opp')oppMove();
}
const flip=()=>byId(V.id).side==='b';
const pos=(c,r)=>flip()?[7-c,7-r]:[c,r];
const disp=q=>{const a=A.sq(q);return pos(a[0],a[1]);};
const sqAt=(c,r)=>{const a=pos(c,r);return 'abcdefgh'[a[0]]+(8-a[1]);};
function curPos(){if(V.mode==='watch'||V.mode==='puzzles'){const o=byId(V.id);return posAt(V.mode==='puzzles'?o.san.length:V.k);}return {g:V.g,last:V.last};}
function draw(){
  if(!$('pcs'))return;
  const o=byId(V.id),TB=A.TB,C=A.C,c=TB.s/8,{g,last}=curPos();let h='';
  A.setFlip(flip());
  const rect=(q,style,cls)=>{const [x,y]=disp(q);return `<rect${cls?` class="${cls}"`:''} x="${TB.x+x*c+2}" y="${TB.y+y*c+2}" width="${c-4}" height="${c-4}" rx="3" ${style}/>`;};
  if(last)[last.from,last.to].forEach(q=>{h+=rect(q,`fill="${C.goldL}" fill-opacity=".45"`);});
  const arrow=(u,col)=>{const [x1,y1]=disp(u.slice(0,2)),[x2,y2]=disp(u.slice(2,4));const ax=TB.x+x1*c+c/2,ay=TB.y+y1*c+c/2,bx=TB.x+x2*c+c/2,by=TB.y+y2*c+c/2;
    const L=Math.hypot(bx-ax,by-ay)||1,ux=(bx-ax)/L,uy=(by-ay)/L,ex=bx-ux*14,ey=by-uy*14;
    return `<g class="op-arrow" opacity=".8"><line x1="${ax}" y1="${ay}" x2="${ex}" y2="${ey}" stroke="${col}" stroke-width="9" stroke-linecap="round"/><polygon points="${bx},${by} ${ex-uy*13},${ey+ux*13} ${ex+uy*13},${ey-ux*13}" fill="${col}"/></g>`;};
  if(V.mode==='watch'&&V.k<o.uci.length)h+=arrow(o.uci[V.k],'#3C8A49');
  if((V.mode==='play'||V.mode==='repeat')&&V.phase==='me'){
    if(V.hint||V.errAt===V.k)h+=arrow(o.uci[V.k],'#B93A2B');
    if(V.sel){h+=rect(V.sel,`fill="#7FD6C9" fill-opacity=".5"`);if(A.hints())g.moves({square:V.sel,verbose:true}).forEach(m=>{const [x,y]=disp(m.to);h+=A.dndRing(x,y,TB.x,TB.y,c,!!m.captured);});}
  }
  $('hl').innerHTML=h;
  const pcs=[];g.board().forEach(row=>row.forEach(p=>{if(p){const [x,y]=disp(p.square);pcs.push({t:p.type.toUpperCase(),w:p.color==='w',c:x,r:y});}}));
  $('pcs').innerHTML=pcs.sort((a,b)=>a.r-b.r).map(p=>A.pieceArt(p,c)).join('');
}
function moveList(upto,cur){
  const o=byId(V.id);let s='';
  for(let i=0;i<o.san.length;i+=2){
    const w=i<upto?`<span class="op-m${i===cur-1?' on':''}">${esc(o.san[i])}</span>`:'<span class="op-m off">…</span>',b=i+1<o.san.length?(i+1<upto?`<span class="op-m${i+1===cur-1?' on':''}">${esc(o.san[i+1])}</span>`:'<span class="op-m off">…</span>'):'';
    s+=`<li><span class="op-n">${i/2+1}.</span>${w}${b}</li>`;
  }
  return `<ol class="op-list">${s}</ol>`;
}
function fill(){
  const T=tx(),o=byId(V.id),p=$('tpage');if(!p)return;
  const s=status(o.id),r=st[o.id]||{c:0,p:{}};
  const tabs=['watch','play','repeat','puzzles'].map(m=>`<button type="button" role="tab" data-mode="${m}" aria-selected="${V.mode===m}">${esc(T[m])}</button>`).join('');
  let body='';
  if(V.mode==='watch'){
    body=`<h3 class="op-h">${esc(T.idea)}</h3><p class="op-idea">${esc(T.ideas[o.id])}</p>
      <h3 class="op-h">${esc(T.line)}</h3>${moveList(o.san.length,V.k)}
      <div class="row pt-btns op-nav"><button type="button" class="btn btn-sm" data-nav="0" aria-label="${esc(T.toStart)}" title="${esc(T.toStart)}">⏮</button><button type="button" class="btn btn-sm" data-nav="-1">← ${esc(T.prev)}</button><button type="button" class="btn btn-red btn-sm" data-nav="1"${V.k>=o.san.length?' disabled':''}>${esc(T.next)} →</button></div>`;
  }else if(V.mode==='puzzles'){
    const n=o.puzzles.filter(z=>r.p[z[0]]).length;
    body=`<p class="op-idea">${esc(T.opPuzzles)}</p><p class="pt-hn">${esc(T.pzSolved(n,o.puzzles.length))}</p><div class="row pt-btns"><button type="button" class="btn btn-red" id="opPz">${esc(T.start)} →</button></div>`;
  }else{
    const doneRun=V.phase==='done';
    body=`<div class="msg pt-msg${V.result==='bad'?' bad':doneRun?' good':''}" id="msg">${esc(V.msg||(V.phase==='me'?T.yourMove:T.oppTurn))}</div>
      <div class="row pt-btns">${!doneRun&&V.mode==='play'?`<button type="button" class="btn btn-sm btn-gold" id="opHint"${V.phase!=='me'?' disabled':''}>${A.IC_BULB} ${esc(T.hint)}</button>`:''}<button type="button" class="btn btn-sm${doneRun?' btn-red':''}" id="opAgain">↺ ${esc(T.again)}</button></div>
      <p class="pt-hn" id="opClean">${esc(T.clean(r.c||0))}</p>
      ${moveList(V.k,V.k)}`;
  }
  p.innerHTML=`<div class="head"><button type="button" class="btn btn-sm" id="opBack">← ${esc(T.back)}</button></div>
    <h1>${esc(T.names[o.id])}</h1><div class="row pt-chips"><span class="chip">${esc(o.side==='w'?T.white:T.black)}</span><span class="chip pz-st-${s}">${esc(s==='learned'?T.learned:s==='due'?T.due:T.fresh)}</span></div>
    <div class="op-tabs" role="tablist">${tabs}</div>${body}`;
  $('opBack').onclick=()=>{V=null;render();};
  p.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{V.mode=b.dataset.mode;V.k=0;V.tok++;V.g=null;if(V.mode==='play'||V.mode==='repeat')reset();render();});
  p.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>{const d=+b.dataset.nav;V.k=d===0?0:Math.max(0,Math.min(o.san.length,V.k+d));fill();draw();});
  if($('opHint'))$('opHint').onclick=()=>{V.hint=true;V.hints++;draw();};
  if($('opAgain'))$('opAgain').onclick=()=>{reset();fill();draw();if(V.phase==='opp')oppMove();};
  if($('opPz'))$('opPz').onclick=()=>openPuzzles(o);
}
const snd=mv=>{if(mv&&A.mv)A.mv(V&&V.g&&V.g.inCheck()?'check':mv.captured?'capture':'move');};
function oppMove(){
  const o=byId(V.id),tok=V.tok;
  A.later(()=>{if(!V||V.tok!==tok||!V.g||V.phase!=='opp'||!$('pcs'))return;V.last=V.g.move(o.san[V.k]);V.k++;snd(V.last);
    if(V.k>=o.san.length){finish();return;}V.phase='me';V.msg='';fill();draw();A.anim&&A.anim(V.last,disp);},A.RM?200:550);
}
function click(e){
  if(!V||!V.g||V.phase!=='me')return;
  const cell=e.target&&e.target.closest&&e.target.closest('.gc');if(!cell)return;
  const o=byId(V.id),q=sqAt(+cell.dataset.c,+cell.dataset.r),at=V.g.get(q);
  if(V.sel&&V.sel!==q&&V.g.moves({square:V.sel,verbose:true}).some(m=>m.to===q)){move(V.sel,q);return;}
  V.sel=at&&at.color===o.side?q:null;draw();
}
function move(from,to){
  const T=tx(),o=byId(V.id),exp=o.uci[V.k];V.sel=null;
  const legal=V.g.moves({square:from,verbose:true}).filter(m=>m.to===to);if(!legal.length)return;
  if(from+to===exp.slice(0,4)){
    V.last=V.g.move({from,to,promotion:exp[4]||'q'});V.k++;V.hint=false;snd(V.last);
    if(V.k>=o.san.length){finish();return;}
    V.phase='opp';V.msg='';fill();draw();A.anim&&A.anim(V.last,disp);oppMove();return;
  }
  V.errs++;
  if(V.errAt===V.k){   /* вторая ошибка на том же ходу — ход делается сам */
    V.last=V.g.move(o.san[V.k]);V.k++;V.errAt=-1;V.msg=T.auto;V.result='bad';
    if(V.k>=o.san.length){finish();return;}
    V.phase='opp';fill();draw();oppMove();return;
  }
  V.errAt=V.k;V.result='bad';V.msg=T.wrong(words(o.san[V.k]));A.fx&&A.fx('no');A.mv&&A.mv('err');fill();draw();
}
function finish(){
  const T=tx(),o=byId(V.id),r=rec(o.id),clean=!V.errs&&!V.hints;
  V.phase='done';
  let note='';
  if(clean){
    r.c=Math.min(2,r.c+1);
    if(!r.L&&r.c>=2){r.L=1;r.s=0;r.d=today()+INTERVALS[0];note=' '+T.learnedNow(INTERVALS[0]);A.onSolve();}
    else if(r.L&&V.mode==='repeat'&&r.d<=today()){r.s=Math.min(3,r.s+1);r.d=today()+INTERVALS[r.s];note=' '+T.learnedNow(INTERVALS[r.s]);}
  }else{r.c=0;if(r.L){r.s=0;r.d=today()+INTERVALS[0];}}
  save();
  V.msg=T.done+note;A.fx&&A.fx(clean?'ok':'no');if(clean&&A.mv)A.later(()=>A.mv('solve'),200);
  fill();draw();
}
function openPuzzles(o){
  const T=tx(),r=rec(o.id);
  TBTrainer.open('op-'+o.id,{list:o.puzzles,title:T.names[o.id],backText:T.names[o.id],nav:'openings',
    store:{get:id=>(st[o.id]&&st[o.id].p[id])||0,set:(id,s)=>{const x=rec(o.id);const first=!x.p[id];x.p[id]=Math.max(x.p[id]||0,s);save();if(first)A.onSolve();}},
    back:()=>{V={id:o.id,mode:'puzzles',k:0,g:null,errs:0,errAt:-1,hints:0,hint:false,phase:'idle',msg:'',tok:0,result:null};TBTrainer.show('openings',render);}});
  void r;
}

function render(){
  if(!bridge())return;
  if(!data){renderList();return;}
  if(V&&byId(V.id))return renderOp();
  V=null;renderList();
}
function init(){if(!bridge())return;A.RELOAD.push(()=>{load();V=null;});load();}
window.TBOpenings={init,render,open(){bridge();V=null;TBTrainer.show('openings',render);},openOp,records:()=>toRecords(st),
  due:()=>Object.keys(st).filter(id=>status(id)==='due').map(id=>({id,name:(bridge()?tx():TX.kz).names[id]||id})),
  guestRecords(){let raw=null;try{raw=localStorage.getItem(KEY);}catch(e){}return toRecords(parse(raw));},addRecord,stats,words,
  debug:()=>V?{id:V.id,mode:V.mode,k:V.k,phase:V.phase,errs:V.errs,fen:V.g&&V.g.fen(),st:st[V.id]||null}:null};
})();
