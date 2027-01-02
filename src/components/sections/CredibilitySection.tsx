import type { SectionShell } from "@/content/site";
import type { CredibilityContent } from "@/content/sections";
import SectionHead from "./SectionHead";

export default function CredibilitySection({
  section,
  credibility,
}: {
  section: SectionShell;
  credibility: CredibilityContent;
}) {
  const { testimonials, partners, certifications } = credibility;

  return (
    <section id={section.id} className="section-shell relative z-10">
      <div className="shell">
        <SectionHead section={section} />

        {testimonials.length > 0 ? (
          <div className="mt-14 grid gap-5 lg:grid-cols-2">
            {testimonials.map((testimonial) => (
              <figure
                key={testimonial.quote.slice(0, 40)}
                className="rounded-xl border border-hairline bg-surface/60 p-7"
              >
                <blockquote className="text-[15px] leading-relaxed text-ink">
                  “{testimonial.quote}”
                </blockquote>
                {testimonial.name || testimonial.role ? (
                  <figcaption className="mt-5 text-[12px] text-ink-soft">
                    <span className="text-ink">{testimonial.name}</span>
                    {testimonial.role ? ` · ${testimonial.role}` : ""}
                  </figcaption>
                ) : null}
              </figure>
            ))}
          </div>
        ) : null}

        {partners.length > 0 ? (
          <div className="mt-12 border-t border-hairline pt-8">
            <p className="text-[10px] uppercase tracking-[0.22em] text-ink-soft">Worked with</p>
            <ul className="mt-5 flex flex-wrap items-center gap-x-10 gap-y-6">
              {partners.map((partner) => (
                <li key={partner.name}>
                  {partner.url ? (
                    <a href={partner.url} rel="noreferrer" target="_blank" className="inline-flex items-center">
                      {partner.logo ? (
                        <img
                          src={partner.logo.src}
                          alt={partner.logo.alt || partner.name}
                          className="h-8 w-auto opacity-80 transition-opacity hover:opacity-100"
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <span className="text-[13px] text-ink-dim hover:text-ink">{partner.name}</span>
                      )}
                    </a>
                  ) : partner.logo ? (
                    <img
                      src={partner.logo.src}
                      alt={partner.logo.alt || partner.name}
                      className="h-8 w-auto opacity-80"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <span className="text-[13px] text-ink-dim">{partner.name}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {certifications.length > 0 ? (
          <div className="mt-12 border-t border-hairline pt-8">
            <p className="text-[10px] uppercase tracking-[0.22em] text-ink-soft">Certifications</p>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {certifications.map((certification) => (
                <li key={`${certification.name}-${certification.year}`} className="text-[13px]">
                  <p className="text-ink">{certification.name}</p>
                  <p className="text-[12px] text-ink-dim">
                    {[certification.issuer, certification.year].filter(Boolean).join(" · ")}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </section>
  );
}
