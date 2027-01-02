import path from "node:path";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { vercelBlobStorage } from "@payloadcms/storage-vercel-blob";
import { resendAdapter } from "@payloadcms/email-resend";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { buildConfig } from "payload";
import sharp from "sharp";

import { Enquiries } from "./cms/collections/Enquiries";
import { Media } from "./cms/collections/Media";
import { Projects } from "./cms/collections/Projects";
import { Users } from "./cms/collections/Users";
import { HomePage } from "./cms/globals/HomePage";
import { SiteSettings } from "./cms/globals/SiteSettings";

const projectRoot = process.cwd();
const srcDir = path.resolve(projectRoot, "src");

/**
 * Configuration the CMS cannot run without. A missing value used to fall
 * through as an empty string, which surfaced much later as a vague Payload
 * error or a confusing connection failure. Fail here instead, naming it.
 *
 * This runs wherever the config loads, including `next build`, because this
 * app prerenders pages through Payload: a build without the secret is a build
 * that cannot succeed, and it should say so plainly rather than half way
 * through prerendering.
 */
function required(name: "PAYLOAD_SECRET" | "DATABASE_URI"): string {
  const value = (process.env[name] ?? "").trim();
  if (value !== "") return value;

  throw new Error(
    `Stunning Infant cannot start: ${name} is missing or empty. ` +
      `The CMS needs it before it can serve a page or the admin. ` +
      `Set it in .env for local work, or in the host environment for staging and production. ` +
      `.env.example lists every variable the app expects.`
  );
}

/**
 * Payload runs inside this same Next app, so the public site and the admin
 * share one deployment. Nothing here changes how the frontend renders: the
 * site reads through src/lib/cms, which maps documents onto the exact types
 * the existing components already expect.
 */
export default buildConfig({
  admin: {
    user: Users.slug,
    components: {
      // The desk shares this login, so link straight to it from the CMS.
      afterNavLinks: ["/components/admin/DeskLink#DeskLink"],
    },
    importMap: { baseDir: srcDir },
    meta: { titleSuffix: " · Stunning Infant" },
  },
  collections: [Users, Media, Projects, Enquiries],
  /**
   * A VPS has a disk, so uploads stay in MEDIA_DIR and the nightly backup has
   * one folder to archive. A serverless host has no disk: when a blob token is
   * present, uploads go to object storage instead. Nothing changes locally.
   */
  plugins: process.env.BLOB_READ_WRITE_TOKEN
    ? [
        vercelBlobStorage({
          collections: { media: true },
          token: process.env.BLOB_READ_WRITE_TOKEN,
        }),
      ]
    : [],
  globals: [SiteSettings, HomePage],
  editor: lexicalEditor(),
  // Password resets and admin notices go through the same Resend key as the
  // contact form. Without a key Payload logs the message instead, which is what
  // local work wants.
  email: process.env.RESEND_API_KEY
    ? resendAdapter({
        apiKey: process.env.RESEND_API_KEY,
        defaultFromAddress: process.env.CONTACT_FROM_EMAIL ?? "website@stunninginfant.com",
        defaultFromName: "Stunning Infant",
      })
    : undefined,
  secret: required("PAYLOAD_SECRET"),
  typescript: { outputFile: path.resolve(srcDir, "payload-types.ts") },
  db: postgresAdapter({
    pool: {
      connectionString: required("DATABASE_URI"),
      // The database is local to the server and never exposed publicly.
      max: Number(process.env.DATABASE_POOL_MAX ?? 10),
    },
  }),
  sharp,
  cors: [process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"],
});
