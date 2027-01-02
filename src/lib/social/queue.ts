/**
 * Pure queue shapes and rules. No database import here, so the dashboard can
 * render a row on the client without dragging pg into the browser bundle.
 */

export type PostStatus = {
  state: "pending" | "sent" | "failed" | "skipped";
  attempts: number;
  nextAt?: string;
  externalId?: string;
  error?: string;
};

export type PostState = "scheduled" | "retrying" | "partial" | "sent" | "failed";

export type ScheduledPost = {
  id: string;
  caption: string;
  overrides: Record<string, string>;
  mediaUrl: string | null;
  targets: string[];
  scheduledAt: string;
  status: Record<string, PostStatus>;
};

/** How a row should read on the dashboard. */
export function postState(post: ScheduledPost): PostState {
  const entries = Object.values(post.status ?? {});
  const targets = post.targets ?? [];
  if (!entries.length || !targets.length) return "scheduled";

  const sent = entries.filter((entry) => entry.state === "sent").length;
  const dead = entries.filter((entry) => entry.state === "failed" || entry.state === "skipped").length;

  if (sent === targets.length) return "sent";
  if (sent > 0) return "partial";
  if (dead === targets.length) return "failed";
  if (entries.some((entry) => entry.state === "pending" && entry.attempts > 0)) return "retrying";
  return "scheduled";
}

/** Nothing has gone out yet, so the row can still be changed or withdrawn. */
export function canChange(post: ScheduledPost): boolean {
  return !Object.values(post.status ?? {}).some((entry) => entry.state === "sent");
}

export const STATE_LABEL: Record<PostState, string> = {
  scheduled: "Scheduled",
  retrying: "Retrying",
  partial: "Partly sent",
  sent: "Sent",
  failed: "Failed",
};
