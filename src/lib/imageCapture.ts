// Client-only. Downscales a captured photo before it ever leaves the device -
// full-resolution phone photos are several MB, which is slow to upload on a
// weak job-site connection and wasteful to store for what's just a quick
// visual reference.
const MAX_DIMENSION = 1280;
const JPEG_QUALITY = 0.72;

export async function downscaleImageFile(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");
  ctx.drawImage(bitmap, 0, 0, width, height);

  return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
}
