import type { SectionShell } from "@/content/site";
import type { AboutContent } from "@/content/sections";
import SectionHead from "./SectionHead";

export default function AboutSection({ section, about }: { section: SectionShell; about: AboutContent }) {
  return (
    <section id={section.id} className="section-shell relative z-10">
      <div className="shell grid gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16">
        {about.portrait ? (
          <figure className="order-first lg:order-none">
            <img
              src={about.portrait.src}
              alt={about.portrait.alt || "Portrait"}
              width={about.portrait.width}
              height={about.portrait.height}
              loading="lazy"
              decoding="async"
              className="w-full rounded-xl border border-hairline object-cover"
            />
          </figure>
        ) : null}

        <div>
          <SectionHead section={section} />
          <div className="mt-8 space-y-5 text-[15px] leading-relaxed text-ink-dim">
            {about.bio.map((paragraph) => (
              <p key={paragraph.slice(0, 40)}>{paragraph}</p>
            ))}
          </div>
          {about.cv ? (
            <a
              href={about.cv.src}
              className="btn btn-ghost mt-8 inline-flex"
              download
              rel="noreferrer"
            >
              Download CV
              <span aria-hidden>↓</span>
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}
