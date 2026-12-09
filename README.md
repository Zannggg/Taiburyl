# Тайбурыл · Taiburyl

**[taiburyl.com](https://taiburyl.com)** — шахматы на казахском и русском: сказочный путь для детей 5–9 лет с задачами Алдара Көсе по математике и логике, «Жылдам» для всех, кабинеты для школ.

| | |
|---|---|
| ![Карта для детей](docs/v2-screenshots/kids-kk-1280.png) | ![Задача](docs/v2-screenshots/task-kk-1280.png) |
| ![Кабинет учителя](docs/v2-screenshots/teacher-ru-1280.png) | ![Тарифы](docs/v2-screenshots/landing-prices-kk-1280.png) |

<p align="center">
  <img src="docs/v2-screenshots/kz-390-onb-goal.png" width="200" alt="Телефон: выбор цели">
  <img src="docs/v2-screenshots/dark-task-kk-390.png" width="200" alt="Телефон: задача, тёмная тема">
  <img src="docs/v2-screenshots/kids-ru-390.png" width="200" alt="Телефон: карта">
</p>

---

## Қазақша

**Тайбурыл** — 5–9 жастағы балаларға шахматты қазақ ертегілері арқылы үйрететін платформа: Тайбурыл тұлпарымен бірге дала картасы бойынша саяхат, ертегі-сабақтар, тұмарлар. Ойнай алатындарға — Lichess базасындағы есептер, дебюттер, деңгей тесті және Stockfish-пен талдау. **«Жылдам»** — 3 немесе 5 минуттық есеп жарысы: комбо, рейтинг, күн сайынғы серия, күн есебі, апта мен топ кестелері. **Челлендж** — сынып не іс-шара үшін ортақ жарыс сілтемесі (`/c/…`), үлкен экранға арналған кесте мен QR-кодпен. Мұғалімдерге — топтар, үй тапсырмасы, сынып режимі; ата-аналарға — отбасы кабинеті.

## Русский

**Тайбурыл** — платформа, которая учит детей 5–9 лет шахматам через казахские сказки: путешествие по карте степи вместе с конём Тайбурылом, уроки-сказки, тумары. Для тех, кто уже играет, — задачи из базы Lichess, дебюты, тест уровня и анализ партий Stockfish. **«Жылдам»** — гонка задач на 3 или 5 минут: комбо, рейтинг, ежедневная серия, задача дня, таблицы недели и группы. **Челлендж** — общее соревнование по ссылке (`/c/…`) для класса или мероприятия, с таблицей и QR-кодом для большого экрана. Для учителей — группы, домашние задания, режим класса; для родителей — семейный кабинет.

## English

**Taiburyl** teaches chess to children aged 5–9 through Kazakh folk tales: a journey across a steppe map with the horse Taiburyl, story lessons and collectible amulets. Players get puzzles from the Lichess database, openings, a level test and Stockfish analysis. **Zhyldam** ("fast") is a 3- or 5-minute puzzle rush with combos, a rating, daily streaks, a puzzle of the day and weekly/group leaderboards. **Challenges** are shared competitions behind a link (`/c/…`) for a class or an event, with a big-screen leaderboard and QR code. Teachers get groups, homework and a classroom mode; parents get a family dashboard. Interface in Kazakh and Russian.

---

## Стек · Stack

- **Фронтенд:** ванильный JavaScript, HTML, CSS — без фреймворков и сборщика; PWA-манифест, тёмная тема, вёрстка под телефон и компьютер.
- **Хостинг:** Cloudflare Pages (статика) + **Pages Functions** (API на Workers runtime).
- **База:** Cloudflare **D1** (SQLite), миграции в [`migrations/`](migrations).
- **Шахматы:** **Stockfish 19 WASM** (в браузере, в Web Worker; запасной asm.js), [chess.js](https://github.com/jhlywa/chess.js) для правил.
- **Контент:** задачи и дебюты Lichess (CC0), собраны скриптами [`scripts/build_*.js`](scripts).
- **Тесты:** `node:test` (бэкенд на настоящем `workerd` через `wrangler pages dev` + локальная D1) и **Playwright** (сквозные e2e в Chromium) + axe-core (доступность, контраст).

## Архитектура · Architecture

1. **Статический клиент.** `deploy.sh` собирает папку `deploy/` из исходников как есть — без транспиляции. Вся логика игры, карты, сказок и тренажёра работает в браузере; без аккаунта прогресс хранится только в `localStorage`.
2. **API — Pages Functions.** Файловая маршрутизация в [`functions/api/`](functions/api): `auth`, `groups`, `children`, `space` (кабинет группы/семьи; прежние кабинеты по ключу), `self`, `hype` (Жылдам, рейтинг, таблицы, челленджи), `admin`. Общий код — в [`functions/_lib/`](functions/_lib).
3. **Доступ к данным в одном модуле.** Весь SQL — в [`functions/_lib/db.js`](functions/_lib/db.js); обработчики вызывают только его методы, поэтому переезд с D1 на Postgres — это переписка одного файла ([`docs/MIGRATION.md`](docs/MIGRATION.md)).
4. **Аутентификация.** Сессии в HttpOnly-cookie (в базе — только SHA-256 токена), пароли — PBKDF2-SHA256 (100 000 итераций), вход через Google (OAuth 2.0, `state` в HttpOnly-cookie). Права админа — только по id аккаунта.
5. **Дети без аккаунтов.** Ребёнок входит по коду группы/семьи и выбирает себя в списке (имя или ник, который указал взрослый). Прежние кабинеты по ключу работают, новые не создаются; ключи хранятся только в виде хеша.
6. **Защита.** Строгий CSP и заголовки безопасности в [`_headers`](_headers), лимиты запросов (хеш IP с секретной солью), валидация всех входных данных на сервере ([`functions/_lib/validate.js`](functions/_lib/validate.js)).
7. **Деплой.** Push в `main` → Cloudflare Pages собирает и выкатывает; ветки получают preview-окружение со своей D1. Описание API — [`docs/API.md`](docs/API.md), деплой — [`docs/DEPLOY.md`](docs/DEPLOY.md).

## Запуск локально · Run locally

Нужны Node.js 22 и npm.

```bash
npm ci
npx wrangler d1 migrations apply taiburyl --local
sh deploy.sh
npx wrangler pages dev deploy --port 8788
```

Откройте http://127.0.0.1:8788. Секреты (`GOOGLE_CLIENT_SECRET`, `RATE_SALT` и т.п.) для локального запуска не нужны; при необходимости кладите их в `.dev.vars` (файл в `.gitignore`).

## Тесты · Tests

- **Юнит / интеграционные (бэкенд):** 99 тестов в 16 файлах [`tests/*.test.js`](tests) — поднимают настоящий `workerd` с локальной D1:
  ```bash
  npm test
  ```
- **E2E (Playwright, Chromium):** 23 сценария в [`tests/e2e/`](tests/e2e) — понятный вход (лендинг → дети ↔ взрослые → Жылдам, ребёнок по коду), регистрация, кабинеты, карта, Жылдам и челлендж, тренажёр, дебюты, часы, вёрстка на телефоне, контраст и доступность (axe-core). Запуск описан в шапке каждого файла, например:
  ```bash
  npx playwright install chromium
  sh deploy.sh && npx wrangler d1 migrations apply taiburyl --local --persist-to .e2e-state
  npx wrangler pages dev deploy --port 8788 --persist-to .e2e-state --ip 127.0.0.1   # в другом окне
  node tests/e2e/auth.e2e.cjs
  ```

## Безопасность и приватность · Security & privacy

- **У детей нет аккаунтов, email и паролей; взрослый может указать только имя (без фамилии), оно видно лишь в его группе и не публикуется.** Вместо имени можно выбрать ник из готового списка («Тұлпар», «Барыс»…), аватар — готовая картинка. Возраст, фото и контакты детей не спрашиваем; имя удаляется вместе с ребёнком, согласие родителя или законного представителя взрослый подтверждает при первом имени.
- Аккаунты — только для взрослых (18+), с явным согласием на политику конфиденциальности ([`privacy.html`](privacy.html)).
- Хранится минимум: email, хеш пароля, роль, язык; аккаунт, детей и группы можно удалить из кабинета в любой момент.
- Без рекламных трекеров: только Cloudflare Web Analytics без cookie. Stockfish работает локально в браузере — партии никуда не отправляются.
- Секреты — только в переменных окружения Cloudflare, в репозитории их нет. Об уязвимостях пишите на **hello@taiburyl.com**.

## Лицензия · License

© 2026 Заңғар Қамытбек. Все права защищены — см. [`LICENSE`](LICENSE). Исходный код открыт для ознакомления, но не для использования или копирования. Сторонние компоненты распространяются по своим лицензиям — список в [`LICENSE`](LICENSE) и на странице [taiburyl.com/licenses.html](https://taiburyl.com/licenses.html).
