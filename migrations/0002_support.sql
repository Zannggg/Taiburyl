-- Служебные таблицы: ограничение частоты и токены групп (вход ребёнка в центре без аккаунта).

-- Ключ — sha256 от «область:значение», сырых email/IP здесь нет.
CREATE TABLE rate_limits (
  key       TEXT PRIMARY KEY,
  count     INTEGER NOT NULL,
  reset_at  INTEGER NOT NULL
);
CREATE INDEX idx_rate_reset ON rate_limits(reset_at);

CREATE TABLE group_tokens (
  id          TEXT PRIMARY KEY,
  group_id    TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  token_hash  TEXT NOT NULL UNIQUE,
  expires_at  INTEGER NOT NULL,
  created_at  INTEGER NOT NULL
);
CREATE INDEX idx_group_tokens_group ON group_tokens(group_id);
CREATE INDEX idx_group_tokens_expires ON group_tokens(expires_at);
