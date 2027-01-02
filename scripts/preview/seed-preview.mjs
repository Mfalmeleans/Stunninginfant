#!/usr/bin/env node
/**
 * Preview-only placeholder content, so the section interfaces can be seen
 * before real copy exists.
 *
 * It refuses to run anywhere that is not a local database, and it refuses to
 * run with NODE_ENV=production. Nothing here is imported by the real seed, so a
 * production build never carries a demo before-and-after pair or placeholder
 * copy. Every string below is deliberately obvious placeholder text.
 */
const uri = process.env.DATABASE_URI ?? "";
const local = /@(127\.0\.0\.1|localhost)[:/]/.test(uri);
if (!local || process.env.NODE_ENV === "production") {
  console.error(
    "Refusing to seed preview placeholders: DATABASE_URI must point at localhost and NODE_ENV must not be production.",
  );
  process.exit(1);
}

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
const payload = await getPayload({ config });

const upload = async (file, alt) => {
  const { readFile } = await import("node:fs/promises");
  const data = await readFile(new URL(`../../public/work/${file}`, import.meta.url));
  return payload.create({
    collection: "media",
    data: { alt },
    file: { data, mimetype: "image/png", name: file, size: data.length },
  });
};

const before = await upload("Edulink360.png", "Placeholder before image");
const after = await upload("hospitality-loop.png", "Placeholder after image");
const before2 = await upload("serenity-beacon-trust.png", "Placeholder before image");
const after2 = await upload("tana-river-awards.png", "Placeholder after image");

const home = await payload.findGlobal({ slug: "home-page" });

// Sample contact details, replaced from Admin > Site settings before launch.
const settings = await payload.findGlobal({ slug: "site-settings" });
await payload.updateGlobal({
  slug: "site-settings",
  data: {
    ...Object.fromEntries(
      Object.entries(settings ?? {}).filter(
        ([key]) => !["id", "createdAt", "updatedAt", "globalType"].includes(key),
      ),
    ),
    email: "hello@stunninginfant.com",
    phone: "+254 700 000 000",
    whatsapp: "254700000000",
    linkedin: "https://www.linkedin.com/in/stunninginfant",
    socials: [
      { label: "Instagram", url: "https://instagram.com/stunninginfant" },
      { label: "X", url: "https://x.com/stunninginfant" },
      { label: "Behance", url: "https://behance.net/stunninginfant" },
    ],
  },
});

await payload.updateGlobal({
  slug: "home-page",
  data: {
    // Every untouched field is carried over: updateGlobal replaces the document.
    ...Object.fromEntries(
      Object.entries(home ?? {}).filter(
        ([key]) => !["id", "createdAt", "updatedAt", "globalType", "sections"].includes(key),
      ),
    ),
    transformation: {
      ...(home?.transformation ?? {}),
      conceptLabel: "Placeholder demonstration",
      comparisons: [
        {
          title: "Comparison title one",
          summary: "One line describing the change, replaced from the admin.",
          before: { label: "Before", image: before.id, note: "Placeholder note for the before state." },
          after: { label: "After", image: after.id, note: "Placeholder note for the after state." },
        },
        {
          title: "Comparison title two",
          summary: "One line describing the change, replaced from the admin.",
          before: { label: "Before", image: before2.id, note: "Placeholder note for the before state." },
          after: { label: "After", image: after2.id, note: "Placeholder note for the after state." },
        },
      ],
    },
    about: {
      ...(home?.about ?? {}),
      bio: "Sample biography paragraph for layout only.\n\nA second sample paragraph, so the measure and spacing can be judged.",
    },
    experience: {
      ...(home?.experience ?? {}),
      milestones: [
        { period: "20XX to 20XX", title: "Milestone title", organisation: "Organisation", detail: "One or two lines about the work done here." },
        { period: "20XX", title: "Milestone title", organisation: "Organisation", detail: "One or two lines about the work done here." },
        { period: "20XX", title: "Milestone title", organisation: "Organisation", detail: "One or two lines about the work done here." },
      ],
    },
    lab: {
      ...(home?.lab ?? {}),
      items: [
        { title: "Lab item one", stage: "idea", detail: "What it is and why it is being explored.", link: "" },
        { title: "Lab item two", stage: "prototype", detail: "What it is and why it is being explored.", link: "" },
        { title: "Lab item three", stage: "live", detail: "What it is and why it is being explored.", link: "" },
      ],
    },

    // Credibility stays empty on purpose: the section hides itself until real
    // testimonials, partners or certifications are entered.
    credibility: {
      // Obvious placeholders so the section interface is visible in preview.
      // Approved is set so the component renders; real quotes must be real.
      testimonials: [
        {
          quote: "Placeholder testimonial. Replace with a quote you have permission to publish.",
          name: "Placeholder name",
          role: "Placeholder role",
          approved: true,
        },
      ],
      partners: [
        { name: "Placeholder partner", url: "https://example.com" },
      ],
      certifications: [
        { name: "Placeholder certification", issuer: "Placeholder issuer", year: "2026" },
      ],
    },
  },
});

console.log("preview placeholders written (local database only)");
process.exit(0);
