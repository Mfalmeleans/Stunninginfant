import { db, dbConfigured } from "./db";

/**
 * Uploaded media lives in Postgres beside the queue. Networks fetch media by
 * URL, so the bytes are served back from /api/social/media/<id>/<name>.<ext>:
 * the id is unguessable and immutable, the name keeps the extension some
 * networks look at.
 */

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 25 * 1024 * 1024;

export const ALLOWED_MEDIA: Record<string, { kind: "image" | "video"; max: number; ext: string }> = {
  "image/jpeg": { kind: "image", max: MAX_IMAGE_BYTES, ext: "jpg" },
  "image/png": { kind: "image", max: MAX_IMAGE_BYTES, ext: "png" },
  "image/webp": { kind: "image", max: MAX_IMAGE_BYTES, ext: "webp" },
  "image/gif": { kind: "image", max: MAX_IMAGE_BYTES, ext: "gif" },
  "video/mp4": { kind: "video", max: MAX_VIDEO_BYTES, ext: "mp4" },
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function mediaConfigured(): boolean {
  return dbConfigured();
}

export function mediaError(file: { type: string; size: number }): string | null {
  const rule = ALLOWED_MEDIA[file.type];
  if (!rule) {
    return "That file type is not supported. Use JPEG, PNG, WebP, GIF or MP4.";
  }
  if (file.size > rule.max) {
    const mb = Math.round(rule.max / (1024 * 1024));
    return `That file is too large. Keep ${rule.kind === "video" ? "video" : "images"} under ${mb} MB.`;
  }
  if (file.size === 0) return "That file is empty.";
  return null;
}

/** A URL-safe file name that still ends in the right extension. */
export function safeName(original: string, mime: string): string {
  const rule = ALLOWED_MEDIA[mime];
  const base = original
    .replace(/\.[a-z0-9]+$/i, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${base || "media"}.${rule?.ext ?? "bin"}`;
}

export function mediaPath(id: string, name: string): string {
  return `/api/social/media/${id}/${name}`;
}

export async function saveMedia(input: {
  bytes: Buffer;
  mime: string;
  name: string;
}): Promise<{ id: string; name: string; kind: "image" | "video" }> {
  if (!dbConfigured()) throw new Error("DATABASE_URL is not set");
  const rule = ALLOWED_MEDIA[input.mime];
  const name = safeName(input.name, input.mime);
  const { rows } = await db().query<{ id: string }>(
    `insert into social_media (mime, name, bytes, size)
     values ($1, $2, $3, $4)
     returning id`,
    [input.mime, name, input.bytes, input.bytes.length],
  );
  return { id: rows[0].id, name, kind: rule?.kind ?? "image" };
}

export async function getMedia(
  id: string,
): Promise<{ mime: string; name: string; bytes: Buffer } | null> {
  if (!UUID.test(id) || !dbConfigured()) return null;
  const { rows } = await db().query<{ mime: string; name: string; bytes: Buffer }>(
    "select mime, name, bytes from social_media where id = $1",
    [id],
  );
  return rows[0] ?? null;
}
