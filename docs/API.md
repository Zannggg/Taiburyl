# API (для фронта)

Все ответы — JSON. Запросы с телом — `Content-Type: application/json`. Ошибка всегда выглядит так:
```json
{ "error": { "code": "EMAIL_TAKEN", "field": "email" } }
```
Авторизация взрослых — cookie `tb_session` (HttpOnly, ставится сервером; фронту её читать не нужно). Запросы с фронта на тот же домен: `fetch('/api/…', { credentials: 'same-origin' })`.

## Коды ошибок (для текстов на казахском и русском)
| Код | HTTP | Когда |
|---|---|---|
| `INVALID_EMAIL`, `WEAK_PASSWORD` (`min`), `PASSWORD_TOO_LONG` (`max`), `INVALID_ROLE`, `INVALID_LANG`, `CONSENT_REQUIRED`, `ADULT_REQUIRED` | 400 | проверка полей регистрации (`field` — какое поле) |
| `INVALID_NICKNAME`, `INVALID_AVATAR`, `INVALID_GROUP_NAME` | 400 | поля ребёнка/группы; v2: ник не из списка `NICKS` (см. «Дети») |
| `INVALID_PLAN`, `INVALID_DATE`, `INVALID_AMOUNT` | 400 | v2, админка: тариф, дата «до», сумма подписки |
| `BAD_REQUEST` (`field`) | 400/413/415 | некорректное тело, id, прогресс |
| `UNAUTHORIZED` | 401 | нет входа |
| `BAD_CREDENTIALS` | 401 | неверный email или пароль |
| `WRONG_PASSWORD` | 403 | неверный текущий пароль (смена пароля, удаление) |
| `TEACHER_ONLY` | 403 | только для преподавателя |
| `PARENT_ONLY` | 403 | только родителю (роль «для себя» не добавляет детей) |
| `ROLE_HAS_GROUPS` | 409 | смена роли учителя, пока у него есть группы |
| `NOT_AVAILABLE` | 503 | роль «для себя» до миграции 0007; подписки и админка до миграции 0008 |
| `BAD_ORIGIN` | 403 | запрос с чужого домена |
| `NOT_FOUND` | 404 | нет такого или чужой объект |
| `EMAIL_TAKEN` | 409 | email уже есть |
| `CHILD_LIMIT` (`max`), `GROUP_LIMIT` (`max`), `PROGRESS_LIMIT` (`max`) | 409 | превышены лимиты |
| `CODE_INVALID`, `CODE_USED` | 404/409 | код доступа |
| `GROUP_CODE_INVALID` | 404 | неверный код группы или семьи |
| `KEY_INVALID` | 404 | неверный ключ группы/семьи (после 10 неудач с одного IP за 15 мин блокируется и верный) |
| `HW_LIMIT` (`max`) | 409 | больше 5 текущих домашних заданий в группе |
| `CREATE_LIMIT` | 429 | больше 3 новых групп/семей в сутки с одного IP |
| `GROUP_ONLY` | 403 | режим класса — только для группы, не для семьи |
| `GROUP_TOKEN_INVALID` | 401 | токен группы неверен или истёк |
| `RATE_LIMITED` (`retry_after` секунд) | 429 | слишком часто |
| `INTERNAL` | 500 | сбой сервера |

## Взрослые
- `POST /api/auth/register` `{ email, password, role: "parent"|"teacher"|"self", lang: "kk"|"ru", consent_version, adult_confirmed: true }` → 201 `{ user }` + cookie (сразу вошли). Лимит: 10/час с IP, 3/час на email.
- `POST /api/auth/login` `{ email, password }` → `{ user }` + cookie. Лимит: 30/15 мин с IP, 10/15 мин на email.
- `POST /api/auth/logout` → `{ ok }`.
- `GET /api/auth/me` → `{ user: { id, email, role, lang, consent_version, created_at, name, google, has_password, self_child_id?, subscription, access } }` или 401. v2: `subscription` — `null` или `{ plan, status: "active"|"expired", ends_at, days_left, remind }` (`remind: true` за ≤ 3 дня до конца — плашка в кабинете; `expired` — тариф кончился не больше 30 дней назад, мягкий переход); `access` — `{ paywall, plan, features: [...], limits }` из `plans.json` (пока `PAYWALL_ENABLED` ≠ `true` — все фичи, `limits: null`). `self_child_id` — «свой профиль» роли «для себя» (после 0007).
- `PUT /api/auth/role` `{ role: "parent"|"teacher"|"self" }` → `{ user }`. Прогресс «своего профиля» не удаляется: при возврате к «для себя» он на месте. Учитель с группами — 409 `ROLE_HAS_GROUPS`.
- `POST /api/auth/change-password` `{ current_password, new_password }` → `{ ok }`; остальные сессии закрываются.
- `DELETE /api/auth/account` `{ password }` → `{ ok }`; удаляет всё (дети, прогресс, группы, сессии).

## Роль «для себя» (миграция 0007)
В базе: `users.role = 'parent'`, `users.self_learner = 1`; API показывает `role: "self"`. У аккаунта один скрытый «свой профиль» — запись `children` с `is_self = 1` (в списках детей и лимите не видна). Прогресс задач и дебютов — обычный `PUT/GET /api/progress` с `child_id = self_child_id`; дни серии — записи `aul_id = st.days`, `task_id = d<номер дня UTC>`.
- `GET /api/self` → `{ child_id, assessments: [{ rating, solved, total, themes, created_at }] (до 20, новые первыми), themes: [{ theme, n, clean }] }`.
- `POST /api/self/assessment` `{ rating, solved, total, themes }` → `{ ok }` — отчёт теста «Талдау».
- `POST /api/self/attempt` `{ items: [{ puzzle_id, theme, level, solved, errors, hints }] }` → `{ ok }` — итоги задач для слабых тем.
- До миграции 0007 эти запросы и регистрация с `role: "self"` отвечают 503 `NOT_AVAILABLE`; родители и учителя работают как раньше.

## Дети
Поля ребёнка: `{ id, nickname (1–20), avatar, group_id, created_at, owned }`. **v2: ник — только из списка `NICKS` (`functions/_lib/validate.js`, тот же список — `nicks.js` на сайте), при повторе в семье или группе — с номером 2–99 («Барыс 2»); прежние ники детей не ломаются, пока их не меняют. Повтор `POST` с тем же ником у того же владельца (или в той же группе) в течение 20 секунд возвращает уже созданного ребёнка (двойное нажатие не создаёт второго).** Аватары: `tulpar, samuryk, burkit, at, tura, uazir, pil, patsha` (список — `AVATARS` в `functions/_lib/validate.js`). Других полей нет, лишние поля в запросе игнорируются.
- `GET /api/children` → `{ children }` — свои; у преподавателя ещё и дети его групп (`owned: false`).
- `POST /api/children` `{ nickname, avatar, group_id?, join_code? }` → 201 `{ child }`. Лимит 10 (родитель) / 40 (преподаватель).
- `GET|PUT|DELETE /api/children/:id` — менять и удалять может только владелец. В `PUT`: `nickname`, `avatar`, `group_id` (своя группа преподавателя или `null` — отвязать), `join_code` (родитель привязывает ребёнка к группе преподавателя по коду).

## Группы (только `teacher`)
- `GET /api/groups` → `{ groups: [{ id, name, join_code, children_count, created_at }] }`; `POST /api/groups` `{ name }` (до 40 символов, не больше 30 групп).
- `GET /api/groups/:id` → `{ group, children }`; `PUT` `{ name? , regenerate_code?: true }`; `DELETE` (дети отвязываются, не удаляются).

## Прогресс
Запись: `{ aul_id, task_id, status: "started"|"solved", stars: 0..3, tumar_id? }`; `aul_id`/`task_id`/`tumar_id` — до 64 знаков `A–Z a–z 0–9 _ . : -`.
- `GET /api/progress?child_id=…` → `{ items }`; без `child_id` — по всем видимым детям (в записи есть `child_id`).
- `PUT /api/progress` `{ child_id, items: [...до 500] }` → `{ ok, saved }`. Слияние: `solved` не откатывается, звёзды — максимум, `tumar_id` не затирается. Повтор безопасен — так же переносится гостевой прогресс при регистрации (создать ребёнка → одним `PUT` отправить всё из `localStorage`). До 6000 записей на ребёнка. Тренажёр задач пишет сюда же: `aul_id = pz.<тема>-<уровень>` (например `pz.fork-1`), `task_id` — id задачи Lichess, `stars` 1–3.

## Доступ (платные аулы)
- `POST /api/access/redeem` `{ code }` → `{ ok, plan, expires_at }` (`null` — бессрочно). Не более 10 попыток в час.
- `GET /api/access/me` → `{ full_access: bool, active: [{ plan, expires_at }] }` — для `AUL_LOCK`.

## Вход ребёнка в центре (без аккаунта)
- `POST /api/group/join` `{ code }` → `{ group: { name }, children: [{ id, nickname, avatar }], token, expires_in: 14400 }`. 60 попыток/10 мин с IP.
- `PUT /api/group/progress` с заголовком `Authorization: Bearer <token>`, тело как у `/api/progress` → `{ ok, saved }`; только дети этой группы. `GET /api/group/progress?child_id=…` — прочитать.
- Токен хранить в `sessionStorage` (не в `localStorage`). join-код — общий секрет класса: если он утёк, преподаватель меняет его (`regenerate_code`).

## Группы и семьи по ключу (без аккаунта, без персональных данных)
Работают на всех адресах, включая production. Регистрация по email выключена флагом (`REGISTRATION_OVERRIDE` в `auth.js`), этот набор от неё не зависит. Хранится: название, прозвища и аватары детей, прогресс, служебные даты. Заголовок взрослого: `X-Space-Key: TAY-XXXX-XXXX-XXXX` (в базе только sha256). Неактивные 60 дней группы и семьи удаляются автоматически.
- `POST /api/space` → **410 `GONE`**: новые кабинеты по ключу не создаются (группы и семьи — только в аккаунте). Прежние работают: вход по ключу (прямая ссылка `/#key`), дети, задания, «Привязать к аккаунту» (`POST /api/space/link`), пока не удалятся сами после 60 дней без активности. `GET /api/space` отдаёт и `name_consent` — подтверждено ли согласие на имена детей.
- `GET /api/space` → `{ space, children: [{ id, nickname, avatar, auls_done, stars, last_seen_at, }], class_auls: ["chess.board", …], max_children }`; `PUT { name }`; `DELETE` — удаляет группу/семью, детей, прогресс.
- `POST /api/space/code` → `{ join_code }` — новый код для детей, старый перестаёт работать.
- `POST /api/space/children` `{ nickname (1–20: имя или ник из списка), avatar, name_consent? }` (имя ребёнка — см. «Имя ребёнка» ниже) (40 в группе, 10 в семье → `CHILD_LIMIT`); `PUT|DELETE /api/space/children/:id`.
- Режим класса (только `group`): `POST /api/space/class/star` `{ child_id, aul_id }` — звёздочка ребёнку; `POST /api/space/class/done` `{ aul_id }` → `{ class_auls }` — аул пройден группой (у детей группы он открыт).
- Вход устройства: `POST /api/group/join` `{ code }` → `{ group: { name, type }, children, class_auls, token, expires_in }`. Токен группы/семьи по ключу действует 90 дней (старые группы учителей с аккаунтом — 4 часа). Заголовок `Authorization: Bearer <token>`:
  `GET /api/group/me` → `{ group, children, class_auls }`; `DELETE /api/group/me` — выход; `POST /api/group/pick` `{ child_id }` — ребёнок выбран (последний вход); `PUT|GET /api/group/progress` — как раньше (обновляют последний вход и активность).
- Трек группы (миграция 0004): `PUT /api/space` `{ name?, track? }` (трек — только группа, иначе `GROUP_ONLY`). `space.track` есть в ответах кабинета, `group.track` — в `/api/group/join` и `/api/group/me`.
- Домашние задания (группа с треком `puzzles`): `POST /api/space/homework` `{ theme, level: 1|2|3, puzzle_ids: [5, 10 или 15 id из puzzles/<тема>-<уровень>.json], due_at }` → 201 `{ homework }`; не больше 5 текущих (`HW_LIMIT`, 409); `DELETE /api/space/homework/:id`. В `GET /api/space` у такой группы есть `homework: [{ id, theme, level, puzzle_ids, due_at, created_at, stats: [{ child_id, solved, errors, hints, touched }] }]` и `themes: [{ theme, n, clean }]` (точность по теме = `clean / n`: задачи, решённые без ошибок, из всех, над которыми работали). Устройство получает `homework` (текущие и прошедшие не дольше 7 дней) в `/api/group/join` и `/api/group/me`.
- Попытки задач: `POST /api/group/attempt` (Bearer-токен устройства) `{ child_id, items: [{ puzzle_id, theme, level, solved: bool, errors 0–99, hints 0–99 }] }` (до 50 за раз, до 4000 строк на ребёнка). До первого решения ошибки и подсказки копятся, после решения строка не меняется. Темы — `PUZZLE_THEMES` в `functions/_lib/space.js`.
- Схема: `groups` (type, teacher_id необязателен, key_hash, join_code, plan, plan_expires_at — задел под подписку, last_active_at), `children` (owner_id необязателен, last_seen_at; столбец `last_place` и `group_tokens.place` в схеме остались, но не используются), `class_aul`, `class_stars` — `migrations/0003_spaces.sql` (копия без комментариев для D1 Console: `migrations/console/0003_spaces.sql`). Сначала на `taiburyl-preview`, потом на `taiburyl`.
- Админ-скрипты без Wrangler (печатают SQL для D1 Console): `node scripts/space_admin.js new-key|new-code|delete|stats|find`.
- `rate_limits`: ключ — sha256 от «область:значение» (IP, id токена); секрет `RATE_SALT` (задан в Production и Preview) подмешивается в хеш. Строки живут до конца окна лимита (от 10 минут до суток) и удаляются при очередной чистке.

## GET /api/auth/config
Что включено на окружении. Ответ: `{ "google": true|false }` — `true`, если заданы `GOOGLE_CLIENT_ID` и `GOOGLE_CLIENT_SECRET`. Без авторизации, `cache-control: no-store`. Сайт спрашивает только на экранах для взрослых; без `google: true` кнопку «Google арқылы кіру» не показывает.

### Повторное согласие
- `POST /api/auth/consent` `{ consent_version, adult_confirmed: true }` → `{ user }` — обновляет `consent_version` и `consent_at` вошедшего взрослого. 401 без входа, 400 `CONSENT_REQUIRED` / `ADULT_REQUIRED`.

### Вход через Google
- `GET /api/auth/google/start` (`role`, `lang`, `consent`, `adult=1` — для регистрации) → 302 на Google; возврат `GET /api/auth/google/callback` → 302 на сайт с хешем:
  `#adult` (вошли), `#google-consent` (нужны галочки), `#google-exists` (email уже занят аккаунтом без этого Google — **автоматически не привязываем**, нужно войти паролем и привязать в профиле), `#google-fail`.
- `GET /api/auth/google/start?link=1` — привязать Google к аккаунту, в который уже вошли (кнопка в профиле). Возврат: `#google-linked`, `#google-link-taken` (этот Google уже у другого аккаунта), `#google-link-fail` (нет входа или сессия сменилась). Email в Google может отличаться от email аккаунта; дальше вход идёт по постоянному id Google (`sub`).


## v2: тарифы, подписки и админка (миграция 0008)
Конфиг тарифов, цен, лимитов и фич — `plans.json` (читают сайт и `functions/_lib/subs.js`). Включение тарифа — только через `activateSubscription()` в `functions/_lib/subs.js` (сейчас её вызывает админка, позже — webhook платёжного сервиса). Храним только тариф, даты, сумму, комментарий и кто включил (email админа).
Переменные окружения: `ADMIN_USER_IDS` (id аккаунтов администраторов через запятую; `ADMIN_EMAILS` и `KASPI_PHONE` больше не читаются), `PAYWALL_ENABLED` (`true` — включить ограничения; по умолчанию выключено).

- `GET /api/pay-info` → `{ enabled: false }` — онлайн-оплаты пока нет; номер для перевода не отдаётся. Тариф включает администратор вручную (`/admin`).
- Все `/api/admin/*` — только вошедшим взрослым, чей **id аккаунта** есть в `ADMIN_USER_IDS` (email прав не даёт); остальным **404** `NOT_FOUND` (админку не раскрываем).
- `GET /api/admin/me` → `{ admin: { email }, paywall, subs_ready }` (`subs_ready: false` — миграция 0008 не применена).
- `GET /api/admin/accounts?email=<начало email, ≥3 символов>` → `{ accounts: [{ id, email, role, created_at, subscriptions: [...] }] }` (до 20).
- `POST /api/admin/subscriptions` `{ account_id, plan: "personal"|"family"|"coach", ends_at: "YYYY-MM-DD" (конец дня по Алматы), amount_kzt, note? (до 300) }` → 201 `{ subscription }`. Начало — сейчас. Несколько записей у аккаунта = продления; действует запись с самым поздним концом.
- `GET /api/admin/subscriptions` → `{ active: [...], expiring: [...] (конец в ближайшие 7 дней), founder: { used, limit, price_kzt } }`.
- `DELETE /api/admin/subscriptions/:id` → `{ ok }` — отмена ошибочной записи (`status = 'cancelled'`, запись остаётся).
- `GET /api/admin/stats` → `{ generated_at, timezone, registrations: { today|d7|d30: { self, parent, teacher, total }, by_day: [{ date, self, parent, teacher, total }] (30 дней) }, active_users: { today, d7 }, puzzles_solved: { today, d7, d30 }, tests_taken: { today, d7, d30 }, teacher_groups: { active7, total }, homework: { d7, d30, total }, subscriptions: { active, expiring7, month_kzt } | null, sources }` (`sources` — см. «Учёт рекламы»). Сутки и месяц — по Алматы (UTC+5). «Активные» — дети групп и аккаунты, решившие ≥ 1 задачу (гости без регистрации в базе не видны).
- Удаление аккаунта удаляет и его подписки (`ON DELETE CASCADE`).

## Учёт рекламы `?src=` (миграция 0009, необязательна)
- `GET /?src=<метка>` (`functions/index.js`): метка — латиница, цифры, дефис, 1–32 символа. С верной меткой вместо приложения отдаётся `screen.html` (одна задача «мат в 1 ход», адрес не меняется); без метки или с неверной — обычный сайт.
- `POST /api/src` `{ src, ev: 'open' | 'solve' }` → `{ ok: true, counted }`. Без входа, без cookie, IP не сохраняется. Хранится только `src_stats(day, src, opens, solves)` — сутки по Алматы и метка (в нижнем регистре). Новых меток за сутки — не больше 200 (`SRC_DAY_CAP`), дальше `counted: false`; уже заведённые считаются всегда. Ошибки: 400 `BAD_REQUEST` (`field: 'src' | 'ev'`), 415 без JSON, 403 чужой Origin.
- Если миграцию 0009 не применили, `/api/src` сам создаёт таблицу тем же SQL (`SRC_TABLE_SQL` в `functions/_lib/db.js`), а статистика до первого учёта отдаёт пусто.
- `GET /api/admin/stats` → `sources: { totals: [{ src, today|d7|d30: { opens, solves } }] (по убыванию открытий за 30 дней), by_day: [{ date, src, opens, solves }] (30 дней) }`.

## Жылдам, рейтинг, задача дня, таблицы, челленджи (миграция 0010)
Без миграции все `/api/hype/*` и `/api/admin/events*` отвечают 503 `NOT_AVAILABLE` (фронт работает локально). Игрок: взрослый по сессии («свой профиль»), ребёнок группы — `Authorization: Bearer <токен устройства>` + `child_id`, гость — только `device` (случайная строка 16–64 символа; сервер хранит `sha256(RATE_SALT + 'dev:' + device)`).
- `POST /api/hype/rush/start` `{ mode: 3|5, device, event?, child_id? }` → `{ run_id, ids, sec, started_at, best }`. Ошибки: `EVENT_CLOSED`, `EVENT_JOIN_FIRST`, 429 `RATE_LIMITED`.
- `POST /api/hype/rush/finish` `{ run_id, device, results: [0|1…] }` → `{ score, solved, errors, best, record, rank }`. Ошибки: `RUN_EXPIRED` (позже mode+15 с), `TOO_FAST` (< 1,2 с на задачу), `BAD_REQUEST` (не префикс выданных задач, > 3 ошибок, повтор).
- `GET /api/hype/board?scope=week|group&mode=3|5` → `{ rows: [{ rank, nick, score, me }] }` (неделя — только взрослые с ником; `id` — только админу). `scope=group` — только участникам группы/семьи.
- `GET|PUT /api/hype/me` — статистика (рейтинг, серия, цель, рекорды), `nick`, `lb_hidden` (только взрослый: `ADULT_ONLY`; `INVALID_NICK`, `BAD_NICK`, 409 `NICK_TAKEN`); без ника — `suggest`.
- `GET /api/hype/daily` → `{ day, id, n, solved_pct }`; `POST` `{ device, solved, ms }` → `{ n, solved_pct, faster_pct, solved }` (первый ответ дня остаётся).
- `POST /api/hype/share` `{ how: 'button'|'share'|'download'|'copy' }` — счётчики по дням (`metric_days`), без id.
- `GET /api/hype/event/<slug>` (заголовок `X-Device`) → `{ event: {…, state: soon|live|over}, board, counts, me, admin, suggest }`; `POST` `{ device, nick, adult: true }` — вступить (`ADULT_REQUIRED`, `BAD_NICK`, 409 `NICK_TAKEN`, `EVENT_CLOSED`).
- Админ: `GET|POST /api/admin/events` (`{ slug, title, starts, ends: 'YYYY-MM-DDTHH:MM' Алматы, mode }`, 409 `SLUG_TAKEN`), `GET|PUT|DELETE /api/admin/events/<id>`, `POST /api/admin/hide` `{ kind: 'event'|'week', id, hidden }`. `GET /api/admin/stats` → `hype: { today|d7|d30: { games, avg, players, events }, retention: { d1, d7: { cohort, returned, pct } }, shares: { clicks, opens } }`.
- `GET /c/<slug>` → 302 `/?c=<slug>`; `?screen=1` — экран челленджа.

## Имя ребёнка (политика v7, миграция 0011)

- Поле `nickname` у `POST/PUT /api/children[/:id]` и `POST/PUT /api/space/children[/:id]`: ник из списка (`Барыс`, `Барыс 7`) или имя — 1–20 символов, буквы (кириллица, казахские, латиница), пробел, точка, дефис (`Әли Б.`). Иначе `INVALID_NAME`; нецензурное — `BAD_NAME`.
- Для имени (не ника) нужно согласие родителя / законного представителя: один раз на аккаунт (у прежнего кабинета по ключу — на кабинет). Без него — 400 `NAME_CONSENT_REQUIRED`; с `name_consent: true` сервер записывает в `name_consents` кто (аккаунт или кабинет), версию политики и время. `GET /api/auth/me` → `user.name_consent`.
- Имя видно только в кабинете взрослого, в списке детей группы (`/api/group/join`, `/api/group/me`), в режиме класса и в таблице группы. В таблице недели, челлендже `/c/*` (и `?screen=1`) и карточке «Бөлісу» детей нет вообще (`tests/names.test.js`).
- Удаление ребёнка, группы, кабинета или аккаунта удаляет имя; удаление аккаунта или кабинета — и согласие.
- До миграции 0011 принимаются только ники из списка (`INVALID_NICKNAME`).
