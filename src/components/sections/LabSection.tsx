import type { SectionShell } from "@/content/site";
import type { LabItem } from "@/content/sections";
import SectionHead from "./SectionHead";

const STAGE_LABEL: Record<LabItem["stage"], string> = {
  idea: "Idea",
  prototype: "Prototype",
  live: "Live",
};

export default function LabSection({
  section,
  items,
}: {
  section: SectionShell;
  items: LabItem[];
}) {
  return (
    <section id={section.id} className="section-shell relative z-10">
      <div className="shell">
        <SectionHead section={section} />
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <article
              key={item.title}
              className="flex h-full flex-col rounded-xl border border-hairline bg-surface/60 p-6"
            >
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-hairline px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-ink-soft">
                <span
                  aria-hidden
                  className={`h-1.5 w-1.5 rounded-full ${item.stage === "live" ? "bg-violet" : "bg-ink-dim"}`}
                />
                {STAGE_LABEL[item.stage]}
              </span>
              <h3 className="mt-4 text-[16px] leading-snug tracking-[-0.01em]">{item.title}</h3>
              {item.detail ? (
                <p className="mt-2 flex-1 text-[13px] leading-relaxed text-ink-soft">{item.detail}</p>
              ) : null}
              {item.link ? (
                <a
                  href={item.link}
                  className="mt-5 inline-flex items-center gap-2 text-[12px] text-violet hover:underline"
                  rel="noreferrer"
                  target="_blank"
                >
                  Take a look <span aria-hidden>↗</span>
                </a>
              ) : null}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
