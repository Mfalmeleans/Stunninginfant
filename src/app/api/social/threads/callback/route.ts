import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { exchangeThreadsCode, threadsProfile } from "@/lib/social/threads-oauth";
import { upsertChannel } from "@/lib/social/store";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const denied = url.searchParams.get("error_description");
  const jar = await cookies();
  const expected = jar.get("threads_oauth_state")?.value;

  const back = (query: string) =>
    NextResponse.redirect(new URL(`/desk?${query}`, url.origin));

  if (denied) return back(`error=${encodeURIComponent(denied)}`);
  if (!code || !state || !expected || state !== expected) {
    return back("error=state");
  }

  try {
    const { token, expiresIn } = await exchangeThreadsCode(code);
    const profile = await threadsProfile(token);

    await upsertChannel({
      network: "threads",
      accountId: profile.id,
      name: profile.username ? `@${profile.username}` : "Threads",
      accessToken: token,
      connectedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + expiresIn * 1000).toISOString(),
    });

    const response = back("connected=threads");
    response.cookies.delete("threads_oauth_state");
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown";
    return back(`error=${encodeURIComponent(message)}`);
  }
}
