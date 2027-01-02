/**
 * One login, two management systems.
 *
 * A CMS session is enough for the desk, but the desk's own guard is a signed
 * cookie that the edge proxy can check without a database. So a CMS visitor
 * arrives here once: Payload verifies its own JWT, and a desk session is
 * minted from it. After that every desk page and API route behaves exactly as
 * it did before, and the shared password remains a fallback.
 */
import { NextResponse, type NextRequest } from "next/server";
import { headers } from "next/headers";
import { getPayload } from "payload";
import config from "@payload-config";
import { ADMIN_COOKIE, adminConfigured, createSession } from "@/lib/social/auth";

export async function GET(request: NextRequest) {
  const next = request.nextUrl.searchParams.get("next") ?? "/desk";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/desk";

  const back = new URL("/desk/login", request.nextUrl.origin);
  if (safeNext !== "/desk") back.searchParams.set("next", safeNext);

  try {
    const payload = await getPayload({ config });
    const { user } = await payload.auth({ headers: await headers() });
    if (!user) return NextResponse.redirect(back);
  } catch {
    return NextResponse.redirect(back);
  }

  const response = NextResponse.redirect(new URL(safeNext, request.nextUrl.origin));
  const session = await createSession();
  response.cookies.set(ADMIN_COOKIE, session.value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: session.maxAge,
  });
  return response;
}
