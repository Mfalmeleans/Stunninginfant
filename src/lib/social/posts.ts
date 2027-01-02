import { db, dbConfigured } from "./db";
import type { PostStatus, ScheduledPost } from "./queue";

export type { PostStatus, PostState, ScheduledPost } from "./queue";
export { postState, canChange } from "./queue";

/**
 * The queue the worker claims from. Kept beside the channel store because both
 * speak to the same database and the same connection settings.
 */

export function postsConfigured(): boolean {
  return dbConfigured();
}

type Row = {
  id: string;
  caption: string;
  overrides: Record<string, string> | null;
  media_url: string | null;
  targets: string[];
  scheduled_at: Date;
  status: Record<string, PostStatus> | null;
};

export async function listPosts(limit = 20): Promise<ScheduledPost[]> {
  if (!postsConfigured()) return [];
  const { rows } = await db().query<Row>(
    `select id, caption, overrides, media_url, targets, scheduled_at, status
       from social_posts
      order by scheduled_at desc
      limit $1`,
    [limit],
  );
  return rows.map((row) => ({
    id: row.id,
    caption: row.caption,
    overrides: row.overrides ?? {},
    mediaUrl: row.media_url,
    targets: row.targets ?? [],
    scheduledAt: row.scheduled_at.toISOString(),
    status: row.status ?? {},
  }));
}

export async function createPost(input: {
  caption: string;
  overrides?: Record<string, string>;
  mediaUrl: string | null;
  targets: string[];
  scheduledAt: string;
}): Promise<string> {
  if (!postsConfigured()) throw new Error("DATABASE_URL is not set");
  const { rows } = await db().query<{ id: string }>(
    `insert into social_posts (caption, overrides, media_url, targets, scheduled_at)
     values ($1, $2, $3, $4, $5)
     returning id`,
    [
      input.caption,
      JSON.stringify(input.overrides ?? {}),
      input.mediaUrl,
      input.targets,
      input.scheduledAt,
    ],
  );
  return rows[0].id;
}

/**
 * Editing and cancelling are only allowed while nothing has gone out and the
 * worker is not holding the row. Both guards live in the SQL so a race with
 * the worker loses rather than half-applying.
 */
const UNTOUCHED = `
  coalesce(lease_until, '-infinity'::timestamptz) < now()
  and not exists (
    select 1 from jsonb_each(coalesce(status, '{}'::jsonb)) as s(key, value)
     where value->>'state' = 'sent'
  )`;

export async function updatePost(
  id: string,
  input: {
    caption: string;
    overrides: Record<string, string>;
    mediaUrl: string | null;
    targets: string[];
    scheduledAt: string;
  },
): Promise<boolean> {
  if (!postsConfigured()) throw new Error("DATABASE_URL is not set");
  const { rowCount } = await db().query(
    `update social_posts
        set caption = $2,
            overrides = $3,
            media_url = $4,
            targets = $5,
            scheduled_at = $6,
            status = '{}'::jsonb
      where id = $1 and ${UNTOUCHED}`,
    [
      id,
      input.caption,
      JSON.stringify(input.overrides),
      input.mediaUrl,
      input.targets,
      input.scheduledAt,
    ],
  );
  return (rowCount ?? 0) > 0;
}

export async function cancelPost(id: string): Promise<boolean> {
  if (!postsConfigured()) throw new Error("DATABASE_URL is not set");
  const { rowCount } = await db().query(
    `delete from social_posts where id = $1 and ${UNTOUCHED}`,
    [id],
  );
  return (rowCount ?? 0) > 0;
}
