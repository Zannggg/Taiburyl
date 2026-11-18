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
| `INVALID_NICKNAME`, `INVALID_AVATAR`, `INVALID_GROUP_NAME` | 400 | поля ребёнка/группы |
| `BAD_REQUEST` (`field`) | 400/413/415 | некорректное тело, id, прогресс |
| `UNAUTHORIZED` | 401 | нет входа |
| `BAD_CREDENTIALS` | 401 | неверный email или пароль |
| `WRONG_PASSWORD` | 403 | неверный текущий пароль (смена пароля, удаление) |
| `TEACHER_ONLY` | 403 | только для преподавателя |
| `BAD_ORIGIN` | 403 | запрос с чужого домена |
| `NOT_FOUND` | 404 | нет такого или чужой объект |
| `EMAIL_TAKEN` | 409 | email уже есть |
| `CHILD_LIMIT` (`max`), `GROUP_LIMIT` (`max`), `PROGRESS_LIMIT` (`max`) | 409 | превышены лимиты |
| `CODE_INVALID`, `CODE_USED` | 404/409 | код доступа |
| `GROUP_CODE_INVALID` | 404 | неверный код группы или семьи |
| `KEY_INVALID` | 401 | неверный ключ группы или семьи (10 ошибок за 10 минут с одного IP → `RATE_LIMITED`) |
| `GROUP_ONLY` | 403 | действие режима класса есть только у группы, не у семьи |
| `GROUP_TOKEN_INVALID` | 401 | токен группы неверен или истёк |
| `RATE_LIMITED` (`retry_after` секунд) | 429 | слишком часто |
| `INTERNAL` | 500 | сбой сервера |

## Взрослые
- `POST /api/auth/register` `{ email, password, role: "parent"|"teacher", lang: "kk"|"ru", consent_version, adult_confirmed: true }` → 201 `{ user }` + cookie (сразу вошли). Лимит: 10/час с IP, 3/час на email.
- `POST /api/auth/login` `{ email, password }` → `{ user }` + cookie. Лимит: 30/15 мин с IP, 10/15 мин на email.
- `POST /api/auth/logout` → `{ ok }`.
- `GET /api/auth/me` → `{ user: { id, email, role, lang, consent_version, created_at } }` или 401.
- `POST /api/auth/change-password` `{ current_password, new_password }` → `{ ok }`; остальные сессии закрываются.
- `DELETE /api/auth/account` `{ password }` → `{ ok }`; удаляет всё (дети, прогресс, группы, сессии).

## Дети
Поля ребёнка: `{ id, nickname (1–20), avatar, group_id, created_at, owned }`. Аватары: `tulpar, samuryk, burkit, at, tura, uazir, pil, patsha` (список — `AVATARS` в `functions/_lib/validate.js`). Других полей нет, лишние поля в запросе игнорируются.
- `GET /api/children` → `{ children }` — свои; у преподавателя ещё и дети его групп (`owned: false`).
- `POST /api/children` `{ nickname, avatar, group_id?, join_code? }` → 201 `{ child }`. Лимит 10 (родитель) / 40 (преподаватель).
- `GET|PUT|DELETE /api/children/:id` — менять и удалять может только владелец. В `PUT`: `nickname`, `avatar`, `group_id` (своя группа преподавателя или `null` — отвязать), `join_code` (родитель привязывает ребёнка к группе преподавателя по коду).

## Группы (только `teacher`)
- `GET /api/groups` → `{ groups: [{ id, name, join_code, children_count, created_at }] }`; `POST /api/groups` `{ name }` (до 40 символов, не больше 30 групп).
- `GET /api/groups/:id` → `{ group, children }`; `PUT` `{ name? , regenerate_code?: true }`; `DELETE` (дети отвязываются, не удаляются).

## Прогресс
Запись: `{ aul_id, task_id, status: "started"|"solved", stars: 0..3, tumar_id? }`; `aul_id`/`task_id`/`tumar_id` — до 64 знаков `A–Z a–z 0–9 _ . : -`.
- `GET /api/progress?child_id=…` → `{ items }`; без `child_id` — по всем видимым детям (в записи есть `child_id`).
- `PUT /api/progress` `{ child_id, items: [...до 500] }` → `{ ok, saved }`. Слияние: `solved` не откатывается, звёзды — максимум, `tumar_id` не затирается. Повтор безопасен — так же переносится гостевой прогресс при регистрации (создать ребёнка → одним `PUT` отправить всё из `localStorage`). До 2000 записей на ребёнка.

## Доступ (платные аулы)
- `POST /api/access/redeem` `{ code }` → `{ ok, plan, expires_at }` (`null` — бессрочно). Не более 10 попыток в час.
- `GET /api/access/me` → `{ full_access: bool, active: [{ plan, expires_at }] }` — для `AUL_LOCK`.

## Вход ребёнка в центре (без аккаунта)
- `POST /api/group/join` `{ code }` → `{ group: { name }, children: [{ id, nickname, avatar }], token, expires_in: 14400 }`. 60 попыток/10 мин с IP.
- `PUT /api/group/progress` с заголовком `Authorization: Bearer <token>`, тело как у `/api/progress` → `{ ok, saved }`; только дети этой группы. `GET /api/group/progress?child_id=…` — прочитать.
- Токен хранить в `sessionStorage` (не в `localStorage`). join-код — общий секрет класса: если он утёк, преподаватель меняет его (`regenerate_code`).

## Группы и семьи по ключу (без аккаунта, без персональных данных)
Хранятся только название (до 40 символов), прозвища детей, аватар, прогресс и служебные даты. Ключ взрослого: заголовок `X-Tb-Key: TAY-XXXX-XXXX-XXXX` (регистр, дефисы и пробелы не важны); в базе только `sha256("key:" + 12 знаков)`. Поля `plan` и `plan_expires_at` в таблице `groups` зарезервированы под подписку и пока не используются.
- `POST /api/space` `{ type: "group"|"family", name }` → 201 `{ space: { id, type, name, join_code, created_at }, key }`. Ключ показывается один раз. Не больше 3 в сутки с одного IP (`RATE_LIMITED`).
- `GET /api/space` (ключ) → `{ space, children: [{ id, nickname, avatar, created_at, last_seen_at, auls_done, class_stars }], class_auls: ["chess.rook", …], max_children }`. `auls_done` — число аулов с записью `chess.<урок>/lesson`; `class_auls` только у группы.
- `DELETE /api/space` (ключ) → `{ ok }`: удаляет группу/семью, детей, прогресс, звёзды, токены.
- `POST /api/space/children` `{ nickname (1–20), avatar }` → 201 `{ child }`; `PUT|DELETE /api/space/children/:id`. Лимиты: 40 детей в группе, 10 в семье (`CHILD_LIMIT`).
- Режим класса (только группа): `POST /api/space/class/star` `{ child_id, aul_id }` — звёздочка ребёнку; `POST /api/space/class/done` `{ aul_id }` → `{ ok, class_auls }` — аул пройден группой (повтор безопасен). `aul_id` вида `chess.<id урока>`.
- Вход ребёнка: `POST /api/group/join { code }` работает и для семьи; в ответе `group: { name, type }`, `class_auls`. Устройство хранит код в `localStorage` (`tb-dev`) до «Выйти» и сам получает новый токен (4 часа). `POST /api/group/seen { child_id }` (Bearer) отмечает «последний вход». «Где занимались» кабинет определяет по типу: группа — в центре, семья — дома.
- Автоудаление: группы и семьи по ключу без входа 60 дней (`groups.last_active_at`) удаляются при обращениях к серверу (`maybePurge`, при создании — всегда).
- `rate_limits`: ключ — `sha256(RATE_SALT + область + ":" + значение)`, сырого IP в базе нет; без секрета `RATE_SALT` хеш IPv4 теоретически подбирается перебором, поэтому секрет нужно задать (Cloudflare → Settings → Variables and Secrets). Запись живёт до конца окна (10 минут – сутки), просроченные удаляются при ближайших обращениях.
- Администрирование без wrangler: `node scripts/space_admin.js newkey|newcode|delete <код>` и `stats` печатают SQL для D1 Console (сам SQL — `adminSql` в `functions/_lib/db.js`).
