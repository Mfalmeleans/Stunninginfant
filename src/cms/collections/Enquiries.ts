import type { CollectionConfig } from "payload";

/**
 * Enquiries are written by the contact server action through the Local API, so
 * they are saved before any email is attempted. Nothing here is publicly
 * creatable: no anonymous writes, no anonymous reads.
 */
export const Enquiries: CollectionConfig = {
  slug: "enquiries",
  labels: { singular: "Enquiry", plural: "Enquiries" },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "email", "service", "status", "createdAt"],
    group: "Inbox",
    description: "Every message from the contact form, saved before it is emailed.",
    listSearchableFields: ["name", "email", "organisation"],
  },
  access: {
    read: ({ req }) => Boolean(req.user),
    create: () => false,
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => req.user?.roles?.includes("admin") ?? false,
  },
  fields: [
    { name: "name", type: "text", required: true, maxLength: 80 },
    { name: "email", type: "email", required: true },
    { name: "organisation", type: "text", maxLength: 120 },
    { name: "service", type: "text", maxLength: 80 },
    { name: "details", type: "textarea", required: true, maxLength: 4000 },
    {
      name: "status",
      type: "select",
      required: true,
      defaultValue: "new",
      options: [
        { label: "New", value: "new" },
        { label: "Replied", value: "replied" },
        { label: "Closed", value: "closed" },
      ],
      admin: { position: "sidebar" },
    },
    {
      name: "delivery",
      type: "select",
      defaultValue: "pending",
      options: [
        { label: "Pending", value: "pending" },
        { label: "Emailed", value: "emailed" },
        { label: "Email failed", value: "failed" },
      ],
      admin: { position: "sidebar", description: "Stored first, emailed second. A failure here never loses the message." },
    },
    {
      name: "deliveryError",
      type: "text",
      admin: { position: "sidebar", readOnly: true },
    },
    { name: "source", type: "text", maxLength: 120, admin: { position: "sidebar" } },
    {
      name: "receivedFrom",
      type: "text",
      maxLength: 120,
      admin: { position: "sidebar", description: "Coarse address fingerprint, not the raw IP." },
    },
  ],
};
