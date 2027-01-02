import { Suspense } from "react";
import { connection } from "next/server";
import { parseRange } from "@/lib/social/analytics";
import { loadHashtags } from "@/lib/social/reports";
import { Card, Empty, Kpi } from "../_components/ui";
import { eatDateTime, NETWORK_COLOR, NETWORK_SHORT } from "../_components/charts";

export const metadata = { title: "Hashtags" };

export default function HashtagsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  return (
    <>
      <header>
        <p className="eyebrow">Analytics</p>
        <h1 className="mt-2 font-display text-[clamp(1.6rem,3vw,2.2rem)] tracking-[-0.02em]">Hashtags</h1>
        <p className="mt-1 max-w-xl text-[14px] text-ink-dim">
          Every tag you used in a sent caption or a network-specific override, counted from your
          own posts.
        </p>
      </header>
      <Suspense fallback={<p className="mt-10 text-[13px] text-ink-dim">Reading captions…</p>}>
        <Body searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Body({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await connection();
  const { days } = await searchParams;
  const report = await loadHashtags(parseRange(days));

  if (!report.configured) {
    return (
      <Card title="Tags in use" className="mt-8">
        <Empty>
          No database is attached yet. Set <code className="text-ink">DATABASE_URL</code> and run{" "}
          <code className="text-ink">db/schema.sql</code>; this page reads your sent captions.
        </Empty>
      </Card>
    );
  }

  if (!report.posts) {
    return (
      <Card title="Tags in use" className="mt-8">
        <Empty>
          No posts have gone out in this period yet, so there are no captions to read.
        </Empty>
      </Card>
    );
  }

  if (!report.distinct) {
    return (
      <Card title="Tags in use" className="mt-8">
        <Empty>
          None of the {report.posts} posts sent in this period used a hashtag. Write one into a
          caption and it will show up here with its count and last use.
        </Empty>
      </Card>
    );
  }

  const max = Math.max(...report.top.map((t) => t.count), 1);

  return (
    <>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Posts with tags" value={`${report.postsWithTags} of ${report.posts}`} sub="sent in this period" />
        <Kpi label="Distinct tags" value={String(report.distinct)} sub="case-insensitive" />
        <Kpi
          label="Tags per post"
          value={report.avgPerPost === null ? "—" : report.avgPerPost.toFixed(1)}
          sub="average across all sent posts"
        />
        <Kpi label="Most used" value={report.top[0] ? `#${report.top[0].tag}` : "—"} sub={report.top[0] ? `${report.top[0].count} ${report.top[0].count === 1 ? "post" : "posts"}` : undefined} />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <Card eyebrow="Top 8" title="Most used tags" className="xl:col-span-2">
          <ul className="mt-5 grid gap-3">
            {report.top.map((tag) => (
              <li key={tag.tag} className="grid grid-cols-[minmax(0,150px)_minmax(0,1fr)_36px] items-center gap-3 text-[13px]">
                <span className="truncate text-ink">#{tag.tag}</span>
                <span className="h-2 overflow-hidden rounded-full bg-surface-2">
                  <span className="block h-full rounded-full bg-violet" style={{ width: `${Math.round((tag.count / max) * 100)}%` }} />
                </span>
                <span className="text-right">{tag.count}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card eyebrow="Caveat" title="What this counts">
          <p className="mt-4 text-[13px] leading-relaxed text-ink-dim">
            These are the tags you wrote. Reach and engagement per tag would need each network to
            report metrics per hashtag, which most of them no longer expose; when a network returns
            it, it will sit beside these counts.
          </p>
        </Card>
      </div>

      <Card eyebrow="All tags" title="Every tag in the period" className="mt-6">
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-[13px]">
            <thead className="text-[11px] uppercase tracking-[0.16em] text-ink-dim">
              <tr>
                <th className="pb-2 font-medium">Tag</th>
                <th className="pb-2 text-right font-medium">Posts</th>
                <th className="pb-2 font-medium pl-6">Networks</th>
                <th className="pb-2 text-right font-medium">Last used</th>
              </tr>
            </thead>
            <tbody>
              {report.all.map((tag) => (
                <tr key={tag.tag} className="border-t border-hairline">
                  <td className="py-2.5">#{tag.tag}</td>
                  <td className="py-2.5 text-right">{tag.count}</td>
                  <td className="py-2.5 pl-6">
                    <span className="flex flex-wrap items-center gap-2 text-ink-dim">
                      {tag.networks.map((network) => (
                        <span key={network} className="flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full" style={{ background: NETWORK_COLOR[network] }} />
                          {NETWORK_SHORT[network]}
                        </span>
                      ))}
                    </span>
                  </td>
                  <td className="py-2.5 text-right text-ink-dim">{eatDateTime(tag.lastUsed)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
