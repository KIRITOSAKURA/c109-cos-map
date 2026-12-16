CREATE TABLE IF NOT EXISTS c109_owner_favorites (
 user_id TEXT NOT NULL,
 kind TEXT NOT NULL CHECK (kind IN ('booth','coser','session')),
 item_key TEXT NOT NULL,
 created_at INTEGER NOT NULL DEFAULT (unixepoch()),
 PRIMARY KEY (user_id, kind, item_key)
);
