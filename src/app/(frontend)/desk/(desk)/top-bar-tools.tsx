"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const RANGES = [
  { days: "7", label: "7 days" },
  { days: "30", label: "30 days" },
  { days: "90", label: "90 days" },
];

export default function TopBarTools() {
  const pathname = usePathname();
  const params = useSearchParams();
  const days = params.get("days") ?? "30";
  const q = params.get("q") ?? "";

  const rangeHref = (d: string) => {
    const next = new URLSearchParams();
    if (q) next.set("q", q);
    next.set("days", d);
    return `${pathname}?${next.toString()}`;
  };

  return (
    <>
      <form action="/desk/queue" method="get" className="min-w-0 flex-1" role="search">
        <input type="hidden" name="days" value={days} />
        <label className="flex min-w-0 items-center gap-2 rounded-full border border-hairline bg-surface px-3.5 py-2">
          <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-ink-dim" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
          </svg>
          <span className="sr-only">Search the queue</span>
          <input
            name="q"
            defaultValue={q}
            placeholder="Search captions, networks, status"
            className="w-full min-w-0 bg-transparent text-[13px] outline-none placeholder:text-ink-dim"
          />
        </label>
      </form>

      <div className="hidden items-center gap-1 rounded-full border border-hairline p-1 sm:flex" role="group" aria-label="Date range">
        {RANGES.map((range) => (
          <Link
            key={range.days}
            href={rangeHref(range.days)}
            className={`rounded-full px-3 py-1.5 text-[12px] transition-colors ${
              days === range.days ? "bg-violet/20 text-ink" : "text-ink-dim hover:text-ink"
            }`}
          >
            {range.label}
          </Link>
        ))}
      </div>

      <a
        href={`/api/social/export?days=${days}`}
        className="rounded-full border border-hairline px-3.5 py-2 text-[12px] text-ink-dim transition-colors hover:border-ink/30 hover:text-ink"
      >
        Export
      </a>

      <Link
        href="/desk/queue#composer"
        className="rounded-full bg-violet px-4 py-2 text-[12px] font-semibold text-void transition-colors hover:bg-violet-deep hover:text-ink"
      >
        New post
      </Link>
    </>
  );
}
