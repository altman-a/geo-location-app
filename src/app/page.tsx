import Nav from "@/components/Nav";
import DashboardClient from "@/components/DashboardClient";
import { listAssets } from "@/lib/assets";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const assets = listAssets();

  return (
    <div className="min-h-screen bg-gray-50">
      <Nav />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <h1 className="mb-4 text-xl font-semibold">Assets ({assets.length})</h1>
        <DashboardClient assets={assets} />
      </main>
    </div>
  );
}
