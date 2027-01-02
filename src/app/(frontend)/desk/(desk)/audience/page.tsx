import { Suspense } from "react";
import { connection } from "next/server";
import { parseRange } from "@/lib/social/analytics";
import { loadAnalytics, type NetworkSummary } from "@/lib/social/reports";
import { fmtExact as fmt, MultiLine, NETWORK_COLOR, NETWORK_SHORT } from "../_components/charts";
import { Card, Kpi } from "../_components/ui";
import { NeedsSnapshots, NotConfigured } from "../_components/analytics-empty";

export const metadata = { title: "Audience" };

function growthText(n: NetworkSummary): string {
  if (n.growth === null) return "One snapshot only, nothing to compare yet";
  return `${n.growth >= 0 ? "+" : ""}${fmt(n.growth)} since the first snapshot in this period`;
}

export default function AudiencePage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  return (
    <>
      <header>
        <p className="eyebrow">Analytics</p>
        <h1 className="mt-2 font-display text-[clamp(1.6rem,3vw,2.2rem)] tracking-[-0.02em]">Audience</h1>
        <p className="mt-1 max-w-xl text-[14px] text-ink-dim">
          Followers and reach per network, from the daily snapshots your connected accounts returned.
        </p>
      </header>
      <Suspense fallback={<p className="mt-10 text-[13px] text-ink-dim">Reading snapshots…</p>}>
        <Body searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Body({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await connection();
  const { days } = await searchParams;
  const report = await loadAnalytics(parseRange(days));

  if (!report.configured) {
    return (
      <Card title="Followers and reach" className="mt-8">
        <NotConfigured />
      </Card>
    );
  }
  if (!report.ready || !report.networks.length) {
    return (
      <Card title="Followers and reach" className="mt-8">
        <NeedsSnapshots ready={report.ready} />
      </Card>
    );
  }

  const { totals } = report;
  const reporting = report.networks.filter((n) => n.followers !== null || n.reach !== null).length;

  return (
    <>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label="Followers"
          value={totals.followers === null ? "—" : fmt(totals.followers)}
          delta={totals.growthPct}
          sub={totals.growthPct === null ? "no earlier snapshot to compare" : "across the period"}
        />
        <Kpi
          label="Net follower growth"
          value={totals.growth === null ? "—" : `${totals.growth >= 0 ? "+" : ""}${fmt(totals.growth)}`}
          sub={`${report.daysCovered} ${report.daysCovered === 1 ? "day" : "days"} of snapshots`}
        />
        <Kpi
          label="Reach"
          value={totals.reach === null ? "—" : fmt(totals.reach)}
          sub="latest day, networks that report it"
        />
        <Kpi label="Networks reporting" value={`${reporting} of 5`} sub="the rest returned nothing" />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <Card eyebrow="Trend" title="Followers over time" className="xl:col-span-2">
          <MultiLine
            days={report.daysList}
            lines={report.followerLines}
            label="Followers per network over time"
            empty="No follower counts in this period yet."
          />
        </Card>

        <Card eyebrow="By network" title="Latest snapshot">
          <ul className="mt-5 grid gap-3">
            {report.networks.map((n) => (
              <li key={n.network} className="rounded-xl border border-hairline bg-surface-2 p-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-[13px]">
                    <span className="h-2 w-2 rounded-full" style={{ background: NETWORK_COLOR[n.network] }} />
                    {NETWORK_SHORT[n.network]}
                  </span>
                  <span className="font-display text-[17px]">{n.followers === null ? "—" : fmt(n.followers)}</span>
                </div>
                <p className="mt-1 text-[12px] text-ink-dim">{growthText(n)}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card eyebrow="Detail" title="Per network" className="mt-6">
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[13px]">
            <thead className="text-[11px] uppercase tracking-[0.16em] text-ink-dim">
              <tr>
                <th className="pb-2 font-medium">Network</th>
                <th className="pb-2 text-right font-medium">Followers</th>
                <th className="pb-2 text-right font-medium">Growth</th>
                <th className="pb-2 text-right font-medium">Reach</th>
                <th className="pb-2 text-right font-medium">Snapshot</th>
              </tr>
            </thead>
            <tbody>
              {report.networks.map((n) => (
                <tr key={n.network} className="border-t border-hairline">
                  <td className="py-2.5">
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full" style={{ background: NETWORK_COLOR[n.network] }} />
                      {NETWORK_SHORT[n.network]}
                    </span>
                  </td>
                  <td className="py-2.5 text-right">{n.followers === null ? "—" : fmt(n.followers)}</td>
                  <td className="py-2.5 text-right">
                    {n.growth === null ? "—" : `${n.growth >= 0 ? "+" : ""}${fmt(n.growth)}`}
                  </td>
                  <td className="py-2.5 text-right">{n.reach === null ? "—" : fmt(n.reach)}</td>
                  <td className="py-2.5 text-right text-ink-dim">{n.day}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
