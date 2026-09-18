import { db } from "./db";
import { getAssetAlerts } from "./assetStatus";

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
         COUNT(s.id) AS totalScans
       FROM assets a
       LEFT JOIN scans s ON s.asset_id = a.id
       WHERE a.customer_name != ''
       GROUP BY a.customer_name
       ORDER BY assetCount DESC, totalScans DESC
       LIMIT ?`
    )
    .all(limit) as CustomerActivity[];
}

// Deployed assets that are actually "stale" by the same STALE_SCAN_DAYS
// threshold the dashboard badge uses (getAssetAlerts) - filtering in SQL
// only on "oldest last-scanned first" without that threshold used to let a
// recently-scanned asset still show up here.
export function getStaleDeployedAssets(limit = 10): StaleAsset[] {
  const rows = db
    .prepare(
      `SELECT
         a.id AS id,
         a.name AS name,
         a.customer_name AS customerName,
         (SELECT MAX(scanned_at) FROM scans WHERE asset_id = a.id) AS lastScannedAt
       FROM assets a
       WHERE a.status = 'deployed'`
    )
    .all() as StaleAsset[];

  return rows
    .filter(
      (r) =>
        getAssetAlerts({
          status: "deployed",
          lastScannedAt: r.lastScannedAt,
          nextInspectionDate: null,
          leaseEndDate: null,
        }).isStale
    )
    .sort((a, b) => {
      if (a.lastScannedAt === b.lastScannedAt) return 0;
      if (a.lastScannedAt === null) return -1;
      if (b.lastScannedAt === null) return 1;
      return a.lastScannedAt.localeCompare(b.lastScannedAt);
    })
    .slice(0, limit);
}

// Deployed assets whose lease has already ended, or ends within the
// LEASE_WARNING_DAYS window - same predicate as the dashboard/detail
// lease badges (getAssetAlerts), ordered so the most overdue (oldest end
// date) shows first.
export function getLeaseAlerts(limit = 10): LeaseAlert[] {
  const rows = db
    .prepare(
      `SELECT
         a.id AS id,
         a.name AS name,
         a.customer_name AS customerName,
         a.lease_end_date AS leaseEndDate
       FROM assets a
       WHERE a.status = 'deployed' AND a.lease_end_date IS NOT NULL`
    )
    .all() as LeaseAlert[];

  return rows
    .filter((r) => {
      const alerts = getAssetAlerts({
        status: "deployed",
        lastScannedAt: null,
        nextInspectionDate: null,
        leaseEndDate: r.leaseEndDate,
      });
      return alerts.leaseOverdue || alerts.leaseEndingSoon;
    })
    .sort((a, b) => a.leaseEndDate.localeCompare(b.leaseEndDate))
    .slice(0, limit);
}
