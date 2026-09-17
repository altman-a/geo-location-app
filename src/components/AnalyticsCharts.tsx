import type { ReactNode } from "react";
import type { CustomerActivity, DailyScanCount, LeaseAlert, NamedCount, StaleAsset, SummaryStats } from "@/lib/analytics";
import { daysSince, daysUntil } from "@/lib/assetStatus";

function StatTile({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="surface-interactive px-4 py-2.5">
      <div className="text-2xl font-extrabold tracking-tight text-neutral-900">{value}</div>
      <div className="text-xs font-bold uppercase tracking-wide text-neutral-500">{label}</div>
    </div>
  );
}

function EmptyState({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-neutral-400">{children}</p>;
}

function DailyScanChart({ daily }: { daily: DailyScanCount[] }) {
  const max = Math.max(1, ...daily.map((d) => d.count));
  const total = daily.reduce((s, d) => s + d.count, 0);

  if (total === 0) {
    return <EmptyState>No scans recorded in the last {daily.length} days.</EmptyState>;
  }

  return (
    <div>
      <div className="flex h-32 items-end gap-[3px]" role="img" aria-label={`Daily scan count over the last ${daily.length} days`}>
        {daily.map((d) => (
          <div
            key={d.date}
            className="group relative flex-1 rounded-t bg-brand-600 transition-colors hover:bg-brand-700"
            style={{ height: `${Math.max(3, (d.count / max) * 100)}%` }}
            title={`${d.date}: ${d.count} scan${d.count === 1 ? "" : "s"}`}
          />
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs text-neutral-400">
        <span>{daily[0]?.date}</span>
        <span>{daily[daily.length - 1]?.date}</span>
      </div>
    </div>
  );
}

function BarList({
  items,
  emptyText,
}: {
  items: { key: string; label: string; value: number; sublabel?: string }[];
  emptyText: string;
}) {
  if (items.length === 0) return <EmptyState>{emptyText}</EmptyState>;
  const max = Math.max(1, ...items.map((i) => i.value));

  return (
    <div className="flex flex-col gap-2.5">
      {items.map((item) => (
        <div key={item.key} className="flex items-center gap-3">
          <div className="w-36 shrink-0" title={item.label}>
            <div className="truncate text-sm text-neutral-700">{item.label}</div>
            {item.sublabel && <div className="truncate text-xs text-neutral-400">{item.sublabel}</div>}
          </div>
          <div className="h-3 flex-1 rounded-full bg-neutral-100">
            <div
              className="h-3 rounded-full bg-brand-600"
              style={{ width: `${Math.max(4, (item.value / max) * 100)}%` }}
              title={`${item.label}: ${item.value}`}
            />
          </div>
          <div className="w-8 shrink-0 text-right text-sm font-semibold text-neutral-700">{item.value}</div>
        </div>
      ))}
    </div>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="surface p-5">
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-neutral-500">{title}</h2>
      {children}
    </div>
  );
}

export default function AnalyticsCharts({
  stats,
  daily,
  topScanners,
  topCustomers,
  stale,
  leaseAlerts,
}: {
  stats: SummaryStats;
  daily: DailyScanCount[];
  topScanners: NamedCount[];
  topCustomers: CustomerActivity[];
  stale: StaleAsset[];
  leaseAlerts: LeaseAlert[];
}) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-3">
        <StatTile label="Total Assets" value={stats.totalAssets} />
        <StatTile label="Total Scans" value={stats.totalScans} />
        <StatTile label="Scans (7d)" value={stats.scansLast7Days} />
        <StatTile label="Scans (30d)" value={stats.scansLast30Days} />
        <StatTile label="Active Scanners (30d)" value={stats.activeScanners} />
      </div>

      <Card title="Scan activity - last 30 days">
        <DailyScanChart daily={daily} />
      </Card>

      <div className="grid gap-5 md:grid-cols-2">
        <Card title="Top scanners">
          <BarList
            items={topScanners.map((s) => ({ key: s.name, label: s.name, value: s.count }))}
            emptyText="No one has entered a name while scanning yet."
          />
        </Card>

        <Card title="Top customers">
          <BarList
            items={topCustomers.map((c) => ({
              key: c.name,
              label: c.name,
              value: c.assetCount,
              sublabel: `${c.totalScans} scan${c.totalScans === 1 ? "" : "s"}`,
            }))}
            emptyText="No assets are assigned to a customer yet."
          />
        </Card>
      </div>

      <Card title="Deployed assets that have gone quiet">
        {stale.length === 0 ? (
          <EmptyState>No deployed assets right now.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                <tr>
                  <th className="whitespace-nowrap py-2 pr-4">Asset</th>
                  <th className="whitespace-nowrap py-2 pr-4">Customer</th>
                  <th className="whitespace-nowrap py-2 pr-4">Last Scanned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {stale.map((a, i) => {
                  const days = daysSince(a.lastScannedAt);
                  return (
                    <tr
                      key={a.id}
                      className={`transition-colors hover:bg-brand-50/60 ${i % 2 === 1 ? "bg-neutral-50/70" : "bg-white"}`}
                    >
                      <td className="max-w-[200px] truncate py-2 pr-4">
                        <a href={`/assets/${a.id}`} className="font-medium text-brand-700 hover:underline">
                          {a.name}
                        </a>
                      </td>
                      <td className="max-w-[160px] truncate py-2 pr-4 text-neutral-600">{a.customerName || "—"}</td>
                      <td className="whitespace-nowrap py-2 pr-4 text-neutral-600">
                        {days === null ? (
                          <span className="font-medium text-red-600">Never scanned</span>
                        ) : (
                          `${days} day${days === 1 ? "" : "s"} ago`
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Leases ending soon or overdue">
        {leaseAlerts.length === 0 ? (
          <EmptyState>No leases ending soon.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                <tr>
                  <th className="whitespace-nowrap py-2 pr-4">Asset</th>
                  <th className="whitespace-nowrap py-2 pr-4">Customer</th>
                  <th className="whitespace-nowrap py-2 pr-4">Lease Ends</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {leaseAlerts.map((a, i) => {
                  const days = daysUntil(a.leaseEndDate);
                  const overdue = days !== null && days < 0;
                  return (
                    <tr
                      key={a.id}
                      className={`transition-colors hover:bg-brand-50/60 ${i % 2 === 1 ? "bg-neutral-50/70" : "bg-white"}`}
                    >
                      <td className="max-w-[200px] truncate py-2 pr-4">
                        <a href={`/assets/${a.id}`} className="font-medium text-brand-700 hover:underline">
                          {a.name}
                        </a>
                      </td>
                      <td className="max-w-[160px] truncate py-2 pr-4 text-neutral-600">{a.customerName || "—"}</td>
                      <td className="whitespace-nowrap py-2 pr-4">
                        {overdue ? (
                          <span className="font-medium text-red-600">Overdue by {Math.abs(days as number)}d</span>
                        ) : (
                          <span className="font-medium text-amber-700">
                            {days === 0 ? "Ends today" : `Ends in ${days}d`}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
