# Журнал выката v2

## 18.11.2026 — точки отката D1 (Time Travel), до миграций 0007/0008
| База | Bookmark | Откат |
|---|---|---|
| `taiburyl-preview` | `00000019-00000000-00005127-c9b7ad5a5ca355081464a69926e5fc61` | `npx wrangler d1 time-travel restore taiburyl-preview --bookmark=00000019-00000000-00005127-c9b7ad5a5ca355081464a69926e5fc61` |
| `taiburyl` (prod) | `0000001d-00000000-00005127-703adaceac722c7503fdc9d0e0898bbd` | `npx wrangler d1 time-travel restore taiburyl --bookmark=0000001d-00000000-00005127-703adaceac722c7503fdc9d0e0898bbd` |

## 18.11.2026 — Preview (`taiburyl-preview`, проект `taiburyl-app`, окружение preview)
- До миграций: users 2, children 3, groups 3, progress 9; схема 0001–0006, 0007 нет.
- `migrations/console/0007_self_learner.sql` → `wrangler d1 execute taiburyl-preview --remote --file …`. Проверка: users_col 1, children_col 1, self_idx 1, self_n 0, users 2, children 3 — совпало.
- `migrations/console/0008_subscriptions.sql` → так же. Проверка: tables 2, plans_n 3, family_price 1990, subs_n 0, users 2 — совпало.
- Секреты preview (`wrangler pages secret put … --env preview`): `ADMIN_EMAILS` (владелец + `preview-admin@example.com` для проверки), `KASPI_PHONE`. Production не трогали (там только `RATE_SALT`). `PAYWALL_ENABLED`, `GOOGLE_*` не задавались.
- Push `feature/v2-foundation` (6d86a18) → Preview-деплой `bf1ad2dd`, https://feature-v2-foundation.taiburyl-app.pages.dev
- Проверка Playwright (390/1280, kk/ru): 35/35 — `docs/preview-check/results.txt`, скриншоты там же. Тестовые аккаунты (3) и группа удалены; после уборки users 2, children 3, groups 3, progress 9, subscriptions 0.
- Prod (`taiburyl`, переменные Production, мерж) — не делали, ждём «да, прод».

## 18.11.2026 — Production (`taiburyl`)
- Тестовый адрес убран из `ADMIN_EMAILS` на preview (там только владелец).
- Кнопка Google без ключей скрыта: `/api/auth/config` → `{"google":false}`, на входе и регистрации кнопок 0 (kk/ru, 390/1280).
- Точка отката перед миграциями: `0000001e-00000000-00005127-f4c3d6e2109c4145c901410e42f4ea9d`
  (`npx wrangler d1 time-travel restore taiburyl --bookmark=0000001e-00000000-00005127-f4c3d6e2109c4145c901410e42f4ea9d`).
- До миграций: users 1, children 19, groups 9, progress 20; схема 0001–0006.
- 0007 → проверка: users_col 1, children_col 1, self_idx 1, self_n 0, users 1, children 19 — совпало.
- 0008 → проверка: tables 2, plans_n 3, family_price 1990, subs_n 0, users 1, children 19, groups 9, progress 20 — совпало.
- Секреты production: `ADMIN_EMAILS` (только владелец), `KASPI_PHONE`. `GOOGLE_*`, `PAYWALL_ENABLED` не заданы.

## 09.12.2026 — Production (`taiburyl`): миграция 0010 («Жылдам»)
- Перед выкатом: `npm test` 96/96, все 22 набора e2e зелёные (локально, Google — заглушка).
- Точка отката перед миграцией: `0000006a-00000000-0000513c-42a981fc3216b4cd44860c68866037f7`
  (`npx wrangler d1 time-travel restore taiburyl --bookmark=0000006a-00000000-0000513c-42a981fc3216b4cd44860c68866037f7`).
- До миграции: users 7, children 25, groups 9, progress 172, таблиц 18.
- `migrations/console/0010_puzzle_hype.sql` → `wrangler d1 execute taiburyl --remote --file …`. Проверка: таблиц 25 (новых 7), столбцы users nick/nick_key/lb_hidden 3, индексов 5, events 0, rush_runs 0, users 7, children 25, groups 9, progress 172 — совпало.
