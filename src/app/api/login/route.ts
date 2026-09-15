import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME, checkPassphrase, expectedSessionToken } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const passphrase = typeof body?.passphrase === "string" ? body.passphrase : "";

  if (!checkPassphrase(passphrase)) {
    return NextResponse.json({ error: "Incorrect passphrase" }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, await expectedSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
