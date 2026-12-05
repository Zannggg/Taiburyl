-- 0010: «Жылдам» (Puzzle Rush), рейтинг задач, серия и цель дня, задача дня, лидерборды, челленджи /c/<slug>.
-- Только добавляет столбцы и таблицы, старые данные не трогает. Игрок — профиль children.id (у взрослого — «свой профиль» is_self=1).
-- Пока миграцию не применили, сайт работает без неё: рекорды и серия хранятся на устройстве, таблиц лидеров нет (db.hypeReady()).

-- ник для таблиц лидеров (не email) и «скрыть меня»: 0 — виден, 1 — скрыл сам, 2 — скрыл администратор
ALTER TABLE users ADD COLUMN nick TEXT CHECK (nick IS NULL OR length(nick) BETWEEN 3 AND 20);
ALTER TABLE users ADD COLUMN nick_key TEXT;                                   -- ник после нормализации (для уникальности)
ALTER TABLE users ADD COLUMN lb_hidden INTEGER NOT NULL DEFAULT 0 CHECK (lb_hidden IN (0,1,2));
CREATE UNIQUE INDEX idx_users_nick ON users(nick_key);

-- рейтинг (Glicko-2), серия, цель дня, рекорды Жылдам — одна строка на игрока
CREATE TABLE player_stats (
  child_id     TEXT PRIMARY KEY REFERENCES children(id) ON DELETE CASCADE,
  rating       INTEGER NOT NULL DEFAULT 1200 CHECK (rating BETWEEN 100 AND 3000),
  rd           INTEGER NOT NULL DEFAULT 350 CHECK (rd BETWEEN 30 AND 350),
  vol          REAL NOT NULL DEFAULT 0.06 CHECK (vol > 0 AND vol < 1),
  rated_n      INTEGER NOT NULL DEFAULT 0,
  streak       INTEGER NOT NULL DEFAULT 0,
  streak_best  INTEGER NOT NULL DEFAULT 0,
  last_day     TEXT,                                                         -- YYYY-MM-DD (Алматы): последний день с решённой задачей
  freeze_week  TEXT,                                                         -- YYYY-MM-DD понедельника недели, где «заморозка» уже потрачена
  goal         INTEGER NOT NULL DEFAULT 10 CHECK (goal BETWEEN 1 AND 100),
  day          TEXT,
  day_count    INTEGER NOT NULL DEFAULT 0,
  rush3_best   INTEGER NOT NULL DEFAULT 0,
  rush5_best   INTEGER NOT NULL DEFAULT 0,
  updated_at   INTEGER NOT NULL
);

-- одна точка рейтинга в день (график в профиле)
CREATE TABLE rating_points (
  child_id  TEXT NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  day       TEXT NOT NULL CHECK (length(day) = 10),
  rating    INTEGER NOT NULL CHECK (rating BETWEEN 100 AND 3000),
  PRIMARY KEY (child_id, day)
);

-- челленджи: ссылка /c/<slug>, свой лидерборд Жылдам на период
CREATE TABLE events (
  id          TEXT PRIMARY KEY,
  slug        TEXT NOT NULL UNIQUE CHECK (length(slug) BETWEEN 2 AND 32),
  title       TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 60),
  starts_at   INTEGER NOT NULL,
  ends_at     INTEGER NOT NULL,
  mode        INTEGER NOT NULL DEFAULT 3 CHECK (mode IN (3,5)),
  created_at  INTEGER NOT NULL,
  CHECK (ends_at > starts_at)
);

-- участник челленджа: ник и солёный хеш случайного id устройства (не IP и не браузер); аккаунт не обязателен (18+ по галочке)
CREATE TABLE event_players (
  id           TEXT PRIMARY KEY,
  event_id     TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  nick         TEXT NOT NULL CHECK (length(nick) BETWEEN 3 AND 20),
  nick_key     TEXT NOT NULL,
  device_hash  TEXT NOT NULL,
  child_id     TEXT REFERENCES children(id) ON DELETE SET NULL,
  hidden       INTEGER NOT NULL DEFAULT 0 CHECK (hidden IN (0,1)),
  created_at   INTEGER NOT NULL,
  UNIQUE (event_id, nick_key),
  UNIQUE (event_id, device_hash)
);

-- партии Жылдам. Сервер выдаёт последовательность задач (seed) при старте и проверяет итог при финише
CREATE TABLE rush_runs (
  id           TEXT PRIMARY KEY,
  child_id     TEXT REFERENCES children(id) ON DELETE CASCADE,
  player_id    TEXT REFERENCES event_players(id) ON DELETE CASCADE,
  event_id     TEXT REFERENCES events(id) ON DELETE CASCADE,
  device_hash  TEXT NOT NULL,
  mode         INTEGER NOT NULL CHECK (mode IN (3,5)),
  seed         INTEGER NOT NULL,
  started_at   INTEGER NOT NULL,
  finished_at  INTEGER,
  score        INTEGER,
  solved       INTEGER,
  errors       INTEGER
);
CREATE INDEX idx_rush_child ON rush_runs(child_id, started_at);
CREATE INDEX idx_rush_event ON rush_runs(event_id, score);
CREATE INDEX idx_rush_started ON rush_runs(started_at);
CREATE INDEX idx_rush_device ON rush_runs(device_hash, started_at);

-- задача дня: кто решил и за сколько (solver — id игрока или солёный хеш устройства)
CREATE TABLE daily_solves (
  day         TEXT NOT NULL CHECK (length(day) = 10),
  solver      TEXT NOT NULL,
  solved      INTEGER NOT NULL CHECK (solved IN (0,1)),
  ms          INTEGER NOT NULL CHECK (ms BETWEEN 0 AND 3600000),
  created_at  INTEGER NOT NULL,
  PRIMARY KEY (day, solver)
);

-- простые счётчики по дням (клики «Бөлісу» и т. п.)
CREATE TABLE metric_days (
  day  TEXT NOT NULL CHECK (length(day) = 10),
  key  TEXT NOT NULL CHECK (length(key) BETWEEN 1 AND 32),
  n    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, key)
);
