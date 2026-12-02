-- 0009: учёт источников рекламы (?src=<метка>, например narxoz-screen). Только добавляет таблицу, старые данные не трогает.
-- Анонимно: на каждый день (по Алматы) и метку — два счётчика. Ни IP, ни cookie, ни id устройства не хранятся.
-- IF NOT EXISTS: эндпоинт /api/src создаёт ту же таблицу сам, если миграцию ещё не применили (functions/_lib/db.js → SRC_TABLE_SQL).
CREATE TABLE IF NOT EXISTS src_stats (
  day    TEXT NOT NULL CHECK (length(day) = 10),            -- YYYY-MM-DD, сутки по Алматы (UTC+5)
  src    TEXT NOT NULL CHECK (length(src) BETWEEN 1 AND 32), -- метка: латиница в нижнем регистре, цифры, дефис
  opens  INTEGER NOT NULL DEFAULT 0,                         -- открыли страницу с задачей
  solves INTEGER NOT NULL DEFAULT 0,                         -- решили задачу
  PRIMARY KEY (day, src)
);
