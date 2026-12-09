/* Taiburyl v2: лендинг (первый экран нового посетителя, view = intro).
   Возвращающиеся посетители, дети групп и вошедшие взрослые лендинг не видят (redesign.js → isNewVisitor).
   Гость не делает запросов к /api: тарифы берутся из статического plans.json.
   Все цифры реальные: 2808 задач Lichess (CC0), 13 тем тренажёра, 2 языка. Карточки справа — живая задача и примеры экранов. */
(function(){
'use strict';
const V=()=>window.TBV2,esc=s=>V().esc(s),ic=(n,c)=>V().icon(n,c);

const TX={
kz:{
  nav:[['puzzles','Есептер'],['openings','Дебюттер'],['games','Партиялар'],['teachers','Мұғалімдерге'],['pricing','Бағасы']],
  soon:'жақында',login:'Кіру',start:'Тегін бастау',langAria:'Тіл',menu:'Мәзір',close:'Жабу',
  h1a:'Шахматты қазақша үйрен — ',h1b:'өз қарқыныңмен',h1c:'.',
  sub:'2800+ есеп, дебюттер және 10 минуттық деңгей тесті. Балаларға, ересектерге және шахмат мектептеріне.',
  ctaLevel:'Деңгейімді анықтау',ctaTeacher:'Мен мұғаліммін',
  doorsAria:'Кім үшін?',
  doors:[['kids','Балаға (5–9 жас)','ертегі жолы','baby'],['self','Өзім үшін','есептер, Жылдам, дебюттер','puzzle'],['teacher','Мұғалімге','тіркелу: топтар, тапсырмалар','school']],
  codeLink:'Мен оқушымын — кодты енгізу',
  nums:['2800+ есеп','13 тақырып','2 тіл'],
  c1e:'Тактика · Айыр',c1t:'Ақтардың жүрісі. Шах беріп, бірден екі фигураға шабуыл жаса.',c1b:'Шешу',c1a:'Позиция: ақ ат g3-те, қара патша e7-де, қара тура h6-да',
  c2e:'Деңгей тесті',c2w:'Әлсіз тұс: байлау, соңғы қатардағы мат',c2m:'12 есеп · 10 минут',ex:'Мысал',
  c3e:'Мұғалім кабинеті',c3g:'5Б тобы',c3h:['Оқушы','Деңгей','Шешілді'],c3hw:'Тапсырма: Айыр, 10 есеп · жұмаға дейін',
  audT:'Кімге арналған',
  aud:[
    {k:'adults',t:'Ересектерге',d:'Деңгей тесті, 13 тақырып бойынша есептер және дебюттер. Жоспар сенің әлсіз тұстарыңнан құрылады.',b:'Деңгейімді анықтау',a:'level'},
    {k:'kids',t:'Балаларға',d:'5–9 жастағы балалар фигуралардың жүрісін қазақ ертегілері арқылы үйренеді. Баланың аккаунты жоқ: тек аты не лақап ат және сурет.',b:'Ертегілер жолын ашу',a:'kids',b2:'Кодпен кіру',a2:'code'},
    {k:'schools',t:'Мектептерге',d:'Мұғалімге: топтар, оқушылардың прогресі, үй тапсырмасы және сынып режимі. 2 апта тегін пилот.',b:'Мұғалім ретінде тіркелу',a:'teacher',b2:'WhatsApp-қа жазу',a2:'wa'}],
  priceT:'Бағасы',priceLead:'Есептер, дебюттер мен ертегілердің негізгі бөлігі тегін. Толық мүмкіндіктер — жазылыммен.',priceAll:'Толығырақ',
  perMonth:'₸/ай',perYear:p=>`немесе ${p} ₸/жыл`,free:'Тегін',freeD:'Күніне 10 есеп, 3 дебют, айына 1 тест, ертегілер жолы толық',
  pn:{personal:'Жеке',family:'Отбасы',coach:'Топ'},
  pd:{personal:'Шексіз есептер мен тесттер, барлық дебюттер, жоспар мен тарих',family:'Ата-ана аккаунты және 3 балаға дейін, әрқайсысының прогресі',coach:'Мұғалімге: 10 балаға дейінгі топ, тапсырмалар, сынып режимі'},
  founder:n=>`Алғашқы ${n} адамға құрылтайшы бағасы`,tbd:'Бағасы нақтыланады',partner:'Серіктес мектептерге бірінші жылы −50%',
  faqT:'Жиі қойылатын сұрақтар',
  faq:[
    ['Тіркелу міндетті ме?','Жоқ. Есептер, дебюттер және ертегілер тіркелусіз ашық. Аккаунт прогресті сақтап, басқа құрылғыда жалғастыру үшін керек.'],
    ['Балалар туралы қандай деректер сақталады?','Балаларда аккаунт, email және құпия сөз жоқ. Ересек тек баланың атын (тегінсіз, мысалы «Әли Б.») не тізімнен лақап ат, суретін көрсетеді; прогресс сақталады. Аты тек өз тобында не отбасында көрінеді, жарияланбайды және баламен бірге өшіріледі. Туған күні, телефоны сұралмайды.'],
    ['Деңгей тесті қалай өтеді?','12 есеп, 10 минут. Әр жауаптан кейін келесі есеп деңгейіңе қарай таңдалады. Соңында шамамен рейтинг, әлсіз тақырыптар және жоспар шығады.'],
    ['Төлем қалай жасалады?','Қазір сайтта онлайн төлем қабылданбайды — жақында қосылады. Тариф туралы WhatsApp-қа жазыңыз, тегін деңгей бәріне ашық.'],
    ['Мектепке пилот бар ма?','Иә, 2 апта тегін. WhatsApp-қа жазыңыз, топты бірге ашамыз.']],
  foot:{priv:'Құпиялылық саясаты',lic:'Лицензиялар',wa:'WhatsApp',mail:'Пошта'},
  loginMenu:[['account','Аккаунтқа кіру','Ересектерге: email немесе Google'],['code','Кодпен кіру','Балаларға: мұғалім берген 6 таңбалы код']],
  waText:'Сәлеметсіз бе! Taiburyl туралы сұрағым бар: мектепке 2 апталық пилот.'
},
ru:{
  nav:[['puzzles','Задачи'],['openings','Дебюты'],['games','Партии'],['teachers','Учителям'],['pricing','Цены']],
  soon:'скоро',login:'Войти',start:'Начать бесплатно',langAria:'Язык',menu:'Меню',close:'Закрыть',
  h1a:'Учи шахматы на казахском — ',h1b:'в своём темпе',h1c:'.',
  sub:'2800+ задач, дебюты и 10-минутный тест уровня. Для детей, взрослых и шахматных школ.',
  ctaLevel:'Узнать свой уровень',ctaTeacher:'Я учитель',
  doorsAria:'Для кого?',
  doors:[['kids','Ребёнку (5–9 лет)','путь сказок','baby'],['self','Для себя','задачи, Жылдам, дебюты','puzzle'],['teacher','Учителю','регистрация: группы, задания','school']],
  codeLink:'Я ученик — ввести код',
  nums:['2800+ задач','13 тем','2 языка'],
  c1e:'Тактика · Вилка',c1t:'Ход белых. Объявите шах и атакуйте сразу две фигуры.',c1b:'Решить',c1a:'Позиция: белый конь на g3, чёрный король на e7, чёрная ладья на h6',
  c2e:'Тест уровня',c2w:'Слабое место: связка, мат по последней горизонтали',c2m:'12 задач · 10 минут',ex:'Пример',
  c3e:'Кабинет учителя',c3g:'Группа 5Б',c3h:['Ученик','Уровень','Решено'],c3hw:'Задание: вилка, 10 задач · до пятницы',
  audT:'Для кого',
  aud:[
    {k:'adults',t:'Взрослым',d:'Тест уровня, задачи по 13 темам и дебюты. План строится по вашим слабым местам.',b:'Узнать свой уровень',a:'level'},
    {k:'kids',t:'Детям',d:'Дети 5–9 лет учат ходы фигур через казахские сказки. У ребёнка нет аккаунта: только имя или ник и картинка.',b:'Открыть путь сказок',a:'kids',b2:'Войти по коду',a2:'code'},
    {k:'schools',t:'Школам',d:'Для учителя: группы, прогресс учеников, домашние задания и режим класса. 2 недели бесплатного пилота.',b:'Регистрация учителя',a:'teacher',b2:'Написать в WhatsApp',a2:'wa'}],
  priceT:'Цены',priceLead:'Основная часть задач, дебютов и сказок бесплатна. Все возможности — по подписке.',priceAll:'Подробнее',
  perMonth:'₸/мес',perYear:p=>`или ${p} ₸/год`,free:'Бесплатно',freeD:'10 задач в день, 3 дебюта, 1 тест в месяц, путь сказок целиком',
  pn:{personal:'Личный',family:'Семья',coach:'Группа'},
  pd:{personal:'Задачи и тесты без ограничений, все дебюты, план и история',family:'Аккаунт родителя и до 3 детей, у каждого свой прогресс',coach:'Для учителя: группа до 10 детей, задания, режим класса'},
  founder:n=>`Цена основателя для первых ${n} человек`,tbd:'Цена уточняется',partner:'Школам-партнёрам первый год −50%',
  faqT:'Частые вопросы',
  faq:[
    ['Нужна ли регистрация?','Нет. Задачи, дебюты и сказки открыты без регистрации. Аккаунт нужен, чтобы сохранять прогресс и продолжать на другом устройстве.'],
    ['Какие данные о детях хранятся?','У детей нет аккаунтов, email и паролей. Взрослый указывает только имя ребёнка (без фамилии, например «Әли Б.») или ник из списка и картинку; сохраняется прогресс. Имя видно только в его группе или семье, не публикуется и удаляется вместе с ребёнком. Дата рождения и телефон не запрашиваются.'],
    ['Как проходит тест уровня?','12 задач, 10 минут. После каждого ответа следующая задача подбирается под ваш уровень. В конце — примерный рейтинг, слабые темы и план.'],
    ['Как оплатить?','Сейчас оплата на сайте не принимается — скоро появится. По тарифам пишите в WhatsApp, бесплатный уровень открыт всем.'],
    ['Есть ли пилот для школ?','Да, 2 недели бесплатно. Напишите в WhatsApp, откроем группу вместе.']],
  foot:{priv:'Политика конфиденциальности',lic:'Лицензии',wa:'WhatsApp',mail:'Почта'},
  loginMenu:[['account','Войти в аккаунт','Для взрослых: email или Google'],['code','Войти по коду','Для детей: 6-значный код от учителя']],
  waText:'Здравствуйте! Вопрос о Taiburyl: 2-недельный пилот для школы.'
}};

/* живая задача на карточке: реальная позиция из puzzles/fork-1.json (Lichess LMAZZ, CC0).
   Чёрные только что сыграли Th8–h6; ход белых Кg3–f5+ — вилка короля e7 и ладьи h6 */
const DEMO={set:'fork-1',id:'LMAZZ',before:'r6r/1b2kp2/1q1p1n2/ppp5/3pP3/PP3QN1/1P3PPP/2KR3R b - - 1 19',
  after:'r7/1b2kp2/1q1p1n1r/ppp5/3pP3/PP3QN1/1P3PPP/2KR3R w - - 2 20',from:'h8',to:'h6',hint:['g3','f5']};
const C2_RATING=1430;   /* пример экрана (подписан «Мысал / Пример») */
const C3_ROWS=[['Барыс',1320,57],['Тұлпар',1180,42],['Қыран',960,31]];

let plans=null,plansBusy=false,X=null,menuOpen=false,loginOpen=false;
const L=()=>X&&X.lang()==='ru'?'ru':'kz';
const T=()=>TX[L()];
const fmt=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ');

function loadPlans(){
  if(plans||plansBusy)return;plansBusy=true;
  fetch('plans.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(j=>{plans=j;plansBusy=false;const s=document.getElementById('lpPrice');if(s)s.outerHTML=priceHTML();},()=>{plansBusy=false;});
}
function priceHTML(){
  const t=T();
  const card=(name,price,desc,extra,cls)=>`<div class="lp-pc v-card${cls?' '+cls:''}"><h3>${esc(name)}</h3><p class="lp-pp">${price}</p><p class="v-muted">${esc(desc)}</p>${extra?`<p class="lp-pnote">${esc(extra)}</p>`:''}</div>`;
  let cards=card(t.free,`<b>0</b> <span>${esc(t.perMonth)}</span>`,t.freeD,'');
  if(plans)plans.plans.forEach(p=>{
    const price=p.price_kzt==null?`<span class="lp-tbd">${esc(t.tbd)}</span>`:`<b>${fmt(p.price_kzt)}</b> <span>${esc(t.perMonth)}</span>`;
    const extra=p.founder_price_kzt?`${t.founder(p.founder_limit)}: ${fmt(p.founder_price_kzt)} ${t.perMonth}`:p.partner_price_kzt?`${t.partner}: ${fmt(p.partner_price_kzt)} ${t.perMonth}`:p.price_year_kzt?t.perYear(fmt(p.price_year_kzt)):'';
    cards+=card(t.pn[p.id]||p.id,price,t.pd[p.id]||'',extra,p.id==='personal'?'lp-pc--main':'');
  });
  return `<div class="lp-prices" id="lpPrice">${cards}</div>`;
}

function heroCards(){
  const t=T(),B=V().board;
  const c1=`<div class="lp-hc lp-hc1 v-card"><div class="lp-hcb" id="lpDemo">${B(DEMO.before,{from:'',hl:[],label:t.c1a})}</div>
    <div class="lp-hct"><span class="v-eyebrow">${esc(t.c1e)}</span><p>${esc(t.c1t)}</p><button type="button" class="v-btn v-btn--primary v-btn--sm" data-lp="demo">${esc(t.c1b)}</button></div></div>`;
  const c2=`<div class="lp-hc lp-hc2 v-card v-card--ink"><span class="lp-ex">${esc(t.ex)}</span><span class="v-eyebrow">${esc(t.c2e)}</span>
    <p class="lp-big">≈${C2_RATING}</p><p>${esc(t.c2w)}</p><p class="lp-small">${esc(t.c2m)}</p></div>`;
  const c3=`<div class="lp-hc lp-hc3 v-card"><span class="lp-ex lp-ex--l">${esc(t.ex)}</span><span class="v-eyebrow">${esc(t.c3e)} · ${esc(t.c3g)}</span>
    <table class="lp-tbl"><thead><tr>${t.c3h.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
    <tbody>${C3_ROWS.map(([n,r,s])=>`<tr><td>${esc(n)}</td><td>≈${r}</td><td>${s}</td></tr>`).join('')}</tbody></table>
    <p class="lp-small v-muted">${esc(t.c3hw)}</p></div>`;
  return `<div class="lp-cards" aria-label="${esc(t.ex)}">${c1}${c2}${c3}</div>`;
}

function header(){
  const t=T(),lg=L();
  const nav=t.nav.map(([k,l])=>k==='games'?`<span class="lp-navi lp-soon" aria-disabled="true">${esc(l)} <small>${esc(t.soon)}</small></span>`
    :k==='pricing'?`<a class="lp-navi" href="/pricing">${esc(l)}</a>`:`<button type="button" class="lp-navi" data-lp="${k}">${esc(l)}</button>`).join('');
  return `<header class="lp-head"><div class="lp-wrap lp-headin">
    ${V().brand('button','type="button" data-lp="top" aria-label="Taiburyl"')}
    <nav class="lp-nav" aria-label="${esc(t.menu)}">${nav}</nav>
    <div class="lp-right">
      <div class="lp-lang" role="group" aria-label="${esc(t.langAria)}"><button type="button" data-lg="kz" aria-pressed="${lg==='kz'}">ҚАЗ</button><span aria-hidden="true">·</span><button type="button" data-lg="ru" aria-pressed="${lg==='ru'}">РУС</button></div>
      <div class="lp-login"><button type="button" class="v-btn v-btn--sm lp-loginb" data-lp="login" aria-expanded="${loginOpen}" aria-haspopup="true">${esc(t.login)}</button>
        ${loginOpen?`<div class="lp-pop v-card" role="menu">${t.loginMenu.map(([k,a,b])=>`<button type="button" role="menuitem" data-lp="in-${k}"><b>${esc(a)}</b><small>${esc(b)}</small></button>`).join('')}</div>`:''}</div>
      <button type="button" class="v-btn v-btn--primary v-btn--sm lp-startb" data-lp="start">${esc(t.start)}</button>
      <button type="button" class="lp-burger" data-lp="menu" aria-expanded="${menuOpen}" aria-label="${esc(menuOpen?t.close:t.menu)}">${ic(menuOpen?'x':'menu')}</button>
    </div></div>
    ${menuOpen?`<nav class="lp-mnav lp-wrap" aria-label="${esc(t.menu)}">${nav}<button type="button" class="v-btn v-btn--primary v-btn--block" data-lp="start">${esc(t.start)}</button></nav>`:''}</header>`;
}

function render(root,bridge){
  X=bridge;loadPlans();
  const t=T(),wa=`https://wa.me/${plans?plans.contacts.whatsapp:'77067037054'}?text=${encodeURIComponent(t.waText)}`;
  root.innerHTML=`<div class="lp" lang="${L()==='ru'?'ru':'kk'}">${header()}
  <main>
  <section class="lp-hero lp-wrap">
    <div class="lp-heroL">
      <h1>${esc(t.h1a)}<em class="acc">${esc(t.h1b)}</em>${esc(t.h1c)}</h1>
      <p class="lp-sub">${esc(t.sub)}</p>
      <div class="lp-doors" role="group" aria-label="${esc(t.doorsAria)}">${t.doors.map(([k,a,b,i])=>`<button type="button" class="lp-door v-card" data-lp="${k}">${ic(i,'lp-dico')}<b>${esc(a)}</b><span>${esc(b)}</span>${ic('arrow-right','lp-darr')}</button>`).join('')}</div>
      <p class="lp-codel"><button type="button" class="v-link" data-lp="code">${esc(t.codeLink)}</button></p>
      <p class="lp-nums">${t.nums.map(esc).join('<span aria-hidden="true"> · </span>')}</p>
    </div>
    <div class="lp-heroR">${heroCards()}</div>
  </section>
  <section class="lp-sec lp-wrap" id="lpAud" aria-labelledby="lpAudT"><h2 id="lpAudT">${esc(t.audT)}</h2>
    <div class="lp-aud">${t.aud.map(a=>`<article class="v-card lp-au" id="lp-${a.k}"><h3>${esc(a.t)}</h3><p class="v-muted">${esc(a.d)}</p>
      <div class="lp-aub"><button type="button" class="v-btn v-btn--primary" data-lp="${a.a}">${esc(a.b)}</button>${a.b2?(a.a2==='wa'?`<a class="v-btn" href="${esc(wa)}" target="_blank" rel="noopener">${esc(a.b2)}</a>`:`<button type="button" class="v-btn" data-lp="${a.a2}">${esc(a.b2)}</button>`):''}</div></article>`).join('')}</div></section>
  <section class="lp-sec lp-wrap" aria-labelledby="lpPriceT"><div class="lp-sech"><h2 id="lpPriceT">${esc(t.priceT)}</h2><a class="v-link" href="/pricing">${esc(t.priceAll)}</a></div>
    <p class="v-muted lp-lead">${esc(t.priceLead)}</p>${priceHTML()}</section>
  <section class="lp-sec lp-wrap" aria-labelledby="lpFaqT"><h2 id="lpFaqT">${esc(t.faqT)}</h2>
    <div class="lp-faq">${t.faq.map(([q,a])=>`<details><summary>${esc(q)}${ic('chevron-right','lp-chev')}</summary><p>${esc(a)}</p></details>`).join('')}</div></section>
  </main>
  <footer class="lp-foot"><div class="lp-wrap lp-footin">${V().brand('span','')}
    <div class="lp-flinks"><a href="mailto:hello@taiburyl.com">hello@taiburyl.com</a><a href="${esc(wa)}" target="_blank" rel="noopener">${esc(t.foot.wa)}: +7 706 703 70 54</a>
    <a href="privacy.html#${L()==='ru'?'ru':'kk'}">${esc(t.foot.priv)}</a><a href="licenses.html">${esc(t.foot.lic)}</a></div></div></footer></div>`;
  wire(root);animDemo();
}

/* живая доска: ход чёрных Th8–h6, затем подсветка коня g3 и клетки f5 */
let demoT=null;
function animDemo(){
  clearTimeout(demoT);
  const RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const box=()=>document.getElementById('lpDemo');
  const lab=T().c1a;
  const show=()=>{const b=box();if(b)b.innerHTML=V().board(DEMO.after,{from:DEMO.from,to:DEMO.to,label:lab});
    demoT=setTimeout(()=>{const c=box();if(c)c.innerHTML=V().board(DEMO.after,{hl:DEMO.hint,label:lab,cls:'v-board--hint'});},RM?0:1600);};
  if(RM)show();else demoT=setTimeout(show,900);
}

function leave(){if(window.TBR&&TBR.markIntroSeen)TBR.markIntroSeen();menuOpen=false;loginOpen=false;clearTimeout(demoT);}
function act(k){
  const A=window.TBAuth,Sp=window.TBSpace;
  switch(k){
    case 'top':window.scrollTo({top:0,behavior:'smooth'});return;
    case 'menu':menuOpen=!menuOpen;loginOpen=false;rerender();return;
    case 'login':loginOpen=!loginOpen;rerender();return;
    case 'start':leave();if(A&&A.openRegister)A.openRegister();return;
    case 'teacher':leave();if(A&&A.openRegister)A.openRegister('teacher');return;
    case 'in-account':leave();if(A)A.openAccount();return;
    case 'in-code':case 'code':leave();if(Sp)Sp.open('join');return;
    case 'teachers':menuOpen=false;rerender();{const el=document.getElementById('lp-schools');if(el)el.scrollIntoView({behavior:'smooth',block:'center'});}return;
    case 'level':leave();X.startTrack('puzzles',()=>{if(window.TBAssess)TBAssess.open();});return;
    case 'puzzles':leave();X.startTrack('puzzles',()=>{if(window.TBTrainer)TBTrainer.showThemes();});return;
    case 'openings':leave();X.startTrack('puzzles',()=>{if(window.TBOpenings)TBOpenings.open();});return;
    case 'demo':leave();X.startTrack('puzzles',()=>{if(window.TBTrainer)TBTrainer.open(DEMO.set,{startId:DEMO.id});});return;
    case 'kids':leave();X.startTrack('tales');return;
    case 'self':leave();X.startTrack('puzzles');return;
  }
}
let rootRef=null;
function rerender(){if(rootRef&&X)render(rootRef,X);}
function wire(root){
  rootRef=root;
  root.onclick=e=>{
    const lg=e.target.closest('[data-lg]');if(lg){if(lg.dataset.lg!==X.lang())X.setLang(lg.dataset.lg);return;}
    const b=e.target.closest('[data-lp]');if(b){e.preventDefault();act(b.dataset.lp);return;}
    if(loginOpen&&!e.target.closest('.lp-login')){loginOpen=false;rerender();}
  };
  root.onkeydown=e=>{if(e.key==='Escape'&&(loginOpen||menuOpen)){loginOpen=false;menuOpen=false;rerender();}};
}
window.TBLanding={render,text:k=>T()[k]};
})();
