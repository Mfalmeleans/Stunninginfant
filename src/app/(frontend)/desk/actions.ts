"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { cancelPost, createPost, updatePost } from "@/lib/social/posts";
import { NETWORKS, validateCompose } from "@/lib/social/compose";
import { mediaError, mediaPath, saveMedia } from "@/lib/social/media";
import { label, type Network } from "@/lib/social/types";

export type ComposeState = {
  status: "idle" | "ok" | "error";
  message: string;
  errors?: Record<string, string>;
};

export type RowState = {
  status: "idle" | "ok" | "error";
  message: string;
  errors?: Record<string, string>;
};

function readTargets(formData: FormData): Network[] {
  return NETWORKS.filter((network) => formData.get(`target:${network}`) === "on");
}

function readOverrides(formData: FormData, targets: Network[]): Record<string, string> {
  const overrides: Record<string, string> = {};
  for (const network of targets) {
    overrides[network] = String(formData.get(`override:${network}`) ?? "");
  }
  return overrides;
}

/** Where the networks will fetch uploaded media from. */
async function origin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  const h = await headers();
  const proto = h.get("x-forwarded-proto")?.split(",")[0]?.trim() ?? "http";
  const host = h.get("host") ?? "localhost:3000";
  return `${proto}://${host}`;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "unknown error";
}

/**
 * One caption, optional per-network rewrites, any number of networks. The
 * shared caption has to fit the tightest network that did not write its own,
 * because the adapters truncate silently and a silent truncation is worse
 * than a refusal.
 */
export async function schedulePost(
  _prev: ComposeState,
  formData: FormData,
): Promise<ComposeState> {
  const caption = String(formData.get("caption") ?? "");
  const mediaUrl = String(formData.get("mediaUrl") ?? "");
  const targets = readTargets(formData);
  const overrides = readOverrides(formData, targets);
  const file = formData.get("mediaFile");

  const upload = file instanceof File && file.size > 0 ? file : null;
  const errors: Record<string, string> = {};

  if (upload && mediaUrl.trim()) {
    errors.mediaFile = "Choose a file or paste a URL, not both.";
  }
  if (upload) {
    const problem = mediaError({ type: upload.type, size: upload.size });
    if (problem) errors.mediaFile = problem;
  }

  const result = validateCompose({
    caption,
    targets,
    overrides,
    scheduledAt: String(formData.get("scheduledAt") ?? ""),
    mediaUrl: upload ? "" : mediaUrl,
  });

  const merged = { ...(result.ok ? {} : result.errors), ...errors };
  if (!result.ok || Object.keys(merged).length) {
    return { status: "error", message: "Check the highlighted fields.", errors: merged };
  }

  let finalUrl = result.value.mediaUrl;
  let uploadedName: string | null = null;

  if (upload) {
    try {
      const bytes = Buffer.from(await upload.arrayBuffer());
      const saved = await saveMedia({ bytes, mime: upload.type, name: upload.name });
      finalUrl = `${await origin()}${mediaPath(saved.id, saved.name)}`;
      uploadedName = saved.name;
    } catch (error) {
      return {
        status: "error",
        message: "Check the highlighted fields.",
        errors: { mediaFile: `Could not store that file: ${errorMessage(error)}` },
      };
    }
  }

  try {
    await createPost({
      caption: result.value.caption,
      overrides: result.value.overrides,
      mediaUrl: finalUrl,
      targets: result.value.targets,
      scheduledAt: result.value.scheduledAt,
    });
    revalidatePath("/desk");
    return {
      status: "ok",
      message: `Queued for ${result.value.targets.map((network) => label[network]).join(", ")}${uploadedName ? ` with ${uploadedName}` : ""}.`,
    };
  } catch (error) {
    return { status: "error", message: `Could not queue that: ${errorMessage(error)}` };
  }
}

/** Change a post that has not gone out yet. Same rules as a new post. */
export async function updatePostAction(
  _prev: RowState,
  formData: FormData,
): Promise<RowState> {
  const id = String(formData.get("id") ?? "");
  const targets = readTargets(formData);
  const overrides = readOverrides(formData, targets);

  const result = validateCompose({
    caption: String(formData.get("caption") ?? ""),
    targets,
    overrides,
    scheduledAt: String(formData.get("scheduledAt") ?? ""),
    mediaUrl: String(formData.get("mediaUrl") ?? ""),
  });

  if (!result.ok) {
    return { status: "error", message: "Check the highlighted fields.", errors: result.errors };
  }

  try {
    const changed = await updatePost(id, {
      caption: result.value.caption,
      overrides: result.value.overrides,
      mediaUrl: result.value.mediaUrl,
      targets: result.value.targets,
      scheduledAt: result.value.scheduledAt,
    });
    if (!changed) {
      return {
        status: "error",
        message: "That post has already gone out or is being sent, so it can no longer be changed.",
      };
    }
    revalidatePath("/desk");
    return { status: "ok", message: "Saved." };
  } catch (error) {
    return { status: "error", message: `Could not save that: ${errorMessage(error)}` };
  }
}

/** Withdraw a post that has not gone out yet. */
export async function cancelPostAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  try {
    await cancelPost(id);
  } catch {
    // The list below re-renders from the database either way.
  }
  revalidatePath("/desk");
}
