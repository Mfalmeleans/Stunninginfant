import { NextResponse } from "next/server";
import { db } from "@/lib/social/db";
import { collectInsights } from "@/lib/social/insights";

/** Daily audience snapshot. Same bearer secret as the publish worker. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

  if (!secret || given !== secret) {
    return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  }

  if (!process.env.DATABASE_URL?.trim()) {
    return NextResponse.json({ error: "DATABASE_URL is not set" }, { status: 503 });
  }

  const results = await collectInsights(db());
  return NextResponse.json({ results });
}
