import crypto from "node:crypto";

// Crockford base32: excludes I, L, O, U to avoid handwriting/OCR ambiguity.
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export function generateAssetId(): string {
  const bytes = crypto.randomBytes(8);
  let out = "";
  for (const b of bytes) {
    out += ALPHABET[b % ALPHABET.length];
  }
  return out;
}

export function formatAssetId(id: string): string {
  return id.length === 8 ? `${id.slice(0, 4)}-${id.slice(4)}` : id;
}

export function normalizeAssetId(input: string): string {
  return input.replace(/[^A-Z0-9]/gi, "").toUpperCase();
}
