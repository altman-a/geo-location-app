import { notFound } from "next/navigation";
import Nav from "@/components/Nav";
import AssetDetailClient from "@/components/AssetDetailClient";
import PrintLabel from "@/components/PrintLabel";
import { getAssetScans, getAssetWithLocation } from "@/lib/assets";
import { assetScanUrl, qrDataUrl } from "@/lib/qr";
import { formatAssetId } from "@/lib/ids";

export const dynamic = "force-dynamic";

export default async function AssetDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const asset = getAssetWithLocation(id);
  if (!asset) notFound();

  const scans = getAssetScans(id);
  const scanUrl = await assetScanUrl(asset.id);
  const qr = await qrDataUrl(scanUrl);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="print:hidden">
        <Nav />
      </div>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-6 print:block">
          <div className="print:hidden">
            <p className="text-sm font-medium uppercase tracking-wide text-brand-600">
              {asset.asset_type || "Asset"}
            </p>
            <h1 className="text-2xl font-bold text-slate-900">{asset.name}</h1>
            <p className="font-mono text-xs text-slate-400">{formatAssetId(asset.id)}</p>
          </div>
          <PrintLabel
            assetId={formatAssetId(asset.id)}
            assetName={asset.name}
            assetType={asset.asset_type}
            qrDataUrl={qr}
            scanUrl={scanUrl}
          />
        </div>

        <div className="print:hidden">
          <AssetDetailClient assetId={asset.id} assetName={asset.name} scans={scans} />
        </div>
      </main>
    </div>
  );
}
