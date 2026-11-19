# Вход через Google: настройка Google Cloud и Cloudflare Pages

Что делает сайт: кнопка «Google арқылы кіру» ведёт на `/api/auth/google/start`, оттуда на страницу Google, Google возвращает на `/api/auth/google/callback`. Запрашиваем только `openid email profile`: email, имя и постоянный id аккаунта Google. Пароль, фото, контакты и прочие данные не запрашиваем.

Адрес возврата сайт собирает из адреса, на котором открыт: `https://<хост>/api/auth/google/callback`. Поэтому в Google нужно перечислить **каждый** хост, где будет работать вход. Звёздочки (`*.pages.dev`) Google не принимает.

## Часть 1. Google Cloud Console

1. Откройте https://console.cloud.google.com/ и войдите аккаунтом, который будет владельцем (лучше рабочий, не личный).
2. Вверху выберите проект или создайте новый: **Select a project → New project**, имя `Taiburyl`, **Create**.
3. **Экран согласия.** Меню **APIs & Services → OAuth consent screen**. В новом интерфейсе это **Google Auth Platform → Branding / Audience / Data access**.
   - **User type: External** → **Create**.
   - **App name:** `Тайбурыл`.
   - **User support email:** почта поддержки, например `hello@taiburyl.com`.
   - **App logo** — не загружайте. С логотипом Google требует проверку приложения.
   - **App domain:**
     - Application home page: `https://taiburyl.com`;
     - Privacy policy: `https://taiburyl.com/privacy.html`.
   - **Authorized domains:** `taiburyl.com`.
   - **Developer contact:** ваша почта → **Save and continue**.
   - **Scopes (Data access):** **Add or remove scopes** → отметьте `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile` → **Update** → **Save and continue**. Других не добавляйте: эти три «несекретные», для них проверка Google не нужна.
   - **Test users:** на время проверки добавьте свою почту и почты тех, кто будет тестировать.
   - **Publishing status (Audience):** пока приложение в режиме **Testing**, войти могут только тестовые пользователи (до 100). Перед запуском для клубов нажмите **Publish app → Confirm**. С тремя «несекретными» разрешениями и без логотипа приложение публикуется без проверки.
4. **Ключи.** Меню **APIs & Services → Credentials → Create credentials → OAuth client ID**.
   - **Application type:** `Web application`, **Name:** `Taiburyl web`.
   - **Authorized JavaScript origins** — оставьте пустым (не нужно).
   - **Authorized redirect URIs** — добавьте построчно:
     ```
     https://taiburyl.com/api/auth/google/callback
     https://www.taiburyl.com/api/auth/google/callback
     https://taiburyl-app.pages.dev/api/auth/google/callback
     https://feature-v2-foundation.taiburyl-app.pages.dev/api/auth/google/callback
     ```
     Последняя строка — Preview ветки `feature/v2-foundation` (v2). Если раньше добавляли `feature-club-puzzles` или `feature-self-learner`, их можно оставить. Проверяйте вход на Preview **только по этому адресу ветки**, а не по адресу конкретного деплоя вида `https://1a2b3c4d.taiburyl-app.pages.dev`: его в Google нет, вход вернёт ошибку `redirect_uri_mismatch`. Для другой ветки добавьте её адрес так же (`/` в имени ветки превращается в `-`).
   - **Create**. Google покажет **Client ID** и **Client secret**. Скопируйте оба: секрет понадобится в части 2. Секрет никому не пересылайте и не кладите в репозиторий.

> Не уверен на 100 %: Google может не принять адреса на `*.pages.dev`, пока домен не указан в **Authorized domains**, а `pages.dev` туда добавить нельзя (домен не ваш). Если при сохранении redirect URI Google ругается на домен Preview, есть два пути. Проверять вход на Preview, пока приложение в режиме **Testing**: в этом режиме ограничение мягче. Или завести поддомен `preview.taiburyl.com` для Preview (Cloudflare Pages → Custom domains → привязать к ветке) и добавить в Google его адрес.

## Часть 2. Cloudflare Pages

1. https://dash.cloudflare.com/ → **Workers & Pages** → проект **taiburyl-app** → **Settings → Variables and Secrets**.
2. Добавьте для **Production** (переключатель вверху списка):
   - `GOOGLE_CLIENT_ID` — тип **Text** (это не секрет), значение — Client ID из Google;
   - `GOOGLE_CLIENT_SECRET` — тип **Secret** (Encrypt), значение — Client secret.
   → **Save**.
3. Переключитесь на **Preview** и добавьте те же две переменные. Можно с теми же значениями, а можно завести второй OAuth client в Google только для Preview.
4. Пока обе переменные не заданы, кнопки «Google арқылы кіру» на сайте нет нигде: сайт спрашивает `GET /api/auth/config` → `{"google": false}`. После добавления и нового деплоя кнопка появится сама.
5. Переменные применяются только к **новым** деплоям. В **Deployments** у нужного деплоя нажмите **⋯ → Retry deployment** или сделайте новый push в ветку.
6. `wrangler.toml` трогать не нужно. Секреты, как и `RATE_SALT`, живут только в дашборде.

## Часть 3. Базы

Перед проверкой на Preview примените к `taiburyl-preview` все миграции до `0008` включительно (0001–0006 уже применены; нужны `0007` и `0008`) (SQL и проверочные запросы — в `docs/HANDOFF.md`). Без `0005` не работает никакая регистрация: ни по email, ни через Google.

## Часть 4. Проверка на Preview (адрес ветки)

1. Откройте `https://feature-v2-foundation.taiburyl-app.pages.dev/api/auth/me` — ожидаемый ответ `{"error":{"code":"UNAUTHORIZED"}}`.
2. На сайте (v2): **Тегін бастау** → «Өзім үшін» (или другой тип) → отметить обе галочки → **Google арқылы кіру** → выбрать аккаунт Google → для «Өзім үшін» откроется «Аккаунт ашылды» и вопрос о цели; для родителя и мұғалім — кабинет с вашей почтой.
3. **Шығу**, затем **Кіру → Google арқылы кіру**: снова кабинет. Второй раз галочки не нужны.
4. Если вернулось «Google арқылы кіру сәтсіз аяқталды»:
   - не заданы переменные или не пересобран деплой — часть 2;
   - адрес не в списке redirect URI — `redirect_uri_mismatch` видно на странице Google;
   - ваша почта не в Test users, пока приложение в режиме Testing.
5. Если вместо кабинета открылась регистрация с просьбой отметить обе галочки — это новый пользователь, который нажал Google на экране входа. Отметьте галочки на регистрации и нажмите Google ещё раз.


## Часть 5. Остальные переменные v2 (Cloudflare Pages → Settings → Variables and Secrets)

Задаются так же, как Google: отдельно для **Production** и **Preview**, после сохранения — новый деплой (**Retry deployment**).

| Имя | Тип | Значение | Зачем |
|---|---|---|---|
| `GOOGLE_CLIENT_ID` | Text | Client ID из Google | вход через Google (без него кнопки нет) |
| `GOOGLE_CLIENT_SECRET` | **Secret** | Client secret из Google | вход через Google |
| `ADMIN_USER_IDS` | **Secret** | id аккаунтов администраторов через запятую (как узнать — ниже) | доступ к `/admin`, `/admin/stats`, `/api/admin/*`; остальным эти адреса отвечают 404 |
| `PAYWALL_ENABLED` | Text | не задавать (или `false`) | пока не `true`, все функции открыты всем — пилоты школ не ломаются |

Чтобы зайти в админку: зарегистрируйтесь на сайте (любой тип аккаунта), узнайте id аккаунта в D1 Console запросом `SELECT id, email, created_at FROM users WHERE email = 'ваш@email';`, впишите id в `ADMIN_USER_IDS`, войдите и откройте `/admin`. `ADMIN_EMAILS` и `KASPI_PHONE` больше не используются — удалите их.
