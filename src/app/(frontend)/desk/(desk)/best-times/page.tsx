import { Suspense } from "react";
import { connection } from "next/server";
import { parseRange } from "@/lib/social/analytics";
import { loadBestTimes, WEEKDAY_NAMES } from "@/lib/social/reports";
import { Card, Empty, Kpi } from "../_components/ui";
import { Heatmap } from "../_components/charts";

export const metadata = { title: "Best Times" };

const hourLabel = (hour: number) => `${String(hour).padStart(2, "0")}:00`;

export default function BestTimesPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  return (
    <>
      <header>
        <p className="eyebrow">Analytics</p>
        <h1 className="mt-2 font-display text-[clamp(1.6rem,3vw,2.2rem)] tracking-[-0.02em]">Best Times</h1>
        <p className="mt-1 max-w-xl text-[14px] text-ink-dim">
          When your posts actually went out, in Nairobi time. Use it to see the rhythm you already
          keep, and where it has gaps.
        </p>
      </header>
      <Suspense fallback={<p className="mt-10 text-[13px] text-ink-dim">Reading the queue history…</p>}>
        <Body searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Body({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await connection();
  const { days } = await searchParams;
  const report = await loadBestTimes(parseRange(days));

  if (!report.configured) {
    return (
      <Card title="Publishing rhythm" className="mt-8">
        <Empty>
          No database is attached yet. Set <code className="text-ink">DATABASE_URL</code> and run{" "}
          <code className="text-ink">db/schema.sql</code>; this page reads your sent history.
        </Empty>
      </Card>
    );
  }

  if (!report.posts) {
    return (
      <Card title="Publishing rhythm" className="mt-8">
        <Empty>
          No posts have gone out in this period yet, so there is no rhythm to show. Publish a few
          and the grid fills from your own history.
        </Empty>
      </Card>
    );
  }

  const peak = report.busiestHour ? report.busiestHour.hour : 0;
  const peakWindow = `${hourLabel(peak)}–${hourLabel((peak + 1) % 24)}`;
  const busiest = report.busiestDay ? WEEKDAY_NAMES[report.busiestDay.weekday] : "—";

  return (
    <>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Posts counted" value={String(report.posts)} sub="sent in this period" />
        <Kpi
          label="Busiest day"
          value={busiest}
          sub={report.busiestDay ? `${report.busiestDay.count} of ${report.posts} posts` : undefined}
        />
        <Kpi
          label="Busiest hour"
          value={peakWindow}
          sub={report.busiestHour ? `${report.busiestHour.count} of ${report.posts} posts, EAT` : undefined}
        />
        <Kpi label="Days with a post" value={String(report.byDay.filter((n) => n > 0).length)} sub="of 7 weekdays" />
      </div>

      <Card eyebrow="Weekday × hour, EAT" title="When you publish" className="mt-6">
        <Heatmap grid={report.grid} weekdays={WEEKDAY_NAMES} />
        <p className="mt-4 text-[12px] leading-relaxed text-ink-dim">
          Each cell counts posts that went out at that weekday and hour. This is when you publish,
          not when your audience is most active: engagement by hour needs per-post metrics from
          each network, which this desk does not pull yet.
        </p>
      </Card>

      <Card eyebrow="By weekday" title="Posts per day" className="mt-6">
        <ul className="mt-5 grid gap-2.5">
          {report.byDay.map((count, weekday) => {
            const width = report.posts ? Math.round((count / Math.max(...report.byDay, 1)) * 100) : 0;
            return (
              <li key={WEEKDAY_NAMES[weekday]} className="grid grid-cols-[40px_minmax(0,1fr)_36px] items-center gap-3 text-[13px]">
                <span className="text-ink-dim">{WEEKDAY_NAMES[weekday]}</span>
                <span className="h-2 overflow-hidden rounded-full bg-surface-2">
                  <span className="block h-full rounded-full bg-violet" style={{ width: `${width}%` }} />
                </span>
                <span className="text-right">{count}</span>
              </li>
            );
          })}
        </ul>
      </Card>
    </>
  );
}
