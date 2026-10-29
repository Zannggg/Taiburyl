# Деплой бэкенда (Cloudflare Pages Functions + D1) — пошагово

## Важно сначала: загрузка папки через дашборд больше не подходит

Папка `functions/` (наш API) **не компилируется** при загрузке папки/zip через дашборд Cloudflare («Direct Upload» перетаскиванием): там работают только статические файлы. Функции разворачиваются **только через Wrangler** (`wrangler pages deploy`) или через автодеплой из Git. Поэтому с этой ветки сайт деплоится командой из терминала. Проект в Cloudflare остаётся тот же — `wrangler pages deploy` обновляет существующий проект, созданный через дашборд, и домен не меняется.

> Эти сведения сверены по документации Cloudflare через поиск (прямой доступ к developers.cloudflare.com из среды разработки был закрыт). Перед боевым запуском стоит открыть страницы *Pages → Direct Upload* и *Pages → Functions → Pricing* и убедиться, что ничего не изменилось.

Статика (`index.html`, `app.js`, …) по-прежнему раздаётся бесплатно и без вызова функций: Wrangler генерирует `_routes.json`, по которому функции запускаются только на `/api/*`.

## 0. Что понадобится
- Аккаунт Cloudflare, где уже лежит проект Pages (в примерах он называется `taiburyl`; если у вас другое имя — подставьте своё).
- Node.js 20 или новее (`node -v`).

## 1. Установка Wrangler и вход
```sh
git checkout feature/auth-cloudflare
npm install            # поставит wrangler из package.json
npx wrangler login     # откроет браузер, нажмите «Allow»
npx wrangler whoami    # покажет ваш аккаунт
```

## 2. Создание базы D1 и привязка к проекту
```sh
npx wrangler d1 create taiburyl            # боевая база
npx wrangler d1 create taiburyl-preview    # отдельная база для превью
```
Каждая команда напечатает `database_id` (строка вида `a1b2c3d4-…`). Впишите их в `wrangler.toml`:
- `database_id` в блоке `[[d1_databases]]` — id базы `taiburyl`;
- `database_id` в блоке `[[env.preview.d1_databases]]` — id базы `taiburyl-preview`.

Привязка (binding) называется `DB` — это имя использует код, не меняйте. Так как привязка описана в `wrangler.toml`, настраивать её в дашборде не нужно (раздел *Settings → Bindings* станет только для чтения — это нормально).

Для превью стоит отдельная база, чтобы тестовые регистрации не попадали в боевые данные.

## 3. Применение миграций
```sh
npx wrangler d1 migrations apply taiburyl --remote            # боевая
npx wrangler d1 migrations apply taiburyl-preview --remote --env preview   # превью
```
Wrangler покажет список новых миграций и спросит подтверждение. Применённые повторно не выполняются. Локальная копия для разработки: `npm run migrate:local`.

Проверка: `npx wrangler d1 execute taiburyl --remote --command "SELECT name FROM sqlite_master WHERE type='table'"` — в списке будут `users`, `sessions`, `children`, `groups`, `progress`, `access_codes`, `rate_limits`, `group_tokens`.

## 4. Деплой: Preview и Production
Сначала соберите папку сайта, как раньше:
```sh
./deploy.sh
```
Затем:
```sh
# Preview (ветка не равна production-ветке): адрес вида https://feature-auth.taiburyl.pages.dev
npx wrangler pages deploy deploy --project-name taiburyl --branch feature-auth

# Production (production-ветка проекта, по умолчанию main): основной домен
npx wrangler pages deploy deploy --project-name taiburyl --branch main
```
Как это работает: Cloudflare считает деплой боевым, если имя ветки совпадает с *production branch* проекта (дашборд: *Workers & Pages → taiburyl → Settings → Branch control*; если там не `main` — используйте то имя). Любая другая ветка — Preview. Команду запускайте **из корня репозитория**: Wrangler подхватывает `functions/` и `wrangler.toml` из текущей папки, а папка `deploy` — это только статика.

Если Wrangler спросит про незакоммиченные изменения — это предупреждение, можно продолжать (`--commit-dirty=true`).

Проверка после деплоя:
```sh
curl -i https://taiburyl.pages.dev/api/auth/me      # ожидаем 401 и {"error":{"code":"UNAUTHORIZED"}}
```

### Лимит CPU и число итераций пароля
Хеширование пароля — самая тяжёлая часть. У бесплатного плана лимит **10 мс CPU на запрос**, у платного (Workers Paid, $5/мес) — до 30 с по умолчанию. PBKDF2-SHA256 на 100 000 итераций (максимум, который разрешает Workers) занимает около 13 мс, на 50 000 — около 7 мс (замер на обычной машине; на серверах Cloudflare цифры могут отличаться). Поэтому в `wrangler.toml` стоит `PBKDF2_ITERATIONS = "50000"` — безопасное для бесплатного плана значение. Если подключите платный план, поменяйте на `"100000"` и задеплойте: старые хеши сами обновятся при следующем входе пользователей. Если на бесплатном плане в логах появятся ошибки «exceeded CPU time limit» (код 1102) на `/api/auth/login` — уменьшите значение или перейдите на платный план.

## 5. Пачка кодов доступа (CSV)
```sh
node scripts/generate_codes.js --plan family_month --count 100 --remote
```
Планы: `family_month`, `family_lifetime`, `center_month`. Скрипт добавит коды в боевую базу и сохранит `codes_family_month_<дата>.csv` (колонки `code,plan`, код в виде `ABCD-EF23-GH45`). CSV откройте в таблице и раздавайте покупателям Kaspi.
- Если нужно сначала посмотреть, не трогая базу: добавьте `--no-apply` — создастся CSV и `.sql`, загрузить его можно командой `npx wrangler d1 execute taiburyl --remote --file codes_….sql`.
- CSV содержит рабочие коды: не коммитьте (файлы `*.csv` в `.gitignore`) и не публикуйте.
- Алфавит кодов без `0 O 1 I L`; при вводе регистр, пробелы и дефисы не важны.
- Срок доступа считается с момента активации: 30 дней для `*_month`, бессрочно для `family_lifetime`.

## 6. Сброс пароля пользователю вручную
Письма сайт не отправляет, поэтому пользователь пишет вам, а вы:
```sh
node scripts/reset_password.js user@example.com --remote
```
Скрипт напечатает временный пароль (один раз), запишет его хеш в базу и закроет все сессии пользователя. Передайте пароль безопасным способом и попросите сменить его в кабинете (`POST /api/auth/change-password`). Убедитесь, что пишет действительно владелец почты (например, ответом с этого же адреса).

## 7. Экспорт и бэкап
Полный экспорт всех таблиц в JSON:
```sh
node scripts/export.js --remote --out export-2026-10-29.json
```
Файл содержит email и хеши паролей — храните вне репозитория и в надёжном месте (права на файл выставляются 600).

Дополнительно у D1 есть штатный SQL-дамп и «Time Travel» (откат базы к любому моменту: 7 дней на бесплатном плане, 30 на платном):
```sh
npx wrangler d1 export taiburyl --remote --output backup.sql
npx wrangler d1 time-travel info taiburyl
```
Рекомендация: делайте экспорт раз в неделю и перед каждой миграцией. Как переносить данные на свой сервер — `docs/MIGRATION.md`.

## 8. Локальный запуск и тесты
```sh
npm test                                    # поднимает wrangler pages dev с локальной D1 и гоняет 22 теста
./deploy.sh && npm run dev                  # сайт + API на http://localhost:8788
```

## Частые проблемы
- **`/api/...` отдаёт 404 и страницу сайта** — задеплоили через дашборд без функций. Деплойте командой из шага 4.
- **`500 INTERNAL` на любом запросе** — не создана/не привязана база (`database_id` остался нулевым) или не применены миграции.
- **Нет входа на `http://` в браузере** — cookie помечена `Secure`; на `localhost` браузеры это допускают, на других http-адресах — нет.
