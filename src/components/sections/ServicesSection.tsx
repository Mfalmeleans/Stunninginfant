import type { SectionShell } from "@/content/site";
import type { ServiceDivision } from "@/content/sections";
import SectionHead from "./SectionHead";

export default function ServicesSection({
  section,
  divisions,
}: {
  section: SectionShell;
  divisions: ServiceDivision[];
}) {
  return (
    <section id={section.id} className="section-shell relative z-10">
      <div className="shell">
        <SectionHead section={section} />
        <div className="mt-14 grid gap-5 lg:grid-cols-2">
          {divisions.map((division, index) => (
            <article
              key={division.title}
              className="rounded-xl border border-hairline bg-surface/60 p-7"
            >
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="text-[19px] leading-tight tracking-[-0.01em]">{division.title}</h3>
                <span className="text-[10px] uppercase tracking-[0.22em] text-ink-soft">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>
              {division.blurb ? (
                <p className="mt-3 text-[13.5px] leading-relaxed text-ink-soft">{division.blurb}</p>
              ) : null}
              <ul className="mt-6 divide-y divide-hairline border-t border-hairline">
                {division.items.map((item) => (
                  <li key={item.title} className="py-4">
                    <p className="text-[13.5px] font-medium text-ink">{item.title}</p>
                    {item.detail ? (
                      <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-soft">{item.detail}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
