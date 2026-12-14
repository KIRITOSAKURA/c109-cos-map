CREATE TABLE IF NOT EXISTS invite_favorites (
  user_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('booth','coser')),
  item_key TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, kind, item_key)
);
