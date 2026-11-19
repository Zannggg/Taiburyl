# Выкат v2 — шаги для владельца

Порядок: **точки отката → миграции на preview → переменные → push и PR → проверка Preview с телефона → миграции на prod → мерж.**

## 1. Точка отката D1 (Time Travel)
Time Travel у D1 включён всегда: «точка отката» — это закладка (bookmark) на текущий момент. Её нужно записать до миграции.
В терминале, в папке проекта (один раз — `npx wrangler login`, откроется браузер):
```bash
npx wrangler d1 time-travel info taiburyl-preview
```
```bash
npx wrangler d1 time-travel info taiburyl
```
Скопируйте строку `bookmark` из каждого ответа в заметки (с датой и временем). Откат, если понадобится:
`npx wrangler d1 time-travel restore <база> --bookmark=<bookmark>`.

## 2. Миграции 0007 и 0008 (сначала `taiburyl-preview`, prod — только после проверки Preview, шаг 6)
Cloudflare → **Storage & Databases → D1 SQL Database** → база → вкладка **Console**.
Вставлять по одному блоку и нажимать **Execute**. SQL лежит в `migrations/console/`, целиком — в `docs/REPORT_A.md`.

1. Содержимое `migrations/console/0007_self_learner.sql` → Execute.
2. Проверка 0007 (ожидаем `users_col`=1, `children_col`=1, `self_idx`=1, `self_n`=0):
```sql
SELECT
 (SELECT COUNT(*) FROM pragma_table_info('users') WHERE name='self_learner') AS users_col,
 (SELECT COUNT(*) FROM pragma_table_info('children') WHERE name='is_self') AS children_col,
 (SELECT COUNT(*) FROM sqlite_master WHERE type='index' AND name='idx_children_self') AS self_idx,
 (SELECT COUNT(*) FROM users) AS users_n, (SELECT COUNT(*) FROM children) AS children_n,
 (SELECT COUNT(*) FROM children WHERE is_self=1) AS self_n;
```
3. Содержимое `migrations/console/0008_subscriptions.sql` → Execute.
4. Проверка 0008 (ожидаем `tables`=2, `plans_n`=3, `family_price`=1990, `subs_n`=0):
```sql
SELECT
 (SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name IN ('plans','subscriptions')) AS tables,
 (SELECT COUNT(*) FROM plans) AS plans_n, (SELECT price_kzt FROM plans WHERE id='family') AS family_price,
 (SELECT COUNT(*) FROM subscriptions) AS subs_n, (SELECT COUNT(*) FROM users) AS users_n;
```
`users_n` и `children_n` должны совпасть с числами до миграции.

## 3. Переменные (Preview и Production отдельно)
Cloudflare → **Workers & Pages → taiburyl-app → Settings → Variables and Secrets**.
Вверху переключатель окружения: сначала **Preview**, потом **Production** — добавить одинаковый набор в оба.
**Add** → имя → тип **Secret** (если для обычного текста вариант «Text» недоступен из-за `wrangler.toml` — тоже Secret, сайт читает их одинаково) → значение → **Save**.

| Имя | Что вписать |
|---|---|
| `ADMIN_USER_IDS` | id вашего аккаунта (несколько — через запятую); `SELECT id FROM users WHERE email = 'ваш@email';` |
| `GOOGLE_CLIENT_ID` | Client ID из Google Cloud Console (`docs/GOOGLE_SETUP.md`, часть 1) |
| `GOOGLE_CLIENT_SECRET` | Client secret оттуда же |

`PAYWALL_ENABLED` **не добавлять**. `RATE_SALT` не трогать.
Переменные действуют только на новые деплои: после сохранения — **Deployments → у последнего деплоя ⋯ → Retry deployment** (или просто push из шага 4).

## 4. Push ветки и PR (без gh)
В терминале, в папке ветки:
```bash
cd ~/Desktop/Taiburyl/.claude/worktrees/v2-foundation
```
```bash
git push -u origin feature/v2-foundation
```
PR в браузере:
```
https://github.com/Zannggg/Taiburyl/compare/main...feature/v2-foundation?expand=1
```
Резервная ветка старой основной папки (по желанию, только для истории; её не мержить):
```bash
git push origin backup/cabinets-wip-2026-11-18
```

## 5. Проверка Preview с телефона
Адрес ветки: `https://feature-v2-foundation.taiburyl-app.pages.dev` (именно он, не адрес отдельного деплоя — иначе Google не пустит).
1. Лендинг: ҚАЗ ↔ РУС, страница не листается вбок, «Тегін бастау» открывает «Аккаунт кім үшін?».
2. Регистрация «Өзім үшін» по email → «Аккаунт ашылды» → цель → «Кейін» → главная с «Шешу»; решить задачу — цель дня «1 / 5».
3. «Google арқылы кіру» с регистрации (нужны Google-переменные и redirect URI ветки) → онбординг.
4. Родитель: добавить троих детей подряд, быстро нажимая «Қосу» → все трое в списке, ники из списка.
5. Ребёнок пилотной группы: «Кодпен кіру» → код группы → карта-степь, «Бастау» открывает урок; в группе «Ойыншылар» — главная с задачами.
6. `/admin` под аккаунтом из `ADMIN_USER_IDS`: найти тестовый аккаунт → «Тарифті қосу» до даты через 2 дня → в профиле этого аккаунта плашка «…тарифі … аяқталады»; `/admin/stats` открывается.
7. `/pricing`: блок «Төлем жақында қосылады» и кнопка «Хабарласу» (WhatsApp), номера Kaspi нет, «Отбасы» 1 990 ₸/ай и 19 900 ₸/жыл, кнопки WhatsApp открывают чат. В конце — удалить тестовые аккаунты (Профиль → «Аккаунтты жою»).

## 6. Prod и мерж
Всё в п. 5 в порядке → шаг 2 для базы `taiburyl` (с её закладкой из шага 1) → проверочные запросы → мерж PR на GitHub. После мержа открыть `https://taiburyl.com`, войти в `/admin`, проверить `/pricing`.
Политика v6 не опубликована (`docs/PRIVACY_V6_DRAFT.md`); `CONSENT_VERSION` остаётся `2026-11-v5`, пока вы не одобрите текст.
