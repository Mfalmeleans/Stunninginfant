import Link from "next/link";
import type { Alert, AlertLevel } from "@/lib/social/analytics";
import type { Network } from "@/lib/social/types";
import { fmt, NETWORK_COLOR, NETWORK_SHORT } from "./charts";

export function Card({
  eyebrow,
  title,
  action,
  children,
  className,
  id,
}: {
  eyebrow?: string;
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`rounded-2xl border border-hairline bg-surface p-5 md:p-6 ${className ?? ""}`}>
      <header className="flex items-start justify-between gap-3">
        <div>
          {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
          <h2 className="mt-1.5 font-display text-[17px] tracking-[-0.01em]">{title}</h2>
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

export function Kpi({
  label,
  value,
  sub,
  delta,
  breakdown,
}: {
  label: string;
  value: string;
  sub?: string;
  delta?: number | null;
  breakdown?: Array<{ network: Network; value: number }>;
}) {
  const up = typeof delta === "number" && delta >= 0;
  return (
    <div className="rounded-2xl border border-hairline bg-surface p-5">
      <p className="text-[11px] uppercase tracking-[0.2em] text-ink-dim">{label}</p>
      <p className="mt-3 font-display text-[30px] leading-none tracking-[-0.02em]">{value}</p>
      <div className="mt-3 flex items-center gap-2 text-[12px] text-ink-dim">
        {typeof delta === "number" ? (
          <span className={up ? "text-[#63d68f]" : "text-[#ff8a8a]"}>
            {up ? "▲" : "▼"} {Math.abs(Math.round(delta * 100))}%
          </span>
        ) : null}
        {sub ? <span>{sub}</span> : null}
      </div>
      {breakdown && breakdown.length ? (
        <ul className="mt-4 grid gap-1.5 border-t border-hairline pt-3 text-[12px]">
          {breakdown.map((row) => (
            <li key={row.network} className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-ink-dim">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: NETWORK_COLOR[row.network] }} />
                {NETWORK_SHORT[row.network]}
              </span>
              <span>{fmt(row.value)}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

const LEVEL_STYLE: Record<AlertLevel, { label: string; className: string }> = {
  high: { label: "High priority", className: "text-[#ff8a8a] border-[#ff8a8a]/30 bg-[#ff8a8a]/10" },
  opportunity: { label: "Opportunity", className: "text-violet border-violet/40 bg-violet/10" },
  reminder: { label: "Reminder", className: "text-cyan border-cyan/40 bg-cyan/10" },
};

export function AlertCard({ alert }: { alert: Alert }) {
  const style = LEVEL_STYLE[alert.level];
  return (
    <article className="rounded-2xl border border-hairline bg-surface-2 p-4">
      <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] ${style.className}`}>
        {style.label}
      </span>
      <h3 className="mt-3 font-display text-[15px] leading-snug tracking-[-0.01em]">{alert.title}</h3>
      <p className="mt-1.5 text-[13px] leading-relaxed text-ink-dim">{alert.body}</p>
      {alert.href ? (
        <Link href={alert.href} className="mt-3 inline-block text-[12px] font-semibold text-violet hover:underline">
          {alert.cta ?? "Open"} →
        </Link>
      ) : null}
    </article>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-5 rounded-xl border border-dashed border-hairline px-4 py-5 text-[13px] leading-relaxed text-ink-dim">
      {children}
    </p>
  );
}
