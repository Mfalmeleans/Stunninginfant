import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { listDeskPosts } from "@/lib/social/analytics";
import { postState, STATE_LABEL } from "@/lib/social/queue";
import { label as networkLabel } from "@/lib/social/types";
import Composer from "../../composer";
import Queue from "../../queue";

export default function QueuePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  return (
    <>
      <div>
        <p className="eyebrow">Queue</p>
        <h1 className="mt-2 font-display text-[clamp(1.6rem,3vw,2.2rem)] tracking-[-0.02em]">
          Compose, schedule, and watch it go.
        </h1>
        <p className="mt-1 max-w-2xl text-[14px] text-ink-dim">
          One caption, any number of networks. The worker claims whatever is due every five minutes.
        </p>
      </div>

      <div id="composer" className="scroll-mt-24">
        <Composer />
      </div>

      <section className="mt-12">
        <p className="eyebrow">History</p>
        <h2 className="mt-1.5 font-display text-[19px] tracking-[-0.01em]">Posts</h2>
        <Suspense fallback={<p className="mt-6 text-[13px] text-ink-dim">Reading the queue</p>}>
          <QueueList searchParams={searchParams} />
        </Suspense>
      </section>
    </>
  );
}

function haystack(post: Awaited<ReturnType<typeof listDeskPosts>>[number]): string {
  return [
    post.caption,
    ...Object.values(post.overrides ?? {}),
    ...post.targets,
    ...post.targets.map((n) => networkLabel[n as keyof typeof networkLabel] ?? n),
    STATE_LABEL[postState(post)],
    ...Object.entries(post.status ?? {}).flatMap(([network, entry]) => [
      network,
      entry.state,
      entry.error ?? "",
    ]),
    post.mediaUrl ? "media" : "",
  ]
    .join(" ")
    .toLowerCase();
}

async function QueueList({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await connection();
  const [{ q }, posts] = await Promise.all([searchParams, listDeskPosts()]);
  const query = (q ?? "").trim();
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const visible = terms.length ? posts.filter((post) => terms.every((t) => haystack(post).includes(t))) : posts;

  return (
    <>
      {query ? (
        <p className="mt-4 flex flex-wrap items-center gap-2 text-[13px] text-ink-dim">
          <span>
            {visible.length} {visible.length === 1 ? "post" : "posts"} matching “{query}”
          </span>
          <Link href="/desk/queue" className="text-violet hover:underline">
            Clear search
          </Link>
        </p>
      ) : null}
      {query && !visible.length ? (
        <p className="mt-6 rounded-xl border border-dashed border-hairline px-4 py-6 text-[13px] text-ink-dim">
          No post matches that. Try a word from the caption, a network name, or a state like failed or scheduled.
        </p>
      ) : (
        <Queue posts={visible} />
      )}
    </>
  );
}
