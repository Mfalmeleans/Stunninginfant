import { site } from "@/content/site";
import type { Lead } from "./store";

/**
 * Email for Infant. Resend when RESEND_API_KEY is configured; otherwise every
 * caller gets an honest { sent: false } and Infant tells the visitor so.
 * Nothing here ever claims an email went out unless Resend accepted it.
 */

export type SendResult = { sent: boolean; reason?: string };

/** RESEND_API_URL exists so tests can point at a local mock; production uses Resend. */
function resendEndpoint(): string {
  return process.env.RESEND_API_URL?.trim() || "https://api.resend.com/emails";
}

const headerSafe = (value: string) => value.replace(/[\r\n]+/g, " ").slice(0, 200);

function sender(): string {
  return headerSafe(process.env.CONTACT_FROM_EMAIL?.trim() || "Stunning Infant <website@stunninginfant.com>");
}

async function sendEmail(args: {
  to: string;
  subject: string;
  text: string;
  replyTo?: string | null;
}): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return { sent: false, reason: "email_not_configured" };

  try {
    const response = await fetch(resendEndpoint(), {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: sender(),
        to: [headerSafe(args.to)],
        reply_to: args.replyTo ? headerSafe(args.replyTo) : undefined,
        subject: headerSafe(args.subject),
        text: args.text,
      }),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error("[infant] Resend refused", response.status, detail.slice(0, 200));
      return { sent: false, reason: `email_provider_error_${response.status}` };
    }
    return { sent: true };
  } catch (error) {
    console.error("[infant] Resend unreachable", error);
    return { sent: false, reason: "email_provider_unreachable" };
  }
}

/** The brief as plain text, shared by the visitor copy and the studio alert. */
export function briefText(lead: Lead): string {
  const lines: string[] = [];
  lines.push(`Name: ${lead.name ?? "(not given)"}`);
  lines.push(`Email: ${lead.email ?? "(not given)"}`);
  lines.push(`Phone: ${lead.phone ?? "(not given)"}`);
  lines.push(`Project type: ${lead.projectType ?? "(not given)"}`);
  lines.push("");
  lines.push("Summary:");
  lines.push(lead.summary ?? "(not given)");
  if (lead.requirements.length) {
    lines.push("");
    lines.push("Requirements:");
    for (const item of lead.requirements) lines.push(`- ${item}`);
  }
  lines.push("");
  lines.push(`Budget range: ${lead.budgetRange ?? "not discussed"}`);
  lines.push(`Timeline: ${lead.timeline ?? "not discussed"}`);
  if (lead.callRequested) {
    lines.push("");
    lines.push(`Call requested: ${lead.callSlot ?? "time not given"}`);
    if (lead.callNote) lines.push(`Call note: ${lead.callNote}`);
  }
  return lines.join("\n");
}

export async function emailBriefToVisitor(lead: Lead): Promise<SendResult> {
  if (!lead.email) return { sent: false, reason: "no_email" };
  const text = [
    `Hi ${lead.name?.split(" ")[0] ?? "there"},`,
    "",
    "Thank you for talking to Infant, the Stunning Infant project assistant. Here is the brief that was saved from your conversation:",
    "",
    briefText(lead),
    "",
    "Macleans will review this and follow up with you directly.",
    "",
    `${site.name} · ${site.location}`,
  ].join("\n");

  return sendEmail({
    to: lead.email,
    subject: "Your project brief from Stunning Infant",
    text,
    replyTo: process.env.CONTACT_TO_EMAIL?.trim() || null,
  });
}

export async function notifyStudio(lead: Lead): Promise<SendResult> {
  const to = process.env.CONTACT_TO_EMAIL?.trim();
  if (!to) return { sent: false, reason: "no_studio_inbox" };

  const text = [
    "Infant saved a new project brief.",
    "",
    briefText(lead),
    "",
    `Saved: ${lead.createdAt}`,
    "Open the desk to see the full conversation and the proposal draft: /admin/social/leads",
  ].join("\n");

  return sendEmail({
    to,
    subject: `New project brief: ${lead.name ?? "Visitor"} (${lead.projectType ?? "Project"})`,
    text,
    replyTo: lead.email,
  });
}
