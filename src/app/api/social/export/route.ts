import { NextResponse } from "next/server";
import { listDeskPosts, parseRange } from "@/lib/social/analytics";
import { postState } from "@/lib/social/queue";

/** Queue export as CSV for the selected range. Behind the desk cookie. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const days = parseRange(url.searchParams.get("days") ?? undefined);
  const from = Date.now() - days * 86_400_000;

  const posts = (await listDeskPosts()).filter((post) => new Date(post.scheduledAt).getTime() >= from);

  const header = [
    "id",
    "scheduled_at",
    "state",
    "targets",
    "caption",
    "media_url",
    "sent_on",
    "failed_on",
    "errors",
  ];

  const quote = (value: string) => `"${value.replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;

  const lines = posts.map((post) => {
    const entries = Object.entries(post.status ?? {});
    const sentOn = entries.filter(([, s]) => s.state === "sent").map(([n]) => n);
    const failedOn = entries.filter(([, s]) => s.state === "failed").map(([n]) => n);
    const errors = entries
      .filter(([, s]) => s.error)
      .map(([n, s]) => `${n}: ${s.error}`);

    return [
      post.id,
      post.scheduledAt,
      postState(post),
      post.targets.join(" "),
      post.caption,
      post.mediaUrl ?? "",
      sentOn.join(" "),
      failedOn.join(" "),
      errors.join(" | "),
    ]
      .map((cell) => quote(String(cell)))
      .join(",");
  });

  const csv = `\uFEFF${[header.map(quote).join(","), ...lines].join("\r\n")}\r\n`;

  return new NextResponse(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="social-posts-${days}d.csv"`,
      "cache-control": "no-store",
    },
  });
}
