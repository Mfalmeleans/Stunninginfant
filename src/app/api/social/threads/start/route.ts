import { NextResponse } from "next/server";
import { threadsLoginUrl } from "@/lib/social/threads-oauth";

export async function GET(request: Request) {
  const origin = new URL(request.url).origin;

  try {
    const state = crypto.randomUUID();
    const response = NextResponse.redirect(threadsLoginUrl(state));
    response.cookies.set("threads_oauth_state", state, {
      httpOnly: true,
      sameSite: "lax",
      secure: new URL(request.url).protocol === "https:",
      path: "/",
      maxAge: 600,
    });
    return response;
  } catch (error) {
    // Missing app credentials should land back on the page, not on a 500.
    const message = error instanceof Error ? error.message : "unknown";
    return NextResponse.redirect(
      new URL(`/desk?error=${encodeURIComponent(message)}`, origin),
    );
  }
}
