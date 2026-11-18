-- Группы и семьи по ключу (без аккаунта и без персональных данных).
-- 1) группа/семья существует без пользователя: type group|family, key_hash (в базе только хеш ключа), teacher_id необязателен;
-- 2) last_active_at: группы и семьи без входа 60 дней удаляются автоматически;
-- 3) plan / plan_expires_at: место под будущую подписку, пока не используется;
-- 4) children.owner_id необязателен (ребёнок принадлежит группе/семье), last_seen_at — последний вход;
-- 5) class_auls — аулы, пройденные группой в режиме класса; class_stars — звёздочки детям из режима класса.
-- Существующие строки сохраняются: сначала копии _bk_*, потом таблицы пересоздаются и заполняются из копий.

CREATE TABLE _bk_groups   AS SELECT * FROM groups;
CREATE TABLE _bk_children AS SELECT * FROM children;
CREATE TABLE _bk_progress AS SELECT * FROM progress;
CREATE TABLE _bk_tokens   AS SELECT * FROM group_tokens;

DROP TABLE progress;
DROP TABLE group_tokens;
DROP TABLE children;
DROP TABLE groups;

CREATE TABLE groups (
  id               TEXT PRIMARY KEY,
  type             TEXT NOT NULL DEFAULT 'group' CHECK (type IN ('group','family')),
  teacher_id       TEXT REFERENCES users(id) ON DELETE CASCADE,        -- NULL: группа/семья по ключу, без аккаунта
  name             TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 40),
  join_code        TEXT NOT NULL UNIQUE CHECK (length(join_code) = 6),  -- код для входа детей
  key_hash         TEXT UNIQUE,                                         -- sha256 ключа; сам ключ не хранится
  created_at       INTEGER NOT NULL,
  last_active_at   INTEGER NOT NULL,
  plan             TEXT,                                                -- подписка: пока не используется
  plan_expires_at  INTEGER,                                             -- подписка: пока не используется
  CHECK (teacher_id IS NOT NULL OR key_hash IS NOT NULL)
);
CREATE INDEX idx_groups_teacher ON groups(teacher_id);
CREATE INDEX idx_groups_active ON groups(last_active_at);

CREATE TABLE children (
  id            TEXT PRIMARY KEY,
  owner_id      TEXT REFERENCES users(id) ON DELETE CASCADE,
  nickname      TEXT NOT NULL CHECK (length(nickname) BETWEEN 1 AND 20),
  avatar        TEXT NOT NULL,
  group_id      TEXT REFERENCES groups(id) ON DELETE SET NULL,
  created_at    INTEGER NOT NULL,
  last_seen_at  INTEGER,
  CHECK (owner_id IS NOT NULL OR group_id IS NOT NULL)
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

CREATE TABLE group_tokens (
  id          TEXT PRIMARY KEY,
  group_id    TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  token_hash  TEXT NOT NULL UNIQUE,
  expires_at  INTEGER NOT NULL,
  created_at  INTEGER NOT NULL
);
CREATE INDEX idx_group_tokens_group ON group_tokens(group_id);
CREATE INDEX idx_group_tokens_expires ON group_tokens(expires_at);

CREATE TABLE class_auls (
  group_id      TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  aul_id        TEXT NOT NULL,
  completed_at  INTEGER NOT NULL,
  PRIMARY KEY (group_id, aul_id)
);

CREATE TABLE class_stars (
  child_id  TEXT NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  aul_id    TEXT NOT NULL,
  stars     INTEGER NOT NULL CHECK (stars BETWEEN 0 AND 50),
  PRIMARY KEY (child_id, aul_id)
);

INSERT INTO groups (id, type, teacher_id, name, join_code, key_hash, created_at, last_active_at)
  SELECT id, 'group', teacher_id, name, join_code, NULL, created_at, created_at FROM _bk_groups;
INSERT INTO children (id, owner_id, nickname, avatar, group_id, created_at, last_seen_at)
  SELECT id, owner_id, nickname, avatar, group_id, created_at, NULL FROM _bk_children;
INSERT INTO progress (id, child_id, aul_id, task_id, status, stars, tumar_id, updated_at)
  SELECT id, child_id, aul_id, task_id, status, stars, tumar_id, updated_at FROM _bk_progress;
INSERT INTO group_tokens (id, group_id, token_hash, expires_at, created_at)
  SELECT id, group_id, token_hash, expires_at, created_at FROM _bk_tokens;

DROP TABLE _bk_progress;
DROP TABLE _bk_tokens;
DROP TABLE _bk_children;
DROP TABLE _bk_groups;
