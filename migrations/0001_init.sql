CREATE TABLE IF NOT EXISTS progress (
  item_id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('practica', 'demo', 'mc')),
  unit INTEGER NOT NULL CHECK (unit BETWEEN 1 AND 15),
  status TEXT NOT NULL CHECK (status IN ('pending', 'review', 'done')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_progress_unit_kind ON progress(unit, kind);
