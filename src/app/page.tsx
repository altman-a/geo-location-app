import Nav from "@/components/Nav";
import DashboardClient from "@/components/DashboardClient";
import { listAssets } from "@/lib/assets";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const assets = listAssets();

  return (
    <div className="min-h-screen bg-neutral-100">
      <Nav />
      <main className="mx-auto max-w-[1600px] px-4 py-8">
        <p className="eyebrow">Dashboard</p>
        <h1 className="mb-5 text-3xl font-extrabold tracking-tight text-neutral-900">Assets ({assets.length})</h1>
        <DashboardClient assets={assets} />
      </main>
    </div>
  );
}
