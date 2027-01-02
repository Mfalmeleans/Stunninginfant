import { Pool } from "pg";

/**
 * One pool for the whole social layer. Channels, the queue and uploaded media
 * all live in the same database, so they all read the same DATABASE_URL.
 */
let pool: Pool | undefined;

export function dbConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function db(): Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL?.trim();
    if (!connectionString) throw new Error("DATABASE_URL is not set");
    pool = new Pool({ connectionString, max: 3 });
  }
  return pool;
}
