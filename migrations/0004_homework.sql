-- Трек группы и домашние задания тренажёра задач.
-- groups.track: 'tales' (начинающие: карта и сказки) или 'puzzles' (играющие: тренажёр задач). У существующих групп и семей — 'tales'.
-- homework: задание группе — тема, уровень и список id задач (JSON-массив из 5, 10 или 15 id из puzzles/<тема>-<уровень>.json), срок.
-- puzzle_attempts: итог работы ребёнка над задачей — решена ли, сколько было ошибок и подсказок. Одна строка на пару (ребёнок, задача).
-- Прежние данные не меняются: добавляются один столбец и две таблицы. О детях по-прежнему нет ничего, кроме прозвища, аватара и прогресса.
-- Перед боевой базой прогнать на taiburyl-preview. Проверочный запрос — в docs/HANDOFF.md.

ALTER TABLE groups ADD COLUMN track TEXT NOT NULL DEFAULT 'tales' CHECK (track IN ('tales','puzzles'));

CREATE TABLE homework (
  id          TEXT PRIMARY KEY,
  group_id    TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  theme       TEXT NOT NULL,                                 -- тема Lichess: fork, pin, mateIn1 …
  level       INTEGER NOT NULL CHECK (level BETWEEN 1 AND 3),
  puzzle_ids  TEXT NOT NULL,                                 -- JSON-массив id задач
  due_at      INTEGER NOT NULL,                              -- срок (unix-секунды)
  created_at  INTEGER NOT NULL
);
CREATE INDEX idx_homework_group ON homework(group_id, due_at);

CREATE TABLE puzzle_attempts (
  child_id    TEXT NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  puzzle_id   TEXT NOT NULL,
  theme       TEXT NOT NULL,
  level       INTEGER NOT NULL CHECK (level BETWEEN 1 AND 3),
  solved      INTEGER NOT NULL DEFAULT 0 CHECK (solved IN (0,1)),
  errors      INTEGER NOT NULL DEFAULT 0 CHECK (errors BETWEEN 0 AND 99),   -- ошибок до первого решения
  hints       INTEGER NOT NULL DEFAULT 0 CHECK (hints BETWEEN 0 AND 99),    -- подсказок до первого решения
  updated_at  INTEGER NOT NULL,
  PRIMARY KEY (child_id, puzzle_id)
);
CREATE INDEX idx_attempts_theme ON puzzle_attempts(child_id, theme);
