import { facebookRequest, instagramContainerRequest, instagramPublishRequest, threadsContainerRequest, threadsPublishRequest } from "./adapters/meta";
import { linkedinAuthor, linkedinHeaders, linkedinRequest } from "./adapters/linkedin";
import { xRequest } from "./adapters/x";
import type { Channel, Post, PublishResult, RequestSpec } from "./types";

const TIMEOUT_MS = 20_000;

async function call(spec: RequestSpec): Promise<{ ok: boolean; status: number; json: unknown; headers: Headers }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(spec.url, {
      method: spec.method,
      headers: spec.headers,
      body: JSON.stringify(spec.body),
      signal: controller.signal,
    });
    const json = await response.json().catch(() => ({}));
    return { ok: response.ok, status: response.status, json, headers: response.headers };
  } finally {
    clearTimeout(timer);
  }
}

function failure(status: number, json: unknown): PublishResult {
  const message =
    (json as { error?: { message?: string }; message?: string; detail?: string })?.error?.message ??
    (json as { message?: string })?.message ??
    (json as { detail?: string })?.detail ??
    `HTTP ${status}`;
  // 401/403 are configuration, not weather. 429 and 5xx are worth retrying.
  const retryable = status === 429 || status >= 500 || status === 0;
  return { ok: false, error: message, retryable, status };
}

/**
 * LinkedIn image post: initializeUpload, PUT the bytes fetched from our public
 * media URL, then create the post pointing at the returned image urn.
 */
async function linkedinImagePost(channel: Channel, post: Post): Promise<PublishResult> {
  const media = post.media;
  if (!media) return { ok: false, error: "No media to upload", retryable: false };
  if (media.kind !== "image") {
    return {
      ok: false,
      error: "LinkedIn video needs the multi-part upload protocol, which is not built; images only for now.",
      retryable: false,
    };
  }

  const init = await call({
    url: "https://api.linkedin.com/rest/images?action=initializeUpload",
    method: "POST",
    headers: linkedinHeaders(channel.accessToken),
    body: { initializeUploadRequest: { owner: linkedinAuthor(channel) } },
  });
  if (!init.ok) return failure(init.status, init.json);

  const value = (init.json as { value?: { uploadUrl?: string; image?: string } }).value;
  if (!value?.uploadUrl || !value.image) {
    return { ok: false, error: "LinkedIn returned no upload URL", retryable: true };
  }

  const source = await fetch(media.url, { cache: "no-store" });
  if (!source.ok) {
    return { ok: false, error: `Could not fetch media from ${media.url} (HTTP ${source.status})`, retryable: true };
  }
  const bytes = await source.arrayBuffer();

  const put = await fetch(value.uploadUrl, {
    method: "PUT",
    headers: {
      authorization: `Bearer ${channel.accessToken}`,
      "content-type": media.mime || "image/jpeg",
    },
    body: bytes,
  });
  if (!put.ok) {
    const detail = await put.json().catch(() => ({}));
    return failure(put.status, detail);
  }

  const spec = linkedinRequest(channel, { caption: post.caption, link: post.link });
  const body = { ...(spec.body as Record<string, unknown>), content: { media: { id: value.image, altText: post.caption.slice(0, 300) } } };
  const created = await call({ ...spec, body });
  if (!created.ok) return failure(created.status, created.json);
  const id = created.headers.get("x-restli-id") ?? "";
  return { ok: true, remoteId: id || value.image };
}

export async function publishTo(channel: Channel, post: Post): Promise<PublishResult> {
  try {
    switch (channel.network) {
      case "facebook": {
        const result = await call(facebookRequest(channel, post));
        if (!result.ok) return failure(result.status, result.json);
        const id = (result.json as { id?: string }).id ?? "";
        return { ok: true, remoteId: id, url: id ? `https://facebook.com/${id}` : undefined };
      }

      case "instagram": {
        const container = await call(instagramContainerRequest(channel, post));
        if (!container.ok) return failure(container.status, container.json);
        const creationId = (container.json as { id?: string }).id;
        if (!creationId) return { ok: false, error: "Instagram returned no container id", retryable: true };
        const published = await call(instagramPublishRequest(channel, creationId));
        if (!published.ok) return failure(published.status, published.json);
        const id = (published.json as { id?: string }).id ?? "";
        return { ok: true, remoteId: id };
      }

      case "threads": {
        const container = await call(threadsContainerRequest(channel, post));
        if (!container.ok) return failure(container.status, container.json);
        const creationId = (container.json as { id?: string }).id;
        if (!creationId) return { ok: false, error: "Threads returned no container id", retryable: true };
        const published = await call(threadsPublishRequest(channel, creationId));
        if (!published.ok) return failure(published.status, published.json);
        const id = (published.json as { id?: string }).id ?? "";
        return { ok: true, remoteId: id };
      }

      case "linkedin": {
        if (post.media) return await linkedinImagePost(channel, post);
        const result = await call(linkedinRequest(channel, post));
        if (!result.ok) return failure(result.status, result.json);
        const id = result.headers.get("x-restli-id") ?? "";
        return { ok: true, remoteId: id || "urn:li:share:published" };
      }

      case "x": {
        const result = await call(xRequest(channel, post));
        if (!result.ok) return failure(result.status, result.json);
        const id = (result.json as { data?: { id?: string } }).data?.id ?? "";
        return { ok: true, remoteId: id, url: id ? `https://x.com/i/web/status/${id}` : undefined };
      }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown error";
    // A refused adapter (video on LinkedIn, any media on X) will refuse again next time.
    return { ok: false, error: message, retryable: !/needs the/.test(message) };
  }
}
