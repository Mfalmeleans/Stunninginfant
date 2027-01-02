"use server";

import { revalidatePath } from "next/cache";
import { db, dbConfigured } from "@/lib/social/db";
import { collectInsights, type InsightResult } from "@/lib/social/insights";

export type CollectState = { status: "idle" | "done" | "error"; message: string; results?: InsightResult[] };

export async function collectNow(): Promise<CollectState> {
  if (!dbConfigured()) {
    return { status: "error", message: "DATABASE_URL is not set, so there is nowhere to keep the numbers." };
  }

  try {
    const results = await collectInsights(db());
    revalidatePath("/desk/insights");
    revalidatePath("/desk");

    if (!results.length) {
      return { status: "done", message: "No channels are connected yet, so there was nothing to read.", results: [] };
    }

    const collected = results.filter((r) => r.outcome === "collected").length;
    return {
      status: "done",
      message: `Read ${results.length} ${results.length === 1 ? "channel" : "channels"}: ${collected} answered, ${results.length - collected} refused.`,
      results,
    };
  } catch (error) {
    const detail = error instanceof Error ? error.message : "unknown error";
    return { status: "error", message: `Could not collect: ${detail}` };
  }
}
