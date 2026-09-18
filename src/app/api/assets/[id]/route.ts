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
  const current = getAssetWithLocation(id);
  if (!current) {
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

  // A PATCH only ever touches asset columns, never scan/location data, so
  // the location fields already fetched above are still current - no need
  // for a second getAssetWithLocation round-trip just to re-attach them.
  return NextResponse.json({
    asset: asset
      ? {
          ...asset,
          latitude: current.latitude,
          longitude: current.longitude,
          accuracy: current.accuracy,
          location_note: current.location_note,
          photo_path: current.photo_path,
          scanned_by: current.scanned_by,
          scanned_at: current.scanned_at,
          scan_count: current.scan_count,
        }
      : current,
  });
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
