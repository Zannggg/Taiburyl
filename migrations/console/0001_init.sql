CREATE TABLE users (
  id               TEXT PRIMARY KEY,
  email            TEXT NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash    TEXT NOT NULL,
  role             TEXT NOT NULL CHECK (role IN ('parent','teacher')),
  lang             TEXT NOT NULL CHECK (lang IN ('kk','ru')),
  consent_at       INTEGER NOT NULL,
  consent_version  TEXT NOT NULL,
  adult_confirmed  INTEGER NOT NULL CHECK (adult_confirmed = 1),
  created_at       INTEGER NOT NULL
);
CREATE TABLE sessions (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  TEXT NOT NULL UNIQUE,
  expires_at  INTEGER NOT NULL,
  created_at  INTEGER NOT NULL
);
CREATE INDEX idx_sessions_user ON sessions(user_id);
CREATE INDEX idx_sessions_expires ON sessions(expires_at);
CREATE TABLE groups (
  id          TEXT PRIMARY KEY,
  teacher_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 40),
  join_code   TEXT NOT NULL UNIQUE CHECK (length(join_code) = 6),
  created_at  INTEGER NOT NULL
);
CREATE INDEX idx_groups_teacher ON groups(teacher_id);
CREATE TABLE children (
  id          TEXT PRIMARY KEY,
  owner_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  nickname    TEXT NOT NULL CHECK (length(nickname) BETWEEN 1 AND 20),
  avatar      TEXT NOT NULL,
  group_id    TEXT REFERENCES groups(id) ON DELETE SET NULL,
  created_at  INTEGER NOT NULL
);
CREATE INDEX idx_children_owner ON children(owner_id);
CREATE INDEX idx_children_group ON children(group_id);
CREATE TABLE progress (
  id          TEXT PRIMARY KEY,
  child_id    TEXT NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  aul_id      TEXT NOT NULL,
  task_id     TEXT NOT NULL,
  status      TEXT NOT NULL CHECK (status IN ('started','solved')),
  stars       INTEGER NOT NULL DEFAULT 0 CHECK (stars BETWEEN 0 AND 3),
  tumar_id    TEXT,
  updated_at  INTEGER NOT NULL,
  UNIQUE (child_id, aul_id, task_id)
);
CREATE TABLE access_codes (
  id           TEXT PRIMARY KEY,
  code         TEXT NOT NULL UNIQUE,
  plan         TEXT NOT NULL CHECK (plan IN ('family_month','family_lifetime','center_month')),
  expires_at   INTEGER,
  redeemed_by  TEXT REFERENCES users(id) ON DELETE SET NULL,
  redeemed_at  INTEGER
);
CREATE INDEX idx_codes_user ON access_codes(redeemed_by);
