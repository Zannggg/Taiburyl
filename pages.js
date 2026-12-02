/* Taiburyl v2: отдельные страницы — /pricing (тарифы; онлайн-оплаты пока нет — связь через WhatsApp), /admin (тарифы вручную), /admin/stats (статистика).
   Язык — общий с сайтом (localStorage tb-lang: kz | ru). Админка работает только для id аккаунтов из переменной ADMIN_USER_IDS:
   сервер отвечает 404 всем остальным, страница тогда просит войти на сайте. Никаких внешних библиотек; график — SVG вручную. */
(function(){
'use strict';
const V=window.TBV2,esc=V.esc,ic=(n,c)=>V.icon(n,c);
const page=document.body.dataset.page,root=document.getElementById('pg');
const lget=k=>{try{return localStorage.getItem(k);}catch(e){return null;}};
const lset=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
let lang=lget('tb-lang')==='ru'?'ru':'kz';
const WA='77067037054',WA_SHOW='+7 706 703 70 54';
const fmt=n=>String(n==null?'—':n).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
const fmtDate=t=>{const d=new Date((t+5*3600)*1000);return `${String(d.getUTCDate()).padStart(2,'0')}.${String(d.getUTCMonth()+1).padStart(2,'0')}.${d.getUTCFullYear()}`;};

const TX={
kz:{
  back:'Сайтқа',login:'Кіру',
  pr:{title:'Бағасы',lead:'Тегін деңгейден бастаңыз. Жазылымды кез келген уақытта қосуға болады.',perMonth:'₸/ай',perYear:p=>`немесе ${p} ₸/жыл`,free:'Тегін',
    names:{personal:'Жеке',family:'Отбасы',coach:'Топ'},
    who:{free:'Барлығына',personal:'Ересектерге (18 жастан)',family:'Ата-аналарға',coach:'Мұғалімдерге'},
    feats:{free:['Күніне 10 есеп','3 дебют','Айына 1 деңгей тесті','Балаларға ертегілер жолы толық'],
      personal:['Шексіз есептер (2800+)','Барлық дебюттер','Деңгей тесті шектеусіз','Жеке жоспар және прогресс тарихы'],
      family:['Ата-ана аккаунты','3 балаға дейін, әрқайсысының прогресі бөлек','«Жеке» тарифтің барлық мүмкіндігі'],
      coach:['10 балаға дейінгі топ','Үй тапсырмасы және нәтижелері','Сынып режимі','Топтың әлсіз тақырыптары']},
    founder:(p,n)=>`Алғашқы ${n} адамға құрылтайшы бағасы: ${p} ₸/ай`,tbd:'Бағасы нақтыланады',partner:p=>`Серіктес мектептерге бірінші жылы −50%: ${p} ₸/ай`,
    payT:'Төлем жақында қосылады',payD:'Қазір сайтта онлайн төлем қабылданбайды. Тариф туралы сұрағыңыз болса, бізге жазыңыз.',
    contactB:'Хабарласу',
    schoolT:'Мектептерге',schoolD:'2 апта тегін пилот: топ ашамыз, мұғалімге кабинетті көрсетеміз, балалар бірден бастайды.',schoolB:'WhatsApp-қа жазу',
    waText:'Сәлеметсіз бе! Taiburyl: мектепке 2 апталық тегін пилот туралы.',waPay:'Сәлеметсіз бе, Тайбурыл тарифі қызықтырады'},
  ad:{title:'Әкімші',stats:'Статистика',need:'Бұл бет тек әкімшілерге арналған. Сайтта әкімші аккаунтымен кіріңіз де, бетті жаңартыңыз.',
    notReady:'Подписка кестелері әлі жоқ: 0008 миграциясын қолданыңыз.',paywall:on=>on?'Paywall қосулы':'Paywall өшірулі: барлық мүмкіндік бәріне ашық',
    searchT:'Аккаунтты табу',searchL:'Email (басы да жеткілікті)',searchB:'Іздеу',none:'Табылмады.',
    roles:{self:'Өзім үшін',parent:'Ата-ана',teacher:'Мұғалім'},since:d=>`тіркелді ${d}`,
    addT:'Тарифті қосу',plan:'Тариф',until:'Қай күнге дейін',amount:'Сома, ₸',note:'Түсініктеме',notePh:'Пилот, 12.11',
    addB:'Тарифті қосу',added:'Тариф қосылды.',subsOf:'Осы аккаунттың жазылымдары',
    activeT:'Белсенді жазылымдар',expT:'7 күнде аяқталатындар',empty:'Жоқ.',founder:(u,l)=>`Құрылтайшы бағасы: ${u} / ${l}`,
    cols:['Email','Тариф','Дейін','Сома','Түсініктеме',''],cancel:'Болдырмау',cancelQ:'Бұл жазылымды болдырмау керек пе?',cancelled:'болдырылмады',
    err:{INVALID_DATE:'Күн дұрыс емес.',INVALID_AMOUNT:'Сома дұрыс емес.',INVALID_PLAN:'Тариф дұрыс емес.',NOT_FOUND:'Аккаунт табылмады.',BAD_REQUEST:'Деректерді тексеріңіз.',NOT_AVAILABLE:'0008 миграциясы қолданылмаған.',INTERNAL:'Сервер қатесі.'}},
  st:{title:'Статистика',tz:'Уақыт — Алматы (UTC+5)',regs:'Жаңа тіркелулер',today:'Бүгін',d7:'7 күн',d30:'30 күн',
    kinds:{self:'Өзім үшін',parent:'Ата-ана',teacher:'Мұғалім'},chart:'Күн сайынғы тіркелулер, 30 күн',active:'Белсенді қолданушылар (≥1 есеп)',
    solved:'Шешілген есептер',tests:'Өткен тесттер',groups:'Мұғалім топтары',groupsA:'7 күнде белсенді',groupsT:'барлығы',hw:'Берілген тапсырмалар',
    subs:'Жазылымдар',subsA:'белсенді',subsE:'7 күнде аяқталады',subsM:'осы айда, ₸',subsNo:'0008 миграциясы әлі қолданылмаған',
    src:'Дереккөздер',srcLead:'?src= сілтемелері (мысалы, Нархоздағы экран): есепті ашқандар / шешкендер. Анонимді: IP мен cookie сақталмайды.',
    srcTag:'Белгі',srcOpen:'Ашқандар',srcSolve:'Шешкендер',srcDays:'Күндер бойынша, 30 күн',srcDate:'Күні',srcNo:'Әзірге дерек жоқ',
    note:'Белсенділік топ балалары мен аккаунттар бойынша есептеледі. Қонақтар (тіркелусіз) тек Cloudflare Web Analytics-те көрінеді.',json:'JSON'}
},
ru:{
  back:'На сайт',login:'Войти',
  pr:{title:'Цены',lead:'Начните с бесплатного уровня. Подписку можно подключить в любой момент.',perMonth:'₸/мес',perYear:p=>`или ${p} ₸/год`,free:'Бесплатно',
    names:{personal:'Личный',family:'Семья',coach:'Группа'},
    who:{free:'Для всех',personal:'Для взрослых (с 18 лет)',family:'Для родителей',coach:'Для учителей'},
    feats:{free:['10 задач в день','3 дебюта','1 тест уровня в месяц','Путь сказок для детей целиком'],
      personal:['Задачи без ограничений (2800+)','Все дебюты','Тест уровня без ограничений','Личный план и история прогресса'],
      family:['Аккаунт родителя','До 3 детей, у каждого свой прогресс','Всё, что есть в «Личном»'],
      coach:['Группа до 10 детей','Домашние задания и их результаты','Режим класса','Слабые темы группы']},
    founder:(p,n)=>`Цена основателя для первых ${n} человек: ${p} ₸/мес`,tbd:'Цена уточняется',partner:p=>`Школам-партнёрам первый год −50%: ${p} ₸/мес`,
    payT:'Оплата скоро появится',payD:'Сейчас оплата на сайте не принимается. Если есть вопрос о тарифе — напишите нам.',
    contactB:'Связаться',
    schoolT:'Школам',schoolD:'2 недели бесплатного пилота: откроем группу, покажем учителю кабинет, дети начнут сразу.',schoolB:'Написать в WhatsApp',
    waText:'Здравствуйте! Taiburyl: про бесплатный 2-недельный пилот для школы.',waPay:'Сәлеметсіз бе, Тайбурыл тарифі қызықтырады'},
  ad:{title:'Админка',stats:'Статистика',need:'Страница только для администраторов. Войдите на сайте под аккаунтом администратора и обновите страницу.',
    notReady:'Таблиц подписок ещё нет: примените миграцию 0008.',paywall:on=>on?'Paywall включён':'Paywall выключен: всё открыто всем',
    searchT:'Найти аккаунт',searchL:'Email (можно начало)',searchB:'Найти',none:'Ничего не найдено.',
    roles:{self:'Для себя',parent:'Родитель',teacher:'Учитель'},since:d=>`зарегистрирован ${d}`,
    addT:'Включить тариф',plan:'Тариф',until:'До какой даты',amount:'Сумма, ₸',note:'Комментарий',notePh:'Пилот, 12.11',
    addB:'Включить тариф',added:'Тариф включён.',subsOf:'Подписки этого аккаунта',
    activeT:'Активные подписки',expT:'Истекают в ближайшие 7 дней',empty:'Нет.',founder:(u,l)=>`Цена основателя: ${u} / ${l}`,
    cols:['Email','Тариф','До','Сумма','Комментарий',''],cancel:'Отменить',cancelQ:'Отменить эту подписку?',cancelled:'отменена',
    err:{INVALID_DATE:'Неверная дата.',INVALID_AMOUNT:'Неверная сумма.',INVALID_PLAN:'Неверный тариф.',NOT_FOUND:'Аккаунт не найден.',BAD_REQUEST:'Проверьте данные.',NOT_AVAILABLE:'Миграция 0008 не применена.',INTERNAL:'Ошибка сервера.'}},
  st:{title:'Статистика',tz:'Время — Алматы (UTC+5)',regs:'Новые регистрации',today:'Сегодня',d7:'7 дней',d30:'30 дней',
    kinds:{self:'Для себя',parent:'Родитель',teacher:'Учитель'},chart:'Регистрации по дням, 30 дней',active:'Активные пользователи (≥1 задача)',
    solved:'Решённые задачи',tests:'Пройденные тесты',groups:'Группы учителей',groupsA:'активны за 7 дней',groupsT:'всего',hw:'Выданные задания',
    subs:'Подписки',subsA:'активных',subsE:'истекают за 7 дней',subsM:'за этот месяц, ₸',subsNo:'Миграция 0008 ещё не применена',
    src:'Источники',srcLead:'Ссылки с ?src= (например, экран в Нархозе): открыли задачу / решили. Анонимно: IP и cookie не хранятся.',
    srcTag:'Метка',srcOpen:'Открыли',srcSolve:'Решили',srcDays:'По дням, 30 дней',srcDate:'Дата',srcNo:'Пока нет данных',
    note:'Активность считается по детям групп и аккаунтам. Гости без регистрации видны только в Cloudflare Web Analytics.',json:'JSON'}
}};
const T=()=>TX[lang];

async function api(method,url,body){
  const r=await fetch(url,{method,credentials:'same-origin',headers:body?{'content-type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
  let d=null;try{d=await r.json();}catch(e){}
  if(!r.ok){const e=new Error('api');e.status=r.status;e.code=d&&d.error?d.error.code:'INTERNAL';throw e;}
  return d;
}
function header(){
  return `<header class="pg-head"><div class="lp-wrap pg-headin">${V.brand('a','href="/"')}
    <div class="lp-right"><div class="lp-lang" role="group" aria-label="Тіл / Язык"><button type="button" data-lg="kz" aria-pressed="${lang==='kz'}">ҚАЗ</button><span aria-hidden="true">·</span><button type="button" data-lg="ru" aria-pressed="${lang==='ru'}">РУС</button></div>
    <a class="v-btn v-btn--sm" href="/">${esc(T().back)}</a></div></div></header>`;
}
const footer=()=>`<footer class="lp-foot"><div class="lp-wrap lp-footin">${V.brand('span','')}<div class="lp-flinks"><a href="mailto:hello@taiburyl.com">hello@taiburyl.com</a><a href="https://wa.me/${WA}" target="_blank" rel="noopener">WhatsApp: ${WA_SHOW}</a><a href="/privacy.html">${lang==='ru'?'Политика конфиденциальности':'Құпиялылық саясаты'}</a></div></div></footer>`;

/* ================= /pricing ================= */
let plans=null;
function renderPricing(){
  const t=T().pr,wa=txt=>`https://wa.me/${WA}?text=${encodeURIComponent(txt)}`;
  const li=a=>`<ul class="pr-feats">${a.map(x=>`<li>${ic('check','pr-ck')}<span>${esc(x)}</span></li>`).join('')}</ul>`;
  const card=(id,price,extra,main)=>`<article class="v-card pr-card${main?' lp-pc--main':''}"><span class="v-eyebrow">${esc(t.who[id])}</span><h2>${esc(id==='free'?t.free:t.names[id])}</h2><p class="lp-pp">${price}</p>${extra?`<p class="lp-pnote">${esc(extra)}</p>`:''}${li(t.feats[id])}</article>`;
  let cards=card('free',`<b>0</b> <span>${esc(t.perMonth)}</span>`,'');
  (plans?plans.plans:[]).forEach(p=>{
    const price=p.price_kzt==null?`<span class="lp-tbd">${esc(t.tbd)}</span>`:`<b>${fmt(p.price_kzt)}</b> <span>${esc(t.perMonth)}</span>`;
    const extra=p.founder_price_kzt?t.founder(fmt(p.founder_price_kzt),p.founder_limit):p.partner_price_kzt?t.partner(fmt(p.partner_price_kzt)):p.price_year_kzt?t.perYear(fmt(p.price_year_kzt)):'';
    cards+=card(p.id,price,extra,p.id==='personal');
  });
  root.innerHTML=`${header()}<main class="lp-wrap pg-main">
    <h1 class="pg-h1">${esc(t.title)}</h1><p class="lp-sub">${esc(t.lead)}</p>
    <div class="pr-grid">${cards}</div>
    <section class="pr-two"><div class="v-card pr-pay"><h2>${esc(t.payT)}</h2><p>${esc(t.payD)}</p>
      <a class="v-btn v-btn--primary" href="${esc(wa(t.waPay))}" target="_blank" rel="noopener">${esc(t.contactB)}</a></div>
      <div class="v-card v-card--ink pr-school"><h2>${esc(t.schoolT)}</h2><p>${esc(t.schoolD)}</p><a class="v-btn" href="${esc(wa(t.waText))}" target="_blank" rel="noopener">${esc(t.schoolB)}</a></div></section>
  </main>${footer()}`;
}

/* ================= /admin ================= */
const A={me:null,err:null,q:'',found:null,sel:null,form:{plan:'personal',until:'',amount:'',note:''},msg:null,list:null,busy:false};
const roleName=r=>T().ad.roles[r]||r;
const planName=p=>T().pr.names[p]||p;
function errMsg(e){const m=T().ad.err;return m[e.code]||m.INTERNAL;}
function defaultUntil(){const d=new Date(Date.now()+5*3600e3+30*86400e3);return d.toISOString().slice(0,10);}
function subRows(list,cancel){
  const t=T().ad;if(!list||!list.length)return `<p class="v-muted">${esc(t.empty)}</p>`;
  return `<div class="ad-tw"><table class="ad-tbl"><thead><tr>${t.cols.map(c=>`<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${list.map(s=>`<tr class="${s.status==='cancelled'?'ad-off':''}">
    <td>${esc(s.email||'')}</td><td>${esc(planName(s.plan))}</td><td>${esc(fmtDate(s.ends_at))}</td><td class="ad-num">${fmt(s.amount_kzt)}</td><td>${esc(s.note||'')}</td>
    <td>${s.status==='cancelled'?esc(t.cancelled):cancel?`<button type="button" class="v-btn v-btn--sm" data-cancel="${esc(s.id)}">${esc(t.cancel)}</button>`:''}</td></tr>`).join('')}</tbody></table></div>`;
}
function renderAdmin(){
  const t=T().ad;
  if(A.err){root.innerHTML=`${header()}<main class="lp-wrap pg-main"><h1 class="pg-h1">${esc(t.title)}</h1><div class="v-card"><p>${esc(A.err)}</p><a class="v-btn v-btn--primary" href="/#adult">${esc(T().login)}</a></div></main>`;return;}
  if(!A.me){root.innerHTML=`${header()}<main class="lp-wrap pg-main"><p class="v-muted">…</p></main>`;return;}
  const sel=A.sel,f=A.form;
  const found=A.found==null?'':!A.found.length?`<p class="v-muted">${esc(t.none)}</p>`:`<ul class="ad-found">${A.found.map(a=>`<li><button type="button" class="ad-acc ${sel&&sel.id===a.id?'on':''}" data-acc="${esc(a.id)}"><b>${esc(a.email)}</b><small>${esc(roleName(a.role))} · ${esc(t.since(fmtDate(a.created_at)))}</small></button></li>`).join('')}</ul>`;
  const form=sel?`<form class="v-card ad-form" id="adForm"><h2>${esc(t.addT)}: ${esc(sel.email)}</h2>
    <div class="ad-fields"><label class="v-field"><span>${esc(t.plan)}</span><select id="adPlan" class="v-input">${['personal','family','coach'].map(p=>`<option value="${p}" ${f.plan===p?'selected':''}>${esc(planName(p))}</option>`).join('')}</select></label>
    <label class="v-field"><span>${esc(t.until)}</span><input id="adUntil" type="date" required value="${esc(f.until||defaultUntil())}"></label>
    <label class="v-field"><span>${esc(t.amount)}</span><input id="adAmount" inputmode="numeric" required value="${esc(f.amount)}"></label>
    <label class="v-field ad-wide"><span>${esc(t.note)}</span><input id="adNote" maxlength="300" placeholder="${esc(t.notePh)}" value="${esc(f.note)}"></label></div>
    ${A.msg?`<p class="ad-msg ${A.msg.err?'err':'ok'}" role="${A.msg.err?'alert':'status'}">${esc(A.msg.text)}</p>`:''}
    <button type="submit" class="v-btn v-btn--primary" ${A.busy?'disabled':''}>${esc(t.addB)}</button>
    <h3>${esc(t.subsOf)}</h3>${subRows((sel.subscriptions||[]).map(s=>Object.assign({email:sel.email},s)),true)}</form>`:'';
  const L=A.list;
  root.innerHTML=`${header()}<main class="lp-wrap pg-main">
    <div class="ad-top"><h1 class="pg-h1">${esc(t.title)}</h1><a class="v-btn" href="/admin/stats">${ic('chart-line')}${esc(t.stats)}</a></div>
    <p class="v-muted">${esc(A.me.admin.email)} · ${esc(t.paywall(A.me.paywall))}</p>
    ${A.me.subs_ready?'':`<p class="ad-msg err">${esc(t.notReady)}</p>`}
    <form class="v-card ad-search" id="adSearch"><h2>${esc(t.searchT)}</h2><div class="ad-sr"><label class="v-field"><span>${esc(t.searchL)}</span><input id="adQ" type="search" autocomplete="off" value="${esc(A.q)}"></label><button type="submit" class="v-btn v-btn--primary">${ic('search')}${esc(t.searchB)}</button></div>${found}</form>
    ${form}
    ${L?`<section class="v-card"><div class="ad-top"><h2>${esc(t.expT)}</h2><span class="v-chip">${esc(t.founder(L.founder.used,L.founder.limit))}</span></div>${subRows(L.expiring,true)}</section>
    <section class="v-card"><h2>${esc(t.activeT)}</h2>${subRows(L.active,true)}</section>`:''}
  </main>`;
}
async function adminLoad(){
  try{A.me=await api('GET','/api/admin/me');}catch(e){A.err=T().ad.need;renderAdmin();return;}
  if(A.me.subs_ready){try{A.list=await api('GET','/api/admin/subscriptions');}catch(e){}}
  renderAdmin();
}
async function adminSearch(){
  A.q=String((document.getElementById('adQ')||{}).value||'').trim();if(A.q.length<3)return;
  try{A.found=(await api('GET','/api/admin/accounts?email='+encodeURIComponent(A.q))).accounts;A.sel=A.found.length===1?A.found[0]:null;}catch(e){A.found=[];}
  A.msg=null;renderAdmin();
}
async function adminAdd(){
  const g=id=>String((document.getElementById(id)||{}).value||'').trim();
  A.form={plan:g('adPlan'),until:g('adUntil'),amount:g('adAmount'),note:g('adNote')};
  A.busy=true;A.msg=null;renderAdmin();
  try{
    await api('POST','/api/admin/subscriptions',{account_id:A.sel.id,plan:A.form.plan,ends_at:A.form.until,amount_kzt:Number(A.form.amount.replace(/\s/g,'')),note:A.form.note||null});
    A.msg={text:T().ad.added,err:false};A.form={plan:A.form.plan,until:'',amount:'',note:''};
    const r=await api('GET','/api/admin/accounts?email='+encodeURIComponent(A.sel.email));A.sel=r.accounts.find(x=>x.id===A.sel.id)||A.sel;
    A.list=await api('GET','/api/admin/subscriptions');
  }catch(e){A.msg={text:errMsg(e),err:true};}
  A.busy=false;renderAdmin();
}
async function adminCancel(id){
  if(!confirm(T().ad.cancelQ))return;
  try{await api('DELETE','/api/admin/subscriptions/'+encodeURIComponent(id));
    if(A.sel){const r=await api('GET','/api/admin/accounts?email='+encodeURIComponent(A.sel.email));A.sel=r.accounts.find(x=>x.id===A.sel.id)||A.sel;}
    A.list=await api('GET','/api/admin/subscriptions');}catch(e){A.msg={text:errMsg(e),err:true};}
  renderAdmin();
}

/* ================= /admin/stats ================= */
let ST=null,stErr=null;
function barChart(days){
  const t=T().st,W=720,H=220,P=28,n=days.length,max=Math.max(1,...days.map(d=>d.total)),bw=(W-P*2)/n;
  const y=v=>H-P-(v/max)*(H-P*2);
  /* три типа одним столбцом: тёмный (учитель), средний (родитель), светлый с рамкой (для себя) — только токены */
  const parts=[['teacher','var(--ink)'],['parent','var(--muted)'],['self','var(--gold)']];
  let bars='';
  days.forEach((d,i)=>{let acc=0;const x=P+i*bw+2;parts.forEach(([k,c])=>{const v=d[k];if(!v)return;const y0=y(acc),y1=y(acc+v);bars+=`<rect x="${x.toFixed(1)}" y="${y1.toFixed(1)}" width="${(bw-4).toFixed(1)}" height="${(y0-y1).toFixed(1)}" fill="${c}" rx="2"><title>${esc(d.date)} · ${esc(t.kinds[k])}: ${v}</title></rect>`;acc+=v;});});
  const ticks=[0,Math.ceil(max/2),max].map(v=>`<line x1="${P}" x2="${W-P}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="var(--line)"/><text x="${P-6}" y="${(y(v)+4).toFixed(1)}" text-anchor="end">${v}</text>`).join('');
  const labels=days.map((d,i)=>i%5===0||i===n-1?`<text x="${(P+i*bw+bw/2).toFixed(1)}" y="${H-8}" text-anchor="middle">${esc(d.date.slice(8,10)+'.'+d.date.slice(5,7))}</text>`:'').join('');
  return `<svg class="st-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t.chart)}">${ticks}${bars}${labels}</svg>
    <div class="st-leg">${parts.map(([k,c])=>`<span><i style="background:${c}"></i>${esc(t.kinds[k])}</span>`).join('')}</div>`;
}
/* «Источники»: метки ?src= — открыли / решили за сегодня, 7 и 30 дней, ниже — по дням (functions/api/admin/stats.js → sources) */
function srcBlock(src,t){
  const tot=(src&&src.totals)||[],days=(src&&src.by_day)||[];
  const pair=v=>`${fmt(v.opens)} / ${fmt(v.solves)}`;
  const head=`<p class="v-muted">${esc(t.srcLead)}</p>`;
  if(!tot.length&&!days.length)return `<section class="v-card st-src" id="stSrc"><h2>${esc(t.src)}</h2>${head}<p class="v-muted">${esc(t.srcNo)}</p></section>`;
  return `<section class="v-card st-src" id="stSrc"><h2>${esc(t.src)}</h2>${head}
    <div class="ad-tw"><table class="ad-tbl st-tbl"><thead><tr><th scope="col">${esc(t.srcTag)}</th>${['today','d7','d30'].map(k=>`<th scope="col">${esc(t[k])}<br><small>${esc(t.srcOpen)} / ${esc(t.srcSolve)}</small></th>`).join('')}</tr></thead>
    <tbody>${tot.map(r=>`<tr><th scope="row">${esc(r.src)}</th><td>${pair(r.today)}</td><td>${pair(r.d7)}</td><td>${pair(r.d30)}</td></tr>`).join('')}</tbody></table></div>
    <h3>${esc(t.srcDays)}</h3>
    <div class="ad-tw"><table class="ad-tbl st-tbl st-srcd"><thead><tr><th scope="col">${esc(t.srcDate)}</th><th scope="col">${esc(t.srcTag)}</th><th scope="col">${esc(t.srcOpen)}</th><th scope="col">${esc(t.srcSolve)}</th></tr></thead>
    <tbody>${days.map(d=>`<tr><td>${esc(d.date.slice(8,10)+'.'+d.date.slice(5,7)+'.'+d.date.slice(0,4))}</td><th scope="row">${esc(d.src)}</th><td>${fmt(d.opens)}</td><td>${fmt(d.solves)}</td></tr>`).join('')}</tbody></table></div></section>`;
}
function renderStats(){
  const t=T().st;
  if(stErr){root.innerHTML=`${header()}<main class="lp-wrap pg-main"><h1 class="pg-h1">${esc(t.title)}</h1><div class="v-card"><p>${esc(T().ad.need)}</p><a class="v-btn v-btn--primary" href="/#adult">${esc(T().login)}</a></div></main>`;return;}
  if(!ST){root.innerHTML=`${header()}<main class="lp-wrap pg-main"><p class="v-muted">…</p></main>`;return;}
  const s=ST,r=s.registrations;
  const num=(l,v,sub)=>`<div class="st-n"><span>${esc(l)}</span><b>${fmt(v)}</b>${sub?`<small>${esc(sub)}</small>`:''}</div>`;
  const regRow=k=>`<tr><th scope="row">${esc(t[k])}</th><td>${r[k].total}</td><td>${r[k].self}</td><td>${r[k].parent}</td><td>${r[k].teacher}</td></tr>`;
  root.innerHTML=`${header()}<main class="lp-wrap pg-main">
    <div class="ad-top"><h1 class="pg-h1">${esc(t.title)}</h1><div class="ad-links"><a class="v-btn" href="/admin">${esc(T().ad.title)}</a><a class="v-btn" href="/api/admin/stats" target="_blank" rel="noopener">${esc(t.json)}</a></div></div>
    <p class="v-muted">${esc(t.tz)} · ${esc(fmtDate(s.generated_at))}</p>
    <section class="v-card"><h2>${esc(t.regs)}</h2><div class="ad-tw"><table class="ad-tbl st-tbl"><thead><tr><th></th><th scope="col">Σ</th>${['self','parent','teacher'].map(k=>`<th scope="col">${esc(t.kinds[k])}</th>`).join('')}</tr></thead>
      <tbody>${regRow('today')}${regRow('d7')}${regRow('d30')}</tbody></table></div>
      <h3>${esc(t.chart)}</h3>${barChart(r.by_day)}</section>
    <div class="st-grid">
      <section class="v-card"><h2>${esc(t.active)}</h2><div class="st-row">${num(t.today,s.active_users.today)}${num(t.d7,s.active_users.d7)}</div></section>
      <section class="v-card"><h2>${esc(t.solved)}</h2><div class="st-row">${num(t.today,s.puzzles_solved.today)}${num(t.d7,s.puzzles_solved.d7)}${num(t.d30,s.puzzles_solved.d30)}</div></section>
      <section class="v-card"><h2>${esc(t.tests)}</h2><div class="st-row">${num(t.today,s.tests_taken.today)}${num(t.d7,s.tests_taken.d7)}${num(t.d30,s.tests_taken.d30)}</div></section>
      <section class="v-card"><h2>${esc(t.groups)}</h2><div class="st-row">${num(t.groupsA,s.teacher_groups.active7)}${num(t.groupsT,s.teacher_groups.total)}</div></section>
      <section class="v-card"><h2>${esc(t.hw)}</h2><div class="st-row">${num(t.d7,s.homework.d7)}${num(t.d30,s.homework.d30)}${num(t.groupsT,s.homework.total)}</div></section>
      <section class="v-card"><h2>${esc(t.subs)}</h2>${s.subscriptions?`<div class="st-row">${num(t.subsA,s.subscriptions.active)}${num(t.subsE,s.subscriptions.expiring7)}${num(t.subsM,s.subscriptions.month_kzt)}</div>`:`<p class="v-muted">${esc(t.subsNo)}</p>`}</section>
    </div>${srcBlock(s.sources,t)}<p class="v-muted st-note">${esc(t.note)}</p></main>`;
}

/* ================= общее ================= */
function render(){
  document.documentElement.lang=lang==='ru'?'ru':'kk';
  if(page==='pricing')renderPricing();else if(page==='admin')renderAdmin();else renderStats();
}
root.addEventListener('click',e=>{
  const lg=e.target.closest('[data-lg]');if(lg){lang=lg.dataset.lg==='ru'?'ru':'kz';lset('tb-lang',lang);render();return;}
  const a=e.target.closest('[data-acc]');if(a&&A.found){A.sel=A.found.find(x=>x.id===a.dataset.acc)||null;A.msg=null;renderAdmin();return;}
  const c=e.target.closest('[data-cancel]');if(c){adminCancel(c.dataset.cancel);}
});
root.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='adSearch')adminSearch();else if(e.target.id==='adForm'&&!A.busy)adminAdd();});
render();
if(page==='pricing'){
  fetch('/plans.json',{cache:'no-cache'}).then(r=>r.json()).then(j=>{plans=j;render();}).catch(()=>{});
}else if(page==='admin')adminLoad();
else api('GET','/api/admin/stats').then(j=>{ST=j;render();},()=>{stErr=true;render();});
})();
