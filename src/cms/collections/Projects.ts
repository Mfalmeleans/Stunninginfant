import type { CollectionConfig } from "payload";

import { revalidateSite } from "../hooks/revalidate";

const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

/**
 * The five featured projects, in carousel order. Same fields the site already
 * renders, so no component changes: the mapper in src/lib/cms turns a document
 * here into the ShowcaseProject the carousel and case studies expect.
 */
export const Projects: CollectionConfig = {
  slug: "projects",
  labels: { singular: "Project", plural: "Projects" },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "status", "featured", "category", "updatedAt"],
    group: "Content",
    description: "Cards in the portfolio carousel and the case studies behind them.",
    preview: (doc) => (doc?.slug ? `/work/${doc.slug}` : null),
    listSearchableFields: ["name", "category", "slug"],
  },
  orderable: true,
  versions: { drafts: true, maxPerDoc: 20 },
  access: {
    // Visitors only ever see published documents. Signed-in staff see drafts.
    read: ({ req }) => (req.user ? true : { _status: { equals: "published" } }),
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && !data.slug && typeof data.name === "string") {
          data.slug = slugify(data.name);
        }
        return data;
      },
    ],
    afterChange: [revalidateSite],
  },
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: "Overview",
          fields: [
            { name: "name", type: "text", required: true, maxLength: 80 },
            {
              name: "slug",
              type: "text",
              unique: true,
              index: true,
              admin: { position: "sidebar", description: "Leave empty to build it from the name. Existing URLs depend on this." },
            },
            { name: "category", type: "text", required: true, maxLength: 80 },
            {
              name: "focus",
              type: "textarea",
              required: true,
              maxLength: 260,
              admin: { description: "One or two sentences under the title." },
            },
            {
              name: "filters",
              type: "select",
              hasMany: true,
              options: [
                { label: "Software and Web", value: "Software and Web" },
                { label: "Business and Entrepreneurship", value: "Business and Entrepreneurship" },
                { label: "Digital Transformation", value: "Digital Transformation" },
                { label: "Marketing and Branding", value: "Marketing and Branding" },
                { label: "Social Impact", value: "Social Impact" },
              ],
            },
            {
              name: "projectStatus",
              label: "Status",
              type: "select",
              required: true,
              defaultValue: "live",
              options: [
                { label: "Live", value: "live" },
                { label: "In development", value: "in development" },
                { label: "Concept", value: "concept" },
                { label: "To confirm", value: "to confirm" },
              ],
            },
            { name: "featured", type: "checkbox", defaultValue: false },
            {
              name: "year",
              type: "text",
              maxLength: 12,
              admin: { description: "Leave empty if it is not established. Nothing renders." },
            },
            { name: "role", type: "text", maxLength: 120 },
            {
              name: "monogram",
              type: "text",
              maxLength: 3,
              admin: { description: "Shown on the card while no screenshot is uploaded." },
            },
            {
              name: "accent",
              type: "select",
              defaultValue: "violet",
              options: [
                { label: "Violet", value: "violet" },
                { label: "Cyan", value: "cyan" },
                { label: "Ink", value: "ink" },
              ],
            },
          ],
        },
        {
          label: "Visuals",
          fields: [
            {
              name: "cover",
              type: "upload",
              relationTo: "media",
              admin: { description: "The real screenshot. Kept at its own ratio on the case study." },
            },
            {
              name: "gallery",
              type: "array",
              maxRows: 8,
              fields: [
                { name: "image", type: "upload", relationTo: "media", required: true },
                { name: "caption", type: "text", maxLength: 160 },
              ],
            },
          ],
        },
        {
          label: "Case study",
          fields: [
            { name: "overview", type: "textarea", maxLength: 2000 },
            { name: "challenge", type: "textarea", maxLength: 2000 },
            { name: "strategy", type: "textarea", maxLength: 2000 },
            { name: "solution", type: "textarea", maxLength: 2000 },
            { name: "contribution", type: "textarea", maxLength: 2000 },
            {
              name: "technologies",
              type: "array",
              fields: [{ name: "name", type: "text", required: true, maxLength: 60 }],
            },
            {
              name: "results",
              type: "array",
              fields: [
                { name: "label", type: "text", required: true, maxLength: 60 },
                { name: "value", type: "text", required: true, maxLength: 60 },
              ],
            },
            {
              name: "url",
              type: "text",
              admin: { description: "Live link, if there is one." },
            },
            { name: "urlLabel", type: "text", maxLength: 60 },
          ],
        },
      ],
    },
  ],
};
