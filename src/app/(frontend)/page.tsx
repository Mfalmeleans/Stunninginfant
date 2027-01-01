import Link from "next/link";
import type { SectionShell } from "@/content/site";
import { getContactDestinations, getEnquiryOptions, getShowcase, getSiteContent } from "@/lib/cms/content";
import JourneyLayer from "@/components/journey/JourneyLayer";
import SiteNav from "@/components/nav/SiteNav";
import ContactForm from "@/components/contact/ContactForm";
import ProjectCarousel from "@/components/work/ProjectCarousel";
import BeforeAfterSlider from "@/components/transformation/BeforeAfterSlider";
import AboutSection from "@/components/sections/AboutSection";
import ServicesSection from "@/components/sections/ServicesSection";
import ExperienceSection from "@/components/sections/ExperienceSection";
import LabSection from "@/components/sections/LabSection";
import CredibilitySection from "@/components/sections/CredibilitySection";
import type { Comparison } from "@/content/transformation";

function ScrollCue() {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-8 flex justify-center">
      <div className="flex flex-col items-center gap-3">
        <span className="text-[10px] uppercase tracking-[0.3em] text-ink-dim">
          Follow the light
        </span>
        <span aria-hidden className="h-10 w-px bg-gradient-to-b from-ink/40 to-transparent" />
      </div>
    </div>
  );
}

function Section({
  id,
  label,
  title,
  lede,
  index,
}: {
  id: string;
  label: string;
  title: string;
  lede: string;
  index: number;
}) {
  const flip = index % 2 === 1;

  return (
    <section id={id} className="section-shell relative z-10">
      <div className="shell">
        <div
          className={`scrim ${flip ? "scrim-right ml-auto text-right" : ""} max-w-2xl`}
        >
          <p className={`eyebrow flex items-center gap-3 ${flip ? "justify-end" : ""}`}>
            <span aria-hidden className="h-px w-8 bg-hairline" />
            {label}
          </p>
          <h2 className="mt-6 text-[clamp(1.85rem,4vw,3rem)] leading-[1.04] tracking-[-0.02em]">
            {title}
          </h2>
          <p className="mt-5 text-[15px] leading-relaxed text-ink-dim">{lede}</p>

        </div>
      </div>
    </section>
  );
}

function TransformationSection({
  section,
  comparisons,
}: {
  section: SectionShell;
  comparisons: Comparison[];
}) {
  return (
    <section id={section.id} className="section-shell relative z-10">
      <div className="shell">
        <div className="max-w-2xl">
          <p className="eyebrow flex items-center gap-3">
            <span aria-hidden className="h-px w-8 bg-hairline" />
            {section.label}
          </p>
          <h2 className="mt-6 text-[clamp(1.85rem,4vw,3rem)] leading-[1.04] tracking-[-0.02em]">
            {section.title}
          </h2>
          <p className="mt-5 text-[15px] leading-relaxed text-ink-dim">{section.lede}</p>
        </div>

        <div className="mt-14 grid gap-12 lg:grid-cols-2 lg:gap-x-10">
          {comparisons.map((comparison) => (
            <BeforeAfterSlider key={comparison.title} comparison={comparison} />
          ))}
        </div>
      </div>
    </section>
  );
}

function ContactSection({
  section,
  services,
  contactLinks,
}: {
  section: SectionShell;
  services: string[];
  contactLinks: { email: string | null; whatsapp: string | null; linkedin: string | null };
}) {
  return (
    <section id={section.id} className="section-shell relative z-10">
      <div className="shell">
        <div className="max-w-2xl">
          <p className="eyebrow flex items-center gap-3">
            <span aria-hidden className="h-px w-8 bg-hairline" />
            {section.label}
          </p>
          <h2 className="mt-6 text-[clamp(1.85rem,4vw,3rem)] leading-[1.04] tracking-[-0.02em]">
            {section.title}
          </h2>
          <p className="mt-5 text-[15px] leading-relaxed text-ink-dim">{section.lede}</p>
        </div>

        <ContactForm services={services} contactLinks={contactLinks} />
      </div>
    </section>
  );
}

function WorkSection({
  section,
  projects,
}: {
  section: SectionShell;
  projects: import("@/content/projects").ShowcaseProject[];
}) {
  // The portfolio reads left to right like the cards below it. Alternating the
  // copy here used to push the heading and intro to the right edge, over a
  // carousel that stays centred, so the section opened misaligned.
  return (
    <section id={section.id} data-layout="flush" className="section-shell relative z-10">
      <div className="shell">
        <div className="scrim max-w-2xl">
          <p className="eyebrow flex items-center gap-3">
            <span aria-hidden className="h-px w-8 bg-hairline" />
            {section.label}
          </p>
          <h2 className="mt-6 text-[clamp(1.85rem,4vw,3rem)] leading-[1.04] tracking-[-0.02em]">
            {section.title}
          </h2>
          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-ink-dim">{section.lede}</p>
        </div>

        <div className="mt-10 md:mt-12">
          <ProjectCarousel projects={projects} />
        </div>
      </div>
    </section>
  );
}

export default async function Home() {
  const [
    { site, nav, hero, sections, comparisons, about, divisions, milestones, labItems, credibility },
    projects,
    contactLinks,
    options,
  ] = await Promise.all([
    getSiteContent(),
    getShowcase(),
    getContactDestinations(),
    getEnquiryOptions(),
  ]);

  // A section with nothing real behind it does not appear at all.
  const hasCredibility =
    credibility.testimonials.length > 0 ||
    credibility.partners.length > 0 ||
    credibility.certifications.length > 0;
  const visibleSections = sections.filter((section) => section.id !== "credibility" || hasCredibility);

  return (
    <>
      <JourneyLayer />
      <SiteNav nav={nav} site={site} />
      <main className="relative z-10">
        <section id="top" className="relative min-h-[100svh] overflow-hidden">
          <div className="shell flex min-h-[100svh] flex-col justify-center pt-32 pb-28">
            <div className="scrim max-w-3xl">
              <p className="eyebrow flex items-center gap-3">
                <span aria-hidden className="h-px w-8 bg-hairline" />
                {site.role} · {site.location}
              </p>

              <h1 className="mt-7 text-[clamp(2.9rem,7.4vw,5.6rem)] leading-[0.94]">
                {hero.heading.map((line, index) => (
                  <span key={`${line}-${index}`} className="block">
                    {index === hero.heading.length - 1 ? (
                      <span className="text-violet">{line}</span>
                    ) : (
                      line
                    )}
                  </span>
                ))}
              </h1>

              <p className="mt-8 max-w-xl text-[17px] leading-relaxed text-ink-dim md:text-lg">
                {hero.support}
              </p>

              <div className="mt-10 flex flex-wrap gap-3">
                <Link href={hero.primary.href} className="btn btn-primary">
                  {hero.primary.label}
                  <span aria-hidden>↗</span>
                </Link>
                <Link href={hero.secondary.href} className="btn btn-ghost">
                  {hero.secondary.label}
                </Link>
              </div>

              <p className="mt-10 hidden max-w-sm text-[12px] leading-relaxed text-ink-dim md:block">
                {site.positioning}
              </p>
            </div>
          </div>
          <ScrollCue />
        </section>

        {visibleSections.map((section, index) =>
          section.id === "work" ? (
            <WorkSection key={section.id} section={section} projects={projects} />
          ) : section.id === "transformation" && comparisons.length > 0 ? (
            <TransformationSection
              key={section.id}
              section={section}
              comparisons={comparisons}
            />
          ) : section.id === "about" && about.bio.length > 0 ? (
            <AboutSection key={section.id} section={section} about={about} />
          ) : section.id === "services" && divisions.length > 0 ? (
            <ServicesSection key={section.id} section={section} divisions={divisions} />
          ) : section.id === "experience" && milestones.length > 0 ? (
            <ExperienceSection key={section.id} section={section} milestones={milestones} />
          ) : section.id === "lab" && labItems.length > 0 ? (
            <LabSection key={section.id} section={section} items={labItems} />
          ) : section.id === "credibility" &&
            (credibility.testimonials.length > 0 ||
              credibility.partners.length > 0 ||
              credibility.certifications.length > 0) ? (
            <CredibilitySection key={section.id} section={section} credibility={credibility} />
          ) : section.id === "contact" ? (
            <ContactSection
              key={section.id}
              section={section}
              services={options}
              contactLinks={contactLinks}
            />
          ) : (
            <Section
              key={section.id}
              id={section.id}
              label={section.label}
              title={section.title}
              lede={section.lede}
              index={index}
            />
          ),
        )}

        <footer className="relative z-10 border-t border-hairline">
          <div className="shell flex flex-col gap-4 py-10 text-[12px] text-ink-soft sm:flex-row sm:items-center sm:justify-between">
            <p>
              © {site.owner} · {site.name}
            </p>
            <p className="uppercase tracking-[0.2em]">{site.tagline}</p>
          </div>
        </footer>
      </main>
    </>
  );
}
