import type { NextConfig } from "next";
import { withPayload } from "@payloadcms/next/withPayload";

const nextConfig: NextConfig = {
  // The social desk moved off /admin so Payload can own it. Old links keep working.
  async redirects() {
    return [
      { source: "/admin/social", destination: "/desk", permanent: false },
      { source: "/admin/social/:path*", destination: "/desk/:path*", permanent: false },
    ];
  },
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Media uploads travel through a server action; the default cap is 1 MB.
    serverActions: {
      bodySizeLimit: "30mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withPayload(nextConfig);
