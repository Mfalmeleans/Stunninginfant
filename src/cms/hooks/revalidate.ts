import type { CollectionAfterChangeHook, GlobalAfterChangeHook } from "payload";

/**
 * Publishing has to reach visitors without a redeploy. Public pages read the
 * cached "content" tag, so one revalidation covers the home page and the case
 * studies. Paths are refreshed too, for anything that ignores tags.
 *
 * next/cache is imported lazily: these hooks also load inside the Payload CLI
 * (types, migrations), where the Next runtime is not present.
 */
const bump = async (paths: string[]) => {
  try {
    const { revalidatePath, revalidateTag } = await import("next/cache");
    revalidateTag("content", "max");
    for (const path of paths) revalidatePath(path);
  } catch {
    // Outside the Next runtime there is nothing to revalidate.
  }
};

export const revalidateSite: CollectionAfterChangeHook = async ({ doc }) => {
  const paths = ["/"];
  if (doc && typeof doc.slug === "string") paths.push(`/work/${doc.slug}`);
  await bump(paths);
  return doc;
};

export const revalidateGlobal: GlobalAfterChangeHook = async () => {
  await bump(["/"]);
};
