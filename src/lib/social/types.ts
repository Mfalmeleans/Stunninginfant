/**
 * One shape for four networks. Each adapter turns a Post into the request that
 * network actually wants, so the composer and the scheduler never learn a
 * platform's quirks.
 */

export type Network = "facebook" | "instagram" | "threads" | "linkedin" | "x";

export type Media = {
  url: string;
  kind: "image" | "video";
  mime: string;
};

export type Post = {
  caption: string;
  media?: Media;
  link?: string;
};

export type Channel = {
  network: Network;
  /** Page id, IG user id, Threads user id, org/person urn or x user id. */
  accountId: string;
  accessToken: string;
  /** Facebook only: the Page the post belongs to. */
  pageId?: string | null;
};

export type PublishOk = { ok: true; remoteId: string; url?: string };
export type PublishError = {
  ok: false;
  error: string;
  /** True when retrying later could plausibly succeed. */
  retryable: boolean;
  status?: number;
};
export type PublishResult = PublishOk | PublishError;

export type RequestSpec = {
  url: string;
  method: "POST";
  headers: Record<string, string>;
  body: unknown;
};

/** Longest caption each network accepts before it truncates or rejects. */
export const CAPTION_LIMIT: Record<Network, number> = {
  facebook: 63206,
  instagram: 2200,
  threads: 500,
  linkedin: 3000,
  x: 280,
};

export const label: Record<Network, string> = {
  facebook: "Facebook Page",
  instagram: "Instagram",
  threads: "Threads",
  linkedin: "LinkedIn",
  x: "X",
};

export function truncate(network: Network, caption: string): string {
  const limit = CAPTION_LIMIT[network];
  return caption.length <= limit ? caption : `${caption.slice(0, limit - 1).trimEnd()}…`;
}
