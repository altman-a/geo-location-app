// Client-safe: no dependency on ./assets (which pulls in better-sqlite3),
// so this can be imported from client components without breaking the
// browser bundle.
export const ASSET_STATUSES = ["available", "deployed", "maintenance", "retired"] as const;
export type AssetStatus = (typeof ASSET_STATUSES)[number];

export function isAssetStatus(value: string): value is AssetStatus {
  return (ASSET_STATUSES as readonly string[]).includes(value);
}

export const STATUS_LABELS: Record<AssetStatus, string> = {
  available: "Available",
  deployed: "Deployed",
  maintenance: "Maintenance",
  retired: "Retired",
};

export const STATUS_BADGE_CLASSES: Record<AssetStatus, string> = {
  available: "bg-neutral-100 text-neutral-700",
  deployed: "bg-brand-100 text-brand-800",
  maintenance: "bg-amber-100 text-amber-800",
  retired: "bg-red-100 text-red-700",
};

export function daysSince(dateIso: string | null): number | null {
  if (!dateIso) return null;
  const ms = Date.now() - new Date(dateIso).getTime();
  return Math.floor(ms / (1000 * 60 * 60 * 24));
}

export function daysUntil(dateIso: string | null): number | null {
  if (!dateIso) return null;
  const ms = new Date(dateIso).getTime() - Date.now();
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

// How long a deployed asset can go without a scan before the dashboard flags
// it as "stale" - worth checking on. Configurable via env at build time isn't
// wired up (this is a client constant), so it's just a sensible default.
export const STALE_SCAN_DAYS = 14;

// How close a lease end date has to be before it's flagged as "ending soon".
export const LEASE_WARNING_DAYS = 3;

export type AssetAlertInput = {
  status: string;
  lastScannedAt: string | null;
  nextInspectionDate: string | null;
  leaseEndDate: string | null;
};

export type AssetAlerts = {
  lastScanDays: number | null;
  isStale: boolean;
  inspectionOverdue: boolean;
  leaseDays: number | null;
  leaseOverdue: boolean;
  leaseEndingSoon: boolean;
  needsAttention: boolean;
};

// Single source of truth for "is this asset worth checking on" - the
// dashboard, asset detail page, and analytics all flag the same three
// conditions (stale scan, overdue inspection, lease overdue/ending soon)
// and previously re-derived them independently, which is how the
// inspection/lease thresholds drifted between screens.
export function getAssetAlerts(input: AssetAlertInput): AssetAlerts {
  const deployed = input.status === "deployed";

  const lastScanDays = daysSince(input.lastScannedAt);
  const isStale = deployed && (lastScanDays === null || lastScanDays >= STALE_SCAN_DAYS);

  const inspectionDays = daysUntil(input.nextInspectionDate);
  const inspectionOverdue = inspectionDays !== null && inspectionDays < 0;

  const leaseDays = daysUntil(input.leaseEndDate);
  const leaseOverdue = deployed && leaseDays !== null && leaseDays < 0;
  const leaseEndingSoon = deployed && leaseDays !== null && leaseDays >= 0 && leaseDays <= LEASE_WARNING_DAYS;

  return {
    lastScanDays,
    isStale,
    inspectionOverdue,
    leaseDays,
    leaseOverdue,
    leaseEndingSoon,
    needsAttention: isStale || inspectionOverdue || leaseOverdue || leaseEndingSoon,
  };
}
