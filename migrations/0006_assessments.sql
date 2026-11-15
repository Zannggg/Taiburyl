-- Отчёты теста «Талдау / Анализ» детей групп «играющих» (P4): уровень (≈рейтинг задач Lichess), сколько решено,
-- итог по темам (JSON { тема: 1 — решил, 0 — нет }, до 2 КБ). Хранится не больше 20 последних отчётов на ребёнка
-- (лишние удаляет сервер). Нужны тренеру: уровень ребёнка, изменение между тестами, слабые темы.
-- Прежние данные не меняются: добавляется одна таблица. О детях по-прежнему нет ничего, кроме прозвища, аватара и прогресса.
CREATE TABLE assessments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  child_id TEXT NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 100 AND 3000),
  solved INTEGER NOT NULL CHECK (solved BETWEEN 0 AND 15),
  total INTEGER NOT NULL CHECK (total BETWEEN 1 AND 15),
  themes TEXT NOT NULL CHECK (length(themes) <= 2000),
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_assessments_child ON assessments(child_id, created_at);
