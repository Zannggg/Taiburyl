/* Тайбурыл: группы и семьи по ключу, без аккаунта и без персональных данных.
   Мұғалім/ата-ана создаёт группу/семью (только название), получает ключ и код для детей. Кабинет, режим класса, вход детей по коду.
   Запросы только на свой /api (CSP: connect-src 'self'). Гость без группы/семьи не делает ни одного запроса к /api.
   Подключается ДО app.js; app.js вызывает TBSpace.init(мост). Хранится на устройстве: ключ взрослого (tb-space-key), вход устройства по коду (tb-dev). */
(function(){
'use strict';

const AVATARS=['tulpar','samuryk','burkit','at','tura','uazir','pil','patsha'];
const KEY_K='tb-space-key',META_K='tb-space-meta',DEV_K='tb-dev',DEV_CH='tb-dev-child';
const PROG_KEYS=['tb-prog','tb-aprog','tb-kor','tb-leg','tb-pz','tb-ald','tb-aul','tb-pt'];
const WA_BASE='https://wa.me/';

/* ================= тексты (kz / ru) ================= */
const TX={
kz:{
  menuTeacher:'Мұғалімдерге',menuParent:'Ата-аналарға',menuJoin:'Кодпен кіру',
  createGroup:'Жаңа топ құру',createFamily:'Отбасы құру',byKey:'Кілтпен кіру',
  back:'Артқа',cancel:'Бас тарту',save:'Сақтау',add:'Қосу',del:'Өшіру',loading:'Жүктелуде…',close:'Жабу',
  nameGroup:'Топ атауы',nameFamily:'Отбасы атауы',
  nameHintG:'Тек атауы: мысалы, «Шахмат клубы, 3-сынып». Мұғалімнің аты-жөні керек емес',
  nameHintF:'Тек атауы: мысалы, «Біздің отбасы». Аты-жөні керек емес',
  create:'Құру',
  saveTitle:'Кілтіңізді сақтаңыз',saveWarn:'Кілтті қалпына келтіру мүмкін емес. Сақтап қойыңыз: онсыз кабинетке қайта кіре алмайсыз',
  keyG:'Топ кілті',keyF:'Отбасы кілті',kidsCode:'Балаларға арналған код',
  copy:'Көшіру',copied:'Көшірілді',wa:'WhatsApp-қа жіберу',waTextG:'Тайбурыл, топ кілті:',waTextF:'Тайбурыл, отбасы кілті:',
  print:'Басып шығару',printHow:'Балалар кодты taiburyl.com сайтында енгізеді: Баптаулар → Кодпен кіру',printSecret:'Кілтті балаларға көрсетпеңіз',
  saved:'Сақтадым',next:'Әрі қарай',
  keyLabel:'Кілт',keyGo:'Кіру',keyBad:'Мұндай кілт табылмады. Тексеріп, қайта енгізіңіз',
  logout:'Шығу',logoutAsk:'Шықпас бұрын кілттің сақталғанына көз жеткізіңіз. Онсыз қайта кіру мүмкін емес',
  titleG:'Мұғалім кабинеті',titleF:'Отбасы кабинеті',rename:'Атауын өзгерту',
  code:'Балаларға арналған код',codeHint:'Балалар осы кодпен кіреді: «Кодпен кіру» → код → өз аты. Кодты тек өз тобыңыздың балаларына беріңіз.',
  accGroup:'Бұл топ сіздің аккаунтыңызда. Сіз аккаунт арқылы кіресіз, кілт керек емес.',linkT:'Аккаунтқа байланыстыру',
  linkLead:'Байланыстырсаңыз, топқа аккаунт арқылы кіресіз, кілтті сақтаудың қажеті болмайды.',linkLeadF:'Байланыстырсаңыз, отбасы кабинетіне аккаунт арқылы кіресіз, кілтті сақтаудың қажеті болмайды.',
  linkGo:'Аккаунтпен кіріп, байланыстыру',linkDone:'Аккаунтқа байланыстырылды',accNoKey:'кілт керек емес',createNoAcc:'Тіркелусіз құру (кілтпен)',copyParents:'Ата-аналарға мәтінді көшіру',
  parentText:c=>`Сәлеметсіз бе! Балалар «Тайбурылда» шахмат үйренеді. Үйде ойнау үшін: taiburyl.com → Баптаулар → «Кодпен кіру» → код: ${c}. Бала өз лақап атын таңдап, тоқтаған жерінен жалғастырады.`,
  newCode:'Жаңа код',newCodeAsk:'Жаңа код берейік пе? Ескі код жұмыс істемейді. Жаңа кодты балаларға беріңіз.',
  kids:'Балалар',nickHint:'Лақап ат жазыңыз. Тегі мен толық атын жазбаңыз.',nick:'Лақап ат (20 таңбаға дейін)',avatar:'Сурет',addKid:'Бала қосу',nickPick:'Тізімнен лақап ат таңдаңыз. Баланың нақты аты сақталмайды.',
  kidsLimitG:'Топта 40 баладан артық болмайды',kidsLimitF:'Отбасында 10 баладан артық болмайды',noKids:'Әзірге бала жоқ. Біріншісін қосыңыз.',
  rename1:'Атын өзгерту',auls:n=>`Ауыл: ${n}/12`,stars:n=>`Жұлдыз: ${n}`,last:d=>`Соңғы кіру: ${d}`,never:'Әлі кірмеген',
  trackQ:'Топ кімдерге арналған?',trackTales:'Бастаушылар (ертегілер)',trackPuzzles:'Ойыншылар (есептер)',trackHint:'Кейін кабинетте өзгертуге болады',
  hwTitle:'Тапсырма',hwNew:'Тапсырма беру',hwTheme:'Тақырып',hwLevel:'Деңгей',hwCount:'Есеп саны',hwDue:'Мерзімі',hwGive:'Беру',hwDueTo:d=>`${d} дейін`,
  hwCard:(th,n)=>`${th}, ${n}-деңгей`,hwContinue:'Жалғастыру',hwKidDone:'Тапсырма орындалды!',hwLate:'Мерзімі өтті',hwNone:'Әзірге тапсырма жоқ',
  hwActive:'Ағымдағы тапсырмалар',hwPast:'Өткен тапсырмалар',hwDel:'Тапсырманы өшіру',hwDelAsk:'Тапсырма мен оның нәтижелері өшіріледі',
  hwColSolved:'Шешілді',hwColErrors:'Қате',hwColHints:'Көмек',hwNotStarted:'Әлі бастаған жоқ',hwWeak:'Әлсіз тақырыптар',tsCol:'Деңгей',tsNone:'Тест өтпеген',tsLast:d=>`Соңғы тест: ${d}`,tsWeak:t=>`Әлсіз: ${t}`,tsHist:'Тесттер тарихы',
  tsRow:(d,n)=>`${d} · деңгей ${n}`,weakHw:'Топтың әлсіз тақырыптары бойынша тапсырма беру',weakHwAsk:(t,n,d)=>`Топтың әлсіз тақырыптары: ${t}. Әр тақырыптан ${n} есеп, мерзімі ${d}. Береміз бе?`,
  weakHwDone:'Тапсырма берілді',weakHwNone:'Әлсіз тақырыпты анықтау үшін балалар тест өтуі керек',hwAcc:p=>`Дәлдік: ${p}%`,hwWeakNone:'Дерек әзірге аз',
  cmPickTheme:'Қай тақырыптан бастаймыз?',
  classAuls:'Сынып режимінде өтілген ауылдар',classNone:'Әзірге жоқ',classBtn:'Сынып режимі',
  delGroup:'Топты өшіру',delFamily:'Отбасын өшіру',
  delAskG:'Топ, балалар және олардың прогресі біржола жойылады.',delAskF:'Отбасы, балалар және олардың прогресі біржола жойылады.',
  sure:'Сенімдісіз бе?',delSureG:n=>`«${n}» тобы және оның барлық прогресі өшіріледі. Мұны қайтару мүмкін емес.`,delSureF:'Отбасы кабинеті және балалардың прогресі өшіріледі. Мұны қайтару мүмкін емес.',delYes:'Иә, өшіру',
  delKidAsk:n=>`«${n}» баласын өшіру керек пе? Профиль мен прогресс өшіріледі.`,
  cmPick:'Қай ауылдан бастаймыз?',cmStart:'Бастау',cmFull:'Толық экран',cmExit:'Шығу',cmFinish:'Аяқтау',cmBack:'Артқа',cmNext:'Келесі',
  cmStar:'Кім шешті? Жұлдызша беріңіз',cmSkip:'Өткізу',cmCheers:'Жарайсыңдар!',cmProg:n=>`Сынып: ${n}/12 ауыл өтілді`,cmAgain:'Келесі ауыл',cmToCab:'Кабинетке',
  joinT:'Кодпен кіру',joinLead:'Мұғалім немесе ата-ана берген кодты енгізіңіз. Бір рет жеткілікті, құрылғы есте сақтайды',
  joinCode:'Код (6 таңба)',joinGo:'Кіру',joinBad:'Мұндай код табылмады. Тексеріп, қайта енгізіңіз',
  who:'Кім ойнайды?',other:'Басқа бала',
  leaveG:'Топтан шығу',leaveF:'Отбасынан шығу',noKidsDev:'Мұнда әзірге бала жоқ. Мұғалімнен немесе ата-анадан қосуын сұраңыз',
  trT:'Қонақтың прогресін көшірейік пе?',trD:(n,k)=>`Бұл құрылғыда бұрыннан прогресс бар (орындалғаны: ${n}). Оны «${k}» баласына көшірейік пе? Құрылғыдағы қонақ прогресі қала береді`,
  trYes:'Көшіру',trNo:'Қазір емес',
  err:{
    INVALID_GROUP_NAME:'Атау 1 мен 40 таңба аралығында болуы керек.',INVALID_NICKNAME:'Лақап ат 1 мен 20 таңба аралығында болуы керек.',INVALID_AVATAR:'Тізімнен суретті таңдаңыз.',
    BAD_REQUEST:'Деректерді өңдеу мүмкін болмады. Бетті жаңартып, қайта байқап көріңіз.',NOT_FOUND:'Табылмады. Мүмкін, ол бұрын өшірілген. Бетті жаңартыңыз.',
    TEACHER_ONLY:'Бұл тек мұғалімге қолжетімді.',PARENT_ONLY:'Бұл тек ата-анаға қолжетімді.',GROUP_TAKEN:'Бұл топ басқа аккаунтқа байланыстырылған.',
    KEY_INVALID:'Мұндай кілт табылмады. Тексеріп, қайта енгізіңіз',GROUP_CODE_INVALID:'Мұндай код табылмады. Тексеріп, қайта енгізіңіз',
    GROUP_TOKEN_INVALID:'Код бойынша кіру аяқталды. Кодты қайта енгізіңіз.',CREATE_LIMIT:'Бүгін тым көп құрылды. Ертең қайталаңыз.',
    RATE_LIMITED:x=>`Әрекет тым көп. Шамамен ${Math.max(1,Math.ceil((x.retry_after||60)/60))} мин. күтіп, қайталаңыз.`,
    HW_LIMIT:'Бір мезгілде 5 тапсырмадан артық беруге болмайды',PROGRESS_LIMIT:'Сақталған прогресс шегіне жетті.',INTERNAL:'Серверде ақау болды. Сәл кейін қайталап көріңіз.',NETWORK:'Интернетпен байланыс жоқ. Қосылымды тексеріп, қайталаңыз.'
  },
  avatars:{tulpar:'Тұлпар',samuryk:'Самұрық',burkit:'Бүркіт',at:'Ат',tura:'Тура',uazir:'Уәзір',pil:'Піл',patsha:'Патша'}
},
ru:{
  menuTeacher:'Для учителей',menuParent:'Родителям',menuJoin:'Вход по коду',
  createGroup:'Создать группу',createFamily:'Создать семью',byKey:'Войти по ключу',
  back:'Назад',cancel:'Отмена',save:'Сохранить',add:'Добавить',del:'Удалить',loading:'Загрузка…',close:'Закрыть',
  nameGroup:'Название группы',nameFamily:'Название семьи',
  nameHintG:'Только название, например «Шахматный клуб, 3 класс». Имя и фамилия не нужны',
  nameHintF:'Только название, например «Наша семья». Имя и фамилия не нужны',
  create:'Создать',
  saveTitle:'Сохраните ключ',saveWarn:'Ключ нельзя восстановить. Сохраните его: без него в кабинет не войти',
  keyG:'Ключ группы',keyF:'Ключ семьи',kidsCode:'Код для детей',
  copy:'Скопировать',copied:'Скопировано',wa:'Отправить в WhatsApp',waTextG:'Тайбурыл, ключ группы:',waTextF:'Тайбурыл, ключ семьи:',
  print:'Распечатать',printHow:'Дети вводят код на taiburyl.com: Настройки → Вход по коду',printSecret:'Не показывайте ключ детям',
  saved:'Я сохранил(а)',next:'Дальше',
  keyLabel:'Ключ',keyGo:'Войти',keyBad:'Такой ключ не найден. Проверьте и введите снова',
  logout:'Выйти',logoutAsk:'Перед выходом убедитесь, что ключ сохранён. Без него войти снова нельзя',
  titleG:'Кабинет учителя',titleF:'Кабинет семьи',rename:'Изменить название',
  code:'Код для детей',codeHint:'Дети входят по этому коду: «Вход по коду» → код → своё имя. Давайте код только детям своей группы.',
  accGroup:'Эта группа в вашем аккаунте. Вы входите через аккаунт, ключ не нужен.',linkT:'Привязать к аккаунту',
  linkLead:'После привязки вы входите через аккаунт, хранить ключ больше не нужно.',linkLeadF:'После привязки вы входите в кабинет семьи через аккаунт, хранить ключ больше не нужно.',
  linkGo:'Войти и привязать',linkDone:'Привязано к аккаунту',accNoKey:'ключ не нужен',createNoAcc:'Создать без регистрации (с ключом)',copyParents:'Скопировать текст для родителей',
  parentText:c=>`Здравствуйте! Дети занимаются шахматами в «Тайбурыле». Чтобы играть дома: taiburyl.com → Настройки → «Вход по коду» → код: ${c}. Ребёнок выберет своё прозвище и продолжит с того места, где остановился.`,
  newCode:'Новый код',newCodeAsk:'Выдать новый код? Старый перестанет работать. Дайте новый код детям.',
  kids:'Дети',nickHint:'Только прозвище, без фамилии и полного имени.',nick:'Прозвище (до 20 символов)',avatar:'Картинка',addKid:'Добавить ребёнка',nickPick:'Выберите ник из списка. Настоящее имя не сохраняется.',
  kidsLimitG:'В группе не больше 40 детей',kidsLimitF:'В семье не больше 10 детей',noKids:'Пока нет детей. Добавьте первого.',
  rename1:'Переименовать',auls:n=>`Аулов: ${n}/12`,stars:n=>`Звёзд: ${n}`,last:d=>`Последний вход: ${d}`,never:'Ещё не заходил(а)',
  trackQ:'Для кого группа?',trackTales:'Начинающие (сказки)',trackPuzzles:'Играющие (задачи)',trackHint:'Позже можно изменить в кабинете',
  hwTitle:'Задание',hwNew:'Задать задание',hwTheme:'Тема',hwLevel:'Уровень',hwCount:'Количество задач',hwDue:'Срок',hwGive:'Задать',hwDueTo:d=>`до ${d}`,
  hwCard:(th,n)=>`${th}, уровень ${n}`,hwContinue:'Продолжить',hwKidDone:'Задание выполнено!',hwLate:'Срок прошёл',hwNone:'Заданий пока нет',
  hwActive:'Текущие задания',hwPast:'Прошлые задания',hwDel:'Удалить задание',hwDelAsk:'Задание и его результаты будут удалены',
  hwColSolved:'Решено',hwColErrors:'Ошибки',hwColHints:'Подсказки',hwNotStarted:'Ещё не начато',hwWeak:'Слабые темы',tsCol:'Уровень',tsNone:'Тест не проходил',tsLast:d=>`Последний тест: ${d}`,tsWeak:t=>`Слабые: ${t}`,tsHist:'История тестов',
  tsRow:(d,n)=>`${d} · уровень ${n}`,weakHw:'Задать домашку по слабым темам группы',weakHwAsk:(t,n,d)=>`Слабые темы группы: ${t}. По ${n} задач на тему, срок ${d}. Задать?`,
  weakHwDone:'Домашка задана',weakHwNone:'Чтобы найти слабые темы, детям нужно пройти тест',hwAcc:p=>`Точность: ${p}%`,hwWeakNone:'Данных пока мало',
  cmPickTheme:'С какой темы начнём?',
  classAuls:'Аулы, пройденные в режиме класса',classNone:'Пока нет',classBtn:'Режим класса',
  delGroup:'Удалить группу',delFamily:'Удалить семью',
  delAskG:'Группа, дети и их прогресс будут удалены насовсем.',delAskF:'Семья, дети и их прогресс будут удалены насовсем.',
  sure:'Вы уверены?',delSureG:n=>`Группа «${n}» и весь её прогресс будут удалены. Это нельзя отменить.`,delSureF:'Кабинет семьи и прогресс детей будут удалены. Это нельзя отменить.',delYes:'Да, удалить',
  delKidAsk:n=>`Удалить ребёнка «${n}»? Профиль и прогресс будут удалены.`,
  cmPick:'С какого аула начнём?',cmStart:'Начать',cmFull:'Во весь экран',cmExit:'Выйти',cmFinish:'Завершить',cmBack:'Назад',cmNext:'Далее',
  cmStar:'Кто решил? Дайте звёздочку',cmSkip:'Пропустить',cmCheers:'Молодцы!',cmProg:n=>`Класс: пройдено ${n}/12`,cmAgain:'Следующий аул',cmToCab:'В кабинет',
  joinT:'Вход по коду',joinLead:'Введите код от учителя или родителя. Достаточно один раз, устройство запомнит',
  joinCode:'Код (6 символов)',joinGo:'Войти',joinBad:'Такой код не найден. Проверьте и введите снова',
  who:'Кто играет?',other:'Другой ребёнок',
  leaveG:'Выйти из группы',leaveF:'Выйти из семьи',noKidsDev:'Здесь пока нет детей. Попросите учителя или родителя добавить',
  trT:'Перенести прогресс гостя?',trD:(n,k)=>`На этом устройстве уже есть прогресс (выполнено: ${n}). Перенести его ребёнку «${k}»? Гостевой прогресс на устройстве останется`,
  trYes:'Перенести',trNo:'Не сейчас',
  err:{
    INVALID_GROUP_NAME:'Название должно быть от 1 до 40 символов.',INVALID_NICKNAME:'Прозвище должно быть от 1 до 20 символов.',INVALID_AVATAR:'Выберите картинку из списка.',
    BAD_REQUEST:'Не удалось обработать данные. Обновите страницу и попробуйте ещё раз.',NOT_FOUND:'Не найдено. Возможно, это уже удалено. Обновите страницу.',
    TEACHER_ONLY:'Это доступно только учителю.',PARENT_ONLY:'Это доступно только родителю.',GROUP_TAKEN:'Эта группа уже привязана к другому аккаунту.',
    KEY_INVALID:'Такой ключ не найден. Проверьте и введите снова',GROUP_CODE_INVALID:'Такой код не найден. Проверьте и введите снова',
    GROUP_TOKEN_INVALID:'Вход по коду закончился. Введите код ещё раз.',CREATE_LIMIT:'Сегодня создано слишком много. Попробуйте завтра.',
    RATE_LIMITED:x=>`Слишком много попыток. Подождите около ${Math.max(1,Math.ceil((x.retry_after||60)/60))} мин. и повторите.`,
    HW_LIMIT:'Одновременно можно задать не больше 5 заданий',PROGRESS_LIMIT:'Достигнут предел сохранённого прогресса.',INTERNAL:'Сбой на сервере. Попробуйте чуть позже.',NETWORK:'Нет связи с интернетом. Проверьте подключение и повторите.'
  },
  avatars:{tulpar:'Тұлпар',samuryk:'Самұрық',burkit:'Беркут',at:'Конь',tura:'Ладья',uazir:'Ферзь',pil:'Слон',patsha:'Король'}
}};

/* ================= помощники ================= */
let app=null;
const tx=()=>TX[app?app.lang():'kz'];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=(s,r)=>(r||document).querySelector(s);
const LOCAL={get(k){try{return localStorage.getItem(k);}catch(e){return null;}},set(k,v){try{localStorage.setItem(k,v);return true;}catch(e){return false;}},del(k){try{localStorage.removeItem(k);}catch(e){}}};
const SESS={get(k){try{return sessionStorage.getItem(k);}catch(e){return null;}},set(k,v){try{sessionStorage.setItem(k,v);}catch(e){}},del(k){try{sessionStorage.removeItem(k);}catch(e){}}};
const jget=(st,k,d)=>{try{const v=JSON.parse(st.get(k)||'null');return v==null?d:v;}catch(e){return d;}};
const normCode=v=>String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const fmtDate=sec=>{const d=new Date(sec*1000);return String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0')+'.'+d.getFullYear();};
const aulName=i=>window.TBR&&TBR.aulName?TBR.aulName(i):String(i+1);

class ApiErr extends Error{constructor(status,code,extra){super(code);this.status=status;this.code=code;this.extra=extra||{};}}
async function api(method,path,body,opt){
  const o=opt||{},headers={},init={method,credentials:'same-origin',headers};
  if(body!==undefined){headers['content-type']='application/json';init.body=JSON.stringify(body);}
  if(o.key)headers['x-space-key']=o.key;
  if(o.sid)headers['x-space-id']=o.sid;
  if(o.token)headers.authorization='Bearer '+o.token;
  const ac=typeof AbortController==='function'?new AbortController():null,to=ac?setTimeout(()=>ac.abort(),15000):0;
  if(ac)init.signal=ac.signal;
  let r;
  try{r=await fetch(path,init);}catch(e){throw new ApiErr(0,'NETWORK');}finally{if(to)clearTimeout(to);}
  let data=null;try{data=await r.json();}catch(e){}
  if(!r.ok){const er=(data&&data.error)||{};throw new ApiErr(r.status,er.code||(r.status>=500?'INTERNAL':'BAD_REQUEST'),er);}
  return data||{};
}
function errText(e){
  const T=tx().err,c=(e&&e.code)||'INTERNAL',f=T[c]===undefined?T.BAD_REQUEST:T[c];
  return typeof f==='function'?f((e&&e.extra)||{}):f;
}
const isNet=e=>e&&(e.code==='NETWORK'||e.status>=500||e.code==='RATE_LIMITED');

async function copyText(txt){
  try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(txt);return true;}}catch(e){}
  try{const ta=document.createElement('textarea');ta.value=txt;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;left:-9999px;top:0';document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();return ok;}catch(e){return false;}
}
const avatarHTML=(id,cls)=>`<span class="ax-av ${cls||''}">${app?app.avatar(id):''}</span>`;
const avatarName=id=>tx().avatars[id]||id;

/* ================= состояние ================= */
const S={screen:'choose',kind:'teacher',form:{},msg:null,busy:false,cab:null,fresh:null,edit:null,renaming:false,adding:false,
  dev:null,ctx:null,child:null,class:null};
const getKey=()=>LOCAL.get(KEY_K)||'';
/* доступ к кабинету: ключ группы или (группа привязана к аккаунту учителя) сессия + id группы */
const cred=()=>S.sid?{sid:S.sid}:{key:getKey()};
const meta=()=>jget(LOCAL,META_K,null);
const kindOfType=t=>t==='family'?'parent':'teacher';
const isFamily=()=>S.cab&&S.cab.space&&S.cab.space.type==='family';

function setMsg(text,err){S.msg=text?{text,err:!!err}:null;}
const msgHTML=()=>S.msg?`<p class="sp-msg ${S.msg.err?'err':'ok'}" role="${S.msg.err?'alert':'status'}">${esc(S.msg.text)}</p>`:'';
function rerender(){const root=document.getElementById('app');if(root&&app&&app.view()==='space'){const sy=window.scrollY;render();window.scrollTo({top:sy});}}
function go(screen){S.screen=screen;S.msg=null;S.form={};S.edit=null;S.adding=false;S.renaming=false;app.go('space');}

/* ================= экраны (вид «space») ================= */
function render(){
  const root=document.getElementById('app');
  const T=tx();
  const scr=S.screen;
  let h='';
  if(scr==='choose')h=chooseHTML();
  else if(scr==='create')h=createHTML();
  else if(scr==='keysave')h=keysaveHTML();
  else if(scr==='bykey')h=bykeyHTML();
  else if(scr==='cab')h=cabHTML();
  else if(scr==='join')h=joinHTML();
  else if(scr==='who')h=whoHTML();
  else if(scr==='classpick')h=classPickHTML();
  else h=`<p class="lead">${esc(T.loading)}</p>`;
  root.innerHTML=`<div class="sheet paper sp" data-sp="${esc(scr)}">${h}</div>`;
  if(window.TBR&&TBR.pzCab)TBR.pzCab(scr==='cab'&&S.cab&&S.cab.space&&S.cab.space.type==='group'&&S.cab.space.track==='puzzles');
  if(scr==='cab'&&!S.cab)loadCab();
  if(scr==='keysave'||scr==='create'||scr==='bykey'||scr==='join'){const f=$('input[data-autofocus]',root);if(f&&!S.msg)setTimeout(()=>{try{f.focus({preventScroll:true});}catch(e){}},50);}
}
const backBtn=(to)=>`<button type="button" class="btn btn-sm" data-act="back" ${to?`data-to="${to}"`:''}>← ${esc(tx().back)}</button>`;
const titleOf=kind=>kind==='parent'?tx().menuParent:tx().menuTeacher;

function chooseHTML(){
  const T=tx(),fam=S.kind==='parent';
  return `<div class="sp-top">${backBtn('map')}</div><h1>${esc(titleOf(S.kind))}</h1>
   <div class="sp-choices">
    ${window.TBAuth&&TBAuth.enabled?`<button type="button" class="btn btn-red sp-big sp-acc" data-act="toAccount">${esc(TBAuth.text('accEntry'))}<small>${esc(T.accNoKey)}</small></button>`:''}
    <button type="button" class="btn sp-big" data-act="${fam?'toCreateF':'toCreateG'}">${esc(T.createNoAcc)}</button>
    <button type="button" class="btn sp-big" data-act="toKey">${esc(T.byKey)}</button>
   </div>`;
}
function createHTML(){
  const T=tx(),fam=S.kind==='parent';
  return `<div class="sp-top">${backBtn('choose')}</div><h1>${esc(fam?T.createFamily:T.createGroup)}</h1>
   <form class="box sp-form" data-form="create" autocomplete="off" novalidate>
    ${msgHTML()}
    <label class="sp-f"><span>${esc(fam?T.nameFamily:T.nameGroup)}</span><input name="name" maxlength="40" data-autofocus value="${esc(S.form.name||'')}"></label>
    <p class="note">${esc(fam?T.nameHintF:T.nameHintG)}</p>
    ${fam?'':trackPicker(S.form.track||'tales')+`<p class="note">${esc(T.trackHint)}</p>`}
    <button type="submit" class="btn btn-red sp-big" ${S.busy?'disabled':''}>${esc(T.create)}</button>
   </form>`;
}
function keysaveHTML(){
  const T=tx(),f=S.fresh;if(!f)return '';
  const fam=f.type==='family';
  const waLink=`${WA_BASE}?text=${encodeURIComponent((fam?T.waTextF:T.waTextG)+' '+f.key)}`;
  return `<h1>${esc(T.saveTitle)}</h1>
   <p class="lead sp-warn">${esc(T.saveWarn)}</p>
   <div class="box sp-keybox">
    <small>${esc(fam?T.keyF:T.keyG)}</small><b class="sp-key" id="spKey">${esc(f.key)}</b>
    <small>${esc(T.kidsCode)}</small><b class="sp-code" id="spCode">${esc(f.join_code)}</b>
   </div>
   <div class="row sp-keybtns">
    <button type="button" class="btn" data-act="copyKey">${esc(T.copy)}</button>
    <a class="btn" id="spWa" href="${esc(waLink)}" target="_blank" rel="noopener noreferrer">${esc(T.wa)}</a>
    <button type="button" class="btn" data-act="printKey">${esc(T.print)}</button>
   </div>
   <label class="sp-check"><input type="checkbox" id="spSaved" ${S.form.saved?'checked':''}><span>${esc(T.saved)}</span></label>
   <button type="button" class="btn btn-red sp-big" data-act="keyNext" ${S.form.saved?'':'disabled'}>${esc(T.next)}</button>`;
}
function trackPicker(sel){
  const T=tx();
  return `<div class="sp-f"><span>${esc(T.trackQ)}</span><div class="sp-trk" role="radiogroup" aria-label="${esc(T.trackQ)}">${[['tales',T.trackTales],['puzzles',T.trackPuzzles]].map(([k,l])=>
    `<button type="button" role="radio" class="btn" aria-checked="${sel===k}" data-act="track" data-track="${k}">${esc(l)}</button>`).join('')}</div></div>`;
}
function bykeyHTML(){
  const T=tx();
  return `<div class="sp-top">${backBtn('choose')}</div><h1>${esc(T.byKey)}</h1>
   <form class="box sp-form" data-form="bykey" autocomplete="off" novalidate>
    ${msgHTML()}
    <label class="sp-f"><span>${esc(T.keyLabel)}</span><input name="key" id="spKeyIn" placeholder="TAY-XXXX-XXXX-XXXX" autocapitalize="characters" autocomplete="off" spellcheck="false" data-autofocus value="${esc(S.form.key||'')}"></label>
    <button type="submit" class="btn btn-red sp-big" ${S.busy?'disabled':''}>${esc(T.keyGo)}</button>
   </form>`;
}

/* ---------- кабинет (учитель / семья) ---------- */
async function loadCab(){
  const key=getKey();
  if(!key&&!S.sid){go('choose');return;}
  try{
    const r=await api('GET','/api/space',undefined,cred());
    S.cab=r;if(!S.sid)LOCAL.set(META_K,JSON.stringify({type:r.space.type,name:r.space.name}));
    rerender();
  }catch(e){
    if(S.sid&&(e.code==='NOT_FOUND'||e.code==='UNAUTHORIZED')){toAccount();return;}
    if(e.code==='KEY_INVALID'){LOCAL.del(KEY_K);LOCAL.del(META_K);S.cab=null;setMsg(errText(e),true);S.screen='bykey';rerender();return;}
    S.cabErr=errText(e);S.cab={space:{type:(meta()||{}).type||'group',name:(meta()||{}).name||'',join_code:'—'},children:[],class_auls:[],max_children:0,offline:true};
    rerender();
  }
}
function kidRow(c,fam,open){
  const T=tx();
  const pz=!fam&&S.cab&&S.cab.space&&S.cab.space.track==='puzzles';
  const stats=pz?[]:[T.auls(c.auls_done)];
  if(!fam)stats.push(T.stars(c.stars));   /* звёзды режима класса есть и у «играющих» */
  stats.push(c.last_seen_at?T.last(fmtDate(c.last_seen_at)):T.never);
  const editing=S.edit===c.id;
  return `<li class="sp-kid" data-kid="${esc(c.id)}">
    <div class="sp-kidrow">${avatarHTML(c.avatar)}<div class="sp-kidtx"><b>${esc(c.nickname)}</b><span>${esc(stats.join(' · '))}</span>${pz?kidTest(c):''}</div>
     <div class="sp-kidbtns"><button type="button" class="btn btn-sm" data-act="editKid" data-id="${esc(c.id)}">${esc(T.rename1)}</button>
     <button type="button" class="btn btn-sm" data-act="delKid" data-id="${esc(c.id)}">${esc(T.del)}</button></div></div>
    ${editing?`<form class="sp-edit" data-form="editKid" data-id="${esc(c.id)}" autocomplete="off" novalidate>
      ${nickPicker(String(S.form.enick!=null?S.form.enick:c.nickname).replace(/ \d+$/,''),'enick')}
      ${avatarPicker(S.form.eavatar||c.avatar,'eavatar')}
      <div class="row"><button type="submit" class="btn btn-red">${esc(T.save)}</button><button type="button" class="btn" data-act="cancelEdit">${esc(T.cancel)}</button></div></form>`:''}
  </li>`;
}
/* группа «играющих»: уровень из теста, две самые слабые темы, история тестов */
const levelOfR=r=>r<1000?1:r<1400?2:3;
function kidTests(id){return (S.cab.assessments||[]).filter(a=>a.child_id===id);}
function kidAcc(id){const m={};(S.cab.child_themes||[]).forEach(r=>{if(r.child_id===id)m[r.theme]=r.n?r.clean/r.n:1;});return m;}
function kidWeak(id){
  const t=kidTests(id)[0],acc=kidAcc(id);
  const fromTest=t?Object.keys(t.themes).filter(k=>t.themes[k]===0).sort((a,b)=>(acc[a]==null?.5:acc[a])-(acc[b]==null?.5:acc[b])):[];
  const fromPractice=Object.keys(acc).filter(k=>acc[k]<.7&&!fromTest.includes(k)).sort((a,b)=>acc[a]-acc[b]);
  return fromTest.concat(fromPractice).slice(0,2);
}
function kidTest(c){
  const T=tx(),ts=kidTests(c.id),t=ts[0],weak=kidWeak(c.id),nm=k=>TR()?TR().themeName(k):k;
  const d=t&&ts[1]?t.rating-ts[1].rating:null;
  return `<span class="sp-ts" data-ts="${t?t.rating:''}"><b class="sp-tsl">${esc(T.tsCol)}: ${t?`≈${t.rating}${d?` (${d>0?'+':''}${d})`:''}`:esc(T.tsNone)}</b>${t?` · ${esc(T.tsLast(fmtDate(t.created_at)))}`:''}</span>
    ${weak.length?`<span class="sp-tsw">${esc(T.tsWeak(weak.map(nm).join(', ')))}</span>`:''}
    ${ts.length>1?`<details class="sp-tsh"><summary>${esc(T.tsHist)}</summary><ul>${ts.map(x=>`<li>${esc(T.tsRow(fmtDate(x.created_at),x.rating))}</li>`).join('')}</ul></details>`:''}`;
}
/* слабые темы группы: чаще всего встречаются среди двух слабых тем детей, при равенстве — ниже точность группы */
function groupWeak(){
  const cnt={},acc={};(S.cab.themes||[]).forEach(r=>{acc[r.theme]=r.n?r.clean/r.n:1;});
  S.cab.children.forEach(k=>kidWeak(k.id).forEach(t=>{cnt[t]=(cnt[t]||0)+1;}));
  return Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a]||(acc[a]==null?1:acc[a])-(acc[b]==null?1:acc[b])).slice(0,2);
}
function groupLevel(){const rs=S.cab.children.map(k=>kidTests(k.id)[0]).filter(Boolean).map(t=>t.rating).sort((a,b)=>a-b);return rs.length?levelOfR(rs[Math.floor(rs.length/2)]):1;}
function weakHw(){
  const T=tx(),ths=groupWeak();
  if(!ths.length){setMsg(T.weakHwNone,true);rerender();return;}
  const lv=groupLevel(),n=5,due=new Date(Date.now()+7*86400000);due.setHours(23,59,59,0);
  confirmDialog(T.weakHw,T.weakHwAsk(ths.map(t=>TR().themeName(t)).join(', '),n,fmtDate(Math.floor(due.getTime()/1000))),T.hwGive,()=>run(async()=>{
    for(const theme of ths){
      const list=await TR().loadSet(theme+'-'+lv);
      const used=new Set();(S.cab.homework||[]).forEach(h=>{if(h.theme===theme&&h.level===lv)h.puzzle_ids.forEach(x=>used.add(x));});
      const fresh=list.filter(p=>!used.has(p[0])),pool=fresh.length>=n?fresh:fresh.concat(list.filter(p=>used.has(p[0])));
      await api('POST','/api/space/homework',{theme,level:lv,puzzle_ids:pool.slice(0,n).map(p=>p[0]),due_at:Math.floor(due.getTime()/1000)},cred());
    }
    await reloadCab();setMsg(T.weakHwDone,false);
  }));
}
/* v2: ник ребёнка только из списка (nicks.js); занятый в группе — с номером («Барыс 2») */
function nickPicker(sel,name){
  const L=window.TB_NICKS||[],T=tx();
  return `<p class="note">${esc(T.nickPick)}</p><div class="ax-nicks" role="radiogroup" aria-label="${esc(T.nick)}">${L.map(n=>`<button type="button" role="radio" aria-checked="${n===sel}" class="ax-nick ${n===sel?'on':''}" data-act="nick" data-name="${name}" data-v="${esc(n)}">${esc(n)}</button>`).join('')}</div>`;
}
const nickNext=(base,exceptId)=>window.TB_NICK_NEXT?TB_NICK_NEXT(base,((S.cab&&S.cab.children)||[]).filter(c=>c.id!==exceptId).map(c=>c.nickname)):base;
function avatarPicker(sel,name){
  return `<div class="ax-avs" role="radiogroup" aria-label="${esc(tx().avatar)}">${AVATARS.map(a=>`<button type="button" role="radio" aria-checked="${a===sel}" class="ax-avb ${a===sel?'on':''}" data-act="av" data-name="${name}" data-av="${a}" aria-label="${esc(avatarName(a))}">${avatarHTML(a)}<small>${esc(avatarName(a))}</small></button>`).join('')}</div>`;
}
function cabHTML(){
  const T=tx();
  if(!S.cab)return `<p class="lead">${esc(T.loading)}</p>`;
  const {space,children}=S.cab,fam=space.type==='family',max=S.cab.max_children||(fam?10:40);
  const full=children.length>=max;
  const classList=(S.cab.class_auls||[]).map(id=>{const i=window.TBR&&TBR.lessonIndex?TBR.lessonIndex(id.replace(/^chess\./,'')):-1;return i>=0?`<span class="chip">${esc(aulName(i))}</span>`:'';}).join('');
  return `<div class="sp-top">${backBtn('map')}<button type="button" class="btn btn-sm" data-act="logout">${esc(T.logout)}</button></div>
   <h1>${esc(fam?T.titleF:T.titleG)}</h1>
   ${S.cabErr?`<p class="sp-msg err" role="alert">${esc(S.cabErr)}</p>`:''}${msgHTML()}
   <div class="box sp-name">${S.renaming?`<form data-form="rename" autocomplete="off" novalidate><label class="sp-f"><span>${esc(fam?T.nameFamily:T.nameGroup)}</span><input name="name" maxlength="40" value="${esc(S.form.rname!=null?S.form.rname:space.name)}" data-autofocus></label>
      <div class="row"><button type="submit" class="btn btn-red">${esc(T.save)}</button><button type="button" class="btn" data-act="cancelRename">${esc(T.cancel)}</button></div></form>`
     :`<h2>${esc(space.name)}</h2><button type="button" class="btn btn-sm" data-act="rename">${esc(T.rename)}</button>`}</div>
   <div class="box sp-codebox"><small>${esc(T.code)}</small><b class="sp-code" id="spCodeBig">${esc(space.join_code)}</b>
    <p class="note">${esc(T.codeHint)}</p>
    <div class="row"><button type="button" class="btn" data-act="copyCode">${esc(T.copy)}</button>
    ${fam?'':`<button type="button" class="btn" data-act="copyParents">${esc(T.copyParents)}</button>`}
    <button type="button" class="btn btn-sm" data-act="newCode">${esc(T.newCode)}</button></div></div>
   ${S.sid?(fam?'':`<p class="note sp-accnote">${esc(T.accGroup)}</p>`):window.TBAuth&&TBAuth.enabled?`<div class="box sp-linkbox"><h3>${esc(T.linkT)}</h3><p class="note">${esc(fam?T.linkLeadF:T.linkLead)}</p>
     <button type="button" class="btn btn-red" data-act="linkAcc">${esc(window.TBAuth.user&&TBAuth.user()?T.linkT:T.linkGo)}</button></div>`:''}
   ${fam?'':`<div class="box sp-trackbox">${trackPicker(space.track||'tales')}</div>`}
   ${fam?'':space.track==='puzzles'?hwHTML()+`<div class="box"><button type="button" class="btn btn-red sp-big" data-act="classStart">${esc(T.classBtn)}</button></div>`
     :`<div class="box"><h3>${esc(T.classAuls)}</h3><div class="row sp-chips">${classList||`<span class="note">${esc(T.classNone)}</span>`}</div>
     <button type="button" class="btn btn-red sp-big" data-act="classStart">${esc(T.classBtn)}</button></div>`}
   <h2 class="sp-h2">${esc(T.kids)}</h2>
   ${children.length?`<ul class="sp-kids">${children.map(c=>kidRow(c,fam)).join('')}</ul>`:`<p class="note">${esc(T.noKids)}</p>`}
   ${full?`<p class="note">${esc(fam?T.kidsLimitF:T.kidsLimitG)}</p>`:`<form class="box sp-form" data-form="addKid" autocomplete="off" novalidate>
     <h3>${esc(T.addKid)}</h3>
     ${nickPicker(S.form.nick||'','nick')}
     ${avatarPicker(S.form.avatar||'tulpar','avatar')}
     <button type="submit" class="btn btn-red" ${S.busy?'disabled':''}>${esc(T.add)}</button></form>`}
   <div class="sp-danger"><button type="button" class="btn btn-sm" data-act="delSpace">${esc(fam?T.delFamily:T.delGroup)}</button></div>`;
}

/* ---------- домашние задания (группа «играющих») ---------- */
const TR=()=>window.TBTrainer;
const hwName=h=>tx().hwCard(TR()?TR().themeName(h.theme):h.theme,h.level);
const nowSec=()=>Math.floor(Date.now()/1000);
const isoDay=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function hwHTML(){
  const T=tx(),hw=S.cab.homework||[],kids=S.cab.children,now=nowSec();
  const act=hw.filter(h=>h.due_at>=now),past=hw.filter(h=>h.due_at<now).slice(0,5);
  const item=h=>{
    const st={};(h.stats||[]).forEach(r=>{st[r.child_id]=r;});
    return `<li class="sp-hw" data-hw="${esc(h.id)}"><div class="sp-hwh"><b>${esc(hwName(h))}</b><span class="chip">${esc(T.hwDueTo(fmtDate(h.due_at)))}</span>
      <button type="button" class="btn btn-sm" data-act="hwDel" data-id="${esc(h.id)}">${esc(T.hwDel)}</button></div>
      ${kids.length?`<div class="sp-hwt" role="table"><div class="sp-hwr sp-hwhd" role="row"><span role="columnheader"></span><span role="columnheader">${esc(T.hwColSolved)}</span><span role="columnheader">${esc(T.hwColErrors)}</span><span role="columnheader">${esc(T.hwColHints)}</span></div>
      ${kids.map(k=>{const r=st[k.id];return `<div class="sp-hwr" role="row" data-kid="${esc(k.id)}"><span role="cell">${avatarHTML(k.avatar,'ax-av-s')}${esc(k.nickname)}</span>${r
        ?`<span role="cell" class="sp-hws">${r.solved}/${h.puzzle_ids.length}</span><span role="cell" class="sp-hwe">${r.errors}</span><span role="cell" class="sp-hwn">${r.hints}</span>`
        :`<span role="cell" class="sp-hwns">${esc(T.hwNotStarted)}</span>`}</div>`;}).join('')}</div>`:''}</li>`;
  };
  const th=(S.cab.themes||[]).filter(r=>r.n>=3).map(r=>({...r,p:Math.round(r.clean*100/r.n)})).sort((a,b)=>a.p-b.p||b.n-a.n).slice(0,3);
  const f=S.form,open=S.hwForm;
  let form='';
  if(open&&TR()){
    const sel=f.hwTheme||'fork',lv=f.hwLevel||1,cnt=f.hwCount||10,due=f.hwDue||isoDay(new Date(Date.now()+7*86400000));
    form=`<form class="box sp-form sp-hwform" data-form="hw" autocomplete="off" novalidate>${msgHTML()}
      <label class="sp-f"><span>${esc(T.hwTheme)}</span><select name="hwTheme">${TR().sections().map(([s,ths])=>`<optgroup label="${esc(TR().text('sec')[s])}">${ths.map(x=>`<option value="${x}"${x===sel?' selected':''}>${esc(TR().themeName(x))}</option>`).join('')}</optgroup>`).join('')}</select></label>
      <div class="sp-f"><span>${esc(T.hwLevel)}</span><div class="sp-trk">${[1,2,3].map(n=>`<button type="button" class="btn" role="radio" aria-checked="${n===lv}" data-act="hwLv" data-v="${n}">${esc(TR().levelName(n))}</button>`).join('')}</div></div>
      <div class="sp-f"><span>${esc(T.hwCount)}</span><div class="sp-trk">${[5,10,15].map(n=>`<button type="button" class="btn" role="radio" aria-checked="${n===cnt}" data-act="hwCnt" data-v="${n}">${n}</button>`).join('')}</div></div>
      <label class="sp-f"><span>${esc(T.hwDue)}</span><input type="date" name="hwDue" value="${esc(due)}" min="${isoDay(new Date())}"></label>
      <div class="row"><button type="submit" class="btn btn-red" ${S.busy?'disabled':''}>${esc(T.hwGive)}</button><button type="button" class="btn" data-act="hwCancel">${esc(T.cancel)}</button></div></form>`;
  }
  return `<div class="box sp-hwbox"><div class="sp-hwtop"><h3>${esc(T.hwTitle)}</h3>${open?'':`<div class="row"><button type="button" class="btn btn-red" data-act="weakHw">${esc(T.weakHw)}</button><button type="button" class="btn" data-act="hwNew">${esc(T.hwNew)}</button></div>`}</div>${form}
    ${act.length?`<h4>${esc(T.hwActive)}</h4><ul class="sp-hws-l">${act.map(item).join('')}</ul>`:open?'':`<p class="note">${esc(T.hwNone)}</p>`}
    ${past.length?`<h4>${esc(T.hwPast)}</h4><ul class="sp-hws-l">${past.map(item).join('')}</ul>`:''}
    <h4>${esc(T.hwWeak)}</h4>${th.length?`<ul class="sp-weak">${th.map(r=>`<li data-theme="${esc(r.theme)}"><b>${esc(TR()?TR().themeName(r.theme):r.theme)}</b> <span>${esc(T.hwAcc(r.p))}</span></li>`).join('')}</ul>`:`<p class="note">${esc(T.hwWeakNone)}</p>`}</div>`;
}
/* задачи для задания: из набора темы и уровня, сначала те, что ещё не задавались этой группе */
async function hwCreate(){
  const T=tx(),f=S.form,theme=f.hwTheme||'fork',level=f.hwLevel||1,count=f.hwCount||10;
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(f.hwDue||isoDay(new Date(Date.now()+7*86400000)));
  if(!m){setMsg(T.err.BAD_REQUEST,true);rerender();return;}
  const due=Math.floor(new Date(+m[1],+m[2]-1,+m[3],23,59,59).getTime()/1000);
  run(async()=>{
    const list=await TR().loadSet(theme+'-'+level);
    const used=new Set();(S.cab.homework||[]).forEach(h=>{if(h.theme===theme&&h.level===level)h.puzzle_ids.forEach(x=>used.add(x));});
    const fresh=list.filter(p=>!used.has(p[0])),pool=fresh.length>=count?fresh:fresh.concat(list.filter(p=>used.has(p[0])));
    const ids=pool.slice(0,count).map(p=>p[0]);
    await api('POST','/api/space/homework',{theme,level,puzzle_ids:ids,due_at:due},cred());
    S.hwForm=false;S.form={};await reloadCab();
  });
}

/* ---------- вход устройства по коду ---------- */
function joinHTML(){
  const T=tx();
  return `<div class="sp-top">${backBtn('map')}</div><h1>${esc(T.joinT)}</h1>
   <form class="box sp-form" data-form="join" autocomplete="off" novalidate>
    <p class="lead">${esc(T.joinLead)}</p>${msgHTML()}
    <label class="sp-f"><span>${esc(T.joinCode)}</span><input name="code" class="sp-codein" maxlength="9" autocapitalize="characters" autocomplete="off" spellcheck="false" data-autofocus value="${esc(S.form.code||'')}"></label>
    <button type="submit" class="btn btn-red sp-big" ${S.busy?'disabled':''}>${esc(T.joinGo)}</button>
   </form>`;
}
function whoHTML(){
  const T=tx(),d=S.dev;
  if(!d)return `<div class="sp-top">${backBtn('map')}</div><p class="lead">${esc(T.loading)}</p>`;
  const cur=S.child?S.child.id:null;
  const tile=k=>`<button type="button" class="ax-tile ${k.id===cur?'on':''}" data-act="pick" data-id="${esc(k.id)}">${avatarHTML(k.avatar)}<b>${esc(k.nickname)}</b></button>`;
  return `<h1>${esc(T.who)}</h1><p class="note">${esc(d.name)}</p>${msgHTML()}
   ${d.children.length?`<div class="ax-tiles sp-tiles">${d.children.map(tile).join('')}</div>`:`<p class="lead">${esc(T.noKidsDev)}</p>`}
   <div class="row sp-whobtns"><button type="button" class="btn" data-act="leaveDev">${esc(d.type==='family'?T.leaveF:T.leaveG)}</button>
   ${cur?`<button type="button" class="btn btn-sm" data-act="back" data-to="map">← ${esc(T.back)}</button>`:''}</div>`;
}

/* ================= обработчики ================= */
function onClick(e){
  const el=e.target.closest('[data-act]');if(!el)return;
  const a=el.dataset.act;
  if(a==='back'){const to=el.dataset.to;if(to==='map'){if(S.sid)toAccount();else app.go('map');}else go(to||'choose');return;}
  if(a==='linkAcc'){linkAcc();return;}
  if(a==='toAccount'){if(window.TBAuth&&TBAuth.openAccount)TBAuth.openAccount();return;}
  if(a==='toCreateG'||a==='toCreateF'){go('create');return;}
  if(a==='toKey'){go('bykey');return;}
  if(a==='copyKey'){copyText(S.fresh.key).then(()=>flash(el,tx().copied));return;}
  if(a==='printKey'){printCard();return;}
  if(a==='keyNext'){if(S.form.saved)finishKeySave();return;}
  if(a==='copyCode'){copyText(S.cab.space.join_code).then(()=>flash(el,tx().copied));return;}
  if(a==='copyParents'){copyText(tx().parentText(S.cab.space.join_code)).then(()=>flash(el,tx().copied));return;}
  if(a==='rename'){S.renaming=true;S.form.rname=S.cab.space.name;rerender();return;}
  if(a==='cancelRename'){S.renaming=false;S.form={};rerender();return;}
  if(a==='newCode'){confirmDialog(tx().newCode,tx().newCodeAsk,tx().newCode,newCode);return;}
  if(a==='logout'&&S.sid){toAccount();return;}
  if(a==='logout'){confirmDialog(tx().logout,tx().logoutAsk,tx().logout,logout);return;}
  /* пример для взрослого — только перед удалением всей группы или семьи */
  if(a==='delSpace'){const T=tx();confirmDialog(T.sure,isFamily()?T.delSureF:T.delSureG(S.cab.space.name||''),T.delYes,delSpace,true);return;}   /* P4: без примера, только «Сенімдісіз бе?» */
  if(a==='editKid'){S.edit=el.dataset.id;S.form={};rerender();return;}
  if(a==='cancelEdit'){S.edit=null;S.form={};rerender();return;}
  if(a==='delKid'){const c=S.cab.children.find(x=>x.id===el.dataset.id);if(c)confirmDialog(tx().del,tx().delKidAsk(c.nickname),tx().del,()=>delKid(c.id),true);return;}
  if(a==='nick'){S.form[el.dataset.name]=el.dataset.v;const f=el.closest('form');if(f){f.querySelectorAll('.ax-nick').forEach(b=>{const on=b===el;b.classList.toggle('on',on);b.setAttribute('aria-checked',on);});}return;}
  if(a==='av'){const n=el.dataset.name;S.form[n]=el.dataset.av;const f=el.closest('form');if(f){f.querySelectorAll('.ax-avb').forEach(b=>{const on=b===el;b.classList.toggle('on',on);b.setAttribute('aria-checked',on);});}return;}
  if(a==='track'){const k=el.dataset.track;
    if(S.screen==='create'){S.form.track=k;el.parentNode.querySelectorAll('[data-track]').forEach(b=>b.setAttribute('aria-checked',b===el));return;}
    if(S.cab&&S.cab.space.track!==k)run(async()=>{await api('PUT','/api/space',{track:k},cred());await reloadCab();});return;}
  if(a==='hwNew'){S.hwForm=true;S.form={};S.msg=null;rerender();return;}
  if(a==='hwCancel'){S.hwForm=false;S.form={};S.msg=null;rerender();return;}
  if(a==='hwLv'||a==='hwCnt'){S.form[a==='hwLv'?'hwLevel':'hwCount']=+el.dataset.v;el.parentNode.querySelectorAll('[data-v]').forEach(b=>b.setAttribute('aria-checked',b===el));return;}
  if(a==='weakHw'){weakHw();return;}
  if(a==='hwDel'){const id=el.dataset.id;confirmDialog(tx().hwDel,tx().hwDelAsk,tx().del,()=>run(async()=>{await api('DELETE','/api/space/homework/'+encodeURIComponent(id),undefined,cred());await reloadCab();}),true);return;}
  if(a==='classStart'){S.screen='classpick';S.msg=null;app.go('space');return;}
  if(a==='classGo'){beginClass(+el.dataset.i);return;}
  if(a==='pick'){pickChild(el.dataset.id);return;}
  if(a==='leaveDev'){const d=S.dev,T=tx();confirmDialog(d&&d.type==='family'?T.leaveF:T.leaveG,'',d&&d.type==='family'?T.leaveF:T.leaveG,leaveDevice);return;}
}
function flash(el,text){const old=el.textContent;el.textContent=text;setTimeout(()=>{if(el.isConnected)el.textContent=old;},1500);}
function onInput(e){
  const t=e.target;
  if(t.id==='spSaved'){S.form.saved=t.checked;const b=$('[data-act=keyNext]');if(b)b.disabled=!t.checked;return;}
  if(t.name==='hwTheme'||t.name==='hwDue'){S.form[t.name]=t.value;return;}
  if(t.closest('form')&&t.name){const f=t.closest('form').dataset.form;const map={nick:f==='editKid'?'enick':'nick',name:f==='rename'?'rname':'name',key:'key',code:'code'};S.form[map[t.name]||t.name]=t.value;}
}
function onSubmit(e){
  const f=e.target.closest('form[data-form]');if(!f)return;
  e.preventDefault();
  const n=f.dataset.form,T=tx();
  if(S.busy)return;
  if(n==='create'){
    const name=String(S.form.name||'').trim();
    if(!name){setMsg(T.err.INVALID_GROUP_NAME,true);rerender();return;}
    run(async()=>{
      const type=S.kind==='parent'?'family':'group';
      const r=await api('POST','/api/space',type==='group'?{type,name,track:S.form.track||'tales'}:{type,name});
      LOCAL.set(KEY_K,r.key);LOCAL.set(META_K,JSON.stringify({type:r.space.type,name:r.space.name}));
      S.fresh={key:r.key,join_code:r.space.join_code,type:r.space.type,name:r.space.name};S.cab=null;S.form={};S.screen='keysave';S.msg=null;rerender();
    });
  }else if(n==='bykey'){
    const key=String(S.form.key||'').trim();
    if(!key){setMsg(T.keyBad,true);rerender();return;}
    run(async()=>{
      const r=await api('GET','/api/space',undefined,{key});
      LOCAL.set(KEY_K,key);LOCAL.set(META_K,JSON.stringify({type:r.space.type,name:r.space.name}));
      S.cab=r;S.cabErr='';S.kind=kindOfType(r.space.type);S.form={};S.screen='cab';S.msg=null;rerender();
    });
  }else if(n==='rename'){
    const name=String(S.form.rname||'').trim();
    if(!name){setMsg(T.err.INVALID_GROUP_NAME,true);rerender();return;}
    run(async()=>{const r=await api('PUT','/api/space',{name},cred());S.cab.space.name=r.space.name;LOCAL.set(META_K,JSON.stringify({type:r.space.type,name:r.space.name}));S.renaming=false;S.form={};S.msg=null;rerender();});
  }else if(n==='addKid'){
    const nick=String(S.form.nick||'').trim();
    if(!nick){setMsg(T.err.INVALID_NICKNAME,true);rerender();return;}
    const sent=S.form.nick;
    run(async()=>{await api('POST','/api/space/children',{nickname:nickNext(nick),avatar:S.form.avatar||'tulpar'},cred());if(S.form.nick===sent)S.form={};S.msg=null;await reloadCab();});
  }else if(n==='editKid'){
    const nick=String(S.form.enick!=null?S.form.enick:'').trim();
    const c=S.cab.children.find(x=>x.id===f.dataset.id);
    const nn=S.form.enick!=null&&nick!==String(c.nickname).replace(/ \d+$/,'')?nickNext(nick,c.id):c.nickname;
    if(!nn){setMsg(T.err.INVALID_NICKNAME,true);rerender();return;}
    run(async()=>{await api('PUT','/api/space/children/'+encodeURIComponent(f.dataset.id),{nickname:nn,avatar:S.form.eavatar||c.avatar},cred());S.edit=null;S.form={};S.msg=null;await reloadCab();});
  }else if(n==='hw'){
    hwCreate();
  }else if(n==='join'){
    const code=normCode(S.form.code);
    if(code.length!==6){setMsg(T.joinBad,true);rerender();return;}
    run(async()=>{
      const r=await api('POST','/api/group/join',{code});
      saveDevice(r);
    });
  }
}
async function run(fn){
  S.busy=true;S.msg=null;
  document.querySelectorAll('#app form[data-form] button[type=submit]').forEach(b=>{b.disabled=true;b.setAttribute('aria-busy','true');});   /* быстрые повторные нажатия не теряются молча */
  try{await fn();}catch(e){setMsg(errText(e),true);}
  finally{S.busy=false;rerender();}
}
let cabSeq=0;
async function reloadCab(){const my=++cabSeq;const r=await api('GET','/api/space',undefined,cred());if(my!==cabSeq)return;S.cab=r;S.cabErr='';}

/* ---------- кабинет: действия ---------- */
function finishKeySave(){S.fresh=null;S.screen='cab';S.cab=null;S.form={};S.kind=kindOfType((meta()||{}).type);rerender();}
async function newCode(){
  try{const r=await api('POST','/api/space/code',{},cred());S.cab.space.join_code=r.join_code;setMsg('',false);}catch(e){setMsg(errText(e),true);}
  rerender();
}
function logout(){if(S.sid){toAccount();return;}LOCAL.del(KEY_K);LOCAL.del(META_K);S.cab=null;S.fresh=null;app.go('map');}
async function delSpace(){
  try{await api('DELETE','/api/space',undefined,cred());S.cab=null;if(S.sid){toAccount();return;}LOCAL.del(KEY_K);LOCAL.del(META_K);app.go('map');}
  catch(e){setMsg(errText(e),true);rerender();}
}
async function delKid(id){
  try{await api('DELETE','/api/space/children/'+encodeURIComponent(id),undefined,cred());await reloadCab();}catch(e){setMsg(errText(e),true);}
  rerender();
}
function printCard(){
  const T=tx(),f=S.fresh;if(!f)return;
  const fam=f.type==='family';
  let box=document.getElementById('spPrint');if(box)box.remove();
  box=document.createElement('div');box.id='spPrint';
  box.innerHTML=`<div class="spp-card"><h2>Тайбурыл</h2><p>${esc(f.name)}</p><small>${esc(fam?T.keyF:T.keyG)}</small><b>${esc(f.key)}</b><small>${esc(T.kidsCode)}</small><b>${esc(f.join_code)}</b><p>${esc(T.printHow)}</p><p><i>${esc(T.printSecret)}</i></p></div>`;
  document.body.appendChild(box);
  const done=()=>{box.remove();window.removeEventListener('afterprint',done);};
  window.addEventListener('afterprint',done);
  setTimeout(()=>{try{window.print();}catch(e){}},50);
}

/* ---------- диалог подтверждения ---------- */
let dlg=null;
function confirmDialog(title,text,yes,onYes,danger){
  if(dlg)dlg.remove();
  const T=tx();
  dlg=document.createElement('div');dlg.className='ov sp-ov';dlg.innerHTML=`<div class="ovc ax-dlg" role="dialog" aria-modal="true" aria-labelledby="spdh"><h2 id="spdh">${esc(title)}</h2>${text?`<p>${esc(text)}</p>`:''}
    <div class="row ax-dlgb"><button type="button" class="btn" data-x="no">${esc(T.cancel)}</button><button type="button" class="btn ${danger?'btn-danger':'btn-red'}" data-x="yes">${esc(yes)}</button></div></div>`;
  document.body.appendChild(dlg);document.documentElement.classList.add('modal');
  const close=()=>{if(dlg){dlg.remove();dlg=null;}document.documentElement.classList.remove('modal');document.removeEventListener('keydown',key,true);};
  const key=ev=>{if(ev.key==='Escape'){ev.stopPropagation();close();}};
  document.addEventListener('keydown',key,true);
  dlg.addEventListener('click',ev=>{if(ev.target===dlg||ev.target.dataset.x==='no')close();else if(ev.target.dataset.x==='yes'){close();onYes();}});
  const b=dlg.querySelector('[data-x=no]');if(b)b.focus();
}

/* ================= устройство: вход по коду, выбор ребёнка, прогресс на сервер ================= */
const devValid=d=>d&&typeof d.token==='string'&&d.exp>Date.now()&&Array.isArray(d.children);
function loadDevice(){const d=jget(LOCAL,DEV_K,null);if(devValid(d)){S.dev=d;return true;}if(d)LOCAL.del(DEV_K);S.dev=null;return false;}
function persistDevice(){if(S.dev)LOCAL.set(DEV_K,JSON.stringify(S.dev));else LOCAL.del(DEV_K);}
const classIds=()=>((S.dev&&S.dev.classAuls)||[]).map(x=>String(x).replace(/^chess\./,''));
function applyClassOpen(){if(app&&app.setClassOpen)app.setClassOpen(S.dev?classIds():[]);applyTrack();}
/* группа «играющих»: на устройстве только тренажёр и задания; в остальных группах и семьях трек выбирает устройство */
function applyTrack(){
  if(!app||!app.forceTrack)return;
  const t=S.dev&&S.dev.track==='puzzles'?'puzzles':null,was=app.track();
  app.forceTrack(t);
  if(window.TBTrainer&&(t||TBTrainer.extra()===HW_EXTRA))TBTrainer.setExtra(t?HW_EXTRA:null);   /* надстройку «Өзім үшін» (auth.js) не трогаем */
  if(booting)return;   /* при запуске страница ещё не отрисована: app.js сам выберет вид по треку */
  if(was!==app.track()&&app.view()!=='space'){if(app.view()==='ptrain'&&app.track()==='tales')app.go('map');else app.render();}
  else if(window.TBTrainer)TBTrainer.refresh();
}
function saveDevice(r){
  S.dev={token:r.token,exp:Date.now()+(r.expires_in||86400*30)*1000,name:r.group.name,type:r.group.type,track:r.group.track||'tales',children:r.children||[],classAuls:r.class_auls||[],homework:r.homework||[]};
  persistDevice();applyClassOpen();
  SESS.del(DEV_CH);S.form={};S.msg=null;S.screen='who';
  app.go('space');
}
async function refreshDevice(){
  const d=S.dev;if(!d)return;
  try{
    const r=await api('GET','/api/group/me',undefined,{token:d.token});
    if(S.dev!==d)return;
    const before=JSON.stringify([d.children,d.classAuls,d.name,d.type]);
    d.children=r.children||[];d.classAuls=r.class_auls||[];d.name=r.group.name;d.type=r.group.type;d.track=r.group.track||'tales';d.homework=r.homework||[];
    persistDevice();applyClassOpen();
    if(before!==JSON.stringify([d.children,d.classAuls,d.name,d.type])&&app.view()==='space'&&S.screen==='who')rerender();
  }catch(e){if(e.code==='GROUP_TOKEN_INVALID')endDevice(true);}
}
function endDevice(expired){
  deactivate();
  S.dev=null;LOCAL.del(DEV_K);SESS.del(DEV_CH);applyClassOpen();
  if(expired){setMsg(tx().err.GROUP_TOKEN_INVALID,true);S.screen='join';S.form={};app.go('space');}
  else app.go('map');
}
async function leaveDevice(){
  const d=S.dev;
  if(d){try{await api('DELETE','/api/group/me',undefined,{token:d.token});}catch(e){}}
  endDevice(false);
}

/* прогресс ребёнка: записи в кэше tb-sync:<id> + очередь «ещё не отправлено»; нет сети — игра идёт локально, очередь уходит позже */
const rkey=r=>r.aul_id+'|'+r.task_id;
const strip=r=>({aul_id:r.aul_id,task_id:r.task_id,status:r.status==='solved'?'solved':'started',stars:r.stars|0,tumar_id:r.tumar_id||null});
function mergeRec(a,b){
  if(!a)return strip(b);
  return {aul_id:a.aul_id,task_id:a.task_id,status:a.status==='solved'||b.status==='solved'?'solved':'started',stars:Math.max(a.stars|0,b.stars|0),tumar_id:a.tumar_id||b.tumar_id||null};
}
function readCache(child){
  const o=jget(LOCAL,'tb-sync:'+child.id,null),recs={};
  if(o&&o.recs&&typeof o.recs==='object')Object.keys(o.recs).forEach(k=>{const r=o.recs[k];if(r&&typeof r.aul_id==='string'&&typeof r.task_id==='string')recs[k]=strip(r);});
  return {recs,dirty:new Set(o&&Array.isArray(o.dirty)?o.dirty.filter(k=>recs[k]):[])};
}
const writeCache=ctx=>LOCAL.set('tb-sync:'+ctx.child.id,JSON.stringify({recs:ctx.recs,dirty:[...ctx.dirty]}));
let changeT=0;
function scheduleChanged(){clearTimeout(changeT);changeT=setTimeout(onChanged,250);}
function onChanged(){
  const ctx=S.ctx;if(!ctx)return;
  let n=0;
  app.exportRecords().forEach(r=>{const k=rkey(r);if(!ctx.recs[k]){ctx.recs[k]=strip(r);ctx.dirty.add(k);n++;}});
  if(n){writeCache(ctx);flush(ctx);}
}
async function flush(ctx,once){
  if(ctx.busy||!ctx.dirty.size||ctx.stop||!S.dev)return;
  ctx.busy=true;
  try{
    while(ctx.dirty.size){
      const keys=[...ctx.dirty].slice(0,500);
      await api('PUT','/api/group/progress',{child_id:ctx.child.id,items:keys.map(k=>strip(ctx.recs[k]))},{token:S.dev&&S.dev.token});
      keys.forEach(k=>ctx.dirty.delete(k));writeCache(ctx);ctx.retry=0;
    }
  }catch(e){syncError(ctx,e,once);}
  finally{ctx.busy=false;}
}
function syncError(ctx,e,once){
  if(e.code==='GROUP_TOKEN_INVALID'){endDevice(true);return;}
  if(e.code==='NOT_FOUND'){if(S.ctx===ctx){deactivate();refreshDevice();}return;}
  if(e.code==='PROGRESS_LIMIT'){ctx.stop=true;return;}
  if(e.code==='BAD_REQUEST'||e.code==='BAD_ORIGIN'){ctx.dirty.clear();writeCache(ctx);return;}
  if(once)return;
  const wait=e.code==='RATE_LIMITED'&&e.extra.retry_after?e.extra.retry_after:Math.min(300,5*Math.pow(2,ctx.retry++));
  clearTimeout(ctx.timer);ctx.timer=setTimeout(()=>flush(ctx),wait*1000);
}
async function refreshFromServer(ctx){
  let items;
  try{items=(await api('GET','/api/group/progress?child_id='+encodeURIComponent(ctx.child.id),undefined,{token:S.dev&&S.dev.token})).items||[];}
  catch(e){
    if(e.code==='GROUP_TOKEN_INVALID')endDevice(true);
    else if(e.code==='NOT_FOUND'&&S.ctx===ctx){deactivate();refreshDevice();}
    else if(isNet(e)&&(ctx.rtry=(ctx.rtry||0)+1)<=8){clearTimeout(ctx.rtimer);ctx.rtimer=setTimeout(()=>{if(S.ctx===ctx)refreshFromServer(ctx);},Math.min(120,10*ctx.rtry)*1000);}
    return null;
  }
  ctx.rtry=0;
  if(S.ctx!==ctx)return null;
  const onSrv=new Set();
  items.forEach(it=>{if(!it||typeof it.aul_id!=='string')return;const k=rkey(it);onSrv.add(k);ctx.recs[k]=mergeRec(ctx.recs[k],it);});
  Object.keys(ctx.recs).forEach(k=>{if(!onSrv.has(k))ctx.dirty.add(k);});
  writeCache(ctx);
  app.addRecords(Object.values(ctx.recs));
  app.softRender();
  flush(ctx);
  return items;
}
function activate(child){
  deactivate(true);
  const ctx={child:{id:child.id,nickname:child.nickname,avatar:child.avatar},recs:{},dirty:new Set(),busy:false,retry:0,timer:0,stop:false};
  const c=readCache(ctx.child);ctx.recs=c.recs;ctx.dirty=c.dirty;
  S.ctx=ctx;S.child={...ctx.child};
  SESS.set(DEV_CH,child.id);
  const lk='tb-cl:'+child.id,loc=jget(LOCAL,lk,{});
  const ov={get(k){return PROG_KEYS.includes(k)?null:(loc[k]==null?null:loc[k]);},
    set(k,v){if(PROG_KEYS.includes(k))scheduleChanged();else{loc[k]=v;LOCAL.set(lk,JSON.stringify(loc));}}};
  app.enterChild(ov);
  app.addRecords(Object.values(ctx.recs));
  applyClassOpen();
  setTimeout(flushAttempts,0);
  return refreshFromServer(ctx);
}
function deactivate(keepView){
  const ctx=S.ctx;
  clearTimeout(changeT);onChanged();
  if(ctx){clearTimeout(ctx.timer);clearTimeout(ctx.rtimer);flush(ctx,true);}
  if(S.child)app.leaveChild();
  S.ctx=null;S.child=null;
  if(!keepView)SESS.del(DEV_CH);
}
/* попытки задач тренажёра (решено, ошибки, подсказки) для кабинета учителя: очередь tb-att:<id>, без сети ждут следующей отправки */
let attBusy=false;
function queueAttempt(r){
  if(!S.ctx||!S.dev)return;
  const k='tb-att:'+S.ctx.child.id,q=jget(LOCAL,k,[]);
  q.push({puzzle_id:r.id,theme:r.theme,level:r.level,solved:!!r.solved,errors:Math.min(99,r.errors|0),hints:Math.min(99,r.hints|0)});
  LOCAL.set(k,JSON.stringify(q.slice(-500)));
  flushAttempts();
}
/* отчёт теста «Талдау» — тренеру; без сети ждёт в очереди tb-asq:<ребёнок> */
let asqBusy=false;
function queueAssessment(r){
  if(!S.ctx||!S.dev)return;
  const k='tb-asq:'+S.ctx.child.id,q=jget(LOCAL,k,[]);q.push({rating:r.rating,solved:r.solved,total:r.total,themes:r.themes});
  LOCAL.set(k,JSON.stringify(q.slice(-10)));flushAssessments();
}
async function flushAssessments(){
  if(asqBusy||!S.ctx||!S.dev)return;
  const id=S.ctx.child.id,k='tb-asq:'+id;asqBusy=true;
  try{for(;;){const q=jget(LOCAL,k,[]);if(!q.length)break;
    try{await api('POST','/api/group/assessment',{child_id:id,...q[0]},{token:S.dev.token});}catch(e){if(isNet(e)||e.code==='GROUP_TOKEN_INVALID')break;}
    const rest=jget(LOCAL,k,[]).slice(1);if(rest.length)LOCAL.set(k,JSON.stringify(rest));else LOCAL.del(k);}}
  finally{asqBusy=false;}
}
async function flushAttempts(){
  if(attBusy||!S.ctx||!S.dev)return;
  const id=S.ctx.child.id,k='tb-att:'+id;
  attBusy=true;
  try{
    for(;;){
      const q=jget(LOCAL,k,[]);if(!q.length)break;
      const part=q.slice(0,50);
      try{await api('POST','/api/group/attempt',{child_id:id,items:part},{token:S.dev.token});}
      catch(e){if(isNet(e))break;if(e.code==='GROUP_TOKEN_INVALID')break;}   /* неверные записи (BAD_REQUEST, NOT_FOUND, лимит) не повторяем */
      const rest=jget(LOCAL,k,[]).slice(part.length);
      if(rest.length)LOCAL.set(k,JSON.stringify(rest));else LOCAL.del(k);
    }
  }finally{attBusy=false;}
}
/* надстройка тренажёра для ребёнка группы «играющих»: задания сверху, итог каждой задачи — на сервер */
const HW_EXTRA={
  homeTop(){
    const d=S.dev,T=tx(),tr=window.TBTrainer;if(!d||!tr||!S.child)return '';
    const now=nowSec(),list=(d.homework||[]).filter(h=>Array.isArray(h.puzzle_ids)&&h.puzzle_ids.length);
    if(!list.length)return '';
    return list.map(h=>{
      const key=h.theme+'-'+h.level,sv=tr.solvedIds(key),n=h.puzzle_ids.filter(x=>sv[x]).length,m=h.puzzle_ids.length,full=n>=m,late=!full&&h.due_at<now;
      return `<section class="pt-hw${full?' done':''}" data-hwid="${esc(h.id)}"><div class="pt-hwh"><b>${esc(T.hwTitle)}</b><span class="chip">${esc(late?T.hwLate:T.hwDueTo(fmtDate(h.due_at)))}</span></div>
        <p class="pt-hwname">${esc(hwName(h))}</p><div class="row"><span class="pt-hwn">${esc(tr.text('solved')(n,m))}</span>
        ${full?`<b class="pt-hwok">${esc(T.hwKidDone)}</b>`:`<button type="button" class="btn btn-red" data-hwgo="${esc(h.id)}">${esc(T.hwContinue)}</button>`}</div></section>`;
    }).join('');
  },
  wire(e){
    const b=e.target.closest('[data-hwgo]');if(!b||!S.dev)return;
    const h=(S.dev.homework||[]).find(x=>x.id===b.dataset.hwgo);if(!h)return;
    window.TBTrainer.open(h.theme+'-'+h.level,{ids:h.puzzle_ids,tag:tx().hwTitle,doneText:tx().hwKidDone});
  },
  onResult(r){queueAttempt(r);},
  onAssessment(r){queueAssessment(r);},
  who(){return S.child?S.child.nickname:'';}
};
window.addEventListener('online',()=>{if(S.ctx){S.ctx.retry=0;flush(S.ctx);}flushAttempts();flushAssessments();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S.ctx)flush(S.ctx);});

async function pickChild(id){
  const d=S.dev;if(!d)return;
  const k=d.children.find(x=>x.id===id);if(!k)return;
  if(S.child&&S.child.id===id){app.go('map');return;}
  const items=await activate(k);
  api('POST','/api/group/pick',{child_id:id},{token:d.token}).catch(()=>{});
  refreshDevice();
  app.go('map');
  offerTransfer(k,items);
}
/* на устройстве уже есть гостевой прогресс: при первом выборе ребёнка предлагаем перенести его (молча не переносим) */
function offerTransfer(child,srvItems){
  const key='tb-dev-tr:'+child.id;
  if(LOCAL.get(key)==='1'||srvItems===null)return;
  const had=(srvItems||[]).length>0;
  const recs=app.guestRecords().filter(r=>r.status==='solved');
  if(had||!recs.length){return;}
  const T=tx();
  confirmDialog(T.trT,T.trD(recs.length,child.nickname),T.trYes,async()=>{
    LOCAL.set(key,'1');
    try{
      const all=app.guestRecords();
      for(let i=0;i<all.length;i+=500)await api('PUT','/api/group/progress',{child_id:child.id,items:all.slice(i,i+500).map(strip)},{token:S.dev&&S.dev.token});
      if(S.ctx&&S.ctx.child.id===child.id)refreshFromServer(S.ctx);
    }catch(e){app.toast(errText(e));}
  });
  const no=dlg&&dlg.querySelector('[data-x=no]');if(no){no.textContent=T.trNo;no.addEventListener('click',()=>LOCAL.set(key,'1'));}
}

/* кнопка «ребёнок» в шапке/меню: аватар и прозвище, нажатие → «Кім ойнайды?» («Басқа бала») */
const oldAuthOn=()=>!!(window.TBAuth&&window.TBAuth.enabled);   /* старая регистрация по email включена вручную: кнопкой «кто играет» управляет она */
function chrome(){
  if(!app||(oldAuthOn()&&!S.dev))return;
  const wc=$('#whoChip');if(!wc)return;
  const show=!!(S.dev&&S.child)&&app.view()!=='space'&&!document.documentElement.classList.contains('classmode');
  wc.hidden=!show;
  if(show){
    wc.innerHTML=`<span class="ax-av ax-av-s">${app.avatar(S.child.avatar)}</span><b>${esc(S.child.nickname)}</b>`;
    wc.title=tx().other;wc.setAttribute('aria-label',tx().other+': '+S.child.nickname);
  }
}
function whoChipClick(){if(S.dev){S.screen='who';S.msg=null;app.go('space');refreshDevice();}}

/* ================= режим класса (сценарий A: проектор, ТВ, интерактивная доска) ================= */
let CM=null;
function classPickHTML(){
  if(S.cab&&S.cab.space.track==='puzzles'&&window.TBTrainer)return classPickPz();
  const T=tx(),ls=app.lessons?app.lessons():[];
  const doneIds=((S.cab&&S.cab.class_auls)||[]).map(x=>x.replace(/^chess\./,''));
  if(!S.cab){loadCab();return `<p class="lead">${esc(T.loading)}</p>`;}
  let def=ls.findIndex(l=>!doneIds.includes(l.id));if(def<0)def=0;
  const sel=S.form.cmSel!=null?S.form.cmSel:def;
  return `<div class="sp-top">${backBtn('cab')}</div><h1>${esc(T.cmPick)}</h1>
   <div class="sp-auls" role="radiogroup">${ls.map((l,i)=>`<button type="button" role="radio" aria-checked="${i===sel}" class="sp-aul ${i===sel?'on':''} ${doneIds.includes(l.id)?'ok':''}" data-act="cmSel" data-i="${i}"><i>${doneIds.includes(l.id)?'✓':i+1}</i><span>${esc(aulName(i))}</span></button>`).join('')}</div>
   <button type="button" class="btn btn-red sp-big" data-act="classGo" data-i="${sel}">${esc(T.cmStart)}</button>`;
}
function classPickPz(){
  const T=tx(),tr=window.TBTrainer;
  return `<div class="sp-top">${backBtn('cab')}</div><h1>${esc(T.cmPickTheme)}</h1>
   ${tr.sections().map(([s,ths])=>`<h2 class="sp-h2">${esc(tr.text('sec')[s])}</h2><div class="sp-pzth">${ths.map(th=>`<div class="sp-pzrow"><b>${esc(tr.themeName(th))}</b><div class="sp-trk">${[1,2,3].map(n=>
     `<button type="button" class="btn" data-act="classPz" data-set="${th}-${n}">${esc(tr.levelName(n))}</button>`).join('')}</div></div>`).join('')}</div>`).join('')}`;
}
function onClickClass(e){
  const pz=e.target.closest('[data-act=classPz]');if(pz){beginPzClass(pz.dataset.set);return true;}
  const el=e.target.closest('[data-act=cmSel]');if(!el)return false;
  S.form.cmSel=+el.dataset.i;rerender();return true;
}
const fsOn=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
function goFull(){const r=document.documentElement;try{const p=(r.requestFullscreen||r.webkitRequestFullscreen||function(){}).call(r);if(p&&p.catch)p.catch(()=>{});}catch(e){}}
function leaveFull(){try{if(fsOn()){const p=(document.exitFullscreen||document.webkitExitFullscreen||function(){}).call(document);if(p&&p.catch)p.catch(()=>{});}}catch(e){}}

function beginClass(i){
  const ls=app.lessons();if(!ls[i])return;
  const first=!CM;
  if(first){
    CM={resume:S.child?{...S.child}:null};
    if(S.ctx)deactivate(true);
    document.documentElement.classList.add('classmode');
    app.setCompleteHook(onClassComplete);
    mountClassBars();
    goFull();
    document.addEventListener('fullscreenchange',syncFsBtn);
  }
  CM.i=i;CM.lid=ls[i].id;CM.done=false;CM.starsHidden=false;
  closeDone();
  app.leaveChild();app.enterChild({get:()=>null,set:()=>{}});   /* чистое временное состояние: гостевой и детский прогресс не меняются */
  app.setClassOpen([CM.lid]);
  app.openLesson(i);
  syncFsBtn();
}
/* режим класса для группы «играющих»: задача на большом экране, звёздочка ребёнку за решённую у доски задачу */
function beginPzClass(key){
  if(CM)return;
  CM={resume:S.child?{...S.child}:null,pz:key,lid:null,done:false,starsHidden:false};
  if(S.ctx)deactivate(true);
  document.documentElement.classList.add('classmode');
  mountClassBars();goFull();document.addEventListener('fullscreenchange',syncFsBtn);
  app.leaveChild();app.enterChild({get:()=>null,set:()=>{}});
  window.TBTrainer.open(key);
  syncFsBtn();
}
function mountClassBars(){
  const T=tx();
  const bar=document.createElement('div');bar.id='clsbar';bar.className='cls-bar';
  bar.innerHTML=`<button type="button" class="btn cls-btn" data-c="exit">${esc(T.cmExit)}</button>
   <button type="button" class="btn cls-btn" data-c="full" id="clsFull">${esc(T.cmFull)}</button>
   <span class="cls-sp"></span>
   <button type="button" class="btn cls-btn" data-c="finish">${esc(T.cmFinish)}</button>
   <button type="button" class="btn cls-btn" data-c="back">← ${esc(T.cmBack)}</button>
   <button type="button" class="btn btn-red cls-btn" data-c="next">${esc(T.cmNext)} →</button>`;
  document.body.appendChild(bar);
  bar.addEventListener('click',e=>{
    const b=e.target.closest('[data-c]');if(!b)return;
    const c=b.dataset.c;
    if(c==='exit')exitClass();else if(c==='full'){if(fsOn())leaveFull();else goFull();}
    else if(c==='finish')finishClass();else if(c==='back')classBack();else if(c==='next')classNext();
  });
  const st=document.createElement('div');st.id='clsstars';st.className='cls-stars';st.hidden=true;document.body.appendChild(st);
  st.addEventListener('click',onStarClick);
  CM.mo=new MutationObserver(checkSolved);CM.mo.observe(document.getElementById('app'),{childList:true,subtree:true});
  window.addEventListener('keydown',classKey,true);
}
function syncFsBtn(){const b=document.getElementById('clsFull');if(b)b.hidden=fsOn();}
function classKey(e){
  if(!CM||document.getElementById('clsdone'))return;
  if(e.target&&/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
  if(e.key==='ArrowRight'||e.key==='PageDown'){e.preventDefault();classNext();}
  else if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();classBack();}
}
const clickEl=sel=>{const e=document.querySelector(sel);if(e&&!e.disabled){e.click();return true;}return false;};   /* кнопки страницы в режиме класса скрыты CSS, но нажимаются: листает панель внизу */
/* «Артқа» и «Келесі» листают те же шаги, что и обычный аул: ертегі → түсіндірме → есептер */
function classBack(){
  if(CM&&CM.pz){const d=window.TBTrainer.debug();if(d&&d.i>0)window.TBTrainer.goto(d.i-1);return;}
  if(clickEl('#sPrev'))return;
  if(clickEl('#cPrev'))return;
  const cur=document.querySelector('.steps button[aria-current=step]');
  if(cur){const i=+cur.dataset.go;if(i>0)clickEl(`.steps button[data-go="${i-1}"]`);}
}
function classNext(){
  if(CM&&CM.pz){clickEl('#ptNext');return;}
  if(clickEl('#sNext'))return;
  if(document.getElementById('storyDone')){finishClass();return;}
  if(clickEl('#cNext'))return;
  const go=document.querySelector('#lpage .row [data-go]');
  if(go){go.click();return;}
  if(clickEl('#auNext'))return;
  finishClass();
}
function onClassComplete(){finishClass();}
/* после решённой задачи — ряд аватаров: учитель нажимает на ребёнка, который решал у доски; можно пропустить */
function checkSolved(){
  if(!CM||CM.done||!S.cab||S.cab.space.type!=='group')return;
  const bar=document.getElementById('clsstars');if(!bar)return;
  const pzd=CM.pz&&window.TBTrainer.debug();
  const solved=CM.pz?!!(pzd&&pzd.phase==='done'):!!document.querySelector('#lpage .feel,#lpage #qDone');
  if(CM.pz&&pzd&&CM.pzI!==pzd.i){CM.pzI=pzd.i;CM.starsHidden=false;}
  if(!solved){if(!bar.hidden){bar.hidden=true;}CM.starsHidden=false;return;}
  if(CM.starsHidden||!bar.hidden)return;
  const T=tx(),kids=S.cab.children;
  if(!kids.length)return;
  bar.innerHTML=`<b>${esc(T.cmStar)}</b><div class="cls-kids">${kids.map(k=>`<button type="button" class="cls-kid" data-id="${esc(k.id)}">${avatarHTML(k.avatar,'ax-av-l')}<span>${esc(k.nickname)}</span><i hidden>★</i></button>`).join('')}</div><button type="button" class="btn cls-btn" data-s="skip">${esc(T.cmSkip)}</button>`;
  bar.hidden=false;
}
async function onStarClick(e){
  const bar=document.getElementById('clsstars');
  if(e.target.closest('[data-s=skip]')){CM.starsHidden=true;bar.hidden=true;return;}
  const k=e.target.closest('.cls-kid');if(!k)return;
  try{
    await api('POST','/api/space/class/star',{child_id:k.dataset.id,aul_id:CM.pz?'pz.'+CM.pz:'chess.'+CM.lid},cred());
    const c=S.cab.children.find(x=>x.id===k.dataset.id);if(c)c.stars=(c.stars|0)+1;
    k.classList.add('given');const st=k.querySelector('i');if(st)st.hidden=false;
    CM.starsHidden=true;setTimeout(()=>{if(bar)bar.hidden=true;},900);
  }catch(err){app.toast(errText(err));}
}
async function finishClass(){
  if(!CM||CM.done)return;
  CM.done=true;
  const bar=document.getElementById('clsstars');if(bar)bar.hidden=true;
  if(!CM.pz){try{const r=await api('POST','/api/space/class/done',{aul_id:'chess.'+CM.lid},cred());if(S.cab)S.cab.class_auls=r.class_auls;}
  catch(e){app.toast(errText(e));}}
  showDone();
}
function showDone(){
  const T=tx(),ls=app.lessons();
  const doneIds=((S.cab&&S.cab.class_auls)||[]).map(x=>x.replace(/^chess\./,''));
  const nextI=ls.findIndex((l,i)=>i>CM.i&&!doneIds.includes(l.id));
  const next=nextI>=0?nextI:ls.findIndex(l=>!doneIds.includes(l.id));
  const o=document.createElement('div');o.id='clsdone';o.className='cls-done';
  o.innerHTML=CM.pz?`<div class="cls-donec" role="dialog" aria-modal="true" aria-labelledby="clsdh"><h2 id="clsdh">${esc(T.cmCheers)}</h2><div class="row"><button type="button" class="btn btn-red cls-btn" data-c="cab">${esc(T.cmToCab)}</button></div></div>`
  :`<div class="cls-donec" role="dialog" aria-modal="true" aria-labelledby="clsdh"><h2 id="clsdh">${esc(T.cmCheers)}</h2><p>${esc(T.cmProg(doneIds.filter(id=>ls.some(l=>l.id===id)).length))}</p>
   <div class="row">${next>=0?`<button type="button" class="btn btn-red cls-btn" data-c="again" data-i="${next}">${esc(T.cmAgain)}</button>`:''}<button type="button" class="btn cls-btn" data-c="cab">${esc(T.cmToCab)}</button></div></div>`;
  document.body.appendChild(o);
  o.addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b)return;if(b.dataset.c==='again')beginClass(+b.dataset.i);else exitClass();});
  const f=o.querySelector('.btn-red')||o.querySelector('button');if(f)f.focus();
}
function closeDone(){const o=document.getElementById('clsdone');if(o)o.remove();}
function exitClass(){
  if(!CM)return;
  const resume=CM.resume;
  if(CM.mo)CM.mo.disconnect();
  window.removeEventListener('keydown',classKey,true);
  document.removeEventListener('fullscreenchange',syncFsBtn);
  ['clsbar','clsstars','clsdone'].forEach(id=>{const e=document.getElementById(id);if(e)e.remove();});
  document.documentElement.classList.remove('classmode');
  leaveFull();
  app.setCompleteHook(null);
  CM=null;
  app.leaveChild();
  applyClassOpen();
  if(resume&&S.dev){const k=S.dev.children.find(x=>x.id===resume.id);if(k)activate(k);}
  S.screen='cab';S.cab=null;S.msg=null;
  app.go('space');
}

/* ================= вход в раздел и запуск ================= */
function open(kind){
  if(kind==='join'){S.screen=S.dev?'who':'join';S.msg=null;S.form={};app.go('space');if(S.dev)refreshDevice();return;}
  {   /* без примера для взрослых (P4): кабинет открывается сразу */
    S.kind=kind;S.sid=null;S.cab=null;S.cabErr='';S.msg=null;S.form={};
    const m=meta();
    S.screen=getKey()&&m&&kindOfType(m.type)===kind?'cab':'choose';
    app.go('space');
  }
}
let booting=false;
function wantsWho(){const d=jget(LOCAL,DEV_K,null);return devValid(d)&&!SESS.get(DEV_CH);}
function init(bridge){
  app=bridge;
  const root=document.getElementById('app');
  root.addEventListener('click',e=>{if(app.view()!=='space')return;if(S.screen==='classpick'&&onClickClass(e))return;onClick(e);});
  root.addEventListener('input',e=>{if(app.view()==='space')onInput(e);});
  root.addEventListener('submit',e=>{if(app.view()==='space')onSubmit(e);});
  const wc=$('#whoChip');if(wc){const prev=oldAuthOn()?wc.onclick:null;wc.onclick=e=>{if(S.dev||!prev)whoChipClick();else prev(e);};}
  booting=true;
  if(loadDevice()){
    applyClassOpen();
    const ch=SESS.get(DEV_CH),k=ch&&S.dev.children.find(x=>x.id===ch);
    if(k){activate(k);refreshDevice();}else{S.screen='who';refreshDevice();}   /* трек, дети и задания группы могли измениться */
  }
  booting=false;
}
function toAccount(){S.sid=null;S.cab=null;S.msg=null;if(window.TBAuth&&TBAuth.openAccount)TBAuth.openAccount();else app.go('map');}
/* кабинет группы, привязанной к аккаунту учителя (вход по сессии, без ключа) */
/* «Аккаунтқа байланыстыру»: вошедший взрослый — сразу; иначе ключ ждёт в sessionStorage, после входа auth.js вызывает TBSpace.linked */
function linkAcc(){
  const key=getKey();if(!key)return;
  const u=window.TBAuth&&TBAuth.user?TBAuth.user():null;
  if(!u){SESS.set('tb-link-key',key);if(window.TBAuth&&TBAuth.openAccount)TBAuth.openAccount();return;}
  run(async()=>{const r=await api('POST','/api/space/link',{key});linked(r.group,key);});
}
function linked(g,key){
  if(!g)return;
  if(getKey()===key){LOCAL.del(KEY_K);LOCAL.del(META_K);}   /* ключ на этом устройстве больше не нужен: вход через аккаунт */
  openAccountGroup(g.id,g.type);setMsg(tx().linkDone,false);
}
function openAccountGroup(id,type){S.sid=String(id);S.kind=type==='family'?'parent':'teacher';S.cab=null;S.cabErr='';S.msg=null;S.form={};S.hwForm=false;S.screen='cab';app.go('space');}
/* «Жылдам» (hype.js): ребёнок на устройстве группы или семьи — токен устройства и id ребёнка */
function hypeWho(){return S.dev&&S.ctx?{kind:'kid',child_id:S.ctx.child.id,token:S.dev.token,group:S.dev.name,gtype:S.dev.type}:null;}
window.TBSpace={init,render,chrome,open,openAccountGroup,linked,wantsWho,hypeWho,version:1};
})();
