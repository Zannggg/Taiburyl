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
