import type { Metadata } from "next";
import CoverImage from "@/components/work/CoverImage";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getNextProject, getProject, getShowcase } from "@/lib/cms/content";
import SiteNav from "@/components/nav/SiteNav";

type Params = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const projects = await getShowcase();
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) return { title: "Case study" };
  return {
    title: project.name,
    description: project.overview ?? project.focus,
    openGraph: { title: project.name, description: project.overview ?? project.focus },
  };
}

function Chapter({ index, label, body }: { index: string; label: string; body: string }) {
  return (
    <section className="mt-14 first:mt-0">
      <div className="flex items-baseline gap-4">
        <span className="text-[10px] tracking-[0.3em] text-ink-dim">{index}</span>
        <h2 className="text-[clamp(1.3rem,2.2vw,1.85rem)] leading-tight">{label}</h2>
      </div>
      <p className="mt-4 max-w-[64ch] text-[15px] leading-[1.8] text-ink-dim">{body}</p>
    </section>
  );
}

export default async function CaseStudy({ params }: Params) {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) notFound();

  const next = (await getNextProject(slug)) ?? project;

  // Only chapters with real copy render, so the page never shows a blank
  // section or a development note.
  const chapters = [
    { label: "Introduction", body: project.overview },
    { label: "The challenge", body: project.challenge },
    { label: "Strategy and approach", body: project.strategy },
    { label: "Solution delivered", body: project.solution },
    { label: "My contribution", body: project.contribution },
  ].filter((chapter): chapter is { label: string; body: string } => Boolean(chapter.body));

  const facts = [
    project.year ? { label: "Year", value: project.year } : null,
    project.role ? { label: "Role", value: project.role } : null,
    { label: "Discipline", value: project.category },
  ].filter((fact): fact is { label: string; value: string } => Boolean(fact));

  return (
    <>
      <SiteNav />
      <main className="relative z-10 pb-24">
      {project.cover ? (
        /* A real screenshot is the first screen. It keeps its own ratio in a
           framed panel instead of being blown up behind empty space. */
        <header className="relative isolate pt-[var(--nav-clearance)]">
          <div className="shell">
            <Link
              href="/#work"
              className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.28em] text-ink-dim transition-colors hover:text-ink"
            >
              <span aria-hidden>&larr;</span> Selected work
            </Link>

            <div className="mt-8 max-w-[46ch] md:mt-10">
              <p className="eyebrow">{project.category}</p>
              <h1 className="mt-4 text-[clamp(2.2rem,5.2vw,4.2rem)] leading-[0.98]">
                {project.name}
              </h1>
              <p className="mt-5 max-w-[56ch] text-[15px] leading-relaxed text-ink-dim">
                {project.focus}
              </p>
            </div>

            <figure className="relative mt-10 md:mt-12">
              <div
                aria-hidden
                className="pointer-events-none absolute -inset-10 -z-10 rounded-[40px] opacity-70 blur-2xl"
                style={{
                  background: `radial-gradient(60% 60% at 50% 0%, color-mix(in srgb, ${project.accent} 26%, transparent), transparent 72%)`,
                }}
              />
              <div className="overflow-hidden rounded-2xl border border-hairline bg-surface shadow-[0_50px_140px_-70px_rgba(0,0,0,0.95)]">
                <CoverImage
                  src={project.cover.src}
                  alt={project.cover.alt}
                  slug={project.slug}
                  width={project.cover.width ?? 1600}
                  height={project.cover.height ?? 900}
                  priority
                  sizes="(max-width: 1240px) 100vw, 1240px"
                  className="h-auto w-full"
                />
              </div>
              <figcaption className="mt-3 text-[9.5px] uppercase tracking-[0.26em] text-ink-dim/70">
                Screenshot · {project.name}
              </figcaption>
            </figure>
          </div>
        </header>
      ) : (
        <header className="relative isolate flex min-h-[64svh] flex-col justify-end overflow-hidden border-b border-hairline pb-14 pt-32">
          <div
            aria-hidden
            className="absolute inset-0"
            style={{
              background: `radial-gradient(115% 95% at 18% 0%, color-mix(in srgb, ${project.accent} 34%, transparent), transparent 60%), #0b0b0f`,
            }}
          >
            <div className="case-grid absolute inset-0" />
            <div className="case-mark absolute -right-4 bottom-[-6%] font-[family-name:var(--font-display)] text-ink">
              {project.monogram}
            </div>
          </div>

          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-void via-void/75 to-void/10" />

          <div className="shell relative">
            <Link
              href="/#work"
              className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.28em] text-ink-dim transition-colors hover:text-ink"
            >
              <span aria-hidden>&larr;</span> Selected work
            </Link>

            <p className="eyebrow mt-8">{project.category}</p>
            <h1 className="mt-4 max-w-[16ch] text-[clamp(2.2rem,5.2vw,4.2rem)] leading-[0.98]">
              {project.name}
            </h1>
            <p className="mt-5 max-w-[56ch] text-[15px] leading-relaxed text-ink-dim">{project.focus}</p>

            <p className="mt-8 text-[9.5px] uppercase tracking-[0.26em] text-ink-dim/60">
              Conceptual artwork
            </p>
          </div>
        </header>
      )}

      <div className="shell grid gap-14 pt-16 lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-20">
        <article className="max-w-[70ch]">
          {chapters.map((chapter, i) => (
            <Chapter
              key={chapter.label}
              index={String(i + 1).padStart(2, "0")}
              label={chapter.label}
              body={chapter.body}
            />
          ))}

          {project.technologies.length > 0 && (
            <section className="mt-14">
              <div className="flex items-baseline gap-4">
                <span className="text-[10px] tracking-[0.3em] text-ink-dim">
                  {String(chapters.length + 1).padStart(2, "0")}
                </span>
                <h2 className="text-[clamp(1.3rem,2.2vw,1.85rem)] leading-tight">Technologies used</h2>
              </div>
              <ul className="mt-5 flex flex-wrap gap-2">
                {project.technologies.map((tech) => (
                  <li
                    key={tech}
                    className="rounded-full border border-hairline px-4 py-1.5 text-[12px] text-ink-dim"
                  >
                    {tech}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {project.results.length > 0 && (
            <section className="mt-14">
              <h2 className="text-[clamp(1.3rem,2.2vw,1.85rem)] leading-tight">Outcome</h2>
              <dl className="mt-6 grid gap-px overflow-hidden rounded-2xl border border-hairline bg-hairline sm:grid-cols-2">
                {project.results.map((result) => (
                  <div key={result.label} className="bg-surface p-6">
                    <dt className="text-[10px] uppercase tracking-[0.22em] text-ink-dim">
                      {result.label}
                    </dt>
                    <dd className="mt-2 font-[family-name:var(--font-display)] text-2xl">
                      {result.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {project.gallery.length > 0 && (
            <section className="mt-16 space-y-6">
              {project.gallery.map((image) => (
                <figure
                  key={image.src}
                  className={
                    image.orientation === "portrait"
                      ? "mx-auto max-w-[520px]"
                      : image.orientation === "full"
                        ? "relative -mx-5 aspect-[16/9] overflow-hidden rounded-2xl border border-hairline sm:-mx-0"
                        : "relative aspect-[16/9] overflow-hidden rounded-2xl border border-hairline"
                  }
                >
                  <CoverImage
                    src={image.src}
                    alt={image.alt}
                    slug={project.slug}
                    sizes="(max-width: 1024px) 100vw, 70vw"
                  />
                  {image.caption && (
                    <figcaption className="mt-3 text-[11px] text-ink-dim">{image.caption}</figcaption>
                  )}
                </figure>
              ))}
            </section>
          )}
        </article>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <dl className="space-y-5 border-t border-hairline pt-6">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt className="text-[9.5px] uppercase tracking-[0.24em] text-ink-dim">{fact.label}</dt>
                <dd className="mt-1 text-[14px] text-ink">{fact.value}</dd>
              </div>
            ))}
          </dl>

          {project.url && (
            <a
              href={project.url}
              target="_blank"
              rel="noreferrer noopener"
              className="btn btn-primary mt-8 w-full text-[12px]"
            >
              Visit {project.urlLabel ?? "the live project"}
            </a>
          )}
        </aside>
      </div>

      <div className="shell mt-24">
        <div className="hairline" />
        <Link
          href={`/work/${next.slug}`}
          className="group mt-10 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between"
        >
          <div>
            <p className="eyebrow">Next project</p>
            <p className="mt-3 text-[clamp(1.6rem,3.4vw,2.6rem)] leading-tight transition-colors group-hover:text-violet">
              {next.name}
            </p>
          </div>
          <span className="text-[10px] uppercase tracking-[0.26em] text-ink-dim">
            {next.category}
          </span>
        </Link>
      </div>
      </main>
    </>
  );
}
