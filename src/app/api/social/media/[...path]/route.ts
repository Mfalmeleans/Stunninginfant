import { getMedia } from "@/lib/social/media";

/**
 * Public on purpose: Facebook, Instagram, Threads, LinkedIn and X all fetch
 * media by URL, and they have no cookie. The id is a random uuid and the
 * content never changes, so the response is immutable.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  const id = path?.[0] ?? "";

  try {
    const media = await getMedia(id);
    if (!media) return new Response("Not found", { status: 404 });

    return new Response(new Uint8Array(media.bytes), {
      headers: {
        "content-type": media.mime,
        "content-length": String(media.bytes.length),
        "cache-control": "public, max-age=31536000, immutable",
        "content-disposition": "inline",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
