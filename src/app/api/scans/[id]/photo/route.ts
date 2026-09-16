import { NextRequest, NextResponse } from "next/server";
import { attachScanPhoto, getScan } from "@/lib/assets";
import { saveScanPhoto } from "@/lib/uploads";

// Public, same reasoning as the scan endpoint (see proxy.ts): a field worker
// attaching a photo to the scan they just made shouldn't need to log in.
// Scan IDs are random UUIDs, not enumerable in practice.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getScan(id)) {
    return NextResponse.json({ error: "Scan not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const photoPath =
    typeof body?.photoDataUrl === "string" ? saveScanPhoto(body.photoDataUrl) : null;

  if (!photoPath) {
    return NextResponse.json({ error: "Invalid photo" }, { status: 400 });
  }

  const scan = attachScanPhoto(id, photoPath);
  return NextResponse.json({ scan });
}
