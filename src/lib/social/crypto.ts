import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Access tokens at rest. AES-256-GCM with a key from SOCIAL_TOKEN_KEY (32
 * bytes, base64). Without a key the value is stored as it arrived; reads
 * accept both forms, so rows written before the key existed keep working.
 */
const PREFIX = "v1";

function key(): Buffer | null {
  const raw = process.env.SOCIAL_TOKEN_KEY?.trim();
  if (!raw) return null;
  const buf = Buffer.from(raw, "base64");
  return buf.length === 32 ? buf : null;
}

export function tokensEncrypted(): boolean {
  return key() !== null;
}

export function encryptToken(plain: string): string {
  const k = key();
  if (!k) return plain;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", k, iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [
    PREFIX,
    iv.toString("base64"),
    cipher.getAuthTag().toString("base64"),
    enc.toString("base64"),
  ].join(":");
}

export function decryptToken(stored: string): string {
  if (!stored.startsWith(`${PREFIX}:`)) return stored;
  const k = key();
  if (!k) {
    throw new Error("SOCIAL_TOKEN_KEY is not set, so stored tokens cannot be read");
  }
  const [, ivB64, tagB64, dataB64] = stored.split(":");
  const decipher = createDecipheriv("aes-256-gcm", k, Buffer.from(ivB64, "base64"));
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));
  return Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64")),
    decipher.final(),
  ]).toString("utf8");
}
