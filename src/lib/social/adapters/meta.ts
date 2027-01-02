import { truncate, type Channel, type Post, type RequestSpec } from "../types";

const GRAPH = "https://graph.facebook.com/v23.0";
const THREADS_GRAPH = "https://graph.threads.net/v1.0";

/**
 * Facebook Pages and Instagram differ in one important way: a Page post can
 * carry scheduled_publish_time and publish itself, while Instagram has no
 * scheduling API at all, so our worker has to make the call at the right
 * minute. Both are two steps for media, one for text.
 */
export function facebookRequest(channel: Channel, post: Post, scheduleAt?: Date): RequestSpec {
  const pageId = channel.pageId ?? channel.accountId;
  const body: Record<string, unknown> = { access_token: channel.accessToken };
  let path = `${GRAPH}/${pageId}/feed`;

  if (post.media?.kind === "image") {
    path = `${GRAPH}/${pageId}/photos`;
    body.url = post.media.url;
    body.caption = truncate("facebook", post.caption);
  } else if (post.media?.kind === "video") {
    path = `${GRAPH}/${pageId}/videos`;
    body.file_url = post.media.url;
    body.description = truncate("facebook", post.caption);
  } else {
    body.message = truncate("facebook", post.caption);
    if (post.link) body.link = post.link;
  }

  if (scheduleAt) {
    // Facebook requires between ten minutes and seventy five days ahead.
    body.published = false;
    body.scheduled_publish_time = Math.floor(scheduleAt.getTime() / 1000);
  }

  return { url: path, method: "POST", headers: { "content-type": "application/json" }, body };
}

/** Step one: create a container. Step two publishes the container id. */
export function instagramContainerRequest(channel: Channel, post: Post): RequestSpec {
  const body: Record<string, unknown> = {
    access_token: channel.accessToken,
    caption: truncate("instagram", post.caption),
  };

  if (post.media?.kind === "image") body.image_url = post.media.url;
  else if (post.media?.kind === "video") {
    body.media_type = "REELS";
    body.video_url = post.media.url;
  } else {
    throw new Error("Instagram needs an image or a video; text alone is not publishable.");
  }

  return {
    url: `${GRAPH}/${channel.accountId}/media`,
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  };
}

export function instagramPublishRequest(channel: Channel, creationId: string): RequestSpec {
  return {
    url: `${GRAPH}/${channel.accountId}/media_publish`,
    method: "POST",
    headers: { "content-type": "application/json" },
    body: { access_token: channel.accessToken, creation_id: creationId },
  };
}

export function threadsContainerRequest(channel: Channel, post: Post): RequestSpec {
  const body: Record<string, unknown> = {
    access_token: channel.accessToken,
    text: truncate("threads", post.caption),
  };

  if (post.media?.kind === "image") {
    body.media_type = "IMAGE";
    body.image_url = post.media.url;
  } else if (post.media?.kind === "video") {
    body.media_type = "VIDEO";
    body.video_url = post.media.url;
  } else {
    body.media_type = "TEXT";
  }

  return {
    url: `${THREADS_GRAPH}/${channel.accountId}/threads`,
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  };
}

export function threadsPublishRequest(channel: Channel, creationId: string): RequestSpec {
  return {
    url: `${THREADS_GRAPH}/${channel.accountId}/threads_publish`,
    method: "POST",
    headers: { "content-type": "application/json" },
    body: { access_token: channel.accessToken, creation_id: creationId },
  };
}
