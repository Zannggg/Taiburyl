ALTER TABLE users ADD COLUMN name TEXT CHECK (name IS NULL OR length(name) <= 100);
ALTER TABLE users ADD COLUMN google_sub TEXT;
CREATE UNIQUE INDEX idx_users_google ON users(google_sub);
