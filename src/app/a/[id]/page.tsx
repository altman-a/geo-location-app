import { notFound } from "next/navigation";
import { getAssetWithLocation } from "@/lib/assets";
import ScanClient from "@/components/ScanClient";

export const dynamic = "force-dynamic";

export default async function ScanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const asset = getAssetWithLocation(id);

  if (!asset) {
    notFound();
  }

  return <ScanClient assetId={asset.id} assetName={asset.name} />;
}
