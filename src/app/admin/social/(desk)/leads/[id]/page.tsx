import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  getLead,
  LEAD_STATUSES,
  listSessionMessages,
  type Lead,
  type Proposal,
} from "@/lib/infant/store";
import { formatClock, formatWhen } from "@/lib/infant/format";
import { Card } from "../../_components/ui";
import { setLeadStatus } from "../actions";
import { STATUS_LABEL, StatusPill } from "../lead-ui";

export const metadata = {
  title: "Lead · Social desk",
  robots: { index: false, follow: false },
};

// Reads the lead and transcript per request; nothing here can be prerendered.
export const instant = false;

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 border-b border-hairline py-2.5 last:border-b-0">
      <span className="w-28 shrink-0 text-[11px] uppercase tracking-[0.16em] text-ink-dim">{label}</span>
      <span className="min-w-0 flex-1 break-words text-[13.5px] text-ink">{children}</span>
    </div>
  );
}

function ProposalCard({ proposal }: { proposal: Proposal }) {
  return (
    <Card
      eyebrow="Draft for review"
      title={proposal.title}
      action={<span className="text-[11.5px] text-ink-dim">Drafted {formatWhen(proposal.draftedAt)}</span>}
    >
      <p className="mt-3 text-[13.5px] leading-relaxed text-ink-dim">{proposal.scopeSummary}</p>

      {proposal.deliverables.length ? (
        <div className="mt-4">
          <p className="text-[11px] uppercase tracking-[0.16em] text-ink-dim">Deliverables</p>
          <ul className="mt-2 grid gap-1.5 text-[13.5px] leading-relaxed">
            {proposal.deliverables.map((item, index) => (
              <li key={`${index}-${item}`} className="flex gap-2">
                <span aria-hidden className="mt-[9px] size-1.5 shrink-0 rounded-full bg-violet" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {proposal.phases.length ? (
        <div className="mt-4">
          <p className="text-[11px] uppercase tracking-[0.16em] text-ink-dim">Phases</p>
          <ol className="mt-2 grid gap-2">
            {proposal.phases.map((phase, index) => (
              <li key={`${index}-${phase.name}`} className="rounded-xl border border-hairline bg-surface-2 p-3">
                <p className="flex flex-wrap items-baseline justify-between gap-2 text-[13.5px] font-semibold">
                  <span>
                    {index + 1}. {phase.name}
                  </span>
                  {phase.duration ? <span className="text-[11.5px] font-normal text-ink-dim">{phase.duration}</span> : null}
                </p>
                {phase.description ? (
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-dim">{phase.description}</p>
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {proposal.assumptions.length ? (
        <div className="mt-4">
          <p className="text-[11px] uppercase tracking-[0.16em] text-ink-dim">Assumptions and open questions</p>
          <ul className="mt-2 grid gap-1.5 text-[13.5px] leading-relaxed text-ink-dim">
            {proposal.assumptions.map((item, index) => (
              <li key={`${index}-${item}`}>- {item}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <p className="mt-4 rounded-xl border border-cyan/30 bg-cyan/5 p-3 text-[13px] leading-relaxed text-ink">
        <span className="font-semibold text-cyan">Pricing note: </span>
        {proposal.pricingNote}
      </p>
    </Card>
  );
}

function BriefCard({ lead }: { lead: Lead }) {
  return (
    <Card eyebrow="Brief" title="What the visitor wants built">
      <p className="mt-3 whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink">
        {lead.summary ?? "No summary saved yet."}
      </p>

      {lead.requirements.length ? (
        <div className="mt-4">
          <p className="text-[11px] uppercase tracking-[0.16em] text-ink-dim">Requirements</p>
          <ul className="mt-2 grid gap-1.5 text-[13.5px] leading-relaxed">
            {lead.requirements.map((item, index) => (
              <li key={`${index}-${item}`} className="flex gap-2">
                <span aria-hidden className="mt-[9px] size-1.5 shrink-0 rounded-full bg-cyan" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {lead.callRequested ? (
        <div className="mt-4 rounded-xl border border-violet/40 bg-violet/10 p-3">
          <p className="text-[11px] uppercase tracking-[0.16em] text-violet">Call requested (not yet confirmed)</p>
          <p className="mt-1 text-[13.5px] text-ink">{lead.callSlot ?? "Time not given"}</p>
          {lead.callNote ? <p className="mt-1 text-[13px] leading-relaxed text-ink-dim">{lead.callNote}</p> : null}
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[11.5px] text-ink-dim">
        <span>Brief emailed: {lead.briefEmailedAt ? formatWhen(lead.briefEmailedAt) : "not sent"}</span>
        <span>Studio notified: {lead.studioNotifiedAt ? formatWhen(lead.studioNotifiedAt) : "not emailed"}</span>
      </div>
    </Card>
  );
}

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const lead = await getLead(id);
  if (!lead) notFound();

  const transcript = await listSessionMessages(lead.sessionId);

  return (
    <>
      <Link href="/admin/social/leads" className="text-[13px] text-ink-dim transition-colors hover:text-ink">
        ← All leads
      </Link>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">
            {lead.projectType ?? "Project"} · {formatWhen(lead.createdAt)}
          </p>
          <h1 className="mt-2 font-display text-[clamp(1.6rem,3vw,2.2rem)] tracking-[-0.02em]">
            {lead.name ?? "Unnamed visitor"}
          </h1>
        </div>
        <StatusPill status={lead.status} />
      </div>

      <div className="mt-6 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)]">
        <div className="grid gap-4">
          <Card eyebrow="Contact" title="Who is asking">
            <div className="mt-2">
              <Row label="Email">
                {lead.email ? (
                  <a href={`mailto:${lead.email}`} className="text-violet hover:underline">
                    {lead.email}
                  </a>
                ) : (
                  "Not given"
                )}
              </Row>
              <Row label="Phone">
                {lead.phone ? (
                  <a href={`tel:${lead.phone}`} className="text-violet hover:underline">
                    {lead.phone}
                  </a>
                ) : (
                  "Not given"
                )}
              </Row>
              <Row label="Project type">{lead.projectType ?? "Not given"}</Row>
              <Row label="Budget range">{lead.budgetRange ?? "Not discussed"}</Row>
              <Row label="Timeline">{lead.timeline ?? "Not discussed"}</Row>
              <Row label="Last updated">{formatWhen(lead.updatedAt)}</Row>
            </div>

            <form action={setLeadStatus} className="mt-4 flex flex-wrap items-center gap-2 border-t border-hairline pt-4">
              <input type="hidden" name="id" value={lead.id} />
              <label htmlFor="lead-status" className="text-[12px] uppercase tracking-[0.16em] text-ink-dim">
                Status
              </label>
              <select
                id="lead-status"
                name="status"
                defaultValue={lead.status}
                className="rounded-xl border border-hairline bg-surface-2 px-3 py-2 text-[13px] text-ink outline-none focus:border-violet/60"
              >
                {LEAD_STATUSES.map((key) => (
                  <option key={key} value={key}>
                    {STATUS_LABEL[key]}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="rounded-xl bg-violet px-4 py-2 text-[13px] font-semibold text-void transition-opacity hover:opacity-90"
              >
                Update status
              </button>
            </form>
          </Card>

          <BriefCard lead={lead} />

          {lead.proposal ? (
            <ProposalCard proposal={lead.proposal} />
          ) : (
            <Card eyebrow="Proposal" title="No proposal draft yet">
              <p className="mt-2 text-[13px] leading-relaxed text-ink-dim">
                Infant drafts a proposal outline when the visitor asks for one after the brief is saved. It will
                appear here for you to review, edit and finalise.
              </p>
            </Card>
          )}
        </div>

        <Card eyebrow="Transcript" title={`${transcript.length} messages`} className="lg:sticky lg:top-20">
          {transcript.length === 0 ? (
            <p className="mt-4 text-[13px] text-ink-dim">No messages stored for this conversation.</p>
          ) : (
            <div className="mt-4 max-h-[68vh] space-y-3 overflow-y-auto pr-1">
              {transcript.map((message) => (
                <div key={message.id} className={message.role === "user" ? "flex justify-end" : "flex justify-start"}>
                  <div
                    className={`max-w-[90%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                      message.role === "user"
                        ? "rounded-tr-md bg-violet text-void"
                        : "rounded-tl-md border border-hairline bg-surface-2 text-ink"
                    }`}
                  >
                    {message.content}
                    <span
                      className={`mt-1.5 block text-[10px] ${
                        message.role === "user" ? "text-void/60" : "text-ink-dim/70"
                      }`}
                    >
                      {message.role === "user" ? "Visitor" : "Infant"} · {formatClock(message.createdAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
