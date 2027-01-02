#!/usr/bin/env node
/**
 * Payload's CLI, made to work on this stack.
 *
 * Two things break the default path here: the CLI's tsx loader collides with
 * undici 7 (CacheStorage "Illegal constructor"), and Node cannot resolve the
 * extensionless TS imports in payload.config.ts. So bundle the config to plain
 * ESM, then run the CLI with --disable-transpile.
 *
 * Usage: npm run cms generate:types | migrate | migrate:create
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const outDir = path.join(root, ".payload-build");
fs.mkdirSync(outDir, { recursive: true });
const outfile = path.join(outDir, "payload.config.mjs");

execFileSync(
  "npx",
  ["esbuild", "src/payload.config.ts", "--bundle", "--platform=node", "--format=esm", "--packages=external", `--outfile=${outfile}`],
  { stdio: "inherit", cwd: root },
);

const command = process.argv[2] ?? "";

execFileSync("npx", ["payload", "--disable-transpile", ...process.argv.slice(2)], {
  stdio: "inherit",
  cwd: root,
  env: { ...process.env, PAYLOAD_CONFIG_PATH: outfile },
});

// Payload writes migrations with a value import for its type-only arguments.
// Node's type stripping cannot elide those, so the migration fails to load.
// Split the import so the types are marked as types.
if (command === "migrate:create") {
  const dir = path.join(root, "src", "migrations");
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".ts"))) {
    const full = path.join(dir, file);
    const before = fs.readFileSync(full, "utf8");
    const after = before.replace(
      /^import \{([^}]+)\} from '@payloadcms\/db-postgres'$/m,
      (_, names) => {
        const list = names.split(",").map((n) => n.trim()).filter(Boolean);
        const values = list.filter((n) => n === "sql");
        const types = list.filter((n) => n !== "sql");
        const lines = [];
        if (types.length) lines.push(`import type { ${types.join(", ")} } from '@payloadcms/db-postgres'`);
        if (values.length) lines.push(`import { ${values.join(", ")} } from '@payloadcms/db-postgres'`);
        return lines.join("\n");
      },
    );
    if (after !== before) {
      fs.writeFileSync(full, after);
      console.log(`payload-cli: split type imports in ${file}`);
    }
  }
}
