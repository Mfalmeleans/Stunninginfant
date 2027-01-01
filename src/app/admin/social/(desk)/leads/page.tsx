import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { dbConfigured } from "@/lib/social/db";
import { countLeadsByStatus, LEAD_STATUSES, listLeads, type Lead, type LeadStatus } from "@/lib/infant/store";
import { formatWhen } from "@/lib/infant/format";
import { Empty } from "../_components/ui";
import { STATUS_LABEL, StatusPill } from "./lead-ui";

export const metadata = {
  title: "Leads · Social desk",
  robots: { index: false, follow: false },
};

function parseStatus(value: string | undefined): LeadStatus | undefined {
  return LEAD_STATUSES.includes(value as LeadStatus) ? (value as LeadStatus) : undefined;
}

export default function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Infant</p>
          <h1 className="mt-2 font-display text-[clamp(1.6rem,3vw,2.2rem)] tracking-[-0.02em]">Project leads</h1>
          <p className="mt-1 max-w-2xl text-[14px] text-ink-dim">
            Briefs Infant saved from conversations on the site. Open one to read the transcript, the brief and the
            proposal draft.
          </p>
        </div>
        <a
          href="/api/social/leads/export"
          className="rounded-xl border border-hairline px-3.5 py-2 text-[13px] text-ink-dim transition-colors hover:border-ink/30 hover:text-ink"
        >
          Export CSV
        </a>
      </div>

      {!dbConfigured() ? (
        <Empty>DATABASE_URL is not set, so Infant has nowhere to save briefs. Add it and run db/schema.sql.</Empty>
      ) : (
        <Suspense fallback={<p className="mt-6 text-[13px] text-ink-dim">Reading leads</p>}>
          <LeadsBoard searchParams={searchParams} />
        </Suspense>
      )}
    </>
  );
}

async function LeadsBoard({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  await connection();
  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, 120);
  const status = parseStatus(params.status);

  const [leads, counts] = await Promise.all([listLeads({ q: q || undefined, status }), countLeadsByStatus()]);
  const total = LEAD_STATUSES.reduce((sum, key) => sum + counts[key], 0);

  const chip = (label: string, count: number, href: string, active: boolean) => (
    <Link
      key={label}
      href={href}
      className={`flex items-baseline gap-2 rounded-2xl border px-4 py-3 transition-colors ${
        active ? "border-violet/50 bg-violet/10" : "border-hairline bg-surface hover:border-ink/25"
      }`}
    >
      <span className="font-display text-[22px] leading-none tracking-[-0.02em]">{count}</span>
      <span className="text-[12px] text-ink-dim">{label}</span>
    </Link>
  );

  const withQuery = (nextStatus?: LeadStatus) => {
    const search = new URLSearchParams();
    if (nextStatus) search.set("status", nextStatus);
    if (q) search.set("q", q);
    const query = search.toString();
    return `/admin/social/leads${query ? `?${query}` : ""}`;
  };

  return (
    <>
      <div className="mt-6 flex flex-wrap gap-2.5">
        {chip("All", total, withQuery(undefined), !status)}
        {LEAD_STATUSES.map((key) => chip(STATUS_LABEL[key], counts[key], withQuery(key), status === key))}
      </div>

      <form action="/admin/social/leads" method="get" className="mt-5 flex flex-wrap items-center gap-2">
        {status ? <input type="hidden" name="status" value={status} /> : null}
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search name, email, phone, project type..."
          aria-label="Search leads"
          className="min-w-0 flex-1 rounded-xl border border-hairline bg-surface px-3.5 py-2.5 text-[14px] text-ink outline-none placeholder:text-ink-dim/70 focus:border-violet/60 sm:max-w-md"
        />
        <button
          type="submit"
          className="rounded-xl bg-violet px-4 py-2.5 text-[13px] font-semibold text-void transition-opacity hover:opacity-90"
        >
          Search
        </button>
        {q || status ? (
          <Link href="/admin/social/leads" className="px-2 text-[13px] text-ink-dim hover:text-ink">
            Clear
          </Link>
        ) : null}
      </form>

      {leads.length === 0 ? (
        <Empty>
          {q || status
            ? "No leads match that filter."
            : "No leads yet. When someone talks to Infant on the site and confirms a brief, it lands here."}
        </Empty>
      ) : (
        <ul className="mt-5 grid gap-3">
          {leads.map((lead) => (
            <li key={lead.id}>
              <LeadRow lead={lead} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function LeadRow({ lead }: { lead: Lead }) {
  const flags = [
    lead.proposal ? "Proposal drafted" : null,
    lead.callRequested ? `Call requested${lead.callSlot ? `: ${lead.callSlot}` : ""}` : null,
    lead.briefEmailedAt ? "Brief emailed" : null,
  ].filter(Boolean) as string[];

  return (
    <Link
      href={`/admin/social/leads/${lead.id}`}
      className="block rounded-2xl border border-hairline bg-surface p-4 transition-colors hover:border-violet/40 md:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-display text-[16px] tracking-[-0.01em]">
            {lead.name ?? "Unnamed visitor"}
            {lead.projectType ? <span className="text-ink-dim"> · {lead.projectType}</span> : null}
          </p>
          <p className="mt-1 truncate text-[12.5px] text-ink-dim">
            {[lead.email, lead.phone].filter(Boolean).join(" · ") || "No contact details yet"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <StatusPill status={lead.status} />
          <span className="text-[11.5px] text-ink-dim">{formatWhen(lead.createdAt)}</span>
        </div>
      </div>

      {lead.summary ? (
        <p className="mt-2.5 line-clamp-2 text-[13px] leading-relaxed text-ink-dim">{lead.summary}</p>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-2 text-[11.5px] text-ink-dim">
        {lead.budgetRange ? <span className="rounded-full border border-hairline px-2.5 py-0.5">Budget: {lead.budgetRange}</span> : null}
        {lead.timeline ? <span className="rounded-full border border-hairline px-2.5 py-0.5">Timeline: {lead.timeline}</span> : null}
        {flags.map((flag) => (
          <span key={flag} className="rounded-full border border-violet/40 bg-violet/10 px-2.5 py-0.5 text-violet">
            {flag}
          </span>
        ))}
        <span className="ml-auto font-semibold text-violet">Open brief →</span>
      </div>
    </Link>
  );
}
