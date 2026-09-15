// Uses Web Crypto (available in both the Node.js and Edge runtimes) instead
// of node:crypto so this file works when imported from middleware.

const COOKIE_NAME = "arrco_session";
const encoder = new TextEncoder();

function secret(): string {
  return process.env.SESSION_SECRET || process.env.ADMIN_PASSPHRASE || "dev-only-insecure-secret";
}

function passphrase(): string {
  return process.env.ADMIN_PASSPHRASE || "";
}

async function hmacHex(key: string, message: string): Promise<string> {
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function expectedSessionToken(): Promise<string> {
  return hmacHex(secret(), passphrase());
}

export function checkPassphrase(input: string): boolean {
  const expected = passphrase();
  if (!expected) return false; // auth not configured -> deny, forces explicit setup
  return constantTimeEqual(expected, input);
}

export async function checkSessionCookie(value: string | undefined): Promise<boolean> {
  if (!value) return false;
  const expected = await expectedSessionToken();
  return constantTimeEqual(expected, value);
}

export { COOKIE_NAME };
