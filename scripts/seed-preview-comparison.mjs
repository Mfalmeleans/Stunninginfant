/**
 * Preview-only: gives the transformation section two pairs to draw, using
 * screenshots already in public/work. Real pairs come from the admin.
 */
import { execFileSync } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const outDir = path.join(root, ".payload-build");
const fs = await import("node:fs");
fs.mkdirSync(outDir, { recursive: true });
const configFile = path.join(outDir, "payload.config.mjs");
execFileSync("npx", ["esbuild", "src/payload.config.ts", "--bundle", "--platform=node", "--format=esm", "--packages=external", `--outfile=${configFile}`], { stdio: "inherit", cwd: root });

const { getPayload } = await import("payload");
const { default: config } = await import(pathToFileURL(configFile).href);

const payload = await getPayload({ config });

const upload = async (file, alt) => {
  const { readFile } = await import("node:fs/promises");
  const data = await readFile(new URL(`../public/work/${file}`, import.meta.url));
  return payload.create({
    collection: "media",
    data: { alt },
    file: { data, mimetype: "image/png", name: file, size: data.length },
  });
};

const before = await upload("Edulink360.png", "Edulink360 before the rebuild");
const after = await upload("hospitality-loop.png", "Hospitality Loop after the rebuild");
const before2 = await upload("serenity-beacon-trust.png", "Serenity Beacon Trust, paper process");
const after2 = await upload("tana-river-awards.png", "Tana River Awards, digital process");

const home = await payload.findGlobal({ slug: "home-page" });
const transformation = home?.transformation ?? {};

await payload.updateGlobal({
  slug: "home-page",
  data: {
    transformation: {
      ...transformation,
      conceptLabel: "Concept demonstration",
      comparisons: [
        {
          title: "Paper to platform",
          summary: "The same operation, before and after the system replaced the ledger.",
          before: { label: "Before", image: before.id, note: "Hand-kept records, no live figures." },
          after: { label: "After", image: after.id, note: "One screen, current numbers." },
        },
        {
          title: "Forms to workflow",
          summary: "A manual approval trail replaced by a workflow anyone can follow.",
          before: { label: "Before", image: before2.id, note: "Paper files and a queue." },
          after: { label: "After", image: after2.id, note: "Every step visible and dated." },
        },
      ],
    },
  },
});

console.log("preview comparisons seeded");
process.exit(0);
