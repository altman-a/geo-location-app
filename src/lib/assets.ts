import { db } from "./db";
import { generateAssetId, normalizeAssetId } from "./ids";
import { isAssetStatus } from "./assetStatus";

export { ASSET_STATUSES, isAssetStatus } from "./assetStatus";
export type { AssetStatus } from "./assetStatus";

export type Asset = {
  id: string;
  name: string;
  asset_type: string;
  notes: string;
  status: string;
  customer_name: string;
  site_reference: string;
  deployed_at: string | null;
  next_inspection_date: string | null;
  lease_end_date: string | null;
  quantity: number;
  created_at: string;
};

export type AssetWithLocation = Asset & {
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  location_note: string | null;
  photo_path: string | null;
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
  photo_path: string | null;
  scanned_by: string;
  scanned_at: string;
};

function normalizeQuantity(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value)) return 1;
  return Math.max(1, Math.round(value));
}

export function createAsset(input: {
  name: string;
  assetType?: string;
  notes?: string;
  customerName?: string;
  siteReference?: string;
  status?: string;
  nextInspectionDate?: string | null;
  leaseEndDate?: string | null;
  quantity?: number;
}): Asset {
  let id = generateAssetId();
  // Extremely unlikely to collide (32^8 space), but guard anyway.
  const exists = db.prepare("SELECT 1 FROM assets WHERE id = ?");
  for (let i = 0; i < 5 && exists.get(id); i++) {
    id = generateAssetId();
  }

  const status = input.status && isAssetStatus(input.status) ? input.status : "available";

  const asset: Asset = {
    id,
    name: input.name.trim(),
    asset_type: (input.assetType ?? "").trim(),
    notes: (input.notes ?? "").trim(),
    status,
    customer_name: (input.customerName ?? "").trim(),
    site_reference: (input.siteReference ?? "").trim(),
    deployed_at: status === "deployed" ? new Date().toISOString() : null,
    next_inspection_date: input.nextInspectionDate || null,
    lease_end_date: input.leaseEndDate || null,
    quantity: normalizeQuantity(input.quantity),
    created_at: new Date().toISOString(),
  };

  db.prepare(
    `INSERT INTO assets
       (id, name, asset_type, notes, status, customer_name, site_reference, deployed_at, next_inspection_date, lease_end_date, quantity, created_at)
     VALUES
       (@id, @name, @asset_type, @notes, @status, @customer_name, @site_reference, @deployed_at, @next_inspection_date, @lease_end_date, @quantity, @created_at)`
  ).run(asset);

  return asset;
}

export function updateAsset(
  id: string,
  input: {
    name?: string;
    assetType?: string;
    notes?: string;
    customerName?: string;
    siteReference?: string;
    status?: string;
    nextInspectionDate?: string | null;
    leaseEndDate?: string | null;
    quantity?: number;
  }
): Asset | undefined {
  const assetId = normalizeAssetId(id);
  const current = db.prepare("SELECT * FROM assets WHERE id = ?").get(assetId) as Asset | undefined;
  if (!current) return undefined;

  const nextStatus =
    input.status !== undefined && isAssetStatus(input.status) ? input.status : current.status;

  // Track when an asset most recently went "deployed" so dwell time (days on
  // site) can be computed; clear it once it's no longer deployed.
  let deployedAt = current.deployed_at;
  if (nextStatus === "deployed" && current.status !== "deployed") {
    deployedAt = new Date().toISOString();
  } else if (nextStatus !== "deployed") {
    deployedAt = null;
  }

  const updated: Asset = {
    ...current,
    name: input.name !== undefined ? input.name.trim() : current.name,
    asset_type: input.assetType !== undefined ? input.assetType.trim() : current.asset_type,
    notes: input.notes !== undefined ? input.notes.trim() : current.notes,
    customer_name: input.customerName !== undefined ? input.customerName.trim() : current.customer_name,
    site_reference: input.siteReference !== undefined ? input.siteReference.trim() : current.site_reference,
    status: nextStatus,
    deployed_at: deployedAt,
    next_inspection_date:
      input.nextInspectionDate !== undefined ? input.nextInspectionDate || null : current.next_inspection_date,
    lease_end_date: input.leaseEndDate !== undefined ? input.leaseEndDate || null : current.lease_end_date,
    quantity: input.quantity !== undefined ? normalizeQuantity(input.quantity) : current.quantity,
  };

  db.prepare(
    `UPDATE assets SET
       name = @name,
       asset_type = @asset_type,
       notes = @notes,
       customer_name = @customer_name,
       site_reference = @site_reference,
       status = @status,
       deployed_at = @deployed_at,
       next_inspection_date = @next_inspection_date,
       lease_end_date = @lease_end_date,
       quantity = @quantity
     WHERE id = @id`
  ).run(updated);

  return updated;
}

const LIST_QUERY = `
  SELECT
    a.id, a.name, a.asset_type, a.notes, a.status, a.customer_name, a.site_reference,
    a.deployed_at, a.next_inspection_date, a.lease_end_date, a.quantity, a.created_at,
    s.latitude, s.longitude, s.accuracy, s.location_note, s.photo_path, s.scanned_by, s.scanned_at,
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
  photoPath?: string | null;
  scannedBy?: string;
}): Scan {
  const scan: Scan = {
    id: crypto.randomUUID(),
    asset_id: normalizeAssetId(input.assetId),
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null,
    accuracy: input.accuracy ?? null,
    location_note: (input.locationNote ?? "").trim(),
    photo_path: input.photoPath ?? null,
    scanned_by: (input.scannedBy ?? "").trim(),
    scanned_at: new Date().toISOString(),
  };

  db.prepare(
    `INSERT INTO scans (id, asset_id, latitude, longitude, accuracy, location_note, photo_path, scanned_by, scanned_at)
     VALUES (@id, @asset_id, @latitude, @longitude, @accuracy, @location_note, @photo_path, @scanned_by, @scanned_at)`
  ).run(scan);

  return scan;
}

export function deleteAsset(id: string): void {
  db.prepare("DELETE FROM assets WHERE id = ?").run(normalizeAssetId(id));
}

export function getScan(scanId: string): Scan | undefined {
  return db.prepare("SELECT * FROM scans WHERE id = ?").get(scanId) as Scan | undefined;
}

// Attaches info to a scan after the fact - the GPS auto-submit fires as soon
// as a location fix comes in, before there's been any time to type a name
// or take a photo, so both get added via a follow-up update instead of
// being required in the original scan request.
export function updateScan(
  scanId: string,
  input: { scannedBy?: string; photoPath?: string }
): Scan | undefined {
  const current = getScan(scanId);
  if (!current) return undefined;

  const updated: Scan = {
    ...current,
    scanned_by: input.scannedBy !== undefined ? input.scannedBy.trim() : current.scanned_by,
    photo_path: input.photoPath !== undefined ? input.photoPath : current.photo_path,
  };

  db.prepare("UPDATE scans SET scanned_by = @scanned_by, photo_path = @photo_path WHERE id = @id").run(updated);
  return updated;
}
