import type { Pool } from "pg";
import { listChannels, type StoredChannel } from "./store";
import type { Network } from "./types";

/**
 * Audience numbers come from each network's own read API, which needs more
 * than the publishing scope: page insights on Meta, r_organization_admin on
 * LinkedIn, a paid read tier on X. Nothing here invents a number. A network
 * that refuses says why, the day's row keeps its nulls, and the dashboard
 * shows the gap instead of a guess.
 */

export type InsightResult = {
  network: Network;
  outcome: "collected" | "failed";
  detail: string;
};

type Snapshot = {
  followers: number | null;
  reach: number | null;
  engagements: number | null;
  posts: number | null;
};

const GRAPH = "https://graph.facebook.com/v23.0";
const THREADS_GRAPH = "https://graph.threads.net/v1.0";
const LINKEDIN = "https://api.linkedin.com/rest";
const X_API = "https://api.x.com/2";

const blank: Snapshot = { followers: null, reach: null, engagements: null, posts: null };

type Json = Record<string, unknown>;

async function getJson(url: string, headers: Record<string, string> = {}): Promise<Json> {
  const response = await fetch(url, { headers, cache: "no-store" });
  const body = (await response.json().catch(() => ({}))) as Json;

  if (!response.ok) {
    const error = (body.error ?? {}) as Json;
    const message =
      (typeof error.message === "string" && error.message) ||
      `HTTP ${response.status}`;
    throw new Error(message);
  }

  return body;
}

function numberOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? Math.round(value) : null;
}

/** Meta insights come back as metric -> values[{value}]; take the latest point. */
function latestInsight(body: Json, metric: string): number | null {
  const rows = Array.isArray(body.data) ? (body.data as Json[]) : [];
  const row = rows.find((entry) => entry.name === metric);
  const values = row && Array.isArray(row.values) ? (row.values as Json[]) : [];
  const last = values[values.length - 1];
  return last ? numberOrNull(last.value) : null;
}

async function facebook(channel: StoredChannel): Promise<Snapshot> {
  const pageId = channel.pageId ?? channel.accountId;
  const token = encodeURIComponent(channel.accessToken);
  const page = await getJson(`${GRAPH}/${pageId}?fields=followers_count,fan_count&access_token=${token}`);
  const insights = await getJson(
    `${GRAPH}/${pageId}/insights?metric=page_post_engagements,page_impressions&period=day&access_token=${token}`,
  );

  return {
    followers: numberOrNull(page.followers_count) ?? numberOrNull(page.fan_count),
    reach: latestInsight(insights, "page_impressions"),
    engagements: latestInsight(insights, "page_post_engagements"),
    posts: null,
  };
}

async function instagram(channel: StoredChannel): Promise<Snapshot> {
  const token = encodeURIComponent(channel.accessToken);
  const user = await getJson(`${GRAPH}/${channel.accountId}?fields=followers_count,media_count&access_token=${token}`);

  // reach + accounts_engaged need instagram_manage_insights. If the token does
  // not carry it this throws, and the row still keeps the follower count below.
  let reach: number | null = null;
  let engagements: number | null = null;
  try {
    const insights = await getJson(
      `${GRAPH}/${channel.accountId}/insights?metric=reach,accounts_engaged&period=day&access_token=${token}`,
    );
    reach = latestInsight(insights, "reach");
    engagements = latestInsight(insights, "accounts_engaged");
  } catch {
    // followers alone are still worth recording
  }

  return {
    followers: numberOrNull(user.followers_count),
    reach,
    engagements,
    posts: numberOrNull(user.media_count),
  };
}

async function threads(channel: StoredChannel): Promise<Snapshot> {
  const token = encodeURIComponent(channel.accessToken);
  const user = await getJson(`${THREADS_GRAPH}/${channel.accountId}?fields=followers_count&access_token=${token}`);

  let reach: number | null = null;
  let engagements: number | null = null;
  try {
    const insights = await getJson(
      `${THREADS_GRAPH}/${channel.accountId}/insights?metric=views,likes,replies&access_token=${token}`,
    );
    reach = latestInsight(insights, "views");
    const likes = latestInsight(insights, "likes");
    const replies = latestInsight(insights, "replies");
    engagements = likes === null && replies === null ? null : (likes ?? 0) + (replies ?? 0);
  } catch {
    // views need threads_manage_insights
  }

  return { followers: numberOrNull(user.followers_count), reach, engagements, posts: null };
}

async function linkedin(channel: StoredChannel): Promise<Snapshot> {
  const headers = {
    authorization: `Bearer ${channel.accessToken}`,
    "linkedin-version": "202506",
    "x-restli-protocol-version": "2.0.0",
  };
  const urn = encodeURIComponent(`urn:li:organization:${channel.accountId}`);

  const sizes = await getJson(`${LINKEDIN}/networkSizes/${urn}?edgeType=CompanyFollowedByMember`, headers);
  const stats = await getJson(
    `${LINKEDIN}/organizationalEntityShareStatistics?q=organizationalEntity&organizationalEntity=${urn}`,
    headers,
  );

  const elements = Array.isArray(stats.elements) ? (stats.elements as Json[]) : [];
  const total = (elements[0]?.totalShareStatistics ?? {}) as Json;

  return {
    followers: numberOrNull(sizes.firstDegreeSize),
    reach: numberOrNull(total.impressionCount),
    engagements: numberOrNull(total.engagement),
    posts: numberOrNull(total.shareCount),
  };
}

async function x(channel: StoredChannel): Promise<Snapshot> {
  const headers = { authorization: `Bearer ${channel.accessToken}` };
  const user = await getJson(`${X_API}/users/${channel.accountId}?user.fields=public_metrics`, headers);
  const metrics = ((user.data ?? {}) as Json).public_metrics as Json | undefined;

  let engagements: number | null = null;
  let reach: number | null = null;
  try {
    const tweets = await getJson(
      `${X_API}/users/${channel.accountId}/tweets?max_results=10&tweet.fields=public_metrics`,
      headers,
    );
    const rows = Array.isArray(tweets.data) ? (tweets.data as Json[]) : [];
    if (rows.length) {
      engagements = rows.reduce((sum, tweet) => {
        const m = (tweet.public_metrics ?? {}) as Json;
        return (
          sum +
          (numberOrNull(m.like_count) ?? 0) +
          (numberOrNull(m.reply_count) ?? 0) +
          (numberOrNull(m.retweet_count) ?? 0) +
          (numberOrNull(m.quote_count) ?? 0)
        );
      }, 0);
      const impressions = rows.reduce((sum, tweet) => {
        const m = (tweet.public_metrics ?? {}) as Json;
        return sum + (numberOrNull(m.impression_count) ?? 0);
      }, 0);
      reach = impressions > 0 ? impressions : null;
    }
  } catch {
    // recent search / tweet metrics can be refused on the free tier
  }

  return {
    followers: metrics ? numberOrNull(metrics.followers_count) : null,
    reach,
    engagements,
    posts: metrics ? numberOrNull(metrics.tweet_count) : null,
  };
}

async function snapshotFor(channel: StoredChannel): Promise<Snapshot> {
  switch (channel.network) {
    case "facebook":
      return facebook(channel);
    case "instagram":
      return instagram(channel);
    case "threads":
      return threads(channel);
    case "linkedin":
      return linkedin(channel);
    case "x":
      return x(channel);
    default:
      return blank;
  }
}

/** Pull today's numbers for every connected channel and store one row each. */
export async function collectInsights(pool: Pool): Promise<InsightResult[]> {
  const channels = await listChannels();
  const results: InsightResult[] = [];

  for (const channel of channels) {
    try {
      const snap = await snapshotFor(channel);
      await pool.query(
        `insert into social_insights (network, day, followers, reach, engagements, posts, captured_at)
         values ($1, (now() at time zone 'Africa/Nairobi')::date, $2, $3, $4, $5, now())
         on conflict (network, day) do update
           set followers   = coalesce(excluded.followers, social_insights.followers),
               reach       = coalesce(excluded.reach, social_insights.reach),
               engagements = coalesce(excluded.engagements, social_insights.engagements),
               posts       = coalesce(excluded.posts, social_insights.posts),
               captured_at = now()`,
        [channel.network, snap.followers, snap.reach, snap.engagements, snap.posts],
      );

      const parts = [
        snap.followers !== null ? `${snap.followers} followers` : null,
        snap.reach !== null ? `${snap.reach} reach` : null,
        snap.engagements !== null ? `${snap.engagements} engagements` : null,
      ].filter(Boolean);

      results.push({
        network: channel.network,
        outcome: "collected",
        detail: parts.length ? parts.join(", ") : "Connected, but the network returned no numbers for this token.",
      });
    } catch (error) {
      results.push({
        network: channel.network,
        outcome: "failed",
        detail: error instanceof Error ? error.message : "unknown error",
      });
    }
  }

  return results;
}

export type InsightRow = {
  network: Network;
  day: string;
  followers: number | null;
  reach: number | null;
  engagements: number | null;
  posts: number | null;
  capturedAt: string;
};

export async function listInsights(pool: Pool, days = 30): Promise<InsightRow[]> {
  const { rows } = await pool.query<{
    network: string;
    day: string;
    followers: number | null;
    reach: number | null;
    engagements: number | null;
    posts: number | null;
    captured_at: Date;
  }>(
    `select network, to_char(day, 'YYYY-MM-DD') as day, followers, reach, engagements, posts, captured_at
       from social_insights
      where day >= (current_date - $1::int)
      order by day desc, network`,
    [days],
  );

  return rows.map((row) => ({
    network: row.network as Network,
    day: row.day,
    followers: row.followers,
    reach: row.reach,
    engagements: row.engagements,
    posts: row.posts,
    capturedAt: new Date(row.captured_at).toISOString(),
  }));
}
