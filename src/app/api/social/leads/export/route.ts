import { NextResponse } from "next/server";
import { LEAD_STATUSES, listLeads, type LeadStatus } from "@/lib/infant/store";

/** Leads export as CSV. Behind the desk cookie via src/proxy.ts. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 120);
  const statusParam = url.searchParams.get("status") ?? "";
  const status = LEAD_STATUSES.includes(statusParam as LeadStatus) ? (statusParam as LeadStatus) : undefined;

  const leads = await listLeads({ q: q || undefined, status });

  const header = [
    "id",
    "created_at",
    "status",
    "name",
    "email",
    "phone",
    "project_type",
    "summary",
    "requirements",
    "budget_range",
    "timeline",
    "call_requested",
    "call_slot",
    "call_note",
    "proposal_drafted",
    "proposal_title",
    "proposal_scope",
    "brief_emailed_at",
    "studio_notified_at",
  ];

  const quote = (value: string) => `"${value.replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;

  const lines = leads.map((lead) =>
    [
      lead.id,
      lead.createdAt,
      lead.status,
      lead.name ?? "",
      lead.email ?? "",
      lead.phone ?? "",
      lead.projectType ?? "",
      lead.summary ?? "",
      lead.requirements.join(" | "),
      lead.budgetRange ?? "",
      lead.timeline ?? "",
      lead.callRequested ? "yes" : "no",
      lead.callSlot ?? "",
      lead.callNote ?? "",
      lead.proposal ? "yes" : "no",
      lead.proposal?.title ?? "",
      lead.proposal?.scopeSummary ?? "",
      lead.briefEmailedAt ?? "",
      lead.studioNotifiedAt ?? "",
    ]
      .map((cell) => quote(String(cell)))
      .join(","),
  );

  const csv = `\uFEFF${[header.map(quote).join(","), ...lines].join("\r\n")}\r\n`;

  return new NextResponse(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="infant-leads.csv"',
      "cache-control": "no-store",
    },
  });
}
