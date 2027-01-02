import type { Pool } from "pg";
import { getChannel, listChannels, upsertChannel } from "./store";
import { publishTo } from "./publish";
import { refreshThreadsToken } from "./threads-oauth";
import type { Network, Post } from "./types";

const LEASE_MINUTES = 2;
const BATCH = 20;
const MAX_ATTEMPTS = 4;
const BACKOFF_MINUTES = [1, 5, 15, 60];

type NetStatus = {
  state: "pending" | "sent" | "failed" | "skipped";
  attempts: number;
  nextAt?: string;
  externalId?: string;
  error?: string;
};

type PostRow = {
  id: string;
  caption: string;
  overrides: Record<string, string>;
  media_url: string | null;
  scheduled_at: Date;
  targets: Network[];
  status: Record<string, NetStatus>;
};

/**
 * The claim window is 30 seconds, not the ten minutes the schedule doc uses
 * for Facebook's own scheduled_publish_time. The worker posts the moment it
 * claims, so a longer lead would publish early everywhere else.
 */
async function claim(pool: Pool, owner: string): Promise<PostRow[]> {
  const { rows } = await pool.query<PostRow>(
    `update social_posts p
        set lease_until = now() + ($2 || ' minutes')::interval,
            lease_owner = $1
      where p.id in (
        select id from social_posts
         where scheduled_at <= now() + interval '30 seconds'
           and (lease_until is null or lease_until < now())
         order by scheduled_at
         limit $3
         for update skip locked
      )
      returning p.*`,
    [owner, String(LEASE_MINUTES), BATCH],
  );
  return rows;
}

function toPost(caption: string, mediaUrl: string | null): Post {
  if (!mediaUrl) return { caption };
  const video = /\.(mp4|mov|webm)(\?|$)/i.test(mediaUrl);
  return {
    caption,
    media: {
      url: mediaUrl,
      kind: video ? "video" : "image",
      mime: video ? "video/mp4" : "image/jpeg",
    },
  };
}

export async function runDuePosts(pool: Pool, owner: string) {
  const claimed = await claim(pool, owner);
  const results: Array<{ id: string; network: Network; outcome: string }> = [];

  for (const post of claimed) {
    const status: Record<string, NetStatus> = { ...post.status };

    for (const network of post.targets) {
      const current = status[network] ?? { state: "pending", attempts: 0 };
      if (current.state !== "pending") continue;
      if (current.nextAt && new Date(current.nextAt) > new Date()) continue;

      const channel = await getChannel(network);
      if (!channel) {
        status[network] = { ...current, state: "skipped", error: "no connected channel" };
        results.push({ id: post.id, network, outcome: "skipped" });
        continue;
      }

      const result = await publishTo(
        channel,
        toPost(post.overrides?.[network] ?? post.caption, post.media_url),
      );

      if (result.ok) {
        status[network] = {
          state: "sent",
          attempts: current.attempts + 1,
          externalId: result.remoteId,
        };
        results.push({ id: post.id, network, outcome: "sent" });
        continue;
      }

      const attempts = current.attempts + 1;
      const wait = BACKOFF_MINUTES[Math.min(attempts - 1, BACKOFF_MINUTES.length - 1)];
      status[network] =
        result.retryable && attempts < MAX_ATTEMPTS
          ? {
              state: "pending",
              attempts,
              nextAt: new Date(Date.now() + wait * 60_000).toISOString(),
              error: result.error,
            }
          : { state: "failed", attempts, error: result.error };

      results.push({ id: post.id, network, outcome: status[network].state });
    }

    await pool.query(
      "update social_posts set status = $2, lease_until = null, lease_owner = null where id = $1",
      [post.id, JSON.stringify(status)],
    );
  }

  return results;
}

/** Only Threads tokens expire; Page tokens are minted long-lived and never do. */
export async function refreshExpiringTokens(): Promise<number> {
  const soon = Date.now() + 7 * 24 * 60 * 60 * 1000;
  let refreshed = 0;

  for (const channel of await listChannels()) {
    if (channel.network !== "threads") continue;
    if (!channel.expiresAt || new Date(channel.expiresAt).getTime() > soon) continue;

    const { token, expiresIn } = await refreshThreadsToken(channel.accessToken);
    await upsertChannel({
      ...channel,
      accessToken: token,
      expiresAt: new Date(Date.now() + expiresIn * 1000).toISOString(),
    });
    refreshed += 1;
  }

  return refreshed;
}
