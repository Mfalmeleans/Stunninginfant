import { NextResponse } from "next/server";
import { Pool } from "pg";
import { refreshExpiringTokens, runDuePosts } from "@/lib/social/worker";

let pool: Pool | undefined;

function db(): Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL?.trim();
    if (!connectionString) throw new Error("DATABASE_URL is not set");
    pool = new Pool({ connectionString, max: 2 });
  }
  return pool;
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

  if (!secret || given !== secret) {
    return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  }

  const refreshed = await refreshExpiringTokens();
  const results = await runDuePosts(db(), `run-${crypto.randomUUID()}`);

  return NextResponse.json({ refreshed, results });
}
