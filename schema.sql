-- MBS Hub: link storage schema (Cloudflare D1).
-- Apply locally:  wrangler d1 execute mbsdashboard --local  --file=./schema.sql
-- Apply remote:   wrangler d1 execute mbsdashboard --remote --file=./schema.sql

CREATE TABLE IF NOT EXISTS links (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT    NOT NULL,
  description TEXT,
  url         TEXT    NOT NULL,
  image_url   TEXT,
  category    TEXT,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  is_active   INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT,
  updated_at  TEXT
);

-- Read path filters on is_active and orders by category then sort_order.
CREATE INDEX IF NOT EXISTS idx_links_active ON links (is_active);
CREATE INDEX IF NOT EXISTS idx_links_order  ON links (category, sort_order, id);
