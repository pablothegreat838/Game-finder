CREATE TABLE IF NOT EXISTS find_reports (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  price REAL NOT NULL,
  upc TEXT NOT NULL,
  store TEXT NOT NULL,
  photo_key TEXT,
  submitted_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS find_reports_submitted_at_idx
  ON find_reports (submitted_at DESC);
