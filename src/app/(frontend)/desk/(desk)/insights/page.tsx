import { Suspense } from "react";
import { connection } from "next/server";
import { db, dbConfigured } from "@/lib/social/db";
import { listInsights, type InsightRow } from "@/lib/social/insights";
import { label, type Network } from "@/lib/social/types";
import { eatDateTime, fmt } from "../_components/charts";
import { Card, Empty } from "../_components/ui";
import CollectButton from "./collect-button";

const NEEDS: Array<{ network: Network; needs: string; gives: string }> = [
  { network: "facebook", needs: "pages_read_engagement on a Page token", gives: "followers, impressions, engaged accounts" },
  { network: "instagram", needs: "instagram_manage_insights (followers need instagram_basic)", gives: "followers, reach, accounts engaged" },
  { network: "threads", needs: "threads_manage_insights", gives: "followers, views, likes, replies" },
  { network: "linkedin", needs: "r_organization_admin and r_organization_social as a page admin", gives: "followers, impressions, engagement, posts" },
  { network: "x", needs: "users.read; tweet metrics need a paid tier", gives: "followers, post count, recent likes and replies" },
];

export default function InsightsPage() {
  return (
    <>
      <div>
        <p className="eyebrow">Insights</p>
        <h1 className="mt-2 font-display text-[clamp(1.6rem,3vw,2.2rem)] tracking-[-0.02em]">Audience, from the source.</h1>
        <p className="mt-1 max-w-2xl text-[14px] text-ink-dim">
          One snapshot per network per day, read from each platform&apos;s own API. A network that refuses keeps
          its gap; nothing here is estimated.
        </p>
      </div>

      <CollectButton />

      <Suspense fallback={<p className="mt-10 text-[13px] text-ink-dim">Reading snapshots…</p>}>
        <Snapshots />
      </Suspense>

      <Card eyebrow="What each network needs" title="Scopes and what they return" className="mt-4">
        <ul className="mt-4 grid gap-2.5 text-[13px]">
          {NEEDS.map((row) => (
            <li key={row.network} className="grid gap-0.5 md:grid-cols-[140px_1fr] md:gap-4">
              <span className="font-display text-[14px]">{label[row.network]}</span>
              <span className="text-ink-dim">
                {row.needs} — {row.gives}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}

async function Snapshots() {
  await connection();

  if (!dbConfigured()) {
    return (
      <div className="mt-6">
        <Empty>No database attached. Set DATABASE_URL and run db/schema.sql, then the collector has somewhere to write.</Empty>
      </div>
    );
  }

  let rows: InsightRow[] = [];
  try {
    rows = await listInsights(db(), 30);
  } catch {
    return (
      <div className="mt-6">
        <Empty>The social_insights table is missing. Run the latest db/schema.sql, then collect again.</Empty>
      </div>
    );
  }

  if (!rows.length) {
    return (
      <div className="mt-6">
        <Empty>
          No snapshots yet. Connect a channel, then press Collect now. The daily cron (02:00 UTC) keeps it going.
        </Empty>
      </div>
    );
  }

  return (
    <Card eyebrow="Last 30 days" title="Snapshots" className="mt-6">
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[620px] text-left text-[13px]">
          <thead>
            <tr className="text-[11px] uppercase tracking-[0.16em] text-ink-dim">
              <th className="pb-2 font-medium">Day</th>
              <th className="pb-2 font-medium">Network</th>
              <th className="pb-2 text-right font-medium">Followers</th>
              <th className="pb-2 text-right font-medium">Reach</th>
              <th className="pb-2 text-right font-medium">Engagements</th>
              <th className="pb-2 text-right font-medium">Posts</th>
              <th className="pb-2 text-right font-medium">Read at</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.network}-${row.day}`} className="border-t border-hairline">
                <td className="py-2.5">{row.day}</td>
                <td className="py-2.5">{label[row.network]}</td>
                <td className="py-2.5 text-right">{row.followers === null ? "—" : fmt(row.followers)}</td>
                <td className="py-2.5 text-right">{row.reach === null ? "—" : fmt(row.reach)}</td>
                <td className="py-2.5 text-right">{row.engagements === null ? "—" : fmt(row.engagements)}</td>
                <td className="py-2.5 text-right">{row.posts === null ? "—" : fmt(row.posts)}</td>
                <td className="py-2.5 text-right text-ink-dim">{eatDateTime(row.capturedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
