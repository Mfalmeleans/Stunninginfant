/**
 * Threads is a separate authorisation: its own dialog, its own token, its own
 * graph host. Keeping it here means the Meta module only ever speaks for
 * Pages and Instagram.
 */

const THREADS_GRAPH = "https://graph.threads.net/v1.0";
const THREADS_DIALOG = "https://threads.net/oauth/authorize";

export const THREADS_SCOPES = ["threads_basic", "threads_content_publish"] as const;

export function threadsRedirectUri(): string {
  return (
    process.env.THREADS_REDIRECT_URI?.trim() ||
    "http://localhost:3000/api/social/threads/callback"
  );
}

/** The Threads consent screen. `state` is the CSRF token the callback matches. */
export function threadsLoginUrl(state: string): string {
  const appId = process.env.META_APP_ID?.trim();
  if (!appId) throw new Error("META_APP_ID is not set");

  const url = new URL(THREADS_DIALOG);
  url.searchParams.set("client_id", appId);
  url.searchParams.set("redirect_uri", threadsRedirectUri());
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", THREADS_SCOPES.join(","));
  url.searchParams.set("state", state);
  return url.toString();
}

type Json = Record<string, unknown> & {
  access_token?: string;
  expires_in?: number;
  id?: string;
  username?: string;
  error?: { message?: string };
};

async function read(response: Response): Promise<Json> {
  const json = (await response.json().catch(() => ({}))) as Json;
  if (json.error) throw new Error(json.error.message ?? "Threads rejected the request");
  return json;
}

/**
 * Code to a token. Threads hands back a short-lived one, so it is exchanged
 * immediately for the 60 day token, which is the one worth storing.
 */
export async function exchangeThreadsCode(
  code: string,
): Promise<{ token: string; expiresIn: number }> {
  const appId = process.env.META_APP_ID?.trim();
  const secret = process.env.META_APP_SECRET?.trim();
  if (!appId || !secret) throw new Error("META_APP_ID and META_APP_SECRET are required");

  const body = new URLSearchParams({
    client_id: appId,
    client_secret: secret,
    grant_type: "authorization_code",
    redirect_uri: threadsRedirectUri(),
    code,
  });

  const short = await read(
    await fetch(`${THREADS_GRAPH}/oauth/access_token`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body,
      cache: "no-store",
    }),
  );
  if (!short.access_token) throw new Error("Threads returned no token");

  const long = await read(
    await fetch(
      `${THREADS_GRAPH}/access_token?grant_type=th_exchange_token` +
        `&client_secret=${encodeURIComponent(secret)}` +
        `&access_token=${encodeURIComponent(short.access_token)}`,
      { cache: "no-store" },
    ),
  );

  return {
    token: long.access_token ?? short.access_token,
    expiresIn: long.expires_in ?? short.expires_in ?? 5_184_000,
  };
}

export async function threadsProfile(
  token: string,
): Promise<{ id: string; username?: string }> {
  const json = await read(
    await fetch(
      `${THREADS_GRAPH}/me?fields=id,username&access_token=${encodeURIComponent(token)}`,
      { cache: "no-store" },
    ),
  );
  if (!json.id) throw new Error("Threads returned no profile");
  return { id: String(json.id), username: json.username };
}

/** Threads tokens genuinely expire, so this one has to exist. */
export async function refreshThreadsToken(
  token: string,
): Promise<{ token: string; expiresIn: number }> {
  const json = await read(
    await fetch(
      `${THREADS_GRAPH}/refresh_access_token?grant_type=th_refresh_token` +
        `&access_token=${encodeURIComponent(token)}`,
      { cache: "no-store" },
    ),
  );
  if (!json.access_token) throw new Error("Threads returned no token");

  return { token: json.access_token, expiresIn: json.expires_in ?? 5_184_000 };
}
