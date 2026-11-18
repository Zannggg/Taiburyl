# Отчёт по части A (v2)

Ветка `feature/v2-foundation` (локально, **не запушена**, миграции **не применялись**). Секретов в репозитории нет.
Скриншоты kk/ru, 390 и 1280 px — `docs/v2-screenshots/` (лендинг, регистрация, онбординг, главная, задача, профиль, тёмная тема, кабинет мұғалім, детский режим, /pricing, /admin, /admin/stats). Черновик политики — `docs/PRIVACY_V6_DRAFT.md` (не опубликован).

## Миграции: порядок применения

На обеих базах сейчас 0001–0006. Нужны **0007** (роль «Өзім үшін», из ветки `feature/self-learner`, уже входит в эту ветку) и **0008** (подписки). 0008 не зависит от 0007, но применять по порядку.

1. **`taiburyl-preview`**: снять точку отката (`npx wrangler d1 time-travel info taiburyl-preview`) → D1 Console → SQL 0007 → проверка 0007 → SQL 0008 → проверка 0008 → проверить Preview-деплой ветки (регистрация «Өзім үшін», `/admin`, `/pricing`).
2. **`taiburyl` (prod)**: то же самое — точка отката, 0007, проверка, 0008, проверка.
3. Только потом мерж. Без 0007 роль «Өзім үшін» отвечает 503 `NOT_AVAILABLE`, остальное работает; без 0008 подписки/админка отвечают 503, `/api/auth/me` возвращает `subscription: null`, сайт работает.

### SQL 0007 (`migrations/console/0007_self_learner.sql`, целиком)
```sql
ALTER TABLE users ADD COLUMN self_learner INTEGER NOT NULL DEFAULT 0 CHECK (self_learner IN (0,1));
ALTER TABLE children ADD COLUMN is_self INTEGER NOT NULL DEFAULT 0 CHECK (is_self IN (0,1));
CREATE UNIQUE INDEX idx_children_self ON children(owner_id) WHERE is_self = 1;
```
Проверка (ожидаем `users_col`=1, `children_col`=1, `self_idx`=1, `self_n`=0, `users_n` и `children_n` — как до миграции):
```sql
SELECT
 (SELECT COUNT(*) FROM pragma_table_info('users') WHERE name='self_learner') AS users_col,
 (SELECT COUNT(*) FROM pragma_table_info('children') WHERE name='is_self') AS children_col,
 (SELECT COUNT(*) FROM sqlite_master WHERE type='index' AND name='idx_children_self') AS self_idx,
 (SELECT COUNT(*) FROM users) AS users_n, (SELECT COUNT(*) FROM children) AS children_n,
 (SELECT COUNT(*) FROM children WHERE is_self=1) AS self_n;
```

### SQL 0008 (`migrations/console/0008_subscriptions.sql`, целиком)
```sql
CREATE TABLE plans (
  id          TEXT PRIMARY KEY CHECK (id IN ('personal','family','coach')),
  price_kzt   INTEGER CHECK (price_kzt IS NULL OR price_kzt >= 0),
  period_days INTEGER NOT NULL DEFAULT 30 CHECK (period_days BETWEEN 1 AND 3660),
  max_children INTEGER CHECK (max_children IS NULL OR max_children BETWEEN 1 AND 100),
  active      INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1))
);
INSERT INTO plans (id, price_kzt, period_days, max_children, active) VALUES
  ('personal', 1490, 30, NULL, 1),
  ('family', 1990, 30, 3, 1),
  ('coach', 9990, 30, 10, 1);
CREATE TABLE subscriptions (
  id          TEXT PRIMARY KEY,
  account_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan        TEXT NOT NULL REFERENCES plans(id),
  status      TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','cancelled')),
  starts_at   INTEGER NOT NULL,
  ends_at     INTEGER NOT NULL CHECK (ends_at > starts_at),
  amount_kzt  INTEGER NOT NULL CHECK (amount_kzt BETWEEN 0 AND 10000000),
  note        TEXT CHECK (note IS NULL OR length(note) <= 300),
  created_by  TEXT NOT NULL CHECK (length(created_by) BETWEEN 1 AND 254),
  created_at  INTEGER NOT NULL
);
CREATE INDEX idx_subs_account ON subscriptions(account_id, ends_at);
CREATE INDEX idx_subs_ends ON subscriptions(ends_at);
```
Проверка (ожидаем `tables`=2, `plans_n`=3, `family_price`=1990, `subs_n`=0, `users_n` — как до миграции):
```sql
SELECT
 (SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name IN ('plans','subscriptions')) AS tables,
 (SELECT COUNT(*) FROM plans) AS plans_n, (SELECT price_kzt FROM plans WHERE id='family') AS family_price,
 (SELECT COUNT(*) FROM subscriptions) AS subs_n, (SELECT COUNT(*) FROM users) AS users_n;
```

## Переменные окружения (Cloudflare Pages → taiburyl-app → Settings → Variables and Secrets)
Задать отдельно для **Production** и **Preview**, после сохранения — новый деплой (Retry deployment). Значения сюда не пишу.

| Имя | Тип | Что положить | Без неё |
|---|---|---|---|
| `ADMIN_EMAILS` | Secret | email администраторов через запятую | `/admin`, `/admin/stats`, `/api/admin/*` отвечают 404 всем |
| `KASPI_PHONE` | Text | номер для перевода Kaspi | на `/pricing` вместо номера — «уточните в WhatsApp» |
| `PAYWALL_ENABLED` | Text | **не задавать** (или `false`) | всё открыто всем — так и нужно на время пилотов |
| `GOOGLE_CLIENT_ID` | Text | Client ID из Google Cloud Console | кнопки Google нет |
| `GOOGLE_CLIENT_SECRET` | Secret | Client secret оттуда же | кнопки Google нет |

Redirect URI для Google (пошагово — `docs/GOOGLE_SETUP.md`): `https://taiburyl.com/api/auth/google/callback`, `https://www.taiburyl.com/api/auth/google/callback`, `https://taiburyl-app.pages.dev/api/auth/google/callback`, `https://feature-v2-foundation.taiburyl-app.pages.dev/api/auth/google/callback`.
Уже существующий `RATE_SALT` не трогать.

Пошаговый выкат — `docs/DEPLOY_V2.md`.

## Тесты (18.11.2026)
- `npm test`: 67/67 (в т. ч. `tests/subs.test.js` — подписки, админка, статистика, ники, быстрое добавление 3 детей; миграция 0008 на данных 0001–0007).
- e2e — все 18 наборов зелёные: kidsmap 7, map 51, trail 30, layout 51, feedback 28, prod 16, polish 4, trainer 16, openings 7, assess 8, contrast 5 (axe, обе темы), self 10, space 28, auth 35, homework 8, coach 6, trainer-sync 5, accounts 11.

## Детский режим
По макетам `_design_v2/Kids.png` и `KidsDesktop.png`: степь (небо, солнце, холмы, песок, юрты), тропа с пунктиром, объёмные кнопки аулов, маскот `tai.png` с облачком, карточка сказки с орнаментом, на компьютере — тёмная боковая панель и правая колонка (серия, тұмары, задание дня, сказка, отзыв, ата-ана кабинеті). Отличия от макета, сделанные сознательно:
- цвет счётчика серии темнее, чем в макете (#D9822B давал контраст 3:1, нужно ≥4.5:1);
- нижнее меню телефона оставлено Жол · Ойын · Ертегілер · Ересектерге (в макете Жол · Ертегілер · Ойын · Тұмарлар): вход для взрослых нужен родителям, тұмары открываются из шапки;
- в боковой панели остались «Есептер» и «Алдар Көсе» (их нет в макете, но это существующие разделы);
- в макете нет регионов («3-аймақ · Сарыарқа даласы») — в карточке пути показываю номер аула и прогресс.
Прежняя карта в перспективе не удалена: включается флагом `localStorage tb-map3d = 1`.

## Спорные решения и что проверить
См. `PROGRESS_A.md` (раздел «Спорные решения») и вопросы в конце `docs/PRIVACY_V6_DRAFT.md`. Тариф «Отбасы»: 1 990 ₸/ай или 19 900 ₸/жыл, до 3 детей (`plans.json`; в 0008 — цена за месяц).
