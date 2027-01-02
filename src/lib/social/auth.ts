/**
 * One shared password guards the social desk. There is no user table in this
 * repo, so the dashboard gets a signed, httpOnly cookie instead of a login
 * system: the cookie carries an expiry and an HMAC of it, keyed by the
 * password itself. Changing ADMIN_PASSWORD ends every existing session.
 *
 * Web Crypto only, so the same file runs in the proxy and in server actions.
 */

export const ADMIN_COOKIE = "si_admin";
export const SESSION_SECONDS = 12 * 60 * 60;

const encoder = new TextEncoder();

/**
 * The desk password is optional once the CMS is running: a CMS login can open
 * the desk, and the session key then comes from PAYLOAD_SECRET. Setting
 * ADMIN_PASSWORD keeps the standalone password door working as a fallback.
 */
export function adminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD?.trim() || process.env.PAYLOAD_SECRET?.trim());
}

function secret(): string {
  const value = process.env.ADMIN_PASSWORD?.trim() || process.env.PAYLOAD_SECRET?.trim();
  if (!value) throw new Error("Neither ADMIN_PASSWORD nor PAYLOAD_SECRET is set");
  return value;
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function hmac(message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return toHex(await crypto.subtle.sign("HMAC", key, encoder.encode(message)));
}

/** Length is fixed by the caller, so this only has to keep the compare flat. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function createSession(
  now = Date.now(),
): Promise<{ value: string; maxAge: number }> {
  const expires = Math.floor(now / 1000) + SESSION_SECONDS;
  const signature = await hmac(`session:v1:${expires}`);
  return { value: `${expires}.${signature}`, maxAge: SESSION_SECONDS };
}

export async function verifySession(
  value: string | undefined | null,
  now = Date.now(),
): Promise<boolean> {
  if (!value || !adminConfigured()) return false;
  const [expiresRaw, signature] = value.split(".");
  const expires = Number(expiresRaw);
  if (!signature || !Number.isFinite(expires) || expires * 1000 < now) return false;
  const expected = await hmac(`session:v1:${expires}`);
  return safeEqual(signature, expected);
}

/** Both sides are hashed first, so the compare never sees the real password. */
export async function checkPassword(given: string): Promise<boolean> {
  if (!adminConfigured()) return false;
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(given)),
    crypto.subtle.digest("SHA-256", encoder.encode(secret())),
  ]);
  return safeEqual(toHex(a), toHex(b));
}
