import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, adminConfigured, verifySession } from "@/lib/social/auth";
const PAYLOAD_COOKIE = "payload-token";

/**
 * The social desk and the connect routes behind one signed cookie.
 *
 * - /desk/*        browser pages; sent to the door when locked
 * - /api/social/meta/*     OAuth start + callback (same browser holds the cookie)
 * - /api/social/threads/*  same
 * - /api/social/linkedin/* same
 *
 * /api/social/export is here because it reads the queue for the desk.
 * Not here on purpose: /api/social/run and /api/social/insights/run carry
 * their own CRON_SECRET, and /api/social/media/* has to stay public because
 * the networks fetch from it.
 */

const PUBLIC_PATHS = ["/desk/login", "/desk/handoff"];

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))) {
    return NextResponse.next();
  }

  const configured = adminConfigured();
  const deskSession =
    configured && (await verifySession(request.cookies.get(ADMIN_COOKIE)?.value));
  if (deskSession) return NextResponse.next();

  // A CMS login is a valid key too. Its JWT is verified by Payload itself in
  // /desk/handoff, which mints the desk cookie; the proxy only forwards there.
  const cmsCookie = request.cookies.get(PAYLOAD_COOKIE)?.value;
  if (cmsCookie && pathname !== "/desk/handoff") {
    const handoff = new URL("/desk/handoff", request.nextUrl);
    handoff.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(handoff);
  }

  // API callers get a plain refusal; browsers are sent to the door.
  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      { error: configured ? "unauthorised" : "admin is not configured" },
      { status: configured ? 401 : 503 },
    );
  }

  const url = request.nextUrl.clone();
  url.pathname = "/desk/login";
  url.search = "";
  if (configured) url.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    "/desk/:path*",
    "/api/social/meta/:path*",
    "/api/social/threads/:path*",
    "/api/social/linkedin/:path*",
    "/api/social/export",
    "/api/social/leads/:path*",
  ],
};
