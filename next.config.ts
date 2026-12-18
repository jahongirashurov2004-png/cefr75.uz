import type { NextConfig } from "next";

// Cache Components is off on purpose: almost every page is personal (logged-in) data,
// so a fully dynamic app is simpler and safer. Revisit for public marketing pages later.
const nextConfig: NextConfig = {
  cacheComponents: false,
  partialPrefetching: false,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
