import path from "node:path";
import type { CollectionConfig } from "payload";

/**
 * Uploads live outside the build directory so a deploy never wipes them, and
 * so the nightly media backup has one folder to archive.
 */
const staticDir = process.env.MEDIA_DIR
  ? path.resolve(process.env.MEDIA_DIR)
  : path.resolve(process.cwd(), "media");

export const Media: CollectionConfig = {
  slug: "media",
  admin: { group: "Content", defaultColumns: ["filename", "alt", "updatedAt"] },
  access: {
    read: () => true,
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },
  upload: {
    staticDir,
    mimeTypes: ["image/*", "application/pdf"],
    imageSizes: [
      { name: "thumb", width: 480 },
      { name: "card", width: 960 },
      { name: "wide", width: 1600 },
      // The only intentional crop: the about portrait slot is 4:5.
      { name: "portrait", width: 800, height: 1000, position: "centre" },
    ],
    focalPoint: true,
    adminThumbnail: "thumb",
  },
  fields: [
    {
      name: "alt",
      type: "text",
      required: true,
      admin: { description: "Describe the image for screen readers. Required." },
    },
    { name: "caption", type: "text" },
  ],
};
