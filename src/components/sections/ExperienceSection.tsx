import type { SectionShell } from "@/content/site";
import type { Milestone } from "@/content/sections";
import SectionHead from "./SectionHead";

export default function ExperienceSection({
  section,
  milestones,
}: {
  section: SectionShell;
  milestones: Milestone[];
}) {
  return (
    <section id={section.id} className="section-shell relative z-10">
      <div className="shell">
        <SectionHead section={section} />
        <ol className="mt-14 border-t border-hairline">
          {milestones.map((milestone) => (
            <li
              key={`${milestone.period}-${milestone.title}`}
              className="grid gap-3 border-b border-hairline py-7 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-8"
            >
              <p className="text-[11px] uppercase tracking-[0.2em] text-ink-soft">
                {milestone.period}
              </p>
              <div>
                <h3 className="text-[17px] leading-snug tracking-[-0.01em]">{milestone.title}</h3>
                {milestone.organisation ? (
                  <p className="mt-1 text-[12.5px] text-violet">{milestone.organisation}</p>
                ) : null}
                {milestone.detail ? (
                  <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-ink-soft">
                    {milestone.detail}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
