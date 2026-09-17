import { NextRequest, NextResponse } from "next/server";
import { deleteAsset, getAssetScans, getAssetWithLocation, isAssetStatus, updateAsset } from "@/lib/assets";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const asset = getAssetWithLocation(id);
  if (!asset) {
    return NextResponse.json({ error: "Asset not found" }, { status: 404 });
  }
  return NextResponse.json({ asset, scans: getAssetScans(id) });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getAssetWithLocation(id)) {
    return NextResponse.json({ error: "Asset not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  if (body?.status !== undefined && !isAssetStatus(body.status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const asset = updateAsset(id, {
    name: typeof body?.name === "string" ? body.name : undefined,
    assetType: typeof body?.assetType === "string" ? body.assetType : undefined,
    notes: typeof body?.notes === "string" ? body.notes : undefined,
    customerName: typeof body?.customerName === "string" ? body.customerName : undefined,
    siteReference: typeof body?.siteReference === "string" ? body.siteReference : undefined,
    status: typeof body?.status === "string" ? body.status : undefined,
    nextInspectionDate:
      body?.nextInspectionDate === null || typeof body?.nextInspectionDate === "string"
        ? body.nextInspectionDate
        : undefined,
    leaseEndDate:
      body?.leaseEndDate === null || typeof body?.leaseEndDate === "string" ? body.leaseEndDate : undefined,
    quantity: typeof body?.quantity === "number" ? body.quantity : undefined,
  });

  return NextResponse.json({ asset: getAssetWithLocation(id) ?? asset });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const asset = getAssetWithLocation(id);
  if (!asset) {
    return NextResponse.json({ error: "Asset not found" }, { status: 404 });
  }
  deleteAsset(id);
  return NextResponse.json({ ok: true });
}
