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
