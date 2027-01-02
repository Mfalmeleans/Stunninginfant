#!/usr/bin/env node
/**
 * Import the existing site into the database.
 *
 * Source of truth is the copy that shipped: src/content/site.ts and
 * src/content/projects.ts, plus the screenshots in public/work. Nothing is
 * invented, nothing is reworded. Running it twice is safe: projects are keyed
 * by slug and globals are overwritten with the same values.
 *
 *   node --experimental-strip-types scripts/seed.mjs
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const outDir = path.join(root, ".payload-build");
fs.mkdirSync(outDir, { recursive: true });
const configFile = path.join(outDir, "payload.config.mjs");

execFileSync(
  "npx",
  ["esbuild", "src/payload.config.ts", "--bundle", "--platform=node", "--format=esm", "--packages=external", `--outfile=${configFile}`],
  { stdio: "inherit", cwd: root },
);

const { getPayload } = await import("payload");
const { default: config } = await import(pathToFileURL(configFile).href);
const { site, nav, hero, services, sections } = await import(pathToFileURL(path.join(root, "src/content/site.ts")).href);
const { showcase } = await import(pathToFileURL(path.join(root, "src/content/projects.ts")).href);

const payload = await getPayload({ config });

const SECTION_KEYS = ["transformation", "about", "services", "work", "experience", "lab", "credibility", "contact"];

// ---------------------------------------------------------------- site settings
await payload.updateGlobal({
  slug: "site-settings",
  data: {
    siteName: site.name,
    ownerName: site.owner,
    role: site.role,
    tagline: site.tagline,
    positioning: site.positioning,
    location: site.location,
    nav: nav.map((item) => ({ label: item.label, href: item.href })),
    contactServices: [
      "Website design and development",
      "Software or platform build",
      "Digital strategy",
      "Brand and digital presence",
      "Something else",
    ].map((option) => ({ option })),
  },
});
console.log("site-settings: seeded");

// ---------------------------------------------------------------- home page
const sectionCopy = Object.fromEntries(sections.map((section) => [section.id, section]));
const homeData = {
  hero: {
    heading: hero.heading.map((line) => ({ line })),
    support: hero.support,
    primary: { label: hero.primary.label, href: hero.primary.href },
    secondary: { label: hero.secondary.label, href: hero.secondary.href },
  },
  sections: SECTION_KEYS.map((key) => ({ key, enabled: true })),
  services: {
    divisions: services.map((group) => ({
      title: group.title,
      blurb: group.blurb,
      items: group.items.map((item) => ({ title: item })),
    })),
  },
};

for (const key of SECTION_KEYS) {
  const copy = sectionCopy[key];
  if (!copy) continue;
  // Merge, never replace: services already carries its divisions above, and a
  // plain assignment here silently emptied the list.
  homeData[key] = { ...(homeData[key] ?? {}), label: copy.label, title: copy.title, lede: copy.lede };
}

await payload.updateGlobal({ slug: "home-page", data: homeData });
console.log("home-page: seeded", Object.keys(sectionCopy).length, "sections");

// ---------------------------------------------------------------- projects
const existing = await payload.find({ collection: "projects", limit: 100, pagination: false });
const bySlug = new Map(existing.docs.map((doc) => [doc.slug, doc]));

let uploaded = 0;
for (const [index, project] of showcase.entries()) {
  let coverId = null;
  if (project.cover?.src?.startsWith("/work/")) {
    const filePath = path.join(root, "public", project.cover.src.replace(/^\//, ""));
    if (fs.existsSync(filePath)) {
      const filename = path.basename(filePath);
      const already = await payload.find({
        collection: "media",
        where: { filename: { equals: filename } },
        limit: 1,
      });
      // A media row whose file no longer exists (a host with no disk, or a
      // move to object storage) has to be re-uploaded, not reused.
      const refresh = process.env.SEED_REFRESH_MEDIA === "1";
      if (already.docs[0] && !refresh) {
        coverId = already.docs[0].id;
      } else {
        if (already.docs[0]) await payload.delete({ collection: "media", id: already.docs[0].id });
        const media = await payload.create({
          collection: "media",
          data: { alt: project.cover.alt },
          filePath,
        });
        coverId = media.id;
        uploaded += 1;
      }
    }
  }

  const data = {
    name: project.name,
    slug: project.slug,
    category: project.category,
    focus: project.focus,
    filters: project.filters,
    projectStatus: project.status,
    monogram: project.monogram,
    accent: project.accent.includes("cyan") ? "cyan" : project.accent.includes("ink") ? "ink" : "violet",
    year: project.year,
    role: project.role,
    ...(coverId ? { cover: coverId } : {}),
    overview: project.overview,
    challenge: project.challenge,
    strategy: project.strategy,
    solution: project.solution,
    contribution: project.contribution,
    technologies: project.technologies.map((name) => ({ name })),
    results: project.results,
    url: project.url,
    urlLabel: project.urlLabel,
    featured: index < 3,
    order: index,
    _status: "published",
  };

  const match = bySlug.get(project.slug);
  if (match) {
    await payload.update({ collection: "projects", id: match.id, data });
  } else {
    await payload.create({ collection: "projects", data });
  }
}

console.log(`projects: ${showcase.length} seeded, ${uploaded} image(s) uploaded`);
process.exit(0);
