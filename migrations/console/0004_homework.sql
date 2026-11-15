ALTER TABLE groups ADD COLUMN track TEXT NOT NULL DEFAULT 'tales' CHECK (track IN ('tales','puzzles'));
CREATE TABLE homework (
  id          TEXT PRIMARY KEY,
  group_id    TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  theme       TEXT NOT NULL,
  level       INTEGER NOT NULL CHECK (level BETWEEN 1 AND 3),
  puzzle_ids  TEXT NOT NULL,
  due_at      INTEGER NOT NULL,
  created_at  INTEGER NOT NULL
);
CREATE INDEX idx_homework_group ON homework(group_id, due_at);
CREATE TABLE puzzle_attempts (
  child_id    TEXT NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  puzzle_id   TEXT NOT NULL,
  theme       TEXT NOT NULL,
  level       INTEGER NOT NULL CHECK (level BETWEEN 1 AND 3),
  solved      INTEGER NOT NULL DEFAULT 0 CHECK (solved IN (0,1)),
  errors      INTEGER NOT NULL DEFAULT 0 CHECK (errors BETWEEN 0 AND 99),
  hints       INTEGER NOT NULL DEFAULT 0 CHECK (hints BETWEEN 0 AND 99),
  updated_at  INTEGER NOT NULL,
  PRIMARY KEY (child_id, puzzle_id)
);
CREATE INDEX idx_attempts_theme ON puzzle_attempts(child_id, theme);
