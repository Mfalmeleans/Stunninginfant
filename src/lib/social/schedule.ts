import type { Network } from "./types";

/** Ten minutes, because Facebook will not schedule sooner than that. */
export const MIN_LEAD_MS = 10 * 60 * 1000;

/** Attempt backoff: 1m, 5m, 15m, 1h, then hourly, capped at six tries. */
const BACKOFF_MINUTES = [1, 5, 15, 60, 60, 60];

export const MAX_ATTEMPTS = BACKOFF_MINUTES.length;

export function isDue(scheduledAt: Date, now: Date): boolean {
  return scheduledAt.getTime() <= now.getTime();
}

export function nextAttemptAt(attempts: number, now: Date): Date | null {
  if (attempts >= MAX_ATTEMPTS) return null;
  const minutes = BACKOFF_MINUTES[attempts] ?? 60;
  return new Date(now.getTime() + minutes * 60 * 1000);
}

export function scheduleError(scheduledAt: Date, now: Date): string | null {
  if (scheduledAt.getTime() < now.getTime() + MIN_LEAD_MS) {
    return "Pick a time at least ten minutes from now.";
  }
  const days = (scheduledAt.getTime() - now.getTime()) / 86_400_000;
  if (days > 75) return "Facebook will not schedule more than seventy five days ahead.";
  return null;
}

/** A post is done when every targeted network has either published or given up. */
export function isSettled(statuses: Partial<Record<Network, { state: string }>>): boolean {
  return Object.values(statuses).every(
    (entry) => entry && (entry.state === "published" || entry.state === "failed"),
  );
}
