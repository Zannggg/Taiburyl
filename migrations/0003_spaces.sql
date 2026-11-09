-- Группы и семьи по ключу, без аккаунта и без персональных данных.
-- Группа/семья существует сама по себе: учитель или родитель получает длинный ключ (в базе только sha256) и короткий код для детей.
-- Прежние данные (группы учителей с аккаунтом, дети, прогресс, токены) сохраняются: сначала копируются, потом таблицы пересоздаются
-- (SQLite не умеет снимать NOT NULL у столбца) и данные возвращаются. Порядок важен: сначала удаляются зависимые таблицы.
-- Перед боевой базой прогнать на taiburyl-preview. Запросы для проверки: SELECT COUNT(*) FROM groups; SELECT COUNT(*) FROM group_tokens;

CREATE TABLE _bk_groups AS SELECT * FROM groups;
CREATE TABLE _bk_children AS SELECT * FROM children;
CREATE TABLE _bk_progress AS SELECT * FROM progress;
CREATE TABLE _bk_group_tokens AS SELECT * FROM group_tokens;

DROP TABLE progress;
DROP TABLE group_tokens;
DROP TABLE children;
DROP TABLE groups;

CREATE TABLE groups (
  id              TEXT PRIMARY KEY,
  type            TEXT NOT NULL DEFAULT 'group' CHECK (type IN ('group','family')),
  teacher_id      TEXT REFERENCES users(id) ON DELETE CASCADE,   -- NULL: создана по ключу, без аккаунта
  name            TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 40),   -- название группы/семьи, не имя человека
  join_code       TEXT NOT NULL UNIQUE CHECK (length(join_code) = 6),    -- код для входа детей
  key_hash        TEXT UNIQUE,                                           -- sha256 ключа взрослого; сам ключ не хранится
  plan            TEXT,                                                  -- задел под подписку: пока не используется
  plan_expires_at INTEGER,                                               -- задел под подписку: пока не используется
  created_at      INTEGER NOT NULL,
  last_active_at  INTEGER NOT NULL,                                      -- по нему удаляются группы без входов 60 дней
  CHECK (teacher_id IS NOT NULL OR key_hash IS NOT NULL)
);
CREATE INDEX idx_groups_teacher ON groups(teacher_id);
CREATE INDEX idx_groups_active ON groups(last_active_at);

-- О детях только прозвище, аватар и принадлежность. Других полей нет и не будет.
CREATE TABLE children (
  id            TEXT PRIMARY KEY,
  owner_id      TEXT REFERENCES users(id) ON DELETE CASCADE,         -- NULL у детей групп и семей по ключу
  nickname      TEXT NOT NULL CHECK (length(nickname) BETWEEN 1 AND 20),
  avatar        TEXT NOT NULL,
  group_id      TEXT REFERENCES groups(id) ON DELETE SET NULL,
  created_at    INTEGER NOT NULL,
  last_seen_at  INTEGER,                                             -- последний вход ребёнка
  last_place    TEXT CHECK (last_place IN ('center','home')),        -- где занимался: в центре / дома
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
  place       TEXT CHECK (place IN ('center','home')),
  expires_at  INTEGER NOT NULL,
  created_at  INTEGER NOT NULL
);
CREATE INDEX idx_group_tokens_group ON group_tokens(group_id);
CREATE INDEX idx_group_tokens_expires ON group_tokens(expires_at);

-- Режим класса: какие аулы группа прошла вместе и какие звёздочки получили дети.
CREATE TABLE class_aul (
  group_id  TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  aul_id    TEXT NOT NULL,
  done_at   INTEGER NOT NULL,
  PRIMARY KEY (group_id, aul_id)
);
CREATE TABLE class_stars (
  id          TEXT PRIMARY KEY,
  group_id    TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  child_id    TEXT NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  aul_id      TEXT NOT NULL,
  created_at  INTEGER NOT NULL
);
CREATE INDEX idx_class_stars_child ON class_stars(child_id);
CREATE INDEX idx_class_stars_group ON class_stars(group_id);

INSERT INTO groups (id, type, teacher_id, name, join_code, key_hash, created_at, last_active_at)
  SELECT id, 'group', teacher_id, name, join_code, NULL, created_at, created_at FROM _bk_groups;
INSERT INTO children (id, owner_id, nickname, avatar, group_id, created_at)
  SELECT id, owner_id, nickname, avatar, group_id, created_at FROM _bk_children;
INSERT INTO progress (id, child_id, aul_id, task_id, status, stars, tumar_id, updated_at)
  SELECT id, child_id, aul_id, task_id, status, stars, tumar_id, updated_at FROM _bk_progress;
INSERT INTO group_tokens (id, group_id, token_hash, place, expires_at, created_at)
  SELECT id, group_id, token_hash, NULL, expires_at, created_at FROM _bk_group_tokens;

DROP TABLE _bk_group_tokens;
DROP TABLE _bk_progress;
DROP TABLE _bk_children;
DROP TABLE _bk_groups;
