import { Suspense } from "react";
import { connection } from "next/server";
import { parseRange } from "@/lib/social/analytics";
import { loadAnalytics } from "@/lib/social/reports";
import { fmtExact as fmt, MultiLine, NETWORK_COLOR, NETWORK_SHORT } from "../_components/charts";
import { Card, Kpi } from "../_components/ui";
import { NeedsSnapshots, NotConfigured } from "../_components/analytics-empty";

export const metadata = { title: "Engagement" };

const pct = (value: number) => `${(value * 100).toFixed(value < 0.1 ? 1 : 0)}%`;

export default function EngagementPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  return (
    <>
      <header>
        <p className="eyebrow">Analytics</p>
        <h1 className="mt-2 font-display text-[clamp(1.6rem,3vw,2.2rem)] tracking-[-0.02em]">Engagement</h1>
        <p className="mt-1 max-w-xl text-[14px] text-ink-dim">
          How many people acted on what you published, and how that compares with how many saw it.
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
      <Card title="Engagements" className="mt-8">
        <NotConfigured />
      </Card>
    );
  }
  if (!report.ready || !report.networks.length) {
    return (
      <Card title="Engagements" className="mt-8">
        <NeedsSnapshots ready={report.ready} />
      </Card>
    );
  }

  const { totals } = report;
  const best = report.bestRate ? report.networks.find((n) => n.network === report.bestRate) : null;

  return (
    <>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label="Engagements"
          value={totals.engagements === null ? "—" : fmt(totals.engagements)}
          delta={totals.engagementChange}
          sub={totals.engagementChange === null ? "latest day, all networks" : "latest day against the first"}
        />
        <Kpi
          label="Engagement rate"
          value={totals.rate === null ? "—" : pct(totals.rate)}
          sub="engagements divided by reach"
        />
        <Kpi
          label="Most engaged network"
          value={best ? NETWORK_SHORT[best.network] : "—"}
          sub={best && best.rate !== null ? `${pct(best.rate)} of its reach` : "needs reach and engagements"}
        />
        <Kpi
          label="Reach"
          value={totals.reach === null ? "—" : fmt(totals.reach)}
          sub="latest day, networks that report it"
        />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <Card eyebrow="Trend" title="Engagements over time" className="xl:col-span-2">
          <MultiLine
            days={report.daysList}
            lines={report.engagementLines}
            label="Engagements per network over time"
            empty="No engagement counts in this period yet."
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
                  <span className="font-display text-[17px]">{n.engagements === null ? "—" : fmt(n.engagements)}</span>
                </div>
                <p className="mt-1 text-[12px] text-ink-dim">
                  {n.rate === null ? "No rate: reach or engagements missing" : `${pct(n.rate)} of ${fmt(n.reach ?? 0)} reach`}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card eyebrow="Detail" title="Per network" className="mt-6">
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-[13px]">
            <thead className="text-[11px] uppercase tracking-[0.16em] text-ink-dim">
              <tr>
                <th className="pb-2 font-medium">Network</th>
                <th className="pb-2 text-right font-medium">Engagements</th>
                <th className="pb-2 text-right font-medium">Reach</th>
                <th className="pb-2 text-right font-medium">Rate</th>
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
                  <td className="py-2.5 text-right">{n.engagements === null ? "—" : fmt(n.engagements)}</td>
                  <td className="py-2.5 text-right">{n.reach === null ? "—" : fmt(n.reach)}</td>
                  <td className="py-2.5 text-right">{n.rate === null ? "—" : pct(n.rate)}</td>
                  <td className="py-2.5 text-right text-ink-dim">{n.day}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-[12px] leading-relaxed text-ink-dim">
          Per-post engagement is not here yet: it needs each network to return metrics for
          individual posts, which is a separate pull from the daily totals above.
        </p>
      </Card>
    </>
  );
}
