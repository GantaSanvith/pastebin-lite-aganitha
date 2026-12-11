CREATE TABLE IF NOT EXISTS pastes (
  id TEXT PRIMARY KEY,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NULL,
  max_views INTEGER NULL CHECK (max_views IS NULL OR max_views > 0),
  views INTEGER NOT NULL DEFAULT 0 CHECK (views >= 0)
);
CREATE INDEX IF NOT EXISTS pastes_expires_at_idx ON pastes (expires_at);
