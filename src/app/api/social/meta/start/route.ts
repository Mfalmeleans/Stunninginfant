import { NextResponse } from "next/server";
import { loginUrl } from "@/lib/social/meta-oauth";

/**
 * Step one of connecting Meta: mint a state value, keep it in an httpOnly
 * cookie, and send the owner to the consent screen.
 */
export async function GET(request: Request) {
  const state = crypto.randomUUID();
  const response = NextResponse.redirect(loginUrl(state));
  response.cookies.set("meta_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: new URL(request.url).protocol === "https:",
    path: "/",
    maxAge: 600,
  });
  return response;
}
