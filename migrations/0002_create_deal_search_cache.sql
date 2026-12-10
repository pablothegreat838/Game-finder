CREATE TABLE IF NOT EXISTS deal_search_cache (
  cache_key TEXT PRIMARY KEY NOT NULL,
  products_json TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS deal_search_cache_expires_at_idx
  ON deal_search_cache (expires_at);
