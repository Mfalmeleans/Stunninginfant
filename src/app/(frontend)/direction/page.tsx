import Link from "next/link";
import type { Metadata } from "next";
import { projects, sectionOrder, services } from "@/content/site";

export const metadata: Metadata = {
  title: "Direction board",
  description:
    "Phase 1 direction for the Stunning Infant site: palette, type, components and the layout concept for every section.",
  robots: { index: false, follow: false },
};

const palette = [
  { name: "Void", hex: "#0B0B0F", use: "Page background, every section", dark: true },
  { name: "Ink", hex: "#F2F0EA", use: "Body copy, headings, hairlines at 12%", dark: false },
  { name: "Violet", hex: "#7C5CFF", use: "Primary accent, one per screen", dark: false },
  { name: "Cyan", hex: "#4FD8E8", use: "Focus rings, rare emphasis", dark: false },
];

const concepts: Record<string, string> = {
  Hero:
    "Asymmetric split. Type at left on a 5/12 baseline, sculpture bleeding off the right edge. Nothing centred, nothing in a card.",
  Transformation:
    "Full-bleed draggable comparison. Two coded interfaces, one before and one after, with a hairline handle and labels outside the frame.",
  About:
    "Editorial spread. Portrait sits in the outer margin, biography runs as a single measured column with a pull quote and a CV link.",
  Services:
    "Two divisions stacked as typographic rows that expand in place. No cards, no icons, one enquiry link per row.",
  "Selected Work":
    "A filter rail above large visual plates that alternate left and right. Each plate carries name, focus and status, nothing else.",
  Experience:
    "A vertical timeline on a hairline spine. Milestones are single lines that expand to detail on open.",
  "Innovation Lab":
    "The one inverted section: violet-washed surface, oversized animated type, one interactive visualisation. Clearly a different room.",
  Credibility:
    "Quiet and factual. Logos, certifications and roles on a grid of hairlines. Testimonials stay hidden until real quotes exist.",
  Contact:
    "Two columns: the form on the left, direct channels on the right. Success and error states designed, not default.",
};

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-3 border-t border-hairline py-5 md:grid-cols-[220px_1fr] md:gap-10">
      <p className="font-display text-[15px] text-ink">{label}</p>
      <div className="text-[14px] leading-relaxed text-ink-dim">{children}</div>
    </div>
  );
}

export default function Direction() {
  return (
    <main className="shell py-20 md:py-28">
      <Link href="/" className="text-[13px] text-ink-dim hover:text-ink">
        ← Back to the hero
      </Link>

      <header className="mt-10 max-w-3xl">
        <p className="eyebrow">Phase 1 of 5 · Direction</p>
        <h1 className="mt-5 text-[clamp(2.2rem,4.6vw,3.4rem)] leading-[1.02]">
          The visual language, before a single section is built.
        </h1>
        <p className="mt-5 text-[15px] leading-relaxed text-ink-dim">
          Approve or change this and Phase 2 starts from it. Everything below is
          live in code, not a picture of an idea.
        </p>
      </header>

      <section className="mt-20">
        <h2 className="text-[clamp(1.5rem,2.4vw,2rem)]">Palette</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {palette.map((swatch) => (
            <div key={swatch.name} className="border border-hairline">
              <div
                className="h-28 border-b border-hairline"
                style={{ backgroundColor: swatch.hex }}
              />
              <div className="p-4">
                <p className="font-display text-[15px]">{swatch.name}</p>
                <p className="mt-1 font-mono text-[12px] text-ink-dim">{swatch.hex}</p>
                <p className="mt-3 text-[12.5px] leading-relaxed text-ink-dim">{swatch.use}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-20">
        <h2 className="text-[clamp(1.5rem,2.4vw,2rem)]">Type</h2>
        <div className="mt-8 grid gap-10 lg:grid-cols-2">
          <div className="border border-hairline p-6">
            <p className="eyebrow">Display · Syne</p>
            <p className="mt-6 font-display text-[clamp(2rem,4vw,3rem)] leading-[0.98]">
              Ideas. Technology. Impact.
            </p>
            <p className="mt-6 text-[13px] leading-relaxed text-ink-dim">
              Set tight, negative tracking, used for headings and nothing else.
            </p>
          </div>
          <div className="border border-hairline p-6">
            <p className="eyebrow">Body · Manrope</p>
            <p className="mt-6 text-[17px] leading-relaxed">
              I build digital solutions, develop business opportunities and
              transform ambitious ideas into practical, scalable experiences.
            </p>
            <p className="mt-6 text-[13px] leading-relaxed text-ink-dim">
              Readable at 15 to 18px, generous line height, dimmed to 60% ink for
              supporting copy.
            </p>
          </div>
        </div>
      </section>

      <section className="mt-20">
        <h2 className="text-[clamp(1.5rem,2.4vw,2rem)]">Components</h2>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <span className="btn btn-primary">Primary action</span>
          <span className="btn btn-ghost">Secondary action</span>
          <span className="btn btn-ghost opacity-40" aria-disabled="true">
            Disabled
          </span>
          <span className="rounded-full border border-cyan px-3 py-1 text-[12px] text-cyan">
            Focus ring, cyan
          </span>
        </div>
        <p className="mt-5 max-w-xl text-[13.5px] leading-relaxed text-ink-dim">
          One filled button per view. Everything secondary is a hairline ghost.
          Radii stay at pill for actions and square for surfaces, so the two
          never compete.
        </p>
      </section>

      <section className="mt-20">
        <h2 className="text-[clamp(1.5rem,2.4vw,2rem)]">Section layout concepts</h2>
        <p className="mt-3 text-[13.5px] text-ink-dim">
          Ten sections, ten different shapes. No section repeats another&rsquo;s layout.
        </p>
        <div className="mt-8">
          {sectionOrder.map((section, index) => (
            <Row key={section} label={`${String(index + 1).padStart(2, "0")} · ${section}`}>
              {concepts[section]}
            </Row>
          ))}
        </div>
      </section>

      <section className="mt-20">
        <h2 className="text-[clamp(1.5rem,2.4vw,2rem)]">Content rules</h2>
        <div className="mt-8">
          <Row label="Placeholders">Nothing invented. Missing facts read as labelled placeholders, never plausible numbers.</Row>
          <Row label="Case studies">Challenge, role, solution, technologies, screenshots, status and live link. Status is one of live, in development or concept.</Row>
          <Row label="Testimonials">Built but hidden until real quotes exist.</Row>
          <Row label="Concept demonstrations">The four Transformation examples are labelled Concept demonstration.</Row>
        </div>
      </section>

      <section className="mt-20 grid gap-10 lg:grid-cols-2">
        <div>
          <h2 className="text-[clamp(1.5rem,2.4vw,2rem)]">Services as rows</h2>
          <div className="mt-6 space-y-6">
            {services.map((group) => (
              <div key={group.title} className="border-t border-hairline pt-5">
                <p className="font-display text-[17px]">{group.title}</p>
                <p className="mt-2 text-[13.5px] text-ink-dim">{group.blurb}</p>
                <ul className="mt-4 space-y-2">
                  {group.items.map((item) => (
                    <li key={item} className="text-[13.5px] text-ink-dim">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-[clamp(1.5rem,2.4vw,2rem)]">Work, awaiting detail</h2>
          <ul className="mt-6 space-y-4">
            {projects.map((project) => (
              <li key={project.name} className="border-t border-hairline pt-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-display text-[16px]">{project.name}</p>
                  <span className="text-[11px] uppercase tracking-[0.18em] text-ink-dim">
                    {project.status}
                  </span>
                </div>
                <p className="mt-1.5 text-[13.5px] text-ink-dim">{project.focus}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mt-20 border-t border-hairline pt-10">
        <h2 className="text-[clamp(1.5rem,2.4vw,2rem)]">What Phase 2 needs from you</h2>
        <ul className="mt-6 grid gap-3 text-[14px] text-ink-dim sm:grid-cols-2">
          {[
            "Portrait and short biography",
            "CV as PDF",
            "Screenshots, your role and links per project",
            "Timeline dates and milestones",
            "Certifications and verified testimonials",
            "Email, WhatsApp number and social links",
            "Logo, if one exists, and the domain",
          ].map((item) => (
            <li key={item} className="flex gap-3">
              <span aria-hidden className="mt-2 block size-1.5 shrink-0 rounded-full bg-violet" />
              {item}
            </li>
          ))}
        </ul>
        <p className="mt-6 max-w-xl text-[13px] leading-relaxed text-ink-dim">
          Anything missing gets a labelled placeholder rather than invented
          content, so the site can go live in pieces without ever lying.
        </p>
      </section>
    </main>
  );
}
