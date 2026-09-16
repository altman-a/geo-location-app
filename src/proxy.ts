import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME, checkSessionCookie } from "@/lib/auth";

// Public: anyone with a physical QR sticker can open the scan-landing page and
// submit a location. Everything else (the dashboard, asset admin) requires the
// shared passphrase set via ADMIN_PASSPHRASE.
const PUBLIC_PREFIXES = ["/a/", "/login", "/_next", "/favicon.ico", "/icon", "/apple-icon", "/api/uploads/"];
const PUBLIC_EXACT = new Set(["/api/login"]);

function isPublicScanApi(pathname: string): boolean {
  // /api/assets/<id>/scan
  return /^\/api\/assets\/[^/]+\/scan\/?$/.test(pathname);
}

function isPublicScanUpdateApi(pathname: string): boolean {
  // /api/scans/<id> - adding a name/photo to a scan already made
  return /^\/api\/scans\/[^/]+\/?$/.test(pathname);
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (
    PUBLIC_EXACT.has(pathname) ||
    PUBLIC_PREFIXES.some((p) => pathname.startsWith(p)) ||
    isPublicScanApi(pathname) ||
    isPublicScanUpdateApi(pathname)
  ) {
    return NextResponse.next();
  }

  const cookie = req.cookies.get(COOKIE_NAME)?.value;
  if (await checkSessionCookie(cookie)) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const loginUrl = new URL("/login", req.url);
  loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
