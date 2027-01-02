import { listDeskPosts } from "./analytics";
import { db, dbConfigured } from "./db";
import { listInsights, type InsightRow } from "./insights";
import type { Network } from "./types";

/**
 * The four analytics pages read from the same two places: the daily snapshots
 * (followers, reach, engagements) and the posts we actually sent. Nothing here
 * estimates a missing number; a null stays a null and the page says so.
 */

const NETWORK_ORDER: Network[] = ["facebook", "instagram", "threads", "linkedin", "x"];

export type SnapshotSet = { ready: boolean; rows: InsightRow[] };

/** Rows come back newest first; ready is false when the table has not been created yet. */
export async function loadSnapshots(days: number): Promise<SnapshotSet> {
  if (!dbConfigured()) return { ready: false, rows: [] };
  try {
    return { ready: true, rows: await listInsights(db(), days) };
  } catch {
    return { ready: false, rows: [] };
  }
}

export type SeriesLine = { network: Network; values: Array<number | null> };

export type NetworkSummary = {
  network: Network;
  day: string;
  capturedAt: string;
  followers: number | null;
  startFollowers: number | null;
  growth: number | null;
  reach: number | null;
  engagements: number | null;
  rate: number | null;
};

export type AnalyticsReport = {
  configured: boolean;
  ready: boolean;
  days: number;
  daysCovered: number;
  daysList: string[];
  networks: NetworkSummary[];
  totals: {
    followers: number | null;
    growth: number | null;
    growthPct: number | null;
    reach: number | null;
    engagements: number | null;
    rate: number | null;
    engagementChange: number | null;
  };
  followerLines: SeriesLine[];
  engagementLines: SeriesLine[];
  bestRate: Network | null;
};

function emptyReport(days: number, configured: boolean, ready: boolean): AnalyticsReport {
  return {
    configured,
    ready,
    days,
    daysCovered: 0,
    daysList: [],
    networks: [],
    totals: { followers: null, growth: null, growthPct: null, reach: null, engagements: null, rate: null, engagementChange: null },
    followerLines: [],
    engagementLines: [],
    bestRate: null,
  };
}

export async function loadAnalytics(days: number): Promise<AnalyticsReport> {
  const set = await loadSnapshots(days);
  if (!set.ready) return emptyReport(days, dbConfigured(), false);
  const rows = set.rows;
  if (!rows.length) return emptyReport(days, true, true);

  const daysList = [...new Set(rows.map((r) => r.day))].sort();
  const dayIndex = new Map(daysList.map((d, i) => [d, i]));

  const byNetwork = new Map<Network, InsightRow[]>();
  for (const row of rows) {
    const list = byNetwork.get(row.network) ?? [];
    list.push(row);
    byNetwork.set(row.network, list);
  }

  const networks: NetworkSummary[] = [];
  const followerLines: SeriesLine[] = [];
  const engagementLines: SeriesLine[] = [];

  for (const network of NETWORK_ORDER) {
    const list = byNetwork.get(network);
    if (!list || !list.length) continue;
    const ordered = [...list].sort((a, b) => a.day.localeCompare(b.day));
    const latest = ordered[ordered.length - 1];
    const first = ordered[0];

    const followerValues: Array<number | null> = Array.from({ length: daysList.length }, () => null);
    const engagementValues: Array<number | null> = Array.from({ length: daysList.length }, () => null);
    let carried: number | null = null;
    for (const row of ordered) {
      const i = dayIndex.get(row.day);
      if (i === undefined) continue;
      if (row.followers !== null) carried = row.followers;
      followerValues[i] = carried;
      engagementValues[i] = row.engagements;
    }

    const growth = latest.followers !== null && first.followers !== null ? latest.followers - first.followers : null;
    const rate = latest.engagements !== null && latest.reach !== null && latest.reach > 0 ? latest.engagements / latest.reach : null;

    networks.push({
      network,
      day: latest.day,
      capturedAt: latest.capturedAt,
      followers: latest.followers,
      startFollowers: first.followers,
      growth,
      reach: latest.reach,
      engagements: latest.engagements,
      rate,
    });
    if (ordered.some((r) => r.followers !== null)) followerLines.push({ network, values: followerValues });
    if (ordered.some((r) => r.engagements !== null)) engagementLines.push({ network, values: engagementValues });
  }

  const withFollowers = networks.filter((n) => n.followers !== null);
  const followers = withFollowers.length ? withFollowers.reduce((sum, n) => sum + (n.followers ?? 0), 0) : null;
  const growthRows = networks.filter((n) => n.growth !== null);
  const growth = growthRows.length ? growthRows.reduce((sum, n) => sum + (n.growth ?? 0), 0) : null;
  const startTotal = growthRows.length ? growthRows.reduce((sum, n) => sum + (n.startFollowers ?? 0), 0) : 0;
  const growthPct = growth !== null && startTotal > 0 ? growth / startTotal : null;

  const withReach = networks.filter((n) => n.reach !== null);
  const reach = withReach.length ? withReach.reduce((sum, n) => sum + (n.reach ?? 0), 0) : null;
  const withEngagements = networks.filter((n) => n.engagements !== null);
  const engagements = withEngagements.length ? withEngagements.reduce((sum, n) => sum + (n.engagements ?? 0), 0) : null;
  const rate = engagements !== null && reach !== null && reach > 0 ? engagements / reach : null;

  // Engagement change: latest snapshot against the first one in the range.
  let firstEng = 0;
  let lastEng = 0;
  let hasChange = false;
  for (const network of byNetwork.keys()) {
    const ordered = [...(byNetwork.get(network) ?? [])].sort((a, b) => a.day.localeCompare(b.day));
    const a = ordered[0];
    const b = ordered[ordered.length - 1];
    if (a.day !== b.day && a.engagements !== null && b.engagements !== null) {
      firstEng += a.engagements;
      lastEng += b.engagements;
      hasChange = true;
    }
  }
  const engagementChange = hasChange && firstEng > 0 ? (lastEng - firstEng) / firstEng : null;

  const rated = networks.filter((n) => n.rate !== null).sort((a, b) => (b.rate ?? 0) - (a.rate ?? 0));
  const bestRate = rated.length ? rated[0].network : null;

  return {
    configured: true,
    ready: true,
    days,
    daysCovered: daysList.length,
    daysList,
    networks,
    totals: { followers, growth, growthPct, reach, engagements, rate, engagementChange },
    followerLines,
    engagementLines,
    bestRate,
  };
}

export const WEEKDAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Weekday (0 = Monday) and hour (0-23) in Nairobi time, which is what the studio reads. */
function eatSlot(date: Date): { weekday: number; hour: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi",
    weekday: "short",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const weekdayName = parts.find((p) => p.type === "weekday")?.value ?? "Mon";
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "0") % 24;
  return { weekday: Math.max(0, WEEKDAY_NAMES.indexOf(weekdayName)), hour };
}

export type BestTimesReport = {
  configured: boolean;
  days: number;
  posts: number;
  grid: number[][];
  byDay: number[];
  byHour: number[];
  busiestDay: { weekday: number; count: number } | null;
  busiestHour: { hour: number; count: number } | null;
};

function emptyGrid(): number[][] {
  return Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => 0));
}

export async function loadBestTimes(days: number): Promise<BestTimesReport> {
  const grid = emptyGrid();
  const byDay = Array.from({ length: 7 }, () => 0);
  const byHour = Array.from({ length: 24 }, () => 0);
  const blank: BestTimesReport = { configured: dbConfigured(), days, posts: 0, grid, byDay, byHour, busiestDay: null, busiestHour: null };
  if (!blank.configured) return blank;

  const posts = await listDeskPosts();
  const now = Date.now();
  const from = now - days * 86_400_000;
  let counted = 0;

  for (const post of posts) {
    const at = new Date(post.scheduledAt);
    if (at.getTime() < from || at.getTime() > now) continue;
    const statuses = Object.values(post.status ?? {});
    if (!statuses.some((s) => s.state === "sent")) continue;
    const { weekday, hour } = eatSlot(at);
    grid[weekday][hour] += 1;
    byDay[weekday] += 1;
    byHour[hour] += 1;
    counted += 1;
  }

  const peakDay = byDay.reduce((best, value, index) => (value > byDay[best] ? index : best), 0);
  const peakHour = byHour.reduce((best, value, index) => (value > byHour[best] ? index : best), 0);

  return {
    configured: true,
    days,
    posts: counted,
    grid,
    byDay,
    byHour,
    busiestDay: counted > 0 ? { weekday: peakDay, count: byDay[peakDay] } : null,
    busiestHour: counted > 0 ? { hour: peakHour, count: byHour[peakHour] } : null,
  };
}

export type HashtagStat = { tag: string; count: number; lastUsed: string; networks: Network[] };

export type HashtagReport = {
  configured: boolean;
  days: number;
  posts: number;
  postsWithTags: number;
  distinct: number;
  avgPerPost: number | null;
  top: HashtagStat[];
  all: HashtagStat[];
};

const TAG_PATTERN = /(?:^|[^\p{L}\p{N}_])#([\p{L}\p{N}_]{2,50})/gu;

export function extractTags(text: string): string[] {
  const found: string[] = [];
  for (const match of text.matchAll(TAG_PATTERN)) found.push(match[1]);
  return found;
}

export async function loadHashtags(days: number): Promise<HashtagReport> {
  const blank: HashtagReport = { configured: dbConfigured(), days, posts: 0, postsWithTags: 0, distinct: 0, avgPerPost: null, top: [], all: [] };
  if (!blank.configured) return blank;

  const posts = await listDeskPosts();
  const now = Date.now();
  const from = now - days * 86_400_000;
  const stats = new Map<string, { tag: string; count: number; lastUsed: string; networks: Set<Network> }>();
  let considered = 0;
  let withTags = 0;
  let tagTotal = 0;

  for (const post of posts) {
    const at = new Date(post.scheduledAt).getTime();
    if (at < from || at > now) continue;
    const statuses = post.status ?? {};
    const sentOn = post.targets.filter((network) => statuses[network]?.state === "sent") as Network[];
    if (!sentOn.length) continue;
    considered += 1;

    // The shared caption plus whatever a network got instead of it.
    const texts = [post.caption, ...Object.values(post.overrides ?? {})];
    const seen = new Set<string>();
    for (const text of texts) {
      for (const raw of extractTags(text)) {
        const key = raw.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        const entry = stats.get(key) ?? { tag: raw, count: 0, lastUsed: post.scheduledAt, networks: new Set<Network>() };
        entry.count += 1;
        if (post.scheduledAt > entry.lastUsed) entry.lastUsed = post.scheduledAt;
        for (const network of sentOn) entry.networks.add(network);
        stats.set(key, entry);
      }
    }
    if (seen.size) {
      withTags += 1;
      tagTotal += seen.size;
    }
  }

  const all: HashtagStat[] = [...stats.values()]
    .map((entry) => ({ tag: entry.tag, count: entry.count, lastUsed: entry.lastUsed, networks: [...entry.networks] }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));

  return {
    configured: true,
    days,
    posts: considered,
    postsWithTags: withTags,
    distinct: all.length,
    avgPerPost: considered > 0 ? tagTotal / considered : null,
    top: all.slice(0, 8),
    all,
  };
}
