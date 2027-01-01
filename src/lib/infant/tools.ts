import type { ToolDef } from "./anthropic";
import { emailBriefToVisitor, notifyStudio } from "./notify";
import * as store from "./store";

/**
 * The four things Infant can actually do. Each returns a plain object that is
 * handed back to the model as the tool result, so the model can only report
 * what really happened.
 */

const clean = (value: unknown, max: number): string | null => {
  if (typeof value !== "string") return null;
  const text = value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .trim()
    .slice(0, max);
  return text ? text : null;
};

const cleanList = (value: unknown, max: number, maxItems = 15): string[] =>
  Array.isArray(value)
    ? value
        .map((item) => clean(item, max))
        .filter((item): item is string => Boolean(item))
        .slice(0, maxItems)
    : [];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const INFANT_TOOLS: ToolDef[] = [
  {
    name: "save_lead",
    description:
      "Save or update the visitor's project brief in the studio's database after they have confirmed the summary. Call again later with the same or new fields to update it.",
    input_schema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Visitor's full name" },
        email: { type: "string", description: "Visitor's email address" },
        phone: { type: "string", description: "Visitor's phone number with country code if given" },
        project_type: {
          type: "string",
          description: "One of: Website, SaaS product, E-commerce store, Mobile app, Custom software, Other",
        },
        summary: { type: "string", description: "Two or three sentences describing what the visitor wants built" },
        requirements: {
          type: "array",
          items: { type: "string" },
          description: "Key features, needs or open questions the visitor mentioned",
        },
        budget_range: { type: "string", description: "Budget range exactly as the visitor stated it; omit if not given" },
        timeline: { type: "string", description: "When they want it or any deadline they stated; omit if not given" },
      },
      required: ["name", "email", "summary"],
    },
  },
  {
    name: "email_brief",
    description:
      "Email the visitor a copy of their saved brief. Only call after the visitor has confirmed the email address. Returns sent: true only when the email provider accepted it.",
    input_schema: {
      type: "object",
      properties: {
        email: { type: "string", description: "Email address to send to; defaults to the saved lead email" },
      },
      required: [],
    },
  },
  {
    name: "request_call",
    description:
      "Record that the visitor would like a call with Macleans at a day and time they suggested. This is a request, not a confirmed booking.",
    input_schema: {
      type: "object",
      properties: {
        preferred_time: { type: "string", description: "The day and time the visitor suggested, with timezone if given" },
        note: { type: "string", description: "Anything else the visitor wants Macleans to know before the call" },
      },
      required: ["preferred_time"],
    },
  },
  {
    name: "draft_proposal",
    description:
      "Save a structured proposal outline for Macleans to review and finalise. Internal draft only; never include invented prices.",
    input_schema: {
      type: "object",
      properties: {
        title: { type: "string", description: "Short proposal title" },
        scope_summary: { type: "string", description: "What the project covers, in two or three sentences" },
        deliverables: { type: "array", items: { type: "string" }, description: "What the visitor receives" },
        phases: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              description: { type: "string" },
              duration: { type: "string" },
            },
            required: ["name", "description"],
          },
          description: "Suggested phases, in order",
        },
        assumptions: { type: "array", items: { type: "string" }, description: "Things that must hold, or decisions still open" },
        pricing_note: {
          type: "string",
          description: "Pricing to be confirmed by Macleans after review; do not put invented amounts here",
        },
      },
      required: ["title", "scope_summary", "deliverables"],
    },
  },
];

const STORAGE_UNAVAILABLE = {
  ok: false,
  error: "storage_unavailable",
  message: "Brief storage is not configured. Ask the visitor to use the contact form on the page instead.",
};

const NO_LEAD = {
  ok: false,
  error: "no_lead",
  message: "No brief has been saved for this conversation yet. Call save_lead first, after the visitor confirms.",
};

export type ToolOutcome = { result: Record<string, unknown>; label: string };

export const TOOL_LABEL: Record<string, string> = {
  save_lead: "Saving your brief",
  email_brief: "Preparing your email copy",
  request_call: "Recording your call request",
  draft_proposal: "Drafting the proposal outline",
};

async function saveLeadTool(sessionId: string, input: Record<string, unknown>) {
  const name = clean(input.name, 120);
  const email = clean(input.email, 200);
  const summary = clean(input.summary, 2000);
  if (!name || name.length < 2) return { ok: false, error: "name is required (the visitor's full name)" };
  if (!email || !EMAIL_PATTERN.test(email)) return { ok: false, error: "a valid email address is required" };

  const before = await store.getLeadBySession(sessionId);
  const lead = await store.saveLead(sessionId, {
    name,
    email,
    phone: clean(input.phone, 40),
    projectType: clean(input.project_type, 80) ?? before?.projectType ?? null,
    summary: summary ?? before?.summary ?? null,
    requirements: cleanList(input.requirements, 300, 15),
    budgetRange: clean(input.budget_range, 120),
    timeline: clean(input.timeline, 120),
  });

  let studioNotified = Boolean(lead.studioNotifiedAt);
  let notifyReason: string | undefined;
  if (!studioNotified) {
    const sent = await notifyStudio(lead);
    if (sent.sent) {
      await store.markStudioNotified(sessionId);
      studioNotified = true;
    } else {
      notifyReason = sent.reason;
    }
  }

  return {
    ok: true,
    saved: true,
    updated: Boolean(before),
    lead_id: lead.id,
    studio_notified: studioNotified,
    ...(notifyReason ? { studio_notify_note: notifyReason } : {}),
    note: "The brief is saved and Macleans can see it in the studio desk.",
  };
}

async function emailBriefTool(sessionId: string, input: Record<string, unknown>) {
  const lead = await store.getLeadBySession(sessionId);
  if (!lead) return NO_LEAD;

  let target = lead;
  const override = clean(input.email, 200);
  if (override && override !== lead.email) {
    if (!EMAIL_PATTERN.test(override)) return { ok: false, error: "that email address is not valid; ask the visitor to check it" };
    target = await store.saveLead(sessionId, { email: override });
  }
  if (!target.email) return { ok: false, error: "no email address on the brief yet" };

  const sent = await emailBriefToVisitor(target);
  if (sent.sent) {
    await store.markBriefEmailed(sessionId);
    return { ok: true, sent: true, to: target.email };
  }
  return {
    ok: true,
    sent: false,
    reason: sent.reason,
    message:
      "The email copy could not be sent right now. Tell the visitor honestly that the email copy is not available yet and that Macleans will send the brief to them directly.",
  };
}

async function requestCallTool(sessionId: string, input: Record<string, unknown>) {
  const lead = await store.getLeadBySession(sessionId);
  if (!lead) return NO_LEAD;

  const slot = clean(input.preferred_time, 160);
  if (!slot) return { ok: false, error: "preferred_time is required" };

  await store.recordCallRequest(sessionId, slot, clean(input.note, 500));
  return {
    ok: true,
    recorded: true,
    confirmed: false,
    preferred_time: slot,
    note: "Call request saved. It is not a confirmed booking: Macleans will confirm the time with the visitor.",
  };
}

async function draftProposalTool(sessionId: string, input: Record<string, unknown>) {
  const lead = await store.getLeadBySession(sessionId);
  if (!lead) return NO_LEAD;

  const title = clean(input.title, 160);
  const scopeSummary = clean(input.scope_summary, 2000);
  const deliverables = cleanList(input.deliverables, 300, 15);
  if (!title || !scopeSummary || deliverables.length === 0) {
    return { ok: false, error: "title, scope_summary and at least one deliverable are required" };
  }

  const phases = (Array.isArray(input.phases) ? input.phases : [])
    .slice(0, 8)
    .map((phase) => {
      const record = (phase ?? {}) as Record<string, unknown>;
      return {
        name: clean(record.name, 120) ?? "Phase",
        description: clean(record.description, 600) ?? "",
        duration: clean(record.duration, 80) ?? undefined,
      };
    })
    .filter((phase) => phase.description.length > 0);

  const proposal: store.Proposal = {
    title,
    scopeSummary,
    deliverables,
    phases,
    assumptions: cleanList(input.assumptions, 300, 10),
    pricingNote: clean(input.pricing_note, 300) ?? "Pricing to be confirmed by Macleans after review.",
    draftedAt: new Date().toISOString(),
  };

  const saved = await store.saveProposal(sessionId, proposal);
  if (!saved) return { ok: false, error: "could not save the proposal; the brief may have been removed" };

  return {
    ok: true,
    drafted: true,
    note: "Proposal outline saved as a draft for Macleans to review and finalise. It is not a final quote or commitment.",
  };
}

export async function runInfantTool(
  sessionId: string,
  name: string,
  input: Record<string, unknown>,
): Promise<ToolOutcome> {
  const label = TOOL_LABEL[name] ?? "Working on it";
  try {
    if (!store.storageReady()) return { result: STORAGE_UNAVAILABLE, label };

    let result: Record<string, unknown>;
    switch (name) {
      case "save_lead":
        result = await saveLeadTool(sessionId, input ?? {});
        break;
      case "email_brief":
        result = await emailBriefTool(sessionId, input ?? {});
        break;
      case "request_call":
        result = await requestCallTool(sessionId, input ?? {});
        break;
      case "draft_proposal":
        result = await draftProposalTool(sessionId, input ?? {});
        break;
      default:
        result = { ok: false, error: `unknown tool: ${name}` };
    }
    return { result, label };
  } catch (error) {
    console.error(`[infant] tool ${name} failed`, error);
    return {
      result: { ok: false, error: "tool_failed", message: "That action failed on the server. Tell the visitor honestly and suggest the contact form." },
      label,
    };
  }
}
