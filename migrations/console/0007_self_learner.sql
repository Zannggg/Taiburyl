ALTER TABLE users ADD COLUMN self_learner INTEGER NOT NULL DEFAULT 0 CHECK (self_learner IN (0,1));
ALTER TABLE children ADD COLUMN is_self INTEGER NOT NULL DEFAULT 0 CHECK (is_self IN (0,1));
CREATE UNIQUE INDEX idx_children_self ON children(owner_id) WHERE is_self = 1;
