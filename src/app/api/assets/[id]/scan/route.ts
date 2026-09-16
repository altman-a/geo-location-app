import { NextRequest, NextResponse } from "next/server";
import { assetExists, getAssetWithLocation, recordScan } from "@/lib/assets";
import { geocodeAddress, reverseGeocode } from "@/lib/geocode";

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

    const locationNote = (await reverseGeocode(latitude, longitude)) ?? "";

    recordScan({
      assetId: id,
      latitude,
      longitude,
      accuracy: Number.isFinite(accuracy) ? accuracy : null,
      locationNote,
      scannedBy,
    });
  } else {
    // GPS wasn't available (permission denied, no fix, etc.) - fall back to a
    // typed address. Try to geocode it so it still shows up as a map pin;
    // if that fails, at least the address text gets recorded.
    const address = typeof body?.address === "string" ? body.address.trim().slice(0, 300) : "";
    const details = typeof body?.details === "string" ? body.details.trim().slice(0, 300) : "";

    if (!address) {
      return NextResponse.json(
        { error: "Provide a location fix or an address" },
        { status: 400 }
      );
    }

    const locationNote = details ? `${address} — ${details}` : address;
    const geocoded = await geocodeAddress(address);

    recordScan({
      assetId: id,
      latitude: geocoded?.latitude,
      longitude: geocoded?.longitude,
      locationNote,
      scannedBy,
    });
  }

  return NextResponse.json({ asset: getAssetWithLocation(id) });
}
