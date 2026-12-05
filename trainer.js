/* Тайбурыл: тренажёр задач («Ойнай аламын / Я уже играю»).
   Задачи — открытая база Lichess (CC0), отобраны скриптом scripts/build_puzzles.js и лежат статикой в puzzles/<тема>-<уровень>.json.
   Формат Lichess: FEN — позиция ДО хода соперника; первый ход в решении делает соперник (с анимацией), дальше решает ребёнок.
   Подключается ДО app.js; app.js вызывает TBTrainer.init(мост): доска, фигуры, перетаскивание и Stockfish берутся из app.js.
   Прогресс: tb-pt = { "<тема>-<уровень>": { "<id задачи>": звёзды 1..3 } } через LS (у гостя localStorage, у ребёнка группы — синхронизация). */
(function(){
'use strict';

const SECTIONS=[['mates',['mateIn1','mateIn2','mateIn3','backRankMate']],
  ['tactics',['fork','pin','skewer','discoveredAttack','doubleCheck','hangingPiece']],
  ['defense',['defensiveMove']],['endgame',['pawnEndgame','rookEndgame']]];   /* «Дебют» — отдельный раздел (P4) */
const THEMES=SECTIONS.reduce((a,s)=>a.concat(s[1]),[]);
const MATES=['mateIn1','mateIn2','mateIn3','backRankMate'];
const ID_RE=/^[A-Za-z0-9]{1,16}$/;
const PT_KEY='tb-pt';
const parseKey=k=>{const m=/^([A-Za-z0-9]+)-([123])$/.exec(String(k));return m&&THEMES.includes(m[1])?{key:m[0],theme:m[1],level:+m[2]}:null;};

/* ================= тексты (kz / ru), согласованы владельцем ================= */
const TX={
kz:{
  title:'Есеп жаттығулары',
  sec:{mates:'Маттар',tactics:'Тактика',defense:'Қорғаныс',endgame:'Эндшпиль'},
  th:{mateIn1:'1 жүрісте мат',mateIn2:'2 жүрісте мат',mateIn3:'3 жүрісте мат',backRankMate:'Соңғы қатардағы мат',fork:'Айыр (қос шабуыл)',pin:'Байлау',
    skewer:'Рентген (өтпелі шабуыл)',discoveredAttack:'Ашық шабуыл',doubleCheck:'Қос шах',hangingPiece:'Қорғансыз фигура',defensiveMove:'Қорғаныс жүрісі',
    pawnEndgame:'Пешкалы эндшпиль',rookEndgame:'Туралы эндшпиль'},
  level:n=>`${n}-деңгей`,solved:(n,m)=>`Шешілді: ${n}/${m}`,
  loading:'Есептер жүктелуде…',loadErr:'Есептер жүктелмеді. Интернетті тексеріп, қайталап көр',retry:'Қайталау',
  youW:'Сен ақтармен ойнайсың',youB:'Сен қаралармен ойнайсың',goal:'Ең жақсы жүрісті тап',
  oppMove:'Қарсылас жүрді. Енді сенің кезегің',more:'Дұрыс! Жалғастыр',done:'Есеп шешілді!',altMate:'Бұл да мат. Есепке алынды!',
  wrong:'Бұл жүріс әлсіз. Қарсылас былай жауап береді',tryAgain:'Қайта байқап көру',next:'Келесі есеп',
  setDone:'Осы деңгейдің барлық есебі шешілді!',nextLevel:'Келесі деңгей',toThemes:'Тақырыптарға',toHome:'Басты бетке',moves:'Жүрістер',
  sd:{title:'Жиынтық аяқталды!',solved:(n,m)=>`Шешілді: ${n} / ${m}`,clean:p=>`Қатесіз: ${p}%`,time:t=>`Уақыты: ${t}`,retry:'Қателерді қайталау',other:'Басқа тақырып'},
  hint:'Көмек',hint2:'Артығын алып тастау',hint2msg:'Шешімге қатыспайтын фигуралар күңгірттенді',hint3:'Бірінші жүрісті көрсету',hintsUsed:n=>`Көмек: ${n}`,
  why:{
    mateIn1:'Мат: патшаға шах берілген, қашар шаршы да, қорғаныс та жоқ',
    mateIn2:'2 жүрісте мат: бірінші жүріс патшаны қыспаққа алады, екіншісі мат қояды',
    mateIn3:'3 жүрісте мат: әр жүрісте шах бер немесе патшаның қашар жолын жап',
    backRankMate:'Соңғы қатардағы мат: патша өз пешкаларының артында қамалып қалған, тура немесе уәзір соңғы қатарға түсіп мат қояды',
    fork:'Бұл айыр (қос шабуыл): бір фигура бірден екі фигураға шабуыл жасайды',
    pin:'Бұл байлау: фигура орнынан қозғала алмайды, себебі артында одан қымбат фигура тұр',
    skewer:'Бұл өтпелі шабуыл: қымбат фигура шегінеді, ал артындағысы соққы астында қалады',
    discoveredAttack:'Бұл ашық шабуыл: бір фигура жүріп, артындағы фигураның жолын ашады',
    doubleCheck:'Бұл қос шах: патшаға бірден екі фигура шах береді, патша тек қаша алады',
    hangingPiece:'Бұл фигураны ешкім қорғап тұрған жоқ, оны тегін жеуге болады',
    defensiveMove:'Алдымен қауіпті тойтар: қарсылас немен қорқытып тұрғанын қара',
    pawnEndgame:'Пешкалы эндшпильде патша — күшті фигура: оны пешкаларға жақындат, өз пешкаңды соңғы қатарға жеткізіп, ферзьге айналдыр',
    rookEndgame:'Туралы эндшпильде тура белсенді тұруы керек: қарсыластың пешкаларына арт жағынан шабуыл жасайды, өз пешкасын арт жағынан қолдайды'},
  /* P4: главный экран трека (тексты на проверке у владельца) */
  d:{hello:n=>n?`Сәлем, ${n}!`:'Сәлем!',sub:'Бүгін не жаттығамыз?',level:'Деңгей',levelNone:'Тест өтілмеген',solvedAll:'Шешілді',acc:'Дәлдік',streak:'Қатарынан',days:n=>`${n} күн`,
    tTest:'Талдау',tTestSub:'Деңгейіңді біл',tPz:'Есептер',tPzSub:(n,s,t)=>`${n} тақырып · ${s} / ${t}`,tOp:'Дебюттер',tOpSub:o=>`${o.n} дебют · ${o.learned} үйренілді`,tPlay:'Ойын',tPlaySub:'Компьютермен ойна',soon:'Жақында',
    rec:'Ұсынылады',recWeak:p=>`Дәлдік ${p}%`,recNew:'Әлі шешілмеген',start:'Бастау',prog:'Тақырыптар бойынша',progRow:(s,p)=>`${s} шешілді · ${p}%`,progAll:'Барлық тақырыптар',
    progHint:'Дәлдік — қатесіз және көмексіз шешілген есептердің үлесі',newT:'Деңгейіңді біл',newText:'Қысқа тест сенің деңгейіңді анықтап, қай тақырыптан бастау керегін көрсетеді.',
    newMeta:'12 есеп · 10 минут',lastTest:d=>`Соңғы тест: ${d}`,
    today:'Бүгін',todayOp:n=>`Дебютті қайталау: ${n}`,todayRec:(t,l)=>`Ұсынылған жиынтық: ${t}, ${l}`,todayDone:'Бүгінгі жоспар орындалды!',week:'Соңғы 7 күн',
    streakKeep:'Бүгін бір есеп шеш — серия үзілмейді',chart:'Деңгей өзгерісі',chartOne:'Тағы бір тест — өзгерісті көресің',chartNone:'Тест өткен соң мұнда деңгейіңнің графигі шығады',
    cont:'Жалғастырайық',next:'Келесі есеп',solve:'Шешу',moveW:'Ақтардың жүрісі',moveB:'Қаралардың жүрісі',findBest:'Ең жақсы жүрісті тап.',
    goalT:'Бүгінгі мақсат',goalN:(n,m)=>`${n} / ${m} есеп`,goalDone:'Бүгінгі мақсат орындалды.',planT:'Сенің жоспарың',
    stDone:'орындалды',stPart:'басталды',stNone:'басталмаған',allThemes:'Барлық тақырыптар',boardAria:'Келесі есептің позициясы',
    map:'Тақырыптар картасы',mapGood:'Жақсы',mapMid:'Орташа',mapWeak:'Әлсіз',mapNew:'Әлі басталмаған',up:d=>`▲ ${d}`,down:d=>`▼ ${d}`,newBtn:'Тестті бастау',newOr:'немесе бірден есептерге көш'}
},
ru:{
  title:'Тренажёр задач',
  sec:{mates:'Маты',tactics:'Тактика',defense:'Защита',endgame:'Эндшпиль'},
  th:{mateIn1:'Мат в 1 ход',mateIn2:'Мат в 2 хода',mateIn3:'Мат в 3 хода',backRankMate:'Мат по последней горизонтали',fork:'Вилка',pin:'Связка',
    skewer:'Сквозной удар (рентген)',discoveredAttack:'Вскрытое нападение',doubleCheck:'Двойной шах',hangingPiece:'Незащищённая фигура',defensiveMove:'Защитный ход',
    pawnEndgame:'Пешечный эндшпиль',rookEndgame:'Ладейный эндшпиль'},
  level:n=>`Уровень ${n}`,solved:(n,m)=>`Решено: ${n}/${m}`,
  loading:'Задачи загружаются…',loadErr:'Задачи не загрузились. Проверь интернет и попробуй ещё раз',retry:'Повторить',
  youW:'Ты играешь белыми',youB:'Ты играешь чёрными',goal:'Найди лучший ход',
  oppMove:'Соперник сделал ход. Теперь твоя очередь',more:'Верно! Продолжай',done:'Задача решена!',altMate:'Это тоже мат. Засчитано!',
  wrong:'Этот ход слабее. Соперник ответит так',tryAgain:'Попробовать ещё раз',next:'Следующая задача',
  setDone:'Все задачи этого уровня решены!',nextLevel:'Следующий уровень',toThemes:'К темам',toHome:'На главную',moves:'Ходы',
  sd:{title:'Набор пройден!',solved:(n,m)=>`Решено: ${n} из ${m}`,clean:p=>`Без ошибок: ${p}%`,time:t=>`Время: ${t}`,retry:'Повторить ошибки',other:'Другая тема'},
  hint:'Подсказка',hint2:'Убрать лишнее',hint2msg:'Фигуры, которые не участвуют в решении, стали бледнее',hint3:'Показать первый ход',hintsUsed:n=>`Подсказки: ${n}`,
  why:{
    mateIn1:'Мат: королю шах, уйти некуда и защититься нечем',
    mateIn2:'Мат в 2 хода: первый ход загоняет короля, второй ставит мат',
    mateIn3:'Мат в 3 хода: каждым ходом давай шах или закрывай королю выход',
    backRankMate:'Мат по последней горизонтали: король заперт за своими пешками, ладья или ферзь встаёт на последнюю горизонталь и ставит мат',
    fork:'Это вилка: одна фигура нападает сразу на две',
    pin:'Это связка: фигура не может уйти, потому что за ней стоит более ценная',
    skewer:'Это сквозной удар: ценная фигура уходит, и та, что стояла за ней, остаётся под ударом',
    discoveredAttack:'Это вскрытое нападение: одна фигура уходит и открывает линию для другой',
    doubleCheck:'Это двойной шах: шах дают сразу две фигуры, королю остаётся только уйти',
    hangingPiece:'Эту фигуру никто не защищает, её можно съесть бесплатно',
    defensiveMove:'Сначала отбей угрозу: посмотри, чем грозит соперник',
    pawnEndgame:'В пешечном эндшпиле король сильная фигура: веди его к пешкам и проводи свою пешку до превращения',
    rookEndgame:'В ладейном эндшпиле ладья должна быть активной: на чужие пешки нападает сзади, свою пешку поддерживает сзади'},
  d:{hello:n=>n?`Привет, ${n}!`:'Привет!',sub:'Что тренируем сегодня?',level:'Уровень',levelNone:'Тест не пройден',solvedAll:'Решено',acc:'Точность',streak:'Подряд',days:n=>`${n} дн.`,
    tTest:'Анализ',tTestSub:'Узнай свой уровень',tPz:'Задачи',tPzSub:(n,s,t)=>`${n} тем · ${s} / ${t}`,tOp:'Дебюты',tOpSub:o=>`${o.n} дебютов · ${o.learned} выучено`,tPlay:'Игра',tPlaySub:'Сыграй с компьютером',soon:'Скоро',
    rec:'Рекомендовано тебе',recWeak:p=>`Точность ${p}%`,recNew:'Ещё не решал',start:'Начать',prog:'По темам',progRow:(s,p)=>`решено ${s} · ${p}%`,progAll:'Все темы',
    progHint:'Точность — доля задач, решённых без ошибок и подсказок',newT:'Узнай свой уровень',newText:'Короткий тест определит твой уровень и подскажет, с каких тем начать.',
    newMeta:'12 задач · 10 минут',lastTest:d=>`Последний тест: ${d}`,
    today:'Сегодня',todayOp:n=>`Повторить дебют: ${n}`,todayRec:(t,l)=>`Рекомендованный набор: ${t}, ${l}`,todayDone:'План на сегодня выполнен!',week:'Последние 7 дней',
    streakKeep:'Реши задачу сегодня — серия не прервётся',chart:'Как меняется уровень',chartOne:'Ещё один тест — и увидишь изменения',chartNone:'После теста здесь появится график уровня',
    cont:'Продолжим',next:'Следующая задача',solve:'Решить',moveW:'Ход белых',moveB:'Ход чёрных',findBest:'Найди лучший ход.',
    goalT:'Цель на сегодня',goalN:(n,m)=>`${n} / ${m} задач`,goalDone:'Цель на сегодня выполнена.',planT:'Твой план',
    stDone:'выполнено',stPart:'начато',stNone:'не начато',allThemes:'Все темы',boardAria:'Позиция следующей задачи',
    map:'Карта тем',mapGood:'Хорошо',mapMid:'Средне',mapWeak:'Слабо',mapNew:'Не начато',up:d=>`▲ ${d}`,down:d=>`▼ ${d}`,newBtn:'Начать тест',newOr:'или сразу перейди к задачам'}
}};

let A=null;                         /* мост из app.js */
let done={};                        /* решённые: ключ набора → { id: звёзды } */
let index=null,indexErr=false,indexBusy=false;   /* puzzles/index.json: число задач в наборах */
const sets={};                      /* загруженные наборы: ключ → [[id, fen, moves, rating], …] */
let screen='home',S=null,extra=null;const custom={}; /* screen: home (дашборд) | themes (темы) | solve. extra — надстройка (домашние задания): { homeTop():html, wire(event), onResult(info), who():имя } */
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tx=()=>TX[A.lang()==='ru'?'ru':'kz'];
const stars_=v=>{v=v|0;return v<1?1:v>3?3:v;};
const uciMove=u=>({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||undefined});

/* ================= прогресс ================= */
function parseDone(raw){
  const out={};
  try{const o=JSON.parse(raw||'null');
    if(o&&typeof o==='object')Object.keys(o).forEach(k=>{const v=o[k];if(!parseKey(k)||!v||typeof v!=='object')return;
      Object.keys(v).forEach(id=>{if(ID_RE.test(id)){(out[k]=out[k]||{})[id]=stars_(v[id]);}});});
  }catch(e){}
  return out;
}
function load(){done=parseDone(A.LS.getItem(PT_KEY));}
function save(){try{A.LS.setItem(PT_KEY,JSON.stringify(done));}catch(e){}}
const toRecords=d=>{const out=[];Object.keys(d).forEach(k=>Object.keys(d[k]).forEach(id=>out.push({aul_id:'pz.'+k,task_id:id,status:'solved',stars:d[k][id],tumar_id:null})));return out;};
const records=()=>toRecords(done);
function guestRecords(){let raw=null;try{raw=localStorage.getItem(PT_KEY);}catch(e){}return toRecords(parseDone(raw));}
/* запись с сервера (pz.<набор> / <id задачи>) → в память; в хранилище не пишем, как и остальной прогресс ребёнка */
function addRecord(r){
  const k=parseKey(String(r.aul_id||'').slice(3));if(!k||!ID_RE.test(r.task_id))return false;
  const d=done[k.key]=done[k.key]||{};d[r.task_id]=Math.max(d[r.task_id]||0,stars_(r.stars));return true;
}
const solvedIn=key=>done[key]?Object.keys(done[key]).length:0;
const totalIn=key=>index&&index[key]?index[key]:0;

/* ================= данные ================= */
async function getJSON(url){const r=await fetch(url,{credentials:'same-origin'});if(!r.ok)throw new Error('http '+r.status);return r.json();}
function loadIndex(){
  if(index||indexBusy)return;
  indexBusy=true;indexErr=false;
  getJSON('puzzles/index.json').then(o=>{index=(o&&o.sets)||{};},()=>{indexErr=true;}).then(()=>{indexBusy=false;if(visible()&&screen!=='solve')render();});
}
async function loadSet(key){
  if(sets[key])return sets[key];
  const o=await getJSON('puzzles/'+key+'.json');
  const list=(o&&Array.isArray(o.puzzles)?o.puzzles:[]).filter(p=>Array.isArray(p)&&ID_RE.test(p[0])&&typeof p[1]==='string'&&typeof p[2]==='string'&&p[2].split(' ').length>=2);
  if(!list.length)throw new Error('empty');
  return sets[key]=list;
}
const visible=()=>A&&A.view()==='ptrain';

/* ================= главный экран (дашборд) ================= */
function render(){
  if(!A)return;
  if(screen==='solve'&&S)return renderSolve();
  if(screen==='themes')return renderThemes();
  if(custom[screen])return custom[screen]();
  screen='home';renderHome();
}
/* статистика темы по всем трём уровням: решено, из них «чисто» (3 звезды = без ошибок и подсказок), всего задач */
function themeStat(th){
  let n=0,c=0,m=0;
  [1,2,3].forEach(l=>{const k=th+'-'+l,d=done[k]||{};Object.keys(d).forEach(id=>{n++;if(d[id]>=3)c++;});m+=totalIn(k);});
  return {th,n,c,m,acc:n?Math.round(c*100/n):0};
}
const fmtD=t=>{const d=new Date(t*1000);return `${String(d.getDate()).padStart(2,'0')}.${String(d.getMonth()+1).padStart(2,'0')}.${d.getFullYear()}`;};
const firstLevel=th=>{for(const l of [1,2,3]){const k=th+'-'+l;if(!index||solvedIn(k)<totalIn(k))return k;}return th+'-1';};
/* 3 набора: сначала слабые темы (решено ≥3, точность <70 %), потом ещё не начатые */
function recommend(stats){
  const weak=stats.filter(s=>s.n>=3&&s.acc<70).sort((a,b)=>a.acc-b.acc);
  const fresh=stats.filter(s=>s.n===0);
  return weak.concat(fresh).slice(0,3).map(s=>({s,key:firstLevel(s.th)}));
}
/* маленький Тайбурыл для пустых состояний и поздравлений */
const TAI=()=>`<picture class="pz-tai" aria-hidden="true"><source srcset="assets/characters/taiburyl.webp" type="image/webp"><img src="assets/characters/taiburyl.png" alt="" width="88" height="88" decoding="async" loading="lazy"></picture>`;
/* дни серии за последнюю неделю: серия — дни подряд до последнего дня с задачей */
function weekDots(){
  const info=A.streakInfo?A.streakInfo():null,out=[];
  const day=d=>Math.floor((d.getTime()-d.getTimezoneOffset()*60000)/864e5),today=day(new Date());
  for(let i=6;i>=0;i--){const dn=today-i;out.push(!!(info&&info.n&&info.last!=null&&dn<=info.last&&dn>info.last-info.n));}
  return out;
}
/* график уровня по тестам: линия с точками и датами */
function levelChart(hist){
  const W=320,H=120,P=18,rs=hist.map(h=>h.r),lo=Math.min(...rs)-60,hi=Math.max(...rs)+60;
  const x=i=>hist.length===1?W/2:P+i*(W-2*P)/(hist.length-1),y=r=>H-P-(r-lo)*(H-2*P)/Math.max(1,hi-lo);
  const pts=hist.map((h,i)=>[x(i),y(h.r)]);
  const d=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
  return `<svg class="pz-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(rs.join(' → '))}">
    ${hist.length>1?`<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`:''}
    ${pts.map((p,i)=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i===pts.length-1?5:3.5}" class="${i===pts.length-1?'cur':''}"/><text x="${p[0].toFixed(1)}" y="${(p[1]-9).toFixed(1)}" text-anchor="middle">${rs[i]}</text>`).join('')}</svg>`;
}
const accClass=s=>!s.n?'new':s.acc>=80?'good':s.acc>=50?'mid':'weak';
/* ===== v2: главная ученика =====
   Приветствие по времени суток, «следующая задача» с мини-доской, цель дня (5 задач), план по темам со статусами.
   План: tb-plan (онбординг и тест уровня, auth.js / assess.js) или рекомендация по слабым и не начатым темам. */
const DAY_KEY='tb-pday',GOAL=5,PLAN_TARGET=12;
const goalN=()=>window.TBHype&&TBHype.goal?TBHype.goal():GOAL;   /* цель дня — настраивается в hype.js (по умолчанию 10) */
const dayNum=()=>{const d=new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*60000)/864e5);};
function today(){try{const o=JSON.parse(A.LS.getItem(DAY_KEY)||'null');if(o&&o.d===dayNum())return o.n|0;}catch(e){}return 0;}
function bumpToday(){try{A.LS.setItem(DAY_KEY,JSON.stringify({d:dayNum(),n:today()+1}));}catch(e){}}
function planThemes(stats){
  let p=null;try{p=JSON.parse(A.LS.getItem('tb-plan')||'null');}catch(e){}
  const list=p&&Array.isArray(p.themes)?p.themes.filter(t=>THEMES.includes(t)):[];
  if(list.length)return list.slice(0,6);
  const rec=recommend(stats).map(r=>r.s.th);
  ['mateIn1','fork','pin','hangingPiece','mateIn2'].forEach(t=>{if(rec.length<5&&!rec.includes(t))rec.push(t);});
  return rec.slice(0,5);
}
const secOf=th=>(SECTIONS.find(x=>x[1].includes(th))||['tactics'])[0];
const shortTh=th=>String(tx().th[th]||th).replace(/\s*\(.*\)$/,'');
let nextP=null;   /* {key, id, fen} — следующая нерешённая задача первой темы плана */
function pickNext(themes){
  const th=themes.find(t=>themeStat(t).n<PLAN_TARGET)||themes[0]||'mateIn1',r=window.TBHype&&TBHype.rating?TBHype.rating():null;
  const key=r?th+'-'+(r<1000?1:r<1400?2:3):firstLevel(th);   /* уровень набора — по рейтингу задач, если он уже есть */
  if(nextP&&nextP.key===key&&!(done[key]&&done[key][nextP.id]))return;
  nextP={key,th,id:null,fen:null};
  loadSet(key).then(list=>{
    const open=list.filter(q=>!(done[key]&&done[key][q[0]])),r=window.TBHype&&TBHype.rating?TBHype.rating():null;
    const p=(r&&window.TBRating&&open.length?TBRating.near(open,r,150):open[0])||list[0];   /* под рейтинг игрока ±150 */
    if(!nextP||nextP.key!==key)return;
    nextP.id=p[0];nextP.fen=p[1];
    if(visible()&&screen==='home'){const b=$('pzNextB');if(b)b.innerHTML=nextBoard();}
  },()=>{});
}
function nextBoard(){
  if(!nextP||!nextP.fen)return '<div class="hm-bph" aria-hidden="true"></div>';
  const blackToSolve=nextP.fen.split(' ')[1]==='w';   /* в FEN ход соперника */
  return window.TBV2?TBV2.board(nextP.fen,{flip:blackToSolve,label:tx().d.boardAria}):'';
}
function renderHome(){
  const T=tx(),D=T.d,root=$('app'),V=window.TBV2;
  loadIndex();
  const stats=THEMES.map(themeStat);
  const hist=window.TBAssess?TBAssess.history():[],lastT=hist.length?hist[hist.length-1]:null,locked=A.trackLocked&&A.trackLocked();
  const plan=planThemes(stats);pickNext(plan);
  const nTh=nextP?nextP.th:plan[0];
  const solverBlack=nextP&&nextP.fen?nextP.fen.split(' ')[1]==='w':false;
  const hw=extra&&extra.homeTop?extra.homeTop():'';
  const dueOp=(window.TBOpenings&&TBOpenings.due?TBOpenings.due():[])[0]||null;   /* дебют на повтор (P5) остаётся */
  const GOAL_=goalN(),n=Math.min(today(),GOAL_);
  const segs=`<div class="v-segs" role="img" aria-label="${esc(D.goalN(n,GOAL_))}">${[...Array(GOAL_)].map((_,i)=>`<i class="${i<n?'on':''}"></i>`).join('')}</div>`;
  const HY=window.TBHype&&TBHype.on&&TBHype.on()?TBHype:null;   /* «Жылдам», задача дня, кольцо цели, рейтинг (hype.js) */
  const items=plan.map(th=>{const st=themeStat(th),k=Math.min(st.n,PLAN_TARGET),state=k>=PLAN_TARGET?'done':k>0?'part':'none';
    return `<li><button type="button" class="hm-pi" data-set="${firstLevel(th)}">${V?V.stIcon(state,D['st'+state[0].toUpperCase()+state.slice(1)]):''}
      <span class="hm-pt"><b>${esc(shortTh(th))}</b><small>${esc(T.sec[secOf(th)])}</small></span><span class="hm-pc">${k}/${PLAN_TARGET}</span>${V?V.icon('chevron-right','hm-chev'):''}</button></li>`;}).join('');
  const lang=A.lang()==='ru'?'ru':'kz';
  const tile=(id,ico,t,sub)=>`<button type="button" class="hm-tile" data-tile="${id}">${V?V.icon(ico):''}<span><b>${esc(t)}</b><small>${esc(sub)}</small></span></button>`;
  root.innerHTML=`<div class="pz-page pz-dash hm">
    <h1 class="hm-h1">${esc(V?V.greet(lang==='ru'?'ru':'kk'):'')} <em class="acc">${esc(D.cont)}</em>.</h1>
    ${indexErr?`<div class="msg pt-err">${esc(T.loadErr)} <button type="button" class="btn btn-sm" id="ptRetry">${esc(T.retry)}</button></div>`:''}
    ${hw?`<div class="pz-hw hm-hw">${hw}</div>`:''}
    ${HY?HY.homeHTML():''}
    ${dueOp?`<div class="v-card hm-due"><span>${V?V.icon('refresh-cw'):''}${esc(D.todayOp(dueOp.name))}</span><button type="button" class="v-btn v-btn--sm" data-op="${esc(dueOp.id)}">${esc(D.start)}</button></div>`:''}
    <section class="v-card hm-next" aria-labelledby="hmNextT">
      <div class="hm-nb" id="pzNextB">${nextBoard()}</div>
      <div class="hm-nt"><span class="v-eyebrow" id="hmNextT">${esc(T.sec[secOf(nTh)])} · ${esc(shortTh(nTh))}</span>
        <p><b>${esc(solverBlack?D.moveB:D.moveW)}.</b> ${esc(D.findBest)}</p>
        <button type="button" class="v-btn v-btn--primary" data-next="1">${esc(D.solve)}</button></div>
    </section>
    <div class="hm-cols">
    ${HY?HY.goalHTML(today()):`<section class="v-card hm-goal" aria-labelledby="hmGoalT"><div class="hm-row"><h2 id="hmGoalT">${esc(D.goalT)}</h2><span class="hm-gn">${esc(D.goalN(n,GOAL_))}</span></div>${segs}
      ${n>=GOAL_?`<p class="v-muted hm-gd">${esc(D.goalDone)}</p>`:''}</section>`}
    <section class="v-card hm-plan" aria-labelledby="hmPlanT"><div class="hm-row"><h2 id="hmPlanT">${esc(D.planT)}</h2><button type="button" class="v-link" data-tile="puzzles">${esc(D.allThemes)}</button></div>
      <ul class="hm-pl">${items}</ul></section>
    </div>
    <div class="hm-tiles">${tile('test','chart-line',D.tTest,lastT?'≈'+lastT.r+' · '+D.lastTest(fmtD(lastT.t)):D.tTestSub)}${tile('openings','book-open',D.tOp,D.tOpSub(window.TBOpenings?TBOpenings.stats():{n:12,learned:0}))}${locked?'':tile('play','swords',D.tPlay,D.tPlaySub)}</div>
  </div>`;
  root.querySelector('.hm').onclick=e=>{
    if(e.target.closest('#ptRetry')){loadIndex();return;}
    if(HY&&HY.wire(e))return;
    if(e.target.closest('[data-next]')){const p=nextP;if(p&&p.id)openSet(p.key,{startId:p.id});else openSet(firstLevel(plan[0]||'mateIn1'));return;}
    const t=e.target.closest('[data-tile]');
    if(t){const k=t.dataset.tile;if(k==='puzzles')showThemes();else if(k==='play')A.go('play');else if(k==='openings'&&window.TBOpenings)TBOpenings.open();else if(k==='test'&&window.TBAssess)TBAssess.open();return;}
    const op=e.target.closest('[data-op]');if(op&&window.TBOpenings){TBOpenings.openOp(op.dataset.op,'repeat');return;}
    const b=e.target.closest('[data-set]');if(b){openSet(b.dataset.set);return;}
    if(extra&&extra.wire)extra.wire(e);
  };
}
const ICON=(()=>{const I=d=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  return {test:I('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),puzzles:I('<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>'),
    openings:I('<path d="M4 5.5C7 4 10 4 12 6c2-2 5-2 8-.5V19c-3-1.5-6-1.5-8 .5-2-2-5-2-8-.5z"/><path d="M12 6v13.5"/>'),
    play:I('<rect x="3.5" y="3.5" width="17" height="17" rx="1.5"/><path d="M12 3.5v17M3.5 12h17"/>')};})();
function showThemes(){S=null;screen='themes';A.go('ptrain');}

/* ================= экран тем ================= */
function renderThemes(){
  const T=tx(),root=$('app');
  loadIndex();
  const card=th=>{
    let n=0,m=0;[1,2,3].forEach(l=>{n+=solvedIn(th+'-'+l);m+=totalIn(th+'-'+l);});
    return `<div class="pt-card" data-th="${th}"><div class="pt-ch"><b>${esc(T.th[th])}</b>${m?`<small>${esc(T.solved(n,m))}</small>`:''}</div>
      <div class="pt-lv">${[1,2,3].map(l=>{const k=th+'-'+l,tot=totalIn(k),sv=solvedIn(k),off=index&&!tot;
        return `<button type="button" class="pt-lvb${tot&&sv>=tot?' full':''}" data-set="${k}"${off?' disabled':''}><span>${esc(T.level(l))}</span>${tot?`<small>${sv}/${tot}</small>`:''}</button>`;}).join('')}</div></div>`;
  };
  root.innerHTML=`<div class="sheet paper pt-home pz-page"><h1>${esc(T.title)}</h1>
    ${indexErr?`<div class="msg pt-err">${esc(T.loadErr)} <button type="button" class="btn btn-sm" id="ptRetry">${esc(T.retry)}</button></div>`:''}
    ${SECTIONS.map(([s,ths])=>`<section class="pt-sec" data-sec="${s}"><h2>${esc(T.sec[s])}</h2><div class="pt-grid">${ths.map(card).join('')}</div></section>`).join('')}</div>`;
  root.querySelector('.pt-home').onclick=e=>{
    if(e.target.closest('#ptRetry')){loadIndex();return;}
    const b=e.target.closest('[data-set]');if(b&&!b.disabled){openSet(b.dataset.set);return;}
    if(extra&&extra.wire)extra.wire(e);
  };
}

/* ================= решение задачи ================= */
/* opt: { ids:[…] — только эти задачи набора (домашнее задание), back:fn, tag:строка } */
/* opt.list — свой список задач (дебют, тест): тогда key — просто метка, opt.title — заголовок, opt.store — где хранить звёзды
   ({get(id)→звёзды|0, set(id,звёзды)}), opt.test — режим теста (без подсказок, одна попытка, opt.onResult/opt.next), opt.nav — пункт меню */
function openSet(key,opt){
  const k=opt&&opt.list?{key,theme:opt.theme||'',level:opt.level||0}:parseKey(key);if(!k)return;
  A.sfCancel();
  const from=screen==='solve'?(S&&S.from)||'themes':screen;
  S={t1:Date.now(),from,key:k.key,theme:k.theme,level:k.level,opt:opt||null,list:null,err:false,i:0,tok:0};
  screen='solve';
  if(!visible()){A.go('ptrain');return;}
  renderSolve();window.scrollTo({top:0});
}
function renderSolve(){
  const root=$('app'),s=S;
  root.innerHTML=`<div class="spread pt-solve"><div class="scene" id="scene">${A.boardSVG()}</div>
   <section class="page paper" aria-live="polite" id="tpage"></section></div>`;
  const svg=$('scene').querySelector('svg');
  if(!svg.classList.contains('pzb')){svg.removeAttribute('data-crop');svg.setAttribute('viewBox','376 14 424 424');}   /* на любом экране только доска, во всю высоту */
  const hit=(c,r)=>click({target:svg.querySelector(`.gc[data-c="${c}"][data-r="${r}"]`)});
  A.enableDrag(svg,{
    pick:(c,r)=>{
      if(!S||!S.g||S.phase!=='play')return null;
      const q=sqAt(c,r),p=S.g.get(q);
      return p&&p.color===S.me?S.g.moves({square:q,verbose:true}).map(m=>disp(m.to)):null;
    },
    begin:hit,el:(c,r)=>$('pcs').querySelector(`.pcg[data-c="${c}"][data-r="${r}"]`),click:hit});
  svg.addEventListener('click',click);
  if(!window.Chess){
    fillWait();
    window.addEventListener('chess-ready',()=>{if(visible()&&S===s&&screen==='solve')renderSolve();},{once:true});
    return;
  }
  if(s.list){if(s.g){fill();draw();}else start(s.i);return;}
  if(s.opt&&s.opt.list){s.list=s.opt.list;start(s.opt.test?0:firstOpen(0));return;}
  fillWait();
  loadSet(s.key).then(list=>{
    if(S!==s)return;
    let l=list;
    if(s.opt&&Array.isArray(s.opt.ids)){const want=new Set(s.opt.ids);l=list.filter(p=>want.has(p[0]));if(!l.length)l=list;}
    s.list=l;s.err=false;
    const want=s.opt&&s.opt.startId?l.findIndex(p=>p[0]===s.opt.startId):-1;   /* v2: открыть конкретную задачу (лендинг, «следующая задача») */
    if(visible()&&screen==='solve')start(want>=0?want:firstOpen(0));
  },()=>{if(S!==s)return;s.err=true;if(visible()&&screen==='solve')fillWait();});
}
function fillWait(){
  const T=tx(),p=$('tpage');if(!p)return;
  p.innerHTML=`${backBtn()}<h1>${esc(T.th[S.theme])}</h1>
   ${S.err?`<div class="msg pt-err">${esc(T.loadErr)}</div><div class="row"><button type="button" class="btn btn-red btn-sm" id="ptRetry2">${esc(T.retry)}</button></div>`:`<p class="lead">${esc(T.loading)}</p>`}`;
  wireCommon();
  if($('ptRetry2'))$('ptRetry2').onclick=()=>{S.err=false;renderSolve();};
}
const backBtn=()=>`<div class="head"><button type="button" class="btn btn-sm" id="ptBack">← ${esc(S&&S.opt&&S.opt.backText?S.opt.backText:S&&S.from==='home'?tx().toHome:tx().toThemes)}</button></div>`;
function wireCommon(){if($('ptBack'))$('ptBack').onclick=toHome;}
function toHome(){
  if(S&&S.g&&S.phase!=='done')report(false);
  A.sfCancel();
  const back=S&&S.opt&&S.opt.back;
  screen=S&&S.from==='home'?'home':'themes';S=null;
  if(back)back();else A.go('ptrain');
}
const isSolved=id=>S.opt&&S.opt.store?S.opt.store.get(id)>0:!!(done[S.key]&&done[S.key][id]);
function firstOpen(from){
  const n=S.list.length;
  for(let j=0;j<n;j++){const i=(from+j)%n;if(!isSolved(S.list[i][0]))return i;}
  return Math.min(from,n-1);
}
const allSolved=()=>S.list.every(p=>isSolved(p[0]));

/* итог задачи для надстройки (кабинет учителя): при решении и когда ребёнок уходит с нерешённой задачи, где были ошибки или подсказки */
function report(solvedNow){
  const s=S;if(!s||!s.g||s.reported||!extra||!extra.onResult||(s.opt&&s.opt.list))return;   /* задачи дебюта и теста — не в итоги заданий */
  if(!solvedNow&&!(s.errors||s.hintsUsed))return;
  s.reported=true;
  try{extra.onResult({key:s.key,theme:s.theme,level:s.level,id:s.list[s.i][0],solved:!!solvedNow,errors:s.errors,hints:s.hintsUsed});}catch(e){}
}
function start(i){
  if(S&&S.g&&S.phase!=='done')report(false);
  const p=S.list[i],s=S;
  A.sfCancel();
  s.i=i;s.tok++;
  s.g=new window.Chess(p[1]);s.moves=p[2].split(' ');
  s.me=s.g.turn()==='w'?'b':'w';s.flip=s.me==='b';
  s.idx=0;s.sel=null;s.last=null;s.hint=0;s.hintsUsed=0;s.errors=0;s.reported=false;s.resulted=false;s.rated=false;s.dim=null;s.show=null;s.back=null;
  s.phase='intro';s.msg='';s.why='';s.t0=Date.now();
  fill();draw();
  const tok=s.tok;
  A.later(()=>{
    if(S!==s||s.tok!==tok||!$('pcs'))return;
    let mv;try{mv=s.g.move(uciMove(s.moves[0]));}catch(e){mv=null;}
    s.idx=1;s.last=mv;s.phase='play';s.msg=tx().oppMove;
    fill();slide(mv);
  },A.RM?250:700);
}
/* координаты: клетка доски ↔ место на экране (доска развёрнута, когда ребёнок играет чёрными) */
const pos=(c,r)=>S.flip?[7-c,7-r]:[c,r];
const disp=q=>{const a=A.sq(q);return pos(a[0],a[1]);};
const sqAt=(c,r)=>{const a=pos(c,r);return 'abcdefgh'[a[0]]+(8-a[1]);};

/* «Убрать лишнее»: остаются короли, фигуры, которые ходят или берутся в решении, и фигуры, нападающие на клетки решения */
function involved(){
  const keep=new Set(),where={},targets=new Set();
  S.g.board().forEach(row=>row.forEach(p=>{if(p){where[p.square]=p.square;if(p.type==='k')keep.add(p.square);}}));
  let g;try{g=new window.Chess(S.g.fen());}catch(e){return keep;}
  for(let i=S.idx;i<S.moves.length;i++){
    const u=S.moves[i],f=u.slice(0,2),t=u.slice(2,4);let mv;
    try{mv=g.move(uciMove(u));}catch(e){break;}
    if(where[f])keep.add(where[f]);
    if(mv.captured){const cs=String(mv.flags||'').indexOf('e')>=0?t[0]+f[1]:t;if(where[cs]){keep.add(where[cs]);delete where[cs];}}
    where[t]=where[f];delete where[f];
    targets.add(t);
  }
  targets.forEach(t=>['w','b'].forEach(col=>{try{S.g.attackers(t,col).forEach(q=>keep.add(q));}catch(e){}}));
  return keep;
}

function draw(){
  const s=S;if(!s||!s.g||!$('pcs'))return;
  const TB=A.TB,C=A.C,c=TB.s/8,g=s.g;let h='';
  A.setFlip(s.flip);
  const rect=(q,style,cls)=>{const [x,y]=disp(q);return `<rect${cls?` class="${cls}"`:''} x="${TB.x+x*c+2}" y="${TB.y+y*c+2}" width="${c-4}" height="${c-4}" rx="4" ${style}/>`;};
  if(s.last)[s.last.from,s.last.to].forEach(q=>{h+=rect(q,`fill="${C.goldL}" fill-opacity=".45"`);});
  if(g.inCheck()){const k=[].concat(...g.board()).find(p=>p&&p.type==='k'&&p.color===g.turn());if(k)h+=rect(k.square,`fill="#E0584A" fill-opacity=".55" stroke="${C.red}" stroke-width="3"`);}
  if(s.phase==='play'){
    const exp=s.moves[s.idx];
    if(s.hint>=1&&exp)h+=rect(exp.slice(0,2),`fill="none" stroke="${C.goldL}" stroke-width="4" data-hint="1"`,'pulse');
    if(s.show){const [x1,y1]=disp(s.show[0]),[x2,y2]=disp(s.show[1]),ax=TB.x+x1*c+c/2,ay=TB.y+y1*c+c/2,bx=TB.x+x2*c+c/2,by=TB.y+y2*c+c/2;
      const L=Math.hypot(bx-ax,by-ay)||1,ux=(bx-ax)/L,uy=(by-ay)/L,ex=bx-ux*14,ey=by-uy*14;   /* третья подсказка — стрелка первого хода */
      h+=`<g class="pt-arrow pulse" data-hint="3" opacity=".85"><line x1="${ax}" y1="${ay}" x2="${ex}" y2="${ey}" stroke="${C.red}" stroke-width="9" stroke-linecap="round"/><polygon points="${bx},${by} ${ex-uy*13},${ey+ux*13} ${ex+uy*13},${ey-ux*13}" fill="${C.red}"/></g>`;}
    if(s.sel){
      h+=rect(s.sel,`fill="#7FD6C9" fill-opacity=".55" stroke="${C.teal}" stroke-width="3"`);
      if(A.hints())g.moves({square:s.sel,verbose:true}).forEach(m=>{const [x,y]=disp(m.to);h+=A.dndRing(x,y,TB.x,TB.y,c,!!m.captured);});
    }
  }
  $('hl').innerHTML=h;
  const pcs=[];
  g.board().forEach(row=>row.forEach(p=>{if(p){const [x,y]=disp(p.square);pcs.push({t:p.type.toUpperCase(),w:p.color==='w',c:x,r:y});}}));
  $('pcs').innerHTML=pcs.sort((a,b)=>a.r-b.r).map(p=>A.pieceArt(p,c)).join('');
  if(s.dim&&s.phase==='play')$('pcs').querySelectorAll('.pcg').forEach(el=>{
    if(!s.dim.has(sqAt(+el.dataset.c,+el.dataset.r))){el.style.opacity='.25';el.setAttribute('data-dim','1');}
  });
}
/* ход на доске: фигура уже стоит на новой клетке, едет к ней от старой */
const moveSnd=mv=>{if(!mv||!A.mv)return;A.mv(S&&S.g&&S.g.inCheck()?'check':mv.captured?'capture':'move');};
function slide(mv){
  draw();moveSnd(mv);
  if(!mv||A.RM)return;
  const [fc,fr]=disp(mv.from),[tc,tr]=disp(mv.to),el=$('pcs').querySelector(`.pcg[data-c="${tc}"][data-r="${tr}"]`);
  if(!el)return;
  const c=A.TB.s/8,dx=(fc-tc)*c,dy=(fr-tr)*c,t0=performance.now(),D=320;
  el.parentNode.appendChild(el);el.setAttribute('transform',`translate(${dx},${dy})`);
  const f=t=>{if(!el.isConnected)return;const k=Math.min(1,(t-t0)/D),q=1-(1-k)*(1-k);
    if(k>=1)el.removeAttribute('transform');else{el.setAttribute('transform',`translate(${dx*(1-q)},${dy*(1-q)})`);requestAnimationFrame(f);}};
  requestAnimationFrame(f);
}

function fill(){
  const T=tx(),s=S,p=$('tpage');if(!p||!s||!s.list)return;
  const n=s.list.length,dn=s.list.filter(z=>isSolved(z[0])).length,mate=MATES.includes(s.theme);
  const all=s.phase==='done'&&allSolved();
  let btns='';
  const test=s.opt&&s.opt.test;
  if(test){
    btns=s.phase==='wrong'||s.phase==='done'?`<button type="button" class="btn btn-red btn-sm" id="ptTNext">${esc(s.opt.nextText||T.next)} →</button>`:'';
  }else if(s.phase==='play'||s.phase==='intro'||s.phase==='opp'){
    const lbl=s.hint===0?`${A.IC_BULB} ${esc(T.hint)}`:s.hint===1?esc(T.hint2):esc(T.hint3);
    btns=`<button type="button" class="btn btn-sm btn-gold" id="ptHint" data-step="${s.hint+1}"${s.phase!=='play'||s.hint>=3?' disabled':''}>${lbl}</button>
      <button type="button" class="btn btn-sm" id="ptNext">${esc(T.next)} →</button>`;
  }else if(s.phase==='wrong'){
    btns=`<button type="button" class="btn btn-red btn-sm" id="ptAgain">↺ ${esc(T.tryAgain)}</button>`;
  }else if(all&&!s.opt){
    btns='';
  }else if(all){
    btns=`${s.level<3&&!(s.opt&&(s.opt.ids||s.opt.list))?`<button type="button" class="btn btn-red btn-sm" id="ptLevel">${esc(T.nextLevel)} →</button>`:''}<button type="button" class="btn btn-sm" id="ptHome">${esc(T.toThemes)}</button>`;
  }else{
    btns=`<button type="button" class="btn btn-red btn-sm" id="ptNext">${esc(T.next)} →</button>`;
  }
  const own=s.opt&&s.opt.list;
  p.innerHTML=`${test?'':backBtn()}${s.opt&&s.opt.top?s.opt.top(s):''}<h1>${esc(own?s.opt.title:T.th[s.theme])}</h1>
   ${s.opt&&s.opt.chips?s.opt.chips(s):`<div class="row pt-chips">${own?'':`<span class="chip">${esc(T.level(s.level))}</span>`}<span class="chip" id="ptNo">${s.i+1}/${n}</span><span class="chip" id="ptCount">${esc(T.solved(dn,n))}</span>${s.opt&&s.opt.tag?`<span class="chip pt-hwchip">${esc(s.opt.tag)}</span>`:''}</div>`}
   <p class="lead pt-goal"><b id="ptSide">${esc(s.me==='w'?T.youW:T.youB)}</b>. ${esc(mate?T.th[s.theme]:T.goal)}</p>
   <div class="msg pt-msg${s.phase==='wrong'?' bad':s.phase==='done'?' good':''}" id="msg">${esc(s.msg)}</div>
   ${s.why&&!test?`<p class="lead pt-why" id="ptWhy">${esc(s.why)}</p>`:''}
   ${all&&!s.opt?setDoneHTML(s):all?`<p class="lead pt-all" id="ptAll"><b>${esc(s.opt&&s.opt.doneText||T.setDone)}</b></p>`:''}
   <div class="row pt-btns">${btns}</div>
   ${s.hintsUsed?`<p class="note pt-hn" id="ptHints">${esc(T.hintsUsed(s.hintsUsed))}</p>`:''}
   ${movesHTML(s)}
   ${extra&&extra.bar?extra.bar(s):''}`;
  wireCommon();
  if($('ptHint'))$('ptHint').onclick=hint;
  if($('ptNext'))$('ptNext').onclick=()=>start(firstOpen((s.i+1)%n));
  if($('ptAgain'))$('ptAgain').onclick=again;
  if($('ptHome'))$('ptHome').onclick=toHome;
  if($('ptLevel'))$('ptLevel').onclick=()=>openSet(s.theme+'-'+(s.level+1));
  if($('ptTNext'))$('ptTNext').onclick=()=>{if(s.opt.next)s.opt.next();};
  if($('sdRetry'))$('sdRetry').onclick=()=>{const d=done[s.key]||{},ids=s.list.filter(p=>(d[p[0]]||0)<3).map(p=>p[0]);openSet(s.key,{tag:T.sd.retry,theme:s.theme,level:s.level,list:s.list.filter(p=>ids.includes(p[0])),title:T.th[s.theme],backText:T.toThemes,store:{get:()=>0,set:(id,st)=>{const dd=done[s.key]=done[s.key]||{};dd[id]=Math.max(dd[id]||0,st);save();}}});};
  if($('sdOther'))$('sdOther').onclick=()=>{S=null;screen='themes';A.go('ptrain');};
  if(s.opt&&s.opt.wire)s.opt.wire(p,s);
  if(extra&&extra.wireBar)extra.wireBar(p,s);
}
/* «Жүрістер»: ходы на доске от позиции задачи, с номерами (нотация — только здесь) */
function movesHTML(s){
  if(!s.g||!s.g.history)return '';const h=s.g.history();if(!h.length)return '';
  const f=s.list[s.i][1].split(' ');let no=+f[5]||1,w=f[1]==='w',out='';
  h.forEach((m,i)=>{if(w)out+=`<span class="pt-mn">${no}.</span>`;else if(i===0)out+=`<span class="pt-mn">${no}…</span>`;out+=`<span class="pt-mv${i===h.length-1?' on':''}">${esc(m)}</span>`;if(!w)no++;w=!w;});
  return `<div class="pt-moves"><h3>${esc(tx().moves)}</h3><p>${out}</p></div>`;
}
function setDoneHTML(s){
  const T=tx(),d=done[s.key]||{},ids=s.list.map(p=>p[0]),n=ids.filter(id=>d[id]).length,m=ids.length;
  const st=ids.reduce((a,id)=>a+(d[id]||0),0),clean=n?Math.round(ids.filter(id=>d[id]>=3).length*100/n):0,miss=ids.some(id=>(d[id]||0)<3);
  const t=Math.round((Date.now()-(s.t1||s.t0))/1000),tt=`${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`;
  return `<section class="pz-setdone" id="ptAll"><div class="pz-empty">${TAI()}<div><h2>${esc(T.sd.title)}</h2>
     <p>${esc(T.sd.solved(n,m))} · ${esc(T.sd.clean(clean))} · ★ ${st}/${m*3}${s.t1?` · ${esc(T.sd.time(tt))}`:''}</p></div></div>
    <div class="row pt-btns">${s.level<3?`<button type="button" class="btn btn-red btn-sm" id="ptLevel">${esc(T.nextLevel)} →</button>`:''}${miss?`<button type="button" class="btn btn-sm" id="sdRetry">↺ ${esc(T.sd.retry)}</button>`:''}<button type="button" class="btn btn-sm" id="sdOther">${esc(T.sd.other)}</button></div></section>`;
}
function hint(){
  const s=S,T=tx();if(!s||s.phase!=='play'||s.hint>=3)return;
  const exp=s.moves[s.idx];if(!exp)return;
  s.hint++;s.hintsUsed++;s.sel=null;
  if(s.hint===1){const pc=s.g.get(exp.slice(0,2));s.msg=pc?A.t().hintTxt(A.PNAME[pc.type.toUpperCase()][A.lang()]):'';}
  else if(s.hint===2){s.dim=involved();s.msg=T.hint2msg;}
  else{s.show=[exp.slice(0,2),exp.slice(2,4)];s.msg='';}
  fill();draw();
}
function again(){
  const s=S;if(!s||s.phase!=='wrong'||!s.back)return;
  A.sfCancel();s.tok++;
  s.g=new window.Chess(s.back);s.back=null;s.last=null;s.sel=null;s.phase='play';s.msg='';s.why='';
  fill();draw();
}
function click(e){
  const s=S;if(!s||!s.g||s.phase!=='play')return;
  const cell=e.target&&e.target.closest&&e.target.closest('.gc');if(!cell)return;
  const q=sqAt(+cell.dataset.c,+cell.dataset.r),at=s.g.get(q);
  if(s.sel&&s.sel!==q&&s.g.moves({square:s.sel,verbose:true}).some(m=>m.to===q)){move(s.sel,q);return;}
  s.sel=at&&at.color===s.me?q:null;draw();
}
function move(from,to){
  const s=S,T=tx(),exp=s.moves[s.idx];
  const legal=s.g.moves({square:from,verbose:true}).filter(m=>m.to===to);if(!legal.length)return;
  /* превращение: фигура из решения, иначе ферзь (задач со слабым превращением в наборах нет) */
  const promo=legal[0].promotion?((from+to===exp.slice(0,4)&&exp[4])||'q'):undefined;
  const before=s.g.fen();
  let mv;try{mv=s.g.move({from,to,promotion:promo});}catch(e){return;}
  s.last=mv;s.sel=null;s.show=null;s.hint=0;s.dim=null;
  const uci=mv.from+mv.to+(mv.promotion||'');
  if(uci===exp){
    s.idx++;
    if(s.idx>=s.moves.length){solved(false,mv);return;}
    s.phase='opp';s.msg=T.more;fill();slide(mv);okFlash(mv.to);
    const tok=s.tok;
    A.later(()=>{
      if(S!==s||s.tok!==tok||!$('pcs'))return;
      let r;try{r=s.g.move(uciMove(s.moves[s.idx]));}catch(e2){r=null;}
      s.idx++;s.last=r;s.phase='play';fill();slide(r);
    },A.RM?300:650);
    return;
  }
  if(s.g.isCheckmate()){solved(true,mv);return;}   /* другой ход, но тоже мат — засчитываем */
  /* ошибка: объяснение по теме и ответ соперника (один ход Stockfish) */
  s.errors++;s.phase='wrong';s.back=before;
  rate(s,false);s.msg=s.opt&&s.opt.wrongText?s.opt.wrongText(s):T.wrong;s.why=T.why[s.theme]||'';
  if(s.opt&&s.opt.onResult&&!s.resulted){s.resulted=true;s.opt.onResult({id:s.list[s.i][0],solved:false,errors:s.errors,hints:s.hintsUsed,rating:s.list[s.i][3]});}
  fill();slide(mv);if(A.mv)A.later(()=>A.mv('err'),140);
  if(s.g.isGameOver())return;
  const tok=++s.tok,t0=Date.now();
  A.sfBest(s.g.fen(),20,'go movetime 400').then(u=>{
    if(S!==s||s.tok!==tok||s.phase!=='wrong'||!u||u.length<4)return;
    A.later(()=>{
      if(S!==s||s.tok!==tok||s.phase!=='wrong'||!$('pcs'))return;
      let r;try{r=s.g.move(uciMove(u));}catch(e2){return;}
      s.last=r;s.reply=u;slide(r);
      const m=$('msg');if(m)m.setAttribute('data-reply',u);
    },Math.max(0,(A.RM?200:600)-(Date.now()-t0)));
  }).catch(()=>{});
}
/* обратная связь: зелёная вспышка клетки верного хода; над доской звёзды и всплеск частиц бренда, когда задача решена */
function okFlash(q){
  const hl=$('hl');if(!hl||A.RM)return;const c=A.TB.s/8,[x,y]=disp(q);
  const r=document.createElementNS('http://www.w3.org/2000/svg','rect');
  r.setAttribute('class','pt-okf');r.setAttribute('x',A.TB.x+x*c);r.setAttribute('y',A.TB.y+y*c);r.setAttribute('width',c);r.setAttribute('height',c);
  hl.appendChild(r);setTimeout(()=>r.remove(),500);
}
function burst(stars){
  const sc=$('scene');if(!sc)return;
  const el=document.createElement('div');el.className='pz-burst';el.setAttribute('aria-hidden','true');
  el.innerHTML=`<div class="pz-stars">${[1,2,3].map(i=>`<span class="${i<=stars?'on':''}">★</span>`).join('')}</div>`+(A.RM?'':[...Array(12)].map((_,i)=>`<i style="--a:${i*30}deg;--d:${60+(i%3)*22}px"></i>`).join(''));
  sc.appendChild(el);setTimeout(()=>el.remove(),A.RM?900:1100);
}
/* «Қатарынан N күн!» — при первой решённой задаче дня */
const streakText=n=>A.lang()==='ru'?`Серия: ${n} ${n%10===1&&n%100!==11?'день':n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?'дня':'дней'} подряд!`:`Қатарынан ${n} күн!`;
/* рейтинг задач (hype.js): одна «партия» на задачу — первая ошибка или решение; победа — без ошибок и подсказок. Тест и дебюты — не в рейтинг */
function rate(s,win){
  if(s.rated||(s.opt&&(s.opt.test||s.opt.list))||!window.TBHype||!TBHype.result)return;
  s.rated=true;try{TBHype.result({id:s.list[s.i][0],rating:s.list[s.i][3]|0,win:!!win,theme:s.theme});}catch(e){}
}
function solved(alt,mv){
  const s=S,T=tx(),id=s.list[s.i][0];
  const stars=s.errors===0&&s.hintsUsed===0?3:(s.errors<=1&&s.hintsUsed<=1?2:1);
  const first=!isSolved(id);
  if(s.opt&&s.opt.store)s.opt.store.set(id,stars);else{const d=done[s.key]=done[s.key]||{};d[id]=Math.max(d[id]||0,stars);save();}
  if(s.opt&&s.opt.onResult&&!s.resulted){s.resulted=true;s.opt.onResult({id,solved:true,errors:s.errors,hints:s.hintsUsed,rating:s.list[s.i][3]});}
  s.phase='done';s.msg=alt?T.altMate:T.done;s.why='';
  const sb=A.streak?A.streak():0,lastDay=A.streakInfo?A.streakInfo().last:null;
  A.fx('ok');if(A.mv)A.later(()=>A.mv('solve'),160);if(first){A.onSolve();if(!(s.opt&&s.opt.test))bumpToday();}
  const sa=A.streak?A.streak():0,dayNow=A.streakInfo?A.streakInfo().last:null;
  if(first&&sa&&(sa!==sb||dayNow!==lastDay))A.toast(streakText(sa));
  report(true);
  rate(s,s.errors===0&&s.hintsUsed===0);
  if(!s.opt&&allSolved()&&!s.setDone)s.setDone=true;
  fill();slide(mv);burst(stars);
  /* мгновенная следующая задача: чистое решение — через 1,3 с сама открывается следующая (любое нажатие на странице отменяет) */
  if(!(s.opt&&(s.opt.test||s.opt.list))&&stars===3&&!allSolved()&&window.TBHype&&TBHype.autoNext&&TBHype.autoNext()){
    const nb=$('ptNext');if(nb)nb.classList.add('pt-auto');
    const tok=s.tok,cancel=()=>{s.autoOff=true;const b=$('ptNext');if(b)b.classList.remove('pt-auto');};
    s.autoOff=false;document.addEventListener('pointerdown',cancel,{once:true,capture:true});
    A.later(()=>{document.removeEventListener('pointerdown',cancel,{capture:true});if(S===s&&s.tok===tok&&s.phase==='done'&&!s.autoOff&&visible())start(firstOpen((s.i+1)%s.list.length));},A.RM?1800:1300);
  }
}

function init(bridge){
  A=bridge;
  A.RELOAD.push(()=>{load();S=null;screen='home';});
  load();
}
window.TBTrainer={init,render,records,guestRecords,addRecord,open:openSet,home(){S=null;screen='home';A.go('ptrain');},
  setExtra(x){extra=x||null;},refresh(){if(visible()){if(screen!=='solve')render();else fill();}},showThemes,screen:()=>screen==='solve'&&S&&S.opt&&S.opt.nav?S.opt.nav:screen,
  /* свои экраны трека (дебюты, тест) рисуются в #app, пока view = ptrain */
  show(name,fn){S=null;screen=name;custom[name]=fn;A.go('ptrain');},
  replaceTest(list,opt){A.sfCancel();S=null;screen='solve';openSet('test',Object.assign({},opt,{list}));},
  bridge:()=>A,extra:()=>extra,levelChart,tai:TAI,themeStat,planTarget:PLAN_TARGET,
  themes:()=>THEMES.slice(),sections:()=>SECTIONS.map(s=>[s[0],s[1].slice()]),themeName:th=>tx().th[th]||th,levelName:n=>tx().level(n),text:k=>tx()[k],
  loadSet,parseKey,solvedIn,todayCount:()=>today(),bumpToday,solvedIds:key=>Object.assign({},done[key]||{}),goto(i){if(S&&S.list&&S.list[i])start(i);},
  debug:()=>S?{key:S.key,i:S.i,id:S.list&&S.list[S.i]&&S.list[S.i][0],phase:S.phase,idx:S.idx,moves:S.moves,me:S.me,flip:S.flip,fen:S.g&&S.g.fen(),hint:S.hint,errors:S.errors,hintsUsed:S.hintsUsed,n:S.list?S.list.length:0}:null};
})();
