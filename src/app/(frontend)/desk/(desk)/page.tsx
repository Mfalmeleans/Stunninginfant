import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { loadOverview, NETWORKS, parseRange } from "@/lib/social/analytics";
import { label as networkLabel } from "@/lib/social/types";
import { ActivityChart, Donut, eatDateTime, fmt, Funnel, NETWORK_COLOR, NETWORK_SHORT } from "./_components/charts";
import { AlertCard, Card, Empty, Kpi } from "./_components/ui";

export default function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string; connected?: string; error?: string }>;
}) {
  return (
    <>
      <div>
        <p className="eyebrow">Overview</p>
        <h1 className="mt-2 font-display text-[clamp(1.6rem,3vw,2.2rem)] tracking-[-0.02em]">Welcome back.</h1>
        <p className="mt-1 text-[14px] text-ink-dim">
          Here is how your channels are performing, counted from your own queue.
        </p>
      </div>
      <Suspense fallback={<p className="mt-10 text-[13px] text-ink-dim">Counting the queue…</p>}>
        <Overview searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function pct(value: number | null): string {
  return value === null ? "—" : `${Math.round(value * 100)}%`;
}

async function Overview({
  searchParams,
}: {
  searchParams: Promise<{ days?: string; connected?: string; error?: string }>;
}) {
  await connection();
  const { days, connected, error } = await searchParams;
  const data = await loadOverview(parseRange(days));

  const { totals, byNetwork, audience } = data;
  const delta = totals.prevPublished > 0 ? (totals.published - totals.prevPublished) / totals.prevPublished : null;

  const sentBreakdown = NETWORKS.map((n) => ({ network: n, value: byNetwork[n].sent })).filter((r) => r.value > 0);
  const scheduledBreakdown = NETWORKS.map((n) => ({ network: n, value: byNetwork[n].scheduled })).filter((r) => r.value > 0);
  const failedBreakdown = NETWORKS.map((n) => ({ network: n, value: byNetwork[n].failed })).filter((r) => r.value > 0);
  const share = sentBreakdown.length
    ? sentBreakdown
    : NETWORKS.map((n) => ({ network: n, value: byNetwork[n].scheduled })).filter((r) => r.value > 0);

  const hasAudience = audience.followers !== null || audience.reach !== null || audience.engagements !== null;

  return (
    <>
      {connected ? (
        <p className="mt-5 rounded-xl border border-hairline bg-surface px-4 py-3 text-[14px]">
          Connected {connected} {connected === "1" ? "Page" : "Pages"}.
        </p>
      ) : null}
      {error ? (
        <p className="mt-5 rounded-xl border border-[#ff8a8a]/40 bg-[#ff8a8a]/10 px-4 py-3 text-[14px]">
          Could not finish that connection: {error}
        </p>
      ) : null}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label="Published"
          value={fmt(totals.published)}
          delta={delta}
          sub={totals.prevPublished ? `vs ${totals.prevPublished} the period before` : "in this period"}
          breakdown={sentBreakdown}
        />
        <Kpi
          label="Delivery rate"
          value={pct(totals.deliveryRate)}
          sub={totals.attempted ? `${totals.sent} of ${totals.attempted} deliveries` : "nothing attempted yet"}
          breakdown={failedBreakdown}
        />
        <Kpi
          label="Scheduled"
          value={fmt(totals.scheduled)}
          sub="waiting in the queue"
          breakdown={scheduledBreakdown}
        />
        <Kpi
          label="Failed"
          value={fmt(totals.failed)}
          sub={totals.failed ? "deliveries the networks refused" : "no delivery failed"}
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <div className="grid content-start gap-4 xl:col-span-2">
          <Card
            eyebrow="Last days"
            title="Publishing activity"
            action={
              <span className="flex items-center gap-3 text-[11px] text-ink-dim">
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-4 rounded-full bg-violet" /> published
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-4 rounded-full bg-cyan" /> scheduled
                </span>
              </span>
            }
          >
            <div className="mt-4">
              <ActivityChart points={data.daily} />
            </div>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card eyebrow="From queued to sent" title="Content funnel">
              <Funnel
                steps={[
                  { label: "Queued", value: data.funnel.queued },
                  { label: "Attempted", value: data.funnel.attempted },
                  { label: "Published somewhere", value: data.funnel.published },
                  { label: "Published everywhere", value: data.funnel.complete },
                ]}
              />
            </Card>
            <Card eyebrow="Where it went" title="Share by network">
              {share.length ? (
                <Donut slices={share} />
              ) : (
                <Empty>Nothing has been published or scheduled in this period yet.</Empty>
              )}
            </Card>
          </div>

          <Card
            eyebrow="Recently published"
            title="Top content"
            action={
              <Link href="/desk/queue" className="text-[12px] text-violet hover:underline">
                Open queue →
              </Link>
            }
          >
            {data.recent.length ? (
              <ul className="mt-4 grid gap-3">
                {data.recent.map((post) => (
                  <li key={post.id} className="rounded-xl border border-hairline bg-surface-2 p-4">
                    <p className="line-clamp-2 text-[14px] leading-relaxed">{post.caption}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-dim">
                      <span>{eatDateTime(post.scheduledAt)}</span>
                      <span className="flex items-center gap-1.5">
                        {post.targets.map((network) => (
                          <span
                            key={network}
                            title={networkLabel[network as keyof typeof networkLabel] ?? network}
                            className="h-2 w-2 rounded-full"
                            style={{ background: NETWORK_COLOR[network as keyof typeof NETWORK_COLOR] ?? "#9c9a95" }}
                          />
                        ))}
                        {post.targets.map((n) => NETWORK_SHORT[n as keyof typeof NETWORK_SHORT] ?? n).join(" · ")}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>
                Nothing has gone out yet. Once the worker publishes a post it lands here with its caption,
                time and networks.
              </Empty>
            )}
          </Card>
        </div>

        <div className="grid content-start gap-4">
          <Card eyebrow="Needs attention" title="Desk insights" id="insights">
            {data.alerts.length ? (
              <div className="mt-4 grid gap-3">
                {data.alerts.map((alert, i) => (
                  <AlertCard key={`${alert.title}-${i}`} alert={alert} />
                ))}
              </div>
            ) : (
              <Empty>Nothing needs attention. Channels are healthy and the queue has posts lined up.</Empty>
            )}
          </Card>

          <Card eyebrow="Audience" title="Followers and reach">
            {hasAudience ? (
              <div className="mt-4 grid grid-cols-2 gap-3">
                <MiniStat label="Followers" value={audience.followers === null ? "—" : fmt(audience.followers)} />
                <MiniStat label="Reach" value={audience.reach === null ? "—" : fmt(audience.reach)} />
                <MiniStat label="Engagements" value={audience.engagements === null ? "—" : fmt(audience.engagements)} />
                <MiniStat label="Engagement rate" value={pct(audience.engagementRate)} />
                <MiniStat
                  label="Follower growth"
                  value={audience.growth === null ? "—" : `${audience.growth >= 0 ? "+" : ""}${Math.round(audience.growth * 100)}%`}
                  hint={audience.growth === null ? "needs two days" : "since the first snapshot"}
                />
                <MiniStat label="Networks reporting" value={`${audience.networksWithData} of ${NETWORKS.length}`} />
              </div>
            ) : (
              <Empty>
                No audience numbers yet. They come from each network&apos;s own insights API, not from estimates.{" "}
                <Link href="/desk/insights" className="text-violet hover:underline">
                  Run the collector
                </Link>{" "}
                once a channel is connected.
              </Empty>
            )}
          </Card>

          <Card
            eyebrow="Connections"
            title="Channel health"
            action={
              <Link href="/desk/channels" className="text-[12px] text-violet hover:underline">
                Manage →
              </Link>
            }
          >
            {data.channels.length ? (
              <ul className="mt-4 grid gap-2.5">
                {data.channels.map((channel) => {
                  const daysLeft = channel.expiresAt
                    ? Math.ceil((new Date(channel.expiresAt).getTime() - data.now) / 86_400_000)
                    : null;
                  const tone =
                    daysLeft === null ? "bg-[#63d68f]" : daysLeft <= 0 ? "bg-[#ff8a8a]" : daysLeft <= 7 ? "bg-[#f5b84d]" : "bg-[#63d68f]";
                  return (
                    <li key={`${channel.network}-${channel.accountId}`} className="flex items-center justify-between gap-3 text-[13px]">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className={`h-2 w-2 shrink-0 rounded-full ${tone}`} />
                        <span className="truncate">{channel.name}</span>
                      </span>
                      <span className="shrink-0 text-[12px] text-ink-dim">
                        {daysLeft === null
                          ? networkLabel[channel.network]
                          : daysLeft <= 0
                            ? "token expired"
                            : `token ${daysLeft}d`}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Empty>
                No accounts connected. <Link href="/desk/channels" className="text-violet hover:underline">Connect one</Link> to start publishing.
              </Empty>
            )}
          </Card>

          <Card eyebrow="Coming up" title="Next in the queue">
            {data.upcoming.length ? (
              <ul className="mt-4 grid gap-2.5">
                {data.upcoming.map((post) => (
                  <li key={post.id} className="text-[13px]">
                    <p className="text-ink-dim">{eatDateTime(post.scheduledAt)}</p>
                    <p className="mt-0.5 line-clamp-1">{post.caption}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>
                Nothing scheduled. <Link href="/desk/queue#composer" className="text-violet hover:underline">Compose a post</Link> and it will appear here.
              </Empty>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}

function MiniStat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-hairline bg-surface-2 p-3">
      <p className="text-[10px] uppercase tracking-[0.18em] text-ink-dim">{label}</p>
      <p className="mt-1.5 font-display text-[20px] leading-none tracking-[-0.02em]">{value}</p>
      {hint ? <p className="mt-1 text-[11px] text-ink-dim">{hint}</p> : null}
    </div>
  );
}
