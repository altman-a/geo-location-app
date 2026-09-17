import Nav from "@/components/Nav";
import AnalyticsCharts from "@/components/AnalyticsCharts";
import {
  getDailyScanCounts,
  getLeaseAlerts,
  getStaleDeployedAssets,
  getSummaryStats,
  getTopCustomers,
  getTopScanners,
} from "@/lib/analytics";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const stats = getSummaryStats();
  const daily = getDailyScanCounts(30);
  const topScanners = getTopScanners(8);
  const topCustomers = getTopCustomers(8);
  const stale = getStaleDeployedAssets(10);
  const leaseAlerts = getLeaseAlerts(10);

  return (
    <div className="min-h-screen bg-neutral-100">
      <Nav />
      <main className="mx-auto max-w-[1600px] px-4 py-8">
        <p className="eyebrow">Insights</p>
        <h1 className="mb-5 text-3xl font-extrabold tracking-tight text-neutral-900">Analytics</h1>
        <AnalyticsCharts
          stats={stats}
          daily={daily}
          topScanners={topScanners}
          topCustomers={topCustomers}
          stale={stale}
          leaseAlerts={leaseAlerts}
        />
      </main>
    </div>
  );
}
