/* Тайбурыл: «Взрослая зона» (регистрация, кабинеты родителя и учителя), вход группы в центре, прогресс на сервере.
   Подключается ДО app.js; app.js в конце вызывает TBAuth.init(мост). Если этого файла нет, сайт работает как раньше (гость).
   Запросы только на свой /api (CSP: connect-src 'self'). Вся работа сервера описана в docs/API.md. */
(function(){
'use strict';

/* ================= флаг запуска =================
   Регистрация взрослых (email + пароль, вход через Google) ВКЛЮЧЕНА на всех адресах, включая production (P3, ветка feature/club-puzzles).
   Кабинеты по ключу (space.js) работают как раньше; группу по ключу можно привязать к аккаунту учителя. Выключить: REGISTRATION_OVERRIDE=false. */
const REGISTRATION_OVERRIDE=true;
const PROD_HOSTS=['taiburyl.com','www.taiburyl.com','taiburyl-app.pages.dev'];
const CONSENT_VERSION='2026-12-v7';   /* = версия privacy.html (v7: имя ребёнка). У кого в аккаунте другая версия — экран повторного согласия (renderConsent) */
const AVATARS=['tulpar','samuryk','burkit','at','tura','uazir','pil','patsha']; /* как AVATARS в functions/_lib/validate.js */
const MAX_CHILDREN=10, MAX_GROUPS=30, MIN_PASS=8;

const REGISTRATION_ENABLED=REGISTRATION_OVERRIDE===true;
const ON_PROD=PROD_HOSTS.includes(location.hostname);
const authParam=false;

/* ================= тексты (kz / ru). Ошибки сервера: AT.*.err[код] ================= */
const AT={
ru:{
  /* v2: регистрация в 3 шага, онбординг, профиль, ник из списка */
  regWho:'Для кого аккаунт?',regWhoLead:'Выберите тип аккаунта. Его можно сменить позже в профиле.',
  whoSelf:'Для себя',whoSelfD:'С 18 лет. Задачи, дебюты, тест уровня и личный план.',
  whoParent:'Для ребёнка',whoParentD:'Аккаунт родителя: дети добавляются по нику, у каждого свой прогресс.',
  whoTeacher:'Я учитель',whoTeacherD:'Группы, прогресс учеников, домашние задания и режим класса.',
  step:n=>`Шаг ${n} из 3`,regMail:'Email и пароль',
  regDoneT:'Аккаунт создан',regDoneD:'Ещё пара вопросов — и начнём.',regDoneDOther:'Можно начинать.',regDoneGo:'Продолжить',
  goalT:'Какая у вас цель?',goalLead:'План составим под неё.',
  goalZero:'Учиться с нуля',goalZeroD:'Начнём с того, как ходят фигуры.',
  goalBetter:'Играть сильнее',goalBetterD:'Найдём слабые места и потренируем их.',
  goalTour:'Готовиться к турниру',goalTourD:'Тактика, дебюты и регулярная практика.',
  testT:'Тест уровня, 10 минут',testD:'12 задач. Тест определит уровень и слабые темы и соберёт план.',testGo:'Начать тест',later:'Позже',
  basicsT:'Курс «Основы»',basicsSoon:'Курс скоро откроется. А пока начните с задач для начинающих.',basicsGo:'Начать задачи',soonTag:'Скоро',
  nickPick:'Выберите ник из списка.',nickTaken:'Этот ник уже есть, добавим номер.',
  planN:{personal:'Личный',family:'Семья',coach:'Группа'},subRemind:(p,d)=>`Тариф «${p}» заканчивается ${d}. Чтобы продлить, напишите нам в WhatsApp.`,
  subExpired:(p,d)=>`Тариф «${p}» закончился ${d}. Аккаунт перешёл на бесплатный уровень, все данные сохранены.`,subPrices:'Цены',subRenew:'Продлить',
  profT:'Профиль',stLevel:'Уровень',stSolved:'Решено',stAcc:'Точность',stStreak:'Подряд',stDays:n=>`${n} дн.`,
  themesT:'Прогресс по темам',settingsT:'Настройки',uiLang:'Язык интерфейса',uiTheme:'Тема',thLight:'Светлая',thDark:'Тёмная',
  accEntry:'Войти с аккаунтом',accGoogle:'Войти через Google',accOr:'или',accGoogleNote:'От Google получаем только email и имя',
  accGoogleFail:'Не удалось войти через Google. Попробуйте ещё раз',accGoogleExists:'Этот email уже зарегистрирован. Войдите с паролем, затем привяжите Google в профиле',
  accGoogleLink:'Привязать Google',accGoogleOn:'Google привязан к аккаунту',accGoogleLinked:'Google привязан. Теперь можно входить и через Google',
  accGoogleLinkTaken:'Этот Google-аккаунт уже привязан к другому аккаунту Taiburyl',accGoogleLinkFail:'Не удалось привязать Google. Войдите и попробуйте ещё раз',
accMyGroups:'Мои группы',accLink:'Привязать группу по ключу',accMyFamily:'Моя семья',
  accLinkLead:'Введите ключ группы. Группа появится в аккаунте, ключ продолжит работать',accLinkGo:'Привязать',
  accLinkDone:'Привязано к аккаунту',accLinkTaken:'Эта группа уже привязана к другому аккаунту',keyLabel:'Ключ',

  adultBtn:'Для взрослых',adultBtnT:'Раздел для родителей и учителей',
  adultBtnK:'Родителям и учителям',adultBtnKT:'Вход или регистрация взрослого: прогресс ребёнка сохранится',shLogin:'Войти',shProfile:'Профиль',
  loginLeadSelf:'Войдите, чтобы сохранять свой прогресс — задачи, рейтинг, Жылдам и тест уровня — и продолжать на другом устройстве. Решать можно и без входа.',whoNone:'Кто играет?',whoGuest:'Гость',
  homeGroup:'Вход для группы',homeGroupD:'Для занятий в центре',
  gateBack:'Вернуться к игре',
  /* общее */
  loading:'Загрузка…',back:'Назад',cancel:'Отмена',save:'Сохранить',add:'Добавить',edit:'Изменить',del:'Удалить',open:'Открыть',
  show:'Показать',hide:'Скрыть',copy:'Скопировать',copied:'Скопировано',done:'Готово.',toGame:'К игре',
  email:'Электронная почта',password:'Пароль',curPass:'Текущий пароль',newPass:'Новый пароль',passMin:n=>`Не меньше ${n} символов`,
  /* вход и регистрация */
  loginT:'Вход',loginLead:'Вход нужен, чтобы прогресс детей сохранялся на сервере. Играть можно и без него.',loginGo:'Войти',
  noAcc:'Ещё нет аккаунта?',toReg:'Зарегистрироваться',haveAcc:'Уже есть аккаунт?',toLogin:'Войти',
  guestNote:'Бесплатная часть сайта работает без регистрации. Прогресс гостя хранится на этом устройстве.',
  regT:'Регистрация',regLead:'Регистрация только для взрослых. О детях мы храним лишь ник, картинку и прогресс.',
  role:'Кто вы',roleParent:'Родитель',roleTeacher:'Учитель',roleSelf:'Для себя',roleSelfD:'Учусь играть в шахматы: задачи, дебюты, тест.',meProg:'Мой прогресс',lang:'Язык',langKz:'Қазақша',langRu:'Русский',
  adultChk:'Мне есть 18 лет',privChk:'Согласен(на) с',privLink:'политикой конфиденциальности',privX:', в том числе на трансграничную передачу данных (они хранятся на серверах Cloudflare за пределами Казахстана)',
  consT:'Политика конфиденциальности обновлена',consLead:'Чтобы продолжить пользоваться аккаунтом, подтвердите согласие с новой версией политики (2026-12-v7).',
  consWhat:'Что изменилось: для ребёнка можно указать только имя (без фамилии) — оно видно лишь в вашей группе или семье, не публикуется и удаляется вместе с ребёнком; указывая имя, вы подтверждаете согласие родителя или законного представителя. У детей по-прежнему нет аккаунтов, email и паролей.',
  consGo:'Принять и продолжить',consNo:'Если не согласны, можно выйти или удалить аккаунт.',regGo:'Зарегистрироваться',
  chkNeed:'Отметьте обе галочки, чтобы продолжить.',
  /* кабинет */
  cabParT:'Кабинет родителя',cabTeaT:'Кабинет учителя',signedAs:'Вы вошли как',guestKept:'Прогресс гостя на этом устройстве не меняется.',
  kids:'Дети',kidsLead:`Выберите, кто играет: прогресс сохранится у этого ребёнка. Можно добавить до ${MAX_CHILDREN} детей.`,
  noKids:'Пока нет ни одного ребёнка. Добавьте первого: нужны только имя (или ник) и картинка.',
  guestHas:n=>`На этом устройстве есть прогресс гостя (выполнено: ${n}). Когда добавите ребёнка, предложим перенести его.`,
  addKid:'Добавить ребёнка',nick:'Ник (до 20 символов)',nickHint:'Только имя или имя и первая буква фамилии (Әли Б.)',avatar:'Картинка',
  playNow:'Сейчас играет',play:'Играть',kidLimit:`Добавлено ${MAX_CHILDREN} детей: это предел.`,
  unsent:n=>`Не отправлено на сервер: ${n}. Отправится, когда появится связь.`,
  delKidT:n=>`Удалить ребёнка «${n}»?`,delKidD:'Профиль и весь прогресс этого ребёнка будут удалены. Это нельзя отменить.',
  grpLinkT:'Группа в центре',grpLinkD:'Если ребёнок занимается в центре, введите код группы от учителя. Учитель увидит ник, картинку и прогресс.',
  grpCode:'Код группы (6 символов)',grpLinkGo:'Привязать',grpLinked:'Привязан к группе.',grpUnlink:'Отвязать от группы',
  grpLinkOk:'Готово: ребёнок привязан к группе.',grpUnlinkOk:'Ребёнок отвязан от группы.',
  trT:'Перенести прогресс гостя?',trD:(n,k)=>`На этом устройстве уже выполнено: ${n}. Перенести это на профиль «${k}»? Гостевой прогресс на устройстве останется, ничего не пропадёт.`,
  trYes:'Перенести',trNo:'Не сейчас',trOk:'Прогресс перенесён.',
  meHello:n=>n?`Привет, ${n}!`:'Привет!',meLvl:'Уровень',meNoTest:'Пройдите тест, чтобы узнать уровень',meWeak:'Слабые темы',meNoWeak:'Слабых тем пока нет',
  meStart:'Начать',meSolved:'Решено · точность',meHist:'История тестов',meSync:'Прогресс хранится в аккаунте — входите с любого устройства и продолжайте.',
  roleT:'Сменить роль',roleD:'Ваш прогресс сохранится. Учитель — откроются группы; родитель — профили детей.',roleOk:'Роль изменена',
  delAccWarnS:'Аккаунт и весь ваш прогресс (задачи, дебюты, тесты) будут удалены навсегда.',
  trSelfT:'Перенести прогресс в аккаунт?',trSelfD:n=>`На этом устройстве есть прогресс до регистрации (выполнено: ${n}). Перенести его в аккаунт?`,trSelfYes:'Да, перенести',trSelfNo:'Нет',trSelfOk:'Прогресс перенесён в аккаунт',trBtn:n=>`Перенести прогресс гостя (${n})`,
  /* код доступа */
  accT:'Код доступа',accLead:'Если у вас есть код доступа, введите его здесь.',accCode:'Код (12 символов)',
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
  groups:'Группы',groupsLead:'Группа сразу появится в вашем аккаунте. Детям дайте только код.',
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
    INVALID_NICKNAME:'Ник должен быть от 1 до 20 символов.',INVALID_NAME:'В имени только буквы, пробел, точка и дефис (1–20 символов).',BAD_NAME:'Это имя использовать нельзя.',NAME_CONSENT_REQUIRED:'Отметьте согласие родителя / законного представителя.',INVALID_AVATAR:'Выберите картинку из списка.',
    INVALID_GROUP_NAME:'Название группы должно быть от 1 до 40 символов.',
    BAD_REQUEST:'Не удалось обработать данные. Обновите страницу и попробуйте ещё раз.',
    KEY_INVALID:'Такой ключ не найден. Проверьте и введите снова',GROUP_TAKEN:'Эта группа уже привязана к другому аккаунту',UNAUTHORIZED:'Нужно войти в аккаунт.',BAD_CREDENTIALS:'Неверная почта или пароль.',WRONG_PASSWORD:'Неверный текущий пароль.',
    TEACHER_ONLY:'Это доступно только учителю.',PARENT_ONLY:'Это доступно только родителю.',GROUP_TAKEN:'Эта группа уже привязана к другому аккаунту.',BAD_ORIGIN:'Запрос отклонён. Откройте сайт по обычному адресу и повторите.',
    NOT_FOUND:'Не найдено. Возможно, это уже удалено. Обновите страницу.',EMAIL_TAKEN:'Эта почта уже зарегистрирована. Попробуйте войти.',
    CHILD_LIMIT:x=>`Можно добавить не больше ${x.max||MAX_CHILDREN} детей.`,GROUP_LIMIT:x=>`Можно создать не больше ${x.max||MAX_GROUPS} групп.`,
    PROGRESS_LIMIT:'Достигнут предел сохранённого прогресса для этого ребёнка.',
    CODE_INVALID:'Такого кода нет. Проверьте, все ли символы введены верно.',CODE_USED:'Этот код уже использован.',
    GROUP_CODE_INVALID:'Группа с таким кодом не найдена. Проверьте код.',GROUP_TOKEN_INVALID:'Сеанс группы закончился. Введите код группы ещё раз.',
    RATE_LIMITED:x=>`Слишком много попыток. Подождите около ${Math.max(1,Math.ceil((x.retry_after||60)/60))} мин. и повторите.`,
    INTERNAL:'Сбой на сервере. Попробуйте чуть позже.',NETWORK:'Нет связи с интернетом. Проверьте подключение и повторите.',
    LOCAL_CHECK:'Заполните все поля.',
    NOT_AVAILABLE:'Эта возможность пока недоступна. Попробуйте позже.',ROLE_HAS_GROUPS:'Чтобы сменить роль, сначала удалите группы.'
  }
},
kz:{
  /* v2: тіркелу 3 қадамда, онбординг, профиль, тізімнен лақап ат */
  regWho:'Аккаунт кім үшін?',regWhoLead:'Аккаунт түрін таңдаңыз. Кейін профильде өзгертуге болады.',
  whoSelf:'Өзім үшін',whoSelfD:'18 жастан бастап. Есептер, дебюттер, деңгей тесті және жеке жоспар.',
  whoParent:'Балам үшін',whoParentD:'Ата-ана аккаунты: балалар лақап атпен қосылады, әрқайсысының прогресі бөлек.',
  whoTeacher:'Мен мұғаліммін',whoTeacherD:'Топтар, оқушылардың прогресі, үй тапсырмасы және сынып режимі.',
  step:n=>`${n}-қадам, барлығы 3`,regMail:'Email және құпия сөз',
  regDoneT:'Аккаунт ашылды',regDoneD:'Тағы екі сұрақ — сосын бастаймыз.',regDoneDOther:'Бастауға болады.',regDoneGo:'Жалғастыру',
  goalT:'Мақсатыңыз қандай?',goalLead:'Жоспарды соған қарай құрамыз.',
  goalZero:'Нөлден үйрену',goalZeroD:'Фигуралардың қалай жүретінінен бастаймыз.',
  goalBetter:'Ойынымды жақсарту',goalBetterD:'Әлсіз тұстарыңызды тауып, соларды жаттықтырамыз.',
  goalTour:'Турнирге дайындалу',goalTourD:'Тактика, дебюттер және тұрақты жаттығу.',
  testT:'Деңгей тесті, 10 минут',testD:'12 есеп. Тест деңгейіңізді, әлсіз тақырыптарыңызды анықтап, жоспар құрады.',testGo:'Тестті бастау',later:'Кейін',
  basicsT:'«Негіздер» курсы',basicsSoon:'Курс жақында ашылады. Әзірге бастаушыларға арналған есептерден бастаңыз.',basicsGo:'Есептерді бастау',soonTag:'Жақында',
  nickPick:'Тізімнен лақап ат таңдаңыз.',nickTaken:'Бұл лақап ат бар, соңына нөмір қосамыз.',
  planN:{personal:'Жеке',family:'Отбасы',coach:'Топ'},subRemind:(p,d)=>`«${p}» тарифі ${d} аяқталады. Ұзарту үшін бізге WhatsApp-қа жазыңыз.`,
  subExpired:(p,d)=>`«${p}» тарифі ${d} аяқталды. Аккаунт тегін деңгейге ауысты, барлық деректер сақталды.`,subPrices:'Бағасы',subRenew:'Ұзарту',
  profT:'Профиль',stLevel:'Деңгей',stSolved:'Шешілді',stAcc:'Дәлдік',stStreak:'Қатарынан',stDays:n=>`${n} күн`,
  themesT:'Тақырыптар бойынша прогресс',settingsT:'Баптаулар',uiLang:'Интерфейс тілі',uiTheme:'Безендіру',thLight:'Ашық',thDark:'Қараңғы',
  accEntry:'Аккаунтпен кіру',accGoogle:'Google арқылы кіру',accOr:'немесе',accGoogleNote:'Google-ден тек email мен атыңызды аламыз',
  accGoogleFail:'Google арқылы кіру сәтсіз аяқталды. Қайталап көріңіз',accGoogleExists:'Бұл email тіркелген. Құпиясөзбен кіріңіз, содан кейін профильде Google-ды байланыстырыңыз',
  accGoogleLink:'Google-ды байланыстыру',accGoogleOn:'Google аккаунтқа байланыстырылған',accGoogleLinked:'Google байланыстырылды. Енді Google арқылы да кіруге болады',
  accGoogleLinkTaken:'Бұл Google аккаунты Taiburyl-дің басқа аккаунтына байланыстырылған',accGoogleLinkFail:'Google-ды байланыстыру сәтсіз аяқталды. Кіріп, қайталап көріңіз',
accMyGroups:'Менің топтарым',accLink:'Топты кілтпен аккаунтқа байланыстыру',accMyFamily:'Менің отбасым',
  accLinkLead:'Топ кілтін енгізіңіз. Топ аккаунтыңызда пайда болады, кілт бұрынғыдай жұмыс істей береді',accLinkGo:'Байланыстыру',
  accLinkDone:'Аккаунтқа байланыстырылды',accLinkTaken:'Бұл топ басқа аккаунтқа байланыстырылған',keyLabel:'Кілт',

  adultBtn:'Ересектерге',adultBtnT:'Ата-аналар мен мұғалімдерге арналған бөлім',
  adultBtnK:'Ата-ана / мұғалім',adultBtnKT:'Ересектің кіруі не тіркелуі: баланың прогресі сақталады',shLogin:'Кіру',shProfile:'Профиль',
  loginLeadSelf:'Өз прогресіңізді — есептер, рейтинг, Жылдам және деңгей тесті — сақтап, басқа құрылғыда жалғастыру үшін кіріңіз. Кірмей де шеше беруге болады.',whoNone:'Кім ойнайды?',whoGuest:'Қонақ',
  homeGroup:'Топқа кіру',homeGroupD:'Орталықтағы сабақ үшін',
  gateBack:'Ойынға оралу',
  loading:'Жүктелуде…',back:'Артқа',cancel:'Бас тарту',save:'Сақтау',add:'Қосу',edit:'Өзгерту',del:'Өшіру',open:'Ашу',
  show:'Көрсету',hide:'Жасыру',copy:'Көшіру',copied:'Көшірілді',done:'Дайын.',toGame:'Ойынға',
  email:'Электрондық пошта',password:'Құпия сөз',curPass:'Қазіргі құпия сөз',newPass:'Жаңа құпия сөз',passMin:n=>`Кемінде ${n} таңба`,
  loginT:'Кіру',loginLead:'Балалардың прогресі серверде сақталуы үшін кіру керек. Онсыз да ойнай беруге болады.',loginGo:'Кіру',
  noAcc:'Аккаунт әлі жоқ па?',toReg:'Тіркелу',haveAcc:'Аккаунт бар ма?',toLogin:'Кіру',
  guestNote:'Сайттың тегін бөлімі тіркелусіз жұмыс істейді. Қонақтың прогресі осы құрылғыда сақталады.',
  regT:'Тіркелу',regLead:'Тіркелу тек ересектерге арналған. Балалар туралы тек лақап ат, сурет және прогресс сақталады.',
  role:'Сіз кімсіз',roleParent:'Ата-ана',roleTeacher:'Мұғалім',roleSelf:'Өзім үшін',roleSelfD:'Шахматты өзім үйренемін: есептер, дебюттер, тест.',meProg:'Менің прогресім',lang:'Тіл',langKz:'Қазақша',langRu:'Русский',
  adultChk:'Мен 18 жаста немесе одан үлкенмін',privChk:'',privLink:'Құпиялылық саясатымен',privX:' келісемін, соның ішінде деректердің трансшекаралық берілуіне де (олар Қазақстаннан тыс Cloudflare серверлерінде сақталады)',
  consT:'Құпиялылық саясаты жаңартылды',consLead:'Аккаунтты пайдалана беру үшін саясаттың жаңа нұсқасымен (2026-12-v7) келісіміңізді растаңыз.',
  consWhat:'Не өзгерді: балаға тек атын (тегінсіз) көрсетуге болады — ол тек сіздің тобыңызда не отбасыңызда көрінеді, жарияланбайды және баламен бірге өшіріледі; атын көрсеткенде ата-ананың не заңды өкілдің келісімін растайсыз. Балаларда бұрынғыдай аккаунт, email және құпия сөз жоқ.',
  consGo:'Қабылдап, жалғастыру',consNo:'Келіспесеңіз, шығуға немесе аккаунтты жоюға болады.',regGo:'Тіркелу',
  chkNeed:'Жалғастыру үшін екі белгіні де қойыңыз.',
  cabParT:'Ата-ана кабинеті',cabTeaT:'Мұғалім кабинеті',signedAs:'Сіз мына поштамен кірдіңіз',guestKept:'Осы құрылғыдағы қонақ прогресі өзгермейді.',
  kids:'Балалар',kidsLead:`Кім ойнайтынын таңдаңыз: прогресс сол баланың атында сақталады. ${MAX_CHILDREN} балаға дейін қосуға болады.`,
  noKids:'Әзірге бала жоқ. Біріншісін қосыңыз: тек аты (не лақап ат) пен сурет керек.',
  guestHas:n=>`Бұл құрылғыда қонақтың прогресі бар (орындалғаны: ${n}). Бала қосқанда, оны көшіруді ұсынамыз.`,
  addKid:'Бала қосу',nick:'Лақап ат (20 таңбаға дейін)',nickHint:'Тек атын немесе аты мен тегінің бірінші әрпін жазыңыз (Әли Б.)',avatar:'Сурет',
  playNow:'Қазір ойнап жатыр',play:'Ойнау',kidLimit:`${MAX_CHILDREN} бала қосылды: бұл ең көбі.`,
  unsent:n=>`Серверге жіберілмегені: ${n}. Байланыс пайда болғанда жіберіледі.`,
  delKidT:n=>`«${n}» баласын өшіру керек пе?`,delKidD:'Осы баланың профилі мен бүкіл прогресі өшіріледі. Мұны қайтару мүмкін емес.',
  grpLinkT:'Орталықтағы топ',grpLinkD:'Бала орталықта оқитын болса, мұғалім берген топ кодын енгізіңіз. Учитель лақап атты, суретті және прогресті көреді.',
  grpCode:'Топ коды (6 таңба)',grpLinkGo:'Қосу',grpLinked:'Топқа қосылған.',grpUnlink:'Топтан шығару',
  grpLinkOk:'Дайын: бала топқа қосылды.',grpUnlinkOk:'Бала топтан шығарылды.',
  trT:'Қонақтың прогресін көшіру керек пе?',trD:(n,k)=>`Бұл құрылғыда орындалғаны: ${n}. Соны «${k}» профиліне көшірейік пе? Қонақ прогресі құрылғыда қала береді, ештеңе жоғалмайды.`,
  meHello:n=>n?`Сәлем, ${n}!`:'Сәлем!',meLvl:'Деңгей',meNoTest:'Деңгейіңізді білу үшін тест өтіңіз',meWeak:'Әлсіз тақырыптар',meNoWeak:'Әзірге әлсіз тақырып жоқ',
  meStart:'Бастау',meSolved:'Шешілді · дәлдік',meHist:'Тесттер тарихы',meSync:'Прогресс аккаунтта сақталады — кез келген құрылғыдан кіріп жалғастыра аласыз.',
  roleT:'Рөлді өзгерту',roleD:'Прогресіңіз сақталады. Мұғалім болсаңыз, топтар ашылады; ата-ана болсаңыз — балалар профильдері.',roleOk:'Рөл өзгертілді',
  delAccWarnS:'Аккаунт және сіздің бүкіл прогресіңіз (есептер, дебюттер, тесттер) біржола өшіріледі.',
  trSelfT:'Прогресті аккаунтқа көшіру керек пе?',trSelfD:n=>`Бұл құрылғыда тіркелуге дейінгі прогресс бар (орындалғаны: ${n}). Соны аккаунтыңызға көшірейік пе?`,trSelfYes:'Иә, көшіру',trSelfNo:'Жоқ',trSelfOk:'Прогресс аккаунтқа көшірілді',
  trYes:'Көшіру',trNo:'Қазір емес',trOk:'Прогресс көшірілді.',trBtn:n=>`Қонақтың прогресін көшіру (${n})`,
  accT:'Қолжетімділік коды',accLead:'Қолжетімділік кодыңыз болса, оны осында енгізіңіз.',accCode:'Код (12 таңба)',
  accGo:'Іске қосу',accOk:'Код қабылданды.',accNone:'Белсенді жоспар әзірге жоқ.',accActive:'Белсенді жоспарлар',
  plans:{family_month:'Отбасы, 1 ай',family_lifetime:'Отбасы, мерзімсіз',center_month:'Орталық, 1 ай'},
  until:d=>`${d} дейін`,forever:'мерзімсіз',
  accountT:'Аккаунт',chPass:'Құпия сөзді ауыстыру',logout:'Шығу',delAcc:'Аккаунтты өшіру',passChanged:'Құпия сөз өзгертілді. Басқа құрылғыларда қайта кіру керек болады.',
  delAccT:'Аккаунтты өшіру',delAccWarnP:'Бәрі өшіріледі: аккаунт, барлық балалардың профильдері және олардың бүкіл прогресі. Мұны қайтару мүмкін емес.',
  delAccWarnT:'Бәрі өшіріледі: аккаунт, топтар, балалардың профильдері және олардың бүкіл прогресі. Мұны қайтару мүмкін емес.',
  delAccKeep:'Осы құрылғыдағы қонақ прогресі қалады.',delAccPass:'Растау үшін құпия сөзді енгізіңіз',delAccGo:'Иә, бәрін өшіру',delAccNo:'Жоқ, қалдыру',
  accDeleted:'Аккаунт өшірілді.',loggedOut:'Аккаунттан шықтыңыз.',
  groups:'Топтар',groupsLead:'Топ бірден аккаунтыңызда пайда болады. Балаларға тек кодты беріңіз.',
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
    INVALID_NICKNAME:'Лақап ат 1 мен 20 таңба аралығында болуы керек.',INVALID_NAME:'Атында тек әріптер, бос орын, нүкте және сызықша болады (1–20 таңба).',BAD_NAME:'Бұл атты қолдануға болмайды.',NAME_CONSENT_REQUIRED:'Ата-ананың / заңды өкілдің келісімін белгілеңіз.',INVALID_AVATAR:'Тізімнен суретті таңдаңыз.',
    INVALID_GROUP_NAME:'Топ атауы 1 мен 40 таңба аралығында болуы керек.',
    BAD_REQUEST:'Деректерді өңдеу мүмкін болмады. Бетті жаңартып, қайта байқап көріңіз.',
    KEY_INVALID:'Мұндай кілт табылмады. Тексеріп, қайта енгізіңіз',GROUP_TAKEN:'Бұл топ басқа аккаунтқа қосылған',UNAUTHORIZED:'Аккаунтқа кіру керек.',BAD_CREDENTIALS:'Пошта немесе құпия сөз дұрыс емес.',WRONG_PASSWORD:'Қазіргі құпия сөз дұрыс емес.',
    TEACHER_ONLY:'Бұл тек мұғалімге қолжетімді.',PARENT_ONLY:'Бұл тек ата-анаға қолжетімді.',GROUP_TAKEN:'Бұл топ басқа аккаунтқа байланыстырылған.',BAD_ORIGIN:'Сұраныс қабылданбады. Сайтты әдеттегі мекенжайымен ашып, қайталаңыз.',
    NOT_FOUND:'Табылмады. Мүмкін, ол бұрын өшірілген. Бетті жаңартыңыз.',EMAIL_TAKEN:'Бұл пошта тіркелген. Кіріп көріңіз.',
    CHILD_LIMIT:x=>`${x.max||MAX_CHILDREN} баладан артық қосуға болмайды.`,GROUP_LIMIT:x=>`${x.max||MAX_GROUPS} топтан артық жасауға болмайды.`,
    PROGRESS_LIMIT:'Осы бала үшін сақталатын прогрестің шегіне жеттіңіз.',
    CODE_INVALID:'Мұндай код жоқ. Барлық таңбаның дұрыс енгізілгенін тексеріңіз.',CODE_USED:'Бұл код бұрын қолданылған.',
    GROUP_CODE_INVALID:'Мұндай кодты топ табылмады. Кодты тексеріңіз.',GROUP_TOKEN_INVALID:'Топ сеансы аяқталды. Топ кодын қайта енгізіңіз.',
    RATE_LIMITED:x=>`Әрекет тым көп. Шамамен ${Math.max(1,Math.ceil((x.retry_after||60)/60))} мин. күтіп, қайталаңыз.`,
    INTERNAL:'Серверде ақау болды. Сәл кейін қайталап көріңіз.',NETWORK:'Интернетпен байланыс жоқ. Қосылымды тексеріп, қайталаңыз.',
    LOCAL_CHECK:'Барлық өрісті толтырыңыз.',
    NOT_AVAILABLE:'Бұл мүмкіндік әзірге қолжетімсіз. Кейінірек қайталап көріңіз.',ROLE_HAS_GROUPS:'Рөлді өзгерту үшін алдымен топтарды өшіріңіз.'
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
  screen:'login',form:{},msg:null,scope:'form',openKids:new Set(),cabReady:false,busy:false,
  edit:null,adding:false,gd:null,gdLoading:false,confirm:null,
  child:null,ctx:null,grp:null,gnote:'',seq:0
};
const KID_CACHE='tb-kids';
const PROG_KEYS=['tb-prog','tb-aprog','tb-kor','tb-leg','tb-pz','tb-ald','tb-aul','tb-pt'];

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
  const v=JSON.stringify({id:c.id,nickname:c.nickname,avatar:c.avatar,self:c.self?1:0});
  if(c.src==='group'){SESS.set('tb-gactive',v);LOCAL.del('tb-active');}else{LOCAL.set('tb-active',v);SESS.del('tb-gactive');}
}
function clearLocalData(){ /* локальные кэши детей: при выходе и удалении аккаунта */
  LOCAL.keys().filter(k=>k.startsWith('tb-sync:')||k.startsWith('tb-cl:')||k.startsWith('tb-sq:')||k.startsWith('tb-sa:')||k===KID_CACHE||k==='tb-active'||k==='tb-acct').forEach(k=>LOCAL.del(k));
}

function activate(child,src){
  deactivate(true);
  const ctx={child:{id:child.id,nickname:child.nickname,avatar:child.avatar,self:!!child.self},src,self:!!child.self,recs:{},dirty:new Set(),busy:false,retry:0,timer:0,stop:false,needLogin:false};
  const c=readCtxCache(ctx.child,src);ctx.recs=c.recs;ctx.dirty=c.dirty;
  S.ctx=ctx;S.child={...ctx.child,src};S.seq++;
  persistActive();
  /* всё, что не идёт в API (шаги на Пути батыра, стрик, победы над ботами), хранится у ребёнка локально на этом устройстве */
  const lk='tb-cl:'+child.id,loc=jget(st_(src),lk,{});ctx.loc=loc;ctx.lk=lk;
  const ov={get(k){return PROG_KEYS.includes(k)?null:(loc[k]==null?null:loc[k]);},
    set(k,v){if(PROG_KEYS.includes(k))scheduleChanged();else{loc[k]=v;st_(src).set(lk,JSON.stringify(loc));if(ctx.self&&k==='tb-streak')scheduleChanged();}}};
  app.enterChild(ov);
  app.addRecords(gameRecs(ctx));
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
  const out=app.exportRecords();
  if(ctx.self){const d=app.streakDay();if(d!=null)out.push(dayRec(d));}   /* «Өзім үшін»: день серии — тоже запись, чтобы серия была видна с любого устройства */
  out.forEach(r=>{const k=rkey(r);if(!ctx.recs[k]){ctx.recs[k]=strip(r);ctx.dirty.add(k);n++;}});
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
  if(ctx.src==='group'&&!(S.grp&&S.grp.token))return;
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
  if(e.code==='GROUP_TOKEN_INVALID'){endGroup(true);return;}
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
  app.addRecords(gameRecs(ctx));
  if(ctx.self)applyDays(ctx);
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


/* ================= роль «Өзім үшін / Для себя»: «свой профиль» взрослого ================= */
/* Взрослый учится сам. На сервере у аккаунта скрытый «свой профиль» (children.is_self, миграция 0007): на него идут записи задач и дебютов
   (как у ребёнка родителя, /api/progress), дни серии (записи st.days/d<день>), отчёты теста «Талдау» и итоги задач (/api/self/*). */
const isSelf=()=>!!(S.user&&S.user.role==='self');
const DAY_AUL='st.days';
const dayRec=d=>({aul_id:DAY_AUL,task_id:'d'+d,status:'solved',stars:0,tumar_id:null});
const gameRecs=ctx=>Object.values(ctx.recs).filter(r=>r.aul_id!==DAY_AUL);
const dayStr=d=>new Date(d*864e5).toISOString().slice(0,10);
/* серия по дням на сервере: если там свежее или длиннее, чем на устройстве, — берём её */
function applyDays(ctx){
  const days=new Set(Object.values(ctx.recs).filter(r=>r.aul_id===DAY_AUL).map(r=>parseInt(r.task_id.slice(1),10)).filter(Number.isInteger));
  if(!days.size)return;
  const last=Math.max(...days);let n=0;while(days.has(last-n))n++;
  const cur=app.streakDay();
  let curN=0;try{const o=JSON.parse(ctx.loc['tb-streak']||'null');curN=o&&o.n|0;}catch(e){}
  if(cur==null||last>cur||(last===cur&&n>curN))app.setStreak({last:dayStr(last),n});
}
function selfChild(){const u=S.user;return u&&u.self_child_id?{id:u.self_child_id,nickname:u.name||'',avatar:'tulpar',self:true}:null;}
const SELF_EXTRA={
  onResult(r){selfQueue('tb-sa:',{puzzle_id:r.id,theme:r.theme,level:r.level,solved:!!r.solved,errors:Math.min(99,r.errors|0),hints:Math.min(99,r.hints|0)},500);},
  onAssessment(r){selfQueue('tb-sq:',{rating:r.rating,solved:r.solved,total:r.total,themes:r.themes},20);},
  who(){return '';}
};
function setSelfExtra(on){
  const tr=window.TBTrainer;if(!tr||!tr.setExtra)return;
  if(on)tr.setExtra(SELF_EXTRA);else if(tr.extra&&tr.extra()===SELF_EXTRA)tr.setExtra(null);
}
function selfQueue(pre,item,max){
  const c=S.ctx;if(!c||!c.self)return;
  const k=pre+c.child.id,q=jget(LOCAL,k,[]);q.push(item);LOCAL.set(k,JSON.stringify(q.slice(-max)));
  flushSelf();
}
let selfBusy=false;
async function flushSelf(){
  const c=S.ctx;if(selfBusy||!c||!c.self||!S.user)return;
  selfBusy=true;let sentTest=false;
  try{
    for(const [pre,path,part] of [['tb-sq:','/api/self/assessment',1],['tb-sa:','/api/self/attempt',50]]){
      const k=pre+c.child.id;
      for(;;){
        const q=jget(LOCAL,k,[]);if(!q.length)break;
        const items=q.slice(0,part);
        try{await api('POST',path,part===1?items[0]:{items});if(part===1)sentTest=true;}
        catch(e){if(isNet(e)||e.code==='UNAUTHORIZED')return;}   /* без сети ждём; неверные записи не повторяем */
        const rest=jget(LOCAL,k,[]).slice(items.length);if(rest.length)LOCAL.set(k,JSON.stringify(rest));else LOCAL.del(k);
      }
    }
  }finally{selfBusy=false;if(sentTest)loadSelf();}
}
/* история тестов и итоги по темам — с сервера (видно с любого устройства) */
async function loadSelf(){
  const c=S.ctx;if(!c||!c.self)return null;
  let r;try{r=await api('GET','/api/self');}catch(e){return null;}
  if(S.ctx!==c)return null;
  S.selfData={assessments:r.assessments||[],themes:r.themes||[]};
  if(!jget(LOCAL,'tb-sq:'+c.child.id,[]).length){   /* пока свои отчёты не ушли, историю на устройстве не трогаем */
    const list=S.selfData.assessments.slice(0,20).reverse(),hist=[];
    list.forEach((a,i)=>hist.push({t:a.created_at,r:a.rating,n:a.solved,m:a.total,th:a.themes||{},d:i?a.rating-list[i-1].rating:null}));
    const loc=c.loc;   /* тот же объект, что читает игра через LS.ov */
    if(hist.length||loc['tb-ts']){loc['tb-ts']=JSON.stringify(hist);st_(c.src).set(c.lk,JSON.stringify(loc));if(window.TBAssess&&TBAssess.reload)TBAssess.reload();}
  }
  if(needAdultView())rerender();else if(window.TBTrainer&&TBTrainer.refresh)TBTrainer.refresh();
  return S.selfData;
}
/* после входа: устройство работает от «своего профиля»; первый вход на устройстве — трек «Ойнай аламын» */
function startSelf(){
  const c=selfChild();if(!c)return;
  if(S.child&&S.child.src==='group')return;      /* в этой вкладке идёт сеанс группы */
  if(!(S.ctx&&S.ctx.child.id===c.id))activate(c,'parent');
  else{S.ctx.self=true;S.ctx.child.self=true;S.child.self=true;persistActive();}
  setSelfExtra(true);
  if(LOCAL.get('tb-self-trk:'+c.id)!=='1'){LOCAL.set('tb-self-trk:'+c.id,'1');if(app.track()!=='puzzles'){const onb=S.regJust;   /* регистрация и онбординг: остаёмся на экране аккаунта */
    if(onb&&needAdultView()&&app.setTrackQuiet)app.setTrackQuiet('puzzles');else app.setTrack('puzzles');}}
  loadSelf();flushSelf();
  offerSelfTransfer(c);
}
function stopSelf(){setSelfExtra(false);S.selfData=null;}
/* гостевой прогресс этого устройства (до регистрации): задачи, дебюты, тесты, серия */
function guestSelf(){
  let tests=[],streak=null;
  try{const a=JSON.parse(localStorage.getItem('tb-ts')||'[]');if(Array.isArray(a))tests=a.filter(x=>x&&Number.isInteger(x.r)&&x.th&&typeof x.th==='object').slice(-20);}catch(e){}
  try{const o=JSON.parse(localStorage.getItem('tb-streak')||'null');if(o&&/^\d{4}-\d{2}-\d{2}$/.test(o.last)&&Number.isInteger(o.n)&&o.n>0)streak=o;}catch(e){}
  const recs=app.guestRecords();
  return {recs,tests,streak,n:recs.filter(r=>r.status==='solved').length+tests.length};
}
function offerSelfTransfer(child){
  const key='tb-self-tr:'+child.id;
  if(LOCAL.get(key))return;
  const g=guestSelf();if(!g.n){return;}
  const T=tx();
  const o=openOv(`<h2>${esc(T.trSelfT)}</h2><p class="lead">${esc(T.trSelfD(g.n))}</p><p class="ax-err" id="axTrErr" role="alert" hidden></p><div class="row ax-dlgb"><button type="button" class="btn btn-red ax-big" id="axTrYes">${esc(T.trSelfYes)}</button><button type="button" class="btn" id="axTrNo">${esc(T.trSelfNo)}</button></div>`);
  o.dataset.lock='1';o.classList.add('ax-selftr');
  $('#axTrNo',o).onclick=()=>{LOCAL.set(key,'no');closeOv();};
  $('#axTrYes',o).onclick=async ev=>{
    ev.target.disabled=true;
    try{await transferSelf(child,g);LOCAL.set(key,'yes');closeOv();app.toast(T.trSelfOk);}
    catch(e){ev.target.disabled=false;const p=$('#axTrErr',o);p.textContent=errText(e);p.hidden=false;}
  };
}
async function transferSelf(child,g){
  const items=g.recs.slice();
  if(g.streak){const last=Date.UTC(...g.streak.last.split('-').map((x,i)=>i===1?x-1:+x))/864e5;for(let i=0;i<Math.min(g.streak.n,366);i++)items.push(dayRec(last-i));}
  for(let i=0;i<items.length;i+=500)await api('PUT','/api/progress',{child_id:child.id,items:items.slice(i,i+500).map(strip)});
  for(const t of g.tests)await api('POST','/api/self/assessment',{rating:t.r,solved:t.n|0,total:t.m|0,themes:t.th});
  if(S.ctx&&S.ctx.child.id===child.id){await refreshFromServer(S.ctx,S.seq);await loadSelf();}
}

/* ================= группа в центре: токен в sessionStorage, сеанс 4 часа ================= */
function loadGroup(){
  const g=jget(SESS,'tb-grp',null);
  if(g&&typeof g.token==='string'&&g.exp>Date.now()){S.grp=g;return true;}
  SESS.del('tb-grp');S.grp=null;return false;
}
function saveGroup(){if(S.grp)SESS.set('tb-grp',JSON.stringify(S.grp));}
function endGroup(expired){
  const had=!!S.grp;
  if(S.child&&S.child.src==='group')deactivate();
  S.grp=null;SESS.del('tb-grp');SESS.del('tb-gactive');clearTimeout(S.grpT);
  if(S.user&&S.user.role==='parent')restoreParentChild();
  if(expired&&had){S.gnote=tx().gEnded;S.screen='gcode';S.form={};app.go('group');}
  else app.render();
}
function checkGroupExpiry(){if(S.grp&&S.grp.exp<=Date.now())endGroup(true);}
function armGroupTimer(){
  clearTimeout(S.grpT);
  if(S.grp)S.grpT=setTimeout(checkGroupExpiry,Math.min(2147483000,Math.max(1000,S.grp.exp-Date.now()+500)));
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
  const me=isSelf();
  /* шапка: во взрослом режиме — «Кіру», после входа — «Профиль» (аккаунт); в детском — «Ата-ана / мұғалім» (вход взрослого) */
  const pz=app.track&&app.track()==='puzzles';
  if(ab){
    const lbl=pz?(S.user?T.shProfile:T.shLogin):me?T.meProg:T.adultBtnK,ttl=pz?lbl:me?T.meProg:T.adultBtnKT;
    ab.hidden=!entryVisible()||inAx;ab.textContent=lbl;ab.title=ttl;ab.setAttribute('aria-label',ttl);ab.dataset.k=pz?(S.user?'profile':'login'):'parents';
  }
  const wc=$('#whoChip');
  if(wc){
    const show=!inAx&&!(S.child&&S.child.self)&&(S.child||S.grp||(S.user&&S.user.role==='parent'));
    wc.hidden=!show;
    if(show){
      wc.innerHTML=(S.child?`<span class="ax-av ax-av-s">${app.avatar(S.child.avatar)}</span><b>${esc(S.child.nickname)}</b>`:`<b>${esc(T.whoNone)}</b>`);
      wc.title=T.whoT;wc.setAttribute('aria-label',T.whoT+(S.child?': '+S.child.nickname:''));
    }
  }
}
function mountHome(el){
  return;   /* вход ребёнка по коду — только «Кодпен кіру» (space.js); старый «Топқа кіру» скрыт */
  if(!el||!entryVisible())return;
  const T=tx();
  el.innerHTML=`<div class="ax-homelink"><button type="button" class="btn btn-sm" id="axHomeGroup">${esc(T.homeGroup)}</button><span class="note">${esc(T.homeGroupD)}</span></div>`;
  $('#axHomeGroup',el).onclick=()=>openGroupEntry();
}
function openAdult(){
  if(app.track&&app.track()==='puzzles'){openAccount();return;}   /* взрослый режим: «Кіру» / «Профиль» */
  S.screen=S.user?'cab':'login';S.msg=null;S.form={};   /* без примера на умножение (P4): сразу вход или кабинет */
  app.go('adult');
}
function openGroupEntry(){
  S.screen=S.grp?'gpick':'gcode';S.msg=null;S.form={};S.gnote='';
  app.go('group');
}
function leaveZone(){S.form={};S.msg=null;S.edit=null;S.adding=false;S.gd=null;closeOv();app.go('home');}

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
  const html=`<h2>${esc(T.whoT)}</h2>
    ${S.grp?`<p class="note">${esc(T.gLabel(S.grp.name))}</p>`:''}
    <div class="ax-tiles">${kids.map(tile).join('')}</div>
    ${S.grp?'':`<button type="button" class="btn ax-wide ${cur?'':'btn-gold'}" data-pick="">${esc(T.whoGuestD)}</button>`}
    ${S.grp?`<button type="button" class="btn btn-sm" id="axLeaveGrp">${esc(T.gLeave)}</button>`:''}
    <button type="button" class="btn btn-sm" id="axWhoClose">${esc(T.cancel)}</button>`;
  const o=openOv(html);
  o.addEventListener('click',e=>{
    const b=e.target.closest('[data-pick]');
    if(b){const id=b.dataset.pick;closeOv();pickChild(id);return;}
    if(e.target.id==='axWhoClose')closeOv();
    if(e.target.id==='axLeaveGrp'){closeOv();endGroup(false);app.go('home');}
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
  if(src==='group')app.toast(tx().gHello(k.nickname));
}

/* ================= данные взрослого ================= */
async function loadUser(){
  try{
    const r=await api('GET','/api/auth/me');
    S.user=r.user;S.userKnown=true;LOCAL.set('tb-acct','1');
    await Promise.all([(r.user.role==='self'?Promise.resolve():r.user.role==='teacher'?loadGroups():Promise.all([loadChildren(),loadGroups()])).catch(()=>{}),loadAccess().catch(()=>{})]);
    selfSync();
    pendingLink();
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
  if(!S.userKnown){root.innerHTML=`<div class="sheet paper ax"><p class="lead">${esc(tx().loading)}</p></div>`;
    loadUser().then(()=>{if(app.view()==='adult'){S.screen=S.user?'cab':(S.screen==='register'?'register':'login');rerender();}});return;}
  const sc=S.screen;
  if(S.user&&!S.cabReady){root.innerHTML=`<div class="sheet paper ax"><p class="lead">${esc(tx().loading)}</p></div>`;return;}
  if(!S.user&&!['login','register'].includes(sc))S.screen='login';
  if(S.user&&['login','register'].includes(S.screen))S.screen=S.regJust?'regdone':'cab';
  if(needConsent()&&S.screen!=='delete'){if(S.screen!=='consent'){S.screen='consent';S.form={};}return renderConsent(root);}
  if(S.user&&S.screen==='cab'&&S.regJust&&isNewAccount(S.user)){S.screen='regdone';}   /* только что зарегистрировались на этом устройстве (в т. ч. через Google) — шаг 3 и онбординг */
  switch(S.screen){
    case 'regdone':return renderRegDone(root);
    case 'onboard':return renderOnboard(root);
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

/* --- поля --- */
function passField(name,label,id){
  const T=tx();
  return `<label class="ax-f"><span>${esc(label)}</span><span class="ax-pw"><input type="password" name="${name}" id="${id}" autocomplete="${name==='password'||name==='cur'?'current-password':'new-password'}" value="${val(name)}"><button type="button" class="btn btn-sm" data-act="pw" data-for="${id}" aria-pressed="false">${esc(T.show)}</button></span></label>`;
}
/* v2: ник ребёнка только из списка (nicks.js), занятый — с номером */
function nickPicker(sel,name){
  const T=tx(),L=window.TB_NICKS||[];
  return `<fieldset class="ax-fs"><legend>${esc(T.nick.replace(/\s*\(.*\)$/,''))}</legend><p class="note">${esc(T.nickPick)}</p><div class="ax-nicks" role="radiogroup" aria-label="${esc(T.nick)}">${L.map(n=>`<button type="button" role="radio" aria-checked="${n===sel}" class="ax-nick ${n===sel?'on':''}" data-act="nick" data-name="${name}" data-v="${esc(n)}">${esc(n)}</button>`).join('')}</div></fieldset>`;
}
const nickFor=(base,list,exceptId)=>window.TB_NICK_NEXT?TB_NICK_NEXT(base,list.filter(c=>c.id!==exceptId).map(c=>c.nickname)):base;
function avatarPicker(sel,name){
  const T=tx();
  return `<div class="ax-avs" role="radiogroup" aria-label="${esc(T.avatar)}">${AVATARS.map(a=>`<button type="button" role="radio" aria-checked="${a===sel}" class="ax-avb ${a===sel?'on':''}" data-act="av" data-name="${name}" data-av="${a}" aria-label="${esc(T.avatars[a])}"><span class="ax-av">${app.avatar(a)}</span><small>${esc(T.avatars[a])}</small></button>`).join('')}</div>`;
}

/* --- вход --- */
function renderLogin(root){
  const T=tx();
  root.innerHTML=`<div class="sheet paper ax">${topBar()}<h1>${esc(T.loginT)}</h1><p class="lead">${esc(app.track&&app.track()==='puzzles'?T.loginLeadSelf:T.loginLead)}</p>
    <form class="box ax-form" data-form="login" novalidate>${msgHTML('form')}
      <label class="ax-f"><span>${esc(T.email)}</span><input type="email" name="email" id="axEmail" autocomplete="email" inputmode="email" autocapitalize="off" value="${val('email')}"></label>
      ${passField('password',T.password,'axPass')}
      <button type="submit" class="btn btn-red ax-big">${esc(T.loginGo)}</button>
    </form>
    ${googleBox(false)}
    <p class="note">${esc(T.guestNote)}</p>
    <div class="row"><span class="note">${esc(T.noAcc)}</span><button type="button" class="btn" data-act="toReg">${esc(T.toReg)}</button></div></div>`;
}
/* v2: регистрация в 3 шага. 1 — «Кім үшін?» (три карточки), 2 — email и пароль или Google, 3 — «Дайын» → онбординг.
   Язык аккаунта берётся из языка сайта (меняется в профиле). Все аккаунты (личный, родитель, учитель) — только с 18 лет. */
function stepBar(n){const T=tx();return `<p class="v-eyebrow ax-step">${esc(T.step(n))}</p><div class="v-segs ax-steps" aria-hidden="true">${[1,2,3].map(i=>`<i class="${i<=n?'on':''}"></i>`).join('')}</div>`;}
function renderRegister(root){
  const T=tx(),f=S.form;
  f.lang=app.lang()==='ru'?'ru':'kk';
  const lk=f.lang;
  if(!f.step||!f.role)f.step=1;
  if(f.step===1){
    const card=(v,t,d,ico)=>`<button type="button" class="ax-who" data-act="regRole" data-v="${v}"><span class="ax-whoi">${window.TBI?TBI(ico):''}</span><span class="ax-whot"><b>${esc(t)}</b><small>${esc(d)}</small></span>${window.TBI?TBI('chevron-right','ax-whoc'):''}</button>`;
    root.innerHTML=`<div class="sheet ax ax-v2">${topBar()}${stepBar(1)}<h1>${esc(T.regWho)}</h1><p class="lead">${esc(T.regWhoLead)}</p>${msgHTML('form')}
      <div class="ax-whos">${card('self',T.whoSelf,T.whoSelfD,'user')}${card('parent',T.whoParent,T.whoParentD,'users')}${card('teacher',T.whoTeacher,T.whoTeacherD,'graduation-cap')}</div>
      <div class="row"><span class="note">${esc(T.haveAcc)}</span><button type="button" class="btn btn-sm" data-act="toLogin">${esc(T.toLogin)}</button></div></div>`;
    return;
  }
  const who=f.role==='self'?T.whoSelf:f.role==='teacher'?T.whoTeacher:T.whoParent;
  root.innerHTML=`<div class="sheet ax ax-v2"><div class="ax-top"><button type="button" class="btn btn-sm" data-act="regBack">← ${esc(T.back)}</button></div>${stepBar(2)}
    <h1>${esc(T.regT)}</h1><p class="lead"><span class="v-chip">${esc(who)}</span></p>
    <form class="box ax-form" data-form="register" novalidate>${msgHTML('form')}
      <label class="ax-f"><span>${esc(T.email)}</span><input type="email" name="email" id="axEmail" autocomplete="email" inputmode="email" autocapitalize="off" value="${val('email')}"></label>
      ${passField('password',T.password,'axPass')}<p class="note" style="margin-top:-6px">${esc(T.passMin(MIN_PASS))}</p>
      <label class="ax-chk"><input type="checkbox" name="adult" ${f.adult?'checked':''}><span>${esc(T.adultChk)}</span></label>
      ${consentChk(f,lk)}
      <button type="submit" class="btn btn-red ax-big">${esc(T.regGo)}</button>
      ${googleBox(true)}
    </form>
    <div class="row"><span class="note">${esc(T.haveAcc)}</span><button type="button" class="btn btn-sm" data-act="toLogin">${esc(T.toLogin)}</button></div></div>`;
}
/* галочка согласия: политика + трансграничная передача (одна и та же — при регистрации и на экране повторного согласия) */
function consentChk(f,lk){
  const T=tx();
  return `<label class="ax-chk"><input type="checkbox" name="consent" ${f.consent?'checked':''}><span>${T.privChk?esc(T.privChk)+' ':''}<a href="privacy.html#${lk}" target="_blank" rel="noopener">${esc(T.privLink)}</a>${esc(T.privX)}</span></label>`;
}
/* повторное согласие: взрослый вошёл, а версия политики в аккаунте старая. Дети по коду сюда не попадают (view 'group'). */
const needConsent=()=>!!(S.user&&S.user.consent_version!==CONSENT_VERSION);
function renderConsent(root){
  const T=tx(),f=S.form,lk=app.lang()==='ru'?'ru':'kk';
  root.innerHTML=`<div class="sheet ax ax-v2 ax-consent">${topBar()}<h1>${esc(T.consT)}</h1><p class="lead">${esc(T.consLead)}</p><p class="note">${esc(T.consWhat)}</p>
    <form class="box ax-form" data-form="consent" novalidate>${msgHTML('form')}
      <label class="ax-chk"><input type="checkbox" name="adult" ${f.adult?'checked':''}><span>${esc(T.adultChk)}</span></label>
      ${consentChk(f,lk)}
      <button type="submit" class="btn btn-red ax-big">${esc(T.consGo)}</button>
    </form>
    <p class="note">${esc(T.consNo)}</p>
    <div class="row"><button type="button" class="btn" data-act="logout">${esc(T.logout)}</button><button type="button" class="btn btn-sm ax-danger" data-act="toDelete">${esc(T.delAcc)}</button></div></div>`;
}
/* шаг 3 и онбординг */
const isNewAccount=u=>u&&u.created_at&&(Date.now()/1000-u.created_at)<1800;
function renderRegDone(root){
  const T=tx(),self=isSelf();
  root.innerHTML=`<div class="sheet ax ax-v2">${stepBar(3)}<div class="ax-done">${window.TBI?TBI('circle-check','ax-doneic'):''}<h1>${esc(T.regDoneT)}</h1><p class="lead">${esc(self?T.regDoneD:T.regDoneDOther)}</p>
    <p class="note">${esc(T.signedAs)}: ${esc(S.user.email)}</p><button type="button" class="btn btn-red ax-big" data-act="regNext">${esc(T.regDoneGo)}</button></div></div>`;
}
function renderOnboard(root){
  const T=tx(),o=S.onb||'goal';
  if(o==='goal'){
    const g=(v,t,d,ico)=>`<button type="button" class="ax-who" data-act="goal" data-v="${v}"><span class="ax-whoi">${window.TBI?TBI(ico):''}</span><span class="ax-whot"><b>${esc(t)}</b><small>${esc(d)}</small></span>${window.TBI?TBI('chevron-right','ax-whoc'):''}</button>`;
    root.innerHTML=`<div class="sheet ax ax-v2"><h1>${esc(T.goalT)}</h1><p class="lead">${esc(T.goalLead)}</p>
      <div class="ax-whos">${g('zero',T.goalZero,T.goalZeroD,'lightbulb')}${g('better',T.goalBetter,T.goalBetterD,'target')}${g('tour',T.goalTour,T.goalTourD,'trophy')}</div></div>`;
  }else if(o==='basics'){
    root.innerHTML=`<div class="sheet ax ax-v2"><div class="box ax-basics"><span class="v-chip">${esc(T.soonTag)}</span><h1>${esc(T.basicsT)}</h1><p class="lead">${esc(T.basicsSoon)}</p>
      <div class="row"><button type="button" class="btn btn-red ax-big" data-act="basicsGo">${esc(T.basicsGo)}</button><button type="button" class="btn" data-act="onbLater">${esc(T.later)}</button></div></div></div>`;
  }else{
    root.innerHTML=`<div class="sheet ax ax-v2"><div class="box ax-basics">${window.TBI?TBI('clock','ax-doneic'):''}<h1>${esc(T.testT)}</h1><p class="lead">${esc(T.testD)}</p>
      <div class="row"><button type="button" class="btn btn-red ax-big" data-act="onbTest">${esc(T.testGo)}</button><button type="button" class="btn" data-act="onbLater">${esc(T.later)}</button></div></div></div>`;
  }
}
/* «Google арқылы кіру»: при регистрации нужны роль, язык и обе галочки (их сервер запомнит до возврата с Google) */
/* кнопка Google — только если на сервере заданы GOOGLE_CLIENT_ID и GOOGLE_CLIENT_SECRET (GET /api/auth/config).
   Флаг спрашиваем один раз и только на экранах для взрослых; пока ответа нет или запрос не удался — кнопки нет */
let googleOn=null,cfgBusy=false;
function loadConfig(){
  if(googleOn!==null||cfgBusy)return;cfgBusy=true;
  api('GET','/api/auth/config').then(r=>{googleOn=!!(r&&r.google===true);},()=>{googleOn=false;}).then(()=>{cfgBusy=false;if(googleOn)rerender();});
}
function googleBox(reg){
  if(googleOn!==true){loadConfig();return '';}
  const T=tx();
  return `<div class="ax-google"><p class="ax-or"><span>${esc(T.accOr)}</span></p>
    <button type="button" class="btn ax-big ax-gbtn" data-act="google" data-reg="${reg?1:0}">${GOOGLE_G}<span>${esc(T.accGoogle)}</span></button>
    <p class="note">${esc(T.accGoogleNote)}</p></div>`;
}
const GOOGLE_G='<svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.2l7.8 6C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.8c-.5-1.5-.8-3.1-.8-4.8s.3-3.3.8-4.8l-7.8-6C1 16.5 0 20.1 0 24s1 7.5 2.7 10.8l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.7l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg>';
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
    ${nameField(f.enick,'enick','axEN')}
    ${avatarPicker(f.eav,'eav')}
    <div class="row"><button type="submit" class="btn btn-red">${esc(T.save)}</button><button type="button" class="btn btn-sm" data-act="cancelEdit">${esc(T.cancel)}</button></div>
    ${guestN?`<button type="button" class="btn btn-sm" data-act="transfer" data-id="${esc(c.id)}">${esc(T.trBtn(guestN))}</button>`:''}
    <div class="ax-sep"></div><h3 style="font-size:1.05rem">${esc(T.grpLinkT)}</h3>
    ${c.group_id?`<p class="note">${esc(T.grpLinked)}</p><button type="button" class="btn btn-sm" data-act="unlink" data-id="${esc(c.id)}">${esc(T.grpUnlink)}</button>`
      :`<p class="note">${esc(T.grpLinkD)}</p><div class="ax-inline"><input name="gcode" class="ax-code-in" maxlength="10" autocomplete="off" autocapitalize="characters" placeholder="${esc(T.grpCode)}" value="${val('gcode')}" aria-label="${esc(T.grpCode)}"><button type="button" class="btn" data-act="link" data-id="${esc(c.id)}">${esc(T.grpLinkGo)}</button></div>`}
    <div class="ax-sep"></div><button type="button" class="btn btn-sm ax-danger" data-act="delKid" data-id="${esc(c.id)}">${esc(T.del)}</button></form>`;
}
/* поле «Аты / Имя» (nicks.js → TB_NAME); флажок согласия — пока взрослый его не подтвердил (/api/auth/me → name_consent) */
function nameField(v,name,id){return window.TB_NAME?TB_NAME.field({lang:app.lang(),name,value:v||'',id,consent:!(S.user&&S.user.name_consent)}):nickPicker(v,name);}
/* → текст ошибки или '' */
function nameErr(v){
  const N=window.TB_NAME;if(!N)return String(v||'').trim()?'':tx().err.INVALID_NICKNAME;
  const e=N.check(v);if(e)return N.text(app.lang(),e==='len'?'errLen':'errChars');
  if(!N.stock(v)&&!(S.user&&S.user.name_consent)&&!S.form.nameConsent)return N.text(app.lang(),'errConsent');
  return '';
}
const nameBody=(v,list,exceptId)=>{const N=window.TB_NAME,n=N?N.norm(v):String(v||'').trim();
  return {nickname:!N||N.stock(n)?nickFor(n,list,exceptId):n,...(S.form.nameConsent?{name_consent:true}:{})};};
function addKidForm(){
  const T=tx(),f=S.form;
  if(f.av==null)f.av=AVATARS[0];
  return `<form class="box ax-form" data-form="addKid" novalidate><h3>${esc(T.addKid)}</h3>${msgHTML('add')}
    ${nameField(f.nick,'nick','axNN')}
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
  const T=tx(),cur=S.user.role,nr=S.form.nrole;
  const roles=[['parent',T.roleParent],['teacher',T.roleTeacher],['self',T.roleSelf]].filter(([v])=>v!==cur);
  const rolePanel=S.roleOpen?`<form class="box ax-form ax-role" data-form="role" novalidate><h3 style="font-size:1.05rem">${esc(T.roleT)}</h3><p class="note">${esc(T.roleD)}</p>${msgHTML('role')}
    <div class="ax-seg" role="radiogroup" aria-label="${esc(T.roleT)}">${roles.map(([v,l])=>`<button type="button" role="radio" aria-checked="${nr===v}" class="ax-segb ${nr===v?'on':''}" data-act="seg" data-name="nrole" data-v="${v}">${esc(l)}</button>`).join('')}</div>
    <div class="row"><button type="submit" class="btn btn-red">${esc(T.save)}</button><button type="button" class="btn btn-sm" data-act="roleClose">${esc(T.cancel)}</button></div></form>`:'';
  /* привязка Google — только здесь, для вошедшего (при входе через Google с занятым email автопривязки нет) */
  if(googleOn!==true)loadConfig();
  const gl=googleOn!==true?'':S.user.google?`<p class="note">${esc(T.accGoogleOn)}</p>`:`<button type="button" class="btn ax-gbtn" data-act="googleLink">${GOOGLE_G}<span>${esc(T.accGoogleLink)}</span></button>`;
  return `<div class="box ax-acc"><h2 style="font-size:1.4rem">${esc(T.accountT)}</h2>${cur==='self'?`<p class="note">${esc(T.signedAs)}: ${esc(S.user.email)}</p>`:''}${msgHTML('gacc')}${gl}<div class="row">
    ${S.user&&S.user.has_password===false?'':`<button type="button" class="btn" data-act="toPass">${esc(T.chPass)}</button>`}${S.roleOpen?'':`<button type="button" class="btn" data-act="roleOpen">${esc(T.roleT)}</button>`}<button type="button" class="btn" data-act="logout">${esc(T.logout)}</button>
    <button type="button" class="btn btn-sm ax-danger" data-act="toDelete">${esc(T.delAcc)}</button></div>${rolePanel}</div>`;
}
/* --- «Менің прогресім» (роль «Өзім үшін»): уровень и график, слабые темы, решено и точность, история тестов --- */
function selfStats(){
  const tr=window.TBTrainer,d=S.selfData||{assessments:[],themes:[]};
  const hist=d.assessments.slice(0,20).reverse();
  const solved=S.ctx&&S.ctx.self?gameRecs(S.ctx).filter(r=>r.status==='solved'&&r.aul_id.slice(0,3)==='pz.').length:0;
  let n=0,clean=0;d.themes.forEach(t=>{n+=t.n|0;clean+=t.clean|0;});
  const last=hist.length?hist[hist.length-1]:null,lvl=!last?1:last.rating<1000?1:last.rating<1400?2:3;
  const known=new Set(tr?tr.themes():[]);
  const weak=[];
  d.themes.filter(t=>known.has(t.theme)&&t.n>=3&&t.clean/t.n<0.6).sort((a,b)=>a.clean/a.n-b.clean/b.n).forEach(t=>weak.push(t.theme));
  if(last)Object.keys(last.themes||{}).forEach(th=>{if(known.has(th)&&last.themes[th]===0&&!weak.includes(th))weak.push(th);});
  return {hist,solved,acc:n?Math.round(clean/n*100):null,weak:weak.slice(0,3),lvl,last};
}
function renderSelfCab(root){
  const T=tx(),u=S.user,tr=window.TBTrainer,ta=window.TBAssess,st=selfStats();
  if(!S.selfData&&S.ctx&&S.ctx.self&&!S.selfLoading){S.selfLoading=true;loadSelf().finally(()=>{S.selfLoading=false;});}
  const nm=String(u.name||'').trim().split(/\s+/)[0]||'';
  const chart=st.hist.length&&tr&&tr.levelChart?tr.levelChart(st.hist.slice(-8).map(h=>({r:h.rating}))):'';
  const delta=st.hist.length>1?st.last.rating-st.hist[st.hist.length-2].rating:null;
  const lvl=st.last?`<div class="pz-lvrow"><b class="pz-big">≈${st.last.rating}</b>${delta?`<span class="chip">${delta>0?'+':''}${delta}</span>`:''}</div>${chart}
      <div class="row"><button type="button" class="btn" data-act="meTest">${esc(ta&&ta.text?ta.text('again'):T.meNoTest)}</button></div>`
    :`<p class="lead">${esc(T.meNoTest)}</p><div class="row"><button type="button" class="btn btn-red" data-act="meTest">${esc(ta&&ta.text?ta.text('start'):T.meStart)}</button></div>`;
  const weak=st.weak.length?`<div class="ax-kids">${st.weak.map(th=>`<div class="ax-kid"><div class="ax-kidm"><b>${esc(tr.themeName(th))}</b></div><div class="ax-kida"><button type="button" class="btn btn-red" data-act="meTheme" data-th="${esc(th)}">${esc(T.meStart)}</button></div></div>`).join('')}</div>`
    :`<p class="note">${esc(T.meNoWeak)}</p>`;
  const hist=st.hist.length?`<ul class="ax-plans ax-mehist">${st.hist.slice().reverse().map(h=>`<li><b>${esc(fmtDate(h.created_at))}</b> · ≈${h.rating} · ${h.solved}/${h.total}</li>`).join('')}</ul>`
    :`<p class="note">${esc(ta&&ta.text?ta.text('histEmpty'):T.meNoTest)}</p>`;
  const tb=tr&&tr.bridge?tr.bridge():null,streak=tb&&tb.streak?tb.streak():0;
  const stat=(l,v)=>`<div class="ax-st"><span>${esc(l)}</span><b>${esc(v)}</b></div>`;
  const stats=`<div class="ax-stats">${stat(T.stLevel,st.last?'≈'+st.last.rating:'—')}${stat(T.stSolved,String(st.solved))}${stat(T.stAcc,st.acc==null?'—':st.acc+'%')}${stat(T.stStreak,T.stDays(streak))}</div>`;
  const themes=tr&&tr.themeStat?`<ul class="ax-thl">${tr.themes().map(th=>{const x=tr.themeStat(th);const pc=x.m?Math.round(Math.min(1,x.n/x.m)*100):0;
    return `<li><span class="ax-thn">${esc(tr.themeName(th))}</span><span class="ax-thb" role="img" aria-label="${x.n}/${x.m||'…'}"><i style="width:${pc}%"></i></span><span class="ax-thv">${x.n}/${x.m||'…'}</span></li>`;}).join('')}</ul>`:'';
  root.innerHTML=`<div class="sheet ax ax-me ax-v2">${topBar()}${msgHTML('top')}${subBar()}<div class="ax-meh"><span class="ax-meav" aria-hidden="true">${esc(String(u.name||u.email||'?').trim()[0].toUpperCase())}</span><div><h1>${esc(T.profT)}</h1><p class="lead" style="margin-top:4px">${esc(T.meHello(nm))}</p><p class="note">${esc(u.email)} · ${esc(T.meSync)}</p></div></div>
    ${stats}
    <div class="box ax-melvl"><h2>${esc(T.meLvl)}</h2>${lvl}</div>
    <div class="box"><h2>${esc(T.meWeak)}</h2>${weak}</div>
    <div class="box"><h2>${esc(T.themesT)}</h2>${themes}</div>
    <div class="box"><h2>${esc(T.meHist)}</h2>${hist}</div>
    ${settingsBox()}${redeemBox()}${accountBox()}</div>`;
}
/* v2: плашка подписки — за 3 дня до конца и после конца (мягкий переход на бесплатный уровень, данные сохраняются) */
function subBar(){
  const T=tx(),sb=S.user&&S.user.subscription;if(!sb)return '';
  const p=T.planN[sb.plan]||sb.plan,d=fmtDate(sb.ends_at);
  if(sb.status==='active'&&sb.remind)return `<div class="ax-subbar" role="status">${window.TBI?TBI('clock'):''}<span>${esc(T.subRemind(p,d))}</span><a class="btn btn-sm" href="/pricing">${esc(T.subPrices)}</a></div>`;
  if(sb.status==='expired')return `<div class="ax-subbar" role="status">${window.TBI?TBI('circle-help'):''}<span>${esc(T.subExpired(p,d))}</span><a class="btn btn-sm" href="/pricing">${esc(T.subRenew)}</a></div>`;
  return '';
}
/* v2: настройки в профиле — язык интерфейса и тема (по умолчанию светлая) */
function settingsBox(){
  const T=tx(),lg=app.lang()==='ru'?'ru':'kk',th=window.TBR&&TBR.theme?TBR.theme():'light';
  const seg=(act,list,cur)=>`<div class="ax-seg" role="radiogroup">${list.map(([v,l])=>`<button type="button" role="radio" aria-checked="${cur===v}" class="ax-segb ${cur===v?'on':''}" data-act="${act}" data-v="${v}">${esc(l)}</button>`).join('')}</div>`;
  return `<div class="box ax-set"><h2>${esc(T.settingsT)}</h2>
    <div class="ax-setr"><span>${esc(T.uiLang)}</span>${seg('uiLang',[['kk',T.langKz],['ru',T.langRu]],lg)}</div>
    <div class="ax-setr"><span>${esc(T.uiTheme)}</span>${seg('uiTheme',[['light',T.thLight],['dark',T.thDark]],th==='dark'?'dark':'light')}</div></div>`;
}
function renderCab(root){
  if(isSelf())return renderSelfCab(root);
  const T=tx(),u=S.user,teacher=u.role==='teacher';
  let body='';
  if(!teacher){
    if(!S.children.length&&!S.adding)S.adding=true;
    const guestN=app.guestRecords().length;
    body=`<div class="box"><h2 style="font-size:1.4rem">${esc(T.kids)}</h2><p class="note">${esc(T.kidsLead)}</p>
      ${S.children.length?`<div class="ax-kids">${S.children.map(childCard).join('')}</div>`:`<p class="lead">${esc(T.noKids)}</p>${guestN?`<p class="note">${esc(T.guestHas(guestN))}</p>`:''}`}
      ${S.children.length>=MAX_CHILDREN?`<p class="note">${esc(T.kidLimit)}</p>`:S.adding?addKidForm():`<button type="button" class="btn" data-act="addKid">+ ${esc(T.addKid)}</button>`}</div>
      ${S.groups.length?`<div class="box ax-myfam"><h2 style="font-size:1.4rem">${esc(T.accMyFamily)}</h2>${msgHTML('link')}<div class="ax-kids">${S.groups.map(g=>`<div class="ax-kid" data-gid="${esc(g.id)}"><div class="ax-kidm"><b>${esc(g.name)}</b><small>${esc(T.kidsN(g.children_count))}</small></div><div class="ax-kida"><button type="button" class="btn btn-red" data-act="openKeyGroup" data-id="${esc(g.id)}">${esc(T.open)}</button></div></div>`).join('')}</div></div>`:''}`;
  }else{
    body=`<div class="box ax-mygroups"><h2 style="font-size:1.4rem">${esc(T.accMyGroups)}</h2><p class="note">${esc(T.groupsLead)}</p>
      ${!S.groups.length&&S.groupsLoaded?`<p class="lead">${esc(T.noGroups)}</p>`:`<div class="ax-kids">${S.groups.map(g=>`<div class="ax-kid" data-gid="${esc(g.id)}"><div class="ax-kidm"><b>${esc(g.name)}</b><small>${esc(T.kidsN(g.children_count))}</small></div><div class="ax-kida"><button type="button" class="btn btn-red" data-act="openKeyGroup" data-id="${esc(g.id)}">${esc(T.open)}</button></div></div>`).join('')}</div>`}
      ${S.linking?`<form class="box ax-form ax-link" data-form="linkKey" novalidate><p class="note">${esc(T.accLinkLead)}</p>${msgHTML('link')}
        <label class="ax-f"><span>${esc(T.keyLabel)}</span><input name="lkey" placeholder="TAY-XXXX-XXXX-XXXX" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${val('lkey')}"></label>
        <div class="row"><button type="submit" class="btn btn-red">${esc(T.accLinkGo)}</button><button type="button" class="btn btn-sm" data-act="cancelLink">${esc(T.cancel)}</button></div></form>`
        :msgHTML('link')}
      ${S.groups.length>=MAX_GROUPS?'':`<form class="ax-inline" data-form="addGroup" novalidate><input name="gname" maxlength="40" autocomplete="off" placeholder="${esc(T.groupName)}" aria-label="${esc(T.groupName)}" value="${val('gname')}"><button type="submit" class="btn btn-red">${esc(T.addGroup)}</button></form>`}
      ${msgHTML('groups')}</div>`;
  }
  root.innerHTML=`<div class="sheet paper ax">${topBar()}${msgHTML('top')}${subBar()}<div><h1>${esc(teacher?T.cabTeaT:T.cabParT)}</h1><p class="note" style="margin-top:6px">${esc(T.signedAs)}: ${esc(u.email)}</p></div>
    ${body}${settingsBox()}${redeemBox()}${accountBox()}<p class="note">${esc(T.guestKept)}</p></div>`;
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
      ${nameField(f.nick,'nick','axNN')}${avatarPicker(f.av,'av')}
      <button type="submit" class="btn btn-red ax-big">${esc(T.add)}</button></form>
    <div class="box ax-form"><h3>${esc(T.rename)}</h3>${msgHTML('rename')}<form class="ax-inline" data-form="renameGroup" novalidate><input name="gname2" maxlength="40" autocomplete="off" aria-label="${esc(T.groupName)}" value="${esc(f.gname2==null?g.name:f.gname2)}"><button type="submit" class="btn">${esc(T.save)}</button></form>
      <div class="row"><button type="button" class="btn btn-sm" data-act="newCode">${esc(T.newCode)}</button><button type="button" class="btn btn-sm ax-danger" data-act="delGroup">${esc(T.del)}</button></div></div></div>`;
}
function editPanelGroup(c){
  const T=tx(),f=S.form;
  if(f.enick==null){f.enick=c.nickname;f.eav=c.avatar;}
  return `<form class="box ax-form ax-edit" data-form="editKid" data-id="${esc(c.id)}" novalidate>${msgHTML('kid')}
    ${nameField(f.enick,'enick','axEN')}${avatarPicker(f.eav,'eav')}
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
    <form class="box ax-form ax-warn" data-form="delete" novalidate><p class="lead"><b>${esc(isSelf()?T.delAccWarnS:teacher?T.delAccWarnT:T.delAccWarnP)}</b></p><p class="note">${esc(T.delAccKeep)}</p>${msgHTML('form')}
      ${S.user.has_password===false?'':passField('dpw',T.delAccPass,'axDel')}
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
  const T=tx();
  const back=`<div class="ax-top"><button type="button" class="btn btn-gold ax-big" data-act="exit">← ${esc(T.gateBack)}</button></div>`;
  if(S.screen==='gpick'&&S.grp){
    const kids=S.grp.children||[];
    root.innerHTML=`<div class="sheet paper ax">${back}<h1>${esc(T.gPickT)}</h1><p class="lead">${esc(T.gPickLead)}</p><p class="note">${esc(T.gLabel(S.grp.name))}</p>
      ${kids.length?`<div class="ax-tiles ax-tiles-l">${kids.map(k=>`<button type="button" class="ax-tile ${S.child&&S.child.id===k.id?'on':''}" data-act="gchild" data-id="${esc(k.id)}"><span class="ax-av">${app.avatar(k.avatar)}</span><b>${esc(k.nickname)}</b></button>`).join('')}</div>`:`<p class="lead">${esc(T.gEmpty)}</p>`}
      <div class="row"><button type="button" class="btn btn-sm" data-act="gleave">${esc(T.gLeave)}</button></div></div>`;
    return;
  }
  root.innerHTML=`<div class="sheet paper ax">${back}<h1>${esc(T.gT)}</h1>${S.gnote?`<p class="lead">${esc(S.gnote)}</p>`:`<p class="lead">${esc(T.gLead)}</p>`}
    <form class="box ax-form" data-form="gcode" novalidate>${msgHTML('form')}
      <label class="ax-f"><span>${esc(T.gCode)}</span><input name="gc" id="axGc" class="ax-code-in ax-code-big" maxlength="10" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${val('gc')}"></label>
      <button type="submit" class="btn btn-red ax-big">${esc(T.gGo)}</button></form></div>`;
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
/* «Аккаунтқа байланыстыру» из кабинета по ключу (space.js): ключ ждёт в sessionStorage, пока взрослый войдёт */
async function pendingLink(){
  let key=null;try{key=sessionStorage.getItem('tb-link-key');sessionStorage.removeItem('tb-link-key');}catch(e){}
  if(!key||!S.user)return;
  try{const r=await api('POST','/api/space/link',{key});await loadGroups().catch(()=>{});
    if(S.screen==='regdone'&&!isSelf()){S.regJust=false;S.screen='cab';}   /* регистрация из кабинета по ключу: сразу кабинет группы, «Аккаунт ашылды» не нужен */
    if(window.TBSpace&&TBSpace.linked)TBSpace.linked(r.group,key);}
  catch(e){setMsg(errText(e),true,'link');rerender();}
}
async function afterLogin(user){
  if(user.role==='self'&&!user.self_child_id){try{user=(await api('GET','/api/auth/me')).user||user;}catch(e){}}   /* «свой профиль» отдаёт только /api/auth/me */
  S.user=user;S.userKnown=true;LOCAL.set('tb-acct','1');S.form={};setMsg('');S.screen='cab';S.edit=null;S.adding=false;
  if(user.role==='parent'){try{await loadChildren();await loadGroups();}catch(e){}}
  else if(user.role==='teacher'){try{await loadGroups();}catch(e){}}
  S.cabReady=true;
  selfSync();
  pendingLink();
  loadAccess().catch(()=>{});
  if(S.ctx&&S.ctx.needLogin){S.ctx.needLogin=false;flush(S.ctx);}
  chrome();
}
/* роль «Өзім үшін»: включить «свой профиль»; другая роль — выключить, если он остался активным на устройстве */
function selfSync(){
  if(isSelf())startSelf();
  else{stopSelf();if(S.child&&S.child.self&&S.child.src!=='group'){deactivate();app.render();}}
}
async function loadGroups(){const r=await api('GET','/api/groups');S.groups=r.groups||[];S.groupsLoaded=true;}
function localCheck(f,fields){return fields.every(n=>String(f[n]==null?'':f[n]).trim());}

const FORMS={
  async linkKey(){
    const key=String(S.form.lkey||'').trim();
    if(!key){setMsg(tx().err.KEY_INVALID,true,'link');return;}
    await api('POST','/api/space/link',{key});
    S.linking=false;S.form={};await loadGroups();setMsg(tx().accLinkDone,false,'link');
  },
  async login(){
    const f=S.form;
    if(!localCheck(f,['email','password'])){setMsg(tx().err.LOCAL_CHECK,true);return;}
    const r=await api('POST','/api/auth/login',{email:String(f.email).trim(),password:String(f.password)});
    await afterLogin(r.user);
  },
  async consent(){
    const f=S.form;
    if(!f.adult||!f.consent){setMsg(tx().chkNeed,true);return;}
    const r=await api('POST','/api/auth/consent',{consent_version:CONSENT_VERSION,adult_confirmed:true});
    S.user=r.user;S.form={};S.screen='cab';
  },
  async register(){
    const f=S.form,T=tx();
    if(!localCheck(f,['email','password'])){setMsg(T.err.LOCAL_CHECK,true);return;}
    if(String(f.password).length<MIN_PASS){setMsg(T.err.WEAK_PASSWORD({min:MIN_PASS}),true);return;}
    if(!f.adult||!f.consent){setMsg(T.chkNeed,true);return;}
    const r=await api('POST','/api/auth/register',{email:String(f.email).trim(),password:String(f.password),role:f.role,lang:f.lang,consent_version:CONSENT_VERSION,adult_confirmed:true});
    S.regJust=true;await afterLogin(r.user);S.screen='regdone';
  },
  async addKid(){
    const f=S.form;
    const er=nameErr(f.nick);if(er){setMsg(er,true);return;}
    const first=!S.children.length;
    const r=await api('POST','/api/children',{...nameBody(f.nick,S.children),avatar:f.av||AVATARS[0]});
    if(f.nameConsent)S.user.name_consent=true;
    S.form={};setMsg('');S.adding=false;
    await loadChildren();
    const n=app.guestRecords().length;
    if(first&&n>0)offerTransfer(r.child,n);
  },
  async addKidGroup(){
    const f=S.form;
    const er=nameErr(f.nick);if(er){setMsg(er,true);return;}
    await api('POST','/api/children',{...nameBody(f.nick,S.gd.children||[]),avatar:f.av||AVATARS[0],group_id:S.gd.id});
    if(f.nameConsent)S.user.name_consent=true;
    S.form={};setMsg('');
    await openGroupQuiet();
  },
  async editKid(){
    const f=S.form,id=S.edit;
    const list=S.screen==='group'&&S.gd?S.gd.children:S.children,cur=(list.find(c=>c.id===id)||{}).nickname;
    const nn=window.TB_NAME?TB_NAME.norm(f.enick):String(f.enick||'').trim(),same=nn===cur||nn===String(cur||'').replace(/ \d+$/,'');
    const er=same?'':nameErr(nn);if(er){setMsg(er,true);return;}
    const r=await api('PUT','/api/children/'+encodeURIComponent(id),{...(same?{nickname:cur}:nameBody(nn,list,id)),avatar:f.eav});
    if(f.nameConsent)S.user.name_consent=true;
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
    const r=await api('POST','/api/groups',{name});
    S.form={};setMsg('');await loadGroups();
    if(r&&r.group&&window.TBSpace&&TBSpace.openAccountGroup)TBSpace.openAccountGroup(r.group.id);   /* P5: группа аккаунта — в новом кабинете, без ключа */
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
    const noPass=S.user&&S.user.has_password===false;   /* вход только через Google: пароля нет, подтверждение — сама кнопка */
    if(!noPass&&!String(f.dpw||'')){setMsg(tx().err.LOCAL_CHECK,true);return;}
    await api('DELETE','/api/auth/account',noPass?{confirm:true}:{password:String(f.dpw)});
    stopSelf();deactivate();clearLocalData();
    S.user=null;S.children=[];S.groups=[];S.access=null;S.cabReady=false;app.setAccess(null);S.form={};S.screen='login';setMsg(tx().accDeleted,false,'form');chrome();
  },
  async role(){
    const nr=S.form.nrole;if(!nr){setMsg(tx().err.INVALID_ROLE,true,'role');return;}
    await api('PUT','/api/auth/role',{role:nr});
    const me=await api('GET','/api/auth/me');
    S.user=me.user;S.roleOpen=false;S.form={};S.children=[];S.groups=[];S.groupsLoaded=false;S.selfData=null;
    if(S.user.role==='parent'){try{await loadChildren();await loadGroups();}catch(e){}}
    else if(S.user.role==='teacher'){try{await loadGroups();}catch(e){}}
    selfSync();chrome();app.render();
    S.screen='cab';setMsg(tx().roleOk,false,'top');
  },
  async gcode(){
    const code=normCode(S.form.gc);
    if(code.length!==6){setMsg(tx().gBad,true);return;}
    let r;
    try{r=await api('POST','/api/group/join',{code});}catch(e){setMsg(kidErr(e),true);return;}
    if(S.child)deactivate();
    S.grp={token:r.token,exp:Date.now()+(r.expires_in||14400)*1000,name:r.group&&r.group.name||'',children:(r.children||[]).map(c=>({id:c.id,nickname:c.nickname,avatar:c.avatar}))};
    saveGroup();armGroupTimer();
    S.form={};setMsg('');S.gnote='';S.screen='gpick';
    /* тот же ребёнок, что играл до окончания сеанса, продолжает сам */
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
  regRole(btn){S.form.role=btn.dataset.v;S.form.step=2;setMsg('');rerender();window.scrollTo({top:0});},
  regBack(){S.form.step=1;setMsg('');rerender();},
  regNext(){S.regJust=false;if(isSelf()){S.screen='onboard';S.onb='goal';}else S.screen='cab';rerender();window.scrollTo({top:0});},
  goal(btn){const g=btn.dataset.v;LOCAL.set('tb-goal:'+S.user.id,g);S.onb=g==='zero'?'basics':'test';rerender();},
  basicsGo(){leaveZone();if(window.TBTrainer){try{localStorage.setItem('tb-plan',JSON.stringify({themes:['mateIn1','hangingPiece','fork','pin','backRankMate'],t:Date.now(),src:'zero'}));}catch(e){}TBTrainer.open('mateIn1-1');}},
  onbTest(){leaveZone();if(window.TBAssess)TBAssess.open();},
  onbLater(){leaveZone();if(window.TBTrainer)TBTrainer.home();},
  nick(btn){S.form[btn.dataset.name]=btn.dataset.v;rerender();},
  uiLang(btn){app.setLang(btn.dataset.v==='ru'?'ru':'kz');},
  uiTheme(btn){if(window.TBR&&TBR.setTheme)TBR.setTheme(btn.dataset.v);rerender();},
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
      if(S.ctx&&S.ctx.self)await flushSelf();
      try{await api('POST','/api/auth/logout');}catch(e){}
      stopSelf();deactivate();clearLocalData();
      S.user=null;S.children=[];S.groups=[];S.access=null;S.cabReady=false;app.setAccess(null);S.form={};S.screen='login';setMsg(tx().loggedOut,false,'form');chrome();
    });
  },
  openGroup(btn){openGroup(btn.dataset.id);},
  openKeyGroup(btn){if(window.TBSpace&&TBSpace.openAccountGroup)TBSpace.openAccountGroup(btn.dataset.id);},
  roleOpen(){S.roleOpen=true;S.form={};setMsg('');rerender();},
  roleClose(){S.roleOpen=false;S.form={};setMsg('');rerender();},
  meTest(){leaveZone();if(window.TBAssess)TBAssess.open();},
  meTheme(btn){const lv=selfStats().lvl;leaveZone();if(window.TBTrainer)TBTrainer.open(btn.dataset.th+'-'+lv);},
  toLink(){S.linking=true;S.form={};setMsg('');rerender();},
  cancelLink(){S.linking=false;S.form={};setMsg('');rerender();},
  google(btn){
    const reg=btn.dataset.reg==='1',f=S.form,q=new URLSearchParams();
    if(reg){
      const fm=btn.closest('form');if(fm)fm.querySelectorAll('input[type=checkbox]').forEach(i=>{f[i.name]=i.checked;});
      if(!f.adult||!f.consent){S.scope='form';setMsg(tx().chkNeed,true,'form');rerender();return;}
      q.set('role',f.role||'parent');q.set('lang',f.lang||'kk');q.set('consent',CONSENT_VERSION);q.set('adult','1');
    }else q.set('lang',app.lang()==='ru'?'ru':'kk');
    if(reg){try{sessionStorage.setItem('tb-reg-role',f.role||'parent');sessionStorage.setItem('tb-reg-google','1');}catch(e){}}
    location.href='/api/auth/google/start?'+q.toString();
  },
  googleLink(){location.href='/api/auth/google/start?link=1';},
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
  gleave(){endGroup(false);app.go('home');}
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
  S.scope=({addKid:'add',addKidGroup:'add',editKid:'kid',redeem:'acc',addGroup:'groups',renameGroup:'rename',linkKey:'link',role:'role'})[fm.dataset.form]||'form';
  /* поля читаем напрямую: подсказки браузера и автозаполнение не всегда шлют input */
  fm.querySelectorAll('input[name]').forEach(i=>{if(i.type==='checkbox')S.form[i.name]=i.checked;else if(i.type!=='radio')S.form[i.name]=i.classList.contains('ax-code-in')?i.value.toUpperCase():i.value;});
  setMsg('');
  run(btn,fn);
}

/* ================= публичный интерфейс ================= */
function init(bridge){
  if(!REGISTRATION_ENABLED)return;
  app=bridge;
  rootEl=document.getElementById('app');
  rootEl.addEventListener('click',onClick);
  rootEl.addEventListener('input',onInput);
  rootEl.addEventListener('submit',onSubmit);
  rootEl.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.kid){if(d.open)S.openKids.add(d.dataset.kid);else S.openKids.delete(d.dataset.kid);}},true);
  const ab=$('#adultBtn'),wc=$('#whoChip');
  if(ab)ab.onclick=openAdult;
  if(wc)wc.onclick=openWho;
  /* продолжаем с того места, где остановились: сеанс группы в этой вкладке или выбранный ребёнок родителя */
  if(loadGroup()){
    armGroupTimer();
    const a=jget(SESS,'tb-gactive',null);
    const k=a&&S.grp.children.find(c=>c.id===a.id);
    if(k)activate(k,'group');
  }else{
    const a=jget(LOCAL,'tb-active',null);
    if(a&&a.id&&typeof a.nickname==='string'){activate(a,'parent');if(a.self)setSelfExtra(true);}
  }
  /* возврат с Google: #adult (вошли), #google-consent (нужны галочки при регистрации), #google-exists (email занят — входите паролем),
     #google-fail; привязка из профиля: #google-linked, #google-link-taken, #google-link-fail */
  const h=location.hash;
  const GL={'#google-linked':['accGoogleLinked',false],'#google-link-taken':['accGoogleLinkTaken',true],'#google-link-fail':['accGoogleLinkFail',true]};
  if(GL[h]){
    try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
    S.form={};LOCAL.set('tb-acct','1');S.screen='cab';setMsg(tx()[GL[h][0]],GL[h][1],'gacc');
    setTimeout(()=>app.go('adult'),0);
  }
  if(h==='#adult'||h==='#google-consent'||h==='#google-fail'||h==='#google-exists'){
    try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
    S.form={};
    if(h==='#adult'){LOCAL.set('tb-acct','1');S.screen='cab';try{if(sessionStorage.getItem('tb-reg-google')==='1')S.regJust=true;sessionStorage.removeItem('tb-reg-google');sessionStorage.removeItem('tb-reg-role');}catch(e){}}
    else if(h==='#google-consent'){let r=null;try{r=sessionStorage.getItem('tb-reg-role');sessionStorage.removeItem('tb-reg-role');}catch(e){}S.screen='register';if(r)S.form={role:r,step:2};setMsg(tx().chkNeed,true,'form');}
    else if(h==='#google-exists'){S.screen='login';setMsg(tx().accGoogleExists,true,'form');}
    else{S.screen='login';setMsg(tx().accGoogleFail,true,'form');}
    setTimeout(()=>app.go('adult'),0);
  }
  if(LOCAL.get('tb-acct')==='1'||S.child)loadUser(); /* гость не дёргает /api при загрузке страницы */
}
/* вход в аккаунт из «Мұғалімдерге» (родительская проверка там уже пройдена) */
function openAccount(){S.form={};setMsg('');S.screen=S.user?'cab':'login';app.go('adult');
  /* список групп мог измениться вне кабинета (привязка прежнего кабинета по ссылке /#key) — подтянуть заново */
  if(S.user&&S.user.role!=='self'){const was=JSON.stringify(S.groups||[]);   /* перерисовать, только если список изменился: не стирать то, что уже вводят */
    loadGroups().then(()=>{if(JSON.stringify(S.groups||[])!==was&&app.view()==='adult'&&S.screen==='cab')rerender();}).catch(()=>{});}}
/* v2: «Тегін бастау» / «Мен мұғаліммін» с лендинга: регистрация, шаг 1 (или сразу 2, если роль уже выбрана) */
function openRegister(role){
  if(S.user){openAccount();return;}
  S.form=role?{role,step:2}:{step:1};setMsg('');S.screen='register';app.go('adult');
}
/* «Жылдам» (hype.js): кто играет. Взрослый — сессия (сервер сам возьмёт «свой профиль»); выбран ребёнок родителя — kidlocal:
   ребёнок без серверной личности, в таблицы не попадает, запросы без cookie */
function hypeWho(){if(!S.user)return null;if(S.ctx&&!S.ctx.self)return {kind:'kidlocal'};return {kind:'adult',name:S.user.name||''};}
window.TBAuth={init,render,chrome,mountHome,entryVisible,openAccount,openRegister,hypeWho,user:()=>S.user||null,text:k=>tx()[k],onProd:ON_PROD,enabled:REGISTRATION_ENABLED,consentVersion:CONSENT_VERSION,AT};
})();
