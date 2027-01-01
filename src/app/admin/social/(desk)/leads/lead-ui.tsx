import type { LeadStatus } from "@/lib/infant/store";

export const STATUS_STYLE: Record<LeadStatus, string> = {
  new: "border-violet/40 bg-violet/10 text-violet",
  contacted: "border-cyan/40 bg-cyan/10 text-cyan",
  won: "border-[#63d68f]/40 bg-[#63d68f]/10 text-[#63d68f]",
  lost: "border-hairline bg-surface-2 text-ink-dim",
};

export const STATUS_LABEL: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  won: "Won",
  lost: "Lost",
};

export function StatusPill({ status }: { status: LeadStatus }) {
  return (
    <span
      className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] ${STATUS_STYLE[status]}`}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}
