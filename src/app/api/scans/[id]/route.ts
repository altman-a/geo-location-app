import { NextRequest, NextResponse } from "next/server";
import { getScan, updateScan } from "@/lib/assets";
import { saveScanPhoto } from "@/lib/uploads";

// Public, same reasoning as the scan endpoint (see proxy.ts): a field worker
// adding their name or a photo to the scan they just made shouldn't need to
// log in. Scan IDs are random UUIDs, not enumerable in practice.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getScan(id)) {
    return NextResponse.json({ error: "Scan not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const updates: { scannedBy?: string; photoPath?: string } = {};

  if (typeof body?.scannedBy === "string") {
    updates.scannedBy = body.scannedBy.slice(0, 100);
  }

  if (typeof body?.photoDataUrl === "string") {
    const photoPath = saveScanPhoto(body.photoDataUrl);
    if (!photoPath) {
      return NextResponse.json({ error: "Invalid photo" }, { status: 400 });
    }
    updates.photoPath = photoPath;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  const scan = updateScan(id, updates);
  return NextResponse.json({ scan });
}
