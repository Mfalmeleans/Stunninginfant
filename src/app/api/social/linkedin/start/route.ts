import { NextResponse } from "next/server";
import { linkedinConfigured, linkedinLoginUrl } from "@/lib/social/linkedin-oauth";

/** Step one: mint a state value, keep it in an httpOnly cookie, go to LinkedIn. */
export async function GET(request: Request) {
  const origin = new URL(request.url).origin;

  try {
    if (!linkedinConfigured()) {
      throw new Error("LinkedIn is not configured: set LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET");
    }
    const state = crypto.randomUUID();
    const response = NextResponse.redirect(linkedinLoginUrl(state, origin));
    response.cookies.set("linkedin_oauth_state", state, {
      httpOnly: true,
      sameSite: "lax",
      secure: new URL(request.url).protocol === "https:",
      path: "/",
      maxAge: 600,
    });
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown";
    return NextResponse.redirect(
      new URL(`/desk?error=${encodeURIComponent(message)}`, origin),
    );
  }
}
