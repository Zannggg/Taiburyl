-- 0011 (политика v7): имя ребёнка вместо обязательного ника и согласие родителя / законного представителя.
-- Имя хранится в том же столбце children.nickname (1–20 символов, проверка — validate.childName); новых полей о ребёнке нет.
-- name_consents — факт согласия: кто подтвердил (аккаунт взрослого или кабинет по ключу без аккаунта) и когда, по какой версии политики.
-- Только добавляет таблицу, старые данные не трогает. Пока миграцию не применили, сайт работает: имя можно сохранить только
-- готовым ником из списка (db.namesReady()). Применять: сначала taiburyl-preview, потом taiburyl.
CREATE TABLE name_consents (
  id              TEXT PRIMARY KEY,
  user_id         TEXT REFERENCES users(id) ON DELETE CASCADE,     -- взрослый с аккаунтом (учитель или родитель)
  group_id        TEXT REFERENCES groups(id) ON DELETE CASCADE,    -- прежний кабинет по ключу (без аккаунта)
  policy_version  TEXT NOT NULL CHECK (length(policy_version) BETWEEN 1 AND 20),
  created_at      INTEGER NOT NULL,
  CHECK (user_id IS NOT NULL OR group_id IS NOT NULL)
);
CREATE UNIQUE INDEX idx_name_consents_user ON name_consents(user_id) WHERE user_id IS NOT NULL;
CREATE UNIQUE INDEX idx_name_consents_group ON name_consents(group_id) WHERE group_id IS NOT NULL;
