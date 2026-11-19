# Production-версия: платформа без регистрации и оплаты (архив, октябрь 2026)

> **Устарело.** Сейчас на taiburyl.com есть аккаунты взрослых (18+), кабинеты родителей и учителей, группы и семьи по ключу, тарифы (включаются вручную администратором; онлайн-оплаты нет). Актуальное описание — `README.md` и `docs/HANDOFF.md`.

Ветка `feature/production` = `main` + редизайн (`docs/REDESIGN.md`) + правки ниже. Ключи, оплата и оферта остаются на Preview (`legal-keys-pages`).

- **Регистрация закрыта на production-хостах** (`taiburyl.com`, `www.taiburyl.com`, `taiburyl-app.pages.dev`): в `auth.js` константа `ON_PROD`. На них `?auth=1` не работает, `TBAuth.init` ничего не запускает, запросов к `/api/*` нет, экраны `adult`/`group`/`parent`/`teacher` перенаправляют на карту. Preview (`*.pages.dev`) и localhost работают как раньше.
- **privacy.html** — короткая версия 2026-10-v3 (ничего не собираем). **licenses.html** + `fonts/OFL-*.txt` взяты из `legal-keys-pages`. В подвале две ссылки: Құпиялылық, Лицензиялар (на телефоне на карте — внизу карты и в панели «Дыбыс»).
- **Стрик** (`tb-streak`, данные не менялись): значок в шапке телефона и в красной плашке, строка в «Бүгінгі сапар». После пропуска дня — «Қайта бастайық!».
- **Фигуры:** белый и чёрный конь на доске в цветах остальных фигур, без седла и пятен (`WHN`, `BH` в `app.js`).
- **Туториал:** 5 шагов после первого экрана, один раз (`tb-tut`); повторно — «Таныстыру» в панели «Дыбыс».
- `AUL_LOCK=false`, лимитов нет.

## Тесты
`npm test` (бэкенд), `node tests/e2e/auth.e2e.cjs` (Preview-режим, нужен wrangler), `tests/e2e/layout.e2e.cjs` (разделы и уроки), `tests/e2e/prod.e2e.cjs` (production-хосты: нет регистрации и запросов к `/api`).

## От ветки к production
1. Cloudflare Pages: Preview-адрес ветки `feature/production` — проверить с телефона (чек-лист в `docs/REDESIGN.md`). Важно: Preview включает регистрацию, поэтому «production-вид» проверяйте на taiburyl-app.pages.dev после merge или через тест `prod.e2e.cjs`.
2. Merge `feature/production` в `main` (Pull Request на GitHub).
3. Production (taiburyl.com) соберётся сам; проверить: нет «Ересектерге», нет запросов к `/api` во вкладке Network, ссылки в подвале.
