import { truncate, type Channel, type Post, type RequestSpec } from "../types";

/**
 * X v2 posts text. Media needs the older v1.1 upload endpoint first, so this
 * refuses media instead of posting a caption that refers to an image nobody
 * can see.
 */
export function xRequest(channel: Channel, post: Post): RequestSpec {
  if (post.media) {
    throw new Error("X media needs the v1.1 upload step; text and links only for now.");
  }

  const text = post.link && !post.caption.includes(post.link)
    ? truncate("x", `${post.caption} ${post.link}`)
    : truncate("x", post.caption);

  return {
    url: "https://api.x.com/2/tweets",
    method: "POST",
    headers: {
      authorization: `Bearer ${channel.accessToken}`,
      "content-type": "application/json",
    },
    body: { text },
  };
}
