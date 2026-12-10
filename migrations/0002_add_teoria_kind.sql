CREATE TABLE progress_new (
  item_id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('teoria', 'practica', 'demo', 'mc')),
  unit INTEGER NOT NULL CHECK (unit BETWEEN 1 AND 15),
  status TEXT NOT NULL CHECK (status IN ('pending', 'review', 'done')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO progress_new (item_id, kind, unit, status, updated_at)
SELECT item_id, kind, unit, status, updated_at FROM progress;

DROP TABLE progress;
ALTER TABLE progress_new RENAME TO progress;

CREATE INDEX IF NOT EXISTS idx_progress_unit_kind ON progress(unit, kind);
