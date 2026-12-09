/* Тайбурыл: механики азарта трека «Ойнай аламын» (взрослые и «играющие» группы). Детский режим (сказки, карта) не трогается.
   — «Жылдам / Блиц-задачи» (Puzzle Rush): 3 или 5 минут, задачи по нарастающей (puzzles/rush.json), 3 ошибки — конец, комбо ×2/×3.
     Последовательность выдаёт сервер (/api/hype/rush/start) и проверяет итог (/rush/finish); без сервера — то же на устройстве.
   — Челлендж /c/<slug> (?c=<slug>): ник + «18 жастамын», своя таблица на период.
   — Карточка результата 1080×1350 и «Бөлісу» (Web Share API, иначе — скачать / скопировать), без персональных данных.
   — Рейтинг задач (Glicko-2, rating.js) с анимацией ±N, график; серия 🔥, кольцо цели дня (по умолчанию 10), «мұздату» раз в неделю;
     задача дня одна для всех. Таблицы: недельная (только взрослые) и группы/семьи (только её участники).
   Ребёнок (устройство группы или ребёнок родителя): рейтинг и «быстрее, чем» не показываются, в общие таблицы не попадает.
   Решение задачи — тренажёр (TBTrainer.replaceTest, режим теста), как в assess.js. Состояние — tb-hy через LS (у ребёнка — его профиль). */
(function(){
'use strict';
const TX={
kz:{
  title:'Жылдам',tag:'Блиц-есептер',sub:'Есептер біртіндеп қиындайды. 3 қате — ойын бітеді. Қатарынан дұрыс шешсеңіз — ұпай екі, үш есе.',
  min:n=>`${n} минут`,start:'Бастау',play:'Ойнау',again:'Тағы бір рет',share:'Бөлісу',toHome:'Басты бетке',stop:'Тоқтату',
  best:n=>`Рекорд: ${n}`,noBest:'Рекорд әлі жоқ',score:'Ұпай',solved:n=>`${n} есеп шешілді`,errs:n=>`${n} қате`,
  record:'Жаңа рекорд!',timeUp:'Уақыт бітті',out:'3 қате — ойын бітті',stopped:'Ойын тоқтатылды',
  rank:n=>`Апталық кестеде ${n}-орын`,evRank:n=>`Челленджде ${n}-орын`,lives:'Қалған мүмкіндік',
  combo:m=>`×${m} комбо`,offline:'Байланыс жоқ: нәтиже тек осы құрылғыда сақталады',loading:'Есептер жүктелуде…',loadErr:'Есептер жүктелмеді. Интернетті тексеріп, қайталап көріңіз',retry:'Қайталау',
  week:'Апта көшбасшылары',group:'Топ көшбасшылары',family:'Отбасы кестесі',empty:'Бұл аптада әлі ешкім ойнаған жоқ. Бірінші болыңыз!',you:'сіз',
  nickT:'Кестедегі атыңыз',nickHint:'3–20 таңба: әріп, сан немесе сызықша. Шын атыңыз бен поштаңызды жазбаңыз.',save:'Сақтау',change:'Өзгерту',hideMe:'Мені кестеде көрсетпеу',
  hiddenByAdmin:'Сіз кестеде көрсетілмейсіз',joinBoard:'Кестеге қосылу',joinSub:'Апталық кестеде есіміңіз емес, лақап атыңыз көрінеді.',
  guestBoard:'Кестеге шығу үшін аккаунтқа кіріңіз',signIn:'Кіру',kidBoard:'Нәтижең тек өз тобыңа көрінеді',
  daily:'Күннің есебі',dailySub:'Бүгін бәріне бір есеп',solve:'Шешу',dailyPct:p=>`Шешкендер: ${p}%`,faster:p=>`Сіз ${p}%-дан жылдамсыз`,dFirst:'Бүгін сіз бірінші болдыңыз!',
  dailyOk:'Бүгінгі есеп шешілді!',dailyNo:'Бүгін шықпады. Ертең жаңа есеп болады',dailyNew:'Ертең жаңа есеп',dailyN:n=>`Бүгін ${n} адам шешті`,
  goalT:'Бүгінгі мақсат',goalN:(n,m)=>`${n} / ${m} есеп`,goalDone:'Мақсат орындалды!',goalSet:'Мақсат',goalPer:n=>`күніне ${n} есеп`,
  streak:n=>`${n} күн қатарынан`,streak0:'Бүгін бір есеп шешіңіз — серия басталады',
  frzOk:'Мұздату бар: аптасына бір рет бір күн өткізіп алсаңыз да, серия үзілмейді',frzUsed:'Бұл аптадағы мұздату жұмсалды',
  rating:'Рейтинг',ratingSub:'Есеп рейтингі',ratingNone:'Есептерді шешіңіз — рейтинг пен график осында шығады',ratingWeek:d=>`Аптада ${d}`,
  ratingAria:'Соңғы 30 күндегі рейтинг',
  ev:'Челлендж',evJoin:'Қатысу',evAdult:'Мен 18 жастамын немесе одан үлкенмін',evNick:'Лақап ат',evNickHint:'Кестеде осы ат көрінеді. Шын атыңызды жазбаңыз.',
  evSoon:d=>`Басталады: ${d}`,evOver:'Челлендж аяқталды',evLive:d=>`Аяқталады: ${d}`,evPlayers:n=>`Қатысушылар: ${n}`,evYou:(n,s,r)=>`${n} · рекорд ${s}${r?` · ${r}-орын`:''}`,
  evTop:'Үздік ондық',evEmpty:'Әлі ешкім ойнаған жоқ. Бірінші болыңыз!',evMode:n=>`Ойын — ${n} минут`,
  shareText:s=>`Тайбурыл Жылдам 🔥${s} · taiburyl.com/?src=share`,download:'Суретті жүктеу',copy:'Мәтінді көшіру',copied:'Көшірілді',
  card:{title:'ЖЫЛДАМ',mode:n=>`${n} минут`,line:(s,e)=>`${s} есеп · ${e} қате`,rec:'ЖАҢА РЕКОРД'},
  err:{BAD_NICK:'Бұл ат жарамайды. Басқасын таңдаңыз',INVALID_NICK:'3–20 таңба: әріп, сан немесе сызықша',NICK_TAKEN:'Бұл атты басқа біреу алған',
    ADULT_REQUIRED:'Белгіні қойыңыз: мен 18 жастамын немесе одан үлкенмін',EVENT_CLOSED:'Челлендж аяқталды',NETWORK:'Байланыс жоқ. Қайталап көріңіз',RATE_LIMITED:'Тым жиі. Сәлден кейін қайталаңыз',other:'Қате шықты. Қайталап көріңіз'}
},
ru:{
  title:'Жылдам',tag:'Блиц-задачи',sub:'Задачи постепенно усложняются. 3 ошибки — игра окончена. Решаете подряд верно — очки удваиваются и утраиваются.',
  min:n=>`${n} минут${n===3?'ы':''}`,start:'Начать',play:'Играть',again:'Ещё раз',share:'Поделиться',toHome:'На главную',stop:'Остановить',
  best:n=>`Рекорд: ${n}`,noBest:'Рекорда пока нет',score:'Очки',solved:n=>`Решено задач: ${n}`,errs:n=>`Ошибок: ${n}`,
  record:'Новый рекорд!',timeUp:'Время вышло',out:'3 ошибки — игра окончена',stopped:'Игра остановлена',
  rank:n=>`${n}-е место в таблице недели`,evRank:n=>`${n}-е место в челлендже`,lives:'Осталось попыток',
  combo:m=>`Комбо ×${m}`,offline:'Нет связи: результат сохранится только на этом устройстве',loading:'Задачи загружаются…',loadErr:'Задачи не загрузились. Проверьте интернет и попробуйте ещё раз',retry:'Повторить',
  week:'Лидеры недели',group:'Лидеры группы',family:'Таблица семьи',empty:'На этой неделе ещё никто не играл. Будьте первым!',you:'вы',
  nickT:'Ваше имя в таблице',nickHint:'3–20 символов: буквы, цифры или дефис. Не пишите настоящее имя и почту.',save:'Сохранить',change:'Изменить',hideMe:'Не показывать меня в таблице',
  hiddenByAdmin:'Вы не показываетесь в таблице',joinBoard:'Попасть в таблицу',joinSub:'В таблице недели видно не имя, а ник.',
  guestBoard:'Чтобы попасть в таблицу, войдите в аккаунт',signIn:'Войти',kidBoard:'Твой результат видит только твоя группа',
  daily:'Задача дня',dailySub:'Сегодня одна задача для всех',solve:'Решить',dailyPct:p=>`Решили: ${p}%`,faster:p=>`Вы быстрее, чем ${p}%`,dFirst:'Сегодня вы первый!',
  dailyOk:'Задача дня решена!',dailyNo:'Сегодня не получилось. Завтра будет новая задача',dailyNew:'Завтра новая задача',dailyN:n=>`Сегодня решили: ${n}`,
  goalT:'Цель на сегодня',goalN:(n,m)=>`${n} / ${m} задач`,goalDone:'Цель выполнена!',goalSet:'Цель',goalPer:n=>`${n} задач в день`,
  streak:n=>`${n} ${n%10===1&&n%100!==11?'день':n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?'дня':'дней'} подряд`,streak0:'Решите задачу сегодня — начнётся серия',
  frzOk:'Есть заморозка: раз в неделю можно пропустить день, и серия не прервётся',frzUsed:'Заморозка на этой неделе уже использована',
  rating:'Рейтинг',ratingSub:'Рейтинг задач',ratingNone:'Решайте задачи — здесь появятся рейтинг и график',ratingWeek:d=>`За неделю ${d}`,
  ratingAria:'Рейтинг за последние 30 дней',
  ev:'Челлендж',evJoin:'Участвовать',evAdult:'Мне 18 лет или больше',evNick:'Ник',evNickHint:'В таблице будет виден этот ник. Не пишите настоящее имя.',
  evSoon:d=>`Начало: ${d}`,evOver:'Челлендж завершён',evLive:d=>`До ${d}`,evPlayers:n=>`Участников: ${n}`,evYou:(n,s,r)=>`${n} · рекорд ${s}${r?` · ${r}-е место`:''}`,
  evTop:'Лучшая десятка',evEmpty:'Ещё никто не играл. Будьте первым!',evMode:n=>`Игра — ${n} минут${n===3?'ы':''}`,
  shareText:s=>`Тайбурыл Жылдам 🔥${s} · taiburyl.com/?src=share`,download:'Скачать картинку',copy:'Скопировать текст',copied:'Скопировано',
  card:{title:'ЖЫЛДАМ',mode:n=>`${n} минут${n===3?'ы':''}`,line:(s,e)=>`решено ${s} · ошибок ${e}`,rec:'НОВЫЙ РЕКОРД'},
  err:{BAD_NICK:'Этот ник не подходит. Выберите другой',INVALID_NICK:'3–20 символов: буквы, цифры или дефис',NICK_TAKEN:'Этот ник уже занят',
    ADULT_REQUIRED:'Поставьте отметку: мне 18 лет или больше',EVENT_CLOSED:'Челлендж завершён',NETWORK:'Нет связи. Попробуйте ещё раз',RATE_LIMITED:'Слишком часто. Попробуйте чуть позже',other:'Ошибка. Попробуйте ещё раз'}
}};
const MODES={3:{sec:180,len:70},5:{sec:300,len:110}},MAX_ERR=3,KEY='tb-hy',DEV_KEY='tb-devid',GOALS=[5,10,15,20,30];
let A=null,pool=null,poolBusy=null,R=null,last=null,view='intro',E=null,daily=null,dailyBusy=false,board=null,boardBusy=false,meSrv=null,combo=0,pushT=0,evTimer=0,msg='';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TR=()=>window.TBTrainer;
const bridge=()=>{if(!A&&window.TBTrainer)A=TBTrainer.bridge();return A;};
const tx=()=>TX[A&&A.lang()==='ru'?'ru':'kz'];
const RM=()=>!!(A&&A.RM);
const mmss=s=>{s=Math.max(0,Math.ceil(s));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;};
const pad=n=>String(n).padStart(2,'0');
const dayStr=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const dnum=k=>{const p=k.split('-');return Date.UTC(+p[0],+p[1]-1,+p[2])/864e5;};
const fmtDT=t=>{const d=new Date(t*1000);return `${pad(d.getDate())}.${pad(d.getMonth()+1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;};
const mult=c=>c>=6?3:c>=3?2:1;

/* ================= кто играет ================= */
function who(){
  const sp=window.TBSpace&&TBSpace.hypeWho&&TBSpace.hypeWho();if(sp)return sp;
  const au=window.TBAuth&&TBAuth.hypeWho&&TBAuth.hypeWho();if(au)return au;
  return {kind:'guest'};
}
const kid=()=>{const k=who().kind;return k==='kid'||k==='kidlocal';};
function device(){
  let d='';try{d=localStorage.getItem(DEV_KEY)||'';}catch(e){}
  if(!/^[A-Za-z0-9-]{16,64}$/.test(d)){d=(crypto.randomUUID?crypto.randomUUID():String(Date.now())+'-'+Math.random().toString(36).slice(2)+'-x').replace(/[^A-Za-z0-9-]/g,'');try{localStorage.setItem(DEV_KEY,d);}catch(e){}}
  return d;
}
class ApiErr extends Error{constructor(s,c){super(c);this.status=s;this.code=c;}}
async function api(method,path,body,opt){
  const w=who(),o=opt||{},headers={},init={method,headers,credentials:w.kind==='adult'?'same-origin':'omit'};   /* ребёнок и гость — без cookie */
  if(body!==undefined){headers['content-type']='application/json';init.body=JSON.stringify(w.kind==='kid'?Object.assign({child_id:w.child_id},body):body);}
  if(w.kind==='kid')headers.authorization='Bearer '+w.token;
  if(o.device)headers['x-device']=device();
  if(o.admin)init.credentials='same-origin';
  let r;try{r=await fetch(path,init);}catch(e){throw new ApiErr(0,'NETWORK');}
  let data=null;try{data=await r.json();}catch(e){}
  if(!r.ok)throw new ApiErr(r.status,(data&&data.error&&data.error.code)||'INTERNAL');
  return data||{};
}
const kidQ=()=>{const w=who();return w.kind==='kid'?'child_id='+encodeURIComponent(w.child_id):'';};
const errText=e=>{const T=tx().err;return T[e&&e.code]||T.other;};

/* ================= состояние на устройстве (tb-hy) ================= */
function st(){
  let o=null;try{o=JSON.parse(bridge().LS.getItem(KEY)||'null');}catch(e){}
  if(!o||typeof o!=='object')o={};
  const n=(v,lo,hi,d)=>Number.isFinite(v)&&v>=lo&&v<=hi?v:d;
  return {r:n(o.r,100,3000,0)|0,rd:n(o.rd,30,350,350)|0,vol:n(o.vol,.001,.999,.06),n:n(o.n,0,1e6,0)|0,pts:o.pts&&typeof o.pts==='object'?o.pts:{},
    goal:GOALS.includes(o.goal)?o.goal:10,b3:n(o.b3,0,1000,0)|0,b5:n(o.b5,0,1000,0)|0,daily:o.daily&&typeof o.daily==='object'?o.daily:null,
    mode:o.mode===5?5:3,auto:o.auto!==0};
}
function save(o,push){
  const pts={};Object.keys(o.pts).sort().slice(-120).forEach(k=>{pts[k]=o.pts[k];});o.pts=pts;
  try{A.LS.setItem(KEY,JSON.stringify(o));}catch(e){}
  if(push!==false)schedulePush();
}
function streakInfo(){const s=A.streakInfo?A.streakInfo():{n:0,last:null};return s;}
function frz(){try{const o=JSON.parse(A.LS.getItem('tb-frz')||'null');return o&&typeof o.w==='string'?o.w:null;}catch(e){return null;}}
const mondayStr=(d=new Date())=>{const x=new Date(d);const dw=(x.getDay()+6)%7;x.setDate(x.getDate()-dw);return dayStr(x);};
/* сервер: взрослый и ребёнок группы. Состояние считается на устройстве, сервер хранит копию (видно с другого устройства) */
const synced=()=>{const k=who().kind;return k==='adult'||k==='kid';};
function schedulePush(){if(!synced())return;clearTimeout(pushT);pushT=setTimeout(push,2500);}
async function push(){
  if(!synced())return;
  const o=st(),s=streakInfo(),tc=TR()&&TR().todayCount?TR().todayCount():0;
  const lastDay=s.last!=null?new Date(s.last*864e5).toISOString().slice(0,10):null;
  const r=o.n?o.r:(meSrv&&meSrv.stats?meSrv.stats.rating:1200);
  try{meSrv=await api('PUT','/api/hype/me',{stats:{rating:r||1200,rd:o.rd,vol:o.vol,rated_n:o.n,streak:s.n|0,streak_best:s.n|0,last_day:lastDay,freeze_week:frz(),
    goal:o.goal,day:dayStr(),day_count:Math.min(10000,tc),rush3_best:o.b3,rush5_best:o.b5}});}catch(e){}
}
async function pull(){
  if(!synced())return;
  let r;try{r=await api('GET','/api/hype/me'+(kidQ()?'?'+kidQ():''));}catch(e){return;}
  meSrv=r;const o=st(),s=r.stats;
  if(s){
    if((s.rated_n|0)>o.n){o.r=s.rating;o.rd=s.rd;o.vol=s.vol;o.n=s.rated_n;}
    o.b3=Math.max(o.b3,s.rush3_best|0);o.b5=Math.max(o.b5,s.rush5_best|0);
    if(GOALS.includes(s.goal)&&o.goal===10)o.goal=s.goal;
    (r.points||[]).forEach(p=>{if(!o.pts[p.day])o.pts[p.day]=p.rating;});
    save(o,false);
  }
  refresh();
}

/* ================= рейтинг (Glicko-2) ================= */
function rating(){const o=st();if(o.n)return o.r;const t=window.TBAssess&&TBAssess.last?TBAssess.last():null;return t&&t.r?t.r:null;}
function result(x){
  if(!window.TBRating||!bridge())return;
  const o=st();
  const cur=o.n?{r:o.r,rd:o.rd,vol:o.vol}:TBRating.start(rating()||undefined);
  const nx=TBRating.update(cur,x.rating||1200,x.win?1:0);
  const d=nx.r-cur.r;
  o.r=nx.r;o.rd=nx.rd;o.vol=nx.vol;o.n++;o.pts[dayStr()]=nx.r;save(o);
  /* комбо в обычном тренажёре: подряд чистых решений */
  combo=x.win?combo+1:0;
  if(!kid())floatDelta(d);
  if(x.win&&(combo===3||combo===6)){comboPop(mult(combo));snd(combo===6?'combo3':'combo2');}
}
function floatDelta(d){
  const sc=$('scene');if(!sc||!d)return;
  const el=document.createElement('div');el.className='hy-float '+(d>0?'up':'down');el.setAttribute('role','status');
  el.textContent=(d>0?'+':'−')+Math.abs(d);
  sc.appendChild(el);setTimeout(()=>el.remove(),RM()?1600:1400);
}
function comboPop(m){
  const sc=$('scene');if(!sc)return;
  const el=document.createElement('div');el.className='hy-combo-pop';el.setAttribute('aria-hidden','true');el.textContent='×'+m;
  sc.appendChild(el);setTimeout(()=>el.remove(),900);
}
const snd=k=>{try{if(window.TBR&&TBR.mvfx)TBR.mvfx(k);}catch(e){}};

/* ================= пул задач Жылдам ================= */
function loadPool(){
  if(pool)return Promise.resolve(pool);
  if(!poolBusy)poolBusy=fetch('puzzles/rush.json',{credentials:'same-origin'}).then(r=>{if(!r.ok)throw new Error('http');return r.json();})
    .then(o=>{pool=new Map(o.puzzles.map(p=>[p[0],p]));pool.list=o.puzzles;return pool;}).catch(e=>{poolBusy=null;throw e;});
  return poolBusy;
}
/* без сервера — та же лестница на устройстве: k-я задача около 600 + 40·k (±80) */
function localSeq(len){
  const list=pool.list,top=list[list.length-1][3],used=new Set(),out=[];
  for(let k=0;k<len;k++){
    const t=Math.min(top-30,600+40*k);let c=list.filter(p=>!used.has(p[0])&&Math.abs(p[3]-t)<=80);
    if(!c.length)c=list.filter(p=>!used.has(p[0])).sort((a,b)=>Math.abs(a[3]-t)-Math.abs(b[3]-t)).slice(0,5);
    const p=c[Math.floor(Math.random()*c.length)];used.add(p[0]);out.push(p[0]);
  }
  return out;
}

/* ================= партия ================= */
async function begin(mode,ev){
  bridge();
  const tok={};R={tok,loading:true,mode,ev:ev||null};msg='';view='loading';showView();
  try{await loadPool();}catch(e){if(R&&R.tok===tok){R=null;view='intro';msg=tx().loadErr;showView();}return;}
  if(!R||R.tok!==tok)return;
  let ids=null,runId=null,best=null,offline=false;
  try{const r=await api('POST','/api/hype/rush/start',Object.assign({mode,device:device()},ev?{event:ev}:{}));ids=r.ids;runId=r.run_id;best=r.best;}
  catch(e){
    if(ev){R=null;msg=errText(e);if(E)loadEvent();view='event';showView();return;}
    offline=e.code==='NETWORK'||e.status>=500;   /* без сервера (нет миграции, нет сети) — играем на устройстве */
  }
  if(!R||R.tok!==tok)return;
  if(!ids)ids=localSeq(MODES[mode].len);
  const o=st();
  Object.assign(R,{loading:false,ids:ids.filter(id=>pool.has(id)),runId,offline:offline||!runId,i:0,res:[],errors:0,combo:0,score:0,t0:performance.now(),sec:MODES[mode].sec,over:false,
    best:Math.max(best|0,mode===3?o.b3:o.b5)});
  o.mode=mode;save(o,false);
  R.iv=setInterval(tick,250);
  next();
}
const left=()=>R?R.sec-(performance.now()-R.t0)/1000:0;
function tick(){
  if(!R||R.over||R.loading)return;
  if(!A||A.view()!=='ptrain'||(TR().screen&&TR().screen()!=='rush')){finish('stopped',true);return;}   /* ушли с экрана — партия заканчивается */
  const l=left(),el=$('hyLeft'),bar=$('hyBar');
  if(el)el.textContent=mmss(l);
  if(bar)bar.style.width=Math.max(0,l*100/R.sec)+'%';
  if(el&&l<=10)el.classList.add('low');
  if(l<=0)finish('time');
}
function next(){
  if(!R||R.over)return;
  /* на телефоне счёт и время прижаты к низу над нижним меню — высоту меню берём живьём */
  try{const bn=document.querySelector('.bnav');document.documentElement.style.setProperty('--hy-bn',(bn&&getComputedStyle(bn).display!=='none'?Math.round(bn.getBoundingClientRect().height):0)+'px');}catch(e){}
  if(R.i>=R.ids.length){finish('time');return;}
  const p=pool.get(R.ids[R.i]),r=R;
  TR().replaceTest([p.slice(0,4)],{test:true,title:tx().title,theme:p[4],nav:'rush',store:{get:()=>0,set(){}},top,chips,wire:wireRun,onResult,
    wrongText:()=>'',nextText:'',next(){}});
  void r;
}
function top(){
  const T=tx();
  return `<div class="head hy-head"><button type="button" class="btn btn-sm" id="hyStop">${esc(T.stop)}</button></div>`;
}
function chips(){
  const T=tx(),l=left(),m=mult(R.combo);
  const hearts=[...Array(MAX_ERR)].map((_,i)=>`<i class="${i<MAX_ERR-R.errors?'on':''}">♥</i>`).join('');
  return `<div class="hy-hudw"><div class="hy-hud" role="group">
    <div class="hy-score" aria-live="polite"><small>${esc(T.score)}</small><b id="hyScore">${R.score}</b></div>
    <div class="hy-combo${m>1?' on x'+m:''}" id="hyCombo">${m>1?esc(T.combo(m)):''}</div>
    <div class="hy-lives" role="img" aria-label="${esc(T.lives)}: ${MAX_ERR-R.errors}">${hearts}</div>
    <div class="hy-time"><b id="hyLeft"${l<=10?' class="low"':''}>${mmss(l)}</b></div>
  </div><div class="hy-bar" aria-hidden="true"><i id="hyBar" style="width:${Math.max(0,l*100/R.sec)}%"></i></div></div>`;
}
function wireRun(){const b=$('hyStop');if(b)b.onclick=()=>finish('stopped');}
function onResult(x){
  const r=R;if(!r||r.over||r.res.length>r.i)return;
  const ok=x.solved?1:0;r.res.push(ok);
  if(ok){r.combo++;const m=mult(r.combo);r.score+=m;if(r.combo===3||r.combo===6){comboPop(m);snd(m===3?'combo3':'combo2');}floatScore(m);
    if(TR().bumpToday)TR().bumpToday();}
  else{r.combo=0;r.errors++;}
  const s=$('hyScore');if(s)s.textContent=r.score;
  if(r.errors>=MAX_ERR){setTimeout(()=>{if(R===r)finish('out');},900);return;}
  setTimeout(()=>{if(R!==r||r.over)return;r.i++;next();},ok?(RM()?450:380):(RM()?1100:950));
}
function floatScore(m){
  const sc=$('scene');if(!sc)return;
  const el=document.createElement('div');el.className='hy-float up hy-pts';el.setAttribute('aria-hidden','true');el.textContent='+'+m;
  sc.appendChild(el);setTimeout(()=>el.remove(),900);
}
async function finish(why,quiet){
  const r=R;if(!r||r.over)return;
  r.over=true;clearInterval(r.iv);if(A)A.sfCancel();
  const sc=scoreOf(r.res),o=st();
  const prev=r.mode===3?o.b3:o.b5;
  last={mode:r.mode,why,res:r.res.slice(),score:sc.score,solved:sc.solved,errors:sc.errors,best:Math.max(prev,sc.score,r.best|0),record:sc.score>Math.max(prev,r.best|0)&&sc.score>0,
    rank:null,ev:r.ev,offline:r.offline,date:new Date()};
  if(!r.ev){if(r.mode===3)o.b3=Math.max(o.b3,sc.score);else o.b5=Math.max(o.b5,sc.score);save(o);}
  R=null;
  if(!quiet){view='end';showView();if(last.record)celebrate();}
  if(r.runId){
    try{const f=await api('POST','/api/hype/rush/finish',{run_id:r.runId,device:device(),results:r.res});
      if(last&&last.score===f.score){last.rank=f.rank;if(f.best!=null)last.best=Math.max(last.best,f.best);if(r.ev)last.record=f.record;}}
    catch(e){if(last)last.offline=true;}
    board=null;
    if(view==='end'&&!quiet)showView();
  }
}
function scoreOf(res){let s=0,c=0,n=0,e=0;res.forEach(ok=>{if(ok){c++;n++;s+=mult(c);}else{c=0;e++;}});return {score:s,solved:n,errors:e};}
function celebrate(){
  snd('record');
  if(RM())return;
  const el=document.createElement('div');el.className='hy-conf';el.setAttribute('aria-hidden','true');
  const cols=['#B23A2E','#D9A53A','#1F8A8A','#F0C766','#4E7A30'];
  el.innerHTML=[...Array(70)].map((_,i)=>`<i style="--x:${Math.round(Math.random()*100)}vw;--d:${(1.6+Math.random()*1.4).toFixed(2)}s;--r:${Math.round(Math.random()*720-360)}deg;--c:${cols[i%cols.length]};--w:${6+Math.round(Math.random()*6)}px;animation-delay:${(Math.random()*.4).toFixed(2)}s"></i>`).join('');
  document.body.appendChild(el);setTimeout(()=>el.remove(),3600);
}

/* ================= экраны ================= */
function showView(){if(!bridge())return;TR().show('rush',render);}
function render(){
  if(!bridge())return;
  const root=$('app');
  if(view==='loading')root.innerHTML=`<div class="pz-page hy-page"><p class="lead">${esc(tx().loading)}</p></div>`;
  else if(view==='end')renderEnd(root);
  else if(view==='event')renderEvent(root);
  else renderIntro(root);
}
function modeBtns(cur){
  const T=tx();
  return `<div class="hy-modes" role="radiogroup">${[3,5].map(m=>`<button type="button" class="hy-mode${m===cur?' on':''}" role="radio" aria-checked="${m===cur}" data-mode="${m}">${esc(T.min(m))}</button>`).join('')}</div>`;
}
function renderIntro(root){
  const T=tx(),o=st(),b=o.mode===3?o.b3:o.b5;
  root.innerHTML=`<div class="pz-page hy-page">
    <section class="pz-card hy-hero"><span class="v-eyebrow">${esc(T.tag)}</span><h1>${esc(T.title)}</h1><p>${esc(T.sub)}</p>
      ${modeBtns(o.mode)}
      <p class="hy-best" id="hyBest">${esc(b?T.best(b):T.noBest)}</p>
      ${msg?`<p class="msg pt-err" role="alert">${esc(msg)}</p>`:''}
      <div class="row pt-btns"><button type="button" class="pz-btn hy-go" id="hyGo">${esc(T.start)}</button><button type="button" class="pz-lnk" id="hyHome">${esc(T.toHome)} →</button></div></section>
    ${boardHTML(o.mode)}${nickHTML()}
  </div>`;
  root.querySelectorAll('[data-mode]').forEach(x=>x.onclick=()=>{const s=st();s.mode=+x.dataset.mode;save(s,false);board=null;render();});
  $('hyGo').onclick=()=>begin(st().mode);
  $('hyHome').onclick=()=>{msg='';TR().home();};
  wireBoard(root);loadBoard(o.mode);
}
function gridHTML(res){return `<div class="hy-grid" aria-hidden="true">${res.map(x=>`<i class="${x?'ok':'no'}"></i>`).join('')}</div>`;}
function renderEnd(root){
  const T=tx(),L=last;if(!L){view='intro';return renderIntro(root);}
  const why=L.why==='out'?T.out:L.why==='time'?T.timeUp:T.stopped;
  root.innerHTML=`<div class="pz-page hy-page hy-end">
    <section class="pz-card hy-res"><span class="v-eyebrow">${esc(T.title)} · ${esc(T.min(L.mode))}${L.ev&&E&&E.data?' · '+esc(E.data.event.title):''}</span>
      <p class="hy-why">${esc(why)}</p>
      <div class="hy-big"><span class="hy-fl" aria-hidden="true">🔥</span><b id="hyFinal">${L.score}</b></div>
      ${L.record?`<p class="hy-rec" id="hyRec">${esc(T.record)}</p>`:`<p class="hy-best">${esc(T.best(L.best))}</p>`}
      <p class="hy-line">${esc(T.solved(L.solved))} · ${esc(T.errs(L.errors))}</p>
      ${gridHTML(L.res)}
      ${L.rank?`<p class="hy-rank" id="hyRank">${esc(L.ev?T.evRank(L.rank):T.rank(L.rank))}</p>`:''}
      ${L.offline&&!L.ev?`<p class="pz-note">${esc(T.offline)}</p>`:''}
      <div class="row pt-btns"><button type="button" class="pz-btn hy-go" id="hyAgain">${esc(T.again)}</button>
        <button type="button" class="pz-btn pz-btn-s hy-sh" id="hyShare">${esc(T.share)}</button>
        <button type="button" class="pz-lnk" id="hyHome">${L.ev?esc(T.ev)+' →':esc(T.toHome)+' →'}</button></div>
      <div id="hyShareBox"></div></section>
    ${L.ev?'':boardHTML(L.mode)+nickHTML()}
  </div>`;
  $('hyAgain').onclick=()=>begin(L.mode,L.ev);
  $('hyShare').onclick=()=>share(L);
  $('hyHome').onclick=()=>{if(L.ev){view='event';loadEvent();showView();}else{view='intro';TR().home();}};
  if(!L.ev){wireBoard(root);loadBoard(L.mode);}
  const b=$('hyAgain');if(b)try{b.focus({preventScroll:true});}catch(e){}
}

/* ================= таблицы лидеров ================= */
function boardKind(){const w=who();return w.kind==='kid'?'group':w.kind==='kidlocal'?null:'week';}
async function loadBoard(mode){
  const k=boardKind();if(!k||boardBusy)return;
  if(board&&board.mode===mode&&board.kind===k&&Date.now()-board.at<20000)return;
  boardBusy=true;
  try{
    const q='scope='+k+'&mode='+mode+(kidQ()?'&'+kidQ():'');
    const r=await api('GET','/api/hype/board?'+q);
    board={kind:k,mode,rows:r.rows||[],me:r.me||null,at:Date.now()};
    if(who().kind==='adult'&&!meSrv)pull();
  }catch(e){board={kind:k,mode,rows:null,at:Date.now(),err:e.code};}
  finally{boardBusy=false;}
  const el=$('hyBoard');if(el)el.outerHTML=boardHTML(mode);
  const n=$('hyNick');if(n)n.outerHTML=nickHTML();
  const root=$('app');if(root)wireBoard(root);
}
function boardHTML(mode){
  const T=tx(),k=boardKind();
  if(!k)return '';
  const w=who(),title=k==='group'?(w.gtype==='family'?T.family:T.group):T.week;
  if(!board||board.mode!==mode||board.kind!==k)return `<section class="pz-card hy-board" id="hyBoard"><h2>${esc(title)}</h2><p class="pz-note">${esc(T.loading)}</p></section>`;
  if(!board.rows)return board.err==='NOT_AVAILABLE'?'<section id="hyBoard" hidden></section>':`<section class="pz-card hy-board" id="hyBoard"><h2>${esc(title)}</h2><p class="pz-note">${esc(errText({code:board.err}))}</p></section>`;
  const rows=board.rows.slice(0,10);
  return `<section class="pz-card hy-board" id="hyBoard" data-kind="${k}"><h2>${esc(title)} · ${esc(T.min(mode))}</h2>
    ${rows.length?`<ol class="hy-rows">${rows.map(r=>`<li class="${r.me?'me':''}"><span class="hy-rk">${r.rank}</span><span class="hy-nk">${esc(r.nick)}${r.me?` <small>(${esc(T.you)})</small>`:''}</span><b>${r.score}</b></li>`).join('')}</ol>`:`<p class="pz-note">${esc(T.empty)}</p>`}
    ${k==='group'?`<p class="pz-note">${esc(T.kidBoard)}</p>`:w.kind==='guest'?`<p class="pz-note">${esc(T.guestBoard)} <button type="button" class="v-link" id="hySignIn">${esc(T.signIn)}</button></p>`:''}</section>`;
}
/* ник и «скрыть меня» — только взрослый */
let nickEdit=false,nickMsg='';
function nickHTML(){
  const T=tx();if(who().kind!=='adult'||!meSrv)return '<div id="hyNick"></div>';
  const has=!!meSrv.nick,hid=meSrv.lb_hidden|0;
  if(hid===2)return `<section class="pz-card hy-nick" id="hyNick"><p class="pz-note">${esc(T.hiddenByAdmin)}</p></section>`;
  if(has&&!nickEdit)return `<section class="pz-card hy-nick" id="hyNick"><div class="hm-row"><span>${esc(T.nickT)}: <b id="hyNickV">${esc(meSrv.nick)}</b></span><button type="button" class="v-link" id="hyNickEd">${esc(T.change)}</button></div>
    <label class="hy-chk"><input type="checkbox" id="hyHide"${hid?' checked':''}> ${esc(T.hideMe)}</label></section>`;
  return `<section class="pz-card hy-nick" id="hyNick"><h2>${esc(has?T.nickT:T.joinBoard)}</h2>${has?'':`<p class="pz-note">${esc(T.joinSub)}</p>`}
    <form class="hy-nf" id="hyNickF"><input id="hyNickI" maxlength="20" autocomplete="off" spellcheck="false" aria-label="${esc(T.nickT)}" value="${esc(meSrv.nick||meSrv.suggest||'')}"><button type="submit" class="pz-btn pz-btn-s">${esc(T.save)}</button></form>
    <p class="pz-note">${esc(T.nickHint)}</p>${nickMsg?`<p class="msg pt-err" role="alert">${esc(nickMsg)}</p>`:''}</section>`;
}
function wireBoard(root){
  const si=root.querySelector('#hySignIn');if(si)si.onclick=()=>{if(window.TBAuth&&TBAuth.openAccount)TBAuth.openAccount();};
  const ed=root.querySelector('#hyNickEd');if(ed)ed.onclick=()=>{nickEdit=true;nickMsg='';const n=$('hyNick');if(n){n.outerHTML=nickHTML();wireBoard($('app'));}};
  const hd=root.querySelector('#hyHide');if(hd)hd.onchange=async()=>{try{meSrv=await api('PUT','/api/hype/me',{lb_hidden:hd.checked});board=null;loadBoard(st().mode);}catch(e){hd.checked=!hd.checked;}};
  const f=root.querySelector('#hyNickF');if(f)f.onsubmit=async ev=>{ev.preventDefault();
    try{meSrv=await api('PUT','/api/hype/me',{nick:$('hyNickI').value.trim()});nickEdit=false;nickMsg='';board=null;}catch(e){nickMsg=errText(e);}
    const n=$('hyNick');if(n){n.outerHTML=nickHTML();wireBoard($('app'));}if(!nickMsg)loadBoard(last&&view==='end'?last.mode:st().mode);};
}

/* ================= «Бөлісу»: карточка 1080×1350 ================= */
async function cardBlob(L){
  const T=tx(),c=document.createElement('canvas');c.width=1080;c.height=1350;const g=c.getContext('2d');
  try{if(document.fonts&&document.fonts.load)await Promise.all(['800 120px Inter','600 40px Inter'].map(f=>document.fonts.load(f,'ЖЫЛДАМ 0123')));}catch(e){}
  const F=(w,s)=>`${w} ${s}px Inter, system-ui, sans-serif`;
  const bg=g.createLinearGradient(0,0,0,1350);bg.addColorStop(0,'#1F1A2E');bg.addColorStop(1,'#3A1E22');g.fillStyle=bg;g.fillRect(0,0,1080,1350);
  /* орнамент-рамка */
  g.strokeStyle='#D9A53A';g.lineWidth=6;g.strokeRect(48,48,984,1254);g.lineWidth=2;g.strokeRect(66,66,948,1218);
  for(let x=96;x<=984;x+=48){g.fillStyle='#D9A53A';g.beginPath();g.moveTo(x,57);g.lineTo(x+7,57+0);g.lineTo(x,64);g.lineTo(x-7,57);g.closePath();g.fill();}
  g.textAlign='center';g.fillStyle='#F0C766';g.font=F(700,44);g.fillText('ТАЙБУРЫЛ',540,170);
  g.fillStyle='#FBF3E0';g.font=F(800,120);g.fillText(T.card.title,540,320);
  g.fillStyle='#E9DCC2';g.font=F(600,44);g.fillText(T.card.mode(L.mode),540,390);
  /* пламя (рисуем, а не эмодзи — одинаково на всех устройствах) */
  g.font=F(800,220);const sw=g.measureText(String(L.score)).width,fw=150,gapx=24,x0=540-(fw+gapx+sw)/2;
  g.save();g.translate(x0+fw/2,560);g.scale(8,8);g.translate(-12,-12);
  g.fillStyle='#E8742A';g.fill(new Path2D('M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z'));
  g.fillStyle='#F0C766';g.fill(new Path2D('M12 22a3 3 0 0 1-3-3c0-2 2-3 3-5 1 2 3 3 3 5a3 3 0 0 1-3 3z'));g.restore();
  g.textAlign='left';g.fillStyle='#FFFFFF';g.font=F(800,220);g.fillText(String(L.score),x0+fw+gapx,640);
  g.textAlign='center';
  if(L.record){g.fillStyle='#B23A2E';const w=420;g.beginPath();g.roundRect?g.roundRect(540-w/2,690,w,72,36):g.rect(540-w/2,690,w,72);g.fill();g.fillStyle='#FBF3E0';g.font=F(800,38);g.fillText(T.card.rec,540,740);}
  g.fillStyle='#E9DCC2';g.font=F(600,44);g.fillText(T.card.line(L.solved,L.errors),540,840);
  /* сетка ответов, как в Wordle */
  const res=L.res.slice(0,60),per=res.length>36?15:12,gap=10,rows=Math.max(1,Math.ceil(res.length/per)),sz=Math.min(56,Math.floor(230/rows)-gap);
  res.forEach((ok,i)=>{const row=Math.floor(i/per),col=i%per,n=Math.min(per,res.length-row*per),x0=540-(n*sz+(n-1)*gap)/2;
    g.fillStyle=ok?'#3FA36B':'#C0473B';const x=x0+col*(sz+gap),y=900+row*(sz+gap);
    if(g.roundRect){g.beginPath();g.roundRect(x,y,sz,sz,10);g.fill();}else g.fillRect(x,y,sz,sz);});
  const d=L.date||new Date();
  g.fillStyle='#BFAF92';g.font=F(600,36);g.fillText(`${pad(d.getDate())}.${pad(d.getMonth()+1)}.${d.getFullYear()}`,540,900+rows*(sz+gap)+60);
  g.fillStyle='#F0C766';g.font=F(700,46);g.fillText('taiburyl.com',540,1230);
  return new Promise(res=>c.toBlob(b=>res(b),'image/png'));
}
const count=how=>{fetch('/api/hype/share',{method:'POST',credentials:'omit',headers:{'content-type':'application/json'},body:JSON.stringify({how})}).catch(()=>{});};
async function share(L){
  const T=tx(),text=T.shareText(L.score),box=$('hyShareBox');
  count('button');
  let blob=null;try{blob=await cardBlob(L);}catch(e){}
  const file=blob&&typeof File==='function'?new File([blob],`taiburyl-zhyldam-${L.score}.png`,{type:'image/png'}):null;
  try{
    if(file&&navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],text});count('share');return;}
    if(!file&&navigator.share){await navigator.share({text});count('share');return;}
  }catch(e){if(e&&e.name==='AbortError')return;}
  /* фолбэк: скачать картинку и скопировать текст */
  if(!box)return;
  const url=blob?URL.createObjectURL(blob):'';
  /* превью — data: (CSP img-src не пускает blob:), скачивание — blob: */
  const prev=blob?await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.onerror=()=>r('');fr.readAsDataURL(blob);}):'';
  box.innerHTML=`<div class="hy-shbox">${url?`${prev?`<img src="${prev}" alt="" width="216" height="270">`:''}<a class="pz-btn pz-btn-s" id="hyDl" href="${url}" download="taiburyl-zhyldam-${L.score}.png">${esc(T.download)}</a>`:''}
    <button type="button" class="pz-btn pz-btn-s" id="hyCopy">${esc(T.copy)}</button><code id="hyShText">${esc(text)}</code></div>`;
  const dl=$('hyDl');if(dl)dl.onclick=()=>count('download');
  $('hyCopy').onclick=async()=>{let ok=false;try{await navigator.clipboard.writeText(text);ok=true;}catch(e){}
    if(!ok){try{const ta=document.createElement('textarea');ta.value=text;ta.style.cssText='position:fixed;left:-9999px';document.body.appendChild(ta);ta.select();ok=document.execCommand('copy');ta.remove();}catch(e){}}
    count('copy');$('hyCopy').textContent=ok?T.copied:T.copy;};
}

/* ================= челлендж /c/<slug> ================= */
async function loadEvent(){
  if(!E)return;
  const slug=E.slug;
  try{const r=await api('GET','/api/hype/event/'+encodeURIComponent(slug),undefined,{device:1});if(!E||E.slug!==slug)return;E.data=r;E.err=null;}
  catch(e){if(!E||E.slug!==slug)return;E.err=e.code;}
  if(view==='event'&&A&&TR().screen&&TR().screen()==='rush')render();
}
function renderEvent(root){
  const T=tx();
  if(!E||(!E.data&&!E.err)){root.innerHTML=`<div class="pz-page hy-page"><p class="lead">${esc(T.loading)}</p></div>`;return;}
  if(!E.data){root.innerHTML=`<div class="pz-page hy-page"><section class="pz-card"><p class="msg pt-err">${esc(E.err==='NOT_FOUND'?T.evOver:errText({code:E.err}))}</p>
    <div class="row pt-btns"><button type="button" class="pz-btn" id="hyHome">${esc(T.toHome)}</button></div></section></div>`;$('hyHome').onclick=()=>{E=null;TR().home();};return;}
  const d=E.data,ev=d.event,me=d.me;
  const when=ev.state==='soon'?T.evSoon(fmtDT(ev.starts_at)):ev.state==='over'?T.evOver:T.evLive(fmtDT(ev.ends_at));
  const join=ev.state!=='over'&&!me?`<form class="hy-join" id="hyJoin"><label>${esc(T.evNick)}<input id="hyJN" maxlength="20" autocomplete="off" spellcheck="false" value="${esc(E.nick||d.suggest||'')}"></label>
      <p class="pz-note">${esc(T.evNickHint)}</p>
      <label class="hy-chk"><input type="checkbox" id="hyJA"${E.adult?' checked':''}> ${esc(T.evAdult)}</label>
      ${msg?`<p class="msg pt-err" role="alert">${esc(msg)}</p>`:''}
      <button type="submit" class="pz-btn hy-go">${esc(T.evJoin)}</button></form>`:'';
  const go=ev.state==='live'&&me?`<p class="hy-you" id="hyEvMe">${esc(T.evYou(me.nick,me.best,me.rank))}</p>${msg?`<p class="msg pt-err" role="alert">${esc(msg)}</p>`:''}<div class="row pt-btns"><button type="button" class="pz-btn hy-go" id="hyEvGo">${esc(me.best?T.again:T.start)}</button></div>`:me?`<p class="hy-you">${esc(T.evYou(me.nick,me.best,me.rank))}</p>`:'';
  root.innerHTML=`<div class="pz-page hy-page hy-ev">
    <section class="pz-card hy-hero"><span class="v-eyebrow">${esc(T.ev)} · ${esc(T.title)}</span><h1 id="hyEvT">${esc(ev.title)}</h1>
      <p>${esc(when)} · ${esc(T.evMode(ev.mode))} · ${esc(T.evPlayers(d.counts.players|0))}</p>${join}${go}</section>
    <section class="pz-card hy-board" id="hyEvBoard"><h2>${esc(T.evTop)}</h2>
      ${d.board.length?`<ol class="hy-rows">${d.board.map(r=>`<li class="${me&&r.nick===me.nick?'me':''}"><span class="hy-rk">${r.rank}</span><span class="hy-nk">${esc(r.nick)}</span><b>${r.score}</b></li>`).join('')}</ol>`:`<p class="pz-note">${esc(T.evEmpty)}</p>`}</section>
  </div>`;
  const f=$('hyJoin');if(f)f.onsubmit=async e=>{e.preventDefault();E.nick=$('hyJN').value.trim();E.adult=$('hyJA').checked;msg='';
    if(!E.adult){msg=T.err.ADULT_REQUIRED;render();return;}
    try{await api('POST','/api/hype/event/'+encodeURIComponent(E.slug),{device:device(),nick:E.nick,adult:true});await loadEvent();}catch(er){msg=errText(er);render();}};
  const g=$('hyEvGo');if(g)g.onclick=()=>{msg='';begin(ev.mode,E.slug);};
  clearInterval(evTimer);evTimer=setInterval(()=>{if(!E||view!=='event'||!A||A.view()!=='ptrain'||TR().screen()!=='rush'){clearInterval(evTimer);return;}loadEvent();},15000);
}
function openEvent(slug){bridge();E={slug:String(slug).toLowerCase(),data:null,err:null,nick:'',adult:false};msg='';view='event';showView();loadEvent();}

/* ================= главная трека: Жылдам, задача дня, кольцо цели, рейтинг ================= */
function on(){return !!bridge();}
function goal(){return st().goal;}
function ring(n,m){
  const r=34,C=2*Math.PI*r,k=Math.min(1,m?n/m:0);
  return `<svg class="hy-ring" viewBox="0 0 84 84" role="img" aria-label="${esc(tx().goalN(Math.min(n,m),m))}"><circle cx="42" cy="42" r="${r}" class="bg"/><circle cx="42" cy="42" r="${r}" class="fg${k>=1?' full':''}" stroke-dasharray="${(C*k).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 42 42)"/>
    <text x="42" y="47" text-anchor="middle">${Math.min(n,m)}/${m}</text></svg>`;
}
function goalHTML(n){
  const T=tx(),o=st(),s=streakInfo(),fw=frz(),used=fw===mondayStr();
  return `<section class="v-card hm-goal hy-goal" aria-labelledby="hmGoalT"><div class="hy-gr">${ring(n,o.goal)}
    <div class="hy-gt"><h2 id="hmGoalT">${esc(T.goalT)}</h2><p class="hm-gn">${esc(n>=o.goal?T.goalDone:T.goalN(Math.min(n,o.goal),o.goal))}</p>
      <p class="hy-st"><span class="hy-fl" aria-hidden="true">🔥</span> ${esc(s.n?T.streak(s.n):T.streak0)}</p>
      <p class="pz-note hy-frz" title="${esc(used?T.frzUsed:T.frzOk)}">❄ ${esc(used?T.frzUsed:T.frzOk)}</p>
      <label class="hy-gsel">${esc(T.goalSet)}: <select id="hyGoal">${GOALS.map(g=>`<option value="${g}"${g===o.goal?' selected':''}>${esc(T.goalPer(g))}</option>`).join('')}</select></label></div></div></section>`;
}
function spark(pts){
  const days=Object.keys(pts).sort().slice(-30);if(days.length<2)return '';
  const vs=days.map(d=>pts[d]),lo=Math.min(...vs)-20,hi=Math.max(...vs)+20,W=260,H=64;
  const xy=vs.map((v,i)=>[(i*W/(vs.length-1)).toFixed(1),(H-(v-lo)*H/(hi-lo)).toFixed(1)]);
  return `<svg class="hy-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(tx().ratingAria)}: ${vs[0]} → ${vs[vs.length-1]}"><polyline points="${xy.map(p=>p.join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
}
function homeHTML(){
  const T=tx(),o=st(),b=Math.max(o.b3,o.b5);
  const rush=`<section class="v-card hy-tile" aria-labelledby="hyTT"><div><span class="v-eyebrow">${esc(T.tag)}</span><h2 id="hyTT">⚡ ${esc(T.title)}</h2>
      <p class="v-muted">${esc(T.min(3))} · ${esc(b?T.best(b):T.noBest)}</p></div><button type="button" class="v-btn v-btn--primary" data-hy="rush">${esc(T.play)}</button></section>`;
  let dl='';
  if(daily&&daily.id){
    const my=o.daily&&o.daily.day===daily.day?o.daily:null;
    dl=`<section class="v-card hy-daily" aria-labelledby="hyDT"><div><span class="v-eyebrow">${esc(T.dailySub)}</span><h2 id="hyDT">${esc(T.daily)}</h2>
      ${my?`<p class="v-muted" id="hyDRes">${esc(dLine(my))}</p>`:
        `<p class="v-muted">${daily.n?esc(T.dailyN(daily.n)):''}</p>`}</div>
      ${my?`<span class="v-muted hy-dnew">${esc(T.dailyNew)}</span>`:`<button type="button" class="v-btn" data-hy="daily">${esc(T.solve)}</button>`}</section>`;
  }else loadDaily();
  let rt='';
  if(!kid()){
    const r=o.n?o.r:null,days=Object.keys(o.pts).sort(),wk=days.filter(d=>dnum(dayStr())-dnum(d)<=7),d7=wk.length&&r!=null?r-o.pts[wk[0]]:0;
    rt=`<section class="v-card hy-rt" aria-labelledby="hyRT"><div class="hm-row"><h2 id="hyRT">${esc(T.rating)}</h2>${r!=null?`<b class="hy-rv" id="hyRV">${r}</b>`:''}</div>
      ${r!=null?`${d7?`<p class="pz-delta ${d7>0?'up':'down'}">${esc(T.ratingWeek((d7>0?'+':'−')+Math.abs(d7)))}</p>`:''}${spark(o.pts)}`:`<p class="v-muted">${esc(T.ratingNone)}</p>`}</section>`;
  }
  return `<div class="hy-home">${rush}${dl}${rt}</div>`;
}
/* итог задачи дня: «шешкендер N%» и «сіз X%-дан жылдамсыз»; первому — без процентов; детям — без сравнений */
function dLine(my){const T=tx(),parts=[my.solved?T.dailyOk:T.dailyNo];
  if(my.n!=null&&my.n<=1){if(my.solved&&!kid())parts.push(T.dFirst);}
  else{if(my.pct!=null&&!kid())parts.push(T.dailyPct(my.pct));if(my.solved&&my.faster>0&&!kid())parts.push(T.faster(my.faster));}
  return parts.join(' · ');}
async function loadDaily(){
  if(dailyBusy||daily)return;dailyBusy=true;
  try{const r=await fetch('/api/hype/daily',{credentials:'omit'});if(r.ok)daily=await r.json();}catch(e){}
  dailyBusy=false;if(daily)refresh();
}
function openDaily(){
  if(!daily)return;
  loadPool().then(()=>{
    const p=pool.get(daily.id);if(!p)return;
    const t0=Date.now(),d=daily;
    TR().replaceTest([p.slice(0,4)],{test:true,title:tx().daily,theme:p[4],nav:'home',store:{get:()=>0,set(){}},nextText:tx().toHome,
      onResult(x){const o=st();if(o.daily&&o.daily.day===d.day)return;o.daily={day:d.day,solved:!!x.solved,ms:Date.now()-t0,pct:null,faster:null};save(o,false);
        api('POST','/api/hype/daily',{device:device(),solved:!!x.solved,ms:Math.min(3600000,Date.now()-t0)}).then(r=>{const s=st();if(s.daily&&s.daily.day===d.day){s.daily.pct=r.solved_pct;s.daily.faster=r.faster_pct;s.daily.n=r.n;save(s,false);}
          const m=$('msg');if(m)m.textContent=dLine({solved:!!x.solved,pct:r.solved_pct,faster:r.faster_pct,n:r.n});}).catch(()=>{});},
      next(){TR().home();}});
  },()=>{});
}
function wire(e){
  const b=e.target.closest('[data-hy]');
  if(b){if(b.dataset.hy==='rush')open();else if(b.dataset.hy==='daily')openDaily();return true;}
  const g=e.target.closest('#hyGoal');
  if(g){if(!g.dataset.w){g.dataset.w='1';g.onchange=()=>{const o=st();o.goal=+g.value;save(o);refresh();};}return true;}
  return false;
}
function refresh(){if(A&&A.view()==='ptrain'&&TR().screen&&TR().screen()==='home')TR().refresh();}
function open(){bridge();if(R&&!R.over)return;view='intro';msg='';showView();}

function init(){
  if(!bridge())return;
  A.RELOAD.push(()=>{combo=0;board=null;meSrv=null;setTimeout(pull,0);});
  setTimeout(pull,1500);
}
window.TBHype={init,on,goal,goalHTML,homeHTML,wire,result,rating,open,openEvent,openDaily,autoNext:()=>st().auto,render,
  debug:()=>R?{i:R.i,ids:R.ids&&R.ids.length,res:R.res.slice(),score:R.score,errors:R.errors,combo:R.combo,left:left(),run:R.runId,offline:R.offline,cur:R.ids&&R.ids[R.i]}:{view,last:last&&{score:last.score,record:last.record,rank:last.rank,res:last.res}},
  cardBlob:L=>cardBlob(L||last),scoreOf,state:()=>st()};
})();
