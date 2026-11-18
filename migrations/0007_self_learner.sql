-- Роль «Өзім үшін / Для себя» (взрослый 18+ учится сам). Только добавление столбцов: CHECK роли в users не меняется
-- (это потребовало бы пересборки users и всех связанных таблиц). Такой аккаунт хранится как role = 'parent' с self_learner = 1;
-- API отдаёт role: 'self'. Учебный прогресс взрослого пишется в скрытый «свой профиль» — запись children с is_self = 1
-- (одна на аккаунт), поэтому прогресс, попытки задач и отчёты теста используют существующие таблицы. Прежние данные не меняются.
ALTER TABLE users ADD COLUMN self_learner INTEGER NOT NULL DEFAULT 0 CHECK (self_learner IN (0,1));
ALTER TABLE children ADD COLUMN is_self INTEGER NOT NULL DEFAULT 0 CHECK (is_self IN (0,1));
CREATE UNIQUE INDEX idx_children_self ON children(owner_id) WHERE is_self = 1;
