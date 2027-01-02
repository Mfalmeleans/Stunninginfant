/**
 * LinkedIn's half of the handshake. Its own dialog, its own token endpoint,
 * 60 day tokens. What the token can do is decided by the products approved on
 * the app: "Share on LinkedIn" gives openid, profile and w_member_social (a
 * personal profile). A company page and the audience numbers need the
 * Community Management API, which grants a different set of permissions:
 *   rw_organization_admin   find the pages the member administers, followers
 *   w_organization_social   post as the page
 *   r_organization_social   share statistics (impressions, engagement)
 *   r_organization_followers follower counts for mentions
 *   r_basicprofile, w_member_social  the member's own profile and posts
 * The *_feed permissions (w_organization_social_feed and friends) only cover
 * comments, reactions and likes on /socialActions; they cannot create a post.
 *
 * LinkedIn refuses to put Community Management API on an app that carries any
 * other product, so the page setup is a second, dedicated app. That token may
 * not answer /v2/userinfo at all, which is why identity is optional here and
 * the organisation is found from the token's own role ACLs instead.
 */

const AUTHORIZE = "https://www.linkedin.com/oauth/v2/authorization";
const TOKEN = "https://www.linkedin.com/oauth/v2/accessToken";
const API = "https://api.linkedin.com";

export const LINKEDIN_DEFAULT_SCOPES = ["openid", "profile", "w_member_social"] as const;

type Json = Record<string, unknown> & { error?: string; error_description?: string; message?: string };

export function linkedinConfigured(): boolean {
  return Boolean(
    process.env.LINKEDIN_CLIENT_ID?.trim() && process.env.LINKEDIN_CLIENT_SECRET?.trim(),
  );
}

export function linkedinScopes(): string[] {
  const configured = process.env.LINKEDIN_SCOPES?.trim();
  if (configured) return configured.split(/[\s,]+/).filter(Boolean);
  return [...LINKEDIN_DEFAULT_SCOPES];
}

/**
 * LinkedIn wants an exact match on the redirect URL, so this must be the same
 * string in the consent screen and in the token exchange. Set
 * LINKEDIN_REDIRECT_URI to pin it; otherwise it follows the origin the owner
 * reached the desk on.
 */
export function linkedinRedirectUri(origin: string): string {
  const pinned = process.env.LINKEDIN_REDIRECT_URI?.trim();
  if (pinned) return pinned;
  return `${origin.replace(/\/+$/, "")}/api/social/linkedin/callback`;
}

export function linkedinLoginUrl(state: string, origin: string): string {
  const clientId = process.env.LINKEDIN_CLIENT_ID?.trim();
  if (!clientId) throw new Error("LINKEDIN_CLIENT_ID is not set");

  const url = new URL(AUTHORIZE);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", linkedinRedirectUri(origin));
  url.searchParams.set("state", state);
  url.searchParams.set("scope", linkedinScopes().join(" "));
  return url.toString();
}

export async function exchangeLinkedinCode(
  code: string,
  origin: string,
): Promise<{ token: string; expiresIn: number; refreshToken: string | null }> {
  const clientId = process.env.LINKEDIN_CLIENT_ID?.trim();
  const secret = process.env.LINKEDIN_CLIENT_SECRET?.trim();
  if (!clientId || !secret) {
    throw new Error("LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET are required");
  }

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: linkedinRedirectUri(origin),
    client_id: clientId,
    client_secret: secret,
  });

  const response = await fetch(TOKEN, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });
  const json = (await response.json().catch(() => ({}))) as Json;
  if (!response.ok || !json.access_token) {
    throw new Error(
      String(json.error_description ?? json.error ?? `LinkedIn token endpoint answered HTTP ${response.status}`),
    );
  }

  return {
    token: String(json.access_token),
    expiresIn: Number(json.expires_in ?? 5_184_000),
    refreshToken: json.refresh_token ? String(json.refresh_token) : null,
  };
}

async function api<T>(url: string, token: string): Promise<T> {
  const response = await fetch(url, {
    headers: {
      authorization: `Bearer ${token}`,
      "linkedin-version": "202506",
      "x-restli-protocol-version": "2.0.0",
    },
    cache: "no-store",
  });
  const json = (await response.json().catch(() => ({}))) as T & Json;
  if (!response.ok) {
    throw new Error(String(json.message ?? json.error_description ?? json.error ?? `LinkedIn answered HTTP ${response.status}`));
  }
  return json;
}

export type LinkedinIdentity = { sub: string; name: string };

/**
 * The member behind the token. OpenID userinfo first (Share app, openid
 * profile); a Community Management app has no sign-in product but does have
 * r_basicprofile, so /v2/me answers instead.
 */
export async function linkedinIdentity(token: string): Promise<LinkedinIdentity> {
  try {
    const json = await api<{ sub?: string; name?: string; given_name?: string; family_name?: string }>(
      `${API}/v2/userinfo`,
      token,
    );
    if (json.sub) {
      const name =
        json.name?.trim() ||
        [json.given_name, json.family_name].filter(Boolean).join(" ").trim() ||
        "LinkedIn profile";
      return { sub: json.sub, name };
    }
  } catch {
    // fall through to r_basicprofile
  }

  const me = await api<{ id?: string; localizedFirstName?: string; localizedLastName?: string }>(
    `${API}/v2/me`,
    token,
  );
  if (!me.id) throw new Error("LinkedIn returned no member id");
  const name = [me.localizedFirstName, me.localizedLastName].filter(Boolean).join(" ").trim() || "LinkedIn profile";
  return { sub: me.id, name };
}

/**
 * The member behind the token, or null when the app has no sign-in product
 * (a Community Management API only app). Not an error: the page is the channel.
 */
export async function linkedinIdentityOrNull(token: string): Promise<LinkedinIdentity | null> {
  try {
    return await linkedinIdentity(token);
  } catch {
    return null;
  }
}

export type LinkedinOrganization = { id: string; name: string };

/**
 * Company pages this member administers. Without the Community Management
 * API scope LinkedIn refuses the call; that is reported as a note, not thrown,
 * so a personal-profile connection still completes.
 */
export async function linkedinOrganizations(
  token: string,
): Promise<{ organizations: LinkedinOrganization[]; note?: string }> {
  try {
    const json = await api<{
      elements?: Array<{
        organizationalTarget?: string;
        "organizationalTarget~"?: { id?: number | string; localizedName?: string };
      }>;
    }>(
      `${API}/v2/organizationalEntityAcls?q=roleAssignee&role=ADMINISTRATOR&projection=(elements*(organizationalTarget~(id,localizedName)))`,
      token,
    );

    const organizations = (json.elements ?? [])
      .map((element) => {
        const target = element["organizationalTarget~"] ?? {};
        const id =
          target.id !== undefined
            ? String(target.id)
            : String(element.organizationalTarget ?? "").split(":").pop() ?? "";
        return { id, name: target.localizedName?.trim() || `Organization ${id}` };
      })
      .filter((organization) => organization.id);

    return { organizations };
  } catch (error) {
    return { organizations: [], note: error instanceof Error ? error.message : "unknown" };
  }
}
