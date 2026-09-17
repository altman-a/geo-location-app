import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), "data", "assets.db");

declare global {
  var __assetDb: Database.Database | undefined;
}

function init(): Database.Database {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  db.exec(`
    CREATE TABLE IF NOT EXISTS assets (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      asset_type TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'available',
      customer_name TEXT NOT NULL DEFAULT '',
      site_reference TEXT NOT NULL DEFAULT '',
      deployed_at TEXT,
      next_inspection_date TEXT,
      quantity INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS scans (
      id TEXT PRIMARY KEY,
      asset_id TEXT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
      latitude REAL,
      longitude REAL,
      accuracy REAL,
      location_note TEXT NOT NULL DEFAULT '',
      photo_path TEXT,
      scanned_by TEXT NOT NULL DEFAULT '',
      scanned_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_scans_asset_scanned_at ON scans(asset_id, scanned_at);
  `);

  migrateScansLocationColumns(db);
  addColumnIfMissing(db, "assets", "customer_name", "TEXT NOT NULL DEFAULT ''");
  addColumnIfMissing(db, "assets", "site_reference", "TEXT NOT NULL DEFAULT ''");
  addColumnIfMissing(db, "assets", "deployed_at", "TEXT");
  addColumnIfMissing(db, "assets", "next_inspection_date", "TEXT");
  addColumnIfMissing(db, "assets", "quantity", "INTEGER NOT NULL DEFAULT 1");
  addColumnIfMissing(db, "assets", "lease_end_date", "TEXT");
  addColumnIfMissing(db, "scans", "photo_path", "TEXT");
  db.exec(`UPDATE assets SET status = 'available' WHERE status = 'active'`);

  return db;
}

function addColumnIfMissing(db: Database.Database, table: string, column: string, ddl: string): void {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (columns.some((c) => c.name === column)) return;
  db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${ddl}`);
}

// Earlier versions required GPS coordinates on every scan. Devices that deny
// or never get a location fix need a manual-description fallback instead, so
// latitude/longitude became optional and a location_note column was added.
// SQLite can't drop a NOT NULL constraint in place, so rebuild the table.
function migrateScansLocationColumns(db: Database.Database): void {
  const columns = db.prepare("PRAGMA table_info(scans)").all() as Array<{
    name: string;
    notnull: number;
  }>;
  if (columns.length === 0) return;

  const latitude = columns.find((c) => c.name === "latitude");
  const hasLocationNote = columns.some((c) => c.name === "location_note");
  if (latitude?.notnull !== 1 && hasLocationNote) return;

  db.exec(`
    BEGIN;
    ALTER TABLE scans RENAME TO scans_old;
    CREATE TABLE scans (
      id TEXT PRIMARY KEY,
      asset_id TEXT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
      latitude REAL,
      longitude REAL,
      accuracy REAL,
      location_note TEXT NOT NULL DEFAULT '',
      scanned_by TEXT NOT NULL DEFAULT '',
      scanned_at TEXT NOT NULL
    );
    INSERT INTO scans (id, asset_id, latitude, longitude, accuracy, scanned_by, scanned_at)
      SELECT id, asset_id, latitude, longitude, accuracy, scanned_by, scanned_at FROM scans_old;
    DROP TABLE scans_old;
    CREATE INDEX IF NOT EXISTS idx_scans_asset_scanned_at ON scans(asset_id, scanned_at);
    COMMIT;
  `);
}

export const db = globalThis.__assetDb ?? init();

if (process.env.NODE_ENV !== "production") {
  globalThis.__assetDb = db;
}
