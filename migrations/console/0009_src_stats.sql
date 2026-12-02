CREATE TABLE IF NOT EXISTS src_stats (
  day    TEXT NOT NULL CHECK (length(day) = 10),
  src    TEXT NOT NULL CHECK (length(src) BETWEEN 1 AND 32),
  opens  INTEGER NOT NULL DEFAULT 0,
  solves INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, src)
);
