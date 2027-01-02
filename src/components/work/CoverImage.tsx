"use client";

import Image from "next/image";
import { useState } from "react";
import { showcase } from "@/content/projects";

/**
 * Media lives on disk on the VPS and in object storage when the host has no
 * disk. If a stored file cannot be served (a deploy without storage, or a
 * missing upload), the bundled screenshot for that project is shown instead of
 * a broken frame.
 */
export default function CoverImage({
  src,
  alt,
  slug,
  sizes,
  width,
  height,
  priority = false,
  className = "object-cover",
}: {
  src: string;
  alt: string;
  slug: string;
  sizes: string;
  width?: number;
  height?: number;
  priority?: boolean;
  className?: string;
}) {
  const bundled = showcase.find((project) => project.slug === slug)?.cover?.src;
  const [current, setCurrent] = useState(src);

  const onError = () => {
    if (bundled && current !== bundled) setCurrent(bundled);
  };

  if (width && height) {
    return (
      <Image
        src={current}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        priority={priority}
        className={className}
        onError={onError}
      />
    );
  }

  return (
    <Image
      src={current}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      className={className}
      onError={onError}
    />
  );
}
