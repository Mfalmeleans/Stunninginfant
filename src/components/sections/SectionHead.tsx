import type { SectionShell } from "@/content/site";

/** The label, heading and lede every section shares. */
export default function SectionHead({ section, wide = false }: { section: SectionShell; wide?: boolean }) {
  return (
    <div className={wide ? "max-w-3xl" : "max-w-2xl"}>
      <p className="eyebrow flex items-center gap-3">
        <span aria-hidden className="h-px w-8 bg-hairline" />
        {section.label}
      </p>
      <h2 className="mt-6 text-[clamp(1.85rem,4vw,3rem)] leading-[1.04] tracking-[-0.02em]">
        {section.title}
      </h2>
      {section.lede ? (
        <p className="mt-5 text-[15px] leading-relaxed text-ink-dim">{section.lede}</p>
      ) : null}
    </div>
  );
}
