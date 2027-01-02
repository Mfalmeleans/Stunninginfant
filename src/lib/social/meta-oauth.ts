/**
 * The Meta half of the handshake: send the owner to Facebook, take the code
 * back, trade it for a long-lived token, and read out every Page they admin
 * together with the Instagram account attached to it.
 */

const GRAPH = "https://graph.facebook.com/v23.0";
const DIALOG = "https://www.facebook.com/v23.0/dialog/oauth";

export const META_SCOPES = {
  pages: ["pages_show_list", "pages_read_engagement", "pages_manage_posts"],
  instagram: ["instagram_basic", "instagram_content_publish"],
  threads: ["threads_basic", "threads_content_publish"],
} as const;

// Threads authorises on its own dialog now, so it is deliberately absent here.
export const ALL_META_SCOPES = [
  ...META_SCOPES.pages,
  ...META_SCOPES.instagram,
];

export function redirectUri(): string {
  return (
    process.env.META_REDIRECT_URI?.trim() ||
    "http://localhost:3000/api/social/meta/callback"
  );
}

/** The consent screen URL. `state` is the CSRF token the callback must match. */
export function loginUrl(
  state: string,
  scopes: readonly string[] = ALL_META_SCOPES,
): string {
  const appId = process.env.META_APP_ID?.trim();
  if (!appId) throw new Error("META_APP_ID is not set");

  const url = new URL(DIALOG);
  url.searchParams.set("client_id", appId);
  url.searchParams.set("redirect_uri", redirectUri());
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", scopes.join(","));
  url.searchParams.set("state", state);
  return url.toString();
}

type TokenResponse = {
  access_token?: string;
  expires_in?: number;
  error?: { message: string };
};

export type MetaPage = {
  id: string;
  name: string;
  accessToken: string;
  instagram?: { id: string; username?: string };
};

async function graph<T>(path: string, params: Record<string, string>): Promise<T> {
  const url = new URL(`${GRAPH}${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url, { cache: "no-store" });
  const json = (await res.json()) as T & { error?: { message: string } };
  if (json.error) throw new Error(json.error.message);
  return json;
}

/** Code to a short-lived user token, then straight on to the 60 day one. */
export async function exchangeCode(
  code: string,
): Promise<{ token: string; expiresIn: number }> {
  const appId = process.env.META_APP_ID?.trim();
  const secret = process.env.META_APP_SECRET?.trim();
  if (!appId || !secret) throw new Error("META_APP_ID and META_APP_SECRET are required");

  const short = await graph<TokenResponse>("/oauth/access_token", {
    client_id: appId,
    client_secret: secret,
    redirect_uri: redirectUri(),
    code,
  });
  if (!short.access_token) throw new Error("Meta returned no access token");

  const long = await graph<TokenResponse>("/oauth/access_token", {
    grant_type: "fb_exchange_token",
    client_id: appId,
    client_secret: secret,
    fb_exchange_token: short.access_token,
  });

  return {
    token: long.access_token ?? short.access_token,
    expiresIn: long.expires_in ?? 5184000,
  };
}

/** Every Page the token can act for, with its Page token and linked IG account. */
export async function listPages(userToken: string): Promise<MetaPage[]> {
  const data = await graph<{
    data?: Array<{
      id: string;
      name: string;
      access_token: string;
      instagram_business_account?: { id: string; username?: string };
    }>;
  }>("/me/accounts", {
    access_token: userToken,
    fields: "id,name,access_token,instagram_business_account{id,username}",
    limit: "100",
  });

  return (data.data ?? []).map((page) => ({
    id: page.id,
    name: page.name,
    accessToken: page.access_token,
    instagram: page.instagram_business_account
      ? {
          id: page.instagram_business_account.id,
          username: page.instagram_business_account.username,
        }
      : undefined,
  }));
}
