import { CAPTION_LIMIT, label, type Network } from "./types";

/**
 * The rules a post has to pass before it reaches the queue, kept apart from
 * the form so the same checks run for a new post and for an edit.
 */

export const NETWORKS: Network[] = ["facebook", "instagram", "threads", "linkedin", "x"];

/** The studio runs on Nairobi time and the datetime field carries no zone. */
export const STUDIO_TZ = "Africa/Nairobi";
const STUDIO_OFFSET = "+03:00";

export type ComposeInput = {
  caption: string;
  targets: Network[];
  overrides: Record<string, string>;
  scheduledAt: string;
  mediaUrl: string;
};

export type CleanPost = {
  caption: string;
  targets: Network[];
  overrides: Record<string, string>;
  scheduledAt: string;
  mediaUrl: string | null;
};

export type ComposeResult =
  | { ok: true; value: CleanPost }
  | { ok: false; errors: Record<string, string> };

/** `2027-01-01T19:30` means 19:30 in Nairobi, whatever the server thinks. */
export function parseScheduledAt(value: string): Date | null {
  const raw = value.trim();
  if (!raw) return null;
  const zoned = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(raw)
    ? new Date(`${raw}:00${STUDIO_OFFSET}`)
    : new Date(raw);
  return Number.isNaN(zoned.getTime()) ? null : zoned;
}

/** ISO to the value a datetime-local input expects, in Nairobi time. */
export function toScheduledInput(iso: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: STUDIO_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(iso));

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  const hour = get("hour") === "24" ? "00" : get("hour");
  return `${get("year")}-${get("month")}-${get("day")}T${hour}:${get("minute")}`;
}

export function formatScheduled(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: STUDIO_TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

/** The networks whose shared caption has to fit: those without their own. */
export function sharedTargets(targets: Network[], overrides: Record<string, string>): Network[] {
  return targets.filter((network) => !(overrides[network] ?? "").trim());
}

export function validateCompose(input: ComposeInput, now: number = Date.now()): ComposeResult {
  const errors: Record<string, string> = {};
  const caption = input.caption.trim();
  const targets = NETWORKS.filter((network) => input.targets.includes(network));

  if (!caption) errors.caption = "Write something to post.";
  if (!targets.length) errors.targets = "Choose at least one network.";

  const overrides: Record<string, string> = {};
  for (const network of targets) {
    const own = (input.overrides[network] ?? "").trim();
    if (!own) continue;
    if (own.length > CAPTION_LIMIT[network]) {
      errors[`override:${network}`] = `${own.length} characters is too long for ${label[network]} (${CAPTION_LIMIT[network]}).`;
    } else {
      overrides[network] = own;
    }
  }

  // The shared caption only has to fit the networks that did not write their own.
  const shared = targets.filter((network) => !overrides[network] && !errors[`override:${network}`]);
  if (caption && shared.length) {
    const tightest = shared.reduce((a, b) => (CAPTION_LIMIT[b] < CAPTION_LIMIT[a] ? b : a));
    if (caption.length > CAPTION_LIMIT[tightest]) {
      errors.caption = `${caption.length} characters is too long for ${label[tightest]} (${CAPTION_LIMIT[tightest]}). Give ${label[tightest]} its own caption, or shorten this one.`;
    }
  }

  const at = parseScheduledAt(input.scheduledAt);
  if (!at) {
    errors.scheduledAt = "Choose when it should go out.";
  } else if (at.getTime() < now - 60_000) {
    errors.scheduledAt = "That time has already passed.";
  }

  const mediaUrl = input.mediaUrl.trim();
  if (mediaUrl && !/^https?:\/\//i.test(mediaUrl)) {
    errors.mediaUrl = "Use a full https:// URL.";
  }

  if (Object.keys(errors).length) return { ok: false, errors };

  return {
    ok: true,
    value: {
      caption,
      targets,
      overrides,
      scheduledAt: (at as Date).toISOString(),
      mediaUrl: mediaUrl || null,
    },
  };
}
