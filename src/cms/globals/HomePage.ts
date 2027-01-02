import type { GlobalConfig } from "payload";

import { revalidateGlobal } from "../hooks/revalidate";

export const SECTION_KEYS = [
  { label: "Transformation", value: "transformation" },
  { label: "About", value: "about" },
  { label: "Services", value: "services" },
  { label: "Work", value: "work" },
  { label: "Experience", value: "experience" },
  { label: "Innovation Lab", value: "lab" },
  { label: "Credibility", value: "credibility" },
  { label: "Contact", value: "contact" },
] as const;

/** Eyebrow, heading and intro: the three fields every section shares. */
const sectionCopy = (label: string) => [
  { name: "label", type: "text" as const, maxLength: 40, admin: { description: `Small label above the heading. Default: ${label}.` } },
  { name: "title", type: "text" as const, maxLength: 140 },
  { name: "lede", type: "textarea" as const, maxLength: 400 },
];

const image = (name: string, label?: string) => ({
  name,
  type: "upload" as const,
  relationTo: "media" as const,
  ...(label ? { label } : {}),
});

export const HomePage: GlobalConfig = {
  slug: "home-page",
  label: "Home page",
  access: { read: () => true },
  hooks: { afterChange: [revalidateGlobal] },
  admin: { group: "Content" },
  fields: [
    {
      type: "group",
      name: "hero",
      label: "Hero",
      fields: [
        {
          name: "heading",
          type: "array",
          label: "Heading lines",
          admin: { description: "One line per row. The last line is set in the accent colour." },
          fields: [{ name: "line", type: "text", required: true, maxLength: 60 }],
        },
        { name: "support", type: "textarea", maxLength: 400 },
        {
          type: "group",
          name: "primary",
          label: "Primary button",
          fields: [
            { name: "label", type: "text", maxLength: 40 },
            { name: "href", type: "text", maxLength: 120 },
          ],
        },
        {
          type: "group",
          name: "secondary",
          label: "Secondary button",
          fields: [
            { name: "label", type: "text", maxLength: 40 },
            { name: "href", type: "text", maxLength: 120 },
          ],
        },
      ],
    },
    {
      name: "sections",
      type: "array",
      label: "Section order and visibility",
      admin: {
        description: "Drag to reorder. Uncheck to hide a section from the page. Empty sections stay hidden on their own.",
      },
      fields: [
        { name: "key", type: "select", required: true, options: [...SECTION_KEYS] },
        { name: "enabled", type: "checkbox", defaultValue: true },
      ],
    },
    {
      type: "group",
      name: "transformation",
      label: "Transformation (before and after)",
      fields: [
        ...sectionCopy("Transformation"),
        {
          name: "conceptLabel",
          type: "text",
          maxLength: 60,
          admin: { description: "Printed on each comparison, for example Concept demonstration." },
        },
        {
          name: "comparisons",
          type: "array",
          fields: [
            { name: "title", type: "text", required: true, maxLength: 100 },
            { name: "summary", type: "text", maxLength: 200 },
            {
              type: "group",
              name: "before",
              label: "Before",
              fields: [
                { name: "label", type: "text", maxLength: 40 },
                image("image"),
                { name: "note", type: "text", maxLength: 200 },
              ],
            },
            {
              type: "group",
              name: "after",
              label: "After",
              fields: [
                { name: "label", type: "text", maxLength: 40 },
                image("image"),
                { name: "note", type: "text", maxLength: 200 },
              ],
            },
          ],
        },
      ],
    },
    {
      type: "group",
      name: "about",
      label: "About",
      fields: [
        ...sectionCopy("About"),
        { name: "bio", type: "textarea", maxLength: 4000 },
        image("portrait"),
        image("cv", "CV file"),
      ],
    },
    {
      type: "group",
      name: "services",
      label: "Services",
      fields: [
        ...sectionCopy("Services"),
        {
          name: "divisions",
          type: "array",
          labels: { singular: "Division", plural: "Divisions" },
          fields: [
            { name: "title", type: "text", required: true, maxLength: 80 },
            { name: "blurb", type: "textarea", maxLength: 400 },
            {
              name: "items",
              type: "array",
              fields: [
                { name: "title", type: "text", required: true, maxLength: 80 },
                { name: "detail", type: "textarea", maxLength: 300 },
              ],
            },
          ],
        },
      ],
    },
    {
      type: "group",
      name: "work",
      label: "Work",
      fields: sectionCopy("Portfolio"),
    },
    {
      type: "group",
      name: "experience",
      label: "Experience",
      fields: [
        ...sectionCopy("Experience"),
        {
          name: "milestones",
          type: "array",
          fields: [
            { name: "period", type: "text", maxLength: 60, admin: { description: "For example 2021 to 2023, or 2024." } },
            { name: "title", type: "text", required: true, maxLength: 120 },
            { name: "organisation", type: "text", maxLength: 120 },
            { name: "detail", type: "textarea", maxLength: 400 },
          ],
        },
      ],
    },
    {
      type: "group",
      name: "lab",
      label: "Innovation Lab",
      fields: [
        ...sectionCopy("Innovation Lab"),
        {
          name: "items",
          type: "array",
          fields: [
            { name: "title", type: "text", required: true, maxLength: 120 },
            {
              name: "stage",
              type: "select",
              required: true,
              defaultValue: "idea",
              options: [
                { label: "Idea", value: "idea" },
                { label: "Prototype", value: "prototype" },
                { label: "Live", value: "live" },
              ],
            },
            { name: "detail", type: "textarea", maxLength: 400 },
            { name: "link", type: "text", maxLength: 200 },
          ],
        },
      ],
    },
    {
      type: "group",
      name: "credibility",
      label: "Credibility",
      fields: [
        ...sectionCopy("Credibility"),
        {
          name: "testimonials",
          type: "array",
          fields: [
            { name: "quote", type: "textarea", required: true, maxLength: 600 },
            { name: "name", type: "text", maxLength: 80 },
            { name: "role", type: "text", maxLength: 120 },
            {
              name: "approved",
              type: "checkbox",
              defaultValue: false,
              admin: { description: "Only approved testimonials are published." },
            },
          ],
        },
        {
          name: "partners",
          type: "array",
          fields: [
            { name: "name", type: "text", required: true, maxLength: 100 },
            image("logo"),
            { name: "url", type: "text", maxLength: 200 },
          ],
        },
        {
          name: "certifications",
          type: "array",
          fields: [
            { name: "name", type: "text", required: true, maxLength: 120 },
            { name: "issuer", type: "text", maxLength: 120 },
            { name: "year", type: "text", maxLength: 12 },
          ],
        },
      ],
    },
    {
      type: "group",
      name: "contact",
      label: "Contact",
      fields: sectionCopy("Contact"),
    },
  ],
};
