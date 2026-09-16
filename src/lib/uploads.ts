import fs from "node:fs";
import path from "node:path";

const UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(process.cwd(), "data", "uploads");
const MAX_DATA_URL_LENGTH = 8_000_000; // ~6MB decoded, generous for a downscaled JPEG

// Filenames are random UUIDs, not user input, but this still guards against a
// malformed value ever reaching the filesystem.
const SAFE_FILENAME = /^[a-f0-9-]+\.jpg$/;

export function isSafeUploadFilename(name: string): boolean {
  return SAFE_FILENAME.test(name);
}

export function saveScanPhoto(dataUrl: string): string | null {
  if (typeof dataUrl !== "string" || dataUrl.length > MAX_DATA_URL_LENGTH) return null;

  // The scan page always re-encodes captured photos to JPEG client-side
  // before sending, so the saved filename extension can stay consistent.
  const match = /^data:image\/jpe?g;base64,(.+)$/.exec(dataUrl);
  if (!match) return null;

  const buffer = Buffer.from(match[1], "base64");
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });

  const filename = `${crypto.randomUUID()}.jpg`;
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);

  return filename;
}

export function readUploadedPhoto(filename: string): Buffer | null {
  if (!isSafeUploadFilename(filename)) return null;
  try {
    // This app is self-hosted as a long-running Node server (see README), so
    // Next's serverless-bundle file-tracing optimization doesn't apply here;
    // the dynamic path is intentional (UPLOADS_DIR is an env-configurable
    // runtime data directory, not a build-time asset).
    return fs.readFileSync(path.join(/* turbopackIgnore: true */ UPLOADS_DIR, filename));
  } catch {
    return null;
  }
}
