-- Аккаунты взрослых: имя из Google и связь с Google-аккаунтом (вход через Google, OAuth 2.0, scope: openid email profile).
-- Пароль у вошедших через Google не задаётся: в password_hash записывается '!' (такой хеш не совпадает ни с одним паролем).
-- Прежние данные не меняются. О детях по-прежнему только прозвище, аватар и прогресс.
-- Применять после 0004: сначала taiburyl-preview, потом taiburyl.

ALTER TABLE users ADD COLUMN name TEXT CHECK (name IS NULL OR length(name) <= 100);   -- имя из Google-профиля (может быть пустым)
ALTER TABLE users ADD COLUMN google_sub TEXT;                                          -- постоянный id пользователя в Google ('sub')
CREATE UNIQUE INDEX idx_users_google ON users(google_sub);
