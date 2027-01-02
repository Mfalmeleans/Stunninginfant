import type { GlobalConfig } from "payload";

import { revalidateGlobal } from "../hooks/revalidate";

/** Identity, navigation, contact details, footer and SEO defaults. */
export const SiteSettings: GlobalConfig = {
  slug: "site-settings",
  label: "Site settings",
  admin: { group: "Settings" },
  access: {
    read: () => true,
    update: ({ req }) => Boolean(req.user),
  },
  hooks: { afterChange: [revalidateGlobal] },
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: "Identity",
          fields: [
            { name: "siteName", type: "text", required: true, maxLength: 80 },
            { name: "ownerName", type: "text", required: true, maxLength: 80 },
            { name: "role", type: "text", maxLength: 80, admin: { description: "Shown beside the location in the hero." } },
            { name: "location", type: "text", maxLength: 80 },
            { name: "tagline", type: "text", maxLength: 160 },
            { name: "positioning", type: "textarea", maxLength: 400 },
            {
              name: "logo",
              type: "upload",
              relationTo: "media",
              admin: { description: "Optional. The monogram stands in when this is empty." },
            },
            {
              name: "monogram",
              type: "text",
              maxLength: 3,
              defaultValue: "SI",
              admin: { description: "Fallback mark in the navigation." },
            },
          ],
        },
        {
          label: "Navigation",
          fields: [
            {
              name: "nav",
              type: "array",
              labels: { singular: "Link", plural: "Links" },
              fields: [
                { name: "label", type: "text", required: true, maxLength: 40 },
                { name: "href", type: "text", required: true, maxLength: 120 },
              ],
            },
          ],
        },
        {
          label: "Contact",
          fields: [
            { name: "email", type: "email" },
            { name: "phone", type: "text", maxLength: 40 },
            { name: "whatsapp", type: "text", maxLength: 40 },
            { name: "linkedin", type: "text", maxLength: 200 },
            {
              name: "contactServices",
              type: "array",
              label: "Enquiry options",
              admin: { description: "The choices offered in the contact form's service field, in order." },
              fields: [{ name: "option", type: "text", required: true, maxLength: 80 }],
            },
            {
              name: "socials",
              type: "array",
              fields: [
                { name: "label", type: "text", required: true, maxLength: 40 },
                { name: "url", type: "text", required: true, maxLength: 300 },
              ],
            },
          ],
        },
        {
          label: "Footer and SEO",
          fields: [
            { name: "footerNote", type: "textarea", maxLength: 400 },
            { name: "seoTitle", type: "text", maxLength: 160 },
            { name: "seoDescription", type: "textarea", maxLength: 300 },
            { name: "seoImage", type: "upload", relationTo: "media" },
          ],
        },
      ],
    },
  ],
};
