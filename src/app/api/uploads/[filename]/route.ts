import { NextRequest, NextResponse } from "next/server";
import { readUploadedPhoto } from "@/lib/uploads";

// Public: scan-photo thumbnails are shown on the (also public) scan
// confirmation page, so this needs to be reachable without the admin
// passphrase. Filenames are random UUIDs, not enumerable in practice.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ filename: string }> }) {
  const { filename } = await params;
  const photo = readUploadedPhoto(filename);
  if (!photo) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(photo), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}
