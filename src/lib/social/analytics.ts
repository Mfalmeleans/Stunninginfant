import { db, dbConfigured } from "./db";
import { listInsights, type InsightRow } from "./insights";
import type { PostStatus, ScheduledPost } from "./queue";
import { listChannels, type StoredChannel } from "./store";
import type { Network } from "./types";

/**
 * Everything the desk dashboard shows is counted from rows we already own:
 * the queue (scheduled, sent, failed, retried) and the daily snapshots in
 * social_insights. Nothing is estimated; a missing number stays missing.
 */

export const NETWORKS: Network[] = ["facebook", "instagram", "threads", "linkedin", "x"];

export type RangeDays = 7 | 30 | 90;

export function parseRange(value: string | undefined): RangeDays {
  return value === "7" ? 7 : value === "90" ? 90 : 30;
}

const TZ = "Africa/Nairobi";
const dayKey = (date: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);

export type DeskPost = ScheduledPost & { createdAt: string; leaseUntil: string | null };

export type NetworkStats = { sent: number; failed: number; retrying: number; scheduled: number };
export type DayPoint = { day: string; sent: number; failed: number; scheduled: number };
export type AlertLevel = "high" | "opportunity" | "reminder";
export type Alert = { level: AlertLevel; title: string; body: string; href?: string; cta?: string };

export type DeskOverview = {
  configured: boolean;
  range: RangeDays;
  from: string;
  /** Reference clock the period was counted against; keeps render pure. */
  now: number;
  totals: {
    published: number;
    prevPublished: number;
    scheduled: number;
    sent: number;
    failed: number;
    attempted: number;
    deliveryRate: number | null;
  };
  byNetwork: Record<Network, NetworkStats>;
  daily: DayPoint[];
  funnel: { queued: number; attempted: number; published: number; complete: number };
  channels: StoredChannel[];
  upcoming: DeskPost[];
  recent: DeskPost[];
  insights: InsightRow[];
  insightsReady: boolean;
  audience: {
    followers: number | null;
    reach: number | null;
    engagements: number | null;
    engagementRate: number | null;
    growth: number | null;
    networksWithData: number;
  };
  alerts: Alert[];
};

type Row = {
  id: string;
  caption: string;
  overrides: Record<string, string> | null;
  media_url: string | null;
  targets: string[];
  scheduled_at: Date;
  status: Record<string, PostStatus> | null;
  lease_until: Date | null;
  created_at: Date;
};

function toDeskPost(row: Row): DeskPost {
  return {
    id: row.id,
    caption: row.caption,
    overrides: row.overrides ?? {},
    mediaUrl: row.media_url,
    targets: row.targets ?? [],
    scheduledAt: new Date(row.scheduled_at).toISOString(),
    status: row.status ?? {},
    createdAt: new Date(row.created_at).toISOString(),
    leaseUntil: row.lease_until ? new Date(row.lease_until).toISOString() : null,
  };
}

export async function listDeskPosts(limit = 500): Promise<DeskPost[]> {
  if (!dbConfigured()) return [];
  const { rows } = await db().query<Row>(
    `select id, caption, overrides, media_url, targets, scheduled_at, status, lease_until, created_at
       from social_posts
      order by scheduled_at desc
      limit $1`,
    [limit],
  );
  return rows.map(toDeskPost);
}

const emptyNetworkStats = (): Record<Network, NetworkStats> =>
  Object.fromEntries(NETWORKS.map((n) => [n, { sent: 0, failed: 0, retrying: 0, scheduled: 0 }])) as Record<
    Network,
    NetworkStats
  >;

function statusOf(post: DeskPost, network: string): PostStatus | undefined {
  return post.status?.[network];
}

function countSent(post: DeskPost): number {
  return post.targets.filter((network) => statusOf(post, network)?.state === "sent").length;
}

function countFailed(post: DeskPost): number {
  return post.targets.filter((network) => statusOf(post, network)?.state === "failed").length;
}

function wasAttempted(post: DeskPost): boolean {
  return post.targets.some((network) => {
    const entry = statusOf(post, network);
    return Boolean(entry && (entry.state !== "pending" || entry.attempts > 0));
  });
}

/** Alerts are derived from real state: expiry dates, failures, an empty queue. */
export function buildAlerts(input: {
  configured: boolean;
  channels: StoredChannel[];
  upcoming: number;
  failedDeliveries: number;
  insightsReady: boolean;
  audience: DeskOverview["audience"];
  bestDay: { day: string; count: number } | null;
  now?: number;
}): Alert[] {
  const alerts: Alert[] = [];
  const now = input.now ?? Date.now();

  if (!input.configured) {
    alerts.push({
      level: "high",
      title: "No database attached",
      body: "Set DATABASE_URL and run db/schema.sql. Until then the queue, the channels and these numbers have nowhere to live.",
      href: "/desk/setup",
      cta: "Open setup",
    });
    return alerts;
  }

  for (const channel of input.channels) {
    if (!channel.expiresAt) continue;
    const days = Math.ceil((new Date(channel.expiresAt).getTime() - now) / 86_400_000);
    if (days <= 0) {
      alerts.push({
        level: "high",
        title: `${channel.name} needs reconnecting`,
        body: "Its access token has expired, so posts to it will be skipped until it is connected again.",
        href: "/desk/channels",
        cta: "Reconnect",
      });
    } else if (days <= 7) {
      alerts.push({
        level: "high",
        title: `${channel.name} token expires in ${days} ${days === 1 ? "day" : "days"}`,
        body: "Reconnect before then, or the worker will skip it once the token lapses.",
        href: "/desk/channels",
        cta: "Reconnect",
      });
    }
  }

  if (input.failedDeliveries > 0) {
    alerts.push({
      level: "high",
      title: `${input.failedDeliveries} ${input.failedDeliveries === 1 ? "delivery" : "deliveries"} failed in this period`,
      body: "Open the queue to read the network's own message and retry or cancel.",
      href: "/desk/queue",
      cta: "View queue",
    });
  }

  if (!input.channels.length) {
    alerts.push({
      level: "reminder",
      title: "No accounts connected yet",
      body: "Connect a Facebook Page, Instagram or Threads account before anything can publish.",
      href: "/desk/channels",
      cta: "Connect",
    });
  }

  if (input.channels.length && input.upcoming === 0) {
    alerts.push({
      level: "reminder",
      title: "Nothing is scheduled",
      body: "The queue is empty. Compose the next post and it will go out on its own.",
      href: "/desk/queue",
      cta: "Compose",
    });
  }

  if (input.insightsReady && input.audience.followers === null) {
    alerts.push({
      level: "opportunity",
      title: "Audience insights have not been collected yet",
      body: "The daily collector reads followers, reach and engagement from each connected network. Run it once from the insights page.",
      href: "/desk/insights",
      cta: "Open insights",
    });
  }

  if (input.insightsReady && !input.channels.length) {
    // the reminder above already covers this
  }

  if (input.bestDay && input.bestDay.count >= 3) {
    alerts.push({
      level: "opportunity",
      title: `${input.bestDay.day} is your busiest publishing day`,
      body: `${input.bestDay.count} posts went out on a ${input.bestDay.day} in this period. It is the clearest pattern in your own queue, not a platform prediction.`,
    });
  }

  return alerts.slice(0, 4);
}

const DAY_MS = 86_400_000;

export async function loadOverview(days: RangeDays): Promise<DeskOverview> {
  const configured = dbConfigured();
  const now = Date.now();
  const fromMs = now - days * DAY_MS;
  const prevFromMs = now - 2 * days * DAY_MS;

  const emptyAudience: DeskOverview["audience"] = {
    followers: null,
    reach: null,
    engagements: null,
    engagementRate: null,
    growth: null,
    networksWithData: 0,
  };

  const daily: DayPoint[] = [];
  const index = new Map<string, DayPoint>();
  for (let i = days - 1; i >= 0; i -= 1) {
    const point: DayPoint = { day: dayKey(new Date(now - i * DAY_MS)), sent: 0, failed: 0, scheduled: 0 };
    daily.push(point);
    index.set(point.day, point);
  }

  if (!configured) {
    return {
      configured: false,
      range: days,
      from: new Date(fromMs).toISOString(),
      now,
      totals: { published: 0, prevPublished: 0, scheduled: 0, sent: 0, failed: 0, attempted: 0, deliveryRate: null },
      byNetwork: emptyNetworkStats(),
      daily,
      funnel: { queued: 0, attempted: 0, published: 0, complete: 0 },
      channels: [],
      upcoming: [],
      recent: [],
      insights: [],
      insightsReady: false,
      audience: emptyAudience,
      alerts: buildAlerts({
        configured: false,
        channels: [],
        upcoming: 0,
        failedDeliveries: 0,
        insightsReady: false,
        audience: emptyAudience,
        bestDay: null,
        now,
      }),
    };
  }

  const [posts, channels] = await Promise.all([listDeskPosts(), listChannels()]);

  let insights: InsightRow[] = [];
  let insightsReady = false;
  try {
    insights = await listInsights(db(), days);
    insightsReady = true;
  } catch {
    insightsReady = false;
  }

  const byNetwork = emptyNetworkStats();
  let published = 0;
  let prevPublished = 0;
  let sent = 0;
  let failed = 0;
  let attemptedDeliveries = 0;
  let upcomingCount = 0;
  const upcoming: DeskPost[] = [];
  const recent: DeskPost[] = [];
  let queued = 0;
  let attemptedPosts = 0;
  let publishedFunnel = 0;
  let complete = 0;
  const weekdays = new Map<string, number>();

  for (const post of posts) {
    const at = new Date(post.scheduledAt).getTime();
    const sentCount = countSent(post);
    const failedCount = countFailed(post);
    const inRange = at >= fromMs && at <= now;
    const isUpcoming = at > now && sentCount === 0;

    if (isUpcoming) {
      upcomingCount += 1;
      if (upcoming.length < 6) upcoming.push(post);
    }

    if (sentCount > 0) {
      if (inRange) published += 1;
      if (at >= prevFromMs && at < fromMs) prevPublished += 1;
      if (recent.length < 5) recent.push(post);
    }

    for (const network of post.targets) {
      const stats = byNetwork[network as Network];
      if (!stats) continue;
      const entry = statusOf(post, network);

      if (inRange) {
        if (entry?.state === "sent") {
          stats.sent += 1;
          sent += 1;
          attemptedDeliveries += 1;
        } else if (entry?.state === "failed") {
          stats.failed += 1;
          failed += 1;
          attemptedDeliveries += 1;
        } else if (entry?.state === "pending" && entry.attempts > 0) {
          stats.retrying += 1;
        }
      }
      if (isUpcoming) stats.scheduled += 1;
    }

    const point = index.get(dayKey(new Date(post.scheduledAt)));
    if (point) {
      if (sentCount > 0) point.sent += 1;
      else if (failedCount > 0 && !isUpcoming) point.failed += 1;
      if (isUpcoming) point.scheduled += 1;
    }

    if (new Date(post.createdAt).getTime() >= fromMs) {
      queued += 1;
      if (wasAttempted(post)) attemptedPosts += 1;
      if (sentCount > 0) publishedFunnel += 1;
      if (post.targets.length > 0 && sentCount === post.targets.length) complete += 1;
    }

    if (inRange && sentCount > 0) {
      const weekday = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "long" }).format(
        new Date(post.scheduledAt),
      );
      weekdays.set(weekday, (weekdays.get(weekday) ?? 0) + 1);
    }
  }

  let bestDay: { day: string; count: number } | null = null;
  for (const [day, count] of weekdays) {
    if (!bestDay || count > bestDay.count) bestDay = { day, count };
  }

  const latest = new Map<Network, InsightRow>();
  const earliest = new Map<Network, InsightRow>();
  for (const row of insights) {
    if (!latest.has(row.network)) latest.set(row.network, row);
    earliest.set(row.network, row);
  }

  let followers = 0;
  let reach = 0;
  let engagements = 0;
  let growthBase = 0;
  let growthNow = 0;
  let followersSeen = false;
  let reachSeen = false;
  let engagementsSeen = false;
  let growthSeen = false;
  let networksWithData = 0;

  for (const [network, row] of latest) {
    if (row.followers !== null) {
      followers += row.followers;
      followersSeen = true;
      networksWithData += 1;
    }
    if (row.reach !== null) {
      reach += row.reach;
      reachSeen = true;
    }
    if (row.engagements !== null) {
      engagements += row.engagements;
      engagementsSeen = true;
    }
    const first = earliest.get(network);
    if (first && first.day !== row.day && first.followers !== null && row.followers !== null) {
      growthBase += first.followers;
      growthNow += row.followers;
      growthSeen = true;
    }
  }

  const audience: DeskOverview["audience"] = {
    followers: followersSeen ? followers : null,
    reach: reachSeen ? reach : null,
    engagements: engagementsSeen ? engagements : null,
    engagementRate: engagementsSeen && reachSeen && reach > 0 ? engagements / reach : null,
    growth: growthSeen && growthBase > 0 ? (growthNow - growthBase) / growthBase : null,
    networksWithData,
  };

  return {
    configured: true,
    range: days,
    from: new Date(fromMs).toISOString(),
    now,
    totals: {
      published,
      prevPublished,
      scheduled: upcomingCount,
      sent,
      failed,
      attempted: attemptedDeliveries,
      deliveryRate: attemptedDeliveries > 0 ? sent / attemptedDeliveries : null,
    },
    byNetwork,
    daily,
    funnel: { queued, attempted: attemptedPosts, published: publishedFunnel, complete },
    channels,
    upcoming,
    recent,
    insights,
    insightsReady,
    audience,
    alerts: buildAlerts({
      configured: true,
      channels,
      upcoming: upcomingCount,
      failedDeliveries: failed,
      insightsReady,
      audience,
      bestDay,
      now,
    }),
  };
}

export async function loadDeskAlerts(): Promise<Alert[]> {
  try {
    const overview = await loadOverview(30);
    return overview.alerts;
  } catch {
    return [];
  }
}
