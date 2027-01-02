import type { CollectionConfig } from "payload";

/**
 * One administrator for now (Macleans). The editor role exists so a second
 * person can be added later without touching code: editors write content,
 * administrators also manage people and settings.
 */
export const Users: CollectionConfig = {
  slug: "users",
  auth: {
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
    tokenExpiration: 60 * 60 * 8,
    useAPIKey: false,
  },
  admin: {
    useAsTitle: "email",
    defaultColumns: ["name", "email", "roles"],
    group: "Admin",
  },
  access: {
    read: ({ req }) => Boolean(req.user),
    create: ({ req }) => req.user?.roles?.includes("admin") ?? false,
    update: ({ req, id }) =>
      req.user?.roles?.includes("admin") === true || req.user?.id === id,
    delete: ({ req }) => req.user?.roles?.includes("admin") ?? false,
    unlock: ({ req }) => req.user?.roles?.includes("admin") ?? false,
  },
  fields: [
    { name: "name", type: "text", required: true },
    {
      name: "roles",
      type: "select",
      hasMany: true,
      required: true,
      defaultValue: ["editor"],
      saveToJWT: true,
      options: [
        { label: "Administrator", value: "admin" },
        { label: "Editor", value: "editor" },
      ],
      access: { update: ({ req }) => req.user?.roles?.includes("admin") ?? false },
    },
  ],
};
