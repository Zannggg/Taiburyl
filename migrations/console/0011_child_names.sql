CREATE TABLE name_consents (
  id              TEXT PRIMARY KEY,
  user_id         TEXT REFERENCES users(id) ON DELETE CASCADE,
  group_id        TEXT REFERENCES groups(id) ON DELETE CASCADE,
  policy_version  TEXT NOT NULL CHECK (length(policy_version) BETWEEN 1 AND 20),
  created_at      INTEGER NOT NULL,
  CHECK (user_id IS NOT NULL OR group_id IS NOT NULL)
);
CREATE UNIQUE INDEX idx_name_consents_user ON name_consents(user_id) WHERE user_id IS NOT NULL;
CREATE UNIQUE INDEX idx_name_consents_group ON name_consents(group_id) WHERE group_id IS NOT NULL;
