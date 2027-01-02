import { truncate, type Channel, type Post, type RequestSpec } from "../types";

/**
 * LinkedIn's Posts API wants an author urn and a little-endian commentary.
 * Text and links go straight to /rest/posts. An image is a three step handshake
 * (initializeUpload, PUT the bytes, then the post with content.media.id) and
 * lives in publish.ts because it is more than one request. Video needs a
 * multi-part upload protocol that is not built, so it is refused.
 */
export function linkedinAuthor(channel: Channel): string {
  return channel.accountId.startsWith("urn:")
    ? channel.accountId
    : `urn:li:organization:${channel.accountId}`;
}

export function linkedinHeaders(accessToken: string): Record<string, string> {
  return {
    authorization: `Bearer ${accessToken}`,
    "content-type": "application/json",
    "linkedin-version": "202506",
    "x-restli-protocol-version": "2.0.0",
  };
}

export function linkedinRequest(channel: Channel, post: Post): RequestSpec {
  if (post.media) {
    throw new Error("LinkedIn media needs the upload handshake, which publish.ts runs for images; video is not built.");
  }

  return {
    url: "https://api.linkedin.com/rest/posts",
    method: "POST",
    headers: linkedinHeaders(channel.accessToken),
    body: {
      author: linkedinAuthor(channel),
      commentary: truncate("linkedin", post.caption),
      visibility: "PUBLIC",
      distribution: { feedDistribution: "MAIN_FEED", targetEntities: [], thirdPartyDistributionChannels: [] },
      lifecycleState: "PUBLISHED",
      isReshareDisabledByAuthor: false,
    },
  };
}
