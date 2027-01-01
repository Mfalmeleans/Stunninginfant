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

await payload.updateGlobal({
  slug: "home-page",
  data: {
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
      bio: "Placeholder biography paragraph one. Replace this in the admin with the real copy.\n\nPlaceholder biography paragraph two. Replace this in the admin with the real copy.",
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
    credibility: {
      ...(home?.credibility ?? {}),
      testimonials: [
        { quote: "Placeholder testimonial text. Replace this with an approved quote from the admin.", name: "Client name", role: "Role, organisation", approved: true },
        { quote: "Placeholder testimonial text. Only approved testimonials are published.", name: "Client name", role: "Role, organisation", approved: true },
      ],
      partners: [{ name: "Partner name" }, { name: "Partner name" }, { name: "Partner name" }],
      certifications: [{ name: "Certification name", issuer: "Issuer", year: "20XX" }],
    },
  },
});

console.log("preview placeholders written (local database only)");
process.exit(0);
