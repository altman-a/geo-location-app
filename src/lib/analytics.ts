import { db } from "./db";
import { LEASE_WARNING_DAYS } from "./assetStatus";

export type SummaryStats = {
  totalAssets: number;
  totalScans: number;
  scansLast7Days: number;
  scansLast30Days: number;
  activeScanners: number;
};

export type DailyScanCount = { date: string; count: number };
export type NamedCount = { name: string; count: number };
export type CustomerActivity = { name: string; assetCount: number; totalScans: number };
export type StaleAsset = { id: string; name: string; customerName: string; lastScannedAt: string | null };
export type LeaseAlert = { id: string; name: string; customerName: string; leaseEndDate: string };

function isoDaysAgo(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

export function getSummaryStats(): SummaryStats {
  const totalAssets = (db.prepare("SELECT COUNT(*) AS c FROM assets").get() as { c: number }).c;
  const totalScans = (db.prepare("SELECT COUNT(*) AS c FROM scans").get() as { c: number }).c;
  const scansLast7Days = (
    db.prepare("SELECT COUNT(*) AS c FROM scans WHERE scanned_at >= ?").get(isoDaysAgo(7)) as { c: number }
  ).c;
  const scansLast30Days = (
    db.prepare("SELECT COUNT(*) AS c FROM scans WHERE scanned_at >= ?").get(isoDaysAgo(30)) as { c: number }
  ).c;
  const activeScanners = (
    db
      .prepare("SELECT COUNT(DISTINCT scanned_by) AS c FROM scans WHERE scanned_at >= ? AND scanned_by != ''")
      .get(isoDaysAgo(30)) as { c: number }
  ).c;

  return { totalAssets, totalScans, scansLast7Days, scansLast30Days, activeScanners };
}

export function getDailyScanCounts(days = 30): DailyScanCount[] {
  const rows = db
    .prepare(
      `SELECT substr(scanned_at, 1, 10) AS day, COUNT(*) AS count
       FROM scans WHERE scanned_at >= ?
       GROUP BY day`
    )
    .all(isoDaysAgo(days - 1)) as { day: string; count: number }[];

  const byDay = new Map(rows.map((r) => [r.day, r.count]));
  const result: DailyScanCount[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const key = new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    result.push({ date: key, count: byDay.get(key) ?? 0 });
  }
  return result;
}

export function getTopScanners(limit = 8): NamedCount[] {
  return db
    .prepare(
      `SELECT scanned_by AS name, COUNT(*) AS count
       FROM scans WHERE scanned_by != ''
       GROUP BY scanned_by
       ORDER BY count DESC
       LIMIT ?`
    )
    .all(limit) as NamedCount[];
}

export function getTopCustomers(limit = 8): CustomerActivity[] {
  return db
    .prepare(
      `SELECT
         a.customer_name AS name,
         COUNT(DISTINCT a.id) AS assetCount,
         (SELECT COUNT(*) FROM scans s
            WHERE s.asset_id IN (SELECT id FROM assets WHERE customer_name = a.customer_name)
         ) AS totalScans
       FROM assets a
       WHERE a.customer_name != ''
       GROUP BY a.customer_name
       ORDER BY assetCount DESC, totalScans DESC
       LIMIT ?`
    )
    .all(limit) as CustomerActivity[];
}

export function getStaleDeployedAssets(limit = 10): StaleAsset[] {
  return db
    .prepare(
      `SELECT
         a.id AS id,
         a.name AS name,
         a.customer_name AS customerName,
         (SELECT MAX(scanned_at) FROM scans WHERE asset_id = a.id) AS lastScannedAt
       FROM assets a
       WHERE a.status = 'deployed'
       ORDER BY lastScannedAt ASC NULLS FIRST
       LIMIT ?`
    )
    .all(limit) as StaleAsset[];
}

// Deployed assets whose lease has already ended, or ends within the
// LEASE_WARNING_DAYS window - ordered so the most overdue (oldest end date)
// shows first.
export function getLeaseAlerts(limit = 10): LeaseAlert[] {
  const cutoff = new Date(Date.now() + LEASE_WARNING_DAYS * 24 * 60 * 60 * 1000).toISOString();
  return db
    .prepare(
      `SELECT
         a.id AS id,
         a.name AS name,
         a.customer_name AS customerName,
         a.lease_end_date AS leaseEndDate
       FROM assets a
       WHERE a.status = 'deployed' AND a.lease_end_date IS NOT NULL AND a.lease_end_date <= ?
       ORDER BY a.lease_end_date ASC
       LIMIT ?`
    )
    .all(cutoff, limit) as LeaseAlert[];
}
