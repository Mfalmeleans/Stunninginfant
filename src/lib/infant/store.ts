import { db, dbConfigured } from "@/lib/social/db";

/**
 * Storage for Infant, the project intake assistant. Leads and transcripts
 * share the social layer's Postgres pool: one DATABASE_URL for the whole site.
 */

export const LEAD_STATUSES = ["new", "contacted", "won", "lost"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export type ProposalPhase = { name: string; description: string; duration?: string };

export type Proposal = {
  title: string;
  scopeSummary: string;
  deliverables: string[];
  phases: ProposalPhase[];
  assumptions: string[];
  pricingNote: string;
  draftedAt: string;
};

export type Lead = {
  id: string;
  sessionId: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  projectType: string | null;
  summary: string | null;
  requirements: string[];
  budgetRange: string | null;
  timeline: string | null;
  status: LeadStatus;
  proposal: Proposal | null;
  callRequested: boolean;
  callSlot: string | null;
  callNote: string | null;
  briefEmailedAt: string | null;
  studioNotifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ChatMessage = { role: "user" | "assistant"; content: string };

export type LeadInput = {
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  projectType?: string | null;
  summary?: string | null;
  requirements?: string[];
  budgetRange?: string | null;
  timeline?: string | null;
};

type Row = Record<string, unknown>;

const iso = (value: unknown): string | null =>
  value instanceof Date ? value.toISOString() : typeof value === "string" ? value : null;

function toLead(row: Row): Lead {
  const requirements = Array.isArray(row.requirements)
    ? (row.requirements as unknown[]).filter((item): item is string => typeof item === "string")
    : [];
  const status = LEAD_STATUSES.includes(row.status as LeadStatus) ? (row.status as LeadStatus) : "new";
  return {
    id: String(row.id),
    sessionId: String(row.session_id),
    name: (row.name as string | null) ?? null,
    email: (row.email as string | null) ?? null,
    phone: (row.phone as string | null) ?? null,
    projectType: (row.project_type as string | null) ?? null,
    summary: (row.summary as string | null) ?? null,
    requirements,
    budgetRange: (row.budget_range as string | null) ?? null,
    timeline: (row.timeline as string | null) ?? null,
    status,
    proposal: (row.proposal as Proposal | null) ?? null,
    callRequested: Boolean(row.call_requested),
    callSlot: (row.call_slot as string | null) ?? null,
    callNote: (row.call_note as string | null) ?? null,
    briefEmailedAt: iso(row.brief_emailed_at),
    studioNotifiedAt: iso(row.studio_notified_at),
    createdAt: iso(row.created_at) ?? new Date().toISOString(),
    updatedAt: iso(row.updated_at) ?? new Date().toISOString(),
  };
}

export function storageReady(): boolean {
  return dbConfigured();
}

export async function appendMessage(
  sessionId: string,
  role: "user" | "assistant",
  content: string,
): Promise<void> {
  await db().query("insert into infant_messages (session_id, role, content) values ($1, $2, $3)", [
    sessionId,
    role,
    content,
  ]);
}

export async function countMessages(sessionId: string): Promise<number> {
  const result = await db().query<{ n: string }>(
    "select count(*)::text as n from infant_messages where session_id = $1",
    [sessionId],
  );
  return Number(result.rows[0]?.n ?? 0);
}

/** The last `limit` messages, oldest first. */
export async function loadHistory(sessionId: string, limit = 24): Promise<ChatMessage[]> {
  const result = await db().query<{ role: string; content: string }>(
    `select role, content from (
       select id, role, content from infant_messages
       where session_id = $1
       order by id desc
       limit $2
     ) recent order by id asc`,
    [sessionId, limit],
  );
  return result.rows.map((row) => ({
    role: row.role === "assistant" ? "assistant" : "user",
    content: row.content,
  }));
}

export async function listSessionMessages(sessionId: string): Promise<Array<ChatMessage & { id: string; createdAt: string }>> {
  const result = await db().query<Row>(
    "select id, role, content, created_at from infant_messages where session_id = $1 order by id asc",
    [sessionId],
  );
  return result.rows.map((row) => ({
    id: String(row.id),
    role: row.role === "assistant" ? "assistant" : "user",
    content: String(row.content),
    createdAt: iso(row.created_at) ?? "",
  }));
}

export async function getLeadBySession(sessionId: string): Promise<Lead | null> {
  const result = await db().query<Row>("select * from infant_leads where session_id = $1", [sessionId]);
  return result.rows[0] ? toLead(result.rows[0]) : null;
}

export async function getLead(id: string): Promise<Lead | null> {
  const result = await db().query<Row>("select * from infant_leads where id = $1", [id]);
  return result.rows[0] ? toLead(result.rows[0]) : null;
}

export async function listLeads(filter: { q?: string; status?: LeadStatus } = {}): Promise<Lead[]> {
  const clauses: string[] = [];
  const values: unknown[] = [];
  if (filter.status) {
    values.push(filter.status);
    clauses.push(`status = $${values.length}`);
  }
  const q = filter.q?.trim();
  if (q) {
    values.push(`%${q.replace(/[%_]/g, (m) => `\\${m}`)}%`);
    const p = `$${values.length}`;
    clauses.push(
      `(coalesce(name,'') || ' ' || coalesce(email,'') || ' ' || coalesce(phone,'') || ' ' || coalesce(project_type,'') || ' ' || coalesce(summary,'') || ' ' || coalesce(budget_range,'') || ' ' || coalesce(timeline,'')) ilike ${p}`,
    );
  }
  const where = clauses.length ? `where ${clauses.join(" and ")}` : "";
  const result = await db().query<Row>(
    `select * from infant_leads ${where} order by created_at desc limit 200`,
    values,
  );
  return result.rows.map(toLead);
}

export async function countLeadsByStatus(): Promise<Record<LeadStatus, number>> {
  const result = await db().query<{ status: string; n: string }>(
    "select status, count(*)::text as n from infant_leads group by status",
  );
  const counts: Record<LeadStatus, number> = { new: 0, contacted: 0, won: 0, lost: 0 };
  for (const row of result.rows) {
    if (LEAD_STATUSES.includes(row.status as LeadStatus)) {
      counts[row.status as LeadStatus] = Number(row.n);
    }
  }
  return counts;
}

/**
 * Insert or update the lead for this conversation. Only the fields passed in
 * are touched, so a later save_lead call that adds a phone number never wipes
 * the requirements gathered earlier.
 */
export async function saveLead(sessionId: string, input: LeadInput): Promise<Lead> {
  const hasRequirements = Array.isArray(input.requirements) && input.requirements.length > 0;
  const result = await db().query<Row>(
    `insert into infant_leads (session_id, name, email, phone, project_type, summary, requirements, budget_range, timeline)
     values ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9)
     on conflict (session_id) do update set
       name         = coalesce(excluded.name, infant_leads.name),
       email        = coalesce(excluded.email, infant_leads.email),
       phone        = coalesce(excluded.phone, infant_leads.phone),
       project_type = coalesce(excluded.project_type, infant_leads.project_type),
       summary      = coalesce(excluded.summary, infant_leads.summary),
       requirements = case when $10 then excluded.requirements else infant_leads.requirements end,
       budget_range = coalesce(excluded.budget_range, infant_leads.budget_range),
       timeline     = coalesce(excluded.timeline, infant_leads.timeline),
       updated_at   = now()
     returning *`,
    [
      sessionId,
      input.name ?? null,
      input.email ?? null,
      input.phone ?? null,
      input.projectType ?? null,
      input.summary ?? null,
      JSON.stringify(input.requirements ?? []),
      input.budgetRange ?? null,
      input.timeline ?? null,
      hasRequirements,
    ],
  );
  return toLead(result.rows[0]);
}

export async function saveProposal(sessionId: string, proposal: Proposal): Promise<Lead | null> {
  const result = await db().query<Row>(
    "update infant_leads set proposal = $2::jsonb, updated_at = now() where session_id = $1 returning *",
    [sessionId, JSON.stringify(proposal)],
  );
  return result.rows[0] ? toLead(result.rows[0]) : null;
}

export async function recordCallRequest(sessionId: string, slot: string, note: string | null): Promise<Lead | null> {
  const result = await db().query<Row>(
    "update infant_leads set call_requested = true, call_slot = $2, call_note = $3, updated_at = now() where session_id = $1 returning *",
    [sessionId, slot, note],
  );
  return result.rows[0] ? toLead(result.rows[0]) : null;
}

export async function markBriefEmailed(sessionId: string): Promise<void> {
  await db().query(
    "update infant_leads set brief_emailed_at = now(), updated_at = now() where session_id = $1",
    [sessionId],
  );
}

export async function markStudioNotified(sessionId: string): Promise<void> {
  await db().query(
    "update infant_leads set studio_notified_at = now(), updated_at = now() where session_id = $1",
    [sessionId],
  );
}

export async function updateLeadStatus(id: string, status: LeadStatus): Promise<boolean> {
  const result = await db().query(
    "update infant_leads set status = $2, updated_at = now() where id = $1",
    [id, status],
  );
  return (result.rowCount ?? 0) > 0;
}
