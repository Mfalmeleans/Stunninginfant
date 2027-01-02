import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  exchangeLinkedinCode,
  linkedinIdentityOrNull,
  linkedinOrganizations,
} from "@/lib/social/linkedin-oauth";
import { keepOnlyChannel, upsertChannel } from "@/lib/social/store";

/**
 * Step two: check the state, trade the code for the 60 day token, and store
 * one LinkedIn channel. A company page the member administers wins over the
 * personal profile, because that is what a studio publishes as; the desk
 * targets one channel per network, so the other is dropped. A Community
 * Management API app (the only way to get the page scopes) may not answer
 * userinfo at all, so the member profile is optional and the page is the
 * channel on its own.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const denied = url.searchParams.get("error_description") ?? url.searchParams.get("error");
  const jar = await cookies();
  const expected = jar.get("linkedin_oauth_state")?.value;

  const back = (query: string) =>
    NextResponse.redirect(new URL(`/desk?${query}`, url.origin));

  if (denied) return back(`error=${encodeURIComponent(denied)}`);
  if (!code || !state || !expected || state !== expected) return back("error=state");

  try {
    const { token, expiresIn } = await exchangeLinkedinCode(code, url.origin);
    const identity = await linkedinIdentityOrNull(token);
    const { organizations, note } = await linkedinOrganizations(token);
    const page = organizations[0];

    if (!page && !identity) {
      throw new Error(
        `LinkedIn returned no company page and no member profile${note ? ` (${note})` : ""}. Check the app is verified against the Stunning Infant page and you are an admin of it.`,
      );
    }

    const connectedAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

    const channel = page
      ? { accountId: `urn:li:organization:${page.id}`, name: page.name }
      : { accountId: `urn:li:person:${identity!.sub}`, name: identity!.name };

    await upsertChannel({
      network: "linkedin",
      accountId: channel.accountId,
      name: channel.name,
      accessToken: token,
      connectedAt,
      expiresAt,
    });
    await keepOnlyChannel("linkedin", channel.accountId);

    const asPage = page ? "organization" : "person";
    const suffix = note && !page ? `&note=${encodeURIComponent(note.slice(0, 160))}` : "";
    const response = back(`connected=linkedin&as=${asPage}${suffix}`);
    response.cookies.delete("linkedin_oauth_state");
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown";
    return back(`error=${encodeURIComponent(message)}`);
  }
}
