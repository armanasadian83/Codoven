import { NextResponse, type NextRequest } from "next/server";
import { readAdminEntry } from "./lib/admin/server-entry";
import { notFoundDocument } from "./lib/not-found";

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const entry = readAdminEntry();
  const legacy = pathname === "/admin" || pathname.startsWith("/admin/");
  const matches = entry !== null && (pathname === `/${entry}` || pathname.startsWith(`/${entry}/`));
  // A complete HTML body prevents Chrome from substituting its own error page.
  const response = legacy || !matches
    ? new NextResponse(notFoundDocument(), { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } })
    : NextResponse.next();
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

// Match the shape of an entry, never the configured secret itself.
export const config = { matcher: ["/admin/:path*", "/portal-:entry/:path*"] };
