import { NextRequest, NextResponse } from "next/server";
import { assetExists, getAssetWithLocation, recordScan } from "@/lib/assets";

// Public endpoint: reached by anyone scanning the physical QR sticker on an
// asset, so it deliberately does not require the admin passphrase (see
// middleware.ts). It only ever appends a location row for an existing asset.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!assetExists(id)) {
    return NextResponse.json({ error: "Unknown asset" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const scannedBy = typeof body?.scannedBy === "string" ? body.scannedBy.slice(0, 100) : "";
  const locationNote =
    typeof body?.locationNote === "string" ? body.locationNote.trim().slice(0, 500) : "";

  const hasCoords = body?.latitude != null && body?.longitude != null;

  if (hasCoords) {
    const latitude = Number(body.latitude);
    const longitude = Number(body.longitude);
    const accuracy = body?.accuracy == null ? null : Number(body.accuracy);
    const validLat = Number.isFinite(latitude) && latitude >= -90 && latitude <= 90;
    const validLng = Number.isFinite(longitude) && longitude >= -180 && longitude <= 180;

    if (!validLat || !validLng) {
      return NextResponse.json({ error: "Valid latitude/longitude required" }, { status: 400 });
    }

    recordScan({
      assetId: id,
      latitude,
      longitude,
      accuracy: Number.isFinite(accuracy) ? accuracy : null,
      scannedBy,
    });
  } else {
    // GPS wasn't available (permission denied, no fix, etc.) - fall back to a
    // manually typed location so the scan still records something useful.
    if (!locationNote) {
      return NextResponse.json(
        { error: "Provide a location fix or a description of where the asset is" },
        { status: 400 }
      );
    }
    recordScan({ assetId: id, locationNote, scannedBy });
  }

  return NextResponse.json({ asset: getAssetWithLocation(id) });
}
