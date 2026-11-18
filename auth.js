/* Тайбурыл: «Взрослая зона» (регистрация, кабинеты родителя и учителя), вход группы в центре, прогресс на сервере.
   Подключается ДО app.js; app.js в конце вызывает TBAuth.init(мост). Если этого файла нет, сайт работает как раньше (гость).
   Запросы только на свой /api (CSP: connect-src 'self'). Вся работа сервера описана в docs/API.md. */
(function(){
'use strict';

/* ================= флаг запуска =================
   REGISTRATION_ENABLED: true на Preview-адресах (*.pages.dev, кроме production), на localhost; false на taiburyl.com и taiburyl-app.pages.dev.
   Если false, кнопка «Для взрослых» скрыта, но открывается по адресу с ?auth=1.
   ВКЛЮЧИТЬ ДЛЯ ВСЕХ: поставить REGISTRATION_OVERRIDE=true (выключить для всех: false), закоммитить и смержить в main. */
const REGISTRATION_OVERRIDE=false; /* регистрация по почте выключена везде (production, Preview, localhost); код сохранён, включается этим флагом */
const PROD_HOSTS=['taiburyl.com','www.taiburyl.com','taiburyl-app.pages.dev'];
const CONSENT_VERSION='2026-10-v2';
const AVATARS=['tulpar','samuryk','burkit','at','tura','uazir','pil','patsha']; /* как AVATARS в functions/_lib/validate.js */
const MAX_CHILDREN=10, MAX_GROUPS=30, MIN_PASS=8;

const hostDefault=()=>{
  const h=location.hostname;
  if(PROD_HOSTS.includes(h))return false;
  if(/\.pages\.dev$/.test(h))return true;
  return h==='localhost'||h==='127.0.0.1'||h==='[::1]';
};
const REGISTRATION_ENABLED=REGISTRATION_OVERRIDE===null?hostDefault():!!REGISTRATION_OVERRIDE;
/* на production-хостах регистрация закрыта полностью: ни ?auth=1, ни запросов к /api */
const ON_PROD=PROD_HOSTS.includes(location.hostname);
let authParam=false;try{authParam=REGISTRATION_ENABLED&&!ON_PROD&&new URLSearchParams(location.search).get('auth')==='1';}catch(e){}

/* ================= тексты (kz / ru). Ошибки сервера: AT.*.err[код] ================= */
const AT={
ru:{
  adultBtn:'Для взрослых',adultBtnT:'Раздел для родителей и учителей',whoNone:'Кто играет?',whoGuest:'Гость',
  homeGroup:'Вход для группы',homeGroupD:'Для занятий в центре',
  /* входная проверка */
  gateT:'Раздел для взрослых',gateKid:'Здесь взрослые занимаются своими делами. Вернёмся к игре?',gateLead:'Чтобы продолжить, решите пример:',
  gateAns:'Ответ',gateGo:'Проверить',gateBack:'Вернуться к игре',gateWrong:'Не совпало. Вот новый пример.',
  /* общее */
  loading:'Загрузка…',back:'Назад',cancel:'Отмена',save:'Сохранить',add:'Добавить',edit:'Изменить',del:'Удалить',open:'Открыть',
  show:'Показать',hide:'Скрыть',copy:'Скопировать',copied:'Скопировано',done:'Готово.',toGame:'К игре',
  email:'Электронная почта',password:'Пароль',curPass:'Текущий пароль',newPass:'Новый пароль',passMin:n=>`Не меньше ${n} символов`,
  /* вход и регистрация */
  loginT:'Вход',loginLead:'Вход нужен, чтобы прогресс детей сохранялся на сервере. Играть можно и без него.',loginGo:'Войти',
  noAcc:'Ещё нет аккаунта?',toReg:'Зарегистрироваться',haveAcc:'Уже есть аккаунт?',toLogin:'Войти',
  guestNote:'Бесплатная часть сайта работает без регистрации. Прогресс гостя хранится на этом устройстве.',
  regT:'Регистрация',regLead:'Регистрация только для взрослых. О детях мы храним лишь ник, картинку и прогресс.',
  role:'Кто вы',roleParent:'Родитель',roleTeacher:'Учитель',lang:'Язык',langKz:'Қазақша',langRu:'Русский',
  adultChk:'Мне есть 18 лет',privChk:'Согласен(на) с',privLink:'политикой конфиденциальности',regGo:'Зарегистрироваться',
  chkNeed:'Отметьте обе галочки, чтобы продолжить.',
  /* кабинет */
  cabParT:'Кабинет родителя',cabTeaT:'Кабинет учителя',signedAs:'Вы вошли как',guestKept:'Прогресс гостя на этом устройстве не меняется.',
  kids:'Дети',kidsLead:`Выберите, кто играет: прогресс сохранится у этого ребёнка. Можно добавить до ${MAX_CHILDREN} детей.`,
  noKids:'Пока нет ни одного ребёнка. Добавьте первого: нужны только ник и картинка.',
  guestHas:n=>`На этом устройстве есть прогресс гостя (выполнено: ${n}). Когда добавите ребёнка, предложим перенести его.`,
  addKid:'Добавить ребёнка',nick:'Ник (до 20 символов)',nickHint:'Настоящее имя и фамилию не пишите.',avatar:'Картинка',
  playNow:'Сейчас играет',play:'Играть',kidLimit:`Добавлено ${MAX_CHILDREN} детей: это предел.`,
  unsent:n=>`Не отправлено на сервер: ${n}. Отправится, когда появится связь.`,
  delKidT:n=>`Удалить ребёнка «${n}»?`,delKidD:'Профиль и весь прогресс этого ребёнка будут удалены. Это нельзя отменить.',
  grpLinkT:'Группа в центре',grpLinkD:'Если ребёнок занимается в центре, введите код группы от учителя. Учитель увидит ник, картинку и прогресс.',
  grpCode:'Код группы (6 символов)',grpLinkGo:'Привязать',grpLinked:'Привязан к группе.',grpUnlink:'Отвязать от группы',
  grpLinkOk:'Готово: ребёнок привязан к группе.',grpUnlinkOk:'Ребёнок отвязан от группы.',
  trT:'Перенести прогресс гостя?',trD:(n,k)=>`На этом устройстве уже выполнено: ${n}. Перенести это на профиль «${k}»? Гостевой прогресс на устройстве останется, ничего не пропадёт.`,
  trYes:'Перенести',trNo:'Не сейчас',trOk:'Прогресс перенесён.',trBtn:n=>`Перенести прогресс гостя (${n})`,
  /* код доступа */
  accT:'Код доступа',accLead:'Если у вас есть код (например, после оплаты через Kaspi), введите его здесь.',accCode:'Код (12 символов)',
  accGo:'Активировать',accOk:'Код принят.',accNone:'Активных планов пока нет.',accActive:'Активные планы',
  plans:{family_month:'Семья, 1 месяц',family_lifetime:'Семья, бессрочно',center_month:'Центр, 1 месяц'},
  until:d=>`до ${d}`,forever:'бессрочно',
  /* аккаунт */
  accountT:'Аккаунт',chPass:'Сменить пароль',logout:'Выйти',delAcc:'Удалить аккаунт',passChanged:'Пароль изменён. На других устройствах нужно будет войти заново.',
  delAccT:'Удаление аккаунта',delAccWarnP:'Будет удалено всё: аккаунт, профили всех детей и весь их прогресс. Вернуть это нельзя.',
  delAccWarnT:'Будет удалено всё: аккаунт, группы, профили детей и весь их прогресс. Вернуть это нельзя.',
  delAccKeep:'Прогресс гостя на этом устройстве останется.',delAccPass:'Чтобы подтвердить, введите пароль',delAccGo:'Да, удалить всё',delAccNo:'Нет, оставить',
  accDeleted:'Аккаунт удалён.',loggedOut:'Вы вышли из аккаунта.',
  /* учитель */
  groups:'Группы',groupsLead:`Создайте группу и дайте детям её код. Дети вводят код на странице «Вход для группы». Можно создать до ${MAX_GROUPS} групп.`,
  noGroups:'Групп пока нет.',groupName:'Название группы (до 40 символов)',addGroup:'Создать группу',kidsN:n=>`Детей: ${n}`,
  joinCode:'Код группы',codeHelp:'Дети вводят этот код на странице «Вход для группы». Не публикуйте код в открытом доступе.',
  rename:'Переименовать',newCode:'Новый код',newCodeT:'Выдать новый код?',newCodeD:'Старый код перестанет работать. Раздайте новый код детям.',
  delGroupT:n=>`Удалить группу «${n}»?`,delGroupD:'Группа будет удалена. Дети из неё не удаляются, а только отвязываются от группы.',
  kidsInGroup:'Дети группы',noKidsG:'В группе пока нет детей. Добавьте ребёнка ниже или попросите родителей ввести код группы в их кабинете.',
  addKidGroup:'Добавить ребёнка в группу',summary:'Прогресс по аулам',doneN:n=>`Выполнено: ${n}`,noProg:'Пока ничего не выполнено.',
  byParent:'добавлен родителем',
  /* вход группы (для детей) */
  gT:'Вход для группы',gLead:'Введи код, который дал учитель.',gCode:'Код группы',gGo:'Войти',
  gBad:'Такого кода нет. Проверь и попробуй ещё раз.',gNet:'Не получилось. Попроси учителя помочь.',gWait:'Подожди немного и попробуй снова.',
  gPickT:'Кто ты?',gPickLead:'Нажми на свою картинку и ник.',gEmpty:'Здесь пока никого нет. Попроси учителя добавить тебя.',
  gLeave:'Выйти из группы',gEnded:'Время занятия вышло. Если хочешь играть дальше, введи код ещё раз.',gHello:n=>`Привет, ${n}!`,
  whoT:'Кто играет?',whoGuestD:'Играть как гость',gLabel:n=>`Группа: ${n}`,
  avatars:{tulpar:'Тұлпар',samuryk:'Самұрық',burkit:'Беркут',at:'Конь',tura:'Ладья',uazir:'Ферзь',pil:'Слон',patsha:'Король'},
  /* ошибки сервера (docs/API.md) */
  err:{
    INVALID_EMAIL:'Проверьте адрес почты: он должен выглядеть как name@example.com.',
    WEAK_PASSWORD:x=>`Пароль слишком короткий: нужно не меньше ${x.min||MIN_PASS} символов.`,
    PASSWORD_TOO_LONG:x=>`Пароль слишком длинный: не больше ${x.max||128} символов.`,
    INVALID_ROLE:'Выберите, кто вы: родитель или учитель.',INVALID_LANG:'Выберите язык.',
    CONSENT_REQUIRED:'Нужно согласиться с политикой конфиденциальности.',
    ADULT_REQUIRED:'Регистрация только для взрослых: подтвердите, что вам есть 18 лет.',
    INVALID_NICKNAME:'Ник должен быть от 1 до 20 символов.',INVALID_AVATAR:'Выберите картинку из списка.',
    INVALID_GROUP_NAME:'Название группы должно быть от 1 до 40 символов.',
    BAD_REQUEST:'Не удалось обработать данные. Обновите страницу и попробуйте ещё раз.',
    UNAUTHORIZED:'Нужно войти в аккаунт.',BAD_CREDENTIALS:'Неверная почта или пароль.',WRONG_PASSWORD:'Неверный текущий пароль.',
    TEACHER_ONLY:'Это доступно только учителю.',BAD_ORIGIN:'Запрос отклонён. Откройте сайт по обычному адресу и повторите.',
    NOT_FOUND:'Не найдено. Возможно, это уже удалено. Обновите страницу.',EMAIL_TAKEN:'Эта почта уже зарегистрирована. Попробуйте войти.',
    CHILD_LIMIT:x=>`Можно добавить не больше ${x.max||MAX_CHILDREN} детей.`,GROUP_LIMIT:x=>`Можно создать не больше ${x.max||MAX_GROUPS} групп.`,
    PROGRESS_LIMIT:'Достигнут предел сохранённого прогресса для этого ребёнка.',
    CODE_INVALID:'Такого кода нет. Проверьте, все ли символы введены верно.',CODE_USED:'Этот код уже использован.',
    GROUP_CODE_INVALID:'Группа с таким кодом не найдена. Проверьте код.',GROUP_TOKEN_INVALID:'Сеанс группы закончился. Введите код группы ещё раз.',
    RATE_LIMITED:x=>`Слишком много попыток. Подождите около ${Math.max(1,Math.ceil((x.retry_after||60)/60))} мин. и повторите.`,
    INTERNAL:'Сбой на сервере. Попробуйте чуть позже.',NETWORK:'Нет связи с интернетом. Проверьте подключение и повторите.',
    LOCAL_CHECK:'Заполните все поля.'
  }
},
kz:{
  adultBtn:'Ересектерге',adultBtnT:'Ата-аналар мен мұғалімдерге арналған бөлім',whoNone:'Кім ойнайды?',whoGuest:'Қонақ',
  homeGroup:'Топқа кіру',homeGroupD:'Орталықтағы сабақ үшін',
  gateT:'Ересектерге арналған бөлім',gateKid:'Мұнда үлкендер өз ісімен айналысады. Ойынға оралайық?',gateLead:'Жалғастыру үшін мысалды шешіңіз:',
  gateAns:'Жауап',gateGo:'Тексеру',gateBack:'Ойынға оралу',gateWrong:'Сәйкес келмеді. Міне, жаңа мысал.',
  loading:'Жүктелуде…',back:'Артқа',cancel:'Бас тарту',save:'Сақтау',add:'Қосу',edit:'Өзгерту',del:'Өшіру',open:'Ашу',
  show:'Көрсету',hide:'Жасыру',copy:'Көшіру',copied:'Көшірілді',done:'Дайын.',toGame:'Ойынға',
  email:'Электрондық пошта',password:'Құпия сөз',curPass:'Қазіргі құпия сөз',newPass:'Жаңа құпия сөз',passMin:n=>`Кемінде ${n} таңба`,
  loginT:'Кіру',loginLead:'Балалардың прогресі серверде сақталуы үшін кіру керек. Онсыз да ойнай беруге болады.',loginGo:'Кіру',
  noAcc:'Аккаунт әлі жоқ па?',toReg:'Тіркелу',haveAcc:'Аккаунт бар ма?',toLogin:'Кіру',
  guestNote:'Сайттың тегін бөлімі тіркелусіз жұмыс істейді. Қонақтың прогресі осы құрылғыда сақталады.',
  regT:'Тіркелу',regLead:'Тіркелу тек ересектерге арналған. Балалар туралы тек лақап ат, сурет және прогресс сақталады.',
  role:'Сіз кімсіз',roleParent:'Ата-ана',roleTeacher:'Мұғалім',lang:'Тіл',langKz:'Қазақша',langRu:'Русский',
  adultChk:'Мен 18 жаста немесе одан үлкенмін',privChk:'Келісемін:',privLink:'құпиялылық саясаты',regGo:'Тіркелу',
  chkNeed:'Жалғастыру үшін екі белгіні де қойыңыз.',
  cabParT:'Ата-ана кабинеті',cabTeaT:'Мұғалім кабинеті',signedAs:'Сіз мына поштамен кірдіңіз',guestKept:'Осы құрылғыдағы қонақ прогресі өзгермейді.',
  kids:'Балалар',kidsLead:`Кім ойнайтынын таңдаңыз: прогресс сол баланың атында сақталады. ${MAX_CHILDREN} балаға дейін қосуға болады.`,
  noKids:'Әзірге бала жоқ. Біріншісін қосыңыз: тек лақап ат пен сурет керек.',
  guestHas:n=>`Бұл құрылғыда қонақтың прогресі бар (орындалғаны: ${n}). Бала қосқанда, оны көшіруді ұсынамыз.`,
  addKid:'Бала қосу',nick:'Лақап ат (20 таңбаға дейін)',nickHint:'Нақты аты-жөнін жазбаңыз.',avatar:'Сурет',
  playNow:'Қазір ойнап жатыр',play:'Ойнау',kidLimit:`${MAX_CHILDREN} бала қосылды: бұл ең көбі.`,
  unsent:n=>`Серверге жіберілмегені: ${n}. Байланыс пайда болғанда жіберіледі.`,
  delKidT:n=>`«${n}» баласын өшіру керек пе?`,delKidD:'Осы баланың профилі мен бүкіл прогресі өшіріледі. Мұны қайтару мүмкін емес.',
  grpLinkT:'Орталықтағы топ',grpLinkD:'Бала орталықта оқитын болса, мұғалім берген топ кодын енгізіңіз. Мұғалім лақап атты, суретті және прогресті көреді.',
  grpCode:'Топ коды (6 таңба)',grpLinkGo:'Қосу',grpLinked:'Топқа қосылған.',grpUnlink:'Топтан шығару',
  grpLinkOk:'Дайын: бала топқа қосылды.',grpUnlinkOk:'Бала топтан шығарылды.',
  trT:'Қонақтың прогресін көшіру керек пе?',trD:(n,k)=>`Бұл құрылғыда орындалғаны: ${n}. Соны «${k}» профиліне көшірейік пе? Қонақ прогресі құрылғыда қала береді, ештеңе жоғалмайды.`,
  trYes:'Көшіру',trNo:'Қазір емес',trOk:'Прогресс көшірілді.',trBtn:n=>`Қонақтың прогресін көшіру (${n})`,
  accT:'Қолжетімділік коды',accLead:'Кодыңыз болса (мысалы, Kaspi арқылы төлегеннен кейін), оны осында енгізіңіз.',accCode:'Код (12 таңба)',
  accGo:'Іске қосу',accOk:'Код қабылданды.',accNone:'Белсенді жоспар әзірге жоқ.',accActive:'Белсенді жоспарлар',
  plans:{family_month:'Отбасы, 1 ай',family_lifetime:'Отбасы, мерзімсіз',center_month:'Орталық, 1 ай'},
  until:d=>`${d} дейін`,forever:'мерзімсіз',
  accountT:'Аккаунт',chPass:'Құпия сөзді ауыстыру',logout:'Шығу',delAcc:'Аккаунтты өшіру',passChanged:'Құпия сөз өзгертілді. Басқа құрылғыларда қайта кіру керек болады.',
  delAccT:'Аккаунтты өшіру',delAccWarnP:'Бәрі өшіріледі: аккаунт, барлық балалардың профильдері және олардың бүкіл прогресі. Мұны қайтару мүмкін емес.',
  delAccWarnT:'Бәрі өшіріледі: аккаунт, топтар, балалардың профильдері және олардың бүкіл прогресі. Мұны қайтару мүмкін емес.',
  delAccKeep:'Осы құрылғыдағы қонақ прогресі қалады.',delAccPass:'Растау үшін құпия сөзді енгізіңіз',delAccGo:'Иә, бәрін өшіру',delAccNo:'Жоқ, қалдыру',
  accDeleted:'Аккаунт өшірілді.',loggedOut:'Аккаунттан шықтыңыз.',
  groups:'Топтар',groupsLead:`Топ жасап, балаларға оның кодын беріңіз. Балалар кодты «Топқа кіру» бетінде енгізеді. ${MAX_GROUPS} топқа дейін жасауға болады.`,
  noGroups:'Топ әзірге жоқ.',groupName:'Топ атауы (40 таңбаға дейін)',addGroup:'Топ жасау',kidsN:n=>`Балалар: ${n}`,
  joinCode:'Топ коды',codeHelp:'Балалар бұл кодты «Топқа кіру» бетінде енгізеді. Кодты ашық жерге жарияламаңыз.',
  rename:'Атауын өзгерту',newCode:'Жаңа код',newCodeT:'Жаңа код берейік пе?',newCodeD:'Ескі код жұмыс істемейді. Жаңа кодты балаларға беріңіз.',
  delGroupT:n=>`«${n}» тобын өшіру керек пе?`,delGroupD:'Топ өшіріледі. Ондағы балалар өшірілмейді, тек топтан шығарылады.',
  kidsInGroup:'Топ балалары',noKidsG:'Топта әзірге бала жоқ. Төменнен бала қосыңыз немесе ата-аналардан кодты өз кабинетінде енгізуін сұраңыз.',
  addKidGroup:'Топқа бала қосу',summary:'Ауылдар бойынша прогресс',doneN:n=>`Орындалды: ${n}`,noProg:'Әзірге ештеңе орындалған жоқ.',
  byParent:'ата-анасы қосқан',
  gT:'Топқа кіру',gLead:'Мұғалім берген кодты енгіз.',gCode:'Топ коды',gGo:'Кіру',
  gBad:'Мұндай код жоқ. Тексеріп, қайта байқап көр.',gNet:'Болмады. Мұғалімнен көмектесуін сұра.',gWait:'Сәл күтіп, қайта байқап көр.',
  gPickT:'Сен кімсің?',gPickLead:'Өз суретің мен лақап атыңды бас.',gEmpty:'Мұнда әзірге ешкім жоқ. Мұғалімнен сені қосуын сұра.',
  gLeave:'Топтан шығу',gEnded:'Сабақ уақыты бітті. Ары қарай ойнағың келсе, кодты қайта енгіз.',gHello:n=>`Сәлем, ${n}!`,
  whoT:'Кім ойнайды?',whoGuestD:'Қонақ ретінде ойнау',gLabel:n=>`Топ: ${n}`,
  avatars:{tulpar:'Тұлпар',samuryk:'Самұрық',burkit:'Бүркіт',at:'Ат',tura:'Тура',uazir:'Уәзір',pil:'Піл',patsha:'Патша'},
  err:{
    INVALID_EMAIL:'Пошта мекенжайын тексеріңіз: ол name@example.com сияқты болуы керек.',
    WEAK_PASSWORD:x=>`Құпия сөз тым қысқа: кемінде ${x.min||MIN_PASS} таңба керек.`,
    PASSWORD_TOO_LONG:x=>`Құпия сөз тым ұзын: ${x.max||128} таңбадан аспауы керек.`,
    INVALID_ROLE:'Сіз кім екеніңізді таңдаңыз: ата-ана немесе мұғалім.',INVALID_LANG:'Тілді таңдаңыз.',
    CONSENT_REQUIRED:'Құпиялылық саясатымен келісу керек.',
    ADULT_REQUIRED:'Тіркелу тек ересектерге арналған: 18 жаста екеніңізді растаңыз.',
    INVALID_NICKNAME:'Лақап ат 1 мен 20 таңба аралығында болуы керек.',INVALID_AVATAR:'Тізімнен суретті таңдаңыз.',
    INVALID_GROUP_NAME:'Топ атауы 1 мен 40 таңба аралығында болуы керек.',
    BAD_REQUEST:'Деректерді өңдеу мүмкін болмады. Бетті жаңартып, қайта байқап көріңіз.',
    UNAUTHORIZED:'Аккаунтқа кіру керек.',BAD_CREDENTIALS:'Пошта немесе құпия сөз дұрыс емес.',WRONG_PASSWORD:'Қазіргі құпия сөз дұрыс емес.',
    TEACHER_ONLY:'Бұл тек мұғалімге қолжетімді.',BAD_ORIGIN:'Сұраныс қабылданбады. Сайтты әдеттегі мекенжайымен ашып, қайталаңыз.',
    NOT_FOUND:'Табылмады. Мүмкін, ол бұрын өшірілген. Бетті жаңартыңыз.',EMAIL_TAKEN:'Бұл пошта тіркелген. Кіріп көріңіз.',
    CHILD_LIMIT:x=>`${x.max||MAX_CHILDREN} баладан артық қосуға болмайды.`,GROUP_LIMIT:x=>`${x.max||MAX_GROUPS} топтан артық жасауға болмайды.`,
    PROGRESS_LIMIT:'Осы бала үшін сақталатын прогрестің шегіне жеттіңіз.',
    CODE_INVALID:'Мұндай код жоқ. Барлық таңбаның дұрыс енгізілгенін тексеріңіз.',CODE_USED:'Бұл код бұрын қолданылған.',
    GROUP_CODE_INVALID:'Мұндай кодты топ табылмады. Кодты тексеріңіз.',GROUP_TOKEN_INVALID:'Топ сеансы аяқталды. Топ кодын қайта енгізіңіз.',
    RATE_LIMITED:x=>`Әрекет тым көп. Шамамен ${Math.max(1,Math.ceil((x.retry_after||60)/60))} мин. күтіп, қайталаңыз.`,
    INTERNAL:'Серверде ақау болды. Сәл кейін қайталап көріңіз.',NETWORK:'Интернетпен байланыс жоқ. Қосылымды тексеріп, қайталаңыз.',
    LOCAL_CHECK:'Барлық өрісті толтырыңыз.'
  }
}};

/* ================= мелочи ================= */
let app=null; /* мост из app.js */
const tx=()=>AT[app?app.lang():'kz'];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=(s,r)=>(r||document).querySelector(s);
const safe=st=>({get(k){try{return st().getItem(k);}catch(e){return null;}},set(k,v){try{st().setItem(k,v);return true;}catch(e){return false;}},del(k){try{st().removeItem(k);}catch(e){}},
  keys(){try{const o=[];const s=st();for(let i=0;i<s.length;i++)o.push(s.key(i));return o;}catch(e){return [];}}});
const LOCAL=safe(()=>localStorage), SESS=safe(()=>sessionStorage);
const jget=(st,k,d)=>{try{const v=JSON.parse(st.get(k)||'null');return v==null?d:v;}catch(e){return d;}};
const normCode=v=>String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const fmtDate=sec=>{const d=new Date(sec*1000);return String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0')+'.'+d.getFullYear();};
const apiLang=()=>app&&app.lang()==='ru'?'ru':'kk';

/* ================= API ================= */
class ApiErr extends Error{constructor(status,code,extra){super(code);this.status=status;this.code=code;this.extra=extra||{};}}
async function api(method,path,body,opt){
  const o=opt||{},headers={},init={method,credentials:'same-origin',headers};
  if(body!==undefined){headers['content-type']='application/json';init.body=JSON.stringify(body);}
  if(o.token)headers.authorization='Bearer '+o.token;
  if(o.key)headers['x-tb-key']=o.key;
  const ac=typeof AbortController==='function'?new AbortController():null,to=ac?setTimeout(()=>ac.abort(),15000):0;
  if(ac)init.signal=ac.signal;
  let r;
  try{r=await fetch(path,init);}catch(e){throw new ApiErr(0,'NETWORK');}finally{if(to)clearTimeout(to);}
  let data=null;try{data=await r.json();}catch(e){}
  if(!r.ok){const er=(data&&data.error)||{};throw new ApiErr(r.status,er.code||(r.status>=500?'INTERNAL':'BAD_REQUEST'),er);}
  return data||{};
}
function errText(e){
  const T=tx().err,c=e&&e.code||'INTERNAL',f=T[c]===undefined?T.BAD_REQUEST:T[c];
  return typeof f==='function'?f(e.extra||{}):f;
}
const isNet=e=>e&&(e.code==='NETWORK'||e.status>=500||e.code==='RATE_LIMITED');

/* ================= состояние ================= */
const S={
  user:null,userKnown:false,access:null,children:[],groups:[],
  unlocked:false,screen:'gate',form:{},msg:null,scope:'form',openKids:new Set(),cabReady:false,busy:false,gate:null,
  edit:null,adding:false,gd:null,gdLoading:false,confirm:null,
  child:null,ctx:null,grp:null,gnote:'',seq:0
};
const KID_CACHE='tb-kids';
const PROG_KEYS=['tb-prog','tb-aprog','tb-kor','tb-leg','tb-pz','tb-ald','tb-aul'];

/* ================= прогресс ребёнка на сервере ================= */
/* Источник правды на устройстве: кэш записей tb-sync:<id> (localStorage для родителя, sessionStorage для группы) + очередь «ещё не отправлено».
   Любое изменение в игре → LS.ov.set → onChanged → новые записи в кэш и очередь → flush (PUT). Нет сети или сбой: очередь ждёт, игра идёт локально. */
const rkey=r=>r.aul_id+'|'+r.task_id;
const strip=r=>({aul_id:r.aul_id,task_id:r.task_id,status:r.status==='solved'?'solved':'started',stars:r.stars|0,tumar_id:r.tumar_id||null});
function mergeRec(a,b){
  if(!a)return strip(b);
  return {aul_id:a.aul_id,task_id:a.task_id,status:a.status==='solved'||b.status==='solved'?'solved':'started',stars:Math.max(a.stars|0,b.stars|0),tumar_id:a.tumar_id||b.tumar_id||null};
}
const st_=src=>src==='group'?SESS:LOCAL;
function readCtxCache(child,src){
  const o=jget(st_(src),'tb-sync:'+child.id,null);
  const recs={};
  if(o&&o.recs&&typeof o.recs==='object')Object.keys(o.recs).forEach(k=>{const r=o.recs[k];if(r&&typeof r.aul_id==='string'&&typeof r.task_id==='string')recs[k]=strip(r);});
  return {recs,dirty:new Set(o&&Array.isArray(o.dirty)?o.dirty.filter(k=>recs[k]):[])};
}
function writeCtx(ctx){st_(ctx.src).set('tb-sync:'+ctx.child.id,JSON.stringify({recs:ctx.recs,dirty:[...ctx.dirty]}));}
const pending=()=>S.ctx?S.ctx.dirty.size:0;

function persistActive(){
  const c=S.child;
  if(!c){LOCAL.del('tb-active');SESS.del('tb-gactive');return;}
  const v=JSON.stringify({id:c.id,nickname:c.nickname,avatar:c.avatar});
  if(c.src==='group'){SESS.set('tb-gactive',v);LOCAL.del('tb-active');}else{LOCAL.set('tb-active',v);SESS.del('tb-gactive');}
}
function clearLocalData(){ /* локальные кэши детей: при выходе и удалении аккаунта */
  LOCAL.keys().filter(k=>k.startsWith('tb-sync:')||k.startsWith('tb-cl:')||k===KID_CACHE||k==='tb-active'||k==='tb-acct').forEach(k=>LOCAL.del(k));
}

function activate(child,src){
  deactivate(true);
  const ctx={child:{id:child.id,nickname:child.nickname,avatar:child.avatar},src,recs:{},dirty:new Set(),busy:false,retry:0,timer:0,stop:false,needLogin:false};
  const c=readCtxCache(ctx.child,src);ctx.recs=c.recs;ctx.dirty=c.dirty;
  S.ctx=ctx;S.child={...ctx.child,src};S.seq++;
  persistActive();
  /* всё, что не идёт в API (шаги на Пути батыра, стрик, победы над ботами), хранится у ребёнка локально на этом устройстве */
  const lk='tb-cl:'+child.id,loc=jget(st_(src),lk,{});
  const ov={get(k){return PROG_KEYS.includes(k)?null:(loc[k]==null?null:loc[k]);},
    set(k,v){if(PROG_KEYS.includes(k))scheduleChanged();else{loc[k]=v;st_(src).set(lk,JSON.stringify(loc));}}};
  app.enterChild(ov);
  app.addRecords(Object.values(ctx.recs));
  refreshFromServer(ctx,S.seq);
}
function deactivate(keepView){
  const ctx=S.ctx;
  clearTimeout(changeT);onChanged();
  if(ctx){clearTimeout(ctx.timer);clearTimeout(ctx.rtimer);flush(ctx,true);}
  if(S.child){app.leaveChild();}
  S.ctx=null;S.child=null;
  if(!keepView)persistActive();
}
let changeT=0;
function scheduleChanged(){clearTimeout(changeT);changeT=setTimeout(onChanged,250);}
function onChanged(){
  const ctx=S.ctx;if(!ctx)return;
  let n=0;
  app.exportRecords().forEach(r=>{const k=rkey(r);if(!ctx.recs[k]){ctx.recs[k]=strip(r);ctx.dirty.add(k);n++;}});
  if(n){writeCtx(ctx);flush(ctx);}
}
const putRecs=(ctx,items)=>ctx.src==='group'
  ?api('PUT','/api/group/progress',{child_id:ctx.child.id,items},{token:S.grp&&S.grp.token})
  :api('PUT','/api/progress',{child_id:ctx.child.id,items});
const getRecs=ctx=>ctx.src==='group'
  ?api('GET','/api/group/progress?child_id='+encodeURIComponent(ctx.child.id),undefined,{token:S.grp&&S.grp.token})
  :api('GET','/api/progress?child_id='+encodeURIComponent(ctx.child.id));
async function flush(ctx,once){
  if(ctx.busy||!ctx.dirty.size||ctx.stop)return;
  if(ctx.src==='group'&&!(S.grp&&S.grp.token)){rejoin().then(r=>{if(r==='ok')flush(ctx);else if(r==='net'&&!once){clearTimeout(ctx.timer);ctx.timer=setTimeout(()=>flush(ctx),15000);}});return;}
  ctx.busy=true;
  try{
    while(ctx.dirty.size){
      const keys=[...ctx.dirty].slice(0,500);
      await putRecs(ctx,keys.map(k=>strip(ctx.recs[k])));
      keys.forEach(k=>ctx.dirty.delete(k));writeCtx(ctx);ctx.retry=0;
    }
  }catch(e){syncError(ctx,e,once);}
  finally{ctx.busy=false;}
}
function syncError(ctx,e,once){
  if(e.code==='GROUP_TOKEN_INVALID'){endGroup(true);return;} /* токен на 4 часа истёк: устройство само входит заново по запомненному коду */
  if(e.code==='UNAUTHORIZED'){ctx.needLogin=true;return;}               /* войдёт взрослый в кабинете: очередь уйдёт сама */
  if(e.code==='NOT_FOUND'){if(S.ctx===ctx){deactivate();app.go('home');}return;} /* ребёнка уже нет на сервере */
  if(e.code==='PROGRESS_LIMIT'){ctx.stop=true;return;}
  if(e.code==='BAD_REQUEST'||e.code==='BAD_ORIGIN'){ctx.dirty.clear();writeCtx(ctx);return;}
  if(once)return;
  const wait=e.code==='RATE_LIMITED'&&e.extra.retry_after?e.extra.retry_after:Math.min(300,5*Math.pow(2,ctx.retry++));
  clearTimeout(ctx.timer);ctx.timer=setTimeout(()=>flush(ctx),wait*1000);
}
async function refreshFromServer(ctx,seq){
  let items;
  try{items=(await getRecs(ctx)).items||[];}catch(e){
    if(e.code==='GROUP_TOKEN_INVALID')endGroup(true);
    else if(e.code==='NOT_FOUND'&&S.ctx===ctx){deactivate();app.go('home');}
    else if(e.code==='UNAUTHORIZED')ctx.needLogin=true;
    else if(isNet(e)&&(ctx.rtry=(ctx.rtry||0)+1)<=8){clearTimeout(ctx.rtimer);ctx.rtimer=setTimeout(()=>{if(S.ctx===ctx)refreshFromServer(ctx,seq);},Math.min(120,10*ctx.rtry)*1000);}
    return;
  }
  ctx.rtry=0;
  if(S.ctx!==ctx||seq!==S.seq)return;
  const onSrv=new Set();
  items.forEach(it=>{if(!it||typeof it.aul_id!=='string')return;const k=rkey(it);onSrv.add(k);ctx.recs[k]=mergeRec(ctx.recs[k],it);});
  Object.keys(ctx.recs).forEach(k=>{if(!onSrv.has(k))ctx.dirty.add(k);}); /* то, чего на сервере нет, отправим */
  writeCtx(ctx);
  app.addRecords(Object.values(ctx.recs));
  app.softRender();
  flush(ctx);
}
async function transferGuest(child){
  const recs=app.guestRecords();
  for(let i=0;i<recs.length;i+=500)await api('PUT','/api/progress',{child_id:child.id,items:recs.slice(i,i+500)});
  if(S.ctx&&S.ctx.child.id===child.id)refreshFromServer(S.ctx,S.seq);
  return recs.length;
}
window.addEventListener('online',()=>{if(S.ctx){S.ctx.retry=0;flush(S.ctx);}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(S.ctx)flush(S.ctx);checkGroupExpiry();}});

/* ================= группа в центре: токен в sessionStorage, сеанс 4 часа ================= */
function loadGroup(){
  const g=jget(SESS,'tb-grp',null);
  if(g&&typeof g.token==='string'&&g.exp>Date.now()){S.grp=g;return true;}
  SESS.del('tb-grp');S.grp=null;
  const d=devInfo(); /* код запомнен на устройстве: список детей из кэша, токен получим при первой записи */
  if(d){S.grp={token:null,exp:0,code:d.code,name:d.name||'',type:d.type||'group',children:Array.isArray(d.kids)?d.kids:[],classAuls:Array.isArray(d.auls)?d.auls:[]};return true;}
  return false;
}
function saveGroup(){if(S.grp&&S.grp.token)SESS.set('tb-grp',JSON.stringify(S.grp));}
function endGroup(expired){
  if(expired){ /* сеанс на 4 часа закончился: тихо входим заново по коду, который помнит устройство */
    if(S.grp)S.grp.token=null;SESS.del('tb-grp');
    rejoin().then(r=>{if(S.ctx)flush(S.ctx);if(r==='bad'){app.render();}});
    return;
  }
  forgetDevice();
  if(S.user&&S.user.role==='parent')restoreParentChild();
  app.render();
}
function checkGroupExpiry(){if(S.grp&&S.grp.token&&S.grp.exp<=Date.now())endGroup(true);}
function armGroupTimer(){
  clearTimeout(S.grpT);
  if(S.grp&&S.grp.exp)S.grpT=setTimeout(checkGroupExpiry,Math.min(2147483000,Math.max(1000,S.grp.exp-Date.now()+500)));
}
function restoreParentChild(){
  const a=jget(LOCAL,'tb-active',null);
  if(a&&a.id&&!S.child)activate(a,'parent');
}

/* ================= шапка и главная ================= */
function entryVisible(){return REGISTRATION_ENABLED||authParam;}
function chrome(){
  if(!app)return;
  const T=tx(),v=app.view(),inAx=v==='adult'||v==='group';
  const ab=$('#adultBtn');
  if(ab){ab.hidden=!entryVisible()||inAx;ab.textContent=T.adultBtn;ab.title=T.adultBtnT;ab.setAttribute('aria-label',T.adultBtnT);}
  const wc=$('#whoChip');
  if(wc){
    const show=!inAx&&(S.child||S.grp||(S.user&&S.user.role==='parent'));
    wc.hidden=!show;
    if(show){
      wc.innerHTML=(S.child?`<span class="ax-av ax-av-s">${app.avatar(S.child.avatar)}</span><b>${esc(S.child.nickname)}</b>`:`<b>${esc(T.whoNone)}</b>`);
      wc.title=T.whoT;wc.setAttribute('aria-label',T.whoT+(S.child?': '+S.child.nickname:''));
    }
  }
}
function mountHome(el){
  if(!el)return;
  const T=sp();
  el.innerHTML=`<div class="ax-homelink sp-home"><button type="button" class="btn wide" data-sp="teacher">${esc(T.menuTeacher)}</button><button type="button" class="btn wide" data-sp="parent">${esc(T.menuParent)}</button><button type="button" class="btn wide" data-sp="join">${esc(T.menuJoin)}</button></div>`;
}
function footHTML(){const T=sp();return `<button type="button" class="lnk-b" data-sp="teacher">${esc(T.menuTeacher)}</button> · <button type="button" class="lnk-b" data-sp="parent">${esc(T.menuParent)}</button> · <button type="button" class="lnk-b" data-sp="join">${esc(T.menuJoin)}</button>`;}
function openSpace(kind){
  if(kind==='join'){S.screen=S.grp?'gpick':'gcode';S.msg=null;S.form={};S.gnote='';app.go('group');return;}
  S.spKind=kind==='parent'?'family':'group';S.sp=null;
  openAdult();
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-sp]');if(!b||!app)return;e.preventDefault();openSpace(b.dataset.sp);},true); /* capture: панель настроек гасит всплытие кликов */
function openAdult(){
  S.unlocked=false;S.screen='gate';S.msg=null;S.form={};newGate();
  app.go('adult');
}
function openGroupEntry(){
  S.screen=S.grp?'gpick':'gcode';S.msg=null;S.form={};S.gnote='';
  app.go('group');
}
function leaveZone(){S.unlocked=false;S.form={};S.msg=null;S.edit=null;S.adding=false;S.gd=null;closeOv();app.go('home');}

/* ================= оверлей (свой, не #ov игры) ================= */
let aov=null;
function openOv(html,onKey){
  closeOv();
  aov=document.createElement('div');aov.className='ov ax-ov';aov.innerHTML=`<div class="ovc ax-dlg" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(aov);document.documentElement.classList.add('modal');
  aov.addEventListener('click',e=>{if(e.target===aov&&aov.dataset.lock!=='1')closeOv();});
  const f=$('button,input',aov);if(f)f.focus();
  return aov;
}
function closeOv(){if(aov){aov.remove();aov=null;}document.documentElement.classList.remove('modal');}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&aov&&aov.dataset.lock!=='1')closeOv();});

/* ================= «Кто играет?» (для ребёнка, без паролей) ================= */
async function openWho(){
  const T=tx();
  let kids=[];
  if(S.grp){kids=S.grp.children||[];}
  else{
    kids=S.children.length?S.children:jget(LOCAL,KID_CACHE,[]);
    if(S.user&&!S.children.length){try{await loadChildren();kids=S.children;}catch(e){}}
  }
  const cur=S.child?S.child.id:null;
  const tile=k=>`<button type="button" class="ax-tile ${k.id===cur?'on':''}" data-pick="${esc(k.id)}"><span class="ax-av">${app.avatar(k.avatar)}</span><b>${esc(k.nickname)}</b></button>`;
  const html=`<h2>${esc(S.grp?sp().who:T.whoT)}</h2>
    ${S.grp?`<p class="note">${esc(T.gLabel(S.grp.name))}</p>`:''}
    <div class="ax-tiles">${kids.map(tile).join('')}</div>
    ${S.grp?'':`<button type="button" class="btn ax-wide ${cur?'':'btn-gold'}" data-pick="">${esc(T.whoGuestD)}</button>`}
    ${S.grp?`<button type="button" class="btn" id="axOtherKid">${esc(sp().other)}</button><button type="button" class="btn btn-sm" id="axLeaveGrp">${esc(S.grp.type==='family'?sp().leaveFamily:sp().leaveGroup)}</button>`:''}
    <button type="button" class="btn btn-sm" id="axWhoClose">${esc(T.cancel)}</button>`;
  const o=openOv(html);
  o.addEventListener('click',e=>{
    const b=e.target.closest('[data-pick]');
    if(b){const id=b.dataset.pick;closeOv();pickChild(id);return;}
    if(e.target.id==='axWhoClose')closeOv();
    if(e.target.id==='axOtherKid'){closeOv();S.screen='gpick';app.go('group');}
    if(e.target.id==='axLeaveGrp'){closeOv();spGateDialog(()=>{endGroup(false);app.go('home');});}
  });
}
function pickChild(id){
  if(!id){deactivate();app.go('home');return;}
  const src=S.grp?'group':'parent';
  const list=src==='group'?(S.grp.children||[]):(S.children.length?S.children:jget(LOCAL,KID_CACHE,[]));
  const k=list.find(x=>x.id===id);if(!k)return;
  if(S.child&&S.child.id===id){app.go('home');return;}
  activate(k,src);
  app.go('home');
  if(src==='group'){app.toast(sp().hi(k.nickname));afterPick(k);}
}

/* ================= данные взрослого ================= */
async function loadUser(){
  try{
    const r=await api('GET','/api/auth/me');
    S.user=r.user;S.userKnown=true;LOCAL.set('tb-acct','1');
    await Promise.all([(r.user.role==='teacher'?loadGroups():loadChildren()).catch(()=>{}),loadAccess().catch(()=>{})]);
    if(S.ctx&&S.ctx.needLogin){S.ctx.needLogin=false;flush(S.ctx);}
  }catch(e){
    if(e.code==='UNAUTHORIZED'){S.user=null;LOCAL.del('tb-acct');}
    S.userKnown=true;
  }
  S.cabReady=true;
  chrome();
}
async function loadChildren(){
  const r=await api('GET','/api/children');
  S.children=r.children||[];
  LOCAL.set(KID_CACHE,JSON.stringify(S.children.filter(c=>c.owned!==false).map(c=>({id:c.id,nickname:c.nickname,avatar:c.avatar}))));
  if(S.child&&S.child.src==='parent'&&!S.children.some(c=>c.id===S.child.id)){deactivate();}
  chrome();
  return S.children;
}
async function loadAccess(){
  const a=await api('GET','/api/access/me');
  S.access=a;app.setAccess(a);
  return a;
}

/* ================= экраны ================= */
const needAdultView=()=>app.view()==='adult'||app.view()==='group';
function render(root){
  const v=app.view();
  if(v==='group')return renderGroupKid(root);
  if(!REGISTRATION_ENABLED)return renderSpace(root);
  if(!S.unlocked)return renderGate(root);
  if(!S.userKnown){root.innerHTML=`<div class="sheet paper ax"><p class="lead">${esc(tx().loading)}</p></div>`;
    loadUser().then(()=>{if(app.view()==='adult'){S.screen=S.user?'cab':'login';rerender();}});return;}
  const sc=S.screen;
  if(S.user&&!S.cabReady){root.innerHTML=`<div class="sheet paper ax"><p class="lead">${esc(tx().loading)}</p></div>`;return;}
  if(!S.user&&!['login','register'].includes(sc))S.screen='login';
  if(S.user&&['login','register','gate'].includes(S.screen))S.screen='cab';
  switch(S.screen){
    case 'login':return renderLogin(root);
    case 'register':return renderRegister(root);
    case 'password':return renderPassword(root);
    case 'delete':return renderDelete(root);
    case 'group':return renderGroupDetail(root);
    default:return renderCab(root);
  }
}
let rootEl=null;
function rerender(){if(rootEl&&needAdultView()){const sy=window.scrollY;render(rootEl);window.scrollTo({top:sy});}}
function msgHTML(scope){
  if(!S.msg||S.msg.scope!==scope)return '';
  return `<p class="ax-${S.msg.err?'err':'ok'}" role="${S.msg.err?'alert':'status'}">${esc(S.msg.text)}</p>`;
}
const setMsg=(text,err,scope)=>{S.msg=text?{text,err:!!err,scope:scope||S.scope}:null;};
const val=n=>esc(S.form[n]==null?'':S.form[n]);

/* --- проверка для взрослых: двузначное на однозначное --- */
function newGate(){
  const a=12+Math.floor(Math.random()*38),b=3+Math.floor(Math.random()*7);
  S.gate={a,b};
}
function renderGate(root){
  const T=tx();if(!S.gate)newGate();
  root.innerHTML=`<div class="sheet paper ax ax-gate"><div class="ax-top"><button type="button" class="btn btn-gold ax-big" data-act="exit">← ${esc(T.gateBack)}</button></div>
    <h1>${esc(T.gateT)}</h1><p class="lead">${esc(T.gateKid)}</p>
    <form class="box ax-form" data-form="gate" autocomplete="off" novalidate>
      <p class="lead" style="margin:0">${esc(T.gateLead)}</p>
      <p class="ax-sum" aria-live="polite">${S.gate.a} × ${S.gate.b} = ?</p>
      ${msgHTML('form')}
      <label class="ax-f"><span>${esc(T.gateAns)}</span><input name="ans" id="axAns" inputmode="numeric" pattern="[0-9]*" autocomplete="off" value="${val('ans')}"></label>
      <button type="submit" class="btn btn-red ax-big">${esc(T.gateGo)}</button>
    </form></div>`;
}
function submitGate(){
  const T=tx(),n=parseInt(String(S.form.ans||'').trim(),10);
  if(n===S.gate.a*S.gate.b){S.unlocked=true;S.form={};setMsg('');S.screen=REGISTRATION_ENABLED?(S.user?'cab':'login'):(jget(SESS,'tb-newkey',null)?'spkey':getKey()?'spcab':'spchoose');S.userKnown=S.userKnown;rerender();return;}
  newGate();S.form={};setMsg(T.gateWrong,true,'form');rerender();
  const i=$('#axAns');if(i)i.focus();
}

/* --- поля --- */
function passField(name,label,id){
  const T=tx();
  return `<label class="ax-f"><span>${esc(label)}</span><span class="ax-pw"><input type="password" name="${name}" id="${id}" autocomplete="${name==='password'||name==='cur'?'current-password':'new-password'}" value="${val(name)}"><button type="button" class="btn btn-sm" data-act="pw" data-for="${id}" aria-pressed="false">${esc(T.show)}</button></span></label>`;
}
function avatarPicker(sel,name){
  const T=tx();
  return `<div class="ax-avs" role="radiogroup" aria-label="${esc(T.avatar)}">${AVATARS.map(a=>`<button type="button" role="radio" aria-checked="${a===sel}" class="ax-avb ${a===sel?'on':''}" data-act="av" data-name="${name}" data-av="${a}" aria-label="${esc(T.avatars[a])}"><span class="ax-av">${app.avatar(a)}</span><small>${esc(T.avatars[a])}</small></button>`).join('')}</div>`;
}

/* --- вход --- */
function renderLogin(root){
  const T=tx();
  root.innerHTML=`<div class="sheet paper ax">${topBar()}<h1>${esc(T.loginT)}</h1><p class="lead">${esc(T.loginLead)}</p>
    <form class="box ax-form" data-form="login" novalidate>${msgHTML('form')}
      <label class="ax-f"><span>${esc(T.email)}</span><input type="email" name="email" id="axEmail" autocomplete="email" inputmode="email" autocapitalize="off" value="${val('email')}"></label>
      ${passField('password',T.password,'axPass')}
      <button type="submit" class="btn btn-red ax-big">${esc(T.loginGo)}</button>
    </form>
    <p class="note">${esc(T.guestNote)}</p>
    <div class="row"><span class="note">${esc(T.noAcc)}</span><button type="button" class="btn" data-act="toReg">${esc(T.toReg)}</button></div></div>`;
}
function renderRegister(root){
  const T=tx();
  if(S.form.role==null)S.form.role='parent';
  if(S.form.lang==null)S.form.lang=app.lang()==='ru'?'ru':'kk';
  const lk=app.lang()==='ru'?'ru':'kk';
  root.innerHTML=`<div class="sheet paper ax">${topBar()}<h1>${esc(T.regT)}</h1><p class="lead">${esc(T.regLead)}</p>
    <form class="box ax-form" data-form="register" novalidate>${msgHTML('form')}
      <label class="ax-f"><span>${esc(T.email)}</span><input type="email" name="email" id="axEmail" autocomplete="email" inputmode="email" autocapitalize="off" value="${val('email')}"></label>
      ${passField('password',T.password,'axPass')}<p class="note" style="margin-top:-6px">${esc(T.passMin(MIN_PASS))}</p>
      <fieldset class="ax-fs"><legend>${esc(T.role)}</legend><div class="ax-seg" role="radiogroup">
        ${[['parent',T.roleParent],['teacher',T.roleTeacher]].map(([v,l])=>`<button type="button" role="radio" aria-checked="${S.form.role===v}" class="ax-segb ${S.form.role===v?'on':''}" data-act="seg" data-name="role" data-v="${v}">${esc(l)}</button>`).join('')}</div></fieldset>
      <fieldset class="ax-fs"><legend>${esc(T.lang)}</legend><div class="ax-seg" role="radiogroup">
        ${[['kk',T.langKz],['ru',T.langRu]].map(([v,l])=>`<button type="button" role="radio" aria-checked="${S.form.lang===v}" class="ax-segb ${S.form.lang===v?'on':''}" data-act="seg" data-name="lang" data-v="${v}">${esc(l)}</button>`).join('')}</div></fieldset>
      <label class="ax-chk"><input type="checkbox" name="adult" ${S.form.adult?'checked':''}><span>${esc(T.adultChk)}</span></label>
      <label class="ax-chk"><input type="checkbox" name="consent" ${S.form.consent?'checked':''}><span>${esc(T.privChk)} <a href="privacy.html#${lk}" target="_blank" rel="noopener">${esc(T.privLink)}</a></span></label>
      <button type="submit" class="btn btn-red ax-big">${esc(T.regGo)}</button>
    </form>
    <div class="row"><span class="note">${esc(T.haveAcc)}</span><button type="button" class="btn" data-act="toLogin">${esc(T.toLogin)}</button></div></div>`;
}
function topBar(back){
  const T=tx();
  return `<div class="ax-top"><button type="button" class="btn btn-sm" data-act="${back||'exit'}">← ${esc(back?T.back:T.toGame)}</button></div>`;
}

/* --- кабинет --- */
function activePlans(){
  const T=tx(),a=S.access;
  if(!a)return '';
  if(!a.active||!a.active.length)return `<p class="note">${esc(T.accNone)}</p>`;
  return `<h3 style="font-size:1.05rem">${esc(T.accActive)}</h3><ul class="ax-plans">${a.active.map(p=>`<li><b>${esc(T.plans[p.plan]||p.plan)}</b> · ${esc(p.expires_at?T.until(fmtDate(p.expires_at)):T.forever)}</li>`).join('')}</ul>`;
}
function childCard(c){
  const T=tx(),active=S.child&&S.child.id===c.id;
  const unsent=active?pending():0;
  let html=`<div class="ax-kid ${active?'on':''}"><span class="ax-av ax-av-l">${app.avatar(c.avatar)}</span>
    <div class="ax-kidm"><b>${esc(c.nickname)}</b>${active?`<span class="chip">${esc(T.playNow)}</span>`:''}${c.group_id?`<small>${esc(T.grpLinked)}</small>`:''}${unsent?`<small>${esc(T.unsent(unsent))}</small>`:''}</div>
    <div class="ax-kida"><button type="button" class="btn btn-red" data-act="play" data-id="${esc(c.id)}">${esc(T.play)}</button><button type="button" class="btn btn-sm" data-act="editKid" data-id="${esc(c.id)}">${esc(T.edit)}</button></div></div>`;
  if(S.edit===c.id)html+=editPanel(c);
  return html;
}
function editPanel(c){
  const T=tx(),f=S.form;
  if(f.enick==null){f.enick=c.nickname;f.eav=c.avatar;}
  const guestN=app.guestRecords().length;
  return `<form class="box ax-form ax-edit" data-form="editKid" data-id="${esc(c.id)}" novalidate>${msgHTML('kid')}
    <label class="ax-f"><span>${esc(T.nick)}</span><input name="enick" maxlength="20" autocomplete="off" value="${val('enick')}"></label>
    ${avatarPicker(f.eav,'eav')}
    <div class="row"><button type="submit" class="btn btn-red">${esc(T.save)}</button><button type="button" class="btn btn-sm" data-act="cancelEdit">${esc(T.cancel)}</button></div>
    ${guestN?`<button type="button" class="btn btn-sm" data-act="transfer" data-id="${esc(c.id)}">${esc(T.trBtn(guestN))}</button>`:''}
    <div class="ax-sep"></div><h3 style="font-size:1.05rem">${esc(T.grpLinkT)}</h3>
    ${c.group_id?`<p class="note">${esc(T.grpLinked)}</p><button type="button" class="btn btn-sm" data-act="unlink" data-id="${esc(c.id)}">${esc(T.grpUnlink)}</button>`
      :`<p class="note">${esc(T.grpLinkD)}</p><div class="ax-inline"><input name="gcode" class="ax-code-in" maxlength="10" autocomplete="off" autocapitalize="characters" placeholder="${esc(T.grpCode)}" value="${val('gcode')}" aria-label="${esc(T.grpCode)}"><button type="button" class="btn" data-act="link" data-id="${esc(c.id)}">${esc(T.grpLinkGo)}</button></div>`}
    <div class="ax-sep"></div><button type="button" class="btn btn-sm ax-danger" data-act="delKid" data-id="${esc(c.id)}">${esc(T.del)}</button></form>`;
}
function addKidForm(){
  const T=tx(),f=S.form;
  if(f.av==null)f.av=AVATARS[0];
  return `<form class="box ax-form" data-form="addKid" novalidate><h3>${esc(T.addKid)}</h3>${msgHTML('add')}
    <label class="ax-f"><span>${esc(T.nick)}</span><input name="nick" maxlength="20" autocomplete="off" value="${val('nick')}"></label>
    <p class="note" style="margin-top:-6px">${esc(T.nickHint)}</p>
    ${avatarPicker(f.av,'av')}
    <div class="row"><button type="submit" class="btn btn-red ax-big">${esc(T.add)}</button>${S.children.length?`<button type="button" class="btn btn-sm" data-act="cancelAdd">${esc(T.cancel)}</button>`:''}</div></form>`;
}
function redeemBox(){
  const T=tx();
  return `<div class="box ax-form"><h2 style="font-size:1.4rem">${esc(T.accT)}</h2><p class="note">${esc(T.accLead)}</p>
    <form class="ax-inline" data-form="redeem" novalidate><input name="code" class="ax-code-in" maxlength="16" autocomplete="off" autocapitalize="characters" placeholder="${esc(T.accCode)}" aria-label="${esc(T.accCode)}" value="${val('code')}"><button type="submit" class="btn btn-red">${esc(T.accGo)}</button></form>
    ${msgHTML('acc')}${activePlans()}</div>`;
}
function accountBox(){
  const T=tx();
  return `<div class="box"><h2 style="font-size:1.4rem">${esc(T.accountT)}</h2><div class="row">
    <button type="button" class="btn" data-act="toPass">${esc(T.chPass)}</button><button type="button" class="btn" data-act="logout">${esc(T.logout)}</button>
    <button type="button" class="btn btn-sm ax-danger" data-act="toDelete">${esc(T.delAcc)}</button></div></div>`;
}
function renderCab(root){
  const T=tx(),u=S.user,teacher=u.role==='teacher';
  let body='';
  if(!teacher){
    if(!S.children.length&&!S.adding)S.adding=true;
    const guestN=app.guestRecords().length;
    body=`<div class="box"><h2 style="font-size:1.4rem">${esc(T.kids)}</h2><p class="note">${esc(T.kidsLead)}</p>
      ${S.children.length?`<div class="ax-kids">${S.children.map(childCard).join('')}</div>`:`<p class="lead">${esc(T.noKids)}</p>${guestN?`<p class="note">${esc(T.guestHas(guestN))}</p>`:''}`}
      ${S.children.length>=MAX_CHILDREN?`<p class="note">${esc(T.kidLimit)}</p>`:S.adding?addKidForm():`<button type="button" class="btn" data-act="addKid">+ ${esc(T.addKid)}</button>`}</div>`;
  }else{
    body=`<div class="box"><h2 style="font-size:1.4rem">${esc(T.groups)}</h2><p class="note">${esc(T.groupsLead)}</p>
      ${!S.groups.length&&S.groupsLoaded?`<p class="lead">${esc(T.noGroups)}</p>`:`<div class="ax-kids">${S.groups.map(g=>`<div class="ax-kid"><div class="ax-kidm"><b>${esc(g.name)}</b><small>${esc(T.kidsN(g.children_count))}</small></div><div class="ax-kida"><button type="button" class="btn btn-red" data-act="openGroup" data-id="${esc(g.id)}">${esc(T.open)}</button></div></div>`).join('')}</div>`}
      ${S.groups.length>=MAX_GROUPS?'':`<form class="ax-inline" data-form="addGroup" novalidate><input name="gname" maxlength="40" autocomplete="off" placeholder="${esc(T.groupName)}" aria-label="${esc(T.groupName)}" value="${val('gname')}"><button type="submit" class="btn btn-red">${esc(T.addGroup)}</button></form>`}
      ${msgHTML('groups')}</div>`;
  }
  root.innerHTML=`<div class="sheet paper ax">${topBar()}${msgHTML('top')}<div><h1>${esc(teacher?T.cabTeaT:T.cabParT)}</h1><p class="note" style="margin-top:6px">${esc(T.signedAs)}: ${esc(u.email)}</p></div>
    ${body}${redeemBox()}${accountBox()}<p class="note">${esc(T.guestKept)}</p></div>`;
}

/* --- группа (учитель) --- */
async function openGroup(id){
  S.screen='group';S.gd={id,group:null,children:[],prog:{}};S.gdLoading=true;S.msg=null;S.form={};S.edit=null;S.adding=false;
  rerender();
  try{
    const [g,p]=await Promise.all([api('GET','/api/groups/'+encodeURIComponent(id)),api('GET','/api/progress')]);
    S.gd.group=g.group;S.gd.children=g.children||[];
    const ids=new Set(S.gd.children.map(c=>c.id));
    (p.items||[]).forEach(it=>{if(ids.has(it.child_id)&&it.status==='solved')(S.gd.prog[it.child_id]=S.gd.prog[it.child_id]||[]).push(it);});
  }catch(e){setMsg(errText(e),true,'top');if(e.code==='UNAUTHORIZED')sessionLost();}
  S.gdLoading=false;rerender();
}
function summaryHTML(cid){
  const T=tx(),L=app.lang(),recs=S.gd.prog[cid]||[];
  if(!recs.length)return `<p class="note">${esc(T.noProg)}</p>`;
  const per={};recs.forEach(r=>{per[r.aul_id]=(per[r.aul_id]||0)+1;});
  const cat=app.catalog().filter(c=>per[c.id]);
  const total=cat.reduce((s,c)=>s+Math.min(per[c.id],c.total),0);
  return `<div class="prows">${cat.map(c=>{const n=Math.min(per[c.id],c.total);return `<div class="crow"><span class="lbl">${esc(c.name[L])}</span><div class="track"><div class="fill" style="width:${c.total?n/c.total*100:0}%"></div></div><span class="v">${n}/${c.total}</span></div>`;}).join('')}</div>
    <p class="note" style="margin-top:6px">${esc(T.doneN(total))}</p>`;
}
function renderGroupDetail(root){
  const T=tx(),gd=S.gd;
  if(!gd||gd.loading||(S.gdLoading&&!gd.group)){root.innerHTML=`<div class="sheet paper ax">${topBar('toCab')}<p class="lead">${esc(T.loading)}</p></div>`;return;}
  if(!gd.group){root.innerHTML=`<div class="sheet paper ax">${topBar('toCab')}${msgHTML('top')}</div>`;return;}
  const g=gd.group,f=S.form;
  const kids=gd.children.length?`<div class="ax-kids">${gd.children.map(c=>`<details class="ax-kid ax-kidd" data-kid="${esc(c.id)}" ${S.edit===c.id||S.openKids.has(c.id)?'open':''}><summary><span class="ax-av ax-av-l">${app.avatar(c.avatar)}</span><span class="ax-kidm"><b>${esc(c.nickname)}</b>${c.owned===false?`<small>${esc(T.byParent)}</small>`:''}</span></summary>
      <div class="ax-kidb">${summaryHTML(c.id)}${c.owned!==false?`<div class="row"><button type="button" class="btn btn-sm" data-act="editKid" data-id="${esc(c.id)}">${esc(T.edit)}</button></div>`:''}</div>${S.edit===c.id?editPanelGroup(c):''}</details>`).join('')}</div>`:`<p class="lead">${esc(T.noKidsG)}</p>`;
  if(f.av==null)f.av=AVATARS[0];
  root.innerHTML=`<div class="sheet paper ax">${topBar('toCab')}
    <div><h1>${esc(g.name)}</h1></div>
    <div class="box hi ax-codebox"><h3>${esc(T.joinCode)}</h3><div class="ax-joincode" aria-label="${esc(T.joinCode)}">${esc(g.join_code)}</div>
      <div class="row"><button type="button" class="btn btn-gold ax-big" data-act="copyCode" data-code="${esc(g.join_code)}">${esc(T.copy)}</button></div><p class="note">${esc(T.codeHelp)}</p></div>
    ${msgHTML('top')}
    <div class="box"><h2 style="font-size:1.4rem">${esc(T.kidsInGroup)}</h2><p class="note">${esc(T.summary)}</p>${kids}</div>
    <form class="box ax-form" data-form="addKidGroup" novalidate><h3>${esc(T.addKidGroup)}</h3>${msgHTML('add')}
      <label class="ax-f"><span>${esc(T.nick)}</span><input name="nick" maxlength="20" autocomplete="off" value="${val('nick')}"></label>
      <p class="note" style="margin-top:-6px">${esc(T.nickHint)}</p>${avatarPicker(f.av,'av')}
      <button type="submit" class="btn btn-red ax-big">${esc(T.add)}</button></form>
    <div class="box ax-form"><h3>${esc(T.rename)}</h3>${msgHTML('rename')}<form class="ax-inline" data-form="renameGroup" novalidate><input name="gname2" maxlength="40" autocomplete="off" aria-label="${esc(T.groupName)}" value="${esc(f.gname2==null?g.name:f.gname2)}"><button type="submit" class="btn">${esc(T.save)}</button></form>
      <div class="row"><button type="button" class="btn btn-sm" data-act="newCode">${esc(T.newCode)}</button><button type="button" class="btn btn-sm ax-danger" data-act="delGroup">${esc(T.del)}</button></div></div></div>`;
}
function editPanelGroup(c){
  const T=tx(),f=S.form;
  if(f.enick==null){f.enick=c.nickname;f.eav=c.avatar;}
  return `<form class="box ax-form ax-edit" data-form="editKid" data-id="${esc(c.id)}" novalidate>${msgHTML('kid')}
    <label class="ax-f"><span>${esc(T.nick)}</span><input name="enick" maxlength="20" autocomplete="off" value="${val('enick')}"></label>${avatarPicker(f.eav,'eav')}
    <div class="row"><button type="submit" class="btn btn-red">${esc(T.save)}</button><button type="button" class="btn btn-sm" data-act="cancelEdit">${esc(T.cancel)}</button><button type="button" class="btn btn-sm ax-danger" data-act="delKid" data-id="${esc(c.id)}">${esc(T.del)}</button></div></form>`;
}

/* --- пароль и удаление --- */
function renderPassword(root){
  const T=tx();
  root.innerHTML=`<div class="sheet paper ax">${topBar('toCab')}<h1>${esc(T.chPass)}</h1>
    <form class="box ax-form" data-form="password" novalidate>${msgHTML('form')}${passField('cur',T.curPass,'axCur')}${passField('npw',T.newPass,'axNew')}
      <p class="note" style="margin-top:-6px">${esc(T.passMin(MIN_PASS))}</p><button type="submit" class="btn btn-red ax-big">${esc(T.save)}</button></form></div>`;
}
function renderDelete(root){
  const T=tx(),teacher=S.user.role==='teacher';
  root.innerHTML=`<div class="sheet paper ax">${topBar('toCab')}<h1>${esc(T.delAccT)}</h1>
    <form class="box ax-form ax-warn" data-form="delete" novalidate><p class="lead"><b>${esc(teacher?T.delAccWarnT:T.delAccWarnP)}</b></p><p class="note">${esc(T.delAccKeep)}</p>${msgHTML('form')}
      ${passField('dpw',T.delAccPass,'axDel')}
      <div class="row"><button type="submit" class="btn btn-red ax-danger-b">${esc(T.delAccGo)}</button><button type="button" class="btn btn-gold" data-act="toCab">${esc(T.delAccNo)}</button></div></form></div>`;
}

/* --- вход группы (для ребёнка) --- */
function kidErr(e){
  const T=tx();
  if(e.code==='GROUP_CODE_INVALID')return T.gBad;
  if(e.code==='RATE_LIMITED')return T.gWait;
  return T.gNet;
}
function renderGroupKid(root){
  const T=sp(),back=`<div class="ax-top"><button type="button" class="btn btn-gold ax-big" data-act="exit">← ${esc(tx().gateBack)}</button></div>`;
  if(S.screen==='gpick'&&S.grp){
    const kids=S.grp.children||[];
    root.innerHTML=`<div class="sheet paper ax">${back}<h1>${esc(T.who)}</h1><p class="note">${esc(tx().gLabel(S.grp.name))}</p>
      ${kids.length?`<div class="ax-tiles ax-tiles-l">${kids.map(k=>`<button type="button" class="ax-tile ${S.child&&S.child.id===k.id?'on':''}" data-act="gchild" data-id="${esc(k.id)}"><span class="ax-av">${app.avatar(k.avatar)}</span><b>${esc(k.nickname)}</b></button>`).join('')}</div>`:`<p class="lead">${esc(tx().gEmpty)}</p>`}
      <div class="row"><button type="button" class="btn btn-sm" data-act="gleave">${esc(S.grp.type==='family'?T.leaveFamily:T.leaveGroup)}</button></div></div>`;
    return;
  }
  root.innerHTML=`<div class="sheet paper ax">${back}<h1>${esc(T.joinT)}</h1><p class="lead">${esc(T.joinLead)}</p>
    <form class="box ax-form" data-form="gcode" novalidate>${msgHTML('form')}
      <label class="ax-f"><span>${esc(T.joinField)}</span><input name="gc" id="axGc" class="ax-code-in ax-code-big" maxlength="10" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${val('gc')}"></label>
      <button type="submit" class="btn btn-red ax-big">${esc(T.joinGo)}</button></form></div>`;
}

/* ================= обработчики ================= */
async function run(btn,fn){
  if(S.busy)return;S.busy=true;if(btn)btn.disabled=true;
  try{await fn();}catch(e){
    if(e&&e.code==='UNAUTHORIZED'&&S.user){sessionLost();}
    else setMsg(e instanceof ApiErr?errText(e):errText({code:'INTERNAL'}),true);
  }finally{S.busy=false;if(btn)btn.disabled=false;rerender();}
}
function sessionLost(){LOCAL.del('tb-acct');S.user=null;S.children=[];S.groups=[];S.cabReady=false;S.screen='login';setMsg(tx().err.UNAUTHORIZED,true,'form');}
async function afterLogin(user){
  S.user=user;S.userKnown=true;LOCAL.set('tb-acct','1');S.form={};setMsg('');S.screen='cab';S.edit=null;S.adding=false;
  if(user.role==='parent'){try{await loadChildren();}catch(e){}}
  else{try{await loadGroups();}catch(e){}}
  S.cabReady=true;
  loadAccess().catch(()=>{});
  if(S.ctx&&S.ctx.needLogin){S.ctx.needLogin=false;flush(S.ctx);}
  chrome();
}
async function loadGroups(){const r=await api('GET','/api/groups');S.groups=r.groups||[];S.groupsLoaded=true;}
function localCheck(f,fields){return fields.every(n=>String(f[n]==null?'':f[n]).trim());}

const FORMS={
  gate(){submitGate();},
  async login(){
    const f=S.form;
    if(!localCheck(f,['email','password'])){setMsg(tx().err.LOCAL_CHECK,true);return;}
    const r=await api('POST','/api/auth/login',{email:String(f.email).trim(),password:String(f.password)});
    await afterLogin(r.user);
  },
  async register(){
    const f=S.form,T=tx();
    if(!localCheck(f,['email','password'])){setMsg(T.err.LOCAL_CHECK,true);return;}
    if(String(f.password).length<MIN_PASS){setMsg(T.err.WEAK_PASSWORD({min:MIN_PASS}),true);return;}
    if(!f.adult||!f.consent){setMsg(T.chkNeed,true);return;}
    const r=await api('POST','/api/auth/register',{email:String(f.email).trim(),password:String(f.password),role:f.role,lang:f.lang,consent_version:CONSENT_VERSION,adult_confirmed:true});
    await afterLogin(r.user);
  },
  async addKid(){
    const f=S.form,T=tx();
    if(!String(f.nick||'').trim()){setMsg(T.err.INVALID_NICKNAME,true);return;}
    const first=!S.children.length;
    const r=await api('POST','/api/children',{nickname:String(f.nick).trim(),avatar:f.av||AVATARS[0]});
    S.form={};setMsg('');S.adding=false;
    await loadChildren();
    const n=app.guestRecords().length;
    if(first&&n>0)offerTransfer(r.child,n);
  },
  async addKidGroup(){
    const f=S.form,T=tx();
    if(!String(f.nick||'').trim()){setMsg(T.err.INVALID_NICKNAME,true);return;}
    await api('POST','/api/children',{nickname:String(f.nick).trim(),avatar:f.av||AVATARS[0],group_id:S.gd.id});
    S.form={};setMsg('');
    await openGroupQuiet();
  },
  async editKid(){
    const f=S.form,id=S.edit;
    if(!String(f.enick||'').trim()){setMsg(tx().err.INVALID_NICKNAME,true);return;}
    const r=await api('PUT','/api/children/'+encodeURIComponent(id),{nickname:String(f.enick).trim(),avatar:f.eav});
    if(S.child&&S.child.id===id){S.child.nickname=r.child.nickname;S.child.avatar=r.child.avatar;persistActive();}
    S.edit=null;S.form={};setMsg('');
    if(S.screen==='group')await openGroupQuiet();else await loadChildren();
  },
  async redeem(){
    const code=normCode(S.form.code);
    if(!code){setMsg(tx().err.LOCAL_CHECK,true);return;}
    await api('POST','/api/access/redeem',{code});
    S.form.code='';setMsg(tx().accOk,false,'acc');
    await loadAccess();
  },
  async addGroup(){
    const name=String(S.form.gname||'').trim();
    if(!name){setMsg(tx().err.INVALID_GROUP_NAME,true);return;}
    await api('POST','/api/groups',{name});
    S.form={};setMsg('');await loadGroups();
  },
  async renameGroup(){
    const name=String(S.form.gname2||'').trim();
    if(!name){setMsg(tx().err.INVALID_GROUP_NAME,true);return;}
    await api('PUT','/api/groups/'+encodeURIComponent(S.gd.id),{name});
    S.form={};setMsg(tx().done,false,'rename');await openGroupQuiet();await loadGroups().catch(()=>{});
  },
  async password(){
    const f=S.form,T=tx();
    if(!localCheck(f,['cur','npw'])){setMsg(T.err.LOCAL_CHECK,true);return;}
    if(String(f.npw).length<MIN_PASS){setMsg(T.err.WEAK_PASSWORD({min:MIN_PASS}),true);return;}
    await api('POST','/api/auth/change-password',{current_password:String(f.cur),new_password:String(f.npw)});
    S.form={};S.screen='cab';setMsg(T.passChanged,false,'top');
  },
  async delete(){
    const f=S.form;
    if(!String(f.dpw||'')){setMsg(tx().err.LOCAL_CHECK,true);return;}
    await api('DELETE','/api/auth/account',{password:String(f.dpw)});
    deactivate();clearLocalData();
    S.user=null;S.children=[];S.groups=[];S.access=null;S.cabReady=false;app.setAccess(null);S.form={};S.screen='login';setMsg(tx().accDeleted,false,'form');chrome();
  },
  async gcode(){
    const code=normCode(S.form.gc);
    if(code.length!==6){setMsg(sp().err.code,true);return;}
    let r;
    try{r=await api('POST','/api/group/join',{code});}catch(e){setMsg(spErr(e),true);return;}
    if(S.child)deactivate();
    setGrpFromJoin(r,code);
    S.form={};setMsg('');S.gnote='';S.screen='gpick';
    /* тот же ребёнок, что играл до этого, продолжает сам */
    const prev=jget(SESS,'tb-gactive',null);
    const k=prev&&S.grp.children.find(c=>c.id===prev.id);
    if(k){pickChild(k.id);return;}
  }
};
async function openGroupQuiet(){
  const id=S.gd.id;
  const [g,p]=await Promise.all([api('GET','/api/groups/'+encodeURIComponent(id)),api('GET','/api/progress')]);
  S.gd.group=g.group;S.gd.children=g.children||[];S.gd.prog={};
  const ids=new Set(S.gd.children.map(c=>c.id));
  (p.items||[]).forEach(it=>{if(ids.has(it.child_id)&&it.status==='solved')(S.gd.prog[it.child_id]=S.gd.prog[it.child_id]||[]).push(it);});
}
function offerTransfer(child,n){
  const T=tx();
  const o=openOv(`<h2>${esc(T.trT)}</h2><p class="lead">${esc(T.trD(n,child.nickname))}</p><p class="ax-err" id="axTrErr" role="alert" hidden></p><div class="row ax-dlgb"><button type="button" class="btn btn-red ax-big" id="axTrYes">${esc(T.trYes)}</button><button type="button" class="btn" id="axTrNo">${esc(T.trNo)}</button></div>`);
  o.dataset.lock='1';
  $('#axTrNo',o).onclick=closeOv;
  $('#axTrYes',o).onclick=async ev=>{
    ev.target.disabled=true;
    try{await transferGuest(child);closeOv();app.toast(T.trOk);}
    catch(e){ev.target.disabled=false;const p=$('#axTrErr',o);p.textContent=errText(e);p.hidden=false;}
  };
}
function confirmDialog(title,text,yes,onYes,danger){
  const T=tx();
  const o=openOv(`<h2>${esc(title)}</h2><p class="lead">${esc(text)}</p><p class="ax-err" id="axCfErr" role="alert" hidden></p><div class="row ax-dlgb"><button type="button" class="btn ${danger?'ax-danger-b btn-red':'btn-red'}" id="axCfYes">${esc(yes)}</button><button type="button" class="btn btn-gold" id="axCfNo">${esc(T.cancel)}</button></div>`);
  $('#axCfNo',o).onclick=closeOv;
  $('#axCfYes',o).onclick=async ev=>{
    ev.target.disabled=true;
    try{await onYes();closeOv();rerender();}
    catch(e){ev.target.disabled=false;const p=$('#axCfErr',o);p.textContent=e instanceof ApiErr?errText(e):errText({code:'INTERNAL'});p.hidden=false;}
  };
}
async function copyText(txt){
  try{await navigator.clipboard.writeText(txt);return true;}catch(e){}
  try{const ta=document.createElement('textarea');ta.value=txt;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;opacity:0;top:0;left:0';document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();return ok;}catch(e){return false;}
}

const ACTS={
  exit(){leaveZone();},
  toReg(){S.screen='register';S.form={};setMsg('');rerender();},
  toLogin(){S.screen='login';S.form={};setMsg('');rerender();},
  toCab(){S.screen='cab';S.form={};setMsg('');S.edit=null;S.gd=null;rerender();},
  toPass(){S.screen='password';S.form={};setMsg('');rerender();},
  toDelete(){S.screen='delete';S.form={};setMsg('');rerender();},
  pw(btn){const i=document.getElementById(btn.dataset.for);if(!i)return;const show=i.type==='password';i.type=show?'text':'password';btn.textContent=show?tx().hide:tx().show;btn.setAttribute('aria-pressed',String(show));},
  seg(btn){S.form[btn.dataset.name]=btn.dataset.v;rerender();},
  av(btn){S.form[btn.dataset.name]=btn.dataset.av;rerender();},
  addKid(){S.adding=true;S.form={};setMsg('');rerender();},
  cancelAdd(){S.adding=false;S.form={};setMsg('');rerender();},
  editKid(btn){const id=btn.dataset.id;S.edit=S.edit===id?null:id;S.form={};setMsg('');rerender();},
  cancelEdit(){S.edit=null;S.form={};setMsg('');rerender();},
  play(btn){
    const k=S.children.find(c=>c.id===btn.dataset.id);if(!k)return;
    leaveZone();activate(k,'parent');app.go('home');
  },
  delKid(btn){
    const id=btn.dataset.id,list=S.screen==='group'&&S.gd?S.gd.children:S.children,k=list.find(c=>c.id===id);if(!k)return;
    const T=tx();
    confirmDialog(T.delKidT(k.nickname),T.delKidD,T.del,async()=>{
      await api('DELETE','/api/children/'+encodeURIComponent(id));
      if(S.child&&S.child.id===id){deactivate();}
      LOCAL.del('tb-sync:'+id);LOCAL.del('tb-cl:'+id);
      S.edit=null;S.form={};setMsg('');
      if(S.screen==='group')await openGroupQuiet();else await loadChildren();
    },true);
  },
  transfer(btn){
    const k=S.children.find(c=>c.id===btn.dataset.id);if(!k)return;
    offerTransfer(k,app.guestRecords().length);
  },
  link(btn){
    const id=btn.dataset.id,code=normCode(S.form.gcode);
    if(code.length!==6){setMsg(tx().err.GROUP_CODE_INVALID,true);rerender();return;}
    S.scope='kid';run(btn,async()=>{await api('PUT','/api/children/'+encodeURIComponent(id),{join_code:code});S.form={};await loadChildren();setMsg(tx().grpLinkOk,false,'kid');});
  },
  unlink(btn){
    const id=btn.dataset.id;
    S.scope='kid';run(btn,async()=>{await api('PUT','/api/children/'+encodeURIComponent(id),{group_id:null});await loadChildren();setMsg(tx().grpUnlinkOk,false,'kid');});
  },
  logout(btn){
    S.scope='form';run(btn,async()=>{
      if(S.ctx)await flush(S.ctx,true);
      try{await api('POST','/api/auth/logout');}catch(e){}
      deactivate();clearLocalData();
      S.user=null;S.children=[];S.groups=[];S.access=null;S.cabReady=false;app.setAccess(null);S.form={};S.screen='login';setMsg(tx().loggedOut,false,'form');chrome();
    });
  },
  openGroup(btn){openGroup(btn.dataset.id);},
  async copyCode(btn){const ok=await copyText(btn.dataset.code);if(ok){const o=btn.textContent;btn.textContent=tx().copied;setTimeout(()=>{if(btn.isConnected)btn.textContent=o;},1800);}else{const c=$('.ax-joincode');if(c){const r=document.createRange();r.selectNodeContents(c);const s=getSelection();s.removeAllRanges();s.addRange(r);}}},
  newCode(){
    const T=tx();
    confirmDialog(T.newCodeT,T.newCodeD,T.newCode,async()=>{const r=await api('PUT','/api/groups/'+encodeURIComponent(S.gd.id),{regenerate_code:true});S.gd.group=r.group;await loadGroups().catch(()=>{});});
  },
  delGroup(){
    const T=tx(),g=S.gd.group;
    confirmDialog(T.delGroupT(g.name),T.delGroupD,T.del,async()=>{await api('DELETE','/api/groups/'+encodeURIComponent(S.gd.id));S.gd=null;S.screen='cab';await loadGroups();},true);
  },
  gchild(btn){pickChild(btn.dataset.id);},
  gleave(){spGateDialog(()=>{endGroup(false);app.go('home');});}
};

function onClick(e){
  if(!needAdultView())return;
  const b=e.target.closest('[data-act]');if(!b||!rootEl||!rootEl.contains(b))return;
  const f=ACTS[b.dataset.act];if(f){e.preventDefault();f(b);}
}
function onInput(e){
  if(!needAdultView()||!rootEl||!rootEl.contains(e.target))return;
  const t=e.target;if(!t.name)return;
  if(t.type==='checkbox')S.form[t.name]=t.checked;
  else{
    let v=t.value;
    if(t.classList.contains('ax-code-in')){v=v.toUpperCase();if(t.value!==v){const p=t.selectionStart;t.value=v;try{t.setSelectionRange(p,p);}catch(_){}}}
    S.form[t.name]=v;
  }
}
function onSubmit(e){
  if(!needAdultView()||!rootEl||!rootEl.contains(e.target))return;
  const fm=e.target.closest('[data-form]');if(!fm)return;
  e.preventDefault();
  const fn=FORMS[fm.dataset.form];if(!fn)return;
  const btn=fm.querySelector('button[type=submit]');
  S.scope=({addKid:'add',addKidGroup:'add',editKid:'kid',redeem:'acc',addGroup:'groups',renameGroup:'rename'})[fm.dataset.form]||'form';
  /* поля читаем напрямую: подсказки браузера и автозаполнение не всегда шлют input */
  fm.querySelectorAll('input[name]').forEach(i=>{if(i.type==='checkbox')S.form[i.name]=i.checked;else if(i.type!=='radio')S.form[i.name]=i.classList.contains('ax-code-in')?i.value.toUpperCase():i.value;});
  setMsg('');
  if(fm.dataset.form==='gate'){fn();return;}
  run(btn,fn);
}

/* ================= группы и семьи по ключу (без почты и персональных данных) =================
   Ключ (TAY-XXXX-XXXX-XXXX) хранится на устройстве взрослого в localStorage (tb-key) до «Шығу / Выйти»; в базе только его хеш.
   Дети входят по короткому коду (tb-dev на устройстве). Запросы к /api идут только если на устройстве есть ключ или код. */
const SPT={
ru:{
  menuTeacher:'Для учителей',menuParent:'Родителям',menuJoin:'Вход по коду',
  teacherT:'Для учителей',teacherLead:'Создайте группу, и дети получат код. Имена и контакты не нужны.',
  parentT:'Родителям',parentLead:'Создайте семью, и дети получат код. Имена и контакты не нужны.',
  createGroup:'Создать группу',createFamily:'Создать семью',loginKey:'Войти по ключу',
  nameGroup:'Название группы',nameFamily:'Название семьи',phGroup:'Например: «Звёздочки»',phFamily:'Например: «Наш дом»',
  nameHint:'Название без имён людей. До 40 символов.',createGo:'Создать',
  keyT:'Сохраните ключ',keyWarnGroup:'Это единственный ключ для входа в группу. Восстановить его нельзя. Скопируйте или распечатайте.',
  keyWarnFamily:'Это единственный ключ для входа в семью. Восстановить его нельзя. Скопируйте или распечатайте.',
  keyLabel:'Ваш ключ',codeLabel:'Код для детей',copy:'Копировать',copied:'Скопировано',waSend:'Отправить в WhatsApp',print:'Распечатать',
  waText:(name,key,code)=>`Тайбурыл. ${name}. Ключ: ${key}. Код для детей: ${code}`,
  printKeep:'Не показывайте ключ посторонним.',saved:'Я сохранил(а)',savedNeed:'Сначала сохраните ключ и поставьте отметку.',next:'Продолжить',
  loginT:'Вход по ключу',keyField:'Ключ',loginGo:'Войти',logout:'Выйти',
  logoutAsk:'После выхода устройство забудет ключ. С ключом можно войти снова.',
  titleGroup:'Кабинет учителя',titleFamily:'Кабинет семьи',
  codeHint:'Дети входят с этим кодом через «Вход по коду».',parentTextBtn:'Скопировать текст для родителей',
  parentText:code=>`Здравствуйте! Наша группа занимается шахматами на платформе «Тайбурыл». Чтобы продолжить дома: taiburyl.com → Настройки → «Вход по коду» → код: ${code}. Ребёнок выбирает своё прозвище и играет. Регистрироваться не нужно.`,
  kids:'Дети',kidsEmpty:'Пока никого нет. Добавьте первого ребёнка.',add:'Добавить ребёнка',nick:'Прозвище',
  nickHint:'Только прозвище, без фамилии и полного имени.',pickAvatar:'Выберите аватар',save:'Сохранить',rename:'Переименовать',del:'Удалить',
  delKid:n=>`Удалить «${n}»? Прогресс тоже удалится.`,delGroup:'Удалить группу',delFamily:'Удалить семью',
  delGroupAsk:'Группа, дети и их прогресс будут удалены насовсем.',delFamilyAsk:'Семья, дети и их прогресс будут удалены насовсем.',
  prog:n=>`${n}/__N__ аулов`,stars:n=>`Звёзды из режима класса: ${n}`,last:d=>`Последний вход: ${d}`,never:'Входов пока не было',
  where:'Где занимались:',whereCenter:'в центре',whereHome:'дома',
  classAuls:'Аулы, пройденные в режиме класса',classNone:'Пока нет',classBtn:'Режим класса',
  clsPickT:'Какой аул откроем?',clsSuggest:a=>`Следующий: ${a}`,clsStart:'Начать',clsTale:'Сказка',clsExplain:'Объяснение',clsTasks:'Задачи',
  clsBack:'Назад',clsNext:'Далее',clsFull:'Во весь экран',clsExit:'Выйти из режима',
  clsWho:'Кто решал у доски? Нажмите на ребёнка, чтобы дать звёздочку',clsSkip:'Пропустить',clsStarGiven:n=>`${n}: звёздочка`,
  clsNoKids:'Детей пока нет. Можно продолжать без звёздочек.',clsDone:'Молодцы!',clsDoneMark:'Аул отмечен пройденным для группы.',
  clsDoneProg:n=>`Класс: ${n}/__N__ аулов`,clsFinish:'Завершить',
  joinT:'Вход по коду',joinLead:'Код вводит взрослый один раз. Устройство его запомнит.',joinField:'Код группы или семьи',joinGo:'Вход',
  who:'Кто играет?',hi:n=>`Привет, ${n}!`,other:'Другой ребёнок',leaveGroup:'Выйти из группы',leaveFamily:'Выйти из семьи',
  xferT:n=>`На этом устройстве уже есть прогресс. Перенести его для «${n}»?`,xferYes:'Да, перенести',xferNo:'Нет, оставить как есть',
  xferNote:'Если оставить, он сохранится на устройстве.',xferOk:'Прогресс перенесён.',offline:'Нет связи. Прогресс отправится позже.',
  gateLeave:'Чтобы выйти, решите пример:',
  err:{key:'Ключ не подошёл. Проверьте и введите ещё раз.',code:'Код не подошёл. Проверьте и введите ещё раз.',rate:'Слишком много попыток. Подождите немного.',
    createLimit:'Сегодня создано слишком много. Попробуйте завтра.',name:'Напишите название (1–40 символов).',nick:'Прозвище: от 1 до 20 символов.',
    limitGroup:'В группе не больше 40 детей.',limitFamily:'В семье не больше 10 детей.',net:'Нет связи. Попробуйте позже.'}
},
kz:{
  menuTeacher:'Мұғалімдерге',menuParent:'Ата-аналарға',menuJoin:'Кодпен кіру',
  teacherT:'Мұғалімдерге',teacherLead:'Топ құрыңыз, балаларға код беріледі. Аты-жөні мен байланыс деректері қажет емес.',
  parentT:'Ата-аналарға',parentLead:'Отбасын құрыңыз, балаларға код беріледі. Аты-жөні мен байланыс деректері қажет емес.',
  createGroup:'Жаңа топ құру',createFamily:'Отбасы құру',loginKey:'Кілтпен кіру',
  nameGroup:'Топтың атауы',nameFamily:'Отбасының атауы',phGroup:'Мысалы: «Жұлдызшалар»',phFamily:'Мысалы: «Біздің үй»',
  nameHint:'Адамның аты емес, тек атау. Ең көбі 40 таңба.',createGo:'Құру',
  keyT:'Кілтті сақтаңыз',keyWarnGroup:'Бұл — топқа кіретін жалғыз кілт. Оны қалпына келтіру мүмкін емес. Көшіріп алыңыз немесе басып шығарыңыз.',
  keyWarnFamily:'Бұл — отбасына кіретін жалғыз кілт. Оны қалпына келтіру мүмкін емес. Көшіріп алыңыз немесе басып шығарыңыз.',
  keyLabel:'Сіздің кілтіңіз',codeLabel:'Балаларға арналған код',copy:'Көшіру',copied:'Көшірілді',waSend:'WhatsApp-қа жіберу',print:'Басып шығару',
  waText:(name,key,code)=>`Тайбурыл. ${name}. Кілт: ${key}. Балаларға арналған код: ${code}`,
  printKeep:'Кілтті бөтен адамға көрсетпеңіз.',saved:'Сақтадым',savedNeed:'Алдымен кілтті сақтап, белгі қойыңыз.',next:'Жалғастыру',
  loginT:'Кілтпен кіру',keyField:'Кілт',loginGo:'Кіру',logout:'Шығу',
  logoutAsk:'Шықсаңыз, құрылғы кілтті ұмытады. Кілтіңіз болса, қайта кіре аласыз.',
  titleGroup:'Мұғалім кабинеті',titleFamily:'Отбасы кабинеті',
  codeHint:'Балалар осы кодпен «Кодпен кіру» арқылы кіреді.',parentTextBtn:'Ата-аналарға арналған мәтінді көшіру',
  parentText:code=>`Сәлеметсіз бе! Біздің топ «Тайбурыл» платформасында шахмат ойнайды. Үйде жалғастыру үшін: taiburyl.com → Баптаулар → «Кодпен кіру» → код: ${code}. Бала өз лақап атын таңдап ойнайды. Тіркелу қажет емес.`,
  kids:'Балалар',kidsEmpty:'Әзірге бала жоқ. Алғашқы баланы қосыңыз.',add:'Бала қосу',nick:'Лақап ат',
  nickHint:'Лақап ат жазыңыз. Тегі мен толық атын жазбаңыз.',pickAvatar:'Аватарды таңдаңыз',save:'Сақтау',rename:'Атын өзгерту',del:'Жою',
  delKid:n=>`«${n}» жойылсын ба? Прогресі де жойылады.`,delGroup:'Топты жою',delFamily:'Отбасын жою',
  delGroupAsk:'Топ, балалар және олардың прогресі біржола жойылады.',delFamilyAsk:'Отбасы, балалар және олардың прогресі біржола жойылады.',
  prog:n=>`${n}/__N__ ауыл`,stars:n=>`Сынып режиміндегі жұлдызшалар: ${n}`,last:d=>`Соңғы кіру: ${d}`,never:'Әлі кірмеген',
  where:'Қайда оқыды:',whereCenter:'орталықта',whereHome:'үйде',
  classAuls:'Сынып режимінде өтілген ауылдар',classNone:'Әзірге жоқ',classBtn:'Сынып режимі',
  clsPickT:'Қай ауылды ашамыз?',clsSuggest:a=>`Келесі: ${a}`,clsStart:'Бастау',clsTale:'Ертегі',clsExplain:'Түсіндірме',clsTasks:'Есептер',
  clsBack:'Артқа',clsNext:'Келесі',clsFull:'Толық экран',clsExit:'Режимнен шығу',
  clsWho:'Тақтада кім шешті? Жұлдызша беру үшін баланы басыңыз',clsSkip:'Өткізіп жіберу',clsStarGiven:n=>`${n} жұлдызша алды`,
  clsNoKids:'Балалар қосылмаған. Жұлдызшасыз жалғастыра аласыз.',clsDone:'Жарайсыңдар!',clsDoneMark:'Бұл ауыл топ үшін өтілді деп белгіленді.',
  clsDoneProg:n=>`Сынып: ${n}/__N__ ауыл`,clsFinish:'Аяқтау',
  joinT:'Кодпен кіру',joinLead:'Кодты ересек бір рет енгізеді. Құрылғы оны есте сақтайды.',joinField:'Топ немесе отбасы коды',joinGo:'Кіру',
  who:'Кім ойнайды?',hi:n=>`Сәлем, ${n}!`,other:'Басқа бала',leaveGroup:'Топтан шығу',leaveFamily:'Отбасынан шығу',
  xferT:n=>`Бұл құрылғыда прогресс бар. «${n}» үшін көшірейік пе?`,xferYes:'Иә, көшіру',xferNo:'Жоқ, қалсын',
  xferNote:'Қалса, ол құрылғыда сақталады.',xferOk:'Прогресс көшірілді.',offline:'Байланыс жоқ. Прогресс кейін жіберіледі.',
  gateLeave:'Шығу үшін мысалды шешіңіз:',
  err:{key:'Кілт дұрыс емес. Тексеріп, қайта жазыңыз.',code:'Код дұрыс емес. Тексеріп, қайта жазыңыз.',rate:'Әрекет тым көп. Біраз күтіп, қайталаңыз.',
    createLimit:'Бүгін тым көп құрылды. Ертең қайталаңыз.',name:'Атауды жазыңыз (1–40 таңба).',nick:'Лақап ат 1–20 таңба болуы керек.',
    limitGroup:'Топта 40 баладан артық болмайды.',limitFamily:'Отбасында 10 баладан артық болмайды.',net:'Байланыс жоқ. Кейінірек қайталаңыз.'}
}};
const sp=()=>SPT[app?app.lang():'kz'];
const spN=()=>(app&&app.lessons?app.lessons().length:12);
const spFmt=s=>String(s).replace(/__N__/g,spN());
function spErr(e,ctx){
  const E=sp().err,c=e&&e.code;
  if(c==='KEY_INVALID')return E.key;
  if(c==='GROUP_CODE_INVALID')return E.code;
  if(c==='RATE_LIMITED')return ctx==='create'?E.createLimit:E.rate;
  if(c==='INVALID_GROUP_NAME')return E.name;
  if(c==='INVALID_NICKNAME')return E.nick;
  if(c==='CHILD_LIMIT')return S.sp&&S.sp.space.type==='family'?E.limitFamily:E.limitGroup;
  return E.net;
}

/* --- ключ на устройстве --- */
const KEY_STORE='tb-key';
const getKey=()=>LOCAL.get(KEY_STORE)||'';
const setKey=k=>{LOCAL.set(KEY_STORE,k);};
const spApi=(method,path,body)=>api(method,path,body,{key:getKey()});
async function loadSpace(){
  const r=await spApi('GET','/api/space');
  S.sp=r;return r;
}
function spForget(){LOCAL.del(KEY_STORE);SESS.del('tb-newkey');S.sp=null;S.spKind=null;}

/* --- экраны взрослого --- */
function spTop(back){return `<div class="ax-top"><button type="button" class="btn btn-sm" data-act="${back||'exit'}">← ${esc(back?tx().back:tx().toGame)}</button></div>`;}
function spAvatarPicker(sel){
  return `<div class="ax-avs" role="radiogroup" aria-label="${esc(sp().pickAvatar)}">${AVATARS.map(a=>`<button type="button" role="radio" aria-checked="${a===sel}" class="ax-avb ${a===sel?'on':''}" data-act="spAv" data-av="${a}" aria-label="${esc(tx().avatars[a])}"><span class="ax-av">${app.avatar(a)}</span></button>`).join('')}</div>`;
}
function renderSpace(root){
  if(!S.unlocked)return renderGate(root);
  const sc=S.screen;
  if(sc==='spchoose')return spChoose(root);
  if(sc==='spcreate')return spCreate(root);
  if(sc==='spkey')return spKeyShow(root);
  if(sc==='splogin')return spLogin(root);
  if(sc==='spclass')return spClassPick(root);
  return spCabinet(root);
}
function spChoose(root){
  const T=sp(),fam=S.spKind==='family';
  root.innerHTML=`<div class="sheet paper ax">${spTop()}<h1>${esc(fam?T.parentT:T.teacherT)}</h1><p class="lead">${esc(fam?T.parentLead:T.teacherLead)}</p>
    <div class="ax-choose"><button type="button" class="btn btn-red ax-big" data-act="spToCreate">${esc(fam?T.createFamily:T.createGroup)}</button>
    <button type="button" class="btn ax-big" data-act="spToLogin">${esc(T.loginKey)}</button></div></div>`;
}
function spCreate(root){
  const T=sp(),fam=S.spKind==='family';
  root.innerHTML=`<div class="sheet paper ax">${spTop('spToChoose')}<h1>${esc(fam?T.createFamily:T.createGroup)}</h1>
    <form class="box ax-form" data-form="spcreate" novalidate>${msgHTML('form')}
      <label class="ax-f"><span>${esc(fam?T.nameFamily:T.nameGroup)}</span><input name="name" id="spName" maxlength="40" autocomplete="off" placeholder="${esc(fam?T.phFamily:T.phGroup)}" value="${val('name')}"></label>
      <p class="note">${esc(T.nameHint)}</p>
      <button type="submit" class="btn btn-red ax-big">${esc(T.createGo)}</button></form></div>`;
}
function spLogin(root){
  const T=sp();
  root.innerHTML=`<div class="sheet paper ax">${spTop('spToChoose')}<h1>${esc(T.loginT)}</h1>
    <form class="box ax-form" data-form="splogin" novalidate>${msgHTML('form')}
      <label class="ax-f"><span>${esc(T.keyField)}</span><input name="key" id="spKeyIn" class="ax-code-in" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="TAY-XXXX-XXXX-XXXX" value="${val('key')}"></label>
      <button type="submit" class="btn btn-red ax-big">${esc(T.loginGo)}</button></form></div>`;
}
function spKeyShow(root){
  const T=sp(),n=jget(SESS,'tb-newkey',null);
  if(!n){S.screen='spchoose';return spChoose(root);}
  const fam=n.type==='family';
  root.innerHTML=`<div class="sheet paper ax"><h1>${esc(T.keyT)}</h1><p class="lead">${esc(fam?T.keyWarnFamily:T.keyWarnGroup)}</p>
    <div class="sp-keybox"><span>${esc(T.keyLabel)}</span><b class="sp-key" id="spKeyV">${esc(n.key)}</b></div>
    <div class="sp-keybox"><span>${esc(T.codeLabel)}</span><b class="sp-code">${esc(n.code)}</b></div>
    <div class="row sp-btns"><button type="button" class="btn ax-big" data-act="spCopyKey">${esc(T.copy)}</button>
      <a class="btn ax-big" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${encodeURIComponent(T.waText(n.name,n.key,n.code))}">${esc(T.waSend)}</a>
      <button type="button" class="btn ax-big" data-act="spPrint">${esc(T.print)}</button></div>
    <label class="ax-chk sp-chk"><input type="checkbox" name="saved" id="spSaved"> <span>${esc(T.saved)}</span></label>
    <p class="note" id="spSavedNeed">${esc(T.savedNeed)}</p>
    <button type="button" class="btn btn-red ax-big" id="spNext" data-act="spKeyNext" disabled>${esc(T.next)}</button></div>`;
}
const spWhen=sec=>sec?fmtDate(sec):sp().never;
function spKidRow(c,isGroup,place){
  const T=sp();
  return `<li class="sp-kid"><span class="ax-av">${app.avatar(c.avatar)}</span>
    <div class="sp-kid-i"><b>${esc(c.nickname)}</b>
      <span>${esc(spFmt(T.prog(c.auls_done|0)))}${isGroup?' · '+esc(T.stars(c.class_stars|0)):''}</span>
      <span>${c.last_seen_at?esc(T.last(spWhen(c.last_seen_at)))+' · '+esc(T.where)+' '+esc(place):esc(T.never)}</span></div>
    <div class="sp-kid-b"><button type="button" class="btn btn-sm" data-act="spRename" data-id="${esc(c.id)}">${esc(T.rename)}</button>
    <button type="button" class="btn btn-sm" data-act="spDelKid" data-id="${esc(c.id)}">${esc(T.del)}</button></div></li>`;
}
function spCabinet(root){
  const T=sp();
  if(!getKey()){S.screen='spchoose';return spChoose(root);}
  if(!S.sp){
    root.innerHTML=`<div class="sheet paper ax"><p class="lead">${esc(tx().loading)}</p></div>`;
    loadSpace().then(()=>rerender()).catch(e=>{
      if(e.code==='KEY_INVALID'){spForget();S.screen='spchoose';S.spKind=S.spKind||'group';setMsg(spErr(e),true,'form');}
      else setMsg(spErr(e),true,'form');
      rerender();
    });
    return;
  }
  const {space,children,class_auls}=S.sp,isGroup=space.type==='group',place=isGroup?T.whereCenter:T.whereHome;
  const names=(app.lessons?app.lessons():[]);
  const doneNames=(class_auls||[]).map(id=>{const l=names.find(x=>'chess.'+x.id===id);return l?l.name[app.lang()]:null;}).filter(Boolean);
  root.innerHTML=`<div class="sheet paper ax">${spTop()}<h1>${esc(isGroup?T.titleGroup:T.titleFamily)}</h1><p class="lead"><b>${esc(space.name)}</b></p>${msgHTML('form')}
    <section class="box ax-sec"><span class="note">${esc(T.codeLabel)}</span>
      <b class="sp-code sp-code-l" id="spCodeV">${esc(space.join_code)}</b>
      <div class="row"><button type="button" class="btn ax-big" data-act="spCopyCode">${esc(T.copy)}</button>${isGroup?`<button type="button" class="btn ax-big" data-act="spCopyParent">${esc(T.parentTextBtn)}</button>`:''}</div>
      <p class="note">${esc(T.codeHint)}</p></section>
    <section class="box ax-sec"><h2>${esc(T.kids)} <small>${children.length}/${S.sp.max_children}</small></h2><p class="note">${esc(T.nickHint)}</p>
      ${children.length?`<ul class="sp-kids">${children.map(c=>spKidRow(c,isGroup,place)).join('')}</ul>`:`<p class="lead">${esc(T.kidsEmpty)}</p>`}
      <button type="button" class="btn btn-gold ax-big" data-act="spAddKid">${esc(T.add)}</button></section>
    ${isGroup?`<section class="box ax-sec"><h2>${esc(T.classAuls)}</h2>
      <p>${doneNames.length?doneNames.map(n=>`<span class="chip">✓ ${esc(n)}</span>`).join(' '):esc(T.classNone)}</p>
      <button type="button" class="btn btn-red ax-big" data-act="spClassPick">${esc(T.classBtn)}</button></section>`:''}
    <div class="row sp-foot-b"><button type="button" class="btn" data-act="spLogout">${esc(T.logout)}</button>
      <button type="button" class="btn ax-danger-b" data-act="spDelAll">${esc(isGroup?T.delGroup:T.delFamily)}</button></div></div>`;
}
function spClassPick(root){
  const T=sp(),ls=app.lessons(),done=new Set(S.sp.class_auls||[]);
  if(S.clsSel==null){const i=ls.findIndex(l=>!done.has('chess.'+l.id));S.clsSel=i<0?0:i;}
  root.innerHTML=`<div class="sheet paper ax">${spTop('spToCab')}<h1>${esc(T.clsPickT)}</h1><p class="lead">${esc(T.clsSuggest(ls[S.clsSel].name[app.lang()]))}</p>
    <ol class="sp-auls">${ls.map((l,i)=>`<li><button type="button" class="btn ${i===S.clsSel?'btn-gold':''}" data-act="spClsSel" data-i="${i}" aria-pressed="${i===S.clsSel}"><span class="n">${i+1}</span> ${esc(l.name[app.lang()])}${done.has('chess.'+l.id)?' ✓':''}</button></li>`).join('')}</ol>
    <button type="button" class="btn btn-red ax-big" data-act="spClsGo">${esc(T.clsStart)}</button></div>`;
}
function spPrintCard(n){
  const T=sp();
  const d=document.createElement('div');d.id='spPrintCard';
  d.innerHTML=`<h1>${esc(n.name)}</h1><p>${esc(T.keyLabel)}</p><b class="sp-key">${esc(n.key)}</b><p>${esc(T.codeLabel)}</p><b class="sp-code">${esc(n.code)}</b><p>${esc(T.printKeep)}</p>`;
  document.body.appendChild(d);document.documentElement.classList.add('sp-printing');
  const done=()=>{document.documentElement.classList.remove('sp-printing');d.remove();window.removeEventListener('afterprint',done);};
  window.addEventListener('afterprint',done);
  setTimeout(()=>{try{window.print();}catch(e){}setTimeout(done,1500);},50);
}
function spDialog(html,wire){
  const o=openOv(html);o.dataset.lock='0';wire(o);return o;
}
function spAddKidDialog(){
  const T=sp();S.spAv=AVATARS[0];
  const o=spDialog(`<h2>${esc(T.add)}</h2><p class="note">${esc(T.nickHint)}</p><p class="ax-err" id="spDErr" role="alert" hidden></p>
    <label class="ax-f"><span>${esc(T.nick)}</span><input id="spDNick" maxlength="20" autocomplete="off"></label>
    <div id="spDAv">${spAvatarPicker(S.spAv)}</div>
    <div class="row ax-dlgb"><button type="button" class="btn btn-red ax-big" id="spDOk">${esc(T.save)}</button><button type="button" class="btn ax-big" id="spDNo">${esc(tx().cancel)}</button></div>`,o=>{
    $('#spDNo',o).onclick=closeOv;
    o.addEventListener('click',e=>{const b=e.target.closest('[data-act="spAv"]');if(b){S.spAv=b.dataset.av;$('#spDAv',o).innerHTML=spAvatarPicker(S.spAv);}});
    $('#spDOk',o).onclick=async ev=>{
      ev.target.disabled=true;
      try{await spApi('POST','/api/space/children',{nickname:$('#spDNick',o).value.trim(),avatar:S.spAv});await loadSpace();closeOv();rerender();}
      catch(e){ev.target.disabled=false;const p=$('#spDErr',o);p.textContent=spErr(e);p.hidden=false;}
    };
  });
}
function spRenameDialog(c){
  const T=sp();S.spAv=c.avatar;
  spDialog(`<h2>${esc(T.rename)}</h2><p class="ax-err" id="spDErr" role="alert" hidden></p>
    <label class="ax-f"><span>${esc(T.nick)}</span><input id="spDNick" maxlength="20" autocomplete="off" value="${esc(c.nickname)}"></label>
    <div id="spDAv">${spAvatarPicker(S.spAv)}</div>
    <div class="row ax-dlgb"><button type="button" class="btn btn-red ax-big" id="spDOk">${esc(T.save)}</button><button type="button" class="btn ax-big" id="spDNo">${esc(tx().cancel)}</button></div>`,o=>{
    $('#spDNo',o).onclick=closeOv;
    o.addEventListener('click',e=>{const b=e.target.closest('[data-act="spAv"]');if(b){S.spAv=b.dataset.av;$('#spDAv',o).innerHTML=spAvatarPicker(S.spAv);}});
    $('#spDOk',o).onclick=async ev=>{
      ev.target.disabled=true;
      try{await spApi('PUT','/api/space/children/'+encodeURIComponent(c.id),{nickname:$('#spDNick',o).value.trim(),avatar:S.spAv});await loadSpace();closeOv();rerender();}
      catch(e){ev.target.disabled=false;const p=$('#spDErr',o);p.textContent=spErr(e);p.hidden=false;}
    };
  });
}
function spConfirm(title,text,yes,onYes,danger){
  const o=openOv(`<h2>${esc(title)}</h2>${text?`<p class="lead">${esc(text)}</p>`:''}<p class="ax-err" id="spCErr" role="alert" hidden></p>
    <div class="row ax-dlgb"><button type="button" class="btn ${danger?'ax-danger-b btn-red':'btn-red'} ax-big" id="spCYes">${esc(yes)}</button><button type="button" class="btn ax-big" id="spCNo">${esc(tx().cancel)}</button></div>`);
  $('#spCNo',o).onclick=closeOv;
  $('#spCYes',o).onclick=async ev=>{
    ev.target.disabled=true;
    try{await onYes();closeOv();rerender();}
    catch(e){ev.target.disabled=false;const p=$('#spCErr',o);p.textContent=spErr(e);p.hidden=false;}
  };
}
/* родительская проверка (пример на умножение) для выхода с устройства ребёнка */
function spGateDialog(onOk){
  const T=sp(),a=12+Math.floor(Math.random()*38),b=3+Math.floor(Math.random()*7);
  const o=openOv(`<h2>${esc(T.gateLeave)}</h2><p class="ax-sum">${a} × ${b} = ?</p><p class="ax-err" id="spGErr" role="alert" hidden></p>
    <input id="spGIn" inputmode="numeric" pattern="[0-9]*" autocomplete="off" aria-label="${esc(tx().gateAns)}">
    <div class="row ax-dlgb"><button type="button" class="btn btn-red ax-big" id="spGOk">${esc(tx().gateGo)}</button><button type="button" class="btn ax-big" id="spGNo">${esc(tx().cancel)}</button></div>`);
  $('#spGNo',o).onclick=closeOv;
  $('#spGOk',o).onclick=()=>{
    if(parseInt($('#spGIn',o).value,10)===a*b){closeOv();onOk();}
    else{const p=$('#spGErr',o);p.textContent=tx().gateWrong;p.hidden=false;}
  };
}

/* --- действия взрослого --- */
Object.assign(ACTS,{
  spToChoose(){S.screen='spchoose';S.form={};setMsg('');rerender();},
  spToCreate(){S.screen='spcreate';S.form={};setMsg('');rerender();},
  spToLogin(){S.screen='splogin';S.form={};setMsg('');rerender();},
  spToCab(){S.screen='spcab';S.clsSel=null;rerender();},
  async spCopyKey(btn){const n=jget(SESS,'tb-newkey',null);if(n&&await copyText(n.key)){const o=btn.textContent;btn.textContent=sp().copied;setTimeout(()=>{if(btn.isConnected)btn.textContent=o;},1800);}},
  async spCopyCode(btn){if(await copyText(S.sp.space.join_code)){const o=btn.textContent;btn.textContent=sp().copied;setTimeout(()=>{if(btn.isConnected)btn.textContent=o;},1800);}},
  async spCopyParent(btn){if(await copyText(sp().parentText(S.sp.space.join_code))){const o=btn.textContent;btn.textContent=sp().copied;setTimeout(()=>{if(btn.isConnected)btn.textContent=o;},1800);}},
  spPrint(){const n=jget(SESS,'tb-newkey',null);if(n)spPrintCard(n);},
  async spKeyNext(){
    const n=jget(SESS,'tb-newkey',null);if(!n||!$('#spSaved').checked)return;
    setKey(n.key);SESS.del('tb-newkey');S.sp=null;S.screen='spcab';S.form={};rerender();
  },
  spAddKid(){spAddKidDialog();},
  spRename(btn){const c=S.sp.children.find(x=>x.id===btn.dataset.id);if(c)spRenameDialog(c);},
  spDelKid(btn){
    const c=S.sp.children.find(x=>x.id===btn.dataset.id);if(!c)return;
    spConfirm(sp().delKid(c.nickname),'',sp().del,async()=>{await spApi('DELETE','/api/space/children/'+encodeURIComponent(c.id));LOCAL.del('tb-sync:'+c.id);await loadSpace();},true);
  },
  spLogout(){spConfirm(sp().logout+'?',sp().logoutAsk,sp().logout,async()=>{spForget();S.screen='spchoose';S.spKind=S.spKind||'group';S.form={};setMsg('');});},
  spDelAll(){
    const g=S.sp.space.type==='group';
    spConfirm(g?sp().delGroup:sp().delFamily,g?sp().delGroupAsk:sp().delFamilyAsk,sp().del,async()=>{await spApi('DELETE','/api/space');spForget();S.screen='spchoose';S.spKind=S.spKind||'group';},true);
  },
  spClassPick(){S.clsSel=null;S.screen='spclass';rerender();},
  spClsSel(btn){S.clsSel=+btn.dataset.i;rerender();},
  spClsGo(){startClass();}
});
Object.assign(FORMS,{
  async spcreate(){
    const name=String(S.form.name||'').trim();
    if(!name||name.length>40){setMsg(sp().err.name,true);return;}
    let r;
    try{r=await api('POST','/api/space',{type:S.spKind==='family'?'family':'group',name});}catch(e){setMsg(spErr(e,'create'),true);return;}
    SESS.set('tb-newkey',JSON.stringify({key:r.key,code:r.space.join_code,name:r.space.name,type:r.space.type}));
    S.form={};setMsg('');S.sp=null;S.screen='spkey';
  },
  async splogin(){
    const key=String(S.form.key||'').trim();
    if(!key){setMsg(sp().err.key,true);return;}
    let r;
    try{r=await api('GET','/api/space',undefined,{key});}catch(e){setMsg(spErr(e),true);return;}
    setKey(key);S.sp=r;S.form={};setMsg('');S.screen='spcab';
  }
});

/* --- режим класса: запуск из кабинета --- */
function startClass(){
  const ls=app.lessons(),l=ls[S.clsSel];if(!l)return;
  const kids=S.sp.children.map(c=>({id:c.id,nickname:c.nickname,avatar:c.avatar}));
  if(S.child)deactivate();
  const aulId='chess.'+l.id;
  app.startClass(S.clsSel,{
    kids,
    star:id=>spApi('POST','/api/space/class/star',{child_id:id,aul_id:aulId}).catch(()=>{}),
    async done(){
      try{const r=await spApi('POST','/api/space/class/done',{aul_id:aulId});S.sp.class_auls=r.class_auls||[];}catch(e){if(!S.sp.class_auls.includes(aulId))S.sp.class_auls.push(aulId);}
      return S.sp.class_auls.length;
    },
    exit(){S.screen='spcab';S.sp=null;S.clsSel=null;S.unlocked=true;app.go('adult');}
  });
}

/* --- вход ребёнка по коду (устройство запоминает код до «Выйти») --- */
const DEV='tb-dev';
const devInfo=()=>{const d=jget(LOCAL,DEV,null);return d&&typeof d.code==='string'&&d.code.length===6?d:null;};
function setGrpFromJoin(r,code){
  const kids=(r.children||[]).map(c=>({id:c.id,nickname:c.nickname,avatar:c.avatar}));
  S.grp={token:r.token,exp:Date.now()+(r.expires_in||14400)*1000,code,name:r.group&&r.group.name||'',type:r.group&&r.group.type||'group',children:kids,classAuls:r.class_auls||[]};
  saveGroup();armGroupTimer();
  LOCAL.set(DEV,JSON.stringify({code,name:S.grp.name,type:S.grp.type,kids,auls:S.grp.classAuls}));
  if(app.setClassAuls)app.setClassAuls(S.grp.classAuls);
}
let rejoinP=null;
function rejoin(){ /* → 'ok' | 'bad' (код больше не существует) | 'net' */
  const d=devInfo();if(!d)return Promise.resolve('bad');
  if(rejoinP)return rejoinP;
  rejoinP=(async()=>{
    try{const r=await api('POST','/api/group/join',{code:d.code});setGrpFromJoin(r,d.code);return 'ok';}
    catch(e){if(e.code==='GROUP_CODE_INVALID'){forgetDevice();return 'bad';}return 'net';}
    finally{rejoinP=null;}
  })();
  return rejoinP;
}
function forgetDevice(){
  if(S.child&&S.child.src==='group')deactivate();
  S.grp=null;SESS.del('tb-grp');SESS.del('tb-gactive');LOCAL.del(DEV);clearTimeout(S.grpT);
  if(app.setClassAuls)app.setClassAuls([]);
}
function offerTransferKid(child,n){
  const T=sp();
  const o=openOv(`<h2>${esc(T.xferT(child.nickname))}</h2><p class="note">${esc(T.xferNote)}</p><p class="ax-err" id="axTrErr" role="alert" hidden></p>
    <div class="row ax-dlgb"><button type="button" class="btn btn-red ax-big" id="axTrYes">${esc(T.xferYes)}</button><button type="button" class="btn ax-big" id="axTrNo">${esc(T.xferNo)}</button></div>`);
  o.dataset.lock='1';
  $('#axTrNo',o).onclick=closeOv;
  $('#axTrYes',o).onclick=async ev=>{
    ev.target.disabled=true;
    try{
      if(!(S.grp&&S.grp.token))await rejoin();
      const recs=app.guestRecords();
      for(let i=0;i<recs.length;i+=500)await api('PUT','/api/group/progress',{child_id:child.id,items:recs.slice(i,i+500)},{token:S.grp&&S.grp.token});
      if(S.ctx&&S.ctx.child.id===child.id)refreshFromServer(S.ctx,S.seq);
      closeOv();app.toast(T.xferOk);
    }catch(e){ev.target.disabled=false;const p=$('#axTrErr',o);p.textContent=spErr(e);p.hidden=false;}
  };
}
function afterPick(k){
  if(S.grp&&S.grp.token)api('POST','/api/group/seen',{child_id:k.id},{token:S.grp.token}).catch(()=>{});
  /* гостевой прогресс переносим только по согласию и предлагаем один раз на устройстве */
  if(LOCAL.get('tb-xfer')!=='1'){
    const n=app.guestRecords().length;
    if(n>0){LOCAL.set('tb-xfer','1');offerTransferKid(k,n);}
  }
}

/* ================= публичный интерфейс ================= */
function init(bridge){
  app=bridge;
  rootEl=document.getElementById('app');
  rootEl.addEventListener('click',onClick);
  rootEl.addEventListener('input',onInput);
  rootEl.addEventListener('submit',onSubmit);
  rootEl.addEventListener('change',e=>{if(e.target.id==='spSaved'){const b=$('#spNext');if(b)b.disabled=!e.target.checked;const n=$('#spSavedNeed');if(n)n.hidden=e.target.checked;}});
  rootEl.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.kid){if(d.open)S.openKids.add(d.dataset.kid);else S.openKids.delete(d.dataset.kid);}},true);
  const ab=$('#adultBtn'),wc=$('#whoChip');
  if(ab)ab.onclick=openAdult;
  if(wc)wc.onclick=openWho;
  /* устройство ребёнка: код запомнен до «Выйти». Каждый новый заход начинается с «Кім ойнайды?»; запросы к /api только с кодом или ключом */
  if(loadGroup()){
    armGroupTimer();
    if(app.setClassAuls)app.setClassAuls(S.grp.classAuls||[]);
    const a=jget(SESS,'tb-gactive',null);
    const k=a&&S.grp.children.find(c=>c.id===a.id);
    if(k)activate(k,'group');
    else setTimeout(()=>{if(S.grp&&['intro','map','home','path','amap'].includes(app.view())){S.screen='gpick';app.go('group');}},0);
    rejoin().then(r=>{if(r==='ok'&&app.view()==='group')app.render();else if(r==='ok')app.softRender();if(r==='bad')app.render();});
    window.addEventListener('online',()=>{if(S.grp&&!S.grp.token)rejoin();});
  }else if(REGISTRATION_ENABLED){
    const a=jget(LOCAL,'tb-active',null);
    if(a&&a.id&&typeof a.nickname==='string')activate(a,'parent');
  }
  if(REGISTRATION_ENABLED&&(LOCAL.get('tb-acct')==='1'||S.child))loadUser(); /* гость не дёргает /api при загрузке страницы */
}
window.TBAuth={init,render,chrome,mountHome,footHTML,openSpace,spacesOn:()=>true,sp:()=>sp(),entryVisible,onProd:ON_PROD,enabled:REGISTRATION_ENABLED,consentVersion:CONSENT_VERSION,AT};
})();
