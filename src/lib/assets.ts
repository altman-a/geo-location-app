import { db } from "./db";
import { generateAssetId, normalizeAssetId } from "./ids";

export type Asset = {
  id: string;
  name: string;
  asset_type: string;
  notes: string;
  status: string;
  created_at: string;
};

export type AssetWithLocation = Asset & {
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  location_note: string | null;
  scanned_by: string | null;
  scanned_at: string | null;
  scan_count: number;
};

export type Scan = {
  id: string;
  asset_id: string;
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  location_note: string;
  scanned_by: string;
  scanned_at: string;
};

export function createAsset(input: { name: string; assetType?: string; notes?: string }): Asset {
  let id = generateAssetId();
  // Extremely unlikely to collide (32^8 space), but guard anyway.
  const exists = db.prepare("SELECT 1 FROM assets WHERE id = ?");
  for (let i = 0; i < 5 && exists.get(id); i++) {
    id = generateAssetId();
  }

  const asset: Asset = {
    id,
    name: input.name.trim(),
    asset_type: (input.assetType ?? "").trim(),
    notes: (input.notes ?? "").trim(),
    status: "active",
    created_at: new Date().toISOString(),
  };

  db.prepare(
    `INSERT INTO assets (id, name, asset_type, notes, status, created_at)
     VALUES (@id, @name, @asset_type, @notes, @status, @created_at)`
  ).run(asset);

  return asset;
}

const LIST_QUERY = `
  SELECT
    a.id, a.name, a.asset_type, a.notes, a.status, a.created_at,
    s.latitude, s.longitude, s.accuracy, s.location_note, s.scanned_by, s.scanned_at,
    (SELECT COUNT(*) FROM scans WHERE asset_id = a.id) AS scan_count
  FROM assets a
  LEFT JOIN scans s ON s.id = (
    SELECT id FROM scans WHERE asset_id = a.id ORDER BY scanned_at DESC LIMIT 1
  )
`;

export function listAssets(): AssetWithLocation[] {
  return db.prepare(`${LIST_QUERY} ORDER BY a.name COLLATE NOCASE ASC`).all() as AssetWithLocation[];
}

export function getAssetWithLocation(id: string): AssetWithLocation | undefined {
  return db.prepare(`${LIST_QUERY} WHERE a.id = ?`).get(normalizeAssetId(id)) as
    | AssetWithLocation
    | undefined;
}

export function getAssetScans(id: string): Scan[] {
  return db
    .prepare("SELECT * FROM scans WHERE asset_id = ? ORDER BY scanned_at DESC")
    .all(normalizeAssetId(id)) as Scan[];
}

export function assetExists(id: string): boolean {
  return !!db.prepare("SELECT 1 FROM assets WHERE id = ?").get(normalizeAssetId(id));
}

export function recordScan(input: {
  assetId: string;
  latitude?: number | null;
  longitude?: number | null;
  accuracy?: number | null;
  locationNote?: string;
  scannedBy?: string;
}): Scan {
  const scan: Scan = {
    id: crypto.randomUUID(),
    asset_id: normalizeAssetId(input.assetId),
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null,
    accuracy: input.accuracy ?? null,
    location_note: (input.locationNote ?? "").trim(),
    scanned_by: (input.scannedBy ?? "").trim(),
    scanned_at: new Date().toISOString(),
  };

  db.prepare(
    `INSERT INTO scans (id, asset_id, latitude, longitude, accuracy, location_note, scanned_by, scanned_at)
     VALUES (@id, @asset_id, @latitude, @longitude, @accuracy, @location_note, @scanned_by, @scanned_at)`
  ).run(scan);

  return scan;
}

export function deleteAsset(id: string): void {
  db.prepare("DELETE FROM assets WHERE id = ?").run(normalizeAssetId(id));
}

export function setAssetStatus(id: string, status: string): void {
  db.prepare("UPDATE assets SET status = ? WHERE id = ?").run(status, normalizeAssetId(id));
}
